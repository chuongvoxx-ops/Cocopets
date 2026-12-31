/* ---------- the stage screen: plays the Tower, the rifts and the Anima gates full screen ----------
   (v480 MG: the six arcade mini-games are gone; GAMES holds the dungeon engine (20b) alone. The pet drawing, the shell
   (loading, ready, pause, results), the input and GFX stay here for it and for the rest of the game) */
const GAMES = {};
const arcEl = $('#arcade'), arcCanvas = $('#arcCanvas'), arcCtx = arcCanvas.getContext('2d');
const arcHud = $('#arcHud'), arcReady = $('#arcReady'), arcPanel = $('#arcPanel');
const arc = { open: false, state: 'off', paused: false, game: null, api: null, s: 0, W: 0, H: 0, dpr: 1, t: 0, last: 0, fx: [], sprites: null, keys: {}, score: 0, hearts: 0, maxHearts: 0, ptr: new Map(), raf: 0, dunCap: 2, frames: [] };

/* the pet as game sprites: normal, happy and hurt faces */
async function loadSprites(f, extra) {
  f = f || curForm(); const X0 = extra || {}; if (f.hero && typeof HERO !== 'undefined' && HERO) return HERO.sprites(f);   /* v682 HERO (31y3) */
  const [normal, happy, hurt] = await Promise.all([
    petImage(f, Object.assign({ eyes: 'normal', mouth: 'smile', lite: true }, X0)),
    petImage(f, Object.assign({ eyes: 'happy', mouth: 'open', lite: true }, X0)),
    petImage(f, Object.assign({ eyes: 'dizzy', mouth: 'o', lite: true }, X0)),
  ]);
  return { normal, happy, hurt, bodyTop: (f.legs.len || 0) + 9 + f.body.h, form: f };
}
/* the pet in parts, for the Tower, where it walks and fights: what lies behind its body, its body and face (one for
   each face), a foot, an arm and a wing (the other side's drawn as their mirror). Each part is its own small picture,
   cut to what it holds, so the game can step the feet, swing the arms (and lift them for a skill), and beat the wings */
