#!/usr/bin/env python3
"""The music studio. Every sound is computed here: no samples, no melody of a real song. Words and tunes are our own.
   python3 music.py OUT_FOLDER MODEL_FOLDER [tokyo newyork sewer laamb crowd ...]
   OUT_FOLDER gets the finished mixes as wav, to listen to and to measure (measure.py). The game gets limoges/data/music-<name>.json: each layer as mp3 text, and where the loop begins and ends.
   A layer is longer than its loop: the loop points lie two bars after its beginning, where every echo of the end is already there. So a decoder may add its few silent samples in front: one never hears where it jumps back"""
import os, sys, json, base64, subprocess, tempfile, zlib, numpy as np
import rap
R = 44100; TAU = 2 * np.pi; HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(HERE, '..', '..', 'limoges', 'data')
# ---- tools
def fast(n):  # the next length that a Fourier transform likes
    b = 2 ** int(np.ceil(np.log2(n))); return min(q for q in (b, b * 3 // 4, b * 5 // 8, b * 9 // 16, b * 15 // 16, b * 27 // 32) if q >= n)
def spec(x, f):  # a filter drawn by hand
    n = fast(x.shape[-1] + 4096); return np.fft.irfft(np.fft.rfft(x, n) * f(np.fft.rfftfreq(n, 1 / R)), n)[..., :x.shape[-1]]
low = lambda c, n=2: lambda f: 1 / np.sqrt(1 + (f / c) ** (2 * n))
high = lambda c, n=2: lambda f: 1 / np.sqrt(1 + (c / np.maximum(f, .1)) ** (2 * n))
bell = lambda c, db, w: lambda f: 10 ** (db / 20 * np.exp(-(np.log2(np.maximum(f, 1) / c) / w) ** 2))
both = lambda *F: lambda f: np.prod([g(f) for g in F], 0)
band = lambda c, w=.5: lambda f: np.exp(-(np.log2(np.maximum(f, 1) / c) / w) ** 2)
db = lambda x: 10 ** (x / 20); hz = lambda m: 440 * 2 ** ((m - 69) / 12); T = lambda d: np.arange(int(d * R)) / R
def drive(x, k, bias=0): return (np.tanh(x * k + bias) - np.tanh(bias)) / np.tanh(k)
def sine(f, d, ph=0): return np.sin(TAU * np.cumsum(np.broadcast_to(f, int(d * R))) / R + ph)
def ends(x, a=.002, b=.01): n, m = max(1, int(a * R)), max(1, int(b * R)); x = x.copy(); x[..., :n] *= np.linspace(0, 1, n); x[..., -m:] *= np.linspace(1, 0, m); return x
def norm(x, p=1.0): return x / (np.abs(x).max() + 1e-9) * p
def modes(f, d, L, rnd=None):  # a skin, a bell, a pipe: (how high, how strong, how long)
    t = T(d); return sum(a * np.sin(TAU * f * k * t + (rnd.random() * 6 if rnd else 0)) * np.exp(-t / q) for k, a, q in L)
def crush(x, rate, bits):  # an old sampler: fewer points, coarser steps
    n = np.arange(len(x)); h = (n * rate // R * R / rate).astype(int); y = x[np.minimum(h, len(x) - 1)]; s = 2 ** (bits - 1); return np.round(y * s) / s
def speed(x, pos): return np.interp(pos, np.arange(len(x)), x, 0, 0)  # play it like a record: pos says where the needle is
def ir(t, rnd, lp=6000, hp=180, pre=.012, early=6, bright=.5):  # a room, both ears: the first few walls, then a cloud that gets darker
    n = int(R * t * 1.2); q = np.arange(n) / R; out = []
    for ear in range(2):
        z = rnd.normal(0, 1, n); a = spec(z, low(lp, 1)) * np.exp(-q * 6.9 / t); b = spec(z, both(low(lp * .3, 1))) * np.exp(-q * 6.9 / t * .8); y = bright * a + (1 - bright) * b; y *= np.minimum(1, q / .02)
        for _ in range(early): i = int(R * (.004 + .045 * rnd.random())); y[i] += rnd.choice([-1, 1]) * (2.4 + 2 * rnd.random()) * np.exp(-i / R * 18)
        y = spec(y, high(hp)); out.append(np.pad(y, (int(R * pre), 0)))
    out = np.array(out); return out / np.sqrt((out ** 2).sum(1)).mean()
def conv(x, h): n = fast(x.shape[-1] + h.shape[-1]); return np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(h, n), n)[..., :x.shape[-1]]
def wide(x, ms=11, k=.5):  # one sound, two ears: the same on both sides, plus a late copy that is up on one side and down on the other. In mono it is unchanged
    s = np.pad(x, (int(ms * R / 1000), 0))[:len(x)] * k; s = spec(s, high(300, 1)); return np.array([x + s, x - s])
def follow(x, a, b, step=32):  # how loud it is, quick up (a seconds), slow down (b)
    p = np.abs(x).max(0) if x.ndim > 1 else np.abs(x); n = -(-len(p) // step); p = np.pad(p, (0, n * step - len(p))).reshape(n, step).max(1); ka, kb = np.exp(-step / R / a), np.exp(-step / R / b); e = 0; o = np.zeros(n)
    for i, v in enumerate(p.tolist()): e = v + (e - v) * (ka if v > e else kb); o[i] = e
    return o
def comp(x, thr, ratio, a=.012, b=.14, make=0, key=None):  # it holds loud moments down. thr in dB
    s = 32; e = follow(x if key is None else key, a, b, s); g = np.minimum(0, (thr - 20 * np.log10(e + 1e-6)) * (1 - 1 / ratio)); g = db(np.interp(np.arange(x.shape[-1]), np.arange(len(g)) * s, g) + make); return x * g
def limit(x, top=.89, ms=4):  # nothing above top: it sees every peak a little earlier and bends round it. Four times as many points, for the peaks between the points
    n = int(ms * R / 1000) | 1; p = np.abs(x).max(0); up = np.abs(np.stack([spec(np.pad(c, (0, 8)), lambda f, q=q: np.exp(1j * TAU * f * q / 4 / R))[:len(p)] for c in x for q in (1, 2, 3)])).max(0); p = np.maximum(p, up); g = np.minimum(1, top / np.maximum(p, 1e-9)); m = 2 * n; h = np.pad(g, m, 'edge')
    w = h.copy(); q = 1
    while q < n: s = min(q, n - q); w[:-s] = np.minimum(w[:-s], w[s:]); q += s
    c = np.hanning(n + 2)[1:-1]; c /= c.sum(); u = fast(len(w) + n); w = np.fft.irfft(np.fft.rfft(w, u) * np.fft.rfft(c, u), u); return x * np.minimum(1, w[m:m + len(g)])
BANDS = [30, 60, 120, 250, 500, 1000, 2000, 4000, 8000, 16000]
def tone(x):  # strength in each octave, in dB below the whole
    u = fast(x.shape[-1]); P = (np.abs(np.fft.rfft(x, u)) ** 2).sum(0); f = np.fft.rfftfreq(u, 1 / R); q = np.array([P[(f >= a) & (f < b)].sum() for a, b in zip(BANDS, BANDS[1:])]); return 10 * np.log10(q / q.sum() + 1e-9)
def loud(x):  # LUFS, as television measures it
    k = lambda f: np.sqrt(1 + 1.58 * (f ** 2 / (f ** 2 + 1500 ** 2)) ** 2) * (f ** 2 / (f ** 2 + 38 ** 2)); y = spec(x, k); n = int(.4 * R); s = n // 4; c = np.cumsum(np.pad((y ** 2).sum(0), (1, 0))); i = np.arange(0, y.shape[-1] - n, s); z = (c[i + n] - c[i]) / n; l = -.691 + 10 * np.log10(z + 1e-12); g = l > -70; g &= l > -.691 + 10 * np.log10(z[g].mean()) - 10; return -.691 + 10 * np.log10(z[g].mean())
def master(x, want, lufs=-14, squeeze=2.2, warm=1.25, most=9):
    """Balance, bus compressor, a little warmth, limiter. The balance is measured at the very end and corrected at the very beginning, three times, never more than most dB in an octave"""
    x = spec(x - x.mean(-1, keepdims=True), high(32, 2)); c = np.log(np.sqrt(np.array(BANDS[1:]) * np.array(BANDS[:-1]))); d = np.zeros(len(c))
    for turn in range(4):
        y = x if want is None else spec(x, lambda f: db(np.interp(np.log(np.maximum(f, 1)), c, d))); y = y * db(-16 - loud(y)); y = comp(y, -13, squeeze, .02, .16); side = spec((y[0] - y[1]) / 2, high(140, 2)); mid = (y[0] + y[1]) / 2; y = np.array([mid + side, mid - side])
        if want is None or turn == 3: break
        d = np.clip(d + .9 * (np.array(want) - tone(drive(y, warm))), -most, most)
    for _ in range(3): y = y * db(lufs - loud(limit(drive(y, warm))))
    return limit(drive(y, warm))
# ---- a song: buses, bars, sixteenths
class Song:
    def __init__(s, bpm, intro, bars, swing=0, seed=1): s.b = 240 / bpm; s.st = s.b / 16; s.I, s.N, s.sw = intro, bars, swing; s.rnd = np.random.default_rng(seed); s.bus = {}; s.len = int((s.b * (intro + bars) + 6) * R); s.hits = {}; s.notes = []
    def at(s, bar, step): k = step % 2; return (bar + s.I) * s.b + (step - k + np.interp(k, [0, 1, 2], [0, 1 + s.sw, 2])) * s.st  # swing: every second sixteenth comes late
    def put(s, bus, x, bar, step=0, g=1.0, pan=0.0, late=0.0, log=None):
        """bar 0 is the first one of the loop, bars below 0 are the intro. What begins a little before bar 0 also belongs to the end of the loop"""
        t = s.at(bar, step) + late; x = np.atleast_2d(x); p = (pan + 1) * np.pi / 4; x = np.vstack([x * np.cos(p) * 1.414, x * np.sin(p) * 1.414]) if len(x) == 1 else x
        for q in (t, t + s.N * s.b) if bar == 0 and step < 0 else (t,):
            i = int(round(q * R)); B = s.bus.setdefault(bus, np.zeros((2, s.len))); y = x
            if i < 0: y = y[:, -i:]; i = 0
            n = min(y.shape[1], s.len - i); B[:, i:i + n] += y[:, :n] * g
        if log: s.hits.setdefault(log, []).append(t)
    def close(s, x):  # the loop, once more its first two bars, and a little more: with the echo of the end in them
        a, n = int(round(s.I * s.b * R)), int(round(s.N * s.b * R)); m = int((2 * s.b + .15) * R); y = x[:, :a + n + m].copy() if x.shape[1] >= a + n + m else np.pad(x, ((0, 0), (0, a + n + m - x.shape[1]))); y[:, a + n:] += x[:, a:a + m]; return y
    def duck(s, x, log, depth, rel):  # each kick pushes the others down for a moment
        n = x.shape[1]; g = np.ones(n); t = T(rel * 3); e = 1 - depth * np.exp(-t / rel) * np.minimum(1, t / .004)
        for h in s.hits.get(log, []):
            for q in (h, h + s.N * s.b) if h >= s.I * s.b else (h,):
                i = int(q * R); m = min(len(e), n - i)
                if m > 0: g[i:i + m] = np.minimum(g[i:i + m], e[:m])
        return x * g
    def hole(s, names, bar, a, b):  # silence from sixteenth a to b: so that one hears the joke
        i, j = int(s.at(bar, a) * R), int(s.at(bar, b) * R) - 200; g = np.ones(s.len); g[i:j] = 0; g[i - 300:i] = np.linspace(1, 0, 300); g[j - 60:j] = np.linspace(0, 1, 60)
        for n in names: s.bus[n] = s.bus[n] * g
    def loop(s): return [round((s.I + 2) * s.b, 6), round((s.I + 2 + s.N) * s.b, 6)]
# ---- drums
def kick(rnd, f=50, d=.34, punch=1.0, k=2.2, click=.35):
    t = T(d * 1.6); x = sine(f + 130 * punch * np.exp(-t / .022) + 500 * punch * np.exp(-t / .004), d * 1.6) * np.exp(-t / d * 2.6); x = drive(x, k, .12); n = spec(rnd.normal(0, 1, len(t)), band(2900, .9)) * np.exp(-t / .005); b = spec(rnd.normal(0, 1, len(t)), band(320, .6)) * np.exp(-t / .03); return ends(norm(x + click * norm(n) + .25 * norm(b)), .0004, .03)
def sub(m, d, m0=None, k=3.2, slide=.06):  # the long bass of a drum machine, driven, so that small loudspeakers play its overtones
    t = T(d + .06); f = np.full(len(t), hz(m)); f = f if m0 is None else hz(m) * (hz(m0) / hz(m)) ** np.exp(-t / slide); f = f * (1 + .9 * np.exp(-t / .012)); x = sine(f, len(t) / R + 1e-6)[:len(t)]; e = np.exp(-t / 1.1) * np.minimum(1, t / .003) * np.clip((d + .05 - t) / .05, 0, 1); y = drive(x * e, k, .35); y -= y.mean(); y = spec(y, both(low(2600, 1), bell(230, 4, .9), bell(900, 5, .8), high(28))); return norm(.45 * x * e + y)
def snare(rnd, f=190, d=.16, body=.8, noise=1.0, hp=1100, crack=.5):
    t = T(d * 3); b = (sine(f * (1 + .5 * np.exp(-t / .008)), d * 3)[:len(t)] * np.exp(-t / .055) + .55 * np.sin(TAU * f * 1.78 * t) * np.exp(-t / .035)); n = spec(rnd.normal(0, 1, len(t)), both(high(hp), low(11000, 1), bell(4200, 4, .8))) * (.75 * np.exp(-t / d * 2.2) + .25 * np.exp(-t / d * 5)); c = spec(rnd.normal(0, 1, len(t)), band(2300, .5)) * np.exp(-t / .006); return ends(norm(drive(body * b + noise * n / np.abs(n).max() + crack * norm(c), 1.6)), .0003, .02)
def clap(rnd, d=.18):
    t = T(d * 3); n = spec(rnd.normal(0, 1, len(t)), both(band(1500, .8), high(600))); e = sum(np.where(t >= o, np.exp(-(t - o) / .007), 0) for o in (0, .010, .021)) + np.where(t >= .030, np.exp(-(t - .030) / d * 2.4), 0); return ends(norm(n * e), .0003, .02)
def hat(rnd, d=.035, tune=1.0):
    t = T(max(.05, d * 5)); m = sum(np.sign(np.sin(TAU * f * tune * 1.55 * t + rnd.random() * 6)) for f in (205.3, 304.4, 369.6, 522.7, 540, 800)); x = spec(m + rnd.normal(0, 2.2, len(t)), both(high(7200, 3), low(15000, 2))); return ends(norm(x * np.exp(-t / d)), .0003, .01)
def shaker(rnd, d=.06): t = T(d * 3); return ends(norm(spec(rnd.normal(0, 1, len(t)), band(6500, .6)) * np.minimum(1, t / .018) * np.exp(-np.maximum(0, t - .018) / d * 2)), .001, .01)
def crash(rnd, d=2.2): t = T(d * 1.6); m = sum(np.sin(TAU * f * t + rnd.random() * 6) for f in rnd.uniform(2400, 9800, 46)) / 7; x = spec(m + rnd.normal(0, 1, len(t)), both(high(2800), low(13000))); return ends(norm(x * (np.exp(-t / d * 3.2) + .5 * np.exp(-t / .05))), .0005, .1)
def rim(rnd): t = T(.09); return ends(norm(np.sin(TAU * 1710 * t) * np.exp(-t / .009) + .7 * np.sin(TAU * 485 * t) * np.exp(-t / .014) + .3 * rnd.normal(0, 1, len(t)) * np.exp(-t / .003)), .0002)
def skin(rnd, f, d, hard=.5, bend=.25, stick=2600, tail=1.0):  # a big drum with a skin on it. The high tones of a skin die first
    t = T(d * 2.2); q = [(1, 1, 1), (1.59, .62, .62), (2.14, .42, .42), (2.30, .34, .36), (2.65, .26, .28), (2.92, .22, .22), (3.5, .16, .16), (4.06, .1, .12)]; fr = 1 + bend * np.exp(-t / .03); ph = TAU * np.cumsum(fr) / R * f; x = sum(a * (hard * .9 + .35 if k > 1 else 1) * np.sin(ph * k * rnd.uniform(.992, 1.008) + rnd.random() * .6) * np.exp(-t / (d * .42 * w * tail)) for k, a, w in q); n = spec(rnd.normal(0, 1, len(t)), band(stick, .8)) * np.exp(-t / .006); r = spec(rnd.normal(0, 1, len(t)), band(f * 4, .9)) * np.exp(-t / .045); return ends(norm(drive(x, 1.5) + hard * .55 * norm(n) + .16 * norm(r)), .0004, .05)
# ---- strings
def pluck(rnd, f, d, bright=.6, ring=.995, pick=.13, bend=None, vib=0):  # a plucked string (Karplus and Strong): a burst of noise runs round and gets rounder with every turn
    s = .5 - .32 * bright; P = max(8, int(round(R / f - s))); f1 = R / (P + s); e = rnd.uniform(-1, 1, P); e -= e.mean(); w = np.fft.rfft(e); q = np.fft.rfftfreq(P, 1 / R); e = np.fft.irfft(w / np.sqrt(1 + (q / (900 + 9000 * bright)) ** 2), P); k = int(P * pick); e = e - np.roll(e, k); g = ring ** (220 / f) if f > 220 else ring; N = int((d + .1) * R * 1.25); L = [e]; prev = 0.0
    for _ in range(N // P + 1): y = L[-1]; z = g * ((1 - s) * y + s * np.concatenate([[prev], y[:-1]])); prev = y[-1]; L.append(z)
    x = np.concatenate(L); t = T(d); r = np.full(len(t), f / f1)
    if bend: r = r * 2 ** (np.interp(t, [b[0] for b in bend], [b[1] for b in bend]) / 12)
    if vib: r = r * 2 ** (vib / 12 * np.sin(TAU * 5.4 * t) * np.clip((t - .18) / .25, 0, 1))
    return speed(x, np.cumsum(r)) * np.minimum(1, t / .0006) * np.clip((d - t) / .05, 0, 1)
def koto(rnd, m, d=1.4, v=1.0, bend=None, vib=0):
    x = norm(pluck(rnd, hz(m), d, .45 + .4 * v, .9965, .11, bend, vib)); t = T(d); n = spec(rnd.normal(0, 1, len(t)), band(3400, .5)) * np.exp(-t / .004); x = spec(x + .22 * v * norm(n), both(high(130), bell(240, 3, .5), bell(620, 2.5, .5), bell(2600, 4, .7), low(9500, 1))); return norm(drive(norm(x), 1.3)) * v
def shami(rnd, m, d=.5, v=1.0, bend=None):  # shorter, with a skin under it and a string that buzzes on the wood
    x = norm(pluck(rnd, hz(m), d, .75, .985, .07, bend)); t = T(d); b = np.sin(TAU * 310 * t) * np.exp(-t / .025) + .8 * spec(rnd.normal(0, 1, len(t)), band(1500, .7)) * np.exp(-t / .008); z = np.maximum(0, x) ** 2; x = x + .5 * (z - z.mean()) + .30 * norm(b); return norm(spec(drive(norm(x), 2.4), both(high(190), bell(1100, 5, .6), bell(3000, 3, .6), low(8000, 1)))) * v
def upright(rnd, m, d=.5, v=1.0, m0=None):  # a tall wooden bass, played with a finger, through an old tape
    x = norm(pluck(rnd, hz(m), d, .22, .994, .22, [(0, (m0 or m) - m), (.07, 0)] if m0 else [(0, .25), (.04, 0)])); t = T(d); f = hz(m); y = .55 * np.sin(TAU * f * t) * np.exp(-t / .5) + .25 * np.sin(TAU * f * 2 * t) * np.exp(-t / .3); n = spec(rnd.normal(0, 1, len(t)), band(700, .6)) * np.exp(-t / .012); z = drive(norm(x) * .9 + y + .14 * norm(n), 2.0, .2) * np.clip((d - t) / .04, 0, 1); return norm(spec(z - z.mean(), both(high(36), bell(170, 4, .7), bell(750, 5, .8), low(3200, 1)))) * v
# ---- the rest of the band
def bellhit(m, d=.5, v=1.0): t = T(d); f = hz(m); x = np.sign(np.sin(TAU * f * t)) * .6 + np.sign(np.sin(TAU * f * 1.482 * t)) * .5; e = .55 * np.exp(-t / .018) + .45 * np.exp(-t / d * 3.6); return norm(ends(drive(spec(x, both(band(f * 2.4, 1.1), high(400))) * e, 2.2))) * v  # the cowbell of a drum machine, as a melody
def saws(ms, d, cut=1800, rnd=None, det=.09, a=.4, q=0):  # many slightly wrong saws: a cloud
    t = T(d); out = np.zeros((2, len(t)))
    for m in ms:
        for i, c in enumerate(np.linspace(-1, 1, 5)):
            f = hz(m + c * det); K = np.arange(1, int(min(60, 7000 / f)) + 1); x = np.zeros(len(t)); ph = rnd.random() * TAU
            for k in K: x += np.sin(k * (TAU * f * t + ph)) / k / np.sqrt(1 + (k * f / cut) ** 4)
            out[0] += x * (1 - .7 * c); out[1] += x * (1 + .7 * c)
    e = np.minimum(1, t / a) * np.clip((d - t) / .3, 0, 1); return norm(out * e)
def brass(rnd, ms, d, v=1.0, fall=0, low_=0, cut=2600):  # a few horns together: it takes them a moment to become bright
    t = T(d); o = np.zeros((2, len(t)))
    for j, m in enumerate(ms):
        for r in range(2):
            f = hz(m + rnd.normal(0, .05)) * (1 - .035 * np.exp(-t / .02)) * 2 ** (-fall * np.clip((t - d * .45) / (d * .5), 0, 1) ** 2 / 12) * (1 + .004 * np.sin(TAU * 5.3 * t + r) * np.clip(t / .3 - .6, 0, 1)); ph = TAU * np.cumsum(f) / R + rnd.random() * 6; e = np.clip((t - rnd.random() * .012) / .035, 0, 1) * np.clip((d - t) / .06, 0, 1); b = (.35 + .65 * np.exp(-t / .16)) * e; x = np.zeros(len(t)); F = hz(m)
            for k in range(1, int(min(28, 9000 / F)) + 1): x += np.sin(k * ph) / k ** .75 * e / np.sqrt(1 + (k * F / (300 + cut * v * b)) ** 4)
            p = (j / max(1, len(ms) - 1) - .5) * .8 + (r - .5) * .3; o[0] += x * (1 - p); o[1] += x * (1 + p)
    o += .02 * spec(rnd.normal(0, 1, o.shape), band(2500, .8)) * e * np.abs(o).max(); return norm(np.array([spec(drive(norm(c), 1.6), both(high(low_ or 160), bell(1300, 3, .7))) for c in o])) * v
def piano(rnd, ms, d, v=1.0):  # an old piano, two strings for each key, a hammer
    t = T(d); x = np.zeros((2, len(t)))
    for m in ms:
        f = hz(m); B = 4e-4
        for k in range(1, int(min(16, 9000 / f)) + 1): fk = f * k * np.sqrt(1 + B * k * k); a = 1 / k ** 1.25 * np.exp(-k * f / 5200) * abs(np.sin(np.pi * k / 7.3)) ; q = 1.5 / (1 + k * .45) * (260 / f) ** .4; p = (m - 64) / 40; y = a * (np.sin(TAU * fk * t + rnd.random() * 6) + .8 * np.sin(TAU * fk * 1.0009 * t + rnd.random() * 6)) * (.7 * np.exp(-t / q * 3) + .3 * np.exp(-t / q)); x[0] += y * (1 - p); x[1] += y * (1 + p)
    h = spec(rnd.normal(0, 1, len(t)), band(900, .9)) * np.exp(-t / .008); x += .10 * np.abs(x).max() * norm(h); return norm(x * np.clip((d - t) / .06, 0, 1) * np.minimum(1, t / .001)) * v
def riser(rnd, d, f0=400, f1=7000):  # wind that comes nearer
    n = int(d * R); z = rnd.normal(0, 1, n + 4096); o = np.zeros((2, n + 4096)); w = np.hanning(4096)
    for i in range(0, n, 1024): k = i / n; f = f0 * (f1 / f0) ** k; X = np.fft.rfft(z[i:i + 4096] * w); q = np.fft.rfftfreq(4096, 1 / R); y = np.fft.irfft(X * band(f, .55)(q)) * w * k ** 1.8; o[0, i:i + 4096] += y; o[1, i:i + 4096] += np.roll(y, 300)
    return norm(o[:, :n])
def rain(rnd, d): n = int(d * R); z = np.array([spec(rnd.normal(0, 1, n), both(high(1800, 1), low(9000, 1))) for _ in range(2)]) * .10; k = rnd.integers(0, n, int(d * 90)); s = rnd.integers(0, 2, len(k)); z2 = np.zeros((2, n)); z2[s, k] = rnd.random(len(k)) ** 4; return z / 3 + spec(z2, band(4200, .7)) * 6
def drop(rnd, f=900, d=.09, up=1.7): t = T(d * 3); return ends(norm(np.sin(TAU * np.cumsum(f * (1 + (up - 1) * np.minimum(1, t / d) ** 1.5)) / R) * np.exp(-t / d * 1.7)), .001, .01)  # a drop that falls into water: a bubble rings, higher and higher
def crackle(rnd, d):  # an old record
    n = int(d * R); z = np.zeros((2, n)); k = np.where(rnd.random(n) < 11 / R)[0]; a = rnd.random(len(k)) ** 5 * rnd.choice([-1, 1], len(k)); z[:, k] = a * rnd.uniform(.4, 1, (2, len(k))); z = spec(z, both(high(900, 1), low(7000, 1))); h = spec(rnd.normal(0, 1, (2, n)), both(high(500, 1), low(6000, 1))); return z / np.abs(z).max() * .5 + h / np.abs(h).max() * .10
def scratch(x, moves):  # a hand on a record. moves: (seconds, from, to, gain), places in seconds of the sound
    P, G = [], []
    for d, a, b, g in moves: n = int(d * R); u = np.arange(n) / n; e = .5 - .5 * np.cos(np.pi * u); P.append((a + (b - a) * e) * R); G.append(np.full(n, g) * np.minimum(1, np.minimum(u, 1 - u) * n / 90))
    P, G = np.concatenate(P), np.concatenate(G); v = np.abs(np.gradient(P)); return speed(spec(x, low(9000)), P) * G * np.minimum(1, v * 3)

# ---- the rapper on the track
def words(s, mouth, lang, part, bar, bus='voice', crew='crew', semi=-1.5, form=1.0, gain=1.0, double=(), all_=False, every=1):
    """One part of the text from this bar on. double: these sixteenths and later ones of a line are also shouted by the others. all_: the others say everything"""
    TX, V, C = (rap.JA, rap.JA_VOICE, rap.JA_CREW) if lang == 'ja' else (rap.EN, rap.EN_VOICE, rap.EN_CREW)
    for i, (txt, syl, sl) in enumerate(TX[part]):
        L, W = rap.moras(syl); w = rap.weigh(L, lang); to = np.array([s.at(bar + i, q) - s.at(bar + i, 0) for q in sl]); hard = np.array([1.5 if q % 4 == 0 else 0 if q % 2 == 0 else -1 for q in sl]); end = to[-1] + .34
        for who, voice, pit, fo in (('a', V, semi, form), ('b', C, semi + .3, 1.0)):
            sp, take = rap.PICK[lang + who][part][i]; x = mouth.say(txt, voice, sp, lang, take); a = rap.align(x, L, W, w); z, t0 = rap.bend(x, a, to, end, pit, fo, .8, hard + (1.5 * (np.arange(len(L)) >= len(L) - 2)))
            if who == 'a':
                s.lates = getattr(s, 'lates', []) + rap.late(z, t0, to, rap.sharp(L, W, lang)); s.said = getattr(s, 'said', []) + [(bar + i, txt)]
                s.put(bus, norm(z, gain), bar + i, 0, 1, 0, t0); z2, t2 = rap.bend(x, a, to + .011, end + .01, pit + .16, fo * .985, .7); s.put(crew, norm(z2, gain), bar + i, 0, .22, -.75, t2 + .006)
            else:
                k = 0 if all_ else next((j for j, q in enumerate(sl) if q >= (double or (99,))[i % len(double or (1,))]), None)
                if k is None: continue
                n0 = max(0, int((to[k] - .09 - t0) * R)); z = z[n0:].copy(); z[:300] *= np.linspace(0, 1, 300); at = t0 + n0 / R
                for p, dt, g in ((-.6, .009, .5), (.65, .017, .5)): s.put(crew, norm(z, gain), bar + i, 0, g, p, at + dt)
def booth(v, s, room, slap=.0, bright=3.0):  # compressor, warmth, air, a short echo, a small room
    m = v; m = spec(m, both(high(115, 3), bell(260, -2, .6), bell(3200, bright, .7), bell(1100, 1.5, .6))); e = spec(m, both(high(5500, 3))); m = m - e + comp(e, -30, 3, .002, .05); m = comp(m, -20, 4, .004, .09, 5); m = drive(m, 1.9) * .8 + m * .25
    if slap: q = np.zeros_like(m); n = int(slap * R); q[:, n:] = m[:, :-n] * .20; q[:, 2 * n:] += m[::-1, :-2 * n] * .08; m = m + spec(q, both(high(400), low(3500)))
    return m + .16 * conv(m, room) / 3
# what a modern mix looks like, octave by octave (30, 60, 120, 250, 500, 1000, 2000, 4000, 8000), in dB below the whole. Less below 120 than in a club: this is for laptops
MODERN = [-11.5, -6.5, -7, -8, -9, -10, -12, -14, -18]; DUSTY = [-18, -8.5, -6.5, -7, -7.5, -9.5, -12.5, -16.5, -24]; DARK = [-14, -7, -6, -7, -8.5, -11, -14, -17.5, -24]
def tokyo(mouth, sing=True):
    s = Song(100, 1, 32, .06, 7); r = s.rnd; P = s.put
    K = [kick(r, 54, .26, 1.1, 2.6, .5) for _ in range(3)]; SN = [snare(r, 196, .15, .8, 1.0, 1300) for _ in range(4)]; CL = [clap(r) for _ in range(4)]; H = [hat(r, .020 + .006 * (i % 3), .97 + .02 * i) for i in range(6)]; OH = [hat(r, .16) for _ in range(2)]; TK = [skin(r, 74, 1.5, .5, .30, 1900), skin(r, 92, 1.1, .7, .28, 2300), skin(r, 66, 1.8, .4, .35, 1500)]; RM = rim(r); SH = [shaker(r) for _ in range(3)]
    def hats(b, busy, roll=None):
        for q in range(16):
            if q % 2 and not busy or (roll and q in roll): continue
            P('hats', H[r.integers(6)], b, q, (.50 if q % 4 == 0 else .42 if q % 2 == 0 else .22) * r.uniform(.85, 1.1), .22, r.normal(0, .0012))
        for q in roll or []:
            n = roll[q]
            for i in range(n): P('hats', speed(H[1], np.arange(len(H[1])) * (1 + .5 * (i / n) * (1 if q % 4 else -.4))), b, q + i * (1 if n < 5 else 2) / n, .20 + .26 * i / n, .22 - .5 * i / n)
    def bass(b, L):  # (sixteenth, note, how many sixteenths)
        for q, m, d in L: s.notes.append((s.at(b, q), m, 'bass')); P('sub', sub(m, d * s.st, getattr(s, 'last', None) if d > 1 else None), b, q, .9); s.last = m
    def drums(b, k, sn=(4, 12), ghost=(), g=1.0):
        for q in k: P('kick', K[r.integers(3)], b, q, g * (1 if q % 4 == 0 else .9), log='kick')
        for q in sn: P('snare', SN[r.integers(4)], b, q, .80 * g, .02, log='snare'); P('snare', wide(CL[r.integers(4)], 9, .4), b, q, .42 * g, 0, .004)
        for q in ghost: P('snare', SN[r.integers(4)], b, q, .16, -.1)
    def tune(b, L, bus='koto', oct_=0, g=.6, ins=koto, pan=-.18):
        for q, m, d, *o in L: s.notes.append((s.at(b, q), m + oct_, bus)); P(bus, ins(r, m + oct_, d * s.st + (.8 if ins is koto else .12), .75 + .25 * (q % 4 == 0), *(o or [None])), b, q, g * r.uniform(.9, 1.05), pan + r.uniform(-.05, .05), r.normal(0, .002))
    UP = [(0, 0), (.12, 0), (.26, 1), (2, 1)]
    PH = [[(0, 74, 3), (3, 75, 3), (6, 74, 2), (8, 70, 2), (10, 69, 2), (12, 67, 2), (14, 69, 2)], [(0, 70, 3), (3, 69, 3), (6, 67, 2), (8, 63, 3), (11, 62, 5)], [(0, 67, 2), (2, 69, 1), (3, 70, 3), (6, 74, 2), (8, 75, 3), (11, 74, 1), (12, 79, 2), (14, 75, 2)], [(0, 74, 4), (4, 70, 2), (6, 69, 6, UP), (12, 74, 1), (13, 75, 1), (14, 79, 1), (15, 81, 1)]]
    PH2 = [[(0, 74, 1), (1, 74, 1), (3, 79, 2), (5, 81, 1), (6, 79, 2), (8, 75, 2), (10, 74, 2), (12, 70, 4)], [(0, 69, 2), (2, 70, 1), (3, 74, 5, UP), (8, 75, 1), (9, 74, 1), (10, 70, 1), (11, 69, 1), (12, 67, 4)], [(0, 63, 2), (2, 67, 1), (3, 69, 3), (6, 70, 2), (8, 74, 1), (9, 75, 1), (10, 79, 1), (11, 81, 1), (12, 82, 4)], [(0, 81, 3), (3, 79, 3), (6, 75, 2), (8, 74, 4), (12, 69, 1), (13, 70, 1), (14, 74, 1), (15, 75, 1)]]
    BELL = [[(0, 74), (2, 74), (3, 74), (6, 75), (8, 74), (11, 70), (14, 69)], [(0, 70), (2, 70), (3, 70), (6, 69), (8, 67), (11, 63), (14, 67)], [(0, 74), (2, 74), (3, 74), (6, 75), (8, 79), (11, 75), (14, 74)], [(0, 70), (3, 69), (6, 70), (8, 74), (10, 75), (12, 74), (14, 69)]]
    ANS = [[(13, 74, 1), (14, 75, 2)], [(13, 70, 1), (14, 69, 2)], [(13, 67, 1), (14, 69, 1), (15, 70, 1)], [(13, 75, 1), (14, 74, 1), (15, 70, 1)]]
    RIFF = [[(0, 62, 2), (3, 62, 1), (6, 63, 2), (10, 57, 2)], [(0, 62, 2), (3, 62, 1), (6, 67, 2), (10, 63, 2)], [(0, 58, 2), (3, 58, 1), (6, 62, 2), (10, 63, 2)], [(0, 57, 2), (3, 57, 1), (6, 63, 2), (10, 62, 2)]]
    B8 = [[(0, 38, 5), (6, 38, 2), (10, 38, 4)], [(0, 38, 5), (7, 39, 2), (10, 38, 4)], [(0, 34, 5), (6, 34, 2), (10, 34, 3), (14, 34, 2)], [(0, 33, 5), (6, 33, 2), (10, 39, 3), (14, 38, 2)]]
    KV = [(0, 6, 10), (0, 3, 10), (0, 6, 10, 14), (0, 6, 10)]; KH = [(0, 3, 6, 10), (0, 3, 8, 10, 14), (0, 3, 6, 10), (0, 3, 6, 8, 10, 14)]
    # the countdown: 3, 2, 1. One bar long, exactly as long as the lamps at the start of the race
    for i, t in enumerate((0, .8, 1.6)): P('taiko', TK[i % 3], -1, 0, .8 + .1 * i, [-.3, .3, 0][i], t, log='count'); P('koto', koto(r, [62, 69, 75][i], 1.6, 1), -1, 0, .5, 0, t)
    P('fx', riser(r, s.b), -1, 0, .30); P('fx', rain(r, s.b), -1, 0, .20)
    for i in range(6): P('taiko', TK[1], -1, 13 + i * .5, .25 + .1 * i, .2 * (-1) ** i)
    for b in range(32):
        q = b % 4; sec = 'v' if b < 8 or 16 <= b < 24 else 'h' if b < 16 or b < 28 else 'x'; two = b >= 16; last8 = b % 8 == 7
        if b in (0, 8, 16, 24): P('fx', wide(crash(r), 13, .6), b, 0, .30); P('taiko', TK[2], b, 0, .7, 0)
        if sec == 'v':
            drums(b, KV[q] if not two else KV[q] + ((13,) if q % 2 == 0 else ()), ghost=(7, 15) if q % 2 else (9,)); bass(b, B8[q]); hats(b, two or b >= 4, {14: 4} if q == 1 else {6: 3, 12: 6} if q == 3 else None)
            tune(b, RIFF[q], 'shami', 0, .34, shami, .30); tune(b, ANS[(b // 4 + q) % 4], 'koto', 0, .42)
            if two: P('perc', RM, b, 3, .22, -.4); P('perc', RM, b, 11, .18, -.4)
            if last8 and b != 7:
                for i, (w, p) in enumerate(((8, -.4), (9.5, .4), (11, -.2), (12, .2), (13, -.4), (14, .4), (15, 0))): P('taiko', TK[i % 3], b, w, .55 + .05 * i, p)
        elif sec == 'h':
            solo = 12 <= b < 16; drums(b, KH[q], ghost=(7, 9, 15)); bass(b, [(a, m, d) for a, m, d in B8[q]]); hats(b, True, {14: 3} if q == 0 else {6: 4} if q == 2 else {10: 3, 12: 8} if q == 3 else None); P('hats', OH[0], b, 2, .20, .3); P('hats', OH[1], b, 10, .22, .3)
            for a, m in BELL[q]: s.notes.append((s.at(b, a), m, 'bell')); P('bell', bellhit(m, .42), b, a, .26 if not solo else .17, .12)
            if solo or b >= 24: tune(b, (PH2 if solo else PH)[q], 'koto', 0, .62 if solo else .30)
            if solo: tune(b, [(a, m, d) for a, m, d, *_ in PH2[q]], 'koto', -12, .24, koto, .35)
            for a in (0, 8): P('perc', SH[r.integers(3)], b, a + 2, .18, -.5); P('perc', SH[r.integers(3)], b, a + 6, .18, -.5)
            if q == 3 and b != 15:
                for i, w in enumerate((13, 14, 14.5, 15, 15.5)): P('taiko', TK[i % 2], b, w, .45 + .06 * i, .3 * (-1) ** i)
        else:  # the rain, a koto alone; then everything runs together into the next round
            j = b - 28; P('fx', rain(r, s.b + .2), b, 0, .26 if j < 3 else .12)
            if j < 2: tune(b, [(0, 74, 6), (6, 75, 2), (8, 70, 4, UP), (12, 69, 4)] if j == 0 else [(0, 67, 5), (5, 69, 1), (6, 70, 2), (8, 62, 8)], 'koto', 0, .75, koto, 0); bass(b, [(0, 38 if j == 0 else 34, 12)]); P('taiko', TK[2], b, 0, .7); P('taiko', TK[1], b, 11, .35, .3); P('taiko', TK[1], b, 14, .30, -.3)
            else:
                bass(b, [(0, 33, 14)] if j == 2 else [(0, 39, 10)]); hats(b, True)
                n = 8 if j == 2 else 16
                for i in range(n if j == 2 else 12): P('snare', SN[i % 4], b, i * 16 / n, .16 + .30 * ((i / n + j - 2) / 2) ** 1.3, .1)
                for a in (0, 4, 8, 12) if j == 2 else (0, 4, 8): P('kick', K[0], b, a, .8, log='kick')
                tune(b, PH[2] if j == 2 else [(0, 74, 2), (2, 75, 2), (4, 79, 2), (6, 81, 2), (8, 82, 2), (10, 81, 2)], 'koto', 0, .55)
                if j == 2: P('fx', riser(r, 2 * s.b - 4 * s.st), b, 0, .50)
                else:
                    for i, w in enumerate((8, 9, 10, 11)): P('taiko', TK[i % 3], b, w, .6 + .1 * i, .3 * (-1) ** i)
        ch = [(50, 57, 62, 63), (50, 57, 62, 67), (46, 58, 62, 69), (45, 57, 62, 63)][q]
        if sec != 'x': P('pad', saws(ch, s.b * 1.02, 700 if sec == 'v' else 1300, r, a=.05), b, 0, .30 if sec == 'v' else .36); s.notes += [(s.at(b, 0), m, 'pad') for m in ch]
    s.hole(('kick', 'snare', 'hats', 'sub', 'pad', 'shami', 'koto', 'perc'), 7, 7, 15); P('taiko', TK[0], 7, 15, .8)
    B = s.bus; big = ir(1.9, r, 5200, 160, .018); small = ir(.55, r, 7500, 260, .004, 9); hall = ir(3.0, r, 4200, 220, .03)
    dl = np.zeros_like(B['koto']); n = int(3 * s.st * R)
    for i in range(1, 5): dl[:, i * n:] += (B['koto'] if i % 2 else B['koto'][::-1])[:, :-i * n] * .42 ** i * np.array([[1], [.35]] if i % 2 else [[.35], [1]])
    C = {'kick': B['kick'] * .92 + .05 * conv(B['kick'], small), 'snare': comp(open_(B['snare'], 1.2, .15) + .20 * conv(B['snare'], small), -12, 3, .006, .1, 2), 'hats': open_(spec(B['hats'], high(500)) * .8, 1.2, .5) + .03 * conv(B['hats'], small), 'perc': B['perc'] + .1 * conv(B['perc'], big), 'sub': B['sub'], 'taiko': spec(B['taiko'], bell(55, -3, .6)) * .9 + .30 * conv(B['taiko'], big), 'koto': open_(B['koto'], 1.5, .35) + spec(dl, both(high(500), low(4500, 1))) * .8 + .16 * conv(B['koto'], hall), 'shami': open_(B['shami'], 1.3, .3) + .10 * conv(B['shami'], small), 'bell': spec(B['bell'], high(350)) + .12 * conv(B['bell'], big), 'pad': open_(B['pad'], 1.7, .2), 'fx': B['fx'] + .1 * conv(B['fx'], hall)}
    C = {k: s.close(v) for k, v in C.items()}
    for k, d, rel in (('sub', .85, .055), ('pad', .75, .13), ('koto', .22, .08), ('fx', .35, .1), ('bell', .25, .07), ('shami', .25, .07)): C[k] = s.duck(C[k], 'kick', d, rel)
    beat = master(sum(C.values()), MODERN, -13.6, 2.2, 1.3); voice = None
    if sing:
        s.bus = {}; F = dict(semi=-2.0, form=.965)
        words(s, mouth, 'ja', 'verse1', 0, double=(99, 11, 99, 10, 99, 11, 99, 8), **F); words(s, mouth, 'ja', 'hook', 8, all_=True, **F); words(s, mouth, 'ja', 'verse2', 16, double=(99, 11, 99, 0, 99, 9, 99, 7), **F); words(s, mouth, 'ja', 'hook', 24, all_=True, **F)
        # the last words of the song again, further and further away, over the rain
        t, y, l = rap.JA['hook'][3]; L, W = rap.moras(y); sp, tk = rap.PICK['jaa']['hook'][3]; x = mouth.say(t, rap.JA_VOICE, sp, 'ja', tk); to = np.array([s.at(0, q) - s.at(0, 0) for q in l]); z, t0 = rap.bend(x, rap.align(x, L, W, rap.weigh(L, 'ja')), to, to[-1] + .5, -2, .965); cut = int((to[6] - .12 - t0) * R)
        for i, (b, g) in enumerate(((28, .5), (29, .3))): P('far', spec(norm(z[:cut] if i == 0 else z[cut:]), both(high(350), low(2600))), b, 8 if i == 0 else 4, g, .3 * (-1) ** i, t0 if i == 0 else 0)
        V = booth(s.bus['voice'], s, small, .15) + spec(booth(s.bus['crew'], s, big, 0, 4), high(220)) * .55 + s.bus['far'] * .6 + .35 * conv(s.bus['far'], hall); V = s.close(V); V = spec(V, both(high(105, 3), low(13500))); V = V * db(-15.5 - loud(V[:, int(s.b * R):int(9 * s.b * R)])); voice = limit(V, .80)
    return s, {'beat': beat, **({'voice': voice} if sing else {})}

def open_(x, k=1.5, m=.35):  # wider: more of what differs between the two ears, and a little that was not there
    mid, side = (x[0] + x[1]) / 2, (x[0] - x[1]) / 2; q = int(.013 * R); s = spec(np.pad(mid, (q, 0))[:len(mid)], high(500, 1)) * m; side = side * k + s; return np.array([mid + side, mid - side])
def honk(m, d=.13): t = T(d); x = sum(np.sign(np.sin(TAU * hz(q) * t)) for q in m); return ends(norm(drive(spec(x, both(band(1300, 1.1), high(300))), 2)), .004, .02)
def newyork(mouth, sing=True):
    s = Song(94, 2, 24, .19, 11); r = s.rnd; P = s.put
    # the drums were "sampled": one drummer in one room, a cheap microphone, an old machine
    def dusty(x, wet=.5): q = np.pad(x, (0, int(.22 * R))); q = q + wet * .33 * conv(np.atleast_2d(q), RO[:1])[0]; return ends(norm(spec(crush(drive(norm(q), 1.9), 26040, 12), both(low(9500, 2), high(45)))), .0004, .03)
    RO = ir(.42, r, 6500, 160, .003, 10, .8); K = [dusty(kick(r, 62, .20, .8, 2.4, .5) + .0, .35) for _ in range(3)]; SN = [dusty(snare(r, 205 + 4 * i, .13, 1.0, .9, 900, .7), .75) for i in range(4)]; HT = [dusty(hat(r, .030 + .008 * i, .82), .35) for i in range(4)]; OH = dusty(hat(r, .20, .80), .3); TM = [dusty(skin(r, f, .5, .5, .2), .6) for f in (150, 118, 92)]; RM = rim(r); CR = wide(dusty(crash(r, 1.6), .3), 9, .5)
    def drums(b, k=(0, 7, 10), sn=(4, 12), ghost=(9, 15), fill=0, hats=True):
        for q in k: P('kick', K[r.integers(3)], b, q, .98 if q % 4 == 0 else .85, 0, r.normal(0, .0015), 'kick')
        for q in sn:
            if fill and q >= 12: continue
            P('snare', SN[r.integers(4)], b, q, .92, .03, .004, 'snare')
        for q in ghost: P('snare', SN[r.integers(4)], b, q, r.uniform(.13, .22), .03, .004)
        if fill == 1:
            for q, g in ((10, .5), (11, .35), (12, .9), (13, .5), (14, .8), (15, .7)): P('snare', SN[r.integers(4)], b, q, g, .03)
        if fill == 2:
            for q, i, g in ((10, 0, .6), (11, 0, .5), (12, 1, .7), (13, 1, .55), (14, 2, .8), (15, 2, .6)): P('snare', TM[i], b, q, g, -.3 + .3 * i)
        if hats:
            for q in range(0, 16, 2): P('hats', OH if q == 6 and b % 2 else HT[r.integers(4)], b, q, (.42 if q % 4 else .33) * r.uniform(.85, 1.12), .25, r.normal(.002, .002))
            for q in ((3, 11) if b % 2 else (15,)): P('hats', HT[1], b, q, .16, .25)
    BS = [[(0, 36, 3), (3, 36, 1), (6, 43, 2), (8, 46, 2), (10, 48, 3), (14, 39, 2)], [(0, 41, 3), (3, 41, 1), (6, 48, 2), (8, 45, 2), (10, 41, 3), (14, 38, 2)], [(0, 36, 3), (3, 36, 1), (6, 43, 1), (7, 46, 2), (10, 48, 2), (12, 46, 2), (14, 43, 2)], [(0, 34, 3), (3, 34, 1), (6, 41, 2), (8, 43, 3), (11, 43, 1), (12, 41, 2), (14, 38, 2)]]
    def bass(b): 
        for q, m, d in BS[b % 4]: s.notes.append((s.at(b, q), m, 'bass')); P('bass', upright(r, m, d * s.st * .96, .8 + .2 * (q % 4 == 0), getattr(s, 'last', None) if q == 14 else None), b, q, .85, 0, .006); s.last = m
    CH = [(58, 62, 63, 67), (57, 60, 63, 67), (58, 62, 63, 67), (57, 60, 62, 65)]; PN = {}
    def chord(b, L):
        for q, d in L:
            c = CH[b % 4]; k = (c, d)
            if k not in PN: x = piano(r, c, d * s.st, 1); PN[k] = np.array([norm(spec(crush(drive(norm(y), 1.5), 26040, 12), both(low(5200, 2), high(170), bell(900, 3, .8)))) for y in x])
            s.notes += [(s.at(b, q), m, 'piano') for m in c]; P('keys', PN[k], b, q, .42)
    A1, A2 = (67, 70, 74), (69, 72, 75); STAB = {}
    def horn(b, q, c, d, g=.6, fall=0):
        k = (c, d, fall)
        if k not in STAB: x = brass(r, [*c, c[0] - 12], d * s.st, 1, fall); STAB[k] = np.array([norm(spec(crush(y, 26040, 12), low(7000, 2))) for y in x])
        s.notes += [(s.at(b, q), m, 'horn') for m in c]; P('horn', STAB[k], b, q, g)
    def solo(b, L):  # a trumpet with a cup in front of it
        for q, m, d in L: s.notes.append((s.at(b, q), m, 'solo')); x = brass(r, [m], d * s.st, .55); P('horn', np.array([spec(y, both(band(1500, 1.1), high(400))) * 2 for y in x]), b, q, .45, .3)
    # words of the hand on the record: seconds are sixteenths here
    HS = brass(r, [67, 70, 75, 55], .8, 1).mean(0); E = s.st
    def wick(b, q, kind, src=None, g=.42, bus='scr', pan=-.25):
        x = HS if src is None else src; a = .02; M = {'baby': [(E, a, a + .16, 1), (E, a + .16, a, .8)] * 2, 'chirp': [(E * .75, a, a + .20, 1), (E * .25, a + .2, a + .2, 0), (E * .75, a + .2, a, .9), (E * .25, a, a, 0)] * 2, 'tear': [(E * .66, a, a + .10, 1), (E * .1, a + .1, a + .1, 0), (E * .66, a + .1, a + .22, 1), (E * .1, a + .22, a + .22, 0), (E * .5, a + .22, a, .8)], 'drop': [(E * .5, a, a + .12, 1), (E * .5, a + .12, a, .9), (E * .5, a, a + .12, 1), (E * .5, a + .12, a, .9), (E * 4, a, a + E * 4 * .98, 1)], 'back': [(E * 2, .32, .02, 1)], 'gate': [(E * .5, a + i * .07, a + (i + 1) * .07, i % 2 == 0) for i in range(8)]}[kind]
        P(bus, norm(scratch(x, M)), b, q, g, pan)
    # an old clock, and it stops
    P('vinyl', crackle(r, (s.I + s.N + 2) * s.b), -2, 0, .30); P('vinyl', norm(ends(spec(r.normal(0, 1, int(.25 * R)), low(700)) * np.exp(-T(.25) / .05), .001, .02)), -2, 0, .5)
    for i in range(7): P('perc', RM, -2, i * 4, .34 if i % 2 == 0 else .22, .35)
    chord(-2, [(0, 12)]); chord(-1, [(0, 8)]); wick(-1, 8, 'drop', g=.5); drums(-1, (8, 10), (), (), 1, False)
    for b in range(24):
        q = b % 4; sec = 'a' if b < 4 else 'v' if b < 12 else 'c' if b < 16 else 's' if b < 20 else 'c'
        if b in (0, 4, 12, 16, 20): P('hats', CR, b, 0, .24)
        drums(b, [(0, 7, 10), (0, 2, 10), (0, 7, 10), (0, 7, 8 if sec == 'c' else 10)][q], ghost=(9, 15) if b % 2 else (7, 9), fill={3: 2, 11: 1, 15: 2, 19: 1, 23: 2}.get(b, 0)); bass(b); chord(b, [(0, 5), (6, 2), (10, 4)] if q % 2 == 0 else [(0, 5), (7, 3), (14, 2)])
        if sec == 'c':  # here somebody raps: the horns only answer him
            if q != 2: horn(b, 13, A1, 1.0, .5); horn(b, 14, [A2, A1, A2, (65, 69, 72)][q], 1.7, .55)
            if q == 0: horn(b, 0, A1, 1.6, .3)
        if sec == 'a':
            if q % 2 == 0: horn(b, 0, A1, 1.6); horn(b, 3, A1, 1.4); horn(b, 6, A2 if q == 0 else (67, 70, 72), 5, .55, 0 if q else 1.5)
            else: horn(b, 10, (65, 69, 72), 1.4, .42); horn(b, 12, (67, 70, 74) if q == 1 else (65, 69, 74), 3.6, .5)
        if sec == 'a' and q in (1, 3): wick(b, 2, ['', 'baby', '', 'tear'][q])
        if sec == 'v' and q == 3: wick(b, 13, 'baby', g=.26)
        if sec == 's': solo(b, [[(0, 72, 3), (3, 74, 1), (4, 75, 4), (10, 74, 1), (11, 72, 1), (12, 70, 4)], [(2, 69, 2), (4, 72, 3), (7, 70, 1), (8, 67, 6)], [(0, 72, 3), (3, 74, 1), (4, 75, 3), (7, 79, 5), (12, 77, 2), (14, 75, 2)], [(0, 74, 3), (3, 70, 5), (8, 69, 1), (9, 70, 1), (10, 67, 5)]][q]); wick(b, [8, 0, 12, 10][q], ['chirp', 'gate', 'baby', 'tear'][q], g=.24)
        if sec == 'c' and q == 2 or sec == 'a' and q == 3: P('perc', honk((65, 69)), b, 13, .28, .5); P('perc', honk((65, 69), .22), b, 14, .28, .5)
    s.hole(('kick', 'snare', 'hats', 'keys', 'bass'), 11, 8, 13); s.hole(('kick', 'snare', 'hats'), 7, 13, 16); s.hole(('kick', 'snare', 'hats', 'bass'), 19, 12, 14)
    B = s.bus; small = ir(.5, r, 6000, 260, .006, 9); plate = ir(1.3, r, 6500, 300, .02)
    dr = B['kick'] + B['snare'] + B['hats']; dr = comp(dr, -11, 4, .008, .11, 2.5); C = {'dr': open_(drive(dr * .9, 1.5) * .9, 1.5, .22), 'bass': comp(B['bass'], -10, 3, .01, .12, 2) * .86, 'keys': open_(B['keys'], 1.8, .25) + .10 * conv(B['keys'], small), 'horn': open_(B['horn'], 1.9, .3) * .62 + .10 * conv(B['horn'], plate), 'scr': open_(B['scr'], 1, .3) + .08 * conv(B['scr'], plate), 'perc': B['perc'] + .15 * conv(B['perc'], plate), 'vinyl': B['vinyl'] * .5}
    C = {k: s.close(v) for k, v in C.items()}; C['bass'] = s.duck(C['bass'], 'kick', .45, .05); C['keys'] = s.duck(C['keys'], 'kick', .35, .10); beat = master(sum(C.values()), DUSTY, -13.8, 2.4, 1.45)
    if not sing: return s, {'beat': beat}
    s.bus = {}; F = dict(semi=-1.0, form=.98); words(s, mouth, 'en', 'verse', 4, double=(12,), **F); words(s, mouth, 'en', 'chorus', 12, all_=True, **F); words(s, mouth, 'en', 'chorus', 20, all_=True, **F)
    x = mouth.say('Twelve past four!', rap.EN_VOICE, .95, 'en'); x = norm(x[int(.02 * R):]); P('scr', x, -2, 4, .5)
    for b, q, k in ((-1, 0, 'baby'), (17, 8, 'chirp'), (19, 4, 'tear'), (3, 12, 'baby')): wick(b, q, k, x, .5, 'scr', .2)
    V = booth(s.bus['voice'], s, small, .16, 2.5) + spec(booth(s.bus['crew'], s, plate, 0, 3), high(200)) * .38 + spec(s.bus['scr'], both(high(200), low(7000))) * .5; V = s.close(V); V = spec(V, both(high(100, 3), low(9500))); V = V * db(-15.5 - loud(V[:, int(6 * s.b * R):int(14 * s.b * R)])); return s, {'beat': beat, 'voice': limit(V, .80)}
def tuba(rnd, m, d, v=1.0):
    x = brass(rnd, [m], d, .30 + .2 * v, 0, 34, 1100).mean(0); t = T(d); f = hz(m) * (1 - .05 * np.exp(-t / .025)); y = np.sin(TAU * np.cumsum(f) / R) * np.clip(t / .03, 0, 1) * np.clip((d - t) / .06, 0, 1); a = spec(rnd.normal(0, 1, len(t)), band(420, .7)) * np.exp(-t / .03); return norm(spec(drive(norm(x) * .8 + .5 * y + .08 * norm(a), 1.7), both(bell(240, 5, .7), bell(620, 4, .6), low(2600, 1)))) * v
def reed(rnd, m, d, v=1.0):  # a low clarinet: only the odd tones, and breath
    t = T(d); f = hz(m) * (1 + .003 * np.sin(TAU * 5 * t) * np.clip(t / .3, 0, 1)); p = TAU * np.cumsum(f) / R; e = np.clip(t / .04, 0, 1) * np.clip((d - t) / .06, 0, 1); x = sum(np.sin(k * p) / k ** 1.1 * (1 if k % 2 else .16) / np.sqrt(1 + (k * hz(m) / 1900) ** 4) for k in range(1, 22)); return norm((x + .10 * spec(rnd.normal(0, 1, len(t)), band(1800, 1))) * e) * v
def pipe(rnd, f=210, d=1.6): q = [(1, 1, .5), (2.76, .8, .35), (5.4, .5, .2), (8.93, .3, .12), (13.3, .2, .07)]; x = modes(f, d, q, rnd); t = T(d); return ends(norm(x + .4 * spec(rnd.normal(0, 1, len(t)), band(3000, .8)) * np.exp(-t / .004)), .0003, .05)  # somebody hits a water pipe
def sewer(mouth=None, sing=True):
    s = Song(75, 1, 16, .30, 23); r = s.rnd; P = s.put; big = ir(2.6, r, 3000, 110, .03, 8, .3); small = ir(.6, r, 4200, 180, .006, 9)
    K = [kick(r, 47, .36, 1.0, 3.0, .35) for _ in range(3)]; SN = [snare(r, 168, .20, 1.0, .85, 700, .6) for _ in range(3)]; PP = [pipe(r, f) for f in (208, 233.1, 277.2)]; HT = [hat(r, .02 + .006 * i, .8) for i in range(4)]; TK = [skin(r, 62, 1.6, .3, .3, 1100), skin(r, 88, 1.0, .5, .3, 1500)]; NT = [72, 73, 75, 79, 84, 85, 87]; DR = {m: drop(r, hz(m), .05 + .02 * (87 - m) / 15, 1.25) for m in NT}; MUD = [ends(norm(spec(r.normal(0, 1, int(.22 * R)), band(f, .5)) * np.exp(-T(.22) / .05) * np.clip(T(.22) / .012, 0, 1)), .001, .01) for f in (420, 560, 700)]
    BS = [[(0, 36, 3), (3, 36, 1), (6, 43, 2), (8, 42, 3), (12, 41, 2), (14, 39, 2)], [(0, 36, 3), (3, 36, 1), (6, 34, 2), (8, 37, 4), (12, 36, 3)], [(0, 32, 3), (3, 32, 1), (6, 39, 2), (8, 37, 3), (12, 36, 2), (14, 37, 2)], [(0, 31, 4), (6, 43, 1), (8, 42, 2), (10, 41, 2), (12, 39, 2), (14, 37, 2)]]
    LD = [[(0, 60, 3), (3, 61, 1), (4, 60, 2), (7, 55, 3), (12, 58, 1), (13, 60, 1), (14, 61, 2)], [(0, 60, 6), (8, 66, 2), (10, 65, 2), (12, 63, 3)], [(0, 63, 3), (3, 65, 1), (4, 63, 2), (7, 60, 3), (12, 61, 1), (13, 60, 1), (14, 58, 2)], [(0, 55, 6), (8, 54, 2), (10, 55, 2), (12, 61, 4)]]
    DP = [[0, 3, 6, 7, 10, 14], [2, 3, 6, 11, 12, 15], [0, 3, 6, 9, 10, 14], [2, 5, 6, 8, 11, 13, 14, 15]]
    for i, q in enumerate((0, 4, 8, 10, 12, 13, 14, 15)): P('drops', DR[NT[(i * 3) % 7]], -1, q, .5, .6 * (-1) ** i)
    P('taiko', TK[0], -1, 0, .8); P('bass', tuba(r, 36, 6 * s.st), -1, 0, .7); P('bass', tuba(r, 37, 4 * s.st), -1, 8, .7); P('pipe', PP[2], -1, 12, .4, -.4)
    for b in range(16):
        q = b % 4; hot = b >= 8
        for a in [(0, 10), (0, 7, 10), (0, 10), (0, 7, 10, 14)][q]: P('kick', K[r.integers(3)], b, a, 1 if a == 0 else .82, log='kick')
        for a in (4, 12): P('snare', SN[r.integers(3)], b, a, .85, 0, .006, 'snare')
        for a in (7, 15) if b % 2 else (9,): P('snare', SN[0], b, a, .13)
        if b % 2: P('pipe', PP[q // 2], b, 12, .36, -.45)
        if q == 3: P('pipe', PP[2], b, 14, .28, .45); P('taiko', TK[1], b, 13, .5, .3); P('taiko', TK[1], b, 14, .6, -.3); P('taiko', TK[0], b, 15, .7)
        if b in (0, 8): P('taiko', TK[0], b, 0, 1)
        for a in (2, 6, 10, 14): P('mud', MUD[r.integers(3)], b, a, .34 * r.uniform(.8, 1.1), .35 * (-1) ** (a // 4))
        for i, a in enumerate(DP[q]): m = NT[(i * 2 + q * 3 + b // 4) % 7]; s.notes.append((s.at(b, a), m, 'drop')); P('drops', DR[m], b, a, r.uniform(.26, .5), r.uniform(-.8, .8))
        for a, m, d in BS[q]: s.notes.append((s.at(b, a), m, 'bass')); P('bass', tuba(r, m, d * s.st * .86, .8 + .2 * (a == 0)), b, a, .95, 0, .004)
        if 4 <= b < 8 or b >= 12:
            for a, m, d in LD[q]: s.notes.append((s.at(b, a), m, 'lead')); P('lead', reed(r, m - 12 if b < 8 else m, d * s.st * .92), b, a, .40, .2)
        ch = [(48, 55, 61), (48, 54, 61), (44, 51, 60), (43, 53, 61)][q]; s.notes += [(s.at(b, 0), m, 'pad') for m in ch]; P('pad', saws(ch, s.b * 1.02, 420 if not hot else 620, r, a=.15), b, 0, .30)
        # the last round: everything twice as fast on top
        for a in range(16): P('fhat', HT[r.integers(4)], b, a, (.5 if a % 4 == 2 else .28) * r.uniform(.85, 1.1), .3)
        for a in (0, 4, 8, 12): P('fkick', K[0], b, a, .62); P('fkick', K[1], b, a + 2, .30)
        for a in (2, 6, 10, 14): P('fsnare', SN[1], b, a, .48)
        for a in range(0, 16, 2): m = [48, 55, 60, 61, 60, 55, 54, 55][a // 2] if q != 2 else [44, 51, 56, 60, 56, 51, 49, 51][a // 2]; s.notes.append((s.at(b, a), m, 'fbass')); P('fbass', shami(r, m, .22), b, a, .45, -.25)
        if q % 2: 
            for a, c in ((8, (60, 66, 72)), (11, (61, 67, 73)), (14, (60, 66, 72))): P('fbrass', brass(r, c, 1.6 * s.st, .9), b, a, .5); s.notes += [(s.at(b, a), m, 'brass') for m in c]
    B = s.bus; G = {'kick': .95, 'snare': .95, 'taiko': .7, 'pipe': 1.0, 'mud': .8, 'drops': 1.0, 'bass': .85, 'lead': .9, 'pad': .9}; wet = {'kick': .03, 'snare': .22, 'taiko': .3, 'pipe': .35, 'mud': .12, 'drops': .45, 'bass': .06, 'lead': .22, 'pad': .1}
    for k in ('snare', 'mud', 'drops', 'lead', 'pad', 'pipe'): B[k] = open_(B[k], 1.4, .35)
    C = {k: s.close(B[k] * G[k] + wet[k] * .5 * conv(B[k], big if k not in ('kick', 'bass') else small)) for k in G}; C['bass'] = s.duck(C['bass'], 'kick', .5, .07); C['pad'] = s.duck(C['pad'], 'kick', .5, .15); base = master(sum(C.values()), DARK, -14, 2.2, 1.5)
    F = s.close(sum(B[k] * g + .06 * conv(B[k], small) for k, g in (('fhat', .8), ('fkick', .8), ('fsnare', .8), ('fbass', .8), ('fbrass', .8)))); F = open_(spec(F, high(95, 3)), 1.3, .3); F = F * db(-18 - loud(F)); return s, {'base': base, 'last': limit(drive(F, 1.3), .8)}

# ---- the drums of a wrestling evening in Dakar. One bare hand and one thin stick. Our own patterns, in the manner of the family of drums called sabar; none of them claims to be a traditional rhythm
DRUM = {'nder': (196, 1.0, 1), 'mbeng': (238, .8, 1), 'tungone': (352, .55, 1), 'bal': (158, 1.0, 1), 'lamb': (78, .62, 0), 'talmbat': (116, .70, 0)}  # how high, how long it rings, open at the bottom
def stroke(rnd, drum, kind, glide=0):
    """The strokes. Hand: g (gin, open, deep), p (pin, at the edge), x (pax, flat and loud). Stick: t (tan, it jumps off), c (tac, the hand holds the skin), e (ce, it stays on the skin). r (rwan): p and then t, almost together"""
    f, ring, op = DRUM[drum]; f = f * rnd.uniform(.992, 1.008)
    if kind == 'r': a, b = stroke(rnd, drum, 'p'), stroke(rnd, drum, 't'); n = int(.034 * R); y = np.zeros(max(len(a), len(b) + n)); y[:len(a)] += a * .8; y[n:n + len(b)] += b; return norm(y)
    M = {'g': ([(1, 1, 1), (1.59, .30, .5), (2.14, .16, .35), (2.65, .08, .25)], .30, .05, 900, .02, .30), 'p': ([(1, .45, .55), (1.59, 1, .6), (2.14, .7, .45), (2.92, .35, .3), (3.6, .2, .2)], .17, .10, 1500, .010, .10), 'x': ([(1, .30, .3), (1.59, .6, .4), (2.30, 1, .45), (2.92, .9, .4), (3.6, .8, .32), (4.5, .55, .25), (5.6, .35, .2)], .13, .75, 2300, .013, .08), 't': ([(1.59, .30, .4), (2.30, .7, .55), (2.92, 1, .55), (3.6, .9, .45), (4.83, .6, .35), (6.2, .4, .25)], .15, .85, 4300, .0045, .04), 'c': ([(1.59, .3, .25), (2.3, .8, .25), (3.6, .8, .2), (4.83, .5, .15)], .06, .85, 3900, .004, .04), 'e': ([(2.9, .5, .2), (4.8, .5, .15)], .03, 1.0, 5200, .0035, .02)}[kind]
    L, d, nz, nf, nd, bend = M; d = d * ring; t = T(max(.1, d * 4)); pf = (1 + bend * np.exp(-t / .016)) * (2 ** (glide * np.clip(t / .16, 0, 1) / 12)); ph = TAU * np.cumsum(pf) / R * f; x = sum(a * np.sin(k * rnd.uniform(.99, 1.01) * ph + rnd.random()) * np.exp(-t / (d * w)) for k, a, w in L)
    if not op: x = x + .6 * np.sin(ph) * np.exp(-t / (d * 1.3)) * (kind in 'gp')
    elif kind == 'g': x = x + .55 * np.sin(TAU * f * .56 * t) * np.exp(-t / .09)  # the air in the open wooden tube
    n = spec(rnd.normal(0, 1, len(t)), band(nf, .75)) * np.exp(-t / nd); s = np.zeros(len(t)); s[:3] = 1; x = norm(x) + nz * norm(n) + .25 * nz * norm(spec(s, both(band(7000, .5)))); x = spec(x, both(high(45), bell(430 if op else 230, 3 if op else 7, .6), bell(980, 2 if op else 6, .5), low(12500 if op else 5200, 1))); return ends(norm(drive(norm(x), 1.7)), .0002, .02)
def arena(r): return ir(1.5, r, 4800, 150, .045, 10, .7)
def clapping(r, n=26):  # many hands, never quite together
    o = np.zeros((2, int(.4 * R)))
    for _ in range(n): c = spec(r.normal(0, 1, int(.05 * R)), band(r.uniform(900, 2400), .45)) * np.exp(-T(.05) / r.uniform(.006, .014)); i = int(np.clip(r.normal(.022, .010), 0, .06) * R); p = r.random(); o[0, i:i + len(c)] += c * (1 - p); o[1, i:i + len(c)] += c * p
    return norm(o)
def laamb(mouth):
    s = Song(128, 0, 16, .11, 31); r = s.rnd; P = s.put; ST = {(d, k): [stroke(r, d, k) for _ in range(5)] for d in DRUM for k in 'gpxtcer'}; TAMA = [stroke(r, 'mbeng', 'p', g) for g in (5, 7, -5, 3)]; CP = [clapping(r) for _ in range(5)]
    def play(bus, drum, b, row, g, pan, loose=.0035):
        for q, k in enumerate(row):
            if k in '. ': continue
            P(bus, ST[drum, k][r.integers(5)], b, q, g * r.uniform(.84, 1.08) * (1.12 if q % 4 == 0 else 1) * {'e': .5, 'c': .7}.get(k, 1), pan, r.normal(0, loose), 'drum')
    clapp = lambda bus, b, L, g: [P(bus, CP[r.integers(5)], b, q, g, 0, r.normal(0, .003)) for q in L]
    LOW = ['g.....g...g.....', 'g.....g...g..p..', 'g.....g...g.....', 'g..g..g...g.p.p.']; TAL = ['....p.....p..g..', '....p...p.p..g..', '....p.....p..g..', '..p.p...g.g.g.g.']
    MA = ['t.pt.tg.t.pt.xg.', 't.pt.tg.t.ptpxg.', 't.pt.tg.t.pt.xg.', 't.pt.tg.t.rt.xtx']; MB = ['.cx.t..c.t.x.t.c', '.cx.t..c.t.x.tpc', '.cx.t..c.t.x.t.c', '.cx.tp.c.t.x.pxp']; TU = ['t..t..t.t..t..t.', 't..t..t.t..t.tt.', 't..t..t.t..t..t.', 't..t.tt.t..tttt.']; BA = ['..g..p....g..p..', '..g..p....g.gp..', '..g..p....g..p..', '..g..p..g.g.g...']
    CALL = ['x..x..x.t.tt.g..', '................', 'x.tx.tx.t.xtx.g.', '..............pp', 'r..r..g.xtxtx...', '................', 'x.xx.xx.x.xx.xtx', '................']; HOT = ['x.txg.txx.tx.pg.', 'ttxtxgtxt.xxg.pp', 'r.g.r.g.xtxtxtxt', 'x..x..x..x..xxxx', 'xtg.xtg.xtg.x.x.', 'txtxtx.gtxtxtx.g', 'x.x.xx.xr.r.xx.x', 'g.ptx.ptg.ptxtxt']
    BAKK = ['x.xx.xx.x..x..x.', 'x.x.xxx.x.......']  # all together, then a hole
    for b in range(16):
        q = b % 4; e = b % 8; end = b in (14, 15)
        play('wait', 'lamb', b, LOW[q] if not end else BAKK[b - 14].replace('x', 'g'), 1.0, 0); play('wait', 'talmbat', b, TAL[q] if not end else BAKK[b - 14].replace('x', 'p'), .62, -.25); play('wait', 'mbeng', b, (['t.....t.t.....t.', 't.....t.t..t..t.'][b % 2]) if not end else BAKK[b - 14], .34, .3); clapp('wait', b, (4, 12) if not end else (), .20)
        if b == 7: play('wait', 'lamb', b, '............ggg.', .7, 0)
        play('fight', 'mbeng', b, MA[q] if not end else BAKK[b - 14], .62, .42); play('fight', 'mbeng', b, MB[q] if not end else '', .46, -.48); play('fight', 'bal', b, BA[q] if not end else BAKK[b - 14].replace('x', 'g'), .66, -.15); play('fight', 'nder', b, CALL[e] if not end else BAKK[b - 14], .82, .08)
        if e in (1, 5) and not end:
            for a, i in ((2, 0), (4, 0), (6, 1), (10, 2), (13, 3)): P('fight', TAMA[i], b, a, .42, .55)
        play('win', 'tungone', b, TU[q] if not end else BAKK[b - 14], .44, .62); play('win', 'nder', b, HOT[e] if not end else '........xtxtxtxt' if b == 15 else BAKK[0], .72, -.30); clapp('win', b, (0, 4, 6, 8, 12, 14) if not end else [i for i, k in enumerate(BAKK[b - 14]) if k == 'x'], .34); play('win', 'talmbat', b, 'g.g...g.g.g...g.' if not end else '', .5, .2)
    # women and men answer the leader: two notes, no words
    PV = [mouth.say(t, v, 1.0, 'fr') for v in '01237' for t in ('Éééé !', 'Oooh !')]
    def choir(b, q, m, d, vowel, g):
        n = int(d * s.st / .005)
        for i in range(18): f = hz(m + (-12 if i % 9 == 8 else 0) + r.normal(0, .22)) * 2 ** ((-1.2 * np.exp(-np.arange(n + 2) / 10) + .25 * np.sin(np.arange(n + 2) * .17 + i)) / 12); x = rap.sing(PV[(i % 5) * 2 + vowel], d * s.st, f, r) * 1.0; P('win', ends(x, .03, .06), b, q, g * r.uniform(.6, 1), r.uniform(-.8, .8), abs(r.normal(0, .014)))
    for b in (1, 5, 9): choir(b, 0, 69, 5, 0, .035); choir(b, 6, 72, 3, 0, .035); choir(b, 10, 67, 6, 1, .035)
    for b in (3, 7, 11): choir(b, 0, 72, 5, 0, .035); choir(b, 6, 74, 3, 0, .035); choir(b, 10, 69, 6, 1, .035)
    A = arena(r); near = ir(.35, r, 7000, 200, .004, 9); L = {}
    for k in ('wait', 'fight', 'win'): x = s.bus[k]; x = comp(x, -12, 3, .006, .09, 2); L[k] = s.close(x + .10 * conv(x, near) + .13 * conv(x, A))
    want = {'wait': [-15, -7, -6, -6.5, -8, -10, -12, -15, -20], 'fight': [-22, -13, -8, -7.5, -8, -8.5, -9, -10, -14], 'win': [-26, -15, -9, -8, -8, -8, -8.5, -9.5, -13.5]}
    return s, {k: master(open_(v, 1.2, .25), want[k], l, 2, 1.3, 10) for (k, v), l in zip(L.items(), (-17, -17, -18.5))}
# ---- the crowd: ten voices of the machine become some thousand people
def crowd(mouth):
    r = np.random.default_rng(77); C = {'a': [], 'o': [], 'e': []}
    for v in range(10):
        for k, t in (('a', 'Aaaah !'), ('o', 'Ooooh !'), ('e', 'Ouééé !')):
            x = mouth.say(t, str(v), 1.0, 'fr'); lo = 190 if v < 5 else 120
            for j in range(3): d = r.uniform(1.1, 2.6); u = np.linspace(0, 1, int(d / .005) + 2); p = lo * r.uniform(1.25, 2.1) * (1 + .22 * np.sin(np.pi * np.clip(u * 1.25, 0, 1)) - .25 * u ** 2) * (1 + .008 * np.sin(u * d * 35 + j)); C[k].append(ends(rap.sing(x, d, p, r, .18), .08, .35))
    TALK = [mouth.say(t, str(v), 1.05, 'fr') for v in range(10) for t in ('Regarde, regarde, il arrive ! Il est là !', 'Non, non, attends, tu vas voir, il est très fort.', 'Pousse-toi un peu, je ne vois rien du tout !')]; A = arena(r); far = ir(2.6, r, 3000, 160, .09, 8, .3)
    def crowdy(n, L): return np.zeros((2, n)), n
    def add(o, x, at, g, p, ring):
        i = int(at * R); n = o.shape[1]; q = np.arange(i, i + len(x)); q, x = (q % n, x) if ring else (q[q < n], x[:max(0, n - i)]); o[0, q] += x * g * np.sqrt(1 - p); o[1, q] += x * g * np.sqrt(p)
    def some(o, src, n, when, g, ring, lo=.82, hi=1.22):
        for _ in range(n): x = src[r.integers(len(src))]; k = r.uniform(lo, hi); add(o, speed(x, np.arange(int(len(x) / k) - 2) * k), when(), g * r.uniform(.25, 1) ** 1.6, r.random(), ring)
    def whistle(): d = r.uniform(.25, .9); u = T(d); f = r.uniform(1900, 3000) * (1 + .22 * np.sin(np.pi * u / d) * r.choice([-1, 1])); return ends(np.sin(TAU * np.cumsum(f) / R) + .12 * spec(r.normal(0, 1, len(u)), band(2600, .5)), .03, .06)
    def horn(d): u = T(d); f = hz(58 + r.normal(0, .35)) * (1 + .01 * np.sin(TAU * r.uniform(3, 6) * u)) * (1 - .06 * np.exp(-u / .06)); p = TAU * np.cumsum(f) / R; return ends(norm(sum(np.sin(k * p) / k ** .6 / np.sqrt(1 + (k * 233 / 1500) ** 4) for k in range(1, 14))), .05, .09)
    def bed(o, g, ring):  # behind them those one cannot tell apart any more
        n = o.shape[1]; z = np.array([r.normal(0, 1, n) for _ in range(2)]); F = np.fft.rfft(z); f = np.fft.rfftfreq(n, 1 / R); return o + g * np.fft.irfft(F * (band(560, .8)(f) + .5 * band(1250, .7)(f) + .12 * band(2900, .6)(f)), n)
    def room(o, ring):
        n = o.shape[1]; H = A + .5 * np.pad(far, ((0, 0), (0, max(0, A.shape[1] - far.shape[1]))))[:, :A.shape[1]]
        w = np.fft.irfft(np.fft.rfft(o) * np.fft.rfft(H, n) if ring else np.fft.rfft(o, 2 * n) * np.fft.rfft(H, 2 * n), n if ring else 2 * n)[:, :n]; return spec(o, low(7500, 1)) * .75 + .22 * w if not ring else o * .75 + .22 * w
    out = {}; want = [-34, -22, -10, -6, -5, -7.5, -11, -17, -26]
    for name, d in (('calm', 15), ('excited', 14)):
        n = int(d * R); o = np.zeros((2, n)); e = lambda: r.random() * d
        if name == 'calm': some(o, TALK, 260, e, .30, 1, .80, 1.25); some(o, C['e'], 26, e, .22, 1); some(o, C['a'], 14, e, .18, 1); [add(o, whistle(), e(), .10, r.random(), 1) for _ in range(5)]; o = bed(o, .10, 1); lv = -23
        else: some(o, C['e'], 420, e, .5, 1); some(o, C['a'], 420, e, .5, 1); some(o, C['o'], 160, e, .4, 1); some(o, TALK, 120, e, .4, 1, .95, 1.4); [add(o, whistle(), e(), .32, r.random(), 1) for _ in range(34)]; [add(o, horn(r.uniform(.4, 1.8)), e(), .28, r.random(), 1) for _ in range(22)]; o = bed(o, .32, 1); lv = -18
        o = room(o, 1); o = np.concatenate([o] * 3, 1); o = master(o, want, lv, 1.6, 1.1, 10)[:, n:]; out[name] = o[:, :n + int(.4 * R)]
    n = int(3.4 * R); o = np.zeros((2, n)); t0 = lambda: np.clip(.06 + abs(r.normal(0, .13)), 0, 2)
    some(o, C['o'], 520, t0, .7, 0, .8, 1.2); some(o, C['a'], 90, lambda: r.uniform(.1, .9), .4, 0, .8, 1.1); [add(o, whistle(), r.uniform(.6, 1.8), .15, r.random(), 0) for _ in range(4)]; u = T(3.4)[:n]; o = bed(np.zeros_like(o), .5, 0) * np.interp(u, [0, .18, .6, 1.5, 3.2], [0, 1, .8, .3, 0]) + o * np.interp(u, [0, 1.4, 3.3], [1, .8, 0]); out['ooh'] = ends(master(room(o, 0), want, -15, 1.6, 1.2, 10), .01, .3)
    n = int(7.5 * R); u = np.arange(n) / R; o = np.zeros((2, n)); w = lambda: min(5.5, .04 + r.exponential(.10) if r.random() < .5 else r.uniform(.1, 5.2))
    some(o, C['a'], 900, w, .7, 0, .85, 1.35); some(o, C['e'], 700, w, .7, 0, .85, 1.35); [add(o, whistle(), r.uniform(.4, 5.5), .5, r.random(), 0) for _ in range(40)]; [add(o, horn(r.uniform(.6, 2.2)), r.uniform(.3, 4.8), .5, r.random(), 0) for _ in range(20)]
    o = (bed(np.zeros_like(o), .9, 0) + o) * np.interp(u, [0, .05, .35, 3.5, 7.4], [0, .5, 1, .8, 0]); out['roar'] = ends(master(room(o, 0), want, -13.5, 1.8, 1.3, 10), .004, .6); return out, {'calm': [.2, 15.2], 'excited': [.2, 14.2]}

# ---- out of the studio
def wav(p, x): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', str(x.shape[0]), '-i', '-', '-c:a', 'pcm_s16le', p], input=np.ascontiguousarray(x.T.astype(np.float32)).tobytes(), check=True)
def mp3(x, rate):
    with tempfile.TemporaryDirectory() as d: wav(d + '/a.wav', x); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d + '/a.wav', '-c:a', 'libmp3lame', '-b:a', rate, '-ac', str(x.shape[0]), '-compression_level', '0', d + '/b.mp3'], check=True); return base64.b64encode(open(d + '/b.mp3', 'rb').read()).decode()
def save(name, s, L, rates, **more):  # one file for the game: {bpm, bar, loop: [from, to], layers: {name: mp3 as text}}
    J = {'bpm': round(240 / s.b, 3), 'bar': round(s.b, 6), 'loop': s.loop(), **more, 'layers': {k: mp3(v if rates.get(k, '')[-1:] != 'm' else v.mean(0, keepdims=True), rates[k].rstrip('m')) for k, v in L.items()}}; p = os.path.join(DATA, f'music-{name}.json'); json.dump(J, open(p, 'w'), separators=(',', ':')); print(name, {k: len(v) // 1024 for k, v in J['layers'].items()}, 'KB as text,', os.path.getsize(p) // 1024, 'KB')
SONGS = {}
def main():
    out, model = sys.argv[1:3]; os.makedirs(out, exist_ok=True); m = rap.Mouth(model, os.path.join(os.environ.get('TMPDIR', '/tmp'), 'starfall-rap'))
    for n in sys.argv[3:] or list(SONGS):
        s, L, rates, play = SONGS[n](m); 
        for k, v in L.items(): wav(f'{out}/{n}-{k}.wav', v)
        for k, v in play.items(): wav(f'{out}/{n}={k}.wav', v)
        json.dump({'loop': s.loop(), 'bar': s.b, 'intro': s.I, 'bars': s.N, 'swing': s.sw, 'hits': {k: sorted(v) for k, v in s.hits.items()}, 'notes': s.notes, 'lates': getattr(s, 'lates', []), **getattr(s, 'more', {})}, open(f'{out}/{n}.meta', 'w')); save(n, s, L, rates, **getattr(s, 'more', {}))
def full(L, *names, g=None):  # the layers together, as the game plays them, through one more limiter
    x = sum(L[k] * (g or {}).get(k, 1) for k in names); return limit(x * db(-14 - loud(x)), .89)
def _tokyo(m): s, L = tokyo(m); return s, L, {'beat': '80k', 'voice': '32km'}, {'voice': full(L, 'beat', 'voice', g={'beat': .84}), 'instrumental': full(L, 'beat')}
def _newyork(m): s, L = newyork(m); return s, L, {'beat': '80k', 'voice': '32km'}, {'voice': full(L, 'beat', 'voice', g={'beat': .84}), 'instrumental': full(L, 'beat')}
def _sewer(m): s, L = sewer(); return s, L, {'base': '80k', 'last': '56k'}, {'rounds 1 and 2': full(L, 'base'), 'last round': full(L, 'base', 'last')}
def _laamb(m):
    s, L = laamb(m); C, loops = crowd(m); s.more = {'loops': loops, 'once': ['ooh', 'roar']}; q = lambda *k: limit(sum(L[i] for i in k), .89); d = q('wait', 'fight', 'win'); e = C['excited'][:, :int(14 * R)]; e = np.concatenate([e] * 3, 1)[:, :d.shape[1]]
    return s, {**L, **C}, {'wait': '56k', 'fight': '72k', 'win': '64k', 'calm': '48k', 'excited': '56k', 'ooh': '56k', 'roar': '56k'}, {'1 waiting': q('wait'), '2 fight': q('wait', 'fight'), '3 victory': d, 'with the crowd': limit(d * .8 + e[:, :d.shape[1]] * .8 if e.shape[1] == d.shape[1] else d, .89)}
SONGS.update(tokyo=_tokyo, newyork=_newyork, sewer=_sewer, laamb=_laamb)
if __name__ == '__main__': main()
