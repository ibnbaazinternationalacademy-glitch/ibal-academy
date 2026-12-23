#!/bin/bash
# Multi-viewport overflow + error sweep on key routes (student role)
OUT=/home/z/my-project/tool-results/sweep-viewports.txt
: > $OUT
echo "VIEWPORT SWEEP $(date)" >> $OUT
agent-browser set viewport 390 844 > /dev/null
for R in home learn live noor ops institution messages; do
  agent-browser open "http://localhost:3001/#/$R" > /dev/null; sleep 1.8
  O=$(agent-browser eval "document.documentElement.scrollWidth - document.documentElement.clientWidth" 2>/dev/null)
  E=$(agent-browser errors 2>/dev/null | grep -v 'Fast Refresh' | grep -v '^\s*$' | head -2)
  echo "390  $R ovf:$O $E" >> $OUT
  agent-browser errors --clear > /dev/null 2>&1
done
agent-browser set viewport 430 932 > /dev/null
for R in home learn noor ops; do
  agent-browser open "http://localhost:3001/#/$R" > /dev/null; sleep 1.6
  O=$(agent-browser eval "document.documentElement.scrollWidth - document.documentElement.clientWidth" 2>/dev/null)
  echo "430  $R ovf:$O" >> $OUT
done
agent-browser set viewport 768 1024 > /dev/null
for R in home learn live noor ops institution messages; do
  agent-browser open "http://localhost:3001/#/$R" > /dev/null; sleep 1.6
  O=$(agent-browser eval "document.documentElement.scrollWidth - document.documentElement.clientWidth" 2>/dev/null)
  echo "768  $R ovf:$O" >> $OUT
done
agent-browser set viewport 1280 800 > /dev/null
for R in home learn live noor ops institution messages classroom; do
  agent-browser open "http://localhost:3001/#/$R" > /dev/null; sleep 1.6
  O=$(agent-browser eval "document.documentElement.scrollWidth - document.documentElement.clientWidth" 2>/dev/null)
  echo "1280 $R ovf:$O" >> $OUT
done
agent-browser set viewport 1440 900 > /dev/null
for R in home learn live noor ops institution; do
  agent-browser open "http://localhost:3001/#/$R" > /dev/null; sleep 1.6
  O=$(agent-browser eval "document.documentElement.scrollWidth - document.documentElement.clientWidth" 2>/dev/null)
  echo "1440 $R ovf:$O" >> $OUT
done
agent-browser set viewport 375 812 > /dev/null
echo DONE >> $OUT
