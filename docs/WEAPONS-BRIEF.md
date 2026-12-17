# Cocopets · Orbiting Weapons

## Implementation prompt for Claude

Build the complete weapon system below inside my existing Cocopets game. Work directly in the project, integrate it into playable battles, town and progression, then test it. The player controls a Cocopet. Every weapon floats independently of the pet’s anatomy.

As I move, my pet fires its usual projectile. A sword peels away from its orbit, cuts across the same enemy and curls back beside me. The next two shots reverse the blade and lift it. On shot four, the blade wheels through the group. If I switch to a Satellite, I see and hear two separate projectiles leave together on each normal attack. I never have to press a weapon button.

Start by tracing the actual normal-attack commit, projectile spawning, damage ownership, attack-amplifying accessory, Pets & Team, town workshop, boss and dungeon rewards, egg summons, pity, inventory and save paths. Reuse the live engine, UI, economy and GPU renderer. Keep the current pet controls, camera, skills, elemental rules, dungeon difficulty and other equipment intact. Finish all five families and all 50 items.

The complete specification is here. If the companion JSON is provided, import or adapt its data to the project’s existing format. Use one runtime catalogue for models, combat, drops, previews and tooltips. The exact roster, four-step chains, eight dagger hits, original pet firing behaviour, 5% base six-star chance, summon exclusivity and egg pity rules are fixed. Other new numbers are first-pass tuning values. Centralise them so they can be playtested.

## 1. One weapon per Cocopet

- Add a **Weapon** slot to each owned pet in **Pets & Team**. Any pet can equip any family, regardless of pet stars, rig or element. Gear stays with its owner on swaps. Dual Daggers occupy one slot and always produce two blades.
- Give every active, equipped pet its own orbit, combo clock and damage ownership. Follow existing combat rules for player and AI party members. Benched pets, previews, clones, temporary helpers and summoned Anima never create an extra copy of a weapon.
- Use a unique instance for each inventory copy. Store the instance ID, stable definition ID, smith rank, random mark, lock state and one authoritative equipment link. Resolve name, tier, family, model and trait from the definition. Moving an equipped item shows its current owner and updates both loadouts atomically. Auto-return equipment safely if a pet is consumed by fusion or released.
- Make empty slots playable. Unequipped pets retain normal combat. Nothing attacks while merely orbiting. The inventory and smith preview may animate freely without spawning live attacks.

## 2. How one shot drives the weapon

Listen once when a pet actually commits a normal attack. Use the attack ID to deduplicate. One volley, spread, burst or multi-projectile normal counts as one action. Each separately committed normal during held fire counts once. Keep the existing shot count, range, aim, cooldown, speed and resource behaviour. Changing weapons must never slow the pet.

Strong attacks, ultimates, counterattacks, damage ticks, reflected damage, follow-up hits and weapon effects cannot start or advance a weapon combo. Continue to amplify eligible pet damage during transformations. When a form suppresses the pet’s normal attacks, reset the chain and hide the orbit until ordinary combat returns.

### Rhythm and damage

**S** is the raw damage of one representative primary normal projectile at the pet’s current stats, before the new amplifier, critical rolls and target mitigation. Use the standard per-projectile value on a spread shot. Never copy the whole volley, a critical hit, the final damage dealt or target HP. **T** is the current interval between normal actions. **R** is normal targeting range. **W** is one typical small enemy’s body diameter, independent of the boss or pet’s scale.

Each number in the next table is a multiple of S for one direct hit. A pair means two separate contacts. The last column measures sustained direct damage to one target per committed normal, excluding the pet’s own attack, all bonuses, misses and extra targets.

|Family      |Step 1                       |Step 2                       |Step 3                        |Step 4                         |S per normal|
|------------|-----------------------------|-----------------------------|------------------------------|-------------------------------|------------|
|Broadsword  |Left cut · 1.00              |Right cut · 1.15             |Rising cut · 1.25             |Full circle · 1.80             |1.3         |
|Claymore    |Diagonal chop · 2.20         |Reverse cleave · 2.50        |Rising heave · 2.70           |Ground breaker · 3.80          |1.4         |
|Dual Daggers|Left then right · 0.60 + 0.60|Right then left · 0.65 + 0.65|Twin rising cuts · 0.70 + 0.70|Crossed execution · 0.85 + 0.85|1.4         |
|Spear       |Low sweep · 1.10             |Straight thrust · 1.20       |Reverse sweep · 1.30          |Piercing lunge · 1.50          |1.275       |
|Satellite   |Pulse · 1.10                 |Compressed pulse · 1.15      |Core shot · 1.20              |Nova shell · 1.55              |1.25        |

