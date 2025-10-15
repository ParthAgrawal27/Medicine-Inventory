import { NextRequest } from "next/server";

const GATEWAYS = (cid: string) => [
  `https://gateway.lighthouse.storage/ipfs/${cid}`,
  `https://ipfs.io/ipfs/${cid}`,
  `https://cloudflare-ipfs.com/ipfs/${cid}`,
  `https://dweb.link/ipfs/${cid}`,
];

async function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, {
      cache: "no-store",
      redirect: "follow",
      signal: controller.signal,
    });
    return res;
  } finally {
    clearTimeout(id);
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { cid: string } }
) {
  const { cid } = params;
  const urls = GATEWAYS(cid);
  let lastErr: unknown = null;
  for (const url of urls) {
    try {
      const res = await fetchWithTimeout(url, 15000);
      if (res.ok) {
        const contentType = res.headers.get("content-type") || "application/octet-stream";
        const buf = await res.arrayBuffer();
        return new Response(buf, {
          status: 200,
          headers: {
            "content-type": contentType,
            "cache-control": "no-store",
          },
        });
      }
      lastErr = new Error(`Gateway responded ${res.status} for ${url}`);
    } catch (e) {
      lastErr = e;
    }
  }
  const message = lastErr instanceof Error ? lastErr.message : "All gateways failed";
  return new Response(JSON.stringify({ error: message }), { status: 502, headers: { "content-type": "application/json" } });
}


