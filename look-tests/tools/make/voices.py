#!/usr/bin/env python3
"""Records every spoken line of the story with Supertonic 3 (model: OpenRAIL-M), through sherpa-onnx, on this machine.
   python3 voices.py MODEL_FOLDER [only this name]      MODEL_FOLDER: sherpa-onnx-supertonic-3-tts-int8-2026-05-11 from the sherpa-onnx releases (tts-models)
Lines are read out of the chapters, so there is no second list. Only new or changed lines are recorded. Result: limoges/data/voice-<chapter>.json (mp3 as text, by id) and voice-index.json
Then listen, or at least let a recogniser listen: python3 hear.py WHISPER_FOLDER"""
import base64, re, sys, os, json, subprocess, hashlib, numpy as np, dragon
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); G = os.path.join(HERE, '..', '..', 'limoges'); DATA = os.path.join(G, 'data'); OUT = os.path.join(os.environ.get('TMPDIR', '/tmp'), 'starfall-voices'); M = sys.argv[1]; ONLY = sys.argv[2] if len(sys.argv) > 2 else None
TMP = os.environ.get('TMPDIR', '/tmp')
# The model has ten voices: 0 to 4 are women, 5 to 9 are men. A mix of two is a new person.
# The author chose the voices of the hero (8) and ARIA (4) by ear on 29 December 2026: do not change them, and do not give them to anybody else.
# voice (or a mix), speed, pitch in semitones (small steps only, big ones sound false), language, sound: '' | iron | door
CAST = {
 'ARIA': ('4', 1.02, 0, 'en', ''), 'You': ('8', 1.05, 0, 'en', ''), 'Kaz': ('7', 1.04, .4, 'en', ''), 'Guide': ('3', 1.0, 0, 'en', ''), 'Door': ('3*0.5+0*0.5', .88, -.8, 'en', 'door'),
 'Mei': ('1*0.6+0*0.4', 1.04, 0, 'en', ''), 'Guard': ('9', .86, -2, 'en', 'iron'), 'Captain': ('9', .86, -1.5, 'en', 'iron'), 'Iron Guest': ('9*0.6+6*0.4', .82, -2, 'en', 'iron'),
 'Driver': ('9*0.5+7*0.5', 1.02, -.6, 'en', 'helmet'), 'Leader': ('6*0.7+9*0.3', .92, -.6, 'en', 'helmet'),
 'Potter': ('6*0.6+8*0.4', .95, -.5, 'en', ''), 'Painter': ('3*0.5+4*0.5', .94, -.5, 'en', ''), 'Old man': ('9*0.5+6*0.5', .88, 0, 'en', ''), 'Papi': ('6', .92, 0, 'en', ''),
 'Uncle': ('8*0.4+9*0.6', .90, .3, 'en', ''), 'Tomoe': ('9', .88, -.4, 'en', ''), 'Goro': ('9*0.7+7*0.3', .94, -1.8, 'en', ''), 'Aki': ('0', 1.05, 0, 'en', ''), 'Yuki': ('0*0.6+1*0.4', 1.08, .5, 'en', ''), 'Ren': ('7*0.5+5*0.5', 1.02, 0, 'en', ''),
 'Sarah': ('2', 1.04, 0, 'en', ''), 'Mr. Waters': ('5*0.6+6*0.4', .96, 0, 'en', ''), 'Boss': ('9*0.5+7*0.5', .90, -1.2, 'en', ''), 'Digger': ('5', 1.02, -.4, 'en', ''),
 'Émile': ('7*0.7+5*0.3', 1.08, .8, 'en', ''), 'Rosa': ('2*0.5+1*0.5', 1.10, -.4, 'en', ''), 'Walt': ('6*0.5+5*0.5', .98, -.8, 'en', ''), 'Man': ('7*0.6+5*0.4', 1.06, -.4, 'en', ''),
 'The Professor': ('5*0.6+6*0.4', .90, -.5, 'en', 'helmet'), 'Voss': ('5*0.6+6*0.4', .92, -1.9, 'en', ''), 'Inès': ('1*0.5+3*0.5', 1.16, 4.2, 'en', ''), 'Mum': ('2*0.6+1*0.4', 1.08, -.4, 'en', ''), 'Dad': ('7*0.5+6*0.5', .98, -1.5, 'en', ''),
 'ARIA (record)': ('4', 1.0, 0, 'en', 'helmet'), 'The man': ('7*0.6+9*0.4', .94, -1.4, 'en', 'helmet'),
 'Nna Ouardia': ('2*0.7+1*0.3', .86, -2.2, 'en', ''), 'Lila': ('3*0.75+1*0.25', 1.12, .8, 'en', ''), 'Dda Meziane': ('9*0.7+6*0.3', .86, -2.4, 'en', ''), 'Echo': ('8*0.35+7*0.40+9*0.25', .92, -1.0, 'en', ''), 'Arezki': ('5*0.5+6*0.5', 1.0, -.8, 'en', ''), 'Yanis': ('3*0.55+0*0.45', 1.12, 3.4, 'en', ''),
 'Awa': ('0*0.7+3*0.3', 1.10, .4, 'en', ''), 'Modou': ('1*0.6+3*0.4', 1.16, 3.0, 'en', ''), 'Ibou': ('5*0.7+7*0.3', 1.14, -.4, 'en', ''), 'Tonton': ('7*0.6+9*0.4', .94, -1.4, 'en', ''), 'Madame Sarr': ('0*0.5+2*0.5', .92, -1.6, 'en', ''),
 'Assane': ('1*0.5+0*0.5', 1.10, 1.4, 'en', ''), 'Pape': ('7*0.5+9*0.5', 1.0, -1.6, 'en', ''),
 'Coconut': ('5*0.6+9*0.4', 1.04, -1.0, 'en', 'helmet'), 'Mango': ('7*0.6+5*0.4', 1.14, .8, 'en', 'helmet'), 'Papaya': ('6*0.6+7*0.4', 1.02, -.2, 'en', 'helmet'),  # Voss's men on the beach of La Réunion; their boss is the Leader from Tokyo
 'Lychee': ('7*0.5+6*0.5', 1.10, .6, 'en', 'helmet'), 'Pineapple': ('9*0.6+5*0.4', .96, -1.6, 'en', 'helmet'), 'Guava': ('5*0.7+7*0.3', 1.06, .2, 'en', 'helmet'), 'Tamarind': ('6*0.5+9*0.5', .98, -1.2, 'en', 'helmet'),  # more of Voss's people: at the lava of La Réunion, and on the path in Mafate
 'Melon': ('6*0.6+5*0.4', 1.08, .4, 'en', 'helmet'), 'Cashew': ('9*0.5+7*0.5', 1.0, -.8, 'en', 'helmet'), 'Fig': ('5*0.5+9*0.5', 1.08, .3, 'en', 'helmet'), 'Olive': ('7*0.7+6*0.3', .96, -1.4, 'en', 'helmet'), 'Samia': ('1*0.7+2*0.3', 1.0, -.6, 'en', ''),  # Voss's people on the beach of Ngor and in the village in Kabylia (nobody fights them), and Samia, who picks the olives there
 'Elie': ('6*0.7+9*0.3', .90, -1.0, 'fr', ''), 'Lina': ('2*0.6+0*0.4', 1.12, .3, 'fr', ''),
 'Noon': ('3*0.6+5*0.4', .98, .6, 'en', ''), 'Oda': ('2*0.6+0*0.4', .84, -2.0, 'en', ''), 'Half': ('1*0.6+3*0.4', 1.05, 3.0, 'en', ''), 'Dawn': ('2*0.5+1*0.5', 1.0, 1.4, 'en', ''), 'Quarter': ('6*0.6+5*0.4', 1.08, 1.0, 'en', ''), 'Dusk': ('7*0.5+3*0.5', .94, -1.0, 'en', ''), 'Midnight': ('9*0.5+6*0.5', .86, -3.8, 'en', ''), 'Twelve': ('0*0.5+3*0.5', .92, 1.2, 'en', ''),
 'Manny': ('5*0.6+7*0.4', 1.12, -.4, 'en', ''), 'Mori': ('3*0.5+2*0.5', .94, -.6, 'en', ''), 'Ndiaye': ('9*0.4+6*0.6', .92, -1.0, 'en', ''), 'Sal': ('9*0.6+5*0.4', 1.08, -1.0, 'en', ''), 'Hiro': ('6*0.4+7*0.6', .94, -1.4, 'en', ''), 'Khady': ('0*0.4+2*0.6', 1.10, -.6, 'en', ''), 'Ginette': ('1*0.4+2*0.6', 1.0, -1.6, 'en', ''),
 'Sonia': ('2*0.8+0*0.2', .90, -1.4, 'en', ''), 'Nour': ('3*0.4+1*0.6', 1.08, -.2, 'en', ''), 'Didier': ('9*0.7+5*0.3', 1.02, -.6, 'en', ''), 'Neighbour': ('1*0.7+2*0.3', 1.04, -.4, 'en', ''),  # the north
 'Kenza': ('2*0.4+0*0.6', 1.12, .6, 'en', ''), 'Momo': ('1*0.4+0*0.6', 1.16, 2.6, 'en', ''), 'Titouan': ('3*0.7+0*0.3', 1.14, 3.0, 'en', ''), 'Sofiane': ('7*0.8+6*0.2', 1.06, -.2, 'en', ''), 'Raymond': ('6*0.55+5*0.45', .98, -1.6, 'en', ''), 'Dacoury': ('7*0.45+6*0.55', .96, -1.2, 'en', ''), 'Bonato': ('5*0.75+7*0.25', 1.04, .2, 'en', ''),  # the kids of Beaubreuil, the two teachers, and the caretaker of the hall
 'ARIA (pocket)': ('4', 1.0, 0, 'en', 'helmet'), 'Mr. Kubo': ('9*0.4+6*0.6', .88, -2.2, 'en', ''), 'Man in the coat': ('7*0.6+9*0.4', 1.06, -.4, 'en', ''), 'Man in the jacket': ('5*0.6+6*0.4', 1.04, -.2, 'en', ''), 'Man in the suit': ('6*0.6+7*0.4', 1.08, .2, 'en', ''), 'Man from number nine': ('5*0.7+9*0.3', .98, -1.0, 'en', ''),  # jiu-jitsu in the darkness (jiu.js). ARIA speaks out of a pocket
 'Officer': ('5*0.4+9*0.6', .92, -1.2, 'en', ''), 'Cabbie': ('5*0.5+7*0.5', 1.14, -.8, 'en', ''),
 'Shiyo': ('9*0.7+7*0.3', 1.08, -.5, 'en', 'dragon'), 'Shiyo (big)': ('9*0.7+7*0.3', .98, -4.0, 'en', 'dragon'),  # a gruff little dragon, and the same one very big (dragon.py). The author on 30 December 2026: never again the voice of a small child
 'Sir Tock': ('6*0.5+9*0.5', .96, -.6, 'en', 'iron'), 'Ladybird': ('2*0.5+0*0.5', 1.16, 1.4, 'en', ''),
 'Bagel': ('6*0.6+9*0.4', .98, -1.4, 'en', 'helmet'), 'Pretzel': ('7*0.5+6*0.5', 1.12, .9, 'en', 'helmet'),  # Voss's men in New York, 1989 (agents-ny.js)
 'Waffle': ('9*0.5+6*0.5', 1.08, .4, 'en', 'helmet'), 'Endive': ('5*0.5+7*0.5', .96, -1.0, 'en', 'helmet'), 'Teatime': ('7*0.7+5*0.3', 1.10, 1.2, 'en', 'helmet'), 'Lunch': ('6*0.5+5*0.5', .94, -1.8, 'en', 'helmet'),  # Voss's people at the street fair of Roubaix (lille-story.js) and in the city of the robots (wish-story.js)
 'You (girl)': ('1', 1.08, 2.6, 'en', ''), 'Tata': ('3*0.7+2*0.3', .90, -1.8, 'en', ''), 'The woman': ('3*0.7+2*0.3', .90, -1.8, 'en', 'helmet'),  # the hero as a girl, and the hero grown up as a woman (hero.js). Voices of their own: never 8, never 4, nobody else's
 'F': ('0', 1.08, 0, 'fr', ''), 'M': ('7*0.5+9*0.5', 1.06, 0, 'fr', ''), 'CF': ('0*0.5+2*0.5', 1.06, 0, 'en', ''), 'CM': ('6*0.5+7*0.5', 1.06, -.5, 'en', '') }
