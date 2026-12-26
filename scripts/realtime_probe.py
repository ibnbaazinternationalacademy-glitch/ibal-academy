import asyncio, json, sys, time

URL = None; ANON = None

async def main():
    from websockets.client import connect
    url = URL.replace("https://", "wss://") + f"/realtime/v1/websocket?apikey={ANON}&vsn=1.0.0"
    topic = "realtime:ibal-dm:probe-" + str(int(time.time()))
    got = asyncio.Queue()

    async def reader(ws, who, out):
        try:
            async for raw in ws:
                m = json.loads(raw)
                if m.get("event") == "broadcast" and m.get("payload", {}).get("payload", {}).get("text") == "cross-socket proof":
                    await out.put((who, m))
        except Exception as e:
            print(f"[{who}] reader ended: {e}")

    async with connect(url) as a, connect(url) as b:
        async def join(ws, ref):
            await ws.send(json.dumps({"topic": topic, "event": "phx_join", "payload": {"config": {"broadcast": {"self": False}, "presence": {"key": ""}}}, "ref": ref}))
        await join(a, "1"); await join(b, "2")
        await asyncio.sleep(1.5)
        ra = asyncio.create_task(reader(a, "A", got))
        rb = asyncio.create_task(reader(b, "B", got))
        await asyncio.sleep(0.5)
        await a.send(json.dumps({"topic": topic, "event": "broadcast", "payload": {"event": "msg", "payload": {"text": "cross-socket proof", "who": "A"}}, "ref": "3"}))
        try:
            who, m = await asyncio.wait_for(got.get(), timeout=8)
            print(f"REALTIME BROADCAST PROVEN: socket {who} received the message the other socket sent")
            print("payload:", json.dumps(m["payload"])[:120])
            return 0
        except asyncio.TimeoutError:
            print("REALTIME FAIL: no cross-socket delivery within 8s")
            return 1

if __name__ == "__main__":
    URL = sys.argv[1]; ANON = sys.argv[2]
    sys.exit(asyncio.run(main()))
