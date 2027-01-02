/* ---------- the saved pet ---------- */
let st = null;
let running = false;
let hatchedThisSession = false;
let loadedSavedAt = 0;
let awayMs = 0;

const uidGen = () => 'i' + Math.random().toString(36).slice(2, 9);
/* ---------- the save: a household of pets ----------
   The active pet's fields sit at the top of st (as in earlier versions); the other pets wait in st.others.
   (v626 HS: the house, st.house with its rooms and st.room, is gone; see houseRetire below for what an older save's
   house becomes) */
const PET_KEYS = ['uid', 'name', 'dna', 'forms', 'rarity', 'hatchedAt', 'food', 'joy', 'energy', 'clean', 'asleep', 'ageH', 'stage', 'xp',
  'streak', 'bestStreak', 'lastFedDay', 'meals', 'pats', 'kicks', 'pops', 'catches', 'digs', 'baths', 'seeks', 'tricks', 'digWait', 'evoResets', 'paid', 'dlv', 'dxp', 'deck', 'fusedFrom', 'gen', 'abOv', 'acc', 'skills', 'wep', 'wepLeg'];   // (v561 WP: wep, the weapon it carries; wepLeg, the legacy minimum from its old Ring)   // (v391 K: skills, the pet's own Strong and Ult, 20k1s-skills.js)
/* v391 K: the skills rules' version. A save from before it is re-rolled once under the new rules (migrateSkills) */
const SKILL_POOL_V = 3;   // v736 PL (2: v742, four Strongs of ice; 3: v755): the age of the skill pools a newly born pet rolls from (ELEM_JOINED, 20k1)
const SKILLS_V = 2;   // (v392 K: 2, the element tags; a v1 save re-rolls only the slots whose move is now wrong for its pet's element)
const MAX_PETS = 50;
const petUid = () => 'p' + Math.random().toString(36).slice(2, 9);
/* genome = { dna: {seed, personality, size}, form } from makeGenome() */
function newPetFields(name, genome) {
  return {
    uid: petUid(), name, dna: genome.dna, forms: [genome.form], rarity: rarityOf(genome.form), hatchedAt: Date.now(),
    food: 75, joy: 80, energy: 90, clean: 95, asleep: false, ageH: 0, stage: 1, xp: 0,
    streak: 0, bestStreak: 0, lastFedDay: null, meals: 0, pats: 0, kicks: 0, pops: 0, catches: 0, digs: 0, baths: 0, seeks: 0,
    tricks: {}, digWait: 0, evoResets: 0, paid: {},
    dlv: 1, dxp: 0, deck: { normal: null, strong: null, ult: null },   // Dungeon level, its experience, and equipped ability cards
    acc: { ring: null, bracelet: null, necklace: null },   // the accessories it wears (ids into the house's bag, st.accs; v593 HG: necklace is the Headgear slot's saved key, 03b3)
    wep: null, wepLeg: 0,   // v561 WP: the weapon it carries (an id into st.weps) and the legacy minimum the migration kept (03c)
    poolV: SKILL_POOL_V,   // v736 PL: the pools of its birth
    skills: null,   // v391 K: { strong: {id, src, of?}, ult: {...} }; null until saved (petSkills rolls it from the seed)
    fusedFrom: null, gen: 0, abOv: null,   // abilities inherited from fusion parents: { normal: {shot}, strong: {key, tier}, ult: {key, tier} }   // parents' names and generation when the pet came from a fusion
  };
}
const newPlots = () => Array.from({ length: 6 }, () => ({ crop: null, g: 0, water: false }));
/* ---- Cocopets Town (24-hub-layout, 24a core, 24d facilities): where the player stands in town, the six town plots, the
   dish cooking at the kitchen, the town upgrades bought, the scenic rewards found, the seeds bought at the shed ---- */
const HUB_UPS = ['greenhouse', 'dojo', 'shrine', 'porch', 'workshop'];
const hubSpawn = () => { try { return HUB.spawn; } catch (e) { return { x: 1300, y: 1120 }; } };
const hubIs = () => { try { return HUB; } catch (e) { return { pt: typeof window === 'undefined' || window.__PT !== 0 ? 1 : 0, W: 6160, H: 5410 }; } };   /* v720 PT */
function newHub() { const sp = hubSpawn(); return { pt: hubIs().pt ? 1 : 0 /* v720 PT: which town x and y belong to */, x: sp.x, y: sp.y, lv: 0, plots: newPlots(), cook: null, up: {}, found: {}, seeds: {}, pearlDay: '' }; }
/* a saved st.hub, or none (an old save): then the town plots start as a copy of the farm room's crops so nothing is lost
   (rooms: an older save's o.house.rooms as saved) */
function cleanHub(o, rooms) {
  const h = newHub(), W = hubIs().W, H = hubIs().H;   /* v720 PT: (the size of the town there is) */
  if (!o || typeof o !== 'object') {
    const farm = (rooms || []).find(r => r.plots && r.plots.some(p => p.crop));
    if (farm) farm.plots.forEach((q, i) => { if (q.crop && i < 6) h.plots[i] = { crop: q.crop, g: q.g, water: q.water }; });
    return h;
  }
  if ((o.pt ? 1 : 0) === h.pt) { h.x = numOr(o.x, h.x, 0, W); h.y = numOr(o.y, h.y, 0, H); }   /* v720 PT: a place saved in the other town: the plaza */
  h.lv = Math.floor(numOr(o.lv, 0, 0, 2));
  if (Array.isArray(o.tram)) h.tram = o.tram.filter((q, i, a) => Number.isInteger(q) && q > 0 && q < 37 && a.indexOf(q) === i).slice(0, 12);   /* v720 PT: the tram's stops found on foot */
  if (Array.isArray(o.plots)) o.plots.slice(0, 6).forEach((q, i) => { if (q && CROPS[q.crop]) h.plots[i] = { crop: q.crop, g: numOr(q.g, 0, 0, 1e4), water: !!q.water }; });
  if (o.cook && typeof o.cook === 'object' && typeof RECIPES !== 'undefined' && RECIPES[o.cook.recipe]) h.cook = { recipe: o.cook.recipe, at: Math.floor(numOr(o.cook.at, 0, 0, 1e14)) };
  if (o.up && typeof o.up === 'object') HUB_UPS.forEach(k => { if (o.up[k]) h.up[k] = 1; });
  if (o.found && typeof o.found === 'object') Object.keys(o.found).slice(0, 40).forEach(k => { if (/^[a-z0-9_]{1,24}$/.test(k) && o.found[k]) h.found[k] = 1; });
  if (o.seeds && typeof o.seeds === 'object') Object.keys(CROPS).forEach(k => { const n = Math.floor(numOr(o.seeds[k], 0, 0, 99)); if (n) h.seeds[k] = n; });
  h.pearlDay = typeof o.pearlDay === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.pearlDay) ? o.pearlDay : '';
  return h;
}
/* ---- v626 HS: an older save's house, retired once ----
   The house (its rooms, furniture, wall-and-floor themes, the farm room) is gone from the game. When a save still holds
   one (o.house, or a v2/v3 save's o.room, with o.inv and o.themes), it is let go here, once, and what had real value comes
   back: every room that was built is refunded at its build price in coins (the first living room and the shop were
   free); every piece of furniture and every wall-and-floor theme bought with pearls is refunded in pearls; crops still
   growing in a farm room move to a free town plot (else a ripe one's harvest goes to the pantry and an unripe one's seed
   is refunded). Furniture and themes bought with coins are not refunded. What happened is kept in s.houseGone (shown
   once on load, then kept so a reload never pays again). */
