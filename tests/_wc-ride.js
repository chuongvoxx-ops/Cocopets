// v488 WC: the Storm Belfry's islands in play (Rift 12 stage 6): the devices ridden the way a player does (standing at a zip
// line's end, stepping onto a launch pad), both ways; the pet safe and taking no orders while it rides; the camera on it; the
// arrival; the monsters held to their islands; the hint toward the next island; the minimap; then the floor cleared and left
// through the far door on the exit island.
// v490 WC: all three dungeons (STAGES=storm,light,dark default); boarding is ACTIVE: standing at an end rides nothing (with the Jump
// button in the game) until the button is pressed (its offer's go(), = CATH_ISLES.cur().board); the Crypt's zooming machine both ways.
// usage: /home/claude/work/slot.sh env HTML=/abs/test.html node tests/_wc-ride.js [STAGES=storm,light,dark] [GL=1] [NOWEBGL=1] [LOWFX=1] [RM=1] [SHOT=/abs/prefix]
const { open } = require('/home/claude/work/wc/enter.js');   // (yc/enter.js + reduced motion)
const A = Object.assign({}, process.env); for (const a of process.argv.slice(2)) { const m = /^([A-Z_]+)=(.*)$/.exec(a); if (m) A[m[1]] = m[2]; }
(async () => {
  const T = await open({ html: A.HTML, gl: A.GL ? true : A.NOWEBGL ? false : undefined, noWebGL: !!A.NOWEBGL, lowFx: !!A.LOWFX, rm: !!A.RM });
  const ok = [], bad = [], chk = (c, w) => (c ? ok : bad).push(w);
  for (const STG of (A.STAGES || 'storm,light,dark').split(',')) { console.log('== ' + STG); await T.stage(STG); await T.run(1.5);
  const info = await T.M(() => { const CI = window.CATH_ISLES, S = CI.cur(); if (!S) return null; const I = S.I, D = window.__pp.arc.game._dbg;
    return { n: I.list.length, levels: I.list.map(l => l.level), start: I.start, exit: I.exit, devs: I.devs.map(d => ({ id: d.id, kind: d.kind, a: d.a.isle, b: d.b.isle, len: +d.len.toFixed(1), za: d.a.z, zb: d.b.z })), mons: D.mons.filter(m => !m.dead).length, reserve: (D.g.reserve || []).length, exitAt: D.RIFT.exit && [D.RIFT.exit.x, D.RIFT.exit.y], exitIsle: S.isleAt(D.RIFT.exit.x, D.RIFT.exit.y), petIsle: S.isleAt(D.me.x, D.me.y) }; });
  console.log('islands', JSON.stringify(info));
  chk(info && info.n >= 4 && info.n <= 6, 'islands 4-6'); chk(info && info.exitIsle === info.exit, 'the far door on the exit island'); chk(info && info.petIsle === info.start, 'the pet starts on the start island');
  // a ride the way a player takes it: stand at the end (zip) / step on the pad (launch); samples every frame until it is over
  const ride = (id, side) => T.M(async ([id, side]) => { const CI = window.CATH_ISLES, S = CI.cur(), D = window.__pp.arc.game._dbg, me = D.me, d = S.devs[id], e = d[side], o = d[side === 'a' ? 'b' : 'a'];
    for (const m of D.mons) if (!m.dead && Math.hypot(m.x - e.x, m.y - e.y) < 9) { m.guardFn = null; D.hitMon(m, 1e9, { flat: true }); }
    me.x = e.x + (side === 'a' ? 0 : 0); me.y = e.y; D.stick.id = null; if (e.obj) e.obj.used = false; e.arm = true;
    const jb = !!window.JUMP; let auto = false; { const t1 = D.g.t; while (D.g.t - t1 < (jb ? 1.6 : 0)) { await new Promise(r => requestAnimationFrame(r)); if (me.ride) { auto = true; break; } } }   /* v490 WC: no stand-still boarding */
    const offered = !!(S.touch && S.touch.d === d); if (!me.ride) { if (window.JUMP && window.JUMP.press) window.JUMP.press(); else if (S.touch) S.board(S.touch.d, S.touch.side); }
    const t0 = D.g.t; let started = null, maxZ = 0, ended = null, hp0 = me.hp, tries = 0, camOk = true, blocked = { strong: 0, dodge: 0, hurt: 0 }, phs = new Set(), camZ = 0;
    D.st && 0; const god = window.__pp.st.dun.god; window.__pp.st.dun.god = false;
    while (D.g.t - t0 < 14) { await new Promise(r => requestAnimationFrame(r));
      if (me.ride && started == null) { started = D.g.t - t0; }
      if (me.ride) { phs.add(me.ride.ph); maxZ = Math.max(maxZ, me.z || 0); const c = D.cam; camZ = Math.max(camZ, Math.abs(c.y - me.y)); if (tries < 3) { tries++; const cd0 = D.g.cdS; D.g.cdS = 0; const mp0 = me.mp; D.useStrong('strong'); if (me.mp !== mp0) blocked.strong++; me.mp = mp0; D.g.cdS = cd0; D.dodge(); if (me.dodge) blocked.dodge++; const h = me.hp; D.hurtPet(50, null); if (me.hp !== h) blocked.hurt++; } }
      if (started != null && !me.ride) { ended = D.g.t - t0; break; } }
    window.__pp.st.dun.god = god;
    return { jb, auto, offered, started, ended, rideT: ended != null && started != null ? +(ended - started).toFixed(2) : null, maxZ: +maxZ.toFixed(2), camZ: +camZ.toFixed(2), at: [+me.x.toFixed(2), +me.y.toFixed(2)], want: [+o.x.toFixed(2), +o.y.toFixed(2)], isle: S.isleAt(me.x, me.y), wantIsle: o.isle, blocked, phs: [...phs], st: Object.assign({}, d.st, { ev: d.st.ev && d.st.ev.k }) }; }, [id, side]);
  const zips = info.devs.filter(d => d.kind === 'zip'), laus = info.devs.filter(d => d.kind === 'launch'), zooms = info.devs.filter(d => d.kind === 'zoom');
  if (STG === 'dark') chk(zooms.length >= 1, 'the Crypt has a zooming machine'); else chk(!zooms.length, 'no zoom outside the Crypt');
  for (const d of zooms.slice(0, 1)) for (const side of ['a', 'b']) {   // v490 WC: the zooming machine both ways
    const r = await ride(d.id, side); console.log(`zoom ${d.id} from ${side}:`, JSON.stringify(r));
    chk(!r.jb || (!r.auto && r.offered), `zoom ${d.id} ${side}: offered, not boarded by standing`); chk(r.started != null && r.ended != null, `zoom ${d.id} ${side}: zoomed`);
    chk(r.isle === r.wantIsle && Math.hypot(r.at[0] - r.want[0], r.at[1] - r.want[1]) < 0.6, `zoom ${d.id} ${side}: out of the far ring`); chk(r.rideT > 0.5 && r.rideT < 1.8, `zoom ${d.id} ${side}: ride ${r.rideT} s`);
    chk(!r.blocked.strong && !r.blocked.dodge && !r.blocked.hurt, `zoom ${d.id} ${side}: safe`); }
  for (const d of zips.slice(0, 2)) for (const side of ['a', 'b']) {
    const r = await ride(d.id, side); console.log(`zip ${d.id} from ${side}:`, JSON.stringify(r));
    chk(!r.jb || (!r.auto && r.offered), `zip ${d.id} ${side}: offered, not boarded by standing`); chk(r.started != null && r.ended != null, `zip ${d.id} ${side}: ridden`); chk(r.isle === r.wantIsle && Math.hypot(r.at[0] - r.want[0], r.at[1] - r.want[1]) < 0.6, `zip ${d.id} ${side}: arrives on the far end`);
    chk(r.rideT > 1.0 && r.rideT < 5.5, `zip ${d.id} ${side}: ride time ${r.rideT}`); chk(r.maxZ > 1, `zip ${d.id} ${side}: hangs high (${r.maxZ})`);
    chk(!r.blocked.strong && !r.blocked.dodge && !r.blocked.hurt, `zip ${d.id} ${side}: no skills, rolls or damage while riding`);
    if (A.SHOT && d === zips[0] && side === 'a') { /* a picture mid-ride below */ }
  }
  for (const d of laus.slice(0, 1)) for (const side of ['a', 'b']) {
    const r = await ride(d.id, side); console.log(`launch ${d.id} from ${side}:`, JSON.stringify(r));
    chk(!r.jb || (!r.auto && r.offered), `launch ${d.id} ${side}: offered, not boarded by standing`); chk(r.started != null && r.ended != null, `launch ${d.id} ${side}: flown`); chk(r.isle === r.wantIsle && Math.hypot(r.at[0] - r.want[0], r.at[1] - r.want[1]) < 0.6, `launch ${d.id} ${side}: lands on the far pad`);
    chk(r.maxZ > (A.RM ? 2.5 : 4.5), `launch ${d.id} ${side}: up high (${r.maxZ})`); chk(!r.blocked.strong && !r.blocked.dodge && !r.blocked.hurt, `launch ${d.id} ${side}: safe in the air`);
  }
  // pictures: a zip ride and a launch in progress
  if (A.SHOT) for (const [d, nm] of [[zips[0], 'zip'], [laus[0], 'launch'], [zooms[0], 'zoom']]) { if (!d) continue;
    await T.M(([id]) => { const CI = window.CATH_ISLES, S = CI.cur(), D = window.__pp.arc.game._dbg; const dv = S.devs[id]; const hi = dv.kind === 'zip' ? (dv.a.z >= dv.b.z ? 'a' : 'b') : 'a'; CI.go(id, hi); }, [d.id]);
    await T.M(async k => { const D = window.__pp.arc.game._dbg; const t0 = D.g.t; while (D.g.t - t0 < 4 && !(D.me.ride && D.me.ride.u > k)) await new Promise(r => requestAnimationFrame(r)); window.__pp.arc.raf && 0; }, nm === 'zip' ? 0.45 : nm === 'zoom' ? 0.5 : 0.42);
    await T.shot(A.SHOT + '-' + STG + '-' + nm + '.png'); await T.run(4); }
  // the monsters: each on its island (a flier at most a short way out over the abyss)
  const mon = await T.M(() => { const S = window.CATH_ISLES.cur(), D = window.__pp.arc.game._dbg; let off = 0, untagged = 0, n = 0; for (const m of D.mons) { if (m.dead || m.boss) continue; n++; if (m.isle == null) { untagged++; continue; } const t = S.isleAt(m.x, m.y); if (t !== m.isle && (t >= 0 || Math.hypot(m.x - m.isleX, m.y - m.isleY) > 2.5)) off++; } return { n, off, untagged, left: S.left.slice() }; });
  console.log('monsters', JSON.stringify(mon)); chk(mon.off === 0, 'monsters on their own islands'); chk(mon.untagged === 0, 'monsters tagged');
  // the hint: the pet's island cleared, the pointer leads to a device toward monsters
  const hint = await T.M(async () => { const S = window.CATH_ISLES.cur(), D = window.__pp.arc.game._dbg, me = D.me; const here = S.lastIsle;
    for (let k = 0; k < 3; k++) { for (const m of D.mons.concat(D.g.reserve || [])) if (!m.dead && m.isle === here) { m.guardFn = null; if (D.mons.includes(m)) D.hitMon(m, 1e9, { flat: true }); else m.dead = true; } await new Promise(r => setTimeout(r, 300)); }
    await new Promise(r => setTimeout(r, 600)); const h = D.RIFT.hintObj(); const rest = D.mons.concat(D.g.reserve || []).filter(m => !m.dead && m.isle === here).map(m => [m.type, D.mons.includes(m) ? 'live' : 'res', Math.round(m.hp), m.under ? 'u' : '', m.fobj ? 'f' : '']); return { rest: rest.slice(0, 8), here, left: S.left.slice(), hint: h ? { x: +h.x.toFixed(1), y: +h.y.toFixed(1), label: typeof h.label === 'function' ? h.label(h) : h.label, isle: S.isleAt(h.x, h.y) } : null, goal: document.getElementById('arcGoal').textContent }; });
  console.log('hint', JSON.stringify(hint)); chk(hint.hint && (hint.hint.isle === hint.here || hint.hint.label === 'Bridge'), 'the hint leads to a device on this island'); chk(/island is clear/.test(hint.goal), 'the goal says the island is clear');
  if (A.SHOT) await T.shot(A.SHOT + '-' + STG + '-hint.png');
  // clear the floor: the far door opens; the hint leads toward the exit island; walk in
  await T.killAll(); await T.M(async () => { const D = window.__pp.arc.game._dbg; for (let k = 0; k < 6; k++) { for (const m of (D.g.reserve || [])) m.dead = true; D.g.reserve && (D.g.reserve.length = 0); for (const m of D.mons) if (!m.dead && !m.boss) { m.guardFn = null; D.hitMon(m, 1e9, { flat: true }); } await new Promise(r => setTimeout(r, 250)); } });
  await T.run(1.5);
  const fin = await T.M(() => { const S = window.CATH_ISLES.cur(), D = window.__pp.arc.game._dbg, h = D.RIFT.hintObj(); return { done: D.RIFT.done, here: S.lastIsle, exit: S.I.exit, hint: h ? { label: typeof h.label === 'function' ? h.label(h) : h.label, isle: S.isleAt(h.x, h.y), door: h === D.RIFT.exit } : null }; });
  console.log('cleared', JSON.stringify(fin)); chk(fin.done, 'the floor is cleared: the door opens'); chk(fin.hint && (fin.here === fin.exit ? fin.hint.door : !fin.hint.door), 'the hint leads toward the exit island');
  await T.exitStage(); const panel = await T.M(() => window.__pp.arc.state); chk(panel === 'end', 'left through the far door');
  const after = await T.M(() => ({ cur: !!window.CATH_ISLES.cur() }));
  console.log('after leaving', JSON.stringify(after)); }
  console.log(bad.length ? 'FAILED: ' + bad.join(' | ') : 'ALL OK', `(${ok.length} checks)`, 'page errors', JSON.stringify(T.errors.slice(0, 5)));
  await T.browser.close();
})();
