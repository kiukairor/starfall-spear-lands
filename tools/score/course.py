#!/usr/bin/env python3
"""How a rendered file goes over time: course.py FILE.f32 [STEP seconds]. Loudness (LUFS, momentary) and the share of the deep bass (below 60 Hz) per step."""
import sys, numpy as np
from measure import kweight, blocks, lufs, SR
for f in [a for a in sys.argv[1:] if a.endswith('.f32')]:
    step = float(sys.argv[-1]) if not sys.argv[-1].endswith('.f32') else 2.0
    x = np.fromfile(f, np.float32).reshape(-1, 2).astype(float); k = kweight(x); n = int(step * SR); print(f.split('/')[-1], 'peak %.1f dBFS' % (20 * np.log10(np.abs(x).max())))
    row = []
    for i in range(0, len(x) - n // 2, n):
        m = x[i:i + n].mean(1); P = np.abs(np.fft.rfft(m * np.hanning(len(m)))) ** 2; q = np.fft.rfftfreq(len(m), 1 / SR); row.append('%5.1f:%6.1f/%4.0f' % (i / SR, lufs((k[i:i + n] ** 2).sum(1).mean()), 10 * np.log10(P[(q > 18) & (q < 60)].sum() / (P[q > 18].sum() + 1e-20) + 1e-9)))
    for i in range(0, len(row), 8): print('  ' + '  '.join(row[i:i + 8]))