const RIGS = new WeakMap();   // (a pet's parts are made once and kept while its form lasts: the next floor starts at once)
async function loadRig(f) {
  f = f || curForm(); if (f.hero) return null;   /* v682 HERO: she has no parts of a pet's */
  if (RIGS.has(f)) return RIGS.get(f);
  const pr = makeRig(f); RIGS.set(f, pr); return pr;
}
async function makeRig(f, extra) {
  const make = o => { const sv = petSVG(f, Object.assign({ static: true, frame: 'fit', lite: true, rig: true }, o, extra || {})); return petSVG.rig; };
  const R0 = make({ eyes: 'normal', mouth: 'smile' }), Rh = make({ eyes: 'happy', mouth: 'open' }), Rd = make({ eyes: 'dizzy', mouth: 'o' }), Rb = make({ eyes: 'closed', mouth: 'smile' }), Ra = make({ eyes: 'angry', mouth: 'shout' });   // (Rb: eyes shut, for a blink or a doze in town; v608 AA Ra: the attack face)
  // each part's box, measured in a hidden copy of the picture
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-4000px;top:0;width:400px;height:400px;visibility:hidden;pointer-events:none';
  document.body.appendChild(box);
  const vbS = R0.vb.join(' ');
  // (each face is its own picture with its own shading, mask and clip, named apart: a part keeps the defs it was drawn with)
  const bboxOf = (content, defs) => { box.innerHTML = `<svg viewBox="${vbS}" width="400" height="400"><defs>${defs}</defs><g id="rigbb">${content}</g></svg>`; try { const b = box.querySelector('#rigbb').getBBox(); return b.width > 0 ? [b.x - 12, b.y - 12, b.width + 24, b.height + 24] : null; } catch (e) { return null; } };
  const img = (content, bb, defs) => new Promise(res => {
    const w = Math.max(1, Math.round(bb[2] * 2)), h = Math.max(1, Math.round(bb[3] * 2));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${bb.map(v => +v.toFixed(2)).join(' ')}" width="${w}" height="${h}"><defs>${defs}</defs>${content}</svg>`;
    const im = new Image(); im.onload = () => res({ img: im, vb: bb }); im.onerror = () => res(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
  // (the box the picture reports can be far bigger than what shows: the body's shading is a mask over a large square.
  // So each part is drawn once small and cut to the pixels it really paints)
  const tight = async (content, bb, defs) => {
    const first = await img(content, bb, defs); if (!first) return null;
    const W = first.img.naturalWidth, H = first.img.naturalHeight, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(first.img, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 4) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    cv.width = cv.height = 0;
    if (x1 < 0) { first.img.removeAttribute('src'); return null; }
    const ux = bb[2] / W, uy = bb[3] / H, nb = [bb[0] + (x0 - 2) * ux, bb[1] + (y0 - 2) * uy, (x1 - x0 + 5) * ux, (y1 - y0 + 5) * uy];
    return (nb[2] < bb[2] * 0.98 || nb[3] < bb[3] * 0.98) ? (first.img.removeAttribute('src') /* v657 */, img(content, nb, defs)) : first;
  };
  try {
    // (the boxes are measured one after another, in the hidden copy; the pictures are then all made at once)
    const L = R0.leg ? R0.leg.wings : [], jobs = [[R0.back, R0], [R0.front, R0], [Rh.front, Rh], [Rd.front, Rd], [R0.foot, R0], [R0.arm, R0], [R0.wing, R0]].concat(L.map(w => [w.g, R0])).concat([[Rb.front, Rb], [R0.paul, R0], [Ra.front, Ra]]).map(([ct, R]) => ct ? [ct, bboxOf(ct, R.defs), R.defs] : null);
    const got = []; for (let i = 0; i < jobs.length; i += 3) got.push(...await Promise.all(jobs.slice(i, i + 3).map(j => j && j[1] ? tight(j[0], j[1], j[2]) : null)));   /* v656: three at a time */
    const out = { back: got[0], front: { normal: got[1], happy: got[2], hurt: got[3], blink: got[7 + L.length], attack: got[9 + L.length] /* v608 AA */ }, foot: got[4], footPv: R0.footPv, arm: got[5], armPv: R0.armPv, paul: got[8 + L.length], paulPv: R0.paulPv, footOver: !!R0.footOver /* v478d PP */, armSc: R0.sc || 1 /* v492 PH */, wing: got[6], wingPv: R0.wingPv, legW: null, flap: null };
    if (R0.leg) { out.legW = L.map((w, i) => Object.assign(got[7 + i] || {}, { pv: w.pv, lag: w.lag, k: w.k, th: 180 + w.mid })); out.flap = R0.leg.flap; out.beat = R0.leg.beat || [1, 1, 1]; }
    return out;
  } finally { box.remove(); }
}
/* the layers for a turn about the pet's upright axis (drawPetRig's pose.yaw), made only when a pet first turns: the body
   that stays (outline, shading, pattern, shine), what faces front and slides round (belly, marks, the face, one for each
   expression), and what lies behind the body cut in a left and a right half (ears, tail, horns, top), all over the
   picture's whole box so they line up */
const RIG3 = new WeakMap();
function makeRig3(f) {
  const R = {}; for (const [ky, ex] of [['normal', { eyes: 'normal', mouth: 'smile' }], ['happy', { eyes: 'happy', mouth: 'open' }], ['hurt', { eyes: 'dizzy', mouth: 'o' }], ['blink', { eyes: 'closed', mouth: 'smile' }], ['attack', { eyes: 'angry', mouth: 'shout' }] /* v608 AA */]) { petSVG(f, Object.assign({ static: true, frame: 'fit', lite: true, rig: true, rig3: true }, ex)); R[ky] = petSVG.rig; }
  const R0 = R.normal; if (!R0 || !R0.y3) return Promise.resolve(null);
  const vb = R0.vb, img = (content, defs) => new Promise(res => { const w = Math.max(1, Math.round(vb[2] * 2)), h = Math.max(1, Math.round(vb[3] * 2)); const im = new Image(); im.onload = () => res({ img: im, vb }); im.onerror = () => res(null);
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" width="${w}" height="${h}"><defs>${defs}</defs>${content}</svg>`); });
  const BK = R0.y3.back != null ? R0.y3.back : R0.back;   // (what lies behind the body, the tail apart: it turns on its own)
  const half = sd => `<clipPath id="y3h${sd}"><rect x="${sd < 0 ? -999 : 0}" y="-999" width="999" height="1998"/></clipPath>`;
  return Promise.all([img(R0.y3.base, R0.defs), img(R0.y3.feat, R0.defs), img(R.happy.y3.feat, R.happy.defs), img(R.hurt.y3.feat, R.hurt.defs), img(R.blink.y3.feat, R.blink.defs), R.attack && R.attack.y3 ? img(R.attack.y3.feat, R.attack.defs) : null,
    BK ? img(`<g clip-path="url(#y3h-1)">${BK}</g>`, R0.defs + half(-1)) : null, BK ? img(`<g clip-path="url(#y3h1)">${BK}</g>`, R0.defs + half(1)) : null, R0.y3.tail ? img(R0.y3.tail, R0.defs) : null])
    .then(g => g[0] && g[1] ? { base: g[0], feat: { normal: g[1], happy: g[2] || g[1], hurt: g[3] || g[1], blink: g[4] || g[1], attack: g[5] || g[1] }, backL: g[6], backR: g[7], tail: g[8], tp: R0.y3.tp, yb: R0.y3.yb, top: R0.y3.top, bw: R0.y3.bw, ey: R0.y3.ey } : null);
}
const Y3TMP = { cv: null };
/* a pet's picture is an SVG image, and an SVG drawn at a size that changes from frame to frame (the pet breathes and
   squashes as it moves) is painted afresh by the browser every time: in a Tower fight that cost more than the whole of the
   fiend's arena. So it is copied once into a canvas at about the size it is drawn (device pixels per unit of the
   picture: ppu), and that copy is drawn instead; it is copied again only if the pet comes to be drawn much larger or
   smaller than that */
function petRaster(s, ppu, exact) {
  const r = s.ras;
  if (r && (exact ? ppu <= r.k * 1.12 && ppu >= r.k * 0.89 : ppu <= r.k * 1.4 && ppu >= r.k * 0.6)) return r;
  if (!s.img || !(s.img.naturalWidth > 0)) return null;
  const [, , vw, vh] = s.vb, k = Math.min(8, Math.max(0.25, ppu * (exact ? 1 : 1.15))), cv = (r && r.cv) || document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(vw * k)); cv.height = Math.max(1, Math.ceil(vh * k));
  const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(s.img, 0, 0, cv.width, cv.height);
  return (s.ras = { cv, k });
}
/* v591 AR: the armour on the Tower's 2D drawing of a pet (when the GPU did not draw it), with Canvas2D inside the body
   transform: the same anchor, layout and pose as on the GPU (03b2), from the atlas's half-size copy; one buffer */
const ARM_Q2 = { q: null, p: { x: 0, y: 0, w: 0, h: 0, turn: 0, lift: 0 } };
/* v596 AW: a wraparound outfit (03b2b) on the 2D drawing: the same fit and pose records as on the GPU, each cap following its
   own arm as drawPetRig turned it this frame (ARM30_2D: the arms' angles, narrowing and offsets, written by the arms' loop);
   the chest, then the far cap, then the near one, from the family's picture. The pet's own breastplate is left out by
   drawing the rig of arm30Strip's copy of its form (arm30RigOf, made once; the plain rig until then) and each gold guard
   under its cap by the arms' loop */
const ARM30_2D = { Q: { yaw: 0, aL: 0, aR: 0, nwL: 1, nwR: 1, oxL: 0, oyL: 0, oxR: 0, oyR: 0, hideL: false, hideR: false, hideC: false }, P: null, B: null };
const ARM30_RIGS = new WeakMap();
function arm30RigOf(f) { const f2 = typeof arm30Strip === 'function' ? arm30Strip(f) : f; if (!f2 || f2 === f) return null; let e = ARM30_RIGS.get(f2); if (!e) { e = { r: null }; ARM30_RIGS.set(f2, e); loadRig(f2).then(r => { e.r = r; }, () => {}); } return e.r; }
// v602: (worn on the 2D drawing only once the rig without the pet's own plate is made (asked for as soon as a wrap is worn): never the plain rig's plate under a wrap; until then the pet as it is)
function arm30Worn2D(S, o) { const D = o && o.arm !== undefined ? o.arm : S && S.form && typeof armOfForm === 'function' ? armOfForm(S.form) : null; if (!(D && D.wrap)) return null;
  if (S && S.form && S.form.x && S.form.x.armor) { const R2 = arm30RigOf(S.form); if (!(R2 && R2.front)) return null; } return armReady(D) ? D : null; }
function arm30Q2D(yaw) { const Q = ARM30_2D.Q; Q.yaw = yaw || 0; Q.aL = Q.aR = Q.oxL = Q.oyL = Q.oxR = Q.oyR = 0; Q.nwL = Q.nwR = 1; Q.hideL = ARM30_HIDE.left; Q.hideR = ARM30_HIDE.right; Q.hideC = ARM30_HIDE.chest; return Q; }
function armRig2D(c, S, RG, k, P, yaw, o) {
  const D = o && o.arm !== undefined ? o.arm : S && S.form && typeof armOfForm === 'function' ? armOfForm(S.form) : null; if (!D) return;
  if (D.wrap) { const im = ARM30_ATLAS.img(D.fam); if (!im || !arm30Worn2D(S, o)) return;   /* (v602: never over the plain rig's plate) */ const Z = ARM30_2D; if (!Z.P) { Z.P = arm30PoseRec(); Z.B = arm30Buffer(); Z.W = arm30WrapRec(); }
    const Q2 = Z.Q, A = arm30Anchor(S.form, RG.armSc || 1); Q2.yaw = yaw || 0;
    // v602: the body's own motion the wrap follows, as the feet were stepped here (drawPetRig, drawRigYaw): each foot's lift and
    // place, a jump's height, the squash, the clock; the motion and the chest's warp as on the GPU (03b2b arm30Motion, arm30Warp2D)
    const ph = P.walk || 0, mv = P.moving ? 1 : 0, cw = Math.cos(yaw || 0), sw = Math.sin(yaw || 0), lx = RG.footPv ? -RG.footPv[0] : A.W * 0.25, zF = 0.32 * A.W / 2.16;
    for (const sd of [1, -1]) { const a2 = ph + (sd < 0 ? Math.PI : 0), x = -sd * lx, fx = x * cw - zF * sw + sd * mv * Math.cos(a2) * 1.8, fl = mv * Math.max(0, Math.sin(a2)) * 5.2 - (P.hopFoot || 0);
      if (sd > 0) { Q2.fL = fl; Q2.fxL = fx; } else { Q2.fR = fl; Q2.fxR = fx; } }
    Q2.t = P.t || 0; Q2.air = Math.max(0, (o && o.air) || 0) / (k || 1); Q2.sq = (o && o.sq) || 0;
    const wr = arm30Motion(S.form, D, Q2, A, Z.W), Q = arm30Layout(D, arm30PoseMove(arm30Pose(A, Q2, Z.P), wr), Z.B);
    arm30Draw2D(c, im, Q, k, ARM30_ATLAS.scale(D.fam), Math.sin(yaw || 0) > 0 ? [0, 2, 1] : [0, 1, 2], wr); return; }
  const sm = ARM_ATLAS.small; if (!sm) return;
  if (!ARM_Q2.q) ARM_Q2.q = armBuffer();
  const Q = armLayout(D, armPose(D, armAnchor(S.form, RG.armSc || 1), yaw, P.t || 0, ARM_Q2.p), ARM_Q2.q);
  armDraw2D(c, sm, Q, k, 0.5);
}
/* v593 HG: the headgear on the Tower's 2D drawing of a pet (when the GPU did not draw it), with Canvas2D inside the body
   transform: the same socket, place and pose as on the GPU (03b3), from the atlas picture; one reused pose object */
const HG_Q2 = { x: 0, y: 0, w: 0, h: 0, ax: 0, ay: 0, top: 0, r: 0 };
function hgRig2D(c, S, RG, k, P, yaw, o, slide) {
  const D = o && o.hg !== undefined ? o.hg : S && S.form && typeof hgOfForm === 'function' ? hgOfForm(S.form) : null; if (!D) return;
  const im = hgImg(D); if (!im) { hgWant(D); return; }   // (v603: the forty from their family's texture)
  const Q = hgPose(D, hgAnchor(S.form, RG.armSc || 1), yaw, P.t || 0, 0, HG_Q2, slide);
  hgDraw2D(c, im, D, Q, k, hgScale(D));
}
/* the pet in parts (o.pose: its walk's phase and how far it walks, a skill's lift of the arms, the wings' beat): the
   wings, what lies behind the body, the feet, the body and face, the arms. Falls back to the whole picture */
const PGL_YAW = new WeakMap();
function drawPetRig(c, RG, S, h, o) {
  // v596 AW: a wrap worn (its picture loaded): the rig without the pet's own breastplate, once it is made; the caps' arm poses this frame
  const WR2 = arm30Worn2D(S, o); if (WR2) { arm30Q2D(0); if (S.form && S.form.x && S.form.x.armor) { const R2 = arm30RigOf(S.form); if (R2 && R2.front) RG = R2; } }
  const k = h / S.bodyTop, m = c.getTransform(), ppu = k * Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d), 0.5), P = o.pose || {};
  const put = (pt2, side) => { if (!pt2 || !pt2.img) return; const R = petRaster(pt2, ppu, true), [vx, vy, vw, vh] = pt2.vb; if (side < 0) { c.save(); c.scale(-1, 1); c.drawImage(R ? R.cv : pt2.img, vx * k, vy * k, vw * k, vh * k); c.restore(); } else c.drawImage(R ? R.cv : pt2.img, vx * k, vy * k, vw * k, vh * k); };
  const about = (pv, f2) => { c.translate(pv[0] * k, pv[1] * k); f2(); c.translate(-pv[0] * k, -pv[1] * k); };
  const turned = (pt2, pv, ang, side, extra) => { if (!pt2 || !pt2.img) return; c.save(); if (side < 0) c.scale(-1, 1); c.translate(pv[0] * k, pv[1] * k); c.rotate(ang); if (extra) extra(); c.translate(-pv[0] * k, -pv[1] * k); put(pt2, 1); c.restore(); };
  // a part turned about a pivot, drawn ahead for each turn (to 3 degrees) and laid down as a plain copy
  const baked = (pt2, pv, deg) => { const R = petRaster(pt2, ppu, true); if (!R) return null; if (pt2.bk !== R) { pt2.bk = R; pt2.turns = new Map(); }
    const q = Math.round(deg / 3), hit = pt2.turns.get(q); if (hit) return hit;
    const [vx, vy, vw, vh] = pt2.vb, M = new DOMMatrix().translate(pv[0], pv[1]).rotate(q * 3).translate(-pv[0], -pv[1]);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; [[vx, vy], [vx + vw, vy], [vx, vy + vh], [vx + vw, vy + vh]].forEach(([x, y]) => { const P2 = M.transformPoint({ x, y }); x0 = Math.min(x0, P2.x); y0 = Math.min(y0, P2.y); x1 = Math.max(x1, P2.x); y1 = Math.max(y1, P2.y); });
    const kz = R.k, cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil((x1 - x0) * kz)); cv.height = Math.max(1, Math.ceil((y1 - y0) * kz));
    const g2 = cv.getContext('2d'); g2.setTransform(kz, 0, 0, kz, -x0 * kz, -y0 * kz); g2.transform(M.a, M.b, M.c, M.d, M.e, M.f); g2.drawImage(R.cv, vx, vy, vw, vh);
    const F2 = { cv, x0, y0, w: x1 - x0, h: y1 - y0 }; pt2.turns.set(q, F2);
    if (pt2.turns.size > 60) { const k0 = pt2.turns.keys().next().value, o0 = pt2.turns.get(k0); pt2.turns.delete(k0); o0.cv.width = o0.cv.height = 0; }
    return F2; };
  const lay = (F2, side) => { if (!F2) return; if (side < 0) { c.save(); c.scale(-1, 1); } c.drawImage(F2.cv, F2.x0 * k, F2.y0 * k, F2.w * k, F2.h * k); if (side < 0) c.restore(); };
  const D2R = Math.PI / 180, ph = P.walk || 0, mv = P.moving ? 1 : 0, cast = P.cast || 0, castUlt = !!P.ult;
  // v492 PH: hanging from a zip line's grip (pose.hang: PET_HANG, 02h2): the arms raised and lengthened to the bar, the feet
  // dangling, the pet swung about the grip (c turned here); a pet with no arms gets small stretchy arms and paws on the bar
  const HG = P.hang > 0.001 && typeof PET_HANG !== 'undefined' ? PET_HANG.rig(c, RG, S, k, P) : null;
  if (HG && !HG.armed) PET_HANG.paws(c, HG, k, S.form, false);
  // on the GPU (PetGL, 2.5D): the same pose, the arms and plates growing from behind the body, a little turn; the parts
  // below draw it as before when it cannot be drawn that way (no WebGL, its layers not made yet). A Legendary's wings
  // beat as in the room; its lights (o.glLights) and the aurora round it (o.aurora: the dungeons and the Rift) too
  if (typeof PetGL !== 'undefined' && S.form && !o.noGL) {
    const fs = sd => { const a = ph + (sd < 0 ? Math.PI : 0); return [mv * Math.cos(a) * 1.8 * sd, -mv * Math.max(0, Math.sin(a)) * 5.2 + (P.hopFoot || 0)]; };
    // (a skill lifts the arms out and up: they grow from behind the body, so a lift toward it would hide them)
    const env = cast > 0 ? Math.max(0, Math.min(1, cast * 5, (1 - cast) * 3)) : 0, lift = env * (castUlt ? 112 : 62);
    const arm = sd => { const swg = mv ? Math.sin(ph + (sd < 0 ? 0 : Math.PI)) * 26 : Math.sin((P.t || 0) * 2.2) * 3; return swg * (1 - Math.min(1, Math.abs(lift) / 55)) + lift + (P.hopArm || 0) + (P.hopArmS ? P.hopArmS[sd > 0 ? 0 : 1] || 0 : 0); };
    // (it turns a little the way it walks, easing round as it sets off and stops; a pose's own yaw wins)
    let Y = PGL_YAW.get(S); if (!Y) { Y = { y: 0, t: P.t || 0 }; PGL_YAW.set(S, Y); } const ydt = clamp((P.t || 0) - Y.t, 0, 0.1); Y.t = P.t || 0; Y.y += ((mv ? 0.3 : 0) - Y.y) * (1 - Math.exp(-ydt * 6));
    // v608 AA: a normal attack's pose (ATK_POSE: pose.atkW of the way from the swing above to pose.atkL / atkR; none while hanging from a grip)
    const aw = P.atkW > 0 && !(P.hang > 0.001) ? Math.min(1, P.atkW) : 0, armA = sd => { const a0 = arm(sd); return aw ? a0 + ((sd > 0 ? P.atkL : P.atkR) - a0) * aw : a0; };
    const GP = { t: P.t || 0, yaw: P.yaw ? P.yaw : Y.y, face: o.face || 'normal', faceWarm: P.faceWarm /* v608 AA: a face made ahead */, footL: fs(1), footR: fs(-1), armL: armA(1), armR: armA(-1), wing: Math.sin(P.wingPh || 0) * (P.wingAmp || 8) + (P.wingFl || 0), wingAs: P.wingAs || 0 /* v610 AB: + the left wing, - the right */, tail: Math.sin((P.t || 0) * 2.4 + ph) * (mv ? 12 : 6),
      legPh: P.wingPh || 0, legAmp: P.wingAmp || 8, air: (o.air || 0) / k, lift: (o.lift || 0) / k, sq: o.sq || 0 /* v602: a worn wrap follows the jump and the squash */ };
    if (HG) { const fa = PET_HANG.foot(HG, 1), fb = PET_HANG.foot(HG, -1); GP.yaw = 0; GP.footL = [GP.footL[0] + fa[0], GP.footL[1] + fa[1]]; GP.footR = [GP.footR[0] + fb[0], GP.footR[1] + fb[1]]; GP.hangTop = -(HG.gy + HG.pr + 10);   /* v492 PH */
      if (HG.armed) { GP.armL = lerp(GP.armL, HG.gl.deg, HG.w); GP.armR = lerp(GP.armR, HG.gl.deg, HG.w); GP.armStr = { hv: HG.G.hv, cut: HG.G.cut, ext: HG.gl.ext * HG.w }; } }
    if (PetGL.draw(c, S.form, k, GP, { lite: true, bare: !!o.bare, lights: !!o.glLights, aurora: o.aurora || 0, mirror: !!o.flip, live: true /* v478e: drawn every frame */, arm: o.arm /* v591 AR */, hg: o.hg /* v593 HG */ })) { if (HG && !HG.armed) PET_HANG.paws(c, HG, k, S.form, true); return; }   /* v492 PH (the paws on the bar) */
    if (PetGL.pending(S.form)) { petWaiting(c, h, S); return; }   /* v662 */
  }
  // wings: a Legendary's pairs beat as they do in the room (rise and close, sweep down and open; each a moment after
  // the main one); an ordinary pet's wings flutter
  const legWings = () => {
    // (each pair's beat is drawn ahead as 16 still pictures, the turn and the close already in them, so a frame lays down
    // plain copies, the far side's flipped: a turned copy costs a phone's painter several times a plain one)
    const [up, down] = RG.flap || [8, 8], BT = RG.beat || [1, 1, 1], wph = (P.wingPh || 0) * BT[0], NB = 16, TAU = Math.PI * 2;
    RG.legW.forEach(w => { if (!w.img) return; const R = petRaster(w, ppu, true); if (!R) return;
      if (w.bk !== R) { w.bk = R; w.frames = []; }
      const u = (((wph - w.lag) % TAU) + TAU) % TAU, j = Math.floor(u / TAU * NB) % NB;
      let F2 = w.frames[j];
      if (!F2) {
        const q = Math.sin((j + 0.5) / NB * TAU), amp = 12 * BT[1], fold = Math.min(0.5, 0.24 * BT[2]), a = clamp(q * amp, -down, up) * w.k * D2R, kk = (0.5 + 0.5 * q) * w.k, sp = 1 - fold * kk, su = 1 - fold * 0.25 * kk, th = w.th * D2R;
        // the wing's corners (pet units) through the beat's turn about its root, to size the still
        const [vx, vy, vw, vh] = w.vb, pv = w.pv, M = new DOMMatrix().translate(pv[0], pv[1]).rotate(a / D2R).rotate(th / D2R).scale(su, sp).rotate(-th / D2R).translate(-pv[0], -pv[1]);
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; [[vx, vy], [vx + vw, vy], [vx, vy + vh], [vx + vw, vy + vh]].forEach(([x, y]) => { const P2 = M.transformPoint({ x, y }); x0 = Math.min(x0, P2.x); y0 = Math.min(y0, P2.y); x1 = Math.max(x1, P2.x); y1 = Math.max(y1, P2.y); });
        const kz = R.k, cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil((x1 - x0) * kz)); cv.height = Math.max(1, Math.ceil((y1 - y0) * kz));
        const g2 = cv.getContext('2d'); g2.setTransform(kz, 0, 0, kz, -x0 * kz, -y0 * kz); g2.transform(M.a, M.b, M.c, M.d, M.e, M.f); g2.drawImage(R.cv, vx, vy, vw, vh);
        F2 = w.frames[j] = { cv, x0, y0, w: x1 - x0, h: y1 - y0 };
      }
      // (pose.wingSmooth: drawn large, as on the Team stage, the 16 stills would show as steps; the still is turned on
      // about the wing's root by what the beat's angle has moved on since it, so the beat is smooth at any size)
      let rr = 0;
      if (P.wingSmooth) { const amp = 12 * BT[1], qj = Math.sin((j + 0.5) / NB * TAU); rr = (clamp(Math.sin(u) * amp, -down, up) - clamp(qj * amp, -down, up)) * w.k * D2R; }
      if (rr) { const px = w.pv[0] * k, py = w.pv[1] * k;
        for (const sd of [1, -1]) { c.save(); if (sd < 0) c.scale(-1, 1); c.translate(px, py); c.rotate(rr); c.translate(-px, -py); c.drawImage(F2.cv, F2.x0 * k, F2.y0 * k, F2.w * k, F2.h * k); c.restore(); }
        return; }
      c.drawImage(F2.cv, F2.x0 * k, F2.y0 * k, F2.w * k, F2.h * k);
      c.save(); c.scale(-1, 1); c.drawImage(F2.cv, F2.x0 * k, F2.y0 * k, F2.w * k, F2.h * k); c.restore();
    }); };
  // (pose.yaw: a turn about the upright axis, in parts placed in depth; the layers are made the first time a pet turns,
  // and until they are ready it is drawn facing front as before)
  const yaw = P.yaw && Math.cos(P.yaw) < 0.99999 ? P.yaw : 0;   // (a whole turn is facing front again)
  if (yaw && S.form) { let Y3 = RIG3.get(RG); if (Y3 === undefined) { RIG3.set(RG, null); makeRig3(WR2 && RG !== S.rig ? arm30Strip(S.form) : S.form).then(r => RIG3.set(RG, r || false)).catch(() => RIG3.set(RG, false)); Y3 = null; }
    if (Y3) { drawRigYaw(c, RG, Y3, k, ppu, P, o, yaw, { put, lay, baked, D2R, ph, mv, cast, castUlt, legWings, S /* v591 AR */ }); return; } }
  if (RG.legW) legWings();
  else if (RG.wing) { const wa = Math.sin(P.wingPh || 0) * (P.wingAmp || 8) + (P.wingFl || 0), as = P.wingAs || 0; lay(baked(RG.wing, RG.wingPv, wa + as), 1); lay(as ? baked(RG.wing, RG.wingPv, wa - as) : baked(RG.wing, RG.wingPv, wa), -1); }   // (v610 AB: wingAs, one side flared)
  put(RG.back, 1);
  // feet: stepping, one up as the other comes down, and shuffled a little; still, they rest
  const feet = () => { if (RG.foot) [1, -1].forEach(sd => { const q = Math.sin(ph + (sd < 0 ? Math.PI : 0)), lift = mv * Math.max(0, q) * 5.2, sh = mv * Math.cos(ph + (sd < 0 ? Math.PI : 0)) * 1.8, fd = HG ? PET_HANG.foot(HG, sd) : [0, 0];   /* v492 PH (fd: dangling) */
    c.save(); if (sd < 0) c.scale(-1, 1); c.translate((sh + fd[0]) * k, (-lift + (P.hopFoot || 0) + fd[1]) * k); put(RG.foot, 1); c.restore(); }); };
  if (!RG.footOver) feet();   // v478d PP (footOver: the painted feet lie over the body, as on the GPU: their ankles over its outline)   /* (hopFoot: the Trampoline's feet dangle in the air, 20k2b) */
  // arms: swinging opposite the feet as it walks, breathing at rest; a skill lifts them forward, an Ultimate high overhead.
  // They grow out from behind the body (drawn before it), each with its shoulder plate over its root
  if (RG.arm || RG.paul) [1, -1].forEach(sd => {
    const sw = mv ? Math.sin(ph + (sd < 0 ? 0 : Math.PI)) * 26 : Math.sin((P.t || 0) * 2.2) * 3;
    const env = cast > 0 ? Math.max(0, Math.min(1, cast * 5, (1 - cast) * 3)) : 0, lift = env * (castUlt ? 112 : -62);
    const deg1 = sw * (1 - Math.min(1, Math.abs(lift) / 55)) + lift + (P.hopArm || 0) + (P.hopArmS ? P.hopArmS[sd > 0 ? 0 : 1] || 0 : 0);   /* (+ hopArm: Earth's Shockwave Trampoline swings them through its jumps, 20k2b; hopArmS: each arm its own, Earth's Rocky, 20k2k) */
    const aw = P.atkW > 0 && !HG ? Math.min(1, P.atkW) : 0, deg0 = aw ? deg1 + ((sd > 0 ? P.atkL : P.atkR) - deg1) * aw : deg1;   // v608 AA (a normal attack's pose, as on the GPU)
    const HA = HG && HG.armed, deg = HA ? lerp(deg0, HG.d2.deg, HG.w) : deg0, ext = HA ? HG.d2.ext * HG.w : 0;   // v492 PH (raised and lengthened to a zip line's grip)
    if (RG.arm) lay(ext > 0.75 ? PET_HANG.arm2D(RG.arm, RG.armPv, ppu, HG.G, ext, deg) || baked(RG.arm, RG.armPv, deg) : baked(RG.arm, RG.armPv, deg), sd);
    if (WR2) { const Q = ARM30_2D.Q; if (sd > 0) Q.aL = deg * Math.PI / 180; else Q.aR = -deg * Math.PI / 180; }   // v596 AW (each cap follows its own arm: the right one is drawn mirrored)
    if (RG.paul && RG.paulPv && !(WR2 && !(sd > 0 ? ARM30_2D.Q.hideL : ARM30_2D.Q.hideR))) lay(baked(RG.paul, RG.paulPv, deg * 0.18), sd);   // (v596 AW: not under a cap)
  });
  put(RG.front[o.face || 'normal'] || RG.front.normal, 1);
  if (!WR2) armRig2D(c, S, RG, k, P, 0, o);   // v591 AR (the armour, only here where the GPU did not draw the pet)
  hgRig2D(c, S, RG, k, P, 0, o);   // v593 HG (the headgear, likewise)
  if (RG.footOver) feet();
  if (WR2) armRig2D(c, S, RG, k, P, 0, o);   // v597: a wraparound outfit after the feet, its hem lapping over their tops (as on the GPU)
  if (HG && !HG.armed) PET_HANG.paws(c, HG, k, S.form, true);   // v492 PH
}
/* the pet turned by yaw about its upright axis: each part placed at its own 3D spot (x' = x cos - z sin, depth =
   x sin + z cos; z toward the viewer), drawn far to near round the body. The body keeps its outline and its light (a
   round body under a fixed light looks the same as it turns); what faces front slides round it, narrowing, and fades at
   the edge, cut to the body's outline; from behind, the back of the head darkens a little and what lay behind the body
   (ears, tail) comes in front of it, mirrored */
