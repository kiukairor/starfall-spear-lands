#!/usr/bin/env python3
"""Music for the six races of the Grand Tour, out of the same studio as music.py: every sound is computed, all tunes are our own, and nobody raps.
   python3 tour_music.py OUT_FOLDER [limoges china japan georgia senegal space]      then: python3 measure.py OUT_FOLDER tour-limoges ...
   Each piece: 16 bars that run in a loop, layer 'base', and layer 'last' for the last round"""
import sys, os, json, numpy as np
from music import *
from music import stroke
def cup(r, m, d=.5): return ends(norm(modes(hz(m), d, [(1, 1, .16), (2.71, .5, .08), (5.15, .28, .035), (8.4, .12, .015)], r)), .0004, .04)  # a spoon on a cup of porcelain
def box(r, m, d=1.1): return ends(norm(modes(hz(m), d, [(1, 1, .38), (2.0, .12, .3), (3.01, .28, .15), (6.27, .12, .05)], r)), .0006, .06)  # a music box
def bars(r, m, d=.6): return ends(norm(modes(hz(m), d, [(1, 1, .20), (3.93, .34, .055), (9.2, .12, .018)], r) + .05 * spec(r.normal(0, 1, int(d * R)), band(1400, .7)) * np.exp(-T(d) / .006)), .0006, .04)  # wood under a soft stick
def keys(ms, d, v=1.0): t = T(d); return norm(sum(np.sin(TAU * hz(m) * t + (1.5 * v * np.exp(-t / .25) + .25) * np.sin(TAU * hz(m) * t) + .35 * np.exp(-t / .05) * np.sin(TAU * hz(m) * 14 * t)) for m in ms) * np.exp(-t / .9) * np.minimum(1, t / .002) * np.clip((d - t) / .05, 0, 1))  # an electric piano
def flute(r, m, d): t = T(d); f = hz(m) * (1 + .006 * np.sin(TAU * 5.1 * t) * np.clip(t / .25 - .6, 0, 1) - .02 * np.exp(-t / .03)); p = TAU * np.cumsum(f) / R; e = np.minimum(1, t / .035) * np.clip((d - t) / .06, 0, 1); return norm((np.sin(p) + .28 * np.sin(2 * p) + .10 * np.sin(3 * p) + .10 * spec(r.normal(0, 1, len(t)), band(hz(m) * 2.2, .5)) * (1 + 3 * np.exp(-t / .03))) * e)
def squeeze(ms, d):  # an accordion: three reeds for each key, and they do not quite agree
    t = T(d); x = np.zeros(len(t))
    for m in ms:
        for c in (-.11, 0, .12): F = hz(m + c); x += sum(np.sin(TAU * F * k * t + k * c * 9) / k ** (.8 if k % 2 else 1.2) / np.sqrt(1 + (k * F / 2600) ** 4) for k in range(1, int(min(16, 9000 / F)) + 1))
    return norm(x * np.minimum(1, t / .025) * np.clip((d - t) / .05, 0, 1))