# how it is said, where the words alone are not enough: speed, and a sound before it
HOW = {'HIT the road, Jack! And don’t you come back no ...': (.96, ''), '... Papi?': (.84, ''), 'Papi. No. No, no. It’s me!': (1.0, ''), 'I didn’t look. I didn’t even look.': (.88, ''), 'I hurt people.': (.86, ''), 'So I called you. I said that I was in danger.': (.90, ''), 'You came at once. You always come. And at twelve minutes past four it was over.': (.90, ''), 'Nobody had attacked me. Nobody made me do it. It was only too quiet.': (.88, ''), 'Papi. I didn’t look. I should have looked. I’m so sorry.': (.90, ''), 'It was too quiet.': (.86, ''), 'And it was easy. I liked it that it was easy.': (.88, ''), 'I can’t ... I can’t win.': (.88, ''), 'Excuse me. Do you read Japanese?': (.90, ''), 'No. It’s not.': (.80, ''), 'No. Good. I’m glad.': (.86, ''), 'Two hundred clocks?': (.88, ''), 'He’s cold.': (.86, ''), 'Kaz. I’m so sorry.': (.88, ''), 'Grandfather?': (.95, ''), 'Why can’t I hear the clocks?': (.92, ''), '... I’m so sorry.': (.88, '<breath> '), 'You don’t sound glad.': (.95, ''), 'ARIA. It wasn’t him.': (.92, ''), 'Two cups. Both are empty. And both are still a little warm.': (.98, '')}
NAMES = {'Limoges': 'Leemozh', 'Beaubreuil': 'Bobroy', 'Beaublanc': 'Boblon', 'Roubaix': 'Roobay', 'Lille': 'Leel', 'Maroilles': 'Marwal', 'wassingue': 'wassang', 'Gérard Philipe': 'Zherar Fileep', 'Dacoury': 'Dakoory', 'Raymond': 'Raymon', 'Limougeaud': 'Leemoozho', 'clafoutis': 'clafootee', 'Yann': 'Yan'}  # French names: written so that an English voice says them the French way (measured against the same voice speaking French; the author asked for it)
NAMES = {'Limougeaude': 'Leemoozhod', **NAMES}  # the longer word first, or the shorter one is found inside it
# a word in capital letters is loud on the screen. The voice would spell it letter by letter ("G, I, V, E"), so it gets the word in small letters. Only ARIA is a name
def calm(t):
    def f(m):
        w = m[0]
        if w == 'ARIA': return w
        q = re.sub(r'(.)\1{2,}', r'\1\1', w.lower()); q = re.sub(r"^i(?=[’'])", 'I', q); before = t[:m.start()].rstrip(' “"')
        return q[0].upper() + q[1:] if q in ('limoges', 'shiyo', 'shiyoo', 'walt') or not before or before[-1] in '.!?' else q
    return re.sub(r"(?<![\w’'])[A-ZÀ-Þ][A-ZÀ-Þ’']*[A-ZÀ-Þ](?!\w)", f, t)
