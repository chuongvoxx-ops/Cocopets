// (v484 XU) Ulthess, the Widow of Worlds (Rift 12, stage 3): the fight's rules, played headless on the real stage.
// Her wake; THREADS BETWEEN WORLDS (a two-second warning, the ends never move once down, on the lane struck / off it not); THE ORBITAL
// STEP (four numbered sectors, never more than two armed, the first struck where the pet stood, the safe middle); BORROWED SEASON (the
// four patterns, each alone before any overload carries one); THE FEEDING CYCLE (the output and the consumer, a wrong ring named and
// never punished and the clock pushed back, the right ring's channel pausing when left, the drain: an eight-second stagger at x1.6,
// the world dimmed; an overload left to run out: the heavy pattern, no health given back); half health (the cage opens; the Echo: "1"
// then "2" at the same ring, the thread laid beside it never across it); her death (the bridge, the opening, the stage won); no page
// errors; (GL=1) her buffers given back after leaving. v486 ZU: her numbers (x3 / x1.4, every blow's factor), her four direct
// strikes (the spear, the snap, the pounce, a world flung): lit before they strike, her body doing it, a still pet struck, a pet that
// steps out untouched; none alive while an overload is live.
// usage: HTML=test-xu.html /home/claude/work/slot.sh node tests/_xu-fight.js   env: GL=1 (the GPU path on SwiftShader), SHOTS=dir
const { open } = require('/home/claude/work/xc/enter.js');
const path = require('path'), fs = require('fs');
let fails = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) fails++; };
const PRE = `const D = window.__pp.arc.game._dbg, b = D.g.boss, FX = D.FD.FX, M = FX.mem, me = D.me, C = M.C, F = M.F, R = 19;
  const frame = () => new Promise(r => requestAnimationFrame(r));
  const clock = secs => { const g0 = D.g.t, w0 = performance.now(); return () => D.g.t - g0 < secs && performance.now() - w0 < secs * 6000; };
  const hold = () => { me.hp = D.ST.hp; me.mp = 999; };
  const pin = (x, y) => { me.x = x; me.y = y; me.vx = me.vy = 0; me.dodge = null; me.push = null; me.leap = null; };
  const idle = async secs => { const go = clock(secs || 20); while (go()) { if (b.act === 'idle' && !(b.stunT > 0) && !M.tells.length && !F.live()) return true; await frame(); hold(); } return false; };
  const force = async k => { await idle(25); M.nextAct = k; M.wait = 0; b.actT = 1; const go = clock(3); while (go()) { if (b.act !== 'idle') return true; await frame(); hold(); } return false; };
  const mid = { x: C.x, y: C.y + 1.5 };`;