const HOUSE_ROOM_COINS = { living: 500, bedroom: 400, kitchen: 450, bathroom: 450, playroom: 600, garden: 800, lab: 650, farm: 700 };
const HOUSE_PEARL_ITEMS = { bed_royal: 120, lavalamp: 35, fountain: 70, aquarium: 85, fireplace: 150, ballpit: 95, rug_heart: 30, stars: 45, cloud_pouf: 60, topiary: 40, saturn_lamp: 50, block_tower: 40, gloomy_plush: 40, crystal_geode: 60, arcade_cab: 80, trophy_cup: 90, pet_statue: 150 };
const HOUSE_PEARL_THEMES = { candy: 60, observatory: 90 };
function houseRetire(o, s) {
  const H = o.house && typeof o.house === 'object' && Array.isArray(o.house.rooms) ? o.house : null, R = !H && o.room && typeof o.room === 'object' ? o.room : null;
  if (o.houseGone || (!H && !R && !o.inv && !o.themes)) return null;
  const rooms = (H ? H.rooms.slice(0, 9) : R ? [Object.assign({}, R, { type: 'living' })] : []).filter(r => r && typeof r === 'object');
  const g = { rooms: 0, coins: 0, pearls: 0, pieces: 0, crops: 0, at: Date.now() };
  let freeLiving = 1;
  for (const r of rooms) {
    const type = typeof r.type === 'string' ? r.type : 'living';
    if (type === 'living' && freeLiving) freeLiving = 0;
    else if (HOUSE_ROOM_COINS[type]) { g.rooms++; g.coins += HOUSE_ROOM_COINS[type]; }
    (Array.isArray(r.items) ? r.items.slice(0, 60) : []).forEach(i => { if (i && typeof i.id === 'string') { g.pieces++; g.pearls += HOUSE_PEARL_ITEMS[i.id] || 0; } });
  }
  if (o.inv && typeof o.inv === 'object') for (const k in o.inv) { const n = Math.floor(numOr(o.inv[k], 0, 0, 99)); if (n) { g.pieces += n; g.pearls += (HOUSE_PEARL_ITEMS[k] || 0) * n; } }
  if (Array.isArray(o.themes)) new Set(o.themes).forEach(t => { g.pearls += HOUSE_PEARL_THEMES[t] || 0; });
  // the farm room's crops (an older save with no town yet had them copied into the town's plots already, cleanHub)
  if (o.hub && typeof o.hub === 'object') for (const r of rooms) if (Array.isArray(r.plots)) for (const q of r.plots.slice(0, 6)) {
    if (!q || !CROPS[q.crop]) continue;
    const c = CROPS[q.crop], gg = numOr(q.g, 0, 0, 1e4), free = s.hub.plots.find(p => !p.crop);
    if (free) { free.crop = q.crop; free.g = gg; free.water = !!q.water; g.crops++; }
    else if (gg >= c.hours) { s.pantry[q.crop] = Math.min(999, (s.pantry[q.crop] || 0) + c.yield); g.crops++; }
    else { g.coins += c.seed; g.crops++; }
  }
  s.coins = Math.min(1e9, s.coins + g.coins); s.pearls = Math.min(1e7, s.pearls + g.pearls);
  return g;
}
function newState(name, genome) {
  const t = Date.now();
  const s = Object.assign(newPetFields(name, genome), {
    v: 4, hid: 'h' + t.toString(36), savedAt: t, lightsOff: false, gems: {}, coins: 300, pearls: 0, crystals: 0, fusionStones: 0, fuseRolls: 0, lastGiftDay: null, animas: { have: {}, eq: null, res: null, seen: {} },
    pantry: {}, others: [],
    cards: {}, accs: [], weps: [], wmats: {}, wepV: WEP_V, wpity: 0, eggHist: [], dun: { best: 0, runs: 0, kills: 0, boxes: 0, pity: 0, god: false, tab: 'world', seen: {}, grades: {} }, rift: { seals: {}, prog: {}, gates: {}, rlyeh: 0, ver: { belfry: 4, garden: 2, dunes: 3 /* v460 R3: Rift 03's eight-stage route; v462 R3b: nine (the Grub Mounds back) */, threshold: 3 /* v485 YC: Rift 12's nine stages (its three elemental dungeons); v487 YC: eight (the Funeral dropped) */, sepulchre: 2 /* v525 DO: Rift 04's ten stages (the Drowsing Orrery in place of the Hall in Two Ages and the Room That Remembers) */ }, bel: {} },   // v437 GR: (the Garden's nine-stage layout: 2)   // v394 B1: the Belfry's layout 4 (eight stages, three dungeons)   // (v391 B1: ver, a rift's stage-layout version (the Belfry rebuilt: 2); bel, the Belfry's small checkpoint numbers)
    sound: true, retro: true, fast: false, fps: true, fpsV: 1 /* v438: the frame counter on for a new game too */, gq: 'auto', fpsD: false /* v439 SP: visual quality, the frame counter's details */, tips: {}, dev: false, unlockAll: false,
    skillsV: SKILLS_V,   // v391 K: a new game starts under the skills rules (no re-roll on its first load)
    welcome: 0, freeTen: 0, login: { m: '', n: 0, last: '', seen: '' },
    twinGuaranteeUsed: 0, twinIntro: 0, twinOwed: [], payTx: [], devPay: false,   // v460 META: six-star twins (22-gift), the purchase ledger and the mock checkout switch (07h)
    scrap: 0, blank: 0, megaBlank: 0, kcards: [],
    hgV: 1,   // v593 HG: a new save's headgears all carry their design (03b3)
    arms: [], armV: ARM_V, armGiven: 0,   // v596 AW: a new save has the Armour slot from the start (ARM_V 2)   // v591 AR: the armour test's pieces, whether the Ring slot is Armour, whether the samples were given (03b2)   // v480 SY: forge scrap (21e-armoury), Blank / Mega Blank Cards and the kept ability cards of released pets (21f-science)
    hub: newHub(),
  });
  if (typeof PT_SAVE !== 'undefined') s.pt = PT_SAVE.fresh();   // v720: Pocket Town's own branch (25d0)
  if (typeof AF !== 'undefined') s.af = AF.save.fresh();   // v630 AF-stage: the Ancient Forest's own branch (30b AF.save, 30k3); a build without the forest has no such key
  return s;
}
/* the pet's current look */
const formOf = p => p.forms[p.stage - 1] || p.forms[p.forms.length - 1];
const curForm = () => formOf(st);
const petScaleTarget = () => { const L = legScale(st); return (L != null ? L : STAGES[st.stage].scale * (curForm().grow || 1)) * (st.dna.size || 1); };
/* fill in looks for any stage the save doesn't have yet (old saves, dev jumps) */
function growForms(s, R) {
  R = R || Math.random;
  while (s.forms.length < s.stage) s.forms.push(evolveForm(s.forms[s.forms.length - 1], R, s.forms.length + 1).form);
  if (s.forms.length > s.stage) s.forms.length = s.stage;
}
function migrateV1(o) {
  const R = mulberry32(Math.floor(o.hatchedAt) % 2147483647 || 7);
  const genome = makeGenome(R);
  genome.form.pal = legacyPal(o.coat, R);
  const s = newState(String(o.name || 'Pip').slice(0, 14), genome);
  s.rarity = rarityOf(genome.form);
  s.hatchedAt = o.hatchedAt; s.savedAt = o.savedAt || Date.now(); s.hid = 'h' + Math.floor(o.hatchedAt);
  ['food', 'joy', 'energy', 'ageH', 'streak', 'bestStreak', 'meals', 'pats', 'kicks'].forEach(k => { if (typeof o[k] === 'number') s[k] = clamp(o[k], 0, k === 'ageH' || k.endsWith('s') || k.includes('treak') ? 1e7 : 100); });
  s.lastFedDay = typeof o.lastFedDay === 'string' ? o.lastFedDay : null;
  s.asleep = !!o.asleep; s.lightsOff = !!o.lightsOff; s.sound = o.sound !== false; s.retro = o.retro !== false; s.fast = !!o.fast; s.lowFx = !!o.lowFx; s.fps = o.fpsV ? !!o.fps : true; s.fpsV = 1; s.gq = ['high', 'balanced', 'perf'].includes(o.gq) ? o.gq : 'auto'; s.fpsD = !!o.fpsD; /* v439 SP */ /* v437 GR: the frame counter (Settings); v438: on by default, once, for every save (the user asked to see it; Settings turns it off) */ s.bellMute = !!o.bellMute; s.devMoves = !!o.devMoves; s.devFree = !!o.devFree;
  const g = +o.growth || 0;
  s.stage = g >= 96 ? 3 : g >= 24 ? 2 : 1;
  growForms(s, R);
  s.xp = Math.round((+o.ageH || 0) * 4 + (+o.meals || 0) * 6 + (+o.pats || 0));
  s.coins = 300 + (+o.meals || 0) * 10;
  return s;
}
const numOr = (v, d, lo = -Infinity, hi = Infinity) => (typeof v === 'number' && isFinite(v)) ? clamp(v, lo, hi) : d;
/* one pet's own fields, checked; v is the save version it came from */
function sanitizePet(o, v) {
  if (!o || typeof o !== 'object' || typeof o.name !== 'string' || !o.hatchedAt) return null;
  const num = numOr;
  const pers = o.dna && PERSONALITIES.some(p => p.id === o.dna.personality) ? o.dna.personality : 'playful';
  let forms;
  if (v >= 3) {
    forms = Array.isArray(o.forms) ? o.forms.slice(0, 7).map(cleanForm).filter(Boolean) : [];
    if (!forms.length) return null;
  } else {
    // a version 2 pet: rebuild its look from the old genes, then grow it to its stage
    if (!o.dna || typeof o.dna !== 'object') return null;
    forms = [formFromLegacy(o.dna)];
  }
  const dna = { v: 3, seed: Math.floor(num(o.dna && o.dna.seed, forms[0].seed, 1, 2e9)), personality: pers, size: v === 2 ? 1 : num(o.dna && o.dna.size, 1, 0.9, 1.1) };
  const p = newPetFields(o.name.replace(/[<>]/g, '').slice(0, 14) || 'Pip', { dna, form: forms[0] });
  if (typeof o.uid === 'string' && /^p[a-z0-9]{3,12}$/.test(o.uid)) p.uid = o.uid;
  p.forms = forms; legendFix(p);
  p.rarity = Math.round(num(o.rarity, rarityOf(forms[0]), 0, 5));
  p.hatchedAt = num(o.hatchedAt, Date.now());
  p.food = num(o.food, 60, 0, 100); p.joy = num(o.joy, 60, 0, 100); p.energy = num(o.energy, 60, 0, 100); p.clean = num(o.clean, 80, 0, 100);
  p.asleep = !!o.asleep;
  p.ageH = num(o.ageH, 0, 0); p.stage = Math.round(num(o.stage, 1, 1, 7)); p.xp = num(o.xp, 0, 0);
  growForms(p, mulberry32(forms[0].seed ^ 0x2545F491));
  p.evoResets = Math.floor(num(o.evoResets, 0, 0, 1e6));
  if (v === 2) for (let n = 2; n <= p.stage; n++) p.paid[n] = true;
  else if (o.paid && typeof o.paid === 'object') for (const n in o.paid) if (/^[2-7]$/.test(n) && +n <= p.stage && o.paid[n] === true) p.paid[n] = true;
  p.streak = num(o.streak, 0, 0); p.bestStreak = num(o.bestStreak, 0, 0);
  p.lastFedDay = typeof o.lastFedDay === 'string' ? o.lastFedDay : null;
  ['meals', 'pats', 'kicks', 'pops', 'catches', 'digs', 'baths', 'seeks'].forEach(k => { p[k] = num(o[k], 0, 0); });
  p.digWait = num(o.digWait, 0, 0, 24);
  if (o.tricks && typeof o.tricks === 'object') TRICKS.forEach(t => { const n = num(o.tricks[t.id], 0, 0, 999); if (n) p.tricks[t.id] = Math.floor(n); });
  p.dlv = Math.floor(num(o.dlv, 1, 1, DLV_MAX)); p.dxp = Math.floor(num(o.dxp, 0, 0, 1e7)); p.deck = cleanDeck(o.deck); p.acc = cleanAccSlots(o.acc); p.wep = typeof o.wep === 'string' && /^w[a-z0-9]{4,12}$/.test(o.wep) ? o.wep : null; p.wepLeg = Math.round(num(o.wepLeg, 0, 0, 5) * 1000) / 1000;   /* v561 WP (linkWeps checks the link) */
  if (o.abOv && typeof o.abOv === 'object') { const ov = {}; ['normal', 'strong', 'ult'].forEach(k => { const v = o.abOv[k]; if (v && typeof v === 'object' && (typeof v.key === 'string' || typeof v.shot === 'string')) ov[k] = { key: typeof v.key === 'string' ? v.key.slice(0, 24) : undefined, shot: typeof v.shot === 'string' ? v.shot.slice(0, 16) : undefined, tier: Math.round(num(v.tier, 3, 3, 6)) }; }); p.abOv = Object.keys(ov).length ? ov : null; }
  if (Array.isArray(o.fusedFrom) && o.fusedFrom.length === 2 && o.fusedFrom.every(n => typeof n === 'string')) p.fusedFrom = o.fusedFrom.map(n => n.replace(/[<>]/g, '').slice(0, 14));
  p.gen = Math.floor(num(o.gen, 0, 0, 99));
  p.poolV = Math.floor(num(o.poolV, 0, 0, 999));   /* v736 PL: (an older pet: 0, the pools as they were) */
  p.skills = typeof cleanSkills === 'function' ? cleanSkills(o.skills) : null;   // v391 K (migrateSkills, in sanitize, fills or re-rolls)
  return p;
}
/* v723 the human (31y3): { on, boy, acc, wep (worn now), job, jobs: { [job]: { rank, look, mv, wep (the last one it carried), got, seen } }, eqj: [the jobs taken along beside it, in the order they are switched to: 31yj1], pas: [the job whose passive sits in each open slot] }.
   A save from before the jobs keeps all of it: its rank, look and moves are the Assassin's. rank, look and mv stay at the top too, as doors to the Assassin's own (an older page that opens this save finds them where they were) */
