/* ---------- Anima portraits: a small painting for each of the thirteen ----------
   A sky and a place that belong to that Anima (a volcanic plain, a golden canyon, a moonlit lotus lake, the galaxy...),
   the creature drawn large and lit into it (a back-light bloom and god rays from behind, a contact shadow or a reflection
   in the water), drifting particles in front, then a colour grade, a vignette and a fine grain. Each painting grows
   grander with every Ascension. Cached, as a canvas and as an image. */
const AnimaPortrait = (() => {
  const T = AnimaArt.T, TAU = Math.PI * 2, { rgba, mix, sh, glow, star4, ringLight, bolt, flame, rose, coin } = T;
  const lin = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  const rad = (c, x, y, r, st) => { const g = c.createRadialGradient(x, y, 0, x, y, r); st.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  const add = (c, f) => { c.save(); c.globalCompositeOperation = 'lighter'; f(); c.restore(); };
  const blot = (c, x, y, r, col, a) => { if (r <= 0) return; c.globalAlpha = a; blitSized(c, glowSprite(col), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
  function sky(c, w, h, st) { c.fillStyle = lin(c, 0, 0, 0, h, st); c.fillRect(0, 0, w, h); }
  function stars(c, w, h, n, R, o) {
    o = o || {}; const y1 = (o.y1 == null ? 0.7 : o.y1) * h, u = w / 300;
    for (let i = 0; i < n; i++) { const x = R() * w, y = R() * y1, r = (0.35 + R() * R() * 1.5) * u * (o.s || 1), a = (0.25 + R() * 0.75) * (o.a || 1); c.globalAlpha = a; c.fillStyle = o.col || '#FFFFFF'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); if (r > 1.15 * u) star4(c, x, y, r * 0.8, o.glow || '#BFD8FF', a * 0.75); }
    c.globalAlpha = 1;
  }
  // soft coloured clouds of light (nebulae, glows on the horizon)
  function nebula(c, x, y, rx, ry, cols, n, R, a) { add(c, () => { for (let i = 0; i < n; i++) { const px = x + (R() - 0.5) * rx * 2, py = y + (R() - 0.5) * ry * 2, r = (0.3 + R() * 0.7) * Math.max(rx, ry) * 0.8; blot(c, px, py, r, cols[i % cols.length], a * (0.4 + R() * 0.6)); } }); }
  // a band of nebula along a line (the milky way)
  function band(c, x0, y0, x1, y1, wd, cols, n, R, a) { add(c, () => { for (let i = 0; i < n; i++) { const u = R(), px = x0 + (x1 - x0) * u + (R() - 0.5) * wd, py = y0 + (y1 - y0) * u + (R() - 0.5) * wd * 0.6, r = wd * (0.25 + R() * 0.5); blot(c, px, py, r, cols[i % cols.length], a * (0.4 + R() * 0.6)); } }); }
  // painted clouds: many soft puffs, lit on top
  function clouds(c, x0, x1, y, th, n, R, top, bot, a) {
    for (let i = 0; i < n; i++) { const cx = x0 + R() * (x1 - x0), cy = y + (R() - 0.5) * th, r = th * (0.45 + R() * 0.75); const g = c.createRadialGradient(cx - r * 0.15, cy - r * 0.5, r * 0.05, cx, cy, r); g.addColorStop(0, rgba(top, a)); g.addColorStop(0.55, rgba(mix(top, bot, 0.6), a * 0.85)); g.addColorStop(1, rgba(bot, 0)); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); }
  }
  // a mountain or cliff silhouette with a lit rim
  function ridge(c, w, base, amp, n, R, top, bot, o) {
    o = o || {}; const pts = [[-10, base]]; for (let i = 0; i <= n; i++) { const x = -10 + (w + 20) * i / n, y = base - amp * (0.25 + R() * 0.75) * (o.shape ? o.shape(x / w) : 1); pts.push([x, y]); if (i < n && o.jag) pts.push([x + (w + 20) / n * 0.5, y + amp * 0.2 * R()]); } pts.push([w + 10, base]);
    const path = () => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.lineTo(w + 10, (o.floor || base) + 400); c.lineTo(-10, (o.floor || base) + 400); c.closePath(); };
    path(); c.fillStyle = lin(c, 0, base - amp, 0, base + amp * 0.3, [[0, top], [1, bot]]); c.fill();
    if (o.rim) add(c, () => { c.strokeStyle = o.rim; c.lineJoin = 'round'; [[4, 0.15], [1.4, 0.7]].forEach(([lw, al]) => { c.globalAlpha = al * (o.rimA || 1); c.lineWidth = lw * w / 300; c.beginPath(); pts.slice(1, -1).forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }); });
    if (o.snow) { c.save(); path(); c.clip(); c.fillStyle = 'rgba(240,246,255,.85)'; pts.slice(1, -1).forEach(([x, y]) => { if (y < base - amp * 0.55) { c.beginPath(); c.moveTo(x - amp * 0.18, y + amp * 0.16); c.lineTo(x, y - 1); c.lineTo(x + amp * 0.16, y + amp * 0.14); c.closePath(); c.fill(); } }); c.restore(); }
    return pts;
  }
  function moon(c, x, y, r, R, o) {
    o = o || {}; add(c, () => { blot(c, x, y, r * 4, o.glow || '#BFD8FF', 0.4); blot(c, x, y, r * 2.2, '#FFFFFF', 0.35); });
    c.fillStyle = rad(c, x - r * 0.3, y - r * 0.3, r * 1.3, [[0, '#FFFFFF'], [0.55, o.col || '#E4ECFF'], [1, o.dk || '#9AA8D0']]); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); for (let i = 0; i < 14; i++) { const a = R() * TAU, d = R() * r * 0.85, cr = r * (0.06 + R() * 0.16), cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d; c.fillStyle = 'rgba(90,100,150,.22)'; c.beginPath(); c.arc(cx, cy, cr, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(cx - cr * 0.25, cy - cr * 0.25, cr * 0.6, 0, TAU); c.fill(); } c.restore();
  }
  function crescent(c, x, y, r, col, dk, gl) {
    add(c, () => { blot(c, x, y, r * 3.5, gl, 0.45); });
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.arc(x + r * 0.45, y - r * 0.22, r * 0.82, 0, TAU, true); c.fillStyle = rad(c, x - r * 0.4, y, r * 1.2, [[0, '#FFFFFF'], [0.6, col], [1, dk]]); c.fill('evenodd'); c.restore();
  }
  function sunDisc(c, x, y, r, col, o) {
    o = o || {}; add(c, () => { blot(c, x, y, r * 6, col, 0.3); blot(c, x, y, r * 3, col, 0.45); blot(c, x, y, r * 1.5, '#FFFFFF', 0.85); if (o.rays) for (let i = 0; i < o.rays; i++) { const a = i / o.rays * TAU + (o.rot || 0), L = r * (3 + (i % 2) * 2.5); c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = 0.35; blitSized(c, beamSprite(col), 0, -r * 0.35, L, r * 0.7); c.restore(); } });
  }
  // light shafts radiating from a point
  function rays(c, x, y, n, len, wd, col, a, R, a0, a1) { add(c, () => { for (let i = 0; i < n; i++) { const ang = a0 + (a1 - a0) * (n > 1 ? i / (n - 1) : 0.5) + (R() - 0.5) * 0.12, L = len * (0.55 + R() * 0.6), ww = wd * (0.4 + R() * 0.9); c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha = a * (0.4 + R() * 0.6); blitSized(c, beamSprite(col), 0, -ww / 2, L, ww); c.restore(); } }); }
  function waterSurface(c, w, y0, h, top, bot, R, o) {
    o = o || {}; c.fillStyle = lin(c, 0, y0, 0, h, [[0, top], [1, bot]]); c.fillRect(0, y0, w, h - y0);
    add(c, () => { const n = o.n || 70; for (let i = 0; i < n; i++) { const yy = y0 + Math.pow(R(), 1.6) * (h - y0), x = R() * w, L = (8 + R() * 30) * w / 300 * (0.4 + (yy - y0) / (h - y0)), a = (o.a || 0.35) * (0.3 + R() * 0.7) * (1 - (yy - y0) / (h - y0) * 0.6); c.globalAlpha = a; c.fillStyle = o.col || '#BFE6FF'; c.fillRect(x, yy, L, Math.max(0.7, w / 300 * (0.6 + R()))); }
      if (o.rx != null) for (let i = 0; i < 26; i++) { const yy = y0 + i / 26 * (h - y0), L = (14 + R() * 26) * w / 300 * (1 - i / 40); c.globalAlpha = 0.5 * (1 - i / 30); c.fillStyle = o.rcol || '#FFFFFF'; c.fillRect(o.rx - L / 2 + (R() - 0.5) * 8, yy, L, 1.2 * w / 300); } });
  }
  // particles drifting in front of everything
  function particles(c, w, h, n, R, kind, cols, o) {
    o = o || {}; const u = w / 300;
    for (let i = 0; i < n; i++) {
      const x = R() * w, y = (o.y0 || 0) * h + R() * h * ((o.y1 || 1) - (o.y0 || 0)), s = (0.6 + R() * 1.4) * u * (o.s || 1), col = cols[i % cols.length], near = R() < 0.18;
      if (kind === 'ember' || kind === 'mote') add(c, () => { blot(c, x, y, s * (near ? 7 : 4), col, near ? 0.5 : 0.7); blot(c, x, y, s * 1.2, '#FFFFFF', 0.85); if (kind === 'ember' && R() < 0.5) { c.globalAlpha = 0.35; c.strokeStyle = col; c.lineWidth = s * 0.8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * 6 * u, y + s * 8); c.stroke(); } });
      else if (kind === 'petal') { c.save(); c.translate(x, y); c.rotate(R() * TAU); c.globalAlpha = 0.85; c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, s * (near ? 5 : 3), s * (near ? 2.6 : 1.6), 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-s * 0.6, -s * 0.4, s * 1.3, s * 0.5, 0, 0, TAU); c.fill(); c.restore(); }
      else if (kind === 'bubble') { c.save(); c.globalAlpha = 0.75; c.strokeStyle = col; c.lineWidth = Math.max(0.6, s * 0.4); c.beginPath(); c.arc(x, y, s * (near ? 5 : 2.6), 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x - s, y - s, s * 0.7, 0, TAU); c.fill(); c.restore(); }
      else if (kind === 'spark') star4(c, x, y, s * (near ? 1.6 : 0.9), col, 0.5 + R() * 0.5);
      else if (kind === 'ash') { c.globalAlpha = 0.5; c.fillStyle = col; c.beginPath(); c.arc(x, y, s * 0.9, 0, TAU); c.fill(); c.globalAlpha = 1; }
      else if (kind === 'snow') add(c, () => blot(c, x, y, s * 3, col, 0.6));
      else if (kind === 'coin') { c.save(); c.translate(x, y); c.rotate(R() * TAU); c.scale(1, 0.3 + R() * 0.7); coin(c, 0, 0, s * (near ? 4 : 2.4)); c.restore(); add(c, () => star4(c, x + s, y - s, s * 0.6, '#FFF7C2', 0.7)); }
    }
    c.globalAlpha = 1;
  }
  function cracks(c, w, y0, h, n, R, col, a) { add(c, () => { for (let i = 0; i < n; i++) { let x = R() * w, y = y0 + R() * (h - y0); const pts = [[x, y]]; for (let j = 0; j < 5; j++) { x += (R() - 0.5) * 40 * w / 300; y += (R() - 0.3) * 10 * w / 300; pts.push([x, y]); } [[5, 0.12], [1.6, 0.8]].forEach(([lw, al]) => { c.globalAlpha = a * al; c.strokeStyle = col; c.lineWidth = lw * w / 300; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([px, py], j) => j ? c.lineTo(px, py) : c.moveTo(px, py)); c.stroke(); }); } }); }
  function rock(c, cx, top, wTop, wBot, hh, col, R, o) {
    o = o || {}; const pts = [[cx - wTop / 2, top], [cx - wTop * 0.2, top - hh * 0.05], [cx + wTop * 0.25, top - hh * 0.03], [cx + wTop / 2, top + hh * 0.04], [cx + wBot / 2, top + hh], [cx - wBot / 2, top + hh]];
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = lin(c, cx - wBot / 2, top, cx + wBot / 2, top + hh, [[0, sh(col, 0.35)], [0.45, col], [1, sh(col, -0.55)]]); c.fill();
    c.save(); c.clip(); c.strokeStyle = rgba(sh(col, -0.6), 0.5); c.lineWidth = 1.2 * wTop / 120; for (let i = 0; i < 9; i++) { const x = cx + (R() - 0.5) * wBot, y = top + R() * hh; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - 0.5) * wTop * 0.4, y + hh * (0.15 + R() * 0.25)); c.stroke(); }
    c.fillStyle = lin(c, 0, top - 4, 0, top + hh * 0.18, [[0, o.cap || rgba(sh(col, 0.5), 0.7)], [1, 'rgba(0,0,0,0)']]); c.fillRect(cx - wBot, top - 6, wBot * 2, hh * 0.2);
    c.restore();
  }
  function shadowAt(c, x, y, rx, a) { c.save(); c.translate(x, y); c.scale(1, 0.22); c.fillStyle = rad(c, 0, 0, rx, [[0, `rgba(5,2,12,${a})`], [1, 'rgba(5,2,12,0)']]); c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore(); }

  /* ---- the scenes: back() paints the place and returns where the creature stands; front() paints what drifts before it ---- */
  const SC = {
    // Samael: a burning plain under volcanoes, the sky full of embers
    // v435 SM: (the First Cataclysm) a violet-crimson cosmos over it: a nebula, a dark world rimmed in fire, at the last form a black sun eclipsed in a crimson corona
    aries: { back(c, w, h, k, R) {
        sky(c, w, h, [[0, '#0A0310'], [0.3, '#2A0A26'], [0.52, '#5A1022'], [0.68, '#8A2410'], [0.76, '#3A0A0A'], [1, '#0C0204']]);
        nebula(c, w * 0.6, h * 0.25, w * 0.6, h * 0.16, ['#7A2A8A', '#3A1060', '#C23A6A'], 16, R, 0.14 + k * 0.04);
        nebula(c, w * 0.5, h * 0.62, w * 0.75, h * 0.1, ['#FF5A2A', '#C2182E', '#FF9A3D'], 18, R, 0.22 + k * 0.08);
        stars(c, w, h, 60, R, { y1: 0.5, a: 0.55, glow: '#FFB0C8' });
        { const px = w * 0.08, py = h * 0.06, pr = w * 0.2; c.fillStyle = 'rgba(14,4,12,.92)'; c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill(); add(c, () => { c.strokeStyle = 'rgba(255,90,60,.55)'; c.lineWidth = Math.max(1, w / 220); c.beginPath(); c.arc(px, py, pr, -0.2, 1.75); c.stroke(); }); }
        if (k === 3) { const ex = w * 0.72, ey = h * 0.2, er = w * 0.07; add(c, () => { blot(c, ex, ey, er * 3, '#FF2A1E', 0.35); blot(c, ex, ey, er * 1.6, '#FF8A3D', 0.5); }); c.fillStyle = '#050104'; c.beginPath(); c.arc(ex, ey, er, 0, TAU); c.fill(); }
        for (let i = 0; i < 9; i++) { const x = R() * w, y = h * (0.15 + R() * 0.4), s = w * (0.12 + R() * 0.15); c.globalAlpha = 0.5; blitSized(c, puffSprite('rgba(20,6,8,'), x - s, y - s, s * 2, s * 2); } c.globalAlpha = 1;
        ridge(c, w, h * 0.74, h * 0.3, 6, R, '#140608', '#2A0A0A', { rim: '#FF6A2A', rimA: 0.8, shape: x => 0.6 + 0.4 * Math.sin(x * Math.PI * 2.2) });
        add(c, () => { blot(c, w * 0.3, h * 0.48, w * 0.25, '#FF6A2A', 0.35); blot(c, w * 0.78, h * 0.5, w * 0.2, '#FF3A2A', 0.3); });
        c.fillStyle = lin(c, 0, h * 0.74, 0, h, [[0, '#1E0A0C'], [1, '#060203']]); c.fillRect(0, h * 0.74, w, h * 0.26);
        cracks(c, w, h * 0.78, h, 7 + k * 3, R, '#FF5A2A', 0.8);
        if (k === 3) add(c, () => { for (let i = 0; i < 6; i++) { const x = w * (0.08 + R() * 0.84); flame(c, x, h * 0.78, 0, w * 0.025, h * (0.18 + R() * 0.2), (R() - 0.5) * 10, 'rgba(200,30,60,.7)', '#FF7A3D', 'rgba(255,236,150,0)'); } });
        return { fy: h * 0.88, light: '#FF7A3D', grade: ['#FF6A2A', 0.12] };
      }, front(c, w, h, k, R) { particles(c, w, h, 30 + k * 18, R, 'ember', ['#FFB066', '#FF5A3C', '#FFE37A'], { s: 1 }); particles(c, w, h, 16, R, 'ash', ['#5A4A50'], { s: 1.2 }); } },
    // v426 BL: Belial, the World Pillar: a storm-lit plain of broken ground, ruined colonnades on the horizon, stones and monoliths
    // hanging in the air round it, golden light breaking through the clouds behind
    taurus: { back(c, w, h, k, R) {
        sky(c, w, h, [[0, '#14100E'], [0.3, '#3A2E2A'], [0.55, '#7A6458'], [0.7, '#C9A27A'], [1, '#2A1E16']]);
        clouds(c, -30, w + 30, h * 0.2, h * 0.12, 22, R, '#8A7A70', '#2A2220', 0.75);
        add(c, () => { blot(c, w * 0.55, h * 0.42, w * 0.5, '#FFC24D', 0.22 + k * 0.05); blot(c, w * 0.55, h * 0.45, w * 0.22, '#FFE9A8', 0.18 + k * 0.04); });
        rays(c, w * 0.55, h * 0.3, 10, h * 0.7, w * 0.04, '#FFD38A', 0.05 + k * 0.025, R, Math.PI * 0.25, Math.PI * 0.75);
        clouds(c, -30, w + 30, h * 0.42, h * 0.08, 16, R, '#B8A090', '#4A3A32', 0.6);
        // ruined colonnades on the horizon
        for (const sd of [-1, 1]) { const x0 = sd < 0 ? w * 0.02 : w * 0.72, cw = w * 0.26; c.fillStyle = 'rgba(30,22,18,.85)'; for (let i = 0; i < 5; i++) { const cx = x0 + (i + 0.5) * cw / 5, ch = h * (0.08 + R() * 0.1); c.fillRect(cx - w * 0.009, h * 0.66 - ch, w * 0.018, ch); }
          c.fillRect(x0, h * 0.66 - h * 0.17, cw * 0.62, h * 0.014); }
        ridge(c, w, h * 0.7, h * 0.08, 9, R, '#3A2C24', '#1E1612', { jag: true, rim: '#FFC24D', rimA: 0.4 });
        c.fillStyle = lin(c, 0, h * 0.68, 0, h, [[0, '#5A4434'], [0.4, '#3A2A20'], [1, '#140E0A']]); c.fillRect(0, h * 0.68, w, h * 0.32);
        // the broken ground glowing along its cracks; boulders
        add(c, () => { c.strokeStyle = 'rgba(255,170,60,.55)'; c.lineWidth = Math.max(1, w / 260); for (let i = 0; i < 6 + k * 2; i++) { let x = w * (0.1 + R() * 0.8), y = h * (0.8 + R() * 0.15); c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (R() - 0.5) * w * 0.08; y += (R() - 0.3) * h * 0.02; c.lineTo(x, y); } c.stroke(); } });
        for (let i = 0; i < 7; i++) { const x = R() * w, y = h * (0.78 + R() * 0.2), s = w * (0.03 + R() * 0.05); rock(c, x, y, s * 1.2, s * 2, s * 0.8, '#4A3A30', R, {}); }
        // stones and monoliths hanging in the air round it
        for (let i = 0; i < 8 + k * 4; i++) { const x = w * (0.05 + R() * 0.9), y = h * (0.15 + R() * 0.45), s = w * (0.008 + R() * 0.016); c.fillStyle = '#2A201A'; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s, y); c.lineTo(x + s * 0.3, y + s * 1.1); c.lineTo(x - s, y + s * 0.2); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,200,120,.35)'; c.fillRect(x - s * 0.5, y - s * 0.5, s * 0.6, s * 0.3); }
        if (k >= 2) for (let i = 0; i < 2 + k; i++) { const x = w * (0.08 + (i % 2 ? 0.78 : 0) + R() * 0.12), y = h * (0.12 + R() * 0.25), mw = w * 0.022, mh = h * 0.07; c.fillStyle = '#16120E'; c.fillRect(x - mw / 2, y - mh / 2, mw, mh); c.fillStyle = '#E8B850'; c.fillRect(x - mw / 2, y - mh / 2, mw, mh * 0.06); c.fillRect(x - mw / 2, y + mh * 0.44, mw, mh * 0.06); add(c, () => blot(c, x, y, mw * 1.2, '#FFB347', 0.35)); }
        if (k === 3) add(c, () => { c.save(); c.translate(w * 0.5, h * 0.2); c.scale(1, 0.3); c.strokeStyle = 'rgba(255,205,110,.7)'; c.lineWidth = w * 0.006; c.beginPath(); c.arc(0, 0, w * 0.26, 0, TAU); c.stroke(); c.restore(); });
        return { fy: h * 0.88, light: '#FFC24D', grade: ['#FFB347', 0.1] };
      }, front(c, w, h, k, R) { particles(c, w, h, 22 + k * 10, R, 'mote', ['#FFE9A8', '#FFC24D'], { s: 0.7 }); particles(c, w, h, 14, R, 'ash', ['#5A4A40'], { s: 1.1 }); } },
    // v464 RZ-M: Raziel, the Twin Revelation: a world divided between two heavens: on Lux's side (left) a burning sky over volcanic
    // ruins, embers rising; on Umbra's (right) a cold starry night over frozen gothic ruins, snow falling; a stone dais between them,
    // molten cracks on one half and frost on the other, a mirror halo of each element in the sky behind
    gemini: { back(c, w, h, k, R) {
        sky(c, w, h, [[0, '#0A0408'], [0.35, '#2A0A0C'], [0.6, '#6A1E0C'], [0.78, '#B8501A'], [1, '#2A0C06']]);
        { const o = document.createElement('canvas'); o.width = c.canvas.width; o.height = c.canvas.height; const g = o.getContext('2d'); g.setTransform(c.getTransform());
          sky(g, w, h, [[0, '#02040E'], [0.35, '#081430'], [0.6, '#163060'], [0.78, '#4A80C0'], [1, '#0A1428']]); g.globalCompositeOperation = 'destination-in'; g.fillStyle = lin(g, w * 0.32, 0, w * 0.68, 0, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,1)']]); g.fillRect(0, 0, w, h);
          c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(o, 0, 0); c.restore(); }
        stars(c, w, h, 90, R, { y1: 0.6, a: 0.8, glow: '#CFE6FA' });
        nebula(c, w * 0.2, h * 0.35, w * 0.28, h * 0.22, ['#FF6A1E', '#C2280E', '#FFB347'], 14, R, 0.14 + k * 0.04);
        nebula(c, w * 0.8, h * 0.3, w * 0.28, h * 0.22, ['#2A6AD8', '#1A3A8A', '#8FDCFF'], 14, R, 0.14 + k * 0.04);
        // the two mirror halos in the sky behind (a gold ring with solar points, a pale ring with frost points)
        add(c, () => { [[0.27, '#FFB347', '#FFE2A0'], [0.73, '#6FC0FF', '#E0F6FF']].forEach(([fx, col, hi], j) => { const x = w * fx, y = h * 0.3, r = w * (0.17 + 0.02 * k); c.globalAlpha = 0.35 + 0.1 * k; c.strokeStyle = col; c.lineWidth = Math.max(1, w / 260);
          c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.globalAlpha *= 0.6; c.beginPath(); c.arc(x, y, r * 0.84, 0, TAU); c.stroke(); for (let i = 0; i < (j ? 8 : 12); i++) { const a = i / (j ? 8 : 12) * TAU, L = r * (i % 2 ? 0.08 : 0.18); c.beginPath(); c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a) * (r + L), y + Math.sin(a) * (r + L)); c.stroke(); } blot(c, x, y, r * 0.5, hi, 0.12); }); });
        // the ruins: broken gothic walls and spires, the left ones lit by fire, the right ones capped with snow
        ridge(c, w * 0.55, h * 0.72, h * 0.34, 7, R, '#12060A', '#1E0A08', { rim: '#FF7A2A', rimA: 0.85, jag: true, shape: x => 0.35 + 0.65 * Math.abs(Math.sin(x * 7.0)) });
        c.save(); c.translate(w * 0.45, 0); ridge(c, w * 0.55, h * 0.72, h * 0.36, 7, R, '#0A1020', '#101C34', { rim: '#8FDCFF', rimA: 0.7, jag: true, snow: true, shape: x => 0.35 + 0.65 * Math.abs(Math.sin(x * 6.3 + 1)) }); c.restore();
        add(c, () => { blot(c, w * 0.22, h * 0.6, w * 0.3, '#FF5A1E', 0.3); blot(c, w * 0.78, h * 0.58, w * 0.28, '#3FA8FF', 0.24); blot(c, w * 0.5, h * 0.62, w * 0.22, '#FFF4E0', 0.08 + k * 0.03); });
        c.fillStyle = lin(c, 0, h * 0.72, 0, h, [[0, '#1A0E10'], [1, '#05040A']]); c.fillRect(0, h * 0.72, w, h * 0.28);
        cracks(c, w * 0.48, h * 0.76, h, 6 + k * 2, R, '#FF6A2A', 0.75);
        add(c, () => { for (let i = 0; i < 10 + k * 4; i++) { const x = w * (0.55 + R() * 0.45), y = h * (0.75 + R() * 0.25), s = w * (0.03 + R() * 0.05); blot(c, x, y, s, '#BFE8FF', 0.18); } });
        // the platform
        const py = h * 0.86, prx = w * 0.3, pry = h * 0.05;
        c.save(); c.translate(w * 0.5, py); c.scale(1, pry / prx);
        c.fillStyle = rad(c, 0, 0, prx, [[0, '#3A3440'], [0.75, '#24202C'], [1, '#100C14']]); c.beginPath(); c.arc(0, 0, prx, 0, TAU); c.fill();   // (v464 RZ-M: a stone dais, gold on Lux's half, platinum on Umbra's)
        c.lineWidth = w * 0.01; c.strokeStyle = 'rgba(255,190,90,.9)'; c.beginPath(); c.arc(0, 0, prx * 0.95, Math.PI / 2, Math.PI * 1.5); c.stroke(); c.strokeStyle = 'rgba(200,230,255,.85)'; c.beginPath(); c.arc(0, 0, prx * 0.95, -Math.PI / 2, Math.PI / 2); c.stroke();
        c.lineWidth = w * 0.005; c.strokeStyle = 'rgba(255,140,60,.7)'; c.beginPath(); c.arc(0, 0, prx * 0.7, Math.PI / 2, Math.PI * 1.5); c.stroke(); c.strokeStyle = 'rgba(143,220,255,.7)'; c.beginPath(); c.arc(0, 0, prx * 0.7, -Math.PI / 2, Math.PI / 2); c.stroke();
        c.restore();
        return { fy: py, light: '#C88A6A', grade: ['#6A5A8A', 0.06] };
      }, front(c, w, h, k, R) { particles(c, w * 0.5, h, 14 + k * 6, R, 'ember', ['#FFB347', '#FF6A1E'], { y1: 0.9 }); c.save(); c.translate(w * 0.5, 0); particles(c, w * 0.5, h, 14 + k * 6, R, 'mote', ['#CFEFFF', '#8FDCFF'], { y1: 0.9 }); c.restore(); } },   // (v464 RZ-M: embers on Lux's side, snow on Umbra's)
    // v418 AB: Abaddon, the Eternal Moonlight: a still night sea under an enormous moon, ruined colonnades on the horizon, falling
    // threads of water lit sapphire, and rings of moonlight spreading on the water beneath the floating god
    cancer: { back(c, w, h, k, R) {
        sky(c, w, h, [[0, '#02040C'], [0.45, '#0A1434'], [0.64, '#1A2A58'], [1, '#03060E']]);
        nebula(c, w * 0.5, h * 0.3, w * 0.6, h * 0.18, ['#3A5AC8', '#6FA2FF', '#1E2B5C'], 14, R, 0.1 + k * 0.04);
        stars(c, w, h, 110, R, { y1: 0.62, glow: '#BFD8FF' });
        moon(c, w * (0.3 + k * 0.03), h * 0.3, w * (0.26 + k * 0.03), R, { glow: '#9FB8FF', col: '#E2E8F8', dk: '#8A98C4' });
        // ruined colonnades on the far shore
        for (const sd of [-1, 1]) { const x0 = sd < 0 ? 0 : w * 0.78, cw = w * 0.22; c.fillStyle = 'rgba(8,12,30,.92)'; for (let i = 0; i < 4; i++) { const cx = x0 + (i + 0.5) * cw / 4, ch = h * (0.12 + R() * 0.12); c.fillRect(cx - w * 0.008, h * 0.64 - ch, w * 0.016, ch); }
          c.beginPath(); c.moveTo(x0, h * 0.64 - h * 0.2); c.lineTo(x0 + cw, h * 0.64 - h * 0.17); c.lineTo(x0 + cw, h * 0.64 - h * 0.15); c.lineTo(x0, h * 0.64 - h * 0.18); c.fill(); }
        clouds(c, -20, w + 20, h * 0.52, h * 0.05, 12, R, '#3A4A80', '#0A1020', 0.5);
        if (k >= 2) add(c, () => { for (let i = 0; i < 4 + k * 2; i++) { const x = w * (0.12 + R() * 0.76), y0 = h * (0.1 + R() * 0.2); c.globalAlpha = 0.18 + R() * 0.2; c.fillStyle = lin(c, 0, y0, 0, h * 0.66, [[0, 'rgba(111,162,255,0)'], [0.5, '#6FA2FF'], [1, 'rgba(191,216,255,0.9)']]); c.fillRect(x - w * 0.003, y0, w * 0.006, h * 0.66 - y0); } });
        waterSurface(c, w, h * 0.64, h, '#0E2048', '#02050E', R, { n: 110, col: '#9FC4FF', a: 0.32, rx: w * 0.5, rcol: '#DDE8FF' });
        add(c, () => { c.save(); c.translate(w * 0.5, h * 0.8); c.scale(1, 0.22); for (let i = 0; i < 5 + k; i++) { c.globalAlpha = 0.45 - i * 0.05; c.strokeStyle = i % 2 ? '#6FA2FF' : '#BFD8FF'; c.lineWidth = 1.6 * w / 300; c.beginPath(); c.arc(0, 0, w * (0.08 + i * 0.07), 0, TAU); c.stroke(); } c.restore(); });
        return { fy: h * 0.8, light: '#9FB8FF', reflect: 0.3, float: true, grade: ['#3A6AFF', 0.12] };
      }, front(c, w, h, k, R) { particles(c, w, h, 14 + k * 8, R, 'mote', ['#8FB8FF', '#DDE8FF'], { y0: 0.4, s: 0.8 }); } },
    // (v613 MI) Michael, The Crown of Heaven: a celestial thunderstorm over ruined heavenly spires, the storm's eye lit gold, golden
    // lightning branching down to a dark mirror floor (no warm dawn, no pink: Thunder is gold)
    leo: { back(c, w, h, k, R) {
        sky(c, w, h, [[0, '#07060A'], [0.35, '#1C1810'], [0.6, '#4A3A16'], [0.7, '#1A140A'], [1, '#050403']]);
        add(c, () => { blot(c, w * 0.5, h * 0.3, w * 0.55, '#FFD447', 0.28 + k * 0.05); blot(c, w * 0.5, h * 0.3, w * 0.18, '#FFF4C8', 0.4); });
        for (let i = 0; i < 18; i++) { const x = R() * w, y = h * (0.02 + R() * 0.42), s = w * (0.14 + R() * 0.2); c.globalAlpha = 0.6; blitSized(c, puffSprite('rgba(18,14,8,'), x - s, y - s * 0.55, s * 2, s * 1.1); } c.globalAlpha = 1;
        rays(c, w * 0.5, h * 0.3, 12, h * 0.7, w * 0.035, '#FFE7A0', 0.05 + k * 0.025, R, 0, TAU);
        ridge(c, w, h * 0.7, h * 0.16, 6, R, '#2A2416', '#0E0B06', { rim: '#FFD447', rimA: 0.45 });
        for (const x of [0.16, 0.84, 0.3, 0.7]) { const bw = w * (x === 0.16 || x === 0.84 ? 0.05 : 0.03), bh = h * (x === 0.16 || x === 0.84 ? 0.3 : 0.2); c.fillStyle = '#1A160E'; c.fillRect(w * x - bw / 2, h * 0.7 - bh, bw, bh); c.beginPath(); c.moveTo(w * x - bw * 0.7, h * 0.7 - bh); c.lineTo(w * x, h * 0.7 - bh - bw * 1.4); c.lineTo(w * x + bw * 0.7, h * 0.7 - bh); c.fill(); add(c, () => blot(c, w * x, h * 0.7 - bh * 0.6, bw * 1.4, '#FFD447', 0.25)); }
        const s0 = Math.floor(R() * 99); for (let i = 0; i < 2 + k; i++) bolt(c, w * (0.1 + R() * 0.8), 0, w * (0.1 + R() * 0.8), h * 0.72, s0 + i * 7, '#FFE27A', 26 * w / 300);
        waterSurface(c, w, h * 0.72, h, '#2A2210', '#050403', R, { n: 80, col: '#FFE27A', a: 0.3, rx: w * 0.5, rcol: '#FFF4C8' });
        add(c, () => { c.save(); c.translate(w * 0.5, h * 0.84); c.scale(1, 0.22); for (let i = 0; i < 3 + k; i++) { c.globalAlpha = 0.5 - i * 0.07; c.strokeStyle = i % 2 ? '#FFD447' : '#FFF0B0'; c.lineWidth = 1.6 * w / 300; c.beginPath(); c.arc(0, 0, w * (0.16 + i * 0.07), 0, TAU); c.stroke(); } c.restore(); });
        return { fy: h * 0.84, light: '#FFD447', reflect: 0.25, grade: ['#FFC23A', 0.1] };
      }, front(c, w, h, k, R) { particles(c, w, h, 16 + k * 8, R, 'mote', ['#FFFFFF', '#FFE27A'], { s: 0.8 }); } },
    // (v475 GM) Gabriel, The Sacred Oracle: Eden reborn in pink light: a rose-gold sky, a great heart of light behind, golden
    // cathedral arches shaped like hearts, waterfalls of light into a still pink lake, roses and lilies, drifting petals
    virgo: { back(c, w, h, k, R) {
        sky(c, w, h, [[0, '#2A0C24'], [0.4, '#7A2A62'], [0.66, '#F2A2C8'], [0.72, '#B0487E'], [1, '#2A0A22']]);
        stars(c, w, h, 30, R, { y1: 0.4 });
        add(c, () => { blot(c, w * 0.5, h * 0.4, w * 0.5, '#FF9BD2', 0.35 + k * 0.06); blot(c, w * 0.5, h * 0.42, w * 0.2, '#FFF0FA', 0.35); });
        const hpath = (cx, cy, r) => { c.beginPath(); for (let i = 0; i <= 48; i++) { const tt = i / 48 * TAU, sn = Math.sin(tt), x = cx + 0.5 * sn * sn * sn * r, y = cy - (13 * Math.cos(tt) - 5 * Math.cos(2 * tt) - 2 * Math.cos(3 * tt) - Math.cos(4 * tt)) / 32 * 1.18 * r; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); };
        rays(c, w * 0.5, h * 0.42, 14, h * 0.75, w * 0.04, '#FFD6EA', 0.06 + k * 0.03, R, 0, TAU);
        c.lineWidth = w * 0.006; c.strokeStyle = 'rgba(255,214,140,.55)'; hpath(w * 0.5, h * 0.44, w * 0.42); c.stroke();
        for (const [x, r, a] of [[0.12, 0.2, 0.75], [0.88, 0.2, 0.75], [0.3, 0.13, 0.55], [0.7, 0.13, 0.55]]) { c.lineWidth = w * 0.008; c.strokeStyle = `rgba(232,184,78,${a})`; hpath(w * x, h * (0.5 - r * 0.6), w * r); c.stroke(); c.fillStyle = `rgba(120,30,80,${a * 0.5})`; c.fillRect(w * (x - r * 0.48), h * (0.5 - r * 0.4), w * r * 0.06, h * 0.25); c.fillRect(w * (x + r * 0.42), h * (0.5 - r * 0.4), w * r * 0.06, h * 0.25); }
        add(c, () => { for (const x of [0.22, 0.78]) { c.fillStyle = lin(c, 0, h * 0.25, 0, h * 0.72, [[0, 'rgba(255,240,250,0)'], [0.3, 'rgba(255,220,240,.45)'], [1, 'rgba(255,170,210,.1)']]); c.fillRect(w * (x - 0.02), h * 0.25, w * 0.04, h * 0.47); } });
        ridge(c, w, h * 0.72, h * 0.06, 9, R, '#7A2A5A', '#4A1238', {});
        waterSurface(c, w, h * 0.72, h, '#D86AA6', '#3A0A2A', R, { n: 70, col: '#FFE0F0', a: 0.3, rx: w * 0.5, rcol: '#FFF0FA' });
        return { fy: h * 0.82, light: '#FFC6E2', reflect: 0.3, float: true, grade: ['#FF9BD2', 0.12] };
      }, front(c, w, h, k, R) {
        const rose = (x, y, s, col) => { c.fillStyle = rad(c, x, y, s * 2, [[0, 'rgba(60,110,70,.7)'], [1, 'rgba(40,80,50,0)']]); c.beginPath(); c.ellipse(x, y + s * 0.5, s * 2, s * 0.7, 0, 0, TAU); c.fill(); for (let i = 3; i >= 0; i--) { c.fillStyle = rad(c, x - s * 0.2, y - s * 0.2, s * (0.4 + i * 0.25), [[0, '#FFE4F0'], [1, col]]); c.beginPath(); c.arc(x + Math.sin(i * 2.1) * s * 0.1, y - i * s * 0.05, s * (0.35 + i * 0.22), 0, TAU); c.fill(); } };
        rose(w * 0.08, h * 0.9, w * 0.035, '#E85A9A'); rose(w * 0.15, h * 0.97, w * 0.03, '#FF8FC0'); rose(w * 0.9, h * 0.92, w * 0.035, '#E85A9A'); if (k >= 2) rose(w * 0.83, h * 0.99, w * 0.028, '#FFB3D9');
        particles(c, w, h, 14 + k * 8, R, 'petal', ['#FFB3D9', '#FFE0EE'], { s: 0.9 }); particles(c, w, h, 12, R, 'mote', ['#FFE0F4', '#FFD98A'], { s: 0.6 }); } },
    // Uriel: a storm of golden dust round a stone plinth, a sun of judgement behind
    libra: { back(c, w, h, k, R) {
        sky(c, w, h, [[0, '#120A05'], [0.4, '#3A220C'], [0.62, '#A8661E'], [0.8, '#3A220C'], [1, '#0E0804']]);
        add(c, () => { blot(c, w * 0.5, h * 0.42, w * 0.6, '#FFB347', 0.3); });
        for (let i = 0; i < 14; i++) { const x = R() * w, y = h * (0.3 + R() * 0.55), s = w * (0.14 + R() * 0.16); c.globalAlpha = 0.45; blitSized(c, puffSprite('rgba(40,22,8,'), x - s, y - s, s * 2, s * 2); } c.globalAlpha = 1;
        add(c, () => { for (let i = 0; i < 10; i++) { const x = R() * w, y = h * (0.3 + R() * 0.55), s = w * (0.08 + R() * 0.1); blot(c, x, y, s, '#FFC24D', 0.12); } });
        rock(c, w * 0.5, h * 0.82, w * 0.62, w * 0.72, h * 0.22, '#6A5440', R, { cap: 'rgba(255,214,140,.5)' });
        c.fillStyle = '#FFD36B'; c.globalAlpha = 0.55; c.fillRect(w * 0.2, h * 0.82, w * 0.6, h * 0.006); c.globalAlpha = 1;
        return { fy: h * 0.83, light: '#FFC24D', grade: ['#FFB347', 0.14] };
      }, front(c, w, h, k, R) { particles(c, w, h, 30 + k * 12, R, 'ember', ['#FFE9A8', '#FFC24D', '#FF9A3D'], { s: 0.8 }); } },
    // Asmodeus
    scorpio: { back(c, w, h, k, R) {   // v671 HD: the sheet's place: a violet night, the blood moon in its astrolabe, ruined spires in the mist, black water that holds it all
        const hz = h * 0.80, u = w / 300, mx = w * 0.60, my = h * 0.27, mr = w * 0.235, dark = k === 3;
        sky(c, w, h, [[0, '#080412'], [0.30, '#1C0A30'], [0.58, '#4A1650'], [0.74, '#7A2458'], [0.80, '#8A2A5A'], [1, '#0A0208']]);
        nebula(c, w * 0.45, h * 0.30, w * 0.75, h * 0.24, ['#6A2A9A', '#8A2A7A', '#4A1470', '#B0305A'], 26, R, 0.11 + k * 0.03); stars(c, w, h, 60, R, { y1: 0.5, glow: '#FFD0E0' });
        add(c, () => { blot(c, mx, my, mr * 2.5, '#B01838', 0.42); blot(c, mx, my, mr * 1.5, '#FF3A54', 0.22); });
        c.save(); c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.clip(); { const g = c.createRadialGradient(mx - mr * 0.3, my - mr * 0.35, mr * 0.1, mx, my, mr); (dark ? [[0, '#180409'], [0.8, '#1C050B'], [1, '#5A0E1E']] : [[0, '#D8324A'], [0.55, '#A81C34'], [1, '#5E0C20']]).forEach(q => g.addColorStop(q[0], q[1])); c.fillStyle = g; c.fillRect(mx - mr, my - mr, mr * 2, mr * 2); }
        for (let i = 0; i < 34; i++) { const a = R() * TAU, d = Math.sqrt(R()) * mr, s = mr * (0.10 + R() * 0.34); c.globalAlpha = (dark ? 0.10 : 0.16) + R() * 0.14; blitSized(c, puffSprite(i % 3 ? 'rgba(60,4,18,' : 'rgba(255,110,110,'), mx + Math.cos(a) * d - s, my + Math.sin(a) * d - s * 0.7, s * 2, s * 1.4); } c.restore(); c.globalAlpha = 1;
        add(c, () => { c.lineWidth = Math.max(1, 1.5 * u); c.strokeStyle = '#FF6A6A'; c.globalAlpha = dark ? 0.95 : 0.55; c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.stroke(); c.strokeStyle = '#D89A5A'; c.lineWidth = Math.max(0.7, 0.8 * u); for (const [r, a] of [[1.16, 0.7], [1.27, 0.7], [1.52, 0.3]]) { c.globalAlpha = a; c.beginPath(); c.arc(mx, my, mr * r, 0, TAU); c.stroke(); } c.globalAlpha = 0.65; for (let i = 0; i < 72; i++) { const an = i / 72 * TAU, q = i % 6 ? 1.20 : 1.27; c.beginPath(); c.moveTo(mx + Math.cos(an) * mr * 1.16, my + Math.sin(an) * mr * 1.16); c.lineTo(mx + Math.cos(an) * mr * q, my + Math.sin(an) * mr * q); c.stroke(); } c.globalAlpha = 0.35; for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + 0.26; c.beginPath(); c.moveTo(mx + Math.cos(an) * mr * 1.27, my + Math.sin(an) * mr * 1.27); c.lineTo(mx + Math.cos(an) * mr * 1.62, my + Math.sin(an) * mr * 1.62); c.stroke(); } });
        /* the ruins: three rows of spires, arches with the light behind them, each row nearer and darker */
        const spire = (x, b, t, H) => { c.beginPath(); c.moveTo(x - b, hz + 2); c.lineTo(x - b * 0.92, hz - H * 0.56); c.lineTo(x - b * 1.12, hz - H * 0.60); c.lineTo(x - b * 0.62, hz - H * 0.66); c.lineTo(x - b * 0.10, hz - H * (t ? 1 : 0.80)); c.lineTo(x + b * 0.08, hz - H * (t ? 1 : 0.86)); c.lineTo(x + b * 0.62, hz - H * (t ? 0.66 : 0.72)); c.lineTo(x + b * 1.12, hz - H * 0.60); c.lineTo(x + b * 0.92, hz - H * 0.56); c.lineTo(x + b, hz + 2); c.closePath(); c.fill(); };
        [['#5C2050', 0.20, 13, 7], ['#34103A', 0.30, 9, 9], ['#16061C', 0.40, 6, 13]].forEach(([col, H0, n, b], r) => { c.fillStyle = col; for (let i = 0; i < n; i++) { const x = w * ((i + 0.5 + (R() - 0.5) * 0.6) / n), off = Math.abs(x / w - 0.5) * 2, H = h * H0 * (0.42 + 0.62 * off) * (0.7 + 0.45 * R()); spire(x, b * u * (0.7 + 0.5 * R()), R() > 0.3, H); }
          if (r > 0) for (const sd of [0, 1]) { const x = sd ? w * (0.93 - 0.05 * r) : w * (0.07 + 0.04 * r), aw = w * 0.085, ah = h * (0.13 + 0.05 * r); c.beginPath(); c.moveTo(x - aw, hz + 2); c.lineTo(x - aw, hz - ah); c.quadraticCurveTo(x - aw * 0.9, hz - ah * 1.42, x, hz - ah * 1.55); c.quadraticCurveTo(x + aw * 0.9, hz - ah * 1.42, x + aw, hz - ah); c.lineTo(x + aw, hz + 2); c.lineTo(x + aw * 0.68, hz + 2); c.lineTo(x + aw * 0.68, hz - ah * 0.95); c.quadraticCurveTo(x + aw * 0.55, hz - ah * 1.24, x, hz - ah * 1.32); c.quadraticCurveTo(x - aw * 0.55, hz - ah * 1.24, x - aw * 0.68, hz - ah * 0.95); c.lineTo(x - aw * 0.68, hz + 2); c.closePath(); c.fill(); }
          add(c, () => { for (let i = 0; i < 9; i++) { const x = R() * w, s = w * (0.16 + R() * 0.16); c.globalAlpha = 0.10 + 0.05 * R(); blitSized(c, puffSprite(i % 2 ? 'rgba(200,60,130,' : 'rgba(130,60,190,'), x - s, hz - s * 0.34, s * 2, s * 0.5); } }); });
        /* the water: the sky upside down, broken into bands */
        { const wh = h - hz, dpx = c.canvas.width / w; c.fillStyle = lin(c, 0, hz, 0, h, [[0, '#3A1034'], [0.25, '#1C0820'], [1, '#050108']]); c.fillRect(0, hz, w, wh + 1); try { const t = document.createElement('canvas'), M = c.getTransform(); t.width = Math.max(1, Math.round(w)); t.height = Math.max(1, Math.round(hz)); t.getContext('2d').drawImage(c.canvas, M.e, M.f, w * M.a, hz * M.d, 0, 0, t.width, t.height); for (let y = 0; y < wh; y += 1.5) { const q = y / wh, sy = Math.max(0, hz - 2 - y * 2.6), dx = Math.sin(y * 1.9) * (1 + q * 5) * u; c.globalAlpha = 0.62 * (1 - q) * (0.75 + 0.25 * Math.sin(y * 3.1)); c.drawImage(t, 0, sy, t.width, 3, dx, hz + y, w, 1.8); } c.globalAlpha = 1; } catch (e) {} void dpx;
          add(c, () => { for (let i = 0; i < 26; i++) { const q = Math.pow(R(), 1.3), x = mx + (R() - 0.5) * mr * (1.2 + 2.2 * q), l = w * (0.02 + 0.09 * q) * R(); c.globalAlpha = 0.35 * (1 - q); c.fillStyle = i % 4 ? '#FF3A54' : '#FFC0B0'; c.fillRect(x - l, hz + q * wh, l * 2, Math.max(0.6, 0.9 * u)); } blot(c, w * 0.5, h * 0.90, w * 0.5, '#C2182E', 0.20 + k * 0.05); }); }
        return { fy: h * 0.88, light: '#FF3B4E', grade: ['#C22A5A', 0.08] };
      }, front(c, w, h, k, R) { particles(c, w, h, 18 + k * 8, R, 'ember', ['#FF3B4E', '#FF8A8A'], { s: 0.7 }); } },
    // Raphael: the galaxy, a river of stars across the sky, spires far below, a ring of light
    sagittarius: { back(c, w, h, k, R) {
        // a moonlit meadow under the milky way, shooting stars falling like arrows
        sky(c, w, h, [[0, '#070620'], [0.45, '#17124A'], [0.72, '#34277A'], [0.84, '#5A46A6'], [1, '#120C34']]);
        band(c, -w * 0.1, h * 0.08, w * 1.1, h * 0.62, w * 0.4, ['#7A62D0', '#4A5AD8', '#B98AE8', '#BFA8FF'], 50, R, 0.2);
        stars(c, w, h, 170, R, { y1: 0.8, glow: '#E8E0FF' });
        band(c, -w * 0.1, h * 0.08, w * 1.1, h * 0.62, w * 0.1, ['#FFFFFF', '#E8E0FF'], 24, R, 0.16);
        crescent(c, w * 0.2, h * 0.16, Math.min(w, h) * 0.1, '#FFF0C0', '#C9A24A', '#FFE9A8');
        if (k >= 2) add(c, () => { const n = 3 + k * 3, u = w / 300; for (let i = 0; i < n; i++) { const x = w * 0.15 + R() * w, y = R() * h * 0.62, L = (30 + R() * 50) * u; c.save(); c.translate(x, y); c.rotate(0.95); c.globalAlpha = 0.3 + R() * 0.4; blitSized(c, beamSprite('#FFE9A8'), -L, -1.6 * u, L, 3.2 * u); c.restore(); star4(c, x, y, 0.9 * u, '#FFFFFF', 0.8); } });
        const hills = (base, amp, f, ph, top, bot, rim) => { c.beginPath(); c.moveTo(-10, h + 10); for (let x = -10; x <= w + 10; x += 6) c.lineTo(x, base - amp * (0.55 + 0.3 * Math.sin(x / w * f + ph) + 0.15 * Math.sin(x / w * f * 2.7 + ph * 2))); c.lineTo(w + 10, h + 10); c.closePath(); c.fillStyle = lin(c, 0, base - amp, 0, h, [[0, top], [1, bot]]); c.fill();
          add(c, () => { c.strokeStyle = rim; c.globalAlpha = 0.45; c.lineWidth = 1.2 * w / 300; c.beginPath(); for (let x = -10; x <= w + 10; x += 6) { const y = base - amp * (0.55 + 0.3 * Math.sin(x / w * f + ph) + 0.15 * Math.sin(x / w * f * 2.7 + ph * 2)); x > -10 ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }); };
        hills(h * 0.8, h * 0.14, 6, 1, '#0E0A30', '#040216', '#BFA8FF');
        hills(h * 0.87, h * 0.07, 9, 3, '#07051C', '#020110', '#E8E0FF');
        add(c, () => { for (let i = 0; i < 46; i++) { const x = R() * w, y = h * 0.84 + R() * h * 0.16; blot(c, x, y, (1.4 + R() * 2.4) * w / 300, i % 3 ? '#BFA8FF' : '#FFE9A8', 0.5); } });
        return { fy: h * 0.9, light: '#E8E0FF', grade: ['#7A62D0', 0.1], scale: k === 1 ? 1.08 : 0.94 };
      }, front(c, w, h, k, R) { particles(c, w, h, 22 + k * 10, R, 'spark', ['#E8E0FF', '#BFA8FF'], { s: 0.9 }); } },
    // Mammon: a storm over a dark sea, golden lightning and a rain of coins
    capricorn: { back(c, w, h, k, R) {
        sky(c, w, h, [[0, '#060E14'], [0.45, '#18303C'], [0.66, '#7A6A3A'], [0.72, '#2A3A3A'], [1, '#060C10']]);
        for (let i = 0; i < 16; i++) { const x = R() * w, y = h * (0.05 + R() * 0.4), s = w * (0.15 + R() * 0.18); c.globalAlpha = 0.55; blitSized(c, puffSprite('rgba(10,22,30,'), x - s, y - s * 0.6, s * 2, s * 1.2); } c.globalAlpha = 1;
        const s0 = Math.floor(R() * 99); for (let i = 0; i < 1 + k; i++) bolt(c, w * (0.15 + R() * 0.7), 0, w * (0.1 + R() * 0.8), h * 0.68, s0 + i * 5, '#FFE37A', 30 * w / 300);
        add(c, () => blot(c, w * 0.5, h * 0.66, w * 0.6, '#FFD447', 0.25));
        waterSurface(c, w, h * 0.68, h, '#1E3A44', '#04080C', R, { n: 90, col: '#FFE37A', a: 0.3 });
        add(c, () => { for (let i = 0; i < 6; i++) { const y = h * (0.7 + i * 0.05); c.globalAlpha = 0.25; c.strokeStyle = '#BFE6F0'; c.lineWidth = 1.4 * w / 300; c.beginPath(); for (let x = -10; x < w + 10; x += 6) c.lineTo(x, y - Math.abs(Math.sin(x * 0.04 + i * 1.7)) * 6 * w / 300); c.stroke(); } });
        rock(c, w * 0.5, h * 0.84, w * 0.5, w * 0.62, h * 0.2, '#3A4A50', R, { cap: 'rgba(190,220,230,.4)' });
        return { fy: h * 0.85, light: '#FFE37A', grade: ['#FFD447', 0.1] };
      }, front(c, w, h, k, R) { particles(c, w, h, 10 + k * 8, R, 'coin', ['#FFD447'], { s: 0.8 }); particles(c, w, h, 14, R, 'spark', ['#FFF7C2'], { s: 0.8 }); } },
    // (v495 JM) Jörmungandr, The World Serpent: a drowned celestial ocean at night: a slow maelstrom of sapphire light behind it, shafts
    // falling through the water, the silhouettes of sunken towers with lit windows, a sea glowing sapphire, lanterns hung in the dark
    aquarius: { back(c, w, h, k, R) {
        sky(c, w, h, [[0, '#020818'], [0.35, '#071E4A'], [0.62, '#0E3C86'], [0.74, '#0A2A64'], [1, '#020814']]);
        stars(c, w, h, 80, R, { y1: 0.55, glow: '#BFE6FF' });
        nebula(c, w * 0.5, h * 0.3, w * 0.5, h * 0.18, ['#2E6BFF', '#3FA8FF', '#6FD8FF'], 14, R, 0.14 + k * 0.04);
        const vx = w * 0.5, vy = h * 0.42, na = 5 + k;
        add(c, () => { for (let a = 0; a < na; a++) { c.strokeStyle = `rgba(111,216,255,${0.14 + 0.04 * k})`; c.lineWidth = w * (0.005 + 0.003 * (a % 2)); c.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60, th = a / na * TAU + u * 4.2, r = w * (0.04 + 0.5 * u), x = vx + Math.cos(th) * r, y = vy + Math.sin(th) * r * 0.38; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
          blot(c, vx, vy, w * 0.24, '#3FA8FF', 0.28 + k * 0.05); blot(c, vx, vy, w * 0.07, '#E6F8FF', 0.4); });
        rays(c, w * 0.5, -h * 0.05, 10 + k * 2, h * 1.0, w * 0.05, '#9FE0FF', 0.07 + k * 0.03, R, Math.PI * 0.3, Math.PI * 0.7);
        const base = h * 0.72, tower = (x, tw, th) => { c.fillStyle = lin(c, 0, base - th, 0, base, [[0, '#0C2456'], [1, '#06163A']]); c.fillRect(x - tw / 2, base - th, tw, th); c.beginPath(); c.moveTo(x - tw * 0.62, base - th); c.lineTo(x, base - th - tw * 1.3); c.lineTo(x + tw * 0.62, base - th); c.closePath(); c.fill();
          add(c, () => { c.fillStyle = 'rgba(111,216,255,.32)'; for (let j = 0; j < 3; j++) c.fillRect(x - tw * 0.12, base - th * (0.3 + j * 0.22), tw * 0.24, th * 0.07); }); };
        for (const [x, tw, th] of [[0.06, 0.05, 0.42], [0.16, 0.035, 0.3], [0.86, 0.045, 0.38], [0.95, 0.04, 0.5], [0.27, 0.025, 0.18], [0.74, 0.03, 0.22]]) tower(w * x, w * tw, h * th);
        waterSurface(c, w, base, h, '#1E5AC8', '#020C26', R, { n: 120, col: '#BFEFFF', a: 0.4, rx: vx, rcol: '#FFFFFF' });
        return { fy: h * 0.84, light: '#9FE0FF', reflect: 0.28, grade: ['#3FA8FF', 0.12], scale: 0.94 };
      }, front(c, w, h, k, R) {
        const lan = (x, y, s) => { c.strokeStyle = 'rgba(232,184,80,.6)'; c.lineWidth = Math.max(1, s * 0.1); c.beginPath(); c.moveTo(x, -2); c.lineTo(x, y - s); c.stroke(); add(c, () => blot(c, x, y, s * 2.8, '#3FA8FF', 0.35)); c.fillStyle = '#E8B850'; c.fillRect(x - s * 0.5, y - s, s, s * 0.25); c.fillRect(x - s * 0.5, y + s * 0.75, s, s * 0.25); c.fillStyle = lin(c, 0, y - s, 0, y + s, [[0, '#BFEFFF'], [1, '#2E6BFF']]); c.fillRect(x - s * 0.3, y - s * 0.75, s * 0.6, s * 1.5); };
        lan(w * 0.1, h * 0.22, w * 0.016); lan(w * 0.9, h * 0.3, w * 0.016); if (k >= 2) { lan(w * 0.2, h * 0.12, w * 0.012); lan(w * 0.8, h * 0.14, w * 0.012); }
        particles(c, w, h, 16 + k * 6, R, 'bubble', ['#DDF6FF'], { s: 0.8 }); particles(c, w, h, 12, R, 'spark', ['#BFEFFF'], { s: 0.7 }); } },
    // Leviathan, The Glacial Sovereign: a polar night over a frozen sea: an aurora of cyan and pearl, glacier walls standing in
    // the dark, a field of ice below that holds the light, and snow drifting through all of it (no bubbles: this sea is frozen)
    pisces: { back(c, w, h, k, R) {
        sky(c, w, h, [[0, '#030817'], [0.3, '#0A1A3C'], [0.58, '#14284A'], [0.72, '#1C3A60'], [1, '#050B18']]);
        stars(c, w, h, 90, R, { y1: 0.55, a: 0.8, glow: '#DFF6FF' });
        add(c, () => { for (let b = 0; b < 3 + k; b++) { const y0 = h * (0.12 + b * 0.06), amp = h * (0.03 + 0.015 * (b % 2)), ph = R() * TAU, col = b % 2 ? '159,232,255' : '234,248,255';
            for (let x = -10; x < w + 10; x += 7) { const y = y0 + Math.sin(x * 0.012 + ph) * amp + Math.sin(x * 0.031 + ph * 2) * amp * 0.35, hh = h * (0.08 + 0.05 * Math.sin(x * 0.02 + ph));
              const gr = lin(c, 0, y - hh, 0, y, [[0, `rgba(${col},0)`], [0.7, `rgba(${col},${0.05 + 0.015 * k})`], [1, `rgba(${col},${0.12 + 0.03 * k})`]]); c.fillStyle = gr; c.fillRect(x, y - hh, 7.5, hh); } } });
        blot(c, w * 0.5, h * 0.34, w * 0.3, '#9FE8FF', 0.12 + k * 0.03);
        const base = h * 0.74, wall = (x0, x1, top, col) => { c.fillStyle = lin(c, 0, base - top, 0, base, [[0, col[0]], [0.55, col[1]], [1, col[2]]]); c.beginPath(); c.moveTo(x0, base); let x = x0; c.lineTo(x0, base - top * (0.7 + R() * 0.3));
            while (x < x1) { x += w * (0.02 + R() * 0.04); c.lineTo(Math.min(x, x1), base - top * (0.72 + R() * 0.28)); } c.lineTo(x1, base); c.closePath(); c.fill();
            add(c, () => { c.strokeStyle = 'rgba(223,246,255,.22)'; c.lineWidth = Math.max(1, w / 400); for (let i = 0; i < 5; i++) { const xx = x0 + (x1 - x0) * (0.1 + 0.8 * R()); c.beginPath(); c.moveTo(xx, base - top * 0.68); c.lineTo(xx + (R() - 0.5) * w * 0.02, base - top * 0.1); c.stroke(); } }); };
        wall(-w * 0.05, w * 0.32, h * 0.3, ['#3A5E86', '#1C3456', '#0C1A30']); wall(w * 0.7, w * 1.05, h * 0.34, ['#40668E', '#1C3456', '#0C1A30']);
        wall(w * 0.22, w * 0.44, h * 0.14, ['#5A86AE', '#2A4A70', '#14284A']); wall(w * 0.6, w * 0.8, h * 0.17, ['#5A86AE', '#2A4A70', '#14284A']);
        c.fillStyle = lin(c, 0, base, 0, h, [[0, '#2A4E74'], [0.4, '#16304E'], [1, '#060E1C']]); c.fillRect(0, base, w, h - base);
        add(c, () => { c.strokeStyle = 'rgba(159,232,255,.18)'; c.lineWidth = Math.max(1, w / 360); for (let i = 0; i < 9; i++) { let x = R() * w, y = base + R() * (h - base) * 0.9; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (R() - 0.5) * w * 0.12; y += (R() - 0.3) * h * 0.03; c.lineTo(x, y); } c.stroke(); }
          blot(c, w * 0.5, base + h * 0.06, w * 0.36, '#9FE8FF', 0.14 + k * 0.04); });
        return { fy: h * 0.84, light: '#DFF6FF', reflect: 0.2, grade: ['#9FE8FF', 0.1], float: true };
      }, front(c, w, h, k, R) { particles(c, w, h, 22 + k * 8, R, 'snow', ['#EAF8FF', '#BFEFFF'], { s: 0.8 }); particles(c, w, h, 8 + k * 3, R, 'spark', ['#DFF6FF'], { s: 0.7 }); } },
    // Bahamut: the summit of the Tower of Oblivion, which has no ceiling: the whole night sky, the serpent-bearer's stars
    // drawn across it, and the round night-blue platform inlaid with gold far below
    ophiuchus: { back(c, w, h, k, R) {
        sky(c, w, h, [[0, '#010309'], [0.35, '#06112A'], [0.62, '#0E2050'], [0.78, '#1A2A5C'], [1, '#05060F']]);
        nebula(c, w * 0.5, h * 0.36, w * 0.62, h * 0.2, ['#FF2F45', '#8E0A18', '#FF7A4A', '#FFD36B'], 22, R, 0.16 + k * 0.05);   // BH: a scarlet sky under an eclipse (the Thirteenth Anima's own colours)
        stars(c, w, h, 150, R, { y1: 0.82, a: 0.85, glow: '#FFD9B0' });
        add(c, () => { blot(c, w * 0.5, h * 0.2, w * 0.2, '#FF2F45', 0.3 + k * 0.05); }); c.fillStyle = '#05020A'; c.beginPath(); c.arc(w * 0.5, h * 0.2, w * 0.085, 0, TAU); c.fill(); add(c, () => { c.strokeStyle = 'rgba(255,90,70,.8)'; c.lineWidth = Math.max(1, w / 180); c.beginPath(); c.arc(w * 0.5, h * 0.2, w * 0.088, 0, TAU); c.stroke(); });
        // the constellation, faint, behind it
        const CS = CONSTELLATION.ophiuchus, cx0 = w * 0.18, cy0 = h * 0.06, cw = w * 0.64, chh = h * 0.6;
        add(c, () => { c.strokeStyle = 'rgba(255,233,168,.22)'; c.lineWidth = Math.max(1, w / 300); CS.e.forEach(([i, j]) => { c.beginPath(); c.moveTo(cx0 + CS.p[i][0] * cw, cy0 + CS.p[i][1] * chh); c.lineTo(cx0 + CS.p[j][0] * cw, cy0 + CS.p[j][1] * chh); c.stroke(); }); CS.p.forEach(([x, y]) => star4(c, cx0 + x * cw, cy0 + y * chh, w * 0.012, '#FFF4D0', 0.75)); });
        rays(c, w * 0.5, h * 0.42, 14, h * 0.95, w * 0.045, '#FF6A5A', 0.04 + k * 0.02, R, 0, TAU);
        // the platform: a broad disc of night-blue stone ringed in gold, seen from above the horizon
        const py = h * 0.84, prx = w * 0.62, pry = h * 0.1;
        c.save(); c.translate(w * 0.5, py); c.scale(1, pry / prx);
        c.fillStyle = rad(c, 0, 0, prx, [[0, '#2A2F5C'], [0.7, '#1C2046'], [1, '#0B0D22']]); c.beginPath(); c.arc(0, 0, prx, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(232,184,80,.85)'; c.lineWidth = w * 0.012; c.beginPath(); c.arc(0, 0, prx * 0.96, 0, TAU); c.stroke();
        c.lineWidth = w * 0.006; c.beginPath(); c.arc(0, 0, prx * 0.62, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, prx * 0.3, 0, TAU); c.stroke();
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2; c.beginPath(); c.moveTo(Math.cos(a) * prx * 0.3, Math.sin(a) * prx * 0.3); c.lineTo(Math.cos(a) * prx * 0.96, Math.sin(a) * prx * 0.96); c.stroke(); }
        c.restore();
        add(c, () => { blot(c, w * 0.5, py, w * 0.4, '#5FFFE8', 0.12 + k * 0.04); });
        return { fy: h * 0.8, light: '#FFE9A8', float: true, grade: ['#5FFFE8', 0.08] };
      }, front(c, w, h, k, R) { particles(c, w, h, 16 + k * 8, R, 'spark', ['#FFF4D0', '#BFF4FF'], { s: 0.9 }); } },
  };

  /* ---- composition ---- */
  const canvases = new Map(), urls = new Map();
  function render(id, k, w, h, o) {
    o = o || {}; k = clamp(k | 0, 1, 3); const D = o.dpr || 2, cv = document.createElement('canvas'); cv.width = Math.round(w * D); cv.height = Math.round(h * D);
    const c = cv.getContext('2d'); c.scale(D, D);
    const A = ANIMAS[id], S = SC[id], R = mulberry32((id.length * 131 + k * 17) >>> 0);
    const lay = S.back(c, w, h, k, R);
    const size = Math.min(h * [0.42, 0.5, 0.56][k - 1], w * [0.62, 0.66, 0.66][k - 1]) * (o.zoom || 1) * (lay.scale || 1), cx = w / 2, fy = lay.float ? lay.fy - size * 0.08 : lay.fy;
    // the creature's light: a bloom behind it, and rays when it has ascended
    add(c, () => { blot(c, cx, fy - size * 0.55, size * (1.2 + k * 0.15), lay.light, 0.14 + k * 0.05); blot(c, cx, fy - size * 0.55, size * 0.6, A.glow, 0.16 + k * 0.06); });
    if (k >= 2) rays(c, cx, fy - size * 0.6, k === 3 ? 18 : 10, size * (k === 3 ? 1.9 : 1.4), size * 0.07, mix(lay.light, A.glow, 0.5), k === 3 ? 0.11 : 0.07, R, 0, TAU);
    if (!lay.float && !lay.reflect) shadowAt(c, cx, fy + size * 0.02, size * 0.5, 0.55);
    if (lay.reflect) { const tmp = document.createElement('canvas'); tmp.width = cv.width; tmp.height = cv.height; const tc = tmp.getContext('2d'); tc.scale(D, D); AnimaArt.draw(tc, id, k, cx, fy, size, 0.7, { dpr: D, aura: false, yaw: 0.42 }); c.save(); c.globalAlpha = lay.reflect; c.translate(0, fy * 2 + size * 0.04); c.scale(1, -1); c.drawImage(tmp, 0, 0, w, h); c.restore(); c.fillStyle = lin(c, 0, fy, 0, h, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(4,6,20,.6)']]); c.fillRect(0, fy, w, h - fy); }
    if (!o.empty) AnimaArt.draw(c, id, k, cx, fy, size, 0.7, { dpr: D, bloom: size * 0.07, auraA: 0.6, yaw: 0.42 });
    S.front(c, w, h, k, mulberry32(id.length * 7 + k));
    // grade, vignette, grain
    if (lay.grade) { c.save(); c.globalCompositeOperation = 'soft-light'; c.fillStyle = rgba(lay.grade[0], lay.grade[1] * 1.4); c.fillRect(0, 0, w, h); c.restore(); }
    const vg = c.createRadialGradient(w / 2, h * 0.48, Math.min(w, h) * 0.3, w / 2, h * 0.5, Math.max(w, h) * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,2,12,.6)'); c.fillStyle = vg; c.fillRect(0, 0, w, h);
    c.save(); c.globalAlpha = 0.045; c.globalCompositeOperation = 'overlay'; c.fillStyle = T.grain(c); c.fillRect(0, 0, w, h); c.restore();
    return cv;
  }
  function canvas(id, k, w, h, o) { const key = `${id}${k}|${w}x${h}|${(o && o.zoom) || 1}`; let cv = canvases.get(key); if (!cv) { cv = render(id, k, w, h, o); if (!late(id)) canvases.set(key, cv); } return cv; }
  /* (v615) the Anima's own artwork as its menu picture, where the user has given one (assets/anima/<key>.webp, a crop of the
     concept sheet's hero painting; anima/ beside the page on the web build); the painted portrait stays for the rest */
  const ART = { aries: 1, taurus: 1, gemini: 1, cancer: 1, leo: 1, virgo: 1, scorpio: 1, aquarius: 1, pisces: 1, ophiuchus: 1 /* BH: the Thirteenth Anima's painting */ }, ART_V = 629;
  function artURL(id) { if (!ART[id]) return null; let web = false; try { web = /github\.io$/.test(location.hostname); } catch (e) {} return `${web ? 'anima/' : 'assets/anima/'}${id}.webp?v=${ART_V}`; }
  /* v632 BF (the user, of the Thirteenth's form cards: 'These pics in the menu got to be his 3d model'): three pictures of his own fight model, one a form,
     and his face for the small round icons (assets/anima/<key>-form1..3.webp, -icon.webp, rendered by tools/baha-forms.js). The menus drew his 2D stand-in,
     because the model is only built when a fight calls him */
  const FORMS = { ophiuchus: 1 }, FORM_V = 675;
  const tile = id => (ART[id] ? artURL(id).replace(/\.webp/, '-tile.webp') : null);   /* v710: a small square of the artwork, for lists */
  const pic = n => { let web = false; try { web = /github\.io$/.test(location.hostname); } catch (e) {} return `${web ? 'anima/' : 'assets/anima/'}${n}.webp?v=${FORM_V}`; };
  function formURL(id, k) { return FORMS[id] ? pic(`${id}-form${Math.max(1, Math.min(3, k | 0))}`) : null; }
  /* v646 HD: Samael's new body (31s2) is made in idle slices. A picture asked for before he is ready is his scene without him (the icon: an ember's glow);
     when he is, every <img> that shows the stand-in gets the finished picture, one a moment, and fades in */
  const LATE = new Map(); let filling = false;
  const hdOf = id => (id === 'aries' && typeof SAMAEL_HD !== 'undefined' ? SAMAEL_HD : id === 'pisces' && typeof LEVI_HD !== 'undefined' ? LEVI_HD : id === 'gemini' && typeof RAZIEL_HD !== 'undefined' ? RAZIEL_HD /* v664 HD */ : id === 'virgo' && typeof GABRIEL_HD !== 'undefined' ? GABRIEL_HD /* v666 HD */ : id === 'cancer' && typeof ABADDON_HD !== 'undefined' ? ABADDON_HD /* v669 HD */ : id === 'scorpio' && typeof ASMODEUS_HD !== 'undefined' ? ASMODEUS_HD /* v671 HD */ : id === 'ophiuchus' && typeof BAHAMUT_HD !== 'undefined' ? BAHAMUT_HD /* v675 HD */ : id === 'aquarius' && typeof JORM_HD !== 'undefined' ? JORM_HD /* v720 HD */ : id === 'taurus' && typeof BELIAL_HD !== 'undefined' ? BELIAL_HD /* v720 HD */ : id === 'leo' && typeof MICHAEL_HD !== 'undefined' ? MICHAEL_HD /* v721 HD */ : null);   /* v650 HD: Leviathan (35b) the same way */
  const late = id => { const h = !filling && hdOf(id); return !!h && h.on() && !h.ready(1); };
  function fill(id) { let e = null; for (const q of LATE) if (q[1].id === id) { e = q; break; } if (!e) return; LATE.delete(e[0]); let u = null; filling = true; try { u = e[1](); } catch (q) {} filling = false;
    if (u) for (const im of document.querySelectorAll('img')) if (im.src === e[0]) { im.src = u; try { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) im.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' }); } catch (q) {} } setTimeout(() => fill(id), 40); }
  function later(u, f, id) { let first = true; for (const v of LATE.values()) if (v.id === id) first = false; f.id = id; LATE.set(u, f); if (first) hdOf(id).soon('page', () => fill(id)); return u; }
  const ember = (id, k, px) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${px} ${px}" data-n="${id}${k}"><radialGradient id="g"><stop offset="0" stop-color="${id === 'pisces' ? '#CFF4FF' : '#FF9A4A'}" stop-opacity=".75"/><stop offset=".45" stop-color="${id === 'pisces' ? '#2A8FD0' : '#C0301E'}" stop-opacity=".4"/><stop offset="1" stop-color="${id === 'pisces' ? '#0A1E3A' : '#3A0A10'}" stop-opacity="0"/></radialGradient><circle cx="${px / 2}" cy="${px / 2}" r="${px / 2}" fill="url(#g)"/></svg>`)}`;
  function icon(id, k, px) { return FORMS[id] ? pic(`${id}-icon`) : late(id) ? later(ember(id, k, px), () => AnimaArt.picture(id, k, px), id) : AnimaArt.picture(id, k, px); }
  function portrait(id, k, w, h, o) { const a = o && o.model ? formURL(id, k) : artURL(id); if (a) return a;   // (v617: the three form cards keep the painted in-game model, o.model)
    const key = `${id}${k}|${w}x${h}|${(o && o.zoom) || 1}`; let u = urls.get(key); if (!u && late(id)) { const sk = key + '|soft'; let s = urls.get(sk); if (!s) { s = render(id, k, w, h, Object.assign({}, o, { empty: true })).toDataURL('image/jpeg', 0.9); urls.set(sk, s); } return later(s, () => portrait(id, k, w, h, o), id); } if (!u) { u = canvas(id, k, w, h, o).toDataURL('image/jpeg', 0.9); urls.set(key, u); } return u; }
  // a soft-edged version for the summoning cinematic
  function splash(id, k, w, h) { const key = `splash|${id}${k}|${w}x${h}`; let cv = canvases.get(key); if (cv) return cv; const src = render(id, k, w, h, { dpr: 1.5 }); cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; const c = cv.getContext('2d'); c.drawImage(src, 0, 0); c.globalCompositeOperation = 'destination-in'; const g = c.createRadialGradient(cv.width / 2, cv.height * 0.5, Math.min(cv.width, cv.height) * 0.18, cv.width / 2, cv.height * 0.5, Math.max(cv.width, cv.height) * 0.55); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height); if (!late(id)) canvases.set(key, cv); return cv; }
  /* (v623 FACE) the battle icon: the artwork cropped close on the Anima's face (the user: "the anima icon on the battlefield
     should be their cropped concept art, close up of their face"). FACE: the face's centre in the painting (fractions of its
     width and height) and the crop's diameter (a fraction of its height; the circle is kept inside the painting). loadFace()
     fetches and decodes the painting once, off the hot path, and keeps only a FACE_PX square of the face; face() returns
     that square (null until it is ready, or for the four without artwork: the caller keeps its painted model). The HUD bakes
     its round picture from it once per size (20g btnPic), so a frame lays down one kept picture, never the full painting. */
  const FACE = { aries: [0.25, 0.29, 0.36], taurus: [0.80, 0.31, 0.55], gemini: [0.46, 0.19, 0.46], cancer: [0.41, 0.19, 0.27], leo: [0.13, 0.34, 0.40],
    virgo: [0.535, 0.21, 0.32], scorpio: [0.405, 0.25, 0.22], aquarius: [0.375, 0.31, 0.32], pisces: [0.17, 0.45, 0.60], ophiuchus: [0.515, 0.345, 0.34] /* BH */ }, FACE_PX = 192;
  const faces = new Map();   // id -> { cv } once ready, { busy } while loading, { fail } when it could not load
  function cropFace(id, im) {
    const [fx, fy, fd] = FACE[id], W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, D = Math.min(fd * H, W, H);
    const x0 = clamp(fx * W - D / 2, 0, W - D), y0 = clamp(fy * H - D / 2, 0, H - D);
    const cv = document.createElement('canvas'); cv.width = cv.height = FACE_PX; const x = cv.getContext('2d');
    x.imageSmoothingEnabled = true; try { x.imageSmoothingQuality = 'high'; } catch (e) {}
    x.drawImage(im, x0, y0, D, D, 0, 0, FACE_PX, FACE_PX); return cv;
  }
  function loadFace(id) {
    if (!FACE[id] || faces.has(id) || typeof Image === 'undefined') return;
    const u = artURL(id); if (!u) return;
    const F = { busy: true }; faces.set(id, F);
    const ok = () => { try { F.cv = cropFace(id, im); } catch (e) { F.fail = true; } F.busy = false; }, no = () => { F.fail = true; F.busy = false; };
    let im = null;
    try { im = new Image(); try { im.decoding = 'async'; } catch (e) {}
      im.onerror = no; im.src = u;
      const p = typeof im.decode === 'function' ? im.decode() : null;
      if (p && typeof p.then === 'function') p.then(ok, () => { if (im.complete && im.naturalWidth) ok(); else im.onload = ok; }); else im.onload = ok;
    } catch (e) { no(); }
  }
  function face(id) { const F = faces.get(id); if (!F) { loadFace(id); return null; } return F.cv || null; }
  return { tile, render, canvas, portrait, splash, artURL, formURL, icon, ART, FACE, face, loadFace };
})();
