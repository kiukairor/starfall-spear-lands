"""The drawing on the torn page (limoges/data/traveller.jpg) for every hero the player can choose: python3 traveller.py DATA_FOLDER FACE.png

The old drawing stays as it is: it is the hero as he always was, older, with a beard. This writes traveller-b0.jpg ... traveller-g4.jpg beside it
(Hero.picture in hero.js says which one a player sees). A boy with another skin: the same drawing, with the pencil lighter or heavier on the face
and the hands. A girl: her own face is drawn into the hood, older and without a beard; the hood, the headphones, the hands with the scars and the
writing are the old ones. FACE.png is a close picture of her from the front, taken in the game:
  W=1600 H=900 node tools/quick/heroview.js museum g00 PREFIX   gives PREFIXb.png   (EYES below are her eyes in that picture)
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
D, FACE = sys.argv[1].rstrip('/') + '/', sys.argv[2] if len(sys.argv) > 2 else None
EYES = ((762, 312), (843, 312)); MID = (383.5, 222); HALF = 33.5; TALL = 1.10  # her eyes in FACE.png; where the eyes are in the drawing; half of the gap between them there; an older face is longer
TONE = [.05, .11, .20, .30, .38]      # how heavy the pencil lies on skin, lightest to darkest
FACEK = [.45, .60, .82, 1, 1.14]; HANDK = [.62, .76, .90, 1, 1.28]  # the same for the old drawing: 1 = as it is (skin 3)
old = np.asarray(Image.open(D + 'traveller.jpg').convert('RGB')).astype(np.float32); H, W = old.shape[:2]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
paper = np.median(old[20:120, 20:120].reshape(-1, 3), 0); INK = np.array([58, 52, 48], np.float32)
blur = lambda a, r: np.asarray(Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255
def opening():  # the hole of the hood: half of its width at each height
    ys = [138, 150, 172, 230, 300, 350, 392]; ws = [18, 46, 68, 82, 80, 68, 40]; w = np.interp(yy, ys, ws, left=0, right=0); return blur(((np.abs(xx - MID[0] - 1) < w) & (yy > 138) & (yy < 392)).astype(np.float32), 3.5)
def hands(): return blur((((xx - 380) / 175) ** 2 + ((yy - 728) / 100) ** 2 < 1).astype(np.float32), 8)
def heavier(a, m, k):  # the pencil lighter or heavier where m is: the red stitches of the scars stay
    red = np.clip((a[..., 0] - a[..., 1] - 18) / 30, 0, 1); base = np.asarray(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.GaussianBlur(40))).astype(np.float32); base = np.maximum(base, a); ink = np.clip(base - a, 0, 255)
    out = base - ink * (k if k <= 1 else 1) - (k - 1 if k > 1 else 0) * (ink * .9 + 10); mm = (m * (1 - red))[..., None]; return a * (1 - mm) + np.clip(out, 0, 255) * mm
def hatch(d):  # d: how dark, 0 to 1. Fine lines that run up to the right and swell where it is dark, as in the old drawing
    ph = (xx * .42 + yy * .91) / 3.7 + .55 * np.sin(xx / 19 + yy / 37) + .3 * np.sin(yy / 11 - xx / 53); tri = np.abs((ph % 1) * 2 - 1); a = 1 - (.10 + np.clip(d, 0, 1) * .58); return np.clip((tri - a) / .16 + .5, 0, 1)
def her(skin):
    f = Image.open(FACE).convert('RGB'); s = HALF * 2 / (EYES[1][0] - EYES[0][0]); ex, ey = (EYES[0][0] + EYES[1][0]) / 2, EYES[0][1]
    # the drawing asks: where in her picture is this point?
    g = f.transform((W, H), Image.AFFINE, (1 / s, 0, ex - MID[0] / s, 0, 1 / (s * TALL), ey - MID[1] / (s * TALL)), Image.BICUBIC); a = np.asarray(g).astype(np.float32); L = (a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11) / 255
    m = opening(); ref = np.percentile(L[(m > .9) & (yy > 180) & (yy < 300)], 85); t = blur(L, .8) / ref; t = np.clip(t + 1.5 * (t - blur(t, 7)), 0, 1.1)  # a smooth young face: the small shapes are drawn more strongly than the light shows them
    dk = np.clip(1 - t, 0, 1); tone = TONE[skin] + (1 - TONE[skin]) * dk ** 1.35; gx = np.abs(np.gradient(blur(L, 1.0), axis=1)) + np.abs(np.gradient(blur(L, 1.0), axis=0)); edge = np.clip(gx * 10 - .20, 0, 1)
    ink = np.clip(tone * (.40 + 1.0 * hatch(tone)) + .7 * np.clip(dk - .5, 0, 1) + edge * .75, 0, 1)
    lines = Image.new('L', (W, H), 0); p = ImageDraw.Draw(lines); cx, cy = MID
    for k, yo in enumerate((-50, -41, -33)): p.line([(cx - 30 + 3 * k + i * 6, cy + yo + 1.6 * np.sin(i / 1.7 + k)) for i in range(11 - k)], fill=150, width=1)
    for sg in (-1, 1):
        for j, (dx, dy) in enumerate(((14, -5), (16, 0), (14, 5))): p.line([(cx + sg * (HALF + 16), cy + dy * .5), (cx + sg * (HALF + 16 + dx * .8), cy + dy)], fill=150, width=1)
        p.line([(cx + sg * 15, cy + 40), (cx + sg * 20, cy + 50), (cx + sg * 22, cy + 60)], fill=105, width=1); p.line([(cx + sg * 14, cy + 15), (cx + sg * 26, cy + 18), (cx + sg * 36, cy + 14)], fill=110, width=1)
    ink = np.clip(ink + np.asarray(lines.filter(ImageFilter.GaussianBlur(.6))).astype(np.float32) / 255 * 1.1, 0, 1)
    mott = np.asarray(Image.fromarray(old.astype(np.uint8)).filter(ImageFilter.GaussianBlur(60))).astype(np.float32) / paper; new = (paper * mott) - (paper * mott - INK) * ink[..., None] * .92
    out = old * (1 - m[..., None]) + new * m[..., None]; return heavier(out, hands(), HANDK[skin])
for skin in range(5):
    if skin != 3: a = heavier(heavier(old.copy(), opening(), FACEK[skin]), hands(), HANDK[skin]); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(D + f'traveller-b{skin}.jpg', quality=86)
    if FACE: Image.fromarray(np.clip(her(skin), 0, 255).astype(np.uint8)).save(D + f'traveller-g{skin}.jpg', quality=86)
