#!/usr/bin/env python3
"""The rapper, for music.py. A machine says our own short text, line by line; then each syllable is moved to its place on the beat.
   1. tts: Supertonic 3 says one line in one go, so that it keeps the melody of a real sentence
   2. align: where does each vowel begin? (the ear hears the beat of a word at the start of its vowel, not at the start of its consonant)
   3. bend: the line is taken apart (WORLD, pip install pyworld) and put together again with a bent clock: vowels get longer or shorter, consonants keep their length
   4. late: the same measurement again on the result, against the grid. music.py prints it"""
import os, re, json, hashlib, numpy as np
R = 44100; HOP = 220  # 5 ms
VOW = 'aiueo'
def moras(s):  # 'ha-shi-ru a-me': the syllables, and which ones start a new word
    L, W = [], []
    for w in s.split():
        for i, m in enumerate(w.split('-')): L.append(m); W.append(i == 0)
    return L, W
class Mouth:
    def __init__(self, model, tmp):
        import sherpa_onnx; self.S = sherpa_onnx; self.M = model; self.tmp = tmp; os.makedirs(tmp, exist_ok=True); self.eng = None; self.mix = {}
    def load(self, voices):  # mixes of two voices are new people. The file with them is written beside our other temporary files, never into the model
        f = lambda x: os.path.join(self.M, x); b = open(f('voice.bin'), 'rb').read(); h = np.frombuffer(b[:48], np.int64).copy(); n, k = int(h[0]), int(h[1] * h[2]); V = np.frombuffer(b[48:], np.float32); A, B = V[:n * k].reshape(n, -1), V[n * k:].reshape(n, -1); A2, B2 = list(A), list(B)
        for v in voices: P = [p.split('*') for p in v.split('+')]; self.mix[v] = len(A2); A2.append(sum(float(w) * A[int(i)] for i, w in P)); B2.append(sum(float(w) * B[int(i)] for i, w in P))
        h[0] = h[3] = len(A2); vb = os.path.join(self.tmp, 'rap-voices.bin'); open(vb, 'wb').write(h.tobytes() + np.array(A2, np.float32).tobytes() + np.array(B2, np.float32).tobytes()); S = self.S
        self.eng = S.OfflineTts(S.OfflineTtsConfig(model=S.OfflineTtsModelConfig(supertonic=S.OfflineTtsSupertonicModelConfig(duration_predictor=f('duration_predictor.int8.onnx'), text_encoder=f('text_encoder.int8.onnx'), vector_estimator=f('vector_estimator.int8.onnx'), vocoder=f('vocoder.int8.onnx'), tts_json=f('tts.json'), unicode_indexer=f('unicode_indexer.bin'), voice_style=vb), num_threads=3)))
    def say(self, text, voice, speed, lang, take=0):
        p = os.path.join(self.tmp, 'rap-' + hashlib.md5(json.dumps([text, voice, speed, lang, take]).encode()).hexdigest()[:12] + '.npy')
        if not os.path.exists(p):
            if self.eng is None or '*' in voice and voice not in self.mix: self.load(sorted({v for v in (voice, *self.mix) if '*' in v}))
            g = self.S.GenerationConfig(); g.sid = self.mix[voice] if '*' in voice else int(voice); g.speed = speed; g.num_steps = 16 + take; g.extra = {'lang': lang}; x = np.array(self.eng.generate(text, g).samples, np.float32); r = self.eng.sample_rate
            if r != R: x = np.interp(np.arange(int(len(x) * R / r)) * r / R, np.arange(len(x)), x)
            q = np.where(np.abs(x) > .015 * np.abs(x).max() + .004)[0]; x = x[max(0, q[0] - 1500):q[-1] + 2500]; np.save(p, (x / np.abs(x).max() * .8).astype(np.float32))
        return np.load(p)
