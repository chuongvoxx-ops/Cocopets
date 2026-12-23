// (AF-data) Ancient Forest: the runtime dataset (src/js/30a-forest-data.js, AF_DATA) against the survey it was made from
// (tools/forest/Ancient_Forest.json). Node only, no browser:   node tests/_forest-data.js
//   1. every check of the kit's verify_forest.py, made again on the GENERATED data (in the game's own units);
//   2. every coordinate, timing, name and count equal to the survey's, through the one mapping tile = (metre + OFF) * S;
//   3. ids and indices: unique, dense, in the survey's order (880 home slots, 144 seams, 72 traps, 36 devices, 36 courses);
//   4. stability: the importer run again gives the committed file byte for byte, twice; the coordinate fingerprint in the
//      file is the one worked out here from the parsed numbers.
// AF_NOPY=1 skips the two importer runs (a machine without python3); everything else still runs.
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..'), FILE = path.join(ROOT, 'src/js/30a-forest-data.js'), SRC = path.join(ROOT, 'tools/forest/Ancient_Forest.json'), IMP = path.join(ROOT, 'tools/forest-import.py');
let n = 0; const fails = [];
const ok = (c, msg) => { n++; if (!c) { fails.push(msg); if (fails.length <= 30) console.log('FAIL', msg); } };
const eq = (a, b, msg) => ok(a === b, `${msg}: ${JSON.stringify(a)} !== ${JSON.stringify(b)}`);
const text = fs.readFileSync(FILE, 'utf8');
const D = vm.runInNewContext(text + '\n;AF_DATA', {}, { filename: '30a-forest-data.js' });
const W = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const PADS = 'ABCDEFGHIJKLMNOP'.split(''), S = D.S, OFF = D.OFF;
const milli = v => Math.round(v * 1000), cm = v => Math.round(v * 100);
const tX = m => (cm(m) + OFF[0] * 100) * (S * 10), tY = m => (cm(m) + OFF[1] * 100) * (S * 10);   // metres -> thousandths of a tile (whole numbers)
const sameXY = (rt, mx, my, msg) => { eq(milli(rt[0]), tX(mx), msg + ' x'); eq(milli(rt[1]), tY(my), msg + ' y'); };
const sameP = (rt, src, org, msg) => { sameXY(rt, src[0] + org[0], src[1] + org[1], msg); eq(cm(rt[2]), cm(src[2]), msg + ' z'); };
/* a distance in design metres between two runtime points [tile x, tile y, metres z] (as the kit measures: in three dimensions) */
const distM = (p, q) => Math.hypot((p[0] - q[0]) / S, (p[1] - q[1]) / S, p[2] - q[2]);
function connected(nodes, edges) { const all = new Set(nodes), seen = new Set([nodes[0]]); for (;;) { const k = seen.size; for (const [a, b] of edges) if (all.has(a) && all.has(b) && (seen.has(a) || seen.has(b))) { seen.add(a); seen.add(b); } if (k === seen.size) break; } return seen.size === all.size; }

/* ---- 0. the header ---- */
eq(D.schema, 'cocopets.ancient-forest.runtime.v1', 'schema'); eq(D.source, W.schema, 'source schema'); eq(S, 0.5, 'S'); ok(D.MW % D.SECTOR === 0 && D.MH % D.SECTOR === 0, 'the map is whole sectors');
ok(text.includes(crypto.createHash('sha256').update(fs.readFileSync(SRC)).digest('hex')), 'the file names the survey it was made from (sha256)');

