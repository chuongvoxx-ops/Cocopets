/* ---------- the gift box shop and its opening ceremony ---------- */
/* (v717: the Gift Boxes tab of the shop, 22d) */
function openGiftShop() { openShop('gifts'); }
function confirmGiftBuy() { if (sheetKind !== 'shop') openShop('gifts'); shAsk('gifts', 'buy'); }
function buyGift() {
  if (!st) return;
  const back = smBack(); closeSheet();   /* v716: a box opened from the Summon page: back to it after the reveal */
  const items = applyGiftBox(rollGiftBox(Math.random, st.dun.pity || 0));
  saveLocalNow(); updateHud();
  playGiftCeremony(items); giftBack = back;
}

/* ---------- the opening (v718, the user: "redesign the summoning screen where we summon eggs and weapons ... contemporary and sleek like the other pages") ----------
   One screen for a summon and for a box, dressed like the pages it opens from: the pool's own picture far back, one thing floating in the middle (a jewelled egg, an astral ring, the gift box), a tap, a burst of light in the colour of the best
   thing inside, then the cards turn over one by one, the six-stars (a jackpot's three, a pair of twins) large above the rest. A second tap turns them all. Stages: 1 waiting, 2 opening and turning, 3 all shown */
const giftWrap = $('#giftWrap'), gwBox = $('#gwBox'), gwItems = $('#gwItems'), gwActions = $('#gwActions');
let giftItems = null, giftStage = 0, giftT = 0, giftTs = [], giftAgain = 0;
const PET_STAR_R = { 3: 'common', 4: 'epic', 5: 'legend', 6: 'legend' }, GW_STAR = { 3: '#7FC4FF', 4: '#BE95FF', 5: '#FF92BE', 6: '#FFD36E' };
const giftBest = items => items.map(i => i.kind === 'card' ? CARDS[i.id].r : i.kind === 'pet' || i.kind === 'weapon' ? PET_STAR_R[i.stars] : 'common').sort((a, b) => R_ORDER.indexOf(b) - R_ORDER.indexOf(a))[0] || 'common';
let giftBack = null, giftMode = 'box', giftTwinMsg = false;   // (v460 META: the first twins' message, shown by this reveal)
const GW_POOL = { eggs: ['Starlight Hatchery', 'hatchery', 'summon', 'Tap to hatch'], weapons: ['Astral Arsenal', 'arsenal', 'summon', 'Tap to summon'], box: ['Gift Boutique', 'boutique', 'shop', 'Tap to open'] };
const giftLater = (f, ms) => { giftTs.push(setTimeout(f, ms)); };
/* v723: never over a dungeon. What was to open there, and a card still open when a stage begins, waits (what is in it is the player's already) and is shown at home, when nothing else is open */
let giftNow = null; const giftWait = [], giftInArc = () => typeof arc !== 'undefined' && !!arc.open;
function giftAside() { if (giftWrap.hidden) return; const q = giftNow; giftBack = null; closeGift(false); if (q) giftWait.unshift(q); }
function giftWaitCheck() { if (!giftWait.length || !st || !running || adopting || giftInArc() || sheetKind || !giftWrap.hidden || mapOpen || !introEl.hidden) return; const q = giftWait.shift(); playGiftCeremony(q[0], q[1]); }
setInterval(giftWaitCheck, 1300);
function playGiftCeremony(items, o) {
  if (giftInArc()) { giftWait.push([items, o]); return; }
  giftNow = [items, o]; o = o || {}; smFonts(); giftItems = items; giftStage = 1; giftMode = o.mode || 'box'; giftTwinMsg = !!o.twinMsg; giftAgain = o.again || 0; giftTs.forEach(clearTimeout); giftTs = [];
  { const m = $('#gwTwinMsg'); if (m) m.remove(); } giftWrap.dataset.twins = items.some(i => i.twin) ? '1' : '';
  const best = giftBest(items), top = items.reduce((m, i) => Math.max(m, i.stars || 0), 0), pool = giftMode !== 'summon' ? 'box' : items.length && items.every(i => i.kind === 'weapon') ? 'weapons' : 'eggs', G = GW_POOL[pool];
  giftWrap.dataset.best = best; giftWrap.dataset.mode = giftMode; giftWrap.dataset.pool = pool; giftWrap.dataset.stage = '1'; giftWrap.dataset.gold = top >= 6 ? '1' : ''; giftWrap.style.setProperty('--gc', top ? GW_STAR[top] : { common: '#9FC8FF', rare: '#7FC4FF', epic: '#BE95FF', legend: '#FFD36E' }[best] || '#9FC8FF');
  $('#gwBg').style.backgroundImage = st && st.lowFx ? '' : `url("${smURL(G[1] + '-896.webp', G[2])}")`;
  $('#gwEye').textContent = G[0]; $('#gwTitle').textContent = o.title || 'Treasure box'; $('#gwSub').textContent = o.sub || ''; $('#gwHint').textContent = G[3];
  gwBox.innerHTML = o.box || giftBoxHTML(); gwBox.hidden = false; gwBox.className = 'gw-box idle';
  gwItems.innerHTML = ''; gwItems.hidden = true; gwActions.hidden = true;
  $('[data-gw="cards"]', gwActions).hidden = !items.some(i => i.kind === 'card'); $('[data-gw="again"]', gwActions).hidden = !(giftAgain && sheetKind === 'summon');
  giftWrap.hidden = false; giftWrap.scrollTop = 0;
  sfx.hum();
  clearTimeout(giftT); giftT = setTimeout(openGiftBox, 9000);
  setTimeout(() => { try { gwBox.focus({ preventScroll: true }); } catch (e) {} }, 60);
}
function giftConfetti(n, big) {
  if (st && st.lowFx || reduceMotion) return;
  const box = $('#gwConfetti'), cols = ['#FFF6D2', '#FFE09A', '#FFFFFF', '#C9B4FF', getComputedStyle(giftWrap).getPropertyValue('--gc').trim() || '#FFD36E']; n = Math.min(n, 54);
  let html = '';
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = (big ? 150 : 100) + Math.random() * (big ? 210 : 130); html += `<i style="--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d * 1.15 - 20).toFixed(0)}px;--s:${(0.5 + Math.random() * 1.1).toFixed(2)};--c:${cols[i % cols.length]};--dl:${(Math.random() * 0.14).toFixed(2)}s"></i>`; }
  box.insertAdjacentHTML('beforeend', html);
  setTimeout(() => { box.innerHTML = ''; }, 1700);
}
function openGiftBox() {
  if (giftStage !== 1) return;
  giftStage = 2; giftWrap.dataset.stage = '2'; clearTimeout(giftT);
  gwBox.className = 'gw-box shake';
  sfx.twang(); buzz(20);
  giftLater(() => {
    gwBox.className = 'gw-box pop';
    const fl = $('#gwFlash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
    sfx.crash(); sfx.sparkle(); buzz(50);
    giftConfetti(34, giftBest(giftItems) === 'legend');
    giftLater(revealGifts, reduceMotion ? 60 : 420);
  }, reduceMotion ? 50 : 760);
}
/* one card: its picture, its stars, its name */
function giftTile(it) {
  if (it.kind === 'weapon') return wepGiftTile(it);   // v561 WP
  if (it.kind === 'card') return { r: CARDS[it.id].r, c: CARD_R[CARDS[it.id].r].c, full: abilityCardHTML(cardAbility(it.id, it.lv), { isNew: it.isNew, up: it.up, maxed: it.maxed }) };
  if (it.kind === 'pet') { const E = E8[e8Of(abilityElement(it.form.pal))] || E8.light; return { r: PET_STAR_R[it.stars], stars: it.stars, html: petSVG(it.form, { frame: 'fit', eyes: 'happy', mouth: 'smile' }), name: it.name, sub: `<i class="sm-el" style="--ec:${E.color}"></i>${E.name}` }; }
  if (it.kind === 'crystals') return { r: 'item', c: '#6FD0FF', html: SMI.gem, name: `+${nComma(it.n)}`, sub: 'Crystals' };
  if (it.kind === 'gem') return { r: 'item', c: GEMS[it.gem].color, html: gemSVG(it.gem), name: GEMS[it.gem].name, sub: 'Gem' };
  if (it.kind === 'stones') return { r: 'item', c: '#E08BFF', html: shPic('stone-96'), name: `×${it.n}`, sub: it.n > 1 ? 'Fusion Stones' : 'Fusion Stone' };
  if (it.kind === 'coins') return { r: 'item', c: '#FFCF73', html: TWI.coin, name: `+${nComma(it.n)}`, sub: 'Coins' };
  if (it.kind === 'food') return { r: 'item', c: '#FFB48A', html: SNACK_SVG[it.crop], name: SNACKS[it.crop].name, sub: `×${it.n}` };
  return { r: 'item', c: '#8FE6D2', html: SNACK_SVG[it.id], name: DRINKS[it.id].name, sub: `+${DRINKS[it.id].energy} energy` };
}
function giftCard(it, d) { const t = giftTile(it), s = t.stars || 0;
  return `<div class="gw-tile k-${it.kind} r-${t.r}${s ? ` s${s}` : ''}" style="--d:${d.toFixed(2)}s;--rc:${s ? GW_STAR[s] : t.c || '#9FC8FF'}"><div class="gw-flip"><div class="gw-back">${SMI.spark}</div><div class="gw-front">${t.full || `<span class="gw-art">${t.html}</span><span class="gw-cap">${s ? clStars(s) : ''}<b>${esc(t.name)}</b><small>${t.sub || ''}</small></span>`}</div></div></div>`; }
function revealGifts() {
  gwBox.hidden = true; giftWrap.dataset.stage = '3';
  const best = giftBest(giftItems), pets = giftMode === 'summon', top = giftItems.reduce((m, i) => Math.max(m, i.stars || 0), 0), weps = giftItems.length && giftItems.every(i => i.kind === 'weapon');   // (v561 WP: a weapon summon)
  const jacks = giftItems.filter(i => i.jack === 'a').length, twins = giftItems.filter(i => i.twin === 'a').length, wait = giftItems.filter(i => i.owed).length, n = giftItems.length, W = ['', '', '', '', 'Four-star', 'Five-star', 'Six-star'][top];   // v716, v460 META
  $('#gwTitle').textContent = jacks ? `Jackpot${jacks > 1 ? ` ×${jacks}` : ''}` : twins ? `Six-star twins${twins > 1 ? ` ×${twins}` : ''}` : weps || pets ? (top >= 4 ? `${W} ${weps ? 'weapon' : top === 6 ? 'Legendary' : 'pet'}` : `New ${weps ? 'weapon' : 'pet'}${n > 1 ? 's' : ''}`) : best === 'legend' ? 'Legendary' : 'Your treasure';
  $('#gwSub').textContent = wait ? `${wait} wait${wait > 1 ? '' : 's'} for room in your ${weps ? 'weapon bag' : 'pet house'}` : '';
  if (giftTwinMsg) { const m = document.createElement('p'); m.id = 'gwTwinMsg'; m.className = 'gw-twinmsg'; m.textContent = TWIN_MSG; $('#gwSub').after(m); giftTwinMsg = false; if (st && st.twinIntro === 1) { st.twinIntro = 2; saveSoon(); } }
  /* the six-stars that came together stand in a row of their own, above, and turn last */
  const wide = [], rest = []; giftItems.forEach(it => { if (it.jack === 'b' || it.twin === 'b') { if (wide.length) { wide[wide.length - 1].push(it); return; } } if (it.jack || it.twin === 'a') wide.push([it]); else rest.push(it); });
  const step = reduceMotion ? 0.02 : 0.13, big = wide.length * 1, cols = rest.length === 1 && !big ? 1 : rest.length <= 2 && !big ? 2 : rest.length <= 6 && !big ? 3 : big && rest.length > 4 ? 5 : 4; let d = 0; const at = [];
  const low = rest.map(it => { const h = giftCard(it, d); at.push([d, it, 0]); d += step; return h; }).join(''), high = wide.map(g => { d += reduceMotion ? 0 : 0.25; const h = `<div class="gw-wide ${g[0].jack ? 'k-jack' : 'k-twins'}">${wide.length > 1 ? `<em style="--d:${d.toFixed(2)}s">${g[0].jack ? 'Jackpot' : 'Twins'}</em>` : ''}<div>${g.map((it, i) => giftCard(it, d + i * step)).join('')}</div></div>`; at.push([d, g[0], 1]); d += g.length * step; return h; }).join('');
  gwItems.className = 'gw-items'; gwItems.dataset.n = cols; gwItems.innerHTML = high + (low ? `<div class="gw-grid" style="--n:${cols}">${low}</div>` : ''); gwItems.hidden = false;
  at.forEach(([t, it, w]) => giftLater(() => {
    if (giftStage < 2) return; const r = it.kind === 'card' ? CARDS[it.id].r : it.stars ? PET_STAR_R[it.stars] : '';
    if (it.stars >= 6) { sfx.fanfare(); giftLater(() => sfx.fanfare(), 380); giftConfetti(w ? 54 : 44, true); buzz([60, 40, 90]); }
    else if (r === 'legend') { sfx.fanfare(); giftConfetti(26, true); buzz(60); }
    else if (r === 'epic') sfx.sparkle();
    else sfx.blip();
  }, (t + 0.3) * 1000));
  giftLater(giftDone, (d + 0.55) * 1000);
}
function giftDone() { if (giftStage < 2 || giftStage === 3) return; giftStage = 3; gwActions.hidden = false; try { $('[data-gw="done"]', gwActions).focus({ preventScroll: true }); } catch (e) {} }
/* a tap while they turn: all at once */
function giftSkip() { if (giftStage !== 2 || gwItems.hidden) return; giftTs.forEach(clearTimeout); giftTs = []; gwItems.classList.add('now'); if (giftBest(giftItems) === 'legend') sfx.fanfare(); else sfx.sparkle(); giftLater(giftDone, 260); }
function closeGift(toCards) {
  giftNow = null; giftWrap.hidden = true; giftStage = 0; clearTimeout(giftT); giftTs.forEach(clearTimeout); giftTs = [];
  $('#gwConfetti').innerHTML = ''; gwItems.innerHTML = ''; $('#gwBg').style.backgroundImage = '';
  updateHud();
  if (mapOpen && mapTab === 'dungeon') renderDungeon();
  if (sheetKind === 'summon') renderSummon();   /* v716: the new balance, places and count */
  { const f = giftBack; giftBack = null; if (f) f(); }
  if (toCards) openCards(cardsSlot);
}
giftWrap.addEventListener('click', e => { if (giftStage === 1 && !e.target.closest('#gwBox')) { sfx.unlock(); openGiftBox(); } });
gwBox.addEventListener('click', () => { sfx.unlock(); openGiftBox(); });
giftWrap.addEventListener('click', e => {
  const b = e.target.closest('[data-gw]');
  if (b) { const n = giftAgain; closeGift(b.dataset.gw === 'cards'); if (b.dataset.gw === 'again' && sheetKind === 'summon') { const Q = smQuote(summonTab, n >= 10); if (!Q.why) smO = { k: 'ask', Q }; sfx.boop(); renderSummon(); } return; }
  giftSkip();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !giftWrap.hidden) { e.stopImmediatePropagation(); if (giftStage === 1) openGiftBox(); else if (giftStage === 3) closeGift(false); } }, true);

