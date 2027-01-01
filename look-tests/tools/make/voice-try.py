#!/usr/bin/env python3
"""Candidates for a new voice, to choose by ear: the same lines with several voices, joined into one file that a phone plays.
   python3 voice-try.py MODEL_FOLDER OUT.mp3 'line one|line two' 'voice,speed,pitch' 'voice,speed,pitch' ...
A voice is written as in voices.py ('1' or '3*0.6+2*0.4'). Before each candidate a man's voice says its number. It also prints how high each candidate speaks (Hz).
Nothing is written into the game."""
import sys, os, re, subprocess, numpy as np
sys.argv, ARGS = [sys.argv[0], sys.argv[1]], sys.argv[1:]
import voices
M, OUT, TEXT, CAND = ARGS[0], ARGS[1], ARGS[2].split('|'), [c.split(',') for c in ARGS[3:]]
TMP = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'voice-try'); os.makedirs(TMP, exist_ok=True)
NUM = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
def pitch(x, R):
    # the middle height of the voice: the strongest period between 70 and 500 Hz, in pieces of 40 ms that are loud enough
    F = []; n = int(R * .04)
    for a in range(0, len(x) - n, n // 2):
        w = x[a:a + n] - x[a:a + n].mean()
        if np.sqrt((w ** 2).mean()) < .03: continue
        c = np.correlate(w, w, 'full')[n - 1:]; lo, hi = int(R / 500), int(R / 70); k = lo + int(c[lo:hi].argmax())
        if c[k] > .45 * c[0]: F.append(R / k)
    return float(np.median(F)) if F else 0
def main():
    import sherpa_onnx, soundfile as sf
    b = open(os.path.join(M, 'voice.bin'), 'rb').read(); h = np.frombuffer(b[:48], np.int64).copy(); n, k1 = int(h[0]), int(h[1] * h[2]); V = np.frombuffer(b[48:], np.float32); A, B = V[:n * k1].reshape(n, -1), V[n * k1:].reshape(n, -1); A2, B2, sid = list(A), list(B), {}
    for v in ['6'] + [c[0] for c in CAND]:
        if v in sid: continue
        if '*' not in v: sid[v] = int(v); continue
        P = [p.split('*') for p in v.split('+')]; sid[v] = len(A2); A2.append(sum(float(w) * A[int(i)] for i, w in P)); B2.append(sum(float(w) * B[int(i)] for i, w in P))
    h[0] = h[3] = len(A2); vb = os.path.join(TMP, 'voice-try.bin'); open(vb, 'wb').write(h.tobytes() + np.array(A2, np.float32).tobytes() + np.array(B2, np.float32).tobytes()); f = lambda x: os.path.join(M, x)
    eng = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(supertonic=sherpa_onnx.OfflineTtsSupertonicModelConfig(duration_predictor=f('duration_predictor.int8.onnx'), text_encoder=f('text_encoder.int8.onnx'), vector_estimator=f('vector_estimator.int8.onnx'), vocoder=f('vocoder.int8.onnx'), tts_json=f('tts.json'), unicode_indexer=f('unicode_indexer.bin'), voice_style=vb), num_threads=4))); R = eng.sample_rate
    def tts(text, v, speed):
        g = sherpa_onnx.GenerationConfig(); g.sid = sid[v]; g.speed = speed; g.num_steps = 16; g.extra = {'lang': 'en'}; x = np.array(eng.generate(text, g).samples, np.float32); loud = np.where(np.abs(x) > .012)[0]; return x[max(0, loud[0] - 900):loud[-1] + 3600]
    def line(t, v, speed, semi, name):
        # the same way as voices.py: the text as it is spoken there, the pitch by playing faster, the same loudness
        f = 2 ** (semi / 12); slow = voices.HOW.get(t, (1, ''))[0]; parts = []
        for i, p in enumerate(re.split(r'\s*\.\.\.\s*', voices.names(t).replace('’', "'"))):
            if i: parts.append(np.zeros(int(R * .42), np.float32))
            if re.search(r'\w', p): parts.append(tts(p.strip(), v, speed * slow / f))
        w = f'{TMP}/{name}.wav'; o = f'{TMP}/{name}-o.wav'; sf.write(w, np.concatenate(parts), R)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', f'asetrate={int(44100 * f)},aresample=44100,highpass=f=70,loudnorm=I=-17:TP=-1.5:LRA=7,aresample=44100', '-ac', '1', o], check=True); return sf.read(o, dtype='float32')[0]
    gap = lambda s: np.zeros(int(44100 * s), np.float32); all_ = []
    for i, (v, speed, semi) in enumerate(CAND):
        all_ += [line(NUM[i] + '.', '6', .9, 0, f'n{i}'), gap(.7)]; hz = []
        for j, t in enumerate(TEXT): x = line(t, v, float(speed), float(semi), f'c{i}-{j}'); hz.append(pitch(x, 44100)); all_ += [x, gap(.55)]
        all_.append(gap(.8)); print(NUM[i], '=', v, 'speed', speed, 'pitch', semi, '| height in Hz, line by line:', [round(z) for z in hz], 'middle', round(float(np.median([z for z in hz if z]))))
    w = f'{TMP}/all.wav'; sf.write(w, np.concatenate(all_), 44100); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ac', '1', '-b:a', '96k', OUT], check=True); print(OUT, round(len(np.concatenate(all_)) / 44100), 'seconds')
if __name__ == '__main__': main()
