// (R13 AZA polish) Azathoth, Rift 13 Fear's guardian: the brief part 3 (docs/RIFT13-BRIEF-3.md) sections 4, 5 and 6 for him.
//   PART=studio  the model alone (GPU, the stripped-shader copies): front, side and a close-up of the mouths, BEFORE (HTML_BEFORE)
//                and AFTER (HTML); his idle over four seconds (frames, and the motion in numbers: the body's drift and roll, each
//                tentacle's lag behind it, each mouth's own breathing); the CPU cost of the rig a frame, before and after
//   PART=fight   in his room (2D unless GL=1): every ability's anticipation and impact frames, each impact checked against its own
//                hitbox (the scar / flash geometry is the damage's, the striking mouth over its circle, the pulse's drawn edge at the
//                pet when it hits); the maw's pull before the breath and its recoil after; the orb waves: forced and natural casts,
//                all four patterns, never the same twice running, every cast with a route that a pet at its speed can run (the pet
//                is led along it and no orb touches it, nor a Mawfall circle cast with it), the pause in a phase change and the
//                orbs cleared when a phase ends and when he falls
//   PART=perf    the busiest moment (Phase IV: the hundred of the spring, the catastrophe, and AFTER an orb wave too) at 390x844:
//                frame times BEFORE (HTML_BEFORE) and AFTER (HTML), twice each, interleaved
// HTML=/tmp/aza-new.html HTML_BEFORE=/tmp/aza-base.html SHTML=/tmp/aza-new-s.html SHTML_BEFORE=/tmp/aza-base-s.html OUT=/tmp/azp PART=all node tests/_r13-aza-polish.js
// (SHTML*: test-only copies whose GLM shader keeps only AZ-FEAR-MAT and whose GLM is reachable as window.__GLM for the turned views: the strip script, then `try { window.__GLM = GLM; } catch (e) {}` before `const R13_AZA_GL`)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
const OUT = process.env.OUT || '/tmp/azp', PART = process.env.PART || 'all'; fs.mkdirSync(OUT, { recursive: true });
const checks = []; const ok = (name, v, info) => { checks.push([name, !!v]); console.log((v ? 'ok   ' : 'FAIL ') + name + (info === undefined ? '' : ' ' + JSON.stringify(info))); };
const launch = () => chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const quiet = page => { page.route(/googleapis|gstatic|accounts\.google/, r => r.abort()); };

