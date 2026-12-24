"use client";

/* ============================================================
   THE DOOR — real authentication, honest in every state.

   Every function here talks to Supabase Auth when the cloud
   is configured and returns a typed result the screens can
   trust. When the cloud is not configured the result says so
   plainly (`local: true`) — no screen may pretend an email
   was sent or an account was created when it was not.

   The rule of the door: the platform never lies about what
   happened. Errors arrive as the server wrote them, lightly
   re-worded for hands; success carries the real session.
   ============================================================ */

import { supabase, isCloudConfigured } from "@/lib/supabase";

export type AuthResult =
  | { ok: true; needsEmailConfirm: boolean }
  | { ok: false; error: string; local?: boolean };

/* the server's words, made kind without hiding what happened */
function humanAuthError(raw: string): string {
  const m = raw.toLowerCase();
  if (m.includes("invalid login credentials") || m.includes("invalid_credentials"))
    return "That email and password do not open an account here. Check them, or begin a new account.";
  if (m.includes("email not confirmed"))
    return "The address has not been confirmed yet — the letter with your way in may still be traveling.";
  if (m.includes("user already registered") || m.includes("already been registered"))
    return "An account already studies under this address — sign in instead, or recover the password.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "The door is resting — too many attempts in a short while. Give it a minute and try again.";
  if (m.includes("password") && m.includes("short"))
    return "Six quiet characters is the smallest key we accept.";
  if (m.includes("failed to fetch") || m.includes("network"))
    return "The road to the platform faltered — check the connection and try again.";
  if (m.includes("signup requires a valid password"))
    return "Six quiet characters is the smallest key we accept.";
  return raw;
}

/* ---- create an account ---------------------------------------- */

export async function signUp(email: string, password: string, name?: string): Promise<AuthResult> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured", local: true };
  const { data, error } = await db.auth.signUp({
    email: email.trim(),
    password,
    options: {
      /* the name the hand wrote travels with the account — the
         server's profile row derives its identity from it */
      data: name?.trim() ? { name: name.trim(), full_name: name.trim() } : undefined,
      /* after the confirm letter, the link returns to the academy */
      emailRedirectTo:
        typeof window !== "undefined"
          ? `${window.location.origin}${window.location.pathname}#/home`
          : undefined,
    },
  });
  if (error) return { ok: false, error: humanAuthError(error.message) };
  /* a session right away means confirmation is off or already done;
     otherwise the letter is on its way — say so */
  return { ok: true, needsEmailConfirm: !data.session };
}

/* ---- sign in ---------------------------------------------------- */

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured", local: true };
  const { error } = await db.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) return { ok: false, error: humanAuthError(error.message) };
  return { ok: true, needsEmailConfirm: false };
}

/* ---- the way back in (password recovery) ------------------------ */

export async function sendRecoveryLetter(email: string): Promise<AuthResult> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured", local: true };
  const { error } = await db.auth.resetPasswordForEmail(email.trim(), {
    redirectTo:
      typeof window !== "undefined"
        ? `${window.location.origin}${window.location.pathname}#/profile/settings`
        : undefined,
  });
  if (error) return { ok: false, error: humanAuthError(error.message) };
  return { ok: true, needsEmailConfirm: false };
}

/* ---- continue with Google ---------------------------------------- */

export async function signInWithGoogle(): Promise<AuthResult> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured", local: true };
  const { error } = await db.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo:
        typeof window !== "undefined"
          ? `${window.location.origin}${window.location.pathname}#/home`
          : undefined,
    },
  });
  if (error) return { ok: false, error: humanAuthError(error.message) };
  /* OAuth leaves the page — if we are still here it failed */
  return { ok: true, needsEmailConfirm: false };
}

/* ---- leave -------------------------------------------------------- */

/** Sign out on this device; `everywhere` revokes all sessions. */
export async function signOut(everywhere = false): Promise<AuthResult> {
  const db = await supabase();
  if (!db) return { ok: false, error: "cloud-not-configured", local: true };
  const { error } = await db.auth.signOut({ scope: everywhere ? "global" : "local" });
  if (error) return { ok: false, error: humanAuthError(error.message) };
  return { ok: true, needsEmailConfirm: false };
}

/* ---- the identity the session carries ----------------------------- */

export type SessionIdentity = {
  id: string;
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
  confirmed: boolean;
};

export async function currentIdentity(): Promise<SessionIdentity | null> {
  const db = await supabase();
  if (!db) return null;
  const { data } = await db.auth.getSession();
  const u = data.session?.user;
  if (!u) return null;
  const meta = (u.user_metadata ?? {}) as Record<string, string | undefined>;
  return {
    id: u.id,
    email: u.email ?? null,
    name: meta.full_name || meta.name || null,
    avatarUrl: meta.avatar_url || meta.picture || null,
    confirmed: !!u.email_confirmed_at || !!u.phone_confirmed_at,
  };
}

/* ---- the session listener — the app re-lights around it ----------- */

export async function onAuthChange(cb: (identity: SessionIdentity | null) => void): Promise<() => void> {
  const db = await supabase();
  if (!db) return () => {};
  const { data } = db.auth.onAuthStateChange((_event, session) => {
    const u = session?.user;
    if (!u) return cb(null);
    const meta = (u.user_metadata ?? {}) as Record<string, string | undefined>;
    cb({
      id: u.id,
      email: u.email ?? null,
      name: meta.full_name || meta.name || null,
      avatarUrl: meta.avatar_url || meta.picture || null,
      confirmed: !!u.email_confirmed_at || !!u.phone_confirmed_at,
    });
  });
  return () => data.subscription.unsubscribe();
}

export { isCloudConfigured };
