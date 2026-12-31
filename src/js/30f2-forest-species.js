/* ---------- Ancient Forest: the ordinary species (W3): all seven ----------
   Each is an ordinary engine monster (a MON entry, a DunAI.mon behaviour, a DunArt.MP painter) on the game's own resolver:
   every blow on the pet goes through hurtPet with the monster as its source (so the forest's floor rule answers for it: nothing
   lands through another floor), every tell is an engine warn zone (a shape on the ground, the game's tell red) whose own end IS
   the strike, plus the creature's pose and its species' mark (gold whiskers, pink hearts): no tell depends on colour or sound.
   THE BRIEF'S NUMBERS (AF_SPECIES.N, metres and seconds as written; a metre is AF.S tiles where it is used):
     Brinebuck  Earth    paws twice, charges 9 m after 0.85 s, then turns slowly for 1.1 s. Sidestep, punish the flank.
     Saltstilt  Wind     the bill folds back 0.65 s, then two 4 m thrusts 0.4 s apart. Move past its high knee (inside 1.1 m).
     Lockclaw   Water    the large claw closes 0.95 s, then a 100 degree, 4 m slam. Circle to the unarmoured small claw.
     Capback    Earth    three mushrooms inflate 1 s, then a 3 m rear cloud for 2 s. Attack the snout or interrupt the inhale.
     Reedvolt   Thunder  gold whiskers mark an 8 m zigzag 0.9 s, then it slides through twice. Hold the inside corner.
     Veilwing   Light    pink hearts trace a landing 1 s, then a 2.5 m dive; it lies folded 1.4 s. Dodge away, then hit it.
     Cinderquill Fire    the tail flares 0.8 s, then five quills fly 10 m over 60 degrees. Slip through the wide outer gaps.
   A tell's seconds are the engine's own (a warn zone's life): chill slows a monster's walk, not its tell. A monster stunned or
   frozen when its tell ends does not strike. Recoveries are stamps of the stage clock (g.t).
   ELEMENT: the game's element system for monsters is the mark a hit leaves and the reaction a second element sets off (20j).
   A roused forest creature carries its own element as its mark (a grazing one shows none) and takes it again six seconds after a reaction has spent it:
   the first hit of another element reacts at once, a hit of its own element only refreshes the mark.
   HABITS (what the population module asks, AF_SPECIES.of(sp)): calves and their defence (Brinebuck), fishing in pairs that are
   roused as pairs (Saltstilt), sheltering round the seam (Lockclaw), foraging from mushroom bed to mushroom bed (Capback), a
   fish to chase along the water (Reedvolt), a high perch to hang from (Veilwing).
   BODIES: modelled creatures baked to pictures (30f3); the plain 2D painters below are what a device without WebGL2 sees. ---------- */