/* ---------------- the model alone ---------------- */
async function studio(html, tag) {
  const b = await launch(), page = await b.newPage({ viewport: { width: 600, height: 600 } }), errors = []; page.on('pageerror', e => errors.push(e.message)); quiet(page);
  await page.addInitScript(() => { window.__AZA_GL = 1; window.__AZA_GLHQ = 1; });
  await page.goto('file://' + html); await page.waitForFunction(() => window.__pp && window.R13_AZA_GL, null, { timeout: 180000 });
  // one picture: the model at (x, y), k px a tile, turned rot about its body's vertical (the same wrapper round window.__GLM.render for both
  // builds: the items and the light turned, the frame widened by zoom so the turned model fits), crop [x, y, w, h] or null
  const shot = (P, rot, K, crop, name, org) => page.evaluate(([P, rot, K, crop, org]) => { const W = 1100, H = 950, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#120A1C'); g.addColorStop(0.6, '#2A1430'); g.addColorStop(1, '#3A2A26'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#3A3048'; c.fillRect(0, 780, W, 170);
    const G = window.R13_AZA_GL, R0 = window.__GLM.render, pv = G.BODY.c, cz = Math.cos(rot), sz = Math.sin(rot), rv = v => [v[0] * cz - v[1] * sz, v[0] * sz + v[1] * cz, v[2]];
    if (rot) window.__GLM.render = function (w, h, S, items) { const zoom = 0.7; S.cl = [S.cl[0] * zoom, S.cl[1] * zoom, S.cl[2] * zoom, S.cl[3] * zoom]; for (const k of ['lk', 'ls', 'lr']) if (S[k]) S[k] = rv(S[k]);
      if (S.occ) for (let i = 0; i < (S.nocc || 0); i++) { const p = rv([S.occ[i * 4] - pv[0], S.occ[i * 4 + 1] - pv[1], S.occ[i * 4 + 2]]); S.occ[i * 4] = p[0] + pv[0]; S.occ[i * 4 + 1] = p[1] + pv[1]; }
      for (const it of items) { const a = rv(it.R0), bb = rv(it.R1), cc = rv(it.R2), tt = rv([it.T[0] - pv[0], it.T[1] - pv[1], it.T[2]]); it.R0.set(a); it.R1.set(bb); it.R2.set(cc); it.T.set([tt[0] + pv[0], tt[1] + pv[1], tt[2]]); }
      return R0.call(this, w, h, S, items); };
    let ok = false, err = null; const t0 = performance.now(); try { ok = G.studio(c, org ? org[0] : 550, org ? org[1] : 800, K, P); } catch (e) { err = String(e); } finally { window.__GLM.render = R0; }
    const ms = performance.now() - t0; let out = cv; if (crop) { out = document.createElement('canvas'); out.width = crop[2]; out.height = crop[3]; out.getContext('2d').drawImage(cv, crop[0], crop[1], crop[2], crop[3], 0, 0, crop[2], crop[3]); }
    return { ok, err, ms: Math.round(ms), png: out.toDataURL('image/png') }; }, [P, rot, K, crop, org || null]).then(r => { fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.png.split(',')[1], 'base64')); return r; });
  const res = {};
  res.front = await shot({ t: 2 }, 0, 30, [200, 300, 700, 560], `m-${tag}-front`);
  res.side = await shot({ t: 2 }, Math.PI / 2, 30, [200, 300, 700, 560], `m-${tag}-side`);
  res.q34 = await shot({ t: 2 }, -0.7, 30, [200, 300, 700, 560], `m-${tag}-threequarter`);
  // close-ups: the two mouths of the middle tentacles (screen places from the rig's own tips)
  // (the model placed so the mouth's own tip, from the rig, is in the middle of the picture)
  const K2 = 80, tips = await page.evaluate(() => { const G = window.R13_AZA_GL, A = G.anchors({ t: 2 }); return A.tips.map(p => [p[0], p[1] * G.GY - p[2] * G.ZK]); });
  for (const i of [0, 2, 3]) { const [x, y] = tips[i]; res['mouth' + i] = await shot({ t: 2 }, 0, K2, [370, 325, 360, 300], `m-${tag}-mouth${i}`, [550 - x * K2, 475 - y * K2]); }
  // and the maw close (front, bigger)
  res.maw = await shot({ t: 2 }, 0, 60, [250, 150, 600, 520], `m-${tag}-maw`);
  // idle over four seconds: frames, and the motion in numbers
  for (let i = 0; i <= 8; i++) await shot({ t: 10 + i * 0.5 }, 0, 22, [250, 420, 600, 420], `m-${tag}-idle${i}`);
  res.motion = await page.evaluate(() => { const G = window.R13_AZA_GL, has = !!G.probe, N = 400, dt = 0.05, C = [], tips = [], mo = [], roll = [];
    // (still: each tentacle's own sway left out, so what is left of its tip's motion is the body's, as it trails it)
    for (let i = 0; i < N; i++) { const t = 10 + i * dt; if (has) { const p = G.probe({ t }), q = G.probe({ t, still: 1 }); C.push(p.C); tips.push(q.tips); mo.push(p.mouths.map(m => m.open)); roll.push(p.roll); } else { const a = G.anchors({ t }); C.push(a.C); tips.push(a.tips); } }
    const rng = k => { let lo = 1e9, hi = -1e9; for (const c of C) { lo = Math.min(lo, c[k]); hi = Math.max(hi, c[k]); } return +(hi - lo).toFixed(2); };
    // each tentacle's lag: the delay at which its tip's sideways motion best follows the body's (cross-correlation, 0..1.6 s)
    const lag = []; for (let j = 0; j < 8; j++) { let best = -2, bl = 0; const bx = C.map(c => c[0]), tx = tips.map(T => T[j][0]), mb = bx.reduce((a, b) => a + b) / N, mt = tx.reduce((a, b) => a + b) / N;
      for (let L = 0; L <= 32; L++) { let s = 0, sa = 0, sb = 0; for (let i = L; i < N; i++) { const a = bx[i - L] - mb, b = tx[i] - mt; s += a * b; sa += a * a; sb += b * b; } const r = s / Math.sqrt(sa * sb + 1e-12); if (r > best) { best = r; bl = L * dt; } } lag.push([+bl.toFixed(2), +best.toFixed(2)]); }
    // the mouths' independence: correlation between their openings (low: each on its own)
    let mc = null; if (mo.length) { let s = 0, n = 0; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) { const xa = mo.map(r => r[a]), xb = mo.map(r => r[b]), ma = xa.reduce((p, q) => p + q) / N, mb2 = xb.reduce((p, q) => p + q) / N; let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < N; i++) { sab += (xa[i] - ma) * (xb[i] - mb2); saa += (xa[i] - ma) ** 2; sbb += (xb[i] - mb2) ** 2; } s += Math.abs(sab / Math.sqrt(saa * sbb + 1e-12)); n++; } mc = +(s / n).toFixed(2); }
    const mr = mo.length ? mo[0].map((_, j) => { let lo = 9, hi = -9; for (const r of mo) { lo = Math.min(lo, r[j]); hi = Math.max(hi, r[j]); } return +(hi - lo).toFixed(2); }) : null;
    return { probe: has, bodyRange: { x: rng(0), y: rng(1), z: rng(2) }, rollRange: roll.length ? +((Math.max(...roll) - Math.min(...roll)) * 180 / Math.PI).toFixed(1) : null, tipLag: lag, mouthCorr: mc, mouthRange: mr }; });
  // the rig's CPU a frame (the living grids rewritten, the rigid parts placed, the pass laid out): draw() with the GPU's render
  // stubbed out, 40 frames (the phone's GPU work is not measurable here)
  res.cpu = await page.evaluate(() => { const G = window.R13_AZA_GL, R0 = window.__GLM.render; window.__GLM.render = () => null;
    const cv = document.createElement('canvas'); cv.width = 800; cv.height = 700; const c = cv.getContext('2d'); const ts = []; for (let i = 0; i < 41; i++) { const t0 = performance.now(); G.draw(c, { t: 3 + i * 0.1, tent: [] }, 400, 600, 22); if (i) ts.push(performance.now() - t0); }
    window.__GLM.render = R0; ts.sort((a, b) => a - b); const info = G.info(); return { cpuMs: +(ts.reduce((a, b) => a + b) / ts.length).toFixed(2), p50: +ts[20].toFixed(2), tris: info.tris, items: info.items }; });
  console.log(tag, 'studio', JSON.stringify({ motion: res.motion, cpu: res.cpu, ok: Object.keys(res).filter(k => res[k] && res[k].ok === false) }), errors.slice(0, 4));
  await b.close(); return { res, errors };
}

