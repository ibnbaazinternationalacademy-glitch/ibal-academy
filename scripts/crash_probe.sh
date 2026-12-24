#!/bin/bash
# Fresh-load crash probe: full reload per route, detect the error card + capture real page errors.
for r in library social groups messages live seminar quran noor profile tools classroom ops; do
  agent-browser errors --clear >/dev/null 2>&1
  agent-browser console --clear >/dev/null 2>&1
  agent-browser open "http://localhost:3000/#/$r" >/dev/null 2>&1
  sleep 2.2
  FALTER=$(agent-browser eval "document.body.innerText.includes('did not arrive') ? 'FALTERED' : 'rendered'" 2>/dev/null | tail -1)
  H=$(agent-browser eval "(document.querySelector('main h1, main h2')||{}).textContent || '(none)'" 2>/dev/null | tail -1)
  ERR=$(agent-browser errors 2>/dev/null | grep -v '^$' | head -1 | cut -c1-120)
  echo "#/$r => $FALTER | first heading: $H | pageError: ${ERR:-none}"
done