/* ---------- summoning: crystals become eggs, eggs become pets. 84% three-star, 10% four-star, 5% five-star, 1% six-star ---------- */
const SUMMON_COST = 1000, SUMMON_N = 10, SUMMON_ONE = 120;
/* a jewelled egg like the one on the Hatchery's picture; for ten, four more behind it */
function eggsSVG(n) { const shell = 'M0-92C41-92 71-24 71 22 71 69 39 94 0 94S-71 69-71 22C-71-24-41-92 0-92Z', dots = (a, b, c) => `<g opacity=".95"><ellipse cx="-31" cy="-22" rx="17" ry="19" fill="${a}"/><ellipse cx="24" cy="-50" rx="13" ry="14" fill="${b}"/><ellipse cx="44" cy="-4" rx="13" ry="16" fill="${c}"/><ellipse cx="4" cy="-6" rx="9" ry="10" fill="${b}"/><ellipse cx="-14" cy="-66" rx="9" ry="8" fill="${c}"/><ellipse cx="-38" cy="66" rx="13" ry="11" fill="${b}"/><ellipse cx="34" cy="68" rx="15" ry="12" fill="${a}"/></g>`;
  const egg = (x, y, k, a, b, c, main) => `<g transform="translate(${x} ${y}) scale(${k})"><g clip-path="url(#gwEc)"><path d="${shell}" fill="url(#gwEs)"/>${dots(a, b, c)}<path d="${shell}" fill="url(#gwEd)"/></g>${main ? `<path d="M-70.500 30Q0 66 70.500 30L68 48Q0 86-68 48Z" fill="url(#gwEg)" stroke="#9a5a2a" stroke-width="1.600" stroke-linejoin="round"/><path d="M-69 37Q0 74 69 37" fill="none" stroke="#fff3c4" stroke-width="1.800" opacity=".8"/>${[-50, -36, 36, 50].map(x => `<circle cx="${x}" cy="${(57 - x * x * 0.0052).toFixed(1)}" r="4" fill="#c23fc4" stroke="#fff0b9" stroke-width="1.400"/>`).join('')}<path d="M0 19 21 48 0 78-21 48Z" fill="url(#gwEg)" stroke="#9a5a2a" stroke-width="1.600"/><path d="M0 28 14.500 48 0 69-14.500 48Z" fill="#c23fc4"/><path d="M0 28 14.500 48H-14.500Z" fill="#f08bea"/><path d="M0 28 5 48-5 48Z" fill="#ffe3fb"/><path class="gw-crack" pathLength="1" d="M-60-6-42-20-28-4-10-24 6-6 24-26 40-8 58-20" fill="none" stroke="#fff7d6" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>` : ''}<path d="${shell}" fill="none" stroke="#7d4f86" stroke-width="${main ? 2 : 2.6}" opacity=".7"/><ellipse cx="-34" cy="-48" rx="10" ry="22" transform="rotate(26 -34 -48)" fill="#fff" opacity=".85"/></g>`;
  return `<svg class="gw-egg" viewBox="-130 -120 260 250" aria-hidden="true"><defs><clipPath id="gwEc"><path d="${shell}"/></clipPath><radialGradient id="gwEs" cx=".36" cy=".26" r=".95"><stop offset="0" stop-color="#fffdf7"/><stop offset=".5" stop-color="#fdeee9"/><stop offset="1" stop-color="#e2c6e6"/></radialGradient><radialGradient id="gwEd" cx=".34" cy=".24" r="1"><stop offset=".45" stop-color="#5b2f77" stop-opacity="0"/><stop offset="1" stop-color="#5b2f77" stop-opacity=".62"/></radialGradient><linearGradient id="gwEg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6cf"/><stop offset=".5" stop-color="#ffcb66"/><stop offset="1" stop-color="#cf8438"/></linearGradient></defs>${n > 1 ? egg(-84, 42, 0.5, '#9fd4ff', '#ffd27a', '#c5a2f6') + egg(84, 42, 0.5, '#ffb0a0', '#c5a2f6', '#ffd27a') + egg(-55, 8, 0.6, '#c5a2f6', '#8fe3cf', '#f6a3cc') + egg(55, 8, 0.6, '#8fe3cf', '#f6a3cc', '#9fd4ff') : ''}${egg(0, n > 1 ? 18 : 6, n > 1 ? 0.98 : 1.16, '#f59cc9', '#ffcf73', '#c09bf2', 1)}</svg>`; }
