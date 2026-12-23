// (AF-pass1, W7) Ancient Forest: the maps' logic. Node only:   node tests/_forest-map.js
// 1 the region's picture: a pixel a tile from the decoded ground; walk surfaces stand out from the forest mass, the water
//   and the open air; the three bands differ; an arena is told from a pad.
// 2 the big map's view: the whole region fits a phone's and a desktop's sheet; a zoom keeps the tile under the finger; the
//   view is held inside the region; a district's view shows its whole plot; a tile's district.
// 3 the minimap's cut stays inside the picture at the region's edges; a mark outside the window is held on its rim.
// 4 state to icon for EVERY hunt state, from the real director driven by its force scripts (the brief's reproducible
//   hunt: Thornwake 01, Nacrecoil 05, Orivane 11): patrol and fight at the confirmed arena; a flight a moving head with a
//   last print and its crossing; a clash joins two; a yield is a trail; an arrival after a flight is a broad glow and never
//   the perch, until the boss is found again; a calm walker is a hollow mark at the arena it makes for. Never four marks.
// 5 the module on the real world and the real director: the marks are read at 8 Hz and drawn between the last two
//   readings; ore, the height chip; the minimap's drawing; the touches and keys it takes and those it leaves alone.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8');
const { rig } = require('./_forest-hunt-lib.js');
let n = 0, bad = 0; const ok = (c, msg, x) => { n++; if (!c) { bad++; console.log('FAIL', msg, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } return !!c; };
const FILES = ['30a-forest-data.js', '30b-forest-core.js', '30c-forest-terrain.js', '30d-forest-world.js', '30h-forest-hunt.js', '30h2-forest-trails.js', '30j-forest-map.js', '30j2-forest-hud.js'];
const SRC = `(() => { 'use strict';\n${FILES.map(rd).join('\n')}\nreturn { AF, AF_DATA, AF_HUNT, AF_TRAILS, AF_MAP, AF_HUD }; })()`;
const load = () => vm.runInNewContext(SRC, { console, performance, Math, BIOMES: {}, BIOME_ORDER: ['halls'], DARK_COL: {}, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), lerp: (a, b, t) => a + (b - a) * t, reduceMotion: false, st: { lowFx: false, af: { world: { seen: 0 } } } }, { filename: 'forest-map-bundle.js' });
const L = load(), { AF, AF_DATA: D, AF_MAP: M, AF_HUD } = L;
const T = AF.terrain.get(), MW = T.MW, MH = T.MH;

/* ---- 1 the picture ---- */
{ const t0 = performance.now(), px = M.pixels(T), ms = performance.now() - t0; ok(px.length === MW * MH * 4, 'a pixel a tile');
  const lum = i => 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]; const sum = [0, 0, 0, 0, 0, 0, 0, 0, 0], cnt = [0, 0, 0, 0, 0, 0, 0, 0, 0]; let opaque = true;
  for (let i = 0; i < MW * MH; i++) { sum[T.K[i]] += lum(i); cnt[T.K[i]]++; if (px[i * 4 + 3] !== 255) opaque = false; }
  const av = sum.map((s, k) => (cnt[k] ? s / cnt[k] : 0)); ok(opaque, 'every pixel is opaque');
  for (const k of [1, 2, 3, 4, 5, 6]) if (cnt[k]) ok(av[k] > av[0] * 1.7 && av[k] > av[8] * 3, `walk surface kind ${k} stands out from the forest mass and the open air`, [av[k], av[0], av[8]]);
  ok(av[7] > av[0] && av[7] < av[4], 'water lies between the mass and a path in lightness'); ok(av[3] > av[1] * 1.05, 'an arena is lighter than a pad', [av[3], av[1]]);
  const at = (d, k) => { const p = AF.pad(d, k), i = Math.floor(p.y) * MW + Math.floor(p.x); return [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]; }, far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
  ok(far(at(1, 'A'), at(5, 'A')) > 60 && far(at(5, 'A'), at(10, 'A')) > 60 && far(at(1, 'A'), at(10, 'A')) > 20, 'the three bands are told apart on the ground', [at(1, 'A'), at(5, 'A'), at(10, 'A')]);
  let noise = 0; for (let i = 0; i < 4000; i++) { const a = (i * 7919) % (MW * MH); if (T.K[a] === 0 && px[a * 4] === 0 && px[a * 4 + 1] === 0 && px[a * 4 + 2] === 0) noise++; } ok(noise === 0, 'no tile is left black');
  console.log(`   picture: ${MW} x ${MH} = ${(MW * MH * 4 / 1048576).toFixed(2)} MB of pixels, ${ms.toFixed(1)} ms to make in node`); }

