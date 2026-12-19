// (R13 pass 3) Yog-Sothoth polish: the model (studio: front, side, the great eye close up; exactly 12 tendrils), its eyes (each group
// following the pet on its own lag, staggered blinks), the ripples where its tendrils touch Mirror Lake, every ability's impact drawn
// on the exact hitbox at the frame its damage is tested, the Witnesses' bite, the violet eye-orb waves (all four patterns, never the
// same twice running, a way through planned for every cast, none during a transition, all cleared when a phase or the encounter
// ends), and the frame time of the same fight.
// HTML=/tmp/yog.html OUT=/tmp/yogp PART=studio|fight|perf|all TAG=after node tests/_r13-yog-polish.js
//   PART=studio renders on the GPU (SwiftShader); fight and perf run in 2D (window.__R13_GL = 0, __YOG_GL = 0) as the rules tests do.
//   TAG=before (an older build): the studio and perf parts only, the new checks skipped.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/yogp', TAG = process.env.TAG || 'after', PART = process.env.PART || 'all', W = 390, H = 844; fs.mkdirSync(OUT, { recursive: true });
  const before = TAG === 'before', res = { tag: TAG }, fails = [];
  const ok = (c, msg, v) => { if (!c) fails.push(msg + (v !== undefined ? ' ' + JSON.stringify(v).slice(0, 300) : '')); };
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  const open = async (gl, vw, vh) => { const page = await b.newPage({ viewport: { width: vw || W, height: vh || H } });
    page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
    page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /Yog|GLM|shader|program/i.test(m.text())) errors.push(m.type() + ': ' + m.text().slice(0, 800)); });
    await page.addInitScript(gl => { if (gl) { window.__YOG_GL = 1; window.__YOG_GLHQ = 1; } else { window.__R13_GL = 0; window.__YOG_GL = 0; } window.__R13_NOBUDGET = 1; }, gl);
    await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
    await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp && window.R13_YOG_GL, null, { timeout: 240000 }); return page; };

  /* ---------------- the studio (GPU) ---------------- */
  if (PART === 'studio' || PART === 'all') {
    const page = await open(true, 700, 700);
    const shot = async (name, P, o) => { const r = await page.evaluate(([P, o]) => { const K = o.k || 36, Wc = o.w || 1200, Hc = o.h || 900, cv = document.createElement('canvas'); cv.width = Wc; cv.height = Hc; const c = cv.getContext('2d');
        const g = c.createLinearGradient(0, 0, 0, Hc); g.addColorStop(0, '#0A0C26'); g.addColorStop(0.62, '#1A2048'); g.addColorStop(1, '#22305A'); c.fillStyle = g; c.fillRect(0, 0, Wc, Hc);
        const X0 = o.x || Wc / 2, Y0 = o.y || Hc * 0.86; c.fillStyle = 'rgba(70,90,140,.5)'; c.fillRect(0, Y0, Wc, Hc - Y0);
        const t0 = performance.now(); let okk = false, err = null; try { okk = window.R13_YOG_GL.studio(c, X0, Y0, K, P, { cam: o.cam }); } catch (e) { err = String(e && e.stack || e); }
        const ms = performance.now() - t0; let crop = null;
        if (o.eye) { const G = window.R13_YOG_GL, an = G.anchors(Object.assign({ t: 2 }, P)), ex = X0 + an.eye[0] * K, ey = Y0 + (an.eye[1] * G.GY - an.eye[2] * G.ZK) * K, cw = 560, ch = 430, c2 = document.createElement('canvas'); c2.width = cw; c2.height = ch; c2.getContext('2d').drawImage(cv, ex - cw / 2, ey - ch / 2 + 40, cw, ch, 0, 0, cw, ch); crop = c2.toDataURL('image/png'); }
        return { ok: okk, ms: Math.round(ms), err, png: crop || cv.toDataURL('image/png'), info: window.R13_YOG_GL.info(), NT: window.R13_YOG_GL.NT, TL: window.R13_YOG_GL.TEND.length }; }, [P, o || {}]);
      fs.writeFileSync(`${OUT}/${TAG}-studio-${name}.png`, Buffer.from(r.png.split(',')[1], 'base64')); console.log('studio', name, r.ok, r.ms + 'ms', r.err || '', JSON.stringify(r.info)); return r; };
    const r0 = await shot('front', { t: 2 }); await shot('side', { t: 2 }, { cam: 'side', k: 34, y: 780 }); await shot('eye', { t: 2, glow: 0.9, look: [3, 14] }, { k: 120, w: 2400, h: 1900, eye: true });
    res.studio = { gpu: r0.ok, info: r0.info, NT: r0.NT, TL: r0.TL };
    ok(r0.NT === 12 && r0.TL === 12, 'exactly 12 tendrils (NT, TEND)', [r0.NT, r0.TL]);
    if (!before) { ok(r0.info.tendMeshes === 12, 'twelve tendril meshes built', r0.info.tendMeshes);
      // the eyes' own minds in the studio: a state stepped 2.5 s with the pet to the right, two groups caught mid-blink; a lean
      const E = await page.evaluate(() => { const G = window.R13_YOG_GL, E = G.eyesNew(5); for (let i = 0; i < 150; i++) G.eyesTick(E, 1 / 60, [9, 14], {}); E.g[1].bl = 0.45; E.g[3].bl = 0.3; window.__yogE = E; return E.g.map(g => g.look.map(v => +v.toFixed(2))); });
      res.studioEyes = E; await page.evaluate(() => { window.__yogP = { t: 2.6, eyes: window.__yogE, glow: 0.8 }; });
      for (const [n, P, o] of [['eyes-track', 'E', { k: 120, w: 2400, h: 1900, eye: true }], ['lean-back', { t: 3.0, lean: -1, leanLag: -0.5, glow: 1.2, pupil: 0.12 }, {}], ['lunge', { t: 3.3, lean: 1.2, leanLag: 0.3, glow: 1.4 }, {}]]) {
        if (P === 'E') { const r = await page.evaluate(o => { const P = window.__yogP, K = o.k, cv = document.createElement('canvas'); cv.width = o.w; cv.height = o.h; const c = cv.getContext('2d'); c.fillStyle = '#10142E'; c.fillRect(0, 0, o.w, o.h); const X0 = o.w / 2, Y0 = o.h * 0.86; window.R13_YOG_GL.studio(c, X0, Y0, K, P, {});
            const G = window.R13_YOG_GL, an = G.anchors(Object.assign({ t: 2 }, P)), ex = X0 + an.eye[0] * K, ey = Y0 + (an.eye[1] * G.GY - an.eye[2] * G.ZK) * K, c2 = document.createElement('canvas'); c2.width = 900; c2.height = 640; c2.getContext('2d').drawImage(cv, ex - 450, ey - 300, 900, 640, 0, 0, 900, 640); return c2.toDataURL('image/png'); }, o);
          fs.writeFileSync(`${OUT}/${TAG}-studio-${n}.png`, Buffer.from(r.split(',')[1], 'base64')); console.log('studio', n); }
        else await shot(n, P, o); }
      // the 2D picture (no WebGL) with the same eye state
      const r2 = await page.evaluate(() => { const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 900; const c = cv.getContext('2d'); c.fillStyle = '#10142E'; c.fillRect(0, 0, 1200, 900); window.R13_YOG_GL.draw2D(c, window.__yogP, 600, 780, 36); return cv.toDataURL('image/png'); });
      fs.writeFileSync(`${OUT}/${TAG}-studio-2d.png`, Buffer.from(r2.split(',')[1], 'base64')); }
    await page.close();
  }

  /* ---------------- the fight (2D) ---------------- */
  const into = async page => { const M = (f, a) => page.evaluate(f, a);
    await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 1, die: 5, done: '' }; });
    await M(() => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = 7; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', 7); });
    for (let k = 0; k < 600; k++) { if ((await M(() => window.__pp.arc.state)) === 'ready') break; if (errors.length) break; await page.waitForTimeout(1000); }
    await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(400); return M; };
  const runF = (M, secs, hold, until) => M(async ([s, hold, until]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(), f = until ? new Function('S', 'D', 'return (' + until + ')') : null; let hit = false;
    while (window.__pp.arc.state === 'play' && D.g.t - g0 < s && performance.now() - t0 < s * 25000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; if (hold) { D.me.x = hold[0]; D.me.y = hold[1]; D.me.vx = D.me.vy = 0; } } if (f && window.R13_YOG.S && f(window.R13_YOG.S, D)) { hit = true; break; } } return hit; }, [secs, hold || null, until || null]);

  if ((PART === 'fight' || PART === 'all') && !before) {
    const page = await open(false); const M = await into(page);
    const snap = async n => { await page.screenshot({ path: `${OUT}/${TAG}-${n}.png`, timeout: 0 }); console.log('snap', n); };
    await runF(M, 1.5); for (let k = 0; k < 20 && !(await M(() => window.R13_YOG.S && window.R13_YOG.S.mode === 'fight')); k++) await runF(M, 0.6);
    await M(() => { window.R13_YOG.test.noAI(true); window.R13_YOG.test.noOrbs(true); });
    const A = await M(() => window.R13_YOG.S.A), left = [A.x0 + 2, A.y1 - 3], right = [A.x1 - 2, A.y1 - 3], hold = [A.cx + 1.5, A.y1 - 2.5];
    // ---- the eyes follow the pet, each group on its own lag ----
    await runF(M, 1.8, left); const eL = await M(() => window.R13_YOG.test.eyes());
    await runF(M, 0.3, right); const eMid = await M(() => window.R13_YOG.test.eyes());
    await runF(M, 1.8, right); const eR = await M(() => window.R13_YOG.test.eyes()); await snap('eyes-right');
    const ex = e => e.g.map(g => g.look[0]), spread = a => Math.max(...a) - Math.min(...a);
    res.eyes = { left: { target: eL.target, x: ex(eL), big: eL.big.look }, mid: { target: eMid.target, x: ex(eMid) }, right: { target: eR.target, x: ex(eR), big: eR.big.look } };
    ok(eL.g.every(g => Math.abs(g.look[0] - eL.target[0]) < 2.6), 'eyes on the pet (left)', res.eyes.left); ok(eR.g.every(g => Math.abs(g.look[0] - eR.target[0]) < 2.6), 'eyes on the pet (right)', res.eyes.right);
    ok(eR.g.every((g, i) => g.look[0] > eL.g[i].look[0] + 3), 'every group turned with the pet', [ex(eL), ex(eR)]);
    ok(spread(ex(eMid)) > 0.8, 'independent: the groups catch up at their own pace', ex(eMid));
    // ---- staggered blinks and the ripples where the tendrils touch the lake ----
    const r0 = await M(() => window.R13_YOG.S.stat.ripples); await runF(M, 7, hold);
    const eB = await M(() => window.R13_YOG.test.eyes()), st0 = await M(() => window.R13_YOG.S.stat), tips = await M(() => window.R13_YOG.test.tips());
    const starts = eB.starts, groups = new Set(starts.map(s => s[0])), gaps = starts.slice(1).map((s, i) => +(s[1] - starts[i][1]).toFixed(3));
    res.blinks = { n: starts.length, groups: [...groups], minGap: Math.min(...gaps), starts: starts.slice(-12) };
    ok(groups.size >= 3, 'three or more groups blinked', res.blinks); ok(Math.min(...gaps) >= 0.149, 'never two groups starting together (>= 0.15 s apart)', gaps);
    res.ripples = { n: st0.ripples - r0, log: st0.ripLog.slice(-6), tips };
    ok(st0.ripples - r0 >= 4, 'ripples where the tendrils touch the water', res.ripples.n); ok(st0.ripLog.length && st0.ripLog.every(q => q.z <= 0.5), 'each ripple at a tendril tip on the water (z <= 0.5)', st0.ripLog.slice(-4));
    await runF(M, 0.3, hold); await snap('ripples');
    // ---- every ability's impact: drawn on its exact hitbox on the frame its damage is tested ----
    res.impacts = {};
    for (const k of ['gaze', 'ruin', 'abyss', 'future', 'slam', 'revelation', 'crossing', 'annihilation']) {
      const n0 = await M(() => window.R13_YOG.S.stat.impacts.length); await M(k => window.R13_YOG.test.act(k), k);
      // the act's own geometry, watched every frame up to its first impact
      const g = await M(async ([n0, hold]) => { const D = window.__pp.arc.game._dbg, S = window.R13_YOG.S, t0 = performance.now(); let geo = null;
        while (performance.now() - t0 < 60000) { const Ac = S.acts[0]; if (Ac) geo = { kind: Ac.kind, a: Ac.a, x: Ac.x, y: Ac.y, r: Ac.r, lanes: Ac.list && Ac.list.map(L => ({ x: L.x, y: L.y, a: L.a, w: L.w, len: L.len })), sig: Ac.list && Ac.list.map(s2 => ({ x: s2.x, y: s2.y })), pockets: Ac.pockets && Ac.pockets.length };
          await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; if (geo && geo.kind !== 'future' && geo.kind !== 'annihilation') { D.me.x = hold[0]; D.me.y = hold[1]; } }
          if (S.stat.impacts.length > n0) return { geo, imp: S.stat.impacts[S.stat.impacts.length - 1], fxImp: S.fx.filter(f => f.kind === 'imp').length }; } return { geo, imp: null }; }, [n0, hold]);
      await snap(`impact-${k}`); res.impacts[k] = { imp: g.imp };
      const I = g.imp, G2 = g.geo; let match = false;
      if (I && G2) { const near = (a, b) => Math.abs(a - b) < 0.02;
        if (k === 'gaze') match = I.shape === 'beams' && near(I.g.a, G2.a) && near(I.g.x, G2.x);
        else if (k === 'ruin') match = I.shape === 'lane' && G2.lanes.some(L => near(L.x, I.g.x) && near(L.w, I.g.w));
        else if (k === 'crossing') match = I.shape === 'lane' && G2.lanes.some(L => near(L.x, I.g.x) && near(L.y, I.g.y) && near(L.a, I.g.a));
        else if (k === 'abyss') match = I.shape === 'outside' && near(I.g.x, G2.x) && near(I.g.r, G2.r);
        else if (k === 'slam') match = I.shape === 'circle' && near(I.g.x, G2.x) && near(I.g.y, G2.y) && near(I.g.r, G2.r);
        else if (k === 'future' || k === 'annihilation') match = I.shape === 'circle' ? G2.sig.some(s2 => near(s2.x, I.g.x) && near(s2.y, I.g.y)) : I.shape === 'field' && I.g.pockets === G2.pockets;
        else if (k === 'revelation') match = I.shape === 'field' && I.g.pockets === G2.pockets; }
      res.impacts[k].match = match; ok(match, `impact of ${k} on its hitbox`, { I, G2 });
      await runF(M, 2.6, hold); }
    // ---- the violet eye-orbs: each pattern, a way through every cast ----
    res.orbs = {};
    for (const p of ['spiral', 'fan', 'ring', 'cross']) { const k0 = await M(() => window.R13_YOG.S.stat.orbs.length); const got = await M(p => window.R13_YOG.test.orbs(p), p);
      await runF(M, 0.6, hold); await snap(`orbs-${p}-tell`); await runF(M, 1.3, hold); await snap(`orbs-${p}-fly`);
      const n1 = await M(() => window.R13_YOG.S.orbs.length); await runF(M, 9, hold, 'S.acts.length === 0 && S.orbs.length === 0');
      const rec = await M(k0 => window.R13_YOG.S.stat.orbs[k0], k0); res.orbs[p] = { got, alive: n1, rec };
      ok(got === p && rec && rec.route && !rec.skipped, `orb wave ${p} cast with a way through`, rec); ok(n1 > 0, `orbs of ${p} in flight`, n1); }
    // ---- an orb that reaches the pet bursts where it struck (the pet stepped into a fan's path) ----
    { const h0 = await M(() => window.R13_YOG.S.stat.orbHits); await M(() => { window.__pp.st.dun.god = false; window.R13_YOG.test.orbs('fan'); });
      const hitOk = await M(async () => { const D = window.__pp.arc.game._dbg, S = window.R13_YOG.S, t0 = performance.now(); while (performance.now() - t0 < 40000) { await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; D.me.inv = 0;
          const q = S.orbs[0]; if (q) { D.me.x = q.x + q.vx * 0.12; D.me.y = q.y + q.vy * 0.12; D.me.vx = D.me.vy = 0; } if (S.stat.orbHits > 0 && S.fx.some(f => f.kind === 'imp' && f.tag === 'orb' && f.t < 0.12)) return true; } return false; });
      await snap('orb-hit'); await M(() => { window.__pp.st.dun.god = true; }); const h1 = await M(() => ({ hits: window.R13_YOG.S.stat.orbHits, dmg: window.R13_YOG.S.stat.hits.orb || 0, imp: window.R13_YOG.S.stat.impacts.filter(i => i.tag === 'orb').slice(-1)[0] }));
      res.orbHit = Object.assign({ before: h0 }, h1); ok(hitOk && h1.hits > h0 && h1.imp, 'an orb on the pet bursts with a visible impact and hurts it', res.orbHit); await runF(M, 6, hold, 'S.acts.length === 0 && S.orbs.length === 0'); }
    res.routeTrials = await M(() => { const o = {}; for (const p of ['spiral', 'fan', 'ring', 'cross']) { let first = 0, n = 12; for (let i = 0; i < n; i++) if (window.R13_YOG.test.route(p, 0).ok) first++; o[p] = `${first}/${n} first draws`; } return o; });
    res.wallRoute = await M(() => window.R13_YOG.test.wallRoute()); ok(res.wallRoute && res.wallRoute.ok === false, 'the way-through check refuses a wall with no gap', res.wallRoute);
    const seq = await M(() => window.R13_YOG.test.pickSeq(80)); res.pickSeq = seq.slice(0, 24).join(' ');
    ok(seq.every((p, i) => !i || p !== seq[i - 1]), 'never the same pattern twice in a row (80 picks)'); ok(new Set(seq).size === 4, 'all four patterns picked');
    // ---- the fight as played (AI on, Phase I, the pet held): waves interleaved, varied, each with its way through ----
    const k1 = await M(() => window.R13_YOG.S.stat.orbs.length); await M(() => { window.R13_YOG.test.noAI(false); window.R13_YOG.test.noOrbs(false); });
    await runF(M, 40, hold); const played = await M(k1 => window.R13_YOG.S.stat.orbs.slice(k1).map(o => ({ pat: o.pat, route: o.route, tries: o.tries, ms: o.ms, hits: o.hits, info: o.info })), k1); await M(() => window.R13_YOG.test.noAI(true));
    res.played = played; const pp = played.map(o => o.pat);
    ok(played.length >= 3, 'orb waves interleaved with its attacks', pp); ok(pp.every((p, i) => !i || p !== pp[i - 1]), 'no consecutive repeat in play', pp); ok(played.every(o => o.route), 'a way through every cast in play', played);
    // ---- a transition: orbs in flight are cleared, no wave during it ----
    await M(() => window.R13_YOG.test.orbs('ring')); await runF(M, 1.8, hold); const inFlight = await M(() => window.R13_YOG.S.orbs.length);
    await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_YOG.S; window.R13_YOG.test.noAI(false); window.R13_YOG.test.setFrac(0.76); D.hitMon(S.m, S.m.maxhp * 0.02); });
    await runF(M, 0.1, hold); const after = await M(() => ({ phase: window.R13_YOG.S.phase, orbs: window.R13_YOG.S.orbs.length, acts: window.R13_YOG.S.acts.map(a => a.kind), clr: window.R13_YOG.S.stat.orbClears.slice(-1)[0] }));
    let maxDuring = 0; for (let i = 0; i < 6; i++) { await runF(M, 0.25, hold); maxDuring = Math.max(maxDuring, await M(() => window.R13_YOG.S.orbs.length + (window.R13_YOG.S.acts.some(a => a.kind === 'orbs') ? 1000 : 0))); }
    res.transition = { inFlight, after, maxDuring }; await snap('transition');
    ok(inFlight > 0 && after.phase === 2 && after.orbs === 0 && !after.acts.includes('orbs') && after.clr && /phase 1 ended/.test(after.clr.why), 'orbs cleared at the phase change', res.transition);
    ok(maxDuring === 0, 'no wave during the transition', maxDuring);
    // ---- the Witnesses' bite: warned, lunged, landed ----
    await M(() => window.R13_YOG.test.noAI(true)); const wb = await runF(M, 12, null, 'S.stat.witBites > 0'); await snap('witness-bite');
    res.witness = await M(() => ({ bites: window.R13_YOG.S.stat.witBites, hits: window.R13_YOG.S.stat.witHits, made: window.R13_YOG.S.wit && window.R13_YOG.S.wit.made })); ok(wb, 'a Witness bit (an impact)', res.witness);
    // ---- the encounter's end: a wave in flight, then it dies: cleared ----
    await M(() => window.R13_YOG.test.killWit()); await runF(M, 0.5, hold); await M(() => window.R13_YOG.test.orbs('fan')); await runF(M, 1.6, hold); const fl2 = await M(() => window.R13_YOG.S.orbs.length);
    await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_YOG.S; S.phase = 5; S.fin = null; window.R13_YOG.test.setFrac(0.005); D.hitMon(S.m, S.m.maxhp * 0.5); }); await runF(M, 0.2, hold);
    res.end = await M(() => { const S = window.R13_YOG.S; return S ? { mode: S.mode, orbs: S.orbs.length, clr: S.stat.orbClears.slice(-1)[0] } : { gone: true }; }); res.end.inFlight = fl2;
    ok(fl2 > 0 && (res.end.gone || (res.end.orbs === 0 && res.end.mode === 'dead')), 'orbs cleared when the encounter ends', res.end);
    await page.close();
  }

  /* ---------------- frame time: the same fight before and after (2D, 390x844) ---------------- */
  if (PART === 'perf' || PART === 'all') {
    const page = await open(false); const M = await into(page);
    await runF(M, 1.5); for (let k = 0; k < 20 && !(await M(() => window.R13_YOG.S && window.R13_YOG.S.mode === 'fight')); k++) await runF(M, 0.6);
    const A = await M(() => window.R13_YOG.S.A), hold = [A.cx + 1.5, A.y1 - 2.5];
    // its own JavaScript per frame (the stage's update with its step, the floor layer, its body and light layers), timed in place: less at the mercy of the machine's load than the frame interval
    const yogMs = async (secs, start) => { await M(() => { const S = window.R13_YOG.S, acc = window.__yacc = { upd: 0, gnd: 0, obj: 0, n: 0 }; const wrap = (o, k, key) => { const f = o[k]; if (typeof f !== 'function' || f.__w) return; const w = function () { const t = performance.now(); try { return f.apply(this, arguments); } finally { window.__yacc[key] += performance.now() - t; } }; w.__w = 1; o[k] = w; };
        wrap(S.modRef, 'update', 'upd'); wrap(S.modRef, 'drawGround', 'gnd'); for (const ob of S.objs) wrap(ob, 'draw', 'obj'); });
      if (start) await M(start); await M(async s => { const acc = window.__yacc, t0 = performance.now(); acc.upd = acc.gnd = acc.obj = 0; acc.n = 0; while (performance.now() - t0 < s * 1000) { await new Promise(r => requestAnimationFrame(r)); acc.n++; const D = window.__pp.arc.game._dbg; if (D.me && !D.me.dead) D.me.hp = D.ST.hp; } }, secs);
      return M(() => { const a = window.__yacc, n = Math.max(1, a.n); return { frames: a.n, upd: +(a.upd / n).toFixed(2), ground: +(a.gnd / n).toFixed(2), layers: +(a.obj / n).toFixed(2), total: +((a.upd + a.gnd + a.obj) / n).toFixed(2) }; }); };
    await runF(M, 2, hold); await runF(M, 12, hold); res.perf = { fight: await M(() => Object.assign(window.PERF.stats(10000), { orbsSeen: window.R13_YOG.S.stat.orbs ? window.R13_YOG.S.stat.orbs.length : 0 })) };
    res.perf.yogFight = await yogMs(10);
    if (!before) { await M(() => { window.R13_YOG.test.noAI(true); window.R13_YOG.test.orbs('ring'); }); await runF(M, 1.2, hold); await M(() => { const S = window.R13_YOG.S; S.acts.push(...[]); }); await runF(M, 3, hold); res.perf.ringWave = await M(() => window.PERF.stats(2800));
      await M(() => window.R13_YOG.test.orbs('cross')); await runF(M, 3.5, hold); res.perf.crossWave = await M(() => window.PERF.stats(3000));
      await runF(M, 6, hold, 'S.acts.length === 0 && S.orbs.length === 0'); res.perf.yogSpiral = await yogMs(3, () => window.R13_YOG.test.orbs('spiral')); res.perf.yogSpiralOrbs = await M(() => window.R13_YOG.S.stat.orbs.slice(-1)[0].shots); }
    console.log('perf', JSON.stringify(res.perf)); await page.close();
  }
  fs.writeFileSync(`${OUT}/${TAG}-result.json`, JSON.stringify({ res, fails, errors }, null, 1));
  console.log(JSON.stringify(res, null, 0).slice(0, 6000)); console.log('FAILS', fails.length, fails); console.log('errors', errors.length, errors.slice(0, 6)); await b.close(); process.exit(fails.length || errors.length ? 1 : 0);
})();
