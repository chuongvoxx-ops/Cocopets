/* ---------- (v596 AW) Wraparound armour: the thirty outfits of five families, for normal play in the Armour slot ----------
   The kit's v3 catalogue (armour-30.json: ids, names, starting ranks, roles, materials, the suggested headgear, the measured
   source rectangles and fit numbers) and its five family sheets, packed by tools/armour30-pack.py into one 1024 x 1024
   texture a family (assets/armour/wrap-<family>.webp, half-size PNG fallback; a power of two, so it mip-maps; 18 px
   between sprites). A worn piece is one item with three sprites: the whole chest wrap (one curved piece across the full
   width of the belly, short in the middle under the smile, its long sides rising round the flanks just inside the upper
   arms) and a cap over each upper arm, where the pet's own gold guards sit; its bonus counts once (03b2 armStats).
   Its rank is the accessory rank (Common..Mythic), its bonus one Armour roll of its role through the live Aegis (defence),
   Seraph (max HP) or Astraea (half of each) maths. The definitions join ARM_BY_ID by id, never over the three test pieces.
   A new piece's design: its accessory rank rolled first, then one of that rank's five designs, uniformly (arm30Pick).
   The fit (the kit's ArmourLayers.js, merged): per pet shape, from its own bare body (petGeom), the chest socket { x, y,
   w, h, sideRoom }: x on the midline, y the middle of the clear band from the open mouth to the top of the feet, w the bare
   torso's full width across that band, h the band, sideRoom how high the sides may rise above the hem (to just under the
   caps, never over the eyes); the wrap's height min(w x heightPerWidth, sideRoom, h / centreDepth) with its hem held at
   y + h/2. Each cap: its own socket { x, y, size } at the gold guard's place on its arm (or where it would be), moved with
   that arm's own pose every frame, never scaled from the chest. Laid by PetGL (02h, three quads from one texture inside
   the whole-pet transform) or by the Tower's 2D rig (12-arcade) where the GPU did not draw the pet. ---------- */
const ARM30_V = 596;   // (the atlases' cache key)
const ARM30_FAMS = { witch: { label: 'Witch outfits', key: 'W' }, barbarian: { label: 'Barbarian outfits', key: 'B' }, robe: { label: 'Light robes', key: 'R' }, plate: { label: 'Knight plate', key: 'K' }, dragon: { label: 'Dragon scales', key: 'D' } };
const ARM30_FAM_ORDER = ['witch', 'barbarian', 'robe', 'plate', 'dragon'];
const ARM30_TEX = 1024;   // (each family's packed texture: 1024 x 1024)
const ARM30_ROLE = { defence: { name: 'Defence', pref: 'defence', model: 'Aegis' }, maxHp: { name: 'Max HP', pref: 'maxHp', model: 'Seraph' }, split: { name: 'Split', pref: 'split', model: 'Astraea' } };
/* [id, code, family, name, starting rank (ACC_R index), role, materials, description, suggested headgear,
    kit source rectangles [chest, left, right] (x, y, w, h: the sizes and aspects the fit uses),
    packed rectangles on the family texture [chest, left, right], fit [centreDepth, heightPerWidth, shoulderScale]] */
