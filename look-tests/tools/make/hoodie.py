#!/usr/bin/env python3
"""The girl wears THE hoodie of the hero: the same cloth, the same hood, cut for her own body.
   python3 hoodie.py DATA_FOLDER            writes DATA_FOLDER/girl_hoodie.json
The hoodie is the part of the boy's body that his mask calls "top" (hood, chest, sleeves). Every point of it hangs on bones; the girl has the same
bones with other lengths. So each point is carried over bone by bone: along a bone it is stretched to her length, across it to her width plus a
little room. Her own top is cut away under it, and her hair is tucked into the hood.
The file holds: the hoodie (pos, nor, uv into the boy's pictures, bones and weights in HER order, idx), `cut` (one byte for each of her points:
1 = under the hoodie, its triangles are not drawn) and `tuck` (numbers of her points with their new places, in two lists)."""
import sys, os, json, base64, numpy as np
from PIL import Image
D = sys.argv[1].rstrip('/') + '/'
def load(k):
    d = json.load(open(D + k + '.json')); b = base64.b64decode; n = d['count']; f = lambda s, t, w: np.frombuffer(b(d[s]), t).reshape(-1, w)[:n].copy()
    m = dict(n=n, pos=f('pos', np.float32, 3), nor=f('nor', np.int8, 3), uv=f('uv', np.float32, 2), si=f('si', np.uint8, 4), sw=f('sw', np.uint8, 4), mat=np.frombuffer(b(d['mat']), np.uint8)[:n].copy(), idx=np.frombuffer(b(d['idx']), np.uint16).reshape(-1, 3).copy(), bones=d['bones'])
    m['names'] = [x['n'] for x in d['bones']]; m['ix'] = {x: i for i, x in enumerate(m['names'])}; m['at'] = np.array([x['pos'] for x in d['bones']]); m['rot'] = np.array([quat(x['q']) for x in d['bones']]); return m
def quat(q):
    x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def zone(k, m):  # the blue of the mask at each point of the body part: above 190 = the top
    M = np.asarray(Image.open(D + k + '_body_m.jpg').convert('RGB')); h, w = M.shape[:2]; x = np.clip(m['uv'][:, 0] % 1 * w, 0, w - 1).astype(int); y = np.clip((1 - m['uv'][:, 1]) % 1 * h, 0, h - 1).astype(int); return (m['mat'] == 0) & (M[y, x, 2] > 190)
