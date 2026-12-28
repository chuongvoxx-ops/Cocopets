/* ---------- (v591 AR) Wearable armour: a playable test of three designs (Aegis, Seraph, Astraea) ----------
   A test profile (Developer tools > Wearable armour) swaps the Ring slot for an Armour slot on every pet (p.acc.armour,
   the same key on every pet; the slot count stays three: Armour, Bracelet, Necklace). The Ring was replaced because no
   accessory draws anything on the pet (they are game modifiers only), so there is no lower-body piece to take over, and
   the Ring is the defensive accessory: its main bonus is Defence (damage taken, v562). Rings stay in the bag untouched;
   a ring that was worn is unlinked once when the profile turns the test on (migrateArmour), its item kept as it was.
   An armour piece is its own instance (st.arms: { u, d: definition id, r: accessory rarity index, q: its roll in the
   rarity's band }), worn by one pet at a time, never by a ring/bracelet/necklace slot (its id starts with 'm', theirs
   with 'a'). Its rank is the accessory rank (ACC_R: Common..Mythic, the same names, colours and frames) and its bonus is
   one accessory main roll at that rank (ACC_MAIN, rounded as rollAccessory rounds): Aegis a Defence roll (the Ring's
   main), Seraph an HP roll (the Necklace's main), Astraea (magic defence: the game has none) half of each. They reach
   the pet's numbers only through accStats/petCombat, as accessories do, so nothing heals, stacks or is counted twice.
   The art is the kit's real atlas (assets/armour/armour-atlas.webp: the nine pieces repacked with padding by
   tools/armour-pack.py), loaded once on demand. PetGL (02h) lays three reused quads per pet from one shared texture,
   inside the pet's own transform (squash, lean, hop, wobble, turn), after the body and face and before the feet; the
   Tower's 2D drawing (12-arcade drawPetRig, when the GPU cannot draw the pet) lays the same three pieces with Canvas2D
   inside the body transform. Never both: the 2D pieces only where the GPU drawing was not used.
   v596 AW: Armour is the slot for every profile now (ARM_V 2), with the thirty wraparound outfits for normal play
   (03b2b-armour30.js: their catalogue joins ARM_BY_ID; drops take the Ring's place in rollAccessory, 03b). The three test
   pieces above stay as they were: their art, stats, ids and owners, given only by Developer tools as before. Every save
   moves once (migrateArmour, on sanitize's copy, versioned: armV 2): a ring a pet wore is unlinked (the ring itself stays in
   the accessory bag exactly as it was, still salvageable, and the save before the move is kept in this browser:
   pocket-pet-prearm-v1), and that pet is given in its place one wrap of the Defence role at the ring's own rank, floor and
   place in its band (the same defence the ring's main bonus gave), unless it already wears armour or the armour bag is
   full; nothing else is given. Running it again changes nothing. ---------- */
const ARM_V = 2;   // the save's armour version: 0 off, 1 the Ring slot is Armour on a test profile (v591), 2 Armour for every profile (v596 AW, migrateArmour)
const ARM_BAG = 60;   // v596 AW (was 30 for the test: room for normal play's drops)
const ARM_SAMPLE_R = 2;   // the test samples' rank: Rare, the lower of the two middle accessory ranks (Rare, Epic)
const ARM_SAMPLE_Q = 0.5;   // and their roll: the middle of the rank's band
/* the kit's catalogue (armour.json): the three definitions, their materials and motif, the stat they prefer, their
   source rectangles on the kit's sheet (src) and on the game's packed atlas (frames: x, y, w, h, top-left, in the
   2048 x 1024 atlas), and the fit numbers the layout uses */
