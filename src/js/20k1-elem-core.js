/* (a guard: an effect's ring shrinking to nothing could hand ellipse() a tiny negative radius, which throws and drops
   the frame; clamp the radii instead) */
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype._ellSafe) { const E0 = CanvasRenderingContext2D.prototype.ellipse; CanvasRenderingContext2D.prototype.ellipse = function (x, y, rx, ry, ...rest) { return E0.call(this, x, y, rx > 0 ? rx : 0, ry > 0 ? ry : 0, ...rest); }; CanvasRenderingContext2D.prototype._ellSafe = true; }
/* ---------- Elemental moves: ten Strong attacks and ten Ultimates for each of the eight elements ----------
   (v391 K: pets no longer learn these. A five-star pet is born with one Strong and one Ult of its element, a six-star
   with one from its element's six-star list, ELEM_SIX below; fusion is the only way to change them. 20k1s-skills.js
   has the rules. The level unlocks and the equip-from-the-cards-screen below are now only the developer setting's.)
   Every pet belongs to one of the eight elements (its coat decides; petElement). It can learn that element's moves:
   the Strongs unlock as its Dungeon level rises (ELEM_STRONG_LV), the Ultimates likewise (ELEM_ULT_LV) but only a
   five- or six-star pet may ever learn, equip or cast one. A learned move is equipped into a Strong slot or the Ult slot
   from the Ability cards screen like a card: the deck holds its id ('e:' + element + ':' + key). The pet's own innate
   moves and its ability cards stay exactly as they were.
   The moves themselves live in the element files (20k2-elem-*.js), one function per move, run through the toolkit
   DunElem builds from the Tower game's context (the same one the star moves use, plus geometry, pulls that respect
   bosses, pet-side warnings and drawing helpers). Everything a move leaves behind lives in its fx list, cleaned up with
   the game. st.lowFx ("Fewer effects" in Settings) thins the decorative particles; shapes, warnings and hits stay. */
const ELEM_STRONG_LV = [1, 1, 3, 6, 10, 15, 20, 30, 40, 50, 55, 60, 65, 70, 75], ELEM_ULT_LV = [1, 5, 10, 15, 20, 30, 40, 50, 60, 75, 80, 85, 85, 85, 85, 85];
/* an elemental Ultimate's new name at Celestial (stage 7), where it has one */
const ELEM_ULT_PLUS = { armageddon: 'Super Armageddon' };
/* elemental Strong attacks hit three times as hard as first built (the user found them weak) */
const ELEM_STRONG_MULT = 3;
const ELEM_ULT_STARS = 5;
/* an element's name as the ELEMENTS (ability) key its hits carry, so the reactions read them as that element */
const ELEM_AB = { wind: 'wind', fire: 'fire', ice: 'ice', water: 'water', thunder: 'thunder', earth: 'earth', dark: 'dark', light: 'light' };
Object.assign(ELEMENTS, {
  wind: { name: 'Wind', color: '#8FE8C8', core: '#F2FFF9', dark: '#2E8C78' }, ice: { name: 'Ice', color: '#9FE0F8', core: '#FFFFFF', dark: '#2F80B7' },
  water: { name: 'Water', color: '#4FA8F0', core: '#DFF4FF', dark: '#1F5FA8' }, thunder: { name: 'Lightning', color: '#FFD447', core: '#FFFFFF', dark: '#B7860B' },
  earth: { name: 'Earth', color: '#D4A054', core: '#FFE9B8', dark: '#7A5218' }, dark: { name: 'Dark', color: '#9C88D6', core: '#EDE6FF', dark: '#3B2F63' },
  light: { name: 'Light', color: '#FFB3E0', core: '#FFF4FC', dark: '#C2508F' } });