def rise(x):  # how strongly a vowel begins, every 5 ms: more strength between 250 and 3500, and a change of its colour
    n = 1024; w = np.hanning(n); m = len(x) // HOP + 1; y = np.pad(x, (n // 2, n)); P = np.abs(np.fft.rfft(np.stack([y[i * HOP:i * HOP + n] * w for i in range(m)]), axis=1)) ** 2; f = np.fft.rfftfreq(n, 1 / R)
    E = np.geomspace(250, 3800, 17); B = np.stack([P[:, (f >= a) & (f < b)].sum(1) for a, b in zip(E, E[1:])], 1); L = np.log10(B + 1e-4 * B.max()); k = 4
    d = np.zeros(m); d[k:-k] = np.maximum(0, L[2 * k:] - L[:-2 * k]).mean(1); e = np.sqrt(B.sum(1)); e /= e.max(); up = np.zeros(m); up[k:-k] = np.maximum(0, e[2 * k:] - e[:-2 * k]); o = d / (np.percentile(d, 97) + 1e-9) * .55 + up / (np.percentile(up, 97) + 1e-9) * .75; return np.minimum(o, 1.6), e
def clear(L, W): return [0 if l in ('n', 't', 'p') or i and not W[i] and l in VOW else .5 if l[0] in VOW + 'nmrwy' and i else 1 for i, l in enumerate(L)]  # can one hear where it starts? A long vowel has no second start
def sharp(L, W, lang): return [k > (.4 if lang == 'en' else .6) for k in clear(L, W)]
def weigh(L, lang): return [1.0] * len(L) if lang == 'ja' else [.62 + .13 * len(l) for l in L]
def align(x, L, W, weight):  # the best row of places: strong beginnings, and lengths as one expects them
    o, e = rise(x); T = len(o); live = np.where(e > .06)[0]; a, b = live[0], live[-1]; n = len(L); w = np.array(weight, float); unit = (b - a) / w.sum(); K = clear(L, W)
    S = np.full((n, T), -1e9); Bk = np.zeros((n, T), int); t = np.arange(T); S[0] = o * 1.0 - ((t - a) / unit / .8) ** 2 * .6
    for i in range(1, n):
        d0 = unit * w[i - 1]; lo, hi = max(3, int(d0 * .4)), int(d0 * (3.6 if W[i] else 2.1)) + 2; D = np.arange(lo, hi); cost = 1.1 * np.log(D / d0) ** 2 * np.where((D > d0) & bool(W[i]), .35, 1); C = np.full((len(D), T), -1e9)
        for j, q in enumerate(D): C[j, q:] = S[i - 1, :T - q] - cost[j]
        j = C.argmax(0); S[i] = C[j, t] + K[i] * o; Bk[i] = t - D[j]
    end = S[-1] - (np.maximum(0, (b - t) / (unit * w[-1]) - 1.2)) ** 2 * .5; r = [int(end.argmax())]
    for i in range(n - 1, 0, -1): r.append(int(Bk[i, r[-1]]))
    return np.array(r[::-1]) * HOP / R