const AF_SPECIES = (() => {
  const S = AF.S, TAU = Math.PI * 2, hyp = Math.hypot, rnd = Math.random;
  const angTo = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
  /* the brief's numbers */
  const N = {
    brinebuck: { tell: 0.85, paws: 2, charge: 9, turn: 1.1 },
    saltstilt: { tell: 0.65, thrust: 4, gap: 0.4, thrusts: 2, knee: 1.1 },
    lockclaw: { tell: 0.95, arc: 100, reach: 4 },
    capback: { tell: 1.0, cloud: 3, lasts: 2.0, caps: 3 },
    reedvolt: { tell: 0.9, path: 8, passes: 2 },
    veilwing: { tell: 1.0, dive: 2.5, fold: 1.4 },
    /* the five quills, degrees off the aim: three close together, the outer two wide of them. A pet fits between from 2.4 tiles out (22 degrees); through the middle three it never does */
    cinderquill: { tell: 0.8, range: 10, fan: 60, quills: [-30, -8, 0, 8, 30], dull: 1.0 },
  };
  const QUILL = { w: 0.28, v: 12, from: 0.25 };   // a quill's lane (tiles across), its speed (tiles a second), how far from the body's middle it starts
  const LANE = 0.6;   // the width of a Reedvolt's marked lane, tiles
  const LIVE = { pop: null, world: null, X: null, clouds: [], quills: [], marks: [], load: 0 };
  /* (v636 P2-crowd) how many may be at it at once, warning or striking, all packs together: the rest hold their distance and wait their turn, each asking again a moment
     later. And how often one begins: every attack takes its share of a common clock (LOAD, seconds, by how hard its kind hits), which may run BURST ahead of the time.
     (Attacks one after another hurt more than all at once, when the half second of safety after a hit swallows the rest: a cap alone would have made a crowd worse.)
     Together they bound what a crowd can do to one pet, whatever its size (tests/_forest-pop-crowd.js) */
  const CROWD = { ATK: 3, BURST: 1.2, LOAD: { afbrinebuck: 1.75, afsaltstilt: 0.95, aflockclaw: 1.02, afcapback: 0.76, afreedvolt: 1.45, afveilwing: 1.7, afcinderquill: 1.2 }, WAIT: [0.2, 0.4] }, IDLE = { rest: 1, turn: 1, pant: 1 }, busy = o => !!(o.afAtk && !o.dead && !IDLE[o.afAtk.k] && !(o.type === 'afveilwing' && o.afAtk.k === 'fold'));
  function turn(m) { const L = LIVE.pop && LIVE.pop.live; if (!L) return true; const t = LIVE.X ? LIVE.X.g.t : 0, wait = () => { m.cd = CROWD.WAIT[0] + rnd() * CROWD.WAIT[1]; return false; }; if (LIVE.load > t + 9 + CROWD.BURST) LIVE.load = t; if (LIVE.load > t + CROWD.BURST) return wait(); let n = 0; for (const o of L) if (busy(o) && ++n >= CROWD.ATK) return wait(); LIVE.load = Math.max(LIVE.load || 0, t) + (CROWD.LOAD[m.type] || 0.6); return true; }
  const can = m => !LIVE.pop || (LIVE.pop.canAct(m) && turn(m));
  /* HP: set from hunts measured on the real stage (tests/_forest-pop-play.js: a stage 3 pet of level 36 with a five-star weapon's
     power, its normal attack and its Strongs, alone against a whole pack), for the brief's 60..100 s. K_HP scales them all */
  const K_HP = 1;
  const DEF = [
    { id: 'brinebuck', hp: 95, spd: 2.1, r: 0.44, dmg: 13, xp: 9, coin: 0.6, color: '#3E9C96', ext: 2.5, tip: 'Paws the ground twice, then charges in a line. Step aside and strike its flank while it turns.' },
    { id: 'saltstilt', hp: 86, spd: 2.3, r: 0.38, dmg: 9, xp: 8, coin: 0.55, color: '#2B3F78', ext: 2.7, tip: 'Folds its bill back, then stabs twice. Step in past its knee: the bill cannot reach you there.' },
    { id: 'lockclaw', hp: 70, spd: 1.25, r: 0.46, dmg: 14, xp: 10, coin: 0.7, color: '#C0553A', ext: 2.3, tip: 'Its great claw closes, then slams a wide arc. Circle to the small claw: no armour there, and no slam.' },
    { id: 'capback', hp: 90, spd: 1.5, r: 0.46, dmg: 8, xp: 9, coin: 0.6, color: '#4A3F3A', ext: 2.3, tip: 'Turns its back, swells its three mushrooms and coughs a cloud behind it. Go for the snout, or hit it hard while it inhales.' },
    { id: 'reedvolt', hp: 89, spd: 2.7, r: 0.36, dmg: 10, xp: 8, coin: 0.55, color: '#6B4A32', ext: 2.6, tip: 'Gold whiskers draw a zigzag, then it slides along it and back. Stand in the crook of a bend.' },
    { id: 'veilwing', hp: 75, spd: 2.4, r: 0.36, dmg: 11, xp: 8, coin: 0.55, color: '#3FA89A', ext: 2.6, fly: true, tip: 'Pink hearts ring where it will land. Roll out, then hit it while it lies folded.' },
    { id: 'cinderquill', hp: 78, spd: 2.6, r: 0.36, dmg: 11, xp: 9, coin: 0.6, color: '#4A3B3E', ext: 2.6, tip: 'Its tail flares, then five quills fly in a fan. Slip into the wide gap on either side, and strike while its tail is dull.' },
  ];
  const BY = {}; DEF.forEach((d, i) => { d.sp = AF_DATA.species.findIndex(s => s.id === d.id); d.mon = 'af' + d.id; d.el = AF_DATA.species[d.sp].el; d.name = AF_DATA.species[d.sp].name; BY[d.mon] = d; });
  /* ---- an attack: its tell is a warn zone, the zone's end is the strike ---- */
  function tell(m, X, k, zone, strike) {
    const atk = m.afAtk = { k, t0: X.g.t, z: null };
    X.warn(Object.assign(zone, { src: m, max: zone.life, fn: () => { if (m.afAtk !== atk || m.dead || m.afGone) return; if (m.stun > 0 || m.freeze > 0) { stop(m, X, 0.5); return; } strike(atk); } }));
    atk.z = X.zones[X.zones.length - 1]; return atk;
  }
  function zoneOff(X, z) { if (!z) return; const i = X.zones.indexOf(z); if (i >= 0) X.zones.splice(i, 1); }
  function stop(m, X, rest) { const a = m.afAtk; if (a) { zoneOff(X, a.z); if (a.zs) a.zs.forEach(z => zoneOff(X, z)); } m.afAtk = rest ? { k: 'rest', until: X.g.t + rest } : null; m.mode = ''; }
  /* what every forest AI does first: an evacuating body is no longer roused; true = nothing more this frame */
  function pre(m, X) { const b = m.af; if (!b) return false; if (b.flee || b.done) { m.aggro = false; if (m.afAtk) stop(m, X, 0); return true; } if (b.brain) { b.brain(m, X); return true; } /* (30t4: a challenge moves it) */ return false; }
  const rest = (m, X) => { const a = m.afAtk; if (a && a.k === 'rest') { if (X.g.t >= a.until) { m.afAtk = null; m.mode = ''; } else { m.mode = a.mode || ''; return true; } } return false; };
  const hit = (m, X, k, o) => X.hurtPet(m.dmg * k, m, o);

  /* (v635 P2-still) between two attacks a stag and an otter keep an attack's length away instead of standing on the pet: from there the next attack can begin, so a pet that stands still is attacked again and again,
     by attacks that are warned of, not by touch. Cornered, or with a pet on its heels, for 1.1 s: it attacks from where it is. True = it is far enough (or cornered). */
  function space(m, A, X, near, far) { if (m.afWait) { near += 1.4; far += 1.4; }
    if (A.d > far || !A.los()) { m.afPin = 0; A.steer(A.sp); return A.d > near; }
    if (A.d >= near) { m.afPin = 0; const k = (m.afSide = m.afSide || (rnd() < 0.5 ? -1 : 1)) * A.sp * 0.3 * A.dt, x = m.x, y = m.y; X.moveEnt(m, -A.uy * k, A.ux * k); if (hyp(m.x - x, m.y - y) < Math.abs(k) * 0.3) m.afSide = -m.afSide; return true; }
    m.afPin = (m.afPin || 0) + A.dt; const st = A.sp * 0.85 * A.dt, x = m.x, y = m.y; X.moveEnt(m, -A.ux * st, -A.uy * st);
    if (hyp(m.x - x, m.y - y) < st * 0.4) { const k = m.afSide = m.afSide || 1; X.moveEnt(m, -A.uy * st * k, A.ux * st * k); if (hyp(m.x - x, m.y - y) < st * 0.4) m.afSide = -k; }
    return m.afPin > 1.1;
  }

  /* (v636 P2-crowd) the ground round one pet holds four or five of them: the nearest stand in front, the rest keep a ring further out and step in as a place falls free (nine crabs
     once stood in one heap over the pet). Told anew four times a second; one in front, or in the middle of an attack, keeps its place */
  const FRONT = { n: 5, size: { aflockclaw: 1.3 } }, OUT2 = [3.3, 4.6];
  function places(X) { const L = LIVE.pop && LIVE.pop.live; if (!L) return; const me = X.me, Q = []; for (const m of L) { if (m.dead || !m.aggro || m.af.flee || m.af.calf || m.type === 'afveilwing') { m.afWait = false; continue; } Q.push([busy(m) ? 0 : hyp(m.x - me.x, m.y - me.y) - (m.afWait === false ? 0.9 : 0), m]); }
    Q.sort((a, b) => a[0] - b[0]); let n = 0; for (const [, m] of Q) { n += FRONT.size[m.type] || 1; m.afWait = n > FRONT.n + 0.21; } }
  /* the ring further out: true = it is one that waits, and has been moved */
  function outer(m, A, X) { if (!m.afWait) return false; m.mode = 'walk'; if (A.d > OUT2[1] || !A.los()) { A.steer(A.sp); return true; } const back = A.d < OUT2[0] ? 0.7 : 0, k = (m.afSide = m.afSide || (rnd() < 0.5 ? -1 : 1)) * A.sp * 0.25 * A.dt, st = A.sp * back * A.dt, x = m.x, y = m.y;
    X.moveEnt(m, -A.ux * st - A.uy * k, -A.uy * st + A.ux * k); if (hyp(m.x - x, m.y - y) < Math.abs(k) * 0.3) m.afSide = -m.afSide; return true; }

  const AI = {
    /* Brinebuck: paw, paw, charge 9 m, turn 1.1 s */
    afbrinebuck(m, A, X) {
      if (pre(m, X)) return; const b = m.af, a = m.afAtk, t = X.g.t, me = X.me;
      if (b && b.calf) { m.atkCd = 9; const ms = LIVE.pop ? LIVE.pop.bodies() : X.mons; let ad = null, bd = 1e9; for (const o of ms) if (o !== m && !o.dead && o.af && o.af.hab === b.hab && !o.af.calf) { const dd = hyp(o.x - m.x, o.y - m.y); if (dd < bd) { bd = dd; ad = o; } }
        let dx, dy; if (ad) { dx = ad.x - (me.x - ad.x) / (hyp(me.x - ad.x, me.y - ad.y) || 1) * 1.1 - m.x; dy = ad.y - (me.y - ad.y) / (hyp(me.x - ad.x, me.y - ad.y) || 1) * 1.1 - m.y; } else { dx = -A.ux; dy = -A.uy; }
        const dl = hyp(dx, dy); if (dl > 0.3) X.moveEnt(m, dx / dl * A.sp * 1.1 * A.dt, dy / dl * A.sp * 1.1 * A.dt); m.mode = dl > 0.3 ? 'kwalk' : 'k'; return; }
      if (a) {
        if (a.k === 'paw') { const u = (t - a.t0) / N.brinebuck.tell, i = Math.min(1, Math.floor(u * 2)); m.mode = i ? 'paw2' : 'paw1';
          if (a.paws <= i) { a.paws = i + 1; X.part({ kind: 'smoke', x: m.x + Math.cos(a.a) * 0.4, y: m.y + 0.25, vx: -Math.cos(a.a) * 1.6, vy: -0.4, life: 0.4, max: 0.4, size: 0.2, color: 'rgba(214,196,160,' }); if (X.sfx && X.sfx.thud) X.sfx.thud(); } return; }
        if (a.k === 'charge') { const v = 11 * A.dt, left = N.brinebuck.charge * S - a.run, st = Math.min(v, left), ox = m.x, oy = m.y, hitW = X.moveEnt(m, Math.cos(a.a) * st, Math.sin(a.a) * st); a.run += hyp(m.x - ox, m.y - oy); m.mode = 'charge'; m.atkCd = 0.3;
          if (!a.hit && hyp(me.x - m.x, me.y - m.y) < m.r + me.r + 0.1) { a.hit = true; hit(m, X, 1.3); }
          if (hitW || a.run >= N.brinebuck.charge * S - 1e-6) { a.k = 'turn'; a.until = t + N.brinebuck.turn; if (hitW) { X.shake(3, 0.12); X.sparks(m.x, m.y, '#D8C8A8', 8, 4); } } return; }
        if (a.k === 'turn') { m.mode = t > a.until - 0.35 ? 'turn2' : 'turn'; m.atkCd = 0.3; if (t >= a.until) { m.afAtk = null; m.cd = 2.2 + rnd(); m.mode = ''; } return; }
        m.afAtk = null;
      }
      const free = space(m, A, X, 1.9, 3.2); m.mode = 'walk';
      if (m.cd <= 0 && free && A.d < N.brinebuck.charge * S - 0.3 && A.los() && can(m)) { m.afPin = 0; const ang = A.a;
        const k = tell(m, X, 'paw', { shape: 'line', x: m.x, y: m.y, a: ang, len: N.brinebuck.charge * S, w: m.r * 2 + 0.2, life: N.brinebuck.tell }, atk => { atk.k = 'charge'; atk.run = 0; atk.hit = false; if (X.sfx && X.sfx.whoosh) X.sfx.whoosh(); });
        k.a = ang; k.paws = 0; }
    },
    /* Saltstilt: the bill folds back, two thrusts of 4 m, 0.4 s apart; inside its knee the bill cannot reach */
    afsaltstilt(m, A, X) {
      if (pre(m, X)) return; if (rest(m, X)) return; const a = m.afAtk, me = X.me, C = N.saltstilt, knee = C.knee * S, len = C.thrust * S;
      if (a) { m.mode = a.k === 'fold' ? 'fold' : 'thrust'; m.atkCd = 0.3; return; }
      if (outer(m, A, X)) return;
      /* it stalks at bill's length */
      if (A.d > len * 0.9 || !A.los()) A.steer(A.sp); else if (A.d < knee + 0.2) X.moveEnt(m, -A.ux * A.sp * 0.5 * A.dt, -A.uy * A.sp * 0.5 * A.dt); m.mode = 'walk';
      if (m.cd <= 0 && A.d < len - 0.1 && A.los() && can(m)) {
        const stab = (atk, ang) => { atk.k = 'thrust'; atk.n = (atk.n || 0) + 1; atk.a = ang; const dd = hyp(me.x - m.x, me.y - m.y);
          if (dd >= knee - me.r && X.inLine(m.x + Math.cos(ang) * knee, m.y + Math.sin(ang) * knee, ang, len - knee, 0.5)) hit(m, X, 1);
          X.slash(m.x + Math.cos(ang) * len * 0.6, m.y + Math.sin(ang) * len * 0.6, ang, 0.7, '#FF9F43'); if (X.sfx && X.sfx.whoosh) X.sfx.whoosh(); };
        const zone = (ang, life) => ({ shape: 'line', x: m.x + Math.cos(ang) * knee, y: m.y + Math.sin(ang) * knee, a: ang, len: len - knee, w: 0.5, life });
        const a0 = A.a;
        tell(m, X, 'fold', zone(a0, C.tell), atk => { stab(atk, a0);
          /* the second thrust: it turns after you, but no more than 35 degrees */
          const a1 = a0 + Math.max(-0.61, Math.min(0.61, angTo(a0, Math.atan2(me.y - m.y, me.x - m.x))));
          X.warn(Object.assign(zone(a1, C.gap), { src: m, max: C.gap, fn: () => { if (m.afAtk !== atk || m.dead || m.afGone) return; if (!(m.stun > 0 || m.freeze > 0)) stab(atk, a1); m.afAtk = { k: 'rest', until: X.g.t + 0.6, mode: 'thrust' }; m.cd = 2.2 + rnd() * 0.8; } }));
          atk.z = X.zones[X.zones.length - 1]; });
      }
    },
    /* Lockclaw: the large claw closes, then a 100 degree, 4 m slam on its large claw's side */
    aflockclaw(m, A, X) {
      if (pre(m, X)) return; if (rest(m, X)) return; const a = m.afAtk, C = N.lockclaw, len = C.reach * S, half = C.arc / 2 * Math.PI / 180;
      if (a) { m.mode = 'close'; m.atkCd = 0.3; return; }
      /* it turns to face you slowly: quicker feet reach its small claw's side */
      m.afA = (m.afA == null ? A.a : m.afA) + Math.max(-1.4 * A.dt, Math.min(1.4 * A.dt, angTo(m.afA == null ? A.a : m.afA, A.a)));
      if (outer(m, A, X)) return; if (A.d > len * 0.75 || !A.los()) A.steer(A.sp); m.mode = 'walk';
      if (m.cd <= 0 && A.d < len - 0.15 && A.los() && can(m)) { const ang = m.afA + (m.afClaw || 1) * 0.35;
        tell(m, X, 'close', { shape: 'cone', x: m.x, y: m.y, a: ang, len, spread: half, life: C.tell }, atk => {
          if (X.inCone(m.x, m.y, ang, len, half)) hit(m, X, 1.4, { ground: true }); X.boom(m.x + Math.cos(ang) * len * 0.55, m.y + Math.sin(ang) * len * 0.55, len * 0.5, '#7FD3F2', '#FFFFFF', { n: 10, shake: 5, smoke: 3 }); if (X.sfx && X.sfx.thud) X.sfx.thud();
          m.afAtk = { k: 'rest', until: X.g.t + 0.8, mode: 'slam' }; m.cd = 2.6 + rnd() * 0.8; }); }
    },
    /* Capback: it shows its back, three mushrooms inflate for a second, a 3 m cloud behind it for two */
    afcapback(m, A, X) {
      if (pre(m, X)) return; if (rest(m, X)) return; const a = m.afAtk, C = N.capback, R = C.cloud * S; m.atkCd = 0.5;   /* (a tapir does not bite: the cloud is its one attack) */
      if (a) { m.mode = 'inflate';
        /* interrupted: struck for a twentieth of its health while it inhales */
        if (a.k === 'inflate' && m.hp < a.hp0 - m.maxhp * 0.05) { stop(m, X, 1.2); m.afAtk.mode = 'cough0'; m.cd = 2.5; X.text(m.x, m.y - m.r - 0.6, 'Interrupted!', '#FFE9A0', 13); X.sparks(m.x, m.y - 0.3, '#E8C46A', 8, 4); } return; }
      if (outer(m, A, X)) return;
      /* it ambles off, rump toward you */
      /* (v635 P2-still) and comes back, rump first, as soon as its caps are full again: before, it rested where its cloud could not reach a pet that stood still, for good */
      if (m.cd <= 0.6) { if (A.d > R + 0.6 || !A.los()) A.steer(A.sp * 0.8); }
      else if (A.d < 3.2) X.moveEnt(m, -A.ux * A.sp * 0.55 * A.dt, -A.uy * A.sp * 0.55 * A.dt); else if (A.d > 5 || !A.los()) A.steer(A.sp * 0.7); m.mode = 'walk';
      if (m.cd <= 0 && A.d < R + 0.9 && A.los() && can(m)) { const cx = m.x + A.ux * 1.1, cy = m.y + A.uy * 1.1;
        const k = tell(m, X, 'inflate', { x: cx, y: cy, r: R, life: C.tell }, atk => {
          LIVE.clouds.push({ x: cx, y: cy, r: R, until: X.g.t + C.lasts, next: X.g.t, src: m }); X.zone({ kind: 'poison', own: 'enemy', x: cx, y: cy, r: R, life: C.lasts, max: C.lasts, col: '#D9B24A', src: m });
          if (X.sfx && X.sfx.pop) X.sfx.pop(); m.afAtk = { k: 'rest', until: X.g.t + 1.1, mode: 'cough' }; m.cd = 3.4 + rnd(); });
        k.hp0 = m.hp; }
    },
    /* Reedvolt: gold whiskers mark an 8 m zigzag, then it slides along it and back */
    afreedvolt(m, A, X) {
      if (pre(m, X)) return; if (rest(m, X)) return; const a = m.afAtk, me = X.me, C = N.reedvolt, t = X.g.t;
      if (a) {
        if (a.k === 'mark') { m.mode = 'mark'; m.atkCd = 0.3; return; }
        if (a.k === 'slide') { m.mode = 'slide'; m.atkCd = 0.3; let v = 11 * A.dt;
          /* along the marked path, corner to corner; a wall ends the way out, and the way back skips a corner it cannot reach */
          while (v > 0 && a.i >= 0 && a.i < a.pts.length) { const p = a.pts[a.i], dx = p[0] - m.x, dy = p[1] - m.y, dl = hyp(dx, dy); if (dl < 0.05) { a.i += a.dir; continue; } const st = Math.min(v, dl), ox = m.x, oy = m.y; const w = X.moveEnt(m, dx / dl * st, dy / dl * st); v -= st;
            if (w && hyp(m.x - ox, m.y - oy) < st * 0.3) { if (a.dir > 0) { a.back = a.i - 1; a.i = a.pts.length; } else a.i += a.dir; break; } }
          /* (the lane drawn is what is swept: half its width and the pet's own radius) */
          if (!a.hit && hyp(me.x - m.x, me.y - m.y) < LANE / 2 + me.r) { a.hit = true; hit(m, X, 0.9); }
          if (a.i < 0 || a.i >= a.pts.length) { a.pass++; if (a.pass >= C.passes) { m.afAtk = { k: 'rest', until: t + 0.7, mode: 'pant' }; m.cd = 2.8 + rnd() * 0.8; } else { a.k = 'pause'; a.until = t + 0.25; } } return; }
        if (a.k === 'pause') { m.mode = 'mark'; if (t >= a.until) { a.k = 'slide'; a.dir = -1; a.i = a.back != null ? a.back : a.pts.length - 2; a.hit = false; } return; }
        m.afAtk = null;
      }
      const free = space(m, A, X, 1.4, 2.8); m.mode = 'walk';
      if (m.cd <= 0 && free && A.d < 3.6 && A.los() && can(m)) { m.afPin = 0; const n = 4, seg = C.path * S / n, side = rnd() < 0.5 ? 1 : -1, pts = [[m.x, m.y]], zs = []; let x = m.x, y = m.y, last = null;
        for (let i = 0; i < n; i++) { const ang = A.a + side * (i % 2 ? -0.55 : 0.55), z = { shape: 'line', x, y, a: ang, len: seg, w: LANE, life: C.tell, max: C.tell, src: m }; x += Math.cos(ang) * seg; y += Math.sin(ang) * seg; pts.push([x, y]);
          if (i < n - 1) { X.warn(z); zs.push(X.zones[X.zones.length - 1]); } else last = z; }
        const k = tell(m, X, 'mark', last, atk => { atk.k = 'slide'; atk.dir = 1; atk.i = 1; atk.pass = 0; atk.hit = false; if (X.sfx && X.sfx.note) { X.sfx.note(880, 0.09, 'sawtooth', 0.05, 220); X.sfx.note(1480, 0.05, 'square', 0.03, 740, 0.03); }   /* (AF-int: the game has no `zap`: the slide was silent) */ });
        k.pts = pts; k.zs = zs; k.side = side; }
    },
    /* Veilwing: pink hearts ring a landing for a second, a 2.5 m dive, then it lies folded for 1.4 s */
    afveilwing(m, A, X) {
      if (pre(m, X)) return; const a = m.afAtk, me = X.me, C = N.veilwing, R = C.dive * S, t = X.g.t;
      if (a && a.k === 'fold') { m.mode = 'fold'; m.z = 0; m.atkCd = 0.3; if (t >= a.until) { m.afAtk = null; m.cd = 2.5 + rnd(); m.mode = 'fly'; } return; }
      if (a && a.k === 'trace') { m.mode = 'trace'; m.atkCd = 0.3; const left = a.z ? a.z.life : 0;
        /* the last fifth of a second is the dive itself */
        if (left < 0.22) { m.mode = 'dive'; const u = 1 - Math.max(0, left) / 0.22, dx = a.x - m.x, dy = a.y - m.y, dl = hyp(dx, dy); if (dl > 0.02) { const st = Math.min(dl, dl * Math.min(1, A.dt / Math.max(0.02, left)) + 0.02); X.moveEnt(m, dx / dl * st, dy / dl * st, 1); } m.z = a.z0 * (1 - u); } return; }
      /* it hovers a little way off */
      m.z = Math.min(1.1, (m.z || 0) + A.dt * 2.5); m.mode = 'fly';
      if (A.d > 3.6 || !A.los()) A.steer(A.sp); else if (A.d < 2) X.moveEnt(m, -A.ux * A.sp * 0.7 * A.dt, -A.uy * A.sp * 0.7 * A.dt, 1); else X.moveEnt(m, -A.uy * A.sp * 0.4 * A.dt * (m.afClaw || 1), A.ux * A.sp * 0.4 * A.dt * (m.afClaw || 1), 1);
      if (m.cd <= 0 && A.d < 4.2 && A.los() && can(m)) { const cx = me.x, cy = me.y;
        const k = tell(m, X, 'trace', { x: cx, y: cy, r: R, life: C.tell }, atk => {
          if (X.blocked(cx, cy, m.r, 0)) { /* (nowhere to land: it pulls out) */ m.afAtk = null; m.cd = 1.5; return; }
          m.z = 0; if (hyp(me.x - cx, me.y - cy) < R + me.r * 0.5) hit(m, X, 1.2, { air: true });
          X.ring(cx, cy, 0.2, R, 0.3, '#FF9BD2', 0.18); if (X.sfx && X.sfx.thud) X.sfx.thud(); m.afAtk = { k: 'fold', until: X.g.t + C.fold }; });
        k.x = cx; k.y = cy; k.z0 = m.z || 1.1; }
    },
    /* Cinderquill: the tail flares for 0.8 s, then five quills fly 10 m; the wide gaps either side of the middle three are safe */
    afcinderquill(m, A, X) {
      if (pre(m, X)) return; if (rest(m, X)) return; const C = N.cinderquill, L = C.range * S;
      if (m.afAtk) { m.mode = 'flare'; m.atkCd = 0.3; return; }
      const free = space(m, A, X, 2.2, 3.8); m.mode = 'walk';
      if (m.cd <= 0 && free && A.d < L - 0.4 && A.los() && can(m)) { m.afPin = 0; const ang = A.a, zs = [], rays = C.quills.map(d => { const a = ang + d * Math.PI / 180, x = m.x + Math.cos(a) * QUILL.from, y = m.y + Math.sin(a) * QUILL.from; return { a, x, y, len: fly(X, m, a, L) - QUILL.from }; }).filter(q => q.len > 0.2);
        if (!rays.length) { m.cd = 0.5; return; }
        const zone = q => ({ shape: 'line', x: q.x, y: q.y, a: q.a, len: q.len, w: QUILL.w, life: C.tell, max: C.tell, src: m });
        for (const q of rays.slice(1)) { X.warn(zone(q)); zs.push(X.zones[X.zones.length - 1]); }
        const k = tell(m, X, 'flare', zone(rays[0]), () => { LIVE.quills.push({ src: m, t0: X.g.t, f: 0, rays, hit: false }); if (X.sfx && X.sfx.whoosh) X.sfx.whoosh(); if (X.sfx && X.sfx.note) X.sfx.note(320, 0.12, 'sawtooth', 0.04, 900);
          m.afAtk = { k: 'rest', until: X.g.t + C.dull, mode: 'fire' }; m.cd = 2.4 + rnd() * 0.8; });
        k.a = ang; k.zs = zs; }
    },
  };

  /* how far a quill gets along a bearing: to the first wall or ledge that shuts the sight, tiles. (The lane on the ground is drawn exactly so long) */
  function fly(X, m, a, L) { let d = 0; for (let s = 0.25; s <= L + 1e-6; s += 0.25) { const x = m.x + Math.cos(a) * s, y = m.y + Math.sin(a) * s; if (X.blocked(x, y, 0.1, 1) || !X.los(m.x, m.y, x, y)) break; d = s; } return d; }
  /* the quills in the air: each frame the stretch of its lane a quill has crossed since the last one; one blow a volley. They go out with the creature that threw them */
  function quills(X) { const Q = LIVE.quills, me = X.me; for (let i = Q.length - 1; i >= 0; i--) { const q = Q[i], f0 = q.f, f = q.f = QUILL.v * (X.g.t - q.t0); let on = false;
      if (!(q.src.dead || q.src.afGone || (q.src.af && q.src.af.flee))) for (const r of q.rays) { if (f0 >= r.len) continue; on = true; if (q.hit) continue; const p0 = Math.max(0, f0 - 0.3), p1 = Math.min(r.len, f), dx = me.x - r.x, dy = me.y - r.y, ca = Math.cos(r.a), sa = Math.sin(r.a), al = dx * ca + dy * sa; if (al > p0 - me.r && al < p1 + me.r && Math.abs(dy * ca - dx * sa) < QUILL.w / 2 + me.r) { q.hit = true; hit(q.src, X, 1.1); } }
      if (!on) Q.splice(i, 1); } }

  /* ---------- habits: what the population asks of a species (30f) ---------- */
  const HAB = {
    brinebuck: {
      habit: 'graze', calf: (n, N2) => n >= N2 - Math.floor(N2 / 3),
      place(P, b, out, q) { if (!b.calf) return false; out[0] = P.ax + q.dx * 0.3; out[1] = P.ay + q.dy * 0.3; out[2] = ''; out[3] = 0; return true; },
      /* an adult is roused by the pet near itself, or near one of its calves */
      rouse(m, b, P, d, pop) { if (b.calf) return false; if (d < (b.role === 'sentry' ? 6.5 : 4.5)) return true; const me = LIVE.X.me; for (const o of pop.bodies()) if (o.af.hab === b.hab && o.af.calf && hyp(o.x - me.x, o.y - me.y) < 4) return true; return false; },
    },
    saltstilt: {
      habit: 'fish', role: () => 'fish', packOf: (hab, n) => hab * 8 + 1 + (n >> 1),
      /* pairs: two birds a pace apart at the water's edge (or round the pack's path where there is no water), facing each other */
      place(P, b, out, q) { const k = b.n >> 1, s2 = P.H.h.slots[Math.min(P.H.n - 1, k * 2)], bx = P.water ? P.water[0] + s2[0] * 0.9 : P.ax + s2[0] * 1.2, by = P.water ? P.water[1] + s2[1] * 0.9 : P.ay + s2[1] * 1.2, a = k * 1.9 + P.hab, sd = b.n & 1 ? 1 : -1;
        out[0] = bx + Math.cos(a) * 0.62 * sd; out[1] = by + Math.sin(a) * 0.62 * sd; out[2] = 'fish'; out[3] = sd > 0 ? a + Math.PI : a; return true; },
      rouse: (m, b, P, d) => d < 3.8,
    },
    lockclaw: {
      habit: 'shelter', leash: 0.5, role: n => (n === 1 ? 'feed' : 'shelter'),
      /* round the seam, tucked; one of them forages along the pack's path */
      place(P, b, out, q) { if (b.role !== 'shelter') return false; const R = Math.max(1.35, P.H.n * 0.23); out[0] = P.H.ox + q.dx / q.dl * R; out[1] = P.H.oy + q.dy / q.dl * R; out[2] = 'shelter'; out[3] = Math.atan2(q.dy, q.dx); return true; },
      rouse(m, b, P, d) { const me = LIVE.X.me; return d < 2.6 || hyp(me.x - P.H.ox, me.y - P.H.oy) < 3; },
      born(m) { m.afClaw = m.af.n % 2 ? -1 : 1; m.guardFn = (mm, o) => { const me = LIVE.X && LIVE.X.me; if (!me || mm.afA == null) return 1; const rel = angTo(mm.afA, Math.atan2(me.y - mm.y, me.x - mm.x)) * (mm.afClaw || 1); return rel < -0.6 ? 1 : 0.5; }; },
    },
    capback: {
      habit: 'forage', role: n => (n === 0 ? 'sentry' : 'feed'),
      /* from mushroom bed to mushroom bed (and the corners of its path), half a minute at each */
      place(P, b, out, q) { if (!P.beds || !P.beds.length || b.role === 'sentry') return false; const stops = P.beds.concat(P.tri), i = Math.floor(q.t / 30000 + P.hab) % stops.length, s2 = stops[i]; out[0] = s2[0] + q.dx * 0.8; out[1] = s2[1] + q.dy * 0.8; out[2] = 'feed'; out[3] = Math.atan2(-q.dy, -q.dx); return true; },
      rouse: (m, b, P, d) => d < 1.9,
    },
    reedvolt: {
      habit: 'fish', role: () => 'play',
      /* they chase a fish: a point that darts along the water's edge (or round the pack's path) */
      place(P, b, out, q) { const t = q.t / 1000, c = P.water || [P.ax, P.ay], fx = c[0] + Math.cos(t * 0.9 + P.hab) * 1.8 + Math.cos(t * 2.3) * 0.5, fy = c[1] + Math.sin(t * 1.3 + P.hab * 2) * 1.2; P.fish = [fx, fy]; out[0] = fx + q.dx * 0.85; out[1] = fy + q.dy * 0.85; out[2] = 'play'; out[3] = Math.atan2(fy - (c[1] + q.dy), fx - (c[0] + q.dx)); return true; },
      walkMode: () => 'run', rouse: (m, b, P, d) => d < 5.2,
    },
    veilwing: {
      habit: 'perch', role: () => 'hang',
      /* each hangs under its own leaf, over its own slot */
      place(P, b, out, q) { out[0] = P.H.x + q.dx * 1.15; out[1] = P.H.y + q.dy * 1.15; out[2] = 'hang'; out[3] = 0; return true; },
      idle(m, b) { const want = m.moved ? 0.9 : 1.35; m.z = (m.z || 0) + (want - (m.z || 0)) * 0.1; }, walkMode: () => 'fly',
      born(m) { m.z = 1.35; m.afClaw = m.af.n % 2 ? -1 : 1; }, rouse: (m, b, P, d) => d < 3.4,
    },
    /* one on watch with its tail up, the rest at their nuts, never walking where they can run */
    cinderquill: { role: n => (n === 0 ? 'sentry' : n % 5 === 4 ? 'rest' : 'feed'), walkMode: () => 'run', rouse: (m, b, P, d) => d < (b.role === 'sentry' ? 5.6 : 4) },
  };
  /*<FA-mons>*/ const ROOM = { afsaltstilt: 1.10, aflockclaw: 1.70, afveilwing: 1.10 }, REST = Object.assign({ afcapback: 1.30 }, ROOM, { aflockclaw: 1.45 });   /* (chasing: ROOM; at home: REST. Measured over 16 seeds: Brinebuck and Reedvolt run through one another by nature and gain nothing; Capbacks held apart while they chase spread a quarter more of their clouds' harm, a matter of balance: they keep apart at home only) */ /*</FA-mons>*/
  const BYSP = []; DEF.forEach(d => { BYSP[d.sp] = Object.assign({ def: d, room: REST[d.mon] || 0, mon: d.mon, el: d.el }, HAB[d.id]); const born0 = BYSP[d.sp].born; BYSP[d.sp].born = (m, b, P) => { m.afEl = d.el; m.cd = 0.6 + rnd(); if (born0) born0(m, b, P); }; });

  /* ---------- registration: the engine's tables ---------- */
  if (typeof MON !== 'undefined') for (const d of DEF) MON[d.mon] = { name: d.name, from: 999, hp: d.hp * K_HP, spd: d.spd, r: d.r, dmg: d.dmg, xp: d.xp, coin: d.coin, color: d.color, bio: [], tip: d.tip, kit: [], fly: !!d.fly, af: d.sp, el: d.el };
  if (typeof DunAI !== 'undefined') Object.assign(DunAI.mon, AI);

  /* ---------- pictures: one plain painter a species (c at the body's centre, r its radius in px, facing right) ---------- */
  const LN = '#2B2433';
  const B = (c, r) => { const lw = Math.max(1.2, r * 0.09); c.lineJoin = c.lineCap = 'round';
    const o = { lw,
      ell(x, y, rx, ry, rot, fill, line) { c.beginPath(); c.ellipse(x * r, y * r, rx * r, ry * r, rot || 0, 0, TAU); c.fillStyle = fill; c.fill(); if (line !== false) { c.strokeStyle = LN; c.lineWidth = lw; c.stroke(); } return o; },
      poly(pts, fill, line) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0] * r, p[1] * r) : c.moveTo(p[0] * r, p[1] * r))); c.closePath(); c.fillStyle = fill; c.fill(); if (line !== false) { c.strokeStyle = LN; c.lineWidth = lw; c.stroke(); } return o; },
      line(pts, col, w) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0] * r, p[1] * r) : c.moveTo(p[0] * r, p[1] * r))); c.strokeStyle = col; c.lineWidth = (w || 1) * lw; c.stroke(); return o; },
      leg(x, y, len, sw, col, w) { o.line([[x, y], [x + sw * 0.5, y + len * 0.55], [x + sw, y + len]], LN, (w || 1.6) + 1.2); o.line([[x, y], [x + sw * 0.5, y + len * 0.55], [x + sw, y + len]], col, w || 1.6); return o; },
      dot(x, y, rr, col) { c.beginPath(); c.arc(x * r, y * r, rr * r, 0, TAU); c.fillStyle = col; c.fill(); return o; } };
    return o; };
  const PAINT = {
    /* a teal and cream stag, red coral antlers (one branching shape), a white plume of a tail */
    afbrinebuck(c, r, ph, o) { let md = o.mode || ''; const calf = md[0] === 'k'; if (calf) md = md.slice(1); const flip = md === 'turn', b = B(c, r), w = Math.sin(ph * TAU);
      if (flip) c.scale(-1, 1);
      const lie = md === 'rest', run = md === 'charge' || md === 'run', down = md === 'feed' || md === 'drink' || md === 'paw1' || md === 'paw2' || md === 'charge', up = md === 'sentry', sw = md === 'walk' || run ? w * (run ? 0.42 : 0.2) : 0, by = lie ? 0.35 : 0;
      if (run) { c.globalAlpha = 0.5; b.line([[-1.5, -0.1], [-2.1, -0.1]], '#FFFFFF', 1.2).line([[-1.4, 0.25], [-1.9, 0.25]], '#FFFFFF', 1); c.globalAlpha = 1; }
      if (!lie) { b.leg(-0.55, 0.2, 0.7, -sw, '#E9E1CF').leg(-0.4, 0.2, 0.7, sw, '#E9E1CF'); const pw = md === 'paw1' || md === 'paw2' ? (ph < 0.5 ? -0.3 : 0.1) : 0; b.leg(0.45, 0.2, 0.7 + pw * 0.4, sw + (pw ? 0.3 : 0), '#E9E1CF').leg(0.6, 0.2, 0.7, -sw, '#E9E1CF'); }
      b.ell(-1.0, -0.15 + by, 0.34, 0.24, -0.5, '#F4F0E4');                                         // tail plume
      b.ell(0, by, 0.92, lie ? 0.42 : 0.48, 0, '#3E9C96').ell(0.05, 0.18 + by, 0.7, 0.24, 0, '#F1EBDD', false);   // body, cream belly
      b.ell(-0.2, -0.3 + by, 0.3, 0.12, 0.2, '#EDE7DA', false).ell(0.3, -0.32 + by, 0.22, 0.1, -0.2, '#EDE7DA', false);   // shell plates
      const hx = down ? 1.1 : up ? 0.85 : 0.95, hy = (down ? 0.25 : up ? -0.95 : -0.7) + by;
      b.poly([[0.55, -0.25 + by], [0.85, 0.1 + by], [hx + 0.05, hy + 0.2], [hx - 0.25, hy]], '#F1EBDD');   // neck
      b.ell(hx + 0.12, hy, 0.3, 0.19, down ? 0.5 : 0.1, '#F4F0E4').dot(hx + 0.18, hy - 0.04, 0.05, LN);
      if (!calf) { const ax = hx - 0.05, ay = hy - 0.15, k = down ? 0.9 : 0; c.save(); c.translate(ax * r, ay * r); c.rotate(k); c.strokeStyle = LN; c.lineWidth = b.lw * 3.4; const ant = () => { c.beginPath(); [[0, 0, -0.15, -0.75], [-0.07, -0.35, -0.5, -0.6], [-0.1, -0.55, 0.2, -0.95], [-0.13, -0.7, -0.5, -1.05], [-0.3, -0.5, -0.7, -0.35], [0.05, -0.75, 0.42, -0.72]].forEach(s => { c.moveTo(s[0] * r, s[1] * r); c.lineTo(s[2] * r, s[3] * r); }); c.stroke(); }; ant(); c.strokeStyle = '#D9463E'; c.lineWidth = b.lw * 2; ant(); c.restore(); }
      else b.ell(hx - 0.08, hy - 0.2, 0.07, 0.16, -0.3, '#E9E1CF'); },
    /* a navy heron on stilts, a long orange blade of a bill, an orange throat */
    afsaltstilt(c, r, ph, o) { const md = o.mode || '', b = B(c, r), w = Math.sin(ph * TAU), sw = md === 'walk' || md === 'run' ? w * 0.3 : 0, fold = md === 'fold', th = md === 'thrust', fish = md === 'fish' && ph > 0.75;
      b.leg(-0.15, 0.1, 1.15, -0.25 + sw, '#3A3F55', 1.3).leg(0.1, 0.1, 1.15, 0.3 - sw, '#3A3F55', 1.3);
      b.poly([[-0.3, -0.3], [-1.35, 0.05], [-1.2, 0.45], [-0.5, 0.3]], '#22305E');                  // tail feathers, cut
      b.line([[-1.0, 0.1], [-0.6, 0.0]], '#E79A3A', 0.8).line([[-1.05, 0.3], [-0.6, 0.18]], '#E79A3A', 0.8);
      b.ell(0, -0.1, 0.72, 0.42, -0.15, '#2B3F78').ell(0.1, 0.08, 0.45, 0.18, -0.1, '#EFE9DA', false);
      const hx = fold ? -0.05 : th ? 1.25 : fish ? 0.95 : 0.55, hy = fold ? -1.0 : th ? -0.2 : fish ? 0.45 : -1.05, ba = th ? 0.05 : fish ? 0.9 : fold ? -0.35 : 0.35, bl = 1.15;
      b.line([[0.45, -0.3], [fold ? 0.5 : (0.45 + hx) / 2 + 0.15, fold ? -0.9 : (hy - 0.3) / 2 - 0.1], [hx, hy]], LN, 3.4).line([[0.45, -0.3], [fold ? 0.5 : (0.45 + hx) / 2 + 0.15, fold ? -0.9 : (hy - 0.3) / 2 - 0.1], [hx, hy]], '#E79A3A', 1.9);
      { const ca = Math.cos(ba), sa = Math.sin(ba), q = (u, v) => [hx + 0.06 + ca * u - sa * v, hy + sa * u + ca * v]; b.poly([q(0, -0.17), q(0.55, -0.15), q(bl + 0.1, 0.06), q(0.5, 0.16), q(0, 0.15)], '#FF9F43').line([q(0.12, 0.02), q(bl - 0.25, 0.03)], '#C9651F', 0.7); }   // the blade of a bill
      b.ell(hx, hy, 0.2, 0.17, 0, '#2B3F78').dot(hx + 0.06, hy - 0.03, 0.05, '#FFE37A').line([[hx - 0.1, hy - 0.12], [hx - 0.7, hy - 0.4]], '#22305E', 1.2); },
    /* a red crab under a shell of basalt columns, one great basalt claw with an aqua seam, one small red claw */
    aflockclaw(c, r, ph, o) { const md = o.mode || '', b = B(c, r), w = Math.sin(ph * TAU), tuck = md === 'shelter', cl = md === 'close', sl = md === 'slam', sw = md === 'walk' || md === 'run' ? w * 0.12 : 0;
      if (!tuck) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.leg(s * (0.35 + i * 0.2), 0.3, 0.5, s * (0.35 + i * 0.1) + (i % 2 ? sw : -sw), '#C0553A', 1.5);
      b.ell(0, 0.25, 0.8, 0.4, 0, '#D0674A');
      for (let i = 0; i < 6; i++) { const x = -0.75 + i * 0.3, h = 0.55 + ((i * 7) % 3) * 0.16; b.poly([[x - 0.16, 0.2], [x - 0.14, 0.2 - h], [x + 0.14, 0.2 - h - 0.06], [x + 0.16, 0.2]], i % 2 ? '#4E4C52' : '#5C5A60'); }
      b.dot(-0.5, -0.3, 0.09, '#7FE3D0').dot(0.35, -0.42, 0.07, '#7FE3D0');
      if (!tuck) { b.dot(-0.15, 0.2, 0.06, LN).dot(0.15, 0.2, 0.06, LN); b.ell(-0.95, 0.45, 0.2, 0.14, 0.4, '#D0674A'); }
      const cy = cl ? -0.25 : sl ? 0.55 : tuck ? 0.4 : 0.3, cx = tuck ? 0.6 : sl ? 1.25 : 1.05, op = cl ? Math.max(0, 0.5 - ph * 0.5) : sl ? 0 : 0.25;
      b.poly([[cx - 0.4, cy - 0.1], [cx + 0.1, cy - 0.5 - op], [cx + 0.55, cy - 0.3 - op], [cx + 0.25, cy], [cx + 0.6, cy + 0.2 + op * 0.5], [cx + 0.1, cy + 0.42], [cx - 0.35, cy + 0.3]], '#57555C');
      b.line([[cx - 0.2, cy + 0.05], [cx + 0.3, cy - 0.02]], '#7FE3D0', 1.3); },
    /* a dark tapir, cream stripes on its face, moss on its back and three shelf mushrooms on top */
    afcapback(c, r, ph, o) { const md = o.mode || '', flip = md === 'inflate' || md === 'cough' || md === 'cough0', b = B(c, r), w = Math.sin(ph * TAU), sw = md === 'walk' || md === 'run' ? w * 0.16 : 0, down = md === 'feed' || md === 'drink', inf = md === 'inflate' ? 1.25 + 0.35 * ph : md === 'cough' ? 0.8 : 1;
      if (flip) c.scale(-1, 1);
      b.leg(-0.55, 0.3, 0.52, -sw, '#3A322E', 2.6).leg(-0.3, 0.3, 0.52, sw, '#3A322E', 2.6).leg(0.35, 0.3, 0.52, sw, '#3A322E', 2.6).leg(0.6, 0.3, 0.52, -sw, '#3A322E', 2.6);
      b.ell(0, 0.05, 0.98, 0.52, 0, '#4A3F3A').ell(0.05, 0.3, 0.6, 0.2, 0, '#EDE3CF', false).ell(-0.1, -0.3, 0.75, 0.22, 0, '#5E8F3C', false);
      const hx = down ? 1.05 : 0.98, hy = down ? 0.35 : -0.05; b.ell(hx, hy, 0.4, 0.3, 0.25, '#4A3F3A').line([[hx - 0.2, hy - 0.2], [hx + 0.3, hy + 0.05]], '#EDE3CF', 1.6);
      b.poly([[hx + 0.3, hy - 0.05], [hx + 0.62, hy + 0.25], [hx + 0.5, hy + 0.42], [hx + 0.2, hy + 0.2]], '#3A322E').dot(hx + 0.08, hy - 0.08, 0.05, '#FFFFFF').ell(hx - 0.22, hy - 0.3, 0.12, 0.16, -0.3, '#6B5A52');
      [[-0.5, -0.5, 0.42], [0.05, -0.68, 0.5], [0.5, -0.5, 0.36]].forEach((q, i) => { const k = inf * (md === 'inflate' ? 1 + 0.08 * Math.sin(ph * TAU * 2 + i) : 1); b.ell(q[0], q[1] - (k - 1) * 0.2, q[2] * k, 0.17 * k, 0, i === 1 ? '#C9762E' : '#B4622A'); b.line([[q[0] - q[2] * k * 0.7, q[1] - (k - 1) * 0.2 + 0.02], [q[0] + q[2] * k * 0.7, q[1] - (k - 1) * 0.2 + 0.02]], '#E9B869', 0.9); });
      if (md === 'cough') { c.globalAlpha = 0.6; b.dot(-1.3, -0.1, 0.2, '#D9B24A').dot(-1.6, 0.15, 0.15, '#D9B24A').dot(-1.45, -0.4, 0.12, '#D9B24A'); c.globalAlpha = 1; } },
    /* a long brown otter, cream throat, gold whiskers, a tail that ends in gold */
    afreedvolt(c, r, ph, o) { const md = o.mode || '', b = B(c, r), w = Math.sin(ph * TAU), slide = md === 'slide', mark = md === 'mark', sw = md === 'walk' || md === 'run' || md === 'play' ? w * 0.22 : 0, low = slide ? 0.3 : 0;
      b.line([[-0.8, 0.1 + low], [-1.3, -0.2 + low + w * 0.1], [-1.75, -0.6 + low]], LN, 5.2).line([[-0.8, 0.1 + low], [-1.3, -0.2 + low + w * 0.1], [-1.75, -0.6 + low]], '#6B4A32', 3.6).line([[-1.4, -0.3 + low], [-1.75, -0.6 + low]], '#FFD447', 2.6);
      if (!slide) b.leg(-0.6, 0.3, 0.42, -sw, '#5A3D29', 2.2).leg(0.5, 0.3, 0.42, sw, '#5A3D29', 2.2);
      b.ell(0, 0.12 + low, 1.0, slide ? 0.3 : 0.38, slide ? 0 : -0.06, '#6B4A32').ell(0.45, 0.28 + low, 0.45, 0.15, 0, '#E9DCC2', false);
      b.line([[-0.3, 0.0 + low], [0.0, 0.2 + low]], '#FFD447', 1).line([[0.1, -0.05 + low], [0.35, 0.15 + low]], '#FFD447', 1);
      const hx = 1.05, hy = (mark ? -0.35 : slide ? 0.05 : -0.15) + low; b.ell(hx, hy, 0.36, 0.28, 0, '#6B4A32').ell(hx + 0.18, hy + 0.08, 0.2, 0.14, 0, '#E9DCC2', false).dot(hx + 0.1, hy - 0.08, 0.05, LN).dot(hx + 0.36, hy + 0.02, 0.05, LN).ell(hx - 0.2, hy - 0.24, 0.09, 0.08, 0, '#5A3D29');
      const wl = mark ? 1.15 + 0.2 * Math.sin(ph * TAU * 2) : 0.55; c.globalAlpha = mark ? 1 : 0.85; for (const a of [-0.5, -0.15, 0.2]) b.line([[hx + 0.3, hy + 0.08], [hx + 0.3 + Math.cos(a) * wl, hy + 0.08 + Math.sin(a) * wl]], '#FFD447', mark ? 1.3 : 0.8); c.globalAlpha = 1;
      if (slide) { c.globalAlpha = 0.6; b.line([[-1.9, 0.1], [-2.4, 0.1]], '#FFE37A', 1.2).line([[-1.8, 0.45], [-2.3, 0.45]], '#FFE37A', 1); c.globalAlpha = 1; } },
    /* a teal gecko with two pale green and pink membranes and a curled tail, pink blossoms on its back */
    afveilwing(c, r, ph, o) { const md = o.mode || '', b = B(c, r), w = Math.sin(ph * TAU), hang = md === 'hang', fold = md === 'fold', dive = md === 'dive' || md === 'trace', open = fold ? 0.25 : hang ? 0.45 : 1 + (md === 'fly' || md === '' || md === 'walk' ? w * 0.18 : 0);
      if (hang) { b.poly([[-1.5, -1.25], [0.2, -1.75], [1.6, -1.2], [0.3, -0.95]], '#4E8F3A').line([[-1.4, -1.25], [1.5, -1.2]], '#2F6A2A', 1); c.rotate(Math.PI); }
      b.line([[-0.6, 0.05], [-1.2, 0.3], [-1.5, 0.0], [-1.3, -0.3], [-1.1, -0.1]], LN, 4.4).line([[-0.6, 0.05], [-1.2, 0.3], [-1.5, 0.0], [-1.3, -0.3], [-1.1, -0.1]], '#3FA89A', 2.8);
      const sw = md === 'dive' ? -0.75 : 0;   /* (diving: the membranes swept back) */
      for (const s of [-1, 1]) { b.poly([[-0.5, 0], [-0.2 + sw, s * (sw ? 0.7 : 1.15) * open], [0.55 + sw, s * (sw ? 0.85 : 1.05) * open], [0.6, 0]], '#CFE3A0'); b.ell(0.1 + sw * 0.4, s * (sw ? 0.45 : 0.6) * open, 0.26, 0.2 * open, 0, '#F29BC4', false).dot(0.1 + sw * 0.4, s * (sw ? 0.45 : 0.6) * open, 0.07, '#FFE37A'); }
      b.ell(0, 0, 0.85, 0.27, 0, '#3FA89A').dot(-0.3, 0, 0.09, '#FF9BD2').dot(0.15, 0, 0.09, '#FF9BD2');
      b.ell(0.95, dive ? 0.1 : 0, 0.3, 0.24, 0, '#3FA89A').dot(1.02, -0.1, 0.07, '#FFE37A').dot(1.02, 0.1, 0.07, '#FFE37A');
      if (fold) b.line([[-0.2, -0.45], [0.2, -0.45]], '#FFFFFF', 0.8); },
    /* a charcoal squirrel, its tail a fan of blades: the tips glow, white-hot in the tell, dull after the volley */
    afcinderquill(c, r, ph, o) { const md = o.mode || '', b = B(c, r), w = Math.sin(ph * TAU), run = md === 'walk' || md === 'run', fl = md === 'flare', fi = md === 'fire', eat = md === 'feed', lie = md === 'rest', sw = run ? w * 0.3 : 0, open = fl ? 1.5 : fi ? 0.7 : lie ? 0.45 : 0.85, base = fl ? -1.9 : fi ? -1.15 : lie ? -2.9 : -2.25;
      for (const k of [-1, 0, 1]) for (let i = 0; i < 4; i++) { const a = base + k * 0.42 * open + (i - 1.5) * 0.13 * open + w * 0.04, l = 1.15 + (i % 2) * 0.16, x = -0.55, y = 0.0, ca = Math.cos(a), sa = Math.sin(a), n = 0.11; b.poly([[x, y], [x + ca * l * 0.6 - sa * n, y + sa * l * 0.6 + ca * n], [x + ca * l, y + sa * l], [x + ca * l * 0.6 + sa * n, y + sa * l * 0.6 - ca * n]], '#3A2F33').line([[x + ca * l * 0.76, y + sa * l * 0.76], [x + ca * l, y + sa * l]], fl ? '#FFF1C0' : fi ? '#6B4A40' : '#FF9F43', 1.3); }
      if (!lie) b.leg(-0.35, 0.25, 0.42, -sw, '#3A2F33', 2.2).leg(0.35, 0.25, 0.42, sw, '#3A2F33', 2);
      b.ell(-0.05, 0.1, 0.68, 0.4, eat ? -0.5 : -0.1, '#4A3B3E').ell(0.15, 0.25, 0.36, 0.17, 0, '#E9D3B4', false);
      const hx = eat ? 0.5 : 0.75, hy = eat ? -0.45 : lie ? 0.1 : -0.25; b.ell(hx, hy, 0.33, 0.27, 0.1, '#4A3B3E').ell(hx + 0.12, hy + 0.1, 0.17, 0.12, 0, '#E9D3B4', false).poly([[hx - 0.22, hy - 0.15], [hx - 0.14, hy - 0.56], [hx + 0.04, hy - 0.22]], '#4A3B3E').dot(hx + 0.12, hy - 0.05, 0.06, '#FFB45A').dot(hx + 0.32, hy + 0.05, 0.04, LN); if (eat) b.ell(hx + 0.28, hy + 0.28, 0.11, 0.13, 0, '#A86E3A'); },
  };
  if (typeof DunArt !== 'undefined') for (const d of DEF) { DunArt.MP[d.mon] = PAINT[d.mon]; DunArt.EXT[d.mon] = d.ext; }

  /* ---------- the species' own marks on the ground: shapes, so that no tell needs colour ---------- */
  function heart(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s * 0.9); c.bezierCurveTo(x - s * 1.5, y - s * 0.2, x - s * 0.7, y - s * 1.2, x, y - s * 0.35); c.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.5, y - s * 0.2, x, y + s * 0.9); c.fill(); }
  const low = () => !!(typeof st !== 'undefined' && st && st.lowFx), calm = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;   /* (AF-int: Fewer effects, reduced motion: every warning stays, what is only for show goes or stands still) */
  /*<FA-mons>*/ /* the packs' warnings as the great beasts' are drawn (30g): one soft red shape, deeper toward the blow, no outline (FA-warn: AF.redArea). What is drawn is the zone that strikes. The engine's own faint marking is told that its maker paints it (z.drawn) */
  const mine = z => z.kind === 'warn' && z.own === 'enemy' && z.src && z.src.af && z.src.af.kind === 'mon', PAINTED = () => true;
  function claimWarn(X) { for (const z of X.zones) if (!z.drawn && mine(z)) z.drawn = PAINTED; }
  function warnPath(c, X, T, z) { const x = X.sx(z.x), y = X.sy(z.y), ca = Math.cos(z.a || 0), sa = Math.sin(z.a || 0); c.beginPath(); if (z.poly) z.poly.forEach((p, i) => (i ? c.lineTo(X.sx(p[0]), X.sy(p[1])) : c.moveTo(X.sx(p[0]), X.sy(p[1])))); else if (z.shape === 'line') { const l = z.len * T, w = z.w * T / 2; c.moveTo(x - sa * -w, y + ca * -w); c.lineTo(x + ca * l + sa * w, y + sa * l - ca * w); c.lineTo(x + ca * l - sa * w, y + sa * l + ca * w); c.lineTo(x - sa * w, y + ca * w); } else if (z.shape === 'cone') { c.moveTo(x, y); c.arc(x, y, z.len * T, z.a - z.spread, z.a + z.spread); } else c.arc(x, y, z.r * T, 0, TAU); c.closePath(); }
  /* a Reedvolt's four lanes are one zigzag: their outline, mitred at the bends */
  function zigzag(pts, w) { const L = [], R = [], n = pts.length; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], d = pts[Math.min(n - 1, i + 1)], u = Math.atan2(b[1] - a[1], b[0] - a[0]), v = Math.atan2(d[1] - b[1], d[0] - b[0]), a0 = i ? u : v, a1 = i < n - 1 ? v : u, m = a0 + angTo(a0, a1) / 2, k = w / 2 / Math.max(0.5, Math.cos(angTo(a0, a1) / 2)); L.push([b[0] - Math.sin(m) * k, b[1] + Math.cos(m) * k]); R.unshift([b[0] + Math.sin(m) * k, b[1] - Math.cos(m) * k]); } return L.concat(R); }
  /* (FA-warn 2: where several of a pack aim at one place the red counts once: the blow nearest to landing is painted first, and each later area only where
     no red lies yet. Four geckos over one spot were four coats: a solid red) */
  function drawWarn(c, X, T) { const zz = new Set(), L = []; for (let z of X.zones) { if (!mine(z) || !LIVE.pop.inView(z.x, z.y, 5)) continue; const m = z.src, u = z.max ? Math.max(0, Math.min(1, 1 - z.life / z.max)) : 0; if (m.type === 'afreedvolt') { if (zz.has(m) || !m.afAtk || !m.afAtk.pts) continue; zz.add(m); z = Object.assign({}, z, { poly: zigzag(m.afAtk.pts, LANE) }); }
      L.push({ z, u }); }
    if (!L.length) return; L.sort((a, b) => b.u - a.u); const B = 1e5; c.save(); c.lineJoin = 'round';
    L.forEach((q, i) => { c.save(); for (let k = 0; k < i; k++) { warnPath(c, X, T, L[k].z); c.rect(-B, -B, 2 * B, 2 * B); c.clip('evenodd'); } AF.redArea(c, () => warnPath(c, X, T, q.z), T, q.u); c.restore(); }); c.restore(); }
  /* ROOM: a pack's bodies keep apart by the size they are drawn at (ROOM: tiles between two of a kind). Only sideways of the way to the pet while roused, never a
     body that is attacking, never faster than half its own pace: nothing arrives sooner and nothing hits harder or further */
  function keepApart(X, dt) { const L = LIVE.pop.bodies(), me = X.me; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.dead || !a.aggro || a.af.flee) continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.dead || !b.aggro || b.type !== a.type || b.af.flee || !ROOM[a.type]) continue; const dx = b.x - a.x, dy = b.y - a.y, need = ROOM[a.type] * (a.af.calf && b.af.calf ? 0.72 : 1), d = hyp(dx, dy * (a.type === 'aflockclaw' ? 0.75 : 1)); if (d >= need) continue;   /* (a tall shell stands up the screen: one behind another needs more room than one beside another) */
        for (const [m, s] of [[a, -1], [b, 1]]) { if (m.afAtk && m.afAtk.k !== 'rest' || m.stun > 0 || m.freeze > 0) continue; const px = me.x - m.x, py = me.y - m.y, pl = hyp(px, py) || 1, tx = -py / pl, ty = px / pl; let k = (dx * tx + dy * ty) * s; if (Math.abs(k) < 0.05) k = (m.af.n & 1 ? 1 : -1); const st = Math.min((need - d) * 0.5, m.spd * 0.5 * dt) * Math.sign(k); X.moveEnt(m, tx * st, ty * st, m.mv || 0); } } } }
  /*</FA-mons>*/
  function drawGround(c) {
    const X = LIVE.X, pop = LIVE.pop; if (!X || !pop) return; drawWarn(c, X, X.Tz()); const T = X.Tz(), t = calm() ? 0 : X.g.t, few = low();
    for (const m of pop.bodies()) { if (m.dead || !pop.inView(m.x, m.y, 3)) continue; const a = m.afAtk;
      if (m.type === 'afreedvolt' && a && a.pts && (a.k === 'mark' || a.k === 'slide' || a.k === 'pause')) {   /* gold whiskers: the zigzag itself, with whisker ticks at each bend */
        const u = a.k === 'mark' && a.z ? 1 - a.z.life / a.z.max : 1; c.save(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#FFD447'; c.lineWidth = Math.max(2, T * 0.07); c.globalAlpha = 0.9; c.beginPath(); let left = u * (a.pts.length - 1);
        a.pts.forEach((p, i) => { if (!i) { c.moveTo(X.sx(p[0]), X.sy(p[1])); return; } const q = a.pts[i - 1], f = Math.max(0, Math.min(1, left)); left -= 1; if (f > 0) c.lineTo(X.sx(q[0] + (p[0] - q[0]) * f), X.sy(q[1] + (p[1] - q[1]) * f)); }); c.stroke();
        c.lineWidth = Math.max(1.2, T * 0.035); if (!few) for (let i = 1; i < a.pts.length - 1; i++) { if (u * (a.pts.length - 1) < i) break; const p = a.pts[i]; for (let k = 0; k < 3; k++) { const an = k * 2.1 + i; c.beginPath(); c.moveTo(X.sx(p[0]), X.sy(p[1])); c.lineTo(X.sx(p[0] + Math.cos(an) * 0.35), X.sy(p[1] + Math.sin(an) * 0.35)); c.stroke(); } } c.restore(); }
      if (m.type === 'afveilwing' && a && a.k === 'trace' && a.z) {   /* pink hearts trace the landing's rim as the second runs */
        const u = 1 - a.z.life / a.z.max, R = a.z.r, n = few ? 6 : 10; c.save(); c.fillStyle = '#FF8FC7'; for (let i = 0; i < n; i++) { if (i / n > u) break; const an = i / n * TAU - Math.PI / 2; heart(c, X.sx(a.x + Math.cos(an) * R), X.sy(a.y + Math.sin(an) * R), Math.max(3, T * 0.13)); } c.restore(); }
      if (m.type === 'aflockclaw' && m.aggro && m.afA != null) {   /* its armour: a thick arc on the ground, open on the small claw's side */
        const cl = m.afClaw || 1, a0 = m.afA - cl * 0.6, a1 = a0 + cl * (TAU - 1.9); c.save(); c.strokeStyle = 'rgba(70,68,76,.75)'; c.lineWidth = Math.max(2.5, T * 0.09); c.beginPath(); c.arc(X.sx(m.x), X.sy(m.y), m.r * 1.35 * T, Math.min(a0, a1), Math.max(a0, a1)); c.stroke(); c.restore(); }
    }
    /* a Capback pack's own mushroom beds: little shelf caps on the ground, fixed */
    for (const [, P] of pop._dbg.packs) if (P.ownBeds) P.ownBeds.forEach((q, k) => { if (!pop.inView(q[0], q[1], 1)) return; c.save(); c.strokeStyle = LN; c.lineWidth = Math.max(1, T * 0.025); for (let i = 0; i < 5; i++) { const an = i * 2.4 + k, R = 0.12 + 0.11 * i, x = X.sx(q[0] + Math.cos(an) * R), y = X.sy(q[1] + Math.sin(an) * R * 0.7), w = T * (0.13 - i * 0.012); c.fillStyle = '#EFE3CC'; c.fillRect(x - w * 0.25, y - w * 0.1, w * 0.5, w * 0.7); c.beginPath(); c.ellipse(x, y - w * 0.1, w, w * 0.6, 0, Math.PI, TAU); c.closePath(); c.fillStyle = i % 2 ? '#B4622A' : '#C9762E'; c.fill(); c.stroke(); } c.restore(); });
    /* the fish a Reedvolt pack chases: a ripple and a small fish, ambient */
    for (const [, P] of pop._dbg.packs) if (!few && P.fish && P.water && pop.inView(P.fish[0], P.fish[1], 1)) { const x = X.sx(P.fish[0]), y = X.sy(P.fish[1]); c.save(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, T * (0.18 + 0.1 * Math.sin(t * 5)), T * 0.08, 0, 0, TAU); c.stroke(); c.fillStyle = '#C9D6DE'; c.beginPath(); c.ellipse(x, y, T * 0.09, T * 0.04, Math.sin(t * 3), 0, TAU); c.fill(); c.restore(); }
  }
  /* the quills as they fly: a charcoal blade with a white-hot tip over its own small shadow, embers behind it */
  function quillEnts(X) { const out = []; for (const q of LIVE.quills) for (const r of q.rays) { const d = Math.min(q.f, r.len); if (q.f > r.len + 0.3) continue; const x = r.x + Math.cos(r.a) * d, y = r.y + Math.sin(r.a) * d; if (LIVE.pop && !LIVE.pop.inView(x, y, 2)) continue;
      out.push([y, { draw(c) { const T = X.Tz(), X0 = X.sx(x), Y0 = X.sy(y), w = QUILL.w * T * 0.5; c.save(); c.globalAlpha = 0.28; c.fillStyle = '#10181A'; c.translate(X0, Y0); c.rotate(r.a); c.beginPath(); c.ellipse(-0.2 * T, 0, 0.34 * T, w * 0.7, 0, 0, TAU); c.fill(); c.rotate(-r.a); c.translate(0, -0.34 * T); c.rotate(r.a); c.lineCap = 'round';
        if (!low()) for (let i = 0; i < 4; i++) { c.globalAlpha = 0.75 - i * 0.17; c.fillStyle = i % 2 ? '#FFC06A' : '#FF7A2E'; c.beginPath(); c.arc((-0.72 - i * 0.17) * T, Math.sin(i * 2.1 + q.f * 5) * w * 0.7, Math.max(1, (0.06 - i * 0.009) * T), 0, TAU); c.fill(); }
        const blade = (k, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0.12 * T * k, 0); c.quadraticCurveTo(-0.2 * T, -w * 1.1 * k, -0.62 * T * k, 0); c.quadraticCurveTo(-0.2 * T, w * 1.1 * k, 0.12 * T * k, 0); c.fill(); }; c.globalAlpha = 0.5; blade(1.35, '#FF9F43'); c.globalAlpha = 1; blade(1, '#33282C'); c.fillStyle = '#FF9F43'; c.beginPath(); c.moveTo(0.12 * T, 0); c.lineTo(-0.16 * T, -w * 0.62); c.lineTo(-0.16 * T, w * 0.62); c.closePath(); c.fill(); c.fillStyle = '#FFF6D8'; c.beginPath(); c.moveTo(0.12 * T, 0); c.lineTo(-0.05 * T, -w * 0.36); c.lineTo(-0.05 * T, w * 0.36); c.closePath(); c.fill(); c.restore(); } }]); } return out; }
  return { N, DEF, BY, AI, QUILL, quills, quillEnts, CROWD, FRONT, places, PAINT, HAB, LIVE, K_HP, ROOM, claimWarn, keepApart, of: sp => BYSP[sp] || null, drawGround, angTo };
})();