/* ---- 2 the view ---- */
for (const [vw, vh, name] of [[390, 740, 'a phone'], [1280, 660, 'a desktop'], [740, 300, 'a phone on its side']]) {
  const w = M.whole(vw, vh), a = M.toScreen(w, vw, vh, 0, 0), b = M.toScreen(w, vw, vh, MW, MH);
  ok(a[0] >= -0.01 && a[1] >= -0.01 && b[0] <= vw + 0.01 && b[1] <= vh + 0.01 && (b[0] - a[0] > vw * 0.9 || b[1] - a[1] > vh * 0.9), `the whole region fits ${name}`, [a, b]);
  const v = Object.assign({}, w); M.zoomAt(v, 6, vw / 2, vh / 2, vw, vh); const s6 = v.s, fx = vw * 0.42, fy = vh * 0.56, t0 = M.toTile(v, vw, vh, fx, fy); M.zoomAt(v, 1.5, fx, fy, vw, vh); const t1 = M.toTile(v, vw, vh, fx, fy);
  ok(Math.abs(s6 / w.s - 6) < 1e-9 && Math.abs(v.s / s6 - 1.5) < 1e-9 && Math.hypot(t0[0] - t1[0], t0[1] - t1[1]) < 1e-6, `a zoom keeps the tile under the finger on ${name}`, [t0, t1]);
  const s = M.toScreen(v, vw, vh, 123.4, 567.8), q = M.toTile(v, vw, vh, s[0], s[1]); ok(Math.abs(q[0] - 123.4) < 1e-9 && Math.abs(q[1] - 567.8) < 1e-9, 'screen and tile are each other\'s inverse');
  M.zoomAt(v, 1e6, vw / 2, vh / 2, vw, vh); ok(Math.abs(v.s - M.S_MAX) < 1e-9, 'the zoom stops at its closest'); M.zoomAt(v, 1e-9, 10, 10, vw, vh); ok(Math.abs(v.s - w.s) < 1e-9 && Math.abs(v.cx - w.cx) < 1e-6 && Math.abs(v.cy - w.cy) < 1e-6, 'and all the way out is the whole region again');
  const far = M.clampView({ s: 3, cx: -500, cy: 1e5 }, vw, vh), e0 = M.toScreen(far, vw, vh, 0, MH); ok(e0[0] <= 0.01 && e0[1] >= vh - 0.01, 'a view dragged away is held at the region\'s edge', e0);
  for (const z of D.districts) { const f = M.fitRect(vw, vh, z.plot, 0.94), p0 = M.toScreen(f, vw, vh, z.plot[0], z.plot[1]), p1 = M.toScreen(f, vw, vh, z.plot[0] + z.plot[2], z.plot[1] + z.plot[3]);
    const inView = p0[0] >= -0.5 && p1[0] <= vw + 0.5 && p0[1] >= -0.5 && p1[1] <= vh + 0.5; ok(inView || f.s === M.S_MAX, `district ${z.id}'s whole plot is in its view on ${name}`, [p0, p1]); ok(f.s > w.s * 1.5, `and it is a closer look than the region (${z.id})`); }
}
{ let own = 0, all = 0; for (const z of D.districts) for (const k of AF.PADS) { all++; if (M.districtAt(z.pads[k][0], z.pads[k][1]) === z.id) own++; } ok(own === all && all === 192, 'every pad lies in its own district\'s plot', [own, all]);
  ok(M.districtAt(-5, -5) === 0 && M.districtAt(MW + 3, 10) === 0, 'outside every plot: no district');
  let onPassage = 0; for (const p of D.passages) { const s = p.spine[Math.floor(p.spine.length / 2)]; if (M.districtAt(s[0], s[1]) === 0) onPassage++; } console.log(`   ${onPassage} of 23 passages have their middle outside every plot (a tap there picks no district)`); }

