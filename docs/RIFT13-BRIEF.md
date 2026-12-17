Cocopets · Rift 13 · R’lyeh Above the World

Complete Claude implementation prompt
Final rift · Three separate stages · One large area per stage · Four main bosses · No puzzles

Build the final rift in the existing Cocopets game. Keep the player in direct control of the active Cocopet. Use the established GPU renderer, combat, party, Anima, weapons, loot, save and input systems. Inspect the current Rift 12 exit, world map, camera controller and most recent dungeon renderer before changing code. Deliver a playable, integrated Rift 13 and test it through the final victory.

Fear, Love and Sadness are three separate dungeon stages. Each stage is one big, uninterrupted playable area with no subsections. Build each like a standard dungeon on the previous floor, with 50% more playable space and 200 regular enemies of its own. Give each stage its own map, entrance, enemy population and guardian.

Merge the scenery within each theme only. Every Fear painting depicts part of the same cliff town. Every Love painting depicts the same rainforest. Every Sadness painting depicts the same flooded town. Keep the three maps independent. The player returns to the Hall of Three Doors between stages.

The moment to build around is a jump from the rainforest floor into the inverted canopy of the same forest. A giant orchid launches the pet through a waterfall. It turns paws first and lands on the underside of the canopy. The camera rolls around the pet until that ceiling is the floor. Look up and the first orchid hangs overhead, beside the chest the player opened moments ago. Give every door its own version of that impossible view.

1 · What counts as Rift 13

The twelfth distinct seal reveals R’lyeh above Gaia, including when the reveal cinematic is skipped. Preserve the existing map entry, prior clears, rewards, optional Anima gates and stable IDs. Retain the Passage Sigil from Rift 12. This prompt supersedes the earlier Rift 13 route, puzzle sequence, boss roster, 15-minute budget and five-phase Cthulhu. A saved game with the original progression complete must remain valid.

|Separate stage                       |Single playable environment                 |Size vs. Rift 12|Regular enemies|Guardian                           |
|-------------------------------------|--------------------------------------------|---------------:|--------------:|-----------------------------------|
|Fear · The Hanging Maw               |One cliff town wrapped around a bell shaft  |1.5×            |200            |Azathoth, The Eternal Chaos        |
|Love · Evermore, the Deathly Paradise|One fairy rainforest growing around a lagoon|1.5×            |200            |Xoth, the Heart of the Drowned Star|
|Sadness · The Rain That Remembers    |One flooded town folded around a clock tower|1.5×            |200            |Yog-Sothoth, The All Knowing       |

Three dungeons, four main bosses. A single die roll sets the stage order. Each guardian fights on terrain already visible within its own stage. After all three guardians fall, the hall turns over for Cthulhu. The hall is the hub and the final arena. Neither adds a dungeon or any regular enemies. Keep summons, linked monsters and minibosses inside their parent encounter. They grant no extra main-boss clear, door credit or dungeon kill credit.

No puzzles. Progress through exploration, combat and jumps. No door combinations, hidden switches, trial-and-error portals, memory tests, matching sequences, escort objectives, precision landing tests or new keys. Every required transition has one clearly signalled destination. Preserve the live boss combat mechanics below. Give their tethers, traps and safe areas immediate, explicit cues. A player never needs to stop the fight to decipher a rule.

2 · The Hall of Three Doors

The player lands on a circular black-green stone dais suspended between two oceans. Three towering locked doors stand on the outer rim. An enormous six-sided die slowly turns over a shallow pool in the centre. Twelve gold lines lead in from the rim, one for each recovered seal. A dark circular shape is visible through the water overhead. On entry it looks like the moon.

Make every door recognisable at a distance by shape, sound and movement.

• Fear has an arch of inward-pointing teeth, a broken ring and red light that recedes with a long inhalation.
• Love opens between two flowering fig roots. A giant pink orchid spills mist over the threshold. Two fairies trade a two-note call, one from the ground and one from the inverted canopy.
• Sadness has a single tear-shaped opening. Cobalt rain runs up the door and gathers in a silver pool on its lintel.

The first interaction is Roll the die. Use one fair six-sided roll for the whole run. A single roll covers every possible order exactly once. Only the current door opens. Show the face, play the matching door cue, then let the pet walk in. Reveal subsequent doors on return so there is still a surprise after the first fight.

|Die face|First door|Second door|Third door|
|-------:|----------|-----------|----------|
|1       |Fear      |Love       |Sadness   |
|2       |Fear      |Sadness    |Love      |
|3       |Love      |Fear       |Sadness   |
|4       |Love      |Sadness    |Fear      |
|5       |Sadness   |Fear       |Love      |
|6       |Sadness   |Love       |Fear      |

Commit the die face and order before animating. Derive the visible top face from that result. A skipped animation, double tap, reconnect, retry or reload must produce the same active door. A deliberately fresh run rolls again. Never ask the player to land a particular number.

After each guardian, offer the usual recovery and return the pet to the die. The completed doorway becomes a window onto the arena just cleared. It keeps its visual identity and cannot be selected again this run. The next door opens automatically. On the third return, all three windows are open to view. The six faces of the die separate and arrange themselves into a launch ring. The dark moon above blinks.

3 · Layout rules for each separate stage

Start with the standard movement speed, camera distance, combat spacing, exploration, loot and encounter systems used on the previous floor. Keep Rift 13’s density, gravity changes and original environments. Leave Rift 12’s puzzles and intermediate boss gates behind.

Measure the playable surface. In the current game, measure the total reachable exploration and regular combat surface of one full Rift 12 dungeon. Call that value A. Target 1.50 × A separately for Fear, Love and Sadness. Count each accessible platform once along its own surface, including distinct walkable walls and ceilings. Exclude the hub, boss-only floors, scenery, voids and duplicates of the same path seen through a veil. Use the same method on both floors. Keep the normal pet scale and lane widths. Spend the extra space on routes that cross, climb, double back and reconnect. Scaling both map dimensions by 1.5 would produce 2.25 times the area.

Within each stage, weave paths around a single landmark. Give the player a long view of that landmark and several routes around, under and over it. Let high and low routes cross in view of each other, with shortcuts between them. A ledge that first appears overhead can become the floor on the way back. From that ledge the player should recognise the same open chest, cleared path and enemies still patrolling below. Keep broad fighting surfaces at junctions, narrow crossings between them and occasional quiet overlooks.

