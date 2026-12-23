#!/usr/bin/env python3
"""Builds assets/orchestra.js from two CC0 sample libraries (see assets/CREDITS.md). Needs ffmpeg, numpy and scipy.
   orchestra.py VSCO_DIR VCSL_DIR OUT.js
Each note is trimmed to its start, tuned (the measured pitch is stored), levelled, cut or given a loop, and written as mono
MP3 at 32 kHz. js/score.js blends the loop ends after decoding, so the padding that MP3 adds does not matter."""
import sys, os, json, base64, subprocess, tempfile, glob
import numpy as np
from scipy.signal import butter, sosfiltfilt, resample_poly
SR = 32000
V, C, OUT = sys.argv[1:4]
NAMES = {'C': 0, 'C#': 1, 'D': 2, 'D#': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'G#': 8, 'A': 9, 'A#': 10, 'B': 11}
def midi(n): return 12 * (int(n[-1]) + 2) + NAMES[n[:-1]]  # these libraries call middle C "C3"

# name: (kind, seconds, kbit/s, [(file, note), ...]); kind: loop, or shot
S = {}
def add(name, kind, secs, kb, files): S[name] = (kind, secs, kb, files)
vs = lambda pat, notes: [(f'{V}/' + pat.replace('@', n), midi(n)) for n in notes]
vc = lambda pat, notes: [(f'{C}/' + pat.replace('@', n).replace('#', '#'), midi(n)) for n in notes]
org = lambda pat, first, key, ks: [(f'{V}/' + pat % (first + k - key), k) for k in ks]
add('organ', 'loop', 3.0, 64, org('Keys/Organ/Loud/Rode_Man3Open_%02d.wav', 1, 36, [36, 42, 48, 54, 60, 66, 72, 78]))
add('organq', 'loop', 3.0, 64, org('Keys/Organ/Quiet/NT5_Man3Quiet_%d_rr1.wav', 122, 36, [42, 48, 54, 60, 66, 72, 78]))
add('pedal', 'loop', 3.2, 64, org('Keys/Organ/Loud/Rode_Pedal_%02d.wav', 1, 36, [36, 42, 48, 54]))
add('violins', 'loop', 4.2, 80, vs('Strings/Violin Section/susVib/VlnEns_susVib_@_v2.wav', ['B2', 'F#3', 'C4', 'G4', 'D5']))
add('violas', 'loop', 4.0, 64, vs('Strings/Viola Section/susvib/ViolaEns_susvib_@_v2_1.wav', ['D2', 'G2', 'D3', 'A3']))
add('celli', 'loop', 4.0, 64, vs('Strings/Cello Section/susvib/susvib_@_v3_1.wav', ['C1', 'G1', 'D2', 'A2', 'E3']))
add('basses', 'loop', 3.6, 64, vs('Strings/Solo Contrabass/SusVib/BKCtbss_SusVib_@_v3_rr1.wav', ['F#0', 'A#0', 'D1', 'G#1']))
add('horn', 'loop', 3.2, 64, [(f'{V}/Brass/F Horn/sus/MOHorn_sus_{f}.wav', midi(n)) for f, n in [('G1_v2_1', 'G1'), ('D2_v3_1', 'D2'), ('A2_v3_1', 'A2'), ('C3_v3_1', 'C3'), ('D4_v1_1', 'D4')]])
add('trombone', 'loop', 2.9, 64, vs('Brass/Tenor Trombone/sus/tenortbn_sus_@_v3_1.wav', ['F1', 'A#1', 'F2', 'C3']))
add('tuba', 'loop', 3.0, 64, vs('Brass/Tuba/sus/Tuba3_sus_@_v2_rr1_Mid.wav', ['A#0', 'D#1', 'A#1']))
add('trumpet', 'loop', 2.9, 80, vs('Brass/Trumpet/susvib/Sum_SHTrumpet_susvib_@_v2_rr1.wav', ['C3', 'G3', 'D4']))
add('flute', 'loop', 3.4, 64, vs('Woodwinds/Flute/susvib/LDFlute_susvib_@_v1_1.wav', ['E3', 'C4', 'A4']))
add('clarinet', 'loop', 3.0, 64, vs('Woodwinds/Clarinet/susLong/DCClar_susLong_@_v2_rr1_sum.wav', ['D2', 'D3', 'A#3']))
add('oboe', 'loop', 3.0, 64, vs('Woodwinds/Oboe/Vib/Oboe_Vib_@_v1_Main.wav', ['D3', 'A#3', 'D4']))
add('glass', 'loop', 3.6, 64, [(f'{C}/glass1_D#4_Slow_1_Main.wav', 75), (f'{C}/glass3_A#4_Slow_1_Main.wav', 83)])
low = lambda a: [(f, n - 12) for f, n in a]  # piano and harp files are named an octave lower than the rest
two = lambda a: [x for f, n in a for x in ((f, n), (f.replace('rr1', 'rr2').replace('RR1', 'RR2'), n))]
add('cellispic', 'shot', 0.55, 64, two(vs('Strings/Cello Section/spic/spic_@_v2_RR1.wav', ['C1', 'G1', 'D2', 'A2', 'E3'])))
add('violaspic', 'shot', 0.5, 64, two(vs('Strings/Viola Section/spic/Violas_spic_@_v2_rr1.wav', ['G2', 'D3', 'A3'])))
add('violinspic', 'shot', 0.45, 80, two(vs('Strings/Violin Section/Spic/VlnEns_Spic_@_v2_rr1.wav', ['A2', 'F#3', 'C4', 'G4'])))
add('bassspic', 'shot', 0.8, 64, two(vs('Strings/Solo Contrabass/Spic/BKCtbss_Spic_@_v3_rr1.wav', ['E0', 'A#0', 'E1'])))
add('pizz', 'shot', 0.9, 64, [(f, midi(n)) for n in ['G1', 'D2', 'A2', 'E3'] for f in sorted(glob.glob(f'{V}/Strings/Cello Section/pizzT/*_{n}_*'))[-1:]])
add('trombonestac', 'shot', 0.9, 64, vs('Brass/Tenor Trombone/stac/tenortbn_stac_@_v4_rr1.wav', ['F1', 'A#1', 'F2']))
add('hornstac', 'shot', 0.8, 64, vs('Brass/F Horn/stac/MOHorn_stac_@_v3_rr1.wav', ['D2', 'A2', 'C3']))
add('tubastac', 'shot', 0.8, 64, vs('Brass/Tuba/stac/Tuba3_stac_@_v2_rr1_Sum.wav', ['A#0', 'F1']))
add('piano', 'shot', 4.0, 64, low(vs('Keys/Upright Nr1/UR1_@_mf_RR2.wav', ['C2', 'G2', 'C3', 'G3', 'C4', 'G4', 'C5'])))
add('harp', 'shot', 3.0, 64, low(vs('Strings/Harp/KSHarp_@_mf.wav', ['D2', 'A2', 'E3', 'B3', 'F4', 'C5'])))
add('kalimba', 'shot', 1.6, 64, [(f'{C}/Mbira6_Normal_MainSpirit_{f}.wav', midi(n)) for f, n in [('C#3_k7_vl3_rr2', 'C#3'), ('F#3_k5_vl3_rr2', 'F#3'), ('B3_k3_vl3_rr2', 'B3'), ('D#4_k13_vl3_rr2', 'D#4')]])
add('zither', 'shot', 2.0, 80, [(f'{C}/{n}_f_1.wav', midi(n)) for n in ['B2', 'F#3', 'C#4']])
add('marimba', 'shot', 1.4, 64, [(f'{C}/Marimba_hit_Outrigger_{n}_med_01.wav', midi(n)) for n in ['C2', 'G2', 'F3', 'C4']])
add('glock', 'shot', 2.4, 80, vs('Percussion/Glock/glock_medium_@.wav', ['G4', 'G5']))
add('bell', 'shot', 6.0, 80, [(f'{C}/chimes_D4_ff_rr2.wav', midi('D4'))])
P = lambda n: f'{V}/Percussion/{n}.wav'
add('bassdrum', 'shot', 2.8, 64, [(P('BDrumNewhit_v5_rr1_Sum'), 60), (P('BDrumNewhit_v5_rr2_Sum'), 60)])
add('bassdrumbig', 'shot', 4.2, 64, [(P('BDrumNewhit_v7_rr1_Sum'), 60)])
add('timpani', 'shot', 3.2, 64, [(f'{V}/Percussion/Timpani/Timpani{i}_Hit_v4_rr1_Sum.wav', k) for i, k in ((2, 46), (3, 49), (4, 52))])
add('timproll', 'loop', 4.4, 64, [(f'{V}/Percussion/Timpani/Rolls/Timpani2_Roll_v5_rr1_Sum.wav', 46)])
add('snare', 'shot', 0.6, 80, [(P('Snare2-HitSN_v7_rr1_Sum'), 60), (P('Snare2-HitSN_v7_rr2_Sum'), 60)])
add('tom', 'shot', 1.3, 64, [(f'{C}/tenor_fff_rr1.wav', 60), (f'{C}/tenor_fff_rr3.wav', 60)])
add('gong', 'shot', 7.5, 64, [(P('gongHit_f'), 60)])
add('cymswell', 'shot', 6.0, 80, [(f'{C}/susCymb1_cresc_4s.wav', 60)])
add('crash', 'shot', 4.5, 80, [(P('cymbal-crash1_ff_rr1'), 60)])
add('anvil', 'shot', 1.6, 80, [(P('Anvil_Hit1_v3_Sum'), 60)])
add('frame', 'shot', 1.0, 64, [(f'{C}/HDrumL_Hit_v3_rr1_Sum.wav', 60), (f'{C}/HDrumS_Hit_v3_rr1_Sum.wav', 65)])
add('darbuka', 'shot', 0.6, 80, [(f'{C}/Darbuka_1_hit_vl2_rr1.wav', 60)])
add('darbukahi', 'shot', 0.35, 80, [(f'{C}/Darbuka_3_hit_vl2_rr1.wav', 60), (f'{C}/Darbuka_4_hit_vl2_rr1.wav', 60)])
add('shaker', 'shot', 0.16, 80, [(f'{C}/Mid_ShakerHighFaster_Down_rr1.wav', 60)])
add('tick', 'shot', 0.16, 80, [(f'{C}/Claves1_Hit_v2_rr1_Mid.wav', 60)])
add('tock', 'shot', 0.2, 80, [(f'{C}/wood_click_mp.wav', 60)])
add('moan', 'shot', 4.4, 64, [(P('bassdrum_rub1_v1'), 60)])

