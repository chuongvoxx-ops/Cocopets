/* ---------- SEP_GUARDS: three beasts of the rift's own at the gates of Rift 4, the Sepulchre of Borrowed Hours (v653 HD) ----------
   The dungeons' lesser bosses, Rift-touched Cocopets, give their places to
       halls     the Clockless Hall       Tock (hourpet)    -> Corvane    the Stopped Sexton, a grave-stork whose feathers are the hands of stopped clocks (379b, 379c)
       orrery    the Drowsing Orrery      Lull (dreampet)   -> Noctapir   the Dream-Eater, a tapir of mended porcelain with moons in orbit round it (379d, 379e)
       kennels   the Corner Kennels       Howl (kennelpet)  -> Tesserine  the Folded Mantis, of black mirror glass, with a box in a box for a heart (379f, 379g)
   None of them is one of the forest's seven: AF_BOSS.guest, as Pavonis (339b) and the Dunes' three (349). Everything a guard is and does at a gate is 31b10's (the adapter, moves, ground,
   scale, effects, voice, words, fall), how he is stood there is 339's and 349's way. ONE LINE A GUARD in LINES: take one away and the old one is back.
   HIS NUMBERS   life: of the old one's health, hard: of his blow's unit, by level 40, the level recommended here (tests/_sephd-guards.js holds them to it). This rift multiplies every foe's
     health and blow by 2.5 at the last (20s2 monHpK, miniHpK, foeDmgK): counted in, what LANDS on a bare level 40 pet is 43 to 50 % for a full ordinary move and under 60 % for the sixth.
     Health: half as much again as a pack leader's.
   Without WebGL2, with window.__HD = 0 or without the forest's files: the old lesser bosses, whole.
   Tests: tests/_sephd-guards.js (node), tests/_sephd-guards-play.js (the game). ----------
   SEP_G, what the three share beside 349's DUN_G (metres and local angles). It is THE WAY A BOSS FIGHT IS BUILT (docs/HD-RIFTS.md, points 3 to 9) for a guard:
     body(M, c, S, o)   the one live body, under the name `sepguard` in the kit's sheet (one copy a frame with all the others); its sharpness by the quality and GQ.ease (never what it does);
                        40 pictures a second, in the quick moves (o.quick) every frame its own; while one is held nothing is solved
     tick(b), near(b)   the pet comes near for the first time (long before it wakes): the working target, the sheet and the meshes are there from then on; given back when the stage goes
     art(id, fn)        a guard's effects: ONE canvas of small ready pictures, painted behind the loading screen; put() lays a piece. No gradient, no path of many strokes in play
     fan                a sweep: the same streak a few times, thinning ---------- */
