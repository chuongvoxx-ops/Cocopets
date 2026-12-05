/* ---------- the Adventure overlay: the world map, the Tower and the rifts (the tabs: 21-dungeon.js setMapTab) ----------
   v480 MG: the six arcade worlds (Puff Flight, Snack Maze, Star Blaster, Gem Drop, Sling Pop, Hop Quest), their stages,
   stars, milestones and planets are gone from the game. What stays here is the overlay itself, and where the evolution
   gemstones come from now: rift stages, bosses (the rifts' and the Tower's) and the Anima gates (gemDrops below). */
let mapOpen = false;
const mapEl = $('#mapView'), mapScroll = $('#mapScroll'), mapInner = $('#mapInner'), mapCard = $('#mapCard');
function openMap() {
  if (!st) return;
  closeTray(); if (decorating) exitDecor(); if (act) endActivity(true); if (homeMode) setHomeMode(false);
  mapOpen = true; mapEl.hidden = false; document.body.classList.add('in-map');
  mapCard.hidden = true;
  setMapTab('world', true);
  sfx.chirp();
}
function closeMap() {
  mapOpen = false; mapEl.hidden = true; document.body.classList.remove('in-map'); mapCard.hidden = true;
  lastStatAt = Date.now(); updateHud();
}
/* the card over the map (a world-map place): closed, and its place no longer marked */
function closeMapCard() {
  mapCard.hidden = true;
  if (typeof WV !== 'undefined') WV.sel = null;
  $$('.wm-spot.sel,.wm-spot.pair', mapInner).forEach(x => x.classList.remove('sel', 'pair'));
}
$('#mapBack').addEventListener('click', () => { sfx.unlock(); closeMap(); });

/* ---------- evolution gemstones: rift stages, bosses and Anima gates ----------
   Measured against what the arcade stages paid (one gem for each clear of a world's last stage: about 6 to 10 an hour in
   ordinary play, 30 to 40 an hour farming one boss stage while the energy lasted), a rift run of fights, puzzles and
   bosses pays about the same: a cleared fight or puzzle stage gives a gem two times in five, every boss beaten gives one
   (a gem the boss dropped on the floor counts), and Starstones, the rarest, come only from bosses, first seals, Super
   Fiends and the Anima gates. A gate gives its own Anima's gemstone (what its Ascension costs) every time it is cleared */
const GEM_DROP = { stage: 0.4, star0: 0.05, starLv: 0.0015, starMax: 0.2, gateStar: 0.15, need: 0.6 };
/* the gem the house needs first: the next evolution's of the pet you play, then of the party, then of the others */
function gemNeeded() {
  if (!st) return null;
  const seen = new Set(), pets = [st].concat(partyPets(), st.others || []);
  for (const p of pets) { if (!p || seen.has(p)) continue; seen.add(p); const e = evoStatusOf(p); if (e && !e.gemOk) return e.nx.gem; }
  return null;
}
/* one gemstone (never a Starstone: those are rolled apart): most often the one a pet is waiting for */
function gemRoll() {
  const need = gemNeeded();
  if (need && need !== 'starstone' && Math.random() < GEM_DROP.need) return need;
  return wkeyR(Math.random, GIFT_GEMS.filter(g => g[0] !== 'starstone'));
}
const bossStarChance = lv => Math.min(GEM_DROP.starMax, GEM_DROP.star0 + GEM_DROP.starLv * Math.max(0, lv || 0));
/* the gems a win gives (not yet banked). kind: 'stage' (a rift's fight or puzzle), 'boss' (a rift boss or a Tower boss
   floor; o.got: gems already picked up in the fight, o.lv: the rift's level or the floor), 'seal' (a rift sealed for the
   first time), 'gate' (an Anima gate; o.gem: its Anima's gem, o.first: the first clear) */
function gemDrops(kind, o) {
  o = o || {}; const out = [];
  if (kind === 'stage') { if (Math.random() < GEM_DROP.stage) out.push(gemRoll()); }
  else if (kind === 'boss') { if (!(o.got > 0)) out.push(gemRoll()); if (Math.random() < bossStarChance(o.lv)) out.push('starstone'); }
  else if (kind === 'seal') out.push('starstone');
  else if (kind === 'gate') { out.push(o.gem && GEMS[o.gem] ? o.gem : gemRoll()); if (o.first || Math.random() < GEM_DROP.gateStar) out.push('starstone'); }
  return out;
}
/* bank gems into the shared pouch; returns the results screen's lines: the gems, and which pet can evolve now */
function bankGems(gems) {
  const lines = []; if (!gems || !gems.length) return lines;
  gems.forEach(k => { st.gems[k] = Math.min(99, (st.gems[k] || 0) + 1); });
  const an = n => /^[AEIOU]/.test(n) ? 'An' : 'A';
  lines.push([gemSVG(gems[0]), gems.length > 1 ? `${gems.length} gemstones: ${gems.map(k => GEMS[k].name).join(', ')}` : `${an(GEMS[gems[0]].name)} ${GEMS[gems[0]].name}`]);
  const h = gemEvoHint(gems); if (h) lines.push(h);
  return lines;
}
/* the line that says a gem just won lets a pet evolve: the one you play first, then the others */
function gemEvoHint(gems) {
  if (!gems || !gems.length) return null;
  const ready = p => { const e = evoStatusOf(p); return !!(e && e.bondOk && e.gemOk && gems.includes(e.nx.gem)); };
  if (ready(st)) return [ICON.sparkle, `${st.name} can evolve now. Open the card!`];
  const other = (st.others || []).find(ready);
  return other ? [ICON.sparkle, `${other.name} can evolve now. Switch to ${other.name} on the card.`] : null;
}
/* where a gemstone is found now, for the evolution card, the Team screen and the bond toast */
function gemSourceText(key) {
  return key === 'starstone' ? 'beat a boss in the Tower or a rift (Super Fiends always drop one), seal a rift for the first time, or clear an Anima gate'
    : 'clear rift stages, beat bosses in the Tower and the rifts, or clear an Anima gate';
}
