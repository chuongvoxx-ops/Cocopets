/* ---------- the Escape key closes what is on top ---------- */
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!$('#giftWrap').hidden) return;
  if (!sheetWrap.hidden && smEscape()) return;   /* v716 */
  if (mapOpen && !arc.open) { if (!sheetWrap.hidden) closeSheet(); else if (!mapCard.hidden) closeMapCard() /* v480 MG */; else if (mapTab === 'world' && GAIA.back()) return; /* v712 */ else closeMap(); return; }
  if (!sheetWrap.hidden) closeSheet();
  else if (!$('#widgetOvl').hidden) { $('#widgetOvl').hidden = true; widgetOpen = false; }
  else if (!$('#labOvl').hidden) $('#labOvl').hidden = true;
  else if (!trayEl.hidden) closeTray();
});

/* ---------- game lifecycle ---------- */
let lastStatAt = Date.now(), fastAcc = 0;
function applyStateToScene() {
  if (typeof hubPetsChanged === 'function') hubPetsChanged();
  updateHud(); updateHint();
}
function startGame(fresh) {
  running = true;
  introEl.hidden = true; splashEl.hidden = true;
  appEl.classList.add('playing');
  layout();
  applyStateToScene();
  lastStatAt = Date.now();
  dailyGift();
  if (fresh) {
    setTimeout(() => { if (running) sfx.yum(); }, 300);
    toast(`Say hi to ${st.name}!`);
    saveLocalNow(); Store.touch();
  }
  // the session opens in Cocopets Town (24a): the game's only main screen (v626 HS: the house is gone)
  if (typeof hubBoot === 'function') hubBoot(!!fresh);
  // v626 HS: an older save's house was retired as it loaded (04-state houseRetire): say once what came back
  const G = st.houseGone; if (G && !G.told) { G.told = 1; const back = [G.coins ? `${fmtNum(G.coins)} coins` : '', G.pearls ? `${fmtNum(G.pearls)} crystals` : ''].filter(Boolean).join(' and '); setTimeout(() => { if (running) toast(`Your pets live in Cocopets Town now: the house is gone.${back ? ` ${back} came back for the rooms you had.` : ''}${G.crops ? ' Your farm-room crops moved to the town farm.' : ''}`, 6500); }, 2600); saveSoon(); }
  if (st.pearlsWas > 0) { const n = st.pearlsWas; st.pearlsWas = 0; setTimeout(() => { if (running) toast(`Pearls are gone from the game: your ${fmtNum(n)} became ${fmtNum(n)} crystals.`, 5200); }, 3200); saveSoon(); }   // v718
  // (v373) a returning player: the start-up loading screen prepares what every stage needs (12b); it takes over the
  // page's own loading view (06-shell); otherwise that view goes now
  if (!fresh && typeof BootLoad !== 'undefined') BootLoad.run(); else bootDone();
}
function adoptState(s) {
  loadedSavedAt = s.savedAt;
  awayMs = catchUp(s, Date.now());
  st = s;
  if (running) applyStateToScene(); else startGame(false);
}
function clearWorld() {
  closeTray();
  if (typeof hubReset === 'function') hubReset();
}
async function doReset() {
  running = false; clearWorld();
  await Store.remove();
  st = null; hatchedThisSession = false;
  showIntro();
}
function tickStats() {
  const t = Date.now(), el = t - lastStatAt;
  lastStatAt = t;
  if (el <= 0) return;
  if (el > 120e3) {
    st.savedAt = t - el;
    const away = catchUp(st, t);
    if (away > 30 * 60e3) applyStateToScene();
    return;
  }
  const h = (el / 36e5) * (st.fast ? FAST : 1);
  applyHours(st, h, st.asleep);
  const night = isNight();
  for (const o of st.others) {
    applyHours(o, h * OTHER_RATE, o.asleep || st.lightsOff);
    if (!o.asleep && (o.energy < 12 || (night && o.energy < 85))) o.asleep = true;
    else if (o.asleep && !night && o.energy >= 96) o.asleep = false;
  }
  growFarm(st, h);
  if (st.fast) { fastAcc += h; if (fastAcc > 6) { fastAcc = 0; Store.touch(); } }
}
let lastFrame = performance.now(), hudT = 0, saveT = 5, skyT = 60, levelSeen = 0;
let arcOn = false;
function frame(ms) {
  requestAnimationFrame(frame);
  let dt = (ms - lastFrame) / 1000;
  lastFrame = ms;
  if (typeof FPSM !== 'undefined') FPSM.tick(ms);   // v437 GR: the frame counter (Settings), from this loop's own timestamps
  if (!(dt > 0)) return;
  if (dt > 0.05) dt = 0.05;
  if (!running || !st) return;
  tickStats();
  if (!!arc.open !== arcOn) { arcOn = !!arc.open; document.body.classList.toggle('arc-on', arcOn); }
  if (arc.open || mapOpen) { hudT -= dt; if (hudT <= 0) { hudT = 1; if (mapOpen && !arc.open) $('#mapEnergy b').textContent = Math.round(st.energy) + '%'; } saveT -= dt; if (saveT <= 0) { saveT = 5; saveLocalNow(); } return; }
  // the town is the main screen (24a)
  if (typeof hubActive === 'function' && hubActive()) hubFrame(dt);
  hudT -= dt; if (hudT <= 0) { hudT = 0.3; updateHud(); }
  saveT -= dt; if (saveT <= 0) { saveT = 5; saveLocalNow(); }
  skyT -= dt; if (skyT <= 0) { skyT = 30; dailyGift(); }
}

