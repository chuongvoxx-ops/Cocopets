/* v540 ST: MSTAT, the Yuggoth Engine's mechanical statues (the user, 2026-12-15, on the dark armour suits in Rift 06: "Rebuilt these mechs in
   the background, they're meant to be like very realistic statues/mechanical statues in the background"). Original designs, painted as
   solids in 2D once (where they are baked: the far field in 20u6e, an island's keel in 20zzk3e):
     0  the Warden: a faceless helm under a swept crest and two great curved horns (one snapped), stacked pauldrons, both gauntlets on the
        pommel of a sword planted point down, a cloak of ribbed plates
     1  the Sentinel: hooded, head bowed, a tall ringed staff in one hand, the other over its chest, folded vanes at its back
     2  a bust: the Warden's head and shoulders, broken off at the chest
   paint(q, v, pal, R, o): into q (its own canvas: the weathering is laid over what is already there), local units, origin at the waist,
   about 40 tall (y -21..19), 24 wide. pal: { hi, mid, body, rim } (hex), R: a random 0..1, o.plinth: the stepped plinth and fog under it
   (else the feet's block broken off under the hem). sprite(v, pal, ppu, seed): the same on a canvas of its own, cached. */
const MSTAT = (() => {
  const TAU = Math.PI * 2, hex = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  function paint(q, v, pal, R, o) { o = o || {};
    const hx = hex(pal.hi), bx = hex(pal.body), mx2 = hex(pal.mid), rx = hex(pal.rim), mix = (a, b, t, al) => `rgba(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)},${al == null ? 1 : al})`,
      ST = [118, 124, 136], LT = mix(hx, ST, 0.45), MD = mix(mx2, hx, 0.3), DK = mix(bx, [0, 0, 0], 0.55), RIM = mix(rx, ST, 0.3, 0.6), BD = mix(bx, mx2, 0.3), SEN = v === 1, BUST = v === 2;
    q.save();
        const pth = pts => { q.beginPath(); pts.forEach(([a, b], k) => k ? q.lineTo(a, b) : q.moveTo(a, b)); q.closePath(); };
        const bb = pts => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [a, b] of pts) { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, a); y1 = Math.max(y1, b); } return [x0, y0, x1, y1]; };
        const ol = (w, a) => { q.strokeStyle = `rgba(0,0,0,${a == null ? 0.5 : a})`; q.lineWidth = w || 0.06; q.stroke(); };
        const bev = (pts, k) => { q.save(); pth(pts); q.clip(); q.translate(0.1 * k, 0.12 * k); pth(pts); q.strokeStyle = 'rgba(0,0,0,.5)'; q.lineWidth = 0.22 * k; q.stroke(); q.translate(-0.2 * k, -0.24 * k); pth(pts); q.strokeStyle = mix(hx, ST, 0.6, 0.42); q.lineWidth = 0.14 * k; q.stroke(); q.restore(); pth(pts); };
        // (a rounded part: shaded across its width, lit on the left, a cold rim on the right)
        const cyl = (pts, k) => { const [x0, , x1] = bb(pts), gr = q.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, DK); gr.addColorStop(0.16, LT); gr.addColorStop(0.3, MD); gr.addColorStop(0.62, BD); gr.addColorStop(0.9, DK); gr.addColorStop(1, RIM); q.fillStyle = gr; pth(pts); q.fill(); bev(pts, 0.6); ol(k); };
        // (a flat slab lit from the upper left)
        const slab = (pts, t, k) => { const [x0, y0, x1, y1] = bb(pts), gr = q.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, t ? MD : LT); gr.addColorStop(0.45, t ? BD : MD); gr.addColorStop(1, DK); q.fillStyle = gr; pth(pts); q.fill(); bev(pts, 1); ol(k); };
        const groove = (a, b, c2, d, w) => { q.lineCap = 'round'; q.strokeStyle = 'rgba(0,0,0,.55)'; q.lineWidth = w || 0.08; q.beginPath(); q.moveTo(a, b); q.lineTo(c2, d); q.stroke(); q.strokeStyle = mix(hx, ST, 0.5, 0.22); q.lineWidth = (w || 0.08) * 0.6; q.beginPath(); q.moveTo(a + 0.05, b + 0.07); q.lineTo(c2 + 0.05, d + 0.07); q.stroke(); q.lineCap = 'butt'; };
        const limb = (ax2, ay2, bx2, by2, w0, w1) => { const L = Math.hypot(bx2 - ax2, by2 - ay2) || 1, nx = -(by2 - ay2) / L, ny = (bx2 - ax2) / L; cyl([[ax2 + nx * w0, ay2 + ny * w0], [bx2 + nx * w1, by2 + ny * w1], [bx2 - nx * w1, by2 - ny * w1], [ax2 - nx * w0, ay2 - ny * w0]]); };
        // the plinth: three stepped blocks with carved panels and broken corners
        const PL = o.plinth ? [[15.4, 19, 10.6], [13.2, 15.6, 9.4], [11.2, 13.4, 8.2]] : BUST ? [] : [[11.2, 13.0, 8.2]];
        for (const [y0, y1, w] of PL) { slab([[-w, y0], [w, y0], [w, y1], [-w, y1]], 1, 0.08); q.fillStyle = mix(hx, ST, 0.5, 0.25); q.fillRect(-w, y0, w * 2, 0.12);
          for (let px = -w + 1.2; px < w - 1.2; px += 2.6) { groove(px, y0 + 0.5, px + 2, y0 + 0.5, 0.05); groove(px, y1 - 0.5, px + 2, y1 - 0.5, 0.05); groove(px, y0 + 0.5, px, y1 - 0.5, 0.05); groove(px + 2, y0 + 0.5, px + 2, y1 - 0.5, 0.05); }
          q.fillStyle = 'rgba(0,0,0,.35)'; q.fillRect(-w, y1 - 0.25, w * 2, 0.25); }
        if (o.plinth) { q.save(); q.globalCompositeOperation = 'destination-out'; pth([[7.4, 11.2], [8.2, 11.2], [8.2, 12.4]]); q.fillStyle = '#000'; q.fill(); pth([[-10.6, 15.4], [-9.4, 15.4], [-10.6, 16.6]]); q.fill(); q.restore(); }
        // vanes folded at its back (the Sentinel) or the cloak's back edge (the Warden)
        if (SEN) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const tx = s * (3.4 + k * 1.1), ty = -10 + k * 0.6; slab([[s * 2.6, -8.6 + k * 0.3], [tx + s * 1.4, ty - 4.4 + k * 0.9], [tx + s * 2.0, ty + 2 + k * 2.2], [s * 3.4, 2 + k * 1.6]], 1, 0.06); groove(s * 3, -7.6 + k * 0.3, tx + s * 1.5, ty - 3.4 + k * 0.9, 0.05); }
        // the cloak: ribbed plates from the waist to the plinth, widening
        if (!BUST) { const NR = 9; for (let k = 0; k < NR; k++) { const u0 = k / NR, u1 = (k + 1) / NR, xa0 = -3.4 + 6.8 * u0, xa1 = -3.4 + 6.8 * u1, xb0 = -6.6 + 13.2 * u0, xb1 = -6.6 + 13.2 * u1, bot = 11.3 + Math.sin(k * 1.9) * 0.25;
          if (!SEN && k === 4) continue; cyl([[xa0, -0.4], [xa1, -0.4], [xb1, bot], [xb0, bot]], 0.05); groove((xa0 + xa1) / 2, 0.4, (xb0 + xb1) / 2, bot - 0.5, 0.035); }
        for (let y2 = 2.2; y2 < 11; y2 += 2.3) groove(-3.8 - y2 * 0.27, y2, 3.8 + y2 * 0.27, y2, 0.05);
        // its feet in heavy sabatons under the cloak's hem
        for (const sg of [-1, 1]) slab([[sg * 1.2, 10.4], [sg * 3.6, 10.2], [sg * 4.3, 11.3], [sg * 0.9, 11.3]], 0, 0.06); }
        // the sword planted point down (the Warden) or the staff (the Sentinel)
        if (BUST) { /* (no weapon) */ } else if (!SEN) { cyl([[-0.62, 0.4], [0.62, 0.4], [0.5, 11.0], [0, 11.6], [-0.5, 11.0]], 0.06); groove(0, 1.0, 0, 10.4, 0.07);
          q.save(); q.globalCompositeOperation = 'destination-out'; pth([[0.2, 6.2], [0.62, 5.6], [0.6, 7.0]]); q.fillStyle = '#000'; q.fill(); q.restore();   // (a notch out of the blade)
          slab([[-3.4, -0.5], [-1.2, -0.9], [1.2, -0.9], [3.4, -0.5], [3.7, 0.2], [2.2, 0.0], [-2.2, 0.0], [-3.7, 0.2]], 0, 0.07); groove(-3.0, -0.35, 3.0, -0.35, 0.04);
          cyl([[-0.36, -3.2], [0.36, -3.2], [0.36, -0.9], [-0.36, -0.9]], 0.05); for (let k = 0; k < 4; k++) groove(-0.36, -2.9 + k * 0.5, 0.36, -2.7 + k * 0.5, 0.04);
          q.beginPath(); q.arc(0, -3.75, 0.65, 0, TAU); q.fillStyle = (() => { const gr = q.createRadialGradient(-0.25, -4.0, 0.05, 0, -3.75, 0.7); gr.addColorStop(0, LT); gr.addColorStop(1, DK); return gr; })(); q.fill(); ol(0.06); }
        else { cyl([[3.75, -17.6], [4.35, -17.6], [4.45, 11.2], [3.65, 11.2]], 0.06); for (let k = 0; k < 6; k++) groove(3.65, -12 + k * 3.6, 4.45, -11.8 + k * 3.6, 0.05);
          q.lineWidth = 0.42; q.strokeStyle = MD; q.beginPath(); q.ellipse(4.05, -19.4, 1.6, 1.9, 0, 0, TAU); q.stroke(); q.lineWidth = 0.1; q.strokeStyle = 'rgba(0,0,0,.55)'; q.beginPath(); q.ellipse(4.05, -19.4, 1.85, 2.15, 0, 0, TAU); q.stroke(); q.beginPath(); q.ellipse(4.05, -19.4, 1.35, 1.65, 0, 0, TAU); q.stroke();
          for (const cx of [3.0, 5.1]) { q.strokeStyle = BD; q.lineWidth = 0.09; q.beginPath(); q.moveTo(cx, -18.2); for (let k = 1; k <= 7; k++) q.lineTo(cx + Math.sin(k * 1.3) * 0.08, -18.2 + k * 0.42); q.stroke(); } }
        // the torso: a breastplate with a keel down its middle, the waist's segments, a rune at the heart
        slab([[-4.9, -9.0], [4.9, -9.0], [4.2, -4.6], [3.3, -0.6], [-3.3, -0.6], [-4.2, -4.6]], 0, 0.08);
        q.save(); pth([[-4.9, -9.0], [4.9, -9.0], [4.2, -4.6], [3.3, -0.6], [-3.3, -0.6], [-4.2, -4.6]]); q.clip(); const tg = q.createLinearGradient(-4.9, 0, 4.9, 0); tg.addColorStop(0, 'rgba(0,0,0,.25)'); tg.addColorStop(0.35, 'rgba(255,255,255,.06)'); tg.addColorStop(0.75, 'rgba(0,0,0,.18)'); tg.addColorStop(1, 'rgba(0,0,0,.4)'); q.fillStyle = tg; q.fillRect(-5, -9.2, 10, 9); q.restore();
        groove(0, -8.8, 0, -4.8, 0.09); groove(-4.4, -5.6, 0, -4.4, 0.06); groove(4.4, -5.6, 0, -4.4, 0.06); for (let k = 0; k < 3; k++) groove(-3.6 + k * 0.1, -3.6 + k * 1.0, 3.6 - k * 0.1, -3.6 + k * 1.0, 0.07);
        for (const rr of [0.95, 0.6]) { q.beginPath(); q.arc(0, -6.5, rr, 0, TAU); q.strokeStyle = 'rgba(0,0,0,.55)'; q.lineWidth = 0.1; q.stroke(); q.beginPath(); q.arc(0.04, -6.44, rr, 0.2, 2.6); q.strokeStyle = mix(hx, ST, 0.6, 0.3); q.lineWidth = 0.05; q.stroke(); } groove(0, -7.2, 0, -5.8, 0.05); groove(-0.6, -6.5, 0.6, -6.5, 0.05);
        // arms: upper arm, elbow, forearm, gauntlets
        if (BUST) for (const sg of [-1, 1]) limb(sg * 5.4, -7.6, sg * 5.0, -4.4, 1.0, 0.95);
        else if (!SEN) for (const sg of [-1, 1]) { limb(sg * 5.4, -7.6, sg * 4.6, -3.4, 1.0, 0.85); q.beginPath(); q.arc(sg * 4.6, -3.3, 0.95, 0, TAU); q.fillStyle = BD; q.fill(); ol(0.06); limb(sg * 4.5, -3.2, sg * 1.2, -1.7, 0.9, 0.7); slab([[sg * 0.25, -2.6], [sg * 1.6, -2.6], [sg * 1.8, -1.0], [sg * 0.25, -0.9]], 0, 0.06); for (let k = 0; k < 3; k++) groove(sg * 0.3, -2.2 + k * 0.45, sg * 1.6, -2.2 + k * 0.45, 0.035); }
        else { limb(-5.4, -7.6, -4.4, -3.6, 1.0, 0.85); q.beginPath(); q.arc(-4.4, -3.5, 0.95, 0, TAU); q.fillStyle = BD; q.fill(); ol(0.06); limb(-4.3, -3.4, -0.6, -6.0, 0.9, 0.75); slab([[-1.2, -7.2], [0.6, -7.0], [0.9, -5.4], [-1.0, -5.2]], 0, 0.06);
          limb(5.4, -7.6, 4.8, -3.6, 1.0, 0.85); q.beginPath(); q.arc(4.8, -3.5, 0.95, 0, TAU); q.fillStyle = BD; q.fill(); ol(0.06); limb(4.8, -3.4, 4.1, -1.2, 0.9, 0.75); slab([[3.3, -2.2], [4.9, -2.2], [5.0, -0.2], [3.2, -0.2]], 0, 0.06); }
        // stacked pauldrons with ridges, one cracked through
        for (const sg of [-1, 1]) for (let k = 2; k >= 0; k--) { const o = k * 0.9, P2 = [[sg * (3.6 + o * 0.3), -10.4 + o], [sg * (7.6 + o * 0.4), -9.8 + o * 1.1], [sg * (8.3 + o * 0.35), -7.4 + o * 1.05], [sg * (6.6 + o * 0.3), -6.6 + o], [sg * (4.6 + o * 0.2), -7.4 + o]]; slab(P2, k > 0, 0.07); groove(sg * (4.2 + o * 0.3), -9.6 + o, sg * (7.8 + o * 0.4), -8.9 + o * 1.1, 0.05); }
        q.strokeStyle = 'rgba(0,0,0,.7)'; q.lineWidth = 0.07; q.beginPath(); q.moveTo(-6.0, -10.2); q.lineTo(-6.4, -9.2); q.lineTo(-6.1, -8.5); q.lineTo(-6.7, -7.4); q.stroke();
        // the gorget and the head
        slab([[-2.3, -10.8], [2.3, -10.8], [2.8, -8.8], [-2.8, -8.8]], 1, 0.06); for (let k = 0; k < 2; k++) groove(-2.4, -10.2 + k * 0.6, 2.4, -10.2 + k * 0.6, 0.04);
        const HB = SEN ? 1.3 : 0, hp = [[-2.0, -11.0 + HB], [-2.4, -13.2 + HB], [-1.7, -15.1 + HB], [0, -15.7 + HB], [1.7, -15.1 + HB], [2.4, -13.2 + HB], [2.0, -11.0 + HB], [0, -10.3 + HB]];
        if (!SEN) {   // (the Warden's horns, great curves swept up and out, the left one snapped; its crest)
          for (const sg of [-1, 1]) { const brk = sg < 0, hz = [[sg * 1.8, -13.8], [sg * 2.4, -12.6]], tip = brk ? [sg * 4.6, -15.2] : [sg * 4.4, -19.6];
            const gr = q.createLinearGradient(sg * 2, -12, tip[0], tip[1]); gr.addColorStop(0, LT); gr.addColorStop(0.6, MD); gr.addColorStop(1, DK); q.fillStyle = gr;
            q.beginPath(); q.moveTo(hz[0][0], hz[0][1]); if (brk) { q.bezierCurveTo(sg * 4.2, -15.0, sg * 4.8, -14.6, sg * 4.9, -15.6); q.lineTo(sg * 4.3, -15.0); q.lineTo(sg * 4.6, -14.4); q.bezierCurveTo(sg * 4.4, -13.4, sg * 3.4, -12.2, hz[1][0], hz[1][1]); }
            else { q.bezierCurveTo(sg * 4.8, -15.4, sg * 6.2, -17.6, tip[0], tip[1]); q.bezierCurveTo(sg * 5.4, -17.8, sg * 4.6, -14.6, hz[1][0], hz[1][1]); }
            q.closePath(); q.fill(); ol(0.07); for (let k = 1; k < (brk ? 4 : 8); k++) { const u = k / 9; groove(sg * (2.0 + 2.6 * u), -13.2 - 2.2 * u - (brk ? 0 : 1.4 * u * u), sg * (2.5 + 2.8 * u), -12.4 - 2.4 * u - (brk ? 0 : 1.2 * u * u), 0.03); } }
          slab([[-0.5, -15.5], [0.5, -15.5], [0.3, -18.6], [-0.2, -19.2]], 0, 0.06); }
        slab(hp, 0, 0.08);
        q.save(); pth(hp); q.clip(); const hg = q.createLinearGradient(-2.4, 0, 2.4, 0); hg.addColorStop(0, 'rgba(0,0,0,.3)'); hg.addColorStop(0.3, 'rgba(255,255,255,.08)'); hg.addColorStop(1, 'rgba(0,0,0,.45)'); q.fillStyle = hg; q.fillRect(-2.5, -16 + HB, 5, 6); q.restore();
        q.fillStyle = '#040306'; pth([[-1.75, -13.1 + HB], [1.75, -13.1 + HB], [1.35, -12.55 + HB], [-1.35, -12.55 + HB]]); q.fill(); groove(0, -15.4 + HB, 0, -13.2 + HB, 0.06); groove(0, -12.4 + HB, 0, -10.6 + HB, 0.05);
        if (SEN) {   // (the Sentinel's hood over its bowed head)
          const hd = [[-3.0, -9.6], [-3.2, -13.0], [-2.0, -16.0], [0, -16.8], [2.0, -16.0], [3.2, -13.0], [3.0, -9.6], [2.2, -10.4], [2.3, -13.4], [0, -15.0], [-2.3, -13.4], [-2.2, -10.4]]; slab(hd, 1, 0.07); for (const sg of [-1, 1]) groove(sg * 2.7, -10.2, sg * 1.8, -15.4, 0.05); }
        // weathering, over all of it: grain, rain streaks, cracks; a cold light from above; the plinth sunk in fog
        q.save(); q.globalCompositeOperation = 'source-atop';
        { const dg = q.createLinearGradient(-12, -21, 12, 19); dg.addColorStop(0, 'rgba(0,0,0,0.12)'); dg.addColorStop(1, 'rgba(0,0,0,0.5)'); q.fillStyle = dg; q.fillRect(-13, -22, 26, 42);   // (the whole of it a shade darker toward the lower right, and patches of grime)
          for (let k = 0; k < 26; k++) { const gx = -9 + R() * 18, gy = -18 + R() * 30, rr = 0.8 + R() * 2.2, gg = q.createRadialGradient(gx, gy, 0, gx, gy, rr); gg.addColorStop(0, 'rgba(8,8,10,.22)'); gg.addColorStop(1, 'rgba(8,8,10,0)'); q.fillStyle = gg; q.fillRect(gx - rr, gy - rr, rr * 2, rr * 2); } }
        for (let k = 0; k < 2600; k++) { const gx = -11 + R() * 22, gy = -21 + R() * 40, w = 0.05 + R() * 0.14; q.fillStyle = R() < 0.5 ? `rgba(0,0,0,${(0.06 + R() * 0.12).toFixed(3)})` : `rgba(210,220,235,${(0.03 + R() * 0.06).toFixed(3)})`; q.fillRect(gx, gy, w, w * (0.6 + R())); }
        for (let k = 0; k < 90; k++) { const gx = -9 + R() * 18, gy = -19 + R() * 30, L = 1 + R() * 5, gr = q.createLinearGradient(0, gy, 0, gy + L); gr.addColorStop(0, 'rgba(0,0,0,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(gx, gy, 0.04 + R() * 0.1, L); }
        q.strokeStyle = 'rgba(0,0,0,.6)'; q.lineWidth = 0.05; for (let k = 0; k < 14; k++) { let cx = -8 + R() * 16, cy = -16 + R() * 28; q.beginPath(); q.moveTo(cx, cy); for (let j = 0; j < 4; j++) { cx += (R() - 0.5) * 1.2; cy += 0.3 + R() * 0.8; q.lineTo(cx, cy); } q.stroke(); }
        const tl = q.createRadialGradient(-2.5, -21, 1, -1, -14, 16); tl.addColorStop(0, mix(rx, [255, 255, 255], 0.5, 0.3)); tl.addColorStop(0.5, mix(rx, ST, 0.5, 0.08)); tl.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = tl; q.fillRect(-12, -22, 24, 42);
        const vg = q.createLinearGradient(0, -20, 0, 19); vg.addColorStop(0, 'rgba(255,255,255,0.04)'); vg.addColorStop(0.45, 'rgba(0,0,0,0)'); vg.addColorStop(0.7, 'rgba(0,0,0,.36)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); q.fillStyle = vg; q.fillRect(-12, -22, 24, 42);
        if (o.plinth) { const fz = q.createLinearGradient(0, 6, 0, 17); fz.addColorStop(0, mix(mx2, ST, 0.15, 0)); fz.addColorStop(1, mix(mx2, ST, 0.15, 0.9)); q.fillStyle = fz; q.fillRect(-12, 6, 24, 13);
        q.globalCompositeOperation = 'destination-out'; const fo = q.createLinearGradient(0, 13.5, 0, 18.5); fo.addColorStop(0, 'rgba(0,0,0,0)'); fo.addColorStop(1, 'rgba(0,0,0,1)'); q.fillStyle = fo; q.fillRect(-12, 13.5, 24, 6); }
        else { q.globalCompositeOperation = 'destination-out'; q.fillStyle = '#000'; const yb = BUST ? -3.6 : 12.6; q.beginPath(); q.moveTo(-12, 20); q.lineTo(-12, yb); for (let x2 = -12; x2 <= 12; x2 += 0.7) q.lineTo(x2, yb + (R() - 0.3) * 1.2); q.lineTo(12, 20); q.closePath(); q.fill(); }
        q.restore();
    q.restore();
  }
  const CACHE = new Map();
  function sprite(v, pal, ppu, seed) { if (typeof document === 'undefined') return null; const P = Math.max(2, Math.round(ppu * 2) / 2), key = v + '|' + pal.hi + pal.body + pal.mid + pal.rim + '|' + P + '|' + (seed | 0); let s = CACHE.get(key); if (s) return s;
    const W = 26, H = 41, ax = 13, ay = 22, cv = document.createElement('canvas'); cv.width = Math.ceil(W * P); cv.height = Math.ceil(H * P); const q = cv.getContext('2d'); if (!q) return null;
    q.scale(P, P); q.translate(ax, ay); q.lineJoin = 'miter'; let r0 = ((seed | 0) * 7919 + 17) % 2147483647 || 1; const R = () => (r0 = (r0 * 16807) % 2147483647) / 2147483647;
    try { paint(q, v, pal, R, {}); } catch (e) { if (typeof console !== 'undefined') console.warn('MSTAT', e); return null; }
    s = { cv, ax, ay, W, H }; if (CACHE.size > 24) CACHE.delete(CACHE.keys().next().value); CACHE.set(key, s); return s; }
  return { paint, sprite, toHex, release: () => { CACHE.forEach(s => { s.cv.width = s.cv.height = 1; }); CACHE.clear(); } };
})();
if (typeof window !== 'undefined') window.MSTAT = MSTAT;
