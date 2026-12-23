#!/bin/bash
# IBAL route sweep — student role, mobile 375px
# Navigates every route, waits, captures: console errors, horizontal overflow, body text length
OUT=/home/z/my-project/tool-results/sweep-student.txt
: > $OUT
ROUTES=(
  "home" "learn" "social" "quran" "live" "groups" "classroom" "library"
  "profile" "messages" "institution" "tools" "invite" "seminar" "noor" "ops"
  "learn/course/mulk" "learn/lesson/mulk" "learn/quiz"
  "social/reels" "social/profile/mk" "groups/detail/g1"
  "live/waiting" "live/replay" "library/reader/b2" "quran/surah/1"
  "profile/settings" "messages/thread/c1"
)
echo "IBAL STUDENT SWEEP $(date)" >> $OUT
for R in "${ROUTES[@]}"; do
  agent-browser open "http://localhost:3001/#/$R" > /dev/null 2>&1
  sleep 2.2
  ERR=$(agent-browser errors 2>/dev/null | grep -v '^\s*$' | grep -v 'Fast Refresh' | head -5)
  OVERFLOW=$(agent-browser eval "(() => { const d=document.documentElement; const w=d.scrollWidth - d.clientWidth; const bad=[...document.querySelectorAll('*')].filter(el=>el.getBoundingClientRect().right > d.clientWidth + 2 && el.getBoundingClientRect().width > 20).slice(0,3).map(el=>el.tagName+'.'+(el.className&&el.className.toString?el.className.toString().slice(0,50):'')); return JSON.stringify({ovf:w, bad}); })()" 2>/dev/null)
  TXTLEN=$(agent-browser eval "document.body.innerText.length" 2>/dev/null)
  {
    echo "=== $R"
    echo "  textlen: $TXTLEN"
    echo "  overflow: $OVERFLOW"
    if [ -n "$ERR" ]; then echo "  ERRORS: $ERR"; fi
  } >> $OUT
  agent-browser errors --clear > /dev/null 2>&1
done
echo "SWEEP DONE" >> $OUT
