/* ---------- (v603 HG2) Cocopets · Headgears II: forty more headpieces in eight families, in the same Headgears slot ----------
   The user's second headgear kit (headgears-40.json, kept verbatim in tools/headgear-fit/headgears-40.json): eight families of
   five (Enchanted Grove, Tide Court, Lantern Festival, Royal Workshop, Winter Palace, Night Court, Storybook Atelier, Sun
   Temple), 4 Common, 4 Uncommon, 8 Rare, 8 Epic, 8 Legendary and 8 Mythic designs, each with an optional Armour II styling
   pairing (armourId: shown in the item card as "Pairs with", nothing more: no bonus, unlock, auto-equip or requirement).
   One registry: the forty join HG_BY_ID by id (hgJoin40, below) beside the original 32 (03b3, kept exactly as they were: their
   rows, atlas, cells, fit and saves). An id or code already held by a design (one of the 32, by our id or the kit's own id
   for it, or a design of a later expansion) is never replaced: reported in HG_CLASH, never merged; the same design loaded again
   adds nothing (HG_ALL holds each once). HG_ALL is the whole catalogue (72: the 32 in their order, then the forty in the kit's),
   HG_RANK_ALL its designs of each rank read from each design's own rank (8/8/16/16/12/12).
   Drops (03b rollAccessory -> hgDropPick): slot, rank and every stat exactly as before, then a separate appearance pick, uniform
   among ALL the designs of the rolled rank (old and new), from a hash of the new item's id (so no gameplay roll moves). The old
   Necklace conversion keeps the original 32-design mapping (03b3 hgLegacy / hgPick, unchanged), and an owned piece keeps its
   saved design (never rerolled); an unknown design id (a later version's) is kept on disk as it is and shown as its legacy
   design meanwhile (03b3 hgDesignId).
   Art: tools/headgear40-pack.py packs each family's sheet into one 1024 x 512 texture (assets/headgear/hg-<family>.webp, a
   half-size PNG fallback; 3 x 2 cells, each design at the kit's own rectangle with its aspect kept in 316 x 232, 24 px gaps,
   power of two so the GPU mip-maps it), fetched only when a pet wears or previews that family, a menu shows it or someone
   waits for it; a picture arriving after its selection moved on is let go (hgFamNeeded); shared by every pet; the GPU keeps a
   few family textures at once (02h, least recently drawn let go), and the active team's are put on the GPU ahead
   (hg40Preload -> PetGL.warmHg) so a switch mid-fight uploads nothing. The menu pictures are the same cells (the kit's sprites,
   which are the sheets' pixels at the kit's rectangles: checked by the packer).
   Fit: the kit's placeHeadgear (hgKitPlace, its maths unchanged) on the game's head socket: the forehead socket the v599 fit
   designs use (HG_SOCK: 12 % of the bare head width over the eyes, no lower than 22 % under the skull's top), eyeTop the top
   of the highest fully open eye (an HQ pet's 12 % bigger) and eyeHalfSpan the farther outer eye edge from the centre line, in
   the rig's own units (hgSocket40), so the band keeps at least 4 % of the head width over the eyes while decorations outside
   the eyes (the Oni Kabuto's tassels, the Kitsune Crest's bells) may hang lower beside them (the kit's eyeBands); then, as for
   the 32 (v599's rule), the band's middle no higher than 3 % under the skull's top: on the rare pets whose eyes are almost at the
   skull's top that wins (the band rests just over the eyes rather than float over the head). ---------- */
const HG40_V = 603;   // (the family textures' cache key)
const HG40_TW = 1024, HG40_TH = 512;
const HG40_FAMS = { grove: { name: 'Enchanted Grove', code: 'G' }, tide: { name: 'Tide Court', code: 'T' }, festival: { name: 'Lantern Festival', code: 'F' }, workshop: { name: 'Royal Workshop', code: 'M' },
  winter: { name: 'Winter Palace', code: 'I' }, night: { name: 'Night Court', code: 'N' }, storybook: { name: 'Storybook Atelier', code: 'S' }, sun: { name: 'Sun Temple', code: 'A' } };
const HG40_FAM_ORDER = Object.keys(HG40_FAMS);
/* the kit's own ids for the original 32 (its headgears.json; ours are their codes): an expansion may never take one */
const HG_KIT32 = {"T01":"hg_fern","T02":"hg_clover","T03":"hg_nerissa","T04":"hg_mariposa","T05":"hg_opal","T06":"hg_briar","T07":"hg_isolde","T08":"hg_amora","C01":"hg_rook","C02":"hg_coco","C03":"hg_oakheart","C04":"hg_sapphire","C05":"hg_imperial","C06":"hg_ember","C07":"hg_solstice","C08":"hg_cassiopeia","W01":"hg_hazel","W02":"hg_harvest","W03":"hg_toadstool","W04":"hg_blue_quill","W05":"hg_morgana","W06":"hg_mintleaf","W07":"hg_belladonna","W08":"hg_selene","V01":"hg_scout","V02":"hg_fjord","V03":"hg_taurus","V04":"hg_mariner","V05":"hg_berserker","V06":"hg_glacier","V07":"hg_loki","V08":"hg_thor"};
/* the forty (printed by tools/headgear40-pack.py from the kit's catalogue): code, id (the kit's stable id: what a save stores),
   name, family, starting rank (ACC_R's index), style, description, the kit's rect on its sheet [x, y, w, h] (top-left), anchor
   (fractions of rect), widthInHeads, eyeBands ([half eye span in head widths, the deepest covered row as a fraction of the
   rect's height]), armourId (the optional Armour II pairing), the packed frame on its family texture, and lo (the art's lower
   edge across the rect, 21 samples) */
