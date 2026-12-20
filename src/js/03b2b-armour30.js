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
   the whole-pet transform) or by the Tower's 2D rig (12-arcade) where the GPU did not draw the pet.
   v601 (Armour II, the user's second kit: armour-40.json, the same v3 layout): forty more outfits in eight more families of
   five (Enchanted Grove, Tide Court, Lantern Festival, Royal Workshop, Winter Palace, Night Court, Storybook Atelier, Sun
   Temple), each family starting at Common or Uncommon and then Rare to Mythic. They join the same registry (ARM_BY_ID, by
   id, identity checked: an id already there that is not the same outfit is never replaced) and the same rendering path
   (one texture a family, packed by tools/armour30-pack.py --set 40, the same layout, fit, caps, menus and renderers): the
   wraparound catalogue is ARMW_ITEMS, 70 designs (the first 30 kept as ARM30_ITEMS, in the same order). Nothing assumes six
   a family or a rank from a place in a list: every design carries its own family (fam) and starting rank (r), and the
   designs of a rank (ARMW_RANK) are read from those. A drop's design: its rank rolled as before, then one of ALL that rank's
   designs (old and new), uniformly (arm30Pick); the three test pieces never drop. The ring-to-Armour move of an old save
   keeps picking among the first thirty (ARM30_RANK, as v596-v600 did), so a save imported again moves the same way.
   ---------- */
const ARM30_V = 596;   // (the first five atlases' cache key; v601: each family carries its own, ARMW_FAMS[k].v)
const ARM30_FAMS = { witch: { label: 'Witch outfits', key: 'W' }, barbarian: { label: 'Barbarian outfits', key: 'B' }, robe: { label: 'Light robes', key: 'R' }, plate: { label: 'Knight plate', key: 'K' }, dragon: { label: 'Dragon scales', key: 'D' } };
const ARM30_FAM_ORDER = ['witch', 'barbarian', 'robe', 'plate', 'dragon'];
const ARM30_TEX = 1024;   // (each family's packed texture: 1024 x 1024)
/* v601: the second kit's eight families (their own cache key: their atlases are new; the first five keep 596) */
const ARM40_FAMS = { grove: { label: 'Enchanted Grove', key: 'G' }, tide: { label: 'Tide Court', key: 'T' }, festival: { label: 'Lantern Festival', key: 'F' }, workshop: { label: 'Royal Workshop', key: 'M' },
  winter: { label: 'Winter Palace', key: 'I' }, night: { label: 'Night Court', key: 'N' }, storybook: { label: 'Storybook Atelier', key: 'S' }, sun: { label: 'Sun Temple', key: 'A' } };
const ARM40_FAM_ORDER = ['grove', 'tide', 'festival', 'workshop', 'winter', 'night', 'storybook', 'sun'];
/* every wraparound family (13): its label, code letter, packed texture's size (tex, a power of two) and cache key (v) */
const ARMW_FAMS = {}; ARM30_FAM_ORDER.forEach(k => { ARMW_FAMS[k] = Object.assign({ tex: ARM30_TEX, v: ARM30_V }, ARM30_FAMS[k]); }); ARM40_FAM_ORDER.forEach(k => { ARMW_FAMS[k] = Object.assign({ tex: 1024, v: 601 }, ARM40_FAMS[k]); });
const ARMW_FAM_ORDER = ARM30_FAM_ORDER.concat(ARM40_FAM_ORDER);
const armTexOf = fam => (ARMW_FAMS[fam] || {}).tex || ARM30_TEX;
const ARM30_ROLE = { defence: { name: 'Defence', pref: 'defence', model: 'Aegis' }, maxHp: { name: 'Max HP', pref: 'maxHp', model: 'Seraph' }, split: { name: 'Split', pref: 'split', model: 'Astraea' } };
/* [id, code, family, name, starting rank (ACC_R index), role, materials, description, suggested headgear,
    kit source rectangles [chest, left, right] (x, y, w, h: the sizes and aspects the fit uses),
    packed rectangles on the family texture [chest, left, right], fit [centreDepth, heightPerWidth, shoulderScale]] */
const armWrapDef = ([id, code, fam, name, r, role, materials, desc, pair, src, uv, fit]) => ({ id, code, fam, name, r, role, pref: ARM30_ROLE[role].pref, materials, desc, motif: desc, pair, wrap: true, accent: ACC_R[r].c,
  src: { chest: src[0], left: src[1], right: src[2] }, uv: { chest: uv[0], left: uv[1], right: uv[2] }, frames: { chest: src[0], left: src[1], right: src[2] }, fit: { centreDepth: fit[0], heightPerWidth: fit[1], shoulderScale: fit[2] } });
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
].map(armWrapDef);
/* v601: the second kit's forty (tools/armour40-rows.py prints these rows from armour-40.json and tools/armour40-frames.json),
   in the kit's order; the same fields. Their rank is the kit's own (a family's first is Common or Uncommon) */
