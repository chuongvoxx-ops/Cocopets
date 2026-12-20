/* ---------- (v593 HG) Headgears: tiaras, crowns, witch hats and Viking helms, worn on the head, in the Necklace's slot ----------
   The Necklace slot is now Headgear on every pet and every profile. The saved key stays 'necklace' (p.acc.necklace and
   an item's t: 'necklace'), behind this adapter, so old saves, imports, loadouts and every rule written for that slot keep
   working unchanged: one canonical slot, one key, so nothing can ever count twice. Its main bonus is still maximum HP
   (ACC_TYPE.necklace: the same bands, extras, rounding, caps, names' suffixes and salvage); only its name, its picture and
   what is drawn on the pet changed.
   A piece's look is its design (a.hg: one of the 32 below, T01..V08: stable ids), chosen after its stat rolls from its
   rolled rank (rollAccessory): the four families equally likely within that rank, a family's share split evenly between
   its two designs where it has two (Rare, Epic), picked by a hash of the new item's id, so no gameplay roll moves. The
   design's own rank (r below) is where it starts; the item's gameplay rank stays on the item (a.r).
   Old saves (migrateHeadgear, from sanitize, on the loaded copy, validated before it is kept, once: hgV): every Necklace
   becomes a Headgear one for one, keeping its id, owner, rank, floor, exact rolls, extras, suffix and every other field,
   and gains a design: an Epic Opal Necklace becomes T05, the Opal Tiara; any other a design of its own rank picked by a
   hash of its id (never its place in the bag or its wearer). Special pieces (a rift seal's Tidecaller's Drop, Rhythm Bell,
   Closed-Eye Talisman) keep their own names and pictures and are worn as a design of their rank.
   The art is the kit's four sheets measured and repacked by tools/headgear-pack.py into one 2048 x 1024 atlas
   (assets/headgear/headgear-atlas.webp, PNG fallback; 8 x 4 cells of 256 px, each design fitted in 232 px: wide clear
   gaps, so mip-maps never bleed), loaded once when first needed. PetGL (02h) lays one quad a pet from it, after the face,
   inside the pet's whole-body transform; the Tower's 2D drawing (12-arcade) lays the same piece with Canvas2D only where
   the GPU did not draw the pet; a page's pet picture (petSVG, 02b) is framed to include it and shows it until the GPU's
   drawing (09c) takes its place. Never two at once.
   v599: the crowns and six witch hats re-drawn without the hollow under them (the kit's fit update): their own anchors on
   a forehead socket (HG_SOCK, hgPlace); see HG_ITEMS.
   v601: two designs as the user's fitting room (the Armour II kit's headgear catalogue) defines them: the Rook Crown (C01: three
   flared gold points and a shield-shaped ruby over a red enamel band with twin studs) and the Blue Quill Hat (W04: a smooth
   cobalt brim with continuous silver piping), each from its own picture (not on a sheet: tools/headgear-pack.py --extra),
   downscaled into its own atlas cell; the fitting room's anchor and width in heads, its anchor carried to the picture as a
   sheet rectangle relates to its art; the same ids, names, ranks and owners. The other 30 cells are unchanged.
   The small decorative crown the pets' art used to have (X.halo 'crown') is no longer drawn on any pet: headgears are
   the only crowns now.
   v603: Headgears II's forty join this registry (03b3b-headgear40.js: HG_ALL, 72; their own family textures and the kit's
   placement with its eyeBands); everything here for the 32 (rows, atlas, hgPick/hgLegacy, the save migration, hgPlace's rules)
   is unchanged, except that an unknown (later version's) design id is kept on the item (hgKeepId). ---------- */
const HG_V = 1;   // the save's headgear version: 1, every Necklace has its design (migrateHeadgear)
const HG_FAMS = ['T', 'C', 'W', 'V'];
const HG_FAM = { T: { name: 'Tiara', plural: 'Tiaras' }, C: { name: 'Crown', plural: 'Crowns' }, W: { name: 'Witch hat', plural: 'Witch hats' }, V: { name: 'Viking helm', plural: 'Viking helms' } };
/* where each family sits on the head, in bare head widths (B) below the skull's top (dy: the design's contact point there),
   never lower than 4 % of B over the top of the eyes (eye) */
const HG_SEAT = { T: { dy: 0.3, eye: 0.05 }, C: { dy: 0.13, eye: 0.04 }, W: { dy: 0.2, eye: 0.04 }, V: { dy: 0.19, eye: 0.04 } };
/* (v599) the fit update's head socket, for the designs that carry the kit's own anchor (D.fit: the eight crowns and six of
   the witch hats): the forehead point on the centre line 12 % of B over the top of the eyes (no lower than 22 % of B under
   the skull's top, so a crown's top always rises over the head), where the kit's anchor goes; then the art's own lower
   edge (D.fit.lo) is kept at least the family's 4 % (eye) over each fully open eye, all across that eye, and its middle
   no higher than 3 % of B under the skull's top (the head always meets the band or brim) */