function humanTop(h) { if (!h.jobs || typeof h.jobs !== 'object') h.jobs = {}; if (!h.jobs.assassin) h.jobs.assassin = { rank: h.rank, look: h.look, mv: h.mv || {} }; const A = h.jobs.assassin; for (const k of ['rank', 'look', 'mv']) Object.defineProperty(h, k, { get: () => A[k], set: v => { A[k] = v; }, enumerable: true, configurable: true }); return h; }
function cleanHuman(h) { h = h && typeof h === 'object' ? h : {}; const id = v => (typeof v === 'string' && /^h[a-z]?_[a-z0-9]{2,14}$/.test(v) ? v : undefined), wp = v => (typeof v === 'string' && /^w[a-z0-9]{4,12}$/.test(v) ? v : null), okJ = k => typeof k === 'string' && /^[a-z]{3,12}$/.test(k), src = h.jobs && typeof h.jobs === 'object' ? h.jobs : {};
  const one = j => { j = j && typeof j === 'object' ? j : {}; const m = j.mv && typeof j.mv === 'object' ? j.mv : {}, r = { rank: Number.isInteger(j.rank) && j.rank >= 1 && j.rank <= 5 ? j.rank : undefined, look: /^a[135]$/.test(j.look) ? j.look : undefined, mv: { strong: id(m.strong), strong2: id(m.strong2), ult: id(m.ult) } }; if (wp(j.wep)) r.wep = j.wep; if (j.lim === 1 || j.lim === 2 || j.lim === 3) r.lim = j.lim; /* v730 */ if (j.got) r.got = 1; if (j.seen) r.seen = 1; return r; };
  const jobs = { assassin: one(src.assassin || h) }; for (const k of Object.keys(src).slice(0, 14)) if (okJ(k) && k !== 'assassin') jobs[k] = one(src[k]); const eqj = Array.isArray(h.eqj) ? h.eqj.filter((k, i, a) => okJ(k) && a.indexOf(k) === i).slice(0, 6) : [], pas = Array.isArray(h.pas) ? h.pas.slice(0, 3).map(k => (okJ(k) ? k : null)) : [];
  return humanTop({ on: true, boy: h.boy === true /* v691 */, job: okJ(h.job) && jobs[h.job] ? h.job : 'assassin', jobs, eqj, pas, acc: h.acc && typeof h.acc === 'object' ? cleanAccSlots(h.acc) : undefined, wep: wp(h.wep) }); }
