#!/usr/bin/env python3
"""Build contact sheets from audit screenshots to conserve image budget."""
import sys, os
from PIL import Image

def sheets(src_dir, out_prefix, cols=2, rows=2, cell_w=None):
    files = sorted(f for f in os.listdir(src_dir) if f.endswith(".png"))
    if cell_w:
        pass
    groups = [files[i:i+cols*rows] for i in range(0, len(files), cols*rows)]
    for gi, group in enumerate(groups, 1):
        # cell size = max w/h in this group at native scale
        imgs = []
        for f in group:
            im = Image.open(os.path.join(src_dir, f))
            imgs.append((f, im))
        cw = max(im.width for _, im in imgs)
        ch = max(im.height for _, im in imgs)
        pad = 28
        W = cols*cw + (cols+1)*pad
        H = rows*ch + (rows+1)*pad + rows*22
        sheet = Image.new("RGB", (W, H), (18,18,20))
        from PIL import ImageDraw
        d = ImageDraw.Draw(sheet)
        for i, (f, im) in enumerate(imgs):
            r, c = divmod(i, cols)
            x = pad + c*(cw+pad)
            y = pad + r*(ch+22+pad)
            d.text((x+2, y+4), f.replace(".png",""), fill=(140,190,255))
            sheet.paste(im, (x, y+20))
        out = f"{out_prefix}_{gi}.png"
        sheet.save(out, quality=90)
        print(out, sheet.size, "|", ",".join(g[:-4] for g in group))

if __name__ == "__main__":
    mode = sys.argv[1]
    if mode == "mobile":
        sheets("/tmp/audit/before", "/tmp/audit/before-m", 2, 2)
    elif mode == "desktop":
        sheets("/tmp/audit/before-dt", "/tmp/audit/before-dt", 2, 2)
    else:
        # generic: sheets.py generic <srcdir> <outprefix> [cols] [rows]
        src, outp = sys.argv[2], sys.argv[3]
        c = int(sys.argv[4]) if len(sys.argv) > 4 else 2
        r = int(sys.argv[5]) if len(sys.argv) > 5 else 2
        sheets(src, outp, c, r)
