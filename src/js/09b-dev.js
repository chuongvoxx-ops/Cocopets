/* ---------- developer tools: see and unlock every evolution ---------- */
let devPreview = null;   // a random preview of how the pet could grow from its current form
let devReopen = false;
function makeDevPreview() {
  const R = mulberry32(((Date.now() % 2147483647) ^ Math.floor(Math.random() * 2147483647)) >>> 0);
  const forms = [], changes = [];
  let f = curForm();
  for (let s = st.stage + 1; s <= 7; s++) { const r = evolveForm(f, R, s); forms.push(r.form); changes.push(r.changes); f = r.form; }
  devPreview = { from: st.stage, key: dnaCode(curForm()), forms, changes };
}
function devLine() {
  if (!devPreview || devPreview.from !== st.stage || devPreview.key !== dnaCode(curForm())) makeDevPreview();
  return st.forms.slice(0, st.stage).concat(devPreview.forms);
}
/* BH: the developer menu's Summon Bahamut: this session only (never saved, his seal untouched). 07e animaKitFor reads it */
const DEV_ANIMA = { id: null, k: 3, slot: 'main' };
/* BH: the renderer readout (developer only): which graphics backend is drawing, the GPU's own renderer string (WEBGL_debug_renderer_info), Bahamut's draw
   calls, triangles and passes (BAHA_GL.stats() when the model is in the build; his effect volumes' pass, the effect painter's batch) and the frame time
   (median and 95th percentile of the last 120 frames, from requestAnimationFrame). A fixed box written twice a second: made to be screenshot on a real device */
const BAHA_READOUT = (() => {
  let on = false, el = null, timer = 0, raf = 0, last = 0; const FT = new Float32Array(120); let fn = 0, fh = 0, ren = null;
  const frame = ms => { if (last) { const d = ms - last; if (d < 1000) { FT[fh] = d; fh = (fh + 1) % 120; if (fn < 120) fn++; } } last = ms; if (on) raf = requestAnimationFrame(frame); };
  function renderer() { if (ren) return ren; try { const cv = document.createElement('canvas'), gl = cv.getContext('webgl2') || cv.getContext('webgl'); if (!gl) return (ren = { api: 'none', name: 'no WebGL', vendor: '' });
      const di = gl.getExtension('WEBGL_debug_renderer_info'); ren = { api: typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext ? 'WebGL 2' : 'WebGL 1', name: String(di ? gl.getParameter(di.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)), vendor: String(di ? gl.getParameter(di.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR)), max: gl.getParameter(gl.MAX_TEXTURE_SIZE) };
      const lx = gl.getExtension('WEBGL_lose_context'); if (lx) lx.loseContext(); } catch (e) { ren = { api: '?', name: String(e && e.message), vendor: '' }; } return ren; }
  function lines() { const R = renderer(), L = []; const soft = /swiftshader|llvmpipe|software|softpipe/i.test(R.name);
    L.push(`backend ${R.api}${soft ? ' (SOFTWARE rasteriser: not a GPU)' : ''}`); L.push(`renderer ${R.name}`); if (R.vendor) L.push(`vendor ${R.vendor}  max tex ${R.max || '?'}`);
    const s = FT.slice(0, fn).sort(), med = fn ? s[fn >> 1] : 0, p95 = fn ? s[Math.min(fn - 1, Math.floor(fn * 0.95))] : 0; L.push(`frame ${med.toFixed(1)} ms median  ${p95.toFixed(1)} ms p95  (${med ? Math.round(1000 / med) : 0} fps)  dpr ${(window.devicePixelRatio || 1).toFixed(2)}`);
    try { const cv = document.getElementById('arcCanvas'); if (cv && cv.width) L.push(`canvas ${cv.width} x ${cv.height}`); } catch (e) {}
    try { if (typeof BAHA_GL !== 'undefined' && BAHA_GL.stats) { const q = BAHA_GL.stats() || {}; L.push(`Bahamut model: ${q.draws || 0} draws  ${q.tris || 0} tris  ${q.passes || 0} passes  ${q.bufs || 0} bufs  tex ${Math.round((q.texBytes || 0) / 1024)} KB`); if (q.backend || q.renderer) L.push(`  model backend ${q.backend || '?'}  ${q.renderer || ''}`); L.push(`  usable ${!!(BAHA_GL.usable && BAHA_GL.usable())}`); }
      else L.push('Bahamut model: BAHA_GL not in this build (stand-in drawn)'); } catch (e) { L.push('Bahamut model: ' + (e && e.message)); }
    try { const G = typeof arc !== 'undefined' && arc.game && arc.game._dbg, B = G && G.AN && G.AN.bh; if (B && B.FX) { const m = B.FX.M3.stats; L.push(`Bahamut effects: ${B.FX.events} events  ${B.FX.parts} particles  ${B.FX.ribbons} ribbons  |  volumes ${m.calls} draws  ${m.tris} tris  ${m.passes} pass  ${m.W}x${m.H}  ${m.ms.toFixed(1)} ms`); } } catch (e) {}
    try { if (typeof GLM !== 'undefined') { const q = GLM.stats; L.push(`mesh system: ${q.gl2 ? 'WebGL 2' : 'WebGL 1'}  last pass ${q.calls} draws  ${q.tris} tris${q.soft ? '  SOFTWARE' : ''}${q.lost ? '  LOST' : ''}`); } } catch (e) {}
    try { const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; if (F) { const i = F.info(), q = F.stats; L.push(`effect painter: ${i.ok ? 'on' : 'off'}${i.soft ? ' (software)' : ''}  ${q.draws} draws  ${q.quads} quads  layer ${q.W}x${q.H}`); } } catch (e) {}
    return L; }
  function write() { if (!el) return; el.textContent = lines().join('\n'); }
  function set(v) { on = !!v; if (on) { if (!el) { el = document.createElement('pre'); el.id = 'bhReadout'; el.setAttribute('aria-hidden', 'true'); el.style.cssText = 'position:fixed;left:6px;bottom:calc(6px + env(safe-area-inset-bottom,0px));z-index:99999;margin:0;padding:6px 8px;max-width:calc(100vw - 12px);font:10px/1.35 ui-monospace,Menlo,Consolas,monospace;color:#FFE9E0;background:rgba(20,4,8,.82);border:1px solid rgba(255,47,69,.6);border-radius:8px;pointer-events:none;white-space:pre-wrap;overflow-wrap:anywhere'; document.body.appendChild(el); }
      el.hidden = false; fn = 0; fh = 0; last = 0; raf = requestAnimationFrame(frame); clearInterval(timer); timer = setInterval(write, 500); write(); }
    else { if (el) el.hidden = true; clearInterval(timer); cancelAnimationFrame(raf); } }
  return { set, lines, renderer, get on() { return on; } };
})();
/* v631 UA (the user: 'I need a function in the developer's tool to unlock every anima I need to test them out'): every Anima, Bahamut
   included, at form 1, 2 or 3. What the player really owned (forms, the equipped one, the second) is kept once in st.animas.mine, saved
   with the game, and comes back with devAnimasBack; a second press only changes the form. */
