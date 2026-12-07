use anchor_lang::prelude::*;
use anchor_spl::token_interface::{self, Mint, TokenAccount, TokenInterface, TransferChecked};

use crate::errors::PlatformError;
use crate::instructions::create_market::MARKET_STATUS_OPEN;
use crate::state::{
    GlobalConfig, MarketRegistry, SubscriberPosition, SubscriptionAccount, CONFIG_SEED,
    MARKET_FEE_VAULT_SEED, MARKET_SEED, SUBSCRIPTION_SEED, SUB_POOL_VAULT_SEED, SUB_POSITION_SEED,
    VAULT_SEED,
};

pub const MARKET_STATUS_RESOLVED: u8 = 1;

#[derive(Accounts)]
pub struct OnOracleFinalized<'info> {
    #[account(
        constraint = oracle_request.owner == &global_config.oracle_program @ PlatformError::Unauthorized,
    )]
    pub oracle_request: Signer<'info>,
    #[account(
        seeds = [CONFIG_SEED],
        bump = global_config.bump,
    )]
    pub global_config: Account<'info, GlobalConfig>,
    #[account(
        mut,
        seeds = [MARKET_SEED, market_registry.platform_market_id.as_ref()],
        bump = market_registry.bump,
        has_one = oracle_request @ PlatformError::Unauthorized,
        constraint = market_registry.status == MARKET_STATUS_OPEN @ PlatformError::InvalidLifecycleState,
    )]
    pub market_registry: Account<'info, MarketRegistry>,
    #[account(address = global_config.usdc_mint @ PlatformError::Unauthorized)]
    pub usdc_mint: InterfaceAccount<'info, Mint>,
    #[account(
        mut,
        seeds = [VAULT_SEED, MARKET_FEE_VAULT_SEED, market_registry.key().as_ref()],
        bump,
        token::mint = usdc_mint,
        token::authority = global_config,
    )]
    pub market_fee_vault: InterfaceAccount<'info, TokenAccount>,
    #[account(mut, token::mint = usdc_mint)]
    pub resolver_usdc_ata: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
}

#[derive(Accounts)]
pub struct SettleSubscriberPosition<'info> {
    pub platform_signer: Signer<'info>,
    #[account(
        seeds = [CONFIG_SEED],
        bump = global_config.bump,
        has_one = platform_signer @ PlatformError::Unauthorized,
    )]
    pub global_config: Account<'info, GlobalConfig>,
    #[account(
        seeds = [MARKET_SEED, market_registry.platform_market_id.as_ref()],
        bump = market_registry.bump,
        constraint = market_registry.status >= MARKET_STATUS_RESOLVED @ PlatformError::InvalidLifecycleState,
    )]
    pub market_registry: Account<'info, MarketRegistry>,
    #[account(
        mut,
        seeds = [SUB_POSITION_SEED, market_registry.key().as_ref(), subscription.user.as_ref()],
        bump = subscriber_position.bump,
        constraint = !subscriber_position.settled @ PlatformError::InvalidLifecycleState,
    )]
    pub subscriber_position: Account<'info, SubscriberPosition>,
    #[account(
        mut,
        seeds = [SUBSCRIPTION_SEED, subscription.user.as_ref()],
        bump = subscription.bump,
    )]
    pub subscription: Account<'info, SubscriptionAccount>,
}

/// Pause-resistant surplus reward withdrawal (REQ-STL-03).
#[derive(Accounts)]
pub struct RedeemSurplusRewards<'info> {
    pub user: Signer<'info>,
    #[account(
        seeds = [CONFIG_SEED],
        bump = global_config.bump,
    )]
    pub global_config: Account<'info, GlobalConfig>,
    #[account(
        mut,
        seeds = [SUBSCRIPTION_SEED, user.key().as_ref()],
        bump = subscription.bump,
        has_one = user @ PlatformError::Unauthorized,
    )]
    pub subscription: Account<'info, SubscriptionAccount>,
    #[account(address = global_config.usdc_mint @ PlatformError::Unauthorized)]
    pub usdc_mint: InterfaceAccount<'info, Mint>,
    #[account(
        mut,
        seeds = [VAULT_SEED, SUB_POOL_VAULT_SEED],
        bump,
        token::mint = usdc_mint,
        token::authority = global_config,
    )]
    pub protocol_usdc_vault: InterfaceAccount<'info, TokenAccount>,
    #[account(mut, token::mint = usdc_mint, token::authority = user)]
    pub user_usdc_ata: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
}

/// Pause-resistant creator fee claim (REQ-STL-03).
#[derive(Accounts)]
pub struct ClaimCreatorFees<'info> {
    pub creator_wallet: Signer<'info>,
    #[account(
        seeds = [CONFIG_SEED],
        bump = global_config.bump,
    )]
    pub global_config: Account<'info, GlobalConfig>,
    #[account(
        mut,
        seeds = [MARKET_SEED, market_registry.platform_market_id.as_ref()],
        bump = market_registry.bump,
        has_one = creator_wallet @ PlatformError::Unauthorized,
    )]
    pub market_registry: Account<'info, MarketRegistry>,
    #[account(address = global_config.usdc_mint @ PlatformError::Unauthorized)]
    pub usdc_mint: InterfaceAccount<'info, Mint>,
    #[account(
        mut,
        seeds = [VAULT_SEED, MARKET_FEE_VAULT_SEED, market_registry.key().as_ref()],
        bump,
        token::mint = usdc_mint,
        token::authority = global_config,
    )]
    pub market_fee_vault: InterfaceAccount<'info, TokenAccount>,
    #[account(mut, token::mint = usdc_mint, token::authority = creator_wallet)]
    pub creator_usdc_ata: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
}

