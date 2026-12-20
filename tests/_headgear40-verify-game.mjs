// v603 HG2 (Headgears II): the kit's verify.mjs run unchanged with the game's placement code (src/js/03b3b-headgear40.js
// hgKitPlace: the kit's placeHeadgear as the game runs it) in place of the kit's Headgear.mjs placeHeadgear / drawHeadgear,
// the game's 40 catalogue rows checked against the kit's headgears-40.json field for field, the merged registry (72, no clash,
// a repeat import adds nothing, rank buckets 8/8/16/16/12/12), the packed frames inside their 1024 x 512 textures 24 px apart,
// the game's placement (hgPlace40 on hgSocket40) against the kit's placeHeadgear on the five reference sockets, the drop pick
// (every one of the 72 reachable, uniform within the rank), and the legacy Necklace conversion and old-save migration giving
// exactly the results of the v602 code (src/js/03b3-headgear.js at v602, from git) for 6 x 600 items, the Petalpip Opal case
// and unknown future ids kept. Needs the kit at /home/claude/work/headgear40-kit (not in the repo; HEADGEAR40_KIT overrides).
// usage: node tests/_headgear40-verify-game.mjs
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import os from 'node:os'; import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), kit = process.env.HEADGEAR40_KIT || '/home/claude/work/headgear40-kit';
const src = f => fs.readFileSync(path.join(ROOT, 'src', 'js', f), 'utf8');
function sandbox() {
  const g = { ACC_R: Array.from({ length: 6 }, () => ({ c: '#fff' })), ACC_MAT: [['Copper', 'Tin', 'Bone'], ['Bronze', 'Jade', 'Quartz'], ['Silver', 'Sapphire', 'Moonstone'], ['Gold', 'Amethyst', 'Opal'], ['Platinum', 'Sunstone', 'Dragonbone'], ['Starlight', 'Celestial', 'Aether']],
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)), numOr: (v, d, a, b) => { v = +v; return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; }, console, Math, JSON, Object, Array, String, Number, Set, Map, WeakMap, Promise, setTimeout: () => 0 };
  g.self = g; return vm.createContext(g);
}
// the game now
const G = sandbox(); vm.runInContext(src('03b3-headgear.js') + '\n' + src('03b3b-headgear40.js') + '\n;self.__x = { hgLegacy, hgPick, hgDropPick, migrateHeadgear, hgDesignId, hgJoin40, HG40_ITEMS, HG_ALL, HG_BY_ID };', G);
const H = G.HEADGEAR, X = G.__x;
// the v602 code, from git
const v602 = execFileSync('git', ['-C', ROOT, 'show', '07f050b:src/js/03b3-headgear.js'], { encoding: 'utf8' });
const O = sandbox(); vm.runInContext(v602 + '\n;self.__x = { hgLegacy, hgPick, migrateHeadgear, hgDesignId };', O); const OX = O.__x;
const db = JSON.parse(fs.readFileSync(path.join(kit, 'headgears-40.json'), 'utf8')), all = JSON.parse(fs.readFileSync(path.join(kit, 'headgears.json'), 'utf8'));
const ranks = db.rankOrder, J = x => JSON.parse(JSON.stringify(x));   // (values from the vm realm compared as plain data)
// 1. the catalogue against the kit's
assert.equal(H.ITEMS40.length, 40); assert.equal(H.ALL.length, 72); assert.equal(H.CLASH.length, 0); assert.equal(H.ITEMS.length, 32);
db.items.forEach((it, i) => { const D = H.ITEMS40[i];
  assert.deepEqual(J([D.id, D.code, 'hg_' + D.fam, D.name, ranks[D.r], D.style, D.desc, D.src, D.anchor, D.wih, D.bands, D.pair]), [it.id, it.code, it.family, it.name, it.rarity, it.style, it.description, it.rect, it.anchor, it.widthInHeads, it.eyeBands, it.armourId], it.code);
  assert.equal(H.BY_ID[it.id], D); const f = D.frame;
  assert(f.every(Number.isInteger) && f[0] >= 12 && f[1] >= 12 && f[0] + f[2] <= 1024 - 12 && f[1] + f[3] <= 512 - 12, it.code + ' frame');
  assert(Math.abs(f[2] / f[3] - it.rect[2] / it.rect[3]) < 0.01 && (f[3] === 232 || f[2] === 316), it.code + ' frame aspect / size'); });
for (const k of Object.keys(H.FAMS40)) { const F = H.ITEMS40.filter(D => D.fam === k).map(D => D.frame); assert.equal(F.length, 5);
  F.forEach((a, i) => F.forEach((b, j) => { if (i < j) assert(a[0] + a[2] + 24 <= b[0] || b[0] + b[2] + 24 <= a[0] || a[1] + a[3] + 24 <= b[1] || b[1] + b[3] + 24 <= a[1], k + ' gap'); })); }
