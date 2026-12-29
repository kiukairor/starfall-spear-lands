#!/usr/bin/env python3
"""Records every spoken line of the story with Kokoro-82M (Apache 2.0), through sherpa-onnx, on this machine.
   python3 voices.py MODEL_FOLDER [only this name]      MODEL_FOLDER: kokoro-multi-lang-v1_0 from the sherpa-onnx releases
Lines are read out of the chapters, so there is no second list. Only new or changed lines are recorded. Result: limoges/data/voice-<chapter>.json (mp3 as text, by id) and voice-index.json"""
import base64, re, sys, os, json, subprocess, hashlib, numpy as np
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(HERE, '..', '..', 'limoges'); DATA = os.path.join(G, 'data'); OUT = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'starfall-voices'); M = sys.argv[1]; ONLY = sys.argv[2] if len(sys.argv) > 2 else None
TMP = os.environ.get('TMPDIR', '/tmp'); NAMES = 'af_alloy af_aoede af_bella af_heart af_jessica af_kore af_nicole af_nova af_river af_sarah af_sky am_adam am_echo am_eric am_fenrir am_liam am_michael am_onyx am_puck am_santa bf_alice bf_emma bf_isabella bf_lily bm_daniel bm_fable bm_george bm_lewis ef_dora em_alex ff_siwis'.split()
# voice (or a mix), speed, pitch in semitones, reading (us, gb, fr), sound: '' | iron | door
CAST = {
 'ARIA': ('af_heart', .95, 0, 'us', ''), 'You': ('bm_fable*0.45+am_puck*0.55', 1.0, 1.4, 'gb', ''), 'Guide': ('bf_emma', .96, 0, 'gb', ''), 'Door': ('af_nicole', .92, -1, 'us', 'door'),
 'Mei': ('af_kore*0.55+bf_lily*0.45', .98, .8, 'gb', ''), 'Guard': ('am_onyx', .80, -3, 'us', 'iron'), 'Captain': ('am_onyx', .80, -2.5, 'us', 'iron'), 'Iron Guest': ('am_onyx*0.6+am_fenrir*0.4', .78, -3, 'us', 'iron'),
 'Potter': ('am_adam', .88, -1, 'us', ''), 'Painter': ('bf_alice', .90, -.5, 'gb', ''), 'Old man': ('am_santa', .86, -.5, 'us', ''), 'Papi': ('bm_george', .88, -.5, 'gb', ''),
 'Uncle': ('bm_george*0.45+am_santa*0.55', .84, -.6, 'gb', ''), 'Tomoe': ('bm_lewis*0.65+am_michael*0.35', .82, -1.2, 'gb', ''), 'Goro': ('am_echo*0.5+am_fenrir*0.5', .86, -3, 'us', ''), 'Aki': ('af_sarah', 1.0, 0, 'us', ''), 'Yuki': ('af_sarah', 1.02, .9, 'us', ''), 'Ren': ('am_liam', .98, .3, 'us', ''),
 'F': ('ff_siwis', 1.05, 0, 'fr', ''), 'M': ('ff_siwis*0.45+am_michael*0.55', 1.0, -1.5, 'fr', ''), 'CF': ('bf_alice', 1.05, 0, 'gb', ''), 'CM': ('am_adam', 1.02, -.5, 'us', '') }
SAID = {'Please do not say it so close to the d...': 'Please do not say it so close to the door'}  # what is spoken, where it is not what is written
# the French voice has no dictionary in this model. These are all its words, by hand: written, sound by sound
FR = {'Doucement !': 'dˈusmɑ̃ !', 'Hé ! Attention !': 'ˈe ! atɑ̃sjˈɔ̃ !', 'Oh là, ça court !': 'olˈa , sa kˈuʁ !', 'On ne court pas comme ça !': 'ɔ̃ nə kuʁ pˈa kɔm sˈa !', 'Pardon !': 'paʁdˈɔ̃ !', 'Ça va ?': 'sa vˈa ?', 'Hé, regarde devant toi !': 'ˈe , ʁəɡaʁd dəvɑ̃ twˈa !'}
def key(who, s):  # the same small sum as in story.js
    h = 2166136261
    for c in who + '|' + s: h = ((h ^ ord(c)) * 16777619) & 0xffffffff
    return format(h, '08x')
fxv = lambda c: c[4] != 'iron'  # iron voices were made again, clearer
def lines():
    global BY; BY = {}
    L, S = [], r"'((?:[^'\\]|\\.)*)'"; un = lambda t: t.replace("\\'", "'")
    for f in ('museum.js', 'china.js', 'nagasaki.js', 'school.js', 'home.js', 'main.js'):
        s = open(os.path.join(G, f), encoding='utf8').read(); n0 = len(L)
        for who, t in re.findall(r"\['(" + '|'.join(k for k in CAST if len(k) > 2) + r")', " + S, s): L.append((who, un(t)))
        for who, t in re.findall(r"'(Potter|Painter|Old man|Papi): ((?:[^'\\]|\\.)*)'", s): L.append((who, un(t)))
        for m in re.finditer(r"\[" + S + r", \[[^\]]*\], \d, " + S + r", (?:" + S + r"|null)\]", s):
            L += [('Door', un(m[1])), ('Door', un(m[2]))]; m[3] and L.append(('ARIA', un(m[3])))
        for m in re.finditer(r"back\(\[(.*?)\]\[Math", s): L += [('Mei', un(t)) for t in re.findall(S, m[1])]
        for t in re.findall(r"back\(" + S + r"\)", s): L.append(('Mei', un(t)))
        m = re.search(r"(?:const SAY = |say: )\{ run: \[(.*?)\], bump: \[(.*?)\] \}", s)
        if m: L += [(w, un(t)) for g in (1, 2) for t in re.findall(S, m[g]) for w in (('F', 'M') if f == 'main.js' else ('CF', 'CM'))]
        BY[f[:-3]] = [key(*x) for x in dict.fromkeys(L[n0:])]
    return list(dict.fromkeys(L))
