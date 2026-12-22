// (BH) The 4x rule's reference table: runs the game's REAL combat calculation headlessly for every OTHER playable Anima (Bahamut and any alias of
// his are never measured: he never feeds his own reference) at each form (1, 2, 3 = low, middle, max progression), every power and every
// Astral Awakening, against ONE stationary, unarmoured, high-HP neutral target: no crits (the owner's crit chance forced below zero), no floor
// rules, no pet attacks, no partner Anima, the target's marks and statuses clean before each cast, every hit / explosion / finite damage-over-time
// tick of that one cast summed until it is quiet. Two states a cast: 'fresh' (clean) and 'primed' (the Anima's own resource at its legal maximum:
// Coronation, Ocean Sovereignty, the Cataclysm State, seven Venom Debt, Judgement Marks, the Revelation Circuit, a full store): the strongest
// legal full connection is the larger. A cast whose total moves with the target's health (a share of max HP) is traced separately on the fixed
// standard target (BAHA_DMG.STD_HP_ATK x the owner's attack).
//   S[k] = the largest non-ultimate cast, U[k] = the largest cast of any kind, as multiples of the owner's attack (damage is linear in it).
// usage: HTML=test.html node tools/baha-bench.js [--write] [--only=leo,aries] [--forms=1,2,3] [--reps=2] [--fixture='{"id":"leo","kind":"claw","x":4}'] [--json=out.json]
//   --write    put the table into src/js/20gg-bahamut-dmg.js (between the BAHA-REF markers) with the stamp of the sources it was measured from
//   --fixture  a competing cast raised (its module's damage scale doubled for that power, in the page only): the benchmark must follow (tests)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..');
const arg = n => { const a = process.argv.find(v => v.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; }, flag = n => process.argv.includes('--' + n);
const SELF = ['ophiuchus'];   // Bahamut's own registry key(s): never a reference
const MOD = { aries: ['sm', 'sm', ['charge', 'perd', 'over', 'impact']], taurus: ['bl', 'bl', ['rush', 'crown', 'carapace', 'stamp', 'roar']], gemini: ['rz', 'rz', ['fang', 'fang:air', 'divide', 'circuit', 'cata', 'soar']],
  cancer: ['ab', 'ab', ['carapace', 'reavers', 'tide', 'eclipse', 'swipe']], leo: ['mi', 'mi', ['claw', 'roar', 'charge', 'storm']], virgo: ['gb', 'gb', ['bloom', 'harv', 'sanct', 'thr']],
  scorpio: ['as', 'as', ['perd', 'lab', 'molt', 'rupt']], aquarius: ['jr', 'jr', ['lance', 'curr', 'del', 'bind']], pisces: ['lv', 'lvS', ['surge', 'vortex', 'lament', 'prison']] };
const LEGACY = ['libra', 'sagittarius', 'capricorn'];   // (their powers are 20g's own ticks: measured as they fall, a cast = one of its cooldown's blows)

/* the stamp: what the other Animas' damage is made from. A change in any of it makes the table stale (tests/_bahamut-dmg.js fails until it is regenerated) */
function stamp(root) {
  root = root || ROOT; const dir = path.join(root, 'src', 'js'), h = crypto.createHash('sha256');
  const own = /^20g[d-g]-bahamut/;
  for (const f of fs.readdirSync(dir).filter(f => /^20g/.test(f) && !own.test(f)).sort()) { let s = fs.readFileSync(path.join(dir, f), 'utf8');
    if (f === '20g-dun-anima.js') s = s.split('\n').filter(l => !/BAHA_|\bBH\b|bahamut/i.test(l) || /ophiuchus: \{ tick/.test(l)).join('\n');   // (his own wiring lines there are not a reference)
    h.update(f); h.update(s); }
  const data = fs.readFileSync(path.join(dir, '02e-anima-data.js'), 'utf8').split('\n').filter(l => /const ANIMA_POWER|const ANIMA_ORDER/.test(l)).join('\n'); h.update(data);
  const dun = fs.readFileSync(path.join(dir, '20b-game-dungeon.js'), 'utf8'), i0 = dun.indexOf('function hitMon(m, dmg, o)'), i1 = dun.indexOf('function hitPots('); h.update(dun.slice(i0, i1));
  return h.digest('hex').slice(0, 16);
}

async function measureAnima(browser, html, id, forms, fixture, std, reps) {
  reps = reps || 2;
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.addInitScript(() => { window.__NG_GL = 0; let sd = 424242; window.__seed = v => { sd = v; }; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; });
  await page.goto('file://' + path.resolve(html));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 }); await page.waitForTimeout(200);
  await page.evaluate(id => { window.__seed(424242); const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.st.dun.god = false; P.st.energy = 100; P.st.dun.best = 199; P.ANIMA_ORDER.forEach(a => P.st.animas.have[a] = 3); P.st.animas.eq = id; P.st.animas.res = null; }, id);
  await page.evaluate(() => { window.__seed(5151); window.__pp.dun.startDungeon(3, 5); });
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 900000 });
  await page.evaluate(() => { window.__seed(6161); window.__pp.beginPlay(); });
  await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 900000 });
  const setup = await page.evaluate(({ id, MOD, fixture, std }) => {
    const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, AN = D.AN; cancelAnimationFrame(P.arc.raf); window.__seed(7171); P.arc.open = false; P.arc.paused = false;
    for (let k = 0; k < 60; k++) G.update(1 / 60);
    if (!AN.kit || AN.kit.main.id !== id) return { err: 'kit ' + (AN.kit && AN.kit.main.id) };
    AN.kit.res = null; AN.kit.resonance = null; D.SKIP.fog = true; D.g.intro = 0; try { D.hazards.length = 0; D.traps.length = 0; } catch (e) {}
    D.ST.acc = Object.assign({}, D.ST.acc || {}, { crit: -1 });   // no random crits: the chance forced below zero
    const W = (x, y) => D.walkAt(Math.floor(x), Math.floor(y)) && !D.blocked(x, y, 0.5, 0); let best = null;
    for (let k = 0; k < 8000 && !best; k++) { const sx = me.x + (Math.random() - 0.5) * 50, sy = me.y + (Math.random() - 0.5) * 50; let ok = true; for (let dx = -7; dx <= 9 && ok; dx++) for (let dy = -5; dy <= 5 && ok; dy++) if (!W(sx + dx, sy + dy)) ok = false; if (ok) best = { x: sx, y: sy }; }
    if (best) { me.x = best.x - 3; me.y = best.y + 1.5; }
    const MONT = P.MON || {}, bad = { crab: 1, skull: 1, gremlin: 1, bomb: 1 };
    const pool = D.mons.filter(m => !m.boss && !m.fobj && !bad[m.type] && !(MONT[m.type] && (MONT[m.type].armor || MONT[m.type].pile)));
    for (const m of D.mons) Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300, hx: null });
    const B = window.__BB = { P, G, D, AN, me, pool, pi: 0, cur: null, STD: std * D.ST.atk, HP: 1e9, frames: 0, acc: 0, hits: 0, last: -1, t: 0, id, mod: MOD[id] || null };
    const BASE = { dead: false, still: false, spd: 0, atkCd: 99, dmg: 0, aggro: true, boss: false, kbx: 0, kby: 0, stun: 0, stunT: 0, freeze: 0, chill: 0, burn: 0, burnD: 0, venom: 0, venomT: 0, shield: 0, block: 0, mark: null, brittle: 0, judge: 0, prism: 0, curseT: 0, wornUntil: 0, brandDef: 0, ffDef: 0, pandemUntil: 0, aquaCurse: null, z: 0 };
    /* a clean target: the next monster of the pool (nothing an earlier cast left on it), standing 4.2 tiles off */
    B.fresh = (hp, lay) => { if (B.cur) Object.assign(B.cur, { dead: true, x: me.x + 300, y: me.y + 300, hx: null }); let m = null; try { m = D.X.spawnMon('blob', me.x + 4.2, me.y - 0.2, { aggro: true }) || null; } catch (e) { m = null; } if (!m || typeof m !== 'object') m = pool[B.pi++ % pool.length]; B.HP = hp || 1e9;   // (a brand-new plain monster for every cast: a Gloomlet, the simplest kind, with nothing left on it) const ox = lay === 2 ? 1.9 : 4.2, oy = lay === 2 ? -0.5 : -0.2;   // (4.2 tiles from the pet; layout 2: beside it, for the powers centred on the pet)
      for (const k of Object.keys(m)) if (/^(as|gb|sm|bl|rz|jr|lv|mi|ab)[A-Z]/.test(k) || k === 'falling' || k === 'under' || k === 'liftZ' || k === 'guardFn') delete m[k];
      Object.assign(m, BASE, { x: me.x + ox, y: me.y + oy, hx: me.x + ox, hy: me.y + oy, hp: B.HP, maxhp: B.HP }); if (!D.mons.includes(m)) D.mons.push(m); B.cur = m; return m; };   // (the game drops dead monsters from its list: a pooled one is put back)
    B.step = (sec, h) => { h = h || 1 / 60; const n = Math.max(1, Math.round(sec / h)), m = B.cur; for (let k = 0; k < n; k++) { D.eshots.length = 0; for (let i = D.zones.length - 1; i >= 0; i--) if (D.zones[i].own === 'enemy') D.zones.splice(i, 1);
        if (m) { m.atkCd = 99; m.cd = 99; m.act = null; m.z = 0; }   /* (inert: no blow, no skill of its own, never dizzy (a dizzy monster takes half again as much), never in the air) */ me.hp = D.ST.hp; D.g.normalT = 99; D.g.cdS = D.g.cdS2 = D.g.cdS3 = D.g.cdU = 99; D.g.hitStop = 0; D.g.eventT = 99;   /* (no pet attacks, no floor events: a meteor shower or a lightning storm strikes monsters too) */
        if (B.pre) B.pre(); G.update(h); B.frames++; B.t += h;
        if (m) { if (m.dead) { B.died = true; m.dead = false; } const d = B.HP - m.hp; if (d > 1e-6) { B.acc += d; B.hits++; B.last = B.t; } m.hp = B.HP; m.maxhp = B.HP; m.x = m.hx; m.y = m.hy; m.kbx = m.kby = 0; } } };
    B.neutral = () => ({ rules: D.RULES ? D.RULES.dmgK() : 1, fury: D.g.buff.fury || 0, giant: (D.g.pw && D.g.pw.giant) || 0, twist: D.AB.twist, stopT: D.g.stopT || 0, blood: D.g.bloodT || 0, counter: D.g.counterT || 0 });
    B.summon = k => { AN.stop(); AN.kit.main.k = k; Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null, q: [] }); D.g.cineT = 0; D.g.zoomP = 1; B.fresh(); if (!AN.summon()) return null; const a = AN.S.list[0]; let t = 0;
      while (a.st !== 'fight' && t < 30) { B.step(0.1); t += 0.1; } const st = () => (B.mod ? a[B.mod[1]] : null); let w = 0; while (w < 14 && B.mod && !(st() && (st().ready || st().first || a.life < 29.95))) { a.life = Math.max(a.life, 25); B.step(0.1); w += 0.1; } B.a = a; return a; };
    /* the Anima's own resource at its legal maximum, through its module's own interface (what a cast may legally be made with) */
    B.prime = (a, kind) => { const M = B.mod && AN[B.mod[0]], s = B.mod && a[B.mod[1]], m = B.cur; if (!M || !s) return false; const C = M.CFG || {};
      if (id === 'leo') { M.gain(a, null, 6); return true; }
      if (id === 'aquarius') { s.pr = C.pr.max; s.sov = true; s.sovT = 1; return true; }
      if (id === 'aries') { s.ruin = C.ruin.max; s.cata = C.ruin.cata; s.cataT = 0; return true; }
      if (id === 'scorpio') { M.addDebt(m, 7); return true; }
      if (id === 'virgo') { M.addMark(m, (C.mark && C.mark.max) || 6); return true; }
      if (id === 'cancer') { s.store = 1e12; return kind === 'eclipse' || kind === 'ult'; }
      if (id === 'taurus') { if (kind !== 'carapace') return false; B.pre = () => { me.inv = 0; try { D.hurtPet(D.ST.hp * 0.4, null); } catch (e) {} }; return true; }
      if (id === 'gemini') { if (kind === 'circuit') return false; M.cast(a, 'circuit'); let t = 0; while (s.act && t < 8) { B.step(1 / 60); t += 1 / 60; } return true; }
      return false; };
    if (fixture && fixture.id === id) { const M = B.mod && AN[B.mod[0]]; B.fixture = fixture; if (M && M.CFG) { const C = M.CFG[fixture.kind]; if (C && typeof C.dmg === 'number') C.dmg *= fixture.x || 2; else if (C && Array.isArray(C.dmg)) C.dmg = C.dmg.map(v => v * (fixture.x || 2)); else return { err: 'fixture: no dmg on ' + fixture.kind }; } }
    return { atk: D.ST.atk, hp: D.ST.hp, pool: pool.length, place: !!best, neutral: B.neutral(), mod: !!(B.mod && AN[B.mod[0]]), power: P.ANIMA_POWER || null };
  }, { id, MOD, fixture: fixture || null, std: std || 30 });
  if (!setup || setup.err) { await page.close(); throw new Error('bench setup ' + id + ': ' + JSON.stringify(setup) + ' ' + errors.join('|')); }
  const N = setup.neutral; if (N.rules !== 1 || N.fury || N.giant || N.blood || N.counter || N.twist === 'burn' || N.twist === 'venom' || N.twist === 'crit') { await page.close(); throw new Error('bench not neutral for ' + id + ': ' + JSON.stringify(N)); }
  if (process.env.BDBG) { console.log('BDBG', JSON.stringify(await page.evaluate(process.env.BDBG))); await page.close(); return { id, atk: setup.atk, hp: setup.hp, rows: [], errors, neutral: N }; }   // (debugging: a snippet run in the page after its setup)
  const rows = [];
  for (const k of forms) {
    /* ---- the powers: each one fresh and primed, the target far and near, `reps` times with different dice; the largest stands ---- */
    if (MOD[id]) {
      const r = await page.evaluate(({ k, kinds, reps }) => { const B = window.__BB, AN = B.AN, key = B.mod[1], M = AN[B.mod[0]], out = []; if (!M) return [{ err: 'no module' }];
        const a = B.summon(k); if (!a) return [{ err: 'no summon' }];
        const quiet = (A, cap) => { let t = 0, end = -1; while (t < cap) { a.life = 25; const s = a[key]; if (s && s.act !== A) { if (end < 0) end = t; s.gap = 1e9; if (s.act) { try { M.interrupt ? M.interrupt(a) : (s.act = null); } catch (e) { s.act = null; } } } B.step(1 / 60); t += 1 / 60; if (end >= 0 && t - end > 3.5 && B.t - B.last > 3.5) break; } return end; };
        const settle = () => { const s = a[key]; let t = 0; if (s) s.gap = 1e9; B.pre = null; while (t < 30) { a.life = 25; B.step(0.25); t += 0.25; if (B.t - B.last > 3.5 && AN.outK(B.cur) === 1 && !(s && s.act)) break; } };
        for (const kd of kinds) for (const variant of ['fresh', 'primed']) { let best = null, skip = 0;
          for (const near of [0, 1, 2]) for (let rep = 0; rep < reps && !skip; rep++) {   // (0 the Anima 5.7 tiles from the target, 1 at 2.1, 2 the target beside the pet)
            settle(); const m = B.fresh(0, near); B.step(0.1); const s = a[key]; a.k = k; a.life = 25; if (near === 1) { a.x = m.x - 2.0; a.y = m.y - 0.6; } else { a.x = B.me.x - 1.4; a.y = B.me.y - 1.0; } if (s) { s.act = null; s.gap = 1e9; }   // (the Anima 5.7 tiles from the target, or 2.1: inside every radial power's reach)
            window.__seed(90001 + rep * 7919 + near * 31 + k * 101); if (M.seed) try { M.seed(90001 + rep * 7919 + near * 31 + k * 101); } catch (e) {}
            if (variant === 'primed' && !B.prime(a, kd.split(':')[0])) { skip = 1; break; }
            B.acc = 0; B.hits = 0; B.died = false; const t0 = B.t; let okc = false;
            try { const [kind, opt] = kd.split(':'); okc = M.cast ? M.cast(a, kind, opt === 'air' ? { air: true } : undefined) : M._force(a, kind, m); if (okc === undefined) okc = !!(a[key] && a[key].act); } catch (e) { out.push({ kind: kd, k, variant, err: String(e && e.message) }); skip = 1; break; }
            const A = a[key] && a[key].act; if (!okc || !A) { continue; }
            const end = quiet(A, 45); B.pre = null;
            if (!best || B.acc > best.total) best = { kind: kd, k, variant, type: 'cast', total: B.acc, hits: B.hits, len: +end.toFixed(2), dur: +(B.last - t0).toFixed(2), died: B.died, near, rep }; }
          if (best) out.push(best); else if (!skip) out.push({ kind: kd, k, variant, skip: true }); }
        return out; }, { k, kinds: MOD[id][2], reps });
      for (const q of r) rows.push(Object.assign({ id }, q));
    } else {
      /* the three whose powers are 20g's own ticks: a cast = one blow of a cooldown (a.cd / a.cd2), measured as the blows fall for 12 s on the standard target */
      const r = await page.evaluate(({ k, id }) => { const B = window.__BB, a = B.summon(k); if (!a) return [{ err: 'no summon' }];
        B.fresh(B.STD); const ev = []; B.acc = 0; let last = 0;
        for (let i = 0; i < 12 * 60; i++) { a.life = 25; B.step(1 / 60); if (B.acc > last + 1e-9) { ev.push(B.acc - last); last = B.acc; } }
        const groups = []; for (const d of ev) { let g = groups.find(q => Math.abs(q.d - d) < 1e-6 * Math.max(1, d)); if (!g) groups.push(g = { d, n: 0 }); g.n++; }
        groups.sort((p, q) => q.n - p.n); return [{ k, groups: groups.slice(0, 8), total: B.acc }]; }, { k, id });
      rows.push(Object.assign({ id, type: 'legacy' }, r[0]));
    }
    /* ---- the Astral Awakening (its real path: the 30 s run out, the banner, fin with its own multiplier), fresh and primed, far and near ---- */
    for (const variant of ['fresh', 'primed']) { let best = null;
      for (const near of [0, 1, 2]) for (let rep = 0; rep < reps; rep++) {
        const r = await page.evaluate(({ k, variant, id, near, rep }) => { const B = window.__BB, AN = B.AN, a = B.summon(k); if (!a) return { err: 'no summon' }; const key = B.mod && B.mod[1], s = key && a[key], M = B.mod && AN[B.mod[0]];
          if (s) { s.gap = 1e9; } a.life = 25; let t = 0; while (t < 30) { a.life = 25; B.step(0.25); t += 0.25; if (B.t - B.last > 3.5 && !(s && s.act)) break; }
          const m = B.fresh(id === 'libra' ? B.STD : 0, near); B.step(0.1); if (near === 1) { a.x = m.x - 2.0; a.y = m.y - 0.6; } window.__seed(70001 + rep * 7919 + near * 31 + k * 101); if (M && M.seed) try { M.seed(70001 + rep * 7919 + near * 31 + k * 101); } catch (e) {}
          if (variant === 'primed' && !B.prime(a, 'ult')) return { skip: true }; B.pre = null;
          B.acc = 0; B.hits = 0; B.died = false; const t0 = B.t; a.life = 0.01; t = 0; let gone = -1;
          while (t < 60) { B.step(1 / 60); t += 1 / 60; if (gone < 0 && !AN.S.list.includes(a)) gone = t; if (gone >= 0 && t - gone > 3.5 && B.t - B.last > 3.5) break; }
          return { kind: 'ult', k, variant, type: 'ult', total: B.acc, hits: B.hits, len: +gone.toFixed(2), dur: +(B.last - t0).toFixed(2), died: B.died, near, rep }; }, { k, variant, id, near, rep });
        if (!r || r.skip || r.err) break; if (!best || r.total > best.total) best = r; }
      if (best) rows.push(Object.assign({ id }, best)); }
  }
  await page.close();
  return { id, atk: setup.atk, hp: setup.hp, rows, errors, neutral: N, power: setup.power };
}

