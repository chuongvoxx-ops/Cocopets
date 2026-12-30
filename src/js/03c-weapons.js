/* ---------- (v561 WP) Orbiting Weapons: the catalogue, the bag, the summon and the save ----------
   Every Cocopet has one Weapon slot. A weapon floats beside its owner in battle (never in town) and follows the pet's own
   normal attack: each committed normal advances the weapon's four-step chain (20b5-dun-weapon.js runs it; 02fb-weapon-gl.js
   draws the 3D models). Five families of ten: Broadswords, Claymores, Dual Daggers, Spears and Satellites, two 3★, three 4★,
   three 5★ and two 6★ each; (v604 AK) a sixth, Anklets (AN01..AN10, the same split; 20b5b runs its eight-hit chain): sixty in all,
   12 / 18 / 18 / 12 by stars. The weapon also carries the pet's attack amplification (the job the Ring's Power used to do):
   one bonus, applied once to everything the pet's attack stat drives (petCombat, 02d).
   One runtime catalogue (WEP_DEFS) feeds models, combat, drops, previews and tooltips. Every number a playtest may want to move
   lives in WEP_CFG. The roster, the chains, the eight dagger cuts, the 5% base six-star chance, summon exclusivity of six-stars
   and the egg pity rules are fixed by the design; the rest are first-pass tuning values.
   Save: st.weps (the bag of instances), each pet's p.wep (the one authoritative link: an instance id) and p.wepLeg (the legacy
   minimum the v561 migration kept from that pet's old Ring Power), st.wpity (the weapon summon's ten-pull counter, separate
   from the eggs' st.pity10), st.wepV (1 once migrated). */
const WEP_CFG = {
  W: 0.76,             // one typical small enemy's body diameter, in tiles (MON radii 0.34-0.44)
  R: 8.5,              // the normal attack's targeting reach (20b aim())
  bag: 200,            // how many weapons the bag holds
  maxRank: 10,
  resetIv: [1.5, 2.5], // the chain resets after more than max(1.5 s, 2.5 x T) without a committed normal
  /* the amplification curve (fraction at +0, gain per rank). v561 WP: mapped from the Ring's calibrated Power bands (Common
     8-15%, Uncommon 16-30%, Rare 32-55%, Epic 60-95%, Legendary 100-145%, Mythic 150-200%) so the Tower's difficulty keeps the
     same footing: a 3★ starts at the Uncommon band, a 4★ at Rare, a 5★ at Epic, a 6★ at Legendary, and +10 reaches the top of
     its band. The design's own default curve (8/12/16/20% +1 point a rank) is WEP_CFG.ampDefault: set WEP_CFG.amp to it to try it */
  amp: { 3: [0.16, 0.02], 4: [0.32, 0.03], 5: [0.60, 0.035], 6: [1.00, 0.045] },
  ampDefault: { 3: [0.08, 0.01], 4: [0.12, 0.01], 5: [0.16, 0.01], 6: [0.20, 0.01] },
  costK: { 3: 1, 4: 2, 5: 3, 6: 4 },   // the smith's cost factor: the next rank costs 100 x rank x factor coins
  costBase: 100,
  scrap: { 3: 60, 4: 150, 5: 400, 6: 1000 },   // coins for salvaging (plus half the coins spent upgrading it)
  /* (v604 AK) the Anklets brief asks to "keep" 45/35/15/5; the live summon has been 50/35/10/5 since the user's own v562 request, and
     the kit says live definitions win: kept as it is (ratesKit holds the brief's numbers: set rates.summon to it to try them). Either
     way the six-star share covers all twelve six-stars alike */
  jackpot: 3,          // (v716, the user: "3x 6 stars weapons will be received if player hit the 6 star weapons jackpot") every six-star hit, lucky or guaranteed, brings this many different six-stars
  ratesKit: { summon: [45, 35, 15, 5] },
  rates: { summon: [45, 35, 10, 10],   // (v716, the user: "Rate to hit the 6 star is 10 percent not 5 percent": the five points come from the three-stars; v562 had 50/35/10/5)
           boss: [55, 35, 10, 0], clear: [55, 35, 10, 0] },
  bossChance: 0.2,
  price: { ten: 1000, one: 120, n: 10 },   // the egg summon's prices (22-gift SUMMON_COST / SUMMON_ONE)
  /* the orbit: about 1.25 body radii out, tilted 15 degrees, one turn in about 3 s */
  orbit: { r: 1.25, tilt: 15, period: 3.0 },
  marks: { edge: 0.05, crown: 0.12, hunt: 0.06, titan: 0.06 },
};
/* the five families: their chain (a multiple of S per direct hit; a pair is two contacts), when contact lands (a fraction of T
   after the normal begins), the shapes (in W) and the target caps per step */