const ARM_ITEMS = [
  { id: 'armour_aegis', name: 'Aegis', materials: ['Steel', 'Silver'], motif: 'Cobalt shield', accent: '#78bcff', pref: 'defence', role: 'Defence',
    src: { chest: [426, 42, 683, 295], left: [105, 18, 234, 314], right: [1199, 18, 232, 314] },
    frames: { chest: [24, 24, 683, 295], left: [767, 24, 234, 314], right: [1081, 24, 232, 314] }, fit: { capX: 0.517, capRise: 0.324, capWidth: 0.344, capHeight: 1.31 } },
  { id: 'armour_seraph', name: 'Seraph', materials: ['Gold'], motif: 'Ruby heart', accent: '#ffc46b', pref: 'maxHp', role: 'Maximum HP',
    src: { chest: [427, 382, 682, 280], left: [83, 349, 266, 311], right: [1188, 349, 266, 311] },
    frames: { chest: [24, 367, 682, 280], left: [1395, 24, 266, 311], right: [1709, 24, 266, 311] }, fit: { capX: 0.51, capRise: 0.313, capWidth: 0.396, capHeight: 1.31 } },
  { id: 'armour_astraea', name: 'Astraea', materials: ['Mythril', 'Crystal'], motif: 'Cyan star', accent: '#91f7ff', pref: 'magicDefence', role: 'Magic defence',
    src: { chest: [420, 712, 695, 296], left: [109, 682, 226, 306], right: [1200, 682, 229, 306] },
    frames: { chest: [24, 695, 695, 296], left: [767, 386, 226, 306], right: [1081, 386, 229, 306] }, fit: { capX: 0.5, capRise: 0.293, capWidth: 0.33, capHeight: 1.31 } },
];
const ARM_BY_ID = Object.fromEntries(ARM_ITEMS.map(D => [D.id, D]));
const ARM_ATLAS_W = 2048, ARM_ATLAS_H = 1024;
const armOn = s => !!(s && s.armV >= 1);
const armUid = () => 'm' + Math.random().toString(36).slice(2, 10);
/* v600: how full the armour bag is: every piece but the developer's give-all copies (ga: one of each wraparound design (v601: 70), given
   by Developer tools > Armour on top of the bag's size, so the whole set always fits) */
const armBagN = list => (Array.isArray(list) ? list : []).reduce((n, a) => n + (a && a.ga ? 0 : 1), 0);
/* the bonus of a piece: one accessory main roll at its rank (the rank's band in ACC_MAIN, at its roll q), rounded as
   rollAccessory rounds (r3). defence -> def (the Ring's main: damage taken); maxHp -> hp (the Necklace's main);
   magicDefence (no such stat in the game) -> half the defence roll and half the HP roll */
function armStatsFor(id, r, q) {
  const D = ARM_BY_ID[id]; if (!D) return {};
  const rr = clamp(Math.round(+r || 0), 0, ACC_R.length - 1), qq = clamp(+q, 0, 1) || 0, roll = k => { const [lo, hi] = ACC_MAIN[k][rr]; return lo + (hi - lo) * qq; };
  if (D.pref === 'defence') return { def: r3(roll('def')) };
  if (D.pref === 'maxHp') return { hp: r3(roll('hp')) };
  return { def: r3(roll('def') * 0.5), hp: r3(roll('hp') * 0.5) };
}
/* v596 AW: a special ring a rift's seal gives (Orbital Ring, Unborn Halo: ACC_SPECIAL, t 'ring') is an Armour-slot piece now,
   as the v593 Headgear move did for the seals' Necklaces: kept whole (its id, owner, rank, floor, every roll in s, its name seed,
   forged mark and special), worn as a wrap of its rank (d: armSpecialDesign, a stable pick from its id among that rank's
   Defence designs, its main bonus being defence), its bonus its own rolls (not a role's roll), its name and icon its own */
