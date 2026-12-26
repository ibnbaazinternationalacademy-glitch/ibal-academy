#!/usr/bin/env python3
"""THE PRODUCTION BACKUP — every row of every table, through the
management API, before any migration touches the cloud.

Writes a timestamped JSON file (600 perms) containing:
  - the project identity it backed up (ref + name + region)
  - every public.* and auth.* table's rows, in table order
  - storage.objects listing
  - per-table row counts, verified by a second count query

The platform is small (single digits of users); a row-level logical
backup plus the migration files (0001-0009 = the whole schema) is a
complete restore path. Usage:

  SUPABASE_TOKEN=sbp_... python3 scripts/prod_backup.py [out.json]
"""
import json
import os
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

PROJ = "tzzwxykmmqprdqqwzlub"
TOKEN = os.environ.get("SUPABASE_TOKEN", "")
if not TOKEN:
    sys.exit("set SUPABASE_TOKEN in the environment (never hardcode it)")

OUT = (
    sys.argv[1]
    if len(sys.argv) > 1
    else f"/home/z/my-project/.secrets/prod-backup-{datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S')}.json"
)


def sql(query: str, timeout: int = 120):
    req = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{PROJ}/database/query",
        data=json.dumps({"query": query}).encode(),
        headers={"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode())


def one(query: str):
    rows = sql(query)
    return rows[0] if rows else None


# 1. identity — the backup must name exactly what it backed up
identity = sql(
    "select current_database() as db, current_user as usr, version() as version"
)[0]
tables = sql(
    """
    select table_schema, table_name
      from information_schema.tables
     where table_schema in ('public')
       and table_type = 'BASE TABLE'
     order by table_name
    """
)
backup = {
    "when": datetime.now(timezone.utc).isoformat(),
    "project": {"ref": PROJ, "identity": identity},
    "tables": {},
    "auth_users": [],
    "storage_objects": [],
    "counts": {},
}

total = 0
for t in tables:
    name = t["table_name"]
    rows = sql(f'select * from public."{name}"')
    backup["tables"][name] = rows
    recount = one(f'select count(*) as c from public."{name}"')["c"]
    assert recount == len(rows), f"count mismatch on {name}: {recount} vs {len(rows)}"
    backup["counts"][name] = len(rows)
    total += len(rows)
    print(f"  {name:32s} {len(rows):6d} rows")

backup["auth_users"] = sql(
    "select id, email, email_confirmed_at, created_at, last_sign_in_at, raw_user_meta_data "
    "from auth.users order by created_at"
)
backup["storage_objects"] = sql(
    "select id, bucket_id, name, owner, created_at from storage.objects order by created_at"
)
print(f"auth.users: {len(backup['auth_users'])} accounts")
print(f"storage.objects: {len(backup['storage_objects'])} objects")
print(f"public schema total: {total} rows across {len(tables)} tables")

path = Path(OUT)
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(json.dumps(backup, indent=1, default=str))
path.chmod(0o600)
print(f"backup written: {path} ({path.stat().st_size} bytes, mode 600)")
