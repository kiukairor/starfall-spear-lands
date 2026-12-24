#!/usr/bin/env python3
"""Builds assets/orchestra13.js: what the music of Earth needs besides the two boxes there are: the bells of the town and the one record.
   orchestra13.py RECORD.wav RECORD.wav.json OUT.js [KEEP_DIR]
The bells are computed, not recorded: every bell is a set of tones that swing on their own, each split into two that beat slowly against
each other (no bell is quite round), and the noise of what struck it. The record comes from record13.py."""
import sys, os, json, base64, subprocess, tempfile
import numpy as np
from scipy.signal import butter, sosfilt
SR = 32000; REC, INFO, OUT = sys.argv[1:4]; KEEP = sys.argv[4] if len(sys.argv) > 4 else None; rng = np.random.default_rng(108)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def mp3(x, kb, rate=SR):
    with tempfile.TemporaryDirectory() as d:
        (np.clip(x, -1, 1) * 32767).astype('<i2').tofile(f'{d}/a.raw'); subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', f'{d}/a.raw', '-ar', str(rate), '-c:a', 'libmp3lame', '-b:a', f'{kb}k', '-write_xing', '0', '-id3v2_version', '0', '-map_metadata', '-1', '-fflags', '+bitexact', f'{d}/a.mp3'], check=True); return open(f'{d}/a.mp3', 'rb').read()
def noise(n, lo, hi, d): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), rng.normal(0, 1, n)) * np.exp(-np.arange(n) / SR / d)
def bell(m, secs, tones, beat, strike, metal=0.0):
    """tones: [times the note, loudness, seconds until it is 60 dB down]; beat: how far the twins are apart, in Hz; strike: [low, high, seconds, loudness] of the blow"""
    n = int(secs * SR); t = np.arange(n) / SR; x = np.zeros(n); f0 = hz(m)
    for r, a, d in tones:
        f = f0 * r; split = beat * (0.6 + 0.8 * rng.random()) * (1 + 0.25 * np.log2(max(r, 1))); w = np.exp(-6.91 * t / d) * np.minimum(1, t / (0.0012 + 0.25 / f)); p, q = rng.uniform(0, 2 * np.pi, 2); k = rng.uniform(0.35, 0.75)
        if f * 1.02 < SR / 2.1: x += a * w * (np.sin(2 * np.pi * (f - split / 2) * t + p) + k * np.sin(2 * np.pi * (f + split / 2) * t + q))
    x /= np.abs(x).max(); y = noise(n, *strike[:3]); y /= np.abs(y).max(); z = np.zeros(n) # iron on bronze: for a twentieth of a second the whole rim rattles, on no pitch at all
    if metal:
        for f in np.exp(rng.uniform(np.log(max(1500, 7 * f0)), np.log(9500), 34)): z += rng.uniform(0.4, 1) * np.exp(-6.91 * t / rng.uniform(0.05, 0.16)) * np.sin(2 * np.pi * f * t + rng.uniform(0, 6.3))
        z /= np.abs(z).max()
    return x + strike[3] * y + metal * z
# What a cast church bell rings with: hum, prime, minor third, fifth, octave and the seven above, as measured on a real one (the table "actual bell" in
# Fletcher and Rossing, The Physics of Musical Instruments, after Rossing and Perrin 1987). How loud and how long each of them rings is our choice.
RATIO = [0.5, 1.0, 1.183, 1.506, 2.0, 2.514, 2.662, 3.011, 4.166, 5.433, 6.796, 8.215]
LOUD, RING = [0.55, 0.62, 0.55, 0.16, 0.95, 0.26, 0.2, 0.46, 0.34, 0.23, 0.15, 0.1], [14, 10, 8, 4.5, 5.5, 2.6, 2.3, 2.2, 1.4, 0.9, 0.6, 0.42]
def cast(hum=1.0, third=1.0, bright=1.0, long=1.0): return [[q, l * (hum if i == 0 else third if i == 2 else bright if i > 4 else 1), d * long] for i, (q, l, d) in enumerate(zip(RATIO, LOUD, RING))]
out, total = {}, 0
def emit(name, m, x, kb=64):
    global total; n = len(x); fo = int(0.3 * n); x = x.copy(); x[-fo:] *= np.linspace(1, 0, fo) ** 2; x *= 0.9 / np.abs(x).max(); w = int(0.4 * SR); c = np.concatenate([[0], np.cumsum(x * x)]); lv = np.sqrt((c[w:] - c[:-w]).max() / w); d = mp3(x, kb); out[name] = {'k': 'shot', 'n': [{'r': m, 'g': round(0.16 / lv, 3), 'd': base64.b64encode(d).decode()}]}; total += len(d)
    if KEEP: (np.clip(x, -1, 1) * 32767).astype('<i2').tofile(f'{KEEP}/{name}.raw')
    print(f'{name:9s} note {m} {hz(m):6.1f} Hz {n/SR:4.1f}s {len(d)/1000:5.1f} kB gain {0.16/lv:.2f}')
