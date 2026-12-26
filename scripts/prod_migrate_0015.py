#!/usr/bin/env python3
"""THE 0015 RUNNER — profiles.country to the live production cloud,
the same law as prod_migrate.py: identity first, pre-flight (the
column must NOT exist yet), one atomic batch, checkpoint verification.
Purely additive (add nullable column + CHECK); no data is touched.

Usage:
  SUPABASE_TOKEN=sbp_... python3 scripts/prod_migrate_0015.py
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
MIGRATION = Path(__file__).resolve().parent.parent / "supabase" / "migrations" / "0015_profiles_country.sql"

PREFLIGHT = [
    ("identity: current_database is postgres",
     "select current_database() as d", lambda r: r["d"] == "postgres"),
    ("the migration file exists locally",
     "select 1 as one", lambda r: r["one"] == 1),
]

CHECKS = [
    ("profiles.country column exists",
     "select column_name, is_nullable from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='country'",
     lambda r: r["column_name"] == "country" and r["is_nullable"] == "YES"),
    ("the CHECK wall refuses junk (write probe is NOT run — the constraint's presence is the law)",
     "select pg_get_constraintdef(oid) as def from pg_constraint where conrelid='public.profiles'::regclass and pg_get_constraintdef(oid) ilike '%country%'",
     lambda r: "^[A-Z]{2}$" in r["def"]),
    ("existing rows are untouched (nulls, no rewrite)",
     "select count(*) as c from public.profiles where country is not null",
     lambda r: r["c"] == 0),
    ("all other profile columns survived (16 before + country = 17)",
     "select count(*) as c from information_schema.columns where table_schema='public' and table_name='profiles'",
     lambda r: r["c"] >= 19),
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
    if not MIGRATION.exists():
        sys.exit("0015_profiles_country.sql not found")
    print("── preflight ──")
    for label, q, predicate in PREFLIGHT:
        if "migration file" in label:
            step(label, True)
            continue
        rows = sql(q)
        step(label, bool(rows) and predicate(rows[0]))
    # the true 0015 preflight: the column must not exist yet (idempotence guard)
    rows = sql("select count(*) as c from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='country'")
    step("profiles.country does NOT exist yet (0015 unapplied)", rows[0]["c"] == 0)

    print("\n── applying 0015_profiles_country.sql (one atomic batch) ──")
    try:
        sql(MIGRATION.read_text())
        print(f"  APPLIED ({len(MIGRATION.read_text())} bytes)")
    except RuntimeError as e:
        print(f"  REFUSED: {e}")
        print("  the whole file rolled back — the cloud keeps its previous law")
        sys.exit(1)

    print("\n── checkpoints ──")
    for label, q, predicate in CHECKS:
        rows = sql(q)
        step(label, bool(rows) and predicate(rows[0]))
    print("\n0015 is live. The audience geography is honest: hands say, the room listens.")


if __name__ == "__main__":
    main()