const HG40_ROWS = [
  ["HG01", "hg_acorn_beret", "Acorn Beret", "grove", 0, "Beret", "Quilted leather forms an acorn cap. A sprig of oak and a white flower sit just above the seam.", [12, 14, 431, 324], [0.5, 0.7836], 0.88, [[0.24, 0.963], [0.245, 0.963], [0.265, 0.9723], [0.29, 0.9846], [0.31, 0.9877], [0.325, 0.9877], [0.36, 0.9877], [0.41, 0.9877]], "armour_acorn_scout", [16, 12, 309, 232], [0.806, 0.883, 0.978, 0.981, 0.963, 0.948, 0.935, 0.926, 0.92, 0.917, 0.917, 0.92, 0.923, 0.932, 0.941, 0.957, 0.975, 0.981, 0.914, 0.88, 0.799]],
  ["HG02", "hg_honeycomb_crown", "Honeycomb Crown", "grove", 2, "Crown", "Pearls of honey tip two antennae above a row of amber cells and a white blossom.", [465, 20, 417, 313], [0.5, 0.7676], 0.82, [[0.24, 0.9457], [0.245, 0.9457], [0.265, 0.9521], [0.29, 0.9617], [0.31, 0.9713], [0.325, 0.9745], [0.36, 0.9873], [0.41, 0.9873]], "armour_honey_queen", [357, 12, 309, 232], [0.84, 0.981, 0.981, 0.962, 0.946, 0.933, 0.927, 0.92, 0.917, 0.914, 0.911, 0.914, 0.917, 0.92, 0.927, 0.936, 0.946, 0.962, 0.981, 0.981, 0.843]],
  ["HG03", "hg_orchid_fascinator", "Orchid Fascinator", "grove", 3, "Fascinator", "A silk orchid tipped in cream leans into a sweep of fuchsia feathers. Three pearls sit above the green band.", [904, 12, 434, 329], [0.5, 0.7825], 0.93, [[0.24, 0.9575], [0.245, 0.9605], [0.265, 0.9666], [0.29, 0.9818], [0.31, 0.9879], [0.325, 0.9879], [0.36, 0.9879], [0.41, 0.9879]], "armour_orchid_waltz", [700, 12, 306, 232], [0.745, 0.933, 0.933, 0.982, 0.982, 0.957, 0.939, 0.927, 0.918, 0.912, 0.912, 0.912, 0.915, 0.924, 0.936, 0.951, 0.976, 0.982, 0.888, 0.802, 0.754]],
  ["HG04", "hg_autumn_antlers", "Autumn Antlers", "grove", 4, "Antler crown", "Copper antlers branch above a bed of maple leaves and a teardrop of amber.", [16, 353, 422, 376], [0.5, 0.825], 1, [[0.24, 0.9522], [0.245, 0.9522], [0.265, 0.9575], [0.29, 0.9655], [0.31, 0.9708], [0.325, 0.9735], [0.36, 0.9841], [0.41, 0.9894]], "armour_autumn_stag", [40, 268, 260, 232], [0.729, 0.931, 0.984, 0.979, 0.963, 0.949, 0.941, 0.934, 0.928, 0.926, 0.923, 0.926, 0.928, 0.936, 0.941, 0.952, 0.968, 0.984, 0.984, 0.862, 0.721]],
  ["HG05", "hg_luna_moth_tiara", "Luna Moth Tiara", "grove", 5, "Winged tiara", "Lilac eyespots shimmer across mint moth wings. Two fine gold antennae curl above the teal jewel.", [455, 368, 437, 346], [0.5, 0.7845], 0.99, [[0.24, 0.9307], [0.245, 0.9307], [0.265, 0.9394], [0.29, 0.948], [0.31, 0.9567], [0.325, 0.9625], [0.36, 0.9856], [0.41, 0.9914]], "armour_luna_moth", [365, 268, 293, 232], [0.751, 0.78, 0.986, 0.986, 0.954, 0.934, 0.919, 0.908, 0.899, 0.893, 0.893, 0.893, 0.899, 0.905, 0.916, 0.934, 0.954, 0.983, 0.986, 0.783, 0.754]],
  ["HT01", "hg_shell_sailor_cap", "Shell Sailor Cap", "tide", 1, "Sailor cap", "A pink spiral shell pins the cream folds to a teal band between two pearls.", [12, 37, 430, 310], [0.5, 0.7789], 0.89, [[0.24, 0.9581], [0.245, 0.9613], [0.265, 0.9678], [0.29, 0.9807], [0.31, 0.9871], [0.325, 0.9871], [0.36, 0.9871], [0.41, 0.9871]], "armour_nautilus", [12, 14, 316, 228], [0.668, 0.735, 0.829, 0.981, 0.971, 0.952, 0.939, 0.929, 0.923, 0.919, 0.916, 0.919, 0.923, 0.929, 0.939, 0.952, 0.971, 0.984, 0.806, 0.729, 0.665]],
  ["HT02", "hg_koi_tiara", "Koi Tiara", "tide", 2, "Tiara", "An orange koi leaps through glazed blue waves towards a round red jewel.", [454, 28, 433, 328], [0.5, 0.7717], 0.83, [[0.24, 0.9482], [0.245, 0.9482], [0.265, 0.9543], [0.29, 0.9635], [0.31, 0.9726], [0.325, 0.9787], [0.36, 0.9879], [0.41, 0.9879]], "armour_koi_parade", [359, 12, 306, 232], [0.848, 0.982, 0.982, 0.963, 0.948, 0.936, 0.927, 0.921, 0.918, 0.915, 0.912, 0.915, 0.918, 0.921, 0.93, 0.939, 0.951, 0.966, 0.982, 0.982, 0.744]],
  ["HT03", "hg_corsairs_tricorn", "Corsair\u2019s Tricorn", "tide", 3, "Tricorn", "A scarlet plume curls over a navy tricorn with an anchor and a loop of gold braid.", [899, 12, 435, 361], [0.5, 0.8274], 1.04, [[0.24, 0.9557], [0.245, 0.9557], [0.265, 0.9585], [0.29, 0.964], [0.31, 0.9696], [0.325, 0.9723], [0.36, 0.9862], [0.41, 0.989]], "armour_scarlet_corsair", [713, 12, 280, 232], [0.814, 0.892, 0.961, 0.983, 0.97, 0.958, 0.947, 0.942, 0.936, 0.934, 0.931, 0.934, 0.936, 0.942, 0.947, 0.958, 0.97, 0.983, 0.964, 0.892, 0.812]],
  ["HT04", "hg_jellyfish_bonnet", "Jellyfish Bonnet", "tide", 4, "Bonnet", "Pearl chains drape over an iridescent bell. Three blue drops rest on the lilac frills.", [12, 406, 430, 356], [0.5, 0.7982], 0.94, [[0.24, 0.9495], [0.245, 0.9523], [0.265, 0.9579], [0.29, 0.9692], [0.31, 0.9776], [0.325, 0.9832], [0.36, 0.9888], [0.41, 0.9888]], "armour_jellyfish_veil", [30, 268, 280, 232], [0.857, 0.927, 0.98, 0.983, 0.966, 0.949, 0.935, 0.924, 0.919, 0.913, 0.91, 0.913, 0.919, 0.927, 0.935, 0.949, 0.966, 0.986, 0.983, 0.933, 0.871]],
  ["HT05", "hg_kraken_crown", "Kraken Crown", "tide", 5, "Crown", "An octopus in gold coils teal tentacles into crown points above a pair of little shells.", [454, 385, 432, 398], [0.5, 0.8173], 0.95, [[0.24, 0.9423], [0.245, 0.9423], [0.265, 0.9498], [0.29, 0.9573], [0.31, 0.9649], [0.325, 0.9724], [0.36, 0.99], [0.41, 0.9925]], "armour_krakens_grasp", [386, 268, 252, 232], [0.786, 0.864, 0.987, 0.982, 0.957, 0.942, 0.93, 0.922, 0.915, 0.912, 0.917, 0.912, 0.915, 0.92, 0.93, 0.942, 0.957, 0.98, 0.987, 0.869, 0.791]],
  ["HF01", "hg_festival_knot", "Festival Knot", "festival", 0, "Headband", "Vermilion and indigo cords loop around a lucky bell, with a blossom on each side.", [14, 31, 432, 279], [0.5, 0.7465], 0.89, [[0.24, 0.9427], [0.245, 0.9427], [0.265, 0.9463], [0.29, 0.957], [0.31, 0.9678], [0.325, 0.9714], [0.36, 0.9893], [0.41, 0.9893]], "armour_lantern_dance", [12, 26, 316, 204], [0.839, 0.971, 0.982, 0.968, 0.946, 0.935, 0.921, 0.918, 0.903, 0.903, 0.9, 0.903, 0.907, 0.914, 0.918, 0.932, 0.946, 0.968, 0.982, 0.971, 0.835]],
  ["HF02", "hg_bamboo_kasa", "Bamboo Kasa", "festival", 2, "Straw hat", "Bands of braided straw circle a green cone. A gilt bamboo leaf marks the front.", [460, 12, 449, 317], [0.5, 0.8454], 1.1, [[0.24, 0.9717], [0.245, 0.9717], [0.265, 0.9717], [0.29, 0.9748], [0.31, 0.978], [0.325, 0.978], [0.36, 0.978], [0.41, 0.9843]], "armour_bamboo_guard", [354, 16, 316, 223], [0.972, 0.984, 0.981, 0.975, 0.972, 0.968, 0.965, 0.962, 0.962, 0.959, 0.959, 0.959, 0.962, 0.962, 0.965, 0.968, 0.972, 0.978, 0.981, 0.984, 0.972]],
  ["HF03", "hg_crane_fan", "Crane Fan", "festival", 3, "Fan headdress", "Two white cranes face a red sun on a folding fan. Gold clouds curl around the ruby clasp.", [921, 14, 435, 313], [0.5, 0.809], 0.95, [[0.24, 0.9553], [0.245, 0.9585], [0.265, 0.9649], [0.29, 0.9777], [0.31, 0.9873], [0.325, 0.9873], [0.36, 0.9873], [0.41, 0.9873]], "armour_crane_duet", [695, 14, 316, 227], [0.527, 0.808, 0.831, 0.981, 0.981, 0.958, 0.939, 0.927, 0.92, 0.92, 0.939, 0.92, 0.917, 0.927, 0.939, 0.955, 0.981, 0.981, 0.834, 0.808, 0.53]],
  ["HF04", "hg_oni_kabuto", "Oni Kabuto", "festival", 4, "Samurai helm", "A red demon crest sits between gilded horns. Thick silk knots finish the black lacquer plates.", [12, 348, 436, 402], [0.5, 0.7789], 1.06, [[0.24, 0.9005], [0.245, 0.903], [0.265, 0.9105], [0.29, 0.918], [0.31, 0.9229], [0.325, 0.9801], [0.36, 0.9901], [0.41, 0.9901]], "armour_oni_warden", [44, 268, 252, 232], [0.664, 0.96, 0.983, 0.985, 0.98, 0.91, 0.896, 0.883, 0.876, 0.873, 0.871, 0.873, 0.878, 0.883, 0.896, 0.91, 0.98, 0.985, 0.983, 0.958, 0.664]],
  ["HF05", "hg_kitsune_crest", "Kitsune Crest", "festival", 5, "Fox headdress", "Red-tipped fox tails fan around a tiny white festival mask. Bells hang from each braided knot.", [462, 341, 445, 416], [0.5, 0.7778], 1.17, [[0.24, 0.9183], [0.245, 0.9231], [0.265, 0.9327], [0.29, 0.9375], [0.31, 0.9375], [0.325, 0.9856], [0.36, 0.9928], [0.41, 0.9928]], "armour_nine_tails", [388, 268, 248, 232], [0.685, 0.752, 0.925, 0.983, 0.986, 0.974, 0.925, 0.873, 0.863, 0.858, 0.858, 0.858, 0.863, 0.87, 0.921, 0.933, 0.988, 0.986, 0.925, 0.757, 0.685]],
  ["HM01", "hg_aviator_cap", "Aviator Cap", "workshop", 1, "Flight cap", "Brass wings and blue goggles sit above a turned-up shearling cuff.", [15, 40, 419, 278], [0.5, 0.7349], 0.98, [[0.24, 0.9137], [0.245, 0.9137], [0.265, 0.9245], [0.29, 0.9317], [0.31, 0.9425], [0.325, 0.9497], [0.36, 0.9677], [0.41, 0.9857]], "armour_ace_pilot", [12, 23, 316, 210], [0.392, 0.968, 0.978, 0.964, 0.935, 0.914, 0.896, 0.888, 0.878, 0.874, 0.871, 0.874, 0.878, 0.888, 0.899, 0.917, 0.935, 0.964, 0.978, 0.964, 0.396]],
  ["HM02", "hg_conductors_cap", "Conductor\u2019s Cap", "workshop", 2, "Peaked cap", "A brass headlamp shines between two tiny red driving wheels on emerald velvet.", [449, 31, 441, 296], [0.5, 0.8106], 0.97, [[0.24, 0.973], [0.245, 0.973], [0.265, 0.9764], [0.29, 0.9798], [0.31, 0.9832], [0.325, 0.9865], [0.36, 0.9899], [0.41, 0.9899]], "armour_emerald_express", [354, 22, 316, 212], [0.51, 0.581, 0.983, 0.983, 0.98, 0.97, 0.963, 0.956, 0.949, 0.949, 0.946, 0.946, 0.953, 0.956, 0.963, 0.97, 0.98, 0.983, 0.983, 0.584, 0.51]],
  ["HM03", "hg_clockmakers_top_hat", "Clockmaker\u2019s Top Hat", "workshop", 3, "Top hat", "Two brass gears frame a clock face above a blue jewel and gold bow.", [902, 12, 413, 335], [0.5, 0.8067], 0.86, [[0.24, 0.9642], [0.245, 0.9642], [0.265, 0.9702], [0.29, 0.9762], [0.31, 0.9851], [0.325, 0.9881], [0.36, 0.9881], [0.41, 0.9881]], "armour_clockmaker", [710, 12, 286, 232], [0.833, 0.901, 0.982, 0.979, 0.964, 0.952, 0.946, 0.94, 0.937, 0.934, 0.934, 0.934, 0.937, 0.943, 0.949, 0.955, 0.967, 0.982, 0.982, 0.901, 0.827]],
  ["HM04", "hg_thunder_helm", "Thunder Helm", "workshop", 4, "Turbine helm", "Two gold lightning bolts rise from brushed steel. Amber turbines flank the central rotor.", [12, 390, 425, 336], [0.5, 0.7941], 0.97, [[0.24, 0.9435], [0.245, 0.9465], [0.265, 0.9524], [0.29, 0.9614], [0.31, 0.9673], [0.325, 0.9762], [0.36, 0.9881], [0.41, 0.9881]], "armour_thunder_drive", [24, 268, 293, 232], [0.795, 0.896, 0.982, 0.982, 0.964, 0.946, 0.932, 0.923, 0.914, 0.908, 0.908, 0.908, 0.914, 0.923, 0.932, 0.946, 0.961, 0.982, 0.982, 0.893, 0.798]],
  ["HM05", "hg_orrery_hat", "Orrery Hat", "workshop", 5, "Witch hat", "Gold rings circle a blue planet on a violet star chart. One small star hangs from the tip.", [459, 359, 420, 399], [0.5, 0.7909], 1.01, [[0.24, 0.9098], [0.245, 0.9123], [0.265, 0.9173], [0.29, 0.9224], [0.31, 0.9299], [0.325, 0.9349], [0.36, 0.9474], [0.41, 0.9725]], "armour_grand_orrery", [390, 268, 244, 232], [0.96, 0.987, 0.975, 0.95, 0.93, 0.915, 0.902, 0.895, 0.887, 0.882, 0.88, 0.882, 0.885, 0.892, 0.902, 0.912, 0.927, 0.947, 0.972, 0.985, 0.965]],
  ["HI01", "hg_holly_nightcap", "Holly Nightcap", "winter", 0, "Nightcap", "Twin bells sit beneath the holly on a velvet cap embroidered with gold snowflakes.", [12, 18, 442, 323], [0.5, 0.797], 0.96, [[0.24, 0.9536], [0.245, 0.9536], [0.265, 0.9598], [0.29, 0.966], [0.31, 0.9753], [0.325, 0.9815], [0.36, 0.9908], [0.41, 0.9908]], "armour_holly_cape", [12, 12, 316, 231], [0.805, 0.954, 0.985, 0.978, 0.963, 0.947, 0.941, 0.932, 0.929, 0.926, 0.923, 0.923, 0.926, 0.932, 0.941, 0.95, 0.966, 0.985, 0.985, 0.684, 0.613]],
  ["HI02", "hg_snowdrop_bow", "Snowdrop Bow", "winter", 2, "Bow", "A sapphire snowflake pins a blue bow to two fans of ivory lace.", [466, 12, 438, 336], [0.5, 0.7637], 0.83, [[0.24, 0.9495], [0.245, 0.9495], [0.265, 0.9584], [0.29, 0.9733], [0.31, 0.9852], [0.325, 0.9881], [0.36, 0.9881], [0.41, 0.9881]], "armour_frost_ribbon", [361, 12, 302, 232], [0.717, 0.875, 0.982, 0.976, 0.952, 0.935, 0.926, 0.917, 0.908, 0.905, 0.902, 0.905, 0.908, 0.917, 0.926, 0.938, 0.952, 0.976, 0.982, 0.881, 0.72]],
  ["HI03", "hg_swan_tiara", "Swan Tiara", "winter", 3, "Tiara", "The necks of two pearl-white swans form a heart above a diamond-cut amethyst.", [916, 14, 437, 332], [0.5, 0.7976], 0.88, [[0.24, 0.9398], [0.245, 0.9428], [0.265, 0.9488], [0.29, 0.9579], [0.31, 0.9669], [0.325, 0.9729], [0.36, 0.991], [0.41, 0.991]], "armour_swan_lake", [701, 12, 305, 232], [0.59, 0.925, 0.985, 0.967, 0.949, 0.934, 0.922, 0.916, 0.913, 0.907, 0.931, 0.907, 0.91, 0.916, 0.922, 0.934, 0.949, 0.967, 0.985, 0.925, 0.59]],
  ["HI04", "hg_aurora_hat", "Aurora Hat", "winter", 4, "Witch hat", "Northern lights curl around the folded tip. A polar star pins the soft blue fur trim.", [18, 373, 429, 386], [0.5, 0.8254], 1, [[0.24, 0.9508], [0.245, 0.9508], [0.265, 0.956], [0.29, 0.9586], [0.31, 0.9612], [0.325, 0.9664], [0.36, 0.9741], [0.41, 0.9897]], "armour_aurora_mantle", [41, 268, 258, 232], [0.915, 0.979, 0.987, 0.974, 0.959, 0.948, 0.938, 0.933, 0.927, 0.925, 0.922, 0.922, 0.927, 0.93, 0.938, 0.946, 0.959, 0.972, 0.984, 0.979, 0.912]],
  ["HI05", "hg_glacier_crown", "Glacier Crown", "winter", 5, "Crystal crown", "Ice towers rise behind a silver snowflake, with sapphire windows and narrow gold arches.", [471, 360, 427, 413], [0.5, 0.8127], 0.9, [[0.24, 0.9419], [0.245, 0.9419], [0.265, 0.9468], [0.29, 0.954], [0.31, 0.9589], [0.325, 0.9637], [0.36, 0.9783], [0.41, 0.9928]], "armour_glacier_keep", [392, 268, 240, 232], [0.877, 0.988, 0.981, 0.961, 0.947, 0.935, 0.927, 0.92, 0.915, 0.913, 0.91, 0.913, 0.915, 0.92, 0.927, 0.937, 0.949, 0.964, 0.983, 0.988, 0.622]],
  ["HN01", "hg_raven_courier", "Raven Courier", "night", 1, "Feather cap", "A letter sealed in red wax pins two long raven feathers to the wine-red band.", [12, 30, 430, 339], [0.5, 0.8008], 0.89, [[0.24, 0.9499], [0.245, 0.9499], [0.265, 0.9558], [0.29, 0.9647], [0.31, 0.9735], [0.325, 0.9824], [0.36, 0.9912], [0.41, 0.9912]], "armour_raven_post", [23, 12, 294, 232], [0.794, 0.879, 0.985, 0.976, 0.956, 0.941, 0.932, 0.923, 0.917, 0.914, 0.929, 0.914, 0.92, 0.923, 0.932, 0.944, 0.959, 0.976, 0.985, 0.879, 0.802]],
  ["HN02", "hg_gargoyle_helm", "Gargoyle Helm", "night", 2, "Helm", "A green-eyed stone cat keeps watch between two towers and a sprig of ivy.", [454, 32, 436, 334], [0.5, 0.7841], 0.87, [[0.24, 0.9402], [0.245, 0.9402], [0.265, 0.9462], [0.29, 0.9551], [0.31, 0.9611], [0.325, 0.9641], [0.36, 0.9821], [0.41, 0.9911]], "armour_gargoyle_watch", [360, 12, 303, 232], [0.614, 0.985, 0.976, 0.958, 0.943, 0.934, 0.925, 0.919, 0.916, 0.913, 0.916, 0.913, 0.913, 0.919, 0.925, 0.934, 0.943, 0.958, 0.976, 0.985, 0.611]],
  ["HN03", "hg_velvet_masquerade", "Velvet Masquerade", "night", 3, "Feather diadem", "Three rubies sit below a spray of wine and gold feathers edged with black lace.", [902, 12, 434, 375], [0.5, 0.8135], 0.9, [[0.24, 0.9574], [0.245, 0.96], [0.265, 0.9627], [0.29, 0.9707], [0.31, 0.976], [0.325, 0.9814], [0.36, 0.9894], [0.41, 0.9894]], "armour_masquerade", [719, 12, 269, 232], [0.779, 0.877, 0.984, 0.981, 0.965, 0.955, 0.947, 0.939, 0.933, 0.931, 0.931, 0.931, 0.933, 0.939, 0.944, 0.952, 0.965, 0.981, 0.984, 0.893, 0.629]],
  ["HN04", "hg_lantern_witch_hat", "Lantern Witch Hat", "night", 4, "Witch hat", "A green wisp glows in a silver lantern set into the curled brim of a midnight-blue hat.", [12, 416, 429, 385], [0.5, 0.8363], 1.01, [[0.24, 0.9585], [0.245, 0.9611], [0.265, 0.9637], [0.29, 0.9689], [0.31, 0.9741], [0.325, 0.9793], [0.36, 0.9871], [0.41, 0.9897]], "armour_soul_lantern", [41, 268, 259, 232], [0.803, 0.979, 0.984, 0.982, 0.971, 0.958, 0.951, 0.943, 0.938, 0.932, 0.932, 0.932, 0.938, 0.943, 0.951, 0.961, 0.974, 0.984, 0.987, 0.982, 0.808]],
  ["HN05", "hg_rose_window_tiara", "Rose Window Tiara", "night", 5, "Glass tiara", "A pink glass rose fills a Gothic window framed by golden spires and violet panes.", [461, 399, 421, 419], [0.5, 0.8194], 0.88, [[0.24, 0.9428], [0.245, 0.9428], [0.265, 0.9475], [0.29, 0.9547], [0.31, 0.9595], [0.325, 0.9643], [0.36, 0.981], [0.41, 0.9905]], "armour_rose_cathedral", [395, 268, 233, 232], [0.902, 0.986, 0.981, 0.962, 0.947, 0.938, 0.928, 0.924, 0.919, 0.916, 0.914, 0.916, 0.919, 0.924, 0.928, 0.938, 0.947, 0.962, 0.981, 0.986, 0.897]],
  ["HS01", "hg_berry_bonnet", "Berry Bonnet", "storybook", 0, "Bonnet", "Golden seeds dot a gingham puff. A tiny strawberry holds the green bow above the cream lace.", [14, 15, 433, 345], [0.5, 0.8032], 0.91, [[0.24, 0.974], [0.245, 0.974], [0.265, 0.974], [0.29, 0.974], [0.31, 0.974], [0.325, 0.974], [0.36, 0.9856], [0.41, 0.9914]], "armour_strawberry_tart", [25, 12, 291, 232], [0.777, 0.983, 0.986, 0.971, 0.957, 0.948, 0.939, 0.959, 0.968, 0.928, 0.925, 0.925, 0.948, 0.968, 0.945, 0.948, 0.957, 0.971, 0.986, 0.983, 0.78]],
  ["HS02", "hg_jesters_bells", "Jester\u2019s Bells", "storybook", 2, "Jester cap", "Three curled points of diamond-patterned silk end in polished bells.", [462, 17, 440, 341], [0.5, 0.7919], 0.97, [[0.24, 0.9414], [0.245, 0.9414], [0.265, 0.9473], [0.29, 0.9561], [0.31, 0.9649], [0.325, 0.9707], [0.36, 0.9883], [0.41, 0.9913]], "armour_harlequin", [362, 12, 299, 232], [0.721, 0.762, 0.985, 0.982, 0.959, 0.941, 0.93, 0.921, 0.915, 0.912, 0.909, 0.909, 0.912, 0.921, 0.927, 0.938, 0.956, 0.982, 0.982, 0.762, 0.718]],
  ["HS03", "hg_music_box_hat", "Music Box Hat", "storybook", 3, "Pillbox hat", "An ivory keyboard curves around rose-pink satin. A golden winding key peeks over the top.", [914, 12, 440, 351], [0.5, 0.7806], 0.87, [[0.24, 0.9659], [0.245, 0.9687], [0.265, 0.983], [0.29, 0.983], [0.31, 0.983], [0.325, 0.9915], [0.36, 0.9915], [0.41, 0.9915]], "armour_music_box", [708, 12, 291, 232], [0.783, 0.977, 0.98, 0.96, 0.943, 0.932, 0.923, 0.917, 0.912, 0.909, 0.909, 0.912, 0.917, 0.923, 0.94, 0.957, 0.977, 0.983, 0.986, 0.892, 0.689]],
  ["HS04", "hg_heart_queens_crown", "Heart Queen\u2019s Crown", "storybook", 4, "Royal crown", "A heart ruby and silk bow sit between two gold chess pieces on a chequered velvet crown.", [12, 384, 438, 392], [0.5, 0.818], 0.9, [[0.24, 0.9592], [0.245, 0.9618], [0.265, 0.9669], [0.29, 0.9745], [0.31, 0.9796], [0.325, 0.9847], [0.36, 0.9924], [0.41, 0.9924]], "armour_queen_of_hearts", [41, 268, 259, 232], [0.934, 0.964, 0.987, 0.985, 0.969, 0.957, 0.946, 0.936, 0.931, 0.929, 0.926, 0.929, 0.931, 0.936, 0.946, 0.954, 0.967, 0.982, 0.987, 0.967, 0.936]],
  ["HS05", "hg_carousel_crown", "Carousel Crown", "storybook", 5, "Carnival crown", "Two white carousel horses face a pink crystal heart beneath a striped canopy.", [463, 375, 438, 411], [0.5, 0.8243], 0.95, [[0.24, 0.9441], [0.245, 0.9465], [0.265, 0.949], [0.29, 0.9538], [0.31, 0.9611], [0.325, 0.966], [0.36, 0.9782], [0.41, 0.9903]], "armour_dream_carousel", [388, 268, 247, 232], [0.535, 0.981, 0.985, 0.971, 0.956, 0.944, 0.934, 0.929, 0.925, 0.92, 0.92, 0.92, 0.925, 0.927, 0.934, 0.944, 0.954, 0.971, 0.985, 0.983, 0.535]],
  ["HA01", "hg_lotus_circlet", "Lotus Circlet", "sun", 1, "Circlet", "A blue lotus opens between pleated ivory fans and polished lapis cabochons.", [12, 50, 436, 266], [0.5, 0.7227], 0.82, [[0.24, 0.9399], [0.245, 0.9437], [0.265, 0.9474], [0.29, 0.9587], [0.31, 0.9662], [0.325, 0.9737], [0.36, 0.9888], [0.41, 0.9888]], "armour_lotus_keeper", [12, 31, 316, 193], [0.729, 0.981, 0.977, 0.955, 0.94, 0.929, 0.917, 0.91, 0.906, 0.902, 0.898, 0.902, 0.906, 0.91, 0.917, 0.929, 0.94, 0.955, 0.977, 0.981, 0.729]],
  ["HA02", "hg_cobra_diadem", "Cobra Diadem", "sun", 2, "Diadem", "A golden cobra spreads its hood above an emerald tipped with malachite scrolls.", [480, 12, 411, 342], [0.5, 0.7801], 0.8, [[0.24, 0.9416], [0.245, 0.9445], [0.265, 0.9503], [0.29, 0.9591], [0.31, 0.965], [0.325, 0.9737], [0.36, 0.9884], [0.41, 0.9913]], "armour_cobra_guard", [372, 12, 279, 232], [0.924, 0.985, 0.974, 0.956, 0.942, 0.93, 0.924, 0.918, 0.912, 0.912, 0.912, 0.909, 0.912, 0.918, 0.924, 0.93, 0.942, 0.956, 0.974, 0.982, 0.921]],
  ["HA03", "hg_scarab_diadem", "Scarab Diadem", "sun", 3, "Diadem", "A green scarab lifts a gold sun between wings of turquoise and blue enamel.", [923, 12, 445, 342], [0.5, 0.8068], 0.92, [[0.24, 0.9386], [0.245, 0.9416], [0.265, 0.9445], [0.29, 0.9533], [0.31, 0.9591], [0.325, 0.965], [0.36, 0.9796], [0.41, 0.9913]], "armour_winged_scarab", [702, 12, 302, 232], [0.535, 0.982, 0.985, 0.965, 0.947, 0.936, 0.927, 0.921, 0.915, 0.912, 0.933, 0.912, 0.915, 0.921, 0.927, 0.936, 0.947, 0.965, 0.985, 0.98, 0.532]],
  ["HA04", "hg_jackal_headdress", "Jackal Headdress", "sun", 4, "Ear headdress", "Two tall obsidian ears rise from a striped gold band. A winged turquoise stone rests between them.", [17, 369, 425, 394], [0.5, 0.817], 0.9, [[0.24, 0.9468], [0.245, 0.9468], [0.265, 0.9518], [0.29, 0.9569], [0.31, 0.962], [0.325, 0.9645], [0.36, 0.9721], [0.41, 0.9899]], "armour_anubis", [45, 268, 250, 232], [0.982, 0.985, 0.972, 0.962, 0.949, 0.942, 0.934, 0.929, 0.924, 0.921, 0.921, 0.921, 0.924, 0.929, 0.934, 0.942, 0.952, 0.962, 0.975, 0.985, 0.985]],
  ["HA05", "hg_phoenix_diadem", "Phoenix Diadem", "sun", 5, "Firebird diadem", "A golden firebird spreads its flame-red wings around a sunstone on a scarlet band.", [460, 366, 451, 401], [0.5, 0.8095], 0.95, [[0.24, 0.9377], [0.245, 0.9377], [0.265, 0.9427], [0.29, 0.9502], [0.31, 0.9577], [0.325, 0.9601], [0.36, 0.9776], [0.41, 0.9901]], "armour_solar_phoenix", [381, 268, 261, 232], [0.618, 0.983, 0.985, 0.968, 0.948, 0.935, 0.925, 0.918, 0.913, 0.91, 0.91, 0.91, 0.913, 0.918, 0.925, 0.938, 0.95, 0.968, 0.985, 0.978, 0.603]]
];
/* (v605) how each of the forty moves on a moving pet, by its kind (the catalogue's style), in the originals' own terms (03b3 hgPose):
   every piece rides the head through the whole-pet transform (walk bob, squash, lean, hop and landing, dodge, hit recoil and its
   hurt tint), slides round it and narrows on a turn and nods with the look, and a Legendary or Mythic one catches the slow glint
   (02h hgLay) exactly as the 32 do; on top of that, what the witch hats have: the soft sway about the brim's contact point (a few
   degrees on the idle beat, leaning against a turn; none with reduced motion).
     tall  (sway 1: the witch hats' own amount): witch hats, the nightcap (its pom-pom), the jester's points, the Kitsune's tails and
           the feather pieces (fascinator, feather cap, feather diadem);
     soft  (sway 0.6: cloth, straw and paper that sits lower): berets, caps, bonnets, the bow, the headband, the straw kasa, the
           tricorn, the top hat, the pillbox and the folding fan;
     rigid (sway 0, as the crowns, tiaras and Viking helms): crowns of metal, crystal or glass, tiaras, circlets, diadems, antler and
           ear crowns, and helms */
