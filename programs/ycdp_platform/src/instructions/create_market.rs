use anchor_lang::prelude::*;

use crate::errors::PlatformError;
use crate::state::{
    GlobalConfig, MarketRegistry, SubscriptionAccount, CONFIG_SEED, MARKET_SEED, SUBSCRIPTION_SEED,
};

pub const MAX_RESOLVER_SHARE_BPS: u16 = 10_000;
pub const MARKET_STATUS_OPEN: u8 = 0;

#[derive(Accounts)]
#[instruction(platform_market_id: [u8; 32])]
pub struct CreateMarket<'info> {
    #[account(mut)]
    pub platform_signer: Signer<'info>,
    #[account(
        seeds = [CONFIG_SEED],
        bump = global_config.bump,
        has_one = platform_signer @ PlatformError::Unauthorized,
        constraint = !global_config.paused @ PlatformError::ProtocolPaused,
    )]
    pub global_config: Account<'info, GlobalConfig>,
    /// CHECK: Attributed Market Creator wallet (SPEC-001 §2 Flow 2); verified via creator_subscription.user.
    pub creator_wallet: UncheckedAccount<'info>,
    #[account(
        mut,
        seeds = [SUBSCRIPTION_SEED, creator_wallet.key().as_ref()],
        bump = creator_subscription.bump,
        constraint = creator_subscription.user == creator_wallet.key() @ PlatformError::Unauthorized,
        constraint = creator_subscription.active @ PlatformError::AllowanceExceeded,
    )]
    pub creator_subscription: Account<'info, SubscriptionAccount>,
    #[account(
        init,
        payer = platform_signer,
        space = 8 + MarketRegistry::INIT_SPACE,
        seeds = [MARKET_SEED, platform_market_id.as_ref()],
        bump,
    )]
    pub market_registry: Account<'info, MarketRegistry>,
    pub system_program: Program<'info, System>,
}

#[event]
pub struct MarketCreatedEvent {
    pub platform_market_id: [u8; 32],
    pub market: Pubkey,
    pub pm_amm_pool: Pubkey,
    pub oracle_request: Pubkey,
    pub creator_wallet: Pubkey,
    pub criteria_hash: [u8; 32],
    pub initial_seed_usdc: u64,
    pub creator_fee_bps: u16,
    pub resolver_fee_share_bps: u16,
}

#[allow(clippy::too_many_arguments)]
pub fn handler_create_market(
    ctx: Context<CreateMarket>,
    platform_market_id: [u8; 32],
    criteria_hash: [u8; 32],
    pm_amm_pool: Pubkey,
    oracle_request: Pubkey,
    initial_seed_usdc: u64,
    creator_fee_bps: u16,
    resolver_fee_share_bps: u16,
    pool_variant: u8,
) -> Result<()> {
    let cfg = &ctx.accounts.global_config;

    require!(
        creator_fee_bps <= cfg.max_creator_fee_bps
            && resolver_fee_share_bps <= MAX_RESOLVER_SHARE_BPS,
        PlatformError::InvalidFeeConfig
    );
    require!(initial_seed_usdc > 0, PlatformError::AllowanceExceeded);
    require!(pool_variant <= 1, PlatformError::InvalidFeeConfig);

    let sub = &mut ctx.accounts.creator_subscription;
    sub.creation_allowance_usdc = sub
        .creation_allowance_usdc
        .checked_sub(initial_seed_usdc)
        .ok_or(PlatformError::AllowanceExceeded)?;

    let mkt = &mut ctx.accounts.market_registry;
    mkt.platform_market_id = platform_market_id;
    mkt.criteria_hash = criteria_hash;
    mkt.creator_wallet = ctx.accounts.creator_wallet.key();
    mkt.pm_amm_pool = pm_amm_pool;
    mkt.oracle_request = oracle_request;
    mkt.resolver_wallet = Pubkey::default();
    mkt.initial_seed_usdc = initial_seed_usdc;
    mkt.accrued_creator_fees = 0;
    mkt.accrued_resolver_pool = 0;
    mkt.creator_fee_bps = creator_fee_bps;
    mkt.resolver_fee_share_bps = resolver_fee_share_bps;
    mkt.pool_variant = pool_variant;
    mkt.status = MARKET_STATUS_OPEN;
    mkt.bump = ctx.bumps.market_registry;

    emit!(MarketCreatedEvent {
        platform_market_id,
        market: mkt.key(),
        pm_amm_pool,
        oracle_request,
        creator_wallet: mkt.creator_wallet,
        criteria_hash,
        initial_seed_usdc,
        creator_fee_bps,
        resolver_fee_share_bps,
    });

    Ok(())
}
