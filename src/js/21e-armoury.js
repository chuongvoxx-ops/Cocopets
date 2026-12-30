/* ---------- v480 SY: the Armoury (Cocopets Town, the 'armoury' door in 24d): forge a new accessory ----------
   Pick the kind (ring, bracelet or necklace), pay scrap and coins, and the forge rolls the rarity (ACC_R, 03b). Scrap comes
   from salvaging accessories (ACC_SCRAP, 03b; the Accessories sheet and the Armoury's own "salvage spares" button). Two
   grades of forge: the Anvil forge, cheap, mostly Common to Rare; the Starfire forge, dearer, never Common and far likelier
   to give Epic, Legendary or Mythic. The odds are shown. A forged piece rolls its bonuses like any piece of its rarity
   (rollAccessory) and goes to the accessory bag (st.accs) marked as forged (fg); the bag must have room. One atomic step,
   saved before the reveal (a hammer, sparks, the piece rising in its rarity's colour). Saved: st.scrap (04-state). */
const FORGE_GRADES = [
  { id: 'anvil', name: 'Anvil forge', scrap: 20, coins: 600, odds: [46, 30, 16, 6.5, 1.4, 0.1], line: 'An honest fire and a steady hammer. Mostly Common to Rare, now and then better.' },
  { id: 'star', name: 'Starfire forge', scrap: 60, coins: 2500, odds: [0, 22, 42, 25, 9, 2], line: 'The forge fed with starstone dust. Never Common, and far likelier to give Epic and up.' },
];
const FORGE_G = id => FORGE_GRADES.find(g => g.id === id) || FORGE_GRADES[0];
/* the odds as percentages of the six rarities (they add up to 100) */
function forgeOdds(g) { const tot = g.odds.reduce((a, b) => a + b, 0); return g.odds.map(x => x / tot * 100); }
/* one roll of a grade's rarity (an index into ACC_R) */
function forgeRoll(g, R) { const tot = g.odds.reduce((a, b) => a + b, 0); let x = (R || Math.random)() * tot; for (let i = 0; i < g.odds.length; i++) { x -= g.odds[i]; if (x < 0 && g.odds[i] > 0) return i; } let i = g.odds.length - 1; while (i > 0 && !g.odds[i]) i--; return i; }
let armT = 'ring', armG = 'anvil', armLast = null, armBusyTo = 0;
const armBusy = () => performance.now() < armBusyTo;   // (the reveal's hammer is still falling)
/* the scrap counter's icon: a little cog and a brass nut */
const SCRAP_SVG = (() => { let d = ''; const cx = 10, cy = 11, n = 8; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, r = i % 2 ? 6.2 : 8.4, a2 = a + Math.PI / n * 0.5; d += (i ? 'L' : 'M') + r1(cx + Math.cos(a) * r) + ' ' + r1(cy + Math.sin(a) * r) + 'L' + r1(cx + Math.cos(a2) * r) + ' ' + r1(cy + Math.sin(a2) * r); }
  return `<svg class="sy-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}Z" fill="#B9C3D1" stroke="#2B2433" stroke-width="1.5" stroke-linejoin="round"/><circle cx="10" cy="11" r="2.6" fill="#6F7C8E" stroke="#2B2433" stroke-width="1.3"/><path d="M12.4 6.4l2.2-1.6" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" opacity=".8"/><path d="M17.5 13.2l3.6 2.1v4.2l-3.6 2.1-3.6-2.1v-4.2z" fill="#E2A75A" stroke="#2B2433" stroke-width="1.4" stroke-linejoin="round"/><circle cx="17.5" cy="17.4" r="1.4" fill="#8A5A30"/></svg>`; })();
