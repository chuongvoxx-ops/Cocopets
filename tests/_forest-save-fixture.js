// (AF-stage) Ancient Forest: old saves load unchanged apart from the added `af` branch.
//   HTML=/abs/test.html /home/claude/work/slot.sh node tests/_forest-save-fixture.js
// The fixtures (tests/fixtures/af-save-v628-*.json, made by tests/_forest-fixture-make.js on a v628 build: a new game, a
// few hours in, a finished account, a version-1 save) each hold a save and, as a string, exactly what v628 made of it on
// loading. Here the build under test loads the same save with the same pinned dice and clock, and every key but `af`
// must be the same bytes in the same order; `af` must be the fresh sub-tree a new game gets. Then the round trips: a
// loaded save written and loaded again is a fixed point; a save that has forest state keeps it, and everything else
// still comes through untouched. A build without the forest (--lite, the Claude artifact's file set) must add no key at
// all and carry a branch it is given through.
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const path = require('path'), fs = require('fs');
const { PINNED } = require('./_forest-fixture-make.js');
let bad = 0, n = 0; const ok = (c, m, x) => { n++; if (!c) { bad++; console.log('FAIL ' + m, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } else if (process.env.V) console.log('ok   ' + m); };
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(process.env.HTML || path.resolve(__dirname, '..', 'test.html'))); await p.waitForFunction(() => window.__pp); await p.waitForTimeout(2500);
  const load = raw => p.evaluate('(' + PINNED + ')(' + JSON.stringify(raw) + ')');
  const fresh = await p.evaluate(() => { const P = window.__pp; P.quickStart('Fresh'); return P.st.af === undefined ? null : JSON.stringify(P.st.af); });
  const forest = fresh !== null; console.log(forest ? 'a build with the forest: a new game\'s af is ' + fresh : 'a build without the forest (the artifact\'s file set): a new game has no af key');
  if (forest) { const F = JSON.parse(fresh); ok(F.v === 1 && F.core && F.core.clk === 0 && F.core.n === 0 && Array.isArray(F.core.tx) && F.camp && F.camp.last === 1, 'a new game\'s sub-tree is the fresh one', F); ok(fresh.length < 24000, 'and small', fresh.length); }
  const dir = path.resolve(__dirname, 'fixtures'), files = fs.readdirSync(dir).filter(f => /^af-save-v628-.*\.json$/.test(f)).sort();
  ok(files.length >= 4, 'the fixtures are there', files);
  for (const f of files) {
    const fx = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), was = JSON.parse(fx.loaded), tag = fx.what + ': ';
    const got = await load(fx.raw); ok(!!got, tag + 'loads'); if (!got) continue; const now = JSON.parse(got);
    const k0 = Object.keys(was), k1 = Object.keys(now).filter(k => k !== 'af');
    ok(JSON.stringify(k0) === JSON.stringify(k1), tag + 'the same keys in the same order (' + k0.length + ')', { gone: k0.filter(k => !k1.includes(k)), added: k1.filter(k => !k0.includes(k)) });
    let diff = []; for (const k of k0) if (JSON.stringify(was[k]) !== JSON.stringify(now[k])) diff.push(k);
    ok(diff.length === 0, tag + 'every key byte for byte as v628 loaded it', diff);
    /* (the whole of it, as bytes: the loaded string with the af branch cut out is the v628 string) */
    const cut = Object.assign({}, now); delete cut.af; ok(JSON.stringify(cut) === fx.loaded, tag + 'the whole save, ' + fx.loaded.length + ' bytes, identical without af');
    if (forest) { ok(JSON.stringify(now.af) === fresh, tag + 'af is the fresh sub-tree', now.af);
      /* (a save of the current format: the bytes v628 made, and one key after them) */
      if (fx.raw.v) ok(got === fx.loaded.slice(0, -1) + ',"af":' + fresh + '}', tag + 'the loaded save is v628\'s bytes with `af` appended, nothing else'); }
    else { ok(!('af' in now), tag + 'no af key in a build without the forest'); ok(got === fx.loaded, tag + 'the loaded save is v628\'s bytes exactly'); }
    /* written and loaded again: v628's own second generation, and from there a fixed point */
    const g2 = await load(now), G2 = JSON.parse(g2), c2 = Object.assign({}, G2); delete c2.af; ok(JSON.stringify(c2) === fx.loaded2, tag + 'written and loaded again: as v628 loads its own save, byte for byte');
    ok((await load(G2)) === g2, tag + 'and again: the same bytes (a fixed point, af included)');
    /* a save that has forest state keeps it; the rest still comes through */
    const withAf = JSON.parse(g2); withAf.af = { v: 1, core: { clk: 987654321, wall: 1766300000000, txn: 41, txl: 3, tx: ['g.loot.15', 'mine:AF01-A:7'], n: 12, in: 1, at: [5, 363.5, 451.5, 0] }, camp: { seen: [1, 5], last: 5 }, zzz: { junk: true } };
    const kept = await load(withAf), K = JSON.parse(kept);
    if (forest) { ok(JSON.stringify(K.af.core) === JSON.stringify(withAf.af.core) && JSON.stringify(K.af.camp) === JSON.stringify(withAf.af.camp), tag + 'forest state comes back as it was saved', K.af); ok(!('zzz' in K.af), tag + 'a branch nobody owns is dropped (the whitelist holds inside af too)'); }
    else { ok(typeof K.af === 'string' && K.af === JSON.stringify(withAf.af), tag + 'a build without the forest carries the branch through whole, as one string', K.af); ok((await load(K)) === kept, tag + 'and again unchanged'); }
    if (forest) { const asStr = JSON.parse(g2); asStr.af = JSON.stringify(withAf.af); ok((await load(asStr)) === kept, tag + 'a branch that comes back as that string (by way of a build without the forest) is read as it was'); }
    const cut2 = Object.assign({}, K); delete cut2.af; ok(JSON.stringify(cut2) === fx.loaded2, tag + 'and every other key is still identical');
    /* hostile af values never break the load */
    for (const evil of [null, 7, 'x', [], { core: null, camp: 9 }, { v: 99, core: { clk: -1, tx: 'no', at: [99, 1, 1, 0] }, camp: { seen: 'all', last: 77 } }]) { const e = JSON.parse(got); e.af = evil; const r = await load(e); const R = r && JSON.parse(r); const plain = evil && typeof evil === 'object' && !Array.isArray(evil); ok(!!R && (forest ? (R.af && R.af.core && R.af.core.clk === 0 && R.af.camp.last === 1) : plain ? R.af === JSON.stringify(evil) : !('af' in R)), tag + (forest ? '' : '(a build without the forest keeps an object as its string and judges nothing; anything else is dropped) ') + 'a bad af (' + JSON.stringify(evil).slice(0, 40) + ') loads as a clean one'); }
  }
  ok(!errs.length, 'no page errors', errs.slice(0, 3));
  console.log(bad ? `${bad} of ${n} FAILED` : `forest save fixtures: ${n} checks passed`); await b.close(); process.exit(bad ? 1 : 0);
})();
