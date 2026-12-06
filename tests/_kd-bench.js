// v482 KD: the rifts' difficulty benchmark, deterministic and independent of machine load.
// The arcade's own loop is stopped once the stage is in play; the game is then stepped by hand in fixed game time (DT), so a
// busy machine changes only how long a run takes, never what happens in it. Every random draw of the game during a stepped
// chunk comes from a seeded generator (the floor's making too: GAMES.dungeon.create is wrapped), and the scripted player's
// own choices from a second one, so the same seed plays the same run. The canvas is never drawn while stepping.
//
// The player: the same pet every time (its genome made from a fixed seed), the same level (LVL), the same party of one, no
// cards or accessories but the bench's "equipment": its attack x GEAR and its health x GEAR_HP (so a geared endgame pet can
// clear the stages at all), the default settings. It walks to the stage's objective arrow when there is one (the trials'
// own hint; Rift 10's Painted Horde: it fights monsters of its colour, else takes the colour of the nearest), otherwise to
// the nearest monster, keeping a few steps off (bosses: a few steps off their body); it attacks all the time (auto-aimed
// normal attack, its Strong and Ultimate whenever ready), and steps out of standing pools it can see.
// Representative dodging, the same for every attack of every rift (the bosses' blows have bespoke hit tests, so a shape
// reader cannot see them all): a blow that lands is rolled through with probability P_DODGE if the pet's roll is ready
// (the dodge's own 0.85 s cooldown; the roll then gives its 0.3 s of i-frames); the rest land. A knockout is counted as a
// death and the pet is put back on its feet at full health (the run goes on, so a lethal hit shows up as a death rather
// than ending the measurement). No levelling inside a run.
// Measured per run: damage the pet took (after mitigation, before healing: the game's own g.dmgTaken), the seconds of
// active combat (a monster awake and within 10 tiles, a boss fight under way, or an enemy attack shown), damage per minute
// of active combat (DPM), the clear time (stage done / boss down; capped), deaths, the largest damage in one frame (as a
// share of the pet's health), dodges and frames hurt.
//
// usage: HTML=/abs/test.html node tests/_kd-bench.js RIFT=choir [STAGES=0,1,2] [SEEDS=1,2,3] [DT=0.0333] [LVL=98] [CAP=360]
//        [GEAR=40] [GEAR_HP=2] [P_DODGE=0.5] [OUT=/path/results.jsonl]
//        node tests/_kd-bench.js COMPARE=ref.jsonl,new.jsonl   (the table: the first file = 100)
// (arguments may also be given as environment variables). Prints one line a run, then the per-stage medians.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
const A = Object.assign({}, process.env); for (const a of process.argv.slice(2)) { const m = /^([A-Z_]+)=(.*)$/.exec(a); if (m) A[m[1]] = m[2]; }
const GEAR = +(A.GEAR || 40), GEAR_HP = +(A.GEAR_HP || 2), RIFT = A.RIFT || 'choir', DT = +(A.DT || 1 / 30), LVL = +(A.LVL || 98), CAP = +(A.CAP || 900), P_DODGE = +(A.P_DODGE || 0.5);
const SEEDS = (A.SEEDS || '1,2,3').split(',').map(Number), OUT = A.OUT || '';
const SEALS = ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon', 'basilica', 'colours', 'choir'];
const med = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };

// the score: for each seed, the whole rift played stage by stage, its damage over its minutes of active combat (pooled), for
// every stage, the normal waves (fights and trials) and the bosses; the rift's score is the median over the seeds
function pooled(rows) { const seeds = [...new Set(rows.map(r => r.seed))], cat = { all: r => true, normal: r => r.kind !== 'boss', boss: r => r.kind === 'boss' }, out = {};
  for (const k in cat) { const per = seeds.map(sd => { const R = rows.filter(r => r.seed === sd && cat[k](r)); const d = R.reduce((a, r) => a + r.dmg, 0), t = R.reduce((a, r) => a + r.act, 0); return t > 0 ? d / (t / 60) : 0; }); out[k] = med(per); }
  return out; }
