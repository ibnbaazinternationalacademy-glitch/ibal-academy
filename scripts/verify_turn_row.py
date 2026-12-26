#!/usr/bin/env python3
"""Verify the live feature_flags.turn row against the vaulted Cloudflare TURN key.
Checks (never prints secrets):
  1. Does the row username start with the vaulted TURN_KEY_ID?
  2. Does the 64-char suffix match the vaulted TURN_KEY_SECRET (static-credential style)?
  3. Does credential == base64(HMAC-SHA1(secret, username)) (short-term HMAC style)?
  4. Relay URL sanity.
"""
import json, base64, hmac, hashlib, urllib.request, os

def read_env(path):
    out = {}
    for line in open(path):
        m = __import__("re").match(r"^\s*(?:export\s+)?([A-Za-z_]+)=(.*)\s*$", line)
        if m:
            out[m[1]] = m[2].strip().strip("'\"")
    return out

env = read_env("/home/z/my-project/scripts/env.sh")
vault = read_env("/home/z/my-project/scripts/vault_turn.env")
ANON = vault["ANON"]
URL = "https://tzzwxykmmqprdqqwzlub.supabase.co"

req = urllib.request.Request(
    f"{URL}/rest/v1/feature_flags?key=eq.turn&select=note",
    headers={"apikey": ANON, "Authorization": f"Bearer {ANON}"},
)
row = json.load(urllib.request.urlopen(req))[0]
note = json.loads(row["note"])
username, credential = note["username"], note["credential"]
key_id, key_secret = vault["TURN_KEY_ID"], vault["TURN_KEY_SECRET"]

print("urls_count", len(note["urls"]))
print("all_urls_turn_family", all(u.startswith(("turn:", "turns:")) for u in note["urls"]))
print("username_starts_with_key_id", username.startswith(key_id + "."))
suffix = username.split(".", 1)[1] if "." in username else ""
print("suffix_len", len(suffix), "suffix_eq_key_secret", suffix == key_secret)
mac = base64.b64encode(hmac.new(key_secret.encode(), username.encode(), hashlib.sha1).digest()).decode()
print("credential_is_hmac_of_username", credential == mac)
mac_sha256 = base64.b64encode(hmac.new(key_secret.encode(), username.encode(), hashlib.sha256).digest()).decode()
print("credential_is_hmac_sha256_of_username", credential == mac_sha256)
print("key_id_masked", key_id[:3] + "***")
