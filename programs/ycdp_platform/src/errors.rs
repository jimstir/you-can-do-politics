use anchor_lang::prelude::*;

#[error_code]
pub enum PlatformError {
    #[msg("Caller is not authorized for this instruction")]
    Unauthorized,
    #[msg("Protocol is currently paused")]
    ProtocolPaused,
    #[msg("Arithmetic overflow or division by zero")]
    MathOverflow,
    #[msg("Invalid fee or resolver share basis points")]
    InvalidFeeConfig,
    #[msg("Insufficient subscription allowance or monthly position cap reached")]
    AllowanceExceeded,
    #[msg("Invalid market lifecycle state")]
    InvalidLifecycleState,
    #[msg("No claimable balance available")]
    NothingToClaim,
}
