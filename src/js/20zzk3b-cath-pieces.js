/* ---------- v484 XE: the Cathedral of Uncreation's pieces on the GPU (Rift 12): the three boss arenas' floors and rims, the stand-in
   rings and the tells of the rift, the grass at the way in ----------
   THE ARENAS' FLOORS (FIEND_DEFS[id].paintGround, wrapped at run time; painted once per zoom into the fight's own cached picture):
     irix     the forecourt (R 18): polished black, three gold rings and a ring of ticks, four-point stars at the cardinal thresholds,
              the constellation inlaid north of its middle
     ulthess  the observatory disc (R 19): bone porcelain with gold-filled cracks, gold orbit rings crossing it, a ring of pearls
     orryg    the birth chamber (R 22): a plum court: the solid disc (R 17) under a paler inlaid field ringed with gold, and the
              four alcoves on the diagonals, each edged in gold
     each inside a coping of ivory edged with gold and a balustrade of small finials, the underside falling away into the dark.
     A boss's own paintGround may call CATH_PIECES.arenaFloor(c, id, A2) itself as its FIRST line (it returns true when the floor was
     painted: skip the plain disc, then draw fixed marks over it); when it does not, its own ground is painted as before and this
     file lays the land's grain, the rings and the rim over it (soft: the fight's marks under it stay readable).
   THE DEEP under the black and plum arenas: the stars far below their polish (XE-FX 1003), in the rift's one ground pass; inside
   Orryg (CATH_SKY 'inside'), fragments drifting up the screen toward the bright opening.
   THE RIFT'S OWN MARKS on the GPU (20zzk's CATH.hold rings and CATH.tell areas that are not the brood's, each stamped .gpu for the
   frame so its plain 2D is not drawn too): the stand-in rings (a dark veil, gold rings, the channel's arc filling, a mint rim when
   stood in, a flash) and the tells (KE-FX 902 / 903: an even glow over the true area, its edge lit, a band closing in as it
   nears; never a red disc, never a ticking number); symbols, order badges and labels after the pass in 2D (CATH.icon / badge / label).
   THE GRASS: the patch of ordinary grass floating upside down by the first stage's way in, its roots toward a star.
   Hooks: CATH_PROPS.onGround / onOver / beforeGround; FIEND_DEFS.irix / ulthess / orryg .paintGround. API (global CATH_PIECES). */
