#!/usr/bin/env python3
"""Builds assets/orchestra11.js: the choir, the bowed metal and the deep drums that join the orchestra in the dark worlds.
   orchestra11.py SINGERS.json VOCALSET_DIR VSCO_FILES VCSL_FILES OUT.js [REPORT.json]
The choir is put together here from single notes of many singers (see singers.py): every voice keeps its own recording, its own
moment to begin and its own few cents beside the note, so it sounds like people and not like one voice copied."""
import sys, os, json, base64, subprocess, tempfile, hashlib
import numpy as np
from scipy.signal import butter, sosfiltfilt, sosfilt
from singers import load as load_voice
SR = 32000
DB, VOC, V, C, OUT = sys.argv[1:6]
db = json.load(open(DB)); rng = np.random.default_rng(11)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def filt(x, kind, f, order=2): return sosfiltfilt(butter(order, f, kind, fs=SR, output='sos'), x)
def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return filt(np.frombuffer(raw, np.float32).astype(np.float64), 'high', 18)
def at_rate(x, r):  # read faster (r > 1: higher) or slower, band-limited enough for our purpose
    if r > 1: x = filt(x, 'low', min(0.95 * SR / 2, 0.92 * SR / 2 / r))
    i = np.arange(0, len(x) - 2, r); k = i.astype(int); t = i - k; k0 = np.maximum(k - 1, 0); k2 = np.minimum(k + 1, len(x) - 1); k3 = np.minimum(k + 2, len(x) - 1)
    a, b, c, d = x[k0], x[k], x[k2], x[k3]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
