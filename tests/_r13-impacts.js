// (R13 IM) Rift 13's impacts (docs/RIFT13-BRIEF-3.md section 4): every brood attack and stage hazard in Fear, Love and Sadness seen through
// anticipation, travel, impact and recovery (R13_FX, 20zzm0b; the specs in 20zzm2 / 20zzm6 / 20zzm8).
//   For each kind: one creature beside the pet (the rest held), its attack frozen at each phase and photographed (OUT/imp-<stage>-<type>-<phase>.png).
//   Asserted: every call of the pet's damage during the attack has an impact spawned IN THE SAME FRAME (same game time) at the pet, and the
//   strike's own effect (a mark, a wave or a lane trace) has the very geometry the rule tested (the warning's: centre, radius, angle, length,
//   width, spread) and was spawned on the strike's frame; on a floor, a wall and a ceiling (the surface's angle recorded with the event, the
//   camera rolled onto it). A shot (the herons' rain) vanishing at the pet bursts there.
//   Frame time: the busiest crowd (forty of the stage's brood attacking the pet) with lowFx off and on: mean JS ms of update + draw.
//   PERF_ONLY=1: only the frame-time part (run it on a build before the change too). STAGES=1,2,3 the stages; SURF=0 floor only.
//   GL=1: the brood's GPU pictures on (the rule tests run in 2D by default).
//   On a build without R13_FX (before the change) only the phase screenshots are taken (the impact phase: the first damage), for comparison.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/r13imp'; fs.mkdirSync(OUT, { recursive: true });
  const STAGES = (process.env.STAGES || '1,2,3').split(',').map(Number), PERF_ONLY = process.env.PERF_ONLY === '1', SURF = process.env.SURF !== '0', SHOTS = process.env.SHOTS !== '0';
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.addInitScript(gl => { window.__R13_GL = gl ? 1 : 0; window.__R13_NOBUDGET = 1; window.__R13_CITY = 0; let s = 7; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }, process.env.GL === '1');
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; });
  const snap = async n => { await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); };
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i);
    for (let k = 0; k < 600; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); } await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(300); };
  // the in-page rig: damage and warnings logged, a pause right after the update in which a condition first holds
  const rig = () => M(() => { const P = window.__pp, D = P.arc.game._dbg; window.__IMP = { dmg: [], warn: [] };
    const X = D.X; if (!X.__impRig) { X.__impRig = 1; const h0 = X.hurtPet, w0 = X.warn; X.hurtPet = function (d, src) { window.__IMP.dmg.push({ t: D.g.t, x: D.me.x, y: D.me.y, src, type: src && src.type }); return h0.apply(this, arguments); }; X.warn = function (o) { if (o && o.src) window.__IMP.warn.push({ t: D.g.t, o: Object.assign({}, o), m: o.src }); return w0.apply(this, arguments); }; }
    const G = P.arc.game; if (!G.__impU) { G.__impU = 1; const u0 = G.update; G.update = function () { const r = u0.apply(this, arguments); const W = window.__IMPW; if (W && W.fn()) { window.__IMPW = null; P.arc.paused = true; W.res(D.g.t); } return r; }; } });
  const waitPhase = (src, secs) => M(({ src, secs }) => new Promise(res => { const P = window.__pp, D = P.arc.game._dbg, fn = new Function('D', 'm', 'FX', 'IMP', src), m = window.__IMPM; const T0 = D.g.t;
    window.__IMPW = { fn: () => { try { return fn(D, m, window.R13_FX, window.__IMP); } catch (e) { return false; } }, res }; const t0 = performance.now(); const poll = () => { if (!window.__IMPW) return; if (D.g.t - T0 > secs || performance.now() - t0 > secs * 12000) { window.__IMPW = null; res(null); return; } requestAnimationFrame(poll); }; requestAnimationFrame(poll); }), { src, secs });
  const resume = () => M(() => { const P = window.__pp; P.arc.paused = false; P.arc.last = performance.now(); });
  // a spot on surface `want` (0, PI/2, PI): a walkable tile with its 7x7 around walkable and on the same surface, near the middle of the list
  const spot = want => M(want => { const D = window.__pp.arc.game._dbg, S = D.RIFT.surfAt, MW = D.M.MW, MH = D.M.MH, out = [];
    for (let y = 4; y < MH - 4; y++) for (let x = 4; x < MW - 4; x++) { const s = S(x + 0.5, y + 0.5) || 0; if (Math.abs(Math.atan2(Math.sin(s - want), Math.cos(s - want))) > 0.05) continue; let ok = true;
      for (let j = -3; j <= 3 && ok; j++) for (let i = -3; i <= 3 && ok; i++) { if (!D.walkAt(x + i, y + j)) ok = false; else { const s2 = S(x + i + 0.5, y + j + 0.5) || 0; if (Math.abs(Math.atan2(Math.sin(s2 - want), Math.cos(s2 - want))) > 0.05) ok = false; } } if (ok) out.push([x + 0.5, y + 0.5]); }
    return out.length ? out[Math.floor(out.length / 2)] : null; }, want);

  const KINDS = { 1: [['latchling', 3.6, 0.6, 'leap'], ['galehound', 3.6, 0.7, null], ['bellwidow', 2.8, 0.9, null], ['hollowchoir', 2.6, 0.8, null]],
    2: [['thornfae', 3.0, 0.7, 'dash'], ['orchidmantis', 2.0, 0.6, null], ['orchidmantis', 4.0, 1.0, null, 'flower'], ['nectardrake', 3.4, 1.0, null], ['heartstag', 3.2, 1.0, 'charge']],
    3: [['rainling', 2.0, 0.95, null], ['ferryman', 3.2, 1.0, 'row'], ['veilheron', 3.6, 0.85, null], ['memkeeper', 2.4, 1.0, 'open']] };
  const NAME = { 1: 'fear', 2: 'love', 3: 'sad' };
  const res = { cases: [], fails: [], perf: {} };
  const BEFORE = !(await M(() => !!window.R13_FX)); if (BEFORE) console.log('(no R13_FX: a build before the change; phase screenshots only)');
  const fail = (k, why) => { res.fails.push(k + ': ' + why); console.log('FAIL', k, why); };

  for (const si of STAGES) {
    await stage(si); await rig();
    if (!PERF_ONLY) {
      const surfs = SURF ? [[0, 'floor'], [Math.PI / 2, 'wall'], [Math.PI, 'ceiling']] : [[0, 'floor']];
      for (const [sv, sn] of surfs) {
        const sp = await spot(sv); if (!sp) { fail(NAME[si] + '-' + sn, 'no spot on this surface'); continue; }
        for (const [type, dist, wind, motion, tag] of KINDS[si]) {
          const key = `${NAME[si]}-${sn}-${type}${tag ? '-' + tag : ''}`, full = sn === 'floor';
          const ok = await M(({ type, dist, sp }) => { const D = window.__pp.arc.game._dbg, me = D.me; me.x = sp[0]; me.y = sp[1]; me.vx = me.vy = 0; D.g.roll.a = D.RIFT.surfAt(me.x, me.y) || 0;
            const pool = D.mons.concat(D.g.reserve || []); let m = null; for (const q of pool) { if (q.dead) continue; if (!m && q.type === type) m = q; }
            if (!m) return false; for (const q of D.mons) if (q !== m && !q.dead) q.freeze = 999;
            if (D.g.reserve && D.g.reserve.includes(m)) { D.g.reserve.splice(D.g.reserve.indexOf(m), 1); D.mons.push(m); }
            let best = null; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, x = me.x + Math.cos(a) * dist, y = me.y + Math.sin(a) * dist; if (D.walkAt(Math.floor(x), Math.floor(y)) && Math.abs((D.RIFT.surfAt(x, y) || 0) - (D.RIFT.surfAt(me.x, me.y) || 0)) < 0.05) { best = [x, y]; break; } }
            if (!best) return false; m.x = best[0]; m.y = best[1]; m.freeze = 0; m.stun = 0; m.cd = 0.9; if (D.cam) { D.cam.x = me.x; D.cam.y = me.y; } m.r13a = null; m.mode = null; m.aggro = true; m.hp = m.maxhp = 1e9; m.z = 0; window.__IMPM = m; window.__IMP.dmg.length = 0; window.__IMP.warn.length = 0; return true; }, { type, dist, sp });
          if (!ok) { fail(key, 'no creature / no room'); continue; }
          const L0 = await M(() => { if (!window.R13_FX) return 0; const L = window.R13_FX.log; return L.length ? L[L.length - 1].id : 0; });
          // anticipation (55% of the wind-up), travel (its last 0.06 s, or its motion), impact (the strike / hit / landing logged), recovery (+0.45 s)
          const tA = await waitPhase(`return m.r13a && m.r13a.t >= ${wind * 0.55};`, 12); if (tA == null) { fail(key, 'no wind-up'); await resume(); continue; }
          if (full) await snap(`imp-${key}-1-anticipation`); await resume();
          const tT = await waitPhase(motion ? `return m.mode === '${motion}';` : `return m.r13a && m.r13a.t >= ${wind - 0.06};`, 3); if (full && tT != null) await snap(`imp-${key}-2-travel`); await resume();
          const tI = await waitPhase(`if (!FX) return IMP.dmg.some(d => d.src === m) || !!(m.r13a && m.r13a.t >= ${wind + 0.3}); const L = FX.log; for (let i = L.length - 1; i >= 0 && L[i].id > ${L0}; i--) { const e = L[i]; if (e.m === m && (e.k === 'strike' || e.k === 'hit' || e.k === 'land')) return true; } return false;`, 4); if (tI == null) { fail(key, 'no impact'); await resume(); continue; }
          await snap(`imp-${key}-3-impact`);
          if (BEFORE) { await resume(); if (full) { await waitPhase('return false;', 0.45); await snap(`imp-${key}-4-recovery`); await resume(); } await M(() => { const m = window.__IMPM; if (m) { m.freeze = 999; m.r13a = null; m.mode = null; } }); console.log(key, 'before-shots'); continue; }
          const chk = await M(({ L0, motion, tag }) => { const D = window.__pp.arc.game._dbg, m = window.__IMPM, FX = window.R13_FX, ev = FX.log.filter(e => e.id > L0 && e.m === m), L = FX.lists(), out = { ev: ev.map(e => e.k + '@' + e.t.toFixed(3)), dmg: window.__IMP.dmg.filter(d => d.src === m).map(d => d.t.toFixed(3)), errs: [] };
            const W = (window.__IMP.warn.filter(w => w.m === m)[0] || {}).o; if (!W) { out.errs.push('no warning'); return out; }
            const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-6), angEq = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 1e-6;
            // every damage call: a hit event spawned in the same frame, at the pet
            for (const d of window.__IMP.dmg.filter(d => d.src === m)) { const h = ev.find(e => e.k === 'hit' && e.t === d.t); if (!h) out.errs.push('damage at ' + d.t.toFixed(3) + ' with no hit effect that frame'); else if (Math.hypot(h.x - d.x, h.y - d.y) > 0.05) out.errs.push('hit effect off the pet by ' + Math.hypot(h.x - d.x, h.y - d.y).toFixed(3));
              const fl = L.FLASH.find(f => f.t0 === d.t && Math.hypot(f.x - d.x, f.y - d.y) < 0.05); if (!fl && h) out.errs.push('no flash at the pet on the hit frame'); out.hitTh = h ? h.th : null; }
            // the strike: instant kinds -> a mark / wave on the strike frame with the warned geometry; moving kinds -> the lane traced from the launch
            const st = ev.find(e => e.k === 'strike'), la = ev.find(e => e.k === 'launch');
            if (!motion) { if (!st) { if (m.type !== 'veilheron') out.errs.push('no strike'); }
              else { out.strikeTh = st.th; if (m.type === 'veilheron') { /* (the strike is the volley leaving; its damage is the shots') */ }
                else { const same = (q) => q.t0 === st.t; const mk = L.MARKS.concat(L.WAVES).filter(same);
                  if (W.shape === 'line') { if (!mk.some(q => q.sh === 'line' && near(q.x, W.x) && near(q.y, W.y) && angEq(q.a, W.a) && near(q.len, W.len) && near(q.w, W.w))) out.errs.push('no lane mark with the warned geometry on the strike frame'); }
                  else if (W.shape === 'cone') { if (!mk.some(q => q.sh === 'cone' && near(q.x, W.x) && near(q.y, W.y) && angEq(q.a, W.a) && near(q.len, W.len) && near(q.spread, W.spread))) out.errs.push('no cone mark with the warned geometry on the strike frame'); }
                  else { if (!mk.some(q => q.sh === 'disc' && near(q.x, W.x) && near(q.y, W.y) && near(q.r, W.r))) out.errs.push('no disc mark with the warned radius on the strike frame'); if (!L.WAVES.some(q => same(q) && near(q.x, W.x) && near(q.y, W.y) && near(q.r1, W.r))) out.errs.push('no shockwave ending at the hitbox edge on the strike frame'); }
                  const dd = window.__IMP.dmg.find(d => d.src === m); if (dd && Math.abs(dd.t - st.t) > 1e-9) out.errs.push('strike and damage on different frames'); } } }
            else { if (!la) out.errs.push('no launch'); else if (m.type !== 'memkeeper') { const mk = L.MARKS.find(q => q.t0 === la.t && q.sh === 'line'); if (!mk || !near(mk.x, W.x) || !near(mk.y, W.y) || !angEq(mk.a, W.a) || !near(mk.len, W.len) || !near(mk.w, W.w)) out.errs.push('no lane trace with the warned geometry from the launch'); } }
            out.surf = D.RIFT.surfAt(D.me.x, D.me.y); out.roll = D.g.roll.a; return out; }, { L0, motion, tag });
          await resume();
          if (full) { await waitPhase('return false;', 0.45); await snap(`imp-${key}-4-recovery`); await resume(); }
          const th = chk.hitTh != null ? chk.hitTh : chk.strikeTh;
          if (th != null && Math.abs(Math.atan2(Math.sin(th - sv), Math.cos(th - sv))) > 0.05) chk.errs.push('effect surface ' + th + ' not ' + sv);
          res.cases.push({ key, ev: chk.ev, dmg: chk.dmg, surf: chk.surf, roll: +(chk.roll || 0).toFixed(3), errs: chk.errs }); for (const e of chk.errs) fail(key, e);
          console.log(key, JSON.stringify({ ev: chk.ev, dmg: chk.dmg, errs: chk.errs }));
          await M(() => { const m = window.__IMPM; if (m) { m.freeze = 999; m.r13a = null; m.mode = null; } });
        }
      }
      // the heron's shots: one at the pet bursts there (a 'shot' event at the pet)
      if (si === 3 && !BEFORE) { const sh = await M(() => window.R13_FX.log.filter(e => e.k === 'shot').map(e => e.at)); res.shots = sh; if (!sh.includes('pet')) fail('sad-shots', 'no shot burst at the pet (' + JSON.stringify(sh) + ')'); }
      // the hazards seen to activate and subside (Love's amber, Sadness's wet ground)
      if ((si === 2 || si === 3) && !BEFORE) { const hz = await M(() => window.R13_FX.log.filter(e => e.k === 'hazard').map(e => e.kind)); res['haz' + si] = hz; if (!hz.length) fail(NAME[si] + '-hazard', 'no hazard'); }
    }
    // the busiest crowd: forty of the stage's brood round the pet (on a floor spot), each free to attack; mean JS ms a frame (update + draw).
    // Measured in one page, effects on and off interleaved (window.__R13_FX = 0 is the stage exactly as before), three times each, lowFx off and on
    { const sp0 = await spot(0);
      for (const lf of [false, true]) {
        const r = await M(async ({ lf, sp0 }) => { const P = window.__pp, D = P.arc.game._dbg, me = D.me; P.st.lowFx = lf; if (sp0) { me.x = sp0[0]; me.y = sp0[1]; }
          const px = me.x, py = me.y; D.g.roll.a = D.RIFT.surfAt(px, py) || 0; for (const q of D.mons) q.freeze = 999;
          const crowd = []; const pool = D.mons.concat(D.g.reserve || []).filter(q => !q.dead); for (const q of pool) { if (crowd.length >= 40) break; const n = crowd.length, a = n * 2.4, d = 2 + (n % 5) * 0.8, fp = D.X.freeSpot(px + Math.cos(a) * d, py + Math.sin(a) * d, 0.45); if (!fp) continue; if (D.g.reserve && D.g.reserve.includes(q)) { D.g.reserve.splice(D.g.reserve.indexOf(q), 1); D.mons.push(q); } crowd.push([q, fp.x, fp.y]); }
          const G = P.arc.game, u0 = G.update, d0 = G.draw; let tu = 0, td = 0, f = 0, on = false; G.update = function () { const t = performance.now(); const r = u0.apply(this, arguments); if (on) tu += performance.now() - t; return r; }; G.draw = function () { const t = performance.now(); const r = d0.apply(this, arguments); if (on) { td += performance.now() - t; f++; } return r; };
          const run = secs => new Promise(res => { const T0 = D.g.t, st0 = performance.now(); const k = () => { if (D.g.t - T0 > secs || performance.now() - st0 > secs * 15000) return res(); me.hp = D.ST.hp; requestAnimationFrame(k); }; requestAnimationFrame(k); });
          const out = { n: crowd.length, on: [], off: [] }; const has = !!window.R13_FX;
          for (let rep = 0; rep < 3; rep++) for (const fx of has ? [1, 0] : [0]) { window.__R13_FX = fx ? undefined : 0; me.x = px; me.y = py; me.vx = me.vy = 0; let i = 0; for (const [q, x, y] of crowd) { q.x = x; q.y = y; q.freeze = 0; q.cd = (i++ % 7) * 0.15; q.r13a = null; q.mode = null; q.aggro = true; q.hp = q.maxhp = 1e9; }
            await run(0.6); tu = td = 0; f = 0; on = true; await run(2.0); on = false; (fx ? out.on : out.off).push(+((tu + td) / Math.max(1, f)).toFixed(2)); }
          G.update = u0; G.draw = d0; window.__R13_FX = undefined; P.st.lowFx = false; for (const [q] of crowd) q.freeze = 999;
          const mean = a => a.length ? +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : null; out.onMean = mean(out.on); out.offMean = mean(out.off);
          const FX = window.R13_FX; out.fx = FX ? (({ live, drawn, ms, airMs, actMs, ptMs }) => ({ live, drawn, groundMs: +(ms || 0).toFixed(2), airMs: +(airMs || 0).toFixed(2), actMs: +(actMs || 0).toFixed(2), ptMs: +(ptMs || 0).toFixed(2) }))(FX.stats()) : null; return out; }, { lf, sp0 });
        res.perf[NAME[si] + (lf ? '-lowFx' : '')] = r; console.log('perf', NAME[si], lf ? 'lowFx' : '', JSON.stringify(r));
        if (!PERF_ONLY) await snap(`imp-${NAME[si]}-crowd${lf ? '-lowfx' : ''}`);
      } }
  }
  fs.writeFileSync(OUT + '/impacts.json', JSON.stringify(res, null, 1));
  console.log(JSON.stringify({ cases: res.cases.length, fails: res.fails.length, perf: res.perf }));
  console.log('errors', errors.length, errors.slice(0, 6)); await b.close(); process.exit(errors.length || res.fails.length ? 1 : 0);
})();
