// (v612 MM) Michael's model without a browser (node): builds both mesh sets, checks the POSE_CONTRACT API (warm, usable, draw, bounds,
// anchor, release), the model's own part table (exactly 8 wings, 2 horns, 1 serpent head with its jaw, 4 legs, 36 major mane blades), every
// contract anchor finite at every form, an empty pose and every pose field at its extremes never throwing, the serpent tracking S.serpentAim
// independently of the lion's head, every pose field moving the solved model (anchor or part motion), assemble / dissolve progress (parts
// shown), the camera independence of the anchors, and forms 0 / 1 / 2 growing in detail.
// usage: node tests/_michael-model.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = ['20k5uz-gl-mesh.js', '02f7-raziel-model.js', '02fb-michael-model.js'].map(f => fs.readFileSync(path.join(__dirname, '../src/js', f), 'utf8')).join('\n');
const ctx = { console, Math, Float32Array, Float64Array, Uint16Array, Uint32Array, Int32Array, Set, Map, Object, Array, JSON, performance: { now: () => Date.now() } };
vm.createContext(ctx); vm.runInContext(src + '\nthis.MI = MICH_GL;', ctx);
const MI = ctx.MI; let fails = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fails++; console.log('FAIL', m); } };
const fin = o => { const bad = []; const walk = (v, p) => { if (typeof v === 'number') { if (!isFinite(v)) bad.push(p); } else if (v && typeof v === 'object') for (const k in v) walk(v[k], p + '.' + k); }; walk(o, ''); return bad; };
// API (POSE_CONTRACT)
for (const f of ['warm', 'usable', 'draw', 'bounds', 'anchor', 'release']) ok(typeof MI[f] === 'function', 'api ' + f);
ok(MI.usable() === false, 'usable() false without WebGL'); ok(MI.warm() === false, 'warm() false without WebGL'); ok(MI.draw({}, 0, 0, 146, MI.idle(0, 0)) === false, 'draw() false without WebGL (the moves draw the 2D fallback)');
let t0 = Date.now(); MI.step(1e9, true); const tL = Date.now() - t0; t0 = Date.now(); MI.step(1e9, false); const tF = Date.now() - t0;
console.log('build ms: full', tF, 'lod', tL, 'triangles in the mesh sets: full', MI.nt, 'lod', MI.ntL);
const NAMES = ['mouth', 'serpentMouth', 'heart', 'hornL', 'hornR', 'hornTipL', 'hornTipR', 'crown', 'clawFL', 'clawFR', 'clawBL', 'clawBR', 'wing0L', 'wing0R', 'wing1L', 'wing1R', 'wing2L', 'wing2R', 'wing3L', 'wing3R', 'maneTop'];
const sim = (S, frames, size) => { let a; for (let f = 0; f < frames; f++) { S.t = (S.t || 0) + 1 / 60; a = MI.solve(0, 0, size || 220, S, { tile: (size || 220) / 2.6 }); } return a; };
const anc = (S, nm, size) => MI.anchor(nm, size || 220, S, {});
// an empty pose (every field optional)
{ const S = {}; let a = null; try { for (let f = 0; f < 30; f++) { S.t = f / 60; a = MI.solve(0, 0, 220, S, {}); } } catch (e) { a = null; console.log(e); } ok(a && fin(a).length === 0, 'empty pose solves'); for (const nm of NAMES) { const o = anc(S, nm); ok(o && isFinite(o.x) && isFinite(o.y) && isFinite(o.z), 'anchor on an empty pose ' + nm); } }
// anchor() and bounds() before any draw / solve
{ const S = MI.idle(0, 1); const o = MI.anchor('heart', 146, S, {}); ok(o && isFinite(o.x), 'anchor before any solve'); const b = MI.bounds(146, S); ok(b && b.x1 > b.x0 && b.y1 > b.y0 && b.y0 < -100, 'bounds ' + JSON.stringify(b)); }
const tris = [];
for (const form of [0, 1, 2]) {
  const S = MI.idle(form, 0); const a = sim(S, 90);
  ok(fin(a).length === 0, 'finite form ' + form);
  for (const nm of NAMES) { const o = anc(S, nm); ok(o && isFinite(o.x) && isFinite(o.y), 'anchor ' + nm + ' form ' + form); }
  const c = MI.census(S, { lod: false }), P = c.parts; tris.push(c.tris);
  console.log('form', form, 'tris', c.tris, 'items', c.items, 'meshes', c.meshes, 'parts', JSON.stringify(P));
  ok(P.wing === 8, 'exactly 8 wings: ' + P.wing); ok(P.horn === 2, 'exactly 2 horns: ' + P.horn); ok(P.serpentHead === 1 && P.serpentJaw === 1, 'one serpent head with its jaw'); ok(P.leg === 4, '4 legs: ' + P.leg);
  ok(P.maneMajor === 36, '36 major mane blades: ' + P.maneMajor); ok(P.maneMinor >= 12, 'minor mane blades ' + P.maneMinor); ok(P.lionHead === 1 && P.lionJaw === 1, 'one lion head with its jaw'); ok(P.crown === 1, 'the crown'); ok(P.vertebra >= 28, 'serpent vertebrae ' + P.vertebra);
  // every field at its extremes
  const X = Object.assign(MI.idle(form, 0), { face: -1, yaw: 1, turnRate: 3, speed: 6, gait: 3, z: 2, vz: -4, land: 1, crouch: 1, lean: 0.6, pitch: 0.5, bodyRoll: 0.5, headAim: { x: 300, y: -50 }, jaw: 1, roar: 1, paw: { slashL: 1, slashR: 1, plant: 1 }, mane: 'crown', maneK: 1, horn: 1, hornUnfold: 1,
    wings: [1, 0, 1, 0], wingBeat: 1, wingSweep: -1, turbine: 1, crownLift: 3, crownExpand: 1, crownSplit: 1, crownSpin: 3, crownNodes: 6, heart: 1, heartOpen: 1, serpentAim: { x: -300, y: 40 }, serpentRise: 1, serpentStrike: 1, serpentJaw: 1, serpentCoil: 1, charge: 1, assemble: 1, dissolve: 0.5, alpha: 0.5, lowFx: true, rm: true, flash: 1 });
  let e = null; try { for (const m of ['rest', 'run', 'roar', 'charge', 'defend', 'crown', 'nonsense']) { X.mane = m; e = sim(X, 20); } } catch (err) { e = null; console.log(err); } ok(e && fin(e).length === 0, 'every field at its extremes, form ' + form);
}
ok(tris[0] < tris[1] && tris[1] < tris[2], 'forms grow in detail ' + tris.join(' < '));
// the serpent tracks its own aim, independently of the lion's head
{ const S = MI.idle(0, 0); S.headAim = { x: 250, y: 0 }; sim(S, 60); const mouth0 = anc(S, 'mouth'), sh0 = anc(S, 'serpentHead'), sm0 = anc(S, 'serpentMouth');
  const S2 = MI.idle(0, 0); S2.headAim = { x: 250, y: 0 }; S2.serpentAim = { x: -400, y: 60 }; sim(S2, 60); const mouth1 = anc(S2, 'mouth'), sh1 = anc(S2, 'serpentHead'), sm1 = anc(S2, 'serpentMouth');
  const dirX = (h, m) => (m.x - h.x) / Math.hypot(m.x - h.x, m.y - h.y);
  ok(Math.hypot(mouth0.x - mouth1.x, mouth0.y - mouth1.y) < 0.5, 'the lion head ignores serpentAim (moved ' + Math.hypot(mouth0.x - mouth1.x, mouth0.y - mouth1.y).toFixed(2) + ' px)');
  ok(dirX(sh1, sm1) < -0.3, 'the serpent head faces its aim behind (dir x ' + dirX(sh1, sm1).toFixed(2) + ', idle ' + dirX(sh0, sm0).toFixed(2) + ')');
  const S3 = MI.idle(0, 0); S3.headAim = { x: -250, y: 0 }; S3.serpentAim = { x: -400, y: 60 }; sim(S3, 60); const sm3 = anc(S3, 'serpentMouth');
  ok(Math.hypot(sm3.x - sm1.x, sm3.y - sm1.y) < 1.0, 'the serpent ignores headAim (moved ' + Math.hypot(sm3.x - sm1.x, sm3.y - sm1.y).toFixed(2) + ' px)');
  // a strike toward the aim brings the serpent's mouth nearer it
  const S4 = MI.idle(0, 0); S4.serpentAim = { x: -260, y: 40 }; sim(S4, 30); const d0 = Math.hypot(anc(S4, 'serpentMouth').x + 260, anc(S4, 'serpentMouth').y - 40); S4.serpentStrike = 1; sim(S4, 30); const d1 = Math.hypot(anc(S4, 'serpentMouth').x + 260, anc(S4, 'serpentMouth').y - 40);
  ok(d1 < d0 * 0.8, 'serpentStrike lunges toward the aim (' + d0.toFixed(0) + ' -> ' + d1.toFixed(0) + ' px)');
  // delayed secondary motion: after a sudden turn, the tail's middle lags behind its settled place
  const S5 = MI.idle(0, 0); S5.yaw = 0; sim(S5, 60); S5.face = -1; sim(S5, 6); const lagA = anc(S5, 'tailMid'); sim(S5, 120); const setA = anc(S5, 'tailMid'); ok(Math.hypot(lagA.x - setA.x, lagA.y - setA.y) > 5, 'the tail lags a turn (' + Math.hypot(lagA.x - setA.x, lagA.y - setA.y).toFixed(1) + ' px)'); }