- **Broadsword, Spear and Satellite** take one step per normal, cycling on shots 1, 2, 3, 4. Start a new chain on shot 5.
- **Dual Daggers** execute two cuts per normal. Shots 1, 2, 3, 4 produce cuts 1–2, 3–4, 5–6 and 7–8. Both cuts of step 4 are finisher hits. An effect that fires once per finisher triggers once for the pair.
- **Claymore** starts its four heavy swings on shots 1, 3, 5, 7. On shots 2, 4, 6, 8 the pet still fires while the weapon follows through, recovers and prepares. Shot 9 starts the next chain. Count the recovery beat after step 4. The weapon starts moving immediately on the first normal.
- Advance on commitment even on a miss. Require successful contact for on-hit effects. Dropping a target never forces the pet to stop firing. Use the current normal’s aim every time. Preserve combo progress when changing targets, but keep victim-specific conditions bound to the right enemy.
- Reset after more than max&#40;1.5 seconds, 2.5 × T&#41; without a committed normal, on unequip or swap, or when leaving active combat. Use game time so pause never consumes the combo window. Attack speed changes affect future timings. A slow-firing pet must be able to finish a chain.
- Use timed simulation events and swept attacks. Melee weapons fly to the normal attack’s legal target or clamped aim point, swing there, then curve back. Do not move the pet or require it to enter melee range. At close range use a compact swing. Obstructions and invulnerability still apply. A whiff plays the animation without guaranteed damage.
- Keep one record per owner, weapon instance, chain, step, sub-hit and target. Deduplicate bosses with multiple colliders. Take the selected primary first when inside the shape, then use contact order and stable IDs for ties. Use the stated extra reach only for follow-through. No new targeting across walls or unreachable areas.

Show four small combo indicators beside the active pet’s portrait. Fill one per weapon step, split each indicator into two ticks for daggers, and show the Claymore recovery beat by dimming its edge. When the finisher is ready, briefly brighten the weapon itself. Let the player see when to line up a thrust, cluster targets or save the last swing for a boss.

### Motion and attack shapes

Set the orbit around the pet’s body centre, above the feet, with horizontal clearance based on the body bounds. Start near 1.25 body radii, tilt the orbit about 15° and take about 3 seconds per revolution. Bank into turns and let the tip trail. Ease around the face, account for unusually large rigs and snap the anchor cleanly on teleports. At high attack speed blend the end of one motion into the next. Pet movement, hit timing and enemy telegraphs always take priority.

#### Broadsword

A double-edged blade about one pet body long. Keep the guard and tip readable even when viewed from above. Roll the flat of the blade toward the camera, alternate the leading edge, then turn the rising cut into a wheel around the target. A short, clean swish ends in a bright steel chord.

Schedule contact at 0.32 T after the normal begins. Sweep a 120° arc through the target, radius 1.5 W. Centre the final 360° cut on the target position with radius 1.8 W. One contact per enemy per step. Target caps by step are 3 / 3 / 3 / 5 per direct hit.

#### Claymore

A thick, two-handed slab about 1.6 pet bodies long with a heavy pommel and wider orbit. Keep the edge clear of the floor on small rigs. The tip dips under its own weight. Lift from below, hang for a beat and drive the bevel into the ground. Trail the hilt behind the turn and kick small chips outward at impact. Give the final hit a low bell-like thud.

Schedule contact at 0.68 T after the normal begins. Steps 1–3 strike a 145° sector of radius 1.9 W through the chosen point. Step 4 lands in a disc of radius 2.2 W at that point. Lock the landing point at commitment so quick enemies can escape. Target caps by step are 4 / 4 / 4 / 6 per direct hit.

#### Dual Daggers

Two visibly separate blades, each about 0.55 pet bodies long, travelling 180° apart. Treat both as a single item. Each blade starts on the opposite side. Stagger contact with two short metallic ticks, trade sides on step 2, climb in parallel on step 3 and close an X on hits 7 and 8. Restore the opposing orbit smoothly.

Schedule contact at 0.16 T and 0.46 T after the normal begins. Each blade cuts one target. Both prefer the same enemy. Recheck the target on the second cut. If it died, the second blade may redirect once to a legal enemy within 1.5 W of the first. Target caps by step are 1 / 1 / 1 / 1 per direct hit.

#### Spear

A long shaft about 1.8 pet bodies end to end. A contrasting spearhead, visible ferrule and short pennant make direction easy to read. Spin around the shaft’s midpoint, swing low, draw the butt back, thrust, counter-sweep and extend through the enemy line. Use a sharp whistle and a brief metallic snap when the point reaches full extension.

Schedule contact at 0.3 T after the normal begins. Steps 1 and 3 sweep 150° at radius 1.65 W through the target. Steps 2 and 4 test a swept lane 0.8 W wide along the aim line from the pet through the target, extending up to 1 W and 2 W beyond it respectively. Stop at walls. Target caps by step are 3 / 3 / 3 / 5 per direct hit.

