/* ---------- the Rifts tab on the Adventure screen: thirteen rift dungeons across Gaia and twelve Anima gates ----------
   Each rift is fourteen stages (two sections of dungeon, puzzle, dungeon, puzzle, boss, then dungeon, puzzle, dungeon, boss); its seal opens the next rift and its gate. The twelve seals reveal R'lyeh. */
const RIFT_PLAN = [
  { id: 'belfry', n: 1, name: 'The Drowned Belfry', lvl: 10, region: 'The coast', sigil: 'Tide', gate: { anima: 'cancer', name: 'The Oracle Shell', what: 'Answer the great clam\'s three riddles', mins: '1–3' }, icon: 'bell' },
  { id: 'garden', n: 2, name: 'The Garden of Unborn Stars', lvl: 20, region: 'The forest', sigil: 'Bloom', gate: { anima: 'taurus', name: 'The Unbroken Constellation', what: 'Trace every line of three constellations without lifting the thread', mins: '3–6' }, icon: 'blossom' },
  { id: 'dunes', n: 3, name: 'The Mouth Beneath the Dunes', lvl: 30, region: 'The desert', sigil: 'Echo', gate: { anima: 'scorpio', name: 'The Amber Vigil', what: 'Slip the star shards past the watch-stones\' gaze, then face what waits beyond the door', mins: '5–10' } /* v445 AG: the Gate of Scorpio rebuilt (20s, 20s1), its boss beyond */, icon: 'maw' },
  { id: 'sepulchre', n: 4, name: 'The Sepulchre of Borrowed Hours', lvl: 40, region: 'The temporal ruins', sigil: 'Memory', gate: { anima: 'gemini', name: 'Clash of the Twins', what: 'Bait the twin guardians\' fire and ice into the pillars, then face Raziel beyond the gate', mins: '6–12' } /* v468 GP: the Gemini gate rebuilt (20s3, 20s3a), its boss beyond (20s3b) */, icon: 'hourglass' },
  { id: 'aurora', n: 5, name: 'The Pale Aurora', lvl: 50, region: 'The polar mountains', sigil: 'Shelter', gate: { anima: 'capricorn', name: 'The Crownstep Ascent', what: 'Climb a crumbling ice cliff to the crown', mins: '3–4' }, icon: 'arch' },
  { id: 'yuggoth', n: 6, name: 'The Yuggoth Engine', lvl: 60, region: 'The crash site', sigil: 'Charge', gate: { anima: 'aquarius', name: 'The Serpent Sluice', what: 'Turn the valves to flood the sluice, then face Jörmungandr', mins: '6–9' }, icon: 'vessel' },
  { id: 'library', n: 7, name: 'The Library of Unwritten Lives', lvl: 70, region: 'The dream archive', sigil: 'Truth', gate: { anima: 'virgo', name: 'The Oracle\'s Light', what: 'A light-and-mirror logic puzzle, then Gabriel', mins: '6–10' }, icon: 'book' },
  { id: 'moon', n: 8, name: 'The Hollow Moon', lvl: 80, region: 'The lunar islands', sigil: 'Weight', gate: { anima: 'pisces', name: 'The Silverline Basin', what: 'Constellation fishing, then Leviathan', mins: '3–5' }, icon: 'moon' },
  { id: 'basilica', n: 9, name: 'The Basilica of the Unveiled Eye', lvl: 85, region: 'The petrified sanctuary', sigil: 'Veil', gate: { anima: 'libra', name: 'The Suspended Garden', what: 'Guide a pearl by balancing a board', mins: '3–5' }, icon: 'eye' },
  { id: 'colours', n: 10, name: 'The Sea of Fallen Colours', lvl: 90, region: 'The stellar sea', sigil: 'Balance', gate: { anima: 'sagittarius', name: "The Archer's Horizon", what: 'Reflected trick shots', mins: '3–5' }, icon: 'pool' },
  { id: 'choir', n: 11, name: 'The Choir Before Creation', lvl: 95, region: 'The primordial heights', sigil: 'Rhythm', gate: { anima: 'leo', name: 'The Crown Chase', what: 'Cooperative tag', mins: '3–5' }, icon: 'spire' },
  { id: 'threshold', n: 12, name: 'The Cathedral of Uncreation', lvl: 100, region: 'The swallowed mountain', sigil: 'Passage', gate: null, icon: 'egg' },   /* v484 XC: Rift 12 built (20zzk): the id stays 'threshold' (a save's seal, checkpoint and map unlock carry over; formerly "The Threshold of All Doors", sigil "Key"); no gate of its own: the Aries gate is the Caldera's Ramforge */
  { id: 'rlyeh', n: 13, name: "R'lyeh Above the World", lvl: 100, region: 'The sky wound', sigil: null, gate: null, icon: 'city', final: true },
  /* (v386) Rift 0, the introductory rift: open from the start, its seal kept apart from the twelve (no constellation gate, no
     Tower floors behind it, Rift 1 keeps its own rule). Kept last in the list so the twelve keep their places (RIFT_PLAN[n]) */
  { id: 'caldera', n: 0, zero: true, name: 'The Blackfire Caldera', lvl: 1, region: 'The volcano', sigil: 'Ember', gate: { anima: 'aries', name: 'The Ramforge', what: 'Route the living ember through the forge\'s switchyard, then face what waits beyond its door', mins: '3–5' } /* v435 AG: the Gate of Aries (20zza), opened by the caldera's seal */, icon: 'caldera' },
];
const RIFT_MAIN = RIFT_PLAN.filter(r => !r.zero);
if (typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.caldera) RIFT_BY_ID.caldera.trialPuzzle = true;   // (Rift 0: its hand-built trials are its puzzle stages, the generated floors its dungeons)
const riftState = () => (st.rift || (st.rift = { seals: {}, prog: {}, gates: {}, rlyeh: 0 }));
const riftSealed = id => !!riftState().seals[id], sealCount = () => RIFT_PLAN.filter(r => !r.final && !r.zero && riftSealed(r.id)).length;
const riftBuilt = id => !!RIFT_BY_ID[id];
/* the path through the game: the Tower's first ten floors are open from the start; beating floor 10n (its Super Fiend)
   opens Rift n; sealing Rift n opens floors 10n+1 to 10n+10. A rift not built yet is stepped over (the floors after it
   open on the last built one's seal). Nothing already reached is ever closed again: a sealed rift, a rift with a
   checkpoint in it, a floor at or below the best. R'lyeh when all twelve seals are set */
