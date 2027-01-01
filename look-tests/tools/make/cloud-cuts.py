# cloud-cuts.py SKY.jpg OUT.jpg : cuts four single clouds out of a photographed sky (a picture made by sky2.py) and packs them into one square picture of 2 x 2 tiles.
# Red = how bright the cloud is there, green = how thick it is (0 = sky). liftoff2.js draws them as soft boards that face the camera.
# Needs numpy and Pillow. The boxes below are for "Sunflowers (Pure Sky)" (Poly Haven, CC0): left, top, right, bottom in a picture 2000 wide.
import sys
import numpy as np
from PIL import Image, ImageFilter
BOX = [(418, 232, 582, 358), (512, 92, 890, 292), (1676, 346, 1846, 428), (572, 350, 778, 420)]
T = 512
def cut(im, box):
    k = im.size[0] / 2000.0; c = im.crop(tuple(int(v * k) for v in box)); a = np.asarray(c).astype(np.float32) / 255.0
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; lum = .3 * r + .6 * g + .1 * b
    # a cloud is grey or white, the sky is blue: thickness from how little blue leads
    q = r / np.maximum(b, 1e-3); al = np.clip((q - .80) / (.925 - .80), 0, 1); al = al * al * (3 - 2 * al)
    al *= np.clip((lum - .42) / .18, 0, 1)
    h, w = al.shape; y, x = np.mgrid[0:h, 0:w]; d = np.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2)); e = np.clip((1.0 - d) / .22, 0, 1); al *= e * e * (3 - 2 * e)
    lo, hi = np.percentile(lum[al > .5], 4), np.percentile(lum[al > .5], 99.5); lm = np.clip((lum - lo) / (hi - lo), 0, 1)
    out = np.zeros((h, w, 3), np.float32); out[..., 0] = lm; out[..., 1] = al; o = Image.fromarray((out * 255).astype(np.uint8))
    s = min((T - 24) / w, (T - 24) / h); o = o.resize((max(1, int(w * s)), max(1, int(h * s))), Image.LANCZOS); t = Image.new('RGB', (T, T), (128, 0, 0)); t.paste(o, ((T - o.size[0]) // 2, (T - o.size[1]) // 2)); return t
im = Image.open(sys.argv[1]).convert('RGB'); sheet = Image.new('RGB', (T * 2, T * 2))
for i, b in enumerate(BOX): sheet.paste(cut(im, b).filter(ImageFilter.GaussianBlur(.6)), ((i % 2) * T, (i // 2) * T))
sheet.save(sys.argv[2], quality=90); print(sys.argv[2], sheet.size)
