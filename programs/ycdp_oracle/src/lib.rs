#![allow(unexpected_cfgs, deprecated)]

use anchor_lang::prelude::*;

pub mod errors;
pub mod instructions;
pub mod state;

use instructions::*;

declare_id!("Ycdp9rac1e111111111111111111111111111111111");

#[program]
pub mod ycdp_oracle {
    use super::*;

    pub fn initialize_oracle_config(
        ctx: Context<InitializeOracleConfig>,
        default_arbitrator: Pubkey,
        bond_mint: Pubkey,
        min_bond_usdc: u64,
        min_liveness_secs: i64,
        disputer_slash_reward_bps: u16,
    ) -> Result<()> {
        instructions::initialize_oracle_config::handler_initialize_oracle_config(
            ctx,
            default_arbitrator,
            bond_mint,
            min_bond_usdc,
            min_liveness_secs,
            disputer_slash_reward_bps,
        )
    }

    pub fn set_oracle_paused(ctx: Context<SetOraclePaused>, paused: bool) -> Result<()> {
        instructions::initialize_oracle_config::handler_set_oracle_paused(ctx, paused)
    }

    #[allow(clippy::too_many_arguments)]
    pub fn register_request(
        ctx: Context<RegisterRequest>,
        external_request_id: [u8; 32],
        caller_program: Pubkey,
        criteria_hash: [u8; 32],
        target_market: Pubkey,
        target_pm_amm_pool: Pubkey,
        bond_amount_usdc: u64,
        liveness_secs: i64,
    ) -> Result<()> {
        instructions::register_request::handler_register_request(
            ctx,
            external_request_id,
            caller_program,
            criteria_hash,
            target_market,
            target_pm_amm_pool,
            bond_amount_usdc,
            liveness_secs,
        )
    }

    pub fn propose_outcome(
        ctx: Context<ProposeOutcome>,
        proposed_outcome: u8,
        proposal_cid: [u8; 64],
    ) -> Result<()> {
        instructions::propose_and_dispute::handler_propose_outcome(
            ctx,
            proposed_outcome,
            proposal_cid,
        )
    }

    pub fn dispute_outcome(ctx: Context<DisputeOutcome>, dispute_cid: [u8; 64]) -> Result<()> {
        instructions::propose_and_dispute::handler_dispute_outcome(ctx, dispute_cid)
    }

    pub fn finalize_unchallenged(ctx: Context<FinalizeUnchallenged>) -> Result<()> {
        instructions::finalize::handler_finalize_unchallenged(ctx)
    }

    pub fn resolve_dispute(ctx: Context<ResolveDispute>, final_outcome: u8) -> Result<()> {
        instructions::finalize::handler_resolve_dispute(ctx, final_outcome)
    }
}