Treat the concept art titles as descriptions of views. Give each stage one map ID and one objective. Show its title once on entry. Never assign a landmark its own stage ID, progress counter, unlock condition or completion flag. Keep all landmarks open to exploration in any order. No internal loading screens, location banners, local kill quotas, wave locks, forced camera resets or clear screens. The player can cross the same ground from either direction at any time before the guardian fight. Give every one-way launch an obvious way back.

Movement within the stage

|Device          |Activation                                                                                         |Payoff                                                                                                                                                                             |
|----------------|---------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
|Gravity well    |Jump onto its illuminated centre. Offer the existing contextual action as an accessible equivalent.|Cross the open air to the ceiling or a side wall. Trace the path with rising particles and a lit landing ring.                                                                     |
|Folding causeway|Run onto the first rib of the bridge.                                                              |A road curves through a quarter turn. The pet keeps running as the surface becomes a wall. The horizon follows the changing surface normal.                                        |
|Veil            |Pass through shimmering air, water or resin along an existing path.                                |The same landmark changes around the pet. A broken street can briefly become its intact past. Blend the local geometry and switch collision safely while preserving the route back.|

A surface has a position, walkable normal, forward direction, supported bounds and collision data. All elevations and local variations of a stage share one coordinate system and one navigation network. Every jump, curving road and veil stays inside its current stage. Preserve the pet’s heading, world position, existing actors, loot and combat progress through the change. A veil can reveal a shortcut through a familiar landmark. It never loads a copy of the dungeon. Distant scenery can be painted. Every reachable route needs real collision, movement and combat support.

The first jump works in any door

Because the die decides the route, give each entrance a short, safe demonstration. On the first approach, frame the pet, the device and the destination together. The device works immediately, even if enemies are still alive nearby. Show enemies walking upside down high above and particles travelling from pad to pad. Use one short prompt, Jump onto the ring. Reuse the same visual grammar thereafter. Require no second input in flight. Keep the landing broad and hazard-free.

1. On launch, validate the destination, capture both surface frames and the pet’s heading, and reserve a safe landing. Hold targeting, incoming damage and new attack casts during transit. Clear any hazard that would resolve invisibly during the camera change.
2. Send the pet through the actual space between pads. Give the launch weight, with a short compression, a rapid push, a float near the centre and acceleration into the new surface. Turn the pet paws first during flight. Trail motion should lag the body. Let the player see the approaching floor upside down.
3. On first paw contact, ground the pet on the target, switch local gravity and start the camera roll about the pet. For a ceiling landing rotate 180°. For a wall landing rotate 90° in the indicated direction. Keep the pet near the same place on screen. Pull the camera back a little for the crossing, then return to the normal combat distance.
4. Use an authored rotation axis for an exact half-turn. A cross product of opposite normals is zero. Choose the travel axis in advance so repeat visits roll the same way. Interpolate orientation with quaternions and an eased curve. Try 0.9 seconds of flight and 0.65 seconds of settling as initial values. Keep HUD, health bars, touch controls and text upright.
5. Restore targeting and attacks after the camera is stable. Give the player a short safe step before enemies engage. Let them see the old floor overhead. Save only when safely grounded. A failed landing or interrupted transfer returns to the last valid pad.
6. In reduced-motion mode, keep the same jump, destination and safe time. Replace the sweeping roll with a brief soft transition to the aligned view. Avoid flashes.

Left and right can exchange places in the world. A waterfall seen on the left from the forest floor appears on the right after a half-turn. Pushing left must still move the pet towards screen left. Project camera forward onto the active walkable plane, normalise it and calculate right from that heading and the local up vector. Fall back to the last valid tangent or the authored heading when looking along the normal. Keep the basis consistent with the engine’s handedness. Ease held input into the new frame.

Use the same local frame for pet movement, feet, jump, knockback, dodge, targeting, enemy navigation, loot drops, contact shadows, orbiting weapons, summons, transformations and attack warnings. A ground circle on a wall lies flat against the wall. A defeated creature’s drop settles on that same surface. Unreachable targets visible in a reflection or across the gulf cannot steal auto-aim or hit the pet.

4 · Population and pacing

Assign exactly 200 unique regular enemies to each entire stage, for 600 across the three dungeons. Use the normal floor’s patrols and small groups. Put more groups across the enlarged layout, with some moving between intersecting paths. Vary the distances and sightlines so the pet can draw neighbouring enemies together or slip past and return. Leave clear landing space and occasional breathing room. Enemies engage on approach, in whatever order the player explores.

Show one dungeon name, one objective and one 0/200 counter. Start a fresh counter for each new door. Give every regular enemy a stable ID for its run and stage. Credit each death once. Backtracking, changing gravity, crossing a veil or reloading preserves the same living population, defeated enemies and collected loot. Reuse the standard dungeon reward cadence. Keep optional treasure detours free of required kills.

Only the guardian depends on the count. All paths and movement devices work from the start. A player who finds the guardian’s resting place early can cross it and keep hunting. Use the usual enemy indicators to point towards remaining groups along reachable paths, including the next jump when a target is above or below. Recover an unreachable enemy onto a valid nearby surface under its original ID. Never hide the last kill behind scenery or a secret route.

At 200/200, show the change at the guardian’s landmark from wherever the player is standing. Indicate the shortest way back. Let the player reach the landmark and start the fight there, with the standard full recovery checkpoint. If the final kill happens on the fighting surface, offer the same recovery before the boss attacks. Keep the camera on the pet and the surrounding map visible. The checkpoint, guardian and reward use the existing stage. Return to the hall after victory.

Use the same base difficulty for all three doors. Apply existing progression scaling consistently by clear position while keeping population and boss mechanics fixed. Save at ordinary safe positions on the map. Any guardian can be the first boss of the run.

5 · Fear — The Hanging Maw

Fear comes from realising something has been following you. A row of enormous ivory spikes hangs over the cliff town. Each time the cliff exhales, every hanging lantern swings toward the pet. The spikes are teeth. The mouth they belong to has been travelling along the other side of the town since the first fight.

Build a sheer basalt cliff, timber houses bolted sideways into it, iron lift cages and salt-white ropes. Start in a bruised violet dusk. Let a thin red light appear in the joints of the rock with each breath. A distant scrape moves from the ceiling to the left wall and disappears behind the player. Keep the visible wind direction consistent with the approaching breath.

