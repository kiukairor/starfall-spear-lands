#!/usr/bin/env python3
"""Finds usable single notes in a set of recordings of singers (VocalSet, CC BY 4.0, see assets/CREDITS.md).
   singers.py FOLDER OUT.json [I N]        Needs ffmpeg, numpy and scipy.
For each file: the pitch every 10 ms, then every stretch of at least 0.9 s that stays on one note."""
import sys, os, json, glob, re, subprocess, time
import numpy as np
SR = 32000
def load(f, hp=70):
    from scipy.signal import butter, sosfiltfilt
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32).astype(np.float64)
    return sosfiltfilt(butter(2, hp, 'high', fs=SR, output='sos'), x) if len(x) > 2000 else x
def track(x, lo=65, hi=1100):
    """Pitch by normalised autocorrelation of 48 ms windows, every 10 ms. Returns midi numbers, 0 where unvoiced."""
    from scipy.signal import resample_poly
    y = resample_poly(x, 1, 2); sr = SR // 2; w = int(0.048 * sr); hop = sr // 100; n = max(0, (len(y) - 2 * w) // hop); out = np.zeros(n); lev = np.zeros(n)
    a, b = int(sr / hi), int(sr / lo)
    for i in range(n):
        s = y[i * hop:i * hop + 2 * w]; e = float(np.sqrt((s[:w] ** 2).mean())); lev[i] = e
        if e < 1e-3: continue
        F = np.fft.rfft(s, 4 * w); G = np.fft.rfft(s[:w], 4 * w); c = np.fft.irfft(F * np.conj(G))[:b + 2]; q = np.concatenate([[0], np.cumsum(s ** 2)]); m = q[w:w + b + 2] - q[:b + 2]; r = c / (np.sqrt(m * m[0]) + 1e-12)
        k = r[a:b]; top = k.max()
        if top < 0.8: continue
        j = a + int(np.argmax(k > top * 0.93)); 
        while j < b and r[j + 1] > r[j]: j += 1
        d = 0.5 * (r[j - 1] - r[j + 1]) / (r[j - 1] - 2 * r[j] + r[j + 1] - 1e-12); out[i] = 69 + 12 * np.log2(sr / (j + np.clip(d, -1, 1)) / 440)
    return out, lev
def notes(f):
    x = load(f)
    if len(x) < SR: return []
    p, e = track(x); found = []; i = 0; n = len(p)
    while i < n:
        if p[i] == 0: i += 1; continue
        j = i + 1; vals = [p[i]]
        while j < n and p[j] > 0 and abs(p[j] - np.median(vals[-60:])) < 0.95: vals.append(p[j]); j += 1
        if j - i >= 90:
            v = np.array(vals); k = slice(15, len(v) - 10); m = float(np.median(v[k])); drift = float(np.abs(np.median(v[k][:30]) - np.median(v[k][-30:]))); lv = e[i:j][k]
            if drift < 0.35 and lv.min() > lv.max() * 0.12: found.append({'f': os.path.relpath(f, sys.argv[1]), 'a': round((i + 15) / 100, 2), 'b': round((j - 10) / 100, 2), 'p': round(m, 3), 'vib': round(float(np.std(v[k])), 3), 'lev': round(float(np.sqrt((lv ** 2).mean())), 4)})
        i = j
    return found
if __name__ == '__main__':
    files = [f for f in sorted(glob.glob(sys.argv[1] + '/**/*.wav', recursive=True)) if not re.search(r'spoken|lip_trill|trill|trillo|vocal_fry|inhaled|excerpts|fast_|/\._|messa|belt|__MACOSX', f) and re.search(r'_[aou]\.wav$', f)] # only the vowels the choir sings
    if len(sys.argv) > 4: files = files[int(sys.argv[3])::int(sys.argv[4])] # part I of N, for several processes; put the lists together afterwards
    res = []; t0 = time.time()
    for i, f in enumerate(files): # one process: the machine is shared
        res += notes(f)
        if i % 50 == 49: print(i + 1, 'of', len(files), round(time.time() - t0), 's', len(res), 'notes', flush=True)
    json.dump(res, open(sys.argv[2], 'w')); print(len(files), 'files,', len(res), 'notes,', round(sum(q['b'] - q['a'] for q in res)), 's')