// every pose field moves something: the solved parts (a census of positions) differ with the field on
{ const sig = S => { const pts = []; const put = (nm, ix, R, T) => { pts.push(T[0], T[1], T[2], R[0], R[4], R[8]); }; return pts; };
  const SIGP = (S, frames) => { for (let f = 0; f < frames; f++) { S.t = 1 + f / 30; MI.solve(0, 0, 220, S, { tile: 85 }); } const o = []; for (const nm of MI.ANCH) { const a = MI.anchor(nm, 220, S, {}); if (a) o.push(a.x, a.y); } const c = MI.census(S, { lod: true, sig: o }); o.push(c.items, c.tris); return o; };
  const base = () => Object.assign(MI.idle(0, 0), { yaw: 0.3 });
  const F = { face: -1, yaw: 0.9, turnRate: 2.5, speed: 2.4, gait: 2, z: 1.5, vz: 3, land: 1, crouch: 1, lean: 0.6, pitch: 0.4, bodyRoll: 0.4, headAim: { x: 200, y: -120 }, jaw: 1, roar: 1, paw: { slashL: 0.6 }, 'paw.slashR': { paw: { slashR: 0.6 } }, 'paw.plant': { paw: { plant: 1 } }, mane: 'roar', maneK: 0.5, horn: 1, hornUnfold: 1,
    wings: [0, 0, 0, 0], wingBeat: 1, wingSweep: -1, turbine: 1, crownLift: 2, crownExpand: 1, crownSplit: 1, crownSpin: 4, crownNodes: 6, heart: 1, heartOpen: 1, serpentAim: { x: -300, y: 50 }, serpentRise: 1, serpentStrike: 1, serpentJaw: 1, serpentCoil: 1, charge: 1, assemble: 0.5, dissolve: 0.6, alpha: 0.5, lowFx: true, rm: true, flash: 1, form: 2, t: null, dt: null };
  const moved = [], still = [];
  for (const k in F) { if (k === 't' || k === 'dt' || k === 'alpha' || k === 'flash' || k === 'lowFx') continue;   // (alpha / flash / lowFx: shading and pass options: the GPU pixel test covers them)
    const A = base(), B = base(); if (k.includes('.')) Object.assign(B, F[k]); else if (k === 'maneK') { A.mane = 'roar'; A.maneK = 0; B.mane = 'roar'; B.maneK = 1; } else if (k === 'serpentStrike') { A.serpentAim = B.serpentAim = { x: -300, y: 50 }; B.serpentStrike = 1; } else if (k === 'gait') { A.speed = B.speed = 2; A.gait = 1; B.gait = 3; } else if (k === 'vz') { A.z = B.z = 1.5; B.vz = 3; } else B[k] = F[k];
    const nf = k === 'land' ? 6 : 40, sa = SIGP(A, nf), sb = SIGP(B, nf); let d = 0; for (let i = 0; i < Math.max(sa.length, sb.length); i++) d = Math.max(d, Math.abs((sa[i] || 0) - (sb[i] || 0))); (d > 0.3 ? moved : still).push(k + ' ' + d.toFixed(1)); }
  console.log('fields that move the model:', moved.length, '| no motion:', JSON.stringify(still)); ok(still.length === 0, 'every pose field moves something ' + JSON.stringify(still)); }
