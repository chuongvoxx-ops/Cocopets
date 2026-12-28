/* ---------- more than one pet: the pet you play, the party, the others ---------- */
function packPet() { const o = {}; PET_KEYS.forEach(k => { o[k] = st[k]; }); return o; }
function unpackPet(o) { PET_KEYS.forEach(k => { st[k] = o[k]; }); }
const petCount = () => (st ? 1 + st.others.length : 0);
const otherScale = o => { const L = legScale(o); return (L != null ? L : STAGES[o.stage].scale * (formOf(o).grow || 1)) * (o.dna.size || 1); };

/* v626 HS: the house is gone, and with it the room where the other pets lived as companions: the party walks the town
   behind the pet you play (24a), everyone else rests in the pocket dimension. Whenever the pets change (a switch, an
   evolution, a fusion, a new egg) the town is told, so it redraws them */
function petsChanged() { if (typeof hubPetsChanged === 'function') hubPetsChanged(); }
/* make another pet the one you play with; the current one becomes a companion where the other stood */
function switchPet(i) {
  if (!st || !st.others[i] || evolving) return;
  const cur = packPet(), next = st.others[i];
  st.others[i] = cur;
  unpackPet(next);
  if (st.party && !st.party.includes(cur.uid)) { st.party = st.party.filter(u => u !== next.uid); st.party.unshift(cur.uid); st.party = st.party.slice(0, PARTY_MAX - 1); } else if (st.party) st.party = st.party.filter(u => u !== next.uid).concat([cur.uid]).slice(0, PARTY_MAX - 1);
  petsChanged();
  levelSeen = 0;
  updateHud(); updateHint(); saveSoon();
  sfx.chirp();
  toast(`Now playing with ${st.name}`);
}

