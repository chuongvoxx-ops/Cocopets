// (boss-sound-hunt) How fast a pet with gear of its level wears a mini-boss down in the game itself: what the hunt's length is sized by.
//   HTML=/abs/test.html /home/claude/work/slot-side.sh node tests/_forest-hunt-dps.js      LV=36:3:4:2,117:5:5:4 (level:stage:weapon stars:weapon rank)   SECS=60
// One page session. Four pets of the late fixture, each set to the level, stage and weapon asked. A scripted pet leaves every warning on foot (or by the
// Dodge), closes in between and uses its Strongs and its Ult as they come ready; the boss has endless health, so the damage a second is the pet's alone.
// Every pet alone against Thornwake and Nacrecoil, then the first three as a party (the next one steps in whenever the switch is ready).
const { open, AF } = require('./_forest-world-lib'), fs = require('fs'), path = require('path');
const LV = (process.env.LV || '36:3:4:2,117:5:5:4').split(',').map(s => s.split(':').map(Number)), SECS = +(process.env.SECS || 60);
(async () => {
  const T = await open({ god: false, inject: 'window.__setSt = o => { st = sanitize(o); return st; }; window.__AFB = AF_BOSS; window.__WEP = WEAPONS;\n' }), { page } = T, E = (f, a) => page.evaluate(f, a), t0 = Date.now();
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/af-save-v628-late.json'), 'utf8')).raw;
  await E(raw => { const s = window.__setSt(raw); s.energy = 100; s.lowFx = true; s.lv10Owed = 0; const big = s.others.filter(o => (o.stage || 1) >= 5).slice(0, 3); s.party = big.map(o => o.uid); }, raw);
  await T.enter(); console.log(`  stage ready in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  await E(() => { const P = window.__pp, A = window.__AF, G = P.arc.game, D = G._dbg, up = G.update, M = D.RIFT.made, w0 = Date.now(), K = window.__K = { P, G, D, A, me: D.me, g: D.g, W: M.world, B: M.bosses, H: M.hunt, BX: window.__AFB, now: performance.now() };
    A.clock.src({ wall: () => w0 + K.now, perf: () => K.now }); G.update = () => {}; K.step = n => { for (let i = 0; i < (n || 1); i++) { K.now += 1000 / 60; up.call(G, 1 / 60); } };
    K.H.force({ seed: 3, place: [{ sp: 'orivane', d: 11 }, { sp: 'raku', d: 10 }, { sp: 'vesperax', d: 12 }] }); if (M.pop && M.pop.hold) M.pop.hold(1, true); K.step(40); });
  const M1 = AF.pad(1, 'M'), out = [];
  for (const [lvl, stage, stars, rank] of LV) {
    const who = await E(([lvl, stage, stars, rank]) => { const K = window.__K, s = K.P.st, all = [s].concat(s.party.map(u => s.others.find(o => o.uid === u))), WP = window.__WEP, fams = ['bs', 'dd', 'sp', 'cl']; s.weps = [];
      all.forEach((p, i) => { p.dlv = lvl; p.dxp = 0; p.stage = stage; if (p.forms.length > stage) p.forms.length = stage; p.wepLeg = 0; p.wep = null; if (!stars) return; const d = WP.DEFS.find(q => q.f === fams[i] && q.s === stars) || WP.DEFS.find(q => q.s === stars), w = { u: 'wt' + lvl + i, d: d.id, k: rank, m: 'edge', lk: 0, src: 'test', at: 1, nw: 0, sp: 0 }; s.weps.push(w); p.wep = w.u; });
      K.G.reparty(); K.step(30); const pt = K.D.party; return pt.map(m => ({ L: m.ST.L, stage: m.ST.stage, atk: m.ST.atk, base: m.ST.base.atk, hp: m.ST.hp, el: m.el, wamp: m.ST.wamp, ref: K.BX.ref(lvl).atk })); }, [lvl, stage, stars, rank]);
    console.log(`level ${lvl}: ` + who.map(w => `${w.el} atk ${w.atk} (${(w.atk / w.ref).toFixed(2)} x the reference pet's ${w.ref.toFixed(1)}), hp ${w.hp}`).join(' | '));
    const runs = []; for (const id of (process.env.BOSS || 'thornwake,nacrecoil').split(',')) { for (const i of (process.env.PETS || '0,1,2,3').split(',')) runs.push([id, [+i]]); runs.push([id, [0, 1, 2]]); }
    for (const [id, crew] of runs) {
      const r = await E(([id, crew, M, SECS, lvl]) => { const K = window.__K, B = K.B, BX = K.BX, W = K.W, me = K.me, g = K.g, D = K.D, st = D.stick, S = BX.S, tid = 'DPS-' + id, sp = BX.of(id).sp;
        for (const b of B.bodies()) B.despawn(b.id); K.step(2); const pt = D.party; for (const m of pt) { m.down = false; m.hp = m.ST.hp; m.mp = m.ST.mp; m.cd = { cdS: 0, cdS2: 0, cdS3: 0, cdU: 0 }; }
        D.switchTo(crew[0], true); K.step(10); me.hp = D.ST.hp; me.mp = D.ST.mp; for (const k of ['cdS', 'cdS2', 'cdS3', 'cdU']) g[k] = 0; me.dead = false; W.place(me, M.x - 4, M.y + 1); D.cam.x = me.x; D.cam.y = me.y;
        B.spawn({ id: tid, sp, free: true, hp: 1e9, hpMax: 1e9, fx: { lv: Math.min(200, lvl + 2) } }, { x: M.x, y: M.y, z: null }); const b = B.info(tid), m = b.m, tA = g.t, dmg0 = g.dmgTaken; let refills = 0, moving = 0, near = 0, steps = 0, sw = 0; const mark = [], hp0 = m.hp, cast = new Array(6).fill(0); let lastC = null, bad = null; { let v = m.hp; Object.defineProperty(m, 'hp', { configurable: true, enumerable: true, get: () => v, set: q => { if (q !== q) { if (!bad) bad = { at: +(g.t - tA).toFixed(1), who: Object.keys(m).filter(k => m[k] !== m[k]), stack: new Error().stack.split('\n').slice(2, 7).map(z => z.trim().slice(0, 90)) }; return; } v = q; } }); }
        Object.assign(st, { id: 99, ox: 0, oy: 0, x: 0, y: 0, t0: g.t, far: 99 });
        while (g.t - tA < SECS && steps < SECS * 90) { b.late = g.t - tA > SECS * 0.45; const c = b.R.c; if (c && c !== lastC) { cast[c.ix]++; lastC = c; }
          const ta = c ? c.t - c.M.w : 0, pend = c && c.subs ? c.subs.filter(q => ta <= q.t1 && q.t0 - ta < 1.4) : [], inside = (x, y, r) => pend.some(q => BX.inAny(q.sw, x, y, r)); let ux = 0, uy = 0; const whirl = c && c.wx != null && ta < 1.4 ? [c.px(c.wx, c.wy), c.py(c.wx, c.wy)] : null;
          if (inside(me.x, me.y, me.r + 0.15) || (whirl && Math.hypot(me.x - whirl[0], me.y - whirl[1]) < 2.4)) { let best = null, bd = 99; for (let q = 0; q < 24; q++) for (let r = 0.5; r <= 7; r += 0.5) { const x = me.x + Math.cos(q * 0.2618) * r, y = me.y + Math.sin(q * 0.2618) * r; if (r >= bd || inside(x, y, me.r + 0.2) || !W.canStand(x, y, me.fl | 0, 0.36) || (whirl && Math.hypot(x - whirl[0], y - whirl[1]) < 2.6)) continue; bd = r; best = [x, y]; } if (best) { ux = best[0] - me.x; uy = best[1] - me.y; }
            if (!me.dodge && pend.some(q => q.t0 - ta < 0.12 && BX.inAny(q.s ? q.s(Math.max(0, Math.min(1, (ta + 0.1 - q.t0) / Math.max(0.01, q.t1 - q.t0)))) : q.sw, me.x, me.y, me.r + 0.3))) { K.G.key('dodge', true); K.G.key('dodge', false); } }
          else { const d = Math.hypot(m.x - me.x, m.y - me.y); if (d > 3.4 && !inside(me.x + (m.x - me.x) / d * 0.5, me.y + (m.y - me.y) / d * 0.5, me.r + 0.3)) { ux = m.x - me.x; uy = m.y - me.y; } }
          const l = Math.hypot(ux, uy); st.x = l > 0.05 ? ux / l * 46 : 0; st.y = l > 0.05 ? uy / l * 46 : 0; if (l > 0.05) moving++; if (Math.hypot(m.x - me.x, m.y - me.y) < 5) near++;
          g.tapBuf = 1; if (steps % 30 === 0) { for (const k of ['strong', 'strong2', 'strong3']) { try { D.useStrong(k); } catch (e) {} } try { D.useUlt(); } catch (e) {} }
          if (crew.length > 1 && steps % 90 === 60 && !(g.swapCd > 0)) { const q = crew[(crew.indexOf(D.cur()) + 1) % crew.length]; if (D.switchTo(q)) sw++; }
          if (me.hp < D.ST.hp * 0.2) { refills++; me.hp = D.ST.hp; } K.step(1); steps++; if (steps % 600 === 0) mark.push(Math.round(hp0 - m.hp)); }
        st.id = null; st.x = st.y = 0; const dps = (hp0 - m.hp) / (g.t - tA), taken = g.dmgTaken - dmg0; B.despawn(tid); K.step(30); return { id, crew, dps: +dps.toFixed(1), secs: +(g.t - tA).toFixed(1), moving: +(moving / steps).toFixed(2), near: +(near / steps).toFixed(2), taken: Math.round(taken), petHP: D.ST.hp, refills, sw, mark, cast, bad }; }, [id, crew, M1, SECS, lvl]);
      r.lvl = lvl; r.k = +(r.dps / (8 + 1.6 * lvl)).toFixed(2); out.push(r); console.log('  ' + JSON.stringify(r)); }
    const med = a => a.sort((p, q) => p - q)[Math.floor((a.length - 1) / 2)], me2 = out.filter(r => r.lvl === lvl); console.log(`  level ${lvl}: a lone pet ${me2.filter(r => r.crew.length === 1).map(r => r.k).sort((p, q) => p - q).join(' ')} reference attacks a second (middle ${med(me2.filter(r => r.crew.length === 1).map(r => r.k))}); the party ${me2.filter(r => r.crew.length > 1).map(r => r.k).join(' ')}`);
  }
  console.log('  page errors: ' + T.errors.length + (T.errors.length ? ' ' + T.errors.slice(0, 3).join(' | ') : '')); await T.browser.close(); process.exit(T.errors.length ? 1 : 0);
})().catch(e => { console.error('ERROR', e); process.exit(2); });
