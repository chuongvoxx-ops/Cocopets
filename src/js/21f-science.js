/* ---------- v480 SY: the Science building (Cocopets Town, the 'science' door in 24d): release a pet to the wild ----------
   A released pet leaves for good, but its abilities can stay behind on cards: a Blank Card keeps its Strong attack, a Mega
   Blank Card its Ultimate (its own skills, petSkills in 20k1s). A kept card joins the ability cards (02d: keptCard /
   keptAbility; the deck holds it as 'ks:<k>' or 'ku:<k>') and any pet can carry it in a slot of its kind from the Ability
   cards screen, where it replaces the skill there like any card. Without a blank card that ability is lost with the pet,
   and the screen says so before anything happens. Blank Cards cost 150 crystals, Mega Blank Cards 500, here or in the Shop.
   Rules: the pet you play and the party's pets cannot be released (take one out of the party first, here or in Pets &
   Team), so the last pet never can; a confirm step; one atomic save (the pet out, the blanks spent, the cards in) before a
   gentle goodbye. What else pointed at the pet: the party list, the screens' chosen pet (Team, Accessories, Ability cards),
   the fusion picks; its accessories go back to the bag unworn, the ability cards it carried stay in the collection, Animas
   belong to the household. Saved: st.blank, st.megaBlank, st.kcards (04-state). */
