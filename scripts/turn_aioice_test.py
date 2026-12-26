#!/usr/bin/env python3
"""DEFINITIVE TURN test: gather ICE candidates via aioice (RFC 5245 stack, same
mechanics as a browser) against the live feature_flags.turn row.
A candidate of type 'relay' == real allocation granted == TURN WORKS.
"""
import asyncio, json, urllib.request

ANON = ""
for line in open("/home/z/my-project/scripts/vault_turn.env"):
    if line.startswith("ANON="):
        ANON = line.split("=", 1)[1].strip().strip("'\"")
req = urllib.request.Request(
    "https://tzzwxykmmqprdqqwzlub.supabase.co/rest/v1/feature_flags?key=eq.turn&select=note",
    headers={"apikey": ANON, "Authorization": f"Bearer {ANON}"},
)
note = json.loads(json.load(urllib.request.urlopen(req))[0]["note"])
U, C = note["username"], note["credential"]
urls = note["urls"]
print("row username len", len(U), "cred len", len(C), "urls", len(urls))

from aioice import Connection

async def main():
    # UDP relay path first (the one symmetric-NAT phones need)
    for transport in ("udp", "tcp", "tls"):
        if transport == "udp":
            server = next(u for u in urls if u.startswith("turn:") and "3478" in u and "udp" in u)
        elif transport == "tcp":
            server = next(u for u in urls if "tcp" in u and "5349" not in u and "turns" not in u)
        else:
            server = next(u for u in urls if u.startswith("turns:"))
        try:
            conn = Connection(
                ice_controlling=True,
                turn_server="turn.cloudflare.com",
                turn_username=U,
                turn_password=C,
                turn_ssl=(transport == "tls"),
                turn_transport=transport,
                transport_policy="relay",
            )
            await conn.gather_candidates()
            cands = list(conn.local_candidates)
            types = [c.type for c in cands]
            relay = [c for c in cands if c.type == "relay"]
            print(f"{transport.upper()} {server}")
            print("  candidate types:", sorted(set(types)), "count", len(cands))
            if relay:
                r = relay[0]
                print("  RELAY CANDIDATE:", r.host, r.port, "via", server)
                print("  TURN_ALLOCATION", "GRANTED — credential WORKS")
                await conn.close()
                return
            await conn.close()
        except Exception as e:
            print(f"{transport.upper()} {server} -> {type(e).__name__}: {e}")
    print("TURN_ALLOCATION", "DENIED — no relay candidate on any transport")

asyncio.run(main())
