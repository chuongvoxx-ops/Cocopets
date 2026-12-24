// (HD bosses 2) a sheet for tools/forest/art-studio.js: SHOTS='name:{"id":"beluldroth","mode":"turn"};...'
const BH_BLANK = () => (typeof BEL_ULDROTH !== 'undefined' ? BEL_ULDROTH.MODEL.blankPose() : {});
const BH_ULD = [['idle', { inflate: 0.4, glow: 0.7 }], ['crawl', { gaitK: 1, gait: 0.2, inflate: 0.3 }], ['jaw tell', { lunge: 0.45, jaw: 0.8, lure: 1.8, finFlare: 0.6, inflate: 0.8 }], ['torrent', { lunge: 1, jaw: 1, lure: 1.6, finFlare: 1 }], ['pull', { inflate: 1, jaw: 0.75, rear: 0.45, glow: 1.9, finFlare: 1 }], ['gasp', { inflate: 0.05, jaw: 0.85, lunge: 0.35, nod: 0.2, glow: 1.3 }], ['bell', { rear: 1, jaw: 0.8, inflate: 0.9, glow: 1.4, finFlare: 1, lure: 1.5 }], ['raise', { rear: 1, lift: 1, jaw: 0.8, finFlare: 1, inflate: 0.9 }], ['slam', { slam: 1, jaw: 0.5, lunge: 0.5 }], ['dead', { dead: 1, jaw: 0.5, lunge: 0.4, glow: 0, lure: 0 }], ['rising', { sink: 2.2, rear: 0.8, jaw: 0.7, finFlare: 1, inflate: 0.6 }]];
const BH_PI = Math.PI;
SHEET = { W: 1560, H: 1100, band: 'belstorm', res: 96, T: 47, bg: '#8E9389',
  async draw(c, A, T, g) { g = g || {}; const MD = AF_B2.MODELS[g.id || 'beluldroth'], mode = g.mode || 'turn'; const t0 = performance.now(); MD.build(); console.log(MD.id, 'build', Math.round(performance.now() - t0), 'ms triangles', MD.tris(), MD.parts.map(p => p.name + ' ' + p.g.tris + '/' + p.bones.length).join(', '), 'KB', Math.round(MD.bytes() / 1024));
    A.setLight && A.setLight(g.light || 'belstorm');
    const at = (P, a, x, y, k, o) => { o = o || {}; const S = { X: x, Y: y, T: k, x: 5, y: 5, a, st: {}, hurt: o.hurt || 0, wz: o.wz == null ? -9 : o.wz, wait: true, px: o.px || Math.min(200, k * 1.5), P: Object.assign(BH_BLANK(), P), live: Object.assign({}, o.live) }; let t = o.t || 10; for (let i = 0; i < 40; i++) { S.t = t; MD.solve(S); t += 1 / 30; } S.t = t; const q = performance.now(), ok = MD.draw(c, S); if (!ok) console.log('NOT DRAWN', A.S.why); return performance.now() - q; };
    const lab = (s, x, y) => { c.font = '700 15px sans-serif'; c.fillStyle = '#10201f'; c.fillText(s, x, y); }, U = Object.fromEntries(BH_ULD);
    if (mode === 'turn') { at(U.idle, BH_PI / 2, 400, 620, 92); at(U.idle, 0.5, 1130, 560, 92); at(U.idle, 2.4, 420, 1060, 60); at(U.idle, -1.2, 1150, 1040, 60); }
    if (mode === 'pair') { at(U[g.p||'idle'], BH_PI / 2, 400, 760, 125, { live: g.live, hurt: g.hurt }); at(U[g.q||g.p||'idle'], 0.7, 1130, 720, 115, { live: g.live, hurt: g.hurt }); }
    if (mode === 'big') { at(U[g.p || 'idle'], g.a == null ? BH_PI / 2 : g.a, 780, 860, 150, { live: g.live, hurt: g.hurt }); }
    if (mode === 'side') { at(U.idle, 0, 700, 960, 120, { live: { pitch: 8 } }); }
    if (mode === 'poses') { BH_ULD.forEach(([n, P], i) => { const x = 200 + (i % 4) * 385, y = 290 + Math.floor(i / 4) * 360; at(P, [BH_PI / 2 + 0.35, 0.9, BH_PI / 2, 2.2][i % 4], x, y, 42, { px: 84, wz: n === 'rising' ? 0 : -9 }); lab(n, x - 180, y - 260); }); }
    if (mode === 'game') { [0, 1, 2, 3].forEach(i => at(U[['idle', 'crawl', 'torrent', 'bell'][i]], [BH_PI / 2, 0.6, 2.2, BH_PI / 2 + 0.3][i], 210 + i * 380, 420, 47, { px: 70 })); }
  } };