function drawRigYaw(c, RG, Y3, k, ppu, P, o, yaw, U) {
  const { put, lay, baked, ph, mv, cast, castUlt } = U, cw = Math.cos(yaw), sw = Math.sin(yaw), bw = Y3.bw || 30, sm = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  const items = [];   // [depth, draw]
  // behind the body: each half a card at depth zB, turned
  // (each half moves as a whole to its turned place, narrowing a little toward the side view and mirrored from behind:
  // flat things squashed to a sliver read as a crack, not as an ear seen edge on)
  const zB = -0.38 * bw, card = Math.sign(cw || 1) * (0.55 + 0.45 * Math.abs(cw));
  [[-1, Y3.backL], [1, Y3.backR]].forEach(([sd, pt2]) => { if (!pt2) return; const xc = sd * 0.55 * bw; items.push([xc * sw + zB * cw, () => { c.save(); c.translate((xc * cw - zB * sw) * k, 0); c.scale(card, 1); c.translate(-xc * k, 0); put(pt2, 1); c.restore(); }]); });
  // the tail: it peeks out at one side facing front; it sits at the back's middle, low, facing away (and sticks out
  // behind at the side view), mirrored from behind
  if (Y3.tail && Y3.tp) { const [tx, ty] = Y3.tp, zT = -0.85 * bw, u = (1 - cw) / 2, ax = lerp(tx * cw, 0, u * u) - zT * sw * 0.8, ay = lerp(ty, Y3.yb != null ? Y3.yb - (Y3.yb - ty) * 0.15 - bw * 0.45 : ty, sm(u));
    items.push([tx * sw * 0.3 + zT * cw, () => { c.save(); c.translate(ax * k, ay * k); c.scale(cw < 0 ? -1 : 1, 1); c.translate(-tx * k, -ty * k); put(Y3.tail, 1); c.restore(); }]); }
  if (RG.legW || RG.wing) items.push([zB * 1.2 * cw - 0.001, () => { c.save(); c.translate(-zB * 1.2 * sw * k, 0); c.scale(card, 1); if (RG.legW) U.legWings(); else { const wa = Math.sin(P.wingPh || 0) * (P.wingAmp || 8) + (P.wingFl || 0), as = P.wingAs || 0; lay(baked(RG.wing, RG.wingPv, wa + as), 1); lay(baked(RG.wing, RG.wingPv, wa - as), -1); } c.restore(); }]);
  // feet and arms: forward of the middle, on either side
  if (RG.foot) { const lx = RG.footPv ? -RG.footPv[0] : bw * 0.5, zF = 0.32 * bw; [1, -1].forEach(sd => { const x = -sd * lx, xs = x * cw - zF * sw, q = Math.sin(ph + (sd < 0 ? Math.PI : 0)), lift = mv * Math.max(0, q) * 5.2, sh = mv * Math.cos(ph + (sd < 0 ? Math.PI : 0)) * 1.8;
    items.push([x * sw + zF * cw, () => { c.save(); c.translate((xs - x) * k, 0); if (sd < 0) c.scale(-1, 1); c.translate(sh * k, (-lift + (P.hopFoot || 0)) * k); put(RG.foot, 1); c.restore(); }]); }); }
  if (RG.arm) { const ax = RG.armPv ? RG.armPv[0] : bw * 0.8, zA = 0.18 * bw; [1, -1].forEach(sd => { const x = sd * ax, xs = x * cw - zA * sw;
    const swg = mv ? Math.sin(ph + (sd < 0 ? 0 : Math.PI)) * 26 : Math.sin((P.t || 0) * 2.2) * 3, env = cast > 0 ? Math.max(0, Math.min(1, cast * 5, (1 - cast) * 3)) : 0, lift = env * (castUlt ? 112 : -62);
    const dg1 = swg * (1 - Math.min(1, Math.abs(lift) / 55)) + lift + (P.hopArm || 0), aw = P.atkW > 0 ? Math.min(1, P.atkW) : 0, dg = aw ? dg1 + ((sd > 0 ? P.atkL : P.atkR) - dg1) * aw : dg1;   // v608 AA (a normal attack's pose)
    items.push([x * sw + zA * cw, () => { c.save(); c.translate((xs - x) * k, 0); const nw = 0.6 + 0.4 * Math.abs(cw); c.translate(x * k, 0); c.scale(nw, 1); c.translate(-x * k, 0); lay(baked(RG.arm, RG.armPv, dg), sd); c.restore(); }]);
    if (U.S && arm30Worn2D(U.S, o)) { const Q = ARM30_2D.Q, a = dg * Math.PI / 180, nw = 0.6 + 0.4 * Math.abs(cw); if (sd > 0) { Q.aL = a; Q.nwL = nw; Q.oxL = xs - x; } else { Q.aR = -a; Q.nwR = nw; Q.oxR = xs - x; } } }); }   // v596 AW (each cap follows its own arm round the turn)
  items.sort((a, b) => a[0] - b[0]);
  for (const it of items) if (it[0] < 0) it[1]();
  // the body, then what faces front slid round it and cut to its outline
  put(Y3.base, 1);
  const feat = Y3.feat[o.face || 'normal'] || Y3.feat.normal, fa = sm(cw / 0.32), dark = sm(-cw / 0.6);
  if (fa > 0.01 || dark > 0.01) {
    const m = c.getTransform(), [vx, vy, vw, vh] = Y3.base.vb, kk = k * Math.max(Math.hypot(m.a, m.b), 0.5), W = Math.ceil(vw * kk), Hh = Math.ceil(vh * kk);
    let cv = Y3TMP.cv; if (!cv) cv = Y3TMP.cv = document.createElement('canvas'); if (cv.width < W || cv.height < Hh) { cv.width = Math.max(cv.width, W); cv.height = Math.max(cv.height, Hh); }
    const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, Hh); g.setTransform(kk, 0, 0, kk, -vx * kk, -vy * kk);
    const rb = petRaster(Y3.base, ppu, true), rf = petRaster(feat, ppu, true);
    if (fa > 0.01) { g.save(); g.translate(sw * bw * 0.66, 0); g.scale(Math.max(0.05, cw), 1); g.globalAlpha = fa; g.drawImage(rf ? rf.cv : feat.img, vx, vy, vw, vh); g.restore(); }
    // from behind: the back of the head in a little shade
    if (dark > 0.01) { g.globalAlpha = 0.17 * dark; g.fillStyle = '#2B2433'; g.fillRect(vx, vy, vw, vh); g.globalAlpha = 1; }
    g.globalCompositeOperation = 'destination-in'; g.drawImage(rb ? rb.cv : Y3.base.img, vx, vy, vw, vh); g.globalCompositeOperation = 'source-over';
    c.drawImage(cv, 0, 0, W, Hh, vx * k, vy * k, vw * k, vh * k);
  }
  const W2 = U.S && arm30Worn2D(U.S, o);
  if (cw > 0.3 && U.S && !W2) armRig2D(c, U.S, RG, k, P, yaw, o);   // v591 AR (facing away, its front pieces are not drawn: the kit has no back band)
  if (U.S) hgRig2D(c, U.S, RG, k, P, yaw, o, sw * bw * 0.66);   // v593 HG (on the head whichever way it faces; slid round with the face)
  for (const it of items) if (it[0] >= 0) it[1]();
  if (cw > 0.3 && W2) armRig2D(c, U.S, RG, k, P, yaw, o);   // v602: a wraparound outfit after the near feet and arms, its hem over the feet's tops (as on the GPU and facing front)
}
/* the pet in parts drawn once into a picture of its own, for a frame where copies of it walk the floor too (Mirror
   Twins, Shadow Army, Mirror Image): the pet and every copy are then laid down from that one picture, so each copy steps,
   swings its arms and beats its wings with the pet for the price of a plain picture (one canvas, kept and reused).
   h: the pet's height on the target canvas, ppx: the target's device pixels per unit */
