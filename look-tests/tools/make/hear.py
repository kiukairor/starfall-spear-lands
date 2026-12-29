#!/usr/bin/env python3
"""A speech recogniser listens to every recorded line and says which ones it did not understand. It cannot say if a voice sounds good: a person has to.
   python3 hear.py WHISPER_FOLDER [part of]      WHISPER_FOLDER: sherpa-onnx-whisper-small from the sherpa-onnx releases (asr-models)"""
import sys, os, re, subprocess, difflib, numpy as np, sherpa_onnx
W, part, of = sys.argv[1] + '/', int(sys.argv[2]) if len(sys.argv) > 2 else 0, int(sys.argv[3]) if len(sys.argv) > 3 else 1; ONLY = sys.argv[4:]; sys.argv = ['voices.py', '']; import voices as m; r = {}
def rec(l):
    if l not in r: r[l] = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=W + 'small-encoder.int8.onnx', decoder=W + 'small-decoder.int8.onnx', tokens=W + 'small-tokens.txt', language=l, num_threads=1)
    return r[l]
n = lambda t: re.sub(r'[^\w ]', '', t.lower().replace('...', ' ').replace('’', '').replace("'", '')).split()
L = m.lines(); L = [x for x in L if not ONLY or any(m.key(*x) in m.BY.get(c, []) for c in ONLY)]  # 4th word and on: only these chapters
for i, (who, t) in enumerate(L):
    if i % of != part: continue
    a = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f'{m.OUT}/{m.key(who, t)}.mp3', '-ar', '16000', '-ac', '1', '-f', 'f32le', '-']), np.float32); q = rec('fr' if who in 'FM' else 'en'); s = q.create_stream(); s.accept_waveform(16000, np.concatenate([np.zeros(4800, np.float32), a, np.zeros(8000, np.float32)])); q.decode_stream(s); h = s.result.text.strip(); print(f'{difflib.SequenceMatcher(None, n(t), n(h)).ratio():.2f}|{who}|{t}|{h}', flush=True)
