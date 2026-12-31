#!/usr/bin/env python3
"""Nobody who builds this can hear it, so it is measured.   python3 measure.py OUT_FOLDER [name ...]     (OUT_FOLDER: what music.py filled)
   loudness and peaks (ffmpeg ebur128), strength by octave, how flat or alive (crest), stereo, the seam of the loop, the drums against the grid, the notes against the key, and a picture of each mix"""
import sys, os, re, json, subprocess, numpy as np
R = 44100; D = sys.argv[1]; KEYS = {'tokyo': ('D miyako-bushi', [2, 3, 7, 9, 10]), 'newyork': ('C minor, dorian', [0, 2, 3, 5, 7, 9, 10]), 'sewer': ('C minor with a flat second and fifth', [0, 1, 3, 5, 6, 7, 8, 10]),
  'tour-limoges': ('A minor', [9, 11, 0, 2, 4, 5, 7, 8]), 'tour-china': ('D, five notes, and G in the bass', [2, 4, 6, 9, 11, 7]), 'tour-japan': ('D minor', [2, 4, 5, 7, 9, 10, 0, 1]), 'tour-georgia': ('G major', [7, 9, 11, 0, 2, 4, 6]), 'tour-senegal': ('A minor, natural', [9, 11, 0, 2, 4, 5, 7]), 'tour-space': ('D minor', [2, 4, 5, 7, 9, 10, 0])}
