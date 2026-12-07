use anchor_lang::prelude::*;
use anchor_spl::token_interface::{self, Mint, TokenAccount, TokenInterface, TransferChecked};

use crate::errors::OracleError;
use crate::instructions::propose_and_dispute::{is_valid_outcome, STATE_DISPUTED, STATE_PROPOSED};
use crate::state::{
    OracleConfig, OracleRequest, BOND_VAULT_SEED, ORACLE_CONFIG_SEED, ORACLE_REQUEST_SEED,
};

pub const STATE_FINALIZED: u8 = 3;
pub const BPS_DENOM: u128 = 10_000;

#[derive(Accounts)]
pub struct FinalizeUnchallenged<'info> {
    #[account(
        seeds = [ORACLE_CONFIG_SEED],
        bump = oracle_config.bump,
    )]
    pub oracle_config: Account<'info, OracleConfig>,
    #[account(
        mut,
        seeds = [ORACLE_REQUEST_SEED, oracle_request.caller_program.as_ref(), oracle_request.external_request_id.as_ref()],
        bump = oracle_request.bump,
        constraint = oracle_request.state == STATE_PROPOSED @ OracleError::InvalidState,
    )]
    pub oracle_request: Account<'info, OracleRequest>,
    #[account(address = oracle_config.bond_mint @ OracleError::InvalidParameters)]
    pub bond_mint: InterfaceAccount<'info, Mint>,
    #[account(
        mut,
        seeds = [BOND_VAULT_SEED, oracle_request.key().as_ref()],
        bump,
        token::mint = bond_mint,
        token::authority = oracle_request,
    )]
    pub bond_vault: InterfaceAccount<'info, TokenAccount>,
    #[account(
        mut,
        token::mint = bond_mint,
        token::authority = oracle_request.proposer,
    )]
    pub proposer_usdc_ata: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
}

#[derive(Accounts)]
pub struct ResolveDispute<'info> {
    pub arbitrator: Signer<'info>,
    #[account(
        seeds = [ORACLE_CONFIG_SEED],
        bump = oracle_config.bump,
    )]
    pub oracle_config: Account<'info, OracleConfig>,
    #[account(
        mut,
        seeds = [ORACLE_REQUEST_SEED, oracle_request.caller_program.as_ref(), oracle_request.external_request_id.as_ref()],
        bump = oracle_request.bump,
        has_one = arbitrator @ OracleError::Unauthorized,
        constraint = oracle_request.state == STATE_DISPUTED @ OracleError::InvalidState,
    )]
    pub oracle_request: Account<'info, OracleRequest>,
    #[account(address = oracle_config.bond_mint @ OracleError::InvalidParameters)]
    pub bond_mint: InterfaceAccount<'info, Mint>,
    #[account(
        mut,
        seeds = [BOND_VAULT_SEED, oracle_request.key().as_ref()],
        bump,
        token::mint = bond_mint,
        token::authority = oracle_request,
    )]
    pub bond_vault: InterfaceAccount<'info, TokenAccount>,
    #[account(mut, token::mint = bond_mint)]
    pub winner_usdc_ata: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
}

#[event]
pub struct OracleFinalizedEvent {
    pub oracle_request: Pubkey,
    pub successful_resolver: Pubkey,
    pub final_outcome: u8,
    pub payout_usdc: u64,
    pub finalized_at_ts: i64,
}

/// Computes `(winner_total_payout)` when a dispute resolves: winner's bond + slash reward share of loser's bond.
pub fn compute_dispute_winner_payout(bond_amount_usdc: u64, slash_reward_bps: u16) -> Result<u64> {
    let slash_share_u128 = (bond_amount_usdc as u128)
        .checked_mul(slash_reward_bps as u128)
        .and_then(|v| v.checked_div(BPS_DENOM))
        .ok_or(OracleError::MathOverflow)?;
    let slash_share = u64::try_from(slash_share_u128).map_err(|_| OracleError::MathOverflow)?;
    bond_amount_usdc
        .checked_add(slash_share)
        .ok_or(OracleError::MathOverflow.into())
}

