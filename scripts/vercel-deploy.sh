#!/bin/bash
# ============================================================
# IBAL → VERCEL — one command, the whole path.
#
# Usage:
#   VERCEL_TOKEN=<your-token> bash scripts/vercel-deploy.sh
#
# Preconditions (all green at this HEAD):
#   · `npm run build` passes — verified
#   · `npx tsc --noEmit` clean — verified
#   · robots.txt, sitemap.xml, manifest.webmanifest, icons in public/
#   · OG/Twitter metadata + metadataBase in app/layout.tsx
#
# The project name is ibal-academy; the preferred URL is
# https://ibal-academy.vercel.app — if that subdomain is already
# claimed by another account, Vercel assigns a close variant and
# this script prints the REAL assigned URL. Never trust a URL
# Vercel did not assign.
#
# Required environment variables (Vercel → Settings → Environment
# Variables, Production/Preview — see .env.example for the full list):
#   NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY
#     — the cloud leg; without them the app runs as an honest local
#       study (NOT what production wants)
# Optional:
#   NEXT_PUBLIC_SITE_URL   the final https URL (metadataBase)
#   TURN_URLS / TURN_SECRET / TURN_TTL
#     — the relay door /api/turn (without them: honest STUN-only)
#   LAB_ACCESS_KEY         the /design lab key (unset = fail-closed)
#   TRANSLATE_URL          a LibreTranslate-compatible engine
#
# Migrations FIRST: the Supabase migrations (see RELEASE_RUNBOOK.md §2)
# must be applied before this branch's client is expected to use them.
# The recommended order for zero user-facing breakage is documented in
# the runbook: deploy this client (it degrades honestly against the old
# schema), then apply 0010–0014 immediately, then re-run the probes.
# ============================================================
set -euo pipefail

: "${VERCEL_TOKEN:?Set VERCEL_TOKEN first — vercel.com/account/tokens}"
PROJECT="${PROJECT:-ibal-academy}"
TEAM_ARG=""
if [ -n "${VERCEL_TEAM_ID:-}" ]; then
  TEAM_ARG="--scope $VERCEL_TEAM_ID"
fi

# bun when present, npx otherwise — the path must not depend on a
# tool the deploy machine happens to lack (rehearsal finding)
if command -v bunx >/dev/null 2>&1; then
  X="bunx"
elif command -v npx >/dev/null 2>&1; then
  X="npx"
else
  echo "neither bunx nor npx found — install Node or Bun first" >&2
  exit 1
fi

cd "$(dirname "$0")/.."

echo "── preflight ──"
$X tsc --noEmit && echo "tsc: clean"
$X next build > /tmp/ibal-vercel-build.log 2>&1 && echo "build: ok ($(grep -o '[0-9]* kB' /tmp/ibal-vercel-build.log | head -1) first load)"

echo "── link (idempotent) ──"
$X vercel@latest link --yes --project "$PROJECT" $TEAM_ARG --token "$VERCEL_TOKEN"

echo "── deploy (production) ──"
$X vercel@latest deploy --prod --yes $TEAM_ARG --token "$VERCEL_TOKEN" | tee /tmp/ibal-vercel-url.txt

URL=$(grep -oE 'https://[a-z0-9-]+\.vercel\.app' /tmp/ibal-vercel-url.txt | tail -1 || true)
echo "── verification ──"
if [ -n "$URL" ]; then
  echo "assigned URL: $URL"
  for path in / /robots.txt /sitemap.xml /manifest.webmanifest /icon-512.png /api/turn; do
    CODE=$(curl -s -o /dev/null -w "%{http_code}" "$URL$path" --max-time 20 || echo "000")
    echo "  $path → $CODE"
  done
  echo "metadataBase note: if the URL above is not https://ibal-academy.vercel.app,"
  echo "set NEXT_PUBLIC_SITE_URL=$URL in Vercel → Settings → Environment Variables and redeploy."
else
  echo "no URL printed — check /tmp/ibal-vercel-url.txt"
  exit 1
fi