def rms(x, w):
    c = np.concatenate([[0], np.cumsum(x * x)]); i = np.arange(len(x)); a, b = np.maximum(0, i - w // 2), np.minimum(len(x), i + (w + 1) // 2)
    return np.sqrt(np.maximum(1e-14, (c[b] - c[a]) / w))
def loop_points(x, secs, lo=1.0, least=1.6):
    w, best = int(0.30 * SR), (-2, 0, 0); end = min(len(x) - 1, int(secs * SR))
    for le in range(end - int(0.5 * SR), end, 1600):
        b = x[le - w:le]; nb = np.linalg.norm(b) + 1e-9; l, h = int(lo * SR), le - int(least * SR); seg = x[l - w:h]
        if len(seg) <= w: continue
        n = 1 << int(np.ceil(np.log2(len(seg) + w))); c = np.fft.irfft(np.fft.rfft(seg, n) * np.conj(np.fft.rfft(b, n)), n)[:len(seg) - w]
        q = np.concatenate([[0], np.cumsum(seg ** 2)]); e = np.sqrt(np.maximum(0, q[w:] - q[:-w])[:len(c)]) + 1e-9; r = c / (e * nb); i = int(np.argmax(r))
        if r[i] > best[0]: best = (float(r[i]), l + i, le)
    return best
def mp3(x, kb):
    with tempfile.TemporaryDirectory() as d:
        (np.clip(x, -1, 1) * 32767).astype('<i2').tofile(f'{d}/a.raw')
        subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', f'{d}/a.raw', '-c:a', 'libmp3lame', '-b:a', f'{kb}k', '-write_xing', '0', '-id3v2_version', '0', '-map_metadata', '-1', '-fflags', '+bitexact', f'{d}/a.mp3'], check=True)
        return open(f'{d}/a.mp3', 'rb').read()
BESIDE = {'chime': {60: 14, 66: 12, 72: 1, 78: 5, 84: 1}, 'tremcelli': {36: 3, 43: 21, 50: -22, 57: -13}, 'tremviolas': {62: -8, 69: 4}, 'tremviolins': {62: -12, 76: 7, 86: 8}, 'toll': {70: 8}, 'harpsi': {m: -3 for m in (38, 46, 54, 60, 66, 72, 76)}} # cents, measured
out, report, total, secs_all = {}, {}, 0, 0
def emit(name, kind, x, root, kb=64, **extra):
    """Level, cut and store one note. kind loop: held for ever; shot: struck."""
    global total, secs_all; root = root + BESIDE.get(name, {}).get(root, 0) / 100
    if kind == 'loop':
        secs = extra.pop('secs'); env = rms(x, int(0.45 * SR)); i0 = int(0.8 * SR); g = np.ones(len(x)); g[i0:] = np.median(env[i0:int(secs * SR)]) / np.maximum(env[i0:], env[i0:].max() * 0.15); g[:i0] = g[i0]; x = x * np.clip(g, 0.3, 3)
        r, ls, le = loop_points(x, secs, **extra.pop('lp', {})); x = x[:le + 640].copy(); lvl = np.sqrt(np.mean(x[ls:le] ** 2)); x = x * min(0.16 / lvl, 0.97 / np.abs(x).max()); lvl = np.sqrt(np.mean(x[ls:le] ** 2)); f0 = int(0.004 * SR); x[:f0] *= np.linspace(0, 1, f0)
        n = {'r': round(root, 3), 'a': round(ls / SR, 5), 'b': round(le / SR, 5), 'q': round(r, 2), 'g': round(0.16 / lvl, 3)}
    else:
        secs = extra.pop('secs'); x = x[:int(secs * SR)].copy(); fo = int(min(0.4 * secs, 1.2) * SR); x[-fo:] *= np.linspace(1, 0, fo) ** 2; f0 = int(0.0015 * SR); x[:f0] *= np.linspace(0, 1, f0); x = x * 0.9 / np.abs(x).max()
        w = extra.pop('measure', 0.4); e = rms(x, int(w * SR)); n = {'r': round(root, 3), 'g': round(0.16 / e.max(), 3)}
        if extra.pop('swell', False): n['p'] = round(float(np.argmax(rms(x, 6400))) / SR, 2)
    b = mp3(x, kb); n['d'] = base64.b64encode(b).decode(); total += len(n['d']); secs_all += len(x) / SR; out.setdefault(name, {'k': kind, 'n': []})['n'].append(n)
    report.setdefault(name, []).append({k: v for k, v in n.items() if k != 'd'} | {'secs': round(len(x) / SR, 2)}); np.save(f'{os.path.dirname(OUT) or "."}/cut-{name}-{len(out[name]["n"])}.npy', x.astype(np.float32)) if os.environ.get('KEEP') else None
    print(f"{name:10s} root {root:6.2f} {len(x)/SR:4.1f}s {len(b)/1000:5.1f}kB " + (f"loop {n['a']:.2f}-{n['b']:.2f} match {n['q']}" if kind == 'loop' else '') + f" gain {n['g']}")

# ---------- The choir ----------
male = lambda q: os.path.basename(q['f'])[0] == 'm'; who = lambda q: os.path.basename(q['f']).split('_')[0]
def vowel(q): return os.path.basename(q['f'])[:-4].split('_')[-1]
VC = {}
def clip(q):
    if q['f'] not in VC: VC[q['f']] = load_voice(f"{VOC}/{q['f']}")
    return VC[q['f']][int(q['a'] * SR):int(q['b'] * SR)]
def one_voice(cands, target, secs, r):
    """One singer holds the target note for `secs`: their own notes, tuned, joined where they breathe."""
    y = np.zeros(int(secs * SR) + SR); at = 0; first = True; cents = r.normal(0, 5) / 100; k = int(r.integers(len(cands))); xf = int(0.16 * SR)
    for guard in range(24):
        q = cands[k % len(cands)]; k += 1; x = at_rate(clip(q), hz(target + cents) / hz(q['p']))
        if len(x) < 3 * xf: continue
        x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9); env = rms(x, int(0.25 * SR)); x = x / np.maximum(env, 0.4) # an even voice
        a = xf if first else xf; w = np.ones(len(x)); w[:a] = np.sin(np.linspace(0, np.pi / 2, a)); w[-xf:] = np.cos(np.linspace(0, np.pi / 2, xf)); m = min(len(x), len(y) - at); y[at:at + m] += (x * w)[:m]; at += len(x) - xf; first = False
        if at > secs * SR: break
    return y[:int(secs * SR)]