const WEP_FAM = {
  bs: { id: 'bs', name: 'Broadsword', many: 'Broadswords', steps: [['Left cut', [1.0]], ['Right cut', [1.15]], ['Rising cut', [1.25]], ['Full circle', [1.8]]], at: [0.32], caps: [3, 3, 3, 5], every: 1, len: 1.0, perN: 1.3,
    rhythm: 'One step on every shot: left cut, right cut, rising cut, then a full circle on shot 4.', shape: 'Arcs of 120° (radius 1.5 W), then a full wheel of radius 1.8 W.' },
  /* (v563 WP) the user: the Claymore "should move slower, much slower, each hit 2x the damage of an individual broadsword hit ... heavy": a long wind-up,
     a heavy fall (contact at max(0.42 s, 1.2 T)), every other shot, coefficients twice the Broadsword's; debris and marks on the ground */
  cl: { id: 'cl', name: 'Claymore', many: 'Claymores', steps: [['Diagonal chop', [2.0]], ['Reverse cleave', [2.3]], ['Rising heave', [2.5]], ['Ground breaker', [3.6]]], at: [0.68], slow: [0.42, 1.2], caps: [4, 4, 4, 6], every: 2, len: 1.6, perN: 1.3,
    rhythm: 'Slow and heavy: a long wind-up, then a crushing swing on every other shot (1, 3, 5, 7), each hitting twice as hard as a Broadsword.', shape: 'Sectors of 145° (radius 1.9 W), then a ground breaker disc of radius 2.2 W; debris flies and the ground cracks.' },
  /* (v567 WP) the user: the Daggers' 8-hit combo: "slash slash slash as usual, and then they fly in opposite direction slashing zigzagging 3 more times
     and then circling the pet spinning and slicing in a circle and then the two blades ascend and plunge down strong on the ground before finally
     duplicating into 8 copies of itself and rain down on enemies. And then return to original position." Every shot a step; cut n = step x 2 + blade
     (sixteen cuts); the same 11.2 S over eight shots on a lone foe in front as before */
  dd: { id: 'dd', name: 'Dual Daggers', many: 'Dual Daggers', steps: [['Left then right', [0.6, 0.6]], ['Right then left', [0.65, 0.65]], ['Twin rising cuts', [0.7, 0.7]], ['Zigzag', [0.45, 0.45]], ['Zigzag', [0.45, 0.45]], ['Zigzag', [0.45, 0.45]], ['Whirl', [0.6, 0.6]], ['Plunge and rain', [0.8, 0.8, 0.3]]], at: [0.16, 0.46], caps: [1, 1, 1, 3, 3, 3, 5, 4], every: 1, len: 0.55, perN: 1.4,
    rhythm: 'An eight-shot combo: three pairs of cuts, three wild zigzag flights (each blade to its own enemy anywhere in view), a whirl round you, then both blades plunge into the ground and eight copies rain down on nearby enemies.', shape: 'The cuts strike one enemy each; the zigzags slash along their whole flight (0.9 W); the whirl 1.8 W round you; the plunge 1.2 W, then eight falling copies of 0.3 S each.' },
  /* (v566 WP) the user: "Spear should have a 8 hit combo as well, slash, slash, slash as it does now, 4 quick thrusts where the spear flies forward,
     and one final strong hard thrust where it slams to the ground." Every shot a step; the same damage over eight shots as before (10.2 x S) */
  sp: { id: 'sp', name: 'Spear', many: 'Spears', steps: [['Low sweep', [1.1]], ['Reverse sweep', [1.15]], ['Rising sweep', [1.2]], ['Quick thrust', [0.95]], ['Quick thrust', [0.95]], ['Quick thrust', [0.95]], ['Quick thrust', [0.95]], ['Double ground-breaker', [1.1, 0.375]]], at: [0.3], atS: [0.3, 0.3, 0.3, 0.17, 0.17, 0.17, 0.17, 0.5], caps: [3, 3, 3, 3, 3, 3, 3, 5], every: 1, len: 1.8, perN: 1.275,
    rhythm: 'An eight-shot combo: three wide sweeps, four quick thrusts that fly the spear forward, then two ground-breakers in a row: hard thrusts that slam into the floor.', shape: 'Sweeps of 150° (radius 1.65 W); thrusts down a lane 0.7 W wide reaching 1.5 W past the target; each ground-breaker a 0.9 W lane, then a 1.3 W slam where it lands.' },
  /* (v562 WP) the user: "its attack could be more like focus lasers, like slow but focus and explosive": the orb charges and fires a focused beam on
     every other shot (1, 3, 5, 7, as the Claymore), its blast striking round the first enemy the beam meets; the coefficients doubled, so its
     sustained damage on one target stays 1.25 S per normal */
  /* (v565 WP) the user: the Satellite "is going to be a 5 hit combo, it will phase in and out in different positions around the pet, firing quick
     shots 3 times, fourth time it will fire the one hard strong shot (what it's currently doing now), and then it'll split into 4 different smaller
     satellites and each will fire final strong beams." Every shot a step: three quick shots (it blinks to a new spot round the pet, fires at once),
     the charged lance, then the split: four small satellites, a strong beam each. Per five shots about the Broadsword's damage per shot */
  sa: { id: 'sa', name: 'Satellite', many: 'Satellites', steps: [['Quick shot', [0.7]], ['Quick shot', [0.75]], ['Quick shot', [0.8]], ['Focus lance', [1.9]], ['Split nova', [0.55, 0.55, 0.55, 0.55]]], at: [0.12], caps: [2, 2, 2, 3, 2], every: 1, len: 0.5, perN: 1.25,
    rhythm: 'A five-shot combo: it blinks round you firing three quick shots, charges one strong lance, then splits into four small satellites that each fire a strong beam.', shape: 'Each beam strikes the first enemy in its line and bursts there: quick shots 0.5 W, the lance 1.1 W, each split beam 0.8 W at a different nearby enemy.' },
  /* (v604 AK) Cocopets · Anklets, the sixth family (the user's kit Anklets_10.json, imported once: its type and ten additions). One item,
     four rings A-D on one tilted orbit; one step on every committed normal, eight steps a chain (8 normals -> 8 direct contacts): four
     solo strikes, two four-ring dives (Fault Line, Aftershock: one disc each), four simultaneous beams (Fourfold Ray: one event), then
     the rings merge into one fire hoop and the pet itself flies through it as a shooting star of its element (20b5b runs it). Contact
     times (fractions of T): at; the kit's stage ends: end; target caps per step; radii and lane in W. 1.30 S per normal on a lone foe
     (1,040 over eight, the Broadsword's). Marks: Edge on hits 1-6, Crown on 7-8 (edgeTo; markPh the four HUD phases). The kit's numbers
     are first-pass tuning values */
  an: { id: 'an', name: 'Anklets', many: 'Anklets', steps: [['First ring', [0.55]], ['Second ring', [0.6]], ['Third ring', [0.65]], ['Fourth ring', [0.7]], ['Fault Line', [1.4]], ['Aftershock', [1.6]], ['Fourfold Ray', [1.9]], ['Shooting Star', [3.0]]],
    at: [0.34, 0.34, 0.34, 0.34, 0.4, 0.44, 0.36, 0.55], end: [0.78, 0.78, 0.78, 0.78, 0.86, 0.84, 0.74, 1.17], sweepEnd: 0.97, caps: [1, 1, 1, 1, 4, 5, 1, 6], every: 1, len: 0.34, perN: 1.3,
    rings: 4, markPh: [1, 1, 2, 2, 3, 3, 4, 4], edgeTo: 6, radii: [1.55, 1.9], lane: 1.2, extra: 1.0, hoopT: [0.46, 0.55], breakT: [0.97, 1.17],   /* (v609 AK: the hoop's merge 1.7x as long, 0.27 -> 0.46 T; what follows it later by the same 0.19 T, the flight as long) */
    orbit: { r: 1.35, tilt: 15, period: 3.0, ring: 0.34 },
    rhythm: 'An eight-shot combo: four rings dart out one by one, dive together twice cracking the ground, fire four beams at once, then become one wheel of fire your pet flies through as a shooting star.', shape: 'The solo rings strike one enemy each; the dives burst 1.55 W then 1.9 W; the beams strike one target; the shooting star pierces up to six enemies along a 1.2 W lane.' },
};
const WEP_FAM_ORDER = ['bs', 'cl', 'dd', 'sp', 'sa', 'an'];
const WEP_MARKS = {
  edge: { name: 'Edge', what: '+5% damage on every hit except the finisher', an: '+5% damage on hits 1–6' },
  crown: { name: 'Crown', what: '+12% damage on the combo finisher', an: '+12% damage on hits 7 and 8' },
  hunt: { name: 'Hunt', what: '+6% damage to regular enemies' },
  titan: { name: 'Titan', what: '+6% damage to bosses' },
};
const WEP_MARK_IDS = ['edge', 'crown', 'hunt', 'titan'];
/* the fifty weapons. look: the model's palette and features (02fb builds the 3D model from them, the 2D fallback paints them).
   Colours: b blade / body, e edge / trim, g guard / metal, h grip, a accent, l glow (the 4★+ moving detail, 5★ trail, 6★ form) */
