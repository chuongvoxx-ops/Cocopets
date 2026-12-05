/* ---------- (v479 TP) HubAir: Pocket Town's airborne layer from GPU-made pictures ----------
   The ambience 24c simulates (petals from the cherry trees, butterflies over the flower spots, chimney smoke and the cookpot's
   steam, embers and the hearth's glow for fire pets, the fountain's droplets, sparkle motes over the sanctuary and the lookout) is
   drawn here from pictures made once: cel-shaded puffs of cloud (three soft lobes with a lavender shadow side), curved petals,
   butterflies' wings at four openings of the flap in four colours (GLM, TP-MAT, the town's ink), and feathered glows and four-point
   sparkles laid 'lighter'. A frame of the air costs one drawImage a particle and no GL at all: the town's one live GPU pass is the
   ground's (24e), since water lies under the pets and the air over them. New: fireflies of soft green-gold light drifting over the
   glowing mushrooms, the hidden garden and the reeds (a fixed pool of 14, only where seen; 6 under Fewer effects).
   The pool sizes stay 24c's caps (petals 70, puffs 48, steam 24, drops 46, motes 26, embers 30, butterflies 5). Until the pictures
   are ready, and without WebGL, 24c's own 2D drawOver draws the air exactly as before. */
globalThis.HubAir = (() => {   /* (a global property, not a const: files loaded earlier may test it safely) */
  'use strict';
  const TAU = Math.PI * 2;
  const F = () => globalThis.HubFlora || null, GPU = () => globalThis.HubGPU || null;
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const PICS = new Map(); let resNow = 0, meshes = null; const all = [];
  const stats = { blits: 0, bakes: 0, flies: 0 };
  /* ---- the pictures ---- */
  function build() { if (meshes) return meshes; const q = lowFx() ? 0.75 : 1, B = () => GLM.builder(q), m = {};
    { const b = B(); b.ell([0, 0, 1.0], [1.0, 0.9, 0.9], 1271.4, { seg: 14, rings: 9 }); b.ell([-0.62, 0.15, 0.75], [0.72, 0.66, 0.62], 1271.4, { seg: 12, rings: 8 }); b.ell([0.58, 0.1, 0.8], [0.66, 0.6, 0.6], 1271.4, { seg: 12, rings: 8 }); b.ell([-0.2, 0.35, 1.5], [0.5, 0.45, 0.45], 1271.4, { seg: 10, rings: 6 }); m.puff = b.done(); }
    for (const [k, mt] of [['petalP', 1271.2], ['petalW', 1271.4]]) { const b = B(); b.surf((u, v) => { const a = (u - 0.5) * 2, w = (v - 0.5) * 2, r = Math.sqrt(Math.max(0, 1 - a * a)); return [a * 0.32, w * 0.2 * r, 0.06 * (a * a) + 0.05 * w * w]; }, 6, 4, () => mt, { flip: true }); m[k] = b.done(); }
    const WCOL = [1271.3, 1281.3, 1271.4, 1271.2];
    WCOL.forEach((mt, ci) => { for (let f = 0; f < 4; f++) { const open = [0.15, 0.43, 0.72, 1.0][f], ang = Math.acos(open), b = B();
        for (const sg of [-1, 1]) { const ca = Math.cos(ang), sa = Math.sin(ang), wing = (cx, cy, rx, ry) => b.surf((u, v) => { const a = u * TAU, x = cx + Math.cos(a) * rx * v, y = cy + Math.sin(a) * ry * v; return [sg * x * ca, y, x * sa]; }, 10, 2, () => mt, { flip: sg < 0 });
          wing(0.42, -0.15, 0.44, 0.32); wing(0.34, 0.24, 0.3, 0.22); }
        b.ell([0, 0, 0.02], [0.08, 0.34, 0.08], 1280.4, { seg: 6, rings: 4 }); m['fly' + ci + f] = b.done(); } });
    for (const k in m) all.push(m[k]); meshes = m; return m; }
  function pic(name, res, mk) { const key = 'air:' + name + '@' + res.toFixed(2); let P = PICS.get(key); if (P) return P; const G = GPU(); if (!G) return null;
    if (!G.queued(key)) G.bake(key, () => { const Fl = F(); if (!Fl || !Fl.glOn()) return true; let p = null; try { p = mk(build(), Fl, res); } catch (e) { p = null; } if (p) { PICS.set(key, p); G.pic(key, p.cv, () => PICS.delete(key)); } stats.bakes++; return true; }, { pri: 0.5 });
    return null; }
  /* a four-point sparkle (made once: a 2D drawing of light, laid 'lighter') */
  const SPK = new Map(); function sparkle(col) { let s = SPK.get(col); if (s) return s; s = document.createElement('canvas'); s.width = s.height = 48; const g = s.getContext('2d'), n = parseInt(col.slice(1), 16), rgb = `${n >> 16},${(n >> 8) & 255},${n & 255}`;
    const gr = g.createRadialGradient(24, 24, 0, 24, 24, 24); gr.addColorStop(0, `rgba(${rgb},0.9)`); gr.addColorStop(0.25, `rgba(${rgb},0.25)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, 48, 48);
    g.fillStyle = `rgba(255,255,255,0.95)`; g.beginPath(); g.moveTo(2, 24); g.quadraticCurveTo(24, 24, 24, 2); g.quadraticCurveTo(24, 24, 46, 24); g.quadraticCurveTo(24, 24, 24, 46); g.quadraticCurveTo(24, 24, 2, 24); g.fill(); SPK.set(col, s); return s; }
  function ready(res) { const need = ['puff', 'petalP', 'petalW']; let ok = true;
    for (const n of need) if (!pic(n, res, (m, Fl, r) => Fl.render([{ mesh: m[n], outline: false }], { res: r * (n === 'puff' ? 1.6 : 4), outline: 0 }))) ok = false;
    for (let ci = 0; ci < 4; ci++) for (let f = 0; f < 4; f++) if (!pic('fly' + ci + f, res, (m, Fl, r) => Fl.render([{ mesh: m['fly' + ci + f] }], { res: r * 4, outline: 0.35 }))) ok = false;
    return ok; }
  const P = (n, res) => PICS.get('air:' + n + '@' + res.toFixed(2));
  /* ---- fireflies: a fixed pool round the glowing spots in view ---- */
  const FF = []; for (let i = 0; i < 14; i++) FF.push({ on: false, x: 0, y: 0, ax: 0, ay: 0, t: 0, life: 0, ph: 0 });
  let ffSpots = null;
  function spots() { if (ffSpots) return ffSpots; const H = typeof HUB !== 'undefined' ? HUB : null, out = []; if (!H) return out;
    for (const p of H.props) if (p.kind === 'glowshrooms' || p.kind === 'flowerring') out.push([p.x, p.y]);
    for (const p of H.props) if (p.kind === 'reeds' || p.kind === 'lilypads') out.push([p.x, p.y - 10]);
    return (ffSpots = out); }
  function stepFlies(dt, cam, k, W, H, lift) { const n = lowFx() ? 6 : 14, vx0 = cam.x - W / 2 / k - 60, vx1 = cam.x + W / 2 / k + 60, vy0 = cam.y - H / 2 / k - 60, vy1 = cam.y + H / 2 / k + 60, S = spots().filter(s => s[0] > vx0 && s[0] < vx1 && s[1] > vy0 && s[1] < vy1);
    let live = 0; for (let i = 0; i < FF.length; i++) { const f = FF[i]; if (!f.on) continue; f.t += dt; f.x = f.ax + Math.sin(f.t * 0.5 + f.ph) * 26 + Math.sin(f.t * 1.3 + f.ph * 2) * 7; f.y = f.ay - 16 - Math.sin(f.t * 0.7 + f.ph) * 12; if (f.t > f.life || i >= n || f.x < vx0 || f.x > vx1) f.on = false; else live++; }
    if (S.length) for (let i = 0; i < n && live < Math.min(n, S.length * 3); i++) { const f = FF[i]; if (f.on) continue; const s = S[Math.floor(Math.random() * S.length)]; f.on = true; f.ax = s[0] + (Math.random() - 0.5) * 50; f.ay = s[1] - lift(s[0], s[1]) + (Math.random() - 0.5) * 20; f.t = 0; f.life = 5 + Math.random() * 6; f.ph = Math.random() * TAU; live++; }
    stats.flies = live; }
  /* ---- the draw (24c's drawOver, replaced): true when drawn here ---- */
  let lastT = 0;
  function draw(c, cam, k, W, H, t) {
    const Fl = F(), L = globalThis.HubLand; if (!Fl || !Fl.glOn() || !L || typeof L.air !== 'function') return false;
    const a0 = c.getTransform ? c.getTransform().a || 1 : 1, res = Math.round(k * Math.max(1, Math.min(3, a0)) * 20) / 20; resNow = res;
    if (!ready(res)) return false;
    const A = L.air(), lift = lv => (typeof L.lift === 'function' ? L.lift(lv || 0) : 0), sx = wx => (wx - cam.x) * k + W / 2, sy = wy => (wy - cam.y) * k + H / 2, G = GPU();
    const dt = Math.min(0.05, Math.max(0, t - lastT)); lastT = t;
    stepFlies(dt, cam, k, W, H, (x, y) => lift(typeof L.lvAt === 'function' ? L.lvAt(x, y) : 0));
    const blitS = (Pc, X, Y, sc, al, rot) => { const f = k / Pc.res * sc, w = Pc.cv.width * f, h = Pc.cv.height * f; if (al < 0.999) c.globalAlpha = al; if (rot) { c.save(); c.translate(X, Y); c.rotate(rot); c.drawImage(Pc.cv, -Pc.ax * f, -Pc.ay * f, w, h); c.restore(); } else c.drawImage(Pc.cv, X - Pc.ax * f, Y - Pc.ay * f, w, h); if (al < 0.999) c.globalAlpha = 1; stats.blits++; };
    c.save();
    // the hearth glow for fire pets, embers
    for (const q of A.pets) if (q.el === 'fire') { let best = null, bd = 170; for (const h of A.hearths()) { const d = Math.hypot(q.x - h.x, q.y - lift(q.lv) - h.y); if (d < bd) { bd = d; best = h; } } if (best && G) G.glow(c, sx(best.x), sy(best.y) + (best.kind === 'pot' ? 10 : 6) * k, (30 + Math.sin(t * 6) * 4) * k, '#FFAA44', 0.55); }
    if (G) for (const e of A.embers) { const u = e.t / e.life; G.glow(c, sx(e.x), sy(e.y), (3.2 - u * 1.6) * k, '#FFB347', 1 - u); }
    // smoke and steam: cel puffs of cloud
    const pf = P('puff', res);
    for (const arr of [A.puffs, A.steam]) for (const p of arr) { const u = p.t / p.life, al = (arr === A.puffs ? 0.5 : 0.55) * (u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85), X = sx(p.x), Y = sy(p.y); if (X < -60 || X > W + 60 || Y < -60 || al <= 0.01) continue;
      blitS(pf, X, Y + p.r * 0.9 * k, p.r / 10 * 1.15, al, 0); }
    // the fountain's droplets: small bright beads, their landing glints
    if (G && A.drops.length) { for (const d of A.drops) G.glow(c, sx(d.x), sy(d.y - d.z), 2.4 * k, '#EAF8FF', 0.85, 1 + Math.abs(d.vz) * 0.01); }
    // motes and fireflies: sparkles of light
    c.globalCompositeOperation = 'lighter';
    for (const m of A.motes) { const u = m.t / m.life, al = Math.sin(u * Math.PI) * (0.55 + 0.45 * Math.sin(m.t * 5 + m.ph)); if (al <= 0.03) continue; const r = m.s * k * 3.2 * (1 + 0.3 * Math.sin(m.t * 5 + m.ph)); c.globalAlpha = al; c.drawImage(sparkle(m.col), sx(m.x) - r, sy(m.y) - r, r * 2, r * 2); stats.blits++; }
    for (const f of FF) { if (!f.on) continue; const u = f.t / f.life, al = Math.min(1, Math.min(u, 1 - u) * 5) * (0.5 + 0.5 * Math.sin(f.t * 3.1 + f.ph)); if (al <= 0.03) continue; const X = sx(f.x), Y = sy(f.y);
      c.globalAlpha = al * 0.55; const g = G && G.glowPic('#C8F07A'); if (g) c.drawImage(g, X - 9 * k, Y - 9 * k, 18 * k, 18 * k); c.globalAlpha = al; c.drawImage(sparkle('#F4FFB0'), X - 2.6 * k, Y - 2.6 * k, 5.2 * k, 5.2 * k); stats.blits += 2; }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    // petals: curved pink and white petals tumbling
    const pP = P('petalP', res), pW = P('petalW', res);
    for (const p of A.petals) { const X = sx(p.x), Y = sy(p.y), al = p.rest ? 1 - p.rest / 2.5 : 1; if (X < -10 || X > W + 10 || Y < -10 || Y > H + 10) continue; blitS(p.col === '#FFF1F6' ? pW : pP, X, Y, p.s / 3.2, al, p.rot); }
    // butterflies: a shadow dot, then the wings at the flap's opening
    const FC = { '#FFE37A': 0, '#8FD3F4': 1, '#FFFFFF': 2, '#FF9BD2': 3 };
    for (const f of A.flies) { const X = sx(f.x), Y = sy(f.y), fl = Math.abs(Math.sin(f.t * 16 + f.ph)) * 0.85 + 0.15, fr = fl < 0.29 ? 0 : fl < 0.57 ? 1 : fl < 0.86 ? 2 : 3, Pf = P('fly' + (FC[f.col] || 0) + fr, res);
      c.fillStyle = 'rgba(20,30,20,.18)'; c.beginPath(); c.ellipse(X, sy(f.a.y - lift(f.a.lv)) + 2 * k, 3 * f.s * k, 1.2 * f.s * k, 0, 0, TAU); c.fill();
      if (Pf) blitS(Pf, X, Y, f.s * 1.05, 1, Math.sin(f.t * 0.9 + f.ph) * 0.3); }
    c.restore(); return true; }
  /* ---- wiring: replace 24c's drawOver (kept as the fallback) ---- */
  function wrap() { const L = globalThis.HubLand; if (!L || L._tpAir || typeof L.drawOver !== 'function') return; const d0 = L.drawOver;
    L.drawOver = function (c, cam, k, W, H, t) { let ok = false; try { ok = draw(c, cam, k, W, H, t); } catch (e) { ok = false; if (!wrap.err) { wrap.err = 1; try { console.warn('HubAir', e); } catch (e2) {} } } if (!ok) return d0.apply(this, arguments); };
    L._tpAir = true; }
  wrap();
  if (GPU()) { GPU().onWarm(() => { if (typeof hub !== 'undefined' && hub && F() && F().glOn()) ready(Math.round(hub.k * (hub.dpr || 1) * 20) / 20); }); GPU().onRelease(() => { PICS.clear(); if (typeof GLM !== 'undefined') for (const m of all) try { GLM.free(m); } catch (e) {} }); }
  return { draw, stats, pics: () => PICS.size, fireflies: () => FF.filter(f => f.on).length };
})();