NEXT = {'Pelvis': 'Spine', 'Spine': 'Spine1', 'Spine1': 'Spine2', 'Spine2': 'Neck', 'Neck': 'Head', 'L_Clavicle': 'L_UpperArm', 'L_UpperArm': 'L_Forearm', 'L_Forearm': 'L_Hand', 'R_Clavicle': 'R_UpperArm', 'R_UpperArm': 'R_Forearm', 'R_Forearm': 'R_Hand'}
ROOM = {'Pelvis': .016, 'Spine': .016, 'Spine1': .014, 'Spine2': .012, 'UpperArm': .010, 'Forearm': .008}  # metres of air between her body and the cloth
def main():
    h, g = load('hero'), load('girl'); top = zone('hero', h) & (h['pos'][:, 1] > .5); own = zone('girl', g)
    # a triangle belongs to the hoodie when two of its corners do and the third is no skin (so seams stay closed, and no piece of a hand comes along)
    Mh = np.asarray(Image.open(D + 'hero_body_m.jpg').convert('RGB')); hh, ww = Mh.shape[:2]; red = Mh[np.clip((1 - h['uv'][:, 1]) % 1 * hh, 0, hh - 1).astype(int), np.clip(h['uv'][:, 0] % 1 * ww, 0, ww - 1).astype(int), 0] > 128
    T3 = h['idx']; ok = (top[T3].sum(1) >= 2) & (h['mat'][T3] == 0).all(1) & ~red[T3].any(1) & (h['pos'][T3][:, :, 1].min(1) > .5); tri = T3[ok]; used = np.unique(tri)
    lead = lambda m: m['si'][np.arange(m['n']), m['sw'].argmax(1)]
    def girth(m, sel, name):  # how far the points that hang mostly on this bone are from its line
        i = m['ix'][name]; a = m['at'][i]; u = m['at'][m['ix'][NEXT[name]]] - a; L = np.linalg.norm(u); u /= L; s = sel & (lead(m) == i); d = m['pos'][s] - a; t = d @ u; d = d[(t > .1 * L) & (t < .9 * L)]; return np.linalg.norm(d - np.outer(d @ u, u), axis=1).mean() if len(d) > 3 else 0
    sel = np.zeros(h['n'], bool); sel[used] = True; S = {}
    for name in h['names']:
        i, j = h['ix'][name], g['ix'][name]; S[name] = np.eye(3)
        if name not in NEXT: continue
        c = NEXT[name]; uh = h['rot'][i].T @ (h['at'][h['ix'][c]] - h['at'][i]); ug = g['rot'][j].T @ (g['at'][g['ix'][c]] - g['at'][j]); Lh, Lg = np.linalg.norm(uh), np.linalg.norm(ug); u = uh / Lh
        key = name[2:] if name[1] == '_' else name; a, b = girth(h, sel, name), girth(g, own, name); r = (b + ROOM[key]) / a if a and b and key in ROOM else None; S[name] = (r, Lg / Lh, u)
    Wd = {n: v[0] for n, v in S.items() if isinstance(v, tuple)}
    for n in Wd:  # bones without a measure take the width of a neighbour; left and right arms are the same
        if Wd[n] is None: Wd[n] = None if 'Clavicle' in n else (Wd['Spine2'] + 1) / 2
    for k in ('UpperArm', 'Forearm'): Wd['L_' + k] = Wd['R_' + k] = (Wd['L_' + k] + Wd['R_' + k]) / 2
    for s in 'LR': Wd[s + '_Clavicle'] = Wd[s + '_UpperArm']
    for n, r in Wd.items(): _, l, u = S[n]; S[n] = r * np.eye(3) + (l - r) * np.outer(u, u); print(n, 'across', round(float(r), 3), 'along', round(float(l), 3))
    for s in 'LR': S[s + '_Hand'] = np.eye(3) * Wd['L_Forearm']; S[s + '_Thigh'] = S['Pelvis']
    # the hood: as big as his, a little deeper behind, and moved so that its opening sits around HER eyes
    eh = h['at'][h['ix']['LEye']] - h['at'][h['ix']['Head']]; eg = g['at'][g['ix']['LEye']] - g['at'][g['ix']['Head']]; hs = np.array([.97, 1.0, 1.0]); shift = eg - eh * hs; shift[0] = 0
    P = np.zeros((len(used), 3)); N = np.zeros((len(used), 3)); SI = np.zeros((len(used), 4), np.uint8)
    for a, v in enumerate(used):
        for k in range(4):
            w = h['sw'][v, k] / 255; i = h['si'][v, k]; name = h['names'][i]; j = g['ix'][name]; SI[a, k] = j
            if not w: continue
            d = h['pos'][v] - h['at'][i]
            if name == 'Head':
                q = d * hs; q[2] *= 1.10 if d[2] < 0 else 1; p = g['at'][j] + q + shift; nn = h['nor'][v] / 127
            else: T = g['rot'][j] @ S[name] @ h['rot'][i].T; p = g['at'][j] + T @ d; nn = g['rot'][j] @ h['rot'][i].T @ (h['nor'][v] / 127)
            P[a] += w * p; N[a] += w * nn
    N /= np.maximum(1e-6, np.linalg.norm(N, axis=1))[:, None]; re = np.zeros(h['n'], int); re[used] = np.arange(len(used)); tri = re[tri]
    # her own top goes (only where the hoodie really is: down to its hem), and so does the skin of chest and shoulders under it
    hem = P[:, 1].min(); cut = (own & (g['pos'][:, 1] > hem + .03)).astype(np.uint8)
    # her hair goes into the hood: seen from the middle of her head, nothing of her head may be further out than the cloth in that direction
    c = g['at'][g['ix']['Head']] + np.array([0, .085, -.005]); ids, new = [], []
    A, B, C = P[tri[:, 0]] - c, P[tri[:, 1]] - c, P[tri[:, 2]] - c; e1, e2 = B - A, C - A
    for v in np.where(g['mat'] == 1)[0]:  # a ray from the middle of her head through the point: where does it meet the cloth?
        d = g['pos'][v] - c; r = np.linalg.norm(d); u = d / r; pv = np.cross(u, e2); det = (e1 * pv).sum(1); okd = np.abs(det) > 1e-10; inv = np.where(okd, 1 / np.where(okd, det, 1), 0); a = -(A * pv).sum(1) * inv; qv = np.cross(-A, e1); bb = (qv @ u) * inv; t = (e2 * qv).sum(1) * inv; hit = okd & (a >= -.02) & (bb >= -.02) & (a + bb <= 1.02) & (t > .02)
        if not hit.any(): continue  # no cloth in this direction: her face
        R = t[hit].min() - .007
        if r > R: ids.append(int(v)); new.append(c + u * R)
    # her neck and shoulders stay under the cloth: a point of hers that comes out through the hoodie below the chin goes back in
    hn = np.zeros_like(P)
    for t in tri: n = np.cross(P[t[1]] - P[t[0]], P[t[2]] - P[t[0]]); hn[t] += n
    hn /= np.maximum(1e-9, np.linalg.norm(hn, axis=1))[:, None]; chin = g['at'][g['ix']['Head']][1] + .015; done = set(ids)
    for v in np.where((cut == 0) & (g['pos'][:, 1] < chin) & (g['pos'][:, 1] > hem + .03))[0]:
        if v in done: continue
        d = P - g['pos'][v]; o = (d ** 2).sum(1).argmin(); 
        if (d[o] ** 2).sum() > .03 ** 2: continue
        out = -d[o] @ hn[o]
        if out > -.006: ids.append(int(v)); new.append(g['pos'][v] - hn[o] * (out + .006))
    print('hoodie', len(used), 'points', len(tri), 'triangles; her top cut:', int(cut.sum()), 'points; tucked into the hood:', len(ids), 'points; hem at', round(float(hem), 3))
    e = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
    json.dump({'count': len(used), 'pos': e(P.astype(np.float32)), 'nor': e(np.clip(N * 127, -127, 127).astype(np.int8)), 'uv': e(h['uv'][used].astype(np.float32)), 'si': e(SI), 'sw': e(h['sw'][used]), 'idx': e(tri.astype(np.uint16)), 'cut': e(cut), 'tuck': e(np.array(ids, np.uint16)), 'tuckTo': e(np.array(new, np.float32))}, open(D + 'girl_hoodie.json', 'w'), separators=(',', ':'))
if __name__ == '__main__': main()
