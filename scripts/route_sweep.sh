#!/bin/bash
# RULE ZERO route sweep: visit every hash route, capture errors/console/overflow + screenshot.
SHOTS=${SHOTS:-/tmp/shots}
mkdir -p "$SHOTS"
ROUTES="home learn learn/quiz library live live/replay seminar groups social social/reels messages quran noor profile profile/settings classroom tools ops terminal invite institution"
for r in $ROUTES; do
  agent-browser open "http://localhost:3000/#/$r" >/dev/null 2>&1
  sleep 1.6
  slug=$(echo "$r" | tr '/' '_')
  agent-browser screenshot "$SHOTS/$slug.png" >/dev/null 2>&1
  ERRS=$(agent-browser errors 2>/dev/null | grep -c "Error\|error" || true)
  CONS=$(agent-browser console 2>/dev/null | grep -ci "error\|warn" || true)
  OVER=$(agent-browser eval "document.documentElement.scrollWidth > document.documentElement.clientWidth + 2 ? 'H-OVERFLOW' : 'ok'" 2>/dev/null | tail -1)
  H1=$(agent-browser eval "(document.querySelector('h1')||{}).textContent || '(no h1)'" 2>/dev/null | tail -1)
  CLICKABLE=$(agent-browser eval "document.querySelectorAll('button,a[href],[role=button]').length" 2>/dev/null | tail -1)
  echo "ROUTE #/$r | h1: $H1 | buttons: $CLICKABLE | overflow: $OVER | pageErrors: $ERRS | consoleErrWarn: $CONS"
done
