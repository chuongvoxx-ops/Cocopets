// (AF-world) shared helpers for the Ancient Forest's world tests (W1): a page with the test hook, the forest entered, the world
// module reached, the pet driven by the real stick. The forest is entered by its own door (AF.game.start, 30k); the test hook has
// no AF yet, so the page is a copy of the test build with one line added before the hook (as tests/_forest-enter.js does).
// Where the build has only the world's bare composer (no 30k), a Tower floor is started through the hook and its floor
// definition is turned into a forest stage as the game is made (GAMES.dungeon.create is on the hook).
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const ROOT = path.resolve(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8');
// the core in node: the graph and its routes (the page has no AF on its hook)
const AF = vm.runInNewContext(rd('30a-forest-data.js') + '\n' + rd('30b-forest-core.js') + '\n;AF', { console });
async function open(opts) {
  opts = opts || {};
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--allow-file-access-from-files', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'].concat(opts.args || []) });
  const page = await browser.newPage({ viewport: opts.viewport || { width: 390, height: 844 }, deviceScaleFactor: process.env.SHOTS ? 2 : 1, hasTouch: true });
  if (opts.route) await opts.route(page); const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push('console: ' + m.text().slice(0, 400)); });   /* (a stage that fails to build is reported on the console, not thrown) */
  const html = path.resolve(__dirname, '..', process.env.HTML || 'test.html'), src = fs.readFileSync(html, 'utf8'), at0 = src.lastIndexOf('window.__pp = {');
  const tmp = path.join(os.tmpdir(), 'af-world-' + process.pid + '-' + Date.now() + '.html'); fs.writeFileSync(tmp, src.slice(0, at0) + 'window.__AF = typeof AF !== "undefined" ? AF : null;\n' + 'window.__afMiss = [];\n' + (opts.inject || '') + src.slice(at0));
  browser.on('disconnected', () => { try { fs.unlinkSync(tmp); } catch (e) {} });
  await page.goto('file://' + tmp, { timeout: 1500000 });
  await page.waitForFunction(() => window.__pp, null, { timeout: 60000 }); await page.waitForTimeout(300);
  await page.evaluate(o => { const P = window.__pp; P.quickStart('Bot'); if (o.god !== false) P.st.dun.god = true; P.st.energy = 100; P.st.lv10Eggs = 1; /* (no level-10 gift ceremony over the stage) */ P.st.dlv = o.lvl || 12; P.st.dun.best = Math.max(P.st.dun.best || 0, 10);
    const orig = P.GAMES.dungeon.create;
    P.GAMES.dungeon.create = api => { const F = api.def, E = window.__AF_ENTER; if (E) { window.__AF_ENTER = null; F.forest = E; F.rift = null; F.fiend = null; F.boss = false; F.band = null; F.events = false; F.biome = 'afshore'; F.liveCap = 0; F.typeShare = null; F.name = 'Ancient Forest'; F.dark = 0; } return orig(api); }; }, JSON.parse(JSON.stringify(opts)));
  const shot = async name => { await page.evaluate(() => { const w = document.getElementById('giftWrap'); if (w) w.hidden = true; }); const dir = process.env.SHOTDIR || path.resolve(__dirname, '../shots'); fs.mkdirSync(dir, { recursive: true }); await page.screenshot({ path: path.join(dir, `forest-${name}.png`) }); };
  // enter the forest (at a pad, or the survey tent), into play
  const enter = async at => { await page.evaluate(at => { const P = window.__pp, A = window.__AF; if (P.arc.open) P.closeArcade(true); P.st.energy = 100;
      if (A && A.game && !A.game.bare) A.game.start(); else { window.__AF_ENTER = at ? { start: at } : {}; P.dun.startDungeon(1); } }, at || null);
    await page.waitForFunction(() => window.__pp.arc.state === 'ready' || window.__pp.arc.state === 'play', null, { timeout: 1500000 }); await page.evaluate(() => { if (window.__pp.arc.state === 'ready') window.__pp.beginPlay(); }); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 60000 }); await page.waitForTimeout(300);
    if (at) await page.evaluate(at => { const D = window.__pp.arc.game._dbg, W = D.RIFT.made.world; W.place(D.me, at.x, at.y, at.z == null ? null : at.z); D.me.z = 0; D.cam.x = D.me.x; D.cam.y = D.me.y; }, at); };
  const leave = () => page.evaluate(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); });
  // game time run by the game's own update (no drawing between: fast and exact), n steps of 1/60 s
  const steps = n => page.evaluate(n => { const G = window.__pp.arc.game; for (let i = 0; i < n; i++) G.update(1 / 60); }, n);
  const frames = n => page.evaluate(async n => { for (let i = 0; i < n; i++) await new Promise(r => requestAnimationFrame(r)); }, n);
  const info = () => page.evaluate(() => { const D = window.__pp.arc.game._dbg, W = D.RIFT.made.world, me = D.me; return { x: me.x, y: me.y, z: me.z, afq: me.afq, fl: me.fl, hp: me.hp, mp: me.mp, ride: !!me.ride, jump: me.jump ? me.jump.kind : null, where: W.where(me.x, me.y), stats: Object.assign({}, W.stats), foothold: W.foothold(), falling: W.falling(), t: D.g.t }; });
  return { browser, page, errors, shot, enter, leave, steps, frames, info, AF };
}
// a ground route between two pads as the list of oriented centre-lines: [{ ref, rev }]
function routeRefs(a, b) { const r = AF.route(a.ix, b.ix); if (!r) return null; return r.edges.map((e, i) => ({ ref: e.ref, rev: e.a !== r.nodes[i], len: e.len, kind: e.kind })); }
/* the forest's ground packs (assets/forest), which a page opened from a file may not fetch: open({ route: packs.route, inject: packs.inject + ... }) */
const packs = { inject: 'window.__FOREST_DIR = "http://forest.test/"; ', route: page => page.route('http://forest.test/**', r => { const f = path.join(ROOT, 'assets/forest', path.basename(decodeURIComponent(new URL(r.request().url()).pathname))), h = { 'access-control-allow-origin': '*' }; return fs.existsSync(f) ? r.fulfill({ status: 200, headers: Object.assign({ 'content-type': f.endsWith('.json') ? 'application/json' : 'application/octet-stream' }, h), body: fs.readFileSync(f) }) : r.fulfill({ status: 404, headers: h, body: '' }); }) };
module.exports = { open, AF, routeRefs, packs };
