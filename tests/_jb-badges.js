// v492 JB (test only): no order digits on the floor in Rift 12's struck areas: every digit-only text drawn on the play canvas in a
// 900 weight (the old badges' face) is recorded while each stage plays; the glow that replaced them is counted (CATH.ogN).
// usage: HTML=test.html node tests/_jb-badges.js [stages=0,2,5,7] [secs=25]
const { open } = require('/home/claude/work/wc/enter.js');
(async () => {
  const html = process.env.HTML || 'test.html', stages = (process.argv[2] || '0,2,5,7').split(',').map(Number), secs = +process.argv[3] || 25;
  const T = await open({ html }); const out = []; let fail = 0;
  await T.page.addInitScript(() => {});
  await T.M(() => { const P = CanvasRenderingContext2D.prototype, f0 = P.fillText, s0 = P.strokeText; window.__JBD = [];
    const rec = function (t) { try { if (this.canvas && this.canvas.id === 'arcCanvas' && /^\s*\d+\s*$/.test(String(t)) && /^900 /.test(this.font)) window.__JBD.push(String(t)); } catch (e) {} };
    P.fillText = function (t) { rec.call(this, t); return f0.apply(this, arguments); }; P.strokeText = function (t) { rec.call(this, t); return s0.apply(this, arguments); }; });
  for (const s of stages) {
    await T.stage(s); await T.M(() => { window.__JBD.length = 0; const D = window.__pp.arc.game._dbg, A = D.RIFT && D.RIFT.self.amb; window.__JBC = A && A.CATH; if (window.__JBC) window.__JBC.ogN = 0; });
    await T.run(secs, 12);
    const r = await T.M(() => ({ digits: window.__JBD.slice(0, 12), nDigits: window.__JBD.length, glows: window.__JBC ? window.__JBC.ogN || 0 : -1 }));
    if (process.env.SHOT) await T.shot(process.env.SHOT + '/badges-' + s + '.png');
    out.push(Object.assign({ stage: s }, r)); if (r.nDigits) fail++;
  }
  console.log(JSON.stringify(out)); console.log(fail ? 'FAIL digits drawn' : 'ALL OK', 'page errors', T.errors.length, JSON.stringify(T.errors.slice(0, 3)));
  await T.browser.close();
})().catch(e => { console.error(e); process.exit(2); });
