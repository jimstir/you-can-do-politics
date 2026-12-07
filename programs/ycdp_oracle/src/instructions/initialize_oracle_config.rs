use anchor_lang::prelude::*;

use crate::errors::OracleError;
use crate::state::{OracleConfig, ORACLE_CONFIG_SEED};

pub const MAX_BPS: u16 = 10_000;

#[derive(Accounts)]
pub struct InitializeOracleConfig<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,
    #[account(
        init,
        payer = admin,
        space = 8 + OracleConfig::INIT_SPACE,
        seeds = [ORACLE_CONFIG_SEED],
        bump,
    )]
    pub oracle_config: Account<'info, OracleConfig>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct SetOraclePaused<'info> {
    pub admin: Signer<'info>,
    #[account(
        mut,
        seeds = [ORACLE_CONFIG_SEED],
        bump = oracle_config.bump,
        has_one = admin @ OracleError::Unauthorized,
    )]
    pub oracle_config: Account<'info, OracleConfig>,
}

#[event]
pub struct OracleConfigInitializedEvent {
    pub admin: Pubkey,
    pub default_arbitrator: Pubkey,
    pub bond_mint: Pubkey,
    pub min_bond_usdc: u64,
    pub min_liveness_secs: i64,
    pub disputer_slash_reward_bps: u16,
}

#[event]
pub struct OraclePauseUpdatedEvent {
    pub admin: Pubkey,
    pub paused: bool,
}

pub fn handler_initialize_oracle_config(
    ctx: Context<InitializeOracleConfig>,
    default_arbitrator: Pubkey,
    bond_mint: Pubkey,
    min_bond_usdc: u64,
    min_liveness_secs: i64,
    disputer_slash_reward_bps: u16,
) -> Result<()> {
    require!(
        min_bond_usdc > 0 && min_liveness_secs > 0 && disputer_slash_reward_bps == MAX_BPS,
        OracleError::InvalidParameters
    );

    let cfg = &mut ctx.accounts.oracle_config;
    cfg.admin = ctx.accounts.admin.key();
    cfg.default_arbitrator = default_arbitrator;
    cfg.bond_mint = bond_mint;
    cfg.min_bond_usdc = min_bond_usdc;
    cfg.min_liveness_secs = min_liveness_secs;
    cfg.disputer_slash_reward_bps = disputer_slash_reward_bps;
    cfg.paused = false;
    cfg.bump = ctx.bumps.oracle_config;

    emit!(OracleConfigInitializedEvent {
        admin: cfg.admin,
        default_arbitrator,
        bond_mint,
        min_bond_usdc,
        min_liveness_secs,
        disputer_slash_reward_bps,
    });

    Ok(())
}

pub fn handler_set_oracle_paused(ctx: Context<SetOraclePaused>, paused: bool) -> Result<()> {
    let cfg = &mut ctx.accounts.oracle_config;
    cfg.paused = paused;

    emit!(OraclePauseUpdatedEvent {
        admin: cfg.admin,
        paused,
    });

    Ok(())
}