#### Satellite

A floating mechanical or magical sphere roughly 0.5 pet bodies in diameter. Orbiting shells belong to one orb and never count as extra weapons. The orb stays in orbit. Swivel its aperture to aim, compress the light, eject a dense projectile, recoil, then vent. Open the entire shell on shot 4. Layer a bass pulse beneath the pet’s normal sound.

Fire as the pet shoots and resolve damage on projectile collision. Launch one real projectile from the orb per normal attack. Use the pet’s aim and normal projectile rules, 1.35× standard visual diameter, a slightly wider collision radius and the same effective range. Use one direct impact per round. Handle a muzzle close to cover through the existing safe spawn check. Target caps by step are 1 / 1 / 1 / 1 per direct hit.

### Models and visual effects

Use polished, GPU-rendered 3D models in the established Cocopets cel-shaded style. Build shared family rigs with item-specific geometry, bevels, materials and moving pieces. Lower tiers need strong silhouettes. Give 4★ items a moving detail, 5★ items a signature trail and 6★ items a model transformation tied to their trait. Use the named visual details below. Make all ten models in a family recognisable at gameplay size. Preserve the pet’s element in the hit accent, including pink for Light. The weapon’s material never forces an element change.

## 3. Move attack amplification to the weapon

Find the actual accessory that currently buffs all outgoing attacks. Move that one offensive function to the weapon slot. Remove its old contribution from gear rolls, derived stats, previews, tooltips and the damage calculation. Keep the accessory slot, its items, upgrade history, locks and every unrelated bonus. If that would leave an item without a function, give it the existing defensive accessory’s equivalent HP bonus at its tier and rank.

On a versioned migration, capture each already-equipped pet’s old universal bonus before removing it. Keep that value as a clearly labelled legacy minimum in that pet’s weapon slot. Use the greater of that minimum and the equipped weapon’s bonus. Never add the two. A pet without an old bonus starts at zero. This protects existing builds without granting a weapon or creating a new way to obtain 6★ gear. Keep original save data recoverable and verify that reloading cannot duplicate anything.

Use this starting curve if the live game has no equivalent balanced progression. Where the current accessory already has a calibrated curve, map it to the new slot and report the mapping.

|Stars|At +0|At +5|At +10|Cost factor|
|-----|-----|-----|------|-----------|
|3★   |8%   |13%  |18%   |1×         |
|4★   |12%  |17%  |22%   |2×         |
|5★   |16%  |21%  |26%   |3×         |
|6★   |20%  |25%  |30%   |4×         |

Apply this bonus exactly once to all attack damage owned by that pet, including normal shots, strong attacks, ultimates, damaging status ticks, pet-owned transformed or mounted attacks, direct weapon hits and their secondary effects. Preserve existing ownership rules for Anima and summons. If a source already inherits amplified damage, skip the second multiplication. Leave healing, shields, fixed scripted damage, environmental hazards, other pets and enemy damage unchanged.

For an ordinary percentage bonus A expressed as a fraction, use these reference calculations before the usual target resolution.

- A pet attack deals its existing eligible raw damage × &#40;1 + A&#41;.
- A direct weapon hit deals S × step coefficient × &#40;1 + A&#41; × &#40;1 + applicable mark bonus + direct trait bonus&#41;.
- A secondary effect deals its listed multiple of S × &#40;1 + A&#41;. It receives no extra step multiplier, mark or direct trait bonus.

Carry the original attack’s element and apply defence, resistance, vulnerability and immunity once per impact. Only direct hits use the pet’s normal critical rules. No weapon damage may feed the normal-attack event, create bonus resource gain or bypass existing caps on on-hit effects. Secondary damage cannot crit, trigger more traits, lifesteal, generate charge or start another effect. Preserve kill credit and rewards.

For a damage check, use S = 100 and a 6★ Satellite at +0 giving +20%. Disable marks, traits, crits and mitigation in a test fixture. Four ordinary shots still fire for 120 each. The four additional shots hit for 132, 138, 144 and 186. The combined total is 1,080. A 500-damage strong attack becomes 600 and spawns no weapon shot.

## 4. Random rewards and Weapon Summon

Add **Weapons** alongside **Eggs** in the existing summon menu. Reuse the existing currency, standard equivalent single and multi-pull prices, reveal and skip controls, confirmation, history and transaction handling. Show the current weapon pity progress, base rates, applicable guarantees and every item in the pool before spending. Use an orbiting weapon reveal that resolves into the actual item, its stars, mark and trait.