// the original 32 untouched: their records as v602 had them (same ids, order, every field)
assert.deepEqual(JSON.parse(JSON.stringify(H.ITEMS)), JSON.parse(JSON.stringify(O.HEADGEAR.ITEMS)));
// the kit's ids of the 32 match its catalogue; one registry; ids, codes and names unique
all.items.slice(0, 32).forEach(it => assert.equal(H.KIT32[it.code], it.id, it.code));
assert.equal(new Set(H.ALL.map(D => D.id)).size, 72); assert.equal(new Set(H.ALL.map(D => D.code || D.id)).size, 72); assert.equal(new Set(H.ALL.map(D => D.name)).size, 72);
assert.deepEqual(J(H.ALL_RANK.map(L => L.length)), [8, 8, 16, 16, 12, 12]); assert.deepEqual(ranks.map((r, i) => H.ITEMS40.filter(D => D.r === i).length), [4, 4, 8, 8, 8, 8]);
// a repeat import adds nothing; a genuine conflict is reported, never merged
const again = X.hgJoin40(X.HG40_ITEMS); assert.equal(again.added.length, 0); assert.equal(again.same.length, 40); assert.equal(H.ALL.length, 72);
const clash = X.hgJoin40([{ ...X.HG40_ITEMS[0], name: 'Conflict' }, { ...X.HG40_ITEMS[1], id: 'hg_new_thing', code: 'C02' }, { ...X.HG40_ITEMS[2], id: 'hg_opal', code: 'HZ99' }]);
assert.deepEqual([clash.added.length, clash.clash.length, H.ALL.length], [0, 3, 72]); assert.equal(H.BY_ID.hg_acorn_beret.name, 'Acorn Beret');
console.log('PASS game catalogue: 40 rows equal the kit; 72 designs, one registry, no clash; repeat import adds nothing; conflicts reported; ranks 8/8/16/16/12/12 (new 4/4/8/8/8/8); frames 24 px apart; the 32 records identical to v602');
// 2. the kit's verify.mjs, unchanged, with the game's placement in place of the kit's
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hg40-verify-'));
for (const n of ['headgears.json', 'headgears-40.json', 'art', 'sprites', 'reference']) fs.symlinkSync(path.join(kit, n), path.join(tmp, n));
fs.copyFileSync(path.join(kit, 'verify.mjs'), path.join(tmp, 'verify.mjs'));
globalThis.__hgGamePlace = (d, socket, out) => { const o = H.kitPlace({ src: d.rect, anchor: d.anchor, wih: d.widthInHeads, bands: d.eyeBands }, socket, out || {}); delete o.limit; delete o.bottom; return o; };
fs.writeFileSync(path.join(tmp, 'Headgear.mjs'), `export { mergeHeadgears, makeHeadgearIndex } from ${JSON.stringify(pathToFileURL(path.join(kit, 'Headgear.mjs')).href)}
export function placeHeadgear(design, socket, out = {}) { return globalThis.__hgGamePlace(design, socket, out) }
export function drawHeadgear(ctx, image, design, socket, scratch) { const frame = placeHeadgear(design, socket, scratch); const [x, y, w, h] = design.rect; ctx.drawImage(image, x, y, w, h, frame.x, frame.y, frame.width, frame.height); return frame }
`);
await import(pathToFileURL(path.join(tmp, 'verify.mjs')).href);
// and the game's own hgPlace40 on the reference sockets: the same contact as the kit's placeHeadgear (the forehead floor never moves
// these: it only applies over 3 % of B under a skull's top), at least 4 % of the head width over the eyes inside the eye span
const { placeHeadgear: kitPlace } = await import(pathToFileURL(path.join(kit, 'Headgear.mjs')).href);
const scenes = JSON.parse(fs.readFileSync(path.join(kit, 'reference', 'scenes.json'), 'utf8')); let n = 0;
for (const { head } of scenes) for (const it of db.items) { const D = H.BY_ID[it.id];
  // a head record as hgAnchor gives one, its forehead socket (min(eye - 0.12 B, top + 0.22 B)) at the scene's y, its eyes the scene's
  const r = 6, B = head.headWidth, A = { B, cx: head.x, eye: head.y + 0.12 * B, top: head.y - 0.22 * B + 1, eyes: [[head.x - head.eyeHalfSpan + r, head.eyeTop + r, r], [head.x + head.eyeHalfSpan - r, head.eyeTop + r, r]] };
  const S = H.socket40(A, {}), Q = H.place40(D, A, {}), K = kitPlace(it, { ...head, y: S.y });
  assert(Math.abs(S.y - head.y) < 1e-6 && Math.abs(S.eyeTop - head.eyeTop) < 1e-6 && Math.abs(S.eyeHalfSpan - head.eyeHalfSpan) < 1e-6, 'socket');
  assert(Math.abs((Q.x - Q.w / 2) - K.x) < 1e-6 && Math.abs(Q.top - K.y) < 1e-6 && Math.abs(Q.w - K.width) < 1e-6 && Math.abs(Q.h - K.height) < 1e-6, it.code + ' place40 = kit');
  const band = it.eyeBands.find(b => head.eyeHalfSpan / head.headWidth <= b[0]);
  assert(Q.top + Q.h * (band ? band[1] : 1) <= head.eyeTop - 0.04 * head.headWidth + 1e-6, it.code + ' eye clearance'); n++; }
