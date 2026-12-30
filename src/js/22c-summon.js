/* ---------- v716 the Summon screen (the user's design: Cocopets_Summon_Menu / _States and its brief) ----------
   One full-screen page for both pools, in place of the Egg summon and Weapon summon sheets. The pools, prices, rates, guarantee counters and the pulls themselves are the ones that were there: doSummon (22) and wepSummon (03c); this page only reads
   them (smPool), asks once before anything is spent (smO 'ask') and shows what was kept. summonTab: the tab, kept for the visit. smO: what is open over the page: 'ask' | 'hist' | 'rew' | 'info'.
   Leaving for another page (crystal shop, Treasure box, fusion, weapons) lays this one on the back pile (09 NAV); its X, or the end of what was done there, comes back to the same tab (smBack). Artwork: assets/summon (his two pictures; the phone's
   file up to 460 px of width, the large one above), decoded once and kept only while the page is open */
let smO = null, smBusy = 0, smEx = null, smFam = 'bs', smMore = 0;
const smURL = (() => { let web = false; try { web = /github\.io$/.test(location.hostname); } catch (e) {} return (n, d) => `${web ? '' : 'assets/'}${d || 'summon'}/${n}?v=2`; })();
const SM_ART = { eggs: 'hatchery', weapons: 'arsenal', crystals: 'vault', stones: 'forge', gifts: 'boutique' }, SM_DIR = { crystals: 'shop', stones: 'shop', gifts: 'shop' }, SM_IMG = {};
let smFontsOn = false;
function smFonts() { if (smFontsOn || typeof FontFace === 'undefined') return; smFontsOn = true;
  [['SmNun', 'nunito-700', '700'], ['SmSans', 'dmsans-400', '400'], ['SmSans', 'dmsans-700', '700'], ['SummonTitle', 'title-700', '700']].forEach(([f, n, w]) => { try { const F = new FontFace(f, `url(${smURL(n + '.woff2')}) format("woff2")`, { weight: w, display: 'swap' }); document.fonts.add(F); F.load().catch(() => {}); } catch (e) {} }); }
/* a pool as the page sees it, read anew each time */
function smPool(k) {
  if (k === 'weapons') { const P = WEP_CFG.price; return { k, one: P.one, ten: P.ten, n: P.n, free: 0, room: Math.max(0, wepRoom()), miss: st.wpity || 0, title: ['Astral', 'Arsenal'], word: 'weapon', slot: 'weapon slot', full: 'Weapon bag full', make: 'Salvage weapons to make room.', manage: 'Manage weapons' }; }
  return { k: 'eggs', one: SUMMON_ONE, ten: SUMMON_COST, n: SUMMON_N, free: st.freeTen || 0, room: Math.max(0, MAX_PETS - petCount()), miss: st.pity10 || 0, title: ['Starlight', 'Hatchery'], word: 'egg', slot: 'pet slot', full: 'Pet house full', make: 'Fuse pets to make room.', manage: 'Manage pets' };
}
/* one summon as it stands now: what it costs, what there is, why it cannot be */
function smQuote(k, ten) { const P = smPool(k), n = ten ? P.n : 1, free = ten && P.free > 0, cost = free ? 0 : ten ? P.ten : P.one, cr = Math.floor(st.crystals || 0); return { k, ten, n, free, cost, cr, room: P.room, why: P.room < n ? 'room' : cr < cost ? 'crystals' : '' }; }
const smSame = (a, b) => ['k', 'n', 'free', 'cost', 'cr', 'room', 'why'].every(q => a[q] === b[q]);
const smS = n => (n === 1 ? '' : 's');

