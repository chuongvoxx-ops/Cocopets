/* ---------- wearing accessories: the three slots in the Tower lobby, and the sheet where a pet puts pieces on, takes
   them off, compares them and salvages what it does not need ---------- */
// the sheet dresses one pet: the one you play, unless another is picked (accFor); accFrom 'team' shows the way back
let accTab = 'ring', accSel = null, accArm = null, accFor = null, accFrom = null;
const accPet = () => accFor ? petByUid(accFor) : st;
/* a pet's row of slots: what it wears, one tile per slot, and what it all adds up to. o.go makes the tiles sheet
   buttons (data-go) instead of the lobby's (data-dun) */
function accRowHTML(p, o) {
  o = o || {}; const act = o.go ? `data-go="${o.go}"` : 'data-dun="acc"';
  const on = {}; accItemsOf(p).forEach(a => { on[a.t] = a; });
  const fresh = t => (st.accs || []).filter(a => a.t === t && a.nw).length, sum = accSummary(p);
  const tiles = ACC_TYPES.map(t => { const a = on[t], n = fresh(t);
    if (t === 'ring' && p.hero) return HERO.jobSlot();   /* v688 HERO: her armour slot is her job */
    if (t === 'ring' && armOn(st)) return armSlotHTML(p, act);   // v591 AR: the Armour slot (03b2)
    return a ? `<button class="aslot r${a.r}" type="button" ${act} data-t="${t}" style="--rc:${ACC_R[a.r].c};--rd:${ACC_R[a.r].d}" aria-label="${accTabName(t)}: ${esc(accName(a))}, ${esc(accMainText(a))}"><span class="as-art">${accSVG(a)}</span><small>${accTabName(t)}</small><b>${esc(accMainText(a))}</b>${n ? `<i class="as-new">${n}</i>` : ''}</button>`
      : `<button class="aslot empty" type="button" ${act} data-t="${t}" aria-label="${accTabName(t)}: empty"><span class="as-art">${accSVG({ t, r: 0 }, { cls: 'acc-ghost' })}</span><small>${accTabName(t)}</small><b>${(st.accs || []).some(x => x.t === t && !accWearer(x.u)) ? 'Tap to wear' : 'Empty'}</b>${n ? `<i class="as-new">${n}</i>` : ''}</button>`; }).join('');
  return `<div class="mb-top dp-acc-top"><h3 class="sec">Accessories</h3><span class="dp-acc-n"><b>${accBagN(st.accs)}/${ACC_BAG}</b> in the bag</span></div><div class="dp-acc">${tiles}</div>${sum.length ? `<p class="note dp-accsum">${esc(sum.join(' · '))}</p>` : `<p class="note dp-accsum">${armOn(st) ? 'Bracelets' : 'Rings, bracelets'} and headgears drop in the Tower, rarer the higher you climb. Each one makes the pet that wears it stronger.</p>`}`;
}
function openAccs(t, uid, from) { if (eqOpen(t, uid)) return;   /* v711 (21j) */ accTab = ACC_TYPES.includes(t) || (t === 'armour' && armOn(st)) ? t : 'ring'; if (accTab === 'ring' && armOn(st)) accTab = 'armour';   // (v591 AR)
  accSel = null; accArm = null; accFor = uid || null; accFrom = from || null; openSheet('accs', ''); renderAccs(); }