const PET_SNAP = { cv: null, g: null, box: null, dirty: null };
function petSnap(h, o, ppx, S0, N0) {
  const S = S0 || arc.sprites, s = S && S.normal, N = N0 || PET_SNAP; if (S && S.hero) return null;   /* v682 HERO */
  if (!(S && S.rig && S.rig.front && S.rig.front.normal && s && s.vb)) return null;
  // (a canvas with room round the whole picture for an arm raised overhead and the wings at the top of their beat; only
  // what is painted in it each frame is cleared and copied out, so a copy costs what the plain picture did)
  const k = h / S.bodyTop, [vx, vy, vw, vh] = s.vb, mx = vw * 0.3, my = vh * 0.32;
  const x0 = (vx - mx) * k, y0 = (vy - my) * k, W = Math.max(1, Math.ceil((vw + mx * 2) * k * ppx)), H = Math.max(1, Math.ceil((vh + my * 2) * k * ppx));
  if (W * H > 4e6) return null;
  let cv = N.cv; if (!cv) cv = N.cv = document.createElement('canvas');
  if (cv.width < W || cv.height < H || cv.width > W * 1.4 || cv.height > H * 1.4) { cv.width = W; cv.height = H; N.g = null; N.dirty = null; }
  let g = N.g;
  if (!g) {
    g = N.g = cv.getContext('2d');
    // (every picture laid down here widens the box of what was painted)
    const di = CanvasRenderingContext2D.prototype.drawImage;
    g.drawImage = function (im, a1, a2, a3, a4) { const A0 = Array.from(arguments);   /* (kept: a plain function's arguments follow its names) */
      if (N.box && (arguments.length === 5 || arguments.length === 9)) { const m = this.getTransform(), B = N.box; if (arguments.length === 9) { a1 = arguments[5]; a2 = arguments[6]; a3 = arguments[7]; a4 = arguments[8]; }   /* v662 (the GPU's pet is laid down with nine: every copy of it came out empty, and the flat drawing stood in) */
        for (let i = 0; i < 4; i++) { const px = a1 + (i & 1 ? a3 : 0), py = a2 + (i & 2 ? a4 : 0), X = m.a * px + m.c * py + m.e, Y = m.b * px + m.d * py + m.f;
          if (X < B[0]) B[0] = X; if (Y < B[1]) B[1] = Y; if (X > B[2]) B[2] = X; if (Y > B[3]) B[3] = Y; } }
      return di.apply(this, A0); };
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  if (N.dirty) { const d = N.dirty; g.clearRect(d[0], d[1], d[2] - d[0], d[3] - d[1]); } else g.clearRect(0, 0, cv.width, cv.height);
  g.setTransform(ppx, 0, 0, ppx, -x0 * ppx, -y0 * ppx);
  N.box = [1e9, 1e9, -1e9, -1e9];
  SNAPPING++; try { drawPetRig(g, S.rig, S, h, o); } finally { SNAPPING--; }
  const B = N.box; N.box = null;
  if (!(B[2] > B[0])) { N.dirty = null; return null; }
  const sx = Math.max(0, Math.floor(B[0]) - 1), sy = Math.max(0, Math.floor(B[1]) - 1), ex = Math.min(cv.width, Math.ceil(B[2]) + 1), ey = Math.min(cv.height, Math.ceil(B[3]) + 1);
  N.dirty = [sx, sy, ex, ey];
  return { cv, sx, sy, sw: ex - sx, sh: ey - sy, x0: x0 + sx / ppx, y0: y0 + sy / ppx, w: (ex - sx) / ppx, h: (ey - sy) / ppx, ph: h };
}
/* v662 a pet whose painting is still on its way: a soft light stands where it will stand, never its older drawing (the user: the old one shown for a second or two "looks really unprofessional") */
function petWaiting(c, h, S) { if (SNAPPING) return; const f = S && S.form, t = performance.now() / 1000; let col = '#CFE2FF'; try { col = E8[e8Of(abilityElement(f.pal))].color; } catch (e) {} const r = h * (0.62 + 0.05 * Math.sin(t * 5)); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= 0.42 + 0.14 * Math.sin(t * 5); c.drawImage(glowSprite(col), -r, -h * 0.5 - r, r * 2, r * 2); c.globalAlpha *= 0.8; c.drawImage(glowSprite('#FFFFFF'), -r * 0.4, -h * 0.5 - r * 0.4, r * 0.8, r * 0.8); c.restore(); }
let SNAPPING = 0;
/* v662 a still of the painted pet, standing (the user: "when they spin the old model and texture still shows up"): the copies a dodge
   leaves behind, a pet on a button and every other plain picture come from it, no longer from the flat drawing of before. One small canvas
   for each pet and use, made again when it is a moment old (so it wears what the pet wears) */
/* v663 the tiny portraits in a stage (the party's row, the Switch button). The user: "just show the portrait without the armour, I want it to be highly optimized": the plain pet, no outfit, no headgear,
   painted once at ICON_PX tall, cut to what is seen and kept on the phone (02b4g, 'I|'); from then on a small picture laid down: nothing is drawn on the GPU for it, whatever the pet wears.
   undefined: it cannot be painted (the old drawing serves); null: on its way */
const PET_ICON = new WeakMap(), ICON_PX = 96;
function petIcon(f, px) { let q = PET_ICON.get(f); if (!q) { PET_ICON.set(f, q = { cv: null, by: new Map(), bad: false, p: null }); q.p = petIconMake(f, q).catch(() => { q.bad = true; }); } if (q.bad) return undefined; if (!q.cv) return null;
  /* (its own copy for each size it is shown at: smooth, and the size of a stamp) */ const w = Math.max(2, Math.round(q.box[2] / q.tall * px)); if (w >= q.cv.width * 0.75) return q; let s = q.by.get(w); if (!s) { let a = q.cv; const hh = Math.max(2, Math.round(q.box[3] / q.tall * px)); while (a.width > w * 2) { const b = document.createElement('canvas'); b.width = a.width >> 1; b.height = Math.max(1, a.height >> 1); b.getContext('2d').drawImage(a, 0, 0, b.width, b.height); if (a !== q.cv) a.width = a.height = 0; a = b; } const cv = document.createElement('canvas'); cv.width = w; cv.height = hh; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, w, hh); if (a !== q.cv) a.width = a.height = 0; s = { cv, box: q.box, tall: q.tall }; if (q.by.size > 5) q.by.clear(); q.by.set(w, s); } return s; }
async function petIconMake(f, q) { const f2 = typeof arm30Strip === 'function' ? arm30Strip(f) : f, id = 'I|' + PETSTORE.hash(JSON.stringify(f2)), tall = (f.legs.len || 0) + 9 + f.body.h, old = await PETSTORE.get(id); if (old && old.b) { q.cv = await PETSTORE.unpng(old.b); q.box = old.box; q.tall = tall; return; }
  if (typeof PETPAINT === 'undefined' || !PETPAINT.on() || !PetGL.available()) throw new Error('no painter'); const k = ICON_PX / tall, t0 = performance.now(); for (;;) { for (const F of [f2, f]) { if (F === f && f2 !== f && !PetGL.will(f, true)) continue; const B = PetGL.box(F, true) || [-10, -10, 20, 20], c = document.createElement('canvas'); c.width = Math.ceil(B[2] * k); c.height = Math.ceil(B[3] * k); const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(k, 0, 0, k, -B[0] * k, -B[1] * k); let ok = false; try { ok = PetGL.draw(g, F, 1, { t: 0, face: 'normal' }, { lite: true, bake: true, arm: null, hg: null }); } catch (e) { throw e; }
      if (ok && c.width > 24) { const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 > x0) { const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, -x0, -y0); c.width = c.height = 0; q.box = [B[0] + x0 / k, B[1] + y0 / k, o.width / k, o.height / k]; q.tall = tall; q.cv = o; const b = await PETSTORE.png(o); if (b) PETSTORE.put(id, { b, box: q.box }, b.byteLength); return; } }
      c.width = c.height = 0; } if (performance.now() - t0 > 30000) throw new Error('late'); await new Promise(r => setTimeout(r, 60)); } }
const petIconReady = f => { petIcon(f, 1); const q = PET_ICON.get(f); return q.p; };
const PET_STILL = new WeakMap();
function petStill(S, h, ppx, use, age, o) {
  if (!(S && S.form && S.rig && S.rig.front && S.rig.front.normal)) return null;
  let M = PET_STILL.get(S); if (!M) PET_STILL.set(S, M = {});
  if (use !== 'shade') use += Math.round(Math.log2(Math.max(8, h * ppx)));   /* (the row of small icons and the Switch button ask for two sizes: each its own) */
  const now = performance.now(), q = M[use] || (M[use] = { N: { cv: null, g: null, box: null, dirty: null }, t: -1e9, r: null, px: 0, n: 0 }), px = h * ppx;
  if (q.r && now - q.t < age * (q.n < 4 ? 0.5 : 1) && q.px > px * 0.75 && q.px < px * 1.5) return q.r;
  q.t = now; q.px = px; q.n++;
  try { q.r = petSnap(h, Object.assign({ face: 'normal', sprites: S }, o, { pose: { walk: 0, moving: false, t: (PGL_YAW.get(S) || { t: 0.6 }).t, cast: 0, wingPh: 0.4, wingAmp: 8 }, aurora: 0 }), ppx, S, q.N); } catch (e) { q.r = null; }
  return q.r;
}
/* v662 the shadow a pet casts (the user: "the shadow is too sharp, create better shadows casted by the Cocopets"): its own outline, wings and
   ears and all, laid on the ground away from the light (up on the left), crisp where it stands and softer the further it falls; under
   it the round dark of what touches the ground. Lifted (a jump, a Celestial's float) it goes wider, softer and paler. The blurred outline is
   made once from a still and only laid down each frame */
const PET_SHADE = new WeakMap(), SHADE_PX = 120;
function petShade(S, o) {
  const now = performance.now(); let q = PET_SHADE.get(S); if (!q) PET_SHADE.set(S, q = { t: -1e9, n: 0, cv: null });
  if (now - q.t < (q.n < 5 ? 1500 : 9000)) return q.cv ? q : null;
  q.t = now; q.n++;
  const N = petStill(S, SHADE_PX, 1, 'shade', 0, o); if (!N) return q.cv ? q : null;
  const pad = 30, W = Math.ceil(N.w) + pad * 2, H = Math.ceil(N.h) + pad * 2; if (W * H > 4e5) return null;
  if (!q.cv) { q.cv = document.createElement('canvas'); q.tmp = document.createElement('canvas'); }
  const far = 4000, lay = (cv, bl) => { cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.shadowColor = '#000'; g.shadowBlur = bl; g.shadowOffsetX = far; g.drawImage(N.cv, N.sx, N.sy, N.sw, N.sh, pad - far, pad, N.w, N.h); g.shadowColor = 'transparent'; g.shadowOffsetX = 0; return g; };
  const foot = pad - N.y0, g = lay(q.cv, 26), t = lay(q.tmp, 11);   /* (the near blur, kept low down; the far one above it) */
  const cut = (c, a, b) => { c.globalCompositeOperation = 'destination-in'; const G = c.createLinearGradient(0, foot - SHADE_PX * 0.62, 0, foot); G.addColorStop(0, `rgba(0,0,0,${a})`); G.addColorStop(1, `rgba(0,0,0,${b})`); c.fillStyle = G; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; };
  cut(t, 0, 1); cut(g, 0.8, 0); g.globalCompositeOperation = 'lighter'; g.drawImage(q.tmp, 0, 0); g.globalCompositeOperation = 'source-over'; q.tmp.width = q.tmp.height = 0;
  q.x0 = N.x0 - pad; q.y0 = N.y0 - pad; q.w = W; q.h = H; { const M = PET_STILL.get(S); if (M && M.shade) { const n = M.shade.N; if (n.cv) n.cv.width = n.cv.height = 0; delete M.shade; } }   /* (the still goes at once) */ return q;
}
let SHADE_DOT = null;
function petShadow(c, X, Y, h, o, lift) {   /* lift: 0 on the ground .. 1 high above it */
  if (!SHADE_DOT) { const d = SHADE_DOT = document.createElement('canvas'); d.width = d.height = 96; const g = d.getContext('2d'), G = g.createRadialGradient(48, 48, 0, 48, 48, 48); for (let i = 0; i <= 12; i++) { const u = i / 12; G.addColorStop(u, `rgba(8,6,22,${(Math.pow(1 - u * u, 2)).toFixed(3)})`); } g.fillStyle = G; g.fillRect(0, 0, 96, 96); }
  const S = o.sprites || arc.sprites, F = (S && S.form) || null, bw = F && F.body ? F.body.w / ((F.legs && F.legs.len || 0) + 9 + F.body.h) * h : h * 0.5, a0 = c.globalAlpha;
  const Q = o.shade === false ? null : petShade(S, { arm: o.arm, hg: o.hg });
  if (Q) { const k = h / SHADE_PX, sp = Math.cos(o.rot || 0), w = 1 + lift * 0.10; c.save(); c.globalAlpha = a0 * (0.56 - 0.20 * lift) * (0.55 + 0.45 * Math.abs(sp));
    /* (a point as high as y falls y * .34 to the right and y * .26 up the ground) */ c.transform(w, 0, -0.34, 0.26, X + h * lift * 0.10, Y - h * lift * 0.03); if (o.rot) { c.translate(0, -h * 0.5); c.rotate(o.rot); c.translate(0, h * 0.5); } c.scale((o.flip ? -1 : 1) * k * (o.sx || 1), k); c.drawImage(Q.cv, Q.x0, Q.y0, Q.w, Q.h); c.restore(); }
  const r = bw * (1.18 + lift * 0.35), core = bw * 0.74; c.save(); c.globalAlpha = a0 * (0.46 - 0.24 * lift); c.drawImage(SHADE_DOT, X - r, Y - r * 0.33, r * 2, r * 0.66);
  if (lift < 0.95) { c.globalAlpha = a0 * 0.42 * (1 - lift); c.drawImage(SHADE_DOT, X - core, Y - core * 0.22, core * 2, core * 0.44); } c.restore();
}
/* draw the pet with its feet at (x, y) and its body h pixels tall (o.sprites: whose pictures; the arcade's own without) */
function drawPetSprite(c, x, y, h, o) {
  o = o || {};
  const S = o.sprites || arc.sprites, s = S && (S[o.face || 'normal'] || S.normal);
  if (S && S.hero) { HERO.sprite(c, x, y, h, o); return; }   /* v682 HERO */
  c.save();
  c.translate(x, y);
  if (o.rot) { c.translate(0, -h * 0.5); c.rotate(o.rot); c.translate(0, h * 0.5); }
  c.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
  if (o.alpha != null) c.globalAlpha = o.alpha;
  /* v663 a small portrait (o.icon): one picture a pet, made once */ if (o.icon && S && S.form) { const I = petIcon(S.form, h * Math.max(0.5, Math.hypot(c.getTransform().a, c.getTransform().b))); if (I) { const k = h / I.tall; c.drawImage(I.cv, I.box[0] * k, I.box[1] * k, I.box[2] * k, I.box[3] * k); c.restore(); return; } if (I === null) { petWaiting(c, h, S); c.restore(); return; } }
  if (!o.icon && !o.snap && !(o.rig && S && S.rig) && !o.flat && S && S.form && typeof PetGL !== 'undefined') { const m = c.getTransform(), px = Math.max(0.5, Math.hypot(m.a, m.b) / Math.abs(o.sx || 1)), ok = PetGL.will(S.form, true) || PetGL.want(S.form, h / S.bodyTop * px), N = ok ? petStill(S, h, px, o.ghost ? 'ghost' : 'icon', o.ghost ? 450 : 3000, null) : null; if (N) o = Object.assign({}, o, { snap: N, stone: null }); else if (o.ghost) { c.restore(); return; } else if (PetGL.pending(S.form)) { petWaiting(c, h, S); c.restore(); return; } }   /* v662 */
  if (o.snap) { const N = o.snap, q = h / N.ph; c.drawImage(N.cv, N.sx, N.sy, N.sw, N.sh, N.x0 * q, N.y0 * q, N.w * q, N.h * q); if (o.stone && typeof PET_CALCITE !== 'undefined') PET_CALCITE.lay(c, N, q, o.stone); }   /* v627 CP: Calcification's stone, cut to this picture's outline (20zt2c) */
  else if (o.rig && S.rig && S.rig.front && S.rig.front.normal) drawPetRig(c, S.rig, S, h, o);
  else if (s && s.img) {
    if (s.paint) s.paint();
    const [vx, vy, vw, vh] = s.vb, k = h / S.bodyTop, m = c.getTransform(), R = petRaster(s, k * Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d), 0.5));
    c.drawImage(R ? R.cv : s.img, vx * k, vy * k, vw * k, vh * k);
  } else {
    c.fillStyle = '#FFB0C8'; c.strokeStyle = '#2B2433'; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(0, -h / 2, h * 0.45, h / 2, 0, 0, 7); c.fill(); c.stroke();
  }
  c.restore();
}
/* how high a Celestial six-star floats over its magic circle (unit: the ground unit the Tower measures the pet in) */
const petFloatOf = (f, unit, t) => f && f.x && f.x.gold && f.stage >= 7 && f.x.leg ? unit * (0.24 + 0.035 * Math.sin(t * 1.7)) : 0;
/* v478f: a Celestial six-star's magic circle lives with the pet (the user): it flickers strongly (its light breathing from
   about a third to full, never constant), fades away slowly (2 s) while the pet moves and back in when it stands, and when
   the pet casts its Ult it springs in (scale and flash) and stays 6 s whatever the pet does, then fades again if it is moving.
   One state per pet (its form's seed), stepped by the caller's clock. Returns { v: 0..1 shown, pop: 0..1 the spring-in, fk: the flicker } */