# Haru's bell: bronze as tall as a person, struck from outside with a beam. No clang, a long breath that comes and goes. C.
emit('bharu', 36, bell(36, 12.5, [[1, 0.9, 22], [2.02, 0.75, 13], [2.76, 0.5, 9], [3.42, 0.22, 6], [3.98, 0.34, 5.5], [4.87, 0.16, 3.5], [5.4, 0.2, 3], [6.61, 0.1, 1.9], [7.9, 0.08, 1.3], [9.6, 0.05, 0.8]], 0.34, [110, 520, 0.05, 0.6], 0.05))
emit('bcath', 48, bell(48, 9.0, cast(1.1, 0.8, 0.8, 1.0), 0.42, [900, 3200, 0.012, 0.2], 0.3))
emit('bfog', 62, bell(62, 5.5, cast(0.4, 0.9, 0.75, 0.55), 0.7, [1400, 4800, 0.008, 0.24], 0.34))
emit('bship', 81, bell(81, 2.8, [[1, 0.8, 3.2], [1.5, 0.12, 1.4], [2.0, 0.55, 2.1], [2.74, 0.4, 1.4], [3.76, 0.28, 0.9], [5.1, 0.2, 0.55], [6.9, 0.12, 0.3]], 1.6, [2500, 9000, 0.006, 0.26], 0.3))
emit('bchapel', 77, bell(77, 3.6, cast(0.7, 0.9, 1.0, 0.36), 2.6, [2000, 8000, 0.007, 0.24], 0.32))
# The great hand of the station clock moves one minute: something lets go, and nine hundredths of a second later four metres of iron arrive.
n = int(3.4 * SR); t = np.arange(n) / SR; x = 0.32 * noise(n, 1600, 6500, 0.0022); j = int(0.09 * SR); y = np.zeros(n)
for f, a, d in ((71, 0.9, 0.9), (112, 1.0, 0.5), (168, 0.75, 0.34), (247, 0.6, 0.24), (389, 0.45, 0.16), (611, 0.34, 0.1), (948, 0.26, 0.07), (1510, 0.2, 0.045), (412, 0.05, 2.6), (967, 0.045, 2.2), (1543, 0.03, 1.8), (2310, 0.018, 1.2)): y += a * np.exp(-6.91 * t / d) * np.sin(2 * np.pi * f * t + rng.uniform(0, 0.6))
y = y / np.abs(y).max() + 0.7 * noise(n, 700, 3600, 0.005); x[j:] += y[:n - j]; emit('hand', 60, x)
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', REC, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; rec = np.frombuffer(raw, np.float32).astype(np.float64); d = mp3(rec, 48, 22050); total += len(d); info = json.load(open(INFO)); out['record'] = {k: round(v, 5) for k, v in info.items()} | {'d': base64.b64encode(d).decode()}
print(f'record {len(rec)/SR:.1f} s, {len(d)/1000:.0f} kB')
with open(OUT, 'w') as f: f.write('// Generated by tools/score/orchestra13.py, loaded by js/score13.js: the bells of the town (computed) and one old record, as base64 MP3.\n// The record is played by single notes from VSCO 2 Community Edition and the Versilian Community Sample Library (both CC0) and made old by tools/score/record13.py.\nwindow.ORCHESTRA13 = ' + json.dumps(out, separators=(',', ':')) + ';\n')
print(f'file {os.path.getsize(OUT)/1e6:.2f} MB')