/* ---------------- the fight ---------------- */
async function boot(html, gl) {
  const b = await launch(), page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }), errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' && /Azathoth/.test(m.text())) errors.push('warn: ' + m.text()); }); quiet(page);
  await page.addInitScript(gl => { window.__R13_GL = 0; window.__AZA_GL = 0; window.__R13_NOBUDGET = 1; window.__AZA_SNAPGL = gl; }, !!gl);
  await page.goto('file://' + html); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 1, die: 1, done: '' }; });
  await M(() => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = 5; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', 5); });
  for (let k = 0; k < 600; k++) { if ((await M(() => window.__pp.arc.state)) === 'ready') break; if (errors.length) break; await page.waitForTimeout(1000); }
  await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(400);
  // game seconds (hold: [x, y], or 'route': led along the orb wave's route; the pet's health topped up). until: stop early when it returns true
  const run = (secs, hold, until) => M(async ([s, hold, until]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(), U = until ? new Function('S', 'T', 'return (' + until + ')') : null;
    while (window.__pp.arc.state === 'play' && D.g.t - g0 < s && performance.now() - t0 < s * 30000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; const h = hold === 'route' ? window.R13_AZA.test.routePos() : hold; if (h) { D.me.x = h[0]; D.me.y = h[1]; D.me.vx = D.me.vy = 0; } }
      if (U && U(window.R13_AZA.S, window.R13_AZA.test)) return true; } return false; }, [secs, hold || null, until || null]);
  const snap = async n => { if (gl) { await M(() => { window.__AZA_GL = 1; }); await M(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))); }
    await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); if (gl) await M(() => { window.__AZA_GL = 0; }); };
  return { b, page, M, run, snap, errors };
}
async function fight(html, gl) {
  const { b, M, run, snap, errors } = await boot(html, gl), T = () => M(() => window.R13_AZA.test), A = f => M(f);
  await run(2); const C = await M(() => window.R13_AZA.S.C), hold = [C.x + 1.2, C.y + 3.2];
  await M(() => window.R13_AZA.test.skipIntro()); await run(1.5, hold); await M(() => window.R13_AZA.test.noAI(true)); await run(0.5, hold);
  const res = {};
  // ---- §4: every ability: its anticipation and its impact, each impact against its hitbox ----
  const imp0 = async () => (await M(() => window.R13_AZA.test.imp().length));
  const ability = async (kind, holdAt, prep, label) => { const nm = label || kind; const n0 = await imp0(); if (prep) await M(prep);
    await M(k => window.R13_AZA.test.act(k), kind);
    // anticipation: a little before the blow (its tell nearly run)
    await run(4, holdAt, `S.acts.some(a => a.kind === '${kind}' && a.tell != null && a.t >= a.tell - 0.22) || S.acts.some(a => a.kind === 'maw' && a.list && a.t >= a.list[0].at - 0.22)`);
    const pose = await M(() => { const p = window.R13_AZA.test.pose(); return { pull: +p.pull.toFixed(2), lean: +p.lean.toFixed(2), recoil: +p.recoil.toFixed(2), inhale: +p.inhale.toFixed(2), tents: p.tent.filter(a => a.k > 0.5).map(a => [a.mode, +(a.q ? a.q[2] : 0).toFixed(1)]) }; });
    await snap(`f-${nm}-1-anticipation`);
    await run(4, holdAt, `window.R13_AZA.test.imp().length > ${n0}`);
    // (its recoil a quarter second on, and what lies on the floor, read before the picture: a GPU picture takes game time)
    // (the recoil's peak over the next half second: a damped swing, so one instant could fall on its back swing)
    const after = await M(async () => { const D = window.__pp.arc.game._dbg, g0 = D.g.t; let pk = 0, pull = 1; while (D.g.t - g0 < 0.5) { await new Promise(r => requestAnimationFrame(r)); const p = window.R13_AZA.test.pose(); if (Math.abs(p.recoil) > Math.abs(pk)) pk = p.recoil; pull = Math.min(pull, p.pull); } return { recoil: +pk.toFixed(2), pull: +pull.toFixed(2) }; });
    const fx = await M(() => window.R13_AZA.test.fxCount());
    await snap(`f-${nm}-2-impact`); await run(0.7, holdAt); await snap(`f-${nm}-3-recovery`);
    await run(1.8, holdAt); const list = await M(n0 => window.R13_AZA.test.imp().slice(n0), n0);
    return { pose, after, fx, imp: list }; };
  const near = (a, b, e) => Math.abs(a - b) <= (e == null ? 1e-6 : e);
  // Hollow Breath (the pet in its cone)
  let r = await ability('breath', hold); res.breath = { pose: r.pose, after: r.after, fx: r.fx };
  { const I = r.imp.find(q => q.kind === 'breath'); ok('breath: impact laid on its own cone', I && ['x', 'y', 'a', 'len', 'spread'].every(k => near(I.fx[k], I.hit[k])), I); ok('breath: the maw pulls back before it fires', r.pose.pull > 0.5, r.pose); ok('breath: it recoils after', r.after.recoil > 0.15 || r.after.recoil < -0.15, r.after); ok('breath: shards and a scar left', r.fx.chips > 5 && r.fx.marks >= 1, r.fx); }
  // Mawfall (circles round the pet; every mouth over its circle when it bites)
  r = await ability('maw', hold); res.maw = { pose: r.pose, fx: r.fx };
  { const L = r.imp.filter(q => q.kind === 'maw'); ok('maw: every impact on its circle', L.length >= 3 && L.every(I => near(I.fx.x, I.hit.x) && near(I.fx.r, I.hit.r)), L.length); const dd = L.map(I => I.tip ? +Math.hypot(I.tip[0] - I.hit.x, I.tip[1] - I.hit.y).toFixed(2) : null); ok('maw: each striking mouth lands inside its circle', dd.every(d => d != null && d < 1.45), dd);
    ok('maw: the mouth rears over its circle first', r.pose.tents.some(([m, z]) => m === 'strike' && z > 0.3), r.pose.tents); }
  // Ravenous Spiral
  r = await ability('spiral', hold); res.spiral = { pose: r.pose, fx: r.fx };
  { const L = r.imp.filter(q => q.kind === 'spiral'); ok('spiral: the gouge is its swept band', L.length >= 1 && L.every(I => near(I.fx.r0, I.hit.r0) && near(I.fx.r1, I.hit.r1) && near(I.fx.a0, I.hit.a0) && near(I.fx.a1, I.hit.a1)), L);
    const da = L.map(I => I.tip ? +Math.abs(Math.atan2(Math.sin(Math.atan2(I.tip[1] - I.hit.oy, I.tip[0] - I.hit.ox) - I.hit.a0), Math.cos(Math.atan2(I.tip[1] - I.hit.oy, I.tip[0] - I.hit.ox) - I.hit.a0))).toFixed(2) : null); ok('spiral: the tentacle starts its sweep at the arc\'s start', da.every(d => d != null && d < 0.45), da);
    ok('spiral: wound back before it sweeps', r.pose.tents.some(([m]) => m === 'wind'), r.pose.tents); }
  // Chaos Pulse, travelling (the pet 4 tiles out: the drawn edge at the pet when it hits)
  const holdP = await M(() => { const S = window.R13_AZA.S; return [S.m.x + 0.5, S.m.y + 5.8]; });
  r = await ability('pulse', holdP, () => { window.R13_AZA.S.pick = 2; }); res.pulse = { pose: r.pose, fx: r.fx };
  { const I = r.imp.find(q => q.kind === 'pulse'); ok('pulse: its drawn edge is the hit\'s, at the pet', I && near(I.fx.r, I.hit.r) && Math.abs(I.d - I.hit.r) < I.hit.thick / 2 + 0.5, I); ok('pulse: the mass clenches before it', r.pose.pull > 0.2, r.pose); }
  // Chaos Pulse, the outer cliff
  r = await ability('pulse', hold, () => { window.R13_AZA.S.pick = 1; }, 'outer'); { const I = r.imp.find(q => q.kind === 'outer'); ok('outer: its burst is the marked ground', I && near(I.fx.safe, I.hit.safe), I); }
  // Life Siphon (the mouth over its circle)
  r = await ability('siphon', hold); res.siphon = { pose: r.pose, fx: r.fx };
  { const I = r.imp.find(q => q.kind === 'siphon'); ok('siphon: its beat on its own circle, the mouth over it', I && near(I.fx.r, I.hit.r) && I.tip && Math.hypot(I.tip[0] - I.hit.x, I.tip[1] - I.hit.y) < I.hit.r, I); }
  // ---- the bound pair's bites (Phase II) ----
  await M(() => window.R13_AZA.test.setBars(226)); await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S; D.hitMon(S.m, S.barHP * 3); }); await run(2.5, hold);
  { const n0 = await imp0(); const pc = await M(() => { const S = window.R13_AZA.S; return S.pair.list.map(p => [p.m.x, p.m.y]); });
    await run(8, [pc[0][0] + 1.4, pc[0][1] + 0.6], `S.pair.list.some(p => p.bite && p.bite.t > 0.5)`); await snap('f-pair-1-anticipation');
    await run(4, [pc[0][0] + 1.4, pc[0][1] + 0.6], `window.R13_AZA.test.imp().length > ${n0}`); await snap('f-pair-2-impact');
    const L = await M(n0 => window.R13_AZA.test.imp().slice(n0).filter(q => q.kind === 'pair'), n0); ok('pair: a bite cracks its own circle', L.length >= 1 && L.every(I => near(I.fx.r, I.hit.r) && near(I.fx.x, I.hit.x)), L.length); }
  await M(() => window.R13_AZA.test.killPair()); await run(1.5, hold);
  // ---- §6: the orb waves ----
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S; window.R13_AZA.test.setBars(151); D.hitMon(S.m, S.barHP * 2); }); await run(4, hold);
  const forced = [];
  const wave = async (pat, over, shotName) => { const g0 = await M(() => window.R13_AZA.S.orbGeo), n0 = await imp0(); const w = await M(([p, o]) => window.R13_AZA.test.orbs(p, o), [pat, over || null]); if (!w) return { pat, none: true };
    const info0 = await M(() => window.R13_AZA.test.orbInfo().act);
    if (shotName) { await run(3, 'route', `S.acts.some(a => a.kind === 'orbs' && a.t > a.tell - 0.3)`); await snap(shotName + '-tell'); await run(3, 'route', `S.acts.some(a => a.kind === 'orbs' && a.t > a.tell + 0.9)`); await snap(shotName + '-flight'); }
    await run(12, 'route', `!S.acts.some(a => a.kind === 'orbs') && window.R13_AZA.test.fxCount().orbs === 0`);
    const g1 = await M(() => window.R13_AZA.S.orbGeo), L = await M(n0 => window.R13_AZA.test.imp().slice(n0).filter(q => q.kind === 'maw'), n0), log = await M(() => { const l = window.R13_AZA.test.orbInfo().log; return l[l.length - 1]; });
    return { pat: w.pat, n: w.n, hits: g1 - g0, mawHit: L.filter(I => I.inside).length, mawN: L.length, carved: log.carved, tries: log.tries, ms: log.ms, route: info0 && info0.route ? { run: +Math.hypot(info0.route.Q.x - info0.route.P0.x, info0.route.Q.y - info0.route.P0.y).toFixed(1), vp: +info0.route.vp.toFixed(2) } : null, info: log.info }; };
  for (const p of ['spiral', 'fans', 'rings', 'cross']) forced.push(await wave(p, null, `f-orbs-${p}`));
  for (let i = 0; i < 6; i++) forced.push(await wave(null, i % 2 ? 'maw' : null, i === 1 ? 'f-orbs-over-maw' : null));
  res.forced = forced; console.log('forced waves', JSON.stringify(forced));
  ok('orbs: every forced cast has a route the pet ran untouched', forced.every(w => !w.none && w.hits === 0 && w.route), forced.map(w => [w.pat, w.hits, w.route && w.route.run]));
  ok('orbs: the Mawfall cast with a wave never lands on the route', forced.every(w => w.mawHit === 0), forced.map(w => [w.mawN, w.mawHit]));
  const seqF = forced.map(w => w.pat); ok('orbs: from the bag, never the same pattern twice running', seqF.slice(4).every((p, i, a) => i === 0 || p !== a[i - 1]), seqF);
  // natural casts: his own choice over 70 s of Phase III (AI on), the pet led along each wave's route, else waiting at the side
  await M(() => { window.R13_AZA.test.noAI(false); window.R13_AZA.test.orbSince(1); });
  const nat0 = await M(() => window.R13_AZA.test.orbInfo().log.length), geo0 = await M(() => window.R13_AZA.S.orbGeo);
  await M(async ([C]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < 70 && performance.now() - t0 < 70 * 30000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; const S = window.R13_AZA.S; if (S.phase !== 3) S.m.hp = Math.max(S.m.hp, 60 * S.barHP); const h = window.R13_AZA.test.routePos(); if (h) { D.me.x = h[0]; D.me.y = h[1]; D.me.vx = D.me.vy = 0; } } } }, [C]);
  const nat = await M(n => window.R13_AZA.test.orbInfo().log.slice(n), nat0), geo1 = await M(() => window.R13_AZA.S.orbGeo); res.natural = nat.map(l => [l.pat, l.n, l.carved, l.over]);
  console.log('natural waves', JSON.stringify(res.natural), 'orb touches on the routes', geo1 - geo0);
  const seqN = nat.filter(l => !l.skipped).map(l => l.pat); ok('orbs: natural casts interleaved (several in 70 s)', seqN.length >= 3, seqN); ok('orbs: natural casts never repeat a pattern twice running', seqN.every((p, i) => i === 0 || p !== seqN[i - 1]), seqN);
  ok('orbs: natural casts: the pet on its route was never touched', geo1 - geo0 === 0, geo1 - geo0);
  const allPats = new Set(seqF.concat(seqN)); ok('orbs: all four patterns occur', ['spiral', 'fans', 'rings', 'cross'].every(p => allPats.has(p)), [...allPats]);
  // the pause in a phase change: a wave in flight, then Phase IV: every orb cleared at once, no wave while it begins
  await M(() => window.R13_AZA.test.noAI(true)); await M(() => window.R13_AZA.test.orbs('rings')); await run(3, 'route', `window.R13_AZA.test.fxCount().orbs > 5`); await snap('f-orbs-before-phase-end');
  const pre = await M(() => window.R13_AZA.test.fxCount().orbs);
  await M(() => { window.R13_AZA.test.noAI(false); const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S; window.R13_AZA.test.setBars(46); D.hitMon(S.m, S.barHP * 2); S.orbSince = 9; }); await run(0.15, hold);
  const post = await M(() => ({ orbs: window.R13_AZA.test.fxCount().orbs, phase: window.R13_AZA.S.phase, hold: window.R13_AZA.S.orbHold })); await snap('f-orbs-after-phase-end');
  let waveIn = false; for (let i = 0; i < 6; i++) { await run(0.45, hold); const q = await M(() => ({ a: window.R13_AZA.S.acts.some(a => a.kind === 'orbs'), h: window.R13_AZA.S.orbHold })); if (q.a && q.h > 0) waveIn = true; }
  ok('orbs: cleared when the phase ends', pre > 5 && post.orbs === 0 && post.phase === 4, { pre, post }); ok('orbs: no wave while the phase begins', post.hold > 2.5 && !waveIn, post);
  // the encounter's end: a wave in flight when he falls
  // (Phase V first: its hold run out; then a wave in flight when he falls)
  await M(() => { window.R13_AZA.test.noAI(true); window.R13_AZA.test.killSpring(); }); await run(1, hold); await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S; window.R13_AZA.test.setBars(31); D.hitMon(S.m, S.barHP * 2); }); await run(3.6, hold);
  await M(() => window.R13_AZA.test.orbs('spiral')); await run(3, 'route', `window.R13_AZA.test.fxCount().orbs > 5`); await snap('f-orbs-phase5');
  const pre2 = await M(() => window.R13_AZA.test.fxCount().orbs);
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S; window.R13_AZA.test.setBars(1); D.hitMon(S.m, S.barHP * 3); }); await run(0.3, hold);
  const post2 = await M(() => ({ orbs: window.R13_AZA.test.fxCount().orbs, mode: window.R13_AZA.S && window.R13_AZA.S.mode })); ok('orbs: cleared when he falls', pre2 > 5 && post2.orbs === 0 && post2.mode === 'dead', { pre2, post2 });
  for (let k = 0; k < 40 && (await M(() => window.__pp.arc.state)) === 'play'; k++) await new Promise(r => setTimeout(r, 500));
  res.end = await M(() => ({ S: !!window.R13_AZA.S, state: window.__pp.arc.state, done: window.__pp.riftState().r13.done, fx: window.R13_AZA.test.fxCount() }));
  ok('the encounter ends cleanly (no orbs, chips or scars left)', !res.end.S && res.end.fx.orbs === 0 && res.end.fx.chips === 0 && res.end.fx.marks === 0, res.end);
  ok('fight: no page errors', errors.length === 0, errors.slice(0, 4));
  await b.close(); return res;
}