const ARM30_ITEMS = [
  ["armour_hazel", "W01", "witch", "Hazel\u2019s Cape", 0, "maxHp", ["Velvet", "linen", "brass"], "A linen collar and square buckle fasten a brown bow over plum velvet.", "Hazel\u2019s Hat", [[293, 12, 1006, 299], [46, 61, 199, 202], [1347, 61, 199, 201]], [[18, 18, 520, 155], [559, 18, 103, 104], [714, 18, 103, 104]], [0.533, 0.336, 0.96]],
  ["armour_harvest", "W02", "witch", "Harvest Dress", 1, "split", ["Satin", "enamel"], "A pumpkin clasp pins striped sleeves to a double frill of orange and plum.", "Harvest Hat", [[293, 323, 1007, 294], [38, 363, 215, 215], [1340, 363, 214, 215]], [[18, 191, 521, 152], [869, 18, 111, 111], [559, 147, 111, 111]], [0.593, 0.338, 1]],
  ["armour_toadstool", "W03", "witch", "Toadstool Frock", 2, "defence", ["Silk", "cotton"], "Scarlet puff sleeves, cream spots and a honey-gold bow echo a mushroom cap.", "Toadstool Hat", [[290, 629, 1012, 275], [37, 665, 216, 203], [1339, 665, 216, 203]], [[18, 361, 523, 142], [714, 147, 112, 105], [869, 147, 112, 105]], [0.561, 0.333, 1]],
  ["armour_morgana", "W04", "witch", "Morgana\u2019s Mantle", 3, "split", ["Velvet", "lace", "ruby"], "A square ruby holds a fan of black lace beneath sharp violet lapels.", "Morgana\u2019s Hat", [[294, 916, 1004, 266], [31, 955, 228, 188], [1332, 955, 230, 189]], [[18, 521, 519, 137], [559, 276, 118, 97], [714, 276, 119, 98]], [0.591, 0.34, 1.03]],
  ["armour_belladonna", "W05", "witch", "Belladonna\u2019s Lace", 4, "maxHp", ["Velvet", "gold"], "A red rose and draped chains sit between scalloped bat wings.", "Belladonna\u2019s Hat", [[294, 1194, 1004, 264], [27, 1233, 236, 187], [1328, 1233, 237, 187]], [[18, 676, 519, 136], [869, 276, 122, 97], [559, 405, 123, 97]], [0.663, 0.32, 1.06]],
  ["armour_selene", "W06", "witch", "Selene\u2019s Gown", 5, "defence", ["Silk", "gold"], "A crescent cradles a star over layers of indigo silk painted like the night sky.", "Selene\u2019s Hat", [[291, 1470, 1010, 270], [12, 1499, 266, 212], [1314, 1499, 265, 212]], [[18, 830, 522, 140], [714, 405, 137, 110], [869, 405, 137, 110]], [0.675, 0.328, 1.05]],
  ["armour_hunter", "B01", "barbarian", "Hunter\u2019s Hide", 0, "defence", ["Hide", "copper"], "Crossed leather straps and a copper disk fasten a short tawny pelt.", "Scout\u2019s Helm", [[241, 12, 1015, 305], [12, 61, 213, 208], [1271, 60, 214, 209]], [[18, 18, 534, 160], [574, 18, 112, 109], [705, 18, 113, 110]], [0.542, 0.34, 0.96]],
  ["armour_boar", "B02", "barbarian", "Boarhide Vest", 1, "maxHp", ["Hide", "tusk", "peridot"], "Curved tusks frame an olive stone on knotted green hide.", "Taurus Helm", [[237, 329, 1022, 301], [13, 363, 211, 234], [1273, 363, 211, 234]], [[18, 196, 538, 158], [836, 18, 111, 123], [574, 161, 111, 123]], [0.543, 0.337, 1]],
  ["armour_wolf", "B03", "barbarian", "Frostwolf Pelt", 2, "split", ["Fur", "wool", "silver"], "White fur sits above a blue woven edge and a silver knot brooch.", "Glacier Helm", [[238, 642, 1021, 295], [13, 671, 212, 237], [1272, 671, 213, 237]], [[18, 372, 537, 155], [705, 161, 112, 125], [836, 161, 112, 125]], [0.598, 0.336, 1.03]],
  ["armour_tiger", "B04", "barbarian", "Tiger Mantle", 3, "defence", ["Fur", "gold", "leather"], "Three pale claws hang from a red sash across striped fur.", "Fjord Helm", [[240, 949, 1017, 275], [14, 978, 210, 217], [1274, 979, 209, 216]], [[18, 545, 535, 145], [574, 304, 111, 114], [705, 304, 110, 114]], [0.633, 0.328, 0.99]],
  ["armour_chieftain", "B05", "barbarian", "Chieftain\u2019s Hide", 4, "split", ["Bronze", "fur", "leather"], "Spiral horns flank a bronze ram seal on layered oxblood leather.", "Berserker Helm", [[239, 1236, 1019, 254], [14, 1246, 210, 235], [1273, 1246, 211, 234]], [[18, 708, 536, 134], [836, 304, 111, 124], [574, 447, 111, 123]], [0.662, 0.329, 1.04]],
  ["armour_thor", "B06", "barbarian", "Thor\u2019s War Furs", 5, "maxHp", ["Fur", "steel", "gold"], "A gold bolt splits a charcoal fur collar above a jagged battlecloth.", "Thor\u2019s Helm", [[240, 1502, 1017, 278], [17, 1523, 204, 237], [1276, 1524, 204, 235]], [[18, 860, 535, 146], [705, 447, 107, 125], [836, 447, 107, 124]], [0.594, 0.332, 1.02]],
  ["armour_willow", "R01", "robe", "Willow Robe", 0, "split", ["Linen", "wood"], "Sage ties and carved wood secure an ivory linen wrap.", "Fern Tiara", [[238, 12, 1010, 278], [28, 55, 177, 193], [1281, 55, 178, 193]], [[18, 18, 569, 157], [612, 18, 100, 109], [747, 18, 100, 109]], [0.454, 0.341, 1.03]],
  ["armour_seafoam", "R02", "robe", "Seafoam Robe", 1, "defence", ["Chiffon", "pearl"], "A pearl rests in a peach shell over wave-shaped blue chiffon.", "Nerissa Tiara", [[238, 302, 1011, 273], [15, 348, 202, 181], [1269, 348, 202, 181]], [[18, 193, 570, 154], [882, 18, 114, 102], [612, 157, 114, 102]], [0.55, 0.34, 1.05]],
  ["armour_sakura", "R03", "robe", "Sakura Robe", 2, "maxHp", ["Silk", "satin"], "Cherry blossoms spill from a bright pink sash onto pale silk sleeves.", "Mariposa Tiara", [[235, 587, 1016, 288], [20, 624, 193, 214], [1273, 624, 193, 214]], [[18, 365, 572, 162], [747, 157, 109, 121], [882, 157, 109, 121]], [0.612, 0.332, 1.06]],
  ["armour_jade_crane", "R04", "robe", "Jade Crane Robe", 3, "maxHp", ["Silk", "jade", "gold"], "Gold clouds curl across jade sleeves beside a knotted pendant.", "Opal Tiara", [[235, 887, 1016, 260], [18, 918, 196, 198], [1271, 918, 197, 198]], [[18, 545, 572, 146], [612, 296, 110, 112], [747, 296, 111, 112]], [0.554, 0.339, 1.03]],
  ["armour_dawn", "R05", "robe", "Dawn Vestments", 4, "defence", ["Silk", "gold"], "A rising sun clasps white pleats with sky-blue lining and gold cuffs.", "Solstice Crown", [[232, 1159, 1022, 242], [12, 1189, 208, 183], [1266, 1189, 207, 183]], [[18, 709, 576, 136], [882, 296, 117, 103], [612, 435, 117, 103]], [0.698, 0.328, 1.04]],
  ["armour_amora", "R06", "robe", "Amora\u2019s Grace", 5, "split", ["Satin", "crystal", "gold"], "A pink crystal heart gathers ivory satin and rose-tipped feather sleeves.", "Amora Tiara", [[233, 1413, 1020, 253], [20, 1444, 193, 192], [1273, 1443, 193, 193]], [[18, 863, 575, 143], [747, 435, 109, 108], [882, 435, 109, 109]], [0.581, 0.343, 1.06]],
  ["armour_squire", "K01", "plate", "Squire\u2019s Plate", 0, "defence", ["Steel", "leather", "brass"], "Two rows of brushed steel meet at a single square brass stud.", "Rook Crown", [[244, 12, 976, 264], [13, 44, 212, 201], [1239, 44, 212, 201]], [[18, 18, 559, 151], [602, 18, 121, 115], [742, 18, 121, 115]], [0.489, 0.34, 0.98]],
  ["armour_red_keep", "K02", "plate", "Keep Guard Plate", 1, "defence", ["Iron", "enamel", "silver"], "A red tower rises on a silver shield between riveted iron guards.", "Coco Crown", [[240, 288, 984, 265], [14, 313, 210, 216], [1240, 313, 209, 216]], [[18, 187, 563, 152], [882, 18, 120, 124], [602, 163, 120, 124]], [0.676, 0.322, 1]],
  ["armour_fleur", "K03", "plate", "Fleur-de-Lis Plate", 2, "split", ["Silver", "cobalt enamel", "gold"], "A golden lily stands against cobalt enamel and sweeping silver scrolls.", "Sapphire Crown", [[241, 565, 983, 260], [14, 602, 211, 187], [1239, 602, 211, 187]], [[18, 357, 563, 149], [742, 163, 121, 107], [882, 163, 121, 107]], [0.716, 0.318, 1.02]],
  ["armour_blackthorn", "K04", "plate", "Blackthorn Plate", 3, "maxHp", ["Black steel", "silver", "ruby"], "Silver thorns close around a teardrop ruby on pointed black steel.", "Briar Tiara", [[238, 837, 988, 242], [15, 848, 208, 221], [1240, 848, 209, 221]], [[18, 524, 566, 139], [602, 308, 119, 127], [742, 308, 120, 127]], [0.723, 0.328, 1.07]],
  ["armour_valkyrie", "K05", "plate", "Valkyrie Mail", 4, "maxHp", ["Mythril", "crystal"], "A winged cyan spearhead glows between feathered mythril plates.", "Isolde Tiara", [[242, 1091, 980, 268], [15, 1121, 208, 208], [1241, 1121, 208, 208]], [[18, 681, 561, 153], [882, 308, 119, 119], [602, 453, 119, 119]], [0.646, 0.32, 1.03]],
  ["armour_lionheart", "K06", "plate", "Lionheart Plate", 5, "split", ["Gold", "ruby", "velvet"], "A sculpted golden lion and claw guards cover crimson velvet.", "Imperial Crown", [[241, 1371, 983, 260], [12, 1404, 214, 195], [1238, 1404, 213, 194]], [[18, 852, 563, 149], [742, 453, 122, 112], [882, 453, 122, 111]], [0.827, 0.31, 1]],
  ["armour_moss", "D01", "dragon", "Moss Drake", 0, "split", ["Scale", "bronze", "leather"], "A tiny green scale in bronze sits over broad overlapping leaf scales.", "Clover Tiara", [[252, 12, 1003, 286], [21, 58, 204, 194], [1282, 58, 204, 195]], [[18, 18, 558, 159], [601, 18, 113, 108], [742, 18, 113, 108]], [0.484, 0.342, 1]],
  ["armour_dune", "D02", "dragon", "Dune Drake", 1, "maxHp", ["Scale", "amber", "copper"], "Twin ivory fangs curve around polished amber and copper scales.", "Taurus Helm", [[256, 310, 995, 273], [25, 349, 196, 196], [1286, 348, 196, 197]], [[18, 195, 554, 152], [883, 18, 109, 109], [601, 146, 109, 110]], [0.62, 0.323, 1.02]],
  ["armour_tide", "D03", "dragon", "Tide Serpent", 2, "defence", ["Scale", "pearl", "gold"], "A cresting turquoise wave wraps around a pearl between fin-shaped guards.", "Mariner\u2019s Helm", [[246, 595, 1015, 254], [22, 624, 203, 196], [1283, 624, 202, 196]], [[18, 365, 565, 141], [742, 146, 113, 109], [883, 146, 112, 109]], [0.642, 0.33, 1.07]],
  ["armour_inferno", "D04", "dragon", "Inferno Drake", 3, "defence", ["Scale", "obsidian"], "A flame burns between curved black horns over red volcanic scales.", "Ember Crown", [[248, 861, 1012, 253], [13, 897, 220, 182], [1274, 897, 220, 182]], [[18, 524, 563, 141], [601, 274, 122, 101], [742, 274, 122, 101]], [0.767, 0.319, 1.07]],
  ["armour_crystal_wyrm", "D05", "dragon", "Crystal Wyrm", 4, "split", ["Crystal", "silver"], "An icy six-pointed crystal sits above lilac scales and turquoise shards.", "Glacier Helm", [[248, 1126, 1011, 264], [23, 1163, 201, 191], [1284, 1162, 201, 192]], [[18, 683, 562, 147], [883, 274, 112, 106], [601, 402, 112, 107]], [0.629, 0.333, 1.08]],
  ["armour_eclipse", "D06", "dragon", "Eclipse Dragon", 5, "maxHp", ["Scale", "obsidian", "gold"], "A gold corona surrounds a dark orb between swept violet wings.", "Loki\u2019s Horns", [[246, 1402, 1015, 271], [12, 1440, 222, 196], [1273, 1440, 222, 196]], [[18, 848, 565, 151], [742, 402, 123, 109], [883, 402, 123, 109]], [0.739, 0.316, 1.08]]
].map(([id, code, fam, name, r, role, materials, desc, pair, src, uv, fit]) => ({ id, code, fam, name, r, role, pref: ARM30_ROLE[role].pref, materials, desc, motif: desc, pair, wrap: true, accent: ACC_R[r].c,
  src: { chest: src[0], left: src[1], right: src[2] }, uv: { chest: uv[0], left: uv[1], right: uv[2] }, frames: { chest: src[0], left: src[1], right: src[2] }, fit: { centreDepth: fit[0], heightPerWidth: fit[1], shoulderScale: fit[2] } }));