function devAnimasAll(k) {
  if (!st || !st.animas) return 0;
  const A = st.animas, f = Math.max(1, Math.min(3, Math.floor(k) || 3));
  if (!A.mine) A.mine = { have: { ...A.have }, eq: A.eq || null, res: A.res || null };
  ANIMA_ORDER.forEach(id => { A.have[id] = f; });
  if (!A.eq) A.eq = 'ophiuchus';
  DEV_ANIMA.id = null;   // the session's "Summon Bahamut" would hide whichever Anima is chosen now
  return ANIMA_ORDER.length;
}
function devAnimasBack() {
  const A = st && st.animas, m = A && A.mine; if (!m) return false;
  A.have = { ...m.have }; A.eq = m.eq && A.have[m.eq] ? m.eq : null; A.res = A.eq && m.res && m.res !== A.eq && A.have[m.res] ? m.res : null; delete A.mine;
  animaRecognise();   // the ones whose floors were cleared meanwhile are the player's own
  return true;
}
function devAnimasHTML() {
  const A = st.animas, on = !!A.mine, f = on ? animaK('ophiuchus') : 0;
  return `<h3 class="sec">Animas</h3>
    <p class="note"><b>Developer only.</b> Unlocks all ${ANIMA_ORDER.length} Animas, Bahamut included, at the form you pick, so you can equip and test any of them. Your own are remembered and come back with the last button. ${on ? `<b>On now:</b> all at form ${f}.` : ''} A second Anima still needs every pet in the party at stage ${RESONANCE_STAGE} or above.</p>
    <div class="evo-actions">
      ${[1, 2, 3].map(n => `<button class="btn small${f === n ? ' primary' : ''}" type="button" data-go="dev-anall" data-n="${n}">${ICON.star}Unlock all Animas · form ${n}</button>`).join('')}
      <button class="btn small" type="button" data-go="dev-anopen">Choose an Anima</button>
      <button class="btn small" type="button" data-go="dev-anback"${on ? '' : ' disabled'}>Give me back my own</button>
    </div>`;
}
function openDev() {
  openSheet('dev', '');
  renderDev();
}
function renderDev() {
  if (sheetKind !== 'dev' || !st) return;
  const line = devLine();
  const cells = line.map((f, i) => {
    const n = i + 1, real = n <= st.stage;
    return `<button class="dev-cell${real ? ' real' : ''}${n === st.stage ? ' cur' : ''}" type="button" data-go="dev-jump" data-n="${n}" aria-label="Jump to stage ${n}"><span class="dp">${petSVG(f, { frame: 'fit' })}</span><b>${n} · ${STAGES[n].name}</b><small>${esc(speciesName(f))}</small>${real ? '' : '<em>preview</em>'}</button>`;
  }).join('');
  const html = `
    <p class="eyebrow">Testing only</p><h2 class="title" id="sheetTitle">Developer tools</h2>
    <p class="note">These skip the normal rules so you can test the game. A real release would hide this panel.</p>
    <h3 class="sec">Evolution</h3>
    <p class="note">Solid cards are ${esc(st.name)}'s real forms so far. Faded cards are one random way it could grow next. Tap any card to jump to that stage.</p>
    <div class="dev-line">${cells}</div>
    <div class="evo-actions">
      <button class="btn primary" type="button" data-go="dev-evolve"${st.stage >= 7 ? ' disabled' : ''}>Evolve now</button>
      <button class="btn" type="button" data-go="dev-shuffle"${st.stage >= 7 ? ' disabled' : ''}>${ICON.dice}New preview</button>
      <button class="btn" type="button" data-go="dev-reset"${st.stage <= 1 ? ' disabled' : ''}>Reset evolution</button>
    </div>
    <div class="evo-actions">
      <button class="btn small" type="button" data-go="dev-reroll">${ICON.dice}New random look</button>
      <button class="btn small" type="button" data-go="dev-bond">Max bond</button>
      <button class="btn small" type="button" data-go="dev-needs">Fill needs</button>
    </div>
    <h3 class="sec">Adventure</h3>
    <div class="setting"><div><span id="unlockLbl">Unlock all floors and rifts</span><p class="note">Every Tower floor, rift and Anima gate is open, and energy is free. On a rift, tap any stage on its strip to play it.</p></div><button class="switch" type="button" role="switch" data-go="dev-unlock" aria-checked="${!!st.unlockAll}" aria-labelledby="unlockLbl"></button></div>
    ${devLevelHTML() /* v489 DV: the Level chooser */}
    <h3 class="sec">Farm and pets</h3>
    <div class="evo-actions">
      <button class="btn small" type="button" data-go="dev-ripen">${ICON.sprout}Ripen all crops</button>
      <button class="btn small" type="button" data-go="dev-food">+3 of each farm food</button>
      <button class="btn small" type="button" data-go="dev-egg"${petCount() >= MAX_PETS ? ' disabled' : ''}>${ICON.egg}Free egg</button>
    </div>
    <div class="setting dev-skills"><div><span id="devMvLbl">Unlock all skills (dev)</span><p class="note"><b>Developer only.</b> Any pet can equip any Strong or Ultimate from every pool (the 1–4★ pool, every element's 5★ and 6★ lists) on its Ability cards screen, to test them. Players never get this: their pets keep the skills they were born with. Turn it off and every pet's own skills come back.</p></div><button class="switch" type="button" role="switch" data-go="dev-moves" aria-checked="${!!st.devMoves}" aria-labelledby="devMvLbl"></button></div>
    <!-- v460 META --><div class="setting"><div><span id="devPayLbl">Mock checkout (development only)</span><p class="note"><b>Developer only.</b> Crystal packs open a clearly labelled mock checkout to test success, cancel, failure and a repeated callback. No money, no provider, not a real purchase. Off, they are plain test purchases (nothing charged).</p></div><button class="switch" type="button" role="switch" data-go="dev-pay" aria-checked="${!!st.devPay}" aria-labelledby="devPayLbl"></button></div>
    <div class="setting"><div><span>Six-star twins</span><p class="note">${st.twinGuaranteeUsed ? 'The first-roll twins guarantee has been used.' : 'The first six-star summon roll will be twins.'}</p></div><button class="btn small" type="button" data-go="dev-twinreset">Reset guarantee</button></div>
    <div class="setting"><div><span id="dev6Lbl">Every egg a six-star</span><p class="note">To try the six-star Legendaries: every summoned or hatched egg is one (100%).</p></div><button class="switch" type="button" role="switch" data-go="dev-six" aria-checked="${!!st.dev6}" aria-labelledby="dev6Lbl"></button></div>
    ${devSkillTester()}
    ${devArmourHTML() /* v591 AR: the wearable armour test */}
    ${devHeadgearHTML() /* v593 HG: the headgear gallery */}
    ${devWeaponsHTML() /* v604 AK: the Anklets give-all */}
    ${devAnimasHTML() /* v631 UA: every Anima at a chosen form, and the player's own back */}
    <h3 class="sec">Bahamut, the Thirteenth Anima (developer)</h3>
    <p class="note"><b>Developer only.</b> Binds Bahamut for this session without his unlock (nothing is saved, the seal is not broken) and starts a Tower floor with the summon gauge full: tap the sigil to call him. ${DEV_ANIMA.id ? `<b>On now:</b> form ${DEV_ANIMA.k}, ${DEV_ANIMA.slot === 'second' ? 'as the second Anima (Dual Binding)' : DEV_ANIMA.slot === 'pair' ? 'with your own Anima as the second (Dual Binding)' : 'alone'}.` : ''}</p>
    <div class="evo-actions">
      ${[1, 2, 3].map(n => `<button class="btn small${DEV_ANIMA.id && DEV_ANIMA.k === n && DEV_ANIMA.slot === 'main' ? ' primary' : ''}" type="button" data-go="dev-baha" data-n="${n}" data-slot="main">${ICON.star}Summon Bahamut · form ${n}</button>`).join('')}
      <button class="btn small" type="button" data-go="dev-baha" data-n="3" data-slot="pair">Bahamut + my Anima</button>
      <button class="btn small" type="button" data-go="dev-baha" data-n="3" data-slot="second">My Anima + Bahamut</button>
      <button class="btn small" type="button" data-go="dev-bahaoff"${DEV_ANIMA.id ? '' : ' disabled'}>Off</button>
    </div>
    <div class="setting"><div><span id="bhGpuLbl">Renderer readout</span><p class="note"><b>Developer only.</b> A box on screen with the graphics backend, the GPU's renderer string, Bahamut's draw calls, triangles and passes, and the frame time: screenshot it on the device.</p></div><button class="switch" type="button" role="switch" data-go="dev-bhgpu" aria-checked="${BAHA_READOUT.on}" aria-labelledby="bhGpuLbl"></button></div>
    <div class="setting"><div><span id="bhFxLbl">Bahamut without effects (diagnostic)</span><p class="note"><b>Developer only.</b> Every effect of his is turned off; his hits must land exactly the same.</p></div><button class="switch" type="button" role="switch" data-go="dev-bhnofx" aria-checked="${!!(typeof BAHA_DMG !== 'undefined' && BAHA_DMG.DIAG.noFx)}" aria-labelledby="bhFxLbl"></button></div>
    <h3 class="sec">Tower of Oblivion</h3>
    <div class="setting"><div><span id="godLbl">Tower god mode</span><p class="note">Your pet can't be hurt in the Tower.</p></div><button class="switch" type="button" role="switch" data-go="dev-god" aria-checked="${!!st.dun.god}" aria-labelledby="godLbl"></button></div>
    <div class="evo-actions">
      <button class="btn small" type="button" data-go="dev-floors">${ICON.door}Unlock 4 more floors</button>
      <button class="btn small" type="button" data-go="dev-tower">${ICON.sword}Open the whole Tower</button>
      <div class="dev-fiends">${[10,20,30,40,50,60,70,80,90,100,110,120,130,140,150,160,170,180,190,200].map(n => `<button class="btn small" type="button" data-go="dev-fiend" data-n="${n}">${n}</button>`).join('')}</div><p class="note">Super Fiend fights: tap a floor to start it now (free energy, level any not required).</p>
      <button class="btn small" type="button" data-go="dev-dlv">${ICON.star}+5 levels</button>
      <button class="btn small" type="button" data-go="dev-gift">${ICON.gift}Free gift box</button>
      <button class="btn small" type="button" data-go="dev-cards">${ICON.cards}Every card</button>
    </div>
    <h3 class="sec">Resources</h3>
    <div class="evo-actions">
      <button class="btn small" type="button" data-go="dev-coins">${ICON.coin}+1,000 coins</button>
      <button class="btn small" type="button" data-go="dev-pearls">${ICON.pearl}+100 pearls</button>
      <button class="btn small" type="button" data-go="dev-crystals">${ICON.crystal}+1,000 crystals</button>
      <button class="btn small" type="button" data-go="dev-gems">${gemSVG('starstone')}One of each gem</button>
    </div>`;
  sheetEl.innerHTML = `<div class="sheet-grab" aria-hidden="true"></div><button class="icon-btn sheet-close" type="button" data-sheet-close aria-label="Close">${ICON.close}</button>${html}`;
  sheetEl.querySelectorAll('select[data-dev-skill]').forEach(el => el.addEventListener('change', () => devPickSkill(el.dataset.devSkill, el.value)));   // (v451 K)
  devLvBind();   // v489 DV
}
/* (v451 K, the user: "I need a function where I can test out all the skills and ults. Have it in the developer's tool as a
   setting where I can select the skills") the skill tester: pick any Strong attack (both slots) or Ultimate of any pool for the
   pet that leads in the Tower, set its stage (Base / Adept / Celestial: the Ultimates' tiers), free casts, then try it */