const WEP_DEFS = [
  // ---- Broadswords ----
  { id: 'BS01', f: 'bs', s: 3, name: 'Bronze Gladius', model: 'Leaf-shaped bronze blade, red cord and an apple-pip pommel.', tn: 'First Bite', tt: 'Step 1 deals +15% direct damage against enemies above 80% HP.', look: { b: '#C88A4A', e: '#F2C68A', g: '#B9803E', h: '#A8342E', a: '#6E3B1C', l: '#FFD08A', blade: 'leaf' } },
  { id: 'BS02', f: 'bs', s: 3, name: 'Corsair’s Edge', model: 'Blue steel with a small brass bell hanging inside the guard.', tn: 'Wide Chime', tt: 'Step 4 gains 15% radius. The bell swings once at contact.', look: { b: '#3E63A8', e: '#D8E6FA', g: '#D6A548', h: '#253A66', a: '#F0C25A', l: '#9FC8FF', blade: 'sabre' } },
  { id: 'BS03', f: 'bs', s: 4, name: 'Nishiki', model: 'White enamel, vermilion scales and paired fin guards.', tn: 'Upstream', tt: 'Step 3 deals +20% direct damage to enemies already hit by step 2.', look: { b: '#F6F1EA', e: '#E2512E', g: '#E8C67A', h: '#F4EEE6', a: '#E2512E', l: '#FF9A6A', blade: 'straight' } },
  { id: 'BS04', f: 'bs', s: 4, name: 'Scarlet Thorn', model: 'A thorn guard curls around a rose-glass fuller.', tn: 'Rose Fence', tt: 'Step 4 leaves a thorn circle at its impact point for 1.5 s. The first three enemies touching it take 0.20 S each, once per enemy.', look: { b: '#B01E3E', e: '#FF6A86', g: '#5A2430', h: '#3A1A22', a: '#E8243E', l: '#FF5A7A', blade: 'crystal' } },
  { id: 'BS05', f: 'bs', s: 4, name: 'Nightwatch', model: 'A crooked lantern hangs from the spine of a black iron blade.', tn: 'Second Wick', tt: 'If step 1 strikes at least two enemies, widen the step 2 arc to 180° and add 15% direct damage to step 2.', look: { b: '#2C2C34', e: '#B8BCC8', g: '#4A4A54', h: '#1E1E24', a: '#FFB44A', l: '#FFC86A', blade: 'spined' } },
  { id: 'BS06', f: 'bs', s: 5, name: 'Calypso', model: 'A green sea-glass blade containing a submerged bell tower.', tn: 'Undertow', tt: 'On step 4, a wave runs back to the pet from the impact point. Deal 0.50 S once to up to four enemies in a 1 W lane. Include enemies at the origin.', look: { b: '#3FC6B0', e: '#C8FFF4', g: '#D4A84E', h: '#1F6E6A', a: '#2A8A80', l: '#7CFFE6', blade: 'glass' } },
  { id: 'BS07', f: 'bs', s: 5, name: 'Tsukuyomi', model: 'Pink lacquer, a crescent guard and three folding petals.', tn: 'Full Bloom', tt: 'Steps 1–3 open one petal each on a hit. Each open petal adds 10% direct damage and 5% radius to step 4. Close all petals afterwards.', look: { b: '#F48CB8', e: '#FFE1EE', g: '#E9C46A', h: '#D06090', a: '#FFB0D0', l: '#FF9ACD', blade: 'glass' } },
  { id: 'BS08', f: 'bs', s: 5, name: 'Regalia', model: 'A clear blade with an inverted gold crown suspended inside.', tn: 'Royal Double', tt: 'If step 3 hits exactly one enemy, a mirrored blade follows step 4 after 0.25 s and cuts the same disc for 0.65 S each, up to three targets.', look: { b: '#DDEFFF', e: '#FFFFFF', g: '#E8C25A', h: '#F2F2F6', a: '#F0C040', l: '#BFE4FF', blade: 'glass' } },
  { id: 'BS09', f: 'bs', s: 6, name: 'Janus', model: 'An ivory cathedral key with a living doorway cut through its blade.', tn: 'The Fourth Door', tt: 'Steps 1–3 each open a tiny door on first contact. When step 4 lands, each door sends a cut to the centre of the wheel through a 0.8 W lane for 0.40 S per enemy, up to three enemies per door.', look: { b: '#F1E9DA', e: '#FFF6E6', g: '#D8B25A', h: '#6A4A9A', a: '#9A6AFF', l: '#B48CFF', blade: 'cathedral' } },
  { id: 'BS10', f: 'bs', s: 6, name: 'Excalibur', model: 'A pink sun in a winged hilt. Seven feather blades lock into one golden edge.', tn: 'Coronation', tt: 'Step 4 opens the blade into a crown. Distribute seven homing feathers round-robin among enemies hit by that step, starting with the primary. Each deals 0.18 S. A lone boss takes all seven.', look: { b: '#FFF0E6', e: '#FFD27A', g: '#F0C25A', h: '#F6E8E0', a: '#FF6FAF', l: '#FF8FC8', blade: 'feathers' } },
  // ---- Claymores ----
  { id: 'CL01', f: 'cl', s: 3, name: 'Iron Cleaver', model: 'A slab of furnace iron with a hinge as its crossguard.', tn: 'Hot Start', tt: 'Step 1 deals +10% direct damage. The hinge glows on the backswing.', look: { b: '#5A5A62', e: '#A8AAB2', g: '#7A6A5A', h: '#8A3A30', a: '#FF7A30', l: '#FF9A4A', blade: 'slab' } },
  { id: 'CL02', f: 'cl', s: 3, name: 'Highland Steel', model: 'A broad slate blade with a copper spine and moss along the flat.', tn: 'Landslip', tt: 'Increase the radius of the step 4 impact by 12%.', look: { b: '#6E7470', e: '#B8C0B8', g: '#B8743E', h: '#8A6A44', a: '#6E9A3E', l: '#A8D86A', blade: 'slate' } },
  { id: 'CL03', f: 'cl', s: 4, name: 'Magma Fang', model: 'A split basalt edge with orange teeth that clench on impact.', tn: 'Crush', tt: 'Deal +10% direct damage to targets below 35% HP.', look: { b: '#3A2A28', e: '#FF7A2A', g: '#5A3A30', h: '#2A1A18', a: '#FF5A1A', l: '#FF8A3A', blade: 'fang' } },
  { id: 'CL04', f: 'cl', s: 4, name: 'Admiral’s Wrath', model: 'An anchor-shaped sword threaded with blue rope.', tn: 'Broadside', tt: 'Step 2 sweeps 200° and can hit two additional enemies.', look: { b: '#D6DAE4', e: '#FFFFFF', g: '#D8A84A', h: '#24407A', a: '#2E5AAA', l: '#8FB8FF', blade: 'anchor' } },
  { id: 'CL05', f: 'cl', s: 4, name: 'Thunderhead', model: 'A thick copper coil loops through the squared blade.', tn: 'Conductor', tt: 'When step 3 hits, send one spark to the nearest other enemy within 2 W of the first contact for 0.65 S.', look: { b: '#8A8E9E', e: '#D0D6E6', g: '#C8743A', h: '#2A2A34', a: '#5AB4FF', l: '#7AD0FF', blade: 'coil' } },
  { id: 'CL06', f: 'cl', s: 5, name: 'Vulcan', model: 'Obsidian plates slide apart to reveal a white-hot furnace.', tn: 'Caldera', tt: 'Step 4 leaves a molten disc matching the impact for 1.5 s. Pulse at 0.5, 1 and 1.5 s for 0.40 S each, up to five enemies per pulse.', look: { b: '#2A2428', e: '#FFD26A', g: '#9A6A3A', h: '#5A2A22', a: '#FF8A2A', l: '#FFB04A', blade: 'furnace' } },
  { id: 'CL07', f: 'cl', s: 5, name: 'Atlas', model: 'A stone titan’s carved eyelid lifts along the blade.', tn: 'Awakening', tt: 'Steps 1–3 each leave a rune on every enemy they hit. Step 4 consumes those runes for +12% direct damage per rune against that enemy.', look: { b: '#CBB894', e: '#EADCB8', g: '#C8A050', h: '#2E8A80', a: '#2EC8B0', l: '#5AF0D8', blade: 'monolith' } },
  { id: 'CL08', f: 'cl', s: 5, name: 'Borealis', model: 'Two silver rails frame a free-falling blade of polar light.', tn: 'Cold Verdict', tt: 'If the primary is below 50% HP just before step 4 connects, a second edge falls on its position after 0.35 s for 1.60 S in a 1 W disc, capped at three enemies.', look: { b: '#C8D4E6', e: '#FFFFFF', g: '#B8C4D8', h: '#8A9AB4', a: '#5AFFB0', l: '#7ADFFF', blade: 'rails' } },
  { id: 'CL09', f: 'cl', s: 6, name: 'Balmung', model: 'A black cratered greatsword carries half of a luminous moon on each face.', tn: 'Moonfall', tt: 'Step 4 plants a lunar shadow. After 0.65 s the two halves close on the same disc for 2.40 S to up to six enemies. The shadow has a thin silver rim so you can lure enemies into it.', look: { b: '#3A3A44', e: '#A8A8B8', g: '#5A5A66', h: '#2A2A30', a: '#F2EED8', l: '#E8E6FF', blade: 'moon' } },
  { id: 'CL10', f: 'cl', s: 6, name: 'Requiem', model: 'A broken bronze belfry forms the blade. A suspended clapper swings inside.', tn: 'Funeral Peal', tt: 'Steps 1–3 each store one toll on contact. When step 4 lands, release all stored tolls, 0.20 s apart, as rings of radius 1.5, 2.2 and 3 W. Each deals 0.80 S once per enemy, up to five per toll.', look: { b: '#B8864A', e: '#E8C27A', g: '#8AB8A8', h: '#3A2A22', a: '#D8A848', l: '#FFD88A', blade: 'belfry' } },
  // ---- Dual Daggers ----
  { id: 'DD01', f: 'dd', s: 3, name: 'Crescent Knives', model: 'Two curved citrus blades with green leaf grips.', tn: 'Zest', tt: 'Cut 1 deals +25% direct damage to an enemy at full HP.', look: { b: '#FFA42A', e: '#FFE8A8', g: '#E8C25A', h: '#4E9A3A', a: '#FFFFFF', l: '#FFC86A', blade: 'crescent', b2: '#FFA42A' } },
  { id: 'DD02', f: 'dd', s: 3, name: 'Twin Stilettos', model: 'Long sewing needles with red thread trailing between their eyes.', tn: 'Stitch', tt: 'The plunge\'s second blade deals +20% direct damage if the first blade struck the same enemy.', look: { b: '#D8DCE6', e: '#FFFFFF', g: '#D8A848', h: '#B8242E', a: '#E0303A', l: '#FF6A6A', blade: 'needle', b2: '#D8DCE6' } },
  { id: 'DD03', f: 'dd', s: 4, name: 'Ivory & Onyx', model: 'One black feather and one white feather with sharpened silver barbs.', tn: 'Inkblot', tt: 'If cut 4 connects, stain that enemy. Every later cut in the combo deals +10% direct damage to it.', look: { b: '#F4F2EC', e: '#FFFFFF', g: '#D8C070', h: '#E8E4DA', a: '#8A7AD8', l: '#C8B8FF', blade: 'feather', b2: '#24222A' } },
  { id: 'DD04', f: 'dd', s: 4, name: 'Coral Fangs', model: 'One coral knife and one polished fishbone knife.', tn: 'Skipjack', tt: 'If the first cut of a pair defeats its target, the second can redirect within 3 W and gains +25% direct damage on that redirect.', look: { b: '#E8443E', e: '#FF9A8A', g: '#D8A84A', h: '#2AA8A0', a: '#2EC8B8', l: '#FF7A6A', blade: 'coral', b2: '#EDE2CC' } },
  { id: 'DD05', f: 'dd', s: 4, name: 'Flashpoint', model: 'A dark flint fang and a brass blade that scrape sparks together.', tn: 'Kindle', tt: 'Each even cut hitting the same enemy as the cut just before it adds 0.07 S in sparks to that enemy.', look: { b: '#3A3640', e: '#B8B0C8', g: '#7A6A58', h: '#2A2228', a: '#FFB43A', l: '#FFC85A', blade: 'flint', b2: '#D8A84A' } },
  { id: 'DD06', f: 'dd', s: 5, name: 'Medusa’s Kiss', model: 'Purple velvet grips, emerald fangs and glass reservoirs.', tn: 'Eightfold Sting', tt: 'Each cut leaves a bead on its victim (up to eight each). After the plunge, pop all beads on living victims for 0.08 S each.', look: { b: '#3EC85A', e: '#C8FFB0', g: '#D8B04A', h: '#6A2A8A', a: '#5AFF7A', l: '#7AFF8A', blade: 'fang', b2: '#3EC85A' } },
  { id: 'DD07', f: 'dd', s: 5, name: 'Scylla & Charybdis', model: 'Two translucent shark fins with tiny bubbles inside.', tn: 'Feeding Rush', tt: 'When a cut defeats an enemy, prime the next cut in this chain for +40% direct damage. A cut can consume one charge and earn the next.', look: { b: '#6AC8F0', e: '#E8FAFF', g: '#E8D8B8', h: '#F2F0F4', a: '#2E8AD8', l: '#8ADFFF', blade: 'fin', b2: '#2E7AC8' } },
  { id: 'DD08', f: 'dd', s: 5, name: 'Kitsunebi', model: 'Two candle knives with flames bending in opposite directions.', tn: 'Foxfire', tt: 'Cut 4 and the plunge each cast a wisp on contact. It seeks another enemy within 2 W for 0.50 S, or returns to the original victim for 0.25 S if alone.', look: { b: '#F4ECDC', e: '#FFFFFF', g: '#E8C25A', h: '#C8242E', a: '#4A8AFF', l: '#FF8A3A', blade: 'candle', b2: '#F4ECDC' } },
  { id: 'DD09', f: 'dd', s: 6, name: 'Chronos & Kairos', model: 'Hour and minute hands connected by a broken clock face that turns backwards.', tn: 'Borrowed Time', tt: 'Record each successful cut\'s contact point. After the plunge, replay the last eight in reverse, one every 0.06 s. Each echo hits one enemy within 0.9 W for 0.15 S, preferring the original victim.', look: { b: '#E8C25A', e: '#FFF0B8', g: '#2A3A7A', h: '#2A3A7A', a: '#8A6AFF', l: '#FFE08A', blade: 'hand', b2: '#E8C25A' } },
  { id: 'DD10', f: 'dd', s: 6, name: 'Eros & Thanatos', model: 'A pink winged heart knife orbits opposite a black horned knife with a split tail.', tn: 'Love and Ruin', tt: 'An odd cut draws half a heart; its matching even cut on that victim completes it. After the plunge each completed heart bursts for 0.30 S and splashes 0.12 S to up to two others within 1 W. Up to four hearts.', look: { b: '#FF6AAE', e: '#FFD0E6', g: '#F0C25A', h: '#FF8AC0', a: '#C8243E', l: '#FF5A9A', blade: 'heart', b2: '#2A1A22' } },
  // ---- Spears ----
  { id: 'SP01', f: 'sp', s: 3, name: 'Bamboo Lance', model: 'A bamboo shaft with a leaf tip and a cricket-shaped ferrule.', tn: 'Long Reed', tt: 'Extend the ground-breaker an additional 0.75 W beyond the target.', look: { b: '#D8DCE4', e: '#FFFFFF', g: '#C8A04A', h: '#7AB84A', a: '#4E8A2E', l: '#A8E07A', head: 'leaf', shaft: 'bamboo' } },
  { id: 'SP02', f: 'sp', s: 3, name: 'Crimson Pike', model: 'A red comb-shaped spearhead and a long white feather.', tn: 'Wake Up', tt: 'Step 1 sweeps 180° instead of 150°.', look: { b: '#C8242E', e: '#FF8A7A', g: '#D8A84A', h: '#8A1A22', a: '#F4F0EA', l: '#FF6A5A', head: 'comb', shaft: 'lacquer' } },
  { id: 'SP03', f: 'sp', s: 4, name: 'Warden’s Spear', model: 'A blue paper lantern folds beneath a narrow silver point.', tn: 'Guiding Light', tt: 'The first quick thrust widens from 0.7 W to 1.2 W and may hit one more enemy.', look: { b: '#D8DCE6', e: '#FFFFFF', g: '#D8A84A', h: '#1E1E26', a: '#5A8AE8', l: '#FFE6A0', head: 'needle', shaft: 'lacquer' } },
  { id: 'SP04', f: 'sp', s: 4, name: 'Reef Hunter', model: 'The hooked fins of a swordfish close around a central point.', tn: 'Shear', tt: 'Thrusts deal +15% direct damage to the second and later targets in contact order.', look: { b: '#3A6ADA', e: '#C8E0FF', g: '#D8D8E0', h: '#2A4AA8', a: '#3ED8C0', l: '#6AF0FF', head: 'fish', shaft: 'lacquer' } },
  { id: 'SP05', f: 'sp', s: 4, name: 'Solar Standard', model: 'A brass sun disc with swivelling petals and a green cloth streamer.', tn: 'Follow the Sun', tt: 'The ground-breaker deals +20% direct damage to enemies the quick thrusts struck.', look: { b: '#F0C04A', e: '#FFF0A8', g: '#E8B040', h: '#D8A040', a: '#2E7A4A', l: '#FFD86A', head: 'sun', shaft: 'brass' } },
  { id: 'SP06', f: 'sp', s: 5, name: 'Gáe Bolg', model: 'Sand-coloured vertebrae telescope around an obsidian barb.', tn: 'Burrowing Fang', tt: 'The last quick thrust and the ground-breaker leave their tips underground. After 0.25 s a tooth erupts at the first impact for 0.30 S to up to three enemies in a 1 W disc.', look: { b: '#2A2630', e: '#9A90A8', g: '#E0CFA0', h: '#E8D8B0', a: '#E8B04A', l: '#FFC86A', head: 'barb', shaft: 'spine' } },
  { id: 'SP07', f: 'sp', s: 5, name: 'Skadi', model: 'A split crystal hook trails a ribbon of green polar light.', tn: 'Northern Line', tt: 'When the ground-breaker lands, pull a luminous tether back through its lane. Deal 0.55 S once to up to five enemies along the return. The tether never drags a boss.', look: { b: '#BFE4FF', e: '#FFFFFF', g: '#C8D8EA', h: '#A8C4E8', a: '#5AFFB0', l: '#6AFFC0', head: 'hook', shaft: 'crystal' } },
  { id: 'SP08', f: 'sp', s: 5, name: 'Eden', model: 'An unopened flower grows through a spiral of golden thorns.', tn: 'Seedbed', tt: 'Each sweep that connects plants one bud at the first impact. When the ground-breaker lands, each bud blooms for 0.35 S within 1.6 W, up to four enemies per bud.', look: { b: '#FF8AB8', e: '#FFE0EE', g: '#E8C25A', h: '#3E9A4A', a: '#5AC85A', l: '#FFA8D0', head: 'bud', shaft: 'vine' } },
  { id: 'SP09', f: 'sp', s: 6, name: 'Longinus', model: 'An emerald world turns inside two intersecting compass blades.', tn: 'Four Horizons', tt: 'Four compass points open where the ground-breaker first connects. Two perpendicular lanes (6 W long, 0.9 W wide) fire through that centre, one along the thrust, for 0.55 S to up to five enemies each. Enemies at the crossing take both.', look: { b: '#3EC87A', e: '#C8FFD8', g: '#E8C25A', h: '#2E8A5A', a: '#7AFF9A', l: '#8AFFB0', head: 'compass', shaft: 'jade' } },
  { id: 'SP10', f: 'sp', s: 6, name: 'Gungnir', model: 'A white star floats ahead of a midnight lance engraved with constellations.', tn: 'True North', tt: 'The first quick thrust pins a star to its first victim. If it is alive and within reach when the ground-breaker lands, a second lance runs from the impact through it for 1.20 S to up to four enemies along a 1 W lane.', look: { b: '#E8ECF6', e: '#FFFFFF', g: '#D8DCE8', h: '#1E2A6A', a: '#FFFFFF', l: '#C8D8FF', head: 'trident', shaft: 'midnight' } },
  // ---- Satellites ----
  { id: 'SA01', f: 'sa', s: 3, name: 'Brass Sentry', model: 'A little wooden sphere with a riveted brass cap and a spring-loaded lens.', tn: 'Snap Shot', tt: 'Its strong lance (shot 4) charges 25% faster.', look: { b: '#8A4A2E', e: '#C87A4A', g: '#D8A84A', h: '#5A2E1E', a: '#3ED8C8', l: '#7AF0E0', orb: 'sentry' } },
  { id: 'SA02', f: 'sa', s: 3, name: 'Pearl Lens', model: 'A glass bubble with a fish-shaped brass pupil.', tn: 'Pop', tt: 'Shot 4\'s lance splashes 0.15 S to up to two other enemies within 1 W.', look: { b: '#DCEEFF', e: '#FFFFFF', g: '#E0B860', h: '#F4F0F0', a: '#5AA8E8', l: '#BFE8FF', orb: 'bubble' } },
  { id: 'SA03', f: 'sa', s: 4, name: 'Amber Prism', model: 'A honey-gold orb with hexagonal shutters and two tiny antennae.', tn: 'Royal Jelly', tt: 'If shots 1 and 2 struck the same enemy, shot 3 deals +20% direct damage to it.', look: { b: '#FFA42A', e: '#FFE08A', g: '#C8862E', h: '#8A4A1A', a: '#FFD24A', l: '#FFC24A', orb: 'hive' } },
  { id: 'SA04', f: 'sa', s: 4, name: 'Tempest', model: 'A tiny storm cloud spins inside a silver weather globe.', tn: 'Forked Flash', tt: 'Shot 4 arcs to one additional enemy within 2 W for 0.40 S.', look: { b: '#5A3AA8', e: '#C8B0FF', g: '#C8CCD8', h: '#8A8EA0', a: '#B07AFF', l: '#C89AFF', orb: 'storm' } },
  { id: 'SA05', f: 'sa', s: 4, name: 'Ice Comet', model: 'A faceted blue core trails a short fan of ice-glass fins.', tn: 'Long Tail', tt: 'Any beam reaching at least 0.65 R before it strikes deals +8% direct damage.', look: { b: '#8AC8FF', e: '#FFFFFF', g: '#C8D8F0', h: '#5A7AB8', a: '#5AB0FF', l: '#9AD8FF', orb: 'comet' } },
  { id: 'SA06', f: 'sa', s: 5, name: 'Nautilus', model: 'A copper diving bell with a rotating porthole and pearl ballast.', tn: 'Depth Charge', tt: 'Shot 4 lodges a pearl at its contact point. After 0.40 s it bursts for 0.55 S in a 1.75 W disc, up to four enemies.', look: { b: '#A8582E', e: '#E09A5A', g: '#E0B04A', h: '#F2EEE8', a: '#3ED8D0', l: '#6AFFF0', orb: 'diving' } },
  { id: 'SA07', f: 'sa', s: 5, name: 'Overdrive', model: 'A tiny three-piston reactor with bright amber circuits.', tn: 'Hot Circuit', tt: 'Shots 1–3 each light one piston on impact. Each lit piston adds 14% direct damage to shot 4. The exhaust ports open when it hits.', look: { b: '#3A3A42', e: '#8A8A96', g: '#6A6A74', h: '#2A2A30', a: '#FF9A2A', l: '#FFB04A', orb: 'reactor' } },
  { id: 'SA08', f: 'sa', s: 5, name: 'Kepler', model: 'An ivory observatory dome with a long folding telescope.', tn: 'Parallax', tt: 'Shots 2 and 4 refract on impact: up to two other enemies within 2.5 W take 0.30 S each, or one 0.25 S ray focuses on the victim if alone.', look: { b: '#F1EADA', e: '#FFF8E8', g: '#E0B860', h: '#1E2A6A', a: '#FFE08A', l: '#FFE6A8', orb: 'observatory' } },
  { id: 'SA09', f: 'sa', s: 6, name: 'Helios', model: 'A black pearl passes across a miniature rose-gold sun. Its corona flares at alignment.', tn: 'Totality', tt: 'Shot 4 collapses into a narrow beam from its launch point through its victim: a 1 W lane for 1.05 S once per enemy, up to five, victim included. The normal heavy shell still lands.', look: { b: '#1A1418', e: '#FFD8B8', g: '#F0A87A', h: '#2A2024', a: '#FFB04A', l: '#FFC86A', orb: 'eclipse' } },
  { id: 'SA10', f: 'sa', s: 6, name: 'Orion', model: 'A porcelain planet splits into petal plates around three sleeping stars. When all three wake, they align like Orion’s Belt before they dive.', tn: 'First Light', tt: 'Shots 1–3 each wake one star on impact. When shot 4 lands, every awake star seeks a different nearby enemy within 3 W for 0.40 S, falling back to the primary. A lone boss takes all three.', look: { b: '#F2EEF4', e: '#FFFFFF', g: '#E0BC64', h: '#3A2A7A', a: '#B48CFF', l: '#D0B8FF', orb: 'petals' } },
];
/* (v604 AK) the ten Anklets, imported once from the user's kit (Anklets_10.json: its names, models, traits, rules and signature effects
   verbatim; look: the rings' palette for trails, light and the 2D fallback, read off the kit's art). Weapons_60.json (the kit's merged
   reference) is NOT registered: the live fifty above win, and an Anklet id already present is never added twice (WEP_AN_ADD) */