console.log(`PASS the game's hgPlace40 equals the kit's placeHeadgear on the 5 reference sockets x 40 designs (${n}), band >= 4 % of the head width over the eyes`);
// 3. drops: rank first (the game's), then a uniform pick among ALL designs of that rank
const seen = {}; let bad = 0;
for (let r = 0; r < 6; r++) { const L = H.ALL_RANK[r], cnt = Object.fromEntries(L.map(id => [id, 0])), N = 60000;
  for (let i = 0; i < N; i++) { const id = X.hgDropPick(r, 'a' + (i * 2654435761 >>> 0).toString(36) + r); cnt[id]++; seen[id] = 1; if (H.BY_ID[id].r !== r) bad++; }
  const dev = Math.max(...L.map(id => Math.abs(cnt[id] / N - 1 / L.length) * L.length)); assert(dev < 0.06, 'uniform r' + r + ' ' + dev); }
assert.equal(bad, 0); assert.equal(Object.keys(seen).length, 72); assert(H.ITEMS40.every(D => seen[D.id]));
console.log('PASS drops: every one of the 72 (all 40 new) reachable, always of the rolled rank, uniform within it (60 000 picks a rank, within 6 %)');
// 4. legacy: the old Necklace conversion and the save migration give exactly v602's results
let same = 0; for (let r = 0; r < 6; r++) for (let i = 0; i < 600; i++) for (const nm of [0, 1, 2]) { const a = { u: 'a' + (i * 7919 + r * 131).toString(36).padStart(6, '0'), t: 'necklace', r, nm, s: { hp: 0.5 } };
  assert.equal(X.hgLegacy(a), OX.hgLegacy(a)); assert.equal(X.hgDesignId(a), OX.hgDesignId(a)); same++; }
const save = () => ({ accs: [{ u: 'aopal0001', t: 'necklace', r: 3, s: { hp: 1.28, critd: 0.34, regen: 0.3 }, f: 10, nm: 2 }, ...Array.from({ length: 300 }, (_, i) => ({ u: 'aleg' + i.toString(36).padStart(4, '0'), t: ['necklace', 'ring', 'bracelet'][i % 3], r: i % 6, nm: i % 3, s: { hp: 0.4 }, f: 3 })), { u: 'afut00001', t: 'necklace', r: 5, s: { hp: 2.5 }, f: 60, nm: 0, hg: 'hg_some_future_hat' }] });
const s1 = save(), s2 = save(); const n1 = X.migrateHeadgear(s1), n2 = OX.migrateHeadgear(s2);
const strip = s => JSON.stringify(s.accs.filter(a => a.u !== 'afut00001'));
assert.equal(strip(s1), strip(s2)); assert.equal(n1, n2 - 1, 'count: v602 replaced the future id; v603 keeps it'); assert.equal(s1.accs[0].hg, 'T05');
assert.equal(s1.accs.at(-1).hg, 'hg_some_future_hat'); assert.equal(X.hgDesignId(s1.accs.at(-1)), X.hgLegacy(s1.accs.at(-1)));
const s3 = JSON.parse(JSON.stringify(s1)); X.migrateHeadgear(s3); assert.equal(JSON.stringify(s3), JSON.stringify(s1));
// an owned piece keeps its saved design whatever the catalogue: a new design stays, an old one stays
for (const id of ['hg_kitsune_crest', 'T05', 'V08']) assert.equal(X.hgDesignId({ u: 'akeep0001', t: 'necklace', r: 0, nm: 0, hg: id }), id);
console.log(`PASS legacy: ${same} old Necklaces resolve exactly as v602 (incl. Epic Opal -> T05); the save migration gives v602's designs item for item; a future id is kept on disk, shown as its legacy design; migrating twice changes nothing; saved designs never rerolled`);
fs.rmSync(tmp, { recursive: true, force: true });