function sanitize(o) {
  if (!o || typeof o !== 'object' || typeof o.name !== 'string' || !o.hatchedAt) return null;
  if (o.v !== 2 && o.v !== 3 && o.v !== 4) return migrateV1(o);
  const num = numOr;
  // v561 WP: once, before anything reads it: each pet's old Ring Power kept as its weapon slot's legacy minimum, the rings' Power turned to HP (03c)
  if (typeof migrateWeapons === 'function') try { o = JSON.parse(JSON.stringify(o)); migrateWeapons(o); } catch (e) {}
  const pet = sanitizePet(o, o.v);
  if (!pet) return null;
  const s = newState(pet.name, { dna: pet.dna, form: pet.forms[0] });
  Object.assign(s, pet);
  s.hid = typeof o.hid === 'string' && /^h[a-z0-9]{3,16}$/.test(o.hid) ? o.hid : 'h' + Math.floor(num(o.hatchedAt, Date.now()));
  s.savedAt = num(o.savedAt, Date.now());
  s.lightsOff = !!o.lightsOff;
  s.dev = !!o.dev; s.unlockAll = !!o.unlockAll; s.dev6 = !!o.dev6;
  /* v480 MG: an older save's o.map (the arcade stages' stars, best scores, milestones and play count) is let go: the six
     mini-games are gone and nothing reads it. What it paid out (coins, crystals, pearls, gems) was banked when it was won
     and stays (its rare decor went with the house, v626 HS: houseRetire) */
  s.coins = Math.floor(num(o.coins, 0, 0, 1e9)); s.pearls = Math.floor(num(o.pearls, 0, 0, 1e7));
  s.crystals = Math.floor(num(o.crystals, 0, 0, 1e9)); s.fusionStones = Math.floor(num(o.fusionStones, 0, 0, 999)); s.fuseRolls = Math.floor(num(o.fuseRolls, 0, 0, 1e6)); s.summons = Math.floor(num(o.summons, 0, 0, 1e9)); s.lv10Eggs = o.lv10Eggs ? 1 : 0; s.lv10Owed = Math.floor(num(o.lv10Owed, 0, 0, 9));
  // (the welcome gift waits only on a save made with it waiting: older saves had their start long ago)
  s.welcome = o.welcome === 0 ? 0 : 1;
  s.freeTen = Math.max(0, Math.min(9, Math.floor(+o.freeTen || 0)));   /* free 10-egg summons waiting (the welcome gift's) */
  { const L = o.login && typeof o.login === 'object' ? o.login : {}, str = (v, re) => typeof v === 'string' && re.test(v) ? v : ''; s.login = { m: str(L.m, /^\d{4}-\d{2}$/), n: Math.floor(num(L.n, 0, 0, 31)), last: str(L.last, /^\d{4}-\d{2}-\d{2}$/), seen: str(L.seen, /^\d{4}-\d{2}-\d{2}$/) }; } s.pity10 = Math.floor(num(o.pity10, 0, 0, PITY_N));
  s.lastGiftDay = typeof o.lastGiftDay === 'string' ? o.lastGiftDay : null;
  if (o.animas && typeof o.animas === 'object') {
    const A = o.animas, h = A.have && typeof A.have === 'object' ? A.have : {};
    ANIMA_ORDER.forEach(id => { const k = Math.floor(num(h[id], 0, 0, 3)); if (k) s.animas.have[id] = k; if (A.seen && A.seen[id] === true) s.animas.seen[id] = true; });
    if (s.animas.have[A.eq]) s.animas.eq = A.eq;
    if (s.animas.eq && s.animas.have[A.res] && A.res !== s.animas.eq) s.animas.res = A.res;   // an opposite pair, or any pair in Astral Harmony
    if (A.mine && typeof A.mine === 'object') {   // v631 UA: the player's own Animas while the developer's 'Unlock all Animas' is on (09b)
      const m = A.mine, mh = m.have && typeof m.have === 'object' ? m.have : {}, own = { have: {}, eq: null, res: null };
      ANIMA_ORDER.forEach(id => { const k = Math.floor(num(mh[id], 0, 0, 3)); if (k) own.have[id] = k; });
      if (own.have[m.eq]) own.eq = m.eq; if (own.eq && own.have[m.res] && m.res !== own.eq) own.res = m.res; s.animas.mine = own;
    }
  }
  if (o.gems && typeof o.gems === 'object') GEM_ORDER.forEach(k => { const n = num(o.gems[k], 0, 0, 99); if (n) s.gems[k] = Math.floor(n); });
  s.town = o.town && typeof o.town === 'object' ? { x: num(o.town.x, 0, 0, 2000), y: num(o.town.y, 0, 0, 2000), walked: !!o.town.walked } : null;
  s.hub = cleanHub(o.hub, o.house && Array.isArray(o.house.rooms) ? o.house.rooms.filter(r => r && typeof r === 'object' && Array.isArray(r.plots)).map(r => ({ plots: r.plots.slice(0, 6).filter(q => q && CROPS[q.crop]).map(q => ({ crop: q.crop, g: num(q.g, 0, 0, 1e4), water: !!q.water })) })) : []);   // Cocopets Town (24d): position, plots, cooking, upgrades, finds
  if (o.pantry && typeof o.pantry === 'object') PANTRY_KEYS.forEach(k => { const n = Math.floor(num(o.pantry[k], 0, 0, 999)); if (n) s.pantry[k] = n; });
  // v626 HS: an older save's house, retired once (houseRetire above); the record of it is kept
  if (o.houseGone && typeof o.houseGone === 'object') { const G = o.houseGone; s.houseGone = { rooms: Math.floor(num(G.rooms, 0, 0, 99)), coins: Math.floor(num(G.coins, 0, 0, 1e6)), pearls: Math.floor(num(G.pearls, 0, 0, 1e6)), pieces: Math.floor(num(G.pieces, 0, 0, 9999)), crops: Math.floor(num(G.crops, 0, 0, 99)), at: Math.floor(num(G.at, 0, 0, 1e14)), told: G.told ? 1 : 0 }; }
  else { const g = houseRetire(o, s); if (g) s.houseGone = Object.assign(g, { told: 0 }); }
  // v718: pearls are gone (the user: "Remove pearls, not needed anymore"): what a save holds becomes crystals, one for one (pearlsWas: the number, told once at the start)
  s.pearlsWas = Math.floor(num(o.pearlsWas, 0, 0, 1e7)); if (s.pearls > 0) { s.crystals = Math.min(1e9, s.crystals + s.pearls); s.pearlsWas = s.pearls; s.pearls = 0; }
  if (o.cards && typeof o.cards === 'object') for (const k in o.cards) if (CARDS[k]) { const n = Math.floor(num(o.cards[k], 0, 0, CARD_MAX_LV)); if (n) s.cards[k] = n; }
  // v480 SY: forge scrap, the Blank / Mega Blank Cards and the kept ability cards (an older save has none: all start at 0)
  s.scrap = Math.floor(num(o.scrap, 0, 0, 1e7)); s.blank = Math.floor(num(o.blank, 0, 0, 999)); s.megaBlank = Math.floor(num(o.megaBlank, 0, 0, 999)); s.kcards = typeof cleanKcards === 'function' ? cleanKcards(o.kcards) : [];
  if (o.dun && typeof o.dun === 'object') {
    const d = o.dun;
    Object.assign(s.dun, { best: Math.floor(num(d.best, 0, 0, 999)), runs: Math.floor(num(d.runs, 0, 0, 1e7)), kills: Math.floor(num(d.kills, 0, 0, 1e9)), boxes: Math.floor(num(d.boxes, 0, 0, 1e6)), pity: Math.floor(num(d.pity, 0, 0, GIFT_PITY)), god: !!d.god, tab: d.tab === 'dungeon' ? 'dungeon' : d.tab === 'town' ? 'town' : d.tab === 'rift' ? 'rift' : 'world', seen: {}, grades: {} });
    if (d.seen && typeof d.seen === 'object') Object.keys(d.seen).slice(0, 140).forEach(k => { if (/^[a-z]{2,24}$/.test(k) && typeof d.seen[k] === 'number') s.dun.seen[k] = Math.floor(num(d.seen[k], 0, 0, 1e9)); });
    if (d.grades && typeof d.grades === 'object') Object.keys(d.grades).forEach(n => { const f = Math.floor(+n), v = Math.floor(num(d.grades[n], 0, 0, 4)); if (f >= 1 && f <= 999 && v >= 1) s.dun.grades[f] = v; });
  }
  // the rifts: which are sealed, the checkpoint in each, which gates' trials are done
  if (o.rift && typeof o.rift === 'object') { const r = o.rift, idOK = k => /^[a-z]{2,16}$/.test(k);
    ['seals', 'gates'].forEach(f => { if (r[f] && typeof r[f] === 'object') Object.keys(r[f]).slice(0, 20).forEach(k => { if (idOK(k) && r[f][k]) s.rift[f][k] = 1; }); });
    if (r.prog && typeof r.prog === 'object') Object.keys(r.prog).slice(0, 20).forEach(k => { if (idOK(k)) s.rift.prog[k] = Math.floor(num(r.prog[k], 0, 0, 31)); });   // (QA v386: was capped at 5, from the old six-stage rifts: a checkpoint past stage 6 (Rift 0's 9 stages, the others' 14) fell back to stage 6 on every load)
    if (r.replay && typeof r.replay === 'object') { s.rift.replay = {}; Object.keys(r.replay).slice(0, 20).forEach(k => { const v = Math.floor(num(r.replay[k], 0, 0, 31)); if (idOK(k) && v) s.rift.replay[k] = v; }); }   // v466 CF: a sealed rift's replay checkpoint (21b riftFinish)
    s.rift.rlyeh = r.rlyeh ? 1 : 0;
    // v571 R13: R'lyeh's run: the die (0 none, 1..6), the doors cleared this run (letters f l s), the run's number
    if (r.r13 && typeof r.r13 === 'object') { s.rift.r13 = { run: Math.floor(num(r.r13.run, 0, 0, 99999)), die: Math.floor(num(r.r13.die, 0, 0, 6)), done: String(r.r13.done || '').replace(/[^fls]/g, '').slice(0, 3) };
      // (R13 CT) the guardians' checkpoints (the run they rose in: Fear fk, Love lk, Sadness yk) kept through a reload
      for (const k of ['fk', 'lk', 'yk']) { const v = Math.floor(num(r.r13[k], 0, 0, 99999)); if (v && v === s.rift.r13.run) s.rift.r13[k] = v; }
      // (R13 RM) a transfer to a guardian's room still pending (its door, its run, the 200), the guardians' rewards paid this run (F L S), the way home (the hall's place beside the die)
      const pd = r.r13.pend; if (pd && typeof pd === 'object' && /^(fear|love|sad)$/.test(pd.d) && Math.floor(num(pd.run, 0, 0, 99999)) === s.rift.r13.run) s.rift.r13.pend = { d: pd.d, run: s.rift.r13.run, n: Math.floor(num(pd.n, 200, 0, 999)) };
      s.rift.r13.paid = String(r.r13.paid || '').replace(/[^FLS]/g, '').slice(0, 3); if (r.r13.back) s.rift.r13.back = 1; }
    s.rift.gaia = r.gaia ? 1 : 0;   // (R13 CT) the campaign's victory: Cthulhu defeated (recorded once, at his death)
    // v391 B2: the Belfry's Hall of Three Tides, per rift: the active gate, the crystals earned, carried and deposited (letters E W N), the door raised
    if (r.hall && typeof r.hall === 'object') { s.rift.hall = {}; const L = v => String(v || '').replace(/[^EWN]/g, '').slice(0, 3); Object.keys(r.hall).slice(0, 4).forEach(k => { const h = r.hall[k]; if (idOK(k) && h && typeof h === 'object') s.rift.hall[k] = { sel: L(h.sel).slice(0, 1), earn: L(h.earn), carry: L(h.carry).slice(0, 1), dep: L(h.dep), door: h.door ? 1 : 0 }; }); }
    // v391 B1: the stage-layout versions, and the Belfry's small checkpoint numbers (integers only)
    s.rift.ver = {}; if (r.ver && typeof r.ver === 'object') Object.keys(r.ver).slice(0, 20).forEach(k => { if (idOK(k)) s.rift.ver[k] = Math.floor(num(r.ver[k], 0, 0, 99)); });
    s.rift.bel = {}; if (r.bel && typeof r.bel === 'object') Object.keys(r.bel).slice(0, 48).forEach(k => { if (/^[a-z0-9_]{1,24}$/.test(k)) { const v = Math.floor(num(r.bel[k], 0, 0, 9999)); if (v) s.rift.bel[k] = v; } }); }
  // v391 B1: the Drowned Belfry was rebuilt (six stages for fourteen): an old save's checkpoint moves to the nearest safe new stage, once
  if (typeof BEL !== 'undefined' && BEL.migrate) try { BEL.migrate(s, o); } catch (e) {}
  // v437 GR: the Garden of Unborn Stars cut from twelve stages to nine: an old save's checkpoint moves to its new stage, once (20p: RIFT_BY_ID.garden.migrate)
  if (typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.garden && RIFT_BY_ID.garden.migrate) try { RIFT_BY_ID.garden.migrate(s, o); } catch (e) {}
  // v460 R3: the Mouth Beneath the Dunes cut from twelve stages to eight: an old save's checkpoint moves to its new stage, once (20r: RIFT_BY_ID.dunes.migrate)
  if (typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.dunes && RIFT_BY_ID.dunes.migrate) try { RIFT_BY_ID.dunes.migrate(s, o); } catch (e) {}
  // v485 YC: the Cathedral of Uncreation grew from six stages to nine (an elemental dungeon before each section); v487 YC: eight (the Funeral dropped): an old save's checkpoint moves to its new stage, once (20zzk: RIFT_BY_ID.threshold.migrate)
  if (typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.threshold && RIFT_BY_ID.threshold.migrate) try { RIFT_BY_ID.threshold.migrate(s, o); } catch (e) {}
  // v525 DO: the Sepulchre cut from eleven stages to ten: an old save's checkpoint moves to its new stage, once (20s2: RIFT_BY_ID.sepulchre.migrate)
  if (typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.sepulchre && RIFT_BY_ID.sepulchre.migrate) try { RIFT_BY_ID.sepulchre.migrate(s, o); } catch (e) {}
  if (o.v === 4 && Array.isArray(o.others)) s.others = o.others.slice(0, MAX_PETS - 1).map(p => sanitizePet(p, 4)).filter(Boolean);
  const seen = new Set([s.uid]);
  s.others.forEach(p => { if (seen.has(p.uid)) p.uid = petUid(); seen.add(p.uid); });
  // v460 META: six-star twins. A save that has the flag keeps it. An older one is migrated from what history the save has:
  // it holds no record of past rolls (st.summons only counts eggs, st.pity10 resets), so an account that owns a 6★ that
  // did not come from a fusion (no fusedFrom: an egg's or a summon's) has had its first 6★ roll and counts as used; any
  // other account still gets its guarantee (a 6★ since fused away leaves no trace to go on)
  if (o.twinGuaranteeUsed != null) s.twinGuaranteeUsed = o.twinGuaranteeUsed ? 1 : 0;
  else s.twinGuaranteeUsed = [s].concat(s.others).some(p => starsOf(p.rarity) >= 6 && !p.fusedFrom) ? 1 : 0;
  s.twinIntro = o.twinIntro === 1 || o.twinIntro === 2 ? o.twinIntro : s.twinGuaranteeUsed ? 2 : 0;   // (1: the first twins' message not yet shown)
  s.twinOwed = (Array.isArray(o.twinOwed) ? o.twinOwed : []).slice(0, 20).map(w => { if (!w || typeof w !== 'object' || typeof w.name !== 'string' || !w.dna || typeof w.dna !== 'object') return null; const f = cleanForm(w.form); if (!f) return null;
    return { name: w.name.replace(/[<>]/g, '').slice(0, 14) || 'Pip', dna: { v: 3, seed: Math.floor(num(w.dna.seed, f.seed || 7, 1, 2e9)), personality: PERSONALITIES.some(p => p.id === w.dna.personality) ? w.dna.personality : 'playful', size: num(w.dna.size, 1, 0.9, 1.1) }, form: f }; }).filter(Boolean);
  // v460 META: the purchase ledger (07h): one entry per transaction id ever granted, so a repeated callback can never grant twice
  s.payTx = (Array.isArray(o.payTx) ? o.payTx : []).filter(t => t && typeof t.id === 'string' && /^[A-Za-z0-9_.:-]{4,80}$/.test(t.id) && typeof t.p === 'string' && /^[a-z0-9]{2,16}$/.test(t.p)).slice(-1000).map(t => ({ id: t.id, p: t.p, at: Math.floor(num(t.at, 0, 0, 1e14)), m: t.m ? 1 : 0 }));
  s.devPay = !!o.devPay;
  [s].concat(s.others).forEach(p => SLOTS.forEach(k => { if (p.deck[k] && !s.cards[p.deck[k]] && !(typeof isSkillId === 'function' && isSkillId(p.deck[k])) && !(keptSlotOf(p.deck[k]) && s.kcards.some(c => c.k === p.deck[k].slice(3)))) p.deck[k] = null; }));   // (v480 SY: and kept cards the house has)   // only cards the house owns (v391 K: and the developer's skill picks, which cleanDeck ignores while the setting is off)
  // v391 K: pets' skills: re-rolled once for a save from before the new rules (and elemental moves taken out of decks), else kept
  s.skillsV = SKILLS_V; if (typeof migrateSkills === 'function') migrateSkills(s, o);
  // v591 AR: the armour test (03b2): the Ring slot as Armour on a profile that turned it on (migrated once), its pieces, then the accessories linked
  // (linkAccs unlinks any ring on such a profile, the ring kept in the bag; armEnable unlinked them when it was turned on)
  // v596 AW: Armour for every profile (ARM_V 2): once a save, on this copy, before the accessories are linked, the Ring slot becomes
  // Armour for good (migrateArmour: a worn ring unlinked and kept in the bag, its pet given one Defence wrap of its rank in its
  // place; nothing else given); the save as it was kept first in this browser (pocket-pet-prearm-v1), as the weapons' move did
  s.armV = Math.floor(numOr(o.armV, 0, 0, ARM_V)); s.armGiven = o.armGiven ? 1 : 0;
  s.arms = cleanArms(o.arms);
  s.accs = cleanAccs(o.accs);
  if (s.armV < ARM_V) { try { if (typeof localStorage !== 'undefined' && !localStorage.getItem('pocket-pet-prearm-v1')) localStorage.setItem('pocket-pet-prearm-v1', JSON.stringify(o)); } catch (e) { /* (no room: the move still runs) */ }
    [s].concat(s.others || []).forEach(p => { p.acc = cleanAccSlots(p.acc); }); const m = migrateArmour(s); s.armMoved = { rings: m.freed.length, given: m.given.length, special: m.special.length }; }
  else { [s].concat(s.others || []).forEach(p => { p.acc = cleanAccSlots(p.acc); }); migrateArmour(s); }   // (an armV 2 save: only a seal's special ring that slipped into the accessory bag is made its Armour piece; nothing else)
  linkAccs(s); linkArms(s);   // the accessory bag, and only pieces from it worn, each by one pet
  // v593 HG: the Necklace slot is Headgear (03b3): every Necklace in the bag (worn or not, by any pet) keeps all it was and gets its design, once (hgV), on this copy
  s.hgV = o.hgV >= 1 ? HG_V : 0; migrateHeadgear(s);
  // v561 WP: the weapon bag, each pet's one link, the weapon summon's own pity counter, what waits for room, the last pull (its retry guard) and the pull history
  s.wmats = {}; if (o.wmats && typeof o.wmats === 'object') for (const m of WEP_MATS) { const v = Math.floor(num(o.wmats[m.id], 0, 0, 9999)); if (v) s.wmats[m.id] = v; }   // v564 WP: the smith's materials
  s.weps = cleanWeps(o.weps); s.wepOwed = cleanWeps(o.wepOwed).slice(0, 400); linkWeps(s); s.wepV = WEP_V; s.wpity = Math.floor(num(o.wpity, 0, 0, PITY_N)); s.wpPulls = Math.floor(num(o.wpPulls, 0, 0, 1e9));
  s.wpLast = o.wpLast && typeof o.wpLast === 'object' && typeof o.wpLast.tx === 'string' && Array.isArray(o.wpLast.u) ? { tx: o.wpLast.tx.slice(0, 40), u: o.wpLast.u.filter(u => typeof u === 'string').slice(0, 30), sure: o.wpLast.sure ? 1 : 0 } : null;
  s.wpHist = (Array.isArray(o.wpHist) ? o.wpHist : []).filter(h => h && WEP_BY_ID[h.d]).slice(-100).map(h => ({ d: h.d, m: WEP_MARKS[h.m] ? h.m : 'edge', at: Math.floor(num(h.at, 0, 0, 1e14)) }));
  s.eggHist = (Array.isArray(o.eggHist) ? o.eggHist : []).filter(h => h && h.s >= 3 && h.s <= 6 && typeof h.n === 'string').slice(-100).map(h => ({ s: Math.floor(h.s), n: h.n.slice(0, 24), e: typeof h.e === 'string' && E8[h.e] ? h.e : 'light', t: h.t ? 1 : 0, at: Math.floor(num(h.at, 0, 0, 1e14)) }));   // v716: the egg summon's history
  // the party: up to three pets beside the one you play, each one you still have, none twice
  if (Array.isArray(o.party)) { const ok = new Set(s.others.map(p => p.uid)), seen2 = new Set(); s.party = o.party.filter(u => typeof u === 'string' && ok.has(u) && u !== s.uid && !seen2.has(u) && seen2.add(u)).slice(0, 3); }
  s.limit = Math.floor(num(o.limit, 0, 0, 10)); /* v692 LB: the party's Limit, tenths */ s.human = cleanHuman(o.human);   /* v688: her look, her moves and what she wears are kept; v723: for each job its own */   /* v682 HERO: she leads until she is told to rest (31y3) */
  s.sound = o.sound !== false; s.retro = o.retro !== false; s.fast = !!o.fast; s.lowFx = !!o.lowFx; s.fps = o.fpsV ? !!o.fps : true; s.fpsV = 1; s.gq = ['high', 'balanced', 'perf'].includes(o.gq) ? o.gq : 'auto'; s.fpsD = !!o.fpsD; /* v439 SP */ /* v437 GR: the frame counter (Settings); v438: on by default, once, for every save (the user asked to see it; Settings turns it off) */ s.bellMute = !!o.bellMute; s.devMoves = !!o.devMoves; s.devFree = !!o.devFree;
  if (o.tips && typeof o.tips === 'object') for (const k in o.tips) if (o.tips[k] === true && k.length < 20) s.tips[k] = true;
  /* v630 AF-stage: the Ancient Forest's branch, st.af (30k3): cleaned branch by branch by the modules that own them; a save
     from before the forest has none and gets a fresh one (nothing else in it changes). A build without the forest (the Claude
     artifact leaves 30*.js out) cannot clean a branch it is given (a save moved over by its code): it keeps it, as one string
     (whatever shapes the modules save, a string is safe in the account's document store), and the forest reads it back */
  delete s.pt; if (typeof PT_SAVE !== 'undefined') s.pt = PT_SAVE.clean(o.pt);   // v720: Pocket Town (25d0): a save from before it gets a fresh one
  delete s.af;   // (added last: a save from before the forest loads as exactly the bytes it always did, with this one key after them)
  if (typeof AF !== 'undefined') { let a = o.af; if (typeof a === 'string') { try { a = JSON.parse(a); } catch (e) { a = null; } } s.af = AF.save.clean(a); }
  else if (o.af && (typeof o.af === 'object' || typeof o.af === 'string')) { try { const j = typeof o.af === 'string' ? o.af : JSON.stringify(o.af); if (j.length <= 65536 && j[0] === '{') s.af = j; } catch (e) {} }
  return s;
}
function serialize() {
  st.savedAt = Date.now();
  const o = Object.assign({}, st);
  return JSON.parse(JSON.stringify(o));
}