const accRank = a => a.r * 10 + (a.s[ACC_TYPE[a.t].main] || 0);
function renderAccs() {
  if (sheetKind !== 'accs' || !st) return;
  if (!st.accs) st.accs = [];
  const P = accPet(); if (P.hero && (accTab === 'armour' || accTab === 'ring')) accTab = 'bracelet';
  P.acc = cleanAccSlots(P.acc);
  if (armOn(st) && (accTab === 'ring' || accTab === 'armour')) { accTab = 'armour'; renderArmTab(P); return; }   // v591 AR (the Armour tab)
  if (accTab === 'armour') accTab = 'ring';
  if (accTab === 'necklace') { renderHgTab(P); return; }   // v593 HG (the Headgears tab: the Armour-style try-on)
  if (typeof hgPreview === 'function') hgPreview(null);
  const t = accTab, T = ACC_TYPE[t], all = st.accs, mine = all.filter(a => a.t === t).sort((a, b) => accRank(b) - accRank(a));
  const worn = P.acc[t] ? all.find(a => a.u === P.acc[t]) : null;
  const sel = (accSel && all.find(a => a.u === accSel && a.t === t)) || worn || mine[0] || null;
  let detail;
  if (sel) {
    const R = ACC_R[sel.r], who = accWearer(sel.u), mineOn = who === P;
    // what wearing it would do to the pet's numbers
    let cmp = '';
    if (!mineOn) { const now = petCombat(P), keep = P.acc[t]; P.acc[t] = sel.u; const then = petCombat(P); P.acc[t] = keep;
      const row = (label, a, b) => a === b ? '' : `<li><span>${label}</span><b>${fmtNum(a)}</b><i>→</i><b class="${b > a ? 'up' : 'down'}">${fmtNum(b)}</b></li>`;
      cmp = `<ul class="ad-cmp">${row('HP', now.hp, then.hp)}${row('MP', now.mp, then.mp)}${row('Power', Math.round(now.atk), Math.round(then.atk))}</ul>`; }
    const armed = accArm === sel.u;
    detail = `<div class="acc-detail r${sel.r}" style="--rc:${R.c};--rd:${R.d}">
      <span class="ad-art">${accSVG(sel, { cls: 'big' })}</span>
      <div class="cd-copy"><p class="eyebrow"><span class="ad-r">${R.name}</span> ${T.name} · ${sel.fg ? 'forged at the Armoury' : `floor ${sel.f}`}${'' /* (v480 SY: forged pieces) */}</p><h3>${esc(accName(sel))}</h3>
        <ul class="ad-lines">${accLines(sel).map((l, i) => `<li${i ? '' : ' class="main"'}>${esc(l)}</li>`).join('')}</ul>
        ${cmp}
        <p class="cd-nums">${who ? `Worn by ${esc(who.name)}` : 'In the bag'}</p>
        <div class="ad-btns">${mineOn ? `<span class="cd-eq">${ICON.star}Wearing</span><button class="btn small" type="button" data-go="acc-off" data-t="${t}">Take off</button>` : `<button class="btn primary small" type="button" data-go="acc-eq" data-u="${sel.u}">${who ? `Wear it (from ${esc(who.name)})` : 'Wear it'}</button>`}${who ? '' : `<button class="btn small${armed ? ' danger' : ''}" type="button" data-go="acc-scrap" data-u="${sel.u}">${ICON.coin}${armed ? 'Tap again to salvage' : `Salvage +${R.scrap} · +${accScrapOf(sel)} scrap`}</button>`}${'' /* (v480 SY: + scrap) */}${sel.sp === 'bell' ? `<button class="btn small" type="button" data-go="acc-bell" aria-pressed="${!st.bellMute}">${st.bellMute ? 'Chime: muted' : 'Chime: on'}</button>` : ''}</div>
      </div></div>`;
  } else detail = `<div class="acc-detail empty"><span class="ad-art">${accSVG({ t, r: 0 }, { cls: 'big acc-ghost' })}</span><p>No ${T.name.toLowerCase()}s yet. They drop from monsters, treasure chests and bosses in the Tower, and the higher the floor, the rarer they run. Super Fiends always leave two or three.</p></div>`;
  const grid = mine.map(a => { const w = accWearer(a.u), R = ACC_R[a.r]; return `<button class="acc-tile r${a.r}${sel && a.u === sel.u ? ' cur' : ''}" type="button" data-go="acc-pick" data-u="${a.u}" style="--rc:${R.c};--rd:${R.d}" aria-pressed="${!!(sel && a.u === sel.u)}" aria-label="${R.name} ${esc(accName(a))}, ${esc(accMainText(a))}${w ? `, worn by ${esc(w.name)}` : ''}"><span class="at-art">${accSVG(a)}</span><b>${esc(accMainText(a).replace(/ (Power|HP|MP)$/, ''))}</b><small>${R.name}</small>${w ? `<i class="at-who${w === P ? ' me' : ''}">${w === P ? 'ON' : esc(w.name.slice(0, 7))}</i>` : a.nw ? '<i class="at-new">NEW</i>' : ''}</button>`; }).join('');
  const low = all.filter(a => a.r <= 1 && !accWearer(a.u)), lowC = low.reduce((n, a) => n + ACC_R[a.r].scrap, 0), lowS = low.reduce((n, a) => n + accScrapOf(a), 0);   // (v480 SY: lowS, the scrap)
  // every pet can be dressed from here, without changing which one you play: the party first, then the rest
  const party = partyPets(), pets = (typeof HERO !== 'undefined' && HERO ? HERO.gear() : []).concat(party)/* v688 HERO */.concat(st.others.filter(p => !party.includes(p)));
  const strip = pets.length > 1 ? `<div class="acc-pets">${pets.map(p => { const n = accItemsOf(p).length, on = p === P; return `<button class="acc-pet${on ? ' on' : ''}${party.includes(p) ? ' party' : ''}" type="button" ${on ? 'aria-current="true"' : `data-go="acc-who" data-uid="${p.uid}"`} aria-label="Dress ${esc(p.name)}${n ? `, wearing ${n}` : ''}"><span>${petSVG(formOf(p), { frame: 'fit' })}</span><small>${esc(p.name)}</small>${n ? `<i class="ap-n">${n}</i>` : ''}</button>`; }).join('')}</div>` : '';
  sheetEl.innerHTML = `<div class="sheet-grab" aria-hidden="true"></div><button class="icon-btn sheet-close" type="button" data-sheet-close aria-label="Close">${ICON.close}</button>
    ${accFrom === 'team' ? `<button class="btn small team-back" type="button" data-go="team">${ICON.back || ''}Team</button>` : ''}
    <p class="eyebrow">${esc(P.name)}'s accessories · ${accBagN(all)}/${ACC_BAG} in the bag</p><h2 class="title" id="sheetTitle">Accessories</h2>
    ${strip}
    <div class="ctabs" role="tablist">${armOn(st) ? armTabBtn(P, false) : ''}${ACC_TYPES.filter(k => !(k === 'ring' && armOn(st))).map(k => { const a = P.acc[k] ? all.find(x => x.u === P.acc[k]) : null; return `<button class="ctab" role="tab" type="button" data-go="acc-tab" data-t="${k}" aria-selected="${k === t}"><small>${accTabName(k)}</small><b>${a ? esc(accMainText(a)) : 'Empty'}</b></button>`; }).join('')}</div>
    <p class="note acc-note">${T.desc} The rarer the piece, the bigger the bonus, and from Uncommon up each one carries extra bonuses too. Every pet wears one of each kind, and its own pieces work for it whenever it fights.</p>
    ${detail}
    <div class="acc-grid">${grid}</div>
    ${low.length ? `<button class="btn small acc-low" type="button" data-go="acc-scrap-low">${ICON.coin}Salvage ${low.length} spare Common/Uncommon: +${fmtNum(lowC)} coins, +${fmtNum(lowS)} scrap</button>` : ''}
    <p class="note acc-scrapnote">Salvaging also gives <b>scrap</b> (you have ${fmtNum(st.scrap || 0)}). The Armoury in town forges new pieces from scrap and coins.</p>${'' /* (v480 SY: the scrap note) */}
    <ul class="acc-rar" aria-label="Rarities, from the most common">${ACC_R.map(R => `<li style="--rc:${R.c};--rd:${R.d}">${R.name}</li>`).join('')}</ul>
    <p class="note">Found pieces come home after every run, won or lost. Legendary pieces begin to drop past floor 18 or so, Mythic ones past floor 54, and bosses and Super Fiends drop rarer ones.</p>`;
  // what has been looked at is no longer new
  let seen = false; mine.forEach(a => { if (a.nw) { a.nw = 0; seen = true; } }); if (seen) saveSoon();
}
function accEquip(u) {
  if ((st.arms || []).some(x => x.u === u)) { armEquipUI(u); return; }   // v591 AR (an armour piece; v596 AW: a seal's ring keeps its 'a' id)
  const a = (st.accs || []).find(x => x.u === u); if (!a) return;
  const P = accPet(), w = accWearer(u); if (w && w !== P) w.acc[a.t] = null;
  P.acc = cleanAccSlots(P.acc); P.acc[a.t] = u; accSel = a.t === 'necklace' ? null : u; accArm = null;
  if (a.t === 'necklace') { hgPreview(null); hgTouch(); }   // v593 HG (the preview ends: the piece is worn; every view redraws it)
  sfx.sparkle(); toast(`${P.name} wears the ${accName(a)}: ${accMainText(a)}`); saveSoon(); renderAccs(); renderDungeon();
}
function accTakeOff(t) { const P = accPet(); if (!P.acc) return; if (t === 'armour') { armTakeOff(P); armPreview(null); accSel = null; sfx.boop(); saveSoon(); renderAccs(); renderDungeon(); return; }   // v591 AR
  P.acc[t] = null; accArm = null; if (t === 'necklace') { hgPreview(null); hgTouch(); accSel = null; } sfx.boop(); saveSoon(); renderAccs(); renderDungeon(); }   // v593 HG
