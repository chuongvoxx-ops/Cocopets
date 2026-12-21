// (v613 MI) Michael in the fight on the GPU path (FGFX forced on SwiftShader): frame sequences of the entrance, each power at a form and the whole
// ultimate (with MICH_GL when present, else the cel stand-in: say which in the output), as PNG frames, a contact strip and an MP4 per sequence.
// usage: HTML=test.html OUT=/dir node tests/_michael-moves-shots.js "<name>:<kind>:<k>:<t0>:<t1>:<fps>;..."  kind enter | claw | roar | charge |
// storm | ult | idle | close (a lightning close-up: zoomed on a storm strike); t0..t1 seconds into it. LOW=1 lowFx, NOGL=1 the 2D fallback
// (v614) KEEPGL=1: GL forced the whole time (as on a real GPU: the anchors come from the drawn model in the updates too); MARK=1: crosses on the
// effect anchors (claws, horn tips, mouth, serpent mouth, heart, crown, wing turbines) for the alignment check; ZOOM=z the view's zoom; FACE=-1 flips the start side; FOCUS=<anchor> the camera on that body part (close-ups)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs'), { execSync } = require('child_process');
(async () => {
  const OUTD = process.env.OUT || '/home/claude/work/michael-moves/shots', SPECS = (process.argv[2] || 'claw:claw:3:0:3:10').split(';').map(s => { const [n, kind, k, t0, t1, fps] = s.split(':'); return { n, kind, k: +k, t0: +t0, t1: +t1, fps: +(fps || 10) }; });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /Michael|GFX|GLM|shader|WebGL|MICH/i.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  await page.addInitScript((kg) => { window.__NG_GL = kg ? 1 : 0; if (kg) { window.__MI_GLHQ = 1; window.__JM_GLHQ = 1; } let sd = 424242; window.__seed = v => { sd = v; }; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; }, !!process.env.KEEPGL);
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html')); await page.evaluate(([kg, zm, fc, foc]) => { window.__KG = kg; window.__ZM = zm; window.__FC = fc; window.__FOC = foc; }, [!!process.env.KEEPGL, +(process.env.ZOOM || 0), +(process.env.FACE || 1), process.env.FOCUS || null]); await page.waitForFunction(() => window.__pp, null, { timeout: 120000 });
  await page.evaluate(low => { window.__seed(424242); const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.st.dun.god = false; P.st.energy = 100; P.st.dun.best = 99; P.ANIMA_ORDER.forEach(a => P.st.animas.have[a] = 3); P.st.animas.eq = 'leo'; P.st.animas.res = null; if (low) P.st.lowFx = true; P.dun.startDungeon(3, 5); }, !!process.env.LOW);
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 900000 }); await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 900000 });
  const env = await page.evaluate(() => { const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, AN = D.AN; cancelAnimationFrame(P.arc.raf); P.arc.open = false; P.arc.paused = false; for (let k = 0; k < 60; k++) G.update(1 / 60);
    AN.kit.main.id = 'leo'; AN.kit.main.k = 3; AN.kit.res = null; AN.kit.resonance = null; D.SKIP.fog = true; D.g.intro = 0;
    const W = (x, y) => D.walkAt(Math.floor(x), Math.floor(y)) && !D.blocked(x, y, 0.5, 0); let best = null, bs = -1;
    for (let k = 0; k < 9000; k++) { const sx = me.x + (Math.random() - 0.5) * 70, sy = me.y + (Math.random() - 0.5) * 70; let n = 0; for (let dx = -6; dx <= 6; dx++) for (let dy = -5; dy <= 5; dy++) if (W(sx + dx, sy + dy)) n++; if (n > bs) { bs = n; best = { x: sx, y: sy }; } if (n >= 143) break; }
    if (best) { me.x = best.x - 2; me.y = best.y + 1.6; }
    const FC = window.__FC || 1, LS = [[3.2, -1.4], [4.2, -0.6], [3.6, 0.6], [4.8, 1.2], [5.6, -0.2], [2.6, 1.6], [-2.6, -1.0], [-3.2, 0.6]].map(q => [q[0] * FC, q[1]]), mons = D.mons.filter(m => !m.boss).slice(0, 8); D.mons.filter(m => !mons.includes(m)).forEach(m => Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300 }));
    const place = () => mons.forEach((m, i) => Object.assign(m, { dead: false, x: me.x + LS[i][0], y: me.y + LS[i][1], hx: me.x + LS[i][0], hy: me.y + LS[i][1], hp: 1e7, maxhp: 1e7, spd: 0, atkCd: 99, dmg: 0 }));
    place(); const B = window.__MS = { G, D, P, AN, me, mons, place };
    B.step = (sec, h) => { h = h || 1 / 60; const n = Math.max(1, Math.round(sec / h)); for (let k = 0; k < n; k++) { D.eshots.length = 0; for (const m of D.mons) m.atkCd = 99; me.hp = D.ST.hp; D.g.normalT = 99; D.g.cdS = D.g.cdS2 = D.g.cdS3 = D.g.cdU = 99; G.update(h); for (const m of mons) if (m.hx != null) { m.x = m.hx; m.y = m.hy; } for (let i = D.zones.length - 1; i >= 0; i--) if (D.zones[i].own === 'enemy') D.zones.splice(i, 1); } };
    B.fresh = () => { AN.stop(); Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null }); D.g.hitStop = 0; D.g.zoomP = 1; place(); AN.summon(); };
    return { model: typeof MICH_GL !== 'undefined' ? 'MICH_GL' : 'cel stand-in (MICH_GL not merged)', open: bs }; });
  console.log('env', JSON.stringify(env));
  fs.mkdirSync(OUTD, { recursive: true });
  const NOGL = !!process.env.NOGL;
  for (const S of SPECS) {
    const dir = `${OUTD}/${S.n}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    await page.evaluate(({ S, KG, MK, FC }) => { const { AN, step, fresh, me } = window.__MS; window.__NG_GL = KG ? 1 : 0; fresh(); const M = AN.mi;
      if (MK && !M.__mk) { M.__mk = 1; const d0 = M.drawBodyFx, NMS = ['clawFL', 'clawFR', 'clawBL', 'clawBR', 'hornTipL', 'hornTipR', 'mouth', 'serpentMouth', 'heart', 'crown', 'wing0L', 'wing0R'], o = { x: 0, y: 0, z: 0 };
        M.drawBodyFx = function (c, a) { d0.call(this, c, a); c.save(); c.lineWidth = 1.5; for (const n of NMS) { if (!M.anW(a, n, o)) continue; const p = M.FX.W2S(o.x, o.y, o.z); c.strokeStyle = n.startsWith('claw') ? '#00FFFF' : n.startsWith('horn') ? '#FF00FF' : n === 'mouth' || n === 'serpentMouth' ? '#00FF00' : '#FF4040'; c.beginPath(); c.moveTo(p[0] - 5, p[1]); c.lineTo(p[0] + 5, p[1]); c.moveTo(p[0], p[1] - 5); c.lineTo(p[0], p[1] + 5); c.stroke(); } c.restore(); }; }
      if (S.kind === 'enter') { step(0.62 + S.t0); return; }
      step(7.5); const a = AN.S.list[0]; a.k = S.k; a.x = me.x - 1.2; a.y = me.y - 1.4; if (a.mi) { a.mi.vx = a.mi.vy = 0; if (a.mi.act) M.interrupt(a); a.mi.gap = 99; }
      if (S.kind === 'ult') { a.mi.da = 6; a.mi.cor = true; a.life = 0.05; step(0.1 + S.t0); }
      else if (S.kind === 'idle') step(S.t0);
      else if (S.kind === 'close') { a.mi.da = 4; M.cast(a, 'storm'); step(1.8 + S.t0); }
      else { if (S.k >= 3) { a.mi.da = 6; a.mi.cor = true; } M.cast(a, S.kind); step(S.t0); } if (FC < 0 && a) { a.x = me.x + 1.2; } if (window.__FOC && !AN.__foc) { AN.__foc = 1; const c0 = AN.camFocus, o = { x: 0, y: 0, z: 0 }, F = { x: 0, y: 0, k: 1, zoom: 0 }; AN.camFocus = function () { const b = AN.S.list[0]; if (b && b.mi && M.anW(b, window.__FOC, o)) { F.x = o.x; F.y = o.y - o.z; return F; } return c0.call(this); }; } }, { S, KG: !!process.env.KEEPGL, MK: !!process.env.MARK, FC: +(process.env.FACE || 1) });
    const n = Math.max(1, Math.round((S.t1 - S.t0) * S.fps)), files = [];
    for (let i = 0; i < n; i++) {
      const info = await page.evaluate(({ S, i, nogl }) => { const { G, P, AN, step, D } = window.__MS; if (i) step(1 / S.fps, 1 / 60); window.__NG_GL = nogl ? 0 : 1; if (window.__ZM) { D.g.zoomP = window.__ZM; D.g.zoomT = 0.3; } const t0 = performance.now();
        if (S.kind === 'close') { D.g.zoomP = 1.8; D.g.zoomT = 0.3; }
        try { const cx = P.arc.ctx || document.getElementById('arcCanvas').getContext('2d'); G.draw(cx); } catch (e) { return { e: e.message }; } const ms = performance.now() - t0; if (!window.__KG) window.__NG_GL = 0;
        const a = AN.S.list[0], M = AN.mi, F = window.__pp && self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; return { ms: Math.round(ms), st: a ? a.st : 'gone', act: a && a.mi && a.mi.act ? a.mi.act.kind : null, ult: M.ul && M.ul.J ? +M.ul.J.t.toFixed(2) : null, bolts: M.FX.bolts, fg: F ? F.info() : null }; }, { S, i, nogl: NOGL });
      const f = `${dir}/f${String(i).padStart(3, '0')}.png`; await page.screenshot({ path: f, timeout: 300000 }); files.push(f); if (i === 0 || i === n - 1 || i % 10 === 0) console.log(S.n, i, JSON.stringify(info));
    }
    try { execSync(`ffmpeg -y -loglevel error -framerate ${S.fps} -i ${dir}/f%03d.png -vf "scale=390:-2,format=yuv420p" -c:v libx264 -crf 22 ${OUTD}/${S.n}.mp4`); } catch (e) { console.log('ffmpeg', e.message.slice(0, 200)); }
    try { const pick = []; const m = Math.min(8, files.length); for (let j = 0; j < m; j++) pick.push(files[Math.round(j * (files.length - 1) / Math.max(1, m - 1))]); execSync(`montage ${pick.join(' ')} -tile ${m}x1 -geometry 195x422+2+2 -background '#111' ${OUTD}/${S.n}-strip.png`); } catch (e) { console.log('montage', e.message.slice(0, 200)); }
    console.log('wrote', `${OUTD}/${S.n}.mp4`, `${OUTD}/${S.n}-strip.png`);
  }
  console.log('errors', JSON.stringify(errors.slice(0, 8))); await browser.close(); })();