Object.assign(E8_OF, { wind: 'wind', ice: 'ice', water: 'water', thunder: 'thunder', earth: 'earth', dark: 'dark', light: 'light' });
/* the moves: [key, name, glyph, cost, cooldown, description], ten Strongs then ten Ults an element, in unlock order */
const ELEM_MOVES = {
  earth: { strong: [
    ['faultline', 'Fault Line', 'thorns', 24, 8, 'You strike the ground: an amber crack races ahead and stone wedges buckle up behind it, hitting every monster along it (one fissure; two in a V at Adept; three in a fan at Celestial).'],   // (v417: the user's new Earth strong; was Faultline Fang)
    ['rapidfire', 'Rapid Fire', 'orbit', 22, 6, 'Stone shards form beside you and fire at your target in a fast barrage, like stone gunfire (6 shots; 8 at Adept; 10 at Celestial).'],   // (v417: replaces Boulder Rosary)
    ['amber', 'Amber Breaker', 'gem', 24, 2.4, 'A wedge of amber grows ahead of you and is thrust forward; its tip shatters into golden splinters.'],
    ['ballcrusher', 'Ball Crusher', 'boom', 28, 16, 'Launches an enormous boulder that rolls for six seconds, rebounding off walls and crushing monsters on every pass (larger at Adept; two boulders at Celestial).'],   // (v417: replaces Quarry Wheel)
    ['godshand', "God's Hand", 'burst', 30, 12, 'Fragments assemble into an enormous stone fist above your aim; it smashes down in one huge blow that staggers monsters (larger at Adept and Celestial).'],   // (v417: replaces Geode Burst; 6-star only)
    ['talons', 'Terracotta Talons', 'claw', 24, 2.6, 'Three stone claws sweep out of the ground ahead; the last crosses the first two.'],
    ['sandglass', 'Sandglass Snare', 'hourglass', 26, 3.4, 'Sand streams into a ring that slows and scours the monsters inside, then bursts upward.'],
    ['mercuryhammer', "Mercury's Hammer", 'hammer', 26, 10, 'You wield a huge hammer of rock and steel: an overhead smash (a sweep and a finisher at Adept; a four-blow combo at Celestial).'],   // (v417: replaces Basalt Knuckle)
    ['cairn', 'Skipping Cairn', 'slam', 24, 2.6, 'A flat stone skips three times toward your aim, each bounce a ring of pebbles and a blow.'],
    ['rebuttal', "Mountain's Rebuttal", 'shield', 28, 3.6, 'Slabs rise round you and guard you for a moment, then tilt out and slam down as a shockwave.'] ],
  ult: [
    ['trampoline', 'Shockwave Trampoline', 'slam', 90, 18, 'Your pet bounces with crushing weight: every landing sends a stone shockwave rolling across the floor. 3 jumps, 5 at Adept, 7 at Celestial, the last one the biggest.'],
    ['worldshaking', 'World Shaking', 'orb', 90, 18, 'A huge golden orb in a tilted stone ring rolls forward, shaking the ground and grinding monsters in its path, trailing dark embers, then bursts.'],
    ['geodearsenal', 'Geode Arsenal', 'gem', 95, 18, 'You swirl up into the air and summon ember crystals that circle you, then streak at the monsters one after another as homing missiles: 6 crystals, 10 at Adept, 14 at Celestial (two waves of 7).'],
    ['cataclysm', 'Cataclysm', 'meteor', 95, 18, 'A huge ember-veined boulder falls from the sky and bounces across the monsters (1, 2 at Adept, 3 at Celestial), then shatters into exploding ember crystals.'],
    ['coronation', 'Crystal Coronation', 'gem', 90, 18, 'Crowns of giant golden crystals erupt round the monsters in a widening mineral blossom: 1 crown, 2 at Adept, 3 at Celestial.'],
    ['rocksteady', 'Rock Steady', 'shield', 100, 120, 'Heavy rocks orbit you for 15 s (20 Adept, 25 Celestial): every hit you take is cut by 50% (60% Adept, 70% Celestial), and each prevented hit strikes back at 100x (200x, 400x) on every monster nearby.'],
    ['quicksand', 'Gilded Quicksand', 'vortex', 95, 20, 'The floor turns to glittering mineral sand that slows and grinds the monsters, then hardens into stone plates and ruptures beneath them.'],
    ['obsidiandrill', 'Obsidian Drill', 'spin', 95, 20, 'Giant drills of black stone and golden crystal burst up under the monsters and grind, then plunge together in one rupture: 1, 3 at Adept, 8 at Celestial.'],
    ['rocky', 'Rocky', 'fist', 100, 22, 'Giant stone fists form beside you and your pet throws a punching combo through them: 2 uppercuts, 4 hits at Adept; at Celestial 4 fists: a 7-hit combo, each blow echoed by a second, bigger pair, ending in a colossal four-fist straight punch.'],
    ['titan', 'Titan', 'fist', 100, 40, 'Summons a colossal moss-grown stone golem that fights beside you with punches, backhands and ground slams (5 s, 8 s at Adept, 12 s at Celestial), then ends with Worldbreaker: a two-fisted slam that sends an earthquake across the floor.'],
    ['genbu', 'Genbu', 'shield', 100, 120, 'Genbu, a gigantic mechanical turtle with a drill on its back, drills up out of the ground and your pet climbs on to ride it for 20 s (25 s at Adept, 35 s at Celestial): Dodge is Shell Roll, Jump an Earth stomp, the Strongs Rock You (erupting crystals) and Drill Cannon (the drill is fired at the enemies, drills into the ground there and explodes, and a new one materialises); the Ult fills from the damage it deals and unleashes Calamity: for up to 20 s it becomes a drilling vehicle you steer, one button to drill under the ground and rise, then eight Earth drills burst together.'] ] },
  wind: { strong: [
    ['gust', 'Gust of Wind', 'orb', 24, 2.6, 'Fires a compact orb of compressed air that bursts into an enormous sphere of turbulent wind at its target: 1 orb, 2 at Adept, 3 at Celestial, each burst bigger as you evolve.'],
    ['flumes', 'Flumes', 'feather', 22, 2.4, 'A fan of magical feathers shoots out one after another, curving onto the monsters, each breaking into a quick burst of compressed wind: 3 feathers, 4 at Adept, 6 at Celestial.'],
    ['windblades', 'Blades of Wind', 'spin', 32, 15, 'A tilted silver ring with four swords turns round your pet as it moves, cutting the monsters it passes, for 20 s (25 s at Adept, 30 s at Celestial). Recasting refreshes it.'],
    ['boomerang', 'Boomerang of the Gale', 'boom', 24, 2.8, 'Throws a huge jade crescent boomerang through the monsters; it returns to wherever you are, striking harder on the way back: 1, 2 at Adept, 3 at Celestial.'],
    ['seedburst', 'Dandelion Detonation', 'flower', 26, 3.2, 'Blows dandelion seeds that drift onto the monsters, arm for 2 s and burst in a chain of compressed air: 3 seeds, 5 at Adept, 7 at Celestial.'],
    ['featherfall', 'Featherfall Curse', 'feather', 26, 6, 'A plume bursts over the aim and spectral feathers mark the monsters: 15% less defence and 20% slower (bosses keep their speed) for 6 s (8 s at Adept, 10 s at Celestial), then the marks burst in wind.'],
    ['garuda', 'Claws of Garuda', 'fist', 28, 6, 'Two enormous emerald energy claws form round your pet and tear through the monsters in a combo: 3 hits, 4 at Adept, 6 at Celestial ending in a huge emerald X.'],
    ['swallow', 'Swallow Dance', 'dash', 26, 4, 'Wings of emerald wind unfold and your pet darts between the monsters in curved lunges, ending in a crossing slash: 3 strikes, 4 at Adept, 6 at Celestial.'],
    ['sanctuary', 'Wings of Sanctuary', 'shield', 30, 12, 'Feathered wings of wind wrap your pet in a shield of 12% of its max HP (16% at Adept, 20% at Celestial) for 8 s, with 15% more speed; it ends in a gust that pushes the monsters away.'],
    ['cyclone', 'Coconut Cyclone', 'vortex', 30, 6, 'A great tropical cyclone full of coconuts and palm leaves rises at the aim, grinding the monsters inside it for 4 s, then collapses in a final burst of wind.'] ],
  ult: [
    ['zephyrblessing', "Zephyr's Blessing", 'leaf', 100, 60, 'Your pet spreads wings of emerald wind and blesses the party: faster moves and attacks, 20% less damage, no slows and a Windguard that blocks a hit, for 25 s (30 s at Adept, 35 s at Celestial). Each hit taken shoots a ring of sharp wind feathers at the monsters around.'],
    ['thousandblades', '1000 Blades', 'crescent', 95, 20, 'A fan of great samurai swords rises and shatters into a swarm of green flowers that cuts through the monsters: 10 swords, 30 at Adept, 60 at Celestial.'],
    ['monsoon', 'Monsoon', 'vortex', 95, 25, 'One great storm vortex settles on the aim, pulling the monsters inward and grinding them: 7 s, 10 s at Adept, 12 s at Celestial.'],
    ['pandemonium', 'Pandemonium', 'vortex', 100, 75, 'A colossal emerald cyclone lifts the monsters into its eye and grinds them while every other attack on them deals 40% more, then bursts in a huge wind explosion: 7 s, 10 s at Adept, 14 s at Celestial.'],
    ['oblivion', 'Winds of Oblivion', 'feather', 100, 60, 'A pale halo of wind chimes and spectral feathers sweeps the monsters and marks them Windworn: weaker attacks and defence, slower attacks and steps, and their buffs torn away, for 10 s (14 s at Adept, 17 s at Celestial).'],
    ['dandelion', 'Dandelion Cyclone', 'spin', 90, 18, 'A seed-like core rises amid hundreds of tufts that scatter into spirals, converge on the monsters, then gust across the ground.'],
    ['fujin', 'Fujin', 'lance', 100, 22, 'Your pet conjures a spear of emerald light, wrapped in a flowing ribbon, and leaps into spear-first dives that each land harder: 3 dives, 5 at Adept, 7 at Celestial.'],
    ['flowerhurricane', 'Flower Hurricane', 'spin', 95, 20, 'A storm of pink flowers bursts from a wreath round you and whirls through the monsters, every blossom cutting as it passes: 6 s, 8 s at Adept, 10 s at Celestial.'],
    ['breathofthewild', 'Breath of the Wild', 'leaf', 100, 120, 'A flowering meadow stirred by gentle winds grows round you for 20 s; every second it heals all your pets standing in it.'],
    ['terribletornado', 'Terrible Tornado', 'spin', 100, 22, 'Enormous flower-laden tornadoes rise ahead of you and sweep across the battlefield: 1, 3 at Adept, 6 at Celestial.'],
    ['belladonna', 'Belladonna', 'flower', 100, 120, 'Your pet blooms into Belladonna, floating at the heart of an enormous flower under a spinning ring of eight swords, and flies freely for 45 s. Dodge becomes Swoosh: it closes into a bud, swoops through the enemies, then bursts into bloom, spins and slams its tentacles on the ground; the Strongs become Wildflowers, a hurricane of pink blossoms, and Ring Blade, which hurls the ring and its swords. Damage fills the Twister gauge: six tornadoes of wind and flowers.'],
    /* v451 GE: Golden Eagle (20k5yd model, 20k5ye move; six-star only, ELEM_SIX) */ ['goldeneagle', 'Golden Eagle', 'feather', 100, 35, 'An enormous golden eagle sweeps in, banks up into a hover above and behind you facing your aim, and drives waves of cutting wind across the ground with powerful wingbeats, every wave the same way so you can line the monsters up; before the last it spreads its wings to their widest and draws the air in, and its final wingbeat sends the largest, strongest wave: 3 wingbeats, 4 at Adept, 6 at Celestial. You keep full control while it fights.'] ] },
  light: { strong: [
    ['honeyheart', 'Honey Sugar Heart Attack', 'burst', 24, 2.4, 'You push great glowing heart outlines forward; each breaks open in a burst of pink light: 1, 2 at Adept, 3 at Celestial.'],
    ['luvchain', 'Luv Me Luv Me Chain', 'orbit', 24, 2.6, 'A chain of glowing heart links whips the monsters in sweeping lashes: 2, 3 at Adept, 5 at Celestial, longer as it grows.'],
    ['lovemirrors', 'Love Mirrors', 'gem', 26, 2.8, 'Heart mirrors rise round the aim; a pink lance ricochets between them, then they all fire down together: 3, 5 at Adept, 7 at Celestial.'],
    ['lanternfall', 'Lantern Fall', 'beam', 26, 3, 'Pink heart lanterns open one after another over the monsters and pour down columns of light: 3, 5 at Adept, 7 at Celestial.'],
    ['loveshock', 'Love Shock', 'feather', 24, 2.6, 'Wings of light unfold and fling spheres of pink light that bounce between monsters for 3 s: 3, 5 at Adept, 6 at Celestial.'],
    ['lovebombs', 'Love Bombs', 'boom', 26, 2.8, 'Two plump heart bombs tumble onto the battlefield and burst in pink light and little hearts.'],
    ['eternallight', 'Eternal Light', 'wave', 26, 3, 'Pink light erupts from the floor in wavy spiral ribbons that sweep through the monsters: 3, 5 at Adept, 7 at Celestial.'],
    ['sweetheartstamp', 'Sweetheart Stamp', 'slam', 26, 2.8, 'A giant heart seal stamps down on the monsters: 1 press, 2 at Adept, 3 at Celestial.'],
    ['ribbonrendezvous', 'Ribbon Rendezvous', 'thorns', 26, 3.2, 'Satin ribbons tie the monsters up in big pink bows, root them, then burst into hearts: 1, 2 at Adept, 3 at Celestial.'],
    ['sugarrush', 'Sugar Rush', 'dash', 24, 2.6, 'You dash through the monsters inside a pink comet of light, leaving heart trails: 1 pass, 2 at Adept, 3 at Celestial.'] ],
  ult: [
    ['rainbowheart', 'Rainbow Heart Attack', 'spin', 95, 20, 'Massive glowing pink hearts spin like tops and glide through the battlefield trailing strings of pastel light: 1 heart, 2 at Adept, 3 at Celestial.'],
    ['sunflare', 'Sunflare', 'nova', 95, 20, 'A massive pink love heart hovers over the battlefield for seven seconds, flooding the monsters below with radiant light while hearts and stars float round its beam.'],
    ['holyjudgement', 'Holy Judgement', 'stars', 95, 20, 'A fan of pink homing lights launches into the sky and falls on the monsters in bursts of glowing love hearts: 20, 30 at Adept, 40 at Celestial.'],
    ['rayoflight', 'Ray of Light', 'beam', 95, 20, 'An enormous pink-white beam of light falls from the sky and glides through the monsters, leaving a trail of rising hearts and stars.'],
    ['aphroditebeam', "Aphrodite's Beam", 'beam', 95, 20, 'A great pink love heart spins like a top above you and fires pink rays at the monsters nearby, little hearts sprouting where they strike: 7 s, 10 s at Adept, 14 s at Celestial.'],
    ['meteorshower', 'Meteor Shower', 'stars', 95, 20, 'Pink lights gather above the monsters and fall as a glittering rain of meteors, each bursting into stars.'],
    ['salvation', 'Salvation', 'shield', 95, 300, 'A luminous heart forms beneath you and releases a gentle pink pulse: every teammate is restored to full HP and every fallen teammate is revived at full HP.'],
    ['ribbonheartache', 'Ribbon Rainbow Heartache', 'wave', 95, 20, 'Enormous ribbons of luminous pink satin sweep through the monsters in a graceful dance: 2, 4 at Adept, 6 at Celestial.'],
    ['wishuponastar', 'Wish Upon a Star', 'stars', 95, 20, 'A giant pink wishing star forms beneath the monsters and releases star-shaped shockwaves: 1, 2 at Adept, 3 at Celestial.'],
    ['lovesanctuary', 'Love Sanctuary', 'shield', 95, 60, 'A pink ward with a great heart draws itself where you stand; a shared shield absorbs the damage to your pet while it stays inside: 10 s, 15 s at Adept, 20 s at Celestial.'] ,
    ['sportscar', 'Sports Car', 'dash', 100, 120, 'Your pet summons a giant pink magical-girl sports car and drives it for 20 s (25 s at Adept, 35 s at Celestial): ramming monsters deals light damage, Dodge becomes Drift, the Strongs become Shooting Star and Love Sensation, and damage fills a Supernova meter for a finishing burnout barrage and explosion. Cooldown starts when you leave the car.']] },
  dark: { strong: [
    ['inkfang', 'Inkfang', 'claw', 24, 2.4, 'Fangs of living darkness lunge low through the monsters and splash into retracting ribbons: 1 fang, 2 at Adept, 3 at Celestial.'],
    ['eclipsedisc', 'Eclipse Disc', 'boom', 24, 2.6, 'A great black disc with a violet rim slides along your aim through the monsters, then contracts to a point and bursts.'],
    ['deathspursuit', "Death's Pursuit", 'skull', 26, 3, 'Demonic obsidian skulls rise round you and chase the monsters on curving paths, biting and exploding in violet fire: 2 skulls, 3 at Adept, 4 at Celestial.'],
    ['shadowseam', 'Shadow Seam', 'crescent', 26, 3, 'A seam tears open in the air and fires razor crescents of darkness down your aim, each piercing every monster in its path: 3 crescents, 5 at Adept, 7 at Celestial.'],
    ['nightneedle', 'Nightneedle Cluster', 'fan', 24, 2.6, 'Shadow needles gather round you at uneven heights and launch in a staggered spread; more needles as your pet evolves.'],
    ['nightbloom', 'Night Bloom', 'flower', 26, 3.2, 'A black seed grows into a midnight crystal lotus under the monsters and bursts: 1 flower, plus 2 satellite blooms at Adept, 4 at Celestial.'],
    ['eclipsemantle', 'Eclipse Mantle', 'shield', 28, 8, 'An eclipsed moon wraps you in a shadow mantle that absorbs damage: a shield of 10% of max HP for 6 s (14% for 7 s at Adept, 18% for 8 s at Celestial). Recasting keeps the larger shield.'],
    ['witchsbrand', "Witch's Brand", 'eye', 26, 3.2, 'A demonic seal brands the monsters below: -15% defence and -20% speed for 6 s (-20% / -25% for 7 s at Adept, -25% / -30% for 8 s at Celestial); each brand explodes for Dark damage when it expires.'],
    ['dracula', 'Dracula', 'feather', 28, 6, 'Your pet becomes a vampire bat and dives on the monsters, biting and siphoning their blood: each successful bite heals 6% of max HP. 2 dives, 3 at Adept, 4 at Celestial.'],
    ['demonblade', 'Demon Blade', 'crescent', 28, 6, 'Your pet summons a cursed greatsword of darkness and unleashes a flowing combo; each connecting swing costs 2% of its HP: 3 swings, 5 at Adept, 7 at Celestial.'] ],
  ult: [
    ['hollowmoon', 'Dark Side of the Moon', 'nova', 90, 18, 'A great dark sphere forms over the aim ringed by a silver corona; pulses hammer the monsters beneath it, then it detonates and the world turns negative for a heartbeat.'],
    ['umbraheart', 'Umbra Heart', 'orb', 95, 20, 'A massive heart of glossy shadow hovers over the aim, dripping liquid darkness into a damaging pool, then ruptures: 7 s, 9 s at Adept, 12 s at Celestial.'],
    ['thriller', 'Thriller', 'claw', 100, 30, 'Undead Cocopets rise from the ground and claw on their own and echo every normal attack at full strength for 30 s, then rush the monsters and explode: 3, 6 at Adept, 10 at Celestial.'],
    ['annihilation', 'Annihilation', 'nova', 100, 50, 'Six ritual circles fire six missiles into one immense overhead light, which strikes down in the strongest explosion of the element.'],
    ['requiem', 'Requiem', 'crescent', 95, 20, 'Enormous gothic scythes emerge from dark portals and reap the battlefield with heavy sweeps, violet shadow trailing their steel: 1, 3 at Adept, 5 at Celestial.'],
    ['doomsday', 'Doomsday', 'meteor', 100, 40, 'One colossal meteor of dark energy plunges from the sky and detonates on the monsters; the world turns negative for an instant at the impact.'],
    ['deadscream', 'Dead Scream', 'skull', 100, 43, 'A huge vibrating skull hovers over the pet and screams pulses of dark energy into nearby monsters, fearing and stunning them, then bursts: 7 s, 12 s at Adept, 20 s at Celestial.'],
    ['blackrose', 'Black Rose Compass', 'thorns', 95, 20, 'Four thorn-needles form round the aim and strike inward in pairs; a rose of folded shadow opens for the final burst.'],
    ['finaleclipse', 'Final Eclipse', 'orb', 100, 45, 'A raven-winged demon drops from a black sphere over the monsters, charges it with raised hands and hurls it down in one devastating impact.'],
    ['eventide', 'Eventide Spiral', 'vortex', 100, 22, 'A towering corkscrew of darkness forms at the aim; it unwinds from the top, each coil an expanding wave.'],
    ['dayofthedead', 'Day of the Dead', 'flower', 100, 120, 'A marigold circle blooms and every fallen teammate rises as a spirit at 40% HP (50% Adept, 60% Celestial): together they unleash their Ultimates, then both Strongs, fight for 8 s (11 s, 14 s) and return to rest.'] ,
    ['susanoo', 'Susano O', 'crescent', 100, 240, 'Your pet summons Susano O, a towering dark samurai robot, and pilots it from a cockpit in its chest for 35 s, gliding 35% faster: Dodge becomes Glides, a spinning sword sweep, and the Strongs become Death Bombs, five dark energy bombs flung across the battlefield that sink into magic circles and explode in turn, and Dark Spikes, obsidian formations bursting from the ground. Ult becomes Transform: the robot folds into a blade-winged airship you fly for 20 s, with Dive, one Strong, Shockwave Pulsar, and Dark Messiah, the strongest attack in the game, once the shared meter is full. Cooldown 4 min, starting when you dismount.']] },
  fire: { strong: [
    ['emberkoi', 'Ember Koi', 'twin', 24, 2.4, 'Two fish of flame circle you, then swim through the air to the target and cross in a spiral burst.'],
    ['cinderfan', 'Ring of Fire', 'orbit', 30, 23, 'A massive ring of engraved, burning metal spins round you, glowing with fire and red aetherial energy, and burns every monster it touches: 10 s, 13 s at Adept, 16 s at Celestial.'],
    ['furnaceseed', 'Furnace Seed', 'burst', 26, 3, 'A glowing coal lands at the aim, cracks as heat builds, and erupts; the ground burns a while.'],
    ['moltenlash', 'Molten Lash', 'crescent', 24, 2.6, 'A ribbon of molten fire whips across the aimed arc and snaps at its tip.'],
    ['phoenixtalon', 'Phoenix Talon', 'claw', 26, 2.8, 'Three flaming claw marks fall across the aim and flare where they cross.'],
    ['firewheel', 'Firewheel Skip', 'boom', 24, 2.6, 'A spinning wheel of flame bounces along the ground, scorching at each contact.'],
    ['mandala', 'Burning Mandala', 'flower', 26, 2.8, 'A blazing mandala opens behind you and you fire glowing rings of fire at the monsters: 8 rings, 12 from Adept, 18 at Celestial.'],
    ['salamander', 'Salamander Rush', 'dash', 24, 2.6, 'A salamander of flame darts along your aim, weaving, and coils into an explosion at the end.'],
    ['hearthburst', 'Hearthburst', 'nova', 26, 2.8, 'Flames gather at your feet and roll outward as a low circular wave.'],
    ['matchstars', 'Falling Matchstars', 'stars', 26, 3, 'Sparks fan upward and fall on three marked spots as tiny comets.'] ],
  ult: [
    ['armageddon', 'Armageddon', 'flame', 90, 18, 'Swirling beams of firelight fall from a vortex of fire and sweep the battlefield, setting monsters alight while embers drift up: 4 s, 4 beams at Adept. At Celestial it becomes Super Armageddon: 6 beams for 7 s.'],
    ['embers', 'Festival of a Thousand Embers', 'stars', 90, 18, 'Fire lanterns rise in tiers over the aim and open in turn, raining grouped sparks on marked spots, then burst together.'],
    ['crucible', 'Solar Crucible', 'burst', 95, 20, 'A bowl of molten plates forms over the aim holding a fire core; flames pour through, then the plates open and drop it.'],
    ['dragonkiln', 'Dragonkiln Procession', 'dragon', 100, 22, 'Furnace rings appear along the aim; a flame dragon threads them, growing at each, and coils round the last to detonate.'],
    ['crimsonlotus', 'Crimson Lotus Forge', 'flower', 95, 20, 'Molten petals rise round the aim and unfold into a fire lotus; its bud erupts last.'],
    ['infernocarousel', 'Inferno Carousel', 'orbit', 95, 20, 'Flame blades orbit a column at several heights; the column compresses and flings them out ring by ring.'],
    ['fallingsuns', 'Crown of Falling Suns', 'meteor', 95, 20, 'Blazing spheres gather into a crown overhead, each falling on a marked spot, then the crown itself descends.'],
    ['apocalypse', 'Apocalypse', 'nova', 100, 22, 'A huge red fireball gathers over the aim, then explodes in a magical blast of fire and fireworks: the strongest fire there is.'],
    ['ninetails', 'Nine-Tailed Conflagration', 'claw', 100, 22, 'Nine flame tails unfurl behind you and lash the ground ahead one by one, then braid into one spiral lance.'],
    ['paperflames', 'World of Paper Flames', 'flame', 95, 20, 'Sheets of flame unfold into banners round the aim and sweep the monsters as their edges burn, then fold into one shape and burst.'] ,
    ['nidhogg', 'Nidhogg', 'dragon', 100, 120, 'Your pet summons Nidhogg, a vast crimson dragon of living scale and furnace machinery, and rides it for 20 s (25 s at Adept, 35 s at Celestial), flying freely over the land, water and open sky: Dodge becomes a zero-cooldown Dive Bomb, the Strongs become Fireballs (1 / 2 / 3) and Flare (10 / 20 / 30 fire lances), and damage fills an Ultima meter for a dorsal ring charge, a colossal fire beam and an explosion like a nuclear blast. Cooldown starts when you dismount.'],
    /* v450 SF: Snake Flame (20k6j model, 20k6k move; six-star only, ELEM_SIX) */ ['snakeflame', 'Snake Flame', 'dragon', 100, 30, 'A ring of embers opens at the aim and a gigantic serpent of living flame surges through it, coiling round the battlefield for six seconds while the fire inside its coils burns every half second, then collapses into an engulfing fireball. You keep full control while it coils. Wider at Adept (+15%) and Celestial (+30%, richer crests and a grander fireball).']] },
  water: { strong: [
    ['ribbonfin', 'Ribbonfin', 'wave', 24, 2.4, 'A water ribbon curls into a fish and darts forward; it wraps the target once and bursts.'],
    ['tideglass', 'Tideglass Orb', 'orb', 24, 2.6, 'A clear sphere of water rolls slowly through the monsters, then stretches up and splashes.'],
    ['crescenttide', 'Crescent Tide', 'crescent', 26, 2.8, 'Crescent water sheets orbit you, then peel away through the monsters: more crescents as you evolve.'],
    ['rainneedle', 'Rainneedle Fan', 'fan', 24, 2.6, 'A sheet of water hangs before you and separates into a fan of piercing needles.'],
    ['whirlpool', 'Whirlpool Step', 'vortex', 26, 3.2, 'A spiral pool turns at the aim, drawing monsters in and scouring them, then a column rises and collapses.'],
    ['bubblesnare', 'Bubble Spray', 'bubbles', 26, 3, 'A great bubble floats to the target and encloses the monsters there, slowing them until it pops.'],
    ['waterwheel', 'Waterwheel Strike', 'boom', 26, 2.8, 'Curved blades of water form a wheel that surges forward, striking as it rolls.'],
    ['twinundertow', 'Twin Undertow', 'twin', 26, 2.8, 'Two streams travel either side of your aim and curve together in an upward splash.'],
    ['pearlburst', 'Pearlburst Volley', 'volley', 24, 2.6, 'Three pearls of water hover beside you and fire one by one, droplets scattering on impact.'],
    ['basin', 'Falling Basin', 'slam', 26, 3, 'A floating bowl of water forms over the aim and tips, pouring down as a waterfall.'] ],
  ult: [
    ['mayhem', 'Mayhem', 'wave', 100, 21, 'Catastrophe in water: sweeping columns of swirling water fall from the sky and rove the battlefield, rings surging and bubbles bursting.'],
    ['lotusbloom', 'Lotus Bloom', 'flower', 95, 20, 'A giant rotating lotus of water blooms and bursts again and again where it was cast: six bursts at Celestial, the last the biggest.'],
    ['aquaillusion', 'Shiny Aqua Illusion', 'stars', 95, 26, 'A starry dark-water field curses every monster on it: held still, taking 20% more damage, then bursting for 20% of what it took. 5 s, 7 s at Adept, 10 s at Celestial.'],
    ['deepbluesea', 'Deep Blue Sea', 'orbit', 100, 22, 'Ringed spheres of luminous water, like tiny ocean planets, sweep through the arena and devastate the monsters in their path: 1 sphere, 3 at Adept, 5 at Celestial.'],
    ['rhapsody', 'Aqua Rhapsody', 'bubbles', 90, 24, 'Luminous strings, floating notes and water ripples gently heal you over time: 16 s at Celestial.'],
    ['abyssalspiral', 'Abyssal Spiral', 'vortex', 95, 20, 'A deep-blue whirlpool lifts a hollow tower of spiralling water ribbons, drawing monsters in, then collapses inward into a pressure burst: seven ribbons at Celestial.'],
    ['bubblereverie', 'Bubble Reverie', 'bubbles', 90, 18, 'Large pearlescent bubbles gather in floating arcs round you, then launch along curved paths and burst on the monsters: eighteen at Celestial.'],
    ['heavenfall', 'Heavenfall', 'beam', 95, 20, 'Huge luminous rings open overhead and pour powerful waterfalls onto the monsters: five in a sweeping cascade at Celestial.'],
    ['neptunetrident', "Neptune's Trident", 'lance', 100, 22, 'A giant trident emerges from a rippling sky and plunges into the ground, cracking it open in a vast water explosion; at Celestial ten smaller tridents rain down after it.'],
    ['jellyfish', 'Jellyfish Aurora', 'bubbles', 95, 20, 'Giant jellyfish of water descend over the aim, tendrils sweeping lanes beneath; their bells contract together.'],
    ['jaws', 'Jaws', 'wave', 100, 150, 'Your pet summons Jaws, a flying mechanical shark, and rides it for 60 s. Water Bombs rain on the enemies and Water Ray leaves Tidal Pools (up to three, five at Celestial); after the fifth pool Jaws unfolds into Leviathan, a flying siege submarine whose Depth Charge and Maelstrom spend the pools for far bigger blasts. Damage fills one gauge for Shark Attack: a starry ocean, a beam through the ground and colossal spirit jaws that snap shut.'],
    /* v450 MD: Moby Dick (20k7q model, 20k7r move; six-star only, ELEM_SIX); v455 MD2: the description of the reworked dive and tail-slap */ ['mobydick', 'Moby Dick', 'wave', 100, 40, 'The battlefield becomes a dark, starry ocean under a shining aqua surface. Moby Dick, an enormous spirit whale, swims in beneath it, breaches in a great arc, dives back head first and brings its giant flukes down in a crushing tail-slap at your target, launching tidal rings across the arena: 1 ring, 2 at Adept, 3 at Celestial. Your pet keeps moving and fighting while it does. Cooldown 40 s.'] ] },
  ice: { strong: [
    ['antler', 'Crystal Antler', 'thorns', 24, 2.4, 'Branching ice antlers grow along a short path ahead and shatter outward.'],
    ['skate', 'Glacier Skate', 'crescent', 24, 2.6, 'A smooth blade of ice slides low across the floor, then tilts up and fractures into a fan.'],
    ['snowbell', 'Snowglass Bell', 'burst', 26, 3, 'A thin bell of ice forms over the aim; a frost ring climbs it, and it cracks into curved fragments.'],
    ['frostloom', 'Frostneedle Loom', 'fan', 24, 2.6, 'Two staggered rows of ice needles fire alternately in a woven pattern.'],
    ['snowfall', 'Thousand-Wing Snowfall', 'feather', 26, 2.8, 'Crystal moths rise from a column of snow and dive in waves as shards; the rest form two great wings that close and shatter.'],
    ['rimecoil', 'Rimecoil', 'vortex', 26, 3, 'A ribbon of frost winds up the target growing crystal plates that slow it, then snap outward. At Celestial it is three times the size.'],
    ['pendulum', 'Icicle Pendulum', 'hammer', 26, 2.8, 'A long icicle swings forward through a broad arc and shatters at its lowest point.'],
    ['dominoes', 'Polar Dominoes', 'twin', 26, 2.8, 'A line of ice plates rises toward the aim and topples in a chain of shattering blows.'],
    ['hoarfrost', 'Hoarfrost Halo', 'spin', 26, 2.8, 'A ring of ice blades turns once round you, then expands outward.'],
    ['absolutewinter', 'Heart of Absolute Winter', 'snow', 28, 3, 'A faceted ice heart beats above the aim, each pulse frosting the ground and raising crystals; it opens on a core that releases the last wave.'],
    /* v742 PL: four strong attacks of the Dragoon's ice for pets (31ym8, 31ym8c PET_LANCE; six-star only, ELEM_SIX; new to the pool: ELEM_JOINED) */
    ['tailthrust', 'Tailwind Thrust', 'g_tail', 26, 3, 'Your pet slides up to the nearest monster and thrusts a lance of ice through everything behind it. Within 2 s of landing a jump attack or High Dive, the point erupts for a second, wider blast. Every blow hits twice.'],
    ['iciclestance', 'Icicle Stance', 'g_stance', 26, 7, 'Your pet braces behind a wall of ice blades for 1 s and takes 55% less damage from the front, then thrusts down the line. If it blocked a hit, the line also freezes for 1.5 s (bosses are only slowed). Every blow hits twice.'],
    ['permafrost', 'Permafrost Needle', 'g_needle', 26, 3, 'A worm of clear ice drills down a tight line. Monsters that are already slowed or frozen take about 40% more. All it hits are slowed for 3 s. Every blow hits twice.'],
    ['highdive', 'High Dive', 'g_dive', 28, 6.5, 'Your pet leaps up on wings of ice, dives on the target with its lance and springs back to where it stood. The flower of frost it leaves slows monsters for 4 s. Every blow hits twice.'],
    /* v755: her new Strong too */ ['coldplay', 'Coldplay', 'g_cold', 28, 6.5, 'Your pet sweeps its lance twice round itself in a great whirl of cold blue light, one hit each. The first raises a ring of ice crystals, the second shatters it. Slowed or frozen monsters take about 40% more. Slows for 3 s.'] ],
  ult: [
    ['frozenorrery', 'Frozen Orrery', 'orbit', 95, 20, 'Nested rings of ice turn round a blue core, detach and sweep down; the core splits into icicles that fall in turn. At Celestial: three times bigger, a far wider area, three times the damage.'],
    ['diamonddust', 'Diamond Dust', 'vortex', 90, 18, 'A frost spiral blooms into a spinning ice flower inside a travelling cyclone of diamonds: 1 vortex, 2 at Adept, 3 enormous ones at Celestial.'],
    ['frozenswords', 'Frozen Swords', 'lance', 95, 20, 'Colossal swords of ice crystallise overhead and impale the ground, sending waves of ice out: 2 swords, 3 at Adept, 5 at Celestial with a giant last blade.'],
    ['letitgo', 'Let It Go', 'orb', 95, 20, 'A giant orb of ice hovers over a freezing field and fires icy rays at the monsters: 5 s, 8 s at Adept, 12 s at Celestial.'],
    ['absolutezero', 'Absolute Zero', 'beam', 95, 20, 'A giant crystal forms above you inside turning rings of ice and fires a massive frost beam.'],
    ['glacialonslaught', 'Glacial Onslaught', 'gem', 95, 20, 'Huge spinning ice crystals launch from behind you in waves and burst into fans of shards: 3, 5 at Adept, 9 at Celestial.'],
    ['frozensingularity', 'Frozen Singularity', 'nova', 95, 20, 'Ice rings compress a crystal core until it detonates in a broad wave of ice: 2 rings, 3 at Adept, 5 at Celestial.'],
    ['frozenvortex', 'Frozen Vortex', 'vortex', 95, 20, 'A swirling vortex of cold ice blades drives forward, slicing through the monsters: 1 vortex, 4 at Celestial lasting 3 s longer.'],
    ['catastrophe', 'Catastrophe', 'snow', 100, 21, 'Swirling beams of ice light fall from the sky and sweep the battlefield while snow falls: 5 s, 10 beams for 10 s at Celestial.'],
    ['iceage', 'Ice Age', 'meteor', 100, 22, 'A giant crystal falls from the sky and bursts in waves of blue light; crystals sprout from the ground for more damage and freeze for 3 s. The ultimate ice spell.'],
    ['fenrir', 'Fenrir', 'dash', 100, 120, 'Your pet summons Fenrir, a giant mechanical ice wolf that folds into a motorcycle, and rides it for 20 s (25 s at Adept, 35 s at Celestial). Drift attacks and switches form; Ice Cannon fires paired crystal shells; the bike somersaults, the wolf rolls as a spinning wheel. A full gauge unlocks one finisher: Diamond Dust on the bike, the five-second Frozen beam as the wolf.'],
    /* v736 PL: four ultimates of the Dragoon's ice for pets (31ym8, 31ym8b PET_LANCE; six-star only, ELEM_SIX; new to the pool: ELEM_JOINED) */
    ['constellation', 'Falling Constellation', 'g_stars', 100, 24, 'Five stars light up in the sky and each becomes a lance of ice. They chase your target one after another and burst round it. Then the five run together into one great star that falls on the last spot. Every blow hits twice.'],
    ['horizon', 'Frostbite Horizon', 'g_horizon', 100, 24, 'A silver front of ice sweeps the ground ahead and freezes monsters for 2 s (bosses are only slowed). Your pet flips high over it, its lance growing, and one cut from edge to edge shatters the frozen field. Every blow hits twice.'],
    ['winterwyvern', 'Winter Wyvern', 'g_wings', 100, 28, 'A wyvern of crystal ice rises behind your pet. Its wings rake two crossing lanes into the ground. Then pet and wyvern dive together and shatter the crossing. Every blow hits twice: aim the centre to land them all.'],
    ['lastavalanche', 'The Last Avalanche', 'g_avalanche', 100, 28, 'Your pet splits a wall of glacier ice. Four shelves roll down the lane and push the pack ahead. The last one rises along the whole path, folds over and buries it. Every blow hits twice.'],
    /* v755 PL */ ['heavensward', 'Heavensward', 'g_heaven', 100, 28, 'A magic circle draws monsters in while your pet shoots up through rings of spirit light. It turns over at the top and falls as a shooting star. Star and circle strike one after the other, and giant crystals burst out of the ground.'] ] },
  thunder: { strong: [
    ['forkedfang', 'Forked Fang', 'twin', 24, 2.4, 'Two lances of lightning twist round one path and split before impact, or converge on one monster.'],
    ['stormbead', 'Stormbead Chain', 'bolt', 26, 2.8, 'Charged beads form round the target and discharge from monster to monster.'],
    ['voltscythe', 'Volt Scythe', 'crescent', 24, 2.6, 'A curved blade of lightning forms along your sweep and travels a short way as a cone.'],
    ['thunderpin', 'Thunderpin', 'lance', 26, 3, 'A charged spike lands at the aim; arcs crawl down it and it sends three pulses into the ground around.'],
    ['railflash', 'Railflash', 'beam', 26, 2.8, 'Two rails of light appear along the aim and a bolt races between them, piercing everything.'],
    ['staticblossom', 'Static Blossom', 'flower', 26, 3, 'Electrical branches sprout from a point on the ground into a network, and one pulse runs through it.'],
    ['arcboomerang', 'Arc Boomerang', 'boom', 26, 2.8, 'A V of plasma flies out turning slowly and curves back to you, striking both ways.'],
    ['sparkstep', 'Sparkstep Echo', 'dash', 24, 2.6, 'You dash with a short strike; a charged outline stays where you stood and detonates.'],
    ['capacitor', 'Capacitor Crush', 'hammer', 26, 3, 'Two charged plates appear either side of the target and close, arcing, then clap together.'],
    ['stormthread', 'Stormthread Volley', 'volley', 24, 2.6, 'Threads tie you to needles hovering ahead; they fire in quick succession, the last a branching star.'] ],
  ult: [
    ['flash', 'Lightning Flash', 'dash', 90, 18, 'You crouch, charge and launch through the monsters in lightning dashes, each leaving a plasma ribbon and an afterimage: 4 dashes, 8 at Adept, 16 at Celestial.'],
    ['thunderstorm', 'Thunderstorm', 'bolt', 95, 20, "A storm canopy gathers over the aim; tendrils rise to meet bolts falling in a building rhythm, then a great finishing strike: 6, 10, 16 at Celestial through the storm's eye."],
    ['widepressure', 'Sparkling Wide Pressure', 'spin', 90, 18, 'Rolling thunder wheels launch in a staggered fan, weaving through the monsters and spraying sparks: 4 wheels, 10 at Adept, 16 at Celestial.'],
    ['ragnarok', 'Ragnarok', 'hammer', 100, 22, 'A colossal spirit hammer of lightning assembles over the aim and swings down: one immense electric explosion that paralyses for 10 seconds.'],
    ['supreme', 'Supreme Thunder', 'orbit', 95, 20, 'Living lightning spheres orbit you for 10 seconds, darting out to zap monsters that come close: 4 spheres, 8 at Adept, 12 at Celestial.'],
    ['glory', 'Edge of Glory', 'crescent', 95, 20, 'Two immense wings of lightning blades unfold behind you, sweep the monsters and cross into a travelling X-slash: more feathers and sweeps as you evolve.'],
    ['heavensbow', "Heaven's Bow", 'lance', 95, 20, 'A gigantic bow of lightning forms beside you: a fan of arrows, then one immense piercing arrow: 3 arrows, 5 at Adept, 9 at Celestial.'],
    ['lotus', 'Thunder Lotus', 'flower', 95, 20, 'A seed of lightning grows into a vast lotus of electricity round the monsters; pulses climb its petals: 6 petals, 2 rings at Adept, 3 at Celestial.'],
    ['butterfly', 'Butterfly Tempest', 'feather', 95, 20, 'Razor-winged lightning butterflies spiral up and strike, then join into one great butterfly: 6, 12 at Adept, 24 at Celestial.'],
    ['worldsplitter', 'Worldsplitter', 'beam', 100, 22, 'You strike the ground: a fault runs through the monsters, then erupts outward as a travelling curtain of lightning: more branches as you evolve.'] ,
    ['beastmachine', 'Beast Machine', 'fist', 100, 120, 'Your pet hammers together a hulking bronze-and-gold mechanical beast in a cloud of smoke and rides it for 20 s (25 s at Adept, 35 s at Celestial): Dodge becomes a heavy Jump with a lightning shockwave, the Strongs become Homing Missiles (10 / 15 / 20) and Heaven\'s Wrath (1 / 2 / 3 ground-pounding strikes), and damage fills a Judgement Day meter for a leap, impalement, lightning-sphere storm and final burst. Cooldown starts when you leave the machine.'],
    /* v451 TM: Tiamat (20k9l model, 20k9m move; six-star only, ELEM_SIX); v457 TM4: the flight, the bolts, the twirl */ ['tiamat', 'Tiamat', 'bolt', 100, 45, 'Forks of lightning converge into Tiamat, an immense serpent-dragon of pure lightning. It flies around the battlefield shooting lightning bolts down at the enemies below (6, 8 at Adept, 10 at Celestial), twirls up into the sky as the charge runs up into its jaws, then plunges head first onto the aim, erupting in one enormous electrical discharge; a branching pattern spreads over the ground and sends out aftershock pulses: 1, 2 at Adept, 3 at Celestial. Your pet keeps moving and fighting while it does. Cooldown 45 s.']] },
};
const ELEM_LIST = {}; for (const e in ELEM_MOVES) { ELEM_LIST[e] = {}; for (const s of ['strong', 'ult']) ELEM_MOVES[e][s].forEach((row, i) => { ELEM_LIST[e][(s === 'ult' ? 'ey_' : 'ex_') + row[0]] = { el: e, slot: s, key: row[0], i, name: row[1], glyph: row[2], cost: row[3], cd: row[4], desc: row[5], lv: (s === 'ult' ? ELEM_ULT_LV : ELEM_STRONG_LV)[i] }; }); }
/* (v391 K) THE SIX-STAR LISTS: each element's Strongs and Ultimates that only a six-star pet can be born with (or inherit
   by fusion). They are left out of the five-star lists: a five-star pet's pool is every move of its element NOT listed
   here. Ids are the first column of ELEM_MOVES above. Edit freely: a pet already rolled keeps the move it has (p.skills);
   only new rolls follow the edited lists. (20k1s-skills.js has the pools and the roll.) */
