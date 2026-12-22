#!/bin/bash
# EXPERIENCE SWEEP — 20 production routes: errors, honest overflow, h1
# Overflow truth rules: a flagged element must be (a) user-facing, (b) not
# self-clipped, (c) not inside a hidden or aria-hidden subtree, (d) not
# bleeding only because a decorative aria-hidden child (glow, aura) pokes out.
ROUTES=("social" "learn" "quran" "groups" "classroom" "library" "profile" "institution" "live" "social/reels" "learn/course/mulk" "learn/lesson/mulk" "learn/quiz" "live/waiting" "live/replay" "groups/detail/g1" "library/reader/b1" "quran/surah/1" "profile/settings" "social/profile/mk")
OVER_JS='[...document.querySelectorAll("*")].filter(function(e){ if(e.scrollWidth <= e.clientWidth + 8 || e.clientWidth <= 0) return false; if(String(e.className).includes("pointer-events-none")) return false; if(e.closest(".overflow-hidden,[class*=overflow-hidden]")) return false; if(getComputedStyle(e).position === "fixed") return false; if(e.closest("[aria-hidden=\"true\"]")) return false; if(["hidden","clip","auto","scroll"].includes(getComputedStyle(e).overflowX)) return false; var right = e.getBoundingClientRect().right; var decorative = [...e.querySelectorAll("*")].some(function(c){ return c.closest("[aria-hidden=\"true\"]") && c.getBoundingClientRect().right > right + 4; }); if(decorative && !e.textContent.trim()) return false; return true; }).length'
for r in "${ROUTES[@]}"; do
  agent-browser open "http://localhost:3000/#/$r" > /dev/null 2>&1
  sleep 1.6
  ERRS=$(agent-browser errors 2>&1 | rg -v "Chrome 158|launched browser|✓" | head -3)
  OVER=$(agent-browser eval "$OVER_JS" 2>&1 | tail -1)
  H1=$(agent-browser eval "document.querySelector('h1')?.textContent?.slice(0,40) || 'NO H1'" 2>&1 | tail -1)
  echo "== #/$r | h1: $H1 | overflow-els: $OVER | errors: ${ERRS:-none}"
done
