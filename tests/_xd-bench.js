// v487 YC: eight stages now (the FUNERAL dropped): sections 1 / 4, beasts 2 / 5 / 7 (Orryg 7), dungeons 0 / 3 / 6 unchanged.
// v485 YC: Rift 12 has nine stages: its three elemental dungeons (0 Light, 3 Dark, 6 Thunder: kind 'fight', played by KD's own
// player as every rift's fight floors are) before the sections (1, 4, 7) and the beasts (2, 5, 8); the practised player's stage
// numbers follow. TUNE also takes "stages": { "<i>": { any stage entry keys, e.g. "cathK": { "hp": 1.1, "dmg": 0.9 } } }.
// Measure the dungeons against Rift 11's fight floors: RIFT=threshold STAGES=0,3,6 vs RIFT=choir STAGES=0,3,6 (KIND=fight in COMPARE).
// v484 XD: tests/_kd-bench.js (v482 KD) with ONE addition, a scripted practised player for Rift 12 (RIFT=threshold), so its
// sections can be played at all and its bosses' counters are done correctly and in time; every other rule below is KD's own
// (the same pet, level, equipment, fixed steps, seeds, representative roll, measures), so Rift 11 measured here is measured
// exactly as KD measured it. Rift 12's player (KD.plan, installed only for 'threshold'):
//   sections: fights a pack that guards the next step (the gallery's guards, the ring's two packs, the hall's packs, the execution's
//     mites), then works the real controls by standing in their rings: the coffin's turn / anchor stations along the shortest
//     linked-rotation solution (CATH_STAGES.CITY.solve), the stair, the two seals after their packs; the orrery's four worlds
//     carried Cinder > Tide > Prism > Seed; the funeral's rehearsal, the three pads, the wheel to Eye, the lever (2 s channel), the
//     star carried to the anchor. Monsters awake within reach are fought before walking on.
//   Irix: on the bell it reads the beam's preview (P.pv.bell), solves the pairing that lands on the plate and stands at the
//     pedestal that gets there in the fewest steps. Ulthess: on an overload it stands in the consumer pylon's ring through the
//     channel and the Echo. Orryg: the wound like the bell; phase 2 drains (leeches that block the drain are struck first);
//     phase 3's ritual: the wheel to Eye on beat one, the lever's channel on beat two, the star to the anchor on beat three.
//   It never reads a tell to dodge it (KD's representative roll stands for dodging, as for every rift).
// Extra per run: `ext` (the boss's own counters: bells, drains, wounds, rituals, fails; the section's resets) for the report.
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
function pooled(rows) { const seeds = [...new Set(rows.map(r => r.seed))], cat = { all: r => true, normal: r => r.kind !== 'boss', boss: r => r.kind === 'boss', fight: r => r.kind === 'fight' /* v485 YC */ }, out = {};
  for (const k in cat) { const per = seeds.map(sd => { const R = rows.filter(r => r.seed === sd && cat[k](r)); const d = R.reduce((a, r) => a + r.dmg, 0), t = R.reduce((a, r) => a + r.act, 0); return t > 0 ? d / (t / 60) : 0; }); out[k] = med(per); }
  return out; }
function stageMed(rows, st) { const R = rows.filter(x => x.stage === st); if (!R.length) return null; const c = R.filter(x => x.done);
  return { stage: st, kind: R[0].kind, name: R[0].name, n: R.length, dpm: med(R.map(x => x.dpm)), dmg: med(R.map(x => x.dmg)), act: med(R.map(x => x.act)), cleared: c.length, clearT: c.length ? med(c.map(x => x.clearT)) : null, clearMax: c.length ? Math.max(...c.map(x => x.clearT)) : null, deaths: med(R.map(x => x.deaths)), deathsMax: Math.max(...R.map(x => x.deaths)), maxHit: Math.max(...R.map(x => x.maxHit)) }; }
const readRows = f => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
if (A.COMPARE) {   // COMPARE=ref.jsonl,new.jsonl[,new2.jsonl...]: the reference = 100
  const files = A.COMPARE.split(','), sets = files.map(readRows).map(R => A.KIND ? R.filter(r => r.kind === A.KIND) : R) /* v485 YC: KIND=fight */, P0 = pooled(sets[0]);
  for (let i = 0; i < files.length; i++) { const rows = sets[i], P = pooled(rows), stages = [...new Set(rows.map(r => r.stage))].sort((a, b) => a - b);
    console.log(`\n== ${path.basename(files[i])} (${rows[0].rift}, ${new Set(rows.map(r => r.seed)).size} seeds): DPM all ${P.all.toFixed(0)} = ${(P.all / P0.all * 100).toFixed(1)} · normal waves ${P.normal.toFixed(0)} = ${(P.normal / P0.normal * 100).toFixed(1)} · bosses ${P.boss.toFixed(0)} = ${(P.boss / P0.boss * 100).toFixed(1)} · fight floors ${P.fight.toFixed(0)} = ${(P.fight / P0.fight * 100).toFixed(1)}`);
    for (const st of stages) { const m = stageMed(rows, st); console.log(`  s${st} ${m.kind.padEnd(5)} ${String(m.name).slice(0, 24).padEnd(24)} dpm ${String(Math.round(m.dpm)).padStart(6)} dmg ${String(Math.round(m.dmg)).padStart(7)} act ${m.act.toFixed(0).padStart(4)}s clear ${m.cleared}/${m.n} ${m.clearT != null ? m.clearT.toFixed(0) + 's (max ' + m.clearMax.toFixed(0) + ')' : '-'} deaths ${m.deaths} (max ${m.deathsMax}) maxHit ${m.maxHit}%`); } }
  process.exit(0); }