function accScrap(u) {
  if ((st.arms || []).some(x => x.u === u)) { armScrap(u); return; }   // v596 AW (an armour piece)
  const i = (st.accs || []).findIndex(x => x.u === u); if (i < 0 || accWearer(u)) return;
  const a = st.accs[i];
  // anything Epic or rarer asks twice
  if (a.r >= 3 && accArm !== u) { accArm = u; sfx.boop(); renderAccs(); return; }
  st.accs.splice(i, 1); st.coins += ACC_R[a.r].scrap; st.scrap = (st.scrap || 0) + accScrapOf(a); accSel = null; accArm = null;   // (v480 SY: + scrap)
  toast(`Salvaged the ${accName(a)}: +${ACC_R[a.r].scrap} coins, +${accScrapOf(a)} scrap`); sfx.coin(); saveSoon(); updateHud(); renderAccs(); renderDungeon(); if (typeof Armoury !== 'undefined') Armoury.refresh();
}
/* v596 AW: salvaging an armour piece no one wears (never a test sample): its rank's coins and scrap, as any accessory; Epic or rarer asks twice */
function armScrap(u) {
  const i = (st.arms || []).findIndex(x => x.u === u); if (i < 0 || armWearer(u) || st.arms[i].dev) return;
  const a = st.arms[i];
  if (a.r >= 3 && accArm !== u) { accArm = u; sfx.boop(); renderAccs(); return; }
  st.arms.splice(i, 1); st.coins += ACC_R[a.r].scrap; st.scrap = (st.scrap || 0) + accScrapOf(a); accSel = null; accArm = null; armPreview(null); armTouch();
  toast(`Salvaged ${armName(a)}: +${ACC_R[a.r].scrap} coins, +${accScrapOf(a)} scrap`); sfx.coin(); saveSoon(); updateHud(); renderAccs(); renderDungeon(); if (typeof Armoury !== 'undefined') Armoury.refresh();
}
function accScrapLow() {
  const low = (st.accs || []).filter(a => a.r <= 1 && !accWearer(a.u)); if (!low.length) return;
  const c = low.reduce((n, a) => n + ACC_R[a.r].scrap, 0), sc = low.reduce((n, a) => n + accScrapOf(a), 0), gone = new Set(low.map(a => a.u));   // (v480 SY: sc, the scrap)
  st.accs = st.accs.filter(a => !gone.has(a.u)); st.coins += c; st.scrap = (st.scrap || 0) + sc; accSel = null; accArm = null;
  toast(`Salvaged ${low.length} pieces: +${fmtNum(c)} coins, +${fmtNum(sc)} scrap`); sfx.coin(); saveSoon(); updateHud(); renderAccs(); renderDungeon(); if (typeof Armoury !== 'undefined') Armoury.refresh();
}

/* ---------- v591 AR: the Armour slot of a profile trying armour (03b2) ----------
   The team row's tile (the assembled piece as its icon, its rank's colours and frame), the sheet's Armour tab: a live
   preview of the pet drawn as the Tower draws it (drawPetFull) wearing the piece picked, the piece's name, rank,
   materials, bonus, who wears it and exactly what it would change; Preview (pick a piece), Cancel (back to what it
   wears), Wear it / Wear it (from another pet) and Take off. Picking previews only: nothing changes until Wear it */