var CATH_PIECES = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, HAS_W = typeof window !== 'undefined';
  const A = typeof CATH_PROPS !== 'undefined' ? CATH_PROPS : null; if (!A) return {};
  const off = () => HAS_W && (window.__CATHP === 0 || window.__BELP === 0);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u;
  const PAL = A.PAL, { GOLD, GOLD_HI, MINT, MINT_HI, CORAL, CORAL_HI, IVORY_HI } = PAL;
  const STATS = { floors: 0, overlays: 0, deep: 0, holds: 0, tells: 0, grass: 0, motes: 0 };
  const SKY = () => (HAS_W && window.CATH_SKY) || null, K = () => (typeof CATH !== 'undefined' ? CATH : null);
  const FL = A.FIEND_L;

  /* ======================= the arenas' floors ======================= */
  // a line of inlaid gold: a darker bed, a bright thread along it
  function gold(c, w, path, a) { c.save(); c.globalAlpha *= a == null ? 1 : a; c.lineCap = 'round'; c.strokeStyle = '#6E5A34'; c.lineWidth = w * 1.5; path(); c.stroke(); c.strokeStyle = GOLD; c.lineWidth = w; path(); c.stroke(); c.strokeStyle = 'rgba(255,240,200,.75)'; c.lineWidth = w * 0.3; path(); c.stroke(); c.restore(); }
  const circ = (c, r) => () => { c.beginPath(); c.arc(0, 0, r, 0, TAU); };
  function star(c, x, y, s, col) { A.kitx.starP(c, x, y, s, col || '#C9AC6C', 'rgba(255,246,214,.9)'); }
  const ARN = id => { const C = K(); return (C && C.ARENAS && C.ARENAS[id]) || {}; };
  // the platform's outline (Orryg's: the disc and its four alcoves; the others: a disc)
  function outline(c, id, R, grow, add) { const D = ARN(id); grow = grow || 0; if (!add) c.beginPath(); if (id !== 'orryg' || !D.disc) { if (add) c.moveTo(R + grow, 0); c.arc(0, 0, R + grow, 0, TAU); c.closePath(); return; }
    const r0 = D.disc + grow, w = (D.alcoveW || 0.42) + grow / R * 0.6, al = (D.alcoves || [PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4]).slice().sort((p, q) => p - q);
    if (add) c.moveTo(Math.cos(al[0] - w) * (R + grow), Math.sin(al[0] - w) * (R + grow));
    for (let i = 0; i < al.length; i++) { const q = al[i], nx = al[(i + 1) % al.length] + (i + 1 === al.length ? TAU : 0); c.arc(0, 0, R + grow, q - w, q + w); c.arc(0, 0, r0, q + w, nx - w); } c.closePath(); }
  // (the platform's radius toward angle a: Orryg's disc between its alcoves, else R)
  const rAt = (id, R, a) => { const D = ARN(id); return id === 'orryg' && D.disc && !inAlc(D, a) ? D.disc : R; };
  // the coping and the balustrade round a platform, its underside falling into the dark (drawn before the floor: the floor covers its inner part)
  function rim(c, id, R) { const D = ARN(id), g = c.createRadialGradient(0, 0, R - 0.2, 0, 0, R + 1.35); g.addColorStop(0, 'rgba(26,20,44,.9)'); g.addColorStop(0.5, 'rgba(18,13,30,.55)'); g.addColorStop(1, 'rgba(8,6,14,0)'); c.fillStyle = g; outline(c, id, R, 1.35); c.fill();
    // (v484 XE takeover) THE ARCADED RIM: the platform's side face seen under its southern lip: ivory masonry pierced by a row of
    // round-headed arches (dark inside), a gold string course, the whole face falling away into the dark below
    { const hF = 0.95; c.save(); c.beginPath(); c.rect(-R - 3, -R - 3, R * 2 + 6, R * 2 + 6); outline(c, id, R, 0.04, true); c.clip('evenodd');
      c.save(); c.translate(0, hF); const g2 = c.createLinearGradient(0, R - hF, 0, R + hF * 1.1); g2.addColorStop(0, '#D9D1BA'); g2.addColorStop(0.55, '#9E94A8'); g2.addColorStop(1, 'rgba(40,30,60,0)'); c.fillStyle = g2; outline(c, id, R, 0.04); c.fill(); c.restore();
      const n = Math.round(R * TAU / 1.05); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, sa = Math.sin(a); if (sa < 0.12) continue; const r0 = rAt(id, R, a), x = Math.cos(a) * r0, y = Math.sin(a) * r0, w = Math.min(0.4, TAU * r0 / n * sa * 0.42), top = y + 0.32, bot = y + hF * 0.96;
        if (w < 0.07) continue; const gi = c.createLinearGradient(0, top, 0, bot); gi.addColorStop(0, 'rgba(58,40,82,.85)'); gi.addColorStop(1, 'rgba(20,14,34,.55)'); c.fillStyle = gi; c.beginPath(); c.moveTo(x - w / 2, bot); c.lineTo(x - w / 2, top + w / 2); c.arc(x, top + w / 2, w / 2, PI, 0); c.lineTo(x + w / 2, bot); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(247,243,228,.45)'; c.lineWidth = 0.03; c.beginPath(); c.arc(x, top + w / 2, w / 2 + 0.025, PI, 0); c.stroke(); }
      c.strokeStyle = 'rgba(184,154,96,.8)'; c.lineWidth = 0.05; c.save(); c.translate(0, 0.2); outline(c, id, R, 0.04); c.stroke(); c.restore(); c.restore(); }
    // the coping: ivory, a gold line inside and out
    c.save(); c.lineJoin = 'round'; c.strokeStyle = '#8E86A0'; c.lineWidth = 0.62; outline(c, id, R, 0.08); c.stroke(); c.strokeStyle = '#DAD3BB'; c.lineWidth = 0.5; outline(c, id, R, 0.06); c.stroke(); c.strokeStyle = IVORY_HI; c.lineWidth = 0.2; outline(c, id, R, -0.02); c.stroke();
    c.strokeStyle = GOLD; c.lineWidth = 0.07; outline(c, id, R, 0.3); c.stroke(); c.restore(); }
  const inAlc = (D, a) => (D.alcoves || []).some(q => { let da = a - q; while (da > PI) da -= TAU; while (da < -PI) da += TAU; return Math.abs(da) < (D.alcoveW || 0.42); });
  // the finials along the coping (after the floor): small ivory spires with gold tips, none at the four cardinal thresholds
  function finials(c, id, R) { const D = ARN(id), n = Math.round(R * 2.1); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, card = Math.abs(((a + PI / 4) % (PI / 2)) - PI / 4) < 0.16; if (card) continue; const r0 = id === 'orryg' && D.disc ? (inAlc(D, a) ? R : D.disc) : R, x = Math.cos(a) * (r0 + 0.12), y = Math.sin(a) * (r0 + 0.12);
      c.fillStyle = 'rgba(8,6,14,.4)'; c.beginPath(); c.ellipse(x + 0.06, y + 0.1, 0.2, 0.12, 0, 0, TAU); c.fill(); const g = c.createLinearGradient(x - 0.14, y, x + 0.14, y); g.addColorStop(0, IVORY_HI); g.addColorStop(1, '#9A93A6'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 0.13, y + 0.06); c.lineTo(x, y - 0.5); c.lineTo(x + 0.13, y + 0.06); c.closePath(); c.fill(); c.fillStyle = GOLD_HI; c.beginPath(); c.arc(x, y - 0.5, 0.045, 0, TAU); c.fill(); } }
  // the inlay of each floor (2D gold over the painted material)
  function inlay(c, id, R, soft) { const a0 = soft ? 0.7 : 1, D = ARN(id), w = 0.07;
    if (id === 'irix') { for (const q of [0.3, 0.62]) gold(c, w, circ(c, R * q), a0); gold(c, w * 0.7, circ(c, R * 0.655), a0 * 0.8); gold(c, w, circ(c, R * 0.93), a0);
      c.save(); c.globalAlpha = 0.8 * a0; c.strokeStyle = GOLD; c.lineWidth = 0.05; for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, r1 = R * (i % 6 ? 0.9 : 0.87); c.beginPath(); c.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); c.lineTo(Math.cos(a) * R * 0.93, Math.sin(a) * R * 0.93); c.stroke(); } c.restore();
      for (let i = 0; i < 4; i++) { const a = i * PI / 2; star(c, Math.cos(a) * R * 0.78, Math.sin(a) * R * 0.78, 0.7); } for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; star(c, Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62, 0.36); }
      A.kitx.constelP(c, 0, -R * 0.46, R * 0.15, '#C9AC6C'); }
    else if (id === 'ulthess') { for (const q of [0.34, 0.66, 0.95]) gold(c, w, circ(c, R * q), a0); for (const [cx, cy, rr] of [[-0.3, -0.1, 0.62], [0.32, 0.12, 0.56], [0.02, 0.36, 0.5]]) gold(c, w * 0.6, () => { c.beginPath(); c.arc(cx * R, cy * R, rr * R, 0, TAU); }, a0 * 0.55);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.26; c.fillStyle = '#17121F'; c.beginPath(); c.arc(Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66, 0.22, 0, TAU); c.fill(); c.fillStyle = 'rgba(156,240,222,.7)'; c.beginPath(); c.arc(Math.cos(a) * R * 0.66 - 0.05, Math.sin(a) * R * 0.66 - 0.06, 0.06, 0, TAU); c.fill(); }
      A.kitx.constelP(c, 0, -R * 0.5, R * 0.15, '#B89A60'); }
    else { const r0 = D.disc || R * 0.77; if (!soft) { c.save(); const g = c.createRadialGradient(0, 0, 0, 0, 0, r0); g.addColorStop(0, 'rgba(229,223,201,.2)'); g.addColorStop(0.7, 'rgba(200,170,210,.12)'); g.addColorStop(1, 'rgba(120,90,150,.03)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r0, 0, TAU); c.fill(); c.restore(); }
      for (const q of [0.24, 0.55, 0.59, 0.96]) gold(c, q === 0.59 ? w * 0.6 : w, circ(c, r0 * q), a0);
      c.save(); c.globalAlpha = 0.75 * a0; c.strokeStyle = GOLD; c.lineWidth = 0.05; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * r0 * 0.59, Math.sin(a) * r0 * 0.59); c.lineTo(Math.cos(a) * r0 * (i % 2 ? 0.7 : 0.96), Math.sin(a) * r0 * (i % 2 ? 0.7 : 0.96)); c.stroke(); } c.restore();
      for (let i = 0; i < 4; i++) { const a = i * PI / 2; star(c, Math.cos(a) * r0 * 0.78, Math.sin(a) * r0 * 0.78, 0.62); }
      for (const q of D.alcoves || []) { const m = (r0 + R) / 2; gold(c, w * 0.8, () => { c.beginPath(); c.arc(0, 0, m, q - 0.3, q + 0.3); }, a0 * 0.8); star(c, Math.cos(q) * m, Math.sin(q) * m, 0.4); }
      A.kitx.constelP(c, 0, -r0 * 0.4, r0 * 0.16, '#C9AC6C'); } }
  let FLOORED = null;
  function texPat(c, L) { const m = c.getTransform(), P = Math.max(8, Math.min(72, Math.round(Math.hypot(m.a, m.b)))), t = A.tex('grain:' + L, P); if (!t) return null; const pat = c.createPattern(t.cv, 'repeat'); if (!pat) return null; try { pat.setTransform(new DOMMatrix([1 / t.P, 0, 0, 1 / t.P, 0, 0])); } catch (e) { return null; } return pat; }
  // the whole floor: true when painted (a boss's paintGround calls it first, then draws its own fixed marks over it)
  function arenaFloor(c, id, A2) { if (off() || !FL[id] || !A2 || !(A2.R > 0)) return false; const L = FL[id], R = A2.R, pat = texPat(c, L); if (!pat) return false;
    c.save(); try { rim(c, id, R); outline(c, id, R); c.save(); c.clip(); c.fillStyle = pat; c.fillRect(-R - 1, -R - 1, R * 2 + 2, R * 2 + 2);
      // soft pools of far light in the polish, a darkening toward the rim
      for (const [x, y, r, col, a] of id === 'ulthess' ? [[-0.3, -0.35, 0.8, '255,250,236', 0.12], [0.4, 0.3, 0.6, '156,240,222', 0.07]] : id === 'irix' ? [[-0.25, -0.3, 0.75, '156,240,222', 0.06], [0.35, 0.35, 0.6, '230,204,142', 0.06]] : [[0, -0.2, 0.8, '229,138,135', 0.06], [0.3, 0.4, 0.5, '230,204,142', 0.05]]) { const g = c.createRadialGradient(x * R, y * R, 0, x * R, y * R, r * R); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2); }
      { const g = c.createRadialGradient(0, 0, R * 0.55, 0, 0, R * 1.02); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, id === 'ulthess' ? 'rgba(40,32,62,.26)' : 'rgba(4,3,8,.4)'); c.fillStyle = g; c.fillRect(-R - 1, -R - 1, R * 2 + 2, R * 2 + 2); }
      // (v484 XE takeover) the court reads as stone, not as space: Irix's black polish reflects the purple sky toward its far side and
      // shows its slabs' joints; Orryg's court is a pale rose marble lit from inside, as bright as play surfaces should be
      if (id === 'irix') { let g = c.createLinearGradient(0, -R, 0, R); g.addColorStop(0, 'rgba(150,104,176,.34)'); g.addColorStop(0.42, 'rgba(120,80,150,.1)'); g.addColorStop(0.75, 'rgba(229,138,135,.05)'); g.addColorStop(1, 'rgba(229,138,135,.12)'); c.fillStyle = g; c.fillRect(-R - 1, -R - 1, R * 2 + 2, R * 2 + 2);
        c.strokeStyle = 'rgba(190,170,210,.13)'; c.lineWidth = 0.04; for (let r = 2.2; r < R; r += 2.2) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } for (let r = 2.2, k = 0; r < R; r += 2.2, k++) { const n = Math.max(6, Math.round(r * 1.4)); for (let i = 0; i < n; i++) { const a = (i + (k % 2) * 0.5) / n * TAU; c.beginPath(); c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * (r + 2.2), Math.sin(a) * (r + 2.2)); c.stroke(); } } }
      else if (id === 'orryg') { const r0 = ARN(id).disc || R * 0.77; c.globalCompositeOperation = 'screen'; let g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, 'rgba(236,206,222,.62)'); g.addColorStop(0.55, 'rgba(196,150,190,.42)'); g.addColorStop(1, 'rgba(120,86,140,.28)'); c.fillStyle = g; c.fillRect(-R - 1, -R - 1, R * 2 + 2, R * 2 + 2); c.globalCompositeOperation = 'source-over';
        c.strokeStyle = 'rgba(255,240,246,.16)'; c.lineWidth = 0.035; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * r0 * 0.24, Math.sin(a) * r0 * 0.24); c.lineTo(Math.cos(a) * R, Math.sin(a) * R); c.stroke(); } }
      inlay(c, id, R, false); c.restore(); finials(c, id, R); } finally { c.restore(); } FLOORED = id; STATS.floors++; return true; }
  function wrapGround(id) { try { const D = typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS[id]; if (!D || D.__cathg || typeof D.paintGround !== 'function') return; D.__cathg = 1; const og = D.paintGround;
      D.paintGround = function (c, A2) { FLOORED = null; const S0 = SKY(); if (S0 && S0.arena && A2) S0.arena.cur = Object.assign(S0.arena.cur && S0.arena.cur.id === id ? S0.arena.cur : { id }, { R: A2.R, FX: A2.FX || (S0.arena.cur && S0.arena.cur.FX) || null });
        const r = og.apply(this, arguments); if (FLOORED === id || off()) return r;
        // (the boss painted its own ground: the land's grain, the inlay and the rim laid softly over it)
        try { const L = FL[id], R = A2.R, pat = texPat(c, L); if (!pat) return r; c.save(); try { outline(c, id, R); c.save(); c.clip(); c.fillStyle = pat; c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.55; c.fillRect(-R - 1, -R - 1, R * 2 + 2, R * 2 + 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; inlay(c, id, R, true); c.restore(); finials(c, id, R); } finally { c.restore(); } STATS.overlays++; } catch (e) {}
        return r; }; } catch (e) {} }
  function hookArena() { for (const id in FL) wrapGround(id); }
  if (typeof setTimeout === 'function') setTimeout(hookArena, 0);

  /* ======================= the rift's own marks on the GPU: stand-in rings and tells ======================= */
  const tellAnchor = p => { switch (p.shape) { case 'lane': return [p.x + Math.cos(p.a) * Math.min(p.len * 0.5, 1.4), p.y + Math.sin(p.a) * Math.min(p.len * 0.5, 1.4)]; case 'cone': return [p.x + Math.cos(p.a) * p.len * 0.55, p.y + Math.sin(p.a) * p.len * 0.55]; case 'sector': { const a = (p.a0 + p.a1) / 2, r = (p.r0 + p.r1) / 2; return [p.x + Math.cos(a) * r, p.y + Math.sin(a) * r]; } case 'ring': return [p.x, p.y - (p.r0 + p.r1) / 2]; default: return [p.x, p.y]; } };
  function marks(Q, X) { const C0 = K(); if (!C0 || !C0.ctx || (HAS_W && window.__CATH_MARKS === 0)) return 0; let C = null; try { C = C0.ctx(X); } catch (e) { return 0; } if (!C) return 0; const T = X.Tz(), W = X.W(), H = X.H(), fr = C.fr, LG = A.LBL_G; let n = 0;
    for (const h of C.holds || []) { if (h.gone || h.gpu === fr) continue; const Xs = X.sx(h.x), Ys = X.sy(h.y), R = h.r * T; if (Xs < -R * 2 || Xs > W + R * 2 || Ys < -R * 2 || Ys > H + R * 2) { h.gpu = fr; continue; }
      const col = h.col || MINT, sup = C0.suppressed ? !!C0.suppressed(h) : false, k = sup ? 0 : Math.max(h.hiK || 0, h.full ? 0.6 : 0, h.on ? 0.5 : 0), act = h.active !== false, sy = 0.86;
      Q.quad(905, Xs, Ys, R, 0, 0, R * sy, PAL.PLUM_D, 0.5, 1, 0, PI + 20);   // (a dark veil under it: it reads on ivory as on black)
      Q.quad(904, Xs, Ys, R, 0, 0, R * sy, GOLD, act ? 0.85 : 0.4, 1, 0.92, 0.03); Q.quad(904, Xs, Ys, R, 0, 0, R * sy, GOLD_HI, act ? 0.5 : 0.2, 1 + 2 * 12, 0.76, 0.045);
      if (h.need > 0 && h.charge > 0) Q.quad(904, Xs, Ys, R, 0, 0, R * sy, h.full ? GOLD_HI : col, 0.95, clamp(h.charge / h.need, 0, 1), 0.84, 0.06);
      if (k > 0.02) { Q.glow(Xs, Ys, R * 1.5, col, 0.3 * k, sy); Q.quad(905, Xs, Ys, R / 0.94, 0, 0, R * sy / 0.94, col, 0.9, k, 0, PI + 30); }
      if (h.flashT > 0) { const u = 1 - h.flashT / 0.45; Q.ring(Xs, Ys, R * (1 + u * 0.5), h.flashOk ? GOLD_HI : CORAL, 0.8 * (1 - u), R * 0.12, sy); }
      h.gpu = fr; n++; STATS.holds++;
      LG.push(c => { try { if (h.sym && C0.icon) C0.icon(c, h.sym, Xs, Ys, R * 0.8, sup ? 'rgba(160,150,130,.6)' : k > 0.3 ? MINT_HI : GOLD_HI); if (h.n != null && C0.badge) C0.badge(c, Xs + R * 0.86, Ys - R * 0.7, Math.max(14, T * 0.5), h.n);
          if (sup) { c.save(); c.setLineDash([T * 0.14, T * 0.12]); c.strokeStyle = 'rgba(247,189,182,.9)'; c.lineWidth = Math.max(1.5, T * 0.05); c.beginPath(); c.ellipse(Xs, Ys, R * 1.04, R * 0.9, 0, 0, TAU); c.stroke(); c.restore(); if (C0.label) C0.label(c, 'TETHERED', Xs, Ys - R - T * 0.12, Math.max(10, T * 0.24), CORAL_HI); }
          else if (h.label && C0.label && Math.hypot(X.me.x - h.x, X.me.y - h.y) < 5) C0.label(c, typeof h.label === 'function' ? h.label(h) : h.label, Xs, Ys + R + T * 0.34, Math.max(10, T * 0.26), IVORY_HI); } catch (e) {} }); }
    for (const p of C.tells || []) { if (p.done && !p.fired) continue; if (p.gpu === fr || p.by === 'brood') continue; const col = p.col || (C0.PAL && C0.PAL.TELL) || CORAL, soft = p.soft ? 0.55 : 1, Xs = X.sx(p.x), Ys = X.sy(p.y);
      const u = clamp(1 - p.t / Math.max(0.01, p.lead || 1), 0, 1), fired = !!p.fired, f = fired ? clamp((p.flashT || 0) / 0.32, 0, 1) : 0; if (fired && f <= 0) { p.gpu = fr; continue; }
      const q0 = fired ? f + 2 * 8 : u + 2 * 2, al = (fired ? 0.9 : 0.95) * soft, cc = fired ? IVORY_HI : col;
      if (p.shape === 'lane') { const ca = Math.cos(p.a), sa = Math.sin(p.a), hl = p.len / 2 * T, hw = p.w / 2 * T; Q.quad(903, Xs + ca * hl, Ys + sa * hl, ca * hl / 0.95, sa * hl / 0.95, -sa * hw / 0.9, ca * hw / 0.9, cc, al, q0, p.len / Math.max(0.1, p.w), 0); }
      else { let R = p.r1 * T, r0 = 0, hs = PI, a = 0; if (p.shape === 'ring') r0 = (p.r0 || 0) / p.r1; else if (p.shape === 'cone') { R = p.len * T; hs = p.spread; a = p.a; } else if (p.shape === 'sector') { r0 = (p.r0 || 0) / p.r1; hs = (p.a1 - p.a0) / 2; a = (p.a0 + p.a1) / 2; }
        const ca = Math.cos(a), sa = Math.sin(a), q = R / 0.94; Q.quad(902, Xs, Ys, ca * q, sa * q, -sa * q, ca * q, cc, al, q0, r0, hs); }
      p.gpu = fr; n++; STATS.tells++;
      if (p.n != null && !fired && C0.badge) { const an = tellAnchor(p), bx = X.sx(an[0]), by = X.sy(an[1]); LG.push(c => { try { (C0.orderGlow || C0.badge)(c, bx, by, Math.max(16, T * 0.56), p.n, p.n > 1 ? (C0.PAL && C0.PAL.ORDER) || GOLD_HI : CORAL_HI); /* v492 JB: a struck area's order by glow, no digit */ } catch (e) {} }); } }
    return n; }
  A.onGround.push(marks);

  /* ======================= the deep under the arenas; inside Orryg ======================= */
  const DEEP = { irix: [MINT_HI, 0.5, 0], orryg: [GOLD_HI, 0.3, 2] };   // (v484 XE takeover: fainter: the courts are stone first)
  function arenaLight(Q, X) { const S0 = SKY(), AR = S0 && S0.arena && S0.arena.cur, fid = X.F && X.F.fiend && X.F.fiend.id; if (!AR || !fid || AR.id !== fid || !AR.FX || !(AR.R > 0) || AR.x == null || off()) return 0; const D = DEEP[fid]; if (!D || (HAS_W && window.__CATH_DEEP === 0)) return 0;
    let sx, sy, T; try { sx = AR.FX.sx(AR.x); sy = AR.FX.sy(AR.y); T = AR.FX.sx(AR.x + 1) - sx; } catch (e) { return 0; } if (!(T > 0)) return 0; const W = X.W(), H = X.H(), camX = AR.x + (W / 2 - sx) / T, camY = AR.y + (H / 2 - sy) / T, f = A.DEEP_F, AD = ARN(fid), R = fid === 'orryg' && AD.disc ? AD.disc : AR.R;
    Q.quad(1003, sx, sy, R * T, 0, 0, R * T, D[0], D[1] * (A.lowFx() ? 0.7 : 1), Math.min(99, R) + 100 * D[2], AR.x - camX * (1 - f), AR.y - camY * (1 - f)); STATS.deep++; return 1; }
  A.onGround.push(arenaLight);
  function insideMotes(Q, X) { const S0 = SKY(), k = S0 ? S0.get('inside') : 0; if (k < 0.3 || A.lowFx() || A.stillFx()) return 0; const W = X.W(), H = X.H(), t = X.g ? X.g.t : 0; let n = 0;
    for (let i = 0; i < 9; i++) { const h1 = (i * 0.618034) % 1, h2 = (i * 0.754877) % 1, u = (h2 + t * (0.02 + 0.015 * h1)) % 1, x = lerp(W * (0.08 + 0.84 * h1), W * 0.7, u * 0.7), y = lerp(H * 0.95, H * 0.1, u); const rr = 2 + 3 * (1 - u); Q.quad(0, x, y, rr, 0, 0, rr, IVORY_HI, 0.22 * k * Math.sin(u * PI)); n++; } STATS.motes += n; return n; }
  A.onOver.push(insideMotes);

  /* ======================= the grass at the way in ======================= */
  let GR = null;
  function grassAt(X) { const S0 = SKY(), Lv = S0 && S0.LIVE; if (!Lv || Lv.X !== X || !(Lv.coffin || (Lv.coffin == null && Lv.stage === 0)) || !Lv.ent) return null;   /* (v485 YE: the coffin by its land, not its index) */ if (!GR || GR.X !== X) { const M = X.M, me = X.me; let gx = me.x + 2.2, gy = me.y - 1.6; const walk = (x, y) => { try { const g = M.G[Math.floor(y) * M.MW + Math.floor(x)]; return g === 1; } catch (e) { return false; } };
      for (const [dx, dy] of [[2.2, -1.6], [-2.2, -1.6], [2.4, 0.6], [-2.4, 0.6], [0, -2.6], [1.5, 1.8]]) if (M && M.G && walk(me.x + dx, me.y + dy)) { gx = me.x + dx; gy = me.y + dy; break; } GR = { X, x: gx, y: gy }; } return GR; }
  A.beforeGround.push((c, X) => { const g = grassAt(X); if (!g || off()) return; const T = X.Tz(), Xs = X.sx(g.x), Ys = X.sy(g.y); c.save(); c.translate(Xs, Ys); c.scale(1, 0.4); const gr = c.createRadialGradient(0, 0, 0, 0, 0, T * 0.8); gr.addColorStop(0, 'rgba(4,3,8,.4)'); gr.addColorStop(1, 'rgba(4,3,8,0)'); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, T * 0.8, 0, TAU); c.fill(); c.restore(); });
  A.onOver.push((Q, X) => { const g = grassAt(X); if (!g || off()) return 0; const S0 = SKY(), T = X.Tz(), t = X.g ? X.g.t : 0, bob = A.stillFx() ? 0 : Math.sin(t * 0.9) * T * 0.06, Xs = X.sx(g.x), Ys = X.sy(g.y) - T * 2.0 + bob, W = X.W(), H = X.H(); if (Xs < -T * 2 || Xs > W + T * 2 || Ys < -T * 3 || Ys > H + T * 2) return 0;
    A.LBL_O.push(c => { try { S0.grass(c, Xs, Ys, T * 0.62); } catch (e) {} }); const k = A.stillFx() ? 0.8 : 0.7 + 0.3 * Math.sin(t * 2.1); Q.glow(Xs, Ys - T * 1.0, T * 0.6, MINT, 0.3 * k); Q.star(Xs, Ys - T * 1.0, T * 0.26 * (0.85 + 0.25 * k), 0.95, '#FFF6E0'); STATS.grass++; return 2; });

  /* ======================= the studio sheet ======================= */
  async function studio(c, W, H, land, P) { c.fillStyle = '#05040A'; c.fillRect(0, 0, W, H); let x = 10; for (const id of ['irix', 'ulthess', 'orryg']) { const R = ARN(id).R || 18, k = Math.min(P, 480 / (2 * R + 3)); c.save(); c.translate(x + (R + 1.5) * k, 30 + (R + 1.5) * k); c.scale(k, k); const ok = arenaFloor(c, id, { R }); c.restore(); if (!ok) { c.fillStyle = '#fff'; c.fillText('no floor ' + id, x + 20, 40); } x += 495; }
    c.save(); c.translate(260, 560 + 240); c.scale(26, 26); c.beginPath(); c.rect(-9.5, -9, 19, 12); c.clip(); arenaFloor(c, land === 'orr' ? 'ulthess' : land === 'fun' ? 'orryg' : 'irix', { R: ARN(land === 'orr' ? 'ulthess' : land === 'fun' ? 'orryg' : 'irix').R || 18 }); c.restore(); }

  const API = { arenaFloor, rim, inlay, outline, rAt, marks, arenaLight, hookArena, studio, STATS, get floored() { return FLOORED; } };
  if (HAS_W) window.CATH_PIECES = API;
  return API;
})();
