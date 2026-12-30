/* ---------- static icons ---------- */
$('#coinIcon').innerHTML = ICON.coin;
$('#pearlIcon').innerHTML = ICON.pearl;
$('#crystalIcon').innerHTML = ICON.crystal;
$('#streakIcon').innerHTML = ICON.cal;
$$('.meter').forEach(m => { $('.mi', m).innerHTML = { food: ICON.bowl, joy: ICON.heart, energy: ICON.bolt, clean: ICON.drop }[m.dataset.k]; });
$('#btnFeed .ti').innerHTML = ICON.bowl;
$('#btnPlay .ti').innerHTML = ICON.ball;
$('#btnMap .ti').innerHTML = ICON.planet;
$('#mapBack .bi').innerHTML = ICON.back;
$('#mapView .mbolt').innerHTML = ICON.bolt;
$('#arcPauseBtn').innerHTML = ICON.pause;
$('#btnCard .ti').innerHTML = ICON.card;
$('#btnTeam .ti').innerHTML = ICON.team;
$$('.paws span').forEach(s => { s.innerHTML = ICON.paw; });
const meters = {};
$$('.meter').forEach(el => { meters[el.dataset.k] = { el, fill: $('.bar i', el), w: -1 }; });

/* ---------- top bar ---------- */
let toastTimer = 0;
function toast(msg, ms) {
  toastEl.textContent = msg; toastEl.hidden = false;
  if (!toastEl.style.top) layout();
  toastEl.classList.remove('show'); void toastEl.offsetWidth; toastEl.classList.add('show');
  hintEl.style.visibility = 'hidden';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; hintEl.style.visibility = ''; }, ms || 2800);
}
function setMeter(k, v) {
  const m = meters[k], w = Math.round(v);
  if (m.w === w) return;
  m.w = w; m.fill.style.width = w + '%';
  m.el.setAttribute('aria-valuenow', String(w));
  m.el.classList.toggle('low', v < 25);
}
function updateHud() {
  if (!st) return;
  if (typeof updateAnimaBtn === 'function') updateAnimaBtn(); if (typeof arcCrystals === 'function') arcCrystals();
  $('#petName').textContent = st.name;
  $('#tagStage').textContent = String(st.stage);
  const g = st.stage >= 2 ? GEMS[STAGE_GEM[st.stage]] : null;
  $('#tagStage').style.background = g ? g.color : '';
  $('#coinNum').textContent = fmtNum(st.coins);
  $('#pearlNum').textContent = fmtNum(st.pearls);
  $('#crystalNum').textContent = fmtNum(st.crystals || 0);
  $('#crystalPill').classList.toggle('ready', (st.crystals || 0) >= FUSION_COST || st.fusionStones > 0);
  setMeter('food', st.food); setMeter('joy', st.joy); setMeter('energy', st.energy); setMeter('clean', st.clean);
  const gap = dayGap(st.lastFedDay, dayKey(Date.now()));
  $('#streakNum').textContent = String(shownStreak());
  $('#streakPill').classList.toggle('due', gap !== 0);
  btnFeed.classList.toggle('due', gap !== 0 && st.food < 60);
  $('#streakPill').setAttribute('aria-label', gap === 0 ? `Fed today. ${shownStreak()} days in a row` : 'Not fed yet today');
  syncEvoBadge();
  const tp = $('#tagPets'), n = st.others.length;
  tp.hidden = !n; if (n) tp.textContent = '+' + n;
  $('#tagBtn').setAttribute('aria-label', n ? `Open ${st.name}'s card and switch between your ${n + 1} pets` : 'Open pet card');
  if (widgetOpen) refreshWidgets();
}
function syncEvoBadge() {
  const b = $('#evoBadge'), ready = st && evoReady();
  if (ready && b.hidden) { b.innerHTML = gemSVG(STAGES[st.stage + 1].gem); b.hidden = false; }
  else if (!ready) b.hidden = true;
}
/* the tips: what the player has already done (st.tips, read by the town and the sheets). v626 HS: the hint line under
   the top bar taught the room (tap the floor, tap the furniture, open House); the town shows its own prompts, so the
   line stays hidden */
function doneTip(k) { if (!st || st.tips[k]) return; st.tips[k] = true; saveSoon(); }
function updateHint() { hintEl.hidden = true; }

/* ---------- trays: feed, play, care ---------- */
let trayKind = null;
function syncDock() {
  btnFeed.setAttribute('aria-expanded', String(trayKind === 'feed'));
  btnPlay.setAttribute('aria-expanded', String(trayKind === 'play'));
}
function closeTray() { trayEl.hidden = true; trayKind = null; hubSnackHook = null; syncDock(); updateHint(); }
function openTray(kind) {
  if (trayKind === kind) { closeTray(); return; }
  trayKind = kind;
  let html = '';
  if (kind === 'feed') {
    html = `<div class="tray-head"><h2>Feed &amp; care</h2><p>Tap a snack to feed ${esc(st.name)}</p><button class="icon-btn" type="button" data-close aria-label="Close">${ICON.close}</button></div><div class="tiles four">`;
    html += Object.keys(SNACKS).filter(k => !SNACKS[k].farm && !SNACKS[k].drink && !SNACKS[k].rare).map(k => { const s = SNACKS[k]; return `<button class="tile snack" type="button" data-snack="${k}">${SNACK_SVG[k]}<b>${s.name}</b><small>${s.cost ? `${s.cost} coins` : `+${s.food} food`}</small></button>`; }).join('') + '</div>';
    const grown = Object.keys(SNACKS).filter(k => SNACKS[k].farm);
    {
      html += `<p class="tray-sub">From the town's farm · extra growth</p><div class="tiles four">` + grown.map(k => { const s = SNACKS[k], n = st.pantry[k] || 0; return `<button class="tile snack${n ? '' : ' cant'}" type="button" data-snack="${k}"${n ? '' : ' aria-disabled="true"'}>${SNACK_SVG[k]}<b>${s.name}</b><small>${n ? `×${n} · +${s.xp} bond` : 'Grow it'}</small></button>`; }).join('') + '</div>';
    }
    const special = SPECIAL_FOODS.filter(k => st.pantry[k]);
    if (special.length) html += `<p class="tray-sub">Special foods · pet levels and bond · any pet can have them from Team</p><div class="tiles four">` + special.map(k => `<button class="tile snack" type="button" data-snack="${k}">${SNACK_SVG[k]}<b>${SNACKS[k].name}</b><small>×${st.pantry[k]} · ${foodEffect(k)}</small></button>`).join('') + '</div>';
    const drinks = Object.keys(DRINKS).filter(k => st.pantry[k]);
    if (drinks.length) html += `<p class="tray-sub">Energy drinks · refill energy for adventures</p><div class="tiles four">` + drinks.map(k => { const s = SNACKS[k]; return `<button class="tile snack" type="button" data-snack="${k}">${SNACK_SVG[k]}<b>${s.name}</b><small>×${st.pantry[k]} · +${s.energy} energy</small></button>`; }).join('') + '</div>';
    html += `<div class="tiles four care-row"><button class="tile" type="button" data-care="bath">${ICON.bath}<b>Bath</b><small>Clean ${Math.round(st.clean)}%</small></button>`;
    html += `<button class="tile" type="button" data-care="brush">${ICON.brush}<b>Brush</b><small>Shiny fur</small></button>`;
    html += `<button class="tile" type="button" data-care="sleep">${st.asleep ? ICON.sun : ICON.moon}<b>${st.asleep ? 'Wake' : 'Nap'}</b><small>${st.asleep ? 'Wake up' : `Energy ${Math.round(st.energy)}%`}</small></button>`;
    html += `<button class="tile" type="button" data-care="map">${ICON.planet}<b>Adventure</b><small>World map</small></button></div>`;   // v480 MG: (no galaxy map)
  }
  trayInner.innerHTML = html;
  trayEl.hidden = false;
  syncDock(); updateHint();
  if (kind === 'feed') bindSnackTaps();
}
trayInner.addEventListener('click', e => {
  if (e.target.closest('[data-close]')) { closeTray(); return; }
  const c = e.target.closest('[data-care]');
  if (c) {
    const k = c.dataset.care;
    closeTray();
    if (k === 'map') openMap();
    else if (typeof HubFacilities !== 'undefined') HubFacilities.care(k);   // v626 HS: bath, brush and naps happen in town (24d)
  }
});
const btnFeed = $('#btnFeed'), btnPlay = $('#btnPlay');
btnFeed.addEventListener('click', () => { sfx.unlock(); if (trayKind === 'feed') { closeTray(); return; } if (typeof HubFacilities !== 'undefined') HubFacilities.openFeedTray(); else openTray('feed'); });
btnPlay.addEventListener('click', () => { sfx.unlock(); closeTray(); if (typeof HubFacilities !== 'undefined') HubFacilities.onPlay(); });
$('#btnMap').addEventListener('click', () => { sfx.unlock(); doneTip('map'); openMap(); });
$('#btnCard').addEventListener('click', () => { sfx.unlock(); openCard(); });
$('#btnTeam').addEventListener('click', () => { sfx.unlock(); openTeam(); });
$('#tagBtn').addEventListener('click', openCard);
$('#streakPill').addEventListener('click', openCard);
$('#coinPill').addEventListener('click', () => { sfx.unlock(); openShop(); });   // v626 HS: (was the furniture shop)
$('#pearlPill').addEventListener('click', () => openPearlShop(0));
$('#crystalPill').addEventListener('click', () => openCrystalShop(0));

