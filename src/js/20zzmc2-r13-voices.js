/* ---------- (R13 VO) THE THREE VOICES OF R'LYEH: Cthulhu's Phase 4 (Rift 13's final boss, docs/RIFT13-BRIEF.md section 8) ----------
   The brief: "Make Cthulhu invulnerable and summon all three minibosses simultaneously. Reefbreaker is a heavy armoured sea creature
   that commits to charges and broad slams. Abyssal Cantor is a floating cephalopod that lays delayed circles and attacks at range.
   Drowned Ravager is a fast predator that lunges and makes narrow sweeping attacks. Place exactly two traps in the arena. Each holds
   one target. Let the pet activate the traps through contextual controls. A trapped enemy can still use limited attacks but stays
   restrained until released or defeated. The player traps two enemies, lures the third out of link range and kills it in isolation.
   Show when the link breaks. A linked enemy that dies reconstructs after a short delay. An isolated kill is permanent. Let the player
   release and separate the remaining enemies to finish them individually."
   Cthulhu's own fight (20zzmc: R13_CTHU) owns the arena, the invulnerability and his attacks; it calls this file:
     R13_VOICES.begin(X, H, arena, hooks)   arena { cx, cy, r (tiles), traps: [{ x, y }, { x, y }] }, hooks { onAllDead() }
     R13_VOICES.update(dt), drawGround(c), drawOver(c), active(), stop() (everything removed: a retry), preload(), release()
   THE THREE are real monsters (X.spawnMon: boss-like records, so they never count among the stage's monsters; their bars drawn over
   them here), driven and drawn by this file (fiend records: the engine leaves their moves and pictures alone). Their models:
   R13_VOICES_GL (20zzmc2a), live on the GPU, a 2D picture without it.
   THE LINK: two living voices are linked while they stand within TUNE.link tiles of each other (a chain of light drawn between
     them; it strains, reddens and thins toward the limit and snaps with a burst and the words "LINK BROKEN" when it is passed).
     A voice with no link left is ISOLATED (a red mark over it). A linked voice brought to nothing shatters and REBUILDS after
     TUNE.rebuild seconds at full health (its pieces flying back together); an isolated one dies for good. (How: while linked its
     record carries a hidden reserve of health, so no blow can kill it; its bar shows only its own. Isolated, the reserve is gone and
     the game's own death takes it.) A rebuilding voice still holds its links: it cannot be used to break a chain.
   THE TRAPS: a runic disc of ancient stone with four clamps. When a free voice stands in a trap's circle, the trap lights and shows
     "Trap": the pet stands in the circle a moment (the rift's own channel, H.obj) and the clamps close on it, chains of light
     holding it at the centre. A trapped voice still attacks, but only close round itself and more slowly. Stand in the circle again
     ("Release") to let it go. Each trap holds one. A dotted ring round a trapped voice shows its link's reach: the third is led out
     past it.
   When all three are dead for good: the traps are cleared and hooks.onAllDead() is called, once.
   Every attack is warned on the floor first (X.warn, the same shape and size as the blow; the warning and the blow on one clock).
   Their blows: a share of the pet's own health (TUNE.hit), as the brief measures Cthulhu's. */