names = lambda t: re.sub('|'.join(NAMES), lambda m: NAMES[m[0]], calm(t))
SAID = {'Please don’t say it so close to the d...': 'Please don’t say it so close to the door', 'That’s the problem. It’s right behi...': 'That’s the problem. It’s right behind', 'It has seen you! It’s going to ju...': 'It has seen you! It’s going to jump', 'Oh no. Not agai...': 'Oh no. Not again'}  # what is spoken, where it is not what is written
# Réunion Creole: what Elie and Lina say. The subtitle stays in English. Written so that a French voice reads it well; not an official spelling. To be checked by somebody from the island
KREOL = {
 # the faham (31 December). Written by hand, to be checked by somebody from the island
 'Now the glass. It’s good. But with faham it’s better. Way better.': 'Astèr, lo vèr. Li lé bon. Mé avèk faame, li lé pli bon. Bokou pli bon.',
 'Faham. A small orchid from Mafate. It smells of vanilla and almonds.': 'Faame. In ti lorkidé Mafate. I san la vani, épi zamande.',
 'Gramoun! He’s thirsty now!': 'Gramoune ! Li na soif astèr !',
 'I told you. Without faham it’s only juice.': 'Moin la di aou. San faame, sa in ji, sé tou.',
 'There’s no road to Mafate. You walk, or you fly.': 'Pou alé Mafate, na poin shemin loto. Ou mars, oubien ou vol.',
 'Three leaves. Only three. It’s rare. People have taken too much.': 'Troi fèy. Troi, sé tou. Li lé rar. Domoun la tro pran.',
 'And take along what’s in your pocket. It wants to go home.': 'É amène sak lé dann out posh. Li ve rant son kaz.',
 'No. The other thing.': 'Non. Lot zafèr.',
 'You smell of the forest. Good.': 'Ou i san la foré. Lé bon.',
 'Three leaves. Not four. That’s rarer than faham.': 'Troi fèy. Pa kat. Sa lé pli rar ke faame.',
 'My grandmother put it into everything. Even into the medicine.': 'Mon granmèr té i mèt sa dann tout. Mèm dann tizane.',
 'And the other thing?': 'É lot zafèr ?',
 'Good. Then one day somebody will knock at my door.': 'Lé bon. Alor in zour, inn va tape mon port.',
 'Now drink, boy. Slowly.': 'Astèr boir, ti garson. Dousman.',
 'Oté! Nobody comes that way! Are you crazy?': 'Oté ! Pèrsone i vien pa par laba ! Ou lé fou, ou koué ?',
 'The whole village has left. Except one old man, and he’s my grandfather, so I can’t leave either.': 'Tout vilaz la fini parti. Sof in vié gramoune, é sa mon granpèr, alor moin non plis mi pé pa parti.',
 'Gramoun Elie! Somebody came over the lava!': 'Gramoune Élie ! Na in moune la travèrs la lave !',
 'Then he’s thirsty.': 'Alor li na soif.',
 'Show me your hands, boy.': 'Fé oir out min, ti garson.',
 'Hm. No scars. Then it’s too early.': 'Hmm. Na poin sikatris. Alor lé tro bonèr.',
 'Many years ago a man sat on that chair. He had your laugh.': 'Lontan, in boug la assiz dessi shèz la. Li navé out rir.',
 'He said that, too.': 'Li osi, li la di sa.',
 'He left me a glass. A boy will come over the lava, he said. He’ll be thirsty. Keep it for him.': 'Li la less amoin in vèr. In ti garson va vnir par dessi la lave, li la di. Li va ansoif. Gard ali pou li.',
 'Gramoun, the lava’s coming to the garden. We have to go!': 'Gramoune, la lave i ariv dann zardin. I fo nou sava !',
 'In 1977 it stopped at the door of the church. It knows us.': 'An soissante-dissète, li la arété dovan la porte légliz. Li koné anou.',
 'And a glass without bissap is only a glass. Five red flowers, boy. From my garden.': 'É in vèr san bissape, sa in vèr, sé tou. Sink flèr rouz, ti garson. Dann mon zardin.',
 'Good. They’re sour. If you make a face, it’s the right one.': 'Lé bon. Lé aigre. Si ou fé la grimasse, sé lo bon.',
 'Still a hibiscus.': 'Sa ankor in ibiskusse.',
 'That’s only pretty. You can put it behind your ear.': 'Sa lé zoli sèlman. Ou pé mèt ali dérièr out zorèy.',
 'This came with the post. From Tokyo. From my friend who mends clocks.': 'Sa la ariv par la poste. Tokyo. Mon kamarade, lo boug i répar zorloz.',
 'He mended the clock of our church, after the lava. He wrote: give it to the boy. Gently.': 'Li la réparé zorloz nout légliz, apré la lave. Li la ékri : done sa lo ti garson. Dousman.',
 'Gramoun! It’s at the gate!': 'Gramoune ! Li lé dovan baro !',
 'Drink, boy. Slowly. One doesn’t run in front of a mountain.': 'Boir, ti garson. Dousman. I kour pa dovan in montagne.',
 'It stopped. At the gate. It just ... stopped!': 'Li la arété. Dovan baro. Li la ... arété minm !',
 'You see? It’s only shy.': 'Ou oi ? Li lé rienk timide.',
 'Like the place where it comes from. Close your eyes.': 'Parèy landroi ousa i sort. Ferm out zié.',
 # what Elie and Lina say to a girl (hero-words.js). "Li" is he and she. Written by hand, to be checked by somebody from the island
 'Gramoun! She’s thirsty now!': 'Gramoune ! Li na soif astèr !', 'Now drink, girl. Slowly.': 'Astèr boir, ti fi. Dousman.', 'Then she’s thirsty.': 'Alor li na soif.', 'Show me your hands, girl.': 'Fé oir out min, ti fi.',
 'Many years ago a woman sat on that chair. She had your laugh.': 'Lontan, in fam la assiz dessi shèz la. Li navé out rir.', 'She said that, too.': 'Li osi, li la di sa.',
 'She left me a glass. A girl will come over the lava, she said. She’ll be thirsty. Keep it for her.': 'Li la less amoin in vèr. In ti fi va vnir par dessi la lave, li la di. Li va ansoif. Gard ali pou li.',
 'And a glass without bissap is only a glass. Five red flowers, girl. From my garden.': 'É in vèr san bissape, sa in vèr, sé tou. Sink flèr rouz, ti fi. Dann mon zardin.',
 'He mended the clock of our church, after the lava. He wrote: give it to the girl. Gently.': 'Li la réparé zorloz nout légliz, apré la lave. Li la ékri : done sa lo ti fi. Dousman.',
 'Drink, girl. Slowly. One doesn’t run in front of a mountain.': 'Boir, ti fi. Dousman. I kour pa dovan in montagne.',
}
def key(who, s):  # the same small sum as in story.js
    h = 2166136261
    for c in who + '|' + s: h = ((h ^ ord(c)) * 16777619) & 0xffffffff
    return format(h, '08x')
