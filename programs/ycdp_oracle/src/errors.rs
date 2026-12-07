use anchor_lang::prelude::*;

#[error_code]
pub enum OracleError {
    #[msg("Caller is not authorized")]
    Unauthorized,
    #[msg("Oracle is paused for new requests")]
    OraclePaused,
    #[msg("Arithmetic overflow")]
    MathOverflow,
    #[msg("Invalid oracle state transition")]
    InvalidState,
    #[msg("Bond amount or liveness below protocol minimum")]
    InvalidParameters,
    #[msg("Invalid outcome value or empty IPFS CID")]
    InvalidProposalInput,
    #[msg("Liveness challenge window has not elapsed")]
    LivenessNotElapsed,
    #[msg("Liveness challenge window has expired")]
    LivenessExpired,
}
