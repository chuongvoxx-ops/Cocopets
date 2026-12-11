/* ---------- (v484 XI) CATH_PASSAGE: the Passage rule's kit (Rift 12, the Cathedral of Uncreation) ----------
   The rule the twelfth rift teaches and the finale reuses: INSPECT the linked input and exit, ADJUST the link from a safe control,
   then SEND an incoming attack into a marked target. Four symbolic gates stand at a court's cardinal edges, always linked in PAIRS
   (a gate's partner): pairing 0 the opposite gates (N-S, E-W), 1 (N-E, S-W), 2 (N-W, S-E). A control pedestal steps the pairing
   (+1 / -1) when the pet stands still beside it for a moment (leaving lets its channel run down). Whatever enters a gate leaves by
   its partner, along the partner's facing, until it meets a target or the far rim.
   First used by Irix (20zzl1), then by Orryg (20zzl3); kept general for the last boss:
     const P = CATH_PASSAGE.make({ C, R, gates?, pair?, pedestals?, laneW?, hold?, settle? })
     P.gates / P.gate(id) / P.partner(id, pair?) / P.pair / P.setPair(i) / P.turn(dir, ped?) / P.locked / P.armed / P.onTurn
     P.lane(id, o) -> a FIEND telegraph shape (the lane INTO the court from a gate)
     P.route(src, entryId, targets, o) -> { entry, exit, inSeg, outSeg, impact: { x, y, key }, hit } ; P.solve(src, entryId, targets, want)
     P.show(key, pv) / P.hide(key) / P.fire(route, o): the previews and the travelling beam, drawn by the kit
     P.update(dt, me) ; P.busy() (a channel is running: resolve nothing unannounced on the control)
     P.drawGround / drawOver (plain 2D, complete) ; P.layGround / layOver (the GPU painter's recorder) ; P.draw(c, X, V) picks the path
     P.objs(H, X): the gates and pedestals as stage objects (depth sorted with the pet)
   Everything is a glow in the rift's palette (gold a route, mint a correct return, coral a harm): no red discs, no ticking digits; an
   order badge "1" / "2" only where a sequence is numbered. FGFX kinds XI-FX 1045..1052 (20k6h); the gates' and pedestals' models are
   GLM meshes in the XI-CATH-MAT materials, kept as pictures per zoom; without WebGL the plain 2D below draws it all. */
