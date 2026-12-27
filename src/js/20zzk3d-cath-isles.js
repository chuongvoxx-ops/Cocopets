/* ---------- v488 WC: THE STORM BELFRY IN ISLANDS (Rift 12, stage 6, biome 'cathstorm').
   The user (2026-12-11): the dungeon broken into subsections the pet travels between freely, joined not only by stairs and
   bridges but by zip lines and a jumping machine that throws the pet up high, so the floor has levels and is not flat.
   The floor is still the engine's generated floor (genFloor, wrapped here for this one stage) but grown with wide gaps between
   groups of rooms; the corridors between groups are cut, so the floor is 4-6 ISLANDS (one to three rooms each) over the storm
   abyss, at three LEVELS (0 low, 1 mid, 2 high). The level is a look only: every island stays on the one tile plane (collision,
   the monsters, everything standing is drawn as before); its height reads through its cliffs, the masts and the launch arc.
   Neighbouring islands are joined by DEVICES:
     zip line  a mast at each end and one brass trolley on a copper cable, ridden both ways: stand at a mast for a moment (the
               stage's usual stand-to-use) and the pet hangs from the trolley and slides across; downhill fast, uphill and the empty
               trolley's return by motor (it comes to the end the pet waits at)
     launcher  a coiled pad on each island: step on it and stay a moment, and it throws the pet in a tall arc to the other pad
     bridge    now and then an ordinary bridge (a stair, drawn, when the levels differ)
   Every island is reachable both ways from the start, and every walkable tile with it (checked when the map is made; a failed
   layout is made again). The monsters are the floor's own packs, room by room, so they are spread over the islands (none on the
   start island) and never on a device; each stays on its island (fliers are held to it). While it rides the pet takes no
   orders and no damage; the camera follows it in the air. The far door stands on the exit island, the highest, and opens when
   the floor is clear, as before.
   Data for the pictures and the bench: M.isles (see /home/claude/work/v488-notes.md, "DATA FOR WV"): islands (tiles, level),
   devices (kind, both ends, the cable's curve, live state) and the riding pet (X.me.ride). Pictures: CATH_ISLES.art (set by the
   visuals' file); without it the plain debug drawing below. window.__WC_ISLES = 0 turns the islands off (the old floor) ---------- */