|Source             |When to roll                                            |3★ |4★ |5★ |6★|
|-------------------|--------------------------------------------------------|---|---|---|--|
|Weapon Summon      |Each ordinary pull before pity                          |45%|35%|15%|5%|
|Main boss          |Independent 20% chance of one weapon per eligible defeat|55%|35%|10%|0%|
|Whole dungeon clear|One guaranteed additional weapon                        |55%|35%|10%|0%|

Boss percentages describe the rarity **after** the drop succeeds. Count a complete dungeon run once, including reward-eligible replays. In a rift with three bosses and three connected sections, make three boss checks and one completion award. The final boss can legitimately give both. Preserve existing rewards. Boss phases, adds, ordinary enemies, checkpoint reloads and repeated claim callbacks award no extra weapons.

**Roll order**

1. Determine rarity from the source table and apply the live egg pity rules only for Weapon Summon. Use its actual thresholds, soft and hard pity behaviour, qualifying results, reset rules and multi-pull ordering, with the base 6★ weapon chance fixed at 5%. Keep egg and weapon counters independent. If rules are hard-coded for eggs, extract the shared policy and regression-test eggs. Report any missing policy instead of inventing a threshold.
2. Pick one of the five families uniformly, then one definition uniformly among that family’s items of the rolled rarity. Every eligible item has a chance on every roll. No pet, stage, element, weapon history or inventory bias. No type selector, rate-up, boss-specific pool, duplicate protection or hidden reroll.
3. Give each new copy one permanent random mark from the four equally likely options below. Keep its name, stars and signature fixed. Duplicates remain separate items with their own rank, mark and lock.
4. Commit each result with its unique instance ID, currency and pity state in one durable transaction. Resolve a multi-pull in order, even when the animation is skipped. Reuse the saved result on a retry. Use the existing secure game RNG and authoritative reward path where available. Reserve space or use the existing reward inbox so a full bag cannot lose paid rewards.

**6★ weapons come only from Weapon Summon.** There are ten, giving each a 0.5% chance on an ordinary pre-pity pull. Each individual 5★ has a 1% chance. Never award 6★ weapons from drops, crafting, fusion, trading up, events, gifts, starter gear or migration. Egg twins and first-time twin guarantees belong only to pet summons. A weapon pull always yields one weapon. It cannot consume egg guarantees. Bosses and clears never advance either pity counter.

|Mark |Chance|Applies to direct weapon hits only           |
|-----|------|---------------------------------------------|
|Edge |25%   |+5% on steps 1–3                             |
|Crown|25%   |+12% on step 4, including dagger cuts 7 and 8|
|Hunt |25%   |+6% against non-boss enemies                 |
|Titan|25%   |+6% against bosses                           |

## 5. Town, inventory and upgrades

Put the **Weaponsmith** at the existing workshop southeast of the town plaza, or use the current equivalent if the town layout has changed. Keep the workshop’s current functions. Let the pet walk up to a glowing anvil, interact, choose an item and see a rotating preview with both current and next values. Show the change to total pet amplification, cost, wallet balance and a clear maximum-rank state.

- Start at +0 and upgrade to +10. Each successful rank adds one percentage point to base amplification on the default curve. Upgrades always succeed. Preserve the item, its trait, its mark and its rarity. A +10 5★ stays 5★.
- Use the existing town soft currency. Default cost for the next rank is 100 × next rank × the tier factor above. For example, taking a 5★ from +4 to +5 costs 1,500. No duplicate is required. Validate funds and rank, debit and upgrade once, then immediately refresh equipment, stats and appearance. Light an inlay at +5 and refine the trail at +10.
- Show family, stars, level, equipped pet, mark, trait, amplification, combo rhythm and source on item inspection. Filter by family, stars, equipped and locked status. Compare before swapping. Show the true change when a legacy minimum applies. Protect equipped and locked copies from sale or dismantling. Never auto-consume duplicates.
- Use the training grounds to preview a full cycle against a single dummy or a group. Separate pet, weapon and trait damage in the training breakdown. Keep practice effects away from other town residents. Use existing touch, keyboard and controller conventions.

## 6. The 50 weapons

Every family has two 3★, three 4★, three 5★ and two 6★ definitions. That gives 10, 15, 15 and 10 weapons respectively. The names and visuals below are part of the specification. A weapon’s story or rift theme never limits its drop location.

### How to resolve traits

Count only direct contacts from this weapon’s current chain. Unless a row says otherwise, effects requiring a hit fire once per qualifying step on its first success. Direct percentage bonuses apply to each eligible victim. “After cut 8” settles once when the eighth cut resolves, including a miss, using only previously earned charges. For projectiles, count earlier numbered hits confirmed by the time a dependent hit resolves. A late projectile cannot change a resolved finisher or the next chain. Isolate counters by chain ID, expire unused charges on interruption, and let already launched legal impacts finish under their original owner and snapshot. Clear all pending effects on encounter teardown.

