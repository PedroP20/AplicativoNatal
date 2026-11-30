import math, random
from PIL import Image, ImageDraw, ImageFilter

S = 2
W, H = 600, 320
w, h = W * S, H * S
N = 48
OUT = __import__('sys').argv[1]
rnd = random.Random(7)

def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

# ---------- static background ----------
bg = Image.new('RGB', (w, h))
d = ImageDraw.Draw(bg)
top, bot = (8, 22, 48), (30, 58, 92)
for y in range(h):
    d.line([(0, y), (w, y)], fill=lerp(top, bot, y / h))

# moon glow
glow = Image.new('RGBA', (w, h), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
mx, my = int(w * .84), int(h * .2)
gd.ellipse([mx - 120, my - 120, mx + 120, my + 120], fill=(255, 240, 200, 60))
glow = glow.filter(ImageFilter.GaussianBlur(40))
bg.paste(glow, (0, 0), glow)
d = ImageDraw.Draw(bg)
mask = Image.new('L', (w, h), 0)
md = ImageDraw.Draw(mask)
md.ellipse([mx - 44, my - 44, mx + 44, my + 44], fill=255)
md.ellipse([mx - 14, my - 40, mx + 66, my + 34], fill=0)
bg.paste((255, 246, 214), (0, 0), mask)

def tree(dr, x, base, size, col, snow):
    trunk = (52, 32, 22)
    dr.rectangle([x - size * .08, base - size * .18, x + size * .08, base], fill=trunk)
    for i in range(3):
        tw = size * (0.55 - i * 0.13)
        ty = base - size * .15 - i * size * .25
        dr.polygon([(x - tw, ty), (x + tw, ty), (x, ty - size * .45)], fill=col)
        dr.polygon([(x - tw * .35, ty - size * .3), (x, ty - size * .45), (x + tw * .25, ty - size * .32)], fill=snow)

# far hills
d.ellipse([-w * .2, h * .62, w * .6, h * 1.3], fill=(150, 178, 206))
d.ellipse([w * .45, h * .58, w * 1.3, h * 1.35], fill=(162, 190, 216))
for x, b, s in [(w * .08, h * .72, 120), (w * .16, h * .7, 90), (w * .78, h * .68, 130), (w * .9, h * .7, 100), (w * .69, h * .71, 80)]:
    tree(d, x, b, s, (22, 74, 58), (220, 236, 245))
# near ground
d.ellipse([-w * .3, h * .78, w * 1.3, h * 1.7], fill=(234, 242, 250))
for x, b, s in [(w * .04, h * .95, 230), (w * .96, h * .93, 250)]:
    tree(d, x, b, s, (15, 92, 60), (245, 250, 255))

# warm glow under gift
gl = Image.new('RGBA', (w, h), (0, 0, 0, 0))
gd = ImageDraw.Draw(gl)
cx = w // 2
gd.ellipse([cx - 230, h * .38, cx + 230, h * 1.05], fill=(255, 196, 90, 120))
gl = gl.filter(ImageFilter.GaussianBlur(60))
bg.paste(gl, (0, 0), gl)

stars = [(rnd.random() * w, rnd.random() * h * .5, rnd.random() * 2 * math.pi, rnd.choice([3, 4, 5])) for _ in range(46)]
flakes = []
for _ in range(110):
    flakes.append(dict(x=rnd.random() * w, y=rnd.random() * h, r=rnd.choice([3, 4, 5, 6, 8]), k=rnd.choice([1, 1, 2]), ph=rnd.random() * 6.28, amp=rnd.random() * 18 + 4))

GOLD, GOLD_D = (246, 196, 72), (204, 148, 34)
RED, RED_D, RED_L = (200, 22, 46), (140, 12, 30), (232, 64, 80)

def gift(dr, t):
    # t in [0,1): idle breathing, hop between .62 and .95
    cx, base = w // 2, int(h * .9)
    bw, bh = 300, 200
    hop, squash, lid = 0, 1.0, 0
    if .62 <= t < .95:
        p = (t - .62) / .33
        hop = math.sin(p * math.pi) * 40
        lid = max(0, math.sin(p * math.pi * 1.0)) * 46
        squash = 1 - .06 * math.sin(p * math.pi * 2) if p < .5 else 1
    tilt = math.sin(t * 2 * math.pi * 2) * 3 if t < .6 else 0
    bwq, bhq = bw / squash, bh * squash
    x0, y1 = cx - bwq / 2 + tilt, base - hop
    y0 = y1 - bhq
    # shadow
    sw = bw * (1 - hop / 160)
    dr.ellipse([cx - sw / 2 - 20, base - 14, cx + sw / 2 + 20, base + 16], fill=(196, 208, 222))
    # body
    dr.rounded_rectangle([x0, y0, x0 + bwq, y1], 10, fill=RED)
    dr.rectangle([x0 + bwq * .72, y0, x0 + bwq, y1], fill=RED_D)
    dr.rectangle([x0 + bwq * .44, y0, x0 + bwq * .56, y1], fill=GOLD)
    dr.rectangle([x0 + bwq * .52, y0, x0 + bwq * .56, y1], fill=GOLD_D)
    # dots pattern
    for i in range(4):
        for j in range(3):
            px, py = x0 + 26 + i * 30, y0 + 36 + j * 56 + (i % 2) * 22
            if px < x0 + bwq * .42:
                dr.ellipse([px - 6, py - 6, px + 6, py + 6], fill=RED_L)
    # lid
    lw, lh = bwq + 30, 54
    lx0, ly1 = cx - lw / 2 + tilt, y0 - lid + 6
    ly0 = ly1 - lh
    dr.rounded_rectangle([lx0, ly0, lx0 + lw, ly1], 10, fill=RED_L)
    dr.rectangle([lx0, ly1 - 14, lx0 + lw, ly1], fill=RED)
    dr.rectangle([lx0 + lw * .72, ly0 + 4, lx0 + lw, ly1], fill=RED)
    dr.rectangle([cx - bwq * .06 + tilt, ly0, cx + bwq * .06 + tilt, ly1], fill=GOLD)
    # bow
    bx, by = cx + tilt, ly0 + 4
    dr.ellipse([bx - 96, by - 70, bx - 6, by + 4], fill=GOLD)
    dr.ellipse([bx - 74, by - 52, bx - 22, by - 8], fill=GOLD_D)
    dr.ellipse([bx + 6, by - 70, bx + 96, by + 4], fill=GOLD)
    dr.ellipse([bx + 22, by - 52, bx + 74, by - 8], fill=GOLD_D)
    dr.ellipse([bx - 22, by - 30, bx + 22, by + 10], fill=(255, 214, 102))
    # light leaking out when lid lifts
    if lid > 6:
        a = lid / 46
        for k in range(9):
            ang = -math.pi / 2 + (k - 4) * .28
            r1, r2 = 30, 30 + 150 * a
            ox, oy = cx + tilt, y0 - 2
            dr.line([(ox + math.cos(ang) * r1, oy + math.sin(ang) * r1), (ox + math.cos(ang) * r2, oy + math.sin(ang) * r2)], fill=(255, 226, 140), width=6)

def sparkle(dr, x, y, r, col):
    dr.polygon([(x, y - r), (x + r * .25, y - r * .25), (x + r, y), (x + r * .25, y + r * .25), (x, y + r), (x - r * .25, y + r * .25), (x - r, y), (x - r * .25, y - r * .25)], fill=col)

frames = []
for f in range(N):
    t = f / N
    im = bg.copy()
    dr = ImageDraw.Draw(im)
    for (sx, sy, ph, r) in stars:
        b = .5 + .5 * math.sin(ph + t * 2 * math.pi * 2)
        sparkle(dr, sx, sy, r + 5 * b, lerp((90, 110, 150), (255, 248, 220), b))
    # garland of lights across the top
    for i in range(16):
        lx = w * (i + .5) / 16
        ly = 34 + math.sin(i / 15 * math.pi) * 50
        on = (i + f // 6) % 3
        col = [(255, 80, 90), (255, 214, 90), (120, 230, 150)][on]
        dr.ellipse([lx - 9, ly - 9, lx + 9, ly + 9], fill=col)
    pts = [(w * (i + .5) / 16, 26 + math.sin(i / 15 * math.pi) * 50) for i in range(16)]
    dr.line(pts, fill=(20, 40, 30), width=3)
    gift(dr, t)
    for fl in flakes:
        y = (fl['y'] + fl['k'] * h * t) % (h + 20) - 10
        x = fl['x'] + math.sin(fl['ph'] + t * 2 * math.pi) * fl['amp']
        r = fl['r']
        dr.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255))
    frames.append(im.resize((W, H), Image.LANCZOS))

pal = frames[N // 2 + 10].quantize(colors=255, method=Image.Quantize.MEDIANCUT)
q = [fr.quantize(palette=pal, dither=Image.Dither.NONE) for fr in frames]
q[0].save(OUT, save_all=True, append_images=q[1:], duration=80, loop=0, optimize=True, disposal=1)
frames[int(N * .8)].save(OUT.replace('.gif', '_still.png'))
print('ok')
