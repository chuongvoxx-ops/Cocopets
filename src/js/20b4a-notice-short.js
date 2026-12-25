/* ---------- NOTE_SHORT: the pop-up notices' words, cut short (v649) ----------
   The user (2026-12-26): "these giant notifications about monsters and hazards could be summarized and made smaller as a pop up notification on the right side of the
   screen just under the objectives (below the map) and mini boss's hp bar". 20b4 (SLEEK.banners) draws them there; this file holds the short words: by the notice's
   title in capitals (a monster's name, a trap's), else NOTE_SHORT.cut() keeps the part that says what to do. The long tips stay where one reads in peace (the bestiary). ---------- */
var NOTE_SHORT = (() => {
  const T = {
    /* the Tower and the Deep */
    'SHADELING': 'Slips through walls and reappears behind you.', 'UMBRA HOUND': 'Hunts in pairs. Its howl calls the pack.', 'FOXFIRE KITSUNE': 'Lobs blue fire and blinks away when you come close.', 'GRYPHLING': 'Dives in a line and calls a gale.', 'GARGOYLE': 'Stone until you come near. Drops rocks, slams the ground.',
    'CINDER SALAMANDER': 'Spits fire. Its charge leaves burning tracks.', 'SAND NAGA': 'Spits venom, lashes her tail, rains fangs.', 'PRISM SPRITE': 'Scatters light shards and bends a laser at you.', 'FROST WENDIGO': 'Howls, lunges and calls a blizzard.', 'MIMIC CHEST': 'Bites when you reach for it: spikes, mines, coins.',
    'RATTLEBONES': 'Gets back up: smash the pile!', 'GRUMPY CHERUB': 'Heals the others. Get it first.', 'PUFFBOMB': 'Rushes you and explodes. Hurts monsters too.',
    /* Rift 0 */
    'CINDER SLUG': 'Spits fire in front: step aside, hit it as it cools.', 'BASALT CRAWLER': 'Armoured front: strike its glowing back.', 'EMBER WISP': 'One slow fireball, then it burns low: strike then.', 'FURNACE IMP': 'Lobs embers onto the shown circle.', 'RUNIC SENTINEL': 'After its shield bash, hit the glowing rune.',
    'BOMB LARVA': 'Green ring: hit it back. Red: run!', 'ASHEN KNIGHT': 'Cuts twice, then rests: strike then.', 'CRYSTAL WISP': 'Leave its line, hit it once its light is spent.', 'RIME WISP': 'Two frost shards down two lines, then it burns low.', 'SHARDLING': 'Flicks three glass shards, then sits a moment.', 'GEODELING': 'Hit its molten heart while it lies open.', 'CINDERLING': 'Chips the frost crystal: put it out fast.',
    /* Rift 1 */
    'BRINE CRAWLER': 'Step to its side, hit it while its claws are down.', 'BELL LEECH': 'Blocks what it clings to. Pull it off.', 'REEF LANTERN': 'Heals the others: strike it as it brightens.', 'REEF GNAWER': 'Gnaws the crystal: hit it while its jaws are open.',
    'BRINE GEYSERS': 'Bubbles turn white: step off or roll.', 'TOLL RINGS': 'Roll through the wave.', 'RIPTIDE GRATES': 'Walk away from the whirl.', 'LIGHTNING RODS': 'Arcs climb the rod: stand clear.',
    /* Rift 2 */
    'THORNLING': 'It hunches, then fires a thorn: step aside.', 'MILKCAP GRAZER': 'Tough in front. Hit it after a failed charge.', 'STAR POLLEN MOTH': 'Drains lamps: kill it before the lamp goes dark.', 'UNBORN EGG': 'Break it before it hatches.',
    'BURSTING EGG-PODS': 'Glowing seams: keep moving or roll.', 'BRAMBLE WHIPS': 'Cross between the lashes.', 'POLLEN GEYSERS': 'Blossoms glow gold: step off.', 'STICKY SAP': 'Slows you: go round or roll across.', 'FALLING STAR-SEEDS': 'Step out of the light on the floor.', 'ROOT SNARES': 'Keep moving, never stop on a root.',
    /* Rift 3 */
    'DUNE SKITTER': 'Spreads its legs, then swipes: step back.', 'HOLLOW GRUB': 'Strike it when it surfaces.', 'ECHO MANTA': 'Hit it while it calls to interrupt.', 'DUNE MOUND': 'One hides the kraken. A resonator tells which.', 'TENTACLE ANCHOR': 'Break it to weaken the pull.', 'DUNE SKELETON': 'Wide cut in front. Smash its pile of bones.', 'BONE ARCHER': 'Step off the green line. Smash its pile.',
    'SAND SINKS': 'It pulls you in: walk out or roll.', 'BONE-TOOTH SNAPS': 'Keep moving, never stop on the jaw.', 'RESONANCE STONES': 'Roll through the ring.', 'CLAY VENTS': 'Cracks glow white: step off.', 'CRYSTAL BURSTS': 'Stand between the lines of light.', 'HEAT MIRAGES': 'Slows you: go round or roll across.', 'GRASPING HANDS': 'Keep clear or roll past.', 'MOONLIT QUICKSAND': 'Keep moving, it swallows you slowly.', 'GRAVE-GAS': 'Green light wells up: step away.',
    'ASHKAR THE BURIED BELL-SCALE': 'Step beside his claws. When he sinks, move off his wake.', 'ASHKAR': 'Step beside his claws. When he sinks, move off his wake.', 'CYMBREL THE RED ECHO': 'Get out of her cone, or right behind her.', 'CYMBREL': 'Get out of her cone, or right behind her.', 'MORROW THE BARROW JACKAL': 'Sidestep his bite. Stand between the rows of teeth.', 'MORROW': 'Sidestep his bite. Stand between the rows of teeth.',   /* vNEXT HD: the guards of the gates (349) */
    /* Rift 4 */
    'TOMB RAM': 'Charges its lane. It breaks cracked crystal.', 'LANTERN EYE': 'Step off its line. Its beam melts blue crystal.', 'SLAB MOLE': 'Rings ripple, then it bursts up under you.', 'HOUR STATUE': 'Wake it, then smash it before masons mend it.', 'TOMB MASON': 'Mends the statue: strike it down first.', 'SECOND-EATER': 'Step out of the clock face before it closes.', 'CORNER PUP': 'Step off its violet line.', 'MOURNING DISC': 'Bursts where you stood: keep moving.', 'GIANT ICE CRYSTAL': 'Freezes monsters near it, but stops healing items for 20 s.',
    'PENDULUM BLADES': 'Cross just behind the blade, or roll.', 'STOPPED-CLOCK HANDS': 'Step off, or roll over the hand.', 'TIME-STALL POOLS': 'Everything inside is slow: go round.', 'AGE-SWAP TILES': 'Violet light in the cracks: step off.', 'COLLAPSING RUIN': 'Keep off the lit lane where it falls.', 'HEAVENLY LANCES': 'Step off the sun in the floor.', 'CRACKING GLASS': 'Keep moving off the violet pane.', 'VOID HANDS': 'Keep clear or roll past.', 'BORROWED-HOUR RIFTS': 'Roll through the ring of light.',
    /* Rift 5 */
    'RIME SCUTTLER': 'Plants its legs, then fires a spike down the line.', 'VEIL RAY': 'Its wind pushes: step out of the lane.', 'FROST LANTERN': 'Halves damage to the others: break it first.', 'GREAT ICE CRYSTAL': 'Break all four to open the way.', 'YETI': 'Leaps onto the circle. Sidestep its snowballs.', 'ICE GOLEM': 'Fists up: leave the ring. Hit its open green core.',
    'FROST-BREATH IDOLS': 'Keep out of its line, or roll through.', 'FROST GEYSERS': 'Cracks light up: step back.', 'CREAKING BLACK ICE': 'White cracks: keep moving off.', 'SNOWFLAKE SIGILS': 'Stand between the arms, or step off.',
    /* Rift 6 */
    'SPARK MITE': 'Dashes along its line: step off.', 'HULL WING': 'Spore bombs leave poison on the circles.', 'COIL SENTRY': "Don't cross its beam. Kill it to cut the link.", 'CHARGE CELL': 'Break it near monsters, stand clear yourself.', 'WAR MECH': 'Thick armour: lead it into charge cells.', 'MECH HOUND': 'Circles you, then pounces on the circle.', 'ENGINE EGG': 'Break it from a distance.', 'EGGLING': 'Skitters and leaps at you.', 'REPAIR MITE': 'Mends the heart: kill it first.',
    /* Rift 7 */
    'MARGIN WORM': 'Unrolls along its line: step off.', 'INK STALKER': 'Its ink trail slows you.', 'FALSE FOLIO': 'A trap book: fans of page darts.', 'TEETERING SHELF': 'Hit it: it falls away from you onto monsters.', 'SERAPHLING': 'Leave the circles before the fire falls.', 'HALO GUARD': 'Lunges along its line: step aside.', 'OPHAN WHEEL': 'Bolts all round: stand between them.', 'LOOSE PAGE': 'Darts along its line: step off.',
    /* Rift 8 */
    'SEAL CRYSTAL': 'Break it to open the way.', 'UMBRAL SHADE': 'Drinks the lights: strike it first.', 'MOONCALF': 'Leaps onto the shown circle.', 'CRATER WISP': 'Leave its ring before it pulls you in.', 'DUST WRAITH': 'Erupts under the shown circle.', 'TIDELING': 'Its water slows you.', 'ECLIPSE MOTH': 'Dives along its line.', 'GRAVITY GEODE': 'Break it near monsters, stand clear yourself.', 'MARBLE SENTRY': 'Sweeps an arc in front: step back.', 'MOONLING': 'Bounds at you and nips.',
    /* Rift 9 */
    'CALCITE LEECH': 'Its droplets turn you to stone: step aside.', 'WITNESS SCARAB': 'Its gaze turns you to stone: get behind it.', 'BROKEN SENTINEL': 'Break its red line before it charges.',
    /* Rift 10 */
    'GREYLING': 'If it grabs you, roll free.', 'HUE WISP': 'Bursts on the circle. The paint slows you.', 'PRISM RAY': 'Its beam splits at the end of the line.', 'SHARDBACK': 'Glass shell: get round behind it.', 'CHROMA WRAITH': 'Blinks beside you, then slashes the arc.', 'PRISM CRYSTAL': 'Break it: six beams hit monsters in line.', 'COMET HATCHLING': 'Zips at you in short streaks.',
    /* Rift 11 */
    'BELL MITE': 'Leave its ring, hit it as it rings out.', 'PIPE EEL': 'Three lights, then three notes: step off the line.', 'HUSH MOTH': 'Silences the drum pad until you hit it.',
    /* Rift 12, 13 and the gates */
    'PARADOX MITE': 'It pounces twice: body first, then its shadow.', 'CHOIRLESS MOUTH': 'Swallows a shot and spits it from the wall.', 'WORLD LEECH': 'Pauses what it holds. Hit it to break the tether.', 'UNBORN PILGRIM': 'Shields the others: hit it as it closes.', 'COFFIN RUNNER': 'After its charge, hit the mint eye inside.',
    'LATCHLING': 'Two clicks, then a pounce: sidestep.', 'GALE HOUND': 'Ribs swell, then a pushing gust.', 'BELL WIDOW': 'Leave the ringing circle, then strike it.', 'HOLLOW CHOIR': 'One mouth inhales while the other sings a cone.', 'THORNWING FAE': 'Sidestep its dash, hit it while it unfolds.', 'ORCHID MANTIS': 'Forelegs spread in a V, then snap.', 'NECTAR DRAKE': 'Leave the sticky rain, hit it as it lands.', 'HEARTVINE STAG': 'After its charge it stops: strike then.',
    'RAINLING': 'Splashes where you stood: keep moving.', 'HOLLOW FERRYMAN': 'Rows straight along the ripples.', 'VEILED HERON': 'Slip through the gaps in its rain.', 'MEMORY KEEPER': 'Close to it you are safe from the ring.', 'WITNESS': 'Kill every eye before time runs out.', 'DROWNED THRALL': 'Each one slain gives Excalibur a soul.',
  };
  /* any other notice: the short part of it that says the most; never more than about 84 letters, always whole words */
  const MAX = 84, memo = new Map();
  function cut(s) {
    s = String(s || '').replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim(); if (s.length <= MAX) return s; let r = memo.get(s); if (r) return r;
    const up = t => (t = t.trim(), t ? t[0].toUpperCase() + t.slice(1) : t), fits = t => t.length >= 12 && t.length <= MAX, parts = s.split(/(?<=[.!?])\s+/), tail = s.slice(s.lastIndexOf(':') + 1).trim();
    if (s.includes(':') && fits(tail)) r = up(tail); else r = parts.find(fits) || ''; if (!r) { const f = parts[0].split(/[;:,]\s|\sand\s|\sbut\s/); r = f[0]; for (let i = 1; i < f.length; i++) { const j = parts[0].slice(0, parts[0].indexOf(f[i]) + f[i].length); if (j.length > MAX) break; r = j; } if (r.length > MAX) { r = r.slice(0, MAX - 1); r = r.slice(0, r.lastIndexOf(' ')) + '…'; } r = up(r); }
    if (memo.size > 300) memo.clear(); memo.set(s, r); return r; }
  return { T, cut, of: (title, sub) => T[String(title).toUpperCase()] || cut(sub) };
})();
if (typeof window !== 'undefined') window.NOTE_SHORT = NOTE_SHORT;
