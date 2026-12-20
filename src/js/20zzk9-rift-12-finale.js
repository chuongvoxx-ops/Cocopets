/* ---------- Rift 12, The Cathedral of Uncreation: what follows the seal (v484 XC) ----------
   CATH_FINALE.reveal(o, done): the reveal of R'lyeh, played once, after the twelfth rift is first sealed and BEFORE the
     end panel (21b riftFinish; the seal, the reward and st.rift.rlyeh are already recorded and written, so the Skip
     button, a reload or a closed app loses nothing). A full-screen canvas over the game: the twelve sigils round Gaia,
     the Passage Sigil taking the last place; the Great Rift narrows; a vast tentacled shape presses against it from the
     other side and forces the wound open; R'lyeh rises through it. Without the twelve seals (a save that sealed this
     rift out of order) only the first part plays. Reduced motion (Settings "Fewer effects" or the system's setting):
     no shake, no drift; the same pictures, held and cross-faded. Sound only supplements it.
   The Unborn Halo (ACC_SPECIAL.halo, a ring): the seal's cosmetic reward: a small broken ring of ivory porcelain that
     floats behind the Cocopet wearing it, three slow golden motes circling it. Purely an ornament, in ivory and gold
     (never a tell's coral or mint); reduced motion stills it.
     CATH_FINALE.petHalo(c, pet, X, Yfeet, h, t, flip)  on a canvas, behind the pet (the fights: 20b drawPet; the town: 24a)
     CATH_FINALE.room(parts, pet, t)                    in the room (07 renderPet): an element behind the pet's picture
     CATH_FINALE.haloAccSVG(n) / haloAccDraw(c, x, y, s) its picture as an accessory (03b accSVG / accDraw)
     CATH_FINALE.wears(pet) */