def fiddle(r, m, d, m0=None): t = T(d); q = m + (0 if m0 is None else (m0 - m) * np.exp(-t / .035)) + .16 * np.sin(TAU * 5.8 * t) * np.clip(t / .2 - .5, 0, 1); F = hz(q); p = TAU * np.cumsum(np.broadcast_to(F, len(t))) / R; x = sum(np.sin(k * p) / k ** .9 for k in range(1, int(min(24, 10000 / hz(m))) + 1)); x = spec(x + .12 * r.normal(0, 1, len(t)) * np.exp(-t / .05), both(high(220), bell(480, 4, .4), bell(1200, 3, .5), bell(2900, 4, .6), low(6500, 1))); return norm(x * np.minimum(1, t / .03) * np.clip((d - t) / .05, 0, 1))
def banjo(r, m, d=.6, v=1.0): x = norm(pluck(r, hz(m), d, .85, .984, .06)); t = T(d); b = np.sin(TAU * 290 * t) * np.exp(-t / .02); return norm(spec(x + .25 * b, both(high(170), bell(700, 4, .5), bell(2600, 4, .7), low(9000, 1)))) * v
def guitar(r, m, d=.5, v=1.0): return norm(spec(drive(norm(pluck(r, hz(m), d, .62, .991, .18)), 1.4), both(high(180), bell(1500, 3, .8), low(7500, 1)))) * v
def acid(m, d, cut): t = T(d); F = hz(m); f = cut * (.35 + 1.1 * np.exp(-t / .09)); x = sum(np.sin(TAU * F * k * t) / k / np.sqrt(1 + (k * F / f) ** 6) * (1 + 1.4 * np.exp(-((k * F - f) / (f * .22)) ** 2)) for k in range(1, int(min(50, 8000 / F)) + 1)); return norm(x * np.minimum(1, t / .003) * np.clip((d - t) / .03, 0, 1))
# ---- what every piece needs: one box of drums, notes that are written down, and the desk
class Desk(Song):
    def __init__(s, bpm, swing, seed): super().__init__(bpm, 1, 16, swing, seed); s.memo = {}; r = s.rnd; s.K = [kick(r, 51, .27, 1.1, 2.6, .5) for _ in range(3)]; s.SN = [snare(r, 192, .15, .8, 1.0, 1300) for _ in range(3)]; s.CL = [clap(r) for _ in range(3)]; s.H = [hat(r, .02 + .006 * (i % 3), .97 + .02 * i) for i in range(5)]; s.OH = hat(r, .15); s.SH = [shaker(r) for _ in range(3)]; s.R = rim(r)
    def play(s, bus, make, b, L, g=1.0, pan=0.0, long=.94):  # L: (sixteenth, note or chord, how many sixteenths [, how loud])
        for q, m, d, *v in L:
            k = (bus, m, d); x = s.memo.get(k)
            if x is None: x = s.memo[k] = make(m, d * s.st * long)
            for n in (m if isinstance(m, tuple) else (m,)): s.notes.append((s.at(b, q), n, bus))
            s.put(bus, x, b, q, g * (v[0] if v else 1), pan, s.rnd.normal(0, .0015) if q or b else 0)
    def beat(s, b, k, sn=(4, 12), hats=range(0, 16, 2), cl=.4, kb='kick', g=1.0):
        r = s.rnd
        for q in k: s.put(kb, s.K[r.integers(3)], b, q, g * (1 if q % 4 == 0 else .88), log='kick' if kb == 'kick' else None)
        for q in sn: s.put('snare', s.SN[r.integers(3)], b, q, .8 * g, .02, log='snare'); s.put('snare', wide(s.CL[r.integers(3)], 9, .4), b, q, cl * g, 0, .004)
        for q in hats: s.put('hats', s.H[r.integers(5)], b, q, (.46 if q % 4 == 2 else .34 if q % 2 == 0 else .20) * r.uniform(.85, 1.1), .22, r.normal(0, .0012))
    def mix(s, G, wet, last, want, pump=.45, big=1.4, warm=1.4):
        r = s.rnd; B = s.bus; room = ir(big, r, 4200, 170, .016, 8, .4)
        for k in G:
            if k not in ('kick', 'snare', 'bass') and k in B: B[k] = open_(B[k], 1.35, .3)
        C = {k: s.close(B[k] * g + wet.get(k, .1) * .5 * conv(B[k], room)) for k, g in G.items()}
        for k in C:
            if k not in ('kick', 'snare', 'hats', 'drum', 'ticks'): C[k] = s.duck(C[k], 'kick', pump if k != 'bass' else pump * .9, .10)
        base = master(sum(C.values()), want, -14, 2.2, warm); F = s.close(sum(B[k] * g + .10 * conv(B[k], room) for k, g in last.items())); F = open_(spec(F, high(120, 3)), 1.3, .3); F = F * db(-18.5 - loud(F)); return s, {'base': base, 'last': limit(drive(F, 1.25), .8)}
