# Closes the hole at the back of the head of a body (data/<kind>.json): the edge of the hole gets a middle point and a ring of triangles. python3 tools/make/holes.py hot
import json, base64, sys, collections
import numpy as np
k = sys.argv[1]; dry = len(sys.argv) > 2; F = f'limoges/data/{k}.json'; d = json.load(open(F)); b = lambda s, t: np.frombuffer(base64.b64decode(d[s]), t).copy()
pos = b('pos', '<f4').reshape(-1, 3); nor = b('nor', 'i1').reshape(-1, 3); uv = b('uv', '<f4').reshape(-1, 2); si = b('si', 'u1').reshape(-1, 4); sw = b('sw', 'u1').reshape(-1, 4); mat = b('mat', 'u1'); idx = b('idx', '<u2').reshape(-1, 3)
key = {}; w = np.array([key.setdefault(tuple(np.round(p, 4)), i) for i, p in enumerate(pos)]); E = collections.Counter(); D = {}
for t in idx:
    for i in range(3): a, c = t[i], t[(i + 1) % 3]; e = (w[a], w[c]); E[tuple(sorted(e))] += 1; D[e] = (a, c)
nx = {e[0]: e for e in D if E[tuple(sorted(e))] == 1}; loops = []; seen = set()
for s in list(nx):
    if s in seen: continue
    L = []; v = s
    while v in nx and v not in seen: seen.add(v); L.append(nx[v]); v = nx[v][1]
    if len(L) > 2 and v == s: loops.append(L)
top = pos[:, 1].max(); P = lambda L: pos[[e[0] for e in L]]
for L in loops: p = P(L); print(len(L), 'middle', p.mean(0).round(3), 'size', (p.max(0) - p.min(0)).round(3))
take = [L for L in loops if P(L).mean(0)[1] > top - .30 and (P(L).max(0) - P(L).min(0)).max() < .06 and P(L).mean(0)[2] < 0]
print('holes to close:', len(take))
if dry or not take: sys.exit()
add = []
for L in take:
    v = [D[e][0] for e in L]; c = pos[v].mean(0); n = nor[v, :3].astype(float).mean(0); n /= np.linalg.norm(n); m = len(pos); near = v[int(np.argmin(uv[v][:, 1]))]
    pos = np.vstack([pos, (c + n * .002).astype('<f4')]); nor = np.vstack([nor, (n * 127).round().astype('i1')]); uv = np.vstack([uv, uv[near]]); si = np.vstack([si, si[v[0]]]); sw = np.vstack([sw, sw[v[0]]]); mat = np.append(mat, mat[v[0]])
    for e in L: a, q = D[e]; add.append([q, a, m])
idx = np.vstack([idx, np.array(add, '<u2')]); s = lambda a: base64.b64encode(a.tobytes()).decode()
d.update(count=len(pos), pos=s(pos.astype('<f4')), nor=s(nor), uv=s(uv.astype('<f4')), si=s(si), sw=s(sw), mat=s(mat), idx=s(idx.astype('<u2'))); json.dump(d, open(F, 'w'), separators=(',', ':'))
