#!/usr/bin/env python3
"""strokes.py FILE.f32 name,name,...   : how far each heard stroke is from the written half-second grid.  With --sfx: loudness of each effect."""
import sys, numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0]); from measure import SR, kweight, blocks, lufs
x = np.fromfile(sys.argv[1], np.float32).reshape(-1, 2).astype(float); names = sys.argv[2].split(',')
if '--sfx' in sys.argv:
    k = kweight(x)
    for i, n in enumerate(names):
        a = int((0.5 + i * 2.5) * SR); t, z = blocks(k[a:a + int(2.4 * SR)], 0.4, 0.05); print(f'{n:10s} loudest 0.4 s {lufs(z).max():6.1f} LUFS, peak {20*np.log10(np.abs(x[a:a+int(2.4*SR)]).max()+1e-9):6.1f} dBFS')
    sys.exit()
m = np.abs(x).max(1); w = int(0.002 * SR); e = np.sqrt(np.convolve(m ** 2, np.ones(w) / w, 'same')); every = []
for i, n in enumerate(names):
    d = []
    for b in range(12):
        t = 0.2 + i * 6 + b * 0.5; a = int((t - 0.04) * SR); s = e[a:a + int(0.13 * SR)]; base = s[:int(0.02 * SR)].max(); pk = s.max(); th = base + 0.25 * (pk - base); d.append((np.argmax(s > th) / SR - 0.04) * 1000)
    every += d; print(f'{n:12s} median {np.median(d):+5.1f} ms, from {min(d):+5.1f} to {max(d):+5.1f}')
print(f'all: median {np.median(every):+.1f} ms, worst {max(every, key=abs):+.1f} ms')
