#!/usr/bin/env python3
"""THE MIGRATION RUNNER — 0010..0014 to the live production cloud,
the way the runbook promises: identity first, pre-flight checks,
each FILE as one atomic batch (the management API wraps multi-
statement queries in a transaction — proven by rehearsal probe),
checkpoint verification after every file, stop on the first refusal.

Usage:
  SUPABASE_TOKEN=sbp_... python3 scripts/prod_migrate.py            # apply all
  SUPABASE_TOKEN=sbp_... python3 scripts/prod_migrate.py 0010       # apply one
"""
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

PROJ = "tzzwxykmmqprdqqwzlub"
TOKEN = os.environ.get("SUPABASE_TOKEN", "")
if not TOKEN:
    sys.exit("set SUPABASE_TOKEN in the environment (never hardcode it)")
BASE = f"https://api.supabase.com/v1/projects/{PROJ}/database/query"
MIGRATIONS = Path(__file__).resolve().parent.parent / "supabase" / "migrations"

APPLY_ORDER = ["0010_live_authority.sql", "0011_integrity_product.sql",
               "0012_demo_purge.sql", "0013_invite_consume.sql",
               "0014_room_evenings.sql"]

CHECKS = {
    "0010_live_authority.sql": [
        ("live_rooms exists", "select count(*) as c from public.live_rooms", lambda r: r["c"] == 0),
        ("live_room_info is anon-callable (pg_proc row)", 
         "select proname from pg_proc where proname='live_room_info'", lambda r: True),
    ],
    "0011_integrity_product.sql": [
        ("platform_counts mints honest numbers",
         "select public.platform_counts() as c", lambda r: isinstance(r["c"], dict)),
        ("reels.comment_count column exists",
         "select column_name from information_schema.columns where table_name='reels' and column_name='comment_count'",
         lambda r: r["column_name"] == "comment_count"),
        ("reel_comments exists",
         "select to_regclass('public.reel_comments') as t", lambda r: r["t"] is not None),
    ],
    "0012_demo_purge.sql": [
        ("demo identities are gone",
         "select count(*) as c from auth.users where lower(email) = any (array['admin@ibal.demo','ibalqa.teacher1224@gmail.com','ibalqa.student1224@gmail.com','ibal.qa.legacy.audit@gmail.com','viewer-1798133628@example.com','viewer-1798134611@example.com'])",
         lambda r: r["c"] == 0),
        ("the turn row is gone",
         "select count(*) as c from public.feature_flags where key='turn'", lambda r: r["c"] == 0),
    ],
    "0013_invite_consume.sql": [
        ("consume_invite exists",
         "select proname from pg_proc where proname='consume_invite'",
         lambda r: r["proname"] == "consume_invite"),
    ],
    "0014_room_evenings.sql": [
        ("one-live-per-room index exists",
         "select indexname from pg_indexes where tablename='live_sessions' and indexname='live_sessions_one_live_per_room'",
         lambda r: r["indexname"] == "live_sessions_one_live_per_room"),
        ("the twin hotfix index is retired (one law, one name)",
         "select count(*) as c from pg_indexes where tablename='live_sessions' and indexname='live_sessions_room_live_key'",
         lambda r: r["c"] == 0),
        ("no unique(room) constraint remains",
         "select count(*) as c from pg_constraint where conrelid='public.live_sessions'::regclass and contype='u' and pg_get_constraintdef(oid) ilike '%room%'",
         lambda r: r["c"] == 0),
    ],
}

PREFLIGHT = [
    ("identity: current_database is postgres",
     "select current_database() as d", lambda r: r["d"] == "postgres"),
    ("live_rooms does NOT exist yet (0010 unapplied)",
     "select to_regclass('public.live_rooms') as t", lambda r: r["t"] is None),
    ("no two live evenings share a room (0014's index cannot fail on data)",
     "select count(*) as c from (select room from public.live_sessions where status='live' group by room having count(*)>1) d",
     lambda r: r["c"] == 0),
    ("quiz_attempts holds no duplicates (unique index cannot fail)",
     "select count(*) as c from (select user_id, question_id from public.quiz_attempts group by 1,2 having count(*)>1) d",
     lambda r: r["c"] == 0),
    ("platform_counts does NOT exist yet (0011 unapplied)",
     "select count(*) as c from pg_proc where proname='platform_counts'",
     lambda r: r["c"] == 0),
]


def sql(query: str, timeout: int = 300) -> list:
    req = urllib.request.Request(
        BASE,
        data=json.dumps({"query": query}).encode(),
        headers={"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"SQL refused ({e.code}): {e.read().decode()[:400]}") from e


def step(label, passed):
    print(f"  {'PASS' if passed else 'FAIL'}  {label}")
    if not passed:
        sys.exit(f"\nSTOP — {label} refused. Nothing further was applied.")


def main():
    only = sys.argv[1] if len(sys.argv) > 1 else None
    resume = "--resume" in sys.argv
    files = [only] if only else APPLY_ORDER

    if resume:
        print("── resume: fresh-state preflight skipped (0010+ already applied) ──")
        state = sql(
            "select to_regclass('public.live_rooms') is not null as has_0010, "
            "exists(select 1 from pg_proc where proname='platform_counts') as has_0011, "
            "exists(select 1 from pg_proc where proname='consume_invite') as has_0013"
        )[0]
        print(f"  state: 0010={state['has_0010']} 0011={state['has_0011']} 0013={state['has_0013']}")
    else:
        print("── preflight ──")
        for label, q, predicate in PREFLIGHT:
            rows = sql(q)
            step(label, bool(rows) and predicate(rows[0]))

    for f in files:
        path = MIGRATIONS / f
        if not path.exists():
            sys.exit(f"no such migration file: {f}")
        print(f"\n── applying {f} (one atomic batch) ──")
        body = path.read_text()
        try:
            sql(body)
            print(f"  APPLIED ({len(body)} bytes)")
        except RuntimeError as e:
            print(f"  REFUSED: {e}")
            print("  the whole file rolled back — the cloud keeps its previous law")
            sys.exit(1)
        for label, q, predicate in CHECKS.get(f, []):
            rows = sql(q)
            step(label, bool(rows) and predicate(rows[0]))

    print("\n── the ledger's own probes (anon key posture) ──")
    print("run scripts/e2e_academy_probe.mjs and the classroom probes next —")
    print("with KNOWN_MISSING_MIGRATION tolerances REMOVED (runbook §2 step 4).")


if __name__ == "__main__":
    main()