const WEP_AN_DEFS = [
  { id: 'AN01', f: 'an', s: 3, name: "Temple Bells", model: "Three gold bells hang from a thick copper loop wrapped in red shrine cord.", tn: "Clear Chime", tt: "Hit 4 deals +35% direct damage to its victim if hits 1, 2 and 3 all struck that same enemy.", vfx: "The bells sound a rising four-note phrase. Complete it to make the last bell ring gold.", look: { b: '#C8743A', e: '#F2C25A', g: '#E8BE58', h: '#B8242E', a: '#E8BE58', l: '#FFD27A', ring: 'bells' } },
  { id: 'AN02', f: 'an', s: 3, name: "Swallowtail", model: "Twin silver swallows chase each other around a cobalt hoop, their forked tails forming two blade tips.", tn: "Low Pass", tt: "Widen the hit 8 flight lane from 1.20 W to 1.50 W. Keep the same travel distance and six-target cap.", vfx: "Two forked white streamlines mark the wider flight path.", look: { b: '#2E5AAA', e: '#E8ECF6', g: '#D8DCE6', h: '#1E3A7A', a: '#FFFFFF', l: '#BFD8FF', ring: 'swallow' } },
  { id: 'AN03', f: 'an', s: 4, name: "Koi Dance", model: "An orange porcelain koi chases a pearl around a curl of turquoise surf.", tn: "Against the Tide", tt: "On hits 1–4, add 15% direct damage when the distance to that hit’s legal aim point at launch is at least 0.60 R.", vfx: "The pearl rolls around the hoop. The tail flicks and throws a white crest at long range.", look: { b: '#3EC8C0', e: '#FFFFFF', g: '#FF8A3A', h: '#2A8A9A', a: '#F4EEE6', l: '#7CF0E6', ring: 'koi' } },
  { id: 'AN04', f: 'an', s: 4, name: "Wild Rose", model: "Three lacquered roses grow from a braided vine set with gold thorns.", tn: "Briar Bloom", tt: "Hit 6 deals +25% direct damage to each enemy struck by hit 5 this chain.", vfx: "Hit 5 closes a bud over each tagged enemy. The second explosion opens it in a spray of petals.", look: { b: '#3E7A3A', e: '#E8BE58', g: '#E8BE58', h: '#2E5A2A', a: '#E8243E', l: '#FF6A86', ring: 'rose' } },
  { id: 'AN05', f: 'an', s: 4, name: "Flywheel", model: "Four orange scoops turn over the vents of a steel turbine.", tn: "Redline", tt: "If hit 4 connects, both explosions gain 0.35 W of radius this chain. Their target caps stay at four and five.", vfx: "The scoops spin up on the fourth return. Hot vents outline the actual blast radii.", look: { b: '#8A8E9E', e: '#D0D6E6', g: '#FF8A2A', h: '#4A4A54', a: '#FF7A30', l: '#FFB04A', ring: 'turbine' } },
  { id: 'AN06', f: 'an', s: 5, name: "Cupid’s Halo", model: "White wings frame a pink heart above a gold-edged enamel band.", tn: "Heartstring", tt: "The enemy struck by hit 7 takes +30% direct damage from hit 8 if the pet crosses it. Other victims take normal damage.", vfx: "Two pink ribbons meet in a heart on the beam target. The shooting star breaks the ribbon on contact.", look: { b: '#F6E8F0', e: '#E8BE58', g: '#E8BE58', h: '#FF8AC0', a: '#FF5A9A', l: '#FF9ACD', ring: 'cupid' } },
  { id: 'AN07', f: 'an', s: 5, name: "Raijin", model: "Three black lacquer drums with golden scrolls sit between jagged gold lightning blades.", tn: "Thunderclap", tt: "Each blast on hits 5 and 6 gains +10% direct damage per extra distinct enemy it connects with, up to +30% for everyone in that blast.", vfx: "Gold lightning jumps between the drums. Three drumbeats build to a single thunderclap.", look: { b: '#1E1A22', e: '#E8BE58', g: '#E8BE58', h: '#2A2228', a: '#FFD447', l: '#FFE07A', ring: 'raijin' } },
  { id: 'AN08', f: 'an', s: 5, name: "Ouroboros", model: "A jade dragon bites its tail beneath a swept gold horn and a violet eye.", tn: "Full Circle", tt: "Each successful hit from 1–4 stores one scale. Hit 7 gains +12% direct damage per scale, up to +48%. Spend them on firing, even on a miss.", vfx: "A jade trail coils behind each return. Up to four glowing scales travel into the beam rack.", look: { b: '#3EA86A', e: '#C8FFD8', g: '#E8BE58', h: '#2E7A4A', a: '#9A6AFF', l: '#7AFFB0', ring: 'ouroboros' } },
  { id: 'AN09', f: 'an', s: 6, name: "Asteria", model: "Four pointed violet stars turn around a midnight-blue band engraved with a gold star chart.", tn: "Constellation", tt: "On hit 7 contact, also strike up to three other enemies hit by 5 or 6 within 2.5 W of the beam target at 30% power each. If none qualify, the primary gains +60% direct damage instead.", vfx: "The four stars unfold into a working astrolabe. A constellation joins eligible victims, or the stars align as one lens against a lone boss.", look: { b: '#1E2A6A', e: '#E8BE58', g: '#E8BE58', h: '#141A44', a: '#B48CFF', l: '#C8B0FF', ring: 'asteria' } },
  { id: 'AN10', f: 'an', s: 6, name: "Nezha’s Wheels", model: "Swept gold fire blades, red silk streamers and a lotus jewel turn around a blazing wheel.", tn: "Lotus Ascension", tt: "If hit 7 connects, hit 8 gains +40% direct damage on its first victim and +20% on each later victim. Order by actual flight contact.", vfx: "The four lotus gems open into a single flower around the diagonal hoop. Its petals peel back as the pet passes and red silk traces its flight.", look: { b: '#E8442A', e: '#FFD27A', g: '#E8BE58', h: '#C8242E', a: '#FF8AB8', l: '#FFB04A', ring: 'nezha' } },
];
const WEP_BY_ID = {}; WEP_DEFS.forEach(d => { WEP_BY_ID[d.id] = d; });
const WEP_AN_ADD = WEP_AN_DEFS.filter(d => !WEP_BY_ID[d.id]); WEP_AN_ADD.forEach(d => { WEP_DEFS.push(d); WEP_BY_ID[d.id] = d; });
const WEP_STAR_NAME = { 3: 'Three-star', 4: 'Four-star', 5: 'Five-star', 6: 'Six-star' };
const WEP_STAR_COL = { 3: '#7FB8F0', 4: '#B983F5', 5: '#FFB43C', 6: '#FF6FD8' };
const WEP_RNG = { f: null };   // (the weapon dice: Math.random unless a test seeds them)
const wepR = () => (WEP_RNG.f || Math.random)();
const wepUid = () => 'w' + Math.random().toString(36).slice(2, 10).padEnd(8, '0');

