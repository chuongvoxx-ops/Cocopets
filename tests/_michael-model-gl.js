// (v612 MM) Michael's GPU model in a browser (SwiftShader, forced on with window.__MI_GL = 1): warm() builds and uploads both mesh sets and
// compiles the shader; every pose field changes the picture (a pixel diff with the field on and off); forms 0 / 1 / 2 draw; the parts the
// model reports (8 wings, 2 horns, the serpent's head and jaw, 4 legs, 36 major mane blades) at every form; release() frees every buffer and a
// re-warm / redraw works, three times, without the buffer count growing (no leaks); no page errors; and the cost beside Jörmungandr's model
// under the same conditions (same canvas, fight size 146 px, tile 56 px, the fight's level of detail, no bloom): triangles, draw calls, the
// pose's CPU ms, the whole frame's ms (CPU + the software GPU), the mesh memory.
// usage: HTML=<test.html or the mini page> node tests/_michael-model-gl.js [out.json]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n')[1])); page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /Michael/.test(m.text()))) errors.push('console: ' + m.text().slice(0, 800)); });
  await page.goto('file://' + path.resolve(process.env.HTML || '/home/claude/work/michael-model/mini.html'));
  await page.waitForFunction(() => window.__pp || window.__mini, null, { timeout: 120000 });
  const r = await page.evaluate(async () => {
    window.__MI_GL = 1; window.__NG_GL = 1; window.__JM_GL = 1; window.__MI_NOBLOOM = 1;
    const G = window.MICH_GL || (window.__pp && window.__pp.MICH_GL), J = window.JORM_GL, out = { fails: [] }, fail = m => out.fails.push(m);
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    out.usable = G.usable(); let t0 = performance.now(); out.warm = G.warm(); while (!G.up && performance.now() - t0 < 600000) await sleep(50); out.warmMs = Math.round(performance.now() - t0); out.up = G.up; if (!G.up) fail('warm never finished');
    out.gpuAfterWarm = G.gpuCount();
    const W = 360, H = 300, cv = document.createElement('canvas'); cv.width = W; cv.height = H; document.body.appendChild(cv); const c = cv.getContext('2d', { willReadFrequently: true });
    const shot = (S, opts) => { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#202020'; c.fillRect(0, 0, W, H); const ok = G.draw(c, W * 0.55, H * 0.9, 150, S, Object.assign({ tile: 58, lod: false, full: true, bloom: 0, glow: false, shadow: false }, opts || {})); return { ok: !!ok, px: c.getImageData(0, 0, W, H).data.slice() }; };
    const run = (S, n) => { for (let i = 0; i < n; i++) { S.t = 1 + i / 30; G.solve(0, 0, 150, S, { tile: 58 }); } };
    const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) n++; return n; };
    // every pose field changes the picture
    const base = () => Object.assign(G.idle(0, 1), { yaw: 0.3 });
    const F = { face: { face: -1 }, yaw: { yaw: 0.9 }, turnRate: { turnRate: 2.5 }, speed: { speed: 2.4 }, gait: [{ speed: 2, gait: 1 }, { speed: 2, gait: 3 }], z: { z: 1.5 }, vz: [{ z: 1.5 }, { z: 1.5, vz: 3 }], land: { land: 1 }, crouch: { crouch: 1 }, lean: { lean: 0.6 }, pitch: { pitch: 0.4 }, bodyRoll: { bodyRoll: 0.4 },
      headAim: { headAim: { x: 200, y: -120 } }, jaw: { jaw: 1 }, roar: { roar: 1 }, 'paw.slashL': { paw: { slashL: 0.6 } }, 'paw.slashR': { paw: { slashR: 0.6 } }, 'paw.plant': { paw: { plant: 1 } }, mane: { mane: 'roar' }, maneK: [{ mane: 'roar', maneK: 0 }, { mane: 'roar', maneK: 1 }], horn: { horn: 1 }, hornUnfold: { hornUnfold: 1 },
      wings: { wings: [0, 0, 0, 0] }, wingBeat: { wingBeat: 1 }, wingSweep: { wingSweep: -1 }, turbine: { turbine: 1 }, crownLift: { crownLift: 2 }, crownExpand: { crownExpand: 1 }, crownSplit: { crownSplit: 1 }, crownSpin: { crownSpin: 5 }, crownNodes: { crownNodes: 6 }, heart: { heart: 1 }, heartOpen: { heartOpen: 1 },
      serpentAim: { serpentAim: { x: -300, y: 50 } }, serpentRise: { serpentRise: 1 }, serpentStrike: [{ serpentAim: { x: -300, y: 50 } }, { serpentAim: { x: -300, y: 50 }, serpentStrike: 1 }], serpentJaw: { serpentJaw: 1 }, serpentCoil: { serpentCoil: 1 }, charge: { charge: 1 }, assemble: { assemble: 0.5 }, dissolve: { dissolve: 0.5 },
      alpha: { alpha: 0.5 }, lowFx: { lowFx: true }, rm: { rm: true }, flash: { flash: 1 }, form: { form: 2 } };
    out.fieldDiff = {};
    for (const k in F) { const v = F[k], A = Object.assign(base(), Array.isArray(v) ? v[0] : {}), B = Object.assign(base(), Array.isArray(v) ? v[1] : v), nf = k === 'land' ? 5 : 40; run(A, nf); run(B, nf);
      const pa = shot(A), pb = shot(B), d = diff(pa.px, pb.px); out.fieldDiff[k] = d; if (!pa.ok || !pb.ok) fail('draw failed ' + k); if (d < 30) fail('field does not change the picture: ' + k + ' (' + d + ' px)'); }
    // the forms draw, the parts
    out.forms = []; for (const f of [0, 1, 2]) { const S = Object.assign(G.idle(f, 1), { yaw: 0.4 }); run(S, 30); const p = shot(S), P = G.parts(S); let lit = 0; for (let i = 0; i < p.px.length; i += 4) if (p.px[i] + p.px[i + 1] + p.px[i + 2] > 120) lit++; out.forms.push({ form: f, ok: p.ok, lit, tris: G.STATS.tris, calls: G.STATS.calls, parts: P });
      if (!p.ok || lit < 2000) fail('form ' + f + ' did not draw'); if (P.wing !== 8 || P.horn !== 2 || P.leg !== 4 || P.maneMajor !== 36 || P.serpentHead !== 1 || P.serpentJaw !== 1) fail('parts form ' + f + ' ' + JSON.stringify(P)); }
    // release / re-warm: no leaks
    out.cycles = []; for (let i = 0; i < 3; i++) { const n0 = G.gpuCount(), freed = G.release(), n1 = G.gpuCount(); G.warm(); let t1 = performance.now(); while (!G.up && performance.now() - t1 < 120000) await sleep(30); const S = G.idle(i % 3, 1); run(S, 10); const p = shot(S, { lod: true, full: false }); const n2 = G.gpuCount(); out.cycles.push({ before: n0, freed, after: n1, rewarmed: G.up, redraw: p.ok, gpu: n2 }); if (n1 !== 0) fail('release left buffers: ' + n1); if (!p.ok) fail('redraw after release failed'); }
    if (out.cycles[2].gpu > out.cycles[0].gpu + 2) fail('GPU buffers grow over release cycles ' + JSON.stringify(out.cycles));
    // (optional) the spectral celestial lions: 8 in one pass at fight size
    { const L = []; for (let i = 0; i < 8; i++) { const S8 = Object.assign(G.idle(2, 1 + i * 0.1), { yaw: 0.3, speed: 4, gait: 3 }); for (let f = 0; f < 20; f++) { S8.t += 1 / 30; G.solve(0, 0, 146, S8, { tile: 56, spec: true }); } L.push({ X: 60 + (i % 4) * 80, Y: 120 + (i >> 2) * 140, size: 146, S: S8 }); }
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); G.drawSpectrals(c, L); const n = 10; let tot = 0; for (let i = 0; i < n; i++) { for (const E of L) E.S.t += 1 / 30; const a = performance.now(); G.drawSpectrals(c, L); tot += performance.now() - a; }
      const px = c.getImageData(0, 0, W, H).data; let lit = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 60) lit++;
      out.spectral8 = { ok: lit > 1500, lit, tris: G.STATS.tris, calls: G.STATS.calls, passes: G.STATS.passes, frameMs: +(tot / n).toFixed(1), cpuPoseMs: +G.STATS.msPose.toFixed(2) }; if (!(lit > 1500)) fail('spectral beasts did not draw'); }
    // the cost beside Jörmungandr (same canvas, same size, tile, level of detail, no bloom)
    if (J) { J.ensure(true); const cw = 700, ch = 520, cv2 = document.createElement('canvas'); cv2.width = cw; cv2.height = ch; document.body.appendChild(cv2); const c2 = cv2.getContext('2d'); const floor = () => { c2.fillStyle = '#3f3b35'; c2.fillRect(0, 0, cw, ch); };
      const meas = (draw, solve, n) => { let tot = 0, pose = 0; for (let i = 0; i < n; i++) { floor(); const a = performance.now(); solve(i); const b = performance.now(); draw(i); const e = performance.now(); pose += b - a; tot += e - a; } return { pose: +(pose / n).toFixed(2), frame: +(tot / n).toFixed(1) }; };
      const SJ = J.idle(7, 1.3), SM = Object.assign(G.idle(2, 1.3), { yaw: 0.45 }); for (let i = 0; i < 30; i++) { SJ.t = SM.t = 1 + i / 30; J.solve(0, 0, 146, SJ, { tile: 56 }); G.solve(0, 0, 146, SM, { tile: 56 }); }
      J.draw(c2, cw / 2, ch * 0.75, 146, SJ, { tile: 56, lod: true, bloom: 0 }); G.draw(c2, cw / 2, ch * 0.75, 146, SM, { tile: 56, lod: true, bloom: 0, glow: false, shadow: false });
      const mj = meas(i => { SJ.t = 3 + i / 30; J.draw(c2, cw / 2, ch * 0.75, 146, SJ, { tile: 56, lod: true, bloom: 0 }); }, i => { const S2 = Object.assign({}, SJ); delete S2._jm; S2.t = 3 + i / 30; J.solve(0, 0, 146, S2, { tile: 56 }); }, 20), sj = Object.assign({}, J.STATS);
      const mm = meas(i => { SM.t = 3 + i / 30; G.draw(c2, cw / 2, ch * 0.75, 146, SM, { tile: 56, lod: true, bloom: 0, glow: false, shadow: false }); }, i => { const S2 = Object.assign({}, SM); delete S2._mi; S2.t = 3 + i / 30; G.solve(0, 0, 146, S2, { tile: 56 }); }, 20), sm = Object.assign({}, G.STATS);
      const bytes = M => { let b = 0; const f = m => { if (m && m.pos) b += m.pos.byteLength + m.nrm.byteLength + m.att.byteLength + m.idx.byteLength; }; for (const k in M) { const v = M[k]; if (Array.isArray(v)) v.forEach(f); else f(v); } return b; };
      out.perf = { jorm: { tris: sj.tris, calls: sj.calls, passes: sj.passes, pxW: sj.W, pxH: sj.H, solveMs: mj.pose, frameMs: mj.frame, meshMB: +((bytes(J.meshes(true)) + bytes(J.meshes(false))) / 1048576).toFixed(1) },
        mich: { tris: sm.tris, calls: sm.calls, passes: sm.passes, pxW: sm.W, pxH: sm.H, solveMs: mm.pose, poseBatchMs: +sm.msPose.toFixed(2), batchedVerts: sm.verts, frameMs: mm.frame, meshMB: +((bytes(G.meshes(true)) + bytes(G.meshes(false))) / 1048576).toFixed(1) } }; }
    return out;
  });
  r.errors = errors.filter(e => !/GPU stall|Performance/.test(e)); if (r.errors.length) r.fails.push('page errors ' + JSON.stringify(r.errors.slice(0, 3)));
  console.log(JSON.stringify(r, null, 1)); if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(r, null, 1));
  console.log(r.fails.length ? 'FAILED ' + r.fails.length + ': ' + r.fails.join(' | ') : 'all ok');
  await browser.close(); process.exit(r.fails.length ? 1 : 0);
})();