const PET_CIRC = new Map();
function petCircleK(key, t, moving, ultNow) {
  let s = PET_CIRC.get(key); if (!s) { if (PET_CIRC.size > 48) PET_CIRC.clear(); s = { v: moving ? 0 : 1, t, hold: 0, inT: 9, ult: false }; PET_CIRC.set(key, s); }
  let dt = t - s.t; s.t = t; if (!(dt > 0)) dt = 0; else if (dt > 0.25) dt = 0.25;
  if (ultNow && !s.ult) { s.hold = 6; s.inT = 0; } s.ult = !!ultNow;
  if (s.hold > 0) s.hold -= dt; s.inT += dt;
  const want = s.hold > 0 || !moving ? 1 : 0;
  if (want > s.v) s.v = Math.min(1, s.v + dt / (s.inT < 0.7 ? 0.3 : 0.9)); else if (want < s.v) s.v = Math.max(0, s.v - dt / 2);
  const pop = s.inT < 0.7 ? 1 - s.inT / 0.7 : 0, fk = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.9 + 0.9 * Math.sin(t * 0.53)), 1.3);
  return { v: s.v, pop, fk };
}
/* the whole pet as the Tower shows it, on any screen (the Tower's floors, the town): a Celestial six-star's magic circle
   turning on the ground (its two layers opposite ways) and its float over it, the contact shadow that lifts with a jump
   and its element glowing faintly on the ground, its lights circling it (the far side behind the body, the near side in
   front), and the body in parts (feet stepping, arms swinging, wings beating; breathing when still) or whole until its
   parts are made. X, Ybase: the ground point under its feet; h: its height. o:
   { sprites (loadSprites' pictures, .rig from loadRig when made), form (default sprites.form), t (seconds), face
     'normal'|'happy'|'hurt'|'blink', moving, walk (the step's phase), wingPh, wingAmp, flip, z (px up in a jump), sx, sy,
     rot, el (its element key: the glow's colour; none without), aurora (a six-star's aurora round it, on the GPU: the
     dungeons and the Rift; 0..1, less as it fades), unit (the ground unit the shadow and float are measured
     in, default h / 1.02), tile (the step bob's unit, default unit), float (default: a Celestial six-star's; false when it
     lies dead), circle/glow/shadow/lights (default on), rig (default true), snap (petSnap's copy), pose (overrides the
     one built here), pre(c, lay) (drawn after the ground layer and before the body: lay = { X, Y: the feet in the air,
     z, fl, bob }), body (false: the ground layer and pre only, a blink frame), breathe (default true), alpha } */
function drawPetFull(c, X, Ybase, h, o) {
  o = o || {};
  if (((o.sprites || arc.sprites) || {}).hero || (o.form && o.form.hero)) { HERO.full(c, X, Ybase, h, o); return; }   /* v682 HERO (31y3) */
  const S = o.sprites || arc.sprites, PF = o.form || (S && S.form) || curForm(), t = o.t || 0, unit = o.unit || h / 1.02, T = o.tile || unit;
  const LGc = PF.x && PF.x.gold && PF.stage >= 7 && PF.x.leg ? PF.x.leg : null, fl = o.float === false ? 0 : petFloatOf(PF, unit, t), z = o.z || 0;
  const CK = LGc && o.circle !== false && o.part !== 'body' ? petCircleK(PF.seed != null ? PF.seed : PF, t, !!o.moving, !!(o.ult || (o.pose && o.pose.ult))) : null;   // v478f
  if (LGc && o.circle !== false && CK && CK.v > 0.01) {
    // (or its ring: smooth light, spiked metal or its element, turning faster; drawn from pictures made once)
    // v478f: shown as much as CK.v (eased), springing in for an Ult (CK.pop: from small, turning on, with a flash of its glow)
    const cv2 = CK.v * CK.v * (3 - 2 * CK.v), pp = CK.pop, pz = 1 - 0.55 * pp * pp * (1 + 1.6 * (1 - pp)) + 0.08 * Math.sin((1 - pp) * Math.PI) * (pp > 0 ? 1 : 0);
    const RG2 = legRingOf(LGc, PF), sp2 = ringSpin(RG2.style, RG2.el), R2 = h * 1.25 * pz, m0 = c.getTransform(), px = R2 * 2 * Math.hypot(m0.a, m0.b), A = magicCircleCanvas(LGc.c, 'outer', px, RG2.style, RG2.el), B = magicCircleCanvas(LGc.c, 'inner', px, RG2.style, RG2.el);
    // (its soft glow first, each layer blurred and a little larger, added onto the ground and breathing with it)
    const GA = magicCircleGlow(LGc.c, 'outer', px, RG2.style, RG2.el), GB = magicCircleGlow(LGc.c, 'inner', px, RG2.style, RG2.el), G2 = R2 * 1.3;
    if (GA && GB && GA.width && GB.width) { c.save(); c.translate(X, Ybase); c.scale(1, 0.34); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, cv2 * (0.15 + 0.85 * CK.fk + 0.9 * pp));   /* v478f: a strong flicker (was 0.5..1) */
      c.save(); c.rotate(t * 6.283 / 28 * sp2 + pp * pp * 4); c.drawImage(GA, -G2, -G2, G2 * 2, G2 * 2); c.restore();
      c.rotate(-t * 6.283 / 16 * sp2 - pp * pp * 5); c.drawImage(GB, -G2, -G2, G2 * 2, G2 * 2); c.restore(); }
    if (A && B && A.width && B.width) { c.save(); c.translate(X, Ybase); c.scale(1, 0.34); c.globalAlpha = cv2 * (0.3 + 0.7 * CK.fk);   /* v478f: a strong flicker (was 0.72..1) */
      c.save(); c.rotate(t * 6.283 / 28 * sp2 + pp * pp * 4); c.drawImage(A, -R2, -R2, R2 * 2, R2 * 2); c.restore();
      c.rotate(-t * 6.283 / 16 * sp2 - pp * pp * 5); c.drawImage(B, -R2, -R2, R2 * 2, R2 * 2); c.restore(); }
  }
  // a soft contact shadow that lifts with jumps, and the pet's element glowing faintly on the ground beneath it
  if (o.shadow !== false && o.part !== 'body') petShadow(c, X, Ybase, h, o, Math.min(1, Math.max(0, z + fl) / (T * 1.2)));   /* v662 (it was a hard-edged oval) */
  const EC = o.el && typeof E8 !== 'undefined' && E8[o.el] ? E8[o.el].color : null;
  if (EC && o.glow !== false && o.part !== 'body') { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.14 + 0.05 * Math.sin(t * 3); blitSized(c, glowSprite(EC), X - unit * 0.9, Ybase - unit * 0.4, unit * 1.8, unit * 0.8); c.restore(); }
  const moving = !!o.moving, walk = o.walk || 0, bob = moving ? Math.abs(Math.sin(walk)) * T * 0.06 : 0, Y = Ybase - z - bob - fl;
  if (o.pre && o.part !== 'body') o.pre(c, { X, Y, z, fl, bob });
  if (o.body === false || o.part === 'ground') return;
  let sx = o.sx || 1, sy = o.sy || 1, sq = 0;   // (v602 sq: the squash this frame, for a worn wrap's sides)
  // stepping squashes it a little with each footfall; standing, it breathes
  if (o.breathe !== false && !(o.pose && o.pose.hang > 0.01) /* v492 PH: (hanging from a grip: held still, so the paws stay on it) */) { if (moving) { const s2 = Math.sin(walk * 2) * 0.06; sx *= 1 + s2; sy *= 1 - s2; sq = -s2; } else { const br = Math.sin(t * 2.4) * 0.025; sx *= 1 + br; sy *= 1 - br; sq = -br; } }
  // a six-star's lights circle it: drawn behind the pet on the far side of their rings, after it on the near side (one
  // small picture for each, laid down unturned)
  const NLt = o.lights !== false && PF.x && PF.x.gold && PF.x.leg && PF.x.lights ? (PF.x.lights >= 4 ? 4 : 2) : 0, LGeo = NLt ? legLightGeo(PF) : null, kU = NLt ? h / ((PF.legs.len || 0) + 9 + PF.body.h) : 0;
  // (when the pet is drawn on the GPU its lights are drawn there, soft and trailing, between its wings and its body)
  const glL = !!(NLt && o.rig !== false && !o.snap && S && S.form && S.rig && S.rig.front && S.rig.front.normal && typeof PetGL !== 'undefined' && PetGL.will(S.form, true));
  const lights = fr => { if (!NLt || glL) return; const m1 = c.getTransform(), sc1 = Math.hypot(m1.a, m1.b);
    for (let i = 0; i < NLt; i++) { const ring = i >= 2 ? 1 : 0, [lx, ly, , front] = legLightAt(legLightPhase(i, t), LGeo.cy, LGeo.Rr, ring); if (front !== fr) continue;
      const rr = 15 * kU * (ring ? 0.78 : 1), im = legLightCanvas(PF.x.leg.c, rr * 2 * sc1); if (im) c.drawImage(im, X + (o.flip ? -lx : lx) * kU - rr, Y + ly * kU - rr, rr * 2, rr * 2); } };
  lights(false);
  const pose = o.pose || { walk, moving, t, cast: o.cast || 0, ult: !!o.ult, wingPh: o.wingPh || 0, wingAmp: o.wingAmp != null ? o.wingAmp : moving ? 14 : fl ? 11 : 8, wingSmooth: !!o.wingSmooth };
  if (pose.hang > 0.001) { pose.hangSy = Math.abs(sy) || 1; pose.hangSx = Math.abs(sx) || 1; }   // v492 PH (PET_HANG: the grip in the pet's own units)
  drawPetSprite(c, X, Y, h, { sprites: S, flip: !!o.flip, face: o.face || 'normal', sx, sy, rot: o.rot || 0, rig: o.rig !== false, pose, snap: o.snap, stone: o.snap ? o.stone : null /* v627 CP */, alpha: o.alpha, glLights: glL, bare: !!o.bare, aurora: o.aurora || 0, arm: o.arm /* v591 AR */, hg: o.hg /* v593 HG */, air: z /* v602 (a jump's height, px) */, lift: z + fl, sq });
  lights(true);
}

function arcLayout() {
  const r = arcEl.getBoundingClientRect();
  const top = arcHud.offsetHeight;
  const W = Math.max(200, Math.round(r.width)), H = Math.max(200, Math.round(r.height - top));
  const resized = W !== arc.W || H !== arc.H;
  arc.W = W; arc.H = H;
  arcCanvas.style.top = top + 'px';
  arcCanvas.style.width = W + 'px'; arcCanvas.style.height = H + 'px';
  arc.dpr = Math.min(typeof GQ !== 'undefined' && window.__SP_OFF !== 1 ? GQ.cap() : arc.dunCap, window.devicePixelRatio || 1);   /* (v439 SP: the visual quality's cap, Settings > Visual quality; Auto steps it) */
  // (a pixel budget: a big screen, a 5K iMac's window say, would otherwise get a canvas of fifteen million pixels, more
  // than ten times a phone's; with the old-film look on, the budget is tighter, as its passes go over every pixel, and
  // the softness of the enlarged canvas is part of that look)
  { const budget = typeof st !== 'undefined' && st && st.retro !== false ? 4.2e6 : 8.3e6; if (W * H * arc.dpr * arc.dpr > budget) arc.dpr = Math.max(1, Math.sqrt(budget / (W * H))); }
  arcCanvas.width = Math.round(W * arc.dpr); arcCanvas.height = Math.round(H * arc.dpr);
  arcCtx.setTransform(arc.dpr, 0, 0, arc.dpr, 0, 0);
  if (resized && arc.game && arc.game.resize) arc.game.resize(W, H);
}
function keyDown(k) { if (!arc.keys[k]) { arc.keys[k] = true; if (arc.state === 'play' && !arc.paused && arc.game && arc.game.key) arc.game.key(k, true); } }
function keyUp(k) { if (arc.keys[k]) { arc.keys[k] = false; if (arc.game && arc.game.key) arc.game.key(k, false); } }
/* (R13 TV) a game controller through the same Jump binding: its A button (the standard mapping's button 0) is Space (keyDown/keyUp
   'jump': one press per push, a held button never repeats; on the Start panel it begins). Polled once an arcade frame, only after a
   controller has been seen (navigator.getGamepads) */
let arcPadOn = false, arcPadA = false;
try { window.addEventListener('gamepadconnected', () => { arcPadOn = true; }); } catch (e) {}
function arcPad() { if (!arcPadOn || !arc.open || typeof navigator === 'undefined' || !navigator.getGamepads) return; let a = false;
  try { for (const p of navigator.getGamepads()) if (p && p.connected !== false && p.buttons && p.buttons[0] && p.buttons[0].pressed) { a = true; break; } } catch (e) { return; }
  if (arc.api && arc.api.def && arc.api.def.forest && arc.game) arcPadForest();   /* v630 AF-stage (below) */
  if (a === arcPadA) return; arcPadA = a; if (a) { if (arc.state === 'ready') { beginPlay(); return; } keyDown('jump'); } else keyUp('jump'); }
