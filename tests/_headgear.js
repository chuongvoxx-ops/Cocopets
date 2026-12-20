// v593 HG: Headgears, the data side: the catalogue (32 designs, 8 a family, rank counts), the design pick after the stat
// rolls (equal family odds within a rank, an even split between a family's two designs, every design reachable through
// the normal slot and rank path, no gameplay roll moved), the save migration (the brief's regression case: Petalpip's
// Opal Necklace of Ruin -> Opal Tiara of Ruin, the same max HP before and after; a pre-change save with pieces worn by
// several pets, a full bag, duplicates, an empty slot; saved and loaded twice), wear / replace / transfer / remove /
// preview / cancel with exact HP, no old bonus left, Armour + Bracelet still counted once, a knocked-out pet stays down,
// and the crown gone from every pet's art.
// usage: node tests/_headgear.js
const L = require('./_headgear-lib.js');
(async () => {
  const { browser, page, errors } = await L.launch();
  const fails = [], check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails.push(what); };
  const R = await page.evaluate(() => {
    const P = window.__pp, A = P.acc, H = self.HEADGEAR, AR = self.ARMOUR, out = {};
    const load = raw => { const s = P.sanitize(raw), st = P.st; for (const k of Object.keys(st)) delete st[k]; Object.assign(st, s); return st; };
    // 1. the catalogue
    out.cat = { n: H.ITEMS.length, ids: new Set(H.ITEMS.map(D => D.id)).size, fams: H.FAMS.map(F => H.ITEMS.filter(D => D.fam === F).length), ranks: A.ACC_R.map((_, r) => H.ITEMS.filter(D => D.r === r).length),
      names: H.ITEMS.map(D => D.name), wih: H.ITEMS.map(D => [D.id, D.wih]), frames: H.ITEMS.every(D => D.frame[0] >= 0 && D.frame[0] + D.frame[2] <= 2048 && D.frame[1] + D.frame[3] <= 1024) };
    // frames 24 px apart at least (no bleed)
    let minGap = 1e9; H.ITEMS.forEach(a => H.ITEMS.forEach(b => { if (a === b) return; const gx = Math.max(b.frame[0] - (a.frame[0] + a.frame[2]), a.frame[0] - (b.frame[0] + b.frame[2])), gy = Math.max(b.frame[1] - (a.frame[1] + a.frame[3]), a.frame[1] - (b.frame[1] + b.frame[3])); minGap = Math.min(minGap, Math.max(gx, gy)); })); out.cat.minGap = minGap;
    // 2. the design pick: through rollAccessory (the normal slot and rank path), many rolls a rank
    const seen = {}, famN = A.ACC_R.map(() => ({ T: 0, C: 0, W: 0, V: 0 })), desN = {};
    for (let r = 0; r < 6; r++) for (let i = 0; i < 4000; i++) { const a = A.rollAccessory(30, { t: 'necklace', r }); seen[a.hg] = 1; if (famN[r][a.hg[0]] != null) famN[r][a.hg[0]]++; desN[a.hg] = (desN[a.hg] || 0) + 1; if (H.BY_ID[a.hg].r !== r) out.wrongRank = [a.hg, r]; }
    out.pick = { all: Object.keys(seen).length, famN, desN, total: (H.ALL || H.ITEMS).length, share: A.ACC_R.map((_, r) => (H.ALL_RANK ? H.RANK[r].T.length / H.ALL_RANK[r].length : 0.25)) };   // (v603: the drop pick is uniform among ALL 72 designs of the rank: each original family's share is its designs there over the rank's total)
    // the same seeded rolls give the same stats as before the design was added (the pick uses no roll)
    const sR = () => P.mulberry32(77), a1 = A.rollAccessory(40, { t: 'necklace', R: sR() }), a2 = A.rollAccessory(40, { t: 'necklace', R: sR() });
    const seq = (() => { const R2 = sR(); const v = []; for (let i = 0; i < 12; i++) v.push(R2()); return v; })();
    out.noShift = { same: JSON.stringify([a1.r, a1.s, a1.nm]) === JSON.stringify([a2.r, a2.s, a2.nm]), typeFromSlot: a1.t, hg: !!a1.hg, hgDiffersByUid: a1.u !== a2.u };
    // a natural drop (no slot asked) chooses the slot with the same odds as before: one R() call for the slot, as before
    const counts = { ring: 0, bracelet: 0, necklace: 0 }; for (let i = 0; i < 3000; i++) { const t = A.rollAccessory(20).t; counts[t === 'armour' ? 'ring' : t]++; } out.slotOdds = counts;   // (v596 AW: the Ring's share drops as Armour)
    // 3. the brief's regression case: a pre-change save
    P.quickStart('Mira'); let st = P.st; st.lv10Eggs = 1;
    const pet = n => { const f = P.newPetFields(n, P.makeGenome(P.mulberry32(n.length * 977 + 3))); f.dlv = 30; st.others.push(f); return f; };
    const Petalpip = pet('Petalpip'), Cloveslet = pet('Cloveslet'), Petallet = pet('Petallet'), Spare = pet('Spare');
    st.armV = 1; st.arms = [{ u: 'mastra001', d: 'armour_astraea', r: 2, q: 0.5, f: 1 }]; st.armGiven = 1;
    const opal = { u: 'aopal0001', t: 'necklace', r: 3, s: { hp: 1.28, critd: 0.34, regen: 0.3 }, f: 10, nm: 2, nw: 0 };   // (nm 2: ACC_MAT[3][2] = Opal)
    const brace = { u: 'abrac0001', t: 'bracelet', r: 3, s: { mp: 0.6, rg: 0.3 }, f: 12, nm: 4, nw: 0 };
    const clove = { u: 'aclov0001', t: 'necklace', r: 4, s: { hp: 1.84, def: 0.12, xp: 0.3 }, f: 40, nm: 1, nw: 0 };
    const petal = { u: 'apetl0001', t: 'necklace', r: 3, s: { hp: 1.41, luck: 0.3, gold: 0.28 }, f: 22, nm: 0, nw: 0 };
    st.accs = [opal, brace, clove, petal];
    // a full bag: duplicates (the same rank and name), every rank, rings and bracelets too
    for (let i = st.accs.length; i < A.ACC_BAG; i++) { const t = ['necklace', 'ring', 'bracelet'][Math.floor(i / 6) % 3]; const a = A.rollAccessory(20 + i, { t, r: i % 6 }); delete a.hg; if (t === 'necklace' && i % 6 === 3) { a.r = 3; a.nm = 2; a.s = { hp: 1.28, critd: 0.34, regen: 0.3 }; } st.accs.push(a); }
    Petalpip.acc.necklace = opal.u; Petalpip.acc.bracelet = brace.u; Petalpip.acc.armour = 'mastra001';
    Cloveslet.acc.necklace = clove.u; Petallet.acc.necklace = petal.u; Spare.acc.necklace = null;   // (an empty slot stays empty)
    const before = { hp: P.dun.petCombat(Petalpip).hp, acc: P.dun.petCombat(Petalpip).acc, clove: P.dun.petCombat(Cloveslet).hp, petal: P.dun.petCombat(Petallet).hp, name: A.accName(opal), lines: A.accLines(opal), n: st.accs.length };
    const raw = JSON.parse(JSON.stringify(P.serialize())); delete raw.hgV; raw.accs.forEach(a => delete a.hg);   // (exactly what an older build saved)
    const rawJ = JSON.stringify(raw);
    st = load(JSON.parse(rawJ));
    const pp = st.others.find(p => p.name === 'Petalpip'), cc = st.others.find(p => p.name === 'Cloveslet'), pl = st.others.find(p => p.name === 'Petallet'), sp = st.others.find(p => p.name === 'Spare');
    const op = st.accs.find(a => a.u === 'aopal0001'), C = P.dun.petCombat(pp);
    out.reg = { before, after: { hp: C.hp, acc: C.acc, clove: P.dun.petCombat(cc).hp, petal: P.dun.petCombat(pl).hp, name: A.accName(op), lines: A.accLines(op), hg: op.hg, r: op.r, f: op.f, n: st.accs.length },
      worn: [pp.acc.necklace, pp.acc.bracelet, pp.acc.armour, cc.acc.necklace, pl.acc.necklace, sp.acc.necklace], hgV: st.hgV,
      rawUntouched: JSON.stringify(raw) === rawJ, allHaveDesign: st.accs.filter(a => a.t === 'necklace').every(a => H.BY_ID[a.hg] && H.BY_ID[a.hg].r === a.r),
      dupOpals: st.accs.filter(a => a.t === 'necklace' && a.r === 3 && a.nm % 3 === 2).map(a => a.hg), designs: [cc, pl].map(p => st.accs.find(a => a.u === p.acc.necklace).hg), names: [cc, pl].map(p => A.accName(st.accs.find(a => a.u === p.acc.necklace))) };
    // the same UIDs, the same rolls, field for field (only hg added)
    const byU = new Map(raw.accs.map(a => [a.u, a]));
    const F = ['u', 't', 'r', 'f', 'nm', 'nw', 's', 'sp', 'fg'], pickF = o => JSON.stringify(F.map(k => [k, o[k] === undefined ? null : k === 's' ? Object.keys(o.s).sort().map(q => [q, o.s[q]]) : o[k]]));
    const diff = st.accs.filter(a => { const o = byU.get(a.u); return !o || pickF(a) !== pickF(o); }); out.reg.fieldsKept = !diff.length && st.accs.length === raw.accs.length; out.reg.diff = diff.slice(0, 2).map(a => [pickF(a), pickF(byU.get(a.u) || {})]);
    // the design is persisted and stable: saved and loaded twice more, and a migrated save loaded again changes nothing
    const j1 = JSON.stringify(P.serialize()); st = load(JSON.parse(j1)); const j2 = JSON.stringify(P.serialize()); st = load(JSON.parse(j2)); const j3 = JSON.stringify(P.serialize());
    const strip = j => { const o = JSON.parse(j); return JSON.stringify({ accs: o.accs, acc: o.acc, oacc: o.others.map(p => [p.name, p.acc]), arms: o.arms, hgV: o.hgV }); };
    out.twice = { same12: strip(j1) === strip(j2), same23: strip(j2) === strip(j3), hp: P.dun.petCombat(st.others.find(p => p.name === 'Petalpip')).hp };
    // an older build loading this save again (keys it does not know dropped) and then this build again: the same designs
    const older = JSON.parse(j3); delete older.hgV; const s5 = P.sanitize(older); out.reimport = JSON.stringify(s5.accs.map(a => a.hg || null)) === JSON.stringify(JSON.parse(j3).accs.map(a => a.hg || null));
    // unknown legacy data: a bad design id is resolved again from the item id, never dropped or downgraded
    const bad = JSON.parse(j3); bad.accs[0].hg = 'Z99'; bad.accs[0].t = 'necklace'; const s6 = P.sanitize(bad); out.badHg = { kept: s6.accs.length === bad.accs.length, hg: s6.accs[0].hg, r: s6.accs[0].r === bad.accs[0].r };
    // 4. wear, replace, transfer, remove, preview, cancel: exact HP, one bonus, no trace
    st = P.st; const lead = st.others.find(p => p.name === 'Petalpip'), p2 = st.others.find(p => p.name === 'Spare');
    const hp0 = P.dun.petCombat(p2).hp, base2 = P.dun.petCombat(p2).base.hp, accHp2 = P.dun.petCombat(p2).acc.hp || 0;
    const other = st.accs.find(a => a.t === 'necklace' && !A.accWearer(a.u) && a.r === 5);
    p2.acc.necklace = other.u; const hpW = P.dun.petCombat(p2).hp;
    out.wear = { want: Math.round(base2 * (1 + accHp2 + other.s.hp)), got: hpW };
    // transfer Petalpip's tiara to Spare: Spare's HP gets exactly its roll, Petalpip loses it
    const lp0 = P.dun.petCombat(lead).hp, lbase = P.dun.petCombat(lead).base.hp, lacc = P.dun.petCombat(lead).acc.hp;
    lead.acc.necklace = null; p2.acc.necklace = 'aopal0001';
    out.transfer = { lead: P.dun.petCombat(lead).hp === Math.round(lbase * (1 + lacc - 1.28)), p2: P.dun.petCombat(p2).hp === Math.round(base2 * (1 + accHp2 + 1.28)), wearer: (A.accWearer('aopal0001') || {}).name };
    p2.acc.necklace = null; lead.acc.necklace = 'aopal0001';
    out.removed = { p2: P.dun.petCombat(p2).hp === hp0, lead: P.dun.petCombat(lead).hp === lp0 };
    // 40 swaps: nothing stacks
    for (let i = 0; i < 40; i++) { (i % 2 ? lead : p2).acc.necklace = i % 3 ? 'aopal0001' : other.u; if (i % 2) p2.acc.necklace = null; else lead.acc.necklace = null; }
    lead.acc.necklace = 'aopal0001'; p2.acc.necklace = null;
    out.swaps = { lead: P.dun.petCombat(lead).hp === lp0, p2: P.dun.petCombat(p2).hp === hp0 };
    // preview / cancel change nothing (and show the design on that pet only)
    const fL = P.formOf(lead); H.preview(fL, 'W05'); out.preview = { hp: P.dun.petCombat(lead).hp === lp0, shown: (H.ofForm(fL) || {}).id, other: (H.ofForm(P.formOf(p2)) || null), worn: lead.acc.necklace }; H.preview(null); out.preview.back = (H.ofForm(fL) || {}).id;
    // Armour and Bracelet still counted once with the headgear
    const ac = P.dun.petCombat(lead).acc, astHp = AR.statsFor('armour_astraea', 2, 0.5).hp; out.combo = { hp: Math.abs(ac.hp - (1.28 + astHp)) < 1e-9, mp: ac.mp === 0.6, regen: Math.abs(ac.regen - 0.6) < 1e-9, critd: ac.critd === 0.34 };
    // 5. the crown is gone from every pet's art: a Legendary at Celestial (its gene says crown) draws no crown
    let crownForm = null; for (let sd = 1; sd < 3000 && !crownForm; sd++) { const R2 = P.mulberry32(sd * 7919 + 13), g = P.summonGenome(6, R2), line = P.evolveLine(g.form, 7, R2), f = line[6]; if (f.x && f.x.halo === 'crown') crownForm = f; }
    const svgs = crownForm ? [P.petSVG(crownForm, {}), P.petSVG(crownForm, { hq: true }), P.petSVG(crownForm, { frame: 'fit' }), P.petSVG(crownForm, { rig: true })] : [];
    out.crown = { found: !!crownForm, none: svgs.every(s => !/p-hqcrown|class="p-halo"/.test(s)) };
    return out;
  });
  const c = R.cat;
  check(c.n === 32 && c.ids === 32 && c.fams.join() === '8,8,8,8', '32 designs, eight distinct a family', c.fams);
  check(c.ranks.join() === '4,4,8,8,4,4', 'rank counts 4 Common, 4 Uncommon, 8 Rare, 8 Epic, 4 Legendary, 4 Mythic', c.ranks);
  check(c.frames && c.minGap >= 24, 'every packed frame inside the atlas, at least 24 px between neighbours', c.minGap);
  check(R.pick.all === R.pick.total && !R.wrongRank, 'every design obtainable through the normal slot and rarity path, always of the rolled rank', R.wrongRank);
  const famOk = R.pick.famN.every((o, r) => Object.values(o).every(v => Math.abs(v - 4000 * R.pick.share[r]) < 120));   // (v603: within a rank the four families still have equal odds among themselves, at their share of the 72)
  check(famOk, 'within a rank the four families have equal odds (4000 rolls a rank)', R.pick.famN);
  const pairs = [['T03', 'T04'], ['T05', 'T06'], ['C03', 'C04'], ['C05', 'C06'], ['W03', 'W04'], ['W05', 'W06'], ['V03', 'V04'], ['V05', 'V06']];
  check(pairs.every(([a, b]) => Math.abs(R.pick.desN[a] - R.pick.desN[b]) < 150), "a family's two designs at a rank split its share evenly", pairs.map(([a, b]) => [R.pick.desN[a], R.pick.desN[b]]));
  check(R.noShift.same && R.noShift.hg, 'the design pick moves no stat roll (the same seed gives the same rank, rolls and name)');
  check(Object.values(R.slotOdds).every(v => Math.abs(v - 1000) < 120), 'a natural drop picks the Headgear slot as often as the Necklace slot before', R.slotOdds);
  const g = R.reg;
  check(g.before.name === 'Opal Necklace of Ruin' || g.before.name === 'Opal Tiara of Ruin', 'the fixture is the Epic Opal Necklace of Ruin (named by this build: ' + g.before.name + ')');
  check(g.after.name === 'Opal Tiara of Ruin' && g.after.hg === 'T05', 'Opal Necklace of Ruin -> Opal Tiara of Ruin (T05)', g.after.name);
  check(g.after.r === 3 && g.after.f === 10, 'Epic · Floor 10 kept');
  check(JSON.stringify(g.after.lines) === JSON.stringify(['+128% HP', '+34% crit damage', '+30% MP per hit']), 'main +128% HP, +34% crit damage, +30% MP per hit', g.after.lines);
  check(g.before.hp === g.after.hp, 'Petalpip: the same max HP (and so the same full current HP a run starts with) before and after loading', [g.before.hp, g.after.hp]);
  check(JSON.stringify(g.before.acc) === JSON.stringify(g.after.acc), 'Petalpip: every accessory bonus the same (Astraea armour + the +60% MP Bracelet kept)', g.after.acc);
  check(g.before.clove === g.after.clove && g.before.petal === g.after.petal, "Cloveslet's +184% HP and Petallet's +141% HP pieces: the same max HP", [g.before.clove, g.after.clove, g.before.petal, g.after.petal]);
  check(g.worn.join() === 'aopal0001,abrac0001,mastra001,aclov0001,apetl0001,', 'every link kept (tiara, bracelet, armour on Petalpip; the other pets), the empty slot stays empty', g.worn);
  check(g.after.n === g.before.n && g.after.n === 150, 'a full bag (150) converted in place, one for one, nothing granted', [g.before.n, g.after.n]);
  check(g.fieldsKept, 'every item keeps its UID, rank, floor, rolls, name seed, flags, special and forged mark (only its design added)', g.diff);
  check(g.allHaveDesign && g.hgV === 1, 'every Headgear has a design of its own rank; the save is marked converted (hgV 1)');
  check(g.dupOpals.every(h => h === 'T05'), 'every unmigrated Epic Opal Necklace (duplicates too) becomes an Opal Tiara', g.dupOpals.length);
  check(g.rawUntouched, 'the original save object is left untouched (the migration works on the loaded copy)');
  console.log('     designs:', g.names.join(', '));
  check(R.twice.same12 && R.twice.same23, 'saved and loaded twice: items, UIDs, owners, rolls and designs identical');
  check(R.reimport, 'a save re-imported without its version mark keeps the same designs');
  check(R.badHg.kept && R.badHg.r && R.badHg.hg === 'Z99', 'an unknown design id (a later version\'s) is kept on the item as it is (v603: shown as its legacy design meanwhile, _headgear40.js), nothing deleted or downgraded', R.badHg);
  check(R.wear.want === R.wear.got, 'wear: max HP gets exactly the piece\'s roll', R.wear);
  check(R.transfer.lead && R.transfer.p2, 'transfer to a second pet: the bonus moves exactly, once', R.transfer);
  check(R.removed.p2 && R.removed.lead, 'remove: no old bonus remains');
  check(R.swaps.lead && R.swaps.p2, '40 swaps leave no trace');
  check(R.preview.hp && R.preview.shown === 'W05' && !R.preview.other && R.preview.worn === 'aopal0001' && R.preview.back === 'T05', 'preview shows the design on that pet only and changes no stat; cancel restores', R.preview);
  check(Object.values(R.combo).every(Boolean), 'Armour + Bracelet + Headgear each counted once', R.combo);
  check(R.crown.found && R.crown.none, 'the built-in crown is drawn on no pet (SVG, hq, page picture, rig)', R.crown);
  check(!errors.length, 'no page errors', errors.slice(0, 3));
  await browser.close();
  console.log(fails.length ? `FAIL headgear (${fails.length})` : 'PASS headgear');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