const armIsSp = a => !!(a && a.sp && a.s && typeof ACC_SPECIAL !== 'undefined' && ACC_SPECIAL[a.sp] && ACC_SPECIAL[a.sp].t === 'ring');
function armSpecialDesign(r, u, s) {
  const rr = clamp(Math.round(+r || 0), 0, ACC_R.length - 1), role = s && !(s.def > 0) && s.hp > 0 ? 'maxHp' : 'defence';
  const L = ARM30_RANK[rr].filter(id => ARM_BY_ID[id].role === role), M = L.length ? L : ARM30_RANK[rr]; return M[arm30Hash(u) % M.length];
}
/* a special ring (the accessory item) as its Armour piece: the same object's fields, kept; t dropped (st.arms holds no t) */
function armFromSpecialRing(a) {
  const o = { u: a.u, d: armSpecialDesign(a.r, a.u, a.s), r: a.r, q: 0.5, f: a.f || 1, sp: a.sp, s: Object.assign({}, a.s), nm: a.nm || 0 };
  if (a.fg) o.fg = 1; if (a.nw) o.nw = 1; return o;
}
const armStats = a => !a ? {} : armIsSp(a) ? Object.assign({}, a.s) : armStatsFor(a.d, a.r, a.q);
function armLines(a) {
  if (armIsSp(a)) return accLines({ t: 'ring', s: a.s });   // (a seal's ring: its own rolls, its main defence first)
  const s = armStats(a), out = [];
  if (s.def) out.push(`−${accPct(s.def)} damage taken`);
  if (s.hp) out.push(`+${accPct(s.hp)} HP`);
  return out;
}
const armName = a => armIsSp(a) ? ACC_SPECIAL[a.sp].name : (ARM_BY_ID[a && a.d] || {}).name || 'Armour';   // (v596 AW: a seal's ring keeps its name)
/* the pieces in the house, and who wears which */
function armItemOf(p) { if (p && p.hero) return null;   /* v688 HERO: a job in place of armour */
  if (!p || !p.acc || !p.acc.armour || typeof st === 'undefined' || !st || !armOn(st) || !Array.isArray(st.arms)) return null;
  return st.arms.find(a => a.u === p.acc.armour) || null;
}
function armWearer(u) { if (typeof st === 'undefined' || !st) return null; return [st].concat(st.others || [], (typeof HERO !== 'undefined' && HERO ? HERO.gear() : []) /* v688 HERO */).find(p => p.acc && p.acc.armour === u) || null; }
/* ---- the save ---- */
function cleanArms(list) {
  const seen = new Set();
  // (v596 AW: a seal's ring keeps its accessory id ('a...'), its rolls, name seed, forged mark and special; never cut by the bag's size)
  // (v600: the give-all copies (ga) are kept beside the bag's size, one a design at most)
  let n = 0; const gaD = new Set();
  return (Array.isArray(list) ? list : []).filter(a => a && typeof a === 'object' && typeof a.u === 'string' && (/^m[a-z0-9]{4,12}$/.test(a.u) || (/^a[a-z0-9]{4,12}$/.test(a.u) && armIsSp(a))) && ARM_BY_ID[a.d] && !seen.has(a.u) && seen.add(a.u) && (armIsSp(a) || (a.ga && ARM_BY_ID[a.d].wrap && !gaD.has(a.d) ? gaD.add(a.d) : n++ < ARM_BAG)))
    .map(a => { const o = { u: a.u, d: a.d, r: Math.round(numOr(a.r, ARM_SAMPLE_R, 0, ACC_R.length - 1)), q: r3(numOr(a.q, ARM_SAMPLE_Q, 0, 1)), f: Math.floor(numOr(a.f, 1, 1, 999)), ...(a.dev ? { dev: 1 } : {}), ...(a.nw ? { nw: 1 } : {}), ...(a.ga && !armIsSp(a) && ARM_BY_ID[a.d].wrap ? { ga: 1 } : {}), ...(typeof a.src === 'string' && /^a[a-z0-9]{4,12}$/.test(a.src) ? { src: a.src } : {}) };   // (v596 AW: nw, new; src, the ring it was given for)
      if (armIsSp(a)) { const s = {}; ACC_KEYS.forEach(k => { const v = numOr(a.s[k], 0, 0, 5); if (v) s[k] = r3(v); }); o.sp = a.sp; o.s = s; o.nm = Math.floor(numOr(a.nm, 0, 0, 1e7)); if (a.fg) o.fg = 1; }
      return o; });
}
/* after loading (sanitize, after linkAccs): a pet wears only a piece the house owns, one pet a piece; off, no armour */
function linkArms(s) {
  const byU = new Map((s.arms || []).map(a => [a.u, a])), used = new Set();
  [s].concat(s.others || []).forEach(p => { if (!p.acc) return; const u = p.acc.armour;
    if (u === undefined) return;
    if (!armOn(s) || !byU.has(u) || used.has(u)) delete p.acc.armour; else used.add(u); });
}
/* the migration (v596 AW: every save, once; v591's test profiles too), on the copy sanitize builds (after cleanAccs and
   cleanArms, before linkAccs) or the live state: the Ring slot becomes the Armour slot for good. A ring a pet wore is
   unlinked (the ring itself stays in the bag exactly as it was: id, rarity, rolls, special, forged mark), and that pet is
   given one wrap in its place: a Defence design of the ring's rank (picked by the ring's id), at the ring's floor and its
   defence's place in the band, so its main bonus is the same; its id is the ring's own with 'm' for 'a' (it can never be
   given twice), and it remembers the ring (src). Not given if the pet already wears armour or the armour bag is full (the
   ring is still unlinked and kept). Nothing else is touched or given. Safe to run again: a migrated save is left as it is,
   apart from any ring link that slipped back in (an older build's save), which is unlinked again (no second wrap).
   Returns { freed: the rings unlinked, given: the wraps given, special: the seals' rings made Armour pieces } */