/* ---------------- the busiest moment's frame times ---------------- */
async function perf(html, withOrbs, tag) {
  const { b, M, run, snap, errors } = await boot(html, false); await run(2); const C = await M(() => window.R13_AZA.S.C), hold = [C.x + 1.2, C.y + 3.2];
  await M(() => window.R13_AZA.test.skipIntro()); await run(1.5, hold); await M(() => window.R13_AZA.test.noAI(true));
  const hit = n => M(n => { const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S; window.R13_AZA.test.setBars(n); D.hitMon(S.m, S.barHP * 2); }, n);
  await hit(226); await run(1, hold); await M(() => window.R13_AZA.test.killPair()); await run(1, hold); await hit(151); await run(1, hold);
  await hit(46); await run(6, hold);   // (Phase IV: its hundred climbing out of the spring)
  const mons = await M(() => window.__pp.arc.game._dbg.mons.filter(m => !m.dead).length);
  // the catastrophe (and an orb wave over it, AFTER), measured for 4 s
  await M(w => { const T = window.R13_AZA.test; T.combo('cata'); if (w && T.orbs) { const S = window.R13_AZA.S; S.orbHold = 0; const A = S.acts.slice(); T.orbs('spiral'); for (const a of A) { a.dead = false; S.acts.push(a); } } }, withOrbs);
  await run(0.6, hold);
  const ft = await M(async () => { const D = window.__pp.arc.game._dbg, ts = []; let last = performance.now(); const g0 = D.g.t; while (D.g.t - g0 < 4) { await new Promise(r => requestAnimationFrame(r)); const n = performance.now(); ts.push(n - last); last = n; D.me.hp = D.ST.hp; }
    ts.sort((a, b) => a - b); const mean = ts.reduce((a, b) => a + b) / ts.length; return { n: ts.length, mean: +mean.toFixed(1), p50: +ts[Math.floor(ts.length / 2)].toFixed(1), p95: +ts[Math.floor(ts.length * 0.95)].toFixed(1), orbs: window.R13_AZA.test.fxCount ? window.R13_AZA.test.fxCount() : null }; });
  await snap(`p-${tag}-busiest`); console.log(tag, 'busiest', mons, 'monsters', JSON.stringify(ft), errors.slice(0, 3)); await b.close(); return { mons, ft };
}