pub fn handler_finalize_unchallenged(ctx: Context<FinalizeUnchallenged>) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let req = &mut ctx.accounts.oracle_request;

    let liveness_end = req
        .proposed_at_ts
        .checked_add(req.liveness_secs)
        .ok_or(OracleError::MathOverflow)?;
    require!(now >= liveness_end, OracleError::LivenessNotElapsed);

    req.state = STATE_FINALIZED;
    req.final_outcome = req.proposed_outcome;
    req.finalized_at_ts = now;

    let payout = req.bond_amount_usdc;
    let caller_key = req.caller_program;
    let ext_id = req.external_request_id;
    let bump = req.bump;
    let proposer = req.proposer;
    let final_outcome = req.final_outcome;
    let req_key = req.key();

    let signer_seeds: &[&[&[u8]]] = &[&[
        ORACLE_REQUEST_SEED,
        caller_key.as_ref(),
        ext_id.as_ref(),
        &[bump],
    ]];
    let cpi_accounts = TransferChecked {
        from: ctx.accounts.bond_vault.to_account_info(),
        mint: ctx.accounts.bond_mint.to_account_info(),
        to: ctx.accounts.proposer_usdc_ata.to_account_info(),
        authority: ctx.accounts.oracle_request.to_account_info(),
    };
    let cpi_ctx = CpiContext::new_with_signer(
        ctx.accounts.token_program.to_account_info(),
        cpi_accounts,
        signer_seeds,
    );
    token_interface::transfer_checked(cpi_ctx, payout, ctx.accounts.bond_mint.decimals)?;

    emit!(OracleFinalizedEvent {
        oracle_request: req_key,
        successful_resolver: proposer,
        final_outcome,
        payout_usdc: payout,
        finalized_at_ts: now,
    });

    Ok(())
}

pub fn handler_resolve_dispute(ctx: Context<ResolveDispute>, final_outcome: u8) -> Result<()> {
    require!(
        is_valid_outcome(final_outcome),
        OracleError::InvalidProposalInput
    );

    let now = Clock::get()?.unix_timestamp;
    let cfg = &ctx.accounts.oracle_config;
    let req = &mut ctx.accounts.oracle_request;

    let winner = if final_outcome == req.proposed_outcome {
        req.proposer
    } else {
        req.disputer
    };
    require!(
        ctx.accounts.winner_usdc_ata.owner == winner,
        OracleError::Unauthorized
    );

    let payout =
        compute_dispute_winner_payout(req.bond_amount_usdc, cfg.disputer_slash_reward_bps)?;

    req.state = STATE_FINALIZED;
    req.final_outcome = final_outcome;
    req.finalized_at_ts = now;

    let caller_key = req.caller_program;
    let ext_id = req.external_request_id;
    let bump = req.bump;
    let req_key = req.key();

    let signer_seeds: &[&[&[u8]]] = &[&[
        ORACLE_REQUEST_SEED,
        caller_key.as_ref(),
        ext_id.as_ref(),
        &[bump],
    ]];
    let cpi_accounts = TransferChecked {
        from: ctx.accounts.bond_vault.to_account_info(),
        mint: ctx.accounts.bond_mint.to_account_info(),
        to: ctx.accounts.winner_usdc_ata.to_account_info(),
        authority: ctx.accounts.oracle_request.to_account_info(),
    };
    let cpi_ctx = CpiContext::new_with_signer(
        ctx.accounts.token_program.to_account_info(),
        cpi_accounts,
        signer_seeds,
    );
    token_interface::transfer_checked(cpi_ctx, payout, ctx.accounts.bond_mint.decimals)?;

    emit!(OracleFinalizedEvent {
        oracle_request: req_key,
        successful_resolver: winner,
        final_outcome,
        payout_usdc: payout,
        finalized_at_ts: now,
    });

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dispute_payout_adds_slash_reward_share_to_winner_bond() {
        // 50 USDC bond, 5000 bps (50%) slash reward -> 75 USDC payout
        assert_eq!(
            compute_dispute_winner_payout(50_000_000, 5000).expect("valid"),
            75_000_000
        );
        // 50 USDC bond, 10000 bps (100%) slash reward -> 100 USDC payout
        assert_eq!(
            compute_dispute_winner_payout(50_000_000, 10_000).expect("valid"),
            100_000_000
        );
    }
}
