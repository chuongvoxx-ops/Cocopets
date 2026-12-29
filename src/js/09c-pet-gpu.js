/* ---------- v477i PP: the pet's pictures on every screen drawn on the GPU, in the room's look ----------
   A page's pet picture (petSVG, for the page: not the room's rig, not an image) is marked when it is made (petPicReg:
   its form and options under its id). When it lands in the page it is drawn once through PetGL into a canvas the size
   it shows at (sharp for the screen), in its own frame and face, and the canvas takes its place: the picture stays in
   the page, hidden, so whatever looks for it still finds it, and the canvas wears its class, so its animation (a bob, a
   squash) runs as before. Until the GPU's drawing is ready nothing shows (v662, the user: the old model shown for a second or two "looks
   really unprofessional"; it was the picture): html.pgl hides every picture that waits; one that cannot be painted, or not within 20 s, gets the
   class pgl-old and shows as it was. What was painted once is kept on the phone (02b4g) and read back at once.
   The drawings are kept (by pet, face and size, a few million pixels in all), so a page drawn again shows them at once.
   They are made one at a time, those on screen first, a frame apart (the GPU's layers of a pet are made a step at a
   time too, 02h), and a pet that is not the one in the room has its layers let go once its pictures are made: a grid of
   many pets never holds more than one pet's layers and never pushes the room's out of PetGL's cache.
   Left as they are: pictures under 48 px a side (a small icon reads the same), pictures inside another picture (the
   room's embroidery), and everything when there is no WebGL, with Fewer effects (lowFx), or after the GPU's drawing kept
   failing (the picture is the fallback). A face that changes on the page (data-eyes / data-mouth: a blink, a doze) shows
   its own drawing once made, the last one until then. */
