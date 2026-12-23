#!/bin/bash
# Per-role route sweep on :3001 — seed role, sweep role-relevant routes,
# record console errors + horizontal overflow. Output: tool-results/sweep-<role>.txt
ROLE=$1
NAME=${2:-"QA $ROLE"}
shift 2 2>/dev/null
ROUTES=("$@")
OUT=/home/z/my-project/tool-results/sweep-$ROLE.txt
: > $OUT
echo "IBAL $ROLE SWEEP $(date)" >> $OUT
for R in "${ROUTES[@]}"; do
  agent-browser open "http://localhost:3001/#/$R" > /dev/null 2>&1
  sleep 2.0
  ERR=$(agent-browser errors 2>/dev/null | grep -v '^\s*$' | grep -v 'Fast Refresh' | head -4)
  OVERFLOW=$(agent-browser eval "(() => { const d=document.documentElement; const w=d.scrollWidth - d.clientWidth; return JSON.stringify({ovf:w}); })()" 2>/dev/null)
  TXTLEN=$(agent-browser eval "document.body.innerText.length" 2>/dev/null)
  echo "=== $R  textlen:$TXTLEN  overflow:$OVERFLOW" >> $OUT
  if [ -n "$ERR" ]; then echo "  ERRORS: $ERR" >> $OUT; fi
  agent-browser errors --clear > /dev/null 2>&1
done
echo "DONE $ROLE" >> $OUT