/* the module: the species in a visit. It holds what a visit needs of them (the population, the world, the engine), runs the
   Capbacks' clouds (their harm goes through hurtPet with the Capback as its source, so the floor rule answers for it), keeps
   every body's own element on it, and draws the species' marks */
AF.mod('species', (X, made) => {
  const L = AF_SPECIES.LIVE; L.pop = made.pop || null; L.world = made.world || null; L.X = X; L.clouds.length = L.quills.length = 0;
  let acc = 0;
  /* (AF-int) THE NEW MONSTER CARD waits for the end of the fight: the engine's own lies over the middle of a phone at the first blow, with
     the first tell under it. Here the engine is told it has shown them; ours comes 1.2 s after the last body has calmed or fallen. */
  const seen = () => (typeof st !== 'undefined' && st && st.dun && st.dun.seen) || null, known = new Set(), fresh = []; let quiet = 0;
  const meet = sp => { const d = AF_SPECIES.BY ? AF_SPECIES.DEF.find(q => q.sp === sp) : null; if (d && !known.has(d.mon)) { known.add(d.mon); fresh.push(d.mon); } };
  AF.on('af:pack:aggro', e => { const H = e && AF_POP.T().habs[e.hab]; if (H) meet(H.sp); }); AF.on('af:pop:dead', e => { if (e) meet(e.sp); });
  function card(sdt) { if (!fresh.length) return; const B = made.bosses;
    if (X.me.dead || X.me.ride || L.pop.bodies().some(m => m.aggro && !m.dead) || (B && B.bodies && B.bodies().length)) { quiet = 0; return; }
    quiet += sdt; if (quiet < 1.2) return; quiet = -2.8; const mon = fresh.shift(), s = seen(); if (s && s[mon] == null) s[mon] = 0;   /* (two met in one fight: one after the other) */
    if (X.banner) X.banner('NEW MONSTER: ' + MON[mon].name.toUpperCase(), MON[mon].tip, '#FF9BD2', 2.6); }
  return {
    start() { const s = seen(), n = X.g.seenNew || (X.g.seenNew = {}); for (const d of AF_SPECIES.DEF) { n[d.mon] = 1; if (!s || s[d.mon] != null) known.add(d.mon); } },
    N: AF_SPECIES.N, list: AF_SPECIES.DEF, of: AF_SPECIES.of,
    update(dt) { const cs = L.clouds, t = X.g.t, me = X.me; if (L.quills.length) AF_SPECIES.quills(X); if (L.pop && dt > 0) { AF_SPECIES.keepApart(X, dt); if ((L.placeT = (L.placeT || 0) - dt) <= 0) { L.placeT = 0.25; AF_SPECIES.places(X); } } /*(FA-mons)*/
      for (let i = cs.length - 1; i >= 0; i--) { const q = cs[i]; if (t >= q.until || q.src.dead || q.src.afGone) { if (q.src.dead || q.src.afGone) { const zs = X.zones; for (let j = zs.length - 1; j >= 0; j--) if (zs[j].src === q.src && zs[j].kind === 'poison') zs.splice(j, 1); } cs.splice(i, 1); continue; }
        if (t >= q.next) { q.next = t + 0.4; if (Math.hypot(me.x - q.x, me.y - q.y) < q.r) X.hurtPet(q.src.dmg * 0.45, q.src, { dot: true, ground: true }); } } },
    slow(sdt) { if (!L.pop) return; card(sdt); for (const m of L.pop.bodies()) if (m.aggro && !m.mark && !(m.afMarkT > 0) && m.afEl) { m.mark = { el: m.afEl, t: 9 }; m.afMarkT = 6; }   /* (roused: it shows its element) */
      acc += sdt; if (acc < 1) return; acc = 0;
      for (const m of L.pop.bodies()) { if (m.dead || !m.afEl) continue; if (!m.aggro) { if (m.mark && m.mark.el === m.afEl) m.mark = null; m.afMarkT = 0; continue; } if (m.mark) { if (m.mark.el === m.afEl) m.mark.t = 9; m.afMarkT = 6; } else { m.afMarkT = (m.afMarkT == null ? 6 : m.afMarkT) - 1; if (m.afMarkT <= 0) { m.mark = { el: m.afEl, t: 9 }; m.afMarkT = 6; } } } },
    drawGround: AF_SPECIES.drawGround,
    /*<FA-mons>*/ /* the modelled bodies (30f3): once a frame before the drawing, and after the engine's marks are painted; without a GPU both do nothing and the painters above are used */
    ents() { AF_SPECIES.claimWarn(X); const E = typeof AF_SPECIES_GL !== 'undefined' ? AF_SPECIES_GL.ents(X) : []; return L.quills.length ? E.concat(AF_SPECIES.quillEnts(X)) : E; }, drawOver() { if (typeof AF_SPECIES_GL !== 'undefined') AF_SPECIES_GL.over(); },
    preload() { return typeof AF_SPECIES_GL !== 'undefined' ? AF_SPECIES_GL.warm(AF_SPECIES.DEF.map(d => d.id), X) : []; }, /*</FA-mons>*/
    destroy() { /*<FA-mons>*/ if (typeof AF_SPECIES_GL !== 'undefined') AF_SPECIES_GL.close(); /*</FA-mons>*/ L.pop = L.world = L.X = null; L.clouds.length = L.quills.length = 0; },
  };
});
