#!/usr/bin/env python3
"""Measures the files written by render.js: loudness, peaks, silence, balance, harmony and timing.
   measure.py SCORE.json FILE.f32 ...      (SCORE.json from: JSON_OUT=SCORE.json node check.js)"""
import sys, json, os, re
import numpy as np
from scipy.signal import lfilter, resample_poly, stft
SR = 44100
def kweight(x):  # ITU-R BS.1770, coefficients worked out for this sample rate
    f0, G, Q = 1681.974450955533, 3.999843853973347, 0.7071752369554196
    K = np.tan(np.pi * f0 / SR); Vh = 10 ** (G / 20); Vb = Vh ** 0.4996667741545416; a0 = 1 + K / Q + K * K
    x = lfilter([(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0], x, axis=0)
    f0, Q = 38.13547087602444, 0.5003270373238773; K = np.tan(np.pi * f0 / SR); a0 = 1 + K / Q + K * K
    return lfilter([1, -2, 1], [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0], x, axis=0)
def blocks(x, secs, hop):
    n, h = int(secs * SR), int(hop * SR); c = np.concatenate([[0], np.cumsum((x ** 2).sum(1))]); i = np.arange(0, max(1, len(x) - n + 1), h); return i / SR, (c[np.minimum(i + n, len(x))] - c[i]) / n
def lufs(z): return -0.691 + 10 * np.log10(np.maximum(z, 1e-12))
def integrated(z):
    g = z[lufs(z) > -70]
    if not len(g): return -99.0
    g = g[lufs(g) > lufs(g.mean()) - 10]; return float(lufs(g.mean()))
BANDS = [(20, 60), (60, 120), (120, 250), (250, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 16000)]
def balance(m):
    f = np.fft.rfftfreq(16384, 1 / SR); w = np.hanning(16384); p = np.zeros(len(f)); n = 0
    for i in range(0, len(m) - 16384, 16384 * 2): p += np.abs(np.fft.rfft(m[i:i + 16384] * w)) ** 2; n += 1
    t = p[(f > 20) & (f < 16000)].sum() + 1e-20; return [10 * np.log10(p[(f >= a) & (f < b)].sum() / t + 1e-9) for a, b in BANDS]
def harmony(m, piece, t0=0.2):
    """Energy on the notes of the written chord against the best and the average of the other eleven transpositions."""
    spb = 60 / piece['bpm']; hop = 4096; f, t, Z = stft(m, SR, nperseg=16384, noverlap=16384 - hop, boundary=None); P = np.abs(Z) ** 1.0; t = t
    sel = (f > 70) & (f < 1400); mid = 69 + 12 * np.log2(f[sel] / 440); near = np.abs(mid - np.round(mid)) < 0.35; pc = np.round(mid).astype(int) % 12; A = P[sel]
    right = tot = 0; marg = []
    for h in piece['harmony']:
        a, b = t0 + h['b'] * spb + min(0.35, h['d'] * spb * 0.3), t0 + (h['b'] + h['d']) * spb
        if b - a < 0.6: continue
        k = (t >= a) & (t <= b)
        if not k.any(): continue
        c = np.array([A[(pc == q) & near][:, k].sum() for q in range(12)])
        if c.sum() < 1e-6 or 20 * np.log10(np.sqrt((m[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9) < -62: continue
        want = [(q + piece['tr']) % 12 for q in h['pcs']]; fit = [c[[(q + s) % 12 for q in want]].sum() / c.sum() for s in range(12)]
        tot += 1; right += fit[0] >= max(fit) - 1e-9; marg.append((fit[0], np.mean(fit[1:])))
    return (right, tot, float(np.mean([x[0] for x in marg])), float(np.mean([x[1] for x in marg]))) if tot else (0, 0, 0, 0)
def melody(m, piece, level, t0=0.2):
    """Each long melody note: is its own pitch stronger than the semitones on both sides, and is it in tune (cents)?"""
    spb = 60 / piece['bpm']; N = 65536; f = np.fft.rfftfreq(N, 1 / SR); ok = n = 0; off = []
    for q in piece['lines']:
        if piece['mix'][level][q['lay']] == 0 or q['d'] * spb < 0.7: continue
        a = int((t0 + q['b'] * spb + 0.12) * SR); b = min(int((t0 + (q['b'] + q['d']) * spb) * SR), a + int(1.5 * SR)); x = m[a:b]
        if len(x) < 0.4 * SR or 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9) < -66: continue
        P = np.abs(np.fft.rfft(x * np.hanning(len(x)), N)); F = 440 * 2 ** ((q['n'] - 69) / 12)
        def near(c): return sum(P[(f > h * F * 2 ** ((c - 45) / 1200)) & (f < h * F * 2 ** ((c + 45) / 1200))].max() for h in (1, 2))
        n += 1; ok += near(0) > max(near(-100), near(100)); w = (f > F * 2 ** (-0.6 / 12)) & (f < F * 2 ** (0.6 / 12)); off.append(1200 * np.log2(f[w][np.argmax(P[w])] / F))
    return ok, n, float(np.median(off)) if off else 0.0
def timing(m, times):
    """Offset between written and heard attacks: the attack envelope correlated with the written times."""
    hop = 64; w = 256; f, t, Z = stft(m, SR, nperseg=w, noverlap=w - hop, boundary=None); e = np.log1p(200 * np.abs(Z)).sum(0); d = np.maximum(0, np.diff(e, prepend=e[0])); t = t - w / 2 / SR + hop / SR
    step = hop / SR; lags = np.arange(-0.06, 0.06, step); s = [np.mean(np.interp(np.array(times) + l, t, d)) for l in lags]; k = int(np.argmax(s)); return lags[k] * 1000, s[k] / (np.mean(d) + 1e-9)
def main():
    book = json.load(open(sys.argv[1])); quiet = '--short' in sys.argv
    print('file                 LUFS   loudest 3s  peak dBFS  range  silent s | dB per band 20 60 120 250 500 1k 2k 4k-16k | chords heard as written, energy on them / on others | melody notes at their pitch | attacks: offset ms')
    for fn in [a for a in sys.argv[2:] if a.endswith('.f32')]:
        x = np.fromfile(fn, np.float32).reshape(-1, 2).astype(np.float64); m = x.mean(1); name = os.path.basename(fn)[:-4]
        if not np.isfinite(x).all(): print(name, 'NOT FINITE'); continue
        k = kweight(x); t, z = blocks(k, 0.4, 0.1); ts, zs = blocks(k, 3, 0.5); sh = lufs(zs); up = max(np.abs(resample_poly(x[i:i + SR * 10], 4, 1, axis=0)).max() for i in range(0, len(x), SR * 10))
        live = sh[sh > -60]; rng = np.percentile(live, 95) - np.percentile(live, 10) if len(live) else 0
        row = f'{name:20s} {integrated(z):6.1f}  {sh.max():6.1f}     {20*np.log10(up+1e-9):6.1f}   {rng:5.1f}   {0.1*(lufs(z) < -52).sum():5.1f}    | ' + ' '.join(f'{b:4.0f}' for b in balance(m))
        q = re.match(r'piece-(\w+)-(\d)', name)
        if q and q[1] in book:
            p = book[q[1]]; r, n, a, b = harmony(m, p); row += f' | {r}/{n}, {a*100:.0f}% / {b*100:.0f}%'; r, n, c = melody(m, p, int(q[2])); row += f' | melody {r}/{n}, {c:+.0f} cents'
            on = [0.2 + e['b'] * 60 / p['bpm'] for i, l in enumerate(p['layers']) if p['mix'][int(q[2])][i] > 0 for e in l if e['i'] in ('bassdrum', 'snare', 'tom', 'timpani', 'tick', 'tock', 'piano', 'harp', 'kalimba', 'pulse', 'zither', 'cellispic', 'darbuka', 'marimba') and e['v'] > 0.2]
            on = sorted(set(round(o, 4) for o in on if o < len(m) / SR - 0.3))
            if len(on) > 4: l, s = timing(m, on); row += f' | {l:+.0f} ms ({len(on)} attacks, {s:.1f} x average)'
        print(row)
if __name__ == '__main__': main()
