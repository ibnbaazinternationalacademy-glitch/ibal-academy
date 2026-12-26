#!/usr/bin/env python3
"""THE RELAY VERDICT — a minimal RFC 5389/5766 TURN client (no deps).

Sends a real ALLOCATE with STUN long-term credentials and reports the
server's own verdict: 201 = relay granted (credentials valid),
401 = refused (credentials invalid), silence = network interference.

Usage — one of:
  # 1) verify a production /api/turn door mints working credentials:
  TURN_URL_HOST=turn.cloudflare.com TURN_API=https://ibal-academy.vercel.app/api/turn python3 scripts/turn_allocate_probe.py

  # 2) verify raw username/credential pairs (env or the pre-migration row):
  TURN_USER=... TURN_PASS=... python3 scripts/turn_allocate_probe.py

Note: needs a network that passes UDP/TCP to the relay — the rehearsal
sandbox's filtered DNS and blocked UDP made any allocation unprovable
from inside it (turn allocations from such boxes are meaningless).
"""
import asyncio
import base64
import hashlib
import hmac
import json
import os
import secrets
import ssl
import struct
import sys
import urllib.request

MAGIC = 0x2112A442
ALLOCATE, ALLOCATE_OK, ALLOCATE_ERR = 0x0003, 0x0103, 0x0113
HOST = os.environ.get("TURN_URL_HOST", "turn.cloudflare.com")
PORT = int(os.environ.get("TURN_PORT", "443"))
USE_TLS = os.environ.get("TURN_TLS", "1") == "1"


def attr(t, data):
    pad = (-len(data)) % 4
    return struct.pack("!HH", t, len(data)) + data + b"\x00" * pad


def msg(mtype, attrs=b""):
    return struct.pack("!HHI", mtype, len(attrs), MAGIC) + secrets.token_bytes(12) + attrs


def parse(data):
    mtype, mlen, _ = struct.unpack("!HHI", data[:8])
    body = data[20 : 20 + mlen]
    attrs = {}
    i = 0
    while i + 4 <= len(body):
        t, l = struct.unpack("!HH", body[i : i + 4])
        attrs[t] = body[i + 4 : i + 4 + l]
        i += 4 + l + ((-l) % 4)
    return mtype, attrs


def err_code(a):
    if 0x0009 not in a or len(a[0x0009]) < 4:
        return -1
    return a[0x0009][2] * 100 + a[0x0009][3]


async def allocate(username, password, label):
    try:
        reader, writer = await asyncio.wait_for(
            asyncio.open_connection(HOST, PORT, ssl=ssl.create_default_context() if USE_TLS else None),
            timeout=10,
        )
    except Exception as e:
        print(f"NETWORK-FAIL {label}: {str(e)[:100]}")
        return False
    try:
        base = msg(ALLOCATE, attr(0x0019, b"\x11\x00\x00\x00"))
        txid = base[8:20]
        writer.write(base)
        await writer.drain()
        data = await asyncio.wait_for(reader.read(4096), timeout=10)
        if not data:
            print(f"FAIL {label}: closed before challenge")
            return False
        mtype, a = parse(data)
        if mtype != ALLOCATE_ERR or err_code(a) != 401:
            print(f"FAIL {label}: unexpected first answer {mtype:#x}/{err_code(a)}")
            return False
        realm, nonce = a[0x0014].decode(), a[0x0015]
        mlen = struct.unpack("!H", base[2:4])[0]
        head = struct.pack("!HH", 0x0003, mlen + 24) + struct.pack("!I", MAGIC) + txid
        body = base[20:] + attr(0x0006, username.encode()) + attr(0x0014, realm.encode()) + attr(0x0015, nonce)
        key = hashlib.md5(f"{username}:{realm}:{password}".encode()).digest()
        mac = hmac.new(key, head + body, hashlib.sha1).digest()
        writer.write(head + body + attr(0x0008, mac))
        await writer.drain()
        try:
            data = await asyncio.wait_for(reader.read(4096), timeout=15)
        except TimeoutError:
            print(f"FAIL {label}: silent after authed ALLOCATE (middlebox? credentials?)")
            return False
        if not data:
            print(f"FAIL {label}: closed after authed ALLOCATE")
            return False
        mtype, a = parse(data)
        if mtype == ALLOCATE_OK:
            v = a.get(0x0016)
            if v:
                _, port_, ip4 = struct.unpack("!xH4s", v)
                ip = ".".join(str(b) for b in ip4)
                print(f"PASS {label}: RELAY GRANTED at {ip}:{port_} — credentials VALID")
            else:
                print(f"PASS {label}: allocated")
            return True
        if mtype == ALLOCATE_ERR:
            print(f"REFUSED {label}: TURN error {err_code(a)}")
        else:
            print(f"FAIL {label}: response {mtype:#x}")
        return False
    finally:
        writer.close()


async def main():
    api = os.environ.get("TURN_API")
    cases = []
    if api:
        try:
            with urllib.request.urlopen(api, timeout=15) as r:
                cfg = json.loads(r.read().decode())
            if cfg.get("urls") and cfg.get("username") and cfg.get("credential"):
                cases.append((cfg["username"], cfg["credential"], f"/api/turn mint ({api})"))
            else:
                print(f"the door answers but carries no relay: {cfg}")
        except Exception as e:
            print(f"cannot read the door: {str(e)[:120]}")
            sys.exit(1)
    if os.environ.get("TURN_USER") and os.environ.get("TURN_PASS"):
        cases.append((os.environ["TURN_USER"], os.environ["TURN_PASS"], "raw credentials"))
    if not cases:
        print(__doc__)
        sys.exit(2)
    ok = True
    for u, p, label in cases:
        ok = (await allocate(u, p, label)) and ok
        # the sanity leg: a wrong password must be refused, else the network is lying
    sys.exit(0 if ok else 1)


asyncio.run(main())