const ARM40_ITEMS = [
  ["armour_acorn_scout", "G01", "grove", "Acorn Scout", 0, "defence", ["Leather", "oak", "bronze"], "A single acorn fastens a pair of oak leaves. Smaller acorns hang from the stitched leather guards.", "Oakheart Crown", [[226, 12, 818, 259], [16, 38, 194, 206], [1060, 39, 194, 205]], [[18, 18, 537, 170], [573, 18, 127, 135], [723, 18, 127, 134]], [0.572, 0.332, 1]],
  ["armour_honey_queen", "G02", "grove", "Honey Queen", 2, "maxHp", ["Amber", "enamel", "gold"], "A bee spreads its wings across a honeycomb. White flowers sit on the striped shoulders.", "Clover Tiara", [[227, 283, 815, 258], [15, 310, 196, 203], [1060, 310, 194, 203]], [[18, 206, 535, 169], [873, 18, 129, 133], [573, 183, 127, 133]], [0.591, 0.332, 1]],
  ["armour_orchid_waltz", "G03", "grove", "Orchid Waltz", 3, "split", ["Silk", "gold", "orchid petals"], "A deep pink orchid opens above a pleated hem. Folded buds cap both shoulders.", "Mariposa Tiara", [[229, 553, 812, 246], [15, 573, 196, 205], [1059, 574, 195, 204]], [[18, 393, 533, 161], [723, 183, 129, 134], [873, 183, 128, 134]], [0.697, 0.319, 1.02]],
  ["armour_autumn_stag", "G04", "grove", "Autumn Stag", 4, "defence", ["Copper", "amber", "maple"], "Gold antlers sweep through red maple leaves. Amber drops hang from the tips of the guards.", "Taurus Helm", [[226, 811, 818, 261], [14, 829, 197, 224], [1058, 830, 197, 223]], [[18, 572, 537, 171], [573, 348, 129, 147], [723, 348, 129, 146]], [0.678, 0.334, 1.06]],
  ["armour_luna_moth", "G05", "grove", "Luna Moth", 5, "maxHp", ["Silk", "tourmaline", "gold"], "A teal jewel joins two pairs of scalloped wings. Each shoulder carries a violet eyespot.", "Opal Tiara", [[231, 1084, 807, 277], [12, 1117, 202, 210], [1056, 1118, 202, 209]], [[18, 761, 529, 182], [873, 348, 132, 138], [573, 513, 132, 137]], [0.698, 0.346, 1.08]],
  ["armour_nautilus", "T01", "tide", "Nautilus", 1, "split", ["Shell", "bronze", "turquoise"], "A spiral shell clasps a fan of peach scallops. Turquoise studs mark the bronze rims.", "Nerissa Tiara", [[240, 12, 822, 234], [16, 27, 202, 204], [1083, 27, 203, 204]], [[18, 18, 525, 149], [568, 18, 129, 130], [720, 18, 130, 130]], [0.54, 0.319, 1]],
  ["armour_koi_parade", "T02", "tide", "Koi Parade", 2, "maxHp", ["Porcelain", "ruby", "gold"], "Two koi swim towards a ruby. Blue waves roll up the sides and under the orange fins.", "Sapphire Crown", [[237, 258, 828, 251], [19, 275, 196, 216], [1087, 275, 196, 216]], [[18, 185, 529, 160], [872, 18, 125, 138], [568, 178, 125, 138]], [0.528, 0.319, 1.04]],
  ["armour_scarlet_corsair", "T03", "tide", "Scarlet Corsair", 3, "defence", ["Shell", "brass", "rope"], "A brass anchor secures the rope trim. Red lobster claws close over the shoulder plates.", "Mariner\u2019s Helm", [[239, 521, 823, 253], [18, 538, 198, 219], [1086, 538, 197, 218]], [[18, 363, 525, 162], [720, 178, 126, 140], [872, 178, 126, 139]], [0.627, 0.321, 1.05]],
  ["armour_jellyfish_veil", "T04", "tide", "Jellyfish Veil", 4, "maxHp", ["Chiffon", "pearl", "aquamarine"], "Pearls loop across violet frills. Short tassels fall from two bell-shaped sleeves.", "Isolde Tiara", [[239, 786, 823, 241], [12, 802, 210, 208], [1080, 802, 210, 209]], [[18, 543, 525, 154], [568, 338, 134, 133], [720, 338, 134, 133]], [0.666, 0.319, 1]],
  ["armour_krakens_grasp", "T05", "tide", "Kraken\u2019s Grasp", 5, "split", ["Bronze", "jade", "teal enamel"], "A bronze octopus peers out from the centre. Coiled tentacles guard both shoulders.", "Loki\u2019s Horns", [[234, 1039, 834, 256], [17, 1056, 200, 222], [1085, 1056, 199, 222]], [[18, 715, 532, 163], [872, 338, 128, 142], [568, 498, 127, 142]], [0.737, 0.321, 1.06]],
  ["armour_lantern_dance", "F01", "festival", "Lantern Dance", 0, "maxHp", ["Silk", "brass", "lacquer"], "A lucky bell hangs from a red knot. A tiny goldfish swims across each lantern sleeve.", "Harvest Hat", [[241, 12, 813, 259], [22, 35, 192, 212], [1082, 36, 192, 211]], [[18, 18, 520, 166], [563, 18, 123, 135], [716, 18, 123, 135]], [0.547, 0.334, 1]],
  ["armour_bamboo_guard", "F02", "festival", "Bamboo Guard", 2, "defence", ["Bamboo", "lacquer", "brass"], "Bamboo slats form the guards. Three gilt leaves meet inside a hexagonal clasp.", "Fern Tiara", [[246, 283, 803, 242], [16, 299, 204, 210], [1076, 299, 204, 209]], [[18, 202, 513, 155], [869, 18, 130, 134], [563, 173, 130, 134]], [0.56, 0.319, 1.02]],
  ["armour_crane_duet", "F03", "festival", "Crane Duet", 3, "split", ["Silk", "lacquer", "ivory enamel"], "Two cranes face a rising sun above a bank of clouds. White feathers cover the shoulders.", "Briar Tiara", [[236, 537, 824, 249], [14, 554, 207, 215], [1075, 554, 205, 214]], [[18, 375, 527, 159], [716, 173, 132, 137], [869, 173, 131, 137]], [0.532, 0.319, 1.03]],
  ["armour_oni_warden", "F04", "festival", "Oni Warden", 4, "defence", ["Iron", "lacquer", "braided silk"], "A tusked red mask grips the centre of the cuirass. Violet knots echo the tassels on the spiked guards.", "Berserker Helm", [[238, 798, 819, 257], [22, 819, 192, 215], [1081, 819, 193, 214]], [[18, 552, 523, 164], [563, 328, 123, 137], [716, 328, 123, 137]], [0.695, 0.329, 1.06]],
  ["armour_nine_tails", "F05", "festival", "Nine Tails", 5, "split", ["Brocade", "fur", "gold"], "Red-tipped tails curl away from a white fox mask. Small bells finish the fur guards.", "Ember Crown", [[244, 1067, 808, 253], [12, 1086, 212, 215], [1072, 1086, 212, 214]], [[18, 734, 516, 162], [869, 328, 135, 137], [563, 483, 135, 137]], [0.69, 0.328, 1.02]],
  ["armour_ace_pilot", "M01", "workshop", "Ace Pilot", 1, "maxHp", ["Shearling", "leather", "brass"], "Blue goggles fasten a shearling flight jacket. Brass wings sit over the vents on both sleeves.", "Scout\u2019s Helm", [[247, 12, 796, 250], [12, 36, 220, 202], [1059, 36, 219, 202]], [[18, 18, 508, 160], [549, 18, 140, 129], [707, 18, 140, 129]], [0.476, 0.329, 1]],
  ["armour_emerald_express", "M02", "workshop", "Emerald Express", 2, "defence", ["Copper", "steel", "green enamel"], "A headlamp glows above a brass grille. Red wheels and copper pipes run along the sides.", "Rook Crown", [[253, 274, 784, 260], [18, 295, 207, 217], [1064, 295, 208, 217]], [[18, 196, 501, 166], [865, 18, 132, 139], [549, 175, 133, 139]], [0.729, 0.346, 1.02]],
  ["armour_clockmaker", "M03", "workshop", "Clockmaker", 3, "split", ["Damask", "brass", "porcelain"], "Fine chains suspend a clock over blue damask. Brass gears interlock across the shoulders.", "Imperial Crown", [[255, 546, 781, 262], [15, 578, 213, 198], [1062, 578, 212, 198]], [[18, 380, 499, 167], [707, 175, 136, 126], [865, 175, 135, 126]], [0.789, 0.346, 1.02]],
  ["armour_thunder_drive", "M04", "workshop", "Thunder Drive", 4, "split", ["Steel", "gold", "amber"], "A gold bolt crosses a turbine. Matching yellow vents shine through the angled shoulder plates.", "Thor\u2019s Helm", [[244, 820, 803, 248], [19, 843, 206, 201], [1066, 843, 205, 202]], [[18, 565, 513, 158], [549, 332, 132, 128], [707, 332, 131, 129]], [0.675, 0.324, 1.02]],
  ["armour_grand_orrery", "M05", "workshop", "Grand Orrery", 5, "maxHp", ["Rose gold", "opal", "enamel"], "Rose gold rings cross a blue planet. Smaller planets sit on the shoulders.", "Cassiopeia Crown", [[256, 1080, 778, 253], [18, 1111, 207, 191], [1066, 1110, 205, 192]], [[18, 741, 497, 162], [865, 332, 132, 122], [549, 489, 131, 123]], [0.666, 0.34, 1.03]],
  ["armour_holly_cape", "I01", "winter", "Holly Cape", 0, "split", ["Velvet", "fur", "brass"], "A green bow holds two sleigh bells on a fur-lined cape. Holly sprigs sit over the pom-pom ties.", "Harvest Hat", [[256, 12, 792, 267], [16, 36, 210, 219], [1078, 37, 211, 217]], [[18, 18, 501, 169], [554, 18, 133, 138], [710, 18, 133, 137]], [0.499, 0.346, 1]],
  ["armour_frost_ribbon", "I02", "winter", "Frost Ribbon", 2, "maxHp", ["Satin", "silver", "pearl"], "A silver snowflake pins a sapphire bow. Pearls follow the folds of blue satin down to a lace edge.", "Blue Quill Hat", [[258, 291, 789, 266], [15, 321, 213, 205], [1077, 322, 213, 204]], [[18, 205, 499, 168], [866, 18, 135, 130], [554, 185, 135, 129]], [0.619, 0.346, 1.02]],
  ["armour_swan_lake", "I03", "winter", "Swan Lake", 3, "defence", ["Tulle", "pearl", "amethyst"], "Two swans bow over an amethyst. Layered feathers frame the lilac pleats on each sleeve.", "Opal Tiara", [[243, 569, 819, 265], [18, 596, 207, 211], [1079, 596, 209, 210]], [[18, 391, 518, 168], [710, 185, 131, 133], [866, 185, 132, 133]], [0.768, 0.339, 1]],
  ["armour_aurora_mantle", "I04", "winter", "Aurora Mantle", 4, "split", ["Velvet", "fur", "opal"], "A ribbon shifts from green to violet around a silver star. Crystal clusters rise from dark fur.", "Glacier Helm", [[253, 846, 799, 252], [12, 857, 219, 230], [1074, 857, 219, 229]], [[18, 577, 505, 159], [554, 352, 138, 145], [710, 352, 138, 145]], [0.617, 0.33, 1.02]],
  ["armour_glacier_keep", "I05", "winter", "Glacier Keep", 5, "defence", ["Crystal", "gold", "sapphire"], "A sapphire snowflake joins two ice towers. The stepped shoulder guards resemble organ pipes.", "Sapphire Crown", [[263, 1110, 778, 262], [19, 1123, 204, 235], [1081, 1124, 205, 233]], [[18, 754, 492, 166], [866, 352, 129, 149], [554, 519, 130, 147]], [0.67, 0.346, 1.03]],
  ["armour_raven_post", "N01", "night", "Raven Post", 1, "defence", ["Brocade", "feathers", "brass"], "A wax-sealed invitation rests between black feathers and gold tassels. Rubies stud the folded wings.", "Hazel\u2019s Hat", [[244, 12, 808, 249], [18, 37, 199, 199], [1078, 37, 199, 199]], [[18, 18, 518, 160], [565, 18, 128, 128], [718, 18, 128, 128]], [0.47, 0.322, 1]],
  ["armour_gargoyle_watch", "N02", "night", "Gargoyle Watch", 2, "split", ["Stone", "ivy", "emerald"], "Three winged cats perch on ivy-covered battlements. Their green eyes pick up the colour of the leaves.", "Loki\u2019s Horns", [[246, 273, 803, 261], [17, 296, 201, 215], [1077, 296, 201, 215]], [[18, 196, 515, 167], [871, 18, 129, 138], [565, 191, 129, 138]], [0.55, 0.34, 1.06]],
  ["armour_masquerade", "N03", "night", "Masquerade", 3, "maxHp", ["Velvet", "lace", "ruby"], "A gold mask sits between folds of red velvet. Feather fans rise from quilted sleeves edged in lace.", "Belladonna\u2019s Hat", [[242, 546, 812, 247], [12, 551, 211, 236], [1073, 551, 209, 236]], [[18, 381, 521, 158], [718, 191, 135, 151], [871, 191, 134, 151]], [0.658, 0.319, 1.02]],
  ["armour_soul_lantern", "N04", "night", "Soul Lantern", 4, "maxHp", ["Silver", "velvet", "glass"], "Ghostly green fire burns behind silver bars. Ribbons of the same colour loop over the lantern sleeves.", "Morgana\u2019s Hat", [[235, 805, 826, 255], [17, 811, 201, 242], [1076, 811, 202, 242]], [[18, 557, 529, 163], [565, 364, 129, 155], [718, 364, 129, 155]], [0.747, 0.324, 1.04]],
  ["armour_rose_cathedral", "N05", "night", "Rose Cathedral", 5, "defence", ["Stained glass", "gold", "steel"], "A pink rose window lights a row of vaulted arches. Two smaller windows curve over the shoulders.", "Amora Tiara", [[244, 1072, 808, 252], [17, 1082, 200, 232], [1077, 1082, 201, 232]], [[18, 738, 518, 162], [871, 364, 128, 149], [565, 537, 129, 149]], [0.681, 0.327, 1.02]],
  ["armour_strawberry_tart", "S01", "storybook", "Strawberry Tart", 0, "maxHp", ["Gingham", "lace", "satin"], "A strawberry sits on a green bow between cream ruffles. The checked sleeves have little leaf caps.", "Toadstool Hat", [[243, 12, 798, 280], [13, 43, 205, 217], [1069, 43, 205, 217]], [[18, 18, 512, 180], [565, 18, 132, 139], [718, 18, 132, 139]], [0.571, 0.346, 0.99]],
  ["armour_harlequin", "S02", "storybook", "Harlequin", 2, "split", ["Satin", "porcelain", "brass"], "A smiling mask draws the eye to the middle of the ruff. Bells hang from the diamond panels.", "Coco Crown", [[237, 304, 810, 256], [12, 327, 207, 209], [1066, 328, 211, 208]], [[18, 216, 520, 164], [871, 18, 133, 134], [565, 184, 135, 134]], [0.67, 0.331, 0.99]],
  ["armour_music_box", "S03", "storybook", "Music Box", 3, "maxHp", ["Satin", "pearl", "gold"], "Piano keys frame a gold treble clef. A winding key peeks out of each rose-trimmed sleeve.", "Selene\u2019s Hat", [[231, 572, 823, 278], [15, 596, 201, 230], [1071, 597, 201, 227]], [[18, 398, 529, 179], [718, 184, 129, 148], [871, 184, 129, 146]], [0.758, 0.346, 1.03]],
  ["armour_queen_of_hearts", "S04", "storybook", "Queen of Hearts", 4, "defence", ["Velvet", "ruby", "gold"], "A crown sits on a ruby heart. Gold chess pieces sit against the black and cream checks.", "Imperial Crown", [[234, 862, 817, 243], [13, 879, 205, 208], [1068, 880, 206, 206]], [[18, 595, 525, 156], [565, 350, 132, 134], [718, 350, 132, 132]], [0.784, 0.319, 1]],
  ["armour_dream_carousel", "S05", "storybook", "Dream Carousel", 5, "split", ["Silk", "pearl", "rose quartz"], "Two white horses flank a pink heart. The striped canopies on the shoulders end in pearl drops.", "Amora Tiara", [[237, 1117, 810, 251], [13, 1127, 205, 230], [1068, 1129, 206, 226]], [[18, 769, 520, 161], [871, 350, 132, 148], [565, 516, 132, 145]], [0.765, 0.325, 1]],
  ["armour_lotus_keeper", "A01", "sun", "Lotus Keeper", 1, "split", ["Linen", "turquoise", "lapis"], "A turquoise lotus opens above the linen pleats. Lapis beads and green tassels edge the sleeves.", "Mintleaf Hat", [[237, 12, 820, 240], [12, 23, 206, 217], [1076, 23, 206, 217]], [[18, 18, 527, 154], [572, 18, 132, 140], [722, 18, 132, 140]], [0.606, 0.319, 1.02]],
  ["armour_cobra_guard", "A02", "sun", "Cobra Guard", 2, "defence", ["Bronze", "emerald", "linen"], "A pair of cobras face an emerald. Flared hoods and gold drops cover the shoulders.", "Fjord Helm", [[233, 264, 827, 238], [15, 275, 199, 216], [1078, 275, 201, 216]], [[18, 190, 532, 153], [872, 18, 128, 139], [572, 191, 129, 139]], [0.619, 0.319, 1.02]],
  ["armour_winged_scarab", "A03", "sun", "Winged Scarab", 3, "defence", ["Lapis", "gold", "turquoise"], "A green scarab spreads its enamel wings. Beetle shells reflect blue and gold on the shoulders.", "Nerissa Tiara", [[240, 514, 814, 237], [17, 524, 196, 216], [1080, 525, 197, 215]], [[18, 361, 524, 152], [722, 191, 126, 139], [872, 191, 127, 138]], [0.672, 0.319, 1]],
  ["armour_anubis", "A04", "sun", "Anubis", 4, "split", ["Obsidian", "turquoise", "gold"], "A jackal mask anchors black and turquoise panels. Twin jackals look out from the gold-striped guards.", "Loki\u2019s Horns", [[234, 763, 825, 241], [17, 770, 195, 227], [1082, 769, 193, 228]], [[18, 531, 531, 155], [572, 364, 125, 146], [722, 364, 124, 147]], [0.811, 0.319, 1.04]],
  ["armour_solar_phoenix", "A05", "sun", "Solar Phoenix", 5, "maxHp", ["Amber", "gold", "enamel"], "A phoenix rises above an amber sun. Its red and gold feathers sweep up into flame-shaped guards.", "Solstice Crown", [[230, 1016, 834, 261], [15, 1026, 199, 241], [1078, 1027, 201, 239]], [[18, 704, 536, 168], [872, 364, 128, 155], [572, 537, 129, 154]], [0.83, 0.328, 1.04]]

].map(armWrapDef);
/* the whole wraparound catalogue: 70 designs (the first thirty, then the forty), each with its own family and rank */
const ARMW_ITEMS = ARM30_ITEMS.concat(ARM40_ITEMS);
/* (joined by id. v601: an id already in the registry is kept as it is unless it is this very outfit (a wrap of the same code
   and family: a second load of the catalogue); the three test pieces are never replaced, and a clash is reported, never merged) */