function armSlotHTML(p, act) {
  const a = armItemOf(p), D = a && ARM_BY_ID[a.d];
  if (!a) return `<button class="aslot empty arm-slot" type="button" ${act} data-t="armour" aria-label="Armour: empty"><span class="as-art arm-art">${armGhostSVG()}</span><small>Armour</small><b>${(st.arms || []).some(x => !armWearer(x.u)) ? 'Tap to wear' : 'Empty'}</b></button>`;
  const R = ACC_R[a.r], main = armLines(a)[0] || '';
  return `<button class="aslot arm-slot r${a.r}" type="button" ${act} data-t="armour" style="--rc:${R.c};--rd:${R.d}" aria-label="Armour: ${esc(armName(a))}, ${R.name}, ${esc(main)}"><span class="as-art arm-art">${armArtOf(a)}</span><small>Armour</small><b>${esc(main)}</b></button>`;
}
const armGhostSVG = () => `<svg viewBox="0 0 64 64" aria-hidden="true" class="acc-ghost"><path d="M8 26Q32 16 56 26L52 44Q32 56 12 44Z" fill="rgba(255,255,255,.14)" stroke="rgba(255,255,255,.4)" stroke-width="2.4" stroke-linejoin="round"/><path d="M32 27l6 7-6 9-6-9z" fill="rgba(255,255,255,.3)"/></svg>`;
function armTabBtn(P, on) { if (P.hero) return ''; const a = armItemOf(P); return `<button class="ctab" role="tab" type="button" data-go="acc-tab" data-t="armour" aria-selected="${!!on}"><small>Armour</small><b>${a ? esc(armName(a)) : 'Empty'}</b></button>`; }
function armEquipUI(u) {
  const P = accPet(), r = armEquip(P, u); if (!r) return;
  armPreview(null); accSel = null; sfx.sparkle(); toast(`${P.name} wears ${armName(r.a)}${r.from ? ` (from ${r.from.name})` : ''}: ${armLines(r.a).join(', ')}`); saveSoon(); renderAccs(); renderDungeon();
}
/* v596 AW: the Armour tab for every profile: the thirty wraparound outfits (03b2b; v601: seventy) and, where a test profile has them, the
   three test pieces, in the v591 try-on flow: tap a piece to preview it on the pet (the live stage draws it; nothing is worn,
   saved or changed, HP included, until Wear it), Cancel / back / close / another pet drops the preview; Wear it (from another
   pet: moved explicitly), Take off, Salvage (a piece no one wears; Epic or rarer asks twice). The detail: name, rank, family,
   role and its main effect, the actual bonus lines, materials, the suggested headgear (styling only) and a live comparison
   with what the pet wears now (a split piece shows both its deltas). Developer tools > Armour gallery adds all seventy designs (v601)
   to try on (nothing given). Rings from before Armour are listed under the grid, kept and salvageable */