/* the forge's anvil, a hot ingot on it glowing in the rarity's colour (c), and the hammer */
function anvilSVG(c) {
  const n = anvilSVG.n = (anvilSVG.n || 0) + 1, ga = `syAnvG${n}`, gi = `syIngG${n}`;   // (own gradient ids per drawing, as accSVG does)
  return `<svg class="sy-anvil" viewBox="0 0 120 80" aria-hidden="true"><defs><linearGradient id="${ga}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7D8898"/><stop offset="1" stop-color="#3B4352"/></linearGradient><radialGradient id="${gi}"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>`
    + `<ellipse cx="60" cy="74" rx="40" ry="5" fill="rgba(0,0,0,.22)"/>`
    + `<path d="M14 26H96Q108 26 112 20Q112 34 96 38H86Q80 44 78 52H86V70H34V52H42Q40 44 34 38H22Q14 36 14 26Z" fill="url(#${ga})" stroke="#2B2433" stroke-width="3" stroke-linejoin="round"/>`
    + `<path d="M20 29H95" stroke="#C9D2DE" stroke-width="2.4" stroke-linecap="round" opacity=".8"/><path d="M38 62H82" stroke="#2B2433" stroke-width="2" opacity=".35"/>`
    + `<ellipse class="sy-ingot-glow" cx="58" cy="20" rx="24" ry="12" fill="url(#${gi})"/><rect x="46" y="15" width="24" height="9" rx="3" fill="${c}" stroke="#2B2433" stroke-width="2.2"/><path d="M49 18h10" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" opacity=".85"/></svg>`;
}
const HAMMER_SVG = `<svg class="sy-hammer" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 26L52 50" stroke="#2B2433" stroke-width="8" stroke-linecap="round"/><path d="M30 26L52 50" stroke="#B57A45" stroke-width="4.4" stroke-linecap="round"/><path d="M12 22L28 6L40 18L24 34Z" fill="#9AA6B6" stroke="#2B2433" stroke-width="3" stroke-linejoin="round"/><path d="M16 21L28 9" stroke="#E4EAF2" stroke-width="2.2" stroke-linecap="round"/></svg>`;
function openArmoury() { if (!st) return; armLast = null; openSheet('armoury', ''); renderArmoury(); }
function armWallet() { return `<div class="shop-wallet sy-wallet"><span>${SCRAP_SVG}${fmtNum(st.scrap || 0)} scrap</span><span>${ICON.coin}${fmtNum(st.coins)}</span><span>${ICON.sparkle}${(st.accs || []).length}/${ACC_BAG} in the bag</span></div>`; }
const armHead = () => `<div class="sheet-grab" aria-hidden="true"></div><button class="icon-btn sheet-close" type="button" data-sheet-close aria-label="Close">${ICON.close}</button>`;
function renderArmoury() {
  if (sheetKind !== 'armoury' || !st) return;
  if (armLast) { renderForgeReveal(); return; }
  // v596 AW: where Armour is the slot (every profile), the Ring's choice forges Armour (a wraparound outfit of the rolled rank) into the armour bag
  const AW = armT === 'ring' && armDropsOn(), G = FORGE_G(armG), T = AW ? ACC_TYPE.armour : ACC_TYPE[armT], odds = forgeOdds(G), full = AW ? armBagN(st.arms) >= ARM_BAG : accBagN(st.accs) >= ACC_BAG;
  const can = g => (st.scrap || 0) >= g.scrap && st.coins >= g.coins;
  const kinds = ACC_TYPES.map(t => `<button class="sy-kind${t === armT ? ' on' : ''}" type="button" data-arm="t" data-t="${t}" aria-pressed="${t === armT}"><span class="sy-kind-art">${t === 'ring' && armDropsOn() ? armGhostSVG() : accSVG({ t, r: t === 'ring' ? 2 : t === 'bracelet' ? 3 : 1 })}</span><b>${t === 'ring' && armDropsOn() ? 'Armour' : ACC_TYPE[t].name}</b><small>${t === 'ring' && armDropsOn() ? 'Defence / HP' : `+${ACC_MAIN_NAME[ACC_TYPE[t].main]}`}</small></button>`).join('');   /* (v596 AW: the Ring's place is Armour's) */
  const grades = FORGE_GRADES.map(g => { const o = forgeOdds(g); return `<button class="sy-grade${g.id === armG ? ' on' : ''}${g.id === 'star' ? ' star' : ''}" type="button" data-arm="g" data-g="${g.id}" aria-pressed="${g.id === armG}"><span class="sy-grade-top"><b>${g.name}</b><span class="sy-cost${can(g) ? '' : ' short'}">${SCRAP_SVG}${g.scrap}<i></i>${ICON.coin}${fmtNum(g.coins)}</span></span><small>${g.line}</small><span class="sy-oddsbar" aria-hidden="true">${o.map((p, i) => p > 0 ? `<i style="flex:${Math.max(p, 1.2)};background:${ACC_R[i].c}"></i>` : '').join('')}</span></button>`; }).join('');
  const oddsList = `<ul class="sy-odds" aria-label="${G.name} odds">${ACC_R.map((R, i) => `<li class="${odds[i] > 0 ? '' : 'none'}" style="--rc:${R.c};--rd:${R.d}"><i></i><span>${R.name}</span><b>${odds[i] >= 1 ? Math.round(odds[i] * 10) / 10 : odds[i] > 0 ? odds[i].toFixed(1) : 0}%</b></li>`).join('')}</ul>`;
  const low = (st.accs || []).filter(a => a.r <= 1 && !accWearer(a.u)), lowS = low.reduce((n, a) => n + accScrapOf(a), 0);
  const short = !can(G) ? `Needs ${G.scrap} scrap and ${fmtNum(G.coins)} coins.${(st.scrap || 0) < G.scrap ? ` You have ${fmtNum(st.scrap || 0)} scrap: salvage pieces you don't need.` : ` You have ${fmtNum(st.coins)} coins.`}` : '';
  sheetEl.innerHTML = `${armHead()}
    <div class="sy-banner arm"><span class="sy-banner-art">${anvilSVG('#FF9F43')}</span><div><p class="eyebrow">Cocopets Town</p><h2 class="title" id="sheetTitle">Armoury</h2><p class="note">Melt down what you don't need, forge what you do. Choose the kind; the forge decides the rarity.</p></div></div>
    ${armWallet()}
    <h3 class="sec">1 · What to forge</h3>
    <div class="sy-kinds">${kinds}</div>
    <p class="note">${esc(T.desc)}</p>
    <h3 class="sec">2 · Which forge</h3>
    <div class="sy-grades">${grades}</div>
    ${oddsList}
    <p class="note">Every forged piece rolls its bonuses like a Tower find of the same rarity: the rarer, the bigger the main bonus, and from Uncommon up it carries extra bonuses too.</p>
    <div class="evo-actions sy-forge-row">${full ? `<button class="btn" type="button" aria-disabled="true">${AW ? `The armour bag is full (${ARM_BAG})` : `The accessory bag is full (${ACC_BAG})`}</button>` : `<button class="btn primary sy-forge" type="button" data-arm="forge"${can(G) ? '' : ' aria-disabled="true"'}>${ICON.sparkle}Forge a ${T.name.toLowerCase()} · ${SCRAP_SVG}${G.scrap} ${ICON.coin}${fmtNum(G.coins)}</button>`}</div>
    ${short ? `<p class="note sy-short">${short}</p>` : full ? '<p class="note sy-short">Salvage or wear some pieces first: the bag holds no more.</p>' : ''}
    <h3 class="sec">Scrap</h3>
    <p class="note">Salvaging an accessory gives coins and scrap: ${ACC_R.map((R, i) => `${R.name} ${ACC_SCRAP[i]}`).join(', ')}.</p>
    <div class="evo-actions">${low.length ? `<button class="btn" type="button" data-arm="salvage">${SCRAP_SVG}Salvage ${low.length} spare Common/Uncommon: +${fmtNum(lowS)}</button>` : ''}<button class="btn" type="button" data-arm="accs">${ICON.sparkle}Accessories</button></div>`;
}
/* forge one piece: pay, roll, bank, save, then the reveal */
function forgeNow() {
  if (!st || armBusy()) return;
  const G = FORGE_G(armG), t = ACC_TYPES.includes(armT) ? armT : 'ring';
  if (t === 'ring' && armDropsOn() ? armBagN(st.arms) >= ARM_BAG : accBagN(st.accs) >= ACC_BAG) { sfx.wrong(); toast(t === 'ring' && armDropsOn() ? `The armour bag is full (${ARM_BAG}). Salvage some pieces first.` : `The accessory bag is full (${ACC_BAG}). Salvage some pieces first.`); return; }   // (v596 AW)
  if ((st.scrap || 0) < G.scrap || st.coins < G.coins) { sfx.wrong(); toast(`The ${G.name} needs ${G.scrap} scrap and ${fmtNum(G.coins)} coins. You have ${fmtNum(st.scrap || 0)} scrap and ${fmtNum(st.coins)} coins.`, 3200); return; }
  const r = forgeRoll(G), a = rollAccessory(Math.max(1, (st.dun && st.dun.best) || 1), { t: t === 'ring' && armDropsOn() ? 'armour' : t, r });   // (v596 AW: the Ring's choice forges Armour)
  a.fg = 1; a.nw = 1;
  st.scrap -= G.scrap; st.coins -= G.coins;
  accBank([a]);
  saveLocalNow(); Store.touch(); updateHud();
  armLast = { u: a.u, g: G.id, at: performance.now() };
  renderArmoury();
  // the hammer's three strikes, then the piece
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hits = reduce ? [] : [0, 380, 760]; armBusyTo = performance.now() + (reduce ? 0 : 1250);
  hits.forEach(ms => setTimeout(() => { if (sheetKind === 'armoury') sfx.thud(); }, ms + 230));
  setTimeout(() => { if (sheetKind !== 'armoury') return; if (r >= 4) sfx.fanfare(); else sfx.sparkle(); if (r >= 3) setTimeout(() => { if (sheetKind === 'armoury') sfx.chime(1568, 0.25); }, 260); }, reduce ? 0 : 1300);
}
function renderForgeReveal() {
  // (v596 AW: a forged armour piece is in the armour bag: shown as an accessory of kind 'armour')
  const a = (st.accs || []).find(x => x.u === armLast.u) || (() => { const m = (st.arms || []).find(x => x.u === armLast.u); return m ? Object.assign({ t: 'armour' }, m) : null; })();
  if (!a) { armLast = null; renderArmoury(); return; }
  const R = ACC_R[a.r], G = FORGE_G(armLast.g), sparks = Array.from({ length: 12 }, (_, i) => `<i style="--a:${(i * 30 + (i % 3) * 7)}deg;--d:${(i % 3) * 0.38}s;--r:${44 + (i % 4) * 12}px"></i>`).join('');
  const again = (st.scrap || 0) >= G.scrap && st.coins >= G.coins && (a.t === 'armour' ? armBagN(st.arms) < ARM_BAG : accBagN(st.accs) < ACC_BAG);
  sheetEl.innerHTML = `${armHead()}
    <p class="eyebrow">Armoury · ${G.name}</p><h2 class="title" id="sheetTitle">Forged!</h2>
    <div class="sy-reveal r${a.r}" style="--rc:${R.c};--rd:${R.d}">
      <div class="sy-stage" aria-hidden="true"><span class="sy-rays"></span><span class="sy-anv">${anvilSVG(R.c)}</span><span class="sy-ham">${HAMMER_SVG}</span><span class="sy-sparks">${sparks}</span><span class="sy-flash"></span><span class="sy-piece">${accSVG(a, { cls: 'big' })}</span></div>
      <div class="sy-reveal-copy"><p class="eyebrow"><span class="sy-rname">${R.name}</span> ${ACC_TYPE[a.t].name}</p><h3>${esc(accName(a))}</h3><ul class="ad-lines">${accLines(a).map((l, i) => `<li${i ? '' : ' class="main"'}>${esc(l)}</li>`).join('')}</ul></div>
    </div>
    ${armWallet()}
    <div class="evo-actions"><button class="btn primary" type="button" data-arm="wear" data-u="${a.u}">${ICON.sparkle}See it in Accessories</button><button class="btn" type="button" data-arm="again"${again ? '' : ' aria-disabled="true"'}>Forge another</button><button class="btn" type="button" data-arm="back">Back to the forge</button></div>`;
}
/* the sheet's buttons (data-arm) */
function armClick(e) {
  const b = e.target.closest('[data-arm]'); if (!b || !st || sheetKind !== 'armoury') return;
  const k = b.dataset.arm; sfx.unlock();
  if (b.getAttribute('aria-disabled') === 'true') { if (k === 'forge') forgeNow(); else sfx.wrong(); return; }   // (forge says why it cannot)
  if (k === 't' && ACC_TYPES.includes(b.dataset.t)) { armT = b.dataset.t; sfx.boop(); renderArmoury(); }
  else if (k === 'g') { armG = FORGE_G(b.dataset.g).id; sfx.boop(); renderArmoury(); }
  else if (k === 'forge') forgeNow();
  else if (k === 'again') { armLast = null; forgeNow(); }
  else if (k === 'back') { armLast = null; sfx.boop(); renderArmoury(); }
  else if (k === 'salvage') { accScrapLow(); renderArmoury(); }
  else if (k === 'accs') openAccs(armT);
  else if (k === 'wear') { const a = (st.accs || []).find(x => x.u === b.dataset.u), m = !a && (st.arms || []).find(x => x.u === b.dataset.u); openAccs(a ? a.t : m ? 'armour' : armT); if (a || m) { accSel = (a || m).u; if (sheetKind === 'team' && pmO && pmO.k === 'eq') { pmO.u = accSel; accSel = null; renderTeam(); } else renderAccs(); } }   // (v596 AW: an armour piece)
}
sheetWrap.addEventListener('click', armClick);
const Armoury = { FORGE_GRADES, forgeOdds, forgeRoll, open: openArmoury, render: renderArmoury, forge: forgeNow, refresh() { if (sheetKind === 'armoury' && !armLast) renderArmoury(); }, get state() { return { t: armT, g: armG, last: armLast, busy: armBusy() }; }, set(t, g) { if (ACC_TYPES.includes(t)) armT = t; if (g) armG = FORGE_G(g).id; armLast = null; renderArmoury(); } };
globalThis.Armoury = Armoury;   // (tests reach it here; the town's door calls openArmoury)
/* the Armoury's styles (kept here so styles.css stays the core's; the shared bits, sy-banner and sy-wallet, serve the
   Science building too) */