Measure radii from the point of contact. A disc size gives its radius. A lane size gives its full width. Apply secondary target caps per pulse or lane. All delayed attacks telegraph their actual area. An attack that says “other” excludes its source victim. Additional echoes, stars, slashes and pulses are separate trait effects. Keep exactly four primary steps and eight primary dagger cuts.

### 1. Broadswords

|ID  |Stars|Weapon and model                                                                            |Signature effect                                                                                                                                                                                                                                                            |
|----|-----|--------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
|BS01|3★   |**Bronze Gladius** · Leaf-shaped bronze blade, red cord and an apple-pip pommel.            |**First Bite** · Step 1 deals +15% direct damage against enemies above 80% HP.                                                                                                                                                                                              |
|BS02|3★   |**Corsair’s Edge** · Blue steel with a small brass bell hanging inside the guard.           |**Wide Chime** · Step 4 gains 15% radius. The bell swings once at contact.                                                                                                                                                                                                  |
|BS03|4★   |**Nishiki** · White enamel, vermilion scales and paired fin guards.                         |**Upstream** · Step 3 deals +20% direct damage to enemies already hit by step 2.                                                                                                                                                                                            |
|BS04|4★   |**Scarlet Thorn** · A thorn guard curls around a rose-glass fuller.                         |**Rose Fence** · Step 4 leaves a thorn circle at its impact point for 1.5 s. The first three enemies touching it take 0.20 S each, once per enemy.                                                                                                                          |
|BS05|4★   |**Nightwatch** · A crooked lantern hangs from the spine of a black iron blade.              |**Second Wick** · If step 1 strikes at least two enemies, widen the step 2 arc to 180° and add 15% direct damage to step 2.                                                                                                                                                 |
|BS06|5★   |**Calypso** · A green sea-glass blade containing a submerged bell tower.                    |**Undertow** · On step 4, a wave runs back to the pet from the impact point. Deal 0.50 S once to up to four enemies in a 1 W lane. Include enemies at the origin.                                                                                                           |
|BS07|5★   |**Tsukuyomi** · Pink lacquer, a crescent guard and three folding petals.                    |**Full Bloom** · Steps 1–3 open one petal each on a hit. Each open petal adds 10% direct damage and 5% radius to step 4. Close all petals afterwards.                                                                                                                       |
|BS08|5★   |**Regalia** · A clear blade with an inverted gold crown suspended inside.                   |**Royal Double** · If step 3 hits exactly one enemy, a mirrored blade follows step 4 after 0.25 s and cuts the same disc for 0.65 S each, up to three targets.                                                                                                              |
|BS09|6★   |**Janus** · An ivory cathedral key with a living doorway cut through its blade.             |**The Fourth Door** · Steps 1–3 each open a tiny door on first contact. When step 4 lands, each door sends a cut to the centre of the wheel through a 0.8 W lane for 0.40 S per enemy, up to three enemies per door. Include the endpoint even if the door is already there.|
|BS10|6★   |**Excalibur** · A pink sun in a winged hilt. Seven feather blades lock into one golden edge.|**Coronation** · Step 4 opens the blade into a crown. Distribute seven homing feathers round-robin among enemies hit by that step, starting with the primary. Each deals 0.18 S. A lone boss takes all seven.                                                               |

### 2. Claymores

