import sys, os
from PIL import Image
d = "/tmp/render"
def sheet(pattern, out, cols, w=375):
    files = sorted([f for f in os.listdir(d) if f.startswith(pattern) and f.endswith(".png")], key=lambda f: [c for c in pattern_order(f)] if False else f)
    files = sorted(files, key=lambda f: os.path.getmtime(os.path.join(d,f)))
    if not files: print("none for", pattern); return
    imgs = []
    for f in files:
        im = Image.open(os.path.join(d,f)); im.thumbnail((w, 10000)); imgs.append((f, im))
    rows = (len(imgs)+cols-1)//cols
    ch = max(i.height for _,i in imgs); cw = max(i.width for _,i in imgs)
    S = Image.new("RGB", (cols*cw+ (cols+1)*8, rows*ch + (rows+1)*8), (18,18,20))
    for n,(f,im) in enumerate(imgs):
        r,c = divmod(n,cols)
        S.paste(im, (8+c*(cw+8), 8+r*(ch+8)))
    S.save(out, quality=72); print(out, S.size, len(imgs))
sheet("m-", "/tmp/render/sheet-mobile.jpg", 5)
sheet("d-", "/tmp/render/sheet-desktop.jpg", 4, w=760)
sheet("t-", "/tmp/render/sheet-tablet.jpg", 4, w=520)