/* ---- the numbers ---- */
const wepDef = w => w && WEP_BY_ID[w.d] || null;
const wepFam = w => { const d = wepDef(w); return d ? WEP_FAM[d.f] : null; };
/* a weapon's amplification at its rank (a fraction) */
function wepAmpOf(w) { const d = wepDef(w); if (!d) return 0; const C = WEP_CFG.amp[d.s] || [0, 0]; return Math.round((C[0] + C[1] * clamp(w.k | 0, 0, WEP_CFG.maxRank)) * 1000) / 1000; }
/* (v570 WP) each weapon's ability in one plain line, for the cards (the user: players don't need shapes and detailed descriptions); the full rule (tt) stays for the code and tests */
const WEP_SHORT = {
  BS01: 'Bonus damage to healthy enemies on the first swing.',
  BS02: 'The finishing swing reaches further.',
  BS03: 'The third swing hits harder on enemies the second one hit.',
  BS04: 'The finisher leaves a ring of thorns that hurts enemies who touch it.',
  BS05: 'Hitting two or more enemies makes the next swing wider and stronger.',
  BS06: 'The finisher sends a wave rushing back to you, hitting enemies along the way.',
  BS07: 'Each hit opens a petal; the finisher grows bigger and stronger with every one.',
  BS08: 'Against a lone enemy, a mirror blade follows the finisher for an extra cut.',
  BS09: 'Each hit opens a small door; the finisher sends a cut flying from every door.',
  BS10: 'The finisher becomes a crown and fires seven homing feathers.',
  CL01: 'The first swing hits harder.',
  CL02: 'The ground breaker\'s impact is bigger.',
  CL03: 'Bonus damage to badly wounded enemies.',
  CL04: 'The second swing sweeps wider and hits more enemies.',
  CL05: 'The third swing throws a spark at another nearby enemy.',
  CL06: 'The ground breaker leaves a pool of lava that keeps burning enemies.',
  CL07: 'Each hit marks enemies with a rune; the ground breaker hits harder for every rune.',
  CL08: 'If the target is below half health, a second blade falls on it.',
  CL09: 'The ground breaker plants a moon shadow that crushes enemies inside a moment later.',
  CL10: 'Each hit stores a bell toll; the ground breaker releases them as expanding rings.',
  DD01: 'The first cut hits harder on an unharmed enemy.',
  DD02: 'The plunge\'s second blade hits harder if both blades strike the same enemy.',
  DD03: 'The fourth cut stains its target, making every later cut hit it harder.',
  DD04: 'After a kill, the next cut leaps to a new enemy with bonus damage.',
  DD05: 'Back-to-back cuts on the same enemy throw sparks for extra damage.',
  DD06: 'Cuts leave stinging beads that all pop after the plunge.',
  DD07: 'Each kill powers up the next cut.',
  DD08: 'Twice a combo, a wisp flies off to strike another enemy.',
  DD09: 'After the plunge, echoes of your last eight cuts strike again.',
  DD10: 'Pairs of cuts draw hearts that burst after the plunge.',
  SP01: 'The ground breaker reaches further.',
  SP02: 'The first sweep is wider.',
  SP03: 'The first quick thrust is wider and can hit one more enemy.',
  SP04: 'Thrusts hit harder on every enemy after the first.',
  SP05: 'The ground breaker hits harder on enemies the quick thrusts struck.',
  SP06: 'Thrust tips burrow underground and erupt as fangs.',
  SP07: 'After the ground breaker, a tether snaps back and hits enemies along its path.',
  SP08: 'Sweeps plant buds that bloom into damage after the ground breaker.',
  SP09: 'The ground breaker opens a cross of four beams through its target.',
  SP10: 'The first quick thrust pins a star to an enemy; the ground breaker fires a lance through it.',
  SA01: 'Charges its strong shot faster.',
  SA02: 'The strong shot splashes onto nearby enemies.',
  SA03: 'The third quick shot hits harder on the same target as the first two.',
  SA04: 'The strong shot arcs to another enemy.',
  SA05: 'Long-range beams hit harder.',
  SA06: 'The strong shot leaves a pearl that bursts a moment later.',
  SA07: 'Quick shots power up the strong shot.',
  SA08: 'Some shots refract into extra rays.',
  SA09: 'The strong shot pierces through a whole line of enemies.',
  SA10: 'Quick shots wake stars that fly at enemies after the strong shot.',
  AN01: "Hit 4 rings out harder if the first three rings all struck the same enemy.",
  AN02: "Your shooting star cuts a wider path.",
  AN03: "The solo rings hit harder on far-away targets.",
  AN04: "The second dive hits harder on enemies the first dive struck.",
  AN05: "If the fourth ring connects, both dives blast a wider area.",
  AN06: "Your shooting star hits harder on the enemy the beams struck.",
  AN07: "Each dive hits harder for every extra enemy caught in its blast.",
  AN08: "Every solo ring that connects powers up the four beams.",
  AN09: "The beams link to enemies the dives struck, or focus into one stronger lens on a lone foe.",
  AN10: "If the beams connect, your shooting star hits much harder, most of all on its first victim."
};
/* (v564 WP) the smith's materials. The user: "Upgrading weapons should cost ingredients (stones and rare ingredients dropped by bosses,
   monsters and mini bosses) as well as money and crystals. 1000 per level upgrade. The higher level require rarer ingredients and rarer
   ingredients are harder to come by, dropped by higher level monsters, bosses and mini bosses." Five, common to rare: two stones, a shard,
   then two rare ingredients. Who drops what (wepMatRoll): any monster now and then (an elite often), a mini boss two or three, a boss
   three to five with one of the rarest its floor allows; the rarer ones only from deeper floors, the rarest from bosses alone. */
