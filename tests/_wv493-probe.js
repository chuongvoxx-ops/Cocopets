// v493 WV: probes and shots for the island dungeons' feet, bridges and stray traps.
//   HTML=<test.html> STAGE=light|dark|storm /home/claude/work/slot.sh node tests/_wv493-probe.js <outdir> [scenes=traps,feet,bridge]
//   traps : every trap / hazard not standing wholly on island floor (bridges and abyss count as off), and a shot of the first
//   feet  : the camera on the lowest island's southern rim (its underside), GPU then plain 2D (__WV_GL = 0)
//   bridge: the camera on a bridge device, GPU then plain 2D
const { open } = require('/home/claude/work/yc/enter.js'); const fs = require('fs');
(async () => {
  const out = process.argv[2] || '/home/claude/work/wv/p493', scenes = (process.argv[3] || 'traps,feet,bridge').split(','); fs.mkdirSync(out, { recursive: true });
  const T = await open({ html: process.env.HTML, gl: process.env.NOWEBGL ? false : true, noWebGL: !!process.env.NOWEBGL, dpr: 1 });
  await T.stage(process.env.STAGE || 'light'); await T.run(+process.env.WAIT || 8);
  await T.killAll(); await T.run(0.6);
  const freeze = async () => { await T.M(() => { window.__pp.arc.game._dbg.g.hitStop = 60; }); await T.page.waitForTimeout(600); };
  const thaw = () => T.M(() => { window.__pp.arc.game._dbg.g.hitStop = 0; });
  const cam = (x, y, z, px, py) => T.M(([x, y, z, px, py]) => { const D = window.__pp.arc.game._dbg, mod = D.RIFT.self.mod; if (px != null) { D.me.x = px; D.me.y = py; } mod.__cam0 = mod.__cam0 || mod.cam; mod.cam = () => ({ x, y, k: 1, zoom: z }); }, [x, y, z, px, py]);
  const both = async (name) => { await T.run(1.4); await freeze(); await T.shot(out + '/' + name + '.png'); await thaw(); await T.M(() => { window.__WV_GL = 0; }); await T.run(0.8); await freeze(); await T.shot(out + '/' + name + '-2d.png'); await thaw(); await T.M(() => { window.__WV_GL = 1; }); };
  for (const sc of scenes) {
    if (sc === 'traps') { const r = await T.M(() => { const D = window.__pp.arc.game._dbg, S = window.CATH_ISLES.cur(), M = D.M, MW = M.MW, of = S.I.of, TB = typeof T_BRIDGE !== 'undefined' ? T_BRIDGE : 5;
        const on = (x, y) => { const k = Math.floor(y) * MW + Math.floor(x); return of && of[k] >= 0 && M.G[k] !== TB && M.G[k] !== (typeof T_GAP !== 'undefined' ? T_GAP : 2); };
        const pts = t => { const p = [[t.x, t.y]]; if (t.x0 != null) for (let i = 0; i <= 8; i++) p.push([t.x0 + (t.x1 - t.x0) * i / 8, t.y0 + (t.y1 - t.y0) * i / 8]); else if (t.x1 != null) for (let i = 0; i <= 8; i++) p.push([t.x + (t.x1 - t.x) * i / 8, t.y + (t.y1 - t.y) * i / 8]); return p; };
        const bad = D.traps.filter(t => pts(t).some(([x, y]) => !on(x, y))).map(t => ({ kind: t.kind, x: t.x, y: t.y, x0: t.x0, y0: t.y0, x1: t.x1, y1: t.y1, cathX: t.cathX, px: t.px, py: t.py }));
        const hz = (D.hazards || []).filter(h => !h.area && !on(h.x, h.y)).map(h => ({ kind: h.kind, x: h.x, y: h.y }));
        return { traps: D.traps.length, kinds: D.traps.map(t => t.kind).join(','), bad, hz, devs: S.devs.map(d => d.kind) }; });
      console.log('traps', JSON.stringify(r)); if (r.bad.length) { const b = r.bad[0]; await cam(b.x, b.y, 0.9, b.x, b.y + 1); await T.run(1.2); await freeze(); await T.shot(out + '/trap.png'); await thaw(); } }
    if (sc === 'feet') { const p = await T.M((isl) => { const S = window.CATH_ISLES.cur(), MW = window.__pp.arc.game._dbg.M.MW; const L = S.I.list.slice().sort((a, b) => a.level - b.level || b.tiles.length - a.tiles.length)[isl]; let by = -1, bx = 0;
        for (const k of L.tiles) { const ty = (k / MW) | 0; if (ty > by) { by = ty; bx = k % MW; } } return [bx + 0.5, by + 2.6, bx + 0.5, by - 1.5]; }, +process.env.ISLE || 0);
      await cam(p[0], p[1], +process.env.FZOOM || 0.8, p[2], p[3]); await both('feet');
      if (process.env.ZONES) console.log('zones', JSON.stringify(await T.M(() => { const D = window.__pp.arc.game._dbg; return { me: [D.me.x, D.me.y], zones: (D.zones || []).map(z => ({ shape: z.shape, x: z.x, y: z.y, a: z.a, len: z.len, hz: z.hz, col: z.color })), hz: (D.hazards || []).filter(h => Math.hypot(h.x - D.me.x, h.y - D.me.y) < 6).map(h => ({ k: h.kind, x: h.x, y: h.y, area: h.area })), mons: D.mons.filter(m => !m.dead && Math.hypot(m.x - D.me.x, m.y - D.me.y) < 6).map(m => m.id) }; }))); }
    if (sc === 'mons') console.log('mons', JSON.stringify(await T.M(() => { const D = window.__pp.arc.game._dbg, S = window.CATH_ISLES.cur(), M = D.M, of = S.I.of; return D.mons.filter(m => !m.dead).map(m => ({ id: m.id || m.kind || m.type, name: m.name, x: +m.x.toFixed(1), y: +m.y.toFixed(1), on: of[Math.floor(m.y) * M.MW + Math.floor(m.x)], fly: m.fly || m.flying || 0, link: !!(m.link || m.tether || m.pair) })); })));
    if (sc === 'zipend') { const z = await T.M(() => { const S = window.CATH_ISLES.cur(), d = S.devs.find(d => d.kind === 'zip'); return d ? [d.a.tx, d.a.ty - 1, d.a.x, d.a.y + 1.5] : null; }); if (z) { await cam(z[0], z[1], 1.0, z[2], z[3]); await both('zipend'); } }
    if (sc === 'bridge') { const b = await T.M(() => { const S = window.CATH_ISLES.cur(), d = S.devs.find(d => d.kind === 'bridge'); return d ? [(d.a.x + d.b.x) / 2, (d.a.y + d.b.y) / 2 + 0.8, d.a.x * 0.3 + d.b.x * 0.7, d.a.y * 0.3 + d.b.y * 0.7] : null; });
      console.log('bridge', JSON.stringify(b)); if (b) { await cam(b[0], b[1], +process.env.BZOOM || 0.8, b[2], b[3]); await both('bridge'); } }
  }
  console.log(JSON.stringify(await T.M(() => STORM_ISLES_GL.STATS)));
  console.log('page errors:', JSON.stringify(T.errors.slice(0, 6))); await T.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
