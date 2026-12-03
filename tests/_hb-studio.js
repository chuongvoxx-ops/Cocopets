// (v476 HB) The Hollow Moon's bosses in the studio: each pose painted large by the fight's own draw, once as the 2D drawing (window.__AUR_GL = 0)
// and once as the GPU model (window.__AUR_GL = 1 on a software rasteriser). For the Moon Titan (tsukimochi) a few more of its fight's
// states, and a panel of the Titan Earth skill's own golem (TITAN_GPU.drawGolem, its own instance) at the boss's scale and at its own.
// -> shots/v476-HB/studio-<boss>-<n>-<d2|gl>.png and a sheet per boss.   usage: HTML=... node tests/_hb-studio.js [tsukimochi selenarch ylthmora]
// env: DPR (1), MODE ('both' | '2d' | 'gl'), T (tile px, 30), OUT (folder), LOD (0 | 1), LOW=1 (Fewer effects), POSES=0,2, SKILL=0 (no skill panel)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT ? path.resolve(process.env.OUT) : path.resolve(__dirname, '../shots/v476-HB'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const p = await b.newPage({ viewport: { width: 600, height: 520 } }); p.setDefaultTimeout(1800000); const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); p.on('console', m => { if (/MoonTitan|Selenarch|Ylth|GLM|MOON3|Titan GL/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  await p.goto('file://' + path.resolve(process.env.HTML)); await p.waitForFunction(() => window.__pp, null, { timeout: 300000 });
  await p.evaluate(() => { const P = window.__pp; P.quickStart('Bot'); });
  if (process.env.LOW === '1') await p.evaluate(() => { window.__pp.st.lowFx = true; });
  if (process.env.LOD) await p.evaluate(l => { window.__MB_LOD = +l; }, process.env.LOD);
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['tsukimochi'], mode = process.env.MODE || 'both', dpr = +(process.env.DPR || 1), T = +(process.env.T || 30), tag = (process.env.LOW === '1' ? '-low' : '') + (process.env.LOD ? '-lod' + process.env.LOD : '');
  // the box (tiles wide, high), where the fight's point sits in it (share of the height), the backdrop, the tile's scale, the arena's centre from the fight's point
  const CF = { tsukimochi: [16, 15, 0.7, '#05070F', '#9EA2B0', 1, [-0.6, 2.6]], selenarch: [20, 18, 0.72, '#06081A', '#A9B0C8', 0.8, [0, 5.3]], ylthmora: [26, 24, 0.8, '#04060C', '#B8C0C8', 0.6, [0, 18.2]] };
  // the Moon Titan's extra states (its fight's own fields)
  const EXTRA = { ylthmora: [{ name: 'the heart: the thump', mem: { hbS: 0.07 } }, { name: 'the heart: mid-beat', mem: { hbS: 0.6 } }, { name: 'the heart: between beats', mem: { hbS: 1.6 } }],   // (v476d HB: the heartbeat held: M.hbS)
    selenarch: [{ name: 'jammed and stunned, the lens bared', mem: { sag: 1, shut: 0, panW: [1, 1] }, m: { stunT: 3 } }, { name: 'tilted west, menacing, the pupil snapped', mem: { tilt: -0.3, menace: 1, iris: 1, look: [-0.6, 0.8] } }], tsukimochi: [
    { name: 'leap: the crouch', mem: { crouch: 1, evil: 1 } },
    { name: 'in the air', mem: { alt: 3.2, altV: 6, evil: 1 } },
    { name: 'pestle raised (slam shown)', mem: { pr: 1, evil: 1, lean: -0.18 } },
    { name: 'pestle down (slam)', mem: { ps: 1, pT: [3.2, 4.6, 0.6], lean: 0.55, evil: 1 }, m: { } },
    { name: 'reeling (mortar cracked)', mem: { stagK: 1, stunKind: 'cracked', crack: 1, dizzy: 1 }, m: { stunT: 3 } },
    { name: 'exposed', mem: { stagK: 1, stunKind: 'exposed', dizzy: 1 }, m: { stunT: 5 } },
    { name: 'stuck, the crescent bared', mem: { stagK: 1, earStuck: 1, dizzy: 1, stunKind: 'stuck' }, m: { stunT: 3 }, weak: 1 },
    { name: 'pounding the mortar', mem: { ps: 1, pAtM: true, pT: 'mortar', elix: 0.8, swell: 0.6, evil: 1, lean: 0.3 } } ] };
  const POSES = process.env.POSES ? process.env.POSES.split(',').map(Number) : null;
  for (const id of ids) { const list = await p.evaluate(id => (window.__pp.FIEND_DEFS[id].artPoses || []).map(q => q.name), id), all = list.map((nm, i) => ({ i, art: true })).concat((EXTRA[id] || []).map((q, j) => ({ i: list.length + j, extra: j }))), urls = [];
    for (const ps of all) { if (POSES && !POSES.includes(ps.i)) continue; const t0 = Date.now();
      const r = await p.evaluate(([id, ps, mode, dpr, T, CF, EX]) => { const P = window.__pp, D = P.FIEND_DEFS[id], K = P.DunFiend.KIT, q = ps.art ? D.artPoses[ps.i] : EX[ps.extra], T2 = Math.round(T * CF[5]), W = T2 * CF[0], H = T2 * CF[1];
        const SLD = { spin: [0.3, 1.2, 2.1], panFx: [null, null], panW: [0, 1], look: [0.1, 0.6], shut: 0.55, iris: 0, menace: 0, weights: [], rocks: [], spill: [], rubble: [], flip: 0, ringOut: 0, tilt: 0, wake: 1, alt: 1, recoil: 0, roar: 0, sag: 0 };
        const one = gl => { window.__AUR_GL = gl ? 1 : 0; window.__AUR_GLHQ = 1; window.__NG_GL = gl ? 1 : undefined; const cv = document.createElement('canvas'); cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr);
          const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, CF[3]); g.addColorStop(1, CF[4]); c.fillStyle = g; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,.06)'; for (let y = 0; y < H; y += T2) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
          const mem = JSON.parse(JSON.stringify(q.mem || {})); mem.bt = mem.bt == null ? 1.3 : mem.bt; const m = Object.assign({ x: 0, y: 0, r: 3, t: 1.3, dmg: 10, act: 'sit', hitSq: 0, flash: 0 }, q.m || {});
          const C = { x: CF[6][0], y: CF[6][1], R: 14.5 }; if (mem.pT === 'mortar') mem.pT = [C.x - 1.25, C.y + 0.25, 1.25]; if (id === 'tsukimochi') { mem.hd = mem.hd == null ? Math.PI / 2 : mem.hd; mem.craters = []; mem.cracks = []; mem.mochi = []; mem.waves = []; }
          if (id === 'selenarch') Object.keys(SLD).forEach(k => { if (mem[k] == null) mem[k] = JSON.parse(JSON.stringify(SLD[k])); });
          const weak = {}; if (q.weak) weak.crescent = { dead: false };
          const FX = { K, mem, m, S: { phase: 1, lv: 1, fast: 1, m, props: [], tele: [], hz: [], objs: [], weak, started: false, enterT: 9 }, H: { part() {}, sparks() {}, shake() {}, sfx: {} }, me: { x: 1.5, y: 6, r: 0.5 }, C, sx: v => v * T2, sy: v => v * T2, Tz: () => T2 };
          let err = null; try { D.draw(c, FX, m, W / 2, H * CF[2], T2, 1.3); } catch (e) { err = e.message + ' ' + (e.stack || '').split('\n')[1]; } let cres = null; try { if (gl && D.MODEL && D.MODEL.cresCheck) cres = D.MODEL.cresCheck(FX, m); } catch (e) { cres = String(e); }
          c.fillStyle = '#FFE37A'; c.font = '700 15px sans-serif'; c.fillText((gl ? 'GPU: ' : '2D: ') + q.name, 10, 22); return { url: cv.toDataURL('image/png'), err, cres }; };
        const out = {}; if (mode !== 'gl') out.d2 = one(false); if (mode !== '2d') out.gl = one(true); window.__AUR_GL = undefined; return out; }, [id, ps, mode, dpr, T, CF[id], EXTRA[id] || []]);
      for (const k of ['d2', 'gl']) { if (!r[k]) continue; if (r[k].err) console.log(id, ps.i, k, 'ERROR', r[k].err); if (r[k].cres) console.log(id, ps.i, 'crescent', JSON.stringify(r[k].cres)); const f = path.join(OUT, `studio-${id}-${String(ps.i).padStart(2, '0')}-${k}${tag}.png`); fs.writeFileSync(f, Buffer.from(r[k].url.split(',')[1], 'base64')); urls.push(f + '=' + id + ' ' + ps.i + ' ' + (k === 'd2' ? '2D' : 'GPU') + tag); }
      console.log(id, 'pose', ps.i, ((Date.now() - t0) / 1000).toFixed(1) + ' s'); }
    // the Titan Earth skill's own golem (its own instance, its own camera) at the boss's scale, and at the skill's own size in play
    if (id === 'tsukimochi' && process.env.SKILL !== '0' && mode !== '2d') {
      const r = await p.evaluate(([T, CF]) => { const P = window.__pp, TG = window.TITAN_GPU, MT = P.FIEND_DEFS.tsukimochi.MODEL; window.__AUR_GL = 1; window.__AUR_GLHQ = 1; window.__NG_GL = 1; window.__TTN_GL = 1; window.__TTN_GLHQ = 1;
        const W = T * CF[0], H = T * CF[1], cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, CF[3]); g.addColorStop(1, CF[4]); c.fillStyle = g; c.fillRect(0, 0, W, H);
        if (!TG) return { err: 'no TITAN_GPU' }; while (!TG.step(3, 50)) { /* build the skill's tier */ } const L = TG.impl.lib, Pz = L.idlePose(1.3 * 1.05), sc = MT ? MT.SC : 0.235;
        let err = null; try { TG.drawGolem(c, { X: W * 0.34, Y: H * 0.72, K: T * sc, yaw: Math.PI / 2, P: Pz, tier: 3, glow: { chest: 0.1, sh: 0.1, arm: 0.1, fist: 0.1, leg: 0.05 }, eye: 1 }); TG.drawGolem(c, { X: W * 0.8, Y: H * 0.72, K: T * 0.103 * 1.12, yaw: Math.PI / 2, P: Pz, tier: 3, glow: {}, eye: 1 }); } catch (e) { err = e.message; }
        c.fillStyle = '#FFE37A'; c.font = '700 15px sans-serif'; c.fillText('Titan skill (its own instance): at the boss scale | in play', 10, 22); window.__AUR_GL = undefined; return { url: cv.toDataURL('image/png'), err }; }, [T, CF[id]]);
      if (r.err) console.log('skill panel ERROR', r.err); if (r.url) { const f = path.join(OUT, `studio-${id}-skill.png`); fs.writeFileSync(f, Buffer.from(r.url.split(',')[1], 'base64')); urls.push(f + '=Titan skill: boss scale | in play'); } }
    if (urls.length > 1) require('child_process').execFileSync('python3', [path.join(__dirname, '_db-sheet.py'), path.join(OUT, `studio-${id}-sheet-${mode}${tag}.png`), ...urls], { stdio: 'inherit' });
    const st = await p.evaluate(id => { try { const MD = window.__pp.FIEND_DEFS[id].MODEL; return MD ? { info: MD.info ? MD.info() : null, kit: MD.kit ? MD.kit.stats().models.filter(q => q.built) : null } : null; } catch (e) { return String(e); } }, id); console.log(id, 'gl', JSON.stringify(st)); }
  console.log('errors', errs.length, errs.slice(0, 6)); await b.close();
})();