const WEP_MATS = [
  { id: 'iron', name: 'Iron Stone', short: 'Iron', t: 1, c: '#A9B4C0', d: '#5A6470', w: 50, from: 1 },
  { id: 'moon', name: 'Moonsilver Stone', short: 'Moonsilver', t: 2, c: '#D9ECFA', d: '#7393B0', w: 24, from: 6 },
  { id: 'sky', name: 'Skyglass Shard', short: 'Skyglass', t: 3, c: '#7FE0FF', d: '#2C7FA8', w: 11, from: 14 },
  { id: 'ember', name: 'Phoenix Ember', short: 'Ember', t: 4, c: '#FFA24A', d: '#B2401C', w: 5, from: 22 },
  { id: 'star', name: 'Dragonstar Heart', short: 'Dragonstar', t: 5, c: '#F2A8FF', d: '#7A3CA8', w: 2, from: 30 }];
const WEP_MAT = Object.fromEntries(WEP_MATS.map(m => [m.id, m]));
/* what each rank asks (the next rank k = 1..10): coins 1000 a rank, crystals 10 x the rank, and stones: the higher ranks the rarer ones */
const WEP_MAT_NEED = [null, { iron: 3 }, { iron: 5 }, { iron: 5, moon: 2 }, { iron: 6, moon: 3 }, { moon: 5, sky: 2 }, { moon: 6, sky: 3 }, { sky: 5, ember: 1 }, { sky: 6, ember: 2 }, { ember: 3, star: 1 }, { ember: 4, star: 2 }];
function wepNeedNext(w) {
  const d = wepDef(w), k = (w && w.k | 0) + 1; if (!d || k > WEP_CFG.maxRank) return null;
  const mats = Object.assign({}, WEP_MAT_NEED[k]); if (d.s >= 6) Object.keys(mats).forEach(id => { mats[id] += WEP_MAT[id].t >= 4 ? 1 : 2; });   // (a six-star asks a little more)
  return { coins: 1000, crystals: 10 * k, mats };
}
/* what drops: level = the floor's depth (a rift's own level), who = 'mon' | 'elite' | 'lesser' | 'boss'; rng optional. Returns ids */
function wepMatRoll(level, who, rng) {
  const R = rng || Math.random, lv = Math.max(1, level | 0), cap = who === 'boss' ? 5 : who === 'lesser' ? 4 : 3;
  const ok = WEP_MATS.filter(m => m.t <= cap && lv >= m.from), pick = () => { const tot = ok.reduce((a, m) => a + m.w, 0); let x = R() * tot; for (const m of ok) { x -= m.w; if (x < 0) return m.id; } return ok[0].id; };
  let n = who === 'boss' ? 3 + Math.floor(R() * 3) : who === 'lesser' ? 2 + (R() < 0.5 ? 1 : 0) : who === 'elite' ? (R() < 0.6 ? 1 : 0) : (R() < 0.1 ? 1 : 0);
  const out = []; for (let i = 0; i < n; i++) out.push(pick());
  if (who === 'boss' && ok.length) out[0] = ok[ok.length - 1].id;   // (a boss: one of the rarest its floor allows)
  return out;
}
function wepMatsHave(id) { return Math.floor((st && st.wmats && st.wmats[id]) || 0); }
function wepBankMats(list) { if (!st) return; st.wmats = st.wmats || {}; (list || []).forEach(id => { if (WEP_MAT[id]) st.wmats[id] = Math.min(9999, (st.wmats[id] || 0) + 1); }); }
/* the cost of the next rank (coins), or 0 at the top */
function wepCostNext(w) { const n = wepNeedNext(w); return n ? n.coins : 0; }   // (v564: 1000 coins a rank, with crystals and materials: wepNeedNext)
/* the pet's weapon, its legacy minimum, and the amplification it fights with: the greater of the two, never both */
function wepOf(p) { if (!p || !p.wep || typeof st === 'undefined' || !st || !Array.isArray(st.weps)) return null; return st.weps.find(w => w.u === p.wep) || null; }
function wepAmp(p) { const w = wepOf(p); return Math.max(p && p.wepLeg > 0 ? p.wepLeg : 0, w ? wepAmpOf(w) : 0); }
/* who carries a weapon, if anyone (the pet holds the one link) */
function wepOwner(u) { if (typeof st === 'undefined' || !st) return null; return [st].concat(st.others || [], (typeof HERO !== 'undefined' && HERO ? HERO.gear() : []) /* v688 HERO */).find(p => p.wep === u) || null; }
const wepPct = v => `${Math.round(v * 1000) / 10}%`.replace('.0%', '%');
const wepName = w => { const d = wepDef(w); return d ? d.name : 'Weapon'; };
const wepRankText = w => `+${w.k | 0}`;
const wepSrcText = w => ({ summon: 'Weapon Summon', boss: 'Boss drop', clear: 'Dungeon clear', test: 'Test' }[w.src] || 'Found');

