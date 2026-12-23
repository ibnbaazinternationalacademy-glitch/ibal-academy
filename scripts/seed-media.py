#!/usr/bin/env python3
"""Seed IBAL with properly-licensed public-domain educational media.

Source: The Metropolitan Museum of Art Open Access collection (CC0 — verified
per-object via `isPublicDomain`). Every downloaded file's provenance is
recorded in docs/SEED_MEDIA.md. No AI-generated imagery — the contract is
explicit: properly licensed public-domain or royalty-free media.
"""
import json, os, sys, time, urllib.parse, urllib.request

OUT = "/home/z/my-project/public/seed"
os.makedirs(OUT, exist_ok=True)
SEARCH = "https://collectionapi.metmuseum.org/public/collection/v1.1"
OBJECTS = "https://collectionapi.metmuseum.org/public/collection/v1"
UA = {"User-Agent": "IBAL-seed/1.0 (educational platform seed; low rate)"}

# each entry: (output name, search query, preferred accession prefix or None)
TARGETS = [
    ("manuscript-1.jpg",  "Qur'an folio kufic"),
    ("manuscript-2.jpg",  "Qur'an manuscript page illumination"),
    ("calligraphy-1.jpg", "calligraphy panel thuluth"),
    ("mosque-1.jpg",      "mosque lamp madrasa"),
    ("geometry-1.jpg",    "mihrab tile mosaic"),
    ("madrasa-1.jpg",     "astrolabe astronomy"),
    ("mosque-2.jpg",      "mihrab"),
    ("library-1.jpg",     "illustrated manuscript folio"),
]

def get_json(url, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=45) as r:
                return json.loads(r.read().decode())
        except Exception as e:
            print(f"  api retry {i+1}: {e}", file=sys.stderr)
            time.sleep(3 + 2 * i)
    return None

def download(url, path):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=90) as r:
        data = r.read()
    if len(data) < 20_000:
        return None
    with open(path, "wb") as f:
        f.write(data)
    return len(data)

def main():
    records = []
    for outname, query in TARGETS:
        print(f"seeding {outname} ({query}) …")
        s = get_json(f"{SEARCH}/search?hasImages=true&departmentId=14&q={urllib.parse.quote(query)}&limit=12")
        if not s:
            print("  search failed — skipped honestly")
            continue
        done = False
        for oid in (s.get("objectIDs") or [])[:8]:
            if done:
                break
            o = get_json(f"{OBJECTS}/objects/{oid}")
            if not o:
                continue
            if not o.get("isPublicDomain"):
                continue
            img = o.get("primaryImage") or ""
            if not img:
                continue
            # prefer web-large derivative when present
            web = img.replace("/original/", "/web-large/")
            for candidate in (web, img):
                try:
                    path = os.path.join(OUT, outname)
                    n = download(candidate, path)
                    if n:
                        records.append({
                            "file": f"public/seed/{outname}",
                            "object": o.get("objectID"),
                            "title": (o.get("title") or "")[:100],
                            "culture": (o.get("culture") or "")[:60],
                            "date": (o.get("objectDate") or "")[:60],
                            "accession": o.get("accessionNumber") or "",
                            "url": candidate,
                            "license": "CC0 (Met Open Access)",
                            "bytes": n,
                        })
                        print(f"  ok: {o.get('title')} ({o.get('accessionNumber')}) — {n//1024} KB")
                        done = True
                        break
                except Exception as e:
                    print(f"  dl fail: {e}", file=sys.stderr)
            time.sleep(1.4)
        if not done:
            print("  NO VERIFIED CC0 MATCH — skipped honestly")
    with open("/home/z/my-project/docs/SEED_MEDIA.md", "w") as f:
        f.write("# IBAL Seed Media — provenance and licenses\n\n")
        f.write("Every seeded media file, its source, and its license. All files are CC0 ")
        f.write("public-domain works from The Metropolitan Museum of Art's Open Access ")
        f.write("collection (verified per-object via `isPublicDomain`). No AI-generated ")
        f.write("imagery is used anywhere in the platform.\n\n")
        for r in records:
            f.write(f"- `{r['file']}` — **{r['license']}** — {r['title']} ({r['culture']}, {r['date']}) — accession {r['accession']} — {r['url']}\n")
    print(f"\n{len(records)} files seeded; provenance written to docs/SEED_MEDIA.md")

if __name__ == "__main__":
    main()