|ID  |Stars|Weapon and model                                                                                                                                                              |Signature effect                                                                                                                                                                                                                                   |
|----|-----|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
|CL01|3★   |**Iron Cleaver** · A slab of furnace iron with a hinge as its crossguard.                                                                                                     |**Hot Start** · Step 1 deals +10% direct damage. The hinge glows on the backswing.                                                                                                                                                                 |
|CL02|3★   |**Highland Steel** · A broad slate blade with a copper spine and moss along the flat.                                                                                         |**Landslip** · Increase the radius of the step 4 impact by 12%.                                                                                                                                                                                    |
|CL03|4★   |**Magma Fang** · A split basalt edge with orange teeth that clench on impact.                                                                                                 |**Crush** · Deal +10% direct damage to targets below 35% HP.                                                                                                                                                                                       |
|CL04|4★   |**Admiral’s Wrath** · An anchor-shaped sword threaded with blue rope.                                                                                                         |**Broadside** · Step 2 sweeps 200° and can hit two additional enemies.                                                                                                                                                                             |
|CL05|4★   |**Thunderhead** · A thick copper coil loops through the squared blade.                                                                                                        |**Conductor** · When step 3 hits, send one spark to the nearest other enemy within 2 W of the first contact for 0.65 S.                                                                                                                            |
|CL06|5★   |**Vulcan** · Obsidian plates slide apart to reveal a white-hot furnace.                                                                                                       |**Caldera** · Step 4 leaves a molten disc matching the impact for 1.5 s. Pulse at 0.5, 1 and 1.5 s for 0.40 S each, up to five enemies per pulse.                                                                                                  |
|CL07|5★   |**Atlas** · A stone titan’s carved eyelid lifts along the blade.                                                                                                              |**Awakening** · Steps 1–3 each leave a rune on every enemy they hit. Step 4 consumes those runes for +12% direct damage per rune against that enemy. Track each enemy separately.                                                                  |
|CL08|5★   |**Borealis** · Two silver rails frame a free-falling blade of polar light.                                                                                                    |**Cold Verdict** · If the primary is below 50% HP just before step 4 connects, a second edge falls on its position after 0.35 s for 1.60 S in a 1 W disc, capped at three enemies.                                                                 |
|CL09|6★   |**Balmung** · A black cratered greatsword carries half of a luminous moon on each face. The two halves form a fractured moon above the impact point just before they collapse.|**Moonfall** · Step 4 plants a lunar shadow. After 0.65 s the two halves close on the same disc for 2.40 S to up to six enemies. Give the shadow a thin, friendly silver rim so players can lure enemies into it.                                  |
|CL10|6★   |**Requiem** · A broken bronze belfry forms the blade. A suspended clapper swings inside.                                                                                      |**Funeral Peal** · Steps 1–3 each store one toll on contact. When step 4 lands, release all stored tolls, 0.20 s apart, as concentric rings of radius 1.5, 2.2 and 3 W in order. Each filled disc deals 0.80 S once per enemy, up to five per toll.|

### 3. Dual Daggers

|ID  |Stars|Weapon and model                                                                                       |Signature effect                                                                                                                                                                                                                                          |
|----|-----|-------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
|DD01|3★   |**Crescent Knives** · Two curved citrus blades with green leaf grips.                                  |**Zest** · Cut 1 deals +25% direct damage to an enemy at full HP.                                                                                                                                                                                         |
|DD02|3★   |**Twin Stilettos** · Long sewing needles with red thread trailing between their eyes.                  |**Stitch** · Cut 8 deals +20% direct damage if cut 7 struck the same enemy.                                                                                                                                                                               |
|DD03|4★   |**Ivory & Onyx** · One black feather and one white feather with sharpened silver barbs.                |**Inkblot** · If cut 4 connects, stain that enemy. Cuts 5–8 deal +10% direct damage to it.                                                                                                                                                                |
|DD04|4★   |**Coral Fangs** · One coral knife and one polished fishbone knife.                                     |**Skipjack** · If the first cut of a pair defeats its target, the second can redirect within 3 W and gains +25% direct damage on that redirect.                                                                                                           |
|DD05|4★   |**Flashpoint** · A dark flint fang and a brass blade that scrape sparks together.                      |**Kindle** · Each even cut hitting the same enemy as the immediately preceding odd cut adds 0.07 S in sparks to that enemy.                                                                                                                               |
|DD06|5★   |**Medusa’s Kiss** · Purple velvet grips, emerald fangs and glass reservoirs.                           |**Eightfold Sting** · Each cut leaves a bead on its victim. After cut 8, pop all beads on living victims for 0.08 S each. A full chain on one target deals 0.64 S extra.                                                                                  |
|DD07|5★   |**Scylla & Charybdis** · Two translucent shark fins with tiny bubbles inside.                          |**Feeding Rush** · When a cut defeats an enemy, prime the next cut in this chain for +40% direct damage. A cut can consume one charge and earn the next.                                                                                                  |
|DD08|5★   |**Kitsunebi** · Two candle knives with flames bending in opposite directions.                          |**Foxfire** · Cuts 4 and 8 each cast a wisp on contact. It seeks another enemy within 2 W for 0.50 S, or returns to the original victim for 0.25 S if alone.                                                                                              |
|DD09|6★   |**Chronos & Kairos** · Hour and minute hands connected by a broken clock face that turns backwards.    |**Borrowed Time** · Record each successful cut’s contact point. After cut 8, replay those points in reverse, one every 0.06 s. Each echo hits one enemy within 0.9 W for 0.15 S, preferring the original victim. Echoes never advance the eight-cut chain.|
|DD10|6★   |**Eros & Thanatos** · A pink winged heart knife orbits opposite a black horned knife with a split tail.|**Love and Ruin** · An odd cut draws half a heart. Its matching even cut on that victim completes it. After cut 8 each completed heart bursts on its victim for 0.30 S and splashes 0.12 S to up to two others within 1 W. Cap at four hearts total.      |

### 4. Spears

