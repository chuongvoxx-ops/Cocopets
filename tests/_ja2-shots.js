// (v498 JA: draw errors / Jormungandr console warnings fail the run; 'lanceAt' kind) (v496 JA) (from _ja-shots.js, v495) + 'move' / 'turn' kinds: the pet runs (right, then a turn down and back left) and Jörmungandr follows it;
// prints, per shot, the head / chest / tail headings (the tail keeping the old heading through a turn) and the body's stretch.
// Jörmungandr in the fight on the GPU path (FGFX + JORM_GL forced on SwiftShader): shots of the entrance, each power at a form, the
// ultimate's phases. usage: HTML=test-ja.html node tests/_ja-shots.js "<spec>;<spec>..."  spec = name:kind:k:t (kind enter | lance | curr | del |
// bind | ult | idle; t seconds into it). OUT=/path/dir DPR=1 LOW=1 NOJM=1 (no model: the effects over the 2D fallback) NOWEBGL=1
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const OUTD = process.env.OUT || '/home/claude/work/jorm/p2/ja', DPR = +(process.env.DPR || 1), SPECS = (process.argv[2] || 'enter:enter:3:2.6;lance:lance:3:1.4').split(';').map(s => { const [n, kind, k, t, dx, dy] = s.split(':'); return { n, kind, k: +k, t: +t, dx: +(dx || 0), dy: +(dy || 0) }; });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: [...(process.env.NOWEBGL ? ['--disable-3d-apis', '--disable-webgl'] : []), '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: DPR, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /Jorm|GFX|GLM|shader|WebGL/i.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  await page.addInitScript(() => { window.__NG_GL = 0; window.__JM_GL = 0; let sd = 424242; window.__seed = v => { sd = v; }; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; });
  await page.goto('file://' + path.resolve(process.env.HTML || 'test-ja.html')); await page.waitForFunction(() => window.__pp, null, { timeout: 120000 });
  await page.evaluate(low => { window.__seed(424242); const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.st.energy = 100; P.st.dun.best = 99; P.ANIMA_ORDER.forEach(a => P.st.animas.have[a] = 3); P.st.animas.eq = 'aquarius'; P.st.animas.res = null; if (low) P.st.lowFx = true; P.dun.startDungeon(3, 5); }, !!process.env.LOW);
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 60000 }); await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 60000 });
  await page.evaluate(() => { const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, AN = D.AN; cancelAnimationFrame(P.arc.raf); P.arc.open = false; P.arc.paused = false; for (let k = 0; k < 60; k++) G.update(1 / 60);
    AN.kit.main.k = 3; D.SKIP.fog = true; D.g.intro = 0;
    const W = (x, y) => D.walkAt(Math.floor(x), Math.floor(y)) && !D.blocked(x, y, 0.5, 0); let best = null;
    for (let k = 0; k < 8000 && !best; k++) { const sx = me.x + (Math.random() - 0.5) * 60, sy = me.y + (Math.random() - 0.5) * 60; let ok = true; for (let dx = -5; dx <= 5 && ok; dx++) for (let dy = -4; dy <= 4 && ok; dy++) if (!W(sx + dx, sy + dy)) ok = false; if (ok) best = { x: sx, y: sy }; }
    if (best) { me.x = best.x - 1; me.y = best.y + 1.2; }
    const LS = [[1.6, -1.2], [2.6, -0.4], [2.0, 0.6], [3.0, 1.2], [-2.2, -1.0], [-2.8, 0.3]], mons = D.mons.filter(m => !m.boss).slice(0, 6); D.mons.filter(m => !mons.includes(m)).forEach(m => Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300 }));
    const place = () => mons.forEach((m, i) => Object.assign(m, { dead: false, x: me.x + LS[i][0], y: me.y + LS[i][1], hx: me.x + LS[i][0], hy: me.y + LS[i][1], hp: 1e7, maxhp: 1e7, spd: 0, atkCd: 99, dmg: 0 }));
    place(); const B = window.__JA = { G, D, P, AN, me, mons, place };
    B.step = (sec, h) => { h = h || 1 / 30; const n = Math.round(sec / h); for (let k = 0; k < n; k++) { D.eshots.length = 0; for (const m of D.mons) m.atkCd = 99; me.hp = D.ST.hp; D.g.normalT = 99; D.g.cdS = D.g.cdS2 = D.g.cdS3 = D.g.cdU = 99; G.update(h); for (const m of mons) if (m.hx != null) { m.x = m.hx; m.y = m.hy; } for (let i = D.zones.length - 1; i >= 0; i--) if (D.zones[i].own === 'enemy') D.zones.splice(i, 1); } };
    B.fresh = () => { AN.stop(); Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null }); D.g.hitStop = 0; D.g.zoomP = 1; place(); AN.summon(); }; });
  fs.mkdirSync(OUTD, { recursive: true });
  const JM = !process.env.NOJM;
  const GLm = await page.evaluate(jm => { const G = window.JORM_GL; if (!G || !jm) return 'none'; window.__JM_GL = 1; window.__NG_GL = 1; try { G.warm(); for (let i = 0; i < 600 && !G.ready(); i++) G.step && G.step(60); } catch (e) { return 'err ' + e.message; } return G.ready() ? 'ready' : 'not ready'; }, JM);
  console.log('model', GLm);
  // STRIP=n: one continuous run (no powers, the monsters away): the pet runs a figure of eight (3.6 x 1.7 tiles, ~3-4 tiles/s, turning both ways); n frames 0.3 s apart, each
  // cropped round the serpent and pasted side by side by the caller (python); prints the headings per frame
  if (process.env.STRIP) { const N = +process.env.STRIP;
    await page.evaluate(() => { const { AN, step, fresh, me, mons } = window.__JA; window.__NG_GL = 0; window.__JM_GL = 0; fresh(); const away = () => mons.forEach(m => Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300, hx: me.x + 300, hy: me.y + 300 })); away(); step(7.5); const a = AN.S.list[0]; a.life = 25; if (a.jr.act) AN.jr.interrupt(a, true); a.jr.gap = 1e9; window.__JA.tt = 0; step(1.5); a.jr.gap = 1e9; });
    for (let i = 0; i < N; i++) {
      const info = await page.evaluate(() => { const B = window.__JA, { AN, step, me } = B, a = AN.S.list[0], ab = a.jr, h = 1 / 30;
        if (B.c0 == null) { B.c0 = me.x; B.c1 = me.y; } for (let q = 0; q < 9; q++) { B.tt += h; const t = B.tt, w = 0.85; me.x = B.c0 + 3.6 * Math.sin(w * t); me.y = B.c1 + 1.7 * Math.sin(2 * w * t); ab.gap = 1e9; step(h); }
        const hd = (i, j) => +(Math.atan2(ab.Q[i * 3 + 1] - ab.Q[j * 3 + 1], ab.Q[i * 3] - ab.Q[j * 3]) * 180 / Math.PI).toFixed(0);
        return { t: +B.tt.toFixed(2), act: ab.act ? ab.act.kind : null, yawHead: +(ab.hyaw * 180 / Math.PI).toFixed(0), yawNeck: hd(0, 4), yawMid: hd(14, 18), yawTail: hd(29, 33), hsp: +ab.hsp.toFixed(2), psp: +(ab.psp || 0).toFixed(2), plan: ab.pl && ab.pl.k, E: +ab.E.toFixed(3), hz: +ab.hz.toFixed(2), ax: +(a.x - me.x).toFixed(1), ay: +(a.y - me.y).toFixed(1) }; });
      const de = await page.evaluate(() => { const { G, P } = window.__JA; window.__NG_GL = 1; window.__JM_GL = 1; try { const cx = P.arc.ctx || document.getElementById('arcCanvas').getContext('2d'); G.draw(cx); } catch (e) { return e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '); } return null; }); if (de) errors.push('draw: ' + de);   // (v498 JA: draw errors reported, never swallowed)
      const f = `${OUTD}/strip-${String(i).padStart(2, '0')}.png`; await page.screenshot({ path: f, timeout: 300000 }); console.log('frame', f, JSON.stringify(info));
    }
    { const E = errors.filter(e => !/GPU stall|GL Driver/.test(e)); console.log('errors', E.length, JSON.stringify(E.slice(0, 6))); console.log(E.length ? 'FAIL' : 'PASS'); await browser.close(); process.exit(E.length ? 1 : 0); } }
  for (const S of SPECS) {
    const info = await page.evaluate(S => { const { AN, step, fresh, me } = window.__JA; window.__NG_GL = 0; window.__JM_GL = 0; fresh(); const M = AN.jr;
      if (S.kind === 'enter') step(0.62 + S.t); else { step(7.5); const a = AN.S.list[0]; a.k = S.k; a.x = me.x - 1.0; a.y = me.y - 1.6; if (a.jr) { a.jr.vx = a.jr.vy = 0; if (a.jr.act) M.interrupt(a, true); }
        if (S.kind === 'move' || S.kind === 'turn') { const h = 1 / 30; let tt = 0; const mv = (vx, vy, d) => { for (let q = 0; q < d / h; q++) { me.x += vx * h; me.y += vy * h; step(h); tt += h; } };
          if (S.kind === 'move') mv(4.2, 0, S.t); else { mv(4.2, 0, 2.2); mv(0.6, 3.6, 0.9); mv(-4.2, 0.6, Math.max(0, S.t - 3.1)); } }
        else if (S.kind === 'ult') { a.jr.pr = 8; a.jr.sov = true; a.life = 0.05; step(0.1 + S.t); } else if (S.kind === 'idle') step(S.t); else { if (S.k >= 3 && S.kind !== 'curr') { a.jr.pr = 8; a.jr.sov = true; } a.jr.gap = 99; let kd = S.kind; if (kd === 'lanceAt') { kd = 'lance'; const { mons } = window.__JA; mons.forEach((m, i) => Object.assign(m, i ? { x: me.x + 300, y: me.y + 300, hx: me.x + 300, hy: me.y + 300 } : { x: me.x + S.dx, y: me.y + S.dy, hx: me.x + S.dx, hy: me.y + S.dy })); } M.cast(a, kd); step(S.t); } }   // (v498 JA: lanceAt:k:t:dx:dy = one target at (dx, dy) from the pet, the beam's angle)
      const a = AN.S.list[0], ab = a && a.jr, hd = (i, j) => ab && ab.Q ? +(Math.atan2(ab.Q[i * 3 + 1] - ab.Q[j * 3 + 1], ab.Q[i * 3] - ab.Q[j * 3]) * 180 / Math.PI).toFixed(0) : null; return a ? { yawHead: ab ? +(ab.hyaw * 180 / Math.PI).toFixed(0) : null, yawNeck: hd(0, 4), yawMid: hd(14, 18), yawTail: hd(29, 33), hsp: ab ? +ab.hsp.toFixed(2) : null, E: ab ? +ab.E.toFixed(3) : null, hz: ab ? +ab.hz.toFixed(2) : null, st: a.st, act: a.jr && a.jr.act ? a.jr.act.kind : null, en: a.jr ? +a.jr.en.toFixed(2) : null, ult: M.ul && M.ul.ul ? +M.ul.ul.t.toFixed(2) : null, pr: a.jr ? a.jr.pr : 0, x: +(a.x - me.x).toFixed(1), y: +(a.y - me.y).toFixed(1) } : 'gone'; }, S);
    const r = await page.evaluate(jm => { const { G, P } = window.__JA; window.__NG_GL = 1; window.__JM_GL = jm ? 1 : 0; const t0 = performance.now(); try { const cx = P.arc.ctx || document.getElementById('arcCanvas').getContext('2d'); G.draw(cx); } catch (e) { return { e: e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ') }; } const ms = performance.now() - t0; window.__NG_GL = 0; window.__JM_GL = 0; return { ms: Math.round(ms) }; }, JM);
    const f = `${OUTD}/ja-${S.n}${process.env.LOW ? '-low' : ''}${DPR > 1 ? '-dpr' + DPR : ''}${JM ? '' : '-nojm'}.png`; await page.screenshot({ path: f, timeout: 300000 }); if (r && r.e) errors.push('draw ' + S.n + ': ' + r.e); console.log('shot', f, JSON.stringify(info), JSON.stringify(r));
  }
  { const E = errors.filter(e => !/GPU stall|GL Driver/.test(e)); console.log('errors', E.length, JSON.stringify(E.slice(0, 6))); console.log(E.length ? 'FAIL' : 'PASS'); await browser.close(); process.exit(E.length ? 1 : 0); } })();
