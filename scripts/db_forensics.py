#!/usr/bin/env python3
"""Read-only schema + RLS forensics against the production Postgres.
Never prints the connection string. Prints table columns, row counts, RLS status."""
import os, sys, json
import psycopg2

DSN = None
for line in open(os.path.join(os.path.dirname(__file__), "..", ".env")):
    if line.startswith("DATABASE_URL="):
        DSN = line.split("=", 1)[1].strip().strip('"').strip("'")
if not DSN:
    sys.exit("no DATABASE_URL")

conn = psycopg2.connect(DSN)
cur = conn.cursor()

cur.execute("""
  select table_schema, table_name
  from information_schema.tables
  where table_schema not in ('pg_catalog','information_schema')
  order by table_schema, table_name
""")
tables = cur.fetchall()
print(f"== {len(tables)} tables ==")
by_schema = {}
for s, t in tables:
    by_schema.setdefault(s, []).append(t)
for s, ts in by_schema.items():
    print(f"  schema {s}: {', '.join(ts)}")

print("\n== columns of key tables (public) ==")
KEY = ["profiles","posts","comments","reactions","post_reactions","follows","messages",
       "conversations","conversation_members","enrollments","lesson_progress","quiz_attempts",
       "assignments","submissions","certificates","notifications","applications","audit_log",
       "live_sessions","live_attendance","groups","group_members","courses","lessons"]
for t in KEY:
    cur.execute("""
      select column_name, data_type, is_nullable, column_default
      from information_schema.columns
      where table_schema='public' and table_name=%s
      order by ordinal_position
    """, (t,))
    rows = cur.fetchall()
    if rows:
        print(f"\n[{t}]")
        for c, dt, nul, dflt in rows:
            print(f"   {c} {dt}{' NULL' if nul=='YES' else ''}{' DEFAULT ' + dflt.split('::')[0] if dflt else ''}")

print("\n== row counts (public) ==")
cur.execute("select table_name from information_schema.tables where table_schema='public'")
ts = [r[0] for r in cur.fetchall()]
for t in ts:
    try:
        cur.execute(f"select count(*) from public.\"{t}\"")
        print(f"  {t}: {cur.fetchone()[0]}")
    except Exception as e:
        conn.rollback()
        print(f"  {t}: ERR {e}")

print("\n== RLS status (public) ==")
cur.execute("""
  select c.relname, c.relrowsecurity
  from pg_class c join pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relkind='r'
  order by c.relname
""")
for name, rls in cur.fetchall():
    print(f"  {name}: {'RLS ON' if rls else 'RLS OFF ⚠️'}")

cur.close(); conn.close()
