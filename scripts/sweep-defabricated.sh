#!/bin/bash
# Hostile sweep of the de-fabricated build — every route, console errors collected
PORT=3100
BASE="http://localhost:$PORT"
ROUTES=("guest-entry" "home" "learn" "live" "live/waiting/seminar" "live/room/seminar" "noor" "library" "messages" "messages/thread/none" "social" "social/reels" "groups" "groups/detail/none" "profile" "settings" "classroom" "institution" "seminar" "growth/invite" "search" "notifications" "quran" "tools" "ops" "learn/course/none" "learn/lesson/none" "learn/quiz" "replay")
echo "== sweep of ${#ROUTES[@]} routes =="
