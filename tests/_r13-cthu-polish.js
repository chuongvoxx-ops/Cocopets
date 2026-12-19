// (R13 CT3) Cthulhu's polish pass (docs/RIFT13-BRIEF-3.md sections 4-7): the model studio before/after, breathing and secondary motion,
// each ability's impact on its hitbox, the abyssal orb waves, the multi-laser death rays, the busiest moment's frame time.
// HTML=/tmp/cthu.html OUT=/tmp/cthu-polish node tests/_r13-cthu-polish.js <section> [tag]
//   sections: studio (GPU model: each form front / side / head close-up; tag names the files, e.g. before / after)
//             motion (GPU model: breathing and the tendrils' / wings' lag through a strike, frame by frame)
//             impacts (2D fight: every ability's anticipation, motion, impact on its hitbox, recovery, frames + checks)
//             orbs (2D fight: the four patterns, no consecutive repeat, a dodge route each cast, paused in transitions, cleared at phase end)
//             lasers (2D fight: sweep, crossing volleys, rotating grid: traced -> firing -> scorch / debris, damage only while live,
//                     an escape route at every moment (simulated, and walked by the pet), the combined route with orb waves)
//             perf (2D fight, phone 390x844: the busiest combined moment's frame time; run once per build: tag before / after)
//   every section prints its checks; exit 1 on a failed check or a page error.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
const SECTIONS = (process.argv[2] || 'impacts').split(','), TAG = process.argv[3] || 'after'; let SECTION = SECTIONS[0];
(async () => {
  const OUT = process.env.OUT || '/tmp/cthu-polish'; fs.mkdirSync(OUT, { recursive: true });
  const W = 390, H = 844, GPU = SECTION === 'studio' || SECTION === 'motion';
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /Cthulhu|shader|GLM/i.test(m.text())) errors.push(m.type() + ': ' + m.text().slice(0, 600)); });
  await page.addInitScript(gpu => { window.__R13_GL = 0; window.__R13_NOBUDGET = 1; if (gpu) { window.__CTHU_GL = 1; window.__CTHU_GLHQ = 1; } else { window.__CTHU_GL = 0; window.__R13_CTHU_GL = 0; } }, GPU);
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp && window.R13_CTHU, null, { timeout: 240000 });
  const M = (f, a) => page.evaluate(f, a);
  const res = { checks: {} }; const ok = (k, v, info) => { res.checks[k] = v ? 'PASS' : 'FAIL'; if (!v) console.log('FAIL', k, JSON.stringify(info || null).slice(0, 1500)); else console.log('pass', k, info !== undefined ? JSON.stringify(info).slice(0, 300) : ''); };
  const done = async () => { const fails = Object.entries(res.checks).filter(([, v]) => v !== 'PASS'); console.log('checks', Object.keys(res.checks).length, 'fails', fails.length); console.log('errors', errors.length, errors.slice(0, 6)); await b.close(); process.exit(errors.length || fails.length ? 1 : 0); };

  /* ================= the model alone (the studio): a plain arena, the pet's ring, the model on its own canvas ================= */
  if (GPU) {
    const DPR = +(process.env.SDPR || 2);
    const frame = async (name, spec) => { const r = await M(([S, DPR]) => {
        const W = 390, H = 844, cv = document.createElement('canvas'); cv.width = W * DPR; cv.height = H * DPR; const c = cv.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0);
        const G = window.R13_CTHU_GL, A = { cx: 0, cy: 0, r: S.r || 12.3 }; let T = S.T, camX = S.camX || 0, camY = S.camY || 0; const hy = S.hy || 0.55;
        if (S.focus) { const an = G.anchors(Object.assign({ arena: A }, S.P)), p = an[S.focus] || an.head; camX = p.x; camY = p.y - (H * (S.fy || 0.42) - H * hy + p.z * 0.695 * T) / T; }
        const sx = x => W / 2 + (x - camX) * T, sy = y => H * hy + (y - camY) * T;
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0B1620'); g.addColorStop(0.5, '#123A40'); g.addColorStop(1, '#0A2A30'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        c.fillStyle = '#1C2628'; c.beginPath(); c.arc(sx(0), sy(0), A.r * T, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(232,190,90,.55)'; c.lineWidth = 1.5;
        for (const k of [0.35, 0.62, 0.9]) { c.beginPath(); c.arc(sx(0), sy(0), A.r * T * k, 0, Math.PI * 2); c.stroke(); }
        if (S.pet) { c.strokeStyle = 'rgba(255,80,80,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(sx(S.pet[0]), sy(S.pet[1]), T * 1.6, 0, Math.PI * 2); c.stroke(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(sx(S.pet[0]), sy(S.pet[1]) - T * 0.4, T * 0.45, 0, Math.PI * 2); c.fill(); }
        const V = { X: null, sx, sy, T }; let ok = false, err = null; const t0 = performance.now();
        try { const seq = S.seq || [S.P]; for (let i = 0; i < seq.length - 1; i++) G.anchors(Object.assign({ arena: A }, seq[i])); ok = G.draw(c, V, Object.assign({ arena: A }, seq[seq.length - 1])); } catch (e) { err = String(e && e.stack || e); }
        const ms = performance.now() - t0; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#FFF'; c.font = (13 * DPR) + 'px sans-serif'; c.fillText(S.label || '', 8 * DPR, 20 * DPR);
        const info = G.info(); return { ok, ms: Math.round(ms), err, png: cv.toDataURL('image/png'), info: { items: info.items, tris: info.tris, box: info.box, meshMs: info.meshMs } }; }, [spec, DPR]);
      const f = `${OUT}/${name}.png`; fs.writeFileSync(f, Buffer.from(r.png.split(',')[1], 'base64')); console.log(name, r.ok, r.ms + 'ms', r.err || '', JSON.stringify(r.info)); return r; };
    const CAM = { 1: { T: 24, camY: -11, hy: 0.6, bossY: -13.5 }, 2: { T: 13, camY: -10, hy: 0.6, bossY: -14.9 }, 3: { T: 10, camY: -6, hy: 0.6, bossY: -16.1 } };
    const base = (form, o) => Object.assign({ x: 0, y: CAM[form].bossY, form, pose: 'idle', t: 3.3, u: 0, aim: Math.PI / 2, glow: 0.6, hp: form === 1 ? 0.9 : form === 2 ? 0.4 : 0.1, hit: 0 }, o || {});
    for (const sec of SECTIONS) { SECTION = sec;
    if (SECTION === 'studio') {
      const tris = {};
      for (const form of [1, 2, 3]) { const C = CAM[form];
        const r1 = await frame(`${TAG}-f${form}-front`, { P: base(form), T: C.T, camY: C.camY, hy: C.hy, pet: [1.5, C.bossY + 9], label: `${TAG} · form ${form} · front` }); tris[form] = r1.info.tris;
        await frame(`${TAG}-f${form}-side`, { P: base(form, { viewYaw: Math.PI / 2 }), T: C.T, camY: C.camY, hy: C.hy, label: `${TAG} · form ${form} · side` });
        await frame(`${TAG}-f${form}-head`, { P: base(form), T: [0, 70, 44, 30][form], focus: 'head', fy: 0.4, label: `${TAG} · form ${form} · head close-up` });
        await frame(`${TAG}-f${form}-head3q`, { P: base(form, { viewYaw: 0.75 }), T: [0, 70, 44, 30][form], focus: 'head', fy: 0.4, label: `${TAG} · form ${form} · head three-quarter` }); }
      await frame(`${TAG}-f2-sword`, { P: base(2, { pose: 'sword', u: 0.85, t: 5, glow: 1 }), T: 13, camY: -10, hy: 0.6, label: `${TAG} · the sword pose` });
      console.log(JSON.stringify({ tris })); ok('studio: every form drawn on the GPU', Object.values(tris).every(n => n > 1000), tris);
      continue; }
    if (SECTION === 'motion') {
      // breathing: the chest at the breath's low and high; the lag: a claw strike played frame by frame (60 fps), the tendrils and wings
      // trailing the head and settling after; the same frames drawn with the lag state off (each frame alone) for comparison
      const R = await M(() => { const G = window.R13_CTHU_GL, out = {}; const at = (o) => G.anchors(Object.assign({ x: 0, y: -13.5, form: 1, pose: 'idle', aim: Math.PI / 2, arena: { cx: 0, cy: 0, r: 12.3 } }, o));
        // the breath: the chest's height and the shoulders over one cycle (idle)
        const br = []; for (let i = 0; i < 24; i++) { const a = at({ t: i * 0.25, u: 0 }); br.push(+a.chest.z.toFixed(3)); } out.breath = { min: Math.min(...br), max: Math.max(...br) };
        // the lag: each strike played frame by frame at 60 fps then a second of idle (the springs' state kept): how far the tendrils' and
        // wings' springs trail (tiles) at most, and how far one second after the strike's end; the same frames each drawn alone (rigid)
        out.lag = {}; for (const pose of ['claw', 'tentacles', 'tide', 'call', 'cross', 'mosaic', 'sword']) { if (G.lagReset) G.lagReset(); const L = [];
          for (let i = 0; i <= 150; i++) { const a = at({ t: 10 + i / 60, u: Math.min(1, i / 90), pose: i <= 90 ? pose : 'idle', lagKey: 'm' }); L.push(a.lag || { tendril: 0, wing: 0, body: 0 }); }
          const mx = k => +Math.max(...L.map(l => l[k])).toFixed(3), end = k => +L[L.length - 1][k].toFixed(4); out.lag[pose] = { tendril: mx('tendril'), tendrilEnd: end('tendril'), wing: mx('wing'), wingEnd: end('wing'), body: mx('body'), bodyEnd: end('body') }; }
        if (G.lagReset) G.lagReset(); const r0 = at({ t: 10, u: 0.6, pose: 'claw' }); out.rigid = r0.lag || null; return out; });
      res.motion = { breath: R.breath, lag: R.lag, rigid: R.rigid }; console.log(JSON.stringify(res.motion));
      const Ls = Object.values(R.lag || {});
      ok('breathing: the chest rises and falls visibly (>= 0.06 tiles)', R.breath.max - R.breath.min >= 0.06, R.breath);
      ok('secondary motion: the tendrils trail every strike (>= 0.15 tiles) and settle within a second (< 0.08)', Ls.length === 7 && Ls.every(l => l.tendril >= 0.15 && l.tendrilEnd < 0.08), R.lag);
      ok('secondary motion: the wings lag and settle', Ls.length === 7 && Ls.every(l => l.wing >= 0.1 && l.wingEnd < 0.08), R.lag);
      ok('follow-through: the body carries each strike on and settles', Ls.every(l => l.body > 0.02 && l.bodyEnd < 0.01), R.lag);
      ok('a single still frame is the plain pose (no lag)', R.rigid && R.rigid.tendril === 0 && R.rigid.wing === 0, R.rigid);
      // the frames: the strike's wind-up, impact, follow-through and settle (state kept frame by frame), form 1 and 2
      for (const form of [1, 2]) { const C = CAM[form];
        for (const [n, i] of [['a-windup', 40], ['b-impact', 55], ['c-follow', 70], ['d-settle', 110], ['e-rest', 150]]) {
          const seq = []; for (let j = 0; j <= i; j++) seq.push(base(form, { t: 10 + j / 60, u: Math.min(1, j / 90), pose: j <= 90 ? 'claw' : 'idle', lagKey: 'studio' + form }));
          await M(() => { if (window.R13_CTHU_GL.lagReset) window.R13_CTHU_GL.lagReset(); });
          await frame(`motion-f${form}-${n}`, { seq, T: C.T, camY: C.camY, hy: C.hy, label: `form ${form} claw · ${n} (frame ${i})` }); }
        for (const [n, t] of [['breath-in', 0.0], ['breath-out', 2.6]]) await frame(`motion-f${form}-${n}`, { P: base(form, { t: 30 + t }), T: [0, 44, 30][form], focus: 'chest', fy: 0.45, label: `form ${form} · ${n}` }); }
      continue; } }
    return done();
  }

  /* ================= the fight (2D pictures): the hall cleared, the arena, the seal ================= */
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 3, die: 4, done: 'fls' }; P.riftState().prog.rlyeh = 4; });
  // (the game's clock held while the picture is taken: g.hitStop stops its update, the frame keeps drawing)
  let shotN = 0; const snap = async n => { await M(async () => { const D = window.__pp.arc.game._dbg; D.g.hitStop = 60; await new Promise(r => requestAnimationFrame(r)); await new Promise(r => requestAnimationFrame(r)); });
    await page.screenshot({ path: `${OUT}/${SECTION}-${String(++shotN).padStart(2, '0')}-${n}.png`, timeout: 0 }); await M(() => { const D = window.__pp.arc.game._dbg; D.g.hitStop = 0; }); };
  const waitReady = async () => { for (let k = 0; k < 600; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(500); }
    await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(300); };
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i); await waitReady(); };
  // game seconds (the pet topped up unless keepHp; hold: the pet held at a place; path: a function name on window giving the pet's place each frame)
  const run = (secs, hold, keepHp) => M(async ([s, hold, keepHp]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 20000) { await new Promise(r => requestAnimationFrame(r)); if (!window.__pp.arc.game || window.__pp.arc.game._dbg !== D) break; if (D.me && !D.me.dead) { if (!keepHp) D.me.hp = D.ST.hp; if (hold) { D.me.x = hold[0]; D.me.y = hold[1]; D.me.vx = D.me.vy = 0; } } } }, [secs, hold || null, !!keepHp]);
  const CT = () => M(() => window.R13_CTHU.test.state());
  const T = (f, a) => M(([f, a]) => { const t = window.R13_CTHU.test; return t[f].apply(t, a || []); }, [f, a]);
  const C = await M(() => { const A = window.R13_CTHU.test.AR; return { x: A.cx, y: A.cy, r: A.R }; });
  const hold = [C.x + 1, C.y + 3];
  const fight = async () => { await run(1.5, [C.x, C.y]); await T('skipIntro'); await run(0.5, hold); await T('noAI', [true]); };
  for (const sec of SECTIONS) { SECTION = sec; shotN = 0; console.log('== section', sec); await M(() => { window.__pp.st.dun.god = true; window.__pp.st.lowFx = false; }); await stage(4); await fight(); await runSection(); }
  return done();
  async function runSection() {

  if (SECTION === 'impacts') {
    // each ability: its warning, then the anticipation, the motion on the hitbox, the impact, the recovery (frames), and the hit measured
    // against the warning's geometry: the impact's effects are placed from the very numbers the hit test uses
    const KS = ['claw', 'judg', 'tide', 'call', 'cross', 'mosaic'];
    for (const k of KS) { const A = await M(k => { const A = window.R13_CTHU.test.act(k); return { dur: A.dur, tell: A.tell || A.t1 || (A.marks ? A.marks[0].at : A.strikes ? A.strikes[0].at : A.pulses ? A.pulses[0].at : 1) }; }, k);
      const t1 = A.tell; await run(t1 * 0.5, hold); await snap(`${k}-a-warning`); await run(t1 * 0.4, hold); await snap(`${k}-b-anticipation`); await run(t1 * 0.1 + 0.04, hold); await snap(`${k}-c-impact`);
      await run(0.25, hold); await snap(`${k}-d-motion`); await run(0.8, hold); await snap(`${k}-e-recovery`); await run(Math.max(0.5, A.dur - t1 - 1.0), hold);
    }
    const log = await M(() => window.R13_CTHU.test.impactLog(true));
    const by = {}; for (const e of log) { (by[e.kind] = by[e.kind] || []).push(e); }
    for (const k of KS) { const L = by[k] || []; ok(`impact ${k}: anticipation -> motion -> impact on the hitbox -> recovery`, L.length > 0 && L.every(e => e.onHitbox && e.stages.ant && e.stages.motion && e.stages.impact && e.stages.recover), L.slice(0, 3)); }
    // DOOM, the Voices' blows, Drowned World, the sword, End of Time (the states' own impacts)
    await T('noAI', [false]);
    await T('hitBars', [60]); await run(0.3, hold); await T('hitBars', [60]); await run(0.5, hold); await snap('doom-cast'); await T('doomLeft', [2.5]); await run(0.5, hold); await snap('doom-final-gather');
    await T('hitBars', [30]); await run(0.3, hold); await run(3.0, hold); await snap('voices-blows'); await run(3.0, hold); await snap('voices-blows-b');
    res.voiceFx = await M(() => window.R13_VOICES && window.R13_VOICES.test ? window.R13_VOICES.test.fxLog() : null);
    ok('the Voices: their blows land with an impact on the warned shape', res.voiceFx && res.voiceFx.length > 0 && res.voiceFx.every(e => e.onShape), res.voiceFx && res.voiceFx.slice(0, 4));
    await T('voicesDead'); await run(6.6, hold); await run(2.5, hold); await T('hitBars', [60]); await run(0.3, hold); await run(3.0, hold); await snap('drowned-world'); await T('killThralls', [250]); await run(1.2); await snap('sword-drawn'); await run(0.8); await snap('sword-clash-impact'); await run(1.1); await snap('sword-slash-impact'); await run(1.5);
    await T('hitBars', [30]); await run(0.3, hold); await T('hitBars', [27]); await run(0.3, hold); await run(6.0, hold); await T('hitBars', [75]); await run(0.3, hold); await run(1.2, hold); await snap('end-of-time'); await T('eotLeft', [1.0]); await run(0.6, hold); await snap('end-of-time-final');
    const st2 = await M(() => window.R13_CTHU.test.impactLog(true)); const kinds = new Set(st2.map(e => e.kind));
    ok('DOOM, the sword and End of Time show their impacts', ['doom', 'clash', 'slash', 'eot'].every(k => kinds.has(k)), [...kinds]);
    return; }

  if (SECTION === 'orbs') {
    // the waves on their own (noAI: only the orbs): every pattern, the route of each, and the rules
    const R = await M(() => window.R13_CTHU.test.orbStudy(60));
    console.log(JSON.stringify(R));
    ok('orbs: the four patterns all cast', ['spiral', 'fan', 'ring', 'cross'].every(p => R.count[p] > 0), R.count);
    ok('orbs: never the same pattern twice in a row', R.repeats === 0, R);
    ok('orbs: every cast has a dodge route (time-stepped, with the hazards active)', R.routeOK === R.casts, R);
    ok('orbs: direction / spacing / speed / rhythm vary within the fair limits', R.vary.dirs > 20 && R.vary.speeds > 10 && R.within, R.vary);
    // live: four waves in a row, each frame of its telegraph and flight; the pet walking the route the check found
    for (let i = 0; i < 4; i++) { const w = await M(() => { const S = window.R13_CTHU.test; return S.orbCast(); }); await run(0.45, hold); await snap(`wave${i}-${w.pattern}-telegraph`); await run(0.9, hold); await snap(`wave${i}-${w.pattern}-flight`); await run(2.6, hold); }
    // the walk: god mode off, the pet led along the route of a fresh cast; no orb touches it
    await M(() => { window.__pp.st.dun.god = false; });
    const walks = []; for (let i = 0; i < 6; i++) { await M(() => { const D = window.__pp.arc.game._dbg; D.me.hp = D.ST.hp; D.me.inv = 0; }); const w = await M(() => window.R13_CTHU.test.orbCast({ walk: true })); const r = await M(async () => { const D = window.__pp.arc.game._dbg, S = window.R13_CTHU.test.S, h0 = S.stat.hits.orb || 0; const t0 = D.g.t; while (S.orbW && D.g.t - t0 < 12) { await new Promise(r => requestAnimationFrame(r)); const p = window.R13_CTHU.test.walkAt(); if (p) { D.me.x = p[0]; D.me.y = p[1]; D.me.vx = D.me.vy = 0; } } return { hits: (S.stat.hits.orb || 0) - h0, hp: D.me.hp / D.ST.hp }; }); walks.push(Object.assign({ pattern: w.pattern }, r)); }
    await M(() => { window.__pp.st.dun.god = true; });
    ok('orbs: the pet walking the found route takes no orb', walks.every(w => w.hits === 0), walks);
    // standing still in a wave's path is hit (the orbs do hurt), and an orb's share of the pet's health
    await M(() => { window.__pp.st.dun.god = false; }); await stage(4); await fight(); await M(() => { const D = window.__pp.arc.game._dbg; D.me.hp = D.ST.hp; D.me.inv = 0; });   // (a fresh stage: the game takes god mode at its start)
    const hitR = await M(async () => { const D = window.__pp.arc.game._dbg, S = window.R13_CTHU.test.S, h0 = S.stat.hits.orb || 0; window.R13_CTHU.test.orbCast({ aimAtPet: true }); const p0 = [D.me.x, D.me.y], t0 = D.g.t; while (S.orbW && D.g.t - t0 < 8) { await new Promise(r => requestAnimationFrame(r)); D.me.x = p0[0]; D.me.y = p0[1]; D.me.vx = D.me.vy = 0; if (D.me.hp < D.ST.hp * 0.4) D.me.hp = D.ST.hp; } return { last: S.stat.lastHit, hits: (S.stat.hits.orb || 0) - h0 }; });
    await M(() => { window.__pp.st.dun.god = true; }); await stage(4); await fight();
    ok('orbs: an orb hurts a pet that stands in it, a fair share (<= 12%)', hitR.last && hitR.last.kind === 'orb' && hitR.last.share <= 0.12, hitR);
    // the transitions: none while he changes form or casts a cinematic; every orb cleared at a phase's end
    await T('noAI', [false]); await M(() => window.R13_CTHU.test.orbCast()); await run(1.5, hold); const live0 = await M(() => window.R13_CTHU.test.orbsLive());
    await T('hitBars', [100]); await run(0.05, hold); const live1 = await M(() => window.R13_CTHU.test.orbsLive()); await snap('phase-end-cleared');
    ok('orbs: cleared when a phase ends', live0 > 0 && live1 === 0, { live0, live1 });
    // the voices -> the stagger -> the transform: no wave in the transform; the false victory: none; at the encounter's end: none
    await T('hitBars', [60]); await run(0.3, hold); await T('hitBars', [100]); await run(0.3, hold); await T('voicesDead'); await run(0.5, hold);
    const trans = await M(async () => { const D = window.__pp.arc.game._dbg, S = window.R13_CTHU.test.S; let during = 0, frames = 0; const t0 = D.g.t; while (D.g.t - t0 < 9.5) { await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; if (S.trans || S.stag) { frames++; if (window.R13_CTHU.test.orbsLive() > 0 || S.orbW) during++; } } return { during, frames, phase: S.phase }; });
    ok('orbs: paused in the stagger and the transformation', trans.frames > 20 && trans.during === 0, trans);
    // the stat: casts in the fight with the AI on (a minute of phase 5)
    const play = await M(async () => { const D = window.__pp.arc.game._dbg, S = window.R13_CTHU.test.S, o0 = S.stat.orb.casts, l0 = S.stat.laser.casts, a0 = S.stat.combos.length, seq = []; let last = null; const t0 = D.g.t;
      while (D.g.t - t0 < 50) { await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; const k = S.orbW ? 'orbs:' + S.orbW.pattern : S.las ? 'ray:' + S.las.kind : S.acts.length ? S.acts.map(A => A.kind).join('+') : null; if (k && k !== last) seq.push(k); last = k; }
      return { orbs: S.stat.orb.casts - o0, rays: S.stat.laser.casts - l0, acts: S.stat.combos.length - a0, phase: S.phase, seq }; });
    console.log(JSON.stringify(play)); ok('orbs and rays: interleaved with his attacks in the fight (phase V, 50 s)', play.orbs >= 1 && play.orbs + play.rays >= 2 && play.acts >= 4, play);
    await snap('phase5-play');
    return; }

  if (SECTION === 'lasers') {
    const R = await M(() => window.R13_CTHU.test.laserStudy(40));
    console.log(JSON.stringify(R));
    for (const p of ['sweep', 'volley', 'grid']) ok(`lasers ${p}: an escape route at every moment (simulated, ${R[p].n} draws)`, R[p].ok === R[p].n && R[p].minReach > 0, R[p]);
    ok('lasers + orbs: overlapping only with a proven combined route', R.combo.overlapped === R.combo.provenOK && R.combo.unproven === 0, R.combo);
    for (const p of ['sweep', 'volley', 'grid']) {
      const L = await M(p => window.R13_CTHU.test.laserCast(p), p); await run(L.gather * 0.7, hold); await snap(`${p}-a-gather`); await run(L.gather * 0.3 + L.trace * 0.6, hold); await snap(`${p}-b-traced`);
      await run(L.trace * 0.4 + 0.25, hold); await snap(`${p}-c-firing`); await run(Math.max(0.2, L.fire * 0.5 - 0.25), hold); await snap(`${p}-d-firing-mid`); await run(L.fire * 0.5 + 0.4, hold); await snap(`${p}-e-scorch-debris`); await run(2.5, hold); await snap(`${p}-f-scorch-fading`);
      const st = await M(p => window.R13_CTHU.test.laserLog(p), p); res['las_' + p] = st;
      ok(`lasers ${p}: gather -> traced -> firing -> scorch, debris, scenery shattered`, st && st.stages.gather && st.stages.trace && st.stages.fire && st.scorch > 0 && st.debris > 0, st); }
    const props = await M(() => window.R13_CTHU.test.props()); ok('lasers: designated scenery shattered (they rise again after 20 s), no platform touched', props.shattered > 0 && props.platformIntact, props);
    // the damage only while live: the pet held in a beam's path through gather and trace (no hit), then firing (hit)
    await M(() => { window.__pp.st.dun.god = false; }); await stage(4); await fight();   // (a fresh stage: the game takes god mode at its start)
    for (const p of ['sweep', 'volley', 'grid']) { const r = await M(async p => { const D = window.__pp.arc.game._dbg, S = window.R13_CTHU.test.S; D.me.hp = D.ST.hp; D.me.inv = 0; const L = window.R13_CTHU.test.laserCast(p, { worst: true }); const spot = window.R13_CTHU.test.laserSpot(); const log = []; const t0 = D.g.t; let h0 = S.stat.hits.laser || 0;
        while (S.las && D.g.t - t0 < 15) { await new Promise(r => requestAnimationFrame(r)); D.me.x = spot[0]; D.me.y = spot[1]; D.me.vx = D.me.vy = 0; if (D.me.hp < D.ST.hp * 0.4) D.me.hp = D.ST.hp; const h = S.stat.hits.laser || 0; if (h > h0) { log.push({ st: S.las ? S.las.stage : 'gone', live: S.las ? window.R13_CTHU.test.laserLiveAt(spot[0], spot[1]) : false }); h0 = h; } }
        return { hits: log.length, allLive: log.every(e => e.st === 'fire' && e.live), log: log.slice(0, 6), share: S.stat.lastHit && S.stat.lastHit.share }; }, p);
      ok(`lasers ${p}: damage only while a beam is live over the pet (hits ${r.hits})`, r.hits > 0 && r.allLive && r.share <= 0.16, r); }
    // the walk: the pet led along the escape route; no beam touches it
    for (const p of ['sweep', 'volley', 'grid']) { const r = await M(async p => { const D = window.__pp.arc.game._dbg, S = window.R13_CTHU.test.S; D.me.hp = D.ST.hp; D.me.inv = 0; window.R13_CTHU.test.laserCast(p, { walk: true }); const h0 = S.stat.hits.laser || 0, t0 = D.g.t;
        while (S.las && D.g.t - t0 < 15) { await new Promise(r => requestAnimationFrame(r)); const q = window.R13_CTHU.test.walkAt(); if (q) { D.me.x = q[0]; D.me.y = q[1]; D.me.vx = D.me.vy = 0; } } return { hits: (S.stat.hits.laser || 0) - h0 }; }, p);
      ok(`lasers ${p}: the pet walking the escape route takes no beam`, r.hits === 0, r); }
    // combined with an orb wave (proven open): walked
    const cw = await M(async () => { const D = window.__pp.arc.game._dbg, S = window.R13_CTHU.test.S; D.me.hp = D.ST.hp; D.me.inv = 0; const c = window.R13_CTHU.test.comboCast({ walk: true }); const h0 = (S.stat.hits.laser || 0) + (S.stat.hits.orb || 0), t0 = D.g.t;
      while ((S.las || S.orbW) && D.g.t - t0 < 15) { await new Promise(r => requestAnimationFrame(r)); const q = window.R13_CTHU.test.walkAt(); if (q) { D.me.x = q[0]; D.me.y = q[1]; D.me.vx = D.me.vy = 0; } } return { c, hits: (S.stat.hits.laser || 0) + (S.stat.hits.orb || 0) - h0 }; });
    await M(() => { window.__pp.st.dun.god = true; });
    ok('lasers + orbs combined: the proven route walked without a hit', cw.c && cw.c.ok && cw.hits === 0, cw);
    // lowFx: every beam, orb and warning still drawn (the decorative scorch / debris reduced)
    const lf = await M(async () => { const P = window.__pp; P.st.lowFx = true; const t = window.R13_CTHU.test, S = t.S, D = window.__pp.arc.game._dbg; let seen = { beam: 0, trace: 0, orb: 0, tele: 0 }; const watch = async () => { const t0 = D.g.t; while ((S.las || S.orbW) && D.g.t - t0 < 12) { await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; const d = t.drawn(); for (const k in seen) seen[k] = Math.max(seen[k], d[k] || 0); } };
      t.laserCast('grid'); await watch(); t.orbCast(); await watch(); P.st.lowFx = false; return seen; });
    ok('lowFx: beams, traces, orbs and telegraphs still drawn', lf.beam > 0 && lf.trace > 0 && lf.orb > 0 && lf.tele > 0, lf);
    return; }

    if (SECTION === 'modelcpu') {   // the model's own CPU work a frame (the rig, the springs, the live grids written): the same poses, either build
      const r = await M(() => { const G = window.R13_CTHU_GL, k0 = window.__CTHU_GL, k1 = window.__R13_CTHU_GL; window.__CTHU_GL = 1; delete window.__R13_CTHU_GL; G.on(); const out = {}; for (const form of [1, 2, 3]) { const P = { x: 0, y: -13.5, form, pose: 'claw', u: 0.5, t: 10, aim: Math.PI / 2, arena: { cx: 0, cy: 0, r: 12.3 }, lagKey: 'cpu' };
          for (let i = 0; i < 10; i++) G._items(Object.assign({}, P, { t: 10 + i / 60, clk: 10 + i / 60 })); const t0 = performance.now(); for (let i = 0; i < 60; i++) G._items(Object.assign({}, P, { t: 11 + i / 60, clk: 11 + i / 60, u: (i % 60) / 60 })); out[form] = +((performance.now() - t0) / 60).toFixed(3); }
        const L = G._items({ x: 0, y: -13.5, form: 2, pose: 'idle', t: 1, arena: { cx: 0, cy: 0, r: 12.3 } }).list; out.tris = L.reduce((n, it) => n + (it.mesh.ntri || 0), 0); window.__CTHU_GL = k0; window.__R13_CTHU_GL = k1; return out; });
      console.log('MODELCPU', TAG, JSON.stringify(r)); fs.writeFileSync(`${OUT}/modelcpu-${TAG}.json`, JSON.stringify(r)); ok('model cpu measured', r[1] > 0, r); return; }
  if (SECTION === 'perf') {
    // the busiest combined moment: Phase VII (up to three mechanics) with, after this pass, a laser grid and an orb wave at once
    await T('noAI', [false]); await T('hitBars', [60]); await run(0.3, hold); await T('hitBars', [60]); await run(0.3, hold); await T('hitBars', [30]); await run(0.3, hold); await T('voicesDead'); await run(6.4, hold); await run(2.5, hold);
    await T('hitBars', [60]); await run(3.0, hold); await T('killThralls', [250]); await run(4.8); await T('hitBars', [30]); await run(0.4, hold); await T('noAI', [true]);
    const meas = async label => M(async label => { const ts = [], mod = []; let p = performance.now(); for (let i = 0; i < 90; i++) { await new Promise(r => requestAnimationFrame(r)); const n = performance.now(); ts.push(n - p); p = n; const D = window.__pp.arc.game._dbg; D.me.hp = D.ST.hp; }
      const s = ts.slice(10).sort((a, b) => a - b), q = f => +s[Math.floor(s.length * f)].toFixed(1); const S = window.R13_CTHU.test.S; return { label, median: q(0.5), p90: q(0.9), max: q(0.99), acts: S.acts.map(A => A.kind), orbs: window.R13_CTHU.test.orbsLive ? window.R13_CTHU.test.orbsLive() : 0, laser: S.las ? S.las.kind : null, cost: window.R13_CTHU.test.cost ? window.R13_CTHU.test.cost() : null }; }, label);
    const out = {};
    await M(() => window.R13_CTHU.test.combo(['cross', 'mosaic', 'claw'])); await run(1.4, hold); out.combo3 = await meas('three mechanics');
    const hasNew = await M(() => !!window.R13_CTHU.test.comboCast);
    if (hasNew) { out.busyCast = await M(() => window.R13_CTHU.test.comboCast({ busiest: true })); await run(1.9, hold); await snap('busiest'); out.busiest = await meas('mechanics + laser grid + orb wave (as proven)'); ok('perf: the busiest combined moment was cast (proven)', out.busyCast && out.busyCast.ok, out.busyCast); }
    console.log('PERF', TAG, JSON.stringify(out)); fs.writeFileSync(`${OUT}/perf-${TAG}.json`, JSON.stringify(out, null, 1));
    return; }
  }
})();
