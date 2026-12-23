// (AF-stage) Ancient Forest: the old-save fixtures. Run ONCE against a build of the game from before the forest (v628,
// main ebe9036: `git archive ebe9036 src`, `python3 src/build.py --test-only /abs/test-v628.html`):
//   HTML=/abs/test-v628.html /home/claude/work/slot.sh node tests/_forest-fixture-make.js
// It plays no stage: it makes four saves with the game's own functions (a new game; a few hours in; a finished account;
// a version-1 save from 2025), lets that build load each one (sanitize) and write it back (what the game itself would have
// on disk), and keeps for each the save (`raw`) and, as a string, exactly what that build makes of it on loading
// (`loaded`; `loaded2` is what it makes of that again), with Math.random and Date.now pinned so two loads are the same bytes. tests/_forest-save-fixture.js then
// loads the same `raw` in the build under test and compares key by key. The fixtures are kept (tests/fixtures/); this file
// is how they were made.
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const path = require('path'), fs = require('fs');
const OUT = path.resolve(__dirname, 'fixtures');
/* runs in the page: a load with the dice and the clock pinned */
const PINNED = `(raw) => { const P = window.__pp, R0 = Math.random, N0 = Date.now; let s = 0x2F6E2B1; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; Date.now = () => 1766400000000;
  try { const out = P.sanitize(JSON.parse(JSON.stringify(raw))); return out ? JSON.stringify(out) : null; } finally { Math.random = R0; Date.now = N0; } }`;