Build the town around a single open bell shaft cut through the cliff. Windbreak steps zigzag across the rock face. The backs of those steps support the market awnings, and the homes on their underside hang above the bell. From the first broken roof the player can see the bell through the floorboards, an inverted fish weathervane and the long outline of Whiskling Cliff beyond the houses.

The player can climb the switchbacks or launch through the broken roof and run along the inverted market. A striped awning curves onto the cliff wall and meets the steps again beside the bell. The shaft’s spiral walkway threads through both routes. Run around it to see the bell from above, beside it and inside its mouth. Cross the vibrating bronze to see the same stone braces contract like ribs. The hollow wind pushes through the spaces between them. A jump across the shaft catches the opposite half of a staircase and puts the pet back above the market stalls.

Three wind-scoured shelves reach sideways from this knot of stairs to Whiskling Cliff. From the tip, look straight back down the shaft towards the first roof. Across every surface change the predator’s shadow follows the route the pet just left. At 200/200, all the lanterns pull towards the sea. The ivory skyline lifts out of the water. Azathoth rises beside the broad promontory, in sight of the town.

Enemy families

• Latchlings fold flat against stone. Their teeth click together twice before a straight, committed pounce. Sidestep and punish the landing.
• Gale Hounds run on hooked forelegs. Their ribs expand before they release a narrow pushing gust. Windblown cloth marks the lane.
• Bell Widows hang from a nearby beam and lower a toothed bell. A vibrating circle shows the impact, after which the creature hangs within melee reach.
• Hollow Choir are pairs of joined mouths on a single body. One inhales while the other fires a cone. Count each body once.

The pursuit is visual and audible. Avoid a hidden chase timer or an invulnerable fifth boss. Use encounters against the small mouths to teach the player to read Azathoth’s inhale.

Fear guardian · Azathoth, The Eternal Chaos

Implement Azathoth, The Eternal Chaos at Whiskling Cliff inside the Fear dungeon in the existing Cocopets game. Build a five-phase encounter with 300 health bars. Preserve the existing pet controls, camera and battle systems. Make the boss’s movements tell the player where the next attack will land.

Model and animation

Create a gigantic floating mass of living flesh in deep wine red, bruised violet, plum and magenta. Use detailed 3D cel shading. Sculpt thick, muscular folds that contract as the creature hovers. Its centre opens into a deep, circular maw lined with rows of individually modelled teeth.

Every tentacle ends in its own toothed mouth. Animate these mouths drawing breath, opening wide, biting and extracting life. Give the mouths wet highlights, softer shadows across the flesh and restrained outlines. Show stolen life travelling back into the body. Keep the central maw, each attacking tentacle and the warning beneath it legible from the gameplay camera.

Phase 1 · Hunger Without End · 100% to 75% · 300 to 225 bars

Introduce five attacks individually so the player learns how to escape them before they overlap.

|Attack         |Tell, impact and escape                                                                                                                                                                                                     |
|---------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
|Hollow Breath  |The central mouth inhales debris. Lock a broad cone, then blast a pressure wave through it. Move to either side before the release.                                                                                         |
|Mawfall        |Tooth-shaped rings lock onto positions on the ground. Tentacle mouths strike the circles in sequence. Leave a marked circle before impact.                                                                                  |
|Ravenous Spiral|Sweep tentacles through announced arcs. Keep visible gaps and use swept collision so the hit follows the moving mouth.                                                                                                      |
|Chaos Pulse    |Send an expanding shockwave across the arena or mark the outer area for detonation. The outer blast leaves temporary safety close to the boss. Match the damage to the visible leading edge.                                |
|Life Siphon    |A tentacle mouth drains life at a fixed cadence for a limited time. Leave the marked area or break line of sight to escape. Restore a configurable fraction of actual HP lost. Damage absorbed by shields grants no healing.|

Apply a different debuff every 30 seconds, with a maximum of three active at once. Start each debuff at a 90-second duration. Show its icon and time remaining.

• Withering reduces healing received.
• Frailty increases damage taken.
• Enfeeblement reduces damage dealt.
• Heavy Blood modestly reduces movement speed.
• Discord slows skill cooldown recovery.

Phase 2 · The Bound and the Devouring · 75% to 50% · 225 to 150 bars

At 75%, make Azathoth invulnerable behind a shield. Summon the Devouring Colossus and the Leech Horror, each with 35 independent health bars. Show their regeneration link while they are close enough to sustain each other.

Let the player bind either monster at an anchor. Start a timer of exactly 30 seconds when the binding takes hold. The pet must draw the free monster out of regeneration range, break the visible link and kill it before the binding expires.

On timeout the bound monster breaks free. If the pair reunites, their regeneration resumes. Once one dies the link breaks permanently. Kill the other to remove Azathoth’s shield, then bring the boss down to 50%.

Phase 3 · Unshielded Catastrophe · 50% to 15% · 150 to 45 bars

Display CHAOS PIERCES SHIELDS. These attacks bypass protective shields. Give every combination a viable dodge route, even when a movement penalty is active.

• Combine Hollow Breath with Mawfall. Leave an escape route out of the cone between the marked circles.
• Combine Ravenous Spiral with Chaos Pulse. Let the pet move through a gap while responding to the ring.
• Combine Life Siphon with Mawfall. Allow the pet to escape the drain without running through an unavoidable strike.
• For the three-part catastrophe, sequence a breath attack, a travelling pulse and a staggered series of mouth impacts. Preserve the order of the warnings and impacts.

Phase 4 · Feast of the Living Spring · Trigger at 15% · 45 bars

Summon exactly 100 enemies. While any remain alive, Azathoth drains the spring. Keep the boss damageable. Set the initial healing rate to 0.5% of maximum HP per second, equivalent to 1.5 bars per second. Cap the boss’s health from this healing at 40% of maximum HP, or 120 bars. Show the remaining enemies and the flow of energy from the spring.

Stop the drain immediately when the hundredth enemy dies. Resume Phase 3’s attack patterns until Azathoth reaches 10% or 30 bars. The spring event occurs once per attempt. Crossing 15% again after healing must never summon another wave.

Phase 5 · Eternal Chaos · 10% to 0% · 30 to 0 bars

