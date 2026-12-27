/* ---------- the townsfolk's emote bubbles, and the world map ----------
   v480 MG: the old canvas village (Pocket Town, no longer drawn since Cocopets Town (24-hub-layout, 24a-hub-core) became the
   game's main screen) is gone with the six mini-games whose buildings and stage lists it held. What the rest of the game
   still uses stays here: the emote bubbles (the hub, the Tower's Animas, the team stage) and the world map below. */
const TOWN_EMOTES = ['heart', 'note', 'star', 'zzz', 'bang'];
const TOWN_STICK_R = 48;   // the on-screen move stick's radius (the hub's, 24a)
function drawEmote(c, x, y, em) {
  const u = 1 - em.t / 1.6, rise = Math.min(1, u * 4) * 10, a = em.t < 0.4 ? em.t / 0.4 : 1; c.save(); c.globalAlpha = a; c.translate(x, y - rise); c.fillStyle = '#FFFDF8'; c.strokeStyle = '#2B2433'; c.lineWidth = 2.5; GFX.rr(c, -16, -30, 32, 30, 10); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-5, 0); c.lineTo(0, 7); c.lineTo(5, 0); c.fill(); c.translate(0, -15); c.scale(1 + 0.08 * Math.sin(em.t * 14), 1 + 0.08 * Math.sin(em.t * 14));
  if (em.kind === 'heart') { c.fillStyle = '#FF6F59'; c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-12, -2, -8, -12, 0, -5); c.bezierCurveTo(8, -12, 12, -2, 0, 8); c.fill(); }
  else if (em.kind === 'note') { c.fillStyle = '#4FA8F0'; c.beginPath(); c.ellipse(-3, 6, 5, 3.5, -0.4, 0, 6.283); c.fill(); c.fillRect(1, -9, 2.5, 15); c.beginPath(); c.moveTo(1, -9); c.quadraticCurveTo(8, -8, 9, -2); c.lineTo(9, 1); c.quadraticCurveTo(8, -5, 3.5, -5); c.fill(); }
  else if (em.kind === 'star') { c.fillStyle = '#FFD447'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 9, aa = -Math.PI / 2 + i * Math.PI / 5; i ? c.lineTo(Math.cos(aa) * r, Math.sin(aa) * r) : c.moveTo(Math.cos(aa) * r, Math.sin(aa) * r); } c.closePath(); c.fill(); }
  else if (em.kind === 'zzz') { c.fillStyle = '#8C7BE0'; c.font = '800 12px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('z', -5, 6); c.font = '800 9px system-ui, sans-serif'; c.fillText('z', 4, -1); c.font = '800 7px system-ui, sans-serif'; c.fillText('z', 9, -7); }
  else { c.fillStyle = '#FF9F43'; c.font = '800 18px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('!', 0, 7); }
  c.restore();
}

/* ---------- the world map: the Adventure hub ----------
   The chart of Gaia is far larger than the screen: it is panned by dragging, zoomed by pinching or the wheel, and every
   destination on it is a button (the town, the Tower, the twelve rifts, their twelve Anima gates, the Great Rift and
   the places on the roads). Tapping a destination opens its card at the foot of the screen: a dungeon's name, level,
   state and Enter; a gate's constellation, Anima, prerequisite, activity and duration. A filter row shows every
   destination, the dungeons or the gates; the Rifts tab is the same information as a list. */
const WV = { x: 0, y: 0, s: 0.62, filter: 'all', sel: null, init: false };
function worldData() { const best = st.dun.best || 0, RS = riftState(), open = {}; for (const r of RIFT_PLAN) open[r.id] = riftOpen(r.id) ? 1 : 0; return { best, pets: 1 + st.others.length, seals: RS.seals, gates: RS.gates, open, rlyeh: RS.rlyeh ? 1 : 0 }; }
function renderWorld() {
  if (!mapOpen || !st) return;
  { const w = typeof HD !== 'undefined' && HD.rest ? HD.rest() : 0; if (w > 0) { clearTimeout(renderWorld.t); mapInner.innerHTML = ''; renderWorld.t = setTimeout(() => { if (mapOpen && mapTab === 'world') renderWorld(); }, w + 20); return; } }   /* v656 */
  $('#mapEnergy b').textContent = Math.round(st.energy) + '%';
  const data = worldData(), cv = WorldMap.bake(data), P = WorldMap.PLACES, best = data.best;
  const spot = (cls, wm, id, x, y, inner, aria) => `<button class="wm-spot ${cls}" type="button" data-wm="${wm}"${id ? ` data-id="${id}"` : ''} style="left:${x}px;top:${y}px" aria-label="${esc(aria)}">${inner}</button>`;
  const spots = [spot('wm-town', 'town', '', P.town.x, P.town.y - 10, `<span class="wm-petwrap">${petSVG(curForm(), { frame: 'fit' })}</span>`, 'Pocket Town: shops, farms and townsfolk'), spot('wm-tower', 'tower', '', P.tower.x, P.tower.y - 20, '<span class="wm-ring"></span>', `The Tower of Oblivion, best floor ${best}`)];
  for (const r of RIFT_PLAN) { const o = riftOpen(r.id), sd = riftSealed(r.id); if (r.final) { if (!o) continue; spots.push(spot('wm-rift wm-final', 'rift', r.id, P.rifts.rlyeh.x, P.rifts.rlyeh.y - 10, '<span class="wm-hit"></span>', r.name)); continue; }
    spots.push(spot(`wm-rift${sd ? ' sealed' : o ? ' open' : ' locked'}`, 'rift', r.id, P.rifts[r.id].x, P.rifts[r.id].y - 24, '<span class="wm-hit"></span>', `${r.name}: ${sd ? 'sealed' : o ? `rift ${r.n}, level ${r.lvl}` : 'locked'}`));
    if (!r.gate) continue;   /* (v386: Rift 0 has no constellation gate) */
    spots.push(spot(`wm-gate${gateDone(r.id) ? ' done' : gateOpen(r.id) ? ' open' : ' locked'}`, 'gate', r.id, P.gates[r.id].x, P.gates[r.id].y - 18, '<span class="wm-hit"></span>', `${r.gate.name}: ${gateDone(r.id) ? 'Anima unlocked' : gateOpen(r.id) ? 'trial available' : 'locked'}`)); }
  spots.push(spot('wm-great', 'great', '', P.great.x, P.great.y, '<span class="wm-hit"></span>', data.rlyeh ? "R'lyeh Above the World" : 'The Great Rift'));
  P.extras.forEach((e, i) => spots.push(spot('wm-extra', 'extra', String(i), e.x, e.y - 8, '<span class="wm-hit"></span>', e.name)));
  spots.push(spot('wm-forest', 'forest', '', P.forest.x, P.forest.y - 22, '<span class="wm-hit"></span>', 'Ancient Forest: a wild region to roam, free to enter'));   /* v630 AF-stage */
  mapInner.style.width = ''; mapInner.style.height = '';
  mapInner.innerHTML = `<div class="world-view" id="worldView" data-filter="${WV.filter}"><div class="world-pan" id="worldPan" style="width:${WorldMap.W}px;height:${WorldMap.H}px"><div class="world-canvas" id="worldCanvas"></div>${spots.join('')}</div>
    <div class="world-tools"><div class="wt-filters" role="group" aria-label="Show">${[['all', 'All'], ['rift', 'Dungeons'], ['gate', 'Anima gates']].map(([k, t]) => `<button class="wt-chip${WV.filter === k ? ' on' : ''}" type="button" data-wfilter="${k}">${t}</button>`).join('')}<button class="wt-chip" type="button" data-wm="list">List</button></div>
    <div class="wt-zoom"><button type="button" data-wzoom="-1" aria-label="Zoom out">−</button><button type="button" data-wzoom="1" aria-label="Zoom in">+</button></div></div></div>`;
  const holder = $('#worldCanvas'); cv.style.width = WorldMap.W + 'px'; cv.style.height = WorldMap.H + 'px'; cv.style.display = 'block'; holder.appendChild(cv);
  worldPanInit(); mapCard.hidden = true; if (WV.sel) worldCard(WV.sel.wm, WV.sel.id, true);
}
/* panning and zooming the chart */
function worldPanInit() {
  const view = $('#worldView'), pan = $('#worldPan'); if (!view) return;
  const vw = () => view.clientWidth || 390, vh = () => view.clientHeight || 600;
  const clampV = () => { const minS = Math.max(0.28, Math.min(vw() / WorldMap.W, vh() / WorldMap.H) * 0.9); WV.s = Math.max(minS, Math.min(1.6, WV.s)); const w = WorldMap.W * WV.s, h = WorldMap.H * WV.s; WV.x = w <= vw() ? (vw() - w) / 2 : Math.max(vw() - w, Math.min(0, WV.x)); WV.y = h <= vh() ? (vh() - h) / 2 : Math.max(vh() - h, Math.min(0, WV.y)); };
  const apply = () => { clampV(); pan.style.transform = `translate(${WV.x}px,${WV.y}px) scale(${WV.s})`; };
  const centreOn = (x, y) => { WV.x = vw() / 2 - x * WV.s; WV.y = vh() / 2 - y * WV.s; apply(); };
  if (!WV.init) { WV.init = true; WV.s = Math.max(0.5, Math.min(0.8, vw() / 620)); const P = WorldMap.PLACES, cur = RIFT_PLAN.find(r => !r.final && riftOpen(r.id) && !riftSealed(r.id)); const at = cur ? P.rifts[cur.id] : P.town; centreOn(at.x, at.y); } else apply();
  const zoomAt = (k, cx, cy) => { const s0 = WV.s; WV.s = Math.max(0.28, Math.min(1.6, WV.s * k)); const r = WV.s / s0; WV.x = cx - (cx - WV.x) * r; WV.y = cy - (cy - WV.y) * r; apply(); };
  const ptrs = new Map(); let drag = null, pinch = null, moved = 0;
  view.addEventListener('pointerdown', e => { if (e.target.closest('.world-tools')) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 1) { drag = { x: e.clientX, y: e.clientY, px: WV.x, py: WV.y }; moved = 0; } else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: WV.s, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, px: WV.x, py: WV.y }; drag = null; } });
  view.addEventListener('pointermove', e => { if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size >= 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), rect = view.getBoundingClientRect(), cx = (a.x + b.x) / 2 - rect.left, cy = (a.y + b.y) / 2 - rect.top; const s1 = Math.max(0.28, Math.min(1.6, pinch.s * d / Math.max(10, pinch.d))), r = s1 / pinch.s; WV.s = s1; WV.x = cx - (pinch.cx - rect.left - pinch.px) * r; WV.y = cy - (pinch.cy - rect.top - pinch.py) * r; moved = 99; apply(); return; }
    // (the pointer is held by the chart only once it is really dragging: held from the first press, a mouse's click would
    // be sent to the chart itself rather than to the place under it, and no place could be clicked)
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved = Math.max(moved, Math.abs(dx) + Math.abs(dy)); if (moved > 8 && !drag.held) { drag.held = true; try { view.setPointerCapture(e.pointerId); } catch (_) {} } WV.x = drag.px + dx; WV.y = drag.py + dy; apply(); } });
  const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) drag = null; };
  view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
  view.addEventListener('click', e => { if (moved > 8) { e.stopPropagation(); e.preventDefault(); moved = 0; } }, true);
  view.addEventListener('wheel', e => { e.preventDefault(); const rect = view.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - rect.left, e.clientY - rect.top); }, { passive: false });
  view.addEventListener('click', e => { const z = e.target.closest('[data-wzoom]'); if (z) { zoomAt(z.dataset.wzoom === '1' ? 1.3 : 1 / 1.3, vw() / 2, vh() / 2); return; } const f = e.target.closest('[data-wfilter]'); if (f) { WV.filter = f.dataset.wfilter; view.dataset.filter = WV.filter; $$('.wt-chip', view).forEach(b => b.classList.toggle('on', b.dataset.wfilter === WV.filter)); } });
  WV.centreOn = centreOn;
}
/* the destination cards */
function worldCard(wm, id, quiet) {
  const P = WorldMap.PLACES; WV.sel = { wm, id }; $$('.wm-spot', mapInner).forEach(b => { b.classList.toggle('sel', b.dataset.wm === wm && (b.dataset.id || '') === (id || '')); b.classList.toggle('pair', (wm === 'rift' && b.dataset.wm === 'gate' && b.dataset.id === id) || (wm === 'gate' && b.dataset.wm === 'rift' && b.dataset.id === id)); });
  let html = '';
  if (wm === 'rift') { const r = RIFT_PLAN.find(q => q.id === id), o = riftOpen(id), sd = riftSealed(id), built = riftBuilt(id), prog = riftState().prog[id] || 0, prev = RIFT_PLAN[r.n - 2];
    html = `<div class="mc-head"><div><p class="eyebrow">${r.final ? 'The sky wound' : r.zero ? `The first rift · ${esc(r.region)}` : `Rift ${r.n} · ${esc(r.region)}`} · level ${r.lvl}</p><h2>${esc(r.name)}</h2></div><span class="mc-state ${sd ? 'done' : o ? 'open' : 'lock'}">${sd ? 'Sealed' : o ? (prog ? `Stage ${prog + 1}` : 'Open') : 'Locked'}</span></div>
      <p class="mc-text">${sd ? (r.zero ? `Its ${esc(r.sigil)} Sigil holds the volcano's heart quiet.` : `Its ${esc(r.sigil)} Sigil holds the tear shut${r.gate ? `; the ${esc(r.gate.name)} is open beside it` : '' /* v484 XC: Rift 12 has no gate of its own */}.`) : o ? (built ? r.zero ? 'A rift inside an active volcano: three dungeons, three puzzle stages and three bosses, Fire Flan, the Bomb King and Ifrit. About twenty minutes.' : `${RIFT_BY_ID[r.id] && RIFT_BY_ID[r.id].mapNote ? esc(RIFT_BY_ID[r.id].mapNote) /* v484 XC: a rift's own shape (Rift 12: six stages) */ : 'Fourteen stages, three sections, three Super Fiend-class bosses.'} ${prog ? `You stopped at stage ${prog + 1}.` : ''}` : 'Not yet built in this version.') : riftLockText(r)}</p>
      <div class="mc-actions">${o && built ? `<button class="btn primary" type="button" data-wcard="enter" data-id="${id}">${sd ? 'Enter again' : prog ? 'Continue' : 'Enter'}</button>` : ''}<button class="btn" type="button" data-wcard="list" data-id="${id}">Details</button><button class="btn ghost" type="button" data-wcard="close">Close</button></div>`; }
  else if (wm === 'gate') { const r = RIFT_PLAN.find(q => q.id === id), A = ANIMAS[r.gate.anima], go = gateOpen(id), gd = gateDone(id), built = !!RIFT_GATES[id];
    html = `<div class="mc-head"><div><p class="eyebrow">${esc(A.sign)} gate · ${esc(A.name)}</p><h2>${esc(r.gate.name)}</h2></div><span class="mc-state ${gd ? 'done' : go ? 'open' : 'lock'}">${gd ? 'Anima unlocked' : go ? 'Trial available' : 'Locked'}</span></div>
      <p class="mc-text">${esc(r.gate.what)} · about ${esc(r.gate.mins)} minutes. ${gd ? `${esc(A.name)} answers your summons.` : go ? (built ? 'No combat: a trial for your pet.' : 'Not yet built in this version.') : `Clear ${esc(r.name)} to open it.`}</p>
      <div class="mc-actions">${go && built ? `<button class="btn primary" type="button" data-wcard="gate" data-id="${id}">${gd ? 'Replay the trial' : 'Begin the trial'}</button>` : ''}<button class="btn" type="button" data-wcard="list" data-id="${id}">Details</button><button class="btn ghost" type="button" data-wcard="close">Close</button></div>`; }
  else if (wm === 'great') { const n = sealCount(); html = `<div class="mc-head"><div><p class="eyebrow">The sky wound</p><h2>${riftState().rlyeh ? "R'lyeh Above the World" : 'The Great Rift'}</h2></div><span class="mc-state ${n >= 12 ? 'open' : 'lock'}">${n}/12 seals</span></div><p class="mc-text">${riftState().rlyeh ? 'The drowned city hangs over the world, tied to the twelve sigils by threads of gold.' : 'Twelve rifts have opened across Gaia. Seal them all and the wound will show what waits behind it.'}</p><div class="mc-actions"><button class="btn" type="button" data-wcard="list">The rifts</button><button class="btn ghost" type="button" data-wcard="close">Close</button></div>`; }
  /* v630 AF-stage: the Ancient Forest: free to enter from the start, nothing to unlock, no energy (30k startForest). A build that
     leaves the forest out (the Claude artifact) says so */
  else if (wm === 'forest') { const built = typeof startForest === 'function' && typeof AF !== 'undefined' && !!(AF.game && AF.game.ready && AF.game.ready()), n = built && AF.visit ? AF.visit.count : 0, camp = built && AF.camps ? AF.camps.last() : null;
    html = `<div class="mc-head"><div><p class="eyebrow">The south-west coast · free roam</p><h2>Ancient Forest</h2></div><span class="mc-state ${built ? 'open' : 'lock'}">${built ? 'Open' : 'Not in this version'}</span></div>
      <p class="mc-text">${built ? `A wild country from the shore to the crown of the great tree: twelve districts to wander, herds, ore and things that hunt. Nothing to clear, no energy needed; leave whenever you like.${n && camp ? ` You set out from the ${esc(camp.name)}.` : ''}` : 'The great tree over the shore. This version of the game does not carry the forest; the website does.'}</p>
      <div class="mc-actions">${built ? `<button class="btn primary" type="button" data-wcard="forest">${n ? 'Return' : 'Enter'}</button>` : ''}<button class="btn ghost" type="button" data-wcard="close">Close</button></div>`; }
  else if (wm === 'extra') { const e = P.extras[+id]; html = `<div class="mc-head"><div><p class="eyebrow">On the road</p><h2>${esc(e.name)}</h2></div></div><p class="mc-text">${esc(e.note)}. Nothing to do here but look.</p><div class="mc-actions"><button class="btn ghost" type="button" data-wcard="close">Close</button></div>`; }
  else { mapCard.hidden = true; return; }
  mapCard.innerHTML = html; mapCard.hidden = false; if (!quiet) sfx.boop();
}
mapInner.addEventListener('click', e => { const g = e.target.closest('[data-wm]'); if (!g) return; const wm = g.dataset.wm; if (wm === 'list') { setMapTab('rift'); return; } if (wm === 'town' || wm === 'tower') { sfx.unlock(); setMapTab(wm === 'tower' ? 'dungeon' : 'town'); return; } worldCard(wm, g.dataset.id); });
mapCard.addEventListener('click', e => { const b = e.target.closest('[data-wcard]'); if (!b) return; const k = b.dataset.wcard, id = b.dataset.id; if (k === 'close') { mapCard.hidden = true; WV.sel = null; $$('.wm-spot.sel,.wm-spot.pair', mapInner).forEach(x => x.classList.remove('sel', 'pair')); return; } if (k === 'list') { if (id) riftSel = id; setMapTab('rift'); return; } if (k === 'enter') { sfx.unlock(); startRift(id, riftState().prog[id] || 0); return; } if (k === 'gate') { sfx.unlock(); startGate(id); } if (k === 'forest' && typeof startForest === 'function') { sfx.unlock(); startForest(); } /* v630 AF-stage */ });
