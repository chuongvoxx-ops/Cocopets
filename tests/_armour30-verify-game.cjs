// v596 AW: the kit's verify.cjs (the Fitting_Room assertion left out: that file was not supplied) run against the game's merged
// adapter (src/js/03b2b-armour30.js arm30Layout) in place of the kit's ArmourLayers.js. Needs the kit at /home/claude/work/armour30-kit
// (not in the repo) with verify-nofr.cjs beside it. usage: node tests/_armour30-verify-game.cjs
// The kit's verify.cjs maths run against the game's merged adapter (03b2b arm30Layout), not the kit's ArmourLayers.js.
const fs = require('fs'), vm = require('vm'), path = require('path');
const kit = '/home/claude/work/armour30-kit';
global.ACC_R = Array.from({ length: 6 }, () => ({ c: '#fff' })); global.ARM_BY_ID = {}; global.clamp = (v, a, b) => Math.max(a, Math.min(b, v)); global.self = global;
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'js', '03b2b-armour30.js'), 'utf8'));
const game = global.ARMOUR30, kapi = require(path.join(kit, 'ArmourLayers.js'));
const wrap = it => ({ src: it.frames, uv: it.frames, fit: it.fit });
const api = { buffer: () => game.buffer().map(q => { delete q.uv; return q; }), layout: (item, pose, out) => { if (!item) return game.layout(null, pose, out); const r = game.layout(wrap(item), pose, out); out.forEach(q => delete q.uv); return r; },
  draw: (ctx2, img, quads) => kapi.draw(ctx2, img, quads), drawPart: kapi.drawPart, prepareFamily: kapi.prepareFamily };
require.cache[require.resolve(path.join(kit, 'ArmourLayers.js'))].exports = api;
let src = fs.readFileSync(path.join(kit, 'verify-nofr.cjs'), 'utf8').replace("require('./armour-30.json')", `require('${kit}/armour-30.json')`).replace("require('./ArmourLayers.js')", `require('${kit}/ArmourLayers.js')`).replace("require('./reference/shoulder-poses.json')", `require('${kit}/reference/shoulder-poses.json')`).replace("path.join(__dirname,file)", `path.join('${kit}',file)`);
const m = new (require('module'))('/tmp/vg.cjs'); m.paths = module.paths; m._compile(src, '/tmp/vg.cjs');