/* ---- 3 the minimap's cut, a mark on the rim ---- */
{ const span = M.MINI_SPAN, mm = 88;
  for (const [x, y] of [[0, 0], [MW, MH], [3, MH - 2], [MW - 1, 5], [MW / 2, MH / 2], [-40, 50]]) { const q = M.miniCut(x, y, span, mm, 100, 10);
    ok(!q || (q.sx >= 0 && q.sy >= 0 && q.sx + q.sw <= MW + 1e-9 && q.sy + q.sh <= MH + 1e-9 && q.dx >= 100 - 1e-9 && q.dy >= 10 - 1e-9 && q.dx + q.dw <= 100 + mm + 1e-9 && q.dy + q.dh <= 10 + mm + 1e-9), 'the cut stays inside the picture and the box', [x, y, q]); }
  const c = M.miniCut(300, 300, span, mm, 0, 0); ok(c.sw === span && c.sh === span && c.dw === mm, 'in the middle of the region the cut is the whole window');
  { let bad2 = 0; for (let i = 0; i < 400; i++) { const px = 36 + (i % 16) - 8 + 0.37, py = 36 + ((i / 16) | 0) % 16 - 8 + 0.61, q = M.miniCut(px, py, span, mm, 0, 0, 72, 72); if (!q || q.sw !== span || q.sh !== span || q.dx !== 0 || q.dy !== 0) bad2++; } ok(bad2 === 0, 'a patch of 72 tiles holds the whole window wherever the pet is before it is cut again'); }
  let e = M.edge(40, 50, 0, 0, 88, 88, 6); ok(e[0] === 40 && e[1] === 50 && e[2] === false, 'a mark inside the box is where it is');
  e = M.edge(500, 44, 0, 0, 88, 88, 6); ok(Math.abs(e[0] - 82) < 1e-9 && Math.abs(e[1] - 44) < 1e-9 && e[2] === true, 'a mark far to the east is held on the east rim', e);
  e = M.edge(-200, -200, 0, 0, 88, 88, 6); ok(Math.abs(e[0] - 6) < 1e-9 && Math.abs(e[1] - 6) < 1e-9 && e[2], 'one to the north-west in that corner', e); }

