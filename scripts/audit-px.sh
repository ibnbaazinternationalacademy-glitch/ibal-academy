#!/bin/bash
# PRODUCT EXPERIENCE AUDIT — capture every major experience at a given viewport
# usage: bash scripts/audit-px.sh <width> <height> <outdir> [routes-space-separated]
set -u
W=$1; H=$2; OUT=$3; ROUTES=${4:-"home social social/reels learn learn/course/mulk learn/lesson/mulk learn/quiz quran quran/surah/1 live live/waiting live/replay classroom library library/reader/b1 messages messages/thread profile profile/settings groups groups/detail/g1 institution"}
agent-browser set viewport $W $H > /dev/null 2>&1
for r in $ROUTES; do
  safe=$(echo "$r" | tr '/' '_')
  agent-browser open "http://localhost:3000/#/$r" > /dev/null 2>&1
  sleep 1.8
  agent-browser screenshot "$OUT/$safe.png" > /dev/null 2>&1
  ERRS=$(agent-browser errors 2>&1 | rg -v "Chrome|launched|✓|DevTools" | head -2)
  OVER=$(agent-browser eval 'var bad=[...document.querySelectorAll("*")].filter(function(e){ if(e.scrollWidth <= e.clientWidth + 8 || e.clientWidth <= 0) return false; if(String(e.className).includes("pointer-events-none")) return false; if(e.closest(".overflow-hidden,[class*=overflow-hidden]")) return false; if(getComputedStyle(e).position === "fixed") return false; if(e.closest("[aria-hidden=\"true\"]")) return false; if(["hidden","clip","auto","scroll"].includes(getComputedStyle(e).overflowX)) return false; var right=e.getBoundingClientRect().right; var dec=[...e.querySelectorAll("*")].some(function(c){return c.closest("[aria-hidden=\"true\"]")&&c.getBoundingClientRect().right>right+4}); if(dec&&!e.textContent.trim()) return false; return true}).map(function(e){return e.tagName+"." + String(e.className).split(" ").slice(0,2).join(".")}).slice(0,4).join(",")' 2>&1 | tail -1)
  echo "== #/$r → $safe.png | overflow: ${OVER:-none} | err: ${ERRS:-none}"
done