/* the town (24d): while the Feed tray is open, a tapped snack goes to HubFacilities.onFeed (set by
   HubFacilities.openFeedTray, cleared when the tray closes). v626 HS: (snacks were dragged onto the room's floor) */
let hubSnackHook = null;
const snackTap = type => { const hook = hubSnackHook || (typeof HubFacilities !== 'undefined' ? k => HubFacilities.onFeed(k) : null); closeTray(); if (hook) hook(type); };
function bindSnackTaps() {
  $$('.tile.snack', trayInner).forEach(btn => btn.addEventListener('click', e => { e.preventDefault(); sfx.unlock(); if (btn.getAttribute('aria-disabled') === 'true') return; snackTap(btn.dataset.snack); }));
}

/* ---------- sheets ---------- */
let sheetTimer = 0, sheetKind = null;
/* v710 NAV (the user: "clicking x will just take you back to the previous page you were on, not exiting the menu entirely"): the pages of the Party menu remember how they were left. Opening one from another lays the first on the pile; X takes the top one
   off and opens it as it was; opening a page that is already in the pile goes back to it. Whatever closes the sheet for good empties the pile */
let NAV = [], navGo = false, hubFrom = false;
function navHere() { const y = sheetEl.scrollTop;
  if (sheetKind === 'team') { const u = teamUid, a = hubArea, t = pmTab, f = hubFrom, o = pmO && (pmO.k === 'eq' || pmO.k === 'edit' || pmO.k === 'an') ? Object.assign({}, pmO) : null, m = $('.pm-main', sheetEl), my = m ? m.scrollTop : 0; return { k: 'team', go() { openHub(a, u); hubFrom = f; pmTab = t; pmO = o; renderTeam(); sheetEl.scrollTop = y; const q = $('.pm-main', sheetEl); if (q) q.scrollTop = my; } }; }
  if (sheetKind === 'summon') { const t = summonTab; return { k: 'summon', go() { openSummon(t); } }; }   /* v716 */
  if (sheetKind === 'weps') { const u = wpFor, f = wpFrom, s = wpSel; return { k: 'weps', go() { openWeps(u, f); wpSel = s; renderWeps(); sheetEl.scrollTop = y; } }; }
  if (sheetKind === 'wsmith') { const u = wpSmithSel; return { k: 'wsmith', go() { openSmith(u); sheetEl.scrollTop = y; } }; }
  if (sheetKind === 'accs') { const t = accTab, u = accFor, f = accFrom, s = accSel; return { k: 'accs', go() { openAccs(t, u, f); accSel = s; renderAccs(); sheetEl.scrollTop = y; } }; }
  if (sheetKind === 'cards') { const s = cardsSlot, u = cardsUid, f = cardsFrom; return { k: 'cards', go() { openCards(s, u, f); sheetEl.scrollTop = y; } }; }
  return null; }
function navNote(kind) { if (navGo || kind === sheetKind || sheetWrap.hidden) return; const i = NAV.findIndex(e => e.k === kind); if (i >= 0) { NAV.length = i; return; } let e = null; try { e = navHere(); } catch (x) {} if (e) { NAV.push(e); if (NAV.length > 8) NAV.shift(); } }
function navBack() { if (sheetKind === 'team' && hubArea === 'team') return false;   /* (the Party's own X leaves the menu) */
  if (sheetKind === 'team' && hubArea !== 'team' && hubFrom && heroOn()) { hubFrom = false; hubArea = 'team'; if (!(teamUid === HUID || pmTrio().some(p => p.uid === teamUid))) teamUid = HUID; sfx.boop(); renderTeam(); return true; }   /* (Collection and Pet card, opened from the Party) */
  const e = NAV.pop(); if (!e) return false; navGo = true; sfx.boop(); try { e.go(); } catch (x) { console.error(x); NAV = []; navGo = false; return false; } navGo = false; return true; }
