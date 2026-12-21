// v608 AA: the normal attack's pose and face in a real Tower fight (this build only; the before/after play log is _atkanim-hitlog.js).
// Checks: the pose fires once per committed normal (and not for a Strong / Ult); the aiming paw points at the target on screen with the
// target on the right, on the left, and behind the pet (v610: the commanding hand stays, as the far hand); the face switches to the attack face and back;
// hurt wins over it; a Strong's and an Ultimate's cast pose are left alone (the attack arms ease out within 0.15 s); continuous fire
// holds an aiming pose (no fall back between shots) while a lone shot eases back; fast attackers hold shorter; reduced motion keeps
// the face with less swing, no lean and no kick; GPU (PetGL) and 2D rig get the same arm angles (the worn wrap's caps on both: the
// arm records) and the attack face; the shots of a normal are drawn leaving from the paw (visual offset only, gone after 0.12 s).
// usage: node tests/_atkanim.js
const L = require('./_atkanim-lib.js');
(async () => {
  const fails = [], check = (ok, what) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what.slice(0, 400)); };
  const { browser, page, errors } = await L.launchSeeded({ html: 'test.html' });
  const seeds = await page.evaluate(L.PETS_FN), shapes = await page.evaluate(L.SHAPES_FN);
  await page.evaluate(`${L.HOUSE2_FN}(${JSON.stringify({ seeds, shapes, party: ['Fern', 'Chibi', 'Blob'] })})`);
  // Fern wears a wraparound outfit and a crown (its caps follow the arm records on both renderers)
  await page.evaluate(async () => { const P = window.__pp, st = P.st, A = P.acc, AR = self.ARMOUR; st.arms = [];
    A.accBank([Object.assign(A.rollAccessory(30, { t: 'armour', r: 4 }), { d: 'armour_amora' })]); const fern = st.others.find(p => p.name === 'Fern'); AR.equip(fern, st.arms[0].u);
    await new Promise(r => self.ARMOUR30.ATLAS.onReady(AR.BY_ID.armour_amora.fam, r));
    // (the 2D rig of Fern without its own plate is made in the background: drawn a few times here so the fight's one-task run finds it made)
    const f = P.formOf(fern), sp = await P.loadSprites(f); sp.rig = await P.loadRig(f); const cv = document.createElement('canvas'); cv.width = cv.height = 300; const c = cv.getContext('2d');
    window.__noPetGL = 1; for (let i = 0; i < 40; i++) { P.drawPetFull(c, 150, 260, 120, { sprites: sp, form: f, t: i * 0.05, rig: true }); await new Promise(r => setTimeout(r, 50)); } delete window.__noPetGL; });
  const run = function (F) {
    const { D, G, P } = F, me = D.me, A = window.ATK_POSE, out = {}, D2R = Math.PI / 180;
    const look = () => D.petLook();
    const mon = D.mons.filter(m => !m.dead && !m.boss).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y));
    const tgt = mon[0]; D.mons.forEach(m => { if (m !== tgt && !m.boss) { m.x = me.x + 40; m.y = me.y + 40; } });   // (one target, the rest far off)
    const put = (dx, dy) => { tgt.x = me.x + dx; tgt.y = me.y + dy; tgt.frozen = 99; tgt.stun = 99; tgt.vx = tgt.vy = 0; tgt.hp = tgt.ST ? tgt.ST.hp * 50 : 1e9; };
    const fire = () => { D.g.normalT = 0; G.key('tap', true); };
    const settle = s => F.step(Math.round(s * 60), true);
    // the screen direction the aiming paw points (shoulder -> paw tip), from the pose this frame
    const paw = () => { const S = me.atk, PF = P.formOf(D.party[D.cur()].p), RG = P.arc.sprites.rig, fx = me.face < 0 ? -1 : 1, Q = A.paw({ x: 0, y: 0 }, RG, PF, S.aimDeg, S.hand), sx = (S.hand > 0 ? -RG.armPv[0] : RG.armPv[0]);   // (v610: the commanding hand)
      return { dx: fx * (Q.x - sx), dy: Q.y - RG.armPv[1], side: S.hand, screenSide: S.hand * fx }; };
    const dirOK = (dx, dy, Pw) => { const a = Math.hypot(dx, dy), b = Math.hypot(Pw.dx, Pw.dy); return (dx * Pw.dx + dy * Pw.dy) / (a * b); };
    settle(0.6);
    // 1) once per committed normal; target right
    put(3, -0.8); const n0 = me.atk.n, t0 = D.g.taps; fire(); F.step(2, true); let L1 = look();
    out.right = { n: me.atk.n - n0, taps: D.g.taps - t0, w: L1.pose.atkW, face: L1.face, cos: dirOK(3, -0.8, paw()), side: paw().screenSide };
    // 2) target left (the pet turns to it)
    settle(1.2); put(-3, 0.6); fire(); F.step(2, true); L1 = look(); out.left = { w: L1.pose.atkW, face: L1.face, cos: dirOK(-3, 0.6, paw()), side: paw().screenSide, faceDir: me.face };
    // 3) target behind: fired right, then the pet is turned away (as walking would): the other arm takes the aim
    settle(1.2); put(3, 0.2); fire(); F.step(2, true); me.face = -1; F.step(2, true); L1 = look(); const h0 = me.atk.hand; out.behind = { cos: dirOK(3, 0.2, paw()), side: me.atk.side, hand: me.atk.hand, h0, screenSide: paw().screenSide, aim: me.atk.aimDeg, near: A.CFG && me.atk.a0 - Math.atan2(0.2, 3) * 180 / Math.PI, armL: L1.pose.atkL, armR: L1.pose.atkR }; me.face = 1;
    // 4) the face switches and returns; the arms ease back
    settle(1.5); put(3, -0.3); fire(); F.step(1, true); const f1 = look().face; const hold = A.holdOf(me.atk.iv);
    settle(hold + A.CFG.faceAdd + 0.1); const L2 = look(); settle(0.5); const L3 = look();
    out.face = { during: f1, after: L2.face, wAfter: L3.pose.atkW, hold };
    // 5) hurt wins over the attack face
    fire(); F.step(2, true); me.hurtT = 0.1; out.hurt = look().face; me.hurtT = 9;
    // 6) a Strong's cast pose: the attack arms go; the cast's own lift stays; a Strong commits no attack pose
    settle(1.5); fire(); F.step(3, true); me.mp = 9999; D.g.cdS = 0; const nS = me.atk.n; D.useStrong('strong'); const castOn = me.castT > 0; F.step(9, true); let L4 = look();
    out.strong = { castOn, cast: L4.pose.cast, w: L4.pose.atkW, nAdd: me.atk.n - nS };
    settle(2); D.g.cdU = 0; me.mp = 9999; D.g.ultReady = true; const nU = me.atk.n; try { D.useUlt(); } catch (e) {} const ultOn = me.castT > 0; F.step(9, true); L4 = look();
    out.ult = { ultOn, cast: L4.pose.cast, ult: L4.pose.ult, w: L4.pose.atkW, nAdd: me.atk.n - nU };
    settle(2.5);
    // 7) continuous fire holds the aim; a lone shot eases back between
    put(3, -0.2); let wMin = 1, k = 0; const iv = D.normalRate(); for (let i = 0; i < 150; i++) { if (D.g.normalT <= 0) { G.key('tap', true); k++; } F.step(1, true); if (k >= 1 && i > 3) wMin = Math.min(wMin, me.atk.w); }
    out.cont = { iv, shots: k, wMin, chainK0: me.atk.k0 };
    out.holdFast = A.holdOf(0.12); out.holdSlow = A.holdOf(0.6);
    // 8) the visual muzzle: the shots of a normal start drawn at the paw, on their true path after 0.12 s; their true place is the old spawn
    settle(1.5); put(3, -0.5); const s0 = D.shots.length; fire(); const sh = D.shots.slice(s0).filter(b => b.src === 'normal'); out.muzzle = { n: sh.length, mx: sh.length ? sh[0].mx : null, my: sh.length ? sh[0].my : null, x0: sh.length ? +(sh[0].x - me.x).toFixed(4) : null, y0: sh.length ? +(sh[0].y - me.y).toFixed(4) : null };
    // 10) reduced motion
    settle(1.5); const rm0 = A.rec(); A.fire(rm0, 1, 0.3, 1, 0, null, P.formOf(D.party[D.cur()].p)); for (let u = 0; u <= 6; u++) A.step(rm0, 1 + u / 60, 1, 0, 0, false, true);
    const rm1 = A.rec(); A.fire(rm1, 1, 0.3, 1, 0, null, P.formOf(D.party[D.cur()].p)); for (let u = 0; u <= 6; u++) A.step(rm1, 1 + u / 60, 1, 0, 0, false, false);
    out.rm = { face: rm0.face, w: rm0.wPose, lean: rm0.lean, kick: rm0.kick, wingFl: rm0.wingFl, wFull: rm1.wPose, leanFull: rm1.lean, kickFull: rm1.kick };
    // 11) a switch puts the next pet at rest
    fire(); F.step(2, true); D.g.swapCd = 0; const sw = D.switchTo(1); F.step(1, true); out.sw = { sw, w: me.atk.w, face: look().face };
    return out;
  };
  const R = await page.evaluate(`${L.FIGHT_FN}({ draw: true, run: ${JSON.stringify(run.toString())} })`);
  // 9) GPU and 2D agree: the fight held (nothing steps it now), Fern back in with a normal just fired at a target up-right; then the pet
  // drawn on the GPU (PetGL gets the arms) and on the 2D rig (its arm records, which the worn wrap's caps follow), frame after frame
  // while the 2D rig without the plate is made in the background (the pose does not move: the game clock is held)
  R.agree = await page.evaluate(async () => { const { D, G, P, F } = Object.assign({ F: window.__F }, window.__F), me = D.me;
    D.g.swapCd = 0; D.switchTo(0); F.step(90, true); const m = D.mons.find(q => !q.dead && !q.boss); m.x = me.x + 3; m.y = me.y - 0.6; m.stun = 999; D.g.normalT = 0; G.key('tap', true); F.step(3, true);
    const L0 = D.petLook(), sp = P.arc.sprites, cv = document.createElement('canvas'); cv.width = cv.height = 400; const c = cv.getContext('2d');
    // (the drawing's clock runs on so the worn caps' springs (v602) settle on the arms; the attack pose itself is the one held)
    let tt = D.g.t; const pose = Object.assign({}, L0.pose), draw = () => { tt += 1 / 60; pose.t = tt; P.drawPetFull(c, 200, 330, 140, { sprites: sp, form: sp.form, t: tt, rig: true, face: L0.face, pose, flip: me.face < 0 }); };
    const GLd = P.PetGL.draw, seen = []; P.PetGL.draw = function (c2, f, k, GP) { if (GP && GP.armL != null) seen.push({ armL: GP.armL, armR: GP.armR, face: GP.face }); return GLd.apply(this, arguments); };
    window.__forcePetGL = 1; for (let i = 0; i < 20 && !seen.length; i++) { draw(); await new Promise(r => setTimeout(r, 50)); } draw(); P.PetGL.draw = GLd;
    window.__noPetGL = 1; const Q = P.ARM30_2D.Q; let q2 = null; let n2 = 0; for (let i = 0; i < 200 && n2 < 60; i++) { Q.aL = Q.aR = 123; draw(); if (Q.aL !== 123) { n2++; q2 = { aL: Q.aL, aR: Q.aR }; } else await new Promise(r => setTimeout(r, 40)); }
    window.__forcePetGL = 1; P.PetGL.draw = function (c2, f, k, GP) { if (GP && GP.armL != null) seen.push({ armL: GP.armL, armR: GP.armR, face: GP.face }); return GLd.apply(this, arguments); }; draw(); P.PetGL.draw = GLd; delete window.__noPetGL;
    return { gl: seen[seen.length - 1], q2: q2 || { aL: NaN, aR: NaN }, front: !!(sp.rig && sp.rig.front && sp.rig.front.attack), face: L0.face, w: L0.pose.atkW }; });
  console.log(JSON.stringify(R));
  check(R.right.n === 1 && R.right.taps === 1, `one pose per committed normal: ${R.right.n} pose for ${R.right.taps} normal`);
  check(R.right.w > 0.85 && R.right.face === 'attack', `the pose is up at once with the attack face: w ${R.right.w.toFixed(3)}, ${R.right.face}`);
  check(R.right.cos > 0.97 && R.right.side > 0, `target on the right: the paw points at it (cos ${R.right.cos.toFixed(3)}), the right-side arm on screen`);
  check(R.left.cos > 0.97 && R.left.side < 0 && R.left.faceDir < 0, `target on the left: the paw points at it (cos ${R.left.cos.toFixed(3)}), the left-side arm on screen`);
  // (v610: the hands take turns by shot, not by side: turned away, the hand that commanded the shot stays, now the far hand, thrust out and up on its own side)
  check(R.behind.side < 0 && R.behind.hand > 0 && R.behind.screenSide < 0 && R.behind.aim > R.behind.near + 10, `target behind the turned pet: the commanding hand stays (hand ${R.behind.hand}, target side ${R.behind.side}), now the far hand thrust up and out (${R.behind.aim.toFixed(1)} deg, the near aim ${R.behind.near.toFixed(1)})`);
  check(R.face.during === 'attack' && R.face.after === 'normal' && R.face.wAfter < 0.02, `the face switches and returns (${R.face.during} -> ${R.face.after}), arms back (${R.face.wAfter.toFixed(3)}), hold ${R.face.hold.toFixed(3)} s`);
  check(R.hurt === 'hurt', `hurt wins over the attack face (${R.hurt})`);
  check(R.strong.castOn && R.strong.cast > 0 && R.strong.w < 0.05 && R.strong.nAdd === 0, `a Strong keeps its own pose: cast ${R.strong.cast.toFixed(2)}, attack arms ${R.strong.w.toFixed(3)} after 0.15 s, no pose fired`);
  check(!R.ult.ultOn || (R.ult.cast > 0 && R.ult.w < 0.05 && R.ult.nAdd === 0), `an Ultimate keeps its own pose: ${JSON.stringify(R.ult)}`);
  check(R.cont.shots >= 6 && R.cont.wMin > 0.9 && R.cont.chainK0 < 1, `continuous fire holds an aiming pose: ${R.cont.shots} shots at ${R.cont.iv.toFixed(3)} s, the arm never below ${R.cont.wMin.toFixed(3)}, smaller kicks (${R.cont.chainK0.toFixed(2)})`);
  check(R.holdFast < R.holdSlow, `fast attackers hold shorter: ${R.holdFast.toFixed(3)} s at 0.12 s, ${R.holdSlow.toFixed(3)} s at 0.6 s`);
  check(R.muzzle.n > 0 && Math.abs(R.muzzle.x0) < 1e-6 && !!(R.muzzle.mx || R.muzzle.my), `the shots' visual muzzle at the paw (offset ${R.muzzle.mx && R.muzzle.mx.toFixed(3)}, ${R.muzzle.my && R.muzzle.my.toFixed(3)} tiles), true spawn unchanged (dx ${R.muzzle.x0})`);
  const g = R.agree.gl, q2 = R.agree.q2;
  check(g && g.face === 'attack' && Math.abs(g.armL - q2.aL * 180 / Math.PI) < 1.5 && Math.abs(g.armR + q2.aR * 180 / Math.PI) < 1.5, `GPU and 2D get the same arms (GPU ${g && g.armL.toFixed(2)}/${g && g.armR.toFixed(2)} deg, 2D caps ${(q2.aL * 180 / Math.PI).toFixed(2)}/${(-q2.aR * 180 / Math.PI).toFixed(2)}) and the attack face`);
  check(R.agree.front, 'the 2D rig has its attack face made');
  check(R.rm.face && R.rm.w <= 0.46 && R.rm.lean === 0 && R.rm.kick === 0 && R.rm.wingFl === 0 && R.rm.wFull > 0.9 && R.rm.kickFull > 0, `reduced motion: face kept, swing ${R.rm.w.toFixed(2)} (full ${R.rm.wFull.toFixed(2)}), no lean, no kick`);
  check(R.sw.sw && R.sw.w === 0 && R.sw.face !== 'attack', `a switch: the next pet at rest (${JSON.stringify(R.sw)})`);
  check(!errors.length, `no page errors ${JSON.stringify(errors.slice(0, 3))}`);
  await browser.close();
  console.log(fails.length ? 'FAIL\n - ' + fails.join('\n - ') : 'PASS atkanim');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
