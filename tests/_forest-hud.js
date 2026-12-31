// (AF-hud, W7) Ancient Forest: the contextual interact button and its provider interface, the height chip. Node only:
//   node tests/_forest-hud.js
// 1 the button's place: clear of every action button of the engine's cluster (all three Strong layouts, both Dodge / Jump
//   layouts, Ult, Switch, the Anima button) by 6 px or more on phones and desktops, a 44 px target or more, on the screen.
// 2 providers: hud.offer({ id, label, icon, can(), act() }): nothing shown while can() says no; the nearest offer wins, a
//   ready one at the same distance, then the earlier one; act() once per press of the SHOWN offer only; a refused press;
//   off(); the same id registered again replaces the old one.
// 3 map.interact.offer (a frame's offer, as JUMP.offer): lives for its frame and the next.
// 4 nothing is offered while the pet is down, carried, in a vehicle, or a sheet is open.
// 5 the module: the key 'act' presses (once a press, release does nothing), a touch on the button presses and is taken,
//   a touch anywhere else is left to the engine; Jump's key never reaches the interact action.
// 6 the height chip's numbers.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8');
let n = 0, bad = 0; const ok = (c, msg, x) => { n++; if (!c) { bad++; console.log('FAIL', msg, x === undefined ? '' : JSON.stringify(x)); } };
const C = { console, Math, JSON, Object, Array, Map, Set, performance: { now: () => 0 } }; vm.createContext(C);
for (const f of ['30a-forest-data.js', '30b-forest-core.js', '30j-forest-map.js', '30j2-forest-hud.js']) vm.runInContext(rd(f), C, { filename: f });
vm.runInContext('this.AF = AF; this.AF_HUD = AF_HUD;', C);
const { AF, AF_HUD } = C;

/* ---- 1 the place ---- */
const VIEWS = [[390, 844 - 44], [390, 700], [375, 667 - 44], [393, 852 - 44], [430, 932 - 44], [360, 740], [844, 390 - 44], [932, 430 - 44], [1024, 768], [1280, 720], [1440, 856], [2560, 1300]];
for (const [W, H] of VIEWS) {
  const b = AF_HUD.place(W, H), others = AF_HUD.cluster(W, H);
  ok(b.r * 2 >= 44, `a 44 px target at ${W}x${H}`, b);
  ok(b.x - b.r >= 0 && b.x + b.r <= W && b.y - b.r >= 0 && b.y + b.r <= H, `on the screen at ${W}x${H}`, b);
  let worst = Infinity, who = ''; for (const o of others) { const gap = Math.hypot(b.x - o.x, b.y - o.y) - b.r - o.r; if (gap < worst) { worst = gap; who = o.k; } }
  ok(worst >= 6 - 1e-9, `clear of the cluster at ${W}x${H} (nearest ${who}, ${worst.toFixed(1)} px)`);
  /* over Jump, in its column, where there is the height for it; else as near to it as is free; never where the job's button stands */
  const J = others.find(o => o.k === 'jump'), d = Math.hypot(b.x - J.x, b.y - J.y); ok(H >= 600 ? Math.abs(b.x - J.x) < 1 && b.y < J.y : d < 200, `over Jump at ${W}x${H}`, [b, J]); ok(b.y - b.r > 100 || b.x + b.r < W - 118, `out from under the minimap at ${W}x${H}`, b);
  /* Jump moved (the engine's short-screen places): still clear */
  const D = { x: W - 52, y: H - 52 - 138 }; for (const jp of [{ x: D.x - 84, y: D.y - 38, r: 28 }, { x: D.x - 130, y: D.y - 6, r: 28 }, { x: D.x - 78, y: D.y - 70, r: 25 }, { x: D.x - 166, y: D.y + 22, r: 25 }]) { const b2 = AF_HUD.place(W, H, jp); ok(Math.hypot(b2.x - jp.x, b2.y - jp.y) >= b2.r + jp.r + 6 - 1e-9, `clear of a moved Jump at ${W}x${H}`, [b2, jp]); }
}
ok(AF_HUD.cluster(390, 800).filter(o => /^strong/.test(o.k)).length === 6 && AF_HUD.cluster(390, 800).some(o => o.k === 'anima'), 'the cluster lists every Strong layout and the Anima button');