function openSheet(kind, html) {
  closeTray(); navNote(kind);
  sheetKind = kind; if (typeof pmOff === 'function') { pmOff(); pmDress(kind); smOff(kind); }   /* v689 PM: (the Party screen's full-screen dress comes off) */
  sheetEl.innerHTML = `<div class="sheet-grab" aria-hidden="true"></div><button class="icon-btn sheet-close" type="button" data-sheet-close aria-label="Close">${ICON.close}</button>${html}`;
  sheetWrap.hidden = false;
  sheetEl.scrollTop = 0;
  updateHint();
  if (kind !== 'team' && typeof tsSleep === 'function') tsSleep();
  setTimeout(() => { try { $('[data-sheet-close]', sheetEl).focus({ preventScroll: true }); } catch (e) {} }, 50);
}
function closeSheet() {
  sheetWrap.hidden = true; sheetKind = null; NAV = []; hubFrom = false; if (typeof pmOff === 'function') { pmOff(); pmDress(''); smOff(''); }
  clearInterval(sheetTimer); disarmReset(); updateHint();
  if (typeof tsSleep === 'function') tsSleep();   // (the Team sheet's live stage stops and lets its pictures go, 21d)
  // (a sheet opened from a run's Team button: once no sheet follows it, the run carries on)
  if (typeof runTeam !== 'undefined' && runTeam) setTimeout(() => { if (sheetWrap.hidden && runTeam) endRunTeam(); }, 0);
}
sheetWrap.addEventListener('click', e => {
  if (e.target !== sheetWrap && e.target.closest('.sheet-close, .pm-x') && navBack()) return;   /* v710 NAV */
  if (e.target === sheetWrap && NAV.length && NAV[NAV.length - 1].k === 'summon' && navBack()) return;   /* v716: beside a page opened from Summon: back to it */
  if (e.target === sheetWrap || e.target.closest('[data-sheet-close]')) { closeSheet(); return; }
  const go = e.target.closest('[data-go]');
  if (go) {
    const k = go.dataset.go;
    if (k === 'evolve') { closeSheet(); evolve(); }
    else if (k === 'map') { closeSheet(); openMap(); if (go.dataset.gem) setMapTab('rift', true); }   // v480 MG: (gems come from the rifts now)
    else if (k === 'widgets') { closeSheet(); openWidgets(); }
    else if (k === 'lab') { closeSheet(); openLab(); }
    else if (k === 'dev') openDev();
    else if (k === 'evoreset') evoResetTap(go);
    else if (k === 'feed') { if (feedPet(st, go.dataset.k)) renderCard(); }
    else if (k.startsWith('dev-')) devAction(k.slice(4), go);
    else if (k === 'reset') resetTap();
    else if (k === 'login') openLogin();
    else if (k === 'login-claim') claimLogin();
    else if (k === 'save-out') saveOut();
    else if (k === 'save-in') { $('#saveBox').hidden = false; $('#saveLoadBtn').hidden = false; const ta = $('#saveCode'); ta.value = ''; ta.placeholder = 'Paste a save code here'; $('#saveMsg').textContent = ''; ta.focus(); }
    else if (k === 'save-load') saveIn($('#saveCode').value);
    else if (k === 'sound') { st.sound = !st.sound; go.setAttribute('aria-checked', String(st.sound)); sfx.unlock(); if (st.sound) sfx.chirp(); saveSoon(); }
    else if (k === 'bellchime') { st.bellMute = !st.bellMute; go.setAttribute('aria-checked', String(!st.bellMute)); if (!st.bellMute) accBellChime(true); saveSoon(); }
    else if (k === 'acc-bell') { st.bellMute = !st.bellMute; if (!st.bellMute) accBellChime(true); sfx.boop(); renderAccs(); saveSoon(); }
    else if (k === 'lowfx') { st.lowFx = !st.lowFx; go.setAttribute('aria-checked', String(st.lowFx)); saveSoon(); }
    else if (k === 'fps') { st.fps = !st.fps; go.setAttribute('aria-checked', String(st.fps)); if (typeof FPSM !== 'undefined') FPSM.sync(); saveSoon(); }   // v437 GR: the frame counter
    else if (k === 'gq') { st.gq = go.dataset.v || 'auto'; $$('[data-go="gq"]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === st.gq))); if (typeof GQ !== 'undefined') GQ.reset(); saveSoon(); }   // v439 SP: visual quality
    else if (k === 'fpsd') { st.fpsD = !st.fpsD; go.setAttribute('aria-checked', String(st.fpsD)); if (st.fpsD && !st.fps) { st.fps = true; const f = $('[data-go="fps"]'); if (f) f.setAttribute('aria-checked', 'true'); if (typeof FPSM !== 'undefined') FPSM.sync(); } saveSoon(); }   // v439 SP: the frame counter's details
    else if (k === 'bench') { if (typeof PERF !== 'undefined') { closeSheet(); if (!PERF.bench()) toast('The benchmark could not start here'); } }   // v439 SP: the benchmark
    else if (k === 'benchlong') { if (typeof PERF !== 'undefined') { closeSheet(); if (!PERF.bench({ long: true })) toast('The benchmark could not start here'); } }   // v440 SQ: the benchmark's Long run (10 minutes)
    else if (k === 'retro') { st.retro = st.retro === false; go.setAttribute('aria-checked', String(st.retro)); retro.frame(); saveSoon(); }
    else if (k === 'fast') { st.fast = !st.fast; go.setAttribute('aria-checked', String(st.fast)); toast(st.fast ? 'Fast-forward on: 1 minute = 4 pet hours' : 'Back to real time'); saveSoon(); }
    else if (k.startsWith('pack')) buyPearls(+go.dataset.n);
    else if (k === 'pet-sw') { switchPet(+go.dataset.i); if (sheetKind === 'card') renderCard(); if (sheetKind === 'accs') renderAccs(); if (sheetKind === 'pocket') openPocket(); if (sheetKind === 'team') renderTeam(); renderDungeon(); }
    else if (k === 'team') { const u = go.dataset.uid || teamUid, t = pmTab; openTeam(u); pmTab = t; if (sheetKind === 'team') renderTeam(); }   /* v689 PM: back to the same member and the same part */
    else if (k === 'hub-tab') hubSetArea(go.dataset.a);   // v460 META: the Pets & Team hub (21c)
    else if (k === 'hero-look') { if (typeof HERO !== 'undefined' && HERO) { HERO.setLook(go.dataset.k); sfx.boop(); renderTeam(); HERO.ready(); } }
    else if (k === 'hero-mv') { if (HERO.setMove(go.dataset.slot, go.dataset.k)) sfx.unlock(); else sfx.wrong(); renderTeam(); }
    else if (k === 'hero-job') { sfx.boop(); const e = $('#heroJob'); if (e) e.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' }); toast('Assassin is the only job so far'); }
    else if (k === 'hero-best') { const n = HERO.best(); if (n) sfx.unlock(); else sfx.boop(); toast(n ? `${n} better ${n > 1 ? 'pieces' : 'piece'} put on` : HERO.g('She already wears the best spare pieces', 'He already wears the best spare pieces')); renderTeam(); }   /* v687 HERO: her ascensions' looks */
    else if (k === 'hero-toggle') { if (typeof HERO !== 'undefined' && HERO) { HERO.set(!HERO.on()); sfx.boop(); const f = () => { if (sheetKind === 'team') renderTeam(); }; f(); if (HERO.on()) HERO.ready().then(f); } }   /* v682 HERO (31y3) */
    else if (k === 'hub-fuse') fuseWith(go.dataset.uid);
    else if (k === 'team-pick') { if (typeof hubPick === 'function') hubPick(go); else { teamUid = go.dataset.uid; sfx.boop(); renderTeam(); } }   // (v460 META: the hub keeps the tapped pet under the finger, 21c)
    else if (k === 'team-party') teamToggleParty(go.dataset.uid);
    else if (k === 'team-evolve') teamEvolve(go.dataset.uid);
    else if (k === 'team-lead') teamLead(go.dataset.uid);
    else if (k === 'team-slot') { const P = teamPet(); openCards(go.dataset.slot, P.uid === st.uid ? null : P.uid, 'team'); }
    else if (k === 'team-acc') { const P = teamPet(); openAccs(go.dataset.t, P.uid === st.uid ? null : P.uid, 'team'); }
    else if (k === 'team-feed') { if (feedPet(teamPet(), go.dataset.k)) { updateHud(); renderTeam(); } }
    else if (k === 'team-anima') openAnimas();
    else if (k === 'team-cards') { const P = teamPet(); openCards('normal', P.uid === st.uid ? null : P.uid, 'team'); }
    else if (k === 'acc-who') { accFor = go.dataset.uid === st.uid ? null : go.dataset.uid; accSel = null; accArm = null; sfx.boop(); renderAccs(); }
    else if (k === 'acc-tab') { accTab = go.dataset.t; accSel = null; accArm = null; sfx.boop(); renderAccs(); }
    else if (k === 'acc-pick') { accSel = go.dataset.u; accArm = null; sfx.boop(); renderAccs(); }
    else if (k === 'arm-dev') { accSel = 'armdev:' + go.dataset.d; accArm = null; sfx.boop(); renderAccs(); }   // v596 AW (the armour gallery: an outfit tried on, nothing given)
    else if (k === 'hg-dev') { accSel = 'hgdev:' + go.dataset.d; accArm = null; sfx.boop(); renderAccs(); }   // v593 HG (the development gallery: a design tried on, nothing given)
    else if (k === 'acc-eq') accEquip(go.dataset.u);
    else if (k === 'acc-off') accTakeOff(go.dataset.t);
    else if (k === 'acc-scrap') accScrap(go.dataset.u);
    else if (k === 'acc-scrap-low') accScrapLow();
    else if (k === 'cards-tab') { cardsSlot = go.dataset.slot; cardsSel = null; renderCards(); }
    else if (k === 'card-pick') { const id = go.dataset.id, mv = isSkillId(id); if (id === 'own' || (mv ? devSkillsOn() : cardOwned(id))) equipCard(id);   /* (v391 K: skill moves only by the developer setting) (v480 SY: cardOwned, kept cards too) */ else { cardsSel = id; renderCards(); sfx.boop(); } }
    else if (k === 'card-eq') equipCard(go.dataset.id);
    else if (k === 'gift') openGiftShop();
    else if (k === 'gift-buy') confirmGiftBuy();
    else if (k === 'gift-confirm') buyGift('buy');
    else if (k === 'gift-pearls') buyGift('pearls');
    else if (k === 'dungeon') { closeSheet(); openMap(); setMapTab('dungeon', true); }
    else if (k === 'egg') openEggShop();
    else if (k === 'egg-buy') confirmEggBuy();
    else if (k === 'egg-confirm') startAdopt('buy');
    else if (k === 'summon') openSummon('eggs');
    else if (k === 'pocket') openPocket();
    else if (k === 'egg-pearls') startAdopt('pearls');
    else if (k === 'crystals') openCrystalShop();
    else if (k === 'crystal-buy') { crysFrom = sheetKind === 'shop' ? 'shop' : null; confirmCrystalBuy(); }
    else if (k === 'shop') openShop(go.dataset.sec);
    else if (k === 'shop-buy') shopBuy(go.dataset.k, +go.dataset.n);
    else if (k === 'crystal-confirm') buyCrystals();
    else if (k === 'stone-buy') buyFusionStone();
    else if (k === 'stone-pack') { if (buyStonePack(go.dataset.id, go.dataset.tok).ok) stonesRedraw(); }   // v460 META: the packs and the checkout (07h)
    else if (k === 'crystal-pack') crystalPackTap(go.dataset.id);
    else if (k === 'pay-mock') mockPay(go.dataset.r);
    else if (k === 'crystal-test') crystalTestBuy(go.dataset.id);   // v462b
    else if (k === 'fusion') openFusion();
    else if (k === 'fuse-pick') fusePick(go.dataset.slot, +go.dataset.i);
    else if (k === 'fuse-roll') fuseRoll();
    else if (k === 'fuse-ab') fuseAbPick(go.dataset.slot, go.dataset.src);
    else if (k === 'fuse-all-ab') fuseAllAb(+go.dataset.g, go.dataset.slot, go.dataset.id);   // v391 K: merge all, the child's skills
    else if (k === 'fuse-pair') fusePair(+go.dataset.g);
    else if (k === 'fuse-all') fuseAll(+go.dataset.g);
    else if (k === 'fuse-all-go') fuseAll(+go.dataset.g, true);
    else if (k === 'fuse-all-tog') fuseAllToggle(+go.dataset.g, go.dataset.uid);   // v460 META: which pets of the group merge
    else if (k === 'fuse-go') fusePets();
    else if (k === 'laboratory') openLaboratory(go.dataset.tab);
    else if (k === 'animas') { closeSheet(); openAnimas(go.dataset.id); }
    else if (k === 'an-pick') { animaSel = go.dataset.id; sfx.boop(); renderAnimas(); }
    else if (k === 'an-eq') equipAnima(go.dataset.id);
    else if (k === 'an-res') toggleResonance(go.dataset.id);
    else if (k === 'an-asc') ascendAnima(go.dataset.id);
    else if (k === 'an-unseal') unsealAnima(go.dataset.id);
    else if (k === 'cos') applyCosmetic(go.dataset.id);
    return;
  }
});
sheetWrap.addEventListener('submit', e => {
  if (e.target.id !== 'renameForm') return;
  e.preventDefault();
  const v = $('#renameInput').value.trim().slice(0, 14).replace(/[<>]/g, '');
  const RP = sheetKind === 'team' && typeof teamPet === 'function' ? teamPet() : st;   // v460 META: the hub's pet card renames the pet it shows
  if (!v || v === RP.name) return;
  RP.name = v; $('#renameInput').blur();
  updateHud(); updateHint(); saveSoon();
  toast(`Renamed to ${v}`);
  renderCard();
});

/* pet card: identity, evolution, settings. v460 META: the card is now the Pet card area of the Pets & Team hub (21c):
   every way in (the name tag, the dock, the town's evolve) opens it there, on the pet you play */
function openCard() {
  if (!st) return;
  if (typeof openHub === 'function') { openHub('card', st.uid); return; }
  openSheet('card', '');
  renderCard();
  clearInterval(sheetTimer);
  sheetTimer = setInterval(() => { if (sheetKind === 'card') renderCardLive(); }, 1000);
}
function evoSectionHTML() {
  const e = evoStatus();
  let nodes = '';
  for (let n = 1; n <= 7; n++) {
    const done = n <= st.stage, cur = n === st.stage, gk = STAGES[n].gem;
    const f = done ? st.forms[n - 1] : null;
    const inner = f ? petSVG(f, { frame: 'fit' }) : (n === st.stage + 1 ? gemSVG(gk) : '<b class="q">?</b>');
    nodes += `<div class="evo-node${done ? ' done' : ''}${cur ? ' cur' : ''}" style="--gc:${gk ? GEMS[gk].color : 'var(--brass-hi)'}"><i>${inner}</i><span>${STAGES[n].name}</span></div>`;
  }
  let body = '';
  if (!e) body = `<p class="note">${esc(st.name)} has reached the final stage. Every day it finds a pearl for you.</p>`;
  else {
    const g = GEMS[e.nx.gem], have = st.gems[e.nx.gem] || 0;
    body = `<ul class="reqs"><li><span class="ck${e.bondOk ? ' ok' : ''}">${e.bondOk ? '✓' : ''}</span>Bond level ${e.nx.bond} <span class="mono" id="cBond">(now ${e.level})</span></li><li><span class="ck${e.gemOk ? ' ok' : ''}">${e.gemOk ? '✓' : ''}</span>${gemSVG(e.nx.gem)} ${g.name} ${have ? `<span class="mono">×${have}</span>` : ''}</li></ul>`;
    body += `<p class="note">${e.gemOk ? 'You have the gemstone.' : `To find ${aOr(g.name)}: ${gemSourceText(e.nx.gem)}. You can also feed 3 days in a row.` /* v480 MG */} ${e.bondOk ? '' : 'Bond grows with time together: feeding, pats, play, care and adventures.'}</p>`;
    body += `<p class="note"><span class="ck${e.crystalOk ? ' ok' : ''}">${e.crystalOk ? '✓' : ''}</span> <i class="ic-sm">${ICON.crystal}</i> ${EVO_CRYSTALS} crystals <span class="mono">(you have ${fmtNum(st.crystals || 0)})</span>${e.crystalOk ? '' : ' · crystals come from Tower floors and the crystal shop'}</p>`;
    body += `<div class="evo-actions"><button class="btn primary" type="button" data-go="evolve"${e.bondOk && e.gemOk && e.crystalOk ? '' : ' disabled'}>Evolve into ${e.nx.name}</button>${e.gemOk ? '' : `<button class="btn" type="button" data-go="map" data-gem="${e.nx.gem}">${ICON.map}Rifts</button>` /* v480 MG */}</div>`;
    body += `<p class="note">Next: ${esc(e.nx.perk)} Every evolution reshapes its features at random, so no two pets grow up alike.</p>`;
  }
  if (st.stage > 1) {
    const paid = Object.keys(st.paid || {}).length;
    body += `<div class="evo-actions"><button class="btn small" type="button" data-go="evoreset" id="evoResetBtn">Reset evolution</button></div><p class="note">Turns ${esc(st.name)} back into its Hatchling form${paid ? ` and gives back ${paid} gemstone${paid > 1 ? 's' : ''}` : ''}. Bond level stays. Evolving again grows it in a new random way.</p>`;
  }
  return `<div class="box"><div class="box-top"><span>Evolution · Stage ${st.stage} of 7</span><span class="mono">${STAGES[st.stage].name}</span></div><div class="evo-track">${nodes}</div>${body}</div>`;
}
function renderCard() {
  if (sheetKind === 'team' && typeof renderTeam === 'function') { renderTeam(); return; }   // (v460 META: the hub's Pet card area)
  if (!st || sheetKind !== 'card') return;
  const rr = RARITY[st.rarity], P = persOf(st.dna.personality), f = curForm();
  const hatched = new Date(st.hatchedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const b = bondInfo(st.xp);
  const gems = GEM_ORDER.map(k => `<span class="gem-chip${st.gems[k] ? '' : ' zero'}">${gemSVG(k)}${st.gems[k] || 0}</span>`).join('');
  const traits = traitList(f).map(t => `<span class="trait" style="--rc:${RARITY[t.r].c}"><i></i>${esc(t.label)}</span>`).join('');
  const html = `
    ${petStripHTML()}
    <div class="card-head">
      <div class="portrait">${petSVG(f, { frame: 'fit' })}</div>
      <div class="card-id">
        <p class="eyebrow">${esc(speciesName(f))}</p>
        <h2 id="sheetTitle">${esc(st.name)}</h2>
        <p class="card-sub">${starsHTML(starsOf(st.rarity))}<span class="rarity" style="--rc:${rr.c}">${rr.name}</span><span>${P.name} · hatched ${hatched}</span></p>
        <p class="dna mono">One of a kind · DNA ${dnaCode(f)}</p>${st.fusedFrom ? `<p class="dna mono">${ICON.fusion} Fused from ${esc(st.fusedFrom[0])} + ${esc(st.fusedFrom[1])} · gen ${st.gen}</p>` : ''}
      </div>
    </div>
    ${evoSectionHTML()}
    <div class="box"><div class="box-top"><span>Bond level ${b.level}</span><span class="mono" id="cBondXp">${Math.floor(b.into)} / ${b.need}</span></div><span class="bar" style="margin-top:7px"><i id="cBondBar" style="width:${(b.into / b.need * 100).toFixed(1)}%;background:var(--joy)"></i></span><p class="note">${esc(P.desc)}</p></div>
    <h3 class="sec">Gem pouch</h3><div class="gem-pouch">${gems}</div>
    <h3 class="sec">Traits</h3><div class="traits">${traits}</div>
    ${dunCardBox()}
    <h3 class="sec">Innate ability</h3><div class="box ab-box">${abilityHTML(applyAbOv(petAbility(f, st.dna.seed), st))}<p class="note">Its own Normal attack in the Tower and the rifts. It comes from ${esc(st.name)}'s colours and body parts, so evolving can change it.</p></div>${'' /* v480 MG: (was the Space ability of Star Blaster) */}
    <dl class="facts">
      <div class="fact"><dt>Age</dt><dd id="fAge">${fmtAge(st.ageH)}</dd></div>
      <div class="fact"><dt>Weight</dt><dd id="fWeight">${weightG()} g</dd></div>
      <div class="fact"><dt>Days fed</dt><dd>${shownStreak()} (best ${st.bestStreak})</dd></div>
      <div class="fact"><dt>Meals</dt><dd>${st.meals}</dd></div>
      <div class="fact"><dt>Pats</dt><dd>${st.pats}</dd></div>
      <div class="fact"><dt>Tower best</dt><dd>Floor ${st.dun.best || 0}</dd></div>
      <div class="fact"><dt>Rifts sealed</dt><dd>${sealCount()} / 12</dd></div>${'' /* v480 MG: (was the arcade stars and stages played) */}
    </dl>
    ${cardSettingsHTML()}`;
  sheetEl.innerHTML = `<div class="sheet-grab" aria-hidden="true"></div><button class="icon-btn sheet-close" type="button" data-sheet-close aria-label="Close">${ICON.close}</button>${html}`;
}
/* v460 META: how to play and the game's settings, once only in the pet card; now also at the end of the Pets & Team
   hub's Pet card area (21c) */
function cardSettingsHTML(noRename) {   // (noRename: the hub's Pet card has its own, for the pet it shows)
  return `
    <h3 class="sec">How to play</h3>
    <ul class="howto">
      <li><b>Cocopets Town</b><span>Tap anywhere and your pet walks there, or use the stick. Walk up to a door, a stall or a plot to use it.</span></li>
      <li><b>Tap your pet</b><span>A pat. Play makes the whole party happy.</span></li>
      <li><b>Every day</b><span>It gets hungry, tired and messy over real time. Feed it daily for streak rewards; bath, brush and naps are in Feed &amp; care.</span></li>
      <li><b>Adventure</b><span>The world map: the Tower, the rifts and the Anima gates. Rift stages, bosses and gates win the gemstones your pets need to evolve.</span></li>
      <li><b>Evolve</b><span>Build bond, find the stage's gemstone, then evolve from this card. Each evolution reshapes it at random.</span></li>
      <li><b>Tower of Oblivion</b><span>Adventure, then the Tower tab: fight monsters with your pet's own Normal, Strong and Ult abilities, level up, and beat a boss every 4th floor.</span></li>
    </ul>
    <h3 class="sec">Settings</h3>
    ${noRename ? '' : `<form class="setting rename" id="renameForm"><label for="renameInput">Name</label><div class="row"><input id="renameInput" type="text" maxlength="14" autocomplete="off" spellcheck="false" value="${esc(st.name)}"><button class="btn" type="submit">Save</button></div></form>`}
    <div class="setting"><div><span id="soundLbl">Sound</span></div><button class="switch" type="button" role="switch" data-go="sound" aria-checked="${st.sound}" aria-labelledby="soundLbl"></button></div>
    <div class="setting"><div><span id="retroLbl">Old film look</span><p class="note">A warm, grainy, flickering picture, like an old cartoon.</p></div><button class="switch" type="button" role="switch" data-go="retro" aria-checked="${st.retro !== false}" aria-labelledby="retroLbl"></button></div>
    <div class="setting"><div><span id="lowFxLbl">Fewer effects</span><p class="note">Thinner particles in the Tower and rifts, for an older phone, and steady light instead of decorative pulsing. Attack shapes and warnings stay.</p></div><button class="switch" type="button" role="switch" data-go="lowfx" aria-checked="${!!st.lowFx}" aria-labelledby="lowFxLbl"></button></div>
    <!-- v437 GR: the frame counter --><div class="setting"><div><span id="fpsLbl">Frame counter</span><p class="note">Shows how smoothly the game runs: frames a second, the time a frame takes and the slowest of the last second, small in a corner on every screen.</p></div><button class="switch" type="button" role="switch" data-go="fps" aria-checked="${!!st.fps}" aria-labelledby="fpsLbl"></button></div>
    <!-- v439 SP: visual quality, the frame counter's details, the benchmark --><div class="setting gq"><div><span id="gqLbl">Visual quality</span><p class="note">For the Tower and the rifts. Auto lowers the resolution step by step if your device struggles, and raises it again when it can. Balanced and Performance draw at a lower resolution (Performance may also run at a steady 30 frames a second under Auto); every effect and warning stays.</p></div><div class="gq-row" role="group" aria-labelledby="gqLbl">${[['auto', 'Auto'], ['high', 'High'], ['balanced', 'Balanced'], ['perf', 'Performance']].map(([v, l]) => `<button class="btn gq-b" type="button" data-go="gq" data-v="${v}" aria-pressed="${(st.gq || 'auto') === v}">${l}</button>`).join('')}</div></div>
    <div class="setting"><div><span id="fpsDLbl">Frame counter details</span><p class="note">Adds timings and counts under the frame counter in the Tower and rifts (frame time median and slowest 5%, slow frames, the game's own processing time, enemies, effects, resolution).</p></div><button class="switch" type="button" role="switch" data-go="fpsd" aria-checked="${!!st.fpsD}" aria-labelledby="fpsDLbl"></button></div>
    <div class="setting"><div><span>Run benchmark</span><p class="note">About two and a half minutes: a fixed fight in the Garden of Unborn Stars (or the Tower) with a crowd, your skill, your Ultimate and your Anima, then the same fight with the film look, the resolution and the effects changed one at a time, then a Drowned Belfry fight (a pack with its leaders, wind moves stacked, a hall draining) and a boss, and the results to copy and send. Long run: ten minutes of these in turn, to see whether the phone slows as it warms. Nothing is saved from either.</p></div><!-- v440 SQ: the Long run --><div class="bench-btns"><button class="btn" type="button" data-go="bench">Run</button><button class="btn" type="button" data-go="benchlong">Long run</button></div></div>
    <div class="setting"><div><span id="bellLbl">Rhythm Bell chime</span><p class="note">The soft chime the Rhythm Bell gives when your pet dodges.</p></div><button class="switch" type="button" role="switch" data-go="bellchime" aria-checked="${!st.bellMute}" aria-labelledby="bellLbl"></button></div>
    <div class="setting"><div><span id="fastLbl">Fast-forward time</span><p class="note">1 minute becomes 4 pet hours, to test hunger, bond and growth quickly.</p></div><button class="switch" type="button" role="switch" data-go="fast" aria-checked="${st.fast}" aria-labelledby="fastLbl"></button></div>
    <div class="setting"><div><span>Widgets</span><p class="note">How the pet stays on your home and lock screen.</p></div><button class="btn" type="button" data-go="widgets">${ICON.widget}Preview</button></div>
    <div class="setting"><div><span>Design lab</span><p class="note">Random pets and full evolution lines, to see the variety.</p></div><button class="btn" type="button" data-go="lab">${ICON.dice}Open</button></div>
    <div class="setting"><div><span>Developer tools</span><p class="note">Preview and unlock every evolution, unlock stages and floors, free gift boxes, ripen crops, hatch free eggs, add coins and gems. For testing only.</p></div><button class="btn" type="button" data-go="dev">${ICON.wrench}Open</button></div>
    <div class="setting"><div><span>Daily rewards</span><p class="note">This month's calendar: ${LOGIN_CRYSTALS} crystals every third day, goodies between, ${fmtNum(LOGIN_FINAL)} crystals at the month's end.</p></div><button class="btn" type="button" data-go="login">Open</button></div>
    <div class="setting"><div><span>Move your save</span><p class="note">Copy a save code here, then paste it into the game on another device or website to carry your pets and progress across.</p></div><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" type="button" data-go="save-out">Copy code</button><button class="btn" type="button" data-go="save-in">Paste code</button></div></div>
    <div id="saveBox" hidden style="margin:4px 0 12px"><textarea id="saveCode" rows="4" spellcheck="false" style="width:100%;box-sizing:border-box;font:11px ui-monospace,monospace;border-radius:10px;padding:8px;word-break:break-all"></textarea><div style="display:flex;gap:6px;margin-top:6px"><button class="btn primary" type="button" data-go="save-load" id="saveLoadBtn" hidden>Load this save</button><span class="note" id="saveMsg"></span></div></div>
    <div class="setting"><div><span>Start over</span><p class="note">Say goodbye to every pet and all progress, and hatch a new mystery egg.</p></div><button class="btn" type="button" data-go="reset" id="resetBtn">Start over</button></div>
    <p class="note" style="margin-top:12px">${esc(saveNoteText())}</p>`;
}
function renderCardLive() {
  if (sheetKind === 'team' && typeof teamPet === 'function' && teamPet() !== st) return;   // (v460 META: the hub showing another pet's card)
  const a = $('#fAge'); if (a) a.textContent = fmtAge(st.ageH);
  const w = $('#fWeight'); if (w) w.textContent = weightG() + ' g';
  const b = bondInfo(st.xp), bx = $('#cBondXp'), bb = $('#cBondBar');
  if (bx) bx.textContent = `${Math.floor(b.into)} / ${b.need}`;
  if (bb) bb.style.width = (b.into / b.need * 100).toFixed(1) + '%';
}
let resetTimer = 0;
function disarmReset() {
  clearTimeout(resetTimer);
  const r = $('#resetBtn'); if (r) { r.classList.remove('armed'); r.textContent = 'Start over'; }
  const e = $('#evoResetBtn'); if (e) { e.classList.remove('armed'); e.textContent = 'Reset evolution'; }
}
function evoResetTap(btn) {
  if (!btn.classList.contains('armed')) { disarmReset(); btn.classList.add('armed'); btn.textContent = 'Tap again to reset'; resetTimer = setTimeout(disarmReset, 4000); return; }
  disarmReset(); closeSheet(); resetEvolution();
}
/* back to the hatchling: paid gemstones come back, and the next evolutions roll new features */
function resetEvolution() {
  if (!st || st.stage <= 1) return;
  const back = Object.keys(st.paid || {}).map(n => STAGE_GEM[n]).filter(Boolean);
  back.forEach(k => { st.gems[k] = (st.gems[k] || 0) + 1; });
  st.paid = {};
  st.stage = 1; st.forms.length = 1; st.evoResets = (st.evoResets || 0) + 1;
  petsChanged(); updateHud(); saveSoon();
  sfx.hum();
  toast(`${st.name} is a Hatchling again${back.length ? `. ${back.length} gemstone${back.length > 1 ? 's' : ''} returned` : ''}.`, 3600);
}
/* moving a save between devices or sites: the whole state as a code (base64 of its JSON, behind a short tag) */
const SAVE_TAG = 'COCOPETS1:';
function saveOut() {
  if (!st) return;
  const code = SAVE_TAG + btoa(unescape(encodeURIComponent(JSON.stringify(serialize()))));
  const box = $('#saveBox'), ta = $('#saveCode'); box.hidden = false; $('#saveLoadBtn').hidden = true; ta.value = code; ta.select();
  const done = ok => { $('#saveMsg').textContent = ok ? 'Copied. Paste it with "Paste code" on the other device.' : 'Select the code above and copy it.'; };
  try { navigator.clipboard.writeText(code).then(() => done(true), () => done(false)); } catch (e) { done(false); }
}
function saveIn(text) {
  const msg = $('#saveMsg'), t = String(text || '').trim();
  let r = null; try { if (t.startsWith(SAVE_TAG)) r = sanitize(JSON.parse(decodeURIComponent(escape(atob(t.slice(SAVE_TAG.length)))))); } catch (e) { r = null; }
  if (!r) { msg.textContent = "That isn't a save code. Copy the whole code, starting COCOPETS1:"; return; }
  r.savedAt = Date.now(); hatchedThisSession = false; closeSheet(); adoptState(r); loadedSavedAt = r.savedAt; saveLocalNow(); Store.touch(); Store.flush();
  toast(`${r.name} is here`);
}
function resetTap() {
  const r = $('#resetBtn');
  if (!r.classList.contains('armed')) { r.classList.add('armed'); r.textContent = 'Tap again to confirm'; resetTimer = setTimeout(disarmReset, 4000); return; }
  disarmReset(); closeSheet(); doReset();
}

/* pearls: the premium currency, simulated in this prototype */
function openPearlShop(short) {
  const packs = [[60, '$1.99'], [150, '$4.99'], [400, '$9.99']];
  openSheet('pearls', `
    <p class="eyebrow">Shop</p><h2 class="title" id="sheetTitle">Get pearls</h2>
    <p class="note">${short ? `You need ${short} more pearls. ` : ''}Pearls buy mystery eggs and gift boxes. Everything else can be won by playing.</p>
    <div class="packs">${packs.map(p => `<button class="pack" type="button" data-go="pack" data-n="${p[0]}">${ICON.pearl}<b>${p[0]} pearls</b><span class="mono">${p[1]}</span></button>`).join('')}</div>
    <div class="packs"><button class="pack" type="button" data-go="gift">${ICON.gift}<b>Gift box</b><span class="mono">${GIFT_PRICE} or ${GIFT_PEARLS} pearls</span></button></div>
    <p class="demo-note">Prototype: tapping a pack adds the pearls for free so you can try the shop. In the real app this opens the App Store or Google Play payment sheet. Prices are examples.</p>`);
}
function buyPearls(n) {
  st.pearls += n; updateHud(); saveSoon(); sfx.coin();
  closeSheet();
  toast(`Added ${n} pearls (prototype, nothing was charged)`);
}

/* ---------- evolution ceremony ---------- */
let evolving = false;
const evoView = (f, o) => petSVG(f, Object.assign({ scale: 0.62 + 0.36 * ((f.stage || 1) - 1) / 6 }, o || {}));
/* evolve(next) — next is an optional {form, changes} from the dev preview; free = skip the requirements */
let evoFrom = null;   // (the other pet evolving, when it isn't the one you play)
function evolve(next, free, P) {
  P = P || st; const own = P === st;   // (any pet can evolve: another one from the Team sheet, the run paused or not)
  const e = evoStatusOf(P);
  if (!e || evolving) return;
  if (!free && (!e.bondOk || !e.gemOk || !e.crystalOk)) return;
  evolving = true;
  evoFrom = own ? null : P;
  const wrap = $('#evoWrap'), petBox = $('#evoPet'), gemBox = $('#evoGem');
  const oldStage = P.stage, nx = e.nx, oldForm = formOf(P);
  const res = next && next.form && next.form.stage === nx.n ? next : evolveForm(oldForm, mulberry32(((Date.now() % 2147483647) ^ Math.floor(Math.random() * 2147483647)) >>> 0), nx.n);
  petBox.className = 'evo-pet';
  petBox.innerHTML = evoView(oldForm);
  $('#evoEyebrow').textContent = `Stage ${oldStage} → ${nx.n}`;
  $('#evoTitle').textContent = `${P.name} is evolving!`;
  $('#evoText').textContent = free && !e.gemOk ? 'Developer evolve: no gemstone needed' : `${P.name} takes the ${GEMS[nx.gem].name}…`;
  $('#evoPerk').hidden = true; $('#evoDone').hidden = true;
  gemBox.innerHTML = gemSVG(nx.gem); gemBox.hidden = false;
  gemBox.style.animation = 'none'; void gemBox.offsetWidth; gemBox.style.animation = '';
  wrap.hidden = false;
  sfx.hum();
  setTimeout(() => { petBox.classList.add('glowing'); gemBox.hidden = true; }, 1300);
  setTimeout(() => {
    if (st.gems[nx.gem] > 0 && (!free || e.gemOk)) { st.gems[nx.gem]--; if (!st.gems[nx.gem]) delete st.gems[nx.gem]; P.paid = P.paid || {}; P.paid[nx.n] = true; }
    if (!free || e.crystalOk) st.crystals = Math.max(0, (st.crystals || 0) - EVO_CRYSTALS);
    P.stage = nx.n;
    P.forms.length = nx.n - 1; P.forms.push(res.form);
    $('#evoFlash').classList.remove('go'); void $('#evoFlash').offsetWidth; $('#evoFlash').classList.add('go');
    petBox.className = 'evo-pet reveal';
    petBox.innerHTML = evoView(res.form, { eyes: 'happy', mouth: 'open' });
    sfx.fanfare();
    $('#evoTitle').textContent = `${P.name} evolved into ${/^[AEIOU]/.test(speciesName(res.form)) ? 'an' : 'a'} ${speciesName(res.form)}!`;
    $('#evoText').textContent = `Stage ${nx.n} of 7 · ${nx.name}`;
    const perk = $('#evoPerk');
    perk.innerHTML = `<ul class="changes">${res.changes.slice(0, 4).map(c => `<li>${esc(c)}</li>`).join('')}</ul><span>${esc(nx.perk)}</span>`;
    perk.hidden = false;
    $('#evoDone').hidden = false;
    if (own) { petsChanged(); updateHud(); addXP(30); } else { P.xp = (P.xp || 0) + 30; petsChanged(); updateHud(); }
    saveSoon();
    devPreview = null;
  }, 3600);
}
let evoBack = null;
$('#evoDone').addEventListener('click', () => {
  $('#evoWrap').hidden = true; evolving = false;
  const other = evoFrom; evoFrom = null;
  if (!other && st.stage === 5) toast('New: wings! Happy pets float now and then.');
  if (sheetKind === 'team') renderTeam();
  { const f = evoBack; evoBack = null; if (f) f(); }   /* v716: a fusion begun from the Summon page: back to it */
  if (devReopen) { devReopen = false; setTimeout(openDev, 400); }
});

/* ---------- widget preview ---------- */
let widgetOpen = false;
const dirtLevel = () => clamp((60 - st.clean) / 60, 0, 0.9);
function widgetPet(o) { return petSVG(curForm(), Object.assign({ dirt: dirtLevel(), frame: 'fit' }, o || {})); }
function widgetMood() {
  const n = currentNeed(), m = mood();
  if (m === 'asleep') return ['Sleeping', { eyes: 'closed', mouth: 'o' }];
  if (n === 'food') return ['Hungry', { eyes: 'normal', mouth: 'frown', brows: 'sad' }];
  if (n === 'moon') return ['Sleepy', { eyes: 'half', mouth: 'flat' }];
  if (n === 'bath') return ['Needs a bath', { eyes: 'half', mouth: 'pout', brows: 'sad' }];
  if (n === 'ball') return ['Bored', { eyes: 'normal', mouth: 'frown' }];
  return [m === 'joyful' ? 'Very happy' : 'Happy', { eyes: 'normal', mouth: 'smile' }];
}
function openWidgets(tab) {
  widgetOpen = true;
  const o = $('#widgetOvl');
  o.innerHTML = `<div class="ovl-inner">
    <div class="ovl-head"><h2>Widgets</h2><button class="btn small" type="button" id="wgClose">Done</button></div>
    <div class="tabs" role="tablist"><button class="tab" role="tab" type="button" data-wtab="home" aria-selected="true">Home screen</button><button class="tab" role="tab" type="button" data-wtab="lock" aria-selected="false">Lock screen</button></div>
    <div id="wgBody"></div>
    <ul class="facts-list">
      <li>Widgets keep ${esc(st.name)} on your home and lock screen all day, on iPhone and Android, while the app is closed.</li>
      <li>Feed and Pat work right from the widget. On iPhone that needs iOS 17 or later, and the phone must be unlocked.</li>
      <li>Widgets show the pet's latest mood but can't run live animation. The phone refreshes them about every 15 to 60 minutes.</li>
    </ul>
  </div>`;
  o.hidden = false;
  renderWidgetTab(tab || 'home');
}
let wtab = 'home';
function renderWidgetTab(t) {
  wtab = t;
  $$('[data-wtab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.wtab === t)));
  const body = $('#wgBody');
  const [label, face] = widgetMood();
  const time = new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const bars = [['food', ICON.bowl], ['joy', ICON.heart], ['energy', ICON.bolt], ['clean', ICON.drop]].map(([k, ic]) => `<div class="wbar">${ic}<span class="bar"><i style="width:${Math.round(st[k])}%;background:var(--${k === 'food' ? 'food' : k === 'joy' ? 'joy' : k === 'energy' ? 'zap' : 'soap'})"></i></span></div>`).join('');
  if (t === 'home') {
    body.innerHTML = `<div class="phone"><div class="ph-time">${time}</div><div class="ph-grid">
      <div class="wg"><div class="wpet">${widgetPet(face)}</div><b>${esc(st.name)}</b></div>
      ${appIcon('camera')}${appIcon('photos')}${appIcon('maps')}${appIcon('mail')}
      <div class="wg md"><div class="wpet">${widgetPet(face)}</div><div class="wbody"><div><b>${esc(st.name)}</b><div class="wstatus">${label} · Stage ${st.stage}</div></div><div class="wbars">${bars}</div><div class="wbtns"><button type="button" data-wfeed>Feed</button><button type="button" data-wpat>Pat</button></div></div></div>
      ${appIcon('music')}${appIcon('weather')}${appIcon('notes')}${appIcon('clock')}
    </div></div>`;
  } else {
    const ring = v => `<svg class="ring" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="4"/><circle cx="18" cy="18" r="15" fill="none" stroke="#FFFDF8" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(94.2 * v / 100).toFixed(1)} 94.2"/></svg>`;
    body.innerHTML = `<div class="phone lock"><div class="island"><div class="ipet">${widgetPet(face)}</div><i></i></div><div class="ph-time">${time}</div><div class="ph-date">${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
      <div class="lock-row"><div class="lk-round">${ring(st.food)}${ICON.bowl.replace('<svg ', '<svg width="20" height="20" ')}</div><div class="lk-rect"><div class="lkpet">${widgetPet(face)}</div><div><b>${esc(st.name)}</b><span>${label}</span></div></div><div class="lk-round">${ring(st.joy)}${ICON.heart.replace('<svg ', '<svg width="20" height="20" ')}</div></div>
      <p class="note" style="color:#E6E0FF;text-align:center;margin-top:18px">On iPhone the pet can also sit in the Dynamic Island while you use other apps, for up to 8 hours at a time.</p>
    </div>`;
  }
}
function refreshWidgets() { if (widgetOpen) renderWidgetTab(wtab); }
$('#widgetOvl').addEventListener('click', e => {
  if (e.target.closest('#wgClose')) { $('#widgetOvl').hidden = true; widgetOpen = false; return; }
  const t = e.target.closest('[data-wtab]');
  if (t) { renderWidgetTab(t.dataset.wtab); return; }
  if (e.target.closest('[data-wfeed]')) {
    sfx.unlock();
    if (st.asleep) { toast(`${st.name} is asleep`); return; }
    if (HubFacilities.onFeed('berries')) setTimeout(refreshWidgets, 300);
  }
  if (e.target.closest('[data-wpat]')) { sfx.unlock(); st.joy = Math.min(100, st.joy + 4); st.pats++; sfx.purr(); toast(`${st.name} loved that`); refreshWidgets(); saveSoon(); }
});

/* ---------- design lab ---------- */
function openLab() {
  const o = $('#labOvl');
  o.innerHTML = `<div class="ovl-inner">
    <div class="ovl-head"><h2>Design lab</h2><button class="btn small" type="button" data-lab="shuffle">${ICON.dice}Shuffle</button><button class="btn small" type="button" data-lab="close">Done</button></div>
    <p class="note" style="margin:0">Every egg rolls its own body shape, fur, pattern, colours, eyes, mouth, nose, cheeks, ears, arms, legs and tail. Each evolution then reshapes those parts at random and adds new ones, so no two pets look the same.</p>
    <div class="lab-grid" id="labGrid"></div>
    <h3 class="sec" style="margin:4px 0 0">Evolution lines</h3>
    <p class="note" style="margin:0">Two hatchlings grown through all 7 stages.</p>
    <div id="labEvo" class="lab-evos"></div>
  </div>`;
  o.hidden = false;
  renderLab();
}
function renderLab() {
  const cards = [];
  for (let i = 0; i < 12; i++) {
    const R = Math.random, gnm = makeGenome(R), r = rarityOf(gnm.form);
    const line = evolveLine(gnm.form, 1 + Math.floor(R() * 7), R), f = line[line.length - 1];
    cards.push(`<div class="lab-card" style="--rc:${RARITY[r].c}"><div class="lp">${petSVG(f, { frame: 'fit' })}</div><span class="rarity" style="--rc:${RARITY[r].c}">${RARITY[r].name}</span><b class="lab-name">${esc(speciesName(f))}</b><small>Stage ${f.stage} · ${esc(traitList(f).slice(1, 4).map(t => t.label).join(' · '))}</small></div>`);
  }
  $('#labGrid').innerHTML = cards.join('');
  $('#labEvo').innerHTML = [0, 1].map(() => {
    const line = evolveLine(makeGenome().form, 7, Math.random);
    return `<div class="evo-line">${line.map(f => `<div>${evoView(f)}<span>${esc(speciesName(f).replace(/^(Astral|Celestial|Starborn|Eternal) /, ''))}</span></div>`).join('')}</div>`;
  }).join('');
}
$('#labOvl').addEventListener('click', e => {
  const b = e.target.closest('[data-lab]');
  if (!b) return;
  if (b.dataset.lab === 'close') $('#labOvl').hidden = true;
  else { renderLab(); sfx.pop(); }
});

/* ---------- egg and hatching ---------- */
let eggTaps = 0, hatching = false, eggGenome = null;
const EGG_SHELLS = [['#FFF6E6', '#FF6F59', '#86C8F2'], ['#F0F7FF', '#B8A3F2', '#FFD447'], ['#FFF0F5', '#8FD9B6', '#F4A1C6'], ['#FDF7E1', '#4F7BD6', '#FF9F43']];
function eggSVG() {
  const s = pick(EGG_SHELLS);
  return `<svg viewBox="-50 -75 100 122" aria-hidden="true"><path d="M0 -70C26 -70 44 -28 44 2C44 28 24 43 0 43C-24 43 -44 28 -44 2C-44 -28 -26 -70 0 -70Z" fill="${s[0]}" stroke="var(--pet-line)" stroke-width="3.5"/><g fill="${s[1]}" opacity=".85"><ellipse cx="-17" cy="-30" rx="7" ry="9"/><ellipse cx="18" cy="-8" rx="9" ry="7"/><ellipse cx="-6" cy="22" rx="8" ry="6"/></g><g fill="${s[2]}"><circle cx="13" cy="-42" r="5"/><circle cx="-25" cy="3" r="5"/><circle cx="23" cy="22" r="4"/></g><path d="M-30 -8Q-26 -14 -20 -10" fill="none" stroke="${s[2]}" stroke-width="3" stroke-linecap="round"/><ellipse cx="-17" cy="-46" rx="6" ry="10" fill="#FFFFFF" opacity=".75" transform="rotate(25 -17 -46)"/><g class="cracks" fill="none" stroke="var(--pet-line)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path data-c="1" d="M-31 -20L-21 -13L-25 -5"/><path data-c="2" d="M31 -27L23 -19L29 -11L21 -5"/><path data-c="3" d="M-44 1L-31 -7L-20 3L-8 -5"/><path data-c="4" d="M-8 -5L4 5L16 -5L28 3L44 -3"/></g></svg>`;
}
const eggBtn = $('#egg');
function updateEggDots() { $$('#eggDots i').forEach((d, i) => d.classList.toggle('on', i < eggTaps)); }
function showIntro() {
  running = false;
  bootDone();   // (v626 HS: the page's loading view gives way to the egg)
  appEl.classList.remove('playing');
  introEl.hidden = false;
  $('#nameForm').hidden = true; $('#baby').hidden = true; $('#reveal').hidden = true; $('#hatchRays').hidden = true;
  eggBtn.hidden = false; eggBtn.innerHTML = eggSVG();
  $('#eggDots').hidden = false;
  eggBtn.classList.remove('hatching', 'tap'); eggBtn.classList.add('idle');
  eggTaps = 0; hatching = false; updateEggDots();
  eggGenome = summonGenome(st && st.dev6 ? 6 : rollStars());
  $('#introEyebrow').textContent = 'Cocopets · Series 1';
  $('#introTitle').textContent = 'A mystery egg!';
  $('#introSub').textContent = 'Every egg hatches a different Cocopet. Tap it to crack it open.';
}
function burstIn(container, n) {
  for (let i = 0; i < (n || 8); i++) {
    const a = (i / (n || 8)) * Math.PI * 2, el = document.createElement('div');
    el.className = 'burst'; el.innerHTML = ICON.sparkle;
    el.style.setProperty('--dx', (Math.cos(a) * 100).toFixed(0) + 'px');
    el.style.setProperty('--dy', (Math.sin(a) * 90 - 20).toFixed(0) + 'px');
    container.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }
}
eggBtn.addEventListener('click', () => {
  sfx.unlock();
  if (hatching) return;
  eggTaps++; updateEggDots(); sfx.crack(); buzz(12);
  eggBtn.classList.remove('idle', 'tap'); void eggBtn.offsetWidth; eggBtn.classList.add('tap');
  const c = $(`[data-c="${eggTaps}"]`, eggBtn);
  if (c) c.style.opacity = '1';
  if (eggTaps >= 5) hatch();
});
function hatch() {
  hatching = true;
  const ef = eggGenome.form, r = rarityOf(ef), rr = RARITY[r];
  eggBtn.classList.remove('tap'); eggBtn.classList.add('hatching');
  sfx.giggle();
  const rays = $('#hatchRays');
  rays.style.setProperty('--ray', r >= 4 ? 'rgba(255,214,90,.75)' : r >= 3 ? 'rgba(200,160,255,.6)' : r >= 2 ? 'rgba(140,195,255,.55)' : 'rgba(255,255,255,.5)');
  setTimeout(() => {
    eggBtn.hidden = true; $('#eggDots').hidden = true; rays.hidden = false;
    const baby = $('#baby');
    baby.innerHTML = petSVG(ef, { eyes: 'happy', mouth: 'open' }); baby.hidden = false;
    burstIn($('#nest'), r >= 3 ? 14 : 8);
    if (r >= 3) sfx.fanfare(); else sfx.sparkle();
    $('#introTitle').textContent = r >= 4 ? 'A Secret Cocopet!' : r >= 3 ? 'An Epic find!' : r >= 2 ? 'A Rare one!' : 'It hatched!';
    $('#introSub').textContent = 'Meet your new Cocopet.';
    const rv = $('#reveal');
    rv.innerHTML = `<span class="rarity" style="--rc:${rr.c}">${rr.name}</span><b class="species">${esc(speciesName(ef))}</b><div class="traits">${traitList(ef).map(t => `<span class="trait" style="--rc:${RARITY[t.r].c}"><i></i>${esc(t.label)}</span>`).join('')}</div>`;
    rv.hidden = false;
    setTimeout(() => {
      const ni = $('#nameInput');
      ni.value = ''; ni.placeholder = pick(['Mochi', 'Pip', 'Biscuit', 'Nugget', 'Taro', 'Pudding', 'Bean', 'Sprout', 'Momo', 'Tofu', 'Waffle', 'Pebble', 'Dumpling', 'Kiwi', 'Luma', 'Bobo']);
      $('#nameForm').hidden = false;
    }, 700);
  }, 750);
}
$('#nameForm').addEventListener('submit', e => {
  e.preventDefault();
  sfx.unlock();
  const ni = $('#nameInput');
  const name = (ni.value.trim() || ni.placeholder || 'Pip').replace(/[<>]/g, '').slice(0, 14) || 'Pip';
  if (adopting && st) { ni.blur(); adoptPet(name, eggGenome); return; }
  adopting = false;
  st = newState(name, eggGenome);
  hatchedThisSession = true; awayMs = 0; loadedSavedAt = st.savedAt;
  st.lastGiftDay = dayKey(Date.now());
  ni.blur();
  startGame(true);
  if (typeof eggTwinCheck === 'function') eggTwinCheck(st);   // v460 META: the very first egg is a gacha roll too (22-gift)
});

/* the pet card's Dungeon box: level, health, magic and the three abilities */
function dunCardBox() {
  const K = petKit(st), S = K.stats;
  const chip = sl => { const a = K.kit[sl], E = ELEMENTS[a.el] || ELEMENTS.spark; return `<span class="dc-ab"><span class="ds-art" style="--ec:${E.color};--ed:${E.dark}">${glyphSVG(a.glyph)}</span><small>${SLOT_INFO[sl].short}</small><b>${esc(a.name)}</b></span>`; };
  return `<h3 class="sec">Tower of Oblivion</h3><div class="box dun-cardbox"><div class="box-top"><span>Level ${S.L}</span><span class="mono">${fmtNum(st.dxp || 0)} / ${fmtNum(S.need)} XP</span></div><p class="mono dc-stats">HP ${S.hp} · MP ${S.mp} · Power ${S.atk}</p>
    ${feedPanelHTML(st, 'data-go="feed"')}
    <div class="dc-abs">${kitSlots(st).map(chip).join('')}</div>
    <p class="note"><b>Signature: ${esc(K.AB.twistName)}.</b> ${esc(K.AB.twistDesc)} Every pet's abilities come from its own body and DNA, and evolving makes them stronger.</p>
    <div class="evo-actions"><button class="btn small primary" type="button" data-go="team" data-uid="${st.uid}">${ICON.team}Team and gear</button><button class="btn small" type="button" data-go="dungeon">${ICON.sword}Open the Tower</button><button class="btn small" type="button" data-go="gift">${ICON.gift}Gift box</button></div></div>`;
}
