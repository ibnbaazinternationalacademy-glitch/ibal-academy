#!/usr/bin/env python3
"""REAL TURN allocation test against the live feature_flags.turn row.
RFC 5389/5766 long-term credential flow; tries UDP:3478 (retransmits), TCP:3478, TLS:5349.
Success (0x0103) == the credential in the live row WORKS on that transport.
Never prints the credential; prints verdicts only.
"""
import json, socket, struct, hmac, hashlib, secrets, ssl, urllib.request

ANON = ""
for line in open("/home/z/my-project/scripts/vault_turn.env"):
    if line.startswith("ANON="):
        ANON = line.split("=", 1)[1].strip().strip("'\"")
URL = "https://tzzwxykmmqprdqqwzlub.supabase.co"
req = urllib.request.Request(
    f"{URL}/rest/v1/feature_flags?key=eq.turn&select=note",
    headers={"apikey": ANON, "Authorization": f"Bearer {ANON}"},
)
note = json.loads(json.load(urllib.request.urlopen(req))[0]["note"])
USERNAME, CREDENTIAL = note["username"], note["credential"]
MAGIC = 0x2112A442

def attr(t, v):
    return struct.pack("!HH", t, len(v)) + v + b"\x00" * ((4 - len(v) % 4) % 4)

def parse_attrs(raw):
    out, i = {}, 0
    while i + 4 <= len(raw):
        at, al = struct.unpack("!HH", raw[i : i + 4])
        out[at] = raw[i + 4 : i + 4 + al]
        i += 4 + al + ((4 - al % 4) % 4)
    return out

def try_transport(kind):
    """Returns (verdict_str, detail) for one transport."""
    if kind == "udp":
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.settimeout(2.5)
        addr = ("turn.cloudflare.com", 3478)
        send = lambda b: s.sendto(b, addr)
        recv = lambda: s.recvfrom(2048)[0]
    elif kind == "tcp":
        ip = socket.gethostbyname("turn.cloudflare.com")
        s = socket.create_connection((ip, 3478), timeout=8)
        s.settimeout(8)
        send = lambda b: s.sendall(b)
        recv = lambda: _read_tcp(s)
    else:  # tls
        ip = socket.gethostbyname("turn.cloudflare.com")
        raw = socket.create_connection((ip, 5349), timeout=8)
        s = ssl.create_default_context().wrap_socket(raw, server_hostname="turn.cloudflare.com")
        s.settimeout(8)
        send = lambda b: s.sendall(b)
        recv = lambda: _read_tcp(s)

    def _read_tcp(sock):
        hdr = b""
        while len(hdr) < 20:
            chunk = sock.recv(20 - len(hdr))
            if not chunk:
                raise ConnectionError("closed mid-header")
            hdr += chunk
        _, blen = struct.unpack("!HH", hdr[:4])
        body = b""
        while len(body) < blen:
            chunk = sock.recv(blen - len(body))
            if not chunk:
                raise ConnectionError("closed mid-body")
            body += chunk
        return hdr + body

    # Step 1: unauthenticated Allocate -> 401 + realm + nonce
    m1 = struct.pack("!HHI", 0x0003, 8, MAGIC) + secrets.token_bytes(12) + attr(0x0019, struct.pack("!B3x", 17))
    attempts = 4 if kind == "udp" else 1
    data = None
    for a in range(attempts):
        send(m1)
        try:
            data = recv()
            break
        except (TimeoutError, socket.timeout):
            continue
    if data is None:
        s.close()
        return None, "no reply to unauthenticated Allocate"
    rtype, rlen, _ = struct.unpack("!HHI", data[:8])
    a1 = parse_attrs(data[20 : 20 + rlen])
    if rtype != 0x0113 or 0x0014 not in a1 or 0x0015 not in a1:
        s.close()
        return None, f"unexpected step1 {hex(rtype)} attrs={list(a1)}"
    realm, nonce = a1[0x0014].decode(), a1[0x0015].decode()

    # Step 2: authenticated Allocate, M-I included in header length
    key = hashlib.md5(f"{USERNAME}:{realm}:{CREDENTIAL}".encode()).digest()
    body = b"".join([
        attr(0x0019, struct.pack("!B3x", 17)),
        attr(0x0006, USERNAME.encode()),
        attr(0x0014, realm.encode()),
        attr(0x0015, nonce.encode()),
    ])
    txn = secrets.token_bytes(12)
    base = struct.pack("!HHI", 0x0003, len(body) + 24, MAGIC) + txn + body + struct.pack("!HH", 0x0008, 20)
    m2 = base + hmac.new(key, base, hashlib.sha1).digest()
    data2 = None
    for a in range(attempts):
        send(m2)
        try:
            data2 = recv()
            break
        except (TimeoutError, socket.timeout):
            continue
    s.close()
    if data2 is None:
        return None, "no reply to authenticated Allocate"
    rtype2, rlen2, _ = struct.unpack("!HHI", data2[:8])
    a2 = parse_attrs(data2[20 : 20 + rlen2])
    return rtype2, f"err={a2[0x0009].decode(errors='replace') if 0x0009 in a2 else '-'}"

for kind in ("tcp", "udp", "tls"):
    try:
        rtype, detail = try_transport(kind)
        verdict = "GRANTED — live row credential WORKS" if rtype == 0x0103 else f"DENIED ({hex(rtype) if rtype else '-'}) {detail}"
        print(f"{kind.upper()}: {verdict}")
        if rtype == 0x0103:
            break
    except Exception as e:
        print(f"{kind.upper()}: transport failed ({type(e).__name__})")
