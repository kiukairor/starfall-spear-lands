#!/usr/bin/env python3
"""held.py FILE.f32 name,name,... : how steady a 14 second note is. wobble: spread of its loudness; jump: largest step between neighbouring 50 ms."""
import sys, numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0]); from measure import SR
x = np.fromfile(sys.argv[1], np.float32).reshape(-1, 2).astype(float).mean(1)
for i, n in enumerate(sys.argv[2].split(',')):
    s = x[int((0.2 + i * 16 + 1.2) * SR):int((0.2 + i * 16 + 13.5) * SR)]; w = int(0.05 * SR); e = np.array([np.sqrt((s[k:k + 2 * w] ** 2).mean()) for k in range(0, len(s) - 2 * w, w)]); d = 20 * np.log10(e + 1e-9)
    c = np.abs(np.diff(s, 2)); click = c.max() / (np.percentile(c, 99.5) + 1e-9)
    print(f'{n:10s} wobble {np.std(d):4.1f} dB, lowest to highest {d.max()-d.min():4.1f} dB, jump {np.abs(np.diff(d)).max():4.1f} dB, click index {click:4.1f}')