const HG40_MO = { tall: 1, soft: 0.6, rigid: 0 };
const HG40_TALL = /^(witch hat|nightcap|jester cap|fox headdress|fascinator|feather cap|feather diadem)$/i;
const HG40_SOFT = /^(beret|sailor cap|flight cap|peaked cap|bonnet|bow|headband|straw hat|tricorn|top hat|pillbox hat|fan headdress)$/i;
const hgMo40 = style => HG40_TALL.test(style) ? 'tall' : HG40_SOFT.test(style) ? 'soft' : 'rigid';
const HG40_ITEMS = HG40_ROWS.map(([code, id, name, fam, r, style, desc, rect, anchor, wih, bands, pair, frame, lo]) => { const mo = hgMo40(style);
  return { id, code, fam, name, r, style, desc, sheet: 'head-' + fam + '.png', src: rect, anchor, frame, wih, fit: null,
    kit40: true, tex: fam, bands, pair, lo, mo, sway: HG40_MO[mo], soft: HG40_MO[mo] > 0 }; });
/* joining the registry: an id (or code, or one of the 32's kit ids) already there is kept as it is unless it is this very
   design (every catalogue field the same: a second load of the catalogue) */
const hgSameKey = D => JSON.stringify([D.id, D.code, D.fam, D.name, D.r, D.style, D.desc, D.src, D.anchor, D.wih, D.bands, D.pair]);
function hgJoin40(L) {
  const out = { added: [], same: [], clash: [] }, kitIds = new Set(Object.values(HG_KIT32));
  (L || []).forEach(D => {
    const E = HG_BY_ID[D.id], byCode = HG_ALL.find(X => (X.code || X.id) === D.code || X.id === D.code);
    if (!E && !byCode && !kitIds.has(D.id)) { HG_BY_ID[D.id] = D; HG_ALL.push(D); out.added.push(D.id); }
    else if (E && (E === D || (E.kit40 && hgSameKey(E) === hgSameKey(D)))) out.same.push(D.id);
    else out.clash.push(D.id);
  });
  return out;
}
const HG_ALL = HG_ITEMS.slice();   // (the whole catalogue: the 32, then each expansion's designs that joined)
const HG_CLASH = hgJoin40(HG40_ITEMS).clash;
const HG_ALL_IDS = new Set(HG_ALL.map(D => D.id));
/* by accessory rank: every design that starts there (32 + 40: 8, 8, 16, 16, 12, 12) */
const HG_RANK_ALL = ACC_R.map((R, r) => HG_ALL.filter(D => D.r === r).map(D => D.id));
/* a new drop's look: after its slot, rank and every stat were rolled, one of ALL the designs of that rank, uniformly, from a
   hash of the new item's id (a roll of its own: never a gameplay roll; never used for an owned piece or an old Necklace) */
