// v482 KE: a quick probe of one Choir stage (Rift 11): loads it, runs a little, reports the environment's counters and page errors, one shot.
// env: HTML, S (stage, default 1), MODE gl | nogl | lowfx, DPR (1), SHOT (name; shots/v482-KE/probe-<S>.png by default), SECS (game seconds, 1.5)
const { open } = require('./_ke-lib');
const S = +(process.env.S || 1), MODE = process.env.MODE || 'gl';
(async () => {
  const T = await open({ noGL: MODE === 'nogl', noWebGL: MODE === 'nogl', lowFx: MODE === 'lowfx', fast: true, dpr: +(process.env.DPR || 1), off: process.env.OFF === '1' }), M = T.M, t0 = Date.now();
  try {
    console.log('opened', ((Date.now() - t0) / 1000).toFixed(0) + 's'); await T.stage(S); console.log('in play', ((Date.now() - t0) / 1000).toFixed(0) + 's'); await T.freeze(); await T.run(+(process.env.SECS || 1.5), 40);
    const r = await M(() => { const P = window.__pp, D = P.arc.game._dbg, A = window.CHO_PROPS, K = window.CHO_SKY, CP = window.CHO_PIECES, F = D.F, B = P.BIOMES[F.biome] || {};
      return { name: F.rift && F.rift.name, kind: F.rift && F.rift.kind, biome: F.biome, fiend: F.fiend && F.fiend.id, gap: B.gap, live: !!(A && A.L && A.live(A.L.X)), props: A && A.stats, sky: K && K.stats, pieces: CP && CP.STATS,
        door: window.BEL_DOORS && BEL_DOORS.live && BEL_DOORS.live.D && BEL_DOORS.live.D.th ? BEL_DOORS.live.D.th.id + '/' + BEL_DOORS.live.kind : null, kinds: [...new Set((D.propList || []).map(p => p.kind))] }; });
    console.log(JSON.stringify(r, null, 0).slice(0, 3000));
    await T.shot('v482-KE', process.env.SHOT || ('probe-' + S + '-' + (process.env.OFF === '1' ? 'old' : MODE)));
  } catch (e) { console.log('ERR', String(e).slice(0, 400)); }
  console.log('errors', JSON.stringify(T.errors.slice(0, 6)), ((Date.now() - t0) / 1000).toFixed(0) + 's'); await T.browser.close(); process.exit(0);
})();