const giftBoxHTML = () => shPic('box', 'gw-pic', 384);
function pityLeft() { return Math.max(0, PITY_N - (st && st.pity10 || 0)); }
/* (the page that shows all this: 22c-summon.js, v716) */
function doSummon(n) {
  if (!st) return { ok: false, why: 'state' };
  const free = n >= SUMMON_N && (st.freeTen || 0) > 0, cost = free ? 0 : n >= SUMMON_N ? SUMMON_COST : SUMMON_ONE, room = MAX_PETS - petCount();
  if (room < (free ? SUMMON_N : 1)) return { ok: false, why: 'room' };
  if ((st.crystals || 0) < cost) return { ok: false, why: 'crystals', need: cost - (st.crystals || 0) };
  st.crystals -= cost; if (free) st.freeTen--;
  const count = Math.min(n, room), items = [], ten = n >= SUMMON_N, sure = ten && pityLeft() === 0;
  // (developer tools can make every egg a six-star, to try them out)
  const rolls = []; for (let i = 0; i < count; i++) rolls.push(st.dev6 ? 6 : rollStars());
  if (sure && !rolls.includes(6)) rolls[Math.floor(Math.random() * count)] = 6;
  // v460 META: six-star twins. The eggs are resolved in their order, so the first-ever 6★ (and only it) takes the guarantee
  const TW = twinResolve(rolls, st.twinGuaranteeUsed, TWIN_RNG.f || Math.random); let spare = room - count, intro = false;
  for (let i = 0; i < count; i++) {
    const stars = rolls[i], g = summonGenome(stars), name = speciesName(g.form).split(' ').pop();
    const f = newPetFields(name, g);
    st.others.push(f);
    const T = TW.list[i];
    items.push({ kind: 'pet', stars, form: g.form, name, uid: f.uid, twin: T.twin ? 'a' : '' });
    if (T.twin) { const b = twinAward(f, g, spare > 0); if (spare > 0) spare--; items.push(b); if (T.sure) intro = true; }
  }
  if (TW.used) st.twinGuaranteeUsed = 1;
  if (intro) st.twinIntro = 1;   // (the first-time message is owed until the reveal shows it)
  if (ten) st.pity10 = rolls.includes(6) ? 0 : Math.min(PITY_N, (st.pity10 || 0) + 1);
  st.summons = (st.summons || 0) + count;
  if (count < n) st.crystals += Math.round(cost * (n - count) / n);
  st.eggHist = (Array.isArray(st.eggHist) ? st.eggHist : []).concat(items.map(i => ({ s: i.stars, n: i.name, e: e8Of(abilityElement(i.form.pal)), t: i.twin === 'b' ? 1 : 0, at: Date.now() }))).slice(-100);   // v716: what this summon brought (the History page)
  if (sheetKind && sheetKind !== 'summon') closeSheet(); petsChanged();   /* (the Summon page stays under the reveal) */
  saveLocalNow(); updateHud();
  playGiftCeremony(items, { mode: 'summon', twinMsg: intro, again: n, title: count > 1 ? `${count} eggs` : 'One egg', sub: st.dev6 ? 'Developer test: every egg a 6★' : free ? 'Your welcome gift' : sure ? 'A 6★ is certain' : '', box: eggsSVG(count) });
  return { ok: true, items, cost, sure };
}

