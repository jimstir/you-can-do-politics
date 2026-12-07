use anchor_lang::prelude::*;

use crate::errors::PlatformError;
use crate::instructions::create_market::MARKET_STATUS_OPEN;
use crate::state::{
    GlobalConfig, MarketRegistry, SubscriberPosition, SubscriptionAccount, CONFIG_SEED,
    MARKET_SEED, SUBSCRIPTION_SEED, SUB_POSITION_SEED,
};

pub const BPS_DENOMINATOR: u128 = 10_000;
pub const SIDE_YES: u8 = 1;
pub const SIDE_NO: u8 = 2;

#[derive(Accounts)]
pub struct ExecuteSubscriberTrade<'info> {
    pub user: Signer<'info>,
    #[account(mut)]
    pub platform_signer: Signer<'info>,
    #[account(
        seeds = [CONFIG_SEED],
        bump = global_config.bump,
        has_one = platform_signer @ PlatformError::Unauthorized,
        constraint = !global_config.paused @ PlatformError::ProtocolPaused,
    )]
    pub global_config: Account<'info, GlobalConfig>,
    #[account(
        mut,
        seeds = [SUBSCRIPTION_SEED, user.key().as_ref()],
        bump = subscription.bump,
        has_one = user @ PlatformError::Unauthorized,
        constraint = subscription.active @ PlatformError::AllowanceExceeded,
    )]
    pub subscription: Account<'info, SubscriptionAccount>,
    #[account(
        mut,
        seeds = [MARKET_SEED, market_registry.platform_market_id.as_ref()],
        bump = market_registry.bump,
        constraint = market_registry.status == MARKET_STATUS_OPEN @ PlatformError::InvalidLifecycleState,
    )]
    pub market_registry: Account<'info, MarketRegistry>,
    #[account(
        init_if_needed,
        payer = platform_signer,
        space = 8 + SubscriberPosition::INIT_SPACE,
        seeds = [SUB_POSITION_SEED, market_registry.key().as_ref(), user.key().as_ref()],
        bump,
    )]
    pub subscriber_position: Account<'info, SubscriberPosition>,
    pub system_program: Program<'info, System>,
}

#[event]
pub struct SubscriberTradeExecutedEvent {
    pub market: Pubkey,
    pub user: Pubkey,
    pub side: u8,
    pub usdc_spent: u64,
    pub shares_received: u64,
    pub creator_fee_usdc: u64,
    pub resolver_fee_usdc: u64,
}

/// Splits a trade's total creator-configured fee into `(creator_retained, resolver_pool_share)` using checked u128 math (REQ-TRD-01).
pub fn split_creator_and_resolver_fees(
    trade_amount_usdc: u64,
    creator_fee_bps: u16,
    resolver_fee_share_bps: u16,
) -> Result<(u64, u64)> {
    let total_fee_u128 = (trade_amount_usdc as u128)
        .checked_mul(creator_fee_bps as u128)
        .and_then(|v| v.checked_div(BPS_DENOMINATOR))
        .ok_or(PlatformError::MathOverflow)?;
    let resolver_fee_u128 = total_fee_u128
        .checked_mul(resolver_fee_share_bps as u128)
        .and_then(|v| v.checked_div(BPS_DENOMINATOR))
        .ok_or(PlatformError::MathOverflow)?;
    let creator_fee_u128 = total_fee_u128
        .checked_sub(resolver_fee_u128)
        .ok_or(PlatformError::MathOverflow)?;

    let creator_fee = u64::try_from(creator_fee_u128).map_err(|_| PlatformError::MathOverflow)?;
    let resolver_fee = u64::try_from(resolver_fee_u128).map_err(|_| PlatformError::MathOverflow)?;
    Ok((creator_fee, resolver_fee))
}

pub fn handler_execute_subscriber_trade(
    ctx: Context<ExecuteSubscriberTrade>,
    side: u8,
    trade_amount_usdc: u64,
    shares_received: u64,
) -> Result<()> {
    require!(
        side == SIDE_YES || side == SIDE_NO,
        PlatformError::InvalidLifecycleState
    );
    require!(shares_received > 0, PlatformError::AllowanceExceeded);

    let sub = &mut ctx.accounts.subscription;
    require!(
        trade_amount_usdc > 0 && trade_amount_usdc == sub.trade_unit_cap_usdc,
        PlatformError::AllowanceExceeded
    );
    require!(
        sub.positions_used_period < sub.max_positions_period,
        PlatformError::AllowanceExceeded
    );

    sub.trade_allowance_usdc = sub
        .trade_allowance_usdc
        .checked_sub(trade_amount_usdc)
        .ok_or(PlatformError::AllowanceExceeded)?;
    sub.positions_used_period = sub
        .positions_used_period
        .checked_add(1)
        .ok_or(PlatformError::MathOverflow)?;

    let mkt = &mut ctx.accounts.market_registry;
    let (creator_fee, resolver_fee) = split_creator_and_resolver_fees(
        trade_amount_usdc,
        mkt.creator_fee_bps,
        mkt.resolver_fee_share_bps,
    )?;

    mkt.accrued_creator_fees = mkt
        .accrued_creator_fees
        .checked_add(creator_fee)
        .ok_or(PlatformError::MathOverflow)?;
    mkt.accrued_resolver_pool = mkt
        .accrued_resolver_pool
        .checked_add(resolver_fee)
        .ok_or(PlatformError::MathOverflow)?;

    let pos = &mut ctx.accounts.subscriber_position;
    pos.market = mkt.key();
    pos.user = ctx.accounts.user.key();
    pos.total_usdc_spent = pos
        .total_usdc_spent
        .checked_add(trade_amount_usdc)
        .ok_or(PlatformError::MathOverflow)?;
    if side == SIDE_YES {
        pos.yes_shares = pos
            .yes_shares
            .checked_add(shares_received)
            .ok_or(PlatformError::MathOverflow)?;
    } else {
        pos.no_shares = pos
            .no_shares
            .checked_add(shares_received)
            .ok_or(PlatformError::MathOverflow)?;
    }
    pos.bump = ctx.bumps.subscriber_position;

    emit!(SubscriberTradeExecutedEvent {
        market: mkt.key(),
        user: pos.user,
        side,
        usdc_spent: trade_amount_usdc,
        shares_received,
        creator_fee_usdc: creator_fee,
        resolver_fee_usdc: resolver_fee,
    });

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fee_split_routes_creator_and_resolver_shares_accurately() {
        // 100 USDC trade, 200 bps (2%) creator fee = 2 USDC; 2500 bps (25%) to resolver = 0.50 USDC, 1.50 USDC creator
        let (creator, resolver) =
            split_creator_and_resolver_fees(100_000_000, 200, 2500).expect("valid split");
        assert_eq!(creator, 1_500_000);
        assert_eq!(resolver, 500_000);

        // 0% resolver share keeps 100% of fee with creator
        let (creator_only, zero_res) =
            split_creator_and_resolver_fees(100_000_000, 200, 0).expect("valid split");
        assert_eq!(creator_only, 2_000_000);
        assert_eq!(zero_res, 0);
    }
}