const CATH_ISLES = (() => {
  const TAU = Math.PI * 2, HAS_W = typeof window !== 'undefined';
  const RMo = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const LOW = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v, sm = u => { u = clamp01(u); return u * u * (3 - 2 * u); }, lerpN = (a, b, u) => a + (b - a) * u;
  /* the numbers: cable anchors (tiles above the plane), the pet's hang under the wheels, ride speeds (tiles/s) and accelerations,
     the trolley's call speed, the brake run at the far end; the launcher's charge (s), its pad's reach, the landing's hold */
  const ZIP = { base: 2.3, step: 1.2, hang: 1.0, board: 0.36, drop: 0.32, vDown: 8.4, aDown: 7.5, vMotor: 5.6, aMotor: 7, vCall: 7, vEnd: 2.2, aBrake: 11, minLen: 6.5, maxLen: 19 };
  const LAU = { charge: 0.42, r: 0.8, land: 0.28, minLen: 6, maxLen: 23 };
  const GAP_IN = [2, 3], GAP_OUT = [8, 11];   // (between rooms of one island; between islands)
  const ZOOM = { enter: 0.22, exit: 0.25, minLen: 8, maxLen: 26, vTop: 26, dMin: 0.6, dMax: 1.0 };   // v490 WC: the zooming machine (Dark): its leap in, its pop out, its rail's length range, top speed, the shot's time range (s)
  /* v619 PL: the tuning of the three plays added in v619 (see "v619 PL" in stage() below): BOUNCE (bounce, a launch kind), FLAP (flap, a
     zoom kind), JUMP (djump, a launch kind). Times in s, heights in tiles above the pad / the route */
  const PL3 = {
    bounce: { n: 3, H: [0.9, 1.8, 2.8], Hrm: [0.45, 0.75, 1.05], tb0: 0.28, tbH: 0.11, tc: 0.09, win: 0.6, moon: 1.32, moonT: 1.05, dur0: 0.8, durL: 0.026 },
    flap: { dur0: 1.25, durL: 0.08, dMin: 2.0, dMax: 3.1, h0: 0.9, vh0: 2.0, g: 8.5, V: 4.0, cd: 0.1, Hmax: 3.0, rad: 0.55, en: 0.34, ex: 0.4, ease: 0.3 },
    djump: { dur0: 1.0, durL: 0.032, Hd: [2.4, 1.8], win: 0.2, show: 0.5, two: 15 },
    /* v621 FR: SPRING JUMP (bjump, a launch kind: the Moon Castle's spring machine, mspring): BOUNCE's three timed bounces wind the
       spring (PL3.bounce's own timing), then the fling is JUMP's arc (top a0 + aL * len tiles, aMin..aMax, times BOUNCE's factor for
       the presses in a row) with two rings over it, a third (gold) only after a perfect wind; Hd each double jump's rise, win the
       press's window either side of an arc's top, dur0 + durL * len the plain arc's time */
    bjump: { dur0: 0.85, durL: 0.028, Hd: [2.2, 1.8, 1.5], win: 0.22, show: 0.5, a0: 3.0, aL: 0.1, aMin: 3.6, aMax: 4.8, heal: 0.08 } };
  /* v490 WC: all three of the rift's elemental dungeons are islands now (the user: "apply this same redesign of the storm belfrey to
     all the dungeons in this rift"): Light zip lines + launchers, Dark + the zooming machine, Thunder as v488 */
  const LAND = { cathlight: 'light', cathdark: 'dark', cathstorm: 'storm', garden: 'garden', garden2: 'garden2', garden3: 'garden3', belfoundry: 'foundry', belstorm: 'gale', ashen: 'ember', rimeforge: 'rime', glassheart: 'glass', dunes: 'sand', mesa: 'rust', nightdune: 'bone', sepulchre: 'hour', borrowed: 'stair', orrery: 'lull', glacier: 'floe', observatory: 'obsv', whiteout: 'drift', wreckfield: 'hulk', coolant: 'cool', engineheart: 'core', catalogue: 'tomes', binding: 'silv', archive: 'candy', mare: 'ashm', shafts: 'geod', innertide: 'marb', cloister: 'clst', courtyard: 'calc', sanctuary: 'sanc', greyshore: 'gshr', prismreef: 'prsm', huedeep: 'hued' };   /* v620 SC: Rift 10's three (the Grey Shore, the Prism Reefs, the Deep of the Fallen Colour) */   /* v619 MB: Rift 8's three (the Mare of Ash, the Hollow Shafts, the Moon Castle) and Rift 9's three (the Outer Cloister, the Calcite Courtyard, the Petrified Sanctuary) */   /* v536 IC: Rift 5's three dungeons (the Split Iceberg, the Frozen Stair, the Last Shelter): ice islands on three levels over the abyss */   /* v525 OR: and the Drowsing Orrery (moonlit teal) */   /* v521 SP: Rift 4's two fight dungeons: the Clockless Hall, the Corner Kennels */   /* v509 DS: Rift 3's three (the Buried Road, the Rust Flats, the Moonlit Barrows): low platforms on the sand and high islands and mesas over it */   /* v508 RZ: Rift 0's three dungeons (the Cinder Galleries, the Rimebound Forge, the Glass Heart) as islands rising out of the lava */   // v505 BF: the Drowned Belfry's Bell Foundry Undercroft (bunkers over the flooded deep) and Storm Galleries (platforms in the storm)   // v500 EO: the Egg Orchard (Rift 02's garden) in islands too; v502 EO: and its Glassless Conservatory (garden2, islands in purple water) and Thorn Walks (garden3)
  const isG = l => l === 'garden' || l === 'garden2' || l === 'garden3';   // v502 EO: the garden's three lands
  /* v505 BF: the lands whose devices have a look of their own (d.g, the garden's way: the tree's links only, then extras): the garden's
     three and the Belfry's two. isB: the Belfry's two (its rift and its biomes) */
  const isB = l => l === 'foundry' || l === 'gale' || l === 'belfoundry' || l === 'belstorm', isC = l => l === 'ember' || l === 'rime' || l === 'glass' || l === 'ashen' || l === 'rimeforge' || l === 'glassheart', isS = l => l === 'sand' || l === 'rust' || l === 'bone' || l === 'dunes' || l === 'mesa' || l === 'nightdune', isR = l => l === 'hour' || l === 'stair' || l === 'lull' || l === 'sepulchre' || l === 'borrowed' || l === 'orrery', isA = l => l === 'floe' || l === 'obsv' || l === 'drift' || l === 'glacier' || l === 'observatory' || l === 'whiteout', isY = l => l === 'hulk' || l === 'cool' || l === 'core' || l === 'wreckfield' || l === 'coolant' || l === 'engineheart', isL = l => l === 'tomes' || l === 'silv' || l === 'candy' || l === 'catalogue' || l === 'binding' || l === 'archive', isM = l => l === 'ashm' || l === 'geod' || l === 'marb' || l === 'mare' || l === 'shafts' || l === 'innertide', isV = l => l === 'clst' || l === 'calc' || l === 'sanc' || l === 'cloister' || l === 'courtyard' || l === 'sanctuary', isK = l => l === 'gshr' || l === 'prsm' || l === 'hued' || l === 'greyshore' || l === 'prismreef' || l === 'huedeep', isD = l => isG(l) || isB(l) || isC(l) || isS(l) || isR(l) || isA(l) || isY(l) || isL(l) || isM(l) || isV(l) || isK(l);   /* v620 SC: isK Rift 10's */   /* v619 MB: isM Rift 8's, isV Rift 9's */   /* v508 RZ: isC, the caldera's three */
  /* v505 BF: swinging rides (a pendulum under a hanging point: always at hand): the vine and the Galleries' bell rope */
  /* v509 DS: the desert's rides play as the caldera's seven (PM: each one's way of being played; d.pg): the sandworm and the coffin boat as the
     raft, the rib catapult and the grave hand as the eruption, the jaw-tooth, hoodoo and spine hops as the stones, the fang and the soul
     chain as the fire chain, the tumbleweed and the bone wyrm as the chute, the crystal cannon as the cannon, the dust devil as the valve */
  const PM = { worm: 'surf', coffin: 'surf', rib: 'geyser', hand: 'geyser', tooth: 'stones', hoodoo: 'stones', spine: 'stones', fang: 'chain', soul: 'chain', tumble: 'slide', wyrm: 'slide', prism: 'cannon', devil: 'steam',
    pend: 'chain', hglass: 'geyser', cog: 'stones', dial: 'surf', penrose: 'slide', door: 'cannon', fold: 'steam', shard: 'stones', parade: 'surf', crescent: 'surf', pillow: 'stones', orrarm: 'chain', comet: 'cannon', ichute: 'slide', sled: 'surf', icrys: 'stones', drib: 'chain', scope: 'cannon', ribbon: 'surf', icile: 'chain', fvent: 'geyser', dskull: 'steam', mrail: 'slide', hboard: 'surf', hpad: 'stones', grap: 'chain', rgun: 'cannon', lcyc: 'surf', claw: 'chain', svent: 'geyser', msuit: 'steam', ladder: 'slide', pgboat: 'surf', tome: 'stones', chand: 'chain', quill: 'cannon', ribpg: 'surf', censer: 'chain', wing: 'surf', fount: 'geyser', bell: 'steam', cpuff: 'stones' , crbnc: 'bounce', obzip: 'chain', ashsled: 'surf', geocan: 'cannon', gbub: 'flap', gring: 'djump', cstep: 'stones', mlift: 'geyser', mspring: 'bjump', lantfly: 'flap', dome: 'bounce', fjet: 'djump', minsw: 'chain', brope: 'chain', stairs: 'stones', banfly: 'flap', plift: 'djump', bjet: 'geyser', shbnc: 'bounce', veil: 'flap', arcr: 'slide', horn: 'cannon', beam: 'surf', cens: 'chain', lid: 'bounce', gaze: 'djump', gbuoy: 'bounce', gull: 'flap', tide: 'surf', anchor: 'chain', prsmc: 'cannon', refr: 'slide', coral: 'stones', lens: 'djump', whale: 'surf', hjelly: 'flap', fall: 'geyser', lure: 'chain', drop: 'bounce' };   /* v619 PL: Rift 8's and Rift 9's bouncers, fliers and double jumps play the three new plays (BOUNCE, FLAP, JUMP) */   /* v536 IC: Rift 5's nine: the ice chute (a chute: BOOST is a dash), the avalanche sled (a raft on a river of tumbling snow: HOP the boulders), crystal hops (stones), the dragon-rib swing (a chain), the frost telescope (a cannon), the aurora ribbon (a raft on light), the icicle chandelier (a swing), the frost geyser (an eruption) and the dragon skull (a valve: its frozen breath throws the pet) */   /* v525 OR: the Drowsing Orrery's four: the crescent moon boat (a raft on a ribbon of starlight), dream pillows (hops), the orrery arm (a swing) and the shooting star (a cannon) */   /* v521 SP: Rift 4's nine: the Clockless Hall's clock pendulum (a swing), hourglass (an eruption: flip it as the sand runs out), floating cogs (hops) and drifting clock face (a raft); the Corner Kennels' endless stair (a chute), door between angles (a cannon), folding street (a valve), mirror shards (hops) and dream parade (a raft) */
  const SWG = g => g === 'vine' || g === 'rope' || g === 'chain' || PM[g] === 'chain';   /* v508 RZ: and the fire chain */
  const BCOL = { whirl: '#7FE0E8', piston: '#FFB066', hook: '#E0A050', cart: '#FFC27A', bolt: '#CFE0FF', spout: '#9FD8FF', rope: '#E8C88A', glide: '#E4ECFF', geyser: '#FF8A3C', surf: '#FFB347', chain: '#FF6A2A', stones: '#FFA060', steam: '#BFE8FF', slide: '#9FE0FF', cannon: '#FF5A6A', worm: '#E8B060', rib: '#F2E2C0', tooth: '#FFE6B0', fang: '#62BFC9', tumble: '#D9A060', prism: '#FF5FC4', devil: '#FFB08A', hoodoo: '#FF8A5A', wyrm: '#7CFF6A', hand: '#B8FF9A', coffin: '#9FE8C0', soul: '#6AFFC8', spine: '#E0F0D0', pend: '#E8CF8E', hglass: '#FFE6A8', cog: '#D8B870', dial: '#F2E2B0', penrose: '#C9B0FF', door: '#FF9FD8', fold: '#9FD0FF', shard: '#E4EAFF', parade: '#FFB0E0', crescent: '#BFF4F2', pillow: '#F2A7C6', orrarm: '#DDEBF5', comet: '#9FE3E0', ichute: '#9FE0FF', sled: '#E8F4FF', icrys: '#BFF0FF', drib: '#D8F0FF', scope: '#B8F5DA', ribbon: '#78D7B2', icile: '#CFE8F4', fvent: '#AEE6FF', dskull: '#9CD8FF', mrail: '#5FF2FF', hboard: '#FF4FD8', hpad: '#7CFF6A', grap: '#FFB43C', rgun: '#FF3B5C', lcyc: '#3BE8FF', claw: '#FFC94A', svent: '#9CFF5A', msuit: '#FF6A3C', ladder: '#E8C878', pgboat: '#FFE9A8', tome: '#D9A6FF', chand: '#FFD27A', quill: '#EEF2FF', ribpg: '#C8D4FF', censer: '#DCE3F0', wing: '#FFD6EC', fount: '#BFF4FF', bell: '#FFE9A8', cpuff: '#FFB8DC', crbnc: '#E2EEFF', obzip: '#A9C8F0', ashsled: '#CFE0FF', geocan: '#B9A6FF', gbub: '#9FD0FF', gring: '#E4ECFF', cstep: '#B9A6FF', mlift: '#7FD8E0', mspring: '#FFE08A', lantfly: '#FFC27A', dome: '#F4EEF6', fjet: '#7FD8E0', minsw: '#E8C46A', brope: '#D8D1BB', stairs: '#EDE3C8', banfly: '#C9B98E', plift: '#E8A090', bjet: '#9FD8FF', shbnc: '#D8D1BB', veil: '#C9C5EC', arcr: '#A18E65', horn: '#E8C88A', beam: '#FF8A7A', cens: '#E8B060', lid: '#D8D1BB', gaze: '#FFB0A0', gbuoy: '#E8E8EE', gull: '#F4F4F8', tide: '#BFD0D8', anchor: '#A8B0BC', prsmc: '#FF5FC4', refr: '#7FE0E8', coral: '#FFB36A', lens: '#BFF0FF', whale: '#9FB0FF', hjelly: '#C9A6FF', fall: '#FFD447', lure: '#7FFFD4', drop: '#FF8AA8' };   /* v619 MB */   // v505 BF: (the minimap's colours)
  /* v502 EO: the Thorn Walks' four devices: the wind pocket and the vine, the dandelion drift (a slow glide under a seed puff, a zoom
     underneath) and the spore hops (bouncing over floating mushroom caps, a launcher underneath) */
  const GKIND = { wind: 'launch', vine: 'zip', seed: 'zoom', spore: 'launch', puffb: 'launch', jelly: 'zoom',
    whirl: 'zoom', piston: 'launch', hook: 'zip', cart: 'zoom', bolt: 'zip', spout: 'launch', rope: 'zip', glide: 'zoom', geyser: 'launch', surf: 'zoom', chain: 'zip', stones: 'launch', steam: 'launch', slide: 'zoom', cannon: 'launch',
    worm: 'zoom', rib: 'launch', tooth: 'launch', fang: 'zip', tumble: 'zoom', prism: 'launch', devil: 'launch', hoodoo: 'launch', wyrm: 'zoom', hand: 'launch', coffin: 'zoom', soul: 'zip', spine: 'launch', pend: 'zip', hglass: 'launch', cog: 'launch', dial: 'zoom', penrose: 'zoom', door: 'launch', fold: 'launch', shard: 'launch', parade: 'zoom', crescent: 'zoom', pillow: 'launch', orrarm: 'zip', comet: 'launch', ichute: 'zoom', sled: 'zoom', icrys: 'launch', drib: 'zip', scope: 'launch', ribbon: 'zoom', icile: 'zip', fvent: 'launch', dskull: 'launch', mrail: 'zoom', hboard: 'zoom', hpad: 'launch', grap: 'zip', rgun: 'launch', lcyc: 'zoom', claw: 'zip', svent: 'launch', msuit: 'launch', ladder: 'zoom', pgboat: 'zoom', tome: 'launch', chand: 'zip', quill: 'launch', ribpg: 'zoom', censer: 'zip', wing: 'zoom', fount: 'launch', bell: 'launch', cpuff: 'launch', crbnc: 'launch', obzip: 'zip', ashsled: 'zoom', geocan: 'launch', gbub: 'zoom', gring: 'launch', cstep: 'launch', mlift: 'launch', mspring: 'launch', lantfly: 'zoom', dome: 'launch', fjet: 'launch', minsw: 'zip', brope: 'zip', stairs: 'launch', banfly: 'zoom', plift: 'launch', bjet: 'launch', shbnc: 'launch', veil: 'zoom', arcr: 'zoom', horn: 'launch', beam: 'zoom', cens: 'zip', lid: 'launch', gaze: 'launch', gbuoy: 'launch', gull: 'zoom', tide: 'zoom', anchor: 'zip', prsmc: 'launch', refr: 'zoom', coral: 'launch', lens: 'launch', whale: 'zoom', hjelly: 'zoom', fall: 'launch', lure: 'zip', drop: 'launch' };   /* v619 MB */
  /* v505 BF: the Undercroft's four: the whirlpool (the sea's current drags the pet round and across, a zoom underneath), the steam piston
     (a launcher that throws it up to a higher bunker), the crane hook (a trolley on an iron gantry, a zip) and the ore cart (a rattling
     cart on a trestle rail, a zoom). The Galleries' four: the lightning arc (a spark rides a bolt between two rods, a zip), the
     waterspout (a twisting column of sea throws it high, a launcher), the bell rope (a pendulum swing under a hanging bell, a zip) and
     the storm kite (a slow glide under a canvas kite, a zoom) */
  /* v503 EO: the Glassless Conservatory's own two: the puffball cannon (a giant puffball squeezes and blasts the pet high over the void in a
     cloud of spores, a launcher underneath) and the jelly-cap ferry (a glowing jellyfish mushroom the pet rides across, pulsing, a zoom underneath) */
  const GCY = { garden2: ['puffb', 'jelly', 'wind', 'vine'], garden3: ['seed', 'spore', 'wind', 'vine'], foundry: ['whirl', 'piston', 'hook', 'cart'], gale: ['bolt', 'spout', 'rope', 'glide'], ember: ['geyser', 'surf', 'chain', 'stones'], rime: ['steam', 'slide', 'chain', 'stones'], glass: ['cannon', 'surf', 'geyser', 'chain'], sand: ['worm', 'rib', 'fang', 'tooth'], rust: ['tumble', 'prism', 'devil', 'hoodoo'], bone: ['wyrm', 'hand', 'coffin', 'soul', 'spine'], hour: ['pend', 'hglass', 'cog', 'dial'], stair: ['penrose', 'door', 'fold', 'shard', 'parade'], lull: ['crescent', 'pillow', 'orrarm', 'comet'], floe: ['ichute', 'sled', 'icrys', 'drib'], obsv: ['scope', 'ribbon', 'icile', 'ichute'], drift: ['sled', 'fvent', 'dskull', 'icrys'], hulk: ['mrail', 'hboard', 'hpad', 'grap'], cool: ['rgun', 'lcyc', 'claw', 'mrail'], core: ['hboard', 'svent', 'msuit', 'hpad'], tomes: ['ladder', 'pgboat', 'tome', 'chand'], silv: ['quill', 'ribpg', 'censer', 'ladder'], candy: ['wing', 'fount', 'bell', 'cpuff'], ashm: ['crbnc', 'obzip', 'ashsled', 'geocan'], geod: ['gbub', 'gring', 'cstep', 'mlift'], marb: ['mspring', 'lantfly', 'dome', 'fjet', 'minsw'], clst: ['brope', 'stairs', 'banfly', 'plift'], calc: ['bjet', 'shbnc', 'veil', 'arcr'], sanc: ['horn', 'beam', 'cens', 'lid', 'gaze'], gshr: ['gbuoy', 'gull', 'tide', 'anchor'], prsm: ['prsmc', 'refr', 'coral', 'lens'], hued: ['whale', 'hjelly', 'fall', 'lure', 'drop'] };   /* v619 MB */   /* v525 OR */   /* v521 SP */   /* v509 DS: the Buried Road's four, the Rust Flats' four, the Barrows' five (death and the undead) */
  /* v508 RZ: the caldera's seven, each one played, not only ridden (the user: "Transitional devices Must be fun and interactive to the player"):
     the eruption vent (geyser: a launcher; the pressure swells and falls: ERUPT at its peak for a PERFECT eruption, higher, a ring of fire
     where it lands), the lava-crust raft (surf: a zoom across the lava; magma bubbles swell in its path: HOP over each), the fire chain (chain:
     a swing; PUMP at the bottom of the arc for a faster swing and a burst of flame where it lands), the basalt stepping stones (stones: hops
     from column to column rising out of the lava; HOP as each landing comes for a combo), the frost-steam valve (steam: a launcher; tap VENT
     fast to build the pressure), the coolant chute (slide: a zoom down a frozen pipe; BOOST through each frost ring) and the magma cannon
     (cannon: a launcher; a reticle sweeps over the far pad: FIRE on it for a BULLSEYE). Nothing in any of them can fail the crossing: a
     miss only means a plainer ride, and a pet left alone is carried over all the same */
  const want = F => !!(F && F.rift && (F.rift.id === 'threshold' || F.rift.id === 'garden' && isG(F.biome) || F.rift.id === 'belfry' && isB(F.biome) || F.rift.id === 'caldera' && isC(F.biome) || F.rift.id === 'dunes' && isS(F.biome) || F.rift.id === 'sepulchre' && isR(F.biome) || F.rift.id === 'aurora' && isA(F.biome) || F.rift.id === 'yuggoth' && isY(F.biome) || F.rift.id === 'library' && isL(F.biome) || F.rift.id === 'moon' && isM(F.biome) || F.rift.id === 'basilica' && isV(F.biome) || F.rift.id === 'colours' && isK(F.biome)) && !F.rift.gate && F.rift.kind === 'fight' && LAND[F.biome]) && !(HAS_W && window.__WC_ISLES === 0);

  /* ================= the map ================= */
  /* the growth's hook (20a: F.roomGap(rooms, from, R) -> the gap before the next room): each new room either joins its parent's
     island (a narrow gap, joined by land later) or starts an island of its own (a wide gap of abyss). D.dec[i] keeps room i's
     last decision (a placement that fails is tried again and decides again) */
  function gapHook(F, D) {
    const nWant = F.rooms;
    return (rooms, from, R) => {
      const i = rooms.length, fi = Math.max(0, rooms.indexOf(from)), isl = [0], cnt = [1]; let n = 1;
      for (let k = 1; k < i; k++) { const d = D.dec[k]; if (d && d.same) { isl[k] = isl[d.fi]; cnt[isl[k]]++; } else { isl[k] = n; cnt[n] = 1; n++; } }
      const isF = isl[fi] || 0, cap = isF === 0 ? 1 : 2,   /* (the start island: the first room alone, a calm place to set out from) */
        left = nWant - i, need = D.target - n;
      const same = cnt[isF] >= cap ? false : need >= left ? false : need <= 0 ? true : R() < 0.38;
      D.dec[i] = { same, fi };
      const gp = same ? GAP_IN : GAP_OUT; return gp[0] + Math.floor(R() * (gp[1] - gp[0] + 1));
    };
  }
  const cableZ = (d, u) => d.a.z + (d.b.z - d.a.z) * u - d.sag * 4 * u * (1 - u);
  const cablePt = (d, u) => ({ x: lerpN(d.a.tx, d.b.tx, u), y: lerpN(d.a.ty, d.b.ty, u), z: cableZ(d, u) });
  const zoomPt = (d, u) => ({ x: lerpN(d.a.x, d.b.x, u), y: lerpN(d.a.y, d.b.y, u), z: lerpN(d.a.z, d.b.z, u) + 0.4 * 4 * u * (1 - u) });   // v490 WC
  const arcPt = (d, u, from) => { const p = from === 'b' ? d.b : d.a, q = from === 'b' ? d.a : d.b; return { x: lerpN(p.x, q.x, u), y: lerpN(p.y, q.y, u), z: d.arcH * 4 * u * (1 - u) }; };

  /* the islands made out of the grown floor; null when this layout will not do (then another is grown) */
  function build(M, F, R, D) {
    const no = w => { (D.why = D.why || []).push(w); return null; };
    const { MW, MH, G, RM, props, rooms } = M, N = MW * MH, walk = k => T_WALK[G[k]] === 1, tx = k => k % MW, ty = k => (k / MW) | 0;
    /* v505 BF: the Undercroft: its rooms carved in solid rock become bunkers standing in the flooded deep (the user: "it cannot be a
       floating island, keep the rooms as is, however they're now like underground bunkers"): the rock round them is the dark sea */
    if (F.biome === 'belfoundry' || isC(F.biome) || isS(F.biome) || isR(F.biome) || isA(F.biome) || isY(F.biome) || isL(F.biome) || isM(F.biome) || isV(F.biome) || isK(F.biome)) for (let k = 0; k < N; k++) if (G[k] === T_SOLID && !props.has(k)) G[k] = T_GAP;
    const nR = rooms.length, risl = new Int16Array(nR).fill(-1); risl[0] = 0; let nI = 1;
    for (let i = 1; i < nR; i++) { const d = D.dec[i], fi = rooms.indexOf(rooms[i].from); if (!d || d.fi !== fi) return no(2); risl[i] = d.same ? risl[fi] : nI++; }
    if (nI < 4 || nI > (F.biome === 'garden3' ? 7 : 6)) return no(3);
    // the corridors (floor of no room) are cut: the abyss again
    for (let k = 0; k < N; k++) if (RM[k] < 0 && walk(k)) { G[k] = T_GAP; props.delete(k); }
    // the pieces left, each given to the island most of its room tiles belong to
    const label = () => { const comp = new Int16Array(N).fill(-1), cs = [];
      for (let k0 = 0; k0 < N; k0++) { if (!walk(k0) || comp[k0] >= 0) continue; const c = { tiles: [], votes: new Map() }, q = [k0]; comp[k0] = cs.length;
        for (let h = 0; h < q.length; h++) { const k = q[h]; c.tiles.push(k); if (RM[k] >= 0) { const is = risl[RM[k]]; c.votes.set(is, (c.votes.get(is) || 0) + 1); }
          for (const dk of [1, -1, MW, -MW]) { const kk = k + dk; if (kk >= 0 && kk < N && comp[kk] < 0 && walk(kk)) { comp[kk] = cs.length; q.push(kk); } } }
        let best = -1, bv = 0; c.votes.forEach((v, is) => { if (v > bv) { bv = v; best = is; } }); c.isle = best; cs.push(c); }
      return { comp, cs }; };
    let L = label();
    const kill = c => { for (const k of c.tiles) { G[k] = T_GAP; props.delete(k); } };
    // join the pieces of one island by land (three tiles wide); crumbs of fewer than four tiles fall away
    const carve = (x0, y0, x1, y1, rm) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3) + 1;
      for (let i = 0; i <= n; i++) { const px = lerpN(x0, x1, i / n), py = lerpN(y0, y1, i / n);
        for (let yy = Math.floor(py - 1.3); yy <= Math.floor(py + 1.3); yy++) for (let xx = Math.floor(px - 1.3); xx <= Math.floor(px + 1.3); xx++) {
          if (xx < 2 || yy < 2 || xx > MW - 3 || yy > MH - 3 || Math.hypot(xx + 0.5 - px, yy + 0.5 - py) > 1.25) continue; const k = yy * MW + xx;
          if (!walk(k)) { G[k] = T_FLOOR; props.delete(k); if (RM[k] < 0) RM[k] = rm; } } } };
    for (let is = 0; is < nI; is++) {
      const mine = L.cs.filter(c => c.isle === is).sort((a, b) => b.tiles.length - a.tiles.length);
      if (!mine.length) return no(4);
      const keep = mine[0].tiles.slice();
      for (const c of mine.slice(1)) { if (c.tiles.length < 4) { kill(c); continue; }
        let bd = 1e9, bp = null; for (const a of c.tiles) { const ax = tx(a), ay = ty(a); for (const b of keep) { const d = (tx(b) - ax) ** 2 + (ty(b) - ay) ** 2; if (d < bd) { bd = d; bp = [a, b]; } } }
        if (!bp || bd > 14 * 14) { kill(c); continue; }
        { const ax = tx(bp[0]) + 0.5, ay = ty(bp[0]) + 0.5, bx = tx(bp[1]) + 0.5, by = ty(bp[1]) + 0.5, rmj = RM[bp[1]] >= 0 ? RM[bp[1]] : RM[bp[0]]; if (isR(F.biome)) { carve(ax, ay, bx, ay, rmj); carve(bx, ay, bx, by, rmj); } else carve(ax, ay, bx, by, rmj); }   /* v524 BR: (Rift 4's brutalist islands: joined by straight, square walkways, never a diagonal) */ keep.push(...c.tiles); }
    }
    for (const c of L.cs) if (c.isle < 0) kill(c);
    L = label();
    if (L.cs.length !== nI || L.cs.some(c => c.isle < 0) || new Set(L.cs.map(c => c.isle)).size !== nI) return no(5);
    /* v520 RS: Rift 0's islands no longer stand on their rooms' rectangles (the user, after v519: yes to "reshape those island outlines";
       before it: "organic and wild, all shapes and size, mayhem"). In the caldera's three each island's own floor is eaten back from its
       edge (more at the corners, in wide bites) and grown out over the lava in lobes and capes of every size, from noise on the tiles;
       later tries of a layout are milder (so every map still finds room for its rides); two passes of smoothing take off single-tile crumbs and notches. Kept: the start (a prop on an eaten tile goes with it), the rooms' cores,
       and seven tiles of lava to any other island (so the rides still fit). An island that would come apart is put back as it was;
       the pots, traps, packs and the rest are moved or dropped later as before, and the strand check still has the last word */
    if (isC(F.biome) || isR(F.biome) || isA(F.biome) || isY(F.biome) || isL(F.biome) || isM(F.biome) || isV(F.biome) || isK(F.biome)) {   /* v536 IC: and Rift 5's ice shaped wild; v521 SP: Rift 4's broken tomb islands shaped wild too */
      const sd = 1 + Math.floor(R() * 9e5), SG = D.h < 6 ? 1 : D.h < 11 ? 0.65 : D.h < 16 ? 0.35 : 0, smt = u => u * u * (3 - 2 * u);
      const hn = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
      const vn = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), u = smt(x - xi), v = smt(y - yi), a = hn(xi, yi, s), b = hn(xi + 1, yi, s), c = hn(xi, yi + 1, s), d = hn(xi + 1, yi + 1, s); return lerpN(lerpN(a, b, u), lerpN(c, d, u), v); };
      const fbn = (x, y, s) => 0.6 * vn(x, y, s) + 0.3 * vn(x * 2.1 + 5.3, y * 2.1 + 1.7, s + 7) + 0.1 * vn(x * 4.3, y * 4.3, s + 13);
      const own = new Int16Array(N).fill(-1); for (const c of L.cs) for (const k of c.tiles) own[k] = c.isle;
      if (M.design) props.forEach((kd, k) => { for (const dk of [1, -1, MW, -MW]) if (own[k + dk] >= 0) { own[k] = own[k + dk]; break; } });   /* v619 BIG: a designed area's props are its land (no shore eaten round a prop in its middle) */
      const bnd = k => { const x = tx(k), y = ty(k); return x < 3 || y < 3 || x > MW - 4 || y > MH - 4; };
      const keep = new Uint8Array(N), oP = new Map();
      for (let k = 0; k < N; k++) if (Math.hypot(tx(k) + 0.5 - M.start.x, ty(k) + 0.5 - M.start.y) < 3.6) keep[k] = 1;
      // (depth into the floor from the lava, and out over it, with the nearest island)
      const din = new Int16Array(N).fill(99), dq = []; for (let k = 0; k < N; k++) if (own[k] < 0) { din[k] = 0; dq.push(k); }
      for (let h = 0; h < dq.length; h++) { const k = dq[h]; for (const dk of [1, -1, MW, -MW]) { const kk = k + dk; if (kk >= 0 && kk < N && din[kk] > din[k] + 1) { din[kk] = din[k] + 1; dq.push(kk); } } }
      const dou = new Int16Array(N).fill(99), wo = new Int16Array(N).fill(-1), nr = new Int32Array(N).fill(-1), oq = []; for (let k = 0; k < N; k++) if (own[k] >= 0) { dou[k] = 0; wo[k] = own[k]; nr[k] = k; oq.push(k); }
      for (let h = 0; h < oq.length; h++) { const k = oq[h]; if (dou[k] >= 6) continue; for (const dk of [1, -1, MW, -MW]) { const kk = k + dk; if (kk >= 0 && kk < N && dou[kk] > dou[k] + 1) { dou[kk] = dou[k] + 1; wo[kk] = wo[k]; nr[kk] = nr[k]; oq.push(kk); } } }
      const own2 = own.slice();
      const clear = (k, is) => { const x = tx(k), y = ty(k); for (let yy = y - 7; yy <= y + 7; yy++) for (let xx = x - 7; xx <= x + 7; xx++) { if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) continue; const q = yy * MW + xx, o = own2[q]; if (o >= 0 && o !== is && (xx - x) * (xx - x) + (yy - y) * (yy - y) < 50) return false; } return true; };
      const ws = list => { let w = 0; for (const c of L.cs) if (c.isle === list) w = c.tiles.length; return w; };
      const sz = new Float32Array(nI); for (let is = 0; is < nI; is++) sz[is] = Math.sqrt(ws(is));
      const ate = [], grew = [];
      const BRT = isR(F.biome);   /* v524 BR (the user: "the edges of these dungeons could be more uniform and structured so that it's different than the other
         rifts. Yes the edges can be straight. Take inspiration from brutalist building designs"): Rift 4's islands keep straight sides.
         No noise: square setbacks cut out of their outer corners (one or two tiles each way, stepped like a ziggurat), and square
         terraces cantilevered out over the void from their long straight sides; later tries of a layout do less */
      if (BRT) { if (SG > 0) {
        const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], ownAt = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? -1 : own[y * MW + x]), rnd = (a, b, c) => hn(a, b, sd + c);
        for (let k = 0; k < N; k++) { const is = own[k]; if (is < 0) continue; const x = tx(k), y = ty(k);
          for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (ownAt(x + dx, y) === is || ownAt(x, y + dy) === is) continue;   // (an outer corner of the island)
            if (rnd(x, y, 41 + dx * 3 + dy) > 0.62) continue; const sw = 1 + (rnd(x, y, 43) < 0.45 * SG ? 1 : 0), sh = 1 + (rnd(x, y, 47) < 0.45 * SG ? 1 : 0); let ok = true; const blk = [];
            for (let yy = 0; yy < sh && ok; yy++) for (let xx = 0; xx < sw; xx++) { const q = (y - dy * yy) * MW + (x - dx * xx); if (own[q] !== is || keep[q] || G[q] === T_BRIDGE || din[q] > 3 || [1, -1, MW, -MW, MW + 1, MW - 1, -MW + 1, -MW - 1].some(dk => G[q + dk] !== T_GAP && !walk(q + dk))) { ok = false; break; } blk.push(q); }
            if (ok) ate.push(...blk); } }
        // (terraces: a straight run of edge facing the void, part of it pushed out as a slab one to three tiles deep)
        const seen = new Set();
        for (let k = 0; k < N; k++) { const is = own[k]; if (is < 0) continue; const x0 = tx(k), y0 = ty(k);
          for (let d = 0; d < 4; d++) { const [nx, ny] = D4[d]; if (ownAt(x0 + nx, y0 + ny) !== -1 || seen.has(k * 4 + d)) continue; const ux = ny ? 1 : 0, uy = nx ? 1 : 0;
            if (ownAt(x0 - ux, y0 - uy) === is && ownAt(x0 - ux + nx, y0 - uy + ny) === -1) continue;   // (only from the start of a run)
            let L = 0; while (ownAt(x0 + ux * L, y0 + uy * L) === is && ownAt(x0 + ux * L + nx, y0 + uy * L + ny) === -1) { seen.add(((y0 + uy * L) * MW + x0 + ux * L) * 4 + d); L++; }
            if (L < 4 || rnd(x0, y0, 61 + d) > 0.55) continue; const ln = Math.min(L - 1, 3 + Math.floor(rnd(x0, y0, 63) * 4)), off = Math.floor(rnd(x0, y0, 67) * (L - ln)), dp = 1 + Math.floor(rnd(x0, y0, 71) * (1 + 2 * SG)), tl = [];
            let ok = true; for (let e = 1; e <= dp && ok; e++) for (let t = 0; t < ln; t++) { const xx = x0 + ux * (off + t) + nx * e, yy = y0 + uy * (off + t) + ny * e; if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) { ok = false; break; } const q = yy * MW + xx; if (G[q] !== T_GAP || bnd(q) || own2[q] >= 0 || wo[q] !== is || !clear(q, is)) { ok = false; break; } tl.push(q); }
            if (ok) for (const q of tl) { grew.push(q); own2[q] = is; } } } } }
      else {
      for (let k = 0; k < N; k++) { const is = own[k];
        if (is >= 0) { if (keep[k] || G[k] === T_BRIDGE || !walk(k) && !props.has(k) || M.design && props.has(k)) continue; const x = tx(k), y = ty(k), Em = Math.min(3.4, 0.8 + sz[is] * 0.2) * SG * (M.design ? M.design.wild[is] : 1);
          let gc = 0; for (let yy = y - 2; yy <= y + 2; yy++) for (let xx = x - 2; xx <= x + 2; xx++) if (own[yy * MW + xx] !== is) gc++;
          const bite = smt(clamp01((fbn(x / 6.5, y / 6.5, sd) - 0.42) / 0.3)), e = Em * (0.15 + 0.85 * bite) + SG * (M.design ? M.design.wild[is] * 0.5 : 1) * (0.9 * vn(x / 2.3, y / 2.3, sd + 3) + (gc >= 13 ? 1.2 * vn(x / 3, y / 3, sd + 5) + 0.4 : 0));
          if (din[k] <= Math.floor(e) && e >= 1) { let nd = 99; for (let yy = y - 13; yy <= y + 13; yy++) for (let xx = x - 13; xx <= x + 13; xx++) { if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) continue; const o = own[yy * MW + xx]; if (o >= 0 && o !== is) { const d = Math.hypot(xx - x, yy - y); if (d < nd) nd = d; } }
            if (din[k] <= Math.floor(e * smt(clamp01((nd - 9) / 5)))) ate.push(k); } }   // (a shore that faces another island across a short gap is eaten less: the ride between them must still reach)
        else if (G[k] === T_GAP && wo[k] >= 0 && dou[k] <= 5 && !bnd(k)) { const x = tx(k), y = ty(k), w2 = wo[k], Gm = Math.min(4.2, 1.2 + sz[w2] * 0.24) * SG * (M.design ? M.design.wild[w2] : 1);
          const lob = smt(clamp01((fbn(x / 5.5 + 31, y / 5.5 + 17, sd + 9) - 0.48) / 0.28)), g = Gm * lob + SG * (M.design ? M.design.wild[w2] * 0.5 : 1) * 1.1 * Math.pow(vn(x / 2.1 + 9, y / 2.1 + 4, sd + 11), 2) - 0.35;
          if (dou[k] <= Math.floor(g) && clear(k, w2)) { grew.push(k); own2[k] = w2; } } }
      }
      const oG = new Map(), oR = new Map(); const set = (k, g, rm) => { if (!oG.has(k)) { oG.set(k, G[k]); oR.set(k, RM[k]); if (props.has(k)) { oP.set(k, props.get(k)); props.delete(k); } } G[k] = g; RM[k] = rm; };
      // (a tile is eaten only while the floor round it stays in one piece, shallowest first, so no island comes apart)
      const R8 = [-MW - 1, -MW, -MW + 1, 1, MW + 1, MW, MW - 1, -1];
      const simple = k => { const f = R8.map(dk => walk(k + dk)); let n = 0, st = -1; for (let i = 0; i < 8; i++) if (f[i]) { n++; if (st < 0) st = i; } if (!n) return false;
        const sn = new Uint8Array(8), q = [st]; sn[st] = 1; let c = 1; for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of [(i + 1) & 7, (i + 7) & 7].concat(i & 1 ? [] : [])) if (f[j] && !sn[j] && (i & 1 || j & 1 || true)) { if (!(i & 1) && !(j & 1)) continue; sn[j] = 1; c++; q.push(j); } } return c === n; };
      ate.sort((a, b) => din[a] - din[b]); for (const k of ate) if (!walk(k) || simple(k)) set(k, T_GAP, RM[k]);
      for (const k of grew) set(k, T_FLOOR, RM[nr[k]]);
      // (one pass of smoothing: crumbs and notches of a tile)
      for (let it = 0; it < (BRT ? 0 : 2); it++) { const fix = [];
        oG.forEach((g0, k) => { let n = 0; for (const dk of [1, -1, MW, -MW, MW + 1, MW - 1, -MW + 1, -MW - 1]) if (walk(k + dk)) n++;
          if (walk(k) && n <= 2) fix.push([k, T_GAP]); else if (!walk(k) && n >= 6) fix.push([k, T_FLOOR]); });
        for (const [k, g] of fix) { if (g === T_GAP && (keep[k] || !simple(k))) continue; if (g === T_FLOOR && (bnd(k) || !(oG.get(k) === T_FLOOR || wo[k] >= 0 && clear(k, wo[k])))) continue; let rm = RM[k]; if (g === T_FLOOR && rm < 0) { for (const dk of [1, -1, MW, -MW]) if (walk(k + dk) && RM[k + dk] >= 0) { rm = RM[k + dk]; break; } } set(k, g, rm); } }
      /* v524 BR: the brutalist islands squared off: a one-tile slot or dent in a straight wall is filled (three passes), so the sides
         read as long, clean planes and broad steps, never a comb of single-tile teeth */
      if (BRT) for (let it = 0; it < 3; it++) { const fix = [];
        for (let k = MW; k < N - MW; k++) { if (walk(k) || G[k] !== T_GAP || bnd(k)) continue; const nb = [1, -1, MW, -MW].map(dk => walk(k + dk) || G[k + dk] !== T_GAP), n = nb[0] + nb[1] + nb[2] + nb[3];
          if (!(n >= 3 || nb[0] && nb[1] || nb[2] && nb[3])) continue; let is = -1, one = true; for (const dk of [1, -1, MW, -MW]) if (walk(k + dk)) { const o = own2[k + dk]; if (o < 0) continue; if (is < 0) is = o; else if (o !== is) one = false; }
          if (!one || is < 0) continue; let rm = -1; for (const dk of [1, -1, MW, -MW]) if (walk(k + dk) && RM[k + dk] >= 0) { rm = RM[k + dk]; break; } fix.push([k, is, rm]); }
        if (!fix.length) break; for (const [k, is, rm] of fix) { set(k, T_FLOOR, rm); own2[k] = is; } }
      const undo = ks => { for (const k of ks) { G[k] = oG.get(k); RM[k] = oR.get(k); if (oP.has(k)) props.set(k, oP.get(k)); } };
      L = label();
      for (let is = 0; is < nI; is++) { const pcs = L.cs.filter(c => c.isle === is).sort((a, b) => b.tiles.length - a.tiles.length); if (pcs.length < 2) continue;
        if (pcs[1].tiles.length < 8) { for (const c of pcs.slice(1)) kill(c); continue; }   // (a crumb cut off by the smoothing falls away)
        M.islesShapeUndo = (M.islesShapeUndo || 0) + 1; const ks = []; oG.forEach((g, k) => { if (own[k] === is || wo[k] === is) ks.push(k); }); undo(ks); }
      L = label(); for (const c of L.cs) if (c.isle < 0 || c.tiles.length < 4) kill(c); L = label();
      if (L.cs.length !== nI || L.cs.some(c => c.isle < 0) || new Set(L.cs.map(c => c.isle)).size !== nI) { undo(Array.from(oG.keys())); L = label(); }
      if (M.design) props.forEach((kd, k) => { if (![1, -1, MW, -MW].some(dk => walk(k + dk))) { G[k] = T_GAP; props.delete(k); } });   // (v619 BIG: a prop left standing alone over the void falls)
      M.islesShaped = { ate: ate.length, grew: grew.length };
    }
    if (L.cs.length !== nI || L.cs.some(c => c.isle < 0) || new Set(L.cs.map(c => c.isle)).size !== nI) return no(5);
    // the islands
    const of = new Int8Array(N).fill(-1), list = [];
    for (const c of L.cs) for (const k of c.tiles) of[k] = c.isle;
    for (let is = 0; is < nI; is++) { const c = L.cs.find(q => q.isle === is); let sx = 0, sy = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (const k of c.tiles) { const x = tx(k), y = ty(k); sx += x + 0.5; sy += y + 0.5; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      list.push({ id: is, level: 0, tiles: c.tiles, rooms: [], cx: sx / c.tiles.length, cy: sy / c.tiles.length, x0, y0, x1, y1, start: is === 0, exit: false }); }
    rooms.forEach((r, i) => list[risl[i]].rooms.push(i));
    // (a prop standing on an island's floor is land of that island too)
    props.forEach((kind, k) => { if (of[k] >= 0) return; for (const dk of [1, -1, MW, -MW]) { const kk = k + dk; if (kk >= 0 && kk < N && of[kk] >= 0) { of[k] = of[kk]; list[of[kk]].tiles.push(k); break; } } });
    // the tree of islands (each new island grew off one room of another) and the exit: the island of the room farthest from the start
    const par = new Int16Array(nI).fill(-1); for (let i = 1; i < nR; i++) if (!D.dec[i].same) par[risl[i]] = risl[D.dec[i].fi];
    let far = 0, fd = -1; rooms.forEach((r, i) => { const d = Math.hypot(r.x + r.w / 2 - M.start.x, r.y + r.h / 2 - M.start.y); if (d > fd) { fd = d; far = i; } }); if (M.design) far = M.design.exitRoom;   /* v619 BIG: a designed floor names its exit room */
    const exitI = risl[far]; if (exitI === 0) return no(6);
    const depth = new Int16Array(nI); for (let is = 1; is < nI; is++) { let d = 0, p = is; while (p > 0 && d < 9) { p = par[p]; d++; } depth[is] = d; }
    for (const isl of list) isl.level = isl.id === 0 ? 0 : isl.id === exitI ? 2 : isS(F.biome) ? (R() < 0.4 ? 0 : depth[isl.id] >= 2 ? (R() < 0.45 ? 1 : 2) : 1) : depth[isl.id] >= 2 ? (R() < 0.3 ? 1 : 2) : 1;   /* v509 DS: the desert: about four in ten low on the sand, the rest high */
    list[exitI].exit = true;
    // the rims: floor tiles beside the abyss
    const rim = list.map(isl => isl.tiles.filter(k => walk(k) && G[k] !== T_BRIDGE && [1, -1, MW, -MW].some(dk => G[k + dk] === T_GAP)));
    const open = (x, y) => { const X0 = Math.floor(x), Y0 = Math.floor(y); for (let yy = Y0 - 1; yy <= Y0 + 1; yy++) for (let xx = X0 - 1; xx <= X0 + 1; xx++) { const k = yy * MW + xx; if (!walk(k) && !props.has(k)) return false; } return true; };
    const isleAtXY = (x, y) => { const X0 = Math.floor(x), Y0 = Math.floor(y); return X0 < 0 || Y0 < 0 || X0 >= MW || Y0 >= MH ? -1 : of[Y0 * MW + X0]; };
    // the exit spot: in the farthest room, near its middle, on open floor
    const fr = rooms[far]; let exitAt = null; { let bd = 1e9; for (const k of list[exitI].tiles) { if (RM[k] !== far || !walk(k) || props.has(k) || G[k] === T_BRIDGE) continue; const x = tx(k) + 0.5, y = ty(k) + 0.5; if (!open(x, y)) continue; const d = M.design && M.design.exitXY ? Math.hypot(x - M.design.exitXY.x, y - M.design.exitXY.y) : Math.hypot(x - fr.x - fr.w / 2, y - fr.y - fr.h / 2); if (d < bd) { bd = d; exitAt = { x, y }; } } }
    if (!exitAt) return no(7);
    // the links: the tree's edges, and one more between two islands the tree does not join when a pair lies well
    const gapD = (a, b) => { let bd = 1e9; for (const p of rim[a]) { const px = tx(p), py = ty(p); for (const q of rim[b]) { const d = (tx(q) - px) ** 2 + (ty(q) - py) ** 2; if (d < bd) bd = d; } } return Math.sqrt(bd); };
    const E = []; for (let is = 1; is < nI; is++) E.push({ a: par[is], b: is, d: gapD(par[is], is), tree: true });
    { let best = null; for (let a = 0; a < nI; a++) for (let b = a + 1; b < nI; b++) { if (par[b] === a || par[a] === b) continue; const d = gapD(a, b); if (d >= 7 && d <= 17 && (!best || d < best.d)) best = { a, b, d, tree: false }; } if (best) E.push(best); }
    // kinds: one launcher (two with six links), the longest and steepest of the links; an ordinary bridge for one short tree link when
    // there are four or more; zip lines for the rest (at least two)
    const lv = i => list[i].level;
    E.forEach(e => { e.kind = 'zip'; });
    const lauScore = e => e.d + 2.5 * Math.abs(lv(e.a) - lv(e.b)), byLau = E.slice().sort((p, q) => lauScore(q) - lauScore(p));   // (the longest, steepest link: too far for a cable, a throw up high)
    const nLau = E.length >= 6 ? 2 : 1; byLau.slice(0, nLau).forEach(e => { e.kind = 'launch'; });
    if (E.length >= 4) { const br = E.filter(e => e.tree && e.kind === 'zip' && e.d <= 11 && e.a !== 0 && e.b !== 0 && e.a !== exitI && e.b !== exitI).sort((p, q) => p.d - q.d)[0]; if (br && !isS(F.biome) && !isR(F.biome) && R() < 0.55) br.kind = 'bridge'; }   /* v509 DS: (the desert: every crossing a ride) */   // (never the start's or the exit's: those are ridden)
    if (E.filter(e => e.kind === 'zip').length < 2) E.forEach(e => { if (e.kind === 'bridge') e.kind = 'zip'; });
    // v490 WC: the Crypt's zooming machine takes the longest link (two with five links or more); the launcher moves to the next
    const land = LAND[F.biome] || 'storm';
    if (land === 'dark') { const byLen = E.slice().sort((p, q) => q.d - p.d), nZ = E.length >= 5 ? 2 : 1; byLen.slice(0, nZ).forEach(e => { e.kind = 'zoom'; }); if (!E.some(e => e.kind === 'launch')) { const l = byLau.find(e => e.kind === 'zip'); if (l) l.kind = 'launch'; } }
    /* v500 EO: the Egg Orchard: exactly six devices, wind pockets (a launcher underneath) and flowering vines (a zip underneath), no extra
       links beyond the tree's, then optional ones (every other pair at 5-20 tiles, nearest first, and a second device on a tree link) placed
       only while there are fewer than six, each taking the kind there are fewer of */
    const G3 = land === 'garden3', CY = GCY[land], GT = !!CY, GMAX = G3 ? 10 : GT && CY.length > 4 ? 10 : GT ? 8 : 6;   // v503 EO: the Conservatory: eight, of four kinds   // v502 EO: the Thorn Walks: ten devices, of four kinds
    if (isD(land)) {
      for (let i = E.length - 1; i >= 0; i--) if (!E[i].tree) E.splice(i, 1);
      const tr = E.filter(e => e.kind !== 'bridge').sort((p, q) => q.d - p.d), nW = Math.min(3, Math.ceil(tr.length / 2));
      tr.forEach((e, i) => { e.kind = i < nW ? 'launch' : 'zip'; });
      if (GT) { tr.forEach((e, i) => { e.gt = CY[(i + D.h) % CY.length]; e.kind = GKIND[e.gt]; }); }   // (the longest links take the drifts and the hops first)
      const ex = []; for (let a = 0; a < nI; a++) for (let b = a + 1; b < nI; b++) { if (par[b] === a || par[a] === b) continue; const d = gapD(a, b); if (d >= 5 && d <= 20) ex.push({ a, b, d, tree: false, opt: true, kind: 'zip' }); }
      ex.sort((p, q) => p.d - q.d); for (let r = 0; r < (GT ? 2 : 1); r++) for (const e of tr) ex.push({ a: e.a, b: e.b, d: e.d, tree: false, opt: true, kind: 'zip' }); E.push(...ex);
    }
    // the ends: the closest pair of rim tiles that leaves room for a boarding spot / pad on open floor, well apart from every other end
    const ends = [], devs = [];
    const farFromEnds = (x, y, r) => ends.every(e => Math.hypot(e.x - x, e.y - y) >= r && Math.hypot(e.tx - x, e.ty - y) >= r - 0.8);
    const crosses = (ax, ay, bx, by, A, B) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 4); for (let i = 1; i < n; i++) { const o = isleAtXY(lerpN(ax, bx, i / n), lerpN(ay, by, i / n)); if (o >= 0 && o !== A && o !== B) return true; } return false; };
    function place(e) {
      const pairs = []; for (const p of rim[e.a]) for (const q of rim[e.b]) { const d = Math.hypot(tx(q) - tx(p), ty(q) - ty(p)); if (d < 26) pairs.push([d, p, q]); }
      pairs.sort((u, v) => u[0] - v[0]);
      for (let i = 0; i < pairs.length && i < 900; i++) {
        const [, p, q] = pairs[i], px = tx(p) + 0.5, py = ty(p) + 0.5, qx = tx(q) + 0.5, qy = ty(q) + 0.5, L0 = Math.hypot(qx - px, qy - py), ux = (qx - px) / L0, uy = (qy - py) / L0;
        if (e.kind === 'bridge') { if (L0 > 13 || crosses(px, py, qx, qy, e.a, e.b) || !farFromEnds(px, py, 3) || !farFromEnds(qx, qy, 3)) continue; return { a: { x: px, y: py, tx: px, ty: py }, b: { x: qx, y: qy, tx: qx, ty: qy }, len: L0 }; }
        const inset = e.kind === 'zip' ? 1.25 : e.kind === 'zoom' ? 1.6 : 1.7, ax = px - ux * inset, ay = py - uy * inset, bx = qx + ux * inset, by = qy + uy * inset;
        if (isleAtXY(ax, ay) !== e.a || isleAtXY(bx, by) !== e.b || !open(ax, ay) || !open(bx, by)) continue;
        if (Math.hypot(ax - M.start.x, ay - M.start.y) < 2.8 || Math.hypot(bx - M.start.x, by - M.start.y) < 2.8 || Math.hypot(ax - exitAt.x, ay - exitAt.y) < 4 || Math.hypot(bx - exitAt.x, by - exitAt.y) < 4) continue;
        if (!farFromEnds(ax, ay, 4.5) || !farFromEnds(bx, by, 4.5)) continue;
        if (M.design && M.design.lm && [[ax, ay], [bx, by], [px, py], [qx, qy]].some(([x, y]) => M.design.lm.some(l => Math.abs(l[0] - x) < 2.7 && Math.abs(l[1] - y) < 2.7))) continue;   // (v619 BIG: a device's end clears the props round it: never a designed area's landmark)
        if (e.kind === 'zip') { if (L0 < ZIP.minLen || L0 > (isD(land) ? 15 : ZIP.maxLen) || crosses(px, py, qx, qy, e.a, e.b)) continue; return { a: { x: ax, y: ay, tx: px, ty: py }, b: { x: bx, y: by, tx: qx, ty: qy }, len: L0 }; }
        const LL = Math.hypot(bx - ax, by - ay);
        if (e.kind === 'zoom') { if (LL < ZOOM.minLen || LL > ZOOM.maxLen || crosses(ax, ay, bx, by, e.a, e.b)) continue; return { a: { x: ax, y: ay, tx: ax, ty: ay }, b: { x: bx, y: by, tx: bx, ty: by }, len: LL }; }   // v490 WC
        if (LL < LAU.minLen || LL > LAU.maxLen) continue;
        return { a: { x: ax, y: ay, tx: ax, ty: ay }, b: { x: bx, y: by, tx: bx, ty: by }, len: LL };
      }
      return null;
    }
    // (launchers first: they need the most room; a link that finds no place tries the next kind)
    const rank = k => k === 'zoom' ? -1 : k === 'launch' ? 0 : k === 'zip' ? 1 : 2, order = E.slice().sort((p, q) => (p.opt ? 9 : 0) - (q.opt ? 9 : 0) || rank(p.kind) - rank(q.kind));
    const gN = t => devs.filter(d => d.g === t).length;
    for (const e of order) {
      if (e.opt) { const D6 = devs.filter(d => d.kind !== 'bridge'), nL = D6.filter(d => d.kind === 'launch').length; if (D6.length >= GMAX) continue; e.kind = nL <= D6.length - nL ? 'launch' : 'zip'; }   // v500 EO
      if (GT) {   // v502 EO: the Thorn Walks: the kind there are fewest of first (a tree link its own first), the others after; a tree link a bridge at last
        const ts = CY.slice().sort((p, q) => gN(p) - gN(q) || (p === e.gt ? -1 : q === e.gt ? 1 : 0)); if (e.gt && !e.opt) { ts.splice(ts.indexOf(e.gt), 1); ts.unshift(e.gt); }
        let pl = null; for (const t of ts) { e.kind = GKIND[t]; e.gt = t; pl = place(e); if (pl) break; }
        if (!pl && e.tree) { e.kind = 'bridge'; e.gt = null; pl = place(e); }
        if (!pl) { if (e.tree) return no(9); continue; }
        e.pl = pl; }
      let pl = e.pl || (GT ? null : place(e)); e.pl = null; if (GT && !pl) continue; if (!pl && e.kind === 'zoom') { e.kind = 'launch'; pl = place(e); }   /* v490 WC */ if (!pl && e.kind === 'launch') { e.kind = 'zip'; pl = place(e); } if (!pl && e.kind === 'zip') { e.kind = 'launch'; pl = place(e); } if (!pl && e.tree) { e.kind = 'bridge'; pl = place(e); }
      if (!pl) { if (e.tree) return no(9); continue; }
      const d = { id: devs.length, kind: e.kind, a: Object.assign(pl.a, { isle: e.a, level: lv(e.a) }), b: Object.assign(pl.b, { isle: e.b, level: lv(e.b) }), len: pl.len, tree: e.tree };
      d.a.face = Math.atan2(d.b.ty - d.a.ty, d.b.tx - d.a.tx); d.b.face = d.a.face + Math.PI;
      if (d.kind === 'zip') { const lo = Math.min(d.a.level, d.b.level); d.a.z = ZIP.base + ZIP.step * (d.a.level - lo); d.b.z = ZIP.base + ZIP.step * (d.b.level - lo); d.sag = Math.max(0.25, Math.min(0.8, 0.045 * d.len)); }
      if (d.kind === 'zoom') { const lo = Math.min(d.a.level, d.b.level); d.a.z = 0.9 + 0.6 * (d.a.level - lo); d.b.z = 0.9 + 0.6 * (d.b.level - lo); }   // v490 WC
      if (d.kind === 'launch') d.arcH = Math.max(5, Math.min(8, 3.6 + d.len * 0.26));
      if (isD(land) && d.kind !== 'bridge') { d.g = GT ? e.gt : d.kind === 'launch' ? 'wind' : 'vine'; d.pg = PM[d.g] || d.g;   /* v509 DS */
        if (d.g === 'seed') { const lo = Math.min(d.a.level, d.b.level); d.a.z = 1.5 + 0.5 * (d.a.level - lo); d.b.z = 1.5 + 0.5 * (d.b.level - lo); }   /* v502 EO: the dandelion drift: high over the void */
        if (d.g === 'spore' || d.pg === 'stones') { d.hops = Math.max(2, Math.min(4, Math.round(d.len / 4.5))); d.caps = []; for (let j = 1; j < d.hops; j++) { const u = j / d.hops; d.caps.push({ x: lerpN(d.a.x, d.b.x, u), y: lerpN(d.a.y, d.b.y, u), z: 0.9 + 0.5 * R(), ph: R() * TAU, r: 0.55 + 0.15 * R(), hit: -9 }); } }   /* v502 EO: the spore hops: the floating caps between its pads */ if (d.kind === 'zip') d.sag = Math.max(0.6, Math.min(1.5, 0.1 * d.len)); if (d.kind === 'launch') d.arcH = Math.max(5.5, Math.min(8.5, 4.2 + d.len * 0.26));
        if (d.g === 'puffb') d.arcH = Math.max(7, Math.min(10, 5.4 + d.len * 0.3));   /* v503 EO: the puffball cannon throws higher */
        if (d.g === 'whirl') { d.a.z = d.b.z = 0.15; }   /* v505 BF: the whirlpool's current runs low, through the sea's skin */
        if (d.g === 'cart') { const lo = Math.min(d.a.level, d.b.level); d.a.z = 0.7 + 0.55 * (d.a.level - lo); d.b.z = 0.7 + 0.55 * (d.b.level - lo); }   /* v505 BF: the cart's rail on its trestle */
        if (d.g === 'glide') { const lo = Math.min(d.a.level, d.b.level); d.a.z = 1.7 + 0.5 * (d.a.level - lo); d.b.z = 1.7 + 0.5 * (d.b.level - lo); }   /* v505 BF: the kite flies high */
        if (d.g === 'piston') d.arcH = Math.max(6.5, Math.min(9, 5 + d.len * 0.28));   /* v505 BF: the piston throws hard and high */
        if (d.g === 'spout') d.arcH = Math.max(7, Math.min(10, 5.4 + d.len * 0.3));
        if (d.g === 'bolt') d.sag = Math.max(0.3, Math.min(0.7, 0.04 * d.len));   /* (the arc barely sags) */
        if (d.g === 'hook') d.sag = Math.max(0.15, Math.min(0.35, 0.025 * d.len));   /* (an iron gantry: nearly straight) */
        if (d.pg === 'stones') { for (const q of d.caps) { q.z = 0.3 + 0.35 * R(); q.r = 0.5 + 0.12 * R(); q.col = 1; } }   /* v508 RZ: the basalt columns stand low, just out of the lava */
        if (d.pg === 'geyser') d.arcH = Math.max(7, Math.min(9.5, 5.4 + d.len * 0.28));   /* v508 RZ: the eruption throws high */
        if (d.pg === 'steam') d.arcH = Math.max(6.5, Math.min(9.5, 5.2 + d.len * 0.28));
        if (d.pg === 'cannon') d.arcH = Math.max(6, Math.min(9, 4.6 + d.len * 0.26));
        if (d.pg === 'surf') { d.a.z = d.b.z = d.g === 'worm' ? 0.42 : d.g === 'coffin' ? 0.2 : 0.12; }   /* v509 DS: the worm's back rides higher */   /* v508 RZ: the raft rides the lava's crust */
        if (d.pg === 'slide') { const lo = Math.min(d.a.level, d.b.level); d.a.z = 0.95 + 0.55 * (d.a.level - lo); d.b.z = 0.95 + 0.55 * (d.b.level - lo); }   /* v508 RZ: the chute on its frozen struts */
        if (d.g === 'jelly') { const lo = Math.min(d.a.level, d.b.level); d.a.z = 0.55 + 0.45 * (d.a.level - lo); d.b.z = 0.55 + 0.45 * (d.b.level - lo); } }   /* v503 EO: the jelly-cap hovers low, to hop onto */   // v500 EO: d.g, the garden's look and feel
      if (d.kind === 'bridge') { d.tiles = []; const n = Math.ceil(d.len * 4); for (let i = 0; i <= n; i++) { const px = lerpN(d.a.x, d.b.x, i / n), py = lerpN(d.a.y, d.b.y, i / n); for (const [ox, oy] of [[0, 0], [0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) { const k = Math.floor(py + oy * 0.9) * MW + Math.floor(px + ox * 0.9); if (G[k] === T_GAP) { G[k] = T_BRIDGE; d.tiles.push(k); } } } }
      if (d.kind !== 'bridge') ends.push(d.a, d.b);
      devs.push(d);
    }
    { const n = k => devs.filter(d => d.kind === k).length; if (GT ? (devs.filter(d => d.g).length < (G3 ? (D.h < 12 ? 9 : D.h < 20 ? 8 : 7) : (D.h < 12 ? 7 : D.h < 20 ? 6 : 5)) || CY.some(t => gN(t) < (G3 ? (D.h < 20 ? 2 : 1) : CY.length > 4 ? 1 : (D.h < 8 ? 2 : 1)))) : isG(land) ? (n('zip') + n('launch') !== 6 || (D.h < 10 ? n('zip') !== 3 : (n('zip') < 2 || n('launch') < 2))) : land === 'dark' ? (!n('zoom') || !n('launch') || !n('zip')) : (n('zip') < 2 || !n('launch'))) return no(10); }   // v500 EO: the Orchard: six devices exactly (three of each on the first ten tries, two of each at least after)   // v490 WC: Dark: a zoom, a launcher and a zip at least
    // everything near an end cleared: the props on its floor, pots, traps, hazards, shrines, stones; packs moved away
    const nearEnd = (x, y, r) => ends.some(e => Math.hypot(e.x - x, e.y - y) < r || Math.hypot(e.tx - x, e.ty - y) < r);
    for (const e of ends) for (const [cx, cy] of [[e.x, e.y], [e.tx, e.ty]]) for (let yy = Math.floor(cy - 2); yy <= Math.floor(cy + 2); yy++) for (let xx = Math.floor(cx - 2); xx <= Math.floor(cx + 2); xx++) { const k = yy * MW + xx; if ((Math.hypot(xx + 0.5 - cx, yy + 0.5 - cy) < 1.75 || Math.abs(xx - Math.floor(cx)) <= 1 && Math.abs(yy - Math.floor(cy)) <= 1) && props.has(k) && of[k] >= 0) { props.delete(k); G[k] = T_FLOOR; } }
    for (const d of devs) if (d.pg === 'bjump') for (const e of [d.a, d.b]) for (let yy = Math.floor(e.y); yy <= Math.floor(e.y + 2.6); yy++) for (let xx = Math.floor(e.x - 1.6); xx <= Math.floor(e.x + 1.6); xx++) { const k = yy * MW + xx; if (props.has(k) && of[k] >= 0) { props.delete(k); G[k] = T_FLOOR; } }   /* v621 FR: (the spring machine stands on a plinth reaching a tile in front of its end and its columns a tile either side: nothing tall in front of it) */
    /* v623 FD: the far door's way kept clear (as the Caldera's QA v386 does round its exit): no prop on a tile behind the door's arch,
       where its top would stick out of the door or be cut by it, or in the two rows in front of it (a little wider: a tree's crown), hiding its doorway */
    for (let yy = Math.floor(exitAt.y - 2.6); yy <= Math.floor(exitAt.y + 2.8); yy++) for (let xx = Math.floor(exitAt.x - 2.3); xx <= Math.floor(exitAt.x + 2.3); xx++) { const k = yy * MW + xx; if (xx < 0 || yy < 0 || xx >= MW || yy >= MH || !props.has(k) || !(of[k] >= 0)) continue; const dx = xx + 0.5 - exitAt.x, dy = yy + 0.5 - exitAt.y; if (dy > -2.6 && dy < 2.8 && Math.abs(dx) < (dy > 0.4 ? 2.3 : 1.8)) { props.delete(k); G[k] = T_FLOOR; } }
    const onLand = (x, y) => { const k = Math.floor(y) * MW + Math.floor(x); return walk(k) && of[k] >= 0; };
    const segD = (px, py, ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy || 1, u = clamp01(((px - ax) * vx + (py - ay) * vy) / l2); return Math.hypot(px - ax - vx * u, py - ay - vy * u); };
    M.pots = M.pots.filter(p => onLand(p.x, p.y) && !nearEnd(p.x, p.y, 1.7));
    const offDoor = t => Math.hypot(t.x - exitAt.x, t.y - exitAt.y) > 2.6 && !(t.x1 != null && segD(exitAt.x, exitAt.y, t.x0 != null ? t.x0 : t.x, t.x0 != null ? t.y0 : t.y, t.x1, t.y1) < 1.6) && !(t.dx != null && t.len != null && segD(exitAt.x, exitAt.y, t.x, t.y, t.x + t.dx * t.len, t.y + t.dy * t.len) < 1.6);   // v623 FD: no trap (nor its rail, line or jet) at the far door: a fence's post stood in its doorway, drawn over its arch
    M.traps = M.traps.filter(t => onLand(t.x, t.y) && offDoor(t) && !nearEnd(t.x, t.y, 3.2) && !ends.some(e => (t.x0 != null && segD(e.x, e.y, t.x0, t.y0, t.x1, t.y1) < 2.6) || (t.x1 != null && segD(e.x, e.y, t.x, t.y, t.x1, t.y1) < 2.6)));
    /* v488 WC: a trap's rail or line held to its own island: a saw's track and a fence clipped to the part on the trap's island
       (dropped when under 2 tiles are left), an arrow / flame jet's reach cut where its island's floor ends (dropped under 2) */
    const isleOk = (x, y, is) => { const k = Math.floor(y) * MW + Math.floor(x); return walk(k) && of[k] === is; };
    const reachOn = (x, y, ux, uy, max, is) => { let d = 0; while (d + 0.25 <= max && isleOk(x + ux * (d + 0.25), y + uy * (d + 0.25), is)) d += 0.25; return d; };
    const trapN = { kept: 0, clipped: 0, dropped: 0 };
    M.traps = M.traps.filter(t => { const is = of[Math.floor(t.y) * MW + Math.floor(t.x)]; if (is < 0 || !isleOk(t.x, t.y, is)) { trapN.dropped++; return false; }
      if (t.x0 != null && t.x1 != null) { const L = Math.hypot(t.x1 - t.x0, t.y1 - t.y0) || 1, ux = (t.x1 - t.x0) / L, uy = (t.y1 - t.y0) / L, a = Math.hypot(t.x - t.x0, t.y - t.y0), b = Math.hypot(t.x1 - t.x, t.y1 - t.y), a2 = reachOn(t.x, t.y, -ux, -uy, a, is), b2 = reachOn(t.x, t.y, ux, uy, b, is);
        if (a2 + b2 < 2) { trapN.dropped++; return false; } if (a2 < a - 1e-6 || b2 < b - 1e-6) { t.x0 = t.x - ux * a2; t.y0 = t.y - uy * a2; t.x1 = t.x + ux * b2; t.y1 = t.y + uy * b2; trapN.clipped++; } else trapN.kept++; return true; }
      if (t.x1 != null) { const L = Math.hypot(t.x1 - t.x, t.y1 - t.y) || 1, ux = (t.x1 - t.x) / L, uy = (t.y1 - t.y) / L, b2 = reachOn(t.x, t.y, ux, uy, L, is);
        if (b2 < 2) { trapN.dropped++; return false; } if (b2 < L - 1e-6) { t.x1 = t.x + ux * b2; t.y1 = t.y + uy * b2; trapN.clipped++; } else trapN.kept++; return true; }
      if (t.dx != null && t.len != null) { const b2 = reachOn(t.x, t.y, t.dx, t.dy, t.len, is); if (b2 < 2) { trapN.dropped++; return false; } if (b2 < t.len - 1e-6) { t.len = b2; trapN.clipped++; } else trapN.kept++; return true; }
      trapN.kept++; return true; });
    M.islesTraps = trapN;
    // (the rooms' sweeping laser, 20b: its half-length held to the island under its middle, the same both ways)
    M.clipLen = (x, y, a, L) => { if (M.isleRide) return 0; const is = of[Math.floor(y) * MW + Math.floor(x)]; if (is == null || is < 0 || !isleOk(x, y, is)) return 0; const ux = Math.cos(a), uy = Math.sin(a); const SP = isM(land) || isV(land) || isK(land) ? 0.04 : 0.1,   /* v620 SC: and Rift 10's big areas */ st = (x0, y0, sx, sy) => { let d = 0; while (d + SP <= L && isleOk(x0 + sx * (d + SP), y0 + sy * (d + SP), is)) d += SP; return d; };   /* (pol: Rift 8 and 9: finer steps, so a slanting sweep never clips a corner of the void) */ return Math.max(0, Math.min(st(x, y, ux, uy), st(x, y, -ux, -uy)) - 0.15); };
    M.hazards = M.hazards.filter(h => h.area || (onLand(h.x, h.y) && !nearEnd(h.x, h.y, 2.6)));
    /* v492 WC: the Eclipsed Crypt gets about twice the traps (the user, 2026-12-11: "More traps in this dungeon"): as many again as the
       engine laid, at least two more, of every kind (saws on a track, laser fences, mines, and on an island's rim arrow and flame
       throwers aimed in over its floor, which the engine lays only against walls, so never on these open islands), each wholly on one
       island's floor (never the start island, a bridge, a device's end or the far door), apart from one another; and the room laser in
       every room, a second in a big one */
    if (land === 'dark') {
      const near = (x, y, L, r) => L.some(q => Math.hypot(q.x - x, q.y - y) < r);
      const openOn = (x, y, is) => { const X0 = Math.floor(x), Y0 = Math.floor(y); for (let yy = Y0 - 1; yy <= Y0 + 1; yy++) for (let xx = X0 - 1; xx <= X0 + 1; xx++) if (!isleOk(xx + 0.5, yy + 0.5, is) || G[yy * MW + xx] === T_BRIDGE || props.has(yy * MW + xx)) return false; return true; };
      const okAt = (x, y, is) => is > 0 && openOn(x, y, is) && !nearEnd(x, y, 3.4) && Math.hypot(x - exitAt.x, y - exitAt.y) > 2.8 && Math.hypot(x - M.start.x, y - M.start.y) > 5 && !near(x, y, M.traps, 2.6) && !near(x, y, M.shrines, 2) && !near(x, y, M.stones, 2) && !near(x, y, M.packs, 1.6);
      const combat = []; rooms.forEach((rm, i) => { if (i > 0 && risl[i] > 0) combat.push(i); });
      const want = M.traps.length + Math.max(2, M.traps.length), KINDS = ['saw', 'saw', 'saw', 'mine', 'mine', 'fence', 'fence', 'flame', 'flame', 'arrow'];
      const tileIn = i => { const rm = rooms[i]; for (let j = 0; j < 40; j++) { const x = rm.x + 1 + Math.floor(R() * Math.max(1, rm.w - 2)) + 0.5, y = rm.y + 1 + Math.floor(R() * Math.max(1, rm.h - 2)) + 0.5, k = Math.floor(y) * MW + Math.floor(x); if (RM[k] === i) return { x, y, is: of[k] }; } return null; };
      let added = 0;
      for (let tries = 0; M.traps.length < want && tries < 400 && combat.length; tries++) {
        const i = combat[Math.floor(R() * combat.length)], kind = KINDS[Math.floor(R() * KINDS.length)], p0 = tileIn(i); if (!p0 || !okAt(p0.x, p0.y, p0.is)) continue;
        const { x, y, is } = p0, ph = R() * 3;
        if (kind === 'saw' || kind === 'fence') { const hz = R() < 0.5, dx = hz ? 1 : 0, dy = hz ? 0 : 1, a = Math.min(3, reachOn(x, y, -dx, -dy, 3, is)), b = Math.min(kind === 'fence' ? 5 : 3, reachOn(x, y, dx, dy, kind === 'fence' ? 5 : 3, is));
          if (kind === 'saw') { if (a + b < 3) continue; M.traps.push({ kind, x, y, x0: x - dx * Math.floor(a), y0: y - dy * Math.floor(a), x1: x + dx * Math.floor(b), y1: y + dy * Math.floor(b), room: i, ph, spd: 2.2 + R() * 1.2, cathX: 1 }); }
          else { if (b < 3) continue; const L = Math.floor(b); M.traps.push({ kind, x, y, x1: x + dx * L, y1: y + dy * L, room: i, ph, cathX: 1 }); } }
        else if (kind === 'mine') M.traps.push({ kind, x, y, room: i, ph, cathX: 1 });
        else { // (a thrower: on the nearest rim tile of this island, aimed in, away from the abyss behind it)
          let best = null, bd = 6; for (const k of rim[is]) { const rx = tx(k) + 0.5, ry = ty(k) + 0.5, d = Math.hypot(rx - x, ry - y); if (d < bd && RM[k] === i) { bd = d; best = k; } } if (best == null) continue;
          const rx = tx(best) + 0.5, ry = ty(best) + 0.5; let gx = 0, gy = 0; for (const [ddx, ddy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (G[best + ddy * MW + ddx] === T_GAP) { gx += ddx; gy += ddy; } if (!gx && !gy) continue; if (gx && gy) gy = 0;
          const dx = -Math.sign(gx), dy = -Math.sign(gy), len = reachOn(rx, ry, dx, dy, kind === 'flame' ? 3.5 : 7, is);
          if (len < 3 || nearEnd(rx, ry, 3.4) || near(rx, ry, M.traps, 2.6) || Math.hypot(rx - exitAt.x, ry - exitAt.y) < 2.8 || props.has(best)) continue;
          M.traps.push({ kind, x: rx, y: ry, dx, dy, len: Math.max(2, len - 0.1), room: i, ph, cathX: 1 }); }
        added++; }
      trapN.added = added;
      // (the room laser: one in every room, two in a big one)
      const hzK = BIOMES[F.biome] && BIOMES[F.biome].hazard || 'laser';
      for (const i of combat) { const have = M.hazards.filter(h => h.area && h.room === i).length, n = (rooms[i].tiles || 0) >= 110 ? 2 : 1; for (let j = have; j < n; j++) M.hazards.push({ kind: hzK, fam: 'area', room: i, area: true, ph: 1 + R() * 2, cathX: 1 }); }
    }
    M.shrines = M.shrines.filter(s => onLand(s.x, s.y) && !nearEnd(s.x, s.y, 2.4));
    M.stones = M.stones.filter(s => onLand(s.x, s.y) && !nearEnd(s.x, s.y, 2.4));
    M.decals = M.decals.filter(d => onLand(d.x, d.y));
    if (M.gremlin && (!onLand(M.gremlin.x, M.gremlin.y) || nearEnd(M.gremlin.x, M.gremlin.y, 3))) M.gremlin = null;
    const PACK_R = 4.7;
    M.packs = M.packs.filter(p => { if (onLand(p.x, p.y) && !nearEnd(p.x, p.y, PACK_R)) return true;
      const rm = rooms[p.room]; if (!rm) return false; let best = null, bd = -1;
      for (let j = 0; j < 60; j++) { const x = rm.x + 2 + Math.floor(R() * Math.max(1, rm.w - 4)) + 0.5, y = rm.y + 2 + Math.floor(R() * Math.max(1, rm.h - 4)) + 0.5, k = Math.floor(y) * MW + Math.floor(x); if (RM[k] !== p.room || !open(x, y) || !onLand(x, y) || nearEnd(x, y, PACK_R)) continue; const d = Math.min(...M.packs.filter(q => q !== p).map(q => Math.hypot(q.x - x, q.y - y)), 99); if (d > bd) { bd = d; best = { x, y }; } }
      if (!best) return false; p.x = best.x; p.y = best.y; return true; });
    // v500 EO: no monsters on the Orchard's start island: a pack there moves to another island's room
    if (isD(land)) { const away = []; rooms.forEach((rm, i) => { if (risl[i] > 0) away.push(i); });
      M.packs = M.packs.filter(p => { if (of[Math.floor(p.y) * MW + Math.floor(p.x)] > 0) return true;
        for (let j = 0; j < 120 && away.length; j++) { const i = away[Math.floor(R() * away.length)], rm = rooms[i], x = rm.x + 2 + Math.floor(R() * Math.max(1, rm.w - 4)) + 0.5, y = rm.y + 2 + Math.floor(R() * Math.max(1, rm.h - 4)) + 0.5, k = Math.floor(y) * MW + Math.floor(x);
          if (RM[k] !== i || !(of[k] > 0) || !open(x, y) || !onLand(x, y) || nearEnd(x, y, PACK_R) || M.packs.some(q => q !== p && Math.hypot(q.x - x, q.y - y) < 3)) continue; p.x = x; p.y = y; p.room = i; return true; }
        return false; }); }
    // v502 EO: the Thorn Walks: thirty more monsters, five packs of six on the islands past the start (spread over them, clear of the
    // devices, the far door and one another)
    if (G3) { const cand = []; for (let k = 0; k < N; k++) if (of[k] > 0 && walk(k) && RM[k] >= 0) cand.push(k); let put = 0;
      for (let j = 0; j < 1500 && put < 5 && cand.length; j++) { const k = cand[Math.floor(R() * cand.length)], x = tx(k) + 0.5, y = ty(k) + 0.5, late = j >= 700;
        if (!open(x, y) || nearEnd(x, y, late ? 3.6 : PACK_R) || Math.hypot(x - exitAt.x, y - exitAt.y) < 3 || M.packs.some(q => Math.hypot(q.x - x, q.y - y) < (late ? 3 : 4))) continue;
        M.packs.push({ x, y, room: RM[k], biome: rooms[RM[k]].biome, n: 6, more: 1 }); put++; }
      M.morePacks = put; }
    // the strand check: every walkable tile reached from the start, walking and riding (both ways)
    const seen = new Uint8Array(N), q = [Math.floor(M.start.y) * MW + Math.floor(M.start.x)]; if (!walk(q[0])) return no(11); seen[q[0]] = 1;
    const links = new Map(); for (const d of devs) if (d.kind !== 'bridge') for (const [p, r2] of [[d.a, d.b], [d.b, d.a]]) { const k = Math.floor(p.y) * MW + Math.floor(p.x); if (!walk(k)) return no(12); links.set(k, Math.floor(r2.y) * MW + Math.floor(r2.x)); }
    for (let h = 0; h < q.length; h++) { const k = q[h]; for (const dk of [1, -1, MW, -MW]) { const kk = k + dk; if (kk >= 0 && kk < N && !seen[kk] && walk(kk)) { seen[kk] = 1; q.push(kk); } } const l = links.get(k); if (l != null && !seen[l]) { seen[l] = 1; q.push(l); } }
    for (let k = 0; k < N; k++) if (walk(k) && !seen[k]) return no(13);
    const roomIsle = Array.from(risl);
    return { list, of, devs, start: 0, exit: exitI, exitAt, roomIsle, par: Array.from(par), MW, MH, land };
  }
  /* the stage's floor: grown and cut into islands (a few tries); the old floor if none will do */
  function hookGen() {
    if (typeof genFloor !== 'function' || genFloor.__isles) return;
    const og = genFloor;
    const f = function (F, R) {
      if (!want(F)) return og.apply(this, arguments);
      const whys = [], gd = isD(F.biome), g3 = F.biome === 'garden3';   // v500 EO: the Orchard: more tries (six devices exactly), five or six islands; v502 EO: the Thorn Walks six or seven
      for (let tr = 0; tr < (g3 ? 24 : isC(F.biome) || isR(F.biome) || isA(F.biome) || isY(F.biome) || isL(F.biome) || isM(F.biome) || isV(F.biome) || isK(F.biome) ? 22 : gd ? 16 : 8); tr++) {   /* v520 RS: (the caldera: six tries more, its last ones unshaped) */
        const D = { dec: [], h: tr, target: g3 ? (R() < 0.5 ? 6 : 7) : gd ? (R() < 0.5 ? 5 : 6) : R() < 0.2 ? 4 : R() < 0.85 ? 5 : 6 }; let M = null;
        const LYF = api.design && api.design.want(F) ? api.design.layout(F, D) : null;   /* v619 BIG: Rift 8 and 9's six lands: a few big hand-designed areas (20zzk3d2), not grown rooms */
        if (LYF) F.layout = LYF; else F.roomGap = gapHook(F, D);
        try { M = og.call(this, F, R); } finally { delete F.roomGap; delete F.layout; } if (LYF && M) M.design = LYF.design;
        let I = null; try { I = build(M, F, R, D); } catch (e) { I = null; if (typeof console !== 'undefined') console.warn('CATH_ISLES build', e); }
        if (I) { M.isles = I; M.islesTries = tr + 1; if (M.design) M.islesWhy = whys; return M; } whys.push((D.why || []).join('/'));
      }
      const M0 = og.call(this, F, R); M0.islesWhy = whys; return M0;
    };
    f.__isles = 1; genFloor = f;   // eslint-disable-line no-global-assign
  }

  /* ================= the stage ================= */
  let CUR = null;
  /* v490 WC: the Jump button's context (JB, 20b): null when the game has no Jump button (then the old stand-still boarding) */
  const jb = () => (HAS_W && window.__WC_JB === 0) ? null : (typeof JUMP !== 'undefined' && JUMP ? JUMP : HAS_W && window.JUMP ? window.JUMP : null);
  const LABEL = { zip: 'Zip line', launch: 'Launch pad', zoom: 'Zoom ring' };
  const CTX = { zip: ['zip', 'ZIP', 'zip'], launch: ['launch', 'SUPER JUMP', 'superjump'], zoom: ['zoom', 'ZOOM', 'zoom'] };
  let offered = null;
  const PLB = { bounce: { label: 'BOUNCE', icon: 'hop2' }, flap: { label: 'FLY', icon: 'zoom' }, djump: { label: 'JUMP', icon: 'hop2' } };   // v619 PL: the boarding words of the three new plays
  // (JB's JUMP.offer, every frame the pet stands in an end's boarding ring: the button becomes ZIP / SUPER JUMP / ZOOM; a zip whose
  // trolley is still on its way is offered dimmed (ready false): a press then calls it and boards as it docks)
  function offer(tc) { const J = jb(); if (!J || !J.offer || !tc) { offered = null; return; }
    const key = 'd' + tc.d.id + tc.side; if (!offered || offered.key !== key) { const d = tc.d, side = tc.side; offered = { kind: d.kind, key, dev: d, side, go: () => !!(CUR && CUR.board(d, side)) }; }
    if (tc.d.g) Object.assign(offered, { wind: { label: 'UPDRAFT', icon: 'hop2', col: '#B8F5C8' }, vine: { label: 'SWING', icon: 'zipl', col: '#9BE38A' }, seed: { label: 'DRIFT', icon: 'zoom', col: '#EAF2FF' }, spore: { label: 'BOUNCE', icon: 'hop2', col: '#E6B8FF' }, puffb: { label: 'BLAST', icon: 'hop2', col: '#D9A6FF' }, jelly: { label: 'FLOAT', icon: 'zoom', col: '#9FF0FF' },
      whirl: { label: 'DIVE', icon: 'zoom', col: '#7FE0E8' }, piston: { label: 'PISTON', icon: 'hop2', col: '#FFB066' }, hook: { label: 'HOOK', icon: 'zipl', col: '#E0A050' }, cart: { label: 'RIDE', icon: 'zoom', col: '#FFC27A' },
      bolt: { label: 'ARC', icon: 'zipl', col: '#CFE0FF' }, spout: { label: 'SPOUT', icon: 'hop2', col: '#9FD8FF' }, rope: { label: 'SWING', icon: 'zipl', col: '#E8C88A' }, glide: { label: 'GLIDE', icon: 'zoom', col: '#E4ECFF' },
      geyser: { label: 'GEYSER', icon: 'hop2', col: '#FF8A3C' }, surf: { label: 'SURF', icon: 'zoom', col: '#FFB347' }, chain: { label: 'SWING', icon: 'zipl', col: '#FF6A2A' }, stones: { label: 'HOP', icon: 'hop2', col: '#FFA060' },
      steam: { label: 'VALVE', icon: 'hop2', col: '#BFE8FF' }, slide: { label: 'SLIDE', icon: 'zoom', col: '#9FE0FF' }, cannon: { label: 'CANNON', icon: 'hop2', col: '#FF5A6A' } }[tc.d.g] || PLB[tc.d.pg] && Object.assign({ col: BCOL[tc.d.g] || '#FFFFFF' }, PLB[tc.d.pg]) || {});   /* v619 PL: (PLB) */   // v508 RZ   // v505 BF   // v500 EO; v502 EO: the drift and the hops
    offered.d = tc.dist; offered.ready = tc.d.kind !== 'zip' || SWG(tc.d.g) || (tc.d.st.mode === 'park' && Math.abs(tc.d.st.u - (tc.side === 'a' ? 0 : 1)) < 1e-3); J.offer(offered); }
  function stage(X, self, H) {
    const { M, me, g } = X, I = M.isles; if (!I) return null;
    const S = { X, M, I, devs: I.devs, ride: null, lastIsle: I.start, left: I.list.map(() => 0), live: I.list.map(() => 0), leftT: 0, seen: 0, self, pend: null, told: false };
    CUR = S;
    if (I.exitAt) H.setExit(I.exitAt.x, I.exitAt.y, isG(I.land) ? '\u200B' : 'The way on');   // v500 EO: (the Orchard: no words over the exit, its glow circle only)
    for (const d of I.devs) {
      d.st = d.kind === 'zip' ? { mode: SWG(d.g) ? 'rest' : 'park', u: SWG(d.g) ? 0.5 : 0, sw: 0, u0: 0.5, v: 0, motor: 0, spark: 0, chA: 0, chB: 0, ev: null } : d.kind === 'launch' ? { mode: 'idle', at: 'a', charge: 0, land: 0, ev: null } : d.kind === 'zoom' ? { mode: 'idle', at: 'a', u: 0, v: 0, flashA: 0, flashB: 0, ev: null } : {};
      if (d.kind === 'bridge') continue;
      for (const side of ['a', 'b']) { const e = d[side]; e.arm = true; e.ch = 0;
        e.obj = H.obj({ x: e.x, y: e.y, r: d.kind === 'zip' ? 0.55 : 0.2, kind: 'isle', h: 1.35, label: null /* v491 JB: no name over a device (the user: its glowing circle is enough; LABEL kept for the record) */, end: e, dev: d, side,
          use: d.kind === 'zip' && !jb() ? () => zipUse(S, d, side) : null,   /* v490 WC: with the Jump button the zip is boarded by pressing it (no stand-still channel) */
          draw: (c, Xs, Ys, T) => { const A = api.art; if (A && A.drawEnd) { try { A.drawEnd(c, Xs, Ys, T, e, d, X); } catch (er) {} } else if (!A) drawEnd2D(c, X, e, d, side, T); } }); }
    }
    { const T0 = { light: ['ISLANDS OF LIGHT', '#FFE3B0'], dark: ['ISLANDS IN THE ECLIPSE', '#C9A6FF'], storm: ['ISLANDS IN THE STORM', '#FFD447'], garden: ['ISLANDS OF THE ORCHARD', '#B8F5C8'], garden2: ['ISLANDS OF THE CONSERVATORY', '#D9B8FF'], garden3: ['ISLANDS OF THE THORN WALKS', '#AFC6FF'], foundry: ['THE FLOODED BUNKERS', '#FFB066'], gale: ['PLATFORMS IN THE STORM', '#B9C8FF'], ember: ['ISLANDS IN THE CINDER SEA', '#FF9A4A'], rime: ['ISLANDS OF THE RIMEBOUND FORGE', '#BFE8FF'], glass: ['ISLANDS OF THE GLASS HEART', '#FF8AA8'], sand: ['THE BURIED ROAD ISLANDS', '#FFD08A'], rust: ['THE RUST FLATS MESAS', '#FF9A7A'], bone: ['THE BARROWS OF THE RISEN', '#9CFF8A'], hour: ['THE HALLS OUT OF TIME', '#F2DCA0'], stair: ['THE STAIRS BEYOND THE ANGLES', '#D8C4FF'], lull: ['THE ORRERY OF SLEEPING MOONS', '#BFF4F2'], floe: ['THE SHATTERED FLOES', '#CFE8F4'], obsv: ['THE FROZEN STAIR ISLES', '#B8F5DA'], drift: ['THE AVALANCHE HEIGHTS', '#FFD6A8'], hulk: ['THE WRECKAGE ISLES', '#9CFFE0'], cool: ['THE NEON COOLANT TOWERS', '#5FF2FF'], core: ['THE STORM ENGINE HEIGHTS', '#FF8A6A'], tomes: ['THE FLOATING STACKS', '#FFE3A0'], silv: ['THE SILVER MARGINS', '#E4EAFF'], candy: ['THE COTTON CLOUD STEPS', '#FFC8E4'], ashm: ['THE ISLES OF THE ASH MARE', '#E2EEFF'], geod: ['THE HOLLOW SHAFT ISLES', '#B9A6FF'], marb: ['THE MOON CASTLE TERRACES', '#FFF0B8'], clst: ['THE CLOISTER OF CLOSED EYES', '#EDE3C8'], calc: ['THE CALCITE COURTS', '#C9C5EC'], sanc: ['THE PETRIFIED SANCTUARY', '#E8A090'], gshr: ['THE GREY SHORE ISLES', '#FFFFFF'], prsm: ['THE PRISM REEF ISLES', '#7FE0E8'], hued: ['THE DEEP OF THE FALLEN COLOUR', '#C9A6FF'] }[I.land || 'storm'];   // v521 SP   // v509 DS   // v508 RZ   // v490 WC
      X.after(5.2, () => { if (!X.g.won) X.banner(T0[0], isK(I.land) ? (jb() ? { gshr: 'Grey buoys, paper gulls, tide waves and anchor chains: press the button on one, then again mid-ride to play it', prsm: 'Prism cannons, light rails, coral steps and lens rings: press the button on one, then again mid-ride to play it', hued: 'Star whales, jellyfish, colour falls, lure lights and paint drops: press the button on one, then again mid-ride to play it' } : { gshr: 'Step on a buoy, gull, wave or anchor to cross', prsm: 'Step on a cannon, rail, coral or lens to cross', hued: 'Step on a whale, jellyfish, fall, lure or drop to cross' })[I.land] : isM(I.land) || isV(I.land) ? (jb() ? { ashm: 'Crater pads, obelisk cables, ash sleds and geode cannons: press the button on one, then again mid-ride to play it', geod: 'Gravity bubbles, ring slings, floating crystals and moonstone lifts: press the button on one, then again mid-ride to play it', marb: 'Moon spring machines, lantern balloons, dome trampolines, fountain jets and minaret swings: press the button on one, then again mid-ride to play it', clst: 'Bell ropes, floating stairs, stone banners and pylon lifts: press the button on one, then again mid-ride to play it', calc: 'Basin jets, shard bounces, veil glides and arcade rails: press the button on one, then again mid-ride to play it', sanc: 'Horn catapults, eye beams, censers, eyelid trampolines and gaze leaps: press the button on one, then again mid-ride to play it' } : { ashm: 'Step on a crater pad, cable, sled or cannon to cross', geod: 'Step on a bubble, ring, crystal or lift to cross', marb: 'Step on a spring, lantern, dome, fountain or swing to cross', clst: 'Step on a rope, stair, banner or pylon to cross', calc: 'Step on a jet, shard, veil or rail to cross', sanc: 'Step on a horn, beam, censer, eyelid or gaze stone to cross' })[I.land] : isL(I.land) ? (jb() ? ({ tomes: 'Library ladders, flying books, floating tomes and chandeliers: press the button on one, then again mid-ride to play it', silv: 'Giant quills, page ribbons, silver censers and library ladders: press the button on one, then again mid-ride to play it', candy: 'Angel wings, heaven fountains, cloud bells and candy clouds: press the button on one, then again mid-ride to play it' })[I.land] : ({ tomes: 'Step on a ladder, book, tome or chandelier to cross', silv: 'Step on a quill, ribbon, censer or ladder to cross', candy: 'Step on a wing, fountain, bell or cloud to cross' })[I.land]) : isY(I.land) ? (jb() ? ({ hulk: 'Maglev rails, hoverboards, hover pads and grapple cables: press the button on one, then again mid-ride to play it', cool: 'Railguns, neon light cycles, crane claws and maglev rails: press the button on one, then again mid-ride to play it', core: 'Hoverboards, plasma vents, giant armour fists and hover pads: press the button on one, then again mid-ride to play it' })[I.land] : ({ hulk: 'Step on a rail, hoverboard, hover pad or grapple to cross', cool: 'Step on a railgun, light cycle, crane claw or rail to cross', core: 'Step on a hoverboard, vent, armour fist or hover pad to cross' })[I.land]) : isA(I.land) ? (jb() ? ({ floe: 'Ice chutes, avalanche sleds, crystal hops and dragon-rib swings: press the button on one, then again mid-ride to play it', obsv: 'Frost telescopes, aurora ribbons, icicle swings and ice chutes: press the button on one, then again mid-ride to play it', drift: 'Avalanche sleds, frost geysers, dragon skulls and crystal hops: press the button on one, then again mid-ride to play it' })[I.land] : ({ floe: 'Step on a chute, sled, crystal or dragon rib to cross', obsv: 'Step on a telescope, ribbon, icicle or chute to cross', drift: 'Step on a sled, geyser, dragon skull or crystal to cross' })[I.land]) : isR(I.land) ? (jb() ? ({ hour: 'Clock pendulums, hourglasses, floating cogs and drifting clock faces: press the button on one, then again mid-ride to play it', stair: 'Endless stairs, doors between angles, folding streets, mirror shards and the dream parade: press the button on one, then again mid-ride to play it', lull: 'Crescent moon boats, dream pillows, orrery arms and shooting stars: press the button on one, then again mid-ride to play it' })[I.land] : ({ hour: 'Step on a pendulum, hourglass, cog or clock face to cross', stair: 'Step on a stair, door, street, shard or float to cross', lull: 'Step on a moon boat, pillow, orrery arm or star telescope to cross' })[I.land]) : isS(I.land) ? (jb() ? ({ sand: 'Sandworms, rib catapults, fang swings and jaw-tooth hops: press the button on one, then again mid-ride to play it', rust: 'Tumbleweeds, crystal cannons, dust devils and hoodoo hops: press the button on one, then again mid-ride to play it', bone: 'Bone wyrms, grave hands, coffin boats, soul chains and spine hops: press the button on one, then again mid-ride to play it' })[I.land] : ({ sand: 'Step on a worm, rib, fang or tooth to cross', rust: 'Step on a tumbleweed, crystal, dust devil or hoodoo to cross', bone: 'Step on a wyrm, hand, coffin, chain or spine to cross' })[I.land]) : isC(I.land) ? (jb() ? ({ ember: 'Geysers, lava rafts, fire chains and basalt stones: press the button on one, then again mid-ride to play it', rime: 'Steam valves, frozen chutes, fire chains and basalt stones: press the button on one, then again mid-ride to play it', glass: 'Magma cannons, lava rafts, geysers and fire chains: press the button on one, then again mid-ride to play it' })[I.land] : 'Step on a geyser, raft, chain or stone to cross') : I.land === 'foundry' ? (jb() ? 'Whirlpools, steam pistons, crane hooks and ore carts link the bunkers: step on one and press the button' : 'Step on a whirlpool, piston, hook or cart to cross') : I.land === 'gale' ? (jb() ? 'Lightning arcs, waterspouts, bell ropes and storm kites link the platforms: step on one and press the button' : 'Step on an arc, spout, rope or kite to cross') : I.land === 'garden2' ? (jb() ? 'Wind pockets, vines, puffballs and jelly-caps carry you across: step on one and press the button' : 'Step on a wind pocket, vine, puffball or jelly-cap to cross') : I.land === 'garden3' ? (jb() ? 'Wind pockets, vines, dandelions and spore caps carry you across: step on one and press the button' : 'Step on a wind pocket, vine, dandelion or spore cap to cross') : isG(I.land) ? (jb() ? 'Step into a wind pocket or reach for a vine, then press the button to cross' : 'Step into a wind pocket to fly; stand under a vine to swing') : jb() ? `Touch a ${I.land === 'dark' ? 'zip line, launch pad or zoom ring' : 'zip line or launch pad'} and press JUMP to ride` : 'Stand at a zip line to ride it; step on a launch pad to fly', T0[1], 2.8); }); }
    /* v508 RZ: the caldera's own extra brood (its rooms' fifty-odd, 20zz5's morePacks) were spawned before the islands' stage began:
       none of them left on the start island or by a device's end (the user: no monsters on the start island or the devices) */
    if (isC(I.land) || isS(I.land) || isR(I.land) || isA(I.land) || isY(I.land) || isL(I.land) || isM(I.land) || isV(I.land) || isK(I.land)) { const ends = []; for (const d of I.devs) if (d.kind !== 'bridge') ends.push(d.a, d.b);
      const bad = (x, y) => { const k = Math.floor(y) * I.MW + Math.floor(x); return !(I.of[k] > 0) || T_WALK[M.G[k]] !== 1 || ends.some(e => Math.hypot(e.x - x, e.y - y) < 3.2 || Math.hypot(e.tx - x, e.ty - y) < 2.6) || (I.exitAt && Math.hypot(I.exitAt.x - x, I.exitAt.y - y) < 2.2); };
      const cand = []; for (const L of I.list) if (L.id > 0) for (const k of L.tiles) { const x = k % I.MW + 0.5, y = ((k / I.MW) | 0) + 0.5; if (!bad(x, y) && !(M.props && M.props.has && M.props.has(k))) cand.push([x, y]); }
      let moved = 0; for (const m of X.mons) { if (m.dead || m.boss || m.fobj || m.calMini || !bad(m.x, m.y) || !cand.length) continue; const isl0 = I.of[Math.floor(m.y) * I.MW + Math.floor(m.x)];
        let best = null, bd = 1e9; for (let j = 0; j < 40; j++) { const c = cand[Math.floor(Math.random() * cand.length)], dd = Math.hypot(c[0] - m.x, c[1] - m.y) + (I.of[Math.floor(c[1]) * I.MW + Math.floor(c[0])] === isl0 ? 0 : 8); if (dd < bd) { bd = dd; best = c; } }
        if (best) { m.x = best[0]; m.y = best[1]; m.isle = null; moved++; } }
      I.movedMons = moved; }
    const ev = (d, k, at) => { d.st.ev = { k, at, t: g.t }; };
    const sfx = (k, ...a) => { try { const f = X.sfx && X.sfx[k]; if (f) f(...a); } catch (e) {} };
    S.ev = ev; S.sfx = sfx;
    /* ---- the island under the pet, the monsters' islands ---- */
    const isleAt = (x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return tx < 0 || ty < 0 || tx >= I.MW || ty >= I.MH ? -1 : I.of[ty * I.MW + tx]; };
    S.isleAt = isleAt;
    function tagMon(m) { if (m.isle != null) return; let is = m.room != null && I.roomIsle[m.room] != null ? I.roomIsle[m.room] : -1; const t = isleAt(m.x, m.y); if (t >= 0) is = t; if (is < 0) for (let r = 1; r <= 3 && is < 0; r++) for (let k = 0; k < 8 && is < 0; k++) { const o = isleAt(m.x + Math.cos(k * 0.785) * r, m.y + Math.sin(k * 0.785) * r); if (o >= 0) is = o; } m.isle = is; m.isleX = m.x; m.isleY = m.y; }
    // (a walker that ends up where it cannot stand, made there by something else: set down on the nearest floor of its island)
    function rescue(m) { const is = m.isle, k0x = Math.floor(m.x), k0y = Math.floor(m.y); let best = null, bd = 1e9;
      for (let r = 1; r <= 8 && !best; r++) for (let yy = k0y - r; yy <= k0y + r; yy++) for (let xx = k0x - r; xx <= k0x + r; xx++) { if (xx < 0 || yy < 0 || xx >= I.MW || yy >= I.MH) continue; const k = yy * I.MW + xx; if (T_WALK[M.G[k]] !== 1 || (is >= 0 && I.of[k] !== is)) continue; const d = Math.hypot(xx + 0.5 - m.x, yy + 0.5 - m.y); if (d < bd) { bd = d; best = [xx + 0.5, yy + 0.5]; } }
      if (best) { m.x = best[0]; m.y = best[1]; m.isleX = m.x; m.isleY = m.y; } }
    function leash(m) { if (m.isle == null || m.dead || m.boss || m.fobj) return; if (!m.mv && !m.under && m.falling == null && T_WALK[M.G[Math.floor(m.y) * I.MW + Math.floor(m.x)]] !== 1) { rescue(m); if (m.isle < 0) m.isle = isleAt(m.x, m.y); } if (m.isle < 0) return; const t = isleAt(m.x, m.y);
      if (t === m.isle) { m.isleX = m.x; m.isleY = m.y; return; }
      const d = Math.hypot(m.x - m.isleX, m.y - m.isleY); if (t >= 0 || d > 2.2) { const k = t >= 0 ? 1 : 0.35; m.x += (m.isleX - m.x) * k; m.y += (m.isleY - m.y) * k; if (m.kbx) m.kbx = 0; if (m.kby) m.kby = 0; } }
    /* ---- the way between islands (for the hint and the bench) ---- */
    const adj = I.list.map(() => []); for (const d of I.devs) { adj[d.a.isle].push({ d, from: 'a', to: d.b.isle }); adj[d.b.isle].push({ d, from: 'b', to: d.a.isle }); }
    S.adj = adj;
    // the first link of a shortest way from island `a` to the nearest island where want(i) holds: { d, from, to, n (links), goal }
    S.route = (a, wantI) => { if (a < 0) return null; const prev = new Array(I.list.length).fill(null), seen = new Uint8Array(I.list.length), q = [a]; seen[a] = 1;
      for (let h = 0; h < q.length; h++) { const i = q[h]; if (i !== a && wantI(i)) { let n = 0, j = i, step = null; while (j !== a) { step = prev[j]; j = d0(step); n++; } return Object.assign({ n, goal: i }, step); }
        for (const l of adj[i]) if (!seen[l.to]) { seen[l.to] = 1; prev[l.to] = Object.assign({ fromI: i }, l); q.push(l.to); } }
      return null; };
    const d0 = st2 => st2.fromI;
    // where to walk for that link: a device's end on this island, or a bridge's far end (the pet crosses it)
    // the floor not clear: the nearest island with monsters in play (the live cap holds some back, unseen: their islands only after)
    S.next = here => S.route(here, i => i !== here && S.live[i] > 0) || S.route(here, i => i !== here && S.left[i] > 0);
    S.walkTo = l => { if (!l) return null; const e = l.d[l.from], o = l.d[l.from === 'a' ? 'b' : 'a']; if (l.d.kind === 'bridge') return { x: o.x, y: o.y, label: isG(I.land) ? '\u200B' : 'Bridge', h: 1.2, bridge: true, end: o, dev: l.d }; return e.obj || e; };
    /* ---- the zip line ---- */
    const dockU = side => side === 'a' ? 0 : 1;
    function call(d, side) { const s = d.st; if (s.mode === 'ride' || Math.abs(s.u - dockU(side)) < 1e-3) return; if (s.mode !== 'call' || s.to !== side) { s.mode = 'call'; s.to = side; ev(d, 'call', side); sfx('note', 196, 0.5, 'sawtooth', 0.035, 262); } }
    function zipUse(S2, d, side) { if (SWG(d.g) && !S.ride && d.st.mode !== 'ride') { d.st.mode = 'park'; d.st.u = dockU(side); }   /* v500 EO: (a vine is always at hand) */ if (S.ride || me.dead || g.won) return; if (d.st.mode === 'park' && Math.abs(d.st.u - dockU(side)) < 1e-3) board(d, side); else { call(d, side); S.pend = { d, side }; } }
    function board(d, side, direct) { const e0 = d[side], e1 = d[side === 'a' ? 'b' : 'a'], down = e1.z < e0.z - 0.4;
      me.dodge = me.dash = me.leap = me.push = me.spin = me.beam = null; me.vx = me.vy = 0;
      S.ride = { kind: 'zip', dev: d, from: side, ph: 'board', t: 0, u: 0, s: 0, v: 0, x: me.x, y: me.y, z: 0, x0: me.x, y0: me.y, hang: ZIP.hang, sway: 0, spd: 0, down, e0, e1, len: d.len };
      if (direct) { Object.assign(S.ride, { ph: 'slide', x: e0.tx, y: e0.ty, z: e0.z - ZIP.hang, v: down ? 2.4 : 1.2 }); }   // v490 WC: (JB's leap brought the pet up to the grip: straight onto the cable)
      if (d.pg === 'chain') Object.assign(S.ride, { play: 'chain', pumped: 0, pmiss: 0 });   // v508 RZ
      me.ride = S.ride; d.st.mode = 'ride'; d.st.u = dockU(side); S.pend = null; ev(d, direct ? 'depart' : 'board', side); sfx('twang'); sfx('note', 523, 0.08, 'square', 0.05, 784);
      if (Math.abs(e1.tx - e0.tx) > 0.3) me.face = e1.tx > e0.tx ? 1 : -1; }
    function zipTick(R, dt) { const d = R.dev, s = d.st, e0 = R.e0, e1 = R.e1, fromA = R.from === 'a', rm = RMo();
      R.t += dt;
      if (R.ph === 'board') { const k = clamp01(R.t / ZIP.board), kk = sm(k); R.x = lerpN(R.x0, e0.tx, kk); R.y = lerpN(R.y0, e0.ty, kk); R.z = (e0.z - R.hang) * kk + Math.sin(k * Math.PI) * 0.35; R.u = 0;
        if (k >= 1) { R.ph = 'slide'; R.t = 0; R.v = R.down ? 2.4 : 1.2; ev(d, 'depart', R.from); sfx(R.down ? 'whoosh' : 'note', 110, 0.6, 'sawtooth', 0.04, 165); }
        return; }
      if (R.ph === 'slide') { const vmax = R.down ? ZIP.vDown : ZIP.vMotor, acc = R.down ? ZIP.aDown : ZIP.aMotor, rest = R.len - R.s;
        if (SWG(d.g)) { R.k = Math.min(1, (R.k || 0) + dt / (0.6 + R.len * 0.045) * (R.pumped ? 1.5 : 1));   /* v508 RZ: (the fire chain pumped swings faster) */ R.s = R.k >= 1 ? R.len : R.len * (1 - Math.cos(Math.PI * R.k)) / 2; R.v = R.len * Math.PI * Math.sin(Math.PI * R.k) / (2 * (0.6 + R.len * 0.045)); R.down = false; }   // v500 EO: the vine: a pendulum swing across
        else { R.v = Math.min(vmax, R.v + acc * dt, Math.sqrt(ZIP.vEnd * ZIP.vEnd + 2 * ZIP.aBrake * Math.max(0, rest))); R.s = Math.min(R.len, R.s + R.v * dt); }
        const u = R.s / R.len, U = fromA ? u : 1 - u; R.u = u; s.u = U; s.v = R.v * (fromA ? 1 : -1); s.motor = R.down ? 0 : 1; s.spark = R.down ? clamp01((R.v - 3) / 5) : 0; R.spd = R.v;
        R.x = lerpN(e0.tx, e1.tx, u); R.y = lerpN(e0.ty, e1.ty, u); R.z = cableZ(d, U) - R.hang;
        R.sway = rm ? 0 : 0.11 * Math.sin(R.t * 6.2) * (0.35 + 0.65 * clamp01(R.v / 6)) * (1 - u * 0.5);
        if (!api.art && s.spark > 0.2 && !LOW() && Math.random() < dt * 40 * s.spark) X.sparks(R.x, R.y - R.z - R.hang, '#FFE08A', 1, 4, { g: 9 });
        if (R.s >= R.len - 1e-6) { R.ph = 'drop'; R.t = 0; R.sway = 0; s.mode = SWG(d.g) ? 'sway' : 'park'; s.sw = 0; s.v = 0; s.motor = 0; s.spark = 0; s.u = dockU(R.from === 'a' ? 'b' : 'a'); s.u0 = s.u; ev(d, 'arrive', R.from === 'a' ? 'b' : 'a'); sfx('thud'); }
        return; }
      const k = clamp01(R.t / ZIP.drop); R.x = lerpN(e1.tx, e1.x, k); R.y = lerpN(e1.ty, e1.y, k); R.z = (e1.z - R.hang) * (1 - sm(k)) + Math.sin(k * Math.PI) * 0.25; R.u = 1;
      if (k >= 1) endRide(R, e1); }
    function trolleyTick(d, dt) { const s = d.st; if (d.kind !== 'zip') return;
      if (SWG(d.g)) { if (s.mode === 'sway') { s.sw += dt; s.u = 0.5 + (s.u0 - 0.5) * Math.cos(s.sw * 2.4) * Math.exp(-s.sw * 0.7); if (s.sw > 7) { s.mode = 'rest'; s.u = 0.5; } } s.motor = 0; s.spark = 0; }   // v500 EO: the vine swings back and settles
      else if (s.mode === 'call') { const to = dockU(s.to), dir = Math.sign(to - s.u); s.u += dir * ZIP.vCall * dt / d.len; s.v = dir * ZIP.vCall; s.motor = 1; s.spark = 0;
        if ((dir > 0 && s.u >= to) || (dir < 0 && s.u <= to) || dir === 0) { s.u = to; s.mode = 'park'; s.v = 0; s.motor = 0; ev(d, 'arrive', s.to); sfx('kick'); } }
      else if (s.mode === 'park') { s.motor = Math.max(0, s.motor - dt * 3); }
      s.chA = d.a.obj ? clamp01(d.a.obj.ch / 0.75) : 0; s.chB = d.b.obj ? clamp01(d.b.obj.ch / 0.75) : 0; }
    /* ---- the launcher ---- */
    function launch(d, side) { const p = d[side], q = d[side === 'a' ? 'b' : 'a'];
      me.dodge = me.dash = me.leap = me.push = me.spin = me.beam = null; me.vx = me.vy = 0; me.x = p.x; me.y = p.y;
      S.ride = { kind: 'launch', dev: d, from: side, ph: 'fly', t: 0, u: 0, x: p.x, y: p.y, z: 0, hang: 0, sway: 0, spd: d.len / (1.05 + d.len * 0.03), dur: 1.05 + d.len * 0.03, H: RMo() ? Math.min(d.arcH, 3.8) : d.arcH, p, q };
      if (PLN[d.pg]) { plLaunch(d, side); return; }   // v619 PL: BOUNCE and JUMP
      if (d.g === 'wind') Object.assign(S.ride, { ph: 'rise', H0: 2.4, rd: 0.8 });   // v500 EO: the wind pocket: a spiral up first
      if (d.g === 'spout') { Object.assign(S.ride, { ph: 'rise', H0: 3.2, rd: 0.95, spout: true }); sfx('whoosh'); sfx('note', 98, 0.8, 'sawtooth', 0.04, 196); }   // v505 BF: the waterspout: the column lifts the pet, turning, then throws it
      if (d.g === 'piston') { Object.assign(S.ride, { ph: 'rise', H0: 1.4, rd: 0.22, straight: true, piston: true, dur: S.ride.dur * 1.1 }); sfx('crack'); sfx('thud'); }   // v505 BF: the steam piston: a hard shove straight up in a burst of steam, then the throw
      if (d.pg === 'geyser' || d.pg === 'steam' || d.pg === 'cannon') { Object.assign(S.ride, { ph: 'brew', bt: 0, bmax: d.pg === 'geyser' ? 2.05 : d.pg === 'steam' ? 1.9 : 2.6, pw: 0, hot: false, aim: 1, play: d.pg, H1: S.ride.H }); }   // v508 RZ: the vent, the valve and the cannon wait for the pet's press (or go by themselves)
      if (d.g === 'spore' || d.pg === 'stones') { const cs = side === 'a' ? d.caps.slice() : d.caps.slice().reverse(); Object.assign(S.ride, { dur: d.hops * (RMo() ? 0.62 : 0.52) * (d.pg === 'stones' ? 1.25 : 1), H: 0, caps: cs, seg: 0, hops: d.hops }); if (d.pg === 'stones') Object.assign(S.ride, { play: 'stones', ok: {}, miss: {}, combo: 0 }); }   // v502 EO: the spore hops: a bounce from cap to cap
      if (d.g === 'puffb') { Object.assign(S.ride, { puffb: true, dur: S.ride.dur * 1.15 }); sfx('crack'); if (!api.art && !LOW()) { X.sparks(p.x, p.y - 0.5, '#D9A6FF', 22, 8); X.sparks(p.x, p.y - 0.5, '#F4E6FF', 10, 5); } }   // v503 EO: the puffball's blast: a cloud of spores
      me.ride = S.ride; d.st.mode = S.ride.ph === 'brew' ? 'brew' : 'fly'; d.st.at = side; d.st.charge = 0; p.ch = 0; ev(d, S.ride.ph === 'brew' ? 'brew' : 'launch', side); if (S.ride.ph === 'brew') { sfx('note', 147, 0.5, 'sawtooth', 0.035, 110); if (Math.abs(q.x - p.x) > 0.3) me.face = q.x > p.x ? 1 : -1; return; } sfx('jump'); sfx('whoosh'); sfx('note', 220, 0.5, 'triangle', 0.06, 880);
      if (!RMo()) X.shake(3, 0.15);
      if (!api.art) { X.ring(p.x, p.y, 0.3, 1.8, 0.35, '#FFD447', 0.25); if (!LOW()) X.sparks(p.x, p.y, '#FFE08A', 10, 6); }
      if (Math.abs(q.x - p.x) > 0.3) me.face = q.x > p.x ? 1 : -1; }
    function launchTick(R, dt) { const d = R.dev; R.t += dt; if (R.play === 'stones' && R.combo) R.t += dt * 0.1 * Math.min(4, R.combo);   // v508 RZ: (a combo on the stones quickens the hops)
      if (R.pl) { if (R.ph !== 'land') { plTick(R, dt); return; } me.hopSq = 0.5 * (1 - clamp01(R.t / LAU.land)); d.st.sq = Math.max(0, (d.st.sq || 0) - dt * 4); }   // v619 PL
      if (R.ph === 'brew') { R.bt += dt; const rm = RMo();   /* v508 RZ: the pet in the vent / on the valve / in the barrel: the press goes now */
        if (R.play === 'geyser') { R.pw = 0.5 - 0.5 * Math.cos(R.bt * 5); R.hot = R.pw > 0.78; if (!rm && !LOW() && !api.art && Math.random() < dt * 30 * R.pw) X.sparks(R.p.x, R.p.y - 0.3, '#FF9A3C', 1, 3 + 4 * R.pw); }
        else if (R.play === 'steam') { R.pw = Math.max(0, R.pw - dt * 0.22); R.hot = R.pw > 0.75; }
        else { R.aim = Math.sin(R.bt * 2.2 + 0.9); R.hot = Math.abs(R.aim) < 0.32; }
        R.x = R.p.x; R.y = R.p.y; R.z = R.play === 'cannon' ? 0.35 : rm ? 0 : 0.04 * Math.sin(R.bt * 30) * (0.3 + R.pw); d.st.charge = R.play === 'cannon' ? clamp01(1 - Math.abs(R.aim)) : clamp01(R.pw);
        if (R.ph === 'brew' && R.bt >= R.bmax) erupt(R, false);
        return; }
      if (R.ph === 'hop') { const k = clamp01(R.t / LAU.charge), kk = sm(k); R.x = lerpN(R.x0, R.p.x, kk); R.y = lerpN(R.y0, R.p.y, kk); R.z = Math.sin(k * Math.PI) * 0.7; d.st.charge = k;   // v490 WC
        if (k >= 1) { const side = R.from; S.ride = null; me.ride = null; me.x = R.p.x; me.y = R.p.y; launch(d, side); }
        return; }
      if (R.ph === 'rise') { const k = clamp01(R.t / R.rd), r = R.straight ? 0 : 0.55 * Math.sin(Math.PI * k), a = k * TAU * 2.25; R.x = R.p.x + Math.cos(a) * r; R.y = R.p.y + Math.sin(a) * r * 0.6; R.z = R.H0 * sm(k); R.sway = 0;   // v500 EO
        if (k >= 1) { R.ph = 'fly'; R.t = 0; R.x = R.p.x; R.y = R.p.y; }
        return; }
      if (R.ph === 'fly' && R.caps) {   // v502 EO: the spore hops: each hop an arc from one cap's top to the next (the last onto the far pad); each cap squashes and boings
        const u = clamp01(R.t / R.dur), n = R.hops, sg = Math.min(n - 1, Math.floor(u * n)), v = u * n - sg, c0 = sg > 0 ? R.caps[sg - 1] : null, c1 = sg < n - 1 ? R.caps[sg] : null, z0 = c0 ? c0.z + 0.12 : 0, z1 = c1 ? c1.z + 0.12 : 0, H = RMo() ? 1.2 : sg === 0 ? 2.4 : 1.9;
        if (sg > R.seg) { if (R.play === 'stones') stoneLand(R, R.seg); R.seg = sg; if (c0) c0.hit = g.t; me.sq = 0.85; ev(d, 'hop', R.from); sfx('note', 330 + sg * 110, 0.14, 'sine', 0.07, 660 + sg * 220); sfx('kick'); }
        R.u = u; R.x = lerpN(R.p.x, R.q.x, u); R.y = lerpN(R.p.y, R.q.y, u); R.z = lerpN(z0, z1, v) + H * 4 * v * (1 - v); R.sway = RMo() ? 0 : (v - 0.5) * 0.4 * (R.q.x >= R.p.x ? 1 : -1);
        if (u >= 1) { if (R.play === 'stones') { stoneLand(R, n - 1); if (R.combo >= n) { R.perf = true; R.flaw = true; } } R.ph = 'land'; R.t = 0; R.z = 0; R.sway = 0; d.st.mode = 'land'; d.st.land = 1; R.q.arm = false; ev(d, 'land', R.from === 'a' ? 'b' : 'a'); me.sq = 1; sfx('stomp'); sfx('note', 660, 0.12, 'sine', 0.06, 990); }
        return; }
      if (R.ph === 'fly') { const u = clamp01(R.t / R.dur); R.u = u; R.x = lerpN(R.p.x, R.q.x, u); R.y = lerpN(R.p.y, R.q.y, u); R.z = R.H * 4 * u * (1 - u) + (R.H0 || 0) * (1 - u); R.sway = RMo() ? 0 : (u - 0.5) * (R.puffb ? 1.1 : 0.5) * (R.q.x >= R.p.x ? 1 : -1);
        if (!api.art && !LOW() && Math.random() < dt * (R.puffb ? 45 : 25)) X.part({ kind: 'spark', x: R.x, y: R.y - R.z - 0.4, vx: 0, vy: 0, life: R.puffb ? 0.6 : 0.35, max: R.puffb ? 0.6 : 0.35, size: R.puffb ? 3.5 : 2.5, color: R.puffb ? (Math.random() < 0.5 ? '#D9A6FF' : '#F4E6FF') : '#FFE08A' });
        if (u >= 1) { R.ph = 'land'; R.t = 0; R.z = 0; R.sway = 0; d.st.mode = 'land'; d.st.land = 1; R.q.arm = false; ev(d, 'land', R.from === 'a' ? 'b' : 'a'); me.sq = 1; sfx('stomp'); sfx('thud'); if (!RMo()) X.shake(5, 0.2); if (!api.art) X.ring(R.q.x, R.q.y, 0.3, 1.6, 0.3, R.puffb ? '#D9A6FF' : '#FFD447', 0.2); if (R.puffb && !api.art && !LOW()) X.sparks(R.q.x, R.q.y - 0.4, '#D9A6FF', 16, 6); }
        return; }
      R.x = R.q.x; R.y = R.q.y; R.z = 0; if (R.t >= LAU.land) { d.st.mode = 'idle'; endRide(R, R.q); } }
    /* ---- v508 RZ: the caldera's rides played (the Jump button speaks for the ride while the pet is on it: ERUPT, VENT, FIRE, HOP,
       PUMP, BOOST). A press well timed makes the ride better (higher, faster, a blast of fire or frost where it lands, a little health
       for a flawless run); a press mistimed or none at all leaves it a plain ride: nothing here can stop the pet getting across ---- */
    const say = (x, y, t, col, sz) => { try { if (X.text) X.text(x, y, t, col, sz || 15); } catch (e) {} };
    const COLS = { geyser: '#FFB066', steam: '#CFF0FF', cannon: '#FF8A8A', stones: '#FFC27A', surf: '#FFD08A', slide: '#BFF0FF', chain: '#FF9A5C', bounce: '#E2EEFF', flap: '#FFE6A8', djump: '#C9F0FF' };   /* v619 PL: and the three new plays */
    /* v509 DS: the desert's own words for its rides (the button's word, the cheers, the misses), keyed by d.g; RC: a ride's colour */
    const TX = {
      worm: { label: 'HOP', dodge: 'Over!', hit: 'Thump!', flaw: 'WORM RIDER!' },
      coffin: { label: 'HOP', dodge: 'Slipped free!', hit: 'Grabbed!', flaw: 'DEATHLESS!' },
      rib: { label: 'LOOSE', perf: 'PERFECT FLING!', go: 'Fling!' },
      hand: { label: 'THROW', perf: 'DEATH GRIP!', go: 'Thrown!' },
      prism: { label: 'FIRE', perf: 'PRISM BULLSEYE!', go: 'Beam!' },
      devil: { label: 'SPIN', perf: 'FULL TWISTER!', go: 'Whirl!' },
      tooth: { W: ['Chomp!', 'Snap!', 'Gnash!', 'Ferocious!', 'Apex!'], flaw: 'FULL BITE!' },
      hoodoo: { W: ['Hop!', 'Nice!', 'Great!', 'Sky-high!', 'Unstoppable!'], flaw: 'PEAK RUN!' },
      spine: { W: ['Crack!', 'Rattle!', 'Bone-dry!', 'Grave!', 'Undying!'], flaw: 'BACKBONE!' },
      fang: { pump: 'PUMPED!' }, soul: { pump: 'SOUL SURGE!' },
      tumble: { boost: 'Gust!', flaw: 'TUMBLE KING!' }, wyrm: { boost: 'Soulfire!', flaw: 'BONE RIDER!' },
      crescent: { label: 'HOP', dodge: 'Moonhop!', hit: 'Bump!', flaw: 'MOON SAILOR!' }, comet: { label: 'FIRE', perf: 'WISHING STAR!', go: 'Shooting star!' }, pillow: { W: ['Boing!', 'Fluffy!', 'Dreamy!', 'Cloud nine!', 'Sweet dreams!'], flaw: 'FEATHERWEIGHT!' }, orrarm: { pump: 'IN ORBIT!' },
      ichute: { boost: 'Dash!', flaw: 'ICE RUNNER!' }, sled: { label: 'JUMP', dodge: 'Ollie!', hit: 'Bump!', flaw: 'AVALANCHE RIDER!' }, icrys: { W: ['Clink!', 'Crisp!', 'Glacial!', 'Diamond!', 'Absolute zero!'], flaw: 'CRYSTAL CLEAR!' }, drib: { pump: 'DRAGON SWING!' },
      scope: { label: 'FIRE', perf: 'STAR SHOT!', go: 'Frost shot!' }, ribbon: { label: 'JUMP', dodge: 'Skyhop!', hit: 'Bump!', flaw: 'AURORA SURFER!' }, icile: { pump: 'CHIME SWING!' }, fvent: { label: 'ERUPT', perf: 'PERFECT GEYSER!', go: 'Whoosh!' }, dskull: { label: 'BREATH', perf: 'DRAGON BREATH!', go: 'Frost breath!' },
      mrail: { boost: 'Boost!', flaw: 'MAGLEV RUNNER!' }, hboard: { label: 'JUMP', dodge: 'Kickflip!', hit: 'Bump!', flaw: 'HOVER ACE!' }, hpad: { W: ['Beep!', 'Clank!', 'Online!', 'Overclock!', 'Full power!'], flaw: 'SYSTEM PERFECT!' }, grap: { pump: 'GRAPPLE SWING!' },
      rgun: { label: 'FIRE', perf: 'BULLSEYE!', go: 'Railgun!' }, lcyc: { label: 'JUMP', dodge: 'Neon hop!', hit: 'Bump!', flaw: 'LIGHT RIDER!' }, claw: { pump: 'CRANE SWING!' }, svent: { label: 'ERUPT', perf: 'PERFECT BLAST!', go: 'Vent!' }, msuit: { label: 'PUNCH', perf: 'TITAN PUNCH!', go: 'Thrown!' },
      ladder: { boost: 'Whee!', flaw: 'SHELF SURFER!' }, pgboat: { label: 'JUMP', dodge: 'Page turn!', hit: 'Bump!', flaw: 'BOOKWORM!' }, tome: { W: ['Thump!', 'Flip!', 'Chapter!', 'Volume!', 'The end!'], flaw: 'WELL READ!' }, chand: { pump: 'CHANDELIER SWING!' },
      quill: { label: 'FIRE', perf: 'FULL STOP!', go: 'Flourish!' }, ribpg: { label: 'JUMP', dodge: 'Bookmark!', hit: 'Bump!', flaw: 'SILVER SCRIBE!' }, censer: { pump: 'CENSER SWING!' }, wing: { label: 'JUMP', dodge: 'Flutter!', hit: 'Bump!', flaw: 'ANGEL WINGS!' }, fount: { label: 'ERUPT', perf: 'HOLY SPRING!', go: 'Splash!' }, bell: { label: 'RING', perf: 'HEAVEN\'S BELL!', go: 'Dong!' }, cpuff: { W: ['Poof!', 'Fluff!', 'Sweet!', 'Candy cloud!', 'Sugar rush!'], flaw: 'COTTON CANDY!' }, crbnc: { label: 'BOUNCE', W: ['Boing!', 'Moonhop!', 'Weightless!', 'Orbit!', 'Escape velocity!'], perf: 'MOON JUMP!', go: 'Up!', flaw: 'CRATER KING!' }, obzip: { pump: 'OBELISK SWING!' }, ashsled: { label: 'JUMP', dodge: 'Ash jump!', hit: 'Bump!', flaw: 'MOONBEAM RIDER!' }, geocan: { label: 'FIRE', perf: 'GEODE BULLSEYE!', go: 'Geode shot!' }, gbub: { label: 'FLAP', W: ['Pop!', 'Bubbly!', 'Floaty!', 'Gem bubble!', 'Bubble ace!'], flaw: 'BUBBLE PILOT!' }, gring: { label: 'JUMP', dj: ['Double!', 'TRIPLE ORBIT!'], flaw: 'RING MASTER!' }, cstep: { W: ['Clink!', 'Glint!', 'Moonstone!', 'Prism!', 'Starlight!'], flaw: 'CRYSTAL PATH!' }, mlift: { label: 'ERUPT', perf: 'MOONBURST!', go: 'Lift!' }, mspring: { label: 'SPRING', label2: 'JUMP', W: ['Boing!', 'Wound up!', 'Fully wound!'], perf: 'MOON SPRING!', go: 'Sproing!', dj: ['Double!', 'TRIPLE!', 'MOONSHOT!'], flaw: 'FULL MOON!' },   /* v621 FR */ lantfly: { label: 'FLAP', W: ['Glow!', 'Lantern!', 'Alight!', 'Starlit!', 'Lamplighter!'], flaw: 'LANTERN FLYER!' }, dome: { label: 'BOUNCE', W: ['Boing!', 'Bounce!', 'Higher!', 'Sky dome!', 'Over the minarets!'], perf: 'OVER THE DOMES!', go: 'Up!', flaw: 'DOME DANCER!' }, fjet: { label: 'JUMP', dj: ['Splash jump!', 'FOUNTAIN TRIPLE!'], flaw: 'MOON FOUNTAIN!' }, minsw: { pump: 'MINARET SWING!' }, brope: { pump: 'BELL SWING!' }, stairs: { W: ['Step!', 'Climb!', 'Ascend!', 'Pilgrim!', 'The summit!'], flaw: 'STAIR MASTER!' }, banfly: { label: 'FLAP', W: ['Flutter!', 'Glide!', 'Soar!', 'Pennant!', 'Standard bearer!'], flaw: 'BANNER GLIDER!' }, plift: { label: 'JUMP', dj: ['Up again!', 'ASCENSION!'], flaw: 'OPEN EYE!' }, bjet: { label: 'ERUPT', perf: 'PURE SPRING!', go: 'Splash!' }, shbnc: { label: 'BOUNCE', W: ['Ping!', 'Crack!', 'Calcite!', 'Crystal!', 'Shatterproof!'], perf: 'SHARD SOAR!', go: 'Up!', flaw: 'SHARD SKIPPER!' }, veil: { label: 'FLAP', W: ['Shimmer!', 'Drift!', 'Gossamer!', 'Ethereal!', 'Veil walker!'], flaw: 'VEIL DANCER!' }, arcr: { boost: 'Whoosh!', flaw: 'ARCADE RUNNER!' }, horn: { label: 'FIRE', perf: 'HORN BULLSEYE!', go: 'Flung!' }, beam: { label: 'JUMP', dodge: 'Blink!', hit: 'Bump!', flaw: 'GAZE SURFER!' }, cens: { pump: 'CENSER SWING!' }, lid: { label: 'BOUNCE', W: ['Blink!', 'Bounce!', 'Wide awake!', 'Unblinking!', 'All-seeing!'], perf: 'EYE IN THE SKY!', go: 'Up!', flaw: 'EYELID ACE!' }, gaze: { label: 'JUMP', dj: ['Blink jump!', 'PIERCING TRIPLE!'], flaw: 'PIERCING GAZE!' }, gbuoy: { label: 'BOUNCE', W: ['Bob!', 'Boing!', 'Splash!', 'High tide!', 'Lighthouse!'], perf: 'SKY BUOY!', go: 'Up!', flaw: 'BUOY BOUNCER!' }, gull: { label: 'FLAP', W: ['Flap!', 'Soar!', 'Glide!', 'Seabreeze!', 'Skylark!'], flaw: 'PAPER GULL!' }, tide: { label: 'JUMP', dodge: 'Wave hop!', hit: 'Bump!', flaw: 'TIDE RIDER!' }, anchor: { pump: 'ANCHOR SWING!' }, prsmc: { label: 'FIRE', perf: 'FULL SPECTRUM!', go: 'Refracted!' }, refr: { boost: 'Beam!', flaw: 'LIGHT RUNNER!' }, coral: { W: ['Clink!', 'Glint!', 'Coral!', 'Prism!', 'Rainbow!'], flaw: 'REEF WALKER!' }, lens: { label: 'JUMP', dj: ['Focus!', 'FULL SPECTRUM!'], flaw: 'LENS MASTER!' }, whale: { label: 'JUMP', dodge: 'Starhop!', hit: 'Bump!', flaw: 'WHALE RIDER!' }, hjelly: { label: 'FLAP', W: ['Pulse!', 'Drift!', 'Glow!', 'Starlight!', 'Bioluminous!'], flaw: 'JELLY DRIFTER!' }, fall: { label: 'ERUPT', perf: 'COLOUR BURST!', go: 'Splash!' }, lure: { pump: 'LURE SWING!' }, drop: { label: 'BOUNCE', W: ['Plip!', 'Splat!', 'Vivid!', 'Painted!', 'Masterpiece!'], perf: 'PAINT SPLASH!', go: 'Up!', flaw: 'PAINT DROP!' } };   /* v525 OR; v536 IC; v619 MB; v619 PL: the bouncers' (label, W the bounces' cheers, perf the moon jump's word, flaw the perfect run's), the fliers' (label, W the stars' cheers, flaw) and the double jumps' (label, dj the double's and the triple's words, flaw) */
    const tx = (R, k) => { const t = R && R.dev && TX[R.dev.g]; return t && t[k]; };
    const RC = R => (R && R.dev && BCOL[R.dev.g] && TX[R.dev.g] ? BCOL[R.dev.g] : COLS[R.play]);
    function erupt(R, perf) { const d = R.dev, p = R.p, rm = RMo(); if (R.ph !== 'brew') return;
      R.perf = !!perf; R.t = 0; d.st.mode = 'fly'; d.st.charge = 0;
      const k = R.play === 'steam' ? (perf ? 1.22 : 0.92 + 0.25 * clamp01(R.pw)) : perf ? 1.22 : 1; R.H = rm ? Math.min(R.H1 * k, 4.2) : R.H1 * k;
      if (R.play === 'geyser') Object.assign(R, { ph: 'rise', H0: perf ? 3.6 : 2.8, rd: 0.75, spout: true });
      else if (R.play === 'steam') Object.assign(R, { ph: 'rise', H0: 1.6, rd: 0.24, straight: true, piston: true });
      else Object.assign(R, { ph: 'fly', flip: perf ? 1 : 0.5 });
      ev(d, perf ? 'perfect' : 'launch', R.from); sfx('jump'); sfx('whoosh'); sfx(R.play === 'cannon' ? 'crack' : 'thud');
      if (perf) { sfx('note', 523, 0.25, 'square', 0.06, 1047); say(p.x, p.y - 1.4, tx(R, 'perf') || { geyser: 'PERFECT ERUPTION!', steam: 'MAX PRESSURE!', cannon: 'BULLSEYE!' }[R.play], RC(R), 18); }
      else say(p.x, p.y - 1.3, tx(R, 'go') || { geyser: 'Eruption!', steam: 'Whoosh!', cannon: 'Fire!' }[R.play], '#FFE0C0', 14);
      if (!rm) X.shake(perf ? 6 : 3, perf ? 0.25 : 0.15);
      if (!api.art) { X.ring(p.x, p.y, 0.3, perf ? 2.6 : 1.8, 0.35, RC(R), 0.25); if (!LOW()) X.sparks(p.x, p.y, RC(R), perf ? 24 : 10, perf ? 9 : 6); } }
    function stoneLand(R, sg) { const hit = !!R.ok[sg] && !R.miss[sg]; if (hit) { R.combo++; const W = tx(R, 'W') || ['Hop!', 'Nice!', 'Great!', 'Blazing!', 'Unstoppable!']; say(R.x, R.y - R.z - 1.2, W[Math.min(W.length - 1, R.combo - 1)] + (R.combo > 1 ? ' x' + R.combo : ''), RC(R), 13 + Math.min(4, R.combo)); sfx('note', 440 + 110 * R.combo, 0.1, 'triangle', 0.06, 880 + 110 * R.combo); if (!api.art && !LOW()) X.sparks(R.x, R.y - R.z, '#FFB066', 6 + 2 * R.combo, 5); } else R.combo = 0; }
    /* (the press while riding: true when the button is the ride's now) */
    function rideAct(R) { if (!R || !R.play) return false; const d = R.dev, rm = RMo();
      if (R.pl) return plAct(R);   // v619 PL
      if (R.play === 'geyser' || R.play === 'cannon') { if (R.ph !== 'brew') return false; erupt(R, R.hot); return true; }
      if (R.play === 'steam') { if (R.ph !== 'brew') return false; R.pw = Math.min(1, R.pw + 0.24); R.taps = (R.taps || 0) + 1; sfx('note', 300 + 260 * R.pw, 0.06, 'sawtooth', 0.04, 500 + 300 * R.pw); if (!api.art && !LOW()) X.sparks(R.p.x, R.p.y - 0.4, '#E8F6FF', 3, 4); if (R.pw >= 1) erupt(R, true); return true; }
      if (R.play === 'stones') { if (R.ph !== 'fly') return false; const n = R.hops, u = clamp01(R.t / R.dur), sg = Math.min(n - 1, Math.floor(u * n)), v = u * n - sg; if (R.ok[sg] || R.miss[sg]) return true; if (v >= 0.6) R.ok[sg] = 1; else R.miss[sg] = 1; sfx('note', R.ok[sg] ? 660 : 220, 0.06, 'sine', 0.05, R.ok[sg] ? 880 : 180); return true; }
      if (R.play === 'surf') { if (R.ph !== 'zoom' || R.hopCd > 0) return false; R.hop = 0.5; R.hopCd = 0.62; sfx('note', 392, 0.08, 'triangle', 0.06, 784); return true; }
      if (R.play === 'slide') { if (R.ph !== 'zoom' || R.bcd > 0) return false; const u = R.u; let best = null; for (const r of R.rings) if (!r.st && Math.abs(r.u - u) < 0.075) best = r; R.bcd = 0.35;
        if (best) { best.st = 1; R.boost = 0.75; say(R.x, R.y - R.z - 1.1, tx(R, 'boost') || 'Boost!', RC(R), 15); sfx('whoosh'); sfx('note', 784, 0.12, 'sine', 0.06, 1175); if (!api.art && !LOW()) X.sparks(R.x, R.y - R.z - 0.3, '#DFF6FF', 10, 6); } else sfx('note', 196, 0.05, 'sine', 0.03, 160); return true; }
      if (R.play === 'chain') { if (R.ph !== 'slide' || R.pumped || R.pmiss) return R.ph === 'slide'; if (Math.abs((R.k || 0) - 0.5) < 0.15) { R.pumped = 1; R.perf = true; say(R.x, R.y - R.z - 1.2, tx(R, 'pump') || 'PUMPED!', RC(R), 17); sfx('whoosh'); sfx('note', 330, 0.2, 'sawtooth', 0.05, 660); if (!rm) X.shake(2, 0.1); } else R.pmiss = 1; return true; }
      return false; }
    S.rideAct = rideAct;
    /* (each frame of a played ride: the button's word, lit when a press would be good now) */
    let rOff = null;
    function rideOffer(R) { const J = jb(); if (!J || !J.offer || !R || !R.play) return; const P = R.play;
      let label = null, ready = true;
      if (P === 'geyser' && R.ph === 'brew') { label = tx(R, 'label') || 'ERUPT'; ready = R.hot; }
      else if (P === 'steam' && R.ph === 'brew') { label = tx(R, 'label') || 'VENT'; ready = true; }
      else if (P === 'cannon' && R.ph === 'brew') { label = tx(R, 'label') || 'FIRE'; ready = R.hot; }
      else if (P === 'stones' && R.ph === 'fly') { const n = R.hops, u = clamp01(R.t / R.dur), sg = Math.min(n - 1, Math.floor(u * n)), v = u * n - sg; label = 'HOP'; ready = v >= 0.6 && !R.ok[sg] && !R.miss[sg]; }
      else if (P === 'surf' && R.ph === 'zoom') { label = 'HOP'; ready = R.hopCd <= 0 && R.bub.some(b => !b.st && b.u > R.u && R.du > 0 && (b.u - R.u) / R.du < 0.38); }
      else if (P === 'slide' && R.ph === 'zoom') { label = 'BOOST'; ready = R.rings.some(r => !r.st && Math.abs(r.u - R.u) < 0.075); }
      else if (P === 'chain' && R.ph === 'slide') { label = 'PUMP'; ready = !R.pumped && !R.pmiss && Math.abs((R.k || 0) - 0.5) < 0.15; }
      else if (R.pl) { const o = plOffer(R); if (o) { label = o[0]; ready = o[1]; } }   // v619 PL
      if (!label) return;
      if (!rOff || rOff.R !== R) rOff = { R, kind: 'launch', key: 'ride' + R.dev.id + R.from, d: 0, go: () => rideAct(R), icon: P === 'chain' ? 'zipl' : P === 'surf' || P === 'slide' || P === 'flap' ? 'zoom' : 'hop2', col: RC(R) };
      rOff.label = label; rOff.ready = ready; J.offer(rOff); }
    /* (a perfect ride's landing: a ring of fire, or frost, that strikes what stands round; a flawless run of the stones, the raft or the
       chute: a little health too) */
    function reward(R, e1) { const rm = RMo(), frost = I.land === 'rime', DSB = { sand: ['#FFC27A', '#FFF0C8', 'Sand burst!'], rust: ['#FF5FC4', '#FFD0F0', 'Crystal burst!'], bone: ['#7CFF6A', '#E0FFD8', 'Soul burst!'], hour: ['#E8CF8E', '#FFF6DC', 'Golden hour!'], stair: ['#C9B0FF', '#F4ECFF', 'Dream burst!'], lull: ['#9FE3E0', '#E8FFFE', 'Moonlight burst!'], floe: ['#BFF0FF', '#FFFFFF', 'Shatter burst!'], obsv: ['#78D7B2', '#E0FFF2', 'Aurora burst!'], drift: ['#CFE8F4', '#FFFFFF', 'Avalanche burst!'], hulk: ['#9CFFE0', '#FFFFFF', 'Overload burst!'], cool: ['#5FF2FF', '#E8FFFF', 'Neon burst!'], core: ['#FF8A6A', '#FFF0E0', 'Thunder burst!'], tomes: ['#FFE3A0', '#FFF8E0', 'Story burst!'], silv: ['#E4EAFF', '#FFFFFF', 'Silver burst!'], candy: ['#FFC8E4', '#FFF4FA', 'Sugar burst!'], ashm: ['#E2EEFF', '#FFFFFF', 'Moondust burst!'], geod: ['#B9A6FF', '#F0EAFF', 'Gravity burst!'], marb: ['#FFE08A', '#FFF8E0', 'Lantern burst!'], clst: ['#EDE3C8', '#FFFFFF', 'Calcite burst!'], calc: ['#C9C5EC', '#F4F2FF', 'Veil burst!'], sanc: ['#E8A090', '#FFE8E0', 'Ember burst!'], gshr: ['#FFFFFF', '#E8E8EE', 'Colour burst!'], prsm: ['#7FE0E8', '#FFFFFF', 'Prism burst!'], hued: ['#C9A6FF', '#FFF0FF', 'Starfall burst!'] }[I.land], col = DSB ? DSB[0] : frost ? '#CFF0FF' : '#FF8A3C', col2 = DSB ? DSB[1] : frost ? '#FFFFFF' : '#FFE08A';   /* v509 DS */
      try { const ST = X.ST ? X.ST() : null, atk = ST && ST.atk ? ST.atk : 20, n = X.hitArea ? X.hitArea(e1.x, e1.y, 2.6, atk * 2.4, { src: 'isle', noProxy: true }) : 0; if (n) say(e1.x, e1.y - 1.6, DSB ? DSB[2] : frost ? 'Frost burst!' : 'Fire burst!', col, 15); } catch (e) {}
      if (R.flaw) { try { const ST = X.ST ? X.ST() : null; if (ST && X.heal) X.heal(ST.hp * 0.06); } catch (e) {} say(e1.x, e1.y - 2.1, tx(R, 'flaw') || { stones: 'PERFECT RUN!', surf: 'FLAWLESS SURF!', slide: 'ICE COLD!', bounce: 'MOON BOUNCE!', flap: 'ALL THE STARS!', djump: 'SKY HIGH!' }[R.play] || 'PERFECT!', RC(R) || col, 17); }
      if (R.pl === 'bjump' && R.flaw) { try { const ST = X.ST ? X.ST() : null; if (ST && X.heal) X.heal(ST.hp * PL3.bjump.heal); const atk = ST && ST.atk ? ST.atk : 20; if (X.hitArea) X.hitArea(e1.x, e1.y, 4.2, atk * 3, { src: 'isle', noProxy: true }); } catch (e) {} if (!api.art) { X.ring(e1.x, e1.y, 0.5, 4.2, 0.55, '#FFF0B8', 0.35); if (!LOW()) X.sparks(e1.x, e1.y - 0.4, '#FFE08A', 30, 11); } if (!rm) X.shake(8, 0.3); sfx('note', 784, 0.4, 'square', 0.06, 1568); }   /* v621 FR: SPRING JUMP's FULL MOON: a wider shockwave of moonlight and more health */
      sfx('crack'); if (!rm) X.shake(5, 0.2); if (!api.art) { X.ring(e1.x, e1.y, 0.4, 2.6, 0.4, col, 0.3); if (!LOW()) { X.sparks(e1.x, e1.y - 0.3, col, 20, 8); X.sparks(e1.x, e1.y - 0.3, col2, 8, 5); } }
      ev(R.dev, 'burst', R.from === 'a' ? 'b' : 'a'); }
    function padTick(d, dt) { const s = d.st; if (d.kind !== 'launch') return; s.land = Math.max(0, (s.land || 0) - dt * 2.5);
      for (const side of ['a', 'b']) { const e = d[side], dd = Math.hypot(me.x - e.x, me.y - e.y);
        if (!e.arm) { e.ch = 0; continue; }
        if (!jb() && !S.ride && !me.dead && !g.won && !me.dodge && !g.exitIn && dd < LAU.r) { e.ch += dt; s.mode = 'charge'; s.at = side; s.charge = clamp01(e.ch / LAU.charge); if (e.ch - dt <= 0) { ev(d, 'charge', side); sfx('note', 330, 0.4, 'sawtooth', 0.04, 660); } if (e.ch >= LAU.charge) launch(d, side); }
        else if (e.ch > 0) { e.ch = Math.max(0, e.ch - dt * 2); if (s.at === side && s.mode === 'charge') { s.charge = clamp01(e.ch / LAU.charge); if (e.ch <= 0) s.mode = 'idle'; } } } }
    function endRide(R, e1) { if (R.perf) reward(R, e1); if (R.pl) { me.hopLean = 0; me.hopSq = 0; me.plOwn = 0; R.dev.st.sq = 0; }   /* v619 PL */ me.x = e1.x; me.y = e1.y; me.z = 0; me.vx = me.vy = 0; me.sq = Math.max(me.sq || 0, 0.6); S.ride = null; me.ride = null; if (e1.obj && e1.obj.use) e1.obj.used = true; e1.arm = false; S.lastIsle = e1.isle; }   // (v490 WC: e1.arm: the end just arrived at offers nothing until the pet steps off)
    /* ---- v490 WC: the zooming machine (the Crypt): a leap into the gate ring, a shot along the violet rail, a pop out of the far ring ---- */
    function zoom(d, side, direct) { const p = d[side], q = d[side === 'a' ? 'b' : 'a'];
      me.dodge = me.dash = me.leap = me.push = me.spin = me.beam = null; me.vx = me.vy = 0;
      const jl = d.g === 'jelly', wh = d.g === 'whirl', ct = d.g === 'cart', kt = d.g === 'glide', sf = d.pg === 'surf', sl = d.pg === 'slide', sd = d.g === 'seed' || jl || wh || ct || kt || sf || sl, dur = sf ? Math.min(3.4, 0.9 + d.len / 5.5) : sl ? Math.min(2.9, 0.8 + d.len / 7) : jl ? Math.min(3.2, 0.7 + d.len / 5.5) : wh ? Math.min(2.8, 0.9 + d.len / 6.5) : ct ? Math.min(2.3, 0.55 + d.len / 8.5) : sd ? Math.min(3.6, 0.6 + d.len / 5) : Math.max(ZOOM.dMin, Math.min(ZOOM.dMax, d.len / ZOOM.vTop + 0.15));   // v502 EO: the dandelion drift: a slow glide
      S.ride = { kind: 'zoom', dev: d, from: side, ph: 'enter', t: 0, u: 0, x: me.x, y: me.y, z: 0, x0: me.x, y0: me.y, hang: 0, sway: 0, spd: 0, stretch: 0, dur, dir: Math.atan2(q.y - p.y, q.x - p.x), p, q, en: sd ? (ct ? 0.4 : 0.5) : ZOOM.enter, ex: sd ? 0.5 : ZOOM.exit, seed: d.g === 'seed', glide: sd, jelly: jl, whirl: wh, cart: ct, kite: kt, surf: sf, slide: sl };
      if (sf || sl) { const n = d.len >= 14 ? 3 : 2, L = []; for (let j = 0; j < n; j++) L.push({ u: 0.24 + 0.58 * (n === 1 ? 0.5 : j / (n - 1)) + (Math.random() - 0.5) * 0.06, st: 0 }); Object.assign(S.ride, sf ? { play: 'surf', bub: L, hop: 0, hopCd: 0, slow: 0 } : { play: 'slide', rings: L, boost: 0, bcd: 0 }); if (sf) { sfx('note', 110, 0.4, 'sine', 0.04, 82); } else { sfx('whoosh'); sfx('note', 988, 0.2, 'sine', 0.03, 1319); } }   // v508 RZ: the magma bubbles in the raft's way, the frost rings down the chute   // v505 BF: the whirlpool, the ore cart and the storm kite glide too (each its own way)
      if (wh) { sfx('whoosh'); sfx('note', 196, 0.7, 'sine', 0.05, 98); } else if (ct) { sfx('kick'); sfx('note', 147, 0.3, 'square', 0.04, 220); } else if (kt) sfx('whoosh');   // v503 EO: the jelly-cap glides like the drift, the pet standing on it
      if (direct) Object.assign(S.ride, { ph: 'zoom', x: p.x, y: p.y, z: p.z });   // (JB's leap brought it into the ring)
      if (PLN[d.pg]) plZoom(d, side);   // v619 PL: FLAP
      me.ride = S.ride; d.st.mode = 'zoom'; d.st.at = side; d.st.u = side === 'a' ? 0 : 1; d.st['flash' + side.toUpperCase()] = 1; ev(d, 'enter', side); sfx('jump'); sfx('note', 660, 0.25, 'sawtooth', 0.05, 1320);
      if (Math.abs(q.x - p.x) > 0.3) me.face = q.x > p.x ? 1 : -1; }
    function zoomTick(R, dt) { const d = R.dev, s = d.st, fromA = R.from === 'a'; R.t += dt;
      if (R.pl && R.ph === 'zoom') { plZoomTick(R, dt); return; }   // v619 PL
      if (R.play && R.ph === 'zoom') {   // v508 RZ: the raft lurches after a splash; the chute's boost speeds it
        if (R.play === 'surf') { R.hop = Math.max(0, R.hop - dt); R.hopCd = Math.max(0, R.hopCd - dt); if (R.slow > 0) { R.slow = Math.max(0, R.slow - dt); R.t -= dt * 0.45; } }
        else { R.bcd = Math.max(0, R.bcd - dt); if (R.boost > 0) { R.boost = Math.max(0, R.boost - dt); R.t += dt * 0.7; } } }
      if (R.ph === 'enter') { const k = clamp01(R.t / (R.en || ZOOM.enter)), kk = sm(k), z0 = (fromA ? d.a : d.b).z; R.x = lerpN(R.x0, R.p.x, kk); R.y = lerpN(R.y0, R.p.y, kk); R.z = z0 * kk + Math.sin(k * Math.PI) * 0.5; R.u = 0;
        if (k >= 1) { R.ph = 'zoom'; R.t = 0; ev(d, 'zoom', R.from); if (R.glide) { sfx('whoosh'); sfx('note', 784, 0.6, 'sine', 0.04, 1175); } else { sfx('whoosh'); sfx('crack'); if (!RMo()) X.shake(2, 0.12); } }
        return; }
      if (R.ph === 'zoom' && R.glide) {   // v502 EO: the drift: eased along, rising in a long bow over the void, bobbing and swaying under the puff
        const k = clamp01(R.t / R.dur), u = k - Math.sin(TAU * k) / TAU, U = fromA ? u : 1 - u, rm = RMo(), bw = 4 * u * (1 - u), px = -Math.sin(R.dir), py = Math.cos(R.dir), wob = rm ? 0 : 0.35 * Math.sin(R.t * 1.6) * bw;
        R.spd = d.len / R.dur * (1 - Math.cos(TAU * k)); R.stretch = 0; R.u = u; R.x = lerpN(d.a.x, d.b.x, U) + px * wob; R.y = lerpN(d.a.y, d.b.y, U) + py * wob; R.z = lerpN(d.a.z, d.b.z, U) + (R.jelly ? 0.45 : 1.0) * bw + (rm ? 0 : R.jelly ? 0.2 * Math.max(0, Math.sin(R.t * 4.2)) : 0.12 * Math.sin(R.t * 3.1)); R.sway = rm ? 0 : (R.jelly ? 0.07 : 0.16) * Math.sin(R.t * 2.2); s.u = U; s.v = R.spd * (fromA ? 1 : -1);
        /* v505 BF: the whirlpool: the current swings the pet round and round as it carries it, low in the water; the ore cart: along its rail
           with a small hump, rattling; the kite: high and swaying */
        if (R.whirl) { const sp = rm ? 0 : 0.55 * Math.min(1, bw * 2.2), an = R.t * 10; R.x = lerpN(d.a.x, d.b.x, U) + Math.cos(an) * sp; R.y = lerpN(d.a.y, d.b.y, U) + Math.sin(an) * sp * 0.6; R.z = lerpN(d.a.z, d.b.z, U) + 0.25 * bw + (rm ? 0 : 0.06 * Math.sin(R.t * 7)); R.sway = rm ? 0 : 0.35 * Math.sin(an); if (!rm && Math.floor(R.t * 6) !== Math.floor((R.t - dt) * 6)) sfx('note', 120 + 60 * Math.random(), 0.12, 'sine', 0.03, 80); }
        if (R.cart) { R.x = lerpN(d.a.x, d.b.x, U); R.y = lerpN(d.a.y, d.b.y, U); const P = zoomPt(d, U); R.z = P.z + (rm ? 0 : 0.03 * Math.sin(R.t * 47) + 0.02 * Math.sin(R.t * 31)); R.sway = rm ? 0 : 0.05 * Math.sin(R.t * 23); if (!rm && Math.floor(R.t * 8) !== Math.floor((R.t - dt) * 8)) sfx('kick'); }
        if (R.kite) R.sway = rm ? 0 : 0.22 * Math.sin(R.t * 1.7);
        if (R.surf) { R.du = dt > 0 ? (u - (R.u0 != null ? R.u0 : u)) / dt : 0; R.u0 = u; R.x = lerpN(d.a.x, d.b.x, U); R.y = lerpN(d.a.y, d.b.y, U); const hz = R.hop > 0 ? Math.sin(Math.PI * (1 - R.hop / 0.5)) : 0; R.z = lerpN(d.a.z, d.b.z, U) + (rm ? 0 : 0.05 * Math.sin(R.t * 5)) + 0.85 * hz; R.sway = rm ? 0 : 0.08 * Math.sin(R.t * 3.3);   /* v508 RZ: the raft on the lava, the pet's hop off it */
          for (const b of R.bub) if (!b.st && u >= b.u) { if (R.hop > 0.06) { b.st = 1; say(R.x, R.y - R.z - 1.1, tx(R, 'dodge') || 'Dodged!', RC(R), 14); sfx('note', 660, 0.1, 'sine', 0.05, 990); } else { b.st = 2; R.slow = 0.5; say(R.x, R.y - 1.0, tx(R, 'hit') || 'Splash!', R.dev.g === 'coffin' ? '#7CFF6A' : R.dev.g === 'worm' ? '#E8B060' : '#FF7A4A', 13); sfx('crack'); if (!rm) X.shake(2, 0.12); if (!api.art && !LOW()) X.sparks(R.x, R.y, '#FF7A3A', 12, 6); } ev(d, b.st === 1 ? 'dodge' : 'pop', R.from); } }
        if (R.slide) { R.x = lerpN(d.a.x, d.b.x, U); R.y = lerpN(d.a.y, d.b.y, U); const P = zoomPt(d, U); R.z = P.z; R.sway = rm ? 0 : 0.04 * Math.sin(R.t * 17) + (R.boost > 0 ? 0.08 : 0);
          /* v515 SK (the user: "With the bones I think the pets should skip over the spines would be more fun"): on the floating spine the
             pet skips along it, vertebra to vertebra, in quick little arcs (about one a tile and a half), each landing a soft click */
          if (d.g === 'wyrm' && !rm) { const nH = Math.max(3, Math.round(d.len / 1.5)), ph = u * nH, f = ph - Math.floor(ph), edge = Math.min(1, u * 9, (1 - u) * 9); R.z += 0.55 * edge * Math.sin(f * Math.PI); R.sway = 0.1 * edge * Math.cos(f * Math.PI) + (R.boost > 0 ? 0.08 : 0);
            if (R.skip !== Math.floor(ph)) { if (R.skip != null && edge > 0.5) sfx('note', 523 + 90 * (Math.floor(ph) % 3), 0.06, 'triangle', 0.035, 784); R.skip = Math.floor(ph); } } }
        if (k >= 1) { if (R.play === 'surf' && R.bub.every(b => b.st === 1)) { R.perf = true; R.flaw = true; } if (R.play === 'slide' && R.rings.every(r => r.st === 1)) { R.perf = true; R.flaw = true; } R.ph = 'exit'; R.t = 0; R.sway = 0; s.mode = 'exit'; s.v = 0; s['flash' + (fromA ? 'B' : 'A')] = 1; ev(d, 'arrive', fromA ? 'b' : 'a'); sfx('note', 523, 0.2, 'sine', 0.05, 392); }
        return; }
      if (R.ph === 'zoom') { const k = clamp01(R.t / R.dur), u = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k), U = fromA ? u : 1 - u, P = zoomPt(d, U);   // (eased in and out: the shot itself is ~2-3x a sprint at its middle)
        R.spd = d.len / R.dur * 2 * (k < 0.5 ? 2 * k : 2 * (1 - k)); R.stretch = RMo() ? 0.3 * clamp01(R.spd / ZOOM.vTop) : clamp01(R.spd / ZOOM.vTop); R.u = u; R.x = P.x; R.y = P.y; R.z = P.z; s.u = U; s.v = R.spd * (fromA ? 1 : -1);
        if (!api.art && !LOW() && Math.random() < dt * 40) X.part({ kind: 'spark', x: R.x, y: R.y - R.z - 0.3, vx: -Math.cos(R.dir) * 3, vy: -Math.sin(R.dir) * 3, life: 0.3, max: 0.3, size: 2.5, color: '#C9A6FF' });
        if (k >= 1) { R.ph = 'exit'; R.t = 0; R.stretch = 0; s.mode = 'exit'; s.v = 0; s['flash' + (fromA ? 'B' : 'A')] = 1; ev(d, 'arrive', fromA ? 'b' : 'a'); sfx('crack'); sfx('thud'); }
        return; }
      const k = clamp01(R.t / (R.ex || ZOOM.exit)), z1 = (fromA ? d.b : d.a).z; R.x = R.q.x; R.y = R.q.y; R.z = z1 * (1 - sm(k)) + Math.sin(k * Math.PI) * 0.35; R.u = 1;
      if (k >= 1) { s.mode = 'idle'; me.sq = 1; endRide(R, R.q); } }
    function zoomStTick(d, dt) { if (d.kind !== 'zoom') return; const s = d.st; s.flashA = Math.max(0, s.flashA - dt * 2.2); s.flashB = Math.max(0, s.flashB - dt * 2.2); }
    /* ---- v490 WC: boarding through the Jump button (the user: "the jump button will switch to super jump ... same with zip lining"):
       the pet touching an end's boarding spot offers that device to the button each frame; pressing it boards (the leap onto the pad,
       up to the trolley, into the ring). Without the button (an older build of the game) the old stand-still boarding stays ---- */
    const BOARD_R = 0.9;
    function touching() { if (S.ride || me.dead || g.won || g.exitIn) return null; let best = null, bd = BOARD_R;
      if (me.jump) return null;   // (mid-leap: the leap is on its way to a device already)
      for (const d of I.devs) { if (d.kind === 'bridge') continue; for (const side of ['a', 'b']) { const e = d[side]; if (!e.arm) continue; const dd = Math.hypot(me.x - e.x, me.y - e.y); if (dd < bd) { bd = dd; best = { d, side, e, dist: dd }; } } }
      return best; }
    // (with JB's JUMP.leap the boarding is the button's own leap: onto the pad, up to the trolley's grip, into the ring; the ride starts
    // as it lands. Without it, the rides' own board / hop / enter phases)
    function boardEnd(d, side) { if (S.ride || me.dead || g.won || me.jump) return false; if (SWG(d.g) && d.st.mode !== 'ride') { d.st.mode = 'park'; d.st.u = dockU(side); }   /* v500 EO */ const e = d[side], J = jb(), L = J && J.leap && J.live; e.ch = 0;   /* (the leap only once the game has bound it: JUMP.live) */
      if (d.kind === 'zip') { if (!(d.st.mode === 'park' && Math.abs(d.st.u - dockU(side)) < 1e-3)) { call(d, side); S.pend = { d, side }; return true; }
        S.pend = null; if (!L || !J.leap(e.tx, e.ty, { dur: ZIP.board, h: 0.5, z1: e.z - ZIP.hang, done: () => board(d, side, true) })) { board(d, side); return true; } ev(d, 'leap', side); return true; }   /* (a leap the game refuses now: the ride's own boarding instead: a press always boards) */
      if (d.kind === 'launch') { if (!L || !J.leap(e.x, e.y, { dur: 0.34, h: 1.0, done: () => launch(d, side) })) { hopLaunch(d, side); return true; } d.st.mode = 'charge'; d.st.at = side; d.st.charge = 1; ev(d, 'charge', side); return true; }
      if (d.kind === 'zoom') { if (!L || !J.leap(e.x, e.y, { dur: ZOOM.enter, h: 0.6, z1: e.z, done: () => zoom(d, side, true) })) { zoom(d, side); return true; } ev(d, 'leap', side); return true; }
      return false; }
    // (the launcher boarded by the button: a hop onto the pad's centre, the coil's charge over the hop, then the throw)
    function hopLaunch(d, side) { const p = d[side]; me.dodge = me.dash = me.leap = me.push = me.spin = me.beam = null; me.vx = me.vy = 0;
      S.ride = { kind: 'launch', dev: d, from: side, ph: 'hop', t: 0, u: 0, x: me.x, y: me.y, z: 0, x0: me.x, y0: me.y, hang: 0, sway: 0, spd: 0, p, q: d[side === 'a' ? 'b' : 'a'] };
      me.ride = S.ride; d.st.mode = 'charge'; d.st.at = side; d.st.charge = 0; ev(d, 'charge', side); sfx('jump'); }
    /* ================= v619 PL: THREE MORE PLAYS (the user, 2026-12-21: "I want the transitional devices to be fun and interactive,
       like a ride where player can jump, fly, hop, or double jump higher, the more interactive the better"). Kept apart from the seven
       above; like them a miss never fails the crossing, a pet left alone is carried over all the same, and the pet takes no damage
       and no orders while it rides.
       BOUNCE (d.pg 'bounce', a launch kind: crbnc, dome, shbnc, lid): the pet lands on a springy pad and bounces on it three times; a
         press timed as it comes down (the last 40% of a bounce, or the 0.09 s it is on the pad) springs the next bounce higher
         (0.9, 1.8, 2.8 tiles), a miss sets it back to the lowest; after the third landing the pad flings it in a tall arc to the
         far pad (higher for each good press in a row). Three in a row: the MOON JUMP (1.32x the arc, two flips, a burst where it lands,
         a little health)
       FLAP (d.pg 'flap', a zoom kind: gbub, lantfly, banfly, veil): the pet takes off from its perch and flies the route to the far
         one; it sinks gently, each press flaps it up (a beat of light wings); three to five stars hang along the way at different
         heights: flying through one scores it (its cheer, a chime a step higher, a sparkle); all of them is the perfect. The route's
         end is fixed: it always arrives
       JUMP (d.pg 'djump', a launch kind: gring, fjet, plift, gaze): thrown up in an arc; as it nears the top a glowing ring shows higher
         up: pressing near the top (0.2 s either side of it) is a double jump up through it (a flip, a burst, a higher arc); on the
         longer crossings (15 tiles and more) a second ring shows over the second arc: a triple. A press too early fizzles the ring;
         no press: it lands as an ordinary throw. Every ring taken is the perfect
       FOR THE RIDE PAINTERS (20zzk3e draws a plain look of all three in its "v619 PL" block; a ride's own look plugs in through
       STORM_ISLES_GL.XR, see there). The device: d.col (its colour, BCOL), d.st.sq (BOUNCE: the pad's squash, 0..1+, set while the
       pet is on it, falling back after), d.st.at (the end ridden from), d.st.mode ('bnc' bouncing | 'fly' | 'land' | 'idle' | for FLAP
       the zoom's modes), d.st.pfx (ten bursts the painter draws round the device after the ride too: { x, y, z, k: 1 a ring on a pad,
       2 a star's / a ring's pop, 3 a flap's puff of air, 4 a double jump's kick, big, t0: g.t when it went off }), d.st.ev (the usual
       events: 'bnc' the pet on the pad, 'hop' each landing on it, 'launch' the fling / the throw, 'land', 'dj' a double jump, 'star' a
       star taken; FLAP: 'enter' / 'zoom' / 'arrive' as every zoom). The ride (me.ride, R.pl = R.play = the play's name, R.col, R.p /
       R.q the pads, R.tr a Float32Array of its last 16 points (x, y, z) from R.trI, R.trN of them):
         BOUNCE  R.ph 'bnc' (on the pad: R.j the bounce 0..2, R.c true while it touches the pad, R.bk 1 high .. 0 landing, R.win the
                 window open, R.ok / R.miss the three landings' presses, R.combo, R.Hf the fling's height as it stands), then 'fly'
                 (R.u, R.H, R.spins), 'land'
         FLAP    R.ph 'enter' / 'zoom' / 'exit'; in 'zoom' R.u 0..1 along the route (U = R.from === 'a' ? u : 1 - u), R.h over the
                 route, R.vh, R.fp the last flap's beat 1..0, R.stars [{ u, x, y, z, st: 0 waiting | 1 taken | 2 passed, t }],
                 R.got / R.n
         JUMP    R.ph 'fly' then 'land'; R.rings [{ x, y, z, st: 0 to come | 1 taken | 2 missed | 3 jumped for, not reached yet,
                 show 0..1, open (the window), t }], R.k the ring now, R.djT the last double jump's time (g.t) ================= */
    const PLN = { bounce: 1, flap: 1, djump: 1, bjump: 1 };   // v621 FR: (bjump)
    const plCol = d => BCOL[d.g] || COLS[d.pg] || '#FFFFFF';
    const plHint = { bounce: L => 'Press ' + L + ' as you land: higher!', flap: L => 'Tap ' + L + ' to fly through the stars!', djump: L => 'Press ' + L + ' at the top: through the ring!', bjump: L => 'Press ' + L + ' as you land, then JUMP at each top!' };   // v621 FR
    const plTold = {};
    function plTune(d) { const L = d.len; d.col = plCol(d); d.st.sq = 0; d.st.pfx = []; for (let i = 0; i < 10; i++) d.st.pfx.push({ x: 0, y: 0, z: 0, k: 0, big: 0, t0: -9 });
      if (d.pg === 'bounce') d.arcH = Math.max(5.8, Math.min(8, 5.0 + L * 0.18));   // (the fling's arc; the moon jump 1.32x)
      if (d.pg === 'djump') d.arcH = Math.max(4.2, Math.min(6.2, 3.4 + L * 0.13));
      if (d.pg === 'bjump') { const J = PL3.bjump; d.arcH = Math.max(J.aMin, Math.min(J.aMax, J.a0 + L * J.aL)); } }   // v621 FR: (the fling's first arc; BOUNCE's factor on it)   // (the first jump's top: the doubles climb over it)
    const plFx = (d, x, y, z, k, big) => { const F = d.st.pfx; if (!F) return; let o = F[0]; for (const f of F) if (f.t0 < o.t0) o = f; o.x = x; o.y = y; o.z = z; o.k = k; o.big = big || 0; o.t0 = g.t; };
    const plTr = R => { const a = R.tr, i = R.trI; a[i * 3] = R.x; a[i * 3 + 1] = R.y; a[i * 3 + 2] = R.z; R.trI = (i + 1) % 16; R.trN = Math.min(16, R.trN + 1); };
    const plTell = R => { const P = R.pl; if (plTold[P]) return; plTold[P] = 1; say(R.p.x, R.p.y - 2.6, plHint[P](tx(R, 'label') || { bounce: 'BOUNCE', flap: 'FLAP', djump: 'JUMP', bjump: 'SPRING' }[P]), R.col, 13); };
    const plCommon = (R, d) => { R.pl = d.pg; R.play = d.pg; R.col = d.col || plCol(d); R.dirX = R.q.x >= R.p.x ? 1 : -1; R.tr = new Float32Array(48); R.trI = 0; R.trN = 0; me.plOwn = 1; };
    const plU = k => (1 - PL3.flap.ease) * k + PL3.flap.ease * (k - Math.sin(TAU * k) / TAU), plK = u => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (plU(m) < u) a = m; else b = m; } return (a + b) / 2; };   // (FLAP: the way along the route over the time, and back)
    const bH = (c) => (RMo() ? PL3.bounce.Hrm : PL3.bounce.H)[Math.min(2, c)], bT = h => PL3.bounce.tb0 + PL3.bounce.tbH * h;
    /* (from launch(): the pet has just come onto the pad) */
    function plLaunch(d, side) { const R = S.ride, B = PL3.bounce, rm = RMo(); plCommon(R, d); me.ride = R; d.st.at = side; d.st.charge = 0; R.p.ch = 0; if (Math.abs(R.q.x - R.p.x) > 0.3) me.face = R.dirX;
      if (d.pg === 'bounce' || d.pg === 'bjump') { Object.assign(R, { ph: 'bnc', j: -1, c: true, ct: 0, bt: 0, bh: bH(0), tb: bT(bH(0)), ok: [0, 0, 0], miss: [0, 0, 0], combo: 0, win: false, bk: 0, Hf: d.arcH });
        d.st.mode = 'bnc'; ev(d, 'bnc', side); sfx('note', 196, 0.12, 'sine', 0.06, 294); sfx('kick'); plFx(d, R.p.x, R.p.y, 0, 1, 0); plTell(R); return; }
      // (JUMP: thrown at once, in an arc whose top is d.arcH)
      const D = PL3.djump, H1 = rm ? Math.min(d.arcH, 2.6) : d.arcH, dur = D.dur0 + d.len * D.durL, G = 8 * H1 / (dur * dur), nr = d.len >= D.two ? 2 : 1;
      Object.assign(R, { ph: 'fly', G, rings: [], k: 0, djT: -9, nr, spins: 0, fl0: 0, flT: -9 }); for (let i = 0; i < nr; i++) R.rings.push({ x: 0, y: 0, z: 0, u: 0, st: 0, show: 0, open: false, t: -9 });
      plSeg(R, 0, 0, Math.sqrt(2 * G * H1)); plRing(R);
      d.st.mode = 'fly'; ev(d, 'launch', side); sfx('jump'); sfx('whoosh'); sfx('note', 262, 0.4, 'triangle', 0.05, 784); if (!rm) X.shake(2, 0.12); plFx(d, R.p.x, R.p.y, 0, 1, 1); plTell(R); }
    // (JUMP: a new arc from (u0, z0) going up at vz0, landing on the far pad at u = 1, z = 0)
    function plSeg(R, u0, z0, vz0) { const G = R.G, Ts = (vz0 + Math.sqrt(vz0 * vz0 + 2 * G * z0)) / G; R.sg = { t0: R.t, u0, z0, vz0, vu: (1 - u0) / Math.max(0.05, Ts), tA: vz0 / G }; }
    // (JUMP: the ring the pet would pass at the top of a double jump made at this arc's top)
    function plRing(R) { const rg = R.rings[R.k]; if (!rg || rg.st) return; const s = R.sg, G = R.G, uA = s.u0 + s.vu * s.tA, zA = s.z0 + s.vz0 * s.tA - G * s.tA * s.tA / 2; plRingAt(R, rg, uA, zA); }
    function plRingAt(R, rg, uA, zA) { const HA = R.pl === 'bjump' ? PL3.bjump.Hd : PL3.djump.Hd /* v621 FR */, G = R.G, Hd = RMo() ? 1.0 : HA[Math.min(HA.length - 1, R.k)], v = Math.sqrt(2 * G * Hd), Ts = (v + Math.sqrt(v * v + 2 * G * zA)) / G, vu = (1 - uA) / Math.max(0.05, Ts), ur = Math.min(0.97, uA + vu * v / G);
      rg.u = ur; rg.x = lerpN(R.p.x, R.q.x, ur); rg.y = lerpN(R.p.y, R.q.y, ur); rg.z = zA + Hd; rg.Hd = Hd; }
    function plLand(R) { const d = R.dev; R.ph = 'land'; R.t = 0; R.x = R.q.x; R.y = R.q.y; R.z = 0; R.sway = 0; d.st.mode = 'land'; d.st.land = 1; R.q.arm = false; ev(d, 'land', R.from === 'a' ? 'b' : 'a'); me.sq = 1; me.hopLean = 0; me.hopSq = 0.5; sfx('stomp'); sfx('thud'); if (!RMo()) X.shake(R.perf ? 6 : 4, 0.2); plFx(d, R.q.x, R.q.y, 0, 1, R.perf ? 1 : 0); }
    function plTick(R, dt) { const d = R.dev, rm = RMo(), B = PL3.bounce;
      if (R.ph === 'bnc') { R.x = R.p.x; R.y = R.p.y;
        if (R.c) { R.ct += dt; const k = clamp01(R.ct / B.tc); R.z = rm ? 0 : -(R.pl === 'bjump' ? 0.16 : 0.07) * Math.sin(Math.PI * k);   /* v621 FR: (the spring machine's platen gives deeper) */ me.hopSq = (rm ? 0.25 : 0.55) * Math.sin(Math.PI * k); d.st.sq = Math.sin(Math.PI * k) * (0.55 + 0.25 * R.combo); R.bk = 0;
          R.win = R.j >= 0 && !R.ok[R.j] && !R.miss[R.j];
          if (k >= 1) { R.c = false; R.bt = 0;
            if (R.j >= 0) { const hit = !!R.ok[R.j] && !R.miss[R.j]; R.combo = hit ? R.combo + 1 : 0;
              if (hit) { const W = tx(R, 'W') || ['Boing!', 'Higher!', 'Higher still!']; say(R.x, R.y - 1.4 - bH(R.combo) * 0.5, W[Math.min(W.length - 1, R.combo - 1)] + (R.combo > 1 ? ' x' + R.combo : ''), R.col, 13 + 2 * R.combo); sfx('note', 392 + 130 * R.combo, 0.14, 'triangle', 0.07, 784 + 196 * R.combo); plFx(d, R.p.x, R.p.y, 0, 1, R.combo >= 2 ? 1 : 0); if (!rm) X.shake(1 + R.combo, 0.1); }
              else sfx('note', 175, 0.1, 'sine', 0.04, 147); }
            R.Hf = d.arcH * (R.combo >= B.n ? B.moon : 0.9 + 0.08 * R.combo);
            if (R.j >= B.n - 1) { plFling(R); return; }
            R.j++; R.bh = bH(R.combo); R.tb = bT(R.bh); sfx('note', 262 + 60 * R.combo, 0.16, 'sine', 0.05, 392 + 90 * R.combo); }
          return; }
        R.bt += dt; const v = clamp01(R.bt / R.tb); R.z = R.bh * 4 * v * (1 - v); R.bk = 1 - v; R.win = v >= B.win && !R.ok[R.j] && !R.miss[R.j]; d.st.sq = Math.max(0, (d.st.sq || 0) - dt * 6);
        me.hopSq = rm ? 0 : v < 0.22 ? -0.32 * (1 - v / 0.22) : v > 0.8 ? -0.14 * (v - 0.8) / 0.2 : 0; R.sway = rm ? 0 : 0.06 * Math.sin(v * Math.PI) * R.dirX;
        if (v >= 1) { R.c = true; R.ct = 0; R.z = 0; ev(d, 'hop', R.from); sfx('kick'); sfx('note', 147 + 40 * R.j, 0.1, 'sine', 0.06, 98); }
        return; }
      if (R.ph === 'fly' && R.pl === 'bounce') { const u = clamp01(R.t / R.dur); R.u = u; R.x = lerpN(R.p.x, R.q.x, u); R.y = lerpN(R.p.y, R.q.y, u); R.z = R.H * 4 * u * (1 - u); R.sway = 0; plTr(R);
        me.hopSq = u < 0.18 ? -0.34 * (1 - u / 0.18) : u > 0.85 ? -0.12 : 0; me.hopLean = rm ? 0 : R.spins ? R.dirX * TAU * R.spins * sm((u - 0.12) / 0.7) : R.dirX * 0.25 * Math.sin(u * Math.PI);
        d.st.sq = Math.max(0, (d.st.sq || 0) - dt * 4);
        if (R.perf && !api.art && !LOW() && Math.random() < dt * 30) X.sparks(R.x, R.y - R.z, R.col, 1, 3);
        if (u >= 1) plLand(R);
        return; }
      if (R.ph === 'fly') { const s = R.sg, G = R.G, tau = R.t - s.t0, u = Math.min(1, s.u0 + s.vu * tau), z = s.z0 + s.vz0 * tau - G * tau * tau / 2, W = R.pl === 'bjump' ? PL3.bjump : PL3.djump;   // JUMP (v621 FR: and SPRING JUMP's flight)
        R.u = u; R.x = lerpN(R.p.x, R.q.x, u); R.y = lerpN(R.p.y, R.q.y, u); R.z = Math.max(0, z); plTr(R);
        const vz = s.vz0 - G * tau; me.hopSq = vz > 0 ? -0.3 * clamp01(vz / 10) : 0.08 * clamp01(-vz / 10);
        const fk = clamp01((g.t - R.flT) / 0.55); me.hopLean = rm ? 0 : R.fl0 + R.dirX * TAU * sm(fk) * (R.flT > 0 ? 1 : 0) + R.dirX * 0.18 * clamp01(-vz / 12);
        for (const rg of R.rings) { if (rg.st === 3 && u >= rg.u - 1e-3) { rg.st = 1; rg.t = g.t; const DJ = tx(R, 'dj') || ['Double!', 'TRIPLE!'], i = R.rings.indexOf(rg); say(rg.x, rg.y - rg.z - 1.0, DJ[Math.min(DJ.length - 1, i)], R.col, 16 + 2 * i); sfx('note', 784 + 262 * i, 0.22, 'sine', 0.07, 1175 + 392 * i); plFx(d, rg.x, rg.y, rg.z, 2, 1); ev(d, 'star', R.from); }
          if (rg.st === 2) rg.show = Math.max(0, rg.show - dt * 3); }
        const rg = R.rings[R.k]; if (rg && rg.st === 0) { const dtA = tau - s.tA; rg.open = Math.abs(dtA) <= W.win * (rm ? 1.3 : 1); rg.show = Math.min(1, Math.max(rg.show, clamp01((dtA + W.show) / 0.2))); R.win = rg.open;
          if (dtA > W.win * (rm ? 1.3 : 1)) { rg.st = 2; rg.t = g.t; rg.open = false; R.win = false; R.k = R.nr; sfx('note', 220, 0.12, 'sine', 0.03, 165); } }
        else R.win = false;
        if (z <= 0 && tau > 0.05 || u >= 1) { if (R.rings.every(r => r.st === 1)) { R.perf = true; R.flaw = R.pl !== 'bjump' || R.bjC >= PL3.bounce.n; /* v621 FR: (SPRING JUMP: FULL MOON only after a perfect wind) */ } plLand(R); }
        return; } }
    /* ================= v621 FR: SPRING JUMP (d.pg 'bjump', a launch kind: mspring, the Moon Castle's spring machine; the user,
       2026-12-22, of the moon boat: "change it to something else. Perhaps a jumping machine but very interactive"). BOUNCE and JUMP
       played one after the other, their code shared: the pet bounces three times on the machine's sprung platen, a press timed as it
       comes down winding the spring (R.combo, as BOUNCE); after the third landing the spring flings it in JUMP's arc (its top the
       device's d.arcH times BOUNCE's factor: higher the better it was wound, a flip from two in a row) with rings over it to double
       and triple jump through; a perfect wind (three in a row) adds a third, gold ring: all three taken is the FULL MOON (a bigger
       burst where it lands, 8% more health on top of the flawless 6%). Rings taken without a perfect wind: the perfect's burst. No
       press: two plain bounces and the arc, always arriving. R: BOUNCE's fields on the pad, then JUMP's (R.rings, R.k, R.sg, R.G),
       R.bjC the wind (the presses in a row, 0..3); the play's name stays 'bjump' (R.pl) ================= */
    const plP = R => R.pl === 'bjump' ? (R.ph === 'bnc' ? 'bounce' : 'djump') : R.pl;
    function bjFling(R) { const d = R.dev, D = PL3.bjump, rm = RMo(), c = R.combo, full = c >= PL3.bounce.n, H1 = rm ? Math.min(R.Hf, 3.2) : R.Hf, dur = D.dur0 + d.len * D.durL, G = 8 * H1 / (dur * dur), nr = full ? 3 : 2;
      Object.assign(R, { ph: 'fly', t: 0, u: 0, c: false, win: false, G, rings: [], k: 0, djT: -9, nr, spins: 0, fl0: 0, flT: c >= 2 ? g.t : -9, bjC: c });
      for (let i = 0; i < nr; i++) R.rings.push({ x: 0, y: 0, z: 0, u: 0, st: 0, show: 0, open: false, t: -9, gold: i === 2 });
      plSeg(R, 0, 0, Math.sqrt(2 * G * H1)); plRing(R);
      d.st.mode = 'fly'; d.st.sq = 1.2; ev(d, 'launch', R.from); sfx('jump'); sfx('whoosh'); sfx('kick'); sfx('note', 196 + 66 * c, 0.5, 'triangle', 0.06, 784 + 130 * c);
      if (full) { sfx('note', 523, 0.3, 'square', 0.06, 1047); say(R.p.x, R.p.y - 2.2, tx(R, 'perf') || 'MOON SPRING!', R.col, 19); if (!rm) X.shake(6, 0.25); plFx(d, R.p.x, R.p.y, 0, 1, 1); }
      else { say(R.p.x, R.p.y - 1.8, tx(R, 'go') || 'Sproing!', '#FFF0E0', 14 + c); if (!rm) X.shake(3 + c, 0.15); plFx(d, R.p.x, R.p.y, 0, 1, 0); }
      if (!api.art) { X.ring(R.p.x, R.p.y, 0.3, full ? 2.6 : 1.8, 0.35, R.col, 0.25); if (!LOW()) X.sparks(R.p.x, R.p.y, R.col, full ? 24 : 10, full ? 9 : 6); } }
    function plFling(R) { if (R.pl === 'bjump') { bjFling(R); return; }   /* v621 FR */ const d = R.dev, B = PL3.bounce, rm = RMo(), perf = R.combo >= B.n; R.ph = 'fly'; R.t = 0; R.u = 0; R.c = false; R.win = false;
      R.H = rm ? Math.min(R.Hf, 4.2) : R.Hf; R.dur = (B.dur0 + d.len * B.durL) * (perf ? B.moonT : 1); R.spins = perf ? 2 : R.combo >= 2 ? 1 : 0;
      d.st.mode = 'fly'; d.st.sq = 1.2; ev(d, 'launch', R.from); sfx('jump'); sfx('whoosh'); sfx('note', 220, 0.5, 'triangle', 0.06, 880);
      if (perf) { R.perf = true; R.flaw = true; sfx('note', 523, 0.3, 'square', 0.06, 1047); say(R.p.x, R.p.y - 2.2, tx(R, 'perf') || 'MOON JUMP!', R.col, 19); if (!rm) X.shake(6, 0.25); plFx(d, R.p.x, R.p.y, 0, 1, 1); }
      else { say(R.p.x, R.p.y - 1.8, tx(R, 'go') || 'Up!', '#FFF0E0', 14); if (!rm) X.shake(3, 0.15); plFx(d, R.p.x, R.p.y, 0, 1, 0); }
      if (!api.art) { X.ring(R.p.x, R.p.y, 0.3, perf ? 2.6 : 1.8, 0.35, R.col, 0.25); if (!LOW()) X.sparks(R.p.x, R.p.y, R.col, perf ? 24 : 10, perf ? 9 : 6); } }
    /* (from zoom(): FLAP's flight set up; its 'enter' and 'exit' are the zoom's own) */
    function plZoom(d, side) { const R = S.ride, F = PL3.flap, rm = RMo(); plCommon(R, d);
      Object.assign(R, { glide: false, en: F.en, ex: F.ex, dur: Math.max(F.dMin, Math.min(F.dMax, F.dur0 + d.len * F.durL)), h: F.h0, vh: F.vh0, fp: 0, fcd: 0, wp: 0, got: 0, stars: [] });
      /* (the stars: three to five along the middle of the way, each as high or low as the time since the one before lets a pet reach:
         up to 1.1 tiles higher by flapping, or down as far as it sinks in that time) */
      const n = Math.max(3, Math.min(5, Math.round(d.len / 5.5))), fromA = side === 'a'; R.n = n; let h = 1.9 + 0.4 * Math.random(), k0 = 0;
      for (let i = 0; i < n; i++) { const u = 0.2 + 0.6 * (n === 1 ? 0.5 : i / (n - 1)) + (Math.random() - 0.5) * 0.04, U = fromA ? u : 1 - u, k = plK(u), dT = (k - k0) * R.dur; k0 = k;
        if (i) { const up = Math.min(1.1, 1.5 * dT), dn = Math.min(0.85, 0.42 * F.g * dT * dT), go = h < 1.4 ? 1 : h > 2.5 ? -1 : i % 2 ? -1 : 1; h = go > 0 ? Math.min(2.8, h + up * (0.55 + 0.45 * Math.random())) : Math.max(1.0, h - dn * (0.55 + 0.45 * Math.random())); }
        const hh = rm ? 0.6 + 0.6 * h / 2.8 : h; R.stars.push({ u, x: lerpN(d.a.x, d.b.x, U), y: lerpN(d.a.y, d.b.y, U), z: lerpN(d.a.z, d.b.z, U) + hh, st: 0, t: -9 }); }
      d.st.sq = 0; plTell(R); }
    function plZoomTick(R, dt) { const d = R.dev, s = d.st, F = PL3.flap, rm = RMo(), fromA = R.from === 'a';
      const k = clamp01(R.t / R.dur), u = plU(k), U = fromA ? u : 1 - u, base = lerpN(d.a.z, d.b.z, U), env = sm(k / 0.12) * (1 - sm((k - 0.82) / 0.18));
      R.vh = Math.max(-4.2, R.vh - F.g * dt); R.h += R.vh * dt; if (R.h < 0) { R.h = 0; R.vh = Math.max(0, R.vh); } if (R.h > F.Hmax) { R.h = F.Hmax; R.vh = Math.min(0, R.vh); }
      R.fp = Math.max(0, R.fp - dt * 3.2); R.fcd = Math.max(0, R.fcd - dt); R.wp += dt * (rm ? 0 : 5 + 14 * R.fp);
      R.u = u; R.x = lerpN(d.a.x, d.b.x, U); R.y = lerpN(d.a.y, d.b.y, U); R.z = base + R.h * env + (rm ? 0 : 0.05 * Math.sin(R.t * 7) * env); R.spd = d.len / R.dur; s.u = U; s.v = R.spd * (fromA ? 1 : -1); plTr(R);
      me.hopSq = rm ? 0 : -0.22 * R.fp + (R.h <= 0.01 ? 0.12 : 0); me.hopLean = rm ? 0 : -R.dirX * Math.max(-0.3, Math.min(0.3, R.vh * 0.06)); R.sway = 0;
      for (const st of R.stars) if (!st.st && u >= st.u) { if (Math.abs(R.z - st.z) < F.rad * (rm ? 1.3 : 1)) { st.st = 1; st.t = g.t; R.got++; const W = tx(R, 'W') || ['Star!', 'Nice!', 'Great!', 'Superb!', 'Stellar!']; say(st.x, st.y - st.z - 0.9, W[Math.min(W.length - 1, R.got - 1)] + ' ' + R.got + '/' + R.n, R.col, 13 + R.got); sfx('note', 523 * Math.pow(1.122, R.got), 0.16, 'sine', 0.07, 1047 * Math.pow(1.122, R.got)); plFx(d, st.x, st.y, st.z, 2, R.got === R.n ? 1 : 0); ev(d, 'star', R.from); if (!api.art && !LOW()) X.sparks(st.x, st.y - st.z, R.col, 10, 5); }
        else { st.st = 2; st.t = g.t; } }
      if (k >= 1) { if (R.got >= R.n) { R.perf = true; R.flaw = true; } R.ph = 'exit'; R.t = 0; R.sway = 0; me.hopLean = 0; s.mode = 'exit'; s.v = 0; s['flash' + (fromA ? 'B' : 'A')] = 1; ev(d, 'arrive', fromA ? 'b' : 'a'); sfx('note', 523, 0.2, 'sine', 0.05, 392); } }
    /* (the press while riding one of the three) */
    function plAct(R) { const d = R.dev, B = PL3.bounce, rm = RMo(), P = plP(R);   // v621 FR: (P: SPRING JUMP plays as BOUNCE on the pad, as JUMP in the air)
      if (P === 'bounce') { if (R.ph !== 'bnc') return false; const j = R.j; if (j < 0) return true;   // (the first touch of the pad: nothing to time yet)
        if (R.ok[j] || R.miss[j]) return true; const v = R.c ? 1 : clamp01(R.bt / R.tb);
        if (R.c || v >= B.win) { R.ok[j] = 1; sfx('note', 660, 0.06, 'sine', 0.05, 990); } else { R.miss[j] = 1; sfx('note', 196, 0.06, 'sine', 0.04, 165); }
        return true; }
      if (R.pl === 'flap') { if (R.ph !== 'zoom') return R.ph === 'enter'; if (R.fcd > 0) return true; R.fcd = PL3.flap.cd; R.vh = Math.max(R.vh, PL3.flap.V * (rm ? 0.8 : 1)); R.fp = 1; sfx('note', 330 + 40 * Math.min(4, R.got), 0.07, 'triangle', 0.05, 494); sfx('whoosh'); plFx(d, R.x, R.y, R.z, 3, 0); return true; }
      if (P === 'djump') { if (R.ph !== 'fly') return false; const rg = R.rings[R.k]; if (!rg || rg.st !== 0 || rg.show <= 0.02) return true;
        if (!rg.open) { rg.st = 2; rg.t = g.t; R.k = R.nr; R.win = false; say(R.x, R.y - R.z - 1.0, 'Too soon!', '#E8E4F0', 12); sfx('note', 175, 0.1, 'sine', 0.04, 131); return true; }
        const s = R.sg, tau = R.t - s.t0, u = Math.min(1, s.u0 + s.vu * tau), z = Math.max(0.1, s.z0 + s.vz0 * tau - R.G * tau * tau / 2);
        plRingAt(R, rg, u, z); rg.st = 3; rg.open = false; plSeg(R, u, z, Math.sqrt(2 * R.G * rg.Hd)); R.k++; plRing(R); R.win = false;
        R.fl0 = me.hopLean || 0; R.flT = g.t; R.djT = g.t; ev(d, 'dj', R.from); plFx(d, R.x, R.y, R.z, 4, R.k > 1 ? 1 : 0); sfx('jump'); sfx('whoosh'); sfx('note', 523 + 196 * R.k, 0.18, 'square', 0.05, 1047 + 262 * R.k); if (!rm) X.shake(2 + R.k, 0.12);
        if (!api.art) { X.ring(R.x, R.y - R.z, 0.2, 1.4, 0.3, R.col, 0.2); if (!LOW()) X.sparks(R.x, R.y - R.z, R.col, 14, 6); }
        return true; }
      return false; }
    // (the button's word and whether a press is good now)
    function plOffer(R) { const P = plP(R), L = (R.pl === 'bjump' && R.ph !== 'bnc' && tx(R, 'label2')) || tx(R, 'label') || { bounce: 'BOUNCE', flap: 'FLAP', djump: 'JUMP', bjump: 'SPRING' }[R.pl];   // v621 FR: (P, label2)
      if (P === 'bounce') return R.ph === 'bnc' ? [L, !!R.win] : null;
      if (R.pl === 'flap') { if (R.ph !== 'zoom' && R.ph !== 'enter') return null; let nx = null; for (const st of R.stars) if (!st.st) { nx = st; break; } if (R.ph !== 'enter' && nx && R.fcd <= 0) {   // (lit when, left alone, it would pass under the next star and a flap now brings it nearer)
          const F = PL3.flap, k = clamp01(R.t / R.dur), du = ((1 - F.ease) + F.ease * (1 - Math.cos(TAU * k))) / R.dur, tt = Math.max(0, (nx.u - R.u) / Math.max(0.05, du)), fall = F.g * tt * tt / 2, zn = Math.max(R.z - R.h, R.z + R.vh * tt - fall), zf = R.z + Math.max(R.vh, F.V) * tt - fall;
          return [L, zn < nx.z - 0.4 && (Math.abs(zf - nx.z) < 0.45 || zf < nx.z - 0.4)]; }
        return [L, false]; }
      if (P === 'djump') return R.ph === 'fly' ? [L, !!R.win] : null;
      return null; }
    S.board = boardEnd; S.touching = touching;
    /* ---- the camera: on the pet in the air, a little wider for a launch ---- */
    const cam = () => { const R = S.ride; if (!R) return null; const z = ((R.pl === 'bounce' || R.pl === 'bjump') && R.ph === 'bnc' ? R.z * 0.3 : R.z) /* v619 PL: (the camera steady while it bounces on the pad) */ + (R.kind === 'zip' ? R.hang * 0.5 : 0), rm = RMo(); return { x: R.x, y: R.y - z * 0.6, k: 1, zoom: rm ? 1 : R.kind === 'launch' ? 0.8 : R.kind === 'zoom' ? (R.seed ? 0.84 : 0.86) : 0.92 }; };
    /* ---- the hint: the island clear, the way to the nearest one with monsters (or, the floor clear, to the exit's island) ---- */
    const hint = () => { if (S.ride || g.won) return null; const here = S.lastIsle; let l = null;
      if (self.done) { if (here === I.exit) return null; l = S.route(here, i => i === I.exit); }
      else { if (S.live[here] > 0) return null; l = S.next(here); }
      return S.walkTo(l); };
    /* ---- the minimap: the islands by level (faint until explored ground covers them) and the devices' links ---- */
    let mPic = null;
    const LVC = ['rgba(120,138,170,.34)', 'rgba(176,186,214,.40)', 'rgba(255,226,150,.46)'];
    function mini(c, V) {
      const cpx = V.cpx; if (!mPic || mPic.cpx !== cpx) { const cv = mPic ? mPic.cv : document.createElement('canvas'); cv.width = Math.ceil(I.MW * cpx); cv.height = Math.ceil(I.MH * cpx); const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
        for (const isl of I.list) { x.fillStyle = LVC[isl.level] || LVC[1]; for (const k of isl.tiles) { const tx = k % I.MW, ty = (k / I.MW) | 0, X0 = Math.round(tx * cpx), Y0 = Math.round(ty * cpx); x.fillRect(X0, Y0, Math.round((tx + 1) * cpx) - X0, Math.round((ty + 1) * cpx) - Y0); } }
        mPic = { cv, cpx }; }
      const sc = V.mm / (26 * cpx); let sx0 = (V.cx - 13) * cpx, sy0 = (V.cy - 13) * cpx, sw = 26 * cpx, sh = 26 * cpx, dx = V.x0, dy = V.y0;
      if (sx0 < 0) { dx -= sx0 * sc; sw += sx0; sx0 = 0; } if (sy0 < 0) { dy -= sy0 * sc; sh += sy0; sy0 = 0; } sw = Math.min(sw, mPic.cv.width - sx0); sh = Math.min(sh, mPic.cv.height - sy0);
      if (sw > 0 && sh > 0) c.drawImage(mPic.cv, sx0, sy0, sw, sh, dx, dy, sw * sc, sh * sc);
      const P = (wx, wy) => [V.x0 + (wx - V.cx + 13) * V.cell, V.y0 + (wy - V.cy + 13) * V.cell];
      c.save(); c.lineCap = 'round';
      for (const d of I.devs) { const [ax, ay] = P(d.a.tx, d.a.ty), [bx, by] = P(d.b.tx, d.b.ty);
        if (d.kind === 'zip') { c.strokeStyle = 'rgba(20,14,8,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.strokeStyle = BCOL[d.g] || (d.g ? '#9BE38A' : '#E09A52'); c.lineWidth = 1.4; c.stroke(); }
        else if (d.kind === 'launch') { const mx = (ax + bx) / 2, my = (ay + by) / 2 - Math.hypot(bx - ax, by - ay) * 0.32; c.setLineDash([2.5, 2.5]); c.strokeStyle = BCOL[d.g] ? BCOL[d.g] : d.g === 'spore' ? '#E6B8FF' : d.g === 'puffb' ? '#D9A6FF' : d.g ? '#B8F5C8' : '#FFD447'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, bx, by); c.stroke(); c.setLineDash([]); }
        else if (d.kind === 'zoom') { c.strokeStyle = 'rgba(30,10,50,.6)'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.strokeStyle = BCOL[d.g] ? BCOL[d.g] : d.g === 'jelly' ? '#9FF0FF' : d.g ? '#EAF2FF' : '#C9A6FF'; c.lineWidth = 1.8; c.stroke(); }   // v490 WC
        else { c.strokeStyle = 'rgba(232,180,120,.7)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); }
        if (d.kind !== 'bridge') for (const e of [d.a, d.b]) { const [ex, ey] = P(e.x, e.y); c.fillStyle = BCOL[d.g] ? BCOL[d.g] : d.g === 'vine' ? '#9BE38A' : d.g === 'seed' ? '#EAF2FF' : d.g === 'spore' ? '#E6B8FF' : d.g === 'puffb' ? '#D9A6FF' : d.g === 'jelly' ? '#9FF0FF' : d.g ? '#B8F5C8' : d.kind === 'zip' ? '#E09A52' : d.kind === 'zoom' ? '#C9A6FF' : '#FFD447'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1; c.beginPath(); c.arc(ex, ey, 2.1, 0, TAU); c.fill(); c.stroke(); } }
      c.restore(); }
    /* ---- the goal line: a word when this island is clear ---- */
    let goal0 = null, myHint = null, myCam = null;
    const goal = () => { const s = goal0 ? goal0() : ''; if (self.done || S.ride) return s; const here = S.lastIsle, other = S.left.some((n, i) => i !== here && n > 0); return here >= 0 && S.left[here] === 0 && other ? s + ' · this island is clear' : s; };
    /* ---- every frame, before the pet moves ---- */
    function update(dt) {
      const mod = self.mod; if (mod && !mod.__isles) { mod.__isles = 1; mod.mini = mini; }
      if (mod && mod.cam !== myCam) { const c0 = mod.cam ? mod.cam.bind(mod) : null; myCam = c0 ? () => cam() || c0() : cam; mod.cam = myCam; }
      /* v505 BF: the hint and the goal line, kept wrapped even when a rift sets its own later (the Belfry's guardian, valves and door) */
      if (mod && mod.hint !== myHint) { const h0 = mod.hint ? mod.hint.bind(mod) : null; myHint = h0 && isB(I.land) ? () => hint() || h0() : hint; mod.hint = myHint; }
      if (mod && mod.goal !== goal) { goal0 = mod.goal ? mod.goal.bind(mod) : null; mod.goal = goal; }
      S.seen = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      for (const m of X.mons) if (!m.dead && !m.boss && !m.fobj) { if (m.isle == null) tagMon(m); leash(m); }
      S.leftT -= dt; if (S.leftT <= 0) { S.leftT = 0.4; S.left.fill(0); S.live.fill(0); const cnt = (m, lv) => { if (m.dead || m.boss || m.fobj || m.optional) return; if (m.isle == null) tagMon(m); if (m.isle >= 0) { S.left[m.isle]++; if (lv) S.live[m.isle]++; } }; for (const m of X.mons) cnt(m, true); if (g.reserve) for (const m of g.reserve) cnt(m, false); }
      if (!S.ride) { const t = isleAt(me.x, me.y); if (t >= 0) S.lastIsle = t; }
      for (const d of I.devs) { if (d.kind !== 'bridge' && !S.ride) for (const side of ['a', 'b']) { const e = d[side]; if (!e.arm && Math.hypot(me.x - e.x, me.y - e.y) > 1.3) e.arm = true; } trolleyTick(d, dt); padTick(d, dt); zoomStTick(d, dt); }   // v490 WC: (an end re-arms once the pet has stepped off it)
      // v490 WC: the device the pet touches, offered to the Jump button (SUPER JUMP / ZIP / ZOOM); a zoom ring also boards by itself without the button
      { const tc = touching(); S.touch = tc;
        for (const d of I.devs) if (d.kind === 'zoom' && (d.st.mode === 'idle' || d.st.mode === 'ready')) { const m = tc && tc.d === d ? 'ready' : 'idle'; if (m === 'ready' && d.st.mode !== 'ready') { d.st.at = tc.side; ev(d, 'ready', tc.side); } d.st.mode = m; }
        offer(tc); if (tc && !jb() && tc.d.kind === 'zoom') { tc.e.ch += dt; if (tc.e.ch >= 0.45) boardEnd(tc.d, tc.side); } }
      if (S.ride && S.ride.play) rideOffer(S.ride);   // v508 RZ: the ride's own word on the button
      // (the trolley called ahead: the pet near an end it is not at)
      if (!S.ride && !me.dead) for (const d of I.devs) if (d.kind === 'zip' && d.st.mode === 'park') for (const side of ['a', 'b']) { const e = d[side]; if (Math.abs(d.st.u - dockU(side)) > 1e-3 && Math.hypot(me.x - e.x, me.y - e.y) < 3.2) call(d, side); }
      if (S.pend && !S.ride) { const P0 = S.pend, e = P0.d[P0.side]; if (Math.hypot(me.x - e.x, me.y - e.y) > 1.3 || me.dead) S.pend = null; else if (P0.d.st.mode === 'park' && Math.abs(P0.d.st.u - dockU(P0.side)) < 1e-3) { S.pend = null; boardEnd(P0.d, P0.side); } }
      M.isleRide = !!S.ride;   // (no room laser sweeps round a riding pet: 20b asks M.clipLen)
      if (S.ride && g.eventT < 1.5) g.eventT = 1.5;   // (no floor event while the pet is in the air: an ambush made round it would stand on the abyss)
      if (S.ride) { const R = S.ride; me.vx = me.vy = 0; me.dodge = me.dash = me.leap = me.push = null; if (R.kind === 'zip') zipTick(R, dt); else if (R.kind === 'zoom') zoomTick(R, dt); else launchTick(R, dt); const R2 = S.ride; if (R2) { me.x = R2.x; me.y = R2.y; me.z = R2.z; me.ride = R2; } }
      else if (me.ride) me.ride = null;
      if (!S.ride && me.plOwn) { me.plOwn = 0; me.hopLean = 0; me.hopSq = 0; }   // v619 PL: (the lean and the squash are the play's only while it rides)
    }
    let laid = false;   /* v665 LY: (the rides' own ground, painted early while an Anima is there: 20m land) */
    function drawGround(c) { if (laid) { laid = false; return; } const A = api.art; if (A) { if (A.ground) try { A.ground(c, X); } catch (e) {} return; } drawGround2D(c, X, S); }
    S.early = c => { if (laid) return; drawGround(c); laid = true; };
    function drawOver(c) { const A = api.art; if (A) { if (A.over) try { A.over(c, X); } catch (e) {} return; } drawOver2D(c, X, S); }
    for (const d of I.devs) if (PLN[d.pg]) plTune(d);   // v619 PL
    return { update, drawGround, drawOver, S };
  }

  /* ================= the plain debug drawing (only while no picture file has set CATH_ISLES.art) ================= */
  function drawEnd2D(c, X, e, d, side, T) {
    const xs = X.sx(e.x), ys = X.sy(e.y);
    c.save(); c.lineWidth = 2; c.strokeStyle = d.kind === 'zip' ? '#E09A52' : '#FFD447'; c.globalAlpha = 0.9;
    c.beginPath(); c.ellipse(xs, ys, T * 0.5, T * 0.22, 0, 0, TAU); c.stroke();
    if (d.kind === 'zip') { const fx = X.sx(e.tx), fy = X.sy(e.ty); c.strokeStyle = '#8A6A3A'; c.lineWidth = Math.max(2, T * 0.1); c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - (e.z + 0.35) * T); c.stroke(); c.fillStyle = '#FFD447'; c.beginPath(); c.arc(fx, fy - (e.z + 0.35) * T, T * 0.08, 0, TAU); c.fill(); }
    else if (d.kind === 'zoom') { c.strokeStyle = '#C9A6FF'; c.lineWidth = 3; c.beginPath(); c.ellipse(xs, ys - T * 0.9, T * 0.45, T * 0.8, 0, 0, TAU); c.stroke(); }   // v490 WC (the plain gate ring)
    else { const k = d.st && d.st.at === side ? d.st.charge || 0 : 0; c.fillStyle = `rgba(255,212,71,${0.15 + 0.5 * k})`; c.beginPath(); c.ellipse(xs, ys, T * 0.5, T * 0.22, 0, 0, TAU); c.fill(); }
    c.restore(); }
  function drawGround2D(c, X, S) {}
  function drawOver2D(c, X, S) { const T = X.Tz();
    c.save(); c.lineCap = 'round';
    for (const d of S.devs) { if (d.kind !== 'zip') continue; c.strokeStyle = '#C07A3A'; c.lineWidth = Math.max(1.5, T * 0.05); c.beginPath(); for (let i = 0; i <= 16; i++) { const p = cablePt(d, i / 16), x = X.sx(p.x), y = X.sy(p.y) - p.z * T; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      const p = cablePt(d, d.st.u), x = X.sx(p.x), y = X.sy(p.y) - p.z * T; c.fillStyle = '#D8B060'; c.fillRect(x - T * 0.16, y - T * 0.05, T * 0.32, T * 0.22); }
    for (const d of S.devs) { if (d.kind !== 'zoom') continue; c.strokeStyle = 'rgba(201,166,255,.7)'; c.lineWidth = Math.max(2, T * 0.08); c.beginPath(); for (let i = 0; i <= 12; i++) { const p = zoomPt(d, i / 12), x = X.sx(p.x), y = X.sy(p.y) - p.z * T; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }   // v490 WC
    const R = S.ride; if (R && R.kind === 'launch' && R.H) { const d = R.dev; c.strokeStyle = 'rgba(255,212,71,.35)'; c.setLineDash([4, 6]); c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 20; i++) { const u = i / 20, px = lerpN(R.p.x, R.q.x, u), py = lerpN(R.p.y, R.q.y, u), z = R.H * 4 * u * (1 - u), x = X.sx(px), y = X.sy(py) - z * T; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.setLineDash([]); void d; }
    c.restore(); }

  /* ================= hooks ================= */
  hookGen();
  try { for (const Rf of typeof RIFT_BY_ID !== 'undefined' ? [RIFT_BY_ID.threshold, RIFT_BY_ID.garden, RIFT_BY_ID.belfry, RIFT_BY_ID.caldera, RIFT_BY_ID.dunes, RIFT_BY_ID.sepulchre, RIFT_BY_ID.aurora, RIFT_BY_ID.yuggoth, RIFT_BY_ID.library, RIFT_BY_ID.moon, RIFT_BY_ID.basilica, RIFT_BY_ID.colours] : []) if (Rf) for (const S of Rf.stages) if (S.kind === 'fight' && LAND[S.biome || Rf.biome]) {   /* v500 EO: and the Orchard */   /* v490 WC: the three dungeons */ const old = S.extra; S.extra = (X, self, H) => { const a = old ? old(X, self, H) || {} : {}, b = (X.M && X.M.isles && !(HAS_W && window.__WC_ISLES === 0)) ? stage(X, self, H) || {} : {}; return { update(dt) { if (a.update) a.update(dt); if (b.update) b.update(dt); }, drawGround(c) { if (a.drawGround) a.drawGround(c); if (b.drawGround) b.drawGround(c); }, drawOver(c) { if (a.drawOver) a.drawOver(c); if (b.drawOver) b.drawOver(c); }, objectives() { const r = []; try { if (a.objectives) r.push(...(a.objectives() || [])); if (b.objectives) r.push(...(b.objectives() || [])); } catch (e) {} return r; } /* v526 OB: (the objectives panel, 20b) */, isles: b.S || null }; }; } } catch (e) {}

  const api = {
    art: null, ZIP, LAU, ZOOM, LAND, cableZ, cablePt, arcPt, zoomPt,
    /* the live state of stage 6 (null elsewhere or once it is left): { X, M, I, devs, ride, lastIsle, left, route, walkTo, isleAt };
       cur(X) answers only for that game */
    cur(X) { const S = CUR; if (!S) return null; if (X && X.M && X.M !== S.M) return null; if (!X) { const now = typeof performance !== 'undefined' ? performance.now() : Date.now(); if (now - S.seen > 1500 || S.X.g.over) return null; } return S; },
    land(c, X) { const S = CUR; if (S && S.early && X && X.M === S.M) S.early(c); },   /* v665 LY */
    /* tests: put the pet on an end and start that ride at once */
    go(id, side) { const S = CUR; if (!S) return false; const d = S.devs[id]; if (!d || d.kind === 'bridge') return false; side = side === 'b' ? 'b' : 'a'; const me = S.X.me, e = d[side]; me.x = e.x; me.y = e.y; e.arm = true;
      if (d.kind === 'zip') { d.st.mode = 'park'; d.st.u = side === 'a' ? 0 : 1; }
      return S.board(d, side); },
    /* a stage-6 map made outside a game (a studio page, the overview picture) */
    T: { WALK: T_WALK, BRIDGE: T_BRIDGE, GAP: T_GAP, FLOOR: T_FLOOR },
    PL3,   /* v619 PL: the three new plays' tuning */
    sample(seed, biome) { const rid = isG(biome) ? 'garden' : isB(biome) ? 'belfry' : isC(biome) ? 'caldera' : isS(biome) ? 'dunes' : isR(biome) ? 'sepulchre' : isA(biome) ? 'aurora' : isY(biome) ? 'yuggoth' : isL(biome) ? 'library' : isM(biome) ? 'moon' : isV(biome) ? 'basilica' : isK(biome) ? 'colours' : 'threshold', Rf = RIFT_BY_ID[rid], i = Rf.stages.findIndex(s => s.kind === 'fight' && (s.biome || Rf.biome) === (biome || 'cathstorm'));   /* v490 WC: biome 'cathlight' | 'cathdark' | 'cathstorm' */ const F = riftDef(rid, i); F.seed = seed >>> 0; return genFloor(F, mulberry32(F.seed)); },
  };
  if (HAS_W) window.CATH_ISLES = api;
  return api;
})();
