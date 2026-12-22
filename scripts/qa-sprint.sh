#!/bin/bash
# PLATFORM EXCELLENCE SWEEP — every route × every role.
# Checks: console errors, honest overflow, h1 presence.
# The role decides the building, so the role decides the route list.
BASE="http://localhost:3000/#"
OVER_JS='[...document.querySelectorAll("*")].filter(function(e){ if(e.scrollWidth <= e.clientWidth + 8 || e.clientWidth <= 0) return false; if(String(e.className).includes("pointer-events-none")) return false; if(e.closest(".overflow-hidden,[class*=overflow-hidden]")) return false; if(getComputedStyle(e).position === "fixed") return false; if(e.closest("[aria-hidden=\"true\"]")) return false; if(["hidden","clip","auto","scroll"].includes(getComputedStyle(e).overflowX)) return false; var right = e.getBoundingClientRect().right; var decorative = [...e.querySelectorAll("*")].some(function(c){ return c.closest("[aria-hidden=\"true\"]") && c.getBoundingClientRect().right > right + 4; }); if(decorative && !e.textContent.trim()) return false; if(e.querySelector("[role=tooltip]")) return false; return true; }).length'

set_role() {
  agent-browser eval "
  (() => {
    const s = JSON.parse(localStorage.getItem('ibal.state.v1') || '{}');
    s.user = Object.assign({name:'Idris Karim',initials:'IK',ar:'إدريس كريم',interests:['Tafsīr','Arabic'],arabicLevel:'reading',goalMinutes:30,institution:null,intention:'understand'}, s.user || {});
    s.user.role = '$1';
    if ('$1' === 'owner' || '$1' === 'staff') s.user.institution = 'Bayt al-Ulum Institute';
    localStorage.setItem('ibal.state.v1', JSON.stringify(s));
    return 'role=' + s.user.role;
  })()" > /dev/null 2>&1
}

sweep() {
  local role="$1"; shift
  set_role "$role"
  for r in "$@"; do
    agent-browser open "$BASE/$r" > /dev/null 2>&1
    sleep 2.2
    ERRS=$(agent-browser errors 2>&1 | rg -v "Chrome 158|launched browser|✓|No errors" | head -3)
    OVER=$(agent-browser eval "$OVER_JS" 2>&1 | tail -1)
    H1=$(agent-browser eval "document.querySelector('h1')?.textContent?.slice(0,44) || 'NO H1'" 2>&1 | tail -1)
    echo "== [$role] #/$r | h1: $H1 | overflow: $OVER | errors: ${ERRS:-none}"
  done
}

echo "──────── STUDENT ────────"
sweep student "home" "learn" "quran" "library" "live" "classroom" "groups" "social" "messages" "tools" "invite" "profile" "profile/settings"

echo "──────── TEACHER ────────"
sweep teacher "home" "classroom" "live/waiting" "tools"

echo "──────── OWNER ────────"
sweep owner "home" "institution" "classroom"

echo "──────── STAFF ────────"
sweep staff "home" "institution"

echo "──────── MODERATOR ────────"
sweep moderator "home" "ops"

echo "──────── SUPER ADMIN ────────"
sweep admin "home" "ops" "institution"

echo "──────── IMMERSIVE ────────"
sweep student "messages/thread" "live/room" "social/reels" "learn/lesson/mulk" "quran/surah/1" "library/reader/b1" "learn/quiz" "groups/detail/g1" "social/profile/mk" "live/replay"
echo "──────── SWEEP COMPLETE ────────"