const SEP_G = (() => {
  if (typeof DUN_G === 'undefined') return null; const PI = Math.PI, TAU = PI * 2, { cl, lerp } = DUN_G, hyp = Math.hypot, NAME = 'sepguard';
  const ease = () => (typeof GQ !== 'undefined' && GQ.ease ? GQ.ease() : 1), low = () => typeof st !== 'undefined' && !!st && !!st.lowFx, glK = () => { const k = typeof GQ !== 'undefined' && GQ.glK ? GQ.glK() : 1; return k >= 1 ? 1 : k >= 0.75 ? 0.9 : 0.75; };
  const EZ = { k: 1, at: 0 }, now = () => (typeof performance !== 'undefined' ? performance.now() : 0); function calmStep() { const e = ease(), w = e >= 0.9 ? 1 : e >= 0.7 ? 0.87 : 0.75, n = now(); if (w < EZ.k) { EZ.k = w; EZ.at = n; } else if (w > EZ.k) { if (n - EZ.at > 1500) { EZ.k = w; EZ.at = n; } } else EZ.at = n; return EZ.k; }
  const LIVE = {};
  function body(M, c, S, o) { const s = S.st, on = typeof AF_ART !== 'undefined' && AF_ART.sheetOn, L = LIVE[M.id] || (LIVE[M.id] = { slot: NAME, flex: 1, pad: 0.22, px: 0 }); L.pad = o.pad || 0.22;
    if (on && !o.quick && M.info && s.pic != null) { const lie = o.still ? 1 / 24 : 1 / 40; if (S.t - s.pic < lie - 0.004 && S.t >= s.pic) { const l = AF_ART.held(NAME); if (l) { if (M.D.under) M.D.under(c, S, M.info); AF_ART.blit(c, l, S.X, S.Y, S.T, S.alpha); if (M.D.over) M.D.over(c, S, M.info); return true; } } }
    const m = c.getTransform ? c.getTransform() : null, dev = m ? Math.max(0.3, hyp(m.a, m.b), hyp(m.c, m.d)) : 1, q = on ? glK() * calmStep() : 1; L.px = Math.min(low() ? 52 : 72, S.T * dev, M.box ? 890 / (Math.max(M.box[0], M.box[1]) / M.box[2]) : 1e9) * q * DRAWK.mons; S.live = L; s.pic = S.t; return M.paint(c, S); }
  /* the buffers of a fight: made once, in the quiet before it */
  let PINNED = null;
  function near(b) { b.own.pinned = 1; if (typeof AF_ART === 'undefined' || !AF_ART.pin || !AF_ART.sheet || !AF_ART.usable()) return; const cv = typeof arcCanvas !== 'undefined' && arcCanvas && arcCanvas.width > 1 ? arcCanvas : null; if (!cv) return; try { const M = AF_B2.MODELS[b.spec.id]; if (M && M.parts) for (const p of M.parts) { p.g.keep = 1; if (AF_ART.sendMesh) AF_ART.sendMesh(p.g); } AF_ART.sheet(cv.width, 896); AF_ART.pin({ w: low() ? 768 : 1024, h: low() ? 768 : 896, cw: Math.max(1024, Math.ceil(cv.width / 128) * 128), ch: 896 }); /* (the most any pose of the three asks for at 72 px a tile: 949 x 872 samples, Corvane's leap) */ PINNED = b; } catch (e) {} }
  function far() { if (!PINNED) return; const M = typeof AF_B2 !== 'undefined' && AF_B2.MODELS[PINNED.spec.id]; if (M && M.parts) for (const p of M.parts) p.g.keep = 0; PINNED = null; try { AF_ART.pin(null); } catch (e) {} }
  /* every frame of a guard's (spec.frame calls it) */
  function tick(b) { const X = b.X, m = b.em; if (b.own.pinned || !X || !X.me || m.dead) return; if (hyp(X.me.x - m.x, X.me.y - m.y) < 13) near(b); }

  /* ---- a guard's own sheet of small pictures: name -> [x, y, w, h] on one canvas ---- */
  const ART = {}; function art(id, W, H, cells) { if (ART[id]) return ART[id]; if (typeof document === 'undefined') return null; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), R = {}; let X0 = 2, Y0 = 2, row = 0; for (const [n, w, h, fn] of cells) { if (X0 + w + 2 > W) { X0 = 2; Y0 += row + 4; row = 0; } x.save(); x.beginPath(); x.rect(X0, Y0, w, h); x.clip(); x.translate(X0, Y0); fn(x, w, h); x.restore(); R[n] = [X0, Y0, w, h]; X0 += w + 4; row = Math.max(row, h); } if (Y0 + row > H) try { console.warn('SEP_G.art ' + id + ': ' + (Y0 + row) + ' > ' + H); } catch (e) {} return (ART[id] = { cv, R }); }
  /* the canvas of his last picture (31b10 lastLook: nine tiles by eight), made while the stage loads */
  let SPARE = null; const spare = () => { if (typeof document === 'undefined') return null; if (!SPARE || SPARE.width < 9) SPARE = document.createElement('canvas'); SPARE.width = low() ? 432 : 648; SPARE.height = low() ? 384 : 576; return SPARE; };
  function letGo(id) { if (SPARE) { SPARE.width = SPARE.height = 1; SPARE = null; } const A = ART[id]; if (A) { A.cv.width = A.cv.height = 1; delete ART[id]; } far(); }
  /* one piece laid: its middle at (x, y) unless ax, ay say where in it (0..1); everything in pixels */
  function put(c, A, n, x, y, w, h, rot, a, add, ax, ay) { const r = A && A.R[n]; if (!r || !(a >= 0.01)) return; c.save(); c.globalAlpha *= a > 1 ? 1 : a; if (add) c.globalCompositeOperation = 'lighter'; c.translate(x, y); if (rot) c.rotate(rot); c.drawImage(A.cv, r[0], r[1], r[2], r[3], -w * (ax == null ? 0.5 : ax), -h * (ay == null ? 0.5 : ay), w, h); c.restore(); }
  /* ---- the painters of the common pieces: col = [hot, mid, deep] as 'r,g,b' ---- */
  const P = {
    glow: col => (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, `rgba(${col[0]},.95)`); g.addColorStop(0.22, `rgba(${col[1]},.55)`); g.addColorStop(0.6, `rgba(${col[2]},.14)`); g.addColorStop(1, `rgba(${col[2]},0)`); x.fillStyle = g; x.fillRect(0, 0, w, h); },
    /* a streak: comes out of nothing at the left, white at its right end, soft on both sides */
    ray: col => (x, w, h) => { for (let i = 0; i < w; i++) { const u = i / (w - 1), a = Math.pow(u, 1.6) * (u > 0.94 ? (1 - u) / 0.06 : 1), k = 0.16 + 0.84 * Math.pow(u, 0.7), g = x.createLinearGradient(0, h / 2 - h / 2 * k, 0, h / 2 + h / 2 * k); g.addColorStop(0, `rgba(${col[2]},0)`); g.addColorStop(0.28, `rgba(${col[2]},${0.25 * a})`); g.addColorStop(0.43, `rgba(${col[1]},${0.75 * a})`); g.addColorStop(0.5, `rgba(${col[0]},${a})`); g.addColorStop(0.57, `rgba(${col[1]},${0.75 * a})`); g.addColorStop(0.72, `rgba(${col[2]},${0.25 * a})`); g.addColorStop(1, `rgba(${col[2]},0)`); x.fillStyle = g; x.fillRect(i, 0, 1, h); } },
    /* a line of light, thin, both ends drawn out */
    line: col => (x, w, h) => { for (let i = 0; i < w; i++) { const u = i / (w - 1), a = Math.pow(Math.sin(PI * u), 0.5), g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(${col[2]},0)`); g.addColorStop(0.36, `rgba(${col[1]},${0.28 * a})`); g.addColorStop(0.47, `rgba(${col[0]},${a})`); g.addColorStop(0.53, `rgba(${col[0]},${a})`); g.addColorStop(0.64, `rgba(${col[1]},${0.28 * a})`); g.addColorStop(1, `rgba(${col[2]},0)`); x.fillStyle = g; x.fillRect(i, 0, 1, h); } },
    star: col => (x, w, h) => { P.glow(col)(x, w, h); x.translate(w / 2, h / 2); for (const [r, k, a] of [[0.48, 0.030, 0.95], [0.30, 0.045, 0.6]]) { x.fillStyle = `rgba(${col[0]},${a})`; for (let i = 0; i < 4; i++) { x.rotate(PI / 2 + (i === 0 && a < 0.9 ? PI / 4 : 0)); x.beginPath(); x.moveTo(0, -w * k); x.lineTo(w * r, 0); x.lineTo(0, w * k); x.fill(); } } },
    ring: (col, more) => (x, w, h) => { x.translate(w / 2, h / 2); const R0 = w * 0.45; for (const [r, l, a, c] of [[R0, w * 0.075, 0.12, col[2]], [R0, w * 0.034, 0.34, col[1]], [R0, w * 0.010, 1, col[0]], [R0 * 0.90, w * 0.006, 0.6, col[1]]]) { x.strokeStyle = `rgba(${c},${a})`; x.lineWidth = l; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); } if (more) more(x, R0, w); },
  };
  /* a sweep: the streak laid again and again behind where it is now. (x, y) its pin, r its reach, a its angle, back: how far behind it reaches (radians, with its sign), k copies */
  function fan(c, A, n, x, y, r, w, a, back, k, al) { for (let i = k - 1; i >= 0; i--) { const u = i / k; put(c, A, n, x, y, r * (1 - 0.05 * u), w * (1 + 0.4 * u), a - back * u, al * Math.pow(1 - u, 1.5), true, 0, 0.5); } }
  /* ---- what the engine knows of him, as the body's draw(S) wants it; what can hide the pet fades ---- */
  function pose(b, V) { const m = b.m, p = V.pose, o = b.own, G = o.gs || (o.gs = { st: {} }), P = b.view && b.view.me; G.X = V.X; G.Y = V.Y; G.T = V.T; G.x = m.x; G.y = m.y; G.a = m.a; G.t = V.t; G.k = p.k === 'recover' && p.ix === 5 ? 'exposed' : p.k; G.ix = p.ix; G.u = p.u || 0; G.side = p.side || 1; G.hurt = 1 - cl(m.hp / m.maxhp, 0, 1); G.flash = m.flash > 0 ? 0.14 : 0; /* (a blink, not a grey veil: a pet hits several times a second) */
    const dy = P ? m.y - P.y : 0, hid = P && !P.dead && dy > 0.25 && dy < 2.5 && Math.abs(P.x - m.x) < 1.3; G.al = lerp(G.al == null ? 1 : G.al, hid ? 0.6 : 1, 0.14); G.alpha = G.al > 0.985 ? 1 : G.al; return G; }
  /* ---- loose pieces (feathers, shards, panes): a pool of his own; a piece springs once, lies a while and goes. pic(v) -> a baked picture of eight frames ---- */
  const rnd = Math.random; function bit(L, x, y, z, vx, vy, vz, s, o) { if (L.length >= 40) L.shift(); L.push(Object.assign({ x, y, z, vx, vy, vz, s, a: rnd() * TAU, va: (rnd() - 0.5) * 8, f: rnd() * 8, vf: 6 + rnd() * 9, v: (rnd() * 3) | 0, t: 0, life: 1.8 + rnd() * 1.4 }, o)); }
  function toss(L, x, y, z, n, v, up, s) { n = Math.ceil(n * (low() ? 0.45 : Math.max(0.5, ease()))); for (let i = 0; i < n; i++) { const a = rnd() * TAU, q = v * (0.4 + 0.8 * rnd()); bit(L, x + Math.cos(a) * 0.3, y + Math.sin(a) * 0.2, z * (0.5 + 0.7 * rnd()), Math.cos(a) * q, Math.sin(a) * q * 0.8, up * (0.6 + 0.7 * rnd()), s * (0.7 + 0.6 * rnd())); } }
  function flyBits(L, dt, g) { for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t > p.life) { L.splice(i, 1); continue; } if (p.lie) continue; p.vz -= (g || 13) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.va * dt; p.f += p.vf * dt; if (p.z <= 0.05) { p.z = 0.05; if (p.vz < -2 && !p.bn) { p.bn = 1; p.vz *= -0.3; p.vx *= 0.45; p.vy *= 0.45; } else { p.lie = 1; p.f = 0; } } } }
  function drawBits(c, L, V, m, air, pic) { for (const p of L) { if (!!p.lie === air) continue; const T = V.T, x = V.X + (p.x - m.x) * T, y = V.Y + (p.y - m.y) * T - p.z * 0.695 * T, q = pic(p.v); if (!q) continue; c.save(); c.translate(x, y); c.rotate(p.a); AF_ART.draw(c, q, 0, 0, p.s * T, Math.floor(p.f) & 7, Math.min(1, (p.life - p.t) * 2)); c.restore(); } }
  /* wounds shed pieces: at a stagger, and as he goes under a half and a quarter of his health */
  function wounds(b, dt, z, s, g) { const o = b.own, m = b.m, k = b.pose.k, f = m.hp / (m.maxhp || 1), W = o.gl || (o.gl = { L: [], k: '', f: 1 }); if (k !== W.k) { if (k === 'stagger' || k === 'stun') toss(W.L, m.x, m.y, z, 6, 1.6, 3, s); W.k = k; } if ((W.f > 0.5 && f <= 0.5) || (W.f > 0.25 && f <= 0.25)) toss(W.L, m.x, m.y, z, 12, 2.2, 3.6, s); W.f = f; flyBits(W.L, dt, g); return W; }
  return Object.assign({}, DUN_G, { NAME, ease, spare, pose, bit, toss, flyBits, drawBits, wounds, low, body, near, far, tick, art, letGo, put, P, fan, few: n => Math.max(1, Math.round(n * (low() ? 0.45 : Math.max(0.5, ease())))) });
})();

var SEP_GUARDS = (() => {
  const G = typeof BEL_GUARDS !== 'undefined' ? BEL_GUARDS : null; if (!G || !G.add || !SEP_G) return null;
  const LINES = {
    halls: { id: 'corvane', nm: { name: 'Corvane the Stopped Sexton', short: 'Corvane', core: '#FFEBC2', cry: ['Tock.', 'Krrr-ock...', 'Dong. Dong.'] }, sub: 'He has buried every hour of this house, and the gate is the last grave he keeps', need: { 3: 3 }, lock: {}, band: 1, life: 0.142, hard: 0.563 },
    orrery: { id: 'noctapir', nm: { name: 'Noctapir the Dream-Eater', short: 'Noctapir', core: '#FFE0EE', cry: ['Hmmm...', 'Aaah-hmm...', 'Hhhoooo...'] }, sub: 'It sleeps on its feet before the gate, and everything you dream it drinks', need: { 2: 2 }, lock: {}, band: 1, life: 0.121, hard: 0.523 },
    kennels: { id: 'tesserine', nm: { name: 'Tesserine the Folded Mantis', short: 'Tesserine', core: '#F2F0FF', cry: ['Tk-tk.', 'Shhhk!', 'Krrr-shhhing!'] }, sub: 'Something stands folded in the corner by the gate, and it has more sides than the room', need: { 2: 3 }, lock: {}, band: 1, life: 0.105, hard: 0.488 },
  }, KEY = { 0: 'halls', 4: 'orrery', 7: 'kennels' }, OLD = { hourpet: 'halls', dreampet: 'orrery', kennelpet: 'kennels' };
  G.add(LINES); const KEYS = Object.keys(LINES), nameOf = key => LINES[key].nm;
  const EM = () => { try { return (typeof self !== 'undefined' && self.EVIL_MINI) || null; } catch (e) { return null; } }, SPEC = {};
  /* the words and colours he is armed with */
  function specOf(E, key) { const L = LINES[key], N = L.nm, col = typeof AF_BOSS !== 'undefined' && AF_BOSS.of(L.id) ? AF_BOSS.of(L.id).col : { bar: '#D9A441', body: '#3A4560' }; if (!SPEC[key]) SPEC[key] = E.specOf({ el: 'dark', seed: 1711 + KEYS.indexOf(key) * 97, name: N.name, short: N.short, sub: L.sub, hp: 1, dmg: 1, r: 1.2, spd: 2, palette: { tint: '#141826', tintK: 0.8, pal: {}, col: col.bar, glow: col.body, core: N.core } }); return SPEC[key]; }
  /* the ground in front of the gate is kept open (339): tombs, clocks, beds and stairs stay all round it. What must stay (an hourglass to shatter, a machine, a box to break) is not in this list */
  const STANDS = /^(boxtomb|fallstone|sepurn|silverurn|stopclock|mourner|dialslab|orrerybrass|dreambed|moonpillar|candleclock|voidobelisk|stairstub|cornerglow|glassshard|hourlamp|floatstair)$/;
  function glade(X, g) { const M = X.M; for (const q of X.props || []) { if (q.broken || !STANDS.test(q.kind)) continue; const dx = (q.x - g.x) / 5.2, dy = (q.y - g.y - 2.6) / 4.6; if (dx * dx + dy * dy < 1) { q.broken = true; if (M.G[q.k] != null) M.G[q.k] = T_FLOOR; if (M.props && M.props.delete) M.props.delete(q.k); } } }
  /* the stage is made, its door is set. -> what runs and draws the guard, or null (the old one stays as he is) */
  function place(X, self, H) {
    const S = self.S || {}, key = OLD[S.mini], E = EM(), ex = H.exit && H.exit(); if (!key || !E || !E.arm || !E.layer || !ex || !G.dress(key)) return null;
    const m = X.mons.find(q => q && q.boss && q.lesser && !q.dead && q.bk && q.bk.id === S.mini && !q.calMini); if (!m) return null;
    glade(X, ex); const gate = { x: ex.x, y: ex.y }, p = G.post(X, key, gate) || X.freeSpot(gate.x, gate.y + G.C.POST, 0.9) || { x: m.x, y: m.y };
    E.arm(X, m, specOf(E, key), { keep: true, gate, home: p, sub: LINES[key].sub, wakeR: 8.5, leash: 15 }); G.tune(key, m); m.belGuard = key;
    const C = { layer: E.layer(X) }, b = G.take(X, key, m, C); if (!b) m.belGuard = null;
    /* the goal and the arrow: when the last of the brood is gone, him; when he is gone first, the brood */
    const N = nameOf(key).short; let said = false, G0 = null, downT = 0; const left = () => X.mons.filter(q => !q.dead && !q.boss && !q.optional).length + ((X.g.reserve && X.g.reserve.length) || 0);
    function words() { const md = self.mod; if (!md || G0 || !md.goal) return; G0 = md.goal; const h0 = md.hint; md.goal = () => (self.done || m.dead || left() > 0 ? G0() : `Defeat ${N} to open the gate`); md.hint = () => (h0 && h0()) || (!self.done && !m.dead && left() === 0 ? m : null); }
    words(); return { m, key, b, gate,
      update(dt) { words(); if (!said && !m.dead && !self.done && left() === 0) { said = true; X.banner('THE BROOD IS GONE', `${N} still holds the gate`, LINES[key].nm.core, 2.4, true); } if (m.dead && !self.done && downT >= 0 && (downT += dt) > 2.8) { downT = -1; const k = left(); if (k > 0) X.banner('THE SEAL IS BROKEN', `${k} of the brood still ${k === 1 ? 'roams' : 'roam'}: clear them to open the gate`, LINES[key].nm.core, 2.6, true); } C.layer.update(dt); },
      drawGround(c) { C.layer.drawGround(c); }, drawOver(c) { C.layer.drawOver(c); } }; }
  if (typeof HD !== 'undefined' && HD && HD.use) { const P = G.part(KEY), l0 = P.leave; P.early = true; P.leave = ctx => { l0(ctx); for (const k of KEYS) { const q = AF_BOSS.of(LINES[k].id); if (q && q.leave) q.leave(); } SEP_G.far(); }; HD.use('sepulchre', 'guards', P); }   // (pictures painted by hand go with the stage too)
  /* every stage of the rift (after the layers of 20s4, 20s5 and the rest, which stay as they are): a dungeon's gate gets its guard */
  const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.sepulchre;
  if (Rf && !Rf.__guards) { Rf.__guards = 1; const e0 = Rf.everyStage; Rf.everyStage = function (X, self, H) { let a = {}; try { a = (e0 && e0.apply(this, arguments)) || {}; } catch (e) { a = {}; try { console.error('sepulchre everyStage', e); } catch (q) {} } const S = self.S || {}; if (S.kind !== 'fight' || !X.F.rift || X.F.rift.gate) return a;
    let L = null; try { L = place(X, self, H); } catch (e) { try { console.error('SEP_GUARDS', e); } catch (q) {} } if (!L) return a;
    return Object.assign({}, a, { guard: L, update(dt) { if (a.update) a.update(dt); L.update(dt); }, drawGround(c) { if (a.drawGround) a.drawGround(c); L.drawGround(c); }, drawOver(c) { if (a.drawOver) a.drawOver(c); L.drawOver(c); } }); }; }
  /* 20s7 asks before it arms the old lesser boss as a giant Cocopet: is the gate the new beast's? */
  const takes = mini => { const E = EM(); return !!(OLD[mini] && E && E.arm && E.layer && G.dress(OLD[mini])); };
  return { LINES, KEY, KEYS, OLD, place, takes, ranges: stage => G.ranges(stage, KEY) };
})();
if (typeof window !== 'undefined') window.SEP_GUARDS = SEP_GUARDS;