const BLANK_COST = 150, MEGA_COST = 500, KCARD_MAX = 300, BLANK_MAX = 999;
const BLANKS = {
  blank: { key: 'blank', name: 'Blank Card', cost: BLANK_COST, slot: 'strong', what: 'Keeps a released pet\'s Strong attack as an ability card any pet can equip' },
  mega: { key: 'megaBlank', name: 'Mega Blank Card', cost: MEGA_COST, slot: 'ult', what: 'Keeps a released pet\'s Ultimate as an ability card any pet can equip' },
};
const BLANK_OF = slot => slot === 'ult' ? BLANKS.mega : BLANKS.blank;
const kcUid = () => 'c' + Math.random().toString(36).slice(2, 9);
/* a saved st.kcards, checked: real moves, unique ids, short names (04-state sanitize) */
function cleanKcards(list) {
  const seen = new Set(), out = [];
  (Array.isArray(list) ? list : []).forEach(c => {
    if (!c || typeof c !== 'object' || typeof c.k !== 'string' || !/^[a-z0-9]{4,12}$/.test(c.k) || seen.has(c.k)) return;
    const m = skillParse(c.id); if (!m || (m.slot !== 'strong' && m.slot !== 'ult')) return;
    seen.add(c.k);
    out.push({ k: c.k, id: m.id, from: (typeof c.from === 'string' ? c.from.replace(/[<>]/g, '').slice(0, 14) : '') || 'a friend', stars: Math.round(numOr(c.stars, 3, 1, 6)), el: typeof c.el === 'string' && E8[c.el] ? c.el : '', at: Math.floor(numOr(c.at, 0, 0, 1e14)) });
  });
  return out.slice(0, KCARD_MAX);
}
/* the cards, drawn: a pale Blank Card with a dashed frame waiting for a move; a Mega Blank Card in violet and gold */
function blankCardSVG(mega, cls) {
  const n = blankCardSVG.n = (blankCardSVG.n || 0) + 1, g = `syBc${n}`, h = `syBh${n}`, star = (cx, cy, r, ri) => { let d = ''; for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 4, rr = i % 2 ? ri : r; d += (i ? 'L' : 'M') + r1(cx + Math.cos(a) * rr) + ' ' + r1(cy + Math.sin(a) * rr); } return d + 'Z'; };
  if (!mega) return `<svg class="sy-card${cls ? ' ' + cls : ''}" viewBox="0 0 48 64" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#D6E6F6"/></linearGradient></defs>`
    + `<rect x="4" y="3" width="40" height="58" rx="7" fill="url(#${g})" stroke="#2B2433" stroke-width="2.6"/>`
    + `<rect x="9" y="8.5" width="30" height="47" rx="4.5" fill="none" stroke="#86ADD6" stroke-width="1.7" stroke-dasharray="3.2 2.8"/>`
    + `<path d="${star(24, 31, 9, 3.4)}" fill="#C7DDF4" stroke="#6F98C6" stroke-width="1.4" stroke-linejoin="round"/>`
    + `<circle cx="16" cy="18" r="1.6" fill="#9CC1E6"/><circle cx="33" cy="45" r="1.3" fill="#9CC1E6"/><path d="M9 52L39 12" stroke="#FFFFFF" stroke-width="4" opacity=".55" stroke-linecap="round"/></svg>`;
  return `<svg class="sy-card mega${cls ? ' ' + cls : ''}" viewBox="0 0 48 64" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#7A4BD0"/><stop offset="1" stop-color="#2E1B5A"/></linearGradient><linearGradient id="${h}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFB3E6"/><stop offset=".5" stop-color="#9FE8FF"/><stop offset="1" stop-color="#FFE38A"/></linearGradient></defs>`
    + `<rect x="4" y="3" width="40" height="58" rx="7" fill="#FFD447" stroke="#2B2433" stroke-width="2.6"/><rect x="7.5" y="6.5" width="33" height="51" rx="5" fill="url(#${g})" stroke="#A2680A" stroke-width="1.2"/>`
    + `<rect x="11" y="13" width="26" height="38" rx="4" fill="url(#${h})" opacity=".28"/><rect x="11" y="13" width="26" height="38" rx="4" fill="none" stroke="#FFE38A" stroke-width="1.3" stroke-dasharray="3 2.6"/>`
    + `<path d="${star(24, 32, 10.5, 4)}" fill="#FFF4C2" stroke="#2B2433" stroke-width="1.5" stroke-linejoin="round"/><circle cx="24" cy="32" r="2.4" fill="#FFB43C"/>`
    + `<path d="M17 11.5l2.4 2.6L24 9.5l4.6 4.6 2.4-2.6-1 5H18z" fill="#FFD447" stroke="#2B2433" stroke-width="1.2" stroke-linejoin="round"/>`
    + `<circle cx="14" cy="50" r="1.4" fill="#FFF4C2"/><circle cx="35" cy="20" r="1.2" fill="#FFF4C2"/><path d="M9 54L39 14" stroke="#FFFFFF" stroke-width="3.4" opacity=".22" stroke-linecap="round"/></svg>`;
}
/* the Shop's rows (07g renderShop) */
function blankShopHTML() {
  if (!st) return '';
  const cr = st.crystals || 0;
  const row = B => { const have = st[B.key] || 0, btn = n => `<button class="btn small" type="button" data-sci="buy" data-k="${B.key}" data-n="${n}"${cr < B.cost * n ? ' aria-disabled="true"' : ''} aria-label="Buy ${n} ${B.name}${n > 1 ? 's' : ''} for ${B.cost * n} crystals">×${n} ${ICON.crystal}${fmtNum(B.cost * n)}</button>`;
    return `<div class="shop-row sy-blank-row"><span class="shop-ic">${blankCardSVG(B === BLANKS.mega)}</span><span class="shop-copy"><b>${B.name}</b><small>${B.what}</small><small class="shop-have">${have ? `You have ${have}` : 'None yet'}</small></span><span class="shop-buy">${btn(1)}${btn(5)}</span></div>`; };
  return `<h3 class="sec" data-shop-sec="blanks">Blank Cards</h3><div class="shop-list">${row(BLANKS.blank)}${row(BLANKS.mega)}</div><p class="note">Used at the Science building in town: when a pet is released to the wild, a Blank Card keeps its Strong attack and a Mega Blank Card its Ultimate, for any pet to equip.</p>`;
}
function buyBlanks(key, n) {
  const B = key === 'megaBlank' ? BLANKS.mega : key === 'blank' ? BLANKS.blank : null; if (!B || !st) return false;
  n = Math.max(1, Math.min(99, n | 0 || 1));
  const cost = B.cost * n, have = st.crystals || 0;
  if (have < cost) { sfx.wrong(); toast(`${n} ${B.name}${n > 1 ? 's' : ''} cost${n > 1 ? '' : 's'} ${fmtNum(cost)} crystals. You have ${fmtNum(have)}.`, 3000); return false; }
  st.crystals = have - cost; st[B.key] = Math.min(BLANK_MAX, (st[B.key] || 0) + n);
  sfx.coin(); toast(`${n} ${B.name}${n > 1 ? 's' : ''} bought: you have ${st[B.key]}`); updateHud(); saveSoon();
  if (sheetKind === 'shop' && typeof renderShop === 'function') renderShop(); else if (sheetKind === 'science') renderScience();
  return true;
}