/* ---- 2..4 offers ---- */
const mkEnv = () => { const env = { me: { x: 10, y: 10, dead: false, ride: null }, veh: false, open: false, said: [], wrong: 0, W: () => 390, H: () => 800, vehOn: () => env.veh, busy: () => env.open, sfx: { wrong: () => { env.wrong++; }, boop() {} }, say: t => env.said.push(t) }; return env; };
{ const env = mkEnv(), H = AF_HUD.create(env); let a = 0, b = 0, canA = false, canB = false;
  const offA = H.offer({ id: 'ore', kind: 'mine', can: () => canA, act: () => { a++; } });
  H.offer({ id: 'herb', kind: 'gather', can: () => canB, act: () => { b++; } });
  H.tick(0.016); ok(H.current() === null && !H.btn().shown, 'nothing offered: no button');
  ok(H.press('key') === false && a === 0 && b === 0, 'a press with nothing offered does nothing and is not taken');
  canA = 1.0; H.tick(0.016); ok(H.current() && H.current().label === 'MINE' && H.current().icon === 'pick' && H.btn().shown, 'a provider that says a distance is the button', H.current());
  ok(H.press('key') === true && a === 1 && b === 0, 'the press runs its act once');
  canB = 0.5; H.tick(0.016); ok(H.current().label === 'GATHER', 'the nearer offer wins');
  H.press('touch'); ok(a === 1 && b === 1, 'only the shown offer acts');
  canB = 1.0; H.tick(0.016); ok(H.current().label === 'MINE', 'at the same distance the earlier provider wins');
  canA = { d: 1.0, ready: false, note: 'Too far' }; H.tick(0.016); ok(H.current().label === 'GATHER', 'at the same distance a ready offer wins over a dimmed one');
  canB = false; H.tick(0.016); ok(H.current().label === 'MINE' && H.current().ready === false, 'a dimmed offer is still shown when it is the only one');
  ok(H.press('key') === true && a === 1 && env.wrong === 1 && env.said[0] === 'Too far' && H.stats.refused === 1, 'a press on a dimmed offer is refused with its note, and taken');
  canA = { d: 0.4, label: 'Mine rich seam', icon: 'pick', at: { x: 11, y: 10 } }; H.tick(0.016); ok(H.current().label === 'MINE RICH SEAM' && H.current().at.x === 11, 'can() may name the label and the place');
  let r = 0; H.offer({ id: 'no', kind: 'use', can: () => 0.1, act: () => { r++; return false; } }); H.tick(0.016); H.press('key'); ok(r === 1 && H.stats.refused === 2, 'act() returning false is a refusal');
  H.offer({ id: 'no', kind: 'use', can: () => false, act() {} }); H.tick(0.016); H.tick(0.016); ok(H.providers().filter(k => k === 'no').length === 1 && H.current().label === 'MINE RICH SEAM', 'the same id again replaces the old provider', H.providers());
  offA(); H.tick(0.016); H.tick(0.016); ok(H.current() === null && H.providers().indexOf('ore') < 0, 'off() takes a provider away');
  /* a provider that throws is skipped, the others go on */
  H.offer({ id: 'bad', can() { throw new Error('x'); }, act() {} }); canB = 2; const w = console.warn; console.warn = () => {}; H.tick(0.016); console.warn = w; ok(H.current() && H.current().label === 'GATHER', 'a provider that throws is skipped');
}
{ const env = mkEnv(), H = AF_HUD.create(env); let go = 0;
  H.tick(0.016); ok(H.now({ key: 'camp', kind: 'camp', label: 'Camp', icon: 'camp', d: 1.2, ready: true, go: () => { go++; } }) === true, 'a frame offer is accepted');
  H.tick(0.016); ok(H.current() && H.current().label === 'CAMP' && H.current().icon === 'camp', 'a frame offer shows on the next update');
  H.press('key'); ok(go === 1, 'its go() runs on a press');
  H.tick(0.016); ok(H.current() === null, 'it lives for its frame and the next, no longer');
  ok(H.press('key') === false && go === 1, 'a stale offer cannot be pressed');
  /* offered every frame beside a provider: the nearest of the two kinds wins */
  let m = 0; H.offer({ id: 'ore', kind: 'mine', can: () => 0.8, act: () => { m++; } });
  for (let i = 0; i < 3; i++) { H.now({ key: 'camp', kind: 'camp', d: 1.2, go: () => { go++; } }); H.tick(0.016); } ok(H.current().label === 'MINE', 'a provider nearer than a frame offer wins');
  for (let i = 0; i < 3; i++) { H.now({ key: 'camp', kind: 'camp', d: 0.3, go: () => { go++; } }); H.tick(0.016); } ok(H.current().label === 'CAMP', 'a frame offer nearer than a provider wins');
  /* blocked */
  for (const [name, set, unset] of [['down', () => { env.me.dead = true; }, () => { env.me.dead = false; }], ['carried', () => { env.me.ride = {}; }, () => { env.me.ride = null; }], ['in a vehicle', () => { env.veh = true; }, () => { env.veh = false; }], ['a sheet open', () => { env.open = true; }, () => { env.open = false; }]]) {
    set(); H.now({ key: 'camp', kind: 'camp', d: 0.3, go: () => { go++; } }); H.tick(0.016); const g0 = go, m0 = m; ok(H.current() === null && H.press('key') === false && go === g0 && m === m0 && !H.btn().shown, 'nothing is offered while ' + name); unset(); }
  H.tick(0.016); ok(H.current() !== null, 'and it comes back');
  /* drawing: something when offered, nothing when not */
  const rec = () => { const calls = []; const c = new Proxy({}, { get: (t, k) => (k === 'calls' ? calls : (...a) => { calls.push([k, a]); }), set: () => true }); return c; };
  let c = rec(); for (let i = 0; i < 30; i++) H.tick(0.016); H.draw(c); ok(c.calls.some(q => q[0] === 'fillText' && q[1][0] === 'MINE') && c.calls.some(q => q[0] === 'stroke'), 'the button is drawn with its name', c.calls.length);
  H.clear(); H.tick(0.016); c = rec(); H.draw(c); ok(c.calls.length === 0, 'nothing is drawn when nothing is offered');
}