def pick_voices(sex, vowels, target, far):
    """For every singer who can reach the note: their nearest recordings."""
    by = {}
    for q in db:
        if male(q) != (sex == 'm') or vowel(q) not in vowels or abs(q['p'] - target) > far or q['vib'] > 0.75 or q['b'] - q['a'] < 0.95: continue
        if 'belt' in q['f'] or 'breathy' in q['f'] and 'u' not in vowels: continue
        by.setdefault(who(q), []).append(q)
    for s in by: by[s].sort(key=lambda q: abs(q['p'] - target) + (0 if 'long' in q['f'] or 'slow' in q['f'] else 0.6)); by[s] = by[s][:5]
    return by
def choir(name, sex, vowels, targets, n=18, secs=4.6, far=2.6, kb=64, dark=None, body=0, seed=0):
    for t in targets:
        by = pick_voices(sex, vowels, t, far); f2 = far
        while len(by) < 4 and f2 < 7: f2 += 0.8; by = pick_voices(sex, vowels, t, f2)
        if not by: print(f'  {name} {t}: nobody reaches it'); continue
        r = np.random.default_rng(1000 * seed + t); singers = sorted(by); x = np.zeros(int((secs + 1.2) * SR))
        for i in range(n):
            c = by[singers[(i + seed) % len(singers)]]; v = one_voice(c, t, secs + 0.9, r); d = int(r.uniform(0, 0.09) * SR); g = r.uniform(0.7, 1.1); x[d:d + len(v)] += g * v[:len(x) - d]
        if body: x += body * filt(x, 'low', 420, 1)  # the chest of a big room of men
        if dark: x = 0.45 * x + 0.55 * filt(x, 'low', dark, 1)
        up = int(0.09 * SR); x[:up] *= np.linspace(0, 1, up) ** 0.7
        print(f'  {name} {t}: {len(singers)} singers, moved up to {f2:.1f}', end=' '); emit(name, 'loop', x, t, kb, secs=secs)

F8 = 'female8/long_tones/pp/f8_long_pp_o.wav'
SOLO_NOTES = [(F8, 0.74, 4.89, 60.14, 0.9, 1.2), ('female8/scales/slow_piano/f8_scales_f_slow_piano_u.wav', 11.35, 13.23, 65.02, 0.45, 0.75), (F8, 6.26, 9.96, 72.15, 0.9, 1.2), (F8, 10.94, 14.82, 77.07, 0.9, 1.2)] # one singer: file, from, to, measured note, how early a loop may begin, how long it is at least
if not os.environ.get('NOCHOIR'):
    A, O, U = ('a',), ('o', 'a'), ('u', 'o') # the men of this collection sing down to 47: 43 is theirs a third lower, and there is nothing below
    choir('menah', 'm', A, [43, 48, 53, 58, 63], body=0.5, seed=1); choir('menah2', 'm', A, [43, 48, 53, 58, 63], body=0.5, seed=2)
    choir('womenah', 'f', A, [57, 62, 67, 72, 76, 81], seed=3); choir('womenah2', 'f', A, [57, 62, 67, 72, 76, 81], seed=4)
    choir('menoo', 'm', U, [43, 48, 53, 58], n=16, dark=700, body=0.7, seed=5); choir('womenoo', 'f', U, [58, 64, 70, 76], n=14, dark=1200, seed=6)
    # one voice: a single singer's long notes, untouched except for the tuning. SOLO=1 lists what there is.
    for f, a, b, p, lo, least in SOLO_NOTES:
        x = load_voice(f'{VOC}/{f}')[int(a * SR):int(b * SR)]; up = int(0.05 * SR); x[:up] *= np.linspace(0, 1, up) ** 0.6; emit('solo', 'loop', x, p, 72, secs=b - a - 0.05, lp={'lo': lo, 'least': least})
    solo = {}
    for q in db:
        if not male(q) and vowel(q) in ('a', 'o', 'u') and q['b'] - q['a'] > 2.6 and 'long' in q['f']: solo.setdefault(who(q), []).append(q)
    print({s: sorted((round(q['p'], 1), round(q['b'] - q['a'], 1), vowel(q), q['f'].split('_')[-2]) for q in l) for s, l in solo.items()} if os.environ.get('SOLO') else '')

