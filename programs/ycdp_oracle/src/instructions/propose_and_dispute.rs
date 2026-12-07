use anchor_lang::prelude::*;
use anchor_spl::token_interface::{self, Mint, TokenAccount, TokenInterface, TransferChecked};

use crate::errors::OracleError;
use crate::instructions::register_request::STATE_PENDING;
use crate::state::{
    OracleConfig, OracleRequest, BOND_VAULT_SEED, ORACLE_CONFIG_SEED, ORACLE_REQUEST_SEED,
};

pub const STATE_PROPOSED: u8 = 1;
pub const STATE_DISPUTED: u8 = 2;

pub fn is_valid_outcome(outcome: u8) -> bool {
    (1..=3).contains(&outcome)
}

pub fn is_non_empty_cid(cid: &[u8; 64]) -> bool {
    cid.iter().any(|&b| b != 0)
}

#[derive(Accounts)]
pub struct ProposeOutcome<'info> {
    #[account(mut)]
    pub proposer: Signer<'info>,
    #[account(
        seeds = [ORACLE_CONFIG_SEED],
        bump = oracle_config.bump,
    )]
    pub oracle_config: Account<'info, OracleConfig>,
    #[account(
        mut,
        seeds = [ORACLE_REQUEST_SEED, oracle_request.caller_program.as_ref(), oracle_request.external_request_id.as_ref()],
        bump = oracle_request.bump,
        constraint = oracle_request.state == STATE_PENDING @ OracleError::InvalidState,
    )]
    pub oracle_request: Account<'info, OracleRequest>,
    #[account(address = oracle_config.bond_mint @ OracleError::InvalidParameters)]
    pub bond_mint: InterfaceAccount<'info, Mint>,
    #[account(
        mut,
        token::mint = bond_mint,
        token::authority = proposer,
    )]
    pub proposer_usdc_ata: InterfaceAccount<'info, TokenAccount>,
    #[account(
        mut,
        seeds = [BOND_VAULT_SEED, oracle_request.key().as_ref()],
        bump,
        token::mint = bond_mint,
        token::authority = oracle_request,
    )]
    pub bond_vault: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
}

#[derive(Accounts)]
pub struct DisputeOutcome<'info> {
    #[account(mut)]
    pub disputer: Signer<'info>,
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
        token::mint = bond_mint,
        token::authority = disputer,
    )]
    pub disputer_usdc_ata: InterfaceAccount<'info, TokenAccount>,
    #[account(
        mut,
        seeds = [BOND_VAULT_SEED, oracle_request.key().as_ref()],
        bump,
        token::mint = bond_mint,
        token::authority = oracle_request,
    )]
    pub bond_vault: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
}

#[event]
pub struct OutcomeProposedEvent {
    pub oracle_request: Pubkey,
    pub proposer: Pubkey,
    pub proposed_outcome: u8,
    pub proposal_cid: [u8; 64],
    pub proposed_at_ts: i64,
}

#[event]
pub struct OutcomeDisputedEvent {
    pub oracle_request: Pubkey,
    pub disputer: Pubkey,
    pub dispute_cid: [u8; 64],
}

pub fn handler_propose_outcome(
    ctx: Context<ProposeOutcome>,
    proposed_outcome: u8,
    proposal_cid: [u8; 64],
) -> Result<()> {
    require!(
        is_valid_outcome(proposed_outcome) && is_non_empty_cid(&proposal_cid),
        OracleError::InvalidProposalInput
    );

    let req = &mut ctx.accounts.oracle_request;
    let now = Clock::get()?.unix_timestamp;

    let cpi_accounts = TransferChecked {
        from: ctx.accounts.proposer_usdc_ata.to_account_info(),
        mint: ctx.accounts.bond_mint.to_account_info(),
        to: ctx.accounts.bond_vault.to_account_info(),
        authority: ctx.accounts.proposer.to_account_info(),
    };
    let cpi_ctx = CpiContext::new(ctx.accounts.token_program.to_account_info(), cpi_accounts);
    token_interface::transfer_checked(
        cpi_ctx,
        req.bond_amount_usdc,
        ctx.accounts.bond_mint.decimals,
    )?;

    req.proposer = ctx.accounts.proposer.key();
    req.proposed_outcome = proposed_outcome;
    req.proposal_cid = proposal_cid;
    req.proposed_at_ts = now;
    req.state = STATE_PROPOSED;

    emit!(OutcomeProposedEvent {
        oracle_request: req.key(),
        proposer: req.proposer,
        proposed_outcome,
        proposal_cid,
        proposed_at_ts: now,
    });

    Ok(())
}

pub fn handler_dispute_outcome(ctx: Context<DisputeOutcome>, dispute_cid: [u8; 64]) -> Result<()> {
    require!(
        is_non_empty_cid(&dispute_cid),
        OracleError::InvalidProposalInput
    );

    let req = &mut ctx.accounts.oracle_request;
    let now = Clock::get()?.unix_timestamp;
    let liveness_end = req
        .proposed_at_ts
        .checked_add(req.liveness_secs)
        .ok_or(OracleError::MathOverflow)?;
    require!(now < liveness_end, OracleError::LivenessExpired);

    let cpi_accounts = TransferChecked {
        from: ctx.accounts.disputer_usdc_ata.to_account_info(),
        mint: ctx.accounts.bond_mint.to_account_info(),
        to: ctx.accounts.bond_vault.to_account_info(),
        authority: ctx.accounts.disputer.to_account_info(),
    };
    let cpi_ctx = CpiContext::new(ctx.accounts.token_program.to_account_info(), cpi_accounts);
    token_interface::transfer_checked(
        cpi_ctx,
        req.bond_amount_usdc,
        ctx.accounts.bond_mint.decimals,
    )?;

    req.disputer = ctx.accounts.disputer.key();
    req.dispute_cid = dispute_cid;
    req.state = STATE_DISPUTED;

    emit!(OutcomeDisputedEvent {
        oracle_request: req.key(),
        disputer: req.disputer,
        dispute_cid,
    });

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn outcome_and_cid_validators_enforce_bounds() {
        assert!(!is_valid_outcome(0));
        assert!(is_valid_outcome(1));
        assert!(is_valid_outcome(2));
        assert!(is_valid_outcome(3));
        assert!(!is_valid_outcome(4));

        assert!(!is_non_empty_cid(&[0u8; 64]));
        let mut cid = [0u8; 64];
        cid[0] = b'b';
        assert!(is_non_empty_cid(&cid));
    }
}