(async () => {
  const gl = process.env.GL === '1', T = await open({ html: process.env.HTML, gl: gl ? true : false }); const { page, errors } = T, SH = process.env.SHOTS ? path.resolve(process.env.SHOTS) : null; if (SH) fs.mkdirSync(SH, { recursive: true });
  page.setDefaultTimeout(3600000);
  const ev = (body, arg) => page.evaluate(([body, arg]) => (new Function('arg', 'return (async () => {' + body + '})()'))(arg), [PRE + body, arg]);
  const shot = async n => { if (SH) await T.shot(path.join(SH, n + '.png')); };
  if (gl) await T.M(() => { window.__AUR_GL = 1; window.__AUR_GLHQ = 1; });
  await T.stage(5);   // v485 YC: Ulthess is stage 5 of the nine (was 3)
  await page.waitForFunction(() => { const D = window.__pp.arc.game._dbg; return D.g.boss && D.FD && D.FD.FX.mem.stat; }, null, { timeout: 600000 });
  // (the test keeps the pet from killing her by itself: it holds its attacks; her health is set by hand)
  await T.M(() => { const D = window.__pp.arc.game._dbg; D.me.noAtk = true; });
  let r = await ev(`const go = clock(12); while (go()) { if (b.act === 'idle') break; await frame(); hold(); } return { id: b.fiend, act: b.act, R: FX.C.R, py: F.pylons.map(p => [p.w, +(p.x - C.x).toFixed(1), +(p.y - C.y).toFixed(1)]), legs: M.legs.length, th: M.th, parts: Object.keys(D.FD.S.partsMap || {}).length, phases: D.FD.S.phases, props: D.FD.S.props.length, hp: b.hp > 0 };`);
  ok(r.id === 'ulthess' && r.act === 'idle' && r.R === 19, `Ulthess wakes on the 38-metre disc (${r.id}, ${r.act}, R ${r.R})`);
  ok(r.py.length === 4 && r.py[0][0] === 'cinder' && r.py[0][2] < -6 && r.py[1][0] === 'tide' && r.py[1][1] > 6 && r.py[2][0] === 'prism' && r.py[2][2] > 6 && r.py[3][0] === 'seed' && r.py[3][1] < -6 && r.props === 4, 'four fixed pylons: Cinder N, Tide E, Prism S, Seed W ' + JSON.stringify(r.py));
  ok(r.legs === 8 && r.phases === 2, 'eight legs, two phases');
  r = await ev(`pin(mid.x, mid.y); await idle(8); const go = clock(1); while (go()) { await frame(); hold(); } return { parts: Object.values(D.FD.S.partsMap || {}).filter(o => o && !o.dead).length, hx: b.x - C.x, hy: b.y - C.y, low: M.low };`);
  ok(r.parts >= 6 && Math.hypot(r.hx, r.hy) < 16 && Math.hypot(r.hx, r.hy) > 12, `her head and two front joints are in reach inside the rim (${r.parts} hit proxies, head ${Math.hypot(r.hx, r.hy).toFixed(1)} from the centre)`);
  await shot('idle');

  /* ---- Threads Between Worlds ---- */
  r = await ev(`pin(C.x + 4, C.y + 9.6); hold(); const h0 = M.stat.threadHit; await force('thread'); let Th = null, s = null, ends = null, moved = 0, warn = 0, t0 = null; const go = clock(12);
    while (go()) { pin(C.x + 4, C.y + 9.6); hold(); Th = M.thread; if (Th && Th.tellS && !s) { s = Th.tellS; ends = [s.x0, s.y0, s.x1, s.y1]; warn = s.T; t0 = D.g.t; } if (s && !s.done) moved = Math.max(moved, Math.abs(s.x0 - ends[0]) + Math.abs(s.y0 - ends[1]) + Math.abs(s.x1 - ends[2]) + Math.abs(s.y1 - ends[3])); if (s && s.done) break; await frame(); }
    const far = M.legs.filter(l => l.k === 3).map(l => l.far ? [l.far.x, l.far.y] : null);
    return { seen: !!s, warn, took: t0 ? D.g.t - t0 : 0, moved, hit: M.stat.threadHit - h0, onRim: ends ? [Math.hypot(ends[0] - C.x, ends[1] - C.y), Math.hypot(ends[2] - C.x, ends[3] - C.y)] : null, legsAt: far && ends ? far.map(f => f ? Math.min(Math.hypot(f[0] - ends[0], f[1] - ends[1]), Math.hypot(f[0] - ends[2], f[1] - ends[3])) : 9) : null };`);
  ok(r.seen && r.warn >= 1.99 && r.took >= 1.9, `a thread: its lane is warned for ${r.warn.toFixed(2)} s (>= 2)`);
  ok(r.moved < 1e-6 && r.onRim && r.onRim.every(d => Math.abs(d - 18.1) < 0.3) && r.legsAt.every(d => d < 0.2), 'its two ends are far leg tips on the rim and never move once down');
  ok(r.hit === 1, 'the pet on the lane is cut');
  r = await ev(`await idle(20); const h0 = M.stat.threadHit; pin(mid.x, mid.y); await force('thread'); let s = null; const go = clock(12);
    while (go()) { hold(); const Th = M.thread; if (Th && Th.tellS && !s) { s = Th.tellS; const dx = s.x1 - s.x0, dy = s.y1 - s.y0, L = Math.hypot(dx, dy); pin(me.x - dy / L * 3, me.y + dx / L * 3); } if (s && s.done) break; await frame(); } return { hit: M.stat.threadHit - h0, seen: !!s };`);
  ok(r.seen && r.hit === 0, 'three tiles off the lane: untouched');

  /* ---- The Orbital Step ---- */
  r = await ev(`await idle(20); const p0 = [C.x + 13, C.y]; pin(p0[0], p0[1]); const h0 = M.stat.sectorHit; await force('step'); let maxArmed = 0, order = [], first = null, hitFirst = 0, safeBehind = true, n = 0; const go = clock(16);
    while (go()) { hold(); const St = M.step; if (!St) { if (n) break; await frame(); continue; } n = St.list.length; const armed = St.list.filter(q => !q.s.done && q.s.t >= q.s.arm).length; maxArmed = Math.max(maxArmed, armed);
      for (const q of St.list) if (q.s.done && !order.includes(q.s.n)) { order.push(q.s.n); if (q.s.n === 1) { hitFirst = M.stat.sectorHit - h0; first = q; } }
      if (!first) pin(p0[0], p0[1]); else pin(C.x + Math.cos(first.a) * 13, C.y + Math.sin(first.a) * 13);   // (after "1" has struck: stand behind it)
      await frame(); }
    return { n, maxArmed, order, hitFirst, later: M.stat.sectorHit - h0 - hitFirst, firstQ: first ? first.q : -1, numbers: n ? [1, 2, 3, 4].every(k => order.includes(k)) : false };`);
  ok(r.n === 4 && r.numbers && r.order.join('') === '1234', 'the Orbital Step: four numbered sectors struck in their order ' + r.order.join(' '));
  ok(r.maxArmed <= 2 && r.maxArmed >= 1, `never more than two armed at a time (most: ${r.maxArmed})`);
  ok(r.hitFirst === 1 && r.firstQ === 1, 'the first sector is the pet\'s own; standing in it is struck');
  ok(r.later === 0, 'standing behind the last one struck: untouched by the other three');
  r = await ev(`await idle(20); pin(mid.x, mid.y); const h0 = M.stat.sectorHit; await force('step'); const go = clock(16); let n = 0; while (go()) { hold(); pin(mid.x, mid.y); if (M.step) n = 1; else if (n) break; await frame(); } return { hit: M.stat.sectorHit - h0 };`);
  ok(r.hit === 0, 'the central working area is safe through a whole Orbital Step');

  /* ---- Borrowed Season: each pattern alone ---- */
  r = await ev(`const out = []; const front = () => { const dx = C.x - b.x, dy = C.y - b.y, d = Math.hypot(dx, dy) || 1; return [b.x + dx / d * 6, b.y + dy / d * 6]; }; for (let k = 0; k < 4; k++) { await idle(25); let p0 = front(); pin(p0[0], p0[1]); M.ssN = k; await force('season'); const S2 = M.ssn, w = S2 ? S2.w : null, kinds = S2 ? S2.list.map(s => s.kind + (s.cone ? ':cone' : s.beam ? ':beam' : s.roots ? ':roots' : '')) : [], T0 = S2 ? Math.min(...S2.list.map(s => s.T)) : 0, alone = !F.live(); const h0 = M.stat.seasonHit; const go = clock(12); while (go()) { hold(); pin(p0[0], p0[1]); if (!M.ssn) break; await frame(); } out.push({ w, kinds, T0, alone, hit: M.stat.seasonHit - h0 }); } return { out, taught: M.taughtN };`);
  ok(r.out.map(q => q.w).join() === 'cinder,tide,prism,seed' && r.out.every(q => q.alone) && r.taught === 4, 'the four seasons are each shown alone: ' + r.out.map(q => q.w + ' ' + q.kinds.join('+')).join(' | '));
  ok(r.out[0].kinds[0] === 'sector:cone' && r.out[1].kinds[0] === 'wave' && r.out[2].kinds[0] === 'lane:beam' && r.out[3].kinds.length === 2 && r.out[3].kinds[0] === 'disc:roots', 'Cinder a cone, Tide a widening ring with a gate, Prism a beam, Seed two root circles');
  ok(r.out.every(q => q.T0 >= 2.19), 'every pattern is warned for at least 2.2 s (' + r.out.map(q => q.T0.toFixed(2)).join(', ') + ')');
  ok(r.out[0].hit === 1 && r.out[2].hit === 1 && r.out[3].hit >= 1, 'a pet that stands still six tiles before her head is struck (cone, beam, roots): ' + r.out.map(q => q.hit).join(' '));
  await shot('season');

  /* ---- v486 ZU: her body on the disc: the direct strikes (each told by a glow on its spot / line and a wind-up; dodgeable) ---- */
  r = await ev(`const RIG = FX.S.D.RIG; return { hpK: FX.FD.hpK, dmgK: +(FX.FD.dmgK / (FX.FD.hardK || 1)).toFixed(3), DMK: RIG.DMK };`);
  ok(r.hpK === 1.68 && r.dmgK === 3.71, `her numbers: health x3 (hpK ${r.hpK}), damage x1.4 (dmgK ${r.dmgK})`);
  ok(r.DMK.mech <= 1.15 && ['jab', 'snap', 'pounce', 'shot'].every(k => r.DMK[k] >= 0.26 && r.DMK[k] <= 0.6), 'every blow\'s own factor: the mechanics held to ' + r.DMK.mech + ' (under ~90% of the bench pet\'s health), the direct strikes ' + ['jab', 'snap', 'pounce', 'shot'].map(k => r.DMK[k]).join(' / ') + ' (20-45%)');
  // (a monitor for the whole run: a direct strike's tell alive while an overload is live, or one struck at a pet in the right ring)
  await ev(`window.__zuBad = 0; const mon = () => { try { if (F.live() && M.tells.some(s => s.direct && !s.done)) window.__zuBad++; } catch (e) {} requestAnimationFrame(mon); }; mon();`);
  const DIRECT = async (k, standAt, dodge) => ev(`await idle(25); const RIG = FX.S.D.RIG, front = d => { const dx = C.x - b.x, dy = C.y - b.y, L = Math.hypot(dx, dy) || 1; return [b.x + dx / L * d, b.y + dy / L * d]; };
    { const g2 = clock(5); while (g2() && (M.adv > 0.05 || M.walk)) { await frame(); hold(); } }   // (back on the rim, settled)
    const p0 = ${standAt}; pin(p0[0], p0[1]); hold(); const key = arg.k + 'Hit', h0 = M.stat[key], f0 = [b.x, b.y]; await force(arg.k);
    const kind = M.dir && M.dir.k, seen = new Set(), warn = [], lit = []; let advMax = 0, moved = 0, flew = false, raised = 0, lunge = 0, jaw = -9, glow = 0, dodged = 0; const go = clock(12);
    while (go()) { hold(); advMax = Math.max(advMax, M.adv); moved = Math.max(moved, Math.hypot(b.x - f0[0], b.y - f0[1])); if (M.shots.some(q => q.t > 0)) flew = true; lunge = Math.max(lunge, M.lunge); jaw = Math.max(jaw, M.jaw); if (M.J && M.J.glow && M.J.glow.length) glow++;
      if (M.dir && M.dir.Lg) raised = Math.max(raised, M.dir.Lg.tip[2] || 0);
      for (const s of M.tells) if (s.direct && !seen.has(s)) { seen.add(s); warn.push(+s.T.toFixed(2)); }
      if (arg.dodge) { const live = M.tells.filter(s => s.direct && !s.done && s.t - s.arm >= 0.35 && RIG.tellShape(s, me.x, me.y, me.r + 0.3)); if (live.length) { const s = live[0]; let best = null; for (const rad of [1.5, 2.2, 3, 3.8, 4.6, 5.6, 6.6]) { for (let i = 0; i < 16 && !best; i++) { const a = i / 16 * 6.283, x = me.x + Math.cos(a) * rad, y = me.y + Math.sin(a) * rad; if (Math.hypot(x - C.x, y - C.y) < R - 1.5 && !M.tells.some(q => q.direct && !q.done && RIG.tellShape(q, x, y, me.r + 0.4))) best = [x, y]; } if (best) break; } if (best) { pin(best[0], best[1]); dodged++; } } }
      else pin(p0[0], p0[1]);
      if (!M.dir && b.act !== 'direct') break; await frame(); }
    return { kind, n: seen.size, warn, hit: M.stat[key] - h0, advMax, moved, flew, raised, lunge, jaw, glow, dodged };`, { k, dodge });
  for (const [k, at] of [['jab', 'front(6.2)'], ['snap', 'front(3.4)'], ['pounce', 'front(6)'], ['shot', '[mid.x + 3, mid.y]']]) {
    r = await DIRECT(k, at, false);
    ok(r.kind === k && r.n >= 1 && r.warn.every(w => w >= 0.8), `${k}: ${r.n} lit tell(s) before it strikes, warned ${r.warn.join(' / ')} s (>= 0.8)`);
    const body = k === 'jab' ? r.advMax > 1.5 && r.raised > 3.5 : k === 'snap' ? r.lunge > 1.2 && r.jaw > 0.8 : k === 'pounce' ? r.advMax > 1.5 && r.moved > 1.5 : r.flew;
    ok(body && r.glow > 10, `${k}: her body does it (${k === 'jab' ? 'steps in ' + r.advMax.toFixed(1) + ', the leg raised to ' + r.raised.toFixed(1) : k === 'snap' ? 'the head darts ' + r.lunge.toFixed(2) + ', mandibles spread ' + r.jaw.toFixed(2) : k === 'pounce' ? 'leaps in ' + r.advMax.toFixed(1) + ', the head moves ' + r.moved.toFixed(1) : 'a world flies'}), the wind-up glows on her (${r.glow} frames)`);
    ok(r.hit >= (k === 'jab' ? 2 : 1), `${k}: a pet standing still is struck (${r.hit})`);
    if (k === 'jab') await shot('spear');
    r = await DIRECT(k, at, true);
    ok(r.kind === k && r.hit === 0 && r.dodged > 0, `${k}: stepping out of its light once it shows (0.35 s): untouched (${r.hit})`); }

  /* ---- The feeding cycle: wrong ring, right ring, the drain ---- */
  r = await ev(`await idle(25); pin(mid.x, mid.y); M.ovN = 0; M.taughtN = 0;   // (no season beside this one)
    const hp0 = b.hp; await force('overload'); const ov = F.ov; if (!ov) return { none: true }; const need = F.pylons[ov.need], wrong = F.pylons[(ov.need + 2) % 4], lead0 = ov.lead;
    const pet0 = me.hp; let go = clock(1.6); pin(wrong.x, wrong.y + 0.2); while (go()) { pin(wrong.x, wrong.y + 0.2); await frame(); }
    const a = { w: ov.w, out: ov.out, needW: need.w, wrongAt: ov.wrongAt, msg: F.msg && F.msg.text, pushed: ov.pushed, lead: ov.lead, lead0, st: ov.st, ch: ov.ch, hurt: pet0 - me.hp, t: ov.t };
    // the right ring: half a channel, step out (it pauses, never undone), step back in
    go = clock(1.2); while (go()) { pin(need.x, need.y + 0.2); hold(); await frame(); } const ch1 = ov.ch; go = clock(0.8); while (go()) { pin(mid.x, mid.y); hold(); await frame(); } const ch2 = ov.ch;
    go = clock(4); while (go()) { pin(need.x, need.y + 0.2); hold(); await frame(); if (ov.st !== 'charge') break; }
    await frame(); const i = ['cinder', 'tide', 'prism', 'seed'].indexOf(ov.w);
    return Object.assign(a, { ch1, ch2, st2: ov.st, stun: b.stunT, kind: M.stunKind, dmgK: D.FD.S.D.dmgK(FX, b), dim: M.wd[i], tells: M.tells.length, hpSame: b.hp === hp0, drains: M.stat.drains });`);
  ok(!r.none && r.w === 'cinder' && r.out === 'heat' && r.needW === 'tide', `Cinder overloads, pours out Heat; the receiver is the world that takes Heat: ${r.needW}`);
  ok(r.wrongAt >= 0 && /takes/.test(r.msg || '') && r.st === 'charge' && r.ch === 0 && r.hurt <= 0, `a wrong ring is named ("${r.msg}"), drains nothing, hurts nothing`);
  ok(r.lead - r.t >= 2.2 + 1.5, `time is left to cross to the right ring and channel (${(r.lead - r.t).toFixed(1)} s; pushed back: ${r.pushed && r.lead > r.lead0})`);
  ok(r.ch1 > 0.4 && Math.abs(r.ch2 - r.ch1) < 1e-6, 'leaving the right ring pauses the channel (' + r.ch1.toFixed(2) + ' kept)');
  ok(r.st2 === 'drained' && r.stun > 7.5 && r.stun <= 8 && r.kind === 'drain' && r.drains === 1, `a whole channel drains it: she staggers for ${r.stun.toFixed(1)} s`);
  ok(Math.abs(r.dmgK - 1.6) < 1e-6 && r.tells === 0, 'the stagger: x1.6, her pending tells gone');
  await ev(`const go = clock(0.9); while (go()) { hold(); await frame(); }`); await shot('stagger');
  r = await ev(`const i = 0, go = clock(10); let dimMax = 0; while (go()) { hold(); dimMax = Math.max(dimMax, M.wd[i]); if (!(b.stunT > 0)) break; await frame(); } return { dimMax, low: M.low, act: b.act };`);
  ok(r.dimMax > 0.9, 'the drained world visibly dims');
  /* ---- an overload left to run out: the heavy pattern, nothing healed ---- */
  r = await ev(`await idle(25); pin(mid.x, mid.y); M.taughtN = 0; b.hp = b.maxhp * 0.8; const hp0 = b.hp; await force('overload'); const ov = F.ov; if (!ov) return { none: true }; const go = clock(22); let heavy = null, T0 = 0;
    while (go()) { hold(); pin(mid.x, mid.y); if (ov.st === 'failed' && M.ssn && !heavy) { heavy = M.ssn.w + (M.ssn.heavy ? ':heavy' : ''); T0 = Math.min(...M.ssn.list.map(s => s.T)); } if (heavy && !M.ssn) break; await frame(); }
    return { w: ov.w, st: ov.st, heavy, T0, healed: b.hp > hp0, fails: M.stat.fails, lead: ov.lead0 };`);
  ok(!r.none && r.st === 'failed' && r.heavy === r.w + ':heavy' && r.T0 >= 2.39, `left to run out (${r.lead} s): ${r.w} breaks loose as its heavy pattern, warned ${r.T0.toFixed(1)} s`);
  ok(!r.healed, 'a failure heals nothing');

  /* ---- half health: the cage opens; the Echo ---- */
  r = await ev(`await idle(25); pin(mid.x, mid.y); D.hitMon(b, b.hp - b.maxhp * 0.49, { flat: true, pierce: true }); let go = clock(6); while (go()) { hold(); if (FX.S.phase >= 2 && M.open > 0.9) break; await frame(); } return { phase: FX.S.phase, open: M.open, fwd: M.J.worlds.map(w => +w.fwd.toFixed(2)), wz: M.J.worlds.map(w => +(w.p[2]).toFixed(1)) };`);
  ok(r.phase === 2 && r.open > 0.9, 'at half health the rib cage opens (phase ' + r.phase + ', open ' + r.open.toFixed(2) + ')');
  r = await ev(`const go = clock(3); while (go()) { hold(); await frame(); } return { fwd: M.J.worlds.map(w => +w.fwd.toFixed(2)) };`);
  ok(r.fwd.every(f => f > 0.95), 'the four worlds come out to hang over her head');
  await shot('open');
  r = await ev(`await idle(25); pin(mid.x, mid.y); M.taughtN = 0; await force('overload'); const ov = F.ov; if (!ov) return { none: true }; const need = F.pylons[ov.need]; let p1 = null, thread = null, crossed = false, p2t = null, cut = M.stat.threadHit; const go = clock(14);
    while (go()) { pin(need.x, need.y + 0.2); hold(); if (ov.st === 'echo' && p1 == null) p1 = D.g.t; if (M.thread && M.thread.s && !thread) { thread = M.thread.s; crossed = FX.S.D.RIG.tellShape(thread, need.x, need.y, F.ringR); }
      if (ov.st === 'drained') { p2t = D.g.t; break; } if (ov.st === 'failed') break; await frame(); }
    return { echo: ov.echo, st: ov.st, gap: p1 != null && p2t != null ? p2t - p1 : 0, thread: !!thread, crossed, cut: M.stat.threadHit - cut, stun: b.stunT, pulses: F.stat.pulses, same: ov.need === F.pylons.indexOf(need) };`);
  ok(!r.none && r.echo && r.st === 'drained' && r.gap > 1.9 && r.gap < 2.3, `the Echo: "1" drains, "2" lands ${r.gap.toFixed(2)} s later at the same ring; held through both it drains`);
  ok(r.thread && !r.crossed && r.cut === 0, 'the thread laid meanwhile runs beside the ring, never across it; the channelling pet is not cut');
  ok(r.stun > 7, 'the stagger follows "2"');
  r = await ev(`const go0 = clock(9); while (go0()) { hold(); if (!(b.stunT > 0)) break; await frame(); } await idle(25); pin(mid.x, mid.y); M.taughtN = 0; await force('overload'); const ov = F.ov; if (!ov) return { none: true }; const need = F.pylons[ov.need]; const go = clock(14); let left = false;
    while (go()) { hold(); if (ov.st === 'charge') pin(need.x, need.y + 0.2); else if (ov.st === 'echo') { pin(mid.x, mid.y); left = true; } if (ov.st === 'failed' || ov.st === 'drained') break; await frame(); } return { st: ov.st, left };`);
  ok(!r.none && r.left && r.st === 'failed', 'leaving after "1": the Echo is missed and the overload breaks loose');
  await shot('echo');

  /* ---- her death ---- */
  r = await ev(`const go0 = clock(10); while (go0()) { hold(); pin(mid.x, mid.y); if (!M.ssn && !M.tells.length) break; await frame(); } pin(mid.x, mid.y); D.hitMon(b, b.hp + 1e9, { flat: true, pierce: true }); const go = clock(4.5); while (go()) { hold(); await frame(); }
    const E = M.end; return { dead: !!b.dead, end: !!E, fold: E && E.fold, fade: E && E.fade, tells: M.tells.length, feed: F.live(), rise: M.rise && M.rise.map(x => +x.toFixed(2)) };`);
  ok(r.dead && r.end && r.tells === 0 && !r.feed, 'at zero health everything pending stops');
  ok(r.fold > 0.2 && r.fade > 0.5, 'the cage goes out and the legs begin to fold (fold ' + (r.fold || 0).toFixed(2) + ')');
  await ev(`const go = clock(3.2); while (go()) { await frame(); }`); await shot('bridge');
  r = await ev(`const E = M.end; return { fold: E.fold, hole: E.hole, walk: E.walk, br: E.br, bc: [E.bc[0] - C.x, E.bc[1] - C.y], pet: !!E.pet };`);
  ok(r.fold > 0.99 && r.hole > 0.9 && Math.abs(Math.hypot(r.bc[0], r.bc[1]) - 25) < 0.6, 'the eight legs lie in a ring beyond the rim, the black opening inside it (' + Math.hypot(r.bc[0], r.bc[1]).toFixed(1) + ' from the centre)');
  ok(r.pet, 'the procession carries a picture of the pet on the field');
  await page.waitForFunction(() => window.__pp.arc.state === 'end' || (window.__pp.arc.game._dbg.RIFT && window.__pp.arc.game._dbg.RIFT.done), null, { timeout: 240000 }).catch(() => {});
  const st = await T.M(() => ({ arc: window.__pp.arc.state, done: !!(window.__pp.arc.game && window.__pp.arc.game._dbg.RIFT && window.__pp.arc.game._dbg.RIFT.done) }));
  ok(st.arc === 'end' || st.done, 'the stage is won (' + st.arc + ')');
  if (gl) { const g0 = await T.M(() => ({ n: window.__pp.FIEND_DEFS.ulthess.MODEL.G.n, buf: window.__pp.FIEND_DEFS.ulthess.MODEL.gpuCount() })); await T.M(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); }); await page.waitForTimeout(1500); const g1 = await T.M(() => window.__pp.FIEND_DEFS.ulthess.MODEL.gpuCount()); ok(g0.n > 0 && g1 === 0, `GPU: the model drew (${g0.n} passes, ${g0.buf} buffers) and its buffers are given back after leaving (${g1})`); }
  r = await T.M(() => ({ bad: window.__zuBad, inOv: window.__pp.arc.game && window.__pp.arc.game._dbg.FD ? window.__pp.arc.game._dbg.FD.FX.mem.stat.dirInOv : null }));
  ok(r.bad === 0 && !r.inOv, `v486 ZU: no direct strike was ever alive while an overload was live (${r.bad} frames, ${r.inOv} steps)`);
  ok(errors.length === 0, 'no page errors ' + JSON.stringify(errors.slice(0, 3)));
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); await T.browser.close(); process.exit(fails ? 1 : 0);
})();