// (joined by id; the three test pieces are never replaced)
ARM30_ITEMS.forEach(D => { if (!ARM_BY_ID[D.id]) ARM_BY_ID[D.id] = D; });
const ARM30_IDS = new Set(ARM30_ITEMS.map(D => D.id));
// by accessory rank: the five designs that start there (one a family)
const ARM30_RANK = ACC_R.map((R, r) => ARM30_ITEMS.filter(D => D.r === r).map(D => D.id));
const arm30Is = D => !!(D && D.wrap);
/* a stable 32-bit hash of an id (FNV-1a), for picks that move no gameplay roll */
function arm30Hash(u) { let h = 0x811c9dc5; const s = String(u || ''); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
/* the design of a new piece of rank r and id u: one of that rank's five, uniformly */
function arm30Pick(r, u) { const L = ARM30_RANK[clamp(Math.round(+r || 0), 0, ACC_R.length - 1)]; return L[arm30Hash(u) % L.length]; }
/* the suggested headgear (styling only: never worn, required or a set bonus) */
function arm30Pair(D) { if (!D || !D.pair || typeof HG_ITEMS === 'undefined') return null; return HG_ITEMS.find(H => H.name === D.pair) || null; }

/* ---- the textures: one picture a family, loaded once when first needed (a worn, previewed or team piece) ----
   On the website beside the page (armour/wrap-<family>.webp, copied from assets/armour by build.py --web); a test build at
   the repo's root finds assets/armour/. WebP first, the half-size PNG if the browser cannot decode WebP (rectangles
   scale by the picture's own width). ?v= refreshes the cache when the art changes */
const ARM30_ATLAS = (() => {
  const F = {}; let gen = 0; const ready = new Map();
  const web = (() => { try { return /github\.io$/.test(location.hostname); } catch (e) { return false; } })();
  const cands = fam => (web ? ['armour/'] : ['armour/', 'assets/armour/']).flatMap(d => [`${d}wrap-${fam}.webp?v=${ARM30_V}`, `${d}wrap-${fam}.png?v=${ARM30_V}`]);
  const of = fam => F[fam] || (F[fam] = { img: null, state: 0, gen: 0 });
  function want(fam) {
    if (!ARM30_FAMS[fam] || typeof Image === 'undefined') return; const A = of(fam); if (A.state) return; A.state = 1;
    (async () => { for (const u of cands(fam)) { const im = await new Promise(r => { const i = new Image(); i.decoding = 'async'; const to = setTimeout(() => r(null), 8000);
        i.onload = () => { clearTimeout(to); (i.decode ? Promise.race([i.decode().catch(() => {}), new Promise(q => setTimeout(q, 2500))]) : Promise.resolve()).then(() => r(i.naturalWidth > 0 ? i : null)); };
        i.onerror = () => { clearTimeout(to); r(null); }; i.src = u; });
      if (im) { A.img = im; A.state = 2; A.gen = ++gen; if (typeof armTouch === 'function') armTouch(); (ready.get(fam) || []).splice(0).forEach(f => { try { f(); } catch (e) {} }); try { if (typeof document !== 'undefined') armFillIcons(document); } catch (e) {} return; } }
      A.state = 3; })();
  }
  return { want, of, img: fam => { const A = F[fam]; return A && A.state === 2 ? A.img : null; }, scale: fam => { const A = F[fam]; return A && A.state === 2 ? A.img.naturalWidth / ARM30_TEX : 1; },
    onReady(fam, f) { const A = of(fam); if (A.state === 2) { f(); return; } if (!ready.has(fam)) ready.set(fam, []); ready.get(fam).push(f); want(fam); },
    loaded: () => ARM30_FAM_ORDER.filter(k => F[k] && F[k].state === 2), get gen() { return gen; } };
})();
/* the active team's families, loaded ahead (the Tower, the rifts and the town show them at once) */
function arm30Preload() {
  try { if (typeof st === 'undefined' || !st || !armOn(st)) return; const ps = typeof partyPets === 'function' ? partyPets() : [st];
    ps.forEach(p => { const a = armItemOf(p), D = a && ARM_BY_ID[a.d]; if (arm30Is(D)) ARM30_ATLAS.want(D.fam); }); } catch (e) {}
}

/* ---- the layout: the kit's adapter (ArmourLayers.js layout/resolve), unchanged in its maths ----
   pose { chest: { x, y, w, h, sideRoom }, left: { x, y, size }, right: { x, y, size } }, each optionally with r (rad),
   scaleX, scaleY, hidden, in one pet-local space; out: arm30Buffer(), reused (three quads: chest, left, right; each
   { part, src (kit rect), uv (packed rect), x, y, w, h, r, visible }). Returns out, or null when nothing is drawn */
function arm30Buffer() { return ['chest', 'left', 'right'].map(part => ({ part, src: null, uv: null, x: 0, y: 0, w: 0, h: 0, r: 0, visible: false })); }
function arm30Resolve(a, D, s) {
  const name = a.part; a.visible = false; a.src = null; a.uv = null;
  if (!D || !s || s.hidden || !Number.isFinite(s.x) || !Number.isFinite(s.y)) return;
  const fr = D.src[name]; if (!fr) return;
  let w, h, off = 0;
  if (name === 'chest') {
    w = s.w; if (!(w > 0 && s.h > 0 && Number.isFinite(w + s.h))) return;
    const flank = s.sideRoom != null ? s.sideRoom : s.h * 1.36; if (!(flank > 0 && Number.isFinite(flank))) return;
    h = Math.min(w * D.fit.heightPerWidth, flank, s.h / D.fit.centreDepth);
    // v600: a big-bodied pet's lift (s.lift) only as far as the middle's top stays under the open mouth (the band's top) and the sides
    // under their limit (s.sideMax: under the caps and the eyes)
    const up = s.lift > 0 ? clamp(Math.min(s.lift, s.h - h * D.fit.centreDepth, s.sideMax != null ? s.sideMax - h : s.lift), 0, s.lift) : 0;
    off = (s.h - h - 2 * up) * 0.5 * (s.scaleY != null ? s.scaleY : 1);
  } else {
    const ext = s.size * (D.fit.shoulderScale != null ? D.fit.shoulderScale : 1), q = ext / Math.max(fr[2], fr[3]);
    w = fr[2] * q; h = fr[3] * q;
  }
  a.w = w * (s.scaleX != null ? s.scaleX : 1); a.h = h * (s.scaleY != null ? s.scaleY : 1); a.r = s.r || 0;
  if (!(a.w > 0 && a.h > 0 && Number.isFinite(a.w + a.h + a.r))) return;
  a.src = fr; a.uv = D.uv[name];
  a.x = s.x - (off && a.r ? Math.sin(a.r) * off : 0);
  a.y = s.y + (off && a.r ? Math.cos(a.r) * off : off);
  a.visible = true;
}
function arm30Layout(D, pose, out) {
  if (!D || !pose || pose.hidden) { for (let i = 0; i < 3; i++) { out[i].visible = false; out[i].src = null; out[i].uv = null; } return null; }
  arm30Resolve(out[0], D, pose.chest); arm30Resolve(out[1], D, pose.left); arm30Resolve(out[2], D, pose.right);
  return out;
}

/* ---- the sockets on a pet, from its own bare body (petGeom: before wings, horns, headgear, arms or effects), in the rig's
   units (sc: the rig's scale). Kept per form and scale ----
   chest: x 0 (the midline); the band from the open mouth's lowest point (chestLayout's top) to the top of the feet (the
   body's bottom less the feet's overlap); w: the bare torso's full width across that band; sideRoom: from the hem up to
   just under the caps' middle, and never above the eyes' lower edge. L: the left cap's rest socket (the viewer's left; the
   right one mirrors it): the middle of the gold guard (pauldronSVG/plateOut), size about 30 % of the torso's width and
   never smaller than the guard it covers; arm: the left arm's pivot (as the rig lays it), which the cap turns about */
const ARM30_ANCH = new WeakMap();
const ARM30_GROW = 1.08;   // v597: the wrap's worn size over the bare torso's width
const ARM30_NEED = 0.25;   // v600: the band (open mouth to hem) a wrap of width W wants: its centre depth x height per width, about
function arm30Anchor(f, sc) {
  sc = sc || 1; let A = ARM30_ANCH.get(f); if (A && A.sc === sc) return A;
  const g = petGeom(f), k = g.k, X = f.x || {}, hv = X.armor ? 1 : 0;
  /* v597 (the user): the wrap 8% bigger, its hem down over the bottom of the body and the tops of the feet; on a big-bodied pet
     (a large body scale, like the green angel) the whole wrap rides a little higher instead */
  /* v600 (the user: on a round, big-faced pet like their Cloverkin the wrap sat small and high, its middle over the mouth): the lift
     is now only room the pet has (arm30Resolve holds the middle's top under the open mouth, per design), and a body with too little
     room under its mouth for the wrap's shape gets its hem a little lower over the feet instead of a squashed wrap */
  const big = clamp((k - 1.06) / 0.1, 0, 1), hemB = g.yb - 3.5 * k, top = g.my + 12.5 * k + 1.6, lift = big * 0.13 * g.h;
  let hw = 0; for (let y = hemB; y >= top - 0.01; y -= 1) { const fr = clamp((g.yb - y) / g.h, 0, 1); hw = Math.max(hw, g.halfW(fr)); }
  if (!(hw > 0)) hw = g.bellyRX / 0.55;
  const W = hw * 2 * ARM30_GROW;
  // (the hem over the bottom of the body and the tops of the feet; lower, up to 4.6 k and never past the soles' line, when the band
  // from the open mouth down is too short for a wrap of this width at its own shape: centre depth x height per width about 0.25)
  let hem = g.yb + 2.6 * k; const need = W * ARM30_NEED, hemMax = Math.min(g.yb + 4.6 * k, -2.5 * k);
  if (hem - top < need && hemMax > hem) hem = Math.min(hemMax, top + need);
  let h = hem - top; if (h < W * 0.14) h = W * 0.14;   // (a body with almost no room under its mouth: a thin band, hem held)
  // the cap's rest place: the gold guard's middle on the arm (its plate drawn at (g.ax - 3k - po, g.ay - 5k), its body a little above that)
  const po = typeof plateOut === 'function' ? plateOut(g, f, hv) : 0, gw = (12 + hv * 2) * k;
  const lx = g.ax - 3 * k - po - gw * 0.05, ly = g.ay - 5 * k - 1.8 * k;
  const size = Math.max(W / ARM30_GROW * 0.3, gw * 2.15);   // (the caps keep their size: only the wrap grew)
  // the arm's pivot (petSVG: g.ax less armOut), where the rig turns the arm
  let ax = g.ax; try { if (f.arms && f.arms.t !== 'none' && typeof armOut === 'function') { const s = Math.min(1.05, f.arms.size || 1) * k; ax = g.ax - armOut(g, f, s); } } catch (e) {}
  let eyeB = -1e9; (g.eyes || []).forEach(e => { eyeB = Math.max(eyeB, e[1] + e[2]); }); if (!(eyeB > -1e8)) eyeB = g.ey + g.er;
  const sideTop = Math.max(ly + size * 0.12, eyeB + 1.5 * k);
  const sideRoom = clamp(hem - sideTop, h * 1.05, h * 1.6) * ARM30_GROW;
  // (lift: the most the whole wrap may ride up on a big-bodied pet; arm30Resolve gives it only the room over the middle's top and under the sides' limit)
  A = { sc, W: W * sc, chest: { x: 0, y: (hem - h / 2) * sc, w: W * sc, h: h * sc, sideRoom: sideRoom * sc, lift: lift * sc, sideMax: Math.max(0, hem - sideTop) * sc }, L: { x: lx * sc, y: ly * sc, size: size * sc }, arm: [ax * sc, g.ay * sc] };
  ARM30_ANCH.set(f, A); return A;
}
/* this frame's pose, into reused records (out: arm30PoseRec()). Q: the caller's per-frame inputs, each optional:
   yaw (rad), aL / aR (each arm's angle about its own pivot, rad, as the renderer turns that arm: positive turns it
   clockwise on screen), nwL / nwR (each side's narrowing on a turn), oxL, oyL, oxR, oyR (each arm's own offset this frame),
   hideL / hideR / hideC (a part left out). The chest slides a little round the body with the turn and narrows; each cap
   follows its own arm (turned about the arm's pivot by part of its angle, and offset with it), so moving one arm leaves the
   chest and the other cap where they are */
const ARM30_FOLLOW = 0.34;
function arm30PoseRec() { return { chest: { x: 0, y: 0, w: 0, h: 0, sideRoom: 0, lift: 0, sideMax: 0, r: 0, scaleX: 1, scaleY: 1, hidden: false }, left: { x: 0, y: 0, size: 0, r: 0, scaleX: 1, scaleY: 1, hidden: false }, right: { x: 0, y: 0, size: 0, r: 0, scaleX: 1, scaleY: 1, hidden: false } }; }
function arm30Pose(A, Q, out) {
  const y = clamp(Q.yaw || 0, -0.62, 0.62), C = out.chest, c0 = A.chest;
  C.x = c0.x + A.W * 0.5 * Math.sin(y * 0.62) * 0.55; C.y = c0.y; C.w = c0.w * (0.9 + 0.1 * Math.cos(y)); C.h = c0.h; C.sideRoom = c0.sideRoom; C.lift = c0.lift || 0; C.sideMax = c0.sideMax != null ? c0.sideMax : null; C.r = 0; C.scaleX = 1; C.scaleY = 1; C.hidden = !!Q.hideC;
  for (const sd of [1, -1]) {
    const S = sd > 0 ? out.left : out.right, a = (sd > 0 ? Q.aL : Q.aR) || 0, ang = a * ARM30_FOLLOW, px = sd * A.arm[0], py = A.arm[1];
    const x0 = sd * A.L.x, y0 = A.L.y, c = Math.cos(ang), s = Math.sin(ang), nw = (sd > 0 ? Q.nwL : Q.nwR) || 1;
    S.x = px + (c * (x0 - px) - s * (y0 - py)) * nw + ((sd > 0 ? Q.oxL : Q.oxR) || 0);
    S.y = py + s * (x0 - px) + c * (y0 - py) + ((sd > 0 ? Q.oyL : Q.oyR) || 0);
    S.size = A.L.size; S.r = ang; S.scaleX = nw; S.scaleY = 1; S.hidden = !!(sd > 0 ? Q.hideL : Q.hideR);
  }
  return out;
}
/* Canvas2D, inside the caller's body transform (pet units * k): the visible quads, chest first (the far cap before the
   near one is the caller's order: pass order) from the family's picture */
function arm30Draw2D(c, im, Q, k, sc, order) {
  if (!im || !Q) return;
  for (const i of order || [0, 1, 2]) { const a = Q[i]; if (!a || !a.visible) continue; const f = a.uv, X = a.x * k, Y = a.y * k, W = a.w * k, H = a.h * k;
    if (a.r) { c.save(); c.translate(X, Y); c.rotate(a.r); c.drawImage(im, f[0] * sc, f[1] * sc, f[2] * sc, f[3] * sc, -W / 2, -H / 2, W, H); c.restore(); }
    else c.drawImage(im, f[0] * sc, f[1] * sc, f[2] * sc, f[3] * sc, X - W / 2, Y - H / 2, W, H); }
}
/* the pet's own gold breastplate (its armour gene, with the gem set in it) is left out of its drawing while a wrap is worn (the wrap replaces it):
   the renderers draw this copy of its form (the same pet with no plate), made once a form; its gold guards are left out
   side by side where their caps are drawn. Restored the moment the wrap is off, its art missing or a preview ends */
const ARM30_STRIP = new WeakMap();
function arm30Strip(f) {
  if (!f || !f.x || !f.x.armor) return f; let f2 = ARM30_STRIP.get(f); if (f2) return f2;
  // (the stage's gem that was set in that plate goes with it: on its own it would sit loose over the wrap; a gem on the head stays)
  // (a gem shown on the head stays: petSVG puts it there only for a 'head' gem on a pet that is not Legendary (X.gold) and has two eyes)
  const X = f.x, onHead = X.gem === 'head' && !X.gold && !(f.eyes && (f.eyes.t === 'triple' || f.eyes.t === 'quad'));
  f2 = Object.assign({}, f, { x: Object.assign({}, X, { armor: false }, X.gem && !onHead ? { gem: false } : null) }); delete f2.__glk;
  try { Object.defineProperty(f2, '__glk', { value: JSON.stringify(f2), enumerable: false }); } catch (e) {}
  ARM30_STRIP.set(f, f2); return f2;
}

/* ---- the outfit's picture in the menus (the bag's tiles, the detail card, the team row's slot, reward cards, the gallery) ----
   v600 (the user: the concept art as each outfit's picture): its row of the family's concept sheet as drawn there, the left
   shoulder, the chest wrap and the right shoulder side by side at their own places and sizes on the sheet (the kit's source
   rectangles), each from its frame on the shipped atlas; a wide strip (about 5 : 1). Drawn once per design, when its family's
   picture has loaded; a rift seal's ring worn as an outfit shows that outfit's picture (03b2 armArtOf) */
const ARM30_ICONS = new Map(), ARM30_ICON_W = 640;
function arm30IconURL(id) {
  const D = ARM_BY_ID[id]; if (!arm30Is(D)) return ''; const im = ARM30_ATLAS.img(D.fam); if (!im) { ARM30_ATLAS.want(D.fam); return ''; }
  const hit = ARM30_ICONS.get(id); if (hit) return hit;
  const P3 = ['left', 'chest', 'right'], S = D.src, x0 = Math.min(...P3.map(k => S[k][0])), y0 = Math.min(...P3.map(k => S[k][1])), x1 = Math.max(...P3.map(k => S[k][0] + S[k][2])), y1 = Math.max(...P3.map(k => S[k][1] + S[k][3]));
  const pad = (x1 - x0) * 0.012, q = ARM30_ICON_W / (x1 - x0 + pad * 2), W = ARM30_ICON_W, H = Math.round((y1 - y0 + pad * 2) * q);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high';
  const sc = ARM30_ATLAS.scale(D.fam);
  for (const k of P3) { const f = D.uv[k], r = S[k]; c.drawImage(im, f[0] * sc, f[1] * sc, f[2] * sc, f[3] * sc, (r[0] - x0 + pad) * q, (r[1] - y0 + pad) * q, r[2] * q, r[3] * q); }
  let url = ''; try { url = cv.toDataURL('image/png'); } catch (e) { url = ''; } cv.width = cv.height = 0;
  if (url) ARM30_ICONS.set(id, url); return url;
}

/* ---- the development fixture: all thirty selectable without touching anyone's bag ----
   Developer tools > Armour gallery turns it on for this session only (never saved): the Armour tab then shows all 30
   designs (at their own starting rank) and tapping one tries it on the pet in the preview; nothing is given, worn or saved.
   The shoulder/chest switches hide a part on every pet drawn (for checking each part alone); also session only */
let ARM_DEV = false;
const ARM30_HIDE = { left: false, right: false, chest: false };
function armDevSet(on) { ARM_DEV = !!on; if (!ARM_DEV) { ARM30_HIDE.left = ARM30_HIDE.right = ARM30_HIDE.chest = false; } if (typeof armTouch === 'function') armTouch(); return ARM_DEV; }
function arm30Hide(part, on) { if (part in ARM30_HIDE) ARM30_HIDE[part] = !!on; if (typeof armTouch === 'function') armTouch(); return ARM30_HIDE[part]; }
if (typeof self !== 'undefined') self.ARMOUR30 = { V: ARM30_V, ITEMS: ARM30_ITEMS, IDS: ARM30_IDS, RANK: ARM30_RANK, FAMS: ARM30_FAMS, ROLE: ARM30_ROLE, hash: arm30Hash, pick: arm30Pick, pair: arm30Pair, ATLAS: ARM30_ATLAS, preload: arm30Preload,
  buffer: arm30Buffer, layout: arm30Layout, anchor: arm30Anchor, poseRec: arm30PoseRec, pose: arm30Pose, strip: arm30Strip, iconURL: arm30IconURL, dev: armDevSet, hide: arm30Hide, HIDE: ARM30_HIDE, get devOn() { return ARM_DEV; } };
