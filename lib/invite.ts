"use client";

/* ============================================================
   THE INVITATION — links that carry their giver, and every door
   a shared link may knock on.

   A share link carries two riders when they exist:
     ?ref=<user id>   — the hand that passed the link along
     ?s=<stream id>   — the broadcast the link was born in
   Both survive the /seminar path's redirect, are stashed once at
   boot (stashInviteFromLocation), and are read by the room
   (readInvite) to greet the guest honestly. Nothing here
   invents an attribution: a rider that is absent stays absent.
   ============================================================ */

export type Invite = { ref: string | null; streamHint: string | null };

const KEY = "ibal.invite.v1";

/* the stash — one boot, one write: the riders survive the redirect
   and any number of route changes inside the app */
export function stashInviteFromLocation(): void {
  if (typeof window === "undefined") return;
  try {
    const riders = new URLSearchParams();
    /* form 1 — riders on the search: /seminar?s=…&ref=…#/seminar */
    if (window.location.search) {
      for (const [k, v] of new URLSearchParams(window.location.search)) {
        if (k === "s" || k === "ref") riders.set(k, v);
      }
    }
    /* form 2 — riders inside the hash: /#/seminar?s=…&ref=… */
    const hash = window.location.hash.replace(/^#\/?/, "");
    const qi = hash.indexOf("?");
    if (qi >= 0) {
      for (const [k, v] of new URLSearchParams(hash.slice(qi + 1))) {
        if (k === "s" || k === "ref") riders.set(k, v);
      }
    }
    if (!riders.size) return;
    const invite: Invite = { ref: riders.get("ref"), streamHint: riders.get("s") };
    sessionStorage.setItem(KEY, JSON.stringify(invite));
    /* the hash form must not leave a query behind — the router would
       otherwise meet a route it cannot name */
    if (qi >= 0) {
      const clean = `#/${hash.slice(0, qi)}`;
      if (window.location.hash !== clean) window.history.replaceState(null, "", clean);
    }
  } catch { /* private mode — the riders fall away, honestly */ }
}

export function readInvite(): Invite {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return { ref: null, streamHint: null };
    const inv = JSON.parse(raw) as Invite;
    return { ref: inv.ref ?? null, streamHint: inv.streamHint ?? null };
  } catch {
    return { ref: null, streamHint: null };
  }
}

/* a share link, built with the riders this hand can honestly carry */
export function buildShareUrl(base: string, opts?: { streamId?: string | null; refId?: string | null }): string {
  const params = new URLSearchParams();
  if (opts?.streamId) params.set("s", opts.streamId);
  if (opts?.refId) params.set("ref", opts.refId);
  const q = params.toString();
  return q ? `${base}?${q}` : base;
}

/* WhatsApp — wa.me opens the installed app on a phone and
   web.whatsapp.com on a desktop, with the message pre-filled
   and the link ready to send. */
export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