function hgDropPick(r, u) { const L = HG_RANK_ALL[clamp(Math.round(+r || 0), 0, ACC_R.length - 1)]; return L[hgHash('hg-look/' + String(u || '')) % L.length]; }
/* the pairing hint (styling only): the Armour II outfit's name, if that outfit is in the game */
function hgPairName(D) { const A = D && D.pair && typeof ARM_BY_ID !== 'undefined' ? ARM_BY_ID[D.pair] : null; return A ? A.name : null; }
/* a design's family label and style for the menus (the 32: their family; the forty: their style and family) */
function hgKind(D) { if (!D) return ''; if (D.kit40) return `${D.style} · ${(HG40_FAMS[D.fam] || {}).name || ''}`; return (HG_FAM[D.fam] || {}).name || ''; }

/* ---- the kit's placeHeadgear (Headgear.mjs), its maths unchanged, on our design records (src = the kit's rect, wih =
   widthInHeads, bands = eyeBands). socket { x, y, headWidth, eyeTop, eyeHalfSpan, scale } in the pet's local units; out
   reused ({ x, y: the frame's top-left; width, height }) ---- */
function hgKitPlace(design, socket, out) {
  out = out || {};
  const sw = design.src[2], sh = design.src[3], ax = design.anchor[0], ay = design.anchor[1];
  const width = socket.headWidth * design.wih * (socket.scale != null ? socket.scale : 1), height = width * sh / sw;
  let bottom = 1;
  if (design.bands && socket.eyeHalfSpan > 0 && width > 0) {
    const span = (socket.eyeHalfSpan * design.wih) / width;
    for (const band of design.bands) { if (span <= band[0]) { bottom = band[1]; break; } }
  }
  const limit = Number.isFinite(socket.eyeTop) ? socket.eyeTop - 0.04 * socket.headWidth - (bottom - ay) * height : Infinity;
  const contact = Math.min(limit, socket.y);
  out.x = socket.x - width * ax; out.y = contact - height * ay; out.width = width; out.height = height; out.limit = limit; out.bottom = bottom;
  return out;
}
/* the game's head (hgAnchor's record) as the kit's socket: the forehead socket (HG_SOCK), eyeTop the top of the highest fully
   open eye (as drawn: an HQ pet's are 12 % bigger), eyeHalfSpan the farther outer eye edge from the centre line (0 when the
   eyes are unknown: the kit's conservative full-frame limit) */
