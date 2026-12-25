#!/usr/bin/env python3
"""The one record of Earth: Haven's tune, played by five people into a horn, pressed in shellac and worn out.
   record13.py NOTES_DIR OUT.wav [stem]          NOTES_DIR holds single notes from VSCO 2 CE and VCSL (both CC0), names as there
The tempo is one beat for every turn of the record (78.26 a minute), so a needle that sticks repeats exactly one beat, in time, and
the scratch ticks like a clock. The needle sticks one beat before the last note of the tune. Somebody lifts it and sets it down at
the beginning. The end of the tune is in the file too, after the part that goes round, for the morning when it is let through."""
import sys, os, glob, re, json
import numpy as np, subprocess
from scipy.signal import butter, sosfiltfilt, sosfilt, iirpeak, tf2sos, fftconvolve
SR, DIR, OUT = 32000, sys.argv[1], sys.argv[2]; REV = 60 / 78.26; rng = np.random.default_rng(1926)
hz = lambda m: 440 * 2 ** ((m - 69) / 12); NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(s, four=True): m = re.match(r'([A-G])([#b]?)(-?\d)$', s); return NOTE[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]] + 12 * (int(m[3]) + (1 if four else 2))
def filt(x, kind, f, order=2): return sosfiltfilt(butter(order, f, kind, fs=SR, output='sos'), x)
def peak(x, f, q, db): b, a = iirpeak(f, q, fs=SR); return x + (10 ** (db / 20) - 1) * sosfilt(tf2sos(b, a), x)
def rms(x, w): c = np.concatenate([[0], np.cumsum(x * x)]); i = np.arange(len(x)); a, b = np.maximum(0, i - w // 2), np.minimum(len(x), i + (w + 1) // 2); return np.sqrt(np.maximum(1e-14, (c[b] - c[a]) / w))
smooth = lambda k: (lambda q: q * q * (3 - 2 * q))(np.clip(k, 0, 1))

# ---------- The players ----------
def read(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; x = filt(np.frombuffer(raw, np.float32).astype(np.float64), 'high', 25)
    e = rms(x, 200); i = int(np.argmax(e > e.max() * 0.06)); return x[max(0, i - 90):]
def pitch(x, guess):  # the period that fits best near the note the file is named after
    a = int(0.25 * SR); y = x[a:a + int(0.6 * SR)]; y = y - y.mean(); n = 1 << 16; c = np.fft.irfft(np.abs(np.fft.rfft(y, n)) ** 2); w = np.fft.irfft(np.abs(np.fft.rfft(np.ones(len(y)), n)) ** 2); c = c[:9000] / np.maximum(w[:9000], 1)
    best = (-1, 0)
    for k in (1, 2, 3, 4): # several periods at once are more exact
        p = SR / hz(guess) * k; lo, hi = int(p * 0.955), int(p * 1.05) + 2
        if hi >= 9000: break
        i = lo + int(np.argmax(c[lo:hi])); d = 0.5 * (c[i - 1] - c[i + 1]) / (c[i - 1] - 2 * c[i] + c[i + 1] + 1e-12); q = c[i] / c[0]
        if q > best[0] - 0.02: best = (q, (i + d) / k)
    return 69 + 12 * np.log2(SR / best[1] / 440), best[0]
class Player:
    def __init__(self, pattern, four, name): # four: the library calls middle C C4 (else C3)
        self.n = []; self.name = name
        for f in sorted(glob.glob(f'{DIR}/{pattern}')):
            m = re.search(r'_([A-G]#?-?\d)(?=[_.])', os.path.basename(f)); g = midi(m[1], four); x = read(f); p, q = pitch(x, g)
            if q < 0.6 or abs(p - g) > 0.8: p = g
            self.n.append((p, x / (np.sqrt(np.mean(x[:SR] ** 2)) + 1e-9), os.path.basename(f)))
        if not self.n: sys.exit(f'no notes for {name}: {pattern}')
        print(f'{name:9s} {len(self.n)} notes, {min(q[0] for q in self.n):.1f} to {max(q[0] for q in self.n):.1f}, off by up to {max(abs(q[0] - round(q[0])) for q in self.n)*100:.0f} cents, longest {max(len(q[1]) for q in self.n)/SR:.1f} s')
    def near(self, m, k=0): return sorted(self.n, key=lambda q: abs(q[0] - m))[k]
class Tape:
    def __init__(self, secs): self.x = np.zeros(int(secs * SR))
    def add(self, t, y): i = int(t * SR); j = max(0, -i); n = min(len(y), len(self.x) - i); self.x[max(0, i):i + n] += y[j:n]
def read_at(x, r): # r: how fast, sample for sample
    pos = np.cumsum(r) - r[0]; ok = pos < len(x) - 3; pos = pos[ok]; k = pos.astype(int); t = pos - k; km = np.maximum(k - 1, 0); a, b, c, d = x[km], x[k], x[k + 1], x[k + 2]
    y = b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); return np.pad(y, (0, len(r) - len(y)))
def sung(tape, player, notes, t0, vol, slide=0.6, glide=0.12, attack=0.05, late=0.012, vib=0.0):
    """A melody for bow or breath. notes: [beat, beats, midi, loudness]. One note slides into the next as people did it then."""
    for i, (b, d, m, v) in enumerate(notes):
        prev = notes[i - 1] if i and abs(notes[i - 1][0] + notes[i - 1][1] - b) < 0.05 else None; nxt = notes[i + 1] if i + 1 < len(notes) and abs(b + d - notes[i + 1][0]) < 0.05 else None
        t = t0 + b * REV + late + rng.normal(0, 0.006); n = int((d * REV + (0.07 if nxt else 0.16)) * SR); s = np.arange(n) / SR; p, x, _ = player.near(m); want = np.full(n, float(m)) + rng.normal(0, 0.03)
        if prev and slide: want += slide * (prev[2] - m) * (1 - smooth(s / (glide * (1 + 0.03 * abs(prev[2] - m)))))
        if nxt and slide: e = d * REV - 0.05; want += 0.35 * (nxt[2] - m) * smooth((s - e) / 0.11)
        if vib: want += vib * np.sin(2 * np.pi * 5.6 * s + rng.uniform(0, 6)) * smooth((s - 0.25) / 0.5)
        y = read_at(x, 2 ** ((want - p) / 12)); q = s / (d * REV); env = np.minimum(1, s / (0.03 if prev else attack)) * np.clip((n / SR - s) / (0.08 if nxt else 0.15), 0, 1); env *= (0.8 + 0.28 * np.sin(np.pi * np.clip(q, 0, 1) ** 0.8)) if d > 1.5 else 1
        lv = rms(y, int(0.25 * SR)); y = y / np.maximum(lv, 0.25 * lv.max() + 1e-9); tape.add(t, y * env * v * vol)
class Keys: # the old upright: every string a little beside the note, always the same way
    def __init__(self): self.soft, self.hard = Player('Knight_vl1_*', False, 'upright'), Player('Knight_vl2_*', False, 'upright+'); self.off = {m: rng.normal(0, 0.055) for m in range(20, 110)}
    def note(self, tape, t, m, d, v):
        p, x, _ = (self.hard if v > 0.62 else self.soft).near(m); r = 2 ** ((m + self.off[m] - p) / 12); n = int((d + 0.35) * SR); y = read_at(x, np.full(n, r)); s = np.arange(n) / SR; y *= np.where(s < d, 1, np.exp(-(s - d) / 0.09)); pk = np.sqrt(np.mean(y[:SR // 4] ** 2)) + 1e-9; tape.add(t, y / pk * 0.5 * v)
def plucked(tape, player, t, m, v): p, x, _ = player.near(m, int(rng.integers(2))); y = read_at(x, np.full(int(0.8 * SR), 2 ** ((m - p) / 12))); y *= np.exp(-np.arange(len(y)) / SR / 0.45); tape.add(t, y / (np.sqrt(np.mean(y[:SR // 4] ** 2)) + 1e-9) * v)

# ---------- What they play ----------
INTRO, TUNE, CRACK = 8, 64, 56 # in beats
CH = {'F': [53, 57, 60, 65], 'F6': [53, 57, 62, 65], 'Bb': [53, 58, 62, 65], 'Bbmaj7': [53, 57, 58, 62], 'C': [52, 55, 60, 64], 'C7': [52, 58, 60, 64], 'C13': [52, 58, 62, 69], 'Dm': [53, 57, 62, 65], 'Gm': [55, 58, 62, 67], 'Gm7': [53, 58, 62, 67], 'Bbm6': [53, 58, 61, 67], 'F7': [51, 57, 60, 65], 'F/A': [53, 57, 60, 65]}
BASS = {'F': (41, 36), 'F6': (41, 36), 'Bb': (46, 41), 'Bbmaj7': (46, 41), 'C': (36, 43), 'C7': (36, 43), 'C13': (36, 43), 'Dm': (38, 45), 'Gm': (43, 38), 'Gm7': (43, 38), 'Bbm6': (46, 41), 'F7': (41, 45), 'F/A': (45, 41)}
HARM = 'F:4 C7:4 Bbmaj7:4 C:4 C:1 F:3 F6:4 Dm:4 Gm:4 C:1 F/A:3 F/A:2 C13:2 F:4 Bb:4 Gm:1 C:3 C:2 F7:2 Bb:4 Gm7:2 Bbm6:2 C7:1 F:7'
def beats(s, at=0, v=1.0):
    out = []
    for w in s.split(): n, d = w.split(':'); out += [] if n == '-' else [[at, float(d), midi(n), v]]; at += float(d)
    return out
MELODY = beats('D4:3 A4:1 G4:4 E4:1 F4:4 F4:3', 0, 0.86) + beats('F4:3 C5:1 Bb4:4 G4:1 A4:4 A4:3', 16, 0.92) + beats('A4:3 E5:1 D5:4 Bb4:1 C5:4 C5:3', 32, 0.98) + beats('D5:3 A5:1 G5:4 E5:1 F5:4 F5:3', 48, 1.05)
REED = beats('C5:.6 D5:.4 C5:1.2 A4:.8 G4:1 E4:1 D4:1.5', 11, 0.7) + beats('F4:3 C5:1 Bb4:4 G4:1 E4:2', 32, 0.62) + beats('G4:.6 A4:.4 Bb4:1.2 A4:.8 Eb5:1 C5:1', 43, 0.72) + beats('Bb4:3 C5:1 D5:2 Db5:2 C5:1 A4:4', 48, 0.7)
HORN = beats('C5:.6 D5:.4 F5:1.2 E5:.8 D5:1 Bb4:1 A4:2', 27, 0.75) + beats('F4:3 F5:1 E5:.5 D5:.5 Bb4:3', 48, 0.42) + beats('Bb4:1 C5:4', 56, 0.42)
def band():
    t0 = 0.5; secs = (INTRO + TUNE + 16) * REV + 4; at = lambda b: t0 + (INTRO + b) * REV
    vln, clar, corn, bass, keys = Player('LLVln_ArcoVib_*_f.wav', True, 'violin'), Player('DCClar_susLong_*', False, 'clarinet'), Player('*Trumpet_straightM-sus_*_v1_*', False, 'cornet'), Player('BKCtbss_Pizz_*', False, 'bass'), Keys(); T = {k: Tape(secs) for k in ('violin', 'clarinet', 'cornet', 'bass', 'piano')}
    sung(T['violin'], vln, MELODY, at(0), 1.0); sung(T['clarinet'], clar, REED, at(0), 0.62, slide=0.2, glide=0.06, attack=0.04, vib=0.05); sung(T['cornet'], corn, HORN, at(0), 0.42, slide=0.15, glide=0.05, attack=0.03)
    b = -INTRO; hum = lambda: rng.normal(0, 0.005)
    for w in HARM.split(): # left hand: down, up; the bass goes with it
        c, d = w.split(':'); d = int(d)
        for i in range(d):
            q = b + i; first = i == 0; low = BASS[c][0 if first or (q % 4 == 0) else 1]
            if q >= TUNE - 3: break # the end is played by hand below
            if q % 2 == 0 or (first and d != 7): keys.note(T['piano'], at(q) + hum(), low, 0.8 * REV, 0.56 + 0.06 * (q % 4 == 0)); plucked(T['bass'], bass, at(q) + 0.008 + hum(), low, 0.62)
            if q % 2 == 1 or d == 1: [keys.note(T['piano'], at(q) + 0.012 * k + hum(), m, 0.42 * REV, 0.42 + 0.05 * (q % 4 == 3)) for k, m in enumerate(CH[c][:3])]
        b += d
    right = beats('A5:.6 G5:.4 F5:1 D5:1 C5:1 E5:.6 D5:.4 C5:1 Bb4:1 G4:1', -8, 0.72) + beats('A4:.6 C5:.4 F5:1 G5:.6 A5:.4 C6:1', 4 + 5, 0.4) + beats('E5:.6 D5:.4 C5:1', 28 + 2, 0.4) + beats('C6:.6 A5:.4 G5:1 F5:.6 Eb5:.4', 45, 0.42)
    for q, d, m, v in right: keys.note(T['piano'], at(q) + hum(), m, d * REV * 0.95, v)
    # The end nobody has heard since twelve minutes past four: the last note, and the piano closes the lid, slower and slower.
    end = [(61, [65, 69, 74], 0.4), (62.1, [53, 60, 65, 69], 0.42), (63.3, [70, 73, 79], 0.42), (64.7, [69, 72, 77], 0.46), (66.6, [41, 53, 60, 65, 69, 74], 0.62), (69.2, [89], 0.34)]
    for q, ms, v in end: [keys.note(T['piano'], at(q) + 0.028 * k, m, 3.2 if q > 66 else 0.9, v) for k, m in enumerate(ms)]
    for q, m in ((62, 45), (63.3, 46), (64.7, 36), (66.6, 41)): plucked(T['bass'], bass, at(q), m, 0.62)
    sung(T['violin'], vln, [[66.6, 3.4, 81, 0.5]], at(0), 0.8, slide=0, attack=0.25); sung(T['clarinet'], clar, [[66.6, 3.2, 69, 0.4]], at(0), 0.6, slide=0, attack=0.2)
    return T, t0
# How near each of them stands to the horn. The violin has the best place.
PLACE = {'violin': 0.92, 'clarinet': 1.05, 'cornet': 0.8, 'bass': 1.5, 'piano': 1.75}

# ---------- The horn, the wax, the shellac ----------
def horn(T):
    x = sum(PLACE[k] * T[k].x for k in T); n = int(0.5 * SR); r = rng.normal(0, 1, n) * np.exp(-np.arange(n) / SR / 0.075); r[:60] = 0; wet = fftconvolve(x, r / np.sqrt(np.sum(r ** 2)))[:len(x)]; x = x + 0.34 * wet # a small room with curtains
    x = filt(filt(x, 'high', 105, 1), 'low', 3300, 2)
    for f, q, db in ((410, 2.2, 4), (930, 3.0, 4.5), (1750, 3.0, 4), (2750, 4, 3.5)): x = peak(x, f, q, db) # a tin horn sings along at a few pitches
    x /= rms(x, SR // 4).max(); e = rms(x, int(0.12 * SR)); x *= (e / e.max() + 0.12) ** -0.3 * 0.8 # the diaphragm gives way when it is loud
    return x
def turn(x): # not quite in the middle: a little faster, a little slower, once a turn
    t = np.arange(len(x)) / SR; w = 2 * np.pi / REV; d = 0.0033 / w * np.sin(w * t) + 0.0009 / (2 * w) * np.sin(2 * w * t + 1); pos = np.clip((t + d) * SR, 0, len(x) - 2); k = pos.astype(int); f = pos - k; return x[k] * (1 - f) + x[k + 1] * f
def wear(x, crack): # hiss, the swish of every turn, dust, and one scratch that comes nearer to the crack turn by turn
    n = len(x); t = np.arange(n) / SR; g = x.max(); x = 0.62 * np.tanh(1.7 * x / g + 0.12) - 0.62 * np.tanh(0.12); h = rng.normal(0, 1, n); h = filt(h, 'band', [420, 5200], 1); h /= np.sqrt(np.mean(h ** 2)); y = x + 0.0072 * h * (1 + 0.45 * np.sin(2 * np.pi * t / REV) + 0.2 * np.sin(4 * np.pi * t / REV + 0.7))
    env = rms(x, 400); y += 0.045 * env * h # a worn groove is rough where the music is loud
    def tick(at, a, f, d): i = int(at * SR); m = min(n - i, int(6 * d * SR)); s = np.arange(max(m, 0)) / SR; y[i:i + len(s)] += a * np.exp(-s / d) * np.sin(2 * np.pi * f * s)
    for _ in range(int(n / SR * 26)): tick(rng.uniform(0, n / SR), rng.choice([-1, 1]) * 0.011 * rng.exponential(), rng.uniform(1500, 4500), rng.uniform(0.0002, 0.0006))
    for _ in range(int(n / SR * 1.6)): tick(rng.uniform(0, n / SR), rng.choice([-1, 1]) * (0.03 + 0.035 * rng.exponential()), rng.uniform(900, 3000), rng.uniform(0.0004, 0.001))
    k = 0
    for i in range(int(n / SR / REV)): # the scratch
        far = crack / REV - i; a = 0.30 * np.exp(-max(far, 0) / 13) if far > -1.5 else 0.07 * np.exp(far / 3); tick(crack - far * REV + 0.0, a, 1500, 0.0012); tick(crack - far * REV + 0.0004, 0.6 * a, 210, 0.005); k += 1
    return y
def needle(kind): # set down, or lifted by somebody in a hurry
    n = int(0.5 * SR); s = np.arange(n) / SR
    if kind == 'down': y = 0.42 * np.exp(-s / 0.045) * np.sin(2 * np.pi * 78 * s) + 0.2 * np.exp(-s / 0.004) * rng.normal(0, 1, n); return y + 0.16 * np.exp(-((s - 0.16) / 0.01) ** 2) * rng.normal(0, 1, n)
    h = filt(rng.normal(0, 1, n), 'band', [700, 3800], 1); f = np.sin(2 * np.pi * np.cumsum(600 + 2600 * smooth(s / 0.14)) / SR); y = (0.5 * h + 0.10 * f) * np.sin(np.pi * np.clip(s / 0.16, 0, 1)) ** 1.5; return y + 0.35 * np.exp(-np.maximum(s - 0.17, 0) / 0.03) * (s > 0.17) * np.sin(2 * np.pi * 95 * s)
def speaker(x): x = filt(filt(x, 'high', 90, 1), 'low', 5000, 3); return peak(peak(x, 2900, 3, 3.5), 1200, 1.2, 1.5)

T, t0 = band(); music = turn(horn(T)); at = lambda b: int((t0 + (INTRO + b) * REV) * SR); crack = at(CRACK + 1) - int(0.045 * SR); one = int(round(REV * SR)); groove = wear(music, crack / SR)
AGAIN, blend = 6, 48
def join(parts): # the needle jumps: no gap, but a knock
    out = parts[0]
    for p in parts[1:]: w = np.linspace(0, 1, blend); out = np.concatenate([out[:-blend], out[-blend:] * (1 - w) + p[:blend] * w, p[blend:]])
    return out
lead = groove[at(-INTRO) - int(3 * REV * SR) if at(-INTRO) > 3 * REV * SR else 0:at(-INTRO)]; quiet = wear(np.zeros(int(3 * REV * SR)) + 1e-9, 99); start = np.concatenate([quiet, groove[at(-INTRO) - 200:crack]]) if len(lead) < 100 else np.concatenate([quiet, groove[at(-INTRO) - 1200:crack]])
stuck = groove[crack - one:crack + blend]; body = join([start] + [stuck] * AGAIN); d = needle('down'); body[:len(d)] += d
up = needle('up'); n0 = len(body); body = np.concatenate([body, np.zeros(int(2.6 * REV * SR))]); body[n0:n0 + len(up)] += up; hum = np.arange(len(body)) / SR; body += 0.0022 * np.sin(2 * np.pi * 100 * hum) + 0.0012 * np.sin(2 * np.pi * 200 * hum) + 0.0016 * rng.normal(0, 1, len(body))
tail = np.concatenate([groove[crack - 0:at(TUNE + 8)], wear(np.zeros(int(4 * REV * SR)) + 1e-9, 1.2 * REV)]); body, tail = speaker(body), speaker(tail); g = 0.9 / max(np.abs(body).max(), np.abs(tail).max())
if __name__ == '__main__':
    out = np.concatenate([body, tail]) * g; (np.clip(out, -1, 1) * 32767).astype('<i2').tofile(OUT + '.raw'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', OUT + '.raw', OUT], check=True); os.remove(OUT + '.raw')
    info = {'round': len(body) / SR, 'whole': len(out) / SR, 'beat': REV, 'crack': (len(quiet) + (crack - at(-INTRO) + (200 if len(lead) < 100 else 1200))) / SR, 'again': AGAIN}; json.dump(info, open(OUT + '.json', 'w')); print(info)
    if len(sys.argv) > 3:
        for k in T: q = T[k].x / 6; (np.clip(q, -1, 1) * 32767).astype('<i2').tofile(f'{sys.argv[3]}-{k}.raw')
