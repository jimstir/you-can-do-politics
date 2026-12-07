use anchor_lang::prelude::*;
use anchor_spl::token_interface::{self, Mint, TokenAccount, TokenInterface, TransferChecked};

use crate::errors::PlatformError;
use crate::state::{
    GlobalConfig, SubscriptionAccount, CONFIG_SEED, SUBSCRIPTION_SEED, SUB_POOL_VAULT_SEED,
    VAULT_SEED,
};

pub const BILLING_PERIOD_SECS: i64 = 30 * 24 * 60 * 60;
pub const MAX_POSITIONS_PER_PERIOD: u16 = 100;

#[derive(Accounts)]
pub struct SubscribeOrTopup<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(
        seeds = [CONFIG_SEED],
        bump = global_config.bump,
        constraint = !global_config.paused @ PlatformError::ProtocolPaused,
    )]
    pub global_config: Account<'info, GlobalConfig>,
    #[account(
        init_if_needed,
        payer = user,
        space = 8 + SubscriptionAccount::INIT_SPACE,
        seeds = [SUBSCRIPTION_SEED, user.key().as_ref()],
        bump,
    )]
    pub subscription: Account<'info, SubscriptionAccount>,
    #[account(
        address = global_config.usdc_mint @ PlatformError::Unauthorized,
    )]
    pub usdc_mint: InterfaceAccount<'info, Mint>,
    #[account(
        mut,
        token::mint = usdc_mint,
        token::authority = user,
    )]
    pub user_usdc_ata: InterfaceAccount<'info, TokenAccount>,
    #[account(
        mut,
        seeds = [VAULT_SEED, SUB_POOL_VAULT_SEED],
        bump,
        token::mint = usdc_mint,
        token::authority = global_config,
    )]
    pub protocol_usdc_vault: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
    pub system_program: Program<'info, System>,
}

#[event]
pub struct SubscriptionUpdatedEvent {
    pub user: Pubkey,
    pub creation_allowance_usdc: u64,
    pub trade_allowance_usdc: u64,
    pub reward_offset_applied: u64,
    pub external_usdc_charged: u64,
    pub period_end_ts: i64,
}

/// Computes `(reward_offset_applied, external_usdc_due)` for a subscription purchase/renewal (REQ-SUB-01, REQ-SUB-02).
pub fn compute_subscription_charge(
    base_sub_fee_usdc: u64,
    creation_add_usdc: u64,
    trade_add_usdc: u64,
    reward_ledger_usdc: u64,
) -> Result<(u64, u64)> {
    let reward_offset = reward_ledger_usdc.min(base_sub_fee_usdc);
    let base_remaining = base_sub_fee_usdc
        .checked_sub(reward_offset)
        .ok_or(PlatformError::MathOverflow)?;
    let external_due = base_remaining
        .checked_add(creation_add_usdc)
        .and_then(|v| v.checked_add(trade_add_usdc))
        .ok_or(PlatformError::MathOverflow)?;
    Ok((reward_offset, external_due))
}

#[allow(clippy::too_many_arguments)]
pub fn handler_subscribe_or_topup(
    ctx: Context<SubscribeOrTopup>,
    creation_add_usdc: u64,
    trade_add_usdc: u64,
    trade_unit_cap_usdc: u64,
    max_positions_period: u16,
) -> Result<()> {
    require!(
        max_positions_period <= MAX_POSITIONS_PER_PERIOD,
        PlatformError::AllowanceExceeded
    );
    require!(
        trade_add_usdc == 0 || trade_unit_cap_usdc > 0,
        PlatformError::AllowanceExceeded
    );

    let cfg = &ctx.accounts.global_config;
    let sub = &mut ctx.accounts.subscription;
    let now = Clock::get()?.unix_timestamp;

    let (reward_offset, external_due) = compute_subscription_charge(
        cfg.base_sub_fee_usdc,
        creation_add_usdc,
        trade_add_usdc,
        sub.reward_ledger_usdc,
    )?;

    if external_due > 0 {
        let cpi_accounts = TransferChecked {
            from: ctx.accounts.user_usdc_ata.to_account_info(),
            mint: ctx.accounts.usdc_mint.to_account_info(),
            to: ctx.accounts.protocol_usdc_vault.to_account_info(),
            authority: ctx.accounts.user.to_account_info(),
        };
        let cpi_ctx = CpiContext::new(ctx.accounts.token_program.to_account_info(), cpi_accounts);
        token_interface::transfer_checked(cpi_ctx, external_due, ctx.accounts.usdc_mint.decimals)?;
    }

    sub.user = ctx.accounts.user.key();
    sub.reward_ledger_usdc = sub
        .reward_ledger_usdc
        .checked_sub(reward_offset)
        .ok_or(PlatformError::MathOverflow)?;
    sub.creation_allowance_usdc = sub
        .creation_allowance_usdc
        .checked_add(creation_add_usdc)
        .ok_or(PlatformError::MathOverflow)?;
    sub.trade_allowance_usdc = sub
        .trade_allowance_usdc
        .checked_add(trade_add_usdc)
        .ok_or(PlatformError::MathOverflow)?;
    sub.trade_unit_cap_usdc = trade_unit_cap_usdc;
    sub.monthly_base_due_usdc = cfg.base_sub_fee_usdc;
    sub.positions_used_period = 0;
    sub.max_positions_period = max_positions_period;
    sub.period_end_ts = now
        .checked_add(BILLING_PERIOD_SECS)
        .ok_or(PlatformError::MathOverflow)?;
    sub.active = true;
    sub.bump = ctx.bumps.subscription;

    emit!(SubscriptionUpdatedEvent {
        user: sub.user,
        creation_allowance_usdc: sub.creation_allowance_usdc,
        trade_allowance_usdc: sub.trade_allowance_usdc,
        reward_offset_applied: reward_offset,
        external_usdc_charged: external_due,
        period_end_ts: sub.period_end_ts,
    });

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn renewal_offsets_base_fee_from_reward_ledger_first() {
        // Base fee 10 USDC, creation 5 USDC, trade 5 USDC, reward ledger 7 USDC -> offset 7, charge 13
        let (offset, due) =
            compute_subscription_charge(10_000_000, 5_000_000, 5_000_000, 7_000_000)
                .expect("valid math");
        assert_eq!(offset, 7_000_000);
        assert_eq!(due, 13_000_000);

        // Reward ledger exceeds base fee (25 > 10) -> offset capped at base fee 10, charge only allowances (10)
        let (offset2, due2) =
            compute_subscription_charge(10_000_000, 5_000_000, 5_000_000, 25_000_000)
                .expect("valid math");
        assert_eq!(offset2, 10_000_000);
        assert_eq!(due2, 10_000_000);
    }

    #[test]
    fn subscription_charge_detects_overflow() {
        let res = compute_subscription_charge(u64::MAX, 1, 0, 0);
        assert!(res.is_err());
    }
}