function migrateArmour(o) {
  const out = { freed: [], given: [] };
  if (!o || typeof o !== 'object') return out;
  const was = numOr(o.armV, 0, 0, 99), pets = [o].concat(Array.isArray(o.others) ? o.others : []);
  if (!Array.isArray(o.arms)) o.arms = [];
  // (a seal's special ring becomes its Armour piece in place: out of the accessory bag into the armour bag, the same id; a pet
  // wearing it wears it on in the Armour slot (unless that slot is taken), and so is given no wrap for it. Every save, every time:
  // none is left after the first)
  out.special = [];
  if (Array.isArray(o.accs)) { const sp = o.accs.filter(a => a && a.t === 'ring' && armIsSp(a));
    sp.forEach(a => { if (!o.arms.some(m => m.u === a.u)) { o.arms.push(armFromSpecialRing(a)); out.special.push(a.u); }
      pets.forEach(p => { if (p && p.acc && typeof p.acc === 'object' && p.acc.ring === a.u) { p.acc.ring = null; if (!p.acc.armour) p.acc.armour = a.u; } }); });
    if (sp.length) { const gone = new Set(sp.map(a => a.u)); o.accs = o.accs.filter(a => !(a && gone.has(a.u))); } }
  const byU = new Map((o.accs || []).filter(a => a && a.t === 'ring').map(a => [a.u, a])), used = new Set();
  pets.forEach(p => { if (!p || !p.acc || typeof p.acc !== 'object' || !p.acc.ring) return; const u = p.acc.ring, ring = byU.get(u); p.acc.ring = null; out.freed.push(u);
    if (was >= 2 || !ring || used.has(u)) return; used.add(u);
    if (p.acc.armour || armBagN(o.arms) >= ARM_BAG || typeof ARM30_RANK === 'undefined') return;
    const mu = 'm' + u.slice(1); if (o.arms.some(a => a.u === mu || a.src === u)) return;
    const rr = clamp(Math.round(+ring.r || 0), 0, ACC_R.length - 1), L = ARM30_RANK[rr].filter(id => ARM_BY_ID[id].role === 'defence'), d = L[arm30Hash(u) % L.length];
    const [lo, hi] = ACC_MAIN.def[rr], q = r3(clamp(((ring.s && +ring.s.def) || lo) - lo, 0, hi - lo) / Math.max(1e-6, hi - lo));
    o.arms.push({ u: mu, d, r: rr, q, f: Math.floor(numOr(ring.f, 1, 1, 999)), src: u, nw: 1 }); p.acc.armour = mu; out.given.push(mu); });
  o.armV = ARM_V;
  return out;
}
/* the developer's switch (09b): this profile gets the three test samples (Aegis, Seraph, Astraea), once per profile
   (st.armGiven), as in v591 (v596 AW: the slot itself is Armour for everyone already). Returns { freed, given } */
