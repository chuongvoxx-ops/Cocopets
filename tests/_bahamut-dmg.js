// (BH) the 4x damage rule's table and arithmetic (20gg BAHA_DMG, tools/baha-bench.js). No browser for the default steps:
//   table     the generated table is whole: every other playable Anima has a reference (locked ones too), Bahamut is in none of it, S and U are the
//             largest values in it at each form, U >= S
//   stale     the table's stamp is the stamp of the sources the other Animas' damage is made from, as they are now (a change in any other Anima's
//             module, in 20g's Anima core, in ANIMA_POWER or in the shared pipeline makes the table stale: regenerate with tools/baha-bench.js --write)
//   refuse    a table with a missing reference, a circular one (Bahamut inside), a wrong S or U, or none at all is refused by validate()
//   round     at low, middle and max progression and over a spread of owner attacks: each cast total within one rounding unit of 4 x S x ATK, Final
//             Judgement within one of 4 x U x ATK; Scarlet Cross's two halves and Starfall's six shares are whole numbers that sum exactly
//   caps      no cap, overflow or abbreviation flattens a total (safe integers at an attack of a billion; fmt writes every digit)
//   tuning    raise a competing cast in a fixture table: the benchmark follows predictably, never through Bahamut; the multiplier is one value
//   hp        every use of a monster's max health in another Anima's code is a listed one (a new share-of-health move must be traced first)
// With FIXTURE=1 (a browser, minutes): the real bench re-measures one Anima with one of its powers raised in the page: its row follows, and
//   asking the bench for Bahamut himself measures nothing.  With DEEP=1 (the whole roster again, ~12 min): every value within 15% of the table's.
// usage: node tests/_bahamut-dmg.js   [FIXTURE=1] [DEEP=1] [HTML=test.html]
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), BENCH = require(path.join(ROOT, 'tools', 'baha-bench.js'));
const src = fs.readFileSync(path.join(ROOT, 'src', 'js', '20gg-bahamut-dmg.js'), 'utf8'), D = new Function(src + '; return BAHA_DMG;')();
const data = fs.readFileSync(path.join(ROOT, 'src', 'js', '02e-anima-data.js'), 'utf8'), ORDER = /const ANIMA_ORDER = \[([^\]]+)\]/.exec(data)[1].split(',').map(s => s.trim().replace(/'/g, ''));
const fails = [], ok = (c, m) => { if (!c) fails.push(m); return c; }, clone = o => JSON.parse(JSON.stringify(o));
(async () => {
  const T = D.REF;
  /* table */
  { const v = D.validate(T, ORDER); ok(v.ok, 'the table is refused: ' + v.errors.join('; ')); ok(T && T.ids.length === ORDER.length - 1, 'every other Anima is a reference (' + (T ? T.ids.length : 0) + ' of ' + (ORDER.length - 1) + ')');
    ok(T && !T.ids.includes('ophiuchus') && !JSON.stringify(T.S).includes('ophiuchus') && !JSON.stringify(T.U).includes('ophiuchus'), 'Bahamut is in his own reference');
    for (let f = 0; f < 3; f++) console.log('form ' + (f + 1) + ': S = ' + T.S[f].x + ' x ATK (' + T.S[f].name + ', ' + T.S[f].move + '; ' + T.S[f].how + ')   U = ' + T.U[f].x + ' x ATK (' + T.U[f].name + ', ' + T.U[f].move + '; ' + T.U[f].how + ')');
    ok(T.S[0].x < T.S[1].x && T.S[1].x < T.S[2].x && T.U[0].x < T.U[1].x && T.U[1].x < T.U[2].x, 'S and U grow with the form'); }
  /* stale */
  { const now = BENCH.stamp(ROOT); ok(T.stamp === now, 'the table is STALE: measured from sources stamped ' + T.stamp + ', they are now ' + now + ' (run: node tools/baha-bench.js --write)'); console.log('stamp', T.stamp, now === T.stamp ? 'current' : 'STALE'); }
  /* refuse */
  { const a = clone(T); delete a.refs.leo; a.ids = a.ids.filter(i => i !== 'leo'); const va = D.validate(a, ORDER); ok(!va.ok && va.errors.some(e => /missing reference: leo/.test(e)), 'a missing reference is refused');
    const b = clone(T); b.ids.push('ophiuchus'); b.refs.ophiuchus = { name: 'Bahamut', casts: { cross: [1e6, 1e6, 1e6] }, ult: [1e9, 1e9, 1e9] }; const vb = D.validate(b, ORDER); ok(!vb.ok && vb.errors.some(e => /circular/.test(e)), 'a circular table (Bahamut inside) is refused');
    const c = clone(T); c.S[2].x *= 2; ok(!D.validate(c, ORDER).ok, 'an S that is not the table\'s largest power is refused'); const d = clone(T); d.U[0].x *= 0.5; ok(!D.validate(d, ORDER).ok, 'a U that is not the table\'s largest cast is refused');
    ok(!D.validate(null, ORDER).ok, 'no table is refused'); const e = clone(T); e.refs.aries.casts = { charge: [0, 0, 0] }; ok(!D.validate(e, ORDER).ok, 'an Anima with no measured power is refused');
    const f = clone(T); f.ids.push('newcomer'); ok(D.validate(f, ORDER.concat(['newcomer'])).errors.some(e2 => /missing reference: newcomer/.test(e2)), 'a new Anima in the roster without a reference is refused'); }
  /* round */
  { let worst = 0, worstU = 0; for (const k of [1, 2, 3]) for (const atk of [1, 9.6, 10.6, 37.25, 123.4, 999.99, 5432.1, 87654.3, 1e6]) { const p = D.plan(k, atk), tS = D.MULT * D.S(k) * atk, tU = D.MULT * D.U(k) * atk; worst = Math.max(worst, Math.abs(p.total - tS)); worstU = Math.max(worstU, Math.abs(p.ult - tU));
      ok(Math.abs(p.total - tS) <= 0.5 + 1e-6 && Math.abs(p.ult - tU) <= 0.5 + 1e-6, 'a total off by more than a rounding unit at form ' + k + ' attack ' + atk);
      ok(p.bind === p.total && p.sweep === p.total && p.cross[0] + p.cross[1] === p.total && p.star.reduce((s, v) => s + v, 0) === p.total, 'shares do not sum to the cast at form ' + k + ' attack ' + atk);
      ok(p.cross.every(Number.isInteger) && p.star.every(Number.isInteger) && Math.abs(p.cross[0] - p.cross[1]) <= 1 && Math.max(...p.star) - Math.min(...p.star) <= 1, 'shares are not whole and even at form ' + k + ' attack ' + atk);
      ok(p.star.every((v, i) => i === 0 || v <= p.star[i - 1]), 'the remainder is not dealt to the first lances (deterministic)'); ok(p.ult > p.total, 'Final Judgement is not above an attack'); }
    console.log('round: worst cast ' + worst.toFixed(3) + ', worst ultimate ' + worstU.toFixed(3) + ' (units of damage)');
    ok(D.plan(2, 50) === D.plan(2, 50), 'the plan is not cached by its inputs'); const sp = D.split(1000003, 6); ok(sp.reduce((s, v) => s + v, 0) === 1000003 && sp[0] === 166668 && sp[5] === 166667, 'split');
    ok(D.MULT === 4, 'the multiplier is not 4'); }
  /* caps */
  { const p = D.plan(3, 1e9); ok(Number.isSafeInteger(p.ult) && Number.isSafeInteger(p.total) && p.ult === Math.round(4 * D.U(3) * 1e9), 'a total is not exact at an attack of a billion'); ok(D.fmt(1234567890123) === '1,234,567,890,123' && D.fmt(999) === '999' && D.fmt(1000) === '1,000' && !/[kKmM]/.test(D.fmt(p.ult)), 'fmt abbreviates or drops digits');
    const dun = fs.readFileSync(path.join(ROOT, 'src', 'js', '20b-game-dungeon.js'), 'utf8'), i0 = dun.indexOf('function dmgText('), txt = dun.slice(i0, i0 + 900); ok(/text\(m\.x, m\.y - m\.r - 0\.25 - \(m\.z \|\| 0\), Math\.round\(dmg\)/.test(txt), 'the floating damage number is no longer Math.round(dmg) in full (20b dmgText changed: check for an abbreviation or a cap)');
    const hm = dun.slice(dun.indexOf('function hitMon(m, dmg, o)'), dun.indexOf('function hitArea(')); ok(!/Math\.min\(dmg,|dmg = Math\.min\(/.test(hm), 'a cap on damage has appeared in hitMon'); }
  /* tuning */
  { const base = D.plan(3, 100).total, baseU = D.plan(3, 100).ult, t2 = clone(T); t2.refs.pisces.casts.lament[2] = 500; t2.S[2] = { x: 500, id: 'pisces', name: 'Leviathan', move: 'lament', how: 'fixture' };
    const r = D.withTable(t2, () => ({ ok: D.validate(t2, ORDER).ok, total: D.plan(3, 100).total, ult: D.plan(3, 100).ult })); ok(r.ok && r.total === Math.round(4 * 500 * 100) && r.ult === baseU, 'raising a competing power: each attack follows (4 x the new S), the ultimate does not move');
    const t3 = clone(T); t3.refs.virgo.ult[2] = 9000; t3.U[2] = { x: 9000, id: 'virgo', name: 'Gabriel', move: 'ult', how: 'fixture' }; const r3 = D.withTable(t3, () => ({ ok: D.validate(t3, ORDER).ok, total: D.plan(3, 100).total, ult: D.plan(3, 100).ult })); ok(r3.ok && r3.ult === Math.round(4 * 9000 * 100) && r3.total === base, 'raising a competing ultimate: Final Judgement follows (4 x the new U), the attacks do not move');
    const t4 = clone(T); t4.refs.pisces.casts.lament[2] = 5000; t4.S[2] = { x: 5000, id: 'pisces', name: 'Leviathan', move: 'lament', how: 'fixture' }; t4.U[2] = { x: 5000, id: 'pisces', name: 'Leviathan', move: 'lament', how: 'fixture' }; const r4 = D.withTable(t4, () => ({ ok: D.validate(t4, ORDER).ok, ult: D.plan(3, 100).ult })); ok(r4.ok && r4.ult === Math.round(4 * 5000 * 100), 'a power above every ultimate becomes U too');
    ok(D.plan(3, 100).total === base && D.plan(3, 100).ult === baseU, 'the real table is not back after a fixture');
    // (Bahamut's own numbers are no input: nothing in the table's making reads them)
    const benchSrc = fs.readFileSync(path.join(ROOT, 'tools', 'baha-bench.js'), 'utf8'); ok(/const SELF = \['ophiuchus'\]/.test(benchSrc) && /ids = order\.order\.filter\(id => !isSelf\(id\)\)/.test(benchSrc), 'the bench no longer leaves Bahamut out');
    ok((src.match(/\bMULT\s*=/g) || []).length === 1, 'the multiplier is defined more than once');
    for (const f of ['20gd-bahamut-moves.js', '20ge-bahamut-ultimate.js', '20gf-bahamut-fx.js']) { const s2 = fs.readFileSync(path.join(ROOT, 'src', 'js', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, ''); ok(!/\*\s*4\b(?!\s*\))[^;]*(plan|dmg|ult)|ANIMA_POWER|H\.P\(/.test(s2), f + ' multiplies damage on its own (the rule lives in BAHA_DMG alone)'); } }
  /* hp */
  { const bad = BENCH.scanHP(ROOT); ok(!bad.length, 'an unlisted share-of-health mechanic in another Anima: ' + bad.join(' | ')); }
  /* the bench itself, in a browser */
  if (process.env.FIXTURE) {
    const none = await BENCH.run({ only: ['ophiuchus'], forms: [3], reps: 1, quiet: true }); ok(none.ids.length === 0 && !none.S[3], 'the bench measured Bahamut');
    const A = await BENCH.run({ only: ['pisces'], forms: [3], reps: 1, quiet: true }), B = await BENCH.run({ only: ['pisces'], forms: [3], reps: 1, quiet: true, fixture: { id: 'pisces', kind: 'lament', x: 3 } });
    const a0 = A.refs.pisces.casts.lament[3], b0 = B.refs.pisces.casts.lament[3]; console.log('fixture: Leviathan lament form 3 ' + a0 + ' -> ' + b0 + ' x ATK; S ' + A.S[3].x + ' -> ' + B.S[3].x);
    ok(b0 > a0 * 2.5 && b0 < a0 * 3.5 && B.S[3].x === b0 && B.S[3].move === 'lament', 'a raised power is not followed by the benchmark (' + a0 + ' -> ' + b0 + ')'); }
  if (process.env.DEEP) { const N = await BENCH.run({ quiet: true }); for (let k = 1; k <= 3; k++) { const s = N.S[k].x / T.S[k - 1].x, u = N.U[k].x / T.U[k - 1].x; console.log('deep form ' + k + ': S x' + s.toFixed(3) + ' U x' + u.toFixed(3)); ok(Math.abs(s - 1) < 0.15 && Math.abs(u - 1) < 0.15, 'the table is far from a fresh measurement at form ' + k); } ok(!N.notes.some(n => /^ERROR/.test(n)), 'bench errors: ' + N.notes.filter(n => /^ERROR/.test(n)).join(' | ')); }
  console.log(fails.length ? 'FAIL\n  ' + fails.join('\n  ') : 'PASS'); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
