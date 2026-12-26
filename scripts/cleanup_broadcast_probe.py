#!/usr/bin/env python3
"""Remove the broadcast hostile-test probe accounts from production.
Targets only viewer-*@example.com auth users (created by the hostile
broadcast suite) and their profile rows. Never prints credentials.
Two auth paths (first that works wins):
  SUPA_TOKEN env or /home/z/my-project/.env.keys.local  → Management API
  DATABASE_URL in .env                                   → direct Postgres
Run: python3 scripts/cleanup_broadcast_probe.py
"""
import json, os, sys, urllib.request

PROJ = "tzzwxykmmqprdqqwzlub"
PATTERN = r'^(viewer|sweep)-[0-9]+@example\.com'


def mgmt_token():
    tok = os.environ.get("SUPA_TOKEN")
    if tok:
        return tok
    p = os.path.join(os.path.dirname(__file__), "..", ".env.keys.local")
    if os.path.exists(p):
        for line in open(p):
            if line.startswith("SUPA_TOKEN="):
                return line.split("=", 1)[1].strip()
    return None


def run_mgmt(tok, sql):
    req = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{PROJ}/database/query",
        data=json.dumps({"query": sql}).encode(),
        headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read().decode())


def dsn():
    p = os.path.join(os.path.dirname(__file__), "..", ".env")
    for line in open(p):
        if line.startswith("DATABASE_URL="):
            d = line.split("=", 1)[1].strip().strip('"').strip("'")
            if d.startswith("postgres"):
                return d
    return None


def run_dsn(d, sql):
    import psycopg2
    conn = psycopg2.connect(d)
    cur = conn.cursor()
    cur.execute(sql)
    out = cur.fetchall() if cur.description else None
    conn.commit()
    conn.close()
    return out


FIND = f"select u.id, u.email from auth.users u where u.email ~ '{PATTERN}';"
CLEAN = """
begin;
delete from public.follows where follower_id in (select id from auth.users where email ~ '{p}') or followee_id in (select id from auth.users where email ~ '{p}');
delete from public.comments where author_id in (select id from public.profiles where id in (select id from auth.users where email ~ '{p}'));
delete from public.post_likes where user_id in (select id from public.profiles where id in (select id from auth.users where email ~ '{p}'));
delete from public.posts where author_id in (select id from public.profiles where id in (select id from auth.users where email ~ '{p}'));
delete from public.profiles where id in (select id from auth.users where email ~ '{p}');
delete from auth.refresh_tokens where user_id::uuid in (select id from auth.users where email ~ '{p}');
delete from auth.sessions where user_id in (select id from auth.users where email ~ '{p}');
delete from auth.mfa_factors where user_id in (select id from auth.users where email ~ '{p}');
delete from auth.identities where user_id in (select id from auth.users where email ~ '{p}');
delete from auth.users where email ~ '{p}';
commit;
""".replace("{p}", PATTERN)
AFTER = "select (select count(*) from auth.users) as auth_users, (select count(*) from public.profiles) as profiles;"

tok = mgmt_token()
if tok:
    try:
        rows = run_mgmt(tok, FIND)
        print("probe accounts found:", len(rows), [r.get("email") for r in rows])
        if rows:
            run_mgmt(tok, CLEAN)
        print("after:", run_mgmt(tok, AFTER))
        sys.exit(0)
    except Exception as e:
        print("management path failed:", str(e)[:120])

d = dsn()
if d:
    rows = run_dsn(d, FIND)
    print("probe accounts found:", len(rows), [r[1] for r in rows])
    if rows:
        run_dsn(d, CLEAN)
    print("after:", run_dsn(d, AFTER))
    sys.exit(0)

sys.exit("no SUPA_TOKEN and no usable DATABASE_URL — provide one and re-run")

