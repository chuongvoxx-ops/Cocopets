/* ---------- (v561 WP) the weapons in the menus: the Weapon slot on Pets & Team, the bag, the Weapon Summon, the reveal, the
   Weaponsmith at the town workshop and its training preview ----------
   Menu art is 2D: a still picture of the 3D model (WEAPON_GL.snapshot) where WebGL is up, else a picture painted in 2D from the
   weapon's palette and family (wepPaint2D); the smith turns the 3D model live. Every action here goes through the bag's own rules
   (03c: wepEquip, wepLock, wepUpgrade, wepSalvage, wepSummon) and is saved at once. Clicks: data-wp="..." on any sheet. */
let wpFor = null, wpSel = null, wpFrom = null, wpArm = null, wpFilt = { f: '', s: 0, eq: 0, lk: 0 }, wpSmithSel = null, summonTab = 'eggs', wpTx = null;
const wpPet = () => (wpFor ? petByUid(wpFor) : st);
/* ---------------- 2D art ---------------- */
const WP_ART = {};
function wepPaint2D(def, S) {
  const key = def.id + '|' + S; if (WP_ART[key]) return WP_ART[key];
  if (typeof document === 'undefined') return '';
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'), L = def.look, f = def.f, k = S / 100;
  c.lineJoin = 'round'; c.lineCap = 'round';
  const ink = '#2B2433', glow = (x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
  if (def.s >= 5) glow(50 * k, 50 * k, 48 * k, L.l, 0.35);
  if (f === 'sa') {
    const R = 30 * k, X = 50 * k, Y = 52 * k, g = c.createRadialGradient(X - R * 0.35, Y - R * 0.4, R * 0.1, X, Y, R); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.25, L.e); g.addColorStop(1, L.b);
    c.fillStyle = g; c.strokeStyle = ink; c.lineWidth = 3 * k; c.beginPath(); c.arc(X, Y, R, 0, 7); c.fill(); c.stroke();
    c.strokeStyle = L.g; c.lineWidth = 4 * k; c.beginPath(); c.ellipse(X, Y, R * 1.32, R * 0.42, -0.35, 0, 7); c.stroke(); c.strokeStyle = ink; c.lineWidth = 1.2 * k; c.stroke();
    c.fillStyle = L.g; c.strokeStyle = ink; c.lineWidth = 2.5 * k; c.beginPath(); c.arc(X + R * 0.5, Y - R * 0.05, R * 0.34, 0, 7); c.fill(); c.stroke(); c.fillStyle = L.a; c.beginPath(); c.arc(X + R * 0.5, Y - R * 0.05, R * 0.22, 0, 7); c.fill();
    c.fillStyle = '#FFFFFF'; c.globalAlpha = 0.8; c.beginPath(); c.ellipse(X - R * 0.38, Y - R * 0.42, R * 0.22, R * 0.12, -0.6, 0, 7); c.fill(); c.globalAlpha = 1;
  } else {
    // a weapon on the diagonal: grip low left, tip high right
    const ax = Math.cos(-0.82), ay = Math.sin(-0.82), nx = -ay, ny = ax, P = (u, w) => [50 * k + ax * u * k + nx * w * k, 54 * k + ay * u * k + ny * w * k];
    const blades = f === 'dd' ? [[-9, L.b], [9, L.b2 || L.b]] : [[0, L.b]];
    blades.forEach(([off, col], bi) => {
      const len = f === 'cl' ? 64 : f === 'dd' ? 40 : f === 'sp' ? 40 : 58, wd = f === 'cl' ? 13 : f === 'dd' ? 7 : f === 'sp' ? 6 : 8, g0 = f === 'sp' ? 20 : f === 'cl' ? -28 : f === 'dd' ? -10 : -24;
      const sh = (u, w) => { const p = P(u, w + off); return f === 'dd' ? [p[0] - off * 0.6 * k, p[1] + off * 0.9 * k] : p; };
      if (f === 'sp') { const a = sh(-46, 0), b = sh(22, 0); c.strokeStyle = ink; c.lineWidth = 7 * k; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.strokeStyle = L.h; c.lineWidth = 4 * k; c.stroke(); const q = sh(-46, 0); c.fillStyle = L.g; c.beginPath(); c.arc(q[0], q[1], 4 * k, 0, 7); c.fill(); }
      else { const a = sh(g0 - 2, 0), b = sh(g0 + (f === 'cl' ? 30 : f === 'dd' ? 18 : 22), 0); c.strokeStyle = ink; c.lineWidth = 8 * k; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.strokeStyle = L.h; c.lineWidth = 5 * k; c.stroke(); const q = sh(g0 - 4, 0); c.fillStyle = L.g; c.strokeStyle = ink; c.lineWidth = 2 * k; c.beginPath(); c.arc(q[0], q[1], 5 * k, 0, 7); c.fill(); c.stroke(); }
      const base = f === 'sp' ? 20 : f === 'cl' ? 2 : f === 'dd' ? 8 : -2, tip = base + len;
      c.fillStyle = col; c.strokeStyle = ink; c.lineWidth = 2.6 * k; c.beginPath();
      const p1 = sh(base, wd), p2 = sh(tip - wd * 1.6, wd * 0.9), p3 = sh(tip, 0), p4 = sh(tip - wd * 1.6, -wd * 0.9), p5 = sh(base, -wd);
      c.moveTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.lineTo(p3[0], p3[1]); c.lineTo(p4[0], p4[1]); c.lineTo(p5[0], p5[1]); c.closePath(); c.fill(); c.stroke();
      const e1 = sh(base + 2, 0), e2 = sh(tip - 2, 0); c.strokeStyle = L.e; c.globalAlpha = 0.75; c.lineWidth = 1.8 * k; c.beginPath(); c.moveTo(e1[0], e1[1]); c.lineTo(e2[0], e2[1]); c.stroke(); c.globalAlpha = 1;
      if (f !== 'sp') { const gw = f === 'cl' ? 22 : f === 'dd' ? 11 : 17, q1 = sh(base, gw), q2 = sh(base, -gw); c.strokeStyle = ink; c.lineWidth = 7 * k; c.beginPath(); c.moveTo(q1[0], q1[1]); c.lineTo(q2[0], q2[1]); c.stroke(); c.strokeStyle = L.g; c.lineWidth = 4.4 * k; c.stroke(); }
      else { const q1 = sh(20, 7), q2 = sh(20, -7); c.strokeStyle = L.g; c.lineWidth = 4 * k; c.beginPath(); c.moveTo(q1[0], q1[1]); c.lineTo(q2[0], q2[1]); c.stroke(); }
      if (bi === 0) { const q = sh(base + len * 0.35, 0); c.fillStyle = L.a; c.strokeStyle = ink; c.lineWidth = 1.6 * k; c.beginPath(); c.arc(q[0], q[1], (f === 'cl' ? 5 : 3.2) * k, 0, 7); c.fill(); c.stroke(); }
    });
  }
  if (def.s >= 6) { c.globalCompositeOperation = 'lighter'; glow(72 * k, 26 * k, 14 * k, '#FFFFFF', 0.8); c.globalCompositeOperation = 'source-over'; }
  try { return (WP_ART[key] = cv.toDataURL('image/png')); } catch (e) { return ''; }
}
/* (v562 WP) the menu picture: the user's concept art for this weapon (03d WEP_ART), else the 2D painting */
function wepArtSrc(def, S) { if (def.f === 'an' && typeof ANKLETS_RT !== 'undefined') return ANKLETS_RT.iconURL(def.id);   /* (v604 AK: the kit's ring art, assets/anklets/icon-ANxx.webp) */ return (typeof WEP_ART !== 'undefined' && WEP_ART[def.id]) || wepPaint2D(def, S); }
const wepArtHTML = (def, S, cls) => `<img class="wp-art${cls ? ' ' + cls : ''}" src="${wepArtSrc(def, S)}" alt="" width="${S}" height="${S}" draggable="false" decoding="async">`;
const wepStars = s => `<span class="stars s${s} wp-stars" aria-label="${s} stars">${'★'.repeat(s)}</span>`;
/* ---------------- the Weapon slot (Pets & Team) ---------------- */
function wepRowHTML(p) {
  const w = wepOf(p), d = w && wepDef(w), amp = wepAmp(p), leg = p.wepLeg > 0 ? p.wepLeg : 0, fresh = (st.weps || []).filter(x => x.nw).length;
  const tile = d ? `<button class="aslot wp-slot s${d.s}" type="button" data-wp="bag" data-uid="${p.uid}" style="--rc:${WEP_STAR_COL[d.s]}" aria-label="Weapon: ${esc(d.name)} ${wepRankText(w)}"><span class="as-art">${wepArtHTML(d, 96)}</span><small>${esc(WEP_FAM[d.f].name)}</small><b>${esc(d.name)} ${wepRankText(w)}</b>${fresh ? `<i class="as-new">${fresh}</i>` : ''}</button>`
    : `<button class="aslot empty wp-slot" type="button" data-wp="bag" data-uid="${p.uid}" aria-label="Weapon: empty"><span class="as-art wp-ghost">${ICON.sword}</span><small>Weapon</small><b>${(st.weps || []).some(x => !wepOwner(x.u)) ? 'Tap to equip' : 'Empty'}</b>${fresh ? `<i class="as-new">${fresh}</i>` : ''}</button>`;
  const note = p.hero ? 'A weapon lends the Assassin its strength. The two daggers stay in hand.' : d ? `${esc(d.tn)}: ${esc(WEP_SHORT[d.id] || d.tt)}` : 'Weapons come from the Weapon Summon, main bosses (1 in 5) and every dungeon you clear. They float beside the pet in battle and follow its normal attack.';
  return `<div class="mb-top dp-acc-top"><h3 class="sec">Weapon</h3><span class="dp-acc-n"><b>${(st.weps || []).length}/${WEP_CFG.bag}</b> in the bag</span></div>
    <div class="wp-row">${tile}<div class="wp-row-copy"><p class="wp-amp"><b>+${wepPct(amp)}</b> attack amplification${leg && leg >= (w ? wepAmpOf(w) : 0) ? ` <span class="wp-leg">legacy minimum from its old Ring</span>` : ''}</p><p class="note">${note}</p></div></div>`;
}
/* ---------------- the bag ---------------- */
function openWeps(uid, from) { if (eqOpen('weapon', uid)) return;   /* v711 (21j) */ wpFor = uid && uid !== st.uid ? uid : null; wpFrom = from || null; wpSel = null; wpArm = null; openSheet('weps', ''); renderWeps(); }
const wepRank = w => { const d = wepDef(w); return (d ? d.s : 0) * 100 + (w.k | 0) * 5 + (wepOwner(w.u) ? 1 : 0); };
function wpSheet(html) { const top = sheetEl.scrollTop; sheetEl.innerHTML = `<div class="sheet-grab" aria-hidden="true"></div><button class="icon-btn sheet-close" type="button" data-sheet-close aria-label="Close">${ICON.close}</button>${html}`; sheetEl.scrollTop = top; }
function wepFiltered() {
  return (st.weps || []).filter(w => { const d = wepDef(w); if (!d) return false; if (wpFilt.f && d.f !== wpFilt.f) return false; if (wpFilt.s && d.s !== wpFilt.s) return false; if (wpFilt.eq === 1 && !wepOwner(w.u)) return false; if (wpFilt.eq === 2 && wepOwner(w.u)) return false; if (wpFilt.lk && !w.lk) return false; return true; }).sort((a, b) => wepRank(b) - wepRank(a));
}
function wepDetailHTML(w, P, o) {
  o = o || {}; const d = wepDef(w), F = WEP_FAM[d.f], who = wepOwner(w.u), M = WEP_MARKS[w.m], mine = who === P, armed = wpArm === w.u;
  // what equipping it would do: the pet's amplification and Power now and after (the legacy minimum applies: the greater, never both)
  let cmp = '';
  if (!mine && P) { const now = petCombat(P), keep = P.wep; P.wep = w.u; const then = petCombat(P); P.wep = keep;
    const a0 = wepAmp(P), a1 = Math.max(P.wepLeg || 0, wepAmpOf(w)), legNote = P.wepLeg > 0 && P.wepLeg >= wepAmpOf(w) ? `<li class="wp-legline">Its current bonus (+${wepPct(P.wepLeg)}) is higher, so amplification stays the same.</li>` : '';
    cmp = `<ul class="ad-cmp"><li><span>Amplification</span><b>+${wepPct(a0)}</b><i>→</i><b class="${a1 > a0 ? 'up' : a1 < a0 ? 'down' : ''}">+${wepPct(a1)}</b></li><li><span>Power</span><b>${fmtNum(Math.round(now.atk))}</b><i>→</i><b class="${then.atk > now.atk ? 'up' : then.atk < now.atk ? 'down' : ''}">${fmtNum(Math.round(then.atk))}</b></li>${legNote}</ul>`; }
  const acts = o.smith ? '' : `<div class="dp-row wp-acts">${mine ? `<button class="btn small" type="button" data-wp="off">Take off</button>` : `<button class="btn small primary" type="button" data-wp="eq" data-u="${w.u}">${who ? `Move to ${esc(P.name)}` : `Equip on ${esc(P.name)}`}</button>`}
      <button class="btn small" type="button" data-wp="lock" data-u="${w.u}" aria-pressed="${!!w.lk}">${ICON.lock}${w.lk ? 'Unlock' : 'Lock'}</button>
      <button class="btn small${armed ? ' danger' : ''}" type="button" data-wp="scrap" data-u="${w.u}"${w.lk || who ? ' aria-disabled="true"' : ''}>${armed ? `Tap again: salvage for ${fmtNum(wepSalvageValue(w))} coins` : 'Salvage'}</button></div>
    <p class="note">${w.lk ? 'Locked: it cannot be salvaged.' : who ? `${esc(who.name)} carries it: it cannot be salvaged.` : ''} Upgrade it at the Weaponsmith's forge in town.</p>`;
  return `<div class="acc-detail wp-detail s${d.s}" style="--rc:${WEP_STAR_COL[d.s]};--rd:${WEP_STAR_COL[d.s]}">
    <span class="ad-art">${wepArtHTML(d, 160, 'big')}</span>
    <div class="cd-copy"><p class="eyebrow">${wepStars(d.s)} ${esc(F.name)} · ${wepRankText(w)}${w.k >= WEP_CFG.maxRank ? ' (max)' : ''}</p><h3>${esc(d.name)}</h3>
      <p class="wp-model">${esc(d.model)}</p>
      <ul class="ad-lines">
        <li class="main">+${wepPct(wepAmpOf(w))} attack amplification</li>
        <li><b>${esc(d.tn)}</b>: ${esc(WEP_SHORT[d.id] || d.tt)}</li>${d.f === 'an' ? `<li class="wp-rhythm">${esc(F.rhythm)}</li>` : ''}
        <li><b>${esc(M.name)} mark</b>: ${esc(d.f === 'an' && M.an ? M.an : M.what)}</li>${who && !mine ? `<li class="wp-who">Carried by ${esc(who.name)}</li>` : ''}
      </ul>${cmp}</div></div>${acts}`;
}
function renderWeps() {
  if (sheetKind !== 'weps' || !st) return;
  const P = wpPet(), list = wepFiltered(), all = st.weps || [];
  const cur = wepOf(P), sel = (wpSel && all.find(w => w.u === wpSel)) || cur || list[0] || null;
  const chip = (k, v, label) => `<button class="chip${wpFilt[k] === v ? ' on' : ''}" type="button" data-wp="filt" data-k="${k}" data-v="${v}" aria-pressed="${wpFilt[k] === v}">${label}</button>`;
  const filters = `<div class="wp-filters">${chip('f', '', 'All')}${WEP_FAM_ORDER.map(f => chip('f', f, esc(WEP_FAM[f].many))).join('')}</div>
    <div class="wp-filters">${chip('s', 0, 'Any ★')}${[3, 4, 5, 6].map(s => chip('s', s, s + '★')).join('')}${chip('eq', 0, 'Any')}${chip('eq', 1, 'Equipped')}${chip('eq', 2, 'Free')}${chip('lk', 1, ICON.lock + 'Locked')}</div>`;
  const grid = list.length ? `<div class="wp-grid">${list.map(w => { const d = wepDef(w), who = wepOwner(w.u); return `<button class="wp-tile s${d.s}${sel && sel.u === w.u ? ' on' : ''}" type="button" data-wp="pick" data-u="${w.u}" style="--rc:${WEP_STAR_COL[d.s]}" aria-label="${esc(d.name)} ${wepRankText(w)}${who ? ', carried by ' + esc(who.name) : ''}">${wepArtHTML(d, 72)}<span class="wp-t-k">${wepRankText(w)}</span>${w.lk ? `<span class="wp-t-lock">${ICON.lock}</span>` : ''}${who ? `<span class="wp-t-who">${esc(who.name.slice(0, 1))}</span>` : ''}${w.nw ? '<i class="as-new">!</i>' : ''}${wepStars(d.s)}</button>`; }).join('')}</div>`
    : `<p class="note">${all.length ? 'No weapon matches these filters.' : 'No weapons yet. Try the Weapon Summon, or clear a dungeon: every clear brings one, and main bosses drop one 1 time in 5.'}</p>`;
  const pets = (typeof HERO !== 'undefined' && HERO ? HERO.gear() : []).concat([st], st.others || []).filter(p => p.hero || p === P || (typeof inParty === 'function' && inParty(p)));
  const who = pets.length > 1 ? `<div class="wp-filters wp-who">${pets.map(p => `<button class="chip${p === P ? ' on' : ''}" type="button" data-wp="who" data-uid="${p.uid}">${esc(p.name)}</button>`).join('')}</div>` : '';
  wpSheet(`<p class="eyebrow">Weapons${wpFrom === 'team' ? ' · Pets &amp; Team' : ''}</p><h2 class="title" id="sheetTitle">${esc(P.name)}'s weapon</h2>
    ${who}<p class="note">One weapon per pet: it floats beside the pet in battle and strikes with every normal attack. It also carries the pet's attack amplification (+${wepPct(wepAmp(P))} now). <b>${all.length}/${WEP_CFG.bag}</b> in the bag${(st.wepOwed || []).length ? `, ${st.wepOwed.length} waiting for room` : ''}.</p>
    ${sel ? wepDetailHTML(sel, P) : ''}${filters}${grid}
    <div class="evo-actions">${wpFrom === 'team' ? `<button class="btn" type="button" data-go="team" data-uid="${P.uid}">${ICON.back}Back to the team</button>` : ''}<button class="btn" type="button" data-wp="summon">${ICON.sparkle}Weapon Summon</button></div>`);
  if (sel && sel.nw) { sel.nw = 0; saveSoon(); }
}
/* ---------------- the Weapon Summon (a tab of the summon sheet, 22-gift) ---------------- */
function wepPityHTML() {
  const n = st.wpity || 0, left = Math.max(0, PITY_N - n);
  return `<div class="pity${left ? '' : ' ready'}"><div class="pity-top"><b>${left ? 'Six-star weapon guarantee' : 'Six-star weapon guaranteed!'}</b><span class="mono">${Math.min(n, PITY_N)}/${PITY_N}</span></div>
    <div class="pity-bar" role="progressbar" aria-label="10-weapon summons toward a guaranteed six-star" aria-valuemin="0" aria-valuemax="${PITY_N}" aria-valuenow="${Math.min(n, PITY_N)}"><i style="width:${Math.min(100, n / PITY_N * 100)}%"></i></div>
    <small>${left ? `${left} more 10-weapon summon${left === 1 ? '' : 's'} without a ${starsHTML(6)} and the one after brings a six-star weapon for certain.` : `Your next 10-weapon summon brings a ${starsHTML(6)} six-star weapon for certain.`} Separate from the eggs' guarantee.</small></div>`;
}
function wepOddsHTML() {
  const R = WEP_CFG.rates.summon, per = s => { const n = WEP_DEFS.filter(d => d.s === s).length; return Math.round(R[s - 3] / n * 1000) / 1000; };
  return `<details class="odds"><summary>Weapon rates and the full pool</summary>
    <table><thead><tr><th>Weapon</th><th>Chance per pull</th><th>Each item</th></tr></thead><tbody>${[3, 4, 5, 6].map(s => `<tr${s === 6 ? ' class="odds-gold"' : ''}><td>${starsHTML(s)} ${WEP_STAR_NAME[s]}</td><td>${R[s - 3]}%</td><td>${per(s)}%</td></tr>`).join('')}</tbody></table>
    <p>Every pull is one weapon: first its stars, then one of the six families at random, then one of that family's weapons of those stars, then a mark (Edge, Crown, Hunt or Titan, a quarter each). No rate-up, no rerolls, duplicates kept as separate weapons. After ${PITY_N} 10-weapon summons in a row with no six-star, the next 10-weapon summon always holds one; single pulls don't count toward it. <b>Six-star weapons come only from this summon.</b> Main bosses drop a weapon 1 time in 5 and every cleared dungeon gives one more (55% ★3, 35% ★4, 10% ★5).</p>
    ${WEP_FAM_ORDER.map(f => `<p class="wp-pool"><b>${esc(WEP_FAM[f].many)}</b>: ${WEP_DEFS.filter(d => d.f === f).map(d => `${d.s}★ ${esc(d.name)}`).join(' · ')}</p>`).join('')}</details>`;
}
function summonTabsHTML() { return `<div class="hub-tabs wp-sumtabs" role="tablist" aria-label="Summon"><button class="hub-tab" role="tab" type="button" data-wp="sumtab" data-t="eggs" aria-selected="${summonTab === 'eggs'}">${ICON.egg}Eggs</button><button class="hub-tab" role="tab" type="button" data-wp="sumtab" data-t="weapons" aria-selected="${summonTab === 'weapons'}">${ICON.sword}Weapons</button></div>`; }
function wepSummonSVG() { const D = WEP_DEFS.filter(d => d.s === 6); return `<div class="wp-hero">${[D[1], D[4], D[9], D[2]].map((d, i) => `<span class="wp-hero-i i${i}">${wepArtHTML(d, 84)}</span>`).join('')}<span class="wp-orbit"></span></div>`; }
function openWepSummon() {
  const cr = st.crystals || 0, room = wepRoom(), P = WEP_CFG.price, hist = (st.wpHist || []).slice(-12).reverse();
  openSheet('summon', `<p class="eyebrow">Summon</p><h2 class="title" id="sheetTitle">Weapon summon</h2>${summonTabsHTML()}
    <div class="gift-hero wp-gh">${wepSummonSVG()}</div>
    <p class="note">Spend crystals on weapons for your pets: six families, sixty weapons, from three to six stars. You have <b>${fmtNum(cr)}</b> crystals and room for <b>${room}</b> more weapon${room === 1 ? '' : 's'}.</p>
    <div class="packs egg-buy">
      <button class="pack" type="button" data-wp="wsum" data-n="10"${cr < P.ten || room < P.n ? ' aria-disabled="true"' : ''}>${ICON.sword}<b>10 weapons</b><span class="mono">${fmtNum(P.ten)} crystals</span></button>
      <button class="pack" type="button" data-wp="wsum" data-n="1"${cr < P.one || room < 1 ? ' aria-disabled="true"' : ''}>${ICON.sword}<b>1 weapon</b><span class="mono">${P.one} crystals</span></button>
    </div>
    ${wepPityHTML()}
    ${room < P.n ? `<p class="note"><b>The bag is nearly full.</b> Salvage weapons you don't need to make room (a 10-weapon summon needs ${P.n} free places).</p>` : ''}
    <div class="evo-actions"><button class="btn" type="button" data-go="crystals">${ICON.crystal}Get crystals</button><button class="btn" type="button" data-wp="bag">${ICON.sword}Your weapons</button></div>
    ${hist.length ? `<details class="odds"><summary>Your recent pulls</summary><p class="wp-pool">${hist.map(h => { const d = WEP_BY_ID[h.d]; return `${d.s}★ ${esc(d.name)} (${esc(WEP_MARKS[h.m].name)})`; }).join(' · ')}</p></details>` : ''}
    ${wepOddsHTML()}`);
}
function doWepSummon(n) {
  if (!st) return; const P = WEP_CFG.price;
  if (wepRoom() < (n >= P.n ? P.n : 1)) { toast(`The weapon bag needs ${n >= P.n ? P.n : 1} free place${n > 1 ? 's' : ''}: salvage some first.`, 3200); sfx.wrong(); return; }
  if ((st.crystals || 0) < (n >= P.n ? P.ten : P.one)) { openCrystalShop((n >= P.n ? P.ten : P.one) - (st.crystals || 0)); return; }
  const tx = 'w' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); if (wpTx === tx) return; wpTx = tx;
  const r = wepSummon(n, tx); if (!r.ok) { sfx.wrong(); toast(r.why === 'room' ? 'The weapon bag is full.' : 'Not enough crystals.', 2600); return; }
  closeSheet(); saveLocalNow(); updateHud();
  const items = r.list.map(w => ({ kind: 'weapon', w, stars: wepDef(w).s }));
  playGiftCeremony(items, { mode: 'summon', title: n > 1 ? 'Tap the orbits!' : 'Tap the orbit!', sub: r.sure ? `${n} weapons · a ★6 weapon is guaranteed!` : `${n} weapon${n > 1 ? 's' : ''} · 50% ★3 · 35% ★4 · 10% ★5 · 5% ★6`, box: wepSummonSVG() });
}
/* the reveal's tile for a weapon (22-gift giftTile) */
function wepGiftTile(it) { const d = wepDef(it.w); return { r: PET_STAR_R[d.s], html: `<span class="gw-item gw-wep s${d.s}">${wepArtHTML(d, 96)}${starsHTML(d.s)}<b>${esc(WEP_MARKS[it.w.m].name)}</b></span>`, sub: `${d.name} · ${d.tn}` }; }
/* ---------------- the Weaponsmith (the anvil by the town workshop) ---------------- */
let wpPrevRAF = 0;
function openSmith(u) { wpSmithSel = u || wpSmithSel; openSheet('wsmith', ''); renderSmith(); }
function renderSmith() {
  if (sheetKind !== 'wsmith' || !st) return;
  const all = (st.weps || []).slice().sort((a, b) => wepRank(b) - wepRank(a)), w = (wpSmithSel && all.find(x => x.u === wpSmithSel)) || all[0] || null;
  let body = '';
  if (!w) body = `<p class="note">No weapons to work on yet. The Weapon Summon, main bosses and cleared dungeons bring them.</p>`;
  else {
    const d = wepDef(w), who = wepOwner(w.u), N = wepNeedNext(w), cost = N ? N.coins : 0, max = (w.k | 0) >= WEP_CFG.maxRank, can = !!N && st.coins >= N.coins && (st.crystals || 0) >= N.crystals && Object.keys(N.mats).every(id => wepMatsHave(id) >= N.mats[id]), nxt = Object.assign({}, w, { k: Math.min(WEP_CFG.maxRank, (w.k | 0) + 1) });
    const tot0 = who ? wepAmp(who) : null, tot1 = who ? Math.max(who.wepLeg || 0, wepAmpOf(nxt)) : null;
    body = `<div class="wp-smith">
      <div class="wp-prev s${d.s}${w.k >= 5 ? ' lit' : ''}${w.k >= WEP_CFG.maxRank ? ' max' : ''}">${wepArtHTML(d, 224, 'wp-prev-art')}${wepStars(d.s)}<b class="wp-prev-k">${wepRankText(w)}</b></div>
      <div class="cd-copy"><p class="eyebrow">${esc(WEP_FAM[d.f].name)} · ${esc(WEP_MARKS[w.m].name)} mark</p><h3>${esc(d.name)} ${wepRankText(w)}</h3>
        <ul class="ad-cmp"><li><span>Amplification</span><b>+${wepPct(wepAmpOf(w))}</b>${max ? '' : `<i>→</i><b class="up">+${wepPct(wepAmpOf(nxt))}</b>`}</li>
          ${who ? `<li><span>${esc(who.name)}'s total</span><b>+${wepPct(tot0)}</b>${max ? '' : `<i>→</i><b class="${tot1 > tot0 ? 'up' : ''}">+${wepPct(tot1)}</b>`}</li>${who.wepLeg > 0 && who.wepLeg >= wepAmpOf(nxt) ? `<li class="wp-legline">${esc(who.name)}'s legacy minimum (+${wepPct(who.wepLeg)}) is still higher, so its total stays.</li>` : ''}` : '<li class="wp-legline">Nobody carries it: equip it on Pets &amp; Team.</li>'}</ul>
        ${max ? '<p class="wp-cost"><b>Maximum rank.</b> It is as strong as it gets: its inlay glows and its trail is refined.</p>' : `<p class="wp-cost">Next rank needs:</p><ul class="wp-need">
          <li class="${st.coins >= N.coins ? '' : 'short'}">${ICON.coin}<b>${fmtNum(N.coins)}</b><span>coins · you have ${fmtNum(st.coins)}</span></li>
          <li class="${(st.crystals || 0) >= N.crystals ? '' : 'short'}">${ICON.crystal}<b>${fmtNum(N.crystals)}</b><span>crystals · you have ${fmtNum(st.crystals || 0)}</span></li>
          ${Object.keys(N.mats).map(id => `<li class="${wepMatsHave(id) >= N.mats[id] ? '' : 'short'}${WEP_MAT[id].t >= 4 ? ' rare' : ''}">${wepMatSVG(id, 22)}<b>${N.mats[id]}</b><span>${esc(WEP_MAT[id].name)} · you have ${wepMatsHave(id)}</span></li>`).join('')}</ul>`}
        <div class="dp-row">${max ? '' : `<button class="btn primary" type="button" data-wp="up" data-u="${w.u}"${can ? '' : ' aria-disabled="true"'}>${ICON.up || ''}Upgrade to ${wepRankText(nxt)}</button>`}<button class="btn" type="button" data-wp="train" data-u="${w.u}">${ICON.sword}Training preview</button></div>
        <p class="note">Upgrades always succeed and keep the weapon, its mark, its signature and its stars. +5 lights its inlay; +10 refines its trail. Stones and rare ingredients drop from monsters, mini bosses and bosses: the deeper the floor, the rarer (the rarest only from bosses).</p></div></div>`;
  }
  const list = all.length ? `<div class="wp-grid">${all.map(x => { const d = wepDef(x); return `<button class="wp-tile s${d.s}${w && w.u === x.u ? ' on' : ''}" type="button" data-wp="spick" data-u="${x.u}" style="--rc:${WEP_STAR_COL[d.s]}">${wepArtHTML(d, 72)}<span class="wp-t-k">${wepRankText(x)}</span>${wepOwner(x.u) ? `<span class="wp-t-who">${esc(wepOwner(x.u).name.slice(0, 1))}</span>` : ''}${wepStars(d.s)}</button>`; }).join('')}</div>` : '';
  wpSheet(`<p class="eyebrow">Town workshop</p><h2 class="title" id="sheetTitle">Weaponsmith</h2>
    <div class="shop-wallet"><span>${ICON.coin}${fmtNum(st.coins)}</span><span>${ICON.crystal}${fmtNum(st.crystals || 0)}</span></div>
    <div class="wp-pouch" aria-label="Smith materials">${WEP_MATS.map(m => `<span class="${wepMatsHave(m.id) ? '' : 'none'}" title="${esc(m.name)}">${wepMatSVG(m.id, 20)}<b>${wepMatsHave(m.id)}</b><i>${esc(m.short)}</i></span>`).join('')}</div>${body}${list}`);
  wepPrevStart();
}
function wepPrevStart() { cancelAnimationFrame(wpPrevRAF); }
function wepDoUpgrade(u) {
  const r = wepUpgrade(u);
  if (!r.ok) { sfx.wrong(); toast(r.why === 'coins' ? `Not enough coins: ${fmtNum(r.need)} needed.` : r.why === 'crystals' ? `Not enough crystals: ${fmtNum(r.need)} needed.` : r.why === 'mats' ? `Not enough ${r.ids.map(id => WEP_MAT[id].name).join(' or ')}. Monsters, mini bosses and bosses drop them.` : r.why === 'max' ? 'Already at the maximum rank.' : 'That weapon is gone.', 2600); renderSmith(); return; }
  sfx.sparkle(); try { sfx.chime(1568, 0.5); } catch (e) {} saveLocalNow(); updateHud();
  const w = (st.weps || []).find(x => x.u === u); toast(`${wepName(w)} is now ${wepRankText(w)}${w.k === 5 ? ': its inlay lights up' : w.k >= WEP_CFG.maxRank ? ': maximum rank, its trail refined' : ''}`, 2800);
  renderSmith();
}
/* ---------------- the training preview: a full chain against a dummy or a group, the damage split ---------------- */
let wpTrain = null;
function openTraining(u) { const w = (st.weps || []).find(x => x.u === u); if (!w) return; cancelAnimationFrame(wpPrevRAF); wpTrain = { u, group: wpTrain ? wpTrain.group : false }; openSheet('wtrain', ''); renderTraining(); }
function renderTraining() {
  if (sheetKind !== 'wtrain' || !wpTrain) return;
  const w = (st.weps || []).find(x => x.u === wpTrain.u); if (!w) { closeSheet(); return; } const d = wepDef(w), who = wepOwner(w.u) || st;
  wpSheet(`<p class="eyebrow">Weaponsmith · training ground</p><h2 class="title" id="sheetTitle">${esc(d.name)} ${wepRankText(w)}</h2>
    <p class="note">${esc(who.name)} attacks ${wpTrain.group ? 'a group of dummies' : 'one dummy'} eight times: watch a full chain${d.f === 'cl' ? ' (four heavy swings)' : ''}. Practice only: nothing here touches the town.</p>
    <div class="wp-train"><canvas class="wp-train-cv" width="360" height="260" aria-label="Training preview"></canvas></div>
    <div class="dp-row"><button class="btn small${wpTrain.group ? '' : ' primary'}" type="button" data-wp="tgroup" data-v="0">One dummy</button><button class="btn small${wpTrain.group ? ' primary' : ''}" type="button" data-wp="tgroup" data-v="1">A group</button><button class="btn small" type="button" data-wp="train" data-u="${w.u}">Again</button><button class="btn small" type="button" data-wp="smith" data-u="${w.u}">${ICON.back}Weaponsmith</button></div>
    <ul class="ad-cmp wp-split"><li><span>Pet's own attacks</span><b data-wpt="pet">0</b></li><li><span>Weapon strikes</span><b data-wpt="wep">0</b></li><li><span>Signature (${esc(d.tn)})</span><b data-wpt="trait">0</b></li></ul>`);
  wepTrainRun(sheetEl.querySelector('.wp-train-cv'), w, who, wpTrain.group);
}
/* the practice run: the battle's own weapon runtime (20b5) against dummies on a small canvas, with a stand-in for the pet's shots */
function wepTrainRun(cv, w, P, group) {
  if (!cv || typeof DunWeapon === 'undefined') return;
  const c = cv.getContext('2d'), W = cv.width, H = cv.height, TS = 34, K = petKit(P), ST = petCombat(P), d = wepDef(w);
  const me = { x: 3, y: 4, ax: 1, ay: 0, face: 1, dead: false, r: 0.3 }, g = { t: 0, won: false };
  const mons = (group ? [[7.2, 4], [7.8, 3.2], [7.6, 4.9], [8.6, 4.1]] : [[7.4, 4]]).map(([x, y], i) => ({ x, y, r: 0.38, hp: 1e9, maxhp: 1e9, dummy: 1, i, flash: 0 }));
  const sum = { pet: 0, wep: 0, trait: 0 }, el = K.kit.normal.el, col = (ELEMENTS[el] || ELEMENTS.spark).color, cam = { x: 5.6, y: 4 }, shots = [];
  const Hh = { me, g, mons, pet: () => P, los: () => true, solidAt: () => false, part: () => {}, ring: () => {}, sparks: () => {}, text: () => {}, shake: () => {}, sfx, vehOn: () => false, fd: () => null, shotSpeed: () => 11 * (K.AB.speed || 1), elCol: () => col,
    hitMon: (m, dmg, o) => { m.flash = 0.12; if (o && o.src === 'weapon') { /* (the runtime splits weapon and signature itself) */ } return dmg; }, sx: x => (x - cam.x) * TS + W / 2, sy: y => (y - cam.y) * TS + H / 2, Tz: () => TS, size: () => 1.0 };
  let Qt = null; Hh.gq = () => Qt; Hh.wep = () => w; const R = DunWeapon.create(Hh); R.equipFrom(P);
  // the pet's own normal: its total (all its projectiles) and the representative projectile S x (1 + A)
  const base = ST.atk * (K.kit.normal.mult || 1), NK = { n_twin: [0.5, 2], n_volley: [0.37, 3], n_spread: [0.45, K.AB.count || 3], n_lance: [1.1, K.AB.count || 1], n_seeker: [0.75, K.AB.count || 1], n_wave: [0.55, 2], n_burst: [0.16, K.AB.count || 6], n_chain: [1, 1], n_orbit: [0.7, 1], n_bouncer: [0.7, 2], n_boomerang: [1, K.AB.count || 1], n_shard: [1, 1], firedart: [0.42, 1], icicle: [0.95, 1], leafblade: [0.6, 2], sparkzap: [0.9, 1], bubblebomb: [0.9, 1], shadowclaw: [1.25, 1], prismlaser: [0.6, 1], starboom: [0.72, 3], comet: [2, 1] }[K.kit.normal.key] || [1, 1];
  const Sa = base * NK[0], T = Math.max(0.3, 0.32 * (K.AB.rate || 1)) * 1.5; let n = 0, nextT = 0.4, last = performance.now(), id = 0;
  const step = dt => { g.t += dt; if (n < 8 && g.t >= nextT) { const t = mons[0]; R.onNormal({ id: ++id, Sa, T, A: { t, a: Math.atan2(t.y - me.y, t.x - me.x) }, el }); sum.pet += base * NK[0] * NK[1]; for (let j = 0; j < NK[1]; j++) shots.push({ x: me.x, y: me.y, a: Math.atan2(t.y - me.y, t.x - me.x) + (j - (NK[1] - 1) / 2) * 0.12, t: 0 }); n++; nextT = g.t + T; }
    R.update(dt); for (const s of shots) s.t += dt; for (let i = shots.length - 1; i >= 0; i--) if (shots[i].t > 0.4) shots.splice(i, 1); mons.forEach(m => { m.flash = Math.max(0, m.flash - dt); }); };
  const draw = () => {
    c.clearRect(0, 0, W, H); c.fillStyle = '#2A2238'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,.05)'; for (let x = 0; x < W; x += TS) for (let y = 0; y < H; y += TS) c.strokeRect(x, y, TS, TS);
    const ents = [[me.y, 'pet']].concat(mons.map(m => [m.y, m])).concat(R.ents().map(e => [e[0], e[1], 1])); ents.sort((a, b) => a[0] - b[0]);
    for (const e of ents) { if (e[1] === 'pet') { const X = Hh.sx(me.x), Y = Hh.sy(me.y); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(X, Y, 14, 5, 0, 0, 7); c.fill(); try { c.drawImage(petSnapImg(P), X - 24, Y - 46, 48, 48); } catch (err) { c.fillStyle = col; c.beginPath(); c.arc(X, Y - 18, 16, 0, 7); c.fill(); } }
      else if (e[2]) { try { R.drawEnt(c, e[1]); } catch (err) {} }
      else { const m = e[1], X = Hh.sx(m.x), Y = Hh.sy(m.y); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(X, Y, 12, 4, 0, 0, 7); c.fill(); c.fillStyle = m.flash > 0 ? '#FFFFFF' : '#D9B872'; c.strokeStyle = '#2B2433'; c.lineWidth = 2; c.beginPath(); c.ellipse(X, Y - 16, 10, 15, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#8A6A32'; c.fillRect(X - 2, Y - 2, 4, 4); } }
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = col; for (const s of shots) { const X = Hh.sx(me.x + Math.cos(s.a) * s.t * 11), Y = Hh.sy(me.y + Math.sin(s.a) * s.t * 11) - 18; c.beginPath(); c.arc(X, Y, 4, 0, 7); c.fill(); } c.restore();
    { const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; let ok = false; try { if (F && F.usable()) { Qt = F.begin(c, null); R.drawFx(c); F.flush(c); ok = true; } } catch (e) {} Qt = null; if (!ok) R.drawFx(c); }   // (v562 WP: the effects on the GPU, as in battle)
    const S2 = R.S.stats, set = (k, v) => { const el2 = sheetEl.querySelector(`[data-wpt="${k}"]`); if (el2) el2.textContent = fmtNum(Math.round(v)); };
    set('pet', sum.pet); set('wep', S2.wep); set('trait', S2.trait);
  };
  const loop = now => { if (!cv.isConnected || sheetKind !== 'wtrain') { R.end(); return; } const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); draw(); wpPrevRAF = requestAnimationFrame(loop); };
  cancelAnimationFrame(wpPrevRAF); wpPrevRAF = requestAnimationFrame(loop);
}
/* the pet as a small picture for the training canvas (its sprite, painted once) */
const WP_PETIMG = {};
function petSnapImg(P) { const k = P.uid + ':' + (P.stage || 1); if (WP_PETIMG[k]) return WP_PETIMG[k]; const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(petSVG(formOf(P), { frame: 'fit', eyes: 'happy', mouth: 'smile' }).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')); return (WP_PETIMG[k] = im); }
/* ---------------- a finished run's weapons (21-dungeon, 21b-rift-ui): one 20% check per main boss defeated, one guaranteed
   for a whole dungeon cleared; banked at once (what does not fit waits for room). Returns the reward lines ---------------- */
function wepRewardLines(bosses, clear) {
  if (typeof wepRunRewards !== 'function' || !st) return [];
  const before = (st.wepOwed || []).length, got = wepRunRewards(bosses, clear), owed = (st.wepOwed || []).length > before;
  return got.map(w => { const d = wepDef(w); return [wepArtHTML(d, 40, 'rw'), `${d.s}★ ${d.name} (${WEP_MARKS[w.m].name} mark): ${w.src === 'boss' ? 'the boss dropped a weapon' : 'a weapon for clearing the dungeon'}${owed && st.wepOwed.includes(w) ? ' · waiting for room in the bag' : ''}`]; });
}
/* (v564 WP) the materials a run brought home: banked, one line (the rarest first) */
function wepMatLines(list) {
  list = (list || []).filter(id => WEP_MAT[id]); if (!list.length || !st) return [];
  wepBankMats(list); const c = {}; list.forEach(id => { c[id] = (c[id] || 0) + 1; });
  const ids = WEP_MATS.filter(m => c[m.id]).map(m => m.id).reverse(), top = WEP_MAT[ids[0]];
  return [[wepMatSVG(ids[0], 22), `Smith materials: ${ids.map(id => `${c[id]} ${WEP_MAT[id].name}`).join(', ')}${top.t >= 4 ? ' · a rare ingredient!' : ''}`]];
}
/* a material's little picture (the smith, the run's rewards): a faceted stone, or a rare ingredient's teardrop */
function wepMatSVG(id, px) {
  const M = WEP_MAT[id] || WEP_MAT.iron, s = px || 22;
  const body = M.t >= 4 ? `<path d="M12 2 Q21 12 12 22 Q3 12 12 2Z" fill="${M.c}" stroke="#2B2433" stroke-width="1.6"/><ellipse cx="9.5" cy="11" rx="1.6" ry="3" fill="#fff" opacity=".75" transform="rotate(-20 9.5 11)"/>`
    : `<path d="M12 3 L21 9 L18 20 L6 20.5 L3 9.5Z" fill="${M.d}" stroke="#2B2433" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 3 L21 9 L12.5 13 L3 9.5Z" fill="${M.c}"/><rect x="10" y="6" width="2.2" height="2.2" fill="#fff" opacity=".7"/>`;
  return `<svg class="wp-mat-ico" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${M.t >= 3 ? `<circle cx="12" cy="12" r="11" fill="${M.c}" opacity=".22"/>` : ''}${body}</svg>`;
}
/* ---------------- the clicks ---------------- */
function wepClick(b) {
  const k = b.dataset.wp, P = wpPet();
  if (k === 'bag') { openWeps(b.dataset.uid || (sheetKind === 'team' ? teamPet().uid : null), sheetKind === 'team' ? 'team' : wpFrom); return; }
  if (k === 'who') { wpFor = b.dataset.uid === st.uid ? null : b.dataset.uid; wpSel = null; wpArm = null; sfx.boop(); renderWeps(); return; }
  if (k === 'pick') { wpSel = b.dataset.u; wpArm = null; sfx.boop(); renderWeps(); return; }
  if (k === 'filt') { const key = b.dataset.k, v = key === 'f' ? b.dataset.v : +b.dataset.v; wpFilt[key] = wpFilt[key] === v && key !== 'f' ? (key === 'eq' || key === 's' ? 0 : 0) : v; sfx.boop(); renderWeps(); return; }
  if (k === 'eq') { if (wepEquip(P, b.dataset.u)) { sfx.chime(1046, 0.4); saveLocalNow(); toast(`${P.name} now carries ${wepName((st.weps || []).find(x => x.u === b.dataset.u))}`, 2200); } renderWeps(); return; }
  if (k === 'off') { wepEquip(P, null); sfx.boop(); saveLocalNow(); renderWeps(); return; }
  if (k === 'lock') { const w = (st.weps || []).find(x => x.u === b.dataset.u); if (w) { wepLock(w.u, !w.lk); sfx.boop(); saveLocalNow(); } renderWeps(); return; }
  if (k === 'scrap') { const w = (st.weps || []).find(x => x.u === b.dataset.u); if (!w || w.lk || wepOwner(w.u)) { sfx.wrong(); return; } if (wpArm !== w.u) { wpArm = w.u; sfx.boop(); renderWeps(); return; } const r = wepSalvage(w.u); wpArm = null; if (r.ok) { sfx.coin(); toast(`Salvaged for ${fmtNum(r.coins)} coins`, 2000); wpSel = null; saveLocalNow(); updateHud(); } renderWeps(); return; }
  if (k === 'summon') { summonTab = 'weapons'; openWepSummon(); return; }
  if (k === 'sumtab') { summonTab = b.dataset.t; sfx.boop(); if (summonTab === 'weapons') openWepSummon(); else openSummon(); return; }
  if (k === 'wsum') { doWepSummon(+b.dataset.n); return; }
  if (k === 'smith') { openSmith(b.dataset.u); return; }
  if (k === 'spick') { wpSmithSel = b.dataset.u; sfx.boop(); renderSmith(); return; }
  if (k === 'up') { wepDoUpgrade(b.dataset.u); return; }
  if (k === 'train') { openTraining(b.dataset.u); return; }
  if (k === 'tgroup') { if (wpTrain) wpTrain.group = b.dataset.v === '1'; renderTraining(); return; }
}
try { sheetWrap.addEventListener('click', e => { const b = e.target.closest('[data-wp]'); if (!b || b.getAttribute('aria-disabled') === 'true') return; e.stopPropagation(); try { wepClick(b); } catch (err) { try { console.warn('weapons ui', err); } catch (e2) {} } }, true); } catch (e) { /* (no sheet in this page) */ }
/* weapons waiting for room come in when there is room (a salvage, a summon's leftover) */
setInterval(() => { if (st && (st.wepOwed || []).length && wepRoom() > 0) { const n = wepOwedIn(); if (n) { saveSoon(); toast(`${n} waiting weapon${n > 1 ? 's' : ''} came into the bag`, 2600); } } }, 2500);
if (typeof self !== 'undefined') self.WEAPONS_UI = { openWeps, renderWeps, openWepSummon, doWepSummon, openSmith, renderSmith, openTraining, wepRowHTML, wepPaint2D, wepArtSrc, wepGiftTile, get filt() { return wpFilt; } };