const PET_PICS = new Map();
function petPicReg(id, f, o) {
  PET_PICS.set(id, { f, o: o || {} }); if (PET_PICS.size > 800) PET_PICS.delete(PET_PICS.keys().next().value);
  return ` data-pgl="${id}"`;
}
const PetPics = (() => {
  const GONE = {}, MIN = 20, BUDGET = 1.6e6 /* v662 (3.5e6: they are read back from the phone in a moment now) */, BMP = new Map(), PEND = new Map(), WAIT = new Set();
  let used = 0, busy = false, fails = 0, obs = null, aobs = null, tick = null;
  const on = () => typeof PetGL !== 'undefined' && !window.__noPetGL && !(typeof st !== 'undefined' && st && st.lowFx) && fails < 4 && PetGL.available();
  const fkOf = f => f.__glk || JSON.stringify(f);
  const old = svg => svg.classList.add('pgl-old'), flag = () => { const v = on(); document.documentElement.classList.toggle('pgl', v); return v; };
  const curKey = () => { try { return typeof curForm === 'function' && st ? fkOf(curForm()) : ''; } catch (e) { return ''; } };
  // what it shows: its frame, its face (the page may change it), its size in device pixels (to 8 px)
  function spec(svg) {
    if (svg.ownerSVGElement) return null;
    const R = PET_PICS.get(svg.getAttribute('data-pgl')); if (!R) return null;
    // (once shown as a canvas, the picture is hidden: measured by the canvas)
    const el = svg.__pglCv && svg.__pglCv.isConnected ? svg.__pglCv : svg, cs = getComputedStyle(el); if (cs.display === 'none') return { wait: true };
    const w = parseFloat(cs.width) || 0, h = parseFloat(cs.height) || 0; if (!(w > 0 && h > 0)) return { wait: true };
    if (w < MIN && h < MIN) return svg.__pglSmall > 5 ? null : { wait: true, small: true };   // (it may be growing in: looked at again a few times)
    const vb = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number); if (vb.length !== 4 || !(vb[2] > 0)) return null;
    const dpr = Math.min(svg.closest && svg.closest('.pm-strip,.pm-ed,.pm-pool') ? 2 : 3 /* v709: the Party screen's many small portraits: one picture serves all three places, and all of them stay kept */, window.devicePixelRatio || 1); let q = dpr; const big = Math.max(w, h) * q; if (big > 960) q *= 960 / big;   // v478d PP (was 640: a big picture at DPR 3 drawn a little soft)
    const cw = Math.max(8, Math.round(w * q / 8) * 8), ch = Math.max(8, Math.round(h * q / 8) * 8), o = R.o;
    const eyes = svg.getAttribute('data-eyes') || o.eyes || 'normal', mouth = svg.getAttribute('data-mouth') || o.mouth || 'smile';
    const face = eyes === 'normal' && mouth === 'smile' ? 'normal' : { eyes, mouth }, frame = o.frame === 'fit' ? '' : 'room', lite = !!o.lite || (frame === '' && typeof PETPAINT !== 'undefined' && PETPAINT.on()) /* v662 (painted, it is the same picture as the town's and the Tower's: one painting for all of them) */;
    const hq = typeof petHQ === 'function' && petHQ(R.f) ? 1 : 0, fk = fkOf(R.f);
    // v591 AR: the armour its pet wears is part of the drawing (waited for until the atlas has loaded)
    const am = typeof armOfForm === 'function' ? armOfForm(R.f) : null; if (am && !armReady(am)) { armWant(am); return { wait: true }; }   // (v596 AW: a wrap waits for its family's texture)
    // v593 HG: and the headgear (03b3), likewise
    const hgd = typeof hgOfForm === 'function' ? hgOfForm(R.f) : null; if (hgd && !hgImg(hgd)) { hgWant(hgd); return { wait: true }; }   // (v603: its own texture: the atlas or its family's)
    return { f: R.f, o, vb, w, h, cw, ch, face, frame, lite, k: o.scale || 1, fk, key: [fk.length, fk, eyes, mouth, frame, lite ? 1 : 0, o.scale || 1, o.dirt || 0, cw, ch, hq, am ? am.id : '', hgd ? hgd.id : ''].join('|') };
  }
  // the canvas in the picture's place (or its drawing changed: a new face)
  function show(svg, S, bmp) {
    let cv = svg.__pglCv; const late = !cv && svg.__pglT && performance.now() - svg.__pglT > 90;
    if (!cv || !cv.isConnected) {
      cv = document.createElement('canvas'); cv.setAttribute('class', svg.getAttribute('class') || 'pet-svg'); cv.setAttribute('aria-hidden', 'true');
      const cs = getComputedStyle(svg), par = svg.parentElement, pw = par ? par.clientWidth - (parseFloat(getComputedStyle(par).paddingLeft) || 0) - (parseFloat(getComputedStyle(par).paddingRight) || 0) : 0;
      const full = par && Math.abs(S.w - pw) < 1.5, st2 = cv.style;
      st2.display = cs.display === 'inline' ? 'inline-block' : cs.display; st2.verticalAlign = cs.verticalAlign; st2.margin = cs.margin;
      if (cs.position !== 'static') { st2.position = cs.position; st2.left = cs.left; st2.top = cs.top; st2.right = cs.right; st2.bottom = cs.bottom; }
      if (full) { st2.width = '100%'; st2.height = 'auto'; } else { st2.width = S.w + 'px'; st2.height = S.h + 'px'; }
      svg.style.display = 'none'; svg.after(cv); svg.__pglCv = cv; if (late && cv.animate) try { cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 170, easing: 'ease-out' }); } catch (e) {}
      if (aobs) aobs.observe(svg, { attributes: true, attributeFilter: ['data-eyes', 'data-mouth'] });
    }
    if (cv.width !== bmp.width || cv.height !== bmp.height) { cv.width = bmp.width; cv.height = bmp.height; }
    const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(bmp, 0, 0); svg.__pglKey = S.key;
  }
  function keep(key, bmp) {
    if (BMP.has(key)) { used -= BMP.get(key).width * BMP.get(key).height; BMP.delete(key); }
    BMP.set(key, bmp); used += bmp.width * bmp.height;
    while (used > BUDGET && BMP.size > 1) { const [k0, b0] = BMP.entries().next().value; BMP.delete(k0); used -= b0.width * b0.height; b0.width = b0.height = 0; }
  }
  // a picture landing in the page: its drawing at once if made, or asked for
  function consider(svg) {
    if (!flag()) return; if (!svg.__pglT) { svg.__pglT = performance.now(); setTimeout(() => { if (!(svg.__pglCv && svg.__pglCv.isConnected)) old(svg); }, 20000); }
    const S = spec(svg); if (!S) { old(svg); return; } if (S.wait) { if (S.small) svg.__pglSmall = (svg.__pglSmall || 0) + 1; if ((svg.__pglWait = (svg.__pglWait || 0) + 1) < 150) { WAIT.add(svg); arm(); } return; }
    if (svg.__pglKey === S.key) return;
    const hit = BMP.get(S.key); if (hit) { BMP.delete(S.key); BMP.set(S.key, hit); show(svg, S, hit); return; }
    let J = PEND.get(S.key); if (J) { J.svgs.add(svg); pump(); return; }
    J = { S, svgs: new Set([svg]), look: true }; PEND.set(S.key, J); const id = 'P|' + PETSTORE.hash(S.key);
    PETSTORE.get(id).then(b => b ? PETSTORE.unpng(b) : null).catch(() => null).then(bmp => { J.look = false; if (bmp && PEND.get(S.key) === J) { PEND.delete(S.key); keep(S.key, bmp); for (const s of J.svgs) if (s.isConnected) show(s, S, bmp); } else pump(); });
  }
  const onScreen = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; };
  async function pump() {
    if (busy) return; busy = true;
    try {
      while (PEND.size && on()) {
        if (typeof PetReady !== 'undefined' && PetReady.busy) { await new Promise(r => setTimeout(r, 60)); continue; }   /* (the party first) */
        // (the pictures on screen first; those no longer in the page let go)
        let pick = null;
        for (const [k, J] of PEND) { if (J.look) continue; for (const s of J.svgs) if (!s.isConnected) J.svgs.delete(s); if (!J.svgs.size) { PEND.delete(k); continue; }
          if (!pick || ([...J.svgs].some(onScreen) && !pick.vis)) { pick = J; pick.vis = [...J.svgs].some(onScreen); if (pick.vis) break; } }
        if (!pick) break;
        const bmp = await bake(pick.S, pick);
        PEND.delete(pick.S.key);
        if (bmp && bmp !== GONE) { fails = 0; PETSTORE.png(bmp).then(b => { if (b) PETSTORE.put('P|' + PETSTORE.hash(pick.S.key), b, b.byteLength); }); keep(pick.S.key, bmp); for (const s of pick.svgs) if (s.isConnected) show(s, pick.S, bmp); } else if (!bmp) { fails++; pick.svgs.forEach(old); flag(); }   // (GONE: its pictures left the page: not a failure)
        // (a pet that is not the room's: its GPU layers let go once nothing else waits for it)
        const S = pick.S; if (S.frame === '' && S.fk !== curKey() && !(typeof PetReady !== 'undefined' && PetReady.own(S.fk)) && ![...PEND.values()].some(J => J.S.fk === S.fk)) { try { PetGL.drop(S.f, '', S.lite); if (typeof arm30Strip === 'function') { const f2 = arm30Strip(S.f); if (f2 !== S.f) PetGL.drop(f2, '', S.lite); } /* v602 (and its copy drawn under a wrap) */ } catch (e) {} }
        await new Promise(r => requestAnimationFrame(() => r()));
      }
    } finally { busy = false; }
  }
  // one drawing: tried each frame until the GPU's layers (and the face) are made; null if it never comes (10 s)
  async function bake(S, J) {
    const c = document.createElement('canvas'); c.width = S.cw; c.height = S.ch; const g = c.getContext('2d');
    const s = Math.min(S.cw / S.vb[2], S.ch / S.vb[3]), ox = (S.cw - S.vb[2] * s) / 2, oy = (S.ch - S.vb[3] * s) / 2, t0 = performance.now();
    const P = { t: 0, face: S.face, dirt: S.o.dirt || 0 };
    while (performance.now() - t0 < 10000) {
      // (the page drawn again meanwhile: its new pictures join the job; none left at all for a second: given up)
      if ([...J.svgs].some(x => x.isConnected)) J.seen = performance.now(); else if (performance.now() - (J.seen || t0) > 1000) { c.width = c.height = 0; return GONE; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S.cw, S.ch); g.setTransform(s, 0, 0, s, ox - S.vb[0] * s, oy - S.vb[1] * s);
      let ok = false; try { ok = PetGL.draw(g, S.f, S.k, P, { frame: S.frame || undefined, lite: S.lite, bake: true }); } catch (e) { ok = false; }
      if (ok && S.face !== 'normal' && !PetGL.faceReady(S.f, S.face, S.lite)) ok = false;
      if (ok) { g.setTransform(1, 0, 0, 1, 0, 0); return c; }
      await new Promise(r => requestAnimationFrame(() => r()));
    }
    c.width = c.height = 0; return null;
  }
  // pictures that were hidden when they came (a sheet still closed, a screen not shown): looked at again now and then
  function arm() { if (tick) return; tick = setInterval(() => { for (const s of WAIT) { WAIT.delete(s); if (s.isConnected) consider(s); } if (!WAIT.size) { clearInterval(tick); tick = null; } }, 400); }
  function scan(root) { if (root.matches && root.matches('svg[data-pgl]')) consider(root); else if (root.querySelectorAll) root.querySelectorAll('svg[data-pgl]').forEach(consider); }
  function start() {
    if (obs || typeof MutationObserver === 'undefined' || !document.body) return; flag();
    obs = new MutationObserver(ms => { if (!on()) return; for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) scan(n); });
    obs.observe(document.body, { childList: true, subtree: true });
    aobs = new MutationObserver(ms => { for (const m of ms) { const svg = m.target; if (svg.__pglCv && svg.__pglCv.isConnected) consider(svg); } });
    scan(document.body);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else setTimeout(start, 0);
  return { scan: () => document.body && scan(document.body), get cache() { return BMP; }, get pending() { return PEND.size; }, stats: () => ({ kept: BMP.size, px: used, pending: PEND.size, waiting: WAIT.size, fails }) };
})();
