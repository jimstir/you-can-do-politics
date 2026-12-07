use anchor_lang::prelude::*;

pub const ORACLE_CONFIG_SEED: &[u8] = b"oracle_config";
pub const ORACLE_REQUEST_SEED: &[u8] = b"oracle_req";
pub const BOND_VAULT_SEED: &[u8] = b"bond_vault";

/// Standalone Optimistic Oracle configuration (SPEC-002 §1). Never closed.
#[account]
#[derive(InitSpace)]
pub struct OracleConfig {
    pub admin: Pubkey,
    pub default_arbitrator: Pubkey,
    pub bond_mint: Pubkey,
    pub min_bond_usdc: u64,
    pub min_liveness_secs: i64,
    pub disputer_slash_reward_bps: u16,
    pub paused: bool,
    pub bump: u8,
}

/// Permanent historical Optimistic Oracle request PDA (SPEC-002 §1, REQ-ORC-PDA-02). Never closed.
#[account]
#[derive(InitSpace)]
pub struct OracleRequest {
    pub external_request_id: [u8; 32],
    pub criteria_hash: [u8; 32],
    pub caller_program: Pubkey,
    pub target_market: Pubkey,
    pub target_pm_amm_pool: Pubkey,
    pub proposer: Pubkey,
    pub disputer: Pubkey,
    pub arbitrator: Pubkey,
    pub proposal_cid: [u8; 64],
    pub dispute_cid: [u8; 64],
    pub bond_amount_usdc: u64,
    pub proposed_at_ts: i64,
    pub liveness_secs: i64,
    pub finalized_at_ts: i64,
    pub proposed_outcome: u8,
    pub final_outcome: u8,
    pub state: u8,
    pub bump: u8,
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ID;

    #[test]
    fn account_byte_sizes_match_spec_002() {
        assert_eq!(8 + OracleConfig::INIT_SPACE, 124);
        assert_eq!(8 + OracleRequest::INIT_SPACE, 428);
    }

    #[test]
    fn canonical_oracle_pda_derivations_are_deterministic() {
        let caller = Pubkey::new_unique();
        let req_id = [9u8; 32];

        let (cfg_pda, cfg_bump) = Pubkey::find_program_address(&[ORACLE_CONFIG_SEED], &ID);
        assert_eq!(
            Pubkey::create_program_address(&[ORACLE_CONFIG_SEED, &[cfg_bump]], &ID).unwrap(),
            cfg_pda
        );

        let (req_pda, req_bump) = Pubkey::find_program_address(
            &[ORACLE_REQUEST_SEED, caller.as_ref(), req_id.as_ref()],
            &ID,
        );
        assert_eq!(
            Pubkey::create_program_address(
                &[
                    ORACLE_REQUEST_SEED,
                    caller.as_ref(),
                    req_id.as_ref(),
                    &[req_bump]
                ],
                &ID
            )
            .unwrap(),
            req_pda
        );
    }
}
