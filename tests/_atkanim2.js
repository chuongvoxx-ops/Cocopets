// v610 AB: both hands commanding in turn, and the finisher's charge-up hop, in a real Tower fight (this build; the play log against v606 is
// _atkanim-hitlog.js). Checks: the commanding hand alternates left / right on consecutive normals, facing right and facing left; the
// commanding arm reaches its aim (with the overshoot settled) while the other is drawn back; both arms move through a combo (neither
// frozen); a pet without a weapon hops on every 4th normal of a chain and only then; each weapon family's finisher (Broadsword hit 4,
// Claymore swing 4 = normal 7, Daggers 8, Spear 8, Satellite 5, Anklets 8: no hop there, its shooting star moves the pet: the two hands
// only) is found once per combo; the hop's height is 0.5 x the measured normal jump (+-10 %); both hands rise together and thrust
// together; the pet's real place and height (me.x, me.y, me.z) untouched by it; an armless pet rocks left / right with each shot; wings
// flare on the commanding side; reduced motion keeps the face and a small alternating hand, no hop, no lean; GPU and 2D get the same
// arms, wings and the same lift.
// usage: node tests/_atkanim2.js
const L = require('./_atkanim-lib.js');
(async () => {
  const fails = [], check = (ok, what) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what.slice(0, 500)); };
  const { browser, page, errors } = await L.launchSeeded({ html: process.env.HTML || 'test.html' });
  const seeds = await page.evaluate(L.PETS_FN), shapes = await page.evaluate(L.SHAPES_FN);
  await page.evaluate(`${L.HOUSE2_FN}(${JSON.stringify({ seeds, shapes, party: ['Chibi', 'Blob', 'Flit'] })})`);
  const run = function (F) {
    const { D, G, P } = F, me = D.me, A = window.ATK_POSE, out = {}, W = window.WEAPONS;
    const look = () => D.petLook();
    const mon = D.mons.filter(m => !m.dead && !m.boss).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y));
    const tgt = mon[0]; D.mons.forEach(m => { if (m !== tgt && !m.boss) { m.x = me.x + 40; m.y = me.y + 40; } });
    const put = (dx, dy) => { tgt.x = me.x + dx; tgt.y = me.y + dy; tgt.frozen = 99; tgt.stun = 99; tgt.vx = tgt.vy = 0; tgt.hp = tgt.ST ? tgt.ST.hp * 500 : 1e9; tgt.dead = false; };
    const settle = s => F.step(Math.round(s * 60), true);
    // a chain of n normals at the attack's own cadence (fired the moment the cooldown allows); per shot: the hand, the arms drawn (the
    // pose blended from the swing: atkL / atkR x atkW), the hop's lift, the real height and place, the finisher count, lean, wings
    // (a hop is the shot's it starts in: its height the highest lift until it lands)
    let hopOf = null, hz0 = 0; const hopT = cur => { const h = me.atk.hz; if (h > 0 && hz0 === 0) hopOf = cur; if (h > 0 && hopOf) hopOf.hzMax = Math.max(hopOf.hzMax, h); if (h === 0) hopOf = null; hz0 = h; };
    const chain = (n, dx, dy, after) => { const shots = []; let cur = null, k = 0, guard = 0;
      while (k < n && guard++ < 4000) { put(dx, dy);
        if (D.g.normalT <= 0) { const f0 = me.atk.fins; if (G.key('tap', true), me.atk.n !== (cur ? cur.n : -1)) { k++; cur = { n: me.atk.n, hand: me.atk.hand, fin: me.atk.fins > f0, wFin: D.WEAP && D.WEAP.S.lastFin, hzMax: 0, zMax: 0, x: me.x, y: me.y, dxy: 0, armL: [], armR: [], lean: [], wingAs: [], aim: me.atk.aimDeg, both: [], aims: [] }; shots.push(cur); } }
        F.step(1, true); const Lk = look(), pz = Lk.pose; if (cur) { hopT(cur); cur.zMax = Math.max(cur.zMax, me.z || 0); cur.dxy = Math.max(cur.dxy, Math.hypot(me.x - cur.x, me.y - cur.y)); cur.armL.push(+(pz.atkL * pz.atkW).toFixed(2)); cur.armR.push(+(pz.atkR * pz.atkW).toFixed(2)); cur.lean.push(+me.atk.lean.toFixed(3)); cur.wingAs.push(+(pz.wingAs || 0).toFixed(2)); cur.both.push([+pz.atkL.toFixed(1), +pz.atkR.toFixed(1), +me.atk.hz.toFixed(3)]); cur.aims.push(+me.atk.aimDeg.toFixed(1)); } }
      for (let i = 0; i < Math.round((after == null ? 0.9 : after) * 60); i++) { put(dx, dy); F.step(1, true); const pz = look().pose; if (cur) { hopT(cur); cur.zMax = Math.max(cur.zMax, me.z || 0); cur.armL.push(+(pz.atkL * pz.atkW).toFixed(2)); cur.armR.push(+(pz.atkR * pz.atkW).toFixed(2)); cur.lean.push(+me.atk.lean.toFixed(3)); cur.both.push([+pz.atkL.toFixed(1), +pz.atkR.toFixed(1), +me.atk.hz.toFixed(3)]); } }
      return shots; };
    settle(0.6);
    // the normal jump's real height, measured: a hop's highest me.z
    let jz = 0; G.key('jump', true); for (let i = 0; i < 60; i++) { F.step(1, true); jz = Math.max(jz, me.z || 0); } settle(0.5); out.jumpH = jz;
    // 1) alternation, facing right then left (no weapon: Chibi)
    const eq = w => { const p = D.party[D.cur()].p; if (w) { const x = W.newW(W.BY_ID[w], 'test'); W.bank([x]); W.equip(p, x.u); } else W.equip(p, null); settle(0.3); return p; };
    eq(null);
    const R1 = chain(6, 3, -0.4), L1 = (settle(1.6), chain(6, -3, 0.3));
    out.alt = { right: R1.map(s => s.hand), left: L1.map(s => s.hand), faceL: me.face };
    // the commanding arm reached its aim (the frame before the next shot), the other drawn back
    const lastAt = (s, side) => (side > 0 ? s.armR : s.armL)[s.armR.length - 1];
    out.reach = R1.slice(0, 3).map(s => ({ cmd: lastAt(s, s.hand), other: lastAt(s, -s.hand), aim: s.aims[s.aims.length - 1] }));
    const rng = a => Math.max(...a) - Math.min(...a);
    out.range = { L: rng([].concat(...R1.map(s => s.armL))), R: rng([].concat(...R1.map(s => s.armR))) };
    out.wings = R1.slice(0, 3).map(s => ({ hand: s.hand, as: s.wingAs[1] }));
    // 2) no weapon: the finisher on every 4th normal of a chain
    settle(1.6); const N8 = chain(8, 3, -0.2, 1.0);
    out.noW = N8.map(s => ({ fin: s.fin, hz: +s.hzMax.toFixed(3), z: +s.zMax.toFixed(3), dxy: +s.dxy.toFixed(4) }));
    const f4 = N8[3]; out.finArms = f4.both.concat(N8[4].both).slice(0, 40); out.finAim = f4.aims[f4.aims.length - 1];
    // 3) the weapon families' finishers
    out.wep = {};
    for (const [id, n] of [['BS01', 4], ['CL01', 8], ['DD01', 8], ['SP01', 8], ['SA01', 5], ['AN01', 8]]) {
      settle(2.0); eq(id); settle(0.4); const S1 = chain(n + 2, 3, -0.3, 1.2);
      out.wep[id] = { fins: S1.map(s => s.fin ? 1 : 0).join(''), wfin: S1.map(s => s.wFin ? 1 : 0).join(''), hz: S1.map(s => +s.hzMax.toFixed(3)), z: Math.max(...S1.map(s => s.zMax)), fam: D.WEAP && D.WEAP.S.F ? D.WEAP.S.F.id : null,
        both: (S1.find(s => s.fin) || { both: [] }).both.slice(0, 30) };
    }
    eq(null); settle(2);
    // 4) an armless pet rocks with each shot (Blob), wings flare on the commanding side (Flit)
    D.g.swapCd = 0; D.switchTo(1); settle(1.5); eq(null);
    const B = chain(3, 3, -0.2); out.armless = B.map(s => ({ hand: s.hand, lean: s.lean[Math.min(6, s.lean.length - 1)], all: s.lean.slice(0, 14) }));
    settle(1.5); D.g.swapCd = 0; D.switchTo(2); settle(1.5); eq(null);
    const Fl = chain(3, 3, -0.2); out.flit = Fl.map(s => ({ hand: s.hand, as: Math.min(...s.wingAs.slice(0, 3)), as2: Math.max(...s.wingAs.slice(0, 3)) }));
    // 5) reduced motion: the face, a small alternating hand, no hop, no lean
    settle(1.5); D.g.swapCd = 0; D.switchTo(0); settle(1.5); P.reduceMotion = true;
    const RM = chain(8, 3, -0.2, 1.0); P.reduceMotion = false;
    out.rm = { hands: RM.map(s => s.hand), hz: Math.max(...RM.map(s => s.hzMax)), lean: Math.max(...RM.map(s => Math.max(...s.lean.map(Math.abs)))), w: Math.max(...RM.map(s => Math.max(...s.armL.map(Math.abs), ...s.armR.map(Math.abs)))), fins: RM.filter(s => s.fin).length };
    return out;
  };
  const R = await page.evaluate(`${L.FIGHT_FN}({ draw: true, run: ${JSON.stringify(run.toString())} })`);
  // 6) the lift reaches the GPU drawing mid-hop (GP.air) while me.z stays 0; and GPU and 2D lift the pet alike: Chibi drawn at rest and
  // lifted by the same z (px) on both renderers, the top of its drawn pixels moved by the same amount
  R.agree = await page.evaluate(async () => { const F = window.__F, { D, G, P } = F, me = D.me;
    D.g.swapCd = 0; if (D.cur() !== 0) D.switchTo(0); F.step(90, true); const m = D.mons.find(q => !q.dead && !q.boss); m.x = me.x + 3; m.y = me.y - 0.5; m.stun = 999; m.hp = 1e9;
    for (let i = 0; i < 4; i++) { D.g.normalT = 0; G.key('tap', true); F.step(i < 3 ? 6 : 14, true); }
    const seen = [], GLd = P.PetGL.draw; P.PetGL.draw = function (c2, f, k, GP) { if (GP && GP.armL != null) seen.push({ air: GP.air * k, wingAs: GP.wingAs }); return GLd.apply(this, arguments); };
    window.__forcePetGL = 1; F.drawIt(); P.PetGL.draw = GLd;
    return { gl: seen[seen.length - 1], hz: me.atk.hz, z: me.z, wingAs: D.petLook().pose.wingAs }; });
  R.lift = await page.evaluate(async () => { const P = window.__pp, st = P.st, p = st.others.find(q => q.name === 'Chibi'), f = P.formOf(p), sp = await P.loadSprites(f); sp.rig = await P.loadRig(f);
    const cv = document.createElement('canvas'); cv.width = 300; cv.height = 400; const c = cv.getContext('2d');
    const top = z => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 300, 400); P.drawPetFull(c, 150, 360, 140, { sprites: sp, form: f, t: 1.2, rig: true, circle: false, shadow: false, glow: false, lights: false, z, breathe: false, pose: { walk: 0, moving: false, t: 1.2, cast: 0, wingPh: 0, wingAmp: 8 } });
      const d = c.getImageData(0, 0, 300, 400).data; for (let y = 0; y < 400; y++) for (let x = 0; x < 300; x++) if (d[(y * 300 + x) * 4 + 3] > 40) return y; return -1; };
    const out = {}; for (const gl of [1, 0]) { window.__forcePetGL = gl; if (!gl) window.__noPetGL = 1; else delete window.__noPetGL;
      for (let i = 0; i < 25; i++) { top(0); await new Promise(r => setTimeout(r, 40)); } out[gl ? 'gl' : 'r2d'] = [top(0), top(30)]; }
    delete window.__noPetGL; window.__forcePetGL = 1; return out; });
  console.log(JSON.stringify(R));
  const alt = a => a.every((h, i) => i === 0 || h === -a[i - 1]);
  check(alt(R.alt.right) && alt(R.alt.left) && R.alt.faceL < 0, `the commanding hand alternates on consecutive normals: facing right ${R.alt.right.join(' ')}, facing left ${R.alt.left.join(' ')}`);
  check(R.alt.right[0] === 1 && R.alt.left[0] * R.alt.faceL === -1, `a fresh attack starts with the hand on the target's side on screen (right: hand ${R.alt.right[0]}, left: hand ${R.alt.left[0]} drawn mirrored)`);
  check(R.reach.every(q => Math.abs(q.cmd - q.aim) < 6 && q.cmd - q.other > 40), `the commanding arm settles on its aim, the other drawn back: ${JSON.stringify(R.reach)}`);
  check(R.range.L > 60 && R.range.R > 60, `both arms move through a combo (range left ${R.range.L.toFixed(1)} deg, right ${R.range.R.toFixed(1)} deg)`);
  check(R.jumpH > 0.9 && R.jumpH < 1.1, `the normal jump measured: ${R.jumpH.toFixed(3)} tiles`);
  const fin = R.noW.map(s => s.fin ? 1 : 0).join(''), hop = R.noW.map(s => s.hz > 0.02 ? 1 : 0).join('');
  check(fin === '00010001' && hop === '00010001', `no weapon: the finisher on normals 4 and 8 of the chain (fin ${fin}, hop ${hop})`);
  const H = R.noW[3].hz / R.jumpH; check(Math.abs(H - 0.5) <= 0.05, `the hop is half the normal jump: ${R.noW[3].hz.toFixed(3)} / ${R.jumpH.toFixed(3)} = ${H.toFixed(3)}`);
  check(R.noW.every(s => s.z < 1e-6 && s.dxy < 1e-6), `the real place and height untouched by the poses and the hop (me.z max ${Math.max(...R.noW.map(s => s.z))}, moved ${Math.max(...R.noW.map(s => s.dxy))})`);
  { const B = R.finArms, up = B.filter(q => q[0] > 120 && q[1] > 120), iu = B.findIndex(q => q[0] > 120 && q[1] > 120), eqA = B.filter((q, i) => i > iu && q[0] < 115 && Math.abs(q[0] - q[1]) < 1 && q[2] > 0); check(up.length >= 3 && eqA.length >= 3, `the finisher: both hands raised together (${up.length} frames over 120 deg), then thrust together in the air (${eqA.length} frames, both arms equal, aimed): ${JSON.stringify(B.slice(0, 30).map(q => q[0] + '/' + q[1] + '/' + q[2]))}`); }
  const WANT = { BS01: ['bs', 4, true], CL01: ['cl', 7, true], DD01: ['dd', 8, true], SP01: ['sp', 8, true], SA01: ['sa', 5, true], AN01: ['an', 8, false] };
  for (const id in WANT) { const [fam, k, hopW] = WANT[id], r = R.wep[id]; if (!r) { check(false, id + ' missing'); continue; }
    const fins = r.fins, hopS = r.hz.map(h => h > 0.02 ? 1 : 0).join(''), exp = fins.split('').map((_, i) => i === k - 1 ? '1' : '0').join('');
    check(r.fam === fam && fins === exp && r.wfin === exp && (hopW ? hopS === exp : !/1/.test(hopS)) && (!hopW || Math.abs(r.hz[k - 1] / R.jumpH - 0.5) <= 0.05), `${id} (${fam}): the finisher on normal ${k} only (fin ${fins}, the weapon's last step ${r.wfin}), ${hopW ? 'a hop of ' + r.hz[k - 1].toFixed(3) : 'no hop (its own flight)'}: hops ${hopS}`);
    if (!hopW) { const up = r.both.filter(q => q[0] > 120 && q[1] > 120); check(up.length >= 3, `${id}: the two hands raised together for the shooting star (${up.length} frames)`); }
  }
  check(alt(R.armless.map(q => q.hand)) && R.armless.every((q, i) => i === 0 || Math.sign(q.lean) === -Math.sign(R.armless[i - 1].lean)) && R.armless.every(q => Math.abs(q.lean) > 0.06), `an armless pet rocks left / right with each shot: ${JSON.stringify(R.armless)}`);
  check(R.flit.every(q => q.hand > 0 ? q.as < -1 : q.as2 > 1), `wings flare on the commanding hand's side (wingAs: + the left wing): ${JSON.stringify(R.flit)}`);
  check(alt(R.rm.hands) && R.rm.hz === 0 && R.rm.lean === 0 && R.rm.fins === 0 && R.rm.w > 5 && R.rm.w < 75, `reduced motion: hands still alternate (${R.rm.hands.join(' ')}), small (max ${R.rm.w.toFixed(1)} deg), no hop (${R.rm.hz}), no lean, no two-handed finisher`);
  const g = R.agree.gl; check(g && g.air > 1 && R.agree.hz > 0.1 && R.agree.z === 0 && Math.abs((g.wingAs || 0) - (R.agree.wingAs || 0)) < 1e-9, `mid-hop: the GPU drawing lifts the pet ${g && g.air.toFixed(1)} px (hz ${R.agree.hz.toFixed(3)} tiles) while me.z stays ${R.agree.z}`);
  check(R.lift.gl[1] - R.lift.gl[0] === -30 && R.lift.r2d[1] - R.lift.r2d[0] === -30, `GPU and 2D lift the pet alike: top ${R.lift.gl.join(' -> ')} (GPU), ${R.lift.r2d.join(' -> ')} (2D) for a lift of 30 px`);
  check(!errors.length, `no page errors ${JSON.stringify(errors.slice(0, 3))}`);
  await browser.close();
  console.log(fails.length ? 'FAIL\n - ' + fails.join('\n - ') : 'PASS atkanim2');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
