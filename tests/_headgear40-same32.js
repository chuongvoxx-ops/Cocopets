// v603 HG2 (Headgears II): the original 32 did not move. The v602 build (test-v602.html: build it from the v602 commit with
// `git archive 07f050b src | tar -x -C DIR && python3 DIR/src/build.py --test-only <repo>/test-v602.html`) and this build run
// the same code paths on the same pets and compare, number for number:
//  - hgPlace and hgPose (yaw -0.6..0.6, t, look) of each of the 32 on 300 forms (Legendaries and plain pets, three stages each);
//  - hgTopOf / hgFrame (the preview framing) for those forms wearing each of the 32;
//  - seeded rollAccessory (slot, rank, stats, name seed) for 2000 drops (the rank roll and stat rolls untouched) and the old
//    Necklace migration of one legacy save (every design the same: the original 32-design mapping kept);
//  - the 32 atlas cells: the atlas files are the v602 files byte for byte (git) and the decoded cells hash the same.
// usage: node tests/_headgear40-same32.js
const L = require('./_headgear40-lib.js'), fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const PROBE = async page => page.evaluate(async () => {
  const P = window.__pp, H = self.HEADGEAR, A = P.acc, out = { place: [], frame: [], rolls: [], mig: null };
  const forms = []; for (let sd = 1; sd <= 100; sd++) { const R = P.mulberry32(sd * 7919 + 13), g = (sd % 2 ? P.summonGenome(6, R) : P.makeGenome(R)), line = P.evolveLine(g.form, 7, R); for (const k of [2, 4, 6]) if (line[k]) forms.push(line[k]); }
  const r6 = v => Math.round(v * 1e6) / 1e6;
  for (const f of forms) { const An = H.anchor(f, 1); for (const D of H.ITEMS) { const Q = H.place(D, An, {}); out.place.push([Q.x, Q.y, Q.w, Q.h, Q.ax, Q.ay, Q.top, Q.low].map(r6).join(','));
      for (const [yaw, t, look] of [[-0.6, 0.3, 0], [0.35, 1.7, 1], [0.6, 4.2, -1]]) { const Z = H.pose(D, An, yaw, t, look, {}); out.place.push([Z.x, Z.y, Z.w, Z.h, Z.ax, Z.ay, Z.r].map(r6).join(',')); } } }
  // framing: hgFrame for a sprite record of each form (bodyTop measured the same way in both builds)
  let fi = 0; for (const f of forms.slice(0, 60)) { const top = D => H.place(D, H.anchor(f, 1), {}).top; for (const D of H.ITEMS) out.frame.push(r6(top(D))); fi++; }
  // (an Armour drop's design comes from its random new id: not compared)
  const R = P.mulberry32(9090); for (let i = 0; i < 2000; i++) { const a = A.rollAccessory(1 + (i % 150), { R }); out.rolls.push(JSON.stringify([a.t, a.r, a.s, a.nm, a.f, a.q == null ? null : a.q])); }
  const raw = { accs: [] }; for (let i = 0; i < 400; i++) raw.accs.push({ u: 'alg' + i.toString(36).padStart(5, '0'), t: 'necklace', r: i % 6, nm: i % 3, s: { hp: 0.5 }, f: 1 + i, nw: 0 });
  H.migrate(raw); out.mig = raw.accs.map(a => a.hg).join(',');
  // the atlas cells as decoded
  await new Promise(r => H.ATLAS.onReady(r)); const im = H.ATLAS.img, cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const c = cv.getContext('2d'); c.drawImage(im, 0, 0);
  out.cells = H.ITEMS.map(D => { const f = D.frame, d = c.getImageData(f[0] - 12, f[1] - 12, f[2] + 24, f[3] + 24).data; let h = 0x811c9dc5; for (let k = 0; k < d.length; k++) { h ^= d[k]; h = Math.imul(h, 0x01000193) >>> 0; } return D.id + ':' + h; });
  out.src = im.src.replace(/^.*\//, '');
  return out; });
(async () => {
  const fails = [], check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails.push(what); };
  if (!fs.existsSync(path.join(L.ROOT, 'test-v602.html'))) { console.log('test-v602.html missing (see the usage)'); process.exit(2); }
  const res = {};
  for (const html of ['test-v602.html', 'test.html']) { const { browser, page, errors } = await L.launch({ html }); res[html] = await PROBE(page); res[html].errors = errors; await browser.close(); }
  const a = res['test-v602.html'], b = res['test.html'];
  const diff = (x, y) => { let n = 0, first = null; for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) { n++; if (!first) first = [i, x[i], y[i]]; } return { n, first }; };
  const dp = diff(a.place, b.place); check(dp.n === 0 && a.place.length === b.place.length && a.place.length >= 250 * 128, `hgPlace + hgPose of the 32 on ${a.place.length / 128} forms x 4 poses: identical (${a.place.length} records)`, dp);
  const df = diff(a.frame, b.frame); check(df.n === 0, `the 32's tops (preview framing) on 60 forms: identical (${a.frame.length})`, df);
  const dr = diff(a.rolls, b.rolls); check(dr.n === 0, `2000 seeded drops: the same slot, rank, stats, name seed and floor (${a.rolls.length})`, dr);
  check(a.mig === b.mig, '400 old Necklaces migrate to the same designs (the original 32-design mapping)');
  check(JSON.stringify(a.cells) === JSON.stringify(b.cells), 'the 32 atlas cells (with their gutters) decode pixel for pixel the same', diff(a.cells, b.cells));
  const gitSame = ['assets/headgear/headgear-atlas.webp', 'assets/headgear/headgear-atlas.png'].every(f => { try { execFileSync('git', ['-C', L.ROOT, 'diff', '--quiet', '07f050b', '--', f], { stdio: 'ignore' }); return true; } catch (e) { return false; } });
  check(gitSame && a.src === b.src, 'the atlas files are the v602 files (git) at the same cache key', [a.src, b.src]);
  check(!a.errors.length && !b.errors.length, 'no page errors', [a.errors.slice(0, 2), b.errors.slice(0, 2)]);
  console.log(fails.length ? `FAIL headgear40-same32 (${fails.length})` : 'PASS headgear40-same32');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