def bend(x, at, to, end, semi=0, form=1.0, flat=.8, acc=None, hold=.075, lead=.09):
    """at: where the vowels are, to: where they shall be (seconds; the first consonant comes before to[0]). Answers (sound, seconds of silence it needs before the beat)"""
    import pyworld as pw
    y = x.astype(np.float64) + 1e-6 * np.random.default_rng(1).normal(0, 1, len(x)); f0, t = pw.harvest(y, R, f0_floor=70, f0_ceil=420, frame_period=5); f0 = pw.stonemask(y, f0, t, R); sp = pw.cheaptrick(y, f0, t, R, f0_floor=70); ap = pw.d4c(y, f0, t, R)
    at, to = list(at), list(to); lead = min(lead, at[0]); X, Y = [at[0] - lead, at[0]], [to[0] - lead, to[0]]
    for i in range(1, len(at)):
        A, B = at[i] - at[i - 1], to[i] - to[i - 1]; c = min(hold, A * .5, B * .5)  # the consonant keeps its length
        if B > A * 1.5 and B - A > .09: s = min(B - c - .02, (A - c) * 1.45); X += [at[i] - c - .001, at[i] - c]; Y += [to[i - 1] + s, to[i] - c]
        else: X.append(at[i] - c); Y.append(to[i] - c)
        X.append(at[i]); Y.append(to[i])
    tail = min(len(x) / R - at[-1], .5); X.append(at[-1] + tail); Y.append(max(to[-1] + min(tail, end - to[-1]), to[-1] + .06)); X, Y = np.array(X), np.array(Y); T = np.arange(Y[0], Y[-1], .005); S = np.interp(T, Y, X) / .005; i0 = np.clip(S.astype(int), 0, len(f0) - 2); k = (S - i0)[:, None]
    F = np.where(k[:, 0] < .5, f0[i0], f0[i0 + 1]); v = F > 0; mid = np.exp(np.log(f0[f0 > 0]).mean()); F[v] = mid * (F[v] / mid) ** flat * 2 ** (semi / 12)
    q = np.where(v)[0]; g = np.interp(np.arange(len(F)), q, np.log(F[q])); ker = np.hanning(7) / np.hanning(7).sum(); g = np.convolve(np.pad(g, 3, 'edge'), ker, 'valid'); F[v] = np.exp(g)[v]
    SP = np.exp(np.log(sp[i0]) * (1 - k) + np.log(sp[i0 + 1]) * k); AP = ap[i0] * (1 - k) + ap[i0 + 1] * k
    if form != 1: nb = SP.shape[1]; ix = np.arange(nb) / form; SP = np.stack([np.interp(ix, np.arange(nb), r) for r in SP])
    z = pw.synthesize(F, np.ascontiguousarray(SP), np.ascontiguousarray(AP), R, 5.0)
    if acc is not None:  # louder on the strong places
        P = np.arange(len(z)) / R + Y[0]; z *= np.interp(P, to, 10 ** (np.array(acc) / 20))
    z[:200] *= np.linspace(0, 1, 200); n = min(1300, len(z) // 4); z[-n:] *= np.linspace(1, 0, n) ** 1.5; return z.astype(np.float32), Y[0]
def late(z, t0, to, strong):
    """How far is each syllable from its place, in ms? Measured again, on the finished sound, without looking at the places first: the biggest jump of rise() within 75 ms"""
    o, _ = rise(z); r = []
    for g, s in zip(to, strong):
        if not s: continue
        c = int(round((g - t0) * R / HOP)); a = max(0, c - 15); q = o[a:c + 16]
        if len(q) and q.max() > .25: r.append(((a + int(q.argmax())) - (g - t0) * R / HOP) * 5)
    return r
# ---- the words. Everything here is our own text.
# (what is said, the syllables, the sixteenth of the bar on which each one falls (below 0: before the bar), how fast it was spoken, which take: the ones that a recogniser understood best after bending)
r = lambda *a: [i for x in a for i in (range(x[0], x[1] + 1) if isinstance(x, tuple) else [x])]
JA_VOICE, JA_CREW = '7*0.45+6*0.55', '9*0.5+5*0.5'
JA = {
 'verse1': [  # rain in Tokyo, he runs through the night / a river of neon shines in the window / foot on the gas, he becomes wind / before the door closes he slips through / one joins a broken bowl with gold / it has scars, so it gets strong / and if the white car is the same ... / may I bump it? No! Because no!
  ('雨の東京、夜を走る。', 'a-me-no to-o-kyo-o yo-ru-o ha-shi-ru', r((0, 12))), ('ネオンの川が、窓に光る。', 'ne-o-n-no ka-wa-ga ma-do-ni hi-ka-ru', r((0, 12))),
  ('アクセル踏んで、風になる。', 'a-ku-se-ru fu-n-de ka-ze-ni na-ru', r((0, 6), (8, 12))), ('扉が閉まる、前にくぐる。', 'to-bi-ra-ga shi-ma-ru ma-e-ni ku-gu-ru', r((0, 12))),
  ('割れた茶碗を、金でつなぐ。', 'wa-re-ta cha-wa-n-o ki-n-de tsu-na-gu', r((0, 12))), ('傷があるから、強くなる。', 'ki-zu-ga a-ru-ka-ra tsu-yo-ku na-ru', r((0, 6), (8, 12))),
  ('白い車も、同じなら、', 'shi-ro-i ku-ru-ma-mo o-na-ji na-ra', r((0, 6), (8, 12))), ('ぶつけてもいい？いや、だめだから！', 'bu-tsu-ke-te-mo i-i i-ya da-me-da-ka-ra', r((0, 6), (8, 14)))],
 'hook': [  # run, run, in the rain / shine, shine, gold of the scar / turn, turn, city at night / give it back, give it back, see you tomorrow
  ('走れ、走れ、雨の中。', 'ha-shi-re ha-shi-re a-me-no na-ka', [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14]), ('光れ、光れ、傷の金。', 'hi-ka-re hi-ka-re ki-zu-no ki-n', [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14]),
  ('回せ、回せ、夜の街。', 'ma-wa-se ma-wa-se yo-ru-no ma-chi', [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14]), ('返せ、返せ、また明日。', 'ka-e-se ka-e-se ma-ta a-shi-ta', [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14])],
 'verse2': [  # three black shadows behind / slide, turn, a road of rain / in the mirror they get small / bye-bye everybody, I go home first / I am not sleepy, only twelve / no licence, we do not talk about that / top of the tower, the star falls / will I be in time? I will be in time!
  ('黒い影が、三つ後ろ。', 'ku-ro-i ka-ge-ga mi-t-tsu u-shi-ro', r((0, 5), (7, 12))), ('滑れ、曲がれ、雨の道路。', 'su-be-re ma-ga-re a-me-no do-o-ro', r((0, 2), (4, 6), (7, 12))),
  ('ミラーの中で、小さくなる。', 'mi-ra-a-no na-ka-de chi-i-sa-ku na-ru', r((0, 12))), ('バイバイみんな、先に帰る。', 'ba-i-ba-i mi-n-na sa-ki-ni ka-e-ru', r((0, 12))),
  ('眠くないよ、まだ十二歳。', 'ne-mu-ku-na-i-yo ma-da ju-u-ni-sa-i', r((0, 12))), ('免許がない。それは言わない。', 'me-n-kyo-ga na-i so-re-wa i-wa-na-i', r((0, 12))),
  ('塔のてっぺん、星が落ちる。', 'to-o-no te-p-pe-n ho-shi-ga o-chi-ru', r((0, 12))), ('間に合うかな？間に合わせる！', 'ma-ni-a-u ka-na ma-ni-a-wa-se-ru', r((0, 5), (7, 12)))]}
EN_VOICE, EN_CREW = '5*0.5+9*0.5', '6*0.6+7*0.4'
EN = {
 'chorus': [
  ("It's twelve past four, and it's twelve past four.", "it's twelve past four and it's twelve past four", [-1, 0, 2, 4, 6, 7, 8, 10, 12]), ("It was twelve past four when I came through the door.", 'it was twelve past four when i came through the door', [-2, -1, 0, 2, 4, 6, 7, 8, 10, 11, 12]),
  ("Taxi, taxi, don't you honk at me.", "ta-xi ta-xi don't you honk at me", [0, 1, 4, 5, 7, 8, 10, 11, 12]), ("I've been crossing this street since a quarter past three.", "i've been cros-sing this street since a quar-ter past three", [-2, -1, 0, 1, 2, 4, 6, 7, 8, 9, 10, 12])],
 'verse': [
  ("My coffee's still hot, and it's hot all day.", "my cof-fee's still hot and it's hot all day", [-1, 0, 1, 2, 4, 6, 7, 8, 10, 12]), ("The light is still red, and it's going to stay.", "the light is still red and it's go-ing to stay", [-1, 0, 1, 2, 4, 6, 7, 8, 9, 10, 12]),
  ('I dropped my key, and it rolled down the drain.', 'i dropped my key and it rolled down the drain', [-1, 0, 2, 4, 6, 7, 8, 10, 11, 12]), ("Now my arm is down there, but I can't complain.", "now my arm is down there but i can't com-plain", [-2, -1, 0, 1, 2, 4, 6, 7, 8, 11, 12]),
  ('A rat walks by with a pizza slice.', 'a rat walks by with a pi-zza slice', [-1, 0, 2, 4, 6, 7, 8, 10, 12]), ("He says: good evening. I say: that's nice.", "he says good eve-ning i say that's nice", [-1, 0, 2, 4, 5, 7, 8, 10, 12]),
  ("The man on the phone says he'll be there soon.", "the man on the phone says he'll be there soon", [-1, 0, 2, 3, 4, 6, 7, 8, 10, 12]), ("He's been saying that since the middle of June.", "he's been say-ing that since the mid-dle of june", [-2, -1, 0, 1, 2, 4, 6, 8, 9, 10, 12])]}
PICK = {'jaa': {'verse1': [(0.8, 0), (0.88, 0), (0.88, 0), (0.95, 1), (0.88, 0), (0.88, 0), (1.02, 0), (0.8, 0)], 'hook': [(0.95, 1), (0.8, 0), (0.88, 0), (1.02, 0)], 'verse2': [(0.95, 1), (0.88, 0), (0.8, 0), (0.8, 0), (0.95, 1), (0.8, 0), (0.8, 0), (0.8, 0)]}, 'jab': {'verse1': [(0.8, 0), (0.8, 0), (0.8, 0), (1.02, 0), (1.02, 0), (0.95, 1), (0.88, 0), (0.95, 1)], 'hook': [(1.02, 0), (0.88, 0), (0.88, 0), (1.02, 0)], 'verse2': [(1.02, 0), (0.8, 0), (0.8, 0), (0.8, 0), (0.8, 0), (0.8, 0), (0.8, 0), (1.02, 0)]}, 'ena': {'chorus': [(0.95, 1), (0.8, 0), (1.02, 0), (0.88, 0)], 'verse': [(0.95, 1), (0.8, 0), (1.02, 0), (0.8, 0), (0.8, 0), (0.95, 1), (0.8, 0), (0.95, 1)]}, 'enb': {'chorus': [(0.8, 0), (0.88, 0), (0.8, 0), (0.8, 0)], 'verse': [(0.88, 0), (0.88, 0), (0.88, 0), (0.88, 0), (0.88, 0), (0.88, 0), (0.88, 0), (0.88, 0)]}}  # part by part, line by line: (speed, take)
def sing(x, d, f, rnd, breath=.12, walk=.35):  # one open vowel, held as long as we like: x gives the mouth, f the melody (one number every 5 ms, in Hz)
    import pyworld as pw
    y = x.astype(np.float64); f0, t = pw.harvest(y, R, f0_floor=70, f0_ceil=520, frame_period=5); sp = pw.cheaptrick(y, f0, t, R, f0_floor=70); ap = pw.d4c(y, f0, t, R); v = np.where(f0 > 0)[0]; e = np.array([sp[i].sum() for i in v]); v = v[e > .25 * e.max()]; n = int(d / .005); a, b = v[len(v) // 5], v[len(v) * 4 // 5]
    p = np.abs(((np.cumsum(rnd.normal(walk, .5, n)) % (2 * (b - a + 1))) - (b - a + 1))); i = np.clip((a + p).astype(int), 0, len(f0) - 1); S = sp[i]; k = np.hanning(9); k /= k.sum(); S = np.exp(np.apply_along_axis(lambda c: np.convolve(np.pad(c, 4, 'edge'), k, 'valid'), 0, np.log(S))); A = np.clip(ap[i] + breath, 0, 1); z = pw.synthesize(np.asarray(f[:n], float), np.ascontiguousarray(S), np.ascontiguousarray(A), R, 5.0); return z / (np.abs(z).max() + 1e-9)