/* ---- rolling ---- */
function wepRollStars(src, R) { R = R || wepR; const w = WEP_CFG.rates[src] || WEP_CFG.rates.clear, tot = w.reduce((a, b) => a + b, 0); let x = R() * tot; for (let i = 0; i < 4; i++) { x -= w[i]; if (x < 0) return 3 + i; } return 3; }
/* a family uniformly (v604 AK: six, 1/6 each), then one of its weapons of those stars uniformly; a mark uniformly. No other bias, no rerolls */
function wepPick(stars, R) { R = R || wepR; const nF = WEP_FAM_ORDER.length, f = WEP_FAM_ORDER[Math.min(nF - 1, Math.floor(R() * nF))], pool = WEP_DEFS.filter(d => d.f === f && d.s === stars); return pool[Math.min(pool.length - 1, Math.floor(R() * pool.length))]; }
function wepNew(def, src, R) { R = R || wepR; return { u: wepUid(), d: def.id, k: 0, m: WEP_MARK_IDS[Math.min(3, Math.floor(R() * 4))], lk: 0, src, at: Date.now(), nw: 1 }; }
/* (the shared ten-pull guarantee, used by the eggs and the weapons alike, 22-gift.js) rolls: the stars rolled in order; ten:
   whether this is a ten-pull; counter: ten-pulls since the last six-star. A full counter (PITY_N) turns a random roll of this
   ten-pull into a six-star; a ten-pull with a six-star resets it, one without adds one; single pulls change nothing */
function tenPity(rolls, ten, counter, R) {
  R = R || Math.random; const sure = ten && counter >= PITY_N, out = rolls.slice();
  if (sure && out.length && !out.includes(6)) out[Math.floor(R() * out.length)] = 6;
  const next = ten ? (out.includes(6) ? 0 : Math.min(PITY_N, counter + 1)) : counter;
  return { rolls: out, counter: next, sure };
}

/* ---- the bag ---- */
const wepRoom = () => WEP_CFG.bag - ((st && st.weps) || []).length;
/* new weapons in: what fits goes in the bag, the rest waits (st.wepOwed) and comes in when room frees. Never lost */
function wepBank(list) {
  if (!st.weps) st.weps = []; if (!Array.isArray(st.wepOwed)) st.wepOwed = [];
  const kept = [], owed = [];
  (list || []).forEach(w => { if (st.weps.length < WEP_CFG.bag) { st.weps.push(w); kept.push(w); } else { st.wepOwed.push(w); owed.push(w); } });
  return { kept, owed };
}
function wepOwedIn() { if (!st || !Array.isArray(st.wepOwed) || !st.wepOwed.length) return 0; let n = 0; while (st.wepOwed.length && st.weps.length < WEP_CFG.bag) { st.weps.push(st.wepOwed.shift()); n++; } return n; }
/* equip on a pet (it leaves whoever carried it, in the same step); null takes it off */
function wepEquip(p, u) {
  if (!p) return false;
  if (u == null) { p.wep = null; return true; }
  const w = (st.weps || []).find(x => x.u === u); if (!w) return false;
  const prev = wepOwner(u); if (prev && prev !== p) prev.wep = null;
  p.wep = u; w.nw = 0; return true;
}
function wepLock(u, on) { const w = (st.weps || []).find(x => x.u === u); if (!w) return false; w.lk = on ? 1 : 0; return true; }
/* the smith: one rank, paid in coins; always succeeds; the item, its mark and its stars stay */
function wepUpgrade(u) {
  const w = (st.weps || []).find(x => x.u === u); if (!w) return { ok: false, why: 'missing' };
  if ((w.k | 0) >= WEP_CFG.maxRank) return { ok: false, why: 'max' };
  const N = wepNeedNext(w), c = N.coins; if ((st.coins || 0) < c) return { ok: false, why: 'coins', need: c };
  if ((st.crystals || 0) < N.crystals) return { ok: false, why: 'crystals', need: N.crystals };
  const short = Object.keys(N.mats).filter(id => wepMatsHave(id) < N.mats[id]); if (short.length) return { ok: false, why: 'mats', ids: short };
  st.coins -= c; st.crystals -= N.crystals; Object.keys(N.mats).forEach(id => { st.wmats[id] -= N.mats[id]; });
  w.k = (w.k | 0) + 1; w.sp = (w.sp || 0) + c; return { ok: true, cost: c, k: w.k };
}
/* salvage: coins for it; never an equipped or locked one */
function wepSalvageValue(w) { const d = wepDef(w); return d ? (WEP_CFG.scrap[d.s] || 0) + Math.floor((w.sp || 0) / 2) : 0; }
function wepSalvage(u) {
  const i = (st.weps || []).findIndex(x => x.u === u); if (i < 0) return { ok: false, why: 'missing' };
  const w = st.weps[i]; if (w.lk) return { ok: false, why: 'locked' }; if (wepOwner(u)) return { ok: false, why: 'equipped' };
  const c = wepSalvageValue(w); st.weps.splice(i, 1); st.coins += c; wepOwedIn(); return { ok: true, coins: c };
}

/* ---- the Weapon Summon (22-gift.js draws it): n is 1 or 10. Resolved in order and committed in one step with the crystals
   and the pity counter; a retry of the same transaction id returns the saved result instead of pulling again ---- */