function armEnable() {
  if (!st) return null;
  const m = migrateArmour(st), freed = m.freed;
  let given = 0;
  if (!st.armGiven) { ARM_ITEMS.forEach(D => { if (armBagN(st.arms) < ARM_BAG) { st.arms.push({ u: armUid(), d: D.id, r: ARM_SAMPLE_R, q: ARM_SAMPLE_Q, f: 1, dev: 1 }); given++; } }); st.armGiven = 1; }
  armTouch(); return { freed, given };
}
/* the developer's rank switch: the same three samples (never new copies) set to an accessory rank */
function armSetRank(r) {
  if (!st || !armOn(st)) return 0; const rr = clamp(Math.round(+r || 0), 0, ACC_R.length - 1); let n = 0;
  (st.arms || []).forEach(a => { if (a.dev) { a.r = rr; n++; } }); armTouch(); return n;
}
/* v600 (the user: all thirty in the bag, to try each on every pet): Developer tools > Armour > Add all 30 outfits (v601: all 70,
   the forty new ones with them, under the same rules). One real copy of each
   wraparound design not already owned (a piece of that design in the bag; a seal's ring worn as one does not count) goes into the
   armour bag: at the design's own starting rank, a normal roll in its band (as a drop rolls it), a new id, the player's best floor,
   worn by no one, marked new. They ride on top of the bag's size (ga), so the whole set always fits however full the bag is; nothing
   else is touched. Only ever run by that button. Returns { given: the designs added, had: the designs already owned } */
function armGiveAll() {
  if (!st || typeof ARMW_ITEMS === 'undefined') return null;
  if (!Array.isArray(st.arms)) st.arms = [];
  const own = new Set(st.arms.filter(a => a && !armIsSp(a)).map(a => a.d)), fl = Math.max(1, Math.floor(numOr(st.dun && st.dun.best, 1, 1, 999))), given = [];
  const L = ARMW_ITEMS.filter(D => ARM_BY_ID[D.id] === D);
  L.forEach(D => { if (own.has(D.id)) return; let u = armUid(); while (st.arms.some(a => a.u === u)) u = armUid();
    st.arms.push({ u, d: D.id, r: D.r, q: r3(Math.random()), f: fl, nw: 1, ga: 1 }); given.push(D.id); });
  if (given.length) armTouch();
  return { given, had: L.length - given.length, total: L.length };
}
/* wearing: one pet a piece; from another pet it moves (the other pet's slot empties); every view redraws */
function armEquip(P, u) {
  const a = (st.arms || []).find(x => x.u === u); if (!a || !P || !armOn(st)) return null;
  const w = armWearer(u); if (w && w !== P) w.acc.armour = null;
  P.acc = cleanAccSlots(P.acc); P.acc.armour = u; armTouch(); return { a, from: w && w !== P ? w : null };
}
function armTakeOff(P) { if (!P || !P.acc) return; P.acc.armour = null; armTouch(); }

/* ---- what a pet wears, for the renderers: by its form (the object formOf gives), kept until the gear changes ---- */
let ARM_GEN = 1;
const ARM_FC = new WeakMap();
// the inspection preview: a form shown with another piece (or none: d null) without wearing it; nothing else changes
let ARM_PREV = null;
function armTouch() { ARM_GEN++; if (typeof arm30Preload === 'function') arm30Preload(); }
/* (v596 AW) whether a design's picture is ready to draw (a wrap: its family's texture; a test piece: the old atlas) */
function armReady(D) { if (!D) return false; return D.wrap ? !!ARM30_ATLAS.img(D.fam) : !!ARM_ATLAS.small; }
function armWant(D) { if (!D) return; if (D.wrap) ARM30_ATLAS.want(D.fam); else ARM_ATLAS.want(); }
/* v601: whether a wraparound family is wanted on a pet now (worn by any pet of the house, or the one previewed): a picture
   arriving for a family none of them shows any more (a fast swap) is let go (03b2b ARM30_ATLAS) */
