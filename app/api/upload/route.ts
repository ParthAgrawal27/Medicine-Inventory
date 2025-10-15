import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.NEXT_PUBLIC_LIGHTHOUSE_API_KEY || process.env.LIGHTHOUSE_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "Missing LIGHTHOUSE_API_KEY (or NEXT_PUBLIC_LIGHTHOUSE_API_KEY)" }),
        { status: 500, headers: { "content-type": "application/json" } }
      );
    }

    const buf = await req.arrayBuffer();
    if (!buf || buf.byteLength === 0) {
      return new Response(JSON.stringify({ error: "Empty request body" }), {
        status: 400,
        headers: { "content-type": "application/json" },
      });
    }

    const form = new FormData();
    const blob = new Blob([buf], { type: "application/octet-stream" });
    form.append("file", blob, "record.enc");

    const upstream = await fetch("https://node.lighthouse.storage/api/v0/add", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: form as any,
    });

    let json: any = null;
    try {
      json = await upstream.json();
    } catch {
      const text = await upstream.text();
      return new Response(
        JSON.stringify({ error: `Upstream error ${upstream.status}: ${text}` }),
        { status: 502, headers: { "content-type": "application/json" } }
      );
    }

    const cid = json?.Hash as string | undefined;
    if (!upstream.ok || !cid) {
      return new Response(
        JSON.stringify({ error: json?.error || `Upload failed`, details: json }),
        { status: 502, headers: { "content-type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ cid }), {
      status: 200,
      headers: { "content-type": "application/json", "cache-control": "no-store" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { "content-type": "application/json" },
    });
  }
}


