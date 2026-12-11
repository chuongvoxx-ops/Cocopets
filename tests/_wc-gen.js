// v488 WC: the Storm Belfry's islands (Rift 12 stage 6, 20zzk3d-cath-isles.js): the generator over many seeds, without a game.
// For each seed: CATH_ISLES.sample(seed) (riftDef + genFloor, as the stage makes it) and checks: islands 4-6, the start island low
// (level 0), the exit island high (2) and not the start's, at least two zip lines and one launcher, ride lengths in range, every
// end on open floor of its own island, every walkable tile reachable from the start walking and riding (a BFS of its own, both
// ways), every pack on land, on an island other than the start's, and >= 4.5 tiles from every end, no trap / pot / shrine / stone
// on or beside an end, nothing standing on the abyss.
// v490 WC: all three dungeons (BIOME=cathlight | cathdark | cathstorm, default all three): Dark needs a zooming machine, a launcher
// and a zip line; Light and Thunder two zip lines and a launcher.
// usage: HTML=/abs/test.html node tests/_wc-gen.js [N=300] [FROM=1] [BIOME=...]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
const A = Object.assign({}, process.env); for (const a of process.argv.slice(2)) { const m = /^([A-Z_]+)=(.*)$/.exec(a); if (m) A[m[1]] = m[2]; }
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--disable-3d-apis', '--disable-gpu', '--mute-audio'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); const errors = []; page.on('pageerror', e => errors.push(e.message));
  const html = A.HTML || 'test.html'; await page.goto('file://' + (path.isAbsolute(html) ? html : path.resolve(__dirname, '..', html)));
  await page.waitForFunction(() => window.__pp, null, { timeout: 300000 }); await page.waitForTimeout(300);
  const allOut = {}; for (const BIO of (A.BIOME || 'cathlight,cathdark,cathstorm').split(',')) { const out = await page.evaluate(([N, FROM, BIO]) => {
    const P = window.__pp; P.quickStart('Gen'); const CI = window.CATH_ISLES, fails = [], stat = { isl: {}, zips: [], laus: [], brs: 0, extra: 0, tries: {}, packs: [], zipLen: [], lauLen: [], levels: {}, fallback: 0 };
    const TW = CI.T.WALK, TB = CI.T.BRIDGE;
    for (let s = FROM; s < FROM + N; s++) {
      const M = CI.sample(s, BIO), I = M.isles, bad = w => fails.push(s + ': ' + w);
      if (!I) { stat.fallback++; bad("no islands (old floor) " + (M.islesWhy || []).join(",")); continue; }
      const { MW, MH, G } = M, NN = MW * MH, walk = k => TW[G[k]] === 1, nI = I.list.length;
      if (s < FROM + 12) stat.kinds = (stat.kinds || []).concat([s + ': ' + nI + ' isl L' + I.list.map(l => l.level).join('') + ' ' + I.devs.map(d => d.kind[0] + (d.tree ? '' : '*') + d.a.isle + d.b.isle + ':' + d.len.toFixed(0)).join(' ')]);
      stat.isl[nI] = (stat.isl[nI] || 0) + 1; stat.tries[M.islesTries] = (stat.tries[M.islesTries] || 0) + 1;
      if (nI < 4 || nI > 6) bad('islands ' + nI);
      if (I.list[I.start].level !== 0) bad('start not low'); if (I.list[I.exit].level !== 2 || I.exit === I.start) bad('exit not high');
      I.list.forEach(l => { stat.levels[l.level] = (stat.levels[l.level] || 0) + 1; });
      const zips = I.devs.filter(d => d.kind === 'zip'), laus = I.devs.filter(d => d.kind === 'launch'); stat.zips.push(zips.length); stat.laus.push(laus.length); stat.brs += I.devs.filter(d => d.kind === 'bridge').length; stat.extra += I.devs.filter(d => !d.tree).length;
      const zooms = I.devs.filter(d => d.kind === 'zoom'); stat.zooms = (stat.zooms || []).concat([zooms.length]); zooms.forEach(d => { (stat.zoomLen = stat.zoomLen || []).push(d.len); if (d.len < 8 || d.len > 26.5) bad('zoom len ' + d.len.toFixed(1)); });
      if (BIO === 'cathdark') { if (!zooms.length) bad('no zoom'); if (!zips.length) bad('no zip'); } else { if (zips.length < 2) bad('zips ' + zips.length); if (zooms.length) bad('a zoom outside the Crypt'); } if (laus.length < 1) bad('no launcher');
      zips.forEach(d => { stat.zipLen.push(d.len); if (d.len < 5 || d.len > 19.5) bad('zip len ' + d.len.toFixed(1)); for (let i = 0; i <= 10; i++) if (CI.cableZ(d, i / 10) - CI.ZIP.hang < 0.3) bad('cable too low'); });
      laus.forEach(d => { stat.lauLen.push(d.len); if (d.len < 6 || d.len > 23.5) bad('launch len ' + d.len.toFixed(1)); });
      const ofAt = (x, y) => I.of[Math.floor(y) * MW + Math.floor(x)], ends = [];
      for (const d of I.devs) for (const e of [d.a, d.b]) { if (d.kind === 'bridge') continue; ends.push(e); const k = Math.floor(e.y) * MW + Math.floor(e.x);
        if (!walk(k) || ofAt(e.x, e.y) !== e.isle) bad('end off its island'); for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) { const kk = k + yy * MW + xx; if (!walk(kk)) bad('end not on open floor'); } }
      for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) if (Math.hypot(ends[i].x - ends[j].x, ends[i].y - ends[j].y) < 4.4) bad('ends too close');
      // reachability, walking and riding both ways
      const seen = new Uint8Array(NN), q = [Math.floor(M.start.y) * MW + Math.floor(M.start.x)]; seen[q[0]] = 1; const L = new Map();
      for (const d of I.devs) if (d.kind !== 'bridge') { const ka = Math.floor(d.a.y) * MW + Math.floor(d.a.x), kb = Math.floor(d.b.y) * MW + Math.floor(d.b.x); L.set(ka, kb); L.set(kb, ka); }
      for (let h = 0; h < q.length; h++) { const k = q[h]; for (const dk of [1, -1, MW, -MW]) { const kk = k + dk; if (!seen[kk] && walk(kk)) { seen[kk] = 1; q.push(kk); } } const l = L.get(k); if (l != null && !seen[l]) { seen[l] = 1; q.push(l); } }
      let un = 0; for (let k = 0; k < NN; k++) if (walk(k) && !seen[k]) un++; if (un) bad(un + ' tiles stranded');
      let off = 0; for (let k = 0; k < NN; k++) if (walk(k) && G[k] !== TB && I.of[k] < 0) off++; if (off) bad(off + ' floor tiles of no island');
      const nearE = (x, y, r) => ends.some(e => Math.hypot(e.x - x, e.y - y) < r);
      stat.packs.push(M.packs.length);
      for (const p of M.packs) { const o = ofAt(p.x, p.y); if (o == null || o < 0) bad('pack off land'); else if (o === I.start) bad('pack on the start island'); if (nearE(p.x, p.y, 4.5)) bad('pack by an end'); }
      for (const t of M.traps) if (nearE(t.x, t.y, 3) || !walk(Math.floor(t.y) * MW + Math.floor(t.x))) bad('trap by an end / off land');
      // (v488 WC: every trap's rail / line wholly on its own island's floor)
      { stat.tk = stat.tk || {}; for (const t of M.traps) stat.tk[t.kind] = (stat.tk[t.kind] || 0) + 1; stat.tk.areaHaz = (stat.tk.areaHaz || 0) + M.hazards.filter(h => h.area).length; stat.tk.rooms = (stat.tk.rooms || 0) + M.rooms.length - 1;   /* v492 WC: traps by kind, room hazards (lasers), combat rooms */
        const ends = I.devs.filter(d => d.kind !== 'bridge').flatMap(d => [d.a, d.b]); for (const t of M.traps) { if (ends.some(e => Math.hypot(e.x - t.x, e.y - t.y) < 3)) bad('trap on a device end'); if (I.of[Math.floor(t.y) * MW + Math.floor(t.x)] === I.start) bad('trap on the start island'); for (const d of I.devs) if (d.kind === 'bridge' && d.tiles.includes(Math.floor(t.y) * MW + Math.floor(t.x))) bad('trap on a bridge'); } }
      { const T0 = M.islesTraps || {}; stat.trap = stat.trap || { kept: 0, clipped: 0, dropped: 0, left: 0 }; for (const k in T0) stat.trap[k] += T0[k]; stat.trap.left += M.traps.length;
        const on = (x, y, is) => { const k = Math.floor(y) * MW + Math.floor(x); return walk(k) && I.of[k] === is; };
        const seg = (ax, ay, bx, by, is) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 4); for (let i = 0; i <= n; i++) if (!on(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, is)) return false; return true; };
        for (const t of M.traps) { const is = ofAt(t.x, t.y); let good = is >= 0 && on(t.x, t.y, is);
          if (good && t.x0 != null && t.x1 != null) good = seg(t.x0, t.y0, t.x1, t.y1, is); else if (good && t.x1 != null) good = seg(t.x, t.y, t.x1, t.y1, is); else if (good && t.dx != null) good = seg(t.x, t.y, t.x + t.dx * t.len, t.y + t.dy * t.len, is);
          if (!good) bad('trap ' + t.kind + ' leaves its island'); }
        // the rooms' sweeping laser (20b asks M.clipLen): 40 random sweeps a floor round random island floor tiles, each wholly on its island
        let ls = 0, lz = 0; for (let j = 0; j < 40; j++) { const isl = I.list[(j * 7 + s) % I.list.length], k = isl.tiles[(j * 131 + s * 17) % isl.tiles.length], x = k % MW + 0.5, y = ((k / MW) | 0) + 0.5, a = j * 0.77; if (!walk(k)) continue; const len = M.clipLen(x, y, a, 5); if (!(len >= 1)) { lz++; continue; } ls++; if (!seg(x - Math.cos(a) * len, y - Math.sin(a) * len, x + Math.cos(a) * len, y + Math.sin(a) * len, isl.id)) bad('laser sweep leaves its island'); }
        stat.laser = stat.laser || { sweeps: 0, skipped: 0 }; stat.laser.sweeps += ls; stat.laser.skipped += lz; }
      for (const p of M.pots) if (nearE(p.x, p.y, 1.5) || !walk(Math.floor(p.y) * MW + Math.floor(p.x))) bad('pot by an end / off land');
      for (const p of M.shrines.concat(M.stones)) if (nearE(p.x, p.y, 2.2)) bad('shrine/stone by an end');
      if (Math.hypot(I.exitAt.x - M.start.x, I.exitAt.y - M.start.y) < 10) bad('exit near the start');
    }
    const med = a => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };
    return { fails: fails.slice(0, 40), nFail: fails.length, isl: stat.isl, tries: stat.tries, levels: stat.levels, zips: med(stat.zips), laus: med(stat.laus), bridges: stat.brs, extra: stat.extra, packs: [Math.min(...stat.packs), med(stat.packs), Math.max(...stat.packs)], zipLen: [Math.min(...stat.zipLen).toFixed(1), med(stat.zipLen).toFixed(1), Math.max(...stat.zipLen).toFixed(1)], lauLen: [Math.min(...stat.lauLen).toFixed(1), med(stat.lauLen).toFixed(1), Math.max(...stat.lauLen).toFixed(1)], fallback: stat.fallback, zooms: med(stat.zooms || [0]), zoomLen: stat.zoomLen ? [Math.min(...stat.zoomLen).toFixed(1), med(stat.zoomLen).toFixed(1), Math.max(...stat.zoomLen).toFixed(1)] : null, traps: stat.trap, trapKinds: stat.tk, laser: stat.laser, kinds: stat.kinds };
  }, [+(A.N || 300), +(A.FROM || 1), BIO]);
  console.log(BIO, JSON.stringify(Object.assign({}, out, { kinds: (out.kinds || []).slice(0, 4) })));
  console.log(BIO, out.nFail ? 'FAILURES ' + out.nFail : 'ALL OK'); allOut[BIO] = out.nFail; }
  console.log(Object.values(allOut).some(n => n) ? 'FAILURES' : 'ALL OK (every land)', 'page errors', JSON.stringify(errors.slice(0, 5)));
  await browser.close();
})();
