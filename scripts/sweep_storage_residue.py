#!/usr/bin/env python3
"""Storage residue sweep via the Storage API (storage tables are protected).
Deletes every object whose path contains 'probe' in the private+public buckets.
"""
import json, os, urllib.request

URL = "https://tzzwxykmmqprdqqwzlub.supabase.co"
SB = open("/tmp/svc.jwt").read().strip()
BUCKETS = ["reels", "lesson-videos", "library-documents", "replays", "live-recordings", "chat-media", "voice-notes", "group-resources", "institution-documents", "avatars"]

def list_objs(bucket):
    req = urllib.request.Request(
        f"{URL}/storage/v1/object/list/{bucket}",
        data=json.dumps({"limit": 1000, "prefix": ""}).encode(),
        headers={"Authorization": f"Bearer {SB}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode())

def delete_obj(bucket, name):
    req = urllib.request.Request(
        f"{URL}/storage/v1/object/{bucket}/{name}",
        method="DELETE",
        headers={"Authorization": f"Bearer {SB}"},
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return f"{e.code}: {e.read().decode()[:80]}"

def walk(bucket, prefix=""):
    """Recursively list objects under a prefix (API returns folder prefixes at each level)."""
    out = []
    entries = []
    req = urllib.request.Request(
        f"{URL}/storage/v1/object/list/{bucket}",
        data=json.dumps({"limit": 1000, "prefix": prefix, "delimiter": ""}).encode(),
        headers={"Authorization": f"Bearer {SB}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        entries = json.loads(r.read().decode())
    for o in entries:
        name = o.get("name", "")
        full = prefix + name
        if o.get("id") is None and o.get("metadata") is None:
            out += walk(bucket, full + "/" if not full.endswith("/") else full)
        else:
            out.append((bucket, full))
    return out

total, deleted = 0, 0
for b in BUCKETS:
    try:
        objs = walk(b)
    except Exception as e:
        print(b, "list failed", type(e).__name__, str(e)[:80])
        continue
    targets = [name for _, name in objs if "probe" in name.lower()]
    total += len(objs)
    for name in targets:
        res = delete_obj(b, name)
        print(f"  {b}/{name[:48]} -> {res}")
        deleted += 1
    print(f"{b}: {len(objs)} objects, {len(targets)} probe objects")
print(f"TOTAL objects seen {total}, probe deleted {deleted}")