function armFamNeeded(fam) {
  if (typeof st === 'undefined' || !st) return true;
  if (ARM_PREV && ARM_PREV.d && (ARM_BY_ID[ARM_PREV.d] || {}).fam === fam) return true;
  if (!armOn(st) || !Array.isArray(st.arms)) return false;
  for (const p of [st].concat(st.others || [])) { const a = armItemOf(p); if (a && (ARM_BY_ID[a.d] || {}).fam === fam) return true; }
  return false;
}
function armPreview(f, d) { ARM_PREV = f ? { f, d: d || null } : null; }
function armOfForm(f) {
  if (!f || typeof st === 'undefined' || !st || !armOn(st)) return null;
  if (ARM_PREV && ARM_PREV.f === f) { const D = ARM_PREV.d ? ARM_BY_ID[ARM_PREV.d] : null; if (D) armWant(D); return D; }
  const e = ARM_FC.get(f); if (e && e.g === ARM_GEN && e.s === st) return e.d;
  let d = null;
  if (formOf(st) === f) { const a = armItemOf(st); d = a ? ARM_BY_ID[a.d] : null; }
  else for (const p of st.others || []) if (formOf(p) === f) { const a = armItemOf(p); d = a ? ARM_BY_ID[a.d] : null; break; }
  ARM_FC.set(f, { g: ARM_GEN, s: st, d });
  if (d) armWant(d);
  return d;
}

/* ---- the atlas: one picture, loaded once when first needed ----
   On the website it sits beside the page (armour/armour-atlas.webp, copied from assets/armour by build.py --web); in
   Claude it is in the artifact's asset store (BLOB: the ids it gets when uploaded; null until then, and the page tries
   the next place); a test build at the repo's root finds assets/armour/. WebP first, the half-size PNG if the browser
   cannot decode WebP (rectangles are scaled by the picture's own width) */
const ARM_ATLAS = (() => {
  const BLOB = { webp: '/_blob/0fa7d15f3a35e70cc7de5757b8b743fb', png: '/_blob/baee158528247115182b3bc3befb869d' };   // (the artifact's asset store)
  let img = null, state = 0, gen = 0; const ready = [];
  const web = (() => { try { return /github\.io$/.test(location.hostname); } catch (e) { return false; } })();
  const cands = () => (web ? ['armour/armour-atlas.webp', 'armour/armour-atlas.png', BLOB.webp, BLOB.png] : [BLOB.webp, BLOB.png, 'armour/armour-atlas.webp', 'armour/armour-atlas.png', 'assets/armour/armour-atlas.webp', 'assets/armour/armour-atlas.png']).filter(Boolean);
  function want() {
    if (state) return; state = 1;
    (async () => { for (const u of cands()) { const im = await new Promise(r => { const i = new Image(); i.decoding = 'async'; const to = setTimeout(() => r(null), 8000);
        i.onload = () => { clearTimeout(to); (i.decode ? Promise.race([i.decode().catch(() => {}), new Promise(q => setTimeout(q, 2500))]) : Promise.resolve()).then(() => r(i.naturalWidth > 0 ? i : null)); };
        i.onerror = () => { clearTimeout(to); r(null); }; i.src = u; });
      if (im) { img = im; state = 2; gen++; ready.splice(0).forEach(f => { try { f(); } catch (e) {} }); return; } }
      state = 3; })();
  }
  // (a half-size copy, 1024 x 512, made once: the GPU's texture (a power of two, so it mip-maps) and the 2D drawing's source)
  let small = null;
  const smallOf = () => { if (small || state !== 2) return small; const c = document.createElement('canvas'); c.width = ARM_ATLAS_W / 2; c.height = ARM_ATLAS_H / 2; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); small = c; return small; };
  return { want, BLOB, get small() { return smallOf(); }, onReady(f) { if (state === 2) f(); else { ready.push(f); want(); } }, get img() { return state === 2 ? img : null; }, get scale() { return state === 2 ? img.naturalWidth / ARM_ATLAS_W : 1; }, get state() { return state; }, get gen() { return gen; } };
})();

/* ---- the layout: the kit's adapter (ArmourLayers.js), in the game's units ----
   A pose { x, y: the breastplate's centre; w, h: the breastplate alone; turn, lift: -1..1 } gives three rigid quads
   (breastplate, far guard, near guard), laid in the order they are drawn. Each quad: src [x, y, w, h] (atlas), centre x, y,
   width w, height h, rotation r. One buffer per renderer (armBuffer), reused every frame */