const ELEM_SIX = {
  fire: { strong: ['mandala', 'cinderfan', 'furnaceseed'], ult: ['nidhogg', 'apocalypse', 'armageddon', 'snakeflame' /* v450 SF */] },
  water: { strong: ['whirlpool', 'pearlburst', 'waterwheel'], ult: ['jaws', 'mayhem', 'aquaillusion', 'mobydick' /* v450 MD */] },
  ice: { strong: ['absolutewinter', 'rimecoil', 'snowfall', 'tailthrust', 'iciclestance', 'permafrost', 'highdive' /* v742 PL */, 'coldplay' /* v755 */], ult: ['iceage', 'fenrir', 'catastrophe', 'constellation', 'horizon', 'winterwyvern', 'lastavalanche' /* v736 PL */, 'heavensward' /* v755 */] },
  thunder: { strong: ['sparkstep', 'staticblossom', 'stormthread'], ult: ['beastmachine', 'ragnarok', 'thunderstorm', 'tiamat' /* v451 TM */] },   // (Ragnarok here is Thunder's Ult, not the 5★ star-pool Ragnarok)
  wind: { strong: ['cyclone', 'seedburst', 'windblades'], ult: ['belladonna', 'pandemonium', 'terribletornado', 'goldeneagle' /* v451 GE */] },
  earth: { strong: ['rebuttal', 'godshand'], ult: ['genbu', 'coronation', 'rocky'] },   // (v417: God's Hand 6-star only; Quarry/Rosary replaced by Ball Crusher/Rapid Fire in the normal pool, the user 2026-11-19)
  light: { strong: ['lovebombs', 'sweetheartstamp', 'loveshock'], ult: ['sportscar', 'sunflare', 'salvation'] },
  dark: { strong: ['demonblade', 'dracula', 'eclipsemantle'], ult: ['susanoo', 'dayofthedead', 'annihilation', 'finaleclipse'] },
};
for (const e in ELEM_SIX) for (const s of ['strong', 'ult']) ELEM_SIX[e][s].forEach(k => { if (!ELEM_LIST[e] || !ELEM_LIST[e][(s === 'ult' ? 'ey_' : 'ex_') + k]) console.warn('ELEM_SIX: no ' + e + ' ' + s + ' "' + k + '"'); });
/* v736 PL: moves that joined a pool after pets had been rolled from it, and with which age of the pools (SKILL_POOL_V, 04-state). A pet's skills are written down at its first save and loading, but until then they follow from its seed
   and the pool's length: one born before (p.poolV less than the move's) still rolls from the pool it was born under (rollSkills, 20k1s) */
