/* v538 LR: Rift 7's rides, the library and heaven isles (tomes = catalogue, silv = binding, candy = archive).
   Eleven devices of a dreamlike library and the cloud steps of heaven (ink, old gold and leather in the Floating Stacks; silver
   leaf and moonstone in the Silver Margins; pink cotton candy, cream and gold on the Cotton Cloud Steps):
     ladder  the rolling ladder: a brass rail over a run of hung bookshelves; a library ladder rolls along it (slide, dash)
     pgboat  the paper boat: a stream of loose glowing pages; a folded paper boat rides it (surf, hop the flapping books)
     tome    the floating tomes: giant open books to hop across, their pages turning (stones)
     chand   the chandelier: a ring of candles hung over the gap, its gold chain to swing from (chain)
     quill   the quill: a giant quill in an inkwell that flicks the pet out on a star of ink (cannon)
     ribpg   the silver ribbon: a bookmark ribbon of silver unspooling over the gap to surf (surf)
     censer  the censer: a silver censer swung on its chain from a crescent bracket, pastel smoke trailing (chain)
     wing    the angel wings: a trail of feathers and soft light; a pair of white wings carries the pet (surf)
     fount   the holy spring: a marble basin that throws up a column of blue water and light (geyser)
     bell    the heaven bell: a gold bell in a cloud arch that rings and lifts the pet on its peal (steam)
     cpuff   the cotton clouds: pink cotton-candy puffs that squash and bounce (stones)
   Heavy shapes are baked once into sprites (per land where their colours differ); per frame only cheap strokes and additive
   light. The ambient lights of every device ride the GPU through XR.glow (called from the GL over pass). Hooks into
   STORM_ISLES_GL's XR registry the same way as 20zzk3f / 20zzk3g / 20zzk3h. */
