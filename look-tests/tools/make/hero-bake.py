# The pictures of the hero's bodies, made once. python3 hero-bake.py SOURCE_FOLDER DATA_FOLDER
# SOURCE_FOLDER holds girl_*.jpg (Microsoft Rocketbox, Female_Child_01, MIT) and tata_*.jpg, tata_hair.webp (Female_Adult_02) as they come out of body.js + tex.py.
# It paints her clothes (a grey hoodie, dark trousers, plain shoes; no print, no label), makes the summer version (a black shirt with the number 10, bare arms),
# and writes one small mask for every body the player can change: red = skin, green = hair, blue = cloth that takes the colour of a style.
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, out = sys.argv[1], sys.argv[2]
load = lambda n: np.asarray(Image.open(n).convert('RGB')).astype(np.float32)
save = lambda a, n, q=90: Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(n, quality=q)
lum = lambda a: a[..., 0] * .30 + a[..., 1] * .59 + a[..., 2] * .11
def blur(m, r): return np.asarray(Image.fromarray(np.clip(m * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255
def box(shape, x0, y0, x1, y1): m = np.zeros(shape[:2], np.float32); m[y0:y1, x0:x1] = 1; return m
def cloth(a, m, col, gain=1.0, keep=.9):
    # the folds stay, the colour goes: brightness against the mean of the piece, times the new colour
    L = lum(a); mean = (L * m).sum() / max(m.sum(), 1); k = 1 + (L / max(mean, 1) - 1) * keep
    for c in range(3): a[..., c] = a[..., c] * (1 - m) + m * np.clip(col[c] * k * gain, 0, 255)

# ---- the girl, body
b = load(f'{src}/girl_body_c.jpg'); H, W = b.shape[:2]; r, g, bl = b[..., 0], b[..., 1], b[..., 2]; L = lum(b); ink = (L > 14).astype(np.float32)
top = box(b.shape, 0, 0, 720, 600) + box(b.shape, 1330, 0, 2048, 600); hands = blur(top * ink * ((r - bl > 34) & (r > 120) & (g > bl - 4)).astype(np.float32), 2); hands = np.clip(hands * 1.6 - .2, 0, 1) * ink
shoes = top * ink * (1 - hands)
legs = box(b.shape, 0, 1100, 720, 2048) + box(b.shape, 1380, 1100, 2048, 2048); legs *= ink
sleeves = (box(b.shape, 0, 540, 700, 1080) + box(b.shape, 1400, 540, 2048, 1080)) * ink
torso = box(b.shape, 660, 80, 1420, 1820) * ink * (1 - np.clip(shoes + sleeves, 0, 1))
b[1440:1520, 1180:1330] = b[1440:1520, 1020:1170]  # the print on the shirt goes: a piece of plain cloth from beside it
purple = shoes * np.clip((np.minimum(r, bl) - g) / 24, 0, 1)
GREY, RIB, DARK = (150, 146, 138), (128, 124, 117), (44, 46, 52)
cold = b.copy(); white = np.clip((np.minimum(np.minimum(cold[..., 0], cold[..., 1]), cold[..., 2]) - 150) / 40, 0, 1) * torso
cloth(cold, torso * (1 - white), GREY, keep=.5); cloth(cold, white, GREY, keep=.15); cloth(cold, sleeves, GREY, gain=.87, keep=.18); cloth(cold, legs, DARK, keep=1.25); cloth(cold, purple, (70, 72, 78), keep=.6)
save(cold, f'{out}/girl_body_c.jpg', 90)
# summer: black shirt, the number 10 on the back (the back is the upper half of the piece, upside down), arms bare
hot = b.copy(); skin = (b * hands[..., None]).sum((0, 1)) / hands.sum(); print('skin of the hands', skin.round())
cloth(hot, torso, (26, 26, 29), keep=1.3); arm = b.copy(); cloth(arm, sleeves, skin * 1.02, keep=.22); cuff = blur(sleeves * (((np.abs(np.arange(W)[None, :] - 1024) > 392) & (np.abs(np.arange(W)[None, :] - 1024) < 420)).astype(np.float32)), 6)
for c in range(3): hot[..., c] = hot[..., c] * (1 - sleeves) + arm[..., c] * sleeves
short = sleeves * (np.abs(np.arange(W)[None, :] - 1024) < 470).astype(np.float32); cloth(hot, short, (26, 26, 29), keep=.5)  # a short sleeve
cloth(hot, purple, (70, 72, 78), keep=.6); tag = legs * np.clip((r - np.maximum(g, bl) - 20) / 20, 0, 1); cloth(hot, blur(tag, 2), (150, 172, 196), keep=.2)
im = Image.fromarray(np.clip(hot, 0, 255).astype(np.uint8)); t = Image.new('RGBA', (520, 420), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
f = None
for p in ['/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/freefont/FreeSansBold.ttf']:
    try: f = ImageFont.truetype(p, 215); break
    except OSError: pass
d.text((260, 210), '10', font=f, fill=(226, 222, 210, 235), anchor='mm'); t = t.rotate(180); im.paste(t, (1020 - 260, 345 - 210), t); im.save(f'{out}/girlhot_body_c.jpg', quality=90)
n = load(f'{src}/girl_body_n.jpg'); flat = np.array([128, 128, 255], np.float32); t3 = np.clip(blur(torso, 3) * .45 + blur(sleeves, 3) * .7, 0, 1)[..., None]; save(n * (1 - t3) + flat * t3, f'{out}/girl_body_n.jpg', 86); s3 = blur(sleeves, 3)[..., None]; save(n * (1 - s3 * .85) + flat * s3 * .85, f'{out}/girlhot_body_n.jpg', 86)
m = np.zeros_like(b); m[..., 0] = hands; m[..., 2] = np.clip(torso + sleeves, 0, 1) + .5 * legs + .25 * purple; Image.fromarray(np.clip(m * 255, 0, 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(f'{out}/girl_body_m.jpg', quality=88)
m[..., 0] = np.clip(hands + sleeves * (1 - short), 0, 1); m[..., 2] = np.clip(torso + short, 0, 1) + .5 * legs + .25 * purple; Image.fromarray(np.clip(m * 255, 0, 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(f'{out}/girlhot_body_m.jpg', quality=88)

# ---- the girl, head: what is skin, what is hair
h = load(f'{src}/girl_head_c.jpg'); save(h, f'{out}/girl_head_c.jpg', 91); r, g, bl = h[..., 0], h[..., 1], h[..., 2]; ink = (lum(h) > 22).astype(np.float32); hue = (g - bl) / np.maximum(r - g, 4)
hair = np.clip((hue - .68) / .22, 0, 1) * ink; yy_, xx_ = np.mgrid[0:h.shape[0], 0:h.shape[1]]; line_ = 1640 - (xx_ - 1024) * .435; tail = box(h.shape, 1060, 1370, 2048, 2048) * ink * ((yy_ > line_ - 50) & ((yy_ > line_ + 25) | (h[..., 1] > .76 * h[..., 0]))); pink = tail * np.clip((bl - g * .92) / 14, 0, 1) * (lum(h) > 150); hr_, hg_, hb_ = h[..., 0], h[..., 1], h[..., 2]; skinlike = blur(((hg_ > .58 * hr_) & (hb_ < .86 * hr_) & (hr_ > 150)).astype(np.float32), 3); lowg = box(h.shape, 0, 1260, 760, 2048) * (1 - np.clip(skinlike * 2 - .6, 0, 1) * (np.arange(h.shape[0])[:, None] < 1720)); hair = np.maximum(hair * (1 - lowg), tail * (1 - pink))
face = box(h.shape, 800, 480, 1250, 1000); hair = blur(hair, 4) * (1 - .8 * blur(face, 30)); skin = ink * (1 - np.clip(hair * 1.5, 0, 1)) * (1 - lowg) * (1 - tail)
# no speckles: a spot of "hair" in the middle of the skin of the neck, or of skin in the hair, makes a patch as soon as the skin is painted. A median takes the spots away, the border stays soft
def clean(m, r=9): k = Image.fromarray(((m > .4) * 255).astype(np.uint8)).resize((512, 512), Image.BILINEAR).filter(ImageFilter.MedianFilter(2 * r + 1)).resize(m.shape[::-1], Image.BILINEAR); return blur(np.asarray(k).astype(np.float32) / 255, 6)
hairc = clean(np.clip(hair * 1.5, 0, 1)); isl = ink * (1 - lowg) * (1 - tail); skin = isl * (1 - hairc); hair = np.maximum(hair * (1 - isl), hairc * isl)
m = np.zeros_like(h); m[..., 0] = skin; m[..., 1] = hair; m[..., 2] = pink; Image.fromarray(np.clip(m * 255, 0, 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(f'{out}/girl_head_m.jpg', quality=88)

# ---- masks for the bodies that are already in the game (their pictures are not changed): the boy in the hoodie and in summer, the older hero as a man and as a woman
ink_of = lambda a: (lum(a) > 14).astype(np.float32)
def mask(name, skin, hair=None, zones=None, size=1024, q=88, close=0):
    a = load(f'{out}/{name}_c.jpg'); h, w = a.shape[:2]; s = w / 2048; r, g, b = a[..., 0], a[..., 1], a[..., 2]; L = lum(a); xx, yy = np.meshgrid(np.arange(w) / s, np.arange(h) / s)
    e = dict(r=r, g=g, b=b, L=L, x=xx, y=yy, c=(r - b) / np.maximum(r, 1), ink=(L > 14)); m = np.zeros_like(a)
    f = lambda t: blur(t(e).astype(np.float32), 1.5 * max(s, .5)) if t else 0
    m[..., 0] = f(skin); m[..., 1] = f(hair)
    if close:  # small holes in the skin (eye sockets, nostrils, lips, deep shade) are skin, too; a beard is too big to close
        sk = m[..., 0]; big = blur((blur(sk, close * s) > .62).astype(np.float32), 2 * s); m[..., 0] = np.maximum(sk, big * ink_of(a))
    for z, t in (zones or []): m[..., 2] = np.maximum(m[..., 2], z * f(t))
    Image.fromarray(np.clip(m * 255, 0, 255).astype(np.uint8)).resize((size, size), Image.LANCZOS).save(f'{out}/{name}_m.jpg', quality=q)
face = lambda e: e['ink'] & (e['c'] > .28) & (e['r'] > 30) & (e['L'] > 24) & ~(((e['x'] < 340) & (e['y'] > 1180)) | (e['y'] > 1480))
mask('hero_head', face, close=14)
# the trousers end at 840 and the sleeves begin at 896: with 940 here the shoulder ends of both sleeves counted as trousers (and took their colour in the styles Night and Sand)
mask('hero_body', lambda e: e['ink'] & (e['y'] > 1690) & ((e['x'] < 530) | (e['x'] > 1520)) & (e['r'] > e['g'] + 8) & (e['r'] > 40),
     zones=[(.5, lambda e: e['ink'] & (e['y'] < 870) & ((e['x'] < 620) | (e['x'] > 1420))), (1, lambda e: e['ink'] & (e['L'] > 62) & (np.abs(e['r'] - e['b']) < 46) & ~((e['y'] < 870) & ((e['x'] < 620) | (e['x'] > 1420))) & ~((e['y'] > 1560) & (e['x'] > 440) & (e['x'] < 1600) & (e['L'] < 75) ) & ~((e['y'] > 1690) & ((e['x'] < 530) | (e['x'] > 1520)))) ])
low3 = lambda e: ((e['x'] < 340) & (e['y'] > 1180)) | ((e['x'] < 800) & (e['y'] > 1620))
mask('hot_head', lambda e: e['ink'] & (e['c'] > .26) & (e['r'] > 36) & (e['r'] > e['g'] + 6) & ~low3(e), size=768, close=16)
mask('hot_body', lambda e: e['ink'] & (e['r'] > e['g'] + 10) & (e['r'] - e['b'] > 24) & (e['r'] > 52))
# his beard is "hair" in the mask (green): on a lighter skin it is painted whiter, or it would look like a grey patch
mask('a3_head', lambda e: e['ink'] & (e['c'] > .21) & (e['r'] > 26) & (e['r'] > e['g'] + 5) & ~low3(e), size=768, close=11,
     hair=lambda e: e['ink'] & (np.abs(e['r'] - e['g']) < 14) & (np.abs(e['r'] - e['b']) < 24) & (e['L'] > 95) & (e['x'] > 720) & (e['x'] < 1347) & (e['y'] > 747) & (e['y'] < 1093))
mask('a3_body', lambda e: e['ink'] & (e['r'] > e['g'] + 12) & (e['r'] - e['b'] > 30) & (e['r'] > 60))

# ---- Tata, the hero grown up when the hero is a girl: the hair turns white, the rest stays
t = load(f'{src}/tata_head_c.jpg'); L = lum(t); r, g, bl = t[..., 0], t[..., 1], t[..., 2]; ink = (L > 16).astype(np.float32); low = box(t.shape, 0, 1250, 720, 2048); facebox = box(t.shape, 790, 550, 1260, 1010)
ears = np.clip(box(t.shape, 370, 560, 610, 850) + box(t.shape, 1440, 560, 1680, 850), 0, 1) * (r > 104); low = low * (1 - box(t.shape, 450, 1530, 720, 1770) * (r - bl < 70) * (L < 110)); hair = blur(np.clip((118 - L) / 30, 0, 1) * ink * (1 - low) * (1 - facebox) * (1 - ears) * (1 - box(t.shape, 500, 1000, 1560, 1560)), 2.5); tails = (box(t.shape, 400, 1560, 2048, 2048) + box(t.shape, 1440, 1380, 2048, 1560)) * ink * (L < 100) * (r - bl < 60) * (1 - low); hair = np.maximum(hair, blur(tails, 2)); white = np.clip(138 + L * 1.25, 0, 246)
for c, k in enumerate((1., .99, .965)): t[..., c] = t[..., c] * (1 - hair) + white * k * hair
print('cheek of Tata', t[700:760, 760:860].mean((0, 1)).round()); Image.fromarray(np.clip(t, 0, 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(f'{out}/tata_head_c.jpg', quality=90)
# the corner at the lower left holds her mouth and her eyes, and also a piece of the skin of her neck: that piece is skin (it stayed light when the skin was painted)
m = np.zeros_like(t); m[..., 0] = ink * (1 - np.clip(hair * 1.4, 0, 1)) * (1 - low); m[..., 1] = hair; m[..., 0] = np.maximum(m[..., 0], blur(low * ink * ((r > 140) & (r - bl > 40) & (g > .55 * r) & (L > 90)), 3)); Image.fromarray(np.clip(m * 255, 0, 255).astype(np.uint8)).resize((768, 768), Image.LANCZOS).save(f'{out}/tata_head_m.jpg', quality=88)
Image.open(f'{src}/tata_head_n.jpg').save(f'{out}/tata_head_n.jpg', quality=86); Image.open(f'{src}/tata_body_n.jpg').save(f'{out}/tata_body_n.jpg', quality=86); Image.open(f'{src}/tata_body_c.jpg').resize((1024, 1024), Image.LANCZOS).save(f'{out}/tata_body_c.jpg', quality=90)
hw = np.asarray(Image.open(f'{src}/tata_hair.webp').convert('RGBA')).astype(np.float32); Lh = lum(hw); w2 = np.clip(150 + Lh * 1.3, 0, 248)
for c, k in enumerate((1., .99, .965)): hw[..., c] = w2 * k
Image.fromarray(np.clip(hw, 0, 255).astype(np.uint8), 'RGBA').save(f'{out}/tata_hair.webp', quality=88)
mask('tata_body', lambda e: e['ink'] & (e['r'] > e['g'] + 12) & (e['r'] - e['b'] > 30) & (e['L'] > 80))
