// v601 (Armour II): the second kit's verify.cjs run unchanged against the game's merged adapter (src/js/03b2b-armour30.js
// arm30Layout) in place of the kit's ArmourLayers.js, and the game's catalogue rows for the forty checked against the kit's
// manifest (ids, codes, families, names, ranks, roles, materials, descriptions, suggested headgear, every source rectangle,
// every fit number; the packed rectangles inside their 1024 texture with the gaps kept). Needs the kit at
// /home/claude/work/armour40-kit (not in the repo). usage: node tests/_armour40-verify-game.cjs
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert/strict');
const kit = process.env.ARMOUR40_KIT || '/home/claude/work/armour40-kit';
global.ACC_R = Array.from({ length: 6 }, () => ({ c: '#fff' })); global.ARM_BY_ID = {}; global.clamp = (v, a, b) => Math.max(a, Math.min(b, v)); global.self = global;
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'js', '03b2b-armour30.js'), 'utf8'));
const game = global.ARMOUR30, db = JSON.parse(fs.readFileSync(path.join(kit, 'armour-40.json'), 'utf8'));
// 1. the catalogue against the manifest
assert.equal(game.ITEMS40.length, 40); assert.equal(game.ALL.length, 70); assert.equal(game.CLASH.length, 0);
db.items.forEach((it, i) => { const D = game.ITEMS40[i];
  assert.deepEqual([D.id, D.code, D.fam, D.name, db.ranks[D.r], D.role, D.materials, D.desc, D.pair], [it.id, it.code, it.family, it.name, it.rank, it.role, it.materials, it.description, it.stylePair], it.code);
  assert.deepEqual(D.src, { chest: it.frames.chest, left: it.frames.left, right: it.frames.right }, it.code);
  assert.deepEqual(D.fit, { centreDepth: it.fit.centreDepth, heightPerWidth: it.fit.heightPerWidth, shoulderScale: it.fit.shoulderScale }, it.code);
  const T = game.texOf(D.fam); for (const p of ['chest', 'left', 'right']) { const u = D.uv[p], s = D.src[p]; assert(u.every(Number.isInteger) && u[0] >= 18 && u[1] >= 18 && u[0] + u[2] + 18 <= T && u[1] + u[3] + 18 <= T, it.code + p);
    assert(Math.abs(u[2] / u[3] - s[2] / s[3]) < 0.02, it.code + p + ' aspect'); } });
for (const k of Object.keys(db.families)) { const R = game.ITEMS40.filter(D => D.fam === k).flatMap(D => ['chest', 'left', 'right'].map(p => D.uv[p]));
  R.forEach((a, i) => R.forEach((b, j) => { if (i < j) assert(a[0] + a[2] + 18 <= b[0] || b[0] + b[2] + 18 <= a[0] || a[1] + a[3] + 18 <= b[1] || b[1] + b[3] + 18 <= a[1], k + ' gap'); })); }
assert.deepEqual(game.ALL_RANK.map(L => L.length), [9, 9, 13, 13, 13, 13]);
console.log('PASS game catalogue: 40 rows equal the manifest; 70 designs; ranks 9/9/13/13/13/13; packed frames 18 px apart');
// 2. the kit's verify.cjs, unchanged, with the game's adapter as its ArmourLayers.js
const kapi = require(path.join(kit, 'ArmourLayers.js'));
const wrap = it => ({ src: it.frames, uv: it.frames, fit: it.fit });
const api = { buffer: () => game.buffer().map(q => { delete q.uv; return q; }), layout: (item, pose, out) => { if (!item) return game.layout(null, pose, out); const r = game.layout(wrap(item), pose, out); out.forEach(q => delete q.uv); return r; },
  draw: (c, img, q) => kapi.draw(c, img, q), drawPart: kapi.drawPart, prepareFamily: kapi.prepareFamily };
require.cache[require.resolve(path.join(kit, 'ArmourLayers.js'))].exports = api;
const m = new (require('module'))(path.join(kit, 'verify.cjs')); m.filename = path.join(kit, 'verify.cjs'); m.paths = require('module')._nodeModulePaths(kit);
m._compile(fs.readFileSync(path.join(kit, 'verify.cjs'), 'utf8'), path.join(kit, 'verify.cjs'));