/* ---- 1. the kit's verifier, on the generated data ---- */
const byId = new Map(D.districts.map(z => [z.id, z]));
eq(D.districts.length, 12, 'districts'); ok(D.districts.every((z, i) => z.id === i + 1 && z.key === 'AF' + String(i + 1).padStart(2, '0')), 'district ids 1..12 in order');
eq(D.passages.length, 23, 'passages'); eq(new Set(D.passages.map(e => [e.a, e.b].sort((p, q) => p - q).join('-'))).size, 23, 'passage pairs unique');
const pairs = D.passages.map(e => [e.a, e.b]);
ok(connected(D.districts.map(z => z.id), pairs), 'the twelve districts are one connected region');
for (const e of D.passages) {
  ok(e.grade < 0.32, `${e.id} grade < 0.32`);
  [[e.a, e.b, e.ga, 0], [e.b, e.a, e.gb, e.spine.length - 1]].forEach(([me, other, pad, k]) => { const z = byId.get(me); eq(z.gates[String(other)], pad, `${e.id} gate pad of ${me} toward ${other}`); eq(JSON.stringify(e.spine[k]), JSON.stringify(z.pads[pad]), `${e.id} spine end at ${z.key}:${pad}`); });
}
const slots = [], sites = [], mons = new Set(), els = new Set(); let trapN = 0;
for (const z of D.districts) {
  eq(Object.keys(z.pads).join(''), PADS.join(''), `${z.key} pads A..P`);
  const kinds = { p: 0, j: 0, t: 0 }; z.links.forEach(l => { kinds[l.k]++; });
  eq(kinds.j, 3, `${z.key} jump links`); eq(kinds.t, 3, `${z.key} traverse links`);
  const paths = z.links.filter(l => l.k === 'p');
  ok(connected(PADS, paths.map(l => [l.ab[0], l.ab[1]])), `${z.key} every pad reachable on foot`);
  eq(z.habitats.length, 12, `${z.key} habitats`); eq(z.habitats.reduce((a, h) => a + h.rich, 0), 2, `${z.key} rich seams`);
  const pop = z.habitats.reduce((a, h) => a + h.slots.length, 0); ok(pop >= 60 && pop <= 80 && pop === z.pop, `${z.key} population ${pop}`);
  eq(z.traps.length, 6, `${z.key} traps`); eq(z.gather.length, 6, `${z.key} gather`);
  const pathSet = new Set(paths.map(l => l.ab));
  for (const t of z.traps) { trapN++; ok(pathSet.has(t.on), `${t.id} on a path`); ok(!!D.trapTypes[t.type], `${t.id} type`);
    for (const l of z.links) for (const p of (l.sock || []).concat(l.land || [])) ok(distM(p, t.at) >= 6, `${t.id} >= 6 m from ${l.ab}'s socket or landing (${distM(p, t.at).toFixed(2)})`); }
  for (const h of z.habitats) {
    for (const l of z.links) for (const p of (l.sock || [])) ok(distM(p, h.ore) >= 4, `${h.id} seam >= 4 m from ${l.ab}'s socket`);
    sites.push(h.id); h.slots.forEach((s, i) => slots.push(`${h.id}-${String(i + 1).padStart(2, '0')}`)); mons.add(D.species[h.sp].name); els.add(D.elements[h.el]);
  }
}
eq(slots.length, 880, 'home slots'); eq(new Set(slots).size, 880, 'home slot ids unique'); eq(sites.length, 144, 'seams'); eq(new Set(sites).size, 144, 'seam ids unique'); eq(trapN, 72, 'traps');
eq(els.size, 8, 'elements used'); eq([...els].sort().join(), D.elements.slice().sort().join(), 'elements = the gem roles'); eq(D.gems.length, 8, 'gems');
eq(mons.size, 7, 'species used'); eq([...mons].sort().join(), D.species.map(m => m.name).sort().join(), 'species = the bestiary');
eq(D.bosses.length, 7, 'bosses'); eq(D.defaults.bossCap, 3, 'boss cap');
for (const b of D.bosses) { ok(connected(b.homes, pairs), `${b.id} homes connected`); eq(b.moves.length, 6, `${b.id} moves`); ok(b.homes.every(h => byId.get(h).bosses.includes(b.id)), `${b.id} listed in each home district`); }
eq(new Set(D.bosses.flatMap(b => b.moves.map(m => m.name))).size, 42, 'move names unique');

