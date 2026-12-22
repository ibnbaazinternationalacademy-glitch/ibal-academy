import subprocess, time, os
from PIL import Image

routes = ["home", "social", "learn", "quran", "live", "groups", "classroom", "library", "profile", "institution", "social/reels", "design"]
bad = []
os.makedirs("/tmp/render/px", exist_ok=True)
for r in routes:
    url = f"http://localhost:3000/#/{r}" if r != "design" else "http://localhost:3000/design"
    subprocess.run(["agent-browser", "open", url], capture_output=True)
    time.sleep(1.8)
    path = f"/tmp/render/px/{r.replace('/', '_')}.png"
    subprocess.run(["agent-browser", "screenshot", path], capture_output=True)
    img = Image.open(path).convert("L")
    px = list(img.getdata())
    total = len(px)
    bright = sum(1 for p in px if p > 60) / total
    dark = sum(1 for p in px if p <= 60) / total
    status = "ok"
    # Lumen v1.0 is OLED-black by law: 1.5% bright pixels is a full
    # page of serif type. A genuinely blank screen measures <0.1%.
    if bright < 0.001: status = "SUSPECT-BLANK"
    if bright > 0.9: status = "SUSPECT-WHITE"
    print(f"#/{r}: bright={bright:.3f} dark={dark:.3f} {status}")
    if status != "ok": bad.append(r)
print("BAD:" + ",".join(bad) if bad else "ALL-OK")