/* ---------- v460 META: six-star twins ----------
   Every summon or gacha roll (the egg summon, single or ten; a mystery egg's hatch) that lands a 6★ makes ONE twin check
   afterwards: 50% (TWIN_CHANCE; 25% until v716, the user: "the rule about 50% chance of a twin 6 star summons") to award two 6★ pets, else one. The account's first-ever 6★ roll is twins for certain
   (st.twinGuaranteeUsed: set in the same save as the pets it awarded, so a reload or a retry cannot repeat it; an old save
   that already owns a 6★ from an egg counts as used, 04-state). The base 6★ rate is untouched; the bonus pet never rolls
   again; nothing lower than 6★ is ever a twin; fusion never reads or spends any of this. v718, the user: "I don't mean the exact same 6 star
   cocopets twice, I meant 2 different randomised 6 stars pets": the second is a 6★ roll of its own (another element, another face; it was a copy). A twin the house has no room for waits
   (st.twinOwed) and hatches as soon as a place frees up */
const TWIN_CHANCE = 0.5, TWIN_MSG = 'congrats, sometimes there’s a twins and this can happen';
const TWIN_RNG = { f: null };   // (the twin check's dice: Math.random, unless a test seeds it)
/* pure: the outcome of each roll, in order. used: the guarantee already spent. R: the dice (one draw per later 6★) */
function twinResolve(rolls, used, R) {
  R = R || Math.random; let u = !!used; const list = [];
  rolls.forEach((s, i) => {
    if (s < 6) { list.push({ i, stars: s, twin: false, sure: false }); return; }
    if (!u) { u = true; list.push({ i, stars: 6, twin: true, sure: true }); return; }
    list.push({ i, stars: 6, twin: R() < TWIN_CHANCE, sure: false });
  });
  return { list, used: u };
}
/* the second of the two: a six-star rolled afresh, until it is another element, another kind of ears or body, and another name than the first */
function twinGenome(a) { let g = null; const face = f => [f.ears && f.ears.t, f.body && f.body.t, f.tail && f.tail.t].join(), el = f => e8Of(abilityElement(f.pal)), nm = f => speciesName(f).split(' ').pop();
  for (let i = 0; i < 40; i++) { g = summonGenome(6); if (!a || (el(g.form) !== el(a) && face(g.form) !== face(a) && nm(g.form) !== nm(a))) break; } return { g, name: nm(g.form) }; }
