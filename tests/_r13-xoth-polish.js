// (R13 XO3) Rift 13 · Xoth polish (docs/RIFT13-BRIEF-3.md 4, 5, 6): the model studio (front, side, close-ups), the animation (idle
// and through the gravity flip), every ability's impact frame at its hitbox, the pollen-pearl waves (all four patterns, no repeat,
// a dodge route each cast walked by a bot, the pause in transitions, the clearing at a phase's end), the frame time.
//   HTML=/tmp/x.html OUT=/tmp/xp PART=studio node tests/_r13-xoth-polish.js     (PART: studio | fight | orbs | perf | all; default all)
//   studio: the GPU model on SwiftShader (window.__XOTH_GL = 1); the rest in 2D (window.__R13_GL = 0, __XOTH_GL = 0) unless GL=1.
//   On an older build without the new hooks the studio still runs (its "before" pictures) and the other parts report what is missing.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/xoth-polish'; fs.mkdirSync(OUT, { recursive: true });
  const PART = process.env.PART || 'all', has = p => PART === 'all' || PART.split(',').includes(p), GLON = !!process.env.GL;
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [], res = {}; let fails = 0; const check = (name, ok, info) => { res.checks = res.checks || {}; res.checks[name] = ok ? 'ok' : 'FAIL ' + (info || ''); if (!ok) fails++; };
  const newPage = async (vw, vh, init) => { const page = await b.newPage({ viewport: { width: vw, height: vh } }); page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
    page.on('console', m => { if (/Xoth|GLM|shader/i.test(m.text()) && (m.type() === 'warning' || m.type() === 'error')) errors.push(m.type() + ': ' + m.text().slice(0, 400)); });
    await page.addInitScript(init); await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort()); await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp && window.R13_XOTH_GL, null, { timeout: 240000 }); return page; };

  /* ================= the model studio: front, side, three-quarter back, close-ups; idle frames; the flip's pose ================= */
  if (has('studio')) {
    const page = await newPage(700, 700, () => { window.__XOTH_GL = 1; window.__XOTH_GLHQ = 1; window.__R13_GL = 0; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; });
    const shot = async (name, o) => { const r = await page.evaluate(o => { const W = o.W || 1100, H = o.H || 950, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0E3A3A'); g.addColorStop(0.55, '#1E6A62'); g.addColorStop(1, '#2A8A7A'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        const G = window.R13_XOTH_GL, k = o.k || 40, P = Object.assign({ t: 2 }, o.P || {}); let X0 = W / 2, Y0 = H * 0.78;
        if (o.at) { const a = o.at, yw = o.yaw || 0, cy = Math.cos(yw), sy = Math.sin(yw), x = cy * a[0] + sy * a[1], y = -sy * a[0] + cy * a[1]; X0 = W / 2 - x * k; Y0 = H / 2 - (y * G.GY - a[2] * G.ZK) * k; }
        const t0 = performance.now(); let ok = false, err = null; try { ok = G.studio(c, X0, Y0, k, P, { yaw: o.yaw || 0, bed: o.bed !== false && !o.yaw, cap: o.cap || 2400 }); } catch (e) { err = String(e && e.stack || e).slice(0, 300); }
        const ms = performance.now() - t0;
        try { const F = G.fg(); if (F && !o.yaw && o.light !== false) { const Q = F.begin(c, null); G.light(Q, P, X0, Y0, k, 0, 'air'); F.flush(c); } } catch (e) { err = (err || '') + ' light: ' + e; }
        return { ok, ms: Math.round(ms), err, png: cv.toDataURL('image/png'), info: G.info() }; }, o);
      fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.png.split(',')[1], 'base64')); console.log('studio', name, r.ok, r.ms + 'ms', r.err || '', JSON.stringify({ tris: r.info.tris, items: r.info.items })); return r; };
    const P0 = { t: 2, eye: 1, look: [0, 9, 0.4] };
    res.studio = {};
    res.studio.front = (await shot('s-front', { P: P0 })).info;
    await shot('s-side', { P: P0, yaw: Math.PI / 2, at: [0, 0, 2.6] });
    await shot('s-back34', { P: P0, yaw: Math.PI * 0.8, at: [0, 0, 2.6] });
    await shot('s-close-eye', { P: P0, k: 150, at: [0, 0.9, 2.6], W: 900, H: 700, light: false, bed: false });
    await shot('s-close-wing', { P: P0, k: 95, at: [-3.2, -1.2, 5.2], W: 900, H: 700, light: false, bed: false });
    await shot('s-close-tentacle', { P: P0, k: 100, at: [2.2, 3.6, 1.0], W: 900, H: 700, light: false, bed: false });
    await shot('s-close-rib', { P: Object.assign({}, P0, { ribOpen: [0, 0, 0, 0] }), k: 110, at: [1.6, 1.6, 3.2], W: 900, H: 700, light: false, bed: false });
    await shot('s-open', { P: Object.assign({}, P0, { ribOpen: [1, 1, 1, 1], glow: 0.6 }) });
    // the idle: four frames of its weight shifting between attacks (the fight's own idle pose: sway and lean as the fight sets them)
    for (const [i, t] of [[0, 0.6], [1, 1.6], [2, 2.6], [3, 3.6]]) await shot(`a-idle-${i}`, { P: Object.assign({}, P0, { t, sway: [Math.sin(t * 0.9) * 0.35, Math.cos(t * 0.7) * 0.25, Math.sin(t * 1.3) * 0.1], lean: [Math.sin(t * 0.9) * 0.12, 0.08] }) });
    // the flip: the thread drawn taut to the pet launched overhead, the wings trembling hard, the vines under tension
    for (const [i, u] of [[0, 0.0], [1, 0.35], [2, 0.7], [3, 1.0]]) await shot(`a-flip-${i}`, { P: Object.assign({}, P0, { t: 2 + u, wing: 1, tremor: 1, tension: u < 1 ? 1 : 0.3, pull: Math.sin(Math.PI * u), petLink: { p: [1.2, 5.5, 0.4 + Math.sin(Math.PI * u) * 5.5], k: 1, taut: Math.sin(Math.PI * Math.min(1, u * 1.4)) } }) });
    await page.close();
  }

  /* ================= the fight (2D unless GL=1): abilities' impact frames at the hitbox, the pollen waves, the frame time ================= */
  if (has('fight') || has('orbs') || has('perf')) {
    const page = await newPage(+(process.env.W || 390), +(process.env.H || 844), () => { window.__R13_GL = 0; window.__XOTH_GL = 0; window.__AZA_GL = 0; window.__R13_NOBUDGET = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; });
    const M = (f, a) => page.evaluate(f, a);
    await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; P.riftState().r13 = { run: 1, die: 3, done: '' }; });
    if (GLON) { await M(async () => { window.__XOTH_GL = 1; const G = window.R13_XOTH_GL, cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); G.on(); try { G.studio(c, 32, 40, 3, {}, { fallback: false }); } catch (e) {} window.__XOTH_GL = 0; }); }
    const snap = async n => { if (GLON) { await M(() => { window.__XOTH_GL = 1; }); await M(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))); }
      await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); if (GLON) await M(() => { window.__XOTH_GL = 0; }); };
    const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i);
      for (let k = 0; k < 600; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; await page.waitForTimeout(1000); } await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(400); };
    // game seconds; hold: the pet held there; walk: the pet walked along the wave's dodge route (the bot)
    const run = (secs, hold, walk) => M(async ([s, hold, walk]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (window.__pp.arc.state === 'play' && D.g.t - g0 < s && performance.now() - t0 < s * 20000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; if (walk) { const S = window.R13_XOTH.S, W = S && S.orbs && S.orbs.cast; if (W && W.route) { const p = window.R13_XOTH.test.routeAt(D.g.t); if (p && !D.me.ride) { D.me.x = p.x; D.me.y = p.y; D.me.vx = D.me.vy = 0; } } } else if (hold && !D.me.ride) { D.me.x = hold[0]; D.me.y = hold[1]; D.me.vx = D.me.vy = 0; } } } }, [secs, hold || null, !!walk]);
    await stage(6); await run(1.9);
    const okBoss = await M(() => !!(window.R13_XOTH && window.R13_XOTH.S)); if (!okBoss) { console.log('NO BOSS'); await b.close(); process.exit(1); }
    await M(() => window.R13_XOTH.test.skipIntro()); await run(0.4);
    const C = await M(() => window.R13_XOTH.S.C), hold = [C.x + 1.0, C.y + 4.6];
    const T = await M(() => { const t = window.R13_XOTH.test; return { orbs: typeof t.orbCast === 'function', impacts: !!(window.R13_XOTH.S && window.R13_XOTH.S.stat && window.R13_XOTH.S.stat.impacts) }; });
    res.hooks = T;

    if (has('perf')) {
      // the same scene before and after: phase I, the pet held south of the pearl, the AI running (its attacks, and after: its waves) for 12 s
      const perf = await M(async () => { const D = window.__pp.arc.game._dbg, ts = []; let last = performance.now(); const g0 = D.g.t; while (D.g.t - g0 < 12 && ts.length < 2000) { await new Promise(r => requestAnimationFrame(r)); const n = performance.now(); ts.push(n - last); last = n; if (D.me && !D.me.dead) D.me.hp = D.ST.hp; }
        ts.shift(); ts.sort((a, b) => a - b); const avg = ts.reduce((a, b) => a + b, 0) / ts.length; return { frames: ts.length, avg: +avg.toFixed(2), p50: +ts[Math.floor(ts.length * 0.5)].toFixed(2), p95: +ts[Math.floor(ts.length * 0.95)].toFixed(2), waves: window.R13_XOTH.S.orbs ? window.R13_XOTH.S.orbs.n : 0 }; });
      res.perf = perf; console.log('perf', JSON.stringify(perf));
      // the cost of the boss's own work a frame (its step and its drawing), measured round its hooks
      res.cost = await M(async () => { const S = window.R13_XOTH.S, mod = S.modRef, D = window.__pp.arc.game._dbg; if (!mod) return null; const u0 = mod.update, gr = mod.drawGround; let su = 0, sg = 0, n = 0;
        mod.update = function () { const t = performance.now(); const r = u0.apply(this, arguments); su += performance.now() - t; n++; return r; }; mod.drawGround = function () { const t = performance.now(); const r = gr.apply(this, arguments); sg += performance.now() - t; return r; };
        const g0 = D.g.t; while (D.g.t - g0 < 6) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; } mod.update = u0; mod.drawGround = gr; return { frames: n, updateMs: +(su / n).toFixed(3), groundMs: +(sg / n).toFixed(3) }; });
      console.log('cost', JSON.stringify(res.cost));
    }
    await M(() => window.R13_XOTH.test.noAI(true)); await run(0.5, hold);

    if (has('fight')) {
      // every ability alone, on the lower flower: its warning, the anticipation, the impact frame (at the hitbox), the recovery
      const imp = async (tag, k, tell, flower) => { await M(k => window.R13_XOTH.test.act(k), k); await run(tell * 0.55, hold); await snap(`f${flower}-${tag}-1warn`);
        await run(tell * 0.45 - 0.12, hold); await snap(`f${flower}-${tag}-2antic`); await run(0.2, hold); await snap(`f${flower}-${tag}-3impact`); await run(0.6, hold); await snap(`f${flower}-${tag}-4recover`); await run(1.4, hold); };
      res.impacts = {};
      for (const [k, tell] of [['beats', 1.55], ['thread', 1.5], ['arms', 1.45]]) await imp(k, k, tell, 0);
      // across the canopy: the flip's frames (the thread drawn taut to the pet, the wings trembling), then the upper flower (a ceiling)
      await M(() => { const S = window.R13_XOTH.S, D = window.__pp.arc.game._dbg; window.R13_XOTH.test.setBars(226); window.R13_XOTH.test.expose(5); D.hitMon(S.m, S.barHP * 3, { noCrit: true }); });
      for (let i = 0; i < 5; i++) { await run(0.45); await snap(`flip-${i}`); }
      await run(1.4); await M(() => window.R13_XOTH.test.noAI(true));
      for (const [k, tell] of [['longing', 2.0], ['parting', 1.6], ['thread', 1.4]]) await imp(k, k, tell, 1);
      res.upper = await M(() => { const S = window.R13_XOTH.S; return { flower: S.flower, roll: +window.__pp.arc.game._dbg.g.roll.a.toFixed(2) }; });
      await M(() => { const S = window.R13_XOTH.S, D = window.__pp.arc.game._dbg; window.R13_XOTH.test.setBars(151); window.R13_XOTH.test.expose(5); D.hitMon(S.m, S.barHP * 3, { noCrit: true }); }); await run(3.6); await M(() => window.R13_XOTH.test.noAI(true));
      for (const [k, tell] of [['embrace', 1.95], ['thread+echo', 1.3]]) await imp(k.replace('+', '-'), k, tell, 0);
      await M(() => { const S = window.R13_XOTH.S, D = window.__pp.arc.game._dbg; window.R13_XOTH.test.setBars(61); window.R13_XOTH.test.expose(5); D.hitMon(S.m, S.barHP * 3, { noCrit: true }); }); await run(2.0); await M(() => window.R13_XOTH.test.noAI(true));
      await imp('wave', 'wave', 1.25, 0);
      // the impacts: each blow's own effect laid on its hitbox (the shape and place the damage test used), pollen inside it
      res.impacts = await M(() => { const S = window.R13_XOTH.S; return S.stat.impacts || null; });
      if (res.impacts) { const bad = Object.entries(res.impacts).filter(([k, v]) => !(v.n > 0 && v.inside >= 0.98)); check('impacts on the hitbox', !bad.length, JSON.stringify(bad));
        for (const k of ['beat1', 'beat2', 'thread', 'arms', 'lance', 'parting', 'embrace', 'wave', 'echo']) check('impact ' + k, !!res.impacts[k], 'never shown'); }
      else check('impacts recorded', false, 'no hook (before build)');
    }

    if (has('orbs')) {
      // the pollen pearls: twelve casts forced in a row (each one its own random pattern), then the AI's own; each with a dodge route
      // the bot walks (the pet moved along the route; no pearl may touch it); the pause in the flip; the clearing at a phase's end
      if (!T.orbs) { check('orb waves', false, 'no hook (before build)'); }
      else {
        await M(() => { const S = window.R13_XOTH.S, D = window.__pp.arc.game._dbg; window.R13_XOTH.test.setBars(299); S.phase = 1; });
        const casts = [];
        for (let i = 0; i < 12; i++) { const c0 = await M(() => window.R13_XOTH.test.orbCast()); if (!c0) { casts.push(null); continue; }
          if (i < 4) { await run(c0.tele * 0.6); await snap(`o-${i}-${c0.pat}-tele`); await run(c0.tele * 0.4 + 0.7, null, true); await snap(`o-${i}-${c0.pat}-fire`); }
          const hitsBefore = await M(() => window.R13_XOTH.S.orbs.hits);
          for (let k = 0; k < 80; k++) { const live = await M(() => { const O = window.R13_XOTH.S.orbs; return O.cast || O.live > 0; }); if (!live) break; await run(0.25, null, true); }
          const st = await M(h0 => { const O = window.R13_XOTH.S.orbs; return { hits: O.hits - h0, last: O.last }; }, hitsBefore);
          casts.push(Object.assign({}, c0, { botHits: st.hits })); await run(0.3, hold); }
        res.casts = casts.map(c => c && { pat: c.pat, n: c.count, ms: c.ms, route: c.routeLen, clear: c.clear, tries: c.tries, botHits: c.botHits, hazard: c.hazard, dir: c.dir, v: c.v });
        const pats = casts.filter(Boolean).map(c => c.pat); res.pats = pats;
        check('all four patterns', ['spiral', 'fan', 'ring', 'cross'].every(p => pats.includes(p)), pats.join(','));
        check('no pattern twice in a row', pats.every((p, i) => !i || p !== pats[i - 1]), pats.join(','));
        check('a dodge route every cast', casts.every(c => c && c.routeLen > 0), JSON.stringify(res.casts.map(c => c && c.route)));
        check('the bot on the route is never hit', casts.every(c => c && c.botHits === 0), JSON.stringify(res.casts.map(c => c && c.botHits)));
        // a cast while a hazard is active (the inner heartbeat): its route keeps out of it
        const hz = await M(() => window.R13_XOTH.test.orbCast({ withAct: 'beats' })); res.hazardCast = hz && { pat: hz.pat, route: hz.routeLen, hazard: hz.hazard, routeInHazard: hz.routeInHazard };
        check('route accounts for an active hazard', hz && hz.hazard > 0 && hz.routeInHazard === 0, JSON.stringify(res.hazardCast));
        for (let k = 0; k < 40; k++) { if (!(await M(() => { const S = window.R13_XOTH.S; return S.acts.length || S.orbs.cast || S.orbs.live; }))) break; await run(0.25, null, true); }
        // the pause in a transition: a wave in flight when the phase turns (Phase II's crossing): every pearl gone, none cast in the flip
        await M(() => window.R13_XOTH.test.orbCast()); await run(1.4, null, true); const before = await M(() => window.R13_XOTH.S.orbs.live);
        await M(() => { const S = window.R13_XOTH.S, D = window.__pp.arc.game._dbg; window.R13_XOTH.test.noAI(false); window.R13_XOTH.test.setBars(226); window.R13_XOTH.test.expose(5); D.hitMon(S.m, S.barHP * 3, { noCrit: true }); }); await run(0.2);
        const mid = []; for (let i = 0; i < 8; i++) { mid.push(await M(() => { const S = window.R13_XOTH.S; return { flip: !!S.flip, live: S.orbs.live, cast: !!S.orbs.cast }; })); await run(0.3); }
        res.transition = { before, mid }; await snap('o-flip-cleared');
        check('pearls cleared at the phase end', before > 0 && mid[0].live === 0, JSON.stringify({ before, after: mid[0] }));
        check('no wave in the flip', mid.filter(m => m.flip).every(m => m.live === 0 && !m.cast), JSON.stringify(mid));
        // the AI's own waves between its attacks (Phase II, the upper flower): a while of fighting, the waves counted, the patterns
        await run(3.0); const n0 = await M(() => window.R13_XOTH.S.orbs.n); await run(24, hold); const ai = await M(() => { const O = window.R13_XOTH.S.orbs; return { n: O.n, hist: O.hist.slice(-8), hits: O.hits }; }); res.ai = Object.assign({ n0 }, ai);
        check('the AI interleaves waves', ai.n - n0 >= 2, JSON.stringify(res.ai)); await snap('o-ai-upper');
        // the encounter's end: the pearls cleared
        await M(() => window.R13_XOTH.test.orbCast()); await run(1.3); const pre = await M(() => window.R13_XOTH.S.orbs.live);
        const O = await M(() => { const S = window.R13_XOTH.S, D = window.__pp.arc.game._dbg, O = S.orbs; window.R13_XOTH.test.setBars(1); window.R13_XOTH.test.expose(5); D.hitMon(S.m, S.barHP * 3, { noCrit: true }); return O; });
        await run(0.3); const post = await M(() => { const S = window.R13_XOTH.S; return S ? S.orbs.live : -1; }); res.endClear = { pre, post };
        check('pearls cleared at the encounter end', pre > 0 && post <= 0, JSON.stringify(res.endClear));
      }
    }
    await page.close();
  }
  console.log(JSON.stringify(res, null, 0)); console.log('checks', fails ? fails + ' FAILED' : 'all ok'); console.log('errors', errors.length, errors.slice(0, 8)); await b.close(); process.exit(errors.length || fails ? 1 : 0);
})();
