use anchor_lang::prelude::*;

use crate::errors::PlatformError;
use crate::state::{GlobalConfig, CONFIG_SEED};

pub const MAX_ALLOWED_FEE_BPS: u16 = 10_000;

#[derive(Accounts)]
pub struct InitializeConfig<'info> {
    #[account(mut)]
    pub admin: Signer<'info>,
    #[account(
        init,
        payer = admin,
        space = 8 + GlobalConfig::INIT_SPACE,
        seeds = [CONFIG_SEED],
        bump,
    )]
    pub global_config: Account<'info, GlobalConfig>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct SetPaused<'info> {
    pub admin: Signer<'info>,
    #[account(
        mut,
        seeds = [CONFIG_SEED],
        bump = global_config.bump,
        has_one = admin @ PlatformError::Unauthorized,
    )]
    pub global_config: Account<'info, GlobalConfig>,
}

#[event]
pub struct GlobalConfigInitializedEvent {
    pub admin: Pubkey,
    pub platform_signer: Pubkey,
    pub oracle_program: Pubkey,
    pub usdc_mint: Pubkey,
    pub pm_amm_program: Pubkey,
    pub base_sub_fee_usdc: u64,
    pub max_creator_fee_bps: u16,
}

#[event]
pub struct ProtocolPauseUpdatedEvent {
    pub admin: Pubkey,
    pub paused: bool,
}

pub fn handler_initialize_config(
    ctx: Context<InitializeConfig>,
    platform_signer: Pubkey,
    oracle_program: Pubkey,
    usdc_mint: Pubkey,
    pm_amm_program: Pubkey,
    base_sub_fee_usdc: u64,
    max_creator_fee_bps: u16,
) -> Result<()> {
    require!(
        max_creator_fee_bps <= MAX_ALLOWED_FEE_BPS,
        PlatformError::InvalidFeeConfig
    );

    let cfg = &mut ctx.accounts.global_config;
    cfg.admin = ctx.accounts.admin.key();
    cfg.platform_signer = platform_signer;
    cfg.oracle_program = oracle_program;
    cfg.usdc_mint = usdc_mint;
    cfg.pm_amm_program = pm_amm_program;
    cfg.base_sub_fee_usdc = base_sub_fee_usdc;
    cfg.max_creator_fee_bps = max_creator_fee_bps;
    cfg.paused = false;
    cfg.bump = ctx.bumps.global_config;

    emit!(GlobalConfigInitializedEvent {
        admin: cfg.admin,
        platform_signer,
        oracle_program,
        usdc_mint,
        pm_amm_program,
        base_sub_fee_usdc,
        max_creator_fee_bps,
    });

    Ok(())
}

pub fn handler_set_paused(ctx: Context<SetPaused>, paused: bool) -> Result<()> {
    let cfg = &mut ctx.accounts.global_config;
    cfg.paused = paused;

    emit!(ProtocolPauseUpdatedEvent {
        admin: cfg.admin,
        paused,
    });

    Ok(())
}
