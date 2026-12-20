// v605: the forty of Headgears II move on a moving pet as the original 32 do, mapped by their kind (03b3b HG40_MO, 03b3 hgPose).
// Checked on the pose records themselves (the GPU's hgLay and the 2D hgRig2D both lay exactly hgPose's record, inside the same
// whole-pet transform), this build against the v603 build (test-v603.html: `git archive e4ccd07 src | tar -x -C DIR &&
// python3 DIR/src/build.py --test-only <repo>/test-v603.html`, or build it from a v603 checkout):
//  - every one of the forty has a kind (tall / soft / rigid: 9 / 13 / 18) and the expected picks;
//  - the 32: hgPlace + hgPose on 300 forms x 7 poses (yaw, t, look) identical to v603, number for number; so are the forty's places
//    (placement untouched) and the poses of every piece whose motion was already set in v603 (the 18 rigid ones and the five soft hats);
//  - the sway: a tall piece turns exactly as the original witch hats (W01..W08) at every t and yaw; a soft one by 0.6 of that; a
//    rigid one never (as the crowns, tiaras and helms); always about the contact point (it stays put, the centre keeps its distance);
//  - reduced motion: no piece of the 72 sways; Fewer effects: the sway as it is (the originals' rule: only the glint goes, 02h).
// usage: node tests/_headgear40-motion.js
const L = require('./_headgear40-lib.js'), fs = require('fs'), path = require('path');
const POSES = [[0, 0, 0], [-0.6, 0.3, 0], [0.35, 1.7, 1], [0.6, 4.2, -1], [0.12, 0.92, 0], [-0.3, 2.77, 0.5], [0, 6.1, 0]];
const PROBE = `(async (POSES) => {
  const P = window.__pp, H = self.HEADGEAR, out = { place32: [], place40: [], pose40: {} };
  const forms = []; for (let sd = 1; sd <= 100; sd++) { const R = P.mulberry32(sd * 7919 + 13), g = (sd % 2 ? P.summonGenome(6, R) : P.makeGenome(R)), line = P.evolveLine(g.form, 7, R); for (const k of [2, 4, 6]) if (line[k]) forms.push(line[k]); }
  const r6 = v => Math.round(v * 1e6) / 1e6, F = (Z, k) => k.map(n => r6(Z[n])).join(',');
  const forty = H.ALL.filter(D => D.kit40);
  for (const f of forms) { const An = H.anchor(f, 1);
    for (const D of H.ITEMS) { out.place32.push(F(H.place(D, An, {}), ['x', 'y', 'w', 'h', 'ax', 'ay', 'top', 'low'])); for (const [yaw, t, look] of POSES) out.place32.push(F(H.pose(D, An, yaw, t, look, {}), ['x', 'y', 'w', 'h', 'ax', 'ay', 'top', 'low', 'r'])); }
    for (const D of forty) { out.place40.push(D.id + ':' + F(H.place(D, An, {}), ['x', 'y', 'w', 'h', 'ax', 'ay', 'top', 'low']));
      const L = out.pose40[D.id] || (out.pose40[D.id] = []); for (const [yaw, t, look] of POSES) L.push(F(H.pose(D, An, yaw, t, look, {}), ['x', 'y', 'w', 'h', 'ax', 'ay', 'top', 'low', 'r'])); } }
  out.forms = forms.length; out.soft603 = forty.filter(D => D.soft && /witch hat|nightcap|jester/i.test(D.style)).map(D => D.id);
  out.kinds = forty.map(D => [D.id, D.code, D.style, D.mo || null, D.sway == null ? null : D.sway]);
  return out; })`;