const HG_SOCK = { eye: 0.12, cap: 0.22, top: 0.03 };
/* the catalogue (measured from the kit's sheets by tools/headgear-pack.py: there was no headgears.json): id, name, family,
   starting rank (r: ACC_R's index), the brief's description, the sheet and source rectangle [x, y, w, h], the contact
   point (anchor: fractions of that rectangle: the middle of the band / brim / brow at its bottom), its packed frame on the
   atlas, and its full span in bare head widths (wih: within the brief's range for its family; the Coco Crown 0.80).
   v599: the crown and witch-hat fit update (tools/headgear-fit/*.json, the kit's catalogue, matched by code: hg_rook is
   C01 and so on): every crown now ends at its front band and six witch hats (not Morgana's W05 or Belladonna's W07, kept
   as they were) at their finished brim, with nothing drawn under them. For those 14 the kit's rect, anchor and
   widthInHeads (and the hats' descriptions) are merged as they are: fit.rect and fit.anchor; src is that rectangle with
   its height trimmed to the art by the packer (the same width, so wih is the kit's), and anchor the kit's anchor moved
   with the trim (the same point on the sheet); fit.lo the art's lower edge across the frame (21 samples, fractions of
   src's height; -1: none) for the eye clearance */
const HG_ITEMS = [
  ['T01', 'Fern Tiara', 0, 'Two copper fronds meet at a round bead of apple-green glass.', 'tiaras', [20, 127, 407, 200], [0.499, 0.965], [12, 71, 232, 114], 0.68],
  ['T02', 'Clover Tiara', 1, 'Three heart-shaped peridot leaves sit between two curling gold stems.', 'tiaras', [455, 121, 422, 205], [0.5, 0.966], [268, 71, 232, 113], 0.72],
  ['T03', 'Nerissa Tiara', 2, 'A shell of mother-of-pearl rises between twin silver waves and two pearls.', 'tiaras', [891, 137, 436, 190], [0.498, 0.963], [524, 77, 232, 101], 0.7],
  ['T04', 'Mariposa Tiara', 2, 'Four lilac and sky-blue butterfly wings fold around an amethyst.', 'tiaras', [1338, 97, 427, 236], [0.5, 0.928], [780, 64, 232, 128], 0.74],
  ['T05', 'Opal Tiara', 3, 'Silver loops cradle a milky oval opal with a small lily finial above it.', 'tiaras', [10, 530, 427, 266], [0.499, 0.974], [1036, 55, 232, 145], 0.7],
  ['T06', 'Briar Tiara', 3, 'Interlaced crimson thorns rise to two sharp side peaks. A garnet points down the brow.', 'tiaras', [447, 477, 437, 333], [0.5, 0.979], [1292, 39, 232, 177], 0.75],
  ['T07', 'Isolde Tiara', 4, 'Five blue crystal blades fan out from a snowflake set in white mythril.', 'tiaras', [899, 495, 419, 275], [0.5, 0.975], [1548, 52, 232, 152], 0.72],
  ['T08', 'Amora Tiara', 5, 'Pink and ivory wings frame a gold-set heart. A second tiny heart hangs beneath it.', 'tiaras', [1335, 481, 436, 329], [0.499, 0.979], [1804, 40, 232, 175], 0.77],
  ['C01', 'Rook Crown', 0, 'Three flared gold points frame a shield-shaped ruby above a red enamel band with twin studs.', 'extra-crown-red-shield-1494x1052', [122, 95, 1247, 824], [0.5, 0.737], [12, 307, 232, 153], 0.76, { kit: 'hg_rook', rect: [4, 114, 437, 284], anchor: [0.5, 0.741], lo: [0.388, 0.977, 0.977, 0.951, 0.932, 0.917, 0.907, 0.898, 0.892, 0.888, 0.887, 0.89, 0.893, 0.899, 0.908, 0.92, 0.936, 0.956, 0.977, 0.976, 0.388] }],   // v601: the fitting room's design, from its own picture (tools/headgear-fit/v601-extra.json)
  ['C02', 'Coco Crown', 1, 'Five tall gold points with round tips frame a blue diamond and twin red rubies.', 'crowns', [451, 79, 430, 318], [0.5, 0.7473], [268, 298, 232, 172], 0.8, { kit: 'hg_coco', rect: [451, 55, 430, 342], anchor: [0.5, 0.765], lo: [0.415, 0.969, 0.981, 0.956, 0.937, 0.918, 0.906, 0.896, 0.89, 0.884, 0.881, 0.884, 0.89, 0.896, 0.906, 0.918, 0.937, 0.962, 0.981, 0.531, 0.421] }],
  ['C03', 'Oakheart Crown', 2, 'A ring of broad jade leaves grows from a twisted branch clasped by two acorns.', 'crowns', [890, 108, 438, 288], [0.5, 0.7229], [524, 307, 232, 153], 0.75, { kit: 'hg_oakheart', rect: [890, 83, 438, 313], anchor: [0.5, 0.745], lo: [0.684, 0.976, 0.979, 0.955, 0.934, 0.913, 0.899, 0.889, 0.885, 0.878, 0.875, 0.878, 0.882, 0.889, 0.899, 0.917, 0.934, 0.958, 0.979, 0.969, 0.688] }],
  ['C04', 'Sapphire Crown', 2, 'A tall silver lily and two cobalt petals rise over a square sapphire.', 'crowns', [1332, 83, 441, 314], [0.5, 0.7397], [780, 301, 232, 165], 0.76, { kit: 'hg_sapphire', rect: [1332, 55, 441, 342], anchor: [0.5, 0.761], lo: [0.611, 0.678, 0.984, 0.971, 0.946, 0.927, 0.911, 0.901, 0.895, 0.889, 0.885, 0.889, 0.892, 0.898, 0.908, 0.924, 0.939, 0.962, 0.981, 0.656, 0.602] }],
  ['C05', 'Imperial Crown', 3, 'Gold arches meet over red velvet, with a round finial and a spotted ermine rim.', 'crowns', [8, 487, 428, 373], [0.5, 0.7676], [1036, 283, 232, 202], 0.76, { kit: 'hg_imperial', rect: [8, 473, 428, 387], anchor: [0.5, 0.776], lo: [0.609, 0.976, 0.981, 0.965, 0.941, 0.922, 0.909, 0.898, 0.89, 0.885, 0.885, 0.885, 0.89, 0.898, 0.906, 0.925, 0.941, 0.968, 0.981, 0.976, 0.601] }],
  ['C06', 'Ember Crown', 3, 'A bright orange fault runs through black basalt spires above a fire opal.', 'crowns', [446, 523, 436, 339], [0.5, 0.7593], [1292, 294, 232, 180], 0.78, { kit: 'hg_ember', rect: [446, 486, 436, 376], anchor: [0.5, 0.783], lo: [0.687, 0.985, 0.985, 0.962, 0.941, 0.923, 0.912, 0.903, 0.894, 0.891, 0.888, 0.891, 0.894, 0.903, 0.912, 0.923, 0.941, 0.965, 0.985, 0.985, 0.684] }],
  ['C07', 'Solstice Crown', 4, 'Seven gold rays spread from a honey-coloured sun disc above a red enamel band.', 'crowns', [889, 509, 440, 352], [0.5, 0.7777], [1548, 291, 232, 186], 0.83, { kit: 'hg_solstice', rect: [889, 483, 440, 378], anchor: [0.5, 0.793], lo: [0.682, 0.98, 0.983, 0.963, 0.94, 0.923, 0.912, 0.903, 0.898, 0.895, 0.892, 0.895, 0.901, 0.906, 0.918, 0.929, 0.946, 0.969, 0.986, 0.977, 0.685] }],
  ['C08', 'Cassiopeia Crown', 5, 'Three indigo spires rise over a violet sky. A gold star fills the centre diamond.', 'crowns', [1333, 480, 439, 383], [0.5, 0.7918], [1804, 283, 232, 202], 0.82, { kit: 'hg_cassiopeia', rect: [1333, 454, 439, 409], anchor: [0.5, 0.805], lo: [0.762, 0.982, 0.984, 0.966, 0.95, 0.935, 0.924, 0.916, 0.909, 0.906, 0.937, 0.906, 0.909, 0.916, 0.924, 0.935, 0.95, 0.969, 0.984, 0.979, 0.762] }],
  ['W01', 'Hazel\u2019s Hat', 0, 'A folded plum felt hat with a square brass buckle and a soft, gently arched brim.', 'witch-hats', [13, 54, 422, 340], [0.5, 0.85], [12, 546, 232, 187], 1.07, { kit: 'hg_hazel', rect: [13, 54, 422, 340], anchor: [0.5, 0.85], lo: [0.935, 0.962, 0.976, 0.982, 0.985, 0.982, 0.979, 0.971, 0.959, 0.95, 0.944, 0.944, 0.95, 0.962, 0.971, 0.976, 0.976, 0.976, 0.971, 0.959, 0.932] }],
  ['W02', 'Harvest Hat', 1, 'An orange spiral curls over a leafy pumpkin clasp. Honey-coloured stitches follow the waves of the berry brim.', 'witch-hats', [454, 47, 421, 354], [0.5, 0.858], [268, 542, 232, 195], 1.09, { kit: 'hg_harvest', rect: [454, 47, 421, 354], anchor: [0.5, 0.858], lo: [0.91, 0.944, 0.955, 0.955, 0.949, 0.938, 0.938, 0.96, 0.977, 0.986, 0.986, 0.98, 0.963, 0.938, 0.918, 0.921, 0.938, 0.944, 0.944, 0.932, 0.898] }],
  ['W03', 'Toadstool Hat', 2, 'A honey-gold bow and cream spots dress a scarlet mushroom cap with a scalloped hem.', 'witch-hats', [894, 52, 426, 343], [0.5, 0.86], [524, 546, 232, 187], 1.09, { kit: 'hg_toadstool', rect: [894, 52, 426, 343], anchor: [0.5, 0.86], lo: [0.918, 0.945, 0.945, 0.933, 0.945, 0.977, 0.98, 0.977, 0.948, 0.959, 0.983, 0.985, 0.974, 0.942, 0.971, 0.971, 0.959, 0.924, 0.942, 0.942, 0.918] }],
  ['W04', 'Blue Quill Hat', 2, 'An ivory quill rises from a sapphire brooch above a smooth cobalt brim with continuous silver piping.', 'blue-quill-large-1448x1086', [23, 0, 1403, 1086], [0.5, 0.8875], [780, 550, 232, 180], 1.11, { kit: 'hg_blue_quill', rect: [1341, 43, 426, 362], anchor: [0.5, 0.853], lo: [0.866, 0.901, 0.912, 0.913, 0.92, 0.934, 0.952, 0.969, 0.982, 0.988, 0.988, 0.987, 0.982, 0.968, 0.949, 0.931, 0.918, 0.913, 0.91, 0.898, 0.864] }],   // v601: the fitting room's design, from its own picture (tools/headgear-fit/v601-extra.json)
  ['W05', 'Morgana\u2019s Hat', 3, 'A tall black velvet tip twists twice above a ruby buckle and upturned brocade brim.', 'witch-hats', [0, 447, 448, 397], [0.499, 0.972], [1036, 537, 232, 206], 1.12],
  ['W06', 'Mintleaf Hat', 3, 'A round potion bottle hangs beside mint leaves above a broad, gold-edged teal brim.', 'witch-hats', [454, 507, 422, 312], [0.5, 0.839], [1292, 554, 232, 172], 1.11, { kit: 'hg_mintleaf', rect: [454, 507, 422, 312], anchor: [0.5, 0.839], lo: [0.792, 0.853, 0.878, 0.888, 0.894, 0.907, 0.929, 0.952, 0.968, 0.974, 0.978, 0.974, 0.968, 0.955, 0.933, 0.904, 0.885, 0.872, 0.862, 0.837, 0.779] }],
  ['W07', 'Belladonna\u2019s Hat', 4, 'A velvet rose sits over a draped gold chain and a scalloped bat-wing brim.', 'witch-hats', [880, 472, 454, 381], [0.496, 0.982], [1548, 542, 232, 195], 1.12],
  ['W08', 'Selene\u2019s Hat', 5, 'A star hangs from the tip of an indigo cap. A gold crescent clasps a sweeping brim painted with a violet starfield.', 'witch-hats', [1344, 492, 419, 342], [0.5, 0.85], [1804, 545, 232, 189], 1.13, { kit: 'hg_selene', rect: [1344, 492, 419, 342], anchor: [0.5, 0.85], lo: [0.901, 0.942, 0.965, 0.977, 0.982, 0.985, 0.985, 0.982, 0.974, 0.965, 0.95, 0.933, 0.912, 0.886, 0.854, 0.827, 0.807, 0.792, 0.801, 0.833, 0.836] }],
  ['V01', 'Scout\u2019s Helm', 0, 'Short ivory horns emerge from a stitched leather cap with crossed copper-studded straps.', 'viking-helms', [38, 98, 375, 285], [0.499, 0.856], [12, 808, 232, 176], 0.96],
  ['V02', 'Fjord Helm', 1, 'Weathered ivory horns sweep upwards from a hammered steel dome with a brass spine.', 'viking-helms', [436, 35, 454, 348], [0.499, 0.899], [268, 807, 232, 178], 1.08],
  ['V03', 'Taurus Helm', 2, 'Two thick golden bull horns curve over a riveted bronze dome and short central stud.', 'viking-helms', [887, 46, 444, 337], [0.498, 0.896], [524, 808, 232, 176], 1.08],
  ['V04', 'Mariner\u2019s Helm', 2, 'Green sea-glass horns frame a compass rose on a navy cap edged in braided rope.', 'viking-helms', [1328, 98, 446, 285], [0.502, 0.888], [780, 822, 232, 148], 1.04],
  ['V05', 'Berserker Helm', 3, 'Heavy ram curls flank a red cap with amber studs and a cream fur lining.', 'viking-helms', [1, 520, 446, 303], [0.498, 0.815], [1036, 817, 232, 158], 1.1],
  ['V06', 'Glacier Helm', 3, 'Faceted ice horns rise from a silver snowflake plate and a white fur rim.', 'viking-helms', [449, 466, 430, 367], [0.501, 0.872], [1292, 797, 232, 198], 1.06],
  ['V07', 'Loki\u2019s Horns', 4, 'Two tall black crescents curve inwards over a low obsidian band veined with gold.', 'viking-helms', [904, 461, 410, 372], [0.499, 0.879], [1548, 791, 232, 210], 1.0],
  ['V08', 'Thor\u2019s Helm', 5, 'Twin golden lightning bolts form the horns above a winged gunmetal brow plate.', 'viking-helms', [1333, 452, 438, 381], [0.5, 0.942], [1804, 795, 232, 202], 1.16],
].map(([id, name, r, desc, sheet, src, anchor, frame, wih, fit]) => ({ id, fam: id[0], name, r, desc, sheet: sheet + '.png', src, anchor, frame, wih, fit: fit || null }));
/* (v599) the art's lower edge at u (0..1 across the frame), as a fraction of its height (-1: no art there) */
function hgLowAt(D, u) {
  const L = D.lo || (D.fit && D.fit.lo);   // (v603: the forty carry their own, D.lo) if (!L || !(u >= 0 && u <= 1)) return -1;
  const n = L.length - 1, i = Math.min(n - 1, Math.floor(u * n)), a = L[i], b = L[i + 1]; if (a < 0 || b < 0) return Math.max(a, b);
  return a + (b - a) * (u * n - i);
}
const HG_BY_ID = Object.fromEntries(HG_ITEMS.map(D => [D.id, D]));
// by rank, by family: the designs that start at that rank (Rare and Epic: two a family; the others one)
const HG_RANK = ACC_R.map((R, r) => Object.fromEntries(HG_FAMS.map(F => [F, HG_ITEMS.filter(D => D.r === r && D.fam === F).map(D => D.id)])));
const HG_ATLAS_W = 2048, HG_ATLAS_H = 1024;
const HG_ATLAS_V = 601;   // (the atlas's cache key: v599 the crown and witch-hat fit update; v601 the Rook Crown and Blue Quill Hat redrawn)
const HG_DEFAULT = 'C02';   // (the slot's own icon, where no piece is meant: the Coco Crown)
/* a stable 32-bit hash of an item's id (FNV-1a) */
function hgHash(u) { let h = 0x811c9dc5; const s = String(u || ''); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
/* the design for an item of rank r with id u: the family from the hash's low bits (equal odds), then one of that family's
   designs at that rank from the next bits (an even split where it has two) */
function hgPick(r, u) {
  const rr = clamp(Math.round(+r || 0), 0, ACC_R.length - 1), h = hgHash(u), F = HG_FAMS[h % 4], L = HG_RANK[rr][F];
  return L[((h >>> 2) % L.length)];
}
/* a legacy Necklace's design (no a.hg yet): the Epic Opal Necklace is the Opal Tiara; any other, a design of its rank from its id */
function hgLegacy(a) {
  if (a.r === 3 && !a.sp && ACC_MAT[3][(a.nm | 0) % 3] === 'Opal') return 'T05';
  return hgPick(a.r, a.u);
}
const hgIs = a => !!(a && a.t === 'necklace');
/* the design an item shows: its own, kept on it (or, for an item not migrated yet, the one it will get) */
function hgDesignId(a) { if (!hgIs(a)) return null; return HG_BY_ID[a.hg] ? a.hg : hgLegacy(a); }
/* (v603) a design id this build does not know but a later one may (an expansion's): kept on the item as it is, on disk and
   through every load, and shown meanwhile as the piece's legacy design (hgDesignId: a design of its rank from its id) */
const hgKeepId = id => typeof id === 'string' && !HG_BY_ID[id] && /^[A-Za-z][A-Za-z0-9_-]{1,47}$/.test(id);
const hgUnknown = a => !!(hgIs(a) && hgKeepId(a.hg));
const hgDesign = a => HG_BY_ID[hgDesignId(a)] || null;
/* ---- the save ----
   Once per save, on the copy sanitize builds (never the raw save): every Headgear (saved as a 'necklace') without a known
   design gets its design; the converted list is checked (the same items, ids and order, every one with a design) before
   it replaces the old one, which is otherwise kept as it was (its designs then still resolve the same way at runtime).
   Running it again changes nothing. Returns the number of items it gave a design */
function migrateHeadgear(s) {
  if (!s || !Array.isArray(s.accs)) return 0;
  let n = 0;
  // (v603: a later version's design id is kept as it is, never replaced)
  const next = s.accs.map(a => { if (!hgIs(a) || HG_BY_ID[a.hg] || hgKeepId(a.hg)) return a; n++; return Object.assign({}, a, { hg: hgLegacy(a) }); });
  const ok = next.length === s.accs.length && next.every((a, i) => a.u === s.accs[i].u && a.t === s.accs[i].t && a.r === s.accs[i].r && (!hgIs(a) || !!HG_BY_ID[a.hg] || hgKeepId(a.hg)));
  if (ok) { s.accs = next; s.hgV = HG_V; return n; }
  return 0;
}
/* ---- names and pictures ---- */
const hgName = a => { const D = hgDesign(a); return D ? D.name : 'Headgear'; };
/* the design's picture, as a data URL cut from the atlas (made once a design and kept): the inventory, the details, the
   slot, the Tower's floor and a page's pet picture all use it */
const HG_ICONS = new Map();
function hgIconURL(id) {
  const D = HG_BY_ID[id], im = D ? hgImg(D) : null; if (!D || !im) { if (D) hgWant(D, true); else HG_ATLAS.want(); return ''; }   // (v603: the forty from their family's texture)
  const hit = HG_ICONS.get(id); if (hit) return hit;
  const f = D.frame, sc = hgScale(D), cv = document.createElement('canvas'); cv.width = f[2]; cv.height = f[3];
  const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(im, f[0] * sc, f[1] * sc, f[2] * sc, f[3] * sc, 0, 0, f[2], f[3]);
  let url = ''; try { url = cv.toDataURL('image/png'); } catch (e) { url = ''; } cv.width = cv.height = 0;
  if (url) HG_ICONS.set(id, url); return url;
}
/* the item's picture for the inventory (an SVG, so it sizes as every accessory picture does): the design, fitted in the
   64-unit square and centred; until the atlas has loaded, a soft silhouette of its family (filled in by hgFillIcons) */
function hgSVG(id, cls, r) {
  const D = HG_BY_ID[id] || HG_BY_ID[HG_DEFAULT], u = hgIconURL(D.id), f = D.frame, s = 60 / Math.max(f[2], f[3]), w = f[2] * s, h = f[3] * s, R = ACC_R[clamp(r | 0, 0, ACC_R.length - 1)];
  const halo = r >= 4 ? `<circle cx="32" cy="32" r="31" fill="${R.c}" opacity=".18"/>` : '';
  const art = u ? `<image href="${u}" x="${(64 - w) / 2}" y="${(64 - h) / 2}" width="${w}" height="${h}" preserveAspectRatio="none"/>` : `<path d="M10 46L8 22L20 32L32 14L44 32L56 22L54 46Z" fill="rgba(255,255,255,.16)" stroke="rgba(255,255,255,.42)" stroke-width="2.4" stroke-linejoin="round"/>`;
  return `<svg class="accsvg hgsvg${cls ? ' ' + cls : ''}" viewBox="0 0 64 64" aria-hidden="true"${u ? '' : ` data-hg-ico="${D.id}"`}>${halo}${art}</svg>`;
}
/* pictures that were waiting for the atlas, filled in once it is ready */
function hgFillIcons(root) { (root || document).querySelectorAll('svg[data-hg-ico]').forEach(el => { const tmp = document.createElement('div'); tmp.innerHTML = hgSVG(el.dataset.hgIco, el.getAttribute('class').replace(/\b(accsvg|hgsvg)\b/g, '').trim()); const n = tmp.firstChild; if (n && !n.hasAttribute('data-hg-ico')) el.replaceWith(n); }); }
/* ---- what a pet wears, for the renderers: by its form (the object formOf gives), kept until the gear changes ---- */
let HG_GEN = 1;
const HG_FC = new WeakMap();
// the try-on preview: a form shown with another design (or none: id null) without wearing it; nothing else changes
let HG_PREV = null;
function hgTouch() { HG_GEN++; if (typeof hg40Preload === 'function') hg40Preload(); }
function hgPreview(f, id) { const was = HG_PREV ? HG_PREV.f + '|' + HG_PREV.id : ''; HG_PREV = f ? { f, id: id || null } : null; if ((HG_PREV ? HG_PREV.f + '|' + HG_PREV.id : '') !== was) hgTouch(); }
function hgItemOf(p) {
  const u = p && p.acc && p.acc.necklace; if (!u || typeof st === 'undefined' || !st || !Array.isArray(st.accs)) return null;
  return st.accs.find(a => a.u === u && a.t === 'necklace') || null;
}
function hgOfForm(f) {
  if (!f || typeof st === 'undefined' || !st) return null;
  if (HG_PREV && HG_PREV.f === f) { const D = HG_PREV.id ? HG_BY_ID[HG_PREV.id] : null; if (D) hgWant(D); return D; }
  // (kept until the gear changes: the same generation, house, bag, and the same piece on the same pet, whatever changed it)
  const e = HG_FC.get(f); if (e && e.g === HG_GEN && e.s === st && e.n === st.accs && (e.p ? e.p.acc && e.p.acc.necklace === e.u && formOf(e.p) === f : true)) return e.d;
  let d = null, who = null;
  if (formOf(st) === f) who = st;
  else for (const p of st.others || []) if (formOf(p) === f) { who = p; break; }
  if (who) d = hgDesign(hgItemOf(who));
  HG_FC.set(f, { g: HG_GEN, s: st, n: st.accs, p: who, u: who && who.acc ? who.acc.necklace : null, d });
  if (d) { hgWant(d); if (d.tex) hg40Preload(); }   // (v603: its texture; the team's families on the GPU ahead)
  return d;
}

/* ---- the atlas: one picture, loaded once when first needed ----
   On the website it sits beside the page (headgear/headgear-atlas.webp, copied from assets/headgear by build.py --web); a
   test build at the repo's root finds assets/headgear/. WebP first, the PNG if the browser cannot decode WebP. The picture
   is a power of two (2048 x 1024), so the GPU mip-maps it as it is */
const HG_ATLAS = (() => {
  let img = null, state = 0, gen = 0; const ready = [];
  const web = (() => { try { return /github\.io$/.test(location.hostname); } catch (e) { return false; } })();
  const cands = () => (web ? ['headgear/'] : ['headgear/', 'assets/headgear/']).flatMap(d => [`${d}headgear-atlas.webp?v=${HG_ATLAS_V}`, `${d}headgear-atlas.png?v=${HG_ATLAS_V}`]);
  function want() {
    if (state) return; state = 1;
    (async () => { for (const u of cands()) { const im = await new Promise(r => { const i = new Image(); i.decoding = 'async'; const to = setTimeout(() => r(null), 8000);
        i.onload = () => { clearTimeout(to); (i.decode ? Promise.race([i.decode().catch(() => {}), new Promise(q => setTimeout(q, 2500))]) : Promise.resolve()).then(() => r(i.naturalWidth > 0 ? i : null)); };
        i.onerror = () => { clearTimeout(to); r(null); }; i.src = u; });
      if (im) { img = im; state = 2; gen++; hgTouch(); ready.splice(0).forEach(f => { try { f(); } catch (e) {} }); try { if (typeof document !== 'undefined') hgFillIcons(document); } catch (e) {} return; } }
      state = 3; })();
  }
  return { want, onReady(f) { if (state === 2) f(); else { ready.push(f); want(); } }, get img() { return state === 2 ? img : null; }, get scale() { return state === 2 ? img.naturalWidth / HG_ATLAS_W : 1; }, get state() { return state; }, get gen() { return gen; } };
})();

/* ---- where it sits: the head's socket, from the pet's own body (petGeom: before ears, horns, wings, halo or gear) ----
   B, the bare head's width: twice the body outline's widest half across the head (ears and horns are not part of the
   outline); the socket's top: the skull's top on the centre line; eye: the top of the highest eye (fully open); eyes: each
   eye [x, y, r] (v599: fully open, as drawn: a high-quality pet's eyes are 12 % bigger, hqBigEyes). In the rig's units
   (sc: the rig's scale). Kept per form */
const HG_ANCH = new WeakMap();
function hgAnchor(f, sc) {
  sc = sc || 1; let A = HG_ANCH.get(f); if (A && A.sc === sc) return A;
  const g = petGeom(f), lo = g.blob ? 0.45 : Math.max(0.3, g.fh - g.hb * 0.6);
  let hw = 0; for (let fr = lo; fr <= 0.995; fr += 0.01) hw = Math.max(hw, g.halfW(fr));
  let eye = 1e9; (g.eyes || []).forEach(e => { eye = Math.min(eye, e[1] - e[2]); }); if (!(eye < 1e8)) eye = g.ey - g.er;
  const hq = typeof petHQ === 'function' && petHQ(f) ? 1.12 : 1, eyes = (g.eyes || []).map(e => [e[0] * sc, e[1] * sc, e[2] * hq * sc]);
  A = { sc, B: hw * 2 * sc, top: g.top * sc, eye: eye * sc, cx: 0, eyes: eyes.length ? eyes : [[0, eye * sc, 0]] };
  HG_ANCH.set(f, A); return A;
}
/* the design's place on that head: { x, y: its centre; w, h; ax, ay: the contact point (the socket); top: its highest point;
   low: its lowest point on the centre line } */
function hgPlace(D, A, out) {
  out = out || {}; if (!D || !A) return null;
  if (D.kit40) return hgPlace40(D, A, out);   // (v603: the forty, the kit's placeHeadgear with its eyeBands: 03b3b)
  const S = HG_SEAT[D.fam], B = A.B, w = B * D.wih, h = w * D.src[3] / D.src[2];
  let sy;
  if (D.fit) {   // (v599: the kit's anchor on the forehead socket, HG_SOCK)
    const x0 = A.cx - D.anchor[0] * w, ay = D.anchor[1] * h;
    sy = Math.min(A.eye - B * HG_SOCK.eye, A.top + B * HG_SOCK.cap);
    for (const e of A.eyes) {   // (the profile is piecewise linear: its highest value over the eye is at an end or a sample)
      const u0 = (e[0] - e[2] - x0) / w, u1 = (e[0] + e[2] - x0) / w, n = D.fit.lo.length - 1; let lo = Math.max(hgLowAt(D, u0), hgLowAt(D, u1));
      for (let k = Math.ceil(u0 * n); k <= u1 * n; k++) lo = Math.max(lo, hgLowAt(D, k / n));
      if (lo < 0) continue; const edge = sy - ay + lo * h, need = e[1] - e[2] - B * S.eye; if (edge > need) sy -= edge - need; }
    const lc = hgLowAt(D, D.anchor[0]), floor = A.top + B * HG_SOCK.top; let mid = sy - ay + lc * h; if (mid < floor) { sy += floor - mid; mid = floor; }
    out.low = mid;
  } else { sy = A.top + B * S.dy; const lim = A.eye - B * S.eye; if (sy > lim) sy = Math.max(A.top + B * 0.02, lim); out.low = sy; }
  out.ax = A.cx; out.ay = sy; out.w = w; out.h = h;
  out.x = A.cx + (0.5 - D.anchor[0]) * w; out.y = sy + (0.5 - D.anchor[1]) * h; out.top = sy - D.anchor[1] * h; out.r = 0;
  return out;
}
/* this frame's pose: the place, moved round the head with the turn (as the face slides: yaw), narrowing a little, nodding
   with the look (slide0: the caller's own slide of the face, the 2D turned drawing's); a witch hat's soft tip sways a few degrees and settles (none with reduced motion); metal stays still (v605: the forty by
   their kind, D.sway: 03b3b HG40_MO) */
const HG_RM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)'); } catch (e) { return null; } })();
function hgPose(D, A, yaw, t, look, out, slide0) {
  hgPlace(D, A, out); if (!out) return null;
  const y = clamp(yaw || 0, -0.62, 0.62), slide = slide0 != null ? slide0 : A.B * 0.5 * Math.sin(y * 0.62) * 0.9, nar = 0.86 + 0.14 * Math.cos(y);
  out.x = out.ax + (out.x - out.ax) * nar + slide; out.ax += slide; out.w *= nar;
  const ly = look ? look * 3 : 0; out.y += ly; out.ay += ly; out.top += ly; out.low += ly;
  const rm = HG_RM && HG_RM.matches;
  // (v603: and the forty's soft hats; v605: every soft one of the forty, by its kind: D.sway, 1 for the tall ones (the witch hats'
  // own amount, unchanged), 0.6 for the lower cloth ones; 03b3b HG40_MO. The 32 exactly as before: the witch hats 1, the others none)
  if ((D.fam === 'W' || D.soft) && !rm) { const r = (D.kit40 ? D.sway : 1) * (0.035 * Math.sin((t || 0) * 1.7) - y * 0.08); out.r = r;
    // (turned about the brim's contact point, not the picture's centre)
    const dx = out.x - out.ax, dy = out.y - out.ay, c = Math.cos(r), s = Math.sin(r); out.x = out.ax + c * dx - s * dy; out.y = out.ay + s * dx + c * dy; }
  return out;
}
/* the highest point it reaches over the pet, in the rig's units (for frames that must hold it whole) */
function hgTopOf(f, sc) { const D = hgOfForm(f); if (!D) return null; const P = hgPlace(D, hgAnchor(f, sc), {}); return P ? P.top : null; }
/* the Accessories preview's framing when the pet wears (or tries on) a headgear: { h, yb } for drawPetFull, or null to keep the
   usual frame (the whole pet with its wings). About 8 % of the height kept clear over the tips: first the pet is set lower
   (its feet to no lower than 93 % of the height), and only then made smaller */
