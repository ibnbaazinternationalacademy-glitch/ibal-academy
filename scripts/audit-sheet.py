#!/usr/bin/env python3
"""Tile audit screenshots into contact sheets (max 8 per sheet, labeled)."""
import glob, os, sys
from PIL import Image, ImageDraw

prefix = sys.argv[1] if len(sys.argv) > 1 else "v"
COLS = int(sys.argv[2]) if len(sys.argv) > 2 else 4
ROWS = int(sys.argv[3]) if len(sys.argv) > 3 else 2
LABEL_H = 26
files = sorted(glob.glob(f"/tmp/audit/{prefix}-*.png"))
if not files:
    print("no files"); sys.exit(1)

w0, h0 = Image.open(files[0]).size
scale = 390 / w0 if w0 > 390 else 1
cw, ch = int(w0 * scale), int(h0 * scale)

per_sheet = COLS * ROWS
for si in range(0, len(files), per_sheet):
    batch = files[si:si + per_sheet]
    sheet = Image.new("RGB", (COLS * cw, ROWS * (ch + LABEL_H)), (10, 10, 12))
    d = ImageDraw.Draw(sheet)
    for i, f in enumerate(batch):
        img = Image.open(f).resize((cw, ch))
        c, r = i % COLS, i // COLS
        x, y = c * cw, r * (ch + LABEL_H)
        sheet.paste(img, (x, y))
        label = os.path.basename(f).replace(f"{prefix}-", "").replace(".png", "")
        d.text((x + 8, y + ch + 5), label[:44], fill=(200, 195, 180))
    out = f"/tmp/audit/sheet-{prefix}-{si // per_sheet + 1}.jpg"
    sheet.save(out, quality=72)
    print(out, sheet.size)