def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(np.float64)
    return sosfiltfilt(butter(2, 24, 'high', fs=SR, output='sos'), x)
def rms(x, w):
    c = np.concatenate([[0], np.cumsum(x * x)]); i = np.arange(len(x)); a, b = np.maximum(0, i - w // 2), np.minimum(len(x), i + (w + 1) // 2)
    return np.sqrt(np.maximum(1e-14, (c[b] - c[a]) / w))
def pitch(x, guess, drum=False):
    """Fundamental by harmonic matching around the guess. A drum is tuned by its strongest partial alone."""
    a = x[int(0.25 * SR):int(0.25 * SR) + int(1.6 * SR)]
    if len(a) < SR // 5: a = x
    n = 1 << 19; w = np.abs(np.fft.rfft(a * np.hanning(len(a)), n)); hz = SR / n
    grid = guess + np.arange(-140, 141, 1.0) / 100 if drum else guess + np.arange(-60, 61, 1.0) / 100
    best = max(grid, key=lambda m: sum(w[int(round(440 * 2 ** ((m - 69) / 12) * h / hz))] ** 0.5 / h ** 0.5 for h in range(1, 2 if drum else 6) if 440 * 2 ** ((m - 69) / 12) * h < SR / 2 - 50))
    return float(best)
def loop_points(x, secs):
    """The pair of places whose surroundings are most alike, in the last part of the note."""
    w, best = int(0.30 * SR), (-2, 0, 0)
    end = min(len(x) - 1, int(secs * SR))
    for le in range(end - int(0.35 * SR), end, 1600):
        b = x[le - w:le]; nb = np.linalg.norm(b) + 1e-9
        lo, hi = int(0.95 * SR), le - int(1.3 * SR)
        seg = x[lo - w:hi]
        if len(seg) <= w: continue
        n = 1 << int(np.ceil(np.log2(len(seg) + w)))
        c = np.fft.irfft(np.fft.rfft(seg, n) * np.conj(np.fft.rfft(b, n)), n)[:len(seg) - w]
        q = np.concatenate([[0], np.cumsum(seg ** 2)]); e = np.sqrt(np.maximum(0, q[w:] - q[:-w])[:len(c)]) + 1e-9
        r = c / (e * nb); i = int(np.argmax(r))
        if r[i] > best[0]: best = (float(r[i]), lo + i, le)
    return best
def mp3(x, kb):
    with tempfile.TemporaryDirectory() as d:
        (np.clip(x, -1, 1) * 32767).astype('<i2').tofile(f'{d}/a.raw')
        subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', f'{d}/a.raw', '-c:a', 'libmp3lame', '-b:a', f'{kb}k', '-write_xing', '0', '-id3v2_version', '0', '-map_metadata', '-1', '-fflags', '+bitexact', f'{d}/a.mp3'], check=True)
        return open(f'{d}/a.mp3', 'rb').read()

out, total, secs_all = {}, 0, 0
click = np.zeros(SR // 2); click[SR // 10] = 0.9; click[SR // 10 + 1] = -0.9
out['_cal'] = {'k': 'cal', 'n': [{'d': base64.b64encode(mp3(click, 64)).decode()}]}
def emit(name, kind, notes): out[name] = {'k': kind, 'n': notes}
for name, (kind, secs, kb, files) in S.items():
    notes = []
    for f, guess in files:
        x = load(f); e = rms(x, 320); pk = e[:int(6 * SR)].max(); on = int(np.argmax(e > pk * (0.10 if kind == 'loop' else 0.06)))
        on = max(0, on - 160); x = x[on:]
        tuned = guess != 60 and guess != 65 or name in ('organ', 'organq', 'horn', 'trumpet')
        root = pitch(x, guess, name.startswith('timp')) if tuned else float(guess)
        if kind == 'loop':
            env = rms(x, int(0.45 * SR)); i0 = int(0.7 * SR); g = np.ones(len(x)); g[i0:] = env[i0] / np.maximum(env[i0:], env[i0] * 0.2)
            x = x * np.minimum(g, 3)  # hold the level: a loop must not breathe
            r, ls, le = loop_points(x, secs); x = x[:le + 640]
            lvl = np.sqrt(np.mean(x[ls:le] ** 2)); x = x * min(0.16 / lvl, 0.97 / np.abs(x).max()); lvl = np.sqrt(np.mean(x[ls:le] ** 2))
            f0 = int(0.004 * SR); x[:f0] *= np.linspace(0, 1, f0)
            n = {'r': round(root, 2), 'a': round(ls / SR, 5), 'b': round(le / SR, 5), 'q': round(r, 2), 'g': round(0.16 / lvl, 3)}
        else:
            x = x[:int(secs * SR)]; fo = int(min(0.35 * secs, 0.8) * SR); x[-fo:] *= np.linspace(1, 0, fo) ** 2
            f0 = int(0.0015 * SR); x[:f0] *= np.linspace(0, 1, f0); x = x * 0.9 / np.abs(x).max()
            a = x[:int(0.4 * SR)]; n = {'r': round(root, 2), 'g': round(0.16 / np.sqrt(np.mean(a ** 2)), 3)}
            if name == 'cymswell': e = rms(x, 3200); n.update(p=round(float(np.argmax(e)) / SR, 2), g=round(0.16 / e.max(), 3))
        b = mp3(x, kb); n['d'] = base64.b64encode(b).decode(); total += len(n['d']); secs_all += len(x) / SR; notes.append(n)
        print(f"{name:13s} {os.path.basename(f)[:44]:44s} guess {guess:3d} root {root:6.2f} {len(x)/SR:4.1f}s {len(b)/1000:5.1f}kB " + (f"loop {n['a']:.2f}-{n['b']:.2f} match {n['q']}" if kind == 'loop' else '') + f" gain {n['g']}")
    emit(name, kind, notes)

# Two voices of our own for the world of the future: a glassy pulse and a slow pad, computed here.
def synth(kind, m, secs):
    f, t = 440 * 2 ** ((m - 69) / 12), np.arange(int(secs * SR)) / SR; x = np.zeros(len(t))
    if kind == 'pulse':
        for h in range(1, 40):
            if f * h < 14000: x += np.sin(2 * np.pi * f * h * t + h) / h * np.exp(-t * (2.2 + h * 1.5)) * (1 if h % 2 else 0.55)
        x += 0.35 * np.sin(2 * np.pi * f * t + 2.2 * np.exp(-t * 9) * np.sin(2 * np.pi * f * 3.01 * t)) * np.exp(-t * 3)
    else:
        rng = np.random.default_rng(int(m))
        for det in (-9, -4, 0, 5, 11):
            ff = f * 2 ** (det / 1200); p = rng.uniform(0, 6.28)
            for h in range(1, 30):
                if ff * h < 9000: x += np.sin(2 * np.pi * ff * h * t + p * h) / h / (1 + (ff * h / 1100) ** 2)
    return x / np.abs(x).max() * 0.9
notes = []
for m in (38, 50, 62, 74):
    x = synth('pulse', m, 1.3); x[-4000:] *= np.linspace(1, 0, 4000); b = mp3(x, 64)
    notes.append({'r': m, 'g': round(0.16 / np.sqrt(np.mean(x[:int(0.4 * SR)] ** 2)), 3), 'd': base64.b64encode(b).decode()}); total += len(notes[-1]['d']); secs_all += 1.3
emit('pulse', 'shot', notes); notes = []
for m in (45, 57, 69):
    x = synth('pad', m, 3.6); r, ls, le = loop_points(x, 3.5); lvl = np.sqrt(np.mean(x[ls:le] ** 2)); x = x[:le + 640]; b = mp3(x, 64)
    notes.append({'r': m, 'a': round(ls / SR, 5), 'b': round(le / SR, 5), 'q': round(r, 2), 'g': round(0.16 / lvl, 3), 'd': base64.b64encode(b).decode()}); total += len(notes[-1]['d']); secs_all += len(x) / SR
emit('haze', 'loop', notes)
with open(OUT, 'w') as f:
    f.write('// Generated by tools/score/orchestra.py: recorded notes (CC0, see CREDITS.md) as base64 MP3, loaded by js/score.js.\nwindow.ORCHESTRA = ' + json.dumps(out, separators=(',', ':')) + ';\n')
print(f'{sum(len(v["n"]) for v in out.values())} notes, {secs_all:.0f} s, file {os.path.getsize(OUT)/1e6:.2f} MB')