module.exports = { PINNED };
if (require.main === module) (async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(process.env.HTML)); await p.waitForFunction(() => window.__pp); await p.waitForTimeout(2500);
  const saves = await p.evaluate(() => {
    const P = window.__pp, out = {}, norm = () => JSON.parse(JSON.stringify(P.sanitize(P.serialize())));
    const pet = (name, lv, stage) => { const g = P.makeGenome(), f = P.newPetFields(name, g); f.rarity = P.rarityOf(g.form); f.dlv = lv; f.stage = stage || 1; f.ageH = 5 + lv; f.meals = lv * 2; return f; };
    const accs = (n, lv) => { const l = []; for (let i = 0; i < n; i++) l.push(P.acc.rollAccessory(lv)); P.acc.accBank(l); };
    const wep = (u, d, k, m, src) => ({ u, d, k, m, lk: 0, src, at: 1766000000000, nw: 0 });
    /* 1: a new game, as quickStart leaves it */
    P.quickStart('Pip'); out.new = norm();
    /* 2: a few hours in: the Tower to floor 23, three more pets and a party, the first rifts, gems, cards, a bag */
    P.quickStart('Mochi'); let s = P.st;
    Object.assign(s, { coins: 18450, pearls: 64, crystals: 730, fusionStones: 2, fuseRolls: 3, summons: 14, dlv: 31, dxp: 420, stage: 3, xp: 5200, ageH: 96, meals: 51, pats: 120, streak: 4, bestStreak: 6, energy: 71, food: 55, joy: 83, welcome: 1, pity10: 4 });
    s.others.push(pet('Bo', 24, 2), pet('Cy', 28, 3), pet('Dee', 9, 1)); s.party = [s.others[0].uid, s.others[1].uid];
    Object.assign(s.dun, { best: 23, runs: 61, kills: 2210, boxes: 7, pity: 3, tab: 'dungeon' }); s.dun.seen = { slime: 300, bat: 120, wisp: 44 }; s.dun.grades = { 1: 4, 2: 3, 10: 2, 20: 1 };
    s.rift.seals = { caldera: 1, belfry: 1 }; s.rift.prog = { garden: 3 }; s.rift.gates = { caldera: 1 };
    s.gems = { quartz: 3, amethyst: 1, citrine: 2 }; P.dun.CARD_IDS.slice(0, 9).forEach((id, i) => { s.cards[id] = 1 + (i % 3); });
    s.pantry = { apple: 6, cake: 2 }; accs(14, 20); s.wmats = { iron: 12, moon: 3 }; s.weps = [wep('wmid01', 'BS07', 2, 'edge', 'summon'), wep('wmid02', 'CL06', 0, 'edge', 'boss')]; s.wpity = 6; s.wpPulls = 11;
    s.animas.have = { [P.ANIMA_ORDER[0]]: 1 }; s.animas.eq = P.ANIMA_ORDER[0]; s.tips = { dodge: true, team: true }; s.scrap = 40; s.blank = 1; s.login = { m: '2026-12', n: 9, last: '2026-12-21', seen: '2026-12-21' };
    out.mid = norm();
    /* 3: a finished account: the Tower's top, every rift sealed, R'lyeh raised, thirty pets, the settings changed */
    P.quickStart('Atlas'); s = P.st;
    Object.assign(s, { coins: 9876543, pearls: 4210, crystals: 15500, fusionStones: 37, fuseRolls: 212, summons: 480, dlv: 200, dxp: 0, stage: 7, xp: 9e5, ageH: 2100, meals: 1900, pats: 4000, kicks: 300, streak: 41, bestStreak: 88, energy: 12, food: 31, joy: 64, clean: 40, pity10: 7, lv10Eggs: 1, sound: false, lowFx: true, retro: false, fast: false, fps: false, gq: 'perf', fpsD: true, bellMute: true, dev: true, twinGuaranteeUsed: 1, twinIntro: 2 });
    for (let i = 0; i < 29; i++) s.others.push(pet('P' + i, 40 + i * 5, 1 + (i % 7))); s.party = [s.others[3].uid, s.others[11].uid, s.others[20].uid];
    Object.assign(s.dun, { best: 120, runs: 2300, kills: 190000, boxes: 310, pity: 0, god: false, tab: 'rift' }); for (let n = 1; n <= 120; n++) s.dun.grades[n] = 1 + (n % 4); s.dun.seen = { slime: 9000, bat: 4000, wisp: 2100, golem: 800, afbrinebuck: 3 };
    P.RIFT_PLAN.forEach(r => { if (!r.final) { s.rift.seals[r.id] = 1; if (r.gate) s.rift.gates[r.id] = 1; s.rift.prog[r.id] = 0; } }); s.rift.rlyeh = 1; s.rift.gaia = 1; s.rift.replay = { garden: 4, moon: 2 }; s.rift.r13 = { run: 12, die: 4, done: 'fl', fk: 12, paid: 'FL', back: 1 }; s.rift.bel = { e_1: 3, w_2: 1 }; s.rift.hall = { belfry: { sel: 'E', earn: 'EW', carry: 'N', dep: 'E', door: 1 } };
    s.gems = { quartz: 40, amethyst: 31, citrine: 22, emerald: 18, sapphire: 9, starstone: 14 }; P.dun.CARD_IDS.forEach((id, i) => { s.cards[id] = 1 + (i % 5); });
    s.pantry = { apple: 120, cake: 40, ambrosia: 3 }; accs(120, 110); s.wmats = { iron: 400, moon: 210, sky: 90, ember: 44, star: 12 };
    s.weps = ['BS07', 'CL06', 'DD08', 'SP09', 'SA09', 'BS01', 'CL02', 'DD03', 'SP04', 'SA05'].map((d, i) => wep('wlate' + String(i).padStart(2, '0'), d, i % 11, ['edge', 'edge', 'edge'][i % 3], i % 2 ? 'summon' : 'boss')); s.wpity = 31; s.wpPulls = 260; s.wep = 'wlate00'; s.others[3].wep = 'wlate01';
    s.wpHist = s.weps.slice(0, 4).map(w => ({ d: w.d, m: 'edge', at: 1766000000000 })); s.wpLast = { tx: 'tx-abc-1', u: ['wlate00'], sure: 1 };
    P.ANIMA_ORDER.forEach((id, i) => { s.animas.have[id] = 1 + (i % 3); s.animas.seen[id] = true; }); s.animas.eq = P.ANIMA_ORDER[2]; s.animas.res = P.ANIMA_ORDER[5];
    s.payTx = [{ id: 'mock:1766000000:a1', p: 'c500', at: 1766000000000, m: 1 }, { id: 'mock:1766000300:b2', p: 's10', at: 1766000300000, m: 1 }]; s.scrap = 5120; s.blank = 14; s.megaBlank = 3;
    s.tips = { dodge: true, team: true, anima: true, rift: true }; s.login = { m: '2026-12', n: 22, last: '2026-12-22', seen: '2026-12-22' }; s.town = { x: 812, y: 640, walked: true }; s.houseGone = { rooms: 6, coins: 4200, pearls: 30, pieces: 51, crops: 4, at: 1766200000000, told: 1 };
    out.late = norm();
    /* 4: a version-1 save (one pet, the 2025 format): migrated by the game's own migrateV1 */
    out.v1 = { name: 'Biscuit', hatchedAt: 1735700000000, savedAt: 1736000000000, coat: 'peach', growth: 60, food: 72, joy: 55, energy: 80, ageH: 61, meals: 44, pats: 130, kicks: 12, streak: 3, bestStreak: 9, lastFedDay: '2025-01-04', asleep: false, lightsOff: false, sound: true };
    return out;
  });
  fs.mkdirSync(OUT, { recursive: true });
  for (const k of Object.keys(saves)) { const raw = saves[k], loaded = await p.evaluate('(' + PINNED + ')(' + JSON.stringify(raw) + ')'), again = await p.evaluate('(' + PINNED + ')(' + JSON.stringify(raw) + ')');
    if (!loaded || loaded !== again) { console.log('FAIL', k, loaded ? 'two loads differ' : 'did not load'); process.exitCode = 1; continue; }
    /* (and what it makes of its own output: a version-1 save reaches its fixed point on the second load, the others are on it already) */
    const loaded2 = await p.evaluate('(' + PINNED + ')(' + loaded + ')'), loaded3 = await p.evaluate('(' + PINNED + ')(' + loaded2 + ')'); if (loaded3 !== loaded2) { console.log('FAIL', k, 'no fixed point by the second load'); process.exitCode = 1; }
    const L = JSON.parse(loaded); fs.writeFileSync(path.join(OUT, 'af-save-v628-' + k + '.json'), JSON.stringify({ made: 'v628 ebe9036', what: k, raw, loaded, loaded2 }) + '\n');
    console.log(k, 'raw', JSON.stringify(raw).length, 'bytes; loaded', loaded.length, 'bytes;', Object.keys(L).length, 'keys;', 1 + (L.others || []).length, 'pets; af in it:', 'af' in L); }
  console.log(errs.length ? 'page errors: ' + errs.slice(0, 3).join(' | ') : 'no page errors'); await b.close();
})();