const ELEM_JOINED = { 'e:ice:constellation': 1, 'e:ice:horizon': 1, 'e:ice:winterwyvern': 1, 'e:ice:lastavalanche': 1, /* v742 */ 'e:ice:tailthrust': 2, 'e:ice:iciclestance': 2, 'e:ice:permafrost': 2, 'e:ice:highdive': 2, /* v755 */ 'e:ice:heavensward': 3, 'e:ice:coldplay': 3 };
const elemId = (el, key) => `e:${el}:${key}`;
/* (v370) moves replaced in place: an old key reads as the move now in its row, so a pet that had it equipped keeps the slot */
const ELEM_ALIAS = { earth: { rosary: 'rapidfire', quarry: 'ballcrusher', geode: 'godshand', basalt: 'mercuryhammer' },   // (v417)
  wind: { silkstream: 'gust', courier: 'flumes', updraft: 'windblades', shears: 'boomerang', pearl: 'seedburst', galestair: 'featherfall', featherstorm: 'garuda', zephyr: 'swallow', needle: 'sanctuary', tailwind: 'cyclone' } };
const elemParse = id => { if (typeof id !== 'string' || id.slice(0, 2) !== 'e:') return null; let [, el, key] = id.split(':'); const M = ELEM_LIST[el]; if (!M) return null; const al = ELEM_ALIAS[el]; if (al && al[key] && !M['ex_' + key]) key = al[key]; return M['ex_' + key] || M['ey_' + key] || null; };
const petStars = p => starsOf(rarityOf(formOf(p)));
/* may this pet learn this move: its own element, its level, and (an Ultimate) its stars */
function elemLock(mv, p) {
  if (!mv || !p) return 'no';
  if (petElement(p) !== mv.el) return 'element';
  if (mv.slot === 'ult' && petStars(p) < ELEM_ULT_STARS) return 'stars';
  if (!(st && st.devMoves) && (p.dlv || 1) < mv.lv) return 'level';
  return '';
}
/* the ability an elemental move is in a pet's kit (like innateAbility / cardAbility) */
function elemAbility(mv, slot, p) {
  const grow = 1 + 0.05 * (((p && p.stage) || 1) - 1), stars = p ? petStars(p) : 3, sm = mv.slot === 'ult' ? (stars >= 6 ? 1.5 : 1.25) : (stars >= 6 ? 1.5 : stars >= 5 ? 1.25 : stars >= 4 ? 1.1 : 1);
  return { slot: slot || mv.slot, own: true, elem: true, id: elemId(mv.el, mv.key), key: (mv.slot === 'ult' ? 'ey_' : 'ex_') + mv.key, name: mv.name, glyph: mv.glyph, el: ELEM_AB[mv.el], e8: mv.el, mult: grow * sm * (mv.slot === 'strong' ? ELEM_STRONG_MULT : 1), cost: mv.cost, cd: mv.cd, desc: mv.desc, lv: mv.lv, star: stars, evo: (p && p.stage) || 1 };
}
const elemMovesFor = (p, slot) => Object.values(ELEM_LIST[petElement(p)] || {}).filter(m => m.slot === slot);