/* ---- the screen: pick a pet, choose what to keep, confirm, goodbye ---- */
let sciUid = null, sciStep = 'list', sciKeep = { strong: true, ult: true }, sciBye = null;
const sciPet = () => sciUid && st ? (st.others || []).find(p => p.uid === sciUid) || (st.uid === sciUid ? st : null) : null;
/* why a pet cannot be released ('' when it can) */
function releaseWhyNot(p) {
  if (!st || !p) return 'gone';
  if (p === st || p.uid === st.uid) return 'You are playing as this pet. Switch to another one first.';
  if (petCount() <= 1) return 'Your only pet cannot leave.';
  if (partyPets().includes(p)) return 'This pet is in the party. Take it out of the party first.';
  if ((typeof fusing !== 'undefined' && fusing) || (typeof evolving !== 'undefined' && evolving)) return 'Busy right now.';
  return '';
}
/* the kept card a pet's move would make, and whether the house already has it as strong or stronger */
function keptAlready(id, stars) { return (st.kcards || []).find(c => c.id === id && c.stars >= stars) || null; }
function openScience(uid) { if (!st) return; sciUid = uid || null; sciStep = sciUid ? 'pet' : 'list'; sciKeep = { strong: true, ult: true }; sciBye = null; openSheet('science', ''); renderScience(); }
const sciHead = () => `<div class="sheet-grab" aria-hidden="true"></div><button class="icon-btn sheet-close" type="button" data-sheet-close aria-label="Close">${ICON.close}</button>`;
const sciWallet = () => `<div class="shop-wallet sy-wallet"><span>${blankCardSVG(false, 'sy-ic')}${st.blank || 0} Blank</span><span>${blankCardSVG(true, 'sy-ic')}${st.megaBlank || 0} Mega Blank</span><span>${ICON.crystal}${fmtNum(st.crystals || 0)}</span></div>`;
const VAT_SVG = `<svg class="sy-vat" viewBox="0 0 96 72" aria-hidden="true"><path d="M28 12h40M48 12V4" stroke="#2B2433" stroke-width="3" stroke-linecap="round"/><path d="M30 12Q14 30 22 60H74Q82 30 66 12Z" fill="rgba(210,245,255,.5)" stroke="#2B2433" stroke-width="3" stroke-linejoin="round"/><path class="sy-vat-liq" d="M21 38Q34 33 48 38T75 38L74 60H22Z" fill="#6BE3B8" stroke="#2B2433" stroke-width="2.4" stroke-linejoin="round"/><circle class="sy-bub b1" cx="38" cy="50" r="3" fill="#E9FFF6"/><circle class="sy-bub b2" cx="55" cy="54" r="2.2" fill="#E9FFF6"/><circle class="sy-bub b3" cx="47" cy="46" r="1.6" fill="#E9FFF6"/><path d="M28 20Q25 28 26 34" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity=".8"/><rect x="18" y="60" width="60" height="8" rx="3" fill="#8B93A8" stroke="#2B2433" stroke-width="2.6"/></svg>`;
function renderScience() {
  if (sheetKind !== 'science' || !st) return;
  if (sciStep === 'bye' && sciBye) { renderGoodbye(); return; }
  const P = sciPet();
  if (!P) { sciUid = null; sciStep = 'list'; }
  if (sciStep === 'list' || !P) { renderSciList(); return; }
  if (sciStep === 'confirm') { renderSciConfirm(P); return; }
  renderSciPet(P);
}
function renderSciList() {
  const party = partyPets(), all = [{ p: st, i: -1 }].concat(st.others.map((p, i) => ({ p, i }))), free = st.others.filter(p => !party.includes(p));
  const grid = pocketGridHTML(all, { disabled: p => p === st, attr: p => `data-sci="pick" data-uid="${p.uid}"`, badge: p => p === st ? '<em class="pk-badge">YOU</em>' : party.includes(p) ? '<em class="pk-badge">PARTY</em>' : '', cls: 'sy-pick' });
  const kc = st.kcards || [];
  sheetEl.innerHTML = `${sciHead()}
    <div class="sy-banner sci"><span class="sy-banner-art">${VAT_SVG}</span><div><p class="eyebrow">Cocopets Town</p><h2 class="title" id="sheetTitle">Science building</h2><p class="note">Release a pet to the wild, and keep its best moves on cards for the pets who stay.</p></div></div>
    ${sciWallet()}
    <h3 class="sec">Who leaves?</h3>
    ${free.length ? `<p class="note">Pick a pet resting in the pocket dimension. The pet you play and the party stay; tap one of them to take it out of the party first.</p>` : `<p class="note">${petCount() <= 1 ? 'You have one pet, and your only pet never leaves.' : 'Every pet you have is in the party. Tap one to take it out of the party first, or rest it from Pets &amp; Team.'}</p>`}
    ${grid}
    <h3 class="sec">Blank Cards</h3>
    <div class="sy-blanks">${[BLANKS.blank, BLANKS.mega].map(B => `<div class="sy-blank"><span class="sy-blank-art">${blankCardSVG(B === BLANKS.mega)}</span><div><b>${B.name}</b><small>${B === BLANKS.mega ? 'Keeps the Ultimate' : 'Keeps the Strong attack'} · you have ${st[B.key] || 0}</small><button class="btn small" type="button" data-sci="buy" data-k="${B.key}" data-n="1"${(st.crystals || 0) < B.cost ? ' aria-disabled="true"' : ''}>Buy ${ICON.crystal}${B.cost}</button></div></div>`).join('')}</div>
    ${kc.length ? `<h3 class="sec">Kept cards · ${kc.length}</h3><div class="cgrid sy-kept">${kc.slice().reverse().map(c => { const a = keptAbility(c, skillSlotOf(c.id), st, null); return a ? `<span class="cbtn">${abilityCardHTML(a)}</span>` : ''; }).join('')}</div><div class="evo-actions"><button class="btn" type="button" data-sci="cards">${ICON.cards}Equip them: Ability cards</button></div>` : ''}`;
}
function sciAbility(P, slot) { try { return ownSkillAbility(slot, applyAbOv(petAbility(formOf(P), P.dna.seed), P), P); } catch (e) { return null; } }
function renderSciPet(P) {
  const why = releaseWhyNot(P), stars = starsOf(P.rarity), el = petElement(P), E = E8[el], b = bondInfo(P.xp || 0);
  const row = slot => {
    const a = sciAbility(P, slot); if (!a) return '';
    const B = BLANK_OF(slot), have = st[B.key] || 0, dup = keptAlready(petSkills(P)[slot].id, stars), on = !!sciKeep[slot] && have > 0 && !dup;
    const ctl = dup ? `<span class="sy-keep-note">Already kept: you have this card (from ${esc(dup.from)})</span>`
      : have ? `<button class="sy-toggle${on ? ' on' : ''}" type="button" role="switch" aria-checked="${on}" data-sci="keep" data-slot="${slot}"><i></i>${on ? `Keep it on a ${B.name}` : `Don't keep it`}</button><small>${have} ${B.name}${have > 1 ? 's' : ''}</small>`
      : `<button class="btn small" type="button" data-sci="buy" data-k="${B.key}" data-n="1"${(st.crystals || 0) < B.cost ? ' aria-disabled="true"' : ''}>${blankCardSVG(slot === 'ult', 'sy-ic')}Buy a ${B.name} · ${ICON.crystal}${B.cost}</button>${(st.crystals || 0) < B.cost ? '<button class="btn small" type="button" data-go="crystals">Get crystals</button>' : ''}`;
    return `<div class="sy-ab${on ? ' keep' : ''}"><span class="sy-ab-card">${abilityCardHTML(a)}</span><div class="sy-ab-copy"><p class="eyebrow">${slot === 'ult' ? 'Ultimate' : 'Strong attack'}</p><b>${esc(a.name)}</b><small>${esc(a.desc)}</small><div class="sy-ab-ctl">${ctl}</div></div></div>`;
  };
  const lost = releaseLosses(P);
  sheetEl.innerHTML = `${sciHead()}
    <button class="btn small team-back" type="button" data-sci="list">${ICON.back || ''}All pets</button>
    <p class="eyebrow">Science building · release</p><h2 class="title" id="sheetTitle">${esc(P.name)}</h2>
    <div class="sy-petcard"><span class="sy-pet-art">${petSVG(formOf(P), { frame: 'fit' })}</span><div><p>${starsHTML(stars)} <span class="sy-el" style="--ec:${E.color}"><i></i>${E.name}</span></p><p class="note">Level ${P.dlv || 1} · stage ${P.stage || 1} of 7 · bond level ${b.level}</p></div></div>
    ${sciWallet()}
    <h3 class="sec">Keep its abilities</h3>
    <p class="note">A kept move becomes an ability card. Any pet can equip it from Ability cards: a Strong card in a Strong slot, an Ult card in the Ult slot, where it replaces the skill there.</p>
    ${row('strong')}${row('ult')}
    <div class="sy-warn"><b>${ICON.lock || ''}What leaves with ${esc(P.name)}</b><ul>${lost.map(l => `<li>${l}</li>`).join('')}</ul></div>
    ${why ? `<p class="note sy-short">${esc(why)}</p><div class="evo-actions">${partyPets().includes(P) && P !== st ? `<button class="btn" type="button" data-sci="unparty">Take ${esc(P.name)} out of the party</button>` : ''}<button class="btn" type="button" data-go="team">${ICON.paw || ''}Pets &amp; Team</button></div>`
      : `<div class="evo-actions"><button class="btn danger" type="button" data-sci="ask">Release ${esc(P.name)}…</button><button class="btn" type="button" data-sci="list">Keep ${esc(P.name)}</button></div>`}`;
}
/* the cards a release will make, and the blanks it spends */
function releasePlan(P) {
  const stars = starsOf(P.rarity), sk = petSkills(P), out = [];
  ['strong', 'ult'].forEach(slot => { const B = BLANK_OF(slot); if (sciKeep[slot] && (st[B.key] || 0) > 0 && sk[slot] && !keptAlready(sk[slot].id, stars)) out.push({ slot, B, id: sk[slot].id }); });
  return out;
}
/* what is lost, in words (and what is not) */
function releaseLosses(P) {
  const plan = releasePlan(P), kept = new Set(plan.map(x => x.slot)), out = [`${esc(P.name)} itself, for good: level ${P.dlv || 1}, stage ${P.stage || 1}, its bond`];
  ['strong', 'ult'].forEach(slot => { const a = sciAbility(P, slot); if (!a) return; const dup = keptAlready(petSkills(P)[slot].id, starsOf(P.rarity)); if (!kept.has(slot) && !dup) out.push(`<b>${esc(a.name)}</b> (its ${slot === 'ult' ? 'Ultimate' : 'Strong attack'}): lost, no ${BLANK_OF(slot).name} on it`); });
  const accN = accItemsOf(P).length; if (accN) out.push(`Not lost: the ${accN} accessor${accN > 1 ? 'ies' : 'y'} it wears go${accN > 1 ? '' : 'es'} back to the bag`);
  if (P.deck && SLOTS.some(s => P.deck[s])) out.push('Not lost: the ability cards it carried stay in your collection');
  return out;
}
function renderSciConfirm(P) {
  const plan = releasePlan(P), lost = releaseLosses(P);
  sheetEl.innerHTML = `${sciHead()}
    <p class="eyebrow">Science building · release</p><h2 class="title" id="sheetTitle">Say goodbye to ${esc(P.name)}?</h2>
    <div class="sy-confirm-art">${petSVG(formOf(P), { frame: 'fit' })}</div>
    ${plan.length ? `<p class="note">Kept on cards:</p><div class="sy-plan">${plan.map(x => `<span class="sy-plan-c">${blankCardSVG(x.slot === 'ult')}<b>${esc((sciAbility(P, x.slot) || {}).name || '')}</b><small>uses 1 ${x.B.name}</small></span>`).join('')}</div>` : `<p class="note sy-short">Nothing will be kept: no blank card is used.</p>`}
    <div class="sy-warn"><b>This cannot be undone</b><ul>${lost.map(l => `<li>${l}</li>`).join('')}</ul></div>
    <div class="evo-actions"><button class="btn danger" type="button" data-sci="release">Release ${esc(P.name)}</button><button class="btn" type="button" data-sci="back">Keep ${esc(P.name)}</button></div>`;
}
/* THE release: one atomic step, saved before the goodbye */
function releasePet(uid) {
  const P = (st.others || []).find(p => p.uid === uid); if (!P) return null;
  const why = releaseWhyNot(P); if (why) { sfx.wrong(); toast(why); return null; }
  const plan = releasePlan(P), stars = starsOf(P.rarity), el = petElement(P), made = [];
  plan.forEach(x => { if ((st[x.B.key] || 0) < 1) return; st[x.B.key]--; const c = { k: kcUid(), id: x.id, from: P.name, stars, el, at: Date.now() }; st.kcards = (st.kcards || []).concat([c]).slice(-KCARD_MAX); made.push(c); });
  st.others = st.others.filter(p => p !== P);
  if (st.party) st.party = st.party.filter(u => u !== uid);
  // the screens that had this pet chosen
  if (typeof teamUid !== 'undefined' && teamUid === uid) teamUid = null;
  if (typeof accFor !== 'undefined' && accFor === uid) accFor = null;
  if (typeof cardsUid !== 'undefined' && cardsUid === uid) cardsUid = null;
  if (typeof fuseSel !== 'undefined') fuseSel = { a: -1, b: 0, seed: 1 };
  if (typeof fuseAllOut !== 'undefined') fuseAllOut = { key: '', out: new Set() };
  partyPets(); saveLocalNow(); Store.touch();
  try { buildCompanions(); } catch (e) {}
  updateHud();
  return { name: P.name, form: formOf(P), el, made };
}
function renderGoodbye() {
  const B = sciBye, E = E8[B.el] || E8.light, hearts = Array.from({ length: 9 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i * 0.31).toFixed(2)}s;--s:${0.7 + (i % 3) * 0.2}"></i>`).join('');
  const cards = B.made.map(c => { const a = keptAbility(c, skillSlotOf(c.id), st, null); return a ? `<span class="cbtn">${abilityCardHTML(a, { isNew: true })}</span>` : ''; }).join('');
  sheetEl.innerHTML = `${sciHead()}
    <p class="eyebrow">Science building</p><h2 class="title" id="sheetTitle">Goodbye, ${esc(B.name)}</h2>
    <div class="sy-bye" style="--ec:${E.color}" aria-hidden="true"><span class="sy-bye-sky"></span><span class="sy-bye-sun"></span><span class="sy-bye-far"></span><span class="sy-bye-hills"></span><span class="sy-bye-flowers"></span><span class="sy-bye-hearts">${hearts}</span><span class="sy-bye-pet">${petSVG(B.form, { frame: 'fit' })}</span>${B.made.length ? `<span class="sy-bye-cards">${B.made.map(c => blankCardSVG(skillSlotOf(c.id) === 'ult')).join('')}</span>` : ''}</div>
    <p class="note sy-bye-line">${esc(B.name)} looked back once, then ran off over the hills to the wild. ${B.made.length ? 'What it left behind:' : 'It took its abilities with it.'}</p>
    ${cards ? `<div class="cgrid sy-kept sy-bye-made">${cards}</div>` : ''}
    <div class="evo-actions">${B.made.length ? `<button class="btn primary" type="button" data-sci="cards">${ICON.cards}Equip in Ability cards</button>` : ''}<button class="btn" type="button" data-sci="list">Back</button></div>`;
}
/* the sheet's buttons (data-sci; also the Shop's buy buttons) */
function sciClick(e) {
  const b = e.target.closest('[data-sci]'); if (!b || !st) return;
  const k = b.dataset.sci; sfx.unlock();
  if (b.getAttribute('aria-disabled') === 'true') { if (k === 'buy') buyBlanks(b.dataset.k, +b.dataset.n); else { sfx.wrong(); if (k === 'pick') toast(`You are playing as ${st.name}. Switch to another pet first to release this one.`, 3000); } return; }   // (buy and pick say why they cannot)
  if (k === 'buy') { buyBlanks(b.dataset.k, +b.dataset.n); return; }
  if (sheetKind !== 'science') return;
  if (k === 'pick') { sciUid = b.dataset.uid; sciStep = 'pet'; sciKeep = { strong: true, ult: true }; sfx.boop(); renderScience(); sheetEl.scrollTop = 0; }
  else if (k === 'list') { sciUid = null; sciStep = 'list'; sciBye = null; sfx.boop(); renderScience(); sheetEl.scrollTop = 0; }
  else if (k === 'keep') { const s = b.dataset.slot; if (s === 'strong' || s === 'ult') { sciKeep[s] = !sciKeep[s]; sfx.boop(); renderScience(); } }
  else if (k === 'unparty') { const P = sciPet(); if (P && P !== st && partyPets().includes(P)) { togglePartyPet(P.uid); try { buildCompanions(); } catch (er) {} saveSoon(); sfx.boop(); toast(`${P.name} rests in the pocket dimension now`); renderScience(); } }
  else if (k === 'ask') { const P = sciPet(); if (!P || releaseWhyNot(P)) { sfx.wrong(); return; } sciStep = 'confirm'; sfx.boop(); renderScience(); sheetEl.scrollTop = 0; }
  else if (k === 'back') { sciStep = 'pet'; sfx.boop(); renderScience(); }
  else if (k === 'release') { const r = releasePet(sciUid); if (!r) { sciStep = 'list'; renderScience(); return; } sciBye = r; sciUid = null; sciStep = 'bye'; renderScience(); sheetEl.scrollTop = 0; sfx.chime(1046, 0.18); setTimeout(() => { if (sheetKind === 'science' && sciStep === 'bye') { sfx.chime(784, 0.16); if (r.made.length) setTimeout(() => { if (sheetKind === 'science') sfx.sparkle(); }, 900); } }, 700); }
  else if (k === 'cards') { const c = sciBye && sciBye.made[0], slot = c ? skillSlotOf(c.id) : (st.kcards || []).length && skillSlotOf(st.kcards[st.kcards.length - 1].id); openCards(slot === 'ult' ? 'ult' : 'strong'); }
}
sheetWrap.addEventListener('click', sciClick);
const Science = { BLANKS, BLANK_COST, MEGA_COST, cleanKcards, blankCardSVG, blankShopHTML, buyBlanks, open: openScience, render: renderScience, releasePet, releaseWhyNot, releasePlan, keptAlready, get state() { return { uid: sciUid, step: sciStep, keep: Object.assign({}, sciKeep), bye: sciBye }; }, pick(uid) { sciUid = uid; sciStep = 'pet'; sciKeep = { strong: true, ult: true }; renderScience(); }, keep(slot, on) { sciKeep[slot] = !!on; renderScience(); } };
globalThis.Science = Science;   // (tests reach it here; the town's door calls openScience)
/* the Science building's styles, the kept cards' frames and the goodbye (kept here so styles.css stays the core's) */
try { const css = document.createElement('style'); css.id = 'sySciCss'; css.textContent = [
  '.sy-card{width:30px;height:40px;display:block}.shop-ic svg.sy-card{width:32px;height:42px}.sy-ic.sy-card{width:14px;height:18px;vertical-align:-4px}.shop-wallet svg.sy-card{width:14px;height:19px}',
  '.sy-banner.sci .sy-banner-art{background:radial-gradient(circle at 50% 75%,#B9FFE3 0,#5CCFA8 32%,#2C6E8E 72%,#1C3550 100%)}.sy-vat{width:76px;height:57px;margin-top:6px}',
  '.sy-vat-liq{animation:sy-slosh 3.4s ease-in-out infinite;transform-origin:50% 100%}.sy-bub{animation:sy-bub 2.4s ease-in infinite}.sy-bub.b2{animation-delay:.8s}.sy-bub.b3{animation-delay:1.6s}',
  '@keyframes sy-slosh{0%,100%{transform:skewX(0)}50%{transform:skewX(-4deg)}}@keyframes sy-bub{0%{transform:translateY(0);opacity:0}20%{opacity:1}100%{transform:translateY(-20px);opacity:0}}',
  '.sy-pick .pk-pet[aria-disabled="true"]{cursor:not-allowed}',
  '.sy-blanks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
  '.sy-blank{display:flex;gap:8px;align-items:center;padding:8px;border:2px solid var(--line);border-radius:16px;background:var(--track)}.sy-blank-art .sy-card{width:36px;height:48px}.sy-blank b{display:block;font-family:var(--f-display);font-weight:400;font-size:13.5px}.sy-blank small{display:block;font-size:11px;color:var(--muted);margin-bottom:4px}.sy-blank .btn svg{width:15px;height:15px}',
  '.sy-petcard{display:flex;align-items:center;gap:12px;margin:6px 0}.sy-pet-art{width:84px;height:84px;flex:none;border-radius:20px;border:2.5px solid var(--line);background:radial-gradient(circle at 50% 70%,#FFFFFF,var(--track));display:grid;place-items:center}.sy-pet-art svg{width:76px;height:76px}.sy-petcard p{margin:0}',
  '.sy-ab{display:grid;grid-template-columns:84px minmax(0,1fr);gap:10px;align-items:center;margin-top:8px;padding:8px;border:2px solid var(--line);border-radius:16px;background:var(--track)}.sy-ab.keep{background:linear-gradient(170deg,#E9F7FF,#D9ECFF)}:root[data-theme="dark"] .sy-ab.keep{background:linear-gradient(170deg,#24384A,#1C2A38)}',
  '.sy-ab-card .acard{width:84px}.sy-ab-copy b{display:block;font-family:var(--f-display);font-weight:400;font-size:15px}.sy-ab-copy>small{display:block;font-size:12px;color:var(--muted);line-height:1.3}.sy-ab-ctl{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:6px}.sy-ab-ctl small{font-size:11px;color:var(--muted);font-weight:700}.sy-ab-ctl .btn svg{width:14px;height:18px}',
  '.sy-toggle{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 10px 0 4px;border:2px solid var(--line);border-radius:99px;background:var(--paper);font-size:12px;font-weight:800;cursor:pointer}.sy-toggle i{width:34px;height:20px;border-radius:99px;background:#C9C4D2;border:2px solid var(--line);position:relative;flex:none;transition:background .15s}.sy-toggle i::after{content:"";position:absolute;top:1px;left:1px;width:14px;height:14px;border-radius:50%;background:#FFF;border:1.5px solid var(--line);transition:transform .15s}.sy-toggle.on i{background:#6CC15A}.sy-toggle.on i::after{transform:translateX(14px)}',
  '.sy-keep-note{font-size:12px;font-weight:800;color:#3D8A3A}',
  '.sy-warn{margin-top:12px;padding:10px 12px;border:2px solid #C2402C;border-radius:16px;background:#FFF1EC}:root[data-theme="dark"] .sy-warn{background:#3A2320}.sy-warn>b{display:flex;align-items:center;gap:6px;color:#C2402C}.sy-warn>b svg{width:16px;height:16px}.sy-warn li b{color:#C2402C}.sy-warn ul{margin:6px 0 0;padding-left:18px;font-size:12.5px;line-height:1.4}.sy-warn li+li{margin-top:2px}',
  '.sy-confirm-art{width:120px;height:120px;margin:8px auto;border-radius:28px;border:2.5px solid var(--line);background:radial-gradient(circle at 50% 70%,#FFFFFF,var(--track));display:grid;place-items:center}.sy-confirm-art svg{width:108px;height:108px}',
  '.sy-plan{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}.sy-plan-c{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto;column-gap:8px;align-items:center;padding:6px 10px 6px 6px;border:2px solid var(--line);border-radius:14px;background:var(--track)}.sy-plan-c .sy-card{grid-row:span 2;width:26px;height:35px}.sy-plan-c b{font-size:13px}.sy-plan-c small{font-size:11px;color:var(--muted)}',
  '.sy-kept{grid-template-columns:repeat(4,minmax(0,1fr))}.sy-kept .cbtn{display:block}',
  '.acard.kept{border-color:#F1F5FF;box-shadow:0 0 0 2px #2B2433,0 4px 0 1px #2B2433}.acard.kept.kmega{border-color:#FFD447;box-shadow:0 0 0 2px #2B2433,0 4px 0 1px #2B2433,0 0 14px rgba(255,212,71,.55)}',
  '.acard.kept::before{content:"";position:absolute;inset:0;background:linear-gradient(125deg,transparent 28%,rgba(255,255,255,.42) 44%,rgba(150,220,255,.28) 52%,rgba(255,180,230,.22) 58%,transparent 72%);pointer-events:none}',
  '.sy-bye{position:relative;height:210px;margin:10px 0 6px;border-radius:22px;border:2.5px solid var(--line);overflow:hidden;contain:layout paint}',
  '.sy-bye>span{position:absolute}',
  '.sy-bye-sky{inset:0;background:linear-gradient(180deg,#FFD9C2 0,#F6C6DA 40%,color-mix(in srgb,var(--ec) 30%,#C9D7FF) 100%)}',
  '.sy-el{display:inline-flex;align-items:center;gap:5px;padding:1px 9px 1px 4px;border-radius:99px;border:2px solid var(--line);background:var(--paper);font-size:12px;font-weight:800;vertical-align:2px}.sy-el i{width:11px;height:11px;border-radius:50%;background:var(--ec);border:1.5px solid var(--line)}',
  '.sy-bye-sun{right:18%;top:26px;width:54px;height:54px;border-radius:50%;background:radial-gradient(circle,#FFF6D8 0 45%,rgba(255,226,150,.65) 62%,transparent 72%)}',
  '.sy-bye-far{left:-5%;right:-5%;bottom:64px;height:80px;background:radial-gradient(ellipse 40% 70% at 70% 100%,#A9D9A0 0 98%,transparent 100%),radial-gradient(ellipse 35% 60% at 20% 100%,#B4DDA6 0 98%,transparent 100%)}',
  '.sy-bye-flowers{inset:0;background:radial-gradient(circle at 12% 82%,#FFF 0 3px,transparent 4px),radial-gradient(circle at 20% 90%,#FFB3D1 0 3px,transparent 4px),radial-gradient(circle at 84% 86%,#FFF 0 3px,transparent 4px),radial-gradient(circle at 90% 78%,#FFE27A 0 3px,transparent 4px),radial-gradient(circle at 33% 94%,#FFE27A 0 2.5px,transparent 3.5px),radial-gradient(circle at 70% 95%,#FFB3D1 0 2.5px,transparent 3.5px)}',
  '.sy-bye-hills{left:-10%;right:-10%;bottom:-40px;height:150px;background:radial-gradient(ellipse 45% 60% at 25% 60%,#8FD08A 0 98%,transparent 100%),radial-gradient(ellipse 50% 55% at 75% 70%,#6FBF74 0 98%,transparent 100%),radial-gradient(ellipse 70% 40% at 50% 100%,#5AAE66 0 98%,transparent 100%)}',
  '.sy-bye-pet{left:50%;bottom:22px;width:96px;height:96px;margin-left:-48px;transform-origin:50% 100%;animation:sy-bye-hop .55s ease-in-out .15s 2,sy-bye-go 2.6s cubic-bezier(.45,0,.6,1) 1.3s forwards}.sy-bye-pet svg{width:96px;height:96px;display:block}',
  '.sy-bye-hearts{inset:0;pointer-events:none}.sy-bye-hearts i{position:absolute;left:var(--x);bottom:30px;width:12px;height:12px;background:#FF6B9A;border:1.5px solid #2B2433;transform:rotate(45deg) scale(var(--s));border-radius:3px 0 3px 3px;opacity:0;animation:sy-heart 2.6s ease-out calc(var(--d) + .4s) both}',
  '.sy-bye-hearts i::before,.sy-bye-hearts i::after{content:"";position:absolute;width:12px;height:12px;border-radius:50%;background:#FF6B9A;border:1.5px solid #2B2433;box-sizing:border-box}.sy-bye-hearts i::before{left:-7px;top:-1.5px;border-right:0}.sy-bye-hearts i::after{top:-7px;left:-1.5px;border-bottom:0}',
  '.sy-bye-cards{left:0;right:0;top:16px;display:flex;justify-content:center;gap:10px;opacity:0;animation:sy-bye-cards 1s cubic-bezier(.2,1.4,.4,1) 1.1s forwards}.sy-bye-cards .sy-card{width:42px;height:56px;filter:drop-shadow(0 0 10px rgba(255,255,255,.9))}',
  '.sy-bye-line{text-align:center}.sy-bye-made{grid-template-columns:repeat(2,minmax(0,112px));justify-content:center}',
  '@keyframes sy-bye-hop{0%,100%{transform:translateY(0)}45%{transform:translateY(-16px) scaleY(1.04)}80%{transform:translateY(0) scaleY(.94)}}',
  '@keyframes sy-bye-go{0%{transform:translate(0,0) scale(1);opacity:1}35%{transform:translate(18px,-26px) scale(.7);opacity:1}100%{transform:translate(78px,-74px) scale(.22);opacity:.85}}',
  '@keyframes sy-heart{0%{opacity:0;translate:0 0}15%{opacity:1}100%{opacity:0;translate:0 -150px}}',
  '@keyframes sy-bye-cards{0%{opacity:0;transform:translateY(110px) scale(.3)}100%{opacity:1;transform:translateY(0) scale(1)}}',
  '@media (max-width:370px){.sy-blanks{grid-template-columns:1fr}.sy-kept{grid-template-columns:repeat(3,minmax(0,1fr))}}',
  '@media (prefers-reduced-motion: reduce){.sy-vat-liq,.sy-bub,.sy-bye-hearts i{animation:none}.sy-bye-pet{animation:none;opacity:.85;transform:translate(78px,-74px) scale(.22)}.sy-bye-cards{animation:none;opacity:1}}',
].join(''); document.head.appendChild(css); } catch (e) {}
