// (BH) Dual Binding with Bahamut: both slot orders (Bahamut first with a partner second; a partner first with Bahamut second), both summoned
// and independent (each on its own side, concurrent casts), the 4x rule staying on Bahamut (his blows are his plan's numbers; the partner's
// are not multiplied), one summon expiring while the other fights on (no cross-cancel either way), both finales (his Final Judgement exactly
// once: one hit a target), repeated resummons (nothing retained, rewards once).
// usage: HTML=test.html node tests/_bahamut-dual.js [partner=leo]
const L = require('./_bahamut-lib.js');
(async () => {
  const PARTNER = process.argv[2] || 'leo', KEY = { leo: 'mi', aquarius: 'jr', virgo: 'gb', gemini: 'rz', aries: 'sm', taurus: 'bl', cancer: 'ab', scorpio: 'as', pisces: 'lvS' }[PARTNER] || null;
  const fails = [], ok = (c, m) => { if (!c) fails.push(m); return c; }; let browser = null;
  for (const order of ['first', 'second']) {
    const T = await L.open({ eq: order === 'first' ? 'ophiuchus' : PARTNER, res: order === 'first' ? PARTNER : 'ophiuchus', browser }); browser = T.browser; const page = T.page;
    console.log('--- Bahamut ' + order + ', ' + PARTNER + ' ' + (order === 'first' ? 'second' : 'first') + ': ' + JSON.stringify(T.setup.kit));
    if (!ok(T.setup.bh && T.setup.place && T.setup.kit.res, order + ': no dual kit')) { await page.close(); continue; }
    const r = await page.evaluate(({ PARTNER, KEY }) => { const B = window.__BH, D = window.BAHA_DMG, AN = B.AN, me = B.me, out = {}; const ROOM = [[3.2, -2.6], [4.8, -1.2], [1.6, 2.6], [4.8, 2.2], [-2.2, 2.4], [3.6, 0.6]];
      const both = () => { AN.stop(); Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null, q: [] }); B.D.g.cineT = 0; B.D.g.zoomP = 1; if (!AN.summon()) return null; const a = B.a(), p = AN.S.list.find(q => q.id === PARTNER); let t = 0; const rdy = () => a.st === 'fight' && a.bh && a.bh.ready && p.st === 'fight' && (!KEY || !p[KEY] || p[KEY].ready !== false) && p.life < 29.9; while (t < 40 && !rdy()) { B.step(0.1); t += 0.1; } return { a, p }; };
      const planSet = P => new Set([P.total, P.cross[0], P.cross[1]].concat(P.star));
      /* 1: both there, each on its own side, both fighting at once; the 4x rule on Bahamut alone */
      { B.place(ROOM.map(q => [q[0], q[1], { spd: 1 }])); const S2 = both(); if (!S2) return { err: 'no summon' }; const { a, p } = S2; B.reset(); const P = B.BH.planOf(a), ok2 = planSet(P); let conc = 0, t = 0, bad = [], maxK = 0; const pk = KEY && p[KEY]; const d0p = pk && pk.dealt != null ? pk.dealt : null; let pAct = 0, sides = [];
        B.onFrame = () => { const pa = pk && pk.act; if (a.bh.act && pa) conc++; if (pa) pAct++; };
        while (t < 12) { B.step(1 / 30, 1 / 30); t += 1 / 30; a.life = Math.max(a.life, 15); p.life = Math.max(p.life, 15); if (Math.abs(t - 6) < 0.02) sides.push(a.side, p.side); }
        B.onFrame = null; for (const e of D.LOG) { if (!ok2.has(e.raw)) bad.push(e.raw); maxK = Math.max(maxK, e.dealt / e.raw); }
        const total = B.mons.reduce((s, m) => s + m.got, 0), pd = d0p != null ? pk.dealt - d0p : null; out.fight = { list: AN.S.list.map(q => q.id + ':' + q.side), casts: a.bh.casts, pAct, conc, bad: bad.slice(0, 4), maxK: +maxK.toFixed(3), bh: D.LOG.reduce((q, e) => q + e.dealt, 0), partner: pd, total, blows: D.LOG.length, planTotal: P.total, sides };
        /* 2: one summon expiring: Bahamut's time ends, the partner fights on; then the other way round */
        const pc0 = pk ? JSON.stringify(pk.casts || {}) : ''; B.reset(); a.bh.thinkT = 1e9; if (a.bh.act) B.BH.interrupt(a); a.life = 0.02; t = 0; let pActs = 0, gone = -1; B.onFrame = () => { if (pk && pk.act) pActs++; };
        while (t < 14 && AN.S.list.includes(a)) { B.step(1 / 30, 1 / 30); t += 1 / 30; p.life = Math.max(p.life, 15); } gone = t; const stayed = AN.S.list.includes(p) && p.st === 'fight'; B.step(2); B.onFrame = null;
        out.expireB = { gone: +gone.toFixed(2), ult: D.LOG.filter(e => e.kind === 'ult').length, tids: new Set(D.LOG.filter(e => e.kind === 'ult').map(e => e.tid)).size, partnerStayed: stayed, partnerActed: pActs, pCastsChanged: pk ? JSON.stringify(pk.casts || {}) !== pc0 : null, fx: B.BH.FX.count() };
        // the partner goes on to its own finale, undisturbed
        p.life = 0.02; t = 0; while (t < 40 && AN.S.list.length) { B.step(1 / 30, 1 / 30); t += 1 / 30; } out.expireB.partnerGone = +t.toFixed(2); out.expireB.left = AN.S.list.length; }
      { B.place(ROOM.map(q => [q[0], q[1], { spd: 1 }])); const S2 = both(); const { a, p } = S2; B.reset(); a.bh.thinkT = 0; p.life = 0.02; let t = 0, casts0 = Object.values(a.bh.casts).reduce((s, v) => s + v, 0), intr = 0, acts = 0; const A0 = () => a.bh.act; let lastA = null;
        while (t < 40 && AN.S.list.includes(p)) { B.step(1 / 30, 1 / 30); t += 1 / 30; a.life = Math.max(a.life, 15); const A = A0(); if (A && A !== lastA) { lastA = A; acts++; } if (a.st !== 'fight') intr++; }
        out.expireP = { partnerGone: +t.toFixed(2), bahaActs: acts, bahaLeftFight: intr, bahaStill: AN.S.list.includes(a) && a.st === 'fight', ult: D.LOG.filter(e => e.kind === 'ult').length, casts: Object.values(a.bh.casts).reduce((s, v) => s + v, 0) - casts0 };
        /* 3: then his own end: Final Judgement once */
        B.reset(); a.life = 0.02; t = 0; while (t < 16 && AN.S.list.length) { B.step(1 / 30, 1 / 30); t += 1 / 30; } out.expireP.fj = { ult: D.LOG.filter(e => e.kind === 'ult').length, tids: new Set(D.LOG.filter(e => e.kind === 'ult').map(e => e.tid)).size, left: AN.S.list.length, raw: D.LOG.filter(e => e.kind === 'ult').every(e => e.raw === B.BH.planOf(a).ult) }; }
      /* 4: both ending together (the pair's finale), three summons over: his judgement once each time, mortal monsters rewarded once, nothing retained */
      out.rep = []; for (let i = 0; i < 3; i++) { B.place([[3.2, -2.6], [4.8, -1.2], [1.6, 2.6], [4.8, 2.2], [-2.2, 2.4], [3.6, 0.6]]); const S2 = both(); const { a, p } = S2; a.bh.thinkT = 1e9; if (a.bh.act) B.BH.interrupt(a); const pk = KEY && p[KEY]; if (pk) pk.gap = 1e9; B.step(0.3); B.mons.forEach((m, j) => { m.got = 0; m.hitsN = 0; if (j < 2) { m.mortal = true; m.hp = m.HP0 = m.maxhp = 40; m.gone = false; } });   /* (two that can die, made mortal only now: the arrival's fighting is over) */ B.reset(); const k0 = B.D.g.kills; a.life = 0.02; p.life = 0.02; let t = 0;
        while (t < 45 && AN.S.list.length) { B.step(1 / 30, 1 / 30); t += 1 / 30; a.bh.thinkT = 1e9; } B.step(2); const U = D.LOG.filter(e => e.kind === 'ult');
        out.rep.push({ t: +t.toFixed(1), ult: U.length, tids: new Set(U.map(e => e.tid)).size, kills: B.D.g.kills - k0, died: B.mons.filter(m => m.gone).length, fx: B.BH.FX.count(), cr: B.BH.crescents, list: AN.S.list.length, resDone: AN.S.resDone, zones: B.D.zones.length }); }
      return out; }, { PARTNER, KEY });
    if (r.err) { fails.push(order + ': ' + r.err); await page.close(); continue; }
    console.log('fight: ' + JSON.stringify(r.fight)); console.log('Bahamut expires first: ' + JSON.stringify(r.expireB)); console.log('the partner expires first: ' + JSON.stringify(r.expireP)); console.log('both ending, three times: ' + JSON.stringify(r.rep));
    const F = r.fight; ok(F.list.length === 2 && F.list.includes('ophiuchus:' + (order === 'first' ? -1 : 1)) && F.list.includes(PARTNER + ':' + (order === 'first' ? 1 : -1)), order + ': the two are not both there on their own sides: ' + F.list);
    ok(Object.values(F.casts).reduce((s, v) => s + v, 0) >= 5 && F.pAct > 30 && F.conc > 10, order + ': the two do not fight at once (Bahamut ' + JSON.stringify(F.casts) + ', partner frames ' + F.pAct + ', together ' + F.conc + ')');
    ok(!F.bad.length && F.blows > 5, order + ': a blow of Bahamut\'s is not one of his plan\'s numbers (the 4x rule moved): ' + F.bad); ok(F.maxK <= 1.25 + 1e-6, order + ': Bahamut\'s blows are multiplied more than a partner\'s buff allows: x' + F.maxK);
    if (F.partner != null) ok(Math.abs(F.total - F.bh - F.partner) <= 0.02 * F.total + 1 && F.partner < F.bh, order + ': the damage does not add up to his and the partner\'s own (the bonus leaked): total ' + F.total + ' his ' + F.bh + ' partner ' + F.partner);
    ok(r.expireB.ult === 6 && r.expireB.tids === 6 && r.expireB.partnerStayed && r.expireB.partnerActed > 10, order + ': Bahamut expiring cancels the partner or his judgement is not once: ' + JSON.stringify(r.expireB)); ok(r.expireB.left === 0 && r.expireB.partnerGone < 39, order + ': the partner never finished its own finale');
    ok(r.expireP.bahaStill && r.expireP.bahaLeftFight === 0 && r.expireP.bahaActs >= 3 && r.expireP.ult === 0, order + ': the partner expiring cancels Bahamut or fires his judgement: ' + JSON.stringify(r.expireP)); ok(r.expireP.fj.ult === 6 && r.expireP.fj.tids === 6 && r.expireP.fj.left === 0 && r.expireP.fj.raw, order + ': his own end after the partner\'s is not one judgement');
    r.rep.forEach((q, i) => { ok(q.ult === q.tids && q.ult >= 4 && q.ult <= 6, order + ' resummon ' + i + ': the judgement is not one hit a target (' + q.ult + ' hits, ' + q.tids + ' targets)'); ok(q.kills === q.died && q.died === 2, order + ' resummon ' + i + ': rewards not once (' + q.kills + ' kills, ' + q.died + ' died)'); ok(q.fx === 0 && q.cr === 0 && q.list === 0, order + ' resummon ' + i + ': something retained: ' + JSON.stringify(q)); });
    ok(!T.errors.length, order + ': page errors: ' + T.errors.slice(0, 3).join(' | ')); await page.close(); }
  console.log(fails.length ? 'FAIL\n  ' + fails.join('\n  ') : 'PASS'); if (browser) await browser.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