function wepSummonRoll(n, R) {
  R = R || wepR; const ten = n >= WEP_CFG.price.n, rolls = [];
  for (let i = 0; i < n; i++) rolls.push(wepRollStars('summon', R));
  const P = tenPity(rolls, ten, st.wpity || 0, R);
  const list = []; let hits = 0;
  P.rolls.forEach(s => { const d = wepPick(s, R); list.push(wepNew(d, 'summon', R)); if (s < 6) return; hits++;
    const used = [d.id]; for (let i = 1; i < WEP_CFG.jackpot; i++) { const L = WEP_DEFS.filter(x => x.s === 6 && !used.includes(x.id)), e = L[Math.min(L.length - 1, Math.floor(R() * L.length))]; used.push(e.id); list.push(wepNew(e, 'summon', R)); } });   // (the bonus never rolls again; what the bag has no room for waits, wepBank)
  return { list, counter: P.counter, sure: P.sure, hits };
}
function wepSummon(n, tx) {
  if (!st) return { ok: false, why: 'state' };
  n = n >= WEP_CFG.price.n ? WEP_CFG.price.n : 1;
  if (tx && st.wpLast && st.wpLast.tx === tx) return { ok: true, again: true, list: st.wpLast.u.map(u => st.weps.find(w => w.u === u)).filter(Boolean), sure: !!st.wpLast.sure };
  const cost = n >= WEP_CFG.price.n ? WEP_CFG.price.ten : WEP_CFG.price.one;
  if (wepRoom() < n) return { ok: false, why: 'room' };
  if ((st.crystals || 0) < cost) return { ok: false, why: 'crystals', need: cost - (st.crystals || 0) };
  const r = wepSummonRoll(n);
  // (one step: the crystals, the counter, the items and the record of this transaction)
  st.crystals -= cost; st.wpity = r.counter; wepBank(r.list);
  st.wpLast = { tx: tx || ('t' + Date.now().toString(36)), u: r.list.map(w => w.u), sure: r.sure ? 1 : 0 };
  st.wpHist = (Array.isArray(st.wpHist) ? st.wpHist : []).concat(r.list.map(w => ({ d: w.d, m: w.m, at: w.at }))).slice(-100);
  st.wpPulls = (st.wpPulls || 0) + n;
  return { ok: true, list: r.list, sure: r.sure, hits: r.hits, cost };
}
/* ---- drops: a main boss's 20% check, a whole dungeon's guaranteed one. Never a six-star (their tables hold none) ---- */
function wepDrop(src, R) { R = R || wepR; const s = wepRollStars(src, R); return wepNew(wepPick(Math.min(5, s), R), src, R); }
function wepBossRoll(R) { R = R || wepR; return R() < WEP_CFG.bossChance ? wepDrop('boss', R) : null; }
/* (a finished run's rewards, 21-dungeon / 21b-rift-ui): bosses = main bosses defeated in it, clear = the whole run complete.
   Returns the reward lines' items and banks them */
function wepRunRewards(bosses, clear) {
  const got = []; for (let i = 0; i < (bosses | 0); i++) { const w = wepBossRoll(); if (w) got.push(w); }
  if (clear) got.push(wepDrop('clear'));
  if (got.length) wepBank(got);
  return got;
}

/* (v604 AK) Developer tools > Weapons: "Add all ten Anklets to my weapon bag": one real copy of each Anklet design not owned yet
   (a fresh instance: +0, a mark rolled as any copy's, worn by no one, marked new, src 'test'); through the bag's own rules (what
   does not fit waits for room); only that button runs it; a second tap adds nothing. Returns { given, had, total } */
function wepGiveAnklets() {
  if (!st) return null; const own = new Set((st.weps || []).concat(st.wepOwed || []).map(w => w.d)), defs = WEP_DEFS.filter(d => d.f === 'an'), list = defs.filter(d => !own.has(d.id)).map(d => wepNew(d, 'test'));
  if (list.length) wepBank(list); return { given: list, had: defs.length - list.length, total: defs.length };
}
/* ---- the save ---- */
function cleanWeps(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).filter(w => w && typeof w === 'object' && typeof w.u === 'string' && /^w[a-z0-9]{4,12}$/.test(w.u) && WEP_BY_ID[w.d] && !seen.has(w.u) && seen.add(w.u)).slice(0, WEP_CFG.bag + 400).map(w => ({
    u: w.u, d: w.d, k: Math.floor(numOr(w.k, 0, 0, WEP_CFG.maxRank)), m: WEP_MARKS[w.m] ? w.m : 'edge', lk: w.lk ? 1 : 0, src: ['summon', 'boss', 'clear', 'test'].includes(w.src) ? w.src : 'boss', at: Math.floor(numOr(w.at, 0, 0, 1e14)), nw: w.nw ? 1 : 0, sp: Math.floor(numOr(w.sp, 0, 0, 1e9)) }));
}
/* after loading: a pet only carries a weapon the house owns, and no weapon is carried twice */
function linkWeps(s) {
  const byU = new Set((s.weps || []).map(w => w.u)), used = new Set();
  [s].concat(s.others || []).forEach(p => { const u = typeof p.wep === 'string' ? p.wep : null; p.wep = u && byU.has(u) && !used.has(u) ? (used.add(u), u) : null; p.wepLeg = Math.round(numOr(p.wepLeg, 0, 0, 5) * 1000) / 1000; });
}
/* the Ring's Power, as it was before v561: the HP a ring gets instead (the necklace's band at the same rarity and the same place
   in it), so no ring is left without a main bonus */
function ringAtkToHp(r, v) { const A = ACC_MAIN.atk[r] || ACC_MAIN.atk[0], H = ACC_MAIN.hp[r] || ACC_MAIN.hp[0], u = clamp((v - A[0]) / Math.max(1e-6, A[1] - A[0]), 0, 1); return Math.round((H[0] + (H[1] - H[0]) * u) * 1000) / 1000; }
/* (v562 WP) a ring's defence from its old main bonus (from: 'atk' before v561, 'hp' in v561): the same rarity and the same place in its band */
function ringToDef(r, from, v) { const A = (ACC_MAIN[from] || ACC_MAIN.atk)[r] || ACC_MAIN.atk[0], D = ACC_MAIN.def[r] || ACC_MAIN.def[0], u = clamp((v - A[0]) / Math.max(1e-6, A[1] - A[0]), 0, 1); return Math.round((D[0] + (D[1] - D[0]) * u) * 1000) / 1000; }
/* (v561 WP) the one-time migration, on the raw save o (before sanitize keeps it): every pet's old universal attack bonus (the Ring
   it wore: its Power) is captured as that pet's legacy minimum, then every ring's Power becomes HP. The original save is kept in
   this browser (pocket-pet-prewep-v1) so it stays recoverable. Runs once (o.wepV); a reload of a migrated save changes nothing */
const WEP_V = 1;
function migrateWeapons(o) {
  if (!o || typeof o !== 'object' || o.wepV >= WEP_V) return false;
  try { if (typeof localStorage !== 'undefined' && !localStorage.getItem('pocket-pet-prewep-v1')) localStorage.setItem('pocket-pet-prewep-v1', JSON.stringify(o)); } catch (e) { /* (no room: the migration still runs) */ }
  const accs = Array.isArray(o.accs) ? o.accs : [], byU = new Map(accs.filter(a => a && typeof a.u === 'string').map(a => [a.u, a]));
  const pets = [o].concat(Array.isArray(o.others) ? o.others : []);
  pets.forEach(p => { if (!p || typeof p !== 'object') return; const ring = p.acc && typeof p.acc === 'object' && p.acc.ring ? byU.get(p.acc.ring) : null; const v = ring && ring.t === 'ring' && ring.s ? numOr(ring.s.atk, 0, 0, 5) : 0; p.wepLeg = v > 0 ? Math.round(v * 1000) / 1000 : 0; });
  accs.forEach(a => { if (!a || a.t !== 'ring' || !a.s || typeof a.s !== 'object') return; const rr = Math.round(numOr(a.r, 0, 0, 5)), v = numOr(a.s.atk, 0, 0, 5); delete a.s.atk; if (!(a.s.def > 0)) a.s.def = ringToDef(rr, 'atk', v || ACC_MAIN.atk[rr][0]); });   // (v562 WP: the ring's Power becomes defence)
  o.wepV = WEP_V; o.weps = Array.isArray(o.weps) ? o.weps : []; o.wpity = o.wpity | 0;
  return true;
}
if (typeof self !== 'undefined') self.WEAPONS = { CFG: WEP_CFG, FAM: WEP_FAM, DEFS: WEP_DEFS, BY_ID: WEP_BY_ID, MARKS: WEP_MARKS, ampOf: wepAmpOf, amp: wepAmp, of: wepOf, owner: wepOwner, costNext: wepCostNext, needNext: wepNeedNext, MATS: WEP_MATS, MAT: WEP_MAT, matRoll: wepMatRoll, bankMats: wepBankMats, rollStars: wepRollStars, pick: wepPick, newW: wepNew, tenPity, bank: wepBank, equip: wepEquip, lock: wepLock, upgrade: wepUpgrade, salvage: wepSalvage, summon: wepSummon, summonRoll: wepSummonRoll, drop: wepDrop, bossRoll: wepBossRoll, runRewards: wepRunRewards, clean: cleanWeps, link: linkWeps, migrate: migrateWeapons, ringAtkToHp, ringToDef, RNG: WEP_RNG, room: wepRoom, giveAnklets: wepGiveAnklets };
