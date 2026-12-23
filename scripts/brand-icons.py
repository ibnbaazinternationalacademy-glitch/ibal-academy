#!/usr/bin/env python3
"""
IBAL BRAND ICONS — the Noor mark as tile icons.
Geometry is identical to components/chrome/NoorMark.tsx:
core of light inside a ring of light, second light upon the ring.
Generates: icon-512, icon-192, icon-180, icon-maskable, favicon.ico
"""
import math
from PIL import Image, ImageDraw, ImageFilter

OUT = "/home/z/my-project/public"

IVORY = (239, 230, 209)
GOLD = (217, 198, 155)
INK = (5, 5, 6)


def radial_glow(size, center, radius, color, peak_alpha):
    """soft radial glow as its own RGBA layer"""
    layer = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(layer)
    cx, cy = center
    steps = 26
    for i in range(steps, 0, -1):
        r = radius * i / steps
        a = int(peak_alpha * (1 - i / steps) ** 2.2)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=a)
    layer = layer.filter(ImageFilter.GaussianBlur(radius * 0.16))
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    glow.putalpha(layer)
    solid = Image.new("RGBA", (size, size), color + (255,))
    solid.putalpha(glow.getchannel("A"))
    return solid


def core_disc(size, center, radius):
    """the core of light — ivory center cooling to gold at the rim"""
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = layer.load()
    cx, cy = center
    r = int(radius)
    for y in range(cy - r - 2, cy + r + 3):
        for x in range(cx - r - 2, cx + r + 3):
            if 0 <= x < size and 0 <= y < size:
                dist = math.hypot(x - cx, y - cy)
                if dist <= radius:
                    t = min(1.0, dist / max(radius, 1))
                    # ivory 38% light offset -> gold rim
                    c = tuple(
                        int(IVORY[i] * (1 - t * 0.32) + GOLD[i] * t * 0.32)
                        for i in range(3)
                    )
                    edge = 255 if dist <= radius - 1.2 else int(255 * (radius - dist) / 1.2)
                    px[x, y] = c + (edge,)
    return layer


def render(tile, scale=1.0):
    """render the mark centered on a `tile` px square, geometry scaled"""
    img = Image.new("RGBA", (tile, tile), INK + (255,))
    cx = cy = tile // 2
    ring_r = 15.5 / 48 * tile * scale
    core_r = 7.2 / 48 * tile * scale
    sat_r = 3.1 / 48 * tile * scale
    sat_d = math.hypot(35 - 24, 13 - 24) / 48 * tile * scale  # satellite distance from center
    sat_a = math.atan2(13 - 24, 35 - 24)

    # ambient halo beneath everything
    img.alpha_composite(radial_glow(tile, (cx, cy), ring_r * 1.9, IVORY, 46))
    img.alpha_composite(radial_glow(tile, (cx, cy), core_r * 2.4, GOLD, 60))

    d = ImageDraw.Draw(img)
    # the ring of light
    w = max(2, int(tile * 0.05 * scale))
    d.ellipse(
        [cx - ring_r, cy - ring_r, cx + ring_r, cy + ring_r],
        outline=IVORY + (150,), width=w,
    )
    # the core of light
    img.alpha_composite(core_disc(tile, (cx, cy), core_r))
    # the second light upon the ring
    sx = cx + sat_d * math.cos(sat_a)
    sy = cy + sat_d * math.sin(sat_a)
    sr = sat_r
    img.alpha_composite(radial_glow(tile, (int(sx), int(sy)), sr * 3.2, IVORY, 90))
    d.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=IVORY + (255,))
    return img


# master 512
m512 = render(512)
m512.convert("RGB").save(f"{OUT}/icon-512.png")
m512.resize((192, 192), Image.LANCZOS).convert("RGB").save(f"{OUT}/icon-192.png")
m512.resize((180, 180), Image.LANCZOS).convert("RGB").save(f"{OUT}/icon-180.png")

# maskable — geometry inside the 66% safe zone (tile keeps full bleed)
m_mask = render(512, scale=0.72)
m_mask.convert("RGB").save(f"{OUT}/icon-maskable.png")

# favicon — 16/32/48 frames from the same mark
m48 = render(48, scale=0.92)
m32 = render(32, scale=0.92)
m16 = render(16, scale=0.92)
m48.save(
    f"{OUT}/favicon.ico",
    format="ICO",
    sizes=[(48, 48), (32, 32), (16, 16)],
)
print("icons written: 512 192 180 maskable favicon")