Continue the overlapping attacks and shield penetration until defeat. Intensify the contractions of the body, the wind-up of the tentacles, the energy building inside each mouth and the distortion surrounding the boss. Keep danger zones readable through the effects. This phase ends when the player removes the last 30 bars.

Verify in game

Test both binding choices, reunion after a failed isolation, permanent loss of the link after one death, and shield penetration in Phases 3 and 5. Verify the healing cap, stop the drain on the last enemy’s death, and confirm the spring cannot trigger twice. Clear all debuffs, bindings, enemies and timers when restarting.

6 · Love — Evermore, the Deathly Paradise

A fairy rainforest where nothing that is loved is ever allowed to leave. Let this be the most inviting place in the game. The forest gives the Cocopet a few precious moments with a companion. Then it tries to preserve that moment forever.

The first view

Part a curtain of wet leaves at the pet’s eye level. A mossy buttress root, broad as a road, curves out over a turquoise lagoon. Blue butterflies lift off the bark as the pet passes. A fairy darts ahead, pauses to look back and skims the surface of the water. A row of little gold ripples follows it.

Across the lagoon, a single giant blush-pink moth orchid opens under a column of sunlit water. The water is rushing upward. Follow it with the camera just far enough to reveal the inverted canopy growing down towards the lagoon. The crowns of two enormous trees almost touch across the gap. A small, familiar Cocopet is running along the underside of a branch, keeping pace with the player.

In the foreground, a teardrop of golden resin hangs from a flowering vine. Two little winged creatures are curled up together inside. At first they look asleep. Let the player walk past without stopping. Later, after the player has learned what the drops are, show this same pair again.

Keep the forest beautiful to the end. The reason to fear this place is what the flowers do in full daylight. Let the water stay clear, the birds keep singing and the orchids keep opening, even during the most dangerous fight.

A forest that feels alive

• Shape and scale. Use giant strangler figs, stepped buttress roots, tree ferns, curling vines, enormous waxy leaves, hanging bromeliads and waterfalls that break into mist. Build the walkable surfaces from living wood, overlapping leaves and flowers. Keep human architecture out of Love. Give the player occasional views all the way down to the lagoon and up into the second canopy.
• Colour and light. Start with sunlit jade, deep emerald shade, pools of turquoise, warm honey gold and the occasional white, blush or vivid fuchsia orchid. Let direct light pass through thin petals and the veins of enormous leaves. Use wet specular highlights along leaf edges. Keep the middle of each combat surface relatively quiet so attacks read against it.
• Fairies. Give the wild fairies petal skirts, translucent insect wings and a tiny lamp of pollen between their hands. They shelter beneath a leaf in a shower, warm their wings in a shaft of light and fly in pairs. A pair can complete a heart-shaped path once when they reunite. Give these creatures short, specific behaviours so the player notices when one disappears.
• Sound. Begin with rain striking different leaves, running water and the high calls of canopy birds. A fairy sings a two-note call. Its partner answers from the opposite canopy. Inside the amber, the reply is missing. In the guardian arena the two notes become heartbeats.
• The companion. Use a luminous echo of a familiar Cocopet from the collection, falling back to the active pet’s likeness. It is a reflection made by the forest. It cannot take damage, draw targeting or add a kill. Never change ownership of a real pet. Let a fine crimson filament appear between the two sets of pawprints when they get close. This is a visual story told during movement. No escort, dialogue choice or collection task is required.

One rainforest around a single lagoon

Build Evermore around two enormous opposing figs rooted on the floor and ceiling of the same lagoon. Their crowns meet over the water, their roots surface as bridges, and a waterfall passes through both. The Heart Orchid hangs in the gap between them, visible through the leaves from the very first root. Give every path a different angle on that flower.

From the chest on the lagoon’s edge, the pet can follow a low root around the pool or leap from the blush orchid. Fairies mark the launch ring. The waterfall carries the pet paws first onto the underside of a fern shelf. The camera rolls 180° on contact. The chest is now overhead. Rain-filled leaves the size of islands connect the shelf to the forked bough. A spiral vine turns through 90° along the trunk, making the hanging rain stream sideways. Its lower end meets the same low root beside the chest. A second spring orchid crosses the lagoon between the two crowns.

One hanging drop of amber surrounds a stretch of the forked bough. The branch runs visibly through the resin and out the other side. A vine wraps around its exterior, so the player can move between the two paths. Inside the resin, shelves of honey-coloured sap wind around a magnified flower. A hummingbird hangs motionless, droplets hover in the air and the two fairies from the entrance are still embracing. Through the shell the same split leaf, lagoon and waterfall stay in view. Freeze only the scenery. Keep the pet, its attacks and nearby enemies moving normally.

Where the crowns meet, intertwined branches cross above the lagoon and connect both trunks to the petals. Let the companion echo keep pace on the opposite bough whichever way the player travels. At 200/200, paired flowers open along the paths to the Heart Orchid. On the player’s approach the companion finally runs by their side. Give them a quiet stretch together. A drop of resin closes around the echo, the thread draws tight and the black pearl opens inside the flower. Xoth fights on the petals already in view.

How the paradise kills

The forest opens when the pet approaches. Use that response during exploration, then turn the same motion into a readable threat during combat.

The closing flower. A flower nearest the player fans its petals open. A second bloom opens beneath the player’s current position, holds the mark still, then closes once. Leave the marked outline to escape. A hit deals damage and releases the pet immediately. The player can keep attacking the creature that cast it.

The amber rain. A drop swells above a marked patch, stretches into a long point, then falls along the local gravity direction. Show its shadow and contracting rim on the active surface. It briefly leaves a sticky patch that slows movement. Preserve a clear exit and keep the patch away from launch and arrival zones.

Teach each hazard by showing its effect on the scenery before the first damaging use. Inside the amber, hostile droplets move and cast shadows while decorative rain remains still. Let both hazards cease during the reunion.

Distinguish a safe launch orchid by a persistent double ring, streaming pollen and wide, rounded petals. Hostile blooms have pointed, curling petals, an inward-moving outline and a sharp intake of breath. Preserve these differences with colour and sound disabled. A spring never becomes a trap.

Four enemy families

