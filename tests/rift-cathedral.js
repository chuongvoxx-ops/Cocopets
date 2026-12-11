// v484 XC: Rift 12, The Cathedral of Uncreation: the plan and the open rules, the shared data, every stage making, the five
// monsters' rules (in a plain sandbox hall of the rift), the seal's record, reward and reveal.
// v485 YC: nine stages (an elemental dungeon before each section: 0 Light, 3 Dark, 6 Thunder; the sections 1 / 4 / 7, the beasts
// 2 / 5 / 8); + the dungeons' variants and numbers, and the v484 save's checkpoint migration (ONLY=...,dungeons,save).
// HTML=/abs/test-x.html node tests/rift-cathedral.js   (ONLY=plan,stages,brood,seal,dungeons,save to run a part)
// Game-time waits: the headless page runs at a few frames a second.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
let fails = 0; const ok = (c, s, x) => { console.log((c ? 'ok   ' : 'FAIL ') + s + (x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) fails++; };
const ONLY = (process.env.ONLY || 'plan,save,stages,dungeons,brood,seal').split(',');
(async () => {
  const html = process.env.HTML || 'test.html';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.goto('file://' + (path.isAbsolute(html) ? html : path.resolve(__dirname, '..', html)));
  await page.waitForFunction(() => window.__pp, null, { timeout: 90000 }); await page.waitForTimeout(300);
  const M = (f, a) => page.evaluate(f, a);
  const OTHERS = ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon', 'basilica', 'colours', 'choir'];
  await M(OTHERS => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; for (const p of P.partyPets()) p.dlv = 100; for (const id of OTHERS) P.riftState().seals[id] = 1; P.st.dun.best = 120; window.__DUN_GL = 0; window.__NG_GL = 0;
    window.__w = async (secs, each, until) => { const D = P.arc.game._dbg, g0 = D.g.t; let f = 0; while (D.g.t - g0 < secs && !(until && until())) { await new Promise(r => requestAnimationFrame(r)); f++; if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; D.me.mp = 999; } if (each) each(); } return f; }; }, OTHERS);
  const dismiss = () => M(() => { const w = document.getElementById('giftWrap'); if (w) w.hidden = true; });
  const start = async i => { await dismiss(); await M(i => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.st.unlockAll = true; P.riftState().prog.threshold = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('threshold', i); P.st.unlockAll = false; }, i);
    await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 600000 }); await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await dismiss(); await page.waitForTimeout(200); };
  let r;

  if (ONLY.includes('plan')) {
    r = await M(() => { const P = window.__pp, PL = P.RIFT_PLAN.find(q => q.id === 'threshold'), Rf = P.RIFT_BY_ID.threshold, C = Rf && Rf.CATH; return { plan: PL && { n: PL.n, name: PL.name, sigil: PL.sigil, gate: PL.gate, lvl: PL.lvl, idx: P.RIFT_PLAN.indexOf(PL) }, rf: Rf && { n: Rf.n, name: Rf.name, sigil: Rf.sigil, lvl: Rf.lvl, stages: Rf.stages.map(S => [S.kind, S.name, S.biome, !!S.seal, S.boss || '']), mons: Rf.mons, sealing: Rf.sealing && Rf.sealing.sigil }, cath: !!C, fiends: ['irix', 'ulthess', 'orryg'].map(id => Rf.stages.find(S => S.boss === id).kind), gateList: P.RIFT_PLAN.filter(q => q.gate).length }; });
    ok(r.plan && r.plan.n === 12 && r.plan.name === 'The Cathedral of Uncreation' && r.plan.sigil === 'Passage' && r.plan.gate === null && r.plan.lvl === 100 && r.plan.idx === 11, 'the plan: Rift 12 is The Cathedral of Uncreation (id threshold kept), sigil Passage, level 100, no gate of its own', r.plan);
    ok(r.rf && r.rf.n === 12 && r.rf.stages.length === 8 && r.rf.stages.map(s => s[2]).join() === 'cathlight,coffincity,coffincity,cathdark,orrery,orrery,cathstorm,funeral' && r.rf.stages[7][3] && r.rf.stages.filter(s => s[3]).length === 1 && r.rf.stages.map(s => s[4]).join() === ',,irix,,,ulthess,,orryg' && r.rf.sealing === 'THE PASSAGE SIGIL', 'the rift (v487): eight stages (dungeon, trial, Irix, dungeon, trial, Ulthess, dungeon, Orryg who seals), six lands (the Funeral dropped)', r.rf.stages);
    ok(r.rf.stages[1][0] === 'puzzle' && r.rf.stages[4][0] === 'puzzle' && r.rf.stages.filter(s => s[0] === 'puzzle').length === 2 && !r.rf.stages.some(s => /Funeral/.test(s[1])), 'the two sections are puzzle stages (1, 4); no Funeral', r.fiends);
    ok([0, 3, 6].every(i => r.rf.stages[i][0] === 'fight') && r.rf.stages.map(s => s[1]).filter((n, i) => i % 3 === 0).join() === 'The Radiant Nave,The Eclipsed Crypt,The Storm Belfry', 'the three elemental dungeons are the engine\'s fight floors (0 Light, 3 Dark, 6 Thunder)', r.rf.stages.filter((s, i) => i % 3 === 0));
    ok(r.rf.mons.join() === 'paradoxmite,choirlessmouth,worldleech,unbornpilgrim,coffinrunner', 'the five species', r.rf.mons);
    // the open rules: floor 120 opens it; eleven seals open the Tower to its top; a save that already holds the seal keeps it
    r = await M(() => { const P = window.__pp, RS = P.riftState(), out = {}; P.st.unlockAll = false; delete RS.seals.threshold; RS.prog.threshold = 0; out.cap11 = P.towerCap(); P.st.dun.best = 119; out.open119 = P.riftOpen('threshold'); P.st.dun.best = 120; out.open120 = P.riftOpen('threshold'); out.rlyeh11 = P.riftOpen('rlyeh');
      delete RS.seals.choir; out.cap10 = P.towerCap(); RS.seals.choir = 1; RS.seals.threshold = 1; P.st.dun.best = 0; out.keptOpen = P.riftOpen('threshold'); out.rlyeh12 = P.riftOpen('rlyeh'); out.cap12 = P.towerCap(); const s2 = P.sanitize(JSON.parse(JSON.stringify(P.serialize()))); out.kept = !!(s2.rift && s2.rift.seals.threshold); delete RS.seals.threshold; P.st.dun.best = 120; out.top = P.TOWER_TOP; return out; });
    ok(r.top === 120 && r.cap11 === 120 && r.cap10 === 110 && r.cap12 === 120, 'the Tower: eleven seals open it to floor 120 (ten seals: 110); Rift 12\'s seal adds no floors', r);
    ok(r.open119 === false && r.open120 === true, 'Rift 12 opens when Tower floor 120 is beaten (not at 119)', r);
    ok(r.keptOpen === true && r.kept === true && r.rlyeh11 === false && r.rlyeh12 === true, 'a save that already holds seals.threshold keeps it (and stays open); R\'lyeh is revealed only with all twelve', r);
    // the shared data
    r = await M(() => { const C = window.__pp.RIFT_BY_ID.threshold.CATH, base = ['cinder', 'tide', 'prism', 'seed'], rot = k => base.map((_, i) => base[(i + k) % 4]); const cv = document.createElement('canvas').getContext('2d');
      return { rots: [0, 1, 2, 3].map(k => C.circuit(rot(k)).ok), bad: [['cinder', 'tide', 'prism', 'maw'], ['maw', 'tide', 'maw', 'tide'], ['seed', 'cinder', 'crown', null], ['cinder', 'tide', 'prism', null], ['tide', 'cinder', 'prism', 'seed'], ['cinder', 'crown', 'seed', 'cinder'], ['cinder', 'tide', 'prism', 'crown']].map(l => C.circuit(l).ok), partial: C.circuit(['cinder', 'tide', 'maw', 'seed']).links.map(l => [l.ok, l.need]), small: [C.feeds('tide', 'maw') && C.feeds('maw', 'tide'), C.feeds('seed', 'cinder') && C.feeds('cinder', 'crown') && C.feeds('crown', 'seed')],
        cons: ['heat', 'mist', 'light', 'growth'].map(x => C.consumerOf(x)), recv: Object.keys(C.RECEIVERS).map(k => C.RECEIVERS[k].accepts), icons: ['growth', 'heat', 'mist', 'light', 'gateN', 'gateE', 'gateS', 'gateW', 'tooth1', 'tooth2', 'tooth3', 'bell', 'eye', 'eyeClosed', 'crown', 'root', 'passage', 'veil', 'catch', 'ground', 'anchor', 'cw', 'ccw', 'star'].filter(n => !C.icon(cv, n, 10, 10, 16)), stars: C.CONSTELLATION.stars.length, pal: [C.PAL.BONE, C.PAL.PLUM, C.PAL.GOLD, C.PAL.MINT, C.PAL.CORAL] }; });
    ok(r.rots.every(Boolean) && r.bad.every(b => !b), 'the four-world circuit: every rotation of Cinder, Tide, Prism, Seed is valid; the smaller loops and Maw / Crown arrangements are not', r);
    ok(r.small[0] && r.small[1], 'Maw does make a two-world loop with Tide, and Crown a three-world loop with Seed and Cinder (tempting, never marked)', r.small);
    ok(JSON.stringify(r.partial) === JSON.stringify([[true, 'heat'], [true, 'mist'], [false, 'light'], [true, 'growth']]), 'a partial circuit lights only its working links and names the missing resource of a broken one', r.partial);
    ok(r.cons.join() === 'tide,prism,seed,cinder' && r.recv.join() === 'heat,growth,light', 'the consumers (Heat to Tide ...) and the receivers (Crown Heat, Root Growth, Eye Light)', r);
    ok(r.icons.length === 0 && r.stars === 4 && r.pal.join() === '#E5DFC9,#171222,#B89A60,#9CF0DE,#E58A87', 'every icon paints; the one four-star constellation; the palette', r.icons);
    // v484 XD: the difficulty pass's numbers (measured with tests/_xd-bench.js: Rift 12 = 125 against Rift 11 = 100), and the warnings it left alone
    r = await M(() => { const P = window.__pp, Rf = P.RIFT_BY_ID.threshold, RU = Rf.CATH.RULES, fd = i => { const f = P.riftDef('threshold', i).fiend; return f && [f.id, f.hpK, +(f.dmgK / f.hardK).toFixed(3), f.bars]; };
      return { ease: [Rf.monEase, Rf.monHpK], rest: [RU.MITE.rest, RU.MOUTH.rest, RU.PILGRIM.rest, RU.RUNNER.rest], dmg: [P.MON.paradoxmite.dmg, P.MON.coffinrunner.dmg, P.MON.unbornpilgrim.dmg, P.MON.worldleech.dmg], warn: [RU.MITE.wind, RU.MITE.late, RU.MOUTH.lead, RU.PILGRIM.cast, RU.RUNNER.aim, RU.RUNNER.open], fiends: [2, 5, 7].map(fd) }; });
    ok(JSON.stringify(r.ease) === '[3.63,0.237]' && JSON.stringify(r.rest) === '[0.3,0.8,1.8,0.8]' && JSON.stringify(r.dmg) === '[22,17,21,20]' && JSON.stringify(r.fiends.map(f => f.slice(0, 3))) === '[["irix",2.76,3.64],["ulthess",1.68,3.71],["orryg",3,3.29]]' /* v486 ZO: Orryg x3 / x1.4 */ /* v486 ZI: Irix x3 / x1.4 */ /* v486 ZU: Ulthess x3 / x1.4 */,
      'the tuning (v484 XD, like for like, every blow under ~85% of the pet\'s health): packs monEase 3.63 / monHpK 0.237, the species\' rests, mite 22 / runner 17 / pilgrim 21 / leech 20; Irix 2.76 / 3.64, Ulthess 1.68 / 3.71, Orryg 3.0 / 3.29 (hpK / dmgK)', r);
    // v485 YC: the three dungeons' own numbers (tests/_xd-bench.js, 48 seeds: 123 against Rift 11's fight floors = 100), the sections' untouched
    r.dun = await M(() => { const Rf = window.__pp.RIFT_BY_ID.threshold; return { mc: Rf.monCount, share: Rf.typeShare, k: [0, 3, 6].map(i => Rf.stages[i].cathK) }; });
    ok(r.dun.mc === 1.0 && JSON.stringify(r.dun.share) === '{"coffinrunner":0.14,"choirlessmouth":0.12}' && JSON.stringify(r.dun.k) === '[{"hp":0.585,"dmg":0.46},{"hp":0.7,"dmg":0.42},{"hp":0.62,"dmg":0.48}]', 'the dungeons\' tuning (v485 YC): monCount 1.0, runners / mouths held to a share; Light 0.585 / 0.46, Dark 0.7 / 0.42, Thunder 0.62 / 0.48 (v487: x5 floors, 48 alive) (health / blows); the packs\' numbers above unchanged', r.dun);
    ok(JSON.stringify(r.warn) === '[0.75,1,1.15,1.6,1.1,2.4]', 'the species\' warnings and windows are untouched by the tuning (mite wind 0.75 + shadow 1.0, mouth lead 1.15, pilgrim cast 1.6, runner aim 1.1, open 2.4)', r.warn);
  }

  if (ONLY.includes('save')) {
    // v485 YC: a v484 save (six stages, no ver.threshold) has its checkpoints moved to the same stage of the nine, once
    r = await M(() => { const P = window.__pp, base = JSON.parse(JSON.stringify(P.serialize())), out = {};
      const v484 = (p, rp) => { const o = JSON.parse(JSON.stringify(base)); o.rift = o.rift || {}; o.rift.ver = Object.assign({}, o.rift.ver || {}); delete o.rift.ver.threshold; o.rift.prog = Object.assign({}, o.rift.prog || {}); if (p == null) delete o.rift.prog.threshold; else o.rift.prog.threshold = p; if (rp) o.rift.replay = { threshold: rp }; return o; };
      out.fresh = base.rift && base.rift.ver && base.rift.ver.threshold;
      out.map = [0, 1, 2, 3, 4, 5].map(p => P.sanitize(v484(p)).rift.prog.threshold);
      out.replay = [1, 2, 3, 4, 5].map(p => P.sanitize(v484(null, p)).rift.replay.threshold);
      const s1 = P.sanitize(v484(2)); out.ver1 = s1.rift.ver.threshold; out.again = P.sanitize(JSON.parse(JSON.stringify(s1))).rift.prog.threshold;   // (once: a migrated save loaded again keeps 4)
      const n = JSON.parse(JSON.stringify(base)); n.rift.prog = Object.assign({}, n.rift.prog, { threshold: 4 }); out.v485 = P.sanitize(n).rift.prog.threshold;   // (a v485 save is never moved)
      const none = P.sanitize(v484(null)); out.none = [none.rift.prog.threshold, none.rift.ver.threshold];
      // v487 YC: a v485 / v486 save (version 2, nine stages): 0..6 kept, 7 (the FUNERAL) and 8 (Orryg) -> 7
      const v485 = (p, rp) => { const o = v484(p, rp); o.rift.ver.threshold = 2; return o; };
      out.map9 = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(p => P.sanitize(v485(p)).rift.prog.threshold); out.replay9 = [6, 7, 8].map(p => P.sanitize(v485(null, p)).rift.replay.threshold);
      out.others = (() => { const o = v484(3); o.rift.prog.choir = 5; o.rift.ver.dunes = 3; o.rift.prog.dunes = 6; const q = P.sanitize(o).rift; return [q.prog.choir, q.prog.dunes]; })();
      return out; });
    ok(r.fresh === 3, 'a new save starts on the eight-stage layout (rift.ver.threshold 3)', r.fresh);
    ok(JSON.stringify(r.map9) === '[0,1,2,3,4,5,6,7,7]' && JSON.stringify(r.replay9) === '[6,7,7]', 'v487: a v485 / v486 checkpoint keeps 0..6; the FUNERAL (7) and Orryg (8) both become Orryg (7); the replay checkpoint too', r);
    ok(JSON.stringify(r.map) === '[0,2,4,5,7,7]' && JSON.stringify(r.replay) === '[2,4,5,7,7]', 'a v484 checkpoint goes through both moves (Irix 1->2, ORRERY 2->4, Ulthess 3->5, FUNERAL 4->Orryg 7, Orryg 5->7; 0 starts at the Light dungeon); the replay checkpoint too', r);
    ok(r.ver1 === 3 && r.again === 4 && r.v485 === 4 && r.none[0] === undefined && r.none[1] === 3 && JSON.stringify(r.others) === '[5,6]', 'once only (a migrated save loaded again, or a v485 save, is never moved again); no checkpoint stays none; other rifts untouched', r);
  }

  if (ONLY.includes('dungeons')) {
    // v485 YC: the three elemental dungeons: generated floors of the five species only, each in its element's colourway
    for (const [i, v, el, bio] of [[0, 'l', 'light', 'cathlight'], [3, 'd', 'dark', 'cathdark'], [6, 't', 'thunder', 'cathstorm']]) {
      await dismiss(); await M(i => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.st.unlockAll = true; P.riftState().prog.threshold = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('threshold', i); P.st.unlockAll = false; }, i);
      await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 600000 });
      const card = await M(() => { const c = document.querySelector('.dun-ready'); return c ? { eyebrow: (c.querySelector('.eyebrow') || {}).textContent, facts: (c.querySelector('.dr-facts') || {}).textContent } : null; });
      await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await dismiss(); await M(() => window.__w(1.5));
      r = await M(([v, el]) => { const P = window.__pp, D = P.arc.game._dbg, C = P.RIFT_BY_ID.threshold.CATH, E = C.ELV[v], all = D.mons.concat(D.g.reserve || []).filter(m => !m.dead && !m.fobj && !m.boss), five = ['paradoxmite', 'choirlessmouth', 'worldleech', 'unbornpilgrim', 'coffinrunner'];
        return { kind: D.RIFT.self.S.kind, biome: D.F.biome, n: all.length, types: [...new Set(all.map(m => m.type))].sort(), other: all.filter(m => !five.includes(m.type)).map(m => m.type), bad: all.filter(m => m.cathV !== v || m.cathEl !== el || m.color !== E.color).length, map: C.VARIANT_COL[E.color], mini: D.mons.some(m => m.boss), exit: !!D.RIFT.exit, goal: D.RIFT.goal() }; }, [v, el]);
      ok(r.kind === 'fight' && r.biome === bio && r.n >= 15 && r.other.length === 0 && r.types.length >= 3 && r.bad === 0 && r.map === el && !r.mini, `stage ${i}: a generated floor of ${bio}: ${r.n} monsters of the five species only (${r.types.join(', ')}), every one in the ${el} colourway (m.cathV '${v}', m.cathEl, m.color), no mini boss`, r);
      ok(card && /stage \d of 8/.test(card.eyebrow) && /Dungeon/.test(card.eyebrow) && /packs of its brood/.test(card.facts) && !/mini boss/.test(card.facts), `stage ${i}: the ready card (${card && card.eyebrow})`, card);
      if (i === 0) {   // cleared: the far door opens and the stage ends
        r = await M(async () => { const D = window.__pp.arc.game._dbg; for (let k = 0; k < 160 && !D.RIFT.self.done; k++) { for (const m of D.mons) if (!m.dead && !m.boss && !m.fobj) { m.guardFn = null; D.hitMon(m, 1e9, { flat: true }); } await window.__w(0.4); }
          const done = D.RIFT.self.done, e = D.RIFT.exit; await window.__w(4, () => { D.me.x = e.x; D.me.y = e.y; }, () => window.__pp.arc.state === 'end' || D.g.won); return { done, goal: D.RIFT.goal(), won: D.g.won }; });
        await page.waitForFunction(() => window.__pp.arc.state === 'end', null, { timeout: 60000 }).catch(() => {}); await page.waitForTimeout(500);
        const e = await M(() => ({ state: window.__pp.arc.state, h2: (document.querySelector('#arcPanel h2') || {}).textContent, prog: window.__pp.riftState().prog.threshold }));
        ok(r.done && e.state === 'end' && e.prog === 1, 'the Light dungeon cleared: the far door opens, the stage ends, the checkpoint moves to the COFFIN (1)', Object.assign(r, e)); }
    }
    // the plain 2D sprites: a variant is the original picture tinted (same shape, other colours)
    r = await M(() => { const P = window.__pp, C = P.RIFT_BY_ID.threshold.CATH, A = P.DunArt, px = s => { const d = s.cv.getContext('2d').getImageData(0, 0, s.cv.width, s.cv.height).data; let n = 0, r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 20) { n++; r += d[i]; g += d[i + 1]; b += d[i + 2]; } return [n, Math.round(r / n), Math.round(g / n), Math.round(b / n)]; };
      return ['paradoxmite', 'coffinrunner'].map(t => [P.MON[t].color].concat(['l', 'd', 't'].map(v => C.ELV[v].color)).map(col => px(A.monSprite(t, 40, 0.1, col, '', false)))); });
    ok(r.every(L => L.every(q => q[0] === L[0][0]) && new Set(L.map(q => q.slice(1).join())).size === 4 && L[2][1] + L[2][2] + L[2][3] < L[0][1] + L[0][2] + L[0][3]), 'the plain 2D variants: the same silhouette, four different colourings (the Dark one darker)', r);
  }

  if (ONLY.includes('stages')) {
    for (let i = 0; i < 8; i++) { await start(i); await M(() => window.__w(1.2));
      r = await M(() => { const P = window.__pp, D = P.arc.game._dbg, S = D.RIFT.self.S, a = D.RIFT.self.amb; return { name: S.name, kind: S.kind, biome: D.F.biome, rift: D.F.rift.id, fiend: D.F.fiend ? D.F.fiend.id : null, lv: D.F.n, ctx: !!(a && a.C && a.C.live), goal: document.getElementById('arcGoal').textContent.slice(0, 60), placeholder: !!S.placeholder }; });
      ok(r.rift === 'threshold' && r.ctx && r.name && (i % 3 === 0 ? r.kind === 'fight' && r.biome === ['cathlight', 'cathdark', 'cathstorm'][i / 3] : i === 1 || i === 4 ? r.kind === 'puzzle' : (r.kind === 'boss' ? !!r.fiend : r.kind === 'puzzle')) && errors.length === 0, `stage ${i} makes and runs: ${r.name}${r.placeholder ? ' (PLACEHOLDER)' : ''}${r.fiend ? ' (fiend ' + r.fiend + ', floor ' + r.lv + ')' : ''}`, r); }
  }

  if (ONLY.includes('brood')) {
    // a plain hall of the rift, nothing in it: stage 0 swapped for the rift's own placeholder while this part runs
    await M(() => { const P = window.__pp, Rf = P.RIFT_BY_ID.threshold; window.__s0 = Rf.stages[0]; Rf.stages[0] = Object.assign({ biome: 'coffincity' }, Rf.CATH.placeholder('The sandbox', 'A plain hall', null), { kind: 'puzzle', trial: true }); });
    await start(0);
    await M(() => { const P = window.__pp, D = P.arc.game._dbg, a = D.RIFT.self.amb, C = a.C, CATH = a.CATH, X = C.X, cx = D.M.marks.P[0].x, cy = D.M.marks.P[0].y; window.__T = { D, C, CATH, X, cx, cy, log: [] };
      window.__T.spawn = (types, at) => { const Pk = CATH.pack(X, types, { x: cx, y: cy, at, aggro: true, tag: 't' }); for (const m of Pk.mons) { m.aggro = true; m.cd = 0.2; } return Pk; };
      window.__T.wipe = () => { for (const m of D.mons) m.dead = true; C.tells.length = 0; C.waves.length = 0; window.__T.log.length = 0; };
      window.__T.watch = () => { for (const p of C.tells) if (!p._w) { p._w = 1; p._t0 = D.g.t; const f = p.fn; p.fn = (q, hit) => { window.__T.log.push({ kind: q.kind, n: q.n, hit, t: D.g.t, lead: q.lead, t0: q._t0 }); if (f) f(q, hit); }; } };
      window.__T.pet = (x, y) => { D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; }; });

    /* ---- the paradox mite ---- */
    r = await M(async () => { const T = window.__T, { D, C, cx, cy } = T; T.wipe(); const Pk = T.spawn(['paradoxmite'], [[cx - 2.6, cy]]), m = Pk.mons[0]; m.spd = 0.01; let geo = null, shAtLand = null, mode = new Set();
      // the pet stands in the lane throughout: both strikes land, one second apart
      await window.__w(8, () => { T.pet(cx, cy); T.watch(); if (m.mode) mode.add(m.mode); if (m.pn && !geo) geo = { tells: C.tells.filter(p => p.src === m).map(p => ({ n: p.n, x: p.x, y: p.y, a: p.a, len: p.len, w: p.w, t: p.t, shape: p.shape, by: p.by })) }; if (m.pn && m.pn.landed && !shAtLand) shAtLand = { body: [m.x, m.y], sh: [m.sh.x, m.sh.y], start: [m.pn.x0, m.pn.y0] }; }, () => T.log.length >= 2);
      const both = T.log.slice(); T.log.length = 0; await window.__w(1.2, () => T.pet(cx, cy - 6));
      // the pet out of the lane for the body, then back in too soon: only the shadow's repeat lands
      m.cd = 0; let phase = 0; await window.__w(9, () => { T.watch(); if (!m.pn) T.pet(cx, cy); else if (T.log.length === 0) T.pet(cx, cy - 5); else T.pet(m.pn.x0 + Math.cos(m.pn.a) * 1.5, m.pn.y0 + Math.sin(m.pn.a) * 1.5); }, () => T.log.length >= 2);
      const back = T.log.slice(); T.log.length = 0; await window.__w(1.2, () => T.pet(cx, cy - 6));
      // the pet away for both: neither lands
      m.cd = 0; await window.__w(9, () => { T.watch(); if (!m.pn) T.pet(cx, cy); else T.pet(cx, cy - 5); }, () => T.log.length >= 2);
      return { geo, both, back, none: T.log.slice(), shAtLand, modes: [...mode], mons: D.mons.filter(q => !q.dead).length, pounces: m.pounces, R: T.CATH.RULES.MITE }; });
    { const g = r.geo && r.geo.tells, a = g && g[0], b = g && g[1];
      ok(g && g.length === 2 && a.n === 1 && b.n === 2 && a.shape === 'lane' && ['x', 'y', 'a', 'len', 'w'].every(k => a[k] === b[k]) && a.len <= r.R.len + 0.01 && a.len > 1 && Math.abs((b.t - a.t) - 1) < 0.05 && a.by === 'brood', 'the mite marks ONE short lane twice over: order 1 (the body) and order 2 (its late shadow), the same committed lane, one second apart', g);
      ok(r.both.length === 2 && r.both[0].n === 1 && r.both[1].n === 2 && r.both[0].hit && r.both[1].hit && Math.abs(r.both[1].t - r.both[0].t - 1) < 0.3 && r.both[0].lead >= 1.0, 'standing in the lane: the body strikes, then the shadow strikes the same lane a second later (the first after at least a second\'s warning)', r.both);
      ok(r.back.length === 2 && !r.back[0].hit && r.back[1].hit, 'dodging the body and stepping back too soon: the shadow\'s repeat still lands', r.back);
      ok(r.none.length === 2 && !r.none[0].hit && !r.none[1].hit, 'staying out until both resolve: neither lands', r.none);
      ok(r.shAtLand && Math.hypot(r.shAtLand.sh[0] - r.shAtLand.start[0], r.shAtLand.sh[1] - r.shAtLand.start[1]) < 0.6 && Math.hypot(r.shAtLand.body[0] - r.shAtLand.start[0], r.shAtLand.body[1] - r.shAtLand.start[1]) > 1, 'when the body lands its shadow is still where it leapt from: one second late', r.shAtLand);
      ok(r.mons === 1 && r.modes.includes('aim') && r.modes.includes('leap') && r.modes.includes('land'), 'the shadow is no second enemy (one monster on the field); modes aim, leap, land', { mons: r.mons, modes: r.modes }); }

    /* ---- the choirless mouth ---- */
    r = await M(async () => { const T = window.__T, { D, C, cx, cy } = T; T.wipe(); C.openings.length = 0; const Pk = T.spawn(['choirlessmouth'], [[cx - 3, cy]]), m = Pk.mons[0]; m.spd = 0.01; const out = { cycles: [] };
      for (const feed of [true, false]) { m.cd = 0; let fed = false, pre = null, shotAt = null, e0 = D.eshots.length, s0 = m.spits || 0;
        await window.__w(10, () => { T.pet(cx + 3, cy); T.watch(); if (feed && m.gp && !fed) { fed = true; D.shots.push({ x: m.x + m.r + 0.45, y: m.y - 0.2, vx: 0, vy: 0, r: 0.16, life: 3, t: 0, dmg: 1, el: 'light', style: 'orb', src: 'basic' }); }
          const tl = C.tells.find(p => p.kind === 'spit' && p.src === m && !p.fired); if (tl && !pre) pre = { lead: tl.lead, x: tl.x, y: tl.y, a: tl.a, len: tl.len, op: [m.op.x, m.op.y], sym: [m.sym, m.op.sym], aim: Math.atan2(D.me.y - m.op.y, D.me.x - m.op.x), shotsBefore: D.eshots.length - e0, held: m.held, mode: m.mode };
          if ((m.spits || 0) > s0 && shotAt == null) shotAt = D.g.t; }, () => (m.spits || 0) > s0 && !m.sp);
        out.cycles.push({ feed, swallowed: m.swallowed || 0, pre, spat: (m.spits || 0) - s0, eshots: D.eshots.length - e0, log: T.log.slice() }); T.log.length = 0; }
      out.openings = C.openings.length; out.auto = C.openings[0] && C.openings[0].auto; m.dead = true; await window.__w(0.4); out.afterDeath = C.openings.length; return out; });
    { const a = r.cycles[0], b = r.cycles[1];
      ok(a.swallowed === 1 && a.pre && a.spat === 1, 'the mouth swallows a small projectile of yours that reaches it while it gapes, then spits once', { swallowed: a.swallowed, spat: a.spat });
      ok(a.pre && a.pre.lead >= 1.0 && a.pre.shotsBefore === 0 && Math.hypot(a.pre.x - a.pre.op[0], a.pre.y - a.pre.op[1]) < 0.01 && a.pre.sym[0] === a.pre.sym[1] && Math.abs(a.pre.a - a.pre.aim) < 0.01 && a.pre.held, 'the output lane is previewed from the paired opening (the same tooth symbol) for at least a second BEFORE the shot', a.pre);
      ok(b.swallowed === 1 && b.spat === 1 && b.pre && b.pre.lead >= 1.0, 'with nothing of yours to swallow it gulps a mote of its own: the same previewed spit', { swallowed: b.swallowed, spat: b.spat });
      ok(r.openings === 1 && r.auto === true && r.afterDeath === 0, 'one wall opening per mouth (made on the nearest wall when none is authored), gone with the mouth', r); }

    /* ---- the world leech ---- */
    r = await M(async () => { const T = window.__T, { D, C, CATH, X, cx, cy } = T; T.wipe(); const done = []; const h = CATH.hold(X, { x: cx + 4, y: cy + 3, r: 1.3, need: 6, socket: true, sym: 'light', onFull: () => done.push(D.g.t) }), mine = { x: cx - 5, y: cy + 4, cathSocket: true }; CATH.socket(X, mine);
      const Pk = T.spawn(['worldleech'], [[cx + 4, cy - 1.5]]), m = Pk.mons[0], out = { ch: [] }; let lo = 0, mono = true;
      const each = () => { T.pet(h.x, h.y); if (h.charge < lo - 1e-6) mono = false; lo = Math.max(lo, h.charge); };
      await window.__w(8, each, () => !!m.tether); out.tether = m.tether === h; out.sup = CATH.suppressed(h); out.mode = m.mode; const c0 = h.charge;
      await window.__w(1.5, each); out.paused = h.charge - c0;   // (suppressed: no charge while the pet stands in it)
      D.hitMon(m, 5, {}); await window.__w(0.3, each); out.broken = !m.tether && !CATH.suppressed(h); const c1 = h.charge; await window.__w(1.0, each); out.runs = h.charge - c1;
      await window.__w(8, each, () => !!m.tether); out.again = m.tether === h; out.kept = h.charge; const c2 = h.charge; await window.__w(1.0, each); out.paused2 = h.charge - c2;
      m.guardFn = null; D.hitMon(m, 1e9, { flat: true }); await window.__w(0.4, each); out.freed = !CATH.suppressed(h) && h.tethered === 0; await window.__w(7, each, () => h.full); out.full = h.full; out.done = done.length; out.mono = mono; out.breaks = m.breaks;
      // a caller's own socket object is the socket: a second leech tethers it
      const P2 = T.spawn(['worldleech'], [[mine.x + 3, mine.y]]), m2 = P2.mons[0]; await window.__w(8, () => T.pet(cx, cy - 6), () => !!m2.tether); await window.__w(0.2, () => T.pet(cx, cy - 6)); out.own = m2.tether === mine && mine.tethered === 1 && mine.leech === m2; mine.immune = true; await window.__w(0.5, () => T.pet(cx, cy - 6)); out.immune = !m2.tether; CATH.unhold(X, h); CATH.unsocket(X, mine); return out; });
    ok(r.tether && r.sup && r.mode === 'tether', 'the leech crawls to the socket and tethers it (visible state: mode tether, the socket suppressed)', r);
    ok(Math.abs(r.paused) < 1e-6 && Math.abs(r.paused2) < 1e-6 && r.runs > 0.5, 'a tethered socket takes no charge; the moment the tether is broken it charges again', { paused: r.paused, runs: r.runs });
    ok(r.broken && r.again && r.breaks === 1, 'any hit interrupts the tether; the living leech tethers again after its recoil', r);
    ok(r.mono && r.kept > 0.5 && r.freed && r.full && r.done === 1, 'the leech never erases progress (the charge only ever pauses), and its death frees the socket for good: the channel completes', { kept: r.kept, mono: r.mono, full: r.full });
    ok(r.own && r.immune, 'a caller\'s own object registered with CATH.socket is tethered as it is (m.tether === it); immune makes the leech let go', r);

    /* ---- the unborn pilgrim ---- */
    r = await M(async () => { const T = window.__T, { D, C, CATH, cx, cy } = T; T.wipe(); const Pk = T.spawn(['unbornpilgrim', 'paradoxmite', 'coffinrunner'], [[cx, cy], [cx + 2, cy + 1], [cx - 2, cy + 1]]), [m, a, b] = Pk.mons, out = {}; for (const q of [a, b]) { q.spd = 0.01; q.cd = 999; } m.spd = 0.01; const g0 = a.guardFn ? a.guardFn(a, {}) : 1;
      let pre = null, modes = new Set(), wave = null, wr = 0;
      await window.__w(9, () => { T.pet(cx, cy - 4); T.watch(); if (m.mode) modes.add(m.mode); const tl = C.tells.find(p => p.kind === 'pulse' && p.src === m); if (tl && !pre) pre = { lead: tl.lead, r1: tl.r1, soft: tl.soft }; if (m.mode === 'shut' && out.sh == null) out.sh = [a, b].map(q => [!!q.pilSh, q.guardFn ? q.guardFn(q, {}) : 1]); if (C.waves.length) { wave = C.waves[0]; wr = Math.max(wr, wave.r); } }, () => wave && wave.done);
      out.pre = pre; out.modes = [...modes]; out.wave = wave && { r1: wave.r1, w: wave.w, hit: wave.hit, reach: wr, dmg: wave.dmg > 0 }; out.self = !!m.pilSh; out.shields = m.shields;
      // the shields fall with the pilgrim (and the runner's own shell is back as it was)
      out.before = [a, b].map(q => !!q.pilSh); m.guardFn = null; D.hitMon(m, 1e9, { flat: true }); await window.__w(0.4, () => T.pet(cx, cy - 6)); out.after = [a, b].map(q => [!!q.pilSh, q.guardFn ? q.guardFn(q, {}) : 1]); out.g0 = g0;
      // a solid hit during the closing interrupts the cast: no shield, no pulse
      T.wipe(); const P2 = T.spawn(['unbornpilgrim', 'paradoxmite'], [[cx, cy], [cx + 2, cy + 1]]), [m2, a2] = P2.mons; m2.spd = 0.01; a2.spd = 0.01; a2.cd = 999; let hitDone = false, w2 = 0;
      await window.__w(7, () => { T.pet(cx, cy - 4); if (m2.cast && !m2.cast.done && m2.cast.t > 0.4 && !hitDone) { hitDone = true; D.hitMon(m2, m2.maxhp * 0.12, { flat: true }); } if (C.waves.length) w2++; }, () => hitDone && !m2.cast && m2.cd > 0 && m2.interrupts === 1);
      await window.__w(1.0, () => { T.pet(cx, cy - 4); if (C.waves.length) w2++; }); out.int = { n: m2.interrupts, shield: !!a2.pilSh, waves: w2, tells: C.tells.filter(p => p.kind === 'pulse' && !p.done).length, alive: !m2.dead }; return out; });
    ok(r.pre && r.pre.lead >= 2.0 && r.modes.includes('cast') && r.modes.includes('shut'), 'the pilgrim closes its petals (a cast of 1.6 s, the pulse\'s reach shown from the start)', { pre: r.pre, modes: r.modes });
    ok(r.sh && r.sh.every(s => s[0] && s[1] <= 0.45 + 1e-9) && !r.self && r.shields === 1, 'closed, the enemies near it are shielded (a visible state q.pilSh; blows turned to 45% or less); it does not shield itself', r.sh);
    ok(r.wave && r.wave.w <= 0.8 && r.wave.reach > 4.5 && r.wave.dmg, 'it reopens with a narrow ring pulse that runs out to its shown reach', r.wave);
    ok(r.before.every(Boolean) && r.after.every(s => !s[0]) && r.after[0][1] === 1 && r.after[1][1] === 0.5, 'defeating the pilgrim drops every shield at once', r.after);
    ok(r.int.n === 1 && !r.int.shield && r.int.waves === 0 && r.int.tells === 0 && r.int.alive, 'a solid hit during the closing interrupts it: no shield, no pulse, its tell withdrawn', r.int);

    /* ---- the coffin runner ---- */
    r = await M(async () => { const T = window.__T, { D, C, CATH, cx, cy } = T; T.wipe(); const Pk = T.spawn(['coffinrunner'], [[cx - 6, cy]]), m = Pk.mons[0], out = {}; m.spd = 0.01; let geo = null, modes = new Set(), g = {}, endPos = null;
      await window.__w(12, () => { T.watch(); if (m.mode) modes.add(m.mode); if (!m.ch) T.pet(cx, cy); else { T.pet(m.ch.x1, m.ch.y1); if (!geo) geo = { lane: (p => p && { x: p.x, y: p.y, a: p.a, len: p.len, w: p.w, lead: p.lead })(C.tells.find(p => p.kind === 'charge' && p.src === m)), end: (p => p && { x: p.x, y: p.y, r1: p.r1, lead: p.lead })(C.tells.find(p => p.kind === 'strike' && p.src === m)), x1: m.ch.x1, y1: m.ch.y1 }; }
        if (m.guardFn) g[m.mode || 'walk'] = m.guardFn(m, {}); if (m.mode === 'open' && !endPos) endPos = { x: m.x, y: m.y, exposed: m.exposed }; }, () => modes.has('open') && !m.ch);
      out.geo = geo; out.modes = [...modes]; out.g = g; out.endPos = endPos; out.log = T.log.slice(); out.R = CATH.RULES.RUNNER; return out; });
    { const L = r.geo && r.geo.lane, E = r.geo && r.geo.end;
      ok(L && E && L.lead >= 1.0 && Math.abs(L.lead - E.lead) < 1e-6 && Math.hypot(E.x - (L.x + Math.cos(L.a) * L.len), E.y - (L.y + Math.sin(L.a) * L.len)) < 0.01 && L.len <= r.R.max + 0.01, 'the runner marks a straight charge and the strike at the lane\'s end together, at least a second ahead', r.geo);
      ok(r.endPos && Math.hypot(r.endPos.x - r.geo.x1, r.endPos.y - r.geo.y1) < 0.8 && r.log.some(e => e.kind === 'strike' && e.hit), 'it runs the lane and strikes its end (the pet standing there is struck)', { end: r.endPos, log: r.log });
      ok(r.modes.join() === 'aim,charge,open' && r.g.aim === 0.5 && r.g.charge === 0.5 && r.g.open === 1 && r.endPos.exposed > 1.5, 'under its shell every blow is halved; after the strike its front plate hangs open and the interior is exposed (full damage) for a moment', { modes: r.modes, g: r.g }); }

    /* ---- packs ---- */
    r = await M(async () => { const T = window.__T, { D, C, CATH, X, cx, cy } = T; T.wipe(); let cleared = 0; const big = CATH.pack(X, ['paradoxmite', 'paradoxmite', 'paradoxmite', 'paradoxmite', 'paradoxmite', 'paradoxmite', 'paradoxmite', 'paradoxmite', 'paradoxmite', 'paradoxmite', 'paradoxmite', 'paradoxmite', 'paradoxmite', 'paradoxmite'], { x: cx, y: cy, r: 3, onClear: () => cleared++ }), four = CATH.pack(X, ['paradoxmite', 'paradoxmite', 'paradoxmite', 'paradoxmite', 'paradoxmite'], { x: cx, y: cy + 4, max: 4 });
      const out = { big: big.mons.length, four: four.mons.length, kills0: D.g.kills }; four.clear(); await window.__w(0.4, () => T.pet(cx, cy - 7)); out.recalled = four.done && four.alive() === 0 && D.g.kills === out.kills0; for (const m of big.mons) { m.guardFn = null; D.hitMon(m, 1e9, { flat: true }); } await window.__w(0.6, () => T.pet(cx, cy - 7)); out.cleared = cleared; out.done = big.done; return out; });
    ok(r.big === 12 && r.four === 4, 'a pack is finite: at most twelve (v487: the sections\' packs doubled; a boss\'s adds: at most four)', r);
    ok(r.recalled && r.cleared === 1 && r.done, 'a recalled pack leaves without kills or loot; a pack\'s onClear fires once when its last monster falls', r);
    await M(() => { const P = window.__pp; P.RIFT_BY_ID.threshold.stages[0] = window.__s0; });
  }

  if (ONLY.includes('seal')) {
    // the seal's own flow, on a stand-in last stage (the real fight is Orryg's): the twelfth seal, the reward and R'lyeh are
    // recorded BEFORE the reveal plays; Skip ends it; the end panel follows
    await M(() => { const P = window.__pp, Rf = P.RIFT_BY_ID.threshold, RS = P.riftState(); window.__s5 = Rf.stages[7]; Rf.stages[7] = Object.assign({ biome: 'funeral' }, Rf.CATH.placeholder('The stand-in seal', 'Walk on', null), { kind: 'puzzle', trial: true, seal: true }); delete RS.seals.threshold; RS.rlyeh = 0; P.st.accs = (P.st.accs || []).filter(a => a.sp !== 'halo'); });
    await start(7);
    await M(async () => { const D = window.__pp.arc.game._dbg, e = D.RIFT.exit; await window.__w(3, () => { D.me.x = e.x; D.me.y = e.y; }, () => window.__pp.arc.state === 'end' || D.g.won); });
    await page.waitForFunction(() => !!document.getElementById('cathReveal'), null, { timeout: 30000 }).catch(() => {});
    r = await M(() => { const P = window.__pp, RS = P.riftState(), halo = (P.st.accs || []).find(a => a.sp === 'halo'), saved = P.sanitize(JSON.parse(JSON.stringify(P.serialize()))); return { reveal: !!document.getElementById('cathReveal'), skip: !!document.querySelector('#cathReveal button'), seal: RS.seals.threshold, rlyeh: RS.rlyeh, prog: RS.prog.threshold, halo: halo && { t: halo.t, name: P.acc.accName(halo), svg: P.acc.accSVG(halo).length > 400 }, panel: document.getElementById('arcPanel').hidden, saved: !!(saved.rift.seals.threshold && saved.rift.rlyeh && (saved.accs || []).some(a => a.sp === 'halo')), open13: P.riftOpen('rlyeh') }; });
    ok(r.reveal && r.skip, 'the reveal plays over the game after the first seal, with a Skip button', r);
    ok(r.seal === 1 && r.rlyeh === 1 && r.open13 && r.halo && r.halo.t === 'ring' && r.halo.name === 'Unborn Halo' && r.halo.svg && r.saved && r.panel === true, 'BEFORE it ends: the twelfth seal, st.rift.rlyeh, the thirteenth dungeon\'s opening and the Unborn Halo are already recorded (and survive a save round trip); the end panel waits', r);
    await page.click('#cathReveal button'); await page.waitForTimeout(700);
    r = await M(() => { const p = document.getElementById('arcPanel'); return { gone: !document.getElementById('cathReveal'), panel: !p.hidden, h2: (p.querySelector('h2') || {}).textContent, lines: [...p.querySelectorAll('.rewards li')].map(li => li.textContent) }; });
    ok(r.gone && r.panel && r.h2 === 'The rift is sealed!' && r.lines.some(l => /Passage Sigil joins the lattice \(12\/12\)/.test(l)) && r.lines.some(l => /Unborn Halo/.test(l)) && r.lines.some(l => /R'lyeh rises/.test(l)) && !r.lines.some(l => /undefined|is open: a trial/.test(l)), 'Skip ends it at once and the end panel shows the seal\'s lines (no gate line: the rift has none)', r);
    // sealing it again: no second reveal, no second halo
    await M(() => { const P = window.__pp; P.closeArcade(true); }); await start(7);
    await M(async () => { const D = window.__pp.arc.game._dbg, e = D.RIFT.exit; await window.__w(3, () => { D.me.x = e.x; D.me.y = e.y; }, () => window.__pp.arc.state === 'end' || D.g.won); }); await page.waitForFunction(() => { const h = document.querySelector('#arcPanel h2'); return window.__pp.arc.state === 'end' && h && h.textContent !== 'The rift is sealed!'; }, null, { timeout: 30000 }).catch(() => {}); await page.waitForTimeout(600);
    r = await M(() => { const P = window.__pp, p = document.getElementById('arcPanel'); return { reveal: !!document.getElementById('cathReveal'), halos: P.st.accs.filter(a => a.sp === 'halo').length, h2: (p.querySelector('h2') || {}).textContent }; });
    ok(!r.reveal && r.halos === 1 && r.h2 === 'Sealed again', 'a replay of the sealed rift: no second reveal, no second halo ("Sealed again")', r);
    await M(() => { const P = window.__pp; P.RIFT_BY_ID.threshold.stages[7] = window.__s5; P.closeArcade(true); });
  }

  ok(errors.length === 0, 'no page errors', errors.slice(0, 4));
  await browser.close(); console.log(fails ? `${fails} FAILED` : 'all ok'); process.exit(fails ? 1 : 0);
})();