// assemble shows the parts in order (the census of a pose counts only the parts already shown), dissolve takes them away
{ const counts = []; for (const a of [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1]) { const S = Object.assign(MI.idle(0, 0), { assemble: a }); sim(S, 2); counts.push(MI.census(S).items); } console.log('assemble items', counts.join(' ')); let mono = true; for (let i = 1; i < counts.length; i++) if (counts[i] < counts[i - 1]) mono = false; ok(mono && counts[0] < counts[6] * 0.2 && counts[6] > counts[3], 'assemble progresses');
  const dc = []; for (const d of [0, 0.3, 0.6, 0.9, 1]) { const S = Object.assign(MI.idle(0, 0), { dissolve: d }); sim(S, 2); dc.push(MI.census(S).items); } console.log('dissolve items', dc.join(' ')); ok(dc[4] < dc[0] * 0.35 && dc[2] < dc[0], 'dissolve progresses'); }
// camera independence: a pan moves the anchors by exactly the pan; scale: anchors scale with size
{ const S1 = MI.idle(1, 0), S2 = MI.idle(1, 0); let d = 0; for (let f = 0; f < 40; f++) { S1.t = S2.t = f / 60; const p = MI.solve(200, 300, 220, S1, { tile: 70 }), q = MI.solve(260, 340, 220, S2, { tile: 70 }); d = Math.max(d, Math.abs(p.heartP.x + 60 - q.heartP.x), Math.abs(p.crownP.y + 40 - q.crownP.y)); } ok(d < 1e-6, 'pan independence ' + d);
  const a1 = MI.anchor('crown', 100, S1, {}), a2 = MI.anchor('crown', 200, S1, {}); ok(Math.abs(a2.y - 2 * a1.y) < 1e-6, 'anchors scale with size'); }
console.log(fails ? 'FAILED ' + fails + ' of ' + n : 'all ok (' + n + ' checks)');
process.exit(fails ? 1 : 0);
