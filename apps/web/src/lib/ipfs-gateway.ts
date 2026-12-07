const CID_V0_REGEX = /^Qm[1-9A-HJ-NP-Za-km-z]{44}$/;
const CID_V1_REGEX = /^b[a-z2-7]{50,}$/;

export const IPFS_GATEWAY_TIMEOUT_MS = 5_000;
export const IPFS_MAX_BYTES = 1_048_576; // 1 MB

export function isValidIpfsCid(cid: string): boolean {
  const trimmed = cid.trim();
  return CID_V0_REGEX.test(trimmed) || CID_V1_REGEX.test(trimmed);
}

/**
 * Fetches resolver/disputer evidence strictly over HTTPS gateways (REQ-RES-03).
 * No IPFS node and no platform file uploads required.
 */
export async function fetchIpfsEvidenceOverHttps(cid: string): Promise<{
  cid: string;
  gatewayUrl: string;
  contentType: string;
  text: string;
}> {
  if (!isValidIpfsCid(cid)) {
    throw new Error("Invalid IPFS CID format");
  }

  const base = process.env.IPFS_GATEWAY_BASE ?? "https://ipfs.io/ipfs";
  const gatewayUrl = `${base.replace(/\/$/, "")}/${cid.trim()}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), IPFS_GATEWAY_TIMEOUT_MS);

  try {
    const res = await fetch(gatewayUrl, {
      method: "GET",
      signal: controller.signal,
      headers: { Accept: "application/json, text/plain;q=0.9" },
    });

    if (!res.ok) {
      throw new Error(`IPFS gateway returned HTTP ${res.status}`);
    }

    const buf = new Uint8Array(await res.arrayBuffer());
    if (buf.byteLength > IPFS_MAX_BYTES) {
      throw new Error(`IPFS evidence exceeds ${IPFS_MAX_BYTES} byte limit`);
    }

    return {
      cid: cid.trim(),
      gatewayUrl,
      contentType: res.headers.get("content-type") ?? "application/octet-stream",
      text: new TextDecoder("utf-8", { fatal: false }).decode(buf),
    };
  } finally {
    clearTimeout(timer);
  }
}
