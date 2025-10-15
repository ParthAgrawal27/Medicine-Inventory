export type UploadOutput = {
  cid: string;
};

export async function uploadBlobToFilecoin(blob: Blob): Promise<UploadOutput> {
  // Prefer server-side proxy to avoid browser CORS/network issues
  try {
    const res = await fetch("/api/upload", {
      method: "POST",
      body: blob,
      headers: { "content-type": "application/octet-stream" },
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Upload route error ${res.status}: ${text}`);
    }
    const data = (await res.json()) as { cid?: string; error?: string };
    if (!data?.cid) throw new Error(data?.error || "Upload failed: no CID returned");
    return { cid: data.cid };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Upload failed: ${message}`);
  }
}

export function filecoinGatewayUrl(cid: string): string {
  return `https://gateway.lighthouse.storage/ipfs/${cid}`;
}

export function gatewayUrls(cid: string): string[] {
  return [
    `https://gateway.lighthouse.storage/ipfs/${cid}`,
    `https://ipfs.io/ipfs/${cid}`,
    `https://cloudflare-ipfs.com/ipfs/${cid}`,
    `https://dweb.link/ipfs/${cid}`,
  ];
}

export async function fetchFromAnyGateway(cid: string): Promise<Response> {
  const urls = gatewayUrls(cid);
  let lastErr: unknown = null;
  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (res.ok) return res;
      lastErr = new Error(`Gateway responded ${res.status} for ${url}`);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("All gateways failed");
}