function armBuffer() { return [0, 1, 2].map(() => ({ src: null, x: 0, y: 0, w: 0, h: 0, r: 0, part: '' })); }
function armLayout(D, p, out) {
  if (!D || !p || !(p.w > 0 && p.h > 0)) return null;
  const f = D.fit, turn = clamp(p.turn || 0, -1, 1), lift = clamp(p.lift || 0, -1, 1), far = turn > 0 ? -1 : 1;
  const set = (L, part, fr, x, y, w, h, r) => { L.src = fr; L.part = part; L.x = x; L.y = y; L.w = w; L.h = h; L.r = r; };
  const guard = (L, side) => { const near = side * turn, name = side < 0 ? 'left' : 'right';
    set(L, name, D.frames[name], p.x + p.w * (side * f.capX + turn * 0.042), p.y - p.h * (f.capRise + lift * 0.038 + near * 0.028), p.w * f.capWidth * (1 + near * 0.07), p.h * f.capHeight * (1 + near * 0.03), side * lift * 0.023 + turn * 0.032); };
  // (drawn in this order, as the kit's adapter: the breastplate, then the far guard, then the near one over both; on a
  // turn the two guards change places in the order)
  set(out[0], 'chest', D.frames.chest, p.x + p.w * turn * 0.02, p.y, p.w, p.h, 0);
  guard(out[1], far);
  guard(out[2], -far);
  return out;
}
/* Canvas2D, inside the caller's body transform (pet units * k): the three pieces from the atlas picture */
function armDraw2D(c, im, Q, k, sc) {
  if (!im || !Q) return;
  for (let i = 0; i < 3; i++) { const a = Q[i], f = a.src, X = a.x * k, Y = a.y * k, W = a.w * k, H = a.h * k;
    if (a.r) { c.save(); c.translate(X, Y); c.rotate(a.r); c.drawImage(im, f[0] * sc, f[1] * sc, f[2] * sc, f[3] * sc, -W / 2, -H / 2, W, H); c.restore(); }
    else c.drawImage(im, f[0] * sc, f[1] * sc, f[2] * sc, f[3] * sc, X - W / 2, Y - H / 2, W, H); }
}
/* where it sits on a pet, from its own body (petGeom: before wings, horns, crown, tail, shadow or weapons), in the rig's
   units (sc: the rig's scale): W the lower body's width; the breastplate's centre on the face's centreline, midway
   between the bottom of the mouth at its widest open and the top of the feet; about 0.63 W wide and ~0.25 W high,
   shortened (and moved down) when the band below the mouth is small, never reaching up over the mouth. Kept per form */
const ARM_ANCH = new WeakMap();
function armAnchor(f, sc) {
  sc = sc || 1; let A = ARM_ANCH.get(f); if (A && A.sc === sc) return A;
  const g = petGeom(f), k = g.k;
  let hw = 0; for (let fr = 0.04; fr <= 0.62; fr += 0.02) hw = Math.max(hw, g.halfW(fr));
  const W = hw * 2, mouth = g.my + 12.5 * k + 1.6, foot = g.yb;
  let w = W * 0.66, h = W * 0.26;
  // the plate's top rim stays a little under the mouth (with a margin), its bottom no further than just past the body's bottom
  const top = mouth + 1.5 * k, bot = foot + W * 0.05;
  let cy = (mouth + foot) / 2 + h * 0.12;
  // the gold breastplate of the pet's own drawing (its armour gene, chestLayout in 02b: the gold piece below the mouth)
  // is covered whole by the fitted plate: no gold fringe left under it
  // v592 AR2: (that plate is already laid clear of the mouth, so the fitted one keeps to it: its top may come up to the plate's
  // own top less a sliver, not the mouth margin above; otherwise a plate close under the mouth pushed it down onto the feet)
  let top2 = top;
  if (f.x && f.x.armor && typeof chestLayout === 'function') { const CL = chestLayout(g), t0 = CL.cy - CL.hh * 0.85, b0 = CL.cy + CL.hh * 0.9, w0 = g.bellyRX * 1.05 * 2;
    w = Math.max(w, w0 * 1.2); h = Math.max(h, (b0 - t0) * 1.22); cy = (t0 + b0) / 2 + (b0 - t0) * 0.04; top2 = Math.min(top, cy - h / 2, t0 - (b0 - t0) * 0.12); }
  if (cy - h / 2 < top2) cy = top2 + h / 2;
  if (cy + h / 2 > bot) { cy = bot - h / 2; if (cy - h / 2 < top2) { h = Math.max(W * 0.15, bot - top2); cy = (top2 + bot) / 2; } }
  A = { sc, W: W * sc, x: 0, y: cy * sc, w: w * sc, h: h * sc };
  ARM_ANCH.set(f, A); return A;
}
/* the pose for this frame: the anchor, the pet's turn (its yaw, -0.62..0.62) and a lift with its breathing (Seraph's
   shoulder plates follow it most); none with reduced motion */