const CATH_PASSAGE = (() => {
  const TAU = Math.PI * 2, cl = (x, a, b) => x < (a == null ? 0 : a) ? (a == null ? 0 : a) : x > (b == null ? 1 : b) ? (b == null ? 1 : b) : x, sm = u => { u = cl(u); return u * u * (3 - 2 * u); }, lerp = (a, b, u) => a + (b - a) * u;
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const PAL = { IVORY: '#E5DFC9', IVORY_D: '#A89F88', PLUM: '#171222', PLUM_HI: '#3A2F4E', GOLD: '#B89A60', GOLD_HI: '#F2DDA0', GOLD_D: '#6E5A33', MINT: '#9CF0DE', MINT_HI: '#E4FFF8', CORAL: '#E58A87', CORAL_HI: '#FFC2B8', HOT: '#FFF6E0', WARM: '#FFC978' };
  const KIND = { LINE: 1045, LANE: 1046, SECTOR: 1047, RETICLE: 1048, SILL: 1049, SPILL: 1050, STAMP: 1051, PED: 1052 };
  // the pairings of four gates in ring order (N, E, S, W): each row maps a gate's index to its partner's
  const PAIRINGS = [[2, 3, 0, 1], [1, 0, 3, 2], [3, 2, 1, 0]];
  const calm = () => { try { return (typeof st !== 'undefined' && st && !!st.lowFx) || (typeof reduceMotion !== 'undefined' && !!reduceMotion); } catch (e) { return false; } };
  const rgba = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${cl(a)})`; };
  // the first place (t > eps) a ray meets a circle, or -1
  function rayCircle(px, py, dx, dy, cx, cy, r, far) { const ox = px - cx, oy = py - cy, b = ox * dx + oy * dy, c = ox * ox + oy * oy - r * r, h = b * b - c; if (h < 0) return -1; const s = Math.sqrt(h), t0 = -b - s, t1 = -b + s; return far ? (t1 > 1e-4 ? t1 : -1) : t0 > 1e-4 ? t0 : t1 > 1e-4 && c > 0 ? t1 : -1; }

  /* ---------- the gate symbols: XC's painter (CATH.icon) when it knows them, else these four ---------- */
  const SYM_OWN = {
    N(c, s) { c.beginPath(); c.moveTo(-0.62 * s, 0.6 * s); c.lineTo(-0.62 * s, -0.05 * s); c.quadraticCurveTo(-0.6 * s, -0.62 * s, 0, -0.82 * s); c.quadraticCurveTo(0.6 * s, -0.62 * s, 0.62 * s, -0.05 * s); c.lineTo(0.62 * s, 0.6 * s); c.stroke(); c.beginPath(); c.arc(0, 0.08 * s, 0.17 * s, 0, TAU); c.fill(); },   // (an arch over a star)
    E(c, s) { c.beginPath(); c.moveTo(-0.8 * s, 0); c.quadraticCurveTo(0, -0.72 * s, 0.8 * s, 0); c.quadraticCurveTo(0, 0.72 * s, -0.8 * s, 0); c.closePath(); c.stroke(); c.beginPath(); c.arc(0, 0, 0.22 * s, 0, TAU); c.fill(); },   // (an open eye)
    S(c, s) { c.beginPath(); c.moveTo(0, -0.8 * s); c.lineTo(0, 0.1 * s); c.moveTo(0, 0.1 * s); c.quadraticCurveTo(-0.1 * s, 0.6 * s, -0.6 * s, 0.75 * s); c.moveTo(0, 0.1 * s); c.quadraticCurveTo(0.1 * s, 0.6 * s, 0.6 * s, 0.75 * s); c.moveTo(0, 0.1 * s); c.lineTo(0, 0.8 * s); c.stroke(); c.beginPath(); c.arc(0, -0.62 * s, 0.17 * s, 0, TAU); c.fill(); },   // (a root under a seed)
    W(c, s) { c.beginPath(); for (let i = 0; i <= 20; i++) { const u = i / 20, x = (u * 2 - 1) * 0.8 * s, y = Math.sin(u * TAU * 1.5) * 0.3 * s - 0.22 * s; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.beginPath(); for (let i = 0; i <= 20; i++) { const u = i / 20, x = (u * 2 - 1) * 0.8 * s, y = Math.sin(u * TAU * 1.5) * 0.3 * s + 0.3 * s; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } };   // (two waves)
  // (XC's names for the four gate symbols, when its painter has them: CATH.GATE_ICON = { N, E, S, W } -> icon names)
  const ICON_NAME = sym => { try { return typeof CATH !== 'undefined' && CATH && CATH.icon && CATH.GATE_ICON ? CATH.GATE_ICON[sym] || null : null; } catch (e) { return null; } };
  function symbol(c, sym, x, y, s, col, a) { c.save(); c.globalAlpha *= a == null ? 1 : a;
    let done = false; try { const nm = ICON_NAME(sym); if (nm) { CATH.icon(c, nm, x, y, s, col, Math.max(1.6, s * 0.16)); done = true; } } catch (e) { done = false; }
    if (!done) { c.translate(x, y); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = Math.max(1.2, s * 0.17); c.lineCap = 'round'; c.lineJoin = 'round'; (SYM_OWN[sym] || SYM_OWN.N)(c, s); }
    c.restore(); }
  // an order badge: a small plum disc with a gold rim and the number (it marks sequence; it never counts down)
  function badge(c, x, y, s, n, col) { c.save(); c.beginPath(); c.arc(x, y, s, 0, TAU); c.fillStyle = rgba(PAL.PLUM, 0.82); c.fill(); c.lineWidth = Math.max(1.5, s * 0.16); c.strokeStyle = col || PAL.GOLD_HI; c.stroke();
    c.font = `900 ${Math.round(s * 1.25)}px ${typeof arcFont !== 'undefined' ? arcFont : 'sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = PAL.HOT; c.fillText(String(n), x, y + s * 0.06); c.restore(); }

  /* ---------- a passage set ---------- */
  function make(o) { o = o || {}; const C = o.C || { x: 0, y: 0 }, R = o.R || 18, gr = o.gateR == null ? R - 0.8 : o.gateR;
    const DEF = [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['W', -1, 0]];
    const gates = (o.gates || DEF.map(([id, dx, dy]) => ({ id, x: C.x + dx * gr, y: C.y + dy * gr, a: Math.atan2(-dy, -dx) }))).map((g, i) => Object.assign({ i, sym: g.id, lit: 0, mark: null, col: null, w: 4.4, h: 4.8 }, g));
    const peds = (o.pedestals || []).map((p, i) => Object.assign({ i, id: 'p' + i, dir: i % 2 ? -1 : 1, r: 0.85, ch: 0, cool: 0, glow: 0, turnT: 9 }, p));
    const P = { C, R, gates, peds, pair: o.pair || 0, locked: false, armed: false, onTurn: null, t: 0, pv: {}, beams: [], laneW: o.laneW || 5, hold: o.hold || 0.75, settle: o.settle == null ? 0.9 : o.settle, turnT: 9, turns: 0, PAL, KIND };
    P.gate = id => gates.find(g => g.id === id) || null;
    P.partner = (id, pair) => { const g = P.gate(id); return g ? gates[PAIRINGS[pair == null ? P.pair : pair][g.i]].id : null; };
    P.setPair = i => { P.pair = ((i % 3) + 3) % 3; P.turnT = 0; return P.pair; };
    P.turn = (dir, ped) => { if (P.locked) return P.pair; P.setPair(P.pair + (dir < 0 ? -1 : 1)); P.turns++; if (ped) ped.turnT = 0; if (P.onTurn) { try { P.onTurn(P, ped || null); } catch (e) { /* (the owner's) */ } } return P.pair; };
    // the lane into the court from a gate (a FIEND telegraph shape): from `from` tiles in front of it to the far rim (or o.len)
    P.lane = (id, q) => { q = q || {}; const g = P.gate(id), ca = Math.cos(g.a), sa = Math.sin(g.a), f = q.from || 0, x = g.x + ca * f, y = g.y + sa * f; let len = q.len; if (len == null) { const t = rayCircle(x, y, ca, sa, C.x, C.y, R, true); len = t > 0 ? t : R * 2; } return { shape: 'line', x, y, a: g.a, len, w: q.w || P.laneW, gate: id }; };
    // an attack's route: src -> the entry gate; out of its partner along the partner's facing (or toward q.aim) to the first target met, else the far rim
    P.route = (src, entryId, targets, q) => { q = q || {}; const E = P.gate(entryId), X = P.gate(P.partner(entryId, q.pair)); let dx = Math.cos(X.a), dy = Math.sin(X.a);
      if (q.aim) { const l = Math.hypot(q.aim.x - X.x, q.aim.y - X.y) || 1; dx = (q.aim.x - X.x) / l; dy = (q.aim.y - X.y) / l; }
      let best = -1, key = null; for (const T of targets || []) { if (T.n && dx * T.n[0] + dy * T.n[1] > -0.5) continue;   // (a target with a facing takes only what comes at its face)
        const t = rayCircle(X.x, X.y, dx, dy, T.x, T.y, T.r); if (t > 0 && (best < 0 || t < best)) { best = t; key = T.key; } }
      if (best < 0) { best = rayCircle(X.x, X.y, dx, dy, C.x, C.y, R, true); if (!(best > 0)) best = R * 2; }
      return { entry: E.id, exit: X.id, pair: q.pair == null ? P.pair : q.pair, inSeg: [src.x, src.y, E.x, E.y], outSeg: [X.x, X.y, X.x + dx * best, X.y + dy * best], a: Math.atan2(dy, dx), len: best, impact: { x: X.x + dx * best, y: X.y + dy * best, key }, hit: q.want != null ? key === q.want : key != null }; };
    P.solve = (src, entryId, targets, want, q) => { for (let i = 0; i < 3; i++) if (P.route(src, entryId, targets, Object.assign({}, q || {}, { pair: i })).impact.key === want) return i; return -1; };
    P.show = (key, pv) => { const old = P.pv[key]; P.pv[key] = Object.assign(old || { age: 0 }, pv); return P.pv[key]; };
    P.hide = key => { if (key == null) P.pv = {}; else delete P.pv[key]; };
    // the beam itself, travelling its route: a bright pulse src -> entry, then exit -> impact; q.onImpact(route) as it lands
    P.fire = (route, q) => { q = q || {}; const B = { route, t: 0, dur: q.dur || 0.5, col: q.col || PAL.GOLD_HI, col2: q.col2 || q.col || PAL.GOLD_HI, h: q.h || 0, h2: q.h2 == null ? q.h || 0 : q.h2, onImpact: q.onImpact || null, done: false, w: q.w || 0.5 }; P.beams.push(B); return B; };
    P.busy = () => peds.some(p => p.ch > 0.02);
    P.update = (dt, me) => { P.t += dt; P.turnT += dt;
      for (const g of gates) { g.mark = null; g.col = null; }
      for (const k in P.pv) { const pv = P.pv[k]; pv.age += dt; if (!pv.entry) continue; const E = P.gate(pv.entry), X = P.gate(P.partner(pv.entry)); if (E) { E.mark = 'in'; E.col = pv.col || PAL.GOLD_HI; } if (X) { X.mark = 'out'; X.col = pv.kind === 'beam' ? null : PAL.CORAL; } }
      for (const g of gates) g.lit += ((g.mark ? 1 : 0) - g.lit) * Math.min(1, dt * 6);
      for (const p of peds) { p.turnT += dt; p.cool = Math.max(0, p.cool - dt); p.glow += ((P.armed && !P.locked ? 1 : 0.12) - p.glow) * Math.min(1, dt * 5);
        const near = !!me && !me.dead && Math.hypot(me.x - p.x, me.y - p.y) < p.r + (me.r || 0.4) + 0.3, moving = !!me && Math.abs(me.vx || 0) + Math.abs(me.vy || 0) > 0.3; p.near = near;
        if (near && !moving && P.armed && !P.locked && p.cool <= 0) { p.ch += dt / P.hold; if (p.ch >= 1) { p.ch = 0; p.cool = P.settle; P.turn(p.dir, p); } }
        else p.ch = Math.max(0, p.ch - dt * 2.5); }
      for (let i = P.beams.length - 1; i >= 0; i--) { const B = P.beams[i]; B.t += dt; if (!B.done && B.t >= B.dur) { B.done = true; if (B.onImpact) { try { B.onImpact(B.route); } catch (e) { /* (the owner's) */ } } } if (B.t > B.dur + 0.45) P.beams.splice(i, 1); } };

    /* ---- where things are drawn ---- */
    // the link between two gates on the floor: straight through the centre for opposite gates, else bowed toward the centre
    function linkPts(a, b, n) { const ax = a.x + Math.cos(a.a) * 1.1, ay = a.y + Math.sin(a.a) * 1.1, bx = b.x + Math.cos(b.a) * 1.1, by = b.y + Math.sin(b.a) * 1.1, mx = (ax + bx) / 2, my = (ay + by) / 2, kx = lerp(mx, C.x, 0.72), ky = lerp(my, C.y, 0.72), out = [];
      for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; out.push([v * v * ax + 2 * u * v * kx + u * u * bx, v * v * ay + 2 * u * v * ky + u * u * by]); } return out; }
    const pairsNow = () => { const out = []; for (const g of gates) { const q = gates[PAIRINGS[P.pair][g.i]]; if (q.i > g.i) out.push([g, q]); } return out; };
    const pvList = () => { const L = []; for (const k in P.pv) { const pv = P.pv[k]; if (!pv.entry) continue; const src = typeof pv.src === 'function' ? pv.src() : pv.src, tg = typeof pv.targets === 'function' ? pv.targets() : pv.targets || []; if (!src) continue;
        const rt = P.route(src, pv.entry, pv.kind === 'beam' ? tg : [], { want: pv.want, aim: pv.aim }); L.push({ pv, src, rt, lane: P.lane(rt.exit, { w: pv.w, from: pv.from || 0.6, len: pv.len }) }); } return L; };
    const symAt = g => [g.x, g.y, g.h + 1.05];   // (the roundel over a gate's arch: x, y, height)

    /* ---- the GPU painter (the recorder's calls; px from V.sx / V.sy, a tile V.T) ---- */
    const seg = (Q, V, x0, y0, x1, y1, w, col, al, k, md, z0, z1) => { const X0 = V.sx(x0), Y0 = V.sy(y0) - (z0 || 0) * V.T, X1 = V.sx(x1), Y1 = V.sy(y1) - (z1 == null ? z0 || 0 : z1) * V.T, dx = (X1 - X0) / 2, dy = (Y1 - Y0) / 2, L = Math.hypot(dx, dy); if (L < 0.5) return 0; const hw = w * V.T / 2;
      Q.quad(KIND.LINE, X0 + dx, Y0 + dy, -dy / L * hw, dx / L * hw, dx, dy, col, al, k, L / hw, md + (calm() ? 10 : 0)); return 1; };
    const laneQ = (Q, V, Ln, col, al, u, md, n) => { const ca = Math.cos(Ln.a), sa = Math.sin(Ln.a), hl = Ln.len / 2 * V.T / 0.9, hw = Ln.w / 2 * V.T / 0.9; Q.quad(KIND.LANE, V.sx(Ln.x + ca * Ln.len / 2), V.sy(Ln.y + sa * Ln.len / 2), -sa * hw, ca * hw, ca * hl, sa * hl, col, al, u, Ln.len / Ln.w, (md || 0) + (calm() ? 10 : 0)); return 1; };
    P.laneQ = laneQ; P.segQ = seg;
    // a sector of a disc (centre x, y; radius r; axis a; half-spread sp): u 0..1 the tell, 1..2 the strike fading; md 0 harm, 1 its echo, 2 safe
    P.sectorQ = (Q, V, x, y, r, a, sp, col, al, u, md) => { const Rr = r * V.T / 0.95; Q.quad(KIND.SECTOR, V.sx(x), V.sy(y), Rr, 0, 0, Rr, col, al, u + 10 * (md || 0) + (calm() ? 100 : 0), a, sp); return 1; };
    P.reticleQ = (Q, V, x, y, r, col, al, md, k) => { const Rr = r * V.T; Q.quad(KIND.RETICLE, V.sx(x), V.sy(y), Rr, 0, 0, Rr * 0.72, col, al, md || 0, k == null ? 1 : k, calm() ? 1 : 0); return 1; };
    P.stampQ = (Q, V, x, y, r, col, al, age, seed) => { const Rr = r * V.T; Q.quad(KIND.STAMP, V.sx(x), V.sy(y), Rr, 0, 0, Rr * 0.8, col, al, age, seed || 0, 0); return 1; };
    P.layGround = (Q, V) => { let n = 0; const T = V.T, L = pvList(), tk = sm(1 - P.turnT / 0.7);
      // the links: an inlaid gold seam between partners, brighter where a preview uses it, flaring as the pairing turns
      for (const [a, b] of pairsNow()) { const pts = linkPts(a, b, a.i + 2 === b.i ? 1 : 7), hot = Math.max(a.lit, b.lit); for (let i = 0; i < pts.length - 1; i++) n += seg(Q, V, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 0.34 + 0.2 * hot, hot > 0.3 ? PAL.GOLD_HI : PAL.GOLD, 0.34 + 0.5 * hot + 0.5 * tk, P.t * 0.25, 1); }
      // the sills: light on the floor before each gate (gold: enters here; coral: comes out here)
      for (const g of gates) { const k = 0.3 + 0.7 * g.lit, col = g.mark === 'out' ? g.col || PAL.GOLD_HI : g.mark === 'in' ? PAL.GOLD_HI : PAL.GOLD, ca = Math.cos(g.a), sa = Math.sin(g.a), hw = g.w * 0.62 * T, hl = 1.5 * T;
        Q.quad(KIND.SILL, V.sx(g.x + ca * 1.25), V.sy(g.y + sa * 1.25), -sa * hw, ca * hw, ca * hl, sa * hl, col, k, g.mark === 'out' ? 1 : g.mark === 'in' ? 2 : 0, g.i, calm() ? 1 : 0); n++; }
      for (const it of L) { const pv = it.pv, rt = it.rt, k = pv.k == null ? 0.5 : pv.k, col = pv.col || PAL.GOLD_HI;
        if (pv.kind === 'beam') { const ok = rt.hit, oc = ok ? PAL.MINT : PAL.CORAL;
          n += seg(Q, V, rt.inSeg[0], rt.inSeg[1], rt.inSeg[2], rt.inSeg[3], 0.7, col, 0.5 + 0.45 * k, k, 0);
          n += seg(Q, V, rt.outSeg[0], rt.outSeg[1], rt.outSeg[2], rt.outSeg[3], 0.7, oc, 0.55 + 0.4 * k, k, 0);
          if (!ok && pv.missLane !== false) n += laneQ(Q, V, { x: rt.outSeg[0], y: rt.outSeg[1], a: rt.a, len: rt.len, w: pv.w || 2.2 }, PAL.CORAL, 0.55 + 0.4 * k, k * 0.999, 0);
          n += P.reticleQ(Q, V, rt.impact.x, rt.impact.y, 1.25, oc, 0.95, ok ? 1 : 0, k); }
        else if (pv.kind === 'run' || pv.kind === 'sweep') {
          n += seg(Q, V, rt.inSeg[0], rt.inSeg[1], rt.inSeg[2], rt.inSeg[3], pv.kind === 'run' ? 1.0 : 0.6, col, 0.4 + 0.35 * k, k, 0);
          if (pv.area && pv.area.shape === 'cone') n += P.sectorQ(Q, V, pv.area.x, pv.area.y, pv.area.len, pv.area.a, pv.area.spread, PAL.CORAL, 0.95, cl(k) * 0.999, 0);
          else n += laneQ(Q, V, pv.area || it.lane, PAL.CORAL, 0.95, cl(k) * 0.999, 0); } }
      // the pedestals' rings: which way each turns the links, the channel filling
      for (const p of peds) { const Rr = 1.5 * T; Q.quad(KIND.PED, V.sx(p.x), V.sy(p.y), Rr, 0, 0, Rr * 0.8, P.locked ? PAL.GOLD_D : PAL.GOLD_HI, 0.25 + 0.75 * p.glow, p.ch + (p.cool > 0 ? 0 : 0), p.dir, (P.locked ? 2 : P.armed ? 1 : 0) + (calm() ? 10 : 0)); n++; if (p.turnT < 0.6) { Q.ring(V.sx(p.x), V.sy(p.y), T * (0.6 + p.turnT * 3.2), PAL.MINT, (1 - p.turnT / 0.6) * 0.8, T * 0.22); n++; } }
      return n; };
    P.layOver = (Q, V) => { let n = 0; const T = V.T;
      for (const g of gates) { const s = symAt(g), k = 0.22 + 0.6 * g.lit; Q.glow(V.sx(s[0]), V.sy(s[1]) - s[2] * T, T * (1.5 + 0.7 * g.lit), g.mark === 'out' && g.col ? g.col : g.lit > 0.3 ? PAL.GOLD_HI : PAL.GOLD, k * 0.55); n++; }
      for (const p of peds) if (p.glow > 0.3) { Q.glow(V.sx(p.x), V.sy(p.y) - 1.25 * T, T * 0.9, PAL.MINT, 0.3 * p.glow + 0.5 * p.ch); n++; }
      // the beam in flight: a bright pulse along the way in, then along the way out
      for (const B of P.beams) { const rt = B.route, u = cl(B.t / B.dur), fade = B.t > B.dur ? cl(1 - (B.t - B.dur) / 0.45) : 1, a = cl(u * 2), b = cl(u * 2 - 1), E = P.gate(rt.entry), X = P.gate(rt.exit);
        n += seg(Q, V, rt.inSeg[0], rt.inSeg[1], lerp(rt.inSeg[0], rt.inSeg[2], a), lerp(rt.inSeg[1], rt.inSeg[3], a), B.w, B.col, fade * (b > 0 ? 0.6 : 1), 1, 2, B.h, lerp(B.h, 2.2, a));
        if (b > 0) { n += seg(Q, V, rt.outSeg[0], rt.outSeg[1], lerp(rt.outSeg[0], rt.outSeg[2], b), lerp(rt.outSeg[1], rt.outSeg[3], b), B.w, B.col2, fade, 1, 2, 2.2, lerp(2.2, B.h2, b)); Q.glow(V.sx(X.x), V.sy(X.y) - 2.2 * T, T * 2.4, B.col2, 0.7 * fade); n++; }
        Q.glow(V.sx(E.x), V.sy(E.y) - 2.2 * T, T * 2.4, B.col, 0.7 * fade * (1 - b)); n++;
        if (B.done) { const q = B.t - B.dur; Q.glow(V.sx(rt.impact.x), V.sy(rt.impact.y) - B.h2 * T, T * (2 + q * 5), B.col2, cl(1 - q / 0.45)); Q.ring(V.sx(rt.impact.x), V.sy(rt.impact.y) - B.h2 * T, T * (0.6 + q * 6), PAL.HOT, cl(1 - q / 0.45) * 0.8, T * 0.3); n += 2; } }
      return n; };
    // the words and marks the painter does not write: order badges, each gate's partner told beside it
    P.labels = (c, V) => { const T = V.T; for (const it of pvList()) { const pv = it.pv; if (pv.n == null) continue; const rt = it.rt, at = pv.kind === 'beam' ? [rt.impact.x, rt.impact.y - 1.5] : [it.lane.x + Math.cos(it.lane.a) * Math.min(4.5, it.lane.len / 2), it.lane.y + Math.sin(it.lane.a) * Math.min(4.5, it.lane.len / 2)]; if (typeof CATH !== 'undefined' && CATH.orderGlow) CATH.orderGlow(c, V.sx(at[0]), V.sy(at[1]), T * 1.04, pv.n, pv.kind === 'beam' ? PAL.GOLD_HI : PAL.CORAL_HI); /* v492 JB: a strike's order by glow, no digit */ else badge(c, V.sx(at[0]), V.sy(at[1]), T * 0.52, pv.n, pv.kind === 'beam' ? PAL.GOLD_HI : PAL.CORAL_HI); } };

    /* ---- the plain 2D drawing (no WebGL): everything the painter shows, as strokes and washes ---- */
    const path2 = (c, V, pts) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(V.sx(p[0]), V.sy(p[1])) : c.moveTo(V.sx(p[0]), V.sy(p[1]))); };
    function lane2D(c, V, Ln, col, k, dash) { const ca = Math.cos(Ln.a), sa = Math.sin(Ln.a), hw = Ln.w / 2, q = [[Ln.x - sa * hw, Ln.y + ca * hw], [Ln.x + sa * hw, Ln.y - ca * hw], [Ln.x + ca * Ln.len + sa * hw, Ln.y + sa * Ln.len - ca * hw], [Ln.x + ca * Ln.len - sa * hw, Ln.y + sa * Ln.len + ca * hw]];
      c.save(); path2(c, V, q); c.closePath(); c.fillStyle = rgba(col, 0.08 + 0.16 * cl(k)); c.fill(); c.strokeStyle = rgba(col, 0.55 + 0.4 * cl(k)); c.lineWidth = Math.max(2, V.T * 0.07); if (dash) c.setLineDash([V.T * 0.4, V.T * 0.3]); c.stroke();
      c.setLineDash([]); c.lineWidth = Math.max(1.5, V.T * 0.05); c.strokeStyle = rgba(col, 0.5); for (let d = 1.4; d < Ln.len - 0.6; d += 2.4) { const x = Ln.x + ca * d, y = Ln.y + sa * d; c.beginPath(); c.moveTo(V.sx(x - ca * 0.45 - sa * 0.6), V.sy(y - sa * 0.45 + ca * 0.6)); c.lineTo(V.sx(x), V.sy(y)); c.lineTo(V.sx(x - ca * 0.45 + sa * 0.6), V.sy(y - sa * 0.45 - ca * 0.6)); c.stroke(); } c.restore(); }
    P.lane2D = lane2D;
    P.sector2D = (c, V, x, y, r, a, sp, col, k, dash) => { c.save(); c.beginPath(); c.moveTo(V.sx(x), V.sy(y)); c.arc(V.sx(x), V.sy(y), r * V.T, a - sp, a + sp); c.closePath(); c.fillStyle = rgba(col, 0.07 + 0.15 * cl(k)); c.fill(); c.strokeStyle = rgba(col, 0.55 + 0.4 * cl(k)); c.lineWidth = Math.max(2, V.T * 0.07); if (dash) c.setLineDash([V.T * 0.4, V.T * 0.3]); c.stroke(); c.restore(); };
    function route2D(c, V, s, col, k) { c.save(); c.strokeStyle = rgba(col, 0.5 + 0.45 * cl(k)); c.lineWidth = Math.max(2, V.T * 0.1); c.setLineDash([V.T * 0.45, V.T * 0.3]); c.lineDashOffset = calm() ? 0 : -P.t * V.T * 1.6; c.beginPath(); c.moveTo(V.sx(s[0]), V.sy(s[1])); c.lineTo(V.sx(s[2]), V.sy(s[3])); c.stroke();
      const a = Math.atan2(s[3] - s[1], s[2] - s[0]), X = V.sx(s[2]), Y = V.sy(s[3]), h = V.T * 0.45; c.setLineDash([]); c.fillStyle = rgba(col, 0.9); c.beginPath(); c.moveTo(X, Y); c.lineTo(X - Math.cos(a - 0.45) * h, Y - Math.sin(a - 0.45) * h); c.lineTo(X - Math.cos(a + 0.45) * h, Y - Math.sin(a + 0.45) * h); c.closePath(); c.fill(); c.restore(); }
    P.drawGround = (c, V) => { const T = V.T, L = pvList();
      for (const [a, b] of pairsNow()) { const hot = Math.max(a.lit, b.lit); c.save(); path2(c, V, linkPts(a, b, 10)); c.strokeStyle = rgba(hot > 0.3 ? PAL.GOLD_HI : PAL.GOLD, 0.4 + 0.5 * hot); c.lineWidth = Math.max(2, T * (0.09 + 0.05 * hot)); c.stroke(); c.restore(); }
      for (const g of gates) { const col = g.mark === 'out' ? g.col || PAL.GOLD_HI : PAL.GOLD_HI; c.save(); c.translate(V.sx(g.x + Math.cos(g.a) * 0.9), V.sy(g.y + Math.sin(g.a) * 0.9)); c.rotate(g.a); c.beginPath(); c.ellipse(0, 0, T * 1.2, g.w * 0.5 * T, 0, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fillStyle = rgba(col, 0.1 + 0.25 * g.lit); c.fill(); c.strokeStyle = rgba(col, 0.35 + 0.6 * g.lit); c.lineWidth = Math.max(1.5, T * 0.06); c.stroke(); c.restore(); }
      for (const it of L) { const pv = it.pv, rt = it.rt, k = pv.k == null ? 0.5 : pv.k, col = pv.col || PAL.GOLD_HI;
        route2D(c, V, rt.inSeg, col, k);
        if (pv.kind === 'beam') { const ok = rt.hit, oc = ok ? PAL.MINT : PAL.CORAL; if (!ok && pv.missLane !== false) lane2D(c, V, { x: rt.outSeg[0], y: rt.outSeg[1], a: rt.a, len: rt.len, w: pv.w || 2.2 }, PAL.CORAL, k); route2D(c, V, rt.outSeg, oc, k);
          const X = V.sx(rt.impact.x), Y = V.sy(rt.impact.y); c.save(); c.strokeStyle = oc; c.lineWidth = Math.max(2, T * 0.09); c.beginPath(); c.ellipse(X, Y, T * 0.95, T * 0.68, 0, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(X, Y, T * 0.45, T * 0.32, 0, 0, TAU); c.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + (ok ? 0 : Math.PI / 4); c.beginPath(); c.moveTo(X + Math.cos(a) * T * 0.75, Y + Math.sin(a) * T * 0.54); c.lineTo(X + Math.cos(a) * T * 1.3, Y + Math.sin(a) * T * 0.94); c.stroke(); } c.restore(); }
        else if (pv.area && pv.area.shape === 'cone') P.sector2D(c, V, pv.area.x, pv.area.y, pv.area.len, pv.area.a, pv.area.spread, PAL.CORAL, k);
        else lane2D(c, V, pv.area || it.lane, PAL.CORAL, k); }
      for (const p of peds) { const X = V.sx(p.x), Y = V.sy(p.y), col = P.locked ? PAL.GOLD_D : PAL.GOLD_HI; c.save(); c.globalAlpha = 0.3 + 0.7 * p.glow; c.strokeStyle = col; c.lineWidth = Math.max(2, T * 0.07); c.beginPath(); c.ellipse(X, Y, T * 1.15, T * 0.9, 0, 0, TAU); c.stroke();
        // (which way it turns the links: an arc with an arrow head)
        const a0 = p.dir > 0 ? -2.4 : -0.74, a1 = p.dir > 0 ? -0.74 : -2.4; c.beginPath(); c.ellipse(X, Y, T * 1.45, T * 1.14, 0, Math.min(a0, a1), Math.max(a0, a1)); c.stroke(); const hx = X + Math.cos(a1) * T * 1.45, hy = Y + Math.sin(a1) * T * 1.14, ta = a1 + (p.dir > 0 ? Math.PI / 2 : -Math.PI / 2); c.fillStyle = col; c.beginPath(); c.moveTo(hx + Math.cos(ta) * T * 0.3, hy + Math.sin(ta) * T * 0.3); c.lineTo(hx + Math.cos(ta + 2.5) * T * 0.24, hy + Math.sin(ta + 2.5) * T * 0.24); c.lineTo(hx + Math.cos(ta - 2.5) * T * 0.24, hy + Math.sin(ta - 2.5) * T * 0.24); c.closePath(); c.fill();
        if (p.ch > 0.01) { c.strokeStyle = PAL.MINT; c.lineWidth = Math.max(3, T * 0.12); c.beginPath(); c.ellipse(X, Y, T * 1.15, T * 0.9, 0, -Math.PI / 2, -Math.PI / 2 + TAU * cl(p.ch)); c.stroke(); } c.restore(); } };
    P.drawOver = (c, V) => { const T = V.T; for (const B of P.beams) { const rt = B.route, u = cl(B.t / B.dur), fade = B.t > B.dur ? cl(1 - (B.t - B.dur) / 0.45) : 1, a = cl(u * 2), b = cl(u * 2 - 1); c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.globalAlpha = fade;
        const ln = (s, k, z0, z1, col) => { c.strokeStyle = col; c.lineWidth = Math.max(3, T * B.w * 0.6); c.beginPath(); c.moveTo(V.sx(s[0]), V.sy(s[1]) - z0 * T); c.lineTo(V.sx(lerp(s[0], s[2], k)), V.sy(lerp(s[1], s[3], k)) - z1 * T); c.stroke(); c.strokeStyle = PAL.HOT; c.lineWidth = Math.max(1.5, T * B.w * 0.2); c.stroke(); };
        ln(rt.inSeg, a, B.h, lerp(B.h, 2.2, a), B.col); if (b > 0) ln(rt.outSeg, b, 2.2, lerp(2.2, B.h2, b), B.col2); c.restore(); } };
    // the floor marks and the air through the rift's own passes when they run for this stage, else a pass of our own, else the plain 2D
    P.draw = (c, X, V, which) => { if (lay(c, 'passage', which, X, { P, V })) return true; (which === 'o' ? P.drawOver : P.drawGround)(c, V); return false; };

    /* ---- the gates and pedestals as stage objects (depth sorted with the pet) ---- */
    P.drawGate = (c, g, Xs, Ys, T, t) => { let gl = false; try { gl = GATE_GL.gate(c, g, Xs, Ys, T, P); } catch (e) { gl = false; } if (!gl) gate2D(c, g, Xs, Ys, T, P);
      // the symbol over the arch, and its partner's small beside it (the link, read at the gate itself)
      const sy0 = Ys - (g.h + 1.05) * T, sx0 = Xs, k = 0.55 + 0.45 * g.lit, col = g.mark === 'out' && g.col ? PAL.CORAL_HI : PAL.HOT;
      c.save(); c.beginPath(); c.arc(sx0, sy0, T * 0.84, 0, TAU); c.fillStyle = rgba(PAL.PLUM, 0.9); c.fill(); c.lineWidth = Math.max(1.5, T * 0.08); c.strokeStyle = rgba(g.lit > 0.3 ? PAL.GOLD_HI : PAL.GOLD, 0.95); c.stroke(); symbol(c, g.sym, sx0, sy0, T * 0.6, col, 0.75 + 0.25 * g.lit);
      const q = P.gate(P.partner(g.id)), px = sx0 + T * 1.05, py = sy0 + T * 0.55, tk = sm(1 - P.turnT / 0.7); c.beginPath(); c.arc(px, py, T * (0.4 + 0.1 * tk), 0, TAU); c.fillStyle = rgba(PAL.PLUM, 0.92); c.fill(); c.lineWidth = Math.max(1, T * 0.05); c.strokeStyle = rgba(tk > 0.05 ? PAL.MINT : PAL.GOLD, 0.9); c.stroke(); symbol(c, q.sym, px, py, T * 0.25, tk > 0.05 ? PAL.MINT_HI : PAL.GOLD_HI, 0.95); c.restore(); };
    P.drawPed = (c, p, Xs, Ys, T, t) => { let gl = false; try { gl = GATE_GL.ped(c, p, Xs, Ys, T, P); } catch (e) { gl = false; } if (!gl) ped2D(c, p, Xs, Ys, T, P); };
    P.objs = (H, X) => { for (const g of gates) g.obj = H.obj({ x: g.x, y: g.y + (Math.sin(g.a) < -0.5 ? 0.6 : 0), kind: 'cathgate', r: 0.1, h: g.h + 2, label: '', draw(c, Xs, Ys, T) { P.drawGate(c, g, X.sx(g.x), X.sy(g.y), T, P.t); } });
      for (const p of peds) p.obj = H.obj({ x: p.x, y: p.y, kind: 'cathped', r: 0.1, h: 2, label: '', draw(c, Xs, Ys, T) { P.drawPed(c, p, Xs, Ys, T, P.t); } }); return P; };
    return P; }

  /* ---------- the passes: XE's CATH_PROPS queues when live for this stage, else our own FGFX pass ---------- */
  const props = () => { try { return typeof CATH_PROPS !== 'undefined' && CATH_PROPS && CATH_PROPS.onGround && CATH_PROPS.onOver ? CATH_PROPS : null; } catch (e) { return null; } };
  const fg = () => { try { if (typeof window !== 'undefined' && window.__AUR_FX === 0) return null; const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  const LIVE = {};
  /* lay(c, key, 'g' | 'o', X, state, fn(Q, state) -> count): true when the painter took it (now, or in the rift's pass this frame) */
  function layWith(c, key, which, X, S, fn) { const Pp = props(); let q = false; try { q = !!(Pp && X && Pp.live && Pp.live(X)); } catch (e) { q = false; }
    const id = key + which;
    if (q) { const L = LIVE[id] || (LIVE[id] = { hook: null, S: null, fn: null }); L.fn = fn;
      if (!L.hook) L.hook = Q => { const S2 = L.S; if (!S2 || nowMs() - S2.ms > 300) return 0; try { return L.fn(Q, S2.S) || 0; } catch (e) { return 0; } };
      const arr = which === 'g' ? Pp.onGround : Pp.onOver; if (arr.indexOf(L.hook) < 0) arr.push(L.hook);
      L.S = { S, ms: nowMs() }; return true; }
    if (LIVE[id]) LIVE[id].S = null;
    const F = fg(); if (!F) return false; const Q = F.begin(c, null); try { fn(Q, S); } finally { F.flush(c); } return true; }
  const lay = (c, key, which, X, S) => layWith(c, key, which, X, S, which === 'o' ? (Q, s) => s.P.layOver(Q, s.V) : (Q, s) => s.P.layGround(Q, s.V));

  /* ---------- the gates and pedestals: plain 2D ---------- */
  function gate2D(c, g, Xs, Ys, T, P) { const side = Math.abs(Math.cos(g.a)) > 0.5, back = Math.sin(g.a) < -0.5, hw = (side ? 0.55 : g.w / 2) * T, h = g.h * T, pw = (side ? 0.55 : 0.5) * T, lw = Math.max(1.5, T * 0.06);
    c.save(); c.translate(Xs, Ys); c.lineJoin = 'round';
    // the opening: plum-black with a few stars (seen from behind: only a veil)
    if (!side) { c.beginPath(); c.moveTo(-hw + pw, 0); c.lineTo(-hw + pw, -h * 0.62); c.quadraticCurveTo(-hw + pw, -h * 0.98, 0, -h * 1.06); c.quadraticCurveTo(hw - pw, -h * 0.98, hw - pw, -h * 0.62); c.lineTo(hw - pw, 0); c.closePath(); c.fillStyle = back ? 'rgba(23,18,34,.35)' : '#0C0914'; c.fill();
      if (!back) { c.fillStyle = 'rgba(228,255,248,.8)'; for (let i = 0; i < 9; i++) { const x = (((i * 37) % 17) / 17 - 0.5) * (hw - pw) * 1.5, y = -h * (0.12 + ((i * 53) % 19) / 19 * 0.72); c.fillRect(x, y, Math.max(1, T * 0.05), Math.max(1, T * 0.05)); } const gr = c.createLinearGradient(0, -h * 0.3, 0, 0); gr.addColorStop(0, 'rgba(156,240,222,0)'); gr.addColorStop(1, rgba(g.mark === 'out' && g.col ? g.col : PAL.MINT, 0.12 + 0.3 * g.lit)); c.fillStyle = gr; c.fillRect(-hw + pw, -h * 0.3, (hw - pw) * 2, h * 0.3); } }
    // the pillars and the pointed arch
    const stone = c.createLinearGradient(-hw, 0, hw, 0); stone.addColorStop(0, back ? '#9A917C' : PAL.IVORY); stone.addColorStop(1, back ? '#6E6757' : PAL.IVORY_D); c.fillStyle = stone; c.strokeStyle = '#2A2233'; c.lineWidth = lw;
    for (const sd of side ? [0] : [-1, 1]) { const x = side ? -pw / 2 : sd * (hw - pw / 2) - pw / 2; c.fillRect(x, -h * 0.66, pw, h * 0.66); c.strokeRect(x, -h * 0.66, pw, h * 0.66); c.fillStyle = PAL.GOLD; c.fillRect(x - T * 0.05, -h * 0.68, pw + T * 0.1, T * 0.12); c.fillRect(x - T * 0.05, -T * 0.14, pw + T * 0.1, T * 0.14); c.fillStyle = stone; }
    c.beginPath(); if (side) { c.moveTo(-pw / 2, -h * 0.66); c.lineTo(0, -h * 1.22); c.lineTo(pw / 2, -h * 0.66); } else { c.moveTo(-hw, -h * 0.66); c.quadraticCurveTo(-hw, -h * 1.08, 0, -h * 1.24); c.quadraticCurveTo(hw, -h * 1.08, hw, -h * 0.66); c.lineTo(hw - pw, -h * 0.62); c.quadraticCurveTo(hw - pw, -h * 0.98, 0, -h * 1.06); c.quadraticCurveTo(-hw + pw, -h * 0.98, -hw + pw, -h * 0.62); } c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = PAL.GOLD; c.lineWidth = lw * 1.2; c.beginPath(); if (side) { c.moveTo(-pw / 2, -h * 0.66); c.lineTo(0, -h * 1.22); c.lineTo(pw / 2, -h * 0.66); } else { c.moveTo(-hw, -h * 0.66); c.quadraticCurveTo(-hw, -h * 1.08, 0, -h * 1.24); c.quadraticCurveTo(hw, -h * 1.08, hw, -h * 0.66); } c.stroke();
    c.restore(); }
  function ped2D(c, p, Xs, Ys, T, P) { c.save(); c.translate(Xs, Ys); c.lineJoin = 'round'; c.strokeStyle = '#2A2233'; c.lineWidth = Math.max(1.5, T * 0.05);
    c.fillStyle = PAL.GOLD_D; c.beginPath(); c.ellipse(0, 0, T * 0.62, T * 0.3, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = PAL.IVORY; c.beginPath(); c.moveTo(-T * 0.34, -T * 0.05); c.lineTo(-T * 0.24, -T * 1.0); c.lineTo(T * 0.24, -T * 1.0); c.lineTo(T * 0.34, -T * 0.05); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = PAL.GOLD; c.beginPath(); c.ellipse(0, -T * 1.05, T * 0.46, T * 0.2, 0, 0, TAU); c.fill(); c.stroke();
    // the dial on top: an arrow round it, the way it turns the links
    const a = p.turnT < 0.5 ? p.dir * (1 - p.turnT / 0.5) * 1.2 : 0, col = P.locked ? PAL.GOLD_D : p.glow > 0.5 ? PAL.MINT : PAL.IVORY_D; c.translate(0, -T * 1.12); c.scale(1, 0.45); c.rotate(a); c.strokeStyle = col; c.lineWidth = Math.max(2, T * 0.09); c.beginPath(); c.arc(0, 0, T * 0.27, p.dir > 0 ? 0.6 : Math.PI - 0.6, p.dir > 0 ? TAU - 0.9 : Math.PI + 0.9 - TAU, p.dir < 0); c.stroke();
    c.restore(); }
  // the gates' and pedestals' GPU pictures: set by the model file (20zzl1a: IRIX_GL.fixtures), which owns the meshes and materials
  const GATE_GL = { gate: () => false, ped: () => false };
  return { make, PAIRINGS, PAL, KIND, symbol, badge, rayCircle, lay: layWith, fg, props, calm, GATE_GL, rgba };
})();