const DEV_SLOTS = [['strong', 'Strong attack'], ['strong2', 'Strong attack 2'], ['ult', 'Ultimate']];
function devSkillTester() {
  const P = st, AB = applyAbOv(petAbility(formOf(P), P.dna.seed), P), deck = P.deck || {}, names = {};
  const label = (id, slot) => { const k = slot + '|' + id; if (names[k]) return names[k]; let n = id; try { const a = skillAbility(id, slot, P, AB, { dev: true }); if (a && a.name) n = a.name; } catch (e) {} return (names[k] = n); };
  const sel = (slot, title) => { const open = slotOpen(slot, P.stage || 1), cur = st.devMoves && isSkillId(deck[slot]) ? deck[slot] : '';
    const own = (() => { try { const a = innateAbility(slot, AB, P); return a ? a.name : ''; } catch (e) { return ''; } })();
    const groups = skillGroups(slotType(slot)).map(G => `<optgroup label="${esc(G.name)}">${G.ids.map(id => `<option value="${esc(id)}"${id === cur ? ' selected' : ''}>${esc(label(id, slotType(slot)))}</option>`).join('')}</optgroup>`).join('');
    return `<label class="dev-sk-row"><span>${title}</span><select class="dev-sk-sel" data-dev-skill="${slot}"${open ? '' : ' disabled'}><option value=""${cur ? '' : ' selected'}>${esc(own ? `Own: ${own}` : 'Its own')}</option>${groups}</select>${open ? '' : '<small>opens at Adept (stage 4)</small>'}</label>`; };
  const stg = P.stage || 1, tier = stg >= 7 ? 'Celestial' : stg >= 4 ? 'Adept' : 'Base';
  return `<h3 class="sec">Skill tester</h3>
    <p class="note">Give ${esc(P.name)} (who leads in the Tower) any Strong attack or Ultimate from every pool and element, then try it. Picking one turns on "Unlock all skills (dev)". The Ultimates' Base, Adept and Celestial forms follow the stage: now <b>${tier}</b> (stage ${stg}).</p>
    <div class="evo-actions">${[[1, 'Base'], [4, 'Adept'], [7, 'Celestial']].map(([n, t]) => `<button class="btn small${stg === n ? ' primary' : ''}" type="button" data-go="dev-jump" data-n="${n}"${stg === n ? ' disabled' : ''}>${t} · stage ${n}</button>`).join('')}</div>
    <div class="dev-sk">${DEV_SLOTS.map(([s, t]) => sel(s, t)).join('')}</div>
    <div class="setting"><div><span id="devFreeLbl">Free casts</span><p class="note">In the Tower: no MP cost and no cooldowns, so every move can be cast again at once.</p></div><button class="switch" type="button" role="switch" data-go="dev-free" aria-checked="${!!st.devFree}" aria-labelledby="devFreeLbl"></button></div>
    <div class="evo-actions"><button class="btn primary" type="button" data-go="dev-try">${ICON.sword}Try them in the Tower</button><button class="btn small" type="button" data-go="dev-skclear">Back to its own skills</button></div>`;
}
function devPickSkill(slot, id) {
  if (!st || !DEV_SLOTS.some(d => d[0] === slot)) return;
  if (id && !isSkillId(id)) return;
  if (id && !st.devMoves) st.devMoves = true;
  st.deck = cleanDeck(st.deck, st);
  if (!id) st.deck[slot] = null;
  else { SLOTS.forEach(s => { if (s !== slot && st.deck[s] === id) st.deck[s] = null; }); st.deck[slot] = id; }
  saveSoon(); sfx.pop();
  let n = id; try { const a = petKit(st).kit[slot]; if (a) n = a.name; } catch (e) {}
  toast(id ? `${DEV_SLOTS.find(d => d[0] === slot)[1]}: ${n}` : `${DEV_SLOTS.find(d => d[0] === slot)[1]}: its own again`);
  renderDev();
}
function devAction(k, btn) {
  if (!st) return;
  switch (k) {
    case 'evolve': {
      if (st.stage >= 7) return;
      devLine();
      devReopen = true; closeSheet();
      evolve({ form: devPreview.forms[0], changes: devPreview.changes[0] }, true);
      return;
    }
    case 'shuffle': makeDevPreview(); renderDev(); sfx.pop(); return;
    case 'lvplay': case 'lvgate': case 'lvfloor': case 'lvcheck': devLvAction(k); return;   // v489 DV: the Level chooser
    case 'armon': { const r = armEnable(); if (!r) return; saveSoon(); renderDev(); sfx.sparkle(); toast(`Armour test on: the Ring slot is now Armour${r.given ? `, ${r.given} test pieces given` : ''}${r.freed.length ? `, ${r.freed.length} worn ring${r.freed.length > 1 ? 's' : ''} back in the bag` : ''}`); return; }   // v591 AR
    case 'armall': { const r = armGiveAll(); if (!r) return; if (r.given.length) saveSoon(); renderDev(); if (r.given.length) sfx.sparkle(); else sfx.pop();   // v600 (the developer's give-all: only from this button)
      toast(r.given.length ? `Added ${r.given.length} outfit${r.given.length > 1 ? 's' : ''} to your armour bag${r.had ? ` (${r.had} you had already)` : ''}: all ${r.total} are yours. Wear them from Accessories > Armour` : `You already own all ${r.total} outfits: nothing added`); return; }
    case 'armdev': { armDevSet(!ARM_DEV); renderDev(); sfx.pop(); toast(ARM_DEV ? `Armour gallery on: Accessories > Armour shows all ${ARMW_IDS.size} outfits to try on` : 'Armour gallery off'); return; }   // v596 AW
    case 'armhide': { const k2 = btn.dataset.k; arm30Hide(k2, !ARM30_HIDE[k2]); renderDev(); sfx.pop(); return; }   // v596 AW
    case 'hgdev': { hgDevSet(!HG_DEV); renderDev(); sfx.pop(); toast(HG_DEV ? `Headgear gallery on: Accessories > Headgears shows all ${HG_ALL.length} designs to try on` : 'Headgear gallery off'); return; }   // v593 HG (v603: all 72)
    case 'hgall': { const r = hgGiveAll(); if (!r) return; if (r.given.length) saveSoon(); renderDev(); if (r.given.length) sfx.sparkle(); else sfx.pop();   // v603 HG2 (the developer's give-all: only from this button)
      toast(r.given.length ? `Added ${r.given.length} headgear${r.given.length > 1 ? 's' : ''} to your bag${r.had ? ` (${r.had} you had already)` : ''}: all ${r.total} are yours. Wear them from Accessories > Headgears` : `You already own all ${r.total} headgears: nothing added`); return; }
    case 'ankall': { const r = wepGiveAnklets(); if (!r) return; if (r.given.length) saveSoon(); renderDev(); if (r.given.length) sfx.sparkle(); else sfx.pop();   // v604 AK (the developer's give-all: only from this button)
      toast(r.given.length ? `Added ${r.given.length} Anklet set${r.given.length > 1 ? 's' : ''} to your weapon bag${r.had ? ` (${r.had} you had already)` : ''}: all ${r.total} are yours. Equip them from Pets & Team > Weapon` : `You already own all ${r.total} Anklets: nothing added`); return; }
    case 'armrank': { const n = armSetRank(+btn.dataset.r); if (!n) return; saveSoon(); renderDev(); sfx.pop(); toast(`Test armour: ${ACC_R[+btn.dataset.r].name}`); return; }   // v591 AR
    case 'jump': {
      const n = +btn.dataset.n;
      if (!(n >= 1 && n <= 7) || n === st.stage) return;
      if (n > st.stage) { devLine(); st.forms = st.forms.slice(0, st.stage).concat(devPreview.forms.slice(0, n - st.stage)); }
      else st.forms.length = n;
      st.stage = n;
      Object.keys(st.paid || {}).forEach(s => { if (+s > n) delete st.paid[s]; });
      devPreview = null;
      petsChanged(); updateHud(); saveSoon();
      renderDev(); sfx.sparkle();
      toast(`Stage ${n}: ${speciesName(curForm())}`);
      return;
    }
    case 'reset': resetEvolution(); devPreview = null; renderDev(); return;
    case 'reroll': {
      const g = makeGenome();
      st.forms = evolveLine(g.form, st.stage, Math.random);
      st.rarity = rarityOf(g.form);
      devPreview = null;
      petsChanged(); updateHud(); saveSoon(); renderDev();
      toast(`A brand new look: ${speciesName(curForm())}`);
      return;
    }
    case 'bond': { let guard = 0; while (bondInfo(st.xp).level < 22 && guard++ < 500) st.xp += 200; updateHud(); saveSoon(); toast(`Bond level ${bondInfo(st.xp).level}`); return; }
    case 'needs': st.food = st.joy = st.energy = st.clean = 100; if (st.asleep) { st.asleep = false; st.lightsOff = false; } updateHud(); saveSoon(); toast('All needs filled'); return;
    case 'unlock': st.unlockAll = !st.unlockAll; btn.setAttribute('aria-checked', String(st.unlockAll)); saveSoon(); toast(st.unlockAll ? 'Every floor, rift and gate is open' : 'Floors and rifts unlock normally again'); if (mapOpen) renderMapTab(); return;   // v480 MG: (no arcade map to redraw)
    case 'ripen': { let n = 0; ((st.hub && st.hub.plots) || []).forEach(p => { if (p.crop) { p.g = CROPS[p.crop].hours; n++; } }); saveSoon(); toast(n ? `${n} crop${n > 1 ? 's' : ''} ready to harvest` : 'Nothing is planted yet. Walk up to a plot on the town farm to plant a seed.'); return; }
    case 'food': Object.keys(CROPS).forEach(k => { st.pantry[k] = (st.pantry[k] || 0) + 3; }); saveSoon(); toast('+3 of each farm food in the pantry'); return;
    case 'egg': startAdopt('dev'); return;
    case 'moves': st.devMoves = !st.devMoves; btn.setAttribute('aria-checked', String(st.devMoves)); saveSoon(); toast(st.devMoves ? 'Developer: every skill can be equipped on any pet' : 'Skills are back to each pet\'s own'); if (typeof renderDungeon === 'function') try { renderDungeon(); } catch (e) {} return;   // (v391 K)
    case 'free': st.devFree = !st.devFree; btn.setAttribute('aria-checked', String(st.devFree)); saveSoon(); toast(st.devFree ? 'Free casts: no MP cost, no cooldowns in the Tower' : 'Casts cost MP and have cooldowns again'); return;   // (v451 K)
    case 'skclear': st.deck = cleanDeck(st.deck, st); DEV_SLOTS.forEach(([s]) => { if (isSkillId(st.deck[s])) st.deck[s] = null; }); saveSoon(); toast(`${st.name} uses its own skills again`); renderDev(); return;
    case 'try': { const n = Math.max(1, Math.min((st.dun.best || 0) + 1, typeof TOWER_TOP !== 'undefined' ? TOWER_TOP : 999)); st.energy = Math.max(st.energy, 100); closeSheet(); if (!mapOpen) openMap(); setMapTab('dungeon', true); startDungeon(n, Math.floor(Math.random() * 9999)); return; }
    case 'pay': st.devPay = !st.devPay; btn.setAttribute('aria-checked', String(st.devPay)); saveSoon(); toast(st.devPay ? 'Mock checkout on: crystal packs open the development-only mock (no money involved)' : 'Mock checkout off: crystal packs show that checkout is not set up'); return;   // v460 META (07h)
    case 'twinreset': st.twinGuaranteeUsed = 0; st.twinIntro = 0; saveSoon(); toast('The first six-star summon roll will be twins again'); return;   // v460 META (22-gift)
    case 'six': st.dev6 = !st.dev6; btn.setAttribute('aria-checked', String(st.dev6)); saveSoon(); toast(st.dev6 ? 'Every egg is now a six-star Legendary' : 'Eggs roll their usual odds again'); return;
    case 'god': st.dun.god = !st.dun.god; btn.setAttribute('aria-checked', String(st.dun.god)); saveSoon(); toast(st.dun.god ? 'God mode on: nothing can hurt your pet in the Tower' : 'God mode off'); return;
    case 'anall': { const n = devAnimasAll(+btn.dataset.n); if (!n) return; saveSoon(); renderDev(); sfx.sparkle(); toast(`All ${n} Animas are unlocked at form ${animaK('ophiuchus')}. Tap "Choose an Anima" to equip one`); return; }   // v631 UA
    case 'anback': { if (!devAnimasBack()) return; saveSoon(); renderDev(); sfx.pop(); toast('Your own Animas are back'); return; }   // v631 UA
    case 'anopen': openAnimas(st.animas.eq || 'ophiuchus'); return;   // v631 UA
    case 'baha': { DEV_ANIMA.id = 'ophiuchus'; DEV_ANIMA.k = Math.max(1, Math.min(3, +btn.dataset.n || 3)); DEV_ANIMA.slot = btn.dataset.slot || 'main'; const n = Math.max(1, Math.min((st.dun.best || 0) + 1, typeof TOWER_TOP !== 'undefined' ? TOWER_TOP : 999)); st.energy = Math.max(st.energy, 100); toast('Bahamut answers (developer): tap the sigil in the fight'); closeSheet(); if (!mapOpen) openMap(); setMapTab('dungeon', true); startDungeon(n, Math.floor(Math.random() * 9999)); return; }   // BH
    case 'bahaoff': DEV_ANIMA.id = null; toast('Bahamut (developer) off: your own Animas again'); renderDev(); return;   // BH
    case 'bhgpu': BAHA_READOUT.set(!BAHA_READOUT.on); btn.setAttribute('aria-checked', String(BAHA_READOUT.on)); return;   // BH
    case 'bhnofx': if (typeof BAHA_DMG !== 'undefined') { BAHA_DMG.DIAG.noFx = !BAHA_DMG.DIAG.noFx; btn.setAttribute('aria-checked', String(BAHA_DMG.DIAG.noFx)); toast(BAHA_DMG.DIAG.noFx ? 'Bahamut\'s effects off (his hits unchanged)' : 'Bahamut\'s effects on'); } return;   // BH
    case 'tower': st.dun.best = TOWER_TOP - 1; st.unlockAll = true; saveSoon(); toast('Every floor is open, energy is free'); renderDungeon(); return;
    case 'fiend': { const n = +btn.dataset.n; st.dun.best = Math.max(st.dun.best || 0, n - 1); st.unlockAll = true; closeSheet(); if (!mapOpen) openMap(); setMapTab('dungeon', true); startDungeon(n, Math.floor(Math.random() * 9999)); return; }
    case 'floors': st.dun.best = (st.dun.best || 0) + 4; saveSoon(); toast(`Floors up to ${st.dun.best + 1} are open`); renderDungeon(); return;
    case 'dlv': st.dlv = Math.min(99, (st.dlv || 1) + 5); st.dxp = 0; saveSoon(); toast(`${st.name} is now level ${st.dlv}`); renderDungeon(); return;
    case 'gift': closeSheet(); playGiftCeremony(applyGiftBox(rollGiftBox(Math.random, st.dun.pity || 0))); saveSoon(); return;
    case 'cards': CARD_IDS.forEach(id => { st.cards[id] = Math.max(st.cards[id] || 0, 1); }); saveSoon(); toast(`All ${CARD_IDS.length} ability cards added`); renderDungeon(); return;
    case 'coins': st.coins += 1000; updateHud(); saveSoon(); sfx.coin(); toast('+1,000 coins'); return;
    case 'crystals': st.crystals = (st.crystals || 0) + 1000; updateHud(); saveSoon(); sfx.coin(); toast('+1,000 crystals'); return;
    case 'pearls': st.pearls += 100; updateHud(); saveSoon(); sfx.coin(); toast('+100 pearls'); return;
    case 'gems': GEM_ORDER.forEach(g => { st.gems[g] = (st.gems[g] || 0) + 1; }); updateHud(); saveSoon(); sfx.sparkle(); toast('One of each gemstone added'); return;
  }
}
/* v489 DV (the user, 2026-12-11: "For development sake, add a individual level chooser in the developer tool, I need to be able
   to go back to previous floor to test it out") the Level chooser: any built rift's stage (Rift 0 to Rift 12), its Anima gate, or
   any Tower floor, played now whatever its lock, seal or checkpoint, without "Unlock all". It goes in through the game's own
   entries (startRift, startGate, startDungeon), so the ready card, rewards, the checkpoint a win moves, deaths, Retry, Next and
   the Lobby behave as in a normal run. devRun is the session's pass for the run it starts (its retries and Next included): no
   lock and no energy cost; a real leave (closeArcade not quiet: the Lobby, Quit) ends it. Nothing of it is saved. "Set
   checkpoint here" moves the rift's saved checkpoint (st.rift.prog, or st.rift.replay for a sealed rift) back or forward */