function hgSocket40(A, S) {
  S = S || {}; const B = A.B; let et = Infinity, hs = 0;
  for (const e of A.eyes) { et = Math.min(et, e[1] - e[2]); if (e[2] > 0) hs = Math.max(hs, Math.abs(e[0] - A.cx) + e[2]); }
  S.x = A.cx; S.y = Math.min(A.eye - B * HG_SOCK.eye, A.top + B * HG_SOCK.cap); S.headWidth = B; S.eyeTop = et < 1e8 ? et : A.eye; S.eyeHalfSpan = hs; S.scale = 1;
  return S;
}
const HG40_SK = {}, HG40_KP = {};
/* the forty's place on a head, in hgPlace's terms ({ x, y: centre; w, h; ax, ay: the contact point; top; low: the art's lower
   edge on the centre line; r }) */
function hgPlace40(D, A, out) {
  const S = hgSocket40(A, HG40_SK), K = hgKitPlace(D, S, HG40_KP), w = K.width, h = K.height, ay = D.anchor[1];
  let contact = K.y + ay * h;
  // (as the 32: the band's middle meets the head, no higher than 3 % of B under the skull's top; as for them, that wins on the rare
  // pets whose eyes are almost at the skull's top (3 forms in 600: the band then rests just over the eyes instead of floating)
  const lc = hgLowAt(D, D.anchor[0]), floor = A.top + A.B * HG_SOCK.top;
  if (lc >= 0) { const mid = contact - ay * h + lc * h; if (mid < floor) contact += floor - mid; }
  out.ax = A.cx; out.ay = contact; out.w = w; out.h = h;
  out.x = A.cx + (0.5 - D.anchor[0]) * w; out.y = contact + (0.5 - ay) * h; out.top = contact - ay * h; out.low = lc >= 0 ? contact - ay * h + lc * h : contact; out.r = 0;
  return out;
}