/* ---- 4 every hunt state, from the real director ---- */
{ const FAR = 1e9, R = rig({ L, t0: 5000000, liveBodies: false }), H = R.H, C = H.C, Mp = d => AF.pad(d, 'M'), seen = {};
  R.ids = H.force({ seed: 11, place: [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 5, calm: FAR }, { sp: 'orivane', d: 11, calm: FAR }] }).ids; const [tw, nc, ov] = R.ids;
  const marks = () => { const ms = H.cards().map(M.bossMark); ok(ms.length <= 3, 'never more than three marks'); for (const m of ms) { seen[m.state] = m.kind; ok(!!m.at && isFinite(m.at.x) && isFinite(m.at.y) && !!m.name && !!m.col && !!m.text, `a ${m.state} boss has a place, a name, a colour and a line of text`, m); } return ms; };
  const of = (ms, id) => ms.find(m => m.id === id), near = (p, q, r) => Math.hypot(p.x - q.x, p.y - q.y) <= r;
  let ms = marks(); ok(ms.length === 3 && ms.every(m => m.kind === 'arena'), 'three patrols: three arena marks', ms.map(m => m.kind));
  ok(near(of(ms, tw).at, Mp(1), 0.01) && near(of(ms, nc).at, Mp(5), 0.01) && near(of(ms, ov).at, Mp(11), 0.01), 'each at its confirmed arena'); ok(of(ms, tw).name === 'Thornwake' && of(ms, tw).col === M.EL.earth && of(ms, ov).col === M.EL.thunder && of(ms, nc).col === M.EL.water, 'named, in its element\'s colour (Thunder gold)');
  ok(/The Shell Ring/.test(of(ms, tw).text), 'the arena is named', of(ms, tw).text);
  H.damage(ov, 10); ms = marks(); ok(of(ms, ov).kind === 'fight' && near(of(ms, ov).at, Mp(11), 0.01) && /Fighting/.test(of(ms, ov).text), 'a fight shows at the confirmed arena, as a fight', of(ms, ov));
  /* the flight: 64% with the occupied-neighbour branch forced: 01 M > D > Lily Beck > 05 H > M */
  H.force({ clash: true }); { const a = H.actor(tw); H.damage(tw, a.hp - Math.round(0.64 * a.hpMax)); }
  R.run(C.CALL + 500, 100); ms = marks(); let m = of(ms, tw); ok(m.kind === 'trail' && m.state === 'fleeing' && !!m.head, 'a flight is a trail head', m);
  ok(m.cross && m.cross.from === 1 && m.cross.to === 5 && !m.cross.done && /Fleeing to Rainbell Basin/.test(m.text), 'with the crossing it is making for', [m.cross, m.text]);
  const p0 = { x: m.head.x, y: m.head.y }; R.run(4000, 100); ms = marks(); m = of(ms, tw); ok(m.kind === 'trail' && Math.hypot(m.head.x - p0.x, m.head.y - p0.y) > 8, 'the head moves with the boss', [p0, m.head]);
  ok(m.last && near(m.last, Mp(1), 0.01), 'the last confirmed sign is where it was last seen, the arena it fled', m.last);
  { const lp = H.trail(tw).last, got = H.examine({ x: lp.x, y: lp.y, fl: lp.fl }); ms = marks(); m = of(ms, tw); ok(got && got.id === tw && near(m.last, lp, 0.01), 'examining a print confirms that one', [m.last, lp]); }
  /* the head stays on the legal road: never off the route's pads' corridor (within a path's width of the centre-line) */
  { const a = H.actor(tw), nodes = a.route.map(k => { const [dk, pk] = k.split(':'); return AF.pad(dk, pk); }); let best = 1e9; for (let i = 1; i < nodes.length; i++) { const A = nodes[i - 1], B = nodes[i], dx = B.x - A.x, dy = B.y - A.y, u = Math.max(0, Math.min(1, ((m.head.x - A.x) * dx + (m.head.y - A.y) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(m.head.x - A.x - dx * u, m.head.y - A.y - dy * u)); }
    ok(best < 40, 'the head is on its route (the passage\'s own curve is within its spine\'s reach of the pad-to-pad line)', best); }
  const crossed = R.until('af:hunt:cross', 200000, 100, p => p.id === tw); ms = marks(); m = of(ms, tw); ok(crossed && m.kind === 'trail' && m.cross && m.cross.done && /Crossed into Rainbell Basin/.test(m.text) && m.d === 5, 'past the gate the crossing is told as made', [m.cross, m.text, m.d]);
  R.until('af:hunt:clash:start', 200000); ms = marks(); ok(of(ms, tw).kind === 'clash' && of(ms, nc).kind === 'clash' && of(ms, tw).with === nc && of(ms, nc).with === tw, 'a clash: two marks joined to each other', ms.map(q => [q.kind, q.with]));
  ok(near(of(ms, tw).at, Mp(5), 0.01) && near(of(ms, nc).at, Mp(5), 0.01), 'both at the contested arena'); { const pr = ms.map(q => M.pairOf(ms, q)); ok(pr.filter(q => q && q.lead).length === 1 && pr.filter(q => q && !q.lead).length === 1 && pr.filter(q => !q).length === 1, 'drawn as one pair, once', pr.map(q => q && q.lead)); } ok(of(ms, ov).kind !== 'clash', 'the third is not in it');
  const y = R.until('af:hunt:yield', 30000); ms = marks(); m = of(ms, y.id); ok(m.kind === 'trail' && m.state === 'yielding', 'the loser\'s yield is a trail', m);
  const winner = y.id === tw ? nc : tw; ok(['arena', 'fight'].includes(of(ms, winner).kind), 'the winner is back to an arena mark', of(ms, winner).kind);
  R.until('af:hunt:enter', 300000, 100, p => p.id === y.id); ms = marks(); m = of(ms, y.id); const dest = H.actor(y.id).d;
  ok(m.kind === 'search' && m.state === 'hiding' && m.glow && Math.abs(m.glow.r - AF.district(dest).arenaR * 2.5) < 1e-6 && m.glow.r > 20, 'an arrival after a flight is a broad search glow', m);
  ok(m.last && !near(m.last, Mp(dest), 20), 'the newest print, which lies by the hiding place, is not given away', [m.last, Mp(dest)]);
  ok(m.exact === false && near(m.at, Mp(dest), 0.01) && /Somewhere near/.test(m.text), 'drawn over the sub-area, not at a perch', [m.at, m.text]);
  { const q = Mp(dest); H.look({ d: dest, x: q.x + 3, y: q.y, fl: 0 }); ms = marks(); m = of(ms, y.id); ok(m.kind !== 'search' && (m.kind === 'fight' || m.kind === 'arena') && m.exact === true, 'found again within sight: the exact arena mark', [m.kind, m.exact]); }
  H.force({ roam: ov }); R.run(C.DISENGAGE + 1000, 500); ms = marks(); m = of(ms, ov); const to = H.actor(ov).to;
  ok(m.kind === 'incoming' && m.state === 'incoming' && to && near(m.at, Mp(to), 0.01) && /Heading for/.test(m.text), 'a calm walker is a hollow mark at the arena it makes for', [m, to]);
  for (const s of L.AF_HUNT.STATES) ok(!!seen[s], `the state ${s} was shown (${seen[s]})`);
  ok(JSON.stringify(Object.keys(seen).sort()) === JSON.stringify(L.AF_HUNT.STATES.slice().sort()), 'all seven states, no other');
  /* a card of an unknown shape still gives a mark or nothing, never a throw */
  let threw = false; try { M.bossMark({ id: 'x', sp: 99, state: 'patrol', shown: 'arena', d: 3 }); M.bossMark({ id: 'y', sp: 0, state: 'fleeing', shown: 'trail', d: 2 }); } catch (e) { threw = true; } ok(!threw, 'a bare card does not throw'); }

/* ---- 5 the module on the real world and the real director ---- */
{ const L2 = load(), A = L2.AF; let clk = 9000000; A.clock.bind(() => clk);
  const P1 = A.pad(1, 'P'), me = { x: P1.x, y: P1.y, r: 0.3, z: 0, hp: 100, inv: 0, vx: 0, vy: 0, face: 1 }, g = { t: 0, zoom: 1, over: false }, cam = { x: me.x, y: me.y };
  const X = { me, g, F: { forest: {} }, M: { start: { x: me.x, y: me.y } }, zones: [], cam, mons: [], st: { af: A.save.fresh() }, TS: () => 47, W: () => 390, H: () => 756, SK: () => 1, sx: x => x, sy: y => y, Tz: () => 47, part() {}, shake() {}, text() {}, sfx: {}, warmView() {}, vehOn: () => false };
  require('./_forest-stage-names').strict(X, ['st']); const FR = A.game.create(X), made = FR.made, Mm = made.map, W = made.world, Hh = made.hunt;
  ok(Mm && W && Hh && typeof FR.mini === 'function', 'the stage carries the map, and the minimap is the map\'s answer to the engine (H2)');
  Hh.force({ seed: 11, place: [{ sp: 'thornwake', d: 1, calm: 1e9 }, { sp: 'nacrecoil', d: 5, calm: 1e9 }, { sp: 'orivane', d: 11, calm: 1e9 }] });
  Mm.refresh(1000); let mk = Mm.marks(); ok(mk.bosses.length === 3 && mk.ore === 144, 'three bosses and the 144 seams are read', [mk.bosses.length, mk.ore]);
  ok(mk.height.m === 0 && mk.height.text === '0 m' && mk.height.fl === 0, 'at the survey tent: 0 m, on the ground', mk.height);
  { const q = A.pad(5, 'M'); W.place(me, q.x, q.y, q.z); Mm.refresh(1100); mk = Mm.marks(); ok(mk.height.m === 25, 'on the Stone Lily: 25 m', mk.height); }
  { const q = A.pad(12, 'N'); W.place(me, q.x, q.y, q.z); Mm.refresh(1200); mk = Mm.marks(); ok(mk.height.m === 246, 'at the top of the crown: 246 m', mk.height); W.place(me, P1.x, P1.y, 0); }
  /* the minimap's drawing: the pet's arrow, the height, a boss in the window and one held on the rim */
  const rec = () => { const calls = []; return new Proxy({ calls }, { get: (t, k) => (k === 'calls' ? calls : k === 'imageSmoothingEnabled' ? true : (...a) => { calls.push([k, a]); }), set: () => true }); };
  { const q = A.pad(1, 'M'); W.place(me, q.x + 6, q.y + 4, q.z); Mm.refresh(1300); const c = rec(), box = { x0: 292, y0: 10, mm: 88, cell: 88 / 26, cx: Math.floor(me.x), cy: Math.floor(me.y), W: 390, H: 756 };
    ok(FR.mini(c, box) === true, 'the minimap says it drew (the engine draws no dots of its own)'); const texts = c.calls.filter(q2 => q2[0] === 'fillText').map(q2 => q2[1][0]);
    ok(texts.includes('5 m'), 'the height is written on the minimap', texts); const arcs = c.calls.filter(q2 => q2[0] === 'arc').length, fills = c.calls.filter(q2 => q2[0] === 'fill').length; ok(fills >= 6 && arcs >= 3, 'marks are drawn (the pet, the boss in its arena, those on the rim)', [fills, arcs]);
    const all = c.calls.filter(q2 => ['arc', 'moveTo', 'lineTo', 'fillRect', 'translate'].includes(q2[0])); let outside = 0; for (const q2 of c.calls) if (q2[0] === 'translate' && (q2[1][0] < 292 - 1 || q2[1][0] > 380 + 1 || q2[1][1] < 10 - 1 || q2[1][1] > 98 + 1)) outside++; ok(outside === 0 && all.length > 20, 'every mark is placed inside the minimap\'s box', outside);
    ok(Mm.stats.miniDraws === 1, 'counted'); W.place(me, P1.x, P1.y, 0); }
  /* read at 8 Hz in play */
  { const s0 = Mm.stats.snaps; for (let i = 0; i < 120; i++) { g.t += 1 / 60; FR.update(1 / 60); } const got = Mm.stats.snaps - s0; ok(got >= 14 && got <= 17, `two seconds of play: the marks were read ${got} times (8 Hz: 5 to 10 a second)`); }
  /* drawn between the last two readings */
  { const tw = Hh.roster().find(a => a.key === 'thornwake').id; Hh.force({ clash: true }); const a = Hh.actor(tw); Hh.damage(tw, a.hp - Math.round(0.64 * a.hpMax)); clk += 3000; Hh.tick(); Mm.refresh(5000); clk += 125; Hh.tick(); Mm.refresh(5125);
    const b = Mm.marks().bosses.find(q => q.id === tw); ok(b.kind === 'trail', 'the fleeing boss is a trail on the module\'s marks'); const p0 = Mm.markAt(tw, 5125), ph = Mm.markAt(tw, 5125 + 62.5), p1 = Mm.markAt(tw, 5125 + 125), p2 = Mm.markAt(tw, 5125 + 400), step = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    ok(step > 0.3 && step < 2 && Math.abs(Math.hypot(ph[0] - p0[0], ph[1] - p0[1]) - step / 2) < 1e-6 && Math.abs(p1[0] - b.x) < 1e-9 && Math.abs(p1[1] - b.y) < 1e-9, 'between two readings the head glides from the one before to the last', [p0, ph, p1, step]);
    ok(p2[0] === p1[0] && p2[1] === p1[1], 'and never past the last reading (no guess ahead of the director)'); }
  /* touches and keys */
  const mb = Mm.miniBox(); ok(mb.w >= 96 && mb.h >= 96 && mb.x + mb.w <= 390 && mb.y >= 0, 'the minimap\'s tap target is generous (96 px or more) and on the screen', mb);
  ok(Mm.tap(mb.x + mb.w / 2, mb.y + mb.h / 2) === true, 'a touch on the minimap is taken (it opens the map; the engine does not attack)');
  ok(Mm.tap(mb.x - 20, mb.y + 30) === false && Mm.tap(200, 400) === false && Mm.tap(330, 620) === false, 'touches elsewhere are left to the engine');
  for (const o of AF_HUD.cluster(390, 756)) ok(Mm.tap(o.x, o.y) === false, 'the minimap takes nothing from ' + o.k);
  ok(Mm.key('map', true) === true && Mm.key('map', false) === true && Mm.key('act', true) === true, 'the keys map and act are the module\'s'); ok(Mm.key('jump', true) === false && Mm.key('dodge', true) === false && Mm.key('left', true) === false && Mm.key('tap', true) === false, 'no other key is');
  ok(Mm.isOpen() === false && Mm.back() === false && Mm.close() === false, 'with no page there is no sheet, and nothing breaks');
  FR.destroy(); }

console.log(bad ? `${bad} of ${n} FAILED` : `ok ${n} checks`); process.exit(bad ? 1 : 0);