MORE = ('tunnels.js', 'jiu.js')
MORE += ('opening.js',)   # the walk with Papi, before the museum
# The hero as a girl (limoges/hero.js, limoges/hero-words.js). Every line of the hero is recorded once more in her voice, every line of Tonton in Tata's,
# and what others say about her ("my girl", "she") in the voice of the one who says it. Nothing old is recorded again or replaced.
# Her recordings are packs of their own, voice-<chapter>-her.json: the game loads them only for a girl. The race in Tokyo is a page of its own and has none.
HER_WHO = {'You': 'You (girl)', 'Tonton': 'Tata', 'The man': 'The woman'}
HERS = {a.replace("\\'", "'"): b.replace("\\'", "'") for w, a, b in re.findall(r"^ \['((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)'\],?$", open(os.path.join(G, 'hero-words.js'), encoding='utf8').read(), re.M)}
def her(L): return list(dict.fromkeys((HER_WHO.get(w, w), HERS.get(t, t)) for w, t in L if w in HER_WHO or t in HERS))
def lines():
    global BY; BY = {}
    L, S = [], r"'((?:[^'\\]|\\.)*)'"; un = lambda t: t.replace("\\'", "'")
    for f in ('museum.js', 'china.js', 'nagasaki.js', 'school.js', 'garage.js', 'clocks.js', '../tokyo/main.js', 'tower.js', 'roof.js', 'ship.js', 'creek.js', 'press.js', 'ride.js', 'rapids.js', 'newyork.js', 'agents-ny.js', 'toys.js', 'bedtime.js', 'tour.js', 'stage.js', 'skyride.js', 'reunion.js', 'mafate.js', 'cour.js', 'pocket-dragon.js', 'searchers.js', 'dakar.js', 'wave.js', 'laamb.js', 'terrace.js', 'village-story.js', 'mountain-story.js', 'lille-story.js', 'liftoff.js', 'orbit.js', 'wish-story.js', 'darkkit.js', 'dark.js', 'darkyork.js', 'darkhome.js', 'cell.js', 'glacius.js', 'last-story.js', 'cellar-story.js', 'after-story.js', 'london.js', 'home.js', 'shop.js', 'shop-help.js', 'pieces.js', 'food.js', 'pocket-money.js', 'main.js') + MORE:
        s = open(os.path.join(G, f), encoding='utf8').read(); n0 = len(L)
        for who, t in re.findall(r"\['(" + '|'.join(re.escape(k) for k in CAST if len(k) > 2) + r")', " + S, s): re.search(r'\w', un(t)) and L.append((who, un(t)))
        for m in re.finditer(r"\['(" + '|'.join(re.escape(k) for k in CAST if len(k) > 2) + r")', [^'\[\]]+\? " + S + r" : (?:[^'\[\]]+\? " + S + r" : )?" + S + r"\]?", s): L += [(m[1], un(t)) for t in m.groups()[1:] if t and re.search(r'\w', un(t))]  # one of two or three, as it happened
        L += [(w, un(t)) for w, t in re.findall(r"(?:say\(|, )'(You|ARIA|Kaz)', " + S, s)] + [('ARIA', un(x)) for m in re.findall(r"'ARIA', touch \? " + S + ' : ' + S, s) for x in m] if 'tokyo' in f else []
        for who, t in re.findall(r"'(Potter|Painter|Old man|Papi|You): ((?:[^'\\]|\\.)*)'", s): L.append((who, un(t)))
        for m in re.finditer(r"\[" + S + r", \[[^\]]*\], \d, " + S + r", (?:" + S + r"|null)\]", s):
            L += [('Door', un(m[1])), ('Door', un(m[2]))]; m[3] and L.append(('ARIA', un(m[3])))
        for m in re.finditer(r"back\(\[(.*?)\]\[Math", s): L += [('Mei', un(t)) for t in re.findall(S, m[1])]
        for t in re.findall(r"back\(" + S + r"\)", s): L.append(('Mei', un(t)))
        for m in re.finditer(r"of \[((?:'[^']*'(?:, )?)+)\]\.entries\(\)\)", s): L += [('You', un(t)) for t in re.findall(S, m[1])]  # a row of lines, said one after the other
        m = re.search(r"(?:const SAY = |say: )\{ run: \[(.*?)\], bump: \[(.*?)\] \}", s)
        if m: L += [(w, un(t)) for g in (1, 2) for t in re.findall(S, m[g]) for w in (('F', 'M') if f == 'main.js' else ('CF', 'CM'))]
        big = s.find('snd.deep = 1') if f == 'stage.js' else 0 if f in ('newyork.js', 'skyride.js') else -1  # from here on he is very big: a second recording
        if big >= 0: L += [('Shiyo (big)', t) for w, t in L[n0:] if w == 'Shiyo' and "'Shiyo', '" + t in s[big:s.find("next('newyork')", big) if f == 'stage.js' else None]]
        if f == 'main.js': L += [(w, 'Pardon. Tu as raison.') for w in 'FM'] + [(w, 'Sorry. You’re right.') for w in ('CF', 'CM')]
        BY['race' if 'tokyo' in f else f[:-3]] = [key(*x) for x in dict.fromkeys(L[n0:])]
        if 'tokyo' not in f and her(L[n0:]): H = her(L[n0:]); BY[f[:-3] + '-her'] = [key(*x) for x in H]; L += H
        if 'tokyo' in f and her(L[n0:]): H = her(L[n0:]); BY['race-her'] = [key(*x) for x in H]; L += H
    return list(dict.fromkeys(L))
