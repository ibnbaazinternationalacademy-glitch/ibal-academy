#!/bin/bash
# Seed a role into localStorage on origin :3001 with a guaranteed hard reload.
# (1) write seed with real setItem, (2) neuter setItem so the old page's
# pagehide flush cannot clobber it, (3) hard-reload via about:blank detour.
ROLE=${1:-student}
NAME=${2:-"QA $ROLE"}
agent-browser eval "
(() => {
  const s = {
    user: { id: 'qa-$ROLE', email: '$ROLE@test.dev', guest: false, name: '$NAME', initials: 'QA', ar: 'مختبر', role: '$ROLE', interests: ['Tafsīr','Arabic'], arabicLevel: 'reading', goalMinutes: 30, institution: 'Bayt al-ʿUlūm Institute', intention: 'understand' },
    onboarded: true, theme: 'oled-dark',
    enrolled: { mulk: true }, streak: { current: 4, best: 12, lastActive: new Date().toISOString().slice(0,10) },
    activityDays: {},
  };
  localStorage.setItem('ibal.state.v1', JSON.stringify(s));
  localStorage.setItem = function(){};
  return 'seeded';
})()
" > /dev/null
agent-browser open "about:blank" > /dev/null
agent-browser open "http://localhost:3001/?seed=$ROLE#/home" > /dev/null
sleep 2.8
agent-browser eval "JSON.stringify({ui: document.body.innerText.slice(0,40).replace(/\n/g,' | '), ls: (JSON.parse(localStorage.getItem('ibal.state.v1')||'{}').user||{}).name, role: (JSON.parse(localStorage.getItem('ibal.state.v1')||'{}').user||{}).role})"
agent-browser errors --clear > /dev/null
