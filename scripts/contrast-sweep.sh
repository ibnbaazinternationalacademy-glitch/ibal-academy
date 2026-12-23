#!/bin/bash
# Measure contrast ratios for each theme by switching via Settings UI.
# usage: contrast-sweep.sh — run with the settings screen open.
OUT=/home/z/my-project/tool-results/contrast.txt
: > $OUT
JS=$(base64 -w0 /home/z/my-project/scripts/contrast-audit.js)
THEME_BUTTONS=("OLED Black" "Light Mode" "Warm Paper" "Noor Gold" "Royal Purple" "Emerald" "Ocean Blue")
for T in "${THEME_BUTTONS[@]}"; do
  agent-browser eval "
(() => {
  const b = Array.from(document.querySelectorAll('button')).find(x=>x.textContent.trim().startsWith('$T'));
  if (b) { b.click(); return 'ok'; }
  return 'missing';
})()
" > /dev/null
  sleep 0.8
  echo "### $T" >> $OUT
  agent-browser eval "eval(atob('$JS'))" >> $OUT 2>&1
  echo "" >> $OUT
done
echo DONE >> $OUT
