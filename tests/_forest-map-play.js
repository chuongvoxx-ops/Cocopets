// (AF-pass1, W7) Ancient Forest: the minimap, the big map and the interact button IN PLAY, on a phone-sized touch screen
// and on a desktop.   HTML=/abs/test.html SHOTDIR=/abs/dir /home/claude/work/slot.sh node tests/_forest-map-play.js [phone|desktop|both]
//  1 the stage carries the map module; the minimap is drawn by it (top right, over play).
//  2 the interact button: shown only while something is offered; measured clear of Jump (where the engine drew it), Switch
//    and the rest; a touch on it acts and neither attacks nor hops; G acts; Space hops and does not act; a touch on Jump
//    hops and does not act; a controller's X acts.
//  3 the big map: a touch on the minimap opens it (no attack); the stage is held with no pause panel; every tap target is
//    44 CSS px or more; taps, a drag, a pinch and the wheel move the map and NOTHING reaches the game (its down / move /
//    up / key are counted: zero; no attack, hop, interact or step); a tap on a district is its view; Back closes one
//    layer (the district, then the map) and play resumes with the keys and the stick working; Esc closes one layer and
//    opens the pause panel only when no layer is left; M and a controller (Y opens, B backs, the stick pans).
//  4 the hunt on the maps, from the real director in the stage: patrol marks; the forced flight (a trail head that goes on
//    moving while the map is open); the clash (two heads and a crown); the search glow after the yield.
//  5 costs: making the picture, a minimap draw, a reading of the marks, a redraw of the still layer, a frame of marks; the
//    pictures' pixels. Captures for the eye.
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const path = require('path'), fs = require('fs'), os = require('os');
let bad = 0, n = 0; const RES = {};
const ok = (c, m, x) => { n++; console.log((c ? 'ok   ' : 'FAIL ') + m + (x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 360))); if (!c) bad++; return !!c; };
const SHOTDIR = process.env.SHOTDIR || path.resolve(__dirname, '../shots'); fs.mkdirSync(SHOTDIR, { recursive: true });
const WHICH = process.argv[2] || 'both';
(async () => {
  const html = path.resolve(process.env.HTML || path.resolve(__dirname, '..', 'test.html')), src = fs.readFileSync(html, 'utf8'), at = src.lastIndexOf('window.__pp = {');
  const tmp = path.join(os.tmpdir(), 'af-map-' + process.pid + '.html'); fs.writeFileSync(tmp, src.slice(0, at) + 'window.__AF = typeof AF !== "undefined" ? AF : null; window.__JUMP = typeof JUMP !== "undefined" ? JUMP : null; window.__AFM = typeof AF_MAP !== "undefined" ? AF_MAP : null; window.__AFH = typeof AF_HUD !== "undefined" ? AF_HUD : null;\n' + src.slice(at));
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required'] });
  async function session(name, vp, touch) {
    console.log(`\n===== ${name} ${vp.width} x ${vp.height}${touch ? ' touch' : ''} =====`);
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 2, hasTouch: touch, isMobile: false });
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' ')));
    const warns = []; p.on('console', m => { if (/AF /.test(m.text()) && (m.type() === 'warning' || m.type() === 'error')) warns.push(m.text().slice(0, 240)); });
    await p.addInitScript(() => { window.__pad = null; try { navigator.getGamepads = () => (window.__pad ? [window.__pad] : []); } catch (e) {} });
    await p.goto('file://' + tmp); await p.waitForFunction(() => window.__pp, null, { timeout: 120000 }); await p.waitForTimeout(1200);
    const E = (f, a) => p.evaluate(f, a), frames = k => p.evaluate(async k => { for (let i = 0; i < k; i++) await new Promise(r => requestAnimationFrame(r)); }, k);
    const shot = async (nm, clip) => { await E(() => { const w = document.getElementById('giftWrap'); if (w) w.hidden = true; }); const f = path.join(SHOTDIR, `af-map-${name}-${nm}.png`); await p.screenshot(clip ? { path: f, clip } : { path: f }); return f; };
    await E(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.lv10Eggs = 1; P.st.dlv = 14; });
    ok(await E(() => !!window.__AF && !!window.__AFM && !!window.__AFH && window.__AF.has('map')), 'the build carries the map module');
    const t0 = Date.now(); await E(() => window.__AF.game.start());
    await p.waitForFunction(() => { const s = window.__pp.arc.state; return s === 'ready' || s === 'play'; }, null, { timeout: 600000 });
    if (await E(() => window.__pp.arc.state === 'ready')) await E(() => window.__pp.beginPlay());
    await p.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 60000 }); await p.waitForFunction(() => !(window.__pp.arc.game._dbg.g.intro > 0), null, { timeout: 120000 }).catch(() => {}); await frames(20); RES[name + '.startS'] = Math.round((Date.now() - t0) / 100) / 10;
    /* the forest clock on a hand the test can push forward (world time: the director's timers come due without waiting them out) */
    await E(() => { const A = window.__AF; window.__off = 0; if (A.clock.src) A.clock.src({ wall: () => Date.now() + window.__off, perf: () => performance.now() + window.__off }); });
    const cr = await E(() => { const r = document.getElementById('arcCanvas').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    const G = () => E(() => { const P = window.__pp, d = P.arc.game._dbg, J = window.__JUMP, mp = d.RIFT.made.map, g = d.g, me = d.me; return { t: g.t, x: me.x, y: me.y, hops: J.stats.hops, tap: g.tapScreen ? 1 : 0, acts: window.__acts | 0, jump: !!me.jump, dodge: !!me.dodge, paused: P.arc.paused, state: P.arc.state, panel: !document.getElementById('arcPanel').hidden, open: mp.isOpen(), view: mp.view(), calls: window.__calls ? Object.assign({}, window.__calls) : null, keys: Object.keys(P.arc.keys).filter(k => P.arc.keys[k]) }; });
    const tap = async (x, y) => { if (touch) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await frames(3); };

    /* ---- 1 the module and the minimap ---- */
    const s1 = await E(() => { const d = window.__pp.arc.game._dbg, R = d.RIFT; return { names: R.names, mini: typeof R.mini === 'function' && R.mini === R.made.map.engine.mini, box: R.made.map.miniBox(), marks: R.made.map.marks(), W: window.__pp.arc.W, H: window.__pp.arc.H }; });
    ok(s1.names.includes('map') && s1.mini, 'the stage carries the map; the engine\'s minimap hook is the map\'s', s1.names);
    ok(s1.box.w >= 96 && s1.box.h >= 96 && s1.box.x + s1.box.w <= s1.W + 0.5, 'the minimap\'s tap target: ' + s1.box.w + ' x ' + s1.box.h + ' px, top right', s1.box);
    ok(s1.marks.ore === 144 && s1.marks.bosses.length === 3 && /^\d+ m$/.test(s1.marks.height.text), 'it reads the 144 seams, three bosses and the pet\'s height', [s1.marks.bosses.map(q => q.kind), s1.marks.height]);
    await frames(10); await shot('play'); await shot('minimap', { x: cr.x + s1.box.x - 4, y: cr.y, width: s1.box.w + 8, height: s1.box.h + 8 });
    const px = await E(box => { const cv = document.getElementById('arcCanvas'), k = cv.width / cv.getBoundingClientRect().width, c = cv.getContext('2d'), im = c.getImageData(Math.round((box.x + 12) * k), Math.round(14 * k), Math.round(72 * k), Math.round(72 * k)).data, seen = new Set(); for (let i = 0; i < im.length; i += 16) seen.add((im[i] >> 4) + ',' + (im[i + 1] >> 4) + ',' + (im[i + 2] >> 4)); return seen.size; }, s1.box);
    ok(px >= 4, 'the minimap shows ground of several colours and marks (' + px + ' distinct tones)');

    /* ---- 2 the interact button ---- */
    /* the real one first: a visit begins inside the survey tent's camp, whose way in is an offer (30k2) */
    { const cp = await E(() => { const mp = window.__pp.arc.game._dbg.RIFT.made.map; return { b: mp.hud.btn(), cur: mp.hud.current() }; }); ok(cp.b.shown && cp.cur && cp.cur.label === 'CAMP', 'at the survey tent the button is the camp\'s own offer', cp.cur); await shot('camp');
      await tap(cr.x + cp.b.x, cr.y + cp.b.y); const q = await G(); ok(q.paused && q.panel && q.hops === 0, 'a touch on it opens the camp\'s panel, and does not hop'); await E(() => window.__pp.togglePause(false)); await frames(3); }
    /* then away from the camp, on a pad with nothing on it to offer */
    await E(() => { const d = window.__pp.arc.game._dbg, W = d.RIFT.made.world, q = window.__AF.pad(1, 'K'); W.place(d.me, q.x, q.y, q.z); d.cam.x = d.me.x; d.cam.y = d.me.y; }); await frames(6);
    await E(() => { const mp = window.__pp.arc.game._dbg.RIFT.made.map; window.__acts = 0; window.__can = false; window.__off1 = mp.hud.offer({ id: 't-ore', kind: 'mine', can: () => window.__can, act: () => { window.__acts++; } }); window.__pp.arc.game._dbg.g.tapScreen = null; });
    await frames(4); const b0 = await E(() => window.__pp.arc.game._dbg.RIFT.made.map.hud.btn()); ok(b0.shown === false, 'nothing offered: no interact button');
    await E(() => { window.__can = { d: 0.6, at: { x: window.__pp.arc.game._dbg.me.x + 1, y: window.__pp.arc.game._dbg.me.y } }; }); await frames(6);
    const bt = await E(() => { const d = window.__pp.arc.game._dbg, mp = d.RIFT.made.map, J = window.__JUMP, H = window.__AFH; return { b: mp.hud.btn(), cur: mp.hud.current(), jump: J.btn || null, sw: d.btnSw(), cl: H.cluster(window.__pp.arc.W, window.__pp.arc.H), W: window.__pp.arc.W, H: window.__pp.arc.H }; });
    ok(bt.b.shown && bt.cur && bt.cur.label === 'MINE', 'something offered: the button says MINE', bt.cur);
    ok(bt.b.r * 2 >= 44, 'its target is ' + bt.b.r * 2 + ' px across');
    const gap = (o) => Math.hypot(bt.b.x - o.x, bt.b.y - o.y) - bt.b.r - o.r;
    if (ok(!!bt.jump, 'the engine drew its Jump button', bt.jump)) { ok(gap(bt.jump) >= 6, 'clear of Jump where the engine drew it: ' + gap(bt.jump).toFixed(0) + ' px between the rims; centres ' + Math.hypot(bt.b.x - bt.jump.x, bt.b.y - bt.jump.y).toFixed(0) + ' px apart'); ok(bt.cl.some(o => o.k === 'jump' && Math.hypot(o.x - bt.jump.x, o.y - bt.jump.y) < 1.5) , 'the engine\'s Jump is where the layout table says', bt.jump); }
    ok(gap(bt.sw) >= 6 && Math.hypot(bt.sw.x - bt.cl.find(o => o.k === 'switch').x, bt.sw.y - bt.cl.find(o => o.k === 'switch').y) < 0.5, 'clear of Switch (the engine\'s own place for it, which is the table\'s): ' + gap(bt.sw).toFixed(0) + ' px');
    ok(bt.cl.every(o => gap(o) >= 6 - 1e-6), 'clear of every button of the cluster', Math.min(...bt.cl.map(gap)).toFixed(1));
    await shot('interact');
    let a = await G(); await tap(cr.x + bt.b.x, cr.y + bt.b.y); let z = await G();
    ok(z.acts === a.acts + 1 && z.hops === a.hops && z.tap === 0 && !z.jump, 'a touch on it acts once: no hop, no attack', [z.acts, z.hops, z.tap]);
    await p.keyboard.press('g'); await frames(3); a = z; z = await G(); ok(z.acts === a.acts + 1 && z.hops === a.hops && !z.jump, 'G acts: no hop');
    await p.keyboard.press(' '); await frames(3); a = z; z = await G(); ok(z.hops === a.hops + 1 && z.acts === a.acts, 'Space hops and does not act (Mine never takes Jump\'s press)', [z.hops, z.acts]);
    await p.waitForFunction(() => !window.__pp.arc.game._dbg.me.jump, null, { timeout: 30000 }); await frames(3);
    if (bt.jump) { a = await G(); await tap(cr.x + bt.jump.x, cr.y + bt.jump.y); z = await G(); ok(z.hops === a.hops + 1 && z.acts === a.acts, 'a touch on Jump hops and does not act', [z.hops, z.acts]); await p.waitForFunction(() => !window.__pp.arc.game._dbg.me.jump, null, { timeout: 30000 }); }
    /* a controller's X */
    await E(() => { window.__pad = { connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }; window.dispatchEvent(new Event('gamepadconnected')); }); await frames(3);
    a = await G(); await E(() => { window.__pad.buttons[2].pressed = true; }); await frames(4); await E(() => { window.__pad.buttons[2].pressed = false; }); await frames(4); z = await G(); ok(z.acts === a.acts + 1 && z.hops === a.hops, 'a controller\'s X acts, once a push', [a.acts, z.acts]);
    await E(() => { window.__can = false; }); await frames(4); ok((await E(() => window.__pp.arc.game._dbg.RIFT.made.map.hud.btn().shown)) === false, 'the offer gone: the button gone');

    /* ---- 4a the hunt placed (the brief's three) ---- */
    const ids = await E(() => { const mp = window.__pp.arc.game._dbg.RIFT.made, H = mp.hunt; const r = H.force({ seed: 11, place: [{ sp: 'thornwake', d: 1, calm: 1e9 }, { sp: 'nacrecoil', d: 5, calm: 1e9 }, { sp: 'orivane', d: 11, calm: 1e9 }] }); mp.map.refresh(); return r.ids; });
    let mk = await E(() => window.__pp.arc.game._dbg.RIFT.made.map.marks()); ok(ids.length === 3 && mk.bosses.length === 3 && mk.bosses.every(q => q.kind === 'arena'), 'three patrols on the map', mk.bosses.map(q => [q.name, q.kind, q.d]));

    /* ---- 3 the big map ---- */
    await E(() => { const P = window.__pp, gm = P.arc.game; P.arc.game._dbg.g.tapScreen = null; window.__calls = { down: 0, move: 0, up: 0, key: 0 }; for (const k of ['down', 'move', 'up', 'key']) { const f = gm[k]; gm[k] = function () { window.__calls[k]++; return f.apply(this, arguments); }; } });
    a = await G(); await tap(cr.x + s1.box.x + s1.box.w / 2, cr.y + s1.box.y + s1.box.h / 2); await frames(4); z = await G();
    ok(z.open && z.paused && !z.panel && z.tap === 0 && z.hops === a.hops, 'a touch on the minimap opens the map: the stage held, no pause panel, no attack', [z.open, z.paused, z.panel, z.tap]);
    ok(z.view.layers.length === 1 && z.view.v && Math.abs(z.view.v.s - (await E(() => { const v = window.__pp.arc.game._dbg.RIFT.made.map.view(); return window.__AFM.sMin(v.vw, v.vh); }))) < 1e-6, 'it shows the whole region', z.view);
    const opened = z; await E(() => { window.__calls = { down: 0, move: 0, up: 0, key: 0 }; });   /* (the opening touch itself went through the game's down, which is how it opened: counted from here) */
    const dom = await E(() => { const el = document.getElementById('afMap'), r = el.getBoundingClientRect(), ar = document.getElementById('arcade').getBoundingClientRect(), btns = Array.from(el.querySelectorAll('button')).map(q => { const b = q.getBoundingClientRect(); return { id: q.id, w: b.width, h: b.height, label: q.getAttribute('aria-label') || q.textContent, x: b.left, y: b.top }; }); const cv = document.getElementById('afMapCanvas').getBoundingClientRect(); return { cover: Math.abs(r.width - ar.width) < 1 && Math.abs(r.height - ar.height) < 1, btns, cv: { x: cv.left, y: cv.top, w: cv.width, h: cv.height }, title: document.getElementById('afMapTitle').textContent, sub: document.getElementById('afMapSub').textContent, height: document.getElementById('afMapHeight').textContent, focus: document.activeElement && document.activeElement.id, role: el.getAttribute('role') }; });
    ok(dom.cover && dom.role === 'dialog', 'the sheet covers the whole stage'); ok(dom.btns.length >= 6 && dom.btns.every(q => q.w >= 44 && q.h >= 44 && q.label), 'every button on it is 44 px or more and named', dom.btns.map(q => `${q.label} ${Math.round(q.w)}x${Math.round(q.h)}`));
    ok(/\d+ m/.test(dom.height) && dom.title === 'Ancient Forest', 'the bar shows the pet\'s height: "' + dom.height + '"', dom.sub);
    await frames(6); await shot('map-region');
    /* taps all over (also where Jump, Dodge, the Ult, the interact button and the stick lie underneath), a drag, a pinch, the wheel */
    const V = dom.cv, under = [[cr.x + bt.b.x, cr.y + bt.b.y], bt.jump ? [cr.x + bt.jump.x, cr.y + bt.jump.y] : [cr.x + s1.W - 40, cr.y + s1.H - 300], [cr.x + s1.W - 60, cr.y + s1.H - 100], [cr.x + 72, cr.y + s1.H - 122], [cr.x + s1.W - 37, cr.y + s1.H - 218]];
    await E(() => { window.__can = 0.5; });   /* (an offer live under the sheet: it must not be pressed) */
    for (const q of under) { if (q[1] > V.y + 4 && q[1] < V.y + V.h - 4) await tap(q[0], q[1]); }
    for (let i = 0; i < 6; i++) await tap(V.x + V.w * (0.15 + 0.14 * i), V.y + V.h * (0.2 + 0.1 * i));
    await E(() => window.__pp.arc.game._dbg.RIFT.made.map.whole()); await frames(30);
    const cdp = await ctx.newCDPSession(p), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, i) => ({ x: q[0], y: q[1], id: i + 1 })) });
    const mid = [V.x + V.w / 2, V.y + V.h / 2]; let v0 = (await G()).view.v;
    if (touch) { await T('touchStart', [[mid[0] - 30, mid[1]], [mid[0] + 30, mid[1]]]); for (let i = 1; i <= 8; i++) { await T('touchMove', [[mid[0] - 30 - i * 10, mid[1]], [mid[0] + 30 + i * 10, mid[1]]]); await frames(1); } await T('touchEnd', []); await frames(3);
      let v1 = (await G()).view.v; ok(v1.s > v0.s * 2.5, 'a pinch zooms in (' + (v1.s / v0.s).toFixed(2) + ' x)', [v0.s, v1.s]); v0 = v1;
      await T('touchStart', [[mid[0], mid[1]]]); for (let i = 1; i <= 8; i++) { await T('touchMove', [[mid[0] - i * 12, mid[1] - i * 6]]); await frames(1); } await T('touchEnd', []); await frames(3);
      v1 = (await G()).view.v; ok(Math.abs((v1.cx - v0.cx) * v0.s - 96) < 8 && Math.abs((v1.cy - v0.cy) * v0.s - 48) < 8 && Math.abs(v1.s - v0.s) < 1e-9, 'a drag moves the map with the finger', [(v1.cx - v0.cx) * v0.s, (v1.cy - v0.cy) * v0.s]); v0 = v1; }
    else { await p.mouse.move(mid[0], mid[1]); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(mid[0] - i * 12, mid[1] - i * 6); await frames(1); } await p.mouse.up(); await frames(3); const v1 = (await G()).view.v; ok(Math.abs(v1.s - v0.s) < 1e-9, 'a drag with the mouse does not zoom'); v0 = v1; }
    await p.mouse.move(mid[0], mid[1]); await p.mouse.wheel(0, -300); await frames(4); let v2 = (await G()).view.v; ok(v2.s > v0.s * 1.3, 'the wheel zooms in (' + (v2.s / v0.s).toFixed(2) + ' x)');
    if (!touch) { for (let i = 0; i < 3; i++) { await p.mouse.wheel(0, -300); await frames(2); } v2 = (await G()).view.v;   /* (until the region is wider than the window: before that it is held in the middle) */ const w0 = v2; await p.mouse.down(); for (let i = 1; i <= 6; i++) { await p.mouse.move(mid[0] - i * 10, mid[1]); await frames(1); } await p.mouse.up(); await frames(3); v2 = (await G()).view.v; ok((v2.cx - w0.cx) * w0.s > 40, 'a mouse drag pans a zoomed map', (v2.cx - w0.cx) * w0.s); }
    await p.mouse.wheel(0, 3000); await frames(6); await p.mouse.wheel(0, 3000); await frames(6);
    z = await G(); ok(z.open && z.calls.down === 0 && z.calls.move === 0 && z.calls.up === 0 && z.calls.key === 0, 'nothing touched on the map reached the game (down / move / up / key: ' + JSON.stringify(z.calls) + ')');
    ok(z.acts === opened.acts && z.hops === opened.hops && z.tap === 0 && !z.jump && !z.dodge && Math.abs(z.x - opened.x) < 1e-9 && Math.abs(z.y - opened.y) < 1e-9 && z.t === opened.t, 'no attack, no mining, no hop, no step, and the stage\'s clock stood still', [z.acts, z.hops, z.tap, z.t - opened.t]);
    /* a district's view; Back, layer by layer */
    await E(() => window.__pp.arc.game._dbg.RIFT.made.map.whole()); await frames(30);
    const pt5 = await E(() => { const mp = window.__pp.arc.game._dbg.RIFT.made.map, v = mp.view(), z5 = window.__AF.district(5); return window.__AFM.toScreen(v.v, v.vw, v.vh, z5.centre[0], z5.centre[1] + 20); });
    const whole0 = (await G()).view.v; await tap(V.x + pt5[0], V.y + pt5[1]); await frames(30); z = await G();
    const t5 = await E(() => ({ title: document.getElementById('afMapTitle').textContent, sub: document.getElementById('afMapSub').textContent }));
    ok(z.view.layers.length === 2 && z.view.layers[1] === 5 && t5.title === 'Rainbell Basin' && z.view.v.s > whole0.s * 1.5, 'a tap on a district is its view: ' + t5.title + ' · ' + t5.sub, z.view.layers);
    await shot('map-district');
    await tap(...(q => [q.x + q.w / 2, q.y + q.h / 2])(dom.btns.find(q => q.id === 'afMapBack'))); await frames(30); z = await G();
    ok(z.open && z.view.layers.length === 1 && Math.abs(z.view.v.s - whole0.s) < 1e-6 && Math.abs(z.view.v.cx - whole0.cx) < 1e-6 && z.view.sel === 5, 'Back closes one layer: the region again, as it was left, the district still marked', z.view);
    await tap(...(q => [q.x + q.w / 2, q.y + q.h / 2])(dom.btns.find(q => q.id === 'afMapBack'))); await frames(6); z = await G();
    ok(!z.open && !z.paused && !z.panel && z.state === 'play', 'Back again closes the map: play goes on, no pause panel'); await frames(10); const z2 = await G(); ok(z2.t > z.t, 'the stage\'s clock runs again');
    ok(z2.acts === a.acts && z2.tap === 0, 'the closing touch neither mined nor attacked');
    /* movement focus: the keys and the stick work at once */
    await E(() => { window.__can = false; }); a = await G();
    for (const k of ['ArrowUp', 'ArrowLeft']) await p.keyboard.down(k); await frames(25); for (const k of ['ArrowUp', 'ArrowLeft']) await p.keyboard.up(k); await frames(2); z = await G();
    ok(Math.hypot(z.x - a.x, z.y - a.y) > 0.3, 'the arrow keys move the pet straight after the map (' + Math.hypot(z.x - a.x, z.y - a.y).toFixed(2) + ' tiles)');
    if (touch) { a = z; await T('touchStart', [[cr.x + 80, cr.y + s1.H - 150]]); for (let i = 1; i <= 5; i++) { await T('touchMove', [[cr.x + 80 + i * 9, cr.y + s1.H - 150 + i * 9]]); await frames(1); } await frames(25); await T('touchEnd', []); await frames(2); z = await G(); ok(Math.hypot(z.x - a.x, z.y - a.y) > 0.3, 'so does the stick (' + Math.hypot(z.x - a.x, z.y - a.y).toFixed(2) + ' tiles)'); }
    /* the keyboard: M, Esc layer by layer, then the existing pause */
    await E(() => { window.__calls = { down: 0, move: 0, up: 0, key: 0 }; }); a = await G();
    await p.keyboard.press('m'); await frames(5); z = await G(); ok(z.open && z.paused && !z.panel, 'M opens the map');
    const kcalls = z.calls.key; for (const k of ['f', ' ', 'g', 'd', 'Shift']) { await p.keyboard.press(k); await frames(1); } await p.keyboard.press('+'); await p.keyboard.press('+'); await frames(25); let va = (await G()).view.v; await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown'); await frames(3); let vb = (await G()).view.v;
    ok(va.s > whole0.s * 2 && vb.cx > va.cx && vb.cy > va.cy, 'on the map: + zooms, the arrows move it', [va.s / whole0.s, vb.cx - va.cx]);
    await p.keyboard.press('0'); await frames(25); ok(Math.abs((await G()).view.v.s - whole0.s) < 1e-6, '0 is the whole region again, in one action');
    z = await G(); ok(z.calls.key === kcalls && z.hops === a.hops && z.tap === 0 && z.keys.length === 0, 'the attack, jump, interact, Strong and dodge keys pressed on the map never reach the game, and none is left held', [z.calls, z.keys]);
    await E(() => window.__pp.arc.game._dbg.RIFT.made.map.focus(4)); await frames(25); await p.keyboard.press('Escape'); await frames(25); z = await G(); ok(z.open && z.view.layers.length === 1 && !z.panel, 'Esc closes one layer (the district)');
    await p.keyboard.press('Escape'); await frames(5); z = await G(); ok(!z.open && !z.paused && !z.panel, 'Esc again closes the map and does not pause');
    await p.keyboard.press('Escape'); await frames(5); z = await G(); ok(z.paused && z.panel && !z.open, 'with no layer left Esc is the pause panel, as before');
    await p.keyboard.press('m'); await frames(4); ok(!(await G()).open, 'the map does not open over the pause panel'); await p.keyboard.press('Escape'); await frames(5); z = await G(); ok(!z.paused && !z.panel, 'and Esc resumes');
    /* a controller: Y opens, the stick pans, B backs layer by layer; the press that opened closes nothing */
    a = await G(); const pad = (i, v) => E(([i, v]) => { window.__pad.buttons[i].pressed = v; }, [i, v]);
    await pad(3, true); await frames(5); z = await G(); ok(z.open, 'a controller\'s Y opens the map'); await frames(5); await pad(3, false); await frames(5); ok((await G()).open, 'letting go of that Y does not close it');
    await pad(7, true); await frames(30); await pad(7, false); await E(() => { window.__pad.axes[0] = 1; }); va = (await G()).view.v; await frames(20); await E(() => { window.__pad.axes[0] = 0; }); vb = (await G()).view.v; ok(va.s > whole0.s * 1.2 && vb.cx > va.cx, 'the right trigger zooms, the stick moves the map', [va.s / whole0.s, vb.cx - va.cx]);
    await E(() => window.__pp.arc.game._dbg.RIFT.made.map.focus(1)); await frames(25); await pad(1, true); await frames(4); await pad(1, false); await frames(25); z = await G(); ok(z.open && z.view.layers.length === 1, 'B closes one layer');
    await pad(1, true); await frames(4); await pad(1, false); await frames(8); z = await G(); ok(!z.open && !z.paused && !z.dodge && z.hops === a.hops, 'B again closes the map: play goes on, and the pet did not dodge or hop', [z.open, z.dodge]);
    await frames(10); ok(!(await G()).open, 'and it stays closed');

    /* ---- 4b the flight, the clash, the search glow ---- */
    const push = async (ms, step) => { for (let t = 0; t < ms; t += step) await E(s => { window.__off += s; window.__pp.arc.game._dbg.RIFT.made.hunt.tick(); }, step); };
    await E(tw => { const H = window.__pp.arc.game._dbg.RIFT.made.hunt; H.force({ clash: true }); const q = H.actor(tw); H.damage(tw, q.hp - Math.round(0.64 * q.hpMax)); }, ids[0]);
    await push(4500, 500); await E(() => window.__pp.arc.game._dbg.RIFT.made.map.refresh()); mk = await E(() => window.__pp.arc.game._dbg.RIFT.made.map.marks());
    let tw = mk.bosses.find(q => q.id === ids[0]); ok(tw.kind === 'trail' && tw.last && /Fleeing to Rainbell Basin/.test(tw.text), 'Thornwake at 64%: a trail head with its last confirmed sign, "' + tw.text + '"', tw);
    await frames(8); await shot('minimap-flight', { x: cr.x + s1.box.x - 4, y: cr.y, width: s1.box.w + 8, height: s1.box.h + 8 });
    await p.keyboard.press('m'); await frames(5); await E(() => window.__pp.arc.game._dbg.RIFT.made.map.focus(1)); await frames(30); await shot('map-flight');
    const h0 = await E(id => window.__pp.arc.game._dbg.RIFT.made.map.marks().bosses.find(q => q.id === id), ids[0]); await E(() => { window.__off += 3000; }); await p.waitForTimeout(700); await frames(4);
    const h1 = await E(id => window.__pp.arc.game._dbg.RIFT.made.map.marks().bosses.find(q => q.id === id), ids[0]); ok(Math.hypot(h1.x - h0.x, h1.y - h0.y) > 4, 'with the map open the head goes on moving (the open map keeps reading the director): ' + Math.hypot(h1.x - h0.x, h1.y - h0.y).toFixed(1) + ' tiles in 3 s of forest time');
    let cl = null; for (let i = 0; i < 150 && !cl; i++) { await push(2000, 500); cl = await E(() => window.__pp.arc.game._dbg.RIFT.made.hunt.clash()); }
    await p.waitForTimeout(400); await frames(4); mk = await E(() => window.__pp.arc.game._dbg.RIFT.made.map.marks());
    ok(!!cl && cl.d === 5 && mk.bosses.filter(q => q.kind === 'clash').length === 2, 'the clash at the Stone Lily: two clash marks', mk.bosses.map(q => [q.name, q.kind]));
    await E(() => { const mp = window.__pp.arc.game._dbg.RIFT.made.map; mp.whole(); }); await frames(30); await shot('map-clash-region'); await E(() => window.__pp.arc.game._dbg.RIFT.made.map.focus(5)); await frames(30); await shot('map-clash');
    await p.keyboard.press('Escape'); await frames(25); await p.keyboard.press('Escape'); await frames(5);
    /* the minimap with the clash in its window: the party set down beside the arena (the test's hand, not a rule of the game) */
    await E(() => { const d = window.__pp.arc.game._dbg, W = d.RIFT.made.world, q = window.__AF.pad(5, 'M'); W.place(d.me, q.x + 5, q.y + 5, q.z); d.cam.x = d.me.x; d.cam.y = d.me.y; d.RIFT.made.map.refresh(); }); await frames(25);
    await shot('play-clash'); await shot('minimap-clash', { x: cr.x + s1.box.x - 4, y: cr.y, width: s1.box.w + 8, height: s1.box.h + 8 });
    mk = await E(() => window.__pp.arc.game._dbg.RIFT.made.map.marks()); ok(mk.height.m >= 24 && mk.height.m <= 26, 'the height chip beside the Stone Lily: ' + mk.height.text);
    let hid = null; for (let i = 0; i < 200 && !hid; i++) { await push(2000, 500); hid = await E(() => { const mp = window.__pp.arc.game._dbg.RIFT.made; mp.map.refresh(); return mp.map.marks().bosses.find(q => q.kind === 'search') || null; }); }
    ok(!!hid && hid.glow && hid.glow.r > 20 && /Somewhere near/.test(hid.text), 'the loser arrived: a search glow, "' + (hid && hid.text) + '"', hid);
    await p.keyboard.press('m'); await frames(5); if (hid) { await E(d => window.__pp.arc.game._dbg.RIFT.made.map.focus(d), hid.glow.d); await frames(30); } await shot('map-search');

    /* ---- 5 costs ---- */
    const c0 = await E(() => { const mp = window.__pp.arc.game._dbg.RIFT.made.map; return { s: Object.assign({}, mp.stats), pics: mp.pictures(), v: mp.view() }; });
    for (let i = 0; i < 12; i++) { await p.keyboard.press(i % 2 ? 'ArrowLeft' : 'ArrowRight'); await frames(2); }
    await frames(30); const c1 = await E(() => { const mp = window.__pp.arc.game._dbg.RIFT.made.map; return { s: Object.assign({}, mp.stats) }; });
    const per = (k, kn) => (c1.s[kn] ? c1.s[k] / c1.s[kn] : 0), still = (c1.s.staticMs - c0.s.staticMs) / Math.max(1, c1.s.staticDraws - c0.s.staticDraws), dyn = (c1.s.dynMs - c0.s.dynMs) / Math.max(1, c1.s.dynDraws - c0.s.dynDraws);
    RES[name + '.cost'] = { pictureMs: +c1.s.baseMs.toFixed(1), miniDrawMs: +per('miniMs', 'miniDraws').toFixed(3), miniDraws: c1.s.miniDraws, readMs: +per('snapMs', 'snaps').toFixed(3), reads: c1.s.snaps, patches: c1.s.patches, stillRedrawMs: +still.toFixed(2), stillRedraws: c1.s.staticDraws - c0.s.staticDraws, marksFrameMs: +dyn.toFixed(2), marksFrames: c1.s.dynDraws - c0.s.dynDraws,
      picturesMB: { region: +(c0.pics.base * 4 / 1048576).toFixed(2), still: +(c0.pics.still * 4 / 1048576).toFixed(2), sheet: +(c0.pics.sheet * 4 / 1048576).toFixed(2) }, sheetPx: [c0.v.vw, c0.v.vh, c0.v.dpr] };
    ok(c1.s.staticDraws - c0.s.staticDraws >= 5 && c1.s.staticDraws - c0.s.staticDraws <= 14 && c1.s.dynDraws - c0.s.dynDraws > c1.s.staticDraws - c0.s.staticDraws, 'the still layer was redrawn once a change of view (12 moves: ' + (c1.s.staticDraws - c0.s.staticDraws) + ' redraws), not once a frame (' + (c1.s.dynDraws - c0.s.dynDraws) + ' frames of marks)');
    ok(c1.s.patches >= 1 && c1.s.patches < c1.s.miniDraws / 8, 'the minimap\'s ground is cut again only as the pet walks: ' + c1.s.patches + ' cuts in ' + c1.s.miniDraws + ' draws');
    ok(c0.pics.base === 656 * 704, 'one picture of the region, a pixel a tile (' + RES[name + '.cost'].picturesMB.region + ' MB)');
    await p.keyboard.press('Escape'); await frames(25); if ((await G()).open) { await p.keyboard.press('Escape'); await frames(5); }
    /* leaving: the sheet and its pictures go with the visit */
    await E(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); }); await p.waitForTimeout(500);
    ok(await E(() => !document.getElementById('afMap')), 'on leaving the sheet is gone');
    ok(errs.length === 0, 'no page errors', errs.slice(0, 4)); ok(warns.length === 0, 'no forest warnings', warns.slice(0, 4));
    await ctx.close();
  }
  try {
    for (const [nm, vp, touch] of [['phone', { width: 390, height: 844 }, true], ['desktop', { width: 1280, height: 800 }, false]]) if (WHICH === nm || WHICH === 'both') {
      try { await session(nm, vp, touch); } catch (e) { ok(false, nm + ': the run broke: ' + (e && e.message), String(e && e.stack).split('\n').slice(0, 4)); } }
  } finally { /* (each session's failure is counted; the other still runs) */ }
  console.log('\nRES ' + JSON.stringify(RES)); console.log(bad ? `${bad} of ${n} FAILED` : `ok ${n} checks`);
  await b.close(); try { fs.unlinkSync(tmp); } catch (e) {} process.exit(bad ? 1 : 0);
})();