// (v600: every piece shows its outfit's concept art; a seal's ring the outfit it is worn as, under its own name)
const armArtOf = (a, cls) => armIconHTML(a.d, cls);
// (v601: the 70 designs in catalogue order (family by family) inside each rank; read from the registry, not a family's size)
const armSortKey = a => { const D = ARM_BY_ID[a.d]; return -a.r * 1000 + (D && D.wrap ? ARMW_ITEMS.indexOf(D) : 900 + ARM_ITEMS.indexOf(D)); };
function renderArmTab(P) {
  const all = (st.arms || []).slice().sort((a, b) => armSortKey(a) - armSortKey(b)), worn = armItemOf(P);
  const devId = typeof accSel === 'string' && accSel.startsWith('armdev:') && ARM_DEV ? accSel.slice(7) : null, devD = devId ? ARM_BY_ID[devId] : null;
  const sel = !devD && accSel ? all.find(a => a.u === accSel) || null : null, show = sel || (devD ? null : worn);
  // (the preview: the pet as it would look; nothing worn or changed until Wear it)
  const f = formOf(P); armPreview(devD ? f : sel && sel !== worn ? f : null, devD ? devD.id : sel ? sel.d : null); if (typeof hgPreview === 'function') hgPreview(null);
  const row = (label, a, b, fmt, good) => a === b ? '' : `<li><span>${label}</span><b>${fmt(a)}</b><i>→</i><b class="${good(a, b) ? 'up' : 'down'}">${fmt(b)}</b></li>`;
  const pairTxt = D => { const H = D && D.wrap ? arm30Pair(D) : null; return H ? `<p class="note arm-pair">Suggested headgear: <b>${esc(H.name)}</b> (styling only: any headgear goes with it)</p>` : ''; };
  let detail;
  if (devD) {
    const R = ACC_R[devD.r || 0];
    detail = `<div class="acc-detail arm-detail r${devD.r || 0}" style="--rc:${R.c};--rd:${R.d}"><span class="ad-art arm-big${devD.wrap ? ' arm-cc' : ''}">${armIconHTML(devD.id, 'big')}</span>
      <div class="cd-copy"><p class="eyebrow"><span class="ad-r">${R.name}</span> ${devD.wrap ? `${esc(ARMW_FAMS[devD.fam].label)} · ${devD.code}` : 'Test piece'} · gallery</p><h3>${esc(devD.name)}</h3>
        <p class="note arm-motif">${esc(devD.desc || devD.motif)}</p><p class="note">${devD.wrap ? `${ARM30_ROLE[devD.role].name}: ${devD.role === 'split' ? 'half the defence and half the HP of an Armour piece of its rank' : devD.role === 'maxHp' ? 'the full HP of an Armour piece of its rank' : 'the full defence of an Armour piece of its rank'}` : ''}</p>${pairTxt(devD)}
        <p class="cd-nums">Development gallery: previewing on ${esc(P.name)}. Nothing is given or worn.</p>
        <div class="ad-btns"><button class="btn small" type="button" data-go="acc-tab" data-t="armour">Cancel</button></div></div></div>`;
  } else if (show) {
    const D = ARM_BY_ID[show.d], R = ACC_R[show.r], who = armWearer(show.u), mineOn = who === P, armed = accArm === show.u;
    let cmp = '';
    if (!mineOn) { const keep = P.acc.armour, now = petCombat(P); P.acc.armour = show.u; const then = petCombat(P); P.acc.armour = keep;
      cmp = `<ul class="ad-cmp">${row('Max HP', now.hp, then.hp, fmtNum, (a, b) => b > a)}${row('Damage taken', r3(now.acc.def || 0), r3(then.acc.def || 0), v => `−${accPct(v)}`, (a, b) => b > a)}</ul>`; }
    const fam = D.wrap ? ARMW_FAMS[D.fam].label : 'Test piece', role = D.wrap ? ARM30_ROLE[D.role].name : D.role;
    detail = `<div class="acc-detail arm-detail r${show.r}" style="--rc:${R.c};--rd:${R.d}">
      <span class="ad-art arm-big${D.wrap ? ' arm-cc' : ''}">${armArtOf(show, 'big')}</span>
      <div class="cd-copy"><p class="eyebrow"><span class="ad-r">${R.name}</span> Armour · ${esc(fam)} · ${esc(role)}${show.dev ? ' · test sample' : show.fg ? ' · forged at the Armoury' : show.src ? ' · given for a ring' : ` · floor ${show.f}`}</p><h3>${esc(armName(show))}</h3>
        ${armIsSp(show) ? `<p class="note arm-motif">Worn as the ${esc(D.name)}. ${esc(ACC_SPECIAL[show.sp].what)}</p>` : `<p class="note arm-motif">${esc(D.desc || D.motif)} · ${esc(D.materials.join(', '))}</p>`}
        <ul class="ad-lines">${armLines(show).map((l, i) => `<li${i ? '' : ' class="main"'}>${esc(l)}</li>`).join('')}</ul>
        ${pairTxt(D)}
        ${cmp}
        <p class="cd-nums">${who ? `Worn by ${esc(who.name)}` : 'In the bag'}${sel && !mineOn ? ' · previewing on ' + esc(P.name) : ''}</p>
        <div class="ad-btns">${mineOn ? `<span class="cd-eq">${ICON.star}Wearing</span><button class="btn small" type="button" data-go="acc-off" data-t="armour">Take off</button>` : `<button class="btn primary small" type="button" data-go="acc-eq" data-u="${show.u}">${who ? `Wear it (from ${esc(who.name)})` : 'Wear it'}</button>`}${sel && sel !== worn ? `<button class="btn small" type="button" data-go="acc-tab" data-t="armour">Cancel</button>` : ''}${who || show.dev ? '' : `<button class="btn small${armed ? ' danger' : ''}" type="button" data-go="acc-scrap" data-u="${show.u}">${ICON.coin}${armed ? 'Tap again to salvage' : `Salvage +${R.scrap} · +${accScrapOf(show)} scrap`}</button>`}</div>
      </div></div>`;
  } else detail = `<div class="acc-detail empty"><span class="ad-art">${armGhostSVG()}</span><p>${all.length ? `${esc(P.name)} wears no armour. Tap a piece below to preview it on ${esc(P.name)}.` : 'No armour yet. Armour drops from monsters, treasure chests and bosses in the Tower, where rings used to, and the higher the floor, the rarer it runs.'}</p></div>`;
  const grid = all.map(a => { const w = armWearer(a.u), R = ACC_R[a.r], D = ARM_BY_ID[a.d], cur = show && a.u === show.u; return `<button class="acc-tile arm-tile r${a.r}${cur ? ' cur' : ''}" type="button" data-go="acc-pick" data-u="${a.u}" style="--rc:${R.c};--rd:${R.d}" aria-pressed="${!!cur}" aria-label="Preview ${R.name} ${esc(armName(a))}${w ? `, worn by ${esc(w.name)}` : ''}"><span class="at-art arm-art">${armArtOf(a)}</span><b>${esc(armName(a))}</b><small>${R.name}</small>${w ? `<i class="at-who${w === P ? ' me' : ''}">${w === P ? 'ON' : esc(w.name.slice(0, 7))}</i>` : a.nw ? '<i class="at-new">NEW</i>' : ''}</button>`; }).join('');
  const gallery = ARM_DEV ? `<p class="eyebrow hg-dev-h">Development gallery · all ${ARMW_IDS.size} outfits · nothing is given</p><div class="acc-grid hg-dev arm-dev arm-grid">${ARMW_ITEMS.filter(D => ARMW_IDS.has(D.id)).map(D => { const R = ACC_R[D.r], cur = devD === D; return `<button class="acc-tile arm-tile r${D.r}${cur ? ' cur' : ''}" type="button" data-go="arm-dev" data-d="${D.id}" style="--rc:${R.c};--rd:${R.d}" aria-pressed="${cur}" aria-label="Try on ${esc(D.name)} (${R.name})"><span class="at-art arm-art">${armIconHTML(D.id)}</span><b>${D.code}</b><small>${R.name}</small></button>`; }).join('')}</div>` : '';
  const rings = (st.accs || []).filter(a => a.t === 'ring');
  const ringsHTML = rings.length ? `<details class="arm-rings"><summary>${rings.length} ring${rings.length > 1 ? 's' : ''} from before Armour, kept in the bag</summary><p class="note">Rings are no longer worn: Armour took their slot. Each is kept exactly as it was, and can be salvaged.</p><div class="acc-grid">${rings.sort((a, b) => accRank(b) - accRank(a)).map(a => { const R = ACC_R[a.r], armed = accArm === a.u; return `<button class="acc-tile r${a.r}${armed ? ' cur' : ''}" type="button" data-go="acc-scrap" data-u="${a.u}" style="--rc:${R.c};--rd:${R.d}" aria-label="${armed ? 'Tap again to salvage' : 'Salvage'} ${R.name} ${esc(accName(a))}"><span class="at-art">${accSVG(a)}</span><b>${armed ? 'Tap again' : esc(accMainText(a).replace(/ damage taken$/, ''))}</b><small>${armed ? `+${R.scrap} coins` : R.name}</small></button>`; }).join('')}</div></details>` : '';
  const party = partyPets(), pets = party.concat(st.others.filter(p => !party.includes(p)));
  const strip = pets.length > 1 ? `<div class="acc-pets">${pets.map(p => { const on = p === P, a = armItemOf(p); return `<button class="acc-pet${on ? ' on' : ''}${party.includes(p) ? ' party' : ''}" type="button" ${on ? 'aria-current="true"' : `data-go="acc-who" data-uid="${p.uid}"`} aria-label="Dress ${esc(p.name)}${a ? `, wearing ${esc(armName(a))}` : ''}"><span>${petSVG(formOf(p), { frame: 'fit' })}</span><small>${esc(p.name)}</small>${a ? '<i class="ap-n">1</i>' : ''}</button>`; }).join('')}</div>` : '';
  const keep = sheetEl.querySelector('.arm-stage');
  sheetEl.innerHTML = `<div class="sheet-grab" aria-hidden="true"></div><button class="icon-btn sheet-close" type="button" data-sheet-close aria-label="Close">${ICON.close}</button>
    ${accFrom === 'team' ? `<button class="btn small team-back" type="button" data-go="team">${ICON.back || ''}Team</button>` : ''}
    <p class="eyebrow">${esc(P.name)}'s armour · ${armBagN(all)}/${ARM_BAG} in the armour bag${all.some(a => a.ga) ? ` · ${all.filter(a => a.ga).length} from Developer tools` : ''}</p><h2 class="title" id="sheetTitle">Accessories</h2>
    ${strip}
    <div class="ctabs" role="tablist">${armTabBtn(P, true)}${['bracelet', 'necklace'].map(k => { const a = P.acc[k] ? (st.accs || []).find(x => x.u === P.acc[k]) : null; return `<button class="ctab" role="tab" type="button" data-go="acc-tab" data-t="${k}" aria-selected="false"><small>${accTabName(k)}</small><b>${a ? esc(accMainText(a)) : 'Empty'}</b></button>`; }).join('')}</div>
    <div class="arm-stage-wrap"></div>
    <p class="note acc-note">Armour covers the chest and both shoulders together, one piece with one bonus, and only protects: a Defence piece lowers damage taken, a Max HP piece adds health, a Split piece gives half of each. Its rank is the accessory rank, Common to Mythic. Any pet can wear any piece, with any headgear.</p>
    ${detail}
    ${gallery}
    <div class="acc-grid arm-grid">${grid}</div>
    ${ringsHTML}
    <ul class="acc-rar" aria-label="Rarities, from the most common">${ACC_R.map(R => `<li style="--rc:${R.c};--rd:${R.d}">${R.name}</li>`).join('')}</ul>`;
  const wrap = sheetEl.querySelector('.arm-stage-wrap'); wrap.appendChild(keep || armStageEl()); armStageFor(P);
  if (!ARM_ATLAS.img && (st.arms || []).some(a => !(ARM_BY_ID[a.d] || {}).wrap)) ARM_ATLAS.onReady(() => { if (sheetKind === 'accs' && accTab === 'armour') armFillIcons(sheetEl); });
  const fams = new Set(all.map(a => (ARM_BY_ID[a.d] || {}).fam).concat(ARM_DEV ? ARMW_FAM_ORDER : []).filter(Boolean)); fams.forEach(k => ARM30_ATLAS.want(k, true));   // (v601: for the menu's pictures)
  // what has been looked at is no longer new
  let seen = false; all.forEach(a => { if (a.nw) { a.nw = 0; seen = true; } }); if (seen) saveSoon();
}
/* the live preview: one canvas kept across re-renders, its loop running only while it is in the page */
const ARMST = { cv: null, c: null, raf: 0, p: null, S: null, key: '', t0: 0 };
function armStageEl() { const cv = document.createElement('canvas'); cv.className = 'arm-stage'; cv.setAttribute('aria-label', 'Preview'); cv.setAttribute('role', 'img'); ARMST.cv = cv; ARMST.c = cv.getContext('2d'); return cv; }
function armStageFor(P) {
  ARMST.p = P; const f = formOf(P), key = P.uid + '|' + P.stage;
  if (ARMST.key !== key) { ARMST.key = key; ARMST.S = null; loadSprites(f).then(S => { if (ARMST.key !== key) return; S.rig = null; ARMST.S = S; loadRig(S.form).then(r => { S.rig = r; }, () => {}); }, () => {}); }
  if (!ARMST.raf) { ARMST.t0 = performance.now(); ARMST.raf = requestAnimationFrame(armStageTick); }
}
function armStageTick(now) {
  const cv = ARMST.cv; ARMST.raf = 0;
  if (!cv || !cv.isConnected || !(sheetKind === 'accs' || (sheetKind === 'team' && pmO && pmO.k === 'eq'))) { armPreview(null); if (typeof hgPreview === 'function') hgPreview(null); return; }
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(2, Math.round(r.width * dpr)), H = Math.max(2, Math.round(r.height * dpr));
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const c = ARMST.c, t = (now - ARMST.t0) / 1000; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
  // v592 AR2: (the whole pet in frame: crown, horns and wings clear of the top and the sides)
  // v593 HG: (with a headgear on or tried on: the pet, its wings and the headgear framed together, with ~8 % room round them for
  // its movement: the pet set lower and the frame used to its height before anything is made smaller; the tips stay inside)
  if (ARMST.S) { const eq = sheetKind === 'team';   /* (v711: the small stage of the equipment window: the wings may reach past it) */ let h = Math.min(H * (eq ? 0.5 : 0.44), W * (eq ? 0.46 : 0.3)), yb = H * (eq ? 0.8 : 0.84); const HF = typeof hgFrame === 'function' ? hgFrame(ARMST.S, eq ? W * 1.5 : W, H) : null; if (HF) { h = HF.h; yb = HF.yb; } try { drawPetFull(c, W / 2, yb, h, { sprites: ARMST.S, form: ARMST.S.form, t, rig: true, el: petElement(ARMST.p), circle: false, lights: false, wingSmooth: true, wingPh: t * 3 }); } catch (e) {} }
  ARMST.raf = requestAnimationFrame(armStageTick);
}

