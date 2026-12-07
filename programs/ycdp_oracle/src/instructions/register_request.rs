use anchor_lang::prelude::*;
use anchor_spl::token_interface::{Mint, TokenAccount, TokenInterface};

use crate::errors::OracleError;
use crate::state::{
    OracleConfig, OracleRequest, BOND_VAULT_SEED, ORACLE_CONFIG_SEED, ORACLE_REQUEST_SEED,
};

pub const STATE_PENDING: u8 = 0;
pub const OUTCOME_NONE: u8 = 0;

#[derive(Accounts)]
#[instruction(external_request_id: [u8; 32], caller_program: Pubkey)]
pub struct RegisterRequest<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(
        seeds = [ORACLE_CONFIG_SEED],
        bump = oracle_config.bump,
        constraint = !oracle_config.paused @ OracleError::OraclePaused,
    )]
    pub oracle_config: Account<'info, OracleConfig>,
    #[account(
        init,
        payer = payer,
        space = 8 + OracleRequest::INIT_SPACE,
        seeds = [ORACLE_REQUEST_SEED, caller_program.as_ref(), external_request_id.as_ref()],
        bump,
    )]
    pub oracle_request: Account<'info, OracleRequest>,
    #[account(address = oracle_config.bond_mint @ OracleError::InvalidParameters)]
    pub bond_mint: InterfaceAccount<'info, Mint>,
    #[account(
        init,
        payer = payer,
        token::mint = bond_mint,
        token::authority = oracle_request,
        seeds = [BOND_VAULT_SEED, oracle_request.key().as_ref()],
        bump,
    )]
    pub bond_vault: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
    pub system_program: Program<'info, System>,
}

#[event]
pub struct OracleRequestRegisteredEvent {
    pub oracle_request: Pubkey,
    pub external_request_id: [u8; 32],
    pub criteria_hash: [u8; 32],
    pub caller_program: Pubkey,
    pub target_market: Pubkey,
    pub bond_amount_usdc: u64,
    pub liveness_secs: i64,
}

#[allow(clippy::too_many_arguments)]
pub fn handler_register_request(
    ctx: Context<RegisterRequest>,
    external_request_id: [u8; 32],
    caller_program: Pubkey,
    criteria_hash: [u8; 32],
    target_market: Pubkey,
    target_pm_amm_pool: Pubkey,
    bond_amount_usdc: u64,
    liveness_secs: i64,
) -> Result<()> {
    let cfg = &ctx.accounts.oracle_config;
    require!(
        bond_amount_usdc >= cfg.min_bond_usdc && liveness_secs >= cfg.min_liveness_secs,
        OracleError::InvalidParameters
    );

    let req = &mut ctx.accounts.oracle_request;
    req.external_request_id = external_request_id;
    req.criteria_hash = criteria_hash;
    req.caller_program = caller_program;
    req.target_market = target_market;
    req.target_pm_amm_pool = target_pm_amm_pool;
    req.proposer = Pubkey::default();
    req.disputer = Pubkey::default();
    req.arbitrator = cfg.default_arbitrator;
    req.proposal_cid = [0u8; 64];
    req.dispute_cid = [0u8; 64];
    req.bond_amount_usdc = bond_amount_usdc;
    req.proposed_at_ts = 0;
    req.liveness_secs = liveness_secs;
    req.finalized_at_ts = 0;
    req.proposed_outcome = OUTCOME_NONE;
    req.final_outcome = OUTCOME_NONE;
    req.state = STATE_PENDING;
    req.bump = ctx.bumps.oracle_request;

    emit!(OracleRequestRegisteredEvent {
        oracle_request: req.key(),
        external_request_id,
        criteria_hash,
        caller_program,
        target_market,
        bond_amount_usdc,
        liveness_secs,
    });

    Ok(())
}
