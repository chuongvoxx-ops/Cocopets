// node dress.js set out.png : the 15 body shapes in armour and headgear, drawn by the game itself
const L = require('/home/claude/wt-live/tests/_armour30-lib.js'), F = require('/home/claude/wt-live/tools/pets/forms.js'), fs = require('fs');
const [,, set, out, only] = process.argv;
(async () => { const { browser, page, errors } = await L.launch({ viewport: { width: 390, height: 844 }, dpr: 2 });
  const r = await page.evaluate(async ([F, set, base, only]) => { const P = window.__pp, H = self.HEADGEAR, AR = self.ARMOUR, W = self.ARMOUR30; window.__forcePetGL = 1;

    const ids = 'ball pear egg gumdrop mallow peanut bell tall dumpling block onion drop heart puff star'.split(' ').filter(k => !only || only.split(',').includes(k));
    const mk = new Function('F', base + '; return mk;')(F);
    const PAL = [['#7FB2E8','#4A7FBE','#B6D6F7','#F2C14E'],['#F39AB8','#C95F88','#FBCADB','#A48BE6'],['#8FCB8A','#4F9A57','#C6EBC0','#F39AB8'],['#9A7BE0','#6A49B8','#CDBAF4','#F2C14E'],['#F0A24A','#B86A22','#FBD19A','#7FB2E8'],['#E9E4D6','#B9AE98','#FFFFFF','#E8523A']], EA = ['cat','round','mouse','bunny','nub','fox','lop'], FU = ['fluffy','smooth','sleek','woolly','scaly','feather'];
    const ARMS = W.ITEMS ? W.ITEMS : Object.values(AR.BY_ID).filter(D => D.wrap), HGS = H.ALL || [...H.ITEMS, ...H.ITEMS40]; const n = +set;
    const dims = window.__shapes || {}; const cells = [];
    for (let i = 0; i < ids.length; i++) { const id = ids[i], S = P.BODY_SHAPES[id], q = 'ball pear egg gumdrop mallow peanut bell tall dumpling block onion drop heart puff star'.split(' ').indexOf(id);
      let f = mk({ mouth: ['cat','smile','blep','fang'][q % 4], nose: ['tri','heart','dot','muzzle'][q % 4], ears: { t: EA[(q + n) % 7], size: 1 }, fur: FU[(q + n) % 6] }); f.body.sh = id; f.body.h = (S.h[0] + S.h[1]) / 2; f.body.w = (S.b[0] + S.b[1]) / 2; f.body.waist = n % 2 ? 0.1 : 0; if (n % 2) f.body.h += 6; const c = PAL[(q + n) % 6]; Object.assign(f.pal, { base: c[0], dk: c[1], lt: c[2], sec: c[3] }); f.stage = 4;
      cells.push({ id, f, D: ARMS[(q * 7 + n * 11 + 2) % ARMS.length], G: HGS[(q * 5 + n * 13 + 1) % HGS.length] }); }
    for (const c of cells) { await new Promise(r => W.ATLAS.onReady(c.D.fam, r)); await new Promise(r => c.G.tex ? H.ATLAS40.onReady(c.G.tex, r) : H.ATLAS.onReady(r)); const sp = await P.loadSprites(c.f); sp.rig = await P.loadRig(c.f); c.sp = sp; }
    const cw = 480, ch = 480, cols = Math.min(5, ids.length), cv = document.createElement('canvas'); cv.width = cw * cols; cv.height = ch * Math.ceil(ids.length / cols); const c = cv.getContext('2d');
    const draw = () => { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#93ab9f'; c.fillRect(0, 0, cv.width, cv.height); cells.forEach((q, i) => { const X = (i % cols + 0.5) * cw, Y = ((i / cols | 0) + 0.9) * ch, h = 2.75 * ((q.f.legs.len || 0) + 9 + q.f.body.h); P.drawPetFull(c, X, Y, h, { sprites: q.sp, form: q.f, t: 0.5, rig: true, circle: false, shadow: false, lights: false, arm: q.D, hg: q.G, face: 'normal' }); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#fff'; c.font = 'bold 15px sans-serif'; c.fillText(q.id + ': ' + q.D.name + ', ' + q.G.name, (i % cols) * cw + 8, (i / cols | 0) * ch + 20); }); };
    const t0 = performance.now(); let prev = ''; for (let i = 0; i < 4000 && performance.now() - t0 < +"250000"; i++) { draw(); await new Promise(r => setTimeout(r, 60)); } draw(); return cv.toDataURL('image/jpeg', 0.92); }, [F, set, fs.readFileSync('/tmp/p4/base.js', 'utf8'), only || '']);
  fs.writeFileSync(out, Buffer.from(r.split(',')[1], 'base64')); console.log(set, 'errors', errors.length, errors.slice(0, 2)); await browser.close(); })().catch(e => { console.log(e.stack.slice(0, 700)); process.exit(1); });
