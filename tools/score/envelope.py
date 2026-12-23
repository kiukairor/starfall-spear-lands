#!/usr/bin/env python3
"""envelope.py FILE.f32 ... : loudness (LUFS, 0.4 s) once a second, and the highest peak."""
import sys, numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0]); from measure import SR, kweight, blocks, lufs
for fn in sys.argv[1:]:
    x = np.fromfile(fn, np.float32).reshape(-1, 2).astype(float); t, z = blocks(kweight(x), 0.4, 0.5); l = lufs(z)
    print(fn.rsplit('/', 1)[-1], 'peak %.1f dBFS' % (20 * np.log10(np.abs(x).max() + 1e-9))); print('  ' + ' '.join(f'{int(a)}:{v:.0f}' for a, v in zip(t, l) if a == int(a)))