def read(p): return np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', p, '-ar', str(R), '-ac', '2', '-f', 'f32le', '-']), np.float32).reshape(-1, 2).T.astype(float)
def picture(x, p, bar=0, off=0):
    from PIL import Image, ImageDraw
    n, W, H = 4096, 1500, 330; w = np.hanning(n); X = np.pad(x.mean(0), (n // 2, n)); C = np.linspace(0, x.shape[1] - 1, W).astype(int); S = np.abs(np.fft.rfft(np.stack([X[c:c + n] * w for c in C]), axis=1)); f = np.geomspace(35, 16000, H)[::-1]; G = 20 * np.log10(np.stack([np.interp(f, np.fft.rfftfreq(n, 1 / R), s) for s in S], 1) + 1e-6) + np.log2(f / 500)[:, None] * 3; G = np.clip((G - G.max() + 62) / 62, 0, 1); im = np.stack([np.clip(G * 1.7, 0, 1), np.clip(G * 1.9 - .55, 0, 1), np.clip(.25 * G + (G > .85) * .6, 0, 1)], 2); im = Image.fromarray((im * 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    for q in (60, 150, 500, 2000, 8000): y = int(np.argmin(np.abs(f - q))); d.line((0, y, 8, y), fill='white'); d.text((11, y - 5), str(q), fill='white')
    e = 0
    while bar and e * 4 * bar < x.shape[1] / R: X0 = e * 4 * bar + off; e += 1; X0 = X0 * R / x.shape[1] * W; d.line((X0, 0, X0, 9), fill='white')
    im.save(p)
def report(name):
    m = json.load(open(f'{D}/{name}.meta'))
    for f in sorted(os.listdir(D)):
        if not re.match(re.escape(name) + r'[-=].*\.wav$', f): continue
        x = read(f'{D}/{f}'); e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f'{D}/{f}', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary')[1]; g = lambda k: re.search(k + r':\s+(-?[\d.inf]+)', e)[1]
        P = np.abs(np.fft.rfft(x, 2 ** 22)) ** 2; P = P.sum(0); q = np.fft.rfftfreq(2 ** 22, 1 / R); b = [30, 60, 120, 250, 500, 1000, 2000, 4000, 8000, 16000]; o = [10 * np.log10(P[(q >= a) & (q < c)].sum() / P.sum() + 1e-9) for a, c in zip(b, b[1:])]; mid, side = (x[0] + x[1]) / 2, (x[0] - x[1]) / 2
        a, c = (round(v * R) for v in m.get('loops', {}).get(f[len(name) + 1:-4], m['loop'])); c = c if c + R // 10 <= x.shape[1] else a  # a sound without a loop
        seam = 'no loop'
        if c > a: j = np.abs(np.diff(np.concatenate([x[:, c - 40:c], x[:, a:a + 40]], 1))).max(); u = np.abs(np.diff(x[:, a:c])).mean(); same = np.sqrt(((x[:, c:c + R // 10] - x[:, a:a + R // 10]) ** 2).mean() / ((x[:, a:a + R // 10] ** 2).mean() + 1e-12)); seam = f'seam: step {j:.3f} (usual step {u:.3f}), the music behind the end differs from the music behind the beginning by {20 * np.log10(same + 1e-6):.0f} dB'
        print(f'{f}: {x.shape[1] / R:.1f} s, {g("I")} LUFS, range {g("LRA")}, true peak {g("Peak")} dB, samples at the top {int((np.abs(x) > .999).sum())}, crest {20 * np.log10(np.abs(x).max() / np.sqrt((x ** 2).mean())):.1f} dB\n   above 150 Hz: {100 * P[q > 150].sum() / P.sum():.0f} %   octaves from 30: ' + ' '.join(f'{v:.0f}' for v in o) + f'   side/mid {10 * np.log10((side ** 2).mean() / (mid ** 2).mean() + 1e-9):.0f} dB\n   {seam}'); picture(x, f'{D}/{f[:-4]}.png', m['bar'], m['intro'] * m['bar'])
    # drums: the moment of each hit in the finished mix against the grid
    full = next((f for f in sorted(os.listdir(D), key=lambda f: 'instr' not in f) if f.startswith(name + '=') and f.endswith('.wav')), None)
    if full and m['hits'].get('snare'):
        x = read(f'{D}/{full}').mean(0); X = np.fft.rfft(x, 2 ** 22); q = np.fft.rfftfreq(2 ** 22, 1 / R)
        for k, (lo, hi) in (('snare', (1500, 9000)),):
            y = np.abs(np.fft.irfft(X * ((q > lo) & (q < hi)), 2 ** 22)[:len(x)]); n = 88 if k == 'snare' else 260; y = np.convolve(y, np.ones(n) / n, 'same'); r = []
            for t in m['hits'].get(k, []):
                i = int(t * R); a = max(0, i - 1200); z = y[a:i + 2600]
                if len(z) < 3000: continue
                rise = np.diff(z[::20]); r.append(((a + int(rise.argmax()) * 20) - i) / R * 1000)
            r = np.array(r); print(f'   {k}: {len(r)} hits, the steepest moment is {np.median(r):.1f} ms from the grid (median), spread {np.percentile(np.abs(r - np.median(r)), 90):.1f} ms')
    if name in KEYS and m['notes']:
        K = KEYS[name]; bad = [n for n in m['notes'] if n[1] % 12 not in K[1]]; x = read(f'{D}/{full}').mean(0); n = 16384; S = np.abs(np.fft.rfft(np.stack([x[i:i + n] * np.hanning(n) for i in range(0, len(x) - n, n)]), axis=1)) ** 2; f = np.fft.rfftfreq(n, 1 / R); c = np.zeros(12); s = (f > 110) & (f < 1500); np.add.at(c, np.round(69 + 12 * np.log2(f[s] / 440)).astype(int) % 12, S[:, s].sum(0)); print(f'   key: {K[0]}; {len(bad)} of {len(m["notes"])} written notes outside; strength on the notes of the key {100 * c[K[1]].sum() / c.sum():.0f} % ({100 * len(K[1]) / 12:.0f} % would be chance)')
    if m['lates']: l = np.array(m['lates']); print(f'   voice: {len(l)} syllables measured, mean distance from the grid {np.abs(l).mean():.1f} ms, median {np.median(np.abs(l)):.1f}, 90 % within {np.percentile(np.abs(l), 90):.0f}, worst {np.abs(l).max():.0f}; {100 * (np.abs(l) <= 25).mean():.0f} % within 25 ms')
for n in sys.argv[2:] or sorted({f[:-5] for f in os.listdir(D) if f.endswith('.meta')}): report(n)