const LIB_RIDES = (() => {
  const G = typeof STORM_ISLES_GL !== 'undefined' ? STORM_ISLES_GL : null; if (!G || !G.XR || !G.kit) return null;
  const XR = G.XR, K = G.kit(), { scr, zoomPt, cablePt, ride, cur, tT, still, sideOf, otherEnd, glowA, shadowE, petH, lowFx, onScr, TAU, clamp, lerp, hh } = K;
  const MV = () => (still() ? 0 : 1);
  const SPR = new Map();
  const mk = (key, w, h, f) => { let s = SPR.get(key); if (s !== undefined) return s; s = null; try { if (typeof document !== 'undefined') { const R = 80, cv = document.createElement('canvas'); cv.width = Math.ceil(w * R); cv.height = Math.ceil(h * R); const g = cv.getContext('2d'); g.scale(R, R); f(g); s = { cv, w, h }; } } catch (e) { s = null; } SPR.set(key, s); return s; };
  const put = (c, s, x, y, T, ax, ay) => { if (s) c.drawImage(s.cv, x - ax * T, y - ay * T, s.w * T, s.h * T); };
  const putR = (c, s, x, y, sc, ax, ay, a, fx, fy) => { if (!s) return; c.save(); c.translate(x, y); if (fx || fy) c.scale(fx || 1, fy || 1); if (a) c.rotate(a); c.drawImage(s.cv, -ax * sc, -ay * sc, s.w * sc, s.h * sc); c.restore(); };
  const lit = (c, f) => { c.globalCompositeOperation = 'lighter'; f(); c.globalCompositeOperation = 'source-over'; };
  const rgba = (rgb, a) => `rgba(${rgb},${clamp(a, 0, 1).toFixed(3)})`;
  const st0 = (E, dev) => { const st = dev.st || {}, side = sideOf(E, dev), here = st.at === side; return { st, here, ch: here && (st.mode === 'brew' || st.mode === 'charge') ? clamp(st.charge || 0, 0, 1) : 0, fl: here && st.mode === 'fly' ? 1 : 0, ld: (st.land || 0) * (st.at !== side ? 1 : 0) }; };
  const riding = (X, dev) => { const R = ride(cur(X)); return R && R.dev === dev ? R : null; };
  const poly = (g, P) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
  const path = (c, P, dy) => { c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1] + (dy || 0)) : c.moveTo(p[0], p[1] + (dy || 0))); };
  const quadPts = (a, k, b, n) => { const P = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; P.push([v * v * a[0] + 2 * v * u * k[0] + u * u * b[0], v * v * a[1] + 2 * v * u * k[1] + u * u * b[1]]); } return P; };
  const trackPts = (X, d, n, w) => { const dx = d.b.x - d.a.x, dy = d.b.y - d.a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, C = [], A = [], B = []; for (let i = 0; i <= n; i++) { const Z = zoomPt(d, i / n); C.push(scr(X, Z)); if (w) { A.push(scr(X, { x: Z.x - nx * w, y: Z.y - ny * w, z: Z.z })); B.push(scr(X, { x: Z.x + nx * w, y: Z.y + ny * w, z: Z.z })); } } return { C, A, B, nx, ny }; };
  const twinkle = (c, x, y, r, a) => { if (a <= 0.02) return; c.globalAlpha = clamp(a, 0, 1); c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.2, y); c.lineTo(x, y + r); c.lineTo(x - r * 0.2, y); c.closePath(); c.fill(); c.beginPath(); c.moveTo(x - r, y); c.lineTo(x, y + r * 0.2); c.lineTo(x + r, y); c.lineTo(x, y - r * 0.2); c.closePath(); c.fill(); c.globalAlpha = 1; };
  const softSpr = () => mk('lpuff', 1, 1, g => { const gr = g.createRadialGradient(0.42, 0.4, 0.02, 0.5, 0.5, 0.5); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,240,248,.8)'); gr.addColorStop(1, 'rgba(255,220,236,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1, 1); });
  const mist = (c, x, y, r, a) => { const s = softSpr(); if (!s || a <= 0.02) return; c.globalAlpha = clamp(a, 0, 1); c.drawImage(s.cv, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };

  const LIB = new Set(['ladder', 'pgboat', 'tome', 'chand', 'quill', 'ribpg', 'censer', 'wing', 'fount', 'bell', 'cpuff']);
  const GOLD = '255,210,122', GOLDH = '255,242,204', SILV = '214,224,255', SILVH = '246,248,255', PINK = '255,176,216', PINKH = '255,232,244', SKY = '176,236,255', LILA = '217,166,255', CREAM = '255,246,226', WHT = '255,255,255';
  const OL = 'rgba(20,12,28,.82)';
  /* each land: acc the light it glows with, acc2 a second, spines its books' colours, top its daises' colours */
  const LANDS = { tomes: { acc: GOLD, acc2: LILA, hex: '#FFD27A', hex2: '#D9A6FF', spines: ['#7A2638', '#2E5A6A', '#5A3A7A', '#8A5A20', '#2A4A3A', '#6A2A52'], band: '#E8C070', top: ['#5A4458', '#2E2234', '#140E1A'], wood: ['#5A3420', '#2A160C'] },
    silv: { acc: SILV, acc2: '186,200,255', hex: '#DCE6FF', hex2: '#C8D4FF', spines: ['#34446A', '#5A6680', '#26304C', '#6E7A96', '#44506E', '#7E6A9A'], band: '#E4EAFF', top: ['#F2F5FF', '#B4BED6', '#5E6884'], wood: ['#5A6278', '#262C3C'] },
    candy: { acc: PINK, acc2: GOLD, hex: '#FFB8DC', hex2: '#FFE9A8', spines: ['#FFC4DE', '#C8E4FF', '#FFF0B8', '#E0CCFF', '#C8F4E4', '#FFD8C0'], band: '#FFE2A0', top: ['#FFFFFF', '#FFD6EA', '#F2A0C8'], wood: ['#F4D6B8', '#B8866A'] } };
  let LAST = 'tomes';   // (the land last drawn: the stones caps' hook may get no X, so they take the land from it)
  const landOf = X => { const S = X ? cur(X) : null; const l = S && S.I ? ({ catalogue: 'tomes', binding: 'silv', archive: 'candy' }[S.I.land] || S.I.land) : ''; if (LANDS[l]) LAST = l; return LAST; };
  const LA = X => LANDS[landOf(X)];

  /* ---------- baked pieces ---------- */
  /* a cloud of cotton candy: lobes of pink, lit from the upper left, darker underneath, a white crown */
  const cloudBlob = (g, cx, cy, rx, ry, sd, cols) => { const C = cols || ['#FFFFFF', '#FFE4F0', '#F8B6D6', '#E894C0'], L = [];
    let gr = g.createRadialGradient(cx - rx * 0.2, cy - ry * 0.5, 0, cx, cy, Math.max(rx, ry)); gr.addColorStop(0, C[1]); gr.addColorStop(1, C[3]); g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, rx * 0.9, ry * 0.8, 0, 0, TAU); g.fill();   // (a soft body so no gaps show)
    for (let i = 0; i < 11; i++) { const a = Math.PI * (-0.08 + 1.16 * i / 10), r = Math.min(rx * 0.42, ry * (0.42 + 0.16 * hh(i, sd, 41))); L.push([cx - Math.cos(a) * rx * 0.8, cy + Math.sin(a) * ry * 0.52 + ry * 0.08, r]); }   // (the scalloped rim)
    for (let i = 0; i < 12; i++) { const a = hh(i, sd, 3) * TAU, d = Math.sqrt(hh(i, sd, 5)) * 0.7, r = Math.min(rx, ry) * (0.34 + 0.3 * hh(i, sd, 7)) * (1.1 - d * 0.4); L.push([cx + Math.cos(a) * rx * d * 0.78, cy + Math.sin(a) * ry * d * 0.6 - ry * 0.22, r]); }   // (the heaped crown)
    L.sort((p, q) => p[1] - q[1]);
    for (const [x, y, r] of L) { gr = g.createRadialGradient(x - r * 0.3, y - r * 0.45, r * 0.05, x, y, r); gr.addColorStop(0, C[0]); gr.addColorStop(0.55, C[1]); gr.addColorStop(0.9, C[2]); gr.addColorStop(1, 'rgba(232,148,192,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 4; i++) { const x = cx - rx * 0.35 + rx * 0.25 * i, y = cy - ry * (0.42 + 0.12 * hh(i, sd, 9)); g.beginPath(); g.ellipse(x, y, rx * 0.1, ry * 0.07, -0.3, 0, TAU); g.fill(); } };   // (sugar-bright highlights on top)
  /* a book seen from its side in a stack: its spine (bands of gold, a title plate) or its page edges (gilded), boards top and bottom */
  const bookSide = (g, x0, x1, y0, h, col, band, spine, sd) => { const bh = h * 0.16;
    if (spine) { const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, col); gr.addColorStop(0.5, col); gr.addColorStop(1, '#0C0810'); g.fillStyle = gr; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.quadraticCurveTo(x1 + h * 0.18, y0 + h / 2, x1, y0 + h); g.lineTo(x0, y0 + h); g.quadraticCurveTo(x0 - h * 0.18, y0 + h / 2, x0, y0); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.014; g.stroke();
      g.fillStyle = band; for (const u of [0.1, 0.9]) g.fillRect(lerp(x0, x1, u) - 0.012, y0 + 0.008, 0.024, h - 0.016); g.fillRect(lerp(x0, x1, 0.38), y0 + h * 0.28, (x1 - x0) * 0.24, h * 0.44); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(lerp(x0, x1, 0.4), y0 + h * 0.36, (x1 - x0) * 0.2, h * 0.28);
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 0.01; g.beginPath(); g.moveTo(x0 + 0.02, y0 + h * 0.18); g.lineTo(x1 - 0.02, y0 + h * 0.18); g.stroke(); }
    else { g.fillStyle = col; g.fillRect(x0 - 0.01, y0, x1 - x0 + 0.02, bh); g.fillRect(x0 - 0.01, y0 + h - bh, x1 - x0 + 0.02, bh); const gr = g.createLinearGradient(0, y0 + bh, 0, y0 + h - bh); gr.addColorStop(0, '#FFF6DE'); gr.addColorStop(1, '#C8AE84'); g.fillStyle = gr; g.fillRect(x0 + 0.02, y0 + bh, x1 - x0 - 0.04, h - bh * 2);
      g.strokeStyle = 'rgba(120,90,50,.45)'; g.lineWidth = 0.005; for (let k = 1; k < 4; k++) { const y = y0 + bh + (h - bh * 2) * k / 4; g.beginPath(); g.moveTo(x0 + 0.03, y); g.lineTo(x1 - 0.03, y); g.stroke(); } g.fillStyle = band; g.fillRect(x1 - 0.05, y0 + bh, 0.03, h - bh * 2);
      g.strokeStyle = OL; g.lineWidth = 0.014; g.strokeRect(x0 - 0.01, y0, x1 - x0 + 0.02, h); } };
  /* the plinth every end stands on: the library's a round dais (leather and gold, or moonstone and silver) over a stack of books
     shrinking downward, ribbons hanging off it; heaven's a puff of cotton-candy cloud with a gilt rim */
  const plinthSpr = L => mk('lplin' + L, 1.4, 1.3, g => { const cx = 0.7, ty = 0.42, rx = 0.6, ry = 0.22, P = LANDS[L];
    if (L === 'candy') { cloudBlob(g, cx, ty + 0.16, 0.66, 0.34, 3); cloudBlob(g, cx + 0.06, ty + 0.42, 0.34, 0.2, 5);
      const tg = g.createRadialGradient(cx - 0.15, ty - 0.08, 0.02, cx, ty, rx); tg.addColorStop(0, '#FFFFFF'); tg.addColorStop(0.7, '#FFE8F2'); tg.addColorStop(1, '#F8C4DC'); g.fillStyle = tg; g.beginPath(); g.ellipse(cx, ty, rx * 0.96, ry, 0, 0, TAU); g.fill();
      g.strokeStyle = '#E8B860'; g.lineWidth = 0.02; g.beginPath(); g.ellipse(cx, ty, rx * 0.9, ry * 0.88, 0, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,250,230,.9)'; g.lineWidth = 0.008; g.beginPath(); g.ellipse(cx, ty, rx * 0.9, ry * 0.88, 0, Math.PI * 1.05, Math.PI * 1.9); g.stroke();
      g.fillStyle = '#FFFFFF'; for (let i = 0; i < 7; i++) { const a = Math.PI * (0.1 + 0.8 * i / 6); g.beginPath(); g.arc(cx - Math.cos(a) * rx * 0.92, ty + Math.sin(a) * ry * 0.9, 0.05 + 0.03 * hh(i, 2, 7), 0, TAU); g.fill(); }   // (a fluffed rim)
      return; }
    const sv = L === 'silv';
    for (let k = 0; k < 2; k++) { const x = cx + (k ? 0.22 : -0.18), y = ty + 0.5, gr = g.createLinearGradient(0, y, 0, y + 0.45); gr.addColorStop(0, sv ? '#E4EAFF' : '#B02A40'); gr.addColorStop(1, sv ? '#6E7A9A' : '#4A0E1A'); g.fillStyle = gr; poly(g, [[x - 0.025, y], [x + 0.025, y], [x + 0.03, y + 0.42 + 0.1 * k], [x, y + 0.36 + 0.1 * k], [x - 0.03, y + 0.42 + 0.1 * k]]); g.fill(); }   // (bookmark ribbons hanging)
    for (let b = 2; b >= 0; b--) { const w = rx * (0.96 - b * 0.15), off = (hh(b, 3, sv ? 9 : 5) - 0.5) * 0.12, y0 = ty + 0.04 + b * 0.15; bookSide(g, cx - w + off, cx + w + off, y0, 0.15, P.spines[(b * 2 + (sv ? 1 : 0)) % 6], P.band, b !== 1, b); }
    const tg = g.createRadialGradient(cx - 0.18, ty - 0.08, 0.02, cx, ty, rx); tg.addColorStop(0, P.top[0]); tg.addColorStop(0.55, P.top[1]); tg.addColorStop(1, P.top[2]); g.fillStyle = tg; g.beginPath(); g.ellipse(cx, ty, rx, ry, 0, 0, TAU); g.fill();
    g.strokeStyle = P.band; g.lineWidth = 0.016; for (const f of [0.86, 0.5]) { g.beginPath(); g.ellipse(cx, ty, rx * f, ry * f, 0, 0, TAU); g.stroke(); }
    g.lineWidth = 0.008; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.beginPath(); g.moveTo(cx + Math.cos(a) * rx * 0.52, ty + Math.sin(a) * ry * 0.52); g.lineTo(cx + Math.cos(a) * rx * (k % 3 ? 0.66 : 0.84), ty + Math.sin(a) * ry * (k % 3 ? 0.66 : 0.84)); g.stroke(); }   // (a gilt compass rose)
    g.strokeStyle = OL; g.lineWidth = 0.02; g.beginPath(); g.ellipse(cx, ty, rx, ry, 0, 0, TAU); g.stroke(); g.strokeStyle = sv ? 'rgba(255,255,255,.9)' : 'rgba(255,236,190,.7)'; g.lineWidth = 0.012; g.beginPath(); g.ellipse(cx, ty, rx - 0.018, ry - 0.012, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); });
  const deck = (c, X, x, y, T, k) => { const L = landOf(X), P = LANDS[L]; shadowE(c, x, y + T * 0.14, T * 0.78, T * 0.3, L === 'candy' ? 0.18 : 0.34); put(c, plinthSpr(L), x, y, T, 0.7, 0.57); const yt = y - T * 0.15;
    if (k > 0.02) lit(c, () => { c.strokeStyle = rgba(P.acc, 0.35 + 0.5 * k); c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); c.ellipse(x, yt, T * 0.5, T * 0.18, 0, 0, TAU); c.stroke(); });
    return yt; };
  /* a bookcase: a dark frame, shelves of books in the land's colours, a gilt crown */
  const caseSpr = L => mk('lcase' + L, 1.0, 1.6, g => { const P = LANDS[L], W = P.wood, cand = L === 'candy';
    let gr = g.createLinearGradient(0, 0, 1, 0); gr.addColorStop(0, W[0]); gr.addColorStop(1, W[1]); g.fillStyle = gr; g.fillRect(0.06, 0.16, 0.88, 1.42); g.strokeStyle = OL; g.lineWidth = 0.02; g.strokeRect(0.06, 0.16, 0.88, 1.42);
    g.fillStyle = cand ? '#FFF2F8' : '#0E0A12'; g.fillRect(0.12, 0.24, 0.76, 1.28);
    for (let s = 0; s < 4; s++) { const y1 = 0.24 + (s + 1) * 0.32; let x = 0.13; for (let b = 0; x < 0.86; b++) { const w = 0.05 + 0.05 * hh(b, s, L.length * 7), h = 0.2 + 0.08 * hh(b, s + 9, 3), lean = hh(b, s, 13) < 0.1 ? 0.04 : 0; if (x + w > 0.87) break; g.fillStyle = P.spines[(b + s * 2) % 6]; poly(g, [[x, y1 - 0.02], [x + w, y1 - 0.02], [x + w + lean, y1 - 0.02 - h], [x + lean, y1 - 0.02 - h]]); g.fill(); g.fillStyle = P.band; g.fillRect(x + lean * 0.5, y1 - 0.02 - h * 0.78, w, 0.012); g.fillRect(x + lean * 0.2, y1 - 0.02 - h * 0.25, w, 0.01); g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 0.006; g.stroke(); x += w + 0.004; }
      g.fillStyle = W[0]; g.fillRect(0.1, y1 - 0.02, 0.8, 0.04); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0.1, y1 - 0.02, 0.8, 0.008); }
    gr = g.createLinearGradient(0, 0, 0, 0.18); gr.addColorStop(0, '#FFF0C0'); gr.addColorStop(1, '#A87A30'); g.fillStyle = gr; g.beginPath(); g.moveTo(0.02, 0.18); g.lineTo(0.98, 0.18); g.lineTo(0.92, 0.1); g.quadraticCurveTo(0.5, -0.02, 0.08, 0.1); g.closePath(); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.016; g.stroke();
    g.fillStyle = '#FFF0C0'; g.beginPath(); g.arc(0.5, 0.07, 0.04, 0, TAU); g.fill(); });
  /* the library ladder: two oak rails and rungs, brass hooks at its head and wheels at its foot */
  const ladderSpr = () => mk('lladder', 0.62, 1.7, g => { g.lineCap = 'round';
    for (const [a, b] of [[[0.12, 1.55], [0.18, 0.1]], [[0.5, 1.55], [0.44, 0.1]]]) { g.strokeStyle = '#1A0E08'; g.lineWidth = 0.075; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.strokeStyle = '#8A5634'; g.lineWidth = 0.05; g.stroke(); g.strokeStyle = 'rgba(255,220,170,.45)'; g.lineWidth = 0.014; g.beginPath(); g.moveTo(a[0] - 0.012, a[1]); g.lineTo(b[0] - 0.012, b[1]); g.stroke(); }
    for (let k = 0; k < 8; k++) { const y = 0.28 + k * 0.17, u = (1.55 - y) / 1.45, x0 = lerp(0.12, 0.18, u), x1 = lerp(0.5, 0.44, u); g.strokeStyle = '#1A0E08'; g.lineWidth = 0.045; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.strokeStyle = '#A06A40'; g.lineWidth = 0.028; g.stroke(); }
    g.strokeStyle = '#D8B060'; g.lineWidth = 0.03; for (const x of [0.18, 0.44]) { g.beginPath(); g.moveTo(x, 0.12); g.quadraticCurveTo(x, -0.02, x + 0.08, 0.02); g.stroke(); }
    for (const x of [0.12, 0.5]) { g.fillStyle = '#1A0E08'; g.beginPath(); g.arc(x, 1.6, 0.055, 0, TAU); g.fill(); g.fillStyle = '#D8B060'; g.beginPath(); g.arc(x, 1.6, 0.035, 0, TAU); g.fill(); } });

  /* ======================= ladder: the rolling ladder ======================= */
  XR.ring.ladder = ['255,226,150', 'rgba(232,200,120,.9)'];
  XR.tracks.ladder = (c, X, d, T, t, mv) => { const n = Math.max(10, Math.round(d.len * 3)), { C, A, B } = trackPts(X, d, n, 0.42), lo = lowFx(), P = LA(X); c.lineCap = 'round'; c.lineJoin = 'round';
    const lowR = (A[0][1] + A[n][1]) > (B[0][1] + B[n][1]) ? A : B, hiR = lowR === A ? B : A;
    path(c, C, T * 0.42); c.strokeStyle = 'rgba(10,6,16,.28)'; c.lineWidth = T * 1.05; c.stroke();   // (its shadow on the air below)
    /* the shelf: books stood side by side across the run (seen from above, their spines on the low side), on a board with a front lip */
    c.beginPath(); lowR.forEach((p, i) => i ? c.lineTo(p[0], p[1] + T * 0.16) : c.moveTo(p[0], p[1] + T * 0.16)); for (let i = n; i >= 0; i--) c.lineTo(lowR[i][0], lowR[i][1]); c.closePath(); c.fillStyle = P.wood[1]; c.fill();   // (the board's front edge)
    const m = lo ? 1 : 2, Lp = (p, q, f) => [lerp(p[0], q[0], f), lerp(p[1], q[1], f)];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const f0 = j / m, f1 = (j + 1) / m, a0 = Lp(A[i], A[i + 1], f0), a1 = Lp(A[i], A[i + 1], f1), b0 = Lp(B[i], B[i + 1], f0), b1 = Lp(B[i], B[i + 1], f1), h = hh(i, j, 5), sh = 0.06 + 0.1 * h;
      c.fillStyle = P.spines[(i * m + j) % 6]; poly(c, [Lp(a0, b0, sh), Lp(a1, b1, sh), Lp(a1, b1, 0.97), Lp(a0, b0, 0.97)]); c.fill();   // (the book)
      if (h > 0.25) { const q0 = Lp(a0, a1, 0.22), q1 = Lp(a1, a0, 0.22), r0 = Lp(b0, b1, 0.22), r1 = Lp(b1, b0, 0.22); c.fillStyle = 'rgba(244,232,204,.85)'; poly(c, [Lp(q0, r0, 0.6), Lp(q1, r1, 0.6), Lp(q1, r1, 0.86), Lp(q0, r0, 0.86)]); c.fill(); }   // (its page block, cream)
      if (!lo) { c.strokeStyle = P.band; c.lineWidth = Math.max(1, T * 0.02); const u = lowR === A ? 0.92 : 0.12, p0 = Lp(a0, b0, u), p1 = Lp(a1, b1, u); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke(); }
      c.strokeStyle = 'rgba(10,6,14,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(a1[0], a1[1]); c.lineTo(b1[0], b1[1]); c.stroke(); }
    path(c, lowR); c.strokeStyle = P.wood[0]; c.lineWidth = Math.max(2, T * 0.06); c.stroke(); path(c, lowR, -T * 0.01); c.strokeStyle = 'rgba(255,240,210,.3)'; c.lineWidth = Math.max(1, T * 0.015); c.stroke();
    /* the brass rail it rolls on, on little brackets */
    for (let i = 1; i < n; i += 2) { c.strokeStyle = '#4A3418'; c.lineWidth = Math.max(1, T * 0.035); c.beginPath(); c.moveTo(hiR[i][0], hiR[i][1]); c.lineTo(hiR[i][0], hiR[i][1] + T * 0.3); c.stroke(); }
    path(c, hiR); c.strokeStyle = '#3A2410'; c.lineWidth = Math.max(2, T * 0.1); c.stroke(); c.strokeStyle = '#D8A848'; c.lineWidth = Math.max(1.5, T * 0.06); c.stroke(); c.strokeStyle = 'rgba(255,246,210,.95)'; c.lineWidth = Math.max(1, T * 0.02); path(c, hiR, -T * 0.02); c.stroke();
    path(c, C, T * 0.1); c.strokeStyle = rgba(P.acc, 0.16); c.lineWidth = T * 0.5; c.stroke();   // (a soft lane of light to ride)
    if (mv) lit(c, () => { const m = lo ? 2 : 4; for (let k = 0; k < m; k++) { const u = (t * 0.3 + k / m) % 1, i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i, x = lerp(hiR[i][0], hiR[i + 1][0], f), y = lerp(hiR[i][1], hiR[i + 1][1], f), al = Math.sin(Math.PI * u); glowA(c, x, y, T * 0.4, GOLD, 0.5 * al); c.fillStyle = rgba(GOLDH, al); twinkle(c, x, y - T * 0.02, T * 0.12, al); } });   // (gold glints running along the rail)
    if (mv && !lo) { c.fillStyle = rgba(GOLDH, 0.9); for (let k = 0; k < 5; k++) { const u = (t * 0.12 + k / 5) % 1, p = scr(X, zoomPt(d, u)); c.globalAlpha = Math.sin(Math.PI * u) * 0.8; c.beginPath(); c.arc(p[0] + Math.sin(t + k * 2) * T * 0.3, p[1] - T * (0.3 + 0.3 * Math.abs(Math.sin(t * 0.7 + k))), Math.max(1, T * 0.03), 0, TAU); c.fill(); } c.globalAlpha = 1; } };   // (dust motes in the lamplight)
  XR.ends.ladder = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), R = riding(X, dev), side = sideOf(E, dev), away = R && R.from === side, yt = deck(c, X, x, y, T, 0), O = otherEnd(E, dev), ux = Math.sign(X.sx(O.x) - x) || 1, L = landOf(X);
    put(c, caseSpr(L), x - ux * T * 0.22, yt + T * 0.08, T * 0.95, 0.5, 1.6);
    if (!away) putR(c, ladderSpr(), x + ux * T * 0.12, yt + T * 0.05, T * 0.82, 0.31, 1.62, ux * -0.18);
    lit(c, () => glowA(c, x - ux * T * 0.22, yt - T * 1.55, T * 0.5, GOLD, 0.25 + (away ? 0.3 : 0)));
    if (mv) { c.fillStyle = rgba(GOLDH, 1); twinkle(c, x - ux * T * 0.22, yt - T * 1.52, T * 0.1, 0.5 + 0.5 * Math.sin(t * 2.3 + E.x)); } };

  /* ======================= pgboat: the paper boat ======================= */
  const boatSpr = () => mk('lboat', 1.3, 0.8, g => { const cx = 0.65;
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(cx, 0.68, 0.5, 0.08, 0, 0, TAU); g.fill();
    let gr = g.createLinearGradient(0, 0.4, 0, 0.66); gr.addColorStop(0, '#FFFDF4'); gr.addColorStop(1, '#D8C8A4'); g.fillStyle = gr; poly(g, [[0.08, 0.38], [1.22, 0.38], [1.0, 0.66], [0.3, 0.66]]); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.016; g.stroke();   // (the hull)
    g.fillStyle = '#E8DCC0'; poly(g, [[0.08, 0.38], [0.3, 0.66], [0.4, 0.42]]); g.fill(); poly(g, [[1.22, 0.38], [1.0, 0.66], [0.9, 0.42]]); g.fill();
    gr = g.createLinearGradient(0.3, 0, 1.0, 0); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(1, '#E4D6B6'); g.fillStyle = gr; poly(g, [[0.36, 0.42], [cx, 0.04], [0.94, 0.42]]); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.014; g.stroke();   // (the sail, folded up from the middle)
    g.strokeStyle = 'rgba(150,120,80,.5)'; g.lineWidth = 0.006; g.beginPath(); g.moveTo(cx, 0.04); g.lineTo(cx, 0.42); g.stroke(); for (let k = 0; k < 5; k++) { const y = 0.16 + k * 0.05; g.beginPath(); g.moveTo(cx - (y - 0.04) * 0.65 + 0.03, y); g.lineTo(cx - 0.02, y); g.moveTo(cx + 0.02, y); g.lineTo(cx + (y - 0.04) * 0.6 - 0.04, y); g.stroke(); }   // (lines of writing on the folded page)
    g.strokeStyle = '#D8A848'; g.lineWidth = 0.014; g.beginPath(); g.moveTo(0.14, 0.42); g.lineTo(1.16, 0.42); g.stroke(); });
  const pageQ = (c, x, y, s, a, al, fill) => { const ca = Math.cos(a) * s, sa = Math.sin(a) * s; c.globalAlpha = al; c.fillStyle = fill; poly(c, [[x - ca - sa * 0.7, y - sa * 0.5 + ca * 0.35], [x + ca - sa * 0.7, y + sa * 0.5 + ca * 0.35], [x + ca + sa * 0.7, y + sa * 0.5 - ca * 0.35], [x - ca + sa * 0.7, y - sa * 0.5 - ca * 0.35]]); c.fill(); c.globalAlpha = 1; };
  XR.tracks.pgboat = (c, X, d, T, t, mv) => { const n = Math.max(10, Math.round(d.len * 3)), { C, A, B } = trackPts(X, d, n, 0.4), lo = lowFx(), P = LA(X), fl = mv ? t : 0; c.lineCap = 'round'; c.lineJoin = 'round';
    path(c, C, T * 0.3); c.strokeStyle = 'rgba(20,12,30,.22)'; c.lineWidth = T * 0.95; c.stroke();
    lit(c, () => { path(c, C, T * 0.08); c.strokeStyle = rgba(P.acc, 0.22); c.lineWidth = T * 0.95; c.stroke(); c.strokeStyle = rgba(GOLDH, 0.22); c.lineWidth = T * 0.5; c.stroke(); c.strokeStyle = rgba(WHT, 0.25); c.lineWidth = T * 0.16; c.stroke(); });   // (a river of soft light)
    for (const [Rl, o] of [[A, 0], [B, 1]]) { c.beginPath(); for (let i = 0; i <= n; i++) { const p = Rl[i], w = Math.sin(i * 1.2 - fl * 2.5 + o * 2) * T * 0.04; if (i) c.lineTo(p[0], p[1] + T * 0.08 + w); else c.moveTo(p[0], p[1] + T * 0.08 + w); } c.strokeStyle = rgba(GOLDH, 0.5); c.lineWidth = Math.max(1, T * 0.025); c.stroke(); }
    const m = Math.max(6, Math.round(d.len * (lo ? 1.5 : 3))), off = mv ? (t * 0.16) % (1 / m) : 0;
    for (let k = 0; k < m; k++) { const u = k / m + off; if (u > 1) continue; const s = Math.sin(Math.PI * u), h1 = hh(k, 3, 9), h2 = hh(k, 5, 9), Z = zoomPt(d, u), w = (h1 - 0.5) * 0.7, p = scr(X, { x: Z.x + w * 0.0, y: Z.y, z: Z.z }), sx = p[0] + (h2 - 0.5) * T * 0.7, sy = p[1] + T * 0.08 - (mv ? Math.abs(Math.sin(t * 2 + k * 1.3)) * T * 0.06 : 0), a = (h1 - 0.5) * 1.2 + (mv ? Math.sin(t * 1.5 + k) * 0.25 : 0);
      pageQ(c, sx, sy, T * (0.14 + 0.06 * h2), a, 0.92 * s, k % 3 ? '#FFF8E6' : '#F4E6C4'); if (!lo && k % 2 === 0) { c.strokeStyle = rgba('150,120,80', 0.45 * s); c.lineWidth = 1; c.beginPath(); c.moveTo(sx - T * 0.07, sy); c.lineTo(sx + T * 0.06, sy + a * T * 0.04); c.stroke(); } }   // (loose pages drifting down the stream)
    if (mv && !lo) { c.fillStyle = rgba(GOLDH, 1); for (let k = 0; k < 4; k++) { const u = (t * 0.22 + k / 4) % 1, p = scr(X, zoomPt(d, u)); twinkle(c, p[0] + Math.sin(t * 2 + k) * T * 0.3, p[1] - T * 0.15, T * 0.08, Math.sin(Math.PI * u) * 0.8); } } };
  XR.ends.pgboat = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), R = riding(X, dev), side = sideOf(E, dev), away = R && R.from === side, yt = deck(c, X, x, y, T, 0), O = otherEnd(E, dev), ux = Math.sign(X.sx(O.x) - x) || 1;
    for (let k = 0; k < 3; k++) pageQ(c, x + (k - 1) * T * 0.3, yt + T * 0.02 + (k % 2) * T * 0.04, T * 0.15, (k - 1) * 0.5, 0.95, '#F8EED4');   // (spilled pages)
    if (!away) { const s = boatSpr(), b = mv ? Math.sin(t * 1.6 + E.x) * T * 0.03 : 0; if (s) { c.save(); c.translate(x, yt - T * 0.1 + b); c.scale(ux, 1); c.rotate(mv ? Math.sin(t * 1.2) * 0.04 : 0); c.drawImage(s.cv, -T * 0.55, -T * 0.55, T * 1.1, T * 0.68); c.restore(); } }
    lit(c, () => glowA(c, x, yt - T * 0.2, T * 0.7, GOLDH, away ? 0.35 : 0.18)); };

  /* ======================= tome: the floating tomes ======================= */
  /* an open book, its pages bowed up from the spine, gold on every edge; the land tints the cover */
  const tomeSpr = L => mk('ltome' + L, 1.0, 0.64, g => { const P = LANDS[L], cov = L === 'candy' ? '#F2A0C8' : L === 'silv' ? '#4A5878' : '#5A2A5A', cx = 0.5;
    g.fillStyle = cov; poly(g, [[0.02, 0.3], [cx, 0.42], [0.98, 0.3], [0.96, 0.4], [cx, 0.54], [0.04, 0.4]]); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.014; g.stroke();   // (the cover, spread under)
    g.fillStyle = P.band; poly(g, [[0.04, 0.36], [cx, 0.48], [0.96, 0.36], [0.96, 0.38], [cx, 0.5], [0.04, 0.38]]); g.fill();   // (gilt page edges)
    for (const s of [-1, 1]) { const ox = cx + s * 0.44, gr = g.createLinearGradient(cx, 0, ox, 0); gr.addColorStop(0, '#D8C8A0'); gr.addColorStop(0.25, '#FFF8E8'); gr.addColorStop(1, '#F0E2C4'); g.fillStyle = gr;
      g.beginPath(); g.moveTo(cx, 0.44); g.quadraticCurveTo(cx + s * 0.2, 0.14, ox, 0.22); g.lineTo(ox, 0.34); g.quadraticCurveTo(cx + s * 0.22, 0.28, cx, 0.46); g.closePath(); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.012; g.stroke();
      g.strokeStyle = 'rgba(110,80,60,.45)'; g.lineWidth = 0.005; for (let k = 0; k < 5; k++) { const f = 0.25 + k * 0.13; g.beginPath(); g.moveTo(cx + s * 0.44 * f, 0.36 - 0.12 * f + 0.03); g.lineTo(cx + s * 0.44 * (f + 0.1), 0.36 - 0.12 * (f + 0.1) + 0.03); g.stroke(); }   // (lines of text)
      g.strokeStyle = P.band; g.lineWidth = 0.01; g.beginPath(); g.moveTo(ox, 0.22); g.lineTo(ox, 0.34); g.stroke(); }
    g.fillStyle = L === 'silv' ? '#C8D4FF' : '#B02A40'; poly(g, [[cx - 0.015, 0.44], [cx + 0.015, 0.44], [cx + 0.02, 0.62], [cx, 0.58], [cx - 0.02, 0.62]]); g.fill(); });   // (a ribbon bookmark hanging off the spine)
  XR.cap.tome = (c, x, yt, rx, h, k, t, ph, T, X) => { const mv = MV(), L = landOf(X), P = LANDS[L], y = yt + (mv ? Math.sin(t * 1.2 + ph) * T * 0.06 : 0), s = rx / 0.45;
    c.fillStyle = 'rgba(16,8,24,.2)'; c.beginPath(); c.ellipse(x, yt + h, rx * 0.8, rx * 0.28, 0, 0, TAU); c.fill();
    lit(c, () => glowA(c, x, y + rx * 0.2, rx * (1.4 + 1.2 * k), P.acc, 0.14 + 0.45 * k)); put(c, tomeSpr(L), x, y, s, 0.5, 0.36);
    if (mv) { const f = ((t * 0.45 + ph * 0.3) % 1), sd = f < 0.5 ? 1 : -1, a = Math.PI * Math.min(1, f * 2) * (f < 0.5 ? 1 : 0), w = Math.cos(a) * rx * 0.85;   // (one page turning over)
      if (f < 0.5) { c.fillStyle = 'rgba(255,250,236,.95)'; c.beginPath(); c.moveTo(x, y + s * 0.08); c.quadraticCurveTo(x + w * 0.5, y - s * (0.2 + 0.18 * Math.sin(a)), x + w, y - s * (0.12 + 0.12 * Math.sin(a))); c.lineTo(x + w, y - s * 0.02); c.quadraticCurveTo(x + w * 0.5, y - s * 0.06, x, y + s * 0.1); c.closePath(); c.fill(); c.strokeStyle = rgba(GOLD, 0.8); c.lineWidth = Math.max(1, T * 0.015); c.stroke(); } void sd; }
    if (k > 0.05) { c.strokeStyle = rgba(P.acc, k); c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); c.ellipse(x, y, rx * (1 + (1 - k) * 0.8), rx * 0.45 * (1 + (1 - k) * 0.8), 0, 0, TAU); c.stroke(); }
    if (mv) { const a = t * 1.4 + ph; c.fillStyle = rgba(GOLDH, 1); twinkle(c, x + Math.cos(a) * rx * 1.0, y + Math.sin(a) * rx * 0.4 - T * 0.12, T * 0.07, 0.4 + 0.5 * Math.sin(a * 2)); } };
  XR.ends.tome = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), S = st0(E, dev), k = Math.max(S.ch, S.ld), yt = deck(c, X, x, y, T, k), L = landOf(X), P = LANDS[L];
    c.strokeStyle = rgba(P.acc, 0.4 + 0.5 * k); c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); c.ellipse(x, yt, T * 0.32, T * 0.12, 0, 0, TAU); c.stroke();
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + (mv ? t * 0.25 : 0); c.beginPath(); c.moveTo(x + Math.cos(a) * T * 0.24, yt + Math.sin(a) * T * 0.09); c.lineTo(x + Math.cos(a) * T * 0.32, yt + Math.sin(a) * T * 0.12); c.stroke(); }   // (a ring of runes, turning)
    if (k > 0.03) lit(c, () => glowA(c, x, yt - T * 0.15, T * (0.6 + 0.6 * k), P.acc, 0.25 + 0.45 * k));
    const fl = mv ? Math.sin(t * 2 + E.x) * T * 0.05 : 0; put(c, tomeSpr(L), x, yt - T * (0.5 + 0.3 * k) + fl, T * 0.55, 0.5, 0.36);   // (a small open book hovering over the dais)
    if (mv && !lowFx()) { c.fillStyle = rgba(GOLDH, 1); for (let i = 0; i < 3; i++) { const f = (t * 0.6 + i / 3) % 1; twinkle(c, x + Math.sin(i * 2 + t) * T * 0.25, yt - T * (0.4 + 0.6 * f), T * 0.06, (1 - f) * 0.9); } } };

  /* ======================= chand: the chandelier ======================= */
  const chandSpr = () => mk('lchand', 1.4, 1.0, g => { const cx = 0.7, cy = 0.5;
    g.strokeStyle = '#6A4818'; g.lineWidth = 0.03; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.26, ex = cx + Math.cos(a) * 0.52, ey = cy + Math.sin(a) * 0.17; g.beginPath(); g.moveTo(cx, cy + 0.12); g.quadraticCurveTo((cx + ex) / 2, cy + 0.26, ex, ey); g.stroke(); }   // (arms)
    const ring = (rx, ry, w) => { g.strokeStyle = '#3A2408'; g.lineWidth = w + 0.02; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.stroke(); const gr = g.createLinearGradient(0, cy - ry, 0, cy + ry); gr.addColorStop(0, '#FFF0B8'); gr.addColorStop(0.5, '#D8A040'); gr.addColorStop(1, '#8A5A18'); g.strokeStyle = gr; g.lineWidth = w; g.stroke(); };
    ring(0.52, 0.17, 0.035);
    let gr = g.createLinearGradient(cx - 0.1, 0, cx + 0.1, 0); gr.addColorStop(0, '#8A5A18'); gr.addColorStop(0.4, '#FFE6A0'); gr.addColorStop(1, '#6A4010'); g.fillStyle = gr; g.beginPath(); g.moveTo(cx - 0.05, 0.06); g.quadraticCurveTo(cx - 0.12, cy, cx - 0.04, cy + 0.2); g.lineTo(cx + 0.04, cy + 0.2); g.quadraticCurveTo(cx + 0.12, cy, cx + 0.05, 0.06); g.closePath(); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.012; g.stroke();   // (the gilt stem)
    g.fillStyle = '#FFE6A0'; g.beginPath(); g.arc(cx, cy + 0.24, 0.04, 0, TAU); g.fill(); g.strokeStyle = OL; g.stroke();
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, ex = cx + Math.cos(a) * 0.44, ey = cy + Math.sin(a) * 0.15 + 0.04; g.strokeStyle = 'rgba(255,240,200,.6)'; g.lineWidth = 0.006; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex, ey + 0.1); g.stroke(); g.fillStyle = 'rgba(230,240,255,.9)'; poly(g, [[ex - 0.018, ey + 0.1], [ex, ey + 0.18], [ex + 0.018, ey + 0.1], [ex, ey + 0.07]]); g.fill(); }   // (crystal drops)
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.26, ex = cx + Math.cos(a) * 0.52, ey = cy + Math.sin(a) * 0.17; g.fillStyle = '#C89038'; g.beginPath(); g.ellipse(ex, ey, 0.05, 0.018, 0, 0, TAU); g.fill(); gr = g.createLinearGradient(ex - 0.025, 0, ex + 0.025, 0); gr.addColorStop(0, '#E8DCC4'); gr.addColorStop(0.5, '#FFFCF2'); gr.addColorStop(1, '#C8B898'); g.fillStyle = gr; g.fillRect(ex - 0.022, ey - 0.13, 0.044, 0.13); g.strokeStyle = OL; g.lineWidth = 0.008; g.strokeRect(ex - 0.022, ey - 0.13, 0.044, 0.13); } });   // (six candles; their flames are drawn live)
  const CANDLES = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.26; CANDLES.push([Math.cos(a) * 0.52, Math.sin(a) * 0.17 - 0.13 - 0.0, Math.sin(a)]); }
  const flame = (c, x, y, s, t, i, mv) => { const fl = mv ? 0.85 + 0.15 * Math.sin(t * 13 + i * 2.1) + 0.08 * Math.sin(t * 29 + i) : 1, sw = mv ? Math.sin(t * 5 + i) * s * 0.15 : 0;
    lit(c, () => { glowA(c, x, y - s * 0.4, s * 2.2, '255,190,90', 0.35 * fl); const gr = c.createRadialGradient(x, y - s * 0.3, 0, x, y - s * 0.4, s * 0.8); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.5, 'rgba(255,214,120,.9)'); gr.addColorStop(1, 'rgba(255,140,40,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(x - s * 0.3, y); c.quadraticCurveTo(x - s * 0.3, y - s * 0.6 * fl, x + sw, y - s * 1.2 * fl); c.quadraticCurveTo(x + s * 0.3, y - s * 0.6 * fl, x + s * 0.3, y); c.closePath(); c.fill(); }); };
  XR.zip.chand = (c, X, dev, T, R, me) => { const t = tT(X), mv = MV(), st = dev.st || {}, rd = R && R.dev === dev && R.kind === 'zip' && me, hot = rd && R.pumped ? 1 : 0, sw = rd ? (R.sway || 0) : 0, lo = lowFx();
    const P = scr(X, { x: (dev.a.tx + dev.b.tx) / 2, y: (dev.a.ty + dev.b.ty) / 2, z: Math.max(dev.a.z, dev.b.z) + 1.4 + dev.len * 0.22 }), Q = rd ? [X.sx(me.x), X.sy(me.y) - ((me.z || 0) + petH(me) * 0.9) * T] : scr(X, cablePt(dev, clamp(st.u ?? 0.5, 0, 1)));
    const hx = P[0], hy = P[1] - T * 0.2, L = Math.hypot(Q[0] - hx, Q[1] - hy) || 1, ux = (Q[0] - hx) / L, uy = (Q[1] - hy) / L, sc = T * 1.15;
    c.strokeStyle = rgba(GOLD, 0.35); c.lineWidth = Math.max(1, T * 0.03); c.beginPath(); c.moveTo(hx, hy - sc * 0.45); c.lineTo(hx, hy - T * 2.2); c.stroke();   // (its chain up into the dark)
    lit(c, () => glowA(c, hx, hy - T * 0.1, T * (1.6 + 0.6 * hot), '255,200,110', 0.22 + 0.25 * hot));
    if (mv && rd) for (let k = 1; k <= 3; k++) { const a = Math.atan2(ux, uy) - sw * 0.08 * k * Math.sign(ux || 1); c.strokeStyle = rgba(GOLD, 0.16 / k); c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + Math.sin(a) * L, hy + Math.cos(a) * L); c.stroke(); }
    const rk = mv ? Math.sin(t * 1.1) * 0.04 + sw * 0.02 : 0; putR(c, chandSpr(), hx, hy, sc, 0.7, 0.5, rk);
    for (let i = 0; i < 6; i++) { const [ox, oy] = CANDLES[i], ca = Math.cos(rk), sa = Math.sin(rk); flame(c, hx + (ox * ca - oy * sa) * sc, hy + (ox * sa + oy * ca) * sc, T * 0.13, t, i, mv); }
    const m = Math.max(5, Math.min(14, Math.round(L / (T * 0.22)))), ang = Math.atan2(uy, ux);   // (the gold chain, link by link, alternating face-on and edge-on)
    for (let i = 0; i < m; i++) { const f = (i + 0.5) / m, cx = lerp(hx, Q[0], f), cy = lerp(hy + T * 0.25, Q[1], f), lw = Math.max(T * 0.09, L / m * 0.62); c.save(); c.translate(cx, cy); c.rotate(ang); c.strokeStyle = '#3A2408'; c.lineWidth = Math.max(1.5, T * 0.05); c.beginPath(); if (i % 2) c.ellipse(0, 0, lw * 0.95, Math.max(lw * 0.42, T * 0.05), 0, 0, TAU); else { c.moveTo(-lw * 0.95, 0); c.lineTo(lw * 0.95, 0); } c.stroke(); c.strokeStyle = i % 2 ? '#E8B850' : '#FFE6A0'; c.lineWidth = Math.max(1, T * 0.028); c.stroke(); c.restore(); }
    const gx = Q[0] - ux * T * (rd ? 0.3 : 0), gy = Q[1] - uy * T * (rd ? 0.3 : 0); c.strokeStyle = '#3A2408'; c.lineWidth = Math.max(2, T * 0.08); c.beginPath(); c.ellipse(gx, gy, T * 0.17, T * 0.13, ang, 0, TAU); c.stroke(); c.strokeStyle = '#F0C860'; c.lineWidth = Math.max(1, T * 0.045); c.stroke();   // (a gold ring to grip)
    if (!rd) lit(c, () => glowA(c, gx, gy, T * 0.4, GOLD, 0.28 + 0.12 * Math.sin(t * 2.4)));
    if (rd && mv && !lo) { c.fillStyle = rgba(GOLDH, 1); for (let i = 0; i < 6; i++) { const k = (t * 1.5 + i / 6) % 1; twinkle(c, Q[0] - ux * T * k * 1.2 + (hh(i, 1, 9) - 0.5) * T * 0.5, Q[1] - uy * T * k * 1.2 + (hh(i, 2, 9) - 0.5) * T * 0.3 + k * T * 0.3, T * 0.07, 1 - k); } }   // (sparks of wax-light falling off the swing)
    return true; };
  const lampPost = (c, x, yt, T, t, mv, i, metal) => { const top = yt - T * 1.05, gold = metal !== 'silv';
    c.strokeStyle = '#1A1008'; c.lineWidth = Math.max(2, T * 0.09); c.beginPath(); c.moveTo(x, yt); c.lineTo(x, top + T * 0.15); c.stroke(); c.strokeStyle = gold ? '#D8A848' : '#C8D2EC'; c.lineWidth = Math.max(1, T * 0.05); c.stroke();
    c.beginPath(); c.moveTo(x, top + T * 0.2); c.quadraticCurveTo(x + T * 0.28, top + T * 0.1, x + T * 0.3, top + T * 0.3); c.stroke();
    c.fillStyle = gold ? '#C89038' : '#AEB8D4'; c.beginPath(); c.ellipse(x, top + T * 0.15, T * 0.12, T * 0.04, 0, 0, TAU); c.fill(); c.fillStyle = '#FFF8E8'; c.fillRect(x - T * 0.035, top - T * 0.05, T * 0.07, T * 0.2); flame(c, x, top - T * 0.05, T * 0.12, t, i, mv); };
  XR.ends.chand = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), yt = deck(c, X, x, y, T, 0); lampPost(c, x - T * 0.18, yt + T * 0.02, T, t, mv, E.x | 0, 'gold'); };

  /* ======================= quill: the quill launcher ======================= */
  const inkSpr = L => mk('link' + L, 0.9, 0.8, g => { const cx = 0.45, glass = L === 'candy' ? ['#FFE4F2', '#F2A0C8', '#B05A88'] : L === 'silv' ? ['#E8EEFF', '#7884A8', '#2A3250'] : ['#5A4A78', '#2A1C40', '#0C0816'];
    let gr = g.createRadialGradient(cx - 0.12, 0.38, 0.03, cx, 0.48, 0.38); gr.addColorStop(0, glass[0]); gr.addColorStop(0.5, glass[1]); gr.addColorStop(1, glass[2]); g.fillStyle = gr; g.beginPath(); g.moveTo(cx - 0.18, 0.2); g.quadraticCurveTo(cx - 0.42, 0.3, cx - 0.36, 0.62); g.quadraticCurveTo(cx, 0.78, cx + 0.36, 0.62); g.quadraticCurveTo(cx + 0.42, 0.3, cx + 0.18, 0.2); g.closePath(); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.016; g.stroke();   // (a round ink bottle)
    g.fillStyle = 'rgba(80,40,140,.55)'; g.beginPath(); g.ellipse(cx, 0.52, 0.3, 0.14, 0, 0, Math.PI); g.fill();
    gr = g.createLinearGradient(cx - 0.2, 0, cx + 0.2, 0); gr.addColorStop(0, '#8A5A18'); gr.addColorStop(0.4, '#FFE6A0'); gr.addColorStop(1, '#6A4010'); g.fillStyle = gr; g.fillRect(cx - 0.2, 0.1, 0.4, 0.12); g.strokeStyle = OL; g.lineWidth = 0.012; g.strokeRect(cx - 0.2, 0.1, 0.4, 0.12);   // (its gilt collar)
    g.fillStyle = '#140A20'; g.beginPath(); g.ellipse(cx, 0.1, 0.16, 0.05, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 0.012; g.beginPath(); g.ellipse(cx - 0.18, 0.42, 0.04, 0.12, 0.3, 0, TAU); g.stroke(); });
  const quillSpr = () => mk('lquill', 0.5, 1.8, g => { const cx = 0.25; g.lineCap = 'round';
    const gr = g.createLinearGradient(0, 0, 0.5, 0); gr.addColorStop(0, '#E8ECFF'); gr.addColorStop(0.5, '#FFFFFF'); gr.addColorStop(1, '#C8D0EC'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(cx, 1.55); g.quadraticCurveTo(cx - 0.3, 0.9, cx - 0.12, 0.05); g.quadraticCurveTo(cx + 0.02, 0.3, cx + 0.04, 0.4); g.quadraticCurveTo(cx + 0.26, 0.8, cx + 0.02, 1.55); g.closePath(); g.fill(); g.strokeStyle = 'rgba(40,40,80,.7)'; g.lineWidth = 0.014; g.stroke();   // (the vane)
    g.strokeStyle = 'rgba(150,160,200,.55)'; g.lineWidth = 0.006; for (let k = 0; k < 14; k++) { const y = 0.2 + k * 0.09, s = k % 2 ? 1 : -1; g.beginPath(); g.moveTo(cx - 0.01 * (1 - y), y); g.lineTo(cx + s * (0.12 + 0.03 * Math.sin(k)), y - 0.1); g.stroke(); }
    g.strokeStyle = '#B8A070'; g.lineWidth = 0.022; g.beginPath(); g.moveTo(cx - 0.1, 0.1); g.quadraticCurveTo(cx - 0.02, 0.9, cx + 0.01, 1.78); g.stroke();   // (the shaft)
    g.fillStyle = '#D8A848'; poly(g, [[cx - 0.03, 1.56], [cx + 0.04, 1.56], [cx + 0.012, 1.8]]); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.01; g.stroke(); });   // (a gold nib)
  const starPath = (c, x, y, r, a, n) => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const rr = i % 2 ? r * 0.45 : r, aa = a + i * Math.PI / n; if (i) c.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); else c.moveTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr); } c.closePath(); };
  const inkStarSpr = () => mk('lstar', 1, 1, g => { const gr = g.createRadialGradient(0.5, 0.5, 0.02, 0.5, 0.5, 0.48); gr.addColorStop(0, 'rgba(255,250,230,1)'); gr.addColorStop(0.35, 'rgba(255,214,122,.95)'); gr.addColorStop(0.7, 'rgba(160,90,220,.7)'); gr.addColorStop(1, 'rgba(60,20,110,0)'); g.fillStyle = gr; starPath(g, 0.5, 0.5, 0.48, -Math.PI / 2, 5); g.fill(); g.strokeStyle = 'rgba(255,240,200,.9)'; g.lineWidth = 0.02; starPath(g, 0.5, 0.5, 0.3, -Math.PI / 2, 5); g.stroke(); });
  XR.ends.quill = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), S = st0(E, dev), O = otherEnd(E, dev), ux = Math.sign(X.sx(O.x) - x) || 1, yt = deck(c, X, x, y, T, S.ch), ch = S.ch, fl = S.fl, L = landOf(X);
    const bx = x - ux * T * 0.08, by = yt + T * 0.05; put(c, inkSpr(L), bx, by, T * 0.9, 0.45, 0.72);
    const aim = -ux * (0.35 + 0.3 * ch - (fl ? 0.5 : 0)) + (mv ? Math.sin(t * 1.3 + E.x) * 0.03 : 0); putR(c, quillSpr(), bx, by - T * 0.6, T * 0.95, 0.26, 1.62, aim);   // (the quill dipped in the bottle, drawn back to flick)
    if (ch > 0.02) { lit(c, () => glowA(c, bx, by - T * 0.6, T * (0.5 + 0.7 * ch), LILA, 0.3 + 0.5 * ch)); if (mv) { c.fillStyle = rgba(GOLDH, 1); for (let i = 0; i < 6; i++) { const f = (t * 1.6 + i / 6) % 1, a = i * 1.05 + t; twinkle(c, bx + Math.cos(a) * T * 0.6 * (1 - f), by - T * 0.6 + Math.sin(a) * T * 0.35 * (1 - f), T * 0.08, ch * f); } } }   // (ink stars gathering on the nib)
    if (fl && mv) lit(c, () => { glowA(c, bx + ux * T * 0.4, by - T * 1.1, T * 0.9, GOLD, 0.5); }); };

  /* ======================= ribpg: the silver ribbon ======================= */
  XR.tracks.ribpg = (c, X, d, T, t, mv) => { const n = Math.max(12, Math.round(d.len * 4)), { C, nx, ny } = trackPts(X, d, n, 0), lo = lowFx(); c.lineCap = 'round'; c.lineJoin = 'round';
    path(c, C, T * 0.32); c.strokeStyle = 'rgba(20,20,40,.2)'; c.lineWidth = T * 0.6; c.stroke();
    const tw = mv ? t * 1.2 : 0, A = [], B = []; for (let i = 0; i <= n; i++) { const u = i / n, w = T * 0.32 * Math.cos(u * Math.PI * 3 + tw), p = C[i]; A.push([p[0] + nx * w * 0.6, p[1] + T * 0.08 - Math.abs(w) * 0.25 + w * 0.2]); B.push([p[0] - nx * w * 0.6, p[1] + T * 0.08 + Math.abs(w) * 0.25 - w * 0.2]); }   // (a ribbon twisting as it runs: its width swells and pinches)
    for (let i = 0; i < n; i++) { const w = Math.cos((i + 0.5) / n * Math.PI * 3 + tw), sh = 0.5 + 0.5 * w; c.fillStyle = `rgb(${Math.round(120 + 120 * sh)},${Math.round(130 + 115 * sh)},${Math.round(170 + 85 * sh)})`; poly(c, [A[i], A[i + 1], B[i + 1], B[i]]); c.fill(); }
    path(c, A); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = Math.max(1, T * 0.02); c.stroke(); path(c, B); c.strokeStyle = 'rgba(80,90,130,.8)'; c.stroke();
    if (mv) lit(c, () => { const m = lo ? 2 : 4; for (let k = 0; k < m; k++) { const u = (t * 0.35 + k / m) % 1, i = Math.min(n - 1, Math.floor(u * n)), p = C[i]; glowA(c, p[0], p[1] + T * 0.08, T * 0.5, SILVH, 0.5 * Math.sin(Math.PI * u)); } });   // (a sheen sliding down it)
    if (mv && !lo) { c.fillStyle = rgba(SILVH, 1); for (let k = 0; k < 5; k++) { const i = Math.floor(hh(k, Math.floor(t * 0.9), 11) * n); twinkle(c, C[i][0], C[i][1] - T * 0.05, T * 0.09, Math.sin(((t * 0.9) % 1) * Math.PI)); } } };
  const spoolSpr = () => mk('lspool', 0.9, 1.0, g => { const cx = 0.45;
    for (const y of [0.85, 0.2]) { const gr = g.createLinearGradient(cx - 0.4, 0, cx + 0.4, 0); gr.addColorStop(0, '#5E6884'); gr.addColorStop(0.4, '#F2F5FF'); gr.addColorStop(1, '#6E7894'); g.fillStyle = gr; g.beginPath(); g.ellipse(cx, y, 0.4, 0.12, 0, 0, TAU); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.014; g.stroke(); }
    const gr = g.createLinearGradient(cx - 0.3, 0, cx + 0.3, 0); gr.addColorStop(0, '#8894B8'); gr.addColorStop(0.45, '#FFFFFF'); gr.addColorStop(1, '#7A86A8'); g.fillStyle = gr; g.fillRect(cx - 0.3, 0.2, 0.6, 0.65);
    g.strokeStyle = 'rgba(90,100,140,.5)'; g.lineWidth = 0.008; for (let k = 0; k < 10; k++) { const y = 0.24 + k * 0.06; g.beginPath(); g.moveTo(cx - 0.3, y); g.quadraticCurveTo(cx, y + 0.04, cx + 0.3, y); g.stroke(); }
    g.fillStyle = '#F2F5FF'; g.beginPath(); g.ellipse(cx, 0.2, 0.4, 0.12, 0, 0, TAU); g.fill(); g.strokeStyle = OL; g.stroke(); g.fillStyle = '#AEB8D4'; g.beginPath(); g.ellipse(cx, 0.2, 0.08, 0.03, 0, 0, TAU); g.fill(); });
  XR.ends.ribpg = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), R = riding(X, dev), side = sideOf(E, dev), away = R && R.from === side, yt = deck(c, X, x, y, T, 0), O = otherEnd(E, dev), ux = Math.sign(X.sx(O.x) - x) || 1;
    put(c, spoolSpr(), x - ux * T * 0.15, yt + T * 0.04, T * 0.75, 0.45, 0.95);
    c.strokeStyle = 'rgba(232,238,255,.95)'; c.lineWidth = Math.max(2, T * 0.08); c.beginPath(); c.moveTo(x - ux * T * 0.15 + ux * T * 0.22, yt - T * 0.4); c.quadraticCurveTo(x + ux * T * 0.3, yt - T * 0.3 + (mv ? Math.sin(t * 2 + E.x) * T * 0.05 : 0), x + ux * T * 0.45, yt); c.stroke();   // (the ribbon unspooling off it)
    lit(c, () => glowA(c, x, yt - T * 0.4, T * 0.7, SILV, away ? 0.4 : 0.2)); if (mv) { c.fillStyle = rgba(SILVH, 1); twinkle(c, x - ux * T * 0.15, yt - T * 0.72, T * 0.08, 0.5 + 0.5 * Math.sin(t * 2.6 + E.x)); } };

  /* ======================= censer: the silver censer ======================= */
  const censerSpr = () => mk('lcens', 0.6, 0.75, g => { const cx = 0.3;
    let gr = g.createLinearGradient(cx - 0.25, 0, cx + 0.25, 0); gr.addColorStop(0, '#4E587A'); gr.addColorStop(0.4, '#F4F7FF'); gr.addColorStop(1, '#5E6886'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(cx - 0.22, 0.34); g.quadraticCurveTo(cx - 0.26, 0.6, cx, 0.66); g.quadraticCurveTo(cx + 0.26, 0.6, cx + 0.22, 0.34); g.closePath(); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.014; g.stroke();   // (the bowl)
    g.beginPath(); g.moveTo(cx - 0.2, 0.32); g.quadraticCurveTo(cx - 0.18, 0.1, cx, 0.06); g.quadraticCurveTo(cx + 0.18, 0.1, cx + 0.2, 0.32); g.closePath(); g.fill(); g.stroke();   // (the domed lid)
    g.fillStyle = 'rgba(255,190,230,.9)'; for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 2.2; g.beginPath(); g.ellipse(cx + Math.sin(a) * 0.12, 0.22, 0.018, 0.03, 0, 0, TAU); g.fill(); }   // (pierced holes glowing)
    g.fillStyle = '#D8DFF4'; g.fillRect(cx - 0.24, 0.31, 0.48, 0.04); g.fillStyle = '#AEB8D4'; g.beginPath(); g.moveTo(cx - 0.06, 0.66); g.lineTo(cx + 0.06, 0.66); g.lineTo(cx + 0.09, 0.73); g.lineTo(cx - 0.09, 0.73); g.closePath(); g.fill();
    g.strokeStyle = '#E8EEFF'; g.lineWidth = 0.02; g.beginPath(); g.arc(cx, 0.04, 0.035, 0, TAU); g.stroke(); });
  const moonSpr = () => mk('lmoon', 0.8, 0.8, g => { const gr = g.createLinearGradient(0, 0, 0.8, 0.8); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(1, '#8E9AC0'); g.fillStyle = gr; g.beginPath(); g.arc(0.4, 0.4, 0.34, 0, TAU); g.arc(0.52, 0.32, 0.28, 0, TAU, true); g.fill('evenodd'); g.strokeStyle = OL; g.lineWidth = 0.014; g.stroke(); });
  XR.zip.censer = (c, X, dev, T, R, me) => { const t = tT(X), mv = MV(), st = dev.st || {}, rd = R && R.dev === dev && R.kind === 'zip' && me, hot = rd && R.pumped ? 1 : 0, sw = rd ? (R.sway || 0) : 0, lo = lowFx(), P2 = LA(X);
    const P = scr(X, { x: (dev.a.tx + dev.b.tx) / 2, y: (dev.a.ty + dev.b.ty) / 2, z: Math.max(dev.a.z, dev.b.z) + 1.4 + dev.len * 0.22 }), Q = rd ? [X.sx(me.x), X.sy(me.y) - ((me.z || 0) + petH(me) * 0.9) * T] : scr(X, cablePt(dev, clamp(st.u ?? 0.5, 0, 1)));
    const hx = P[0], hy = P[1] - T * 0.2, L = Math.hypot(Q[0] - hx, Q[1] - hy) || 1, ux = (Q[0] - hx) / L, uy = (Q[1] - hy) / L, ang = Math.atan2(uy, ux);
    lit(c, () => glowA(c, hx, hy - T * 0.2, T * (1.3 + 0.5 * hot), SILV, 0.18 + 0.25 * hot)); put(c, moonSpr(), hx, hy - T * 0.2, T * 1.1, 0.4, 0.5);   // (a crescent moon holds it)
    const m = Math.max(6, Math.min(16, Math.round(L / (T * 0.18))));
    for (let i = 0; i < m; i++) { const f = (i + 0.5) / m, cx = lerp(hx, Q[0], f), cy = lerp(hy, Q[1], f), lw = Math.max(T * 0.07, L / m * 0.62); c.save(); c.translate(cx, cy); c.rotate(ang); c.strokeStyle = '#262C44'; c.lineWidth = Math.max(1.5, T * 0.04); c.beginPath(); if (i % 2) c.ellipse(0, 0, lw * 0.95, Math.max(lw * 0.42, T * 0.04), 0, 0, TAU); else { c.moveTo(-lw * 0.95, 0); c.lineTo(lw * 0.95, 0); } c.stroke(); c.strokeStyle = i % 2 ? '#C8D2EC' : '#F4F7FF'; c.lineWidth = Math.max(1, T * 0.022); c.stroke(); c.restore(); }
    const cx = Q[0] + ux * T * (rd ? 0.05 : 0.15), cy = Q[1] + uy * T * (rd ? 0.05 : 0.15) + (rd ? T * 0.2 : 0), sa = mv ? Math.sin(t * 2.2) * 0.25 - sw * 0.05 : 0;   // (the censer itself, swinging)
    putR(c, censerSpr(), cx, cy, T * 0.75, 0.3, 0.04, sa + ang - Math.PI / 2);
    lit(c, () => glowA(c, cx, cy + T * 0.25, T * 0.5, PINK, 0.35 + 0.2 * hot));
    if (mv && (!lo || rd)) { const np = lo ? 3 : 6; for (let i = 0; i < np; i++) { const f = (t * (0.4 + 0.5 * hot) + i / np) % 1, col = i % 3 === 0 ? PINKH : i % 3 === 1 ? '214,226,255' : '240,226,255'; c.globalAlpha = (1 - f) * 0.7; mist(c, cx - ux * T * f * 0.8 + Math.sin(i * 2 + t) * T * 0.2 * f, cy - f * T * (0.6 + 0.4 * hot), T * (0.12 + 0.3 * f), (1 - f) * 0.7); c.globalAlpha = 1; void col; } }   // (sweet pastel smoke curling off)
    if (rd) { const gx = Q[0], gy = Q[1]; c.strokeStyle = '#262C44'; c.lineWidth = Math.max(2, T * 0.07); c.beginPath(); c.ellipse(gx, gy, T * 0.15, T * 0.11, ang, 0, TAU); c.stroke(); c.strokeStyle = '#E8EEFF'; c.lineWidth = Math.max(1, T * 0.04); c.stroke(); }
    else lit(c, () => glowA(c, Q[0], Q[1], T * 0.4, P2.acc, 0.25 + 0.1 * Math.sin(t * 2.4)));
    return true; };
  XR.ends.censer = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), yt = deck(c, X, x, y, T, 0); lampPost(c, x - T * 0.18, yt + T * 0.02, T, t, mv, E.x | 0, 'silv');
    if (mv && !lowFx()) for (let i = 0; i < 2; i++) { const f = (t * 0.4 + i / 2) % 1; mist(c, x - T * 0.18 + Math.sin(t + i) * T * 0.1, yt - T * (1.2 + 0.6 * f), T * (0.1 + 0.15 * f), (1 - f) * 0.5); } };

  /* ======================= wing: the angel wings ======================= */
  /* one wing: rows of feathers from the shoulder (the sprite's left), long primaries at the tip, pearl to pink at the edges */
  const wingSpr = () => mk('lwing', 1.2, 0.8, g => { const sx = 0.08, sy = 0.2;
    const fea = (x, y, a, l, w, c0, c1) => { g.save(); g.translate(x, y); g.rotate(a); const gr = g.createLinearGradient(0, 0, l, 0); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -w, l, 0); g.quadraticCurveTo(l * 0.5, w * 0.7, 0, 0); g.fill(); g.strokeStyle = 'rgba(150,110,140,.5)'; g.lineWidth = 0.006; g.stroke(); g.restore(); };
    for (let i = 0; i < 9; i++) { const f = i / 8; fea(sx + 0.1 + f * 0.3, sy + 0.08 + f * 0.1, 0.25 + f * 1.05, 0.62 + 0.3 * Math.sin(f * 2.5), 0.07, '#FFFFFF', i % 2 ? '#FFD6EC' : '#F4E8FF'); }   // (the primaries, fanned)
    for (let i = 0; i < 7; i++) { const f = i / 6; fea(sx + 0.05 + f * 0.25, sy + 0.04 + f * 0.06, 0.2 + f * 0.9, 0.36, 0.06, '#FFFFFF', '#FFF0F8'); }
    const gr = g.createLinearGradient(sx, sy, sx + 0.5, sy + 0.2); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(1, '#FFE8F4'); g.fillStyle = gr; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + 0.3, sy - 0.12, sx + 0.62, sy + 0.02); g.quadraticCurveTo(sx + 0.36, sy + 0.2, sx, sy + 0.1); g.closePath(); g.fill(); g.strokeStyle = 'rgba(150,110,140,.6)'; g.lineWidth = 0.01; g.stroke();   // (the coverts along the arm)
    g.strokeStyle = 'rgba(232,184,96,.9)'; g.lineWidth = 0.012; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + 0.3, sy - 0.12, sx + 0.62, sy + 0.02); g.stroke(); });
  const wings = (c, x, y, s, flap, fx) => { const w = wingSpr(); if (!w) return; for (const sd of [-1, 1]) { c.save(); c.translate(x, y); c.scale(sd * (fx || 1), 1); c.rotate(-0.25 - 0.55 * flap); c.drawImage(w.cv, -0.08 * s, -0.2 * s, 1.2 * s, 0.8 * s); c.restore(); } };
  const featherQ = (c, x, y, s, a, al) => { c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = al; c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * 0.35, s, 0); c.quadraticCurveTo(0, s * 0.25, -s, 0); c.fill(); c.strokeStyle = 'rgba(200,120,170,.85)'; c.stroke(); c.lineWidth = 1; c.beginPath(); c.moveTo(-s, 0); c.lineTo(s * 0.9, 0); c.stroke(); c.globalAlpha = 1; c.restore(); };
  XR.tracks.wing = (c, X, d, T, t, mv) => { const n = Math.max(10, Math.round(d.len * 3)), { C } = trackPts(X, d, n, 0), lo = lowFx(), fl = mv ? t : 0; c.lineCap = 'round'; c.lineJoin = 'round';
    const cols = ['255,170,214', '160,206,255', '255,214,140', '200,176,255']; for (let j = 0; j < (lo ? 2 : 4); j++) { c.beginPath(); for (let i = 0; i <= n; i++) { const p = C[i], w = Math.sin(i * 0.9 - fl * 1.6 + j * 1.6) * T * 0.14; if (i) c.lineTo(p[0], p[1] + T * (0.04 + 0.06 * j) + w); else c.moveTo(p[0], p[1] + T * (0.04 + 0.06 * j) + w); } c.strokeStyle = rgba(cols[j], 0.5); c.lineWidth = T * (0.13 - j * 0.015); c.stroke(); }   // (the strands, solid enough to read on a pale sky)
    path(c, C, T * 0.12); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(1, T * 0.05); c.stroke();   // (a pearl core; no additive light here, it would wash out to white on the pale sky)
    const m = Math.max(5, Math.round(d.len * (lo ? 1 : 2))), off = mv ? (t * 0.1) % (1 / m) : 0;
    for (let k = 0; k < m; k++) { const u = k / m + off; if (u > 1) continue; const p = scr(X, zoomPt(d, u)), h = hh(k, 4, 7), s = Math.sin(Math.PI * u); featherQ(c, p[0] + (h - 0.5) * T * 0.8, p[1] - T * (0.1 + 0.3 * h) + (mv ? Math.sin(t * 1.4 + k) * T * 0.08 : 0), T * 0.2, (h - 0.5) * 1.4 + (mv ? Math.sin(t + k) * 0.4 : 0), 0.9 * s); }   // (feathers drifting down the way)
    if (mv && !lo) { c.fillStyle = rgba(GOLDH, 1); for (let k = 0; k < 4; k++) { const u = (t * 0.2 + k / 4) % 1, p = scr(X, zoomPt(d, u)); twinkle(c, p[0], p[1] - T * 0.3, T * 0.08, Math.sin(Math.PI * u) * 0.8); } } };
  XR.ends.wing = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), R = riding(X, dev), side = sideOf(E, dev), away = R && R.from === side, yt = deck(c, X, x, y, T, 0);
    lit(c, () => glowA(c, x, yt - T * 0.45, T * 0.9, PINKH, away ? 0.4 : 0.22));
    if (!away) wings(c, x, yt - T * 0.3 + (mv ? Math.sin(t * 1.4 + E.x) * T * 0.04 : 0), T * 0.62, -0.35 + (mv ? 0.06 * Math.sin(t * 1.8) : 0));   // (a pair of wings folded at rest)
    else if (mv) { c.fillStyle = rgba(GOLDH, 1); for (let i = 0; i < 3; i++) twinkle(c, x + (i - 1) * T * 0.25, yt - T * (0.4 + 0.1 * i), T * 0.07, 0.5 + 0.5 * Math.sin(t * 3 + i)); } };

  /* ======================= fount: the holy spring ======================= */
  const fountSpr = () => mk('lfount', 1.4, 1.0, g => { const cx = 0.7;
    let gr = g.createLinearGradient(0, 0.5, 0, 0.95); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(1, '#C8C0D8'); g.fillStyle = gr; g.beginPath(); g.moveTo(cx - 0.18, 0.62); g.lineTo(cx - 0.24, 0.92); g.lineTo(cx + 0.24, 0.92); g.lineTo(cx + 0.18, 0.62); g.closePath(); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.014; g.stroke();   // (a marble pedestal)
    g.fillStyle = '#E8B860'; g.fillRect(cx - 0.24, 0.88, 0.48, 0.04);
    gr = g.createLinearGradient(cx - 0.6, 0, cx + 0.6, 0); gr.addColorStop(0, '#B8B0CC'); gr.addColorStop(0.4, '#FFFFFF'); gr.addColorStop(1, '#A8A0C0'); g.fillStyle = gr; g.beginPath(); g.moveTo(cx - 0.6, 0.36); g.quadraticCurveTo(cx - 0.5, 0.66, cx, 0.68); g.quadraticCurveTo(cx + 0.5, 0.66, cx + 0.6, 0.36); g.closePath(); g.fill(); g.stroke();   // (the basin)
    g.strokeStyle = '#E8B860'; g.lineWidth = 0.016; g.beginPath(); g.moveTo(cx - 0.55, 0.47); g.quadraticCurveTo(cx, 0.62, cx + 0.55, 0.47); g.stroke();
    g.fillStyle = '#F4F2FA'; g.beginPath(); g.ellipse(cx, 0.36, 0.6, 0.17, 0, 0, TAU); g.fill(); g.stroke();
    gr = g.createRadialGradient(cx, 0.36, 0.02, cx, 0.36, 0.52); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.35, '#C8F4FF'); gr.addColorStop(1, '#5AB4E0'); g.fillStyle = gr; g.beginPath(); g.ellipse(cx, 0.37, 0.52, 0.13, 0, 0, TAU); g.fill();   // (the holy water)
    g.strokeStyle = '#E8B860'; g.lineWidth = 0.012; g.beginPath(); g.ellipse(cx, 0.36, 0.6, 0.17, 0, Math.PI * 1.02, Math.PI * 1.98); g.stroke(); });
  XR.ends.fount = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), S = st0(E, dev), k = Math.max(S.ch, S.fl), yt = deck(c, X, x, y, T, k), sh = mv && S.ch > 0.3 ? (Math.random() - 0.5) * T * 0.03 * S.ch : 0, wy = yt - T * 0.34;
    put(c, fountSpr(), x + sh, yt + T * 0.08, T * 0.85, 0.7, 0.92);
    lit(c, () => { glowA(c, x, wy, T * (0.5 + 0.8 * k), SKY, 0.25 + 0.5 * k); if (mv) { c.strokeStyle = rgba(WHT, 0.4 + 0.3 * k); c.lineWidth = Math.max(1, T * 0.02); for (let i = 0; i < 2; i++) { const f = (t * 0.6 + i / 2) % 1; c.globalAlpha = 1 - f; c.beginPath(); c.ellipse(x, wy, T * 0.38 * f, T * 0.1 * f, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; } });   // (ripples on the water)
    const jh = T * (0.18 + 0.6 * k) * (mv ? 0.9 + 0.1 * Math.sin(t * 9) : 1), gr = c.createLinearGradient(0, wy, 0, wy - jh); gr.addColorStop(0, 'rgba(220,250,255,.95)'); gr.addColorStop(1, 'rgba(176,236,255,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(x - T * 0.06, wy); c.quadraticCurveTo(x, wy - jh * 1.1, x + T * 0.06, wy); c.closePath(); c.fill();   // (a little jet bubbling up, rising with the charge)
    if (mv) { c.fillStyle = 'rgba(220,250,255,.9)'; for (let i = 0; i < (lowFx() ? 3 : 6); i++) { const f = (t * (0.8 + k) + i / 6) % 1, sg = i % 2 ? 1 : -1; c.beginPath(); c.arc(x + sg * T * 0.25 * f, wy - jh * (1 - (2 * f - 1) * (2 * f - 1)) * 0.8, Math.max(1, T * 0.03), 0, TAU); c.fill(); } }
    if (k > 0.2 && mv) { c.fillStyle = rgba(GOLDH, 1); for (let i = 0; i < 5; i++) { const f = (t * 1.6 + i / 5) % 1; twinkle(c, x + (hh(i, 3, 3) - 0.5) * T * 0.5 * f, wy - f * T * 1.3 * k, T * 0.06, (1 - f) * k); } } };

  /* ======================= bell: the heaven bell ======================= */
  const bellSpr = () => mk('lbell', 0.9, 0.95, g => { const cx = 0.45;
    let gr = g.createLinearGradient(cx - 0.38, 0, cx + 0.38, 0); gr.addColorStop(0, '#8A5A18'); gr.addColorStop(0.3, '#FFF0B8'); gr.addColorStop(0.55, '#E8B850'); gr.addColorStop(1, '#6A4010'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(cx - 0.12, 0.12); g.quadraticCurveTo(cx - 0.2, 0.12, cx - 0.22, 0.4); g.quadraticCurveTo(cx - 0.24, 0.62, cx - 0.4, 0.74); g.lineTo(cx + 0.4, 0.74); g.quadraticCurveTo(cx + 0.24, 0.62, cx + 0.22, 0.4); g.quadraticCurveTo(cx + 0.2, 0.12, cx + 0.12, 0.12); g.closePath(); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.016; g.stroke();
    g.fillStyle = '#5A3A10'; g.beginPath(); g.ellipse(cx, 0.74, 0.4, 0.07, 0, 0, TAU); g.fill(); g.strokeStyle = '#FFE6A0'; g.lineWidth = 0.014; g.stroke();   // (the mouth)
    g.strokeStyle = 'rgba(255,248,220,.8)'; g.lineWidth = 0.012; for (const y of [0.3, 0.6]) { g.beginPath(); g.moveTo(cx - 0.22 - (y - 0.3) * 0.4, y); g.quadraticCurveTo(cx, y + 0.04, cx + 0.22 + (y - 0.3) * 0.4, y); g.stroke(); }
    g.fillStyle = '#FFF6D8'; g.beginPath(); g.arc(cx - 0.08, 0.36, 0.025, 0, TAU); g.fill();
    g.strokeStyle = '#C89038'; g.lineWidth = 0.03; g.beginPath(); g.arc(cx, 0.08, 0.06, Math.PI, 0); g.stroke(); });   // (its crown loop)
  const archSpr = () => mk('larch', 1.4, 1.5, g => { cloudBlob(g, 0.25, 1.15, 0.3, 0.28, 11); cloudBlob(g, 1.15, 1.15, 0.3, 0.28, 13);
    g.strokeStyle = '#3A2408'; g.lineWidth = 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(0.25, 1.0); g.quadraticCurveTo(0.25, 0.1, 0.7, 0.12); g.quadraticCurveTo(1.15, 0.1, 1.15, 1.0); g.stroke(); g.strokeStyle = '#E8C060'; g.lineWidth = 0.04; g.stroke(); g.strokeStyle = 'rgba(255,248,220,.8)'; g.lineWidth = 0.012; g.stroke();   // (a gilt arch)
    cloudBlob(g, 0.7, 0.12, 0.3, 0.14, 17); });
  XR.ends.bell = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), S = st0(E, dev), k = Math.max(S.ch, S.fl), yt = deck(c, X, x, y, T, k);
    put(c, archSpr(), x, yt + T * 0.1, T * 0.95, 0.7, 1.5);
    const py = yt - T * 1.25, sw = mv ? Math.sin(t * (1.2 + 6 * k)) * (0.06 + 0.4 * k) : 0; putR(c, bellSpr(), x, py, T * 0.72, 0.45, 0.05, sw);   // (the bell, swinging harder as it is wound)
    const mx = x + Math.sin(-sw) * T * 0.52, my = py + Math.cos(sw) * T * 0.52; lit(c, () => glowA(c, mx, my, T * (0.5 + 0.8 * k), GOLD, 0.25 + 0.5 * k));
    if (k > 0.05 && mv) { for (let i = 0; i < 3; i++) { const f = (t * (0.8 + 1.2 * k) + i / 3) % 1; c.strokeStyle = rgba(GOLDH, (1 - f) * 0.8 * k); c.lineWidth = Math.max(1, T * 0.035); c.beginPath(); c.ellipse(mx, my, T * (0.3 + 1.2 * f), T * (0.12 + 0.45 * f), 0, 0, TAU); c.stroke(); } }   // (the peal, rings of sound)
    if (mv && !lowFx()) { c.fillStyle = rgba(GOLDH, 1); twinkle(c, x, yt - T * 1.42, T * 0.09, 0.5 + 0.5 * Math.sin(t * 2.2 + E.x)); } };

  /* ======================= cpuff: the cotton clouds ======================= */
  const puffSpr = () => mk('lcpuff', 1.0, 0.7, g => cloudBlob(g, 0.5, 0.4, 0.46, 0.26, 21));
  XR.cap.cpuff = (c, x, yt, rx, h, k, t, ph, T, X) => { const mv = MV(), bob = mv ? Math.sin(t * 1.5 + ph) : 0, sq = k * 0.35 + (mv ? 0.03 * bob : 0), s = rx / 0.46, y = yt + bob * T * 0.04 + k * T * 0.06;   // (a landing squashes it flat and wide)
    c.fillStyle = 'rgba(200,90,150,.16)'; c.beginPath(); c.ellipse(x, yt + h, rx * 0.8, rx * 0.28, 0, 0, TAU); c.fill();
    lit(c, () => glowA(c, x, y, rx * (1.4 + 1.0 * k), PINK, 0.14 + 0.4 * k)); const p = puffSpr(); if (p) c.drawImage(p.cv, x - 0.5 * s * (1 + sq), y - 0.36 * s * (1 - sq * 0.8), s * (1 + sq), s * 0.7 * (1 - sq * 0.8));
    if (k > 0.05) { c.strokeStyle = rgba(PINKH, k); c.lineWidth = Math.max(1, T * 0.04); c.beginPath(); c.ellipse(x, y, rx * (1 + (1 - k) * 0.8), rx * 0.42 * (1 + (1 - k) * 0.8), 0, 0, TAU); c.stroke(); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + ph; c.fillStyle = rgba(WHT, k * 0.9); c.beginPath(); c.arc(x + Math.cos(a) * rx * (1.1 + (1 - k)), y + Math.sin(a) * rx * 0.4 - (1 - k) * T * 0.2, Math.max(1, T * 0.05 * k), 0, TAU); c.fill(); } }   // (a ring and a few wisps thrown off)
    if (mv) { const a = t * 1.3 + ph; c.fillStyle = rgba(GOLDH, 1); twinkle(c, x + Math.cos(a) * rx * 1.0, y + Math.sin(a) * rx * 0.4 - T * 0.12, T * 0.07, 0.4 + 0.5 * Math.sin(a * 2)); } };
  XR.ends.cpuff = (c, x, y, T, E, dev, X) => { const t = tT(X), mv = MV(), S = st0(E, dev), k = Math.max(S.ch, S.ld), yt = deck(c, X, x, y, T, k);
    if (k > 0.03) lit(c, () => glowA(c, x, yt - T * 0.15, T * (0.6 + 0.6 * k), PINK, 0.25 + 0.45 * k));
    const p = puffSpr(); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5 + (mv ? t * 0.3 : 0), bx = x + Math.cos(a) * T * 0.3, by = yt - T * (0.35 + 0.25 * k) + Math.sin(a) * T * 0.1 + (mv ? Math.sin(t * 2 + i * 2) * T * 0.05 : 0), s = T * (0.3 + 0.05 * i); if (p) c.drawImage(p.cv, bx - s * 0.5, by - s * 0.36, s, s * 0.7); } };   // (little puffs bobbing over the cloud)

  /* ---------- the rides in flight (under the pet) ---------- */
  const libUnder = (c, X, S, T, R, me, t, mv) => { const d = R.dev, g = d.g, lo = lowFx(), P = LA(X);
    if (R.play === 'surf' || R.play === 'slide') { const fromA = R.from === 'a', at = u => { const U = fromA ? u : 1 - u; return { x: lerp(d.a.x, d.b.x, U), y: lerp(d.a.y, d.b.y, U), z: lerp(d.a.z, d.b.z, U) }; };
      if (R.play === 'surf' && R.ph === 'zoom' && R.bub) for (const b of R.bub) { if (b.st || b.u < R.u) continue; const Pp = scr(X, at(b.u)), pr = clamp(1 - (b.u - R.u) / 0.3, 0, 1);
        if (g === 'pgboat') { const fy = Pp[1] - T * (0.25 + 0.25 * pr) - (mv ? Math.abs(Math.sin(t * 7 + b.u * 20)) * T * 0.12 : 0), fa = mv ? Math.sin(t * 14 + b.u * 9) * 0.7 : 0.4, r = T * (0.2 + 0.12 * pr);   // (a book flapping its covers like wings, in the way)
          c.fillStyle = 'rgba(20,10,30,.25)'; c.beginPath(); c.ellipse(Pp[0], Pp[1] + T * 0.05, r, r * 0.3, 0, 0, TAU); c.fill();
          for (const sd of [-1, 1]) { c.fillStyle = P.spines[(b.u * 40 | 0) % 6]; poly(c, [[Pp[0], fy], [Pp[0] + sd * r * 1.2, fy - r * 0.6 * Math.sin(fa + 0.6)], [Pp[0] + sd * r * 1.2, fy + r * 0.2 - r * 0.6 * Math.sin(fa + 0.6)], [Pp[0], fy + r * 0.4]]); c.fill(); c.strokeStyle = OL; c.lineWidth = Math.max(1, T * 0.02); c.stroke(); c.fillStyle = '#FFF4DC'; poly(c, [[Pp[0], fy + r * 0.05], [Pp[0] + sd * r * 1.05, fy - r * 0.5 * Math.sin(fa + 0.6) + r * 0.04], [Pp[0] + sd * r * 1.05, fy + r * 0.15 - r * 0.5 * Math.sin(fa + 0.6)], [Pp[0], fy + r * 0.32]]); c.fill(); } }
        else if (g === 'wing') { const gy = Pp[1] - T * (0.2 + 0.5 * pr); lit(c, () => glowA(c, Pp[0], gy, T * (0.4 + 0.3 * pr), PINK, 0.3 + 0.3 * pr)); c.fillStyle = 'rgba(160,190,255,.55)'; for (let i = 0; i < 3; i++) mist(c, Pp[0] + (i - 1) * T * 0.2, gy + (i % 2) * T * 0.05, T * (0.2 + 0.08 * pr), 0.9); }   // (a little rain cloud in the way)
        else { const gy = Pp[1] - T * (0.2 + 0.6 * pr), r = T * (0.12 + 0.12 * pr), a = mv ? t * 3 : 0; lit(c, () => glowA(c, Pp[0], gy, T * (0.4 + 0.3 * pr), SILV, 0.35 + 0.3 * pr)); c.fillStyle = '#F4F7FF'; starPath(c, Pp[0], gy, r, a, 4); c.fill(); c.strokeStyle = 'rgba(60,70,110,.8)'; c.lineWidth = Math.max(1, T * 0.02); c.stroke(); }   // (a knot of silver star in the ribbon)
        if (pr > 0.55) { c.strokeStyle = `rgba(255,250,235,${(0.5 + 0.5 * Math.sin(t * 18)).toFixed(3)})`; c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.ellipse(Pp[0], Pp[1], T * 0.45, T * 0.18, 0, 0, TAU); c.stroke(); } }   // (hop!)
      if (R.ph === 'enter' || R.ph === 'zoom' || R.ph === 'exit') { if (!me) return true; let rx, ry; if (R.ph === 'enter') { const Pp = scr(X, at(0)); rx = Pp[0]; ry = Pp[1]; } else if (R.ph === 'exit') { const Pp = scr(X, at(1)); rx = Pp[0]; ry = Pp[1]; } else { const hz = R.hop > 0 ? Math.sin(Math.PI * (1 - R.hop / 0.5)) : 0; rx = X.sx(me.x); ry = X.sy(me.y) - ((me.z || 0) - 0.85 * hz) * T; }
        const ang = (R.dir || 0) + (fromA ? Math.PI : 0), bx = Math.cos(ang), by = Math.sin(ang), fx = bx > 0 ? -1 : 1, zm = R.ph === 'zoom' && mv;
        if (g === 'ladder') { putR(c, ladderSpr(), rx + fx * T * 0.05, ry + T * 0.18, T * 0.62, 0.31, 1.62, -fx * 0.32); if (zm) lit(c, () => { for (let k = 0; k < 4; k++) { const f = (t * 3 + k / 4) % 1; c.fillStyle = rgba(GOLDH, 1 - f); twinkle(c, rx + bx * T * (0.3 + f) , ry + T * 0.2 + by * T * 0.4 * f - T * 0.9, T * 0.08, 1 - f); } }); return true; }   // (the ladder rolls along under the pet; sparks off its hooks)
        if (g === 'pgboat') { if (zm) for (let k = 0; k < (lo ? 3 : 5); k++) { const f = (t * 2.2 + k / 5) % 1; pageQ(c, rx + bx * T * (0.4 + 1.2 * f) + (hh(k, 2, 5) - 0.5) * T * 0.4, ry + T * 0.12 + by * T * 0.5 * f - Math.sin(Math.PI * f) * T * 0.25, T * 0.1, t * 4 + k, (1 - f) * 0.9, '#FFF8E6'); }   // (pages flung up in the wake)
          const s = boatSpr(); if (s) { c.save(); c.translate(rx, ry + T * 0.12); c.scale(fx, 1); c.rotate(mv ? Math.sin(t * 5) * 0.05 : 0); c.drawImage(s.cv, -T * 0.72, -T * 0.66, T * 1.44, T * 0.88); c.restore(); } return true; }
        if (g === 'wing') { if (zm) for (let k = 0; k < (lo ? 2 : 4); k++) { const f = (t * 1.6 + k / 4) % 1; featherQ(c, rx + bx * T * (0.4 + 1.3 * f), ry + by * T * 0.5 * f + f * T * 0.3, T * 0.12, t * 3 + k, (1 - f) * 0.9); }
          lit(c, () => glowA(c, rx, ry - T * 0.3, T * 0.9, PINKH, 0.35)); wings(c, rx, ry - T * 0.35, T * 0.7, mv ? 0.5 + 0.5 * Math.sin(t * (zm ? 9 : 4)) : 0.4); return true; }   // (wings spread behind the pet, beating)
        if (zm) lit(c, () => { c.lineCap = 'round'; for (let j = 0; j < 2; j++) { c.strokeStyle = rgba(j ? '200,214,255' : SILVH, 0.6); c.lineWidth = Math.max(1, T * 0.06); c.beginPath(); for (let k = 0; k <= 8; k++) { const f = k / 8, px = rx + bx * T * 1.6 * f, py = ry + T * 0.1 + by * T * 0.8 * f + Math.sin(f * 7 - t * 8 + j * 2) * T * 0.12 * f; if (k) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); } });   // (silver streamers off the board)
        const gr = c.createLinearGradient(rx - T * 0.5, 0, rx + T * 0.5, 0); gr.addColorStop(0, '#7884A8'); gr.addColorStop(0.45, '#FFFFFF'); gr.addColorStop(1, '#8894B8'); c.fillStyle = gr; c.beginPath(); c.ellipse(rx, ry + T * 0.1, T * 0.5, T * 0.16, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(40,50,90,.8)'; c.lineWidth = Math.max(1, T * 0.025); c.stroke();   // (a board of folded silver ribbon)
        c.strokeStyle = 'rgba(200,214,255,.9)'; c.beginPath(); c.moveTo(rx - fx * T * 0.45, ry + T * 0.1); c.quadraticCurveTo(rx - fx * T * 0.7, ry + T * 0.05 + (mv ? Math.sin(t * 9) * T * 0.08 : 0), rx - fx * T * 0.9, ry + T * 0.2); c.stroke(); }
      return true; }
    if (R.play === 'geyser' || R.play === 'steam') { if (!(R.ph === 'rise' || (R.ph === 'fly' && R.u < 0.25)) || !R.p) return true; const px = X.sx(R.p.x), py = X.sy(R.p.y), top = R.ph === 'rise' ? (me.z || 0) : (R.H0 || 2) * (1 - R.u * 4), h = Math.max(0.2, top) * T, al = R.ph === 'rise' ? 1 : 1 - R.u * 4;
      if (g === 'fount') { const wb = mv ? Math.sin(t * 8) * T * 0.04 : 0, gr = c.createLinearGradient(0, py, 0, py - h); gr.addColorStop(0, rgba('235,252,255', 0.95 * al)); gr.addColorStop(0.55, rgba(SKY, 0.75 * al)); gr.addColorStop(1, rgba('120,200,255', 0.1 * al)); c.fillStyle = gr; c.beginPath(); c.moveTo(px - T * 0.4, py); c.quadraticCurveTo(px - T * 0.18 + wb, py - h * 0.5, px - T * 0.3, py - h); c.lineTo(px + T * 0.3, py - h); c.quadraticCurveTo(px + T * 0.18 - wb, py - h * 0.5, px + T * 0.4, py); c.closePath(); c.fill();   // (a column of holy water)
        lit(c, () => { glowA(c, px, py - h * 0.4, T * 1.1, SKY, 0.4 * al); if (!lo) { c.fillStyle = rgba(GOLDH, 0.12 * al); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.3 + (mv ? Math.sin(t + i) * 0.05 : 0), L2 = h * 1.1; c.beginPath(); c.moveTo(px, py - h * 0.1); c.lineTo(px + Math.cos(a - 0.05) * L2, py - h * 0.1 + Math.sin(a - 0.05) * L2); c.lineTo(px + Math.cos(a + 0.05) * L2, py - h * 0.1 + Math.sin(a + 0.05) * L2); c.closePath(); c.fill(); } } });   // (rays of light fanning up behind it)
        if (mv) { c.fillStyle = rgba('235,252,255', al); for (let i = 0; i < (lo ? 6 : 12); i++) { const k = (t * 1.6 + i / 12) % 1, sg = i % 2 ? 1 : -1; c.beginPath(); c.arc(px + sg * (T * 0.3 + T * 0.6 * k), py - h + k * k * h * 0.5, Math.max(1, T * 0.05), 0, TAU); c.fill(); } c.fillStyle = rgba(GOLDH, al); for (let i = 0; i < (lo ? 3 : 6); i++) { const k = (t * 1.2 + i / 6) % 1; twinkle(c, px + Math.sin(i * 2.3 + t * 3) * T * 0.25, py - h * k, T * 0.08, al * (1 - k * 0.5)); } } }   // (spray off the top, gold sparks rising in it)
      else { lit(c, () => glowA(c, px, py - h * 0.4, T * 1.2, GOLD, 0.35 * al));
        for (let i = 0; i < (lo ? 3 : 5); i++) { const k = ((mv ? t * 0.9 : 0) + i / 5) % 1, cy = py - h * k; c.strokeStyle = rgba(i % 2 ? GOLDH : PINKH, al * (1 - k) * 0.85); c.lineWidth = Math.max(1, T * (0.06 - 0.03 * k)); c.beginPath(); c.ellipse(px, cy, T * (0.35 + 0.5 * k), T * (0.13 + 0.18 * k), 0, 0, TAU); c.stroke(); }   // (rings of the peal carrying the pet up)
        for (let i = 0; i < (lo ? 4 : 8); i++) { const k = ((mv ? t * 0.7 : 0) + i / 8) % 1; mist(c, px + Math.sin(i * 1.9 + t * 1.5 * mv) * T * (0.2 + 0.4 * k), py - h * k, T * (0.18 + 0.28 * k), al * (1 - k) * 0.75); }
        if (mv) { c.fillStyle = rgba(GOLDH, 1); for (let i = 0; i < (lo ? 3 : 6); i++) { const k = (t * 1.6 + i / 6) % 1; twinkle(c, px + (hh(i, 4, 7) - 0.5) * T * 1.0 * (0.4 + k), py - h * k, T * 0.07, al * (1 - k)); } } }
      return true; }
    if (R.play === 'cannon') { if (R.ph !== 'fly' || !R.p || !R.q) return true; const pos = u => { u = clamp(u, 0, 1); return scr(X, { x: lerp(R.p.x, R.q.x, u), y: lerp(R.p.y, R.q.y, u), z: (R.H || 0) * 4 * u * (1 - u) + (R.H0 || 0) * (1 - u) }); }, u = R.u || 0, N = 10, tr = [];
      for (let k = 0; k <= N; k++) tr.push(pos(u - k * 0.035)); const pth = (m, off) => { c.beginPath(); for (let k = 0; k <= m; k++) { const p = tr[k], o = off * Math.sin(k * 0.9 - t * 9) * k / N; if (k) c.lineTo(p[0], p[1] + o); else c.moveTo(p[0], p[1] + o); } };
      c.lineCap = 'round'; c.lineJoin = 'round'; pth(N, 0); c.strokeStyle = 'rgba(40,16,70,.35)'; c.lineWidth = T * 0.3; c.stroke();   // (a stroke of ink across the sky)
      lit(c, () => { pth(N, 0); c.strokeStyle = rgba(LILA, 0.18); c.lineWidth = T * 0.7; c.stroke(); pth(N, T * 0.25); c.strokeStyle = rgba(GOLD, 0.45); c.lineWidth = T * 0.1; c.stroke(); pth(Math.round(N * 0.4), 0); c.strokeStyle = 'rgba(255,250,230,.8)'; c.lineWidth = T * 0.1; c.stroke(); });
      if (mv && !lo) { c.fillStyle = rgba(GOLDH, 1); for (let i = 0; i < 7; i++) { const q = (t * 2 + i / 7) % 1, p = tr[Math.min(N, Math.round(q * N))]; twinkle(c, p[0] + (hh(i, 1, 13) - 0.5) * T * 0.5, p[1] + (hh(i, 2, 13) - 0.5) * T * 0.4 + q * T * 0.3, T * 0.08, 1 - q); } }   // (ink stars shed off it)
      const sx = X.sx(me.x), sy = X.sy(me.y) - (me.z || 0) * T + T * 0.06; lit(c, () => glowA(c, sx, sy, T * 0.9, GOLD, 0.4)); c.save(); c.translate(sx, sy); c.rotate(t * 5 * mv); put(c, inkStarSpr(), 0, 0, T * 1.2, 0.5, 0.5); c.restore();
      return true; }
    return false; };
  const prevU = XR.under; XR.under = (c, X, S, T, R, me, t, mv) => { if (R && R.dev && LIB.has(R.dev.g)) { let r = false; try { r = libUnder(c, X, S, T, R, me, t, mv); } catch (e) { r = false; } if (r) return true; } return prevU ? prevU(c, X, S, T, R, me, t, mv) : false; };

  /* ---------- the lights, on the GPU (called from the GL over pass) ---------- */
  const GC = { ladder: ['#E8C878', 1.5], pgboat: ['#FFE9A8', 0.35], tome: ['#D9A6FF', 0.55], chand: ['#FFD27A', 1.05], quill: ['#D9A6FF', 0.7], ribpg: ['#C8D4FF', 0.5], censer: ['#DCE3F0', 1.05], wing: ['#FFD6EC', 0.45], fount: ['#BFF4FF', 0.35], bell: ['#FFE9A8', 1.2], cpuff: ['#FFB8DC', 0.4] };
  const prevG = XR.glow; XR.glow = (Q, X, S, T) => { let n = prevG ? (prevG(Q, X, S, T) || 0) : 0; if (!S || !S.devs || !Q || !Q.glow || (typeof LIB_CROSS !== 'undefined' && LIB_CROSS && LIB_CROSS.on()) /* v721 HD: (404u lights its own) */) return n; const t = tT(X), lo = lowFx(), stl = still();
    for (const d of S.devs) { const gc = GC[d.g]; if (!gc) continue; const st = d.st || {};
      for (const E of [d.a, d.b]) { const sx = X.sx(E.x), sy = X.sy(E.y); if (!onScr(X, sx, sy, T * 3)) continue; const here = st.at === sideOf(E, d), ch = here ? clamp(st.charge || 0, 0, 1) : 0, br = stl ? 1 : 0.85 + 0.15 * Math.sin(t * 2 + E.x);
        Q.glow(sx, sy - T * gc[1], T * (0.85 + 0.7 * ch), gc[0], (0.13 + 0.32 * ch) * br); n++;
        if (!lo && Q.star) { const k = stl ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.7 + E.x * 5); Q.star(sx + T * 0.25 * Math.sin(E.y), sy - T * (gc[1] + 0.3), T * 0.09, 0.55 * k, '#FFF4DC'); n++; } }
      if (d.kind === 'zip') { const P = scr(X, { x: (d.a.tx + d.b.tx) / 2, y: (d.a.ty + d.b.ty) / 2, z: Math.max(d.a.z, d.b.z) + 1.4 + d.len * 0.22 }); if (onScr(X, P[0], P[1], T * 4)) { Q.glow(P[0], P[1] - T * 0.3, T * 1.6, gc[0], d.g === 'chand' ? 0.2 : 0.12); n++; } }
      else if ((d.g === 'pgboat' || d.g === 'wing' || d.g === 'ribpg') && !lo) { for (let k = 1; k < 4; k++) { const p = scr(X, zoomPt(d, k / 4)); if (onScr(X, p[0], p[1], T * 3)) { Q.glow(p[0], p[1] - T * 0.3, T * 1.2, d.g === 'wing' ? (k % 2 ? '#FFD6EC' : '#C8E4FF') : gc[0], 0.09); n++; } } } }
    const R = ride(S), me = X.me; if (R && R.dev && GC[R.dev.g] && me && (R.ph === 'fly' || R.ph === 'zoom' || R.ph === 'rise' || R.kind === 'zip')) { Q.glow(X.sx(me.x), X.sy(me.y) - ((me.z || 0) + 0.4) * T, T * 0.9, GC[R.dev.g][0], 0.18); n++; }
    return n; };
  return { XR };
})();