/* ---------- boot: hot-reload snapshot, then this browser, then your account ---------- */
let splashTimer = 0;
function onRemote(res) {
  if (!res) return;
  const r = res.remote ? sanitize(res.remote) : null;
  if (!st) {
    if (r) {
      clearTimeout(splashTimer); splashEl.hidden = true;
      introEl.hidden = true;
      adoptState(r);
    } else if (!splashEl.hidden) { clearTimeout(splashTimer); splashEl.hidden = true; showIntro(); }
    return;
  }
  if (!r) { Store.touch(); return; }
  if (r.hid !== st.hid) {
    if (hatchedThisSession || r.savedAt > loadedSavedAt) { hatchedThisSession = false; adoptState(r); toast(`${r.name} is back`); }
    else Store.touch();
    return;
  }
  if (r.savedAt > loadedSavedAt + 1500) adoptState(r);
  else Store.touch();
}
const BOOTLOG = []; const blog = m => { BOOTLOG.push(m); };
function boot(hot) {
  blog('boot');
  Store.init(); blog('store ' + Store.mode);
  layout();
  const fromHot = hot && hot.pet ? sanitize(hot.pet) : null;
  let rawLen = 0; try { rawLen = (localStorage.getItem(LS_KEY) || '').length; } catch (e) { blog('ls-err'); }
  const rawLocal = Store.readLocal(); blog('save ' + rawLen + 'B ' + (rawLocal ? 'parsed v' + rawLocal.v : 'none'));
  const local = sanitize(rawLocal); blog(local ? 'sane' : 'rejected');
  let s = fromHot || local;
  if (fromHot && local && local.hatchedAt === fromHot.hatchedAt && local.savedAt > fromHot.savedAt) s = local;
  if (s) { try { adoptState(s); blog('adopted'); } catch (e) { if (globalThis.__errbox) __errbox('Loading your save failed: ' + (e && e.message), e && e.stack && String(e.stack).split('\n').slice(0, 4).join(' | ')); throw e; } }
  else {
    splashEl.hidden = false;
    blog('splash'); splashTimer = setTimeout(() => { blog('splash-timer'); if (!st) { splashEl.hidden = true; showIntro(); blog('intro'); } }, 1500);
  }
  Store.connect().then(onRemote);
  // safety net: if after 5 s nothing has loaded and no egg is showing, say so on screen (with the start-up trace), and
  // when this browser holds no save at all, show the egg so a new player is never left on the loading view
  setTimeout(() => { if (st || !introEl.hidden) return; const empty = !rawLen; if (globalThis.__errbox) __errbox('Nothing loaded after 5 s' + (empty ? ' (no save here: showing the egg)' : ''), BOOTLOG.join(' > ') + ' | intro ' + introEl.hidden + ' splash ' + splashEl.hidden); if (empty) { splashEl.hidden = true; showIntro(); } }, 5000);
}
function flushAll() { if (st && running) { saveLocalNow(); Store.flush(); } }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushAll();
  else lastFrame = performance.now();
});
window.addEventListener('pagehide', flushAll);
window.addEventListener('resize', () => requestAnimationFrame(layout));
try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => layout()); } catch (e) {}

requestAnimationFrame(frame);
const hotHook = window.claude && window.claude.hot;
let booted = false;
const go = data => { if (booted) return; booted = true; boot(data || {}); };
try { if (hotHook && typeof hotHook.snapshot === 'function') hotHook.snapshot(() => (st ? { pet: serialize() } : {})); } catch (e) {}
try {
  if (hotHook && typeof hotHook.ready === 'function') { hotHook.ready(go); setTimeout(() => go({}), 2000); }
  // (deferred: the whole page's script must finish first, or a save with elemental moves reaches the move tables while
  //  they are still uninitialised — that broke loading on the website build, which has no hot hook to delay it)
  else setTimeout(() => go((hotHook && hotHook.data) || {}), 0);
} catch (e) { if (globalThis.__errbox) __errbox('Start-up failed: ' + (e && e.message), e && e.stack && String(e.stack).split('\n').slice(0, 4).join(' | ')); go({}); }