let devRun = null;
const devLv = { rift: '', stages: {}, floor: 0 };   // (the last choices, for the session)
const devPass = (k, id) => !!devRun && devRun.k === k && (id == null || devRun.id === id);
const devLvRifts = () => RIFT_PLAN.filter(r => riftBuilt(r.id)).sort((a, b) => a.n - b.n);
const devLvCk = id => { const Rf = RIFT_BY_ID[id], RS = riftState(); return Rf ? Math.max(0, Math.min(Rf.stages.length - 1, (riftSealed(id) ? (RS.replay || {})[id] : RS.prog[id]) || 0)) : 0; };
function devLvCur() {
  const rifts = devLvRifts(); if (!rifts.length) return null;
  if (!rifts.some(r => r.id === devLv.rift)) devLv.rift = (rifts.find(r => r.id === riftSel) || rifts[0]).id;
  const P = RIFT_PLAN.find(r => r.id === devLv.rift), Rf = RIFT_BY_ID[P.id], n = Rf.stages.length;
  let i = devLv.stages[P.id]; if (!(i >= 0 && i < n)) i = devLv.stages[P.id] = devLvCk(P.id);
  return { rifts, P, Rf, i };
}
function devLevelHTML() {
  if (typeof RIFT_PLAN === 'undefined' || !devLvRifts().length) return '';
  return `<h3 class="sec">Level chooser</h3>
    <p class="note">Play any rift stage, Anima gate or Tower floor now, locked or not, sealed or not, with free energy (no need for "Unlock all"). Rewards, deaths and leaving work as normal; a won stage still moves that rift's checkpoint to the stage after it.</p>
    <div id="devLv">${devLevelBody()}</div>`;
}
function devLevelBody() {
  const C = devLvCur(); if (!C) return '';
  const { rifts, P, Rf, i } = C, sealed = riftSealed(P.id), ck = devLvCk(P.id), G = P.gate && typeof RIFT_GATES !== 'undefined' && RIFT_GATES[P.id];
  const stOf = r => riftSealed(r.id) ? 'sealed' : riftOpen(r.id) ? 'open' : 'locked';
  const rOpts = rifts.map(r => `<option value="${r.id}"${r.id === P.id ? ' selected' : ''}>Rift ${r.n} · ${esc(r.name)} (${stOf(r)})</option>`).join('');
  const sOpts = Rf.stages.map((S, k) => `<option value="${k}"${k === i ? ' selected' : ''}>${k + 1} · ${esc(S.name)} · ${esc(riftStageLabel(Rf, k))}${k === ck ? ' · checkpoint' : ''}</option>`).join('');
  const best = st.dun.best || 0, top = typeof TOWER_TOP !== 'undefined' ? TOWER_TOP : 120;
  const f = devLv.floor = Math.max(1, Math.min(top, devLv.floor || Math.min(best + 1, top)));
  const fName = n => { if (n % 10 || typeof FIENDS === 'undefined' || !FIENDS.length) return ''; const F = FIENDS[(n / 10 - 1) % FIENDS.length]; return F && F.name ? ` · Super Fiend ${F.name}` : ' · Super Fiend'; };
  const fOpts = Array.from({ length: top }, (_, k) => k + 1).map(n => `<option value="${n}"${n === f ? ' selected' : ''}>Floor ${n}${esc(fName(n))}${n <= best ? ' · cleared' : n === best + 1 ? ' · next' : ''}</option>`).join('');
  return `<div class="dev-sk">
      <label class="dev-sk-row"><span>Rift</span><select class="dev-sk-sel" data-dev-lv="rift">${rOpts}</select></label>
      <label class="dev-sk-row"><span>Stage</span><select class="dev-sk-sel" data-dev-lv="stage">${sOpts}</select><small>Saved checkpoint${sealed ? ' (sealed: its replay checkpoint)' : ''}: stage ${ck + 1} of ${Rf.stages.length} · ${esc(Rf.stages[ck].name)}</small></label>
    </div>
    <div class="evo-actions">
      <button class="btn small primary" type="button" data-go="dev-lvplay">${ICON.play}Play stage ${i + 1}</button>
      <button class="btn small" type="button" data-go="dev-lvcheck"${i === ck ? ' disabled' : ''}>Set checkpoint here</button>
      ${G ? `<button class="btn small" type="button" data-go="dev-lvgate">${ICON.door}Gate: ${esc(P.gate.name)}</button>` : ''}
    </div>
    <div class="dev-sk"><label class="dev-sk-row"><span>Tower floor</span><select class="dev-sk-sel" data-dev-lv="floor">${fOpts}</select><small>Best cleared: floor ${best} of ${top}</small></label></div>
    <div class="evo-actions"><button class="btn small primary" type="button" data-go="dev-lvfloor">${ICON.play}Play floor ${f}</button></div>`;
}
function devLvBind() { if (sheetKind !== 'dev') return; sheetEl.querySelectorAll('select[data-dev-lv]').forEach(el => el.addEventListener('change', () => devLvPick(el.dataset.devLv, el.value))); }
function devLvRender() { const box = sheetKind === 'dev' && sheetEl.querySelector('#devLv'); if (!box) return; box.innerHTML = devLevelBody(); devLvBind(); }
function devLvPick(k, v) {
  if (!st) return;
  if (k === 'rift' && RIFT_BY_ID[v]) devLv.rift = v;
  else if (k === 'stage') { const C = devLvCur(); if (C) devLv.stages[C.P.id] = Math.max(0, Math.min(C.Rf.stages.length - 1, +v || 0)); }
  else if (k === 'floor') devLv.floor = +v || 1;
  sfx.boop(); devLvRender();
}
function devLvAction(k) {
  const C = devLvCur();
  if (k === 'lvcheck') {
    if (!C) return; const { P, Rf, i } = C, RS = riftState();
    if (riftSealed(P.id)) { const RP = RS.replay || (RS.replay = {}); if (i) RP[P.id] = i; else delete RP[P.id]; } else RS.prog[P.id] = i;
    saveSoon(); sfx.pop(); toast(`${Rf.name}: checkpoint set to stage ${i + 1} · ${Rf.stages[i].name}`);
    devLvRender(); if (mapOpen) renderMapTab(); return;
  }
  const go = (kind, id, fn) => {
    closeSheet(); if (arc.open) closeArcade(true);
    if (id) riftSel = id;
    if (!mapOpen) openMap(); setMapTab(kind === 'tower' ? 'dungeon' : 'rift', true);
    devRun = { k: kind, id };
    try { fn(); } finally { if (!arc.open) devRun = null; }   // (refused: no pass left behind)
  };
  if (k === 'lvplay' && C) { const id = C.P.id, i = C.i; go('rift', id, () => startRift(id, i)); }
  else if (k === 'lvgate' && C && RIFT_GATES[C.P.id]) { const id = C.P.id; go('gate', id, () => startGate(id)); }
  else if (k === 'lvfloor') { const n = devLv.floor || 1; go('tower', null, () => startDungeon(n)); }
}

