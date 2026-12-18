/* ---------- (R13 RM) Rift 13: the guardians' rooms and the teleporter (the user's brief docs/RIFT13-BRIEF-2.md, sections 1 and 2) ----------
   Each door's guardian now waits in a room of its own: only the arena is playable; the dungeon's own backdrop, sky, light, weather and
   distant scenery frame it (the same biome and the same scene painters, R13_FEAR_SCENE / R13_LOVE_SCENE / R13_SAD_SCENE, laid round the
   arena's rim; the folded city behind every gap). The exploration maps keep no guardian at all.
     Stages appended to R13.Rf.stages (indices fixed for saves): 5 Fear's room (Azathoth on a wind-scoured basalt arena on Whiskling Cliff),
       6 Love's room (Xoth on the Heart Orchid in the lagoon: both opposing beds of petals and the mid-fight crossing are Xoth's own),
       7 Sadness's room (Yog-Sothoth over a broad square stone platform at Mirror Lake under a thin film of water, its four tether posts).
     The flow (R13.nextAfter, Rf.flow for 21b's riftFinish): the hall -> a door's dungeon -> (the teleporter) -> its room -> (victory) ->
       the hall beside the die with the next door open in the rolled order; after the third, the hall's launch ring and Cthulhu (unchanged).
   THE TELEPORTER (porter, called by makeFear / makeLove / makeSad):
     it counts only the stage's own two hundred (the monsters the stage made: props, summons and copies are not among them); at 199 nothing
     opens. At the last kill (several in one frame: still one) the 200/200 and a pending transfer are saved (st.rift.r13.pend; the rift's
     checkpoint set to the room) at once; then it waits for the active pet to stand safely (not in a well's flight, not in the air, the
     camera's roll settled to the surface under it) and opens ONE ring directly under it, laid on that floor, wall or ceiling; a brief
     arrival effect in the stage's aurora colour (Fear orange, Love green, Sadness aqua); the drops left on the ground are collected by
     the engine's own loot (finishWin's collectAll) and the party is carried into the room (21b: no panel, no energy, straight into play).
     A transfer already pending when the dungeon is entered (a reload, a retry after the party fell during it, a save from before the
     rooms) goes straight on with no second ring.
   THE ROOM: the party restored at the arena's checkpoint (its map's start) with a short arrival in the aurora colour; the guardian's
     introduction and fight begin once the floor, the camera and the controls are ready (the boss modules' own begin, their health,
     phases, attacks, summons, timings and rewards untouched; only the arena's centre and size are theirs to take). A wipe restarts in
     the room (the rift's checkpoint stays on it). Victory saves the guardian's clear at once (R13.markDone), then the way home opens by
     itself: 21b grants the stage's rewards once a run (Rf.payOnce) and returns the party to the hall. A room entered with its guardian
     already cleared this run (a reload during the way home) goes straight home.
   Pictures: the arenas' own surfaces (the basalt, the film of water) are 2D paintings made once into a picture and laid with drawImage;
   their effects (rings, light, chains, spikes, the upward falls) a few cheap strokes and glows. lowFx and reduced motion calm them. */
