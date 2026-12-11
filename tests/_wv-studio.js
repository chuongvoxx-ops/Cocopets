// v488 WV (+ v490 WV: STAGE=light|dark|storm, scenes zoom / blur0): the Rift 12 dungeons' islands and devices, looked at in the real stage 6 (studio shots).
//   HTML=<test.html> /home/claude/work/slot.sh node tests/_wv-studio.js <outdir> [scenes=overview,zip,launch] (env GL=1 / NOWEBGL=1 / LOWFX=1 / DPR)
// When CATH_ISLES (WC, 20zzk3d) is in the build it is used as is (its own islands and devices, CATH_ISLES.go to ride); without it a
// MOCK of its data (the posted API) is made from the stage's own map: rooms as islands at levels, each bridge removed and replaced
// by a device, the ride state driven by this script.
const { open } = require('/home/claude/work/yc/enter.js'); const fs = require('fs');
(async () => {
  const out = process.argv[2] || '/home/claude/work/wv/shots', scenes = (process.argv[3] || 'overview,zip,launch').split(','); fs.mkdirSync(out, { recursive: true });
  const T = await open({ html: process.env.HTML, gl: process.env.GL ? true : process.env.NOWEBGL ? false : undefined, noWebGL: !!process.env.NOWEBGL, lowFx: !!process.env.LOWFX, dpr: +process.env.DPR || 1 });
  await T.stage(process.env.STAGE || 'storm'); await T.run(+process.env.WAIT || 9);
  const info = await T.M(() => { const D = window.__pp.arc.game._dbg, M = D.M, CP = window.CATH_PROPS, X = CP && CP.L ? CP.L.X : D.X;
    if (typeof CATH_ISLES !== 'undefined' && CATH_ISLES.cur && CATH_ISLES.cur() && !window.__WV_MOCK) { const S = CATH_ISLES.cur(); return { real: true, isles: S.I.list.map(l => l.level), devs: S.devs.map(d => d.kind) }; }
    // ---- the mock ----
    const MW = M.MW, MH = M.MH, G = M.G, N = MW * MH, of = new Int8Array(N).fill(-1), list = [];
    const isL = k => G[k] !== 2 && G[k] !== 5;
    for (let k = 0; k < N; k++) { if (!isL(k) || of[k] >= 0 || G[k] === 0) continue; const id = list.length, tiles = [], st = [k]; of[k] = id; while (st.length) { const q = st.pop(); tiles.push(q); const x = q % MW, y = (q / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) continue; const j = yy * MW + xx; if (of[j] < 0 && isL(j)) { of[j] = id; st.push(j); } } }
      if (tiles.length < 12) { for (const q of tiles) of[q] = -1; continue; } list.push({ id, level: 0, tiles, cx: 0, cy: 0 }); }
    list.forEach((L, i) => { L.id = i; for (const q of L.tiles) of[q] = i; let sx = 0, sy = 0; for (const q of L.tiles) { sx += q % MW; sy += (q / MW) | 0; } L.cx = sx / L.tiles.length + 0.5; L.cy = sy / L.tiles.length + 0.5; });
    // bridges: components of bridge tiles and the two islands they touch
    const seen = new Uint8Array(N), devs = [];
    for (let k = 0; k < N; k++) { if (G[k] !== 5 || seen[k]) continue; const comp = [], st = [k]; seen[k] = 1; while (st.length) { const q = st.pop(); comp.push(q); const x = q % MW, y = (q / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (y + dy) * MW + x + dx; if (G[j] === 5 && !seen[j]) { seen[j] = 1; st.push(j); } } }
      const touch = new Map(); for (const q of comp) { const x = q % MW, y = (q / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (y + dy) * MW + x + dx, i = of[j]; if (i >= 0 && !touch.has(i)) touch.set(i, { j, b: q, dx, dy }); } }
      if (touch.size !== 2) continue; const [[ia, A], [ib, B]] = [...touch.entries()];
      devs.push({ comp, ia, ib, A, B }); }
    // levels: the start island low, then along the bridges 1, 2, 1, 2...
    const me = D.me, startI = of[Math.floor(me.y) * MW + Math.floor(me.x)]; const lv = new Array(list.length).fill(-1); if (startI >= 0) lv[startI] = 0; let changed = true, step = 0;
    while (changed && step++ < 20) { changed = false; for (const d of devs) for (const [p, q] of [[d.ia, d.ib], [d.ib, d.ia]]) if (lv[p] >= 0 && lv[q] < 0) { lv[q] = lv[p] === 0 ? 1 : lv[p] === 1 ? 2 : 1; changed = true; } }
    list.forEach((L, i) => L.level = lv[i] < 0 ? 1 : lv[i]);
    const kinds = ['zip', 'launch', 'zip', 'zip', 'launch', 'zip', 'zip'];
    const D2 = devs.map((d, n) => { const kind = kinds[n % kinds.length], La = list[d.ia], Lb = list[d.ib], lo = Math.min(La.level, Lb.level);
      const end = (L, P) => { const tx = P.j % MW + 0.5, ty = ((P.j / MW) | 0) + 0.5; return { isle: L.id, level: L.level, tx, ty, x: tx - P.dx * 1.2, y: ty - P.dy * 1.2, z: 2.3 + 1.2 * (L.level - lo), face: Math.atan2(P.dy, P.dx) }; };
      const a = end(La, d.A), b = end(Lb, d.B); if (kind === 'launch') { a.x = a.tx - d.A.dx * 1.5; a.y = a.ty - d.A.dy * 1.5; b.x = b.tx - d.B.dx * 1.5; b.y = b.ty - d.B.dy * 1.5; }
      for (const q of d.comp) G[q] = 2;
      return { id: n, kind, a, b, sag: 0.9, arcH: 5.5, len: Math.hypot(b.x - a.x, b.y - a.y), st: kind === 'zip' ? { mode: 'park', u: 0, v: 0, motor: 0, spark: 0, chA: 0, chB: 0, ev: null } : { mode: 'idle', at: 'a', charge: 0, land: 0, ev: null } }; });
    if (D.X && D.X.retile) D.X.retile(); else if (X.retile) X.retile();
    const I = { list, of };
    window.CATH_ISLES = { cur: () => ({ X, M, I, devs: D2, ride: D.me.ride || null }), mock: true };
    window.CATH_ISLES.cablePt = (dev, u) => { const a = dev.a, b = dev.b; return { x: a.tx + (b.tx - a.tx) * u, y: a.ty + (b.ty - a.ty) * u, z: a.z + (b.z - a.z) * u - dev.sag * 4 * u * (1 - u) }; };
    window.CATH_ISLES.arcPt = (dev, u, from) => { const A = from === 'b' ? dev.b : dev.a, B = from === 'b' ? dev.a : dev.b; return { x: A.x + (B.x - A.x) * u, y: A.y + (B.y - A.y) * u, z: dev.arcH * 4 * u * (1 - u) }; };
    STORM_ISLES_GL.install();
    return { real: false, isles: list.map(l => l.level + ':' + l.tiles.length), devs: D2.map(d => d.kind + ' ' + d.a.level + '->' + d.b.level + ' len ' + d.len.toFixed(1)) }; });
  console.log(JSON.stringify(info));
  await T.killAll(); await T.run(0.6);
  // drive a ride by hand (mock) or through CATH_ISLES.go (real); hold the pet where the ride puts it, frame by frame
  const drive = (o) => T.M(async (o) => { const D = window.__pp.arc.game._dbg, me = D.me, C = window.CATH_ISLES, S = C.cur(), dz = d => d.a && d.b ? Math.abs((d.a.z || 0) - (d.b.z || 0)) : 0, dev = S.devs.find(d => d.kind === o.kind && o.pick != null && d.id === o.pick) || S.devs.filter(d => d.kind === o.kind).sort((p, q) => (dz(q) * 2 + Math.abs(q.a.x - q.b.x)) - (dz(p) * 2 + Math.abs(p.a.x - p.b.x)))[0]; if (!dev) return 'none';
    if (o.kind === 'zip' && o.from == null) o.from = (dev.a.z || 0) >= (dev.b.z || 0) ? 'a' : 'b';
    if (!C.mock && C.go) { while (me.ride) await new Promise(r => requestAnimationFrame(r));
      if (o.fit) { const mod = D.RIFT.self.mod, A = dev.a, B = dev.b, x = (A.x + B.x) / 2, y = (A.y + B.y) / 2 - (o.kind === 'zip' ? 1.8 : (dev.arcH || 5) * 0.45), z = Math.max(0.42, Math.min(0.9, 11.5 / (Math.hypot(B.x - A.x, B.y - A.y) + 4))); mod.__cam0 = mod.__cam0 || mod.cam; mod.cam = () => ({ x, y, k: 1, zoom: z }); const E = dev[o.from || 'a']; me.x = E.x; me.y = E.y + 1.6; const t1 = D.g.t; while (D.g.t - t1 < 2.2) await new Promise(r => requestAnimationFrame(r)); }
      C.go(dev.id, o.from || 'a'); const t0 = D.g.t; while (D.g.t - t0 < Math.abs(o.at)) await new Promise(r => requestAnimationFrame(r)); return 'real ' + dev.id + ' ' + dev.kind + ' ' + (me.ride ? me.ride.ph + ' u ' + (me.ride.u || 0).toFixed(2) : 'no ride'); }
    const g = D.g, t0 = g.t, hold = () => new Promise(r => requestAnimationFrame(r));
    if (o.kind === 'zip') { const R = { kind: 'zip', dev, from: 'a', ph: 'slide', t: 0, u: 0, hang: 1.0, sway: 0, spd: 0, down: dev.a.z > dev.b.z }; me.ride = R; dev.st.mode = 'ride'; dev.st.ev = { k: 'depart', at: 'a', t: g.t };
      while (g.t - t0 < o.at) { const u = Math.min(o.u, (g.t - t0) / o.at * o.u), p = C.cablePt(dev, u); dev.st.u = u; dev.st.v = 6; dev.st.spark = R.down ? 1 : 0; dev.st.motor = R.down ? 0 : 1; R.u = u; R.spd = 6.5; R.sway = Math.sin(g.t * 3) * 0.12; me.x = p.x; me.y = p.y; me.z = p.z - R.hang; me.vx = me.vy = 0; await hold(); }
      return 'mock zip ' + dev.id; }
    const R = { kind: 'launch', dev, from: 'a', ph: 'charge', t: 0, u: 0 }; me.ride = R; dev.st.mode = 'charge'; dev.st.at = 'a'; dev.st.ev = { k: 'charge', at: 'a', t: g.t };
    while (g.t - t0 < 0.7) { dev.st.charge = (g.t - t0) / 0.7; me.x = dev.a.x; me.y = dev.a.y; me.z = 0; await hold(); }
    if (o.at < 0) return 'mock charge ' + dev.id;
    dev.st.mode = 'fly'; dev.st.charge = 0; dev.st.ev = { k: 'launch', at: 'a', t: g.t }; R.ph = 'fly'; const t1 = g.t;
    while (g.t - t1 < o.at) { const u = Math.min(o.u, (g.t - t1) / o.at * o.u), p = C.arcPt(dev, u, 'a'); R.u = u; me.x = p.x; me.y = p.y; me.z = p.z; me.vx = me.vy = 0; await hold(); }
    return 'mock launch ' + dev.id; }, o);
  // (a still: the game held by a long hit stop (it still draws), so the shot shows the moment the ride was at)
  const freeze = async () => { await T.M(() => { window.__pp.arc.game._dbg.g.hitStop = 60; }); await T.page.waitForTimeout(600); };
  const thaw = () => T.M(() => { window.__pp.arc.game._dbg.g.hitStop = 0; });
  for (const sc of scenes) {
    if (sc === 'explore') { console.log('explored', await T.M(async () => { const D = window.__pp.arc.game._dbg, S = window.CATH_ISLES.cur(), me = D.me, MW = S.I.MW || D.M.MW, x0 = me.x, y0 = me.y; let n = 0;
        for (const L of S.I.list) for (const k of L.tiles) { const x = k % MW, y = (k / MW) | 0; if (x % 4 || y % 4) continue; me.x = x + 0.5; me.y = y + 0.5; n++; await new Promise(r => requestAnimationFrame(r)); }
        me.x = x0; me.y = y0; return n; })); await T.run(0.5); }
    if (sc === 'brprobe') console.log('brprobe', await T.M(() => { const D = window.__pp.arc.game._dbg, S = window.CATH_ISLES.cur(), M = D.M, TB = typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : 5, own = new Set(); for (const d of S.devs) if (d.kind === 'bridge') for (const k of d.tiles) own.add(k);   // (v492 WV: bridge tiles no device owns)
      const out = []; for (let k = 0; k < M.G.length; k++) if (M.G[k] === TB && !own.has(k)) out.push((k % M.MW) + ',' + ((k / M.MW) | 0)); if (out.length) { const [x, y] = out[0].split(',').map(Number), mod = D.RIFT.self.mod; D.me.x = x + 0.5; D.me.y = y + 1.5; mod.__cam0 = mod.__cam0 || mod.cam; mod.cam = () => ({ x: x + 0.5, y: y + 0.5, k: 1, zoom: 1.1 }); }
      return { all: M.G.filter(g => g === TB).length, owned: own.size, stray: out.slice(0, 40), types: [...new Set(M.G)] }; }));
    if (sc === 'brprobe') { await T.run(1.5); await freeze(); await T.shot(out + '/stray.png'); await thaw(); }
    if (sc === 'thrower' || sc === 'thrower2d') { console.log('thrower', await T.M(([z, g2]) => { const D = window.__pp.arc.game._dbg, mod = D.RIFT.self.mod, ts = D.traps.filter(t => t.cathX && (t.kind === 'flame' || t.kind === 'arrow'));   // (v492 WV: the Crypt's throwers framed, a flame one firing)
        if (!ts.length) return 'none'; const t = ts.find(t => t.kind === 'flame') || ts[0], o = ts.find(q => q !== t && Math.hypot(q.x - t.x, q.y - t.y) < 9); window.__WV_GL = g2 ? 0 : 1; const x = t.x + (t.dx || 0) * 1.2, y = t.y + (t.dy || 0) * 1.2; D.me.x = t.x + (t.dx || 0) * 2.2 + 1.2; D.me.y = t.y + (t.dy || 0) * 2.2; mod.__cam0 = mod.__cam0 || mod.cam; mod.cam = () => ({ x, y, k: 1, zoom: z });
        window.__WV_THR = setInterval(() => { t.on = 1; t.st = 'fire'; }, 50); return ts.map(q => q.kind + ' ' + q.x + ',' + q.y + ' ' + q.dx + ',' + q.dy).join(' | '); }, [+process.env.ZOOM2 || 1.4, sc === 'thrower2d']));
      await T.run(1.5); await freeze(); await T.shot(out + '/' + sc + '.png'); await thaw(); await T.M(() => { clearInterval(window.__WV_THR); window.__WV_GL = 1; const mod = window.__pp.arc.game._dbg.RIFT.self.mod; if (mod.__cam0) mod.cam = mod.__cam0; }); }
    if (sc === 'bridge' || sc === 'bridge2d') { console.log('bridge', await T.M(([z, g2]) => { const D = window.__pp.arc.game._dbg, S = window.CATH_ISLES.cur(), mod = D.RIFT.self.mod, b = S.devs.find(d => d.kind === 'bridge');   // (v492 WV: a bridge's span framed; bridge2d: the plain 2D of it)
        if (!b) return 'no bridge'; window.__WV_GL = g2 ? 0 : 1; const x = (b.a.x + b.b.x) / 2, y = (b.a.y + b.b.y) / 2 + 0.6; D.me.x = b.a.x * 0.3 + b.b.x * 0.7; D.me.y = b.a.y * 0.3 + b.b.y * 0.7; mod.__cam0 = mod.__cam0 || mod.cam; mod.cam = () => ({ x, y, k: 1, zoom: z }); return [b.a.x, b.a.y, b.b.x, b.b.y, b.tiles.length]; }, [+process.env.BZOOM || +process.env.ZOOM2 || 1.1, sc === 'bridge2d']));
      await T.run(1.5); await freeze(); await T.shot(out + '/' + sc + '.png'); await thaw(); await T.M(() => { window.__WV_GL = 1; const mod = window.__pp.arc.game._dbg.RIFT.self.mod; if (mod.__cam0) mod.cam = mod.__cam0; }); }
    if (sc === 'cliff' || sc === 'tower' || sc === 'pad') { await T.M(([sc, z]) => { const D = window.__pp.arc.game._dbg, S = window.CATH_ISLES.cur(), mod = D.RIFT.self.mod, MW = D.M.MW; let x = 0, y = 0;
        if (sc === 'cliff') { const L = S.I.list.slice().sort((a, b) => b.level - a.level || b.tiles.length - a.tiles.length)[0]; let by = -1, bx = 0; for (const k of L.tiles) { const ty = (k / MW) | 0; if (ty > by) { by = ty; bx = k % MW; } } x = bx + 0.5; y = by + 3.5; }
        else { const ds = S.devs.filter(d => d.kind === (sc === 'tower' ? 'zip' : 'launch')), d = ds.find(d => d.a.isle === S.I.start || d.b.isle === S.I.start) || ds[0], e = d.a.isle === S.I.start || !d.b ? d.a : d.b; x = e.tx != null ? e.tx : e.x; y = (e.ty != null ? e.ty : e.y) - (sc === 'tower' ? 1.8 : 0); }
        mod.__cam0 = mod.__cam0 || mod.cam; mod.cam = () => ({ x, y, k: 1, zoom: z }); }, [sc, +process.env.ZOOM2 || 1.25]); await T.run(1.2); await T.shot(out + '/' + sc + '.png'); await T.M(() => { const mod = window.__pp.arc.game._dbg.RIFT.self.mod; if (mod.__cam0) mod.cam = mod.__cam0; }); }
    if (sc === 'overview') { await T.M(z => { const D = window.__pp.arc.game._dbg, S = window.CATH_ISLES.cur(), mod = D.RIFT.self.mod, L = S.I.list; let x = 0, y = 0; for (const l of L) { x += l.cx; y += l.cy; } x /= L.length; y /= L.length; mod.__cam0 = mod.cam; mod.cam = () => ({ x, y, k: 1, zoom: z }); }, +process.env.ZOOM || 0.42); await T.run(3.5, 30); await T.shot(out + '/overview.png'); await T.M(() => { const mod = window.__pp.arc.game._dbg.RIFT.self.mod; mod.cam = mod.__cam0; }); await T.run(0.5); }
    if (sc === 'zoom') { console.log(await drive({ kind: 'zoom', at: +process.env.ZMAT || 0.45, u: 0.5, fit: !!process.env.FIT })); if (process.env.ZCLOSE) await T.M(z => { const D = window.__pp.arc.game._dbg, me = D.me, mod = D.RIFT.self.mod, x = me.x, y = me.y - 0.8; mod.__cam0 = mod.__cam0 || mod.cam; mod.cam = () => ({ x, y, k: 1, zoom: z }); }, +process.env.ZCLOSE); await freeze();   /* v492 WV: ZCLOSE=zoom: the camera close on the rider */ await T.shot(out + '/zoom.png'); await thaw(); }
    if (sc === 'blur0') { await T.M(() => { const D = window.__pp.arc.game._dbg, S = window.CATH_ISLES.cur(), mod = D.RIFT.self.mod; let x1 = 0, cy = 0; for (const l of S.I.list) { x1 = Math.max(x1, l.x1 != null ? l.x1 : l.cx); cy += l.cy; } cy /= S.I.list.length; mod.__cam0 = mod.__cam0 || mod.cam; mod.cam = () => ({ x: x1 + 3, y: cy, k: 1, zoom: 0.8 }); }); await T.run(2.5, 30); await freeze();
      await T.M(() => { window.__CATH_LBLUR = 0; }); await T.page.waitForTimeout(2500); await T.shot(out + '/blur0.png'); await T.M(() => { window.__CATH_LBLUR = 1; }); await T.page.waitForTimeout(2500); await T.shot(out + '/blur1.png'); await thaw(); await T.M(() => { const mod = window.__pp.arc.game._dbg.RIFT.self.mod; if (mod.__cam0) mod.cam = mod.__cam0; }); console.log('blur', JSON.stringify(await T.M(() => { const s = CATH_SKY.stats; return { blurred: s.blurred, blurMs: Math.round(s.blurMs || 0), painted: s.painted, paintMs: Math.round(s.paintMs), cached: s.cached, px: s.px }; }))); }
    if (sc === 'bgcmp') { await T.M(z => { const D = window.__pp.arc.game._dbg, S = window.CATH_ISLES.cur(), mod = D.RIFT.self.mod, L = S.I.list; let x = 0, y = 0; for (const l of L) { x += l.cx; y += l.cy; } x /= L.length; y /= L.length; mod.__cam0 = mod.__cam0 || mod.cam; mod.cam = () => ({ x, y, k: 1, zoom: z }); }, +process.env.ZOOM || 0.6); await T.run(3, 30); await freeze();   // (v491 WV: the old far views vs the ethereal backdrop, one frozen moment)
      await T.M(() => { window.__WV_BG = 0; }); await T.page.waitForTimeout(2500); await T.shot(out + '/bg0.png'); await T.M(() => { window.__WV_BG = 1; }); await T.page.waitForTimeout(2000); await T.shot(out + '/bg1.png'); await thaw();
      console.log('bg', JSON.stringify(await T.M(() => ({ bgMs: STORM_ISLES_GL.STATS.bgMs, frames: STORM_ISLES_GL.STATS.bg })))); await T.M(() => { const mod = window.__pp.arc.game._dbg.RIFT.self.mod; if (mod.__cam0) mod.cam = mod.__cam0; }); }
    if (sc === 'layers') { await T.M(z => { const D = window.__pp.arc.game._dbg, S = window.CATH_ISLES.cur(), mod = D.RIFT.self.mod, L = S.I.list; let x = 0, y = 0; for (const l of L) { x += l.cx; y += l.cy; } x /= L.length; y /= L.length; mod.__cam0 = mod.__cam0 || mod.cam; mod.cam = () => ({ x, y, k: 1, zoom: z }); }, +process.env.ZOOM || 0.7); await T.run(3, 30); await freeze();   // (v492 WV: which layer draws the background's rectangles)
      for (const [nm, set] of [['all', {}], ['nochunks', { chunks: true }], ['nofog', { fog: true }], ['nolight', { light: true }], ['nooverlay', { overlay: true }], ['nowv', null]]) { await T.M(([set, nm]) => { const D = window.__pp.arc.game._dbg; for (const k of ['chunks', 'fog', 'light', 'overlay']) D.SKIP[k] = false; if (set) Object.assign(D.SKIP, set); window.__WV_GL = nm === 'nowv' ? 0 : 1; }, [set, nm]); await T.page.waitForTimeout(1500); await T.shot(out + '/L-' + nm + '.png'); }
      await T.M(() => { const D = window.__pp.arc.game._dbg; for (const k of ['chunks', 'fog', 'light', 'overlay']) D.SKIP[k] = false; window.__WV_GL = 1; }); await thaw(); }
    if (sc === 'nomask') { await T.M(() => { STORM_ISLES_GL.__sm = STORM_ISLES_GL.skyMask; STORM_ISLES_GL.skyMask = () => null; }); await T.page.waitForTimeout(800); await T.shot(out + '/nomask.png'); await T.M(() => { STORM_ISLES_GL.skyMask = STORM_ISLES_GL.__sm; }); }
    if (sc === 'nowv') { await T.M(() => { window.__WV = 0; }); await T.page.waitForTimeout(800); await T.shot(out + '/nowv.png'); await T.M(() => { window.__WV = 1; }); }
    if (sc === 'nocam') { await T.M(() => { const mod = window.__pp.arc.game._dbg.RIFT.self.mod; if (mod.__cam0) { mod.cam = mod.__cam0; mod.__cam0 = null; } }); }
    if (sc === 'zip') { console.log(await drive({ kind: 'zip', at: +process.env.ZAT || 0.9, u: 0.45, fit: !!process.env.FIT, pick: process.env.ZID == null ? null : +process.env.ZID })); await freeze(); await T.shot(out + '/zip.png'); if (!process.env.NOTHAW) await thaw(); }
    if (sc === 'charge') { console.log(await T.M(() => { const C = window.CATH_ISLES, S = C.cur(), d = S.devs.find(d => d.kind === 'launch'), me = window.__pp.arc.game._dbg.me; me.x = d.a.x; me.y = d.a.y; return d.id; })); await T.run(0.3, 30); await T.shot(out + '/charge.png'); }
    if (sc === 'launch') { console.log(await drive({ kind: 'launch', at: +process.env.LAT || 0.6, u: 0.55, fit: !!process.env.LFIT, pick: process.env.LID == null ? null : +process.env.LID })); await freeze(); await T.shot(out + '/launch.png'); await thaw(); }
    if (sc === 'station') { await T.M(() => { const D = window.__pp.arc.game._dbg, S = window.CATH_ISLES.cur(), dev = S.devs.find(d => d.kind === 'zip'); D.me.ride = null; D.me.z = 0; D.me.x = dev.a.x; D.me.y = dev.a.y; }); await T.run(0.8); await T.shot(out + '/station.png'); }
  }
  console.log(JSON.stringify(await T.M(() => ({ stats: STORM_ISLES_GL.STATS, cp: window.CATH_PROPS && CATH_PROPS.STATS && { passes: CATH_PROPS.STATS.passes, over: CATH_PROPS.STATS.overPasses } }))));
  console.log('page errors:', JSON.stringify(T.errors.slice(0, 6))); await T.browser.close();
})();