|ID  |Stars|Weapon and model                                                                         |Signature effect                                                                                                                                                                                                                                                                               |
|----|-----|-----------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
|SP01|3★   |**Bamboo Lance** · A bamboo shaft with a leaf tip and a cricket-shaped ferrule.          |**Long Reed** · Extend the finishing thrust an additional 0.75 W beyond the target.                                                                                                                                                                                                            |
|SP02|3★   |**Crimson Pike** · A red comb-shaped spearhead and a long white feather.                 |**Wake Up** · Step 1 sweeps 180° instead of 150°.                                                                                                                                                                                                                                              |
|SP03|4★   |**Warden’s Spear** · A blue paper lantern folds beneath a narrow silver point.           |**Guiding Light** · The step 2 thrust widens from 0.8 W to 1.2 W and may hit one more enemy.                                                                                                                                                                                                   |
|SP04|4★   |**Reef Hunter** · The hooked fins of a swordfish close around a central point.           |**Shear** · Thrusts deal +15% direct damage to the second and later targets in contact order.                                                                                                                                                                                                  |
|SP05|4★   |**Solar Standard** · A brass sun disc with swivelling petals and a green cloth streamer. |**Follow the Sun** · Step 3 deals +20% direct damage to enemies the step 2 thrust struck.                                                                                                                                                                                                      |
|SP06|5★   |**Gáe Bolg** · Sand-coloured vertebrae telescope around an obsidian barb.                |**Burrowing Fang** · Each thrust leaves its tip underground. After 0.25 s a tooth erupts at the first impact for 0.30 S to up to three enemies in a 1 W disc.                                                                                                                                  |
|SP07|5★   |**Skadi** · A split crystal hook trails a ribbon of green polar light.                   |**Northern Line** · When step 4 lands, pull a luminous tether back through its lane. Deal 0.55 S once to up to five enemies along the return. The tether never drags a boss.                                                                                                                   |
|SP08|5★   |**Eden** · An unopened flower grows through a spiral of golden thorns.                   |**Seedbed** · Each sweep that connects plants one bud at the first impact. When step 4 lands, each planted bud blooms for 0.35 S each within 1.6 W, up to four enemies per bud.                                                                                                                |
|SP09|6★   |**Longinus** · An emerald world turns inside two intersecting compass blades.            |**Four Horizons** · Four compass points open where the fourth step first connects. Fire two perpendicular lanes through that centre, each 6 W long and 0.9 W wide, one aligned with the thrust. Each lane deals 0.55 S to up to five enemies. Enemies at the crossing take both.               |
|SP10|6★   |**Gungnir** · A white star floats ahead of a midnight lance engraved with constellations.|**True North** · Step 2 pins a star to its first victim. If alive and within reach on step 4 impact, send a second lance from that impact through the marked enemy for 1.20 S to up to four enemies along a 1 W lane. Include both endpoints. For coincident endpoints, strike a 1 W disc once.|

### 5. Satellites

|ID  |Stars|Weapon and model                                                                                                                                        |Signature effect                                                                                                                                                                                                                                             |
|----|-----|--------------------------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
|SA01|3★   |**Brass Sentry** · A little wooden sphere with a riveted brass cap and a spring-loaded lens.                                                            |**Snap Shot** · Launch the first heavy round 25% faster with unchanged reach.                                                                                                                                                                                |
|SA02|3★   |**Pearl Lens** · A glass bubble with a fish-shaped brass pupil.                                                                                         |**Pop** · The fourth shell deals 0.15 S splash to up to two other enemies within 1 W.                                                                                                                                                                        |
|SA03|4★   |**Amber Prism** · A honey-gold orb with hexagonal shutters and two tiny antennae.                                                                       |**Royal Jelly** · If shots 1 and 2 struck the same enemy, shot 3 deals +20% direct damage to it.                                                                                                                                                             |
|SA04|4★   |**Tempest** · A tiny storm cloud spins inside a silver weather globe.                                                                                   |**Forked Flash** · Shot 4 arcs to one additional enemy within 2 W for 0.40 S.                                                                                                                                                                                |
|SA05|4★   |**Ice Comet** · A faceted blue core trails a short fan of ice-glass fins.                                                                               |**Long Tail** · Any heavy round travelling at least 0.65 R before impact deals +8% direct damage.                                                                                                                                                            |
|SA06|5★   |**Nautilus** · A copper diving bell with a rotating porthole and pearl ballast.                                                                         |**Depth Charge** · Shot 4 lodges a pearl at its contact point. After 0.40 s it bursts for 0.55 S in a 1.75 W disc, up to four enemies.                                                                                                                       |
|SA07|5★   |**Overdrive** · A tiny three-piston reactor with bright amber circuits.                                                                                 |**Hot Circuit** · Shots 1–3 each light one piston on impact. Each lit piston adds 14% direct damage to shot 4. Open the exhaust ports when it hits.                                                                                                          |
|SA08|5★   |**Kepler** · An ivory observatory dome with a long folding telescope.                                                                                   |**Parallax** · Shots 2 and 4 refract on impact. Hit up to two other enemies within 2.5 W for 0.30 S each, or focus one 0.25 S ray on the victim if alone.                                                                                                    |
|SA09|6★   |**Helios** · A black pearl passes across a miniature rose-gold sun. Its corona flares at alignment.                                                     |**Totality** · Shot 4 collapses into a narrow beam from its launch point through its victim. Trace the legal shot lane at 1 W width for 1.05 S once per enemy, up to five, including the victim. The normal heavy shell still lands.                         |
|SA10|6★   |**Orion** · A porcelain planet splits into petal plates around three sleeping stars. When all three wake, align them like Orion’s Belt before they dive.|**First Light** · Shots 1–3 each wake one star on impact. When shot 4 lands, release all awake stars. Each seeks a different nearby enemy within 3 W for 0.40 S, falling back to the primary when alternatives run out. With one boss all three dive into it.|

