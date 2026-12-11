// v492 PH: the zip-line hang pose (02h2 PET_HANG): several pet species ride a zip line in a Rift 12 island dungeon and are
// shot mid-slide (arms raised to the trolley's grip, paws on the bar, feet dangling), plus one ridden with the pose off for
// comparison. Checks: the pose reaches full weight in the slide, lets go after the ride, the bar reads the paws, no page errors.
// usage: /home/claude/work/slot.sh env HTML=/abs/test.html node tests/_ph-hang.js [STAGE=dark] [GL=1] [NOWEBGL=1] [RM=1] [SHOT=/abs/prefix] [ONLY=0,3]
const { open } = require('/home/claude/work/wc/enter.js');
const A = Object.assign({}, process.env); for (const a of process.argv.slice(2)) { const m = /^([A-Z_]+)=(.*)$/.exec(a); if (m) A[m[1]] = m[2]; }
// the species, three a floor (the party): [label, { stars, seed, arms, hue, wings: false }]
const SPECIES = [
  ['five-star (its own arms)', { stars: 5, seed: 11 }],
  ['paw', { stars: 4, seed: 23, arms: 'paw' }],
  ['claw', { stars: 5, seed: 37, arms: 'claw', hue: 20 }],
  ['tentacle', { stars: 4, seed: 41, arms: 'tentacle', hue: 200 }],
  ['flipper', { stars: 3, seed: 53, arms: 'flipper', hue: 30 }],
  ['crystal', { stars: 5, seed: 67, arms: 'crystal', hue: 280 }],
  ['wingarm', { stars: 4, seed: 71, arms: 'wingarm', hue: 120 }],
  ['no arms', { stars: 3, seed: 83, arms: 'none', hue: 330 }],
  ['six-star (legendary)', { stars: 6, seed: 97 }],
];
const HUE = h => { const f = (n, s, l) => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; const hx = (s, l) => '#' + [0, 8, 4].map(n => f(n, s, l).toString(16).padStart(2, '0')).join(''); return { base: hx(0.6, 0.72), dk: hx(0.48, 0.55), lt: hx(0.7, 0.86) }; };
(async () => {
  const T = await open({ html: A.HTML, gl: A.GL ? true : A.NOWEBGL ? false : undefined, noWebGL: !!A.NOWEBGL, rm: !!A.RM, dpr: +A.DPR || 3 });
  const ok = [], bad = [], chk = (c, w) => (c ? ok : bad).push(w);
  if (A.GL) await T.M(() => { window.__forcePetGL = 1; });
  const only = A.ONLY ? A.ONLY.split(',').map(Number) : null, list = SPECIES.map((s, i) => [i, s]).filter(([i]) => !only || only.includes(i)), shots = [];
  const tag = A.NOWEBGL ? '2d' : A.GL ? 'gl' : 'def', pre = (A.SHOT || '/home/claude/work/ph/ph') + '-' + tag;
  for (let b = 0; b < list.length; b += 3) { const batch = list.slice(b, b + 3);
    // the party made these species before the floor (their sprites and parts made behind its loading screen)
    const made = await T.M(([specs, hues]) => { const P = window.__pp, st = P.st, out = [];
      while (st.others.length < 2) st.others.push(P.newPetFields('Pal' + st.others.length, P.makeGenome()));
      const pets = [st, st.others[0], st.others[1]]; st.party = [st.others[0].uid, st.others[1].uid];
      specs.forEach((o, j) => { const f = P.summonGenome(o.stars, P.mulberry32(o.seed)).form; if (o.arms) { f.arms.t = o.arms; f.arms.size = 1; } if (o.hue != null) f.pal = Object.assign({}, f.pal, hues[j]); if (o.wings === false && f.x) delete f.x.wings;
        const p = pets[j]; p.forms = [f]; p.stage = 1; p.dlv = 100; out.push({ arms: f.arms.t, wings: !!(f.x && f.x.wings), gold: !!(f.x && f.x.gold), waist: f.body.waist }); });
      return out; }, [batch.map(([, [, o]]) => o), batch.map(([, [, o]]) => o.hue != null ? HUE(o.hue) : null)]);
    console.log('party', JSON.stringify(made));
    await T.stage(A.STAGE || 'dark'); await T.run(9);   // (past the floor's banners)
    const zip = await T.M(() => { const S = window.CATH_ISLES.cur(); const z = S.devs.filter(d => d.kind === 'zip').sort((p, q) => Math.abs(q.a.z - q.b.z) - Math.abs(p.a.z - p.b.z) || q.len - p.len)[0]; return z ? { id: z.id, side: z.a.z >= z.b.z ? 'a' : 'b', len: +z.len.toFixed(1) } : null; });
    console.log('zip', JSON.stringify(zip)); chk(!!zip, 'a zip line on the floor'); if (!zip) continue;
    const rides = batch.map(([i, s], j) => [i, s, j]); if (b === 0 && (!only || A.BEFORE)) rides.push([99, ['before (pose off)', {}], 0]);
    for (const [i, [label], j] of rides) { const offP = i === 99;
      const info = await T.M(async ([j, offP]) => { const D = window.__pp.arc.game._dbg, PG = window.__pp.PetGL; window.__PH_HANG = offP ? 0 : 1; D.switchTo(j, true);
        const f = D.party[j].p.forms[0], sp = D.party[j].sprites; let t0 = performance.now(); while (!(sp && sp.rig && sp.rig.front) && performance.now() - t0 < 30000) await new Promise(r => setTimeout(r, 200));
        if (PG && PG.available()) { PG.ready(f); t0 = performance.now(); while (!PG.will(f, true) && performance.now() - t0 < 60000) await new Promise(r => setTimeout(r, 200)); }
        return { cur: D.cur(), rig: !!(sp && sp.rig && sp.rig.front), arm: !!(sp && sp.rig && sp.rig.arm), gl: !!(PG && PG.will(f, true)) }; }, [j, offP]);
      console.log(`#${i} ${label}:`, JSON.stringify(info));
      await T.run(1.2);
      const r = await T.M(async ([id, side]) => { const CI = window.CATH_ISLES, D = window.__pp.arc.game._dbg, me = D.me, PH = window.PET_HANG; CI.go(id, side); const t0 = D.g.t; let maxW = 0, bar = 0, n = 0;
        while (D.g.t - t0 < 8 && !(me.ride && me.ride.ph === 'slide' && me.ride.u > 0.42)) { await new Promise(r => requestAnimationFrame(r)); if (D.banners && D.banners.length) D.banners.length = 0;   /* (no banner over the shot) */ const L = PH.last; if (me.ride && me.ride.ph === 'slide' && L && performance.now() - L.ts < 300) { maxW = Math.max(maxW, L.w); n++; if (PH.bar(40)) bar++; } }
        const X = CI.cur().X, cv = document.getElementById('arcCanvas') || document.querySelector('canvas'), rc = cv.getBoundingClientRect(); let at = null;
        try { const T2 = X.Tz(); at = { px: X.sx(me.x), py: X.sy(me.y) - (me.z || 0) * T2, T: T2, cw: cv.width, ch: cv.height, rw: rc.width, rh: rc.height, rl: rc.left, rt: rc.top }; } catch (e) { at = { err: e.message }; }
        return { riding: !!me.ride, ph: me.ride && me.ride.ph, u: me.ride && +me.ride.u.toFixed(2), w: PH.weight(me), maxW, n, bar, at }; }, [zip.id, zip.side]);
      const file = `${pre}-${i}.png`; await T.shot(file); shots.push([i, label, file, r.at]);
      const after = await T.M(async () => { const D = window.__pp.arc.game._dbg, me = D.me, t0 = D.g.t; while (D.g.t - t0 < 8 && me.ride) await new Promise(r => requestAnimationFrame(r)); for (let k = 0; k < 4; k++) await new Promise(r => requestAnimationFrame(r)); return { riding: !!me.ride, w: window.PET_HANG.weight(me) }; });
      console.log(`   mid-slide ${JSON.stringify({ ph: r.ph, u: r.u, w: r.w, maxW: r.maxW, n: r.n, bar: r.bar, at: r.at })} after ${JSON.stringify(after)}`);
      if (offP) chk(r.w === 0, `${label}: no pose with __PH_HANG = 0`);
      else { chk(r.riding && r.ph === 'slide' && r.w === 1, `${label}: hanging at full weight mid-slide (${r.w})`); chk(r.n === 0 || r.bar > 0, `${label}: the bar reads the paws`); }
      chk(!after.riding && after.w === 0, `${label}: lets go after the ride`);
    }
    await T.M(() => { window.__PH_HANG = 1; const P = window.__pp; if (P.arc.open) P.closeArcade(true); });
  }
  require('fs').writeFileSync(pre + '.json', JSON.stringify(shots));
  console.log(bad.length ? 'FAILED: ' + bad.join(' | ') : 'ALL OK', `(${ok.length} checks)`, 'page errors', JSON.stringify(T.errors.slice(0, 5)));
  await T.browser.close();
})();