const CATH_FINALE = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, P = (typeof CATH !== 'undefined' && CATH.PAL) || {}, BONE = P.BONE || '#E5DFC9', BONE_HI = P.BONE_HI || '#FBF7EA', BONE_D = P.BONE_D || '#A9A28C', GOLD = P.GOLD || '#B89A60', GOLD_HI = P.GOLD_HI || '#E6CD92', MINT = P.MINT || '#9CF0DE', PLUM = P.PLUM || '#171222', VOID = P.VOID || '#07050C', LN = '#2B2433';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, eo = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3), lerp = (a, b, u) => a + (b - a) * u;
  const still = () => !!((typeof st !== 'undefined' && st && st.lowFx) || (typeof reduceMotion !== 'undefined' && reduceMotion));
  const rnd = s => { let x = (s * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };

  /* ======================= the Unborn Halo ======================= */
  if (typeof ACC_SPECIAL !== 'undefined') ACC_SPECIAL.halo = { t: 'ring', name: 'Unborn Halo', what: 'A small broken ring of ivory porcelain that floats behind its wearer, three slow golden motes circling it: the Passage Sigil of the Cathedral of Uncreation. An ornament only; Fewer effects stills its drift.' };
  let wU = null, wR = false, wT = 0;
  // (v596 AW: the Halo is an Armour-slot piece now (03b2: a seal's ring kept whole in st.arms); a ring slot link of an older save still counts)
  function wears(p) { const u = p && p.acc && (p.acc.armour || p.acc.ring); if (!u || typeof st === 'undefined' || !st) return false; const now = Date.now(); if (u === wU && now - wT < 1500) return wR; wU = u; wT = now; const a = (st.arms || []).find(x => x.u === u) || (st.accs || []).find(x => x.u === u); wR = !!(a && a.sp === 'halo'); return wR; }
  /* the ring on a canvas, centred at (0, 0): rx across, broken (a gap, a loose shard in it), kintsugi seams, three motes.
     a0 turns the gap, am the motes; k the motes' brightness */
  function ring(c, rx, ry, a0, am, lw) { const g0 = a0 + 0.36, g1 = a0 + TAU - 0.36, arc = () => { c.beginPath(); c.ellipse(0, 0, rx, ry, 0, g0, g1); };
    c.lineCap = 'round'; arc(); c.strokeStyle = LN; c.lineWidth = lw * 1.75; c.stroke();
    const g = c.createLinearGradient(-rx, -ry, rx, ry); g.addColorStop(0, BONE_HI); g.addColorStop(0.55, BONE); g.addColorStop(1, BONE_D); arc(); c.strokeStyle = g; c.lineWidth = lw; c.stroke();
    c.beginPath(); c.ellipse(0, -lw * 0.18, rx, ry, 0, Math.max(g0, PI * 1.05), Math.min(g1, PI * 1.8)); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = lw * 0.22; c.stroke();
    // gold seams across the porcelain
    c.strokeStyle = GOLD; c.lineWidth = Math.max(0.8, lw * 0.2); for (const da of [1.5, 3.3, 4.6]) { const a = a0 + da, x = Math.cos(a) * rx, y = Math.sin(a) * ry, nx = Math.cos(a), ny = Math.sin(a) * 0.6; c.beginPath(); c.moveTo(x - nx * lw * 0.5, y - ny * lw * 0.5); c.lineTo(x + ny * lw * 0.2, y - nx * lw * 0.1); c.lineTo(x + nx * lw * 0.5, y + ny * lw * 0.5); c.stroke(); }
    // the loose shard in the gap
    { const x = Math.cos(a0) * rx * 1.04, y = Math.sin(a0) * ry * 1.04 - lw * 0.5, s = lw * 0.55; c.beginPath(); c.moveTo(x - s, y); c.lineTo(x, y - s * 0.8); c.lineTo(x + s, y + s * 0.1); c.lineTo(x - s * 0.1, y + s * 0.8); c.closePath(); c.fillStyle = BONE_HI; c.fill(); c.strokeStyle = LN; c.lineWidth = Math.max(0.8, lw * 0.22); c.stroke(); }
    // three golden motes
    for (let i = 0; i < 3; i++) { const a = am + i * TAU / 3, x = Math.cos(a) * rx * 1.14, y = Math.sin(a) * ry * 1.35, r = lw * (0.34 + 0.06 * i); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.55; try { blitSized(c, glowSprite('#FFE2A0'), x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4); } catch (e) {} c.restore(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#FFE9B0'; c.fill(); c.strokeStyle = '#8A6A2E'; c.lineWidth = Math.max(0.6, lw * 0.14); c.stroke(); } }
  function petHalo(c, p, X, Yfeet, h, t, flip) { if (!wears(p)) return; const s = still(), dir = flip ? 1 : -1, bob = s ? 0 : Math.sin(t * 1.3) * h * 0.015;
    c.save(); c.translate(X + dir * h * 0.4, Yfeet - h * 0.8 + bob); c.rotate(dir * 0.42);   // (behind its back, at the height of its head: clear of a name plate above it)
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.16; try { blitSized(c, glowSprite('#FFE9C0'), -h * 0.6, -h * 0.34, h * 1.2, h * 0.68); } catch (e) {} c.restore();
    ring(c, h * 0.44, h * 0.16, s ? 2.4 : 2.4 + t * 0.12, s ? 0.4 : t * 0.7, Math.max(2, h * 0.07)); c.restore(); }
  function haloAccDraw(c, x, y, s) { c.save(); c.translate(x, y); c.rotate(-0.22); ring(c, s * 0.8, s * 0.34, 0.7, 0.4, Math.max(1.4, s * 0.2)); c.restore(); }
  function haloAccSVG(n) { const id = `ach12${n}`;
    return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BONE_HI}"/><stop offset=".55" stop-color="${BONE}"/><stop offset="1" stop-color="${BONE_D}"/></linearGradient></defs>`
      + `<g transform="rotate(-14 32 33)"><ellipse cx="32" cy="33" rx="23" ry="10.5" fill="none" stroke="${LN}" stroke-width="9.5" stroke-dasharray="92 18" stroke-dashoffset="-8" stroke-linecap="round"/><ellipse cx="32" cy="33" rx="23" ry="10.5" fill="none" stroke="url(#${id})" stroke-width="5.6" stroke-dasharray="92 18" stroke-dashoffset="-8" stroke-linecap="round"/>`
      + `<path d="M14 27Q22 22.5 31 22.5" fill="none" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" opacity=".75"/><path d="M21 39.5l2.5 2 1-2.6M42 23.5l1 2.6 2.6-1.4M49 39l-2.6 1.6" fill="none" stroke="${GOLD}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<path d="M57.5 31l3 1.2-1 3-3-1.4z" fill="${BONE_HI}" stroke="${LN}" stroke-width="1.4" stroke-linejoin="round"/></g>`
      + [[10, 40, 2.6], [36, 12, 3], [54, 46, 2.3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 2.4}" fill="#FFE2A0" opacity=".35"/><circle cx="${x}" cy="${y}" r="${r}" fill="#FFE9B0" stroke="#8A6A2E" stroke-width="1.2"/>`).join(''); }
  /* the room: an element of its own, first in the pet's rig (so behind its picture, moving with it) */
  let styled = false;
  function style() { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = '.cath-halo{position:absolute;left:-12%;top:22%;width:86%;height:48%;pointer-events:none;animation:cath-halo-bob 4.2s ease-in-out infinite}.cath-halo svg{display:block;width:100%;height:100%;overflow:visible}.cath-halo.still{animation:none}@keyframes cath-halo-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3%)}}@media (prefers-reduced-motion:reduce){.cath-halo{animation:none}}'; document.head.appendChild(s); }
  function roomSVG(s) { const orbit = 'M4,25 a46,15 0 1,1 92,0 a46,15 0 1,1 -92,0', mote = (i, x, y) => `<g>${s ? '' : `<animateMotion dur="11s" begin="${-i * 11 / 3}s" repeatCount="indefinite" path="${orbit}"/>`}<circle cx="${s ? x : 0}" cy="${s ? y : 0}" r="4.4" fill="#FFE2A0" opacity=".35"/><circle cx="${s ? x : 0}" cy="${s ? y : 0}" r="1.9" fill="#FFE9B0" stroke="#8A6A2E" stroke-width=".7"/></g>`;
    return `<svg viewBox="0 0 100 50" aria-hidden="true"><defs><linearGradient id="cathHaloG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BONE_HI}"/><stop offset=".55" stop-color="${BONE}"/><stop offset="1" stop-color="${BONE_D}"/></linearGradient></defs>`
      + `<g transform="rotate(-24 50 25)"><ellipse cx="50" cy="25" rx="40" ry="12" fill="none" stroke="${LN}" stroke-width="6.4" stroke-dasharray="150 26" stroke-dashoffset="-10" stroke-linecap="round"/><ellipse cx="50" cy="25" rx="40" ry="12" fill="none" stroke="url(#cathHaloG)" stroke-width="3.8" stroke-dasharray="150 26" stroke-dashoffset="-10" stroke-linecap="round"/>`
      + `<path d="M18 18Q32 13.4 48 13.2" fill="none" stroke="#FFFFFF" stroke-width="1" stroke-linecap="round" opacity=".75"/><path d="M30 34.5l2 1.6.8-2.2M66 14.6l.8 2.2 2.2-1.2M79 32l-2.2 1.3" fill="none" stroke="${GOLD}" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/><path d="M93 22.5l2.4 1-.8 2.4-2.4-1.1z" fill="${BONE_HI}" stroke="${LN}" stroke-width="1" stroke-linejoin="round"/></g>`
      + mote(0, 8, 32) + mote(1, 58, 7) + mote(2, 90, 36) + '</svg>'; }
  function room(parts, p, t) { if (!parts || !parts.rig) return; const want = wears(p); let el = parts.cathHalo;
    if (!want) { if (el) { try { el.remove(); } catch (e) {} parts.cathHalo = null; } return; }
    const s = still(); if (el && el.isConnected && el._still === s) return; if (el) { try { el.remove(); } catch (e) {} }
    style(); el = document.createElement('div'); el.className = 'cath-halo' + (s ? ' still' : ''); el._still = s; el.innerHTML = roomSVG(s); parts.rig.insertBefore(el, parts.rig.firstChild); parts.cathHalo = el; }

  /* ======================= the reveal ======================= */
  const SIGILS = [['belfry', 'tide'], ['garden', 'bloom'], ['dunes', 'echo'], ['sepulchre', 'memory'], ['aurora', 'shelter'], ['yuggoth', 'charge'], ['library', 'truth'], ['moon', 'weight'], ['basilica', 'veil'], ['colours', 'balance'], ['choir', 'rhythm'], ['threshold', 'passage']];
  const TL = { join: 0.9, lock: 2.7, lattice: 4.4, narrow: 7.2, press: 10.6, tear: 15.6, rise: 16.6, title: 20.2, end: 25.5, short: 7.4 };
  const say = (name, ...a) => { try { if (typeof sfx !== 'undefined' && sfx[name]) sfx[name](...a); } catch (e) {} };
  function coin(c, x, y, R, glyph, lit, a) { if (R < 1 || a <= 0.01) return; const G = (typeof RiftSealFX !== 'undefined' && RiftSealFX.GLYPH) || null; c.save(); c.translate(x, y); c.globalAlpha = clamp(a, 0, 1);
    const g1 = c.createLinearGradient(-R, -R, R, R); if (lit) { g1.addColorStop(0, '#FFF6CF'); g1.addColorStop(0.45, '#F2C24C'); g1.addColorStop(1, '#8A5E10'); } else { g1.addColorStop(0, '#6E6880'); g1.addColorStop(1, '#2E2A3C'); }
    c.fillStyle = g1; c.strokeStyle = lit ? '#3A2608' : '#1A1626'; c.lineWidth = Math.max(1, R * 0.07); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.arc(0, 0, R * 0.78, 0, TAU); c.fillStyle = lit ? '#5E3E0A' : '#221E2E'; c.fill();
    c.save(); c.scale(R * 0.5, R * 0.5); c.beginPath(); if (G && (G[glyph] || G.star)) (G[glyph] || G.star)(c); else c.arc(0, 0, 0.6, 0, TAU); c.restore(); c.fillStyle = lit ? '#FFF4D2' : '#4A4460'; c.fill('evenodd');
    c.restore(); }
  const glowC = (c, x, y, r, col, a) => { if (a <= 0.004 || r <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = clamp(a, 0, 1); try { blitSized(c, glowSprite(col), x - r, y - r, r * 2, r * 2); } catch (e) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } c.restore(); };
  function caption(c, W, H, s, sub, a, y) { if (a <= 0.01) return; const F = typeof arcFont !== 'undefined' ? arcFont : 'sans-serif', fs = Math.max(15, Math.min(24, W * 0.052)); c.save(); c.globalAlpha = clamp(a, 0, 1); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const wrap = (txt, size, yy, col, wt) => { c.font = `${wt} ${Math.round(size)}px ${F}`; const words = txt.split(' '), lines = []; let cur = ''; for (const w of words) { const nx = cur ? cur + ' ' + w : w; if (c.measureText(nx).width > W * 0.86 && cur) { lines.push(cur); cur = w; } else cur = nx; } if (cur) lines.push(cur);
      lines.forEach((ln, i) => { const ly = yy + i * size * 1.28; c.lineWidth = 4; c.strokeStyle = 'rgba(7,5,12,.85)'; c.strokeText(ln, W / 2, ly); c.fillStyle = col; c.fillText(ln, W / 2, ly); }); return lines.length * size * 1.28; };
    const h1 = wrap(s, fs, y, BONE_HI, 800); if (sub) wrap(sub, fs * 0.72, y + h1 + fs * 0.2, GOLD_HI, 700); c.restore(); }
  /* one frame of the reveal at time t (seconds); full: the twelve seals are set (R'lyeh rises) */
  function frame(c, W, H, t, full, S) { const stl = S.still, R = Math.min(W, H) * 0.17, gx = W / 2, gy = H * 0.6, drift = stl ? 0 : t;
    // the night over Gaia
    const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#07050C'); bg.addColorStop(0.5, '#151028'); bg.addColorStop(1, '#241A3A'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
    for (const s of S.stars) { c.globalAlpha = s.a * (stl ? 0.8 : 0.6 + 0.4 * Math.sin(drift * s.tw + s.ph)); c.fillStyle = s.c; c.beginPath(); c.arc(s.x * W, s.y * H, s.r, 0, TAU); c.fill(); } c.globalAlpha = 1;
    const shake = !stl && full && t > TL.press && t < TL.rise + 1.2 ? (t < TL.tear ? sm((t - TL.press) / 4) * 2.2 : 5 * (1 - sm((t - TL.tear) / 2.2))) : 0; if (shake > 0.05) c.translate(Math.sin(t * 37) * shake, Math.cos(t * 43) * shake * 0.7);
    // ---- the Great Rift, high in the sky: narrows, bulges, is torn open ----
    const ry = H * 0.2, rw = W * 0.42, nar = full ? sm((t - TL.lattice) / (TL.narrow - TL.lattice)) : sm((t - TL.lattice) / 2.5) * 0.5, press = full ? sm((t - TL.narrow) / (TL.press - TL.narrow)) : 0, bulge = full ? sm((t - TL.press) / (TL.tear - TL.press)) : 0, tear = full ? eo((t - TL.tear) / 1.3) : 0;
    const openK = lerp(lerp(1, 0.1, nar), 2.9, tear), by = bulge * (1 - tear) * H * 0.045, seam = [];
    for (let i = 0; i <= 24; i++) { const u = i / 24, x = gx - rw + u * rw * 2, env = Math.sin(u * PI), j = S.jag[i] * H * 0.012; seam.push([x, ry + j + env * by * (1 + 0.25 * Math.sin(u * 9 + drift * 2)), env]); }
    // the shape behind it: vast, tentacled, pressing (seen only as a darker dark and its outline of violet light)
    if (full && press > 0.01) { const a = press * (1 - 0.35 * tear), hw = rw * (0.62 + 0.2 * bulge), hy = ry - H * 0.045 + by * 0.6, rim = `rgba(200,150,255,${0.75 * a})`; c.save(); c.globalAlpha = a;
      glowC(c, gx, hy, rw * 1.25, '#6A3FA8', 0.3 * a);
      /* a tapered tentacle from (x0, y0): a curve bending by `bend` and curling at its tip; w0 its root width. Filled as one
         outline (both sides of a tapering band) so it reads as flesh, not a line; rimmed in the violet light behind the wound */
      const tentacle = (x0, y0, len, a0, turn, curl, w0, ph) => { const N = 22, L = [], Rt = []; let x = x0, y = y0, ang = a0, sway = stl ? 0 : Math.sin(t * 1.1 + ph) * 0.35;
        for (let i = 0; i <= N; i++) { const u = i / N, w = w0 * Math.pow(1 - u * 0.94, 1.15); const nx = -Math.sin(ang), ny = Math.cos(ang); L.push([x + nx * w, y + ny * w]); Rt.push([x - nx * w, y - ny * w]);
          ang += (turn + sway * Math.sin(u * PI)) / N + (u > 0.68 ? curl / N * 2.2 : 0); x += Math.cos(ang) * len / N; y += Math.sin(ang) * len / N; }
        c.beginPath(); L.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); for (let i = Rt.length - 1; i >= 0; i--) c.lineTo(Rt[i][0], Rt[i][1]); c.closePath(); c.fill(); c.stroke();
        // a row of faint pale suckers along the underside
        c.save(); c.fillStyle = `rgba(190,160,230,${0.35 * a})`; for (let i = 3; i < N - 3; i += 2) { const p = Rt[i], q = L[i], k = 1 - i / N; c.beginPath(); c.arc(p[0] * 0.7 + q[0] * 0.3, p[1] * 0.7 + q[1] * 0.3, Math.max(0.6, w0 * 0.22 * k), 0, TAU); c.fill(); } c.restore(); };
      c.fillStyle = '#05030A'; c.strokeStyle = rim; c.lineWidth = 1.6; c.lineJoin = 'round';
      // the vast head: a dark, lumpy mass swelling behind the wound (no outline on top: it fades into the night), wider as it presses
      { c.save(); c.beginPath(); c.moveTo(gx - hw * 1.04, hy + H * 0.03); const top = hy - H * (0.15 + 0.03 * bulge);
        for (let i = 0; i <= 32; i++) { const u = i / 32, x = gx - hw * 1.04 + u * hw * 2.08, e = Math.sin(u * PI), y = lerp(hy + H * 0.03, top, Math.pow(e, 0.55)) + Math.sin(u * 17 + 1.3) * H * 0.006 * e; c.lineTo(x, y); }
        c.closePath(); const hg = c.createLinearGradient(0, top, 0, hy + H * 0.03); hg.addColorStop(0, 'rgba(5,3,10,0)'); hg.addColorStop(0.35, '#05030A'); hg.addColorStop(1, '#05030A'); c.fillStyle = hg; c.fill();
        c.clip(); c.strokeStyle = `rgba(200,150,255,${0.35 * a})`; c.lineWidth = 6; c.stroke(); c.restore(); c.fillStyle = '#05030A'; }
      // the tentacles: the middle ones hang through the seam, the outer ones splay sideways and curl up round the wound's edges, prying
      for (let i = 0; i < 9; i++) { const u = i / 8, side = u - 0.5, x0 = gx + side * hw * 1.7, k = 0.55 + 0.45 * bulge, len = H * (0.1 + 0.08 * S.ten[i % 7] + 0.06 * Math.abs(side)) * k + tear * H * 0.07, w0 = rw * (0.05 + 0.025 * (1 - Math.abs(side) * 2));
        tentacle(x0, hy + H * 0.015, len, PI / 2 - side * 2.0 * k, -side * 1.6, (i % 2 ? 1 : -1) * (0.8 + S.ten[i % 7]), w0, i * 1.7); }
      // the face's only feature: two flat cold lights over the wound
      for (const sd of [-1, 1]) { const ex = gx + sd * hw * 0.3, ey = hy - H * 0.04; glowC(c, ex, ey, R * 0.34, '#B8FFE2', 0.5 * bulge * a); c.fillStyle = `rgba(190,255,226,${0.75 * bulge})`; c.beginPath(); c.ellipse(ex, ey, R * 0.1, R * 0.035, sd * 0.25, 0, TAU); c.fill(); }
      c.restore(); }
    // the wound itself
    { const hw = H * 0.011 * openK; glowC(c, gx, ry + by * 0.5, rw * 1.15, '#B983F5', 0.28 + 0.3 * tear + 0.15 * bulge);
      c.beginPath(); seam.forEach(([x, y, e], i) => (i ? c.lineTo(x, y - hw * e) : c.moveTo(x, y))); for (let i = seam.length - 1; i >= 0; i--) c.lineTo(seam[i][0], seam[i][1] + hw * seam[i][2] * (1 + 1.6 * tear)); c.closePath();
      const wg = c.createLinearGradient(0, ry - hw, 0, ry + hw * 2.6); wg.addColorStop(0, '#E8C8FF'); wg.addColorStop(0.3, tear > 0.2 ? '#12071E' : '#B983F5'); wg.addColorStop(1, tear > 0.2 ? '#1B0C2C' : '#E8C8FF'); c.fillStyle = wg; c.fill(); c.strokeStyle = 'rgba(244,232,255,.9)'; c.lineWidth = 1.2 + tear; c.stroke();
      // cracks running from it while it is pressed
      if (bulge > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(232,200,255,${0.7 * bulge * (1 - 0.5 * tear)})`; c.lineWidth = 1; for (let i = 3; i < 22; i += 3) { const [x, y] = seam[i], d = (i % 2 ? 1 : -1), L = H * 0.03 * bulge * (0.5 + S.jag[i] + 1); c.beginPath(); c.moveTo(x, y); c.lineTo(x + L * 0.3 * d, y + L * 0.5 * d); c.lineTo(x + L * 0.1 * d, y + L * d); c.stroke(); } c.restore(); }
      // R'lyeh, rising through the open wound: a city of leaning spires, sea-green and black, one cold light
      if (full && t > TL.rise - 0.2) { const u = eo((t - TL.rise) / 3.4), cw = rw * 0.86, top = ry + hw * 2.2 - u * H * 0.115, a = sm((t - TL.rise + 0.2) / 0.8); c.save(); c.globalAlpha = a;
        c.beginPath(); c.rect(0, 0, W, ry + hw * (1 + 1.6 * tear) * 0.96); c.clip();
        glowC(c, gx, top + H * 0.04, cw * 1.1, '#5FE8C8', 0.3 * u);
        const g2 = c.createLinearGradient(0, top - H * 0.05, 0, top + H * 0.14); g2.addColorStop(0, '#2C5A4A'); g2.addColorStop(0.6, '#12271F'); g2.addColorStop(1, '#070D0B'); c.fillStyle = g2; c.beginPath(); c.moveTo(gx - cw, top + H * 0.16);
        S.city.forEach(([px, ph, lean], i) => { const x = gx - cw + px * cw * 2, w = cw * 0.075; c.lineTo(x - w, top + H * 0.09); c.lineTo(x + lean * w * 2, top + H * 0.09 - ph * H * 0.15); c.lineTo(x + w, top + H * 0.09); }); c.lineTo(gx + cw, top + H * 0.16); c.closePath(); c.fill(); c.strokeStyle = 'rgba(95,232,200,.35)'; c.lineWidth = 1; c.stroke();
        S.city.forEach(([px, ph, lean], i) => { if (i % 2) return; const x = gx - cw + px * cw * 2 + lean * cw * 0.05, y = top + H * 0.09 - ph * H * 0.075; c.fillStyle = 'rgba(127,255,212,.8)'; c.fillRect(x - 1, y, 2, 3); });
        const [bx, bh, bl] = S.city[4]; glowC(c, gx - cw + bx * cw * 2 + bl * cw * 0.15, top + H * 0.09 - bh * H * 0.15, R * 0.5, '#7FFFD4', 0.85 * u);
        c.restore(); }
      if (tear > 0 && tear < 1) { c.save(); c.globalAlpha = (1 - tear) * 0.5; c.fillStyle = '#F4E8FF'; c.fillRect(-20, -20, W + 40, H + 40); c.restore(); } }
    // ---- Gaia and her twelve sigils ----
    glowC(c, gx, gy, R * 2.3, MINT, 0.14 + 0.1 * sm((t - TL.lock) / 1.5));
    { c.save(); c.beginPath(); c.arc(gx, gy, R, 0, TAU); c.clip(); const og = c.createRadialGradient(gx - R * 0.35, gy - R * 0.4, R * 0.1, gx, gy, R * 1.05); og.addColorStop(0, '#8FE3E0'); og.addColorStop(0.5, '#2E7A9A'); og.addColorStop(1, '#0E2440'); c.fillStyle = og; c.fillRect(gx - R, gy - R, R * 2, R * 2);
      const sp = stl ? 0 : t * 0.02; for (const l of S.land) { const lx = ((l.x + sp) % 1.6) - 0.8; c.fillStyle = l.c; c.beginPath(); c.ellipse(gx + lx * R * 1.5, gy + l.y * R, l.rx * R, l.ry * R, l.rot, 0, TAU); c.fill(); }
      const sh = c.createRadialGradient(gx - R * 0.4, gy - R * 0.45, R * 0.5, gx, gy, R * 1.05); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(6,4,20,.62)'); c.fillStyle = sh; c.fillRect(gx - R, gy - R, R * 2, R * 2); c.restore();
      c.strokeStyle = 'rgba(156,240,222,.55)'; c.lineWidth = 1.5; c.beginPath(); c.arc(gx, gy, R, 0, TAU); c.stroke(); }
    const Rs = R * 1.95, cr = R * 0.27, pos = i => { const a = -PI / 2 + (i + 1) / 12 * TAU; return [gx + Math.cos(a) * Rs, gy + Math.sin(a) * Rs * 0.92]; }, latt = sm((t - TL.lock) / (TL.lattice - TL.lock));
    // the lattice: the ring through them and the dome it draws round the world
    if (latt > 0.01 && S.n >= 2) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,227,122,${0.55 * latt * (S.n >= 12 ? 1 : 0.5)})`; c.lineWidth = 1.4; c.beginPath(); let first = true; for (let i = 0; i <= 12 * latt + 0.001 && i <= 12; i++) { const [x, y] = pos((i + 11) % 12); first ? c.moveTo(x, y) : c.lineTo(x, y); first = false; } c.stroke();
      if (S.n >= 12) { c.strokeStyle = `rgba(156,240,222,${0.35 * latt})`; c.lineWidth = 1; for (let i = 0; i < 12; i += 1) { const [x, y] = pos(i); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(gx + (x - gx) * 0.2, gy + (y - gy) * 0.2 - R * 0.5, gx, gy - R * 1.02); c.stroke(); } glowC(c, gx, gy, Rs * 1.25, '#FFE9A8', 0.16 * latt); } c.restore(); }
    SIGILS.forEach(([id, glyph], i) => { const [x, y] = pos(i), lit = S.sealed[id];
      if (i === 11) { const u = eo((t - TL.join) / (TL.lock - TL.join)), x0 = gx, y0 = H * 1.04, cx1 = gx + W * 0.32, cy1 = H * 0.72, a = 1 - u, px = a * a * x0 + 2 * a * u * cx1 + u * u * x, py = a * a * y0 + 2 * a * u * cy1 + u * u * y;
        if (t >= TL.join) { if (u < 1) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(221,255,246,.5)'; c.lineWidth = cr * 0.5 * (1 - u) + 1; c.lineCap = 'round'; c.beginPath(); c.moveTo(lerp(px, x0, 0.25), lerp(py, y0, 0.25)); c.lineTo(px, py); c.stroke(); c.restore(); } glowC(c, px, py, cr * (3.4 - 1.4 * u), MINT, 0.6); coin(c, px, py, cr * (1.5 - 0.5 * u), glyph, true, 1); const f = clamp(1 - (t - TL.lock) / 0.8, 0, 1); if (t >= TL.lock && f > 0) glowC(c, x, y, cr * 6 * (1.2 - f * 0.4), '#FFFFFF', f * 0.9); }
        else coin(c, x, y, cr, glyph, false, 0.35); return; }
      if (lit) glowC(c, x, y, cr * 2.2, '#FFE37A', 0.3 + 0.2 * latt); coin(c, x, y, cr, glyph, lit, lit ? 1 : 0.5); });
    // ---- words ----
    const cy = H * 0.86, fade = (a, b) => sm((t - a) / 0.6) * (1 - sm((t - b) / 0.6));
    caption(c, W, H, 'The Passage Sigil joins the eleven.', S.n >= 12 ? 'Twelve seals stand round Gaia.' : `${S.n} of twelve seals are set.`, fade(TL.join + 0.4, full ? TL.lattice + 0.6 : TL.short - 0.9), cy);
    if (full) { caption(c, W, H, 'The cathedral unwinds: its cities are only models, its worlds quiet stone. The Great Rift narrows.', '', fade(TL.lattice + 1.1, TL.narrow + 0.5), cy);
      caption(c, W, H, 'Something vast presses against it from the other side.', 'It has lost the twelve sources that fed it.', fade(TL.narrow + 1.0, TL.tear - 0.2), cy);
      caption(c, W, H, 'The sky wound is forced open.', '', fade(TL.tear + 0.3, TL.title - 0.5), cy);
      const ta = sm((t - TL.title) / 1.0) * (1 - sm((t - TL.end + 1) / 1)); if (ta > 0.01) { const F = typeof arcFont !== 'undefined' ? arcFont : 'sans-serif'; c.save(); c.globalAlpha = ta; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${Math.round(Math.min(40, W * 0.094))}px ${F}`; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = 'rgba(7,5,12,.9)'; c.strokeText("R'LYEH RISES", W / 2, H * 0.4); c.fillStyle = '#B8FFE2'; c.fillText("R'LYEH RISES", W / 2, H * 0.4); c.restore(); caption(c, W, H, 'Above the world, the last dungeon waits.', 'The thirteenth dungeon is open on the map.', ta, cy); } }
    // in and out
    const dur = full ? TL.end : TL.short, k = Math.min(sm(t / 0.7), 1 - sm((t - dur + 0.7) / 0.7)); if (k < 0.999) { c.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); c.fillStyle = `rgba(7,5,12,${1 - k})`; c.fillRect(0, 0, W, H); } }
  function scene(full) { const R = rnd(1207), stars = [], land = [], jag = [], ten = [], sealed = {}; let n = 0;
    for (let i = 0; i < 90; i++) stars.push({ x: R(), y: R() * 0.9, r: 0.5 + R() * 1.1, a: 0.25 + R() * 0.6, tw: 0.6 + R() * 1.8, ph: R() * 6, c: R() < 0.2 ? '#DDFFF6' : '#E5DFC9' });
    for (let i = 0; i < 9; i++) land.push({ x: R() * 1.6, y: (R() - 0.5) * 1.4, rx: 0.16 + R() * 0.3, ry: 0.1 + R() * 0.2, rot: R() * 3, c: R() < 0.5 ? '#7FC98A' : '#5E9A62' });
    for (let i = 0; i <= 24; i++) jag.push(R() * 2 - 1); for (let i = 0; i < 7; i++) ten.push(R());
    const city = [[0.06, 0.34, -0.5], [0.17, 0.62, 0.4], [0.28, 0.48, -0.3], [0.4, 0.8, 0.5], [0.52, 1.0, -0.25], [0.63, 0.7, 0.45], [0.74, 0.86, -0.5], [0.85, 0.5, 0.3], [0.94, 0.3, -0.4]];
    for (const [id] of SIGILS) { let s = false; try { s = typeof riftSealed === 'function' && riftSealed(id); } catch (e) {} sealed[id] = !!s; if (s) n++; }
    return { stars, land, jag, ten, city, sealed, n, still: still(), dpr: 1 }; }
  let live = null;
  function reveal(o, done) { o = o || {}; if (live) { try { live.finish(); } catch (e) {} }
    let rl = !!o.rlyeh; try { if (o.rlyeh == null && typeof riftState === 'function') rl = !!riftState().rlyeh; } catch (e) {}
    const S = scene(rl), full = rl && S.n >= 12, dur = full ? TL.end : TL.short;
    const wrap = document.createElement('div'); wrap.id = 'cathReveal'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-label', "The twelve seals: R'lyeh is revealed");
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#07050C;touch-action:none;user-select:none;-webkit-user-select:none';
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; wrap.appendChild(cv);
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn small'; btn.textContent = 'Skip'; btn.setAttribute('aria-label', 'Skip the reveal'); btn.style.cssText = 'position:absolute;right:14px;top:calc(14px + env(safe-area-inset-top, 0px));z-index:1;opacity:.88'; wrap.appendChild(btn);
    document.body.appendChild(wrap);
    let t = 0, last = 0, raf = 0, over = false; const cues = [[TL.lock, () => { say('chime', 587, 0.7); say('chime', 880, 0.4); }], [TL.lattice, () => say('sparkle')], [TL.press + 0.2, () => say('hum')], [TL.tear, () => say('crash')], [TL.title, () => { say('chime', 196, 0.8); say('chime', 147, 0.7); }]].filter(q => full || q[0] <= TL.lattice); let ci = 0;
    const finish = () => { if (over) return; over = true; live = null; cancelAnimationFrame(raf); try { wrap.remove(); } catch (e) {} cv.width = cv.height = 1; if (done) { try { done(); } catch (e) {} } };
    const size = () => { const dpr = Math.min(2, window.devicePixelRatio || 1), W = wrap.clientWidth || window.innerWidth, H = wrap.clientHeight || window.innerHeight; if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } S.dpr = dpr; return [W, H, dpr]; };
    const draw = () => { const [W, H, dpr] = size(), c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); try { frame(c, W, H, t, full, S); } catch (e) { finish(); } };
    const tick = now => { if (over) return; const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; t += dt; while (ci < cues.length && t >= cues[ci][0]) { cues[ci][1](); ci++; } draw(); if (t >= dur) { finish(); return; } raf = requestAnimationFrame(tick); };
    btn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); finish(); });
    live = { finish, wrap, S, full, dur, get t() { return t; }, seek(v) { t = Math.max(0, v); while (ci < cues.length && t >= cues[ci][0]) ci++; draw(); } };
    draw(); raf = requestAnimationFrame(tick); return live; }

  return { reveal, frame, scene, TL, SIGILS, wears, petHalo, room, haloAccSVG, haloAccDraw, ring, get live() { return live; } };
})();
if (typeof CATH !== 'undefined') CATH.FINALE = CATH_FINALE;   // (reachable from a running stage: X.rift.self.amb.CATH.FINALE)
