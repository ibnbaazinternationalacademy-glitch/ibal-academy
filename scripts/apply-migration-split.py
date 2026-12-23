#!/usr/bin/env python3
"""Apply IBAL migrations statement-by-statement to find/fix failures.
Splits top-level statements respecting $$ dollar quoting."""
import json, sys, urllib.request, urllib.error

PROJ = "tzzwxykmmqprdqqwzlub"
BASE = f"https://api.supabase.com/v1/projects/{PROJ}/database/query"

ENV = {}
for line in open("/home/z/my-project/.env.keys.local"):
    if "=" in line and not line.startswith("#"):
        k, v = line.strip().split("=", 1)
        ENV[k] = v
TOKEN = ENV["SUPA_TOKEN"]

def run_sql(sql, timeout=90):
    req = urllib.request.Request(
        BASE, data=json.dumps({"query": sql}).encode(),
        headers={"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"},
        method="POST")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read().decode()[:200]
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:800]

def split_statements(sql):
    """Split on top-level ; respecting tagged dollar quotes ($tag$...$tag$)
    and single-quoted strings. Line comments (-- ) are removed first."""
    out, i, n, in_squote = [], 0, len(sql), False
    while i < n:
        if sql[i] == "'":
            in_squote = not in_squote; out.append(sql[i]); i += 1; continue
        if not in_squote and sql.startswith("--", i):
            while i < n and sql[i] != "\n": i += 1
            continue
        out.append(sql[i]); i += 1
    clean = "".join(out)
    stmts, buf = [], []
    i, n = 0, len(clean)
    while i < n:
        ch = clean[i]
        if ch == "$":
            # dollar quote tag: scan to closing $
            j = clean.find("$", i + 1)
            if j == -1: buf.append(ch); i += 1; continue
            tag = clean[i+1:j]          # "" for $$, "fn" for $fn$
            end = clean.find(f"${tag}$", j + 1)
            if end == -1:               # unterminated — take rest
                buf.append(clean[i:]); i = n; continue
            buf.append(clean[i:end + len(f"${tag}$")])
            i = end + len(f"${tag}$"); continue
        if ch == "'":
            # single-quoted string — consume whole literal (handles '' escape)
            j = i + 1
            while j < n:
                if clean[j] == "'":
                    if j + 1 < n and clean[j+1] == "'": j += 2; continue
                    break
                j += 1
            buf.append(clean[i:j+1]); i = j + 1; continue
        if ch == ";":
            s = "".join(buf).strip()
            if s: stmts.append(s)
            buf = []; i += 1; continue
        buf.append(ch); i += 1
    s = "".join(buf).strip()
    if s: stmts.append(s)
    return stmts

path = sys.argv[1]
sql = open(path).read()
stmts = split_statements(sql)
print(f"{len(stmts)} statements")
fails = 0
skipped = 0
for idx, s in enumerate(stmts, 1):
    # skip pure comments
    if all(l.strip().startswith("--") or not l.strip() for l in s.splitlines()):
        continue
    code, msg = run_sql(s)
    if code >= 400:
        # idempotent re-run: "already exists" classes are skips, not failures
        SKIPS = ("42P07", "42710", "42701", "42P06", "42P16", "42723", "42P04")
        if any(k in msg for k in SKIPS):
            skipped += 1
            continue
        fails += 1
        print(f"--- FAIL #{idx} ({code}) ---")
        print(s[:300].replace("\n", " ")[:300])
        print(f"    >> {msg[:300]}")
        if fails >= 6:
            print("... stopping after 6 failures")
            break
print(f"done, failures: {fails}, skipped(already-exists): {skipped}")