/* ---- 5 the module ---- */
{ const me = { x: 5, y: 5, dead: false, fl: 0, afq: 100 }, g = { over: false, t: 0 }, calls = [];
  const X = { me, g, W: () => 390, H: () => 800, sx: x => x, sy: y => y, Tz: () => 40, vehOn: () => false, sfx: { wrong() {}, boop() {} }, text() {} };
  require('./_forest-stage-names').strict(X); const M = vm.runInContext('AF.make', C)(X).map; ok(M && M.interact && M.hud && typeof M.hud.offer === 'function' && typeof M.interact.offer === 'function', 'the module carries hud.offer and interact.offer');
  let acts = 0; M.hud.offer({ id: 'ore', kind: 'mine', can: () => 0.5, act: () => { acts++; } }); M.update(0.016);
  const b = M.hud.btn();
  ok(M.key('jump', true) === false && acts === 0, 'Jump\'s key is not the interact action');
  ok(M.key('tap', true) === false && M.key('dodge', true) === false && acts === 0, 'nor is any other key');
  ok(M.key('act', true) === true && acts === 1, 'G / X (the key act) presses');
  ok(M.key('act', false) === true && acts === 1, 'its release does nothing');
  ok(M.tap(b.x, b.y) === true && acts === 2, 'a touch on the button presses and is taken');
  ok(M.tap(b.x + b.r + 5, b.y) === true && acts === 3, 'a touch just off its rim still counts (a forgiving target)');
  for (const o of AF_HUD.cluster(390, 800)) ok(M.tap(o.x, o.y) === false, 'a touch on ' + o.k + ' is left to the engine');
  ok(acts === 3 && M.tap(100, 400) === false, 'a touch on the open ground is left to the engine');
  /* with nothing offered the button's place takes nothing */
  M.destroy(); M.update(0.016); ok(M.tap(b.x, b.y) === false && M.hud.current() === null, 'no offer: a touch there goes to the engine');
  /* the camp's way in (30k2): made.map.interact.offer every frame */
  let went = 0; M.interact.offer({ key: 'camp', kind: 'camp', label: 'Camp', icon: 'camp', d: 1, ready: true, go: () => { went++; } }); M.update(0.016); M.key('act', true); ok(went === 1, 'a frame offer through map.interact.offer is pressed by the key');
}

/* ---- 6 the height chip ---- */
{ const world = { zOf: e => e.afq / 4, surfaces: () => [{ fl: 0, z: 25 }, { fl: 1, z: 47 }] };
  let h = AF_HUD.height({ x: 1, y: 1, fl: 0, afq: 100 }, world); ok(h.m === 25 && h.fl === 0 && h.above && !h.below && h.text === '25 m' && h.tag === 'ground', 'on the ground under an upper walk', h);
  h = AF_HUD.height({ x: 1, y: 1, fl: 1, afq: 188 }, world); ok(h.m === 47 && h.fl === 1 && !h.above && h.below && h.tag === 'upper walk', 'on the upper walk over the ground', h);
  h = AF_HUD.height({ x: 1, y: 1, fl: 0, afq: 9 }, null); ok(h.m === 2 && !h.above && !h.below, 'without a world: the body\'s own height', h);
  h = AF_HUD.height(null, null); ok(h.m === 0 && h.text === '0 m', 'no body'); }

console.log(bad ? `${bad} of ${n} FAILED` : `ok ${n} checks`); process.exit(bad ? 1 : 0);