/* ---------- needs over time ---------- */
function clampStats(s) { s.food = clamp(s.food, 0, 100); s.joy = clamp(s.joy, 0, 100); s.energy = clamp(s.energy, 0, 100); s.clean = clamp(s.clean, 0, 100); }
/* v626 HS: the house's comforts went with it (cozy furniture slowed the loss of happiness up to 40%, the garden, farm and
   playroom more, a bedroom and good beds made sleep up to a third more restful); every pet now has what a pet resting
   with the others had: happiness drops a tenth slower, sleep at the plain rate */
const HAPPY_MUL = 0.9;
function applyHours(s, h, asleep) {
  const P = s.dna.personality;
  if (asleep) {
    s.food -= 1.6 * h; s.joy -= 0.3 * h; s.energy += 14 * h; s.clean -= 0.4 * h;
  } else {
    s.food -= 4.2 * h * (P === 'foodie' ? 1.2 : 1);
    s.joy -= 2.4 * h * HAPPY_MUL;
    s.energy -= 4 * h * (P === 'sleepy' ? 0.75 : 1);
    s.clean -= 1.4 * h;
  }
  if (s.food < 20) s.joy -= 3 * h;
  if (!asleep && s.energy < 15) s.joy -= 1.5 * h;
  if (s.clean < 25) s.joy -= 1.2 * h;
  if (s.food >= 25 && s.joy >= 25) s.xp += 4 * h;
  s.ageH += h;
  s.digWait = Math.max(0, s.digWait - h);
  clampStats(s);
}
/* pets you are not playing with keep each other company: their needs drop more slowly */
const OTHER_RATE = 0.6;
function simulatePet(p, from, end, k) {
  let t = from, napping = p.asleep && p.energy < 80;
  while (t < end) {
    const span = Math.min(15 * 60e3, end - t);
    if (p.energy < 12) napping = true; else if (napping && p.energy > 85) napping = false;
    applyHours(p, span / 36e5 * (k || 1), isNightAt(t + span / 2) || napping);
    t += span;
  }
}
/* crops grow in real time (and in fast-forward pet hours while the app is open) */
function growFarm(s, h) {
  if (!s || !(h > 0)) return false;
  let changed = false;
  const grow = (p, mul) => {
    if (!p.crop) return;
    const need = CROPS[p.crop].hours;
    if (p.g >= need) return;
    const before = p.g;
    p.g = Math.min(need, p.g + h * (p.water ? 2 : 1) * (mul || 1));
    if (Math.floor(before / need * 4) !== Math.floor(p.g / need * 4)) changed = true;
  };
  // the town's plots (24d); the greenhouse upgrade makes them half again as fast (v626 HS: the farm room's are gone)
  if (s.hub && Array.isArray(s.hub.plots)) for (const p of s.hub.plots) grow(p, s.hub.up && s.hub.up.greenhouse ? 1.5 : 1);
  return changed;
}
// Simulate the time the app was closed: pets sleep at night and nap when worn out.
function catchUp(s, to) {
  const from = s.savedAt;
  if (!(to > from + 1000)) return 0;
  const end = Math.min(to, from + 14 * 864e5);
  simulatePet(s, from, end, 1);
  (s.others || []).forEach(o => simulatePet(o, from, end, OTHER_RATE));
  growFarm(s, (end - from) / 36e5);
  const away = to - from;
  if (away > 30 * 60e3) {
    const night = isNightAt(to);
    if (s.lightsOff && !night) s.lightsOff = false;
    s.asleep = s.lightsOff || night || s.energy < 15;
    (s.others || []).forEach(o => { o.asleep = night || o.energy < 15; });
  }
  s.savedAt = to;
  return away;
}
function mood() {
  if (st.asleep) return 'asleep';
  if (st.food < 20) return 'hungry';
  if (st.energy < 15) return 'tired';
  if (st.clean < 20) return 'dirty';
  if (st.joy < 25) return 'sad';
  if (st.joy > 72 && st.food > 35) return 'joyful';
  return 'content';
}
function currentNeed() {
  if (st.food < 25) return 'food';
  if (st.energy < 18) return 'moon';
  if (st.clean < 25) return 'bath';
  if (st.joy < 30) return 'ball';
  return null;
}