/* ---- the family textures: one picture a family, loaded once when first needed ----
   On the website beside the page (headgear/hg-<family>.webp, copied from assets/headgear by build.py --web); a test build at
   the repo's root finds assets/headgear/. WebP first, the half-size PNG if the browser cannot decode WebP (frames scale by the
   picture's own width). ?v= refreshes the cache when the art changes. Only the families asked for are fetched: a piece some
   pet wears or is previewing, a menu picture (want(fam, true): kept for the menus), a waiter (onReady). A picture that
   arrives for a selection that has moved on (a fast swap: no pet wears or previews that family, no menu asked for it and
   nobody waits) is let go unseen (state back to 0: a later ask fetches it again, from the browser's cache) */
const HG40_ATLAS = (() => {
  const F = {}; let gen = 0, late = 0; const ready = new Map();
  const web = (() => { try { return /github\.io$/.test(location.hostname); } catch (e) { return false; } })();
  const cands = fam => (web ? ['headgear/'] : ['headgear/', 'assets/headgear/']).flatMap(d => [`${d}hg-${fam}.webp?v=${HG40_V}`, `${d}hg-${fam}.png?v=${HG40_V}`]);
  const of = fam => F[fam] || (F[fam] = { img: null, state: 0, gen: 0, icon: false, seq: 0 });
  const keep = (fam, A) => A.icon || (ready.get(fam) || []).length > 0 || hgFamNeeded(fam);
  function want(fam, icon) {
    if (!HG40_FAMS[fam] || typeof Image === 'undefined') return; const A = of(fam); if (icon) A.icon = true; if (A.state) return; A.state = 1; const seq = ++A.seq;
    (async () => { for (const u of cands(fam)) { const im = await new Promise(r => { const i = new Image(); i.decoding = 'async'; const to = setTimeout(() => r(null), 8000);
        i.onload = () => { clearTimeout(to); (i.decode ? Promise.race([i.decode().catch(() => {}), new Promise(q => setTimeout(q, 2500))]) : Promise.resolve()).then(() => r(i.naturalWidth > 0 ? i : null)); };
        i.onerror = () => { clearTimeout(to); r(null); }; i.src = u; });
      if (seq !== A.seq) return;
      if (im) { if (!keep(fam, A)) { A.state = 0; late++; return; }
        A.img = im; A.state = 2; A.gen = ++gen; hgTouch(); (ready.get(fam) || []).splice(0).forEach(f => { try { f(); } catch (e) {} }); try { if (typeof document !== 'undefined') hgFillIcons(document); } catch (e) {} hg40Preload(); return; } }
      A.state = 3; })();
  }
  return { want, of, img: fam => { const A = F[fam]; return A && A.state === 2 ? A.img : null; }, scale: fam => { const A = F[fam]; return A && A.state === 2 ? A.img.naturalWidth / HG40_TW : 1; },
    onReady(fam, f) { const A = of(fam); if (A.state === 2) { f(); return; } if (!ready.has(fam)) ready.set(fam, []); ready.get(fam).push(f); want(fam); },
    loaded: () => HG40_FAM_ORDER.filter(k => F[k] && F[k].state === 2), get gen() { return gen; }, get late() { return late; } };
})();
/* whether a family is wanted on a pet now (worn by any pet of the house, or the one previewed) */
function hgFamNeeded(fam) {
  if (typeof st === 'undefined' || !st) return true;
  if (HG_PREV && HG_PREV.id && (HG_BY_ID[HG_PREV.id] || {}).tex === fam) return true;
  for (const p of [st].concat(st.others || [])) { const D = hgDesign(hgItemOf(p)); if (D && D.tex === fam) return true; }
  return false;
}
/* ---- one texture or the other: the 32 on the original atlas (03b3 HG_ATLAS), each of the forty on its family's ---- */
const hgImg = D => !D ? null : D.tex ? HG40_ATLAS.img(D.tex) : HG_ATLAS.img;
const hgScale = D => D && D.tex ? HG40_ATLAS.scale(D.tex) : HG_ATLAS.scale;
function hgWant(D, icon) { if (!D) return; if (D.tex) HG40_ATLAS.want(D.tex, icon); else HG_ATLAS.want(); }
const hgTexW = D => D && D.tex ? HG40_TW : HG_ATLAS_W, hgTexH = D => D && D.tex ? HG40_TH : HG_ATLAS_H;
/* the active team's families, loaded ahead (the Tower, the rifts and the town show them at once), and once loaded put on the
   GPU ahead (PetGL.warmHg, one family a quiet moment), so switching to the next pet in a fight uploads nothing */