/// Computes withdrawable surplus above `monthly_base_due_usdc` (REQ-STL-03).
pub fn compute_redeemable_surplus(reward_ledger_usdc: u64, monthly_base_due_usdc: u64) -> u64 {
    reward_ledger_usdc.saturating_sub(monthly_base_due_usdc)
}

pub fn handler_on_oracle_finalized(
    ctx: Context<OnOracleFinalized>,
    successful_resolver: Pubkey,
) -> Result<()> {
    require!(
        ctx.accounts.resolver_usdc_ata.owner == successful_resolver,
        PlatformError::Unauthorized
    );

    let mkt = &mut ctx.accounts.market_registry;
    let payout = mkt.accrued_resolver_pool;

    // Effects before interactions
    mkt.resolver_wallet = successful_resolver;
    mkt.accrued_resolver_pool = 0;
    mkt.status = MARKET_STATUS_RESOLVED;

    if payout > 0 {
        let cfg_seeds: &[&[u8]] = &[CONFIG_SEED, &[ctx.accounts.global_config.bump]];
        let signer_seeds = &[cfg_seeds];
        let cpi_accounts = TransferChecked {
            from: ctx.accounts.market_fee_vault.to_account_info(),
            mint: ctx.accounts.usdc_mint.to_account_info(),
            to: ctx.accounts.resolver_usdc_ata.to_account_info(),
            authority: ctx.accounts.global_config.to_account_info(),
        };
        let cpi_ctx = CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            cpi_accounts,
            signer_seeds,
        );
        token_interface::transfer_checked(cpi_ctx, payout, ctx.accounts.usdc_mint.decimals)?;
    }

    Ok(())
}

pub fn handler_settle_subscriber_position(
    ctx: Context<SettleSubscriberPosition>,
    payout_usdc: u64,
) -> Result<()> {
    let pos = &mut ctx.accounts.subscriber_position;
    pos.settled = true;
    pos.credited_to_ledger = true;

    let sub = &mut ctx.accounts.subscription;
    sub.reward_ledger_usdc = sub
        .reward_ledger_usdc
        .checked_add(payout_usdc)
        .ok_or(PlatformError::MathOverflow)?;

    Ok(())
}

pub fn handler_redeem_surplus_rewards(
    ctx: Context<RedeemSurplusRewards>,
    amount_usdc: u64,
) -> Result<()> {
    let sub = &mut ctx.accounts.subscription;
    let surplus = compute_redeemable_surplus(sub.reward_ledger_usdc, sub.monthly_base_due_usdc);
    require!(
        amount_usdc > 0 && amount_usdc <= surplus,
        PlatformError::NothingToClaim
    );

    sub.reward_ledger_usdc = sub
        .reward_ledger_usdc
        .checked_sub(amount_usdc)
        .ok_or(PlatformError::MathOverflow)?;

    let cfg_seeds: &[&[u8]] = &[CONFIG_SEED, &[ctx.accounts.global_config.bump]];
    let signer_seeds = &[cfg_seeds];
    let cpi_accounts = TransferChecked {
        from: ctx.accounts.protocol_usdc_vault.to_account_info(),
        mint: ctx.accounts.usdc_mint.to_account_info(),
        to: ctx.accounts.user_usdc_ata.to_account_info(),
        authority: ctx.accounts.global_config.to_account_info(),
    };
    let cpi_ctx = CpiContext::new_with_signer(
        ctx.accounts.token_program.to_account_info(),
        cpi_accounts,
        signer_seeds,
    );
    token_interface::transfer_checked(cpi_ctx, amount_usdc, ctx.accounts.usdc_mint.decimals)?;

    Ok(())
}

pub fn handler_claim_creator_fees(ctx: Context<ClaimCreatorFees>) -> Result<()> {
    let mkt = &mut ctx.accounts.market_registry;
    let amount = mkt.accrued_creator_fees;
    require!(amount > 0, PlatformError::NothingToClaim);

    mkt.accrued_creator_fees = 0;

    let cfg_seeds: &[&[u8]] = &[CONFIG_SEED, &[ctx.accounts.global_config.bump]];
    let signer_seeds = &[cfg_seeds];
    let cpi_accounts = TransferChecked {
        from: ctx.accounts.market_fee_vault.to_account_info(),
        mint: ctx.accounts.usdc_mint.to_account_info(),
        to: ctx.accounts.creator_usdc_ata.to_account_info(),
        authority: ctx.accounts.global_config.to_account_info(),
    };
    let cpi_ctx = CpiContext::new_with_signer(
        ctx.accounts.token_program.to_account_info(),
        cpi_accounts,
        signer_seeds,
    );
    token_interface::transfer_checked(cpi_ctx, amount, ctx.accounts.usdc_mint.decimals)?;

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn surplus_rewards_reserve_monthly_base_subscription_first() {
        assert_eq!(compute_redeemable_surplus(8_000_000, 10_000_000), 0);
        assert_eq!(compute_redeemable_surplus(10_000_000, 10_000_000), 0);
        assert_eq!(
            compute_redeemable_surplus(25_000_000, 10_000_000),
            15_000_000
        );
    }
}