/* ---- 2. against the survey, number for number ---- */
eq(JSON.stringify(D.counts), JSON.stringify({ districts: 12, pads: 192, passages: 23, sites: 144, slots: 880, traps: 72, devices: 36, jumps: 36, species: 7, bosses: 7, moves: 42 }), 'counts');
const dd = W.designDefaults, df = D.defaults;
eq(JSON.stringify([df.oreS, df.richOreS, df.herbS, df.mineHitsS, df.bossCap, df.flightHP, df.pursuitS, df.clashChance, df.clashLimitS, df.clashCooldownS, df.repopS, df.bossReplaceS, df.calmRoamS]), JSON.stringify([dd.regularOreS, dd.richOreS, dd.herbsS, dd.harvestHitsS, dd.bossCap, dd.flightHP, dd.pursuitS, dd.clashChance, dd.clashLimitS, dd.clashCooldownS, dd.repopulateDelayS, dd.bossReplaceS, dd.calmRoamS]), 'design defaults');
eq(D.gems.join(), Object.values(W.gemRoles).join(), 'gem names'); eq(D.elements.join(), Object.keys(W.gemRoles).map(s => s.toLowerCase()).join(), 'element keys');
const spIx = Object.fromEntries(W.species.map((m, i) => [m.name, i])), elIx = Object.fromEntries(Object.keys(W.gemRoles).map((e, i) => [e, i]));
W.species.forEach((m, i) => { const r = D.species[i]; eq(r.name, m.name, 'species name'); eq(r.el, m.element.toLowerCase(), 'species element'); eq(r.part, m.part, 'species part'); eq(r.slot, m.slot.toLowerCase(), 'species slot'); eq(r.behaviour, m.behaviour, 'species behaviour'); ok(/^[a-z]{2,24}$/.test(r.mon), `species key ${r.mon} fits the save's monster-book keys`); });
for (const k of Object.keys(W.traps)) { const a = W.traps[k], b = D.trapTypes[k]; eq(JSON.stringify([b.name, b.tell, b.active, b.reset, b.effect]), JSON.stringify([a.name, a.tellS, a.activeS, a.resetS, a.effect]), `trap type ${k}`); }
eq(Object.keys(D.trapTypes).join(''), Object.keys(W.traps).join(''), 'trap type keys');
W.bosses.forEach((b, i) => { const r = D.bosses[i]; eq(r.name, b.name, 'boss name'); eq(r.ix, i, 'boss index'); eq(r.el, b.element.toLowerCase(), 'boss element'); eq(r.homes.join(), b.homes.join(), 'boss homes'); eq(r.trophy, b.trophy, 'boss trophy'); eq(r.trail, b.trail, 'boss trail'); eq(r.kind, b.kind, 'boss kind');
  b.moves.forEach((m, j) => { const q = r.moves[j]; eq(JSON.stringify([q.name, q.w, q.a, q.r, q.cd, q.p, q.tell, q.attack, q.counter]), JSON.stringify([m.name, m.windup, m.active, m.recovery, m.cooldown, m.power, m.tell, m.attack, m.counter]), `${r.id} move ${j + 1}`); eq(q.ix, i * 6 + j, 'move index'); eq(q.id, r.id + (j + 1), 'move id'); }); });
