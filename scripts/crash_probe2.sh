#!/bin/bash
# Fresh-load probe v2: cache-buster forces a REAL document navigation each time.
N=0
for r in library social groups messages live seminar quran noor profile tools classroom ops terminal invite institution profile/settings live/replay learn/quiz; do
  N=$((N+1))
  agent-browser errors --clear >/dev/null 2>&1
  agent-browser console --clear >/dev/null 2>&1
  agent-browser open "http://localhost:3000/?fresh=$N#/$r" >/dev/null 2>&1
  sleep 2.4
  FALTER=$(agent-browser eval "document.body.innerText.includes('did not arrive') ? 'FALTERED' : 'rendered'" 2>/dev/null | tail -1)
  H=$(agent-browser eval "(document.querySelector('main h1, main h2')||{}).textContent || '(none)'" 2>/dev/null | tail -1)
  ERR=$(agent-browser console 2>/dev/null | grep -i "error" | head -1 | cut -c1-150)
  echo "#/$r => $FALTER | heading: $H | err: ${ERR:-none}"
done