function hgFrame(S, W, H) {
  if (!S || !S.form || !(S.bodyTop > 0)) return null;
  const top = hgTopOf(S.form, (S.rig && S.rig.armSc) || 1); if (top == null) return null;
  // (a Celestial six-star floats over its shadow by up to 0.275 of its size, drawPetFull's petFloatOf: counted in)
  const f = S.form, fl = f.x && f.x.gold && f.stage >= 7 && f.x.leg ? 0.275 / 1.02 : 0, a = fl - top / S.bodyTop, pad = H * 0.1;   // (8 % for movement, a little more for a hat's sway)
  let h = Math.min(H * 0.44, W * 0.3), yb = H * 0.84;
  if (yb - a * h >= pad) return { h, yb };
  yb = Math.min(H * 0.93, pad + a * h); if (yb - a * h >= pad) return { h, yb };
  return { h: (yb - pad) / a, yb };
}
/* Canvas2D, inside the caller's body transform (pet units * k): the piece from the atlas picture */
function hgDraw2D(c, im, D, Q, k, sc) {
  if (!im || !D || !Q) return; const f = D.frame, X = Q.x * k, Y = Q.y * k, W = Q.w * k, H = Q.h * k;
  if (Q.r) { c.save(); c.translate(X, Y); c.rotate(Q.r); c.drawImage(im, f[0] * sc, f[1] * sc, f[2] * sc, f[3] * sc, -W / 2, -H / 2, W, H); c.restore(); }
  else c.drawImage(im, f[0] * sc, f[1] * sc, f[2] * sc, f[3] * sc, X - W / 2, Y - H / 2, W, H);
}
/* ---- the development fixture: every design selectable, without touching anyone's bag ----
   Developer tools > Headgear gallery turns it on for this session only (never
   saved): the Headgears tab then shows all 32 designs (v603: all 72, HG_ALL) (their own starting rank), and tapping one tries it on the pet in
   the preview, as any piece is tried on; nothing is given, worn or saved */
let HG_DEV = false;
function hgDevSet(on) { HG_DEV = !!on; return HG_DEV; }
if (typeof self !== 'undefined') self.HEADGEAR = { V: HG_V, ITEMS: HG_ITEMS, BY_ID: HG_BY_ID, RANK: HG_RANK, FAMS: HG_FAMS, SEAT: HG_SEAT, SOCK: HG_SOCK, lowAt: hgLowAt, keepId: hgKeepId, unknown: hgUnknown, ATLAS_V: HG_ATLAS_V, hash: hgHash, pick: hgPick, legacy: hgLegacy, designId: hgDesignId, design: hgDesign, name: hgName, migrate: migrateHeadgear, itemOf: hgItemOf, ofForm: hgOfForm, preview: hgPreview, anchor: hgAnchor, place: hgPlace, pose: hgPose, topOf: hgTopOf, frame: hgFrame, ATLAS: HG_ATLAS, iconURL: hgIconURL, svg: hgSVG, dev: hgDevSet, get devOn() { return HG_DEV; }, get gen() { return HG_GEN; } };