let s0 = 0, siteIx = 0, trapIx = 0, devIx = 0, jumpIx = 0; const allX = [], allY = [];
W.districts.forEach((z, i) => { const r = D.districts[i], org = z.origin, K = r.key;
  eq(r.name, z.name, K + ' name'); eq(r.band, z.band, K + ' band'); eq(r.camp, z.camp, K + ' camp'); eq(r.arena, z.arena, K + ' arena'); eq(r.altM, z.altitudeM, K + ' altitude'); eq(r.riseM, z.riseM, K + ' rise'); eq(r.pad0, i * 16, K + ' pad0');
  eq(milli(r.arenaR), cm(z.arenaRadiusM) * S * 10, K + ' arena radius'); eq(JSON.stringify(r.gates), JSON.stringify(z.gatePads), K + ' gates'); eq(r.bosses.join(), z.possibleBosses.map(s => s.toLowerCase().replace(/[^a-z]/g, '')).join(), K + ' bosses');
  eq(JSON.stringify([r.vista, r.route, r.secret, r.flora, r.colour]), JSON.stringify([z.vista, z.route, z.secret, z.flora, z.colour]), K + ' texts');
  sameXY(r.plot, org[0], org[1], K + ' plot origin'); eq(milli(r.plot[2]), 320 * S * 1000, K + ' plot width'); eq(milli(r.plot[3]), 240 * S * 1000, K + ' plot height'); sameXY(r.centre, z.centre[0], z.centre[1], K + ' centre');
  allX.push(r.plot[0], r.plot[0] + r.plot[2]); allY.push(r.plot[1], r.plot[1] + r.plot[3]);
  for (const p of PADS) { sameP(r.pads[p], z.pads[p], org, `${K}:${p}`); allX.push(r.pads[p][0]); allY.push(r.pads[p][1]); }
  eq(r.links.length, z.links.length, K + ' links'); let nj = 0, nt = 0;
  z.links.forEach((l, k) => { const q = r.links[k]; eq(q.ab, l.ab, `${K} link ${k}`); eq(q.k, l.kind[0], `${K} link ${l.ab} kind`);
    const A = r.pads[l.ab[0]], B = r.pads[l.ab[1]];
    if (l.kind === 'path') ok(Math.abs(q.len - Math.hypot(A[0] - B[0], A[1] - B[1])) < 0.002, `${K} ${l.ab} length`);
    if (l.kind === 'jump') { nj++; eq(q.id, `${K}-J${nj}`, 'course id'); eq(q.ix, jumpIx++, 'course index'); eq(q.gap, l.gapFractions, `${K} ${l.ab} gap`); eq(q.land.length, l.landings.length, `${K} ${l.ab} landings`); l.landings.forEach((p, m) => sameP(q.land[m], p, org, `${K} ${l.ab} landing ${m}`)); }
    if (l.kind === 'traverse') { nt++; eq(q.id, `${K}-V${nt}`, 'device id'); eq(q.ix, devIx++, 'device index'); eq(q.name, l.name, 'device name'); eq(q.name, z.devices[nt - 1], 'device order'); eq(cm(q.apexZ), cm(l.apexZ), `${K} ${l.ab} apex`); l.sockets.forEach((p, m) => sameP(q.sock[m], p, org, `${K} ${l.ab} socket ${m}`)); } });
  z.habitats.forEach((h, k) => { const q = r.habitats[k]; eq(q.id, h.id, 'habitat id'); eq(q.ix, siteIx++, 'seam index'); eq(q.pad, h.pad, h.id + ' pad'); eq(q.sp, spIx[h.monster], h.id + ' species'); eq(q.el, elIx[h.element], h.id + ' element'); eq(q.rich, h.rich ? 1 : 0, h.id + ' rich'); eq(q.s0, s0, h.id + ' first slot index');
    sameP(q.ore, h.ore, org, h.id + ' ore'); sameP(q.pack, h.packCentre, org, h.id + ' pack centre'); eq(q.slots.length, h.count, h.id + ' slots');
    h.slots.forEach((s, m) => { eq(`${q.id}-${String(m + 1).padStart(2, '0')}`, s.id, 'slot id rule'); eq(milli(q.slots[m][0]), cm(s.offsetXY[0]) * S * 10, s.id + ' dx'); eq(milli(q.slots[m][1]), cm(s.offsetXY[1]) * S * 10, s.id + ' dy'); eq(q.slots[m][2], s.refillS, s.id + ' refill'); ok(s.refillS >= 90 && s.refillS <= 114, s.id + ' refill is 90 s + a stagger of 0..24'); });
    s0 += h.count; });
  z.traps.forEach((t, k) => { const q = r.traps[k]; eq(q.id, `${K}-T${k + 1}`, 'trap id'); eq(q.ix, trapIx++, 'trap index'); eq(q.on, t.on, q.id + ' edge'); eq(q.type, t.type, q.id + ' type'); sameP(q.at, t.at, org, q.id); });
  z.gather.forEach((g, k) => { const q = r.gather[k]; eq(JSON.stringify([q.id, q.pad, q.type]), JSON.stringify([`${K}-G${k + 1}`, g.pad, g.type]), `${K} gather ${k}`); });
  eq(r.water.length, z.water.length, K + ' water'); z.water.forEach((p, k) => sameXY(r.water[k], p[0] + org[0], p[1] + org[1], `${K} water ${k}`)); });
