// v608 AA: the attack pose changes nothing in play. (The party fought: the lead Snow, then the two named pets; the switch at step 300 brings in the first named.) One seeded Tower fight (Math.random seeded, the frame loop stopped and
// stepped at 1/60 s, drawn every frame, normals pressed every 9 steps at monsters placed round the pet and held still (stunned: their own walking does not repeat run to run), the pet steered and switched) is run on the
// v606 build (test-base.html, built from 323654a: see below) and on this build: every step's log (each monster's hp and place,
// every shot's place, the pet's place, kills, the normal cooldown, g.taps) must be identical, and the hit log (damage per step) equal.
// usage: node tests/_atkanim-hitlog.js (env PAIRS=Fern+Chibi,..., WEP=BS01)   (needs test-base.html: git archive 323654a src | tar -x -C /tmp/b && python3 /tmp/b/src/build.py --test-only test-base.html)
const L = require('./_atkanim-lib.js');
async function run(html, pets) {
  const { browser, page, errors } = await L.launchSeeded({ html });
  const seeds = await page.evaluate(L.PETS_FN), shapes = await page.evaluate(L.SHAPES_FN);
  await page.evaluate(`${L.HOUSE2_FN}(${JSON.stringify({ seeds, shapes, party: pets })})`);
  // (v610: env WEP=<weapon id>: the party fights with that weapon (its chain, its finisher hop), both builds alike)
  if (process.env.WEP) await page.evaluate(id => { const P = window.__pp, W = window.WEAPONS, st = P.st; [st, ...st.others].filter(p => (st.party || []).includes(p.uid)).forEach(p => { const w = W.newW(W.BY_ID[id], 'test'); W.bank([w]); W.equip(p, w.u); }); }, process.env.WEP);
  const run = (function (F) { (0, eval)('__PLACE__')({ n: 4 }); const { D, G } = F, me = D.me, log = [], hits = []; let hp0 = null;
    const hpSum = () => D.mons.reduce((s, m) => s + (m.dead ? 0 : m.hp), 0);
    const hold = () => D.mons.forEach(m => { if (!m.boss) { m.stun = 999; m.vx = m.vy = 0; } });   // (the monsters held still: their walking is not part of this comparison, and is not repeatable run to run)
    hold(); window.__F.step(720, true, i => { hold(); if (i % 9 === 0) G.key('tap', true); if (i === 300) { D.switchTo && D.switchTo(1); }
      if (i % 120 === 60) D.steerTo(me.x + (i % 240 === 60 ? 1.5 : -1.5), me.y);
      const h = hpSum(); if (hp0 != null && h < hp0 - 1e-9) hits.push([i, +(hp0 - h).toFixed(4)]); hp0 = h;
      log.push([i, me.x.toFixed(4), me.y.toFixed(4), D.g.kills, D.g.taps, D.g.normalT.toFixed(4), D.mons.map(m => m.dead ? 'x' : m.hp.toFixed(3) + '@' + m.x.toFixed(3) + ',' + m.y.toFixed(3)).join(';'), D.shots.map(b => b.x.toFixed(3) + ',' + b.y.toFixed(3) + ':' + b.dmg.toFixed(3)).join(';')].join('|')); });
    return { log, hits, taps: D.g.taps, kills: D.g.kills, atkN: me.atk ? me.atk.n : null }; }).toString().replace("'__PLACE__'", JSON.stringify(L.PLACE_FN));
  const R = await page.evaluate(`${L.FIGHT_FN}({ draw: true, run: ${JSON.stringify(run)} })`);
  await browser.close();
  return { R, errors };
}
(async () => {
  const fails = [], check = (ok, what) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what.slice(0, 400)); };
  for (const pets of (process.env.PAIRS || 'Fern+Chibi,Blob+Wingy').split(',').map(q => q.split('+'))) {
    const A = await run('test-base.html', pets), B = await run('test.html', pets), B2 = await run('test.html', pets);
    let firstDiff = -1; for (let i = 0; i < Math.max(A.R.log.length, B.R.log.length); i++) if (A.R.log[i] !== B.R.log[i]) { firstDiff = i; break; }
    let selfDiff = -1; for (let i = 0; i < B.R.log.length; i++) if (B2.R.log[i] !== B.R.log[i]) { selfDiff = i; break; }
    console.log(pets.join('+'), 'taps', A.R.taps, B.R.taps, 'kills', A.R.kills, B.R.kills, 'hits', A.R.hits.length, B.R.hits.length, 'pose fires', B.R.atkN);
    check(selfDiff < 0, `${pets}: this build is deterministic under the harness (two runs equal; first difference at step ${selfDiff})`);
    check(A.R.taps > 20 && A.R.hits.length > 10, `${pets}: the fight commits normals and lands hits (${A.R.taps} normals, ${A.R.hits.length} hit steps)`);
    check(firstDiff < 0, `${pets}: every step identical to v606 (monsters' hp and places, shots, pet, kills, cooldown, normals)${firstDiff >= 0 ? ' first diff at ' + firstDiff + '\n  v606: ' + A.R.log[firstDiff].slice(0, 300) + '\n  v608: ' + B.R.log[firstDiff].slice(0, 300) : ''}`);
    check(JSON.stringify(A.R.hits) === JSON.stringify(B.R.hits), `${pets}: the hit log (damage by step) equal: ${A.R.hits.length} vs ${B.R.hits.length}`);
    check(B.R.atkN === B.R.taps, `${pets}: the pose fired once per committed normal (${B.R.atkN} poses, ${B.R.taps} normals)`);
    check(!A.errors.length && !B.errors.length, `${pets}: no page errors ${JSON.stringify(B.errors.slice(0, 2))}`);
  }
  console.log(fails.length ? 'FAIL\n - ' + fails.join('\n - ') : 'PASS atkanim-hitlog');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