/* ---------- the toolkit and the runner ---------- */
const ELEM_IMPL = {};   // ELEM_IMPL[element] = { strong: { key(C, H) }, ult: { key(C, H) } }, filled by the element files
const DunElem = (() => {
  const TAU = Math.PI * 2;
  function create(X) {
    const me = X.me, g = X.g, mons = X.mons, fx = [];
    const Q = () => (st && st.lowFx ? 0.35 : 1), n = k => Math.max(1, Math.round(k * Q()));
    const living = () => mons.filter(m => !m.dead && !m.under && !m.falling && !m.fobj);
    const near = (x, y, r) => living().filter(m => Math.hypot(m.x - x, m.y - y) < r + m.r);
    const sortNear = (x, y, list) => (list || living()).slice().sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y));
    const sp = (a, v) => [Math.cos(a) * v, Math.sin(a) * v];
    const add = o => { const f = Object.assign({ t: 0, life: 1 }, o); fx.push(f); return f; };
    const rgba = (h, a) => { const [r, g2, b] = hexRGB(h); return `rgba(${r},${g2},${b},${Math.max(0, Math.min(1, a))})`; };
    const angTo = (x, y, x2, y2) => Math.atan2(y2 - y, x2 - x);
    const wrap = d => { while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
    const walk = (x, y) => X.walkPoint(x, y, me);
    /* --- hits by shape (every monster once per call) --- */
    const hitArea = (x, y, r, dmg, o) => X.hitArea(x, y, r, dmg, o);
    function hitLine(x, y, a, len, w, dmg, o) { let k = 0; for (const m of living()) { const rx = m.x - x, ry = m.y - y, al = rx * Math.cos(a) + ry * Math.sin(a), of = Math.abs(-rx * Math.sin(a) + ry * Math.cos(a)); if (al > -m.r && al < len + m.r && of < w / 2 + m.r) { X.hitMon(m, dmg, o); k++; } } return k; }
    function hitCone(x, y, a, len, spread, dmg, o) { let k = 0; for (const m of living()) { const d = Math.hypot(m.x - x, m.y - y); if (d < len + m.r && Math.abs(wrap(angTo(x, y, m.x, m.y) - a)) < spread + (d > 0.1 ? Math.asin(Math.min(1, m.r / Math.max(d, m.r))) * 0.6 : 1)) { X.hitMon(m, dmg, o); k++; } } return k; }
    function hitRing(x, y, r0, r1, dmg, o) { let k = 0; for (const m of living()) { const d = Math.hypot(m.x - x, m.y - y); if (d + m.r > r0 && d - m.r < r1) { X.hitMon(m, dmg, o); k++; } } return k; }
    /* --- control that respects a boss (no displacement, shorter slows); a monster's `still` stays put --- */
    function pull(m, x, y, step) { if (m.boss || m.still || m.dead) return false; const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy); if (d < 0.25) return false; const s = Math.min(step, d); X.moveEnt(m, dx / d * s, dy / d * s, 0); return true; }
    function push(m, x, y, step) { if (m.boss || m.still || m.dead) return false; const dx = m.x - x, dy = m.y - y, d = Math.hypot(dx, dy) || 1; X.moveEnt(m, dx / d * step, dy / d * step, 0); return true; }
    function slow(m, t) { if (m.dead) return; m.chill = Math.max(m.chill || 0, m.boss ? Math.min(t, 1.2) : t); }
    function lift(m, t, h) { if (m.dead) return; if (m.boss || m.still) { m.stun = Math.max(m.stun || 0, t * 0.25); return; } m.stun = Math.max(m.stun || 0, t + 0.2); if (m.hop || m.lifted) return; m.lifted = true;
      add({ life: t, update(dt, f) { if (m.dead) { f.life = 0; return; } m.z = Math.sin(Math.min(1, f.t / t) * Math.PI) * (h || 1.2); }, onEnd() { m.z = 0; m.lifted = false; } }); }
    function bind(m, t) { if (m.dead) return; if (m.boss) m.chill = Math.max(m.chill || 0, Math.min(t, 1.5)); else m.freeze = Math.max(m.freeze || 0, t); }
    /* --- pet-side warnings (the element's colour: never the red of a monster's) --- */
    const warn = (x, y, r, life, col, fn) => X.zones.push({ kind: 'warn', x, y, r, life, max: life, own: 'pet', color: col, fn });
    const warnLine = (x, y, a, len, w, life, col, fn) => X.zones.push({ kind: 'warn', shape: 'line', x, y, a, len, w, life, max: life, own: 'pet', color: col, fn });
    const warnCone = (x, y, a, len, spread, life, col, fn) => X.zones.push({ kind: 'warn', shape: 'cone', x, y, a, len, spread, life, max: life, own: 'pet', color: col, fn });
    const fire = (x, y, r, life, dps, el) => X.zones.push({ kind: 'fire', x, y, r, life, max: life, dps, tick: 0, own: 'pet', el: el || 'fire' });
    /* --- particles (thinned by Fewer effects) --- */
    const P = o => X.part(o);
    function burst(x, y, kind, k, o) { for (let i = 0; i < n(k); i++) { const a = Math.random() * TAU, v = (o.v || 5) * (0.4 + Math.random() * 0.8); P(Object.assign({ kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * (o.flat ? 0.6 : 1) - (o.up || 0), life: (o.life || 0.5) * (0.6 + Math.random() * 0.6), max: o.life || 0.5, size: o.size || 3, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 10, g: o.g || 0, drag: o.drag || 0, color: Array.isArray(o.color) ? o.color[i % o.color.length] : o.color }, o.extra || {})); } }
    const glowAt = (x, y, size, life, col, alpha) => P({ kind: 'glow', x, y, vx: 0, vy: 0, life, max: life, size, color: col, alpha });
    const flareAt = (x, y, size, life, col) => P({ kind: 'flare', x, y, vx: 0, vy: 0, life, max: life, size, color: col });
    /* --- drawing: all in screen pixels; T is a tile. The ground is seen from above and ahead: a floor circle is an
       ellipse squashed to 0.55; height above the floor goes up the screen --- */
    const GY = 0.55;
    function floorEllipse(c, x, y, r, ry) { c.beginPath(); c.ellipse(x, y, r, ry != null ? ry : r * GY, 0, 0, TAU); }
    function poly(c, pts, close) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); if (close !== false) c.closePath(); }
    /* a shaded block: top face, a lit side and a dark side, the game's outline */
    function block(c, x, y, w, h, d, top, side, dark) { const g2 = c.createLinearGradient(x - w / 2, y - h, x + w / 2, y); g2.addColorStop(0, side); g2.addColorStop(0.6, side); g2.addColorStop(1, dark); c.fillStyle = g2; c.fillRect(x - w / 2, y - h, w, h); c.fillStyle = dark; c.fillRect(x + w / 2 - w * 0.28, y - h, w * 0.28, h); c.fillStyle = rgba('#FFFFFF', 0.12); c.fillRect(x - w / 2, y - h, w * 0.08, h); const tp = [[x - w / 2, y - h], [x - w / 2 + d, y - h - d * 0.6], [x + w / 2 + d, y - h - d * 0.6], [x + w / 2, y - h]], g3 = c.createLinearGradient(x - w / 2, y - h - d * 0.6, x + w / 2, y - h); g3.addColorStop(0, mix(top, '#FFFFFF', 0.25)); g3.addColorStop(1, top); poly(c, tp); c.fillStyle = g3; c.fill(); c.strokeStyle = GFX.line; c.lineWidth = 1.5; c.strokeRect(x - w / 2, y - h, w, h); poly(c, tp); c.stroke(); }
    /* a wedge / spike standing on the floor at (x, y), h high, w wide at the base, leaning by lean px */
    function spike(c, x, y, w, h, lean, fill, edge) { const g2 = c.createLinearGradient(x - w / 2, y, x + w / 2, y); g2.addColorStop(0, mix(fill, '#FFFFFF', 0.35)); g2.addColorStop(0.45, fill); g2.addColorStop(1, mix(fill, '#000000', 0.45)); poly(c, [[x - w / 2, y], [x + lean, y - h], [x + w / 2, y]]); c.fillStyle = g2; c.fill(); if (edge !== false) { c.strokeStyle = GFX.line; c.lineWidth = 1.5; c.stroke(); } c.strokeStyle = rgba('#FFFFFF', 0.35); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - w * 0.3, y - h * 0.08); c.lineTo(x + lean * 0.85 - w * 0.03, y - h * 0.85); c.stroke(); }
    /* a crystal: a pointed hexagon, a bright facet down one side */
    function crystal(c, x, y, w, h, rot, fill, lit) { c.save(); c.translate(x, y); c.rotate(rot || 0); const hex = [[0, -h / 2], [w / 2, -h / 4], [w / 2, h / 4], [0, h / 2], [-w / 2, h / 4], [-w / 2, -h / 4]]; glass(c, hex, fill, 0.9, { lit: lit || '#FFFFFF', lw: 1.5, edge: GFX.line }); poly(c, [[0, -h / 2], [-w / 2, -h / 4], [-w / 2, h / 4], [0, h / 2]]); c.fillStyle = rgba(lit || '#FFFFFF', 0.28); c.fill(); poly(c, [[0, -h / 2], [w / 2, -h / 4], [0, h / 4 * 0.2]]); c.fillStyle = rgba(mix(fill, '#000000', 0.4), 0.35); c.fill(); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35; blitSized(c, glowSprite(fill), -w, -h * 0.75, w * 2, h * 1.5); c.restore(); c.restore(); }
    /* a ribbon: a thick polyline with a bright core, widths tapering by the taper function (0..1 along) */
    function ribbon(c, pts, w, col, core, taper) { if (pts.length < 2) return; c.lineCap = 'round'; c.lineJoin = 'round'; for (let i = 1; i < pts.length; i++) { const u = i / (pts.length - 1), k = taper ? taper(u) : 1; c.strokeStyle = col; c.lineWidth = Math.max(0.5, w * k); c.beginPath(); c.moveTo(pts[i - 1][0], pts[i - 1][1]); c.lineTo(pts[i][0], pts[i][1]); c.stroke(); if (core) { c.strokeStyle = core; c.lineWidth = Math.max(0.5, w * k * 0.35); c.stroke(); } } }
    function arcRibbon(c, x, y, r, a0, a1, w, col, core, ry) { c.save(); c.translate(x, y); c.scale(1, ry == null ? 1 : ry); c.lineCap = 'round'; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, a0, a1); c.stroke(); if (core) { c.strokeStyle = core; c.lineWidth = w * 0.35; c.stroke(); } c.restore(); }
    /* a soft glow sprite, additive */
    function glow(c, x, y, r, col, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a == null ? 0.6 : a; blitSized(c, glowSprite(col), x - r, y - r, r * 2, r * 2); c.restore(); }
    function ray(c, x, y, a, len, w, col, alpha) { c.save(); c.translate(x, y); c.rotate(a); c.globalCompositeOperation = 'lighter'; c.globalAlpha = alpha == null ? 0.8 : alpha; blitSized(c, beamSprite(col), -w * 0.4, -w * 1.6, len + w, w * 3.2); c.restore(); }
    /* a shadow on the floor under something that floats */
    function shadow(c, x, y, r, a) { c.fillStyle = `rgba(0,0,0,${a == null ? 0.22 : a})`; floorEllipse(c, x, y, r); c.fill(); }
    /* --- shading: the light comes from the upper left, a little in front. Solid things get a lit side, a core shade
       and a dark side with a rim of reflected light; glassy things a translucent body, a bright top highlight band and
       a specular point; glowing things an additive core. Gradients are made per draw (cheap at these sizes), but keep
       them to the hero shapes, not to every particle --- */
    const LX = -0.6, LY = -0.8;   // the light direction on screen (unit-ish)
    function mix(h1, h2, k) { const a = hexRGB(h1), b = hexRGB(h2); return `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)})`; }
    /* a lit sphere: radial gradient off-centre toward the light, a specular dot, a rim of reflected light low right */
    function sphere(c, x, y, r, col, lit, dark, o) { o = o || {}; const g2 = c.createRadialGradient(x + LX * r * 0.45, y + LY * r * 0.45, r * 0.05, x, y, r); g2.addColorStop(0, lit || '#FFFFFF'); g2.addColorStop(0.35, col); g2.addColorStop(0.85, dark || mix(col, '#000000', 0.45)); g2.addColorStop(1, dark || mix(col, '#000000', 0.6)); c.fillStyle = g2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); if (o.rim !== false) { c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.strokeStyle = rgba(o.rimCol || lit || '#FFFFFF', 0.35); c.lineWidth = r * 0.18; c.beginPath(); c.arc(x - LX * r * 0.15, y - LY * r * 0.15, r * 0.92, 0.3, 1.9); c.stroke(); c.restore(); } if (o.outline !== false) { c.strokeStyle = GFX.line; c.lineWidth = o.lw || 1.5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); } if (o.spec !== false) { c.fillStyle = rgba('#FFFFFF', 0.85); c.beginPath(); c.ellipse(x + LX * r * 0.5, y + LY * r * 0.5, r * 0.2, r * 0.13, -0.6, 0, TAU); c.fill(); } }
    /* a lit polygon (a slab, a plate, a facet): a linear gradient from its lit corner to its dark one, an inner bevel line on the lit edges */
    function slab(c, pts, col, lit, dark, o) { o = o || {}; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } const g2 = c.createLinearGradient(x0, y0, x1, y1); g2.addColorStop(0, lit || mix(col, '#FFFFFF', 0.4)); g2.addColorStop(0.45, col); g2.addColorStop(1, dark || mix(col, '#000000', 0.5)); poly(c, pts); c.fillStyle = g2; c.fill(); if (o.outline !== false) { c.strokeStyle = GFX.line; c.lineWidth = o.lw || 1.5; c.stroke(); } if (o.bevel !== false) { c.save(); poly(c, pts); c.clip(); c.strokeStyle = rgba(lit || '#FFFFFF', 0.45); c.lineWidth = 3; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); c.lineTo(pts[1][0], pts[1][1]); c.stroke(); c.restore(); } }
    /* a glassy, translucent shape (ice, amber, water, light): a tinted body, a bright highlight band near its top, a dark edge, a specular point */
    function glass(c, pts, tint, alpha, o) { o = o || {}; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } poly(c, pts); const g2 = c.createLinearGradient(x0, y0, x0 + (x1 - x0) * 0.3, y1); g2.addColorStop(0, rgba(o.lit || '#FFFFFF', alpha * 0.9)); g2.addColorStop(0.25, rgba(tint, alpha * 0.55)); g2.addColorStop(0.7, rgba(tint, alpha * 0.75)); g2.addColorStop(1, rgba(o.dark || mix(tint, '#000000', 0.5), alpha * 0.9)); c.fillStyle = g2; c.fill(); c.save(); poly(c, pts); c.clip(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = rgba('#FFFFFF', 0.55 * alpha); c.lineWidth = Math.max(2, (y1 - y0) * 0.08); c.beginPath(); c.moveTo(x0 + (x1 - x0) * 0.15, y0 + (y1 - y0) * 0.18); c.lineTo(x0 + (x1 - x0) * 0.6, y0 + (y1 - y0) * 0.1); c.stroke(); c.restore(); poly(c, pts); c.strokeStyle = o.edge || rgba(mix(tint, '#000000', 0.55), 0.9); c.lineWidth = o.lw || 1.5; c.stroke(); if (o.spec !== false) { c.fillStyle = rgba('#FFFFFF', 0.9 * alpha); c.beginPath(); c.arc(x0 + (x1 - x0) * 0.28, y0 + (y1 - y0) * 0.22, Math.max(1.2, (x1 - x0) * 0.05), 0, TAU); c.fill(); } }
    /* a blurred motion trail: the path drawn thick and faint to thin and bright, head last */
    function trail(c, pts, w, col, core) { if (pts.length < 2) return; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round'; for (let i = 1; i < pts.length; i++) { const u = i / (pts.length - 1); c.globalAlpha = 0.12 + 0.5 * u; c.strokeStyle = col; c.lineWidth = w * (0.35 + 0.65 * u); c.beginPath(); c.moveTo(pts[i - 1][0], pts[i - 1][1]); c.lineTo(pts[i][0], pts[i][1]); c.stroke(); } if (core) { c.globalAlpha = 0.9; c.strokeStyle = core; c.lineWidth = w * 0.3; c.beginPath(); c.moveTo(pts[Math.max(0, pts.length - 4)][0], pts[Math.max(0, pts.length - 4)][1]); for (let i = Math.max(1, pts.length - 3); i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke(); } c.restore(); }
    /* a glowing energy core: layered additive discs, hot white centre, the element round it, a soft halo */
    function core(c, x, y, r, col, hot, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (a == null ? 1 : a) * 0.55; blitSized(c, glowSprite(col), x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4); c.globalAlpha = (a == null ? 1 : a); const g2 = c.createRadialGradient(x, y, 0, x, y, r); g2.addColorStop(0, hot || '#FFFFFF'); g2.addColorStop(0.4, hot || '#FFFFFF'); g2.addColorStop(0.75, col); g2.addColorStop(1, rgba(col, 0)); c.fillStyle = g2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore(); }
    /* a soft contact shadow with a darker centre */
    function softShadow(c, x, y, r, a) { const g2 = c.createRadialGradient(x, y, 0, x, y, r); g2.addColorStop(0, `rgba(0,0,0,${a == null ? 0.3 : a})`); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; floorEllipse(c, x, y, r); c.fill(); }
    const ease = { out: u => 1 - (1 - u) * (1 - u), in: u => u * u, io: u => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2), back: u => { const s = 1.7; u -= 1; return u * u * ((s + 1) * u + s) + 1; }, pop: u => Math.sin(u * Math.PI) };
    const clamp01 = u => Math.max(0, Math.min(1, u));
    /* the fade of a thing that appears, lasts and leaves: 0..1 over life, in `a` seconds, out over `b` */
    const fade = (f, a, b) => Math.min(1, f.t / a, f.life / b);
    const H = { X, me, g, mons, fx, add, living, near, sortNear, sp, rgba, angTo, wrap, walk, Q, n, hitArea, hitLine, hitCone, hitRing, pull, push, slow, lift, bind, warn, warnLine, warnCone, fire, P, burst, glowAt, flareAt,
      GY, floorEllipse, poly, block, spike, crystal, ribbon, arcRibbon, glow, ray, shadow, LX, LY, mix, sphere, slab, glass, trail, core, softShadow, ease, clamp01, fade, TAU, sx: X.sx, sy: X.sy, line: () => GFX.line };
    function run(kind, key, C) {
      const I = ELEM_IMPL[C.e8] && ELEM_IMPL[C.e8][kind] && ELEM_IMPL[C.e8][kind][key];
      if (!I) { X.text(me.x, me.y - 1.2, 'This move is still being forged', '#CFE2FF', 12); return false; }
      const E = ELEMENTS[C.el] || E8[C.e8], col = E.color, core = E.core || '#FFFFFF';
      I(Object.assign({ col, core, dark: E.dark, K: C.up ? 1.25 : 1, evo: C.evo || 1, dmgO: extra => Object.assign({ el: C.el, src: kind }, extra || {}) }, C), H);
      return true;
    }
    const strong = (key, C) => run('strong', key, C), ult = (key, C) => run('ult', key, C);
    function update(dt) { for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; f.life -= dt; if (f.update) f.update(dt, f); if (f.life <= 0) { if (f.onEnd) f.onEnd(f); fx.splice(i, 1); } } }
    function draw(c, under) { const T = X.Tz(), t = g.t, EB = under !== 'hud' && fx.length && typeof EARTH_HD !== 'undefined' && EARTH_HD ? EARTH_HD : null; if (EB) EB.batch(c, under === true ? 'under' : under || 'over'); /* v648: the earth skills' light in one copy (32a) */ for (const f of fx) { const fn = under === 'hud' ? f.drawHud : under === 'sky' ? f.drawSky /* v451 TM: over the darkness and the fog (Tiamat) */ : under === 'floor' ? f.drawFloor /* v450 MD: on the floor itself, under the warnings, traps and pickups (Moby Dick's ocean) */ : under ? f.drawUnder : f.draw;   /* ('hud': over the HUD's party strip, for Light's Salvation) */ if (!fn) continue; c.save(); fn.call(f, c, f, f.x != null ? X.sx(f.x) : X.sx(me.x), f.y != null ? X.sy(f.y) : X.sy(me.y), T, t); c.restore(); } if (EB) EB.batchEnd(c); }
    /* (hook for Dark's Day of the Dead, 20k5q) a move may refuse its cast when it has nothing to act on: I.refuse(H)
       returns the reason; the cast path in 20b (useUlt) then shows it and spends no MP and no cooldown */
    function refuse(kind, key, e8) { const I = ELEM_IMPL[e8] && ELEM_IMPL[e8][kind] && ELEM_IMPL[e8][kind][key]; try { return I && I.refuse ? I.refuse(H) || '' : ''; } catch (e) { return ''; } }
    return { fx, strong, ult, update, draw, H, refuse };
  }
  return { create };
})();
