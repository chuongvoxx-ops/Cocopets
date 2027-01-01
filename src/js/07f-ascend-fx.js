/* ---------- the Ascension ceremony ----------
   The Anima's constellation draws itself while light spirals in from every side. The old form rises, burns white and
   collapses into a single star; the star bursts in a flash and a shockwave, and the new form steps out of the light
   with god-rays turning behind it. Unsealing plays the same rite with only the star at its heart. Tap to close. */
let ascending = false;
const ASC_EXT = new Map();   // (v623 AF) each Anima form's measured reach (ascendCinematic)
function ascendCinematic(id, k, done) {
  const A = ANIMAS[id], heaven = A.realm === 'heaven', from = k - 1, calm = matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const roman = ['', 'I', 'II', 'III'][k];
  ascending = true; if (id === 'aries' && typeof SAMAEL_HD !== 'undefined' && SAMAEL_HD) SAMAEL_HD.whole(); if (id === 'pisces' && typeof LEVI_HD !== 'undefined' && LEVI_HD) LEVI_HD.whole(); /* v650 HD */ if (id === 'gemini' && typeof RAZIEL_HD !== 'undefined' && RAZIEL_HD) RAZIEL_HD.whole(); /* v664 HD */ if (id === 'virgo' && typeof GABRIEL_HD !== 'undefined' && GABRIEL_HD) GABRIEL_HD.whole(); /* v666 HD */ if (id === 'cancer' && typeof ABADDON_HD !== 'undefined' && ABADDON_HD) ABADDON_HD.whole(); /* v669 HD */ if (id === 'scorpio' && typeof ASMODEUS_HD !== 'undefined' && ASMODEUS_HD) ASMODEUS_HD.whole(); /* v671 HD */ if (id === 'ophiuchus' && typeof BAHAMUT_HD !== 'undefined' && BAHAMUT_HD) BAHAMUT_HD.whole(); /* v675 HD */ if (id === 'aquarius' && typeof JORM_HD !== 'undefined' && JORM_HD) JORM_HD.whole(); /* v720 HD */ if (id === 'taurus' && typeof BELIAL_HD !== 'undefined' && BELIAL_HD) BELIAL_HD.whole(); /* v720 HD */ if (id === 'leo' && typeof MICHAEL_HD !== 'undefined' && MICHAEL_HD) MICHAEL_HD.whole(); /* v721 HD */   /* (v646 HD: whoever comes here before he is made) */
  const ov = document.createElement('div'); ov.className = `asc-ov ${A.realm}`; ov.style.setProperty('--ac', A.color); ov.style.setProperty('--ag', A.glow);
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', `${A.name} ${from ? 'ascends' : 'is unsealed'}: ${A.forms[k - 1]}`);
  ov.innerHTML = `<canvas aria-hidden="true"></canvas><div class="asc-cap">
    <p class="asc-eyebrow">${from ? `Ascension ${roman}` : 'Unsealed'} · ${esc(A.sign)}</p>
    <h2>${esc(A.forms[k - 1])}</h2>
    <p class="asc-sub">${k === 3 ? `${esc(A.name)}'s final form` : `${esc(A.name)} ${esc(A.title)}`}</p>
    <p class="asc-stars" aria-label="${k} of 3 stars">${[0, 1, 2].map(i => i < k ? `<span style="--i:${i}">★</span>` : '<i>★</i>').join('')}</p>
    <p class="asc-gain">${from ? `Power ×${ANIMA_POWER[from]} → ×${ANIMA_POWER[k]} · Summon ${ANIMA_DUR[from] === ANIMA_DUR[k] ? '' : `${ANIMA_DUR[from]}s → `}${ANIMA_DUR[k]}s` /* v435 AN: no "30s → 30s" */ :`Power ×${ANIMA_POWER[k]} · Summon ${ANIMA_DUR[k]}s`}</p>
    <p class="asc-tap">Tap to continue</p></div>`;
  document.body.appendChild(ov);
  const cv = ov.querySelector('canvas'), c = cv.getContext('2d'), oc = document.createElement('canvas'), o = oc.getContext('2d'), bgc = document.createElement('canvas'), bgx = bgc.getContext('2d');
  /* (v623 AF) each form's reach, measured once: its drawn extents over a turn and a wingbeat (feet at 0, in units of its size).
     The model is sized and placed by them so it is whole on screen at every moment (it was drawn whole into a full-screen picture
     that was then scaled down for the pop and the implosion, which cut wings and tails off along the picture's straight edges) */
  const YAW = t => 0.42 + Math.sin(t * 0.6) * 0.25;
  const measure = form => { const R = 60, cw = R * 8, ch = R * 6, px = cw / 2, py = R * 4.5, nx = cw / 2, ny = ch / 2, cc = new Uint16Array(nx), rc = new Uint16Array(ny); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    try { const mc = document.createElement('canvas'); mc.width = cw; mc.height = ch; const g = mc.getContext('2d', { willReadFrequently: true });
      for (const t of [0, 1.3, 2.62, 3.9, 5.24, 6.5, 7.85]) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, cw, ch);
        AnimaArt.draw(g, id, form, px, py, R, t, { dpr: 1, bloom: R * 0.06, yaw: YAW(t) });
        const d = g.getImageData(0, 0, cw, ch).data; cc.fill(0); rc.fill(0);
        for (let j = 0; j < ny; j++) { const row = j * 2 * cw * 4; for (let i = 0; i < nx; i++) if (d[row + i * 8 + 3] > 40) { cc[i]++; rc[j]++; } }
        // (a column or row counts once it holds two samples or more: a hair-thin aim line or spark does not set the frame)
        for (let i = 0; i < nx; i++) if (cc[i] > 1) { if (i * 2 < x0) x0 = i * 2; if (i * 2 > x1) x1 = i * 2; }
        for (let j = 0; j < ny; j++) if (rc[j] > 1) { if (j * 2 < y0) y0 = j * 2; if (j * 2 > y1) y1 = j * 2; } }
    } catch (e) {}
    if (!(x1 > x0 && y1 > y0)) return { x0: -0.95, x1: 0.95, y0: -1.55, y1: 0.2 };
    return { x0: (x0 - 2 - px) / R, x1: (x1 + 2 - px) / R, y0: (y0 - 2 - py) / R, y1: (y1 + 2 - py) / R }; };
  const extOf = form => { const key = id + '|' + form; let e = ASC_EXT.get(key); if (!e) ASC_EXT.set(key, e = measure(form)); return e; };
  let W = 0, H = 0, D = 1, S = 1, size = 1, cx = 0, fy = 0, hy = 0, E = null;
  /* the layout: the model as large as it was (two-thirds of the short side) unless its reach, popped 8% and lifted, would leave the
     screen: then smaller; centred on its own extents; the sky of its realm baked once a size */
  const lay = () => {
    if (!E) { const a = extOf(k), b = from ? extOf(from) : a; E = { x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1) }; }
    S = Math.min(W, H); fy = H * (W > H * 1.25 ? 0.6 : 0.56);
    const mx = Math.max(10, W * 0.035), top = Math.max(30, H * 0.055), bot = H - Math.max(8, H * 0.03), pk = 1.12;
    size = Math.min(S * 0.64, H * 0.42, (W - mx * 2) / ((E.x1 - E.x0) * pk), (fy - top) / (-E.y0 * pk + 0.1), E.y1 > 0.02 ? (bot - fy) / (E.y1 * pk) : 1e9);
    size = Math.max(40, size); cx = W / 2 - (E.x0 + E.x1) / 2 * size; hy = fy - size * 0.5;
    bgc.width = Math.max(2, Math.round(W * D / 2)); bgc.height = Math.max(2, Math.round(H * D / 2));
    bgx.setTransform(bgc.width / W, 0, 0, bgc.height / H, 0, 0);
    const bg = bgx.createRadialGradient(cx, hy, 0, cx, hy, Math.max(W, H) * 0.75);
    if (heaven) { bg.addColorStop(0, '#3B2F80'); bg.addColorStop(0.45, '#17123A'); bg.addColorStop(1, '#06040F'); } else { bg.addColorStop(0, '#3A1030'); bg.addColorStop(0.45, '#170816'); bg.addColorStop(1, '#040205'); }
    bgx.fillStyle = bg; bgx.fillRect(0, 0, W, H); };
  const fit = () => { D = Math.min(2, window.devicePixelRatio || 1); W = ov.clientWidth || innerWidth; H = ov.clientHeight || innerHeight; [cv, oc].forEach(x => { x.width = Math.round(W * D); x.height = Math.round(H * D); }); lay(); };
  fit(); addEventListener('resize', fit);
  requestAnimationFrame(() => ov.classList.add('in'));
  // particles that spiral in, and others that burst out
  const R = mulberry32((Date.now() & 0xffff) + id.length), cols = [A.glow, A.color, '#FFFFFF'];
  const inflow = Array.from({ length: calm ? 30 : 80 }, () => ({ a: R() * Math.PI * 2, d: 0.55 + R() * 0.6, t0: R() * 1.7, dur: 0.7 + R() * 0.7, s: 1 + R() * 2.4, col: cols[Math.floor(R() * 3)], spin: (R() < 0.5 ? -1 : 1) * (0.8 + R()) }));
  const burst = Array.from({ length: calm ? 30 : 90 }, () => ({ a: R() * Math.PI * 2, v: 0.25 + R() * 0.9, s: 1 + R() * 3, col: cols[Math.floor(R() * 3)], life: 0.8 + R() * 1.2 }));
  const motes = Array.from({ length: 26 }, () => ({ x: R(), y: R(), s: 0.6 + R() * 1.8, sp: 0.03 + R() * 0.06, ph: R() * 6 }));
  const CON = CONSTELLATION[id];
  const T_BURST = 2.3, T_CAP = 2.75, T_TAP = 3.4;
  let t0 = performance.now(), last = t0, raf = 0, sounded = {}, closing = false, shown = false;
  const once = (key, f) => { if (!sounded[key]) { sounded[key] = true; try { f(); } catch (e) {} } };
  const glowAt = (x, y, r, col, a) => { if (r <= 0 || a <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a); blitSized(c, glowSprite(col), x - r, y - r, r * 2, r * 2); c.restore(); };
  // draw an Anima with a white-hot overlay (the light it is made of)
  // (v623 AF) drawn at its true size and place (never a picture scaled afterwards); straight onto the screen, or, while it burns
  // white, onto the side canvas over just the box it fills, whitened there and laid back (no full-screen passes)
  const creature = (form, x, y, sz, t, white, alpha) => {
    const op = { dpr: D, bloom: sz * 0.06, yaw: YAW(t) };
    if (!(white > 0.004)) { c.save(); if (alpha != null) c.globalAlpha = alpha; AnimaArt.draw(c, id, form, x, y, sz, t, op); c.restore(); return; }
    const m = 0.12 * sz + 6, bx0 = Math.max(0, Math.floor(x + E.x0 * sz - m)), by0 = Math.max(0, Math.floor(y + E.y0 * sz - m)), bx1 = Math.min(W, Math.ceil(x + E.x1 * sz + m)), by1 = Math.min(H, Math.ceil(y + E.y1 * sz + m));
    if (!(bx1 > bx0 && by1 > by0)) return;
    const dx0 = Math.floor(bx0 * D), dy0 = Math.floor(by0 * D), dw = Math.min(oc.width, Math.ceil(bx1 * D)) - dx0, dh = Math.min(oc.height, Math.ceil(by1 * D)) - dy0;
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; o.clearRect(dx0, dy0, dw, dh); o.setTransform(D, 0, 0, D, 0, 0);
    o.save(); o.beginPath(); o.rect(dx0 / D, dy0 / D, dw / D, dh / D); o.clip(); AnimaArt.draw(o, id, form, x, y, sz, t, op); o.restore();
    o.save(); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-atop'; o.globalAlpha = Math.min(1, white); o.fillStyle = '#FFFFFF'; o.fillRect(dx0, dy0, dw, dh); o.restore();
    c.save(); c.globalAlpha = alpha == null ? 1 : alpha; c.drawImage(oc, dx0, dy0, dw, dh, dx0 / D, dy0 / D, dw / D, dh / D); c.restore();
  };
  function frame(now) {
    const T = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000); last = now;
    c.setTransform(D, 0, 0, D, 0, 0);
    // the sky of its realm (baked once a size: lay)
    c.globalAlpha = 1; c.drawImage(bgc, 0, 0, W, H);
    motes.forEach(m => { const y = ((m.y - T * m.sp) % 1 + 1) % 1; c.globalAlpha = 0.35 + 0.35 * Math.sin(T * 2 + m.ph); c.fillStyle = m.s > 1.6 ? A.glow : '#FFFFFF'; c.beginPath(); c.arc(m.x * W, y * H, m.s, 0, Math.PI * 2); c.fill(); });
    c.globalAlpha = 1;
    const pre = Math.min(1, T / T_BURST), post = Math.max(0, T - T_BURST);
    // shake as the power builds
    const sh = calm ? 0 : T < T_BURST ? Math.pow(pre, 3) * 4 : Math.max(0, 6 * (1 - post / 0.5));
    c.save(); c.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
    // god-rays turning behind
    const rayA = T < T_BURST ? Math.max(0, (T - 0.8) / 1.5) * 0.16 : 0.32 * Math.max(0.45, 1 - post / 3) ;
    if (rayA > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(cx, hy); c.rotate(T * 0.25); const n = 16; for (let i = 0; i < n; i++) { c.rotate(Math.PI * 2 / n); c.globalAlpha = rayA * (0.55 + 0.45 * Math.sin(T * 1.7 + i * 2.1)); blitSized(c, beamSprite(i % 2 ? A.glow : '#FFFFFF'), 0, -S * 0.035, S * (0.7 + 0.25 * Math.sin(i * 1.3)), S * 0.07); } c.restore(); }
    // the constellation draws itself, line by line
    if (CON) { const box = S * 0.78, ox = W / 2 - box / 2, oy = hy - box / 2, P = p => [ox + p[0] * box, oy + p[1] * box], fade = T < T_BURST ? 1 : Math.max(0.25, 1 - post / 1.2);
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      CON.e.forEach(([a, b], i) => { const u = Math.max(0, Math.min(1, (T - 0.15 - i * 0.12) / 0.3)); if (!u) return; const p = P(CON.p[a]), q = P(CON.p[b]); [[5, 0.12], [1.6, 0.6]].forEach(([w, al]) => { c.globalAlpha = al * fade; c.strokeStyle = A.glow; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u); c.stroke(); }); });
      c.restore();
      CON.p.forEach((p, i) => { const u = Math.max(0, Math.min(1, (T - 0.1 - i * 0.1) / 0.25)); if (!u) return; const [x, y] = P(p); glowAt(x, y, 9 * u, A.glow, 0.9 * fade); glowAt(x, y, 3 * u, '#FFFFFF', fade); }); }
    // a ring of the sign's power under its feet
    { const rr = size * 0.62, al = Math.min(1, T / 0.6) * (T < T_BURST ? 0.5 + pre * 0.5 : 1); c.save(); c.translate(cx, fy); c.scale(1, 0.3); c.globalCompositeOperation = 'lighter'; c.strokeStyle = A.glow; [[6, 0.12], [2, 0.6]].forEach(([w, a2]) => { c.globalAlpha = a2 * al; c.lineWidth = w; c.beginPath(); c.arc(0, 0, rr, 0, Math.PI * 2); c.stroke(); }); c.rotate(T * 0.6); c.globalAlpha = 0.5 * al; c.lineWidth = 2; for (let i = 0; i < 24; i++) { c.rotate(Math.PI / 12); c.beginPath(); c.moveTo(rr * 0.86, 0); c.lineTo(rr * 0.94, 0); c.stroke(); } c.restore(); }
    // light spiralling in
    if (T < T_BURST + 0.1) inflow.forEach(p => { const u = (T - p.t0) / p.dur; if (u <= 0 || u >= 1) return; const e = u * u, d = p.d * S * (1 - e), a = p.a + p.spin * e * 2.2, x = cx + Math.cos(a) * d, y = hy + Math.sin(a) * d * 0.8; glowAt(x, y, p.s * 4, p.col, 0.7 * Math.sin(u * Math.PI)); glowAt(x, y, p.s, '#FFFFFF', 0.9); });
    // the old form: rising, burning white, collapsing into a star
    if (T < T_BURST) {
      const lift = Math.sin(Math.min(1, T / 1.6) * Math.PI / 2) * size * 0.08, white = Math.max(0, (T - 1.1) / 0.9), implode = Math.max(0, (T - 2.0) / 0.3), sc = 1 - implode * 0.85;
      glowAt(cx, hy - lift, size * (0.7 + pre * 0.6), A.glow, 0.25 + pre * 0.45);
      if (from) creature(from, cx, hy - lift + size * 0.5 * sc, size * sc, T * 1.6, white, 1);   // (shrinking toward its heart: v623 AF its size, not its picture)
      glowAt(cx, hy - lift, size * (0.12 + pre * 0.35 + implode * 0.5), '#FFFFFF', from ? white * 0.9 : 0.4 + pre * 0.6);
      once('hum', () => sfx.hum()); if (T > 1.1) once('sp', () => sfx.sparkle());
    } else {
      once('boom', () => { sfx.crash(); sfx.fanfare(); });
      // shockwaves and a burst of light
      for (let i = 0; i < 3; i++) { const u = (post - i * 0.12) / 0.9; if (u <= 0 || u >= 1) continue; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - u) * 0.8; c.strokeStyle = i === 1 ? A.glow : '#FFFFFF'; c.lineWidth = 10 * (1 - u) + 1; c.beginPath(); c.ellipse(cx, hy, S * 0.9 * u, S * 0.9 * u * (i === 2 ? 0.35 : 1), 0, 0, Math.PI * 2); c.stroke(); c.restore(); }
      burst.forEach(p => { const u = post / p.life; if (u >= 1) return; const d = p.v * S * (1 - Math.pow(1 - u, 2)) * 0.7, x = cx + Math.cos(p.a) * d, y = hy + Math.sin(p.a) * d + u * u * S * 0.1; glowAt(x, y, p.s * 4, p.col, (1 - u) * 0.8); glowAt(x, y, p.s, '#FFFFFF', 1 - u); });
      // the new form steps out of the light
      const pop = post < 0.3 ? 0.7 + post / 0.3 * 0.38 : post < 0.6 ? 1.08 - (post - 0.3) / 0.3 * 0.08 : 1, white = Math.max(0, 1 - post / 0.7), bob = Math.sin(T * 1.6) * size * 0.015;
      glowAt(cx, hy, size * (1.1 + 0.05 * Math.sin(T * 2)), A.glow, 0.35 + white * 0.4);
      creature(k, cx, fy + bob * pop, size * pop, T * 1.6, white, 1);   // (v623 AF: popped by its size, not its picture)
      // rising sparks of its light
      if (!calm) for (let i = 0; i < 12; i++) { const ph = (T * 0.35 + i / 12) % 1, x = cx + Math.sin(i * 2.4 + T * 0.5) * size * 0.75, y = fy - ph * size * 1.5; glowAt(x, y, 4, i % 2 ? A.glow : '#FFFFFF', Math.sin(ph * Math.PI) * 0.8); }
    }
    c.restore();
    // the flash
    if (post > 0 && post < 0.8) { c.fillStyle = '#FFFFFF'; c.globalAlpha = Math.pow(1 - post / 0.8, 2); c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    else if (T > T_BURST - 0.25 && T <= T_BURST) { c.fillStyle = '#FFFFFF'; c.globalAlpha = (T - (T_BURST - 0.25)) / 0.25 * 0.7; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (T > T_CAP && !shown) { shown = true; ov.classList.add('show'); }
    if (T > T_TAP) ov.classList.add('tap');
    if (T > 14) close();
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  function close() {
    if (closing) return; closing = true; ov.classList.remove('in'); ov.classList.add('out');
    setTimeout(() => { cancelAnimationFrame(raf); removeEventListener('resize', fit); ov.remove(); ascending = false; if (done) done(); }, 380);
  }
  ov.addEventListener('click', () => { const T = (performance.now() - t0) / 1000; if (T > T_CAP) close(); else if (T < T_BURST - 0.3) t0 = performance.now() - (T_BURST - 0.3) * 1000; });   // a tap skips ahead to the burst
  return { close };
}
