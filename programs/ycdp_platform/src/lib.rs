#![allow(unexpected_cfgs, deprecated)]

use anchor_lang::prelude::*;

pub mod errors;
pub mod instructions;
pub mod state;

use instructions::*;

declare_id!("YcdpP1atf9rm1111111111111111111111111111111");

#[program]
pub mod ycdp_platform {
    use super::*;

    pub fn initialize_config(
        ctx: Context<InitializeConfig>,
        platform_signer: Pubkey,
        oracle_program: Pubkey,
        usdc_mint: Pubkey,
        pm_amm_program: Pubkey,
        base_sub_fee_usdc: u64,
        max_creator_fee_bps: u16,
    ) -> Result<()> {
        instructions::initialize_config::handler_initialize_config(
            ctx,
            platform_signer,
            oracle_program,
            usdc_mint,
            pm_amm_program,
            base_sub_fee_usdc,
            max_creator_fee_bps,
        )
    }

    pub fn set_paused(ctx: Context<SetPaused>, paused: bool) -> Result<()> {
        instructions::initialize_config::handler_set_paused(ctx, paused)
    }

    pub fn subscribe_or_topup(
        ctx: Context<SubscribeOrTopup>,
        creation_add_usdc: u64,
        trade_add_usdc: u64,
        trade_unit_cap_usdc: u64,
        max_positions_period: u16,
    ) -> Result<()> {
        instructions::subscribe::handler_subscribe_or_topup(
            ctx,
            creation_add_usdc,
            trade_add_usdc,
            trade_unit_cap_usdc,
            max_positions_period,
        )
    }

    #[allow(clippy::too_many_arguments)]
    pub fn create_market(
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
        instructions::create_market::handler_create_market(
            ctx,
            platform_market_id,
            criteria_hash,
            pm_amm_pool,
            oracle_request,
            initial_seed_usdc,
            creator_fee_bps,
            resolver_fee_share_bps,
            pool_variant,
        )
    }

    pub fn execute_subscriber_trade(
        ctx: Context<ExecuteSubscriberTrade>,
        side: u8,
        trade_amount_usdc: u64,
        shares_received: u64,
    ) -> Result<()> {
        instructions::trade::handler_execute_subscriber_trade(
            ctx,
            side,
            trade_amount_usdc,
            shares_received,
        )
    }

    pub fn on_oracle_finalized(
        ctx: Context<OnOracleFinalized>,
        successful_resolver: Pubkey,
    ) -> Result<()> {
        instructions::settle::handler_on_oracle_finalized(ctx, successful_resolver)
    }

    pub fn settle_subscriber_position(
        ctx: Context<SettleSubscriberPosition>,
        payout_usdc: u64,
    ) -> Result<()> {
        instructions::settle::handler_settle_subscriber_position(ctx, payout_usdc)
    }

    pub fn redeem_surplus_rewards(
        ctx: Context<RedeemSurplusRewards>,
        amount_usdc: u64,
    ) -> Result<()> {
        instructions::settle::handler_redeem_surplus_rewards(ctx, amount_usdc)
    }

    pub fn claim_creator_fees(ctx: Context<ClaimCreatorFees>) -> Result<()> {
        instructions::settle::handler_claim_creator_fees(ctx)
    }
}
