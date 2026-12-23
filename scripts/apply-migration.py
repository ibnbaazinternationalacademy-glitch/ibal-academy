#!/usr/bin/env python3
"""Apply IBAL migrations to the live Supabase project via Management API."""
import json, sys, time, urllib.request

PROJ = "tzzwxykmmqprdqqwzlub"
BASE = f"https://api.supabase.com/v1/projects/{PROJ}/database/query"

def load_env():
    for line in open("/home/z/my-project/.env.keys.local"):
        if "=" in line and not line.startswith("#"):
            k, v = line.strip().split("=", 1)
            yield k, v

ENV = dict(load_env())
TOKEN = ENV["SUPA_TOKEN"]

def run_sql(sql: str, label: str) -> None:
    req = urllib.request.Request(
        BASE,
        data=json.dumps({"query": sql}).encode(),
        headers={"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            body = r.read().decode()
            print(f"OK  {label} ({r.status}) {body[:120]}")
    except urllib.error.HTTPError as e:
        print(f"ERR {label} ({e.code}): {e.read().decode()[:500]}")
        sys.exit(1)

path = sys.argv[1]
sql = open(path).read()
# strip \n-encoded psql meta lines if any
run_sql(sql, path)
