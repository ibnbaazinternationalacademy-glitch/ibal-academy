import asyncio, json, sys, time

async def main():
    from websockets.client import connect
    URL, ANON = sys.argv[1], sys.argv[2]
    url = URL.replace("https://", "wss://") + f"/realtime/v1/websocket?apikey={ANON}&vsn=1.0.0"
    topic = "realtime:probe-" + str(int(time.time()))
    print("url:", url[:60] + "...", "| topic:", topic)
    async with connect(url) as a:
        # print everything socket A receives for 3s after join
        await a.send(json.dumps({"topic": topic, "event": "phx_join", "payload": {"config": {"broadcast": {"self": False}, "presence": {"key": ""}}}, "ref": "1"}))
        try:
            raw = await asyncio.wait_for(a.recv(), timeout=5)
            print("join reply:", raw[:300])
        except asyncio.TimeoutError:
            print("NO join reply within 5s")
        # now try broadcast to self (self=True would echo; test relay with second socket)
        async with connect(url) as b:
            await b.send(json.dumps({"topic": topic, "event": "phx_join", "payload": {"config": {"broadcast": {"self": False}, "presence": {"key": ""}}}, "ref": "1"}))
            await asyncio.sleep(1.0)
            print("b join reply:", (await asyncio.wait_for(b.recv(), timeout=5))[:200])
            await a.send(json.dumps({"topic": topic, "event": "broadcast", "payload": {"event": "msg", "payload": {"text": "relay-me"}}, "ref": "2"}))
            try:
                raw = await asyncio.wait_for(b.recv(), timeout=6)
                print("B RECEIVED:", raw[:250])
            except asyncio.TimeoutError:
                print("B received NOTHING in 6s — broadcast relay broken")
            # also check the broadcast ack on A
            try:
                raw = await asyncio.wait_for(a.recv(), timeout=3)
                print("A after-send got:", raw[:250])
            except asyncio.TimeoutError:
                print("A got no ack")

asyncio.run(main())