# ---------- Drums, metal and one very low voice ----------
if not os.environ.get('NODRUMS'):
    fit = lambda *xs: (lambda n: [np.pad(x, (0, n - len(x))) for x in xs])(max(map(len, xs)))
    def cut(x, frac=0.06, pre=0.005): e = rms(x, 160); i = int(np.argmax(e > e.max() * frac)); return x[max(0, i - int(pre * SR)):]
    norm = lambda x: x / np.abs(x).max(); soft = lambda x, k: np.tanh(x * k) / np.tanh(k)
    # a drum as tall as a house: the skin of one, the belly of another, an octave lower than they were
    for i, (a, b, r) in enumerate([('mallet_hit_ff_1', 'bassdrum_hit_ff', 0.5), ('mallet_hit_ff_2', 'bassdrum_hit_ff', 0.53)]):
        s = norm(cut(at_rate(load(f'{V}/EthnicLarge{a[0].upper()+a[1:]}.wav'), r))); g = norm(cut(at_rate(load(f'{C}/{b}.wav'), 0.92 + 0.06 * i))); s, g = fit(s, g); emit('giant', 'shot', soft(0.85 * s + 0.75 * g, 1.3), 60, secs=3.0)
    for a, r, m in (('Mallet_hit_ff_1', 0.8, 60), ('Mallet_hit_f_1', 0.78, 60), ('Sticks_hit_fff_1', 0.84, 65)): emit('hide', 'shot', soft(norm(cut(at_rate(load(f'{V}/EthnicLarge{a}.wav'), r))), 1.4), m, secs=0.9)
    b = load(f'{C}/bassdrum_roll_ff.wav'); emit('thunder', 'loop', at_rate(b[int(0.6 * SR):], 0.8), 60, secs=5.0)
    g = load(f'{V}/gong_roll_long_ff.wav'); e = rms(g, 6400); top = int(np.argmax(e)); emit('gongroll', 'shot', g[max(0, top - int(6.2 * SR)):], 60, secs=10.5, swell=True)
    emit('greatgong', 'shot', cut(at_rate(load(f'{V}/gong_hit_fff.wav'), 0.7)), 60, secs=8.0)
    emit('toll', 'shot', cut(load(f'{C}/chimes_A#3_ff_rr1.wav')), 70, secs=5.5)
    for f, m in (('susCymb1_bow_17', 60), ('susCymb1_bow_20', 67)): emit('bowed', 'shot', load(f'{C}/{f}.wav'), m, secs=6.5, swell=True)
    emit('bowed', 'shot', load(f'{V}/susCymb1-bow-1.wav'), 48, secs=7.0, swell=True)
    for f, m in (('E3', 64), ('D4', 74), ('E5', 88)): emit('silver', 'loop', cut(load(f'{C}/Vibes_bowed_{f}_rr1_Main.wav'), 0.25, 0.3), m, secs=4.0)
    for n, m in (('D1', 38), ('A#1', 46), ('F#2', 54), ('C3', 60), ('F#3', 66), ('C4', 72), ('A#3', 70), ('E4', 76)):
        if n in ('A#3',): continue
        f = f'{C}/Harpsi2_Normal_{n}_rr1_Main.wav'; emit('harpsi', 'shot', cut(load(f)), m, secs=2.4)
    for n, m in (('C3', 60), ('F#3', 66), ('C4', 72), ('F#4', 78), ('C5', 84)): emit('chime', 'shot', cut(load(f'{C}/sus_{n}_r01_main.wav')), m, secs=3.4, kb=56)
    for n, m, d, lib in (('trem_C1_v2_1', 36, 'tremcelli', V), ('trem_G1_v2_1', 43, 'tremcelli', V), ('trem_D2_v2_1', 50, 'tremcelli', V), ('trem_A2_v2_1', 57, 'tremcelli', V), ('Violas_trem_G2_v2_rr1', 55, 'tremviolas', V), ('Violas_trem_D3_v2_rr1', 62, 'tremviolas', V), ('Violas_trem_A3_v2_rr1', 69, 'tremviolas', V), ('VlnEns_Trem_D3_v2', 62, 'tremviolins', V), ('VlnEns_Trem_A3_v2', 69, 'tremviolins', V), ('VlnEns_Trem_E4_v2', 76, 'tremviolins', V), ('VlnEns_Trem_D5_v2', 86, 'tremviolins', V)):
        emit(d, 'loop', cut(load(f'{lib}/{n}.wav'), 0.1), m, secs=3.2, lp={'lo': 0.7, 'least': 1.2})
    # brass from very far down: five slides and a tuba on one note, pushed until they snarl
    def brass(m, secs):
        x = np.zeros(int((secs + 0.6) * SR)); src = [('Trombone_Sustain_F1_v4_1', 41), ('Trombone_Sustain_A1_v4_1', 45), ('Trombone_Sustain_D2_v4_1', 50), ('Trombone_Sustain_G1_v4_2', 43), ('Trombone_Sustain_C2_v4_1', 48), ('Tuba3_sus_D#1_v3_rr1_Mid', 39), ('Tuba3_sus_A#0_v3_rr1_Mid', 34)]
        for i, (f, k) in enumerate(src):
            for o in (0, 12) if i < 5 else (0, -12):
                t = m + o; r = hz(t + rng.normal(0, 0.05)) / hz(k)
                if not 0.45 < r < 1.6: continue
                y = cut(at_rate(load(f'{V}/{f}.wav'), r), 0.1); y = y / np.sqrt(np.mean(y[:SR * 2] ** 2)); d = int(rng.uniform(0, 0.05) * SR); n = min(len(y), len(x) - d); fo = int(0.5 * SR); w = np.ones(n); w[-fo:] = np.linspace(1, 0, fo); x[d:d + n] += y[:n] * w * (1 if o == 0 else 0.6)
        x = soft(x / np.abs(x).max(), 2.6); n = len(x); t = np.arange(n) / SR; return x * np.minimum(1, np.exp(-(t - 1.4) / 1.5))
    for m in (34, 38, 43): emit('abyss', 'shot', brass(m, 4.0), m, secs=4.2)
    # the ground itself: a pure low note whose overtones tell a small loudspeaker that it is there
    for m in (26, 33):
        n = round(hz(m) * 2); f = n / 2; t = np.arange(int(3.2 * SR)) / SR; x = np.sin(2 * np.pi * f * t) + 0.42 * np.sin(2 * np.pi * 2 * f * t + 0.6) + 0.26 * np.sin(2 * np.pi * 3 * f * t + 1.1) + 0.13 * np.sin(2 * np.pi * 4 * f * t + 2) + 0.07 * np.sin(2 * np.pi * 5 * f * t); x *= 1 + 0.12 * np.sin(2 * np.pi * 0.5 * t); x *= 0.5
        a, b = SR, SR + 2 * SR; y = x[:b + 640]; lvl = np.sqrt(np.mean(y[a:b] ** 2)); y = y * 0.16 / lvl; y[:400] *= np.linspace(0, 1, 400); e = mp3(y, 64); d = base64.b64encode(e).decode(); total += len(d); secs_all += len(y) / SR
        out.setdefault('ground', {'k': 'loop', 'n': []})['n'].append({'r': round(69 + 12 * float(np.log2(f / 440)), 3), 'a': a / SR, 'b': b / SR, 'q': 1, 'g': 1, 'd': d})
with open(OUT, 'w') as f: f.write('// Generated by tools/score/orchestra11.py, loaded by js/score11.js: a choir, a lone voice, deep drums and bowed metal as base64 MP3.\n// Voices: cut, tuned and put together from VocalSet by Julia Wilkins, Prem Seetharaman, Alison Wahl and Bryan Pardo (zenodo.org/records/1193957), licence CC BY 4.0\n// (creativecommons.org/licenses/by/4.0). Instruments: Versilian Studios and contributors, VSCO 2 Community Edition and VCSL, CC0 1.0. See CREDITS.md.\nwindow.ORCHESTRA11 = ' + json.dumps(out, separators=(',', ':')) + ';\n')
if len(sys.argv) > 6: json.dump(report, open(sys.argv[6], 'w'))
print(f'{sum(len(v["n"]) for v in out.values())} notes, {secs_all:.0f} s, {secs_all*SR*4/1e6:.0f} MB decoded, file {os.path.getsize(OUT)/1e6:.2f} MB')
