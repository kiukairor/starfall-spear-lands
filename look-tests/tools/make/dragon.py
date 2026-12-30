#!/usr/bin/env python3
"""The throat of Shiyo. He is a dragon: a gruff little one, and a very big one when he is angry.
   voice(x, big): turns a spoken line (44100, one row of numbers) into his voice. Used by voices.py
   python3 dragon.py MODEL_FOLDER: makes his roars, his growls and the fire (limoges/data/dragon.json, mp3 as text). All of it is made here, nothing is a recording of an animal"""
import os, sys, json, base64, subprocess, tempfile, numpy as np
R = 44100; VERSION = 1  # one more after each change of voice(): then his lines are recorded again
def spec(x, f):  # a filter drawn by hand: f gets the frequencies and answers how strong each one is
    n = len(x) + 4096; return np.fft.irfft(np.fft.rfft(x, n) * f(np.fft.rfftfreq(n, 1 / R)), n)[:len(x)].astype(np.float32)
bell = lambda f, c, db, w: 10 ** (db / 20 * np.exp(-(np.log2(np.maximum(f, 1) / c) / w) ** 2))
low = lambda f, c, n=4: 1 / np.sqrt(1 + (f / c) ** (2 * n))
high = lambda f, c, n=4: 1 / np.sqrt(1 + (c / np.maximum(f, .1)) ** (2 * n))
rms = lambda x: float(np.sqrt((x ** 2).mean()) + 1e-9)
BANDS = (0, 80, 200, 600, 1500, 4000, 12000); MID = (55, 130, 350, 950, 2500, 6500)
def balance(y, want):  # how much of the strength lies in each of the six bands. A laptop plays nothing below 200: most of it has to be above
    P = np.abs(np.fft.rfft(y)) ** 2; f = np.fft.rfftfreq(len(y), 1 / R); have = np.array([P[(f >= a) & (f < b)].sum() for a, b in zip(BANDS, BANDS[1:])]); db = 10 * np.log10(np.array(want) / sum(want) * have.sum() / (have + 1e-12)); return spec(y, lambda q: 10 ** (np.interp(np.log(np.maximum(q, 1)), np.log(MID), np.clip(db, -24, 24)) / 20))
def follow(x, ms=18):  # how loud it is, at each moment
    n = int(R * ms / 1000); return np.sqrt(np.maximum(0, np.convolve(x ** 2, np.hanning(n) / np.hanning(n).sum(), 'same')))
def rough(n, f, rnd, wild=.25):  # the beating of a big loose throat: never twice the same
    k = np.interp(np.arange(n), np.arange(0, n + 1200, 1200), rnd.normal(0, 1, len(np.arange(0, n + 1200, 1200)))); p = np.cumsum(f * (1 + wild * k) / R); s = p % 1; return np.where(s < .18, s / .18, 1 - (s - .18) / .82) ** 1.4
def shift(x, semi, keep=True):
    with tempfile.TemporaryDirectory() as d:
        x.astype(np.float32).tofile(d + '/a'); b = ['-f', 'f32le', '-ar', str(R), '-ac', '1']; subprocess.run(['ffmpeg', '-v', 'error', *b, '-i', d + '/a', '-af', f'rubberband=pitch={2 ** (semi / 12)}:formant={"preserved" if keep else "shifted"}', *b, d + '/b'], check=True); y = np.fromfile(d + '/b', np.float32); return np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)]
def room(x, t, wet, rnd):
    n = int(R * t); ir = rnd.normal(0, 1, n) * np.exp(-np.arange(n) / R * 6.9 / t); ir = spec(ir.astype(np.float32), lambda f: low(f, 2600, 2) * high(f, 90, 2)); ir /= np.sqrt((ir ** 2).sum()); m = len(x) + n; return (np.pad(x, (0, n)) + wet * np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)).astype(np.float32)
