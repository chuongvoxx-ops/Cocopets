/* ---------- v723 HERO · her jobs (the contract: docs/JOBS.md) ----------
   HERO_JOBS.add(key, o)      a job, from its own file (31yk*, 31yl*): what it is called, its looks, moves, body, poser and fight. The Assassin is 31y3's own; what she wears now, her ranks and prices are 31y3's too
   HERO_JOBS.file(name, has)  fetches assets/hero/<name>.js once (hero/ beside the page): a promise of true or false     dir()  where those files lie
   HERO_JOBS.check(quiet)     gives a job whose rift is sealed, once; for an old save the seals it already has are counted. Returns the names that are new (the stage's end shows them: 21b), or says it itself in the town
   HERO_JOBS.cards()          what the Jobs page shows (21h)
   Passives. A job may have one (o.passive: { id, name, short, desc, mods }). The one of the job she wears always works. One of another job can be put in an open slot once that job stands at rank V; slots open at her levels 50, 90 and 120; the same one never twice.
   Taken along. JOB_SLOTS is the whole table: at which level of hers (HERO.level(), the one the fight's display shows; the user: "Just the hero's level": no job's rank counts) how many jobs come along into a fight, to be switched there (31yj5); JOB_EXTRA: beside the one she wears (false: she counts among them).
   HERO_JOBS.along()          the jobs taken along now, take(k, on) one in or out, places() the places and their levels, ring() the worn one and then the others in the order the JOB button goes through them
   HERO_JOBS.mod(kind)        the product of what works now, 1 without (kinds: dive = the whole diving swirl of whoever dives in her party) ---------- */