# 1. the oven of Limoges: a house beat of today, chords that come out from behind a door, a cup for a melody. Last round: an accordion
def limoges():
    s = Desk(124, .10, 31); r = s.rnd; CH = [(57, 60, 64, 67), (53, 57, 60, 64), (50, 57, 60, 65), (52, 56, 59, 62)]; BS = [33, 29, 38, 28]
    TU = [[(0, 76, 2), (3, 79, 2), (6, 81, 3), (10, 79, 2), (13, 76, 2)], [(0, 72, 2), (3, 76, 2), (6, 77, 3), (10, 76, 2), (13, 72, 2)], [(0, 74, 2), (3, 77, 2), (6, 81, 3), (10, 77, 2), (13, 74, 2)], [(0, 76, 2), (3, 80, 2), (6, 83, 3), (10, 80, 1), (12, 76, 3)]]
    AC = [[(0, 81, 3), (4, 84, 2), (6, 83, 1), (7, 81, 3), (12, 76, 3)], [(0, 77, 3), (4, 81, 2), (6, 79, 1), (7, 77, 3), (12, 72, 3)], [(0, 74, 2), (2, 77, 2), (4, 81, 3), (8, 79, 2), (10, 77, 2), (12, 74, 3)], [(0, 76, 3), (4, 80, 3), (8, 83, 3), (12, 80, 1), (13, 81, 1), (14, 83, 2)]]
    s.beat(-1, (0, 4, 8, 12), (), range(2, 16, 4)); s.put('fx', riser(r, s.b), -1, 0, .25)
    for b in range(16):
        q = b % 4; s.beat(b, (0, 4, 8, 12), (4, 12), [i for i in range(16) if i % 4 != 0], .5); [s.put('hats', s.OH, b, i, .34, -.15) for i in (2, 6, 10, 14)]; cut = 700 + 2600 * (.5 - .5 * np.cos(TAU * b / 16)); c = CH[q]
        for i, d in ((0, 2), (3, 2), (6, 3), (11, 2), (14, 2)): s.notes += [(s.at(b, i), m, 'chord') for m in c]; s.put('chord', saws(c, d * s.st, cut, r, .08, .006), b, i, .8 if i else 1)
        s.play('bass', lambda m, d: upright(r, m, d) * .5 + sub(m, d)[:int(d * R)] * .6, b, [(0, BS[q], 2), (3, BS[q] + 12, 1), (6, BS[q], 2), (8, BS[q], 1), (10, BS[q] + 12, 2), (13, BS[q] + 7 if q != 3 else BS[q] + 8, 1), (14, BS[q], 2)], .9)
        if b >= 4: s.play('cup', lambda m, d: cup(r, m), b, TU[q], .55, .3)
        if b % 2: s.play('cup', lambda m, d: cup(r, m), b, [(14, CH[q][3] + 24, 1, .4), (15, CH[q][1] + 24, 1, .4)], .5, -.4)
        s.play('squeeze', lambda m, d: squeeze((m,), d), b, AC[q], .6, .15); [s.put('fast', s.SH[r.integers(3)], b, i, .5 if i % 4 == 2 else .3, -.3) for i in range(16)]; [s.put('fast', s.CL[0], b, i, .35) for i in ((4, 7, 12, 15) if q == 3 else (4, 12))]
    return s.mix({'kick': .95, 'snare': .72, 'hats': .55, 'chord': .62, 'bass': .8, 'cup': .85, 'fx': .5}, {'cup': .45, 'chord': .16, 'snare': .14, 'bass': .02, 'kick': .02}, {'squeeze': .8, 'fast': .6}, MODERN, .62)