|Enemy          |Silhouette and behaviour                                                                                                                                         |How the player responds                                                                                                                             |
|---------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------|
|Thornwing Fae  |A hunting fairy with four rigid leaf-blade wings and a thorn lance. It folds the wings into an arrow and dashes along a locked line.                             |Sidestep, then punish the low hover while it unfolds its wings. The gentle guide fairies have rounded, constantly beating wings and carry no weapon.|
|Orchid Mantises|A white and pink flower uncurls into a long-legged mantis. Its forelegs spread in a visible V before it snaps them together. The mantis casts the closing flower.|Move out of the wedge or dodge behind it. The flower and mantis belong to one enemy.                                                                |
|Nectar Drakes  |Small emerald gliders with transparent, amber-filled throats. They sip from hanging vines, then spit the amber rain attack.                                      |Follow the shadow, leave the patch and strike when the drake lands to drink.                                                                        |
|Heartvine Stags|Pale rainforest deer with moss-covered antlers carrying paired blossoms. A fine red vine passes between the antlers before a sweeping charge.                    |Use the gap at the loose end of the vine. The stag stops to untangle its antlers, teaching the player how to avoid Xoth’s Red Thread.               |

Let the Fae and mantises hunt among the roots, drakes swoop between the hanging pools and stags patrol the boughs through the amber. Mix their patrols where paths cross. Their flowers, projectiles, reflections and afterimages add no enemies to the count. Keep hazards local to their source and clear unsafe effects before a gravity change.

Love guardian · Xoth, the Heart of the Drowned Star

The guardian is the heart of the rainforest. From the lagoon the player could already see its flower mirrored high above the first orchid. At close range, the pink petals open in layers and sunlight shines through them. A six-metre black pearl sits inside four green rib arches. The pale spiral inside the pearl opens into an eye. Keep five anchoring tentacles, now entwined with flowering vines, and two torn, translucent fin-like wings patterned like those of the local fairies. A bead of gold resin hangs from each vine. One holds the companion.

Use two opposed circular beds of interlocking petals, each 34 metres across. Keep their centres firm and readable. The outer petals can breathe and flex. One continuous crimson filament connects the two flowers. Only one flower is an active combat surface at a time. Give the pearl and all five tentacles one shared pool of 300 bars. Count an area attack once against that pool and keep at least one anchor accessible to melee pets.

Phase 1 · First Heartbeat · 100% to 75% · 300 to 225 bars

The fairy duet slows to two heavy beats. In Two Beats, the first pulse travels through the veins of the inner disc and strikes it. The second strikes the outer ring. Preview both in order. In Red Thread, two tendrils stretch a filament taut, hold the warning still, then sweep it in the indicated direction. Escape at the loose end. In Open Arms, the ribs close around a broad wedge and unfold to expose the pearl for six seconds. The tentacles stay vulnerable between openings.

Phase 2 · Across the Canopy · 75% to 50% · 225 to 150 bars

Cancel unresolved attacks. Xoth draws the filament tight, launching the pet safely through a column of spray onto the flower in the opposite canopy. Roll the camera on landing and wait for it to settle. The companion is still sealed in the drop above. Its paws press against the amber.

Longing records two of the player’s positions as glowing pawprints. The companion takes those same steps overhead. On the next heartbeat two thin lances of resin fall onto the recorded spots. Place the marks away from the next safe ring. Parting sends two luminous halves of a circle sweeping apart, leaving a widening escape route between them.

Phase 3 · Hold Me Close · 50% to 20% · 150 to 60 bars

The flowers draw closer. The upper flower repeats Xoth’s sweep one beat later. Mark the first sweep with a solid edge and the delayed echo with a double edge on the active floor. Overlap one recorded-position strike with the first heartbeat and leave time to escape the second.

During Embrace, five flowering tendrils curl inward to seal the player in amber. Leave one broad gap between the tips. Escaping through it puts the pet beside the exposed core. A missed dodge damages the pet and breaks the shell immediately. Keep the fight moving.

Phase 4 · Let Go · 20% to 0% · 60 to 0 bars

The tips of the two orchids meet. The pearl cracks and all four ribs open permanently. Alternate an expanding heartbeat with a delayed sweep from the opposite flower. The sealed companion’s answering call becomes audible again. Preserve a reachable path through every pattern until the shared pool reaches zero.

Victory. Save the clear first. Xoth’s five tendrils uncurl. The companion’s drop breaks, the two Cocopets touch noses and the companion dissolves into fireflies. Cut briefly to the same drop beside the entrance. The two fairies finish their embrace, separate and fly away together. Thousands of golden drops open across both canopies. For the first time, the player hears the whole canopy answer the original two-note call. Keep the scene skippable.

The cleared Love doorway looks into the same bright lagoon. Empty amber shells sway from the vine. The two released fairies sometimes fly through the doorway into the hall and return together.

Rainforest rendering and checks

Build the scene in depth. Give nearby roots, orchid lips, leaf veins, moss and moving water the highest detail. Instance canopy clusters, reuse fern and orchid meshes, and simplify distant forest silhouettes. Use a small number of animated waterfall ribbons and contact mist. Approximate amber refraction with a tinted shell, a highlight and a lit creature silhouette. Stream the resin shelves with the surrounding bough. The other drops need only silhouettes and highlights.

Fade leaves between the camera and the pet. Keep attack marks above ground foliage and suppress drifting pollen across the combat lane during dense attacks. Verify forward movement after both flips, wet-surface contrast, safe launch identification without colour, all 200 kills, a clean retry on the first flower and the released fairies visible after a skipped victory scene.

7 · Sadness — The Rain That Remembers

Sadness comes from returning to a place that has changed. A hill town stands in a lake. Its roofs are just above the waterline. In the water’s reflection, the town is intact, every window is lit and the streets are dry. As the pet walks through a reflection, the flooded streets change in place to show the town as it was. Keep the same paths connected to the pier and tower throughout.

Use layered indigo, blue-grey stone, silver rain and small amber windows. The tower bells play a three-note phrase. Let the notes fade as the town empties, regardless of the order in which the pet visits its streets. The last surviving note comes from the ripples around Yog-Sothoth.

Wrap the town around a single clock tower rising through Mirror Lake. Place the last pier, a half-submerged staircase and a little red boat tied to a chimney within sight of the clock face. The market street arches directly over the pier. From the roofs the player can follow a ridge of slate to the tower or jump to the underside of the lake and land on the paving stones of the same market street, with rain rising out of the cracks.

