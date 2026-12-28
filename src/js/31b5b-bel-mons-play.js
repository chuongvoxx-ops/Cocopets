/* ---------- the Drowned Belfry's brood in play (v639 HD, bel-mons): 31b5a's models as pictures ----------
   Every picture is painted once on the GPU by the art kit and shared by all bodies of a kind: one a kind, leader or not, action, step and facing (8); a body on
   screen costs the drawImage or two it always cost. 20b's drawMon asks m.hdDraw (set here each frame for the bodies in view) before its old sprite; 20n1 asks
   BEL_MONS.roller for its hundred rollers. Nothing here moves a body, strikes a blow or changes a time: it reads the rules' own clocks (20n: pinch, recT, spitT,
   pulse, pulseT, stun; 20n1: gn, the rollers' s and f). The old painters stay for no WebGL2, __HD = 0, or a picture that could not be made.
   MEMORY: CAP bytes (half with fewer effects): over it the pictures unused longest go. The kit lets go of all when the stage ends. ---------- */
const BEL_MONS = (() => {
  const G = typeof BEL_MONS_GL !== 'undefined' ? BEL_MONS_GL : null; if (!G || typeof HD === 'undefined') return null;
  const PI = Math.PI, TAU = PI * 2, abs = Math.abs, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, hyp = Math.hypot, cl = (v, a, b) => (v < a ? a : v > b ? b : v), W1 = typeof window !== 'undefined' ? window : {};
  /* a kind's actions: [steps, seconds of a loop (0: driven by a clock of the rules), facings kept (8, 4, 1)] */
  const ACT = {
    crawler: { idle: [2, 2.2, 8], walk: [4, 0, 8], side: [6, 0, 8], raise: [4, 0, 8], pinch: [4, 0, 8], hit: [1, 0, 4], beach: [3, 1.1, 4], fall: [4, 0, 4] },
    leech: { idle: [4, 2.4, 8], crawl: [5, 0, 8], cling: [4, 1.7, 8], spit: [4, 0, 8], spat: [2, 0, 8], hit: [1, 0, 4], beach: [3, 1.2, 4], fall: [4, 0, 4] },
    lantern: { drift: [8, 2.9, 1], bright: [6, 0, 1], pulse: [2, 0, 1], hit: [1, 0, 1], beach: [3, 1.6, 1], fall: [5, 0, 1] },
    gnawer: { walk: [4, 0, 8], wind: [3, 0, 8], bite: [1, 0, 8], fall: [4, 0, 4] },
    roller: { ball: [8, 0, 8], walk: [4, 0, 8] } };
  const TY = { crawler: 'crawler', leech: 'leech', reeflantern: 'lantern', reefgnawer: 'gnawer' }, IDS = Object.keys(ACT), AI = {}, AN = {}; for (const id of IDS) { AN[id] = Object.keys(ACT[id]); AI[id] = {}; AN[id].forEach((a, i) => { AI[id][a] = i; }); }
  /* half length and width of the soft shadow under it, in body radii */
  const FOOTP = { crawler: [1.62, 1.80], leech: [1.75, 1.05], lantern: [0.86, 0.86], gnawer: [1.45, 1.20], roller: [1.0, 0.95] };
  /* how much higher than its old sprite a model stands, in body radii (its bar and crown go above its head): one of the pack, a leader */
  const UP = { crawler: [0.30, 0.62], leech: [0.10, 0.20], lantern: [0.62, 0.95], gnawer: [0, 0] };
  const TELL = { raise: 1, pinch: 1, spit: 1, bright: 1, pulse: 1, wind: 1, bite: 1 }, NEXT = { raise: 'pinch', spit: 'spat', bright: 'pulse', wind: 'bite' };
  const PIX = new Map(), CAP = 7.5e6, BLANK = { cv: null, half: 1 }, BADT = {}, DEAD = [], FXL = [], DROPS = [], LITS = []; let CX = null, COAT = 0, TICK = 0, BYTES = 0, T1 = 0, LIST = [], WAS = [], WARM = 0, FIN = -1;
  const few = () => HD.low(), still = () => typeof reduceMotion !== 'undefined' && !!reduceMotion, on = () => !!CX && HD.on('belfry') && W1.__BM_OFF !== 1;
  const glow = col => (typeof glowSprite === 'function' ? glowSprite(col) : null);

  /* the brood's own light: the stage's, a little more of it than the ground gets, a strong cool rim away from the key, a dark ink */
  let LMP = null, LMN = ''; function lamp() { const b = CX ? CX.light : 'belchurch'; if (LMP && LMN === b) return LMP; const L = AF_ART.LIGHTS[b] || AF_ART.LIGHTS.lower, m = (v, k) => v.map(x => x * k); LMN = b; return (LMP = { l: L.l, key: m(L.key, 1.14), sky: m(L.sky, 1.22), gnd: m(L.gnd, 1.2), rim: L.rim.map(x => 0.7 + 1.5 * x), shade: L.shade, ink: [0.012, 0.02, 0.03] }); }

  /* ---- the pictures ---- */
  function pic(id, lead, act, i, dir) { const D = G.DEF[id], a = ACT[id][act], nd = D.one ? 1 : a[2]; dir = nd === 1 ? 0 : nd === 4 ? (dir | 1) & 7 : dir; const k = (((IDS.indexOf(id) * 2 + lead) * 16 + AI[id][act]) * 16 + i) * 8 + dir; let e = PIX.get(k); if (e) { e.t = TICK; if (!e.p.fr.length && !e.p.q) { BYTES -= e.bytes; e.bytes = 0; AF_ART.bake(e.key); } return e; }
    const n = a[0], loop = a[1] > 0 || act === 'walk' || act === 'side' || act === 'crawl' || act === 'ball', u = loop ? i / n : n > 1 ? i / (n - 1) : 0.3, key = 'belmons:' + k, r = D.r * (lead ? 1.5 : 1);
    e = { key, t: TICK, bytes: 0, halos: null, p: null, id }; PIX.set(k, e); const px = r * AF_ART.mres * G.BIG[id], q = (px >= 60 ? 1 : px >= 24 ? 0.75 : 0.55) * (few() ? 0.8 : 1);
    e.p = AF_ART.bake(key, () => { const F = G.solve(id, act, u, r, dir * PI / 4, { q, lead, coat: id === 'gnawer' || id === 'roller' ? 3 : COAT }); e.halos = F.halos; return F.items; }, { h: 1.4, shadow: 0, light: lamp(), inkW: 1.4, stay: 1, pri: TELL[act] ? 6 : act === 'hit' || act === 'fall' ? 5 : 1 }); return e; }
  const ready = e => { const p = e && e.p; if (!p || !p.fr.length) return false; if (!e.bytes) { for (const f of p.fr) e.bytes += f.w * f.h * 4; BYTES += e.bytes; } return true; };
  function trim() { const cap = few() ? CAP / 2 : CAP; if (BYTES < cap) return; const L = [...PIX].filter(q => q[1].bytes && TICK - q[1].t > 30).sort((a, b) => a[1].t - b[1].t); for (const [k, e] of L) { if (BYTES < cap * 0.8) break; BYTES -= e.bytes; PIX.delete(k); AF_ART.drop(e.key); } }
  /* what a blow throws up: small sets of their own */
  const FXN = { snap: [4, 8, 1], splash: [5, 1, 1], drop: [4, 1, 1] }, FXP = new Map();
  function fxPic(n, i, dir) { const k = (n === 'snap' ? 0 : n === 'splash' ? 256 : 512) + i * 8 + dir; let p = FXP.get(k); if (!p) { const N = FXN[n][0]; p = AF_ART.bake('belmonfx:' + k, () => G.fx(n, N > 1 ? i / (n === 'drop' ? N : N - 1) : 0, n === 'snap' ? 1.0 : 1, dir * PI / 4, 0.8), { h: 1, shadow: 0, ink: n === 'drop' ? 0.8 : 0, light: lamp(), stay: 1, pri: 6 }); FXP.set(k, p); } return p; }

  /* ---- a body: where it faces, what it does, how far into it ---- */
  const angTo = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
  function mind(m) { const id = TY[m.type], s = ((m.x * 7349 + m.y * 9151) | 0) >>> 0; return (m.hdS = { id, head: m.face < 0 ? PI - 0.5 : 0.5, dir: null, x: m.x, y: m.y, v: 0, g: (s % 97) / 97, act: AN[id][0], u: 0, hp: m.hp, hit: -9, last: null, size: 0.96 + (s % 100) / 100 * 0.09, ph: (s % 89) / 89, spit: 0, spat: -9, snap: 0, tilt: 0, hold: null, seen: 0, pul: 0 }); }
  /* the thing a clinging leech holds: the nearest of the stage's machines */
  function holdOf(m) { let b = null, bd = 1.8; const L = CX.self && CX.self.objs; if (L) for (const o of L) { if (!/valve|clap|pan|rack|wheel/i.test(o.kind || o.type || '')) continue; const d = hyp(o.x - m.x, o.y - m.y); if (d < bd) { bd = d; b = o; } } return b ? Math.atan2(b.y - m.y, b.x - m.x) : -PI / 2; }
  function think(m, S, dt, X) { const t = X.g.t, me = X.me, id = S.id, dx = m.x - S.x, dy = m.y - S.y, d = hyp(dx, dy); S.x = m.x; S.y = m.y; if (d < 1.5) S.v += (d / max(dt, 0.004) - S.v) * min(1, dt * 12); const mov = S.v > 0.16; let act = AN[id][0], u = -1, want = S.head, turn = 9; const ap = Math.atan2(me.y - m.y, me.x - m.x);
    if (m.hp < S.hp - 0.01) S.hit = t; S.hp = m.hp; const struck = t - S.hit < 0.2 && t >= S.hit;
    if (d > 0.002 && mov) want = Math.atan2(dy, dx);
    if (m.freeze > 0 && S.last) return;
    if (m.stun > 0 && ACT[id].beach) act = 'beach';
    else if (id === 'crawler') { if (m.aggro) want = ap;
      if (m.pinch > 0) { act = 'raise'; u = 1 - m.pinch / 1.1; want = m.pa; turn = 16; S.snap = 1; } else if (m.recT > 0) { act = 'pinch'; u = 1 - m.recT / 0.7; if (m.pa != null) want = m.pa; turn = 16; if (S.snap) { S.snap = 0; if (FXL.length < 24) FXL.push({ n: 'snap', x: m.x, y: m.y, r: m.r, t, dir: ((Math.round(m.pa / (PI / 4)) % 8) + 8) % 8, d: 0.30 }); } }
      else { S.snap = 0; if (struck) { act = 'hit'; u = 0; } else if (mov) { const ch = cos(S.head), sh = sin(S.head), f = dx * ch + dy * sh, l = -dx * sh + dy * ch, sd = abs(l) > abs(f) * 0.8; act = sd ? 'side' : 'walk'; S.g = (S.g + (sd ? (l < 0 ? -1 : 1) : f < 0 ? -1 : 1) * min(d / 0.34, dt * 3.0) + 1) % 1; u = S.g; } } }
    else if (id === 'leech') { if (m.aggro || m.spitT > 0) want = ap; if (m.holds && !(m.spitT > 0)) { if (S.hold == null) S.hold = holdOf(m); want = S.hold; }
      if (m.spitT > 0) { act = 'spit'; u = 1 - m.spitT / 0.75; S.spit = 1; turn = 14; } else { if (S.spit) { S.spit = 0; S.spat = t; } if (t - S.spat < 0.34) { act = 'spat'; u = (t - S.spat) / 0.34; want = ap; } else if (struck) { act = 'hit'; u = 0; } else if (mov) { act = 'crawl'; S.g = (S.g + min(d / 0.26, dt * 2.6)) % 1; u = S.g; } else if (m.holds) act = 'cling'; } }
    else if (id === 'lantern') { S.tilt += (cl(dx / max(dt, 0.004) * 0.11, -0.22, 0.22) - S.tilt) * min(1, dt * 4); if (m.pulse > 0) { act = 'bright'; u = 1 - m.pulse / 1.6; S.pul = 1; } else if (m.pulseT > 0) { act = 'pulse'; u = 1 - m.pulseT / 0.3; if (S.pul) { S.pul = 0; if (FXL.length < 24) FXL.push({ n: 'heal', x: m.x, y: m.y, r: 4.5, t, dir: 0, d: 0.6 }); } } else { S.pul = 0; if (struck) { act = 'hit'; u = 0; } } }
    else if (id === 'gnawer') { const n = m.gn; if (n && m.hdA != null && n.s !== 'go') want = m.hdA; if (n && n.s === 'wind') { act = 'wind'; u = cl(n.t / 1.0, 0, 1); turn = 16; } else if (n && n.s === 'rec' && n.t >= 0 && n.t < 0.16) { act = 'bite'; u = 0; } else if (struck || (n && n.s === 'rec' && n.t < 0)) { act = 'wind'; u = 0; } else { S.g = (S.g + (mov ? min(d / 0.30, dt * 4) : 0)) % 1; u = S.g; } }
    if (u < 0) { const L = (ACT[id][act][1] || 2) * (still() ? 2 : 1); u = (t / L + S.ph) % 1; }
    S.head += cl(angTo(S.head, want), -turn * dt, turn * dt); S.act = act; S.u = cl(u, 0, 0.9999);
    /* one of eight facings, held a little past its border */
    if (S.dir == null || abs(angTo(S.dir * PI / 4, S.head)) > PI / 8 + 0.10) S.dir = ((Math.round(S.head / (PI / 4)) % 8) + 8) % 8; }

  /* the picture of now; one not painted yet: the last one shown stands in */
  function show(m, S, ask) { const id = S.id, n = ACT[id][S.act][0], lead = m.calLeader ? 1 : 0; let i = min(n - 1, Math.floor(S.u * n)); const e = pic(id, lead, S.act, i, S.dir); if (TELL[S.act]) { if (i + 1 < n) pic(id, lead, S.act, i + 1, S.dir); const nx = NEXT[S.act]; if (nx && i > 0) for (let j = min(1, ACT[id][nx][0] - 1); j >= 0; j--) pic(id, lead, nx, j, S.dir); }   /* (the next step, and the blow after the tell, are begun early) */
    if (!ready(e) && TELL[S.act] && FIN !== TICK && !ask) { FIN = TICK; AF_ART.finish(e.p); }   /* (an attack does not wait in the queue: one a frame is made at once) */
    if (ready(e)) return (S.last = e); if (ask) return null; if (S.last && ready(S.last)) { S.last.t = TICK; return S.last; } if (e.p.bad) { BADT[m.type] = 1; return null; } AF_ART.finish(e.p); return ready(e) ? (S.last = e) : (BADT[m.type] = 1, null); }

  let SHADE = null; function shade(c, x, y, a, b, head, k) { if (!SHADE) { SHADE = document.createElement('canvas'); SHADE.width = SHADE.height = 64; const g = SHADE.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(3,8,12,.88)'); q.addColorStop(0.50, 'rgba(3,8,12,.62)'); q.addColorStop(0.80, 'rgba(3,8,12,.20)'); q.addColorStop(1, 'rgba(3,8,12,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
    const g0 = c.globalAlpha; c.globalAlpha = g0 * k; c.save(); c.translate(x + a * 0.14, y + b * 0.02); c.scale(1, 0.72); if (head) c.rotate(head); c.drawImage(SHADE, -a, -b, a * 2, b * 2); c.restore(); c.globalAlpha = g0; }
  /* 20b's drawMon, in place of its sprite: x, yg the ground under it on the screen, z how high it hangs (px), T a tile now */
  function body(c, m, x, yg, z, T, fell) { const S = m.hdS; if (!S || !on()) return false; const e = show(m, S); if (!e) { m.ownShade = false; m.hdUp = 0; m.hdDraw = null; return false; } const id = S.id, D = G.DEF[id], r0 = D.r * (m.calLeader ? 1.5 : 1), sz = T * S.size * (m.r / r0), t = CX.X.g.t, F = FOOTP[id], rT = m.r * T * G.BIG[id], gy = yg + D.foot * m.r * T, fly = id === 'lantern' && S.act !== 'beach', bob = fly && !still() ? sin(t * 2.1 + S.ph * TAU) * 0.05 * T : 0, y = gy - z - bob, k = m.hitSq > 0 ? m.hitSq * 0.10 : 0, turn = fly ? S.tilt : 0;
    if (!fell) shade(c, x, gy - 0.10 * rT, rT * F[0] * (fly ? 0.9 - bob / T : 1), rT * F[1], D.one ? 0 : S.head, fly ? 0.62 : 0.95);
    const mv = k || turn; if (mv) { c.save(); c.translate(x, y); if (turn) { c.translate(0, -rT * 0.9); c.rotate(turn); c.translate(0, rT * 0.9); } if (k) c.scale(1 + k, 1 - k * 0.8); c.translate(-x, -y); }
    AF_ART.draw(c, e.p, x, y, sz, 0, 1); if (m.flash > 0) { const g0 = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; AF_ART.draw(c, e.p, x, y, sz, 0, 0.7); c.globalCompositeOperation = g0; }
    const H = e.halos; if (H && H.length && !few()) { const g0 = c.globalCompositeOperation, a0 = c.globalAlpha; c.globalCompositeOperation = 'lighter'; for (let i = 0; i < H.length; i++) { const h = H[i], sp = glow(h[3]); if (!sp) continue; const q = h[2] * sz; c.globalAlpha = a0 * min(1, h[4] * (still() ? 1 : 0.86 + 0.14 * sin(t * 6 + S.ph * 9))); c.drawImage(sp, x + h[0] * sz - q, y + h[1] * sz - q, q * 2, q * 2); } c.globalAlpha = a0; c.globalCompositeOperation = g0; }
    if (mv) c.restore(); return true; }

  /* ---- the rollers (20n1's own pooled actors): the ball turns the way it goes; pic after pic of one shared set ---- */
  function roller(c, r, x, y, T, X) { if (!on() || BADT.roller) return false; const me = X.me, walk = r.s === 'pursue', a = walk ? Math.atan2(me.y - r.y, me.x - r.x) : r.dx || r.dy ? Math.atan2(r.dy, r.dx) : r.i * 2.4, dir = ((Math.round(a / (PI / 4)) % 8) + 8) % 8, i = walk ? Math.floor(r.f * 2) & 3 : Math.floor(r.f) & 7, e = pic('roller', 0, walk ? 'walk' : 'ball', i, dir); if (!ready(e)) { if (e.p.bad) { BADT.roller = 1; return false; } AF_ART.finish(e.p); if (!ready(e)) return false; }
    const R = 0.42 * T, gy = y + 0.57 * R, spin = r.s === 'spin', lift = spin && !still() ? abs(sin(r.t * 18)) * T * 0.045 : 0, wob = r.s === 'stun' ? sin(r.t * 13) * 0.10 * max(0, 1 - r.t) : 0; shade(c, x, gy - 0.12 * R, R * 1.06, R * 0.98, 0, 0.95 - lift / T * 3);
    if (r.s === 'roll' && !few()) { for (let k = 2; k > 0; k--) AF_ART.draw(c, e.p, x - r.dx * T * 0.24 * k, gy - r.dy * T * 0.24 * k, T, 0, 0.30 / k); }
    if (wob) { c.save(); c.translate(x, gy); c.rotate(wob); AF_ART.draw(c, e.p, 0, 0, T, 0, 1); c.restore(); } else AF_ART.draw(c, e.p, x, gy - lift, T, 0, 1);
    if ((spin || r.s === 'roll') && !few()) { const sp = glow('#61D9FF'); if (sp) { const g0 = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; c.globalAlpha = spin ? 0.16 + 0.34 * cl(r.t / (r.spinT || 2.5), 0, 1) : 0.34; const q = R * 1.7; c.drawImage(sp, x - q, gy - R * 0.7 - q, q * 2, q * 2); c.globalAlpha = 1; c.globalCompositeOperation = g0; } }
    return true; }
  /* one for BREAK_FX's shards: its feet at 0, 0; P px a tile */
  function rollerPaint(c, Pp) { if (!on()) return false; const e = pic('roller', 0, 'ball', 1, 1); if (!ready(e)) AF_ART.finish(e.p); return ready(e) ? AF_ART.draw(c, e.p, 0, 0, Pp, 0, 1) : false; }

  /* ---- once a frame, before anything is drawn ---- */
  const hidePaint = () => true;
  function under(c, ctx) { if (!on()) { drop(); return; } const X = ctx.X, t = X.g.t, dt = cl(t - T1, 0, 0.1), T = X.Tz(), mg = 2.6 * T, W = X.W() + mg, H = X.H() + mg; T1 = t; TICK++; const L = WAS; WAS = LIST; LIST = L; LIST.length = 0;
    for (const m of X.mons) { if (!TY[m.type] || m.dead || m.boss || m.fobj || BADT[m.type]) continue; const S = m.hdS || mind(m); const x0 = X.sx(m.x), y0 = X.sy(m.y); if (x0 < -mg || x0 > W || y0 < -mg || y0 > H) { S.x = m.x; S.y = m.y; S.seen = 0; m.hdDraw = null; m.ownShade = false; m.hdUp = 0; continue; } think(m, S, dt, X); if (!S.seen) { S.seen = 1; S.head = m.aggro ? Math.atan2(X.me.y - m.y, X.me.x - m.x) : S.head; } LIST.push(m); if (!S.last || !S.last.p.fr.length) show(m, S, 1); m.hdDraw = body; m.ownShade = true; m.hdUp = UP[S.id][m.calLeader ? 1 : 0]; }
    for (const m of WAS) if (m.dead && m.hp <= 0 && m.falling == null && m.hdS && !m.hdS.gone && DEAD.length < 30) { m.hdS.gone = 1; DEAD.push({ S: m.hdS, x: m.x, y: m.y, r: m.r, lead: m.calLeader ? 1 : 0, t }); }
    /* the lanterns' light lies on the ground; a brood's bright tell lights what is near it */
    if (!few()) { const g0 = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; for (const m of LIST) { const S = m.hdS; let col = null, R = 0, a = 0; if (S.id === 'lantern' && S.act !== 'beach') { col = COAT === 1 ? '#FFB066' : COAT === 2 ? '#BFD4FF' : '#FFE9A8'; R = m.r * (4.2 + (S.act === 'bright' ? 3.2 * S.u : S.act === 'pulse' ? 3.6 : 0)); a = 0.17 + (S.act === 'bright' ? 0.22 * S.u : S.act === 'pulse' ? 0.26 : 0.03 * sin(t * 2.2 + S.ph * 9)); } else if (S.act === 'raise') { col = '#61D9D2'; R = m.r * 3; a = 0.20 * S.u; } else if (S.act === 'spit') { col = '#A98BF0'; R = m.r * 3.4; a = 0.24 * S.u; } if (!col) continue; const sp = glow(col); if (!sp) continue; const q = R * T, x = X.sx(m.x), y = X.sy(m.y) + m.r * 0.6 * T; c.globalAlpha = a; c.drawImage(sp, x - q, y - q * 0.72, q * 2, q * 1.44); }
      for (const f of FXL) if (f.n === 'heal') { const u = (t - f.t) / f.d, sp = glow('#FFE9A8'); if (sp && u >= 0 && u < 1) { const q = f.r * T * (0.35 + 0.65 * Math.sqrt(u)); c.globalAlpha = 0.34 * (1 - u); c.drawImage(sp, X.sx(f.x) - q, X.sy(f.y) - q, q * 2, q * 2); } } c.globalAlpha = 1; c.globalCompositeOperation = g0; }
    /* and it lifts the dark round them (20b's light pass reads g.hdLit; the objects are kept and used again) */
    const Z = X.g.hdLit || (X.g.hdLit = []); let n = 0; for (const m of LIST) { const S = m.hdS; if (S.id !== 'lantern' || n > 11) continue; let l = LITS[n]; if (!l) { l = LITS[n] = { x: 0, y: 0, r: 0, a: 0 }; } if (!Z.includes(l)) Z.push(l); n++; l.x = m.x; l.y = m.y - 0.3; l.r = m.r * (5.2 + (S.act === 'bright' ? 4 * S.u : S.act === 'pulse' ? 4 : 0)); l.a = S.act === 'beach' ? 0.25 : 0.72; } for (let i = n; i < LITS.length; i++) LITS[i].a = 0;
    if (TICK % 20 === 0) trim(); }
  /* the fallen lie on the ground, under all that stands */
  function ground(c, ctx) { if (!on()) return; const X = ctx.X, t = X.g.t, T = X.Tz(); for (let i = DEAD.length - 1; i >= 0; i--) { const q = DEAD[i], u = t - q.t, id = q.S.id; if (u > 1.25 || u < 0) { DEAD.splice(i, 1); continue; } const n = ACT[id].fall[0], k = min(n - 1, Math.floor(u / 0.5 * n)), e = pic(id, q.lead, 'fall', k, q.S.dir || 0); if (k + 1 < n) pic(id, q.lead, 'fall', k + 1, q.S.dir || 0); const p = ready(e) ? e : q.S.last; if (!ready(p)) continue; q.S.last = p; const a = 1 - cl((u - 0.75) / 0.5, 0, 1), D = G.DEF[id], x = X.sx(q.x), y = X.sy(q.y) + D.foot * q.r * T, rT = q.r * T * G.BIG[id]; shade(c, x, y - 0.1 * rT, rT * FOOTP[id][0], rT * FOOTP[id][1], D.one ? 0 : q.S.head, 0.9 * a); AF_ART.draw(c, p.p, x, y, T * q.S.size, 0, a); } }
  /* over all: the pinch's water, the leeches' droplets in the air and their crowns */
  function over(c, ctx) { if (!on()) return; const X = ctx.X, t = X.g.t, T = X.Tz();
    for (let i = FXL.length - 1; i >= 0; i--) { const f = FXL[i], u = (t - f.t) / f.d; if (u >= 1 || u < 0) { FXL.splice(i, 1); continue; } if (f.n === 'heal') continue; const n = FXN[f.n][0], p = fxPic(f.n, min(n - 1, Math.floor(u * n)), f.dir); AF_ART.draw(c, p, X.sx(f.x), X.sy(f.y) + (f.n === 'snap' ? 0.2 * T : 0), T, 0, 1); }
    const E = X.eshots; if (E) for (const b of E) if (b.lob && b.style === 'bubble' && b.color === '#B6A2F0') { if (!b.hdLob) { b.hdLob = 1; b.paint = hidePaint; DROPS.push(b); } const x = X.sx(b.x), y = X.sy(b.y), z = (b.z || 0) * T, p = fxPic('drop', Math.floor((b.t || 0) * 9) & 3, 0); shade(c, x, y, T * 0.26, T * 0.26, 0, 0.7); const sp = few() ? null : glow('#A98BF0'); if (sp) { const g0 = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.55; const q = T * 0.62; c.drawImage(sp, x - q, y - z - q, q * 2, q * 2); for (let k = 1; k < 4; k++) { const u2 = max(0, (b.t - k * 0.05) / b.lob.dur), bx = X.sx(b.lob.sx + (b.lob.tx - b.lob.sx) * u2), by = X.sy(b.lob.sy + (b.lob.ty - b.lob.sy) * u2) - sin(u2 * PI) * b.lob.h * T, w = T * (0.24 - k * 0.05); c.globalAlpha = 0.34 - k * 0.08; c.drawImage(sp, bx - w, by - w, w * 2, w * 2); } c.globalAlpha = 1; c.globalCompositeOperation = g0; } AF_ART.draw(c, p, x, y - z, T, 0, 1); }
    for (let i = DROPS.length - 1; i >= 0; i--) { const b = DROPS[i]; if (E && E.includes(b)) continue; DROPS.splice(i, 1); if (FXL.length < 24 && b.t > b.lob.dur * 0.9) FXL.push({ n: 'splash', x: b.lob.tx, y: b.lob.ty, t, dir: 0, d: 0.5 }); } }

  /* the loading screen: the kinds that live on this stage (and their leaders), the poses a first fight asks for; then what a blow throws up */
  function jobs(ctx, P) { if (!on()) return []; const J = [], X = ctx.X, seen = new Set(), all = ((P && P.mons) || X.mons || []).concat((P && P.reserve) || X.g.reserve || []), B0 = (few() ? CAP / 2 : CAP) * 0.86; const one = (id, lead, act, i, dir) => J.push(() => { if (BYTES > B0) return; const e = pic(id, lead, act, i, dir); AF_ART.finish(e.p); ready(e); WARM++; });
    for (const m of all) if (TY[m.type] && !m.dead) seen.add(TY[m.type] + (m.calLeader ? 'L' : '')); if (ctx.land === 'belhall' || ctx.stage === 1) { seen.add('gnawer'); seen.add('roller'); seen.add('crawler'); seen.add('leech'); } if (ctx.stage === 5 || ctx.stage === 7) seen.add('leech');   /* (Nhalu and Uldroth call leeches) */
    /* in the order a first fight needs them, kind after kind in each round: how one stands and its tell, how it moves, the blow; the leaders' last; what does not fit under the cap is painted when it is first asked for */
    const RND = [['idle', 'cling', 'drift', 'ball'], ['raise', 'spit', 'bright', 'wind'], ['side', 'crawl', 'pulse', 'walk'], ['pinch', 'spat', 'bite', 'hit', 'fall']], K = [...seen], push = (id, lead, act) => { const a = ACT[id][act], nd = G.DEF[id].one ? 1 : a[2]; for (let i = 0; i < a[0]; i++) for (let d = 0; d < 8; d += 8 / nd) one(id, lead, act, i, nd === 4 ? d | 1 : d); };
    for (const lead of [0, 1]) for (const R of RND) for (const k of K) { const L = k.slice(-1) === 'L' ? 1 : 0, id = L ? k.slice(0, -1) : k; if (L !== lead) continue; for (const act of R) if (ACT[id][act] && !(id === 'crawler' && act === 'fall') && !(lead && (act === 'side' || act === 'crawl' || act === 'walk'))) push(id, lead, act); }
    if (seen.has('crawler')) for (let i = 0; i < 4; i++) for (let d = 0; d < 8; d++) J.push(() => { AF_ART.finish(fxPic('snap', i, d)); }); if (seen.has('leech')) { for (let i = 0; i < 5; i++) J.push(() => { AF_ART.finish(fxPic('splash', i, 0)); }); for (let i = 0; i < 4; i++) J.push(() => { AF_ART.finish(fxPic('drop', i, 0)); }); }
    return J; }
  function drop() { if (!LIST.length && !WAS.length) return; for (const L of [LIST, WAS]) { for (const m of L) { m.hdDraw = null; m.ownShade = false; m.hdUp = 0; } L.length = 0; } }
  function start(ctx) { CX = ctx; LMP = null; COAT = ctx.light === 'belfoundry' ? 1 : ctx.light === 'belstorm' ? 2 : ctx.light === 'belhall' ? 3 : 0; PIX.clear(); FXP.clear(); BYTES = 0; T1 = 0; WARM = 0; for (const k in BADT) delete BADT[k]; }
  function leave() { drop(); if (CX && CX.X.g.hdLit) CX.X.g.hdLit = CX.X.g.hdLit.filter(l => !LITS.includes(l)); LITS.length = 0; PIX.clear(); FXP.clear(); BYTES = 0; DEAD.length = FXL.length = DROPS.length = 0; CX = null; G.close(); }
  /* while the models are used the old sprites are neither warmed nor drawn: whoever still asks gets a blank (a kind whose picture failed: the old one) */
  if (typeof DunArt !== 'undefined' && DunArt.monSprite) { const M0 = DunArt.monSprite; DunArt.monSprite = function (type) { if (CX && TY[type] && !BADT[type] && on()) { if (!BLANK.cv) { BLANK.cv = document.createElement('canvas'); BLANK.cv.width = BLANK.cv.height = 1; } return BLANK; } return M0.apply(this, arguments); }; }
  HD.use('belfry', 'mons', { jobs, start, under, ground, over, leave });
  return { TY, ACT, on, get res() { return AF_ART.mres; }, body, roller, rollerPaint, pic, lamp, jobs, stats: () => ({ pictures: PIX.size, MB: +(BYTES / 1048576).toFixed(2), warm: WARM, res: Math.round(AF_ART.mres), few: few(), solved: G.ST.solved, solveMs: +(G.ST.ms / max(1, G.ST.solved)).toFixed(2), bad: Object.keys(BADT), list: LIST.length, dead: DEAD.length, fx: FXL.length }) };
})();
if (typeof window !== 'undefined') window.BEL_MONS = BEL_MONS;