/* v630 AF-stage: in the Ancient Forest a controller also dodges (B), uses the interact action (X), opens the map (Y), pauses
   (Start) and moves the pet with the left stick or the D-pad: the same key bindings Shift, G, M, Esc and the arrows have, one
   press per push. Every other stage keeps the one button above. A pad releases only what it pressed */
const ARC_PAD_KEYS = [[1, 'dodge'], [2, 'act'], [3, 'map']], arcPadHeld = {};
function arcPadForest() { let p = null;
  try { for (const q of navigator.getGamepads()) if (q && q.connected !== false && q.buttons) { p = q; break; } } catch (e) { return; }
  const on = !!p && arc.state === 'play' && !arc.paused, B = i => on && !!(p.buttons[i] && p.buttons[i].pressed);
  const press = (k, v) => { if (!!arcPadHeld[k] === v) return; arcPadHeld[k] = v; if (v) keyDown(k); else keyUp(k); };
  for (const [i, k] of ARC_PAD_KEYS) press(k, B(i));
  const ax = on && p.axes ? +p.axes[0] || 0 : 0, ay = on && p.axes ? +p.axes[1] || 0 : 0, lim = k => (arcPadHeld[k] ? 0.3 : 0.45);   /* (a little hysteresis: a stick at rest never chatters) */
  press('left', ax < -lim('left') || B(14)); press('right', ax > lim('right') || B(15)); press('up', ay < -lim('up') || B(12)); press('down', ay > lim('down') || B(13));
  const start = !!p && !!(p.buttons[9] && p.buttons[9].pressed); if (start !== !!arcPadHeld.start) { arcPadHeld.start = start; if (start && arc.state === 'play') togglePause(); } }
/* the Tower and the rifts on a keyboard: the arrows move, and the letters under the left hand fire: D strong, S the
   second strong, A ult, F normal attack (hold to keep attacking), W switch pet, E summon the anima; Shift dodges,
   Space jumps (v490 JB: the Jump button; a traversal device's action when one is offered, the car's Jump while driving); J jumps
   Light's Sports Car (nothing on foot) */