A sheet of water crosses the street. Through it the player sees the day before the flood, with a boatbuilder painting the same red hull beside the sunlit square. Keep the bridge, chimney and clock aligned across the water. The street bends up the side of the tower, linking its two terraces to the roof ridge. The empty windows look back into the flooded street. Cross a sill and the walkway is broken at both ends. A jump across the gap lands on the wall opposite the market. The pet can turn around and see the same window watching it.

That wall curves down into the lakebed. Above, the red boat drifts across a sky of stars. One flight of broad steps curls up to the square stone platform at Mirror Lake. Another winds around the tower foundations to the staircase at the pier. The top of the tower, its submerged base and the stone platform remain part of the same view. At 200/200, rings of light draw inward across the water. The last ripple contracts into a golden pupil as Yog-Sothoth rises over the platform.

Enemy families

• Rainlings step out of puddles, leave a short-lived impression of the pet’s position and splash it a beat later.
• Hollow Ferrymen row small spectral boats in straight lines along the active surface. Ripples show the lane before they move.
• Veiled Herons spread translucent wings and fire a fan of rain with readable gaps. They fold low after firing.
• Memory Keepers open lanterns containing a miniature street. The lantern throws an expanding ring that leaves a temporary pocket of safety near its source.

Use close-up raindrops sparingly. One large golden eye appears in each of the windows the pet has passed. By the time the camera reaches Mirror Lake the player can recognise the creature from those reflections.

Sadness guardian · Yog-Sothoth, The All Knowing

Implement Yog-Sothoth, The All Knowing as a full 3D boss encounter at Mirror Lake in the existing Cocopets game. Keep the platform accessible throughout Sadness. Activate the guardian encounter after the dungeon’s 200 regular enemies fall. Keep the existing pet controls, camera and combat systems. Use four main phases and a final timed cast. Drive progression by percentage of maximum HP.

Mirror Lake and the boss model

Build a broad, roughly square platform of ancient stone in a perfectly still lake. A thin layer of water reflects stars and shapes that have no counterpart in the sky. Keep the surface readable when the reflections, boss and danger zones overlap. Reserve all four corners for the boss’s late-fight movement. Give each of the four tether posts a distinctive colour and symbol visible from the normal gameplay camera.

Use high-quality 3D cel shading with sculpted forms, detailed textures, directional lighting and dimensional effects. Build the body from a mass of bulging giant eyeballs embedded in purple skin. Give each eye a gold iris and a vertical cat-like slit pupil. Model exactly 12 tendrils. Animate the eyes tracking the pet and the tendrils drawing back before striking. The gaze direction and the attacking pair of tendrils must be readable during combat.

Phase 1 · The All-Seeing Assault · 100% to 75%

Teach four large area attacks. Match the visible warning to the damaging area and lock each target before impact.

|Attack          |Action and response                                                                                                          |
|----------------|-----------------------------------------------------------------------------------------------------------------------------|
|Omniscient Gaze |Project three beams in a fan. Once the aim locks, the pet can move into a gap between beams.                                 |
|Twelvefold Ruin |Pair the 12 tendrils into six lanes. Alternate the slams so the player can move between lanes as each impact finishes.       |
|Eye of the Abyss|Detonate the outer ring first. The pet moves close to the boss, then retreats as the inner area becomes dangerous.           |
|Reflected Future|Leave eye sigils at the pet’s recorded positions. Detonate them after a delay so the player can bait the marks and move away.|

Phase 2 · The Two Hundred Witnesses · 75% to 50%

At 75%, open the gates and summon exactly 200 Witnesses in four groups of 50. Start the challenge timer once all 200 are available to fight. Set its initial value to 75 seconds and keep it configurable. Display the kill count out of 200 and the time remaining.

The boss can still take damage. Hold progression at 50% until all 200 Witnesses are defeated. Count each death once. When the last Witness dies, stop the timer, close the gates and resume normal progression.

If even one Witness survives at expiry, freeze the survivors and connect them to the boss’s pupil. The resulting execution attack instantly KOs the pet.

Phase 3 · Fourfold Condemnation · 50% to 25%

Attach four tethers simultaneously. Each leads to a matching post. Use a golden eye, violet spiral, cyan crescent and crimson triangle. Give the player an initial 30 seconds to transfer all four marks in any order. Make this window configurable.

Transfer a mark after brief contact with the correct post. Show the tether moving from the pet to that post so the player knows the transfer succeeded. Use restrained slams and delayed marks during the run. Keep a viable route between posts.

At expiry, resolve all four attacks. Each transferred attack hits its post. Each mark still on the pet is independently lethal. A single missed transfer is enough to cause an instant KO.

Phase 4 · Nowhere Beyond Its Sight · 25% to 10%

Bring back the opening attacks. Yog-Sothoth now moves between the four corners, announcing its destination before attacking. Add three patterns that leave small, reachable safe areas.

• Corner Revelation crosses wide gaze zones and leaves small fixed pockets between them.
• Crossing Ruin strikes diagonal tendril lanes in sequence. Give the player time to cross into the next safe space.
• Reflected Annihilation combines a broad gaze with delayed blasts at the pet’s previous positions. Let the player bait those blasts away from the remaining safe pocket.

Final cast · End of All Creation · 10% to 0%

At 10%, begin End of All Creation. Give the player exactly 30 seconds to remove the remaining HP. Keep Yog-Sothoth targetable and damageable throughout. Display the attack name and countdown prominently.

Defeating the boss in time cancels the cast. Otherwise the cast ends the encounter in game over. Flying, hiding, leaving the platform and ordinary invulnerability cannot avoid it.

Verify in game

Test 199 versus 200 Witness kills, three versus four correct transfers, all four corner destinations and both outcomes of the final cast. Check that a retry clears every old timer, mark, tether and enemy. Verify the complete fight from the normal pet camera.

8 · The fourth boss — The room you arrived in

After the third guardian dies, bring the pet back to the Hall of Three Doors. Preserve the die order in the scene. The sound of a breath, the answering fairy calls and the final note from the lake play in the order the player experienced them. All three doorways show the places the player cleared.

The die opens into the launch ring. The pet jumps. During the ascent, the hanging ocean parts around the landing point. Fold space through the same veil system used in the dungeons so the ceiling leads back to the underside of the very same dais. The camera follows the pet, then rolls on contact. Use the familiar chipped edge of the original dais and the three distant doors to show the player exactly where they are. They have landed on the underside of the starting room. The whole time they were rolling the die, Cthulhu was holding the room in his hands.