function towerCap() { let cap = 10; for (const r of RIFT_MAIN) { if (r.final || cap >= TOWER_TOP) break; if (!riftBuilt(r.id) || riftSealed(r.id)) cap += 10; else break; } return Math.min(TOWER_TOP, cap); }
function riftOpen(id) { const r = RIFT_PLAN.find(q => q.id === id); if (!r) return false; if (r.final) return sealCount() >= 12; if (r.zero) return true; if (st.unlockAll || riftSealed(id) || (riftState().prog[id] || 0) > 0) return true; return (st.dun.best || 0) >= r.n * 10; }
// why a rift, or a floor, is shut, in a line
function riftLockText(r) { return r.final ? `Revealed when all twelve seals are set (${sealCount()}/12).` : `Beat the boss of Tower floor ${r.n * 10} to open it.`; }
function floorLockText(n) { if (n > TOWER_TOP) return `The Tower ends at floor ${TOWER_TOP}.`; if (n > (st.dun.best || 0) + 1) return `Clear floor ${n - 1} first.`; const b = Math.ceil(n / 10) - 1; let r = RIFT_MAIN.find(q => q.n === b); while (r && !riftBuilt(r.id) && r.n > 1) r = RIFT_PLAN.find(q => q.n === r.n - 1); return r ? `Seal Rift ${r.n}, ${r.name}, to open floors ${b * 10 + 1} to ${b * 10 + 10}.` : `Clear floor ${n - 1} first.`; }
const gateOpen = id => riftSealed(id) || !!st.unlockAll, gateDone = id => !!riftState().gates[id];
/* (QA v386) a puzzle stage's mark on the rift's stage strip: a jigsaw piece (the dungeons keep the door, the bosses the sword) */
const RIFT_PUZ_ICO = `<svg ${IS}><path d="M4 8h4.2a2.2 2.2 0 1 1 4.1 0H16v3.7a2.2 2.2 0 1 1 0 4.1V20H4v-4.2a2.2 2.2 0 1 0 0-4.1z" fill="#E9B949"/></svg>`;
let riftSel = 'belfry';   /* (v386: the caldera is shown first while it is unsealed: renderRift picks it) */
const riftScroll = $('#riftScroll'), riftInner = $('#riftInner');
/* the landmark silhouettes */
function riftIconSVG(icon, sealed, big) {
  const c = sealed ? '#D9B35F' : '#B983F5', k = sealed ? '#7A5A14' : '#4A2D7A';
  const body = {
    bell: `<path d="M20 44l6-20 4-8 4 8 6 20z" fill="${c}" stroke="#2B2433" stroke-width="2.5" stroke-linejoin="round" transform="rotate(-8 30 30)"/><path d="M24 36h14" stroke="${k}" stroke-width="2"/>`,
    blossom: `<circle cx="30" cy="30" r="7" fill="#FFE9A8" stroke="#2B2433" stroke-width="2.5"/>${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="30" cy="16" rx="5" ry="9" fill="${c}" stroke="#2B2433" stroke-width="2.5" transform="rotate(${a} 30 30)"/>`).join('')}`,
    maw: `<path d="M8 40q22-30 44 0z" fill="${c}" stroke="#2B2433" stroke-width="2.5"/><path d="M14 36l4-8 4 8 4-8 4 8 4-8 4 8 4-8 4 8" fill="#FFF4D0" stroke="#2B2433" stroke-width="2"/>`,
    hourglass: `<path d="M18 12h24l-10 18 10 18H18l10-18z" fill="${c}" stroke="#2B2433" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 12h32M14 48h32" stroke="#2B2433" stroke-width="3"/>`,
    arch: `<path d="M12 48V30a18 18 0 0 1 36 0v18h-8V30a10 10 0 0 0-20 0v18z" fill="${c}" stroke="#2B2433" stroke-width="2.5" stroke-linejoin="round"/>`,
    vessel: `<ellipse cx="30" cy="34" rx="22" ry="9" fill="${c}" stroke="#2B2433" stroke-width="2.5" transform="rotate(-15 30 34)"/><circle cx="30" cy="30" r="6" fill="${k}" stroke="#2B2433" stroke-width="2"/>`,
    book: `<path d="M10 16h18v30H10zM32 16h18v30H32z" fill="${c}" stroke="#2B2433" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 24h10M14 30h10M36 24h10M36 30h10" stroke="${k}" stroke-width="2"/>`,
    moon: `<circle cx="30" cy="30" r="18" fill="${c}" stroke="#2B2433" stroke-width="2.5"/><circle cx="30" cy="30" r="8" fill="#1C1636" stroke="#2B2433" stroke-width="2"/>`,
    eye: `<path d="M8 30q22-22 44 0q-22 22-44 0z" fill="${c}" stroke="#2B2433" stroke-width="2.5"/><circle cx="30" cy="30" r="6" fill="${k}" stroke="#2B2433" stroke-width="2"/><path d="M12 24q18 10 36 0" stroke="#FFFFFF" stroke-width="2" fill="none" opacity=".7"/>`,
    pool: `<ellipse cx="30" cy="36" rx="22" ry="9" fill="${c}" stroke="#2B2433" stroke-width="2.5"/><path d="M22 28l2-8 2 8M36 30l2-10 2 10" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>`,
    spire: `<path d="M24 48l6-36 6 36z" fill="${c}" stroke="#2B2433" stroke-width="2.5" stroke-linejoin="round"/><path d="M26 40h8M27 32h6M28 24h4" stroke="${k}" stroke-width="2"/>`,
    doors: `${[0, 1, 2].map(i => `<rect x="${10 + i * 15}" y="18" width="10" height="28" rx="5" fill="${c}" stroke="#2B2433" stroke-width="2.5"/>`).join('')}`,
    /* v484 XC: the Cathedral of Uncreation: a split egg, two ribs round a black opening, a gold path */
    egg: `<path d="M27 8C15 12 8 26 9 40c1 6 4 10 8 12l10-4z" fill="${sealed ? c : '#E5DFC9'}" stroke="#2B2433" stroke-width="2.5" stroke-linejoin="round"/><path d="M33 8c12 4 19 18 18 32-1 6-4 10-8 12l-10-4z" fill="${sealed ? c : '#E5DFC9'}" stroke="#2B2433" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="30" cy="34" rx="8" ry="13" fill="#171222" stroke="#2B2433" stroke-width="2"/><path d="M19 22q-5 12 1 24M41 22q5 12-1 24" fill="none" stroke="${k}" stroke-width="2" stroke-linecap="round"/><path d="M28 54l2-12 2 12z" fill="#E6CD92" stroke="#2B2433" stroke-width="1.2" stroke-linejoin="round"/><circle cx="30" cy="27" r="1.6" fill="#9CF0DE"/>`,
    caldera: `<path d="M6 50l14-26h20l14 26z" fill="#3A2A30" stroke="#2B2433" stroke-width="2.5" stroke-linejoin="round"/><path d="M20 24q10 6 20 0" fill="none" stroke="#FF6A1E" stroke-width="3"/><path d="M27 30l3 14 3-14" fill="#FF8A3D" stroke="#2B2433" stroke-width="1.5"/><path d="M14 44l4-9 3 9z M42 44l3-8 4 8z" fill="${c}" stroke="#2B2433" stroke-width="1.6"/>`,
    city: `<path d="M8 48l8-22 6 10 8-28 8 30 6-12 8 22z" fill="#1C3A2E" stroke="#2B2433" stroke-width="2.5" stroke-linejoin="round"/><circle cx="30" cy="14" r="4" fill="#7FFFD4"/>`,
  }[icon] || '';
  return `<svg viewBox="0 0 60 60" width="${big ? 60 : 44}" height="${big ? 60 : 44}" aria-hidden="true">${body}</svg>`;
}
/* v731 the page made anew (the user: "redesign this rift dungeon menu to be contemporary and sleek like the other menu, glass design and contemporary"): the Party screen's glass (styles '.rx'), each rift with its own place on the world map's painting (assets/gaia/gaia.webp: RIFT_SPOT = the middle and the breadth of the piece, in its 1024 x 1536 points) */
const RIFT_SPOT = { caldera: [738, 150, 330, '#FF8A4C'], belfry: [92, 735, 200, '#6FC7E8'], garden: [298, 1095, 230, '#D9A2FF'], dunes: [740, 1060, 300, '#F0B868'], sepulchre: [905, 780, 240, '#F3D08A'], aurora: [125, 218, 230, '#8FE3FF'], yuggoth: [685, 295, 240, '#7FE6F2'], library: [150, 1100, 190, '#C79BFF'], moon: [905, 1365, 230, '#FFDF8E'], basilica: [662, 540, 260, '#D6A8FF'], colours: [925, 90, 190, '#FF9FC0'], choir: [412, 145, 200, '#FFE29A'], threshold: [244, 62, 250, '#B79BFF'], rlyeh: [518, 905, 330, '#63E0C2'], tower: [868, 600, 230, '#D77BFF'] };
const riftArtURL = () => { let web = false; try { web = /github\.io$/.test(location.hostname); } catch (e) {} return `${web ? 'gaia/' : 'assets/gaia/'}gaia.webp?v=2`; };
/* a piece of the painting as a background; asp: breadth to height of the box it fills, k: wider (1.3) or closer */
function riftArt(id, asp, k) { const q = RIFT_SPOT[id] || RIFT_SPOT.tower, w = Math.min(1024, q[2] * (k || 1)), h = w / asp, pc = (v, L, m) => (Math.max(0, Math.min(1, (v - m / 2) / (L - m))) * 100).toFixed(2); return `background-image:url(${riftArtURL()});background-size:${(102400 / w).toFixed(1)}% auto;background-position:${pc(q[0], 1024, w)}% ${pc(q[1], 1536, h)}%`; }
function renderRift() {
  if (!mapOpen || !st) return; { const e = $('#mapEnergy b'); if (e) e.textContent = Math.round(st.energy) + '%'; }
  const RS = riftState(), seals = sealCount();
  if (!renderRift.picked) { renderRift.picked = true; if (!riftSealed('caldera')) riftSel = 'caldera'; }
  const sel = RIFT_PLAN.find(r => r.id === riftSel) || RIFT_PLAN[0], open = riftOpen(sel.id), sealed = riftSealed(sel.id), built = riftBuilt(sel.id), Rf = RIFT_BY_ID[sel.id];
  const at = Rf ? riftOn(Rf, Math.min((sealed ? (RS.replay || {})[sel.id] : RS.prog[sel.id]) || 0, Rf.stages.length - 1)) : 0, begun = !!Rf && at > 0, PICK = !!st.unlockAll && built && open;   /* (v429 DV) the developer's unlock: any stage of a rift can be played straight away. v466 CF: a sealed rift has a replay checkpoint of its own */
  /* the way through it: its sections, each stage a lamp of glass; the bosses larger */
  const secs = []; if (Rf) riftRoute(Rf).forEach(i => { const s = Rf.label ? 1 : riftStagePos(Rf, i).sec; (secs[s - 1] = secs[s - 1] || []).push(i); });
  const lamp = i => { const S2 = Rf.stages[i], boss = S2.kind === 'boss', puz = S2.kind === 'puzzle' && !(S2.trial && !Rf.trialPuzzle) /* v392 B1: a rift's dungeon-like trials keep the door */, c = `${boss ? ' boss' : ''}${sealed || i < at ? ' done' : ''}${i === at && open && (begun || !sealed) ? ' now' : ''}`, t = `${riftNo(Rf, i)}. ${S2.name}`; return `<${PICK ? `button type="button" data-rift="stage" data-i="${i}"` : 'span'} class="rx-st${c}" title="${esc(t)}" aria-label="${esc(t)}${PICK ? ', play this stage' : ''}">${boss ? PMI.crown : puz ? RX_I.puz : RX_I.door}</${PICK ? 'button' : 'span'}>`; };
  const way = Rf ? `<div class="rx-way">${secs.filter(Boolean).map((L, k) => `<div class="rx-sec" style="--n:${L.length}">${secs.length > 1 ? `<small>${['I', 'II', 'III', 'IV', 'V'][k]}</small>` : ''}<div>${L.map(lamp).join('')}</div></div>`).join('')}</div>` : '';
  const S2 = Rf && Rf.stages[at], text = sealed ? `The ${esc(sel.sigil || '')} Sigil is yours.` : !open ? esc(riftLockText(sel)) : !built ? 'This rift is not built yet.' : esc(Rf.blurb || 'Dungeons, trials and three great bosses.');
  const hero = `<section class="rx-hero" style="--rc:${(RIFT_SPOT[sel.id] || [])[3]}"><div class="rx-art"><span class="rx-pt${open ? '' : ' off'}" style="${riftArt(sel.id, 1.75, 1.12)}"></span><span class="rx-chip ${sealed ? 'seal' : open ? 'open' : 'lock'}">${sealed ? PMI.ok : open ? '' : ICON.lock}${sealed ? 'Sealed' : open ? (begun ? 'In progress' : 'Open') : 'Locked'}</span><div class="rx-t"><small>${sel.final ? 'The sky wound' : `Rift ${sel.n} · ${esc(sel.region)}`}</small><h2>${esc(sel.final && !open ? '???' : sel.name)}</h2></div><em class="rx-lv"><small>Level</small>${sel.lvl}</em></div>
    <div class="rx-b"><p>${text}</p>${way}${Rf && open && (begun || !sealed) ? `<div class="rx-now"><span>${riftNo(Rf, at)}<i>/${riftN(Rf)}</i></span><div><small>${begun ? 'You are at' : 'It begins with'} · ${esc(riftStageLabel(Rf, at))}</small><b>${esc(S2.name)}</b></div></div>` : ''}${PICK ? '<p class="rx-dev">Developer: tap any stage to play it.</p>' : ''}
    ${open && built ? `<div class="rx-acts">${begun && sealed ? `<button class="rx-btn" type="button" data-rift="restart">Start over</button>` : ''}<button class="rx-btn gold" type="button" data-rift="enter">${ICON.play}${begun ? 'Continue' : sealed ? 'Enter again' : 'Enter'}</button></div>` : ''}</div></section>`;
  /* the path: the Tower, ten floors at a time, before each rift, in the order they are played */
  const best = st.dun.best || 0, tower = b => { const lo = b * 10 + 1, hi = Math.min(TOWER_TOP, b * 10 + 10), o = dunFloorOpen(lo), n = Math.max(0, Math.min(10, best - lo + 1)), done = n >= 10; return `<button class="rx-tw${done ? ' done' : o ? '' : ' lock'}" type="button" data-rift="tower" data-n="${b}" aria-label="Tower floors ${lo} to ${hi}, ${done ? 'cleared' : o ? `${n} of 10 cleared` : 'locked'}"><span class="rx-ring" style="--p:${n * 10}">${done ? PMI.ok : o ? `${n}<i>/10</i>` : ICON.lock}</span><small>Tower</small><b>${lo}–${hi}</b></button>`; };
  const card = r => { const o = riftOpen(r.id), s = riftSealed(r.id), hid = r.final && !o, R2 = RIFT_BY_ID[r.id], p = R2 && !s ? riftOn(R2, Math.min(RS.prog[r.id] || 0, R2.stages.length - 1)) : 0; return `<button class="rx-card${r.id === riftSel ? ' on' : ''}${o ? '' : ' lock'}" type="button" data-rift="sel" data-id="${r.id}" aria-pressed="${r.id === riftSel}" style="--rc:${RIFT_SPOT[r.id][3]}"><span class="rx-pic" style="${riftArt(r.id, r.zero || r.final ? 4.1 : 2.9, r.zero || r.final ? 1.7 : 1.35)}"></span><span class="rx-ct"><small>${hid ? 'The sky wound' : `${r.final ? 'The last' : `Rift ${r.n}`} · Lv ${r.lvl}`}</small><b>${hid ? '???' : esc(r.name)}</b></span><em class="${s ? 'seal' : o ? 'open' : 'lock'}">${s ? PMI.ok : o ? (p ? `${riftNo(R2, p)}/${riftN(R2)}` : riftBuilt(r.id) ? 'Open' : 'Soon') : ICON.lock}</em></button>`; };
  const z = RIFT_PLAN.find(r => r.zero), path = (z ? `<div class="rx-row one">${card(z)}</div>` : '') + RIFT_PLAN.filter(r => !r.zero).map(r => (r.final || r.n > 12 ? `<div class="rx-row one">${card(r)}</div>` : `<div class="rx-row">${tower(r.n - 1)}${card(r)}</div>`)).join('');
  /* v435 AG: Rift 0's gate first; a gate not built yet whose Anima a built gate already gives (Rift 12's old plan for Aries) is left off the list (its data kept) */
  const G = RIFT_PLAN.filter(r => r.gate && (RIFT_GATES[r.id] || !RIFT_PLAN.some(q => q !== r && q.gate && q.gate.anima === r.gate.anima && RIFT_GATES[q.id]))).sort((a, b) => (b.zero ? 1 : 0) - (a.zero ? 1 : 0)), gates = G.map(r => { const A = ANIMAS[r.gate.anima], o = gateOpen(r.id), d = gateDone(r.id), bl = !!RIFT_GATES[r.id], img = typeof AnimaPortrait !== 'undefined' && AnimaPortrait.tile ? AnimaPortrait.tile(r.gate.anima) : null;
    return `<div class="rx-gate${d ? ' done' : o ? ' open' : ' lock'}" style="--gc:${A ? A.color : '#FFE37A'}"><span class="rx-an">${img ? `<img src="${img}" alt="" loading="lazy" draggable="false">` : RX_I.door}${d ? `<i>${PMI.ok}</i>` : o ? '' : `<i class="l">${ICON.lock}</i>`}</span><div><small>${esc(A ? `${A.sign} · ${A.name}` : r.gate.anima)}</small><b>${esc(r.gate.name)}</b><p>${o ? `${esc(r.gate.what)}. ${r.gate.mins} min` : `Seal ${esc(r.name)} first`}</p></div>${o && bl ? `<button class="rx-btn sm${d ? '' : ' gold'}" type="button" data-rift="gate" data-id="${r.id}">${d ? 'Replay' : 'Trial'}</button>` : o ? '<em>Soon</em>' : ''}</div>`; }).join('');
  const bar = (n, m) => `<i class="rx-bar"><b style="width:${Math.round(n / m * 100)}%"></b></i>`;
  riftInner.innerHTML = `${hero}<div class="rx-h"><h3>Your path</h3>${bar(seals, 12)}<span>${seals}/12 sealed</span></div><div class="rx-path">${path}</div><div class="rx-h"><h3>Anima gates</h3>${bar(G.filter(r => gateDone(r.id)).length, G.length)}<span>${G.filter(r => gateDone(r.id)).length}/${G.length} unlocked</span></div><div class="rx-gates">${gates}</div>
    <p class="rx-end">Gaia's sky has split along the Great Rift. Every rift you seal adds a sigil to the lattice around Gaia and opens that rift's Anima gate.</p>`;
}
const RX_I = (() => { const s = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`; return { door: s('<path d="M6 21V11a6 6 0 0112 0v10M4 21h16M14.500 14v1.500"/>'), puz: s('<path d="M4 8h4.200a2.200 2.200 0 114.100 0H16v3.700a2.200 2.200 0 110 4.100V20H4v-4.200a2.200 2.200 0 100-4.100z"/>') }; })();
riftInner.addEventListener('click', e => {
  const b = e.target.closest('[data-rift]'); if (!b) return; sfx.unlock();
  const k = b.dataset.rift;
  if (k === 'sel') { riftSel = b.dataset.id; sfx.boop(); renderRift(); riftScroll.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); }
  else if (k === 'tower') { const lo = +b.dataset.n * 10 + 1; if (!dunFloorOpen(lo)) { toast(floorLockText(lo)); sfx.wrong(); return; } dunSel = Math.min(Math.max(lo, (st.dun.best || 0) + 1), lo + 9, TOWER_TOP); if (!dunFloorOpen(dunSel)) dunSel = lo; sfx.boop(); setMapTab('dungeon'); }
  else if (k === 'enter') startRift(riftSel);
  else if (k === 'stage') { if (!st.unlockAll) return; startRift(riftSel, +b.dataset.i); }   /* (v429 DV) */
  else if (k === 'restart') { riftState().prog[riftSel] = 0; if (riftSel === 'rlyeh' && typeof R13 !== 'undefined') R13.freshRun();   /* v571 R13: a deliberately fresh run rolls again */ if (riftState().replay) delete riftState().replay[riftSel]; /* v466 CF */ sfx.boop(); renderRift(); }
  else if (k === 'gate') startGate(b.dataset.id);
});
/* into a rift: its next stage */
function startRift(id, stage, auto) {
  const dev = devPass('rift', id);   // v489 DV: a run from the developer's Level chooser (09b): any stage, no lock, no energy
  if (!(riftOpen(id) || dev) || !riftBuilt(id)) return;
  if (!st.unlockAll && !dev && !auto && st.energy < 8) { tiredToast(); return; }   // (R13 RM: auto, a rift's own transfer within a run: a teleporter, the way home; no energy, no Start panel)
  const RS = riftState(), Rf = RIFT_BY_ID[id]; if (stage == null) stage = Math.min((riftSealed(id) ? (RS.replay || {})[id] : RS.prog[id]) || 0, Rf.stages.length - 1); stage = riftOn(Rf, stage);   /* v731: never one that was taken out */   // v466 CF: (a sealed rift: its replay checkpoint)
  const S = riftDef(id, stage);
  S.party = fieldParty() /* v682 HERO */.map(p => { const k = petKit(p); k.name = p.name; return { p, kit: k }; });
  S.pet = S.party[0].kit; const teamAnima = animaKitFor(partyPets()); S.party.forEach(m => { m.kit.anima = teamAnima; });
  riftSel = id; if (auto) S.autoGo = true;
  launchArc(DUN_W, S, 0, 1000 + stage, 'dungeon', Rf.name, `${riftStageLabel(Rf, stage)} · ${Rf.stages[stage].name}`);
}
function riftReadyHTML(S) {
  const K = S.pet, st2 = K.stats, R = S.rift, Rf = RIFT_BY_ID[R.id], S2 = Rf.stages[R.stage], B = BIOMES[S.biome], zero = !!(RIFT_PLAN.find(r => r.id === R.id) || {}).zero;   // (QA v386: Rift 0's own wording: a champion, no Tower comparison)
  return `<div class="ar-card dun-ready" style="--acc:${B.accent}"><p class="eyebrow">${esc(Rf.name)} · stage ${riftNo(Rf, R.stage)} of ${riftN(Rf)} · ${riftStageLabel(Rf, R.stage)}</p><h2>${esc(S2.name)}</h2>
    <p class="ar-goal">${esc(S2.kind === 'boss' ? `${S.bossName} waits ahead: a fight of ${S.fiend ? S.fiend.bars : '?'} health bars${zero ? '' : `, as hard as the Tower's Super Fiend of floor ${S.n}`}. Read the marks on the ground.` : zero && S2.kind === 'fight' ? 'Clear the dungeon: every monster and its champion' : S2.goal || '')}</p>${S2.how ? `<p class="note" style="text-align:left">${esc(S2.how)}</p>` : ''}
    <p class="note dr-facts">Recommended level ${Rf.lvl} · ${esc(Rf.aff.map(a => E8[a] ? E8[a].name : a).join(' and '))}${S2.kind === 'puzzle' ? ' · stand beside a wheel or lever for a moment to use it' : S2.kind === 'fight' ? (zero ? ' · a floor of the rift: packs of its brood and a champion' : S2.noMini ? ' · a floor of the rift: packs of its brood' /* v485 YC: a dungeon with no mini boss (Rift 12's) */ : ' · a floor of the rift: packs of its brood and a mini boss') : ''}</p>
    <div class="dr-stats"><span>Level <b>${st2.L}</b></span><span class="hp">HP <b>${st2.hp}</b></span><span class="mp">MP <b>${st2.mp}</b></span></div>
    <button class="btn primary" type="button">${ICON.play}Start</button></div>`;
}
/* the end of a stage: rewards, the checkpoint, the seal */
function riftFinish(win, msg, data) {
  const S = arc.api.def, R = S.rift, Rf = RIFT_BY_ID[R.id], RS = riftState(), lv0 = (st.dlv || 1) - (data.lvls || 0), last = R.stage === (Rf.lastStage != null ? Rf.lastStage : Rf.stages.length - 1);
  /* (R13 RM) a rift's own flow between stages (R'lyeh: Rf.flow): 'teleport' (a door's dungeon won at its last kill: what was picked up
     is banked and the party carried straight into its guardian's room, no panel, no energy), 'return' (a guardian's room won: the
     rewards once, then back to the hall by itself) */
  const flow = win && Rf.flow ? Rf.flow(R.stage) : null;
  /* v571 R13: a rift with a hub (R'lyeh's Hall of Three Doors): a won stage leads where Rf.nextAfter says; the hall itself is no
     stage of its own (no rewards, no panel): walking through its open door goes straight into that door's dungeon */
  if (win && Rf.onWin) { try { Rf.onWin(R.stage); } catch (e) {} }
  if (win && Rf.hub === R.stage && Rf.nextAfter) { const nx = Rf.nextAfter(R.stage); RS.prog[R.id] = nx; saveSoon(); setTimeout(() => { if (!arc.open) return; closeArcade(true); startRift(R.id, nx); }, 350); return; }
  if (flow === 'teleport') { const nx = Rf.nextAfter(R.stage);
    st.dun.runs = (st.dun.runs || 0) + 1; st.dun.kills = (st.dun.kills || 0) + (data.kills || 0); st.coins += Math.round((data.coins || 0) * coinMul());   // (the experience was earned in play)
    if (typeof wepMatLines === 'function') wepMatLines(data.mats); if ((data.accs || []).length) accBank(data.accs.slice()); if ((data.gems || []).length) bankGems(data.gems.slice());
    if (riftSealed(R.id)) (RS.replay || (RS.replay = {}))[R.id] = nx; else RS.prog[R.id] = nx;
    try { saveLocalNow(); } catch (e) { saveSoon(); } updateHud();
    setTimeout(() => { if (!arc.open) return; closeArcade(true); startRift(R.id, nx, true); }, 250); return; }
  st.dun.runs = (st.dun.runs || 0) + 1; st.dun.kills = (st.dun.kills || 0) + (data.kills || 0);
  const lines = [], coins = Math.round(((data.coins || 0) + (win ? 20 + 3 * Rf.lvl : 0)) * coinMul());
  if (typeof wepMatLines === 'function') lines.push(...wepMatLines(data.mats));   // v564 WP: the smith's materials come home, win or lose
  st.coins += coins; lines.push([ICON.coin, `+${coins} coins`]);
  const once = !win || !Rf.payOnce || Rf.payOnce(R.stage);   // (R13 RM: a guardian's clear pays once a run, however often its room is won)
  let xp = data.xp || 0; if (win && once) { const bonus = 25 + 4 * Rf.lvl * (R.kind === 'boss' ? 2 : 1); dunAddXP(bonus); xp += bonus; }
  if (xp) lines.push([ICON.sparkle, `+${fmtNum(xp)} experience`]);
  if ((st.dlv || 1) > lv0) lines.push([ICON.star, `Level up! ${st.name} is level ${st.dlv}`]);
  const accs = (data.accs || []).slice(); if (accs.length) { const got = accBank(accs); got.kept.slice(0, 4).forEach(a => lines.push([accSVG(a), `${ACC_R[a.r].name} ${accName(a)}`])); }
  /* v480 MG: the evolution gemstones (the arcade stages that gave them are gone): the ones picked up in the stage, a cleared
     fight or puzzle's chance of one, one for every boss beaten, and a Starstone for a first seal (gemDrops, 11-map.js) */
  const gemsWon = win ? (data.gems || []).slice() : [];
  if (win && once) gemsWon.push(...gemDrops(R.kind === 'boss' || last ? 'boss' : 'stage', { got: gemsWon.length, lv: Rf.lvl }));
  let sealedNow = false;
  /* (R13 CT) a final stage that recorded its own first clear at the boss's death (R'lyeh: the clear, the campaign victory and the seal's
     rewards banked before its skippable ending, so a skip or a closed app loses nothing): its lines, shown once here, nothing given twice */
  const preClaim = win && last && Rf.claim ? (() => { try { return Rf.claim(); } catch (e) { return null; } })() : null;
  if (win) {
    if (!riftSealed(R.id)) RS.prog[R.id] = riftNext(Rf, R.stage);   // (v571 R13: a hub's own order)
    /* v466 CF (the user: "I can't seem to progress any further after the puzzle 1 stage"): a sealed rift's checkpoint stays at
       its start for good (the seal resets it), so a replay left after Puzzle 1 (the Lobby, a reload, the app closed) began
       again at Dungeon 1 every time. A sealed rift now keeps a replay checkpoint of its own: the stage after the last one won,
       back to the start once its last boss falls; Enter takes the player there; Start over clears it */
    else { const RP = RS.replay || (RS.replay = {}); if (last) delete RP[R.id]; else RP[R.id] = riftNext(Rf, R.stage); /* (R13 CT: a hub's own order on a replay: a door leads back to the hall) */ }
    if (last) {
      if (preClaim) { sealedNow = true; lines.push(...preClaim); }
      else if (!riftSealed(R.id)) { sealedNow = true; gemsWon.push(...gemDrops('seal')) /* v480 MG */; RS.seals[R.id] = 1; RS.prog[R.id] = 0; st.crystals = (st.crystals || 0) + 330; lines.push([ICON.crystal, '+330 crystals for the seal']);
        const SPECIAL = { colours: 'orbit', basilica: 'veil', choir: 'bell', caldera: 'ember', belfry: 'tide' /* v391 B1 */, threshold: 'halo' /* v484 XC: the Unborn Halo */ }[R.id], acc = SPECIAL === 'ember' ? rollAccessory(1, { r: 2, t: ACC_SPECIAL.ember.t }) /* (QA v386: Rift 0's charm a beginner's reward: Rare, starter stats) */ : SPECIAL ? rollAccessory(Math.round(Rf.lvl / 2), { bonus: 30, min: 4, t: ACC_SPECIAL[SPECIAL].t }) : rollAccessory(Math.round(Rf.lvl / 2), { bonus: 20, min: 2 }); if (SPECIAL) acc.sp = SPECIAL; acc.n = `${Rf.sigil} ${acc.n || ''}`.trim(); const got = accBank([acc]); got.kept.forEach(a => lines.push([accSVG(a), a.sp ? `${ACC_R[a.r].name} ${accName(a)}: ${ACC_SPECIAL[a.sp].what}` : `A ${Rf.sigil}-themed accessory: ${ACC_R[a.r].name} ${accName(a)}`]));
        const PL = RIFT_PLAN.find(r => r.id === R.id);
        if (PL.zero) { lines.push([ICON.trophy, `The ${Rf.sigil} Sigil is yours: the caldera is sealed`]); if (PL.gate && RIFT_GATES[PL.id]) lines.push([ICON.door, `${PL.gate.name} is open: a trial for the ${ANIMAS[PL.gate.anima].name}`]); }   // v435 AG
        else { lines.push([ICON.trophy, `The ${Rf.sigil} Sigil joins the lattice (${sealCount()}/12)`]); if (PL.gate) /* v484 XC: Rift 12 has no gate of its own */ lines.push([ICON.door, `${PL.gate.name} is open: a trial for the ${ANIMAS[PL.gate.anima].name}`]); }
        const nx = PL.zero || (RIFT_PLAN[Rf.n] || {}).final /* v484 XC: R'lyeh has its own line below */ ? null : RIFT_PLAN[Rf.n]; if (PL.zero) lines.push([ICON.map, riftOpen('belfry') ? 'The Drowned Belfry is open on the map' : 'The Drowned Belfry opens once Tower floor 10 is beaten']); if (nx) lines.push([ICON.map, `${nx.name} is open on the map`]); if (sealCount() >= 12) { RS.rlyeh = 1; lines.push([ICON.star, "R'lyeh rises above the world"]); } }
      else { st.crystals = (st.crystals || 0) + 60; lines.push([ICON.crystal, '+60 crystals (the rift is already sealed)']); }
    }
    if (typeof HERO_JOBS !== 'undefined' && HERO_JOBS) HERO_JOBS.check(true).forEach(q => lines.push([ICON.star, `${q.name} unlocked: a new job, in Pets & Team`]));   /* v723 */
    /* v480 MG: a cleared stage before the last pays the crystals the arcade stages used to (CRYSTALS_PER_STAGE), and, with
       the mini-games' whole bond level per play gone, a third of a bond level for the party (was a sixth), as a Tower floor */
    if (!last && once) { st.crystals = (st.crystals || 0) + CRYSTALS_PER_STAGE; lines.push([ICON.crystal, `+${CRYSTALS_PER_STAGE} crystals`]); }
    if (!once) lines.push([ICON.trophy, 'Already cleared this run: its rewards were given once']);
    lines.push(...bankGems(gemsWon));
    if (once && typeof wepRewardLines === 'function') lines.push(...wepRewardLines(R.kind === 'boss' ? 1 : 0, last));   // v561 WP: each boss stage a 20% weapon; the whole rift cleared (its last stage) one more
    if (once) { const team = partyPets(); team.forEach(p => addBondTo(p, Math.round(bondLevelOf(p) / 3))); lines.push([ICON.heart, '+1/3 bond level for the party']); }
  } else { addXP(3); lines.push([ICON.heart, '+3 bond for trying']); }
  saveSoon(); updateHud();
  const nextStage = win && !last ? riftNext(Rf, R.stage) : null;
  const showEnd = () => {   /* v484 XC: named, so Rift 12's reveal (below) can play before it */
    if (!arc.open) return;
    const guard = flow === 'return' ? Rf.stages[R.stage].guardian : null;   // (R13 RM: a guardian's room)
    arcPanel.innerHTML = `<div class="ar-card end dun-end"><p class="eyebrow">${esc(Rf.name)} · ${riftStageLabel(Rf, R.stage)}</p><h2>${win ? (last ? (sealedNow ? 'The rift is sealed!' : 'Sealed again') : guard ? `${esc(guard)} defeated!` : R.kind === 'boss' ? `${esc(S.bossName)} defeated!` : R.kind === 'fight' ? 'Dungeon cleared!' : 'Puzzle solved!') : 'The party fell'}</h2>
      ${win ? '' : `<p class="ar-goal">${esc(msg || 'The stage restarts from its start; the earlier stages stay done.')}</p>`}
      <div class="dr-stats"><span>Monsters <b>${data.kills || 0}</b></span><span>Best combo <b>${data.combo || 0}</b></span><span>Level <b>${st.dlv}</b></span></div>
      <ul class="rewards">${lines.map(l => `<li>${l[0] || ''}<span>${esc(l[1])}</span></li>`).join('')}</ul>${guard ? '<p class="note r13-home">Returning to the Hall of Three Doors…</p>' : ''}
      <div class="ar-row"><button class="btn" type="button" data-arc="map">${ICON.door}Lobby</button>${guard ? '' : `<button class="btn" type="button" data-arc="retry">${win ? 'Replay stage' : 'Retry'}</button>`}${nextStage != null ? `<button class="btn primary" type="button" data-arc="next">${esc(Rf.stages[nextStage].name)}${ICON.play}</button>` : ''}</div></div>`;
    arcPanel.hidden = false; if (win) sfx.fanfare();
    // (R13 RM) the way home by itself: the hall, beside the die, a few seconds after the rewards (Lobby or Next first: theirs)
    if (guard && nextStage != null) { const tok = riftFinish.home = {}; setTimeout(() => { if (riftFinish.home !== tok || !arc.open || arc.state !== 'end' || arcPanel.hidden) return; closeArcade(true); startRift(R.id, nextStage, true); }, 4200); }
  };
  /* v484 XC: the twelfth rift's first seal: the reveal of R'lyeh plays before the end panel (skippable). The seal, the reward
     and st.rift.rlyeh are already set above and written now, so a skip, a reload or a closed app loses nothing */
  if (sealedNow && R.id === 'threshold' && typeof CATH_FINALE !== 'undefined' && CATH_FINALE.reveal) { try { saveLocalNow(); } catch (e) {} setTimeout(() => { if (!arc.open) return; try { CATH_FINALE.reveal({ rlyeh: !!RS.rlyeh, seals: sealCount() }, showEnd); } catch (e) { showEnd(); } }, 450); }
  else setTimeout(showEnd, win ? 450 : 650);
}

/* ---- the Anima gates: short pet activities, one beside each rift ---- */
function startGate(id) {
  const dev = devPass('gate', id);   // v489 DV: (the Level chooser, 09b)
  const G = RIFT_GATES[id]; if (!G || !(gateOpen(id) || dev)) return;
  if (!st.unlockAll && !dev && st.energy < 8) { tiredToast(); return; }
  const S = riftDef(id, 0); S.rift = { id, stage: -1, kind: 'gate', name: G.name, total: 1, gate: true }; S.bossKind = BOSSES[0]; S.bossName = ''; S.boss = false; S.biome = G.biome || S.biome; S.band = null; S.rules = null; Object.assign(S, { rooms: 1, pack: 0, packsPer: 0, maxMons: 60, types: [], nests: 0, elite: 0, gremlin: 0, shrines: 0, hazards: false, traps: 0, stones: 0, events: false });   // (a gate is a trial: no floor rules, no rolled packs)
  S.party = fieldParty() /* v682 HERO */.map(p => { const k = petKit(p); k.name = p.name; return { p, kit: k }; });
  S.pet = S.party[0].kit; const teamAnima = animaKitFor(partyPets()); S.party.forEach(m => { m.kit.anima = teamAnima; });
  riftSel = id;
  launchArc(DUN_W, S, 0, 2000, 'dungeon', G.name, `Anima gate · ${ANIMAS[RIFT_PLAN.find(r => r.id === id).gate.anima].name}`);
}
function gateReadyHTML(S) {
  const G = RIFT_GATES[S.rift.id], P = RIFT_PLAN.find(r => r.id === S.rift.id), A = ANIMAS[P.gate.anima];
  return `<div class="ar-card dun-ready" style="--acc:${A.color}"><p class="eyebrow">Anima gate · ${esc(A.sign)} · ${esc(A.name)}</p><h2>${esc(G.name)}</h2><p class="ar-goal">${esc(G.goal)}</p>${(riftState().gck || {})[S.rift.id] ? '<p class="note">Checkpoint: the gate stands open · the trial is not replayed</p>' /* v468 GP */ : ''}<p class="note dr-facts">${esc(G.how)}</p><button class="btn primary" type="button">${ICON.play}Begin</button></div>`;
}
/* a trial done: the Anima unlocked once, through the existing collection; the bond scene */
function gateFinish(win, msg, data) {
  const S = arc.api.def, id = S.rift.id, P = RIFT_PLAN.find(r => r.id === id), A = ANIMAS[P.gate.anima], RS = riftState(), lines = [];
  let firstTime = false;
  if (typeof wepMatLines === 'function') lines.push(...wepMatLines(data.mats));   // v564 WP: the smith's materials come home, win or lose
  if (win && RS.gck && RS.gck[id]) delete RS.gck[id];   /* v468 GP: a gate's boss checkpoint (st.rift.gck: its puzzle solved, its boss not yet beaten) is spent by the win */
  if (win) { if (!RS.gates[id]) { RS.gates[id] = 1; firstTime = true; st.animas.have[A.id] = Math.max(st.animas.have[A.id] || 0, 1); if (!st.animas.eq) st.animas.eq = A.id; lines.push([ICON.star, `${A.name} answers: the ${A.sign} Anima is unlocked`]); lines.push([ICON.sparkle, `Summon it in the Tower with the sigil button`]); }
    else lines.push([ICON.trophy, 'Trial completed again']); st.crystals = (st.crystals || 0) + (firstTime ? 150 : 30); lines.push([ICON.crystal, `+${firstTime ? 150 : 30} crystals`]);
    /* v480 MG: a gate pays its own Anima's gemstone (what its Ascension costs) every clear, a Starstone the first time (and
       now and then after), and a third of a bond level for the party */
    lines.push(...bankGems((data.gems || []).concat(gemDrops('gate', { gem: A.gem, first: firstTime }))));
    partyPets().forEach(p => addBondTo(p, Math.round(bondLevelOf(p) / 3))); lines.push([ICON.heart, '+1/3 bond level for the party']);
    if (typeof wepRewardLines === 'function') lines.push(...wepRewardLines(1, true)); }   // v561 WP: the gate's boss (20%) and the cleared gate
  else lines.push([ICON.heart, 'Retry any time: nothing is lost']);
  saveSoon(); updateHud();
  setTimeout(() => {
    if (!arc.open) return;
    arcPanel.innerHTML = `<div class="ar-card end dun-end"><p class="eyebrow">${esc(RIFT_GATES[id].name)}</p><h2>${win ? (firstTime ? 'The constellation joins!' : 'Trial complete') : 'Not this time'}</h2>${win ? '' : `<p class="ar-goal">${esc(msg || '')}</p>`}<ul class="rewards">${lines.map(l => `<li>${l[0] || ''}<span>${esc(l[1])}</span></li>`).join('')}</ul>
      <div class="ar-row"><button class="btn" type="button" data-arc="map">${ICON.door}Lobby</button><button class="btn${win ? '' : ' primary'}" type="button" data-arc="retry">${win ? 'Replay' : 'Retry'}</button></div></div>`;
    arcPanel.hidden = false; if (win) { sfx.fanfare(); if (firstTime) setTimeout(() => ascendCinematic(A.id, 1, () => {}), 300); }
  }, win ? 450 : 650);
}