def main():
    import sherpa_onnx, soundfile as sf
    os.makedirs(OUT, exist_ok=True); ix = os.path.join(DATA, 'voice-index.json'); old = json.load(open(ix)) if os.path.exists(ix) else {}; want = lines(); made = old.get('made', {});
    for c in old.get('by', {}):  # what was recorded before comes back out of the chapters
        p = os.path.join(DATA, f'voice-{c}.json')
        for k, b in (json.load(open(p)) if os.path.exists(p) else {}).items(): os.path.exists(f'{OUT}/{k}.mp3') or open(f'{OUT}/{k}.mp3', 'wb').write(base64.b64decode(b))
    dur = old.get('dur', {}); mixes = {}
    V = np.fromfile(os.path.join(M, 'voices.bin'), dtype=np.float32); V = V.reshape(-1, 510 * 256).copy(); slot = 31
    for v, *_ in CAST.values():
        if v in mixes: continue
        if '*' not in v: mixes[v] = NAMES.index(v); continue
        V[slot] = sum(float(p.split('*')[1]) * V[NAMES.index(p.split('*')[0])] for p in v.split('+')); mixes[v] = slot; slot += 1
    vb = os.path.join(M, 'voices-mix.bin'); V.tofile(vb); eng = {}; fr = {}
    for t, p in FR.items(): fr[t] = ' '.join(w if w in '!,?' else fr.setdefault('=' + w, 'q' + ''.join(chr(97 + int(c)) for c in str(len(fr)))) for w in p.split())
    with open(f'{M}/lexicon-fr-hand.txt', 'w', encoding='utf8') as f: f.writelines(v + ' ' + ' '.join(k[1:]) + '\n' for k, v in fr.items() if k[0] == '=')
    def tts(lang):
        if lang not in eng: eng[lang] = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(model=f'{M}/model.onnx', voices=vb, tokens=f'{M}/tokens.txt', data_dir=f'{M}/espeak-ng-data', dict_dir=f'{M}/dict', lexicon=f'{M}/lexicon-fr-hand.txt' if lang == 'fr' else f'{M}/lexicon-{lang}-en.txt'), num_threads=4, provider='cpu')))
        return eng[lang]
    jobs = []
    for who, t in want:
        c = CAST[who]; k = key(who, t); sig = hashlib.md5(json.dumps([c, SAID.get(t, t), 3 if fxv(c) else 4]).encode()).hexdigest()[:8]
        if ONLY and who != ONLY or made.get(k) == sig and os.path.exists(f'{OUT}/{k}.mp3'): continue
        v, speed, pitch, lang, fx = c; f = 2 ** (pitch / 12); parts = []; w = f'{TMP}/vo-{k}-{sig}.wav'
        if os.path.exists(w): jobs.append((k, w, f, fx, sig, who, t)); continue
        for i, p in enumerate(re.split(r'\s*\.\.\.\s*', fr[t] if lang == 'fr' else SAID.get(t, t))):
            if i: parts.append(np.zeros(int(24000 * (.42 if parts else .15)), np.float32))
            if re.search(r'\w', p): a = tts(lang).generate(p.strip(), sid=mixes[v], speed=speed / f); x = np.array(a.samples, np.float32); loud = np.where(np.abs(x) > .012)[0]; parts.append(x[max(0, loud[0] - 500):loud[-1] + 1900])
        x = np.concatenate(parts); 
        if t in SAID: x = x[:len(x) - int(24000 * .30)]; x[-300:] *= np.linspace(1, 0, 300)
        sf.write(w, x, 24000); jobs.append((k, w, f, fx, sig, who, t))
    def enc(j):
        k, w, f, fx, sig, who, t = j; af = [f'asetrate={int(24000 * f)}', 'aresample=24000', 'highpass=f=70']
        if fx == 'iron': af += ['flanger=delay=3:depth=1:regen=30:speed=.18', 'aecho=.9:.8:19|31:.28|.18', 'highpass=f=120', 'lowpass=f=4200']
        if fx == 'door': af += ['aecho=.8:.75:90|170|290:.34|.22|.13', 'lowpass=f=6500']
        af += ['loudnorm=I=-17:TP=-1.5:LRA=7', 'aresample=24000']; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', ','.join(af), '-ac', '1', '-b:a', '56k', f'{OUT}/{k}.mp3'], check=True); d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{OUT}/{k}.mp3'])); os.remove(w); return k, round(d, 2), sig
    with ThreadPoolExecutor(4) as ex:
        for k, d, sig in ex.map(enc, jobs): dur[k] = d; made[k] = sig
    ks = {key(w, t) for w, t in want}
    for f in os.listdir(OUT):
        if f.endswith('.mp3') and f[:-4] not in ks: os.remove(f'{OUT}/{f}')
    for c, L in BY.items(): json.dump({k: base64.b64encode(open(f'{OUT}/{k}.mp3', 'rb').read()).decode() for k in L}, open(os.path.join(DATA, f'voice-{c}.json'), 'w'), separators=(',', ':'))
    json.dump({'by': BY, 'dur': {k: dur[k] for k in dur if k in ks}, 'made': {k: made[k] for k in made if k in ks}}, open(ix, 'w'), separators=(',', ':')); print(len(want), 'lines,', len(jobs), 'recorded now,', round(sum(dur[k] for k in ks if k in dur)), 'seconds,', sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) // 1024, 'KB')
if __name__ == '__main__': main()
