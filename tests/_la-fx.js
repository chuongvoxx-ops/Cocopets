// (v554 LA) Leviathan: behaviour and ice effects, drawn every frame. Summon, idle, each of the four powers forced in turn, Exodus; every
// frame drawn (G.draw) with errors caught; FGFX stats and frame times (SwiftShader); GPU buffers counted before and after; optional
// screenshots of each phase.
// usage: HTML=test.html [GL=1] [SHOTS=/abs/dir] [LOW=1] [RMO=1] [NOWEBGL=1] node tests/_la-fx.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const GL = !!process.env.GL, DE = Math.max(1, +(process.env.DRAWEVERY || 1)), SHOTS = process.env.SHOTS || '', LOW = !!process.env.LOW, RMO = !!process.env.RMO;
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: [...(process.env.NOWEBGL ? ['--disable-3d-apis', '--disable-webgl'] : []), '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /Levi|GFX|GLM|shader|LEVI/i.test(m.text())) errors.push('console: ' + m.text().slice(0, 400)); });
  await page.addInitScript(o => { window.__NG_GL = o.gl ? 1 : 0; window.__LV_GLHQ = 1; window.__seed = () => {}; }, { gl: GL });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 120000 }); await page.waitForTimeout(300);
  await page.evaluate(o => { window.__seed(424242); const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.st.dun.god = false; P.st.energy = 100; P.st.dun.best = 99; P.ANIMA_ORDER.forEach(a => P.st.animas.have[a] = 3); P.st.animas.eq = 'pisces'; P.st.animas.res = null; P.st.lowFx = o.low; }, { low: LOW });
  await page.evaluate(() => { window.__seed(5151); window.__pp.dun.startDungeon(3, 5); });
  for (let i = 0; i < 120; i++) { const sN = await page.evaluate(() => window.__pp.arc.state); if (sN === 'ready') break; if (i % 10 === 9) console.log('state', sN, errors.slice(0, 3)); await page.waitForTimeout(2000); }
  await page.evaluate(() => { window.__seed(6161); window.__pp.beginPlay(); });
  await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 240000 });
  const setup = await page.evaluate(o => {
    const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, AN = D.AN; cancelAnimationFrame(P.arc.raf); window.__seed(7171); P.arc.open = false; P.arc.paused = false;
    if (o.rmo) try { window.reduceMotion = true; } catch (e) {}
    for (let k = 0; k < 60; k++) G.update(1 / 60);
    if (!AN.kit) return 'no kit'; AN.kit.main.id = 'pisces'; AN.kit.main.k = 3; AN.kit.res = null; AN.kit.resonance = null; if (!AN.lv) return 'no module';
    D.SKIP.fog = true; D.g.intro = 0;
    const W = (x, y) => D.walkAt(Math.floor(x), Math.floor(y)) && !D.blocked(x, y, 0.5, 0); let best = null;
    for (let k = 0; k < 6000 && !best; k++) { const sx = me.x + (Math.random() - 0.5) * 50, sy = me.y + (Math.random() - 0.5) * 50; let ok = true; for (let dx = -5; dx <= 6 && ok; dx++) for (let dy = -4; dy <= 4 && ok; dy++) if (!W(sx + dx, sy + dy)) ok = false; if (ok) best = { x: sx, y: sy }; }
    if (best) { me.x = best.x - 2; me.y = best.y + 1.5; }
    const LAY = [[2.6, 2.6], [3.3, 3.2], [2.8, 3.8], [3.7, 2.3], [2.2, 3.3], [-1.6, 3.6], [4.2, 4.4], [0.4, 4.6]];
    const mons = D.mons.filter(m => !m.boss).slice(0, 8); D.mons.filter(m => !mons.includes(m)).forEach(m => Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300 }));
    const place = (L) => mons.forEach((m, i) => { const q = (L || LAY)[i]; Object.assign(m, q ? { dead: false, x: me.x + q[0], y: me.y + q[1], hx: me.x + q[0], hy: me.y + q[1] } : { dead: true, x: me.x + 300, y: me.y + 300, hx: null }, { hp: 1e7, maxhp: 1e7, still: false, spd: 0, atkCd: 99, dmg: 0, aggro: true, boss: false, kbx: 0, kby: 0 }); });
    place(); me.hp = D.ST.hp; Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [] });
    const B = window.__LA = { G, D, P, AN, me, mons, place, hold: true };
    B.step = (sec, h) => { h = h || 1 / 60; const n = Math.max(1, Math.round(sec / h)); for (let k = 0; k < n; k++) { D.eshots.length = 0; for (let i = D.zones.length - 1; i >= 0; i--) if (D.zones[i].own === 'enemy') D.zones.splice(i, 1); for (const m of D.mons) m.atkCd = 99; me.hp = D.ST.hp; D.g.normalT = 99; D.g.cdS = D.g.cdS2 = D.g.cdS3 = D.g.cdU = 99; G.update(h); if (B.hold) for (const m of mons) if (m.hx != null) { m.x = m.hx; m.y = m.hy; m.kbx = m.kby = 0; } } };
    B.dmg = () => mons.reduce((s, m) => s + (1e7 - Math.max(0, m.hp)), 0);
    const gpuN = () => { if (typeof LEVI_GL === 'undefined' || !LEVI_GL._M) return null; let n = 0; const seen = new Set(), walk = o => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); if (o.gl && o.idx !== undefined || (o.gl && o.gl.p)) { n++; return; } if (Array.isArray(o)) o.forEach(walk); else for (const k in o) if (o[k] && typeof o[k] === 'object' && k !== 'gl') walk(o[k]); }; walk(LEVI_GL._M); return n; }; window.__gpuN = gpuN; B.buf0 = gpuN(); B.fxms = 0; for (const k of ['drawGround', 'drawFx', 'drawBodyFx']) { const f0 = AN.lv[k]; AN.lv[k] = function () { const t0 = performance.now(); try { return f0.apply(this, arguments); } finally { B.fxms += performance.now() - t0; } }; }
    return { summon: AN.summon(), atk: D.ST.atk, place: !!best, buf0: B.buf0 };
  }, { rmo: RMO });
  console.log('setup', JSON.stringify(setup)); if (!setup || !setup.summon) { console.log(errors); await browser.close(); process.exit(1); }
  // a script of phases: [name, seconds, action before it, shot times (s into the phase)]
  const STRIP = !!process.env.STRIP; const PH = [...(STRIP ? [['enter', 2.6, null, []], ['strip', 8.0, null, [0.4, 0.8, 1.2, 1.6, 2.0, 2.4, 2.8, 3.2, 3.6, 4.0, 4.4, 4.8, 5.2, 5.6, 6.0, 6.4, 6.8, 7.2, 7.6, 8.0]]] : []),['enter', 2.6, null, [0.6, 1.6, 2.5]], ['idle', 3.0, null, [1.5, 2.9]], ['surge', 2.2, 'surge', [0.35, 0.9, 1.4]], ['vortex', 3.6, 'vortex', [0.5, 1.4, 2.6]],
    ['lament', 2.4, 'lament', [0.5, 1.0, 1.5]], ['prison', 2.6, 'prison', [0.6, 1.05, 1.6, 2.4]], ['exodus', 6.4, 'exodus', [0.6, 1.6, 2.9, 4.2, 4.95, 5.6]]];
  if (STRIP) PH.splice(2);
  if (process.env.ONLY) { const keep = ['enter'].concat(process.env.ONLY.split(',')); for (let i = PH.length - 1; i >= 0; i--) if (!keep.includes(PH[i][0])) PH.splice(i, 1); PH[0][1] = 3.4; }
  const out = { phases: {}, thrown: [], fx: {} };
  for (const [name, sec, act, shots] of PH) {
    const r = await page.evaluate(o => { const { G, P, AN, step, me } = window.__LA, cx = P.arc.ctx || document.getElementById('arcCanvas').getContext('2d'); const a = AN.S.list.find(x => x.id === 'pisces');
      if (!a) return { err: 'no anima' };
      if (o.act === 'exodus') a.life = Math.min(a.life, AN.lv.CFG.ult.len + 0.05); else if (o.act) { const ms = window.__LA.mons.filter(m => !m.dead), cxm = ms.reduce((s, m) => s + m.x, 0) / ms.length, cym = ms.reduce((s, m) => s + m.y, 0) / ms.length, tg = ms.slice().sort((p, q) => Math.hypot(p.x - cxm, p.y - cym) - Math.hypot(q.x - cxm, q.y - cym))[0]; const ok = AN.lv._force(a, o.act, tg); if (!ok) return { err: 'force ' + o.act }; }
      if (o.name === 'strip') { const B = window.__LA; B.mons.forEach(m => { m._hx = m.hx; m._hy = m.hy; m.hx = m.x = me.x + 15 + Math.random(); m.hy = m.y = me.y - 9; }); B.calm = 4.5; } window.__LA.ph = { t: 0, fx: [], ms: [], n: 0, maxQ: 0, thrown: [], dmg0: window.__LA.dmg() }; return { ok: 1 }; }, { act, name });
    if (r.err) { out.thrown.push(name + ': ' + r.err); continue; }
    let t = 0; const h = 1 / +(process.env.FPS || 30), marks = shots.slice();
    while (t < sec - 1e-6) {
      const next = marks.length ? Math.min(marks[0], sec) : sec, dt = Math.max(h, next - t);
      await page.evaluate(o => { const B = window.__LA, { G, P, step } = B, cx = P.arc.ctx || document.getElementById('arcCanvas').getContext('2d'), n = Math.max(1, Math.round(o.dt / o.h));
        for (let k = 0; k < n; k++) { if (B.calm > 0) { B.calm -= o.h; if (B.calm <= 0) B.mons.forEach(m => { m.hx = m.x = m._hx; m.hy = m.y = m._hy; }); } step(o.h); B.fr = (B.fr || 0) + 1; if (k < n - 1 && B.fr % o.de) continue; const t0 = performance.now(); B.fxms = 0; try { G.draw(cx); } catch (e) { if (B.ph.thrown.length < 6) B.ph.thrown.push(e.message + ' ' + String(e.stack || '').split('\n')[1]); } B.ph.ms.push(performance.now() - t0); B.ph.fx.push(B.fxms);
          const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; if (F && F.stats) { const s = F.stats; if (s && s.quads > B.ph.maxQ) B.ph.maxQ = s.quads; } } }, { dt, h, de: DE });
      t += Math.max(h, Math.round(dt / h) * h);
      if (marks.length && t >= marks[0] - 1e-6) { const m = marks.shift(); if (SHOTS) { await page.screenshot({ path: path.join(SHOTS, name + '-' + m.toFixed(2) + '.png'), timeout: 120000 }); const an = await page.evaluate(() => { const a = window.__LA.AN.S.list.find(x => x.id === 'pisces'), r = a && a.lvOut, L = a && a.lvS; const B = window.__LA, D = B.D, Pp = B.P, vis = el => !!(el && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden' && +getComputedStyle(el).opacity > 0.05), btns = [...document.querySelectorAll('button')].filter(vis).length; const diag = { arc: Pp.arc.state, paused: !!Pp.arc.paused, open: !!Pp.arc.open, dark: D.F && D.F.dark, skipLight: !!D.SKIP.light, theme: D.F && (D.F.name || D.F.theme), btns, retro: !!(Pp.st && Pp.st.retro), lowFx: !!(Pp.st && Pp.st.lowFx), dead: !!B.me.dead, petHurt: B.me.hp / D.ST.hp, intro: D.g.intro, hudHide: !!(D.RIFT && D.RIFT.hideHud && D.RIFT.hideHud()) }; try { const gk = {}; for (const k in D.g) if (/dark|night|black|dim|fade|blind|lights?Out|eclipse|moon/i.test(k)) gk[k] = typeof D.g[k] === 'object' ? !!D.g[k] : D.g[k]; diag.g = gk; const fk = {}; for (const k in D.F) if (/dark|night|light|dim/i.test(k)) fk[k] = typeof D.F[k] === 'object' ? !!D.F[k] : D.F[k]; diag.F = fk; const cv = document.getElementById('arcCanvas'), cx2 = cv.getContext('2d'), id = cx2.getImageData(0, Math.floor(cv.height * 0.3), cv.width, 4).data; let sm = 0; for (let i = 0; i < id.length; i += 4) sm += id[i] + id[i + 1] + id[i + 2]; diag.canvasLum = Math.round(sm / (id.length / 4) / 3); diag.fixed = [...document.querySelectorAll('body *')].filter(el => { const cs = getComputedStyle(el); return (cs.position === 'fixed' || cs.position === 'absolute') && el.offsetWidth > 300 && el.offsetHeight > 500 && cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05 && el.id !== 'arcCanvas'; }).map(el => (el.id || el.className || el.tagName).toString().slice(0, 30) + ':' + getComputedStyle(el).opacity + ':' + getComputedStyle(el).backgroundColor).slice(0, 12); } catch (e) { diag.err = e.message; } return { diag, ...(r ? { oraHead: r.oraHead, ora: r.ora, hands: r.hands, mid: r.mid, bb: r.bb, halo: r.halo, mouth: r.mouth, act: L.act && L.act.kind, pat: L.pat && L.pat.kind, ges: L.ges && L.ges.kind, P: { yaw: +L.P.yaw.toFixed(2), pitch: +L.P.pitch.toFixed(3), roll: +L.P.roll.toFixed(3), bob: +L.P.bob.toFixed(2), jaw: +L.P.jaw.toFixed(2), arms: L.P.ora.arms.map(v => +v.toFixed(2)), twist: +(L.P.ora.twist || 0).toFixed(2) } } : {}) }; }); fs.writeFileSync(path.join(SHOTS, name + '-' + m.toFixed(2) + '.json'), JSON.stringify(an)); } }
    }
    const res = await page.evaluate(() => { const B = window.__LA, ms = B.ph.ms.slice().sort((a, b) => a - b), a = B.AN.S.list.find(x => x.id === 'pisces');
      const fxs = B.ph.fx.slice().sort((a, b) => a - b); return { fxMed: +(fxs[fxs.length >> 1] || 0).toFixed(1), fxMax: +(fxs[fxs.length - 1] || 0).toFixed(1), frames: ms.length, med: +ms[ms.length >> 1].toFixed(1), p90: +ms[Math.floor(ms.length * 0.9)].toFixed(1), maxQ: B.ph.maxQ, thrown: B.ph.thrown, dmg: Math.round(B.dmg() - B.ph.dmg0),
        fx: B.AN.lv.fx.length, parts: B.AN.lv.parts, act: a && a.lvS && a.lvS.act ? a.lvS.act.kind : null, lvInfo: typeof LEVI_GL !== 'undefined' ? LEVI_GL.info() : null }; });
    out.phases[name] = res; out.thrown.push(...res.thrown.map(s => name + ': ' + s));
  }
  // the summon ends: everything released
  const end = await page.evaluate(() => { const B = window.__LA, { step, AN, G, P } = B, cx = P.arc.ctx || document.getElementById('arcCanvas').getContext('2d'); for (let k = 0; k < 200 && AN.S.list.length; k++) { step(1 / 10); try { G.draw(cx); } catch (e) {} }
    step(0.5); try { G.draw(cx); } catch (e) {}
    return { left: AN.S.list.length, fx: AN.lv.fx.length, parts: AN.lv.parts, buf0: B.buf0, buf1: window.__gpuN(), lvUp: typeof LEVI_GL !== 'undefined' && LEVI_GL._M ? 'built' : null }; });
  out.end = end;
  console.log(JSON.stringify(out, null, 1)); console.log('page errors', errors.length, errors.slice(0, 6));
  const fail = out.thrown.length || errors.length || end.left || end.fx || end.parts || end.buf1;
  console.log(fail ? 'FAIL' : 'PASS'); await browser.close(); process.exit(fail ? 1 : 0);
})();
