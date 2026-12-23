import { NextRequest, NextResponse } from "next/server";

/* ============================================================
   THE DESIGN LAB GATE — server-side, fail-closed.

   /design is the internal design language. It is not part of
   the public product: any request without the lab key receives
   an empty 404, and the route's existence itself stays hidden.

   Internal access: /design?lab_key=<LAB_ACCESS_KEY> once — the
   gate plants an httpOnly, secure, strict cookie and the door
   stays open for 30 days on that device.

   The comparison runs on Web Crypto (the Edge runtime's native
   crypto): both keys are SHA-256 digested and folded with a
   constant-time XOR — no length or prefix of the real key can
   leak through timing.

   Fail-closed by construction: with LAB_ACCESS_KEY unset the
   lab answers 404 to everyone, including the owner.
   ============================================================ */

async function sameKey(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const ha = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(a)));
  const hb = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(b)));
  let diff = 0;
  for (let i = 0; i < ha.length; i++) diff |= ha[i] ^ hb[i];
  return diff === 0;
}

export async function middleware(req: NextRequest) {
  const labKey = process.env.LAB_ACCESS_KEY ?? "";
  const urlKey = req.nextUrl.searchParams.get("lab_key") ?? "";
  const cookieKey = req.cookies.get("ibal_lab")?.value ?? "";

  const urlOk = !!(urlKey && labKey && (await sameKey(urlKey, labKey)));
  const cookieOk = !urlOk && !!(cookieKey && labKey && (await sameKey(cookieKey, labKey)));

  if (!urlOk && !cookieOk) return new NextResponse(null, { status: 404 });

  const res = NextResponse.next();
  if (urlOk) {
    res.cookies.set("ibal_lab", labKey, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      maxAge: 60 * 60 * 24 * 30,
      path: "/",
    });
  }
  return res;
}

export const config = { matcher: ["/design"] };
