/* ---------- AF_TRAILMARKS: the trail a fleeing mini-boss leaves, drawn, and read (AF-int; the data is 30h2, the director 30h) ----------
   30h2 says where every print, gate print and arrow of a trail lies and when it was laid, and draws nothing; the director's
   examine() says what a print tells. This file is the two pieces between them and the player, plain for pass 1 (Canvas 2D):
     draw      the laid samples in view, on the pet's own walk surface (a track on a bridge is never drawn on the ground under it):
               a dark-rimmed print in the species' own shape and colours every 4 m, its echo beside it, both sides of a gate, a pale
               arrow past every decision; a soft light runs along them from the oldest to the newest (still under reduced motion and
               Fewer effects). Read five times a second, drawn from that list.
     examine   beside the newest print of a trail whose maker the party has lost, the interact button (30j2) offers EXAMINE; the
               print then says in words where the beast went.
     arrival   the words for af:hunt:arrive when the beast is coming to the party's own district (the sound is 30k4's).
   made by the module `hunt` (30h), which hands on its drawGround, slow and start. */
const AF_TRAILMARKS = (X, H, made) => {
  const me = X.me, g = X.g, W = made.world || null, TAU = 6.2832, D = AF.D;
  const still = () => (typeof reduceMotion !== 'undefined' && !!reduceMotion) || (typeof st !== 'undefined' && !!st && !!st.lowFx);
  const zone = d => { const z = AF.district(d); return z ? z.name : ''; };
  let seen = [], off = null;
  /* may a sample be seen from where the pet stands: on its own floor, or the open ground where no other walk lies over it */
  const shows = p => { const fl = me.fl | 0; if (p.fl === fl) return true; if (p.fl !== 0 || !W || !W.surfaces) return false; return W.surfaces(p.x, p.y).length < 2; };
  function read() {
    seen = []; const T = X.Tz(), hw = X.W() / 2 / T + 1.5, hh = X.H() / 2 / T + 1.5, cx = X.cam ? X.cam.x : me.x, cy = X.cam ? X.cam.y : me.y, now = H.now();
    for (const t of H.state().tr) { const pts = H.trails.points(t, { now, box: [cx - hw, cy - hh, cx + hw, cy + hh] }).filter(shows); if (pts.length) seen.push({ S: AF_TRAILS.STYLE[t.sp], k: t.k, pts }); }
    seen.sort((a, b) => (a.k === 'yield' ? 0 : 1) - (b.k === 'yield' ? 0 : 1));      // (the loser's prints lie under the victor's)
  }
  /*<FA-props>*/ /* a print pressed into the ground: a dark hollow with its deepest part up and left, the thrown rim lit below it; then the species' own
     sign in it (moss in an ochre hoof, a pearl by an aqua scale, a chip, a petal). Facing +x, a unit about a tile; made once a colour */
  const press = (c, x, y, a, b, r, S) => { const e = (dx, dy, k, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + dx, y + dy, a * k, b * k, r || 0, 0, TAU); c.fill(); }; e(0.015, 0.03, 1.2, 'rgba(255,244,214,.55)'); e(0, 0, 1.12, 'rgba(30,18,10,.8)'); e(0.01, 0.012, 0.94, S.col); e(-0.012, -0.018, 0.72, 'rgba(24,14,8,.42)'); };
  const bead = (c, x, y, r, col) => { c.fillStyle = 'rgba(24,18,12,.75)'; c.beginPath(); c.arc(x, y + 0.012, r * 1.25, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.35, r * 0.34, 0, TAU); c.fill(); };
  const PRINT = {
    hoof(c, S) { press(c, 0, -0.13, 0.27, 0.105, 0.16, S); press(c, 0, 0.13, 0.27, 0.105, -0.16, S); for (const [x, y, r] of [[-0.35, 0.02, 0.06], [-0.41, -0.09, 0.04], [-0.3, 0.13, 0.035], [0.02, 0, 0.035]]) bead(c, x, y, r, S.col2); },
    scale(c, S) { for (const q of [-0.75, 0.75, -0.38, 0.38, 0]) press(c, 0.12 * Math.cos(q), 0.27 * Math.sin(q), 0.25, 0.085, q, S); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.02; for (const q of [-0.38, 0, 0.38]) { c.beginPath(); c.moveTo(-0.06, 0.2 * Math.sin(q)); c.lineTo(0.3, 0.36 * Math.sin(q)); c.stroke(); } bead(c, 0.42, 0, 0.075, S.col2); },
    any(c, S) { press(c, -0.06, 0, 0.17, 0.15, 0, S); for (const q of [-0.7, 0, 0.7]) press(c, 0.2 * Math.cos(q), 0.24 * Math.sin(q), 0.07, 0.06, q, S); bead(c, -0.34, 0, 0.055, S.col2); },
  };
  /*</FA-props>*/
  function draw(c) {
    if (!seen.length) return; const T = X.Tz(), calm = still(), k = calm ? -9 : (g.t * 0.45) % 1.25;
    for (const t of seen) { const f = PRINT[t.S.key] || PRINT.any;
      for (const p of t.pts) { const lit = Math.max(0, 1 - Math.abs(p.u - k) * 7), x = X.sx(p.x), y = X.sy(p.y);
        c.save(); c.translate(x, y);
        if (lit > 0 || calm) { c.globalAlpha = calm ? 0.16 : 0.12 + 0.34 * lit; c.fillStyle = t.S.col; c.beginPath(); c.arc(0, 0, T * 0.44, 0, TAU); c.fill(); }
        c.rotate(p.a); c.scale(T, T); c.globalAlpha = 0.95; c.strokeStyle = 'rgba(24,18,12,.75)'; c.lineWidth = 0.045; c.lineJoin = 'round';
        if (p.k === 2) { c.fillStyle = '#FFF6D0'; c.beginPath(); c.moveTo(0.5, 0); c.lineTo(-0.22, -0.36); c.lineTo(-0.02, 0); c.lineTo(-0.22, 0.36); c.closePath(); c.fill(); c.stroke(); }
        else { if (p.k === 1) c.scale(1.35, 1.35); c.translate(0, p.i % 2 ? 0.14 : -0.14); f(c, t.S); }
        c.restore(); } }
  }
  /* the newest print in reach of a beast the party has lost: { r, lp, a, d } or null */
  function fresh() { const now = H.now(), L = H.state().tr; let best = null;
    for (const r of L) { const a = H.actor(r.a); if (!a || a.seen || (a.state !== 'fleeing' && a.state !== 'yielding' && a.state !== 'hiding')) continue; const lp = H.trails.last(r, now); if (!lp || lp.fl !== (me.fl | 0)) continue; const d = Math.hypot(lp.x - me.x, lp.y - me.y); if (d <= H.C.EXAMINE && (!best || d < best.d)) best = { r, lp, a, d }; }
    return best; }
  function examine() { const f = fresh(); if (!f) return false; const was = f.a, e = H.examine({ x: me.x, y: me.y, fl: me.fl | 0 }); if (!e || !e.id) return false;
    const now = H.actor(e.id) || was, card = H.cards().find(q => q.id === e.id), cross = card && card.cross;
    /* (no more than the print tells: the crossing it leads to, as the map says it; never the end of the road) */
    const said = now.at ? 'It is close: ' + zone(now.at) : cross && !cross.done ? 'Its trail makes for ' + zone(cross.to) : 'Its trail goes on through ' + zone(now.d); try { X.banner(now.name.toUpperCase(), said, AF_TRAILS.STYLE[now.sp].col, 2.2); } catch (err) {} return true; }
  AF.on('af:hunt:arrive', e => { if (!e || e.sp == null || e.sp < 0 || !W || !W.where) return; if (W.where(me.x, me.y).d !== e.to) return; const z = AF.district(e.to), b = D.bosses[e.sp];
    try { X.banner('SOMETHING COMES', b.name + ' nears ' + z.arena, AF_TRAILS.STYLE[e.sp].col, 2.6); } catch (err) {} });
  /* the second flight is a slow one (30h HURT_K): said to whoever is there to run it down */
  AF.on('af:hunt:flee', e => { if (!e || !e.hurt || e.sp == null || e.sp < 0) return; const p = H.pos(e.id); if (!p || Math.hypot(p.x - me.x, p.y - me.y) > 16) return; try { X.banner(D.bosses[e.sp].name.toUpperCase() + ' IS LIMPING', 'Stay on it: it can be run down now', AF_TRAILS.STYLE[e.sp].col, 2.2); } catch (err) {} });
  return {
    start() { const hud = made.map && made.map.hud; if (hud && hud.offer) off = hud.offer({ id: 'print', kind: 'examine', label: 'Examine', can: () => { const f = fresh(); return f ? { d: f.d, ready: true, at: { x: f.lp.x, y: f.lp.y } } : false; }, act: examine }); },
    read, draw, fresh, examine, seen: () => seen,
    stop() { if (off) { off(); off = null; } seen = []; },
  };
};