/* ---------- bond, evolution and money ---------- */
function bondInfo(xp) {
  let L = 1, need = 140, x = xp;
  while (x >= need && L < 99) { x -= need; L++; need = 100 + 40 * L; }
  return { level: L, into: x, need };
}
/* bond for play. A cleared Tower floor, rift stage or Anima gate is worth a third of a level to every pet in the party
   (v480 MG: the mini-games' whole level per play went with them). A level is what the pet's current level
   needs in full, so a pet partway into a level keeps its progress */
const bondLevelOf = p => bondInfo((p || st).xp || 0).need;
/* the bond that carries a pet up n whole levels from where it is, keeping its progress into the level (a heart tart's
   two, a kindred sundae's three) */
function bondFoodXP(p, n) { const b = bondInfo((p || st).xp || 0); let x = 0; for (let i = 0; i < n && b.level + i < 99; i++) x += 100 + 40 * (b.level + i); return x; }
function addBondTo(p, n) {
  if (!st || !p || !(n > 0)) return;
  if (p === st) { addXP(n); return; }
  const before = bondInfo(p.xp || 0).level; p.xp = (p.xp || 0) + n; const after = bondInfo(p.xp).level;
  if (after > before) { const gift = 20 * after; st.coins += gift; toast(`${p.name}: bond level ${after}! +${gift} coins`); }
}
/* p is the active pet (st) or a pet waiting in st.others; the gem pouch is shared by all the pets */
function evoStatusOf(p) {
  if (!st || !p || !(p.stage < 7)) return null;
  const nx = STAGES[p.stage + 1], b = bondInfo(p.xp);
  return { nx, level: b.level, bondOk: b.level >= nx.bond, gemOk: (st.gems[nx.gem] || 0) > 0, crystalOk: (st.crystals || 0) >= EVO_CRYSTALS };
}
const EVO_CRYSTALS = 500;   // every evolution also costs crystals
function evoStatus() { return evoStatusOf(st); }
function evoReadyOf(p) { const e = evoStatusOf(p); return !!(e && e.bondOk && e.gemOk && e.crystalOk); }
const evoReady = () => evoReadyOf(st);
function coinMul() { return st.stage >= 5 ? 1.2 : st.stage >= 3 ? 1.1 : 1; }
function addXP(n) {
  if (!st || n <= 0) return;
  const before = bondInfo(st.xp).level;
  st.xp += n;
  const after = bondInfo(st.xp).level;
  if (after > before) {
    const gift = 20 * after;
    st.coins += gift;
    toast(`Bond level ${after}! +${gift} coins`);
    sfx.sparkle();
    const e = evoStatus();
    if (e && after >= e.nx.bond && before < e.nx.bond) setTimeout(() => { if (running) toast(e.gemOk ? 'Ready to evolve! Open the card.' : `Bond is ready to evolve. For a ${GEMS[e.nx.gem].name}: ${gemSourceText(e.nx.gem)}, or dig for one.` /* v480 MG */, 3600); }, 2600);
  }
  updateHud();
}
function addCoins(n) {
  n = Math.max(0, Math.round(n));
  if (!n) return;
  st.coins += n;
  sfx.coin();
  updateHud();
}
function spend(price) {
  if (!price) return true;
  else { if (st.coins < price.c) return false; st.coins -= price.c; }
  updateHud();
  return true;
}
function giveGem(key) {
  st.gems[key] = (st.gems[key] || 0) + 1;
  updateHud();
}
function registerMeal() {
  const today = dayKey(Date.now());
  if (st.lastFedDay === today) return false;
  const gap = dayGap(st.lastFedDay, today);
  st.streak = gap === 1 ? st.streak + 1 : 1;
  st.bestStreak = Math.max(st.bestStreak, st.streak);
  st.lastFedDay = today;
  return true;
}
const shownStreak = () => dayGap(st.lastFedDay, dayKey(Date.now())) <= 1 ? st.streak : 0;
function streakReward() {
  // Daily care pays out: day 3 brings the next gemstone, every 7th day brings crystals.
  const e = evoStatus();
  if (st.streak === 3 && e && !e.gemOk) { st.gems[e.nx.gem] = (st.gems[e.nx.gem] || 0) + 1; return `3 days in a row! Here's a ${GEMS[e.nx.gem].name}.`; }
  if (st.streak > 0 && st.streak % 7 === 0) { st.crystals = (st.crystals || 0) + 5; return `${st.streak} days in a row! +5 crystals.`; }
  return null;
}
function dailyGift() {
  const today = dayKey(Date.now());
  if (st.lastGiftDay === today) return;
  const first = !st.lastGiftDay;
  st.lastGiftDay = today;
  if (first) return;
  // (the day's reward is the daily rewards calendar's now, 22b; a visit still brings a little experience)
  addXP(25);
}
function weightG() {
  const base = [0, 90, 160, 260, 380, 520, 680, 860][st.stage];
  return Math.round(base * st.dna.size + (st.food - 50) * 0.5);
}
function fmtAge(h) {
  if (h < 1) return 'Just hatched';
  if (h < 24) return Math.floor(h) + ' h';
  return Math.floor(h / 24) + ' d ' + Math.floor(h % 24) + ' h';
}

