// Sculpted hair for the game's people, instead of strings of balls. Load after js/people.js.
//   await SculptedHair.load(arrayBufferOfHairGlb, Object.values(HUMANS.bases));     once the bodies are ready (after onePiece), before anybody is dressed
// From then on the styles long, bob (long, cut at the jaw), ponytail, bun and tousled (also under the old name spiky) come from the sculpture, everywhere in the game.
// The woman also gets a closed scalp and ears (her model has holes there, where headphones used to be), and keeps her face whatever her build.
(function () {
  const S = window.SculptedHair = {
    cuts: {}, name: { long: 'long', bob: 'long', ponytail: 'ponytail', bun: 'bun', tousled: 'tousled', spiky: 'tousled' }, short: { bob: [-0.15, 0.42] }, skin: [0.1, -1.25, 0.06],
    load(buffer, bases = []) {
      return new Promise((ok, no) => new THREE.GLTFLoader().parse(buffer, '', g => {
        g.scene.traverse(o => { if (o.isMesh) { S.cuts[o.name] = o.geometry; S.unit = o.scale.x; } });
        for (const k in S.name) if (S.cuts[S.name[k] + '_man']) HAIR_BASE[k] = 'none';
        for (const b of bases) S.mend(b);
        ok(S);
      }, no));
    },
    has(base, style) { return S.cuts[S.name[style] + '_' + base.kind]; },
    piece(base, g, part, short) {   // head sizes -> body space; the ends of long hair follow the back a little
      const p = rawPiece(), P = g.attributes.position, N = g.attributes.normal, W = g.attributes._hang, c = base.headAt, U = S.unit, R = base.headR * U, b = base.boneIx, n = new THREE.Vector3();
      for (let i = 0; i < P.count; i++) {
        n.fromBufferAttribute(N, i).normalize();
        let y = P.getY(i); if (short && y * U < short[0]) y = (short[0] + (y * U - short[0]) * short[1]) / U;
        p.pos.push(c.x + P.getX(i) * R, c.y + y * R, c.z + P.getZ(i) * R); p.nor.push(n.x, n.y, n.z); p.uv.push(0.9, 0.9); p.part.push(part);
        const w = W ? W.getX(i) * 0.65 : 0; p.si.push(b.head, b.spine2, 0, 0); p.sw.push(1 - w, w, 0, 0);
      }
      for (let i = 0; i < g.index.count; i++) p.idx.push(g.index.getX(i));
      return p;
    },
    mend(base) {   // a new scalp under all her cuts, and ears, in the colour of her neck
      const cap = S.cuts['cap_' + base.kind], ears = S.cuts['ears_' + base.kind]; if (!cap || !ears) return;
      base.pieces.puffs = joinPieces([base.pieces.puffs, base.pieces.cap]); // her two bunches belong with the old scalp
      base.pieces.cap = S.piece(base, cap, PART.hair);
      const p = base.pieces.ears = S.piece(base, ears, PART.top), q = base.pieces[PART.top], c = base.headAt, R = base.headR; let best = 9, at = 0;
      for (let i = 0; i < q.pos.length / 3; i++) { const d = Math.hypot(Math.abs(q.pos[i * 3] - c.x) - S.skin[0] * R, q.pos[i * 3 + 1] - c.y - S.skin[1] * R, q.pos[i * 3 + 2] - c.z - S.skin[2] * R); if (d < best && q.part[i] === PART.top) { best = d; at = i; } }
      for (let i = 0; i < p.part.length; i++) { p.uv[i * 2] = q.uv[at * 2]; p.uv[i * 2 + 1] = q.uv[at * 2 + 1]; }
      // Her brows, lashes and lips were counted as hair, so the face sliders pulled them off her face. Their colour is in the picture anyway.
      for (let i = 0; i < q.part.length; i++) if (q.part[i] === PART.hair && q.pos[i * 3 + 1] < c.y - 0.02 * R && q.pos[i * 3 + 2] > c.z + 0.3 * R) q.part[i] = PART.top;
    },
  };
  // The slider for thin or strong limbs also reached her face (head and body are one part on her): keep it below the neck.
  const made = personMaterial, LIMBS = 'build.w * 0.013 * (1.0 - trunk)';
  personMaterial = (...a) => { const m = made(...a), before = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { before(sh, r); sh.vertexShader = sh.vertexShader.replace(LIMBS, LIMBS + ' * (bodyUp > 1.05 ? 1.0 - smoothstep(1.44, 1.52, b.y) : 1.0)'); }; return m; };
  // Under a hat or a hood the game leaves the haircut out: then a close crop is what shows at the sides.
  const dress = dressOne; dressOne = (base, root, o, figure) => { S.hood = base.kind === 'man' && ((o.wear || []).includes('hood') || o.hat === 'hood'); S.hat = S.hood || base.kind === 'man' && !['long', 'bob', 'braids'].includes(o.hair) && !!o.hat && o.hat !== 'none'; return dress(base, root, o, figure); };
  HAIRCUTS.none = (x, u, f) => S.hat ? HAIRCUTS.crop(x, u, f) : [-1, 0];
  const plain = hairExtras; hairExtras = (base, style) => S.hood ? [] : S.has(base, style) ? [S.piece(base, S.has(base, style), PART.hair, S.short[style])] : plain(base, style);
})();