/* ---- the drawings: his line icons, his crystal, his ornament ---- */
const SMI = (() => { const s = d => `<svg viewBox="-12 -12 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`; return {
  eggs: s('<path d="M8.2 1.6C8.2 7 4.7 10 0 10S-8.2 7-8.2 1.6C-8.2-2.5-4.6-10 0-10S8.2-2.5 8.2 1.6ZM-.3-4.5a1.3 1.3 0 1 0 .1 0M3.4 2a1.45 1.45 0 1 0 .1 0M-3 2.1a1 1 0 1 0 .1 0"/>'), weapons: s('<path d="M-4 .7 4.4-8.5 10-9.7 8.7-4-1 4.1M-7.2-.6-.1 6.6M-3.8 3-9 8.6M-10.2 7.2-7.5 10M6-5.7 1-.6"/>'),
  /* (no rates are shown anywhere on it: the user, "Hide the rates from the player, do not write them down in the menu") */ hist: s('<path d="M-8.1-1.7a8.1 8.1 0 1 1 .8 5.4M-9.1-6.1l.7 4.8 4.5-1M0-4.7V.2l3.4 2.1"/>'),
  box: s('<path d="M-9.4 1H-2M2 1H9.4M-9.4 6V-3Q-9.4-6-6.6-6H6.6Q9.4-6 9.4-3V6Q9.4 7.5 7.6 7.5H-7.6Q-9.4 7.5-9.4 6ZM-5.8-6V7.5M5.8-6V7.5M-2-.4H2V3.8H-2Z"/>'), bag: s('<path d="M-4-6V-7.500q0-2.200 2-2.200H2q2 0 2 2.200V-6M-8 7V-.7C-8-7 8-7 8-.7V7q0 1.500-1.600 1.500H-6.400Q-8 8.500-8 7ZM-4.800 7.700V3Q-4.800 1-3 1H3Q4.800 1 4.800 3V7.700M-2.300 4H2.300"/>'),
  house: s('<path d="M-9-1 0-9 9-1M-7-2V7H-2.400V1H2.400V7H7V-2"/>'), go: s('<path d="M-3-6 3 0-3 6"/>'), plus: s('<path d="M-6 0H6M0-6V6"/>'),
  spark: '<svg class="sm-sp" viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-10Q.8-1.400 7.400 0Q.8 1.400 0 10Q-.8 1.400-7.400 0Q-.8-1.400 0-10Z" fill="currentColor"/></svg>',
  gem: '<svg class="sm-gem" viewBox="-9 -12 18 24" aria-hidden="true"><path d="M0-11 7.600-3.800 0 11.300-7.600-3.800Z" fill="#54caff" stroke="#243870" stroke-width="1.050" stroke-linejoin="round"/><path d="M0-11-3-2-7.600-3.800Z" fill="#eefcff"/><path d="M0-11 3-2-3-2Z" fill="#9ff5ff"/><path d="M0-11 7.600-3.800 3-2Z" fill="#49acff"/><path d="M-7.600-3.800-3-2 0 11.300Z" fill="#4374e3"/><path d="M7.600-3.800 3-2 0 11.300Z" fill="#2653c1"/><path d="M-3-2 3-2 0 11.300Z" fill="#44daff"/><path d="M0-10.500 7.300-3.800 0 10.800-7.300-3.800ZM-7.300-3.800-3-2 3-2 7.300-3.800M-3-2 0-10.500 3-2" fill="none" stroke="#dbfaff" stroke-width=".65" stroke-linejoin="round"/></svg>',
  star: '<svg class="sm-star" viewBox="27 15 19 18" aria-hidden="true"><path d="M36.500 15.600L38.990 21.380L45.250 21.960L40.520 26.110L41.910 32.240L36.500 29.030L31.090 32.240L32.480 26.110L27.750 21.960L34.010 21.380Z" fill="#FFD67E"/></svg>',
  orn: '<path d="M0-9.500Q.76-1.330 7.030 0Q.76 1.330 0 9.500Q-.76 1.330-7.030 0Q-.76-1.330 0-9.500ZM-11-2.300-9.160 0-11 2.300-12.840 0ZM11-2.300 12.840 0 11 2.300 9.160 0ZM-46 0-16-.62-16 .62ZM46 0 16-.62 16 .62Z"/>' }; })();