try { const css = document.createElement('style'); css.id = 'syArmCss'; css.textContent = [
  '.sy-ic{width:18px;height:18px;display:inline-block;vertical-align:-4px;flex:none}',
  '.sy-banner{display:flex;align-items:center;gap:12px;margin:2px 0 4px}.sy-banner .title{margin:0}.sy-banner .note{margin-top:2px}',
  '.sy-banner-art{flex:none;width:96px;height:72px;border-radius:18px;border:2.5px solid var(--line);display:grid;place-items:center;overflow:hidden}',
  '.sy-banner.arm .sy-banner-art{background:radial-gradient(circle at 50% 30%,#FFD9A0 0,#FF9F43 30%,#7A3B1E 75%,#3A1E16 100%)}.sy-banner-art .sy-anvil{width:84px;height:56px;margin-top:6px}',
  '.sy-kinds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}',
  '.sy-kind{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 6px 9px;border:2.5px solid var(--line);border-radius:16px;background:var(--track);box-shadow:0 3px 0 var(--line);cursor:pointer;transition:transform .12s ease}',
  '.sy-kind .sy-kind-art{width:56px;height:56px;display:block}.sy-kind .accsvg{width:100%;height:100%}.sy-kind b{font-family:var(--f-display);font-weight:400;font-size:14px}.sy-kind small{font-size:11px;color:var(--muted);font-weight:700}',
  '.sy-kind.on{background:linear-gradient(170deg,#FFF3DA,#FFD9A0);transform:translateY(-2px);box-shadow:0 5px 0 var(--line)}:root[data-theme="dark"] .sy-kind.on{background:linear-gradient(170deg,#5A4128,#3B2A1A)}',
  '.sy-grades{display:grid;gap:8px}',
  '.sy-grade{display:grid;gap:5px;text-align:left;padding:10px 12px;border:2.5px solid var(--line);border-radius:16px;background:var(--track);box-shadow:0 3px 0 var(--line);cursor:pointer}',
  '.sy-grade.on{background:linear-gradient(170deg,#FFF3DA,#FFE2B8)}.sy-grade.star.on{background:linear-gradient(170deg,#F1E6FF,#D9C4FF)}:root[data-theme="dark"] .sy-grade.on{background:linear-gradient(170deg,#4A3A28,#33281C)}:root[data-theme="dark"] .sy-grade.star.on{background:linear-gradient(170deg,#3D3352,#2A2338)}',
  '.sy-grade-top{display:flex;align-items:center;justify-content:space-between;gap:8px}.sy-grade-top b{font-family:var(--f-display);font-weight:400;font-size:15px}.sy-grade small{font-size:12px;color:var(--muted);line-height:1.35}',
  '.sy-cost{display:inline-flex;align-items:center;gap:3px;font-family:var(--f-data);font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap}.sy-cost svg{width:17px;height:17px}.sy-cost i{width:6px}.sy-cost.short{color:#C2402C}',
  '.sy-oddsbar{display:flex;height:9px;border-radius:99px;overflow:hidden;border:2px solid var(--line);background:var(--paper)}.sy-oddsbar i{display:block;height:100%}',
  '.sy-odds{list-style:none;margin:8px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 8px}',
  '.sy-odds li{display:flex;align-items:center;gap:5px;font-size:12px}.sy-odds li i{width:11px;height:11px;border-radius:4px;background:var(--rc);border:1.5px solid var(--rd);flex:none}.sy-odds li span{flex:1;min-width:0}.sy-odds li b{font-family:var(--f-data);font-variant-numeric:tabular-nums}.sy-odds li.none{opacity:.4}',
  '.sy-forge-row .btn{flex:1}.sy-forge svg{width:18px;height:18px}.sy-short{color:#C2402C}',
  '.sy-reveal{display:grid;gap:4px;justify-items:center;text-align:center;margin-top:6px}',
  '.sy-stage{position:relative;width:240px;height:178px;contain:layout paint}',
  '.sy-stage>span{position:absolute;left:50%;top:50%}',
  '.sy-anv{width:170px;margin:-6px 0 0 -85px;transform:translateY(16px);animation:sy-anv-dim .5s ease 1.2s forwards}.sy-anv svg{width:170px;height:113px;display:block}',
  '.sy-ham{width:70px;height:70px;margin:-104px 0 0 6px;transform-origin:85% 85%;animation:sy-strike .38s cubic-bezier(.5,0,.7,.4) 0s 3,sy-out .2s ease 1.14s forwards}.sy-ham svg{width:70px;height:70px;display:block}',
  '.sy-sparks{width:0;height:0;margin:-30px 0 0 -2px}',
  '.sy-sparks i{position:absolute;left:0;top:0;width:7px;height:3px;border-radius:3px;background:#FFE7A0;box-shadow:0 0 6px 2px rgba(255,190,90,.85);opacity:0;transform:rotate(var(--a)) translateX(0);animation:sy-spark .5s ease-out calc(var(--d) + .3s) both}',
  '.sy-flash{width:220px;height:220px;margin:-140px 0 0 -110px;border-radius:50%;background:radial-gradient(circle,#FFFFFF 0,var(--rc) 28%,transparent 64%);opacity:0;transform:scale(.2);animation:sy-flash .7s ease-out 1.12s both}',
  '.sy-rays{width:260px;height:260px;margin:-160px 0 0 -130px;border-radius:50%;background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--rc) 55%,transparent) 0 10deg,transparent 10deg 24deg);-webkit-mask:radial-gradient(circle,#000 22%,transparent 68%);mask:radial-gradient(circle,#000 22%,transparent 68%);opacity:0;animation:sy-rays-in .6s ease 1.2s forwards,sy-spin 14s linear 1.2s infinite}',
  '.sy-reveal.r0 .sy-rays,.sy-reveal.r1 .sy-rays{display:none}',
  '.sy-piece{width:112px;height:112px;margin:-92px 0 0 -56px;opacity:0;transform:translateY(34px) scale(.2);animation:sy-rise .6s cubic-bezier(.2,1.5,.4,1) 1.18s forwards,sy-float 3.2s ease-in-out 1.9s infinite}.sy-piece .accsvg{width:112px;height:112px;display:block;filter:drop-shadow(0 4px 0 rgba(43,36,51,.35))}',
  '.sy-reveal-copy{opacity:0;animation:sy-fade-in .4s ease 1.45s forwards}.sy-reveal-copy h3{margin:2px 0 4px;font-family:var(--f-display);font-weight:400;font-size:19px}.sy-reveal-copy .ad-lines{display:inline-block;text-align:left;margin:0;padding-left:18px;font-size:13px}.sy-reveal-copy .ad-lines li.main{font-weight:800}',
  '.sy-rname{display:inline-block;padding:1px 8px;border-radius:99px;background:var(--rc);color:#2B2433;border:1.5px solid var(--rd)}',
  '@keyframes sy-strike{0%{transform:rotate(-38deg)}70%{transform:rotate(8deg)}100%{transform:rotate(-38deg)}}',
  '@keyframes sy-out{to{opacity:0;transform:rotate(-60deg) translateY(-20px)}}',
  '@keyframes sy-spark{0%{opacity:1;transform:rotate(var(--a)) translateX(4px)}100%{opacity:0;transform:rotate(var(--a)) translateX(var(--r))}}',
  '@keyframes sy-flash{0%{opacity:0;transform:scale(.2)}25%{opacity:1}100%{opacity:0;transform:scale(1.5)}}',
  '@keyframes sy-rays-in{to{opacity:1}}@keyframes sy-spin{from{rotate:0deg}to{rotate:360deg}}',
  '@keyframes sy-rise{to{opacity:1;transform:translateY(0) scale(1)}}@keyframes sy-float{0%,100%{translate:0 0}50%{translate:0 -6px}}',
  '@keyframes sy-anv-dim{to{opacity:.32;transform:translateY(22px) scale(.9)}}@keyframes sy-fade-in{to{opacity:1}}',
  '@media (prefers-reduced-motion: reduce){.sy-ham,.sy-sparks,.sy-flash{display:none}.sy-anv{animation:none;opacity:.32;transform:translateY(22px) scale(.9)}.sy-rays{animation:none;opacity:1}.sy-piece{animation:none;opacity:1;transform:none}.sy-reveal-copy{animation:none;opacity:1}}',
].join(''); document.head.appendChild(css); } catch (e) {}
