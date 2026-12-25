import { NextRequest, NextResponse } from "next/server";

/* ============================================================
   /api/translate — the platform's translation door.

   An honest proxy, never a pretender: when TRANSLATE_URL is
   unset in the environment the door answers 501 and this
   platform says plainly that no engine is configured — no
   invented translations, ever.

   OPERATOR SETUP (see scripts/translate_service.py for the
   local argos-translate companion):
     TRANSLATE_URL=https://<host>/translate
   The upstream accepts LibreTranslate's shape and answers
   { translatedText } — the shape the companion service also
   speaks, so any LibreTranslate-compatible engine serves.

   Request:  POST { text: string, to: "ar"|"en", from?: "en"|"ar" }
   Response: { translatedText: string }
   ============================================================ */

export const dynamic = "force-dynamic";

const KNOWN = new Set(["en", "ar"]);

export async function GET() {
  const url = process.env.TRANSLATE_URL;
  return NextResponse.json({
    configured: !!url,
    engine: url ? "libretranslate-compatible" : "none",
    note: url ? undefined : "Set TRANSLATE_URL in the environment to point at a LibreTranslate-compatible service — scripts/translate_service.py ships as the local companion.",
  });
}

export async function POST(req: NextRequest) {
  const url = process.env.TRANSLATE_URL;
  if (!url) {
    return NextResponse.json(
      { error: "no translation engine is configured — set TRANSLATE_URL" },
      { status: 501 },
    );
  }
  let body: { text?: string; to?: string; from?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "the request could not be read" }, { status: 400 });
  }
  const text = (body.text ?? "").trim();
  const to = (body.to ?? "").toLowerCase();
  const from = (body.from ?? "").toLowerCase();
  if (!text) return NextResponse.json({ error: "no text was given" }, { status: 400 });
  if (!KNOWN.has(to)) return NextResponse.json({ error: `the target tongue "${body.to}" is not carried — en, ar` }, { status: 400 });

  const upstream = {
    q: text.slice(0, 5000),
    source: KNOWN.has(from) ? from : "auto",
    target: to,
    format: "text",
  };
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(upstream),
      signal: AbortSignal.timeout(12000),
    });
    const data = (await r.json().catch(() => null)) as { translatedText?: string; error?: string } | null;
    if (!r.ok || !data?.translatedText) {
      return NextResponse.json(
        { error: data?.error ?? `the engine answered ${r.status}` },
        { status: 502 },
      );
    }
    return NextResponse.json({ translatedText: data.translatedText });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "the engine was unreachable" },
      { status: 502 },
    );
  }
}
