#!/usr/bin/env python3
"""REST-level reproduction of the DM path, with the real error surfaced."""
import json, sys, urllib.request

AK = open("/tmp/anonkey").read().strip()
SB = "https://tzzwxykmmqprdqqwzlub.supabase.co"

def req(path, tok=None, data=None, method=None):
    h = {"apikey": AK, "Content-Type": "application/json"}
    if tok: h["Authorization"] = f"Bearer {tok}"
    if data and method != "PATCH": h["Prefer"] = "return=representation"
    r = urllib.request.Request(SB + path, data=json.dumps(data).encode() if data else None,
                               headers=h, method=method or ("POST" if data else "GET"))
    try:
        with urllib.request.urlopen(r, timeout=30) as resp:
            return resp.status, json.loads(resp.read() or b"[]")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode() or "{}")

def signin(email, pw):
    st, d = req("/auth/v1/token?grant_type=password", data={"email": email, "password": pw})
    return d.get("access_token"), d.get("user", {}).get("id")

A_EMAIL, A_PW = sys.argv[1], sys.argv[2]
B_EMAIL = sys.argv[3]
tokA, uidA = signin(A_EMAIL, A_PW)
print("A signin:", bool(tokA), uidA)

st, profs = req(f"/rest/v1/profiles?select=id,handle,name&handle=ilike.{B_EMAIL}%", tokA)
print("B lookup:", st, [(p["id"], p["handle"]) for p in profs][:3])
uidB = profs[0]["id"] if profs else None

if tokA and uidB:
    st, convs = req("/rest/v1/conversations?select=id,kind&kind=eq.dm", tokA)
    print("existing dm convs visible to A:", st, len(convs))
    st, newconv = req("/rest/v1/conversations", tokA, {"kind": "dm", "created_by": uidA})
    print("create conv:", st, json.dumps(newconv)[:160])
    if st in (200, 201):
        row = newconv[0] if isinstance(newconv, list) else newconv
        cid = row["id"]
        st, m1 = req("/rest/v1/conversation_members", tokA, {"conversation_id": cid, "user_id": uidA, "role": "member"})
        print("member A insert:", st, json.dumps(m1)[:160])
        st, m2 = req("/rest/v1/conversation_members", tokA, {"conversation_id": cid, "user_id": uidB, "role": "member"})
        print("member B insert:", st, json.dumps(m2)[:160])
        st, msg = req("/rest/v1/messages", tokA, {"conversation_id": cid, "sender_id": uidA, "kind": "text", "body": "REST probe — salam"})
        print("message insert:", st, json.dumps(msg)[:160])
