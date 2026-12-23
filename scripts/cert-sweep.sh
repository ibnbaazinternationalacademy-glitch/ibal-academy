#!/bin/bash
# ZERO-TRUST CERTIFICATION SWEEP — every route, two viewports.
# Captures per route: console errors, honest horizontal overflow,
# H1 presence, body text length, screenshot evidence.
OUT=/home/z/my-project/docs/certification
mkdir -p $OUT
PORT=${1:-3000}
VIEWPORT=${2:-"390 844"}
TAG=${3:-mobile}
: > /tmp/sweep-$TAG.txt

ROUTES=(
  "home" "learn" "social" "quran" "live" "groups" "classroom" "library"
  "profile" "messages" "institution" "tools" "invite" "seminar" "ops"
  "terminal" "noor" "profile/settings"
  "learn/course/mulk" "learn/lesson/mulk" "learn/quiz"
  "social/reels" "social/profile/mk" "groups/detail/g1"
  "live/waiting" "live/replay" "library/reader/b1" "quran/surah/1"
  "messages/thread/c-cl"
)

OVER_JS='[...document.querySelectorAll("*")].filter(function(e){ if(e.scrollWidth <= e.clientWidth + 8 || e.clientWidth <= 0) return false; if(String(e.className).includes("pointer-events-none")) return false; if(e.closest(".overflow-hidden,[class*=overflow-hidden]")) return false; if(getComputedStyle(e).position === "fixed") return false; if(e.closest("[aria-hidden=\"true\"]")) return false; if(["hidden","clip","auto","scroll"].includes(getComputedStyle(e).overflowX)) return false; var right = e.getBoundingClientRect().right; var decorative = [...e.querySelectorAll("*")].some(function(c){ return c.closest("[aria-hidden=\"true\"]") && c.getBoundingClientRect().right > right + 4; }); if(decorative && !e.textContent.trim()) return false; return true; }).length'

agent-browser set viewport $VIEWPORT > /dev/null 2>&1

for R in "${ROUTES[@]}"; do
  agent-browser open "http://localhost:$PORT/#/$R" > /dev/null 2>&1
  sleep 2.4
  ERRS=$(agent-browser errors 2>&1 | grep -v "Chrome 158\|launched browser\|✓" | grep -v "^\s*$" | head -3)
  OVER=$(agent-browser eval "$OVER_JS" 2>&1 | tail -1)
  H1=$(agent-browser eval "document.querySelector('h1')?.textContent?.slice(0,44)?.trim() || 'NO H1'" 2>&1 | tail -1)
  LEN=$(agent-browser eval "document.body.innerText.length" 2>&1 | tail -1)
  SLUG=$(echo "$R" | tr '/' '_')
  agent-browser screenshot "$OUT/$TAG-$SLUG.png" > /dev/null 2>&1
  {
    echo "== #/$R | h1: $H1 | text: $LEN | overflow-els: $OVER | errors: ${ERRS:-none}"
    if [ -n "$ERRS" ]; then echo "   !! $ERRS"; fi
  } >> /tmp/sweep-$TAG.txt
  agent-browser errors --clear > /dev/null 2>&1
done
echo "SWEEP $TAG DONE" >> /tmp/sweep-$TAG.txt
cat /tmp/sweep-$TAG.txt