/* ---------- the pets strip on the card, and the egg shop ---------- */
/* a compact grid of pets for pickers: small art, stars, element dot; sorted by stars then level */
/* v657: the small picture of a pet in a list: a real picture, made once, one at a time. (Each was the pet's whole drawing in the page: 34,000 elements for 40 pets, with masks and filters) */
const PTH = { done: new Map(), ask: new Map(), q: [], on: false };
const petThumbKey = p => { const f = formOf(p), am = typeof armOfForm === 'function' ? armOfForm(f) : null, hg = typeof hgOfForm === 'function' ? hgOfForm(f) : null; return `${p.uid}|${p.stage}|${p.rarity}|${dnaCode(f)}|${am ? am.id : ''}|${hg ? hg.id : ''}`; };
function petThumb(p) { const f = formOf(p), am = typeof armOfForm === 'function' ? armOfForm(f) : null, hg = typeof hgOfForm === 'function' ? hgOfForm(f) : null, key = petThumbKey(p), u = PTH.done.get(key); if (u) return `<img alt="" src="${u}">`; petThumbWant(key, f, am, hg); return `<img alt="" data-pth="${esc(key)}">`; }
/* v662 (its painting kept on the phone is looked for first, all of a page at once; only what was never painted waits in the queue) */
function petThumbWant(key, f, am, hg) { if (PTH.ask.has(key) || PTH.done.has(key)) return PTH.ask.get(key) || Promise.resolve(); const pr = new Promise(res => { (typeof PETSTORE !== 'undefined' ? PETSTORE.get('T|' + PETSTORE.hash(key)) : Promise.resolve(null)).then(v => { if (typeof v === 'string') { petThumbSet(key, v); PTH.ask.delete(key); res(); return; } if (am && typeof armWant === 'function') armWant(am); if (hg && typeof hgWant === 'function') hgWant(hg); PTH.q.push([key, f, () => { PTH.ask.delete(key); res(); }]); if (!PTH.on) { PTH.on = true; setTimeout(petThumbNext, 0); } }); }); PTH.ask.set(key, pr); return pr; }
/* (v658: the drawing first, its painted picture after it) */ function petThumbSet(key, u) { const old = PTH.done.get(key); PTH.done.set(key, u); while (PTH.done.size > 300) PTH.done.delete(PTH.done.keys().next().value); for (const e of document.querySelectorAll('img[data-pth]')) if (e.dataset.pth === key) { e.removeAttribute('data-pth'); e.dataset.pthk = key; e.src = u; } if (old) for (const e of document.querySelectorAll('img')) if (e.src === old) e.src = u; }
function petThumbNext() { const j = PTH.q.shift(); if (!j) { PTH.on = false; return; } const next = () => { j[2](); setTimeout(petThumbNext, 0); }, S = 68 * Math.min(3, Math.max(2, window.devicePixelRatio || 1)) | 0; let svg = '', v = null, box = null; const g = 0.35;
  /* (long wings reach out of the frame: 0.35 of it is drawn all round) */ try { svg = petSVG(j[1], { static: true, frame: 'fit', px: 128 }); v = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number); const w = v[2] * (1 + 2 * g), h = v[3] * (1 + 2 * g), m = Math.max(w, h); box = [v[0] - v[2] * g - (m - w) / 2, v[1] - v[3] * g - (m - h) / 2, m, m]; } catch (e) { next(); return; }
  /* v662 painted, or nothing yet: its older drawing only where it cannot be painted */
  petPaintPic(j[1], box, S, 'normal').then(c => { if (c) { try { const u = c.toDataURL('image/png'); petThumbSet(j[0], u); if (typeof PETSTORE !== 'undefined') PETSTORE.put('T|' + PETSTORE.hash(j[0]), u, u.length); } catch (e) {} c.width = c.height = 0; next(); return; }
    const im = new Image(), end = u => { im.onload = im.onerror = null; im.removeAttribute('src'); if (u) petThumbSet(j[0], u); next(); };
    im.onload = () => { let u = ''; try { const c2 = document.createElement('canvas'); c2.width = c2.height = S; const w = im.naturalWidth || S, h = im.naturalHeight || S, k = Math.min(S / w, S / h); c2.getContext('2d', { willReadFrequently: true }).drawImage(im, (S - w * k) / 2, (S - h * k) / 2, w * k, h * k); u = c2.toDataURL('image/png'); c2.width = c2.height = 0; } catch (e) {} end(u); };
    im.onerror = () => end(''); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/viewBox="[^"]+"/, `viewBox="${v[0] - v[2] * g} ${v[1] - v[3] * g} ${v[2] * (1 + 2 * g)} ${v[3] * (1 + 2 * g)}"`).replace(/(<svg[^>]*?) width="[^"]*"/, '$1 width="204"').replace(/(<svg[^>]*?) height="[^"]*"/, `$1 height="${Math.round(204 * v[3] / v[2])}"`)); }); }
function pocketGridHTML(list, o) {
  o = o || {};
  const rows = list.slice().sort((a, b) => (o.sort === false ? 0 : (starsOf(b.p.rarity) - starsOf(a.p.rarity)) || ((b.p.dlv || 1) - (a.p.dlv || 1)) || (a.p.uid < b.p.uid ? -1 : a.p.uid > b.p.uid ? 1 : 0)));   // (v460 META: ties by id, so switching the played pet never reshuffles the grid under a finger)
  return `<div class="pocket-grid${o.cls ? ' ' + o.cls : ''}">${rows.map(({ p, i }) => { const el = petElement(p), E = E8[el], cur = o.cur ? o.cur(p, i) : false, dis = o.disabled ? o.disabled(p, i) : false; return `<button class="pk-pet${cur ? ' cur' : ''}${o.on && o.on(p, i) ? ' on' : ''}" type="button" ${o.attr ? o.attr(p, i) : ''}${dis ? ' aria-disabled="true"' : ''} aria-label="${esc(p.name)}, ${E.name}, ${starsOf(p.rarity)} stars, level ${p.dlv || 1}" title="${esc(p.name)}"><span class="pk-art">${petThumb(p)}</span><i class="pk-el" style="--ec:${E.color}"></i>${starsHTML(starsOf(p.rarity), 'pk-stars')}<b>${esc(p.name)}</b>${o.badge ? o.badge(p, i) : ''}</button>`; }).join('')}</div>`;
}
function petStripHTML() {
  const party = partyPets(), rest = st.others.filter(p => !party.includes(p)).length;
  const all = [{ p: st, i: -1 }].concat(st.others.map((p, i) => ({ p, i })).filter(x => party.includes(x.p)));
  const pocket = rest ? `<button class="ps-pet ps-add ps-pocket" type="button" data-go="pocket"><span class="ps-art">${ICON.sparkle}</span><b>Pocket</b><small>${rest} resting</small></button>` : '';
  const tiles = all.map(({ p, i }) => `<button class="ps-pet${i < 0 ? ' cur' : ''}" type="button" ${i < 0 ? 'aria-current="true"' : `data-go="pet-sw" data-i="${i}"`} aria-label="${esc(p.name)}${i < 0 ? ', playing now' : ', switch to this pet'}"><span class="ps-art">${petSVG(formOf(p), { frame: 'fit', eyes: p.asleep ? 'closed' : 'normal', mouth: p.asleep ? 'o' : 'smile' })}</span><b>${esc(p.name)}</b><small>${p.asleep ? 'Asleep' : p.food < 25 ? 'Hungry' : evoReadyOf(p) ? 'Can evolve' : `Stage ${p.stage}`}</small></button>`).join('');
  const add = st.others.length < MAX_PETS - 1 ? `<button class="ps-pet ps-add" type="button" data-go="egg"><span class="ps-art">${ICON.egg}</span><b>New egg</b><small>Hatch a pet</small></button>` : '';
  const fuse = st.others.length ? `<button class="ps-pet ps-add ps-fuse" type="button" data-go="fusion"><span class="ps-art">${ICON.fusion}</span><b>Fuse</b><small>${st.fusionStones ? `${st.fusionStones} stone${st.fusionStones > 1 ? 's' : ''}` : 'Two become one'}</small></button>` : '';
  return `<div class="pet-strip" role="list">${tiles}${pocket}${add}${fuse}</div>`;
}
/* the pocket dimension: every pet you own, with the party marked; tap one to play with it. v460 META: now the
   Collection area of the Pets & Team hub (21c); the old sheet below is kept only for a build without the hub */
function openPocket() {
  if (typeof openHub === 'function') { openHub('pets'); return; }
  const party = partyPets(), list = [{ p: st, i: -1 }].concat(st.others.map((p, i) => ({ p, i })));
  const grid = pocketGridHTML(list, { cur: p => p === st, on: p => party.includes(p), attr: (p, i) => i < 0 ? 'aria-current="true"' : `data-go="pet-sw" data-i="${i}"`, badge: p => party.includes(p) ? `<em class="pk-badge">${p === st ? 'YOU' : 'P' + party.indexOf(p)}</em>` : '' });
  openSheet('pocket', `
    <p class="eyebrow">Pocket dimension</p><h2 class="title" id="sheetTitle">Your pets</h2>
    <p class="note">The four party pets live in the house and walk the town; the rest rest here, safe and happy. Tap a pet to play with it (it joins the party). ${petCount()} of ${MAX_PETS} pets.</p>
    <button class="btn primary tm-open" type="button" data-go="team">${ICON.team}Team: set the party, every pet's abilities and accessories</button>
    ${grid}
    <div class="box"><div class="box-top"><span>Fusion Stones</span><span class="mono">${st.fusionStones || 0}</span></div><p class="note">Each fusion uses one. A stone costs ${FUSION_COST} crystals; you have ${fmtNum(st.crystals || 0)}.</p>
      <div class="evo-actions"><button class="btn primary" type="button" data-go="stone-buy"${(st.crystals || 0) < FUSION_COST ? ' aria-disabled="true"' : ''}>${ICON.fusion}Buy a Fusion Stone · ${FUSION_COST}</button><button class="btn" type="button" data-go="crystals">${ICON.crystal}Get crystals</button></div></div>
    <div class="evo-actions"><button class="btn" type="button" data-go="fusion">${ICON.fusion}Fuse pets</button><button class="btn" type="button" data-go="summon">${ICON.egg}Summon eggs</button></div>`);
}
function openEggShop() {
  const full = petCount() >= MAX_PETS;
  openSheet('egg', `
    <p class="eyebrow">Shop</p><h2 class="title" id="sheetTitle">Mystery egg</h2>
    <div class="egg-hero">${eggSVG()}</div>
    <p class="note">Every egg hatches a one-of-a-kind pet: its own body, colours, personality and space ability. It moves into your house and plays with your other pets.</p>
    ${full ? `<p class="note"><b>Your house is full.</b> You can keep up to ${MAX_PETS} pets.</p>` : `<div class="packs egg-buy">
      <button class="pack" type="button" data-go="egg-buy">${ICON.egg}<b>Mystery egg</b><span class="mono">$4.00</span></button>
      <button class="pack" type="button" data-go="egg-pearls"${st.pearls < EGG_PEARLS ? ' aria-disabled="true"' : ''}>${ICON.pearl}<b>${EGG_PEARLS} pearls</b><span class="mono">You have ${fmtNum(st.pearls)}</span></button>
    </div>`}
    <div class="evo-actions"><button class="btn primary" type="button" data-go="summon">${ICON.egg}Summon with crystals · ${SUMMON_N} eggs for ${fmtNum(SUMMON_COST)}</button></div>
    <p class="note">You have ${petCount()} of ${MAX_PETS} pets. Odds per egg: ${starsHTML(3)} 85% · ${starsHTML(4)} 10% · ${starsHTML(5)} 5%.</p>
    <p class="demo-note">Prototype: the $4.00 button is a test purchase and nothing is charged. In the real app it opens the App Store or Google Play payment sheet. Pearls are earned by playing.</p>`);
}
const EGG_PEARLS = 300;
function confirmEggBuy() {
  openSheet('egg', `
    <p class="eyebrow">Test purchase</p><h2 class="title" id="sheetTitle">Buy a mystery egg?</h2>
    <div class="egg-hero small">${eggSVG()}</div>
    <p class="note">In the store version this charges <b>$4.00</b> through the App Store or Google Play. This prototype charges nothing.</p>
    <div class="evo-actions"><button class="btn primary" type="button" data-go="egg-confirm">Get the egg</button><button class="btn" type="button" data-go="egg">Back</button></div>`);
}
let adopting = false;
function startAdopt(how) {
  if (!st || petCount() >= MAX_PETS) return;
  if (how === 'pearls') {
    if (st.pearls < EGG_PEARLS) { openPearlShop(EGG_PEARLS - st.pearls); return; }
    st.pearls -= EGG_PEARLS; updateHud();
  }
  closeSheet();
  closeTray();
  saveLocalNow();
  adopting = true;
  showIntro();
  $('#introEyebrow').textContent = 'A new egg for your team';
  $('#introTitle').textContent = 'A mystery egg!';
  $('#introSub').textContent = 'Tap it to crack it open. Your new Cocopet joins the others.';
}
function adoptPet(name, genome) {
  adopting = false;
  st.others.push(packPet());
  unpackPet(newPetFields(name, genome));
  running = true;
  introEl.hidden = true;
  appEl.classList.add('playing');
  layout();
  st.asleep = false; st.lightsOff = false;
  petsChanged();
  lastStatAt = Date.now(); levelSeen = 0;
  updateHud(); updateHint();
  if (typeof enterHub === 'function') enterHub(true);   // v626 HS: a new pet arrives in town
  setTimeout(() => { if (running) sfx.yum(); }, 300);
  toast(`Welcome, ${name}! Tap the name tag to switch between pets.`, 3800);
  saveLocalNow(); Store.touch();
  if (typeof eggTwinCheck === 'function') eggTwinCheck(st);   // v460 META: a six-star egg's twin check (22-gift)
}

/* ---------- the Tower party: up to four pets go in together; you play one and switch between them ---------- */
const PARTY_MAX = 4;
function partyPets() {
  if (!st) return [];
  if (!st.party) st.party = st.others.slice(0, PARTY_MAX - 1).map(p => p.uid);
  const list = [st];
  st.party.forEach(u => { const o = st.others.find(p => p.uid === u); if (o && list.length < PARTY_MAX && !list.includes(o)) list.push(o); });
  return list;
}
/* v682 HERO: who goes into a stage and walks the town: the human and three pets when she leads (31y3), else the party */
const fieldParty = () => (typeof HERO !== 'undefined' && HERO && st ? HERO.team() : partyPets());
function inParty(uid) { return partyPets().some(p => p.uid === uid); }
function togglePartyPet(uid) {
  partyPets();
  if (uid === st.uid) return false;   // the pet you play is always in
  const i = st.party.indexOf(uid);
  if (i >= 0) st.party.splice(i, 1); else { if (st.party.length >= PARTY_MAX - 1) return false; st.party.push(uid); }
  saveSoon(); return true;
}