const BEHAVE = `(async () => {
  const P = window.__pp, H = self.HEADGEAR, out = { ok: {}, info: {} }, ok = (k, v) => { out.ok[k] = !!v; };
  const st = P.st, pets = [st, ...st.others], f = P.formOf(pets.find(p => p.name === 'Fern')), A = H.anchor(f, 1), forty = H.ALL.filter(D => D.kit40);
  const W = H.ITEMS.filter(D => D.fam === 'W'), C = H.ITEMS.filter(D => D.fam !== 'W');
  const grid = []; for (let i = 0; i < 48; i++) grid.push([-0.62 + 1.24 * ((i * 7) % 48) / 47, i * 0.173, (i % 3) - 1]);
  let tallSame = true, softK = true, rigid0 = true, pivot = true, wMoves = false, cStill = true, tallMoves = false, softMoves = false;
  for (const [yaw, t, look] of grid) {
    const rw = H.pose(W[0], A, yaw, t, look, {}).r; if (Math.abs(rw) > 0.01) wMoves = true;
    for (const D of W) if (H.pose(D, A, yaw, t, look, {}).r !== rw) tallSame = false;   // (all eight witch hats turn alike)
    for (const D of C) if (H.pose(D, A, yaw, t, look, {}).r !== 0) cStill = false;
    for (const D of forty) { const Z = H.pose(D, A, yaw, t, look, {}), Q = H.place(D, A, {});
      if (D.mo === 'tall') { if (Z.r !== rw) tallSame = false; if (Math.abs(Z.r) > 0.01) tallMoves = true; }
      else if (D.mo === 'soft') { if (Math.abs(Z.r - 0.6 * rw) > 1e-12) softK = false; if (Math.abs(Z.r) > 0.006) softMoves = true; }
      else if (Z.r !== 0) rigid0 = false;
      // (about the contact point: the turned record's centre keeps its distance from the contact point it had unturned at this yaw)
      const nar = 0.86 + 0.14 * Math.cos(Math.max(-0.62, Math.min(0.62, yaw))), dx0 = (Q.x - Q.ax) * nar, dy0 = Q.y - Q.ay, d0 = Math.hypot(dx0, dy0), d1 = Math.hypot(Z.x - Z.ax, Z.y - Z.ay);
      if (Math.abs(d0 - d1) > 1e-6 || Math.abs((Z.ay - (look ? look * 3 : 0)) - Q.ay) > 1e-9) pivot = false; } }
  ok('witchHatsSway', wMoves && cStill); ok('tallAsWitchHats', tallSame && tallMoves); ok('softPointSix', softK && softMoves); ok('rigidStill', rigid0); ok('aboutContact', pivot);
  // the yaw lean (against the turn): a tall piece leans as a witch hat, at t where the idle beat is 0
  const lean = D => H.pose(D, A, 0.5, 0, 0, {}).r; out.info.lean = { W01: lean(H.BY_ID.W01), kitsune: lean(H.BY_ID.hg_kitsune_crest), beret: lean(H.BY_ID.hg_acorn_beret), kraken: lean(H.BY_ID.hg_kraken_crown) };
  ok('yawLean', out.info.lean.W01 < -0.03 && out.info.lean.kitsune === out.info.lean.W01 && Math.abs(out.info.lean.beret - 0.6 * out.info.lean.W01) < 1e-12 && out.info.lean.kraken === 0);
  // Fewer effects: the sway is not gated by it (as the witch hats)
  const lf = st.lowFx; st.lowFx = true; const lfR = forty.map(D => H.pose(D, A, 0.2, 1.1, 0, {}).r).join(); st.lowFx = false; const hiR = forty.map(D => H.pose(D, A, 0.2, 1.1, 0, {}).r).join(); st.lowFx = lf;
  ok('lowFxKeepsSway', lfR === hiR && /[1-9]/.test(hiR));
  out.info.counts = forty.reduce((m, D) => (m[D.mo] = (m[D.mo] || 0) + 1, m), {});
  return out; })`;
const RM = `(() => { const H = self.HEADGEAR, P = window.__pp, f = P.formOf(P.st), A = H.anchor(f, 1); let any = 0, n = 0;
  for (const D of H.ALL) for (let i = 0; i < 12; i++) { const Z = H.pose(D, A, -0.5 + i * 0.09, i * 0.41, 0, {}); n++; if (Z.r !== 0) any++; }
  return { any, n, rm: matchMedia('(prefers-reduced-motion: reduce)').matches }; })()`;