def main():
    import sherpa_onnx, soundfile as sf
    os.makedirs(OUT, exist_ok=True); ix = os.path.join(DATA, 'voice-index.json'); old = json.load(open(ix)) if os.path.exists(ix) else {}; want = lines(); made = old.get('made', {});
    for c in old.get('by', {}):  # what was recorded before comes back out of the chapters
        p = os.path.join(DATA, f'voice-{c}.json')
        for k, b in (json.load(open(p)) if os.path.exists(p) else {}).items(): os.path.exists(f'{OUT}/{k}.mp3') or open(f'{OUT}/{k}.mp3', 'wb').write(base64.b64decode(b))
    dur = old.get('dur', {}); mixes = {}
    b = open(os.path.join(M, 'voice.bin'), 'rb').read(); h = np.frombuffer(b[:48], np.int64).copy(); n, k1 = int(h[0]), int(h[1] * h[2]); V = np.frombuffer(b[48:], np.float32); A, B = V[:n * k1].reshape(n, -1), V[n * k1:].reshape(n, -1); A2, B2 = list(A), list(B)
    for v, *_ in CAST.values():
        if v in mixes: continue
        if '*' not in v: mixes[v] = int(v); continue
        P = [p.split('*') for p in v.split('+')]; mixes[v] = len(A2); A2.append(sum(float(w) * A[int(i)] for i, w in P)); B2.append(sum(float(w) * B[int(i)] for i, w in P))
    h[0] = h[3] = len(A2); vb = os.path.join(M, 'voice-mix.bin'); open(vb, 'wb').write(h.tobytes() + np.array(A2, np.float32).tobytes() + np.array(B2, np.float32).tobytes()); f = lambda x: os.path.join(M, x)
    eng = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(supertonic=sherpa_onnx.OfflineTtsSupertonicModelConfig(duration_predictor=f('duration_predictor.int8.onnx'), text_encoder=f('text_encoder.int8.onnx'), vector_estimator=f('vector_estimator.int8.onnx'), vocoder=f('vocoder.int8.onnx'), tts_json=f('tts.json'), unicode_indexer=f('unicode_indexer.bin'), voice_style=vb), num_threads=4))); R = eng.sample_rate
    def tts(text, sid, speed, lang):
        g = sherpa_onnx.GenerationConfig(); g.sid = sid; g.speed = speed; g.num_steps = 16; g.extra = {'lang': lang}; return np.array(eng.generate(text, g).samples, np.float32)
    jobs = []
    for who, t in want:
        c = CAST[who]; k = key(who, t); sig = hashlib.md5(json.dumps([c, (KREOL.get(t) if c[3] == 'fr' and t in KREOL else SAID.get(t, names(t) if c[3] == 'en' else calm(t))), HOW.get(t), 5] + ([dragon.VERSION] if c[4] == 'dragon' else [])).encode()).hexdigest()[:8]
        if ONLY and who != ONLY or made.get(k) == sig and os.path.exists(f'{OUT}/{k}.mp3'): continue
        v, speed, pitch, lang, fx = c; f = 2 ** (pitch / 12); parts = []; w = f'{TMP}/vo-{k}-{sig}.wav'
        if os.path.exists(w): jobs.append((k, w, f, fx, sig, who, t)); continue
        slow, first = HOW.get(t, (1, ''))
        for i, p in enumerate(re.split(r'\s*\.\.\.\s*', (KREOL.get(t) if c[3] == 'fr' and t in KREOL else SAID.get(t, names(t) if c[3] == 'en' else calm(t))).replace('’', "'"))):
            if i: parts.append(np.zeros(int(R * (.42 if parts else .15)), np.float32))
            if re.search(r'\w', p): x = tts(first + p.strip(), mixes[v], speed * slow / f, lang); first = ''; loud = np.where(np.abs(x) > .012)[0]; parts.append(x[max(0, loud[0] - 900):loud[-1] + 3600])
        x = np.concatenate(parts); 
        if t in SAID:  # the last word is cut off in the middle, as if somebody had closed a door on it: one hears "doo", never the letter
            e = np.convolve(np.abs(x), np.ones(700) / 700, 'same'); a, b = len(x) - int(R * .75), len(x) - int(R * .28); q = a + int(e[a:b].argmin()); x = x[:q + int(R * .185)]; x[-260:] *= np.linspace(1, 0, 260)
        sf.write(w, x, R); jobs.append((k, w, f, fx, sig, who, t))
    def enc(j):
        k, w, f, fx, sig, who, t = j; af = [f'asetrate={int(44100 * f)}', 'aresample=44100', 'highpass=f=70']
        if fx == 'dragon':
            x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', w, '-af', ','.join(af), '-ar', '44100', '-ac', '1', '-f', 'f32le', '-']), np.float32); sf.write(w, dragon.voice(x, 'big' in who), 44100); af = ['anull']
        if fx == 'iron': af += ['flanger=delay=3:depth=1:regen=30:speed=.18', 'aecho=.9:.8:19|31:.28|.18', 'highpass=f=120', 'lowpass=f=5200']
        if fx == 'helmet': af += ['highpass=f=170', 'lowpass=f=3400', 'aecho=.9:.7:9|14:.26|.16']
        if fx == 'door': af += ['aecho=.8:.75:90|170|290:.34|.22|.13', 'lowpass=f=6500']
        af += ['loudnorm=I=-17:TP=-1.5:LRA=7', 'aresample=44100']; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', ','.join(af), '-ac', '1', '-b:a', '72k', f'{OUT}/{k}.mp3'], check=True); d = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{OUT}/{k}.mp3'])); os.remove(w); return k, round(d, 2), sig
    with ThreadPoolExecutor(4) as ex:
        for k, d, sig in ex.map(enc, jobs): dur[k] = d; made[k] = sig
    ks = {key(w, t) for w, t in want}
    for f in os.listdir(OUT):
        if f.endswith('.mp3') and f[:-4] not in ks: os.remove(f'{OUT}/{f}')
    for c, L in BY.items(): json.dump({k: base64.b64encode(open(f'{OUT}/{k}.mp3', 'rb').read()).decode() for k in L}, open(os.path.join(DATA, f'voice-{c}.json'), 'w'), separators=(',', ':'))
    json.dump({'by': BY, 'dur': {k: dur[k] for k in dur if k in ks}, 'made': {k: made[k] for k in made if k in ks}}, open(ix, 'w'), separators=(',', ':')); print(len(want), 'lines,', len(jobs), 'recorded now,', round(sum(dur[k] for k in ks if k in dur)), 'seconds,', sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) // 1024, 'KB')
if __name__ == '__main__': main()