function animaPower() { const m = /const ANIMA_POWER = \[([^\]]+)\]/.exec(fs.readFileSync(path.join(ROOT, 'src', 'js', '02e-anima-data.js'), 'utf8')); if (!m) throw new Error('ANIMA_POWER not found in 02e'); return m[1].split(',').map(Number); }
/* percentage-of-health mechanics, by the sources: every use of a monster's max health in another Anima's code is listed here with what it is. A boss-only cap
   never touches the neutral (non-boss) target; Uriel's two blows (20g: its scales, its judgement) are traced on the fixed standard target (BAHA_DMG.STD_HP_ATK x
   the owner's attack). A use that is not listed fails the table (a new execute or share-of-health move must be traced before it can be a reference) */
const HP_USES = { '20g-dun-anima.js': [/m\.boss \? P\(a\) \* 0\.4 : Math\.max\(P\(a\) \* 0\.25, m\.maxhp \* 0\.015\)/, /\(m\.boss \? m\.maxhp \* 0\.08 : m\.maxhp \* 0\.22\) \+ P\(a\)/, /const room = m\.hp - m\.maxhp \* 0\.2/, /if \(AS\) return AS\.tick\(a, dt\);.*maxhp/, /if \(AS\) return AS\.fin\(a\);.*maxhp/, /k2 === 'taurus\|scorpio'.*maxhp/, /b\.maxhp \* 0\.3/, /JUDG\.boss/ /* (Bahamut's own old judgement, only without his module: never a reference) */],
  '20g5-asmodeus-moves.js': [/if \(m\.boss\) d = Math\.min\(d, m\.maxhp/, /if \(m\.boss\) b = Math\.min\(b, m\.maxhp/], '20g6-raziel-moves.js': [/if \(m\.boss\) d = Math\.min\(d \* C\.bossK, m\.maxhp/], '20g7b-gabriel-ultimate.js': [/m\.boss \? min\(d, m\.maxhp/] };
function scanHP(root) { const dir = path.join(root || ROOT, 'src', 'js'), bad = [];
  for (const f of fs.readdirSync(dir).filter(f => /^20g/.test(f) && !/^20g[d-g]-bahamut/.test(f)).sort()) { const L = fs.readFileSync(path.join(dir, f), 'utf8').split('\n');
    L.forEach((l, i) => { if (!/maxhp/.test(l) || /BAHA_|\/\/ BH\b/.test(l)) return; const stmts = l.split(';').filter(q => /maxhp/.test(q) && !/^\s*\/\//.test(q));
      for (const q of stmts) { if (/hp: 1e7|maxhp: 1e7/.test(q)) continue; const ok = (HP_USES[f] || []).some(re => re.test(l)) || /^\s*(\/\/|\/\*)/.test(q) || /m\.hp \/ m\.maxhp|hp \/ .*maxhp|maxhp \* 0\.2\b.*fester/.test(q); if (!ok) bad.push(f + ':' + (i + 1) + ': ' + q.trim().slice(0, 140)); } }); }
  return bad; }
/* the reference table from the measured rows (totals as multiples of the owner's attack) */
function compose(results, STD) {
  const POWER = animaPower(), refs = {}, S = [null, null, null, null], U = [null, null, null, null], notes = [];
  for (const R of results) { const atk = R.atk, e = refs[R.id] = { casts: {}, ult: {} };
    for (const q of R.rows) {
      if (q.err || q.skip) { if (q.err) notes.push(R.id + ' ' + q.kind + ' k' + q.k + ': ' + q.err); continue; }
      if (q.type === 'legacy') { /* a pure calculation (20g's own lines for these three), checked against the blows measured as they fell: every measured blow must be one of these or a sum of them landing in one frame */
        const Pk = POWER[q.k], F = { libra: { scales: 1.5 * Math.max(0.25 * Pk, 0.015 * STD) /* (its own scales tip every allied blow x1.5 while it fights: 20g outK) */ }, sagittarius: { arrow: 0.42 * Pk }, capricorn: { chain: 0.6 * Pk, bolt: 1.2 * Pk } }[R.id]; if (!F) { notes.push('ERROR ' + R.id + ': no formula for its ticks'); continue; }
        const vals = Object.values(F), sums = new Set(); for (const v of vals) { sums.add(v); for (const w of vals) { sums.add(v + w); for (const z of vals) sums.add(v + w + z); } }
        for (const g of q.groups) { const x = g.d / atk; let ok = false; for (const v of sums) if (Math.abs(v - x) < 2e-3 * Math.max(1, x)) ok = true; if (!ok) notes.push('ERROR ' + R.id + ' k' + q.k + ': a measured blow of ' + x.toFixed(4) + ' x ATK matches none of its formulas (' + vals.map(v => v.toFixed(4)).join(', ') + '): 20g changed, update tools/baha-bench.js'); }
        if (!q.groups.length) notes.push('ERROR ' + R.id + ' k' + q.k + ': no blow measured');
        for (const nm of Object.keys(F)) (e.casts[nm] = e.casts[nm] || [0, 0, 0, 0])[q.k] = +F[nm].toFixed(4); continue; }
      if (q.type !== 'legacy' && (q.len < 0 || q.dur > 42)) notes.push('ERROR ' + R.id + ' ' + q.kind + ' k' + q.k + ' ' + q.variant + ': the cast never went quiet (' + q.hits + ' hits in ' + q.dur + ' s): not one cast');
      if (q.died) notes.push(R.id + ' ' + q.kind + ' k' + q.k + ' ' + q.variant + ': the target died (capped at its health)');
      const x = +(q.total / atk).toFixed(4), T = q.type === 'ult' ? e.ult : e.casts, nm = q.type === 'ult' ? 'ult' : q.kind, cur = T[nm] = T[nm] || [0, 0, 0, 0], var2 = (T[nm + '@'] = T[nm + '@'] || ['', '', '', '']);
      if (x > cur[q.k]) { cur[q.k] = x; var2[q.k] = q.variant + [' far ', ' near ', ' by the pet '][q.near || 0] + q.hits + ' hits ' + q.dur + ' s'; } } }
  for (let k = 1; k <= 3; k++) { let s = null, u = null;
    for (const id of Object.keys(refs)) { const e = refs[id];
      for (const nm of Object.keys(e.casts)) { if (nm.endsWith('@')) continue; const x = e.casts[nm][k]; if (x > 0 && (!s || x > s.x)) s = { x, id, move: nm, how: (e.casts[nm + '@'] || [])[k] || '' }; if (x > 0 && (!u || x > u.x)) u = { x, id, move: nm, how: (e.casts[nm + '@'] || [])[k] || '' }; }
      for (const nm of Object.keys(e.ult)) { if (nm.endsWith('@')) continue; const x = e.ult[nm][k]; if (x > 0 && (!u || x > u.x)) u = { x, id, move: 'ult', how: (e.ult[nm + '@'] || [])[k] || '' }; } }
    S[k] = s; U[k] = u; }
  for (const b of scanHP()) notes.push('ERROR an unlisted share-of-health mechanic: ' + b);
  return { refs, S, U, notes };
}

async function run(opts) {
  opts = opts || {}; const html = opts.html || process.env.HTML || path.join(ROOT, 'test.html');
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const order = await (async () => { const p = await browser.newPage(); await p.goto('file://' + path.resolve(html)); await p.waitForFunction(() => window.__pp, null, { timeout: 180000 }); const r = await p.evaluate(() => ({ order: window.__pp.ANIMA_ORDER.slice(), names: Object.fromEntries(window.__pp.ANIMA_ORDER.map(i => [i, window.__pp.ANIMAS[i].name])), std: (window.BAHA_DMG && window.BAHA_DMG.STD_HP_ATK) || 30 })); await p.close(); return r; })();
  const isSelf = id => SELF.includes(id) || /bahamut/i.test(order.names[id] || '');
  let ids = order.order.filter(id => !isSelf(id)); if (opts.only) ids = ids.filter(id => opts.only.includes(id));
  const forms = opts.forms || [1, 2, 3], results = [];
  for (const id of ids) { const t0 = Date.now(); let R = null;
    for (let tryN = 0; tryN < 2 && !R; tryN++) { try { R = await measureAnima(browser, html, id, forms, opts.fixture, order.std, opts.reps); } catch (e) { if (tryN) throw e; console.error('retry ' + id + ': ' + e.message); } }
    results.push(R); if (!opts.quiet) console.error(id + ' ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s  rows ' + R.rows.length + (R.errors.length ? '  page errors: ' + R.errors.slice(0, 2).join(' | ') : '')); }
  await browser.close();
  const T = compose(results, order.std); T.names = order.names; T.ids = ids; T.atk = results.length ? results[0].atk : 0; T.std = order.std; T.raw = results; return T;
}
function tableSource(T, st) {
  const names = {}; for (const id of T.ids) names[id] = T.names[id];
  const clean = o => { const r = {}; for (const k of Object.keys(o)) if (!k.endsWith('@')) r[k] = o[k].slice(1); return r; };
  const refs = {}; for (const id of T.ids) refs[id] = { name: T.names[id], casts: clean(T.refs[id].casts), ult: (T.refs[id].ult.ult || [0, 0, 0, 0]).slice(1) };
  const pick = q => (q ? { x: q.x, id: q.id, name: T.names[q.id], move: q.move, how: q.how } : null);
  return { stamp: st, atk: T.atk, std: T.std, ids: T.ids, S: [1, 2, 3].map(k => pick(T.S[k])), U: [1, 2, 3].map(k => pick(T.U[k])), refs };
}
function write(T, root) {
  root = root || ROOT; const f = path.join(root, 'src', 'js', '20gg-bahamut-dmg.js'), src = fs.readFileSync(f, 'utf8'), a = src.indexOf('/*<BAHA-REF>*/'), b = src.indexOf('/*</BAHA-REF>*/'); if (a < 0 || b < 0) throw new Error('BAHA-REF markers missing in 20gg');
  const tab = tableSource(T, stamp(root)); fs.writeFileSync(f, src.slice(0, a) + '/*<BAHA-REF>*/' + JSON.stringify(tab) + src.slice(b)); return tab;
}
module.exports = { run, compose, stamp, write, tableSource, scanHP, SELF, MOD, LEGACY };

if (require.main === module) (async () => {
  const only = arg('only') ? arg('only').split(',') : null, forms = arg('forms') ? arg('forms').split(',').map(Number) : null, fixture = arg('fixture') ? JSON.parse(arg('fixture')) : null;
  const T = await run({ only, forms, fixture, reps: arg('reps') ? +arg('reps') : 2 });
  if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify(T, null, 1));
  for (const id of T.ids) { const e = T.refs[id]; console.log(id.padEnd(12) + (T.names[id] || '').padEnd(13) + Object.keys(e.casts).filter(k => !k.endsWith('@')).map(k => k + ' ' + e.casts[k].slice(1).join('/')).join('  ') + '  | ult ' + ((e.ult.ult || []).slice(1).join('/'))); }
  for (let k = 1; k <= 3; k++) console.log('form ' + k + ': S = ' + (T.S[k] ? T.S[k].x + ' x ATK  ' + T.names[T.S[k].id] + ' ' + T.S[k].move + ' (' + T.S[k].how + ')' : '-') + '   U = ' + (T.U[k] ? T.U[k].x + ' x ATK  ' + T.names[T.U[k].id] + ' ' + T.U[k].move + ' (' + T.U[k].how + ')' : '-'));
  if (T.notes.length) console.log('notes:\n  ' + T.notes.join('\n  '));
  if (flag('write')) { if (only || forms || fixture) { console.error('--write needs the whole roster at every form, without a fixture'); process.exit(2); } const tab = write(T); console.log('written: stamp ' + tab.stamp); }
})().catch(e => { console.error(e); process.exit(1); });