## 7. Build and verify before handing back

Start by testing the entire loop with one item. Equip Corsair’s Edge, fire four ordinary shots, save, reload, upgrade at the smith and try the updated model in training. Then complete the other families, every model and trait, all reward sources, the summon UI and migration. Keep debug controls out of released builds.

Pool projectiles, trails, markers and temporary effects. Share meshes and materials where practical. Reuse existing targeting and spatial queries to limit enemy checks. Fade cosmetic trails and simplify distant detail at lower quality settings. Preserve hit counts, shapes, damage and timing at all settings. On death, pet removal, form changes, restart, map change and exit, cancel uncommitted attacks and release obsolete listeners and pooled objects. Let committed shots follow the game’s existing lifetime rules in the same encounter. Cancel all remaining damage when the encounter ends.

### Acceptance tests

1. **Catalogue.** Assert 50 unique IDs and names, 10 per family, exact 2 / 3 / 3 / 2 tier counts per family and a working model, icon and trait for every row. Test each signature’s trigger, miss case, target cap and reset. Verify all weapons work on different pet sizes and elements.
2. **Cadence.** Over eight committed normals, keep eight original attacks. At full accuracy, expect eight direct Broadsword hits, four Claymore hits, sixteen dagger cuts, eight Spear contacts on one target or eight additional Satellite shots. Test held input, spread shots, speed buffs, movement, idle reset, misses, target changes, walls and an interrupted finisher. Verify a single weapon hit cannot count twice on one multi-part boss.
3. **Damage.** With S = 100, full accuracy and all bonuses, mitigation and crits disabled, eight normals must add 1,040 Broadsword, 1,120 Claymore, 1,120 dagger, 1,020 Spear or 1,000 Satellite damage. Check the amplified example in section 3. Test every skill category and confirm a true +20% applies once even to damage derived from another skill. Check immune boss phases and paused gameplay.
4. **Signatures.** Check Janus against one stationary boss for three 0.40 S cuts, Balmung for one delayed 2.40 S impact, Chronos & Kairos for at most eight secondary echoes, Longinus for two crossing hits, and Orion for three stars on a lone target. Verify no extra combo steps or runaway procs.
5. **Economy.** Check roll boundaries and seeded samples for base rates separately from pity-enabled runs. Verify the same pity triggers and resets as Eggs, independent counters, multi-pull order, duplicate pulls, save/reload, full inventory and transaction retries. Assert zero possible 6★ drops from every non-summon source. A three-boss clear averages 1.6 weapons across many runs.
6. **Persistence.** Migrate a real old-save fixture twice. Compare offensive bonuses before and after. Verify locked copies, swapping, pet fusion, insufficient funds, +10 cap, failed saves, repeated clicks, clear rewards and reconnection without loss or duplication.
7. **Balance and performance.** Measure single-target and grouped damage over 30 seconds by family at equal gear, plus the old accessory baseline and an empty slot. The additional heavy shot can take total basic-attack damage above twice its previous value on a single-shot pet. Measure actual boss time-to-defeat and the share of damage from strong attacks and ultimates before changing balance. Preserve the requested heavy shots. Flag excessive power and suggest specific tuning without silently changing enemies or pet attack cadence. Profile a busy Rift 3 boss encounter with Anima active before and after. Compare frame times, draw calls, peak projectile counts and cleanup after repeated runs.

### Handoff

Return the changed files, how to equip, summon and upgrade a weapon, the actual egg pity policy reused, any departures from these defaults, automated test results, measured damage and performance, and any checks you could not run. Include in-game captures of all five families and at least one 6★ finisher when the project environment supports capture. Clearly distinguish measured results from proposed values.