def voice(x, big):
    rnd = np.random.default_rng(len(x)); x = np.pad(x.astype(np.float32), (int(R * .03), int(R * .25))); x = x / (rms(x) + 1e-9) * .12; e = follow(x)
    x = shift(x, -3.0 if big else 0, False); sub = shift(x, -12, True); sub = spec(sub, lambda f: low(f, 700 if big else 900)); g = rough(len(x), 27 if big else 38, rnd)
    body = x * (1 - (.50 if big else .42) * g) + (.85 if big else .50) * sub * (1 - .35 * g)  # his own voice, and a second one, an octave lower, below it
    hot = np.tanh(body * (9 if big else 7)) * .12; hot = spec(hot, lambda f: low(f, 3600 if big else 4600) * high(f, 160)); y = body + (.55 if big else .50) * hot
    air = spec(rnd.normal(0, 1, len(x)).astype(np.float32), lambda f: bell(f, 1500 if big else 2300, 0, .9) * (f > 200)); y += air * e * (1 - .6 * g) * (.22 if big else .18)
    y = spec(y, (lambda f: high(f, 38) * bell(f, 85, 5, .8) * bell(f, 420, -2, .6) * bell(f, 2600, 4, .7) * low(f, 8500)) if big else (lambda f: high(f, 60) * bell(f, 120, 3, .7) * bell(f, 2900, 3, .7) * low(f, 9500)))
    y = balance(y, (6, 26, 38, 20, 8, 2) if big else (2, 22, 42, 22, 10, 2)); y = np.tanh(y / np.abs(y).max() * 1.8)  # near and dense, like something with a big chest
    if big: y = room(y, .55, .16, rnd)
    return y / np.abs(y).max() * .8
def curve(n, pts): t = np.arange(n) / R; return np.interp(t, [p[0] for p in pts], [p[1] for p in pts]).astype(np.float32)
def throat(src, forms, n=2048):  # a mouth that opens and closes: forms(t) answers the tones it lets through (place, width, strength)
    h = n // 4; w = np.hanning(n); f = np.fft.rfftfreq(n, 1 / R); y = np.zeros(len(src) + n, np.float32); x = np.pad(src, (0, n))
    for s in range(0, len(src), h):
        g = np.zeros(len(f)) + .02
        for c, b, a in forms(s / R): g += a / np.sqrt(1 + ((f - c) / b) ** 2)
        y[s:s + n] += np.fft.irfft(np.fft.rfft(x[s:s + n] * w) * g, n) * w * .667
    return y[:len(src)]
def cords(n, f0, rnd, wild, half):  # the vocal cords of a big animal: every second beat is weaker, no two beats are alike
    k = np.interp(np.arange(n), np.arange(0, n + 700, 700), rnd.normal(0, 1, len(np.arange(0, n + 700, 700)))); p = np.cumsum(f0 * (1 + wild * k) / R); i = p.astype(int); s = p - i; a = 1 + rnd.normal(0, .22, i.max() + 2); a[1::2] *= 1 - half; return ((s < .62) * np.sin(np.pi * np.minimum(s / .62, 1)) ** 2 * np.where(s < .45, 1, 2.6) * a[i] - .3).astype(np.float32)
def flames(n, env, rnd):  # fire under pressure: a deep blast that flutters, a hiss, and crackles
    nz = lambda: rnd.normal(0, 1, n).astype(np.float32); fl = 1 + .45 * np.interp(np.arange(n), np.arange(0, n + 1500, 1500), rnd.normal(0, 1, len(np.arange(0, n + 1500, 1500)))); deep = spec(nz(), lambda f: bell(f, 95, 0, .9) * high(f, 35)); mid = spec(nz(), lambda f: bell(f, 520, 0, 1.1)); hiss = spec(nz(), lambda f: bell(f, 3800, 0, .8)); u = lambda q: q / rms(q)
    cr = np.zeros(n, np.float32); at = np.where(rnd.random(n) < 34 / R)[0]; cr[at] = rnd.random(len(at)) ** 3 * rnd.choice([-1, 1], len(at)); cr = spec(cr, lambda f: bell(f, 2600, 0, 1.0) * 30); return (env * fl * (1.0 * u(deep) + .55 * u(mid)) + env ** 1.5 * .16 * u(hiss) + env * 2.2 * cr).astype(np.float32)
def roar(T, f0, size, rnd, wild=.05, half=.45, open_=((0, .1), (.2, 1), (.7, 1), (1, .2)), loud=((0, 0), (.12, 1), (.65, .9), (1, 0)), breath=.5, drive=7):
    n = int(R * T); c = lambda P: curve(n, [(a * T, b) for a, b in P]); F = c(f0); e = c(loud); src = sum(cords(n, F * d, rnd, wild, half) * a for d, a in ((1, 1), (1.012, .7), (.497, .8), (1.49, .28)))
    wind = rnd.normal(0, 1, n).astype(np.float32) * (.35 + .65 * rough(n, float(F.mean()) / 2, rnd, .2)); src = src / rms(src) + breath * wind; O = c(open_); src *= 1 - .45 * rough(n, 31, rnd, .3)
    y = throat(src * e, lambda t: (lambda o: [((260 + 430 * o) * size, 90 * size + 30, 1.0), ((680 + 520 * o) * size, 130, .55 + .35 * o), (2100 * size, 260, .16 + .22 * o), (3100 * size, 380, .07 + .16 * o)])(float(np.interp(t / T, [p[0] for p in open_], [p[1] for p in open_]))))
    y = y / rms(y) * .16; y = np.tanh(y * drive) / drive * 1.2 + .30 * np.tanh(spec(y, lambda f: low(f, 1800)) * drive * 2.2) * .16 * e; chest = np.sin(2 * np.pi * np.cumsum(F * .5) / R) * e * .07 * (1 - .4 * rough(n, 24, rnd)); return (y + chest).astype(np.float32)