(async () => {
  const out = {};
  if (PART === 'studio' || PART === 'all') { if (process.env.SHTML_BEFORE) out.studioBefore = (await studio(process.env.SHTML_BEFORE, 'before')).res; out.studioAfter = (await studio(process.env.SHTML || process.env.HTML, 'after')).res;
    const m = out.studioAfter.motion; ok('model: the body drifts with weight (sideways and up and down)', m.bodyRange.x > 0.5 && m.bodyRange.z > 0.4, m.bodyRange); ok('model: it rolls into its drift', m.rollRange > 3, m.rollRange);
    const lags = m.tipLag.map(l => l[0]); ok('model: the tentacles trail the body, each at its own lag', lags.every(l => l > 0.15) && new Set(lags.map(l => Math.round(l * 10))).size >= 4, m.tipLag); ok('model: the mouths flex independently', m.mouthCorr != null && m.mouthCorr < 0.45 && m.mouthRange.every(r => r > 0.2), { corr: m.mouthCorr, range: m.mouthRange });
    if (out.studioBefore) console.log('motion before', JSON.stringify(out.studioBefore.motion), 'cpu before', JSON.stringify(out.studioBefore.cpu), 'after', JSON.stringify(out.studioAfter.cpu)); }
  if (PART === 'fight' || PART === 'all') out.fight = await fight(process.env.HTML, !!process.env.GL);
  if (PART === 'perf' || PART === 'all') { out.perf = []; for (let i = 0; i < 2; i++) { if (process.env.HTML_BEFORE) out.perf.push(['before', await perf(process.env.HTML_BEFORE, false, 'before' + i)]); out.perf.push(['after', await perf(process.env.HTML, true, 'after' + i)]); }
    console.log('perf', JSON.stringify(out.perf)); }
  const bad = checks.filter(c => !c[1]); console.log(`checks ${checks.length - bad.length}/${checks.length}`, bad.map(c => c[0])); process.exit(bad.length ? 1 : 0);
})();
