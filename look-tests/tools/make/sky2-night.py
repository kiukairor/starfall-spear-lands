#!/usr/bin/env python3
"""A night sky over a big city, for the new look (look2-world.js), made from a photographed cloudy day sky.

    python3 sky2-night.py in_4k.hdr ../../limoges/data/sky2-<place>.jpg [quality] [turn] [height of the moon in degrees]

The photograph gives the shapes of the clouds, and the bright patch where its sun stands behind them becomes the moon behind the clouds.
The colours are ours: the clouds are lit from below by the town, warm and bright near the horizon, cold and dark overhead,
and brighter on the side that lies opposite the moon (turn: 0..1 of a full circle from the moon, default .49: there the middle of the town is).
It writes the same kind of picture as sky2.py (stored value = (x/(1+x))^(1/2.2)) and prints sunU and sunEl for the row in SKIES.
Needs numpy and Pillow, and sky2.py beside it. Name the sky and its author in CREDITS.md.
"""
import sys, os, importlib.util
import numpy as np
from PIL import Image

spec = importlib.util.spec_from_file_location('sky2', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sky2.py')); sky2 = importlib.util.module_from_spec(spec); spec.loader.exec_module(sky2)

if __name__ == '__main__':
    a = sky2.read_hdr(sys.argv[1]); h, w, _ = a.shape; up = a[:h // 2]; lum = up @ np.array([.2126, .7152, .0722], np.float32)
    turn = float(sys.argv[4]) if len(sys.argv) > 4 else .49
    # where the sun is: the middle of the brightest part, found in a soft copy so that one hot point does not decide
    small = np.asarray(Image.fromarray(np.log1p(lum)).resize((96, 24), Image.BOX)); y, x = np.unravel_index(np.argmax(small), small.shape); sunU = (x + .5) / 96; sunEl = 90 - (y + .5) / 24 * 90
    # the moon stands where the sun of the photograph stood, or as high as the place wants it (then the row in SKIES gets this height, and the picture is not tilted)
    if len(sys.argv) > 5: sunEl = float(sys.argv[5])
    H, Wd = 1024, 4096; L = np.asarray(Image.fromarray(lum).resize((Wd, H), Image.LANCZOS)).astype(np.float32); L = np.maximum(L, 1e-5)
    el = (1 - (np.arange(H, dtype=np.float32) + .5) / H)[:, None]; u = ((np.arange(Wd, dtype=np.float32) + .5) / Wd)[None, :]
    # the shapes of the clouds, without the big slope of brightness from the sun to the other side
    lg = np.log2(L); wide = np.asarray(Image.fromarray(lg).resize((24, 6), Image.BOX).resize((Wd, H), Image.BICUBIC)); c = np.clip((lg - wide) * 1.7 + .45, 0, 1); c = c * c * (3 - 2 * c)
    # the angle to the moon, and to the middle of the town
    du = np.abs(((u - sunU + .5) % 1) - .5) * 2 * np.pi; se = np.radians(sunEl); ee = el * np.pi / 2; cosm = np.sin(ee) * np.sin(se) + np.cos(ee) * np.cos(se) * np.cos(du); ang = np.arccos(np.clip(cosm, -1, 1))
    town = .5 + .5 * np.cos((u - sunU - turn) * 2 * np.pi)
    def ramp(e, stops):
        xs = [s[0] for s in stops]; return np.stack([np.interp(e, xs, [s[1][k] for s in stops]) for k in range(3)], -1)
    # light of the town on the underside of the clouds: the orange of street lamps at the horizon, then amber, then brown grey, then almost nothing: a dark blue night, clouds lit from below
    glow = ramp(el[:, 0], [(0, (1.00, .56, .26)), (.05, (.82, .44, .22)), (.14, (.38, .24, .17)), (.30, (.11, .09, .10)), (.60, (.03, .036, .06)), (1, (.014, .02, .04))])[:, None, :]
    fall = (np.exp(-el * 6.) * 1.8 + np.exp(-el * 2.2) * .22 + .02)[..., None]
    k = (.25 + .75 * town)[..., None] * (.10 + .90 * c[..., None] ** 1.6)
    base = ramp(el[:, 0], [(0, (.014, .018, .036)), (.3, (.006, .011, .028)), (1, (.003, .006, .018))])[:, None, :]
    out = base + glow * fall * k
    # the moon behind the clouds: a cold bright patch with the shapes of the photograph, and a wide weak glow
    m = (np.exp(-(ang / .07) ** 2) * 1.2 + np.exp(-ang / .25) * .22)[..., None] * (.25 + .75 * c[..., None]) * np.array([.62, .74, 1.0], np.float32)
    out = out + m * .15
    # holes in the clouds: a few stars overhead, none in the glow
    rs = np.random.RandomState(7); st = rs.rand(H, Wd) ; stars = (st > .99965).astype(np.float32) * rs.rand(H, Wd) * np.clip((.42 - c) * 4, 0, 1) * np.clip((el - .25) * 3, 0, 1)
    out = out + stars[..., None] * np.array([.8, .9, 1.0], np.float32) * .6
    lum2 = out @ np.array([.2126, .7152, .0722], np.float32); E = .5 / float(np.percentile(lum2, 80)); X = np.minimum(out * E, 60.); v = (X / (1 + X)) ** (1 / 2.2)
    Image.fromarray((v * 255 + .5).clip(0, 255).astype(np.uint8)).save(sys.argv[2], quality=int(sys.argv[3]) if len(sys.argv) > 3 else 88, subsampling=0, optimize=True)
    print(sys.argv[2], 'E', round(E, 4), 'sunU', round(float(sunU), 4), 'sunEl', round(float(sunEl), 1))