/* ---------- saving: your account first, this browser as a fallback ---------- */
const LS_KEY = 'pocket-pet-v1';
const Store = {
  mode: 'none', ref: null, writing: false, again: false, dirty: false, timer: 0, off: false, retried: false, localOk: false,
  init() {
    try { localStorage.setItem(LS_KEY + '-t', '1'); localStorage.removeItem(LS_KEY + '-t'); this.localOk = true; this.mode = 'local'; }
    catch (e) { this.localOk = false; }
  },
  readLocal() {
    if (!this.localOk) return null;
    try { const r = localStorage.getItem(LS_KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; }
  },
  writeLocal(o) { if (!this.localOk) return; try { localStorage.setItem(LS_KEY, JSON.stringify(o)); } catch (e) {} },
  clearLocal() { if (!this.localOk) return; try { localStorage.removeItem(LS_KEY); } catch (e) {} },
  async connect() {
    try {
      const c = window.claude;
      if (!c || typeof c.use !== 'function') return null;
      const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
      if (!db || !user) return null;
      const uid = await user.id();
      if (!uid) return null;
      const ref = db.collection('data/users/' + uid).doc('pet');
      const snap = await ref.get();
      this.ref = ref;
      this.mode = 'account';
      return { remote: snap && snap.exists ? snap.data() : null };
    } catch (e) { return null; }
  },
  touch() {
    this.dirty = true;
    if (!this.ref || this.off) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), 3000);
  },
  async flush() {
    clearTimeout(this.timer);
    if (!this.ref || this.off || !this.dirty || !st) return;
    if (this.writing) { this.again = true; return; }
    this.writing = true; this.dirty = false;
    try { await this.ref.set(serialize()); this.retried = false; }
    catch (e) {
      const code = e && e.code;
      if (code === 'unavailable' && !this.retried) { this.retried = true; this.dirty = true; setTimeout(() => this.flush(), 1200 + Math.random() * 1500); }
      else if (code === 'unavailable') { this.dirty = true; }
      else { this.off = true; this.mode = this.localOk ? 'local' : 'none'; }
    } finally {
      this.writing = false;
      if (this.again) { this.again = false; this.dirty = true; this.flush(); }
    }
  },
  async remove() {
    clearTimeout(this.timer); this.dirty = false; this.clearLocal();
    if (this.ref && !this.off) { try { await this.ref.delete(); } catch (e) {} }
  },
};
let localSaveAt = 0;
function saveLocalNow() { if (st) { Store.writeLocal(serialize()); localSaveAt = Date.now(); } }
function saveSoon() {
  if (!st) return;
  if (Date.now() - localSaveAt > 1000) saveLocalNow();
  Store.touch();
}
function saveNoteText() {
  if (Store.mode === 'account' && !Store.off) return 'Saved to your account. Open this page on another device and the same pet is there.';
  if (Store.localOk) return 'Saved in this browser only.';
  return 'Not saved in this view. The pet resets when you close it.';
}