let HG40_WARM = 0, HG40_PRE = 0;
function hg40Preload() {
  if (HG40_PRE || typeof setTimeout !== 'function') return;
  HG40_PRE = setTimeout(() => { HG40_PRE = 0;
    try { if (typeof st === 'undefined' || !st) return; const ps = typeof partyPets === 'function' ? partyPets() : [st], fams = [];
      ps.forEach(p => { const D = hgDesign(hgItemOf(p)); if (D && D.tex) { HG40_ATLAS.want(D.tex); if (fams.indexOf(D.tex) < 0) fams.push(D.tex); } });
      const step = () => { HG40_WARM = 0; let made = false; try { for (const k of fams) if (HG40_ATLAS.img(k) && PetGL.warmHg(k)) { made = true; break; } } catch (e) {} if (made) HG40_WARM = setTimeout(step, 120); };
      if (fams.length && !HG40_WARM && typeof PetGL !== 'undefined' && PetGL.warmHg) HG40_WARM = setTimeout(step, 250);
    } catch (e) {} }, 0);
}

/* ---- the developer's give-all (Developer tools > Headgears > Add all 72 headgears to my bag; only ever run by that button) ----
   One real copy of each design not already owned (a Headgear of that design in the bag; a rift seal's special piece worn as
   one, or a piece whose saved design is a later version's, does not count) goes into the accessory bag: rolled as a drop of the design's own starting rank rolls it (rollAccessory:
   its HP band, extras, name seed), a new id, the player's best floor, worn by no one, marked new, its design that one. They
   ride on top of the bag's size (ga: one a design at most, kept beside the 150 by cleanAccs and never counted by accBagN), so
   the whole set always fits however full the bag is; nothing else is touched. Returns { given, had, total } */