// v484 XD: Rift 12's practised player (page side; see the header). KD.plan(D) -> null (KD's own choice) | { mon } (fight it) |
// { x, y, ok, tol } (walk there and stand still once ok / within tol: a control's ring)
function installPlan(HOLD_ATK) {
  const KD = window.KD; KD.HOLD_ATK = !!(HOLD_ATK & 1); KD.TRACE = !!(HOLD_ATK & 2); KD.ADDS = !!(HOLD_ATK & 4);
  const alive = m => m && !m.dead && !m.fobj && !m.under && !m.falling && m.hp > 0, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const fight = (me, L) => { let b = null, bd = 1e9; for (const m of L) { if (!alive(m)) continue; const bl = KD.black.get(m); if (bl && bl > KD.t) continue; const d = dist(m, me); if (d < bd) { bd = d; b = m; } } return b ? { mon: b } : null; };
  const at = (s, dx, dy) => ({ x: s.x + (dx == null ? 0.1 : dx), y: s.y + (dy == null ? 0.35 : dy), ok: !!s.near, tol: (s.r || 0.7) * 0.6 });   // (a station: its own `near`)
  const spot = (x, y, r) => ({ x, y, ok: false, tol: r });
  // monsters awake and near (or simply close): fought before walking on
  const threats = (D, me) => D.mons.filter(m => alive(m) && !m.optional && !m.boss && ((m.aggro && dist(m, me) < 12) || dist(m, me) < 7));
  const anyMon = (D, me) => fight(me, D.mons.filter(q => alive(q) && !q.optional && !q.boss));
  // the pedestal that makes the beam's route land on `want` soonest (steps x (hold + settle) + the walk), or null when it already does
  function pedFor(P, key, want, me) { const pv = P.pv[key]; if (!pv || !pv.entry) return null; const src = typeof pv.src === 'function' ? pv.src() : pv.src, tg = typeof pv.targets === 'function' ? pv.targets() : pv.targets;
    const w = P.solve(src, pv.entry, tg, want); if (w < 0 || w === P.pair) return null; const up = (w - P.pair + 3) % 3, dn = (P.pair - w + 3) % 3;
    let best = null, bc = 1e9; for (const p of P.peds) { const n = p.dir > 0 ? up : dn, c = n * (P.hold + P.settle) + dist(p, me) / 4.3; if (c < bc) { bc = c; best = p; } }
    return best ? { x: best.x, y: best.y + 0.45, ok: !!best.near, tol: 0.5 } : null; }
  const pylonAt = F => { const i = F.need(); if (i < 0) return null; const p = F.pylons[i], C = F.C, d = Math.hypot(C.x - p.x, C.y - p.y) || 1, k = Math.min(0.7, F.ringR * 0.45); return { x: p.x + (C.x - p.x) / d * k, y: p.y + (C.y - p.y) / d * k, ok: !!p.here, tol: 0.3 }; };
  // the ritual's run (the funeral's execution and Orryg's phase 3): the wheel to Eye, the lever on beat two, the star to the anchor
  function ritualRun(D, me, Rr) { const RS = Rr.S, P = Rr.P, anc = { x: P.anchor.x, y: P.anchor.y, ok: Math.hypot(me.x - P.anchor.x, me.y - P.anchor.y) < (Rr.anchorR || 1.35) - 0.45, tol: 0.4 };
    if (RS.beat === 0) return RS.gate !== 'eye' ? at(Rr.wheel) : at(Rr.lever);
    if (RS.beat === 1) { if (!RS.fired) return RS.gate !== 'eye' ? at(Rr.wheel) : at(Rr.lever); return anc; }
    return anc; }
  function coffin(D, me, m, R) { const S = m.S; if (!S || R.self.done) return null; const th = threats(D, me);
    if (S.where === 'gallery') { const g = (m.guards || []).filter(alive); if (g.length) return fight(me, g); if (th.length) return fight(me, th);
      const CITY = m.CS.CITY; if (!CITY.solved(S.st)) { const k = CITY.key(S.st); if (KD.solK !== k) { KD.solK = k; KD.sol = CITY.solve(S.st); } const h = KD.sol && KD.sol[0]; if (!h) return null;
        return h.op === 'turn' ? at(m.ST.turn[h.d]) : at(m.ST.anchor[h.d || S.st.anchor]); }
      return at(m.ST.stair); }
    if (th.length) return fight(me, th); const sw = (m.packSW || []).filter(alive), se = (m.packSE || []).filter(alive);
    if (sw.length) return fight(me, sw); if (!S.seals.bell) return at(m.sealBell); if (se.length) return fight(me, se); if (!S.seals.eye) return at(m.sealEye);
    return anyMon(D, me); }
  function orrery(D, me, m, R) { const S = m.S; if (!S || R.self.done) return null; const pk = (m.packA || []).concat(m.packB || []).filter(alive); if (pk.length) return fight(me, pk);
    const th = threats(D, me); if (th.length) return fight(me, th);
    if (!S.closed && !(S.st && S.st.complete)) { const cyc = ['cinder', 'tide', 'prism', 'seed'], pl = id => m.plinths.find(p => p.id === id).obj;
      for (let i = 0; i < 4; i++) { if (S.slots[i] === cyc[i]) continue; if (S.carry === cyc[i]) return at(m.sockets[i].obj); if (S.carry) return at(pl(S.carry)); if (S.slots[i]) return at(m.sockets[i].obj); return at(pl(cyc[i])); } }
    return anyMon(D, me); }
  function funeral(D, me, m, R) { const Rr = m.R; if (!Rr || R.self.done) return null; const RS = Rr.S, P = Rr.P, wait = spot(P.anchor.x, P.anchor.y - 3, 0.5);
    const hall = (m.hall || []).filter(alive); if (hall.length) return fight(me, hall); const g2 = (m.guards2 || []).filter(alive); if (g2.length) return fight(me, g2);
    if (RS.mode === 'run') return ritualRun(D, me, Rr);
    if (RS.done) return anyMon(D, me);
    const th = threats(D, me); if (th.length) return fight(me, th);
    if (RS.mode === 'fail' || RS.mode === 'rehearse') return wait;
    if (!m.S.g2Up) return RS.rehearsals === 0 ? at(Rr.score) : wait;
    const want = ['veil', 'catch', 'ground']; for (let i = 0; i < 3; i++) { if (RS.plan[i] === want[i]) continue; return RS.plan.length > i ? at(Rr.pads[RS.plan[i]]) : at(Rr.pads[want[i]]); }
    if (RS.gate !== 'eye') return at(Rr.wheel); return at(Rr.lever); }
  const memOf = D => (D.FD && D.FD.S && D.FD.S.started ? D.FD.S.mem : null);
  /* <v486 ZI: Irix's dodge rules> its direct attacks (the talon stomp's spot, the bite's lane, the tiles' spots: RIG.dangers(M)) are
     read once they have shown for REACT s; a pet inside one (with a margin) steps to the nearest point outside every live mark, on the
     court and off its body, still attacking (`atk`). Its signature acts are left to KD's roll as before (HOLD_ATK bit 8, an option, off by default: also
     step out of the Second Footfall's half, the charge's exit lane and the echo once shown). */
  function irixDodge(D, me, M) { const RG = window.__pp.FIEND_DEFS.irix.RIG, REACT = 0.3, mg = (me.r || 0.4) + 0.45, C = D.FD.FX.C, body = D.FD.S.m, Z = [];
    if (!(HOLD_ATK & 16)) for (const z of RG.dangers(M)) if (z.t >= REACT) Z.push(z);   // (HOLD_ATK bit 16: the direct attacks NOT read either: KD's roll alone, a measure of the worst case)
    if (HOLD_ATK & 8) { if (M.half && M.half.s <= 2) Z.push({ shape: 'half', n: M.half.n }); if (M.A && M.A.k === 'charge' && M.A.step >= 1 && M.A.lane) Z.push(Object.assign({ shape: 'line' }, M.A.lane)); if (M.echo && !M.echo.done && M.echo.lane) Z.push(Object.assign({ shape: 'line' }, M.echo.lane)); }
    if (!Z.length) return null;
    const inZ = (x, y, k) => Z.some(z => { if (z.shape === 'circle') return Math.hypot(x - z.x, y - z.y) < z.r + k; if (z.shape === 'half') return (x - C.x) * z.n[0] + (y - C.y) * z.n[1] > -k;
      const ca = Math.cos(z.a), sa = Math.sin(z.a), rx = x - z.x, ry = y - z.y, al = rx * ca + ry * sa, of = Math.abs(-rx * sa + ry * ca); return al > -k && al < z.len + k && of < z.w / 2 + k; });
    if (!inZ(me.x, me.y, mg - 0.2)) return null;
    const a0 = Math.atan2(me.y - body.y, me.x - body.x);
    for (const rad of [1, 1.6, 2.2, 2.9, 3.6, 4.4, 5.4, 6.6, 8, 10]) for (let i = 0; i < 16; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, x = me.x + Math.cos(a) * rad, y = me.y + Math.sin(a) * rad;
      if (Math.hypot(x - C.x, y - C.y) > C.R - 1.6 || Math.hypot(x - body.x, y - body.y) < 3.2 || inZ(x, y, mg)) continue; return { x, y, ok: false, tol: 0.3, atk: true }; }
    return null; }
  function irix(D, me) { const M = memOf(D); if (!M || !M.P) return null; const P = M.P; if (M.A && M.A.k === 'bell' && M.A.step === 1 && P.armed && !P.locked) return pedFor(P, 'bell', 'plate', me); return irixDodge(D, me, M); }
  /* </v486 ZI> */
  /* <v486 ZU: Ulthess's dodge rules> her direct strikes (tells with s.direct: the spear's lanes, the snap's wedge, the pounce's landing,
     a flung world's spot) are read once they have shown for REACT s; a pet inside one (with a margin) steps to the nearest point outside
     every live tell of hers, on the disc, still attacking (`atk`, as Irix's). An overload's ring comes first (none of these runs during
     one). Her mechanics (threads, the Orbital Step, the seasons) are left to KD's roll as before. HOLD_ATK bit 16: not read (roll alone). */
  function ulthessDodge(D, me, M) { if (HOLD_ATK & 16) return null; const RG = window.__pp.FIEND_DEFS.ulthess.RIG, REACT = 0.3, mg = (me.r || 0.4) + 0.45, C = M.C, R = RG.R;
    const live = M.tells.filter(s => !s.done && s.kind !== 'wave' && s.t >= s.arm), Z = live.filter(s => s.direct && s.t - s.arm >= REACT); if (!Z.length) return null;
    if (!Z.some(s => RG.tellShape(s, me.x, me.y, mg - 0.2))) return null;
    const bad = (x, y) => Math.hypot(x - C.x, y - C.y) > R - 1.6 || live.some(s => (s.direct ? s.t - s.arm >= REACT : true) && RG.tellShape(s, x, y, mg)), a0 = Math.atan2(me.y - C.y, me.x - C.x) + Math.PI;
    for (const rad of [1, 1.6, 2.2, 2.9, 3.6, 4.4, 5.4, 6.6, 8]) for (let i = 0; i < 16; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, x = me.x + Math.cos(a) * rad, y = me.y + Math.sin(a) * rad; if (bad(x, y)) continue; return { x, y, ok: false, tol: 0.3, atk: true }; }
    return null; }
  function ulthess(D, me) { const M = memOf(D), F = M && M.F; if (!F || !F.ov || (F.ov.st !== 'charge' && F.ov.st !== 'echo')) return M && M.tells ? ulthessDodge(D, me, M) : null; return pylonAt(F); }
  /* </v486 ZU> */
  /* <v486 ZO: Orryg's dodge rules> his direct attacks (strikes with s.direct in M.Q: the slams' and stabs' marks, the lash's line; and his
     hunting motes) are read once a mark has shown for REACT s; a pet inside one (with a margin), or with a hunting mote closing within MOTE_R
     tiles, steps to the nearest point outside every live mark of his (his mechanics' too, as places not to step into) and away from the motes,
     on the solid disc, still attacking (`atk`). A mark that still follows the pet keeps it moving until it commits, which is the counter. His
     mechanics (the door's sweep, the ceiling, the sectors, the rings, the geometry) are left to KD's roll as before. HOLD_ATK bit 16: not read. */
  function orrygDodge(D, me, M) { if (HOLD_ATK & 16) return null; const RG = window.__pp.FIEND_DEFS.orryg.RIG, REACT = 0.3, MOTE_R = 2.6, mg = (me.r || 0.4) + 0.45, C = D.FD.FX.C, body = D.FD.S.m;
    const live = M.Q.filter(s => !s.fired && s.t >= 0), Z = live.filter(s => s.direct && s.t >= REACT), hunt = (M.motes || []).filter(q => q.ph === 'hunt' || (q.ph === 'fall' && q.t > q.fall - 0.45));
    const moteAt = q => ({ x: q.x + (q.vx || 0) * 0.3, y: q.y + (q.vy || 0) * 0.3 }), nearMote = (x, y, k) => hunt.some(q => { const p = moteAt(q); return Math.hypot(x - p.x, y - p.y) < k; });
    /* v490 ZO: his barrage's shards: a shard that will pass within reach in the next half second is read like a mark */ const shots = (M.shots || []).filter(q => !q.hit), nearShot = (x, y, k) => shots.some(q => { for (const tt of [0, 0.15, 0.3, 0.45]) if (Math.hypot(x - q.x - q.vx * tt, y - q.y - q.vy * tt) < k) return true; return false; });
    if (!Z.some(s => RG.inStrike(s, me.x, me.y, mg - 0.2)) && !nearMote(me.x, me.y, MOTE_R) && !nearShot(me.x, me.y, mg + 0.15)) return null;
    const bad = (x, y) => Math.hypot(x - C.x, y - C.y) > 15.6 || Math.hypot(x - body.x - (M.heartOff ? M.heartOff[0] : 0), y - body.y - (M.heartOff ? M.heartOff[1] : 0)) < 2.2 || live.some(s => (s.direct ? s.t >= REACT : true) && RG.inStrike(s, x, y, mg)) || nearMote(x, y, MOTE_R + 0.6) || nearShot(x, y, mg + 0.3) /* v490 ZO */;
    const away = hunt.length ? hunt.reduce((a, q) => { const d = Math.hypot(me.x - q.x, me.y - q.y) || 1; return [a[0] + (me.x - q.x) / d / d, a[1] + (me.y - q.y) / d / d]; }, [0, 0]) : [me.x - C.x, me.y - C.y], a0 = Math.atan2(away[1], away[0]);
    for (const rad of [1, 1.6, 2.2, 2.9, 3.6, 4.4, 5.4, 6.6, 8]) for (let i = 0; i < 16; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, x = me.x + Math.cos(a) * rad, y = me.y + Math.sin(a) * rad; if (bad(x, y)) continue; return { x, y, ok: false, tol: 0.3, atk: true }; }
    return null; }
  /* </v486 ZO> */
  function orryg(D, me, mod) { const M = memOf(D); if (!M || !M.P || !mod) return null; const P = mod.P, F = mod.F, Rr = mod.R;
    // (the report: each wound act's outcome: returned, missed, or cut short by a phase change)
    { const A = M.A && M.A.kind === 'wound' ? M.A : null; if (KD.wA && KD.wA !== A) { const W = KD.wA; KD.wo = KD.wo || { ok: 0, miss: 0, cut: 0 }; if (M.stat.woundOk > KD.wOk0) KD.wo.ok++; else if (D.FD.S.phase !== KD.wPh) KD.wo.cut++; else KD.wo.miss++; KD.wA = null; void W; }
      if (A && !KD.wA) { KD.wA = A; KD.wOk0 = M.stat.woundOk; KD.wPh = D.FD.S.phase; } }
    void Rr;   /* v487 ZO: no ritual in his phase 3 any more (Return to the Heart: a pedestal, below) */
    if (F && F.ov && (F.ov.st === 'charge' || F.ov.st === 'echo')) { if (F.pylons.some(p => p.blocked)) { const L = D.mons.filter(q => alive(q) && q.type === 'worldleech'); if (L.length) return fight(me, L); } return pylonAt(F); }
    if (KD.TRACE && M.A && M.A.kind === 'wound' && P && (!KD.trT || KD.t - KD.trT > 0.4)) { KD.trT = KD.t; const pv = P.pv.wound; let w = null; try { w = pv ? P.solve(pv.src, pv.entry, pv.targets, 'wound') : 'nopv'; } catch (e) { w = 'err'; } (KD.trace = KD.trace || []).push([+KD.t.toFixed(1), +M.A.t.toFixed(1), +M.A.T.toFixed(1), P.pair, w, P.armed ? 1 : 0, P.locked ? 1 : 0, +me.x.toFixed(1), +me.y.toFixed(1), P.peds.map(p => (p.near ? 'N' : '-') + p.ch.toFixed(2) + '/' + p.cool.toFixed(1)).join(' '), +(Math.abs(me.vx || 0) + Math.abs(me.vy || 0)).toFixed(2), M.stat.woundOk]); }
    if (M.A && M.A.kind === 'wound' && P && P.armed && !P.locked) return pedFor(P, 'wound', 'wound', me);
    if (M.A && M.A.kind === 'heart' && P && P.armed && !P.locked) return pedFor(P, 'heart', 'heart', me);   /* v487 ZO: Return to the Heart, as the wound */
    return orrygDodge(D, me, M);   /* v486 ZO: between his mechanics, his direct attacks read */ }
  /* <v488 WC: the Storm Belfry's islands (stage 6)> the player fights the monsters on its own island (KD's nearest-monster rule,
     held to the island); when the island is clear (its held-back monsters too) it walks to the device on the shortest way to the
     nearest island with monsters left (the floor clear: to the exit's island) and rides it as a player does: stands at a zip
     line's end until the trolley takes it, steps onto a launch pad, walks over a bridge. Off the device's end first if it has just
     arrived there (an end is used once a visit). Riding: no orders. Counters for the report: rides by kind */
  function isles(D, me, R) { const CI = window.CATH_ISLES, S = CI && CI.cur(), I = D.M && D.M.isles; if (!S || !I) return null;
    if (!KD.isl || KD.isl.key !== KD.seed + ':' + KD.stage) KD.isl = { key: KD.seed + ':' + KD.stage, zip: 0, launch: 0, zoom: 0, bridge: 0, rideT: 0 };   /* v490 WC: + zoom, per stage */
    if (me.ride) { if (KD.isl.cur !== me.ride) { KD.isl.cur = me.ride; KD.isl[me.ride.kind]++; } KD.isl.rideT += 1 / 30; return { x: me.x, y: me.y, ok: true, tol: 99 }; }
    const here = S.lastIsle, done = R.self.done;
    const bri = new Set([here]); for (const d of I.devs) if (d.kind === 'bridge' && (d.a.isle === here || d.b.isle === here)) bri.add(d.a.isle === here ? d.b.isle : d.a.isle);   // (across a bridge is in reach)
    if (!done) { const L = D.mons.filter(q => alive(q) && !q.optional && !q.boss && (q.isle === here || (bri.has(q.isle) && dist(q, me) < 6))); if (L.length) { const f = fight(me, L); if (f) return f; } }
    const l = done ? (here === I.exit ? null : S.route(here, i => i === I.exit)) : S.live[here] > 0 ? null : S.next(here);
    if (!l) { if (!done && S.left[here] > 0) return null; return null; }
    const e = l.d[l.from], dk = l.d.kind;
    if (dk === 'bridge') { const o = l.d[l.from === 'a' ? 'b' : 'a'], a = o.face + Math.PI; return { x: o.x + Math.cos(a) * 2, y: o.y + Math.sin(a) * 2, ok: false, tol: 0.6 }; }   // (over it and onto the island)
    const d = dist(e, me), used = !e.arm || (dk === 'zip' && e.obj && e.obj.use && e.obj.used);   /* v490 WC: (every end disarmed on arrival; obj.used only for the old stand-still zip) */
    if (used && d < 1.6) { const a = e.face + Math.PI; return { x: e.x + Math.cos(a) * 2.2, y: e.y + Math.sin(a) * 2.2, ok: false, tol: 0.4 }; }
    if (d < 0.5 && S.touch && S.touch.d === l.d && S.touch.side === l.from && !S.pend && S.board) S.board(l.d, l.from);   /* v490 WC: at the ring: press the Jump button (its offer's go(): the same call) */
    return { x: e.x, y: e.y, ok: d < 0.3, tol: 0.25 }; }
  /* </v488 WC> */
  KD.plan = D => { if (KD.rift !== 'threshold') return null; const R = D.RIFT, me = D.me, st = KD.stage; if (!R || !R.self) return null; const mod = R.self.mod || {};
    { let n = 0; for (const q of D.mons) if (alive(q) && !q.boss && !(D.FD && D.FD.S && D.FD.S.m === q)) n++; if (n > (KD.maxAdds || 0)) KD.maxAdds = n; }
    const FS = D.FD && D.FD.S; if (FS && FS.phase !== KD.ph) { KD.ph = FS.phase; (KD.phT = KD.phT || []).push(+KD.t.toFixed(1)); }
    const pl = st === 1 ? coffin(D, me, mod, R) : st === 2 ? irix(D, me) : st === 4 ? orrery(D, me, mod, R) : st === 5 ? ulthess(D, me) : st === 7 ? orryg(D, me, mod) : (st === 6 || st === 0 || st === 3) ? isles(D, me, R) /* v488 WC; v490 WC: all three dungeons are islands */ : null;   // v485 YC: the stages (0 / 3 / 6, the dungeons: KD's own player); v487 YC: eight, the FUNERAL dropped (funeral() kept for its code), Orryg 7
    // (ADDS=1, an option, off by default: in a boss fight, an add within 3.5 tiles is struck when no counter is due)
    if (!pl && KD.ADDS && (st === 2 || st === 5 || st === 7) /* v485 YC; v487 YC: Orryg 7 */) { const L = D.mons.filter(q => alive(q) && !q.boss && !(D.FD && D.FD.S && D.FD.S.m === q) && dist(q, me) < 3.5); if (L.length) return fight(me, L); }
    return pl; };
  // what the report reads: the boss's own tallies (numbers only), its phases' start times, the section's
  KD.ext = D => { const o = { phT: KD.phT || null, maxMons: KD.maxAdds || 0, trace: KD.trace || undefined, wo: KD.wo || undefined, isl: (KD.stage === 6 || KD.stage === 0 || KD.stage === 3) && KD.isl ? /* v490 WC */ Object.assign({}, KD.isl, { cur: undefined, rideT: +KD.isl.rideT.toFixed(1) }) : undefined /* v488 WC */ }, M = memOf(D); if (M && M.stat) for (const k in M.stat) if (typeof M.stat[k] === 'number') o[k] = M.stat[k];
    const mod = D.RIFT && D.RIFT.self && D.RIFT.self.mod; if (mod && mod.S && KD.stage === 1 /* v485 YC: the coffin */) Object.assign(o, { turns: mod.S.turns, where: mod.S.where });
    if (mod && mod.R && mod.R.S) Object.assign(o, { runs: mod.R.S.runs, ritual: mod.R.S.mode }); if (mod && mod.F && mod.F.stat) o.feed = Object.assign({}, mod.F.stat); return o; };
  KD.begin0 = KD.begin0 || KD.begin; KD.begin = (stage, kind, seed) => { KD.begin0(stage, kind, seed); KD.ph = null; KD.phT = []; KD.maxAdds = 0; KD.trace = null; KD.trT = 0; KD.wA = null; KD.wo = null; KD.solK = null; KD.sol = null; };
  KD.rift = 'threshold'; }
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
      Object.assign(KD, { walkT: 0, holdT: 0, planErr: null, dcd: 0, d0f: 0, hp0f: 0, rolled: false, stage, kind, seed, grng: mb(seed * 104729 + 7), brng: mb(seed * 31 + 5), t: 0, act: 0, dmg: 0, deaths: 0, maxHit: 0, hurtF: 0, dodges: 0, other: 0, done: false, clearT: -1, hint: null, black: new Map(), prog: null, bossSeen: false, dmg0: D.g.dmgTaken || 0, finished: false });
      // the bench's equipment: the pet's attack and health scaled once (the same for every run); no levelling inside a run
      D.ST.atk = Math.round(D.ST.atk * KD.GEAR * 10) / 10; D.ST.hp = Math.round(D.ST.hp * KD.GEAR_HP); D.me.hp = D.ST.hp; D.me.mp = D.ST.mp; P.st.dxp = 0;
      // a knockout: unless the roll takes the blow, a death, and the pet back up at full health
      D.g.koHook = () => { const dd = (D.g.dmgTaken || 0) - KD.d0f; if (dd > 0 && KD.roll()) { KD.rolled = true; D.g.dmgTaken -= dd; D.me.hp = KD.hp0f; return true; } KD.rolled = true; KD.deaths++; D.me.hp = D.ST.hp; return true; };
      // (v484 XD: who dealt it: a pass-through ward tallies each landed blow by its source's kind; committed below only for blows that
      // stayed landed after the roll; a share, for the report)
      // (hurtPet reads src.belHard of a monster source once a blow has passed the roll and the i-frames: a getter on each monster
      // that answers undefined (no change) names the source; a blow with no monster source is 'other')
      KD.by = {}; KD.byMax = {}; KD.unit = {}; KD.pend = [];
      KD.hp = D.me.hp; };
    function alive(m) { return m && !m.dead && !m.fobj && !m.under && !m.falling && m.hp > 0; }
    function bot(D, dt) { const me = D.me, g = D.g, ST = D.ST; if (me.dead) return;
      // where to go
      const R = D.RIFT, FD = D.FD, boss = FD && FD.S ? FD.S.m : null; let tgt = null, keep = 0.35;
      // (v484 XD: Rift 12's practised player: a control to stand at, or a monster to fight; null = KD's own choice)
      let pl = null; if (KD.plan) { try { pl = KD.plan(D); } catch (e) { KD.planErr = String(e && e.message || e); pl = null; } } KD.pl = pl;
      if (pl && pl.x != null) { const d = Math.hypot(pl.x - me.x, pl.y - me.y), go = !pl.ok && d > (pl.tol || 0.3); let mv = [0, 0]; if (go) { const s = D.steerTo(pl.x, pl.y); if (s) mv = s; else mv = [(pl.x - me.x) / d, (pl.y - me.y) / d]; }
        const S0 = D.stick; S0.id = 1; S0.ox = 0; S0.oy = 0; S0.x = mv[0] * 46; S0.y = mv[1] * 46; if (go) KD.walkT += dt; else KD.holdT += dt;
        // (standing in a control's ring: the normal attack only, never a Strong or an Ultimate that would carry the pet off it)
        g.tapBuf = (KD.HOLD_ATK || pl.atk) /* v486 ZO: a dodge step (atk) keeps attacking */ ? 0.2 : 0; g.tapAim = null; return; }
      let hp = null; try { hp = !KD.plan && R && R.hintObj ? R.hintObj() : null; } catch (e) { hp = null; }
      if (hp && R.self.done) hp = null;
      if (pl && pl.mon) { tgt = pl.mon; keep = 3.2 + (pl.mon.r || 0.4); hp = null; KD.hint = null; }
      if (hp) { KD.hint = { x: hp.x, y: hp.y, t: KD.t }; }
      else if (KD.hint && (KD.t - KD.hint.t > 4 || Math.hypot(me.x - KD.hint.x, me.y - KD.hint.y) < 0.5 && KD.t - KD.hint.t > 2)) KD.hint = null;
      if (tgt) { /* (v484 XD: the plan's monster) */ }
      else if (KD.hint) tgt = KD.hint;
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
          P.st.dxp = 0; bot(D, dt); for (const m of D.mons) if (!m.kdProbe) { m.kdProbe = 1; { const k = m.boss || (D.FD && D.FD.S && D.FD.S.m === m) ? 'boss' : m.type || 'mon'; if (m.dmg > 0) KD.unit[k] = +(m.dmg / D.ST.hp).toFixed(4); } try { Object.defineProperty(m, 'belHard', { configurable: true, get() { KD.pend.push(m.boss || (D.FD && D.FD.S && D.FD.S.m === m) ? 'boss' : m.type || 'mon'); return undefined; } }); } catch (e) {} } const d0 = D.g.dmgTaken || 0, hp0 = D.me.hp; KD.d0f = d0; KD.hp0f = hp0; KD.rolled = false;
          P.arc.t += dt; P.arc.game.update(dt); KD.t += dt; KD.dcd = Math.max(0, KD.dcd - dt);
          let dd = (D.g.dmgTaken || 0) - d0;
          if (dd > 0 && !KD.rolled && KD.roll()) { D.g.dmgTaken -= dd; D.me.hp = Math.max(D.me.hp, hp0); dd = 0; }
          if (dd > 0) { KD.dmg += dd; KD.hurtF++; KD.maxHit = Math.max(KD.maxHit, dd / D.ST.hp); const L = KD.pend.length ? KD.pend : ['other']; for (const k of L) { KD.by[k] = (KD.by[k] || 0) + dd / L.length; if (L.length === 1) KD.byMax[k] = Math.max(KD.byMax[k] || 0, dd / D.ST.hp); } }
          KD.pend = [];
          const drop = hp0 - D.me.hp; if (drop > dd + 0.5 && KD.deaths === KD.deaths) KD.other += Math.max(0, drop - dd);
          if (activeNow(D)) KD.act += dt;
          if (D.me.dead) { KD.deaths++; D.me.dead = false; D.me.hp = D.ST.hp; }
          const FD = D.FD, R = D.RIFT, fin = KD.kind === 'boss' ? !!(FD && FD.S && FD.S.m && FD.S.m.dead) || D.g.won : !!(R && R.self && R.self.done) || D.g.won;
          if (fin) { KD.done = true; KD.clearT = KD.t; } } }
      finally { Math.random = nat; }
      return KD.res(); };
    KD.res = () => { const D = P.arc.game._dbg; return { t: +KD.t.toFixed(2), act: +KD.act.toFixed(2), dmg: Math.round(KD.dmg), dpm: KD.act > 0 ? Math.round(KD.dmg / (KD.act / 60)) : 0, deaths: KD.deaths, maxHit: +(KD.maxHit * 100).toFixed(1), hurtF: KD.hurtF, dodges: KD.dodges, other: Math.round(KD.other), done: KD.done, clearT: KD.done ? +KD.clearT.toFixed(1) : null, petHp: Math.round(D.ST.hp), goal: (() => { try { return D.RIFT.goal(); } catch (e) { return ''; } })(), mons: D.mons.filter(m => !m.dead && !m.fobj).length, kills: D.g.kills, bossK: D.FD && D.FD.S && D.FD.S.m ? +(D.FD.S.m.hp / D.FD.S.m.maxhp).toFixed(3) : null,
      by: (() => { const o = {}; for (const k in KD.by || {}) o[k] = Math.round(KD.by[k]); return o; })(), byMax: (() => { const o = {}; for (const k in KD.byMax || {}) o[k] = +(KD.byMax[k] * 100).toFixed(1); return o; })(), unit: KD.unit, walkT: +KD.walkT.toFixed(1), holdT: +KD.holdT.toFixed(1), planErr: KD.planErr, ext: (() => { try { return KD.ext ? KD.ext(D) : null; } catch (e) { return 'ext: ' + e.message; } })() }; };
    KD.end = () => { try { P.arc.api.finish = KD.api0; } catch (e) {} try { P.closeArcade(true); } catch (e) {} };
  }, [LVL, SEALS, P_DODGE, GEAR, GEAR_HP]);
  // TUNE (exploration only): {"rift":{defRift keys},"miniHp":x (the fight stages' mini health),"fiends":{"id":{"hpK":x,"dmgK":y}}}, laid on the
  // live definitions before any stage starts (riftDef and riftFiend read them at each start)
  if (A.TUNE) { const tl = await page.evaluate(([RIFT, T]) => { const P = window.__pp, R = P.RIFT_BY_ID[RIFT]; T = JSON.parse(T);
    if (T.rift) Object.assign(R, T.rift); if (T.miniHp != null) for (const s of R.stages) if (s.kind === 'fight') s.hpK = T.miniHp;
    // (v484 XD, exploration: Rift 12's species' rule constants (CATH.RULES.MITE.rest ...) and their MON numbers, laid on the live objects)
    if (T.rules && R.CATH && R.CATH.RULES) for (const k in T.rules) Object.assign(R.CATH.RULES[k], T.rules[k]); if (T.mon) for (const k in T.mon) Object.assign(P.MON[k], T.mon[k]);
    window.KD.fiendT = T.fiends || null;
    if (T.stages) for (const i in T.stages) Object.assign(R.stages[+i], T.stages[i]);   // v485 YC: a stage's own keys (Rift 12's dungeons: cathK)
    return JSON.stringify({ monEase: R.monEase, monHpK: R.monHpK, miniDmg: R.miniDmg, miniHp: R.stages.filter(s => s.kind === 'fight').map(s => s.hpK), monCount: R.monCount, liveCap: R.liveCap, stages: T.stages || null, fiends: T.fiends || null }); }, [RIFT, A.TUNE]); if (!tuneShown) console.log('# TUNE', tl); }
  if (RIFT === 'threshold') await page.evaluate(installPlan, +(A.HOLD_ATK || 0));
  if (A.CATHP === '0') await page.evaluate(() => { window.__CATHP = 0; });   // v485 YC: (exploration) the environment kit off: the plain 2D lands (no effect on the rules)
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