/* ---------- v593 HG: the Headgears tab (03b3): the Armour tab's try-on flow for the old Necklace slot ----------
   The same live preview (one kept canvas, the pet drawn as the Tower draws it, framed with its headgear whole), the
   piece's rank and floor, name, design, HP and extra bonuses, who wears it and exactly what wearing it would change (the
   piece it wears now taken out of the sum); Wear it / Wear it (from another pet) moves it explicitly, Cancel, Wearing and
   Take off. Tapping a piece only previews it: nothing changes on either pet (nor its HP) until Wear it. With Developer
   tools > Headgear gallery on, all 32 designs can be tried on from a strip of their own (nothing given or saved).
   v603 HG2: all 72 (the forty of Headgears II with them); a design with an Armour II pairing shows it as a styling hint
   ("Pairs with": nothing else follows from it); a piece whose design comes from a later version says so (shown as its legacy design) */
/* v603 HG2: the optional Armour II pairing, as a styling hint only */
function hgPairHTML(D) { const n = typeof hgPairName === 'function' ? hgPairName(D) : null; return n ? `<p class="note hg-pair">Pairs with: <b>${esc(n)}</b> (styling only: wear it with any outfit, or none)</p>` : ''; }
function renderHgTab(P) {
  const t = 'necklace', T = ACC_TYPE[t], all = st.accs, mine = all.filter(a => a.t === t).sort((a, b) => accRank(b) - accRank(a)), worn = hgItemOf(P);
  const devId = typeof accSel === 'string' && accSel.startsWith('hgdev:') && HG_DEV ? accSel.slice(6) : null, devD = devId ? HG_BY_ID[devId] : null;
  const pick = !devD && accSel ? mine.find(a => a.u === accSel) || null : null, show = pick || (devD ? null : worn);
  // (the preview: the pet as it would look; nothing worn or changed until Wear it)
  const f = formOf(P); armPreview(null); hgPreview(devD || (pick && pick !== worn) ? f : null, devD ? devD.id : pick ? hgDesignId(pick) : null);
  let detail;
  if (devD) {
    const R = ACC_R[devD.r];
    detail = `<div class="acc-detail hg-detail r${devD.r}" style="--rc:${R.c};--rd:${R.d}"><span class="ad-art">${hgSVG(devD.id, 'big', devD.r)}</span>
      <div class="cd-copy"><p class="eyebrow"><span class="ad-r">${R.name}</span> ${esc(hgKind(devD))} · ${devD.code || devD.id} · gallery</p><h3>${esc(devD.name)}</h3>
        <p class="note hg-desc">${esc(devD.desc)}</p>${hgPairHTML(devD)}<p class="cd-nums">Development gallery: previewing on ${esc(P.name)}. Nothing is given or worn.</p>
        <div class="ad-btns"><button class="btn small" type="button" data-go="acc-tab" data-t="necklace">Cancel</button></div></div></div>`;
  } else if (show) {
    const R = ACC_R[show.r], who = accWearer(show.u), mineOn = who === P, D = hgDesign(show), armed = accArm === show.u;
    let cmp = '';
    if (!mineOn) { const keep = P.acc[t], now = petCombat(P); P.acc[t] = show.u; const then = petCombat(P); P.acc[t] = keep;
      const row = (label, a, b, fmt, good) => a === b ? '' : `<li><span>${label}</span><b>${fmt(a)}</b><i>→</i><b class="${good(a, b) ? 'up' : 'down'}">${fmt(b)}</b></li>`, A0 = now.acc || {}, A1 = then.acc || {};
      cmp = `<ul class="ad-cmp">${row('Max HP', now.hp, then.hp, fmtNum, (a, b) => b > a)}${row('MP', now.mp, then.mp, fmtNum, (a, b) => b > a)}${row('Power', Math.round(now.atk), Math.round(then.atk), fmtNum, (a, b) => b > a)}${['critd', 'crit', 'regen', 'def', 'luck', 'gold', 'xp'].map(k => row(ACC_AFF[k].name.replace(/^./, c => c.toUpperCase()), r3(A0[k] || 0), r3(A1[k] || 0), v => `${ACC_AFF[k].minus ? '−' : '+'}${accPct(v)}`, (a, b) => b > a)).join('')}</ul>`; }
    detail = `<div class="acc-detail hg-detail r${show.r}" style="--rc:${R.c};--rd:${R.d}">
      <span class="ad-art">${accSVG(show, { cls: 'big' })}</span>
      <div class="cd-copy"><p class="eyebrow"><span class="ad-r">${R.name}</span> ${T.name} · ${show.fg ? 'forged at the Armoury' : `floor ${show.f}`}</p><h3>${esc(accName(show))}</h3>
        ${D ? `<p class="note hg-desc">${show.sp ? `Worn as the ${esc(D.name)}. ` : hgUnknown(show) ? `Its own look comes from a newer version of the game: shown as the ${esc(D.name)} until then. ` : ''}${esc(D.desc)}</p>${show.sp || hgUnknown(show) ? '' : hgPairHTML(D)}` : ''}
        <ul class="ad-lines">${accLines(show).map((l, i) => `<li${i ? '' : ' class="main"'}>${esc(l)}</li>`).join('')}</ul>
        ${cmp}
        <p class="cd-nums">${who ? `Worn by ${esc(who.name)}` : 'In the bag'}${pick && !mineOn ? ' · previewing on ' + esc(P.name) : ''}</p>
        <div class="ad-btns">${mineOn ? `<span class="cd-eq">${ICON.star}Wearing</span><button class="btn small" type="button" data-go="acc-off" data-t="necklace">Take off</button>` : `<button class="btn primary small" type="button" data-go="acc-eq" data-u="${show.u}">${who ? `Wear it (from ${esc(who.name)})` : 'Wear it'}</button>`}${pick && pick !== worn ? '<button class="btn small" type="button" data-go="acc-tab" data-t="necklace">Cancel</button>' : ''}${who ? '' : `<button class="btn small${armed ? ' danger' : ''}" type="button" data-go="acc-scrap" data-u="${show.u}">${ICON.coin}${armed ? 'Tap again to salvage' : `Salvage +${R.scrap} · +${accScrapOf(show)} scrap`}</button>`}${show.sp === 'bell' ? `<button class="btn small" type="button" data-go="acc-bell" aria-pressed="${!st.bellMute}">${st.bellMute ? 'Chime: muted' : 'Chime: on'}</button>` : ''}</div>
      </div></div>`;
  } else detail = `<div class="acc-detail empty"><span class="ad-art">${accSVG({ t, r: 0 }, { cls: 'big acc-ghost' })}</span><p>${mine.length ? `${esc(P.name)} wears no headgear. Tap a piece below to preview it on ${esc(P.name)}.` : 'No headgears yet. They drop from monsters, treasure chests and bosses in the Tower, and the higher the floor, the rarer they run. Super Fiends always leave two or three.'}</p></div>`;
  const grid = mine.map(a => { const w = accWearer(a.u), R = ACC_R[a.r], cur = show && a.u === show.u; return `<button class="acc-tile r${a.r}${cur ? ' cur' : ''}" type="button" data-go="acc-pick" data-u="${a.u}" style="--rc:${R.c};--rd:${R.d}" aria-pressed="${!!cur}" aria-label="Preview ${R.name} ${esc(accName(a))}, ${esc(accMainText(a))}${w ? `, worn by ${esc(w.name)}` : ''}"><span class="at-art">${accSVG(a)}</span><b>${esc(accMainText(a).replace(/ (Power|HP|MP)$/, ''))}</b><small>${R.name}</small>${w ? `<i class="at-who${w === P ? ' me' : ''}">${w === P ? 'ON' : esc(w.name.slice(0, 7))}</i>` : a.nw ? '<i class="at-new">NEW</i>' : ''}</button>`; }).join('');
  const gallery = HG_DEV ? `<p class="eyebrow hg-dev-h">Development gallery · all ${HG_ALL.length} designs · nothing is given</p><div class="acc-grid hg-dev">${HG_ALL.map(D => { const R = ACC_R[D.r], cur = devD === D; return `<button class="acc-tile r${D.r}${cur ? ' cur' : ''}" type="button" data-go="hg-dev" data-d="${D.id}" style="--rc:${R.c};--rd:${R.d}" aria-pressed="${cur}" aria-label="Try on ${esc(D.name)} (${R.name})"><span class="at-art">${hgSVG(D.id, '', D.r)}</span><b>${D.code || D.id}</b><small>${R.name}</small></button>`; }).join('')}</div>` : '';
  const low = all.filter(a => a.r <= 1 && !accWearer(a.u)), lowC = low.reduce((n, a) => n + ACC_R[a.r].scrap, 0), lowS = low.reduce((n, a) => n + accScrapOf(a), 0);
  const party = partyPets(), pets = (typeof HERO !== 'undefined' && HERO ? HERO.gear() : []).concat(party)/* v688 HERO */.concat(st.others.filter(p => !party.includes(p)));
  const strip = pets.length > 1 ? `<div class="acc-pets">${pets.map(p => { const n = accItemsOf(p).length + (typeof armItemOf === 'function' && armItemOf(p) ? 1 : 0), on = p === P; return `<button class="acc-pet${on ? ' on' : ''}${party.includes(p) ? ' party' : ''}" type="button" ${on ? 'aria-current="true"' : `data-go="acc-who" data-uid="${p.uid}"`} aria-label="Dress ${esc(p.name)}${n ? `, wearing ${n}` : ''}"><span>${petSVG(formOf(p), { frame: 'fit' })}</span><small>${esc(p.name)}</small>${n ? `<i class="ap-n">${n}</i>` : ''}</button>`; }).join('')}</div>` : '';
  const tabs = `${armOn(st) ? armTabBtn(P, false) : ''}${ACC_TYPES.filter(k => !(k === 'ring' && armOn(st))).map(k => { const a = P.acc[k] ? all.find(x => x.u === P.acc[k]) : null; return `<button class="ctab" role="tab" type="button" data-go="acc-tab" data-t="${k}" aria-selected="${k === t}"><small>${accTabName(k)}</small><b>${a ? esc(accMainText(a)) : 'Empty'}</b></button>`; }).join('')}`;
  const keep = sheetEl.querySelector('.arm-stage');
  sheetEl.innerHTML = `<div class="sheet-grab" aria-hidden="true"></div><button class="icon-btn sheet-close" type="button" data-sheet-close aria-label="Close">${ICON.close}</button>
    ${accFrom === 'team' ? `<button class="btn small team-back" type="button" data-go="team">${ICON.back || ''}Team</button>` : ''}
    <p class="eyebrow">${esc(P.name)}'s accessories · ${accBagN(all)}/${ACC_BAG} in the bag</p><h2 class="title" id="sheetTitle">Accessories</h2>
    ${strip}
    <div class="ctabs" role="tablist">${tabs}</div>
    <div class="arm-stage-wrap hg-stage-wrap"></div>
    <p class="note acc-note">${T.desc}</p>
    ${detail}
    ${gallery}
    <div class="acc-grid">${grid}</div>
    ${low.length ? `<button class="btn small acc-low" type="button" data-go="acc-scrap-low">${ICON.coin}Salvage ${low.length} spare Common/Uncommon: +${fmtNum(lowC)} coins, +${fmtNum(lowS)} scrap</button>` : ''}
    <p class="note acc-scrapnote">Salvaging also gives <b>scrap</b> (you have ${fmtNum(st.scrap || 0)}). The Armoury in town forges new pieces from scrap and coins.</p>
    <ul class="acc-rar" aria-label="Rarities, from the most common">${ACC_R.map(R => `<li style="--rc:${R.c};--rd:${R.d}">${R.name}</li>`).join('')}</ul>
    <p class="note">Found pieces come home after every run, won or lost. Legendary pieces begin to drop past floor 18 or so, Mythic ones past floor 54, and bosses and Super Fiends drop rarer ones.</p>`;
  const wrap = sheetEl.querySelector('.hg-stage-wrap'); wrap.appendChild(keep || armStageEl()); armStageFor(P);
  if (!HG_ATLAS.img) HG_ATLAS.onReady(() => { if (sheetKind === 'accs' && accTab === 'necklace') hgFillIcons(sheetEl); });   // (v603: a family texture fills its pictures in as it arrives: 03b3b HG40_ATLAS)
  let seen = false; mine.forEach(a => { if (a.nw) { a.nw = 0; seen = true; } }); if (seen) saveSoon();
}
