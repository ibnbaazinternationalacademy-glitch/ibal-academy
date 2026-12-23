"use client";

/* ============================================================
   THE CLOUD — the platform's own door to Supabase.

   One client, created lazily, configured by the environment.
   The two variables are publishable by design: the URL names
   the project, the anon key rides with every request and the
   database's row-level security decides what it may touch.
   No secret ever lives here or in the bundle.

   The SDK itself is a lazy import: the first paint of the
   academy never waits for it — the door is wired the first
   time a hand actually reaches for auth. `isCloudConfigured()`
   reads only the environment and costs nothing.

   When the environment is absent (a laptop clone, a preview
   build), the app is NOT broken — it runs as an honest local
   study: everything works on this device, and the UI says so.
   ============================================================ */

import type { SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;
let loading: Promise<SupabaseClient | null> | null = null;
let checked = false;
let configured = false;

function readEnv(): { url: string; key: string } | null {
  if (typeof window === "undefined") return null;
  const url =
    (window as unknown as { __IBAL_SUPABASE_URL__?: string }).__IBAL_SUPABASE_URL__ ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "";
  const key =
    (window as unknown as { __IBAL_SUPABASE_ANON_KEY__?: string }).__IBAL_SUPABASE_ANON_KEY__ ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";
  if (!url || !key || !/^https?:\/\/.+/.test(url)) return null;
  return { url, key };
}

/** True when the environment carries a real project configuration. */
export function isCloudConfigured(): boolean {
  if (!checked) {
    checked = true;
    configured = readEnv() !== null;
  }
  return configured;
}

/** The shared client, assembled on first need — null when unconfigured. */
export async function supabase(): Promise<SupabaseClient | null> {
  if (!isCloudConfigured()) return null;
  if (client) return client;
  loading = loading ?? (async () => {
    const env = readEnv()!;
    const { createClient } = await import("@supabase/supabase-js");
    client = createClient(env.url, env.key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true, // OAuth + recovery links land here
      },
    });
    return client;
  })();
  return loading;
}