const JOB_SLOTS = [[20, 1], [50, 2], [100, 3]], JOB_EXTRA = true;
var HERO_JOBS = (() => {
  if (typeof HERO === 'undefined' || !HERO) return null;
  const DEF = HERO.DEF, SLOT_LV = [50, 90, 120], LD = {}, V = typeof HERO_BOY_V !== 'undefined' ? HERO_BOY_V : '1', dir = () => (typeof location !== 'undefined' && location.protocol === 'file:' ? 'assets/hero/' : 'hero/');
  function add(key, o) { const word = {}, learn = {}; for (const k in o.moves) { const [slot, r, name, glyph, cost, cd, desc, el] = o.moves[k]; learn[k] = [slot, r]; word[k] = { slot, own: true, hero: 1, key: k, name, glyph, el: el || o.el, mult: 1, cost, cd, desc }; }
    const N = o.normal, looks = {}; for (const k in o.looks) looks[k] = { name: o.looks[k].name, r: o.looks[k].r }; if (typeof NORMAL_IV !== 'undefined') NORMAL_IV[N.key] = N.iv;
    const P = o.unlock && typeof RIFT_PLAN !== 'undefined' ? RIFT_PLAN.find(r => r.n === o.unlock.rift) : null;
    return (DEF[key] = Object.assign({}, o, { key, word, learn, looks, rift: P ? P.id : null, riftName: P ? P.name : '', els: o.els || [e8Of(o.el)], aura: o.aura || e8Of(o.el), bonus: o.bonus || null, passive: o.passive || null, normal: Object.assign({ slot: 'normal', own: true, hero: 1, el: o.el, mult: 1, cost: 0, cd: 0 }, N) })); }
  const one = u => new Promise(r => { const s = document.createElement('script'); s.src = u; s.onload = () => { s.remove(); r(true); }; s.onerror = () => { s.remove(); r(false); }; document.head.appendChild(s); });
  function file(name, has) { if (has()) return Promise.resolve(true); if (LD[name]) return LD[name]; const go = (async () => { for (const d of dir() === 'hero/' ? ['hero/', 'assets/hero/'] : ['assets/hero/', 'hero/']) if ((await one(d + name + '.js?v=' + V)) && has()) return true; delete LD[name]; return false; })(); return (LD[name] = go); }
  /* ---- given once ---- */
  const rec = k => { const J = st.human && st.human.jobs; return J ? J[k] || (J[k] = { mv: {} }) : null; };
  function check(quiet) { if (typeof st === 'undefined' || !st || !st.human || !st.human.jobs) return []; const L = []; for (const k in DEF) { const q = DEF[k]; if (!q.rift || !riftSealed(q.rift)) continue; const r = rec(k); if (r.got) continue; r.got = 1; L.push(q); take(k, true); /* (it comes along at once where a place is free) */ } if (L.length) { if (typeof saveSoon === 'function') saveSoon(); if (!quiet) { toast(L.map(q => q.name).join(' and ') + ' unlocked. Jobs are in Pets & Team.', 4200); if (typeof sfx !== 'undefined' && sfx.unlock) sfx.unlock(); } } return L; }
  const fresh = k => { const r = rec(k); return !!(k !== 'assassin' && HERO.got(k) && !(r && r.seen)); }, seen = k => { const r = rec(k); if (r && !r.seen) { r.seen = 1; if (typeof saveSoon === 'function') saveSoon(); } };
  const cards = () => Object.keys(DEF).map(k => { const q = DEF[k], ok = HERO.got(k), n = t => { const L = Object.keys(q.learn).filter(m => (t === 'ult') === (q.learn[m][0] === 'ult')); return [L.filter(m => q.learn[m][1] <= HERO.rank(k)).length, L.length]; }; return { key: k, name: q.name, role: q.role, els: q.els, ui: q.col.ui, weapon: q.weapon.line, ok, on: HERO.job() === k, fresh: fresh(k), rank: HERO.rank(k), rom: HERO.ROM[HERO.rank(k)], strong: n('strong'), ult: n('ult'), face: HERO.face(k === HERO.job() ? null : bestLook(k), null, k), cond: ok || !q.unlock ? '' : `Seal Rift ${q.unlock.rift}, ${q.riftName}` }; });
  const bestLook = k => { const q = DEF[k], r = HERO.rank(k), L = Object.keys(q.looks).filter(l => r >= q.looks[l].r), w = rec(k); return w && L.includes(w.look) ? w.look : L.pop(); };
  /* ---- taken along ---- */
  const room = () => { const l = HERO.level(); let n = 0; for (const [lv, k] of JOB_SLOTS) if (l >= lv) n = k; return JOB_EXTRA ? n : Math.max(0, n - 1); }, places = () => JOB_SLOTS.slice(JOB_EXTRA ? 0 : 1).map(([lv], i) => ({ i, lv, open: i < room() }));
  const wish = () => { const L = (st.human && st.human.eqj) || [], w = HERO.job(); return L.filter((k, i) => DEF[k] && k !== w && HERO.got(k) && L.indexOf(k) === i); }, along = () => wish().slice(0, room()), ring = () => [HERO.job()].concat(along());
  function take(k, on) { if (!DEF[k] || !HERO.got(k) || k === HERO.job()) return false; const L = along().filter(q => q !== k); if (on) { if (L.length >= room()) return false; L.push(k); } st.human.eqj = L; if (typeof saveSoon === 'function') saveSoon(); return true; }
  /* ---- passives ---- */
  const slots = () => SLOT_LV.map((lv, i) => ({ i, lv, open: HERO.level() >= lv })), learnt = () => Object.keys(DEF).filter(k => DEF[k].passive && HERO.got(k) && HERO.rank(k) >= 5);
  const put = () => { const L = learnt(), S = (st.human && st.human.pas) || [], w = HERO.job(), was = new Set([w]); return slots().map(q => { const k = q.open && L.includes(S[q.i]) && !was.has(S[q.i]) ? S[q.i] : null; if (k) was.add(k); return k; }); };
  const works = () => { const w = DEF[HERO.job()], L = put().filter(Boolean).map(k => DEF[k].passive); return (w.passive ? [w.passive] : []).concat(L); };
  const mod = kind => { let v = 1; for (const p of works()) if (p.mods && p.mods[kind]) v *= p.mods[kind]; return v; };
  /* v735: High Jump (20b): 0 none, 1, 2 the super one; the worn job gives by its own rank, one in a slot stands at rank V anyway */ const high = () => { const has = k => !!(DEF[k].passive && DEF[k].passive.mods && DEF[k].passive.mods.high), w = HERO.job(); return put().some(k => k && has(k)) ? 2 : has(w) ? (HERO.rank(w) >= 5 ? 2 : 1) : 0; };
  /* k: a job's key, or null to empty the slot */ function wear(i, k) { const q = slots()[i]; if (!q || !q.open) return false; const P = put(); if (k) { if (!learnt().includes(k) || k === HERO.job()) return false; const j = P.indexOf(k); if (j >= 0) P[j] = null; } P[i] = k || null; st.human.pas = P; if (typeof saveSoon === 'function') saveSoon(); return true; }
  return { along, take, places, room, ring, add, file, dir, check, cards, seen, fresh, DEF, SLOT_LV, slots, learnt, put, works, mod, high, wear };
})();
if (typeof window !== 'undefined') window.HERO_JOBS = HERO_JOBS;