/* the bonus pet of a twin roll: into the house now (fits), or owed until a place frees up. Returns its reveal item */
function twinAward(f, g, fits) {
  const T = twinGenome(g.form), name = T.name, dna = T.g.dna, form = T.g.form;
  if (!fits) { st.twinOwed = (Array.isArray(st.twinOwed) ? st.twinOwed : []).concat([{ name, dna, form }]).slice(-20); return { kind: 'pet', stars: 6, form, name, uid: null, twin: 'b', owed: true }; }
  const t = newPetFields(name, { dna, form });
  st.others.push(t);
  return { kind: 'pet', stars: 6, form: t.forms[0], name, uid: t.uid, twin: 'b' };
}
/* a mystery egg (the egg shop, pearls, the very first egg) is a gacha roll too: its 6★ gets the same one check. p is the
   pet just hatched (already in the save) */
function eggTwinCheck(p) {
  if (!st || !p || starsOf(p.rarity) < 6) return;
  const TW = twinResolve([6], st.twinGuaranteeUsed, TWIN_RNG.f || Math.random), T = TW.list[0];
  st.twinGuaranteeUsed = 1;
  if (!T.twin) { saveLocalNow(); return; }
  const b = twinAward(p, { dna: p.dna, form: formOf(p) }, MAX_PETS - petCount() > 0);
  if (T.sure) st.twinIntro = 1;
  petsChanged(); saveLocalNow(); Store.touch(); updateHud();
  const a = { kind: 'pet', stars: 6, form: formOf(p), name: p.name, uid: p.uid, twin: 'a' };
  setTimeout(() => playGiftCeremony([a, b], { mode: 'summon', twinMsg: T.sure, title: 'Twins inside', sub: `${p.name}'s egg held two`, box: eggsSVG(1) }), 900);
}
/* an owed twin hatches once there is room; the first-time message, if the app closed before the reveal showed it */
function twinOwedCheck() {
  if (!st || !running || adopting || (typeof arc !== 'undefined' && arc.open) || sheetKind || !giftWrap.hidden || mapOpen || !introEl.hidden) return;
  const owed = Array.isArray(st.twinOwed) ? st.twinOwed : [], room = MAX_PETS - petCount();
  if (owed.length && room > 0) {
    const n = Math.min(owed.length, room), items = [];
    owed.slice(0, n).forEach(w0 => { let w = w0; if (/ II$/.test(w.name)) { const T = twinGenome(w.form); w = { name: T.name, dna: T.g.dna, form: T.g.form }; }   /* (one owed as a copy, before v718) */ const f = newPetFields(w.name, { dna: w.dna, form: w.form }); st.others.push(f); items.push({ kind: 'pet', stars: starsOf(f.rarity), form: f.forms[0], name: f.name, uid: f.uid }); });
    st.twinOwed = owed.slice(n); petsChanged(); saveLocalNow(); updateHud();
    playGiftCeremony(items, { mode: 'summon', title: 'Your waiting twin', sub: '', box: eggsSVG(items.length) });
    return;
  }
  if (st.twinIntro === 1) { st.twinIntro = 2; saveSoon(); toast(TWIN_MSG, 4200); }
}
setInterval(twinOwedCheck, 1700);