const R13_VOICES = (() => {
  const TAU = Math.PI * 2, PI = Math.PI;
  const cl = (u, a, b) => (u < (a == null ? 0 : a) ? (a == null ? 0 : a) : u > (b == null ? 1 : b) ? (b == null ? 1 : b) : u), lerp = (a, b, u) => a + (b - a) * u;
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - Math.pow(1 - cl(u), 3);
  const angW = a => Math.atan2(Math.sin(a), Math.cos(a));
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const calm = () => lowFx() || (typeof reduceMotion !== 'undefined' && !!reduceMotion);
  const GL = () => (typeof R13_VOICES_GL !== 'undefined' ? R13_VOICES_GL : null);
  const hexA = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${cl(a)})`; };
  const COL = { link: '#7AF0FF', strain: '#FFB04A', snap: '#FF5A4A', trap: '#FFD98A', rune: '#8AF0E8', iso: '#FF4A5A', rebuild: '#9AFFF0', gold: '#FFE2A0', red: '#FF4D6D', bar: '#5AE0D0' };

  /* ================= the tuning ================= */
  const TUNE = {
    link: 7.5,                  // the link's reach (tiles); eased shorter if the arena leaves no ground that far from both traps
    rebuild: 5.0,               // a linked voice's shattered seconds before it stands again (at full health)
    trapR: 1.55, catchR: 1.85,  // a trap's circle (drawn), and how near its centre a voice must be to be caught
    useR: 1.9,                  // the pet's reach to work a trap (the rift's channel: o.r + its own radius): from anywhere on its rune ring,
                                // so the pet can stand at the edge with the Voice drawn in across it (each of the three stops short of the pet)
    trapCool: 1.5,              // after a release, the seconds before the trap can close again
    leverD: 3.3, leverR: 0.45,  // the release stone: this far out from the trap's centre (out of a melee fight with what it holds), its reach
    reserveK: 40,               // the hidden reserve of a linked voice (x its own health)
    voices: [ // hp: x an average monster of the stage; r its radius; spd tiles/s
      { kind: 'reef', name: 'Reefbreaker', title: 'The Reefbreaker', hp: 15, r: 1.45, spd: 1.55, col: '#E0442A', glow: '#FFB04A', fly: false },
      { kind: 'cant', name: 'Abyssal Cantor', title: 'The Abyssal Cantor', hp: 10, r: 1.1, spd: 1.9, col: '#B07CF0', glow: '#7AF0FF', fly: true },
      { kind: 'rav', name: 'Drowned Ravager', title: 'The Drowned Ravager', hp: 11, r: 1.0, spd: 3.3, col: '#3A7ACC', glow: '#6AF0FF', fly: false }],
    // their blows: a share of the pet's maximum health
    hit: { charge: 0.2, slam: 0.18, circle: 0.12, beam: 0.15, lunge: 0.13, sweep: 0.11, pinned: 0.1 },
    reef: { charge: { tell: 1.15, len: 9.5, w: 2.6, v: 13, min: 3.2, max: 10, cd: 3.4 }, slam: { tell: 1.05, r: 3.2, near: 3.0, cd: 2.6 }, pinR: 2.5, pinTell: 1.2, pinCd: 4.2 },
    cant: { keep: [2.6, 3.4], circles: { n: 4, r: 1.35, first: 1.45, gap: 0.32, cd: 3.6 }, beam: { tell: 1.0, len: 13, w: 1.25, cd: 3.2 }, pinN: 2, pinCd: 4.6 },
    rav: { lunge: { tell: 0.6, len: 5.5, w: 1.5, dur: 0.32, min: 2.2, max: 6.5, cd: 2.0 }, sweep: { tell: 0.62, len: 3.3, spread: 0.36, near: 2.8, cd: 1.6 }, pinCd: 2.8 },
  };

  let S = null;   // the encounter in progress
  const sfx = (k, ...a) => { const s = S && S.X && S.X.sfx; if (s && s[k]) try { s[k](...a); } catch (e) { /* (no sound) */ } };
  const say = (t, sub, col, dur) => { try { S.X.banner(t, sub || '', col || COL.link, dur || 2.4, true); } catch (e) {} };
  const txt = (x, y, s, col, size) => { try { S.X.text(x, y, s, col, size || 14); } catch (e) {} };
  const safe = (c, f) => { try { c.save(); f(c); } catch (e) { if (typeof console !== 'undefined') console.warn('Voices: draw', e); } finally { c.restore(); } };
  try { if (typeof BEL !== 'undefined' && BEL && Array.isArray(BEL.onRelease)) BEL.onRelease.push(() => { if (S) stop(); if (GL()) GL().release(); }); } catch (e) { /* (no hook) */ }

  /* ================= the encounter ================= */
  function begin(X, H, arena, hooks) {
    if (S) stop(); if (!X || !X.mons || !X.spawnMon) return false;
    const me = X.me, g = X.g, a = arena || {}, A = { cx: a.cx != null ? a.cx : me.x, cy: a.cy != null ? a.cy : me.y - 4, r: a.r || 10 };
    const tp = Array.isArray(a.traps) && a.traps.length >= 2 ? a.traps.slice(0, 2) : [{ x: A.cx - A.r * 0.4, y: A.cy + 1 }, { x: A.cx + A.r * 0.4, y: A.cy + 1 }];
    // the measure of a monster here: the stage's own kinds probed (taken straight back out), its rift's foe health on top
    let monHp = a.monHp || 0; if (!monHp) { try { const Rf = X.F && X.F.rift && typeof RIFT_BY_ID !== 'undefined' ? RIFT_BY_ID[X.F.rift.id] : null, kinds = (Rf && Array.isArray(Rf.mons) ? Rf.mons : []).filter(k => typeof k === 'string').slice(0, 4), fk = X.F && X.F.rift && X.F.rift.foeK, hk = fk ? fk.mon : 1; let tot = 0, n = 0;
        for (const t of kinds.length ? kinds : ['blob']) { const pr = X.spawnMon(t, A.cx, A.cy, { pack: 500 }); if (!pr) continue; const i = X.mons.indexOf(pr); if (i >= 0) X.mons.splice(i, 1); tot += pr.maxhp * hk; n++; }
        monHp = n ? tot / n : 300; } catch (e) { monHp = 300; } }
    S = { X, H, A, hooks: hooks || {}, me, g, monHp, t: 0, bt: 0, voices: [], traps: [], objs: [], fx: [], links: {}, over: false, allDead: false, warned: {}, link: TUNE.link, stat: { rebuilds: 0, final: 0, traps: 0, releases: 0, breaks: 0, hits: {}, inside: {} } };
    // the link's reach: there must be ground in the arena farther than it from both traps (where the third is led)
    { let far = 0; for (let i = 0; i < 48; i++) for (const rr of [0.55, 0.75, 0.92]) { const an = i / 48 * TAU, x = A.cx + Math.cos(an) * A.r * rr, y = A.cy + Math.sin(an) * A.r * rr; far = Math.max(far, Math.min(Math.hypot(x - tp[0].x, y - tp[0].y), Math.hypot(x - tp[1].x, y - tp[1].y))); }
      S.link = Math.max(4.5, Math.min(TUNE.link, far - 1.5)); }
    // the traps
    tp.forEach((p, i) => { const T = { i, x: p.x, y: p.y, held: null, cool: 0, close: 0, glow: 0, flash: 0, ready: false, obj: null, lx: p.x, ly: p.y + TUNE.leverD };
      { const a0 = Math.atan2(p.y - A.cy, p.x - A.cx); for (const da of [0, 0.7, -0.7, 1.4, -1.4, PI / 2 + 0.9, -PI / 2 - 0.9, PI]) { const lx = p.x + Math.cos(a0 + da) * TUNE.leverD, ly = p.y + Math.sin(a0 + da) * TUNE.leverD;
          if (Math.hypot(lx - A.cx, ly - A.cy) < A.r - 0.7 && !tp.some(o => o !== p && Math.hypot(o.x - lx, o.y - ly) < TUNE.trapR + 1)) { T.lx = lx; T.ly = ly; break; } } }
      if (H && H.obj) { T.obj = H.obj({ x: T.x, y: T.y, dy: -0.4, r: TUNE.useR, kind: 'voTrap', h: -1.5, label: () => trapLabel(T), use: null, draw: c => safe(c, cc => drawTrap(cc, T, 'back')) }); S.objs.push(T.obj);
        T.objF = H.obj({ x: T.x, y: T.y, dy: 0.5, r: 0, kind: 'voTrapF', label: '', draw: c => safe(c, cc => drawTrap(cc, T, 'front')) }); S.objs.push(T.objF);
        T.objL = H.obj({ x: T.lx, y: T.ly, dy: 0, r: TUNE.leverR, kind: 'voLever', h: 1.2, label: () => (T.held ? `Release · ${T.held.name}` : ''), use: null, draw: c => safe(c, cc => drawLever(cc, T)) }); S.objs.push(T.objL); }
      S.traps.push(T); });
    // the three, side by side between the pet and the arena's far side (linked from the start)
    const fwd = Math.atan2(A.cy - me.y, A.cx - me.x), base = { x: A.cx + Math.cos(fwd) * A.r * 0.15, y: A.cy + Math.sin(fwd) * A.r * 0.15 };
    TUNE.voices.forEach((D, i) => { const off = (i - 1) * 3.1, px = -Math.sin(fwd), py = Math.cos(fwd); let x = base.x + px * off, y = base.y + py * off;
      if (S.traps.some(T => Math.hypot(T.x - x, T.y - y) < TUNE.catchR + D.r)) { x += Math.cos(fwd) * 2.2; y += Math.sin(fwd) * 2.2; }
      const q = X.freeSpot ? X.freeSpot(x, y, D.r * 0.5) || { x, y } : { x, y }, hp = Math.max(1, monHp * D.hp);
      const m = X.spawnMon('blob', q.x, q.y, { type: 'r13voice', boss: 'r13voice', fiend: 'r13voice', voice: D.kind, lesser: true, brute: true, bname: D.name,
        r: D.r, hp, spd: D.spd, xp: 260, color: D.col, glow: D.glow, aggro: true, act: 'fight', actT: 0, phase: 1, cd: 2, z: 0, mv: D.fly ? 2 : 0, still: true, landed: true, noTouch: true, foeK: 1, pack: -1, room: 0 });
      if (!m) return; m.maxhp = m.hp = hp;
      const v = { i, D, kind: D.kind, name: D.name, m, st: 'fight', hp, max: hp, res: 0, rebT: 0, trap: null, act: null, cd: 1.6 + i * 0.7, hd: fwd + PI, walk: 0, spd: 0, rise: 0, linked: true, iso: false, isoSeen: false, shat: 0, deadT: 0, strain: 0, flashT: 0, lastHp: hp, pin: 0, side: 1, hits: 0 };
      m.guardFn = () => (v.st === 'fight' ? 1 : 0);
      S.voices.push(v);
      if (H && H.obj) { const o = H.obj({ x: m.x, y: m.y, dy: 0.06, kind: 'voVoice', r: 0, label: '', draw: c => safe(c, cc => drawVoice(cc, v)) }); o.vRef = v; S.objs.push(o); } });
    if (S.voices.length < 3) { stop(); return false; }
    reserveAll();
    try { const api = typeof arc !== 'undefined' && arc && arc.game; if (api && typeof api.destroy === 'function') { const d0 = api.destroy, dw = function () { try { stop(); } catch (e) {} return d0.apply(this, arguments); }; api.destroy = dw; S.api = api; S.d0 = d0; S.dw = dw; } } catch (e) { /* (the stage's own stop) */ }
    for (const v of S.voices) { try { X.boom(v.m.x, v.m.y, 1.8, v.D.glow, '#FFFFFF', { n: 18, shake: 6 }); } catch (e) {} }
    X.shake(lowFx() ? 5 : 10, 0.6); sfx('crash');
    say("THE THREE VOICES OF R'LYEH", 'Trap two. Lead the third out of the link and kill it alone.', COL.link, 3.4);
    return true;
  }

  /* ---- the hidden reserve: a linked voice's record carries TUNE.reserveK x its health more, so no blow can kill it ---- */
  function setReserve(v, on) { const m = v.m; if (v.st === 'dead' || m.dead) return; const want = on ? v.max * TUNE.reserveK : 0;
    if (Math.abs(want - v.res) < 1e-9) return; const own = m.hp - v.res; v.res = want; m.maxhp = v.max + want; m.hp = own + want; }
  function reserveAll() { linkTick(0, true); for (const v of S.voices) setReserve(v, v.linked || v.st === 'broken'); }
  const ownHp = v => (v.st === 'dead' ? 0 : Math.max(0, v.m.hp - v.res));

  /* ================= the step ================= */
  function update(dt) {
    if (!S || S.over) return; const g = S.g; if (S.lastG === g.t) return; S.lastG = g.t;
    dt = Math.min(0.25, Math.max(0, dt || 0)); const held = g.stopT > 0 || g.cineT > 0, da = held ? 0 : dt; S.t += dt; S.bt += da; S.da = da;
    const me = S.me, X = S.X;
    for (const v of S.voices) voiceState(v, dt, da);
    if (S.allDead) { for (let i = S.fx.length - 1; i >= 0; i--) { const f = S.fx[i]; f.t += dt; if (f.t >= f.life) S.fx.splice(i, 1); } if (S.voices.every(v => v.deadT > 1.7)) S.over = true; return; }
    linkTick(da, false);
    for (const T of S.traps) trapTick(T, dt, da);
    for (const v of S.voices) { if (v.st !== 'fight' || S.frozen || v.still) continue; if (me.dead) { if (v.act) abortAct(v); continue; } voiceAI(v, da); }
    for (const v of S.voices) { if (v.act) { v.act.t += da; if (actTick(v, v.act, da)) v.act = null; } }
    for (const o of S.objs) if (o.vRef) { o.x = o.vRef.m.x; o.y = o.vRef.m.y; }
    for (let i = S.fx.length - 1; i >= 0; i--) { const f = S.fx[i]; f.t += dt; if (f.t >= f.life) S.fx.splice(i, 1); }
    // every one dead for good: the traps cleared, Cthulhu told (once)
    if (!S.allDead && S.voices.every(v => v.st === 'dead')) { S.allDead = true; clearTraps(); for (const v of S.voices) abortAct(v);
      say('THE VOICES ARE SILENT', 'All three destroyed for good', COL.gold, 2.6); sfx('fanfare'); try { X.flash(0.25, '#BFFFF8'); } catch (e) {}
      const h = S.hooks; try { if (h && typeof h.onAllDead === 'function') h.onAllDead(); } catch (e) { if (typeof console !== 'undefined') console.warn('Voices: onAllDead', e); } }
  }
  /* a voice's life: its own health against its reserve; a fall shattered (linked: it rebuilds) or final (isolated) */
  function voiceState(v, dt, da) {
    const m = v.m, X = S.X; v.rise = Math.min(1, v.rise + dt * 1.2); v.flashT = Math.max(0, v.flashT - dt);
    if (v.st === 'dead') { v.deadT += dt; v.shat = Math.min(1, v.shat + dt * 1.1); return; }
    if (v.st === 'broken') { v.rebT -= da; const k = v.rebT / TUNE.rebuild; v.shat = k > 0.25 ? Math.min(1, v.shat + dt * 2.5) : sstep(0, 0.25, k);
      m.hp = v.res + 1e-3; m.act = 'enter'; m.burn = 0; m.venom = 0;
      if (v.rebT <= 0) { v.st = 'fight'; m.act = 'fight'; v.shat = 0; m.hp = v.res + v.max; S.stat.rebuilds++; txt(m.x, m.y - 2.2, `The ${v.name} rebuilds!`, COL.rebuild, 15); sfx('hum');
        try { X.ring(m.x, m.y, 0.3, 3.2, 0.6, COL.rebuild, 0.3); X.boom(m.x, m.y, 1.2, COL.rebuild, '#FFFFFF', { n: 14, shake: 4 }); } catch (e) {} v.cd = Math.max(v.cd, 1.2); }
      return; }
    // fighting: hurt? its flash
    const own = m.hp - v.res; if (own < v.lastHp - 1e-6) v.flashT = 0.12; v.lastHp = own;
    if (m.dead) { // the game's own death: only possible once isolated (no reserve): final. (Linked and dead all the same, by some other way: it is shattered instead)
      if (v.linked && v.res > 0) { m.dead = false; if (S.X.mons.indexOf(m) < 0) S.X.mons.push(m); shatter(v); return; }
      die(v); return; }
    if (own <= 0) { if (v.linked) shatter(v); else { m.hp = 0; try { X.killMon(m); } catch (e) { m.dead = true; } die(v); } }
  }
  function shatter(v) { const m = v.m, X = S.X; v.st = 'broken'; v.rebT = TUNE.rebuild; abortAct(v); m.act = 'enter'; m.hp = v.res + 1e-3; v.lastHp = 0;
    txt(m.x, m.y - 2.4, 'Linked: it will rebuild', COL.rebuild, 15); sfx('crack'); X.shake(lowFx() ? 4 : 8, 0.3);
    try { X.boom(m.x, m.y, 1.6, v.D.glow, '#FFFFFF', { n: 20, shake: 0 }); } catch (e) {} S.fx.push({ kind: 'shards', x: m.x, y: m.y, col: v.D.glow, t: 0, life: 0.9 }); }
  function die(v) { const m = v.m, X = S.X; if (v.st === 'dead') return; v.st = 'dead'; v.deadT = 0; abortAct(v); m.dead = true; m.hp = 0; v.res = 0; S.stat.final++;
    if (v.trap) { const T = v.trap; T.held = null; T.cool = 0.8; v.trap = null; }
    const left = S.voices.filter(q => q.st !== 'dead').length;
    say(`${v.name.toUpperCase()} DESTROYED`, left ? `Killed alone: it will not rise again. ${left} left` : 'The last voice falls', COL.gold, 2.2); sfx('crash'); X.flash(0.2, '#FFFFFF');
    try { X.boom(m.x, m.y, 2.2, v.D.glow, '#FFFFFF', { n: 30, shake: 10 }); X.ring(m.x, m.y, 0.3, 4, 0.8, COL.gold, 0.4); } catch (e) {} }

  /* ---- the links: every pair within reach; its strain toward the limit; the snap ---- */
  function linkTick(da, quiet) {
    const L = S.voices, X = S.X, R = S.link;
    for (const v of L) v.nl = 0;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], key = i + '-' + j, alive = a.st !== 'dead' && b.st !== 'dead', d = Math.hypot(a.m.x - b.m.x, a.m.y - b.m.y), was = S.links[key] ? S.links[key].on : false, on = alive && d < R;
      S.links[key] = { a, b, on, d, k: cl(d / R) };
      if (on) { a.nl++; b.nl++; }
      if (!quiet && was && !on && alive) { S.stat.breaks++; const me = S.me, near = Math.hypot(a.m.x - me.x, a.m.y - me.y) < Math.hypot(b.m.x - me.x, b.m.y - me.y) ? a : b;
        S.fx.push({ kind: 'snap', a, b, t: 0, life: 1.2 }); txt(near.m.x, near.m.y - 3.0, 'LINK BROKEN', COL.snap, 18); sfx('crack'); X.shake(lowFx() ? 3 : 6, 0.25);
        for (const q of [a, b]) { try { X.ring(q.m.x, q.m.y, 0.2, 2.0, 0.45, COL.snap, 0.2); } catch (e) {} } }
      if (!quiet && !was && on && alive && S.t > 0.5) { const mx = (a.m.x + b.m.x) / 2, my = (a.m.y + b.m.y) / 2; txt(mx, my - 1.4, 'Linked again', COL.link, 13); } }
    for (const v of L) { const was = v.linked; v.linked = v.st !== 'dead' && v.nl > 0;
      if (v.st === 'dead') continue;
      setReserve(v, v.linked || v.st === 'broken');
      if (!quiet && was && !v.linked && v.st === 'fight') { v.iso = true; txt(v.m.x, v.m.y - 2.6, `${v.name}: ISOLATED, a kill is final`, COL.iso, 15); if (!S.warned.iso) { S.warned.iso = true; say('ISOLATED', `The ${v.name} is cut off: kill it now and it stays dead`, COL.iso, 2.2); } }
      if (v.linked) v.iso = false; else if (v.st === 'fight') v.iso = true; }
  }

  /* ---- the traps ---- */
  const inTrap = (T, v) => Math.hypot(v.m.x - T.x, v.m.y - T.y) < TUNE.catchR;
  const candidate = T => (T.held || T.cool > 0 ? null : S.voices.find(v => v.st === 'fight' && !v.trap && inTrap(T, v)) || null);
  function trapLabel(T) { if (!S || S.over || T.held) return ''; return candidate(T) ? 'Trap' : ''; }
  function useTrap(T) { if (!S || S.over) return; const X = S.X;
    if (T.held) { const v = T.held; T.held = null; v.trap = null; T.cool = TUNE.trapCool; S.stat.releases++; txt(T.x, T.y - 2.2, `The ${v.name} is released`, COL.trap, 15); sfx('whoosh'); try { X.ring(T.x, T.y, 0.3, 2.4, 0.5, COL.trap, 0.2); } catch (e) {} v.cd = Math.max(v.cd, 1.0); return; }
    const v = candidate(T);
    if (!v) { txt(T.x, T.y - 2.0, T.cool > 0 ? 'The clamps are still opening' : 'Draw a Voice into the circle first', '#FFFFFF', 13); return; }
    if (S.traps.some(o => o !== T && o.held === v)) return;
    T.held = v; v.trap = T; abortAct(v); S.stat.traps++; T.flash = 1; v.cd = Math.max(v.cd, 1.4);
    txt(T.x, T.y - 2.4, `The ${v.name} is trapped!`, COL.trap, 16); sfx('fanfare'); X.shake(lowFx() ? 4 : 8, 0.3); try { X.ring(T.x, T.y, 0.3, 2.6, 0.5, COL.trap, 0.25); } catch (e) {}
    if (!S.warned.trap) { S.warned.trap = true; say('TRAPPED', 'Held fast, it can only strike close round itself. Its rune stone lets it go.', COL.trap, 2.6); } }
  function trapTick(T, dt, da) { T.cool = Math.max(0, T.cool - da); T.flash = Math.max(0, T.flash - dt * 1.5);
    const want = T.held ? 1 : 0; T.close += (want - T.close) * Math.min(1, dt * (want ? 7 : 4)); if (Math.abs(T.close - want) < 0.003) T.close = want;
    T.ready = !!candidate(T); T.glow += ((T.held ? 1.2 : T.ready ? 1.6 + 0.4 * Math.sin(S.t * 8) : 0.25) - T.glow) * Math.min(1, dt * 6);
    const v = T.held; if (v) { if (v.st === 'dead') { T.held = null; v.trap = null; return; } const m = v.m; m.x = lerp(m.x, T.x, Math.min(1, dt * 8)); m.y = lerp(m.y, T.y, Math.min(1, dt * 8)); m.kbx = m.kby = 0; v.strain = Math.min(1, v.strain + dt * 2); }
    // (each control live only when it can act: the trap's own while a free voice stands in it, the release stone while it holds one)
    // (the rift's channel keeps o.used until the pet steps away while the control is live: a control coming live is fresh)
    const live = (o, on) => { if (!o || T.gone) return; if (on && !o.use) { o.used = false; o.ch = 0; o.use = () => useTrap(T); } else if (!on) o.use = null; };
    live(T.obj, T.ready && !T.held); live(T.objL, !!T.held); }
  function clearTraps() { for (const T of S.traps) { if (T.held) { T.held.trap = null; T.held = null; } T.gone = true; } const R = S.X && S.X.rift, list = R && R.objs;
    for (const T of S.traps) for (const o of [T.obj, T.objF, T.objL]) { if (!o) continue; o.use = null; o.label = ''; o.draw = null; if (list) { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); } const k = S.objs.indexOf(o); if (k >= 0) S.objs.splice(k, 1); }
    for (const T of S.traps) { try { S.X.ring(T.x, T.y, 0.3, 2.6, 0.6, COL.rune, 0.3); } catch (e) {} } }

  /* ================= their minds ================= */
  function voiceAI(v, da) {
    const m = v.m, me = S.me, X = S.X, A = S.A, dx = me.x - m.x, dy = me.y - m.y, d = Math.hypot(dx, dy) || 1e-3, ux = dx / d, uy = dy / d, sl = (m.chill > 0 ? 0.75 : 1) * (m.stun > 0 ? 0 : 1) * (m.freeze > 0 ? 0 : 1);
    v.cd -= da * (v.trap ? 0.85 : 1); v.spd = 0;
    if (v.act) { v.walk += da * 0.5; return; }
    if (!v.trap) {
      let mx = 0, my = 0, sp = v.D.spd * sl;
      if (v.kind === 'cant') { const [lo, hi] = TUNE.cant.keep; if (d > hi) { mx = ux; my = uy; } else if (d < lo) { mx = -ux; my = -uy; } else { const s = Math.sin(S.t * 0.5 + v.i) > 0 ? 1 : -1; mx = -uy * s * 0.3; my = ux * s * 0.3; } }   // (it hangs a few tiles off its prey, drifting round it)
      else if (d > m.r + me.r + 0.3) { mx = ux; my = uy; }
      if (mx || my) { const nx = m.x + mx * sp * da, ny = m.y + my * sp * da;   // (kept on the arena: never stepped out past its rim)
        if (Math.hypot(nx - A.cx, ny - A.cy) < A.r - m.r * 0.6 || Math.hypot(nx - A.cx, ny - A.cy) < Math.hypot(m.x - A.cx, m.y - A.cy)) { if (v.D.fly) { m.x = nx; m.y = ny; } else if (X.moveEnt) X.moveEnt(m, nx - m.x, ny - m.y); else { m.x = nx; m.y = ny; } }
        v.spd = Math.hypot(mx, my); v.walk += da * (v.kind === 'reef' ? 0.75 : v.kind === 'rav' ? 2.2 : 0.6) * v.spd; }
      v.hd = turn(v.hd, Math.atan2(dy, dx), da * (v.kind === 'reef' ? 2.2 : 6));
    } else { v.hd = turn(v.hd, Math.atan2(dy, dx), da * 2); }
    if (v.cd > 0 || me.dead) return;
    // its next attack
    const T = TUNE[v.kind];
    if (v.trap) {   // held: only close round itself, slowly
      if (v.kind === 'reef' && d < T.pinR + 1.6) startAct(v, 'slam', { r: T.pinR, tell: T.pinTell, pinned: true });
      else if (v.kind === 'cant') startAct(v, 'circles', { n: T.pinN, pinned: true });
      else if (v.kind === 'rav' && d < TUNE.rav.sweep.len + 0.8) startAct(v, 'sweep', { pinned: true });
      else v.cd = 0.6;
      return; }
    if (v.kind === 'reef') { if (d < T.slam.near) startAct(v, 'slam'); else if (d > T.charge.min && d < T.charge.max) startAct(v, 'charge'); else v.cd = 0.4; }
    else if (v.kind === 'cant') { if ((v.hits++ % 2 === 0 || d > 9) && d < T.beam.len - 1) startAct(v, 'beam'); else startAct(v, 'circles'); }
    else { if (d < T.sweep.near) startAct(v, 'sweep'); else if (d > T.lunge.min && d < T.lunge.max) startAct(v, 'lunge'); else v.cd = 0.25; }
  }
  const turn = (a, b, k) => a + angW(b - a) * Math.min(1, k);

  /* ---- an attack: its warning on the floor (X.warn: the same shape and size as the blow), its strike on the same clock ---- */
  function warn(A, o) { S.X.warn(Object.assign({ own: 'enemy', src: A.v.m }, o, { drawn: () => !!A.dead })); }
  function startAct(v, kind, o) {
    o = o || {}; const m = v.m, me = S.me, X = S.X, T = TUNE[v.kind]; let A = { kind, v, t: 0, pinned: !!o.pinned, hit: false };
    if (kind === 'charge') { const C = T.charge, a = Math.atan2(me.y - m.y, me.x - m.x), len = Math.min(C.len, Math.max(4, distToRim(m.x, m.y, a) - m.r * 0.4));
      Object.assign(A, { tell: C.tell, a, len, w: C.w, x0: m.x, y0: m.y, dur: C.tell + len / C.v + 0.5, cd: C.cd }); v.hd = a; warn(A, { shape: 'line', x: m.x, y: m.y, a, len, w: C.w, life: C.tell, max: C.tell, color: COL.red }); sfx('hum'); }
    else if (kind === 'slam') { const C = T.slam, r = o.r || C.r, tell = o.tell || C.tell; Object.assign(A, { tell, r, x: m.x, y: m.y, dur: tell + 0.55, cd: o.pinned ? T.pinCd : C.cd }); warn(A, { x: m.x, y: m.y, r, life: tell, max: tell, color: COL.red }); sfx('whoosh'); }
    else if (kind === 'circles') { const C = T.circles, n = o.n || C.n, list = [], ok = (x, y) => !list.some(p => Math.hypot(p.x - x, p.y - y) < C.r * 1.9) && Math.hypot(x - S.A.cx, y - S.A.cy) < S.A.r;
      list.push({ x: me.x + (me.vx || 0) * 0.2, y: me.y + (me.vy || 0) * 0.2 });
      for (let k = 0; k < 40 && list.length < n; k++) { const an = Math.random() * TAU, rr = 2.4 + Math.random() * 2.6, x = me.x + Math.cos(an) * rr, y = me.y + Math.sin(an) * rr; if (ok(x, y)) list.push({ x, y }); }
      Object.assign(A, { list: list.map((p, i) => ({ x: p.x, y: p.y, r: C.r, at: C.first + i * C.gap + (o.pinned ? 0.3 : 0), hit: false })), cd: o.pinned ? T.pinCd : C.cd }); A.tell = A.list[0].at; A.dur = A.list[A.list.length - 1].at + 0.6;
      for (const c of A.list) warn(A, { x: c.x, y: c.y, r: c.r, life: c.at, max: c.at, color: '#B07CF0' }); sfx('sparkle'); }
    else if (kind === 'beam') { const C = T.beam, a = Math.atan2(me.y - m.y, me.x - m.x); Object.assign(A, { tell: C.tell, a, len: C.len, w: C.w, x0: m.x, y0: m.y, dur: C.tell + 0.45, cd: C.cd }); warn(A, { shape: 'line', x: m.x, y: m.y, a, len: C.len, w: C.w, life: C.tell, max: C.tell, color: '#B07CF0' }); sfx('hum'); }
    else if (kind === 'lunge') { const C = T.lunge, a = Math.atan2(me.y - m.y, me.x - m.x), len = Math.min(C.len, Math.max(2.5, distToRim(m.x, m.y, a) - m.r * 0.4)); Object.assign(A, { tell: C.tell, a, len, w: C.w, x0: m.x, y0: m.y, dur: C.tell + C.dur + 0.35, cd: C.cd }); v.hd = a;
      warn(A, { shape: 'line', x: m.x, y: m.y, a, len, w: C.w, life: C.tell, max: C.tell, color: COL.red }); sfx('whoosh'); }
    else if (kind === 'sweep') { const C = T.sweep || TUNE.rav.sweep, a = Math.atan2(me.y - m.y, me.x - m.x); v.side = -v.side; Object.assign(A, { tell: C.tell * (o.pinned ? 1.2 : 1), a, len: C.len, spread: C.spread, x: m.x, y: m.y, dur: C.tell * (o.pinned ? 1.2 : 1) + 0.4, cd: o.pinned ? T.pinCd : C.cd }); v.hd = a;
      warn(A, { shape: 'cone', x: m.x, y: m.y, a, len: C.len, spread: C.spread, life: A.tell, max: A.tell, color: COL.red }); sfx('whoosh'); }
    v.act = A; return A; }
  /* how far from (x, y) along a to the arena's rim */
  function distToRim(x, y, a) { const A = S.A, dx = x - A.cx, dy = y - A.cy, c = Math.cos(a), s = Math.sin(a), b = dx * c + dy * s, q = dx * dx + dy * dy - A.r * A.r, disc = b * b - q; return disc > 0 ? Math.max(0, -b + Math.sqrt(disc)) : 0; }
  function hurt(v, kind, o) { const me = S.me, X = S.X; if (me.dead) return false; S.stat.inside[kind] = (S.stat.inside[kind] || 0) + 1; let maxHp = 100; try { const ST = X.ST ? X.ST() : null; if (ST && ST.hp) maxHp = ST.hp; } catch (e) {}
    const fk = X.F && X.F.rift && X.F.rift.foeK, k = fk && fk.dmg ? fk.dmg : 1, d = maxHp * (TUNE.hit[kind] || 0.1) / k;   // (the rift's foe blow multiplier undone: the share is of the pet's own health)
    const ok = X.hurtPet(d, v.m, o && o.ground ? { ground: true } : null); if (ok) S.stat.hits[kind] = (S.stat.hits[kind] || 0) + 1; return ok; }
  function abortAct(v) { if (v.act) { v.act.dead = true; v.cd = Math.max(v.cd, 0.6); } v.act = null; }
  /* (R13 CT3) the weight of their blows (docs/RIFT13-BRIEF-3.md 4), on Cthulhu's pools (R13_CTHU_FX): dust and light drawn into the
     warned shape before it lands, then debris, a shockwave over the floor and a mark (cracks, a crater, a scorched line, furrows) that
     fades; each logged with a check that it sits on the shape the warning showed (test.fxLog) */
  const FXV = () => (typeof R13_CTHU_FX !== 'undefined' ? R13_CTHU_FX : null);
  const FXLOG = [];
  function vlog(kind, onShape) { FXLOG.push({ kind, onShape: !!onShape, t: S ? +S.t.toFixed(2) : 0 }); if (FXLOG.length > 120) FXLOG.shift(); }
  function antFx(A, da) { const F = FXV(); if (!F || calm() || !(A.tell > 0) || A.t > A.tell || A.t < A.tell * 0.45) return; if (Math.floor((A.t - da) * 7) === Math.floor(A.t * 7)) return;
    if (A.kind === 'slam') F.gather(A.x, A.y, 2, A.r * 1.4, '#FFD0A0', 0.45); else if (A.kind === 'circles') { for (const c of A.list) if (!c.hit && A.t > c.at - 0.6) F.gather(c.x, c.y, 1, c.r * 1.6, '#D8B0FF', 0.4); }
    else if (A.kind === 'charge' || A.kind === 'lunge' || A.kind === 'beam') F.gather(A.x0 + Math.cos(A.a) * 0.8, A.y0 + Math.sin(A.a) * 0.8, 1, 1.4, A.kind === 'beam' ? '#9AF4FF' : '#C8E0D8', 0.4); }
  // true when it is done
  function actTick(v, A, da) {
    const t = A.t, t0 = t - da, cross = x => t0 < x && t >= x, me = S.me, m = v.m, X = S.X;
    if (A.dead || v.st !== 'fight') return true;
    antFx(A, da); const F = FXV();
    if (A.kind === 'charge') { const C = TUNE.reef.charge;
      if (t >= A.tell) { const s0 = Math.max(0, (t0 - A.tell) * C.v), s1 = Math.min(A.len, (t - A.tell) * C.v);
        if (cross(A.tell)) { sfx('roar'); X.shake(lowFx() ? 4 : 8, 0.3); }
        if (s1 > s0 && !v.trap) { const nx = A.x0 + Math.cos(A.a) * s1, ny = A.y0 + Math.sin(A.a) * s1; if (X.moveEnt) X.moveEnt(m, nx - m.x, ny - m.y); else { m.x = nx; m.y = ny; }
          // the pet in the lane as the shell passes it
          if (!A.hit && !me.dead && X.inLine(A.x0, A.y0, A.a, A.len, A.w)) { const al = (me.x - A.x0) * Math.cos(A.a) + (me.y - A.y0) * Math.sin(A.a); if (al <= s1 + m.r * 0.5) { A.hit = true; if (hurt(v, 'charge', { ground: true })) me.push = { vx: Math.cos(A.a) * 7, vy: Math.sin(A.a) * 7, t: 0.22 }; } }
          if (!calm() && Math.random() < 0.6) try { X.part({ kind: 'spark', x: m.x - Math.cos(A.a) * m.r, y: m.y - Math.sin(A.a) * m.r, vx: (Math.random() - 0.5) * 3, vy: -2 - Math.random() * 2, life: 0.4, max: 0.4, size: 3, color: '#C8D8D0' }); } catch (e) {} }
        if (cross(A.tell + A.len / C.v)) { X.shake(lowFx() ? 5 : 10, 0.3); sfx('thud'); try { X.ring(m.x, m.y, 0.3, 2.4, 0.4, '#C8E0D8', 0.2); } catch (e) {}
          if (F) { const ex = A.x0 + Math.cos(A.a) * A.len, ey = A.y0 + Math.sin(A.a) * A.len; F.shock({ x: ex, y: ey, r0: 0.4, r1: 2.6, life: 0.5, w: 0.35, col: '#E8F0E8', st: 'd' }); F.debris(ex, ey, 9, { dir: A.a, spread: 1.6, sp: 3.5, vz: 5 }); F.decal({ kind: 'gouge', x0: A.x0, y0: A.y0, x1: ex, y1: ey, w: A.w * 0.8, life: 2.2, col: '#C8E0D8' }); vlog('charge', X.inLine(A.x0, A.y0, A.a, A.len, A.w) === X.inLine(A.x0, A.y0, A.a, A.len, A.w) && Math.abs(Math.hypot(ex - A.x0, ey - A.y0) - A.len) < 1e-6); } } }
      if (t >= A.dur) { v.cd = A.cd; return true; } return false; }
    if (A.kind === 'slam') { if (cross(A.tell)) { X.shake(lowFx() ? 6 : 12, 0.35); sfx('crash'); S.fx.push({ kind: 'quake', x: A.x, y: A.y, r: A.r, t: 0, life: 0.6 }); try { X.ring(A.x, A.y, 0.3, A.r, 0.45, '#FFD0A0', 0.25); } catch (e) {}
        if (F) { const sh = F.shock({ x: A.x, y: A.y, r0: 0.4, r1: A.r, life: 0.5, w: 0.4, col: '#FFE0B0', st: 'd' }); F.debris(A.x, A.y, 10, { sp: 3.5, vz: 6, jit: A.r * 0.8 }); F.decal({ kind: 'crack', x0: A.x, y0: A.y, r: A.r * 0.8, life: 2.4, col: '#FFD0A0' }); vlog('slam', sh && sh.x === A.x && sh.y === A.y && sh.r1 === A.r); }
        if (!me.dead && Math.hypot(me.x - A.x, me.y - A.y) < A.r + me.r * 0.5) { if (hurt(v, A.pinned ? 'pinned' : 'slam', { ground: true })) { const pa = Math.atan2(me.y - A.y, me.x - A.x); me.push = { vx: Math.cos(pa) * 6, vy: Math.sin(pa) * 6, t: 0.2 }; } } }
      if (t >= A.dur) { v.cd = A.cd; return true; } return false; }
    if (A.kind === 'circles') { for (const c of A.list) if (!c.hit && t >= c.at) { c.hit = true; S.fx.push({ kind: 'burst', x: c.x, y: c.y, r: c.r, t: 0, life: 0.55 }); sfx('thud'); X.shake(lowFx() ? 2 : 4, 0.15);
          if (F) { const sh = F.shock({ x: c.x, y: c.y, r0: 0.2, r1: c.r * 1.15, life: 0.45, w: 0.25, col: '#E8D0FF' }); F.debris(c.x, c.y, 5, { sp: 2.5, vz: 5, jit: c.r * 0.6, col: '#3A2A50', glow: 0.5 }); F.decal({ kind: 'crater', x0: c.x, y0: c.y, r: c.r * 0.85, life: 2.0, col: '#C8A0FF' }); vlog('circle', sh && sh.x === c.x && sh.y === c.y); }
          if (!me.dead && Math.hypot(me.x - c.x, me.y - c.y) < c.r + me.r * 0.5) hurt(v, A.pinned ? 'pinned' : 'circle', { ground: true }); }
      if (t >= A.dur) { v.cd = A.cd; return true; } return false; }
    if (A.kind === 'beam') { if (cross(A.tell)) { S.fx.push({ kind: 'beam', x: A.x0, y: A.y0, a: A.a, len: A.len, w: A.w, t: 0, life: 0.45 }); sfx('zap'); X.shake(lowFx() ? 3 : 6, 0.2);
        if (F) { const x1 = A.x0 + Math.cos(A.a) * A.len, y1 = A.y0 + Math.sin(A.a) * A.len; F.decal({ kind: 'scorch', x0: A.x0, y0: A.y0, x1, y1, w: A.w * 0.8, life: 2.6, col: '#9AF4FF' }); F.debris(x1, y1, 5, { sp: 2.5, vz: 5, glow: 0.6, col: '#2A3A50' }); F.shock({ x: x1, y: y1, r0: 0.2, r1: 1.4, life: 0.4, w: 0.22, col: '#9AF4FF' }); vlog('beam', Math.abs(Math.hypot(x1 - A.x0, y1 - A.y0) - A.len) < 1e-6); }
        if (!me.dead && X.inLine(A.x0, A.y0, A.a, A.len, A.w)) hurt(v, 'beam'); }
      if (t >= A.dur) { v.cd = A.cd; return true; } return false; }
    if (A.kind === 'lunge') { const C = TUNE.rav.lunge;
      if (t >= A.tell && t < A.tell + C.dur) { const s0 = A.len * eout((t0 - A.tell) / C.dur), s1 = A.len * eout((t - A.tell) / C.dur); if (!v.trap) { const nx = A.x0 + Math.cos(A.a) * s1, ny = A.y0 + Math.sin(A.a) * s1; if (X.moveEnt) X.moveEnt(m, nx - m.x, ny - m.y); else { m.x = nx; m.y = ny; } }
        if (cross(A.tell)) sfx('roar');
        if (!A.hit && !me.dead && X.inLine(A.x0, A.y0, A.a, A.len, A.w)) { const al = (me.x - A.x0) * Math.cos(A.a) + (me.y - A.y0) * Math.sin(A.a); if (al <= s1 + m.r * 0.6) { A.hit = true; hurt(v, 'lunge', { ground: true }); } }
        if (F && t0 < A.tell + C.dur * 0.6 && t >= A.tell + C.dur * 0.6) { const ex = A.x0 + Math.cos(A.a) * A.len, ey = A.y0 + Math.sin(A.a) * A.len; F.decal({ kind: 'gouge', x0: A.x0, y0: A.y0, x1: ex, y1: ey, w: A.w * 0.7, life: 1.8, col: '#C8FFFF' }); F.debris(ex, ey, 6, { dir: A.a, spread: 1.2, sp: 3, vz: 4 }); F.shock({ x: ex, y: ey, r0: 0.3, r1: 1.6, life: 0.4, w: 0.22, st: 'd', col: '#C8E0D8' }); vlog('lunge', true); } }
      if (t >= A.dur) { v.cd = A.cd; return true; } return false; }
    if (A.kind === 'sweep') { if (cross(A.tell)) { S.fx.push({ kind: 'slash', x: A.x, y: A.y, a: A.a, len: A.len, spread: A.spread, side: v.side, t: 0, life: 0.35 }); sfx('whoosh'); X.shake(lowFx() ? 2 : 5, 0.15);
        if (F) { const sh = F.shock({ x: A.x, y: A.y, r0: A.len * 0.3, r1: A.len, life: 0.35, w: 0.3, a: A.a - A.spread, a1: A.a + A.spread, col: '#C8FFFF' }); for (let i = 0; i < 4; i++) { const an = A.a + (i / 3 - 0.5) * 2 * A.spread * 0.9, d = A.len * 0.8; F.debris(A.x + Math.cos(an) * d, A.y + Math.sin(an) * d, 2, { dir: an, spread: 0.6, sp: 2.5, vz: 4 }); }
          vlog('sweep', sh && sh.r1 === A.len && Math.abs(sh.a1 - sh.a - 2 * A.spread) < 1e-9); }
        if (!me.dead && X.inCone(A.x, A.y, A.a, A.len, A.spread)) hurt(v, A.pinned ? 'pinned' : 'sweep', { ground: true }); }
      if (t >= A.dur) { v.cd = A.cd; return true; } return false; }
    return true;
  }

  /* ================= drawing ================= */
  function poseOf(v) { const A = v.act, m = v.m; let act = '', u = 0;
    if (A && !A.dead) { act = A.kind; const tell = A.tell || 0.5; u = A.t < tell ? -1 + A.t / tell : cl((A.t - tell) / Math.max(0.2, (A.dur - tell))); }
    const G = GL(); return { t: S.bt + v.i * 7.3, hd: Math.atan2(Math.sin(v.hd) / (G ? G.GY : 0.72), Math.cos(v.hd)), walk: v.walk, spd: v.spd, act, u, side: v.side, trap: v.trap ? v.trap.close : 0, strain: v.trap ? 1 : 0,
      shat: v.st === 'fight' ? 0 : v.shat, flash: v.flashT, glow: (A && !A.dead && A.t < (A.tell || 0) ? 0.6 * (A.t / (A.tell || 1)) : 0) + (v.st === 'broken' && v.rebT < TUNE.rebuild * 0.25 ? 1.2 : 0), alpha: v.st === 'dead' ? 1 - sstep(0.4, 1.6, v.deadT) : Math.min(1, v.rise * 1.5), dead: v.st === 'dead' ? sstep(0, 0.6, v.deadT) : 0 }; }
  function drawVoice(c, v) { const X = S.X, G = GL(), m = v.m; if (v.st === 'dead' && v.deadT > 1.6) return; const k = X.Tz(), X0 = X.sx(m.x), Y0 = X.sy(m.y), P = poseOf(v);
    c.save(); c.globalAlpha *= 0.35 * (P.alpha); c.fillStyle = '#04141A'; c.beginPath(); c.ellipse(X0, Y0 + k * 0.05, m.r * k * 1.15 * (v.kind === 'cant' ? 0.7 : 1), m.r * k * 0.45 * (v.kind === 'cant' ? 0.7 : 1), 0, 0, TAU); c.fill(); c.restore();
    if (!G) return; if (!G.draw(c, v.kind, P, X0, Y0, k)) G.draw2D(c, v.kind, P, X0, Y0, k); }
  function drawTrap(c, T, part) { if (!S || T.gone) return; const X = S.X, G = GL(), k = X.Tz(), X0 = X.sx(T.x), Y0 = X.sy(T.y), P = { close: T.close, glow: T.glow };
    if (G && !G.drawTrap(c, P, X0, Y0, k, part)) G.drawTrap2D(c, P, X0, Y0, k, part); }
  function drawLever(c, T) { if (!S || T.gone) return; const X = S.X, k = X.Tz(), x = X.sx(T.lx), y = X.sy(T.ly), on = !!T.held, t = S.bt, p = calm() ? 0.7 : 0.5 + 0.5 * Math.sin(t * 5), F = GL() && GL().fg();
    c.save(); c.fillStyle = 'rgba(4,20,26,.4)'; c.beginPath(); c.ellipse(x, y, k * 0.42, k * 0.16, 0, 0, TAU); c.fill();
    const g = c.createLinearGradient(x - k * 0.3, 0, x + k * 0.3, 0); g.addColorStop(0, '#5E665F'); g.addColorStop(0.55, '#3E4640'); g.addColorStop(1, '#232A26'); c.fillStyle = g; c.strokeStyle = '#141A17'; c.lineWidth = Math.max(1, k * 0.04);
    c.beginPath(); c.moveTo(x - k * 0.3, y); c.lineTo(x - k * 0.25, y - k * 0.95); c.quadraticCurveTo(x, y - k * 1.2, x + k * 0.25, y - k * 0.95); c.lineTo(x + k * 0.3, y); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = on ? hexA(COL.trap, 0.6 + 0.4 * p) : hexA(COL.rune, 0.35); c.lineWidth = Math.max(1.2, k * 0.06); c.beginPath(); c.moveTo(x, y - k * 0.85); c.lineTo(x, y - k * 0.25); c.moveTo(x - k * 0.14, y - k * 0.7); c.lineTo(x + k * 0.14, y - k * 0.5); c.moveTo(x + k * 0.14, y - k * 0.7); c.lineTo(x - k * 0.14, y - k * 0.5); c.stroke();
    if (on) { c.setLineDash([k * 0.2, k * 0.12]); c.lineDashOffset = calm() ? 0 : -t * k * 0.6; c.strokeStyle = hexA(COL.trap, 0.55 + 0.35 * p); c.lineWidth = Math.max(1.5, k * 0.07); c.beginPath(); c.arc(x, y, (TUNE.leverR + 0.5) * k, 0, TAU); c.stroke(); c.setLineDash([]); }
    c.restore(); if (F && on) { const Q = F.begin(c, null); try { Q.glow(x, y - k * 0.6, k * 0.9, COL.trap, 0.35 + 0.2 * p); } finally { F.flush(c); } } }
  /* the floor: each trap's circle (its runes lit; bright when a voice stands in it), the reach of a trapped voice's link, the attacks' own marks */
  function drawGround(c) { if (!S) return; const X = S.X, T = X.Tz(), t = S.bt, cm = calm(), F = GL() && GL().fg();
    for (const Tr of S.traps) { if (Tr.gone) continue; const x = X.sx(Tr.x), y = X.sy(Tr.y), r = TUNE.trapR * T, pul = cm ? 0.6 : 0.5 + 0.5 * Math.sin(t * 6);
      c.save(); c.globalAlpha = 0.9; c.strokeStyle = hexA(Tr.ready ? COL.trap : Tr.held ? COL.trap : COL.rune, Tr.ready ? 0.55 + 0.4 * pul : 0.45); c.lineWidth = Math.max(1.5, T * (Tr.ready ? 0.12 : 0.07)); c.setLineDash(Tr.held ? [] : [T * 0.3, T * 0.16]); c.lineDashOffset = cm ? 0 : -t * T * 0.4;
      c.beginPath(); c.arc(x, y, r * 1.12, 0, TAU); c.stroke(); c.setLineDash([]); c.restore();
      if (F) { const Q = F.begin(c, null); try { Q.glow(x, y, r * 1.3, Tr.ready ? COL.trap : COL.rune, (Tr.ready ? 0.3 + 0.2 * pul : 0.12) + Tr.flash * 0.4, 1); } finally { F.flush(c); } } }
    for (const Tr of S.traps) { if (Tr.gone || !Tr.held) continue; c.save(); c.strokeStyle = hexA(COL.trap, 0.3); c.lineWidth = Math.max(1, T * 0.05); c.setLineDash([T * 0.1, T * 0.2]); c.beginPath(); c.moveTo(X.sx(Tr.lx), X.sy(Tr.ly)); c.lineTo(X.sx(Tr.x), X.sy(Tr.y)); c.stroke(); c.restore(); }
    // a trapped voice's link reach: lead the free one past this ring
    for (const v of S.voices) { if (!v.trap || v.st === 'dead') continue; const x = X.sx(v.m.x), y = X.sy(v.m.y), R = S.link * T, free = S.voices.some(q => q !== v && q.st === 'fight' && !q.trap);
      c.save(); c.strokeStyle = hexA(COL.link, free ? 0.32 : 0.16); c.lineWidth = Math.max(1, T * 0.05); c.setLineDash([T * 0.12, T * 0.28]); c.lineDashOffset = cm ? 0 : t * T * 0.3; c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke(); c.setLineDash([]); c.restore(); }
    // the attacks' own marks over the warnings: the Cantor's circles' runes, the charge's dust arrow
    for (const v of S.voices) { const A = v.act; if (!A || A.dead) continue;
      if (A.kind === 'circles') for (const cc of A.list) { if (cc.hit) continue; const x = X.sx(cc.x), y = X.sy(cc.y), r = cc.r * T, u = cl(A.t / cc.at); c.save(); c.strokeStyle = hexA('#D8B0FF', 0.5 + 0.4 * u); c.lineWidth = Math.max(1, T * 0.05);
        for (let i = 0; i < 6; i++) { const a0 = i / 6 * TAU + (cm ? 0 : t * 0.8), a1 = a0 + TAU / 6 * 0.7; c.beginPath(); c.arc(x, y, r * (0.78 + 0.1 * u), a0, a1); c.stroke(); }
        c.beginPath(); c.arc(x, y, r * u, 0, TAU); c.stroke(); c.restore(); } }
  }
  /* over everything: the links (chains of light), the traps' chains, the attacks' flashes, the voices' bars and states */
  function drawOver(c) { if (!S) return; const X = S.X, G = GL(), T = X.Tz(), t = S.bt, cm = calm(), lf = lowFx(), F = G && G.fg();
    const chestOf = v => { const P = poseOf(v), an = G ? G.anchors(v.kind, P) : { chest: [0, 0, 1] }, p = an.chest; return [X.sx(v.m.x) + p[0] * T, X.sy(v.m.y) + (p[1] * 0.72 - p[2] * 0.695) * T]; };
    const Q = F ? F.begin(c, null) : null;
    try {
      // the links
      for (const key in S.links) { const L = S.links[key]; if (!L.on) continue; const a = L.a, b = L.b, p0 = chestOf(a), p1 = chestOf(b), k = L.k, strain = sstep(0.6, 1, k), col = strain > 0.02 ? mixCol(COL.link, k > 0.9 ? COL.snap : COL.strain, strain) : COL.link;
        const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2 + T * (0.9 * (1 - k)) + (cm ? 0 : Math.sin(t * 2.4 + a.i) * T * 0.15 * (1 - strain)), shk = cm ? 0 : strain * T * 0.08;
        const pt = u => [(1 - u) * (1 - u) * p0[0] + 2 * u * (1 - u) * mx + u * u * p1[0] + (shk ? (Math.random() - 0.5) * shk : 0), (1 - u) * (1 - u) * p0[1] + 2 * u * (1 - u) * my + u * u * p1[1] + (shk ? (Math.random() - 0.5) * shk : 0)];
        const n = Math.max(8, Math.round(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / (T * 0.32)));
        if (Q) { let q0 = pt(0); for (let i = 1; i <= n; i++) { const q1 = pt(i / n); Q.ebeam(q0[0], q0[1], q1[0], q1[1], T * (0.2 - 0.09 * strain), col, 0.7, 0.75 - 0.25 * strain, 1.3 + a.i, 2.4); q0 = q1; } }
        // the chain's links (alternating ovals along the curve)
        c.save(); c.lineWidth = Math.max(1, T * (0.06 - 0.025 * strain)); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, q = pt(u), q2 = pt(Math.min(1, u + 0.02)), an = Math.atan2(q2[1] - q[1], q2[0] - q[0]);
          c.strokeStyle = hexA(i % 2 ? '#E8FFFF' : col, 0.85); c.beginPath(); c.ellipse(q[0], q[1], T * 0.16, T * (i % 2 ? 0.035 : 0.08), an, 0, TAU); c.stroke(); } c.restore();
        if (strain > 0.4 && !cm && Q) { const q = pt(0.5); Q.star(q[0], q[1], T * 0.4 * strain, 0.6 * strain * (0.5 + 0.5 * Math.sin(t * 30)), '#FFE0C0'); } }
      // the traps' chains of light to what they hold
      for (const Tr of S.traps) { const v = Tr.held; if (!v || !G || Tr.gone) continue; const tips = G.trapTips(Tr.close), X0 = X.sx(Tr.x), Y0 = X.sy(Tr.y), p1 = chestOf(v);
        for (const tp of tips) { const q = [X0 + tp[0] * T, Y0 + (tp[1] * 0.72 - tp[2] * 0.695) * T];
          if (Q) Q.ebeam(q[0], q[1], p1[0], p1[1], T * 0.14, COL.trap, 0.8, 0.8 * Tr.close, 2.1 + Tr.i, 3); else { c.save(); c.strokeStyle = hexA(COL.trap, 0.8 * Tr.close); c.lineWidth = Math.max(1, T * 0.08); c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(p1[0], p1[1]); c.stroke(); c.restore(); }
          if (Q && !lf) Q.glow(q[0], q[1], T * 0.45, COL.trap, 0.5 * Tr.close); } }
      // effects
      for (const f of S.fx) { const u = cl(f.t / f.life);
        if (f.kind === 'snap') { // at each end: a flash, a ring, and the broken chain whipping back into it, its links scattering
          for (const [p, q] of [[f.a, f.b], [f.b, f.a]]) { const s0 = chestOf(p), s1 = chestOf(q), dx = s1[0] - s0[0], dy = s1[1] - s0[1], dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, L = T * 2.6 * (1 - eout(u)), wob = Math.sin(u * 30) * T * 0.5 * (1 - u);
            const e1 = [s0[0] + ux * L - uy * wob, s0[1] + uy * L + ux * wob + T * 0.8 * u];
            if (Q) { Q.glow(s0[0], s0[1], T * (1.2 + u), COL.snap, 0.55 * (1 - u)); Q.ring(s0[0], s0[1], T * (0.3 + 1.6 * eout(u)), '#FFD0B0', 0.8 * (1 - u), T * 0.18); Q.ebeam(s0[0], s0[1], e1[0], e1[1], T * 0.16, COL.snap, 1, 0.9 * (1 - u), 4.1, 3); if (!lf) Q.star(e1[0], e1[1], T * 0.5, 0.9 * (1 - u), '#FFE0C0'); }
            c.save(); c.strokeStyle = hexA('#FFE0D0', 0.9 * (1 - u)); c.lineWidth = Math.max(1, T * 0.05); for (let i = 0; i < 5; i++) { const w = (i + 0.5) / 5, x = lerp(s0[0], e1[0], w) + (cm ? 0 : Math.sin(i * 2.3 + u * 9) * T * 0.4 * u), y = lerp(s0[1], e1[1], w) + T * 1.2 * u * u * w; c.beginPath(); c.ellipse(x, y, T * 0.14, T * (i % 2 ? 0.035 : 0.07), Math.atan2(uy, ux) + u * 3 * (i - 2), 0, TAU); c.stroke(); } c.restore(); } }
        else if (f.kind === 'shards' && Q) { const x = X.sx(f.x), y = X.sy(f.y) - T; Q.glow(x, y, T * 2.2 * (0.6 + u), f.col, 0.5 * (1 - u)); if (!lf) for (let i = 0; i < 10; i++) { const an = i / 10 * TAU, rr = T * 2.5 * eout(u); Q.star(x + Math.cos(an) * rr, y + Math.sin(an) * rr * 0.7, T * 0.3, 0.8 * (1 - u), '#E8FFFF'); } }
        else if (f.kind === 'quake' && Q) { Q.ring(X.sx(f.x), X.sy(f.y), T * f.r * (0.5 + 0.7 * eout(u)), '#FFE0B0', 0.7 * (1 - u), T * 0.35, 0.72); }
        else if (f.kind === 'burst' && Q) { const x = X.sx(f.x), y = X.sy(f.y); Q.glow(x, y, T * f.r * 1.3, '#B07CF0', 0.7 * (1 - u), 0.72); Q.ring(x, y, T * f.r * (0.4 + 0.9 * u), '#E8D0FF', 0.7 * (1 - u), T * 0.2, 0.72); if (!lf) Q.evortex(x, y - T * 0.3, T * f.r, '#7AF0FF', 0.6, 0.5 * (1 - u), 2.2, 2, 0.72); }
        else if (f.kind === 'beam' && Q) { const x0 = X.sx(f.x), y0 = X.sy(f.y) - T * 1.4, x1 = X.sx(f.x + Math.cos(f.a) * f.len), y1 = X.sy(f.y + Math.sin(f.a) * f.len); Q.ebeam(x0, y0, x1, y1, T * f.w * 0.55 * (1 - u * 0.6), '#9AF4FF', 1.2, 0.95 * (1 - u), 3.3, 4); Q.rbeam(x0, y0, x1, y1, T * f.w * 0.2, '#FFFFFF', 0.9 * (1 - u), 1, 1); }
        else if (f.kind === 'slash' && Q) { const x = X.sx(f.x), y = X.sy(f.y) - T * 0.4, n = 7; let q0 = null; for (let i = 0; i <= n; i++) { const an = f.a + f.side * (-f.spread + 2 * f.spread * i / n) * (0.4 + 0.6 * eout(u * 2)), q = [x + Math.cos(an) * f.len * T * 0.9, y + Math.sin(an) * f.len * T * 0.9 * 0.72]; if (q0) Q.rbeam(q0[0], q0[1], q[0], q[1], T * 0.22, '#C8FFFF', 0.9 * (1 - u), i / n, (i + 1) / n); q0 = q; } } }
      // the Cantor's charge; a rebuilding voice gathering
      for (const v of S.voices) { const A = v.act, x = X.sx(v.m.x); if (A && !A.dead && v.kind === 'cant' && A.t < A.tell && Q) { const p = chestOf(v), u = A.t / A.tell; Q.glow(p[0], p[1], T * (0.8 + 0.8 * u), '#7AF0FF', 0.25 + 0.4 * u); if (!lf) Q.evortex(p[0], p[1], T * (1 + u), '#B07CF0', 0.6, 0.3 * u, 1.3, 2.5); }
        if (v.st === 'broken' && Q) { const p = chestOf(v), k = 1 - v.rebT / TUNE.rebuild; Q.glow(p[0], p[1], T * (1.6 - k), COL.rebuild, 0.15 + 0.35 * k); if (!lf) for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + t * 2, rr = T * 2.2 * (1 - k); Q.star(p[0] + Math.cos(an) * rr, p[1] + Math.sin(an) * rr * 0.7, T * 0.25, 0.7 * k, '#E8FFFF'); } } }
    } finally { if (Q) F.flush(c); }
    // without the painter: the links as plain chains of light
    if (!Q) for (const key in S.links) { const L = S.links[key]; if (!L.on) continue; const p0 = chestOf(L.a), p1 = chestOf(L.b); c.save(); c.strokeStyle = hexA(L.k > 0.85 ? COL.strain : COL.link, 0.7); c.lineWidth = Math.max(2, T * 0.12); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke(); c.restore(); }
    // the bars and states over each voice
    const fam = typeof arcFont !== 'undefined' ? arcFont : 'sans-serif';
    for (const v of S.voices) { if (v.st === 'dead' && v.deadT > 1.6) continue; const m = v.m, an = G ? G.anchors(v.kind, poseOf(v)) : { top: 2.2 }, x = X.sx(m.x), y = X.sy(m.y) - an.top * 0.695 * T - T * 0.35, bw = Math.max(54, T * 2.2), bh = Math.max(4, T * 0.13), f = v.st === 'fight' ? cl(ownHp(v) / v.max) : v.st === 'broken' ? 1 - v.rebT / TUNE.rebuild : 0;
      c.save(); c.globalAlpha = v.st === 'dead' ? 1 - sstep(0.6, 1.6, v.deadT) : 1;
      c.font = `900 ${Math.max(9, Math.round(T * 0.3))}px ${fam}`; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineJoin = 'round';
      const tag = v.st === 'dead' ? 'DESTROYED' : v.st === 'broken' ? `REBUILDING ${Math.max(0, v.rebT).toFixed(1)}s` : v.trap ? 'TRAPPED' : v.linked ? 'LINKED' : 'ISOLATED';
      const tcol = v.st === 'dead' ? COL.gold : v.st === 'broken' ? COL.rebuild : v.trap ? COL.trap : v.linked ? COL.link : COL.iso;
      c.strokeText(v.name, x, y - bh - 2); c.fillStyle = '#FFFFFF'; c.fillText(v.name, x, y - bh - 2);
      c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x - bw / 2 - 1, y - bh - 1, bw + 2, bh + 2); c.fillStyle = v.st === 'broken' ? COL.rebuild : v.linked ? COL.bar : COL.iso; c.fillRect(x - bw / 2, y - bh, bw * f, bh); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x - bw / 2, y - bh, bw * f, bh * 0.4);
      c.font = `800 ${Math.max(8, Math.round(T * 0.24))}px ${fam}`; c.textBaseline = 'top'; c.strokeText(tag, x, y + 2); c.fillStyle = tcol; c.fillText(tag, x, y + 2);
      if (v.st === 'fight' && !v.linked && !cm) { c.strokeStyle = hexA(COL.iso, 0.6 + 0.4 * Math.sin(t * 8)); c.lineWidth = 2; c.beginPath(); c.arc(X.sx(m.x), X.sy(m.y), m.r * T * 1.3, 0, TAU); c.stroke(); }
      c.restore(); }
    // a "Trap" prompt over a trap a voice stands in
    for (const Tr of S.traps) { if (Tr.gone || !Tr.ready || Tr.held || Math.hypot(S.me.x - Tr.x, S.me.y - Tr.y) < 4) continue; const x = X.sx(Tr.x), y = X.sy(Tr.y) - T * 2.6, p = cm ? 1 : 0.85 + 0.15 * Math.sin(t * 7); c.save(); c.font = `900 ${Math.max(11, Math.round(T * 0.4 * p))}px ${fam}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText('TRAP', x, y); c.fillStyle = COL.trap; c.fillText('TRAP', x, y);
      c.font = `700 ${Math.max(8, Math.round(T * 0.22))}px ${fam}`; c.lineWidth = 3; c.strokeText('stand at its circle', x, y + T * 0.36); c.fillStyle = '#FFFFFF'; c.fillText('stand at its circle', x, y + T * 0.36); c.restore(); }
  }
  function mixCol(a, b, u) { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), ch = s => Math.round(lerp(p >> s & 255, q >> s & 255, cl(u))); return '#' + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1); }

  /* ================= the rest of the contract ================= */
  function status() { if (!S) return ''; const left = S.voices.filter(v => v.st !== 'dead').length; if (!left) return 'The Voices are silent';
    const held = S.voices.filter(v => v.trap && v.st !== 'dead').length, free = S.voices.filter(v => !v.trap && v.st !== 'dead');
    if (left === 3 && held < 2) return `Voices 3 left · trap two (${held}/2 held)`;
    if (free.length && free.some(v => v.linked)) return `Voices ${left} left · lead the free one out of the link`;
    if (free.length) return `Voices ${left} left · it is isolated: kill it`;
    return `Voices ${left} left · release one and draw it away`; }
  /* a point to go to (a trap a voice stands in, else none) */
  function hint() { if (!S || S.allDead) return null; const T = S.traps.find(T => T.ready && !T.held); return T ? { x: T.x, y: T.y } : null; }
  function cleanup() { if (!S) return; const X = S.X;
    for (const v of S.voices) { try { abortAct(v); } catch (e) {} }
    try { const R = X && X.rift, list = R && R.objs; if (list) for (const o of S.objs) { const i = list.indexOf(o); if (i >= 0) list.splice(i, 1); } for (const o of S.objs) { o.draw = null; o.use = null; o.label = ''; } S.objs.length = 0; } catch (e) {}
    try { if (S.api && S.api.destroy === S.dw) S.api.destroy = S.d0; } catch (e) {} }
  /* everything taken away (a retry, the stage's end): the three out of the monster list, the traps and their objects gone */
  function stop() { if (!S) return; const s = S; try { cleanup(); } catch (e) {}
    try { const mons = s.X && s.X.mons; for (const v of s.voices) { const m = v.m; m.guardFn = null; m.dead = true; m.hp = 0; if (mons) { const i = mons.indexOf(m); if (i >= 0) mons.splice(i, 1); } } } catch (e) {}
    S = null; }
  const active = () => !!(S && !S.over);
  function preload(P) { const G = GL(); return G ? G.preload(P) : []; }
  function release() { const G = GL(); if (G) G.release(); }
  const test = {
    fxLog: () => FXLOG.slice(),   // (R13 CT3) each blow's impact and whether it sits on its warned shape
    get S() { return S; }, TUNE,
    // a voice (by kind) moved to (x, y)
    put(kind, x, y) { const v = S && S.voices.find(q => q.kind === kind); if (v) { v.m.x = x; v.m.y = y; } },
    // a trap closed on a voice now (as the pet's channel does), or released
    trap(i, kind) { if (!S) return false; const T = S.traps[i], v = S.voices.find(q => q.kind === kind); if (!T || !v) return false; if (T.held) useTrap(T); v.m.x = T.x; v.m.y = T.y; T.cool = 0; useTrap(T); return T.held === v; },
    release(i) { if (!S) return false; const T = S.traps[i]; if (!T || !T.held) return false; useTrap(T); return !T.held; },
    // a voice's own health brought to nothing (through the game's own blows: hitMon)
    kill(kind) { if (!S) return null; const v = S.voices.find(q => q.kind === kind); if (!v || v.st !== 'fight') return null; const X = S.X; for (let i = 0; i < 6 && v.st === 'fight' && !v.m.dead && v.m.hp - v.res > 0; i++) { try { X.hitMon(v.m, (v.m.hp - v.res) + v.max * 0.2, { flat: true, noText: true }); } catch (e) { v.m.hp = v.res; } } return v.st; },
    noAI(on) { if (S) for (const v of S.voices) v.cd = on ? 1e9 : 1; },
    freeze(on) { if (S) S.frozen = !!on; },
    still(kinds) { if (S) for (const v of S.voices) v.still = (kinds || []).includes(v.kind); },
    act(kind, a) { const v = S && S.voices.find(q => q.kind === kind); if (!v || v.st !== 'fight') return null; abortAct(v); v.cd = 0; return startAct(v, a) ? a : null; },
    pose: kind => { const v = S && S.voices.find(q => q.kind === kind); return v ? poseOf(v) : null; },
    info: () => (S ? { link: S.link, over: S.over, allDead: S.allDead, stat: S.stat, voices: S.voices.map(v => ({ kind: v.kind, st: v.st, linked: v.linked, iso: v.iso, trap: v.trap ? v.trap.i : -1, own: Math.round(ownHp(v)), max: Math.round(v.max), x: +v.m.x.toFixed(2), y: +v.m.y.toFixed(2), dead: !!v.m.dead, res: Math.round(v.res) })),
      traps: S.traps.map(T => ({ held: T.held ? T.held.kind : null, close: +T.close.toFixed(2), ready: T.ready, gone: !!T.gone, lx: +T.lx.toFixed(2), ly: +T.ly.toFixed(2) })), links: Object.keys(S.links).filter(k => S.links[k].on) } : null),
  };
  const api = { begin, update, drawGround, drawOver, active, stop, preload, release, status, hint, TUNE, test, get S() { return S; } };
  if (typeof window !== 'undefined') window.R13_VOICES = api;
  return api;
})();