function hgGiveAll() {
  if (typeof st === 'undefined' || !st) return null;
  if (!Array.isArray(st.accs)) st.accs = [];
  const own = new Set(st.accs.filter(a => hgIs(a) && !a.sp && !hgUnknown(a)).map(a => hgDesignId(a))), fl = Math.max(1, Math.floor(numOr(st.dun && st.dun.best, 1, 1, 999))), given = [];
  const L = HG_ALL.filter(D => HG_BY_ID[D.id] === D);
  L.forEach(D => { if (own.has(D.id)) return; const a = rollAccessory(fl, { t: 'necklace', r: D.r }); while (st.accs.some(x => x.u === a.u)) a.u = accUid();
    a.hg = D.id; a.ga = 1; a.nw = 1; st.accs.push(a); given.push(D.id); });
  if (given.length) hgTouch();
  return { given, had: L.length - given.length, total: L.length };
}
if (typeof self !== 'undefined' && self.HEADGEAR) Object.assign(self.HEADGEAR, { ALL: HG_ALL, ALL_IDS: HG_ALL_IDS, ALL_RANK: HG_RANK_ALL, ITEMS40: HG40_ITEMS, FAMS40: HG40_FAMS, FAM40_ORDER: HG40_FAM_ORDER, CLASH: HG_CLASH, join40: hgJoin40,
  dropPick: hgDropPick, pairName: hgPairName, kind: hgKind, kitPlace: hgKitPlace, socket40: hgSocket40, place40: hgPlace40, ATLAS40: HG40_ATLAS, V40: HG40_V, famNeeded: hgFamNeeded, img: hgImg, want: hgWant, preload: hg40Preload, giveAll: hgGiveAll, KIT32: HG_KIT32, MO40: HG40_MO, moOf: hgMo40 });
