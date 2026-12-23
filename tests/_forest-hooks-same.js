// (AF-hooks) The engine with the forest's hooks plays every other mode exactly as the engine without them.
// usage: A=/abs/before/test.html B=/abs/after/test.html node tests/_forest-hooks-same.js     (through the shared lock: slot.sh)
// Two test builds (A: the commit before `AF-hooks:`, B: with it; `python3 src/build.py --test-only`). On each, the same stages
// are made from the same seed with the page's Math.random replaced by a seeded generator, the page's own frame loop is stopped,
// and the game's update is stepped a few thousand times under the same scripted stick, taps, Strongs, dodges, hops and Ults
// (no drawing: a draw rolls dice of its own). The whole fight's state is then hashed: the pet, every monster (kind, place,
// health, roused, dead), the counts of shots, zones, pickups, the kills, coins and combo. A is run twice first: the harness
// itself must be repeatable. Then B must give A's hashes at every checkpoint, for a Tower floor, a Rift fight and a gate.
// What it covers: moveEnt / blocked / blockT / los / buildFlow, updMon and updBoss, hitMon / hitArea / hurtPet, nearestMon,
// pickups, the hop and the jump attacks' landings, makeBoss (the floor's boss is woken), keys.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const A = process.env.A, B = process.env.B, STEPS = +process.env.STEPS || 3000;
if (!A || !B) { console.log('usage: A=/abs/before.html B=/abs/after.html node tests/_forest-hooks-same.js'); process.exit(2); }
const SCEN = [['tower', 7], ['rift', 'belfry', 0], ['gate', 'belfry']];
async function play(browser, file, sc) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true }); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('file://' + file, { timeout: 600000 }); await page.waitForFunction(() => window.__pp, null, { timeout: 600000 }); await page.waitForTimeout(300);
  await page.evaluate(sc => { const P = window.__pp, rnd = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    window.__seed = n => { Math.random = rnd(n); };
    window.__seed(4242); P.quickStart('Bot');   /* (the pet itself is rolled: the same pet every run) */ P.st.dun.god = true; P.st.energy = 100; P.st.lv10Eggs = 1; P.st.dlv = 30; P.st.dun.best = 120; P.riftState().seals.belfry = 1; window.__SP_OFF = 1;
    const c0 = P.GAMES.dungeon.create; P.GAMES.dungeon.create = api => { api.def.seed = 90210; window.__seed(1234); return c0(api); };   /* the stage is made from one seed and one stream of dice */
    if (sc[0] === 'tower') P.dun.startDungeon(sc[1]); else { P.openMap(); P.dun.setMapTab('rift', true); if (sc[0] === 'gate') P.startGate(sc[1]); else P.startRift(sc[1], sc[2]); } }, sc);
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 900000 });
  const r = await page.evaluate(STEPS => { const P = window.__pp, arc = P.arc, G = arc.game, D = G._dbg, me = D.me, st = D.stick, out = [];
    cancelAnimationFrame(arc.raf); arc.state = 'play'; document.getElementById('arcReady').hidden = true; if (G.start) G.start(); window.__seed(777);   /* the page's own loop stopped: only these steps move the game */
    const hash = () => { let h = 2166136261 >>> 0; const add = v => { const s = typeof v === 'number' ? (Math.round(v * 1000) / 1000).toString() : String(v); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } };
      add(me.x); add(me.y); add(me.hp); add(me.mp); add(me.z || 0); add(D.g.t); add(D.g.kills); add(D.g.coins); add(D.g.combo); add(D.g.xp); add(D.shots.length); add(D.eshots.length); add(D.zones.length); add(D.picks.length); add(D.mons.length);
      for (const m of D.mons) { add(m.type); add(m.x); add(m.y); add(m.hp); add(m.dead ? 1 : 0); add(m.aggro ? 1 : 0); add(m.act || ''); } return h.toString(16); };
    Object.assign(st, { id: 5, ox: 0, oy: 0, x: 0, y: 0, t0: 0, far: 99 });
    for (let i = 0; i < STEPS; i++) { const a = Math.floor(i / 90) * 2.399; st.x = Math.cos(a) * 46; st.y = Math.sin(a) * 46;
      if (i % 10 === 0) G.key('tap', true); if (i % 200 === 60) G.key('ab1', true); if (i % 150 === 100) G.key('dodge', true); if (i % 170 === 30) G.key('jump', true); if (i % 170 === 45) G.key('jump', true); if (i % 510 === 52) G.key('jump', true); if (i % 600 === 400) G.key('ab2', true);
      if (i === 1200 && D.wakeBoss && !D.F.rift) D.wakeBoss();
      G.update(1 / 60); if (i % 500 === 499) out.push(hash()); }
    return { hashes: out, kills: D.g.kills, mons: D.mons.length, alive: D.mons.filter(m => !m.dead).length, x: me.x, y: me.y, hp: me.hp, t: D.g.t, boss: !!D.g.boss, hops: (window.__pp.JUMP && 0) }; }, STEPS);
  await page.close(); return Object.assign(r, { errs });
}
(async () => { const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let fails = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) fails++; };
  for (const sc of SCEN) { const name = sc.join(' '), a1 = await play(browser, A, sc), a2 = await play(browser, A, sc), b = await play(browser, B, sc);
    const same = (p, q) => p.hashes.join() === q.hashes.join(), first = (p, q) => p.hashes.findIndex((h, i) => h !== q.hashes[i]);
    console.log(`  ${name}: ${STEPS} steps, ${a1.kills} kills, ${a1.alive} of ${a1.mons} monsters left, boss ${a1.boss}; A ${a1.hashes.join(' ')}`);
    const rep = same(a1, a2); ok(rep, `${name}: the harness repeats itself on A${rep ? '' : ' (first difference at checkpoint ' + first(a1, a2) + ': the comparison below proves nothing)'}`);
    ok(same(a1, b), `${name}: B (with the hooks) reaches A's state at all ${a1.hashes.length} checkpoints${same(a1, b) ? '' : ' (first difference at checkpoint ' + first(a1, b) + '; B ' + b.hashes.join(' ') + ')'}`);
    ok(a1.errs.length + a2.errs.length + b.errs.length === 0, `${name}: no page errors ${a1.errs.concat(a2.errs, b.errs).slice(0, 2).join(' | ')}`); }
  await browser.close(); console.log(fails ? `${fails} FAILED` : 'ALL OK'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL (threw)', e.message.split('\n').slice(0, 3).join(' | ')); process.exit(2); });
