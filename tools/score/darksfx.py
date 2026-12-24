#!/usr/bin/env python3
"""darksfx.py FILE.f32 'name;name;...': each sound of a dark: render. Loudest 0.4 s, peak, length above -60 dB of its peak, and where its energy lies."""
import sys, numpy as np
from scipy.signal import butter, sosfilt
from measure import kweight, blocks, lufs, SR, BANDS
x = np.fromfile(sys.argv[1], np.float32).reshape(-1, 2).astype(float); k = kweight(x); small = kweight(sosfilt(butter(4, 200, 'high', fs=SR, output='sos'), x, axis=0)) # what a laptop's loudspeaker leaves of it
for i, n in enumerate(sys.argv[2].split(';')):
    a, b = int((0.45 + 8 * i) * SR), int((8.4 + 8 * i) * SR); s = x[a:b]; pk = np.abs(s).max()
    if pk < 1e-5: print(f'{n:22s} SILENT'); continue
    z = blocks(k[a:b], 0.4, 0.05)[1]; y = blocks(small[a:b], 0.4, 0.05)[1]; e = np.sqrt(np.convolve((s ** 2).sum(1), np.ones(882) / 882, 'same')[::441]); on = np.nonzero(e > e.max() * 0.01)[0]; m = s.mean(1); P = np.abs(np.fft.rfft(m)) ** 2; f = np.fft.rfftfreq(len(m), 1 / SR); t = P[f > 18].sum()
    print(f'{n:22s} {lufs(z).max():6.1f} LUFS, small speaker {lufs(y).max():6.1f}  peak {20*np.log10(pk):6.1f}  {on[-1]/100:4.1f} s |' + ' '.join('%4.0f' % (10 * np.log10(P[(f >= p) & (f < q)].sum() / t + 1e-9)) for p, q in BANDS) + f' | on both sides {np.corrcoef(s[:, 0], s[:, 1])[0, 1]:.2f}')
