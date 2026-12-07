use anchor_lang::prelude::*;

pub const CONFIG_SEED: &[u8] = b"config";
pub const SUBSCRIPTION_SEED: &[u8] = b"sub";
pub const MARKET_SEED: &[u8] = b"market";
pub const SUB_POSITION_SEED: &[u8] = b"sub_pos";
pub const VAULT_SEED: &[u8] = b"vault";
pub const SUB_POOL_VAULT_SEED: &[u8] = b"sub_pool";
pub const MARKET_FEE_VAULT_SEED: &[u8] = b"fees";

/// Global platform configuration (SPEC-001 §1). Never closed.
#[account]
#[derive(InitSpace)]
pub struct GlobalConfig {
    pub admin: Pubkey,
    pub platform_signer: Pubkey,
    pub oracle_program: Pubkey,
    pub usdc_mint: Pubkey,
    pub pm_amm_program: Pubkey,
    pub base_sub_fee_usdc: u64,
    pub max_creator_fee_bps: u16,
    pub paused: bool,
    pub bump: u8,
}

/// On-chain USDC subscription and modular allowance account (SPEC-001 §1). Never closed.
#[account]
#[derive(InitSpace)]
pub struct SubscriptionAccount {
    pub user: Pubkey,
    pub creation_allowance_usdc: u64,
    pub trade_allowance_usdc: u64,
    pub trade_unit_cap_usdc: u64,
    pub reward_ledger_usdc: u64,
    pub period_end_ts: i64,
    pub monthly_base_due_usdc: u64,
    pub positions_used_period: u16,
    pub max_positions_period: u16,
    pub active: bool,
    pub bump: u8,
}

/// Permanent historical market registry PDA (SPEC-001 §1, REQ-PDA-02). Never closed.
#[account]
#[derive(InitSpace)]
pub struct MarketRegistry {
    pub platform_market_id: [u8; 32],
    pub criteria_hash: [u8; 32],
    pub creator_wallet: Pubkey,
    pub pm_amm_pool: Pubkey,
    pub oracle_request: Pubkey,
    pub resolver_wallet: Pubkey,
    pub initial_seed_usdc: u64,
    pub accrued_creator_fees: u64,
    pub accrued_resolver_pool: u64,
    pub creator_fee_bps: u16,
    pub resolver_fee_share_bps: u16,
    pub pool_variant: u8,
    pub status: u8,
    pub bump: u8,
}

/// Permanent historical subscriber allowance position PDA (SPEC-001 §1, REQ-PDA-02). Never closed.
#[account]
#[derive(InitSpace)]
pub struct SubscriberPosition {
    pub market: Pubkey,
    pub user: Pubkey,
    pub total_usdc_spent: u64,
    pub yes_shares: u64,
    pub no_shares: u64,
    pub settled: bool,
    pub credited_to_ledger: bool,
    pub bump: u8,
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ID;

    #[test]
    fn account_byte_sizes_match_spec_001() {
        assert_eq!(8 + GlobalConfig::INIT_SPACE, 180);
        assert_eq!(8 + SubscriptionAccount::INIT_SPACE, 94);
        assert_eq!(8 + MarketRegistry::INIT_SPACE, 231);
        assert_eq!(8 + SubscriberPosition::INIT_SPACE, 99);
    }

    #[test]
    fn canonical_pda_derivations_are_deterministic() {
        let user = Pubkey::new_unique();
        let market_id = [7u8; 32];

        let (cfg_pda, cfg_bump) = Pubkey::find_program_address(&[CONFIG_SEED], &ID);
        assert_eq!(
            Pubkey::create_program_address(&[CONFIG_SEED, &[cfg_bump]], &ID).unwrap(),
            cfg_pda
        );

        let (sub_pda, sub_bump) =
            Pubkey::find_program_address(&[SUBSCRIPTION_SEED, user.as_ref()], &ID);
        assert_eq!(
            Pubkey::create_program_address(&[SUBSCRIPTION_SEED, user.as_ref(), &[sub_bump]], &ID)
                .unwrap(),
            sub_pda
        );

        let (mkt_pda, mkt_bump) =
            Pubkey::find_program_address(&[MARKET_SEED, market_id.as_ref()], &ID);
        assert_eq!(
            Pubkey::create_program_address(&[MARKET_SEED, market_id.as_ref(), &[mkt_bump]], &ID)
                .unwrap(),
            mkt_pda
        );

        let (pos_pda, pos_bump) = Pubkey::find_program_address(
            &[SUB_POSITION_SEED, mkt_pda.as_ref(), user.as_ref()],
            &ID,
        );
        assert_eq!(
            Pubkey::create_program_address(
                &[
                    SUB_POSITION_SEED,
                    mkt_pda.as_ref(),
                    user.as_ref(),
                    &[pos_bump]
                ],
                &ID
            )
            .unwrap(),
            pos_pda
        );
    }
}