/* ---------- the level-10 gift: three eggs, each a three- to five-star pet (never a six-star), the first time the pet you
   play reaches level 10. Shown at home once nothing else is open; eggs the house has no room for wait (st.lv10Owed)
   and hatch as soon as a place frees up ---------- */
const LV10_EGGS = 3, LV10_RATES = [[3, 50], [4, 35], [5, 15]];
function lv10Stars() { let r = Math.random() * 100; for (const [s, w] of LV10_RATES) { r -= w; if (r < 0) return s; } return 3; }
function lv10Check() {
  if (!st || !running || adopting || (typeof arc !== 'undefined' && arc.open) || sheetKind || !giftWrap.hidden || mapOpen || !introEl.hidden) return;
  if (!st.lv10Eggs && (st.dlv || 1) >= 10) { st.lv10Eggs = 1; st.lv10Owed = LV10_EGGS; saveSoon(); }
  const owed = st.lv10Owed || 0, room = MAX_PETS - petCount(); if (!owed || room < 1) return;
  const count = Math.min(owed, room), items = [];
  for (let i = 0; i < count; i++) {
    const stars = lv10Stars(), g = summonGenome(stars), name = speciesName(g.form).split(' ').pop(), f = newPetFields(name, g);
    st.others.push(f); items.push({ kind: 'pet', stars, form: g.form, name, uid: f.uid });
  }
  st.lv10Owed = owed - count; petsChanged(); saveLocalNow(); updateHud();
  playGiftCeremony(items, { mode: 'summon', title: 'Level 10 gift', sub: `${count} egg${count > 1 ? 's' : ''}${st.lv10Owed ? ` · ${st.lv10Owed} more when there is room` : ''}`, box: eggsSVG(count) });
}
setInterval(lv10Check, 1500);