const R13_ROOMS = (() => {
  if (typeof R13 === 'undefined' || !R13 || !R13.kit || !R13.Rf) return null;
  const TAU = Math.PI * 2, PI = Math.PI, { say, sfx, calm, ease, cl, lerp, hexA, ell, glowAt } = R13, { grid, put, fillRect, fillDisc, rows } = R13.kit;
  const angW = a => Math.atan2(Math.sin(a), Math.cos(a));
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const saveNow = () => { try { if (typeof saveLocalNow === 'function') saveLocalNow(); else if (typeof saveSoon === 'function') saveSoon(); } catch (e) {} };
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return cv; };
  /* the doors: their dungeon, their room, the aurora colour of their sky */
  const DOOR = {
    fear: { id: 'fear', stage: 1, room: 5, aur: '#FF8A3A', aurHi: '#FFD0A0', name: 'Azathoth', title: 'The Eternal Chaos', boss: () => (typeof R13_AZA !== 'undefined' ? R13_AZA : null) },
    love: { id: 'love', stage: 2, room: 6, aur: '#46F08A', aurHi: '#C8FFD8', name: 'Xoth', title: 'The Heart of the Drowned Star', boss: () => (typeof R13_XOTH !== 'undefined' ? R13_XOTH : null) },
    sad: { id: 'sad', stage: 3, room: 7, aur: '#4FF0E0', aurHi: '#C8FFF8', name: 'Yog-Sothoth', title: 'The All Knowing', boss: () => (typeof R13_YOG !== 'undefined' ? R13_YOG : null) },
  };
  const ROOM_DOOR = { 5: 'fear', 6: 'love', 7: 'sad' };
  /* the rift's checkpoint (a sealed rift keeps a replay checkpoint of its own: 21b) */
  function setCk(i) { try { const RS = typeof riftState === 'function' ? riftState() : null; if (!RS) return; if (RS.seals && RS.seals.rlyeh) (RS.replay || (RS.replay = {})).rlyeh = i; else (RS.prog || (RS.prog = {})).rlyeh = i; } catch (e) {} }

  /* ======================= the teleporter ======================= */
  /* porter(X, self, H, { door, surfAt, riding, legacy }) -> { pend, bind(made), killed(), update(dt) (true once the two hundred are
     down), drawGround(c), drawOver(c), goal(), S } */
  function porter(X, self, H, o) {
    const D = DOOR[o.door], me = X.me, g = X.g, R = R13.run(), surfAt = o.surfAt || (() => 0);
    const pend = !!(R.pend && R.pend.d === D.id && R.pend.run === R.run) || !!o.legacy;
    const P = { pend, made: [], goal: 200, phase: pend ? 'resume' : 'count', t: 0, ring: null, wait: 0, fin: false, flash: 0 };
    const killed = () => { if (P.phase !== 'count') return P.goal; let n = 0; for (const m of P.made) if (m.dead) n++; return n; };
    const tileOk = (x, y) => { try { const t = X.tileAt ? X.tileAt(Math.floor(x), Math.floor(y)) : 1; return t === T_FLOOR || t === T_BRIDGE || t === T_MUD || (typeof T_ICE !== 'undefined' && t === T_ICE); } catch (e) { return true; } };
    // standing safely: alive, on the ground (not flying a well, jumping or dodging), the camera's roll settled to the surface under it
    const safe = () => !me.dead && !(me.hp <= 0) && !me.ride && !(o.riding && o.riding()) && !((me.z || 0) > 0.03) && !me.jump && !me.leap && !me.dodge && !me.dash
      && Math.abs(angW((g.roll ? g.roll.a : 0) - surfAt(me.x, me.y))) < 0.06 && tileOk(me.x, me.y);
    function fire() { if (P.fin) return; P.fin = true; g.won = true; try { X.finishWin(); } catch (e) { try { X.winStage(); } catch (e2) {} } }
    const api = {
      S: P, get pend() { return P.pend; },
      bind(made) { P.made = made || []; P.goal = P.pend ? 200 : Math.max(1, P.made.length || 200); },
      killed,
      update(dt) { P.t += dt;
        if (P.phase === 'count') {
          if (P.made.length && killed() >= P.goal) {   // the last of the two hundred (however many fell this frame): saved at once
            P.phase = 'land'; P.wait = 0; R.pend = { d: D.id, run: R.run, n: P.goal }; setCk(D.room); saveNow();
            say(X, `${P.goal}/${P.goal}`, `The way to ${D.name} opens beneath you`, D.aurHi, 1.6); sfx(X, 'fanfare'); }
          return P.phase !== 'count'; }
        if (P.phase === 'resume') { // a transfer already pending: no second ring, straight on
          me.vx = me.vy = 0; me.inv = Math.max(me.inv || 0, 0.5); P.flash = cl(P.t / 0.7, 0, 1); if (P.t >= 0.75) fire(); return true; }
        if (P.phase === 'land') { P.wait += dt;
          if (safe()) { P.phase = 'ring'; P.ring = { x: me.x, y: me.y, a: surfAt(me.x, me.y), t: 0 }; g.won = true; me.vx = me.vy = 0;   // (input locked, nothing can hurt the pet)
            sfx(X, 'hum'); try { X.ring(me.x, me.y, 0.2, 1.8, 0.6, D.aur, 0.25); } catch (e) {} }
          return true; }
        if (P.phase === 'ring') { const Rg = P.ring; Rg.t += dt; me.x = Rg.x; me.y = Rg.y; me.vx = me.vy = 0; me.inv = Math.max(me.inv || 0, 0.5);
          const dur = calm() ? 1.3 : 2.0;
          if (!calm() && Rg.t < dur - 0.3 && Math.random() < dt * (lowFx() ? 10 : 26)) { const a = Math.random() * TAU, r = 0.3 + Math.random() * 0.9; try { X.part({ kind: 'spark', x: Rg.x + Math.cos(a) * r, y: Rg.y + Math.sin(a) * r * 0.6, vx: (Math.random() - 0.5) * 0.6, vy: -2.4 - Math.random() * 2.2, life: 0.8, max: 0.8, size: 2.4, color: Math.random() < 0.5 ? D.aur : D.aurHi }); } catch (e) {} }
          if (Rg.t > dur - 0.5 && !Rg.lift) { Rg.lift = true; sfx(X, 'whoosh'); }
          P.flash = cl((Rg.t - (dur - 0.55)) / 0.5, 0, 1);
          if (Rg.t >= dur) fire();
          return true; }
        return true; },
      // the ring under the pet, laid on its own surface (a floor, a wall, a ceiling: turned back by the surface's angle)
      drawGround(c) { const Rg = P.ring; if (!Rg) return; const T = X.Tz(), Xs = X.sx(Rg.x), Ys = X.sy(Rg.y), u = ease(Rg.t / 0.45), t = Rg.t, sp = calm() ? 0 : t;
        c.save(); c.translate(Xs, Ys); if (Math.abs(Rg.a) > 1e-3) c.rotate(-Rg.a);
        glowAt(c, 0, 0, T * 2.4 * u, D.aur, 0.4);
        c.lineWidth = Math.max(2, T * 0.12); c.strokeStyle = hexA(D.aur, 0.95); ell(c, 0, 0, T * 1.15 * u, T * 0.52 * u); c.stroke();
        c.lineWidth = Math.max(1, T * 0.05); c.strokeStyle = hexA(D.aurHi, 0.9); ell(c, 0, 0, T * 0.82 * u, T * 0.37 * u); c.stroke();
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + sp * 1.2, x = Math.cos(a) * T * 1.0 * u, y = Math.sin(a) * T * 0.45 * u; c.fillStyle = hexA(D.aurHi, 0.85); c.beginPath(); c.arc(x, y, Math.max(1, T * 0.05), 0, TAU); c.fill(); }
        // the column of light rising from it (the surface's up)
        const h = T * (2.6 + 1.4 * P.flash) * u, gr = c.createLinearGradient(0, 0, 0, -h); gr.addColorStop(0, hexA(D.aurHi, 0.55)); gr.addColorStop(0.5, hexA(D.aur, 0.25)); gr.addColorStop(1, hexA(D.aur, 0));
        c.globalCompositeOperation = 'lighter'; c.fillStyle = gr; c.beginPath(); c.moveTo(-T * 0.95 * u, 0); c.lineTo(-T * 0.5 * u, -h); c.lineTo(T * 0.5 * u, -h); c.lineTo(T * 0.95 * u, 0); c.closePath(); c.fill();
        c.restore(); },
      drawOver(c) { if (!(P.flash > 0.01)) return; c.save(); c.fillStyle = hexA(D.aurHi, 0.85 * P.flash); c.fillRect(0, 0, X.W(), X.H()); c.restore(); },
      goal() { if (P.phase === 'count') return `Monsters ${killed()}/${P.goal}`; if (P.phase === 'land') return `Monsters ${P.goal}/${P.goal} · land to open the way`; return `To ${D.name}`; },
    };
    if (pend) setTimeout(() => say(X, `${D.name} waits`, 'The way you opened carries you on', D.aurHi, 2.0), 50);
    return api;
  }

  /* ======================= the rooms ======================= */
  /* a room's shared rules: the checkpoint, the arrival, the guardian's start when the floor, the camera and the controls are ready,
     the clear saved at its fall, the way home */
  function room(X, self, H, door, o) {
    const D = DOOR[door], me = X.me, g = X.g, R = R13.run(), B = D.boss();
    const S = { t: 0, arrive: 0, begun: false, won: false, wonT: 0, fin: false, quiet: R13.isDone(door), flash: 1, ring: { x: me.x, y: me.y } };
    me.vx = me.vy = 0; me.inv = Math.max(me.inv || 0, 1.5);
    function fire() { if (S.fin) return; S.fin = true; g.won = true; try { X.finishWin(); } catch (e) { try { X.winStage(); } catch (e2) {} } }
    // ready: the stage's own entrance over (the controls free: g.intro), the pet on the floor, the arcade playing
    const ready = () => S.t > (calm() ? 0.8 : 1.3) && !(g.intro > 0.6) && !me.dead && !((me.z || 0) > 0.02) && (typeof arc === 'undefined' || !arc || arc.state === 'play');
    return {
      S, D, B,
      update(dt) { S.t += dt; S.flash = Math.max(0, 1 - S.t / (calm() ? 0.4 : 0.8));
        if (S.quiet) { if (S.t > 0.9) { if (!S.said) { S.said = true; say(X, `${D.name} is already defeated`, 'The way home opens', '#8FE0A6', 1.8); } if (S.t > 1.6) fire(); } return; }
        if (!S.begun && ready()) { S.begun = true; let ok = false; try { ok = !!(B && o.begin(B)); } catch (e) { if (typeof console !== 'undefined') console.warn('R13 room: begin', e); ok = false; }
          if (!ok) { S.won = true; S.wonT = S.t; } }
        if (S.begun && !S.won && self.done && !(B && B.active())) { S.won = true; S.wonT = S.t; }
        if (S.won && !S.saved) { S.saved = true; R13.markDone(door); saveNow(); }   // the clear saved at once (the rewards: 21b, once a run)
        if (S.won && !S.home && S.t - S.wonT > 1.0) { S.home = { t: 0, x: me.x, y: me.y }; g.won = true; say(X, 'The way home opens', 'Back to the Hall of Three Doors', '#8FE0A6', 2.4); sfx(X, 'hum'); }
        if (S.home) { const Hm = S.home; Hm.t += dt; me.x = Hm.x; me.y = Hm.y; me.vx = me.vy = 0; S.flash = cl((Hm.t - (calm() ? 0.9 : 1.6)) / 0.45, 0, 1); if (Hm.t >= (calm() ? 1.35 : 2.05)) fire(); } },
      // the arrival's ring (fading), and the way home's (opening)
      drawRing(c) { const T = X.Tz(); const one = (x, y, k, a) => { if (!(a > 0.01)) return; const Xs = X.sx(x), Ys = X.sy(y); c.save(); glowAt(c, Xs, Ys, T * 2.2 * k, D.aur, 0.45 * a); c.lineWidth = Math.max(2, T * 0.11); c.strokeStyle = hexA(D.aur, 0.95 * a); ell(c, Xs, Ys, T * 1.1 * k, T * 0.5 * k); c.stroke(); c.lineWidth = Math.max(1, T * 0.05); c.strokeStyle = hexA(D.aurHi, 0.9 * a); ell(c, Xs, Ys, T * 0.78 * k, T * 0.35 * k); c.stroke(); c.restore(); };
        const ar = cl(1 - (S.t - 0.6) / 0.8, 0, 1); one(S.ring.x, S.ring.y, 1, ar);
        if (S.home) one(S.home.x, S.home.y, ease(S.home.t / 0.45), 1); },
      drawFlash(c) { if (!(S.flash > 0.01)) return; c.save(); c.fillStyle = hexA(D.aurHi, 0.8 * S.flash); c.fillRect(0, 0, X.W(), X.H()); c.restore(); },
      goal() { if (S.quiet || S.won) return 'Back to the Hall of Three Doors'; return S.begun ? `${D.name}, ${D.title}` : `${D.name} stirs`; },
    };
  }
  // the camera's roll eased to the surface under the pet (as the dungeons do; Xoth holds its own while the upper flower is the floor)
  function rollTo(g, tgt, dt) { let d = tgt - g.roll.a; d = Math.atan2(Math.sin(d), Math.cos(d)); g.roll.a += d * Math.min(1, dt * (calm() ? 12 : 5)); if (Math.abs(d) < 1e-3) g.roll.a = tgt; if (Math.abs(g.roll.a) < 1e-4) g.roll.a = 0; }

  /* ---- Fear: a broad wind-scoured basalt arena on Whiskling Cliff ---- */
  const FEAR_R = 7.6;
  const FEAR_ROOM = (() => { const W = 48, H = 44, G = grid(W, H, '~'), cx = 24, cy = 24;
    fillDisc(G, cx, cy, FEAR_R, '.'); put(G, cx, cy + 5, 'S'); put(G, cx, cy, 'C');
    return { layout: rows(G), legend: { C: {} }, W, H }; })();
  // the arena's basalt (one picture, made once): hexagonal column tops scoured by the wind, salt streaks, red joints that breathe
  let BASALT = null;
  function basaltPic(M, C, r) { const PX = lowFx() ? 24 : 36, x0 = Math.floor(C.x - r - 1), y0 = Math.floor(C.y - r - 1), n = Math.ceil(r * 2 + 3), key = `${PX}|${x0}|${y0}|${n}`;
    if (BASALT && BASALT.key === key) return BASALT;
    const cv = mkc(n * PX, n * PX), q = cv.getContext('2d'), TF = typeof T_FLOOR !== 'undefined' ? T_FLOOR : 1, rnd = (() => { let s = 9173; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
    q.beginPath(); for (let ty = 0; ty < n; ty++) for (let tx = 0; tx < n; tx++) { const X = x0 + tx, Y = y0 + ty; if (X < 0 || Y < 0 || X >= M.MW || Y >= M.MH || M.G[Y * M.MW + X] !== TF) continue; q.rect(tx * PX, ty * PX, PX + 0.5, PX + 0.5); } q.clip();
    const cxp = (C.x - x0) * PX, cyp = (C.y - y0) * PX, gr = q.createRadialGradient(cxp, cyp, PX, cxp, cyp, r * PX * 1.08); gr.addColorStop(0, '#4A3D5A'); gr.addColorStop(0.7, '#3A3048'); gr.addColorStop(1, '#241C30'); q.fillStyle = gr; q.fillRect(0, 0, cv.width, cv.height);
    // the column tops: a hex grid, each top its own shade, its rim dark, a pale chamfer on its windward edge
    const hr = PX * 0.62, hw = Math.sqrt(3) * hr;
    for (let j = -1; j * hr * 1.5 < cv.height + hr; j++) for (let i = -1; i * hw < cv.width + hw; i++) { const x = i * hw + (j % 2 ? hw / 2 : 0), y = j * hr * 1.5, sh = rnd();
      q.beginPath(); for (let k = 0; k < 6; k++) { const a = PI / 6 + k * PI / 3; q.lineTo(x + Math.cos(a) * hr * 0.94, y + Math.sin(a) * hr * 0.94); } q.closePath();
      q.fillStyle = `rgba(${sh < 0.5 ? '0,0,0' : '200,180,230'},${(Math.abs(sh - 0.5) * 0.22).toFixed(3)})`; q.fill();
      q.strokeStyle = 'rgba(14,8,22,.55)'; q.lineWidth = Math.max(1, PX * 0.05); q.stroke();
      q.strokeStyle = 'rgba(220,210,240,.12)'; q.lineWidth = Math.max(1, PX * 0.035); q.beginPath(); q.moveTo(x - hw * 0.45, y - hr * 0.22); q.lineTo(x, y - hr * 0.48); q.stroke(); }
    // wind-scour: long pale streaks all one way, salt in the joints
    for (let i = 0; i < 70; i++) { const x = rnd() * cv.width, y = rnd() * cv.height, l = PX * (0.8 + rnd() * 2.2); q.strokeStyle = `rgba(232,224,240,${(0.05 + rnd() * 0.08).toFixed(3)})`; q.lineWidth = Math.max(1, PX * (0.02 + rnd() * 0.03)); q.beginPath(); q.moveTo(x, y); q.lineTo(x + l, y - l * 0.18); q.stroke(); }
    // red joints (the cliff's breath lights them: drawn again over this, glowing)
    const cracks = []; for (let i = 0; i < 9; i++) { const a = rnd() * TAU, r0 = r * (0.35 + rnd() * 0.5), pts = [[cxp + Math.cos(a) * r0 * PX, cyp + Math.sin(a) * r0 * PX]]; let aa = a + PI / 2 * (rnd() < 0.5 ? 1 : -1);
      for (let k = 0; k < 4; k++) { aa += (rnd() - 0.5) * 1.1; const p = pts[pts.length - 1]; pts.push([p[0] + Math.cos(aa) * PX * 0.7, p[1] + Math.sin(aa) * PX * 0.7]); } cracks.push(pts);
      q.strokeStyle = 'rgba(30,6,14,.8)'; q.lineWidth = Math.max(1.5, PX * 0.09); q.beginPath(); pts.forEach((p, k) => (k ? q.lineTo(p[0], p[1]) : q.moveTo(p[0], p[1]))); q.stroke();
      q.strokeStyle = 'rgba(255,77,106,.5)'; q.lineWidth = Math.max(1, PX * 0.035); q.stroke(); }
    // the rim: a chipped darker band, worn pale lip
    q.lineWidth = PX * 0.5; q.strokeStyle = 'rgba(10,6,16,.35)'; q.beginPath(); q.arc(cxp, cyp, (r + 0.25) * PX, 0, TAU); q.stroke();
    BASALT = { key, cv, x0, y0, PX, cracks: cracks.map(p => p.map(([a, b]) => [x0 + a / PX, y0 + b / PX])) };
    return BASALT; }
  function makeFearRoom(X, self, H) {
    const me = X.me, g = X.g, M = X.M, Cm = (M.marks.C || [])[0], C = { x: Cm ? Cm.x - 0.5 : me.x, y: Cm ? Cm.y - 0.5 : me.y - 5 }, surfAt = () => 0;
    const RM = room(X, self, H, 'fear', { begin: B => B.begin(X, H, self, { cx: C.x, cy: C.y, r: FEAR_R, room: true }) });
    const S = { t: 0, breath: 0.5, lift: 0 };
    const SC = typeof R13_FEAR_SCENE !== 'undefined' && R13_FEAR_SCENE ? R13_FEAR_SCENE.attach(X, { surfAt, bell: null, roof: null, pads: [], guard: null, breath: () => S.breath, woke: () => S.lift > 0.3 }) : null;
    // the chains: iron rings on the rim, chains sagging out over the void; the ivory spikes along the north rim (they lift as Azathoth rises)
    const CH = [-2.5, -1.75, 2.35, 0.75, -0.65].map((a, i) => ({ a: a + PI / 2, len: 6 + i * 1.3, sag: 1.2 + (i % 2) * 0.8 }));
    const SP = []; for (let i = 0; i < 15; i++) { const a = -PI + 0.18 + i / 14 * (PI - 0.36); SP.push({ a, h: 0.7 + ((i * 37) % 10) / 10 * 0.9, w: 0.2 + ((i * 53) % 10) / 10 * 0.08 }); }
    const lift = () => { const A = RM.B && RM.B.S; return A && A.pose ? Math.max(cl(A.pose.rise, 0, 1), A.mode === 'fight' ? 1 : 0) : RM.S.won ? 1 : 0; };
    if (H && H.obj) H.obj({ x: C.x, y: C.y - FEAR_R + 0.4, dy: 3.6, r: 0, kind: 'r13spikes', label: '', draw: c => { try { drawSpikes(c); } catch (e) {} } });
    function drawSpikes(c) { const T = X.Tz(), k = S.lift; if (!(k > 0.02)) return;
      for (const p of SP) { const x = C.x + Math.cos(p.a) * (FEAR_R - 0.35), y = C.y + Math.sin(p.a) * (FEAR_R - 0.35), Xs = X.sx(x), Ys = X.sy(y), h = T * p.h * k, w = T * p.w;
        c.save(); c.fillStyle = 'rgba(8,4,12,.35)'; ell(c, Xs, Ys + T * 0.05, w * 1.4, w * 0.5); c.fill();
        const gr = c.createLinearGradient(Xs, Ys, Xs, Ys - h); gr.addColorStop(0, '#BFB09A'); gr.addColorStop(0.6, '#F4EADA'); gr.addColorStop(1, '#FFFFFF'); c.fillStyle = gr;
        c.beginPath(); c.moveTo(Xs - w, Ys); c.quadraticCurveTo(Xs - w * 0.5, Ys - h * 0.55, Xs + w * 0.15, Ys - h); c.quadraticCurveTo(Xs + w * 0.3, Ys - h * 0.45, Xs + w, Ys); c.closePath(); c.fill(); c.strokeStyle = 'rgba(60,30,30,.6)'; c.lineWidth = Math.max(1, T * 0.03); c.stroke(); c.restore(); } }
    function drawChains(c) { const T = X.Tz(), t = calm() ? 0 : S.t;
      for (const ch of CH) { const x0 = C.x + Math.cos(ch.a) * (FEAR_R - 0.2), y0 = C.y + Math.sin(ch.a) * (FEAR_R - 0.2), dx = Math.cos(ch.a), dy = Math.sin(ch.a), sw = Math.sin(t * 0.7 + ch.a * 3) * 0.25;
        const P = u => { const x = x0 + dx * ch.len * u + (-dy) * sw * u, y = y0 + dy * ch.len * u + dx * sw * u + Math.sin(u * PI) * ch.sag; return [X.sx(x), X.sy(y)]; };
        const n = Math.round(ch.len * 2.4); c.save(); c.lineCap = 'round';
        for (let i = 0; i < n; i++) { const [ax, ay] = P(i / n), [bx, by] = P((i + 1) / n), mx = (ax + bx) / 2, my = (ay + by) / 2, a = Math.atan2(by - ay, bx - ax), L = Math.hypot(bx - ax, by - ay);
          c.strokeStyle = i % 2 ? '#2A2430' : '#4A4250'; c.lineWidth = Math.max(1.2, T * 0.07); c.beginPath(); if (i % 2) { c.moveTo(ax, ay); c.lineTo(bx, by); } else ell(c, mx, my, L * 0.62, Math.max(1, T * 0.1), a); c.stroke();
          if (i % 2 === 0) { c.strokeStyle = 'rgba(200,180,220,.25)'; c.lineWidth = 1; c.stroke(); } }
        const [rx, ry] = P(0); c.strokeStyle = '#6A5A50'; c.lineWidth = Math.max(1.5, T * 0.08); ell(c, rx, ry, T * 0.22, T * 0.12); c.stroke(); c.fillStyle = '#2A2228'; ell(c, rx, ry + T * 0.12, T * 0.18, T * 0.1); c.fill(); c.restore(); } }
    return {
      surfAt, petSurf: () => g.roll.a,
      update(dt) { S.t += dt; S.breath = 0.5 + 0.5 * Math.sin(S.t * TAU / 7); S.lift += (lift() - S.lift) * Math.min(1, dt * 2.5); rollTo(g, 0, dt); RM.update(dt); },
      drawGround(c) { const T = X.Tz(), P = basaltPic(M, C, FEAR_R);
        if (P) { c.save(); c.imageSmoothingEnabled = true; c.drawImage(P.cv, X.sx(P.x0), X.sy(P.y0), P.cv.width / P.PX * T, P.cv.height / P.PX * T); c.restore();
          if (!lowFx()) { const a = 0.18 + 0.5 * S.breath; c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = hexA('#FF4D6A', 0.35 * a); c.lineWidth = Math.max(1.5, T * 0.1); for (const pts of P.cracks) { c.beginPath(); pts.forEach((p, k) => (k ? c.lineTo(X.sx(p[0]), X.sy(p[1])) : c.moveTo(X.sx(p[0]), X.sy(p[1])))); c.stroke(); } c.restore(); } }
        if (SC) SC.drawGround(c);
        drawChains(c);
        // the wind across the arena: thin streaks running out toward the void (toward the sea where the lanterns pull)
        if (!calm()) { c.save(); c.strokeStyle = 'rgba(230,220,250,.16)'; c.lineWidth = Math.max(1, T * 0.03); for (let i = 0; i < 9; i++) { const u = ((S.t * 0.35 + i * 0.137) % 1), y = C.y - FEAR_R + (i * 1.71) % (FEAR_R * 2), x = C.x - FEAR_R - 2 + u * (FEAR_R * 2 + 4); c.globalAlpha = Math.sin(u * PI); c.beginPath(); c.moveTo(X.sx(x), X.sy(y)); c.lineTo(X.sx(x + 1.6), X.sy(y - 0.25)); c.stroke(); } c.restore(); }
        RM.drawRing(c); },
      drawOver(c) { RM.drawFlash(c); },
      goal() { return RM.goal(); }, hint() { return null; },
    };
  }

  /* ---- Love: the Heart Orchid in the middle of the lagoon (its own maker: arena-only, no props of the exploration map) ---- */
  // (the lagoon's centre where the Love map has it, so the scene's painted regions line up; the map itself smaller than the Love map's
  // 76 x 60, so nothing keyed to the exploration map (its breakable props) ever takes it for that map)
  const LOVE_ROOM = (() => { const W = 64, H = 56, G = grid(W, H, '~'), lx = 41, ly = 38;
    fillDisc(G, lx, ly, 7.5, '.'); put(G, lx, ly + 6, 'S'); put(G, lx, ly, 'O');
    return { layout: rows(G), legend: { O: {} }, W, H, lagoon: { x: lx, y: ly }, orchidR: 7.5 }; })();
  function makeLoveRoom(X, self, H) {
    const me = X.me, g = X.g, M = X.M, O = (M.marks.O || [])[0] || { x: me.x, y: me.y - 6 }, F = LOVE_ROOM;
    const surfAt = () => 0;
    const RM = room(X, self, H, 'love', { begin: B => B.begin(X, H, self, { cx: O.x, cy: O.y, r: F.orchidR, ck: B.checkpoint(R13.run()), room: true }) });
    // the folded forest's surfaces: the inverted canopy hangs over the lagoon's far side (beyond the arena), the floor's forest stands
    // below; the upward waterfall rises out of the lagoon behind the orchid
    const cityAt = (x, y) => (y < O.y - 11 ? PI : 0);
    const fall = [{ x: O.x - 6.5, y: O.y - 6.5 }, { x: O.x - 2.5, y: O.y - 22 }];
    const SC = typeof R13_LOVE_SCENE !== 'undefined' && R13_LOVE_SCENE ? R13_LOVE_SCENE.attach(X, { F, surfAt: cityAt, orchid: O, amber: null, pads: [], start: null, wells: [fall] }) : null;
    const S = { t: 0 };
    return {
      surfAt, petSurf: () => g.roll.a,
      update(dt) { S.t += dt; const mod = self.mod, sf = mod && typeof mod.surfAt === 'function' ? mod.surfAt(me.x, me.y) || 0 : 0; rollTo(g, sf, dt); RM.update(dt); },   // (the surface as Xoth turns it: the upper flower a ceiling while it is the floor)
      drawGround(c) { if (SC) SC.drawGround(c);
        if (!(RM.B && RM.B.active()) && SC) SC.drawOrchid(c, S.t, true);
        // a second upward fall on the right, fainter (2D: streaks rising, mist at the foot)
        if (!calm()) { const T = X.Tz(), a = { x: O.x + 7.5, y: O.y - 5.5 }, b = { x: O.x + 4.5, y: O.y - 20 }, ax = X.sx(a.x), ay = X.sy(a.y), bx = X.sx(b.x), by = X.sy(b.y);
          c.save(); c.globalCompositeOperation = 'lighter'; const gr = c.createLinearGradient(ax, ay, bx, by); gr.addColorStop(0, 'rgba(200,255,250,.32)'); gr.addColorStop(1, 'rgba(200,255,250,0)'); c.strokeStyle = gr; c.lineWidth = T * 1.1; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
          c.lineWidth = Math.max(1, T * 0.05); for (let i = 0; i < 8; i++) { const u = ((S.t * 0.55 + i / 8) % 1), x = lerp(ax, bx, u) + (i - 4) * T * 0.09, y = lerp(ay, by, u); c.strokeStyle = `rgba(235,255,255,${(0.5 * (1 - u)).toFixed(3)})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (bx - ax) * 0.06, y + (by - ay) * 0.06); c.stroke(); }
          glowAt(c, ax, ay, T * 1.6, '#E8FFFF', 0.3); c.restore(); }
        RM.drawRing(c); },
      drawOver(c) { RM.drawFlash(c); },
      goal() { return RM.goal(); }, hint() { return null; },
    };
  }

  /* ---- Sadness: a broad square stone platform at Mirror Lake under a thin film of water (the Sadness map's own coordinates) ---- */
  const SAD_ROOM = (() => { const W = 74, H = 62, G = grid(W, H, '~'), x0 = 5, y0 = 22, n = 15;
    fillRect(G, x0, y0, x0 + n - 1, y0 + n - 1, '.'); const cx = x0 + Math.floor(n / 2), cy = y0 + Math.floor(n / 2);
    put(G, cx, y0 + n - 3, 'S'); put(G, cx, cy, 'Y');
    return { layout: rows(G), legend: { Y: {} }, W, H, PLAT: { x0: x0 + 1, y0: y0 + 1, x1: x0 + 1 + n, y1: y0 + 1 + n }, tower: { x: x0 + 1 + n + 3, y: y0 - 5 } }; })();
  let FILM = null;
  function filmPic(A) { const PX = lowFx() ? 20 : 30, w = (A.x1 - A.x0), h = (A.y1 - A.y0), key = `${PX}|${w}|${h}`; if (FILM && FILM.key === key) return FILM;
    const cv = mkc(w * PX, h * PX), q = cv.getContext('2d'); let s = 4241; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    // the film: a cool sheet over the stone, deeper toward the far edge (the sky in it), a pale meniscus round the rim
    const gr = q.createLinearGradient(0, 0, 0, cv.height); gr.addColorStop(0, 'rgba(150,230,240,.22)'); gr.addColorStop(0.5, 'rgba(110,150,220,.12)'); gr.addColorStop(1, 'rgba(160,190,240,.16)'); q.fillStyle = gr; q.fillRect(0, 0, cv.width, cv.height);
    for (let i = 0; i < 26; i++) { const x = rnd() * cv.width, y = rnd() * cv.height, l = PX * (1 + rnd() * 3); q.strokeStyle = `rgba(210,240,255,${(0.05 + rnd() * 0.07).toFixed(3)})`; q.lineWidth = Math.max(1, PX * 0.04); q.beginPath(); q.moveTo(x, y); q.lineTo(x + l, y); q.stroke(); }
    q.strokeStyle = 'rgba(220,245,255,.45)'; q.lineWidth = Math.max(1, PX * 0.06); q.strokeRect(PX * 0.06, PX * 0.06, cv.width - PX * 0.12, cv.height - PX * 0.12);
    FILM = { key, cv, PX }; return FILM; }
  function makeSadRoom(X, self, H) {
    const me = X.me, g = X.g, M = X.M, F = SAD_ROOM, A = F.PLAT, plat = (M.marks.Y || [])[0] || { x: (A.x0 + A.x1) / 2, y: (A.y0 + A.y1) / 2 }, surfAt = () => 0;
    const RM = room(X, self, H, 'sad', { begin: B => B.begin(X, H, self, Object.assign({ room: true }, A)) });
    const SC = typeof R13_SAD_SCENE !== 'undefined' && R13_SAD_SCENE ? R13_SAD_SCENE.attach(X, { surfAt, tower: { x: F.tower.x + 0.5, y: F.tower.y + 0.5 }, boat: null, plat, start: null, pads: [], obj: H.obj }) : null;
    const S = { t: 0, drops: [] };
    return {
      surfAt, petSurf: () => g.roll.a,
      update(dt) { S.t += dt; rollTo(g, 0, dt); RM.update(dt);
        // rain on the film: rings that open and fade (fewer when calm)
        const rate = calm() ? 2 : lowFx() ? 5 : 10; if (Math.random() < dt * rate) S.drops.push({ x: lerp(A.x0 + 0.3, A.x1 - 0.3, Math.random()), y: lerp(A.y0 + 0.3, A.y1 - 0.3, Math.random()), t: 0 });
        for (let i = S.drops.length - 1; i >= 0; i--) { S.drops[i].t += dt; if (S.drops[i].t > 0.9) S.drops.splice(i, 1); } },
      drawGround(c) { const T = X.Tz(); if (SC) SC.drawGround(c);
        const P = filmPic(A); c.save(); c.drawImage(P.cv, X.sx(A.x0), X.sy(A.y0), (A.x1 - A.x0) * T, (A.y1 - A.y0) * T);
        // the reflections in the film: the guardian's gold above the far edge, the aqua sky, the pet's own light
        const Y = RM.B && RM.B.S && RM.B.S.m ? RM.B.S.m : null; c.globalCompositeOperation = 'lighter';
        if (Y) { const x = X.sx(Y.x), y0 = X.sy(A.y0), h = T * (A.y1 - A.y0) * 0.55, gr = c.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, 'rgba(255,214,106,.22)'); gr.addColorStop(1, 'rgba(255,214,106,0)'); c.fillStyle = gr; c.fillRect(x - T * 2.2, y0, T * 4.4, h); }
        { const y0 = X.sy(A.y0), gr = c.createLinearGradient(0, y0, 0, y0 + T * 3); gr.addColorStop(0, 'rgba(79,240,224,.16)'); gr.addColorStop(1, 'rgba(79,240,224,0)'); c.fillStyle = gr; c.fillRect(X.sx(A.x0), y0, (A.x1 - A.x0) * T, T * 3); }
        c.globalCompositeOperation = 'source-over'; c.strokeStyle = 'rgba(225,245,255,.55)'; c.lineWidth = Math.max(1, T * 0.03);
        for (const d of S.drops) { const u = d.t / 0.9; c.globalAlpha = 0.7 * (1 - u); ell(c, X.sx(d.x), X.sy(d.y), T * (0.08 + 0.55 * u), T * (0.04 + 0.27 * u)); c.stroke(); }
        c.restore(); RM.drawRing(c); },
      drawOver(c) { RM.drawFlash(c); },
      goal() { return RM.goal(); }, hint() { return null; },
    };
  }

  /* ======================= into the rift ======================= */
  const STAGES = {
    5: { kind: 'puzzle', trial: true, biome: 'r13fear', guardian: 'Azathoth, The Eternal Chaos', name: 'Whiskling Cliff · Azathoth', goal: 'Defeat Azathoth, The Eternal Chaos',
      how: 'A broad, wind-scoured basalt arena on Whiskling Cliff, the hanging village all round. Azathoth rises over the north rim: read the marks on the floor, bind its pair at the anchors, empty the Living Spring.', layout: FEAR_ROOM.layout, legend: FEAR_ROOM.legend, make: makeFearRoom },
    6: { kind: 'puzzle', trial: true, biome: 'r13love', guardian: 'Xoth, the Heart of the Drowned Star', name: 'The Heart Orchid · Xoth', goal: 'Defeat Xoth, the Heart of the Drowned Star',
      how: 'The Heart Orchid in the middle of the lagoon, the second canopy hanging overhead. Xoth opens in the flower; the fight crosses to the opposing flower and back.', layout: LOVE_ROOM.layout, legend: LOVE_ROOM.legend, make: makeLoveRoom },
    7: { kind: 'puzzle', trial: true, biome: 'r13sad', guardian: 'Yog-Sothoth, The All Knowing', name: 'Mirror Lake · Yog-Sothoth', goal: 'Defeat Yog-Sothoth, The All Knowing',
      how: 'A broad square stone platform at Mirror Lake under a thin film of water, four tether posts on it. Yog-Sothoth rises over the far edge: keep the corners and lanes in mind.', layout: SAD_ROOM.layout, legend: SAD_ROOM.legend, make: makeSadRoom },
  };
  const Rf = R13.Rf; for (const i in STAGES) Rf.stages[+i] = STAGES[i];
  Rf.lastStage = 4;
  Rf.flow = i => (i >= 1 && i <= 3 && Rf.stages[i + 4] ? 'teleport' : i >= 5 && i <= 7 ? 'return' : null);
  // a guardian's clear pays once a run (a room won again in the same run gives no second reward)
  Rf.payOnce = i => { if (!(i >= 5 && i <= 7)) return true; const R = R13.run(), k = 'FLS'[i - 5]; if ((R.paid || '').indexOf(k) >= 0) return false; R.paid = (R.paid || '') + k; saveNow(); return true; };
  // the rooms' pictures let go with the dungeon
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__r13rm) { const c0 = GD.create; GD.__r13rm = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { if (BASALT) { BASALT.cv.width = BASALT.cv.height = 1; BASALT = null; } if (FILM) { FILM.cv.width = FILM.cv.height = 1; FILM = null; } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  return { DOOR, ROOM_DOOR, STAGES, FEAR_ROOM, LOVE_ROOM, SAD_ROOM, porter, setCk, activeDoor: () => R13.activeDoor() };
})();
if (typeof window !== 'undefined') window.R13_ROOMS = R13_ROOMS;