His fingers uncurl from the arena rim. The three doors can still be seen beneath the transparent edge of the stone. Use distant echoes of the guardian environments as scenery only. Expand the playable dais into the broad ocean platform required below. Restore the team, record a boss-entry checkpoint and let the player initiate the encounter. A wipe returns directly here. There is no fourth dungeon, extra enemy wave, new lock or intervening puzzle.

Final encounter · Cthulhu

Implement Cthulhu, the final boss of my existing Cocopets game. Recommended level 200. Give him 300 health bars, three physical forms and nine phases. Use the existing game’s progression, pet controls, camera and combat systems. Every 1% of his maximum HP equals three bars.

Build a broad central platform in an ancient ocean arena. Surround it with colossal ruins, violent water and a distorted sky. Leave room for the traps, the three minibosses and the sword at the centre. Keep the pet and the attack warnings visible even when Cthulhu fills most of the screen.

Three forms

|Form                   |Entrance|Model and motion                                                                                                                                                                                                                                                  |
|-----------------------|--------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
|The Awakened           |Phase 1 |Show his full body at **1.5× the size of Superfiend**. He stands low and hunched, with partially unfurled wings and heavy facial tentacles.                                                                                                                       |
|The Unbound            |Phase 5 |Increase him to **3× the size of Superfiend**. Lengthen the tentacles, enlarge the shoulders and forearms, strengthen the ridges, spread broad ragged wings and reveal fissures across the body.                                                                  |
|The End Beyond the Deep|Phase 8 |Make him almost as large as the arena. Show the upper body towering over the platform, hands gripping the edges, tentacles reaching across the battlefield and wings stretching into the sky. Conceal the lower body. Keep attackable targets in reach of the pet.|

Six core attacks

For each attack, animate the preparation, show the danger zone, lock the aim, then resolve the impact. Use these initial damage targets per intended hit, calculated against the pet’s maximum HP. Match the hit area to the visible warning.

|Attack            |Player response                                                                                                  |Damage          |
|------------------|-----------------------------------------------------------------------------------------------------------------|----------------|
|Ruinous Claw      |Read three broad parallel claw lanes and move into a gap before the swipe.                                       |25%             |
|Tentacle Judgment |Keep moving as circular marks lock onto the ground. Tentacles strike them in sequence.                           |20% per impact  |
|Tide of Oblivion  |Reposition through a visible gap in a travelling wall of water.                                                  |22.5%           |
|Call of the Depths|Move in as energy gathers and the outer ring becomes dangerous. Move out when the release strikes the inner area.|25%             |
|Profane Cross     |Avoid intersecting straight or diagonal beams by moving into the spaces between them.                            |22.5% per strike|
|Drowned Mosaic    |Watch the floor sections erupt in alternating groups. Move onto a newly safe section before the next pulse.      |20% per pulse   |

Phase 1 · The Awakening · 100% to 80% · 300 to 240 bars

Start in The Awakened form. Use exactly three core attacks here. Teach the player to find the gaps in Ruinous Claw, keep moving through Tentacle Judgment and cross Tide of Oblivion. Give each attack time to resolve so its animation and safe movement are clear.

Phase 2 · The Deep Answers · 80% to 60% · 240 to 180 bars

Introduce the other three mechanics. Use Call of the Depths for the move-in, move-out sequence. Vary the order and orientation of Profane Cross and Drowned Mosaic so players have to read the arena. All six patterns should be familiar by the end of this phase.

Phase 3 · DOOM · 60% to 50% · 180 to 150 bars

At 60%, start casting DOOM. Set the initial timer to 40 seconds. Show the countdown with the objective REDUCE CTHULHU TO 50% BEFORE DOOM COMPLETES.

The player must remove 30 bars before the cast finishes. Reaching 50% interrupts DOOM and begins Phase 4. Ordinary stagger and crowd control cannot interrupt it. If the cast completes, KO every pet and end the attempt.

Phase 4 · Three Voices of R’lyeh · Hold at 50% · 150 bars

Make Cthulhu invulnerable and summon all three minibosses simultaneously.

• Reefbreaker is a heavy armoured sea creature that commits to charges and broad slams.
• Abyssal Cantor is a floating cephalopod that lays delayed circles and attacks at range.
• Drowned Ravager is a fast predator that lunges and makes narrow sweeping attacks.

Place exactly two traps in the arena. Each holds one target. Let the pet activate the traps through contextual controls. A trapped enemy can still use limited attacks but stays restrained until released or defeated.

The player traps two enemies, lures the third out of link range and kills it in isolation. Show when the link breaks. A linked enemy that dies reconstructs after a short delay. An isolated kill is permanent. Let the player release and separate the remaining enemies to finish them individually.

While the player manages the traps, Cthulhu cycles through three randomly selected, distinct attacks from the first two phases. Allow one major attack at a time. Once all three minibosses are permanently dead, clear the traps and stagger Cthulhu for exactly six seconds before Phase 5.

Phase 5 · The Unbound Form · 50% to 30% · 150 to 90 bars

Transform into The Unbound. Draw from all six core attacks. Allow up to two mechanics at once. Check their combined danger zones and timing so the pet can reach a safe position. Continue until 90 bars remain.

Phase 6 · Drowned World and Excalibur · 30% to 10% · 90 to 30 bars

At 30%, summon exactly 300 minions. Place Excalibur at the centre and begin Drowned World, a 30-second cast. Cthulhu prepares an enormous dark sword. Display the countdown and the number of souls collected out of 250.

1. Every minion killed yields exactly one soul. Send it automatically to Excalibur.
2. At 250 souls, activate Excalibur automatically. The remaining minions disperse. If the cast finishes before activation, the entire party is instantly wiped out.
3. On success, show the pet drawing Excalibur, blocking the giant dark blade and delivering one counter-slash. That single blow removes exactly 30 bars, taking Cthulhu from 90 to 60 bars, or 30% to 20%.
4. Cthulhu is stunned. Return control to the player to remove the next 30 bars through normal attacks. Phase 7 begins at 30 bars, or 10%.

Phase 7 · Unbound Catastrophe · 10% to 1% · 30 to 3 bars

Randomise the six core attacks. Allow up to three simultaneous mechanics. Check the safe route through each combination. Hold at three bars for the transformation so a large hit cannot skip the false victory.