function armWrapJoin(L) {
  const out = { added: [], same: [], clash: [] };
  (L || []).forEach(D => { const E = ARM_BY_ID[D.id]; if (!E) { ARM_BY_ID[D.id] = D; out.added.push(D.id); } else if (E === D || (E.wrap && E.code === D.code && E.fam === D.fam)) out.same.push(D.id); else out.clash.push(D.id); });
  return out;
}
const ARMW_CLASH = armWrapJoin(ARMW_ITEMS).clash;
const ARM30_IDS = new Set(ARM30_ITEMS.map(D => D.id));
const ARMW_IDS = new Set(ARMW_ITEMS.filter(D => ARM_BY_ID[D.id] === D).map(D => D.id));
// by accessory rank: the first thirty's five designs that start there (one a family): the old-save move's picks (03b2 migrateArmour)
const ARM30_RANK = ACC_R.map((R, r) => ARM30_ITEMS.filter(D => D.r === r).map(D => D.id));
// v601: by accessory rank, every wraparound design that starts there (read from each design's own rank: 9, 9, 13, 13, 13, 13)
const ARMW_RANK = ACC_R.map((R, r) => ARMW_ITEMS.filter(D => D.r === r && ARMW_IDS.has(D.id)).map(D => D.id));
const arm30Is = D => !!(D && D.wrap);
/* a stable 32-bit hash of an id (FNV-1a), for picks that move no gameplay roll */
function arm30Hash(u) { let h = 0x811c9dc5; const s = String(u || ''); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
/* the design of a new piece of rank r and id u: one of ALL that rank's wraparound designs (v601: the first thirty's and the
   forty's together), uniformly; the rank itself was rolled before (never more Armour for more designs) */
function arm30Pick(r, u) { const L = ARMW_RANK[clamp(Math.round(+r || 0), 0, ACC_R.length - 1)]; return L[arm30Hash(u) % L.length]; }
/* the suggested headgear (styling only: never worn, required or a set bonus) */
function arm30Pair(D) { if (!D || !D.pair || typeof HG_ITEMS === 'undefined') return null; return HG_ITEMS.find(H => H.name === D.pair) || null; }

/* ---- the textures: one picture a family, loaded once when first needed (a worn, previewed or team piece) ----
   On the website beside the page (armour/wrap-<family>.webp, copied from assets/armour by build.py --web); a test build at
   the repo's root finds assets/armour/. WebP first, the half-size PNG if the browser cannot decode WebP (rectangles
   scale by the picture's own width). ?v= refreshes the cache when the art changes (each family's own key: ARMW_FAMS[k].v).
   v601 (13 families now): only the families asked for are fetched: a piece some pet wears or is previewing, its menu
   picture (want(fam, true): kept for the menus), a waiter (onReady). A picture that arrives late for a selection that has
   moved on (a fast swap: no pet wears or previews that family any more, no menu asked for it and nobody waits) is let go
   unseen (state back to 0, so a later ask fetches it again, from the browser's cache) */
const ARM30_ATLAS = (() => {
  const F = {}; let gen = 0; const ready = new Map(); let late = 0;
  const web = (() => { try { return /github\.io$/.test(location.hostname); } catch (e) { return false; } })();
  const cands = fam => (web ? ['armour/'] : ['armour/', 'assets/armour/']).flatMap(d => [`${d}wrap-${fam}.webp?v=${ARMW_FAMS[fam].v}`, `${d}wrap-${fam}.png?v=${ARMW_FAMS[fam].v}`]);
  const of = fam => F[fam] || (F[fam] = { img: null, state: 0, gen: 0, icon: false, seq: 0 });
  // (still wanted when it arrives: a waiter, a menu's picture, or a pet that wears or previews this family now: 03b2 armFamNeeded)
  const keep = (fam, A) => A.icon || (ready.get(fam) || []).length > 0 || typeof armFamNeeded !== 'function' || armFamNeeded(fam);
  function want(fam, icon) {
    if (!ARMW_FAMS[fam] || typeof Image === 'undefined') return; const A = of(fam); if (icon) A.icon = true; if (A.state) return; A.state = 1; const seq = ++A.seq;
    (async () => { for (const u of cands(fam)) { const im = await new Promise(r => { const i = new Image(); i.decoding = 'async'; const to = setTimeout(() => r(null), 8000);
        i.onload = () => { clearTimeout(to); (i.decode ? Promise.race([i.decode().catch(() => {}), new Promise(q => setTimeout(q, 2500))]) : Promise.resolve()).then(() => r(i.naturalWidth > 0 ? i : null)); };
        i.onerror = () => { clearTimeout(to); r(null); }; i.src = u; });
      if (seq !== A.seq) return;
      if (im) { if (!keep(fam, A)) { A.state = 0; late++; return; }
        A.img = im; A.state = 2; A.gen = ++gen; if (typeof armTouch === 'function') armTouch(); (ready.get(fam) || []).splice(0).forEach(f => { try { f(); } catch (e) {} }); try { if (typeof document !== 'undefined') armFillIcons(document); } catch (e) {} return; } }
      A.state = 3; })();
  }
  return { want, of, img: fam => { const A = F[fam]; return A && A.state === 2 ? A.img : null; }, scale: fam => { const A = F[fam]; return A && A.state === 2 ? A.img.naturalWidth / armTexOf(fam) : 1; },
    onReady(fam, f) { const A = of(fam); if (A.state === 2) { f(); return; } if (!ready.has(fam)) ready.set(fam, []); ready.get(fam).push(f); want(fam); },
    loaded: () => ARMW_FAM_ORDER.filter(k => F[k] && F[k].state === 2), get gen() { return gen; }, get late() { return late; } };
})();
/* the active team's families, loaded ahead (the Tower, the rifts and the town show them at once); v601: and, once loaded, put
   on the GPU ahead (PetGL.warmArm, one family a quiet moment), so swapping to the next pet in a fight uploads nothing */
let ARMW_WARM = 0;
function arm30Preload() {
  try { if (typeof st === 'undefined' || !st || !armOn(st)) return; const ps = typeof partyPets === 'function' ? partyPets() : [st], fams = [];
    ps.forEach(p => { const a = armItemOf(p), D = a && ARM_BY_ID[a.d]; if (arm30Is(D)) { ARM30_ATLAS.want(D.fam); if (fams.indexOf(D.fam) < 0) fams.push(D.fam); } });
    // (one family a quiet moment, then the next, until every loaded team family is on the GPU)
    const step = () => { ARMW_WARM = 0; let made = false; try { for (const k of fams) if (ARM30_ATLAS.img(k) && PetGL.warmArm(k)) { made = true; break; } } catch (e) {} if (made) ARMW_WARM = setTimeout(step, 120); };
    if (fams.length && !ARMW_WARM && typeof PetGL !== 'undefined' && PetGL.warmArm && typeof setTimeout === 'function') ARMW_WARM = setTimeout(step, 250);
  } catch (e) {}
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
    off = (s.h - h) * 0.5 * (s.scaleY != null ? s.scaleY : 1);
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
const ARMW_DEEP = ARMW_ITEMS.reduce((m, D) => Math.max(m, D.fit.centreDepth * D.fit.heightPerWidth), 0);   // v601: the deepest design's centre depth x height per width (0.273, M03)
const ARM30_NEED = 0.25;   // v600: the band (open mouth to hem) a wrap of width W wants: its centre depth x height per width, about
function arm30Anchor(f, sc) {
  sc = sc || 1; let A = ARM30_ANCH.get(f); if (A && A.sc === sc) return A;
  const g = petGeom(f), k = g.k, X = f.x || {}, hv = X.armor ? 1 : 0;
  /* v597 (the user): the wrap 8% bigger, its hem down over the bottom of the body and the tops of the feet; on a big-bodied pet
     (a large body scale, like the green angel) the whole wrap rides a little higher instead */
  /* v600 (the user: on a round, big-faced pet like their Cloverkin the wrap sat small and high, its middle over the mouth): the lift
     is now only the room the pet has (every outfit's middle stays under the open mouth, its sides under the caps), and a body with too little
     room under its mouth for the wrap's shape gets its hem a little lower over the feet instead of a squashed wrap.
     v601: the lift is bounded by all 70 designs' room (one hem a pet, whatever is worn)
     v602 (the user: on their green angel pet the legs stepped up and down under a wrap that sat above them, a band of bare
     belly between): no lift any more. Every pet's hem is on the bottom of its body and the tops of its feet (v597's rule); a
     big-bodied pet's wrap reaches higher by being a little wider instead (up to 7 % on the biggest, so taller at its own shape),
     never so wide that any design's middle would come over the open mouth or its sides past their room */
  const big = clamp((k - 1.06) / 0.1, 0, 1), hemB = g.yb - 3.5 * k, top = g.my + 12.5 * k + 1.6;
  let hw = 0; for (let y = hemB; y >= top - 0.01; y -= 1) { const fr = clamp((g.yb - y) / g.h, 0, 1); hw = Math.max(hw, g.halfW(fr)); }
  if (!(hw > 0)) hw = g.bellyRX / 0.55;
  const W0 = hw * 2 * ARM30_GROW; let W = W0;
  // (the hem over the bottom of the body and the tops of the feet; lower, up to 4.6 k and never past the soles' line, when the band
  // from the open mouth down is too short for a wrap of this width at its own shape: centre depth x height per width about 0.25)
  let hem = g.yb + 2.6 * k; const need = W * ARM30_NEED, hemMax = Math.min(g.yb + 4.6 * k, -2.5 * k);
  if (hem - top < need && hemMax > hem) hem = Math.min(hemMax, top + need);
  let h = hem - top; if (h < W * 0.14) h = W * 0.14;   // (a body with almost no room under its mouth: a thin band, hem held)
  // v601 (the fit sweep across the forty: the deepest new designs, centre depth x height per width up to 0.273, squashed to 0.64
  // of their shape on a round pet with almost no room under its mouth, hem already at its lowest): where the band is still too
  // short for the deepest design at 0.68 of its shape, the wrap is a little narrower instead (down to 1.02 x the bare torso,
  // never narrower: still the full width of the body); its caps keep their size (W0)
  const deep = ARMW_DEEP * 0.68; if (h < W * deep) W = Math.max(hw * 2 * 1.02, h / deep);
  // the cap's rest place: the gold guard's middle on the arm (its plate drawn at (g.ax - 3k - po, g.ay - 5k), its body a little above that)
  const po = typeof plateOut === 'function' ? plateOut(g, f, hv) : 0, gw = (12 + hv * 2) * k;
  const lx = g.ax - 3 * k - po - gw * 0.05, ly = g.ay - 5 * k - 1.8 * k;
  const size = Math.max(W0 / ARM30_GROW * 0.3, gw * 2.15);   // (the caps keep their size: only the wrap grew)
  // the arm's pivot (petSVG: g.ax less armOut), where the rig turns the arm
  let ax = g.ax; try { if (f.arms && f.arms.t !== 'none' && typeof armOut === 'function') { const s = Math.min(1.05, f.arms.size || 1) * k; ax = g.ax - armOut(g, f, s); } } catch (e) {}
  let eyeB = -1e9; (g.eyes || []).forEach(e => { eyeB = Math.max(eyeB, e[1] + e[2]); }); if (!(eyeB > -1e8)) eyeB = g.ey + g.er;
  const sideTop = Math.max(ly + size * 0.12, eyeB + 1.5 * k);
  const sideRoom = clamp(hem - sideTop, h * 1.05, h * 1.6) * ARM30_GROW;
  // v602: (a big-bodied pet's wrap a little wider, so taller: bounded by every design's middle under the open mouth (W x centre depth
  // x height per width within the band) and its height within the sides' room; the hem stays where it is, on the feet)
  if (big > 0) { let hpw = 0; ARMW_ITEMS.forEach(D => { hpw = Math.max(hpw, D.fit.heightPerWidth); }); W = Math.max(W, Math.min(W * (1 + 0.07 * big), h / ARMW_DEEP, sideRoom / hpw)); }
  const up = 0;   // (v602: no lift: kept in the record for its readers)
  A = { sc, W: W * sc, W0: W0 * sc, chest: { x: 0, y: (hem - h / 2 - up) * sc, w: W * sc, h: h * sc, sideRoom: sideRoom * sc }, L: { x: lx * sc, y: ly * sc, size: size * sc }, arm: [ax * sc, g.ay * sc], up: up * sc };
  ARM30_ANCH.set(f, A); return A;
}
/* this frame's pose, into reused records (out: arm30PoseRec()). Q: the caller's per-frame inputs, each optional:
   yaw (rad), aL / aR (each arm's angle about its own pivot, rad, as the renderer turns that arm: positive turns it
   clockwise on screen), nwL / nwR (each side's narrowing on a turn), oxL, oyL, oxR, oyR (each arm's own offset this frame),
   hideL / hideR / hideC (a part left out). The chest keeps its place and width on a turn (v602: its picture slides round inside it, arm30Motion wr.slide); each cap
   follows its own arm (turned about the arm's pivot by part of its angle, and offset with it), so moving one arm leaves the
   chest and the other cap where they are */
const ARM30_FOLLOW = 0.34;
function arm30PoseRec() { return { chest: { x: 0, y: 0, w: 0, h: 0, sideRoom: 0, r: 0, scaleX: 1, scaleY: 1, hidden: false }, left: { x: 0, y: 0, size: 0, r: 0, scaleX: 1, scaleY: 1, hidden: false }, right: { x: 0, y: 0, size: 0, r: 0, scaleX: 1, scaleY: 1, hidden: false } }; }
function arm30Pose(A, Q, out) {
  const C = out.chest, c0 = A.chest;
  // (v602: the wrap keeps the body's full width on a turn, its ends at the body's edges: what is drawn on it slides round inside, wr.slide)
  C.x = c0.x; C.y = c0.y; C.w = c0.w; C.h = c0.h; C.sideRoom = c0.sideRoom; C.r = 0; C.scaleX = 1; C.scaleY = 1; C.hidden = !!Q.hideC;
  for (const sd of [1, -1]) {
    const S = sd > 0 ? out.left : out.right, a = (sd > 0 ? Q.aL : Q.aR) || 0, ang = a * ARM30_FOLLOW, px = sd * A.arm[0], py = A.arm[1];
    const x0 = sd * A.L.x, y0 = A.L.y, c = Math.cos(ang), s = Math.sin(ang), nw = (sd > 0 ? Q.nwL : Q.nwR) || 1;
    S.x = px + (c * (x0 - px) - s * (y0 - py)) * nw + ((sd > 0 ? Q.oxL : Q.oxR) || 0);
    S.y = py + s * (x0 - px) + c * (y0 - py) + ((sd > 0 ? Q.oyL : Q.oyR) || 0);
    S.size = A.L.size; S.r = ang; S.scaleX = nw; S.scaleY = 1; S.hidden = !!(sd > 0 ? Q.hideL : Q.hideR);
  }
  return out;
}

/* ---- v602: worn, not laid on top (the user: the legs stepped up and down behind a wrap that stayed still; on a turn the
   body's far side showed past the wrap's end; and a little life in each material) ----
   arm30Turn: on a turn the wrap no longer slides and narrows as a whole (that bared the far flank: the GPU's and the 2D
   rig's body outline does not turn): it stays the body's full width, its ends at the body's edges, and what is drawn on it
   slides round inside it (wr.slide: the middle moved by that much, the ends held: the renderers warp the picture across, a
   cylinder's look). arm30Motion: this frame's motion of a pet's wrap from its body's own (the feet's lifts, the arms'
   angles, a jump's height, the walk's squash, the turn), a few springs a pet, one record a pet reused (ARMW_MOT, by its
   form), stepped by the game's own clock (Q.t): the hem lifts over each stepping leg (the leg's knee pushing it: the foot
   keeps its place under the hem, never sliding up behind a still one), the hem dips and settles on each footfall and a
   landing, cloth trails on a turn, fur gives on a landing and springs back, the raised sides flex with the squash, each cap
   lags its arm a touch and bounces on a landing; metal (and the rigid kinds: scale, shell, bamboo...) catches a band of
   light on a turn, crystal a thin edge glint. All in the pose (the sockets and wr), never in arm30Layout (the kit's
   independent parts kept). Reduced motion: no sway, trail, bounce or light (the hem still follows the legs, directly);
   Fewer effects: no light, half the sway */
const ARMW_MAT_WORDS = [
  ['crystal', /crystal|glass|ice|opal|amber|obsidian|quartz/i],
  ['fur', /fur|hide|pelt|feather|shearling|leather|tusk/i],
  ['cloth', /velvet|linen|satin|silk|chiffon|cotton|lace|tulle|brocade|damask|gingham|wool|cloth|rope|petal/i],
  ['metal', /plate|steel|iron|gold|bronze|copper|brass|stone|silver|mythril|scale|shell|porcelain|bamboo|lacquer|enamel|wood|oak|lapis|jade|maple|pearl|ruby|emerald|sapphire|turquoise/i]];
function armMatWord(m) { for (const [k, re] of ARMW_MAT_WORDS) if (re.test(m)) return k; return null; }
// (its dominant material: the first one listed that is known; a design of mixed materials takes its first)
function armMatOf(D) { if (!D) return 'metal'; if (D.mat) return D.mat; let k = null; for (const m of D.materials || []) { k = armMatWord(m); if (k) break; } return (D.mat = k || 'metal'); }
ARMW_ITEMS.forEach(armMatOf);
/* each kind: hem (how much of a leg's lift the hem takes over it), hk / hz (that spring's stiffness and damping), spread (the
   width of the hem pushed, of the wrap's), tilt (a rigid piece tips with it), sway (trail on a turn), dip (settle on a
   footfall), comp (give on a landing), flex (the sides with the squash), hi (light: 1 a band on a turn, 2 an edge glint) */
const ARMW_MAT = {
  cloth: { hem: 1, hk: 300, hz: 0.42, spread: 0.17, tilt: 0, sway: 1, dip: 1, comp: 0.3, flex: 1, hi: 0 },
  fur: { hem: 0.95, hk: 360, hz: 0.5, spread: 0.19, tilt: 0, sway: 0.4, dip: 0.7, comp: 1, flex: 0.8, hi: 0 },
  metal: { hem: 0.85, hk: 560, hz: 0.72, spread: 0.24, tilt: 0.35, sway: 0, dip: 0.45, comp: 0, flex: 0.35, hi: 1 },
  crystal: { hem: 0.8, hk: 560, hz: 0.72, spread: 0.24, tilt: 0.35, sway: 0, dip: 0.4, comp: 0, flex: 0.3, hi: 2 } };
const ARMW_RM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)'); } catch (e) { return null; } })();
const ARMW_MOT = new WeakMap();
// (a pet's springs: one record, made once a pet and design, reused every frame)
function armMotRec() { return { t: -1, id: '', hl: 0, hlv: 0, hr: 0, hrv: 0, sw: 0, swv: 0, yp: 0, dp: 0, dpv: 0, cp: 0, cpv: 0, al: 0, alv: 0, ar: 0, arv: 0, by: 0, byv: 0, zp: 0, zv: 0, fLp: 0, fRp: 0, sq: 0 }; }
/* the out record's motion fields (filled by arm30Motion, read by arm30PoseMove and the renderers): the hem's lift over each
   leg (wr.hl, wr.hr, units) at its place across the wrap (wr.ul, wr.ur, 0..1) and its spread (wr.sp), the middle's slide
   on a turn (wr.slide), the trail at the hem (wr.trail), the sides' flex (wr.flex), the light (wr.hiX, wr.hiA, wr.hiW) */
function arm30WrapRec() { return { hl: 0, hr: 0, ul: 0.3, ur: 0.7, sp: 0.2, slide: 0, trail: 0, flex: 0, dip: 0, comp: 0, tilt: 0, capY: 0, hiX: 0, hiA: 0, hiW: 0.1, mat: 'metal' }; }
// (one spring step on a record's field and its speed: nothing made)
function armSpr(R, x, v, to, k, z, dt) { R[v] += (k * (to - R[x]) - 2 * z * Math.sqrt(k) * R[v]) * dt; R[x] += R[v] * dt; }
/* Q (as arm30Pose's, plus): t (s, the game's clock), fL / fR (each foot's lift this frame, units, up positive), fxL / fxR (each
   foot's x, the wrap's units), air (a jump's height, units), sq (the walk's squash: sy - 1). W (the wrap's chest socket
   width), cx (its middle). Writes the lagged arm angles back into Q (aL, aR) and the motion into wr */
function arm30Motion(key, D, Q, A, wr) {
  const M = ARMW_MAT[armMatOf(D)] || ARMW_MAT.metal, rm = !!(ARMW_RM && ARMW_RM.matches), low = typeof st !== 'undefined' && st && st.lowFx;
  // (by the pet's form, then the design: a pet shown in several outfits at once, a menu's try-on beside it, keeps each its own)
  let Mk = key && typeof key === 'object' ? ARMW_MOT.get(key) : null; if (!Mk) { Mk = new Map(); if (key && typeof key === 'object') ARMW_MOT.set(key, Mk); }
  let R = Mk.get(D.id); if (!R) { if (Mk.size > 8) Mk.clear(); R = armMotRec(); Mk.set(D.id, R); }
  const t = +Q.t || 0, aL = Q.aL || 0, aR = Q.aR || 0, fL = Math.max(0, Q.fL || 0), fR = Math.max(0, Q.fR || 0), z = Math.max(0, Q.air || 0), yaw = clamp(Q.yaw || 0, -0.62, 0.62);
  let dt = t - R.t; const fresh = R.id !== D.id || !(dt >= 0) || dt > 0.5;
  if (fresh) { R.id = D.id; R.hl = fL * M.hem; R.hr = fR * M.hem; R.hlv = R.hrv = R.sw = R.swv = R.dp = R.dpv = R.cp = R.cpv = R.by = R.byv = R.zv = 0; R.al = aL; R.ar = aR; R.alv = R.arv = 0; R.yp = yaw; R.zp = z; R.fLp = fL; R.fRp = fR; dt = 0; }
  R.t = t;
  if (dt > 0) {
    // (the impulses of this step: a foot coming down, a landing, the turn's speed)
    const yv = (yaw - R.yp) / dt, zv = (z - R.zp) / dt; let kick = 0, land = 0;
    if (R.fLp > 0.4 && fL <= 0.05) kick += Math.min(1, R.fLp / 5); if (R.fRp > 0.4 && fR <= 0.05) kick += Math.min(1, R.fRp / 5);
    if (R.zp > 0.5 && z <= 0.05 && R.zv < 0) land = Math.min(1.6, -R.zv / 120);
    R.yp = yaw; R.zp = z; R.zv = zv; R.fLp = fL; R.fRp = fR;
    if (rm) { R.hl = fL * M.hem; R.hr = fR * M.hem; R.al = aL; R.ar = aR; R.sw = R.dp = R.cp = R.by = 0; R.swv = R.dpv = R.cpv = R.byv = R.hlv = R.hrv = R.alv = R.arv = 0; }
    else {
      R.dpv += (kick * 9 + land * 26) * M.dip; R.cpv += land * 2.2 * M.comp; R.byv += land * 30 + kick * 3;
      const sw0 = clamp(-yv * 0.9, -6, 6) * M.sway * (low ? 0.5 : 1);
      const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = Math.min(dt, 0.1) / n;
      for (let i = 0; i < n; i++) {
        armSpr(R, 'hl', 'hlv', fL * M.hem, M.hk, M.hz, h); armSpr(R, 'hr', 'hrv', fR * M.hem, M.hk, M.hz, h);
        armSpr(R, 'sw', 'swv', sw0, 90, 0.35, h); armSpr(R, 'dp', 'dpv', 0, 150, 0.3, h); armSpr(R, 'cp', 'cpv', 0, 170, 0.28, h);
        armSpr(R, 'al', 'alv', aL, 170, 0.5, h); armSpr(R, 'ar', 'arv', aR, 170, 0.5, h); armSpr(R, 'by', 'byv', 0, 200, 0.3, h);
      }
      R.dp = clamp(R.dp, -1.5, 2.5); R.cp = clamp(R.cp, -0.06, 0.1); R.by = clamp(R.by, -2, 3);
    }
  }
  Q.aL = R.al; Q.aR = R.ar;
  // the hem over each leg: where that foot is across the wrap
  const W = A.chest.w, x0 = A.chest.x - W / 2;
  wr.mat = armMatOf(D); wr.hl = Math.max(0, R.hl); wr.hr = Math.max(0, R.hr); wr.sp = M.spread;
  wr.ul = Q.fxL != null ? clamp((Q.fxL - x0) / W, 0.05, 0.95) : 0.33; wr.ur = Q.fxR != null ? clamp((Q.fxR - x0) / W, 0.05, 0.95) : 0.67;
  wr.tilt = M.tilt ? clamp((wr.hl - wr.hr) * M.tilt / Math.max(20, W * 0.5), -0.08, 0.08) : 0;
  wr.slide = A.W * 0.5 * Math.sin(yaw * 0.62) * 0.75;
  wr.trail = rm ? 0 : R.sw; wr.dip = rm ? 0 : R.dp; wr.comp = rm ? 0 : R.cp; wr.capY = rm ? 0 : R.by;
  // (the sides flex with the squash: out a little as it squashes, in as it stretches)
  wr.flex = rm ? 0 : clamp(-(Q.sq || 0), -0.12, 0.12) * M.flex * W * 0.18;
  // the light: metal a band across on a turn, crystal one thin edge glint (none with Fewer effects or reduced motion)
  const tu = clamp(yaw / 0.62, -1, 1); wr.hiA = 0;
  if (!rm && !low && M.hi === 1 && Math.abs(tu) > 0.05) { wr.hiX = 0.65 + tu * 0.75; wr.hiA = Math.min(0.5, Math.abs(tu) * 0.6); wr.hiW = 0.16; }
  else if (!rm && !low && M.hi === 2) { wr.hiX = tu >= 0 ? 1.05 - Math.abs(tu) * 0.25 : 0.2 + Math.abs(tu) * 0.25; wr.hiA = 0.22 + Math.abs(tu) * 0.3; wr.hiW = 0.06; }
  return wr;
}
/* the motion's share of the pose (after arm30Pose, into its records): the chest dips and settles, gives on a landing (its hem
   held), tips a little with a rigid piece's push; each cap bounces on a landing */
function arm30PoseMove(out, wr) {
  const C = out.chest; C.y += wr.dip + C.h * wr.comp * 0.5; C.scaleY = 1 - wr.comp; C.r = wr.tilt;
  out.left.y += wr.capY; out.right.y += wr.capY;
  return out;
}
/* Canvas2D, inside the caller's body transform (pet units * k): the visible quads, chest first (the far cap before the
   near one is the caller's order: pass order) from the family's picture */
function arm30Draw2D(c, im, Q, k, sc, order, wr) {
  if (!im || !Q) return;
  for (const i of order || [0, 1, 2]) { const a = Q[i]; if (!a || !a.visible) continue; const f = a.uv, X = a.x * k, Y = a.y * k, W = a.w * k, H = a.h * k;
    if (i === 0 && wr && arm30Warped(wr)) { arm30Warp2D(c, im, a, k, sc, wr); continue; }
    if (a.r) { c.save(); c.translate(X, Y); c.rotate(a.r); c.drawImage(im, f[0] * sc, f[1] * sc, f[2] * sc, f[3] * sc, -W / 2, -H / 2, W, H); c.restore(); }
    else c.drawImage(im, f[0] * sc, f[1] * sc, f[2] * sc, f[3] * sc, X - W / 2, Y - H / 2, W, H); }
}
/* v602: the chest's motion on the 2D drawing (as the GPU's vertex warp, 02h VSR: the slide round on a turn, the hem lifted over
   each stepping leg, the trail and the sides' flex), as a few strips of the picture: ARMW_STRIPS across, each in two (the
   upper part held, the lower one stretched to the lifted hem); drawn whole when it is not moving */
const ARMW_STRIPS = 8, ARMW_SPLIT = 0.42;
const arm30Warped = wr => Math.abs(wr.slide) > 0.3 || wr.hl > 0.25 || wr.hr > 0.25 || Math.abs(wr.trail) > 0.3 || Math.abs(wr.flex) > 0.4;   // (under about a third of a unit: drawn whole)
// (the warp at (u, v) across the quad, 0..1: its x and y offsets, units)
const armWy = v => { const q = clamp((v - 0.3) / 0.7, 0, 1); return q * q * (3 - 2 * q); };
function armWarpX(wr, u, v) { const sd = u * 2 - 1, tp = 1 - v; return wr.slide * Math.sin(Math.PI * u) + wr.trail * armWy(v) + wr.flex * sd * Math.abs(sd) * tp * tp; }
function armWarpY(wr, u, v) { const a = (u - wr.ul) / wr.sp, b = (u - wr.ur) / wr.sp; return -(wr.hl * Math.exp(-a * a) + wr.hr * Math.exp(-b * b)) * armWy(v); }
function arm30Warp2D(c, im, a, k, sc, wr) {
  const f = a.uv, W = a.w, H = a.h, N = ARMW_STRIPS, ov = 0.6 / Math.max(k, 0.01);
  c.save(); c.translate(a.x * k, a.y * k); if (a.r) c.rotate(a.r);
  for (let j = 0; j < N; j++) { const u0 = j / N, u1 = (j + 1) / N, um = (u0 + u1) / 2;
    for (let p = 0; p < 2; p++) { const v0 = p ? ARMW_SPLIT : 0, v1 = p ? 1 : ARMW_SPLIT, vm = (v0 + v1) / 2;
      const xa = (u0 - 0.5) * W + armWarpX(wr, u0, vm), xb = (u1 - 0.5) * W + armWarpX(wr, u1, vm);
      const ya = (v0 - 0.5) * H + armWarpY(wr, um, v0), yb = (v1 - 0.5) * H + armWarpY(wr, um, v1);
      if (!(xb > xa && yb > ya)) continue;
      c.drawImage(im, (f[0] + f[2] * u0) * sc, (f[1] + f[3] * v0) * sc, f[2] * (u1 - u0) * sc, f[3] * (v1 - v0) * sc, xa * k, ya * k, (xb - xa + (j < N - 1 ? ov : 0)) * k, (yb - ya + (p ? 0 : ov)) * k); } }
  c.restore();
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
  const D = ARM_BY_ID[id]; if (!arm30Is(D)) return ''; const im = ARM30_ATLAS.img(D.fam); if (!im) { ARM30_ATLAS.want(D.fam, true); return ''; }
  const hit = ARM30_ICONS.get(id); if (hit) return hit;
  const P3 = ['left', 'chest', 'right'], S = D.src, x0 = Math.min(...P3.map(k => S[k][0])), y0 = Math.min(...P3.map(k => S[k][1])), x1 = Math.max(...P3.map(k => S[k][0] + S[k][2])), y1 = Math.max(...P3.map(k => S[k][1] + S[k][3]));
  const pad = (x1 - x0) * 0.012, q = ARM30_ICON_W / (x1 - x0 + pad * 2), W = ARM30_ICON_W, H = Math.round((y1 - y0 + pad * 2) * q);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high';
  const sc = ARM30_ATLAS.scale(D.fam);
  for (const k of P3) { const f = D.uv[k], r = S[k]; c.drawImage(im, f[0] * sc, f[1] * sc, f[2] * sc, f[3] * sc, (r[0] - x0 + pad) * q, (r[1] - y0 + pad) * q, r[2] * q, r[3] * q); }
  let url = ''; try { url = cv.toDataURL('image/png'); } catch (e) { url = ''; } cv.width = cv.height = 0;
  if (url) ARM30_ICONS.set(id, url); return url;
}

/* ---- the development fixture: all seventy selectable without touching anyone's bag ----
   Developer tools > Armour gallery turns it on for this session only (never saved): the Armour tab then shows all 70 (v601)
   designs (at their own starting rank) and tapping one tries it on the pet in the preview; nothing is given, worn or saved.
   The shoulder/chest switches hide a part on every pet drawn (for checking each part alone); also session only */
let ARM_DEV = false;
const ARM30_HIDE = { left: false, right: false, chest: false };
function armDevSet(on) { ARM_DEV = !!on; if (!ARM_DEV) { ARM30_HIDE.left = ARM30_HIDE.right = ARM30_HIDE.chest = false; } if (typeof armTouch === 'function') armTouch(); return ARM_DEV; }
function arm30Hide(part, on) { if (part in ARM30_HIDE) ARM30_HIDE[part] = !!on; if (typeof armTouch === 'function') armTouch(); return ARM30_HIDE[part]; }
if (typeof self !== 'undefined') self.ARMOUR30 = { V: ARM30_V, ITEMS: ARM30_ITEMS, IDS: ARM30_IDS, RANK: ARM30_RANK, FAMS: ARM30_FAMS, ROLE: ARM30_ROLE,
  /* v601: the whole wraparound catalogue (70), its families (13), the designs a rank, the forty alone, any id clash met */
  ALL: ARMW_ITEMS, ALL_IDS: ARMW_IDS, ALL_RANK: ARMW_RANK, ALL_FAMS: ARMW_FAMS, FAM_ORDER: ARMW_FAM_ORDER, ITEMS40: ARM40_ITEMS, FAMS40: ARM40_FAMS, CLASH: ARMW_CLASH, join: armWrapJoin, texOf: armTexOf, deep: ARMW_DEEP, hash: arm30Hash, pick: arm30Pick, pair: arm30Pair, ATLAS: ARM30_ATLAS, preload: arm30Preload,
  buffer: arm30Buffer, layout: arm30Layout, anchor: arm30Anchor, poseRec: arm30PoseRec, pose: arm30Pose, /* v602 */ motion: arm30Motion, poseMove: arm30PoseMove, warpX: armWarpX, warpY: armWarpY, wrapRec: arm30WrapRec, matOf: armMatOf, MAT: ARMW_MAT, strip: arm30Strip, iconURL: arm30IconURL, dev: armDevSet, hide: arm30Hide, HIDE: ARM30_HIDE, get devOn() { return ARM_DEV; } };