(async () => {
  const fails = [], check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails.push(what); };
  if (!fs.existsSync(path.join(L.ROOT, 'test-v603.html'))) { console.log('test-v603.html missing (see the usage)'); process.exit(2); }
  const res = {};
  for (const html of ['test-v603.html', 'test.html']) { const { browser, page, errors } = await L.launch({ html }); res[html] = await page.evaluate(`${PROBE}(${JSON.stringify(POSES)})`);
    if (html === 'test.html') {
      const seeds = await page.evaluate(L.PETS_FN); await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
      res.behave = await page.evaluate(`${BEHAVE}()`);
      await page.emulateMedia({ reducedMotion: 'reduce' }); res.rm = await page.evaluate(RM); await page.emulateMedia({ reducedMotion: 'no-preference' }); res.rm2 = await page.evaluate(RM);
    }
    res[html].errors = errors; await browser.close(); }
  const a = res['test-v603.html'], b = res['test.html'];
  // 1. the kinds
  const K = Object.fromEntries(b.kinds.map(k => [k[1], k])), cnt = b.kinds.reduce((m, k) => (m[k[3]] = (m[k[3]] || 0) + 1, m), {});
  console.log('kinds:\n' + ['tall', 'soft', 'rigid'].map(m => `  ${m} (${cnt[m]}): ` + b.kinds.filter(k => k[3] === m).map(k => `${k[1]} ${k[2]}`).join(', ')).join('\n'));
  check(b.kinds.length === 40 && cnt.tall === 9 && cnt.soft === 13 && cnt.rigid === 18 && b.kinds.every(k => k[4] === { tall: 1, soft: 0.6, rigid: 0 }[k[3]]), 'the forty each have a kind: 9 tall (sway 1), 13 soft (0.6), 18 rigid (0)', cnt);
  const want = { HM05: 'tall', HI04: 'tall', HN04: 'tall', HI01: 'tall', HS02: 'tall', HF05: 'tall', HN01: 'tall', HN03: 'tall', HG03: 'tall', HG01: 'soft', HT01: 'soft', HT03: 'soft', HF01: 'soft', HF03: 'soft', HS03: 'soft', HT04: 'soft', HS01: 'soft', HI02: 'soft', HM01: 'soft', HM02: 'soft', HM03: 'soft', HF02: 'soft',
    HG02: 'rigid', HT05: 'rigid', HI05: 'rigid', HS04: 'rigid', HS05: 'rigid', HT02: 'rigid', HI03: 'rigid', HN05: 'rigid', HG05: 'rigid', HA01: 'rigid', HA02: 'rigid', HA03: 'rigid', HA05: 'rigid', HF04: 'rigid', HM04: 'rigid', HN02: 'rigid', HG04: 'rigid', HA04: 'rigid' };
  const bad = Object.keys(want).filter(c => !K[c] || K[c][3] !== want[c]); check(!bad.length, 'the picks: hats, caps, bonnets, bows and feathers sway (the tall ones more); crowns, tiaras, diadems and helms are rigid', bad);
  // 2. against v603
  const diff = (x, y) => { let n = 0, first = null; for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) { n++; if (!first) first = [i, x[i], y[i]]; } return { n, first }; };
  const d32 = diff(a.place32, b.place32); check(d32.n === 0 && a.place32.length === b.place32.length && b.forms >= 250 && a.place32.length === b.forms * 32 * (1 + POSES.length), `the 32: hgPlace + hgPose on ${b.forms} forms x ${POSES.length} poses identical to v603 (${a.place32.length} records)`, d32);
  const d40 = diff(a.place40, b.place40); check(d40.n === 0 && a.place40.length === b.forms * 40, `the forty's places identical to v603 (${a.place40.length})`, d40);
  const kept = b.kinds.filter(k => k[3] === 'rigid' || a.soft603.includes(k[0])).map(k => k[0]), changed = b.kinds.filter(k => !kept.includes(k[0])).map(k => k[0]);
  const dk = diff(kept.flatMap(id => a.pose40[id]), kept.flatMap(id => b.pose40[id])); check(dk.n === 0 && kept.length === 23 && a.soft603.length === 5, `the poses of the ${kept.length} whose motion v603 already set (18 rigid, the five soft hats ${a.soft603.map(id => K[Object.keys(K).find(c => K[c][0] === id)][1]).join(' ')}) identical to v603`, dk);
  // (the newly swaying 17: their poses at yaw 0 and t 0 (no beat, no lean) are still v603's; elsewhere they now turn)
  const z0 = changed.every(id => a.pose40[id].every((s, i) => POSES[i % POSES.length][0] !== 0 || POSES[i % POSES.length][1] !== 0 || s === b.pose40[id][i])), moved = changed.every(id => a.pose40[id].some((s, i) => s !== b.pose40[id][i]));
  check(changed.length === 17 && z0 && moved, `the 17 newly swaying pieces: unchanged at rest (yaw 0, t 0), turning elsewhere`, changed.map(id => K[Object.keys(K).find(c => K[c][0] === id)][1]).join(' '));
  // 3. behaviour
  const B = res.behave; console.log('behaviour', JSON.stringify(B.info));
  for (const [k, v] of Object.entries(B.ok)) check(v, 'sway: ' + k);
  // 4. reduced motion
  check(res.rm.rm && res.rm.any === 0 && res.rm.n === 72 * 12, `reduced motion: none of the 72 sways (${res.rm.n} poses)`, res.rm);
  check(!res.rm2.rm && res.rm2.any > 0, 'reduced motion off again: the soft ones sway', res.rm2);
  check(!a.errors.length && !b.errors.length, 'no page errors', [a.errors.slice(0, 2), b.errors.slice(0, 2)]);
  console.log(fails.length ? `FAIL headgear40-motion (${fails.length})` : 'PASS headgear40-motion');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
