#!/bin/bash
# EXPERIENCE AUDIT — capture every production screen at a given viewport
# usage: bash scripts/audit-capture.sh <w> <h> <prefix>
set -u
W=${1:-390}; H=${2:-844}; PREFIX=${3:-m}
ROUTES=(
  "home" "social" "learn" "quran" "library" "groups" "classroom" "live"
  "messages" "profile" "institution"
  "social/reels" "social/profile/mk" "learn/course/mulk" "learn/lesson/mulk"
  "learn/quiz" "live/waiting" "live/room" "live/replay"
  "groups/detail/g1" "library/reader/b1" "quran/surah/1" "profile/settings"
  "messages/thread/c-mk"
)
mkdir -p /tmp/audit
agent-browser set viewport "$W" "$H" > /dev/null 2>&1
for r in "${ROUTES[@]}"; do
  SAFE=$(echo "$r" | tr '/' '_')
  agent-browser open "http://localhost:3000/#/$r" > /dev/null 2>&1
  sleep 2.4
  agent-browser screenshot "/tmp/audit/${PREFIX}-${SAFE}.png" > /dev/null 2>&1
  echo "captured $r"
done
echo "done: $(ls /tmp/audit/${PREFIX}-*.png 2>/dev/null | wc -l) shots"