def finish(y, wet, t, rnd, peak=.92, want=(9, 20, 34, 25, 10, 2)): y = balance(np.tanh(y / rms(y) * .9), want); y = spec(y, lambda f: high(f, 34) * low(f, 11000)); y = room(y, t, wet, rnd); y = np.tanh(y / np.abs(y).max() * 2.0); n = len(y); y[-4000:] *= np.linspace(1, 0, 4000); return y / np.abs(y).max() * peak
def add(a, b, at=0): i = int(at * R); y = np.zeros(max(len(a), i + len(b)), np.float32); y[:len(a)] += a; y[i:i + len(b)] += b; return y
def shout(tts, words, semi, sid): x = tts(words, sid); x = x / np.abs(x).max(); x = shift(x, semi, False); return np.tanh(x * 5) * .3
def sounds():
    S = {}; r = np.random.default_rng
    for i in range(2):  # a very big one: it starts in the chest, opens, and rolls out over the roofs
        k = r(11 + i); y = roar(3.1, [((0, 58), (.16, 176), (.45, 192 - 12 * i), (.8, 112), (1, 60)), ((0, 50), (.10, 158), (.3, 132), (.5, 206), (1, 58))][i], .62, k, breath=.7, loud=((0, 0), (.07, .5), (.17, 1), (.6, .95), (1, 0)) if i == 0 else ((0, 0), (.09, .9), (.28, .7), (.42, 1), (.7, .8), (1, 0)), drive=9); S[f'roar{i}'] = finish(y, .30, 1.5, k)
    for i in range(2):  # fire: the roar, and behind it the flames
        k = r(31 + i); y = roar(1.75, ((0, 74), (.12, 214 + 18 * i), (.5, 178), (1, 82)), .66, k, breath=1.0, loud=((0, 0), (.05, 1), (.6, .85), (1, 0)), drive=10); n = int(R * 2.0); e = curve(n, [(0, 0), (.10, .25), (.22, 1), (1.15, .85), (2.0, 0)]); f = flames(n, e, k); y = add(y * 1.0, f / rms(f) * .085, .04); S[f'fire{i}'] = finish(y, .16, .9, k)
    for i in range(2):  # a small one with a throat like a grown one: short, hoarse, very sure of himself
        k = r(51 + i); y = roar([.85, .62][i], ((0, 120), (.2, 262), (.6, 214), (1, 110)), .98, k, wild=.07, breath=.8, loud=((0, 0), (.10, 1), (.6, .8), (1, 0)), drive=8); S[f'small{i}'] = finish(y, .10, .5, k, .8)
    k = r(71); y = roar(1.5, ((0, 40), (.5, 47), (1, 38)), .55, k, wild=.10, half=.6, open_=((0, .05), (.5, .15), (1, 0)), loud=((0, 0), (.2, .8), (.7, .8), (1, 0)), breath=.3, drive=5); S['growl'] = finish(y, .12, .6, k, .7, (18, 34, 32, 12, 3, 1))  # with a closed mouth
    k = r(81); y = roar(.75, ((0, 78), (.5, 92), (1, 70)), .9, k, wild=.10, half=.6, open_=((0, .05), (.5, .2), (1, 0)), loud=((0, 0), (.2, .8), (.6, .8), (1, 0)), breath=.35, drive=5); S['grr'] = finish(y, .06, .4, k, .6, (4, 30, 42, 18, 5, 1))
    return S
def main():
    data = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'limoges', 'data', 'dragon.json'); out = {}
    with tempfile.TemporaryDirectory() as d:
        for k, y in sounds().items():
            y.astype(np.float32).tofile(d + '/a'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', d + '/a', '-b:a', '96k', d + '/b.mp3'], check=True); out[k] = base64.b64encode(open(d + '/b.mp3', 'rb').read()).decode(); print(k, round(len(y) / R, 2), 's', len(out[k]) // 1024, 'KB')
            if len(sys.argv) > 1: y.astype(np.float32).tofile(f'{sys.argv[1]}/{k}.f32')
    json.dump(out, open(data, 'w'), separators=(',', ':'))
if __name__ == '__main__': main()
