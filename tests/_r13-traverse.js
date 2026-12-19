// (R13 TV) Rift 13 · intentional traversal (docs/RIFT13-BRIEF-3.md section 3). In each door's dungeon (Fear 1, Love 2, Sadness 3):
//   walk:   the pet walked across a gravity well's pad (and left standing on it): never moved by it; the Jump button says TRAVERSE in
//           range (its icon 'trav'), JUMP out of range; out of range Space is an ordinary hop
//   press:  one keyboard press (Space, the real keydown/keyup path) on the floor pad: the launch, a visible arc (z), the landing on the
//           paired CEILING pad, the camera turned smoothly (no jump at take-off, small steps) until the pet is upright (v580: on-screen
//           angle 0 every frame, the roll equal to the ceiling's at rest)
//   hold:   Space held from the take-off on the ceiling pad through the landing back on the floor and 1.5 s more: one launch only; released,
//           then a fresh press: the next launch (ceiling -> floor -> ceiling)
//   spam:   taps on the on-screen button (pointer events at JUMP.btn) every 80 ms for ~3 s from the take-off: one launch; after a pause,
//           one tap: the next
//   pad:    a controller (a stubbed standard gamepad, button 0 held through the flight): one launch; released, pressed: the next
//   (and the second well (c -> d) once per stage: Fear across the bell shaft, Love between the crowns, Sadness onto the wall)
// HTML=/tmp/x.html OUT=/tmp/trav [STAGES=1,2,3] [BASE=1: the old build: only 'walk' (reports whether touching launches)]
//   /home/claude/work/slot.sh node tests/_r13-traverse.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/trav', BASE = !!process.env.BASE; fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.addInitScript(gl => { window.__R13_GL = gl; window.__R13_NOBUDGET = 1;
    // (a controller for the test: navigator.getGamepads answers this one pad; window.__PAD.a is its A button)
    window.__PAD = { a: false }; const pad = { id: 'test pad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], get buttons() { const B = []; for (let i = 0; i < 17; i++) B.push({ pressed: i === 0 && window.__PAD.a, value: i === 0 && window.__PAD.a ? 1 : 0 }); return B; } };
    try { Object.defineProperty(navigator, 'getGamepads', { value: () => [pad], configurable: true }); } catch (e) {} }, +(process.env.GL || 0));
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML)); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; P.riftState().r13 = { run: 1, die: 1, done: '' }; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; });
  const snap = async n => { await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); };
  const checks = [], res = {};
  const ok = (name, v, info) => { checks.push([name, !!v]); console.log((v ? 'ok   ' : 'FAIL ') + name + (v ? '' : ' ' + JSON.stringify(info === undefined ? null : info).slice(0, 900))); };
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i);
    for (let k = 0; k < 900; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); }
    await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(300);
    // (the brood held still and far: nothing but the devices moves the pet; god mode)
    await M(() => { const D = window.__pp.arc.game._dbg; const pads = ['a', 'b', 'c', 'd'].map(c => (D.M.marks[c] || [])[0]).filter(Boolean); window.__calm = () => { for (const m of D.mons.concat(D.g.reserve || [])) { if (m.dead) continue; m.frozen = 1e9; m.cd = 1e9; m.spd = 0; m.r13a = null; if (!m.boss && pads.some(p => Math.hypot(m.x - p.x, m.y - p.y) < 12)) { m.hp = 0; m.dead = true; } } if (D.me.push) D.me.push = null; }; window.__calm(); window.__dispatchPad = () => window.dispatchEvent(new Event('gamepadconnected')); window.__dispatchPad(); }); };
  const run = (secs, hold) => M(async ([s, hold]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 10000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; if (hold) { D.me.x = hold[0]; D.me.y = hold[1]; D.me.vx = D.me.vy = 0; } } }, [secs, hold || null]);
  // a per-frame recorder in the page (the inputs are sent from here meanwhile)
  const recOn = () => M(() => { const D = window.__pp.arc.game._dbg, W = (window.R13 && window.R13.wells) ? window.R13.wells.live : null, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); window.__rec = { on: true, s: [] };
    const f = () => { const r = window.__rec; if (!r.on) return; const R = D.RIFT, s = R && R.petSurf ? R.petSurf() : 0, a = D.g.roll.a, L = typeof JUMP !== 'undefined' ? JUMP.look() : null;
      r.s.push({ t: +D.g.t.toFixed(3), x: +D.me.x.toFixed(2), y: +D.me.y.toFixed(2), z: +(D.me.z || 0).toFixed(2), ride: !!D.me.ride, hop: !!(D.me.jump && D.me.jump.kind === 'hop'), roll: +a.toFixed(3), scr: +wrap(s - a).toFixed(3), shown: JUMP.shown, ready: L ? !!L.ready : null, icon: L ? L.icon : 'hop', n: W ? W.S.launches : -1, lock: W ? !!W.S.lock : null, dbg: [D.me.vx, D.me.vy, !!D.me.dodge, !!D.me.dash, !!D.me.leap, D.nav && D.nav.goal ? [+D.nav.goal.x.toFixed(1), +D.nav.goal.y.toFixed(1)] : null, D.stick && D.stick.id != null ? 1 : 0, !!D.me.jump].map(v => typeof v === 'number' ? +v.toFixed(2) : v) });
      D.me.hp = D.ST.hp; requestAnimationFrame(f); }; f(); });
  const recOff = () => M(() => { const r = window.__rec; r.on = false; return r.s; });
  const mark = c => M(c => { const p = window.__pp.arc.game._dbg.M.marks[c]; return p && p[0] ? { x: p[0].x, y: p[0].y } : null; }, c);
  const surf = (x, y) => M(([x, y]) => window.__pp.arc.game._dbg.RIFT.self.mod.surfAt(x, y), [x, y]);
  const put = (x, y) => M(([x, y]) => { const D = window.__pp.arc.game._dbg; D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; D.me.z = 0; D.me.jump = null; if (D.nav) { D.nav.goal = null; D.nav.mon = null; } if (window.__calm) window.__calm(); }, [x, y]);
  const launches = () => M(() => (window.R13 && window.R13.wells && window.R13.wells.live ? window.R13.wells.live.S.launches : -1));
  const btn = () => M(() => { const B = JUMP.btn, r = document.querySelector('canvas#arcCanvas') || [...document.querySelectorAll('canvas')].find(c => c.width > 300 && c.offsetParent); const q = r.getBoundingClientRect(); return B ? { x: q.left + B.x, y: q.top + B.y } : null; });
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  // the flight's verdict from the frames: one launch, the arc, the landing on q, the camera's turn
  const judge = (S, q, aq, n0) => { const fl = S.filter(s => s.ride), zMax = Math.max(0, ...S.map(s => s.z)), last = S[S.length - 1];
    let step = 0, i0 = S.findIndex(s => s.ride); for (let i = Math.max(1, i0); i < S.length; i++) step = Math.max(step, Math.abs(wrapA(S[i].roll - S[i - 1].roll)));
    const first = i0 > 0 ? Math.abs(wrapA(S[i0].roll - S[i0 - 1].roll)) : 9;
    return { frames: fl.length, zMax: +zMax.toFixed(2), launched: last.n - n0, landed: +Math.hypot(last.x - q.x, last.y - q.y).toFixed(2), rollEnd: last.roll, want: +aq.toFixed(3), rollErr: +Math.abs(wrapA(last.roll - aq)).toFixed(3), scrMax: +Math.max(...S.map(s => Math.abs(s.scr))).toFixed(3), step: +step.toFixed(3), takeoff: +first.toFixed(3) }; };
  const STAGES = (process.env.STAGES || '1,2,3').split(',').map(Number), NAME = { 1: 'fear', 2: 'love', 3: 'sad' };
  for (const st of STAGES) { const tag = NAME[st]; await stage(st); await run(1.0); res[tag] = {};
    const A = await mark('a'), B = await mark('b'), Cm = await mark('c'), Dm = await mark('d'), aA = await surf(A.x, A.y), aB = await surf(B.x, B.y);
    console.log(tag, 'a', A, aA, 'b', B, aB, 'c', Cm, 'd', Dm);
    // ---- walk: across pad a (stepping 0.12 tiles a frame from 2.6 tiles west to 2.6 east, then 2.6 north to south), then 2 s standing on it
    { await put(A.x - 3.5, A.y); await run(0.6); const before = await recOn(), n0 = await launches();
      await M(async ([x, y]) => { const D = window.__pp.arc.game._dbg, me = D.me, F = () => new Promise(r => requestAnimationFrame(r));
        for (const [dx, dy] of [[1, 0], [0, 1]]) { for (let u = -2.6; u <= 2.6; u += 0.12) { if (me.ride) return; const tx = x + dx * u, ty = y + dy * u; if (D.walkAt(Math.floor(tx), Math.floor(ty))) { me.x = tx; me.y = ty; } me.vx = me.vy = 0; await F(); } }
        for (let i = 0; i < 4; i++) { me.x = x; me.y = y; await F(); } }, [A.x, A.y]);
      await run(2.0); const S = await recOff(), n1 = await launches(); await snap(`${tag}-walk-on-pad`);
      const onPad = S.filter((s, i) => i >= 3 && [0, 1, 2, 3].every(j => Math.hypot(S[i - j].x - A.x, S[i - j].y - A.y) < 0.9)), far = S.filter((s, i) => i >= 3 && [0, 1, 2, 3].every(j => Math.hypot(S[i - j].x - A.x, S[i - j].y - A.y) > 1.6));   // (the label is drawn a frame or two behind the pet: a step over a gap in the walk jumps it)
      res[tag].walk = { frames: S.length, rides: S.filter(s => s.ride).length, launched: BASE ? S.filter(s => s.ride).length > 0 : n1 - n0, onPadShown: [...new Set(onPad.map(s => s.shown))], farShown: [...new Set(far.map(s => s.shown))], icons: [...new Set(onPad.map(s => s.icon))], stillAt: S.length ? [S[S.length - 1].x, S[S.length - 1].y] : null };
      if (BASE) { console.log(tag, 'BASE walk', JSON.stringify(res[tag].walk)); continue; }
      ok(`${tag} walk: touching the pad never moves the pet`, !res[tag].walk.rides && res[tag].walk.launched === 0 && Math.hypot(res[tag].walk.stillAt[0] - A.x, res[tag].walk.stillAt[1] - A.y) < 0.05, res[tag].walk);
      ok(`${tag} walk: TRAVERSE in range (its icon), JUMP out of range`, res[tag].walk.onPadShown.length === 1 && res[tag].walk.onPadShown[0] === 'TRAVERSE' && res[tag].walk.icons[0] === 'trav' && far.length > 0 && res[tag].walk.farShown.every(s => s === 'JUMP'), res[tag].walk);
      // out of range Space is an ordinary hop
      await put(A.x - 3.2, A.y); if (!(await M(([x, y]) => window.__pp.arc.game._dbg.walkAt(Math.floor(x), Math.floor(y)), [A.x - 3.2, A.y]))) await put(A.x, A.y + 3.2);
      await run(0.5); await recOn(); await page.keyboard.press(' '); await run(0.35); const H0 = await recOff();
      ok(`${tag} out of range: Space hops, no launch`, H0.some(s => s.hop) && !H0.some(s => s.ride) && H0.every(s => s.shown === 'JUMP'), H0.slice(0, 3)); }
    // ---- press: Space once on the floor pad: a -> b (floor -> ceiling)
    { await put(A.x + 0.4, A.y + 0.2); await run(0.8); const n0 = await launches(); await snap(`${tag}-traverse-button`); await recOn();
      await page.keyboard.press(' '); for (let i = 0; i < 4; i++) { await run(0.12); if (i === 2) await snap(`${tag}-press-flight`); } await run(1.6); const S = await recOff(); await snap(`${tag}-press-landed`);
      res[tag].press = judge(S, B, aB, n0);
      ok(`${tag} press: one fresh press launches a -> b in an arc, lands, camera upright`, res[tag].press.launched === 1 && res[tag].press.frames > 5 && res[tag].press.zMax > 2 && res[tag].press.landed < 0.05 && res[tag].press.rollErr < 0.03 && res[tag].press.scrMax < 0.02 && res[tag].press.takeoff < 0.2 && res[tag].press.step < 0.45, res[tag].press); }
    // ---- hold: Space held from the take-off at b (ceiling) through the landing at a (floor) and 1.5 s more: one launch; release, fresh press: b again
    { await run(0.6); const n0 = await launches(); await recOn(); await page.keyboard.down(' '); await run(2.8); const S = await recOff(); const shownHeld = [...new Set(S.filter(s => !s.ride && Math.hypot(s.x - A.x, s.y - A.y) < 0.3).map(s => s.shown + (s.ready ? '' : '(dim)')))];
      res[tag].hold = Object.assign(judge(S, A, aA, n0), { shownHeld }); if (process.env.TRACE) res[tag].holdTrace = S.map(s => [s.t, s.x, s.y, s.z, s.ride ? 1 : 0, s.n, s.dbg]);
      ok(`${tag} hold: ceiling -> floor, held through the arrival: one launch, the button dimmed`, res[tag].hold.launched === 1 && res[tag].hold.landed < 0.05 && res[tag].hold.rollErr < 0.03 && res[tag].hold.scrMax < 0.02 && shownHeld.every(s => s === 'TRAVERSE(dim)'), res[tag].hold);
      await page.keyboard.up(' '); await run(0.6); const n1 = await launches(); await recOn(); await page.keyboard.press(' '); await run(2.0); const S2 = await recOff();
      res[tag].hold2 = judge(S2, B, aB, n1); ok(`${tag} hold: released, a fresh press launches again (floor -> ceiling)`, res[tag].hold2.launched === 1 && res[tag].hold2.landed < 0.05 && res[tag].hold2.rollErr < 0.03, res[tag].hold2); }
    // ---- spam: taps on the on-screen button every 80 ms for ~3 s from the take-off at b: one launch; a pause, one tap: back to b
    { await run(0.6); const p = await btn(), n0 = await launches(); await recOn(); const t0 = Date.now(); let taps = 0; while (Date.now() - t0 < 3000) { await page.mouse.click(p.x, p.y); taps++; await page.waitForTimeout(80); }
      await run(0.2); const S = await recOff(); res[tag].spam = Object.assign(judge(S, A, aA, n0), { taps });
      ok(`${tag} spam: ${taps} taps from the take-off: one launch (ceiling -> floor)`, res[tag].spam.launched === 1 && res[tag].spam.landed < 0.05 && res[tag].spam.rollErr < 0.03, res[tag].spam);
      await run(0.7); const n1 = await launches(); await recOn(); await page.mouse.click(p.x, p.y); await run(2.0); const S2 = await recOff();
      res[tag].tap = judge(S2, B, aB, n1); ok(`${tag} touch: after a pause one tap launches (floor -> ceiling)`, res[tag].tap.launched === 1 && res[tag].tap.landed < 0.05, res[tag].tap); }
    // ---- controller: A held through the flight b -> a: one launch; released, pressed: a -> b
    { await run(0.6); const n0 = await launches(); await recOn(); await M(() => { window.__PAD.a = true; }); await run(2.6); const S = await recOff(); res[tag].pad = judge(S, A, aA, n0);
      ok(`${tag} controller: A held through the arrival: one launch (ceiling -> floor)`, res[tag].pad.launched === 1 && res[tag].pad.landed < 0.05, res[tag].pad);
      await M(() => { window.__PAD.a = false; }); await run(0.6); const n1 = await launches(); await M(() => { window.__PAD.a = true; }); await run(0.3); await M(() => { window.__PAD.a = false; }); await run(1.8);
      ok(`${tag} controller: released and pressed again: the next launch`, (await launches()) - n1 === 1, { n1 }); }
    // ---- the second well, c -> d (one press)
    if (Cm && Dm) { const aD = await surf(Dm.x, Dm.y); await put(Cm.x, Cm.y); await run(0.8); const n0 = await launches(); await recOn(); await page.keyboard.press(' '); await run(0.45); await snap(`${tag}-cd-flight`); await run(1.6); const S = await recOff(); await snap(`${tag}-cd-landed`);
      res[tag].cd = judge(S, Dm, aD, n0); ok(`${tag} c -> d: one press, landed upright`, res[tag].cd.launched === 1 && res[tag].cd.landed < 0.05 && res[tag].cd.rollErr < 0.03 && res[tag].cd.scrMax < 0.02, res[tag].cd); }
  }
  fs.writeFileSync(path.join(OUT, 'traverse.json'), JSON.stringify(res, null, 1));
  const bad = checks.filter(c => !c[1]).length; console.log(`checks ${checks.length - bad}/${checks.length}`); console.log('errors', errors.length, errors.slice(0, 6));
  await b.close(); process.exit(errors.length || bad ? 1 : 0);
})();