Phase 8 · The False Victory · 1% to 30% to 5% · 3 to 90 to 15 bars

At 1%, trigger the apparent defeat once. Restore Cthulhu to 30% HP, exactly 90 bars, and reveal The End Beyond the Deep. Keep the arena legible under the giant hands and tentacles. Continue Phase 7’s random combinations of up to three mechanics until the player reduces him to 5% HP.

Phase 9 · End of Time · 5% to 0% · 15 to 0 bars

At 15 bars, begin End of Time. Display the exact warning

> END OF TIME — 13 SECONDS

Keep Cthulhu targetable and damageable. Give the player exactly 13 seconds to remove the final 15 bars. If he dies in time, cancel the cast and resolve the final victory. If the timer expires while he is alive, wipe the entire party and trigger game over. Use the same combat clock for the warning and the actual deadline.

Verify in game

Check that damage cannot skip DOOM, the three isolated kills, Excalibur, the one-time recovery at three bars or the last cast. Test linked and isolated miniboss deaths, 249 versus 250 souls, the single 30-bar counter, and victory versus timeout at the 13-second deadline. Reset all timers, enemies, hazards, form changes and one-time triggers on retry.

9 · Ending and implementation checks

When the last bar of End of Time breaks, stop the cast and remove every damaging effect before starting the victory scene. The three doorways turn upright together. For the first time in the rift, rain falls down, the wind moves away from the player and the two fairies sing together. The hanging city sinks out of the sky and the twelve seal lines reconnect over Gaia. One ordinary die drops at the pet’s feet and stays still.

Record the Rift 13 clear and campaign victory exactly once, even if the cinematic is skipped or the app is closed. Preserve existing completion rewards and replay access. Where the earlier Gaia reward is implemented, retain the cosmic Cocopet egg, astral accessory and Cthulhu trophy. Preserve previous claim flags and suppress duplicate first-clear rewards. Update any obsolete assumption of three bosses in Rift 13. For the original numbered campaign, 12 × 3 plus 4 now gives 40 main encounters across Rifts 1–13, excluding the tutorial and optional gates.

State, recovery and combat

• Save the run ID, die result, ordered doors, completed guardians, active door, safe position, surface orientation, local veil state, last safe pad, defeated regular enemy IDs, opened chests and pending boss checkpoint. Derive progress from those records. Never persist a camera halfway through a roll.
• Restart a failed main encounter at its recovery checkpoint on the same terrain. Reset only that encounter’s health, adds, casts, delayed marks, actors and temporary arena state. Preserve completed doors, defeated regular enemies and the die result. During a boss fight the boss HUD replaces the ordinary enemy counter.
• Treat each repeated threshold as a state transition with an explicit trigger. Azathoth cannot summon another spring wave on the way back down. Cthulhu cannot heal twice, skip the Excalibur sequence, trigger a second false victory or retain his old final timer. Use one combat clock for warnings, damage and deadlines. Respect the existing pause rules.
• Keep boss objectives in combat. Run through a highlighted post to transfer its tether, draw a monster into a visible trap, move out of link range and kill the exposed target. Use a visible countdown or a clear direction immediately. Add no out-of-combat riddles.

GPU and encounter budgets

• Follow the latest GPU dungeon implementation. Use detailed cel-shaded 3D bosses and inexpensive, distinct monster silhouettes. Instance repeated scenery, share materials and animation rigs, pool projectiles, cap decorative particles and reuse geometry for distant inverted canopies and streets.
• Simulate nearby combatants fully and reduce distant animation and AI updates by distance and visibility. Keep one persistent enemy record per ID. Prepare reachable neighbouring surfaces in all directions before a jump. Use instancing, simplified distant geometry and selective reflection captures. Streaming must remain invisible during travel, sudden reversals and revisits.
• Boss summons have independent combat requirements. For the 200 Witnesses, 100 spring enemies and 300 soul minions, maintain every required combatant and its independent hit and death state. Batch movement, queries and effects. Use simple crowd movement, spatial bins, instancing and limited cosmetic updates. A cosmetic reduction cannot reduce target availability, delay the objective or change soul counts. Give area attacks real group coverage.
• Measure the 30-second Drowned World check against the actual level-200 party. It requires at least 250 credited souls in 30 seconds, roughly 8.34 per second. Check attack caps, spawn access, automatic soul travel and frame stalls. Make the encounter feasible through density and combat tuning while preserving the exact target and timer.
• Match the existing renderer’s performance target. Measure frame time, draw calls, peak active actors and memory during the busiest transfers and crowds on the same device used for a Rift 12 baseline. Report actual figures and any untested hardware honestly.

Build and prove the hard parts first

1. Prove the first orchid-to-canopy jump with a real Cocopet, an enemy, a chest and a landmark. Test a wall, a 180° flip, a curved path and a veil crossing. Verify dodges, melee, projectiles, loot and touch input in all orientations.
2. Build the hall and all six deterministic die outcomes for testing. Confirm each order visits all three doors once, keeps the other doors locked and unlocks the final ring only after three different victories. Remove forced results from normal play.
3. Verify three independent dungeon maps, one each for Fear, Love and Sadness. Within each map, confirm that travelling between any two landmarks never changes the stage ID, loads another room or resets the objective. Confirm that only a return to the hall leads to a different dungeon. Report the measured Rift 12 baseline, each map’s walkable surface and its ratio to the baseline. Traverse each in two different orders, taking a shortcut, reversing a gravity change and revisiting a cleared path with a chest open. Reach the dormant guardian early and leave again. Verify every path works with enemies alive and every regular enemy is reachable. Reload at 199/200. Defeat the last enemy and confirm a single in-place guardian activation. Check 200 unique credits per door, 600 in total and zero extra credits from boss summons.
4. Complete the four encounters and their individual checks. Play every guardian as the first door. Test the returning hall after each clear. Test a full run, a boss wipe, a reload after a die roll, a reload during transit, a late Cthulhu retry and a skipped ending.
5. Check visibility and accessibility on desktop and mobile. Inspect the old floor immediately after landing and test reduced motion. Confirm no fight begins off camera. Verify older saves, all twelve prior rifts, the optional Anima gates and already-earned rewards still work.

Return the changed systems and files, how to enter the rift, test results, measurements, and any remaining limitations. Keep the normal game playable throughout.