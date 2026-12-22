#!/bin/bash
# ============================================================
# IBAL → VERCEL — one command, the whole path.
#
# Usage:
#   VERCEL_TOKEN=<your-token> bash scripts/vercel-deploy.sh
#
# Preconditions (all green as of the Noor Frontier sprint):
#   · `bun run build` passes — verified (206 kB first load)
#   · `bunx tsc --noEmit` clean — verified
#   · robots.txt, sitemap.xml, manifest.webmanifest, icons in public/
#   · OG/Twitter metadata + metadataBase in app/layout.tsx
#
# The project name is ibal-academy; the preferred URL is
# https://ibal-academy.vercel.app — if that subdomain is already
# claimed by another account, Vercel assigns a close variant and
# this script prints the REAL assigned URL. Never trust a URL
# Vercel did not assign.
#
# Optional environment variables (set on Vercel → Settings →
# Environment Variables, or locally in .env.production):
#   NEXT_PUBLIC_SITE_URL   the final https URL (metadataBase)
#   NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY
#     — only needed when the Supabase cloud leg is connected;
#       the app degrades honestly to local state without them.
# ============================================================
set -euo pipefail

: "${VERCEL_TOKEN:?Set VERCEL_TOKEN first — vercel.com/account/tokens}"
PROJECT="${PROJECT:-ibal-academy}"
TEAM_ARG=""
if [ -n "${VERCEL_TEAM_ID:-}" ]; then
  TEAM_ARG="--scope $VERCEL_TEAM_ID"
fi

cd "$(dirname "$0")/.."

echo "── preflight ──"
bunx tsc --noEmit && echo "tsc: clean"
bun run build > /tmp/ibal-vercel-build.log 2>&1 && echo "build: ok ($(grep -o '[0-9]* kB' /tmp/ibal-vercel-build.log | head -1) first load)"

echo "── link (idempotent) ──"
bunx vercel@latest link --yes --project "$PROJECT" $TEAM_ARG --token "$VERCEL_TOKEN"

echo "── deploy (production) ──"
bunx vercel@latest deploy --prod --yes $TEAM_ARG --token "$VERCEL_TOKEN" | tee /tmp/ibal-vercel-url.txt

URL=$(grep -oE 'https://[a-z0-9-]+\.vercel\.app' /tmp/ibal-vercel-url.txt | tail -1 || true)
echo "── verification ──"
if [ -n "$URL" ]; then
  echo "assigned URL: $URL"
  for path in / /robots.txt /sitemap.xml /manifest.webmanifest /icon-512.png; do
    CODE=$(curl -s -o /dev/null -w "%{http_code}" "$URL$path" --max-time 20 || echo "000")
    echo "  $path → $CODE"
  done
  echo "metadataBase note: if the URL above is not https://ibal-academy.vercel.app,"
  echo "set NEXT_PUBLIC_SITE_URL=$URL in Vercel → Settings → Environment Variables and redeploy."
else
  echo "no URL printed — check /tmp/ibal-vercel-url.txt"
  exit 1
fi
