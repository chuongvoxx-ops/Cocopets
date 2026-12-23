// (BH) the harness the Bahamut tests share: a headless page of the test build, a Tower floor with Bahamut bound (alone, or with a partner in
// either slot), a cleared patch of floor, durable dummies placed by layout, the fight stepped by hand at any frame rate.
// In the page: window.__BH = { P, G, D, AN, BH (the moves module), me, pool, place(layout, o), step(sec, h), summon(k), a(), dealt(), log(), ... }
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
async function open(o) {
  o = o || {}; const GL = o.gl == null ? !!process.env.GL : !!o.gl;
  const browser = o.browser || await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: o.viewport || { width: 390, height: 844 }, deviceScaleFactor: o.dpr || 1, hasTouch: true, reducedMotion: o.rm || process.env.RM === '1' ? 'reduce' : 'no-preference' /* (BH-fx: RM=1, the game's reduced motion: it reads the media query as it loads) */ });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /Bahamut|BAHA|GFX|GLM|shader|link:/i.test(m.text())) errors.push('console: ' + m.text().slice(0, 500)); });
  /* GL forced on this machine's software rasteriser. Bahamut's own shaders (his program, the effect painter's kinds, the cloud's materials) are the
     production ones, untouched. What is trimmed (unless FULL=1) is the OTHER models' shared mesh fragment shader at the WebGL call (the model test's
     trick, tests/_bahamut-model-dungeon.js): 1.2 MB of GLSL that needs minutes and gigabytes to compile here. Its main() is cut after the common head,
     keeping only the blocks this harness draws: Michael's and Jormungandr's (the cloud's volumes have their own program). The shared shader is known by its size
     and Michael's marker: nothing of Bahamut's is in its source (it is byte for byte the release before's). */
  if (GL && process.env.FULL !== '1') await page.addInitScript(() => { const cut = src => { const m = src.indexOf('void main() {'), k = 'vec3 L = vL, NL = normalize(vNL);', e = m < 0 ? -1 : src.indexOf(k, m); if (e < 0) return src; let keep = '';
      for (const n of ['MICH-MAT', 'JORM-MAT']) { const a = src.indexOf('/*<' + n), b = a < 0 ? -1 : src.indexOf('/*</' + n + '>*/', a); if (b > 0) keep += '\n  ' + src.slice(a, b + n.length + 7); }
      return src.slice(0, e + k.length) + keep + '\n  gl_FragColor = vec4(vec3(1.0, 0.0, 1.0) * uAlpha, uAlpha);\n}'; };
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; const f = C.prototype.shaderSource; C.prototype.shaderSource = function (sh, src) { if (src && src.length > 400000 && src.indexOf('/*<MICH-MAT') >= 0) { window.__sharedCut = (window.__sharedCut || 0) + 1; src = cut(src); } return f.call(this, sh, src); }; } });
  /* (BH-fx) TRIMFX=1: the effect painter's fragment shader too is cut at the WebGL call, to its own opening and Bahamut's block (the production lines): a quick
     run for looking at HIS effects (the dungeon's own painter effects other than plain glows, rings and beams then draw nothing: not for final captures) */
  if (GL && process.env.TRIMFX === '1') await page.addInitScript(() => { const cut = src => { const i0 = src.indexOf('void main(){'), i1 = src.indexOf('  pk *= v_k > 11.5', i0), j = i1 < 0 ? -1 : src.indexOf('\n', i1), a = src.indexOf('  /*<BH-FX kinds'), b = a < 0 ? -1 : src.indexOf('/*</BH-FX BH>*/', a); if (j < 0 || b < 0) return src; return src.slice(0, j) + '\n' + src.slice(a, b + 15) + '\n  gl_FragColor = vec4(0.0);\n}'; };
    for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; const f = C.prototype.shaderSource; C.prototype.shaderSource = function (sh, src) { if (src && src.length > 200000 && src.indexOf('BH-FX kinds') >= 0) { window.__painterCut = (window.__painterCut || 0) + 1; src = cut(src); } return f.call(this, sh, src); }; } });
  if (GL) await page.addInitScript(hq => { window.__BH_GL = 1; window.__JM_GL = 1; if (hq) { window.__BH_GLHQ = 1; window.__MI_GLHQ = 1; window.__JM_GLHQ = 1; } }, process.env.HQ === '1' || !!o.hq);
  await page.addInitScript(gl => { window.__NG_GL = gl ? 1 : 0; if (gl) window.__BH_SYNC = 1;   /* (the model's own program compiled at once, not in the background: the first captured frame has his body) */ let sd = 424242; window.__seed = v => { sd = v; }; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; }, GL);
  await page.goto('file://' + path.resolve(o.html || process.env.HTML || path.join(ROOT, 'test.html')));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 }); await page.waitForTimeout(250);
  await page.evaluate(({ eq, res, k, rk }) => { window.__seed(424242); const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.st.dun.god = false; P.st.energy = 100; P.st.dun.best = 199; if (res) P.st.stage = 7; P.ANIMA_ORDER.forEach(a => P.st.animas.have[a] = 3); P.st.animas.have[eq] = k; if (res) P.st.animas.have[res] = rk; P.st.animas.eq = eq; P.st.animas.res = res || null; },
    { eq: o.eq || 'ophiuchus', res: o.res || null, k: o.k || 3, rk: o.rk || 3 });
  await page.evaluate(({ floor, seed }) => { window.__seed(5151); window.__pp.dun.startDungeon(floor, seed); }, { floor: o.floor || 3, seed: o.seed == null ? 5 : o.seed });
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 900000 });
  await page.evaluate(() => { window.__seed(6161); window.__pp.beginPlay(); });
  await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 900000 });
  const setup = await page.evaluate(({ noClear }) => {
    const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, AN = D.AN; cancelAnimationFrame(P.arc.raf); window.__seed(7171); P.arc.open = false; P.arc.paused = false;
    for (let k = 0; k < 60; k++) G.update(1 / 60);
    if (!AN.kit) return { err: 'no kit' }; D.SKIP.fog = true; D.g.intro = 0; try { D.hazards.length = 0; D.traps.length = 0; } catch (e) {}
    D.ST.acc = Object.assign({}, D.ST.acc || {}, { crit: -1 });   // (no random crits from anyone: the partner Anima's blows too)
    // a clear patch of floor (9 x 9 tiles of one room, nearest the pet): every tile round the pet is tried in rings
    const W = (x, y) => D.walkAt(Math.floor(x), Math.floor(y)) && !D.blocked(x, y, 0.5, 0), RM = D.M.RM, MW = D.M.MW, rid = (x, y) => (RM ? RM[Math.floor(y) * MW + Math.floor(x)] : 0); let best = null;
    for (let rr = 0; rr < 60 && !best; rr++) for (let ax = -rr; ax <= rr && !best; ax++) for (let ay = -rr; ay <= rr && !best; ay++) { if (Math.max(Math.abs(ax), Math.abs(ay)) !== rr) continue; const sx = Math.floor(me.x) + ax + 0.5, sy = Math.floor(me.y) + ay + 0.5, r0 = rid(sx, sy); let ok = true; for (let dx = -3; dx <= 5 && ok; dx++) for (let dy = -4; dy <= 4 && ok; dy++) if (!W(sx + dx, sy + dy) || rid(sx + dx, sy + dy) !== r0) ok = false; if (ok) best = { x: sx, y: sy }; }   // (9 x 9: this floor's rooms are small; the layouts keep to x -2.5 .. 5.3, y -3.6 .. 3.6 from the pet)
    if (best) { me.x = best.x; me.y = best.y; }
    const MONT = P.MON || {}, bad = { crab: 1, skull: 1, gremlin: 1, bomb: 1 };
    const pool = D.mons.filter(m => !m.boss && !m.fobj && !bad[m.type] && !(MONT[m.type] && (MONT[m.type].armor || MONT[m.type].pile)));
    if (!noClear) for (const m of D.mons) Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300, hx: null });
    const BASE = { dead: false, still: false, spd: 0, atkCd: 99, dmg: 0, aggro: true, boss: false, kbx: 0, kby: 0, stun: 0, stunT: 0, freeze: 0, chill: 0, burn: 0, burnD: 0, venom: 0, venomT: 0, shield: 0, block: 0, mark: null, brittle: 0, judge: 0, prism: 0, curseT: 0, z: 0 };
    const B = window.__BH = { P, G, D, AN, me, pool, mons: [], HP: 1e9, frames: 0, t: 0, hold: true, home: { x: me.x, y: me.y }, pin: true, free: false, room: best ? rid(me.x, me.y) : null };
    Object.defineProperty(B, 'BH', { get() { return AN.bh; } });
    /* one living monster far out of sight and out of every reach (20 tiles and more, another part of the floor), kept alive and inert: a floor with no monster left calls its boss, which would walk into the test */
    if (!noClear) { let far = null; for (let rr = 20; rr < 70 && !far; rr++) for (let i = 0; i < 96 && !far; i++) { const an = i / 96 * 6.283, x = Math.floor(me.x + Math.cos(an) * rr) + 0.5, y = Math.floor(me.y + Math.sin(an) * rr) + 0.5; if (x > 1 && y > 1 && x < D.M.MW - 1 && (!D.M.MH || y < D.M.MH - 1) && D.walkAt(Math.floor(x), Math.floor(y))) far = { x, y }; }
      if (far) { try { B.anchor = D.X.spawnMon('blob', far.x, far.y, { aggro: false }) || null; } catch (e) { B.anchor = null; } if (B.anchor) Object.assign(B.anchor, { ax: far.x, ay: far.y, hp: 1e9, maxhp: 1e9 }); } }
    /* dummies by layout: [[dx, dy, { boss, still, spd, hp, r }], ...] from the pet; each a clean pooled monster of huge health, restored every frame, its damage summed */
    B.place = L => { for (const m of B.mons) Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300, hx: null }); B.mons = [];
      let bi = 0; L.forEach((q, i) => { const o2 = q[2] || {}; let m = null; if (!o2.boss) { try { m = D.X.spawnMon('blob', me.x + q[0], me.y + q[1], { aggro: true }) || null; } catch (e) { m = null; } } if (!m || typeof m !== 'object') m = pool[i % pool.length];   /* (a brand-new plain Gloomlet for every dummy: nothing left on it from an earlier cast) */ if (o2.boss) { B.bossPool = B.bossPool || []; m = B.bossPool[bi] || (B.bossPool[bi] = Object.assign(D.makeBoss(), { landed: true })); bi++; }   // (a real boss object of the floor's kind, awake) for (const k of Object.keys(m)) if (/^(as|gb|sm|bl|rz|jr|lv|mi|ab|bh)[A-Z]/.test(k) || k === 'falling' || k === 'under' || k === 'liftZ' || k === 'guardFn' || k === 'act' || k === 'fobj' || k === 'forward' || k === 'invuln' || k === 'partOf') delete m[k];
        const hp = o2.hp || B.HP; if (m.r0 == null) m.r0 = m.r; const px = o2.abs ? o2.abs.x : me.x + q[0], py = o2.abs ? o2.abs.y : me.y + q[1]; Object.assign(m, BASE, { x: px, y: py, hx: px, hy: py, hp, maxhp: hp, HP0: hp, got: 0, hitsN: 0, gone: false, mortal: !!o2.mortal, free: !!o2.free, r: o2.r || m.r0, boss: !!o2.boss }, o2.set || {}); if (o2.boss) { m.act = o2.act || 'move'; m.asleep = o2.act === 'sleep'; m.landed = true; m.z = 0; } if (o2.still) m.still = true; if (o2.spd) m.spd = o2.spd;
        if (!D.mons.includes(m)) D.mons.push(m); B.mons.push(m); });
      return B.mons; };
    B.step = (sec, h) => { h = h || 1 / 60; const n = Math.max(1, Math.round(sec / h)); for (let k = 0; k < n; k++) { if (B.anchor) { const m = B.anchor; m.x = m.ax; m.y = m.ay; m.hp = 1e9; m.dead = false; m.aggro = false; m.atkCd = m.cd = 99; m.act = null; if (!D.mons.includes(m)) D.mons.push(m); } D.eshots.length = 0; for (let i = D.zones.length - 1; i >= 0; i--) if (D.zones[i].own === 'enemy' && !D.zones[i].keep) D.zones.splice(i, 1);
        for (const m of B.mons) { m.atkCd = 99; m.cd = 99; if (m.boss) { if (m.asleep) m.act = 'sleep'; /* (kept asleep: the floor would wake it as the pet nears) */ if (!m.awake) m.stun = 2; } else if (!m.lively) { m.act = null; m.z = 0; } }   /* (a boss dummy is held: no blows of its own, no adds called; m.awake lets it act) */ me.hp = D.ST.hp; D.g.normalT = 99; D.g.cdS = D.g.cdS2 = D.g.cdS3 = D.g.cdU = 99; D.g.eventT = 99; if (!B.stops) D.g.hitStop = 0; if (B.pin) { me.x = B.home.x; me.y = B.home.y; }
        if (B.pre) B.pre(); G.update(h); B.frames++; B.t += h; if (B.onFrame) B.onFrame(h);
        for (const m of B.mons) { if (m.gone) continue; if (m.dead) { if (m.mortal) { m.gone = true; continue; } m.dead = false; if (!D.mons.includes(m)) D.mons.push(m); } const d = m.HP0 - m.hp; if (d > 1e-6) { m.got += d; m.hitsN++; m.lastHit = B.t; if (B.onHit) B.onHit(m, d); } if (!m.mortal) { m.hp = m.HP0; m.maxhp = m.HP0; } else m.HP0 = m.hp; if (!m.free && !B.free) { m.x = m.hx; m.y = m.hy; m.kbx = m.kby = 0; } } } };
    B.draw = () => { const t0 = performance.now(); try { const cx = P.arc.ctx || document.getElementById('arcCanvas').getContext('2d'); G.draw(cx); } catch (e) { return { e: e.message + ' ' + String(e.stack || '').split('\n').slice(1, 3).join(' ') }; } return { ms: performance.now() - t0 }; };
    B.reset = () => { for (const m of B.mons) { m.got = 0; m.hitsN = 0; } if (window.BAHA_DMG) window.BAHA_DMG.LOG.length = 0; };
    B.a = () => AN.S.list.find(q => q.id === 'ophiuchus') || null;
    B.summon = (k, o2) => { o2 = o2 || {}; AN.stop(); if (AN.kit.main.id === 'ophiuchus') AN.kit.main.k = k || 3; else if (AN.kit.res && AN.kit.res.id === 'ophiuchus') AN.kit.res.k = k || 3; Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null, q: [], judg: null }); D.g.cineT = 0; D.g.zoomP = 1; D.g.hitStop = 0;
      if (!AN.summon()) return null; const a = B.a(); if (!a) return null; let t = 0; while (t < 30 && !(a.st === 'fight' && a.bh && a.bh.ready)) { if (o2.hold) for (const q of AN.S.list) if (q.bh) q.bh.thinkT = 9; B.step(0.1); t += 0.1; } if (o2.hold) { a.bh.thinkT = 1e9; } return a; };
    /* keep him idle (no AI), or let him think again */
    B.idle = on => { const a = B.a(); if (a && a.bh) a.bh.thinkT = on ? 1e9 : 0; };
    /* cast and run until the cast, its crescents and late lances are done; returns { len, total per dummy, hits per dummy } */
    B.cast = (kind, o2, h) => { const a = B.a(), M = AN.bh; if (!a) return { err: 'no anima' }; h = h || 1 / 60; B.reset(); a.life = Math.max(a.life, 20); a.bh.thinkT = 1e9; if (!M.cast(a, kind, o2)) return { err: 'cast refused' }; const A = a.bh.act; let t = 0, end = -1; while (t < 8) { B.step(h, h); t += h; a.bh.thinkT = 1e9; a.life = Math.max(a.life, 20); if (a.bh.act !== A && end < 0) end = t; if (end >= 0 && !M.crescents && !M.late && t > end + 0.25) break; }
      return { kind, len: +end.toFixed(3), hits: A.hits, got: B.mons.map(m => m.got), n: B.mons.map(m => m.hitsN), plan: A.plan }; };
    /* his time run out now: the banner, Final Judgement, the leaving. hooks: at(t, J) each frame of the ultimate (J its state). Returns what it did */
    B.ult = (h, at) => { const a = B.a(), M = AN.bh; if (!a) return { err: 'no anima' }; h = h || 1 / 60; B.reset(); a.bh.thinkT = 1e9; if (a.bh.act) M.interrupt(a); a.life = 0.02; let t = 0, started = -1, J = null, maxZ = 0, moved = 0, px = me.x, py = me.y; const phases = {};
      while (t < 20 && AN.S.list.includes(a)) { const hh = typeof h === 'function' ? h(t, J) : h; B.step(hh, hh); t += hh; const U = M.ult && M.ult.state; if (U && !J) { J = U; started = t; } if (J && !J.ended) { maxZ = Math.max(maxZ, a.bhS.z); if (at) at(J.t, J, a); } }
      const U = M.ult && M.ult.last, LOG = window.BAHA_DMG.LOG.filter(e => e.kind === 'ult'); void moved; void px; void py; void phases;
      return { started: +started.toFixed(3), gone: +t.toFixed(3), fired: U ? U.fired : 0, cancelled: U ? U.cancelled : 0, n: U ? U.n : 0, dmg: U ? U.dmg : 0, raw: U ? U.raw : 0, len: U ? +U.t.toFixed(3) : 0, ix: U ? U.ix - me.x : 0, lockX: U && U.lockX != null ? U.lockX : null, iy: U ? U.iy - me.y : 0, got: B.mons.map(m => m.got), hits: B.mons.map(m => m.hitsN), log: LOG.map(e => [e.tid, e.raw, e.dealt, e.idx, e.cast]), maxZ, plan: U ? U.plan.ult : 0, detAt: U && U.ev.det != null ? 1 : 0 }; };
    if (window.BAHA_DMG) { window.BAHA_DMG.DIAG.noCrit = true; window.BAHA_DMG.DIAG.log = true; }
    return { atk: D.ST.atk, hp: D.ST.hp, pool: pool.length, place: !!best, kit: AN.kit, bh: !!AN.bh, rules: D.RULES ? D.RULES.dmgK() : 1, twist: D.AB.twist, tile: D.X ? 1 : 0, gl: !!(window.NIDHOGG_MOVES && window.NIDHOGG_MOVES.FGFX && window.NIDHOGG_MOVES.FGFX.usable()), glm: typeof GLM !== 'undefined' ? 1 : (window.GLM ? 1 : 0), model: typeof window.BAHA_GL !== 'undefined' };
  }, { noClear: !!o.noClear });
  return { browser, page, errors, setup, close: () => browser.close() };
}
const clean = s => s.split('\n').filter(l => !/agent-proxy|accounts\.google|fonts\.goog/.test(l)).join('\n');
module.exports = { open, ROOT, clean };