const DUN_KEYMAP = { q: 'encore' /* v697 */, d: 'ab1', s: 'ab3', a: 'ab2', f: 'tap', w: 'swap', r: 'job' /* v723: the next job */, e: 'ab5', ' ': 'jump', Shift: 'dodge', j: 'carjump' /* (the Sports Car's Jump; nothing on foot) */, g: 'act', m: 'map' /* v630 AF-stage: the Ancient Forest's interact action and its map (30j; nothing anywhere else: the engine ignores a key it has no use for) */, ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', Tab: 'swap', Enter: 'space' };
const arcKey = e => DUN_KEYMAP[e.key.length === 1 ? e.key.toLowerCase() : e.key];
document.addEventListener('keydown', e => {
  if (!arc.open) return;
  if (e.key === 'Escape') { if (arc.state === 'play') togglePause(); else closeArcade(); e.stopImmediatePropagation(); return; }
  const k = arcKey(e);
  if (!k) return;
  e.preventDefault();
  if (arc.state === 'ready' && (k === 'space' || k === 'up' || k === 'tap' || k === 'jump' /* v490 JB */)) { beginPlay(); return; }
  keyDown(k === 'space' ? 'tap' : k);
}, true);
document.addEventListener('keyup', e => {
  if (!arc.open) return;
  const k = arcKey(e);
  if (!k) return;
  keyUp(k === 'space' ? 'tap' : k);
});
/* touches on the play area go to the game */
const arcPt = e => { const r = arcCanvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
arcCanvas.addEventListener('pointerdown', e => {
  sfx.unlock();
  e.preventDefault();
  if (arc.state === 'ready') { beginPlay(); return; }
  if (arc.state !== 'play') return;
  try { arcCanvas.setPointerCapture(e.pointerId); } catch (_) {}
  const [x, y] = arcPt(e);
  arc.ptr.set(e.pointerId, [x, y]);   // (tracked even while paused, so a thumb already down when play resumes can still steer)
  if (!arc.paused && arc.game.down) arc.game.down(x, y, e.pointerId);
});
arcCanvas.addEventListener('pointermove', e => {
  if (!arc.ptr.has(e.pointerId)) return;
  // a mouse button let go outside the window never sends its up: a move with no button down releases it
  if (e.pointerType === 'mouse' && e.buttons === 0) { arcUp(e); return; }
  if (arc.state !== 'play' || arc.paused) return;
  const [x, y] = arcPt(e); arc.ptr.set(e.pointerId, [x, y]);
  if (arc.game.move) arc.game.move(x, y, e.pointerId);
});
const arcUp = e => {
  if (!arc.ptr.has(e.pointerId)) return;
  arc.ptr.delete(e.pointerId);
  const [x, y] = arcPt(e);
  if (arc.game && arc.game.up) arc.game.up(x, y, e.pointerId);
};
arcCanvas.addEventListener('pointerup', arcUp);
arcCanvas.addEventListener('pointercancel', arcUp);
arcCanvas.addEventListener('lostpointercapture', arcUp);
/* the safety net: a pointer whose up or cancel never reached the canvas (the system took the touch: an app switch,
   a notification, a control-centre pull, a multi-finger gesture) would leave the move stick held for good. So: any up
   or cancel anywhere on the page releases that pointer; no fingers left on the screen releases every pointer; and the
   page going hidden, losing focus or ending releases everything (pointers and keys) */
function arcReleaseAll() {
  for (const [id, at] of [...arc.ptr.entries()]) { arc.ptr.delete(id); if (arc.game && arc.game.up) arc.game.up(at ? at[0] : -1, at ? at[1] : -1, id); }
  Object.keys(arc.keys).forEach(k => keyUp(k));
}
['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, e => { if (arc.ptr.has(e.pointerId)) arcUp(e); }, true));
['touchend', 'touchcancel'].forEach(ev => document.addEventListener(ev, e => { if (arc.ptr.size && e.touches && e.touches.length === 0) arcReleaseAll(); }, { capture: true, passive: true }));
window.addEventListener('blur', arcReleaseAll);
window.addEventListener('pagehide', arcReleaseAll);
arcCanvas.addEventListener('contextmenu', e => e.preventDefault());
arcReady.addEventListener('click', () => { if (arc.state === 'ready') beginPlay(); });

/* HUD */
/* v710 (the user: "This icon here on the upper right of screen should be total crystals player currently has"): the number by the pause bar is what is in the purse; the run's score is kept (arc.score) and shown at the end */
let arcCr = null;
function arcCrystals() { const n = (st && st.crystals) || 0; if (n === arcCr) return; const el = $('#arcScore'), up = arcCr != null && n > arcCr; arcCr = n; if (!el.firstElementChild) el.innerHTML = `${ICON.crystal}<b></b>`; el.lastElementChild.textContent = n.toLocaleString('en-US'); el.setAttribute('aria-label', `${n} crystals`); if (up) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }
function arcHudSet(o) { arcCrystals();
  if (o.score != null && o.score !== arc.score) {
    arc.score = o.score;
  }
  if (o.hearts != null && (o.hearts !== arc.hearts || o.max != null)) {
    arc.hearts = o.hearts; if (o.max != null) arc.maxHearts = o.max;
    $('#arcHearts').innerHTML = arc.maxHearts ? Array.from({ length: arc.maxHearts }, (_, i) => `<i class="${i < arc.hearts ? 'on' : ''}">${ICON.heart}</i>`).join('') : '';
  }
  if (o.goal != null) $('#arcGoal').textContent = o.goal;
  if (o.prog != null) { $('#arcProg').style.width = (clamp(o.prog, 0, 1) * 100).toFixed(1) + '%'; $('#arcProg').parentNode.hidden = false; }
}
function makeApi(S) {
  return {
    get W() { return arc.W; }, get H() { return arc.H; }, get t() { return arc.t; },
    def: S, stageNo: arc.s, keys: arc.keys, ptrLive: id => arc.ptr.has(id) /* is this finger still on the screen? */, form: curForm(), stage: st.stage, sfx,
    hud: arcHudSet,
    finish: (win, data) => arcFinish(win, (data && data.stars) || 1, data && data.score, data && data.msg, data),
    pet: (c, x, y, h, o) => drawPetSprite(c, x, y, h, o),
    petSnap: (c, h, o) => { const m = c.getTransform(); return petSnap(h, o, Math.max(0.5, Math.hypot(m.a, m.b))); },
  };
}
function drawFx(c, dt) {
  arc.fx = arc.fx.filter(p => (p.life -= dt) > 0);
  for (const p of arc.fx) {
    const a = clamp(p.life / p.max, 0, 1);
    if (p.kind === 'text') {
      p.y += p.vy * dt;
      const sz = p.pulse ? p.size * (1 + 0.25 * Math.max(0, (p.life / p.max - 0.7) / 0.3)) : p.size;
      c.globalAlpha = a; c.font = `800 ${sz.toFixed(1)}px ${arcFont}`;
      c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#2B2433'; c.strokeText(p.text, p.x, p.y); c.fillStyle = p.color; c.fillText(p.text, p.x, p.y);
    } else {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.star ? 40 : 260) * dt; p.vx *= 0.98;
      c.globalAlpha = a; c.fillStyle = p.color; c.beginPath();
      if (p.star) { const r = p.r * 1.6, t = p.life * 6; for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, an = t + i * Math.PI / 5; c.lineTo(p.x + Math.cos(an) * rr, p.y + Math.sin(an) * rr); } c.closePath(); }
      else c.arc(p.x, p.y, p.r, 0, 6.283);
      c.fill();
    }
  }
  c.globalAlpha = 1;
}

/* ---------- starting, pausing and finishing a stage ---------- */
let arcFont = 'sans-serif';
function tiredToast() {
  const d = Object.keys(DRINKS).find(k => st.pantry[k]);
  toast(d ? `${st.name} is too tired. Drink a ${DRINKS[d].name.toLowerCase()} (the Tower's page, Rest), or let them nap at the cottage.` : `${st.name} is too tired for an adventure. Let them nap at the cottage.`, 4200);
}
async function launchArc(W, S, w, s, mode, title, sub) {
  try { if (typeof AF !== 'undefined' && AF.game && AF.game.live && AF.game.live()) AF.game.close(); } catch (e) {}   /* (AF-int) a stage opened over a forest that was not left first: it is left now, with what the party holds */
  if (st.asleep) { st.asleep = false; st.lightsOff = false; }
  mapCard.hidden = true;
  if (typeof giftAside === 'function') giftAside(); /* v723: no gift card over a stage (22-gift) */ arc.mode = mode; arc.s = s; arc.open = true; arc.state = 'loading'; arc.paused = false; arc.fx = []; arc.t = 0; arc.score = -1; arc.hearts = -1; arc.maxHearts = 0;
  Object.keys(arc.keys).forEach(k => { arc.keys[k] = false; });
  arcEl.hidden = false; arcEl.dataset.world = W.key; document.body.classList.add('in-arcade');
  arcPanel.hidden = true; arcReady.hidden = true; $$('.rift-match', arcEl).forEach(e => e.remove());
  try { if (mode === 'dungeon' && typeof MEM !== 'undefined') MEM.letGo(); } catch (e) {}   /* v656: the town and the chart (up to 126 MB) go before the team's pictures are made, not after: an iPhone that came from the lobby closed the page here */
  $('#arcName').textContent = title;
  $('#arcGoal').textContent = sub;
  $('#arcProg').parentNode.hidden = true;
  arcHudSet({ score: 0, hearts: 0, max: 0 });
  arcLayout();
  arcFont = (getComputedStyle(document.body).getPropertyValue('--f-display') || 'sans-serif').trim();
  const ldPic = StageLoad.show(mode, S, w, s, title, sub);   /* (v372: the loading screen, until the stage is ready to play) */
  arc.sprites = await loadSprites(); StageLoad.set(0.25, 'Loading your pets');
  if (mode === 'dungeon') { try { arc.sprites.rig = await loadRig(); } catch (e) { arc.sprites.rig = null; } } StageLoad.set(0.38, 'Loading your team');
  arc.partySprites = null;
  if (mode === 'dungeon' && S.party && S.party.length > 1) { const L = []; for (const m of S.party) { if (m.p === st && arc.sprites) { L.push(arc.sprites); continue; } const sp = await loadSprites(formOf(m.p)); try { sp.rig = await loadRig(formOf(m.p)); } catch (e) { sp.rig = null; } L.push(sp); } arc.partySprites = L; } /* v656: one after another (all three at once: 62 MB of working pictures) */   /* (v374: every member's rig made behind the loading screen, not after the floor starts) */   // (the others' parts are made while the floor is played: until then a switched-in pet is drawn whole)
  if (!arc.open) { StageLoad.hide(true); return; }
  StageLoad.set(0.48, 'Building the stage'); await new Promise(r => requestAnimationFrame(() => r()));
  arc.api = makeApi(S);
  try { arc.game = GAMES[W.key].create(arc.api);
    if (S.forest && !(typeof AF !== 'undefined' && AF.game && AF.game.attach(arc.game))) throw new Error('Ancient Forest: the engine did not take the stage');   /* v630 AF-stage: the forest plays only as its own stage (30k), never as a Tower floor */ }
  catch (err) { console.error(err); StageLoad.hide(true); closeArcade(); toast('That stage failed to load'); return; }
  StageLoad.set(0.58); await StageLoad.warm(S, arc.game, arcCtx); await ldPic;
  if (!arc.open) { StageLoad.hide(true); return; }
  StageLoad.hide();
  arc.state = 'ready';
  arcReady.innerHTML = S.forest && typeof AF !== 'undefined' ? AF.game.readyHTML(S) /* v630 AF-stage */ : S.rift ? (S.rift.gate ? gateReadyHTML(S) : riftReadyHTML(S)) : dunReadyHTML(S);
  arcReady.hidden = false;
  arc.last = performance.now();
  cancelAnimationFrame(arc.raf);
  arc.raf = requestAnimationFrame(arcFrame);
  saveSoon();
  if (S.autoGo) beginPlay();   // (R13 RM: a rift's own transfer: straight into play once the stage is built)
}
function beginPlay() {
  if (arc.state !== 'ready') return;
  const forest = !!(arc.api && arc.api.def && arc.api.def.forest);   /* v630 AF-stage: the Ancient Forest is free to enter: no energy is spent */
  if (!st.unlockAll && !devRun /* v489 DV: (the Level chooser's runs are free, 09b) */ && !(arc.api && arc.api.def && arc.api.def.autoGo) && !forest) { st.energy = Math.max(0, st.energy - 3); updateHud(); }
  arcReady.hidden = true;
  arc.state = 'play'; arc.last = performance.now();
  if (arc.game.start) arc.game.start();
  if (forest && typeof AF !== 'undefined') AF.game.begin();
  sfx.chirp();
}
function arcFrame(ms) {
  if (!arc.open) return;
  arc.raf = requestAnimationFrame(arcFrame); arcCrystals();   /* v710 */
  arcPad();   /* (R13 TV) a controller's A: the Jump binding */
  const SPq = typeof GQ !== 'undefined' && window.__SP_OFF !== 1;   /* (v439 SP) the visual quality, the readout, the benchmark */
  if (SPq && arc.state === 'play' && !arc.paused && GQ.pace(ms, arc.last)) return;   /* (paced 30: this display frame skipped) */
  const SPt0 = performance.now(); let SPt1 = SPt0, SPt2 = SPt0;
  let dt = (ms - arc.last) / 1000;
  arc.last = ms;
  if (!(dt > 0)) return;
  if (dt > 0.05) dt = 0.05;
  if (!arc.game) return;
  const live = arc.state === 'play' && !arc.paused;
  if (SPq && live && PERF.on) PERF.benchTick(dt);   /* (v439 SP: the benchmark's actions) */
  if (live) { arc.t += dt; arc.game.update(dt); }
  SPt1 = performance.now();
  // the Tower draws a lot: if this device is struggling, drop to a slightly lower resolution for the rest of the session;
  // if it still runs at half speed or worse there, once a Super Fiend has given up all its light passes, a little lower again
  if (!SPq && live && arc.mode === 'dungeon' && arc.dpr > 1.25) {   /* (v439 SP: replaced by GQ's Auto unless __SP_OFF) */
    arc.frames.push(dt);
    if (arc.frames.length >= 120) { const f = arc.frames.slice().sort((a, b) => a - b), med = f[f.length >> 1], first = arc.dpr > 1.5; arc.frames.length = 0;
      const lit = typeof DunFiend !== 'undefined' && DunFiend.KIT && DunFiend.KIT.qq() > 0;
      if (first ? med > 0.021 : med > 0.026 && !lit) { arc.dunCap = first ? 1.5 : 1.25; arcLayout(); } }
  } else if (!live) arc.frames.length = 0;
  else if (arc.state === 'end' && arc.game.idle) arc.game.idle(dt);
  if (arc.relay) { arc.relay = false; try { arcLayout(); } catch (e) {} }   /* (v633: the visual quality's new canvas size: here, so that it is never shown empty) */
  const c = arcCtx;
  c.save();
  /* v639 HD: a browser short of graphics memory may give the canvas back with its state forgotten: everything was then drawn at 1 x into its top left corner, over the frames before, until the next resize */
  if (c.getTransform) { const m = c.getTransform(); if (Math.abs(m.a - arc.dpr) > 1e-6 || m.b || m.c || Math.abs(m.d - arc.dpr) > 1e-6 || m.e || m.f) { arc.refit = (arc.refit || 0) + 1; c.setTransform(arc.dpr, 0, 0, arc.dpr, 0, 0); } }
  arc.game.draw(c);
  drawFx(c, live || arc.state === 'end' ? dt : 0);
  c.restore(); if (SPq) { try { const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; if (F && F.frameEnd) F.frameEnd(); else if (F && F.settle) F.settle(); } catch (e) {} }   /* (v439 SP: a wind pass still kept open is laid before the frame ends) (v440 SQ: and the run of merged passes: frameEnd) */
  SPt2 = performance.now();
  if (typeof retro !== 'undefined') retro.post(arcCanvas, c);   /* the old-film lens: a touch of chromatic aberration */
  if (SPq) { const t3 = performance.now(); const iv = PERF.frame(ms, SPt1 - SPt0, SPt2 - SPt1, t3 - SPt2); if (arc.mode === 'dungeon') { GQ.tick(iv, t3 - SPt0, live); if (live) SURGE.tick(iv, FXB.ess, GQ.level() === 3); /* v643 */ } if (typeof FPSM !== 'undefined') FPSM.tick(ms, 1); }   /* (v439 SP: the drawn arcade frame: its interval and JS time for the readout and Auto; the frame counter counts drawn frames) */
}
function togglePause(force) {
  if (arc.state !== 'play') return;
  arc.paused = force != null ? force : !arc.paused;
  if (arc.paused) {
    Object.keys(arc.keys).forEach(k => keyUp(k));
    const feed = arc.mode === 'dungeon' ? feedMenuHTML() : '';
    /* v630 AF-stage: the Ancient Forest's own panel: Resume / Travel / Leave for Gaia, no Restart (30k) */
    if (arc.api && arc.api.def && arc.api.def.forest && typeof AF !== 'undefined') arcPanel.innerHTML = AF.game.pauseHTML(feed);
    else arcPanel.innerHTML = `<div class="ar-card"><h2>Paused</h2>${feed}<div class="ar-row"><button class="btn primary" type="button" data-arc="resume">${ICON.play}Resume</button><button class="btn" type="button" data-arc="retry">Restart</button><button class="btn" type="button" data-arc="quit">Quit</button></div></div>`;
    arcPanel.hidden = false;
  } else { arcPanel.hidden = true; arc.last = performance.now(); }
}
$('#arcPauseBtn').addEventListener('click', () => { sfx.unlock(); if (arc.state === 'play') togglePause(); else if (arc.state === 'ready' || arc.state === 'loading') closeArcade(); });
arcPanel.addEventListener('click', e => {
  const b = e.target.closest('[data-arc]');
  if (!b) return;
  const k = b.dataset.arc;
  if (k === 'resume') togglePause(false);
  else if (k === 'feed') { if (arc.game && arc.game.feed && arc.game.feed(b.dataset.k)) { sfx.yum(); const m = document.querySelector('#arcPanel .ar-feed'); if (m) m.outerHTML = feedMenuHTML(); } }
  else if ((k === 'retry' || k === 'next') && arc.mode === 'dungeon' && arc.api && arc.api.def && arc.api.def.rift) { const R = arc.api.def.rift, Rf = RIFT_BY_ID[R.id]; closeArcade(true); if (R.gate) startGate(R.id); else startRift(R.id, k === 'next' ? (Rf && Rf.nextAfter ? Rf.nextAfter(R.stage) : R.stage + 1) : R.stage, k === 'next' && !!(Rf && Rf.flow && Rf.flow(R.stage) === 'return')); }   /* (v571 R13: a hub's order) (R13 RM: a guardian's room's way home: no Start panel) */
  else if (k === 'retry' && arc.mode === 'dungeon') { const n = arc.s; closeArcade(true); startDungeon(n); }
  else if (k === 'next' && arc.mode === 'dungeon') { const n = arc.s + 1; closeArcade(true); if (dunFloorOpen(n) || (devPass('tower') && n <= TOWER_TOP) /* v489 DV */) { dunSel = n; startDungeon(n); } else renderDungeon(); }
  else if (k === 'quit' || k === 'map') closeArcade();
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { arcReleaseAll(); if (arc.open && arc.state === 'play' && !arc.paused) togglePause(true); } });
window.addEventListener('resize', () => { if (arc.open) requestAnimationFrame(arcLayout); });
/* a stage's end: the Tower's, a rift's or a gate's results (20b calls it through api.finish; stars and score are no longer
   used, the arguments are kept for the callers and the tests) */
function arcFinish(win, stars, score, msg, data) {
  if (arc.state !== 'play') return;
  arc.state = 'end';
  Object.keys(arc.keys).forEach(k => keyUp(k));
  dunFinish(win, msg, data || {});
}
/* confetti from the top of the play area, for stage clears and new bests */
function confetti(n) {
  for (let i = 0; i < n; i++) arc.fx.push({ kind: 'dot', x: Math.random() * arc.W, y: -10 - Math.random() * 80, vx: rand(-40, 40), vy: 90 + Math.random() * 120, life: 1.6 + Math.random() * 0.8, max: 2.4, color: ARC_GEMS[i % ARC_GEMS.length], r: 2.5 + Math.random() * 3, star: i % 3 === 0 ? 1 : 0 });
}
function closeArcade(quiet) {
  if (typeof StageLoad !== 'undefined') StageLoad.hide(true);
  $$('.rift-match', arcEl).forEach(e => e.remove());
  arc.open = false; arc.state = 'off'; arc.paused = false;
  cancelAnimationFrame(arc.raf);
  try { if (typeof AF !== 'undefined' && AF.game && arc.api && arc.api.def && arc.api.def.forest) AF.game.close(); } catch (e) {}   /* v630 AF-stage: leaving the Ancient Forest: what the run holds is banked and the forest's modules let go, before the engine's own destroy */
  try { if (arc.game && arc.game.destroy) arc.game.destroy(); } catch (e) {}
  arc.game = null; arc.ptr.clear(); if (typeof HERO !== 'undefined' && HERO && HERO.letGo) setTimeout(() => { if (!arc.open) HERO.letGo(); }, 1500);   /* v723: the other jobs' bodies go with the stage (not between one stage and the next) */
  arcEl.hidden = true; arcPanel.hidden = true; arcReady.hidden = true; document.body.classList.remove('in-arcade');
  arcCtx.setTransform(1, 0, 0, 1, 0, 0); arcCtx.clearRect(0, 0, arcCanvas.width, arcCanvas.height);
  lastStatAt = Date.now();
  if (!quiet) devRun = null;   // v489 DV: a real leave ends the Level chooser's pass (09b); a Retry or Next (quiet) keeps it
  if (!quiet && mapOpen) renderMapTab();
  else if (mapOpen) setTimeout(() => { try { if (mapOpen && !arc.open && mapTab === 'world' && !GAIA.live) renderMapTab(); } catch (e) {} }, 0);   /* v641: (31z let the chart's picture go while the stage ran) */
  if (arc.mode === 'dungeon') saveSoon();
  arc.mode = null;
}

/* ---------- shared drawing helpers for games ---------- */
/* lighten (k > 0) or darken (k < 0) a #rrggbb colour; cached because games call it every frame */
const shadeCache = new Map();
function shadeC(hex, k) {
  const key = hex + '|' + k;
  let v = shadeCache.get(key);
  if (v) return v;
  const n = parseInt(String(hex).slice(1, 7), 16) || 0, to = k < 0 ? 0 : 255, a = Math.min(1, Math.abs(k));
  v = '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(ch => Math.round(ch + (to - ch) * a).toString(16).padStart(2, '0')).join('');
  if (shadeCache.size > 600) shadeCache.clear();
  shadeCache.set(key, v);
  return v;
}
/* a gloomy's spikes: [angle, length (× r), half width], in drawing order; the first three are the mohawk */
const GLOOMY_SPIKES = [[-1.9, 1.2, 0.14], [-1.57, 1.4, 0.16], [-1.24, 1.2, 0.14], [-0.72, 1.14, 0.17], [-0.2, 1.16, 0.18], [0.3, 1.08, 0.17], [0.8, 1.06, 0.17], [1.3, 0.94, 0.16], [1.84, 0.94, 0.16], [2.34, 1.06, 0.17], [2.84, 1.08, 0.17], [3.34, 1.16, 0.18], [3.86, 1.14, 0.17]];
const TEXT_PICS = new Map(), FONTS_IN = new Set(), TEXT_FREE = [];   /* (v439 SP: TEXT_FREE canvases of let-go label pictures, reused) */
const GFX = {
  line: '#2B2433',
  rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); },
  /* a round shaded thing with a glint: lit from the top left like everything else in the game */
  blob(c, x, y, r, fill, lw) {
    if (!isFinite(x) || !isFinite(y) || !(r >= 0)) return;   /* (a non-finite position throws inside createRadialGradient and stops the frame: skip it) */
    c.beginPath(); c.arc(x, y, r, 0, 6.283);
    if (r > 6 && typeof fill === 'string' && fill.charAt(0) === '#') { const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.15); g.addColorStop(0, shadeC(fill, 0.34)); g.addColorStop(0.55, fill); g.addColorStop(1, shadeC(fill, -0.3)); c.fillStyle = g; }
    else c.fillStyle = fill;
    c.fill(); c.lineWidth = lw || 2.5; c.strokeStyle = GFX.line; c.stroke();
    if (r > 6) { c.globalAlpha = 0.45; c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(x - r * 0.36, y - r * 0.42, r * 0.22, r * 0.13, -0.6, 0, 6.283); c.fill(); c.globalAlpha = 1; }
  },
  star(c, x, y, r, fill, lw) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; i ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath(); c.fillStyle = fill; c.fill(); if (lw !== 0) { c.lineWidth = lw || 2; c.strokeStyle = GFX.line; c.stroke(); }
  },
  gem(c, x, y, r, color) {
    c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.85, y - r * 0.15); c.lineTo(x, y + r); c.lineTo(x - r * 0.85, y - r * 0.15); c.closePath();
    if (r > 5 && typeof color === 'string' && color.charAt(0) === '#') { const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, shadeC(color, 0.3)); g.addColorStop(0.5, color); g.addColorStop(1, shadeC(color, -0.3)); c.fillStyle = g; } else c.fillStyle = color;
    c.fill(); c.lineWidth = 2; c.strokeStyle = GFX.line; c.stroke();
    if (r > 5) { c.beginPath(); c.moveTo(x - r * 0.85, y - r * 0.15); c.lineTo(x, y - r * 0.05); c.lineTo(x + r * 0.85, y - r * 0.15); c.lineTo(x, y + r); c.closePath(); c.fillStyle = 'rgba(43,36,51,.14)'; c.fill(); }
    c.beginPath(); c.moveTo(x - r * 0.35, y - r * 0.3); c.lineTo(x, y - r * 0.65); c.lineTo(x + r * 0.3, y - r * 0.3); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.6; c.stroke();
  },
  /* a gloomy: the spiky little troublemaker in every world. Horns, a mohawk of spikes, a scheming squint
     and a fanged grin. o: color, scared, crown, lookX, lookY, rot, t (time, for the wiggle), seed */
  gloomy(c, x, y, r, o) {
    o = o || {};
    if (!(r > 0.6)) return;
    const sc = !!o.scared, base = sc ? '#B8C4FF' : (o.color || '#6E5A9E');
    const t = o.t != null ? o.t : (reduceMotion ? 0 : performance.now() / 1000), ph = o.seed || 0;
    const tiny = r < 9, lw = clamp(r * 0.11, 1.3, 2.8), ln = GFX.line;
    c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot);
    c.lineJoin = 'round'; c.lineCap = 'round';
    // a devil tail flicking behind
    if (!tiny) {
      const wag = Math.sin(t * 5.5 + ph) * 0.3, tx = r * (1.08 + wag * 0.25), ty = r * (0.2 - wag * 0.5);
      c.beginPath(); c.moveTo(r * 0.45, r * 0.55); c.quadraticCurveTo(r * 1.05, r * 0.85, tx, ty);
      c.lineWidth = Math.max(2, r * 0.13) + lw * 2; c.strokeStyle = ln; c.stroke();
      c.lineWidth = Math.max(2, r * 0.13); c.strokeStyle = shadeC(base, -0.2); c.stroke();
      c.save(); c.translate(tx, ty); c.rotate(-0.9 + wag);
      c.beginPath(); c.moveTo(0, -r * 0.2); c.lineTo(r * 0.16, r * 0.06); c.lineTo(0, r * 0.01); c.lineTo(-r * 0.16, r * 0.06); c.closePath();
      c.fillStyle = shadeC(base, -0.2); c.fill(); c.lineWidth = lw * 0.8; c.strokeStyle = ln; c.stroke();
      c.restore();
    }
    // the spiky body: curved spikes around a round core, a mohawk on top
    const rb = r * 0.76, wig = tiny ? 0 : 0.035, droop = sc ? 0.84 : 1, mohawk = o.crown ? 0.8 : 1;
    const SP = GLOOMY_SPIKES;
    c.beginPath();
    for (let i = 0; i < SP.length; i++) {
      const [a, len, w] = SP[i], L = r * len * droop * (i < 3 ? mohawk : 1) * (1 + Math.sin(t * 7 + i * 1.9 + ph) * wig), bend = sc ? -0.16 : 0.14;
      const a0 = a - w, a1 = a + w;
      if (i === 0) c.moveTo(Math.cos(a0) * rb, Math.sin(a0) * rb);
      else c.arc(0, 0, rb, SP[i - 1][0] + SP[i - 1][2], a0);
      const ma = a - w * 0.1, mr = rb + (L - rb) * 0.42, mb = a + w * 0.45, mr2 = rb + (L - rb) * 0.36;
      c.quadraticCurveTo(Math.cos(ma) * mr, Math.sin(ma) * mr, Math.cos(a + bend) * L, Math.sin(a + bend) * L);
      c.quadraticCurveTo(Math.cos(mb) * mr2, Math.sin(mb) * mr2, Math.cos(a1) * rb, Math.sin(a1) * rb);
    }
    c.arc(0, 0, rb, SP[SP.length - 1][0] + SP[SP.length - 1][2], SP[0][0] - SP[0][2] + 6.2832);
    c.closePath();
    if (tiny) c.fillStyle = base;
    else { const gr = c.createRadialGradient(-r * 0.32, -r * 0.42, r * 0.08, 0, 0, r * 1.2); gr.addColorStop(0, shadeC(base, 0.38)); gr.addColorStop(0.5, base); gr.addColorStop(1, shadeC(base, -0.38)); c.fillStyle = gr; }
    c.fill(); c.lineWidth = lw; c.strokeStyle = ln; c.stroke();
    // little horns (a crown replaces them)
    if (!o.crown && !tiny) {
      [-1, 1].forEach(s => {
        c.beginPath(); c.moveTo(s * r * 0.28, -r * 0.7); c.quadraticCurveTo(s * r * 0.4, -r * 1.0, s * r * 0.72, -r * 1.1);
        c.quadraticCurveTo(s * r * 0.56, -r * 0.86, s * r * 0.54, -r * 0.6); c.closePath();
        c.fillStyle = '#F4E9FF'; c.fill(); c.lineWidth = lw * 0.85; c.strokeStyle = ln; c.stroke();
      });
    }
    if (!tiny) { c.globalAlpha = 0.4; c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(-r * 0.38, -r * 0.42, r * 0.15, r * 0.09, -0.6, 0, 6.283); c.fill(); c.globalAlpha = 1; }
    // the face
    const lx = clamp(o.lookX || 0, -1, 1) * r * 0.07, ly = clamp(o.lookY || 0, -1, 1) * r * 0.06;
    const eyes = [[-r * 0.3, -r * 0.06, r * 0.21], [r * 0.3, -r * 0.08, r * 0.185]];
    eyes.forEach(([ex, ey, er], k) => {
      c.beginPath(); c.ellipse(ex, ey, er, er * (sc ? 1.15 : 1), 0, 0, 6.283); c.fillStyle = sc ? '#FFFFFF' : '#FFF4C2'; c.fill();
      if (!tiny) { c.lineWidth = lw * 0.6; c.strokeStyle = ln; c.stroke(); }
      c.fillStyle = ln; c.beginPath(); c.arc(ex + lx, ey + ly + er * 0.12, er * (sc ? 0.32 : 0.5), 0, 6.283); c.fill();
      if (!tiny) { c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(ex + lx - er * 0.18, ey + ly - er * 0.08, er * 0.16, 0, 6.283); c.fill(); }
      if (!sc) {
        // a scheming squint: the lid slants down toward the middle, and one brow is cocked higher
        const inX = ex + (k ? -1 : 1) * er * 1.3, outX = ex - (k ? -1 : 1) * er * 1.3, hi = k ? r * 0.07 : 0;
        c.save(); c.beginPath(); c.ellipse(ex, ey, er + 0.5, er + 0.5, 0, 0, 6.283); c.clip();
        c.beginPath(); c.moveTo(inX, ey - er * 1.6); c.lineTo(inX, ey - er * 0.05 - hi); c.lineTo(outX, ey - er * 0.72 - hi); c.lineTo(outX, ey - er * 1.6);
        c.closePath(); c.fillStyle = shadeC(base, -0.12); c.fill(); c.restore();
      }
    });
    // brows
    c.strokeStyle = ln; c.lineWidth = Math.max(1.5, r * 0.1);
    c.beginPath();
    if (sc) { c.moveTo(-r * 0.48, -r * 0.34); c.lineTo(-r * 0.16, -r * 0.44); c.moveTo(r * 0.47, -r * 0.36); c.lineTo(r * 0.15, -r * 0.45); }
    else { c.moveTo(-r * 0.56, -r * 0.33); c.lineTo(-r * 0.08, -r * 0.1); c.moveTo(r * 0.54, -r * 0.42); c.lineTo(r * 0.09, -r * 0.15); }
    c.stroke();
    // the mouth: a crooked fanged grin (or a wobbly scared one)
    if (sc) {
      c.lineWidth = Math.max(1.4, r * 0.08); c.beginPath(); c.moveTo(-r * 0.32, r * 0.42);
      for (let i = 1; i <= 6; i++) c.lineTo(-r * 0.32 + i * r * 0.107, r * (i % 2 ? 0.34 : 0.42));
      c.stroke();
      if (!tiny) { c.fillStyle = '#9FD8F0'; c.beginPath(); c.moveTo(r * 0.62, -r * 0.62); c.quadraticCurveTo(r * 0.76, -r * 0.38, r * 0.64, -r * 0.32); c.quadraticCurveTo(r * 0.5, -r * 0.38, r * 0.62, -r * 0.62); c.fill(); }
    } else {
      c.beginPath(); c.moveTo(-r * 0.4, r * 0.2); c.quadraticCurveTo(0, r * 0.3, r * 0.46, r * 0.1);
      c.quadraticCurveTo(r * 0.3, r * 0.6, -r * 0.02, r * 0.56); c.quadraticCurveTo(-r * 0.3, r * 0.52, -r * 0.4, r * 0.2); c.closePath();
      c.fillStyle = '#3A1830'; c.fill();
      if (!tiny) {
        c.save(); c.clip();
        c.fillStyle = '#FF7FA8'; c.beginPath(); c.ellipse(r * 0.12, r * 0.56, r * 0.18, r * 0.12, -0.3, 0, 6.283); c.fill();
        c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(-r * 0.27, r * 0.2); c.lineTo(-r * 0.17, r * 0.39); c.lineTo(-r * 0.09, r * 0.24); c.closePath(); c.moveTo(r * 0.17, r * 0.2); c.lineTo(r * 0.25, r * 0.36); c.lineTo(r * 0.32, r * 0.16); c.closePath(); c.fill();
        c.restore();
      }
      c.lineWidth = Math.max(1.3, r * 0.075); c.strokeStyle = ln; c.stroke();
    }
    if (o.crown) { c.beginPath(); c.moveTo(-r * 0.45, -r * 0.72); c.lineTo(-r * 0.58, -r * 1.28); c.lineTo(-r * 0.22, -r * 1.02); c.lineTo(0, -r * 1.44); c.lineTo(r * 0.22, -r * 1.02); c.lineTo(r * 0.58, -r * 1.28); c.lineTo(r * 0.45, -r * 0.72); c.closePath(); c.fillStyle = '#FFD447'; c.fill(); c.lineWidth = Math.max(1.5, lw * 0.85); c.strokeStyle = ln; c.stroke(); c.fillStyle = '#FF5C8A'; c.beginPath(); c.arc(0, -r * 0.92, r * 0.08, 0, 6.283); c.fill(); }
    c.restore();
  },
  heart(c, x, y, r, fill) {
    c.beginPath(); c.moveTo(x, y + r * 0.9);
    c.bezierCurveTo(x - r * 1.3, y - r * 0.1, x - r * 0.7, y - r * 1.1, x, y - r * 0.45);
    c.bezierCurveTo(x + r * 0.7, y - r * 1.1, x + r * 1.3, y - r * 0.1, x, y + r * 0.9);
    c.fillStyle = fill || '#FF5C8A'; c.fill(); c.lineWidth = 2; c.strokeStyle = GFX.line; c.stroke();
  },
  text(c, s, x, y, size, color, align) {
    c.font = `800 ${size}px ${arcFont}`; c.textAlign = align || 'center'; c.textBaseline = 'middle';
    c.lineWidth = Math.max(3, size / 5); c.strokeStyle = GFX.line; c.lineJoin = 'round'; c.strokeText(s, x, y); c.fillStyle = color || '#FFFFFF'; c.fillText(s, x, y);
  },
  /* the same text kept as a picture: what is written over a fight is mostly the same words and numbers frame after
     frame, and an outline round every glyph is slow to paint. (Until the display font is in, it is written as it is, so
     no picture keeps a stand-in font) */
  textS(c, s, x, y, size, color, align) { GFX.labelS(c, s, x, y, size, 800, color || '#FFFFFF', GFX.line, Math.max(3, size / 5), align); },
  /* any one-line label kept as a picture: its weight, fill, outline (or none) and the outline's width, centred on its line
     (as textBaseline 'middle' sets it) and aligned left, centre or right on x, as the canvas would write it */
  // whether the display font is in at this weight and size (asked of the page only until it is: asking costs a little)
  fontIn(font) { if (FONTS_IN.has(font)) return true; if (!(document.fonts && document.fonts.check && document.fonts.check(font))) return false; FONTS_IN.add(font); return true; },
  labelS(c, s, x, y, size, weight, fill, stroke, lw, align) {
    const font = `${weight} ${size}px ${arcFont}`;
    if (!FONTS_IN.has(font)) { if (!GFX.fontIn(font)) { c.font = font; c.textAlign = align || 'center'; c.textBaseline = 'middle'; if (stroke) { c.lineWidth = lw; c.strokeStyle = stroke; c.lineJoin = 'round'; c.strokeText(s, x, y); } c.fillStyle = fill; c.fillText(s, x, y); return; } FONTS_IN.add(font); }
    const k = Math.min(3, (typeof arc !== 'undefined' && arc.dpr) || 1), key = s + '|' + font + '|' + fill + '|' + (stroke || '') + '|' + lw + '|' + k;
    let sp = TEXT_PICS.get(key);
    if (sp) { TEXT_PICS.delete(key); TEXT_PICS.set(key, sp); }
    else {
      const ow = stroke ? lw : 0, pad = ow + 2, cv = (window.__SP_OFF !== 1 && TEXT_FREE.pop()) || document.createElement('canvas'), g = cv.getContext('2d'); g.font = font;   /* (v439 SP: a let-go picture's canvas reused (TEXT_FREE), not a new canvas and context for every new number) */
      const w = Math.ceil(g.measureText(s).width + pad * 2), h = Math.ceil(size * 1.5 + ow * 2);
      cv.width = Math.max(1, Math.ceil(w * k)); cv.height = Math.max(1, Math.ceil(h * k));
      g.setTransform(k, 0, 0, k, 0, 0); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(s, w / 2, h / 2); }
      g.fillStyle = fill; g.fillText(s, w / 2, h / 2);
      sp = { cv, w, h, pad }; TEXT_PICS.set(key, sp); if (TEXT_PICS.size > 320) { const k0 = TEXT_PICS.keys().next().value, o0 = TEXT_PICS.get(k0); TEXT_PICS.delete(k0); o0.cv.width = o0.cv.height = 0; if (TEXT_FREE.length < 48 && window.__SP_OFF !== 1) TEXT_FREE.push(o0.cv); }   // (its picture let go at once, not when the page next tidies up; v439 SP: its canvas kept for the next label)
    }
    // laid down pixel for pixel, on the screen's own pixels (sharper, and cheaper to draw than between them)
    const x0 = align === 'left' ? x - sp.pad : align === 'right' ? x + sp.pad - sp.w : x - sp.w / 2, y0 = y - sp.h / 2, M = c.getTransform(), q = M.a;
    if (!M.b && !M.c && q === M.d && q >= 1.5) c.drawImage(sp.cv, (Math.round(x0 * q + M.e) - M.e) / q, (Math.round(y0 * q + M.f) - M.f) / q, sp.cv.width / k, sp.cv.height / k);
    else c.drawImage(sp.cv, x0, y0, sp.w, sp.h);
  },
};
const ARC_GEMS = ['#F7A8C4', '#A77BE8', '#F5C542', '#3FC48A', '#4F8FF0', '#EAF2FF'];

/* the pantry while paused in the Tower: tap a food to feed the played pet (heals, restores a little MP, gives level XP) */
function feedMenuHTML() {
  const keys = Object.keys(SNACKS).filter(k => (st.pantry[k] || 0) > 0 && !SNACKS[k].drink);
  const who = arc.game && arc.game._dbg ? arc.game._dbg.party[arc.game._dbg.cur()].p : st;
  return `<div class="ar-feed"><p class="eyebrow">Feed ${esc(who.name)} · level ${who.dlv || 1}</p>${keys.length ? `<div class="ar-feed-row">${keys.map(k => `<button class="btn small" type="button" data-arc="feed" data-k="${k}">${SNACK_SVG[k] || ''}${esc(SNACKS[k].name)} <span class="mono">×${st.pantry[k]}</span><small>${foodEffect(k, who)}</small></button>`).join('')}</div>` : '<p class="note">No food in the pantry. Monsters drop some; the farm grows more; the Shop sells the rest.</p>'}</div>`;
}
