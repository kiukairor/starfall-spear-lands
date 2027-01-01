#!/usr/bin/env python3
"""A photographed sky for the new look (look2-world.js): the upper half of a sky picture as a small JPEG that keeps its bright values.

    python3 sky2.py in_4k.hdr ../../limoges/data/sky2-<place>.jpg [quality]

It needs a sky without ground ("puresky" on Poly Haven, CC0), 4k, in Radiance .hdr. It prints sunU and sunEl:
write both into the row of the place in SKIES (look2-world.js). The game turns the sky so that this sun sits on the sun of the place.
Stored value = (x/(1+x))^(1/2.2), x = sky * E, with E so that the middle brightness of the sky is 0.5; x is cut at 60.
The game turns it back: x = v^2.2/(1-v^2.2). Needs numpy and Pillow. Name the sky and its author in CREDITS.md.
"""
import re, sys
import numpy as np
from PIL import Image


def read_hdr(path):
    """A Radiance .hdr (RGBE, run-length or flat) as a float32 array h x w x 3."""
    data = open(path, 'rb').read()
    i = data.index(b'\n\n') + 2; j = data.index(b'\n', i); m = re.match(rb'-Y (\d+) \+X (\d+)', data[i:j]); h, w = int(m.group(1)), int(m.group(2)); p = j + 1
    out = np.zeros((h, w, 4), np.uint8); d = np.frombuffer(data, np.uint8)
    for y in range(h):
        if d[p] == 2 and d[p + 1] == 2 and ((d[p + 2] << 8) | d[p + 3]) == w:
            p += 4
            for c in range(4):
                x = 0
                while x < w:
                    n = int(d[p]); p += 1
                    if n > 128:
                        n -= 128; out[y, x:x + n, c] = d[p]; p += 1
                    else:
                        out[y, x:x + n, c] = d[p:p + n]; p += n
                    x += n
        else:
            out[y] = d[p:p + w * 4].reshape(w, 4); p += w * 4
    e = out[..., 3].astype(np.int32); s = np.where(e > 0, np.ldexp(1.0, e - 136), 0).astype(np.float32)
    return out[..., :3].astype(np.float32) * s[..., None]


if __name__ == '__main__':
    a = read_hdr(sys.argv[1]); h, w, _ = a.shape; up = a[:h // 2]; lum = up @ np.array([.2126, .7152, .0722], np.float32)
    E = .5 / float(np.median(lum)); y, x = np.unravel_index(np.argmax(lum), lum.shape)
    X = np.minimum(up * E, 60.); v = (X / (1 + X)) ** (1 / 2.2)
    im = Image.fromarray((v * 255 + .5).clip(0, 255).astype(np.uint8)).resize((4096, 1024), Image.LANCZOS)
    im.save(sys.argv[2], quality=int(sys.argv[3]) if len(sys.argv) > 3 else 90, subsampling=0, optimize=True)
    print(sys.argv[2], 'E', round(E, 4), 'sunU', round((x + .5) / w, 4), 'sunEl', round(90 - (y + .5) / h * 180, 1))
