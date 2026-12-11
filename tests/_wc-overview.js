// v488 WC: an overview picture of generated Storm Belfry floors (Rift 12 stage 6): each island in its level's colour with a cliff
// as deep as its level, the zip lines (copper, masts as dots, the cable's fall marked by the higher end), the launchers (dashed
// arcs), the bridges, the start, the far door, the packs. Seeds side by side. No game is played: CATH_ISLES.sample(seed).
// v490 WC: BIOMES=cathlight,cathdark,cathstorm (one per seed, in turn; default cathstorm): the zooming machine drawn as a violet rail.
// usage: /home/claude/work/slot.sh env HTML=/abs/test.html node tests/_wc-overview.js SEEDS=1,2,3 [BIOMES=...] OUT=/abs/out.png
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
const A = Object.assign({}, process.env); for (const a of process.argv.slice(2)) { const m = /^([A-Z_]+)=(.*)$/.exec(a); if (m) A[m[1]] = m[2]; }
(async () => {
  const seeds = (A.SEEDS || '1,2,3').split(',').map(Number), C = 11, W = 64 * C, H = 64 * C + 60;
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--disable-3d-apis', '--disable-gpu', '--mute-audio'] });
  const page = await browser.newPage({ viewport: { width: W * seeds.length, height: H } }); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto('file://' + path.resolve(A.HTML)); await page.waitForFunction(() => window.__pp, null, { timeout: 300000 }); await page.waitForTimeout(300);
  const BIOS = (A.BIOMES || 'cathstorm').split(','); const info = await page.evaluate(([seeds, C, W, H, BIOS]) => { window.__pp.quickStart('Ov'); const CI = window.CATH_ISLES, out = [];
    const cv = document.createElement('canvas'); cv.width = W * seeds.length; cv.height = H; cv.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;display:block'; document.body.appendChild(cv); const c = cv.getContext('2d');
    const PAL = { cathstorm: [['#55617A', '#8E9AB6', '#E7D3A0'], ['#2A3142', '#454E66', '#6E6250'], ['#0B0F18', '#151B29']], cathlight: [['#A898A0', '#E2D4D2', '#FFF0D2'], ['#5A4A58', '#80707C', '#A08A6A'], ['#2A1E2A', '#3A2A36']], cathdark: [['#3A2E52', '#5E4A86', '#9E84D6'], ['#160F22', '#241A38', '#3A2C5A'], ['#06040B', '#0E0A18']] }, DEPTH = [0.6, 1.4, 2.3];   /* v490 WC: each land's own colours */
    seeds.forEach((sd, si) => { const BIO = BIOS[si % BIOS.length], TOP = PAL[BIO][0], SIDE = PAL[BIO][1], NAME = { cathlight: 'The Radiant Nave', cathdark: 'The Eclipsed Crypt', cathstorm: 'The Storm Belfry' }[BIO], M = CI.sample(sd, BIO), I = M.isles, ox = si * W, oy = 40, MW = M.MW, G = M.G;
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, PAL[BIO][2][0]); g.addColorStop(1, PAL[BIO][2][1]); c.fillStyle = g; c.fillRect(ox, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 90; i++) c.fillRect(ox + (i * 977 % W), (i * 613 % H), 1.5, 1.5);
      if (!I) { c.fillStyle = '#fff'; c.fillText('seed ' + sd + ': no islands', ox + 10, 20); out.push(null); return; }
      const P = (x, y) => [ox + x * C, oy + y * C];
      // low islands first so a higher one's cliff hangs over the haze of a lower one
      const order = I.list.slice().sort((a, b) => a.level - b.level || a.cy - b.cy);
      for (const isl of order) { const dz = DEPTH[isl.level] * C; const set = new Set(isl.tiles);
        // its shadow on the abyss, then its cliff, then its top
        c.fillStyle = 'rgba(0,0,0,.35)'; for (const k of isl.tiles) { const x = k % MW, y = (k / MW) | 0; if (!set.has(k + MW)) { const [X0, Y0] = P(x, y + 1); c.fillRect(X0 + dz * 0.5, Y0 + dz * 1.6, C, C * 0.8); } }
        for (const k of isl.tiles) { const x = k % MW, y = (k / MW) | 0; if (set.has(k + MW)) continue; const [X0, Y0] = P(x, y + 1); const gr = c.createLinearGradient(0, Y0, 0, Y0 + dz * 1.3); gr.addColorStop(0, SIDE[isl.level]); gr.addColorStop(1, 'rgba(20,24,36,0)'); c.fillStyle = gr; c.fillRect(X0, Y0, C, dz * 1.3); }
        c.fillStyle = TOP[isl.level]; for (const k of isl.tiles) { const x = k % MW, y = (k / MW) | 0; const [X0, Y0] = P(x, y); c.fillRect(X0, Y0, C + 0.5, C + 0.5); }
        c.fillStyle = 'rgba(0,0,0,.18)'; for (const k of isl.tiles) if (M.props.has(k)) { const [X0, Y0] = P(k % MW, (k / MW) | 0); c.fillRect(X0 + 2, Y0 + 2, C - 4, C - 4); }
        const [lx, ly] = P(isl.cx, isl.y0 - 0.2); c.font = 'bold 12px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(['LOW', 'MID', 'HIGH'][isl.level] + (isl.start ? ' · start' : isl.exit ? ' · exit' : ''), lx, ly - 2); }
      // bridges
      for (const d of I.devs) if (d.kind === 'bridge') { c.fillStyle = '#B48A5A'; for (const k of d.tiles) { const [X0, Y0] = P(k % MW, (k / MW) | 0); c.fillRect(X0, Y0, C, C); } }
      // v492 WC: the traps (saw tracks with their blade, laser fences, mines, arrow / flame throwers with their reach)
      for (const t of M.traps) { const [X0, Y0] = P(t.x, t.y); c.lineCap = 'round';
        if (t.kind === 'saw') { const [ax, ay] = P(t.x0, t.y0), [bx, by] = P(t.x1, t.y1); c.strokeStyle = '#1A1424'; c.lineWidth = 4; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.strokeStyle = '#B8B0D8'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#E8E4F4'; c.beginPath(); c.arc(X0, Y0, 4, 0, 6.283); c.fill(); }
        else if (t.kind === 'fence') { const [bx, by] = P(t.x1, t.y1); c.strokeStyle = '#B07CF0'; c.lineWidth = 2; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(bx, by); c.stroke(); c.fillStyle = '#E8D8FF'; c.fillRect(X0 - 2, Y0 - 2, 4, 4); c.fillRect(bx - 2, by - 2, 4, 4); }
        else if (t.kind === 'mine') { c.fillStyle = '#C77DFF'; c.beginPath(); c.arc(X0, Y0, 3, 0, 6.283); c.fill(); c.strokeStyle = '#1A1424'; c.lineWidth = 1; c.stroke(); }
        else if (t.dx != null) { const [bx, by] = P(t.x + t.dx * t.len, t.y + t.dy * t.len); c.strokeStyle = t.kind === 'flame' ? 'rgba(255,140,90,.8)' : 'rgba(220,220,255,.8)'; c.lineWidth = t.kind === 'flame' ? 3 : 1.5; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X0, Y0); c.lineTo(bx, by); c.stroke(); c.setLineDash([]); c.fillStyle = '#3A3050'; c.fillRect(X0 - 3, Y0 - 3, 6, 6); } }
      // packs, start, door
      for (const p of M.packs) { const [X0, Y0] = P(p.x, p.y); c.fillStyle = '#FF6A7A'; c.beginPath(); c.arc(X0, Y0, 3.2, 0, 6.283); c.fill(); }
      { const [X0, Y0] = P(M.start.x, M.start.y); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(X0, Y0, 5, 0, 6.283); c.fill(); c.strokeStyle = '#000'; c.stroke(); }
      { const [X0, Y0] = P(I.exitAt.x, I.exitAt.y); c.fillStyle = '#8FE0A6'; c.fillRect(X0 - 5, Y0 - 12, 10, 14); c.strokeStyle = '#000'; c.strokeRect(X0 - 5, Y0 - 12, 10, 14); }
      // devices: the cable drawn at its height (up the screen), masts from the island's top; the launch arc at its height
      c.lineCap = 'round';
      for (const d of I.devs) { if (d.kind === 'zip') { for (const e of [d.a, d.b]) { const [X0, Y0] = P(e.tx, e.ty); c.strokeStyle = '#3A2A18'; c.lineWidth = 4; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X0, Y0 - (e.z + 0.35) * C); c.stroke(); c.strokeStyle = '#D9A15A'; c.lineWidth = 2; c.stroke(); const [bx, by] = P(e.x, e.y); c.strokeStyle = '#FFD447'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(bx, by, 5, 2.5, 0, 0, 6.283); c.stroke(); }
          c.strokeStyle = '#E8954A'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 24; i++) { const p = CI.cablePt(d, i / 24), [X0, Y0] = P(p.x, p.y); i ? c.lineTo(X0, Y0 - p.z * C) : c.moveTo(X0, Y0 - p.z * C); } c.stroke();
          const hi = d.a.z > d.b.z ? d.a : d.b.z > d.a.z ? d.b : null, lo = hi === d.a ? d.b : d.a; if (hi) { const mid = CI.cablePt(d, 0.5), [mx, my] = P(mid.x, mid.y); c.fillStyle = '#FFE9B0'; c.font = 'bold 10px sans-serif'; c.fillText('zip ' + d.len.toFixed(0), mx, my - mid.z * C - 6); } else { const mid = CI.cablePt(d, 0.5), [mx, my] = P(mid.x, mid.y); c.fillStyle = '#FFE9B0'; c.font = 'bold 10px sans-serif'; c.fillText('zip ' + d.len.toFixed(0), mx, my - mid.z * C - 6); } void lo; }
        else if (d.kind === 'zoom') { c.strokeStyle = 'rgba(40,10,70,.8)'; c.lineWidth = 7; c.beginPath(); for (let i = 0; i <= 20; i++) { const p = CI.zoomPt(d, i / 20), [X0, Y0] = P(p.x, p.y); i ? c.lineTo(X0, Y0 - p.z * C) : c.moveTo(X0, Y0 - p.z * C); } c.stroke(); c.strokeStyle = '#C77DFF'; c.lineWidth = 3; c.stroke(); c.strokeStyle = '#F1E0FF'; c.lineWidth = 1; c.stroke();
          for (const e of [d.a, d.b]) { const [X0, Y0] = P(e.x, e.y); c.strokeStyle = '#C77DFF'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(X0, Y0 - e.z * C, 5, 9, 0, 0, 6.283); c.stroke(); }
          const p = CI.zoomPt(d, 0.5), [mx, my] = P(p.x, p.y); c.fillStyle = '#F1E0FF'; c.font = 'bold 10px sans-serif'; c.fillText('zoom ' + d.len.toFixed(0), mx, my - p.z * C - 8); }
        else if (d.kind === 'launch') { c.setLineDash([5, 5]); c.strokeStyle = '#FFD447'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 30; i++) { const p = CI.arcPt(d, i / 30, 'a'), [X0, Y0] = P(p.x, p.y); i ? c.lineTo(X0, Y0 - p.z * C) : c.moveTo(X0, Y0 - p.z * C); } c.stroke(); c.setLineDash([]);
          for (const e of [d.a, d.b]) { const [X0, Y0] = P(e.x, e.y); c.fillStyle = 'rgba(255,212,71,.35)'; c.beginPath(); c.ellipse(X0, Y0, 8, 4, 0, 0, 6.283); c.fill(); c.strokeStyle = '#FFD447'; c.lineWidth = 2; c.stroke(); }
          const p = CI.arcPt(d, 0.5, 'a'), [mx, my] = P(p.x, p.y); c.fillStyle = '#FFE9B0'; c.font = 'bold 10px sans-serif'; c.fillText('launch ' + d.len.toFixed(0), mx, my - p.z * C - 6); } }
      c.fillStyle = '#FFFFFF'; c.font = 'bold 15px sans-serif'; c.textAlign = 'left'; c.fillText(`${NAME} · seed ${sd} · ${I.list.length} islands · ${I.devs.filter(d => d.kind === 'zip').length} zip line${I.devs.filter(d => d.kind === 'zip').length === 1 ? '' : 's'} · ${I.devs.filter(d => d.kind === 'launch').length} launcher${I.devs.filter(d => d.kind === 'launch').length === 1 ? '' : 's'} ${I.devs.some(d => d.kind === 'zoom') ? ' · ' + I.devs.filter(d => d.kind === 'zoom').length + ' zooming machine' + (I.devs.filter(d => d.kind === 'zoom').length === 1 ? '' : 's') : ''} · ${I.devs.filter(d => d.kind === 'bridge').length} bridge${I.devs.filter(d => d.kind === 'bridge').length === 1 ? '' : 's'} · ${M.packs.length} packs · ${M.traps.length} traps`, ox + 10, 22);
      out.push({ seed: sd, n: I.list.length, levels: I.list.map(l => l.level).join(''), devs: I.devs.map(d => d.kind + ':' + d.a.isle + '-' + d.b.isle).join(' ') }); });
    return out; }, [seeds, C, W, H, BIOS]);
  await page.screenshot({ path: A.OUT || '/tmp/overview.png' });
  console.log(JSON.stringify(info), 'page errors', JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})();