const ARM_RM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)'); } catch (e) { return null; } })();
function armPose(D, A, yaw, t, out) {
  out.x = A.x; out.y = A.y; out.w = A.w; out.h = A.h; out.turn = clamp((yaw || 0) / 0.62, -1, 1) * 0.8;
  out.lift = ARM_RM && ARM_RM.matches ? 0 : Math.sin((t || 0) * 2.4) * (D.id === 'armour_seraph' ? 0.8 : 0.3);
  return out;
}
/* the assembled piece as an icon (the inventory and the team row): the same layout, drawn once per design and size */
const ARM_ICONS = new Map();
function armIconURL(id) {
  if (ARM_BY_ID[id] && ARM_BY_ID[id].wrap) return arm30IconURL(id);   // v596 AW; v600: a wrap's picture is its concept-sheet row (03b2b)
  const im = ARM_ATLAS.img, D = ARM_BY_ID[id]; if (!im || !D) { ARM_ATLAS.want(); return ''; }
  const hit = ARM_ICONS.get(id); if (hit) return hit;
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 192; const c = cv.getContext('2d');
  const Q = armLayout(D, { x: 192, y: 112, w: 220, h: 220 * D.frames.chest[3] / D.frames.chest[2], turn: 0, lift: 0 }, armBuffer());
  c.imageSmoothingQuality = 'high'; armDraw2D(c, im, Q, 1, ARM_ATLAS.scale);
  let url = ''; try { url = cv.toDataURL('image/png'); } catch (e) { url = ''; } cv.width = cv.height = 0;
  if (url) ARM_ICONS.set(id, url); return url;
}
function armIconHTML(id, cls) {
  const u = armIconURL(id), D = ARM_BY_ID[id], cc = D && D.wrap ? ' cc' : '';   // (v600: cc, a wraparound outfit's concept strip: wide)
  return u ? `<img class="arm-ico${cc}${cls ? ' ' + cls : ''}" src="${u}" alt="" aria-hidden="true">` : `<span class="arm-ico arm-ico-wait${cc}${cls ? ' ' + cls : ''}" data-arm-ico="${id}" style="--ac:${D ? D.accent : '#9AB'}" aria-hidden="true"></span>`;
}
/* icons that were waiting for the atlas, filled in once it is ready */
function armFillIcons(root) { (root || document).querySelectorAll('[data-arm-ico]').forEach(el => { const u = armIconURL(el.dataset.armIco); if (!u) return; const im = document.createElement('img'); im.className = el.className.replace('arm-ico-wait', '').trim(); im.src = u; im.alt = ''; im.setAttribute('aria-hidden', 'true'); el.replaceWith(im); }); }
if (typeof self !== 'undefined') self.ARMOUR = { V: ARM_V, ITEMS: ARM_ITEMS, BY_ID: ARM_BY_ID, statsFor: armStatsFor, stats: armStats, lines: armLines, itemOf: armItemOf, wearer: armWearer, clean: cleanArms, link: linkArms, migrate: migrateArmour, enable: armEnable, setRank: armSetRank, equip: armEquip, takeOff: armTakeOff, ofForm: armOfForm, preview: armPreview, anchor: armAnchor, layout: armLayout, buffer: armBuffer, pose: armPose, ATLAS: ARM_ATLAS, iconURL: armIconURL, giveAll: armGiveAll /* v601 */, famNeeded: armFamNeeded /* v601 */, get gen() { return ARM_GEN; } };