/* v591 AR: the wearable armour test (03b2): on a test profile, the Ring slot becomes Armour (any worn ring goes back to
   the bag, kept as it was; a copy of the save is kept first) and the three test pieces are given once; then their rank
   can be switched through every accessory rank (the same three pieces, never new copies) */
function devArmourHTML() {
  // v596 AW: Armour is every profile's slot now; this gives the three v591 test pieces (once a profile, as before) and switches
  // their rank; the gallery (this session only, never saved) shows all seventy outfits (v601) to try on; the part switches hide a cap
  // or the chest on every pet drawn, for checking each part alone (also this session only)
  const dev = (st.arms || []).filter(a => a.dev), r = dev.length ? dev[0].r : ARM_SAMPLE_R, H = ARM30_HIDE, NW = ARMW_IDS.size;   // (v601: 70)
  return `<h3 class="sec">Armour</h3>
    <div class="setting"><div><span>Test pieces</span><p class="note"><b>Developer only.</b> ${st.armGiven ? `${dev.length ? 'The three test pieces (Aegis, Seraph, Astraea) are in the armour bag: wear them from Pets &amp; Team &gt; Accessories &gt; Armour.' : 'The test pieces were given once already.'}` : 'Gives the three v591 test pieces (Aegis, Seraph, Astraea) once to this profile.'}</p></div>${st.armGiven ? '' : '<button class="btn small" type="button" data-go="dev-armon">Give test pieces</button>'}</div>
    ${dev.length ? `<p class="note">Test pieces' rank (accessory ranks): now <b>${ACC_R[r].name}</b>.</p><div class="evo-actions">${ACC_R.map((R, i) => `<button class="btn small${i === r ? ' primary' : ''}" type="button" data-go="dev-armrank" data-r="${i}" style="--rc:${R.c}"${i === r ? ' aria-pressed="true"' : ''}>${R.name}</button>`).join('')}</div>` : ''}
    <div class="setting"><div><span>All ${NW} outfits</span><p class="note"><b>Developer only.</b> ${(() => { const own = new Set((st.arms || []).filter(a => !armIsSp(a)).map(a => a.d)), miss = [...ARMW_IDS].filter(id => !own.has(id)).length;
      return miss ? `Puts one real copy of each of the ${NW} wraparound outfits you do not own yet (${miss} now) into your armour bag, at the outfit's own rank, to wear on any pet. They fit on top of the bag's ${ARM_BAG}; nothing else changes.` : `You own all ${NW} outfits: wear them from Pets &amp; Team &gt; Accessories &gt; Armour.`; })()}</p></div><button class="btn small" type="button" data-go="dev-armall">Add all ${NW} outfits to my bag</button></div>
    <div class="setting"><div><span>Armour gallery</span><p class="note"><b>Developer only.</b> ${ARM_DEV ? `On for this session: Accessories &gt; Armour shows all ${NW} outfits to try on any pet. Nothing is given or saved.` : `Shows all ${NW} wraparound outfits in the Armour tab to try on any pet, for this session only. Nothing is given or saved.`}</p></div><button class="btn small${ARM_DEV ? ' primary' : ''}" type="button" data-go="dev-armdev" aria-pressed="${ARM_DEV}">${ARM_DEV ? 'On' : 'Off'}</button></div>
    ${ARM_DEV ? `<p class="note">Hide one part on every pet (this session):</p><div class="evo-actions">${['left', 'chest', 'right'].map(k => `<button class="btn small${H[k] ? ' primary' : ''}" type="button" data-go="dev-armhide" data-k="${k}" aria-pressed="${H[k]}">${k === 'chest' ? 'Chest' : k === 'left' ? 'Left cap' : 'Right cap'}: ${H[k] ? 'hidden' : 'shown'}</button>`).join('')}</div>` : ''}`;
}

/* v604 AK: Developer tools > Weapons: "Add all ten Anklets to my weapon bag" (03c wepGiveAnklets: only on tap, owned designs skipped,
   through the bag's own rules, saved) */
function devWeaponsHTML() {
  const defs = WEP_DEFS.filter(d => d.f === 'an'), own = new Set((st.weps || []).concat(st.wepOwed || []).map(w => w.d)), miss = defs.filter(d => !own.has(d.id)).length;
  return `<h3 class="sec">Weapons</h3>
    <div class="setting"><div><span>All ${defs.length} Anklets</span><p class="note"><b>Developer only.</b> ${miss ? `Puts one new copy of each of the ${defs.length} Anklet sets you do not own yet (${miss} now) into your weapon bag (+0, a random mark), to equip on any pet. Nothing else changes.` : `You own all ${defs.length} Anklets: equip them from Pets &amp; Team &gt; Weapon.`}</p></div><button class="btn small" type="button" data-go="dev-ankall">Add all ${defs.length} Anklets to my bag</button></div>`;
}

/* v593 HG: the headgear gallery (03b3): for this session only (never saved), the Headgears tab shows all 32 designs to try on
   any pet in the preview; nothing is given, worn or saved, and no one's bag is touched.
   v603 HG2: all 72 (with Headgears II's forty), and "Add all 72 headgears to my bag" (03b3b hgGiveAll: only on tap, owned
   designs skipped, the copies on top of the bag's size, saved) */
function devHeadgearHTML() {
  const N = HG_ALL.length, own = new Set((st.accs || []).filter(a => hgIs(a) && !a.sp && !hgUnknown(a)).map(a => hgDesignId(a))), miss = HG_ALL.filter(D => !own.has(D.id)).length;
  return `<h3 class="sec">Headgears</h3>
    <div class="setting"><div><span>All ${N} headgears</span><p class="note"><b>Developer only.</b> ${miss ? `Puts one real copy of each of the ${N} headgears you do not own yet (${miss} now) into your accessory bag, at the design's own rank, to wear on any pet. They fit on top of the bag's ${ACC_BAG}; nothing else changes.` : `You own all ${N} headgears: wear them from Pets &amp; Team &gt; Accessories &gt; Headgears.`}</p></div><button class="btn small" type="button" data-go="dev-hgall">Add all ${N} headgears to my bag</button></div>
    <div class="setting"><div><span>Headgear gallery</span><p class="note"><b>Developer only.</b> ${HG_DEV ? `On for this session: Pets &amp; Team &gt; Accessories &gt; Headgears shows all ${N} designs (the original 32 and Headgears II's ${N - HG_ITEMS.length}) to try on any pet. Nothing is given or saved.` : `Shows all ${N} designs in the Headgears tab to try on any pet, for this session only. Nothing is given or saved.`}</p></div><button class="btn small${HG_DEV ? ' primary' : ''}" type="button" data-go="dev-hgdev" aria-pressed="${HG_DEV}">${HG_DEV ? 'On' : 'Off'}</button></div>`;
}