function stageMed(rows, st) { const R = rows.filter(x => x.stage === st); if (!R.length) return null; const c = R.filter(x => x.done);
  return { stage: st, kind: R[0].kind, name: R[0].name, n: R.length, dpm: med(R.map(x => x.dpm)), dmg: med(R.map(x => x.dmg)), act: med(R.map(x => x.act)), cleared: c.length, clearT: c.length ? med(c.map(x => x.clearT)) : null, clearMax: c.length ? Math.max(...c.map(x => x.clearT)) : null, deaths: med(R.map(x => x.deaths)), deathsMax: Math.max(...R.map(x => x.deaths)), maxHit: Math.max(...R.map(x => x.maxHit)) }; }
const readRows = f => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
if (A.COMPARE) {   // COMPARE=ref.jsonl,new.jsonl[,new2.jsonl...]: the reference = 100
  const files = A.COMPARE.split(','), sets = files.map(readRows), P0 = pooled(sets[0]);
  for (let i = 0; i < files.length; i++) { const rows = sets[i], P = pooled(rows), stages = [...new Set(rows.map(r => r.stage))].sort((a, b) => a - b);
    console.log(`\n== ${path.basename(files[i])} (${rows[0].rift}, ${new Set(rows.map(r => r.seed)).size} seeds): DPM all ${P.all.toFixed(0)} = ${(P.all / P0.all * 100).toFixed(1)} · normal waves ${P.normal.toFixed(0)} = ${(P.normal / P0.normal * 100).toFixed(1)} · bosses ${P.boss.toFixed(0)} = ${(P.boss / P0.boss * 100).toFixed(1)}`);
    for (const st of stages) { const m = stageMed(rows, st); console.log(`  s${st} ${m.kind.padEnd(5)} ${String(m.name).slice(0, 24).padEnd(24)} dpm ${String(Math.round(m.dpm)).padStart(6)} dmg ${String(Math.round(m.dmg)).padStart(7)} act ${m.act.toFixed(0).padStart(4)}s clear ${m.cleared}/${m.n} ${m.clearT != null ? m.clearT.toFixed(0) + 's (max ' + m.clearMax.toFixed(0) + ')' : '-'} deaths ${m.deaths} (max ${m.deathsMax}) maxHit ${m.maxHit}%`); } }
  process.exit(0); }
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--disable-3d-apis', '--disable-gpu', '--mute-audio'] });
  const errors = []; let page = null;
  // a fresh page (made again for every stage, and after a crash: the page's memory stays small)
  async function fresh() { if (page) { try { await page.close(); } catch (e) {} }
  page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  const html = A.HTML || 'test.html'; await page.goto('file://' + (path.isAbsolute(html) ? html : path.resolve(__dirname, '..', html)));
  await page.waitForFunction(() => window.__pp, null, { timeout: 300000 }); await page.waitForTimeout(300);
  // the bench's page side: generators, the player, the counters
  await page.evaluate(([LVL, SEALS, P_DODGE, GEAR, GEAR_HP]) => {
    const mb = s => { s >>>= 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    const P = window.__pp, NAT = Math.random;
    // the same pet in every run: its genome from a fixed seed
    Math.random = mb(4242); try { P.quickStart('Bench'); } finally { Math.random = NAT; }
    P.st.dun.god = false; P.st.energy = 999; P.st.unlockAll = true; P.st.dlv = LVL; P.st.dun.best = Math.max(P.st.dun.best || 0, 120);
    for (const id of SEALS) P.riftState().seals[id] = 1;
    const G = P.GAMES.dungeon || Object.values(P.GAMES).find(g => g && g.key === 'dungeon'); const create0 = G.create;
    const KD = window.KD = { mb, seed: 1, P_DODGE, GEAR, GEAR_HP, LVL };
    G.create = api => { const nat = Math.random; Math.random = mb(KD.seed * 7919 + 101);
      // (TUNE's fiends: laid on the stage's fresh fiend entry before the fight is made: its bars by the health factor, its blows by the damage factor)
      const Sd = api && api.def, fd = Sd && Sd.fiend, ft = fd && KD.fiendT && KD.fiendT[fd.id]; if (ft) { if (ft.hpK != null) { fd.bars = Math.round(fd.bars / (fd.hpK || 1) * ft.hpK); fd.hpK = ft.hpK; } if (ft.dmgK != null) fd.dmgK = (fd.hardK || 1) * ft.dmgK; }
      try { return create0.call(G, api); } finally { Math.random = nat; } };
    const inShapeW = (z, x, y, rr) => {   // (a floor warn zone's area)
      const s = z.shape || 'circle', dx = x - z.x, dy = y - z.y, d = Math.hypot(dx, dy);
      if (s === 'line' || s === 'lane') { const ca = Math.cos(z.a || 0), sa = Math.sin(z.a || 0), al = dx * ca + dy * sa, of = Math.abs(-dx * sa + dy * ca); return al > -rr && al < (z.len || 6) + rr && of < (z.w || 1) / 2 + rr; }
      if (s === 'cone') { const L = z.len || z.r || 4; if (d > L + rr) return false; let da = Math.atan2(dy, dx) - (z.a || 0); while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; return Math.abs(da) < (z.spread || z.arc || 0.6) + rr / Math.max(0.6, d); }
      if (s === 'ring') return d > (z.r0 || 0) - rr && d < (z.r1 || z.r || 2) + rr;
      return d < (z.r || 1) + rr; };
    KD.begin = (stage, kind, seed) => { const D = P.arc.game._dbg; cancelAnimationFrame(P.arc.raf); P.arc.raf = 0;
      KD.api0 = P.arc.api.finish; P.arc.api.finish = () => { KD.finished = true; };
      Object.assign(KD, { dcd: 0, d0f: 0, hp0f: 0, rolled: false, stage, kind, seed, grng: mb(seed * 104729 + 7), brng: mb(seed * 31 + 5), t: 0, act: 0, dmg: 0, deaths: 0, maxHit: 0, hurtF: 0, dodges: 0, other: 0, done: false, clearT: -1, hint: null, black: new Map(), prog: null, bossSeen: false, dmg0: D.g.dmgTaken || 0, finished: false });
      // the bench's equipment: the pet's attack and health scaled once (the same for every run); no levelling inside a run
      D.ST.atk = Math.round(D.ST.atk * KD.GEAR * 10) / 10; D.ST.hp = Math.round(D.ST.hp * KD.GEAR_HP); D.me.hp = D.ST.hp; D.me.mp = D.ST.mp; P.st.dxp = 0;
      // a knockout: unless the roll takes the blow, a death, and the pet back up at full health
      D.g.koHook = () => { const dd = (D.g.dmgTaken || 0) - KD.d0f; if (dd > 0 && KD.roll()) { KD.rolled = true; D.g.dmgTaken -= dd; D.me.hp = KD.hp0f; return true; } KD.rolled = true; KD.deaths++; D.me.hp = D.ST.hp; return true; };
      KD.hp = D.me.hp; };
    function alive(m) { return m && !m.dead && !m.fobj && !m.under && !m.falling && m.hp > 0; }
    function bot(D, dt) { const me = D.me, g = D.g, ST = D.ST; if (me.dead) return;
      // where to go
      const R = D.RIFT, FD = D.FD, boss = FD && FD.S ? FD.S.m : null; let tgt = null, keep = 0.35;
      let hp = null; try { hp = R && R.hintObj ? R.hintObj() : null; } catch (e) { hp = null; }
      if (hp && R.self.done) hp = null;
      if (hp) { KD.hint = { x: hp.x, y: hp.y, t: KD.t }; }
      else if (KD.hint && (KD.t - KD.hint.t > 4 || Math.hypot(me.x - KD.hint.x, me.y - KD.hint.y) < 0.5 && KD.t - KD.hint.t > 2)) KD.hint = null;
      if (KD.hint) tgt = KD.hint;
      else if (alive(boss)) { tgt = boss; keep = (boss.r || 2) + 3.2; KD.bossSeen = true; }
      else if (R && R.self && R.self.mod && R.self.mod.fonts && R.self.mod.S && R.self.mod.S.wave >= 0 && !R.self.done) {   // (Rift 10's Painted Horde, every colour at once: fight your colour, else take the colour of the nearest)
        const S = R.self.mod.S; let mine = null, any = null, bm = 1e9, ba = 1e9; for (const m of D.mons) { if (!alive(m) || !m.tint) continue; const d = Math.hypot(m.x - me.x, m.y - me.y); if (m.tint === S.paint && d < bm) { bm = d; mine = m; } if (d < ba) { ba = d; any = m; } }
        if (mine) { tgt = mine; keep = 3.2 + (mine.r || 0.4); } else if (any) { tgt = R.self.mod.fonts.find(f => f.k === any.tint); keep = 0.3; } }
      if (!tgt && !KD.hint && !alive(boss)) { let best = null, bd = 1e9; for (const m of D.mons) { if (!alive(m) || m.optional) continue; const bl = KD.black.get(m); if (bl && bl > KD.t) continue; const d = Math.hypot(m.x - me.x, m.y - me.y); if (d < bd) { bd = d; best = m; } } if (best) { tgt = best; keep = 3.2 + (best.r || 0.4); } }
      // a target it cannot reach: given up on for a while
      if (tgt && tgt.hp != null) { const P0 = KD.prog; if (!P0 || P0.m !== tgt) KD.prog = { m: tgt, hp: tgt.hp, d: Math.hypot(tgt.x - me.x, tgt.y - me.y), t: KD.t }; else { const d = Math.hypot(tgt.x - me.x, tgt.y - me.y); if (tgt.hp < P0.hp - 1 || d < P0.d - 1) { P0.hp = tgt.hp; P0.d = d; P0.t = KD.t; } else if (KD.t - P0.t > 10 && tgt !== boss) { KD.black.set(tgt, KD.t + 12); KD.prog = null; } } }
      let mv = [0, 0];
      if (tgt) { const d = Math.hypot(tgt.x - me.x, tgt.y - me.y);
        if (d > keep + 0.3) { const s = D.steerTo(tgt.x, tgt.y); if (s) mv = s; else if (d > 0.3) mv = [(tgt.x - me.x) / d, (tgt.y - me.y) / d]; }
        else if (tgt !== KD.hint && d < keep - 1.2) mv = [(me.x - tgt.x) / (d || 1), (me.y - tgt.y) / (d || 1)]; }
      // standing pools: step out
      for (const z of D.zones) { if (z.kind === 'warn' || z.own === 'pet' || !(z.dps > 0 || z.dmg > 0)) continue; const dx = me.x - z.x, dy = me.y - z.y, d = Math.hypot(dx, dy); if (d < (z.r || 1) + me.r) { mv = [dx / (d || 1), dy / (d || 1)]; break; } }
      const FS = FD && FD.S; if (FS && FS.hz) for (const z of FS.hz) { if (!z.dmg && !z.dps) continue; const inside = FD.FX && FD.FX.inShape ? FD.FX.inShape(z, me.x, me.y, me.r) : Math.hypot(me.x - z.x, me.y - z.y) < (z.r || 1); if (inside) { const dx = me.x - z.x, dy = me.y - z.y, d = Math.hypot(dx, dy) || 1; mv = [dx / d, dy / d]; break; } }
      const S = D.stick; S.id = 1; S.ox = 0; S.oy = 0; S.x = mv[0] * 46; S.y = mv[1] * 46;
      // attack all the time; Strong and Ultimate whenever ready
      g.tapBuf = 0.2; g.tapAim = null;
      const near = D.mons.some(m => !m.dead && Math.hypot(m.x - me.x, m.y - me.y) < 8);
      if (near && g.cdS <= 0 && D.KIT.strong && me.mp >= D.KIT.strong.cost) { try { D.useStrong('strong'); } catch (e) {} }
      if (near && g.cdU <= 0 && D.KIT.ult && me.mp >= D.KIT.ult.cost) { try { D.useUlt(); } catch (e) {} } }
    function activeNow(D) { const me = D.me, FD = D.FD; if (FD && FD.S && FD.S.m && !FD.S.m.dead && FD.S.started && FD.S.m.act !== 'sleep' && FD.S.m.act !== 'enter') return true;
      if (D.g.boss && !D.g.boss.dead && D.g.boss.act !== 'sleep') return true;
      for (const m of D.mons) if (!m.dead && !m.fobj && m.aggro && Math.hypot(m.x - me.x, m.y - me.y) < 10) return true;
      for (const z of D.zones) if (z.kind === 'warn' && z.own !== 'pet') return true;
      const amb = D.RIFT && D.RIFT.self && D.RIFT.self.amb; if (amb && amb.C && amb.C.beats && amb.C.beats.some(p => !p.fired && !p.hush && p.dmg)) return true;
      return false; }
    // the representative roll: a blow that lands is rolled through with probability P_DODGE when the roll is ready (its 0.85 s
    // cooldown); a roll gives the dodge's i-frames (0.3 s)
    KD.roll = () => { const D = P.arc.game._dbg; if (KD.dcd > 0) return false; KD.dcd = 0.85; if (KD.brng() >= KD.P_DODGE) return false; KD.dodges++; D.me.inv = Math.max(D.me.inv, 0.3); return true; };
    KD.step = (n, dt) => { const D = P.arc.game._dbg, nat = Math.random; Math.random = KD.grng;
      try { for (let i = 0; i < n && !KD.done; i++) {
          P.st.dxp = 0; bot(D, dt); const d0 = D.g.dmgTaken || 0, hp0 = D.me.hp; KD.d0f = d0; KD.hp0f = hp0; KD.rolled = false;
          P.arc.t += dt; P.arc.game.update(dt); KD.t += dt; KD.dcd = Math.max(0, KD.dcd - dt);
          let dd = (D.g.dmgTaken || 0) - d0;
          if (dd > 0 && !KD.rolled && KD.roll()) { D.g.dmgTaken -= dd; D.me.hp = Math.max(D.me.hp, hp0); dd = 0; }
          if (dd > 0) { KD.dmg += dd; KD.hurtF++; KD.maxHit = Math.max(KD.maxHit, dd / D.ST.hp); }
          const drop = hp0 - D.me.hp; if (drop > dd + 0.5 && KD.deaths === KD.deaths) KD.other += Math.max(0, drop - dd);
          if (activeNow(D)) KD.act += dt;
          if (D.me.dead) { KD.deaths++; D.me.dead = false; D.me.hp = D.ST.hp; }
          const FD = D.FD, R = D.RIFT, fin = KD.kind === 'boss' ? !!(FD && FD.S && FD.S.m && FD.S.m.dead) || D.g.won : !!(R && R.self && R.self.done) || D.g.won;
          if (fin) { KD.done = true; KD.clearT = KD.t; } } }
      finally { Math.random = nat; }
      return KD.res(); };
    KD.res = () => { const D = P.arc.game._dbg; return { t: +KD.t.toFixed(2), act: +KD.act.toFixed(2), dmg: Math.round(KD.dmg), dpm: KD.act > 0 ? Math.round(KD.dmg / (KD.act / 60)) : 0, deaths: KD.deaths, maxHit: +(KD.maxHit * 100).toFixed(1), hurtF: KD.hurtF, dodges: KD.dodges, other: Math.round(KD.other), done: KD.done, clearT: KD.done ? +KD.clearT.toFixed(1) : null, petHp: Math.round(D.ST.hp), goal: (() => { try { return D.RIFT.goal(); } catch (e) { return ''; } })(), mons: D.mons.filter(m => !m.dead && !m.fobj).length, kills: D.g.kills, bossK: D.FD && D.FD.S && D.FD.S.m ? +(D.FD.S.m.hp / D.FD.S.m.maxhp).toFixed(3) : null }; };
    KD.end = () => { try { P.arc.api.finish = KD.api0; } catch (e) {} try { P.closeArcade(true); } catch (e) {} };
  }, [LVL, SEALS, P_DODGE, GEAR, GEAR_HP]);
  // TUNE (exploration only): {"rift":{defRift keys},"miniHp":x (the fight stages' mini health),"fiends":{"id":{"hpK":x,"dmgK":y}}}, laid on the
  // live definitions before any stage starts (riftDef and riftFiend read them at each start)
  if (A.TUNE) { const tl = await page.evaluate(([RIFT, T]) => { const P = window.__pp, R = P.RIFT_BY_ID[RIFT]; T = JSON.parse(T);
    if (T.rift) Object.assign(R, T.rift); if (T.miniHp != null) for (const s of R.stages) if (s.kind === 'fight') s.hpK = T.miniHp;
    window.KD.fiendT = T.fiends || null;
    return JSON.stringify({ monEase: R.monEase, monHpK: R.monHpK, miniDmg: R.miniDmg, miniHp: R.stages.filter(s => s.kind === 'fight').map(s => s.hpK), fiends: T.fiends || null }); }, [RIFT, A.TUNE]); if (!tuneShown) console.log('# TUNE', tl); }
  return true; }
  let tuneShown = false; await fresh(); tuneShown = true;
  const info = await page.evaluate(RIFT => { const P = window.__pp, R = P.RIFT_BY_ID[RIFT]; return { n: R.stages.length, stages: R.stages.map(s => ({ kind: s.kind === 'puzzle' ? (s.trial ? 'trial' : 'puzzle') : s.kind, name: s.name || s.bossName || s.boss })), pet: (() => { const k = P.dun.petKit(P.st); return { lvl: P.st.dlv, el: k.el || (k.stats && k.stats.el), hp: k.stats && k.stats.hp, atk: k.stats && k.stats.atk, normal: k.normal && k.normal.key, strong: k.strong && k.strong.key, ult: k.ult && k.ult.key }; })() }; }, RIFT);
  console.log(`# ${RIFT}: ${info.n} stages; pet ${JSON.stringify(info.pet)}; DT ${DT.toFixed(4)} s; P_DODGE ${P_DODGE}; GEAR ${GEAR}; GEAR_HP ${GEAR_HP}; seeds ${SEEDS.join(',')}`);
  const stages = (A.STAGES ? A.STAGES.split(',').map(Number) : info.stages.map((s, i) => i)).filter(i => info.stages[i] && info.stages[i].kind !== 'puzzle');   // (trials are fought: kept; pure puzzles left out)
  const all = [];
  const done0 = new Set(); if (A.RESUME && OUT && fs.existsSync(OUT)) for (const r of readRows(OUT)) if (r.rift === RIFT) { done0.add(r.stage + ':' + r.seed); all.push(r); }
  for (const st of stages) {
    const S = info.stages[st]; if (st !== stages[0]) await fresh();
    for (const seed of SEEDS) { if (done0.has(st + ':' + seed)) continue;
      for (let attempt = 0; ; attempt++) { try {
      const t0 = Date.now();
      await page.evaluate(([RIFT, st, seed]) => { const P = window.__pp; window.KD.seed = seed; if (P.arc.open) P.closeArcade(true); P.st.energy = 999; P.st.dlv = window.KD.LVL; P.st.dxp = 0; P.openMap(); P.dun.setMapTab('rift', true); P.startRift(RIFT, st); }, [RIFT, st, seed]);
      await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 600000, polling: 250 });
      await page.evaluate(([st, kind, seed]) => { window.__pp.beginPlay(); window.KD.begin(st, kind, seed); }, [st, S.kind, seed]);
      let r; const cap = +(A['CAP_' + S.kind.toUpperCase()] || CAP);
      for (;;) { r = await page.evaluate(([n, dt]) => window.KD.step(n, dt), [Math.round(20 / DT), DT]); if (r.done || r.t >= cap) break; }
      await page.evaluate(() => window.KD.end());
      const row = Object.assign({ rift: RIFT, stage: st, kind: S.kind, name: S.name, seed, cap, wallS: Math.round((Date.now() - t0) / 1000) }, r);
      all.push(row); if (OUT) fs.appendFileSync(OUT, JSON.stringify(row) + '\n');
      console.log(`${RIFT} s${st} ${S.kind.padEnd(5)} ${String(S.name).slice(0, 26).padEnd(26)} seed ${seed}: dpm ${String(r.dpm).padStart(6)} dmg ${String(r.dmg).padStart(7)} act ${String(r.act).padStart(6)}s t ${String(r.t).padStart(6)}s ${r.done ? 'clear ' + r.clearT + 's' : 'NOT DONE (' + r.goal + ')'} kills ${r.kills}${r.bossK != null ? ' bossHP ' + r.bossK : ''} deaths ${r.deaths} maxHit ${r.maxHit}% rolls ${r.dodges}/${r.hurtF + r.dodges} other ${r.other} [${row.wallS}s wall]`);
      break; } catch (e) { console.log(`# s${st} seed ${seed}: ${String(e.message || e).split('\n')[0]} (attempt ${attempt + 1})`); if (attempt >= 1) break; await fresh(); } }
    }
  }
  console.log('# medians per stage');
  for (const st of stages) { const m = stageMed(all, st); if (!m) continue; console.log(`${RIFT} s${st} ${m.kind.padEnd(5)} ${String(m.name).slice(0, 26).padEnd(26)} dpm ${m.dpm} dmg ${m.dmg} act ${m.act.toFixed(1)} clear ${m.cleared}/${m.n} ${m.clearT != null ? m.clearT.toFixed(1) + 's' : '-'} deaths ${m.deaths} (max ${m.deathsMax}) maxHit ${m.maxHit}%`); }
  const Pz = pooled(all); console.log(`# pooled DPM (median over seeds): all ${Pz.all.toFixed(0)} · normal waves ${Pz.normal.toFixed(0)} · bosses ${Pz.boss.toFixed(0)}`);
  if (errors.length) console.log('PAGE ERRORS', errors.slice(0, 5));
  await browser.close();
})();