const smOrn = c => `<svg class="sm-orn${c ? ' ' + c : ''}" viewBox="-47 -10 94 20" fill="currentColor" aria-hidden="true">${SMI.orn}</svg>`;
/* the two-line title and the Rewards sign, on the left third of the picture (one drawing in the picture's own measure, so it grows with it) */
function smTitle(k, P) { const e = k !== 'weapons', x = e ? 63.5 : 66, z = e ? 22.25 : 26.8, y2 = e ? 92 : 95, col = e ? '#9a4b61' : '#ffdc91', t = (y, w) => `<text x="${x}" y="${y}" class="o">${w}</text><text x="${x}" y="${y}" fill="url(#smT${e ? 'e' : 'w'})">${w}</text>`;
  return `<svg class="sm-title ${e ? 'e' : 'w'}" viewBox="0 0 366 183" aria-hidden="true"><defs><linearGradient id="smT${e ? 'e' : 'w'}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${e ? '#82416a' : '#fff9de'}"/><stop offset="1" stop-color="${e ? '#4b235a' : '#ffdf99'}"/></linearGradient></defs>
    <g transform="translate(${x} 32)" fill="${col}">${SMI.orn}</g><g font-size="${z}">${t(67, P.title[0])}${t(y2, P.title[1])}</g>
    <rect x="${x - 47}" y="116" width="94" height="30" rx="15" fill="${e ? '#763960' : '#2a254c'}" stroke="${e ? '#fff5dc' : '#d3b88b'}" stroke-width=".9"/><text class="r" x="${x - 5.5}" y="135.500">Rewards</text><path d="M${x + 31.2} 127.600l3.600 3.400-3.600 3.400" fill="none" stroke="#ffe8a6" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }

/* ---- the pictures ---- */
const smBig = () => Math.min(innerWidth, 480) > 460 && !(st && st.lowFx);
function smImg(k) { let I = SM_IMG[k]; if (I && !I.bad) return I.el; const el = new Image(); I = SM_IMG[k] = { el, bad: false, ok: false }; el.alt = ''; el.draggable = false; el.decoding = 'async'; el.width = 366; el.height = 183; el.className = 'sm-img';
  const src = big => { el.src = smURL(`${SM_ART[k]}${big ? '' : '-896'}.webp`, SM_DIR[k]); }; let big = smBig(); el.onload = () => { I.ok = true; el.classList.add('in'); }; el.onerror = () => { if (big) { big = false; src(false); } else I.bad = true; }; src(big); return el; }
let smWarmT = 0;
function smWarm() { clearTimeout(smWarmT); smWarmT = setTimeout(() => { if (sheetKind !== 'summon' || (st && st.lowFx)) return; const k = summonTab === 'weapons' ? 'eggs' : 'weapons', go = () => { if (sheetKind === 'summon' && SM_IMG[summonTab] && SM_IMG[summonTab].ok) smImg(k); }; if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 2500 }); else go(); }, 900); }
/* (whatever closes or replaces the page: 09 openSheet and closeSheet) */
const SM_PAGES = { summon: 1, shop: 1, coll: 1, fusion: 1 };   /* v718: the full-screen pages that share this dress */
function smOff(kind) { sheetEl.classList.remove('wal'); if (kind !== 'shop') shO = null; if (kind !== 'coll') clO = null; if (kind !== 'fusion') fuO = null; if (SM_PAGES[kind]) { if (kind !== 'summon') { smO = null; clearTimeout(smWarmT); } return; } sheetEl.classList.remove('sm'); if (!sheetEl.classList.contains('pm')) sheetWrap.classList.remove('pm-wrap'); document.body.classList.remove('sm-open'); smO = null; clearTimeout(smWarmT); if (!kind) { for (const k in SM_IMG) { const I = SM_IMG[k]; I.el.onload = I.el.onerror = null; I.el.remove(); I.el.removeAttribute('src'); delete SM_IMG[k]; } smEx = null; } }

/* ---- the page ---- */
/* no tab named: the one last looked at, Eggs at first */
function openSummon(tab) { if (!st) return; if (tab === 'eggs' || tab === 'weapons') summonTab = tab; smFonts(); smO = null; smMore = 0; openSheet('summon', ''); renderSummon('glint'); smWarm(); }
function openWepSummon() { openSummon('weapons'); }
function smCapHTML(P) { const Q1 = smQuote(P.k, false), Q10 = smQuote(P.k, true), ic = P.k === 'weapons' ? SMI.bag : SMI.house, slots = `${P.room} ${P.slot}${smS(P.room)} free`;
  const box = (cls, i, t, s, b, act) => `<div class="sm-cap ${cls}">${i}<div><b>${t}</b><small>${s}</small></div>${b ? `<button type="button" class="sm-gold" data-sm="${act}">${b}${SMI.go}</button>` : ''}</div>`, manage = runTeam && P.k === 'eggs' ? '' : P.manage;
  if (P.room < 1) return box('full', ic, P.full, manage ? P.make : 'Make room after this run.', manage, 'manage');
  if (P.room < P.n) return box('full', ic, slots, `×${P.n} needs ${P.n}.`, manage, 'manage');
  if (Q1.why || Q10.why) { const Q = Q1.why ? Q1 : Q10; return box('short', SMI.gem, `${nComma(Q.cost - Q.cr)} more needed`, `For Summon ×${Q.n} · ${slots}`, 'Get crystals', 'crystals'); }
  return `<div class="sm-cap free"><i></i>${ic}<b>${slots}</b><i></i></div>`; }
function smBtn(P, ten) { const Q = smQuote(P.k, ten), save = P.one * P.n - P.ten, sure = ten && P.miss >= PITY_N && !Q.why, sp = SMI.spark;
  return `<button type="button" class="sm-act ${ten ? 'ten' : 'one'}${sure ? ' sure' : ''}" data-sm="ask" data-n="${ten ? 10 : 1}"${Q.why ? ' disabled' : ''} aria-label="Summon ${Q.n} ${P.word}${smS(Q.n)} for ${Q.free ? 'free' : `${Q.cost} crystals`}${sure ? ', a six-star is guaranteed' : ''}">${ten && !Q.why ? (Q.free ? `<em class="sm-save">A gift${P.free > 1 ? ` ×${P.free}` : ''}</em>` : sure ? `<em class="sm-save">6${SMI.star}guaranteed</em>` : save > 0 ? `<em class="sm-save">Save ${SMI.gem}${nComma(save)}</em>` : '') : ''}<span>Summon ×${Q.n}</span><b>${Q.free ? 'Free' : `${SMI.gem}${nComma(Q.cost)}`}</b>${Q.why ? '' : `<i class="a">${sp}</i><i class="b">${sp}</i>`}</button>`; }
const smLeft = miss => (miss >= PITY_N ? 'Next ten-pull guarantees a 6★.' : `Guaranteed within ${PITY_N - miss + 1} more ten-pulls.`);
function smGuard(P) { const n = Math.min(PITY_N, P.miss), w = P.k === 'weapons' ? 'weapon' : 'pet';
  return `<section class="sm-g${n >= PITY_N ? ' ready' : ''}" aria-label="Six-star ${w} guarantee"><div class="sm-gh"><h3><em>6</em>${SMI.star}${w} guarantee</h3><button type="button" class="sm-i" data-sm="info" aria-label="How the guarantee works"><i>i</i></button><span>${n} / ${PITY_N}</span></div>
    <div class="sm-bar" role="progressbar" aria-label="Ten-pulls in a row without a six-star" aria-valuemin="0" aria-valuemax="${PITY_N}" aria-valuenow="${n}">${Array.from({ length: PITY_N }, (_, i) => `<i class="${i < n ? 'on' : ''}">${i === n - 1 ? SMI.spark : ''}</i>`).join('')}</div>
    <p>${st.dev6 && P.k === 'eggs' ? 'Developer test: every egg is a 6★.' : smLeft(P.miss)}</p></section>`; }
function renderSummon(how) { if (sheetKind !== 'summon' || !st) return; const k = summonTab === 'weapons' ? 'weapons' : 'eggs', P = smPool(k), cr = Math.floor(st.crystals || 0), old = $('.sm-main', sheetEl), y = old ? old.scrollTop : 0;
  sheetEl.classList.add('sm'); sheetWrap.classList.add('pm-wrap'); document.body.classList.add('sm-open');
  const tab = (t, l) => `<button type="button" role="tab" id="smT-${t}" data-sm="tab" data-t="${t}" aria-selected="${k === t}">${SMI[t]}${l}</button>`, link = (a, i, l) => `<button type="button" data-sm="${a}">${SMI[i]}${l}</button>`;
  sheetEl.innerHTML = `<div class="sm-in"><header class="sm-head"><h2 id="sheetTitle">${PMI.party}Summon</h2><button type="button" class="sm-cr" data-sm="crystals" aria-label="${cr} crystals. Get crystals"><span>${SMI.gem}<b>${fmtNum(cr)}</b><i>${SMI.plus}</i></span></button><button type="button" class="pm-x" data-sheet-close aria-label="Close">${PMI.x}</button></header>
    <div class="sm-main"><div class="sm-tabs" role="tablist" aria-label="Summon">${tab('eggs', 'Eggs')}${tab('weapons', 'Weapons')}</div>
      <button type="button" class="sm-ban ${k}" data-sm="rew" aria-label="${P.title.join(' ')}: see the rewards">${smTitle(k, P)}${how === 'glint' && !reduceMotion && !st.lowFx ? '<span class="sm-glint"></span>' : ''}</button>
      <nav class="sm-links" aria-label="About this summon">${link('hist', 'hist', 'History')}${k === 'weapons' ? link('manage', 'bag', 'My weapons') : link('box', 'box', 'Treasure box')}</nav>
      ${smGuard(P)}${smCapHTML(P)}</div>
    <div class="sm-foot">${smBtn(P, false)}${smBtn(P, true)}${smOrn('end')}</div></div>${smO ? smPop() : ''}`;
  { const b = $('.sm-ban', sheetEl); b.insertBefore(smImg(k), b.firstChild); } if (y) $('.sm-main', sheetEl).scrollTop = y;
  if (smO) { $('.sm-in', sheetEl).inert = true; const f = $('.sm-sheet [data-first]', sheetEl) || $('.sm-sheet .pm-x', sheetEl); if (f) try { f.focus({ preventScroll: true }); } catch (e) {} } }

/* ---- what opens over it ---- */
function smAskHTML() { const Q = smO.Q, P = smPool(Q.k), one = Q.n === 1, left = Q.room - Q.n, row = (l, v, c) => `<p${c ? ` class="${c}"` : ''}><span>${l}</span>${SMI.gem}<b>${v}</b></p>`;
  return `<div class="sm-ask">${smOrn()}<h3>Summon ${one ? (Q.k === 'weapons' ? 'a weapon' : 'an egg') : `${Q.n} ${P.word}s`}?</h3><h4>${P.title.join(' ')}</h4>${smO.note ? `<p class="sm-note" role="alert">${smO.note}</p>` : ''}
    <div class="sm-sum">${row('Crystal balance', nComma(Q.cr))}${row('Summon cost', Q.free ? 'Free' : nComma(Q.cost))}${row('Balance after summon', nComma(Q.cr - Q.cost), 'tot')}</div>
    <p class="sm-rem">${left < 1 ? `No ${P.slot}s will remain.` : `${left} ${P.slot}${smS(left)} will remain${Q.k === 'eggs' ? ', fewer if twins hatch' : ', fewer after a 6★'}.`}</p>
    <div class="sm-two"><button type="button" class="sm-can" data-sm="shut" data-first>Cancel</button><button type="button" class="sm-gold big" data-sm="spend">${Q.free ? 'Use the free summon' : `Spend ${SMI.gem}${nComma(Q.cost)}`}</button></div></div>`; }
const smStar = s => `<span class="sm-st s${s}" aria-label="${s} stars">${'★'.repeat(s)}</span>`;
const smDay = at => { try { return new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); } catch (e) { return ''; } };
function smHist(k) { const w = k === 'weapons', L = (w ? st.wpHist : st.eggHist) || [], n = 30 + smMore * 30, S = L.slice().reverse(); if (!L.length) return `<div class="sm-none">${SMI.hist}<p>${w ? 'No weapon summons yet.' : 'Nothing here yet. Eggs you summon from now on are listed here; earlier ones were not recorded.'}</p></div>`;
  return `<div class="sm-list">${S.slice(0, n).map(h => { if (w) { const d = WEP_BY_ID[h.d]; return `<div class="sm-row"><span class="sm-pic">${wepArtHTML(d, 48)}</span><span><b>${esc(d.name)}</b><small>${esc(WEP_FAM[d.f].name)} · ${esc(WEP_MARKS[h.m].name)} mark</small></span><span class="r">${smStar(d.s)}<small>${smDay(h.at)}</small></span></div>`; } const E = E8[h.e] || E8.light; return `<div class="sm-row"><i class="sm-el" style="--ec:${E.color}"></i><span><b>${esc(h.n)}</b><small>${esc(E.name)}${h.t ? ' · twin' : ''}</small></span><span class="r">${smStar(h.s)}<small>${smDay(h.at)}</small></span></div>`; }).join('')}</div>${S.length > n ? '<button type="button" class="sm-can wide" data-sm="more">Show more</button>' : ''}<p class="sm-fine">The last 100 ${w ? 'weapons' : 'eggs'} from this summon.</p>`; }
/* examples of what can hatch: made by the eggs' own maker, one visit's worth, never kept */
function smExamples() { if (smEx) return smEx; smEx = []; const R = mulberry32((Date.now() / 6e4) | 0); [6, 6, 5, 5, 4, 4, 3, 3].forEach(s => { try { const g = summonGenome(s, R), p = newPetFields(speciesName(g.form).split(' ').pop(), g); smEx.push({ s, p, K: petKit(p).kit }); } catch (e) {} }); return smEx; }
function smRew(k) { if (k !== 'weapons') return `<p class="sm-fine">No two eggs are alike. These are examples of what can hatch, not a list to collect.</p><div class="sm-pets">${smExamples().map(({ s, p, K }) => { const E = E8[petElement(p)]; return `<div class="sm-pet" style="--ec:${E.color}"><span>${petSVG(formOf(p), { frame: 'fit' })}</span>${smStar(s)}<b>${esc(p.name)}</b><small><i class="sm-el"></i>${esc(E.name)}</small><p>${[K.strong, K.ult].filter(Boolean).map(a => esc(a.name)).join('<br>')}</p></div>`; }).join('')}</div>`;
  const D = WEP_DEFS.filter(d => d.f === smFam).sort((a, b) => b.s - a.s); return `<div class="sm-chips" role="group" aria-label="Family">${WEP_FAM_ORDER.map(f => `<button type="button" data-sm="fam" data-f="${f}" aria-pressed="${f === smFam}">${esc(WEP_FAM[f].many)}</button>`).join('')}</div><p class="sm-fine">Six-stars come only from here, three at a time.</p><div class="sm-list">${D.map(d => `<div class="sm-row big"><span class="sm-pic">${wepArtHTML(d, 64)}</span><span>${smStar(d.s)}<b>${esc(d.name)}</b><small><em>${esc(d.tn)}.</em> ${esc(WEP_SHORT[d.id] || d.tt)}</small></span></div>`).join('')}</div>`; }
function smInfo() { const P = smPool(summonTab), li = (a, b) => `<li><b>${a}</b>${b}</li>`; return `<ul class="sm-how">${li('What fills it', `A ×10 summon without a 6★ fills one segment.${P.k === 'eggs' ? ' A free ×10 counts too.' : ''}`)}${li('What empties it', 'Any ×10 with a 6★ in it, lucky or guaranteed, sets it back to 0.')}${li('×1 summons', 'They change nothing: they neither fill it nor empty it, even with a 6★.')}${li('When it is full', `After ${PITY_N} segments, the next ×10 holds a 6★ for certain. A ×1 does not use it.`)}${P.k === 'eggs' ? li('Twins', `Any egg that brings a 6★ can hold two of them.${st.twinGuaranteeUsed ? '' : ' Your first six-star ever is twins for certain.'}`) : li('Jackpot', `Every 6★, lucky or guaranteed, brings three different six-star weapons at once.`)}${li('Eggs and weapons', 'Each has a count of its own.')}</ul><p class="sm-now">${Math.min(PITY_N, P.miss)} / ${PITY_N} now. ${smLeft(P.miss)}</p>`; }
function smPop() { const k = summonTab, P = smPool(k), nm = P.title.join(' ');
  if (smO.k === 'ask') return `<div class="sm-pop" data-sm="shut"><section class="sm-sheet" role="dialog" aria-modal="true" aria-label="Confirm the summon">${smAskHTML()}</section></div>`;
  const [t, h] = smO.k === 'hist' ? ['History', smHist(k)] : smO.k === 'rew' ? [k === 'weapons' ? 'Weapons you can summon' : 'Pets that can hatch', smRew(k)] : [`6★ ${k === 'weapons' ? 'weapon' : 'pet'} guarantee`, smInfo()];
  return `<div class="sm-pop" data-sm="shut"><section class="sm-sheet tall" role="dialog" aria-modal="true" aria-label="${t}"><header><div><small>${nm}</small><h3>${t}</h3></div><button type="button" class="pm-x" data-sm="shut" aria-label="Back">${PMI.x}</button></header><div class="sm-body">${h}</div></section></div>`; }

/* ---- the summon itself: looked at again, then the pool's own transaction, once ---- */
function smSpend() { if (smBusy || !smO || smO.k !== 'ask') return; const A = smO.Q, Q = smQuote(A.k, A.ten);
  if (Q.why) { smO = null; sfx.wrong(); renderSummon(); toast(Q.why === 'room' ? 'There is no longer room for this summon.' : 'There are no longer enough crystals.', 2600); return; }
  if (!smSame(A, Q)) { smO = { k: 'ask', Q, note: 'Something changed since you opened this. Here are the numbers now.' }; sfx.boop(); renderSummon(); return; }
  smBusy = 1; smO = null; let r = null;
  /* (an error half way: everything the transaction writes goes back to what it was, so nothing is paid for nothing) */
  const K = ['crystals', 'freeTen', 'pity10', 'wpity', 'summons', 'twinGuaranteeUsed', 'twinIntro', 'wpPulls', 'wpLast'], L = ['others', 'twinOwed', 'eggHist', 'weps', 'wepOwed', 'wpHist'], was = {}; K.forEach(q => { was[q] = st[q]; }); L.forEach(q => { was[q] = Array.isArray(st[q]) ? st[q].slice() : st[q]; });
  try { r = Q.k === 'weapons' ? doWepSummon(Q.n) : doSummon(Q.n); } catch (e) { console.error(e); giftWrap.hidden = true; K.concat(L).forEach(q => { st[q] = was[q]; }); try { petsChanged(); saveLocalNow(); updateHud(); } catch (e2) {} r = { ok: false, why: 'error' }; }
  setTimeout(() => { smBusy = 0; }, 400);
  if (!r || !r.ok) { sfx.wrong(); toast(r && r.why === 'error' ? 'The summon did not go through. Nothing was spent.' : r && r.why === 'room' ? 'There is no longer room for this summon.' : 'There are no longer enough crystals.', 3000); renderSummon(); return; }
  $$('.sm-act', sheetEl).forEach(b => { b.disabled = true; }); const p = $('.sm-pop', sheetEl); if (p) p.remove(); }

/* ---- to other pages and back ---- */
/* the way back from here to the Summon page the player left (null: they did not come from it) */
function smBack() { const reopen = (e, L) => () => { if (!st || !sheetWrap.hidden || !giftWrap.hidden) return; e.go(); NAV = L; };
  if (sheetKind !== 'summon' && SM_PAGES[sheetKind]) { const e = navHere(); return e && reopen(e, NAV.slice()); }   /* v717: something bought and opened from the shop itself (v718: the Collection, the Fusion page) */
  let i = -1; NAV.forEach((e, n) => { if (SM_PAGES[e.k]) i = n; }); return i < 0 ? null : reopen(NAV[i], NAV.slice(0, i)); }
function smManage() { if (summonTab !== 'weapons') { if (runTeam) return; openFusion(); return; } const L = NAV.slice(); openWeps(null, null); if (sheetKind === 'team' && pmO && pmO.k === 'eq') pmO.ret = L; }
/* (the weapon window opened from here: its X comes back, 21h) */
function smReturn(L) { pmO = null; navGo = true; try { openSummon('weapons'); } finally { navGo = false; } NAV = L; sfx.boop(); }
/* Escape: what is open over the page, then a page back, then the page (10) */
function smEscape() { if (sheetKind === 'summon' && smO) { smO = null; sfx.boop(); renderSummon(); return true; } if (sheetKind === 'team' && pmO && pmO.ret) { smReturn(pmO.ret); return true; } if (sheetKind === 'shop' && shO) { shO = null; sfx.boop(); renderShop(); return true; } if (sheetKind === 'coll' && clO) { clO = null; sfx.boop(); renderColl(); return true; } if (sheetKind === 'fusion' && fuO) { fuO = null; sfx.boop(); renderFusion(); return true; } return (SM_PAGES[sheetKind] || NAV.some(e => SM_PAGES[e.k] || e.k === 'wallet' || e.k === 'tmenu')) && navBack(); }
sheetEl.addEventListener('click', e => { const b = e.target.closest('[data-sm]'); if (!b || sheetKind !== 'summon' || !st || b.disabled) return; const k = b.dataset.sm; if (k === 'shut' && b.classList.contains('sm-pop') && e.target !== b) return; e.stopPropagation(); sfx.unlock(); if (smBusy) return;
  if (k === 'tab') { if (summonTab === b.dataset.t) return; summonTab = b.dataset.t; smMore = 0; sfx.boop(); renderSummon('glint'); smWarm(); const t = $(`#smT-${summonTab}`); if (t) t.focus({ preventScroll: true }); return; }
  if (k === 'spend') { smSpend(); return; }
  if (k === 'crystals') { const P = smPool(summonTab), Q = [smQuote(P.k, false), smQuote(P.k, true)].find(q => q.why === 'crystals'); sfx.boop(); openCrystalShop(Q && P.room >= Q.n && b.classList.contains('sm-gold') ? Q.cost - Q.cr : 0); return; }
  if (k === 'box') { sfx.boop(); openGiftShop(); return; }
  if (k === 'manage') { sfx.boop(); smManage(); return; }
  if (k === 'ask') { const Q = smQuote(summonTab, b.dataset.n === '10'); if (Q.why) { renderSummon(); return; } smO = { k: 'ask', Q }; }
  else if (k === 'shut') smO = null;
  else if (k === 'more') smMore++;
  else if (k === 'fam') smFam = b.dataset.f;
  else smO = { k };
  const bd = $('.sm-body', sheetEl), y = bd && k === 'more' ? bd.scrollTop : 0, cx = $('.sm-chips', sheetEl), x = cx ? cx.scrollLeft : 0; sfx.boop(); renderSummon(); if (y) $('.sm-body', sheetEl).scrollTop = y; if (k === 'fam') { const c = $('.sm-chips', sheetEl); if (c) c.scrollLeft = x; } }, true);
if (typeof self !== 'undefined') self.SUMMON_UI = { open: openSummon, quote: smQuote, pool: smPool, get tab() { return summonTab; }, get pop() { return smO; }, img: SM_IMG };