W.passages.forEach((e, i) => { const r = D.passages[i]; eq(JSON.stringify([r.id, r.ix, r.name, r.a, r.b, r.ga, r.gb, r.grade]), JSON.stringify([`AFP${String(i + 1).padStart(2, '0')}`, i, e.name, e.areas[0], e.areas[1], e.gates[0], e.gates[1], e.grade]), `passage ${i}`);
  eq(r.spine.length, e.spine.length, r.id + ' spine'); e.spine.forEach((p, k) => { sameP(r.spine[k], p, [0, 0], `${r.id} spine ${k}`); allX.push(r.spine[k][0]); allY.push(r.spine[k][1]); });
  let L = 0; for (let k = 1; k < r.spine.length; k++) L += Math.hypot(r.spine[k][0] - r.spine[k - 1][0], r.spine[k][1] - r.spine[k - 1][1]); ok(Math.abs(L - r.len) < 0.01, r.id + ' length'); });
ok(Math.min(...allX) >= 8 && Math.min(...allY) >= 8 && Math.max(...allX) <= D.MW - 8 && Math.max(...allY) <= D.MH - 8, `the region sits inside the ${D.MW} x ${D.MH} map with a rim (${Math.min(...allX)}..${Math.max(...allX)}, ${Math.min(...allY)}..${Math.max(...allY)})`);

/* ---- 3. the coordinate fingerprint: worked out here from the parsed numbers, as the importer does from its integers ---- */
{ const h = crypto.createHash('sha256'), add = (...a) => h.update(a.join('|') + '\n');
  for (const d of D.districts) { add('D', d.key, ...d.plot, ...d.centre, d.arenaR); for (const k of PADS) add('P', d.key, k, ...d.pads[k]);
    for (const l of d.links) add('L', d.key, l.ab, l.k, l.len, ...(l.land || []).concat(l.sock || []).flat(), l.apexZ == null ? '' : l.apexZ);
    for (const hb of d.habitats) add('H', hb.id, ...hb.ore, ...hb.pack, ...hb.slots.flat()); for (const t of d.traps) add('T', t.id, ...t.at); for (const p of d.water) add('W', d.key, ...p); }
  for (const e of D.passages) add('S', e.id, e.len, ...e.spine.flat());
  eq(h.digest('hex'), D.coordSha, 'coordinate fingerprint (a number that does not survive a parse and print unchanged would show here)'); }

/* ---- 4. stability: the importer again, twice, byte for byte the committed file ---- */
if (process.env.AF_NOPY === '1') console.log('(AF_NOPY=1: the importer was not run again)');
else { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'af-data-'));
  for (const k of [1, 2]) { const out = path.join(tmp, `run${k}.js`); const r = cp.spawnSync('python3', [IMP, SRC, '--out', out], { encoding: 'utf8' }); eq(r.status, 0, `importer run ${k} exits 0 (${(r.stderr || '').trim().split('\n').pop()})`); ok(fs.existsSync(out) && fs.readFileSync(out).equals(fs.readFileSync(FILE)), `importer run ${k} is byte-identical to src/js/30a-forest-data.js`); }
  fs.rmSync(tmp, { recursive: true, force: true }); }

console.log(`${n} checks, ${fails.length} failed`);
if (fails.length) { console.log('FAILED'); process.exit(1); }
console.log('Forest data passed. 12 connected districts, 23 passages, 144 seams, 880 slots, 72 traps, 7 regular species, 7 bosses and 42 moves.');