# 2. the kilns of China: heavy slow drums, quick little ones, a zither that bends its notes. Last round: a flute
def china():
    s = Desk(140, 0, 32); r = s.rnd; BS = [38, 35, 31, 33]; TK = [skin(r, 74, 1.5, .5, .3, 1900), skin(r, 98, 1.0, .7, .28, 2300)]; GONG = ends(norm(modes(98, 3.2, [(1, 1, 1.1), (1.52, .7, .9), (2.31, .8, .8), (3.13, .6, .6), (4.27, .5, .4), (5.9, .3, .25)], r)), .01, .3); WB = [ends(norm(modes(f, .12, [(1, 1, .02), (2.6, .4, .009)], r)), .0003) for f in (820, 1090)]
    TU = [[(0, 74, 3), (3, 76, 1), (4, 78, 3), (8, 81, 4), (12, 78, 2), (14, 76, 2)], [(0, 74, 3), (4, 71, 2), (6, 74, 5), (12, 69, 2), (14, 71, 2)], [(0, 74, 2), (2, 76, 2), (4, 78, 2), (6, 81, 4), (11, 83, 1), (12, 81, 4)], [(0, 78, 2), (2, 76, 4), (8, 74, 1), (9, 76, 1), (10, 78, 1), (11, 76, 1), (12, 74, 4)]]
    LOW = [[(0, 50, 2), (3, 57, 2), (6, 62, 2), (8, 66, 2), (11, 62, 2), (14, 57, 2)], [(0, 47, 2), (3, 54, 2), (6, 59, 2), (8, 62, 2), (11, 59, 2), (14, 54, 2)], [(0, 43, 2), (3, 50, 2), (6, 59, 2), (8, 62, 2), (11, 59, 2), (14, 50, 2)], [(0, 45, 2), (3, 52, 2), (6, 57, 2), (8, 64, 2), (11, 57, 2), (14, 52, 2)]]
    FL = [[(0, 86, 6), (6, 83, 2), (8, 81, 6)], [(0, 78, 4), (4, 81, 4), (8, 83, 7)], [(0, 86, 4), (4, 88, 2), (6, 86, 2), (8, 83, 4), (12, 81, 4)], [(0, 81, 3), (3, 78, 1), (4, 76, 4), (8, 78, 2), (10, 81, 6)]]
    s.put('gong', GONG, -1, 0, .7); [s.put('wood', WB[i % 2], -1, i, .3 + .03 * i, .3) for i in range(16)]
    for b in range(16):
        q = b % 4; s.beat(b, [(0, 6, 10), (0, 3, 10), (0, 6, 7, 10), (0, 6, 10, 13)][q], (8,), range(0, 16, 2), .55)
        for i, n in {1: ((14, 4),), 3: ((6, 3), (12, 6))}.get(q, ()): [s.put('hats', s.H[1], b, i + 2 * j / n, .18 + .2 * j / n, .3 - .5 * j / n) for j in range(n)]
        s.play('bass', lambda m, d: sub(m, d), b, [(0, BS[q], 5), (6, BS[q], 3), (10, BS[q], 5)], .85); s.play('zither', lambda m, d: koto(r, m, 1.1, .7), b, LOW[q], .40, -.3)
        if 2 <= b < 8 or b >= 10: s.play('zither', lambda m, d: koto(r, m, max(.6, d * 1.6), 1, [(0, 0), (.10, 0), (.17, .35), (.26, 0)] if d > .35 else None), b, TU[q], .75, .2)
        [s.put('wood', WB[(i // 3) % 2], b, i, .34, .45) for i in (3, 6, 11, 14)]; s.put('drum', TK[0], b, 0, .55 if q else .9)
        if q == 3: [s.put('drum', TK[1], b, i, .35 + .05 * j, .3 * (-1) ** j) for j, i in enumerate((10, 11, 13, 14, 15))]
        if b in (0, 8): s.put('gong', GONG, b, 0, .5)
        s.play('flute', lambda m, d: flute(r, m, d), b, FL[q], .7, .1); [s.put('fast', s.H[r.integers(5)], b, i, .5 if i % 4 == 2 else .3, .3) for i in range(16)]; [s.put('fast', TK[1], b, i, .55, -.2) for i in (4, 7, 12, 14)]
    return s.mix({'kick': .95, 'snare': .9, 'hats': .5, 'zither': .95, 'bass': .8, 'wood': .6, 'drum': .55, 'gong': .35}, {'zither': .24, 'wood': .3, 'drum': .25, 'gong': .3, 'snare': .2, 'bass': .02, 'kick': .02}, {'flute': .75, 'fast': .6}, MODERN, .4, 1.8)
# 3. the clocks of Tokyo: city pop. The hats are clocks, the melody is a music box. Last round: horns, and an alarm
def japan():
    s = Desk(126, .04, 33); r = s.rnd; CH = [(58, 62, 65, 69), (57, 61, 64, 67), (57, 60, 62, 65), (55, 58, 60, 64)]; BS = [34, 33, 38, 36]; TI = [ends(norm(modes(f, .06, [(1, 1, .006), (1.7, .6, .004), (2.9, .3, .003)], r)), .0002) for f in (3100, 2350)]; AL = ends(norm(modes(2093, .10, [(1, 1, .05), (2.4, .5, .03)], r)), .0003)
    TU = [[(0, 81, 2), (3, 82, 1), (4, 81, 2), (7, 77, 3), (12, 74, 2), (14, 77, 2)], [(0, 76, 4), (6, 73, 2), (8, 76, 2), (11, 79, 5)], [(0, 77, 2), (3, 79, 1), (4, 81, 2), (7, 84, 3), (12, 81, 2), (14, 79, 2)], [(0, 79, 3), (4, 76, 2), (7, 72, 3), (12, 74, 1), (13, 76, 1), (14, 79, 2)]]
    [s.put('ticks', TI[i // 4 % 2], -1, i, .6, .2) for i in range(0, 16, 2)]; [s.put('ticks', AL, -1, 12 + i / 2, .25, -.3) for i in range(8)]
    for b in range(16):
        q = b % 4; s.beat(b, [(0, 6, 8), (0, 3, 8, 14), (0, 6, 8), (0, 3, 8, 11)][q], (4, 12), range(0, 16, 2), .35); [s.put('ticks', TI[i // 2 % 2], b, i, .55 if i % 4 == 0 else .4, .35 * (-1) ** (i // 2)) for i in range(0, 16, 2)]
        s.play('keys', lambda m, d: keys(m, d), b, [(0, CH[q], 3), (6, CH[q], 2, .8), (11, CH[q], 1, .65), (14, CH[(q + 1) % 4], 2, .8)], .7, -.12); s.play('pad', lambda m, d: saws(m, d, 900, r, .07, .12), b, [(0, CH[q], 16)], .3, 0, 1.0)
        B = BS[q]; s.play('bass', lambda m, d: upright(r, m, d) * .7 + acid(m, d, 700) * .35, b, [(0, B, 2), (3, B + 12, 1), (4, B, 1, .7), (6, B, 2), (8, B, 1), (10, B + 12, 1), (11, B + 10 if q in (1, 2) else B + 7, 1), (14, BS[(q + 1) % 4] + (0, -1, 1, -2)[q], 2, .8)], .9)
        if b >= 4: s.play('box', lambda m, d: box(r, m), b, TU[q], .6, .2)
        if b >= 12: s.play('box', lambda m, d: box(r, m), b, [(i + 2, m - 12, d, .5) for i, m, d in TU[q] if i < 12], .5, -.4)
        s.play('horns', lambda m, d: brass(r, m, d, .9), b, [(0, tuple(m + 12 for m in CH[q][1:]), 2), (6, tuple(m + 12 for m in CH[q][1:]), 1), (11, tuple(m + 12 for m in CH[q][1:]), 2)], .6)
        [s.put('fast', s.H[r.integers(5)], b, i, .5 if i % 4 == 2 else .3, .3) for i in range(16)]; [s.put('fast', AL, b, i / 2 + 12, .20, -.3) for i in range(8) if q == 3]
    return s.mix({'kick': .9, 'snare': .85, 'hats': .35, 'ticks': .55, 'keys': .75, 'pad': .5, 'bass': .85, 'box': .8}, {'box': .4, 'keys': .14, 'pad': .2, 'ticks': .15, 'snare': .16, 'bass': .02, 'kick': .02}, {'horns': .75, 'fast': .55}, MODERN, .4)
# 4. the river of Georgia: feet on a wooden floor, hands, a banjo that never stops. Last round: a fiddle
def georgia():
    s = Desk(118, .08, 34); r = s.rnd; CH = [(55, 59, 62, 67), (52, 59, 64, 67), (48, 60, 64, 67), (50, 57, 62, 66)]; BS = [31, 28, 36, 38]; ST = [skin(r, 82, .5, .3, .25, 700), skin(r, 90, .45, .3, .25, 800)]; HD = [clapping(r, 7) for _ in range(3)]
    ROLL = [0, 2, 1, 3, 2, 0, 3, 1, 0, 2, 1, 3, 2, 3, 1, 2]; TU = [[(0, 74, 2), (2, 76, 2), (4, 79, 3), (8, 76, 1), (9, 74, 1), (10, 71, 4)], [(0, 71, 2), (2, 74, 2), (4, 76, 3), (8, 74, 1), (9, 71, 1), (10, 67, 4)], [(0, 72, 2), (2, 76, 2), (4, 79, 3), (8, 81, 2), (10, 79, 2), (12, 76, 3)], [(0, 74, 3), (4, 78, 2), (6, 81, 2), (8, 78, 2), (10, 76, 2), (12, 74, 4)]]
    [s.put('kick', ST[i // 8], -1, i, .8) for i in (0, 8)]; [s.put('hands', HD[i // 8], -1, i, .7) for i in (4, 12)]; s.play('banjo', lambda m, d: banjo(r, m), -1, [(12, 62, 1), (13, 64, 1), (14, 66, 2)], .6)
    for b in range(16):
        q = b % 4; c = CH[q]
        for i in (0, 8, 11) if q % 2 else (0, 6, 8): s.put('kick', ST[r.integers(2)], b, i, 1 if i % 8 == 0 else .6, log='kick'); s.put('kick', s.K[0], b, i, .55)
        for i in (4, 12): s.put('hands', HD[r.integers(3)], b, i, .9, 0, .003, 'snare'); s.put('snare', s.SN[r.integers(3)], b, i, .30)
        if q == 3: [s.put('hands', HD[0], b, i, .5) for i in (13, 14, 15)]
        [s.put('hats', s.SH[r.integers(3)], b, i, .55 if i % 4 == 2 else .3, .3) for i in range(16)]; s.play('banjo', lambda m, d: banjo(r, m), b, [(i, c[k] + (12 if k < 3 and i % 8 > 4 else 0), 1, .95 if i % 4 == 0 else .62) for i, k in enumerate(ROLL)], .55, -.22)
        s.play('bass', lambda m, d: upright(r, m, d), b, [(0, BS[q], 3), (4, BS[q] + 7, 2, .8), (8, BS[q], 3), (12, BS[q] + 7, 2, .8), (14, BS[q] + (4 if q != 1 else 3), 2, .7)], 1)
        if 4 <= b < 8 or b >= 12: s.play('guitar', lambda m, d: guitar(r, m, max(.4, d * 1.3)), b, TU[q], .7, .25)
        s.play('strum', lambda m, d: sum(np.pad(guitar(r, n, .30), (int(j * .009 * R), 0))[:int(.30 * R)] for j, n in enumerate(m)) / 3, b, [(i, tuple(n + 12 for n in c[1:]), 1, .6 if i % 4 == 2 else .35) for i in (2, 6, 10, 14)], .5, .4)
        s.play('fiddle', lambda m, d: fiddle(r, m, d, m - 1), b, [(i, m + 12, d) for i, m, d in TU[q]], .6, -.1); [s.put('fast', HD[r.integers(3)], b, i, .4) for i in (2, 6, 10, 14)]; [s.put('fast', ST[1], b, i, .45) for i in (2, 3, 7, 10, 14)]
    return s.mix({'kick': 1, 'snare': .6, 'hands': .8, 'hats': .5, 'banjo': .85, 'bass': .95, 'guitar': .75, 'strum': .5}, {'banjo': .14, 'guitar': .2, 'hands': .22, 'bass': .04, 'kick': .1, 'strum': .16}, {'fiddle': .7, 'fast': .7}, [-14, -7, -7, -8, -8.5, -9.5, -11.5, -14, -19], .22, 1.0, 1.3)
# 5. the beach of Senegal, at night: the drums of music.py (our own patterns, not a traditional rhythm), a wooden xylophone, a guitar with clean short notes. Last round: more drums, and horns
def senegal():
    s = Desk(112, .05, 35); r = s.rnd; BS = [33, 31, 29, 31]; CH = [(57, 60, 64), (55, 59, 62), (53, 57, 60), (55, 59, 62)]; D = {k: [stroke(r, *k) for _ in range(2)] for k in (('mbeng', 'g'), ('mbeng', 'p'), ('mbeng', 't'), ('tungone', 't'), ('tungone', 'p'), ('nder', 'g'), ('nder', 't'), ('nder', 'x'), ('lamb', 'g'), ('talmbat', 'p'))}
    def hit(bus, d, k, b, L, g, pan): [s.put(bus, D[d, k][r.integers(2)], b, q, g * r.uniform(.85, 1.1), pan, r.normal(0, .003)) for q in L]
    MA = [[(0, 69, 1), (2, 72, 1), (3, 76, 1), (6, 74, 1), (8, 72, 1), (10, 69, 1), (11, 72, 1), (14, 67, 1)], [(0, 71, 1), (2, 74, 1), (3, 79, 1), (6, 76, 1), (8, 74, 1), (10, 71, 1), (11, 74, 1), (14, 67, 1)], [(0, 69, 1), (2, 72, 1), (3, 77, 1), (6, 76, 1), (8, 72, 1), (10, 69, 1), (11, 72, 1), (14, 76, 1)], [(0, 74, 1), (2, 71, 1), (3, 74, 1), (6, 79, 1), (8, 76, 1), (10, 74, 1), (11, 71, 1), (14, 67, 1)]]
    GT = [[(0, 81, 1), (1, 79, 1), (3, 76, 2), (6, 79, 1), (7, 81, 2), (10, 84, 2), (13, 81, 1), (14, 79, 2)], [(0, 79, 1), (1, 76, 1), (3, 74, 2), (6, 76, 1), (7, 79, 2), (10, 83, 2), (13, 79, 1), (14, 76, 2)], [(0, 77, 1), (1, 76, 1), (3, 72, 2), (6, 76, 1), (7, 77, 2), (10, 81, 2), (13, 77, 1), (14, 76, 2)], [(0, 74, 1), (1, 76, 1), (3, 79, 2), (6, 83, 1), (7, 81, 2), (10, 79, 2), (13, 76, 1), (14, 74, 2)]]
    hit('drum', 'nder', 't', -1, (0, 1, 2, 4, 6, 7, 8, 10, 11, 12, 13, 14, 15), .7, 0)
    for b in range(16):
        q = b % 4; s.beat(b, (0, 4, 8, 12), (), range(2, 16, 4), 0); [s.put('hats', s.SH[r.integers(3)], b, i, .5 if i % 4 == 2 else .28, -.3) for i in range(16)]; [s.put('snare', s.CL[r.integers(3)], b, i, .5, 0, 0, 'snare') for i in (4, 12)]
        hit('drum', 'mbeng', 'g', b, (0, 10), .7, -.35); hit('drum', 'mbeng', 'p', b, (3, 6, 13), .5, -.35); hit('drum', 'mbeng', 't', b, (4, 7, 12, 15), .45, -.35); hit('drum', 'tungone', 't', b, (2, 3, 6, 10, 11, 14), .40, .45); hit('drum', 'tungone', 'p', b, (0, 8), .35, .45); hit('drum', 'lamb', 'g', b, (0, 7, 10), .7, 0)
        if q == 3: hit('drum', 'nder', 't', b, (8, 9, 11, 12, 13, 15), .75, .1); hit('drum', 'nder', 'x', b, (10, 14), .7, .1)
        s.play('bass', lambda m, d: upright(r, m, d) * .6 + sub(m, d)[:int(d * R)] * .55, b, [(0, BS[q], 3), (3, BS[q] + 12, 1), (6, BS[q] + 7, 2), (10, BS[q], 2), (13, BS[q] + 7, 1), (14, BS[q] + 12, 2)], .9); s.play('wood', lambda m, d: bars(r, m), b, MA[q], .6, .3); s.play('keys', lambda m, d: keys(m, d, .7), b, [(2, CH[q], 1), (6, CH[q], 1), (10, CH[q], 1), (14, CH[q], 1)], .4, -.2)
        if 4 <= b < 8 or b >= 12: s.play('guitar', lambda m, d: guitar(r, m, max(.22, d)), b, GT[q], .55, -.25)
        hit('fast', 'nder', 't', b, [(0, 2, 3, 6, 7, 10, 11, 14), (0, 1, 3, 4, 6, 8, 9, 11, 14, 15)][b % 2], .7, .15); hit('fast', 'nder', 'g', b, (4, 12), .7, .15); hit('fast', 'talmbat', 'p', b, (2, 6, 10, 14), .5, -.4); s.play('horns', lambda m, d: brass(r, m, d, .9), b, [(0, tuple(m + 12 for m in CH[q]), 2), (3, tuple(m + 12 for m in CH[q]), 1), (10, tuple(m + 12 for m in CH[q]), 3)] if b % 2 == 0 else [(6, tuple(m + 12 for m in CH[q]), 1), (7, tuple(m + 12 for m in CH[q]), 2)], .45)
    return s.mix({'kick': .75, 'snare': .5, 'hats': .5, 'drum': .85, 'bass': .85, 'wood': .75, 'keys': .55, 'guitar': .7}, {'drum': .14, 'wood': .2, 'guitar': .2, 'keys': .12, 'bass': .02, 'kick': .02}, {'fast': .8, 'horns': .5}, MODERN, .35, 1.1)
# 6. space: a synthesizer with much time, a bass that breathes, and somebody up there who plays a bell. Last round: all the stars at once
def space():
    s = Desk(116, 0, 36); r = s.rnd; CH = [(62, 65, 69, 76), (58, 62, 65, 72), (57, 60, 65, 72), (55, 60, 64, 67)]; BS = [38, 34, 29, 36]; BIG = [snare(r, 170, .32, .9, 1.0, 900, .5) for _ in range(2)]
    TU = [[(0, 81, 4), (6, 84, 2), (8, 88, 6)], [(0, 86, 4), (6, 84, 2), (8, 81, 6)], [(0, 77, 4), (6, 81, 2), (8, 84, 4), (12, 81, 4)], [(0, 79, 6), (8, 76, 4), (12, 79, 4)]]
    s.put('fx', riser(r, s.b, 300, 5000), -1, 0, .35); s.play('pad', lambda m, d: saws(m, d, 1100, r, .1, .5), -1, [(0, CH[3], 16)], .4, 0, 1.02)
    for b in range(16):
        q = b % 4; c = CH[q]; s.beat(b, (0, 4, 8, 12), (), [2, 6, 10, 14], 0); [s.put('snare', BIG[r.integers(2)], b, i, .85, 0, 0, 'snare') for i in (4, 12)]; [s.put('hats', s.H[r.integers(5)], b, i, .16, -.3) for i in range(1, 16, 2)]
        s.play('pad', lambda m, d: saws(m, d, 1300, r, .10, .25), b, [(0, c, 16)], .55, 0, 1.03); s.play('bass', lambda m, d: acid(m, d, 900) * .6 + sub(m, d)[:int(d * R)] * .5, b, [(i, BS[q] + (12 if i in (6, 14) else 0), 2, 1 if i % 4 == 2 else .8) for i in range(0, 16, 2)], .85)
        up = (c[0], c[1], c[2], c[3], c[2] + 12, c[3], c[2], c[1]); s.play('arp', lambda m, d: acid(m, d, 2400), b, [(i, up[i % 8] + (12 if b >= 8 else 0), 1, .9 if i % 4 == 0 else .6) for i in range(16)], .34, .35 * np.sin(TAU * b / 8))
        if 4 <= b < 8 or b >= 12: s.play('bell', lambda m, d: box(r, m, max(1.2, d * 1.4)), b, TU[q], .7, -.1); s.play('bell', lambda m, d: box(r, m, max(1.2, d * 1.4)), b, [(i + 3, m, d, .35) for i, m, d in TU[q]], .7, .6)
        if b in (0, 8): s.put('fx', crash(r), b, 0, .4)
        s.play('star', lambda m, d: acid(m, d, 3600), b, [(i, c[(i * 3) % 4] + 24, 1, .8 if i % 3 == 0 else .4) for i in range(16)], .4, -.3 * np.sin(TAU * b / 8)); s.play('lead', lambda m, d: saws((m,), d, 2600, r, .12, .02), b, TU[q], .6); [s.put('fast', s.H[r.integers(5)], b, i, .5 if i % 4 == 2 else .3, .3) for i in range(16)]; [s.put('fast', s.CL[1], b, i, .3) for i in (4, 12, 14)]
    return s.mix({'kick': .95, 'snare': .75, 'hats': .45, 'pad': .7, 'bass': .8, 'arp': .7, 'bell': .85, 'fx': .4}, {'bell': .5, 'pad': .25, 'arp': .28, 'snare': .34, 'bass': .02, 'kick': .02, 'fx': .3}, {'star': .5, 'lead': .55, 'fast': .5}, MODERN, .6, 2.4)
ALL = dict(limoges=limoges, china=china, japan=japan, georgia=georgia, senegal=senegal, space=space)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for k in sys.argv[2:] or ALL:
        s, L = ALL[k](); n = 'tour-' + k; [wav(f'{out}/{n}-{a}.wav', v) for a, v in L.items()]; wav(f'{out}/{n}=rounds 1 and 2.wav', full(L, 'base')); wav(f'{out}/{n}=last round.wav', full(L, 'base', 'last')); json.dump({'loop': s.loop(), 'bar': s.b, 'intro': s.I, 'bars': s.N, 'swing': s.sw, 'hits': {a: sorted(v) for a, v in s.hits.items()}, 'notes': s.notes, 'lates': []}, open(f'{out}/{n}.meta', 'w'), default=float); save(n, s, L, {'base': '72k', 'last': '48k'})
