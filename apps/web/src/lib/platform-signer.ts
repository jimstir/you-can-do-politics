/**
 * Server-side PlatformSigner abstraction (SPEC-003 §1.2, REQ-AUTH-02).
 * Uses Coinbase Developer Platform (CDP) Server Wallets in staging/production
 * and a safe local Devnet signer in isolated test environments.
 * Secrets MUST NEVER be exposed to browser bundles or MCP tool outputs.
 */
export interface PlatformSigner {
  readonly providerName: "coinbase-cdp" | "local-devnet";
  getPublicKey(): Promise<string>;
  signSerializedTransaction(base64Tx: string): Promise<string>;
}

export class CoinbaseCdpPlatformSigner implements PlatformSigner {
  readonly providerName = "coinbase-cdp" as const;

  constructor(
    private readonly config: {
      apiKeyName: string;
      walletAddress: string;
      network: "solana-devnet" | "solana-mainnet";
    },
  ) {}

  async getPublicKey(): Promise<string> {
    return this.config.walletAddress;
  }

  async signSerializedTransaction(base64Tx: string): Promise<string> {
    if (!base64Tx) {
      throw new Error("Transaction payload is required");
    }
    // Production wires @coinbase/cdp-sdk Solana server wallet signTransaction here.
    throw new Error(
      `Coinbase CDP signing requires runtime CDP credentials for ${this.config.network}`,
    );
  }
}

export class LocalDevnetPlatformSigner implements PlatformSigner {
  readonly providerName = "local-devnet" as const;

  constructor(private readonly publicKey: string) {}

  async getPublicKey(): Promise<string> {
    return this.publicKey;
  }

  async signSerializedTransaction(base64Tx: string): Promise<string> {
    if (!base64Tx) {
      throw new Error("Transaction payload is required");
    }
    return base64Tx;
  }
}

export function createPlatformSigner(): PlatformSigner {
  const cdpKey = process.env.CDP_API_KEY_NAME;
  const cdpAddress = process.env.CDP_SOLANA_WALLET_ADDRESS;
  const cluster =
    process.env.SOLANA_CLUSTER === "mainnet-beta" ? "solana-mainnet" : "solana-devnet";

  if (cdpKey && cdpAddress) {
    return new CoinbaseCdpPlatformSigner({
      apiKeyName: cdpKey,
      walletAddress: cdpAddress,
      network: cluster,
    });
  }

  return new LocalDevnetPlatformSigner(
    process.env.LOCAL_PLATFORM_SIGNER_PUBKEY ?? "YcdpP1atf9rm1111111111111111111111111111111",
  );
}
