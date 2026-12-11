// v493 PX: Rift 12's island dungeons' backdrop in depth layers (parallax), CATH_SKY (20zzk4).
//   HTML=<test.html> /home/claude/work/slot.sh node tests/_px493-parallax.js [stages=0,3,6]
//   env: NOWEBGL=1 · LOWFX=1 · RM=1 (reduced motion) · OUT=<dir> (stills: the backdrop alone at four camera places per land, and in play)
// Checks per stage: the depth layers are what is drawn in play (CATH_SKY.STATS.px grows), the backdrop alone renders at four camera
// places (stills with OUT: the layers shifting), 0 page errors.
const { open } = require('/home/claude/work/wc/enter.js');
const fs = require('fs');
(async () => {
  const html = process.env.HTML, stages = (process.argv[2] || '0,3,6').split(',').map(Number), OUT = process.env.OUT || '';
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const T = await open({ html, gl: process.env.GL ? true : process.env.NOWEBGL ? false : undefined, noWebGL: !!process.env.NOWEBGL, lowFx: !!process.env.LOWFX, rm: !!process.env.RM });
  let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + s); };
  for (const st of stages) {
    await T.stage(st); await T.run(1.5);
    const land = await T.M(() => window.__pp.arc.game._dbg.F.biome);
    const n0 = await T.M(() => window.CATH_SKY.stats.pxFrames || 0); await T.run(1); const n1 = await T.M(() => window.CATH_SKY.stats.pxFrames || 0);
    say(n1 > n0, `stage ${st} (${land}): the depth layers drawn in play (${n1 - n0} frames)`);
    // the backdrop alone, the camera moved 0 / 4 / 8 / 12 tiles to the right
    const r = await T.M(async ([land, keep]) => { const S = window.CATH_SKY, W = 390, H = 844, Tt = 40, out = [];
      for (const cx of [0, 4, 8, 12]) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
        const V = { W, H, T: Tt, sx: x => (x - cx) * Tt + W / 2, sy: y => (y - 20) * Tt + H / 2, t: 3, land, k: 1, top: 0, bot: 40, ax: cx, ay: 20 };
        S.vista(c, V, {}); out.push(keep ? cv.toDataURL('image/jpeg', 0.86) : null); }
      return { shots: out, stats: { px: S.stats.pxFrames, tex: S.stats.pxTexMs } }; }, [land, !!OUT]);
    if (OUT) r.shots.forEach((u, i) => fs.writeFileSync(`${OUT}/bg-${land}-${i}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
    say(r.stats.px > n1, `stage ${st}: the backdrop alone renders (${r.stats.tex} ms for its textures)`);
    if (OUT) { await T.shot(`${OUT}/play-${land}.png`); }
  }
  // leaving: the pictures given back
  await T.M(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); }); await T.M(() => new Promise(r => setTimeout(r, 600)));
  console.log('page errors:', JSON.stringify(T.errors.slice(0, 5))); say(!T.errors.length, 'no page errors');
  console.log(bad ? 'FAIL' : 'ALL OK'); await T.browser.close();
})();
