/* ---------- Dungeon: a top-down action game across sixteen lands. Your pet moves with the stick, attacks where you tap, uses its Strong
   attack and Ult, dodges through attacks and levels up. Every floor ends with a boss once its monsters are beaten. ---------- */
const NORMAL_IV = { h_blades: 0.42 /* v682 HERO: her four steps (31y4) */, n_twin: 0.28, n_volley: 0.32, n_spread: 0.36, n_lance: 0.34, n_seeker: 0.36, n_wave: 0.3, n_burst: 0.2, n_chain: 0.36, n_orbit: 0.36, n_bouncer: 0.4, n_boomerang: 0.55, n_shard: 0.34,
  firedart: 0.16, icicle: 0.3, leafblade: 0.3, sparkzap: 0.34, bubblebomb: 0.42, shadowclaw: 0.38, prismlaser: 0.3, starboom: 0.62, comet: 0.72 };
const FOG_COL = { halls: '#07050E', swamp: '#0B1813', caves: '#05060F', high: '#E8F3FB', frost: '#081222', hell: '#140504', heaven: '#F6F0FF', keep: '#050309' };
const DARK_COL = { halls: '4,3,12', swamp: '4,16,11', caves: '3,4,14', high: '0,0,0', frost: '4,10,24', hell: '26,5,2', heaven: '0,0,0', keep: '5,2,10' };
/* random events that liven up a floor */
const DUN_EVENTS = ['ambush', 'meteors', 'coinrain', 'quake', 'bloodmoon', 'surge', 'lightning', 'ambush', 'meteors'];
/* how big a pet is in the Dungeon: babies are small, evolved pets tower over the monsters */
function dunPetSize(p, form) { if (p && p.hero) return 1;   /* v682 HERO */ return clamp(((STAGES[p.stage] || STAGES[1]).scale) * ((form && form.grow) || 1) * ((p.dna && p.dna.size) || 1) / 0.84, 0.66, 1.5); }
GAMES.dungeon = {
  create(api) {
    const F = api.def; let PI = F.pet, AB = PI.AB, KIT = PI.kit, TW = AB.twist;
    /* the party: up to four pets come in; one is played, the others wait to be switched in. Each keeps its own health, magic and cooldowns */
    const party = (F.party && F.party.length ? F.party : [{ p: st, kit: F.pet }]).map((m, i) => ({ p: m.p, kit: m.kit, ST: petCombat(m.p), hp: 0, mp: 0, cd: { cdS: 0, cdS2: 0, cdS3: 0, cdU: 0 }, down: false, sprites: (arc.partySprites && arc.partySprites[i]) || arc.sprites, el: petElement(m.p) }));
    if (party[0] && party[0].p.hero && party[0].sprites) arc.sprites = party[0].sprites;   /* v685 HERO: she leads: what is stamped out of "the played one's" pictures (after-images) was the lead pet's until the first switch */
    party.forEach(m => { m.hp = m.ST.hp; m.mp = m.ST.mp; });
    let cur = 0, P = party[0].p;
    const R = mulberry32((F.seed || Math.floor(Math.random() * 2147483647)) >>> 0);
    // the floor's rule (20l): rolled from its seed before the floor is laid out, since a boon or bane can change how many
    // monsters it holds; a curse that bares the party strips the accessories from every pet's stats
    F.rules = rollFloorRules(F, R); const RU = F.rules;
    if (RU.mCount !== 1) { F.pack = Math.max(3, Math.round(F.pack * RU.mCount)); F.maxMons = Math.max(12, Math.round(F.maxMons * RU.mCount)); }
    if (RU.curse && RU.curse.id === 'noacc') party.forEach(m => { m.ST = petCombat(Object.assign({}, m.p, { acc: {} })); m.hp = m.ST.hp; m.mp = m.ST.mp; });
    const M = F.forest ? AF.game.map(F) /* AF H1: the Ancient Forest's one fixed map, decoded from AF_TERRAIN (30d); never rolled */ : F.rift && (F.rift.gate || F.rift.kind === 'puzzle') ? genRift(F) : genFloor(F, R), MW = M.MW, MH = M.MH, G = M.G, PB = BIOMES[F.biome];
    M.fill = PB.out ? T_GAP : T_SOLID;
    M.decalsByChunk = new Map();
    for (const d of M.decals) { const keys = new Set(); [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].forEach(([ox, oy]) => keys.add(Math.floor((d.x + ox) / DunWorld.CH) + ',' + Math.floor((d.y + oy) / DunWorld.CH))); keys.forEach(k => { if (!M.decalsByChunk.has(k)) M.decalsByChunk.set(k, []); M.decalsByChunk.get(k).push(d); }); }
    const EL = k => ELEMENTS[k] || ELEMENTS.spark;
    const god = !!(st && st.dun && st.dun.god);
    let ST = party[0].ST;
    let SIZE = dunPetSize(P, formOf(P)), OY = 0.25 * SIZE;
    const PET_K = 1.15 * 0.9;   // (v376b) the pet drawn larger than its tile-based size (Giant keeps its x1.35 on top), the camera unchanged; (v379) 10% smaller again
    const me = { x: M.start.x, y: M.start.y, r: 0.2 + 0.1 * SIZE, hp: ST.hp, mp: ST.mp, ax: 0, ay: -1, face: 1, inv: 0, hurtT: 9, dash: null, spin: null, leap: null, beam: null, dead: false, bob: 0, lvFx: 0, z: 0, vx: 0, vy: 0, dodge: null, chill: 0, push: null, tilt: 0, sq: 0, wx: M.start.x, wy: M.start.y, atk: ATK_POSE.rec() /* v608 AA: the normal attack's pose and face */ };
    const g = { roll: { a: 0 } /* v571 R13: the camera's roll (radians; a rift with surfaces of other orientations sets it) */, t: 0, frostbite: 0, ts: 1, hitStop: 0, slowT: 0, won: false, over: false, coins: 0, kills: 0, xp: 0, lvls: 0, combo: 0, comboT: 0, comboBest: 0, total: 0, normalT: 0.4, cdS: 0, cdS2: 0, cdS3: 0, cdU: 0, warpT: 0, stopT: 0, shieldT: 0, phoenixT: 0, flash: 0, flashC: '#FFFFFF', hurtV: 0, zoom: 1, zoomP: 1, zoomT: 0, intro: 2.4, boss: null, bossIntro: 0, lastHit: 0, ultReady: false, shownTips: {}, dodgeCd: 0, dodges: 0, perfects: 0, counterT: 0, buff: {}, guardHP: 0, guardMax: 1, dmgTaken: 0, gems: [], accs: [], gremlin: null, elapsed: 0, hpShow: 1, movedOnce: false, seenNew: {},
      taps: 0, tapBuf: 0, tapAim: null, tapFx: 0, pw: {}, pwT: 0, swordA: 0, eventT: 18 + Math.random() * 10, eventN: 0, bloodT: 0, bossWake: 0, cleared: false, stonesGot: 0, lastTapT: -9, food: {} };
    const cam = { x: me.x, y: me.y, sm: 0, st: 0 };
    let RULES = null;   // the floor's rule (20l): keys, curses, boons; made once the helpers below exist
    let TS = 40;
    const layout = () => { TS = Math.round(clamp(Math.min(api.W / 9.6, api.H / 12.5), 28, 64) * 1.15); };   /* (v376: the camera 15% closer) */
    layout();
    let AN = null;   // the summoned Animas (20g)
    let RX = null;   // elemental marks and reactions (20j)
    const mons = [], shots = [], eshots = [], zones = [], parts = [], amb = [], rings = [], bolts = [], texts = [], lights = [], banners = [], picks = [], helpers = [];
    const pots = M.pots.map(p => Object.assign({ hp: p.kind === 'chest' ? 3 : 1, flash: 0, v: Math.floor(R() * 4) }, p));
    const shrines = M.shrines.map(s => Object.assign({ used: false, t: R() * 6 }, s));
    const hazards = M.hazards.map(h => Object.assign({ t: h.ph || 0, st: 'idle' }, h));
    const traps = M.traps.map(t => Object.assign({ t: t.ph || 0, st: 'idle', on: false, px: t.x, py: t.y, dir: 1 }, t));
    const stones = M.stones.map(s => Object.assign({ t: R() * 6, got: false }, s));
    if (RU.curse && RU.curse.id === 'nostone') stones.length = 0;
    let BOSS_KIND = F.rift && F.bossKind ? F.bossKind : floorBossKind(F, R);
    // (the Tower's bosses are all Rift-touched Cocopets: the floor's own one is made now, so its name heads the floor; it
    // fights with the floor's kind of boss for its attacks. Super Fiends keep their own shapes)
    const towerEvil = (k, i) => RiftEvil.make((((F.seed || 1) * 7919) ^ (F.n * 104729) ^ (k * 2654435761) ^ (i * 40503)) >>> 0);
    let towerEvilN = 0;
    const FLOOR_EVIL = !F.rift && !F.fiend && !F.forest /* AF H12 */ && typeof RiftEvil !== 'undefined' ? towerEvil(1, 0) : null;
    F.bossName = F.fiend ? F.fiend.name : FLOOR_EVIL ? FLOOR_EVIL.name : BOSS_KIND.name + romanN(F.loop);
    const propList = [];
    M.props.forEach((kind, k) => propList.push({ x: (k % MW) + 0.5, y: Math.floor(k / MW) + 0.92, kind, v: Math.floor(DunArt.th(k % MW, Math.floor(k / MW), 3) * 4), biome: BIOME_ORDER[M.BI[k]], k }));
    const explored = new Uint8Array(MW * MH); if (F.forest /* AF H2: no fog in the forest */ || F.fiend || (F.rift && F.rift.kind !== 'fight')) explored.fill(1);
    let RIFT = null;   // a rift stage's module (20m): its objects, puzzle and way on
    /* AF (docs/FOREST.md 5.4): the Ancient Forest's stage module, AF.game.create(X) (30k; 30d's bare one until then). It is held in RIFT too, so
       every RIFT.* call serves it; FR is null in every other mode, and each forest hook below is `FR &&` guarded: the Tower, the Rifts,
       the gates and the Super Fiends run the code they always ran. What the engine asks of FR: block, blocked, move, los, flow (H2, H3),
       petMode, air, land (H4), key (H5), idle, boss, drawBoss, holds, onKill (H6), canHit, canHurt, sees, hides, canPick (H7), matLv (H12),
       mini (H2), chunk, backdrop, intro, preload, destroy, and the rift module's own: update, goal, ents, drawGround, drawObj, drawOver, tap, cam, hud */
    let FR = null;
    let expV = 0;   // counts the tiles explored, so pictures of the explored floor know when to repaint
    const miniNew = [];   // tiles explored since the minimap last looked
    const flow = new Int16Array(MW * MH);
    let flowT = 0;

    /* ---------- the map: walls block everything, gaps (water, sky, lava) only block walkers ---------- */
    const inMap = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
    const tileAt = (x, y) => inMap(x, y) ? G[y * MW + x] : T_SOLID;
    const walkAt = (x, y) => T_WALK[tileAt(x, y)] === 1;
    const solidAt = (x, y) => tileAt(x, y) === T_SOLID;
    const gapAt = (x, y) => tileAt(x, y) === T_GAP;
    const wallAt = solidAt;
    function blockT(tx, ty, mode) { if (!inMap(tx, ty)) return true; if (FR) return FR.block(tx, ty, mode);   /* AF H3: a tile with no walk surface at all (any floor) */ const t = G[ty * MW + tx]; return mode === 2 ? false : mode === 1 ? t === T_SOLID : T_WALK[t] !== 1; }
    function blocked(x, y, r, mode) {
      if (FR) return FR.blocked(x, y, r, mode);   /* AF H3: height steps (a ledge is a wall to a walker) and floors */
      const x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r);
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        if (!blockT(tx, ty, mode)) continue;
        const cx = clamp(x, tx, tx + 1), cy = clamp(y, ty, ty + 1);
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r) return true;
      }
      return false;
    }
    function moveEnt(e, dx, dy, mode) {
      if (mode == null) mode = e.mv || 0;
      if (FR) return FR.move(e, dx, dy, mode);   /* AF H3: the same stepping against the height field; it keeps the body's height and floor (e.afz, e.fl) */
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 0.2));
      let hit = false;
      const stuck = blocked(e.x, e.y, e.r, mode);
      for (let i = 0; i < n; i++) {
        const sx = dx / n, sy = dy / n;
        e.x += sx; if (!stuck && blocked(e.x, e.y, e.r, mode)) { e.x -= sx; hit = true; }
        e.y += sy; if (!stuck && blocked(e.x, e.y, e.r, mode)) { e.y -= sy; hit = true; }
      }
      if (stuck && blocked(e.x, e.y, e.r, mode)) settle(e, mode);
      return hit;
    }
    /* nudge something that ended up overlapping a wall or a drop back onto open ground */
    function settle(e, mode) {
      let best = null, bd = 1e9;
      const tx0 = Math.floor(e.x), ty0 = Math.floor(e.y);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const tx = tx0 + dx, ty = ty0 + dy; if (blockT(tx, ty, mode)) continue; const px = tx + 0.5, py = ty + 0.5, d = Math.hypot(px - e.x, py - e.y); if (d < bd && !blocked(px, py, e.r, mode)) { bd = d; best = [px, py]; } }
      if (best) { const k = Math.min(1, 0.22 / (bd || 1)); e.x += (best[0] - e.x) * k; e.y += (best[1] - e.y) * k; }
    }
    function unstick(m) {
      const mode = m.mv || 0;
      if (!blocked(m.x, m.y, m.r, mode)) return;
      for (let rr = 0.25; rr < 1.6; rr += 0.25) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, x = m.x + Math.cos(a) * rr, y = m.y + Math.sin(a) * rr; if (!blocked(x, y, m.r, mode)) { m.x = x; m.y = y; return; } }
    }
    // a free spot near (tx, ty) for something placed (a key's shards, a lesser boss): by the walls alone, since the
    // pet's distance field may not reach a far room yet
    function freeSpot(tx, ty, r) {
      const ok = (x, y) => inMap(Math.floor(x), Math.floor(y)) && !blocked(x, y, r, 0);
      if (ok(tx, ty)) return { x: tx, y: ty };
      for (let rr = 0.3; rr < 5; rr += 0.3) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = tx + Math.cos(a) * rr, y = ty + Math.sin(a) * rr; if (ok(x, y)) return { x, y }; }
      return null;
    }
    function walkPoint(tx, ty, m) {
      const r = m ? m.r : 0.4, mode = m && m.mv === 1 ? 1 : 0;
      const ok = (x, y) => !blocked(x, y, r, mode) && (mode === 1 || flow[Math.floor(y) * MW + Math.floor(x)] < 9999 || !inMap(Math.floor(x), Math.floor(y)));
      if (ok(tx, ty)) return { x: tx, y: ty };
      for (let rr = 0.3; rr < 4; rr += 0.3) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = tx + Math.cos(a) * rr, y = ty + Math.sin(a) * rr; if (ok(x, y)) return { x, y }; }
      return { x: m && isFinite(m.x) ? m.x : tx, y: m && isFinite(m.y) ? m.y : ty };   /* (an options object like { r, mv } has no x: it gave NaN when nothing walkable was near, a stone dropped by a pet flying offshore on Nidhogg say) */
    }
    function los(x0, y0, x1, y1) {
      if (FR) return FR.los(x0, y0, x1, y1);   /* AF H3: walls, ridges and ceilings between */
      const dx = x1 - x0, dy = y1 - y0, d = hyp(dx, dy), n = Math.ceil(d * 3);
      for (let i = 1; i < n; i++) { const t = i / n; if (solidAt(Math.floor(x0 + dx * t), Math.floor(y0 + dy * t))) return false; }
      return true;
    }
    function rayLen(x, y, a, max) { for (let s = 0.3; s < max; s += 0.2) if (solidAt(Math.floor(x + Math.cos(a) * s), Math.floor(y + Math.sin(a) * s))) return s; return max; }
    function buildFlow() {
      if (FR) { FR.flow(flow); return; }   /* AF H2: a 96 x 96 window round the pet, cleared and searched with a reused queue, by the step rule */
      flow.fill(9999);
      const q = new Int32Array(MW * MH); let h = 0, tl = 0;
      const sx = Math.floor(me.x), sy = Math.floor(me.y);
      if (!walkAt(sx, sy)) return;
      flow[sy * MW + sx] = 0; q[tl++] = sy * MW + sx;
      while (h < tl) {
        const k = q[h++], x = k % MW, y = (k / MW) | 0, d = flow[k] + 1;
        if (d > 45) continue;
        if (x > 0 && T_WALK[G[k - 1]] && flow[k - 1] > d) { flow[k - 1] = d; q[tl++] = k - 1; }
        if (x < MW - 1 && T_WALK[G[k + 1]] && flow[k + 1] > d) { flow[k + 1] = d; q[tl++] = k + 1; }
        if (y > 0 && T_WALK[G[k - MW]] && flow[k - MW] > d) { flow[k - MW] = d; q[tl++] = k - MW; }
        if (y < MH - 1 && T_WALK[G[k + MW]] && flow[k + MW] > d) { flow[k + MW] = d; q[tl++] = k + MW; }
      }
    }
    function flowStep(m, away) {
      const tx = Math.floor(m.x), ty = Math.floor(m.y);
      let best = null, bd = away ? -1 : (flow[ty * MW + tx] || 9999);
      if (away) bd = flow[ty * MW + tx];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = tx + dx, ny = ty + dy;
        if (!walkAt(nx, ny) || (dx && dy && (!walkAt(tx + dx, ty) || !walkAt(tx, ty + dy)))) continue;
        const d = flow[ny * MW + nx] + (dx && dy ? (away ? -0.4 : 0.4) : 0);
        if (away ? d > bd : d < bd) { bd = d; best = [nx + 0.5, ny + 0.5]; }
      }
      return best;
    }

    /* ---------- effects ---------- */
    const part = o => { if (parts.length > 420) parts.splice(0, 30); parts.push(o); };
    const ring = (x, y, r0, r1, life, color, w) => { if (rings.length > 60) rings.shift(); rings.push({ x, y, r0, r1, life, max: life, color, w: w || 0.18 }); };
    const light = (x, y, r, life) => { if (lights.length > 40) lights.shift(); lights.push({ x, y, r, life, max: life }); };
    const shake = (m, t) => { cam.sm = Math.max(cam.sm, m); cam.st = Math.max(cam.st, t || 0.25); };
    const flash = (a, c) => { g.flash = Math.max(g.flash, a); g.flashC = c || '#FFFFFF'; };
    // the world turned negative for a moment (Doomsday, the Hollow Moon's detonation): a scene-only post-process drawn after
    // the fx and before the HUD; under Fewer effects it is a brief violet flash instead, never a strobe
    // (Fewer effects is a speed setting, so it keeps the negative; only the system's Reduce Motion swaps it for a soft flash.
    //  It also lasts at least three drawn frames, so a slow impact frame can't swallow it)
    const negative = d => { if (typeof reduceMotion !== 'undefined' && reduceMotion) { flash(0.35, '#D0AEFF'); return; } g.negT = Math.max(g.negT || 0, d || 0.5); g.negF = Math.max(g.negF || 0, 3); };
    const hitstop = t => { g.hitStop = Math.max(g.hitStop, t); };
    const SPOFF = () => typeof window !== 'undefined' && window.__SP_OFF === 1;   /* v439 SP: the A/B switch */
    let cosS = 12345; const cosR = () => { if (SPOFF()) return Math.random(); cosS = (cosS * 16807) % 2147483647; return (cosS - 1) / 2147483646; };   /* (v439 SP: a label's jitter from its own little generator, not the game's dice: how many labels are shown never changes a fight) */
    function text(x, y, s, color, size, o) { if (texts.length > 40) texts.shift(); texts.push(Object.assign({ x: x + (cosR() - 0.5) * 0.3, y, s: String(s), color: color || '#FFFFFF', size: size || 15, life: 0.85, max: 0.85, vy: -1.6 }, o || {})); }
    function dmgText(m, dmg, color, size, crit, dot) {
      const t = m.dmgT, win = dot && t && t.dot && !SPOFF() ? 0.62 : 0.22;   /* (v439 SP: a burn's or poison's ticks (every half second) add into the tick label still up, a short-window total, as quick hits already did; the damage itself is untouched) */
      if (!crit && t && t.life > t.max - win && texts.includes(t) && (SPOFF() || !!t.dot === !!dot)) { t.n += dmg; t.s = String(Math.round(t.n)); t.size = Math.min(size + 6, t.size + 0.6); return; }
      /* v733: numbers that come quickly on one foe stand apart */ const k = m.dmgN = ((m.dmgN || 0) + 1) % 5, sp = SPOFF() ? 0 : 1; text(m.x + sp * [0, 0.46, -0.46, 0.24, -0.28][k], m.y - m.r - 0.25 - (m.z || 0) + sp * [0, -0.10, 0.06, 0.30, -0.34][k], Math.round(dmg), color, size, crit ? { crit: true } : null);
      m.dmgT = texts[texts.length - 1]; m.dmgT.n = dmg; if (dot) m.dmgT.dot = 1;
    }
    /* one big banner at a time; small ones stack two deep, newest at the bottom */
    function banner(s, sub, color, life, big, astral, kind) {   /* (v483 UB: kind, optional: 'hazard' (a trap's first warning), 'boss' (a boss's roar): the sleek banner's accent, 20b4) */
      if (banners.some(b => b.s === s && b.t < 0.5)) return;
      if (big && (g.intro > 0 || g.introK > 0) && F.rift && s === F.rift.name.toUpperCase()) { if (sub && sub !== cardLine()) { g.introSay = sub; g.introK = Math.max(g.introK || 0, 2.4); } return; }   /* v642 HD: the stage's name stands on its opening card already: the card takes the line and stays for it, no second title under it */
      const nB = { s, sub, big: !!big, astral: !!astral, kind: kind || '' }, nO = { puzzle: !!(F.rift && F.rift.kind === 'puzzle') }, isN = b => SLEEK.popped(b, nO), N = isN(nB);   /* v649: the small notices at the right stand under one another (three at most), beside whatever is up in the middle */
      const same = banners.filter(b => b.big === !!big && isN(b) === N), notes = N ? banners.filter(isN) : null;
      if (N) { if (notes.length >= 3) banners.splice(banners.indexOf(notes[0]), 1); }
      else if (big) same.forEach(b => { b.t = Math.max(b.t, b.life * 0.8); });
      else if (same.length >= 2) banners.splice(banners.indexOf(same[0]), 1);
      banners.push({ s, sub: sub || '', color: color || '#FFE37A', t: 0, life: life || 1.6, big: !!big, astral: !!astral, kind: kind || '' });
    }
    function sparks(x, y, color, n, sp, o) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (sp || 5) * (0.35 + Math.random() * 0.9); part(Object.assign({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.25 + Math.random() * 0.3, max: 0.55, size: 2 + Math.random() * 1.6, color, drag: 3 }, o || {})); } }
    function boom(x, y, r, color, core, o) {
      o = o || {};
      ring(x, y, 0.2, r, 0.38, color, 0.32); ring(x, y, 0.1, r * 0.7, 0.28, core || '#FFFFFF', 0.2);
      part({ kind: 'glow', x, y, vx: 0, vy: 0, life: 0.32, max: 0.32, size: r * 1.6, color });
      part({ kind: 'glow', x, y, vx: 0, vy: 0, life: 0.18, max: 0.18, size: r * 0.9, color: core || '#FFFFFF' });
      sparks(x, y, color, o.n || 14, r * 6);
      for (let i = 0; i < (o.smoke || 4); i++) { const a = Math.random() * 6.283; part({ kind: 'smoke', x: x + Math.cos(a) * r * 0.3, y: y + Math.sin(a) * r * 0.3, vx: Math.cos(a) * 1.2, vy: Math.sin(a) * 1.2 - 0.4, life: 0.7, max: 0.7, size: r * 0.35, color: 'rgba(40,30,60,' }); }
      light(x, y, r * 2.4, 0.4);
      shake(o.shake || r * 3, 0.22);
    }
    function zap(x1, y1, x2, y2, color, w) {
      const pts = [[x1, y1]], n = Math.max(3, Math.ceil(hyp(x2 - x1, y2 - y1) * 2.2));
      for (let i = 1; i < n; i++) { const t = i / n; pts.push([lerp(x1, x2, t) + (Math.random() - 0.5) * 0.5, lerp(y1, y2, t) + (Math.random() - 0.5) * 0.5]); }
      pts.push([x2, y2]);
      bolts.push({ pts, life: 0.22, max: 0.22, color, w: w || 3 });
    }
    function skyBolt(x, y) { const pts = []; let px = x + (Math.random() - 0.5) * 2, py = y - 7; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([lerp(px, x, t) + (i < 8 ? (Math.random() - 0.5) * 0.8 : 0), lerp(py, y, t)]); } return pts; }
    const timers = [];
    let wornBy = null;   // (Winds of Oblivion's attribution: see byRun, above hurtPet)
    let gndHit = false; const GND = { ground: true };   /* v490 JB: ground-only harm being resolved (a circle tell's strike, hazards, traps): a jumping pet clears it (hurtPet) */
    function after(t, f) { timers.push({ t, f, by: wornBy }); }   /* (by: the monster whose turn set it, for Winds of Oblivion's attack cut) */
    const hexA = (h, a) => { const [r, gg, b] = hexRGB(h); return `rgba(${r},${gg},${b},${clamp(a, 0, 1)})`; };

    /* ---------- monsters ---------- */
    const k = F.k;
    function spawnMon(type, x, y, o) {
      const D = MON[type] || MON.blob, el = o && o.elite;
      const m = Object.assign({ type, x, y, r: D.r * (el ? 1.35 : 1), hp: D.hp * F.hpMul * F.monHp * RU.mHp * (el ? 3 : 1), spd: D.spd * RU.mSpd * (el ? 1.12 : 1) * (0.92 + Math.random() * 0.16), dmg: D.dmg * F.dmgMul * F.monDmg * RU.mDmg * 1.25 * (el ? 1.3 : 1), xp: D.xp * (1 + 0.15 * k) * (el ? 4 : 1) * 0.65,
        color: D.color, t: Math.random() * 5, cd: 1 + Math.random() * 1.5, atkCd: 0, aggro: false, flash: 0, burn: 0, burnD: 0, venom: 0, venomT: 0, chill: 0, freeze: 0, stun: 0, kbx: 0, kby: 0, elite: !!el, state: 'move', st: 0, wob: Math.random() * 6.28, kids: 0,
        mv: D.ghost ? 2 : D.fly ? 1 : 0, z: 0, hitSq: 0, face: 1, ph: Math.random(), still: !!D.still, flank: Math.random() * 6.283 }, o || {});
      if (el) {
        const keys = AFFIX_KEYS.slice(); m.affixes = [];
        for (let i = 0; i < F.affixes; i++) m.affixes.push(keys.splice(Math.floor(Math.random() * keys.length), 1)[0]);
        if (m.affixes.includes('swift')) m.spd *= 1.55;
        if (m.affixes.includes('shielded')) { m.shieldMax = m.hp * (F.rift || F.forest /* AF H12 */ ? 0.2 : 0.45); m.shield = m.shieldMax; }
        m.ename = m.affixes.map(a => AFFIXES[a].name).join(' ') + ' ' + D.name;
      }
      if (type === 'gremlin') { m.life = 15; m.hp = 150 * F.hpMul * F.monHp * 0.6; m.coinStep = 0; }
      m.maxhp = m.hp;
      unstick(m);
      m.wx = m.x; m.wy = m.y;
      mons.push(m);
      return m;
    }
    function packType(biome, exclude) {
      const list = F.types.filter(t => t !== 'nest' && t !== exclude);
      // above floor 100 the high lands' own creatures lead the packs; the old ones still turn up now and then
      let tot = 0; const w = list.map(t => { const v = (MON[t].bio.includes(biome) ? 4 : 1) * (t === 'totem' ? 0.35 : 1) * (F.high && !HIGH_MON.includes(t) ? 0.35 : 1); tot += v; return v; });
      let r = R() * tot; for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
      return list[0] || 'blob';
    }
    /* packs swarm together: each member takes a slot around the pet so they surround instead of queueing */
    let brutes = 0; const bruteQ = [];
    // (F.typeShare: a type held to a share of the rolled monsters and at most three to a pack, so a floor never
    // turns up a crowd of them; a rift's typeShare, e.g. Rift 9's gaze scarabs)
    const tShare = F.typeShare || null, tCount = {}; let tAll = 0;
    const shareOk = (t, inPack) => !tShare || tShare[t] == null || ((tCount[t] || 0) < tShare[t] * (tAll + 1) && (inPack[t] || 0) < 3);
    const otherType = (avoid, inPack) => { const pool = F.types.filter(q => q !== 'nest' && q !== 'totem' && shareOk(q, inPack) && !(MON[q] && MON[q].still)); return pool.length ? pool[Math.floor(R() * pool.length)] : avoid; };
    M.packs.forEach((p, i) => {
      const n0 = F.pack + (R() < 0.5 ? 1 : 0), n = p.n > 0 ? p.n : n0, mainT = packType(p.biome, 'totem'), altT = packType(p.biome);
      const eliteHere = R() < F.elite;
      let totems = 0; const inPack = {};
      for (let j = 0; j < n; j++) {
        let t = j % 3 === 2 ? altT : mainT;
        const still = MON[t] && MON[t].still;
        if (still && totems++) t = mainT;
        if (!shareOk(t, inPack)) t = otherType(t, inPack);
        else if (tShare && !still) for (const k in tShare) if (k !== t && F.types.includes(k) && (tCount[k] || 0) + 1 <= tShare[k] * (tAll + 1) && (inPack[k] || 0) < 3 && (j % 4 === 1)) { t = k; break; }   // (and spread evenly: a few in each pack, not a crowd in one)
        tCount[t] = (tCount[t] || 0) + 1; inPack[t] = (inPack[t] || 0) + 1; tAll++;
        let x = p.x + (R() - 0.5) * 3.6, y = p.y + (R() - 0.5) * 3.6;
        if (!walkAt(Math.floor(x), Math.floor(y))) { x = p.x; y = p.y; }
        spawnMon(t, x, y, { elite: eliteHere && j === 0 && !still, pack: i, room: p.room, flank: j / n * 6.283 });
      }
      // (a brute with the pack now and then: one of the old bosses, fighting as a strong monster at half a mini boss's
      // health and half its blows; from the third floor, a few to a floor)
      if (!F.rift && !F.fiend && F.n >= 3 && brutes < (F.n < 10 ? 2 : 4) && R() < 0.3) { brutes++; bruteQ.push({ x: p.x, y: p.y, pack: i, room: p.room }); }
    });
    for (const q of bruteQ) { const pool = BOSSES.filter(b => !b.rift && (F.loop > 0 || !b.late) && (!b.titan || F.n >= 9)), here = pool.filter(b => b.biome === F.biome || (b.bio || []).includes(F.biome)), L = here.length ? here : pool;
      const bm = lesserBoss(q.x + 1.2, q.y, 0.5, '', L[Math.floor(R() * L.length)], { brute: true }); bm.brute = true; bm.dmg *= 0.5; bm.pack = q.pack; bm.room = q.room; bm.aggro = false; bm.xp = Math.round(bm.xp * 0.6); }
    M.nests.forEach(p => spawnMon('nest', p.x, p.y, { pack: -1 }));
    g.total = mons.length;
    // (floors 81 to 99: four lesser bosses roam the floor, one to a room, on top of its boss)
    if (RU.minis) { const rooms = M.rooms.map((r, i) => ({ r, i })).filter(o => o.i !== 0 && !o.r.arena && o.r.w * o.r.h >= 20); for (let i = 0; i < 4 && rooms.length; i++) { const o = rooms.splice(Math.floor(R() * rooms.length), 1)[0]; lesserBoss(o.r.x + o.r.w / 2, o.r.y + o.r.h / 2, 0.5); } }
    F.sec = M.sec; F.ter = M.ter; F.monCount = mons.length; F.shrineCount = M.shrines.length;
    /* the floor's boss: wakes once every monster is beaten. Finale floors keep it waiting in the arena; elsewhere it drops in next to you */
    // (B2: a kind other than the floor's own, for the four guardians; o.lesser: a lesser boss, roaming the floor with the
    // monsters or holding a key, with o.hpK of a guardian's health, that does not end the floor when it falls)
    function makeBoss(B2, o) {
      const B = B2 || BOSS_KIND, mini = !F.boss || !!(o && o.lesser), kindK = 0.5 + 0.5 * clamp(B.hp / BOSS_HP_MEAN, 0.5, 1.5);
      // (floor bosses, a floor's guardian and an act's boss alike: four times the health and blows 30% harder than they
      // were, then the Tower's own layers on top: monHp and monDmg by floor, and the floor's boon or bane)
      // (a rift's boss: its health and blows written for the rift's level, scaled by the pet's growth)
      const FF = F.forest && o && o.F ? o.F : F;   /* AF H8: the forest's bosses take the Tower's formula below with the floor of the forest's own level (o.F, a floorDef) */
      const hp = F.rift ? B.hp * F.hpMul * ((o && o.hpK) || 1) : 4 * FF.monHp * RU.mHp * ((o && o.hpK) || 1) * (mini ? 0.42 * BOSS_HP_MEAN * FF.hpMul * kindK * (1 + 0.3 * FF.loop) : B.hp * FF.hpMul * 1.7 * (1 + 0.4 * FF.loop));
      const bm = { type: 'boss', boss: B.id, bk: B, mini, lesser: !!(o && o.lesser), bname: o && o.name ? o.name : B2 ? B.name + romanN(F.loop) : F.bossName, x: 0, y: 0, r: B.r * (mini ? 0.9 : 1), hp, maxhp: hp, spd: B.spd * RU.mSpd * (mini ? 1.05 : 1), dmg: F.rift ? (B.dmg || 14) * F.dmgMul : 1.3 * FF.monDmg * RU.mDmg * 15 * FF.dmgMul * (mini ? 0.85 : 1.1) * (1 + 0.2 * FF.loop), xp: mini ? (30 + 8 * FF.n) : (60 + 15 * FF.n), color: B.color, glow: B.glow, aggro: true, act: 'enter', actT: 0, phase: 1, cd: 2.4, z: 0, t: 0, flash: 0, burn: 0, burnD: 0, venom: 0, venomT: 0, chill: 0, freeze: 0, stun: 0, kbx: 0, kby: 0, atkCd: 0, mv: B.fly || B.id === 'moth' || B.id === 'seraph' ? 1 : 0, hitSq: 0, face: 1, step: 0, flank: 0 };
      // (a Tower boss, of any rank, is a Rift-touched Cocopet; a brute, one of the old bosses fighting with the monsters, is not)
      if (!F.rift && !F.forest /* AF H12 */ && !(o && o.brute) && typeof RiftEvil !== 'undefined') { towerEvilN++; const E = !B2 && !(o && o.lesser) && FLOOR_EVIL ? FLOOR_EVIL : towerEvil(2, towerEvilN);
        bm.evil = E; bm.glow = E.acc; bm.bname = (o && o.name ? o.name : '') || E.name + (B2 && !(o && o.lesser) ? romanN(F.loop) : ''); if (RiftEvil.giant) RiftEvil.giant(bm); }   // v469 MB: a giant evil Cocopet at 0.8 of its old size (drawn and hit)
      return bm;
    }
    function bossSpot() {
      let best = null, bs = -1;
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * 6.283, d = 4.2 + (i % 3) * 0.9, x = me.x + Math.cos(a) * d, y = me.y + Math.sin(a) * d;
        if (!inMap(Math.floor(x), Math.floor(y)) || blocked(x, y, 1.2, 0) || flow[Math.floor(y) * MW + Math.floor(x)] >= 9999) continue;
        let room = 0; for (let yy = -2; yy <= 2; yy++) for (let xx = -2; xx <= 2; xx++) if (walkAt(Math.floor(x) + xx, Math.floor(y) + yy)) room++;
        const s = room + (los(me.x, me.y, x, y) ? 6 : 0) + Math.random();
        if (s > bs) { bs = s; best = { x, y }; }
      }
      return best || walkPoint(me.x + 3, me.y, { r: 1.2, mv: 0 });
    }
    function wakeBoss() {
      if (g.boss || g.won || me.dead) return;
      // (floors 41 to 59: four guardians at once, the floor's own and three more kinds; all must fall)
      const kinds = [BOSS_KIND]; if (RU.four) { const pool = BOSSES.filter(b => !b.rift && b.id !== BOSS_KIND.id && (F.loop > 0 || !b.late)); while (kinds.length < 4 && pool.length) kinds.push(pool.splice(Math.floor(R() * pool.length), 1)[0]); }
      kinds.forEach((B2, i) => {
        const bm = makeBoss(i ? B2 : null), p = i ? guardSpot(i) : bossSpot();
        bm.x = p.x; bm.y = p.y; bm.home = null; bm.cd = 2.4 + i * 0.6;
        mons.push(bm); if (!i) { g.boss = bm; g.bossIntro = 2.8; g.bossShow = null; }
        ring(p.x, p.y, 0.3, 3.4, 0.9, bm.glow, 0.35);
        warnZone({ x: p.x, y: p.y, r: bm.r * 1.6, life: 1.25, max: 1.25, color: bm.glow });
      });
      g.bossN = kinds.length; g.bossDown = 0;
      g.slowT = Math.max(g.slowT, 0.5);
      flash(0.35, g.boss.glow); shake(9, 0.5); api.sfx.hum();
    }
    // a spot for the i-th guardian: round the pet, well apart from the others
    function guardSpot(i) { const a = i / 4 * 6.283 + 0.8; for (let d = 4.5; d < 9; d += 0.7) { const x = me.x + Math.cos(a) * d, y = me.y + Math.sin(a) * d; if (inMap(Math.floor(x), Math.floor(y)) && !blocked(x, y, 1.2, 0) && flow[Math.floor(y) * MW + Math.floor(x)] < 9999) return { x, y }; } return walkPoint(me.x + Math.cos(a) * 4, me.y + Math.sin(a) * 4, { r: 1.2, mv: 0, x: me.x, y: me.y }); }
    /* a lesser boss (a key's keeper, or one of the four that roam a boon floor): a kind the floor likes, at half a
       guardian's health, asleep until the pet comes near */
    function lesserBoss(x, y, hpK, name, kind, opt) {
      const pool = BOSSES.filter(b => !b.rift && (F.loop > 0 || !b.late) && (!b.titan || F.n >= 9)), B2 = kind || pool[Math.floor(R() * pool.length)] || BOSS_KIND;
      const bm = makeBoss(B2, Object.assign({ lesser: true, hpK: hpK || 0.5, name: (name ? name + ' ' : '') + B2.name }, opt || {}));
      if (bm.evil) bm.bname = (name ? name + ' ' : '') + bm.evil.name;
      const p = freeSpot(x, y, 1.0) || freeSpot(x, y, 0.5) || { x, y }; bm.x = p.x; bm.y = p.y; bm.home = null; bm.act = 'move'; bm.landed = true; bm.aggro = !!name;
      mons.push(bm); g.total++; return bm;
    }

    /* ---------- the pet's damage, crits and signature effect ---------- */
    const critC = TW === 'crit' ? 0.26 : 0.08, critM = TW === 'crit' ? 2.6 : 2;
    // what the pet in play gets from its accessories (crits, defence, speed, haste, coins, experience, treasure find)
    const accK = k => (ST && ST.acc && ST.acc[k]) || 0;
    const FOOD = typeof PT_FOOD !== 'undefined' ? PT_FOOD : null;   /* v720: the meal eaten in Pocket Town (25d2) */
    const living = () => mons.filter(m => !m.dead);
    function nearestMon(x, y, maxD, skip, needLos) {
      let best = null, bd = maxD || 99;
      for (const m of mons) { if (m.dead || m === skip || m.pile && false || (skip && skip.has && skip.has(m)) || m.under || m.falling) continue; const d = hyp(m.x - x, m.y - y) - m.r; if (d < bd && (!FR || FR.sees(m)) /* AF H7: not through a floor */ && (!needLos || los(x, y, m.x, m.y))) { bd = d; best = m; } }
      return best;
    }
    function hitMon(m, dmg, o) {
      if (!m || m.dead || m.falling) return 0;
      if (FR && !FR.canHit(m, o)) return 0;   /* AF H7: no hit between floors or across a tall ledge */
      o = o || {}; if (g.rollOnly && !o.roll && !m.boss) { m.flash = 0.04; return 0; }
      if (m.fobj) { if (m.forward) { if (m.onHit) m.onHit(m, dmg, o); if (FD && FD.S.m && !FD.S.m.dead) hitMon(FD.S.m, dmg * m.forward, Object.assign({}, o, { viaWeak: m.kind === 'weak', weakKey: m.key, viaProxy: true })); m.flash = 0.09; if (PSN && dmg > 0) psHit(PSN, m); return dmg; } if (m.invuln) { m.flash = 0.06; return 0; } }
      // a fiend under the ground or the water can't be struck directly, only through the parts of it still out (anchors, eyes)
      if (m.boss && (m.act === 'enter' || m.act === 'sleep' || (m.under && !o.viaProxy))) return 0;
      // a flat share of a monster's own health (Final Judgement's) lands as it is: no crit, no buff, no stun, mark or
      // reaction bonus on top, so it means the same against every boss. Only the boss's own armour still turns it
      const flat = !!o.flat;
      let crit = false;
      if (!flat) {
        if (!o.dot && !o.noCrit && Math.random() < critC + accK('crit')) { crit = true; dmg *= critM + accK('critd'); }
        if (FOOD && !o.dot && (!o.src || o.src === 'normal')) dmg *= FOOD.k('atk');
        if (g.stopT > 0) dmg *= 2;
        if (g.collapse && !(o && o.react)) g.collapse.d += dmg;
        if (PFX && !o.dot && !o.wsec && (!o.src || o.src === 'normal' || o.src === 'normal2')) dmg *= 1 + PFX.k('normal');   /* v723 */
        if (g.buff.fury > 0) dmg *= 1.5;
        if (RULES) dmg *= RULES.dmgK();
        if (g.pw.giant) dmg *= 1 + 0.5 * g.pw.giant;
        if (g.counterT > 0 && !o.dot) dmg *= 1.6;
        if (g.bloodT > 0) dmg *= 1.15;
        if (AN && o.src !== 'hazard') dmg *= AN.outK(m);
        if (m.boss && m.stunT > 0) dmg *= 1.5;
      }
      if (m.fiend && FD) dmg = FD.dmgIn(m, dmg, o);
      if (!flat) {
        if (RX) dmg *= RX.inK(m);
        if (m.act === 'dizzy') dmg *= 1.5;
      }
      // Shiny Aqua Illusion's curse (20k7d): +20% from any source; its own finishing burst is not amplified (nor recorded below)
      const aqC = m.aquaCurse && !o.aquaBurst && m.aquaCurse.end > g.t ? m.aquaCurse : null; if (aqC) dmg *= 1.2;
      // Wind's Pandemonium (20k3i): a monster caught in its storm (m.pandemUntil, refreshed while it is affected) takes 40% more from
      // every other allied hit, damage over time included; the storm's own ticks and finale carry o.pandem and are not amplified
      if (m.pandemUntil > g.t && !o.pandem && !flat) { dmg *= 1.4; m.pandemHitT = g.t; }
      // Wind's Winds of Oblivion (20k3k): a Windworn monster (m.wornUntil) has 25% less defence: +25% from every allied hit,
      // damage over time included (not a flat share, and never a boss: a boss only loses attack power)
      if (m.wornUntil > g.t && !m.boss && !flat) dmg *= 1.25;
      // Dark's Witch's Brand (20k5u): m.brandDef (0.15-0.25, set and cleared by the brand) cuts defence: x(1 + def) from every
      // allied hit, bosses included; it multiplies with Windworn above (its own detonation is resolved before it is cleared)
      if (m.brandDef > 0 && !flat) dmg *= 1 + m.brandDef;
      // (v370) Wind's Featherfall Curse (20k3n): m.ffDef (0.15, set and cleared by the mark) cuts defence the same way; one mark, never stacked
      if (m.ffDef > 0 && !flat) dmg *= 1 + m.ffDef;
      const D = MON[m.type];
      if (D && D.armor && !o.dot) dmg *= 1 - D.armor;
      if (m.guardFn && !o.dot && !o.viaProxy) { const k = m.guardFn(m, o); if (k < 1) { dmg *= k; if (k <= 0.2 && Math.random() < 0.35) text(m.x, m.y - m.r - 0.3, 'Guarded!', '#CFE2FF', 12); } }   // (a rift boss's shield side, a shell, a burrow)
      if (m.block > 0 && !o.dot) { dmg *= 0.3; if (Math.random() < 0.3) text(m.x, m.y - m.r - 0.3, 'Block!', '#CFE2FF', 12); }
      if (m.type === 'crab' && !m.block && (m.blockCd || 0) <= 0 && !o.dot && !(m.noBuffUntil > g.t) && Math.random() < 0.18) { m.block = 1.3; m.blockCd = 4.5; }
      if (m.shield > 0 && !o.dot) { const s = Math.min(m.shield, F.rift || F.forest /* AF H12 */ ? dmg * 0.6 : dmg); m.shield -= s; dmg -= s; m.shieldT = 4; ring(m.x, m.y, m.r * 1.2, m.r * 1.5, 0.15, '#8FE3F0', 0.08); if (m.shield <= 0) { text(m.x, m.y - m.r - 0.5, 'Shield broken!', '#8FE3F0', 13); sparks(m.x, m.y, '#8FE3F0', 14, 6); } if (dmg <= 0) return 0; }
      if (PSN && dmg > 0 && !o.dot && !o.wsec && !o.react && !o.noShock && !o.viaProxy) psHit(PSN, m);
      m.hp -= dmg; m.flash = 0.09; m.hitSq = 1; g.lastHit = g.t;
      if (aqC) aqC.rec += dmg;   // the curse records the damage actually taken
      if (FD) { if (m.fiend) FD.onHit(m, dmg); else if (m.fobj) FD.objHit(m, dmg); }
      if (RX && !m.fobj && !flat && (!o.wsec || o.asst === 1 /* v693 PS */)) { RX.onDirectHit(m, dmg, o); RX.followUps(m, dmg, o); RX.onHit(m, dmg, o); }   /* (v561 WP: a weapon's secondary effect starts nothing) */
      if (!m.aggro && !o.noAggro) aggroPack(m); if (PFX && !o.dot && !o.wsec && !o.react && !o.viaProxy && (!o.src || o.src === 'normal')) PFX.onNormal(m);   /* v723 */
      // MP is earned, not regenerated: every hit of a normal attack gives a little
      if (!o.dot && (!o.src || o.src === 'normal')) gainMP(ST.regen * (crit ? 2 : 1) * (g.buff.arcane > 0 ? 3 : 1) * (o.mpK || 1) /* v746: a slow, heavy blow earns what the quick ones earned in its time */);
      if (g.pw.vampire && !o.dot && !flat && !o.wsec) heal(dmg * 0.02 * g.pw.vampire, true);
      const E = EL(o.el || AB.el);
      if (!o.noText && (!o.dot || dmg >= 4)) {
        const big = o.src === 'ult' || dmg > ST.atk * 4;
        const tc = o.dot && !o.el && o.dotC || FLOAT_NUM.TINT[o.el || AB.el] || FLOAT_NUM.TINT[e8Of(o.el || AB.el)] || '#FFFFFF'; /* v733: the colour of its element */ dmgText(m, dmg, crit ? '#FFE37A' : tc, crit ? 21 : big ? 20 : o.dot ? 11 : 15, crit, !!o.dot);
        const rq = o.rz && typeof RAZIEL_FX !== 'undefined' && RAZIEL_FX && RAZIEL_FX.on() || o.bl && typeof BELIAL_FX !== 'undefined' && BELIAL_FX && BELIAL_FX.on() /* v720: Belial's too (31za4) */; /* v670: Raziel's blows show themselves (31t4) */ if (!o.dot && !rq) sparks(m.x, m.y - (m.z || 0), E.color, crit ? 10 : 5, crit ? 8 : 5);
        if (crit) { if (!rq) ring(m.x, m.y, 0.1, 0.9, 0.2, '#FFE37A', 0.12); if (o.src && o.src !== 'normal' && !o.asst) hitstop(0.03); }
      }
      if (!o.dot && !o.wsec) {
        if (TW === 'burn' || o.burn) { m.burn = Math.max(m.burn, 3); m.burnD = Math.max(m.burnD, ST.atk * (o.burn ? 0.45 : 0.3)); }
        if (TW === 'chill' || o.chill) m.chill = Math.max(m.chill, m.boss ? 1 : 2.2);
        if (TW === 'venom' || o.venom) { m.venom = Math.min(6, m.venom + (o.venom || 1)); m.venomT = 4; }
        if ((TW === 'knock' || o.kb) && !m.still) { const a = Math.atan2(m.y - me.y, m.x - me.x), f = (o.kb || 4.5) * (m.boss ? 0.12 : m.type === 'golem' || m.type === 'knight' ? 0.5 : 1); m.kbx += Math.cos(a) * f; m.kby += Math.sin(a) * f; }
        if (TW === 'leech' && !flat) heal(dmg * 0.015, true);
        if (TW === 'shock' && Math.random() < 0.22 && !o.noShock && !flat) { const m2 = nearestMon(m.x, m.y, 3.5, m); if (m2) { zap(m.x, m.y, m2.x, m2.y, '#FFE37A', 2.5); hitMon(m2, dmg * 0.45, { el: 'spark', noShock: true, src: o.src }); } }
        if (o.freeze && !m.boss) m.freeze = Math.max(m.freeze, o.freeze);
        else if (o.freeze && m.boss) m.chill = Math.max(m.chill, 1.5);
        if (o.stun) m.stun = Math.max(m.stun, m.boss ? o.stun * 0.25 : o.stun);
      }
      if (m.type === 'gremlin') { const step = Math.floor((1 - m.hp / m.maxhp) * 8); while (m.coinStep < step) { m.coinStep++; drop('coin', m.x, m.y); drop('coin', m.x, m.y); } }
      if (m.hp <= 0) {
        if (m.fiend && FD && FD.holdOn && FD.holdOn(m)) return dmg;
        if ((m.type === 'skull' || (MON[m.type] && MON[m.type].pile)) && !m.rose && !m.pile) { m.pile = true; m.pileT = 3.2; m.hp = m.maxhp * 0.22; m.kbx = m.kby = 0; text(m.x, m.y - m.r - 0.4, 'Smash the bones!', '#EDE6D6', 13); sparks(m.x, m.y, '#EDE6D6', 12, 5); api.sfx.crash(); return dmg; }
        killMon(m, (crit && !o.asst) || o.src === 'ult');
      }
      return dmg;
    }
    function hitArea(x, y, r, dmg, o) { let n = 0; for (const m of mons) if (!m.dead && hyp(m.x - x, m.y - y) < r + m.r) { if (o && o.noProxy && m.fobj && m.forward) continue; hitMon(m, dmg, o); n++; } hitPots(x, y, r); if (RES && (!o || o.src !== 'hazard')) RES.areaHit(x, y, r, dmg, o); return n; }
    function hitPots(x, y, r) { for (const p of pots) if (!p.broken && hyp(p.x - x, p.y - y) < r + 0.35) breakPot(p); }
    function aggroPack(m) {
      if (m.type === 'gremlin') return;
      m.aggro = true; newMonster(m);
      // the whole room wakes up: packs that share a room fight together
      if (m.pack != null && m.pack >= 0) for (const o of mons) if (!o.aggro && (o.pack === m.pack || (m.room != null && o.room === m.room)) && hyp(o.x - m.x, o.y - m.y) < 11) { o.aggro = true; newMonster(o); }
    }
    function newMonster(m) {
      const t = m.type;
      if (!st.dun.seen || st.dun.seen[t] != null || g.seenNew[t] || !MON[t] || t === 'jelly') return;
      g.seenNew[t] = 1; st.dun.seen[t] = 0;
      if (t !== 'gremlin') banner('NEW MONSTER: ' + MON[t].name.toUpperCase(), MON[t].tip, '#FF9BD2', 2.6);
    }
    function killMon(m, big, how) {
      if (m.dead) return;
      if (m.fobj) { m.dead = true; if (FD) FD.objDied(m); return; }
      m.dead = true; g.kills++;
      if (st.dun.seen && MON[m.type] && m.type !== 'jelly') st.dun.seen[m.type] = (st.dun.seen[m.type] || 0) + 1;
      // bosses and Super Fiends go in the book too, under their own names
      if (st.dun.seen && m.boss && !(F.fiend && F.fiend.rift)) { const key = m.fiend && F.fiend ? 'fiend' + F.fiend.id : m.bk ? 'boss' + m.bk.id : null; if (key) st.dun.seen[key] = (st.dun.seen[key] || 0) + 1; }
      if (FR && m.af && FR.onKill && FR.onKill(m, big, how)) return;   /* AF H6: a forest body: its drops, experience and what follows are the forest's own (true: handled) */
      const E = EL(AB.el);
      if (m.boss && !m.lesser) { bossDeath(m); return; }
      if (m.lesser) { boom(m.x, m.y, 2.4, m.glow || '#FFE37A', '#FFFFFF', { n: 30, shake: 10 }); hitstop(0.08); if (!m.brute) banner('LESSER BOSS DOWN', m.bname, '#FF9F43', 1.6); for (let i = 0; i < 8; i++) drop(i % 4 === 0 ? 'hp' : i % 3 === 0 ? 'mp' : 'coin', m.x, m.y); if (accChance(0.3)) dropAcc(m.x, m.y, { bonus: 10 }); matDrop(m.x, m.y, 'lesser'); /* v564 WP */ gainXP(m.xp, m.x, m.y); api.sfx.crash(); return; }
      const fin = (a, b) => isFinite(a) && isFinite(b), [dx, dy] = how === 'fell' && fin(m.wx, m.wy) ? [m.wx, m.wy] : fin(m.x, m.y) ? [m.x, m.y] : fin(m.wx, m.wy) ? [m.wx, m.wy] : [me.x, me.y];   /* (a monster that fell with no last walkable spot recorded, a rift spawn knocked off an edge by Nidhogg say, dropped its coins at NaN and broke the drawing: fall back to its position, then the pet's last ground) */
      for (let i = 0; i < (m.elite ? 26 : 14); i++) { const a = Math.random() * 6.283, v = 2 + Math.random() * 4; part({ kind: 'confetti', x: m.x, y: m.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, g: 9, life: 0.9, max: 0.9, size: 3 + Math.random() * 3, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 18, color: [m.color, E.color, '#FFE37A', '#FFFFFF'][i % 4] }); }
      part({ kind: 'glow', x: m.x, y: m.y, vx: 0, vy: 0, life: 0.3, max: 0.3, size: m.r * 3.2, color: E.color });
      ring(m.x, m.y, 0.2, m.r * 2.6, 0.3, '#FFFFFF', 0.12);
      light(m.x, m.y, 2.4, 0.3);
      if (m.elite) { boom(m.x, m.y, 1.8, '#FFE37A', '#FFFFFF', { shake: 7 }); hitstop(0.06); banner('Elite down!', m.ename || '', '#FFE37A', 1); }
      else if (big) hitstop(0.03);
      api.sfx.pop();
      const D = MON[m.type] || MON.blob;
      if (m.type === 'gremlin') {
        banner('GREMLIN CAUGHT!', 'It dropped its treasure', '#9BD15E', 2, true); flash(0.3, '#FFE37A'); api.sfx.fanfare();
        for (let i = 0; i < 22; i++) drop('coin', dx, dy);
        if (Math.random() < 0.45) drop('gem', dx, dy);
        if (accChance(0.4)) dropAcc(dx, dy, { bonus: 8 });
        drop('hp', dx, dy); drop('mp', dx, dy);
      } else {
        const nc = (m.elite ? 4 + Math.floor(Math.random() * 3) : Math.random() < D.coin * 0.7 ? 1 + (Math.random() < 0.25 ? 1 : 0) : 0) * (g.bloodT > 0 ? 2 : 1);
        for (let i = 0; i < nc; i++) drop('coin', dx, dy);
        if (m.elite || Math.random() < 0.08) drop('hp', dx, dy);
        if (m.elite || Math.random() < 0.2) drop('mp', dx, dy);
        if (m.elite || Math.random() < 0.07) drop('food', dx, dy);
        if (m.elite && Math.random() < 0.35) dropStone(dx, dy);
        if (accChance(m.elite ? 0.1 : 0.012)) dropAcc(dx, dy, { bonus: m.elite ? 6 : 0 });
        matDrop(dx, dy, m.elite ? 'elite' : 'mon');   /* v564 WP */
      }
      gainXP(m.xp, m.x, m.y);
      g.combo++; g.comboT = 2.6; g.comboBest = Math.max(g.comboBest, g.combo);
      const cm = { 5: 'Nice!', 10: 'Great!', 20: 'Awesome!', 35: 'RAMPAGE!', 50: 'UNSTOPPABLE!', 80: 'LEGENDARY!', 120: 'GODLIKE!' }[g.combo];
      if (cm) { banner(cm, `${g.combo} combo`, '#FF9BD2', 1.1, false, false, 'pop'); api.sfx.chirp(); if (g.combo >= 20) { gainMP(8); heal(ST.hp * 0.025, true); } }
      if (g.combo >= 15 && g.combo % 5 === 0) { flash(0.12, '#FF9BD2'); ring(me.x, me.y, 0.3, 2.6, 0.4, '#FF9BD2', 0.2); }
      if (m.parent) m.parent.kids--;
      if (TW === 'leech') heal(ST.hp * 0.005, true);
      // what some monsters do when they go down
      if (MON[m.type] && MON[m.type].onDeath) MON[m.type].onDeath(m, X);
      if (m.type === 'spore') after(0.15, () => zones.push({ kind: 'poison', x: m.x, y: m.y, r: 1.1, life: 3, max: 3, dps: m.dmg * 0.8, tick: 0.3, own: 'enemy' }));
      if (m.type === 'splitter') for (let i = 0; i < 2; i++) { const c = spawnMon('jelly', m.x + (i ? 0.4 : -0.4), m.y, { aggro: true, pack: m.pack }); c.kbx = (i ? 3 : -3); g.total++; }
      if (m.type === 'bomb' && m.fuse == null) { boom(m.x, m.y, 1.5, '#FF6F59', '#FFE37A', { n: 12, shake: 4 }); for (const o of mons) if (o !== m && !o.dead && !o.boss && hyp(o.x - m.x, o.y - m.y) < 1.6) hitMon(o, m.dmg * 1.5, { el: 'fire' }); }
      if (m.affixes && m.affixes.includes('molten')) { const x = m.x, y = m.y, dmg = m.dmg; warnZone({ x, y, r: 2, life: 0.75, max: 0.75, color: '#FF7A3D', fn: () => { boom(x, y, 2, '#FF7A3D', '#FFE37A', { n: 18, shake: 6 }); if (hyp(me.x - x, me.y - y) < 2 + me.r) hurtPet(dmg, null); } }); }
      if (how === 'fell') { text(m.x, m.y - 0.6, ['Bye!', 'Splash!', 'Wheee!'][Math.floor(Math.random() * 3)], '#FFFFFF', 15); }
    }
    /* (v564 WP) the smith's materials: monsters now and then, elites often, mini bosses two or three, bosses three to five (03c wepMatRoll);
       the deeper the floor (a rift: its level), the rarer. Picked up like coins; they come home win or lose */
    const matLv = () => Math.max(F.n || 1, (F.rift && (F.rift.lvl || (typeof RIFT_BY_ID !== 'undefined' && F.rift.id && RIFT_BY_ID[F.rift.id] && RIFT_BY_ID[F.rift.id].lvl))) || 0, FR && FR.matLv ? FR.matLv() | 0 : 0 /* AF H12 */);
    function matDrop(x, y, who) { if (typeof wepMatRoll !== 'function' || g.trialLock) return; try { wepMatRoll(matLv(), who).forEach(id => drop('ore', x, y, id)); } catch (e) {} }
    function gotMat(id) { (g.mats || (g.mats = [])).push(id); }
    function drawOre(c, X, Y, r, id) { const M = WEP_MAT[id] || WEP_MAT.iron, rare = M.t >= 4; c.save();
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = rare ? 0.7 : 0.4; const s = r * (rare ? 3.2 : 2.4); blitSized(c, glowSprite(M.c), X - s, Y - s, s * 2, s * 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      c.lineJoin = 'round'; c.lineWidth = Math.max(1.2, r * 0.18); c.strokeStyle = '#2B2433';
      if (M.t >= 4) { c.fillStyle = M.c; c.beginPath(); c.moveTo(X, Y - r * 1.25); c.quadraticCurveTo(X + r * 1.1, Y - r * 0.1, X, Y + r); c.quadraticCurveTo(X - r * 1.1, Y - r * 0.1, X, Y - r * 1.25); c.fill(); c.stroke(); c.fillStyle = '#FFFFFF'; c.globalAlpha = 0.75; c.beginPath(); c.ellipse(X - r * 0.25, Y - r * 0.2, r * 0.18, r * 0.35, -0.4, 0, 6.283); c.fill(); }
      else { const P = [[0, -1], [0.95, -0.35], [0.7, 0.8], [-0.6, 0.85], [-0.95, -0.25]]; c.fillStyle = M.d; c.beginPath(); P.forEach(([a, b], i) => i ? c.lineTo(X + a * r, Y + b * r) : c.moveTo(X + a * r, Y + b * r)); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = M.c; c.beginPath(); c.moveTo(X, Y - r); c.lineTo(X + 0.95 * r, Y - 0.35 * r); c.lineTo(X + 0.1 * r, Y + 0.15 * r); c.lineTo(X - 0.95 * r, Y - 0.25 * r); c.closePath(); c.fill(); c.fillStyle = '#FFFFFF'; c.globalAlpha = 0.7; c.fillRect(X - r * 0.2, Y - r * 0.6, r * 0.22, r * 0.22); }
      c.restore(); }
    function drop(kind, x, y, food) {
      if (!isFinite(x) || !isFinite(y)) { x = isFinite(me.wx) ? me.wx : me.x; y = isFinite(me.wy) ? me.wy : me.y; }   /* (never a pickup at a non-finite spot) */
      const a = Math.random() * 6.283, v = 1.5 + Math.random() * 2.5;
      const p = { kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, z: 0, vz: 4 + Math.random() * 2, t: 0, v: kind === 'coin' ? 3 + Math.floor(F.n / 2) : 0 };
      if (kind === 'gem') p.gem = wkeyR(Math.random, GIFT_GEMS);
      if (kind === 'food') p.food = food || wkeyR(Math.random, FOOD_DROPS);
      if (kind === 'ore') p.mat = food || 'iron';
      picks.push(p);
    }
    /* an accessory drops: its rarity is rolled now, from the floor (and how big the foe was) */
    function dropAcc(x, y, o) { o = o || {}; if (!isFinite(x) || !isFinite(y)) { x = me.wx; y = me.wy; } const p = { kind: 'acc', x, y, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, z: 0, vz: 5 + Math.random() * 2, t: 0, v: 0, acc: rollAccessory(F.n, o) }; picks.push(p); return p; }
    const accChance = c => Math.random() < c * (1 + accK('luck'));
    /* a power stone appears on the ground near (x, y) */
    function dropStone(x, y, kind) {
      if (RULES && RULES.blocks('nostone')) return;
      let p = walkPoint(x + (Math.random() - 0.5) * 1.5, y + (Math.random() - 0.5) * 1.5, { r: 0.3, mv: 0 });
      if (!isFinite(p.x) || !isFinite(p.y) || blocked(p.x, p.y, 0.3, 0)) { if (!isFinite(me.wx) || !isFinite(me.wy)) return; p = walkPoint(me.wx, me.wy, { r: 0.3, mv: 0 }); }   /* (nothing walkable near, the pet flying offshore on Nidhogg say: the stone goes by its last walkable spot) */
      stones.push({ x: p.x, y: p.y, kind: kind || POWER_KEYS[Math.floor(Math.random() * POWER_KEYS.length)], t: 0, got: false, fresh: 0.6 });
      ring(p.x, p.y, 0.2, 1.4, 0.4, '#FFFFFF', 0.15); sparks(p.x, p.y, '#FFE37A', 10, 5);
    }
    function takeStone(s) {
      s.got = true;
      const P = POWERS[s.kind], lv = (g.pw[s.kind] || 0) + 1;
      g.pw[s.kind] = Math.min(3, lv); g.stonesGot++;
      banner(P.name.toUpperCase() + (lv > 1 ? ` LV ${Math.min(3, lv)}` : ''), P.desc, P.color, 2.0, true);
      flash(0.3, P.color); shake(5, 0.25); api.sfx.fanfare(); if (self.RELICS) RELICS.burst(s.x, s.y, P.color, 0);   /* v398 PR */
      ring(me.x, me.y, 0.3, 3, 0.6, P.color, 0.3); ring(me.x, me.y, 0.2, 2, 0.45, '#FFFFFF', 0.2);
      for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, v = 2 + Math.random() * 5; part({ kind: 'spark', x: me.x, y: me.y - OY, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6, max: 0.6, size: 3, color: i % 2 ? P.color : '#FFFFFF', drag: 2 }); }
      light(me.x, me.y, 6, 0.6);
      if (s.kind === 'mirror') helpers.push({ kind: 'mirror', x: me.x - 1.2, y: me.y, s: -1, t: 1e9, fireT: 0.3, color: P.color });
      if (s.kind === 'giant') me.r = (0.2 + 0.1 * SIZE) * 1.15;
    }
    function breakPot(p) {
      p.hp--; p.flash = 0.1;
      if (p.hp > 0) { sparks(p.x, p.y, '#E7B46C', 5, 4); api.sfx.thud(); if (self.TRAP_ART) TRAP_ART.hit(p); /* v443 SB: its light (its own dice) */ return; }
      p.broken = true; if (self.TRAP_ART) TRAP_ART.broke(p);   /* v443 SB: a chest's gold light (its own dice: the drops' rolls are untouched) */
      const col = p.kind === 'chest' ? '#C48A52' : p.kind === 'barrel' ? '#D9483B' : p.kind === 'crate' ? '#C49A66' : '#B7836B';
      const bfx = typeof BREAK_FX !== 'undefined' && BREAK_FX.burst(null, p.x, p.y + 0.3, { kind: p.kind === 'pot' && BIOMES[p.biome] && BIOMES[p.biome].out ? 'urn' : p.kind === 'pot' && (p.v % 3 === 0) ? 'crate' : p.kind === 'barrel' ? 'xbarrel' : p.kind, v: potV(p) /* v639 HD */, biome: p.biome || F.biome, rubble: p.kind === 'barrel' ? 'scorch' : undefined, sound: !p.quietFx });   // v388 D: it shatters (sherds, splinters), the loot pops as before
      if (!bfx) for (let i = 0; i < 10; i++) { const a = Math.random() * 6.283, v = 2 + Math.random() * 3; part({ kind: 'shard', x: p.x, y: p.y - 0.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, g: 8, life: 0.7, max: 0.7, size: 4 + Math.random() * 3, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, color: col }); }
      if (!bfx) api.sfx.crash();
      if (p.kind === 'barrel') { after(0.05, () => { boom(p.x, p.y, 2.2, '#FF7A3D', '#FFE37A', { n: 24, shake: 9, smoke: 6 }); flash(0.15, '#FFB066'); for (const m of mons) if (!m.dead && hyp(m.x - p.x, m.y - p.y) < 2.2 + m.r) hitMon(m, ST.atk * 4, { el: 'fire', burn: true, kb: 5, src: 'strong' }); hitPots(p.x, p.y, 2.2); zones.push({ kind: 'fire', x: p.x, y: p.y, r: 1.3, life: 2.5, max: 2.5, dps: ST.atk * 0.5, tick: 0, own: 'pet', el: 'fire' }); }); return; }
      const n = p.kind === 'chest' ? 5 + Math.floor(Math.random() * 3) : Math.random() < 0.65 ? 1 + Math.floor(Math.random() * 2) : 0;
      for (let i = 0; i < n; i++) drop('coin', p.x, p.y);
      const r = Math.random();
      if (p.kind === 'chest' || r < 0.18) drop('hp', p.x, p.y);
      if (p.kind === 'chest' || (r > 0.82)) drop('mp', p.x, p.y);
      if (p.kind === 'chest') { ring(p.x, p.y, 0.2, 1.6, 0.4, '#FFE37A'); text(p.x, p.y - 0.6, 'Treasure!', '#FFE37A', 16); api.sfx.sparkle(); if (Math.random() < 0.12) drop('gem', p.x, p.y); if (accChance(0.08)) dropAcc(p.x, p.y, { bonus: 4 }); }
    }

    /* ---------- the pet ---------- */
    function heal(n, quiet) {
      if (me.dead || n <= 0) return;
      if (RULES && RULES.blocks('noheal')) { if (!quiet) text(me.x, me.y - 0.9 * SIZE - 0.2, 'Cursed', '#E07BF0', 12); return; }
      if (FOOD) n *= FOOD.k('heal');
      const before = me.hp; me.hp = Math.min(ST.hp, me.hp + n);
      if (!quiet && me.hp - before >= 1) text(me.x, me.y - 0.9 * SIZE - 0.2, '+' + Math.round(me.hp - before), '#8FE0A6', 15);
    }
    /* low-level pets get a lot more out of every healing item: +60% at level 1, fading to nothing by level 12 */
    const lowK = () => 1 + 0.6 * clamp((12 - ST.L) / 11, 0, 1);
    function gainMP(n) { me.mp = Math.min(ST.mp, me.mp + n * 1.2); }   // all MP restoration +20%
    function gainXP(n, x, y) {
      n = Math.round(n * (1 + accK('xp')));
      P.dxp = (P.dxp || 0) + n; g.xp += n;
      // every party member earns the same experience, played or benched
      party.forEach(m => { if (m.p === P) return; m.p.dxp = (m.p.dxp || 0) + n; while (m.p.dxp >= dunXpNeed(m.p.dlv || 1) && (m.p.dlv || 1) < DLV_MAX) { m.p.dxp -= dunXpNeed(m.p.dlv || 1); m.p.dlv = (m.p.dlv || 1) + 1; const o2 = m.ST; m.ST = petCombat(m.p); m.hp = Math.min(m.ST.hp, m.hp + (m.ST.hp - o2.hp)); } });
      let up = false;
      while (P.dxp >= dunXpNeed(P.dlv || 1) && (P.dlv || 1) < DLV_MAX) { P.dxp -= dunXpNeed(P.dlv || 1); P.dlv = (P.dlv || 1) + 1; g.lvls++; up = true; }
      if (up) {
        const old = ST; ST = petCombat(P); party[cur].ST = ST;
        me.hp = Math.min(ST.hp, me.hp + (ST.hp - old.hp) + ST.hp * 0.15); me.mp = Math.min(ST.mp, me.mp + ST.mp * 0.5);
        me.lvFx = 1.6; flash(0.35, '#FFE37A'); shake(5, 0.3);
        ring(me.x, me.y, 0.3, 3.2, 0.6, '#FFE37A', 0.3); ring(me.x, me.y, 0.2, 2.2, 0.45, '#FFFFFF', 0.2);
        for (let i = 0; i < 30; i++) part({ kind: 'ember', x: me.x + (Math.random() - 0.5) * 1.2, y: me.y + (Math.random() - 0.5) * 0.4, vx: (Math.random() - 0.5) * 0.6, vy: -3 - Math.random() * 4, life: 1, max: 1, size: 3 + Math.random() * 3, color: '#FFE37A' });
        banner('LEVEL UP!', `Level ${P.dlv} · HP ${ST.hp} · MP ${ST.mp}`, '#FFE37A', 1.8, true);
        light(me.x, me.y, 6, 0.8);
        api.sfx.fanfare();
      }
    }
    function perfectDodge() {
      if (!me.dodge || me.dodge.perf) return;
      me.dodge.perf = true; g.perfects++;
      g.slowT = Math.max(g.slowT, 0.45); g.counterT = 2.6; gainMP(6);
      text(me.x, me.y - 1 * SIZE - 0.4, 'PERFECT!', '#FFE37A', 19, { crit: true, life: 1, max: 1 });
      ring(me.x, me.y, 0.3, 2.4, 0.4, '#FFE37A', 0.25); ring(me.x, me.y, 0.2, 1.4, 0.3, '#FFFFFF', 0.15);
      flash(0.12, '#FFF3B0'); api.sfx.chirp(); buzz(15);
      if (!g.shownTips.perfect) { g.shownTips.perfect = true; banner('Perfect dodge!', 'Your next hits do +60% damage', '#FFE37A', 1.6, false, false, 'pop'); }
    }
    /* (hook for Light's Love Sanctuary, 20k4i) an active ward, set with ELEM's X.setWard(fn) (null clears it): fn(d, src, o)
       takes the damage after all mitigation, absorbs what its shield pool can while the pet stands inside it, and returns
       what is left over for the pet (d unchanged when the pet is outside, or the ward is gone).
       (and Earth's Rock Steady, 20k2g) more wards at once: X.addWard(fn) adds one (same contract) and returns its remover;
       the added ones run first, in the order added, then the setWard one sees what is left.
       (and Wind's Zephyr's Blessing, 20k3j) X.addWard(fn, true) puts a ward at the front of that list: its Windguard sees
       the whole hit first (a block leaves nothing for the others), then its 20% cut, then Rock Steady, then Love Sanctuary */
    let petWard = null; const petWards = [];
    /* (Winds of Oblivion, 20k3k) whose attack this is, for a hit that names no source: the monster whose turn is running
       (its update, and timers it set), or the one that fired the shot or laid the zone being resolved (b.wby / z.wby,
       stamped on whatever a monster's turn added to eshots / zones) */
    function byRun(m, fn, a) { const ne = eshots.length, nz = zones.length, w0 = wornBy; wornBy = m; try { fn(m, a); } finally { wornBy = w0; }
      if (m) { for (let i = ne; i < eshots.length; i++) if (eshots[i].wby === undefined) eshots[i].wby = m; for (let i = nz; i < zones.length; i++) if (zones[i].wby === undefined) zones[i].wby = m; } }
    /* returns true if the hit landed */
    function hurtPet(d, src, o) {
      if (me.dead || g.won) return false;
      if (FR && !FR.canHurt(src, o)) return false;   /* AF H7: not through a floor */
      if ((gndHit || (o && o.ground)) && !(o && o.air) && jumpAir()) { jumpCleared(); return false; }   /* v490 JB: in the air over ground-only harm (not projectiles or bodies) */
      if (me.dodge) { if (me.dodge.t < 0.24 && !(o && o.dot)) perfectDodge(); return false; }
      if (me.inv > 0 || me.ride /* v488 WC: riding a zip line or a launcher (Rift 12's islands, 20zzk3d): safe */ || me.dash || g.shieldT > 0 || g.phoenixT > 0 || (me.spin && me.spin.guard) || me.leap || (me.jump && (me.jump.kind === 'smash' || me.jump.kind === 'dive' || me.jump.kind === 'dfin' || me.jump.kind === 'high' || me.jump.kind === 'slide')) || me.cspin /* v493 SM: diving (v526 DB: and the dive bomb; v527 DC: its spins and final smash) */) { if (g.shieldT > 0) ring(me.x, me.y, 0.6, 1.1, 0.2, '#7FD3F2', 0.1); return false; }
      if (RX) d *= RX.petHurtK();
      if (src && typeof src === 'object' && src.belHard) d *= src.belHard;   /* (v400: the Belfry's bosses hit 5x as hard, the user 2026-11-17) */
      { const fk = F.rift && F.rift.foeK; if (fk && fk.dmg !== 1 && (src && typeof src === 'object' && src.maxhp != null ? src : wornBy)) d *= fk.dmg; }   /* v430 BD: a rift's foe blows (riftDef's F.rift.foeK.dmg), once a hit: a monster's or boss's own (src), or one it set going (its turn, timers, shots, zones: wornBy, as Winds of Oblivion's below); traps and terrain name none */
      { const wm = src && typeof src === 'object' && src.maxhp != null ? src : wornBy; if (wm && wm.wornUntil > g.t) d *= 0.75; }   /* (Winds of Oblivion, 20k3k: a Windworn monster hits 25% softer, bosses too) */
      d *= 1 - Math.min(0.6, accK('def')); d *= 1 - jobK('dr');   /* v692 */
      if (FOOD) { const foe = !(o && o.trap) && ((src && typeof src === 'object' && src.maxhp != null) || wornBy); d *= FOOD.hurtK(foe) * FOOD.trapK(!foe && !(o && o.dot)); } if (PFX) d *= 1 - PFX.k('dr');
      if (RULES) d *= 1 - RULES.defK();
      if (AN) { d *= AN.inK(src); AN.onHurt(d, o && o.dot); }
      if (god) { ring(me.x, me.y, 0.5, 1, 0.15, '#FFE37A', 0.08); return false; }
      for (const w of petWards.slice()) { d = w(d, src, o, wornBy /* v742: whose shot or ground it is, where no one is named */); if (!(d > 0)) { me.inv = 0.3; return false; } }   /* (the added wards, above) */
      if (petWard) { d = petWard(d, src, o); if (!(d > 0)) { me.inv = 0.3; return false; } }   /* (Love Sanctuary's ward, above) */
      if (PFX) { d = PFX.absorb(d); if (!(d > 0)) { me.inv = 0.3; return false; } }   /* v723: a shield of hers on who is played */
      if (g.guardHP > 0) { const s = Math.min(g.guardHP, d); g.guardHP -= s; d -= s; ring(me.x, me.y, 0.7, 1.1, 0.2, '#8FE3F0', 0.12); if (g.guardHP <= 0) { text(me.x, me.y - 1.2, 'Shield gone!', '#8FE3F0', 13); sparks(me.x, me.y, '#8FE3F0', 12, 5); } if (d <= 0) { me.inv = 0.3; return false; } }
      me.hp -= d; me.inv = 0.55; me.hurtT = 0; g.hurtV = 0.55; g.combo = Math.max(0, Math.floor(g.combo * 0.5)); g.dmgTaken += d; me.sq = 1;
      if (src && src.affixes && src.affixes.includes('vampiric') && !src.dead) { const h = d * 2.5; src.hp = Math.min(src.maxhp, src.hp + h); text(src.x, src.y - src.r - 0.3, '+' + Math.round(h), '#FF4D6D', 12); }
      if (Math.round(d) > 0) text(me.x, me.y - 0.9 * SIZE - 0.2, '-' + Math.round(d), '#FF5C5C', 17);   /* (a blow cut to under half a point shows no '-0') */
      sparks(me.x, me.y - OY, '#FF8FB1', 8, 5);
      shake(6, 0.22); api.sfx.squeak(); buzz(30);
      if (!g.shownTips.dodge && g.dmgTaken > ST.hp * 0.25) { g.shownTips.dodge = true; banner('Tip: DODGE!', touchUI ? 'Tap the dodge button to roll through attacks' : 'Press Shift to roll through attacks', '#7FD3F2', 2.2); }
      if (me.hp <= 0 && g.koHook && g.koHook()) { me.hp = Math.max(1, me.hp); return true; }   /* v391 B2: a stage that turns a knockout into its own retry (the Belfry's crystal trials) */
      if (me.hp <= 0) {
        me.hp = 0; party[cur].down = true; party[cur].hp = 0; const next = party.findIndex(m => !m.down);
        if (next >= 0) { me.dead = true; g.slowT = 0.8; flash(0.4, '#FF5C5C'); banner(`${PI.name.toUpperCase()} IS DOWN`, `${party[next].p.name} steps in`, '#FF5C5C', 1.8, true); for (let i = 0; i < 20; i++) sparks(me.x, me.y, '#FF8FB1', 1, 6); after(0.9, () => { if (g.over) return; me.dead = false; switchTo(next, 'ko'); }); return true; }
        me.dead = true; g.slowT = 1.2; flash(0.5, '#FF5C5C'); banner('THE PARTY FALLS', '', '#FF5C5C', 2.2, true);
        for (let i = 0; i < 20; i++) sparks(me.x, me.y, '#FF8FB1', 1, 6);
        setTimeout(() => api.finish(false, result(false, `${party.map(m => m.p.name).join(', ')} ${party.length > 1 ? 'were' : 'was'} knocked out on floor ${F.n}.`)), 1500);
      }
      return true;
    }
    function wipeParty(why) {
      if (me.dead || g.won || g.over) return false;
      party.forEach(m => { m.down = true; m.hp = 0; }); me.hp = 0; me.dead = true; g.slowT = 1.2; flash(0.6, '#FF5C5C'); banner('THE PARTY FALLS', why || '', '#FF5C5C', 2.2, true);
      for (let i = 0; i < 20; i++) sparks(me.x, me.y, '#FF8FB1', 1, 6);
      setTimeout(() => api.finish(false, result(false, `${party.map(m => m.p.name).join(', ')} ${party.length > 1 ? 'were' : 'was'} knocked out on floor ${F.n}.`)), 1500);
      return true;
    }
    /* (hook for Light's Salvation, 20k4f-light-ult-5.js) every pet in the party back to full health and every fallen one
       standing again at full health (the played pet heals in place); a curse that forbids healing refuses it. Returns,
       per member, its index, whether it was revived and what it gained, so the move can draw on each */
    function restoreParty() {
      if (me.dead || g.over) return [];
      if (RULES && RULES.blocks('noheal')) { text(me.x, me.y - 0.9 * SIZE - 0.2, 'Cursed', '#E07BF0', 12); return []; }
      return party.map((m, i) => { const mine = i === cur, was = mine ? me.hp : m.hp, down = !mine && m.down;
        if (mine) { me.hp = ST.hp; m.hp = ST.hp; g.hpShow = 1; } else { m.down = false; m.hp = m.ST.hp; }
        return { i, mine, down, gain: Math.max(0, (mine ? ST.hp : m.ST.hp) - was) }; });
    }
    /* (hook for Light's Salvation) where party member i sits in the switch strip of drawParty, in screen pixels (null for the
       played pet, or a party of one): keep in step with drawParty's layout */
    function partySlot(i) { if (i === cur || party.length < 2 || !party[i]) return null; const k = i < cur ? i : i - 1; return { x: 68 + k * 42, y: 74 }; }
    /* ---------- switching pets: the new one takes the field where the old one stood ---------- */
    function switchTo(i, forced) {
      if (i === cur && !forced) return false; const m = party[i]; if (!m || m.down || g.over) return false;
      if (!forced && RULES && RULES.blocks('noswitch')) { text(me.x, me.y - 1.2, 'Cursed: bound', '#E07BF0', 12); api.sfx.wrong(); return false; }
      if (!forced && g.trialLock) { lockSay(); return false; }   /* v391 B2: no party switching in a move-and-roll trial */
      if (!forced && (g.swapCd > 0 || me.dodge || me.dash || me.leap || me.ride /* v488 WC */ || me.jump /* v490 JB */ || me.cspin /* v527 DC */ || me.beam || me.swIn || g.exitIn || HLOCK() /* v682 HERO */ || (AN && AN.S.cine))) return false;   /* (v388 E: g.exitIn, no swap while walking into the exit) */
      if (vehOn() && VEH.onSwitch) VEH.onSwitch();   /* (Sports Car: the driver leaves the car first; its cooldown starts, then is saved below) */
      if (HEROD) HEROD.off('switch');   /* v682 HERO: she and all that is hers leave the field whole */
      const old = party[cur], oldS = SIZE; old.hp = me.hp; old.mp = me.mp; old.cd = { cdS: g.cdS, cdS2: g.cdS2, cdS3: g.cdS3, cdU: g.cdU };
      cur = i; P = m.p; PI = m.kit; AB = PI.AB; KIT = PI.kit; TW = AB.twist; ST = m.ST; SSL = ['strong', 'strong2', 'strong3'].filter(k => KIT[k]); SIZE = dunPetSize(P, formOf(P)); OY = 0.25 * SIZE;
      me.hp = m.hp; me.mp = m.mp; me.r = 0.2 + 0.1 * SIZE; g.cdS = m.cd.cdS; g.cdS2 = m.cd.cdS2; g.cdS3 = m.cd.cdS3; g.cdU = m.cd.cdU; g.hpShow = me.hp / ST.hp;
      arc.sprites = m.sprites; if (api.form !== undefined) api.form = formOf(P);
      me.inv = Math.max(me.inv, 0.7); g.swapCd = 1.1; me.spin = null; me.beam = null; g.normalT = Math.max(g.normalT, 0.25); ATK_POSE.reset(me.atk);   /* (v608 AA: the next pet starts at rest) */
      const E = EL(AB.el); if (forced === true) { ring(me.x, me.y, 0.2, 2.4, 0.4, E.color, 0.3); sparks(me.x, me.y - OY, E.color, 18, 6); light(me.x, me.y, 4, 0.6); } api.sfx.chirp();   /* (v376b: a combo switch has its own leap, dive and landing) */
      banner(P.name.toUpperCase(), `${E8[m.el].name} · Level ${P.dlv || 1}`, E8[m.el].color, 1.1);
      if (RX) RX.onSwitch(m); if (PFX && forced !== true && old !== m) PFX.onSwitch(i);   /* v723 */
      if (forced !== true && old !== m) swapCombo(old, oldS, forced === 'ko');   /* (v376b; not when the party is re-dressed) */
      return true;
    }
    /* (v376b) a switch is a combo: the pet that leaves crouches and leaps up off the top of the screen, spinning, two fading
       copies trailing it and a streak of its element's light below it; the new one dives in from above (from the side it faces
       away from), stretched and leaning, a streak of its own light behind it, and lands where the other stood with a strike:
       base x 2.4 to every monster within 2.4 tiles, knocked back and stunned 0.4 s, a shock ring and a burst (once every 3 s;
       a switch sooner only lands). A pet that went down is not seen leaving; its replacement still dives in. Neither can
       attack, cast, dodge or switch until it has landed */
    function swapCombo(old, oS, ko) {
      const dir = me.face < 0 ? 1 : -1;
      g.swOut = !ko && old && old.sprites ? { sprites: old.sprites, form: formOf(old.p), el: old.el, x: me.x, y: me.y, face: me.face, S: oS, t: 0, dir } : null;
      me.swIn = { t: ko ? 0 : -0.2, dur: 0.36, dir: -dir, strike: !(g.swStrikeT > 0), landed: false };
      if (me.swIn.strike) g.swStrikeT = 3;
      me.inv = Math.max(me.inv, 0.8); g.normalT = Math.max(g.normalT, 0.55); me.z = 99; api.sfx.whoosh();
      if (g.swOut) { const C = EL(old.el).color; ring(me.x, me.y, 0.2, 1.3, 0.3, C, 0.25); for (let k = 0; k < 6; k++) part({ kind: 'smoke', x: me.x + (Math.random() - 0.5) * 0.8, y: me.y + 0.1, vx: (Math.random() - 0.5) * 3, vy: -0.4, life: 0.45, max: 0.45, size: 0.5 + Math.random() * 0.3, color: '#D8CFC0' }); }
    }
    function swapUpdate(dt) { try { if (self.__SWSLOW) dt *= self.__SWSLOW; } catch (e) {}   /* (a test can slow it down to look at it) */
      if (g.swStrikeT > 0) g.swStrikeT -= dt;
      if (g.swOut) { g.swOut.t += dt; if (g.swOut.t > 0.6) g.swOut = null; }
      const S = me.swIn; if (!S) return; S.t += dt;
      if (S.t < S.dur) { const u = clamp(S.t / S.dur, 0, 1), e = u * u, Zs = api.H * 0.62 / Tz() + 2; me.z = Zs * (1 - e); me.hopDX = S.dir * 2.6 * (1 - e); me.hopDY = 0; me.hopLean = S.dir * 0.55 * (1 - u); me.hopSq = S.t > 0 ? -0.28 * (1 - u) : 0; return; }
      if (!S.landed) { S.landed = true; me.z = 0; me.hopDX = 0; me.hopLean = 0; me.hopSq = 0.38; const el = AB.el, E = EL(el);
        if (S.strike && !me.dead) { const base = ST.atk * KIT.normal.mult; hitArea(me.x, me.y, 2.4, base * 2.4, { el, src: 'strong', kb: 4, stun: 0.4 }); sparks(me.x, me.y, E.color, 26, 13); part({ kind: 'glow', x: me.x, y: me.y, vx: 0, vy: 0, life: 0.25, max: 0.25, size: 1.6, color: E.color }); for (let k = 0; k < 6; k++) { const b = k / 6 * 6.283; part({ kind: 'smoke', x: me.x + Math.cos(b) * 0.5, y: me.y + Math.sin(b) * 0.3, vx: Math.cos(b) * 2.2, vy: Math.sin(b) * 1.2 - 0.3, life: 0.55, max: 0.55, size: 0.55, color: '#D8CFC0' }); } shake(10, 0.2); ring(me.x, me.y, 0.3, 2.6, 0.35, E.color, 0.3); ring(me.x, me.y, 0.2, 1.7, 0.25, '#FFFFFF', 0.2); light(me.x, me.y, 5, 0.7); hitstop(0.05); text(me.x, me.y - 1.6, 'SWITCH STRIKE', E.color, 17, { crit: true }); api.sfx.crash && api.sfx.crash(); }
        else { ring(me.x, me.y, 0.2, 1.4, 0.3, E.color, 0.22); shake(4, 0.1); for (let k = 0; k < 6; k++) part({ kind: 'smoke', x: me.x + (Math.random() - 0.5) * 0.8, y: me.y + 0.1, vx: (Math.random() - 0.5) * 3, vy: -0.3, life: 0.4, max: 0.4, size: 0.45, color: '#D8CFC0' }); }
        return; }
      me.hopSq = 0.38 * Math.max(0, 1 - (S.t - S.dur) / 0.2); if (S.t > S.dur + 0.2) { me.hopSq = 0; me.swIn = null; }
    }
    /* the leap out and the dive in, drawn over the floor's things: the leaving pet (and its fading copies), and on the GPU the
       streaks of light and the landing's shock ring */
    function drawSwap(c) { const T = Tz(), O = g.swOut, S = me.swIn;
      if (O) { const la = Math.max(0, O.t - 0.07), Xb = sx(O.x), Yb = sy(O.y) + T * 0.18, h = T * 1.02 * O.S * PET_K, sq = la > 0 ? 0 : O.t / 0.07;
        const at = k => { const tl = Math.max(0, la - k); return { z: tl * (15 + 42 * tl) * T, dx: O.dir * tl * 3.2 * T, rot: O.dir * tl * 7 }; };
        for (const [k, al] of [[0.07, 0.22], [0.035, 0.42], [0, 1]]) { if (k && la < k) continue; const q = at(k);
          drawPetFull(c, Xb + q.dx, Yb, h, { sprites: O.sprites, form: O.form, t: g.t, unit: T * O.S * PET_K, tile: T, float: false, el: k ? null : O.el, z: q.z, flip: O.face < 0, rot: q.rot, sx: la > 0 ? 0.86 : 1 + sq * 0.22, sy: la > 0 ? 1.22 : 1 - sq * 0.22, alpha: al, circle: false, shadow: !k, lights: false, glow: !k, breathe: false }); } }
      const Q = dqBegin(c); if (!Q) return;
      try {
        if (O && O.t > 0.07) { const la = O.t - 0.07, col = hx6(EL(O.el).color, '#BFE6FF'), Xb = sx(O.x), Yb = sy(O.y), z = la * (15 + 42 * la) * T, k = Math.max(0, 1 - O.t / 0.6), X1 = Xb + O.dir * la * 3.2 * T, Y1 = Yb - z - T * 0.5;
          dqTail(X1, Y1, Xb, Yb - T * 0.3, T * 0.55, col, 0.85, 0.7 * k, 3.1, 8); Q.glow(Xb, Yb, T * 1.4, col, 0.22 * k, 0.5); }
        if (S && S.t > 0) { const col = hx6(EL(AB.el).color, '#BFE6FF'), Xg = sx(me.x), Yg = sy(me.y);
          if (!S.landed) { const u = clamp(S.t / S.dur, 0, 1), Zs = api.H * 0.62 / T + 2, pos = v => { const e = v * v; return [sx(me.x + S.dir * 2.6 * (1 - e)), Yg - Zs * (1 - e) * T - T * 0.5]; }, p0 = pos(u), p1 = pos(Math.max(0, u - 0.45));
            dqTail(p0[0], p0[1], p1[0], p1[1], T * 0.95, col, 0.9, 1, 5.3, 12); dqTail(p0[0], p0[1], p1[0], p1[1], T * 0.3, '#FFFFFF', 1, 0.8, 7.1, 12); Q.glow(p0[0], p0[1], T * 1.6, col, 0.5); Q.glow(Xg, Yg, T * 2.4 * u, col, 0.35 * u, 0.5); }
          else { const k = clamp((S.t - S.dur) / 0.35, 0, 1); if (k < 1 && S.strike) { Q.ewave(Xg, Yg, T * (0.8 + 3 * k), col, 0.9, 0.4 * (1 - k), 4.2, 0.55, 0.14); Q.glow(Xg, Yg, T * 2.2, col, 0.18 * (1 - k), 0.5); } } }
      } finally { dqEnd(c); }
    }
    /* (v374) the stage's loading screen asks for this: each party pet drawn as the fight will draw it (its rig parts, faces,
       wings, poses, magic circle and glows at this floor's size, both facings, idle, walking, casting), and every monster on
       the floor in every frame of its picture (and its hit flash) at the size it is drawn, so neither a first switch nor a
       first glimpse of a monster has anything left to make. A list of small jobs; StageLoad runs them a few ms a frame */
    function preloadJobs(c) { const jobs = [];
      // as if that pet were on the field (every value a switch sets, put back after): the pet itself and the HUD it shows
      // (its kit's buttons, badges and glows are pictures made at first sight)
      const swap = m => { const was = { cur, P, PI, AB, KIT, TW, ST, SSL, SIZE, OY, sp: arc.sprites, r: me.r, vx: me.vx, vy: me.vy, face: me.face, castT: me.castT, castM: me.castM, castUlt: me.castUlt, hurtT: me.hurtT, bob: me.bob, inv: me.inv, atk: Object.assign({}, me.atk) /* v608 AA */ };
        cur = party.indexOf(m); P = m.p; PI = m.kit; AB = PI.AB; KIT = PI.kit; TW = AB.twist; ST = m.ST; SSL = ['strong', 'strong2', 'strong3'].filter(k => KIT[k]); SIZE = dunPetSize(P, formOf(P)); OY = 0.25 * SIZE; arc.sprites = m.sprites; me.r = 0.2 + 0.1 * SIZE; me.inv = 0;
        return () => { cur = was.cur; P = was.P; PI = was.PI; AB = was.AB; KIT = was.KIT; TW = was.TW; ST = was.ST; SSL = was.SSL; SIZE = was.SIZE; OY = was.OY; arc.sprites = was.sp; me.r = was.r; me.vx = was.vx; me.vy = was.vy; me.face = was.face; me.castT = was.castT; me.castM = was.castM; me.castUlt = was.castUlt; me.hurtT = was.hurtT; me.bob = was.bob; me.inv = was.inv; Object.assign(me.atk, was.atk); }; };
      for (let i = 0; i < party.length; i++) { const m = party[i]; if (!m.sprites) continue;
        for (const [mv, flip, hurt, cast, ult, atk] of [[0, 1, 0, 0, 0], [0, -1, 0, 0, 0], [1, 1, 0, 0, 0], [1, -1, 0, 0, 0], [0, 1, 1, 0, 0], [0, 1, 0, 0.5, 0], [0, -1, 0, 0.6, 1], [0, 1, 0, 0, 0, 1], [1, -1, 0, 0, 0, 1]]) for (const tt of [0, 0.37, 0.81])
          jobs.push(() => { const back = swap(m), t0 = g.t; try { me.vx = mv ? 1 : 0; me.vy = 0; me.face = flip; me.hurtT = hurt ? 0.1 : 9; me.castT = cast ? cast : 0; me.castM = 1; me.castUlt = !!ult; me.bob = tt * 9; g.t = t0 + tt;
            if (atk) { ATK_POSE.reset(me.atk); ATK_POSE.fire(me.atk, g.t - 0.02, 0.3, flip, tt - 0.4, null, formOf(P)); }   /* v608 AA: the attack face and its arm angles made ahead too */
            c.save(); drawPet(c); c.restore(); } catch (e) {} g.t = t0; back(); });
        jobs.push(() => { const back = swap(m); try { c.save(); drawHUD(c); c.restore(); } catch (e) {} back(); });
        /* (v376b) its switch: leaving (the leap and its copies), arriving (the dive), and drawn as Giant */
        for (const ph of [0.03, 0.2, 0.35]) jobs.push(() => { const back = swap(m), o0 = g.swOut, s0 = me.swIn, z0 = me.z; try { g.swOut = { sprites: m.sprites, form: formOf(m.p), el: m.el, x: me.x, y: me.y, face: 1, S: SIZE, t: ph, dir: 1 }; me.swIn = { t: ph - 0.1, dur: 0.36, dir: -1, strike: true, landed: ph > 0.3 }; c.save(); drawSwap(c); c.restore(); } catch (e) {} g.swOut = o0; me.swIn = s0; me.z = z0; back(); });
        jobs.push(() => { const back = swap(m), gi = g.pw.giant; try { g.pw.giant = 1; c.save(); drawPet(c); c.restore(); } catch (e) {} g.pw.giant = gi; back(); }); }
      const seen = new Set(); for (const m of mons) { if (m.dead || m.boss) continue; const rpx = m.r * TS * SK(), key = m.type + '|' + Math.round(rpx) + '|' + m.color; if (seen.has(key)) continue; seen.add(key);
        const nf = (DunArt.NF && DunArt.NF[m.type]) || 4; for (let f = 0; f < nf; f++) for (const fl of [false, true]) jobs.push(() => { try { DunArt.monSprite(m.type, rpx, (f + 0.5) / nf, m.color, typeof m.mode === 'string' ? m.mode : '', fl); } catch (e) {} }); }
      preloadMore(c, jobs, seen);
      jobs.push(() => FLOAT_NUM.warm(party.map(m => FLOAT_NUM.TINT[e8Of((m.kit && m.kit.kit && m.kit.kit.normal || {}).el)]).filter(Boolean).concat('#FF5C5C')));   /* v733 */
      if (typeof HFX !== 'undefined') { jobs.push(() => HFX.want()); for (let i = 0; i < 6; i++) jobs.push(() => { HFX.on(); }); if (typeof HERO_INK !== 'undefined' && HERO_INK && typeof HERO !== 'undefined' && HERO && HERO.on()) { jobs.push(() => HERO_INK.want()); for (let i = 0; i < 6; i++) jobs.push(() => { HERO_INK.on(); }); if (typeof HERO_LIMIT !== 'undefined' && HERO_LIMIT) for (let i = 0; i < 12; i++) jobs.push(() => { HERO_LIMIT.step(true); }); /* v729: what the Limits' films paint beforehand */ } /* 31y9: her own moves' pen */ }   /* v703 */
      /* v651: the reactions this party can cause, and the spikes its moves throw (36a2) */ if (self.REACT_HD) try { const els = new Set(), sp = []; for (const m of party) { const ks = m.kit && m.kit.kit || {}, e0 = e8Of(m.kit && m.kit.AB && m.kit.AB.el); els.add(e0); for (const q in ks) { const v = ks[q]; if (!v || typeof v !== 'object') continue; const e = v.el ? e8Of(v.el) : e0; els.add(e); const id = v.key; if (id === 's_spikes') sp.push('s_' + e); if (id === 'thorns') sp.push('s_thorn'); } } for (const j of REACT_HD.jobs([...els], { F, TS: () => TS }, sp)) jobs.push(j); } catch (e) { console.warn('REACT_HD', e); }
      return jobs; }
    /* (v387, Rift 0 loading pass) the rest of what a floor's first minute would otherwise make mid-play, as more of the
       same small jobs: the monsters held back by the live cap (g.reserve); every prop and pot picture on the floor; the
       gap's backdrop and its patterns at the screen's sharpness; the ground chunks of the view and the ring round it (the
       ring is otherwise painted one chunk a frame as play starts); then the rift's own warm-up hooks, each of which may
       return more jobs: Rf.preload(P), the stage's S.preload(P) and the fiend def's preload(P), with
       P = { F, M, c, T (tile px), k (sprite sharpness), Tz, mons, reserve, rift, S, Rf, monPx(type, elite), gl }
       (gl, read only when needed since it wakes the 3D painter (GLM): false with no WebGL or on a software rasteriser). A hook must never
       break the 2D fallback: it is called in a try, and its jobs too */
    function preloadMore(c, jobs, seen) { if (typeof window !== 'undefined' && window.__PRELOAD_MORE === 0) return;   // (tests: the pass before v387)
      /* v651: the Animas' models that were shown somewhere before (the map, the Animas' page, the last stage's) and do not come along: their buffers were kept on the GPU for good (27 MB in Sarrukh's fight, none of it drawn) */
      if (!(F.rift && F.rift.gate)) jobs.push(() => { const K = AN && AN.kit, on = K ? [K.main && K.main.id, K.res && K.res.id] : [], G = { cancer: () => ABADDON_GL, taurus: () => BELIAL_GL, aries: () => SAMAEL_GL, scorpio: () => ASMODEUS_GL, gemini: () => RAZIEL_GL, virgo: () => GABRIEL_GL, aquarius: () => JORM_GL, leo: () => MICH_GL, ophiuchus: () => BAHA_GL };
        for (const id in G) if (!on.includes(id)) try { const m = G[id](); if (m && m.release) m.release(); } catch (e) {} try { if (typeof LEVI_GL !== 'undefined' && LEVI_GL.free && (!on.includes('pisces') || (typeof LEVI_HD !== 'undefined' && LEVI_HD && LEVI_HD.on()))) LEVI_GL.free(); } catch (e) {} });
      /* v647 HD: the Earth skills with new pictures (32a) that anyone in the party wears, made whole behind the loading screen */
      if (typeof EARTH_HD !== 'undefined' && EARTH_HD) { const W = new Set(typeof window !== 'undefined' && window.__EARTH_WANT || []); for (const m of party) { const K0 = m.kit && m.kit.kit; if (K0) for (const k in K0) if (K0[k] && EARTH_HD.has(K0[k].key)) W.add(K0[k].key); } if (party.some(m => !m.p.hero && m.kit && ((m.kit.kit && m.kit.kit.normal && e8Of(m.kit.kit.normal.el) === 'earth') || (m.kit.AB && e8Of(m.kit.AB.el) === 'earth')))) W.add('coronation'); /* v701: the earth Encore stands on its crystals (31y8b); v703: and so does an earth pet's own dive (20b8) */ if (W.size) jobs.push(...EARTH_HD.jobs([...W], { Tz: () => Tz() })); }
      for (const m of g.reserve || []) { if (m.dead || m.boss) continue; const rpx = m.r * TS * SK(), key = m.type + '|' + Math.round(rpx) + '|' + m.color; if (seen.has(key)) continue; seen.add(key);
        const nf = (DunArt.NF && DunArt.NF[m.type]) || 4; for (let f = 0; f < nf; f++) for (const fl of [false, true]) jobs.push(() => { try { DunArt.monSprite(m.type, rpx, (f + 0.5) / nf, m.color, '', fl); } catch (e) {} }); }
      const pk = new Set(); for (const p of propList) { const key = p.kind + '|' + p.v + '|' + p.biome; if (pk.has(key)) continue; pk.add(key); jobs.push(() => { try { DunWorld.propSprite(p.kind, TS, SK(), p.v, p.biome); } catch (e) {} }); }
      for (const p of pots) { const kind = p.kind === 'pot' && BIOMES[p.biome] && BIOMES[p.biome].out ? 'urn' : p.kind === 'pot' && (p.v % 3 === 0) ? 'crate' : p.kind === 'barrel' ? 'xbarrel' : p.kind, bi = p.biome || F.biome, pv = potV(p) /* v639 HD */, key = 'pot|' + kind + '|' + bi + '|' + pv; if (pk.has(key)) continue; pk.add(key); jobs.push(() => { try { DunWorld.propSprite(kind, TS, SK(), pv, bi); } catch (e) {} }); }
      if (self.GZONES) try { for (const j of GZONES.jobs()) jobs.push(j); } catch (e) {}   /* v651: the burning ground's pictures (36b), once a visit */
      if (self.DROPS) try { for (const j of DROPS.jobs()) jobs.push(j); } catch (e) {}   /* v651: the drops' one sheet (36c), once a visit */
      if (self.TRAP_ART) try { for (const j of TRAP_ART.warm({ T: TS, k: SK(), traps, hazards, pots, bioAt })) jobs.push(j); } catch (e) {}   /* v443 SB: the saws' tracks and blades, the spike plates (20n9f) */
      if (!F.fiend && PB.gap) { let gap = false; for (let i = 0; i < MW * MH && !gap; i++) gap = G[i] === T_GAP; if (gap) jobs.push(() => { try { c.save(); DunWorld.backdrop(c, PB.gap, api.W, api.H, cam.x, cam.y, Tz(), g.t); c.restore(); } catch (e) {} }); }
      if (!F.fiend) { const T = Tz(), x0 = Math.floor(cam.x - api.W / 2 / T) - 1, x1 = Math.ceil(cam.x + api.W / 2 / T) + 1, y0 = Math.floor(cam.y - api.H / 2 / T) - 2, y1 = Math.ceil(cam.y + api.H / 2 / T) + 2;
        const cx0 = Math.max(0, Math.floor(x0 / CH)) - 1, cx1 = Math.min(Math.floor((MW - 1) / CH), Math.floor(x1 / CH)) + 1, cy0 = Math.max(0, Math.floor(y0 / CH)) - 1, cy1 = Math.min(Math.floor((MH - 1) / CH), Math.floor(y1 / CH)) + 1;
        for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) if (cx >= 0 && cy >= 0 && cx * CH < MW && cy * CH < MH) jobs.push(() => { if (typeof HD !== 'undefined' && HD.lays()) return; /* v654 HD: (the rift's own part keeps its ground: 381) */ if (sheetWarm(cx, cy)) return; if (chunks.size < CHUNK_MAX - 2) try { getChunk(cx, cy, true); } catch (e) {} });
        /* v654: an HD stage whose whole ground fits (31a room): the rest of it here too, nearest first, and none of it in play */ if (hdRoom() >= 999) { const L = []; for (let cy = 0; cy * CH < MH; cy++) for (let cx = 0; cx * CH < MW; cx++) if (cx < cx0 || cx > cx1 || cy < cy0 || cy > cy1) L.push([Math.hypot((cx + 0.5) * CH - cam.x, (cy + 0.5) * CH - cam.y), cx, cy]); L.sort((a, b) => a[0] - b[0]); for (const [, cx, cy] of L) jobs.push(() => { if (typeof HD !== 'undefined' && HD.lays()) return; try { getChunk(cx, cy, true); } catch (e) {} }); } }
      try { const Rf = F.rift && RIFT_BY_ID[F.rift.id], S = Rf && (F.rift.gate ? RIFT_GATES[F.rift.id] : Rf.stages[F.rift.stage]), FDd = F.fiend && typeof FIEND_DEFS !== 'undefined' ? FIEND_DEFS[F.fiend.id] : null;
        // (gl is asked only by a hook that needs it: reading it wakes GLM, a WebGL context and its program; __GLM_WARM: 0 never, 1 even on a software rasteriser, for tests)
        const P = { F, M, c, T: TS, k: SK(), Tz, mons, reserve: g.reserve || [], rift: RIFT, S, Rf, monPx: (t, el) => (MON[t] ? MON[t].r * (el ? 1.35 : 1) * TS * SK() : 0),
          get gl() { if (typeof GLM === 'undefined' || (typeof window !== 'undefined' && window.__GLM_WARM === 0)) return false; try { return GLM.ok() && (!GLM.soft || window.__GLM_WARM === 1); } catch (e) { return false; } } };
        for (const h of [Rf && Rf.preload, S && S.preload, FDd && FDd.preload, FR && FR.preload ? (P2 => FR.preload(P2)) : null /* AF */]) { if (typeof h !== 'function') continue; let more = null; try { more = h(P); } catch (e) {} if (Array.isArray(more)) for (const j of more) if (typeof j === 'function') jobs.push(() => { try { j(); } catch (e) {} }); } } catch (e) {}
    }
    function switchNext() { if (party.length < 2) return; for (let k = 1; k < party.length; k++) { const i = (cur + k) % party.length; if (!party[i].down) { if (switchTo(i)) return; else break; } } if (g.swapCd > 0) text(me.x, me.y - 1.2, 'Not yet', '#CFE2FF', 12); }
    /* the party re-dressed mid-run (the Team sheet, opened from the HUD's Team button): every pet's abilities, accessories
       and level read again; a pet taken out leaves, a pet put in joins at full strength; each keeps its share of health
       and magic, its cooldowns, and whether it is knocked out */
    function reparty() {
      if (vehOn() && VEH.onSwitch) VEH.onSwitch();   /* (Sports Car: re-dressing the party ends the drive first) */
      const old = party[cur]; old.hp = me.hp; old.mp = me.mp; old.cd = { cdS: g.cdS, cdS2: g.cdS2, cdS3: g.cdS3, cdU: g.cdU };
      const playing = old.p, list = party.some(m => m.p.hero) ? fieldParty() : partyPets() /* v682 HERO */, anima = typeof animaKitFor === 'function' ? animaKitFor(partyPets()) : null;
      const next = list.map(p => { const was = party.find(m => m.p === p), kit = petKit(p); kit.name = p.name; if (anima) kit.anima = anima;
        const ST2 = RU.curse && RU.curse.id === 'noacc' ? petCombat(Object.assign({}, p, { acc: {} })) : petCombat(p);
        const e = { p, kit, ST: ST2, hp: ST2.hp, mp: ST2.mp, cd: was ? was.cd : { cdS: 0, cdS2: 0, cdS3: 0, cdU: 0 }, down: was ? was.down : false, sprites: was ? was.sprites : null, el: petElement(p) };
        if (was) { e.hp = was.down ? 0 : Math.max(1, Math.round(ST2.hp * clamp(was.hp / was.ST.hp, 0, 1))); e.mp = Math.round(ST2.mp * clamp(was.mp / Math.max(1, was.ST.mp), 0, 1)); }
        // (a newcomer's pictures are made in the background; until they are ready the played pet's stand in)
        if (!e.sprites) { e.sprites = arc.sprites; loadSprites(formOf(p)).then(sp => { sp.rig = null; e.sprites = sp; if (party[cur] === e) arc.sprites = sp; loadRig(formOf(p)).then(r => { sp.rig = r; }, () => {}); }, () => {}); }
        return e; });
      party.length = 0; next.forEach(e => party.push(e));
      F.party = party.map(m => ({ p: m.p, kit: m.kit }));
      let i = party.findIndex(m => m.p === playing && !m.down); if (i < 0) i = party.findIndex(m => !m.down); if (i < 0) i = 0;
      { const want = typeof runLeadTake === 'function' ? runLeadTake() : null, j = want ? party.findIndex(m => m.p.uid === want && !m.down) : -1; if (j >= 0 && !(RULES && RULES.blocks('noswitch')) && !g.trialLock) i = j; }   /* v460 META: a pet double-tapped (or "Lead the run") in the paused run's Pets & Team sheet leads on closing it, unless knocked out or switching is barred (21c) */
      const m = party[i]; cur = i; me.hp = Math.max(1, m.hp); me.mp = m.mp; g.cdS = m.cd.cdS; g.cdS2 = m.cd.cdS2; g.cdS3 = m.cd.cdS3; g.cdU = m.cd.cdU;
      switchTo(i, true); g.swapCd = 0; m.down = false;
      text(me.x, me.y - 1.6, 'The party is ready', '#8FE0A6', 13);
    }
    /* the Team button beside the health bars: pauses the run and opens the Team sheet over it */
    const btnTeam = () => ({ x: 10 + Math.min(150, api.W * 0.4) + 66, y: 26, r: 17 });
    const teamOk = () => !g.over && !me.dead && !(AN && AN.S.cine) && !(g.cineT > 0) && typeof openRunTeam === 'function';
    /* the party strip under the health bars: the played pet's element, and the others ready to tag in */
    function drawParty(c) {   /* v709 GH: round portraits in rings of their own health (20b9) */
      if (party.length < 2) return; const cdK = clamp(1 - (g.swapCd || 0) / 1.1, 0, 1);
      party.forEach((m, i) => { const q = partySlot(i); if (!q) return; GLASS_HUD.mate(c, q.x, q.y, { sprites: m.sprites, col: E8[m.el].color, f: m.hp / m.ST.hp, down: !!m.down, ready: cdK, fx: g.slotFx && g.slotFx.i === i ? Math.max(0, 1 - (g.t - g.slotFx.t) / 0.6) : 0 /* v692: called in for the Elemental Encore */ }); });
      SLEEK.label(c, [[touchUI ? 'Tap to switch' : 'Tab switches', 'rgba(255,255,255,.78)']], 52, 95, { size: 8, align: 'left', weight: 600 });
    }
    function result(win, msg) {
      const r = { stars: 1, score: g.coins, coins: g.coins, kills: g.kills, xp: g.xp, lvls: g.lvls, combo: g.comboBest, msg, boss: F.boss, bossName: F.bossName, gems: win ? g.gems.slice() : [], accs: g.accs.slice(), mats: (g.mats || []).slice(), time: g.elapsed, perfects: g.perfects, dodges: g.dodges, biome: F.biome, taps: g.taps, stones: g.stonesGot, fiend: F.fiend ? F.fiend.id : null, food: Object.assign({}, g.food) };
      if (win) { const s = gradeScore(); r.gscore = s.total; r.grade = gradeOf(s.total).g; r.parts = s; }
      return r;
    }
    function gradeScore() {
      const par = F.fiend ? 60 + 30 * F.fiend.bars : 30 + 1.3 * g.total + (F.boss ? 30 : 14) + F.n * 0.5;
      const time = clamp(1 - (g.elapsed - par) / par, 0, 1) * 35;
      const hp = clamp(1 - g.dmgTaken / (ST.hp * 1.6), 0, 1) * 35;
      const combo = clamp(g.comboBest / Math.max(6, g.total * 0.35), 0, 1) * 20;
      const dodge = Math.min(10, g.perfects * 2.5);
      return { time: Math.round(time), hp: Math.round(hp), combo: Math.round(combo), dodge: Math.round(dodge), total: Math.round(time + hp + combo + dodge) };
    }
    function aim() {
      const t = nearestMon(me.x, me.y, 8.5, null, true);
      if (t) { const d = hyp(t.x - me.x, t.y - me.y) || 1; return { t, x: (t.x - me.x) / d, y: (t.y - me.y) / d, a: Math.atan2(t.y - me.y, t.x - me.x) }; }
      return { t: null, x: me.ax, y: me.ay, a: Math.atan2(me.ay, me.ax) };
    }
    /* where a tap on the screen means to attack: the monster under (or near) the finger, else that direction */
    function aimTap(wx, wy) {
      let best = null, bd = 2.2;
      for (const m of mons) { if (m.dead || m.under || m.falling) continue; const d = hyp(m.x - wx, m.y - (m.z || 0) * 0.5 - wy) - m.r; if (d < bd) { bd = d; best = m; } }
      const tx = best ? best.x : wx, ty = best ? best.y : wy;
      let dx = tx - me.x, dy = ty - (me.y - OY), d = hyp(dx, dy);
      if (d < 0.35) { const A = aim(); return Object.assign(A, { tap: true }); }
      dx /= d; dy /= d;
      return { t: best, x: dx, y: dy, a: Math.atan2(dy, dx), tap: true, px: tx, py: ty };
    }
    const HLOCK = () => !!(HEROD && (HEROD.staged || (P.hero && HEROD.lock()))), jobK = k => (P.hero && typeof HERO !== 'undefined' && HERO ? HERO.bonus()[k] : 0);   /* v692: what her rank in the job gives while she fights (31y3 bonus: 'as' 'spd' 'dr') */
    const normalRate = () => (NORMAL_IV[KIT.normal.key] || 0.32) * (AB.rate || 1) / ((1 + jobK('as')) * (PFX ? 1 + PFX.k('as') : 1) * (g.warpT > 0 ? 2 : 1) * (g.phoenixT > 0 ? 1.5 : 1) * (g.buff.haste > 0 ? 1.4 : 1) * (g.pw.quick ? 1 + 0.4 * g.pw.quick : 1) * (AN ? AN.rateK() : 1) * zephK('as'));
    /* (hook for Wind's Zephyr's Blessing, 20k3j) the party blessing on g.zephyr while it lasts (t > 0): as attack speed
       (1.2-1.35: the normal attack's interval and the Strong cooldowns run that much faster), mv movement (1.3); it also
       makes the pet immune to slows (chill, mud) and blocks knockback just after a Windguard block (guardT) */
    /* v622 CD (the user: "No cooldowns under 10 seconds"): a Strong or Ult cast starts its cooldown long enough that, at the
       recovery speed it has now (the arcane buff, the floor's rules, accessory haste, Zephyr's attack speed on the Strongs),
       it takes at least CD_MIN seconds to come back */
    function cdFloor(cd, ult, ab) { if (ab && ab.hero) return cd; /* v682 HERO: her sheet's own cooldowns */ const k = (g.buff.arcane > 0 ? 1.6 : 1) * (RULES ? RULES.cdK() : 1) / (1 - Math.min(0.5, accK('cdr'))) * (ult ? 1 : zephK('as')); return Math.max(cd, (typeof CD_MIN !== 'undefined' ? CD_MIN : 10) * k); }
    function zephK(k) { const Z = g.zephyr; return Z && Z.t > 0 && !me.dead ? Z[k] || 1 : 1; }
    const normalHooks = [];
    /* ---- v723 jobs switched in the fight (31yj5): why it cannot be now, and what changes with it: her abilities, their numbers, her share of health; each job's cooldowns run on by themselves ---- */
    const JCD = new Map(), jobWhy = () => (!P.hero || me.dead || g.won || g.over ? 'no' : g.lim || g.trialLock || g.intro > 1.9 || g.bossIntro > 0.6 || g.exitIn || g.cineT > 0 || me.ride || vehOn() || me.petAlt || me.swIn || me.dodge || me.dash || me.leap || me.spin || me.cspin || me.beam || me.push || me.ank || me.castT > 0 || (me.jump && me.jump.kind !== 'hop') || (AN && AN.S && (AN.S.cine || AN.S.circle)) || (HEROD && (HEROD.staged || HEROD.lock() || (HEROD.enc && HEROD.enc.E.ph === 'run'))) ? 'Not yet' : '');
    function jobSwap(k) { const m = party[cur], was = HERO.job(), f = clamp(me.hp / ST.hp, 0, 1); if (!P.hero || !HERO.swapJob(k)) return false; JCD.set(was, { cdS: g.cdS, cdS2: g.cdS2, cdS3: g.cdS3, cdU: g.cdU }); const c = JCD.get(k) || { cdS: 0, cdS2: 0, cdS3: 0, cdU: 0 }; JCD.delete(k); g.cdS = c.cdS; g.cdS2 = c.cdS2; g.cdS3 = c.cdS3; g.cdU = c.cdU;
      const kit = petKit(P); kit.name = P.name; if (PI.anima) kit.anima = PI.anima; m.kit = kit; m.ST = ST = RU.curse && RU.curse.id === 'noacc' ? petCombat(Object.assign({}, P, { acc: {} })) : petCombat(P); m.el = petElement(P); PI = kit; AB = PI.AB; KIT = PI.kit; TW = AB.twist; SSL = ['strong', 'strong2', 'strong3'].filter(q => KIT[q]); F.party = party.map(q => ({ p: q.p, kit: q.kit }));
      me.hp = Math.max(me.hp > 0 ? 1 : 0, f * ST.hp); me.mp = Math.min(ST.mp, me.mp); g.hpShow = f; g.normalT = 0; return true; }
    const jobRow = () => (HEROD && HEROD.change && P.hero && !g.trialLock && !vehOn() ? HEROD.change : null);
    function jobPress() { const C = jobRow(); if (!C) return; SLEEK.press('job'); const here = C.ready(C.next()); if (!C.press() && here) { const w = C.can(); if (w === 'Not yet') text(me.x, me.y - 1.2, w, '#CFE2FF', 12); } }
    let PFX = null;   /* v723: the party's effects (31yj2 PARTY_FX), while the human is in the party */
    const diveK = () => (HEROD && typeof HERO_JOBS !== 'undefined' && HERO_JOBS ? HERO_JOBS.mod('dive') : 1);   /* v723: a passive of hers: the whole diving swirl of whoever dives */
    let HEROD = null;   /* v682 HERO: the human's moves (31y4), when she is in the party */
    /* v693 PS · Partner Strike (the user's sheet): when the played pet's normal chain has struck its last blow, the Assassin of the party steps in at its shoulder and both strike once more together (31y7 partner: v695 three hits in 0.8 s, then she leaps out).
       Here: which normal is a chain's finisher (atkFin: the weapon's own last step, or the fourth shot of an unarmed pet), whom it truly touched, and when all of it is over: its shots spent (0.35 s at most after a touch, for those that fly on) and, with a weapon, its last blow told (20b5 finDone).
       One finisher, one event: psF is used up whatever comes of it. PSN: the normal whose blow is being dealt */
    const PS = { frac: 0.18, linger: 0.35 }; let PSN = 0, psI = null, psF = null;
    const psRoot = m => (m && m.fobj && m.forward && FD && FD.S && FD.S.m ? FD.S.m : m);
    function psHit(nid, m) { if (!nid || !m) return; const F = psF && psF.nid === nid ? psF : null, pr = !!(F && F.prim && psRoot(m) === F.prim); if (F) { F.t = g.t; if (pr || !F.con || !F.con.pr) F.con = { x: m.x, y: m.y, m, pr }; } else psI = { nid, x: m.x, y: m.y, m, pr: false }; }
    const psBusy = () => !!(me.dead || g.won || g.over || g.exitIn || g.lim || me.dodge || me.dash || me.leap || me.spin || me.cspin || me.beam || me.swIn || me.ride || me.petAlt || me.castT > 0 || me.push || g.cineT > 0 || g.trialLock || vehOn() || (me.jump && me.jump.kind !== 'hop') || (AN && AN.S && (AN.S.cine || AN.S.circle)) || (HEROD && HEROD.staged));
    /* (made for this normal once it is known to be the finisher; dmg: what its own shots carry, S: the weapon's measure) */
    function psArm(nid, wpn, A, dmg, S1) { const h = HEROD ? heroAt() : -1; psF = null; if (h < 0 || h === cur) return; const F = WEAP && WEAP.S && WEAP.S.F, n = wpn ? (F.every || 1) * F.steps.length : ATK_POSE.CFG.chainN; psF = { nid, n, w: wpn, cur, t: g.t, t0: g.t, prim: A.t ? psRoot(A.t) : null, budget: n * (dmg + (wpn ? (F.perN || 1.3) * S1 : 0)), el: KIT.normal.el, con: null, q: clamp(Math.min(normalRate() / ((NORMAL_IV[KIT.normal.key] || 0.32) * (AB.rate || 1)), n * normalRate() / 1.12), 0.4, 1) };   /* (q: no longer than the chain itself takes, so a held attack never leaves her behind) */ if (psI && psI.nid === nid) psHit(nid, psI.m); }
    function psTick() {
      const F = psF; if (!F) return; if (F.cur !== cur || psBusy() || g.t - F.t0 > 4) { psF = null; return; } if (F.w) return;
      if (shots.some(b => b.nid === F.nid && b.life > 0) && !(F.con && g.t - F.t > PS.linger)) return;
      psF = null; const h = heroAt(); if (F.con && PFX) PFX.onChain({ m: psRoot(F.con.m), x: F.con.x, y: F.con.y }); if (!F.con || h < 0 || h === cur || party[h].down) return;
      HEROD.partner({ x: F.con.x, y: F.con.y, m: psRoot(F.con.m), raw: F.budget * PS.frac, el: F.el, e8: e8Of(F.el), q: F.q, i: h, ctl: cur });
    }
    let WEAP = null, normalId = 0, lastRepS = 0;   // (v561 WP: the weapon (20b5), the normal attacks' ids, the last normal's representative projectile damage)   // (listeners on the pet's normal attack: Dark's Thriller, 20k5j; ELEM's onNormal adds one)
    /* (hook for Light's Sports Car, 20k4p) a vehicle form that takes the controls while VEH.active: movement goes to
       VEH.drive(mx, my, dt), Dodge to VEH.dodge, the Strongs to VEH.strong(slot), the Ult to VEH.ult(), the Jump button / J key to
       VEH.jump(mx, my) (round 4), its buttons are
       drawn by VEH.drawBtns, normal attacks are suppressed, and a party swap first calls VEH.onSwitch. Set through ELEM's
       X.vehicle(o); null when no form is up */
    let VEH = null;
    const vehOn = () => !!(VEH && VEH.active);
    /* (hook for Dark's Susano O, 20k5w) keyed movement-speed modifiers: X.mvMod(key, k) sets one, X.mvMod(key, null) removes
       only that one; the stat system's speed is multiplied by all of them */
    const mvModK = () => { let k = 1; if (g.mvMods) for (const q in g.mvMods) k *= g.mvMods[q]; return k; };
    /* v391 B2: g.trialLock (set by a rift trial, the Belfry's Hundredfold Roll): attacks, skills, Ultimates, switching and
       summons refuse, the dodge roll stays (its cooldown is the trial's g.dodgeK); the trial clears it on every exit, and a
       new floor starts without it */
    function lockSay() { if (g.lockSaid > g.t - 0.8) return; g.lockSaid = g.t; text(me.x, me.y - 1.2, 'Movement and dodge roll only', '#BFE6FF', 12); api.sfx.wrong(); }
    /* v608 AA: the normal attack's pose (02h3 ATK_POSE): told of each committed normal (its live interval, the aim, the target), and
       stepped by the drawing (petLook). The pose is the drawing's alone: the shot's place, its hitbox, damage, aim and timing are
       untouched. Its visual muzzle: the shots of this normal are drawn leaving from the pointing paw (the mouth when the pet has no
       arms) and slide onto their true path over their first MZT s (b.mx / b.my, drawShots only); a spark zap is drawn from it too */
    const MZ = { x: 0, y: 0 }, MZP = { x: 0, y: 0 }, MZT = 0.12;
    function atkStep() {
      const S = me.atk, J = me.jump;
      const block = !!(me.dead || me.castT > 0 || me.dodge || me.dash || me.leap || me.spin || me.cspin || me.beam || me.swIn || me.ride || me.petAlt || (J && J.kind !== 'hop') || me.hopArm || me.hopArmS || vehOn() || (AN && AN.S && AN.S.cine) || g.won || g.exitIn);
      return ATK_POSE.step(S, g.t, me.face < 0 ? -1 : 1, me.x, me.y, block, !!reduceMotion);
    }
    function atkFire(A) { ATK_POSE.fire(me.atk, g.t, g.normalT, A.x, A.y, A.t || null, formOf(P), me.face < 0 ? -1 : 1); }
    /* v610 AB: the combo's final hit (after the weapon took this normal: its chain's last step; no weapon: every 4th normal of a chain):
       the two-handed command and the charge-up hop (drawn only; none where another move already moves the pet: the Anklets' shooting
       star, a jump, a lunge) */
    const MZA = { side: 1, deg: 0 }, FINO = { hop: true, th: 0, jumpH: 1, rm: false };
    function atkFin() {
      const S = me.atk, W = WEAP && WEAP.S; let fin = false, hop = true, th = 0;
      if (W && W.d && !W.hide && W.lastNid === normalId) { fin = !!W.lastFin; th = W.lastHitT || 0; if (W.F && W.F.id === 'an') hop = false; }
      else if (!(W && W.d)) fin = S.cn > 0 && S.cn % ATK_POSE.CFG.chainN === 0;
      if (!fin) return 0;
      if (me.jump || (me.z || 0) > 0.01 || me.hopDX || me.hopDY || me.hopLean || me.akDX || me.akDY || me.ank || me.push) hop = false;
      FINO.hop = hop; FINO.th = th; FINO.jumpH = JHOP.h; FINO.rm = !!reduceMotion; ATK_POSE.finisher(S, g.t, FINO); return W && W.d && !W.hide ? 2 : 1;
    }
    function atkMuzzle(s0) {
      const S = me.atk; MZ.x = MZ.y = 0;
      try { const SP = arc.sprites, RG = SP && SP.rig, PF = formOf(P); if (SP && SP.bodyTop > 0) {
        // the commanding paw at its full thrust (the first frames show it on its way: 02h3), in tiles from the shot's spawn
        const fx = me.face < 0 ? -1 : 1, C = ATK_POSE.cmdAim(MZA, S, fx, S.ax, S.ay);
        const Q = ATK_POSE.paw(MZP, RG, PF, C.deg, C.side), kT = 1.02 * SIZE * PET_K * (g.pw.giant ? 1.35 : 1) * (g.petK || 1) / SP.bodyTop, fl = petFloatOf(PF, SIZE * PET_K, g.t);
        MZ.x = fx * Q.x * kT; MZ.y = 0.18 + Q.y * kT - (me.z || 0) - fl + OY;
        if (!(Math.abs(MZ.x) < 3 && Math.abs(MZ.y) < 3)) MZ.x = MZ.y = 0; } } catch (e) { MZ.x = MZ.y = 0; }
      if (MZ.x || MZ.y) for (let i = s0; i < shots.length; i++) { const b = shots[i]; if (b.src === 'normal') { b.mx = MZ.x; b.my = MZ.y; } } MZ.x = MZ.y = 0; }
    /* one normal attack toward A, if the pet is ready for it */
    function tryFire(A) {
      if (g.trialLock) return false;   /* v391 B2: a trial that allows only movement and the dodge roll (the Belfry's Hundredfold Roll) */
      if (me.dead || g.won || g.intro > 1.9 || g.bossIntro > 0.6 || me.dodge || me.dash || me.leap || me.cspin /* v527 DC */ || me.ride /* v488 WC */ || me.swIn || (me.jump && me.jump.kind === 'job') /* v723 */ || g.normalT > 0 || (HEROD && P.hero && HEROD.busy()) /* v682 HERO */) return false;
      if (vehOn()) { if (VEH.basic && VEH.basic(A)) { g.normalT = normalRate(); return true; } return false; }   /* (Sports Car: no ordinary attacks while driving; Susano O's robot (20k5w, VEH.basic) swings its sword instead, at the normal-attack cadence) */
      const melee = KIT.normal.key === 'shadowclaw';
      if (melee && A.t && hyp(A.t.x - me.x, A.t.y - me.y) > 3 + A.t.r) { const d = hyp(A.t.x - me.x, A.t.y - me.y); moveEnt(me, (A.t.x - me.x) / d * 0.5, (A.t.y - me.y) / d * 0.5, 0); }
      else if (melee) moveEnt(me, A.x * 0.25, A.y * 0.25, 0);
      me.face = A.x >= 0 ? 1 : -1;
      g.normalT = normalRate();
      const s0 = shots.length; atkFire(A);   /* v608 AA: the attack pose, once per committed normal (drawing only: nothing here moves a shot, a hit or the timing) */
      PSN = HEROD ? normalId + 1 : 0; let nDmg = 0; try { nDmg = fireNormal(A); } finally { PSN = 0; }   /* v693 PS: its shots and its blows carry its number */
      /* (v561 WP) the weapon follows this one committed normal: its id (deduplicated there), the representative projectile's damage
         (S x (1 + A): one primary projectile, never the volley), the interval and the aim (20b5) */
      normalId++; if (WEAP) { try { WEAP.onNormal({ id: normalId, Sa: lastRepS, T: g.normalT, A, el: KIT.normal.el }); } catch (e) { try { console.warn('weapon', e); } catch (e2) {} } }
      try { const f = atkFin(); if (f && HEROD && !P.hero) psArm(normalId, f === 2, A, nDmg, lastRepS); } catch (e) {}   /* v610 AB: the combo's final hit: the two-handed command and the charge-up hop (drawing only) */
      atkMuzzle(s0);   /* (the shots drawn leaving from the commanding paw: visual only) */
      /* (hook for Dark's Thriller, 20k5j) once per normal-attack action: its total damage before defences */
      if (normalHooks.length) for (const fn of normalHooks.slice()) fn({ dmg: nDmg, el: KIT.normal.el, key: KIT.normal.key, A });
      if (g.pw.multiply) after(0.07, () => { if (!me.dead) fireNormal(A); });
      g.taps++; g.lastTapT = g.t;
      return true;
    }
    let mxIn = 0, myIn = 0;
    /* (Sports Car round 4, 20k4p) the car's Jump: its HUD button above Drift, or J on a keyboard; nothing on foot */
    function carJump() { if (vehOn() && VEH.jump && !me.dead && !g.won && !me.ride /* v488 WC */) VEH.jump(mxIn, myIn); }
    function dodge() { if (HEROD && HEROD.staged) return;
      if (me.ride) return;   /* v488 WC: riding a device (Rift 12's islands): no roll */
      if (vehOn()) { if (!me.dead && !g.won) VEH.dodge(mxIn, myIn); return; }   /* (Sports Car: Dodge becomes Drift) */
      if (comboOK()) { comboPress(); return; }   /* v527 DC: the dive bomb's combo: DOUBLE SPIN, then FINAL SMASH */
      if (diveOK()) { diveBomb(me.jump); return; }   /* v526 DB: up in a double jump, Dodge is the DIVE BOMB */
      if (me.dead || g.won || me.dodge || g.dodgeCd > 0 || me.leap || me.dash || me.swIn || g.intro > 1.9 || g.bossIntro > 0.6 || me.cspin || (me.jump && (me.jump.kind === 'smash' || me.jump.kind === 'dive' || me.jump.kind === 'dfin' || me.jump.kind === 'high' || me.jump.kind === 'slide' || me.jump.kind === 'job')) /* v493 SM, v526 DB, v527 DC, v723 */) return;
      if (me.ank) me.ank = null;   /* v604 AK: a dodge mid-flight releases the Anklets' shooting star cleanly (the dodge's movement wins) */
      let dx = mxIn, dy = myIn;
      if (!dx && !dy) { const t = nearestMon(me.x, me.y, 6); if (t) { dx = me.x - t.x; dy = me.y - t.y; } else { dx = me.ax; dy = me.ay; } }
      const d = hyp(dx, dy) || 1;
      me.dodge = { t: 0, dur: 0.3, vx: dx / d * 12.5, vy: dy / d * 12.5, perf: false };
      me.inv = Math.max(me.inv, 0.06);
      g.dodgeCd = 0.85 * (g.buff.arcane > 0 ? 0.6 : 1) * (g.dodgeK || 1); g.dodges++; g.movedOnce = true;
      api.sfx.whoosh(); if (typeof accBellChime === 'function') accBellChime();
      for (let i = 0; i < 8; i++) { const a = Math.atan2(-dy, -dx) + (Math.random() - 0.5) * 1.4, v = 2 + Math.random() * 3; part({ kind: 'smoke', x: me.x, y: me.y + 0.15, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45, max: 0.45, size: 0.18 + Math.random() * 0.12, color: 'rgba(230,230,255,' }); }
    }
    /* ---------- v490 JB: the Jump button (above Dodge; Space on a keyboard). A hop: 0.55 s, a tile high, steered like walking,
       its shadow left on the floor, a squash on take-off and landing and a puff of dust (v491: no recovery time). In the
       air the pet clears GROUND-ONLY harm (hurtPet's o.ground, or gndHit: a circle tell's strike, waves, pools, floor lasers,
       hazards, traps, slams), never projectiles or bodies. No hop mid-cast, mid-roll, riding or in a vehicle (there the car's
       own Jump); a Strong or the Ult pressed in the air is cast on landing. A traversal device near the pet (JUMP.offer, 20b4j)
       turns the button into its action (SUPER JUMP / ZIP / ZOOM) and JUMP.leap is the boarding leap.
       v491 JB (the user): no cooldown; a second press in the air is a DOUBLE JUMP from where the pet is, higher (about two tiles
       at its top), with a ring of light kicked off under it and a chime; never a third.
       me.jump = { kind: 'hop' | 'leap', t, dur, h, z, z0, z1, x0, y0, x1, y1, done, q, dbl } */
    const JHOP = { dur: 0.55, h: 1.0, cd: 0, dur2: 0.62, h2: 1.55 };
    /* v703: the GPU's energy, fire and stone (20b8): can it draw, and in whose colours (a hero's job, a pet's element) */ const hfx = () => typeof HFX !== 'undefined' && HFX && HFX.on(), hfEl = () => (P.hero ? HERO.aura() : e8Of(AB.el));
    const jLow = () => !!(typeof st !== 'undefined' && st && st.lowFx);
    const jumpAir = () => !!(me.jump && me.jump.z > 0.2);
    const jumpShown = () => !g.trialLock && !(RIFT && RIFT.hud && RIFT.hud());
    function jumpCleared() { JUMP.stats.cleared++; if (g.t - (g.jClrT == null ? -9 : g.jClrT) > 0.8) { g.jClrT = g.t; text(me.x, me.y - 1.6, 'Cleared!', '#BFFFE6', 12); sparks(me.x, me.y + 0.1, '#BFFFE6', jLow() ? 3 : 6, 3); } }
    function jumpBusy(hopOk) { return me.dead || (HEROD && HEROD.staged) || g.won || g.over || me.ride || (me.jump && !(hopOk && me.jump.kind === 'hop')) || me.dodge || me.dash || me.ank /* v604 AK */ || me.leap || me.spin || me.cspin || me.beam || me.swIn || me.castT > 0 || (!me.jump && (((me.z || 0) > 0.01 && !me.cz) /* v746: (cz: up in a chain of her own, she may jump out of it) */ || me.hopDX || me.hopLean)) /* v491 JB */ || g.intro > 1.9 || g.bossIntro > 0.6 || g.exitIn || g.cineT > 0 || (AN && AN.S.cine); }
    function jumpPuff(k, ring2) {
      const n = jLow() ? 4 : 9, s = 0.8 + 0.25 * SIZE;
      for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.5, v = (1.5 + Math.random() * 1.5) * k; part({ kind: 'smoke', x: me.x + Math.cos(a) * 0.18, y: me.y + 0.12 + Math.sin(a) * 0.08, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.42 - 0.15, life: 0.4, max: 0.4, size: (0.13 + Math.random() * 0.1) * s, color: 'rgba(236,236,255,' }); }
      if (ring2) ring(me.x, me.y + 0.06, 0.15, 0.55 + 0.2 * SIZE, 0.24, '#FFFFFF', 0.12);
    }
    function jumpStart(o) {
      me.jump = Object.assign({ kind: 'hop', t: 0, dur: JHOP.dur, h: JHOP.h, z: me.cz || 0, z0: me.cz || 0, z1: 0, q: null }, o);
      me.hopSq = 0.42; g.jLand = 0; g.movedOnce = true; jumpPuff(0.7, false);
      if (api.sfx.jump) api.sfx.jump();
    }
    function jumpHop() {
      if (vehOn()) { carJump(); return false; }   /* (a vehicle: its own Jump) */
      if (!jumpShown()) return false;
      const J0 = me.jump;
      if (J0 && J0.kind === 'hop' && !J0.dbl) {   /* v491 JB: the double jump (once a hop) */
        if (me.dead || g.won || me.ride || me.swIn || g.exitIn) return false;
        me.jump = { kind: 'hop', dbl: true, t: 0, dur: JHOP.dur2, h: JHOP.h2, z: J0.z, z0: J0.z, z1: 0, q: J0.q };
        me.hopSq = -0.36; g.movedOnce = true; JUMP.stats.doubles = (JUMP.stats.doubles || 0) + 1;
        const C = EL(AB.el).color; sparks(me.x, me.y - J0.z * 0.85, '#FFFFFF', jLow() ? 4 : 9, 4); sparks(me.x, me.y - J0.z * 0.85, C, jLow() ? 3 : 7, 3);
        if (api.sfx.note) { api.sfx.note(587, 0.1, 'triangle', 0.12, 1175); api.sfx.note(880, 0.14, 'sine', 0.08, 1320, 0.05); } else if (api.sfx.jump) api.sfx.jump();
        return true; }
      if (J0 && J0.kind === 'hop' && J0.dbl) return jumpSmash(J0);   /* v493 SM: a third press in a double jump is the SMASH */
      if (J0 || jumpBusy(false)) return false;   /* (no third jump) */
      jumpStart({}); JUMP.stats.hops++; return true;
    }
    /* ---------- v493 SM (the user): "With the double jump, the third tap will change the command to smash and the pet will smash
       down to the ground dealing big elemental damage, same as a strong attack." While the pet is up in a DOUBLE jump the button
       says SMASH (its glyph and label morph as at a device, in the pet's element colour). A third press (or Space): a beat's hang
       as it gathers itself, then straight down, fast, unsteered, safe from harm while it dives (as the Strong Slam's leap is).
       It lands where it is: a hop is steered like walking, so that is floor; if it is not, unstick() puts it back on open ground
       first, the game's own rule for anything that ends up over a drop. The blow is the Strong SLAM's landing (s_slam: ST.atk x
       the Strong's mult x 2.8, 2.6 tiles round, stun 0.6, knock-back 4, src 'strong') in the pet's own element; props in it break
       (the engine's areaHit, struck as hard as an Ultimate strikes them), pots too. Its feel: a squash, the element's shockwave
       rings (GPU waves, the 2D sprite without WebGL), a glow, sparks, dust and shards (fewer with lowFx), a small shake (none with
       reduced motion). No MP, no cooldown (the button has none); one per double jump; a Strong or the Ult pressed on the way
       down is cast on landing. Not riding, not in a vehicle, not where Jump is hidden; a device's offer still takes the press
       first (jumpPress) and the button shows the device then. me.jump = { kind: 'smash', t, dur, hang, z0, z, q } */
    const JSM = { hang: 0.07, rise: 0.14, r: 2.6, k: 2.8 / 3 };   /* v526 DB (the user 2026-12-15: "Make the damage from jumping attacks just 1/3 of what it's currently is, I feel that it can be spam and overpowered"): a third of the Strong Slam's blow (was its whole) */
    const smashLook = () => { const J = me.jump; if (!J || !(J.kind === 'smash' || (J.kind === 'hop' && J.dbl)) || me.ride || me.dead || vehOn()) return null; const S = JUMP.LOOK.smash, E = EL(AB.el); return { kind: 'smash', label: S.label, icon: S.icon, col: (E && E.color) || S.col, ready: true, key: 'smash' }; };   /* (v735: after it, while there is a moment, HIGH JUMP: highLook) */
    function jumpSmash(J0) {
      if (!J0 || J0.kind !== 'hop' || !J0.dbl || me.dead || g.won || me.ride || me.swIn || g.exitIn || vehOn() || !jumpShown()) return false;
      const z0 = Math.max(0.05, J0.z), fall = clamp(0.09 + 0.045 * (z0 + JSM.rise), 0.1, 0.2);
      me.jump = { kind: 'smash', t: 0, dur: JSM.hang + fall, hang: JSM.hang, z0, z: z0, z1: 0, h: 0, q: J0.q };
      if (WEAP) { try { WEAP.move('smash', { dur: JSM.hang + fall, hang: JSM.hang, S: lastRepS || ST.atk, el: KIT.normal.el }); } catch (e) {} }   /* v564 WP: the weapon in the pet's move */
      me.vx = me.vy = 0; g.movedOnce = true;
      sparks(me.x, me.y - z0 * 0.85, EL(AB.el).color, jLow() ? 3 : 8, 3);
      if (api.sfx.note) { api.sfx.note(660, 0.06, 'triangle', 0.1, 330); api.sfx.note(196, 0.16, 'sawtooth', 0.05, 82, 0.06); } if (api.sfx.whoosh) api.sfx.whoosh();
      return true;
    }
    function smashLand(J) {
      me.jump = null; me.z = 0;
      if (FR && FR.land(J)) return;   /* AF H4: over nothing: the fall rule, no blow */
      if (blocked(me.x, me.y, me.r, 0)) unstick(me);   /* (not floor under it: back onto open ground first) */
      const ab = KIT.strong, el = AB.el, E = EL(el), base = ST.atk * (ab ? ab.mult : 1), dmg = base * JSM.k * jumpK(), R = JSM.r, x = me.x, y = me.y, low = jLow(), rm = !!reduceMotion;
      const n = hitArea(x, y, R, dmg, { el, src: 'strong', stun: 0.6, kb: 4 });
      if (RES) RES.areaHit(x, y, R, 0, { el, src: 'ult', react: true });   /* (the props it lands among: struck as an Ultimate strikes them, so they break) */
      if (WEAP) { try { WEAP.land('smash', { x, y, r: R }); } catch (e) {} }   /* v564 WP: the weapon in the pet's move */
      g.jAtk = { kind: 'smash', t: g.t, x, y }; if (highOf()) g.hj = { t: g.t, n: 0, q: !!J.hq }; JUMP.stats.smashes++; JUMP.stats.lastSmash = { x, y, r: R, dmg, el, mult: ab ? ab.mult : 1, k: JSM.k, hits: n, t: g.t };
      g.jLand = 0.22; me.hopSq = 0.85;   /* (the landing's squash, deeper than a hop's; jumpTick lets it go) */
      ring(x, y + 0.04, 0.2, R, 0.42, E.color, 0.36); ring(x, y + 0.04, 0.45, R * 0.7, 0.26, '#FFFFFF', 0.14); if (!low) ring(x, y + 0.04, 0.4, R * 1.3, 0.62, E.color, 0.12);
      part({ kind: 'glow', x, y, vx: 0, vy: 0, life: 0.34, max: 0.34, size: R * 1.1, color: E.color }); part({ kind: 'glow', x, y, vx: 0, vy: 0, life: 0.12, max: 0.12, size: R * 0.35, color: E.core || '#FFFFFF' });
      sparks(x, y, E.color, low ? 8 : 20, R * 5); sparks(x, y, '#FFFFFF', low ? 3 : 9, R * 3.5);
      const nd = low ? 5 : 12; for (let i = 0; i < nd; i++) { const a = i / nd * 6.283 + Math.random() * 0.4, v = 2.4 + Math.random() * 2.2; part({ kind: 'smoke', x: x + Math.cos(a) * 0.3, y: y + 0.1 + Math.sin(a) * 0.15, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.45 - 0.2, life: 0.55, max: 0.55, size: 0.2 + Math.random() * 0.14, color: 'rgba(236,236,255,' }); }
      const ns = low ? 4 : 10; for (let i = 0; i < ns; i++) { const a = Math.random() * 6.283; part({ kind: 'shard', x, y, vx: Math.cos(a) * 4.5, vy: Math.sin(a) * 4.5 - 2, g: 10, life: 0.55, max: 0.55, size: 4, rot: a, vr: 10, color: i % 3 ? PB.top : E.color }); }
      light(x, y, R * 2.6, 0.45);
      if (!rm) { shake(7, 0.2); flash(0.07, E.color); }
      if (n) hitstop(0.04);
      api.sfx.crash(); if (api.sfx.note) api.sfx.note(110, 0.16, 'sine', 0.2, 55);
      if (J.q && !me.dead) { g.jLand = 0; me.hopSq = 0; if (J.q === 'ult') useUlt(); else useStrong(J.q); }
    }
    /* ---------- v526 DB: the DIVE BOMB. The user (2026-12-15): "I want a new combo attack, 2 jumps consecutively can also turn the
       dodge button into "dive bomb" and if press the pet will dive down and unleashed a devastating melee smash and spin of their
       respective element, damage is half of a strong attack, so stronger than a normal jump attack." While the pet is up in a
       DOUBLE jump the Dodge button says DIVE BOMB (in the pet's element colour, glowing). Pressed (or Shift): a beat's gather, then a
       steep dive forward and down, toward the way the stick points, else the nearest foe in reach, else the way it faces (at
       most 2.6 tiles, stopping short of any wall or drop), safe from harm on the way. It lands with a smash (2.2 tiles round,
       1.0 of the Strong Slam's base, stun, knock-back) and spins in its element (the whirl: 2 tiles round, four turns of 0.1),
       so a foe caught by all of it takes 1.4: half the Strong Slam's 2.8, above the jump SMASH's third (0.93). No MP, no
       cooldown; one per double jump. me.jump = { kind: 'dive', t, dur, hang, z0, z, x0, y0, x1, y1, q } */
    const JDV = { hang: 0.09, fall: 0.2, reach: 2.6, r: 2.2, k: 1.0, spinR: 2.0, spinK: 0.1, spinT: 0.45 };
    const diveOK = () => { const J = me.jump; return !!(J && J.kind === 'hop' && J.dbl && !me.dead && !g.won && !me.ride && !me.swIn && !g.exitIn && !vehOn() && jumpShown() && !g.trialLock); };
    function diveBomb(J0) {
      if (!diveOK()) return false;
      let dx = mxIn, dy = myIn, reach = JDV.reach;
      if (!dx && !dy) { const t = nearestMon(me.x, me.y, 4.5); if (t) { dx = t.x - me.x; dy = t.y - me.y; reach = Math.min(reach, Math.max(0, hyp(dx, dy) - 0.35)); } else { dx = me.face || 1; dy = 0; } }
      const d = hyp(dx, dy) || 1, ux = dx / d, uy = dy / d; let tx = me.x, ty = me.y;
      for (let s2 = 0.2; s2 <= reach + 1e-6; s2 += 0.2) { const px = me.x + ux * s2, py = me.y + uy * s2; if (blocked(px, py, me.r, 0)) break; tx = px; ty = py; }
      const z0 = Math.max(0.05, J0.z);
      me.jump = { kind: 'dive', t: 0, dur: JDV.hang + JDV.fall, hang: JDV.hang, z0, z: z0, z1: 0, h: 0, x0: me.x, y0: me.y, x1: tx, y1: ty, q: J0.q, ux, uy };
      if (WEAP) { try { WEAP.move('dive', { dur: JDV.hang + JDV.fall, hang: JDV.hang, ux, uy, S: (lastRepS || ST.atk) * diveK(), el: KIT.normal.el }); } catch (e) {} }   /* v564 WP: the weapon in the pet's move */
      if (Math.abs(ux) > 0.1) me.face = ux > 0 ? 1 : -1;
      me.vx = me.vy = 0; g.movedOnce = true; JUMP.stats.dives = (JUMP.stats.dives || 0) + 1; g.dvc = { step: 1, n: 3 + skyMax(), win: JCB.win, q: 0 };
      const E = EL(AB.el), JH = me.jump; if (hfx()) HFX.comet({ at: () => (me.jump === JH ? (JH.hp = [me.x, me.y, me.z || 0]) : JH.hp), life: JDV.hang + JDV.fall, from: JDV.hang * 0.7 / (JDV.hang + JDV.fall), lean: -ux * 0.9, s: 1, el: hfEl() }); else { sparks(me.x, me.y - z0 * 0.85, E.color, jLow() ? 4 : 10, 3.5); ring(me.x, me.y - z0 * 0.85, 0.1, 0.7, 0.18, E.color, 0.2); }
      if (api.sfx.note) { api.sfx.note(784, 0.05, 'triangle', 0.1, 392); api.sfx.note(147, 0.18, 'sawtooth', 0.06, 62, 0.05); } if (api.sfx.whoosh) api.sfx.whoosh();
      return true;
    }
    function diveTick(J, dt) {
      if (J.t < J.hang) { const k = J.t / J.hang; J.z = J.z0 + 0.18 * Math.sin(k * Math.PI / 2); me.hopSq = 0.38 * Math.sin(k * Math.PI / 2); me.hopLean = -0.35 * (J.ux >= 0 ? 1 : -1) * k; }
      else { const v = clamp((J.t - J.hang) / (J.dur - J.hang), 0, 1), e = v * v; me.x = lerp(J.x0, J.x1, e); me.y = lerp(J.y0, J.y1, e); J.z = (J.z0 + 0.18) * (1 - e); me.hopSq = -0.25 - 0.3 * v; me.hopLean = 0.9 * (J.ux >= 0 ? 1 : -1);
        if (!jLow() && Math.random() < 0.7 && !hfx()) { const E = EL(AB.el); part({ kind: 'spark', x: me.x, y: me.y - J.z * 0.85, vx: -J.ux * 3 + (Math.random() - 0.5) * 2, vy: -J.uy * 3 - 2.5, life: 0.28, max: 0.28, size: 3, color: E.color }); } }
      me.z = J.z; me.vx = me.vy = 0; if (J.t >= J.dur) diveLand(J);
    }
    function diveLand(J) {
      me.jump = null; me.z = 0; me.hopLean = 0; me.x = J.x1; me.y = J.y1;
      if (FR && FR.land(J)) { g.dvc = null; return; }   /* AF H4 */
      if (blocked(me.x, me.y, me.r, 0)) unstick(me);
      const ab = KIT.strong, el = AB.el, E = EL(el), base = ST.atk * (ab ? ab.mult : 1) * diveK(), dmg = base * JDV.k, R = JDV.r, x = me.x, y = me.y, low = jLow(), rm = !!reduceMotion;
      const n = hitArea(x, y, R, dmg, { el, src: 'strong', stun: 0.4, kb: 3.5 });
      if (RES) RES.areaHit(x, y, R, 0, { el, src: 'ult', react: true });
      if (WEAP) { try { WEAP.land('dive', { x, y, r: R }); } catch (e) {} }   /* v564 WP: the weapon in the pet's move */
      cspinStart(1);   /* v527 DC: then the wide side spin (was the whirl's flip) */
      g.jAtk = { kind: 'dive', t: g.t, x, y }; JUMP.stats.lastDive = { x, y, r: R, dmg, spin: base * JCB.s1.k, el, hits: n, t: g.t };
      g.jLand = 0.2; me.hopSq = 0.8;
      if (!(hfx() && HFX.slam({ x, y, r: R, s: 1, el: hfEl() }))) {   /* v703: drawn on the GPU (20b8); below, what there was */
      ring(x, y + 0.04, 0.2, R, 0.36, E.color, 0.4); ring(x, y + 0.04, 0.5, R * 0.75, 0.24, '#FFFFFF', 0.16); if (!low) ring(x, y + 0.04, 0.3, R * 1.35, 0.55, E.color, 0.14);
      part({ kind: 'glow', x, y, vx: 0, vy: 0, life: 0.4, max: 0.4, size: R * 1.2, color: E.color }); part({ kind: 'glow', x, y, vx: 0, vy: 0, life: 0.14, max: 0.14, size: R * 0.4, color: E.core || '#FFFFFF' });
      const ns = low ? 8 : 18; for (let i = 0; i < ns; i++) { const a = i / ns * 6.283, v = 5 + Math.random() * 2; part({ kind: 'spark', x: x + Math.cos(a) * 0.4, y: y + Math.sin(a) * 0.25, vx: Math.cos(a + 1.2) * v, vy: Math.sin(a + 1.2) * v * 0.6, life: 0.4, max: 0.4, size: 3, color: i % 2 ? E.color : '#FFFFFF' }); }   /* (a pinwheel thrown off as it starts to spin) */
      const nd = low ? 4 : 10; for (let i = 0; i < nd; i++) { const a = Math.random() * 6.283; part({ kind: 'shard', x, y, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4 - 2, g: 10, life: 0.5, max: 0.5, size: 4, rot: a, vr: 10, color: i % 3 ? PB.top : E.color }); } }
      light(x, y, R * 2.8, 0.5);
      if (!rm) { shake(8, 0.22); flash(0.08, E.color); }
      if (n) hitstop(0.05);
      api.sfx.crash(); if (api.sfx.note) { api.sfx.note(98, 0.2, 'sine', 0.22, 49); api.sfx.note(330, 0.3, 'triangle', 0.06, 660, 0.08); }
      if (J.q && !me.dead) { me.cspin = null; g.dvc = null; g.jLand = 0; me.hopSq = 0; if (J.q === 'ult') useUlt(); else useStrong(J.q); }
    }
    /* ---------- v527 DC: the DIVE BOMB COMBO. The user (2026-12-15): "When I said the pet should spin I mean it should do a wide side
       spin (like how it dodges), when press again it should be a double spin covering a wide area with proper attack animation and
       effect., and then if dive bomb is press a third time the pet will jump up and do a final smash attack. This is important attack
       combo as it's the main melee attack combo player can do regularly." So the dive's landing rolls into a SIDE SPIN (the dodge's
       roll, turned on the spot: one turn, 2.5 tiles round, a blade of its element sweeping round it, three hits of 0.1); Dodge (now
       DOUBLE SPIN) again within a beat: two turns over 0.8 s, 3.1 tiles round, two blades and a shock ring each turn (eight hits of 0.07), running free with the stick (v528); Dodge
       (now FINAL SMASH) a third time: a leap up, a somersault, and a slam (3 tiles round, 1.2 of the Strong Slam's base, stun,
       a big knock-back). A press during a move is kept for when it ends. The whole combo comes to about 3.0 of the Strong's base,
       near one Strong Slam, with no MP and no cooldown. me.cspin = { step, t, dur, turns, r, every, tick, dmg, el, dir }; g.dvc =
       { step (the last move begun), win (the beat left to press after it), q (a kept press) } */
    /* v693 SK: the user: the spins and the final smash stay as they always were, and SKYBREAKER is chained on top of them. So: DIVE and its side spin, DOUBLE SPIN, FINAL SMASH (whoever dives, whatever the rank), then what the rank of
       the one who dives has earned (skyMax: hers in her job, a pet's from its stage): III, IV: SLIDE and SLIDE BACK; V: SKYBREAKER too. One press each on the same button, kept as before (two at most, and 0.8 s to press after a move).
       D = the dive's whole budget on one foe (1.3 of the Strong's base): the slides 0.30 and 0.35 of it, the last smash 0.85.
       g.dvc = { step (the last move begun: 1 the dive's spin, 2 double spin, 3 final smash, 4 slide, 5 slide back, 6 skybreaker), n (the last one earned), win, q, at, u } */
    const JCB = { win: 0.8, s1: { turns: 1, dur: 0.42, r: 2.5, every: 0.14, k: 0.1, kb: 2 }, s2: { turns: 2, dur: 0.8, r: 3.1, every: 0.1, k: 0.07, kb: 3 }, fin: { rise: 1.7, up: 0.24, hang: 0.07, fall: 0.13, r: 3.0, k: 1.2, reach: 1.4 } }, SKY = { fin: { rise: 2.1, up: 0.36, hang: 0.07, fall: 0.20, r: 2.4, k: 0.85 * 1.3, reach: 1.2 }, lead: [0, 0.20, 0.27], len: 1.65, k: [0, 0.30 * 1.3, 0.35 * 1.3], w: 0.95 };
    const ownRank = () => (P.hero ? HERO.rank() : [1, 1, 1, 2, 3, 3, 4, 5][P.stage | 0] || 1) /* (a pet's: Junior II, Adept and Guardian III, Mythic IV, Celestial V) */, skyMax = () => { const r = ownRank(); return r >= 5 ? 3 : r >= 3 ? 2 : 0; };
    const comboOK = () => !!(g.dvc && g.dvc.step < g.dvc.n && !me.dead && !g.won && !me.ride && !me.swIn && !g.exitIn && !vehOn() && !g.trialLock && !me.dodge && !me.dash && !me.leap && (!me.jump || me.jump.kind === 'dive' || me.jump.kind === 'dfin' || me.jump.kind === 'high' || me.jump.kind === 'slide'));
    const comboBusy = () => !!(me.cspin || (me.jump && (me.jump.kind === 'dive' || me.jump.kind === 'dfin' || (me.jump.kind === 'slide' && !me.jump.hit))));
    function comboPress() { if (!comboOK()) return; if (comboBusy()) { g.dvc.q = Math.min(2, (g.dvc.q | 0) + 1); return; } comboNext(); }   /* (up to two presses kept) */
    function comboNext() { const D = g.dvc; if (!D) return; if (D.step === 1) cspinStart(2); else if (D.step === 2) finStart(); else if (D.step === 3) slideStart(1); else if (D.step === 4) slideStart(2); else if (D.step === 5) finStart(true); }
    function slideStart(step) {
      const el = AB.el, base = ST.atk * (KIT.strong ? KIT.strong.mult : 1) * diveK(), I = step === 1 ? (g.dvc.at = [me.x, me.y]) : g.dvc.at; g.dvc.step = 3 + step; g.dvc.win = JCB.win; let ux, uy;
      if (step === 1) { let dx = mxIn, dy = myIn; if (!dx && !dy) { const t = nearestMon(me.x, me.y, 3.4); if (t) { dx = t.x - me.x; dy = t.y - me.y; } } if (hyp(dx, dy) < 0.12) { dx = me.face || 1; dy = 0; } const d = hyp(dx, dy); ux = dx / d; uy = dy / d; } else { const sg = me.face < 0 ? 1 : -1, tx = I[0] - g.dvc.u[1] * 0.38 * sg, ty = I[1] + g.dvc.u[0] * 0.38 * sg, d = hyp(tx - me.x, ty - me.y); if (d < 0.3) { ux = -g.dvc.u[0]; uy = -g.dvc.u[1]; } else { ux = (tx - me.x) / d; uy = (ty - me.y) / d; } }
      g.dvc.u = [ux, uy]; let tx = me.x, ty = me.y; for (let s2 = 0.15; s2 <= SKY.len + 1e-6; s2 += 0.15) { const px = me.x + ux * s2, py = me.y + uy * s2; if (blocked(px, py, me.r, 0)) break; tx = px; ty = py; }
      const lead = SKY.lead[step]; me.jump = { kind: 'slide', step, t: 0, lead, dur: lead + 0.16, x0: me.x, y0: me.y, x1: tx, y1: ty, ux, uy, z: 0, z0: 0, z1: 0, h: 0, hit: false, dmg: base * SKY.k[step], el, q: null }; me.vx = me.vy = 0; me.z = 0; g.jLand = 0; g.movedOnce = true; if (Math.abs(ux) > 0.1) me.face = ux > 0 ? 1 : -1;
      JUMP.stats.slides = (JUMP.stats.slides || 0) + 1; if (hfx()) HFX.dash({ step, x0: me.x, y0: me.y, x1: tx + ux * 0.5, y1: ty + uy * 0.5, wait: 0.03, el: hfEl() }); if (HEROD) HEROD.sky2(step === 1 ? 'one' : 'two', { x0: me.x, y0: me.y, x1: tx + ux * 0.5, y1: ty + uy * 0.5, a: Math.atan2(uy, ux), e8: e8Of(el), hero: !!P.hero }); else { if (!hfx()) { ring(me.x, me.y, 0.1, 1.2, 0.2, EL(el).color, 0.2); sparks(me.x, me.y, EL(el).color, 8, 5); } api.sfx.whoosh(); }
    }
    function slideTick(J, dt) {
      const u = clamp(J.t / J.lead, 0, 1), e = 1 - (1 - u) * (1 - u), dir = J.ux >= 0 ? 1 : -1; me.x = lerp(J.x0, J.x1, e); me.y = lerp(J.y0, J.y1, e); me.vx = me.vy = 0; me.z = 0; const k = Math.sin(Math.min(1, J.t / J.dur) * Math.PI);
      me.hopSq = J.step === 1 ? 0.75 * k : 0.55 * k * (u < 0.5 ? 1 : -0.7); me.hopLean = dir * (J.step === 1 ? 0.42 : u < 0.45 ? 0.30 : -0.50) * k;
      if (!J.hit && J.t >= J.lead) { J.hit = true; const X1 = J.x1 + J.ux * 0.45, Y1 = J.y1 + J.uy * 0.45, lx = X1 - J.x0, ly = Y1 - J.y0, l2 = lx * lx + ly * ly || 1; let n = 0; for (const m of mons.slice()) { if (m.dead || m.falling || (m.under && !m.fobj)) continue; const v = clamp(((m.x - J.x0) * lx + (m.y - J.y0) * ly) / l2, 0, 1), px = J.x0 + lx * v, py = J.y0 + ly * v; if (hyp(m.x - px, m.y - py) > SKY.w + m.r || !los(px, py, m.x, m.y)) continue; if (hitMon(m, J.dmg, { el: J.el, src: 'strong', kb: 1.5 })) n++; } hitPots(X1, Y1, 0.9); if (RES) RES.arcHit(J.x0, J.y0, SKY.len + 0.5, Math.atan2(J.uy, J.ux), 0.6, J.el, 1); JUMP.stats.lastSlide = { step: J.step, dmg: J.dmg, hits: n, t: g.t }; if (n) hitstop(0.03); if (!reduceMotion) shake(4, 0.10); }
      if (J.t >= J.dur) { me.jump = null; me.hopSq = 0; me.hopLean = 0; if (J.q && !me.dead) { g.dvc = null; if (J.q === 'ult') useUlt(); else useStrong(J.q); } }
    }
    function comboTick(dt) {
      if (me.cspin) { const C = me.cspin, E = EL(C.el), low = jLow(); C.t += dt; C.tick -= dt;
        if (C.tick <= 0 && C.t < C.dur) { C.tick = C.every; hitArea(me.x, me.y, C.r, C.dmg, { el: C.el, src: 'strong', kb: C.kb });
          const ns = hfx() ? 0 : low ? 3 : 7; for (let i = 0; i < ns; i++) { const aa = C.a0 + C.dir * C.t / C.dur * C.turns * 6.283 + i * 0.35 * C.dir, rr = C.r * (0.55 + 0.4 * Math.random()); part({ kind: 'spark', x: me.x + Math.cos(aa) * rr, y: me.y + Math.sin(aa) * rr, vx: -Math.sin(aa) * 8 * C.dir, vy: Math.cos(aa) * 8 * C.dir, life: 0.26, max: 0.26, size: 2.8, color: i % 3 ? E.color : '#FFFFFF' }); } }
        const turnT = C.dur / C.turns; if (Math.floor(C.t / turnT) !== C.lap) { C.lap = Math.floor(C.t / turnT); if (C.t < C.dur) { if (!hfx()) ring(me.x, me.y + 0.04, 0.3, C.r, C.step === 2 ? 0.3 : 0.24, E.color, C.step === 2 ? 0.34 : 0.24); if (RES) RES.areaHit(me.x, me.y, C.r, 0, { el: C.el, src: 'strong', react: true }); if (api.sfx.whoosh) api.sfx.whoosh(); } }
        /* v686: (its after-images are laid behind it by drawPet, spinShades: twelve see-through pets piled on the real one made one smear of it) */
        if (C.t >= C.dur) me.cspin = null; }
      const D = g.dvc; if (!D) return;
      if (me.dead || g.won || me.swIn || me.ride || g.exitIn) { g.dvc = null; me.cspin = null; return; }
      if (comboBusy()) return;
      if (D.q > 0 && D.step < D.n) { D.q--; comboNext(); return; }
      if ((D.win -= dt) <= 0) g.dvc = null;
    }
    function cspinStart(step) {
      const S = step === 1 ? JCB.s1 : JCB.s2, el = AB.el, E = EL(el), base = ST.atk * (KIT.strong ? KIT.strong.mult : 1) * diveK();
      let dir = me.face < 0 ? -1 : 1; if (mxIn) dir = mxIn < 0 ? -1 : 1;
      me.cspin = { step, t: 0, dur: S.dur, turns: S.turns, r: S.r, every: S.every, tick: 0.02, dmg: base * S.k, kb: S.kb, el, dir, a0: Math.random() * 6.283, lap: -1 };
      g.dvc = { step, n: 3 + skyMax(), win: JCB.win, q: g.dvc ? g.dvc.q | 0 : 0 }; me.spin = null; g.movedOnce = true;   /* (a press made during the dive is kept for the double spin) */
      JUMP.stats.lastSpin = { step, r: S.r, dmg: base * S.k, t: g.t };
      if (WEAP) { try { WEAP.move('spin', { step, dur: S.dur, turns: S.turns, r: S.r, dir, S: (lastRepS || ST.atk) * diveK(), el: KIT.normal.el }); } catch (e) {} }   /* v564 WP: the weapon in the pet's move */
      const CS = me.cspin, hf = hfx() && HFX.spin({ step, live: () => me.cspin === CS, at: () => [me.x, me.y], life: S.dur, turns: S.turns, r: S.r, dir, a0: CS.a0, el: hfEl() });
      if (step === 2) { if (!hf) { ring(me.x, me.y + 0.04, 0.4, S.r * 1.1, 0.4, E.color, 0.3); part({ kind: 'glow', x: me.x, y: me.y, vx: 0, vy: 0, life: 0.3, max: 0.3, size: S.r, color: E.color }); } if (!reduceMotion) shake(4, 0.12);
        if (api.sfx.note) { api.sfx.note(523, 0.08, 'triangle', 0.09, 784); api.sfx.note(196, 0.2, 'sawtooth', 0.05, 98, 0.04); } }
    }
    function finStart(sky) {
      const F = sky ? SKY.fin : JCB.fin; me.cspin = null; let dx = mxIn, dy = myIn, reach = F.reach;
      if (!dx && !dy) { const t = nearestMon(me.x, me.y, 4); if (t) { dx = t.x - me.x; dy = t.y - me.y; reach = Math.min(reach, Math.max(0, hyp(dx, dy) - 0.3)); } else { dx = me.face || 1; dy = 0; reach = 0.6; } }
      const d = hyp(dx, dy) || 1, ux = dx / d, uy = dy / d; let tx = me.x, ty = me.y;
      for (let s2 = 0.2; s2 <= reach + 1e-6; s2 += 0.2) { const px = me.x + ux * s2, py = me.y + uy * s2; if (blocked(px, py, me.r, 0)) break; tx = px; ty = py; }
      me.jump = { kind: 'dfin', sky: !!sky, t: 0, up: F.up, hang: F.hang, dur: F.up + F.hang + F.fall, z0: 0, z: 0, z1: 0, h: 0, x0: me.x, y0: me.y, x1: tx, y1: ty, ux, uy, dir: ux < 0 ? -1 : 1, q: null };
      if (Math.abs(ux) > 0.1) me.face = ux > 0 ? 1 : -1;
      Object.assign(g.dvc, { step: sky ? 6 : 3, win: JCB.win }); me.vx = me.vy = 0; me.hopLean = 0; me.hopSq = 0;
      if (WEAP) { try { WEAP.move('fin', { up: F.up, hang: F.hang, dur: F.up + F.hang + F.fall, ux, uy, S: (lastRepS || ST.atk) * diveK(), el: KIT.normal.el }); } catch (e) {} }   /* v564 WP: the weapon in the pet's move */
      { const JF = me.jump, fd = F.up + F.hang + F.fall, u0 = F.up + F.hang, s0 = sky ? 1.35 : 1.1, at = () => (me.jump === JF ? (JF.hp = [me.x, me.y, me.z || 0]) : JF.hp || [JF.x1, JF.y1, 0]); if (hfx()) { HFX.rise({ x: me.x, y: me.y, at, to: () => [JF.x1, JF.y1], life: u0, s: s0, el: hfEl() }); HFX.comet({ at, life: fd, from: u0 / fd, lean: -ux * 0.6, s: sky ? 1.5 : 1.2, el: hfEl() }); } }
      if (HEROD && sky) { HEROD.sky2('up', { x: me.x, y: me.y, dur: F.up + F.hang + F.fall, e8: e8Of(AB.el), hero: !!P.hero, at: () => [me.x, me.y, me.z || 0] }); return; }
      const E = EL(AB.el); if (!hfx()) { ring(me.x, me.y + 0.04, 0.2, 1.2, 0.2, E.color, 0.2); sparks(me.x, me.y, E.color, jLow() ? 4 : 10, 4); }
      if (api.sfx.note) { api.sfx.note(392, 0.06, 'triangle', 0.1, 784); api.sfx.note(587, 0.1, 'triangle', 0.08, 1175, 0.06); } if (api.sfx.whoosh) api.sfx.whoosh();
    }
    function finTick(J, dt) {
      const F = J.sky ? SKY.fin : JCB.fin;
      if (J.t < J.up) { const k = J.t / J.up; J.z = F.rise * Math.sin(k * Math.PI / 2); me.hopSq = -0.3 * (1 - k); me.x = lerp(J.x0, J.x1, k * 0.35); me.y = lerp(J.y0, J.y1, k * 0.35); }
      else if (J.t < J.up + J.hang) { J.z = F.rise; me.hopSq = 0.35; }
      else { const v = clamp((J.t - J.up - J.hang) / F.fall, 0, 1), e = v * v; J.z = F.rise * (1 - e); me.x = lerp(J.x0, J.x1, 0.35 + 0.65 * e); me.y = lerp(J.y0, J.y1, 0.35 + 0.65 * e); me.hopSq = -0.3 - 0.3 * v;
        if (!jLow() && !hfx()) { const E = EL(AB.el); part({ kind: 'spark', x: me.x + (Math.random() - 0.5) * 0.4, y: me.y - J.z * 0.85, vx: (Math.random() - 0.5) * 2, vy: -3, life: 0.25, max: 0.25, size: 3, color: E.color }); } }
      me.hopLean = 0; me.z = J.z; me.vx = me.vy = 0; if (J.t >= J.dur) finLand(J);
    }
    function finLand(J) {
      me.jump = null; me.z = 0; me.x = J.x1; me.y = J.y1; if (J.sky || !g.dvc || g.dvc.step >= g.dvc.n) g.dvc = null;
      if (FR && FR.land(J)) { g.dvc = null; return; }   /* AF H4 */
      if (blocked(me.x, me.y, me.r, 0)) unstick(me);
      const F = J.sky ? SKY.fin : JCB.fin, el = AB.el, E = EL(el), base = ST.atk * (KIT.strong ? KIT.strong.mult : 1) * diveK(), dmg = base * F.k, R = F.r, x = me.x, y = me.y, low = jLow(), rm = !!reduceMotion;
      const n = hitArea(x, y, R, dmg, { el, src: 'strong', stun: 0.6, kb: 5 });
      if (RES) RES.areaHit(x, y, R, 0, { el, src: 'ult', react: true });
      if (WEAP) { try { WEAP.land('fin', { x, y, r: R }); } catch (e) {} }   /* v564 WP: the weapon in the pet's move */
      g.jAtk = { kind: 'fin', t: g.t, x, y }; JUMP.stats.lastFin = { x, y, r: R, dmg, el, hits: n, t: g.t };
      g.jLand = 0.22; me.hopSq = 0.95;
      const hf = hfx() && HFX.slam({ x, y, r: J.sky ? R * 1.25 : R, s: J.sky ? 1.9 : 1.4, el: hfEl() });
      if (HEROD && J.sky) { HEROD.sky2('smash', { x, y, r: R, e8: e8Of(el), hero: !!P.hero }); if (J.q && !me.dead) { g.dvc = null; g.jLand = 0; me.hopSq = 0; if (J.q === 'ult') useUlt(); else useStrong(J.q); } return; }
      if (!hf) {
      ring(x, y + 0.04, 0.2, R, 0.42, E.color, 0.5); ring(x, y + 0.04, 0.5, R * 0.7, 0.26, '#FFFFFF', 0.2); ring(x, y + 0.04, 0.3, R * 1.5, 0.7, E.color, 0.16); if (!low) ring(x, y + 0.04, 0.2, R * 1.9, 0.9, E.color, 0.08);
      part({ kind: 'glow', x, y, vx: 0, vy: 0, life: 0.5, max: 0.5, size: R * 1.3, color: E.color }); part({ kind: 'glow', x, y, vx: 0, vy: 0, life: 0.16, max: 0.16, size: R * 0.5, color: E.core || '#FFFFFF' });
      const ns = low ? 10 : 24; for (let i = 0; i < ns; i++) { const a = i / ns * 6.283, v = 6 + Math.random() * 3; part({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.65, life: 0.45, max: 0.45, size: 3.4, color: i % 2 ? E.color : '#FFFFFF' }); }
      const nd = low ? 5 : 14; for (let i = 0; i < nd; i++) { const a = Math.random() * 6.283, v = 3 + Math.random() * 3; part({ kind: 'shard', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, g: 11, life: 0.6, max: 0.6, size: 4.5, rot: a, vr: 12, color: i % 3 ? PB.top : E.color }); } }
      light(x, y, R * 3, 0.6);
      if (!rm) { shake(11, 0.28); flash(0.1, E.color); }
      if (n) hitstop(0.07);
      api.sfx.crash(); if (api.sfx.note) { api.sfx.note(73, 0.3, 'sine', 0.26, 37); api.sfx.note(220, 0.35, 'sawtooth', 0.05, 110, 0.05); api.sfx.note(660, 0.3, 'triangle', 0.05, 1320, 0.1); }
      if (J.q && !me.dead) { g.dvc = null; g.jLand = 0; me.hopSq = 0; if (J.q === 'ult') useUlt(); else useStrong(J.q); }
    }
    /* ---------- v735 HJ: HIGH JUMP (the user, 2027-01-01, of the Dragoon's passive: "With dragoon's passive ability equiped, there will be an additional jumping attack folllow up after call "High Jump" where the pet/hero double jump high
       in the air and plunge down with their weapon, the effect will be according to the element, we can reuse the diving attack explosion ... the damage is the same that of a strong attack but costing 25mp per jump attack. ... upon reaching
       level 5 ascension ... "Super High Jump", where a second high jump attack will be performed free of charge, the pet/hero will jump up even higher ... creating a bigger aoe and damage ... 1.5x of a strong attack").
       Whoever is played, hero or pet, while the passive works (31yj1 HERO_JOBS.high: 1, at rank V 2). After the jump attack (hop, double jump, SMASH) the Jump button says HIGH JUMP for a moment (HJ.win; a press during the smash's fall is kept):
       up, a turn at the top, straight down on the thick of the foes near, or where the stick leads; the landing locks before the fall, always floor one could have walked to. Safe on the way, as in the other dives. At V the second one follows by itself.
       Strong: a pet's Strong Slam (2.8 of its base), a hero's strong attack (1.5 P: 31y4 K / IV). me.jump = { kind: 'high', n: 1 | 2, t, up, hang, dur, x0, y0, x1, y1, z, q }; g.hj = { t (the smash's landing), n (done) }; g.jAtk: the last jump attack's landing ---------- */
    const HJ = { mp: 25, win: 1.1, k: 2.8, kHero: 1.5 * 2.8 / 0.42, one: { rise: 3.3, up: 0.34, hang: 0.13, fall: 0.17, r: 4.4, k: 1, reach: 3.2, s: 2.0 }, two: { rise: 4.9, up: 0.42, hang: 0.17, fall: 0.19, r: 6.0, k: 1.5, reach: 3.6, s: 2.7 }, two2: 0.14, share: [0.55, 0.45] /* ("Double the hits and aoe for everything": the dive's 2.2 tiles twice over, and two blows, the point and its wave; the whole as asked: one strong attack, 1.5 of it) */ };
    const highOf = () => (HEROD && typeof HERO_JOBS !== 'undefined' && HERO_JOBS && HERO_JOBS.high ? HERO_JOBS.high() : 0), jumpK = () => (HEROD && typeof HERO_JOBS !== 'undefined' && HERO_JOBS ? HERO_JOBS.mod('jump') : 1);
    const highMay = () => !me.dead && !g.won && !me.ride && !me.swIn && !g.exitIn && !vehOn() && jumpShown() && !me.dodge && !me.dash && !me.leap && !me.cspin && !me.spin && !me.beam && !(me.castT > 0) && !(HEROD && HEROD.staged) && !(g.cineT > 0) && !(AN && AN.S.cine), highOpen = () => !!(g.hj && !me.jump && g.t - g.hj.t < HJ.win && highOf() && highMay());
    function highLook() { const S0 = me.jump && me.jump.kind === 'smash' && highOf(), J = me.jump && me.jump.kind === 'high' ? me.jump : null; if (!S0 && !J && !highOpen()) return null; const sup = J ? J.n === 2 : false, L = JUMP.LOOK[sup ? 'high2' : 'high'], E = EL(AB.el); return { kind: 'high', label: L.label, icon: L.icon, col: (E && E.color) || L.col, mp: J ? 0 : HJ.mp, ready: !!J || me.mp >= HJ.mp, key: sup ? 'high2' : 'high' }; }
    function highPress() { const J = me.jump; if (J && J.kind === 'smash' && highOf()) { J.hq = true; return true; } if (J && J.kind === 'high') return true; if (!highOpen()) return false; if (me.mp < HJ.mp) { g.hj = null; text(me.x, me.y - 1.1, 'Not enough MP', '#7FB6FF', 13); api.sfx.wrong(); return true; } me.mp -= HJ.mp; highStart(1); return true; }
    /* as far towards (tx, ty) as there is floor to walk on */ function highTo(x0, y0, tx, ty, reach) { const d = hyp(tx - x0, ty - y0) || 1, L = Math.min(d, reach), ux = (tx - x0) / d, uy = (ty - y0) / d; let X = x0, Y = y0; for (let q = 0.2; q <= L + 1e-6; q += 0.2) { const px = x0 + ux * q, py = y0 + uy * q; if (blocked(px, py, me.r, 0)) break; X = px; Y = py; } return [X, Y]; }
    function highAim(F) { let b = null, bn = 0; for (const m of mons) { if (m.dead || m.falling || m.under || hyp(m.x - me.x, m.y - me.y) > F.reach + F.r * 0.6 || !los(me.x, me.y, m.x, m.y)) continue; let n = 0; for (const o of mons) if (!o.dead && !o.falling && !o.under && hyp(o.x - m.x, o.y - m.y) < F.r * 0.8) n++; n -= hyp(m.x - me.x, m.y - me.y) * 0.15; if (!b || n > bn) { b = m; bn = n; } } return b; }
    function highStart(n) {
      const F = n === 2 ? HJ.two : HJ.one, t = mxIn || myIn ? null : highAim(F), A = t ? [t.x, t.y] : mxIn || myIn ? [me.x + mxIn * F.reach * 0.6, me.y + myIn * F.reach * 0.6] : [me.x, me.y], [tx, ty] = highTo(me.x, me.y, A[0], A[1], F.reach), E = EL(AB.el), dir = tx < me.x - 0.05 ? -1 : tx > me.x + 0.05 ? 1 : me.face || 1;
      const J = me.jump = { kind: 'high', n, t: 0, up: F.up, hang: F.hang, dur: F.up + F.hang + F.fall, z: 0, z0: 0, z1: 0, h: 0, x0: me.x, y0: me.y, x1: tx, y1: ty, dir, q: null }; me.face = dir; me.vx = me.vy = 0; me.hopLean = me.hopSq = 0; g.jLand = 0; g.movedOnce = true; if (g.hj) g.hj.n = n; else g.hj = { t: g.t, n }; g.hj.t = -9;
      JUMP.stats.highs = (JUMP.stats.highs || 0) + 1; if (WEAP) { try { WEAP.move('fin', { up: F.up, hang: F.hang, dur: J.dur, ux: dir, uy: 0, S: 0, el: KIT.normal.el }); } catch (e) {} }
      const at = () => (me.jump === J ? (J.hp = [me.x, me.y, me.z || 0]) : J.hp || [J.x1, J.y1, 0]), u0 = (F.up + F.hang) / J.dur; if (hfx()) { HFX.rise({ x: me.x, y: me.y, at, to: () => [J.x1, J.y1], life: F.up + F.hang, s: F.s * 0.85, el: hfEl() }); HFX.comet({ at, life: J.dur, from: u0, lean: 0, s: F.s * 0.9, el: hfEl() }); } else { ring(me.x, me.y + 0.04, 0.2, 1.6 * F.s * 0.6, 0.26, E.color, 0.3); sparks(me.x, me.y, E.color, jLow() ? 5 : 14, 6); }
      jumpPuff(1.3, true); if (!reduceMotion) shake(n === 2 ? 5 : 3, 0.1); g.zoomP = n === 2 ? 0.86 : 0.92; g.zoomT = J.dur + 0.1;
      if (api.sfx.whoosh) api.sfx.whoosh(); if (api.sfx.note) { const k = n === 2 ? 1.335 : 1; api.sfx.note(294 * k, 0.16, 'triangle', 0.14, 1175 * k); api.sfx.note(587 * k, 0.24, 'sine', 0.09, 1760 * k, 0.08); } text(me.x, me.y - 1.7, n === 2 ? 'Super High Jump' : 'High Jump', E.color, 13);
    }
    function highTick(J, dt) {
      const F = J.n === 2 ? HJ.two : HJ.one; J.ph = J.t < J.up ? 'up' : J.t < J.up + J.hang ? 'hang' : 'fall';
      if (J.ph !== 'fall' && (mxIn || myIn)) { const d = hyp(mxIn, myIn) || 1, [X, Y] = highTo(J.x0, J.y0, J.x1 + mxIn / d * dt * 7, J.y1 + myIn / d * dt * 7, F.reach); J.x1 = X; J.y1 = Y; }   /* (the stick leads the landing until the fall) */
      if (J.ph === 'up') { const k = J.t / J.up, e = 1 - (1 - k) * (1 - k) * (1 - k); J.z = F.rise * e; J.u = k; me.hopSq = -0.5 * (1 - k); const q = 0.75 * k * k; me.x = lerp(J.x0, J.x1, q); me.y = lerp(J.y0, J.y1, q); J.xa = me.x; J.ya = me.y; }
      else if (J.ph === 'hang') { const k = (J.t - J.up) / J.hang; J.u = k; J.z = F.rise * (1 + 0.02 * Math.sin(k * Math.PI)); me.hopSq = 0.30 * k; me.x = lerp(J.xa, J.x1, k); me.y = lerp(J.ya, J.y1, k); }
      else { const v = clamp((J.t - J.up - J.hang) / F.fall, 0, 1); J.u = v; J.z = F.rise * (1 - v * v); me.x = J.x1; me.y = J.y1; me.hopSq = -0.35 - 0.3 * v; }
      me.hopLean = 0; me.z = J.z; me.vx = me.vy = 0; if (J.t >= J.dur) highLand(J);
    }
    function highLand(J) {
      me.jump = null; me.z = 0; me.x = J.x1; me.y = J.y1; if (FR && FR.land(J)) { g.hj = null; return; } if (blocked(me.x, me.y, me.r, 0)) unstick(me);
      const F = J.n === 2 ? HJ.two : HJ.one, el = AB.el, E = EL(el), base = ST.atk * (KIT.strong ? KIT.strong.mult : 1), dmg = base * (P.hero ? HJ.kHero * (HERO.def().power || 1) /* (the user: "1.5x damage for dragoon") */ : HJ.k) * F.k, R = F.r, x = me.x, y = me.y, low = jLow(), rm = !!reduceMotion;
      const n = hitArea(x, y, R, dmg * HJ.share[0], { el, src: 'strong', stun: 0.6 }); g.hjw = { s: HJ.two2, x, y, r: R, dmg: dmg * HJ.share[1], el, kb: J.n === 2 ? 6 : 4.5, c: E.color }; if (RES) RES.areaHit(x, y, R, 0, { el, src: 'ult', react: true }); if (WEAP) { try { WEAP.land('fin', { x, y, r: R }); } catch (e) {} }
      g.jAtk = { kind: 'high', t: g.t, x, y }; JUMP.stats.lastHigh = { n: J.n, x, y, r: R, dmg, base, el, hits: n, t: g.t }; g.jLand = 0.24; me.hopSq = 1;
      if (!(hfx() && HFX.slam({ x, y, r: R * (hfEl() === 'ice' ? 0.66 : 0.92) /* (the ice stands up in great blocks: at the full breadth they hid the field) */, s: hfEl() === 'ice' ? F.s * 0.8 : F.s, el: hfEl() }))) { ring(x, y + 0.04, 0.2, R, 0.42, E.color, 0.5); ring(x, y + 0.04, 0.5, R * 0.7, 0.26, '#FFFFFF', 0.2); if (!low) ring(x, y + 0.04, 0.3, R * 1.5, 0.7, E.color, 0.16); part({ kind: 'glow', x, y, vx: 0, vy: 0, life: 0.5, max: 0.5, size: R * 1.3, color: E.color }); sparks(x, y, E.color, low ? 10 : 26, R * 5); }
      light(x, y, R * 3, 0.6); if (!rm) { shake(J.n === 2 ? 15 : 11, J.n === 2 ? 0.34 : 0.26); flash(J.n === 2 ? 0.14 : 0.1, E.color); } if (n) hitstop(J.n === 2 ? 0.09 : 0.06);
      api.sfx.crash(); if (api.sfx.note) { api.sfx.note(J.n === 2 ? 58 : 73, 0.34, 'sine', 0.28, 34); api.sfx.note(220, 0.35, 'sawtooth', 0.05, 90, 0.04); }
      if (J.n === 1 && highOf() >= 2 && !J.q && highMay()) { g.hj = { t: g.t, n: 1, go: 0.13 }; return; } g.hj = null;
      if (J.q && !me.dead) { g.jLand = 0; me.hopSq = 0; if (J.q === 'ult') useUlt(); else useStrong(J.q); }
    }
    function highWait(dt) { const V2 = g.hjw; if (V2 && (V2.s -= dt) <= 0) { g.hjw = null; if (hitArea(V2.x, V2.y, V2.r, V2.dmg, { el: V2.el, src: 'strong', kb: V2.kb })) hitstop(0.03); JUMP.stats.lastHigh.wave = g.t; if (!reduceMotion) shake(6, 0.14); if (api.sfx.note) api.sfx.note(98, 0.24, 'sine', 0.16, 44); } const Q = g.hj; if (!Q || me.jump) return; if (Q.go != null) { if (!highMay()) { g.hj = null; return; } if ((Q.go -= dt) <= 0) highStart(2); return; } if (Q.q) { Q.q = false; highPress(); return; } if (g.t - Q.t > HJ.win) g.hj = null; }
    /* the boarding leap (JUMP.leap): from where the pet is (mid-hop too) onto (x, y), ending at height o.z1; o.done() on touch-down */
    function jumpLeap(x, y, o) {
      if (jumpBusy(true) || !(x === x && y === y)) return false;
      const z0 = me.jump ? me.jump.z : 0;
      jumpStart({ kind: 'leap', dur: o.dur || 0.34, h: o.h == null ? 1.2 : o.h, z0, z1: o.z1 || 0, x0: me.x, y0: me.y, x1: x, y1: y, done: o.done });
      if (Math.abs(x - me.x) > 0.05) me.face = x > me.x ? 1 : -1;
      JUMP.stats.leaps++; return true;
    }
    /* the button or Space: a device's action while one is offered, else a hop */
    function jumpPress() { if (me.dead || g.won) return; if (JUMP.ctx()) { JUMP.press(); return; } if (highPress()) return; jumpHop(); }
    function jumpTick(dt) {
      highWait(dt); const J = me.jump;
      if (!J) { if (g.jLand > 0) { g.jLand = me.castT > 0 || me.hopDX || me.hopLean || (me.z || 0) > 0.01 ? 0 : Math.max(0, g.jLand - dt); me.hopSq = g.jLand > 0 ? 0.55 * Math.pow(g.jLand / 0.16, 1.4) : 0; } return; }   /* (the landing's squash; let go at once if a cast or a move takes the pet) */
      if (me.ride || me.swIn || me.dead || g.won || g.exitIn) { me.jump = null; me.hopSq = 0; g.jLand = 0; if (!me.ride && !me.swIn) me.z = 0; return; }   /* (something else took the pet: let go) */
      J.t += dt; const u = clamp(J.t / J.dur, 0, 1);
      if (J.kind === 'dive') { diveTick(J, dt); return; }   /* v526 DB */
      if (J.kind === 'dfin') { finTick(J, dt); return; }   /* v527 DC */
      if (J.kind === 'high') { highTick(J, dt); return; }   /* v735 HJ */
      if (J.kind === 'slide') { slideTick(J, dt); return; }   /* v692 SK */
      if (J.kind === 'job') { if (!HEROD || !HEROD.change || HEROD.change.tick(J, dt)) { me.jump = null; me.z = 0; me.hopSq = 0; if (FR && FR.land(J)) return; g.jLand = 0.10; jumpPuff(0.8, false); if (J.q && !me.dead) { g.jLand = 0; if (J.q === 'ult') useUlt(); else useStrong(J.q); } } return; }   /* v723 (31yj5): another job, in the air; a skill pressed meanwhile is cast as she lands */
      if (J.kind === 'smash') {   /* v493 SM: the hang (up a touch, gathered), then the dive (falling faster and faster, stretched) */
        const zt = J.z0 + JSM.rise; if (J.t < J.hang) { const k = J.t / J.hang; J.z = J.z0 + JSM.rise * Math.sin(k * Math.PI / 2); me.hopSq = 0.34 * Math.sin(k * Math.PI / 2); }
        else { const v = clamp((J.t - J.hang) / (J.dur - J.hang), 0, 1); J.z = zt * (1 - v * v); me.hopSq = -0.2 - 0.32 * v; }
        me.z = J.z; me.vx = me.vy = 0; if (J.t >= J.dur) smashLand(J); return; }
      if (J.kind === 'leap') { me.x = lerp(J.x0, J.x1, u); me.y = lerp(J.y0, J.y1, u); me.vx = me.vy = 0; }
      J.z = J.z0 + (J.z1 - J.z0) * u + J.h * 4 * u * (1 - u); me.z = J.z;
      if (FR && J.kind === 'hop') FR.air(J, u);   /* AF H4: the ground under a hop changes height (a shelf, a drop): the arc is kept in absolute height (J.z0, J.z, me.z rebased) */
      me.hopSq = J.dbl ? (u < 0.45 ? lerp(-0.36, 0, u / 0.45) : u < 0.88 ? lerp(0, -0.16, (u - 0.45) / 0.43) : lerp(-0.16, 0, (u - 0.88) / 0.12)) /* v491 JB: a double jump starts stretched */ : u < 0.1 ? lerp(0.42, -0.3, u / 0.1) : u < 0.5 ? lerp(-0.3, 0, (u - 0.1) / 0.4) : u < 0.88 ? lerp(0, -0.14, (u - 0.5) / 0.38) : lerp(-0.14, 0, (u - 0.88) / 0.12);
      if (u < 1) return;
      me.jump = null; me.z = J.z1; me.hopSq = 0;
      if (J.kind === 'leap') { me.x = J.x1; me.y = J.y1; if (J.done) { try { J.done(); } catch (e) { if (typeof console !== 'undefined') console.warn('JUMP leap done', e); } } if (me.ride || J.z1 > 0) return; }
      if (FR && FR.land(J)) return;   /* AF H4: touch-down: stand, drop onto a lower walkway, or the fall rule (true: the forest has the pet) */
      g.jLand = 0.16; me.hopSq = 0.55; jumpPuff(1, true); if (api.sfx.note) api.sfx.note(170, 0.07, 'sine', 0.16, 110);
      if (J.q && !me.dead) { g.jLand = 0; me.hopSq = 0; if (J.q === 'ult') useUlt(); else useStrong(J.q); }
    }
    const jLive = { me, air: jumpAir, leap: jumpLeap }; JUMP.live = jLive; JUMP.reset();   /* (and again by update(): the game that runs is the one bound, whatever was made or dropped since) */

    /* ---------- pet projectiles ---------- */
    function shot(o) {
      const b = Object.assign({ x: me.x, y: me.y - OY, vx: 0, vy: 0, r: 0.14, dmg: 1, life: 1.4, t: 0, pierce: 0, hits: null, style: 'bolt', el: AB.el, src: 'normal' }, o);
      if (TW === 'pierce' && b.src === 'normal') b.pierce += 1;
      if (g.pw.bounce && !b.bounce && !b.boom) b.bounce = 1 + g.pw.bounce;
      if (g.pw.homing && !b.home && !b.boom) b.home = 2.5 + 2 * g.pw.homing;
      if (b.pierce || b.boom || b.multi) b.hits = new Map(); if (PSN && b.src === 'normal') b.nid = PSN;
      shots.push(b);
      return b;
    }
    const sp = (a, v) => [Math.cos(a) * v, Math.sin(a) * v];
    function fireNormal(A) {
      const ab = KIT.normal, base = ST.atk * ab.mult, a = A.a, E = EL(ab.el), el = ab.el;
      const perp = a + Math.PI / 2, ox = Math.cos(perp), oy = Math.sin(perp), n = AB.count || 1, sz = AB.size || 1, spd = 11 * (AB.speed || 1);
      const fx = (dx, dy) => ({ x: me.x + dx, y: me.y - OY + dy }), s0 = shots.length;
      switch (ab.key) {
        case 'n_twin': [-0.17, 0.17].forEach(o => { const [vx, vy] = sp(a, spd); shot(Object.assign(fx(ox * o, oy * o), { vx, vy, dmg: base * 0.5, r: 0.13 * sz, style: 'bolt', el })); }); break;
        case 'n_volley': [-0.13, 0, 0.13].forEach(d => { const [vx, vy] = sp(a + d, spd); shot({ vx, vy, dmg: base * 0.37, r: 0.13 * sz, style: 'orb', el }); }); break;
        case 'n_spread': for (let i = 0; i < n; i++) { const [vx, vy] = sp(a + (i - (n - 1) / 2) * 0.17, spd); shot({ vx, vy, dmg: base * 0.45, r: 0.13 * sz, style: 'dart', el }); } break;
        case 'n_lance': for (let i = 0; i < n; i++) { const o2 = n > 1 ? (i - 0.5) * 0.3 : 0, [vx, vy] = sp(a, spd * 1.45); shot(Object.assign(fx(ox * o2, oy * o2), { vx, vy, dmg: base * 1.1, r: 0.12, pierce: 3, style: 'needle', el })); } break;
        case 'n_seeker': for (let i = 0; i < n; i++) { const [vx, vy] = sp(a + (n > 1 ? (i ? 0.9 : -0.9) : (Math.random() < 0.5 ? -0.8 : 0.8)), spd * 0.62); shot({ vx, vy, dmg: base * 0.75, r: 0.17 * sz, home: 7, style: 'orb', el, life: 2 }); } break;
        case 'n_wave': [1, -1].forEach(w => { const [vx, vy] = sp(a, spd * 0.85); shot({ vx, vy, dmg: base * 0.55, r: 0.15 * sz, wave: w, ox, oy, style: 'diamond', el }); }); break;
        case 'n_burst': for (let i = 0; i < n; i++) { const [vx, vy] = sp(a + (Math.random() - 0.5) * 0.9, spd * (0.8 + Math.random() * 0.4)); shot({ vx, vy, dmg: base * 0.16, r: 0.11, life: 0.32, style: 'spark', el }); } break;
        case 'n_chain': { const [vx, vy] = sp(a, spd * 1.15); shot({ vx, vy, dmg: base * 1, r: 0.14, chain: n, style: 'zap', el }); break; }
        case 'n_orbit': { const [vx, vy] = sp(a, spd); shot({ vx, vy, dmg: base * 0.7, r: 0.15 * sz, style: 'orb', el }); break; }
        case 'n_bouncer': [-0.25, 0.25].forEach(d => { const [vx, vy] = sp(a + d, spd * 0.72); shot({ vx, vy, dmg: base * 0.7, r: 0.2 * sz, bounce: 3, style: 'bubble', el, life: 2.2 }); }); break;
        case 'n_boomerang': for (let i = 0; i < n; i++) { const [vx, vy] = sp(a + (n > 1 ? (i ? 0.35 : -0.35) : 0), spd * 0.95); shot({ vx, vy, dmg: base * 1, r: 0.26 * sz, boom: 0.42, style: 'boom', el, life: 2.4 }); } break;
        case 'n_shard': { const [vx, vy] = sp(a, spd); shot({ vx, vy, dmg: base * 1, r: 0.17 * sz, split: true, style: 'crystal', el }); break; }
        case 'firedart': { const [vx, vy] = sp(a + (Math.random() - 0.5) * 0.12, 14); shot({ vx, vy, dmg: base * 0.42, r: 0.12, burn: Math.random() < 0.3, style: 'dart', el: 'fire' }); break; }
        case 'icicle': { const [vx, vy] = sp(a, 16); shot({ vx, vy, dmg: base * 0.95, r: 0.12, pierce: 4, chill: true, style: 'needle', el: 'frost' }); break; }
        case 'leafblade': [-0.5, 0.5].forEach(d => { const [vx, vy] = sp(a + d, 8); shot({ vx, vy, dmg: base * 0.6, r: 0.18, home: 5, spin: 1, style: 'leaf', el: 'leaf', life: 1.8 }); }); break;
        case 'sparkzap': { const pa = A.tap && !A.t && RES ? RES.aimProp(me.x, me.y - OY, a, 5.5, 0.3) : null;   /* v491 ZP: a tap on a prop (no foe under the finger) zaps the prop */
          const t = pa ? null : A.t || nearestMon(me.x, me.y, 6, null, true); if (t) { zap(me.x + MZ.x, me.y - OY + MZ.y, t.x, t.y, E.color, 3.5); hitMon(t, base * 0.9, { el }); let from = t; const done = new Set([t]); for (let j = 0; j < 2; j++) { const t2 = nearestMon(from.x, from.y, 3.5, done); if (!t2) break; done.add(t2); zap(from.x, from.y, t2.x, t2.y, E.color, 2.5); hitMon(t2, base * 0.6, { el }); from = t2; } light(t.x, t.y, 2, 0.15); }
          else if (RES) { const p = pa || RES.aimProp(me.x, me.y - OY, a, 5.5, 0.4); if (p) { zap(me.x + MZ.x, me.y - OY + MZ.y, p.x, p.y - 0.5, E.color, 3.5); RES.hitProp(p, el, 1); light(p.x, p.y, 2, 0.15); } }   /* v491 ZP: no foe in reach: the spark arcs to a prop it is aimed at (props break to every normal attack) */
          break; }
        case 'bubblebomb': { const [vx, vy] = sp(a, 8); shot({ vx, vy, dmg: base * 0.9, r: 0.24, bounce: 2, aoe: 1.2, style: 'bubble', el: 'bubble', life: 2 }); break; }
        case 'shadowclaw': { const reach = 2.3 * (0.9 + 0.1 * SIZE); for (const m of mons) { if (m.dead) continue; const dx = m.x - me.x, dy = m.y - me.y, d = hyp(dx, dy); if (d < reach + m.r) { let da = Math.atan2(dy, dx) - a; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; if (Math.abs(da) < 1.05) hitMon(m, base * 1.25, { el }); } } hitPots(me.x + Math.cos(a) * 1.2, me.y + Math.sin(a) * 1.2, 1); if (RES) RES.arcHit(me.x, me.y, reach, a, 1.05, el, 1); /* v491 ZP: the swing breaks props too */ part({ kind: 'slash', x: me.x, y: me.y - 0.2, a, r: reach, life: 0.18, max: 0.18, color: E.color, vx: 0, vy: 0, flip: (g.t * 3 | 0) % 2 }); api.sfx.whoosh(); break; }
        case 'prismlaser': { const [vx, vy] = sp(a, 20); shot({ vx, vy, dmg: base * 0.6, r: 0.1, bounce: 3, pierce: 2, style: 'laser', el: 'prism', life: 1.2 }); break; }
        case 'starboom': [-0.45, 0, 0.45].forEach(d => { const [vx, vy] = sp(a + d, 10); shot({ vx, vy, dmg: base * 0.72, r: 0.3, boom: 0.4, style: 'star', el: 'gold', life: 2.4 }); }); break;
        case 'comet': { const [vx, vy] = sp(a, 7.5); shot({ vx, vy, dmg: base * 2, r: 0.32, aoe: 1.8, burnZone: true, style: 'comet', el: 'cosmic', life: 1.8 }); break; }
      }
      me.sq = Math.max(me.sq, 0.35);
      lastRepS = shots.length > s0 ? shots[s0].dmg : ab.key === 'sparkzap' ? base * 0.9 : ab.key === 'shadowclaw' ? base * 1.25 : base;   /* (v561 WP: one primary projectile's damage, for the weapon's S) */
      if (HEROD && ab.hero) return HEROD.normal(A, base, g.normalT);   /* v682 HERO: blades in her hands, no shot */
      if (Math.random() < 0.35) api.sfx.blip();
      // (the action's total: its shots' damage, or a direct strike's on its main target)
      let tot = ab.key === 'sparkzap' ? base * 0.9 : ab.key === 'shadowclaw' ? base * 1.25 : 0; for (let i = s0; i < shots.length; i++) tot += shots[i].dmg; return tot;
    }
    function splashShot(b, x, y) {
      if (b.aoe) { hitArea(x, y, b.aoe, b.dmg * 0.7, { el: b.el }); boom(x, y, b.aoe, EL(b.el).color, EL(b.el).core, { n: 10, smoke: 2, shake: 2 }); }
      if (b.burnZone) zones.push({ kind: 'fire', x, y, r: 1.3, life: 2.5, max: 2.5, dps: ST.atk * 0.45, tick: 0, own: 'pet', el: 'fire' });
    }

    /* ---------- strong attacks ---------- */
    let SSL = ['strong', 'strong2', 'strong3'].filter(k => KIT[k]); const CDK = { strong: 'cdS', strong2: 'cdS2', strong3: 'cdS3' };
    function useStrong(slot) {
      if (me.ride) return;   /* v488 WC: riding a device: no skills */
      if (me.jump) { if ((me.jump.kind === 'hop' || me.jump.kind === 'smash' || me.jump.kind === 'dive' || me.jump.kind === 'dfin' || me.jump.kind === 'high' || me.jump.kind === 'slide' || me.jump.kind === 'job' /* v493 SM, v526 DB, v527 DC, v692 SK, v723 */) && !me.dead) me.jump.q = slot || 'strong'; return; }   /* v490 JB: pressed in the air: cast on landing */
      /* (Sports Car: the Strong buttons are Shooting Star and Love Sensation while driving; a skill curse still holds) */
      if (vehOn()) { if (me.dead || g.won) return; if (RULES && RULES.blocks('noskill')) { text(me.x, me.y - 1.1, 'Cursed: no skills', '#E07BF0', 13); api.sfx.wrong(); return; } VEH.strong(slot || 'strong'); return; }
      if (g.trialLock) { lockSay(); return; }   /* v391 B2 */
      slot = slot && KIT[slot] ? slot : 'strong';
      const ab = KIT[slot];
      if (me.dead || g.won || g.intro > 1.9 || g.bossIntro > 0.6 || me.swIn) return;
      if (RULES && RULES.blocks('noskill')) { text(me.x, me.y - 1.1, 'Cursed: no skills', '#E07BF0', 13); api.sfx.wrong(); return; }
      if (g[CDK[slot]] > 0) return; if (HLOCK()) return;   /* v682 HERO */
      if (me.mp < ab.cost) { text(me.x, me.y - 1.1, 'Not enough MP', '#7FB6FF', 13); api.sfx.wrong(); return; } if (ab.hero && HEROD) { const w = HEROD.can ? HEROD.can(slot, ab.key, aim()) : ''; if (w) { text(me.x, me.y - 1.1, w, '#FFE3A0', 13); api.sfx.wrong(); return; } }   /* v723: nothing to do: nothing is paid */
      me.mp -= ab.cost; g[CDK[slot]] = cdFloor(ab.cd, false, ab); me.castT = me.castM = 0.55; me.castUlt = false; if (typeof SURGE !== 'undefined') SURGE.cast(ab.key); /* v645: (09c: skills on the field) */ if (typeof EARTH_HD !== 'undefined' && EARTH_HD && EARTH_HD.has(ab.key)) EARTH_HD.want([ab.key], { Tz: () => Tz() }); /* v647 HD (one put on during the stage) */   // (its arms thrust out with it)
      const A = aim(), base = ST.atk * ab.mult, a = A.a, E = EL(ab.el), el = ab.el, tx = A.t ? A.t.x : me.x + Math.cos(a) * 3, ty = A.t ? A.t.y : me.y + Math.sin(a) * 3;
      api.sfx.whoosh(); me.sq = 0.8; if (ab.hero && HEROD) { me.sq = 0; me.castT = 0; HEROD.strong(ab.key, A, base); return; }   /* v682 HERO */
      switch (ab.key) {
        case 's_rush': case 'pounce': {
          const dist = ab.key === 'pounce' ? 4.5 : 4, t = ab.key === 'pounce' ? 0.32 : 0.24;
          me.dash = { vx: Math.cos(a) * dist / t, vy: Math.sin(a) * dist / t, t, max: t, hit: new Set(), dmg: base * (ab.key === 'pounce' ? 1.4 : 2.2), land: ab.key === 'pounce' ? base * 2.6 : base * 1.5, el, leap: ab.key === 'pounce' };
          break;
        }
        case 's_gust': { const [vx, vy] = sp(a, 11); shot({ vx, vy, dmg: base * 2.4, r: 0.7, pierce: 99, style: 'crescent', el, life: 0.75, src: 'strong', a, kb: 3 }); shake(3, 0.15); break; }
        case 's_whip': case 'whirl': me.spin = { t: ab.key === 'whirl' ? 1.2 : 0.8, tick: 0, r: (ab.key === 'whirl' ? 2.1 : 1.8) * (0.9 + 0.1 * SIZE), dmg: base * 0.6, el, pull: ab.key === 'whirl' }; break;
        case 's_fury': { let i = 0; const go = () => { if (me.dead || g.won) return; const A2 = aim(); for (const m of mons) { if (m.dead) continue; const dx = m.x - me.x, dy = m.y - me.y, d = hyp(dx, dy); let da = Math.atan2(dy, dx) - A2.a; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; if (d < 2.5 + m.r && Math.abs(da) < 1.1) hitMon(m, base * 0.7, { el, src: 'strong' }); } part({ kind: 'slash', x: me.x, y: me.y - 0.2, a: A2.a + (i % 2 ? 0.3 : -0.3), r: 2.5, life: 0.16, max: 0.16, color: E.color, vx: 0, vy: 0, flip: i % 2 }); api.sfx.whoosh(); shake(2, 0.08); if (++i < 5) after(0.08, go); }; go(); break; }
        case 's_eyebeam': me.beam = { t: 0.55, max: 0.55, w: 0.45, len: 8, dps: base * 6, el, a, small: true }; flash(0.15, E.color); break;
        case 's_slam': me.leap = { t: 0.36, max: 0.36, dmg: base * 2.8, r: 2.6, el }; break;
        case 's_orbs': for (let i = 0; i < 8; i++) { const [vx, vy] = sp(i / 8 * 6.283, 7); shot({ vx, vy, dmg: base * 0.55, r: 0.2, home: 9, style: 'orb', el, life: 2.2, src: 'strong' }); } ring(me.x, me.y, 0.3, 1.6, 0.3, E.color); break;
        case 's_burst': after(0.12, () => { hitArea(tx, ty, 1.9, base * 3, { el, src: 'strong', kb: 2 }); boom(tx, ty, 1.9, E.color, E.core, { n: 22, shake: 7 }); flash(0.12, E.color); }); ring(tx, ty, 1.9, 1.7, 0.14, '#FFFFFF', 0.06); break;
        case 's_spikes': { const fiery = el === 'fire', e8 = e8Of(el), ph = i2 => i2 * 0.7; for (let w = 0; w < 2; w++) after(w * 0.18, () => { const rr = 1.4 + w * 1.2; for (let i = 0; i < 12; i++) { const aa = i / 12 * 6.283 + w * 0.26, x = me.x + Math.cos(aa) * rr, y = me.y + Math.sin(aa) * rr; part({ kind: 'spike', x, y, vx: 0, vy: 0, life: fiery ? 0.75 : 0.6, max: fiery ? 0.75 : 0.6, size: fiery ? 0.7 : 1.0 + (i % 3) * 0.12, color: E.color, el, e8: fiery ? null : e8, core: E.core, ph: ph(i) + w * 3.1 });
              // the element bursts with each spike: fire throws embers and smoke and leaves a burning scorch, others glow
              if (fiery) { for (let k = 0; k < 3; k++) part({ kind: 'ember', x, y: y - 0.3, vx: (Math.random() - 0.5) * 2.5, vy: -2 - Math.random() * 3, g: 3, life: 0.6 + Math.random() * 0.5, max: 1.1, size: 3 + Math.random() * 3, color: k ? E.color : '#FFE37A' }); if (i % 3 === 0) part({ kind: 'smoke', x, y: y - 0.4, vx: (Math.random() - 0.5) * 0.6, vy: -1.4, life: 0.9, max: 0.9, size: 0.6, color: 'rgba(60,40,36,' }); }
              else espikeBurst(part, e8, x, y, i); }
            hitArea(me.x, me.y, rr + 0.6, base * 1.4, { el, src: 'strong', kb: 3 }); ring(me.x, me.y, 0.3, rr + 0.6, 0.25, E.color); shake(4, 0.12);
            if (fiery) { for (let i = 0; i < 12; i++) { const aa = i / 12 * 6.283 + w * 0.26; if (i % 2 === 0) zones.push({ kind: 'fire', x: me.x + Math.cos(aa) * rr, y: me.y + Math.sin(aa) * rr, r: 1.0, life: 2.2, max: 2.2, dps: base * 0.25, tick: 0, own: 'pet', el: 'fire' }); } flash(0.08, E.color); } }); break; }
        case 'fireball': { const [vx, vy] = sp(a, 9); shot({ vx, vy, dmg: base * 3.2, r: 0.38, aoe: 1.9, burn: true, style: 'fireball', el: 'fire', life: 1.5, src: 'strong', boomBig: true }); break; }
        case 'frostnova': { hitArea(me.x, me.y, 3.2, base * 1.6, { el: 'frost', freeze: 2.4, src: 'strong' }); boom(me.x, me.y, 3.2, '#7FD3F2', '#FFFFFF', { n: 26, shake: 6 }); for (let i = 0; i < 18; i++) { const aa = i / 18 * 6.283; part({ kind: 'shard', x: me.x, y: me.y, vx: Math.cos(aa) * 8, vy: Math.sin(aa) * 8, life: 0.45, max: 0.45, size: 6, rot: aa, vr: 0, color: '#CFEFFF', drag: 4 }); } flash(0.25, '#BFEFFF'); break; }
        case 'chain': { let from = me, done = new Set(); for (let j = 0; j < 6; j++) { const t2 = nearestMon(from.x, from.y, j ? 4.5 : 8, done, !j); if (!t2) break; done.add(t2); const fx0 = from.x, fy0 = from.y - (j ? 0 : OY); after(j * 0.06, () => { zap(fx0, fy0, t2.x, t2.y, '#FFE37A', 5); zap(fx0, fy0, t2.x, t2.y, '#FFFFFF', 2); hitMon(t2, base * 1.6 * Math.pow(0.92, j), { el: 'spark', src: 'strong', stun: 0.3 }); light(t2.x, t2.y, 2.4, 0.2); sparks(t2.x, t2.y, '#FFE37A', 8, 7); }); from = t2; } flash(0.12, '#FFF3B0'); shake(3, 0.12); break; }
        case 'thorns': for (let i = 1; i <= 7; i++) after(i * 0.05, () => { const x = me.x + Math.cos(a) * i * 0.9, y = me.y + Math.sin(a) * i * 0.9; if (solidAt(Math.floor(x), Math.floor(y))) return; part({ kind: 'spike', x, y, vx: 0, vy: 0, life: 0.6, max: 0.6, size: 1, color: '#6CC15A' }); hitArea(x, y, 0.85, base * 1.5, { el: 'leaf', venom: 2, src: 'strong' }); sparks(x, y, '#B6F09C', 4, 4); shake(1.5, 0.06); }); break;
        case 'meteor': zones.push({ kind: 'warn', x: tx, y: ty, r: 2.4, life: 0.45, max: 0.45, own: 'pet', color: '#FF9F43', fn: () => { hitArea(tx, ty, 2.4, base * 5, { el: 'fire', src: 'strong', kb: 3 }); boom(tx, ty, 2.4, '#FF9F43', '#FFE37A', { n: 30, shake: 10, smoke: 8 }); flash(0.25, '#FFB066'); hitstop(0.05); zones.push({ kind: 'fire', x: tx, y: ty, r: 1.6, life: 3, max: 3, dps: ST.atk * 0.5, tick: 0, own: 'pet', el: 'fire' }); } }); part({ kind: 'meteorfall', x: tx, y: ty, vx: 0, vy: 0, life: 0.45, max: 0.45, size: 1.1, color: '#FF9F43' }); break;
        case 'blackhole': zones.push({ kind: 'vortex', x: tx, y: ty, r: 3.5, life: 2.2, max: 2.2, dps: base * 1.6, tick: 0, own: 'pet', el: 'cosmic', end: base * 2.5 }); flash(0.15, '#B07CF0'); break;
        default: if (STAR && ab.key.slice(0, 2) === 'x_') STAR.strong(ab.key.slice(2), { a, base, E, el, tx, ty, A, up: false }); else if (ELEM && ab.key.slice(0, 3) === 'ex_') ELEM.strong(ab.key.slice(3), { a, base, E, el, e8: ab.e8, tx, ty, A, up: (ab.tier || 1) >= 2, evo: ab.evo || 1, sig: !!ab.sig }); break;
        case 'thunder': { hitArea(me.x, me.y, 2.5, base * 2.2, { el: 'spark', stun: 1, src: 'strong', kb: 2 }); boom(me.x, me.y, 2.5, '#FFE37A', '#FFFFFF', { n: 20, shake: 9 }); const tg = living().filter(m => hyp(m.x - me.x, m.y - me.y) < 7).slice(0, 8); tg.forEach((m, j) => after(0.08 + j * 0.07, () => { if (m.dead) return; bolts.push({ pts: skyBolt(m.x, m.y), life: 0.3, max: 0.3, color: '#FFE37A', w: 5 }); hitMon(m, base * 1.8, { el: 'spark', stun: 0.8, src: 'strong' }); boom(m.x, m.y, 0.9, '#FFE37A', '#FFFFFF', { n: 8, smoke: 1, shake: 3 }); })); flash(0.35, '#FFF7C2'); api.sfx.crash(); break; }
      }
    }

    /* ---------- ultimates ---------- */
    let beamUlt = null, petalT = 0, blizT = 0, supernova = 0, swarmQ = 0, novaR = 11, STAR = null, ELEM = null, RES = null;
    const dragons = [];
    function useUlt() {
      if (limitReady()) { g.limQ = g.t + 6; limitTick(); return; }   /* v696 the user: the full gauge turns this button into the Limit Break's; whoever plays presses it (no MP, whatever the ultimate's own cooldown) */
      if (me.ride) return;   /* v488 WC: riding a device: no Ultimate */
      if (me.jump) { if ((me.jump.kind === 'hop' || me.jump.kind === 'smash' || me.jump.kind === 'dive' || me.jump.kind === 'dfin' || me.jump.kind === 'high' || me.jump.kind === 'slide' || me.jump.kind === 'job' /* v493 SM, v526 DB, v527 DC, v692 SK, v723 */) && !me.dead) me.jump.q = 'ult'; return; }   /* v490 JB: pressed in the air: cast on landing */
      if (g.trialLock) { lockSay(); return; }   /* v391 B2 */
      const ab = KIT.ult;
      if (me.dead || g.won || g.intro > 1.9 || g.bossIntro > 0.6 || me.swIn) return;
      if (vehOn()) { VEH.ult(); return; }   /* (Sports Car: the Ult button is the Supernova meter while driving; never a recast) */
      if (RULES && RULES.blocks('noult')) { text(me.x, me.y - 1.1, 'Cursed: no Ultimates', '#E07BF0', 13); api.sfx.wrong(); return; }
      if (g.cdU > 0) return; if (HLOCK()) return;   /* v682 HERO */
      if (ab.elem && (ab.star || 0) < ELEM_ULT_STARS) { text(me.x, me.y - 1.1, 'Only a five-star pet can cast this', '#CFE2FF', 13); api.sfx.wrong(); return; }
      if (me.mp < ab.cost) { text(me.x, me.y - 1.1, `Ult needs ${ab.cost} MP`, '#7FB6FF', 13); api.sfx.wrong(); return; } if (ab.hero && HEROD) { const w = HEROD.can ? HEROD.can('ult', ab.key, aim()) : ''; if (w) { text(me.x, me.y - 1.1, w, '#FFE3A0', 13); api.sfx.wrong(); return; } }   /* v723 */
      /* (hook for Dark's Day of the Dead, 20k5q) an elemental Ultimate with nothing to act on refuses: no MP, no cooldown */
      if (ELEM && ELEM.refuse && ab.elem && String(ab.key).slice(0, 3) === 'ey_') { const why = ELEM.refuse('ult', ab.key.slice(3), ab.e8); if (why) { banner(why.toUpperCase(), ab.name, '#D0AEFF', 1.4); api.sfx.wrong(); return; } }
      me.mp -= ab.cost; g.cdU = cdFloor(ab.cd, true, ab); me.castT = me.castM = 1.0; me.castUlt = true; if (typeof SURGE !== 'undefined') SURGE.cast(ab.key); /* v645 */ if (typeof EARTH_HD !== 'undefined' && EARTH_HD && EARTH_HD.has(ab.key)) EARTH_HD.want([ab.key], { Tz: () => Tz() }); /* v647 HD (one put on during the stage) */   // (its arms go up high)
      limitAdd();   /* v692 LB: an ultimate that is paid for lights one tenth of the party's Limit */
      const E = EL(ab.el), base = ST.atk * ab.mult, A = aim(), up = ab.tier >= 2;
      if (ab.hero && HEROD) { me.castT = 0; g.slowT = 0.25; g.zoomP = 1.14; g.zoomT = 1.1; HEROD.ult(A, base, ab.key); return; }   /* v682 HERO: Midnight Cross */
      g.slowT = up ? 0.5 : 0.35; flash(up ? 0.7 : 0.55, E.color); g.zoomP = up ? 1.16 : 1.12; g.zoomT = up ? 0.7 : 0.5; shake(up ? 11 : 8, 0.35);
      // the cast: a column of light, a flare and two soft shockwaves
      part({ kind: 'pillar', cast: true, x: me.x, y: me.y, vx: 0, vy: 0, life: up ? 1.1 : 0.85, max: up ? 1.1 : 0.85, size: up ? 1.6 : 1.1, color: E.color });   /* (v389 E: cast, the soft wide column, castColumn) */
      part({ kind: 'flare', x: me.x, y: me.y - OY, vx: 0, vy: 0, life: 0.5, max: 0.5, size: up ? 7 : 5, color: E.color });
      ring(me.x, me.y, 0.2, up ? 6 : 4.5, 0.55, E.color, 0.35); ring(me.x, me.y, 0.2, 3, 0.4, '#FFFFFF', 0.2);
      if (up) { ring(me.x, me.y, 0.4, 8, 0.8, '#FFE37A', 0.3); for (let i = 0; i < 6; i++) after(i * 0.05, () => part({ kind: 'flare', x: me.x + (Math.random() - 0.5) * 3, y: me.y - OY + (Math.random() - 0.5) * 2, vx: 0, vy: 0, life: 0.4, max: 0.4, size: 2.2, color: '#FFE37A' })); }
      for (let i = 0; i < (up ? 60 : 40); i++) { const aa = Math.random() * 6.283, v = 3 + Math.random() * 7; part({ kind: 'spark', x: me.x, y: me.y - OY, vx: Math.cos(aa) * v, vy: Math.sin(aa) * v, life: 0.6, max: 0.6, size: 3, color: i % 2 ? E.color : '#FFFFFF', drag: 2 }); }
      light(me.x, me.y, up ? 12 : 9, 0.8);
      api.sfx.hum(); api.sfx.sparkle();
      switch (ab.key) {
        case 'u_nova': { const R2 = up ? 9.5 : 7, blast = (r2, dmg, k) => { hitArea(me.x, me.y, r2, dmg, { el: ab.el, src: 'ult', kb: 5 }); eshots.length = 0; for (let i = 0; i < 3; i++) ring(me.x, me.y, 0.3, r2 + i, 0.6 + i * 0.15, i ? E.color : '#FFFFFF', 0.5); part({ kind: 'flare', x: me.x, y: me.y - OY, vx: 0, vy: 0, life: 0.6, max: 0.6, size: r2 * 0.9, color: E.color }); boom(me.x, me.y, 4 * k, E.color, '#FFFFFF', { n: 50, shake: 16, smoke: 10 }); flash(0.8, '#FFFFFF'); hitstop(0.08); api.sfx.crash(); };
          after(0.35, () => blast(R2, base * 9, 1)); if (up) after(0.85, () => blast(R2 * 0.8, base * 6, 0.8)); break; }
        case 'u_shield': g.shieldT = up ? 9 : 6; break;
        case 'u_meteor': for (let i = 0; i < (up ? 30 : 18); i++) after(i * 0.11, () => meteorAt(base * 2.2, up ? 7.5 : 6, up ? 1.7 : 1.4)); break;
        case 'u_clone': (up ? [-2, -1, 1, 2] : [-1, 1]).forEach(s => helpers.push({ kind: 'clone', x: me.x + s * 1.2, y: me.y, s, t: up ? 12 : 9, fireT: 0.3, color: E.color })); break;
        case 'u_warp': g.warpT = up ? 9 : 6; break;
        case 'u_beam': beamUlt = { t: up ? 4 : 3, max: up ? 4 : 3, w: up ? 1.3 : 1.1, len: up ? 13 : 10, dps: base * 5, el: ab.el, a: A.a, offs: up ? [0, -0.42, 0.42] : [0] }; break;
        case 'u_swarm': case 'starswarm': swarmQ = up ? 55 : 30; break;
        case 'megabeam': beamUlt = { t: up ? 4 : 3, max: up ? 4 : 3, w: up ? 1.8 : 1.6, len: up ? 14 : 11, dps: base * 6, el: 'gold', a: A.a, offs: up ? [0, -0.42, 0.42] : [0] }; break;
        case 'blossom': petalT = up ? 5 : 3.2; heal(ST.hp * (up ? 0.3 : 0.2)); for (let i = 0; i < 24; i++) part({ kind: 'petal', x: me.x, y: me.y, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, life: 1.4, max: 1.4, size: 7, rot: Math.random() * 6, vr: 8, color: i % 2 ? '#FF9BD2' : '#FFFFFF', drag: 1.5 }); break;
        case 'meteorstorm': for (let i = 0; i < (up ? 48 : 30); i++) after(i * 0.1, () => meteorAt(base * 2.4, up ? 10 : 8, up ? 1.8 : 1.5)); break;
        case 'clones': { const n = up ? 5 : 3; for (let i = 0; i < n; i++) { const aa = i / n * 6.283; helpers.push({ kind: 'shadow', x: me.x + Math.cos(aa) * 1.3, y: me.y + Math.sin(aa) * 1.3, s: i, t: up ? 13 : 10, fireT: 0.2 + i * 0.1, color: '#9C88D6' }); } break; }
        case 'blizzard': blizT = up ? 8 : 5; break;
        case 'timestop': g.stopT = up ? 7.5 : 5; flash(0.6, '#B07CF0'); break;
        case 'dragon': dragons.push({ t: 0, passes: 0, max: up ? 4 : 3, x: me.x - 9, y: me.y, oy: 0, ph: 0, dir: 1, dmg: base * 2.2, trail: [], col: '#FF9F43', hot: '#FFE37A' }); if (up) dragons.push({ t: 0, passes: 0, max: 4, x: me.x + 9, y: me.y, oy: 1.2, ph: 1.6, dir: -1, dmg: base * 2.2, trail: [], col: '#7FD3F2', hot: '#E8FAFF' }); break;
        case 'supernova': supernova = 1; me.inv = 2; novaR = up ? 14 : 11; break;
        case 'phoenix': g.phoenixT = up ? 12 : 8; break;
        default: if (STAR && ab.key.slice(0, 2) === 'y_') STAR.ult(ab.key.slice(2), { a: A.a, base, E, el: ab.el, A, up }); else if (ELEM && ab.key.slice(0, 3) === 'ey_') ELEM.ult(ab.key.slice(3), { a: A.a, base, E, el: ab.el, e8: ab.e8, evo: ab.evo || 1, sig: !!ab.sig, tx: A.t ? A.t.x : me.x + Math.cos(A.a) * 4, ty: A.t ? A.t.y : me.y + Math.sin(A.a) * 4, A, up }); break;
      }
    }
    /* ---------- v692 LB: the party's LIMIT (the user's sheet). Ten tenths, one for each ultimate really cast by her or by a pet of the party (st.limit, kept in the save, whoever is played, from stage to stage). At ten the
       Ultimate's button becomes the Limit Break's, ready at once (v696 the user; it went off by itself before): pressed (g.limQ), it goes off as soon as whoever is played is free to act: the form chosen in the Party menu, else the highest her rank in the job has earned (31y7 limit). She must stand, and one pet at least. It lights nothing itself ---------- */
    const heroAt = () => party.findIndex(m => m.p.hero), limitN = () => clamp((st && st.limit) | 0, 0, 10), limitHas = () => !!(HEROD && heroAt() >= 0);
    function limitAdd() { if (!limitHas() || g.lim || limitN() >= 10) return; st.limit = limitN() + 1; g.limFx = g.t; g.limT = g.t; if (typeof saveSoon === 'function') saveSoon(); if (st.limit === 10) { text(me.x, me.y - 1.5, 'LIMIT BREAK READY', '#FFE3A0', 15); if (api.sfx.note) { api.sfx.note(1046, 0.3, 'triangle', 0.09, 2093); api.sfx.note(1568, 0.4, 'sine', 0.06, 1568, 0.1); } } }
    const limitWhy = () => { const h = heroAt(); return party[h].down || (h === cur && me.dead) ? `THE ${HERO.def().name.toUpperCase()} IS DOWN` : !party.some((m, i) => i !== h && !m.down) ? 'NEEDS A PET' : ''; };
    /* (while she or every pet is down the button stays the ultimate's own, and the ring says why) */
    const limitReady = () => limitHas() && !g.lim && limitN() >= 10 && !limitWhy() && !me.dead && !g.won && !g.over && !vehOn() && !g.trialLock && !(RULES && RULES.blocks('noult')), limitTier = () => HERO.limitNo() /* v730: the one chosen in the Party menu */;
    function limitTick() {
      if (!(g.limQ > 0)) return; if (g.t > g.limQ || !limitReady()) { g.limQ = 0; return; }
      if (g.intro > 0 || g.bossIntro > 0 || g.cineT > 0 || g.exitIn || (AN && AN.S.cine) || me.jump || me.dodge || me.dash || me.leap || me.swIn || me.ride || me.beam || me.spin || me.cspin || me.ank || me.castT > 0 || me.push || me.petAlt || HLOCK()) return;
      const t = nearestMon(me.x, me.y, 7.5, null, true); if (!t || t.invuln || (t.boss && (t.act === 'enter' || t.act === 'sleep' || t.under))) { g.limQ = 0; text(me.x, me.y - 1.3, 'No enemy in reach', '#FFE3A0', 13); api.sfx.wrong(); return; }   /* (it is kept) */
      g.limQ = 0; const h = heroAt(), pets = party.map((m, i) => i).filter(i => i !== h && !party[i].down), tier = limitTier(), H0 = h === cur ? ST : party[h].ST, ku = party[h].kit.kit.normal;
      if (HEROD.limit({ tier, base: H0.atk * (ku ? ku.mult : 1), pets, hero: h, ctl: cur })) { g.lim = tier; st.limit = 0; g.tapBuf = 0; if (typeof saveSoon === 'function') saveSoon(); }
    }
    /* the gauge round the Ultimate's button (SLEEK.gauge: the same glass as the buttons): it runs on to the new tenth; its words under the button's own line (v696; above it stood Dodge's name) */
    function drawLimit(c, b) { if (!limitHas()) return; const n = g.lim ? 0 : limitN(), full = n >= 10, rdy = limitReady(), since = g.t - (g.limFx == null ? -9 : g.limFx), k = reduceMotion ? 1 : clamp(since / 0.45, 0, 1), v = n ? (n - 1 + 1 - Math.pow(1 - k, 3)) / 10 : 0; const R = SLEEK.gauge(c, b, { slot: 'lim', v, n: 10, col: '#FFC04D', dim: full && !rdy ? 0.75 : 1 });
      if (rdy && !reduceMotion && !jLow()) { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const a = g.t * 2.2 - i * 0.075, s = 6.5 * (1 - i / 11); c.globalAlpha = 0.85 * Math.pow(1 - i / 9, 1.6); blitSized(c, glowSprite(i ? '#FFDFA0' : '#FFFFFF'), b.x + Math.cos(a) * R - s, b.y + Math.sin(a) * R - s, s * 2, s * 2); } c.restore(); }   /* (one light gliding round it) */
      if (n && since < 0.7 && !reduceMotion) { const u = since / 0.7; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7 * (1 - u); c.strokeStyle = '#FFE3A0'; c.lineWidth = 1.5; c.beginPath(); c.arc(b.x, b.y, R + (full ? 20 : 8) * (1 - Math.pow(1 - u, 2)), 0, 6.283); c.stroke(); c.restore(); }
      if (n && !rdy) SLEEK.label(c, [[full ? limitWhy() || 'LIMIT READY' : `LIMIT ${n * 10}%`, full ? '#FFE3A0' : '#E9D3A4']], full ? Math.min(b.x, api.W - 66) : b.x, b.y + b.r + 28, { size: 9, weight: 800 }); }
    /* v696: the Limit Break's button: the Ultimate's place, the same glass lit gold, its emblem (by the form it will take), a soft halo, a bound when it first lights */
    function drawLimitBtn(c, b) { const now = g.t, rm = !!reduceMotion, tI = now - (g.limFx == null ? -9 : g.limFx), sc = !rm && tI < 0.45 ? 1 + 0.20 * Math.sin(tI / 0.45 * Math.PI) : 1, br = rm || jLow() ? 0.8 : 0.72 + 0.28 * Math.sin(now * 3.4), s = b.r * 2.2 * sc; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (g.limQ > 0 ? 0.75 : 0.48) * br; blitSized(c, glowSprite('#FFB84A'), b.x - s, b.y - s, s * 2, s * 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      if (sc !== 1) { c.translate(b.x, b.y); c.scale(sc, sc); c.translate(-b.x, -b.y); } SLEEK.btn(c, b, { slot: 'u', col: '#FFC04D', ready: true, can: true, tier: true, cd: 0, cdMax: 1, glyph: 'lim' + limitTier(), pulse: true }); c.restore(); SLEEK.label(c, [['LIMIT BREAK', '#FFE3A0']], Math.min(b.x, api.W - 46), b.y + b.r + 15, { size: 10, weight: 800 }); }
    function meteorAt(dmg, range, r) {
      const tg = living().filter(m => hyp(m.x - me.x, m.y - me.y) < range);
      const m = tg.length ? tg[Math.floor(Math.random() * tg.length)] : null;
      let x = m ? m.x + (Math.random() - 0.5) * 0.8 : me.x + (Math.random() - 0.5) * range * 1.4, y = m ? m.y + (Math.random() - 0.5) * 0.8 : me.y + (Math.random() - 0.5) * range * 1.4;
      part({ kind: 'meteorfall', x, y, vx: 0, vy: 0, life: 0.35, max: 0.35, size: r * 0.7, color: '#FF9F43' });
      after(0.35, () => { hitArea(x, y, r, dmg, { el: 'fire', src: 'ult', burn: true }); boom(x, y, r, '#FF9F43', '#FFE37A', { n: 14, shake: 5, smoke: 3 }); api.sfx.thud(); });
    }

    /* ---------- enemy attacks ---------- */
    function eshot(x, y, a, v, o) { if (eshots.length > 260) eshots.shift(); eshots.push(Object.assign({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 0.16, dmg: 10 * F.dmgMul, life: 4, t: 0, color: '#FF5C9A', core: '#FFE3F0', style: 'orb' }, o || {})); }
    function warnZone(o) { zones.push(Object.assign({ kind: 'warn', own: 'enemy', color: '#FF4D6D' }, o)); }
    const inLine = (x, y, a, len, w) => { const rx = me.x - x, ry = me.y - y, al = rx * Math.cos(a) + ry * Math.sin(a), of = Math.abs(-rx * Math.sin(a) + ry * Math.cos(a)); return al > -me.r && al < len + me.r && of < w / 2 + me.r; };
    const inCone = (x, y, a, len, spread) => { const d = hyp(me.x - x, me.y - y); if (d > len + me.r) return false; return Math.abs(DunAI.angTo(a, Math.atan2(me.y - y, me.x - x))) < spread + me.r / Math.max(0.5, d); };
    function slam(x, y, r, dmg, color, src, quiet) {
      if (hyp(me.x - x, me.y - y) < r + me.r) hurtPet(dmg, src, GND /* v490 JB: a slam strikes the ground */);
      if (!quiet) boom(x, y, r, color || '#FF7A8A', '#FFFFFF', { n: 14, shake: 5, smoke: 4 });
      else ring(x, y, 0.3, r, 0.3, color || '#FFFFFF', 0.25);
      api.sfx.thud();
    }
    function lob(x0, y0, tx, ty, o) {
      const z = Object.assign({ kind: 'warn', own: 'enemy', x: tx, y: ty, r: o.r, life: o.dur, max: o.dur, color: o.color || (o.kind === 'poison' ? '#9BE07A' : o.kind === 'bubble' ? '#7FD3F2' : o.kind === 'rock' ? '#B7836B' : '#FF7A3D') }, {});
      z.fn = () => {
        const col = z.color;
        boom(tx, ty, o.r, col, '#FFFFFF', { n: 10, shake: o.kind === 'rock' ? 6 : 3, smoke: o.kind === 'rock' ? 5 : 2 });
        if (hyp(me.x - tx, me.y - ty) < o.r + me.r) hurtPet(o.dmg, o.src);
        if (o.fire) zones.push({ kind: 'efire', x: tx, y: ty, r: o.r * 0.9, life: o.fire, max: o.fire, dps: o.dmg * 0.7, tick: 0.2, own: 'enemy' });
        if (o.poison) zones.push({ kind: 'poison', x: tx, y: ty, r: o.r, life: o.poison, max: o.poison, dps: o.dmg * 0.7, tick: 0.2, own: 'enemy' });
        if (o.kind === 'rock') for (let j = 0; j < 7; j++) { const aa = Math.random() * 6.283; part({ kind: 'shard', x: tx, y: ty, vx: Math.cos(aa) * 4, vy: Math.sin(aa) * 4 - 2, g: 9, life: 0.6, max: 0.6, size: 5, rot: aa, vr: 9, color: col }); }
        if (o.kind === 'bubble') api.sfx.bubble(); else api.sfx.thud();
      };
      zones.push(z);
      eshots.push({ x: x0, y: y0, lob: { sx: x0, sy: y0, tx, ty, dur: o.dur, h: o.kind === 'rock' ? 3.2 : 2.2 }, vx: 0, vy: 0, r: o.kind === 'rock' ? 0.34 : 0.2, t: 0, life: o.dur, dmg: 0, color: z.color, core: '#FFFFFF', style: o.kind === 'fire' ? 'fire' : o.kind === 'poison' ? 'spore' : o.kind === 'rock' ? 'rock' : 'bubble' });
    }
    function ringWave(x, y, o) { zones.push(Object.assign({ kind: 'ring', own: 'enemy', x, y, r: 0.4, hitT: 0, off: Math.random() * 6.283, max: o.life }, o)); }
    function pillar(x, y, r, dmg, delay) {
      warnZone({ x, y, r, life: delay, max: delay, color: '#FFD447', fn: () => { if (hyp(me.x - x, me.y - y) < r + me.r) hurtPet(dmg, null); part({ kind: 'pillar', x, y, vx: 0, vy: 0, life: 0.45, max: 0.45, size: r, color: '#FFF3B0' }); sparks(x, y, '#FFE37A', 10, 5); light(x, y, 2.5, 0.3); api.sfx.sparkle(); } });
    }
    function rockFall(x, y, dmg) {
      if (solidAt(Math.floor(x), Math.floor(y))) return;
      warnZone({ x, y, r: 1.2, life: 0.9, max: 0.9, fn: () => { if (hyp(me.x - x, me.y - y) < 1.2 + me.r) hurtPet(dmg, null); boom(x, y, 1.2, '#B7836B', '#FFE3C2', { n: 10, shake: 4, smoke: 5 }); for (let i = 0; i < 6; i++) { const aa = Math.random() * 6.283; part({ kind: 'shard', x, y, vx: Math.cos(aa) * 4, vy: Math.sin(aa) * 4 - 2, g: 9, life: 0.6, max: 0.6, size: 5, rot: aa, vr: 9, color: '#8C7B6B' }); } } });
      part({ kind: 'rockfall', x, y, vx: 0, vy: 0, life: 0.9, max: 0.9, size: 0.55, color: '#8C7B6B' });
    }
    function explodeBomb(m) {
      if (m.dead) return;
      m.dead = true; g.kills++;
      boom(m.x, m.y, 1.8, '#FF6F59', '#FFE37A', { n: 20, shake: 8 });
      if (hyp(me.x - m.x, me.y - m.y) < 1.8 + me.r) hurtPet(m.dmg, m);
      for (const o of mons) if (o !== m && !o.dead && !o.boss && hyp(o.x - m.x, o.y - m.y) < 1.8) hitMon(o, m.dmg * 2, { el: 'fire' });
      hitPots(m.x, m.y, 1.8);
      api.sfx.crash();
    }
    function gremlinEscape(m) {
      if (m.dead) return;
      m.dead = true; m.escaped = true;
      ring(m.x, m.y, 2, 0.2, 0.5, '#9BD15E', 0.3); sparks(m.x, m.y, '#9BD15E', 20, 6);
      text(m.x, m.y - 0.8, 'Nyeh nyeh!', '#9BD15E', 16); banner('The gremlin got away!', '', '#9BD15E', 1.6); api.sfx.giggle && api.sfx.giggle();
    }
    const chillPet = t => { me.chill = Math.max(me.chill, t); };
    const X = {
      F, M, me, g, mons, eshots, zones, sfx: api.sfx, freeSpot,   // (freeSpot: the rift brood and their mini bosses place what they call or lay with it)
      ST: () => ST,   // the pet's live stats (monsters' onDeath hooks use it, e.g. the Torn Hull's charge cell hurting a pet standing too close)
      walkPoint, unstick, moveEnt, blocked, los, rayLen, fleeStep: m => flowStep(m, true),
      warn: warnZone, slam, eshot, lob, ringWave, pillar, rockFall, explodeBomb, gremlinEscape, chillPet,
      inLine, inCone, hurtPet, spawnMon, after, part, text, boom, sparks, ring, shake, light,
      smashPots: m => { for (const p of pots) if (!p.broken && hyp(p.x - m.x, p.y - m.y) < m.r + 0.4) breakPot(p); },
      pull: (x, y, dist) => { const a = Math.atan2(y - me.y, x - me.x), d = Math.max(0, Math.min(dist, hyp(x - me.x, y - me.y) - 1)); me.push = { vx: Math.cos(a) * d / 0.18, vy: Math.sin(a) * d / 0.18, t: 0.18 }; },
      push: (a, dist) => { me.push = { vx: Math.cos(a) * dist / 0.25, vy: Math.sin(a) * dist / 0.25, t: 0.25 }; },
      healBeam: (a, b) => { bolts.push({ pts: [[a.x, a.y], [lerp(a.x, b.x, 0.5), lerp(a.y, b.y, 0.5) - 0.4], [b.x, b.y]], life: 0.4, max: 0.4, color: '#8FE0A6', w: 4 }); sparks(b.x, b.y, '#8FE0A6', 10, 4); },
      zone: z => zones.push(z), drop,
      say: (m, s) => text(m.x, m.y - m.r - 0.9 - (m.z || 0), s, '#FF9BD2', 14, { life: 1.2, max: 1.2, vy: -0.6 }),
      hydraHeads: m => DunBoss.heads(m, g.t),
      splash: (x, y, r) => { for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, v = 2 + Math.random() * 4; part({ kind: 'bubble', x: x + Math.cos(a) * r * 0.5, y: y + Math.sin(a) * r * 0.3, vx: Math.cos(a) * v * 0.4, vy: -v, g: 8, life: 0.6, max: 0.6, size: 3 + Math.random() * 4, color: '#BFF5E4' }); } ring(x, y, 0.3, r, 0.4, '#BFF5E4', 0.2); api.sfx.splash(); },
      bolt: (x, y, color) => bolts.push({ pts: skyBolt(x, y), life: 0.3, max: 0.3, color, w: 5 }),
      slash: (x, y, a, r, color) => part({ kind: 'slash', x, y, a, r, life: 0.2, max: 0.2, color, vx: 0, vy: 0, flip: 0 }),
      beamFx: (x, y, a, len, color) => { part({ kind: 'beamfx', x, y, a, r: len, life: 0.35, max: 0.35, color, vx: 0, vy: 0 }); shake(4, 0.15); },
      get mpos() { return me; }, get rift() { return RIFT; }, killMon: (m2, big, how) => killMon(m2, big, how), hitMon: (m2, d, o) => hitMon(m2, d, o),
    };
    AN = DunAnima.create(Object.assign({}, X, {
      kit: PI.anima || null, ST: () => ST, Tz: () => Tz(), H: () => api.H, W: () => api.W,
      hitMon, hitArea, banner, flash, heal, gainMP, shot, drop, zap, nearestMon, sx, sy,
      warmView: (z, x, y, secs) => { try { warmView(z, x, y, secs); } catch (e) {} },   // v464 RZ-U: the floor a coming pull-back will show, painted ahead
      // (a Super Fiend's health bars: how many and how much each holds; nothing for a boss of a single bar)
      bossBars: () => (FD && FD.S ? { n: FD.S.bars, hp: FD.barHP } : null),
      // v475d GA: (Gabriel's Eden Reborn, 20g7b) the party, the played one, its strip slots, and whether a curse forbids healing: it revives the fallen
      party: () => party, partyCur: () => cur, partySlot, noHeal: () => !!(RULES && RULES.blocks('noheal')),
      // v418 AB: (Abaddon's Lunar Carapace, Eclipse Requiem and the Ninth Tide's lunar shield, 20g2) a ward in hurtPet, as ELEM's addWard; returns the remover
      addWard: (fn, first) => { if (first) petWards.unshift(fn); else petWards.push(fn); return () => { const i = petWards.indexOf(fn); if (i >= 0) petWards.splice(i, 1); }; },
    }));
    if (typeof HFX !== 'undefined') HFX.bind({ g, me, mons: () => mons, sx, sy, Tz: () => Tz(), low: () => jLow(), calm: () => !!reduceMotion });   /* v703 */
    STAR = DunStar.create({ me, g, mons, eshots, zones, ST: () => ST, shot, hitMon, hitArea, part, ring, boom, zap, bolt: (x, y, color) => bolts.push({ pts: skyBolt(x, y), life: 0.3, max: 0.3, color, w: 5 }), sparks, after, nearestMon, text, banner, flash, shake, hitstop, heal, light, moveEnt, walkPoint, blocked, meteorAt, sfx: api.sfx, sx, sy, Tz: () => Tz(), warn: (x, y, r, life, col, fn) => zones.push({ kind: 'warn', x, y, r, life, max: life, own: 'pet', color: col, fn }), blizzard: t => { blizT = Math.max(blizT, t); }, supernova: r => { supernova = 1; me.inv = 2; novaR = r; }, dragon: d => dragons.push(d), gq: () => DQ });
    /* (an elemental Ultimate in a kit may prepare in idle time before it is cast: Earth's Titan bakes its pictures, 20k2j) */
    for (const m of party) { const u = m.kit && m.kit.kit && m.kit.kit.ult, I = u && u.e8 && ELEM_IMPL[u.e8] && ELEM_IMPL[u.e8].ult[String(u.key || '').slice(3)]; if (I && I.warm) I.warm({ evo: u.evo || 1, T: () => Tz() }); }
    ELEM = DunElem.create({ me, g, mons, eshots, zones, ST: () => ST, pet: () => P,   /* (pet: the party member on the field — moves that end on a party swap compare it; ST is replaced on level-up too) */ shot, hitMon, hitArea, part, ring, boom, zap, bolt: (x, y, color) => bolts.push({ pts: skyBolt(x, y), life: 0.3, max: 0.3, color, w: 5 }), sparks, after, nearestMon, text, banner, flash, negative, shake, hitstop, heal, light, moveEnt, walkPoint, blocked, sfx: api.sfx, sx, sy, Tz: () => Tz(),
      /* (hooks for Light's Salvation, 20k4f) the party, its full heal + revive, its strip slots, the summoned Animas */
      party: () => party, restoreParty, partySlot, animas: () => (AN && AN.S && AN.S.list) || [],
      /* (hook for Light's Love Sanctuary, 20k4i) set or clear the ward that absorbs damage in hurtPet */
      setWard: fn => { petWard = fn || null; },
      /* (hook for Earth's Rock Steady, 20k2g) add one more ward alongside it; returns the remover */
      addWard: (fn, first) => { if (first) petWards.unshift(fn); else petWards.push(fn); return () => { const i = petWards.indexOf(fn); if (i >= 0) petWards.splice(i, 1); }; },
      /* (hook for Dark's Thriller, 20k5j) listen to the pet's normal attacks; returns the unsubscribe; onNormalN counts them */
      onNormal: fn => { normalHooks.push(fn); return () => { const i = normalHooks.indexOf(fn); if (i >= 0) normalHooks.splice(i, 1); }; }, onNormalN: () => normalHooks.length,
      /* (hooks for Light's Sports Car, 20k4p) take or give back the controls (see VEH above); the played pet drawn upright
         with its own sprite at screen X, Y (its feet), no shadow or ground glow, o.maxH capping its height in tiles; line of
         sight; the kit, for the Ult's cooldown */
      vehicle: o => { VEH = o || null; }, los, kit: () => KIT,
      isExp: (x, y) => isExp(x, y),   /* v450 MD: Moby Dick's water spreads only over explored floor (the fog stays) */
      mvMod: (key, k) => { g.mvMods = g.mvMods || {}; if (k == null) delete g.mvMods[key]; else g.mvMods[key] = k; return mvModK(); },   /* (Susano O, 20k5w: see mvModK) */
      /* (hook for Fire's Nidhogg, 20k6g: free flight needs the map's size and raw tiles (tileAt is T_SOLID off the map), and
         whether the stage is drawn by hand (a rift puzzle, trial or gate, or a Super Fiend floor: its walls are too tall to fly over)) */
      air: () => ({ w: MW, h: MH, tile: tileAt, hand: !!((F.rift && (F.rift.gate || F.rift.kind === 'puzzle')) || F.fiend || F.forest /* AF H12 */) }),
      /* (round 4: the car's Jump lands only where the pet could walk back from: the flow field's distance, 9999 = cut off) */
      flowAt: (x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return inMap(tx, ty) ? flow[ty * MW + tx] : 9999; },
      /* (hook for Light's Sports Car, 20k4p, round 3) the car smashes the scenery it drives over, through the game's own
         break paths: a prop on a wall tile (RES: its residue, loot, sound; the tile turns to floor, the minimap repaints it,
         the flow field rebuilds on its own timer) and the pots (breakPot). Which kinds it may smash is the car's list; null
         on a stage drawn by hand (a rift puzzle, trial or gate: its props are its walls) and on a Super Fiend floor */
      carProps: (F.rift && (F.rift.gate || F.rift.kind === 'puzzle')) || F.fiend || F.forest /* AF H12 */ ? null : {
        propAt: (tx, ty) => (RES ? RES.propAt(tx, ty) : null),
        smashProp: (p, quiet) => { if (!RES || !p || p.broken) return false; RES.hitProp(p, 'light', 99, { quiet }); if (p.broken) { if (miniNew.length < 4096) miniNew.push(p.k); else miniNew.full = true; } return !!p.broken; },
        /* (Beast round 3, the user: chests and shrines too) a chest bursts open through breakPot (its full reward, once: a
           broken pot never breaks again); a shrine gives its blessing through useShrine as if the pet had walked onto it
           (only if still unused: once), then is broken (no longer drawn, walked onto or shown on the minimap). Floor keys
           are not pots or shrines and are never touched */
        pots: () => pots, smashPot: p => { if (!p || p.broken) return false; let n = 0; while (!p.broken && n++ < 6) breakPot(p); return true; },
        shrines: () => shrines, smashShrine: s => { if (!s || s.broken) return false; if (!s.used && !me.dead) useShrine(s); s.used = true; s.broken = true; if (typeof BREAK_FX !== 'undefined') BREAK_FX.burst(null, s.x, s.y + 0.3, { kind: 'spent', biome: F.biome, mat: 'stone', quiet: true });   /* v388 D */ return true; } },
      drawPetAt: (c, X2, Y2, o) => { o = o || {}; const T = Tz(), k = (o.maxH && SIZE > o.maxH ? o.maxH / SIZE : 1) * PET_K, h = T * 1.02 * SIZE * k, L2 = petLook();
        drawPetFull(c, X2, Y2, h, { sprites: arc.sprites, form: formOf(P), t: g.t, unit: T * SIZE * k, tile: T, float: false, el: party[cur].el, z: 0, moving: false, walk: 0, flip: o.flip != null ? !!o.flip : me.face < 0, face: o.face || L2.face, pose: Object.assign({}, L2.pose, { moving: false, walk: 0 }), sx: o.sx || 1, sy: o.sy || 1, rot: o.rot || 0 /* (Sports Car's drift: the Dodge's flat roll) */, rig: !me.dead, shadow: false, glow: false, circle: false, alpha: o.alpha }); } });
    /* (v561 WP) the played pet's orbiting weapon (20b5): it reads the pet on the field each frame, so a party swap re-arms it */
    WEAP = typeof DunWeapon !== 'undefined' ? DunWeapon.create({ me, g, mons, pet: () => P, los, solidAt, hitMon, part, ring, sparks, text, shake, sfx: api.sfx, sx, sy, Tz: () => Tz(), size: () => SIZE * PET_K, vehOn, fd: () => FD,
      /* (v604 AK) the Anklets' shooting star: the pet's own walker collider (walls, gaps and ledges, closed doors, the map's edge) and
         the scripted hazards a landing must avoid */
      clear: (x, y, r) => !blocked(x, y, r, 0), hazardAt: (x, y) => hazards.some(h => !h.area && h.x != null && hyp(h.x - x, h.y - y) < 0.62) || zones.some(z => z.hz && z.r && hyp(z.x - x, z.y - y) < z.r + 0.2),
      finHit: (n, m) => psHit(n, m), finDone: n => { if (psF && psF.nid === n) { psF.w = false; } } /* v693 PS */, shotSpeed: () => 11 * (AB.speed || 1), elCol: el => EL(el).color, gq: () => DQ /* v562 WP: its effects join the GPU batch (drawFx runs inside dqBegin..dqEnd) */, boom: (x, y, r, col) => { ring(x, y, 0.1, r, 0.25, col, 0.15); sparks(x, y, col, 10, 5); } }) : null;
    if (typeof PARTY_FX !== 'undefined') { if (party.some(m => m.p.hero) && typeof HERO_DUN !== 'undefined' && HERO_DUN) { PFX = PARTY_FX; PFX.open({ me, g, party: () => party, cur: () => cur, ST: () => ST, moveEnt, heal, noHeal: () => !!(RULES && RULES.blocks('noheal')), spot: partySlot, el: i => (i === cur ? KIT : party[i].kit.kit).normal.el }); } else PARTY_FX.shut(); }   /* v723 */
    if (party.some(m => m.p.hero) && typeof HERO_DUN !== 'undefined' && HERO_DUN) HEROD = (typeof HERO_FIGHT !== 'undefined' && HERO_FIGHT ? HERO_FIGHT : HERO_DUN).create({ jobWhy, jobSwap, ward: fn => { const w = (d, src, o) => fn(d, src && typeof src === 'object' && src.x != null ? src : wornBy, o); petWards.push(w); return () => { const i = petWards.indexOf(w); if (i >= 0) petWards.splice(i, 1); }; } /* v735: a guard of hers (Icicle Stance) in hurtPet: (damage, who struck, o) -> what is left */, me, g, mons, on: () => !!P.hero, auraK: () => auK /* v728 */, mid: true /* v728: this stage lays what stands behind those who fight over the scenery (below) */, el: () => KIT.normal.el, hitMon, part, ring, sparks, text, light, shake, hitstop, flash, after, nearestMon, moveEnt, blocked, los, sfx: api.sfx, sx, sy, Tz: () => Tz(), rand: () => Math.random(), party: () => party, cur: () => cur, elOf: i => (i === cur ? KIT : party[i].kit.kit).normal.el, e8: i => e8Of((i === cur ? KIT : party[i].kit.kit).normal.el), unit: i => Tz() * 1.02 * dunPetSize(party[i].p, formOf(party[i].p)) * PET_K, wall: (x, y) => solidAt(Math.floor(x), Math.floor(y)), banner, slot: i => { g.slotFx = { i, t: g.t }; },
      /* v697 Elemental Encore (31y8): what the button may not cover, when it may light, its face */
      W: () => api.W, Hh: () => api.H, world: (x, y) => toWorld(x, y), eCol: e => (E8[e] || E8.thunder).color, encBase: () => ST.atk * KIT.normal.mult,
      encOff: () => !!(g.won || g.over || me.dead || g.lim || me.cspin || (me.jump && me.jump.kind !== 'hop' && me.jump.kind !== 'hero') || g.intro > 0 || g.bossIntro > 0 || g.cineT > 0 || g.exitIn || g.trialLock || vehOn() || me.ride || me.petAlt || me.swIn || (RIFT && RIFT.hud && RIFT.hud()) || (AN && AN.S && (AN.S.cine || AN.S.circle)) || HEROD.staged),
      encBusy: () => !!(HEROD.lock() || me.jump || me.dodge || me.dash || me.leap || me.spin || me.cspin || me.beam || me.castT > 0 || me.push || me.ank),
      encWarn: (x, y, r) => zones.some(z => z.kind === 'warn' && z.own !== 'pet' && z.r && z.x != null && hyp(sx(z.x) - x, (sy(z.y) - y) / 0.8) < z.r * Tz() + r * 0.4),
      root: m => psRoot(m), encRects: (only, bare) => { const T = Tz(), L = [], C = (x, y, r) => L.push([x - r, y - r, r * 2, r * 2]), W = api.W; const D = btnD(), U = btnU(); C(U.x, U.y, U.r + 10); C(D.x, D.y, D.r + 6); btnSs().forEach(q => C(q.x, q.y, q.r + 4)); if (party.length > 1) { const q = btnSw(); C(q.x, q.y, q.r + 8); } if (jobRow()) { const q = btnJob(); C(q.x, q.y, q.r + 8); } if (jumpShown()) { const q = btnJ(); C(q.x, q.y, q.r + 6); } if (AN && PI.anima) C(58, HB() - 220, 38); C(btnTeam().x, btnTeam().y, 24); L.push([0, 0, 214, 118], [W - 122, 0, 122, 122]); if (touchUI) { const h0 = stickHome(); C(stick.id != null ? stick.ox : h0.x, stick.id != null ? stick.oy : h0.y, STICK_R + 8); if (stick.id != null) C(stick.x, stick.y, 34); } for (const h1 of holds.values()) if (h1 && h1.x != null) C(h1.x, h1.y, 34);
        L.push([sx(me.x) - T * 0.5, sy(me.y) - T * 1.5, T, T * 1.75]); for (const m of mons) { if (m.dead || m.under || m.falling || (only && m !== only && !m.boss && !m.fobj) || (bare && (m.boss || m.fobj || m === only)) /* v702: over a great body it may lie */) continue; const X = sx(m.x), Y = sy(m.y) - (m.z || 0) * T; if (X < -60 || X > W + 60 || Y < -60 || Y > api.H + 60) continue; const r = m.r * T; L.push([X - r, Y - r * 1.5 - 12, r * 2, r * 2.1 + 12]); } for (const z of zones) if (z.kind === 'warn' && z.own !== 'pet' && z.r && z.x != null) L.push([sx(z.x) - z.r * T, sy(z.y) - z.r * T * 0.8, z.r * T * 2, z.r * T * 1.6]); return L; },
      encFace: (c, i, x, y, r, col, e, v) => { SLEEK.btn(c, { x, y, r }, { slot: 'enc', col, ready: true, can: true, noText: true, cd: 0, cdMax: 1 }); SLEEK.gauge(c, { x, y, r: r - 1.5 }, { slot: 'encG', v, n: 1, col }); const s0 = arc.sprites, q = party[i]; if (q && q.sprites) { arc.sprites = q.sprites; try { api.pet(c, x, y + r * 0.66, r * 1.5, { icon: 1 }); } finally { arc.sprites = s0; } }
        const bx = x + r * 0.78, by = y - r * 0.72; c.fillStyle = '#120E26'; c.beginPath(); c.arc(bx, by, 8.5, 0, 6.283); c.fill(); c.strokeStyle = col; c.lineWidth = 1.4; c.stroke(); SLEEK.icon(c, { fire: 'flame', ice: 'snow', wind: 'leaf', thunder: 'bolt' }[e] || 'el_' + e, bx, by, 11.5, 1, null); const w = 50, h = 14, px = x - w / 2, py = y + r - 5; c.fillStyle = 'rgba(14,10,32,.92)'; GFX.rr(c, px, py, w, h, 7); c.fill(); c.strokeStyle = col; c.lineWidth = 1; c.globalAlpha *= 0.9; c.stroke(); SLEEK.label(c, [['ENCORE', '#FFFFFF']], x, py + h / 2, { size: 9, weight: 800 }); if (!touchUI) SLEEK.label(c, [['Q', col]], x, py + h + 8, { size: 9, weight: 800 }); }, psHer: P1 => cur === P1.i || !!g.lim || !party[P1.i], psOff: P1 => cur !== P1.ctl || psBusy() || !party[P1.i] || !!party[P1.i].down, root: psRoot, limitEnd: () => { g.lim = 0; g.normalT = Math.max(g.normalT, 0.12); if (blocked(me.x, me.y, me.r, 0)) unstick(me); },
      view: () => { const T = Tz(), w = api.W / 2 / T, h = api.H / 2 / T; return { x0: cam.x - w, x1: cam.x + w, y0: cam.y - h, y1: cam.y + h }; },
      /* v692 a pet of the party as a guest in a scene: a picture, no body, no turn of its own */ guest: (c, i, x, y, o) => { const m = party[i], fm = formOf(m.p), z0 = dunPetSize(m.p, fm), T = Tz(), h = T * 1.02 * z0 * PET_K; if (!m.sprites || !(o.alpha == null || o.alpha > 0.02)) return; drawPetFull(c, sx(x), sy(y) + T * 0.18, h, { sprites: m.sprites, form: fm, t: g.t, unit: T * z0 * PET_K, tile: T, float: false, el: m.el, z: (o.z || 0) * T, flip: o.face < 0, face: 'happy', rot: o.rot || 0, sx: o.sx || 1, sy: o.sy || 1, alpha: o.alpha == null ? 1 : o.alpha, circle: false, lights: false, glow: true, breathe: false }); },
      breakAll: (x, y, r) => { hitPots(x, y, r * 0.8); if (RES) RES.areaHit(x, y, r * 0.8, 0, { el: KIT.normal.el, src: 'ult', react: false }); } /* v686 */, break_: (x, y, r2, a) => { hitPots(x, y, Math.min(1.3, r2)); if (RES) RES.arcHit(me.x, me.y, r2, a, 1.15, KIT.normal.el, 1); } });   /* v682 HERO (31y4) */
    RES = DunResidue.create({ me, g, mons, props: propList, M, T_FLOOR, EL, e8Of, REACT_NAME: (a, b) => (REACTIONS[pairKey(a, b)] || {}).name, ST: () => ST, hitMon, part, boom, ring, sparks, text, light, drop, sfx: api.sfx, sx, sy, Tz: () => Tz() });
    if (typeof BREAK_FX !== 'undefined') BREAK_FX.bind({ me, g, sx, sy, Tz: () => Tz(), TS: () => TS, SK: () => SK(), W: () => api.W, H: () => api.H, tile: tileAt, shake, hitstop, light, sfx: api.sfx });   // v388 D: the shared destruction effect (20b2)
    RX = DunReact.create({ me, g, mons, eshots, ST: () => ST, AB: () => AB, hitMon, text, part, boom: (x, y, r, col, core, o) => { if (HEROD && HEROD.staged) { ring(x, y, 0.2, r, 0.35, col, 0.2); sparks(x, y, col, 8, 6); } else boom(x, y, r, col, core, o); } /* (v692 LB: a reaction inside the party's Limit keeps its blow and its name, not its cloud over the scene) */, zap, bolt: (x, y, color) => bolts.push({ pts: skyBolt(x, y), life: 0.3, max: 0.3, color, w: 5 }), sparks, ring, light, drop, heal, banner, sfx: api.sfx, sx, sy, Tz: () => Tz() });
    RULES = F.band ? DunRules.create({ F, M, me, g, mons, R, spawnMon, lesserBoss, walkPoint, freeSpot, after, banner, flash, text, ring, part, sparks, boom, shake, drop, heal, gainMP, ST: () => ST, sfx: api.sfx, sx, sy, Tz: () => Tz() }) : null;
    const RIFTX = F.rift || F.forest ? { zones: F.rift && !F.rift.gate && /^(garden|dunes|sepulchre|aurora|yuggoth|library|moon)$/.test(F.rift.id) ? zones : undefined /* v654 HD: the parts of Rifts 2, 3 and 4 that paint a warning as one soft red area and a stopped patch as a clock (335b, 345b, 375b) read X.zones, which was never handed over: the engine's outlined circles showed instead */, TS: () => TS, SK: () => Math.min(arc.dpr || 1, 2) /* (SK's own words: the const SK is made below, and a rift's stage asks while it is being made) */, eshots, /* v639 HD: how sharp the screen is (31a HD.res: without them every HD picture was painted at 1 x), and the monsters' shots (31b5b draws the leeches' droplets) */ F, M, me, g, mons, R, shots, party: () => party, partyCur: () => cur, petK: () => PET_K /* v388 R: the sealing draws the whole party */, spawnMon, lesserBoss, freeSpot, walkPoint, blocked, los, after, banner, flash, text, ring, part, sparks, boom, shake, light, drop, heal, gainMP, hurtPet, wipeParty /* v468 GB: the Gemini Gate's Absolute Paradox wipes the party through the existing Game Over */, hitMon, hitArea, warn: warnZone, zone: z => zones.push(z), eshot, lob, ringWave, slam, pull: X.pull, push: X.push, beamFx: X.beamFx, ST: () => ST, sfx: api.sfx, sx, sy, Tz: () => Tz(), W: () => api.W, H: () => api.H,
      retile: () => { staleChunks(); flowT = 0; miniNew.length = 0; expV++; }, isExp: (x, y) => isExp(x, y) /* v481 CE: a rift's GPU light shown only where the floor is explored (20zo3b's prism crystals) */, winStage, unstick, splash: X.splash, slash: X.slash, say: X.say, inCone, inLine, moveEnt, bolt: X.bolt, get rift() { return RIFT; }, finishWin: () => finishWin(), vehOn: () => vehOn(), elemH: () => (ELEM ? ELEM.H : null) /* v719: Rift 6's war walker (394x) takes the controls as the Sports Car does */, props: propList, breakable: o => (RES ? RES.addExtra(o) : null), propBody: (p, hw, h) => { if (RES) RES.setBody(p, hw, h); }, hitBreakable: (p, n, el) => (RES ? RES.hitProp(p, el, n || 1) : false) /* v491 ZP: a stage's extra breakables, prop bodies, a hit */,setTile: (x, y, t) => { G[y * MW + x] = t; try { dirtyTile(x, y); } catch (e) {} }, prepTiles: list => prepTiles(list), tileAt: (x, y) => G[y * MW + x], killMon, get boss() { return g.boss; } } : null;
    /* AF (5.4): the forest's module gets what a rift's gets, and (H9): the screen and the camera, the keys and the stick, the lists a floor-aware
       rule must read (zones, enemy shots, pickups), the monsters' own API (ai), boss making with a level's floor (makeBoss(B, { lesser, F, name })),
       the ground painter's cache (warmView, stale), the flow field (flowAt), the run's loot (takeLoot) and the stage's end (finish, result) */
    RIFT = F.rift ? DunRift.create(RIFTX) : F.forest ? (FR = AF.game.create(Object.assign(RIFTX, { api, cam, keys: api.keys, stick: () => stickVec(), zones, eshots, picks, ai: X, makeBoss, nearestMon, aggroPack, gainXP, hitstop,
      jumpAir, size: () => SIZE, TS: () => TS, SK: () => SK(), toWorld: (x, y) => toWorld(x, y), warmView: (z, x, y, secs) => warmView(z, x, y, secs), stale: (x, y) => { if (x != null) dirtyTile(x, y); staleChunks(); } /* FA: with a tile, only the pictures it touches */, flowAt: (x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return inMap(tx, ty) ? flow[ty * MW + tx] : 9999; },
      takeLoot: () => takeLoot(), collectAll: () => collectAll(), hud: o => api.hud(o), finish: (win, msg) => api.finish(!!win, result(!!win, msg || '')), anima: () => AN, vehOn: () => vehOn() }))) : null;
    if (RULES && RULES.blocks('nosummon') && AN) { AN.ready = () => false; AN.summon = () => { text(me.x, me.y - 1.1, 'Cursed: no summons', '#E07BF0', 13); api.sfx.wrong(); }; }
    const FD = F.fiend ? DunFiend.create({ F, M, me, g, mons, eshots, ST: () => ST, AB: () => AB, e8Of, zone: z => zones.push(z), sfx: api.sfx, spawnMon, walkPoint, moveEnt, blocked, los, hurtPet, wipeParty, hitMon, eshot, banner, flash, shake, boom, ring, sparks, part, text, light, drop, heal, gainMP, after, zap,
      bolt: (x, y, color) => bolts.push({ pts: skyBolt(x, y), life: 0.3, max: 0.3, color, w: 5 }), sx, sy, Tz: () => Tz(), W: () => api.W, H: () => api.H, me }) : null;
    function updMon(m, dt) {
      m.t += dt; if (m.curseT > 0) m.curseT -= dt; m.ph = (m.ph + dt * (DunArt.NF[m.type] === 6 ? 2.2 : 1.6)) % 1;
      m.flash = Math.max(0, m.flash - dt); m.atkCd = Math.max(0, m.atkCd - dt * (m.wornUntil > g.t && !m.boss ? 0.8 : 1)); m.hitSq = Math.max(0, m.hitSq - dt * 6); m.blockCd = (m.blockCd || 0) - dt; if (m.hasted > 0) m.hasted -= dt;
      if (m.falling != null) { m.falling -= dt; if (m.falling <= 0) killMon(m, false, 'fell'); return; }
      // statuses
      if (m.burn > 0) { m.burn -= dt; m.burnTick = (m.burnTick || 0) - dt; if (m.burnTick <= 0) { m.burnTick = 0.5; hitMon(m, m.burnD * 0.5, { dot: true, dotC: '#FFB066' }); if (Math.random() < 0.8) part({ kind: 'ember', x: m.x + (Math.random() - 0.5) * m.r, y: m.y - m.r * 0.5, vx: 0, vy: -2, life: 0.5, max: 0.5, size: 3, color: '#FF9F43' }); } }
      if (m.venom > 0 && !m.dead) { m.venomT -= dt; m.venTick = (m.venTick || 0) - dt; if (m.venTick <= 0) { m.venTick = 0.6; hitMon(m, ST.atk * 0.1 * m.venom * 0.6, { dot: true, dotC: '#B6F09C' }); } if (m.venomT <= 0) m.venom = 0; }
      if (m.dead) return;
      if (m.fobj) { if (FD) FD.updObj(m, dt); return; }
      m.chill = Math.max(0, m.chill - dt); if (m.sandT > 0) m.sandT -= dt; /* (sandT: Gilded Quicksand's own 40% slow, no frost tint) */ m.freeze = Math.max(0, m.freeze - dt); m.stun = Math.max(0, m.stun - dt);
      if (m.fearT > 0) m.fearT -= dt;   // (fear, set by Dark's Dead Scream, 20k5k: see the hook below)
      if (m.kbx || m.kby) {
        if (m.mv === 2) { m.x += m.kbx * dt; m.y += m.kby * dt; } else moveEnt(m, m.kbx * dt, m.kby * dt, 1);
        m.kbx *= Math.pow(0.02, dt); m.kby *= Math.pow(0.02, dt); if (Math.abs(m.kbx) + Math.abs(m.kby) < 0.05) m.kbx = m.kby = 0;
        if (!m.boss && m.mv === 0 && gapAt(Math.floor(m.x), Math.floor(m.y)) && !m.hop && !(FR && FR.holds(m)) /* AF H6: on a walkway over the gap */) { m.falling = 0.55; m.fallGap = M.BI[Math.floor(m.y) * MW + Math.floor(m.x)]; aggroPack(m); return; }
        if (m.mv === 0 && !m.hop && blocked(m.x, m.y, m.r, 0)) settle(m, 0);
      }
      if (m.mv === 0 && !m.hop && walkAt(Math.floor(m.x), Math.floor(m.y))) { m.wx = m.x; m.wy = m.y; }
      if (m.mv !== 2 && m.aggro && !m.boss && !m.still && !m.hop && !m.af /* AF H6: a forest body is never teleported beside the pet */) {
        const tk = Math.floor(m.y) * MW + Math.floor(m.x), d0 = hyp(me.x - m.x, me.y - m.y);
        const far = d0 < 14 && (m.mv === 0 ? flow[tk] >= 9999 : (d0 > 6 && flow[tk] >= 9999 && ((m.losT = (m.losT || 0) - dt) > 0 ? m.losOk === false : (m.losT = 0.5, (m.losOk = los(m.x, m.y, me.x, me.y)) === false))));
        m.lostT = far ? (m.lostT || 0) + dt : 0;
        if (m.lostT > 5) { m.lostT = 0; const p = walkPoint(me.x + (Math.random() - 0.5) * 6, me.y + (Math.random() - 0.5) * 6, m); if (flow[Math.floor(p.y) * MW + Math.floor(p.x)] < 9999) { sparks(m.x, m.y, '#B39CFF', 10, 4); m.x = p.x; m.y = p.y; ring(m.x, m.y, 0.2, 1.2, 0.3, '#B39CFF'); } }
      }
      if (m.boss) { updBoss(m, dt); return; }
      const held = m.freeze > 0 || m.stun > 0 || g.stopT > 0 || g.cineT > 0 || m.liftZ > 0.2;   /* (liftZ: held up in Pandemonium's eye, 20k3i) */
      /* (Winds of Oblivion, 20k3k: a Windworn monster's timers, attacks included, run at 0.8 and its walking speed (A.sp) a
         further 0.875, so it walks at 0.7; bosses keep their own timing and steps) */
      const worn = m.wornUntil > g.t;
      const slow = (m.curseT > 0 ? 0.7 : 1) * (m.chill > 0 ? 0.55 : 1) * (m.sandT > 0 ? 0.6 : 1) * (g.warpT > 0 ? 0.3 : 1) * (m.hasted > 0 ? 1.35 : 1) * (worn ? 0.8 : 1) * (PFX ? PFX.slowK(m) : 1);
      const dx = me.x - m.x, dy = me.y - m.y, d = hyp(dx, dy) || 0.001;
      if (!m.aggro) {
        if (m.type === 'gremlin') { m.aggro = true; return; }
        if (FR && m.af) { FR.idle(m, dt, d); return; }   /* AF H6: a forest body grazes, patrols and rouses by its pack's rule, not by the 7 tiles */
        if (d < 7 && (m.mv === 2 || los(m.x, m.y, me.x, me.y))) aggroPack(m);
        return;
      }
      if (held) return;
      // fear (Dark's Dead Scream, 20k5k): while m.fearT > 0 the monster flees from the point that frightened it
      // (m.fearX, m.fearY) and does not attack; the move never sets it on a boss or a fixed monster
      if (m.fearT > 0 && !m.still) { const fx = m.x - (m.fearX != null ? m.fearX : me.x), fy = m.y - (m.fearY != null ? m.fearY : me.y), fd = hyp(fx, fy) || 1, v = (m.spd || 1) * 0.9 * dt * slow; moveEnt(m, fx / fd * v, fy / fd * v); m.face = fx >= 0 ? 1 : -1; m.moved = true; return; }
      if (m.ultFx > 0) m.ultFx -= dt;
      const frostAura = g.pw.frost && d < 3 + g.pw.frost * 0.5 ? 0.55 : 1;
      m.cd -= dt * slow;
      const mud = m.mv === 0 && tileAt(Math.floor(m.x), Math.floor(m.y)) === T_MUD ? 0.6 : 1;
      const x0 = m.x, y0 = m.y;
      let losC = null;
      m.flank = (m.flank || 0) + dt * 0.25;
      const A = {
        dt: dt * slow * frostAura, dx, dy, d, a: Math.atan2(dy, dx), ux: dx / d, uy: dy / d, sp: m.spd * mud * (g.bloodT > 0 ? 1.3 : 1) * (worn ? 0.875 : 1) * (m.brandSlow > 0 ? 1 - m.brandSlow : 1) * (m.ffSlow > 0 ? 1 - m.ffSlow : 1),   /* (and Featherfall Curse, 20k3n: 0.2, never a boss) */   /* (Witch's Brand, 20k5u: walking speed only; bosses returned above, so they keep their scripted movement) */
        los: () => (losC == null ? (losC = m.mv === 2 || los(m.x, m.y, me.x, me.y)) : losC),
        steer: (spd) => {
          let tx = me.x, ty = me.y;
          if (m.mv !== 2 && !(d < 5 && A.los())) { const s = flowStep(m); if (s) { tx = s[0]; ty = s[1]; } }
          else if (d > 1.7 && d < 6 && !m.still) { tx = me.x + Math.cos(m.flank) * 1.15; ty = me.y + Math.sin(m.flank) * 1.15; }
          const ddx = tx - m.x, ddy = ty - m.y, dd = hyp(ddx, ddy) || 1;
          moveEnt(m, ddx / dd * spd * dt * slow * frostAura, ddy / dd * spd * dt * slow * frostAura);
          m.face = ddx >= 0 ? 1 : -1;
        },
      };
      const busy = DunAI.kit(m, A, X);
      if (!busy) { const ai = DunAI.mon[m.type]; if (ai) ai(m, A, X); }
      if (PFX && PFX.rooted(m) && !m.hop) { m.x = x0; m.y = y0; }   /* v723: held where it stands; it can still strike */
      m.moved = hyp(m.x - x0, m.y - y0) > 0.001;
      if (m.affixes) for (const a of m.affixes) DunAI.affix(m, A, X, a);
      if (!m.still && m.type !== 'gremlin' && !m.pile && m.atkCd <= 0 && d < m.r + me.r + 0.05 && m.fuse == null && !(m.z > 0.3) && !m.hop) { hurtPet(m.dmg, m); m.atkCd = 0.9; m.kbx -= dx / d * 2; m.kby -= dy / d * 2; }
      if (!m.face || Math.abs(dx) > 0.2) m.face = dx >= 0 ? 1 : -1;
    }
    function updBoss(m, dt) {
      if (m.fiend) { if (FD) FD.updBoss(m, dt); return; }
      if (FR && m.af) { FR.boss(m, dt); return; }   /* AF H6: a roaming mini-boss: its own move runner (30g) */
      if (m.lesser && !m.aggro) { if (hyp(me.x - m.x, me.y - m.y) < 9 && los(m.x, m.y, me.x, me.y)) { m.aggro = true; if (!m.belBeast) { if (!m.brute) banner(m.bname.toUpperCase(), 'A lesser boss', m.glow || '#FF9F43', 1.6); ring(m.x, m.y, 0.3, 4, 0.7, m.glow || '#FF9F43', 0.35); api.sfx.hum(); } /* v639 HD guards: a beast at a gate is announced once, by name, as it wakes (20zz9 wake) */ } else return; }
      const B = m.bk, dx = me.x - m.x, dy = me.y - m.y, d = hyp(dx, dy) || 1, a = Math.atan2(dy, dx);
      if (m.act === 'enter') {
        // it drops out of the sky (or bursts from the ground) during the intro
        const u = clamp((g.bossIntro - 1.3) / 1.2, 0, 1);
        if (!m.landed) { m.z = u * 7; if (u <= 0) { m.landed = true; m.z = 0; unstick(m); boom(m.x, m.y, 2.6, m.glow || '#FFE37A', '#FFFFFF', { n: 30, shake: 14, smoke: 10 }); flash(0.3, m.glow); api.sfx.crash(); if (hyp(me.x - m.x, me.y - m.y) < m.r * 1.6 + me.r) hurtPet(m.dmg * 0.8, m); } }
        if (g.bossIntro <= 0) { m.act = 'move'; m.cd = 1.0; }
        return;
      }
      const q = Math.floor(clamp(m.hp / m.maxhp, 0, 1) * 4);
      if (m.lastQ == null) m.lastQ = q;
      if (q < m.lastQ) { m.lastQ = q; if (q > 0) { drop('hp', m.x, m.y); drop('mp', m.x, m.y); drop('coin', m.x, m.y); text(m.x, m.y - m.r - 0.6, 'Orbs!', '#FF8FB1', 14); } }
      const rage = (p, label, col) => { m.phase = p; banner(label, m.bname, col, 1.4, true); flash(0.4, col); shake(10, 0.5); ring(m.x, m.y, 0.3, 5, 0.6, col, 0.4); api.sfx.hum(); m.act = 'move'; m.cd = 0.8; m.bites = null; m.under = false; m.laser = null; m.z = 0; };
      if (m.phase === 1 && m.hp < m.maxhp * 0.66) rage(2, 'ENRAGED!', '#FF5C5C');
      else if (m.phase === 2 && m.hp < m.maxhp * 0.33) rage(3, 'FRENZY!', '#E07BF0');
      const held = g.stopT > 0 || g.cineT > 0 || (m.stun > 0 && m.act === 'move');
      if (held) return;
      const slow = (m.curseT > 0 ? 0.8 : 1) * (m.chill > 0 ? 0.7 : 1) * (m.sandT > 0 ? 0.6 : 1) * (g.warpT > 0 ? 0.35 : 1) * (PFX ? PFX.slowK(m) : 1), fast = m.phase === 3 ? 1.55 : m.phase === 2 ? 1.25 : 1;
      m.actT += dt * slow; m.cd -= dt * slow * fast;
      if (m.bites) m.bites.forEach(b => { if (b && b.snap > 0) b.snap -= dt; });
      const A = {
        dt: dt * slow, dx, dy, d, a, ux: dx / d, uy: dy / d, sp: B.spd,
        los: () => los(m.x, m.y, me.x, me.y),
        walk: s => { const st2 = !(d < 6 && los(m.x, m.y, me.x, me.y)) && flowStep(m); const tx = st2 ? st2[0] : me.x, ty = st2 ? st2[1] : me.y, ddx = tx - m.x, ddy = ty - m.y, dd = hyp(ddx, ddy) || 1; moveEnt(m, ddx / dd * s * slow * dt * (m.phase === 3 ? 1.2 : 1), ddy / dd * s * slow * dt * (m.phase === 3 ? 1.2 : 1)); m.face = ddx >= 0 ? 1 : -1; },
      };
      A.steer = A.walk;
      if (m.stunT > 0 && m.act !== 'stunned') { m.stunT -= dt; return; }
      (DunAI.boss[B.ai || B.id] || DunAI.boss.king)(m, A, X, B);
      if ((m.act === 'move' || m.act === 'spit' || m.act === 'summon') && !m.under) { if (d < m.r + me.r && m.atkCd <= 0 && !(m.z > 0.5)) { hurtPet(m.dmg, m); m.atkCd = 0.8; } }
    }
    function bossDeath(m) {
      matDrop(m.x, m.y, 'boss');   /* v564 WP: a boss's materials (one of the rarest its floor allows) */
      if (RIFT && RIFT.onBossDeath(m)) return;   // (a rift's last boss: the sealing follows)
      // four guardians: the floor is won only when the last falls; till then the next takes the health bar
      const others = mons.filter(q => q !== m && q.boss && !q.dead && !q.lesser);
      if (others.length) { g.bossDown = (g.bossDown || 0) + 1; g.boss = others[0]; g.bossShow = null; flash(0.5, '#FFFFFF'); hitstop(0.08); banner('GUARDIAN DOWN', `${m.bname} · ${others.length} left`, '#FFE37A', 2, true); for (let i = 0; i < 6; i++) after(i * 0.12, () => boom(m.x + (Math.random() - 0.5) * m.r * 2, m.y + (Math.random() - 0.5) * m.r * 2, 1.4, i % 2 ? (m.glow || '#FFE37A') : '#FFE37A', '#FFFFFF', { n: 16, shake: 8 })); for (let i = 0; i < 10; i++) drop(i % 5 === 0 ? 'hp' : i % 4 === 0 ? 'mp' : 'coin', m.x, m.y); if (accChance(0.4)) dropAcc(m.x, m.y, { bonus: 10 }); gainXP(m.xp, m.x, m.y); api.sfx.crash(); return; }
      // a Super Fiend may stage its own ending (the last guardian's rings breaking, its serpent coming down to rest at dawn)
      const E = m.fiend && FD && FD.ending ? FD.ending(m) : null;
      g.slowT = E ? (E.slow || 0) : 1.6; g.won = true; flash(0.9, '#FFFFFF'); hitstop(0.12);
      if (E) after(E.bannerAt || 0, () => banner(E.title, E.sub || '', E.col || '#FFE37A', 3.4, true));
      else banner(m.fiend ? 'SUPER FIEND SLAIN!' : m.mini ? 'FLOOR BOSS DOWN!' : 'BOSS DEFEATED!', m.bname, '#FFE37A', 2.6, true);
      if (!(E && E.quiet)) for (let i = 0; i < 8; i++) after(i * 0.13, () => boom(m.x + (Math.random() - 0.5) * m.r * 2, m.y + (Math.random() - 0.5) * m.r * 2, 1.4 + Math.random(), i % 2 ? (m.glow || '#FFE37A') : '#FFE37A', '#FFFFFF', { n: 18, shake: 10 }));
      after(1.1, () => { if (!(E && E.quiet)) boom(m.x, m.y, 4, '#FFFFFF', '#FFE37A', { n: 60, shake: 18, smoke: 12 }); for (let i = 0; i < (m.mini ? 16 : 26); i++) drop(i % 6 === 0 ? 'hp' : i % 7 === 0 ? 'mp' : 'coin', m.x, m.y); if (m.fiend) for (let i = 0; i < 24; i++) drop('coin', m.x, m.y); if (m.fiend || Math.random() < (m.mini ? 0.3 : 0.55)) drop('gem', m.x, m.y); if (m.fiend) { for (let i = 0, na = accChance(0.5) ? 3 : 2; i < na; i++) dropAcc(m.x, m.y, { bonus: 40, min: 2 }); } else if (F.boss && !m.mini) { dropAcc(m.x, m.y, { bonus: 16, min: 1 }); if (accChance(0.35)) dropAcc(m.x, m.y, { bonus: 16 }); } else if (accChance(0.4)) dropAcc(m.x, m.y, { bonus: 10 }); for (let i = 0, nf = m.fiend ? 4 : m.mini ? 2 : 3; i < nf; i++) drop('food', m.x, m.y, wkeyR(Math.random, BOSS_FOOD)); mons.forEach(o => { if (!o.dead) killMon(o); }); });
      gainXP(m.xp, m.x, m.y);
      if (E) after(E.fanfareAt || 0, () => api.sfx.fanfare()); else api.sfx.fanfare();
      after(E ? (E.delay || 3.4) : 3.4, () => finishWin());
    }
    function finishWin() { if (g.over) return; g.over = true; if (WEAP) WEAP.end(); collectAll(); api.finish(true, result(true)); }
    // a rift section done: the way on taken
    function winStage() { if (g.won) return; g.won = true; g.slowT = 0.8; const ex = RIFT && RIFT.exit, walk = ex && !me.dead && hyp(me.x - ex.x, me.y - ex.y) < 3; if (walk) exitWalk(ex); /* v388 E: the walk into the door */ flash(walk ? 0.18 : 0.5, '#FFFFFF'); banner(F.rift && F.rift.gate ? 'TRIAL COMPLETE' : 'SECTION CLEAR', F.rift ? F.rift.name : '', '#8FE0A6', 2.4, true); api.sfx.fanfare(); heal(ST.hp * 0.2, true); gainMP(20); after(2.2, () => finishWin()); }
    /* (v388 E: the pet walks into the doorway) taking an exit, the pet no longer pops out of sight: it keeps walking into the
       door's mouth for about 0.8 s (the clock's real time: the win's slow-motion does not drag it), darkening into a
       silhouette and fading from the feet up as the doorway's dark swallows it (drawPetSwallowed). The win itself is
       unchanged (g.won at once, so every input is locked and nothing can hurt the pet; the end panel at the same 2.2 s) */
    function exitWalk(ex) { const d = hyp(ex.x - me.x, ex.y - 0.85 - me.y); me.dodge = me.dash = me.leap = me.push = me.spin = me.beam = me.ank = null; me.inv = 0; me.z = 0;
      g.exitIn = { t: 0, dur: clamp(d / 2.4, 0.65, 0.9), x0: me.x, y0: me.y, tx: ex.x, ty: ex.y - 0.85, ex }; }
    function exitWalkTick(dt) { const E = g.exitIn; if (!E || me.dead) return; E.t += dt; const u = clamp(E.t / E.dur, 0, 1), k = u * u * (3 - 2 * u) * 0.35 + u * 0.65, nx = E.x0 + (E.tx - E.x0) * k, ny = E.y0 + (E.ty - E.y0) * k;
      if (u < 1) { const vx = nx - me.x, vy = ny - me.y, vv = hyp(vx, vy); if (vv > 1e-4) { me.ax = vx / vv; me.ay = vy / vv; if (Math.abs(vx) > vv * 0.3) me.face = vx > 0 ? 1 : -1; } me.vx = vx / Math.max(dt, 1e-3); me.vy = vy / Math.max(dt, 1e-3); me.bob += dt * 12; me.wph = (me.wph || 0) + dt * 9; }
      else { me.vx = me.vy = 0; } me.x = nx; me.y = ny; me.inv = 0; }
    /* how far the pet is into the dark: 0 at the door's foot .. 1 gone */
    const exitK = () => (g.exitIn ? clamp(g.exitIn.t / g.exitIn.dur, 0, 1) : 0);
    // a won floor sweeps up whatever is still lying on it, accessories too
    function takeLoot() { const r = { coins: g.coins, gems: g.gems.slice(), accs: g.accs.slice(), mats: (g.mats || []).slice(), kills: g.kills, xp: g.xp, food: Object.assign({}, g.food) }; g.coins = 0; g.gems.length = 0; g.accs.length = 0; if (g.mats) g.mats.length = 0; g.kills = 0; g.xp = 0; g.food = {}; return r; }   /* AF H9 */
    function collectAll() { for (const p of picks) { if (p.got) continue; if (p.kind === 'coin') g.coins += Math.round(p.v * (g.buff.fortune > 0 ? 2 : 1) * (1 + accK('gold'))); if (p.kind === 'gem') g.gems.push(p.gem); if (p.kind === 'food') gotFood(p.food); if (p.kind === 'acc') g.accs.push(p.acc); if (p.kind === 'ore') gotMat(p.mat); } picks.length = 0; }
    function gotFood(k) { st.pantry[k] = Math.min(999, (st.pantry[k] || 0) + 1); g.food[k] = (g.food[k] || 0) + 1; }

    /* ---------- shrines, hazards and the loot gremlin ---------- */
    function useShrine(s) {
      s.used = true;
      const S = SHRINES[s.kind];
      g.buff[s.kind] = S.t;
      if (s.kind === 'guardian') { g.guardMax = ST.hp * 0.4; g.guardHP = g.guardMax; }
      banner(`${S.name.toUpperCase()} SHRINE`, S.desc, S.color, 1.8, true);
      boom(s.x, s.y - 0.5, 2, S.color, '#FFFFFF', { n: 24, shake: 5 }); flash(0.25, S.color); if (self.RELICS) RELICS.burst(s.x, s.y, S.color, 1);   /* v398 PR */
      for (let i = 0; i < 24; i++) part({ kind: 'ember', x: s.x + (Math.random() - 0.5), y: s.y - Math.random() * 1.2, vx: (Math.random() - 0.5) * 1.5, vy: -3 - Math.random() * 3, life: 1, max: 1, size: 3 + Math.random() * 3, color: S.color });
      api.sfx.fanfare();
    }
    const spikeTell = () => !!(self.TRAP_ART && TRAP_ART.tell());   /* v443 SB: a spike plate's tell is its painted picture's glow (glow only; without the GPU painter the old circle) */
    const HZ_COL = { holy: '#FFD447', hands: '#B07CF0', icicle: '#BFEFFF', laser: '#4DF0FF', sandspout: '#FFD88A', steamvent: '#E8F0F8', pollen: '#FFE37A', icespikes: '#BFEFFF', thorns: '#6CC15A' };
    function hazardTick(h, dt) {
      const near = hyp(me.x - (h.x || me.x), me.y - (h.y || me.y)) < 10;
      const fam = h.fam || HAZ_FAMILY[h.kind] || (h.area ? 'area' : 'spikes');
      if (h.area) {
        const inRoom = M.RM[Math.floor(me.y) * MW + Math.floor(me.x)] === h.room;
        if (!inRoom || g.intro > 0) return;
        h.t -= dt;
        if (h.t > 0) return;
        h.t = 2.6 + Math.random() * 1.4;
        const n = F.n >= 12 ? 2 : 1, dmg = 11 * F.dmgMul, kind = h.kind, col = HZ_COL[kind] || '#FF4D6D';
        if (kind === 'laser') {
          // a security grid: a laser line sweeps through the room
          const x = me.x + (Math.random() - 0.5) * 2, y = me.y + (Math.random() - 0.5) * 2, a = Math.random() * 6.283, len = M.clipLen ? M.clipLen(x, y, a, 5) : 5;   /* v488 WC: held to the island floor it sweeps (Rift 12's islands, 20zzk3d: never out over the abyss) */
          if (!(len >= 1)) return; let hd = null;   /* v654 HD: (Rift 4's observatory is dealt this one, Rift 12's land having its name: a star that runs along a meridian, 373c) */
          warnZone({ shape: 'line', x: x - Math.cos(a) * len, y: y - Math.sin(a) * len, a, len: len * 2, w: 0.6, life: 1.0, max: 1.0, color: col, drawn: (self.YUG_PROPS ? YUG_PROPS.lineTell(x - Math.cos(a) * len, y - Math.sin(a) * len, a, len * 2, 0.6, 1.0) : undefined) /* v472 YE: in the Yuggoth Engine its tell is a glow along the line (20u6d) */ || (self.LIB_PROPS ? LIB_PROPS.lineTell(x - Math.cos(a) * len, y - Math.sin(a) * len, a, len * 2, 0.6, 1.0) : undefined) /* v474 LE: in the Library a line of script light (20zb3) */ || (self.MOON_PROPS ? MOON_PROPS.lineTell(x - Math.cos(a) * len, y - Math.sin(a) * len, a, len * 2, 0.6, 1.0) : undefined) /* v476 HE: on the Hollow Moon a fracture of moonlight (20zi3) */ || (self.BAS_PROPS ? BAS_PROPS.lineTell(x - Math.cos(a) * len, y - Math.sin(a) * len, a, len * 2, 0.6, 1.0) : undefined) /* v478 BE: in the Basilica a gaze line of red light (20zt3) */ || (self.COL_PROPS ? COL_PROPS.lineTell(x - Math.cos(a) * len, y - Math.sin(a) * len, a, len * 2, 0.6, 1.0) : undefined) /* v481 CE: in the Sea of Fallen Colours a line of light kindling (20zo3) */ || (self.CHO_PROPS ? CHO_PROPS.lineTell(x - Math.cos(a) * len, y - Math.sin(a) * len, a, len * 2, 0.6, 1.0) : undefined) /* v482 KE: in the Choir a line of coral light kindling (20zy3) */, fn: () => { const own = hd && HAZ_HD.hit(hd); if (!own) X.beamFx(x - Math.cos(a) * len, y - Math.sin(a) * len, a, len * 2, col); if (inLine(x - Math.cos(a) * len, y - Math.sin(a) * len, a, len * 2, 0.6)) hurtPet(dmg, null, GND /* v490 JB: the room's floor laser */); for (const m of mons) if (!m.dead && !m.boss) { const rx = m.x - x, ry = m.y - y, of = Math.abs(-rx * Math.sin(a) + ry * Math.cos(a)); if (of < 0.5 + m.r && Math.abs(rx * Math.cos(a) + ry * Math.sin(a)) < len) hitMon(m, dmg * 2, { el: 'spark', src: 'hazard' }); } if (!own) api.sfx.crash(); } }); if (self.HAZ_HD) hd = HAZ_HD.warn(kind, zones[zones.length - 1]);
          return;
        }
        for (let i = 0; i < n; i++) {
          const x = me.x + (Math.random() - 0.5) * 3.5, y = me.y + (Math.random() - 0.5) * 3.5;
          if (!walkAt(Math.floor(x), Math.floor(y))) continue;
          let hd = null;   /* v654 HD: (the land's own picture of it, 31b11: what falls, strikes and stays is painted there) */
          warnZone({ x, y, r: 1.05, life: 1.0, max: 1.0, color: col, hz: kind, fn: () => {
            if (hyp(me.x - x, me.y - y) < 1.05 + me.r) hurtPet(dmg, null);
            for (const m of mons) if (!m.dead && !m.boss && hyp(m.x - x, m.y - y) < 1.05 + m.r) hitMon(m, dmg * 2, { el: 'spark', src: 'hazard' });
            if (hd && HAZ_HD.hit(hd)) light(x, y, 2.5, 0.3);
            else if (kind === 'holy') { part({ kind: 'pillar', x, y, vx: 0, vy: 0, life: 0.45, max: 0.45, size: 1.05, color: '#FFF3B0' }); sparks(x, y, '#FFE37A', 10, 5); light(x, y, 2.5, 0.3); api.sfx.sparkle(); }
            else if (kind === 'hands') { part({ kind: 'hand', x, y, vx: 0, vy: 0, life: 0.6, max: 0.6, size: 1, color: '#3B2F63' }); sparks(x, y, '#B07CF0', 10, 4); api.sfx.thud(); }
            else { boom(x, y, 1.05, kind === 'icicle' ? '#BFEFFF' : '#B7836B', '#FFFFFF', { n: 10, shake: 4, smoke: 3 }); for (let j = 0; j < 6; j++) { const aa = Math.random() * 6.283; part({ kind: 'shard', x, y, vx: Math.cos(aa) * 4, vy: Math.sin(aa) * 4 - 2, g: 9, life: 0.6, max: 0.6, size: 5, rot: aa, vr: 9, color: kind === 'icicle' ? '#DDF6FF' : kind === 'stalactite' ? '#7A7590' : '#8C7B6B' }); } api.sfx.crash(); }
          } });
          if (self.HAZ_HD) hd = HAZ_HD.warn(kind, zones[zones.length - 1]);
          if (!hd && kind !== 'holy' && kind !== 'hands') part({ kind: kind === 'icicle' ? 'iciclefall' : 'rockfall', x, y, vx: 0, vy: 0, life: 1.0, max: 1.0, size: 0.5, color: kind === 'stalactite' ? '#7A7590' : '#8C7B6B' });
        }
        return;
      }
      if (h.pop > 0) h.pop -= dt;
      if (!near) return;
      h.t += dt;
      const per = fam === 'spikes' ? 3.0 : fam === 'gas' ? 5.2 : 4.6, warn = fam === 'spikes' ? 0.7 : 1.0;
      const st2 = (h.t % per) >= per - warn ? 'warn' : 'idle';
      if (st2 === 'warn' && h.st !== 'warn') {
        const r = fam === 'spikes' ? 0.62 : fam === 'gas' ? 1.35 : 1.25, dmg = 12 * F.dmgMul, x = h.x, y = h.y, col = HZ_COL[h.kind] || (fam === 'gas' ? '#9BE07A' : '#FF4D6D'); let hd = null;
        warnZone({ x, y, r, life: warn, max: warn, color: col, hz: h.kind, drawn: fam === 'spikes' ? spikeTell : (self.YUG_PROPS && YUG_PROPS.tellFor(h)) || undefined /* v472 YE: a Yuggoth steam vent's grate kindles instead (20u6d) */ /* v443 SB: the painted plate's glow is its tell (20n9f): no circle */, fn: () => {
          if (fam === 'spikes') { if (hyp(me.x - x, me.y - y) < r + me.r * 0.5) hurtPet(dmg, null); for (const m of mons) if (!m.dead && !m.boss && m.mv === 0 && hyp(m.x - x, m.y - y) < r) hitMon(m, dmg * 2, { src: 'hazard' }); api.sfx.crack(); }
          else if (fam === 'gas') { zones.push({ kind: 'poison', x, y, r, life: 2.4, max: 2.4, dps: dmg * 0.9, tick: 0.2, own: 'enemy', hurtsMons: true, col: h.kind === 'steamvent' ? '#E8F0F8' : h.kind === 'pollen' ? '#FFE37A' : null }); api.sfx.bubble(); }
          else { if (hyp(me.x - x, me.y - y) < r + me.r) hurtPet(dmg, null); for (const m of mons) if (!m.dead && !m.boss && hyp(m.x - x, m.y - y) < r + m.r) hitMon(m, dmg * 2, { el: 'fire', burn: h.kind === 'geyser', src: 'hazard' }); if (hd && HAZ_HD.hit(hd)) { light(x, y, r * 2.4, 0.4); shake(4, 0.22); h.pop = 0.45; return; } /* v654 HD */ const c1 = h.kind === 'sandspout' ? '#D9B36B' : '#FF7A3D', c2 = h.kind === 'sandspout' ? '#FFF0C2' : '#FFE37A'; boom(x, y, r, c1, c2, { n: 16, shake: 4, smoke: 3 }); for (let j = 0; j < 14; j++) part({ kind: 'ember', x: x + (Math.random() - 0.5) * 0.6, y, vx: (Math.random() - 0.5) * 1.5, vy: -4 - Math.random() * 6, life: 0.7, max: 0.7, size: 6 + Math.random() * 6, color: Math.random() < 0.5 ? c1 : c2 }); if (h.kind === 'geyser') zones.push({ kind: 'efire', x, y, r: r * 0.8, life: 1.6, max: 1.6, dps: dmg * 0.6, tick: 0.2, own: 'enemy' }); api.sfx.crash(); }
          h.pop = 0.45;
        } });
        if (self.HAZ_HD && fam === 'geyser') hd = HAZ_HD.warn(h.kind, zones[zones.length - 1]);   /* v654 HD: (31b11) */
      }
      h.st = st2;
    }
    /* ---------- traps: arrow launchers, flame jets, saw blades, mines and laser fences. They hurt monsters too ---------- */
    function trapTick(t, dt) {
      if (hyp(me.x - t.x, me.y - t.y) > 12) return;
      const dmg = 12 * F.dmgMul;
      t.t += dt;
      if (t.kind === 'arrow') {
        const per = 2.6; if ((t.t % per) < dt && hyp(me.x - t.x, me.y - t.y) < 9) { const a = Math.atan2(t.dy, t.dx); for (let i = 0; i < 2; i++) after(i * 0.12, () => eshot(t.x + t.dx * 0.3, t.y + t.dy * 0.3, a, 9, { dmg: dmg * 0.8, color: t.cols ? t.cols[2] : '#C9A27A' /* v492 WV: a land's own (the Crypt's violet) */, core: '#FFFFFF', r: 0.14, style: 'arrow', life: t.len / 9 + 0.1, hurtsMons: true })); t.on = 0.3; api.sfx.twang(); }
      } else if (t.kind === 'flame') {
        const per = 3.4, u = t.t % per;
        if (u > per - 0.6 && t.st !== 'warn') { t.st = 'warn'; const a = Math.atan2(t.dy, t.dx); warnZone({ shape: 'cone', x: t.x, y: t.y, a, len: t.len, spread: 0.32, life: 0.6, max: 0.6, color: '#FF9F43' }); }
        if (u < 1.2 && t.st === 'warn') { t.st = 'fire'; t.on = 1.2; }
        if (t.on > 0) { t.on -= dt; const a = Math.atan2(t.dy, t.dx); for (let i = 0; i < 2; i++) part({ kind: 'ember', x: t.x + t.dx * 0.3, y: t.y + t.dy * 0.3 - 0.2, vx: Math.cos(a + (Math.random() - 0.5) * 0.35) * 8, vy: Math.sin(a + (Math.random() - 0.5) * 0.35) * 8, life: t.len / 8, max: t.len / 8, size: 6 + Math.random() * 4, color: t.cols ? t.cols[Math.random() < 0.5 ? 0 : 1] : Math.random() < 0.5 ? '#FF9F43' : '#FFE37A' /* v492 WV */ }); t.hitT = (t.hitT || 0) - dt; if (t.hitT <= 0) { t.hitT = 0.3; if (inCone(t.x, t.y, a, t.len, 0.32)) hurtPet(dmg * 0.7, null); for (const m of mons) if (!m.dead && !m.boss) { const rx = m.x - t.x, ry = m.y - t.y, d = hyp(rx, ry); if (d < t.len + m.r && Math.abs(DunAI.angTo(a, Math.atan2(ry, rx))) < 0.4) hitMon(m, dmg * 1.5, { el: 'fire', burn: true, src: 'hazard' }); } } light(t.x + t.dx * t.len * 0.5, t.y + t.dy * t.len * 0.5, 3, 0.1); if (t.on <= 0) t.st = 'idle'; }
      } else if (t.kind === 'saw') {
        const L = hyp(t.x1 - t.x0, t.y1 - t.y0) || 1, u = (Math.sin(t.t * t.spd / L * 2) + 1) / 2;
        t.px = lerp(t.x0, t.x1, u); t.py = lerp(t.y0, t.y1, u); t.spin = (t.spin || 0) + dt * 14;
        t.hitT = (t.hitT || 0) - dt;
        if (t.hitT <= 0) { if (hyp(me.x - t.px, me.y - t.py) < 0.55 + me.r && hurtPet(dmg * 0.9, null)) { t.hitT = 0.5; me.push = { vx: (me.x - t.px) * 12, vy: (me.y - t.py) * 12, t: 0.15 }; } for (const m of mons) if (!m.dead && !m.boss && m.mv === 0 && hyp(m.x - t.px, m.y - t.py) < 0.55 + m.r) { hitMon(m, dmg * 1.5, { src: 'hazard', kb: 4 }); t.hitT = 0.2; } }
        if (Math.random() < dt * 8) sparks(t.px, t.py, '#FFE37A', 1, 4);
      } else if (t.kind === 'mine') {
        if (t.st === 'done') return;
        if (t.st === 'idle' && hyp(me.x - t.x, me.y - t.y) < 1.1) { t.st = 'armed'; t.on = 0.55; api.sfx.twang(); warnZone({ x: t.x, y: t.y, r: 1.9, life: 0.55, max: 0.55, color: '#FF4D6D', fn: () => { t.st = 'done'; boom(t.x, t.y, 1.9, '#FF6F59', '#FFE37A', { n: 24, shake: 9, smoke: 6 }); if (hyp(me.x - t.x, me.y - t.y) < 1.9 + me.r) hurtPet(dmg * 1.3, null); for (const m of mons) if (!m.dead && !m.boss && hyp(m.x - t.x, m.y - t.y) < 1.9 + m.r) hitMon(m, dmg * 3, { el: 'fire', src: 'hazard', kb: 5 }); hitPots(t.x, t.y, 1.9); api.sfx.crash(); } }); }
      } else if (t.kind === 'fence') {
        const per = 4, u = t.t % per, a = Math.atan2(t.y1 - t.y, t.x1 - t.x), len = hyp(t.x1 - t.x, t.y1 - t.y);
        t.on = u > 2.4 ? 1 : u > 1.9 ? 0.5 : 0;   // off, charging, on
        if (t.on === 1) { t.hitT = (t.hitT || 0) - dt; if (t.hitT <= 0 && inLine(t.x, t.y, a, len, 0.35)) { if (hurtPet(dmg * 0.8, null)) t.hitT = 0.4; } for (const m of mons) if (!m.dead && !m.boss) { const rx = m.x - t.x, ry = m.y - t.y, al = rx * Math.cos(a) + ry * Math.sin(a), of = Math.abs(-rx * Math.sin(a) + ry * Math.cos(a)); if (al > 0 && al < len && of < 0.3 + m.r) { m.fenceT = (m.fenceT || 0) - dt; if (m.fenceT <= 0) { m.fenceT = 0.4; hitMon(m, dmg * 1.2, { el: 'spark', src: 'hazard' }); } } } if (Math.random() < dt * 6) sparks(t.x + Math.cos(a) * Math.random() * len, t.y + Math.sin(a) * Math.random() * len, '#4DF0FF', 1, 3); }
      }
    }
    /* ---------- random events: something is always happening ---------- */
    function fireEvent() {
      const kind = DUN_EVENTS[Math.floor(Math.random() * DUN_EVENTS.length)];
      g.eventN++;
      if (kind === 'ambush') {
        const n = 3 + Math.min(4, Math.floor(F.n / 3)), types = F.types.filter(t => !MON[t].still);
        banner('AMBUSH!', 'Monsters pour out of a rift', '#E07BF0', 1.8, true); api.sfx.hum();
        const p = walkPoint(me.x + (Math.random() - 0.5) * 6, me.y + (Math.random() - 0.5) * 6, { r: 0.6, mv: 0 });
        warnZone({ x: p.x, y: p.y, r: 1.8, life: 1.2, max: 1.2, color: '#E07BF0', fn: () => { ring(p.x, p.y, 0.2, 2.4, 0.5, '#E07BF0', 0.3); for (let i = 0; i < n; i++) { const a = i / n * 6.283; spawnMon(types[Math.floor(Math.random() * types.length)] || 'blob', p.x + Math.cos(a) * 0.8, p.y + Math.sin(a) * 0.8, { aggro: true, pack: 900 + g.eventN, flank: a }); g.total++; } flash(0.2, '#E07BF0'); } });
      } else if (kind === 'meteors') {
        banner('METEOR SHOWER!', 'Watch the sky', '#FF9F43', 1.8, true);
        for (let i = 0; i < 10; i++) after(i * 0.4, () => { if (g.won) return; const x = me.x + (Math.random() - 0.5) * 7, y = me.y + (Math.random() - 0.5) * 7; if (!walkAt(Math.floor(x), Math.floor(y))) return; part({ kind: 'meteorfall', x, y, vx: 0, vy: 0, life: 0.9, max: 0.9, size: 1, color: '#FF9F43' }); warnZone({ x, y, r: 1.3, life: 0.9, max: 0.9, color: '#FF9F43', fn: () => { boom(x, y, 1.3, '#FF9F43', '#FFE37A', { n: 16, shake: 6, smoke: 4 }); if (hyp(me.x - x, me.y - y) < 1.3 + me.r) hurtPet(10 * F.dmgMul, null); for (const m of mons) if (!m.dead && !m.boss && hyp(m.x - x, m.y - y) < 1.3 + m.r) hitMon(m, ST.atk * 3, { el: 'fire', burn: true, src: 'hazard' }); } }); });
      } else if (kind === 'coinrain') {
        banner('COIN RAIN!', 'Grab them all', '#FFD447', 1.6, true); api.sfx.coin();
        for (let i = 0; i < 16; i++) after(i * 0.1, () => { const p = walkPoint(me.x + (Math.random() - 0.5) * 6, me.y + (Math.random() - 0.5) * 6, { r: 0.1, mv: 0 }); drop('coin', p.x, p.y); });
      } else if (kind === 'quake') {
        banner('EARTHQUAKE!', 'The ground shakes', '#B7836B', 1.8, true); shake(14, 1.2); api.sfx.crash();
        for (let i = 0; i < 7; i++) after(0.3 + i * 0.25, () => { if (!g.won) rockFall(me.x + (Math.random() - 0.5) * 7, me.y + (Math.random() - 0.5) * 7, 10 * F.dmgMul); });
        for (const m of mons) if (!m.dead && !m.boss && !m.still) m.stun = Math.max(m.stun, 1.2);
      } else if (kind === 'bloodmoon') {
        g.bloodT = 12; banner('BLOOD MOON', 'Monsters rage: double coins for 12s', '#FF4D6D', 2, true); flash(0.4, '#FF4D6D'); api.sfx.hum();
        for (const m of mons) if (!m.dead && !m.aggro && hyp(m.x - me.x, m.y - me.y) < 14) aggroPack(m);
      } else if (kind === 'surge') {
        banner('POWER SURGE!', 'A power stone appears', '#FFE37A', 1.6, true); api.sfx.sparkle();
        dropStone(me.x + (Math.random() - 0.5) * 3, me.y + (Math.random() - 0.5) * 3);
      } else if (kind === 'lightning') {
        banner('LIGHTNING STORM!', 'Bolts hunt the monsters', '#FFE37A', 1.6, true); flash(0.3, '#FFF7C2'); api.sfx.crash();
        const tg = living().filter(m => hyp(m.x - me.x, m.y - me.y) < 10).slice(0, 8);
        tg.forEach((m, j) => after(0.15 + j * 0.12, () => { if (m.dead) return; bolts.push({ pts: skyBolt(m.x, m.y), life: 0.3, max: 0.3, color: '#FFE37A', w: 5 }); hitMon(m, ST.atk * 4, { el: 'spark', stun: 0.8, src: 'hazard' }); boom(m.x, m.y, 0.9, '#FFE37A', '#FFFFFF', { n: 8, smoke: 1, shake: 3 }); }));
        if (!tg.length) for (let i = 0; i < 4; i++) after(i * 0.15, () => { const x = me.x + (Math.random() - 0.5) * 6, y = me.y + (Math.random() - 0.5) * 6; bolts.push({ pts: skyBolt(x, y), life: 0.3, max: 0.3, color: '#FFE37A', w: 4 }); });
      }
    }
    /* ---------- power stones at work every frame ---------- */
    function powersTick(dt) {
      const P = g.pw; if (!Object.keys(P).length) return;
      g.swordA += dt * 3.2;
      if (P.swords) { const n = 2 + P.swords, rr = 1.35; for (let i = 0; i < n; i++) { const aa = g.swordA + i * 6.283 / n, ox = me.x + Math.cos(aa) * rr, oy = me.y - OY + Math.sin(aa) * rr; for (const m of mons) if (!m.dead && hyp(m.x - ox, m.y - oy) < m.r + 0.3) { m.swT = m.swT || 0; if (g.t - m.swT > 0.28) { m.swT = g.t; hitMon(m, ST.atk * 0.9, { el: 'gold', src: 'strong', kb: 2 }); } } hitPots(ox, oy, 0.3); } }
      if (P.chainsaws) { const n = 1 + P.chainsaws, rr = 2.3; for (let i = 0; i < n; i++) { const aa = -g.swordA * 0.8 + i * 6.283 / n, ox = me.x + Math.cos(aa) * rr, oy = me.y - OY + Math.sin(aa) * rr; for (const m of mons) if (!m.dead && hyp(m.x - ox, m.y - oy) < m.r + 0.55) { m.csT = m.csT || 0; if (g.t - m.csT > 0.16) { m.csT = g.t; hitMon(m, ST.atk * 0.55, { el: 'fire', src: 'strong', kb: 1.5 }); if (Math.random() < 0.6) sparks(ox, oy, '#FFE37A', 2, 6); } } hitPots(ox, oy, 0.5); } }
      if (P.laser) { m2tick('plaser', 1.6 / P.laser, () => { const t = nearestMon(me.x, me.y, 8, null, true); if (t) { const a = Math.atan2(t.y - me.y, t.x - me.x), len = rayLen(me.x, me.y - OY, a, 9); X.beamFx(me.x, me.y - OY, a, len, '#FF5C8A'); for (const m of mons) if (!m.dead) { const rx = m.x - me.x, ry = m.y - me.y + OY, al = rx * Math.cos(a) + ry * Math.sin(a), of = Math.abs(-rx * Math.sin(a) + ry * Math.cos(a)); if (al > 0 && al < len + m.r && of < 0.35 + m.r) hitMon(m, ST.atk * 2.2, { el: 'prism', src: 'strong' }); } api.sfx.blip(); } }); }
      if (P.thunder) { m2tick('pthunder', 1.1 / P.thunder, () => { const tg = living().filter(m => hyp(m.x - me.x, m.y - me.y) < 8); if (tg.length) { const m = tg[Math.floor(Math.random() * tg.length)]; bolts.push({ pts: skyBolt(m.x, m.y), life: 0.3, max: 0.3, color: '#B983F5', w: 4 }); hitMon(m, ST.atk * 2.5, { el: 'spark', src: 'strong', stun: 0.4 }); boom(m.x, m.y, 0.8, '#B983F5', '#FFFFFF', { n: 6, smoke: 1, shake: 2 }); } }); }
      if (P.firetrail && (me.vx || me.vy)) m2tick('ptrail', 0.22, () => zones.push({ kind: 'fire', x: me.x, y: me.y + 0.1, r: 0.7, life: 1.8, max: 1.8, dps: ST.atk * 0.6 * P.firetrail, tick: 0, own: 'pet', el: 'fire' }));
      if (P.shieldorbs) { const n = 2 + P.shieldorbs, rr = 1.1; for (let i = 0; i < n; i++) { const aa = g.swordA * 0.7 + i * 6.283 / n, ox = me.x + Math.cos(aa) * rr, oy = me.y - OY + Math.sin(aa) * rr; for (const b of eshots) if (!b.lob && !b.mine && b.dmg > 0 && hyp(b.x - ox, b.y - oy) < 0.45 + b.r) { b.life = 0; sparks(ox, oy, '#8FE3F0', 5, 4); ring(ox, oy, 0.1, 0.6, 0.2, '#8FE3F0', 0.1); } } }
    }
    /* ---------- a cap on the monsters alive at once (F.liveCap, a rift's liveCap): the rest of a floor's rolled packs wait
       off the field, neither drawn nor thought about, and walk back in, out of sight of the pet, as the field thins. Only
       rolled pack monsters wait (a stage's own placed monsters, bosses, minis and objects never do); a stage counts them
       as still to beat (g.reserve) ---------- */
    g.reserve = [];
    let capT = 0, capWait = 0;
    const capable = m => !m.dead && !m.boss && !m.fobj && !m.optional && !m.aggro && m.type !== 'nest' && m.type !== 'gremlin' && (m.pack == null || (m.pack >= 0 && m.pack < 300));
    function liveCapTick(dt) {
      capT -= dt; if (capT > 0) return; capT = 0.5;
      const cap = F.liveCap, live = mons.filter(m => !m.dead && !m.fobj && !m.boss);
      if (live.length > cap) {   // (the furthest unroused ones step off)
        const far = live.filter(capable).filter(m => hyp(m.x - me.x, m.y - me.y) > 9).sort((p, q) => hyp(q.x - me.x, q.y - me.y) - hyp(p.x - me.x, p.y - me.y));
        for (const m of far.slice(0, live.length - cap)) { const i = mons.indexOf(m); if (i >= 0) { mons.splice(i, 1); g.reserve.push(m); } }
      } else if (live.length < cap && g.reserve.length) {   // (and come back where they were, while the pet is not looking)
        capWait += 0.5; let room = cap - live.length;
        for (let i = 0; i < g.reserve.length && room > 0; i++) { const m = g.reserve[i]; if (hyp(m.x - me.x, m.y - me.y) > 9 || capWait > 4) { g.reserve.splice(i--, 1); m.aggro = false; mons.push(m); room--; capWait = 0; } }
      }
    }
    /* ---------- the floor's monsters are down: the boss wakes ---------- */
    function floorClearCheck() {
      if (FD || RIFT) return;   // the arena has only the fiend; a rift stage decides its own way on
      if (g.cleared || g.won || me.dead || g.intro > 0) return;
      if (mons.some(m => !m.dead && m.type !== 'gremlin') || (g.gremlin && !g.gremlin.dead)) return;
      if (RULES && !RULES.keysDone()) { if (!g.keysTold) { g.keysTold = true; banner('ALL MONSTERS DOWN', `Find the keys: ${RULES.held()} of 4 held`, '#8FE0A6', 2.2, true); } return; }
      g.cleared = true;
      banner('ALL MONSTERS DOWN', F.boss ? `${F.bossName} is coming for you...` : 'Something big is coming...', '#8FE0A6', 2.2, true); flash(0.3, '#FFFFFF'); api.sfx.fanfare();
      heal(ST.hp * 0.13 * lowK()); gainMP(10 * lowK());
      // (every floor's boss, an act's too, now drops in beside the pet: one waiting far off in its arena left the camera
      // pulled off the pet toward it)
      after(F.boss ? 1.6 : 2.4, () => wakeBoss());
    }

    /* ---------- input ---------- */
    /* the move stick: a thumb on the left half of the screen floats a joystick under it. It is the only way to move;
       attacks only come from taps (a quick tap on the left still attacks) */
    const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0, t0: 0, far: 0 }, STICK_R = 46;
    let touchUI = true; try { touchUI = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0; } catch (e) {}
    /* the controls sit above a bottom margin so labels clear browser bars and home indicators */
    const BOT = 52, HB = () => api.H - BOT;
    const stickHome = () => ({ x: 72, y: HB() - 70 });   // bottom left, under the left thumb
    const inStickZone = (x, y) => touchUI && x < api.W * 0.5 && y > api.H * 0.26;   // mice and keyboards move with the keys
    function takeStick(id, x, y, adopt) { Object.assign(stick, { id, ox: x, oy: y, x, y, t0: g.t, far: 0, adopt: !!adopt }); nav.goal = null; nav.mon = null; g.movedOnce = true; }
    function stickVec() {
      if (stick.id == null) return null;
      const dx = stick.x - stick.ox, dy = stick.y - stick.oy, d = hyp(dx, dy), dz = STICK_R * 0.16;
      if (d < dz) return [0, 0];
      const k = Math.min(1, (d - dz) / (STICK_R * 0.7)); return [dx / d * k, dy / d * k];
    }
    /* the right thumb's cluster: the Ult, up to three Strong buttons fanned around it, Dodge above */
    const STRONG_ANG = [[200], [196, 142], [193, 149, 108]], STRONG_R = [30, 28, 26];
    const btnU = () => ({ x: api.W - 60, y: HB() - 48, r: 38 });
    const btnSs = () => { const U = btnU(), n = SSL.length, A = STRONG_ANG[n - 1]; return SSL.map((k, i) => { const a = A[i] * Math.PI / 180; return { k, x: U.x + Math.cos(a) * 90, y: U.y - Math.sin(a) * 90, r: STRONG_R[n - 1] }; }); };
    const btnS = () => btnSs()[0];
    const btnSw = () => ({ x: api.W - 218, y: HB() - 16, r: 22 });   /* v595 (the user): always the same place, whatever the pet's Strong buttons (muscle memory); (vehOn: the Sports Car's two Strongs fit it too) */   /* (vehOn: the Sports Car always shows two Strong buttons) */
    const btnJob = () => ({ x: api.W - 202, y: HB() - 85, r: 22 });   /* v723 (the user's red ring): over SWITCH, left of S2 */
    const btnD = () => SSL.length >= 3 ? { x: api.W - 37, y: HB() - 166, r: 30 } : { x: api.W - 52, y: HB() - 138, r: 31 };   /* v594: Dodge and Jump 15% bigger (the user: easy to miss) */
    /* v490 JB: Jump, right above Dodge (as the Sports Car's Jump sits above Drift); on a screen too short for that (landscape) the
       first of a few places up and left of Dodge that keeps clear of the minimap, the Ult, the Strongs and the switch */
    const JPL = { k: '', b: null };
    const btnJ = () => { const D = btnD(), W = api.W, H = api.H, mm = Math.min(88, W * 0.24), k = W + '|' + H + '|' + SSL.length + '|' + party.length + '|' + vehOn();
      if (JPL.k === k) return JPL.b;
      const B = vehOn() ? vehBtns() : null, others = [B ? B.u : btnU()].concat(B ? B.s : btnSs()), sw = party.length > 1 ? btnSw() : null; if (sw) others.push(sw); if (HEROD && HEROD.change) others.push(btnJob());
      const ok = q => hyp(Math.max(W - mm - 14 - q.x, 0), Math.max(q.y - mm - 14, 0)) > q.r + 6 /* (the minimap's box) */ && q.y - q.r > 8 && q.y + q.r < H - 6 && q.x - q.r > 6 && others.every(o => hyp(q.x - o.x, q.y - o.y) > q.r + o.r + 6);
      const C = [{ x: D.x, y: D.y - 82, r: 30 }, { x: D.x - 84, y: D.y - 38, r: 28 }, { x: D.x - 130, y: D.y - 6, r: 28 }, { x: D.x - 78, y: D.y - 70, r: 25 }, { x: D.x - 166, y: D.y + 22, r: 25 }];
      const tall = C[0].y - C[0].r - 6 > mm + 22;   /* (the tall layout: right above Dodge, as before) */
      JPL.k = k; JPL.b = tall ? C[0] : C.slice(1).find(ok) || C[1]; return JPL.b; };
    /* (v490 JB) the button: JUMP (mint), or with a device offered its action (SUPER JUMP gold, ZIP cyan, ZOOM violet): the glyph,
       the rim and the label change, a halo breathes round it with three sparks circling, it pops as it turns (not with reduced
       motion; v491: no tag by the pet). In a vehicle only the device's action shows
       (over the car's own Jump) */
    const JBS = { key: null, t0: -9 }, DBS = { on: 0, t0: -9 };   /* (v526 DB: the Dodge button's morph to DIVE BOMB) */
    function drawJumpBtn(c) {
      const L = JUMP.look() || highLook() || smashLook(); JUMP.shown = L ? L.label : 'JUMP'; if ((vehOn() && !L) || !jumpShown()) return;   /* v493 SM: SMASH in a double jump (a device's offer first); JUMP.shown: for the tests */
      const b = btnJ(), now = g.t, rm = !!reduceMotion, low = jLow(), key = L ? L.key : null; JUMP.btn = b;   /* (where it was last drawn: for the tests) */
      if (key !== JBS.key) { JBS.key = key; JBS.t0 = now; if (L) JUMP.stats.morphs++; }
      const tIn = now - JBS.t0, sc = L && !rm && tIn < 0.3 ? 1 + 0.24 * Math.sin(tIn / 0.3 * Math.PI) : 1;
      const col = L ? L.col : JUMP.LOOK.jump.col, ready = L ? L.ready && !me.dead : me.jump ? me.jump.kind === 'hop' && !me.jump.dbl : !jumpBusy(false);   /* v491 JB: no cooldown; lit for the double jump while a first hop is up */
      c.save();
      if (L) { const br = rm || low ? 0.8 : 0.62 + 0.38 * Math.sin(now * 5.5), s = b.r * 2.7 * sc; c.globalCompositeOperation = 'lighter'; c.globalAlpha = (ready ? 0.6 : 0.28) * br; blitSized(c, glowSprite(col), b.x - s, b.y - s, s * 2, s * 2);
        if (ready && !rm && !low) for (let i = 0; i < 3; i++) { const a = now * 3.2 + i * 2.094, rr = b.r * sc + 6, ss = 5.5; c.globalAlpha = 0.9; blitSized(c, glowSprite('#FFFFFF'), b.x + Math.cos(a) * rr - ss, b.y + Math.sin(a) * rr - ss, ss * 2, ss * 2); }
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
      if (sc !== 1) { c.translate(b.x, b.y); c.scale(sc, sc); c.translate(-b.x, -b.y); }
      SLEEK.btn(c, b, { slot: 'j', col, ready, cd: 0, cdMax: 1, glyph: L ? L.icon : 'hop', noText: true, pulse: !!L, dim: L && !ready ? 0.75 : undefined });
      c.restore();
      SLEEK.label(c, [[L ? L.label : 'JUMP', L ? col : '#DFFFF2']].concat(L && L.mp ? [[' \u00b7 ' + L.mp, me.mp >= L.mp ? '#9CC8FF' : '#FF9AA8']] : []), b.x, b.y + b.r + 9, L ? { size: 10.5, weight: 800 } : undefined);
      /* v491 JB: (the user) no words at a device: the tag that named the action under the pet is gone; the button says it */
    }
    /* (Sports Car, 20k4p) its buttons while driving: the Ult's place (the Supernova meter), two Strongs as a pet with two
       has them (Shooting Star, Love Sensation), Drift where Dodge is for that layout */
    const vehBtns = () => { const U = btnU(); return { u: U, d: { x: api.W - 52, y: HB() - 138, r: 27 }, j: /* (shared by Sports Car and, from its round 2, Thunder's Beast Machine) */ HB() - 232 < Math.min(88, api.W * 0.24) + 24 ? { x: api.W - 124, y: HB() - 176, r: 24 } : { x: api.W - 52, y: HB() - 206, r: 26 } /* (round 4: Jump, right above Drift; on a screen too short for that (landscape) it would reach the minimap, so up and left of Drift) */, s: ['strong', 'strong2'].map((k, i) => { const a = STRONG_ANG[1][i] * Math.PI / 180; return { k, x: U.x + Math.cos(a) * 90, y: U.y - Math.sin(a) * 90, r: STRONG_R[1] }; }) }; };
    const onBtn = (b, x, y) => hyp(x - b.x, y - b.y) < b.r + 10;

    /* ---------- one-hand controls: tap anywhere and the pet attacks that way and runs there.
       Tapping a monster stops a little short of it; holding keeps attacking and follows the finger ---------- */
    const holds = new Map(), encPtr = new Set();
    const nav = { goal: null, mon: null, keep: 0, fx: -1, fy: -1, fT: 0, stuck: 0, mark: 0 };
    const navD = new Int16Array(MW * MH), navQ = new Int32Array(MW * MH);
    function navField(tx, ty) {
      navD.fill(-1); nav.fx = tx; nav.fy = ty;
      if (!walkAt(tx, ty)) { let best = null, bd = 1e9; for (let oy = -3; oy <= 3; oy++) for (let ox = -3; ox <= 3; ox++) { const d = ox * ox + oy * oy; if (d < bd && walkAt(tx + ox, ty + oy)) { bd = d; best = [tx + ox, ty + oy]; } } if (!best) return; tx = best[0]; ty = best[1]; }
      if (!inMap(tx, ty)) return;
      let h = 0, t = 0; navD[ty * MW + tx] = 0; navQ[t++] = ty * MW + tx;
      while (h < t) {
        const k = navQ[h++], x = k % MW, y = (k / MW) | 0, d = navD[k] + 1;
        if (d > 600) break;
        if (x > 0 && navD[k - 1] < 0 && walkAt(x - 1, y)) { navD[k - 1] = d; navQ[t++] = k - 1; }
        if (x < MW - 1 && navD[k + 1] < 0 && walkAt(x + 1, y)) { navD[k + 1] = d; navQ[t++] = k + 1; }
        if (y > 0 && navD[k - MW] < 0 && walkAt(x, y - 1)) { navD[k - MW] = d; navQ[t++] = k - MW; }
        if (y < MH - 1 && navD[k + MW] < 0 && walkAt(x, y + 1)) { navD[k + MW] = d; navQ[t++] = k + MW; }
      }
    }
    function clearPath(x0, y0, x1, y1) { const d = hyp(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 0.25)); for (let i = 1; i <= n; i++) { const t = i / n; if (blocked(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, me.r * 0.95, 0)) return false; } return true; }
    function goTo(A, wx, wy) {
      if (A && A.t && A.px !== undefined) { const m = A.t; nav.mon = m; nav.keep = m.r + (KIT.normal.key === 'shadowclaw' ? 0.9 : m.boss ? 3 : 2.2); nav.goal = { x: m.x, y: m.y }; nav.stuck = 0; return; }
      nav.mon = null;
      // walk to the nearest open spot on the way to the tap
      let x = me.x, y = me.y; const d = hyp(wx - me.x, wy - me.y), n = Math.max(1, Math.ceil(d / 0.25));
      for (let i = 0; i <= n; i++) { const t = 1 - i / n, px = me.x + (wx - me.x) * t, py = me.y + (wy - me.y) * t; if (walkAt(Math.floor(px), Math.floor(py)) && !blocked(px, py, me.r, 0)) { x = px; y = py; break; } }
      if (hyp(x - me.x, y - me.y) < 0.3) { nav.goal = null; return; }
      nav.goal = { x, y }; nav.stuck = 0; nav.mark = 0.7;
    }
    function navDir(dt) {
      if (!nav.goal) return null;
      nav.fT -= dt;
      let gx = nav.goal.x, gy = nav.goal.y, d = hyp(gx - me.x, gy - me.y);
      if (nav.mon) {
        // run toward the monster itself and stop once it's in range and in sight
        const m = nav.mon; gx = m.x; gy = m.y; d = hyp(m.x - me.x, m.y - me.y); nav.goal.x = m.x; nav.goal.y = m.y;
        if (m.dead || m.under) { nav.goal = null; nav.mon = null; return null; }
        if (d <= nav.keep + 0.12 && los(me.x, me.y, m.x, m.y)) { if (!holds.size) { nav.goal = null; nav.mon = null; } return null; }
      } else if (d < 0.2) { nav.goal = null; return null; }
      let tx = gx, ty = gy;
      if (!clearPath(me.x, me.y, gx, gy)) {
        const gtx = Math.floor(gx), gty = Math.floor(gy);
        if ((gtx !== nav.fx || gty !== nav.fy) && nav.fT <= 0) { navField(gtx, gty); nav.fT = 0.18; }
        const mtx = Math.floor(me.x), mty = Math.floor(me.y), here = inMap(mtx, mty) ? navD[mty * MW + mtx] : -1;
        let best = null, bd = here >= 0 ? here : 1e9;
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
          if (!ox && !oy) continue; const nx = mtx + ox, ny = mty + oy; if (!inMap(nx, ny)) continue;
          const dd = navD[ny * MW + nx]; if (dd < 0) continue;
          if (ox && oy && (!walkAt(mtx + ox, mty) || !walkAt(mtx, mty + oy))) continue;
          if (dd < bd) { bd = dd; best = [nx + 0.5, ny + 0.5]; }
        }
        if (best) { tx = best[0]; ty = best[1]; }
      }
      const dx = tx - me.x, dy = ty - me.y, dl = hyp(dx, dy) || 1, k = nav.mon ? 1 : Math.min(1, 0.35 + d / 0.6);
      return [dx / dl * k, dy / dl * k];
    }

    /* ---------- the loop ---------- */
    buildFlow();
    let curDt = 1 / 60;
    function update(dtReal) {
      g.t += dtReal;
      for (const b of banners) b.t += dtReal;
      for (let i = banners.length - 1; i >= 0; i--) if (banners[i].t > banners[i].life) banners.splice(i, 1);
      g.negT = Math.max(0, (g.negT || 0) - dtReal);
      g.flash = Math.max(0, g.flash - dtReal * 2.2); g.hurtV = Math.max(0, g.hurtV - dtReal * 1.4);
      if (g.zoomT > 0) { g.zoomT -= dtReal; if (g.zoomT <= 0) g.zoomP = 1; }
      // the camera pulls back a little while a boss is up
      { const bossUp = g.boss && !g.boss.dead && g.boss.act !== 'sleep', fz = camPick() /* (Fire's Nidhogg, 20k6g: its flight zoom and Ultima framing) */, want = (fz && fz.zoom ? fz.zoom : FD ? (bossUp ? 0.66 : 0.78) : bossUp ? 0.86 : 1) * g.zoomP * (g.camK = F.rift && F.rift.kind === 'boss' ? 1.2 : 1) /* (v401: rift boss fights closer, 1.6; v404: eased back 25% to 1.2, the user 2026-11-19) */ /* (v404 BF: kept as g.camK, so a boss's framing can still fit its warnings on screen) */; g.zoom += (want - g.zoom) * Math.min(1, dtReal * 3); if (Math.abs(g.zoom - want) < 0.002) g.zoom = want; }
      if (g.hitStop > 0) { g.hitStop -= dtReal; return; }
      JUMP.tick(); if (JUMP.live !== jLive) JUMP.live = jLive;   /* v490 JB: a new frame for the devices' offers (20b4j); this game is the live one */
      g.ts = (g.slowT > 0 ? 0.3 : 1) * (g.filmTs || 1) /* v675 HD: while Final Judgement's film runs the whole fight is slowed alike (20ge says it anew every frame) */; g.filmTs = 0; if (g.slowT > 0) g.slowT -= dtReal;
      const dt = dtReal * g.ts; curDt = dt;
      if (!g.won && !me.dead) g.elapsed += dt;
      if (FOOD && !g.won && !g.over && arc.state === 'play') FOOD.tick(dtReal, { me, g, mons, party, cur }); if (TG && arc.state === 'play') TG.tick(dtReal);   /* v720: the small light at the shoulder (25e3) */
      if (g.intro > 0) g.intro -= dt; if (g.introK > 0) g.introK -= dt;
      if (FD && !FD.S.started && g.intro <= 0.5) FD.start();
      if (g.bossWake === 1 && M.bossAt) { const bm = makeBoss(); bm.x = M.bossAt.x; bm.y = M.bossAt.y; bm.act = 'sleep'; bm.landed = true; mons.push(bm); g.boss = bm; g.bossWake = 2; }
      if (g.bossWake === 2 && g.boss && hyp(me.x - g.boss.x, me.y - g.boss.y) < 8.5 && los(me.x, me.y, g.boss.x, g.boss.y)) { g.bossWake = 3; g.boss.act = 'enter'; g.bossIntro = 2.8; g.bossShow = null; g.slowT = Math.max(g.slowT, 0.4); flash(0.35, g.boss.glow); shake(9, 0.5); api.sfx.hum(); ring(g.boss.x, g.boss.y, 0.3, 4, 0.9, g.boss.glow, 0.35); }
      if (g.bossIntro > 0) { g.bossIntro -= dt; if (g.bossIntro <= 2.3 && !g.shownBoss && !FD) { g.shownBoss = true; banner(g.boss.bname.toUpperCase(), F.rift ? (g.boss.bk.title || F.rift.name) : g.boss.mini ? `Floor ${F.n} guardian` : `Act ${F.act + 1} boss`, g.boss.glow, 2.2, true, false, 'boss' /* v483 UB */); shake(10, 0.6); api.sfx.hum(); flash(0.3, g.boss.glow); } }
      for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) { const f = timers[i].f, by = timers[i].by; timers.splice(i, 1); if (by) byRun(by, () => f()); else f(); } }
      if (AN) AN.update(dt, dtReal);
      if (RULES) RULES.update(dt);
      if (RIFT) RIFT.update(dt);
      if (g.trialLock && AN && AN.S && AN.S.list) for (const a of AN.S.list) if (a.st !== 'leave') { a.st = 'leave'; a.lv = 0; }   /* v391 B2: summoned companions withdraw from a move-and-roll trial */
      // a sandstorm blows in waves (fourteen seconds of storm, twelve of calm): while it blows, the sand wears the pet's HP
      // slowly away (never below 1)
      if (PB.storm === 'sand' && !F.fiend) { g.stormC = (g.stormC || 0) + dt; const cyc = g.stormC % 26, on = cyc < 14 && g.intro <= 0;
        if (on && !g.stormOn) { g.stormOn = true; banner('SANDSTORM', 'The sand wears at you while it blows', '#E8B36A', 2, true); api.sfx.whoosh(); } else if (!on && g.stormOn) { g.stormOn = false; text(me.x, me.y - 1.4, 'The storm passes', '#FFE9A8', 12); }
        g.stormK = (g.stormK || 0) + ((on ? 1 : 0) - (g.stormK || 0)) * Math.min(1, dt * 0.8);
        if (g.stormK > 0.5 && !me.dead && !g.won) { g.stormHurtT = (g.stormHurtT || 0) - dt; if (g.stormHurtT <= 0) { g.stormHurtT = 1; const d = Math.min(me.hp - 1, Math.max(1, Math.round(ST.hp * 0.006))); if (d > 0) { me.hp -= d; text(me.x + (Math.random() - 0.5) * 0.6, me.y - 1.1, `-${d}`, '#E8B36A', 10); } } } }
      if (FD) FD.update(dt);
      if (F.liveCap) liveCapTick(dt);
      if (RX) RX.update(dt); if (self.REACT_HD) REACT_HD.update(); /* v651 */ if (STAR) STAR.update(dt); if (ELEM) ELEM.update(dt); if (WEAP) WEAP.update(dt); if (HEROD) { psTick(); if (PFX) PFX.tick(dt); HEROD.update(dt); } /* v682 HERO */ if (RES) RES.update(dt); if (typeof BREAK_FX !== 'undefined') BREAK_FX.update(dt); /* v388 D */ if (g.eclipseT > 0) g.eclipseT -= dt;
      const cdK = (g.buff.arcane > 0 ? 1.6 : 1) * (RULES ? RULES.cdK() : 1) / (1 - Math.min(0.5, accK('cdr')));
      const cdA = cdK * zephK('as');   /* (Zephyr's attack speed: the Strongs only, never the Ultimate) */
      g.cdS = Math.max(0, g.cdS - dt * cdA); g.cdS2 = Math.max(0, g.cdS2 - dt * cdA); g.cdS3 = Math.max(0, g.cdS3 - dt * cdA); g.cdU = Math.max(0, g.cdU - dt * cdK); for (const q of JCD.values()) { q.cdS = Math.max(0, q.cdS - dt * cdA); q.cdS2 = Math.max(0, q.cdS2 - dt * cdA); q.cdS3 = Math.max(0, q.cdS3 - dt * cdA); q.cdU = Math.max(0, q.cdU - dt * cdK); }   /* v723: the other jobs' */
      if (st && st.devFree && !me.dead) { g.cdS = g.cdS2 = g.cdS3 = g.cdU = 0; me.mp = ST.mp; }   // (v451 K: the developer's skill tester, free casts)
      ['warpT', 'stopT', 'shieldT', 'phoenixT', 'dodgeCd', 'counterT', 'frostbite'].forEach(kk => { g[kk] = Math.max(0, g[kk] - dt); });
      if (g.swapCd > 0) g.swapCd -= dt;
      for (const b in g.buff) { if (g.buff[b] > 0) { g.buff[b] -= dt; if (g.buff[b] <= 0) { g.buff[b] = 0; if (b === 'guardian') g.guardHP = 0; text(me.x, me.y - 1.2, `${SHRINES[b].name} faded`, '#CFE2FF', 12); } } }
      me.inv = Math.max(0, me.inv - dt); me.hurtT += dt; me.lvFx = Math.max(0, me.lvFx - dt); me.chill = zephK('mv') > 1 ? 0 : Math.max(0, me.chill - dt); me.sq = Math.max(0, me.sq - dt * 4);
      if (g.comboT > 0) { g.comboT -= dt; if (g.comboT <= 0) g.combo = 0; }
      if (g.bloodT > 0) g.bloodT -= dt;
      if (g.tapFx > 0) g.tapFx -= dtReal;
      g.hpShow += (me.hp / ST.hp - g.hpShow) * Math.min(1, dt * (me.hp / ST.hp > g.hpShow ? 8 : 1.6));
      const ultOk = me.mp >= KIT.ult.cost && g.cdU <= 0;
      if (ultOk && !g.ultReady && g.intro <= 0 && g.bossIntro <= 0) { g.ultReady = true; api.sfx.chirp(); if (!g.shownTips.ult) { g.shownTips.ult = true; banner('Ult ready!', 'Tap the big glowing button', EL(KIT.ult.el).color, 1.6); } }
      if (!ultOk) g.ultReady = false;
      // movement
      let mx = 0, my = 0;
      if (!me.dead && !g.won && !(g.cineT > 0)) {
        const K = api.keys;
        if (K.left) mx -= 1; if (K.right) mx += 1; if (K.up) my -= 1; if (K.down) my += 1;
        // the stick (or the keys) is the only way to move; attacks come only from taps
        const sv = stickVec();
        if (!mx && !my && sv) { mx = sv[0]; my = sv[1]; }
        nav.goal = null; nav.mon = null; g.navFrom = null;
        const mm = hyp(mx, my); if (mm > 1) { mx /= mm; my /= mm; }
        if (g.roll.a && (mx || my)) { const ca = Math.cos(g.roll.a), sa = Math.sin(g.roll.a), qx = mx * ca - my * sa; my = mx * sa + my * ca; mx = qx; }   /* v571 R13: the stick and the keys in the screen's directions, whatever the camera's roll */
        if (K.dodge && !g.dodgeHeld) { g.dodgeHeld = true; dodge(); } else if (!K.dodge) g.dodgeHeld = false;
      }
      swapUpdate(dt); g.stX = mx; g.stY = my; /* v746: where the stick points, also while a move carries her (the Dragoon's dive is led by it) */
      if (HLOCK()) mx = my = 0;   /* v682 HERO: a move carries her */
      mxIn = mx; myIn = my;
      const tile = tileAt(Math.floor(me.x), Math.floor(me.y));
      const spd = 4.3 * (1 + jobK('spd')) * (PFX ? 1 + PFX.k('ms') : 1) * (1 + accK('spd')) * (RULES ? RULES.spdK() : 1) * (g.phoenixT > 0 ? 1.35 : 1) * (g.buff.haste > 0 ? 1.3 : 1) * (me.chill > 0 && zephK('mv') === 1 ? 0.6 : 1) * (tile === T_MUD && zephK('mv') === 1 ? 0.62 : 1) * (g.pw.giant ? 0.92 : 1) * zephK('mv') * mvModK() * (FOOD ? FOOD.spdK() : 1);   /* (mvModK: keyed session modifiers, Dark's Susano O, 20k5w: x1.35 once, removed once) */
      /* (Zephyr's Windguard: a hit it blocked cannot knock the pet back; any push laid on just after the block is dropped) */
      if (me.push && g.zephyr && g.zephyr.guardT > 0 && me.push !== g.zephyr.prePush) me.push = null;
      if (me.ride) { me.vx = me.vy = 0; }   /* v488 WC: riding a zip line or a launcher (Rift 12's islands, 20zzk3d): the ride moves the pet (the rift's update, before this) */
      else if (me.jump && (me.jump.kind === 'leap' || me.jump.kind === 'high' || me.jump.kind === 'smash' /* v493 SM: straight down */)) { me.vx = me.vy = 0; }   /* v490 JB: the boarding leap moves the pet (jumpTick) */
      else if (vehOn() && !me.dead) VEH.drive(mx, my, dt, spd);   /* (spd: the stat system's movement speed, for Susano O's robot) */   /* (Sports Car: the stick and keys drive and steer; the form moves `me`) */
      else if (me.cspin) {   /* v528 DC: the user (2026-12-15): "The second spin need to move around though not just lock up. The point is to make it feel free and powerful". Spinning, the pet runs with the stick, a touch faster than walking in the double spin, with a little momentum and a trail of dust */
        const kS = me.cspin.step === 2 ? 1.2 : 1.0, ek = Math.min(1, dt * 14); me.vx += (mx * spd * kS - me.vx) * ek; me.vy += (my * spd * kS - me.vy) * ek; moveEnt(me, me.vx * dt, me.vy * dt, 0);
        if (mx || my) { const mm = hyp(mx, my); me.ax = mx / mm; me.ay = my / mm; if (Math.random() < dt * 14) part({ kind: 'smoke', x: me.x - mx * 0.3, y: me.y + 0.12, vx: -mx * 1.2, vy: -0.4, life: 0.35, max: 0.35, size: 0.14, color: 'rgba(230,230,255,' }); } }
      else if (me.dodge) {
        const D = me.dodge; D.t += dt; const k2 = 1 - Math.pow(D.t / D.dur, 2) * 0.6;
        moveEnt(me, D.vx * dt * k2, D.vy * dt * k2, 0);
        if (!P.hero && Math.random() < 0.8) part({ kind: 'afterP', x: me.x, y: me.y, vx: 0, vy: 0, life: 0.22, max: 0.22, size: 1, color: EL(AB.el).color, face: me.face, rot: D.t / D.dur * 6.283 * (D.vx >= 0 ? 1 : -1) });
        if (D.t >= D.dur) { me.dodge = null; me.inv = Math.max(me.inv, 0.08); }
      } else if (me.push) {
        const P = me.push, kp = FOOD ? FOOD.k('push') : 1; P.t -= dt; moveEnt(me, P.vx * dt * kp, P.vy * dt * kp, 0); if (P.t <= 0) me.push = null; if (me.ank) me.ank = null;   /* v604 AK: a knock-back ends the shooting star */
      } else if (me.ank) {
        /* v604 AK: the Anklets' shooting star (20b5b) moves the real pet along its preflighted path (WEAP.update, earlier in this tick); the
           stick waits until it lands (well inside one normal's interval) and steers again at once. No invulnerability */
        me.vx = me.vy = 0; if (me.ride || vehOn() || me.dead) me.ank = null;
      } else if (me.dash) {
        const D = me.dash; D.t -= dt;
        const before = [me.x, me.y]; moveEnt(me, D.vx * dt, D.vy * dt, 0);
        for (const m of mons) if (!m.dead && !D.hit.has(m) && hyp(m.x - me.x, m.y - me.y) < m.r + 0.7) { D.hit.add(m); hitMon(m, D.dmg, { el: D.el, src: 'strong', kb: 5 }); }
        hitPots(me.x, me.y, 0.6);
        part({ kind: 'ghost', x: before[0], y: before[1], vx: 0, vy: 0, life: 0.25, max: 0.25, size: 1, color: EL(D.el).color });
        if (D.t <= 0) { me.dash = null; hitArea(me.x, me.y, 2, D.land, { el: D.el, src: 'strong', kb: 3 }); boom(me.x, me.y, 2, EL(D.el).color, '#FFFFFF', { n: 18, shake: 7 }); }
      } else if (me.leap) {
        const L = me.leap; L.t -= dt; me.z = Math.sin((1 - L.t / L.max) * Math.PI) * 1.4;
        if (L.t <= 0) { me.leap = null; me.z = 0; hitArea(me.x, me.y, L.r, L.dmg, { el: L.el, src: 'strong', stun: 0.6, kb: 4 }); boom(me.x, me.y, L.r, EL(L.el).color, '#FFFFFF', { n: 26, shake: 11, smoke: 8 }); for (let i = 0; i < 14; i++) { const aa = Math.random() * 6.283; part({ kind: 'shard', x: me.x, y: me.y, vx: Math.cos(aa) * 5, vy: Math.sin(aa) * 5 - 2, g: 10, life: 0.6, max: 0.6, size: 5, rot: aa, vr: 10, color: PB.top }); } api.sfx.crash(); }
        moveEnt(me, mx * spd * 0.6 * dt, my * spd * 0.6 * dt, 0);
      } else if (!me.dead) {
        if (tile === T_ICE) { me.vx += (mx * spd - me.vx) * Math.min(1, dt * 2.2); me.vy += (my * spd - me.vy) * Math.min(1, dt * 2.2); }
        else { me.vx = mx * spd; me.vy = my * spd; }
        moveEnt(me, me.vx * dt, me.vy * dt, FR ? FR.petMode() : 0);   /* AF H4: in a hop the pet crosses gaps as a flier does, and lands by the forest's rule (jumpTick) */
        if (me.castT > 0) me.castT -= dt;
        { const mvW = !!(mx || my); me.wph = (me.wph || 0) + dt * (mvW ? 9 : 3.4); }
        if (mx || my) { const mm = hyp(mx, my); me.ax = mx / mm; me.ay = my / mm; me.bob += dt * 12; if (Math.random() < dt * 6) part({ kind: 'smoke', x: me.x - mx * 0.2, y: me.y + 0.12, vx: -mx * 0.6, vy: -0.3, life: 0.4, max: 0.4, size: 0.1 + 0.06 * SIZE, color: PB.out ? 'rgba(220,230,210,' : 'rgba(200,190,230,' }); }
      }
      jumpTick(dt);   /* v490 JB: the hop / the boarding leap */ limitTick();   /* v692 LB */
      if (g.exitIn) exitWalkTick(dtReal);   /* (v388 E: the walk into the doorway, on the real clock) */
      if (g.navFrom && nav.goal) { const moved = hyp(me.x - g.navFrom[0], me.y - g.navFrom[1]); if (moved < spd * dt * 0.15) { nav.stuck += dt; if (nav.stuck > 0.45) { nav.goal = null; nav.mon = null; } } else nav.stuck = 0; }
      if (nav.mark > 0) nav.mark -= dtReal;
      me.tilt += (clamp(me.vx * 0.04, -0.18, 0.18) * (me.dodge ? 0 : 1) - me.tilt) * Math.min(1, dt * 10);
      for (const p of pots) if (!p.broken && hyp(p.x - me.x, p.y - me.y) < 0.55 + me.r) breakPot(p);
      // shrines
      for (const s of shrines) { s.t += dt; if (!s.used && hyp(s.x - me.x, s.y - me.y) < 0.95 && !me.dead) useShrine(s); }
      // explore (and clear the fog)
      const eyc = me.y - (me.ride ? Math.min(me.z || 0, 8) * 0.7 : 0) /* v488 WC: a pet high on a ride sees round where it is drawn (20zzk3d) */, ex0 = Math.floor(me.x - 7), ex1 = Math.floor(me.x + 7), ey0 = Math.floor(eyc - 7), ey1 = Math.floor(eyc + 7);
      for (let ty = ey0; ty <= ey1; ty++) for (let tx = ex0; tx <= ex1; tx++) if (inMap(tx, ty) && !explored[ty * MW + tx] && (tx + 0.5 - me.x) ** 2 + (ty + 0.5 - eyc) ** 2 < 52) { explored[ty * MW + tx] = 1; fogDirty = true; fogMark(tx, ty) /* v467 CF */; expV++; if (miniNew.length < 4096) miniNew.push(ty * MW + tx); else miniNew.full = true; }
      flowT -= dt; if (flowT <= 0) { flowT = 0.25; buildFlow(); }
      // the loot gremlin appears
      if (M.gremlin && !g.gremlin && hyp(M.gremlin.x - me.x, M.gremlin.y - me.y) < 7.5 && explored[Math.floor(M.gremlin.y) * MW + Math.floor(M.gremlin.x)]) {
        g.gremlin = spawnMon('gremlin', M.gremlin.x, M.gremlin.y, { aggro: true, pack: -1 });
        banner('A LOOT GREMLIN!', 'Catch it before it escapes!', '#9BD15E', 2.2, true); api.sfx.giggle && api.sfx.giggle(); ring(M.gremlin.x, M.gremlin.y, 0.3, 2.4, 0.5, '#9BD15E', 0.3);
        newMonster(g.gremlin);
      }
      gndHit = true; try {   /* v490 JB: hazards and traps are ground harm */
      for (const h of hazards) hazardTick(h, dt);
      for (const t of traps) trapTick(t, dt);
      } finally { gndHit = false; }
      // power stones on the floor
      for (const s of stones) { if (s.got) continue; s.t += dt; if (s.fresh > 0) s.fresh -= dt; if (!me.dead && !g.won && hyp(s.x - me.x, s.y - me.y) < 0.75 + me.r) takeStone(s); }
      for (let i = stones.length - 1; i >= 0; i--) if (stones[i].got) stones.splice(i, 1);
      powersTick(dt);
      // random events
      if (F.events && !g.won && !me.dead && g.intro <= 0 && g.bossIntro <= 0 && !(g.boss && !g.boss.dead && g.boss.act === 'enter')) { g.eventT -= dt; if (g.eventT <= 0) { g.eventT = 26 + Math.random() * 16; fireEvent(); } }
      // normal attack: fired where you tap (Space on a keyboard). Taps during the cooldown are kept for a moment
      if (mx && g.t - g.lastTapT > 0.5) me.face = mx > 0 ? 1 : -1;
      g.normalT = Math.max(0, g.normalT - dt);
      if (g.tapBuf > 0 && !(g.cineT > 0)) { g.tapBuf -= dt; const A = g.tapAim || aim(); if (tryFire(A)) { if (!api.keys.tap) { g.tapBuf = 0; g.tapAim = null; } } }
      if (g.tapAim && g.tapAim.key && !api.keys.tap) g.tapAim = null;
      if (KIT.normal.key === 'n_orbit' && !me.dead) {
        const n = AB.count || 2;
        for (let i = 0; i < n; i++) { const aa = g.t * 3.4 + i * 6.283 / n, ox = me.x + Math.cos(aa) * 1.15, oy = me.y - OY + Math.sin(aa) * 1.15; for (const m of mons) if (!m.dead && hyp(m.x - ox, m.y - oy) < m.r + 0.25) { m.orbT = m.orbT || 0; if (g.t - m.orbT > 0.3) { m.orbT = g.t; hitMon(m, ST.atk * KIT.normal.mult * 0.6, {}); } } }
      }
      comboTick(dt);   /* v527 DC */
      if (me.spin) {
        const S2 = me.spin; S2.t -= dt; S2.tick -= dt;
        if (S2.tick <= 0) { S2.tick = 0.14; hitArea(me.x, me.y, S2.r, S2.dmg, { el: S2.el, src: 'strong', kb: S2.pull ? 0 : 2.5 }); if (S2.dive) { const E2 = EL(S2.el); ring(me.x, me.y + 0.04, 0.4, S2.r, 0.22, E2.color, 0.26); if (RES) RES.areaHit(me.x, me.y, S2.r, 0, { el: S2.el, src: 'strong', react: true }); }   /* v526 DB: the dive bomb's whirl, a ring of its element each turn */ for (let i = 0; i < 6; i++) { const aa = Math.random() * 6.283; part({ kind: 'spark', x: me.x + Math.cos(aa) * S2.r * 0.8, y: me.y + Math.sin(aa) * S2.r * 0.8, vx: -Math.sin(aa) * 7, vy: Math.cos(aa) * 7, life: 0.25, max: 0.25, size: 2.5, color: EL(S2.el).color }); } }
        if (S2.pull) for (const m of mons) if (!m.dead && !m.boss && !m.still) { const dd = hyp(me.x - m.x, me.y - m.y); if (dd < 4 && dd > 0.8) moveEnt(m, (me.x - m.x) / dd * 2.5 * dt, (me.y - m.y) / dd * 2.5 * dt); }
        if (S2.t <= 0) me.spin = null;
      }
      [me.beam, beamUlt].forEach((Bm, bi) => {
        if (!Bm) return;
        Bm.t -= dt;
        const tA = aim(); if (tA.t) { let da = tA.a - Bm.a; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; Bm.a += clamp(da, -2.4 * dt, 2.4 * dt); }
        let len = Bm.len; for (let s = 0.5; s < Bm.len; s += 0.25) if (solidAt(Math.floor(me.x + Math.cos(Bm.a) * s), Math.floor(me.y - 0.2 + Math.sin(Bm.a) * s))) { len = s; break; }
        Bm.cur = len;
        Bm.tick = (Bm.tick || 0) - dt;
        if (Bm.tick <= 0) {
          Bm.tick = 0.1;
          for (const o of (Bm.offs || [0])) { const ba = Bm.a + o, bw = o ? Bm.w * 0.6 : Bm.w; for (const m of mons) { if (m.dead) continue; const rx = m.x - me.x, ry = m.y - me.y + 0.2, along = rx * Math.cos(ba) + ry * Math.sin(ba), off = Math.abs(-rx * Math.sin(ba) + ry * Math.cos(ba)); if (along > 0 && along < len + m.r && off < bw / 2 + m.r) hitMon(m, Bm.dps * 0.1 * (o ? 0.6 : 1), { el: Bm.el, src: bi ? 'ult' : 'strong' }); } }
          hitPots(me.x + Math.cos(Bm.a) * len * 0.5, me.y + Math.sin(Bm.a) * len * 0.5, 0.6);
          if (bi) { eshots.forEach(b => { const rx = b.x - me.x, ry = b.y - me.y, al = rx * Math.cos(Bm.a) + ry * Math.sin(Bm.a), of = Math.abs(-rx * Math.sin(Bm.a) + ry * Math.cos(Bm.a)); if (al > 0 && al < len && of < Bm.w && !b.lob) b.life = 0; }); shake(3, 0.1); }
        }
        light(me.x + Math.cos(Bm.a) * len * 0.5, me.y + Math.sin(Bm.a) * len * 0.5, len * 0.6, 0.12);
        if (Math.random() < 0.7) sparks(me.x + Math.cos(Bm.a) * len, me.y - 0.2 + Math.sin(Bm.a) * len, EL(Bm.el).color, 2, 6);
        if (Bm.t <= 0) { if (bi) beamUlt = null; else me.beam = null; }
      });
      if (swarmQ > 0) { const n = Math.min(swarmQ, 3); swarmQ -= n; for (let i = 0; i < n; i++) { const aa = Math.random() * 6.283; shot({ vx: Math.cos(aa) * 9, vy: Math.sin(aa) * 9, dmg: ST.atk * KIT.ult.mult * 0.9, r: 0.18, home: 10, style: 'star', el: KIT.ult.el, life: 3, src: 'ult' }); } }
      if (petalT > 0) { petalT -= dt; m2tick('petal', 0.15, () => { hitArea(me.x, me.y, 4, ST.atk * KIT.ult.mult * 0.45, { el: 'leaf', src: 'ult' }); heal(ST.hp * 0.012, true); }); for (let i = 0; i < 3; i++) { const aa = g.t * 5 + i * 2.1 + Math.random(), rr = 1 + Math.random() * 3; part({ kind: 'petal', x: me.x + Math.cos(aa) * rr, y: me.y + Math.sin(aa) * rr, vx: -Math.sin(aa) * 6, vy: Math.cos(aa) * 6, life: 0.7, max: 0.7, size: 6, rot: aa, vr: 10, color: i % 2 ? '#FF9BD2' : '#FFE3F0' }); } }
      if (blizT > 0) { blizT -= dt; m2tick('bliz', 0.25, () => { for (const m of mons) if (!m.dead && hyp(m.x - me.x, m.y - me.y) < 9) { hitMon(m, ST.atk * KIT.ult.mult * 0.55, { el: 'frost', src: 'ult', chill: true }); } }); if (Math.random() < 0.25) part({ kind: 'glow', x: me.x + (Math.random() - 0.5) * 12, y: me.y + (Math.random() - 0.5) * 8, vx: -1, vy: 0.4, life: 2.2, max: 2.2, size: 2.4 + Math.random() * 2, color: '#CFEFFF', alpha: 0.18 }); for (let i = 0; i < 3; i++) part({ kind: 'snow', x: me.x + (Math.random() - 0.5) * 16, y: me.y - 9 + Math.random() * 4, vx: -2 + Math.random(), vy: 6 + Math.random() * 4, life: 1.6, max: 1.6, size: 2 + Math.random() * 3.5, color: '#FFFFFF' }); if (Math.random() < 0.15) { const m = nearestMon(me.x + (Math.random() - 0.5) * 8, me.y + (Math.random() - 0.5) * 8, 4); if (m) { part({ kind: 'shard', x: m.x, y: m.y - 3, vx: 0, vy: 12, life: 0.25, max: 0.25, size: 9, rot: Math.PI / 2, vr: 0, color: '#CFEFFF' }); after(0.25, () => { if (!m.dead) { hitMon(m, ST.atk * KIT.ult.mult * 1.2, { el: 'frost', src: 'ult', freeze: 1 }); sparks(m.x, m.y, '#CFEFFF', 8, 5); } }); } } }
      for (let di = dragons.length - 1; di >= 0; di--) { const Dg = dragons[di]; Dg.t += dt; Dg.x += Dg.dir * 11 * dt; Dg.y = me.y + Dg.oy + Math.sin(Dg.t * 3 + Dg.ph) * 2.2; Dg.trail.unshift([Dg.x, Dg.y]); if (Dg.trail.length > 24) Dg.trail.length = 24; m2tick('dragon' + di, 0.1, () => { for (const m of mons) if (!m.dead && hyp(m.x - Dg.x, m.y - Dg.y) < 2.4) hitMon(m, Dg.dmg * 0.3, { el: 'fire', src: 'ult', burn: true }); }); for (let i = 0; i < 3; i++) part({ kind: 'ember', x: Dg.x - Dg.dir * 0.6, y: Dg.y + (Math.random() - 0.5), vx: -Dg.dir * 2 + (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2, life: 0.6, max: 0.6, size: 6 + Math.random() * 6, color: Math.random() < 0.5 ? Dg.col : '#FF5C8A' }); light(Dg.x, Dg.y, 4, 0.1); if (Math.abs(Dg.x - me.x) > 10 && Dg.t > 0.5) { Dg.passes++; if (Dg.passes >= Dg.max) dragons.splice(di, 1); else { Dg.dir *= -1; Dg.t = 0; } } }
      if (supernova > 0) { supernova -= dt; me.inv = Math.max(me.inv, 0.2); if (Math.random() < 0.8) { const aa = Math.random() * 6.283; part({ kind: 'spark', x: me.x + Math.cos(aa) * 4, y: me.y + Math.sin(aa) * 4, vx: -Math.cos(aa) * 10, vy: -Math.sin(aa) * 10, life: 0.4, max: 0.4, size: 3, color: ['#FF9BD2', '#7FD3F2', '#FFE37A'][Math.floor(Math.random() * 3)] }); } light(me.x, me.y, 4 + (1 - supernova) * 6, 0.1); if (Math.random() < 0.06) ring(me.x, me.y, 4.5, 0.6, 0.35, ['#FF9BD2', '#7FD3F2', '#FFE37A'][Math.floor(Math.random() * 3)], 0.2); if (supernova <= 0) { const dmg = ST.atk * KIT.ult.mult * 14; for (const m of mons) if (!m.dead && hyp(m.x - me.x, m.y - me.y) < novaR) hitMon(m, dmg, { el: 'prism', src: 'ult', kb: 6 }); part({ kind: 'flare', x: me.x, y: me.y - OY, vx: 0, vy: 0, life: 0.8, max: 0.8, size: novaR, color: '#FFFFFF' }); eshots.length = 0; for (let i = 0; i < 4; i++) ring(me.x, me.y, 0.3, novaR - 1 + i * 2, 0.8 + i * 0.2, ['#FFFFFF', '#FF9BD2', '#7FD3F2', '#FFE37A'][i], 0.6); boom(me.x, me.y, 6, '#FFFFFF', '#FFE37A', { n: 80, shake: 20, smoke: 14 }); flash(1, '#FFFFFF'); hitstop(0.1); g.slowT = 0.6; api.sfx.crash(); } }
      if (g.phoenixT > 0) { m2tick('phx', 0.2, () => { hitArea(me.x, me.y, 1.7, ST.atk * KIT.ult.mult * 0.6, { el: 'fire', src: 'ult', burn: true }); if (mx || my) zones.push({ kind: 'fire', x: me.x, y: me.y, r: 0.8, life: 1.6, max: 1.6, dps: ST.atk * 0.6, tick: 0, own: 'pet', el: 'fire' }); }); for (let i = 0; i < 3; i++) part({ kind: 'ember', x: me.x + (Math.random() - 0.5) * 1.4, y: me.y - Math.random(), vx: (Math.random() - 0.5) * 2, vy: -2 - Math.random() * 3, life: 0.6, max: 0.6, size: 4 + Math.random() * 4, color: Math.random() < 0.5 ? '#FF9F43' : '#FFE37A' }); light(me.x, me.y, 4.5, 0.1); }
      if (g.shieldT > 0) { m2tick('bub', 0.5, () => { const nb = KIT.ult.tier ? 12 : 8; for (let i = 0; i < nb; i++) { const aa = i / nb * 6.283 + g.t; shot({ x: me.x, y: me.y - OY, vx: Math.cos(aa) * 6, vy: Math.sin(aa) * 6, dmg: ST.atk * KIT.ult.mult * 0.6, r: 0.2, style: 'bubble', el: 'bubble', life: 1, src: 'ult' }); } }); eshots.forEach(b => { if (!b.lob && hyp(b.x - me.x, b.y - me.y) < 1.2) { b.vx *= -1; b.vy *= -1; b.mine = true; b.boomer = null; } }); }
      for (const h of helpers) {
        h.t -= dt; h.fireT -= dt;
        const off = h.kind === 'clone' || h.kind === 'mirror' ? [h.s * 1.3, 0.2] : [Math.cos(g.t * 1.8 + h.s * 2.1) * 1.6, Math.sin(g.t * 1.8 + h.s * 2.1) * 1.6];   /* v483 MO: (Mirror Image's place for its aim, range and sight stays the old copy's; its orb's circling is only seen: h.ox, h.oy, mirrorTick) */
        h.x = lerp(h.x, me.x + off[0], Math.min(1, dt * 6)); h.y = lerp(h.y, me.y + off[1], Math.min(1, dt * 6));
        if (h.kind === 'mirror') mirrorTick(h, dt);   /* v483 MO: its muzzle flash, light and element change (look only) */
        if (h.fireT <= 0) { h.fireT = h.kind === 'mirror' ? 0.5 : 0.34; const t = nearestMon(h.x, h.y, 8, null, true); if (t) { const aa = Math.atan2(t.y - h.y, t.x - h.x); shot({ x: h.x, y: h.y - 0.25, vx: Math.cos(aa) * 12, vy: Math.sin(aa) * 12, dmg: h.kind === 'mirror' ? ST.atk * KIT.normal.mult * 0.45 * (g.pw.mirror || 1) : ST.atk * KIT.ult.mult * (h.kind === 'clone' ? 0.8 : 0.6), r: 0.15, style: h.kind === 'shadow' ? 'dart' : 'orb', el: h.kind === 'shadow' ? 'shadow' : AB.el, src: h.kind === 'mirror' ? 'strong' : 'ult' }); } }
        if (h.kind === 'mirror') mirrorLaunch(h);   /* v483 MO: the shot just fired leaves from the orb (same target), unless a wall is in its way */
        if (h.t <= 0) { h.dead = true; sparks(h.x, h.y, h.color, 12, 5); }
      }
      for (let i = helpers.length - 1; i >= 0; i--) if (helpers[i].dead) helpers.splice(i, 1);
      // pet shots
      for (const b of shots) { PSN = b.nid || 0;
        b.t += dt; b.life -= dt; if (b.onTick) b.onTick(b, dt);
        if (b.home) { const t = nearestMon(b.x, b.y, 7); if (t) { const s = hyp(b.vx, b.vy) || 1, ca = Math.atan2(b.vy, b.vx); let da = Math.atan2(t.y - b.y, t.x - b.x) - ca; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; const na = ca + clamp(da, -b.home * dt, b.home * dt), s2 = Math.min(13, s + 6 * dt); b.vx = Math.cos(na) * s2; b.vy = Math.sin(na) * s2; } }
        if (b.boom) { b.bt = (b.bt || 0) + dt; if (b.bt > b.boom) { const dx = me.x - b.x, dy = me.y - OY - b.y, dd = hyp(dx, dy) || 1; b.vx += (dx / dd * 16 - b.vx) * Math.min(1, dt * 5); b.vy += (dy / dd * 16 - b.vy) * Math.min(1, dt * 5); if (dd < 0.45) b.life = 0; } }
        let nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
        if (b.wave) { const w = Math.cos(b.t * 14) * 4.9 * b.wave * dt; nx += b.ox * w; ny += b.oy * w; }
        if (b.boom && RES && b.life > 0 && solidAt(Math.floor(nx), Math.floor(ny))) { const pp = RES.propAt(Math.floor(nx), Math.floor(ny)); if (pp && !(b.ph && b.ph.has(pp))) { (b.ph || (b.ph = new Set())).add(pp); RES.hitProp(pp, b.el, b.src === 'ult' ? 3 : b.src === 'strong' ? 2 : 1); } }   /* v491 ZP: a boomerang strikes each prop it crosses once and flies on */
        if (!b.boom && RES && solidAt(Math.floor(nx), Math.floor(ny))) { const pp = RES.propAt(Math.floor(nx), Math.floor(ny)); if (pp) { RES.hitProp(pp, b.el, b.src === 'ult' ? 3 : b.src === 'strong' ? 2 : 1); if (b.pierce > 0) b.pierce--; else { b.life = 0; splashShot(b, b.x, b.y); } continue; } }
        if (!b.boom && solidAt(Math.floor(nx), Math.floor(ny))) {
          if (b.bounce > 0) { b.bounce--; if (solidAt(Math.floor(nx), Math.floor(b.y))) b.vx *= -1; else b.vy *= -1; nx = b.x; ny = b.y; sparks(b.x, b.y, EL(b.el).color, 3, 3); }
          else { b.life = 0; sparks(b.x, b.y, EL(b.el).color, 4, 3); splashShot(b, b.x, b.y); if (b.boomBig) { boom(b.x, b.y, b.aoe || 1.5, '#FF9F43', '#FFE37A', { n: 20, shake: 7 }); hitArea(b.x, b.y, b.aoe || 1.5, b.dmg, { el: b.el, burn: b.burn, src: b.src }); } continue; }
        }
        b.x = nx; b.y = ny; if (RES) RES.shotAt(b);
        if (b.style === 'comet' || b.style === 'fireball' || b.style === 'star' || b.style === 'crescent') { if (Math.random() < 0.8) part({ kind: b.style === 'star' ? 'star' : 'ember', x: b.x, y: b.y, vx: (Math.random() - 0.5), vy: (Math.random() - 0.5), life: 0.4, max: 0.4, size: b.style === 'comet' || b.style === 'fireball' ? 7 : 4, color: EL(b.el).color }); }
        for (const m of mons) {
          if (m.dead || b.life <= 0 || m.under) continue;
          if (hyp(m.x - b.x, m.y - (m.z || 0) - b.y) > m.r + b.r) continue;
          if (b.hits) { const last = b.hits.get(m); if (last != null && (!b.boom || b.t - last < 0.3)) continue; b.hits.set(m, b.t); }
          if (b.boomBig) { boom(b.x, b.y, b.aoe, '#FF9F43', '#FFE37A', { n: 24, shake: 8, smoke: 5 }); hitArea(b.x, b.y, b.aoe, b.dmg, { el: b.el, burn: b.burn, src: b.src, kb: 3 }); flash(0.15, '#FFB066'); b.life = 0; break; }
          hitMon(m, b.dmg, { el: b.el, burn: b.burn, chill: b.chill, src: b.src, kb: b.kb });
          if (b.onHit) b.onHit(m, b);
          if (b.split) { [-0.6, 0, 0.6].forEach(o => { const aa = Math.atan2(b.vy, b.vx) + o; const s = shot({ x: m.x, y: m.y, vx: Math.cos(aa) * 9, vy: Math.sin(aa) * 9, dmg: b.dmg * 0.35, r: 0.1, life: 0.4, style: 'crystal', el: b.el }); s.hits = new Map([[m, 0]]); }); }
          if (b.chain) { let from = m; const done = new Set([m]); for (let j = 0; j < b.chain; j++) { const t2 = nearestMon(from.x, from.y, 3.5, done); if (!t2) break; done.add(t2); zap(from.x, from.y, t2.x, t2.y, EL(b.el).color, 3); hitMon(t2, b.dmg * 0.6, { el: b.el }); from = t2; } }
          if (b.aoe || b.burnZone) splashShot(b, b.x, b.y);
          if (b.pierce > 0) b.pierce--; else if (!b.boom) { b.life = 0; break; }
        }
        if (b.life > 0) for (const p of pots) if (!p.broken && hyp(p.x - b.x, p.y - b.y) < 0.4 + b.r) { breakPot(p); if (!b.pierce && !b.boom) b.life = 0; }
      }
      PSN = 0;
      for (let i = shots.length - 1; i >= 0; i--) if (shots[i].life <= 0) { if (shots[i].onEnd) shots[i].onEnd(shots[i]); shots.splice(i, 1); }
      // monsters
      const edt = g.stopT > 0 || g.cineT > 0 ? 0 : dt;
      for (let i = 0; i < mons.length; i++) byRun(mons[i], updMon, dt);   /* (byRun: Winds of Oblivion's attribution, above hurtPet) */
      for (let i = 0; i < mons.length; i++) {
        const a = mons[i]; if (a.dead || a.mv === 2 || a.falling != null || a.under) continue;
        for (let j = i + 1; j < mons.length; j++) {
          const b = mons[j]; if (b.dead || b.mv === 2 || b.falling != null || b.under) continue;
          const dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > 2.4 || Math.abs(dy) > 2.4) continue;
          const d = hyp(dx, dy), mn = a.r + b.r;
          if (d > 0.001 && d < mn) { const push = (mn - d) / 2, ux = dx / d, uy = dy / d; if (!a.boss && !a.still) moveEnt(a, -ux * push, -uy * push); if (!b.boss && !b.still) moveEnt(b, ux * push, uy * push); }
        }
      }
      for (let i = mons.length - 1; i >= 0; i--) if (mons[i].dead && !mons[i].boss) mons.splice(i, 1);
      // enemy shots
      for (const b of eshots) {
        b.t += edt; b.life -= edt;
        if (b.lob) { const L = b.lob, u = clamp(b.t / L.dur, 0, 1); b.x = lerp(L.sx, L.tx, u); b.y = lerp(L.sy, L.ty, u); b.z = Math.sin(u * Math.PI) * L.h; continue; }
        if (b.home && !b.mine) { const s = hyp(b.vx, b.vy), ca = Math.atan2(b.vy, b.vx); let da = Math.atan2(me.y - b.y, me.x - b.x) - ca; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; const na = ca + clamp(da, -b.home * edt, b.home * edt); b.vx = Math.cos(na) * s; b.vy = Math.sin(na) * s; }
        if (b.boomer && b.t > b.boomer.out) { const h = b.boomer.home, hx = h && !h.dead ? h.x : b.x, hy = h && !h.dead ? h.y : b.y, dx = hx - b.x, dy = hy - b.y, dd = hyp(dx, dy) || 1, s = Math.max(6, hyp(b.vx, b.vy)); b.vx += (dx / dd * s - b.vx) * Math.min(1, edt * 6); b.vy += (dy / dd * s - b.vy) * Math.min(1, edt * 6); if (dd < 0.5 || !h || h.dead) b.life = Math.min(b.life, dd < 0.5 ? 0 : 0.3); }
        const k2 = g.warpT > 0 ? 0.3 : 1;
        b.x += b.vx * edt * k2; b.y += b.vy * edt * k2;
        if (!b.boomer && solidAt(Math.floor(b.x), Math.floor(b.y))) {
          if (b.bounce > 0) { b.bounce--; b.x -= b.vx * edt * k2; b.y -= b.vy * edt * k2; if (solidAt(Math.floor(b.x + b.vx * edt * k2 * 2), Math.floor(b.y))) b.vx *= -1; else b.vy *= -1; sparks(b.x, b.y, b.color, 3, 3); }
          else { b.life = 0; sparks(b.x, b.y, b.color, 3, 2); continue; }
        }
        if (b.hurtsMons) { for (const m of mons) if (!m.dead && !m.boss && hyp(m.x - b.x, m.y - b.y) < m.r + b.r) { hitMon(m, b.dmg * 1.5, { src: 'hazard' }); b.life = 0; break; } if (b.life <= 0) continue; }
        if (b.mine) { for (const m of mons) if (!m.dead && hyp(m.x - b.x, m.y - b.y) < m.r + b.r) { hitMon(m, ST.atk, { el: 'bubble' }); b.life = 0; break; } continue; }
        b.hitT = (b.hitT || 0) - edt;
        if (b.hitT <= 0 && hyp(me.x - b.x, me.y - OY * 0.5 - b.y) < me.r + b.r) {
          wornBy = b.wby || null; const landed = hurtPet(b.dmg, null); wornBy = null;
          if (landed && b.chill) chillPet(b.chill);
          if (b.keep) b.hitT = 0.5; else if (!me.dodge) b.life = 0;
        }
      }
      for (let i = eshots.length - 1; i >= 0; i--) if (eshots[i].life <= 0) eshots.splice(i, 1);
      // zones (ground effects and warnings)
      for (const z of zones) {
        wornBy = z.wby || (z.src && typeof z.src === 'object' ? z.src : null);   // (whose zone it is, for Winds of Oblivion's attack cut)
        z.life -= z.own === 'enemy' && (g.stopT > 0 || g.cineT > 0) ? 0 : dt;
        if (z.follow && !z.follow.dead) { z.x = z.follow.x; z.y = z.follow.y; }
        if (z.kind === 'warn') { if (z.life <= 0 && z.fn) { gndHit = !z.shape || z.shape === 'circle' || !!z.hz; try { z.fn(); } finally { gndHit = false; } } continue; }   /* v490 JB: a circle tell's strike (and a room hazard's) is ground harm */
        if (z.kind === 'vortex') { if (z.follow) { z.x = me.x; z.y = me.y; } for (const m of mons) if (!m.dead && !m.boss && !m.still) { const dd = hyp(z.x - m.x, z.y - m.y); if (dd < z.r && dd > 0.2) moveEnt(m, (z.x - m.x) / dd * 3.4 * dt, (z.y - m.y) / dd * 3.4 * dt); } if (Math.random() < 0.9) { const aa = Math.random() * 6.283; part({ kind: 'spark', x: z.x + Math.cos(aa) * z.r, y: z.y + Math.sin(aa) * z.r, vx: -Math.cos(aa) * 6 - Math.sin(aa) * 4, vy: -Math.sin(aa) * 6 + Math.cos(aa) * 4, life: 0.5, max: 0.5, size: 2.5, color: '#B07CF0' }); } light(z.x, z.y, 3, 0.1); if (z.life <= 0) { hitArea(z.x, z.y, 2.5, z.end || 0, { el: z.el || 'cosmic', src: 'strong', kb: 6 }); boom(z.x, z.y, 2.5, '#B07CF0', '#FFFFFF', { n: 30, shake: 9 }); } }
        if (z.kind === 'ring') {
          z.r += z.speed * edt; z.hitT -= edt;
          const pd = hyp(me.x - z.x, me.y - z.y);
          if (Math.abs(pd - z.r) < z.w && z.hitT <= 0) { let ang = Math.atan2(me.y - z.y, me.x - z.x) - z.off; ang = ((ang % 6.283) + 6.283) % 6.283; const seg = 6.283 / z.gaps; if ((ang % seg) > seg * 0.3) { if (hurtPet(z.dmg, null, GND /* v490 JB: a ground wave */) && z.chill) chillPet(z.chill); z.hitT = 0.6; } }
        }
        if (z.kind === 'sweep') {
          if (z.src && !z.src.dead) { z.x = z.src.x; z.y = z.src.y; }
          const age = z.max - z.life;
          if (age > z.warm) { z.a += z.va * edt; z.hitT -= edt; if (z.hitT <= 0 && inLine(z.x, z.y, z.a, z.len, z.w)) { if (hurtPet(z.dmg, z.src, GND /* v490 JB: a sweep along the floor */)) z.hitT = 0.4; } if (Math.random() < 0.6) sparks(z.x + Math.cos(z.a) * z.len * Math.random(), z.y + Math.sin(z.a) * z.len * Math.random(), '#FFE37A', 1, 4); light(z.x + Math.cos(z.a) * 4, z.y + Math.sin(z.a) * 4, 4, 0.1); }
        }
        if (z.pull && z.life > 0) { const dd = hyp(z.x - me.x, z.y - me.y); if (dd < z.r * 2.2 && dd > 0.3 && !me.dodge && !me.ride /* v488 WC */) moveEnt(me, (z.x - me.x) / dd * z.pull * dt, (z.y - me.y) / dd * z.pull * dt, 0); }
        if (z.kind === 'web' && !me.dodge && hyp(z.x - me.x, z.y - me.y) < z.r + me.r * 0.5) me.chill = Math.max(me.chill, 0.3);
        if (z.kind === 'stall' && hyp(z.x - me.x, z.y - me.y) < z.r + me.r * 0.5) me.chill = Math.max(me.chill, 0.3);   // (a second-eater's stopped patch)
        if (z.dps) { z.tick -= dt; if (z.tick <= 0) { z.tick = 0.3; if (z.own === 'pet') { for (const m of mons) if (!m.dead && hyp(m.x - z.x, m.y - z.y) < z.r + m.r) hitMon(m, z.dps * 0.3, { dot: true, dotC: z.kind === 'fire' ? '#FFB066' : '#D7B9FF' }); } else { if (hyp(me.x - z.x, me.y - z.y) < z.r) hurtPet(z.dps * 0.3, null, { dot: true, ground: true /* v490 JB: a pool on the floor */ }); if (z.hurtsMons) for (const m of mons) if (!m.dead && !m.boss && hyp(m.x - z.x, m.y - z.y) < z.r + m.r) hitMon(m, z.dps * 0.6, { dot: true, dotC: '#B6F09C' }); } } if (z.kind === 'fire' || z.kind === 'efire') { if (Math.random() < 0.5) part({ kind: 'ember', x: z.x + (Math.random() - 0.5) * z.r * 1.6, y: z.y + (Math.random() - 0.5) * z.r * 1.2, vx: 0, vy: -1.5 - Math.random() * 2, life: 0.6, max: 0.6, size: 4 + Math.random() * 4, color: z.kind === 'efire' ? '#FF5C8A' : '#FF9F43' }); light(z.x, z.y, z.r * 1.8, 0.1); } if (z.kind === 'poison' && Math.random() < 0.4) part({ kind: 'bubble', x: z.x + (Math.random() - 0.5) * z.r * 1.6, y: z.y + (Math.random() - 0.5) * z.r, vx: 0, vy: -1, life: 0.8, max: 0.8, size: 3 + Math.random() * 3, color: '#9BE07A' }); if (z.kind === 'evoid' && Math.random() < 0.6) { const aa = Math.random() * 6.283; part({ kind: 'spark', x: z.x + Math.cos(aa) * z.r, y: z.y + Math.sin(aa) * z.r, vx: -Math.cos(aa) * 3, vy: -Math.sin(aa) * 3, life: 0.5, max: 0.5, size: 2.5, color: '#B07CF0' }); } }
      }
      wornBy = null; for (let i = zones.length - 1; i >= 0; i--) if (zones[i].life <= 0) zones.splice(i, 1);
      // pickups
      for (const p of picks) {
        p.t += dt; p.vz -= 18 * dt; p.z = Math.max(0, p.z + p.vz * dt); if (p.z === 0) { p.vz = Math.abs(p.vz) > 2 ? -p.vz * 0.4 : 0; p.vx *= 0.8; p.vy *= 0.8; }
        const dx = me.x - p.x, dy = me.y - p.y, d = hyp(dx, dy), reach = g.pw.magnet ? 2.8 + 3 * g.pw.magnet : 2.8;
        if (p.t > 0.35 && d < reach && (!FR || FR.canPick(p)) /* AF H7 */) { const pull = 9 * (1 - d / reach) + 3; p.x += dx / (d || 1) * pull * dt; p.y += dy / (d || 1) * pull * dt; } else { p.x += p.vx * dt; p.y += p.vy * dt; if (blocked(p.x, p.y, 0.1, 0)) { p.x -= p.vx * dt; p.y -= p.vy * dt; p.vx = p.vy = 0; } }
        if (d < 0.5 && p.t > 0.25 && (!FR || FR.canPick(p)) /* AF H7: not through a floor */) {
          p.got = true;
          if (p.kind === 'coin') { const v = Math.round(p.v * (g.buff.fortune > 0 ? 2 : 1) * (g.pw.magnet ? 2 : 1) * (1 + accK('gold'))); g.coins += v; api.sfx.coin(); text(me.x + 0.4, me.y - 0.8, '+' + v, '#FFD447', 12, { life: 0.6, max: 0.6 }); }
          else if ((p.kind === 'hp' || p.kind === 'mp') && g.frostbite > 0) { text(me.x, me.y - 1.1, 'Frostbite: it does not heal', '#9FD8F0', 13); api.sfx.wrong(); }   // (frostbite: healing items do nothing)
          else if (p.kind === 'hp') { const hv = ST.hp * 0.146 * lowK(); heal(hv); text(me.x, me.y - 1.1, '+' + Math.round(Math.min(hv, ST.hp)) + ' HP', '#FF8FB0', 14); api.sfx.yum(); ring(me.x, me.y, 0.2, 1.2, 0.3, '#FF5C8A'); }
          else if (p.kind === 'food') { gotFood(p.food); text(me.x, me.y - 1.1, `+1 ${SNACKS[p.food].name}`, '#9BD178', 13); api.sfx.yum(); ring(me.x, me.y, 0.2, 1.2, 0.3, '#9BD178'); }
          else if (p.kind === 'acc') { const a = p.acc, Rr = ACC_R[a.r]; g.accs.push(a); banner(`${Rr.name.toUpperCase()} ${ACC_TYPE[a.t].name.toUpperCase()}!`, `${accName(a)} · ${accMainText(a)}`, Rr.c, a.r >= 4 ? 2.4 : 1.8, a.r >= 3); if (a.r >= 4) api.sfx.fanfare(); else api.sfx.sparkle(); ring(me.x, me.y, 0.2, 2.2, 0.45, Rr.c); if (a.r >= 3) flash(0.18, Rr.c); }
          else if (p.kind === 'ore') { gotMat(p.mat); const M = WEP_MAT[p.mat] || WEP_MAT.iron; text(me.x, me.y - 1.1, `+1 ${M.name}`, M.c, M.t >= 4 ? 15 : 13); if (M.t >= 4) { banner(`${M.name.toUpperCase()}!`, 'A rare ingredient for the Weaponsmith', M.c, 1.6); api.sfx.sparkle(); } else api.sfx.coin(); ring(me.x, me.y, 0.2, 1.2, 0.3, M.c); }
          else if (p.kind === 'gem') { g.gems.push(p.gem); banner(`${GEMS[p.gem].name}!`, 'A gemstone for evolving', GEMS[p.gem].color, 1.6); api.sfx.sparkle(); ring(me.x, me.y, 0.2, 1.8, 0.4, GEMS[p.gem].color); }
          else { const mv = 15.4 * lowK(); gainMP(mv); text(me.x, me.y - 1.1, '+' + Math.round(mv * 1.2) + ' MP', '#7FB6FF', 14); api.sfx.bubble(); ring(me.x, me.y, 0.2, 1.2, 0.3, '#5DA8F0'); }
        }
      }
      for (let i = picks.length - 1; i >= 0; i--) if (picks[i].got) picks.splice(i, 1);
      // particles, rings, bolts, texts, lights
      for (const p of parts) { p.life -= dt; if (p.drag) { p.vx *= Math.pow(1 / (1 + p.drag), dt * 4); p.vy *= Math.pow(1 / (1 + p.drag), dt * 4); } if (p.g) p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vr) p.rot += p.vr * dt; }
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
      ambient(dt);
      for (const r of rings) r.life -= dt; for (let i = rings.length - 1; i >= 0; i--) if (rings[i].life <= 0) rings.splice(i, 1);
      for (const b of bolts) b.life -= dt; for (let i = bolts.length - 1; i >= 0; i--) if (bolts[i].life <= 0) bolts.splice(i, 1);
      for (const t of texts) { t.life -= dtReal; t.y += t.vy * dtReal; t.vy *= 0.94; } for (let i = texts.length - 1; i >= 0; i--) if (texts[i].life <= 0) texts.splice(i, 1);
      for (const l of lights) l.life -= dt; for (let i = lights.length - 1; i >= 0; i--) if (lights[i].life <= 0) lights.splice(i, 1);
      // camera: follow the pet with a little look-ahead (and keep the boss in frame)
      const bossUp = g.boss && !g.boss.dead && g.boss.act !== 'sleep';
      // a Super Fiend may say where to look (its body high over its feet, its own ending after it falls)
      const fc = camPick();   /* (Nidhogg, 20k6g: { x, y, k, zoom }) */
      const bf = fc ? fc.k : bossUp ? 0.38 : 0, look = 0.7, fx = fc ? fc.x : bossUp ? g.boss.x : me.x, fy = fc ? fc.y : bossUp ? g.boss.y : me.y;
      // (the pull toward a boss is held to a few tiles, so the pet never leaves the screen)
      let ox = (fx - me.x) * bf, oy = (fy - me.y) * bf; if (!fc) { const od = Math.hypot(ox, oy), cap = 3.2; if (od > cap) { ox *= cap / od; oy *= cap / od; } }
      const ctx = me.x + mx * look * (1 - bf) + ox, cty = me.y + my * look * (1 - bf) + oy;
      cam.x += (ctx - cam.x) * Math.min(1, dtReal * 6); cam.y += (cty - cam.y) * Math.min(1, dtReal * 6);
      if (cam.st > 0) { cam.st -= dtReal; if (cam.st <= 0) cam.sm = 0; }
      // every monster down: the floor's boss wakes (a loot gremlin still on the run gets its chance first)
      floorClearCheck();
      hudSync();
    }
    /* (v314) who the camera listens to: a Super Fiend's own framing when it has one (its cinematics, its endings), then a
       ridden form that frames itself (k > 0: Susano O's airship, centred on the drawn ship), then the rift's, then a form's
       zoom-only focus. Before, a Super Fiend floor's hook (always present, mostly null) or any rift's camera hid the ridden
       form's framing entirely, so on those floors the airship sat high on the screen. */
    function camPick() { const v = vehOn() && VEH.cam ? VEH.cam() : null, own = v && v.k > 0;
      { const rc = RIFT && RIFT.cineCam ? RIFT.cineCam() : null; if (rc) return rc; }   /* (v388 R: a rift's sealing frames itself, over a fiend's own framing) */
      { const ac = AN && AN.camFocus ? AN.camFocus() : null; if (ac) return ac; }   /* v475 GA: a summon's ultimate frames itself (Gabriel's Eden Reborn: the risen Oracle and the heart high over the field) */
      if (FD && FD.camFocus) { const f = FD.camFocus(); return f || (own ? Object.assign({}, v, { zoom: Math.min(v.zoom || 1, 0.78) }) : null); }   /* (a fiend arena keeps its wider view) */
      if (RIFT && RIFT.cam) return own ? v : RIFT.cam();
      return v; }
    function m2tick(key, every, f) { g['tk_' + key] = (g['tk_' + key] || 0) - curDt; if (g['tk_' + key] <= 0) { g['tk_' + key] = every; f(); } }
    /* drifting dust, fireflies, snow, embers, leaves and sparkles: each land has its own air */
    function ambient(dt) {
      for (const p of amb) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind === 'greenflies') { p.vx += Math.sin(g.t * 1.3 + p.ph2) * dt * 0.5; p.vy += Math.cos(g.t * 1.1 + p.ph) * dt * 0.4; p.vx *= 1 - dt * 0.3; p.vy *= 1 - dt * 0.3; } if (p.kind === 'leaf' || p.kind === 'petal') { p.rot += p.vr * dt; p.vx += Math.sin(g.t * 2 + p.ph) * dt * 0.8; } }
      for (let i = amb.length - 1; i >= 0; i--) if (amb[i].life <= 0) amb.splice(i, 1);
      const storm = !F.fiend && PB.storm;
      // (a Super Fiend's arena keeps fewer motes in the air, and none on a device that has had to give up its light passes)
      if (amb.length > (storm ? 90 : F.fiend ? 18 : 46) || reduceMotion || (F.fiend && fiendLow())) return;
      const FDA = F.fiend && FIEND_DEFS[F.fiend.id], kind = FDA && 'ambient' in FDA ? FDA.ambient : PB.ambient; if (!kind) return;
      const rate = (kind === 'greenflies' ? 9 : kind === 'snow' ? 14 : kind === 'leaves' ? 4 : kind === 'petals' ? 6 : kind === 'sand' || kind === 'wind' ? 10 : 8) * (storm ? (storm === 'sand' ? 1 + 1.3 * (g.stormK || 0) : 3) : PB.haze ? 1.8 : 1);
      if (Math.random() > rate * dt) return;
      const w = api.W / TS / 2 + 1, h = api.H / TS / 2 + 1, x = cam.x + (Math.random() * 2 - 1) * w, y = cam.y + (Math.random() * 2 - 1) * h;
      const P = { x, y, vx: 0, vy: 0, life: 3 + Math.random() * 3, max: 6, ph: Math.random() * 6.28, kind, rot: Math.random() * 6, vr: 0, size: 1 };
      if (kind === 'snow') { P.y = cam.y - h; P.vx = -0.4 + Math.random() * 0.3; P.vy = 1 + Math.random() * 0.8; P.size = 1.5 + Math.random() * 2; P.life = P.max = 8; if (storm) { P.x = cam.x + w; P.vx = -(5 + Math.random() * 3); P.vy = 1.5 + Math.random(); P.life = P.max = 3; } }
      else if (kind === 'sand' || kind === 'wind') { P.x = cam.x - w; P.vx = (kind === 'sand' ? 5 : 7) + Math.random() * 3; P.vy = (Math.random() - 0.5) * 0.6; P.size = 2 + Math.random() * 3; P.life = P.max = 2.5 + Math.random(); }
      else if (kind === 'steam') { P.y = cam.y + h; P.vy = -1.2 - Math.random() * 0.8; P.vx = (Math.random() - 0.5) * 0.4; P.size = 4 + Math.random() * 5; P.life = P.max = 4; }
      else if (kind === 'petals') { P.kind = 'petal'; P.y = cam.y - h; P.vx = 0.4 + Math.random() * 0.8; P.vy = 0.7 + Math.random() * 0.5; P.vr = 3 + Math.random() * 3; P.size = 3 + Math.random() * 2; P.life = P.max = 9; P.c = Math.random() < 0.5 ? '#FF9BD2' : Math.random() < 0.5 ? '#FFFFFF' : '#FFE3F0'; }
      else if (kind === 'embers') { P.vy = -0.6 - Math.random() * 0.8; P.vx = (Math.random() - 0.5) * 0.4; P.size = 1.5 + Math.random() * 2; }
      else if (kind === 'leaves') { P.kind = 'leaf'; P.x = cam.x - w; P.vx = 1.2 + Math.random(); P.vy = 0.3 + Math.random() * 0.4; P.vr = 2 + Math.random() * 3; P.size = 3 + Math.random() * 2; P.life = P.max = 9; P.c = Math.random() < 0.5 ? '#9BD178' : '#FFE37A'; }
      else if (kind === 'goldmotes') { P.vx = (Math.random() - 0.5) * 0.08; P.vy = -0.05; P.size = 1.5 + Math.random() * 2; P.life = P.max = 5 + Math.random() * 3; }
      else if (kind === 'greenflies') { P.vx = (Math.random() - 0.5) * 0.4; P.vy = (Math.random() - 0.5) * 0.3; P.size = 2.2 + Math.random() * 1.6; P.life = P.max = 6 + Math.random() * 4; P.ph2 = Math.random() * 6.28; }
      else if (kind === 'fireflies') { P.vx = (Math.random() - 0.5) * 0.3; P.vy = (Math.random() - 0.5) * 0.3; P.size = 2 + Math.random() * 1.5; }
      else if (kind === 'sparkles') { P.vy = -0.15; P.size = 2 + Math.random() * 2.5; P.life = P.max = 2 + Math.random() * 2; }
      else if (kind === 'wisps') { P.vy = -0.25; P.vx = (Math.random() - 0.5) * 0.2; P.size = 2.5 + Math.random() * 2; }
      else { P.vx = (Math.random() - 0.5) * 0.15; P.vy = -0.08; P.size = 1 + Math.random() * 1.5; }
      amb.push(P);
    }
    let hudKey = '', hudGoal = '', objC = null;
    function hudSync() {
      const left = mons.filter(m => !m.dead && m.type !== 'gremlin' && (!m.boss || m.lesser)).length, bossUp = g.boss && !g.boss.dead, RL = RULES ? RULES.label() : '', four = g.bossN > 1 ? ` · ${g.bossDown || 0}/${g.bossN} down` : '';
      const key = bossUp ? `b${Math.ceil(g.boss.hp)}|${g.coins}|${g.boss.act === 'sleep' ? 1 : 0}|${FD ? FD.S.phase : 0}|${four}` : `${left}|${g.coins}|${g.cleared ? 1 : 0}|${RL}|${RIFT ? RIFT.goal() : ''}`;
      if (key === hudKey) return;
      hudKey = key;
      if (bossUp) api.hud({ score: g.coins, hearts: 0, max: 0, goal: hudGoal = FD ? FD.goal() : g.boss.goalFn ? g.boss.goalFn() /* v420 CB: a boss with its own line (Abaddon, 20o2) */ : g.boss.act === 'sleep' ? `Find ${g.boss.bname} in the arena` : `${g.boss.bname} · ${Math.max(0, Math.ceil(g.boss.hp / g.boss.maxhp * 100))}%${four}` });
      else if (RIFT) api.hud({ score: g.coins, hearts: 0, max: 0, goal: hudGoal = g.won ? 'Section clear!' : RIFT.goal() });
      else api.hud({ score: g.coins, hearts: 0, max: 0, goal: hudGoal = (g.won ? 'Floor clear!' : left ? `${left} monster${left > 1 ? 's' : ''} left · ${PB.name}` : g.cleared ? 'The boss is coming!' : RULES && !RULES.keysDone() ? 'Find the keys' : 'Floor clear!') + (RL ? ' · ' + RL : '') });
    }

    /* ---------- drawing ---------- */
    let lc = null, lx = null, shX = 0, shY = 0;
    const SKIP = {};
    let miniMap = null;
    const Tz = () => TS * g.zoom, SK = () => Math.min(arc.dpr || 1, 2);
    // where a picture drawn pixel for pixel lands: on the screen's own pixel grid, which is sharper, and several times
    // cheaper to draw where the drawing is not done by the graphics chip, than between pixels (set from the canvas's
    // transform at the start of every frame; on a screen of coarse pixels, where a whole pixel is a step the eye can see,
    // things are left to glide between them)
    let snK = 1, snE = 0, snF = 0, snOn = false;
    const snX = v => snOn ? (Math.round(v * snK + snE) - snE) / snK : v, snY = v => snOn ? (Math.round(v * snK + snF) - snF) / snK : v;
    function sx(x) { return (x - cam.x) * TS * g.zoom + api.W / 2 + shX; }
    function sy(y) { return (y - cam.y) * TS * g.zoom + api.H / 2 + shY; }
    const isExp = (x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return inMap(tx, ty) && explored[ty * MW + tx] === 1; };
    const bioAt = (x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return inMap(tx, ty) && M.BI ? BIOME_ORDER[M.BI[ty * MW + tx]] || F.biome : F.biome; };   /* v443 SB: the land a trap stands in (its picture's light) */
    // ground chunks, painted once and reused
    const chunks = new Map(); let chunkTS = 0, chunkK = 1; const WHOLE = [0, 0, DunWorld.CH, DunWorld.CH];
    const CH = DunWorld.CH, CHUNK_MAX = 40;   // the view (up to 3 x 5 chunks) and the ring round it (5 x 7) fit with room to spare
    // a full cache lets go of a chunk outside the view and its ring first (the oldest of those), so the ring is never
    // thrown out to make room for itself
    let ringB = null;
    /* FA: the forest keeps fewer (the view's and those he walks toward), told by the forest itself; every other stage CHUNK_MAX as ever */
    const hdRoom = () => (typeof HD !== 'undefined' && HD.on() && HD.room && !FD && !FR ? HD.room(M, CH * Math.max(1, Math.round(TS * Math.min(arc.dpr || 1, 1.5) * DRAWK.world))) : 0);   /* v654: (31a room: a stage whose ground is kept whole paints none of it in play) */
    const chunkCap = () => Math.max(hdRoom() && [...chunks.values()].reduce((n, v) => n + (v.none ? 1 : 0), 0) + hdRoom(), chunkCap0());
    const chunkCap0 = () => (FR && FR.chunkMax && ringB ? FR.chunkMax(ringB[2] - ringB[0] - 1, ringB[3] - ringB[1] - 1) : ringB && !FD && !(warmB && g.t < warmUntil) ? Math.min(CHUNK_MAX, Math.max(16, (ringB[2] - ringB[0] + 1) * (ringB[3] - ringB[1] + 1) + 5)) /* v641: the view and its ring, five more (memory on a phone); a view about to widen: all */ : CHUNK_MAX);
    /* (v464 RZ-U) a view about to widen (an Anima's ultimate pulling the camera back) can have its floor painted ahead: warmView(z, x, y, secs)
       names the chunks the view at g.zoom x z round (x, y) (default the camera) will show; for secs they are painted one an idle frame
       (after the view's own and its ring's, within the same budget) and kept from being let go before the rest of the cache */
    let warmB = null, warmUntil = 0;
    function warmView(z, x, y, secs) { if (FD || !(z > 0)) return; const T = TS * Math.max(0.2, g.zoom * Math.min(1, z)), px = x == null ? cam.x : x, py = y == null ? cam.y : y;
      warmB = [Math.max(0, Math.floor((px - api.W / 2 / T - 1) / CH)), Math.max(0, Math.floor((py - api.H / 2 / T - 2) / CH)), Math.min(Math.floor((MW - 1) / CH), Math.floor((px + api.W / 2 / T + 1) / CH)), Math.min(Math.floor((MH - 1) / CH), Math.floor((py + api.H / 2 / T + 2) / CH))];
      if ((warmB[2] - warmB[0] + 1) * (warmB[3] - warmB[1] + 1) > CHUNK_MAX - 6) warmB = null; else warmUntil = g.t + (secs || 3); }
    const inWarm = (x, y) => !!warmB && g.t < warmUntil && x >= warmB[0] && x <= warmB[2] && y >= warmB[1] && y <= warmB[3];
    const inRing = k => { if (!ringB) return false; const i = k.indexOf(','), x = +k.slice(0, i), y = +k.slice(i + 1); return (x >= ringB[0] && x <= ringB[2] && y >= ringB[1] && y <= ringB[3]) || inWarm(x, y) /* v464 RZ-U */; };
    const farChunk = () => { for (const k of chunks.keys()) if (!inRing(k)) return k; return null; };
    /* (v447 K, the user: "When the anima gate open after you solved puzzle, it glitches for one frame": a door's retile threw
       the whole cache away, and the frame after it painted three chunks and left holes in the floor where the rest belong.)
       A changed tile now marks only the chunks it touches (with two tiles round it, for the edges, shade and cliffs that
       reach over); retile() marks those stale, or every chunk when it was told nothing (tiles written straight into the map).
       A stale chunk is drawn as it was until its new picture is painted: the ones in view at once (up to 4 a frame), the
       ring round the view one a frame. Nothing is ever drawn as a hole. */
    const tileDirty = new Set(), stale = new Set();
    const reachT = () => (typeof HD !== 'undefined' && HD.on() ? 4 : 2);   /* v639 HD: (an HD ground's walls and their shadows reach over more tiles) */
    function dirtyTile(x, y) { const r = reachT(); for (let cy = Math.floor((y - r) / CH); cy <= Math.floor((y + r) / CH); cy++) for (let cx = Math.floor((x - r) / CH); cx <= Math.floor((x + r) / CH); cx++) if (cx >= 0 && cy >= 0) tileDirty.add(cx + ',' + cy); }
    function staleChunks() {
      if (tileDirty.size) { tileDirty.forEach(k => { if (chunks.has(k)) stale.add(k); }); tileDirty.clear(); }
      else chunks.forEach((v, k) => stale.add(k));
    }
    /* (v447 K) the pictures a door's tiles will need, painted ahead: prepTiles([[x, y, tile], ...]) (a gate calls it as its door
       starts to open) queues the chunks those tiles touch; one a frame, each is painted with the tiles set as they will be
       (then put back). When the retile comes and the tiles are as promised, the stale chunk takes its ready picture at once:
       no hole, and no painting in that frame. A chunk whose tiles turned out otherwise is painted as usual. */
    const prepQ = [], prepped = new Map();
    function prepTiles(list) { if (!Array.isArray(list) || !list.length) return; const keys = new Set(), r = reachT(); for (const [x, y] of list) for (let cy = Math.floor((y - r) / CH); cy <= Math.floor((y + r) / CH); cy++) for (let cx = Math.floor((x - r) / CH); cx <= Math.floor((x + r) / CH); cx++) if (cx >= 0 && cy >= 0 && cx * CH < MW && cy * CH < MH) keys.add(cx + ',' + cy);
      keys.forEach(k => { const o = prepped.get(k); if (o) { freeChunk(o.cv); prepped.delete(k); } prepQ.push({ k, list: list.map(q => q.slice()) }); }); }
    function prepOne() { const job = prepQ.shift(); if (!job) return false; if (job.list.every(([x, y, t]) => G[y * MW + x] === t)) return true;   /* (already done: its retile repainted it) */ const i = job.k.indexOf(','), cx = +job.k.slice(0, i), cy = +job.k.slice(i + 1), was = job.list.map(([x, y]) => G[y * MW + x]);
      const k2 = Math.max(1, Math.round(TS * Math.min(arc.dpr || 1, 1.5) * DRAWK.world)) / TS;
      try { job.list.forEach(([x, y, t]) => { G[y * MW + x] = t; }); prepped.set(job.k, { cv: chunkPic(cx, cy, k2), list: job.list, TS, k2 }); } catch (e) {} finally { job.list.forEach(([x, y], n) => { G[y * MW + x] = was[n]; }); }
      return true; }
    const chunkPic = (cx, cy, k2) => (FR && FR.chunk && FR.chunk(cx, cy, TS, k2)) || DunWorld.chunk(M, cx, cy, TS, k2);   /* AF: the forest's ground, cliffs and water, a chunk at a time, in this cache and its budget */
    const dropPrep = k => { const o = prepped.get(k); if (o) { prepped.delete(k); freeChunk(o.cv); } };
    const freeChunk = cv => { try { if (cv && cv.getContext) cv.width = cv.height = 1; } catch (e) {} };
    function getChunk(cx, cy, mayPaint, mayFresh) {
      // (v389 F, the user: the floor showed its tiles. At k = 1.5 an odd tile size (47 on a phone) put every other tile edge
      // on half a pixel: both tiles painted it half-covered, so a faint line ran along it. k is nudged so a tile is a whole
      // number of the chunk's pixels)
      const k2 = Math.max(1, Math.round(TS * Math.min(arc.dpr || 1, 1.5) * DRAWK.world)) / TS;
      if (chunkTS !== TS || chunkK !== k2) { chunks.clear(); stale.clear(); chunkTS = TS; chunkK = k2; }
      const key = cx + ',' + cy;
      let c = chunks.get(key);
      if (c && stale.has(key) && prepped.has(key)) { const o = prepped.get(key); prepped.delete(key); if (o.TS === TS && o.k2 === k2 && o.list.every(([x, y, t]) => G[y * MW + x] === t)) { stale.delete(key); chunks.delete(key); chunks.set(key, o.cv); freeChunk(c); return o.cv; } freeChunk(o.cv); }   // (v447 K: painted ahead)
      if (c && stale.has(key) && mayFresh) { const n = chunkPic(cx, cy, k2); stale.delete(key); dropPrep(key); chunks.delete(key); chunks.set(key, n); if (n !== c) freeChunk(c); /* FA: (the forest may hand the same picture back until its new one is painted) */ return n; }   // (v447 K)
      if (c) { chunks.delete(key); chunks.set(key, c); return c; }
      if (!mayPaint) return null;
      c = chunkPic(cx, cy, k2); dropPrep(key);
      chunks.set(key, c);
      while (chunks.size > chunkCap()) { const k = farChunk() || chunks.keys().next().value; freeChunk(chunks.get(k)); /* FA: given back at once (v641: in every stage) */ chunks.delete(k); stale.delete(k); }
      return c;
    }
    const sheetWarm = (cx, cy) => !!(FR && FR.sheetWarm && FR.sheetWarm(cx, cy, Math.max(1, Math.round(TS * Math.min(arc.dpr || 1, 1.5) * DRAWK.world)) / TS));   /* (forest-stream) */
    function prewarm() {
      tileDirty.clear();   // (v447 K: tiles set while the stage was laid out are in the first pictures already)
      if (FD) return;   // v651 HD: (a boss's arena brings its own ground, 20h: these pictures were never shown there and held 15 MB through the fight)
      if (typeof HD !== 'undefined' && HD.lays()) return;   /* v654 HD: (nor where a rift's own part keeps the ground: 381) */
      const T = TS, x0 = Math.floor((cam.x - api.W / 2 / T - 1) / CH), x1 = Math.floor((cam.x + api.W / 2 / T + 1) / CH), y0 = Math.floor((cam.y - api.H / 2 / T - 2) / CH), y1 = Math.floor((cam.y + api.H / 2 / T + 2) / CH);
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (cx >= 0 && cy >= 0 && cx * CH < MW && cy * CH < MH && !sheetWarm(cx, cy)) getChunk(cx, cy, true);
    }
    // fog over places not explored yet
    /* v467 CF (the user, of the Garden: "square-edged lighter and darker blocks"): the fog was one pixel a tile, blown up by
       the browser; its edge followed the explored tiles' staircase and came out hard (on the phone as in Chrome), so the
       explored ground and the void beside it showed as lighter and darker squares. Now the fog's edge is worked out here: the
       explored mask blurred over about two tiles (two 3 x 3 passes on the tiles), sampled smoothly at FOGS pixels a tile, so it
       is a soft rounded shade whatever the browser does when it enlarges it. Only the tiles round what was just explored are
       worked out again (fogBox). window.__FOG_OLD = 1: as v466 */
    const FOGS = (typeof window !== 'undefined' && window.__FOG_OLD === 1) ? 1 : 4, NOFOG = !!F.forest /* AF H2: a 656 x 704 map would ask ~60 MB of fog here; the forest has none */, FW = NOFOG ? 1 : MW * FOGS, FH = NOFOG ? 1 : MH * FOGS;
    const OPEN_SKY = (() => { try { const G0 = F.rift && F.rift.gate && RIFT_GATES[F.rift.id]; return !!(G0 && G0.openSky && G0.openSky()); } catch (e) { return false; } })();   /* (a gate whose sky lies open round it from the start: Taurus and Virgo in their HD dress) */
    const fogC = document.createElement('canvas'); fogC.width = FW; fogC.height = FH;
    const fogX = fogC.getContext('2d'); let fogDirty = true, fogBox = null;
    // (the fog's pixels are kept here, in the page's own memory, and only ever written to the canvas: reading a canvas
    // back stalls until everything drawn so far is finished, which cost more than the rest of the overlay together)
    const fogImg = fogX.createImageData(FW, FH), FOGRGB = hexRGB(PB.fog || FOG_COL[F.biome] || '#07050E');
    { const d = fogImg.data; for (let i = 0; i < FW * FH; i++) { d[i * 4] = FOGRGB[0]; d[i * 4 + 1] = FOGRGB[1]; d[i * 4 + 2] = FOGRGB[2]; d[i * 4 + 3] = OPEN_SKY ? 0 : 255; } }
    const fogA = new Float32Array(NOFOG ? 1 : MW * MH).fill(OPEN_SKY ? 0 : 1), fogT = new Float32Array(NOFOG ? 1 : MW * MH);
    const fogMark = (x, y) => { if (!fogBox) fogBox = [x, y, x, y]; else { if (x < fogBox[0]) fogBox[0] = x; if (y < fogBox[1]) fogBox[1] = y; if (x > fogBox[2]) fogBox[2] = x; if (y > fogBox[3]) fogBox[3] = y; } };
    function fogSync() { if (!fogDirty || NOFOG) return; fogDirty = false; fogV++; const d = fogImg.data;
      if (FOGS === 1) { for (let i = 0; i < MW * MH; i++) if (explored[i]) d[i * 4 + 3] = 0; fogX.putImageData(fogImg, 0, 0); return; }
      const B = fogBox || [0, 0, MW - 1, MH - 1]; fogBox = null; const cX = x => x < 0 ? 0 : x >= MW ? MW - 1 : x, cY = y => y < 0 ? 0 : y >= MH ? MH - 1 : y, SEEN = typeof HD !== 'undefined' && HD.on('belfry') ? 0.3 : typeof HD !== 'undefined' && (HD.on('dunes') || HD.on('aurora') /* v654 HD */ || HD.on('yuggoth') /* v719 HD */ || HD.on('library') /* v721 HD */ || HD.on('sepulchre') /* v653 HD: (Rift 4's void and sky likewise) */) ? 0 /* v683: (it was 0.12: a tint of 4 % nobody saw, laid over the whole screen every frame) */ : typeof HD !== 'undefined' && HD.on('garden') ? 0.3 /* v650 HD: (the open sky of Rift 2 and 3 likewise: only land not yet seen is hidden) */ : typeof HD !== 'undefined' && HD.on('moon') ? 0 /* v650 HD: (the Gate of Pisces: its frozen sea and sky lie open) */ : 1, raw = (x, y) => { const k = cY(y) * MW + cX(x); return explored[k] || OPEN_SKY ? 0 : G[k] === T_GAP ? SEEN : 1; };   /* v639 HD: (the Belfry's open sea stays readable where nothing was explored; what stands in it stays hidden) */   /* v515 SE: past the map's edge reads as its edge tile (it read as fog: a dark band along the edge, cut off hard where the fog stops, over the open sky) */
      const x0 = Math.max(0, B[0] - 3), y0 = Math.max(0, B[1] - 3), x1 = Math.min(MW - 1, B[2] + 3), y1 = Math.min(MH - 1, B[3] + 3);
      // two 3 x 3 box passes over the tiles (the first into fogT, the second back into fogA), a margin read round the box
      const at = (A, x, y) => A[cY(y) * MW + cX(x)];
      for (let y = Math.max(0, y0 - 1); y <= Math.min(MH - 1, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(MW - 1, x1 + 1); x++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += raw(x + i, y + j); fogT[y * MW + x] = s / 9; }
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const xx = cX(x + i), yy = cY(y + j); s += (xx < Math.max(0, x0 - 1) || yy < Math.max(0, y0 - 1) || xx > Math.min(MW - 1, x1 + 1) || yy > Math.min(MH - 1, y1 + 1)) ? at(fogA, xx, yy) : at(fogT, xx, yy); } fogA[y * MW + x] = s / 9; }
      // sampled smoothly: each pixel between the four tile centres round it
      const px0 = Math.max(0, x0 * FOGS - FOGS), py0 = Math.max(0, y0 * FOGS - FOGS), px1 = Math.min(FW - 1, (x1 + 2) * FOGS - 1), py1 = Math.min(FH - 1, (y1 + 2) * FOGS - 1);
      for (let py = py0; py <= py1; py++) { const v = (py + 0.5) / FOGS - 0.5, ty = Math.floor(v), fy = v - ty; for (let px = px0; px <= px1; px++) { const u = (px + 0.5) / FOGS - 0.5, tx = Math.floor(u), fx = u - tx;
        const a = at(fogA, tx, ty) * (1 - fx) + at(fogA, tx + 1, ty) * fx, b = at(fogA, tx, ty + 1) * (1 - fx) + at(fogA, tx + 1, ty + 1) * fx, k = a * (1 - fy) + b * fy, e = k * k * (3 - 2 * k);
        d[(py * FW + px) * 4 + 3] = Math.round(255 * e); } }
      fogX.putImageData(fogImg, 0, 0, px0, py0, px1 - px0 + 1, py1 - py0 + 1); }
    /* v571 R13: surfaces of other orientations (a rift module's surfAt(x, y) -> radians: 0 the floor, PI a ceiling, +-PI/2 a wall); the
       camera's roll g.roll.a is the module's to set (it eases it to the pet's surface, and turns it through a jump) */
    const rollActive = () => !!(RIFT && RIFT.surfAt);
    const surfAng = (x, y) => (RIFT && RIFT.surfAt ? RIFT.surfAt(x, y) || 0 : 0);
    const petSurf = () => (RIFT && RIFT.petSurf ? RIFT.petSurf() : surfAng(me.x, me.y));
    function drawWorld(c) {
      const W = api.W, H = api.H, T = Tz();
      if (FD) { FD.drawArena(c, W, H, cam, T, g.t); return; }
      const lean = FR ? Math.abs(g.roll.a) : 0, RW = lean ? W * Math.cos(lean) + H * Math.sin(lean) : g.roll.a ? Math.hypot(W, H) : W, RH = lean ? H * Math.cos(lean) + W * Math.sin(lean) : g.roll.a ? Math.hypot(W, H) : H;   /* (forest-stream: the forest's bank is a few degrees: only what it shows) */   /* (v571 R13: a rolled camera sees the circle round the centre) */
      const x0 = Math.floor(cam.x - RW / 2 / T) - 1, x1 = Math.ceil(cam.x + RW / 2 / T) + 1, y0 = Math.floor(cam.y - RH / 2 / T) - 2, y1 = Math.ceil(cam.y + RH / 2 / T) + 2;
      // the backdrop shows only through the gaps and past the edge of the map: it is painted inside the box round those
      // (a tile wider all round, for the rounded corners of the ground beside a gap), and not at all when there are none
      let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
      const box = (ax, ay, bx, by) => { if (ax < bx0) bx0 = ax; if (ay < by0) by0 = ay; if (bx > bx1) bx1 = bx; if (by > by1) by1 = by; };
      if (x0 < 0) box(x0, y0, -1, y1); if (x1 >= MW) box(MW, y0, x1, y1); if (y0 < 0) box(x0, y0, x1, -1); if (y1 >= MH) box(x0, MH, x1, y1);
      const hdO = OPEN_SKY || (typeof HD !== 'undefined' && HD.on() && HD.open && HD.open());   /* v642 HD: (the sea is seen behind the walls too) */
      for (let ty = Math.max(0, y0); ty <= Math.min(MH - 1, y1); ty++) for (let tx = Math.max(0, x0); tx <= Math.min(MW - 1, x1); tx++) if (G[ty * MW + tx] === T_GAP || (hdO && G[ty * MW + tx] === T_SOLID) || (FR && FR.open && FR.open(tx, ty)) /* FA: ground the forest does not paint, though it stops a walker */) box(tx, ty, tx, ty);
      const open = bx1 >= bx0;
      if (open) {
        const rl = g.roll.a ? 1 : 0, X0 = Math.max(rl ? -W : 0, Math.floor(sx(bx0 - 1))), Y0 = Math.max(rl ? -H : 0, Math.floor(sy(by0 - 1))), X1 = Math.min(rl ? 2 * W : W, Math.ceil(sx(bx1 + 2))), Y1 = Math.min(rl ? 2 * H : H, Math.ceil(sy(by1 + 2)));
        if (X1 > X0 && Y1 > Y0) { c.save(); c.beginPath(); c.rect(X0, Y0, X1 - X0, Y1 - Y0); c.clip();
          if (FR && FR.backdrop && FR.backdrop(c, W, H, T)) { /* AF: the forest's far view, in the same clipped box */ } else if (!SKIP.backdrop) DunWorld.backdrop(c, PB.gap, W, H, cam.x, cam.y, T, g.t); else { c.fillStyle = PB.bg; c.fillRect(0, 0, W, H); }
          c.restore(); }
      }
      // gaps from another land (a lava pool on a sky floor) get their own look
      let gs = null;
      if (!OPEN_SKY /* (one sky all round) */) for (let ty = Math.max(0, y0); ty <= Math.min(MH - 1, y1); ty++) for (let tx = Math.max(0, x0); tx <= Math.min(MW - 1, x1); tx++) {
        const kk = ty * MW + tx; if (G[kk] !== T_GAP) continue;
        const gb = BIOMES[BIOME_ORDER[M.BI[kk]]]; if (gb.gap === PB.gap) continue;
        if (!gs || gs.kind !== gb.gap) { gs = DunWorld.gapStyle(c, gb.gap, cam.x, cam.y, T, W, H); gs.kind = gb.gap; }
        c.fillStyle = gs.base; c.fillRect(sx(tx), sy(ty), T + 0.5, T + 0.5);
        if (gs.pat) { c.fillStyle = gs.pat; c.fillRect(sx(tx), sy(ty), T + 0.5, T + 0.5); }
      }
      // ground chunks
      const cx0 = Math.max(0, Math.floor(x0 / CH)), cx1 = Math.min(Math.floor((MW - 1) / CH), Math.floor(x1 / CH)), cy0 = Math.max(0, Math.floor(y0 / CH)), cy1 = Math.min(Math.floor((MH - 1) / CH), Math.floor(y1 / CH));
      const hdL = (FR && FR.sheet && FR.sheet(c, Math.max(1, Math.round(TS * Math.min(arc.dpr || 1, 1.5) * DRAWK.world)) / TS)) /* (forest-stream: the forest lays its own ground and paints it ahead, 30d5; false without a GPU: the way below) */ || typeof HD !== 'undefined' && HD.on() && HD.lay(c);   /* v654 HD: (Rift 5: its ground is whole and kept by 381; no picture of it is made here, none ahead) */
      let paints = hdL ? 1 : 0, fresh = 0; ringB = [cx0 - 1, cy0 - 1, cx1 + 1, cy1 + 1];
      for (let cy = hdL ? cy1 + 1 : cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
        const k = cx + ',' + cy, had = chunks.has(k), was = had && stale.has(k), cv = getChunk(cx, cy, paints < ((FR && FR.chunkQuick && FR.chunkQuick()) || (typeof HD !== 'undefined' && HD.on() && HD.quick && HD.quick()) /* v639 HD: (its ground hands over a stand-in and paints in steps: never a hole) */ ? 99 : 3) /* FA: the forest hands over what it has and paints in steps of its own */, fresh < 4);
        if (was && !stale.has(k)) fresh++;
        if (!cv || SKIP.chunks) continue;
        if (!had) paints++; if (cv.none) continue;   /* v654: (nothing but the void) */
        if ((FR && FR.chunk) || hdO /* v642 HD: the sea lies under it too */) { /* FA: laid edge to edge on whole pixels: its water is see-through, and two pictures over one another by half a pixel print a line through a pool */ const m = c.getTransform(), rx = v => (m.b || m.c ? v : (Math.round(v * m.a + m.e) - m.e) / m.a), ry = v => (m.b || m.c ? v : (Math.round(v * m.d + m.f) - m.f) / m.d), a = cv.at || WHOLE, X0 = rx(sx(cx * CH + a[0])), Y0 = ry(sy(cy * CH + a[1])), X1 = rx(sx(cx * CH + a[2])), Y1 = ry(sy(cy * CH + a[3])); if (X1 <= 0 || Y1 <= 0 || X0 >= W && !g.roll.a || Y0 >= H && !g.roll.a) continue; c.drawImage(cv, X0, Y0, X1 - X0, Y1 - Y0); }
        else c.drawImage(cv, sx(cx * CH), sy(cy * CH), CH * T + 0.5, CH * T + 0.5);
      }
      // warm the next ring of chunks a little at a time (while there is room for it, or something farther off to let go)
      if (paints === 0 && fresh === 0 && prepQ.length) { prepOne(); paints++; }   // (v447 K: a door's pictures, ahead of it)
      if (paints === 0 && fresh === 0 && stale.size) { outer2: for (let cy = cy0 - 1; cy <= cy1 + 1; cy++) for (let cx = cx0 - 1; cx <= cx1 + 1; cx++) if (stale.has(cx + ',' + cy)) { getChunk(cx, cy, false, true); paints++; break outer2; } }   // (v447 K: the ring's stale chunks, one a frame)
      if (paints === 0 && g.t > 0.5 && FR && FR.chunkNext) { const q = FR.chunkNext(cx0, cy0, cx1, cy1, (x, y) => chunks.has(x + ',' + y)); if (q) { getChunk(q[0], q[1], true); paints++; } } /* FA: ahead of his steps first */
      else if (paints === 0 && g.t > 0.5 && (chunks.size < CHUNK_MAX || farChunk())) { outer: for (let cy = cy0 - 1; cy <= cy1 + 1; cy++) for (let cx = cx0 - 1; cx <= cx1 + 1; cx++) { if (cx < 0 || cy < 0 || cx * CH >= MW || cy * CH >= MH) continue; if (!chunks.has(cx + ',' + cy)) { getChunk(cx, cy, true); paints++ /* v464 RZ-U */; break outer; } } }
      // (v464 RZ-U) a widening view's floor painted ahead (warmView): one chunk an idle frame, nearest the view first, never past the cache's room
      if (paints === 0 && fresh === 0 && warmB && g.t < warmUntil && g.t > 0.5 && (chunks.size < CHUNK_MAX || farChunk())) { let bk = -1, bd = 1e9; const mx = (cx0 + cx1) / 2, my = (cy0 + cy1) / 2;
        for (let cy = warmB[1]; cy <= warmB[3]; cy++) for (let cx = warmB[0]; cx <= warmB[2]; cx++) { if (chunks.has(cx + ',' + cy)) continue; const d = Math.abs(cx - mx) + Math.abs(cy - my); if (d < bd) { bd = d; bk = cy * 4096 + cx; } }
        if (bk >= 0) { getChunk(bk % 4096, Math.floor(bk / 4096), true); paints++; } }
      // animated touches: shimmering ice and mud, glowing lava cracks
      for (let ty = Math.max(0, y0); ty <= Math.min(MH - 1, y1); ty++) for (let tx = Math.max(0, x0); tx <= Math.min(MW - 1, x1); tx++) {
        const t = G[ty * MW + tx];
        if (t === T_ICE && ((tx * 7 + ty * 3) % 5 === 0)) { const u = (g.t * 0.6 + tx * 0.13 + ty * 0.07) % 1; if (u < 0.25) { c.globalAlpha = Math.sin(u / 0.25 * Math.PI) * 0.7; c.fillStyle = '#FFFFFF'; GFX.star(c, sx(tx + 0.5), sy(ty + 0.4), T * 0.12, '#FFFFFF', 0); c.globalAlpha = 1; } }
      }
    }
    function drawProp(c, p) {
      const T = Tz(), sk = SK(), sp = DunWorld.propSprite(p.kind, TS, sk, p.v, p.biome), k2 = g.zoom / sk * (sp.q || 1) /* v639 HD: (an HD picture has its own sharpness, 31b3d) */, jx = p.flash > 0 ? Math.sin(g.t * 60) * T * 0.08 : 0;
      if (!(self.GARP_HD && GARP_HD.prop(c, p, jx)) && !(self.DUNP_HD && DUNP_HD.prop(c, p, jx)) /* v650 HD: the desert's (343d) */ && !(self.PISGATE_HD && PISGATE_HD.prop(c, p, jx)) /* v650 HD: the Gate of Pisces (35e3) */ && !(self.SEP_PROPS_HD2 && SEP_PROPS_HD2.prop(c, p, jx)) /* v653 HD: the Hall in Two Ages, the Borrowed Stairs (373b4) */ && !(self.SEP_PROPS_HD1 && SEP_PROPS_HD1.prop(c, p, jx)) /* v653 HD: the Clockless Halls, the Drowsing Orrery (373a6) */ && !(self.YUG_PROPS_HD && YUG_PROPS_HD.prop(c, p, jx)) /* v719 HD: the Yuggoth Engine (393a4) */ && !(self.LIB_PROPS_HD && LIB_PROPS_HD.prop(c, p, jx)) /* v721 HD: the Library (403a4) */ && !(self.MOON_PROPS_HD && MOON_PROPS_HD.prop(c, p, jx)) /* Rift 8 in HD (412a4) */ && !(self.BAS_PROPS_HD && BAS_PROPS_HD.prop(c, p, jx)) /* Rift 9 in HD (422a4) */ && !(self.AUR_PROPS_HD1 && AUR_PROPS_HD1.prop(c, p, jx)) /* v654 HD: the Split Iceberg, the Observatory (383a6) */) /* v649 HD: the Garden's trees lean in the wind and fade over a pet behind them (333d) */
      c.drawImage(sp.cv, snX(sx(p.x) - sp.ax * k2 + jx), snY(sy(p.y) - sp.ay * k2), sp.cv.width * k2, sp.cv.height * k2);
      if (p.flash > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = p.flash * 4; blitSized(c, glowSprite(EL(p.el).color), sx(p.x) - T * 0.8, sy(p.y) - T * 1.1, T * 1.6, T * 1.6); c.restore(); }
    }
    function potV(p) { return (self.BELP_HD ? BELP_HD.potV(p) : 0) || (self.GARP_HD ? GARP_HD.potV(p) : 0) /* v649 HD: (333d) */ || (self.DUNP_HD ? DUNP_HD.potV(p) : 0) /* v650 HD: (343d) */ || (self.SEP_PROPS_HD2 ? SEP_PROPS_HD2.potV(p) : 0) /* v653 HD: (373b4) */ || (self.SEP_PROPS_HD1 ? SEP_PROPS_HD1.potV(p) : 0) /* v653 HD: (373a6) */ || (self.YUG_PROPS_HD ? YUG_PROPS_HD.potV(p) : 0) /* v719 HD: (393a4) */ || (self.LIB_PROPS_HD ? LIB_PROPS_HD.potV(p) : 0) /* v721 HD: (403a4) */ || (self.MOON_PROPS_HD ? MOON_PROPS_HD.potV(p) : 0) /* Rift 8 in HD (412a4) */ || (self.BAS_PROPS_HD ? BAS_PROPS_HD.potV(p) : 0) /* Rift 9 in HD (422a4) */ || (self.AUR_PROPS_HD1 ? AUR_PROPS_HD1.potV(p) : 0) /* v654 HD: (383a6) */; }   /* v639 HD: a box's look in an HD rift (31b3d); 0 elsewhere */
    function drawPot(c, p) {
      const T = Tz(), kind = p.kind === 'pot' && BIOMES[p.biome] && BIOMES[p.biome].out ? 'urn' : p.kind === 'pot' && (p.v % 3 === 0) ? 'crate' : p.kind === 'barrel' ? 'xbarrel' : p.kind;
      const sk = SK(), sp = DunWorld.propSprite(kind, TS, sk, potV(p), p.biome || F.biome), k2 = g.zoom / sk * (sp.q || 1);   /* v639 HD: (several looks, their own sharpness) */
      const jig = p.flash > 0 ? (Math.random() - 0.5) * 3 : 0;
      c.drawImage(sp.cv, snX(sx(p.x) - sp.ax * k2 + jig), snY(sy(p.y + 0.3) - sp.ay * k2), sp.cv.width * k2, sp.cv.height * k2);
      if (self.TRAP_ART) TRAP_ART.pot(c, p, kind, sx(p.x), sy(p.y + 0.3), T, g.t);   /* v443 SB: a chest's gold light, a hit's flash (laid with the GPU pass) */
      p.flash = Math.max(0, p.flash - 0.016);
    }
    function drawShrine(c, s) {
      const T = Tz(), S = SHRINES[s.kind], sk = SK(), sp = DunWorld.propSprite(s.used ? 'spent' : 'shrine', TS, sk, 0, F.biome, s.used ? '' : S.color), k2 = g.zoom / sk * (sp.q || 1);
      const X = sx(s.x), Y = sy(s.y + 0.3);
      if (self.RELICS && RELICS.shrine(c, s, X, Y, T, hyp(me.x - s.x, me.y - s.y), S)) return;   /* v398 PR: the painted shrine (20n9c); below, the 2D one */
      c.drawImage(sp.cv, snX(X - sp.ax * k2), snY(Y - sp.ay * k2), sp.cv.width * k2, sp.cv.height * k2);
      if (!s.used) {
        const bob = Math.sin(s.t * 2.5) * T * 0.08, gy = Y - T * 1.95 + bob;
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7 + 0.2 * Math.sin(s.t * 4); const gsz = T * 0.9; blitSized(c, glowSprite(S.color), X - gsz, gy - gsz, gsz * 2, gsz * 2); c.restore();
        GFX.gem(c, X, gy, T * 0.2, S.color);
        if (hyp(me.x - s.x, me.y - s.y) < 4) GFX.textS(c, S.name, X, Y - T * 2.45, Math.max(10, Math.round(T * 0.3)), S.color);
      }
    }
    function drawHazard(c, h) {
      if (h.area || !isExp(h.x, h.y)) return;
      const T = Tz(), X = sx(h.x), Y = sy(h.y), fam = h.fam || HAZ_FAMILY[h.kind] || 'spikes';
      if (fam === 'gas' && self.YUG_PROPS && YUG_PROPS.hazard(c, h, X, Y, T, g.t)) return;   /* v472 YE: a Yuggoth steam vent is a painted grate with GPU steam (20u6d) */
      if (fam === 'spikes') {
        const ice = h.kind === 'icespikes', thorn = h.kind === 'thorns';
        if (self.TRAP_ART && TRAP_ART.spikes(c, h, X, Y, T, g.t, h.pop > 0 ? Math.min(1, h.pop / 0.15) : h.st === 'warn' ? 0.15 * Math.abs(Math.sin(g.t * 30)) : 0, h.bi || (h.bi = bioAt(h.x, h.y)))) return;   /* v443 SB: the painted plate (20n9f) */
        c.fillStyle = 'rgba(0,0,0,.25)'; GFX.rr(c, X - T * 0.42, Y - T * 0.42, T * 0.84, T * 0.84, T * 0.1); c.fill();
        c.fillStyle = h.st === 'warn' ? '#8C5A6B' : ice ? '#9FC4E0' : thorn ? '#4E6A3A' : '#5E5A6A'; GFX.rr(c, X - T * 0.38, Y - T * 0.38, T * 0.76, T * 0.76, T * 0.08); c.fill(); c.lineWidth = 1.5; c.strokeStyle = GFX.line; c.stroke();
        const up = h.pop > 0 ? Math.min(1, h.pop / 0.15) : h.st === 'warn' ? 0.15 * Math.abs(Math.sin(g.t * 30)) : 0;
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const px = X + (i - 1) * T * 0.24, py = Y + (j - 1) * T * 0.24; c.fillStyle = '#2B2433'; c.beginPath(); c.arc(px, py, T * 0.04, 0, 6.283); c.fill(); if (up > 0) { c.fillStyle = ice ? '#DDF6FF' : thorn ? '#6CC15A' : '#E8EEF8'; c.beginPath(); c.moveTo(px - T * 0.06, py); c.lineTo(px, py - T * 0.36 * up); c.lineTo(px + T * 0.06, py); c.closePath(); c.fill(); c.strokeStyle = GFX.line; c.lineWidth = 1; c.stroke(); } }
      } else if (fam === 'gas') {
        const col = h.kind === 'steamvent' ? '#E8F0F8' : h.kind === 'pollen' ? '#FFE37A' : '#9BE07A', base = h.kind === 'steamvent' ? '#6B4E3A' : h.kind === 'pollen' ? '#B85A88' : '#3F5A30', inner = h.kind === 'steamvent' ? '#3E2C20' : h.kind === 'pollen' ? '#8E3F68' : '#1E3A22';
        c.fillStyle = base; c.beginPath(); c.ellipse(X, Y, T * 0.36, T * 0.18, 0, 0, 6.283); c.fill(); c.strokeStyle = GFX.line; c.lineWidth = 1.5; c.stroke();
        c.fillStyle = inner; c.beginPath(); c.ellipse(X, Y, T * 0.22, T * 0.1, 0, 0, 6.283); c.fill();
        const n = h.st === 'warn' ? 3 : 1; for (let i = 0; i < n; i++) { const u = (g.t * (h.st === 'warn' ? 2.5 : 0.8) + i * 0.33 + h.ph) % 1; c.globalAlpha = 1 - u; c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(X + Math.sin(i * 2 + h.ph) * T * 0.1, Y - u * T * 0.6, T * (0.05 + u * 0.06), 0, 6.283); c.stroke(); } c.globalAlpha = 1;
      } else {
        const sand = h.kind === 'sandspout'; if (sand && self.DUNP_HD && DUNP_HD.spout(c, h, X, Y, T, g.t)) return;   /* v650 HD: Rift 3's sand spout is a model (343d); its ring on the ground is the engine's as ever */
        c.fillStyle = sand ? '#B5824C' : '#2A1515'; c.beginPath(); c.ellipse(X, Y, T * 0.4, T * 0.2, 0, 0, 6.283); c.fill(); c.strokeStyle = GFX.line; c.lineWidth = 1.5; c.stroke();
        const glow = h.st === 'warn' ? 0.6 + 0.4 * Math.sin(g.t * 20) : 0.35 + 0.1 * Math.sin(g.t * 3 + h.ph);
        c.fillStyle = sand ? `rgba(255,230,170,${glow})` : `rgba(255,${h.st === 'warn' ? 180 : 111},60,${glow})`; c.beginPath(); c.ellipse(X, Y, T * 0.24, T * 0.1, 0, 0, 6.283); c.fill();
      }
    }
    function drawTrap(c, t) {
      if (!isExp(t.x, t.y)) return;
      const T = Tz(), X = sx(t.x), Y = sy(t.y);
      if (self.CATH_PROPS && CATH_PROPS.trap && CATH_PROPS.trap(c, t, sx, sy, T, g.t)) return;   /* v485 YE: Rift 12's dungeons paint their own mines and laser fences (20zzk3) */
      if (self.DUNP_HD && DUNP_HD.ward(c, t, sx, sy, T, g.t)) return;   /* v650 HD: Rift 3's mine, mouths of darts and flame, light posts as models (343d) */
      if (self.SEP_PROPS_HD2 && SEP_PROPS_HD2.ward(c, t, sx, sy, T, g.t)) return;   /* v653 HD: Rift 4's, in all its four lands (373b4) */
      if (self.MOON_TRAPS_HD && MOON_TRAPS_HD.ward(c, t, sx, sy, T, g.t)) return; /* Rift 8 in HD (412b) */ if (self.BAS_TRAPS_HD && BAS_TRAPS_HD.ward(c, t, sx, sy, T, g.t)) return; /* Rift 9 in HD (422b) */ if (self.LIB_TRAPS_HD && LIB_TRAPS_HD.ward(c, t, sx, sy, T, g.t)) return; /* v721 HD (403b) */ if (self.YUG_TRAPS_HD && YUG_TRAPS_HD.ward(c, t, sx, sy, T, g.t)) return;   /* v719 HD: Rift 6's, in all its three lands (393b) */
      if (self.AUR_PROPS_HD2 && AUR_PROPS_HD2.ward(c, t, sx, sy, T, g.t)) return;   /* v654 HD: Rift 5's, in all its three lands (383b5) */
      if (self.BEL_WARDS && BEL_WARDS.trap(c, t, sx, sy, T, g.t)) return;   /* v642 HD: the Belfry's mine, dart block, flame block and light fence as models (31e) */
      if (t.kind === 'arrow' || t.kind === 'flame') {
        const a = Math.atan2(t.dy, t.dx), fl = t.kind === 'flame';
        c.save(); c.translate(X, Y - T * 0.1); c.rotate(a);
        c.fillStyle = fl ? '#5A4632' : '#5E5A6A'; GFX.rr(c, -T * 0.34, -T * 0.26, T * 0.6, T * 0.52, T * 0.08); c.fill(); c.lineWidth = 1.5; c.strokeStyle = GFX.line; c.stroke();
        c.fillStyle = '#1A1426'; c.beginPath(); c.arc(T * 0.18, 0, T * 0.12, 0, 6.283); c.fill();
        if (fl) { c.fillStyle = `rgba(255,159,67,${0.5 + 0.4 * Math.sin(g.t * 9)})`; c.beginPath(); c.arc(T * 0.18, 0, T * 0.07, 0, 6.283); c.fill(); }
        else if (t.on > 0) { t.on -= 0.016; c.fillStyle = '#FFE37A'; c.beginPath(); c.arc(T * 0.18, 0, T * 0.06, 0, 6.283); c.fill(); }
        c.restore();
      } else if (t.kind === 'saw') {
        if (self.TRAP_ART && TRAP_ART.saw(c, t, sx, sy, T, g.t, t.px == null ? 99 : hyp(me.x - t.px, me.y - t.py), t.bi || (t.bi = bioAt(t.x, t.y)))) return;   /* v443 SB: the painted saw and its track (20n9f) */
        // the track, then the blade
        c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = T * 0.14; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx(t.x0), sy(t.y0)); c.lineTo(sx(t.x1), sy(t.y1)); c.stroke();
        c.strokeStyle = '#8B93A1'; c.lineWidth = T * 0.06; c.stroke();
        const bx = sx(t.px), by = sy(t.py) - T * 0.12, r = T * 0.5;
        c.save(); c.translate(bx, by); c.rotate(t.spin || 0);
        c.beginPath(); for (let i = 0; i < 12; i++) { const aa = i / 12 * 6.283, a2 = aa + 6.283 / 24; c.lineTo(Math.cos(aa) * r, Math.sin(aa) * r); c.lineTo(Math.cos(a2) * r * 0.72, Math.sin(a2) * r * 0.72); } c.closePath();
        c.fillStyle = '#C9D2DC'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = GFX.line; c.stroke();
        c.fillStyle = '#5E5A6A'; c.beginPath(); c.arc(0, 0, r * 0.25, 0, 6.283); c.fill(); c.stroke();
        c.restore();
      } else if (t.kind === 'mine') {
        if (t.st === 'done') return;
        c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(X, Y + T * 0.05, T * 0.3, T * 0.12, 0, 0, 6.283); c.fill();
        c.fillStyle = t.st === 'armed' ? '#FF6F59' : '#6B6F8F'; c.beginPath(); c.ellipse(X, Y - T * 0.08, T * 0.28, T * 0.18, 0, 0, 6.283); c.fill(); c.lineWidth = 1.5; c.strokeStyle = GFX.line; c.stroke();
        c.fillStyle = (Math.floor(g.t * (t.st === 'armed' ? 16 : 2)) % 2) ? '#FF4D6D' : '#5A1E2B'; c.beginPath(); c.arc(X, Y - T * 0.16, T * 0.05, 0, 6.283); c.fill();
        for (let i = 0; i < 4; i++) { const aa = i / 4 * 6.283 + 0.6; c.fillStyle = '#3A3450'; c.beginPath(); c.arc(X + Math.cos(aa) * T * 0.24, Y - T * 0.08 + Math.sin(aa) * T * 0.14, T * 0.035, 0, 6.283); c.fill(); }
      } else if (t.kind === 'fence') {
        const X1 = sx(t.x1), Y1 = sy(t.y1);
        // (charging: a dashed thread of warning; on: a ray of soft light from lamp to lamp)
        if (t.on) { c.save(); c.globalCompositeOperation = 'lighter';
          if (t.on === 1) { const w = T * 0.16 * (0.9 + 0.2 * Math.sin(g.t * 40)); softRay(c, X, Y - T * 0.32, X1, Y1 - T * 0.32, w * 3.2, '#4DF0FF', 0.7); softRay(c, X, Y - T * 0.32, X1, Y1 - T * 0.32, w * 1.5, '#4DF0FF', 1, 0.4); }
          else { c.strokeStyle = 'rgba(77,240,255,.35)'; c.lineWidth = T * 0.05; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(X, Y - T * 0.32); c.lineTo(X1, Y1 - T * 0.32); c.stroke(); c.setLineDash([]); }
          c.restore(); }
        [[X, Y], [X1, Y1]].forEach(([px, py]) => { c.fillStyle = '#3A4466'; GFX.rr(c, px - T * 0.14, py - T * 0.62, T * 0.28, T * 0.66, T * 0.05); c.fill(); c.lineWidth = 1.5; c.strokeStyle = GFX.line; c.stroke(); c.fillStyle = t.on === 1 ? '#4DF0FF' : '#1C2438'; c.beginPath(); c.arc(px, py - T * 0.32, T * 0.07, 0, 6.283); c.fill();
          if (t.on === 1) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6; blitSized(c, glowSprite('#4DF0FF'), px - T * 0.3, py - T * 0.62, T * 0.6, T * 0.6); c.restore(); } });
      }
    }
    function drawStone(c, s) {
      if (!isExp(s.x, s.y)) return;
      const T = Tz(), X = sx(s.x), Y = sy(s.y), P = POWERS[s.kind], bob = Math.sin(s.t * 2.6) * T * 0.08, r = T * 0.3;
      if (self.RELICS && RELICS.stone(c, s, X, Y, T, hyp(me.x - s.x, me.y - s.y), P)) return;   /* v398 PR: the painted power stone (20n9c); below, the 2D one */
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(X, Y + T * 0.12, r * 0.9, r * 0.35, 0, 0, 6.283); c.fill();
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6 + 0.25 * Math.sin(s.t * 5); const gs = T * 0.8; blitSized(c, glowSprite(P.color), X - gs, Y - T * 0.35 + bob - gs, gs * 2, gs * 2); c.restore();
      c.save(); c.translate(X, Y - T * 0.38 + bob); c.rotate(Math.sin(s.t * 1.3) * 0.2);
      c.beginPath(); for (let i = 0; i < 6; i++) { const aa = i / 6 * 6.283 - Math.PI / 2; c.lineTo(Math.cos(aa) * r, Math.sin(aa) * r * 1.25); } c.closePath();
      const gr = c.createLinearGradient(-r, -r, r, r); gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.35, P.color); gr.addColorStop(1, shadeC(P.color, -0.45)); c.fillStyle = gr; c.fill(); c.lineWidth = 2; c.strokeStyle = GFX.line; c.stroke();
      c.globalAlpha = 0.9; drawGlyph(c, P.glyph, 0, 0, r * 1.3, 1); c.globalAlpha = 1;
      c.restore();
      if (hyp(me.x - s.x, me.y - s.y) < 3.5) GFX.textS(c, P.name, X, Y - T * 1.05 + bob, Math.max(10, Math.round(T * 0.28)), P.color);
      if (Math.random() < 0.08) part({ kind: 'star', x: s.x + (Math.random() - 0.5) * 0.6, y: s.y - 0.4 - Math.random() * 0.4, vx: 0, vy: -0.8, life: 0.7, max: 0.7, size: 3, color: P.color });
    }
    function drawMon(c, m) {
      const T = Tz(), X = sx(m.x), Yg = sy(m.y), r = m.r * T, z = ((m.z || 0) + (m.liftZ || 0)) * T;   /* (m.liftZ: a drawn height only, Wind's Pandemonium, 20k3i: hits still find it at its floor spot) */
      // shadow
      if (m.fobj) { if (FD) FD.drawObj(c, m, X, Yg); return; }
      if (!m.under && !m.fiend && !m.ownShade /* FA: a forest beast's living model casts its own */) { c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(X, Yg + r * 0.82, r * (0.95 - Math.min(0.4, z / T * 0.15)), r * 0.3, 0, 0, 6.283); c.fill(); }
      if (m.fiend) { if (FD) FD.drawBoss(c, m, X, Yg); return; }
      if (FR && m.af && m.boss && FR.drawBoss && FR.drawBoss(c, m, X, Yg - z, r)) return;   /* AF H6 */
      if (m.boss && m.hdBoss && m.hdBoss(c, m, X, Yg - z, r)) return;   /* v639 HD guards: a gate's beast drawn by its own model (31b10); (the brood's m.hdDraw is asked below) */
      if (m.boss) { drawBoss(c, m, X, Yg - z, r); return; }
      if (m.falling != null) { const u = 1 - m.falling / 0.55; c.save(); c.globalAlpha = 1 - u; c.translate(X, Yg + u * T * 0.8); c.scale(1 - u * 0.7, 1 - u * 0.7); c.rotate(u * 4); if (m.hdDraw && m.hdDraw(c, m, 0, 0, 0, T, 1)) { c.restore(); return; } /* v639 HD */ const s = DunArt.monSprite(m.type, m.r * TS * SK(), m.ph, m.color, '', false), k2 = g.zoom / SK(); c.drawImage(s.cv, -s.half * k2, -s.half * k2, s.half * 2 * k2, s.half * 2 * k2); c.restore(); return; }
      const RXH = self.REACT_HD && REACT_HD.held ? REACT_HD : null; if (RXH) RXH.back(c, m, X, Yg - z, r, T, g.t);   /* v651: what a reaction put behind this body: the cage's far half, the ice's (36a2) */
      const lit = hyp(m.x - me.x, m.y - me.y) < 8;
      // aura for elites, and a purple flare while a monster winds up its ult
      if (m.elite) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.45 + 0.15 * Math.sin(g.t * 5); const col = AFFIXES[m.affixes[0]].color, s2 = r * 2.4; blitSized(c, glowSprite(col), X - s2, Yg - z - s2, s2 * 2, s2 * 2); c.restore(); }
      if (m.ultFx > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(0.7, m.ultFx) * (0.7 + 0.3 * Math.sin(g.t * 20)); const s2 = r * 2.6; blitSized(c, glowSprite('#E07BF0'), X - s2, Yg - z - s2, s2 * 2, s2 * 2); c.restore(); }
      if (m.hasted > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.3; const s2 = r * 1.8; blitSized(c, glowSprite('#B983F5'), X - s2, Yg - z - s2, s2 * 2, s2 * 2); c.restore(); }
      if (!(m.hdDraw && m.hdDraw(c, m, X, Yg, z, T))) {   /* v639 HD: a rift's modelled brood draws itself (31b5b); else the old sprite */
      const mode = m.type === 'roller' && (m.act === 'roll' || m.act === 'curl') ? 'ball' : m.type === 'crab' && m.block > 0 ? 'block' : m.type === 'skull' && m.pile ? 'pile' : (typeof m.mode === 'string' ? m.mode : '');
      const fcd = m.face < 0 && DunArt.FACED && DunArt.FACED(m.type);   /* v463 SM: a model baked facing each way (Rift 04's brood, 20s7): its own left-facing frames ('<'), not the right-facing one mirrored */
      const s = DunArt.monSprite(m.type, m.r * TS * SK(), m.ph, m.color, fcd ? mode + '<' : mode, m.flash > 0 && !m.boss), k2 = g.zoom / SK();
      const squash = m.squash || 0, hs = m.hitSq * 0.18, bob = m.mv ? Math.sin(m.t * 3 + m.wob) * r * 0.12 : 0;
      const sxk = (1 + hs + squash * 0.25) * (m.face < 0 && !fcd ? -1 : 1), syk = 1 - hs * 0.8 - squash * 0.2 + (m.type === 'blob' || m.type === 'jelly' ? Math.sin(m.t * 8) * 0.06 : 0);
      c.save(); c.translate(snX(X), snY(Yg - z + bob));
      if (mode === 'ball') c.rotate((m.spin || 0) * (m.rx >= 0 ? 1 : -1));
      if (m.type === 'knight' && m.act === 'spin') c.rotate(m.spinFx || 0);
      if (m.type === 'frost' && m.charge > 0) c.rotate((m.spinFx || 0));
      c.scale(sxk, syk);
      if (m.type === 'wisp' || m.type === 'gremlin' && m.life < 3 && Math.floor(g.t * 10) % 2) c.globalAlpha = m.type === 'wisp' ? 0.85 : 0.5;
      c.drawImage(s.cv, -s.half * k2, -s.half * k2, s.half * 2 * k2, s.half * 2 * k2);
      if (m.flash > 0 && !m.boss && DunArt.LITEFL && DunArt.LITEFL[m.type]) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6; c.drawImage(s.cv, -s.half * k2, -s.half * k2, s.half * 2 * k2, s.half * 2 * k2); }   /* v540 MP: (a hit's flash: the picture added on, no white copy kept) */
      c.restore(); }
      if (m.elite) DunArt.crown(c, X, Yg - z - r * (1.05 + (m.hdUp || 0)), r * 0.7);
      if (m.shield > 0) { c.save(); c.globalAlpha = 0.35 + 0.2 * (m.shield / m.shieldMax); c.strokeStyle = '#8FE3F0'; c.lineWidth = 2.5; c.beginPath(); c.arc(X, Yg - z, r * 1.3, 0, 6.283); c.stroke(); c.fillStyle = 'rgba(143,227,240,.15)'; c.fill(); c.restore(); }
      const rxd = RXH && RXH.front(c, m, X, Yg - z, r, T, g.t);   /* v651: modelled ice, cage, frost, cracks (36a2); true: the flat ones below are not wanted */
      if (m.freeze > 0 && !rxd) {   // frozen: a block of ice round it, faceted, lit from within, a frost star over it
        const ix = X, iy = Yg - z - r * 0.1, R2 = r * 1.3; c.save(); c.globalAlpha = Math.min(1, m.freeze * 3);
        const ig = c.createLinearGradient(ix - R2, iy - R2, ix + R2, iy + R2); ig.addColorStop(0, 'rgba(230,250,255,.75)'); ig.addColorStop(0.5, 'rgba(160,220,245,.55)'); ig.addColorStop(1, 'rgba(90,170,220,.6)'); c.fillStyle = ig; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.lineJoin = 'round';
        c.beginPath(); [[-0.55, -1.15], [0.6, -1.05], [1.1, -0.3], [0.95, 0.75], [0.1, 1.1], [-0.9, 0.85], [-1.15, -0.2]].forEach(([px, py], i) => i ? c.lineTo(ix + px * R2, iy + py * R2) : c.moveTo(ix + px * R2, iy + py * R2)); c.closePath(); c.fill(); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(ix - R2 * 0.55, iy - R2 * 1.15); c.lineTo(ix - R2 * 0.1, iy - R2 * 0.2); c.lineTo(ix + R2 * 0.95, iy + R2 * 0.75); c.moveTo(ix - R2 * 0.1, iy - R2 * 0.2); c.lineTo(ix - R2 * 0.9, iy + R2 * 0.85); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(ix - R2 * 0.45, iy - R2 * 0.55, R2 * 0.22, R2 * 0.1, -0.6, 0, 6.283); c.fill();
        c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + g.t; c.beginPath(); c.moveTo(ix + Math.cos(a) * R2 * 0.25, iy - R2 * 1.5 + Math.sin(a) * R2 * 0.25); c.lineTo(ix - Math.cos(a) * R2 * 0.25, iy - R2 * 1.5 - Math.sin(a) * R2 * 0.25); c.stroke(); } c.restore(); }
      if ((m.stun > 0 || m.act === 'dizzy') && !(RXH && RXH.stars(c, X, Yg - z - r * (1.25 + (m.hdUp || 0)), r, g.t))) for (let i = 0; i < 3; i++) { const aa = g.t * 5 + i * 2.09; GFX.star(c, X + Math.cos(aa) * r * 0.8, Yg - z - r * 1.25 + Math.sin(aa) * r * 0.25, 4, '#FFE37A', 1.2); }
      if (m.chill > 0 && !m.freeze && !rxd) { c.fillStyle = 'rgba(127,211,242,.25)'; c.beginPath(); c.arc(X, Yg - z, r * 1.05, 0, 6.283); c.fill(); }
      // a burning monster sheds embers ten times a second, whatever the frame rate (and none while the screen is already full of them)
      if (m.burn > 0 && g.t - (m.emberT || -1) > 0.1 && parts.length < 300) { m.emberT = g.t; part({ kind: 'ember', x: m.x + (Math.random() - 0.5) * m.r, y: m.y - m.r * 0.6, vx: 0, vy: -1.5, life: 0.35, max: 0.35, size: 3, color: '#FF9F43' }); }
      if (m.venom > 0) { c.fillStyle = '#9BE07A'; for (let i = 0; i < Math.min(3, m.venom); i++) { c.beginPath(); c.arc(X + (i - 1) * r * 0.5, Yg - z - r * 1.15 - Math.abs(Math.sin(g.t * 4 + i)) * 4, 2.6, 0, 6.283); c.fill(); } }
      if (m.type === 'gremlin') { const w = Math.max(28, r * 2.4); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(X - w / 2, Yg - z - r - 16, w, 5); c.fillStyle = '#9BD15E'; c.fillRect(X - w / 2 + 1, Yg - z - r - 15, (w - 2) * clamp(m.life / 15, 0, 1), 3); }
      if (m.hp < m.maxhp && lit && m.type !== 'gremlin' && !(m.hdDraw && m.calLeader) /* v639 HD: a modelled leader has its own bar above its head (20zz9) */) { const w = Math.max(22, r * 2), hu = (m.hdUp || 0) * r; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(X - w / 2, Yg - z - r - hu - 10, w, 5); c.fillStyle = m.elite ? '#FFD447' : m.pile ? '#EDE6D6' : '#FF5C5C'; c.fillRect(X - w / 2 + 1, Yg - z - r - hu - 9, (w - 2) * Math.max(0, m.hp / m.maxhp), 3); }
      if (m.elite && lit && hyp(m.x - me.x, m.y - me.y) < 5.5) GFX.textS(c, m.ename, X, Yg - z - r * (1 + (m.hdUp || 0) /* v649 HD: above a modelled body's own height */) - 22, 10, AFFIXES[m.affixes[0]].color);
    }
    function drawBoss(c, m, X, Y, r) {
      c.save();
      const sleeping = m.act === 'sleep';
      if (sleeping) c.globalAlpha = 0.85;
      const aura = glowSprite(m.glow || '#FF5C8A');
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = (sleeping ? 0.15 : 0.35) + 0.15 * Math.sin(g.t * 3); c.drawImage(aura, X - r * 2.2, Y - r * 2.2, r * 4.4, r * 4.4); c.globalAlpha = sleeping ? 0.85 : 1; c.globalCompositeOperation = 'source-over';
      if (m.phase >= 3) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25 + 0.1 * Math.sin(g.t * 9); blitSized(c, glowSprite('#E07BF0'), X - r * 1.8, Y - r * 1.8, r * 3.6, r * 3.6); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      if (!(m.evil && !m.under && RiftEvil.draw(c, m, X, Y, r, g.t, me))) DunBoss.draw(c, m, X, Y, r, g.t, me, sx, sy, Tz(), true);
      if (m.flash > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.28; blitSized(c, glowSprite('#FFFFFF'), X - r * 1.4, Y - r * 1.4, r * 2.8, r * 2.8); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      c.restore();
      if (sleeping) { const k2 = (g.t * 0.8) % 1; GFX.text(c, 'z', X + r * 0.6 + k2 * r * 0.4, Y - r * 1.2 - k2 * r * 0.6, Math.max(11, r * 0.5), 'rgba(255,255,255,' + (1 - k2).toFixed(2) + ')'); }
      if (m.stunT > 0 && m.act === 'stunned' && !(self.REACT_HD && REACT_HD.stars(c, X, Y - r * 1.25, r, g.t))) for (let i = 0; i < 3; i++) { const aa = g.t * 5 + i * 2.09; GFX.star(c, X + Math.cos(aa) * r * 0.8, Y - r * 1.25 + Math.sin(aa) * r * 0.25, 5, '#FFE37A', 1.2); }
    }
    /* v483 MO (the user: "Remove the mirror image effect, instead it should just be a glowing orb shooting out extra shots as your
       pets. The orb is a corresponding colour to the elements of the pets"): the Mirror Image blessing is no longer a ghost copy
       of the pet but an orb of light in the active pet's element colour, circling the pet slowly and bobbing (a second or third
       stone's orb evenly spaced on the same path; reduced motion: hovering still beside the pet), firing the same shots as before
       (fire rate, damage, targeting, duration unchanged; its shots were already the pet's element orbs) from its heart. Drawn into
       the shots' GPU pass (no pass of its own): a light pool on the floor, a soft halo, a body with its element's own detail
       (flame, water sphere and ripples, ice facets, leaves, crackling arcs, a galaxy swirl, smoky wisps, candy sparkles, golden
       rays, prism lights), a bright core and a muzzle flash when it fires; 2D without the painter. lowFx: the detail that moves
       round it is left out (halo, body, core and flash stay) */
    const MO_LIFT = 0.3;   /* (its height over its ground point, in tiles: about the pet's middle, where its shots leave from) */
    function mirrorOff(h) { const ms = helpers.filter(o => o.kind === 'mirror'), n = ms.length, i = Math.max(0, ms.indexOf(h));
      const a = Math.PI + g.t * 0.7 + i * 6.283 / n, o = reduceMotion ? [[-1.3, 0.15], [1.3, 0.15], [0, -0.95]][i % 3] : [Math.cos(a) * 1.3, Math.sin(a) * 0.6 + 0.1];
      /* (kept out of the walls: where its place on the path is in a wall or behind one, it comes in closer to the pet, so it is
         never seen inside a wall) */
      for (const k of [1, 0.6, 0.3]) { const px = me.x + o[0] * k, py = me.y + o[1] * k; if (!solidAt(Math.floor(px), Math.floor(py)) && los(me.x, me.y, px, py)) return [o[0] * k, o[1] * k]; }
      return [o[0] * 0.15, o[1] * 0.15]; }
    /* (the orb's own place, h.ox / h.oy, is only seen: it circles the pet along mirrorOff, while the helper's h.x / h.y (its target,
       range and line of sight) stays where the old copy stood, so the blessing plays exactly as before) */
    function mirrorTick(h, dt) { h.fl = Math.max(0, (h.fl || 0) - dt * 4); h.tg = null; h.n0 = shots.length;
      const o = mirrorOff(h), k = Math.min(1, dt * 6); if (h.ox == null) { h.ox = h.x; h.oy = h.y; } h.ox = lerp(h.ox, me.x + o[0], k); h.oy = lerp(h.oy, me.y + o[1], k);
      if (h.el !== AB.el) { if (h.el) { const cl = EL(AB.el).color; ring(h.ox, h.oy - MO_LIFT, 0.1, 0.9, 0.35, cl, 0.12); sparks(h.ox, h.oy - MO_LIFT, cl, 8, 4); } h.el = AB.el; }   /* (a switch to a pet of another element: it takes the new colour with a little burst) */
      if (h.fireT <= 0) { const t = nearestMon(h.x, h.y, 8, null, true); if (t) { h.tg = t; h.fl = 1; h.fa = Math.atan2(t.y - h.oy, t.x - h.ox); light(h.ox, h.oy, 2.4, 0.2); } } }   /* (the same call as the shot's just after it: the same target) */
    /* the shot the helper has just fired (from the old copy's place, at h.tg) moved to the orb's heart and aimed from there at the same
       point of the target it was aimed through; if the way from the orb is walled (or the orb is in a wall) it keeps its old start */
    function mirrorLaunch(h) { const t = h.tg, b = shots[h.n0]; h.tg = null; if (!t || !b || b.src !== 'strong' || b.r !== 0.15) return;
      const x0 = h.ox, y0 = h.oy - 0.25, tx = t.x, ty = t.y - 0.25;
      if (solidAt(Math.floor(x0), Math.floor(y0)) || solidAt(Math.floor(h.ox), Math.floor(h.oy)) || !los(x0, y0, tx, ty) || !los(h.ox, h.oy, t.x, t.y)) { h.fa = Math.atan2(b.vy, b.vx); return; }
      const a = Math.atan2(ty - y0, tx - x0), sp = hyp(b.vx, b.vy) || 12; b.x = x0; b.y = y0; b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; h.fa = a; }
    const moRnd = (q, k) => { const v = Math.sin(q * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    function drawMirrorOrbs(c) {
      if (!helpers.length || (g.exitIn && exitK() > 0.35)) return;
      const T = Tz(), low = !!(typeof st !== 'undefined' && st && st.lowFx), rm = reduceMotion, tt = g.t;
      for (const h of helpers) { if (h.kind !== 'mirror') continue;
        const el = AB.el, E = EL(el), sd = (h.sd = h.sd || 1 + Math.random() * 40);
        const col = E.rainbow ? hueHex(tt * 90 + sd * 7) : hx6(E.color), pale = mixHex(col, '#FFFFFF', 0.6), bob = rm ? 0 : Math.sin(tt * 2.2 + sd) * 0.06;
        const hx = h.ox == null ? h.x : h.ox, hy = h.oy == null ? h.y : h.oy, X = sx(hx), Y = sy(hy - MO_LIFT - bob), Yf = sy(hy), R = T * 0.23, br = rm ? 1 : 1 + 0.06 * Math.sin(tt * 3.1 + sd), fl = h.fl || 0, sp = rm ? 0.25 : 1;
        const ca = Math.cos(h.fa || 0), sa = Math.sin(h.fa || 0);
        if (DQ) {
          DQ.glow(X, Yf, R * 3.2, col, 0.16, 0.38);   // its light on the floor
          DQ.sshadow(X, Y, R * 1.3 * br, R * 1.3 * br, 1, mixHex(hx6(E.dark, col), col, 0.35));   // its body: a soft disc of the element's deep colour laid under the light, so the colour reads on any floor
          DQ.glow(X, Y, R * 5.2 * br, col, 0.15); DQ.glow(X, Y, R * 2.5 * br, col, 0.28);   // the halo
          if (el === 'fire') { DQ.fire(X, Y - R * 0.1, R * 1.65, 0.75, 0.95, sd); DQ.tongue(X, Y + R * 0.35, R * 0.85, R * 1.5 * (rm ? 1 : 0.9 + 0.15 * Math.sin(tt * 9 + sd)), 0, 0.8, 0.75, sd); }   // a ball of flame, flickering up
          else if (el === 'bubble') DQ.wsphere(X, Y, R * 1.35, col, 0.95, sd);   // a sphere of water
          else { DQ.glow(X, Y, R * 1.25 * br, col, 1); DQ.glow(X, Y, R * 0.8, col, 0.8);   // a glassy ball of the element's light, the energy swirling in it (eorb) over that
            if (el === 'cosmic') { DQ.evortex(X, Y, R * 2.0, col, 0.7, 0.6, sd, 1); DQ.eorb(X, Y, R * 1.05, col, 0.6, 0.5, sd, 2); DQ.ring(X, Y, R * 1.9, pale, 0.5, R * 0.1, 0.32); }   // a little galaxy, a band of light round it
            else DQ.eorb(X, Y, R * 1.35 * br, col, 0.6, 0.5, sd, el === 'spark' ? 5 : 2);
            DQ.ring(X, Y, R * 1.05 * br, pale, 0.45, R * 0.2); }   // its rim light
          if (!low) {
            if (el === 'fire') for (let k = 0; k < 3; k++) { const u = (tt * 0.9 * sp + k / 3 + sd) % 1; DQ.glow(X + Math.sin(k * 2.4 + tt * 3 * sp) * R * 0.5, Y - R * (0.9 + u * 2.2), R * (0.32 - 0.18 * u), '#FFB347', 0.8 * (1 - u)); }   // embers rising
            else if (el === 'bubble') { const u = (tt * 0.7 * sp + sd) % 1; DQ.ripple(X, Y, R * (1.5 + u * 2.4), pale, 0.55 * (1 - u) * Math.min(1, u * 6), sd, 1, 0.1); DQ.star(X - R * 0.45, Y - R * 0.5, R * 0.5, 0.7, '#FFFFFF'); }   // ripples spreading from it, a glint
            else if (el === 'frost') { for (const [rr, rot, al] of [[1.6, tt * 0.4 * sp, 0.55], [0.95, -tt * 0.6 * sp + 0.5, 0.35]]) for (let k = 0; k < 6; k++) { const a0 = rot + k * 1.0472, a1 = a0 + 1.0472; DQ.beam(X + Math.cos(a0) * R * rr, Y + Math.sin(a0) * R * rr, X + Math.cos(a1) * R * rr, Y + Math.sin(a1) * R * rr, R * 0.09, '#E8FAFF', al); }   // ice facets, two hexagons turning
              for (let k = 0; k < 2; k++) { const a = tt * 0.4 * sp + k * 3.1416, tw = 0.5 + 0.5 * Math.sin(tt * 3 + k * 2); DQ.star(X + Math.cos(a) * R * 1.6, Y + Math.sin(a) * R * 1.6, R * 0.8 * tw, 0.8 * tw, '#FFFFFF'); } }
            else if (el === 'leaf') for (let k = 0; k < 3; k++) { const a = tt * 1.6 * sp + k * 2.094, px = X + Math.cos(a) * R * 1.8, py = Y + Math.sin(a) * R * 0.85, tx = -Math.sin(a), ty = Math.cos(a) * 0.47, tl = Math.hypot(tx, ty) || 1; DQ.beam(px - tx / tl * R * 0.38, py - ty / tl * R * 0.38, px + tx / tl * R * 0.38, py + ty / tl * R * 0.38, R * 0.24, '#B8F28A', 0.7); DQ.glow(px, py, R * 0.5, col, 0.3); }   // leaves whirling round it
            else if (el === 'spark') { const q = Math.floor(tt * (rm ? 4 : 14)); for (let k = 0; k < 3; k++) { const a = moRnd(q, k) * 6.283; let px = X + Math.cos(a) * R * 0.6, py = Y + Math.sin(a) * R * 0.6; for (let j = 1; j <= 3; j++) { const d = R * (0.6 + j * 0.5), aj = a + (moRnd(q + j, k) - 0.5) * 0.9, nx = X + Math.cos(aj) * d, ny = Y + Math.sin(aj) * d; DQ.beam(px, py, nx, ny, R * 0.22, col, 0.35); DQ.beam(px, py, nx, ny, R * 0.07, '#FFFFFF', 0.85 * (1 - j * 0.22)); px = nx; py = ny; } } }   // crackling arcs
            else if (el === 'shadow') for (let k = 0; k < 3; k++) { const a = tt * 0.8 * sp + k * 2.094; DQ.smoke(X + Math.cos(a) * R * 1.0, Y + Math.sin(a) * R * 0.55 - R * 0.2, R * 1.1, 0.3, sd + k, '#2A1F45', 0); }   // smoky wisps
            else if (el === 'cosmic' || el === 'candy') for (let k = 0; k < 4; k++) { const a = tt * (el === 'candy' ? 1.3 : 0.6) * sp + k * 1.5708, d = R * (el === 'candy' ? 1.9 : 2.3), tw = 0.5 + 0.5 * Math.sin(tt * 4 * sp + k * 1.7 + sd); DQ.star(X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.6, R * 0.6 * tw, 0.85 * tw, k % 2 ? '#FFFFFF' : pale); }   // twinkling stars (candy: sparkles)
            else if (el === 'gold') { DQ.ring(X, Y, R * 1.95, col, 0.45, R * 0.12); DQ.star(X, Y, R * 3.4, 0.3, '#FFF3B0'); for (let k = 0; k < 2; k++) { const a = tt * 1.1 * sp + k * 3.1416; DQ.star(X + Math.cos(a) * R * 1.95, Y + Math.sin(a) * R * 1.95, R * 0.6, 0.8, '#FFFBE0'); } }   // a golden ring, rays, glints running round it
            else if (E.rainbow) for (let k = 0; k < 3; k++) { const a = tt * 1.2 * sp + k * 2.094; DQ.glow(X + Math.cos(a) * R * 1.4, Y + Math.sin(a) * R * 0.8, R * 0.7, hueHex(tt * 90 + sd * 7 + 120 * (k + 1)), 0.55); }   // three lights of other hues round it
          }
          DQ.glow(X, Y, R * 0.45, pale, 0.9); if (el === 'fire') DQ.glow(X, Y, R * 0.25, '#FFF3C4', 0.9); else DQ.glow(X - R * 0.3, Y - R * 0.35, R * 0.3, '#FFFFFF', 0.9); DQ.star(X, Y, R * 1.15 * (rm ? 1 : 0.85 + 0.25 * Math.sin(tt * 4 + sd)), 0.22, '#FFFFFF');   // the bright heart, a glint on the glass, a twinkle
          if (fl > 0.01) { const mx = X + ca * R * 1.3, my = Y + sa * R * 1.3; DQ.rbeam(X, Y, X + ca * R * 4, Y + sa * R * 4, R * 0.75 * fl, col, 0.8 * fl, 1, 0); DQ.glow(mx, my, R * 2.4 * fl, pale, 0.75 * fl); DQ.star(mx, my, R * 2.8 * fl, 0.9 * fl, '#FFFFFF'); }   // the muzzle flash
          continue; }
        /* (2D, without the painter: the same parts from soft sprites and a few strokes) */
        c.save(); c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.22; blitSized(c, glowSprite(col), X - R * 3.2, Yf - R * 1.2, R * 6.4, R * 2.4);
        c.globalAlpha = 0.38; blitSized(c, glowSprite(col), X - R * 3.6 * br, Y - R * 3.6 * br, R * 7.2 * br, R * 7.2 * br);
        /* (its body laid over, not added: the element's colour from a pale heart to a deep rim, so it reads on a light floor too) */
        const fk = el === 'fire' && !rm ? 1 + 0.12 * Math.sin(tt * 17 + sd) * Math.sin(tt * 7.3) : 1, deep = mixHex(hx6(E.dark, col), col, 0.35), gr = c.createRadialGradient(X - R * 0.3, Y - R * 0.35, R * 0.05, X, Y, R * 1.2 * fk);
        gr.addColorStop(0, pale); gr.addColorStop(0.5, col); gr.addColorStop(0.82, deep + 'E6'); gr.addColorStop(1, deep + '00'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.95; c.fillStyle = gr; c.beginPath(); c.arc(X, Y, R * 1.2 * fk, 0, 6.283); c.fill();
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.75; blitSized(c, glowSprite('#FFFFFF'), X - R * 0.75, Y - R * 0.8, R * 1.5, R * 1.5);
        if (!low) { c.globalAlpha = 0.7; c.strokeStyle = el === 'frost' ? '#E8FAFF' : pale; c.lineWidth = Math.max(1, R * 0.08);
          if (el === 'frost') { c.beginPath(); for (let k = 0; k <= 6; k++) { const a = tt * 0.4 * sp + k * 1.0472; k ? c.lineTo(X + Math.cos(a) * R * 1.6, Y + Math.sin(a) * R * 1.6) : c.moveTo(X + Math.cos(a) * R * 1.6, Y + Math.sin(a) * R * 1.6); } c.stroke(); }
          else if (el === 'bubble') { const u = (tt * 0.7 * sp + sd) % 1; c.globalAlpha = 0.5 * (1 - u); c.beginPath(); c.arc(X, Y, R * (1.5 + u * 2.4), 0, 6.283); c.stroke(); }
          else if (el === 'spark') { const q = Math.floor(tt * (rm ? 4 : 14)); c.strokeStyle = '#FFFFFF'; c.beginPath(); for (let k = 0; k < 3; k++) { const a = moRnd(q, k) * 6.283; c.moveTo(X + Math.cos(a) * R * 0.6, Y + Math.sin(a) * R * 0.6); for (let j = 1; j <= 3; j++) { const d = R * (0.6 + j * 0.5), aj = a + (moRnd(q + j, k) - 0.5) * 0.9; c.lineTo(X + Math.cos(aj) * d, Y + Math.sin(aj) * d); } } c.stroke(); }
          else for (let k = 0; k < 3; k++) { const a = tt * 1.2 * sp + k * 2.094, s2 = R * 0.9; c.globalAlpha = 0.6; blitSized(c, glowSprite(E.rainbow ? hueHex(tt * 90 + 120 * k) : pale), X + Math.cos(a) * R * 1.8 - s2 / 2, Y + Math.sin(a) * R * 0.9 - s2 / 2, s2, s2); } }
        if (fl > 0.01) { const mx = X + ca * R * 1.3, my = Y + sa * R * 1.3, s2 = R * 3 * fl; c.globalAlpha = 0.9 * fl; blitSized(c, glowSprite('#FFFFFF'), mx - s2 / 2, my - s2 / 2, s2, s2); c.globalAlpha = 0.7 * fl; blitSized(c, glowSprite(col), mx - s2, my - s2, s2 * 2, s2 * 2); }
        c.restore(); }
    }
    /* orbiting blades, chainsaws and guard orbs from power stones, and the frost aura */
    function drawPowers(c) {
      if (g.exitIn && exitK() > 0.35) return;   /* (v388 E: they go into the dark with the pet) */
      if (g.trialLock) return;   /* v391 B2: damage auras are set aside in a move-and-roll trial */
      const P = g.pw, T = Tz(), X = sx(me.x), Y = sy(me.y - OY);
      if (P.frost) { const Rr = (3 + P.frost * 0.5) * T, X0 = sx(me.x), Y0 = sy(me.y), pul = 0.5 + 0.5 * Math.sin(g.t * 2.2);
        // (a soft breath of cold, no edge to it: a mist that thins away to nothing, brighter near the pet, a faint frosted
        // band where it fades, and a few ice glints turning in it)
        c.save(); c.translate(X0, Y0); c.scale(1, 0.72);
        const fg = c.createRadialGradient(0, 0, Rr * 0.05, 0, 0, Rr * 1.08); fg.addColorStop(0, `rgba(225,248,255,${0.3 + 0.06 * pul})`); fg.addColorStop(0.45, `rgba(165,224,248,${0.2 + 0.05 * pul})`); fg.addColorStop(0.8, `rgba(150,215,245,${0.11 + 0.04 * pul})`); fg.addColorStop(1, 'rgba(150,215,245,0)');
        c.fillStyle = fg; c.beginPath(); c.arc(0, 0, Rr * 1.08, 0, 6.283); c.fill();
        c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + g.t * 0.25 * (i % 2 ? 1 : -1), d = Rr * (0.35 + ((i * 37) % 50) / 100), tw = 0.5 + 0.5 * Math.sin(g.t * 3 + i * 1.7); c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.rotate(g.t * 0.6 + i); c.globalAlpha = 0.25 + 0.45 * tw; c.strokeStyle = '#E8FAFF'; c.lineWidth = 1.2; const k = T * (0.09 + 0.05 * tw); c.beginPath(); for (let j = 0; j < 3; j++) { const b = j / 3 * Math.PI; c.moveTo(Math.cos(b) * k, Math.sin(b) * k); c.lineTo(-Math.cos(b) * k, -Math.sin(b) * k); } c.stroke(); c.restore(); }
        c.restore();
        if (Math.random() < 0.5) { const a = Math.random() * 6.283, d = Math.random() * (3 + P.frost * 0.5); part({ kind: 'snow', x: me.x + Math.cos(a) * d, y: me.y + Math.sin(a) * d * 0.72 - 1.2, vx: (Math.random() - 0.5) * 0.4, vy: 0.9, life: 1.2, max: 1.2, size: 1.6 + Math.random(), color: '#FFFFFF' }); } }
      if (P.swords && hfx()) HFX.knives(c, X, Y, T, 2 + P.swords, 1.35 * T, g.swordA, hfEl()); else if (P.swords) { const n = 2 + P.swords, rr = 1.35 * T; for (let i = 0; i < n; i++) { const aa = g.swordA + i * 6.283 / n, bx = X + Math.cos(aa) * rr, by = Y + Math.sin(aa) * rr; c.save(); c.translate(bx, by); c.rotate(aa + Math.PI / 2); blitSized(c, glowSprite('#CFE2FF'), -T * 0.5, -T * 0.5, T, T); c.fillStyle = '#E8EEF8'; c.strokeStyle = GFX.line; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -T * 0.42); c.lineTo(T * 0.09, -T * 0.1); c.lineTo(T * 0.09, T * 0.2); c.lineTo(-T * 0.09, T * 0.2); c.lineTo(-T * 0.09, -T * 0.1); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#F2C94C'; c.fillRect(-T * 0.16, T * 0.2, T * 0.32, T * 0.06); c.fillStyle = '#8C6450'; c.fillRect(-T * 0.04, T * 0.26, T * 0.08, T * 0.14); c.restore(); } }
      if (P.chainsaws) { const n = 1 + P.chainsaws, rr = 2.3 * T; for (let i = 0; i < n; i++) { const aa = -g.swordA * 0.8 + i * 6.283 / n, bx = X + Math.cos(aa) * rr, by = Y + Math.sin(aa) * rr, r = T * 0.5; c.strokeStyle = 'rgba(255,159,67,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(X, Y); c.lineTo(bx, by); c.stroke(); c.save(); c.translate(bx, by); c.rotate(g.t * 25 * (i % 2 ? -1 : 1)); blitSized(c, glowSprite('#FF9F43'), -r * 1.6, -r * 1.6, r * 3.2, r * 3.2); c.beginPath(); for (let j = 0; j < 14; j++) { const a2 = j / 14 * 6.283, a3 = a2 + 0.22; c.lineTo(Math.cos(a2) * r, Math.sin(a2) * r); c.lineTo(Math.cos(a3) * r * 0.74, Math.sin(a3) * r * 0.74); } c.closePath(); c.fillStyle = '#C9D2DC'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = GFX.line; c.stroke(); c.fillStyle = '#FF6F59'; c.beginPath(); c.arc(0, 0, r * 0.3, 0, 6.283); c.fill(); c.stroke(); c.restore(); } }
      if (P.shieldorbs) { const n = 2 + P.shieldorbs, rr = 1.1 * T; for (let i = 0; i < n; i++) { const aa = g.swordA * 0.7 + i * 6.283 / n, bx = X + Math.cos(aa) * rr, by = Y + Math.sin(aa) * rr; blitSized(c, glowSprite('#8FE3F0'), bx - T * 0.4, by - T * 0.4, T * 0.8, T * 0.8); c.fillStyle = '#CFF7FF'; c.beginPath(); c.arc(bx, by, T * 0.11, 0, 6.283); c.fill(); c.strokeStyle = '#8FE3F0'; c.lineWidth = 2; c.stroke(); } }
    }
    /* the pet's face and pose this frame: its walk, a skill's lift of the arms, its wings' beat */
    function petLook() {
      const moving = !!((me.vx || me.vy) && !me.dead), PF = formOf(P), fl = !!(PF.x && PF.x.gold && PF.stage >= 7 && PF.x.leg && !me.dead);
      if ((me.ride || me.jump) && typeof PET_HANG !== 'undefined') { const L = petLook0(moving, PF, fl), T = Tz(); PET_HANG.zip(L.pose, me, T, T * 1.02 * SIZE * PET_K * (g.pw.giant ? 1.35 : 1) * (g.petK || 1), me.dead ? 0 : petFloatOf(PF, T * SIZE * PET_K, g.t)); return L; }   /* v492 PH: hanging from a zip line's grip, arms up (02h2) */
      return petLook0(moving, PF, fl); }
    function petLook0(moving, PF, fl) {   /* v492 PH (split out of petLook) */
      const AQ = atkStep();   // v608 AA (hurt and happy faces over the attack face; the attack face over the plain one)
      return { face: me.dead ? 'hurt' : me.hurtT < 0.4 ? 'hurt' : (g.won || me.lvFx > 0 || g.counterT > 0) ? 'happy' : AQ.face ? 'attack' : 'normal',
        pose: { walk: me.bob, moving, t: g.t, cast: me.castT > 0 ? 1 - me.castT / (me.castM || 1) : 0, ult: !!me.castUlt, wingPh: me.wph || 0, wingAmp: (moving ? 14 : fl ? 11 : 8) + AQ.wingAmp, wingFl: AQ.wingFl, wingAs: AQ.wingAs /* v610 AB: one side's wings flare */, atkW: AQ.wPose, atkL: AQ.armL, atkR: AQ.armR, faceWarm: 'attack', hopArm: me.hopArm || 0, hopFoot: me.hopFoot || 0, hopArmS: me.hopArmS || null, yaw: me.yaw || 0 } };   /* (hopArmS: each arm's own swing [rig arm 1, arm 2], Earth's Rocky, 20k2k) */   /* (hopArm / hopFoot: Earth's Shockwave Trampoline, 20k2b; yaw: a turn about the pet's upright axis drawn in 3D by drawPetRig, Earth's Geode Arsenal 20k2d) */
    }
    /* (v388 E) the pet walking into an exit: drawn into a small picture of its own, darkened toward a silhouette (feet first)
       and erased from the feet up along a soft edge, then laid down; a soft dark pool in the door's mouth over it. Nothing is
       drawn of it once it has gone */
    let swCv = null;
    const sm01 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    function drawExitDark(c) { const E = g.exitIn; if (!E) return; const T = Tz(), u = exitK(), al = 0.6 * sm01(0, 0.45, u) * (1 - sm01(0, 0.8, E.t - E.dur)); if (al < 0.01) return;
      const X = sx(E.ex.x), Y = sy(E.ex.y - 0.85) - T * 0.45, rx = T * 0.95, ry = T * 1.25; c.save(); c.translate(X, Y); c.scale(1, ry / rx); const gr = c.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, `rgba(5,3,9,${al})`); gr.addColorStop(0.55, `rgba(5,3,9,${al * 0.6})`); gr.addColorStop(1, 'rgba(5,3,9,0)'); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, rx, 0, 6.283); c.fill(); c.restore(); }
    function drawPetSwallowed(c) { const u = exitK(); if (u >= 1) { drawExitDark(c); return; }
      const T = Tz(), X = sx(me.x), Y0 = sy(me.y), h = T * 1.02 * SIZE * PET_K * (g.pw.giant ? 1.35 : 1) * (g.petK || 1), m = c.getTransform(), ka = Math.abs(m.a) || 1, kd = Math.abs(m.d) || 1;
      const x0 = X - h * 1.9, y0 = Y0 - h * 2.7, dx0 = Math.floor(m.a * x0 + m.c * y0 + m.e), dy0 = Math.floor(m.b * x0 + m.d * y0 + m.f), W2 = Math.ceil(h * 3.8 * ka) + 2, H2 = Math.ceil(h * 3.5 * kd) + 2;
      if (!swCv) swCv = document.createElement('canvas'); if (swCv.width < W2 || swCv.height < H2) { swCv.width = Math.max(swCv.width, W2); swCv.height = Math.max(swCv.height, H2); }
      const o = swCv.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, W2 + 2, H2 + 2);
      o.setTransform(m.a, m.b, m.c, m.d, m.e - dx0, m.f - dy0); o.save(); try { drawPet(o); } catch (e) {} o.restore(); o.setTransform(1, 0, 0, 1, 0, 0);
      const fy = (Y0 + T * 0.18 - y0) * kd, hy = (Y0 - h * 1.25 - y0) * kd, span = Math.max(4, fy - hy), dk = sm01(0, 0.7, u);
      // the dark takes it, feet first: a near-black silhouette by the time it is half in
      o.globalCompositeOperation = 'source-atop'; const gd = o.createLinearGradient(0, fy, 0, hy - span * 0.4); gd.addColorStop(0, `rgba(6,4,10,${0.96 * dk})`); gd.addColorStop(1, `rgba(6,4,10,${0.72 * dk})`); o.fillStyle = gd; o.fillRect(0, 0, W2, H2);
      // and it is gone from the feet up, along a soft edge
      const fu = sm01(0.25, 1, u), line = fy - fu * span * 1.4, band = span * 0.45;
      if (fu > 0) { o.globalCompositeOperation = 'destination-out'; const ge = o.createLinearGradient(0, line - band, 0, line + band); ge.addColorStop(0, 'rgba(0,0,0,0)'); ge.addColorStop(1, 'rgba(0,0,0,1)'); o.fillStyle = ge; o.fillRect(0, line - band, W2, H2); }
      o.globalCompositeOperation = 'source-over';
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1 - sm01(0.7, 1, u); c.drawImage(swCv, 0, 0, W2, H2, dx0, dy0, W2, H2); c.restore();
      drawExitDark(c); }
    /* v686 the dive bomb's spins. The user, of the pile of after-images: "the pets dive attack now look very weird". The pet itself is whole and clear; behind it follow a few shades of it in its element's light, one after another round the
       turn (one picture, made as the spin begins), and round it sweeps a drawn blade: a crescent with a white edge, a body of its colour and fine threads behind, painted once a colour. A weapon that is worn draws its own wheel (20b5): then the blade is left to it */
    const SWOOSH = new Map(); function swooshOf(col) { let q = SWOOSH.get(col); if (q) return q; const N = 288, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), I = x.createImageData(N, N), D = I.data, hx = v => [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)), A = hx(hx6(col)), B = A.map(v => v * 0.45), TA = 4.1, st = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
      /* (the head at angle 0, the tail behind it the way the hand of a clock came) */ for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const dx = (i + 0.5) / N * 2 - 1, dy = (j + 0.5) / N * 2 - 1, r = Math.hypot(dx, dy); if (r > 0.99 || r < 0.42) continue; let a = -Math.atan2(dy, dx); if (a < -0.22) a += 6.28319; const u = (a + 0.22) / (TA + 0.22); if (u < 0 || u > 1) continue; const nose = Math.sqrt(clamp(a / 0.45 + 0.49, 0, 1)), w = 0.46 * nose * Math.pow(1 - u, 0.75), d = (0.97 - r) / Math.max(0.004, w); if (d < 0 || d > 1) continue;
        const th = 0.62 + 0.38 * Math.sin(r * 173) * Math.sin(r * 71 + 1.3), body = Math.pow(1 - d, 1.25) * st(0, 0.05, d), edge = Math.exp(-Math.pow((d - 0.10) / 0.10, 2)) * Math.pow(1 - u, 0.8), al = clamp(body * mixN(1, th, st(0.05, 0.5, u)) * Math.pow(1 - u, 0.55) * 1.15 + edge, 0, 1), wh = clamp(edge * 1.1, 0, 1), dk = st(0.3, 1, d) * 0.7 + 0.3 * u, o = (j * N + i) * 4; for (let k = 0; k < 3; k++) D[o + k] = mixN(mixN(A[k], B[k], clamp(dk, 0, 1)), 255, wh); D[o + 3] = 255 * al; }
      x.putImageData(I, 0, 0); if (SWOOSH.size > 5) { const k = SWOOSH.keys().next().value; SWOOSH.get(k).width = 0; SWOOSH.delete(k); } SWOOSH.set(col, cv); return cv; }
    const mixN = (a, b, t) => a + (b - a) * t;
    function spinBlades(c, X, Y, T) { const C = me.cspin; let worn = false; try { worn = typeof wepOf === 'function' && !!wepOf(P); } catch (e) {} if (worn) return; const col = EL(C.el).color, k = C.t / C.dur, a = C.a0 + C.dir * k * C.turns * 6.283, R = C.r * T * Math.min(1, 0.55 + k * 4), fade = Math.min(1, (1 - k) * 5, 0.4 + k * 8), S = swooshOf(col), nb = C.step === 2 ? 2 : 1;
      c.save(); c.translate(X, Y); c.scale(1, 0.80); for (let b = 0; b < nb; b++) { const ab = a + b * Math.PI; c.save(); c.rotate(ab); c.scale(1, C.dir); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.95 * fade; c.drawImage(S, -R, -R, R * 2, R * 2); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.28 * fade; c.drawImage(S, -R * 1.03, -R * 1.03, R * 2.06, R * 2.06); c.restore(); }
      c.globalCompositeOperation = 'lighter'; for (let b = 0; b < nb; b++) { const ab = a + b * Math.PI, gw = T * 0.62; c.globalAlpha = fade * 0.8; blitSized(c, glowSprite(col), Math.cos(ab) * R * 0.88 - gw, Math.sin(ab) * R * 0.88 - gw, gw * 2, gw * 2); } c.restore(); }
    /* v703 THE AURA, the user: "During combat, the hero is often a bit hard to see ... glowing with an aura of some sort ... according to the job/element they have, same with pets". What lies on the floor is drawn first (its shadow, a
       six-star's circle), then the body alone into a small picture: flames of its colour rise off that outline (20b8), an edge of light is laid round it, and the body over them. The edge is laid once more, fainter, when everybody stands: a crowd
       does not hide who is played */
    let auAt = null, auK = 0.6, auT = 0; const AUW = 3.8, AUH = 3.5, PUW = 6.6, PUH = 5.2;   /* (v704 pets: room for a six-star's wings and the flames over them) */
    const auOff = () => !!(typeof window !== 'undefined' && window.__AURA === 0) || me.dead || (me.jobc && me.jobc.t > 0.05 ? (auK = 0, true) : false) /* v723: in the change of jobs the light is the figure's own (31yj5): no edge round its silks, no flames off them; it comes back as she lands */ || !!(HEROD && HEROD.staged) || !!(AN && AN.S && AN.S.circle);
    function drawPetLit(c) { auAt = null; const m = c.getTransform(); if (auOff() || Math.abs(m.b) > 1e-4 || Math.abs(m.c) > 1e-4) { drawPet(c); return; }
      { const dt = clamp(g.t - auT, 0, 0.1); auT = g.t; let near = false; for (const q of mons) if (!q.dead && !q.under && hyp(q.x - me.x, q.y - me.y) < 8) { near = true; break; } auK += ((near ? 1 : 0.55) - auK) * (1 - Math.exp(-dt * 4)); } if (P.hero && HEROD && HEROD.filmed) { drawPet(c); return; } /* v728: a film of hers shows her: her light is laid there, round her, not here round nothing */
      drawPet(c, 'ground'); const T = Tz(), X = sx(me.x + (me.hopDX || 0) + (me.akDX || 0)), h = T * 1.02 * SIZE * PET_K * (g.pw.giant ? 1.35 : 1) * (g.petK || 1), Y = sy(me.y + (me.hopDY || 0) + (me.akDY || 0)) - (me.z || 0) * T, ka = Math.abs(m.a) || 1, pet = !P.hero, ms = pet ? 0.5 : 1, RK = pet ? 0.17 : 1 /* v704, the user: only the body and wings glow, the edge 60% less, v705: and 40% less again (three layers: 0.125 each comes to that); the flames as they were. A pet's own picture goes straight to the screen; the outline is a second one, half as sharp */, H0 = pet ? 1 : 1.35, w0 = h * (pet ? PUW : AUW) * H0, h0 = h * (pet ? PUH : AUH) * H0, dx0 = Math.floor(m.a * (X - w0 / 2) + m.e), dy0 = Math.floor(m.d * (Y + h * (pet ? 1.25 : 0.75 + 0.75 * clamp(((me.z || 0) - 0.6) / 0.9, 0, 1) /* v749 (in the air a hero may turn head down: her hair was cut off at the edge of this picture) */) - h0) + m.f), W2 = Math.ceil(w0 * ka), H2 = Math.ceil(h0 * ka); const WM = Math.ceil(W2 * ms), HM = Math.ceil(H2 * ms); if (WM > 1400 || HM > 1400) { drawPet(c, 'body'); return; }
      /* v728: painted by HFX.lit (20b8), for her films (31y9b) and the Limit too */ const body = o => { try { drawPet(o, pet ? 'mask' : 'body'); } catch (e) {} }; auAt = typeof HFX !== 'undefined' && HFX ? HFX.lit(c, { m, W2, H2, dx0, dy0, ka, ms, pet, RK, k: auK, el: hfEl(), sw: pet || HERO.job() !== 'assassin' /* v723: small things float round the others (anklets, a lens): their flames rose as a comb of arcs */ ? 88 : 160, flames: hfx(), body, own: !pet, fw: pet ? AUW / PUW : 0, fh: pet ? AUH / PUH : 1 }) : null; if (pet || !auAt) drawPet(c, 'body'); }
    function drawRimOver(c) { if (!auAt || g.exitIn) return; if (HFX.rim) HFX.rim(c, auAt, 0.80 * auK); auAt = null; }
    let shadeCv = null; function spinShades(c, X, Y, h, look, rot, sxs, sys) { const C = me.cspin; if (C.shade === undefined) { C.shade = null; try { const N = api.petSnap ? api.petSnap(c, h, look) : null; if (N && N.sw > 1) { const q = Math.min(1, 260 / Math.max(N.sw, N.sh)), w = Math.max(1, Math.round(N.sw * q)), hh = Math.max(1, Math.round(N.sh * q)), cv = shadeCv || (shadeCv = document.createElement('canvas')); cv.width = w; cv.height = hh; const x = cv.getContext('2d'); x.drawImage(N.cv, N.sx, N.sy, N.sw, N.sh, 0, 0, w, hh); x.globalCompositeOperation = 'source-atop'; const col = hx6(EL(C.el).color), G = x.createLinearGradient(0, 0, 0, hh); G.addColorStop(0, mixHex(col, '#FFFFFF', 0.30)); G.addColorStop(1, mixHex(col, '#1A1030', 0.35)); x.globalAlpha = 0.86; x.fillStyle = G; x.fillRect(0, 0, w, hh); C.shade = Object.assign({}, N, { cv, sx: 0, sy: 0, sw: w, sh: hh }); } } catch (e) { C.shade = null; } }
      if (!C.shade) return; const k = C.t / C.dur, turned = Math.abs(rot), out = Math.min(1, (1 - k) * 4), n = jLow() ? 1 : 3; for (let i = n; i >= 1; i--) { const back = i * 0.40; if (back > turned + 0.2) continue; c.save(); api.pet(c, X, Y, h, { flip: me.face < 0, snap: C.shade, rot: rot - C.dir * back, sx: sxs, sy: sys, alpha: [0, 0.46, 0.30, 0.17][i] * out }); c.restore(); } }
    const NIGHT_FRONT = { 4: 1, 5: 1, 6: 1, 8: 1, 12: 1, 13: 1 };   /* (monsters, the one played, copies, an Anima, elemental actors, the weapon) */
    let petSnapF = null;   // this frame's picture of the pet, while copies of it are out
    function drawPet(c, layer) {   /* (layer, v703 (v707: not `part`: that is the maker of sparks, which this calls): 'ground' only what lies under it, 'body' only itself; v704 'mask': a pet's body and wings without its lights, aurora or halo) */
      const bare = layer === 'mask'; if (bare) layer = 'body';
      if (HEROD && HEROD.staged) return;   /* v692 LB: whoever acts in the party's Limit is drawn there (31y7) */
      /* (hook for Dark's Dracula, 20k5o: me.petAlt is an elemental effect that draws the pet as something else; the pet is
         hidden only while that effect is still running and the pet is alive, so it reappears by itself if the effect ends) */
      if (me.petAlt && !me.dead && ELEM && ELEM.fx.indexOf(me.petAlt) >= 0) return;
      const T = Tz(), X = sx(me.x + (me.hopDX || 0) + (me.akDX || 0) /* v606 AK: drawn back for the Anklets' hoop */), Y0 = sy(me.y + (me.hopDY || 0) + (me.akDY || 0)), AQ0 = atkStep() /* v610 AB (idempotent for one clock: petLook below gets the same) */, z = ((me.z || 0) + AQ0.hz /* v610 AB: the finisher's charge-up hop, drawn only */) * T, h = T * 1.02 * SIZE * PET_K * (g.pw.giant ? 1.35 : 1) * (g.petK || 1);
      // the pet as drawPetFull shows it everywhere: a Celestial six-star's magic circle and float, the contact shadow and
      // the element's glow on the ground, its lights circling, the body in parts (feet stepping, arms swinging, lifted for
      // a skill, the wings beating; when copies of the pet are out, laid down from the one picture drawn for them all this
      // frame). What the fight adds (the phoenix wings, a supernova, a counter's glow) lies between the ground and the body
      const PF = formOf(P), fl = me.dead ? 0 : petFloatOf(PF, T * SIZE * PET_K, g.t);
      const blink = me.inv > 0.08 && !me.dash && !me.dodge && !me.swIn && !(g.cineT > 0) && !(AN && AN.S.circle) && Math.floor(g.t * 18) % 2 === 0 && g.shieldT <= 0;
      let sxs = 1, sys = 1, rot = me.tilt + (me.hopLean || 0);   /* (v682 HERO: hers are poses, not turns of a picture: 31y4 reads me) */   /* (hopDX / hopDY: a drawn lunge, hopLean: a lean; Earth's Rocky, 20k2k) */
      if (me.spin) sxs = Math.cos(g.t * 30);
      sxs *= 1 + me.sq * 0.12; sys *= 1 - me.sq * 0.1;
      if (me.hopSq) { sxs *= 1 + me.hopSq * 0.3; sys *= 1 - me.hopSq * 0.3; }
      if (AQ0.sq) { sxs *= 1 + AQ0.sq * 0.3; sys *= 1 - AQ0.sq * 0.3; }   /* v610 AB: the finisher hop's crouch, stretch and landing */   /* (Earth's Shockwave Trampoline, 20k2b: squash + / stretch -, about the feet; me.z lifts it) */
      if (me.dodge) rot = me.dodge.t / me.dodge.dur * 6.283 * (me.dodge.vx >= 0 ? 1 : -1);
      if (me.cspin) rot = me.cspin.t / me.cspin.dur * me.cspin.turns * 6.283 * me.cspin.dir;   /* v527 DC: the side spin rolls like the dodge */
      if (me.jump && (me.jump.kind === 'dfin' || me.jump.kind === 'high') && me.jump.t < me.jump.up + me.jump.hang) { const J = me.jump, k = J.kind === 'high' ? clamp((J.t - J.up * 0.45) / (J.up * 0.55 + J.hang), 0, 1) : Math.min(1, J.t / (J.up + J.hang)); rot = k * k * (3 - 2 * k) * 6.283 * -J.dir; }   /* (the final smash's somersault) */
      if (me.dead) rot = g.t * 4;
      const PQ = HEROD && !P.hero && !me.dodge && !me.cspin && !me.dead && !(me.jump && me.jump.kind !== 'hop') ? HEROD.cue : null; if (PQ) { sxs *= 1 + PQ.sq; sys *= 1 - PQ.sq; rot += PQ.lean; }   /* v693 PS: its own part in the partner's blow: drawn back, thrown forward (the drawing's alone) */
      const moving = (me.vx || me.vy) && !me.dead, L2 = petLook();
      if (!me.dodge && !me.cspin && !me.dead && !(me.jump && (me.jump.kind === 'dfin' || me.jump.kind === 'high'))) rot += me.atk.lean;   // v608 AA (leaning into a normal attack, kicking back on release)
      // (a six-star's aurora fades away quickly as it dodges, and back in once it has: it would spin with the roll)
      { const want = me.dodge || me.dead ? 0 : 1, dA = clamp(g.t - (me.aurT == null ? g.t : me.aurT), 0, 0.1); me.aurT = g.t; me.aurK = me.aurK == null ? want : me.aurK + (want - me.aurK) * (1 - Math.exp(-dA * (want < me.aurK ? 30 : 4))); }
      if (layer !== 'body') {
      if (me.jump && z > 1) { const k = Math.max(0, 1 - me.jump.z / 2.6), w = h * (0.62 + 0.3 * k), a0 = c.globalAlpha; c.globalAlpha = a0 * 0.5 * (0.45 + 0.55 * k); blitSized(c, glowSprite('#05030C'), X - w, Y0 + T * 0.18 - w * 0.26, w * 2, w * 0.52); c.globalAlpha = a0; }
      if (me.jump && me.jump.dbl && me.jump.t < 0.34) { const k = me.jump.t / 0.34, w = h * (0.45 + (reduceMotion ? 0.3 : 0.95) * k), yz = Y0 + T * 0.18 - me.jump.z0 * T; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.85 * (1 - k); blitSized(c, shockSprite(EL(AB.el).color), X - w, yz - w * 0.3, w * 2, w * 0.6); c.globalAlpha = 0.5 * (1 - k); blitSized(c, shockSprite('#FFFFFF'), X - w * 0.7, yz - w * 0.21, w * 1.4, w * 0.42); c.restore(); }   /* v491 JB: the double jump kicks off a ring of light in the air */   /* v490 JB: a hop's shadow stays on the floor, smaller and fainter the higher it goes */
      if (me.jump && me.jump.kind === 'smash') { const J = me.jump, C = EL(AB.el).color, dv = J.t > J.hang, k = dv ? clamp((J.t - J.hang) / (J.dur - J.hang), 0, 1) : 0, yg = Y0 + T * 0.18; c.save(); c.globalCompositeOperation = 'lighter';
        { const w = h * (0.45 + 0.55 * k); c.globalAlpha = 0.3 + 0.5 * k; blitSized(c, glowSprite(C), X - w, yg - w * 0.32, w * 2, w * 0.64); }   /* (the spot it will strike, gathering light) */
        if (dv) { const top = yg - (J.z0 + JSM.rise) * T - h * 0.55, bot = yg - z - h * 0.45, ww = h * 0.42; if (bot - top > 2) { c.globalAlpha = 0.85; blitSized(c, glowSprite(C), X - ww, top, ww * 2, bot - top + ww); c.globalAlpha = 0.6; blitSized(c, glowSprite('#FFFFFF'), X - ww * 0.4, top + (bot - top) * 0.35, ww * 0.8, (bot - top) * 0.65 + ww * 0.5); } }   /* (the streak of its dive) */
        c.restore(); }   /* v493 SM: the smash's dive: a streak of the element behind it and its mark on the floor (glow only) */
      if (me.jump && me.jump.kind === 'dive' && me.jump.t > me.jump.hang && !P.hero && !hfx()) { const J = me.jump, C = EL(AB.el).color, k = clamp((J.t - J.hang) / (J.dur - J.hang), 0, 1), x0 = sx(J.x0), y0 = sy(J.y0) - (J.z0 + 0.18) * T - h * 0.35, x1 = X, y1 = Y0 - z - h * 0.35, L = hyp(x1 - x0, y1 - y0); if (L > 4) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0)); const b = L * k * 0.45, w = h * 0.5; c.globalAlpha = 0.75 * (0.4 + 0.6 * k); blitSized(c, beamSprite(C), b, -w, L - b, w * 2); c.globalAlpha *= 0.8; blitSized(c, beamSprite('#FFFFFF'), b + (L - b) * 0.4, -w * 0.35, (L - b) * 0.6, w * 0.7); c.restore(); } }   /* v686: the dive bomb leaves a streak of its element down the way it falls */
      if (me.cspin && !(P.hero && HEROD) /* v685 HERO: hers are cut by 31y4 */ && !hfx()) spinBlades(c, X, Y0 + T * 0.18 - h * 0.18, T);   /* v527 DC: the spin's blades of light sweeping round the pet (one; two in the double spin) */
      if (me.jump && me.jump.kind === 'dfin' && !hfx()) { const J = me.jump, C = EL(AB.el).color, yg = Y0 + T * 0.18, k = clamp(J.t / J.dur, 0, 1), w = h * (0.5 + 0.9 * k); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25 + 0.55 * k; blitSized(c, glowSprite(C), X - w, yg - w * 0.32, w * 2, w * 0.64); c.restore(); }   /* (where the final smash will land, gathering light) */
      }
      // v627 CP: calcified (Rift 9's gaze, 20zt2c PET_CALCITE): the pet drawn from its one picture of the frame (as for the Mirror
      // Twins), and the stone laid over that picture, cut to its outline
      const STN = typeof PET_CALCITE !== 'undefined' && !me.dead && !blink ? PET_CALCITE.state(g, me, h, T) : null, snapP = petSnapF || (STN && api.petSnap ? api.petSnap(c, h, L2) : null);
      drawPetFull(c, X + (PQ ? PQ.dx * T : 0), Y0 + (PQ ? PQ.dy * T : 0) + T * 0.18, h, { sprites: arc.sprites, form: PF, t: g.t, unit: T * SIZE * PET_K, tile: T, float: !me.dead, el: party[cur].el, z, moving, walk: me.bob, flip: me.face < 0, face: L2.face, pose: L2.pose, sx: sxs, sy: sys, rot, her: P.hero ? HEROD : null /* v682 HERO */, rig: !me.dead, snap: snapP, stone: snapP ? STN : null, body: !blink, part: layer, bare, lights: bare ? false : undefined, aurora: bare ? 0 : me.aurK, pre: (c0, p) => {
        if (me.cspin && !P.hero && !me.dead) spinShades(c, p.X, p.Y, h, L2, rot, sxs, sys);   /* v686 */
        if (typeof CATH_FINALE !== 'undefined' && !me.dead) CATH_FINALE.petHalo(c, P, X, Y0 + T * 0.18 - z - fl, h, g.t, me.face < 0);   /* v484 XC: the Unborn Halo (Rift 12's seal), behind the pet that wears it */
        if (g.phoenixT > 0) { c.save(); c.globalCompositeOperation = 'lighter'; const wg = Math.sin(g.t * 10) * 0.3, cy = Y0 - T * 0.45 - z, fadeP = Math.min(1, g.phoenixT * 2);
          const as = T * 1.7; c.globalAlpha = 0.55 * fadeP; blitSized(c, glowSprite('#FF9F43'), X - as, cy - as, as * 2, as * 2);
          [-1, 1].forEach(s => { for (let f = 0; f < 7; f++) { const u = f / 6, ang = -0.25 - u * 1.25 - wg * 0.35, len = T * (1.0 + 0.9 * Math.sin(0.3 + u * 2.6)), bx = X + s * T * 0.15, ex = bx + s * Math.cos(ang) * len * 1.25, ey = cy + Math.sin(ang) * len, L = hyp(ex - bx, ey - cy);
            c.save(); c.translate(bx, cy); c.rotate(Math.atan2(ey - cy, ex - bx)); c.globalAlpha = 0.7 * fadeP; blitSized(c, beamSprite(f % 2 ? '#FFB347' : '#FF6A3D'), -T * 0.1, -T * 0.2, L + T * 0.25, T * 0.4); c.globalAlpha = 0.55 * fadeP; blitSized(c, beamSprite('#FFE9A8'), -T * 0.05, -T * 0.06, L * 0.85, T * 0.12); c.restore(); } });
          c.restore(); }
        if (supernova > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.8; const s2 = T * (1 + (1 - supernova) * 2); blitSized(c, glowSprite('#FFE37A'), X - s2, Y0 - T * 0.5 - s2, s2 * 2, s2 * 2); c.restore(); }
        if (g.counterT > 0 || g.buff.fury > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35 + 0.15 * Math.sin(g.t * 12); const s2 = h * 0.9; blitSized(c, glowSprite(g.counterT > 0 ? '#FFE37A' : '#FF5C5C'), X - s2, Y0 - h * 0.5 - s2, s2 * 2, s2 * 2); c.restore(); }
      } });
      if (layer === 'ground' || bare) return;
      if (typeof PET_CALCITE !== 'undefined') PET_CALCITE.after(c, g, sx, sy, T);   /* v627 CP: its chips and dust */
      if (!blink && me.chill > 0 && zephK('mv') === 1) { c.save(); c.globalAlpha = 0.3; c.fillStyle = '#9FD8F0'; c.beginPath(); c.ellipse(X, Y0 - h * 0.4 - z - fl, h * 0.45, h * 0.55, 0, 0, 6.283); c.fill(); c.restore(); }
      if (g.shieldT > 0 || g.guardHP > 0) { const gr = g.shieldT > 0 ? 1 : 0.6, R2 = h * 0.85, bx = X, by = Y0 - h * 0.35, flick = g.shieldT > 0 && g.shieldT < 1.5 && Math.floor(g.t * 10) % 2 ? 0.45 : 1, col = g.shieldT > 0 && KIT.ult.tier ? '#FFE9A8' : '#8FE3F0';
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.9 * gr * flick; const s2 = R2 / 0.86 * (1 + 0.03 * Math.sin(g.t * 6)); blitSized(c, shockSprite(col), bx - s2, by - s2, s2 * 2, s2 * 2);
        c.globalAlpha = 0.16 * gr; blitSized(c, glowSprite('#BFF4FF'), bx - R2, by - R2, R2 * 2, R2 * 2);
        c.globalAlpha = 0.65 * gr; const hs = R2 * 0.32; blitSized(c, glowSprite('#FFFFFF'), bx - R2 * 0.42 - hs, by - R2 * 0.5 - hs * 0.55, hs * 2, hs * 1.1); c.restore(); }
      if (P.stage >= 7 && (me.vx || me.vy) && Math.random() < 0.4) part({ kind: 'star', x: me.x - me.ax * 0.3, y: me.y - OY, vx: (Math.random() - 0.5), vy: -0.5, life: 0.5, max: 0.5, size: 3, color: '#FFE37A' });
    }
    /* (v354) the dungeon's own GPU pass, through Nidhogg's painter (20k6h FGFX, with its coloured energy kinds 19-22): the
       pet's shots (an orb of energy in their element round a crisp core, a streaming trail), shock rings (a rolling wave of
       energy), lightning, the beams (eye beam, Mega Beam: chained energy beams), the additive particles (glows, flares,
       slashes, beam bursts, pillars of light, falling meteors), the dragon spirits, the supernova and burning ground all as
       real energy and fire. One batch from the shots to the dragons; window.__DUN_GL = 0, no WebGL or a software
       rasteriser keep the 2D picture */
    let DQ = null, DQF = null;
    function dqBegin(c) { DQ = null; try { if (typeof window !== 'undefined' && window.__DUN_GL === 0) return null; const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; if (!F || !F.usable()) return null; DQF = F; DQ = F.begin(c, null); } catch (e) { DQ = null; } return DQ; }
    function dqEnd(c) { if (!DQ) return; const F = DQF; DQ = null; try { F.flush(c); } catch (e) {} }
    const hx6 = (col, d) => (typeof col === 'string' && col[0] === '#' && (col.length === 7 || col.length === 4) ? col : d || '#FFFFFF');
    /* a chain of energy (or fire) beams from (x0, y0) to (x1, y1), in stretches about two widths long, overlapping: no seams */
    function dqChain(x0, y0, x1, y1, w, col, heat, a, seed, scroll, fire) { const L = hyp(x1 - x0, y1 - y0); if (L < 1 || !DQ) return; const n = Math.max(1, Math.min(14, Math.ceil(L / (w * 2.4)))), dx = (x1 - x0) / n, dy = (y1 - y0) / n;
      for (let i = 0; i < n; i++) { const ax = x0 + dx * i - dx * 0.2, ay = y0 + dy * i - dy * 0.2, bx = x0 + dx * (i + 1) + dx * 0.2, by = y0 + dy * (i + 1) + dy * 0.2; if (fire) DQ.firebeam(ax, ay, bx, by, w, heat, a, seed + i * 0.71, scroll); else DQ.ebeam(ax, ay, bx, by, w, col, heat, a, seed + i * 0.71, scroll); } }
    /* (v372) a tail that feathers out: segments from the head (x0, y0) to the tail end (x1, y1), each narrower and fainter
       than the last, so it thins and fades to nothing instead of ending in a cut */
    function dqTail(x0, y0, x1, y1, w, col, heat, a, seed, scroll) { const L = hyp(x1 - x0, y1 - y0); if (L < 1 || !DQ) return; const n = Math.max(3, Math.min(12, Math.ceil(L / (w * 1.6)))), dx = (x1 - x0) / n, dy = (y1 - y0) / n;
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, k = Math.pow(1 - u, 1.2), ax = x0 + dx * i - dx * 0.3, ay = y0 + dy * i - dy * 0.3, bx = x0 + dx * (i + 1) + dx * 0.3, by = y0 + dy * (i + 1) + dy * 0.3; DQ.ebeam(ax, ay, bx, by, w * (0.25 + 0.75 * k), col, heat * (0.6 + 0.4 * k), a * k * k, seed + i * 0.71, scroll); } }
    /* (v388 E) a column that dissolves toward its far end: full strength from (x0, y0), then over the last fk of its length
       it thins and fades to nothing (with the painter's own end feather on its last stretch), so a sky beam never ends in a
       cut, at any zoom or screen size */
    function dqFade(x0, y0, x1, y1, w, col, heat, a, seed, scroll, fk) { const L = hyp(x1 - x0, y1 - y0); if (L < 1 || !DQ) return; const n = Math.max(8, Math.min(24, Math.ceil(L / (w * 0.9)))), dx = (x1 - x0) / n, dy = (y1 - y0) / n;
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, e = clamp((u - (1 - fk)) / fk, 0, 1), s = 1 - e * e * (3 - 2 * e), k = s * Math.sqrt(s); if (k < 0.01) continue; const ax = x0 + dx * i - dx * 0.25, ay = y0 + dy * i - dy * 0.25, bx = x0 + dx * (i + 1) + dx * 0.25, by = y0 + dy * (i + 1) + dy * 0.25; DQ.ebeam(ax, ay, bx, by, w * (1 - 0.5 * e), col, heat * (1 - 0.55 * e), a * k, seed + i * 0.71, scroll); } }
    /* (v389 E) the Ult's cast: a wide, soft column of light rising from the pet, built like the rift seal's tethers (20m4):
       no turbulent energy, only smooth gaussian light in three layers (a wide faint halo in the element's colour, a soft
       paler body, a gentle near-white core), each one chain of beams overlapping an eighth of a step so their fades sum to
       one; it sways a little, thins and dissolves into the sky over its upper 60% (no cut at any zoom), rises softly and
       fades, a bloom where it meets the pet and a few motes drifting up it. About twice the old column's width, its peak
       lower so it reads soft, never blown out. 2D: the same three layers from one dissolving sprite (castBeamSprite) */
    function castColumn(c, p, X, Y, T, a) { const col = hx6(p.color, '#FFE37A'), soft = mixHex(col, '#FFFFFF', 0.35), pale = mixHex(col, '#FFFFFF', 0.68), life = 1 - a, tt = g.t + (p.sd = p.sd || Math.random() * 50);
      /* (v393, the user: too wide and too bright) about half the width and ~40% less light than v389b; the core keeps its share */
      const k = Math.min(1, life / 0.1) * Math.pow(a, 0.75) * 0.5, W = p.size * T * (1.2 + 0.3 * life) * 0.5, top = T * 12.5, foot = Y + T * 0.05;
      if (k < 0.01) return;
      if (DQ) { const N = 18, fk = 0.6, xs = v => X + Math.sin(v * 2.4 + tt * 1.3) * T * 0.12 * v, ys = v => foot - top * v;
        /* (v392 Z) its foot feathered: the chain starts DN below the foot, its strength rising smoothly from nothing there to full UP
           above it (each link's ramp interpolated along it, rbeam), so the halo (wider than the screen) never ends in a hard
           horizontal line under the pet; was a cut 0.1 tile tall right at its feet */
        const DN = T * 1.2, UP = T * 2.2, vS = -DN / top, gf = v => { const h = clamp((v * top + DN) / (DN + UP), 0, 1); return h * h * (3 - 2 * h); };
        for (let i = 0; i < N; i++) { const v0 = vS + (1 - vS) * i / N, v1 = vS + (1 - vS) * (i + 1) / N, dv = (v1 - v0) * 0.125, xa = xs(v0), ya = ys(v0), xb = xs(v1), yb = ys(v1), ex = (xb - xa) * 0.125, ey = (yb - ya) * 0.125, u = Math.max(0, (v0 + v1) / 2), e = clamp((u - (1 - fk)) / fk, 0, 1), f = (1 - e * e * (3 - 2 * e)) ** 2, wk = 1 - 0.35 * e, g0 = gf(v0 - dv), g1 = gf(v1 + dv);
          if (f < 0.005 || g1 < 0.004) continue;
          DQ.rbeam(xa - ex, ya - ey, xb + ex, yb + ey, W * 5.4 * wk, col, 0.75 * k * f, g0, g1); DQ.rbeam(xa - ex, ya - ey, xb + ex, yb + ey, W * 2.9 * wk, soft, 0.95 * k * f, g0, g1); DQ.rbeam(xa - ex, ya - ey, xb + ex, yb + ey, W * 0.65 * wk, pale, 0.6 * k * f, g0, g1); }
        DQ.glow(X, Y - T * 0.45, W * 3, col, 0.32 * k); DQ.glow(X, Y - T * 0.4, W * 1.5, soft, 0.3 * k); DQ.glow(X, Y, W * 3.4, col, 0.24 * k, 0.45);
        if (!(typeof st !== 'undefined' && st && st.lowFx)) for (let m = 0; m < 6; m++) { const v = (tt * 0.4 + m / 6) % 1, mx = X + Math.sin(m * 2.3 + tt * 0.9) * W * 0.5 + Math.sin(v * 2.4 + tt * 1.3) * T * 0.12 * v; DQ.star(mx, foot - top * 0.7 * v, T * 0.14, Math.sin(Math.PI * v) * 0.5 * k, pale); }
        return; }
      c.save(); c.globalCompositeOperation = 'lighter'; c.save(); c.translate(X, foot); c.rotate(-Math.PI / 2);
      c.globalAlpha = 0.75 * k; blitSized(c, castBeamSprite(col), -T * 1.2, -W * 4.95, top + T * 1.1, W * 9.9);   /* (v389b: the sprite's gaussian over its height matches the GPU layers' widths: height = 1.83 x their half-width) */
      c.globalAlpha = 0.95 * k; blitSized(c, castBeamSprite(soft), -T * 1.2, -W * 2.65, top * 0.95 + T * 1.1, W * 5.3);   /* (v392 Z: each starts 1.2 tiles under the foot, its sprite fading in over ~3.4 tiles: no hard line under the pet) */
      c.globalAlpha = 0.6 * k; blitSized(c, castBeamSprite(pale), -T * 1.2, -W * 0.6, top * 0.85 + T * 1.1, W * 1.2); c.restore();
      c.globalAlpha = 0.34 * k; blitSized(c, glowSprite(col), X - W * 3, Y - T * 0.45 - W * 3, W * 6, W * 6); c.globalAlpha = 0.3 * k; blitSized(c, glowSprite(soft), X - W * 1.5, Y - T * 0.4 - W * 1.5, W * 3, W * 3); c.globalAlpha = 0.24 * k; blitSized(c, glowSprite(col), X - W * 3.4, Y - W * 1.55, W * 6.8, W * 3.1); c.restore(); }
    const DQ_TRAIL = new Set(['needle', 'laser', 'dart', 'bolt', 'spark', 'zap', 'comet', 'fireball', 'crescent', 'lance5', 'spear', 'diamond', 'crystal', undefined, 'default', 'star', 'boom']);
    function drawShots(c) {
      const T = Tz();
      for (const b of shots) {
        const mq = b.mx !== undefined && b.t < MZT ? (1 - b.t / MZT) * (1 - b.t / MZT) : 0;   // v608 AA (drawn leaving from the paw, sliding onto its path)
        const E = EL(b.el), col = E.rainbow || b.style === 'laser' ? `hsl(${(b.t * 600 + b.x * 40) % 360},95%,65%)` : E.color, X = sx(b.x + (mq ? b.mx * mq : 0)), Y = sy(b.y + (mq ? b.my * mq : 0)), r = Math.max(3, b.r * T), a = Math.atan2(b.vy, b.vx);
        if (DQ && b.src !== 'normal') { const hc = E.rainbow || b.style === 'laser' ? hueHex(b.t * 600 + b.x * 40) : hx6(E.color), spd = hyp(b.vx, b.vy) || 1, ux = b.vx / spd, uy = b.vy / spd, fire = b.el === 'fire', sd = (b.sd = b.sd || Math.random() * 50);
          if (b.style === 'lance5' || b.style === 'spear') { const L = r * (b.style === 'lance5' ? 7 : 5);   /* (v360) the lance keeps its shape: a gentle feathered aura along the shaft and a long soft wake behind it, nothing over the blade */
            dqChain(X - ux * L * 2.2, Y - uy * L * 2.2, X - ux * r * 0.2, Y - uy * r * 0.2, r * 0.55, hc, 0.4, 0.42, sd, 8, false); DQ.glow(X - ux * L * 0.4, Y - uy * L * 0.4, L * 0.75, hc, 0.16); }
          else { if (DQ_TRAIL.has(b.style) && b.style !== 'serpent') { const L = r * (b.style === 'laser' || b.style === 'needle' || b.style === 'lance5' || b.style === 'spear' ? 6.5 : 4.6); dqChain(X - ux * L, Y - uy * L, X + ux * r * 0.5, Y + uy * r * 0.5, r * 0.8, hc, 0.8, 0.72, sd, 8, fire); }
          if (fire) DQ.fire(X, Y, r * 1.4, 1.0, 0.85, sd); else DQ.eorb(X, Y, r * 1.65, hc, 0.95, 0.82, sd, 3); DQ.glow(X, Y, r * 3.4, hc, 0.32); } }
        else blitSized(c, glowSprite(E.color), X - r * 3, Y - r * 3, r * 6, r * 6);
        c.save(); c.translate(X, Y); c.rotate(a);
        c.fillStyle = col; c.strokeStyle = E.core;
        switch (b.style) {
          case 'needle': case 'laser': { const L = b.style === 'laser' ? r * 6 : r * 5, hx = b.style === 'laser' || E.rainbow ? hueHex(b.t * 600 + b.x * 40) : E.color;   // (a bolt of soft light, bright down its middle)
            softRay(c, -L + r, 0, r * 0.4, 0, r * 2, hx, 1); softRay(c, -L * 0.7 + r * 0.3, 0, r * 0.6, 0, r * 0.8, E.core && E.core[0] === '#' ? E.core : '#FFFFFF', 1); break; }
          case 'dart': case 'bolt': c.beginPath(); c.moveTo(r * 1.8, 0); c.lineTo(-r * 1.6, -r * 0.8); c.lineTo(-r, 0); c.lineTo(-r * 1.6, r * 0.8); c.closePath(); c.fill(); c.fillStyle = E.core; c.beginPath(); c.arc(r * 0.3, 0, r * 0.45, 0, 6.283); c.fill(); break;
          case 'diamond': case 'crystal': c.rotate(b.t * 8); c.beginPath(); c.moveTo(r * 1.3, 0); c.lineTo(0, r * 0.8); c.lineTo(-r * 1.3, 0); c.lineTo(0, -r * 0.8); c.closePath(); c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#FFFFFF'; c.stroke(); break;
          case 'spark': c.beginPath(); c.arc(0, 0, r * 0.9, 0, 6.283); c.fill(); break;
          case 'zap': c.lineWidth = 3; c.strokeStyle = col; c.beginPath(); c.moveTo(-r * 2, 0); c.lineTo(-r, -r * 0.8); c.lineTo(0, r * 0.6); c.lineTo(r * 1.4, -r * 0.4); c.stroke(); break;
          case 'bubble': c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fillStyle = 'rgba(255,255,255,.2)'; c.fill(); c.lineWidth = 2.2; c.strokeStyle = col; c.stroke(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(-r * 0.35, -r * 0.35, r * 0.25, 0, 6.283); c.fill(); break;
          case 'boom': case 'star': c.rotate(b.t * 16); if (b.style === 'star') { GFX.star(c, 0, 0, r * 1.25, col, 1.5); } else { c.lineWidth = 1.8; c.strokeStyle = GFX.line; c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * 0.9, r, 0); c.quadraticCurveTo(0, -r * 0.3, -r, 0); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(r * 0.9, 0, 0, r); c.quadraticCurveTo(r * 0.3, 0, 0, -r); c.fill(); c.stroke(); } break;
          case 'leaf': c.rotate(b.t * 12); c.fillStyle = '#6CC15A'; c.beginPath(); c.ellipse(0, 0, r * 1.3, r * 0.6, 0, 0, 6.283); c.fill(); c.strokeStyle = '#E8FFC2'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.stroke(); break;
          case 'comet': case 'fireball': { c.globalAlpha = 0.9; blitSized(c, beamSprite(E.color), -r * 5.5, -r * 1.3, r * 6.4, r * 2.6); blitSized(c, beamSprite('#FFFFFF'), -r * 3.2, -r * 0.4, r * 3.8, r * 0.8); c.globalAlpha = 1; blitSized(c, glowSprite(E.color), -r * 1.6, -r * 1.6, r * 3.2, r * 3.2); c.fillStyle = E.core; c.beginPath(); c.arc(r * 0.15, 0, r * 0.6, 0, 6.283); c.fill(); break; }
          case 'crescent': { c.fillStyle = col; c.globalAlpha = 0.9; c.beginPath(); c.arc(0, 0, r * 1.4, -1.3, 1.3); c.arc(-r * 0.6, 0, r * 1.2, 1.1, -1.1, true); c.closePath(); c.fill(); c.fillStyle = E.core; c.beginPath(); c.arc(r * 0.2, 0, r * 1.1, -1.1, 1.1); c.arc(-r * 0.3, 0, r * 1.05, 0.95, -0.95, true); c.closePath(); c.fill(); c.globalAlpha = 1; break; }
          case 'lance5': case 'spear': { const L = b.style === 'lance5' ? 7 : 5;
            /* (v360) a real lance: a long tapering shaft of light-gilded metal, a crossguard, a leaf-shaped blade with a lit and a
               shaded facet and a white midrib, a soft glow at its point; its light (the energy round it, the trail) feathered at both
               ends, on the GPU, so nothing ends in a cut edge (without the GPU a soft glow along it instead) */
            if (!DQ) { c.globalAlpha = 0.5; c.globalCompositeOperation = 'lighter'; for (let q = 0; q < 4; q++) blitSized(c, glowSprite(E.color), -r * L * (0.2 + 0.25 * q) - r * 1.2, -r * 1.2, r * 2.4, r * 2.4); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
            { const h2r = h => { const n = parseInt(String(shadeC(hx6(h), 0)).slice(1, 7), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }, rgb = h2r(E.color), dk = h2r(shadeC(hx6(E.color), -0.35)), fade = (g, cc) => { g.addColorStop(0, `rgba(${cc},0)`); g.addColorStop(0.45, `rgba(${cc},0.85)`); g.addColorStop(0.75, `rgba(${cc},1)`); g.addColorStop(1, `rgba(${cc},1)`); return g; };   // (the shaft fades out toward its butt: no cut end)
              c.fillStyle = fade(c.createLinearGradient(-r * L, 0, -r * 0.3, 0), rgb.join(',')); c.beginPath(); c.moveTo(-r * L, -r * 0.1); c.lineTo(-r * 0.3, -r * 0.2); c.lineTo(-r * 0.3, r * 0.2); c.lineTo(-r * L, r * 0.1); c.closePath(); c.fill();
              c.fillStyle = fade(c.createLinearGradient(-r * L, 0, -r * 0.3, 0), dk.join(',')); c.beginPath(); c.moveTo(-r * L, r * 0.03); c.lineTo(-r * 0.3, r * 0.06); c.lineTo(-r * 0.3, r * 0.2); c.lineTo(-r * L, r * 0.1); c.closePath(); c.fill();
              c.fillStyle = fade(c.createLinearGradient(-r * L, 0, -r * 0.3, 0), '255,255,255'); c.beginPath(); c.moveTo(-r * L, -r * 0.07); c.lineTo(-r * 0.3, -r * 0.15); c.lineTo(-r * 0.3, -r * 0.06); c.lineTo(-r * L, -r * 0.03); c.closePath(); c.fill(); }
            c.fillStyle = shadeC(E.color, -0.2); c.beginPath(); c.moveTo(-r * 0.42, -r * 0.7); c.lineTo(-r * 0.2, -r * 0.7); c.lineTo(-r * 0.12, r * 0.7); c.lineTo(-r * 0.34, r * 0.7); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-r * 0.4, -r * 0.66); c.lineTo(-r * 0.32, r * 0.66); c.stroke();
            c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(r * 2.5, 0); c.quadraticCurveTo(r * 1.1, -r * 0.62, -r * 0.15, -r * 0.3); c.lineTo(-r * 0.15, 0); c.closePath(); c.fill();
            c.fillStyle = col; c.beginPath(); c.moveTo(r * 2.5, 0); c.quadraticCurveTo(r * 1.1, r * 0.62, -r * 0.15, r * 0.3); c.lineTo(-r * 0.15, 0); c.closePath(); c.fill();
            c.strokeStyle = shadeC(E.color, -0.4); c.lineWidth = 1.1; c.beginPath(); c.moveTo(r * 2.5, 0); c.quadraticCurveTo(r * 1.1, -r * 0.62, -r * 0.15, -r * 0.3); c.lineTo(-r * 0.15, r * 0.3); c.quadraticCurveTo(r * 1.1, r * 0.62, r * 2.5, 0); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(r * 2.3, 0); c.lineTo(-r * 0.1, 0); c.stroke();
            if (DQ) { const ca = Math.cos(a), sa = Math.sin(a), hc = hx6(E.color); DQ.glow(X + ca * r * 2.5, Y + sa * r * 2.5, r * 1.3, hc, 0.35); DQ.star(X + ca * r * 2.55, Y + sa * r * 2.55, r * 1.1, 0.75, '#FFFFFF'); }
            else if (b.style === 'lance5') { c.globalCompositeOperation = 'lighter'; blitSized(c, glowSprite('#FFFFFF'), r * 0.5, -r * 1.5, r * 3, r * 3); } break; }
          case 'serpent': { c.rotate(-a); if (b.trail && b.trail.length > 1) { c.lineCap = 'round'; for (let k = 1; k < b.trail.length; k++) { const u = k / b.trail.length, p0 = b.trail[k - 1], p1 = b.trail[k]; c.strokeStyle = col; c.globalAlpha = u * 0.9; c.lineWidth = r * 2 * u; c.beginPath(); c.moveTo(sx(p0[0]) - X, sy(p0[1]) - Y); c.lineTo(sx(p1[0]) - X, sy(p1[1]) - Y); c.stroke(); } } c.globalAlpha = 1; c.rotate(a); c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, r * 1.5, r, 0, 0, 6.283); c.fill(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(r * 0.6, -r * 0.35, r * 0.25, 0, 6.283); c.arc(r * 0.6, r * 0.35, r * 0.25, 0, 6.283); c.fill(); c.strokeStyle = '#FF5C8A'; c.lineWidth = 2; c.beginPath(); c.moveTo(r * 1.4, 0); c.lineTo(r * 2.2, -r * 0.3); c.moveTo(r * 1.4, 0); c.lineTo(r * 2.2, r * 0.3); c.stroke(); break; }
          case 'shield': { c.fillStyle = col; c.strokeStyle = '#FFFFFF'; c.lineWidth = 2; c.beginPath(); c.moveTo(r * 1.3, 0); c.lineTo(r * 0.4, -r); c.lineTo(-r * 0.9, -r * 0.8); c.lineTo(-r * 0.9, r * 0.8); c.lineTo(r * 0.4, r); c.closePath(); c.fill(); c.stroke(); break; }
          default: c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.fillStyle = E.core; c.beginPath(); c.arc(-r * 0.25, -r * 0.25, r * 0.45, 0, 6.283); c.fill();
        }
        c.restore();
      }
    }
    function drawEShots(c) {
      const T = Tz();
      for (const b of eshots) {
        const X = sx(b.x), Y = sy(b.y) - (b.z || 0) * T, r = Math.max(4, b.r * T), col = b.mine ? '#8FE3F0' : b.color;
        if (b.paint && DQ && !b.mine && b.paint(DQ, X, Y, r, T, b)) continue;   // v404 EM: a shot that paints itself on the GPU pass (the evil Cocopets' volleys, 20zz9)
        if (b.lob) { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(X, sy(b.y), r, r * 0.4, 0, 0, 6.283); c.fill(); }
        blitSized(c, glowSprite(col), X - r * 3, Y - r * 3, r * 6, r * 6);
        c.save(); c.translate(X, Y);
        const a = Math.atan2(b.vy, b.vx);
        switch (b.style) {
          case 'feather': c.rotate(a); c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, r * 1.6, r * 0.55, 0, 0, 6.283); c.fill(); c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-r * 1.8, 0); c.lineTo(r * 1.4, 0); c.stroke(); break;
          case 'shard': c.rotate(a); c.fillStyle = '#E8F8FF'; c.beginPath(); c.moveTo(r * 1.8, 0); c.lineTo(-r, -r * 0.6); c.lineTo(-r * 0.6, 0); c.lineTo(-r, r * 0.6); c.closePath(); c.fill(); c.strokeStyle = '#7FD3F2'; c.lineWidth = 1.5; c.stroke(); break;
          case 'bone': c.rotate(b.t * 14); c.fillStyle = '#F4EEE0'; c.fillRect(-r * 1.2, -r * 0.25, r * 2.4, r * 0.5); [-1, 1].forEach(s => { c.beginPath(); c.arc(s * r * 1.2, -r * 0.3, r * 0.35, 0, 6.283); c.arc(s * r * 1.2, r * 0.3, r * 0.35, 0, 6.283); c.fill(); }); c.strokeStyle = GFX.line; c.lineWidth = 1.2; c.strokeRect(-r * 1.2, -r * 0.25, r * 2.4, r * 0.5); break;
          case 'halo': c.rotate(b.t * 10); c.lineWidth = r * 0.35; c.strokeStyle = '#FFE37A'; c.beginPath(); c.ellipse(0, 0, r, r * 0.45, 0, 0, 6.283); c.stroke(); c.lineWidth = r * 0.1; c.strokeStyle = '#FFFFFF'; c.stroke(); break;
          case 'fire': c.fillStyle = '#FF9F43'; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.fillStyle = '#FFE37A'; c.beginPath(); c.arc(-r * 0.2, -r * 0.2, r * 0.55, 0, 6.283); c.fill(); if (Math.random() < 0.5) part({ kind: 'ember', x: b.x, y: b.y - (b.z || 0), vx: 0, vy: -1, life: 0.3, max: 0.3, size: 4, color: '#FF9F43' }); break;
          case 'spore': c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(-r * 0.3, -r * 0.3, r * 0.3, 0, 6.283); c.arc(r * 0.3, r * 0.2, r * 0.18, 0, 6.283); c.fill(); break;
          case 'bubble': c.fillStyle = 'rgba(191,239,255,.35)'; c.beginPath(); c.arc(0, 0, r * 1.1, 0, 6.283); c.fill(); c.strokeStyle = '#BFEFFF'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(-r * 0.35, -r * 0.35, r * 0.25, 0, 6.283); c.fill(); break;
          case 'gear': c.rotate(b.t * 12); c.fillStyle = col; c.beginPath(); for (let i = 0; i < 8; i++) { const aa = i / 8 * 6.283, a2 = aa + 0.39; c.lineTo(Math.cos(aa) * r * 1.3, Math.sin(aa) * r * 1.3); c.lineTo(Math.cos(a2) * r * 0.95, Math.sin(a2) * r * 0.95); } c.closePath(); c.fill(); c.strokeStyle = GFX.line; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#5A4632'; c.beginPath(); c.arc(0, 0, r * 0.35, 0, 6.283); c.fill(); break;
          case 'yarn': c.rotate(b.t * 9); c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.strokeStyle = GFX.line; c.lineWidth = 1.5; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, 0, r * 0.9, r * 0.35, 0.5, 0, 6.283); c.ellipse(0, 0, r * 0.9, r * 0.35, -0.9, 0, 6.283); c.stroke(); break;
          case 'bomb': c.fillStyle = '#2B2433'; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.strokeStyle = '#5E5A6A'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#7A7A8C'; c.fillRect(-r * 0.25, -r * 1.1, r * 0.5, r * 0.3); GFX.star(c, r * 0.4, -r * 1.4, r * 0.35 * (0.7 + 0.3 * Math.sin(g.t * 20)), '#FFE37A', 0); break;
          case 'rock': c.rotate(b.t * 5); c.fillStyle = col; c.beginPath(); c.moveTo(-r, -r * 0.4); c.lineTo(-r * 0.3, -r); c.lineTo(r * 0.7, -r * 0.7); c.lineTo(r, r * 0.2); c.lineTo(r * 0.3, r); c.lineTo(-r * 0.7, r * 0.6); c.closePath(); c.fill(); c.strokeStyle = GFX.line; c.lineWidth = 1.5; c.stroke(); c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(-r * 0.3, -r * 0.35, r * 0.3, 0, 6.283); c.fill(); break;
          case 'arrow': c.rotate(a); c.strokeStyle = '#8C6450'; c.lineWidth = r * 0.5; c.beginPath(); c.moveTo(-r * 2.4, 0); c.lineTo(r * 1.2, 0); c.stroke(); c.fillStyle = '#E8EEF8'; c.beginPath(); c.moveTo(r * 2.2, 0); c.lineTo(r * 0.9, -r * 0.7); c.lineTo(r * 0.9, r * 0.7); c.closePath(); c.fill(); c.fillStyle = '#FF6F59'; c.beginPath(); c.moveTo(-r * 2.4, 0); c.lineTo(-r * 3, -r * 0.7); c.lineTo(-r * 1.8, 0); c.lineTo(-r * 3, r * 0.7); c.closePath(); c.fill(); break;
          default: c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 6.283); c.fill(); c.fillStyle = b.core || '#FFFFFF'; c.beginPath(); c.arc(-r * 0.25, -r * 0.25, r * 0.45, 0, 6.283); c.fill();
        }
        c.restore();
      }
    }
    const gzE = { sx, sy, T: 1, W: 1, H: 1, t: 0, g };   /* v651: (36b's view of the frame) */
    function paintTell(c, z, T, over) { const X = sx(z.x), Y = sy(z.y), u = z.max ? clamp(1 - z.life / z.max, 0, 1) : 0;   /* v665 LY: (a function of its own: over an Anima's floor) */
      if (z.own === 'pet') return;   // (the pet's own attacks show no target marker: warnings are for dodging, and nobody dodges their own blow)
      if (!over && z.drawn && z.drawn()) return;   // (over: v677, once more over an Anima that covers it)   // v404 EM: its maker paints it (glow on the GPU: the evil Cocopets' tells, 20zz9)
      const col = TELL_RED, pulse = 0.25 + 0.2 * Math.sin(g.t * 20);   // v621 FH: every attack tell red, at 0.6 of its old opacity (12b)
      c.save(); c.globalAlpha = over ? 0.62 : (z.own === 'enemy' ? 0.4 : 0.6) * TELL_K;
      if (z.shape === 'line') { c.translate(X, Y); c.rotate(z.a); c.fillStyle = hexA(col, 0.14 + u * 0.22); c.fillRect(0, -z.w * T / 2, z.len * T, z.w * T); c.strokeStyle = hexA(col, 0.6 + pulse); c.lineWidth = 2; c.setLineDash([8, 6]); c.strokeRect(0, -z.w * T / 2, z.len * T, z.w * T); c.setLineDash([]); c.fillStyle = hexA(col, 0.38); c.fillRect(0, -z.w * T / 2, z.len * T * u, z.w * T); for (let i = 1; i < 4; i++) { const ax = ((i / 4 + g.t * 0.8) % 1) * z.len * T; c.fillStyle = hexA('#FFFFFF', 0.35); c.beginPath(); c.moveTo(ax + 6, 0); c.lineTo(ax - 4, -z.w * T * 0.25); c.lineTo(ax - 4, z.w * T * 0.25); c.fill(); } }
      else if (z.shape === 'cone') { c.translate(X, Y); c.rotate(z.a); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, z.len * T, -z.spread, z.spread); c.closePath(); c.fillStyle = hexA(col, 0.15 + u * 0.28); c.fill(); c.strokeStyle = hexA(col, 0.75); c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, z.len * T * u, -z.spread, z.spread); c.closePath(); c.fillStyle = hexA(col, 0.25); c.fill(); }
      else { c.beginPath(); c.arc(X, Y, z.r * T, 0, 6.283); c.fillStyle = hexA(col, 0.12 + u * 0.18); c.fill(); c.strokeStyle = hexA(col, 0.6 + pulse); c.lineWidth = 2.5; c.stroke(); c.beginPath(); c.arc(X, Y, z.r * T * u, 0, 6.283); c.fillStyle = hexA(col, 0.28); c.fill(); if (z.r > 1.6) { c.strokeStyle = hexA(col, 0.4); c.lineWidth = 1.5; c.beginPath(); c.arc(X, Y, z.r * T * 0.6, g.t * 3, g.t * 3 + 1.5); c.stroke(); c.beginPath(); c.arc(X, Y, z.r * T * 0.6, g.t * 3 + 3.14, g.t * 3 + 4.64); c.stroke(); } }
      c.restore(); }
    function drawZones(c, enemyPass, part) {   /* v665 LY: part: 1 all but the warnings, 2 the warnings alone */
      const T = Tz(); if (part === 2) { for (const z of zones) if (z.kind === 'warn') paintTell(c, z, T); return; } if (!enemyPass) { gzE.T = T; gzE.W = api.W; gzE.H = api.H; gzE.t = g.t; gzE.g = g; } const GZ = !enemyPass && self.GZONES ? GZONES.draw(c, 0, zones, gzE) : false;   /* v651: burning ground, poison, the vortex as real stuffs, one field however many overlap (36b): what it takes is passed by below */
      if (enemyPass && self.GZONES) GZONES.late(c);   /* v651: the fire's light on whoever stands about */
      const zq = !enemyPass && zones.some(z => (z.kind === 'fire' || z.kind === 'vortex') && !(GZ && z.gzOk)) ? dqBegin(c) : null;   // (v354: burning ground and the rift on the GPU)
      for (const z of zones) {
        const X = sx(z.x), Y = sy(z.y), u = z.max ? clamp(1 - z.life / z.max, 0, 1) : 0;
        if (z.kind === 'warn') {
          if (!enemyPass && part !== 1) paintTell(c, z, T);   // every warning is painted on the ground, under the pets and monsters, and kept faint
          continue;
        }
        if (enemyPass) {
          if (z.kind === 'ring') { const seg = 6.283 / z.gaps; c.save(); c.globalAlpha = Math.min(1, z.life * 2); c.strokeStyle = z.color || '#FFB066'; c.lineWidth = z.w * 2 * T * 0.6; for (let i = 0; i < z.gaps; i++) { c.beginPath(); c.arc(X, Y, z.r * T, z.off + i * seg + seg * 0.3, z.off + (i + 1) * seg); c.stroke(); } c.strokeStyle = '#FFFFFF'; c.lineWidth = 2; for (let i = 0; i < z.gaps; i++) { c.beginPath(); c.arc(X, Y, z.r * T, z.off + i * seg + seg * 0.3, z.off + (i + 1) * seg); c.stroke(); } c.restore(); }
          if (z.kind === 'sweep') { const age = z.max - z.life, on = age > z.warm; c.save(); c.translate(X, Y); c.rotate(z.a); const w = z.w * T; if (on) { softRay(c, 0, 0, z.len * T, 0, w * 2.6, '#FFE37A', 0.85); softRay(c, 0, 0, z.len * T, 0, w * 1.5, '#FFE37A', 1, 0.5); } else { c.fillStyle = hexA('#FFD447', 0.2 + age / z.warm * 0.25); c.fillRect(0, -w / 2, z.len * T, w); c.strokeStyle = hexA('#FFD447', 0.8); c.setLineDash([8, 6]); c.lineWidth = 2; c.strokeRect(0, -w / 2, z.len * T, w); c.setLineDash([]); } c.restore(); }
          if (z.kind === 'clone') { c.save(); c.globalAlpha = Math.min(1, z.life * 2) * 0.75; DunBoss.draw(c, Object.assign({}, g.boss || {}, { bk: F.bossKind, x: z.x, y: z.y, phase: 1, color: '#3B2F63' }), X, Y, (g.boss ? g.boss.r : 1) * T * 0.8, g.t, me, sx, sy, T); c.restore(); }
          continue;
        }
        if (GZ && z.gzOk) continue;   /* v651 (36b) */
        if (z.kind === 'fire' || z.kind === 'efire') { const a2 = 0.32 * Math.min(1, z.life); c.save(); c.translate(X, Y); c.scale(1, 0.7); const gr = c.createRadialGradient(0, 0, 0, 0, 0, z.r * T); gr.addColorStop(0, z.kind === 'efire' ? `rgba(255,92,138,${a2})` : `rgba(255,190,90,${a2})`); gr.addColorStop(1, 'rgba(255,90,40,0)'); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, z.r * T, 0, 6.283); c.fill(); c.restore();
          if (DQ && z.kind === 'fire') { const k = Math.min(1, z.life), sd = (z.sd = z.sd || Math.random() * 50), R2 = z.r * T; DQ.ground(X, Y, R2, 0.75, 0.8 * k, sd, 0.7, 0.75); for (let i = 0; i < 5; i++) { const b2 = sd * 3 + i * 1.257, rr = R2 * (0.25 + 0.5 * ((i * 0.37 + sd) % 1)), hh = T * (0.35 + 0.25 * Math.sin(g.t * 7 + i * 2.1 + sd)) * k; DQ.tongue(X + Math.cos(b2) * rr, Y + Math.sin(b2) * rr * 0.7, T * 0.16, hh, 0, 0.9, 0.85 * k, sd + i); } } }   /* (v354: the ground itself burning, flames licking off it) */
        else if (z.kind === 'poison' && z.col === '#E8F0F8' && self.YUG_PROPS && YUG_PROPS.steamZone(c, z, X, Y, T)) {}   /* v472 YE: a Yuggoth vent's steam on the GPU (20u6d) */
        else if (z.kind === 'poison') { const pc = z.col ? hexRGB(z.col).join(',') : '155,224,122'; c.fillStyle = `rgba(${pc},${0.25 * Math.min(1, z.life)})`; c.beginPath(); c.ellipse(X, Y, z.r * T, z.r * T * 0.75, 0, 0, 6.283); c.fill(); c.strokeStyle = `rgba(${pc},.6)`; c.lineWidth = 2; c.stroke(); }
        else if (z.kind === 'stall' && z.drawn && z.drawn()) {}   /* v474 LM: its maker paints it (the Library's ink on the GPU, 20zb5) */
        else if (z.kind === 'stall') { const k = Math.min(1, z.life / 0.5, (z.max - z.life) / 0.25 + 0.2); c.save(); c.translate(X, Y); c.globalAlpha = 0.55 * k; c.fillStyle = 'rgba(169,181,197,.35)'; c.beginPath(); c.arc(0, 0, z.r * T, 0, 6.283); c.fill(); c.strokeStyle = '#E4EAF2'; c.lineWidth = 2; c.stroke(); c.strokeStyle = 'rgba(228,234,242,.8)'; for (let i = 0; i < 12; i++) { const aa = i / 12 * 6.283; c.beginPath(); c.moveTo(Math.cos(aa) * z.r * T * 0.82, Math.sin(aa) * z.r * T * 0.82); c.lineTo(Math.cos(aa) * z.r * T * 0.95, Math.sin(aa) * z.r * T * 0.95); c.stroke(); } c.lineWidth = 3; c.strokeStyle = '#8E6BD0'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -z.r * T * 0.6); c.moveTo(0, 0); c.lineTo(z.r * T * 0.4, 0); c.stroke(); c.restore(); }
        else if (z.kind === 'windlane' && z.drawn && z.drawn()) {}   /* v654 HD: its maker paints it (the Pale Aurora's wind, 385b) */
        else if (z.kind === 'windlane') { const k = Math.min(1, z.life / 0.4, (z.max - z.life) / 0.3); c.save(); c.translate(X, Y); c.rotate(z.a); c.globalAlpha = 0.28 * k; c.fillStyle = '#CFF5E6'; c.fillRect(0, -z.w * T / 2, z.len * T, z.w * T); c.globalAlpha = 0.75 * k; c.strokeStyle = '#E8FFF6'; c.lineWidth = 2; const off = (g.t * 3) % 1.2; for (let d = off; d < z.len; d += 1.2) for (const yy of [-0.25, 0.25]) { c.beginPath(); c.moveTo(d * T, yy * z.w * T); c.lineTo((d + 0.5) * T, yy * z.w * T); c.lineTo((d + 0.35) * T, (yy - 0.12) * z.w * T); c.moveTo((d + 0.5) * T, yy * z.w * T); c.lineTo((d + 0.35) * T, (yy + 0.12) * z.w * T); c.stroke(); } c.restore(); }
        else if (z.kind === 'timefield') { const k = Math.min(1, z.life / 1.5, (z.max - z.life) / 0.3); c.save(); c.translate(X, Y); c.globalAlpha = 0.5 * k; const gr = c.createRadialGradient(0, 0, z.r * T * 0.2, 0, 0, z.r * T); gr.addColorStop(0, 'rgba(232,207,142,.05)'); gr.addColorStop(0.8, 'rgba(232,207,142,.22)'); gr.addColorStop(1, 'rgba(232,207,142,.45)'); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, z.r * T, 0, 6.283); c.fill(); c.globalAlpha = 0.8 * k; c.strokeStyle = '#E8CF8E'; c.lineWidth = 3; c.stroke(); c.lineWidth = 2; for (let i = 0; i < 12; i++) { const aa = i / 12 * 6.283; c.beginPath(); c.moveTo(Math.cos(aa) * z.r * T * 0.88, Math.sin(aa) * z.r * T * 0.88); c.lineTo(Math.cos(aa) * z.r * T, Math.sin(aa) * z.r * T); c.stroke(); } c.strokeStyle = '#8E6BD0'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -z.r * T * 0.55); c.moveTo(0, 0); c.lineTo(z.r * T * 0.35, z.r * T * 0.1); c.stroke(); c.font = `800 ${Math.round(T * 0.5)}px ${arcFont}`; c.textAlign = 'center'; c.fillStyle = '#FFF4D0'; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 3; const s = Math.ceil(z.life) + 's'; c.strokeText(s, 0, -z.r * T * 0.7); c.fillText(s, 0, -z.r * T * 0.7); c.restore(); }
        else if (z.kind === 'ghost') { const k = Math.min(1, z.life / 0.3, (z.max - z.life) / 0.2); c.save(); c.globalAlpha = (z.hdVeil && z.hdVeil() ? 0.16 : 0.45) /* v653 HD: the Sepulchre's own veil of light stands about it (375b): the plain glow steps back */ * k; c.globalCompositeOperation = 'lighter'; blitSized(c, glowSprite(z.col || '#C9B0FF'), X - T * 0.9, Y - T * 1.6, T * 1.8, T * 1.8); c.restore(); c.save(); c.globalAlpha = (z.a || 0.4) * k; api.pet(c, X, Y + T * 0.18, TS * 0.9 * SIZE, { flip: (z.face || 1) < 0, face: 'normal' }); c.restore(); }
        else if (z.kind === 'web') { c.save(); c.translate(X, Y); c.globalAlpha = Math.min(1, z.life) * 0.85; c.strokeStyle = 'rgba(240,240,255,.8)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 8; i++) { const aa = i / 8 * 6.283; c.moveTo(0, 0); c.lineTo(Math.cos(aa) * z.r * T, Math.sin(aa) * z.r * T * 0.8); } for (let k2 = 1; k2 <= 3; k2++) { c.moveTo(z.r * T * k2 / 3, 0); c.ellipse(0, 0, z.r * T * k2 / 3, z.r * T * 0.8 * k2 / 3, 0, 0, 6.283); } c.stroke(); c.fillStyle = 'rgba(240,240,255,.12)'; c.beginPath(); c.ellipse(0, 0, z.r * T, z.r * T * 0.8, 0, 0, 6.283); c.fill(); c.restore(); }
        else if (z.kind === 'evoid') { c.save(); c.translate(X, Y); c.fillStyle = `rgba(20,8,40,${0.6 * Math.min(1, z.life)})`; c.beginPath(); c.arc(0, 0, z.r * T, 0, 6.283); c.fill(); for (let i = 0; i < 3; i++) { c.rotate(-g.t * 3 + i); c.strokeStyle = 'rgba(176,124,240,.7)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, (0.4 + i * 0.4) * T, 0, 3.5); c.stroke(); } c.restore(); }
        else if (z.kind === 'vortex') { if (DQ) { const k = Math.min(1, z.life / 0.3, (z.max - z.life) / 0.25 + 0.2), sd = (z.sd = z.sd || Math.random() * 50), vc = z.el && EL(z.el) && !EL(z.el).rainbow ? hx6(EL(z.el).color, '#B07CF0') : '#B07CF0'; for (let arm = 0; arm < 3; arm++) { let q = null; for (let j = 0; j <= 12; j++) { const u = j / 12, rr = T * (2.2 - 1.8 * u), b2 = -g.t * 4 + arm * 2.094 + u * 3.2, P2 = [X + Math.cos(b2) * rr, Y + Math.sin(b2) * rr * 0.8]; if (q) { const dx = P2[0] - q[0], dy = P2[1] - q[1]; DQ.ebeam(q[0] - dx * 0.2, q[1] - dy * 0.2, P2[0] + dx * 0.2, P2[1] + dy * 0.2, T * (0.12 + 0.16 * u), vc, 0.95, 0.8 * k, sd + arm * 5 + j, 8); } q = P2; } } DQ.eorb(X, Y, T * 0.75, '#7A4CF0', 0.6, 0.7 * k, sd, -6); DQ.glow(X, Y, T * 2.6, '#8A5CF0', 0.35 * k, 0.8); }   /* (v354: arms of violet energy winding into it) */
          c.save(); c.translate(X, Y); for (let i = 0; i < 3; i++) { c.rotate(g.t * 4 + i); c.strokeStyle = i % 2 ? 'rgba(176,124,240,.8)' : 'rgba(255,255,255,.6)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, (0.6 + i * 0.6) * T, 0, 4); c.stroke(); } c.fillStyle = '#0B0716'; c.beginPath(); c.arc(0, 0, 0.45 * T, 0, 6.283); c.fill(); c.restore(); }
      }
      if (zq) dqEnd(c);
    }
    function drawLasers(c) {
      const T = Tz();
      for (const m of mons) {
        if (m.dead || !m.laser) continue;
        const L = m.laser, X = sx(m.x), Y = sy(m.y), len = L.len * T;
        c.save(); c.translate(X, Y); c.rotate(m.la);
        // (the aim's dashed line is the warning; the band round it, the lock's flashing and the fired ray are soft light)
        if (L.st === 'aim') { c.strokeStyle = 'rgba(255,77,109,.7)'; c.lineWidth = 2; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(0, 0); c.lineTo(len, 0); c.stroke(); c.setLineDash([]); softRay(c, 0, 0, len, 0, 0.8 * T, '#FF4D6D', 0.22); }
        else if (L.st === 'lock') { const on = Math.floor(g.t * 20) % 2; softRay(c, 0, 0, len, 0, 0.8 * T, on ? '#FF4D6D' : '#FFFFFF', on ? 0.75 : 0.55); }
        else { c.globalCompositeOperation = 'lighter'; const w = 0.32 * T * (0.9 + 0.2 * Math.sin(g.t * 60)); softRay(c, 0, 0, len, 0, w * 3.4, '#FF5C8A', 0.75); softRay(c, 0, 0, len, 0, w * 1.7, '#FF5C8A', 1, 0.45); blitSized(c, glowSprite('#FF5C8A'), -w * 2, -w * 2, w * 4, w * 4); }
        c.restore();
      }
    }
    /* particles. The small, plain ones (sparks, stars, confetti, shards, petals, snow, bubbles) are gathered into batches
       by kind, colour and an alpha rounded to tenths (sparks by their width too, to half a pixel), and each batch is one
       path painted once; the rest are sprites
       or shapes of their own. Small particles off the screen are skipped. (Within the additive pass the order of drawing
       makes no difference; in the plain pass the batches simply land over the sprites.) */
    const ADD_PARTS = new Set(['spark', 'glow', 'ember', 'star', 'ghost', 'slash', 'meteorfall', 'pillar', 'beamfx', 'wind', 'flare']);
    const PX_PARTS = new Set(['spark', 'wind', 'ember', 'star', 'confetti', 'shard', 'petal', 'snow', 'bubble']), TILE_PARTS = new Set(['glow', 'ghost', 'smoke']);
    const STAR_U = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? 0.45 : 1; STAR_U.push([Math.cos(a) * k, Math.sin(a) * k]); }
    const partBatch = new Map();
    /* (v440 SQ) the cosmetic budget's tiers (0 first) and each kind's area on the screen (css px; 0: not budgeted: a big glow is an impact) */
    const FXT = { petal: 0, confetti: 0, snow: 0, bubble: 0, spark: 1, wind: 1, star: 1, shard: 1, ember: 1, smoke: 1, glow: 2, ghost: 2, afterP: 2, afterM: 2 };
    function fxA(p, a, T) { const sz = p.size || 1; switch (p.kind) {
      case 'spark': case 'wind': return (Math.hypot(p.vx || 0, p.vy || 0) * T * 0.035 + 2) * (sz + 1);
      case 'star': case 'snow': case 'bubble': return 4 * sz * sz; case 'confetti': case 'shard': case 'petal': return 2 * sz * sz;
      case 'glow': { const s = sz * T * (1.4 - a * 0.4); return s < T * 1.2 ? 4.4 * s * s : 0; }
      case 'ember': { const s = sz * (0.5 + a * 0.5) * 3.2; return s * s; } case 'ghost': return 1.44 * T * T; case 'smoke': { const s = sz * T * (1.6 - a * 0.6) * 2.4; return s * s; }
      case 'afterP': return 2.6 * T * T; case 'afterM': { const r = (p.m && p.m.r || 0.5) * T * 2.4; return r * r; } } return 0; }
    function drawParts(c, additive) {
      const T = Tz(), W = api.W, H = api.H, B = partBatch; B.clear(); const FXq = typeof FXB !== 'undefined' && FXB.on;   /* v440 SQ */
      const put = (kind, color, w, a, item) => { const q = Math.round(a * 10) / 10; if (q <= 0) return; const key = kind + '|' + color + '|' + w + '|' + q; let b = B.get(key); if (!b) B.set(key, b = { kind, color, w, a: q, items: [] }); b.items.push(item); };
      for (const p of parts) {
        if (p.add == null) p.add = ADD_PARTS.has(p.kind);
        if (p.add !== additive) continue;
        const X = sx(p.x), Y = sy(p.y);
        if (PX_PARTS.has(p.kind) || TILE_PARTS.has(p.kind)) { const mg = T * 2 + (p.size || 0) * (TILE_PARTS.has(p.kind) ? T * 2 : 2); if (X < -mg || X > W + mg || Y < -mg || Y > H + mg) continue; }
        const a = clamp(p.life / p.max, 0, 1);
        /* (v440 SQ) the shared cosmetic budget (09c FXB): a decoration thinned when the frame is over its quality's limit (drawing
           only: the particle lives on as before; a skipped glow draws the game's dice exactly as drawing it first would have) */
        if (FXq) { const t = FXT[p.kind]; if (t != null) { const px2 = fxA(p, a, T); if (px2 > 0 && !FXB.keep(p, t, px2, X, Y, a)) { if (p.kind === 'glow' && DQ && p.color && p.color[0] === '#') { const s = p.size * T * (1.4 - a * 0.4); if (s > T * 0.5 && a > 0.5) p.sd = p.sd || Math.random() * 50; } continue; } } }
        switch (p.kind) {
          case 'spark': case 'wind': put('line', p.color, p.size == null ? null : Math.max(0.5, Math.round(p.size * 2) / 2), a, [X, Y, X - p.vx * T * 0.035, Y - p.vy * T * 0.035]); break;
          case 'star': put('star', p.color, 0, a, [X, Y, p.size]); break;
          case 'confetti': put('rect', p.color, 0, Math.min(1, a * 2), [X, Y, p.size, p.rot || 0]); break;
          case 'shard': put('shard', p.color, 0, a, [X, Y, p.size, p.rot || 0]); break;
          case 'petal': put('petal', p.color, 0, a, [X, Y, p.size, p.rot || 0]); break;
          case 'snow': put('dot', '#FFFFFF', 0, a, [X, Y, p.size]); break;
          case 'bubble': if (self.BEL_WARDS && BEL_WARDS.bubble(c, X, Y, p.size * 1.15, a, p.color)) break;   /* v642 HD: (31e: a drop of water with its light, not an outline) */ put('ring', p.color, 0, a, [X, Y, p.size]); break;
          case 'glow': { const s = p.size * T * (1.4 - a * 0.4); if (DQ && p.color && p.color[0] === '#') { DQ.glow(X, Y, s * 1.05, hx6(p.color), Math.min(1, a * (p.alpha || 1) * 1.1)); if (s > T * 0.5 && a > 0.5) DQ.eorb(X, Y, s * 0.42, hx6(p.color), 0.9 * a, a * (p.alpha || 1) * 0.7, (p.sd = p.sd || Math.random() * 50), 2); break; } c.globalAlpha = a * (p.alpha || 1); blitSized(c, glowSprite(p.color), X - s, Y - s, s * 2, s * 2); break; }
          case 'ember': { c.globalAlpha = a; const s = p.size * (0.5 + a * 0.5); blitSized(c, glowSprite(p.color), X - s * 1.6, Y - s * 1.6, s * 3.2, s * 3.2); break; }
          case 'ghost': c.globalAlpha = a * 0.5; blitSized(c, glowSprite(p.color), X - T * 0.6, Y - T * 0.9, T * 1.2, T * 1.2); break;
          case 'slash': { if (DQ) { const R0 = p.r * T * 0.85, a0 = p.flip ? 0.9 : -0.9, a1 = p.flip ? -0.9 : 0.9, hc = hx6(p.color), sd = (p.sd = p.sd || Math.random() * 50); let q = null; for (let k = 0; k <= 9; k++) { const b2 = p.a + a0 + (a1 - a0) * k / 9, P2 = [X + Math.cos(b2) * R0, Y + Math.sin(b2) * R0]; if (q) { const env = Math.sin(Math.PI * (k - 0.5) / 9), dx = P2[0] - q[0], dy = P2[1] - q[1]; DQ.ebeam(q[0] - dx * 0.2, q[1] - dy * 0.2, P2[0] + dx * 0.2, P2[1] + dy * 0.2, (5 * a + 2) * env + 1, hc, 1.0, a * 0.9, sd + k, 9); DQ.beam(q[0] - dx * 0.15, q[1] - dy * 0.15, P2[0] + dx * 0.15, P2[1] + dy * 0.15, (1.6 * a + 0.6) * env, '#FFFFFF', a * 0.9); } q = P2; } break; }   /* (v354) */
            c.globalAlpha = a; c.save(); c.translate(X, Y); c.rotate(p.a); c.strokeStyle = p.color; c.lineWidth = 7 * a + 2; c.beginPath(); c.arc(0, 0, p.r * T * 0.85, p.flip ? 0.9 : -0.9, p.flip ? -0.9 : 0.9, !!p.flip); c.stroke(); c.strokeStyle = '#FFFFFF'; c.lineWidth = 3 * a; c.stroke(); c.restore(); break; }
          case 'beamfx': { const w = T * (p.w ? p.w * 0.45 : 0.5) * (0.4 + a * 0.6), col = p.color && p.color[0] === '#' ? p.color : '#FFFFFF'; if (DQ) { const ca = Math.cos(p.a), sa = Math.sin(p.a), L = p.r * T + w * 0.5, sd = (p.sd = p.sd || Math.random() * 50); dqChain(X, Y, X + ca * L, Y + sa * L, w * 1.1, col, 1.0, a * 0.9, sd, 10, false); DQ.beam(X, Y, X + ca * L, Y + sa * L, w * 0.3, '#FFFFFF', a * 0.8); DQ.eorb(X + ca * L, Y + sa * L, w * 1.4, col, 0.95, a * 0.7, sd + 3, 2); break; }   /* (v354) */
            c.globalAlpha = a; c.save(); c.translate(X, Y); c.rotate(p.a); blitSized(c, beamSprite(col), -w * 0.4, -w * 1.6, p.r * T + w, w * 3.2); blitSized(c, beamSprite('#FFFFFF'), -w * 0.2, -w * 0.45, p.r * T + w * 0.5, w * 0.9); c.restore(); break; }
          case 'pillar': { if (p.cast) { castColumn(c, p, X, Y, T, a); break; }   /* (v389 E: the Ult's cast, soft and wide; other pillars below) */
            const w = p.size * T * (0.6 + (1 - a) * 0.4), col = p.color && p.color[0] === '#' ? p.color : '#FFE37A'; if (DQ) { const sd = (p.sd = p.sd || Math.random() * 50); dqFade(X, Y + w * 0.45, X, Y - T * 9.5, w * 0.95, col, 1.0, a * 0.9, sd, -8, 0.6); DQ.beam(X, Y - w * 0.1, X, Y - T * 2.6, w * 0.3, '#FFFFFF', a * 0.7); DQ.beam(X, Y - T * 2.3, X, Y - T * 4.6, w * 0.24, '#FFFFFF', a * 0.35);   /* (v388 E: it dissolves over its top half, the white core well inside it: no cut top at any zoom; was a full-strength chain to 7.5 tiles, cut wherever the camera was wider) */ DQ.eorb(X, Y - w * 0.15, w * 1.1, col, 0.95, a * 0.7, sd + 5, 2);   /* (v358: its foot melts into a ball of light: no cut edge) */ DQ.ewave(X, Y, w * 1.6, col, 0.9, a * 0.8, sd + 2, 0.55, 0.35); DQ.glow(X, Y, w * 2.2, col, a * 0.5, 0.6); break; }   /* (v354: a falling column of light, a wave of it where it lands) */ c.globalAlpha = a; c.save(); c.translate(X, Y + w * 0.3); c.rotate(-Math.PI / 2); blitSized(c, pillarBeamSprite(col), -w * 0.9, -w * 1.1, T * 9, w * 2.2); blitSized(c, pillarBeamSprite('#FFFFFF'), -w * 0.8, -w * 0.38, T * 6.5, w * 0.76);   /* (v388 E: longer, its top half dissolving) */   /* (the foot melts into the floor glow: no hard line) */ c.restore(); blitSized(c, glowSprite(col), X - w * 2, Y - w * 1.2, w * 4, w * 2.4); break; }
          case 'flare': { const s2 = p.size * T * (0.6 + (1 - a) * 0.6); c.globalAlpha = a; blitSized(c, flareSprite(p.color), X - s2, Y - s2, s2 * 2, s2 * 2); if (DQ && p.color && p.color[0] === '#') DQ.eorb(X, Y, s2 * 0.5, p.color, 1.0, a * 0.85, (p.sd = p.sd || Math.random() * 50), 2); else blitSized(c, glowSprite(p.color), X - s2 * 0.5, Y - s2 * 0.5, s2, s2); break; }
          case 'meteorfall': { const u = 1 - a, mx2 = X + (1 - u) * T * 3, my2 = Y - (1 - u) * T * 7, sz = Math.max(0.6, p.size); if (DQ) { const sd = (p.sd = p.sd || Math.random() * 50), dl = Math.hypot(3, 7), ux = 3 / dl, uy = -7 / dl; dqTail(mx2 + ux * T * 0.6, my2 + uy * T * 0.6, mx2 + ux * T * 4.2, my2 + uy * T * 4.2, T * 0.26 * sz, '#FF6A2A', 0.8, 0.7, sd, 9); dqTail(mx2, my2, mx2 + ux * T * 2.2, my2 + uy * T * 2.2, T * 0.3 * sz, '#FF9A4D', 0.95, 0.85, sd + 3, 9);   /* (v372: tails that thin and fade out) */   /* (v358: soft-ended, tapering: no cut tail) */ DQ.billow(mx2, my2, T * sz * 0.4, 1.0, 0.9, sd); DQ.fire(mx2, my2, T * sz * 0.36, 1.05, 0.9, sd + 1); DQ.quad(13, mx2, my2, T * sz * 0.62, 0, 0, T * sz * 0.62, '#FF7A2E', 0.7, 1.0, sd + 2, 0.3); DQ.glow(mx2, my2, T * (0.9 + sz * 0.5), '#FF9F43', 0.5); break; }   /* (v354: a ball of fire with a corona, a trail of fire) */ c.globalAlpha = 0.95; c.save(); c.translate(mx2, my2); c.rotate(Math.atan2(-7, 3)); blitSized(c, tailSprite('#FF7A3D'), -T * 0.25, -T * 0.55 * sz, T * 3.8, T * 1.1 * sz); blitSized(c, tailSprite('#FFE37A'), -T * 0.15, -T * 0.2 * sz, T * 2.4, T * 0.4 * sz); c.restore(); const s2 = T * (0.8 + sz * 0.5); blitSized(c, glowSprite('#FF9F43'), mx2 - s2, my2 - s2, s2 * 2, s2 * 2); const s3 = T * sz * 0.42; blitSized(c, glowSprite('#FFFFFF'), mx2 - s3, my2 - s3, s3 * 2, s3 * 2); break; }
          case 'smoke': { const s2 = p.size * T * (1.6 - a * 0.6) * 1.2; c.globalAlpha = a * a * 0.3; blitSized(c, puffSprite(p.color), X - s2, Y - s2, s2 * 2, s2 * 2); break; }
          case 'spike': { if (self.REACT_HD && REACT_HD.spike(c, p, X, Y, T, a)) { c.globalAlpha = 1; break; }   /* v651: a modelled spire of its element (36a2); below, the old ones */ const u = 1 - a, h2 = p.size * T * Math.min(1, u * 5) * (u > 0.7 ? (1 - u) / 0.3 : 1);
            if (p.e8 && h2 > 1 && DQ && drawESpikeGPU(c, DQ, X, Y, T, h2, T * 0.46, p.e8, a, p.ph || 0, g.t)) { c.globalAlpha = 1; break; }   /* (v562 WP: on the GPU) */
            if (p.e8 && h2 > 1 && drawESpike(c, X, Y, T, h2, T * 0.46, p.e8, a, p.ph || 0, g.t)) { c.globalAlpha = 1; break; }   /* (Spike Bloom in its element's own material) */
            // every spike glows with its element at the root; fire ones burn: tongues of flame lick up the spike and off its tip
            c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.55 * Math.min(1, a * 2); blitSized(c, glowSprite(p.color), X - T * 0.9, Y - T * 0.5, T * 1.8, T * 1.2); c.restore();
            c.globalAlpha = 1; c.fillStyle = p.el === 'fire' ? '#3A1A14' : p.color; c.strokeStyle = GFX.line; c.lineWidth = 2; c.beginPath(); c.moveTo(X - T * 0.18, Y); c.lineTo(X, Y - h2); c.lineTo(X + T * 0.18, Y); c.closePath(); c.fill(); c.stroke();
            if (p.el === 'fire' && h2 > 2) { const tt = g.t * 14 + (p.ph || 0); c.save(); c.globalCompositeOperation = 'lighter';
              for (let k = 0; k < 3; k++) { const fh = h2 * (0.9 + 0.35 * Math.sin(tt + k * 2.1)), fw = T * (0.22 - k * 0.05), sway = Math.sin(tt * 1.3 + k) * T * 0.08, col = k === 0 ? p.color : k === 1 ? '#FFB347' : '#FFF3B0'; c.globalAlpha = 0.85 - k * 0.15; c.fillStyle = col; c.beginPath(); c.moveTo(X - fw, Y); c.quadraticCurveTo(X - fw * 0.6 + sway, Y - fh * 0.55, X + sway * 1.6, Y - fh - T * 0.25 * (1 + k * 0.2)); c.quadraticCurveTo(X + fw * 0.6 + sway, Y - fh * 0.55, X + fw, Y); c.closePath(); c.fill(); }
              c.globalAlpha = 0.5; blitSized(c, glowSprite('#FFB347'), X - T * 0.5, Y - h2 - T * 0.6, T, T); c.restore(); }
            break; }
          case 'rockfall': case 'iciclefall': { const u = 1 - a, ry = Y - (1 - u) * T * 8; c.globalAlpha = 1; if (DQ && u < 1) { const ice = p.kind === 'iciclefall', sd = (p.sd = p.sd || Math.random() * 50); dqChain(X, ry - T * 2.4, X, ry - T * 0.2, T * (ice ? 0.14 : 0.18), ice ? '#9FE0FF' : '#D8C8B0', ice ? 0.85 : 0.6, (ice ? 0.6 : 0.3) * Math.min(1, u * 4), sd, -9, false); if (ice) DQ.glow(X, ry, T * 0.6, '#9FE0FF', 0.4); DQ.glow(X, Y, T * 0.5 * u, ice ? '#9FE0FF' : '#B7836B', 0.25 * u, 0.6); }   /* (v358: a streak of air behind it, soft at both ends) */ if (self.REACT_HD && REACT_HD.fall(c, p, X, ry, T)) break; /* v651 */ if (p.kind === 'iciclefall') { c.fillStyle = '#DDF6FF'; c.strokeStyle = GFX.line; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X - T * 0.15, ry - T * 0.5); c.lineTo(X + T * 0.15, ry - T * 0.5); c.lineTo(X, ry + T * 0.3); c.closePath(); c.fill(); c.stroke(); } else GFX.blob(c, X, ry, p.size * T * 0.6, p.color, 2); break; }
          case 'hand': { if (self.REACT_HD && REACT_HD.hand(c, p, X, Y, T, a)) break; /* v651 */ const u = 1 - a, h2 = T * Math.min(1, u * 4) * (u > 0.6 ? (1 - u) / 0.4 : 1); c.globalAlpha = 1; c.fillStyle = '#3B2F63'; c.strokeStyle = GFX.line; c.lineWidth = 2; c.beginPath(); c.moveTo(X - T * 0.3, Y); c.lineTo(X - T * 0.3, Y - h2 * 0.8); for (let i = 0; i < 4; i++) { const fx = X - T * 0.27 + i * T * 0.18; c.lineTo(fx, Y - h2 * (1 + (i === 1 || i === 2 ? 0.25 : 0.1))); c.lineTo(fx + T * 0.09, Y - h2 * 0.85); } c.lineTo(X + T * 0.3, Y); c.closePath(); c.fill(); c.stroke(); break; }
          case 'afterP': { c.globalAlpha = a * 0.45; c.save(); api.pet(c, X, Y + Tz() * 0.18, Tz() * 1.02 * SIZE * PET_K, { flip: p.face < 0, alpha: a * 0.26, rot: p.rot, ghost: 1 /* v662 */ }); c.restore(); break; }
          case 'afterM': { c.globalAlpha = a * 0.4; const s = DunArt.monSprite(p.m.type, p.m.r * TS * SK(), p.m.ph, p.m.color, '', false), k2 = g.zoom / SK(); c.drawImage(s.cv, X - s.half * k2, Y - s.half * k2, s.half * 2 * k2, s.half * 2 * k2); break; }
        }
      }
      // the batches: one path each
      B.forEach(b => {
        const it = b.items; c.globalAlpha = b.a; c.beginPath();
        switch (b.kind) {
          case 'line': for (const q of it) { c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); } c.strokeStyle = b.color; if (b.w != null) c.lineWidth = b.w; c.stroke(); break;
          case 'star': for (const q of it) { const s = q[2]; for (let i = 0; i < 10; i++) { const u = STAR_U[i]; i ? c.lineTo(q[0] + u[0] * s, q[1] + u[1] * s) : c.moveTo(q[0] + u[0] * s, q[1] + u[1] * s); } c.closePath(); } c.fillStyle = b.color; c.fill(); break;
          case 'rect': case 'shard': for (const q of it) { const s = q[2], co = Math.cos(q[3]), si = Math.sin(q[3]), P = b.kind === 'rect' ? [[-s / 2, -s / 4], [s / 2, -s / 4], [s / 2, s / 4], [-s / 2, s / 4]] : [[s, 0], [-s * 0.6, s * 0.5], [-s * 0.6, -s * 0.5]];
              P.forEach(([x, y], i) => { const X = q[0] + x * co - y * si, Y = q[1] + x * si + y * co; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); }
            c.fillStyle = b.color; c.fill(); break;
          case 'petal': for (const q of it) { const s = q[2]; c.moveTo(q[0] + Math.cos(q[3]) * s, q[1] + Math.sin(q[3]) * s); c.ellipse(q[0], q[1], s, s * 0.5, q[3], 0, 6.283); } c.fillStyle = b.color; c.fill(); break;
          case 'dot': for (const q of it) { c.moveTo(q[0] + q[2], q[1]); c.arc(q[0], q[1], q[2], 0, 6.283); } c.fillStyle = b.color; c.fill(); break;
          case 'ring': for (const q of it) { c.moveTo(q[0] + q[2], q[1]); c.arc(q[0], q[1], q[2], 0, 6.283); } c.strokeStyle = b.color; c.lineWidth = 1.5; c.stroke(); break;
        }
      });
      c.globalAlpha = 1;
    }
    /* the land's own drifting things (snow, leaves, sand, steam, embers, fireflies...): the plain ones gathered into a path
       for each colour and alpha (rounded to tenths), the glowing ones laid down as sprites together in one additive pass */
    const ambBatch = new Map();
    const AMB_G = new Set(['embers', 'goldmotes', 'greenflies', 'fireflies', 'wisps', 'motes']);   /* v440 SQ: the glowing ones (bigger) */
    function drawAmbient(c) {
      const W = api.W, H = api.H, B = ambBatch; B.clear(); const FXq = typeof FXB !== 'undefined' && FXB.on;   /* v440 SQ */
      const put = (kind, color, a, item) => { const q = Math.round(a * 10) / 10; if (q <= 0) return; const key = kind + '|' + color + '|' + q; let b = B.get(key); if (!b) B.set(key, b = { kind, color, a: q, items: [] }); b.items.push(item); };
      let glows = null;
      for (const p of amb) {
        const X = sx(p.x), Y = sy(p.y); if (X < -40 || X > W + 40 || Y < -40 || Y > H + 40) continue;
        const a = clamp(Math.min(p.life, p.max - p.life) / 0.8, 0, 1);
        if (FXq) { const s2 = (p.size || 1) * (AMB_G.has(p.kind) ? 5 : 2); if (!FXB.keep(p, 0, s2 * s2, X, Y, a)) continue; }   /* (v440 SQ: the land's drifting things: the budget's first tier) */
        switch (p.kind) {
          case 'snow': put('dot', '#FFFFFF', 0.8 * a, [X, Y, p.size]); break;
          case 'leaf': case 'petal': put('ell', p.c, a, [X, Y, p.size, p.size * (p.kind === 'petal' ? 0.6 : 0.45), p.rot || 0]); break;
          case 'sand': case 'wind': put('line', p.kind === 'sand' ? '#FFF0C2' : '#FFFFFF', a * (p.kind === 'sand' ? 0.29 : 0.3), [X, Y, X - p.vx * 3, Y - p.vy * 3]); break;
          case 'steam': put('dot', '#F4F0E8', a * 0.22, [X, Y, p.size * (1 + (1 - a) * 0.8)]); break;
          case 'sparkles': put('star', '#FFE37A', a * (0.5 + 0.5 * Math.sin(g.t * 6 + p.ph)), [X, Y, p.size]); break;
          case 'embers': (glows = glows || []).push(['#FF9F43', a * (0.6 + 0.4 * Math.sin(g.t * 8 + p.ph)), X, Y, p.size * 2]); break;
          case 'goldmotes': (glows = glows || []).push(['#E8CF8E', a * (0.4 + 0.3 * Math.sin(g.t * 2 + p.ph)), X, Y, p.size * 2.4]); break;
          case 'greenflies': (glows = glows || []).push(['#7CFF6A', a * (0.55 + 0.45 * Math.sin(g.t * 2.6 + p.ph)), X, Y, p.size * 3.6]); break;
          case 'fireflies': (glows = glows || []).push(['#D8FF8A', a * (0.5 + 0.5 * Math.sin(g.t * 3 + p.ph)), X, Y, p.size * 3]); break;
          case 'wisps': (glows = glows || []).push(['#B07CF0', a * 0.6, X, Y, p.size * 2.5]); break;
          case 'motes': (glows = glows || []).push(['#7FD3F2', a * (0.4 + 0.4 * Math.sin(g.t * 4 + p.ph)), X, Y, p.size * 2.5]); break;
          default: put('dot', '#E8E0FF', a * 0.35, [X, Y, p.size]);
        }
      }
      B.forEach(b => {
        const it = b.items; c.globalAlpha = b.a; c.beginPath();
        if (b.kind === 'dot') { for (const q of it) { c.moveTo(q[0] + q[2], q[1]); c.arc(q[0], q[1], q[2], 0, 6.283); } c.fillStyle = b.color; c.fill(); }
        else if (b.kind === 'ell') { for (const q of it) { c.moveTo(q[0] + Math.cos(q[4]) * q[2], q[1] + Math.sin(q[4]) * q[2]); c.ellipse(q[0], q[1], q[2], q[3], q[4], 0, 6.283); } c.fillStyle = b.color; c.fill(); }
        else if (b.kind === 'line') { for (const q of it) { c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); } c.strokeStyle = b.color; c.lineWidth = 1.5; c.stroke(); }
        else if (b.kind === 'star') { for (const q of it) { const s2 = q[2]; for (let i = 0; i < 10; i++) { const u = STAR_U[i]; i ? c.lineTo(q[0] + u[0] * s2, q[1] + u[1] * s2) : c.moveTo(q[0] + u[0] * s2, q[1] + u[1] * s2); } c.closePath(); } c.fillStyle = b.color; c.fill(); }
      });
      if (glows) { c.globalCompositeOperation = 'lighter'; for (const [col, a, X, Y, s2] of glows) { if (a <= 0) continue; c.globalAlpha = a; blitSized(c, glowSprite(col), X - s2, Y - s2, s2 * 2, s2 * 2); } c.globalCompositeOperation = 'source-over'; }
      c.globalAlpha = 1;
      if (PB.storm && !F.fiend && !reduceMotion && (PB.storm !== 'sand' || g.stormK > 0.02)) drawStorm(c);
      else if (PB.haze && !F.fiend && !reduceMotion && !(typeof DUN_SKY !== 'undefined' && DUN_SKY && DUN_SKY.on()) /* v650 HD: (342's own air: veils along the ground, shafts, dust; a wash over the whole screen would grey its light) */) drawStorm(c, PB.haze);   // (a land's own standing haze: the rift desert's warm dust)
    }
    /* the high lands' weather: a sandstorm or a whiteout drawn as drifting veils and long streaks over the whole screen */
    function drawStorm(c, haze) {
      const W = api.W, H = api.H, t = g.t, sand = !!haze || PB.storm === 'sand', col = haze ? haze.col : sand ? '201,160,90' : '225,235,245', dir = sand ? 1 : -1, SK = haze ? 1 : sand ? (g.stormK || 0) : 1;
      c.save(); c.globalAlpha = SK;
      // veils of blown dust or snow sweeping across (each painted only over the square it reaches)
      for (let i = 0; i < 4; i++) { const ph = ((t * (0.18 + i * 0.05) * dir) % 1 + 1) % 1, x = (ph * 1.6 - 0.3) * W, y = H * (0.15 + i * 0.22) + Math.sin(t * 0.7 + i) * H * 0.05, R = W * 0.5;
        const gr = c.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(${col},${haze ? haze.veil : sand ? 0.09 : 0.26})`); gr.addColorStop(1, `rgba(${col},0)`); c.fillStyle = gr;
        const x0 = Math.max(0, x - R), y0 = Math.max(0, y - R), x1 = Math.min(W, x + R), y1 = Math.min(H, y + R); if (x1 > x0 && y1 > y0) c.fillRect(x0, y0, x1 - x0, y1 - y0); }
      // streaks along the wind
      c.strokeStyle = sand ? 'rgba(255,236,190,0.45)' : `rgba(${col},0.4)`; c.lineWidth = sand ? 1.3 : 1.6; c.lineCap = 'round'; c.beginPath();
      for (let i = 0; i < 22; i++) { const sp = 900 + (i % 5) * 160, x = (((i * 173) + t * sp * dir) % (W + 200) + W + 200) % (W + 200) - 100, y = (i * 97 + t * (sand ? 40 : 140)) % (H + 40) - 20, L = sand ? 70 + (i % 3) * 40 : 36 + (i % 3) * 20; c.moveTo(x, y); c.lineTo(x - L * dir, y + L * (sand ? 0.06 : 0.3)); }
      c.stroke();
      // the whole scene sits behind a thin tint and loses contrast at the edges (a picture at the screen's resolution)
      const dpr = arc.dpr || 1, fw = Math.round(W * dpr), fh = Math.round(H * dpr);
      if (stormHaze && stormHaze._col !== col) stormHaze = null; stormHaze = screenPic(stormHaze, fw, fh, (x, w, h) => { const vg = x.createRadialGradient(w / 2, h / 2, h * 0.25, w / 2, h / 2, h * 0.8); vg.addColorStop(0, `rgba(${col},0)`); vg.addColorStop(1, `rgba(${col},${haze ? haze.edge : sand ? 0.12 : 0.38})`); x.fillStyle = vg; x.fillRect(0, 0, w, h); });
      if (stormHaze) stormHaze._col = col; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(stormHaze, 0, 0);
      if (haze && haze.tint) { c.fillStyle = `rgba(${col},${haze.tint})`; c.fillRect(0, 0, fw, fh); }   // (and a warm wash over all of it)
      c.restore();
    }
    /* one overlay, painted at half resolution and laid over the world in a single pass:
       darkness with holes for every light, fog over unexplored places, the land's colour grade, a vignette and red edges when hurt */
    let vig = null, vigFull = null, redFull = null, redHalf = null, feverFull = null, stormHaze = null;
    // a screen-sized picture at a given resolution, made once for that size and laid down as a plain copy
    // a Super Fiend fight on a device that has had to give up the fiend's light passes (its quality stepped down)
    const fiendLow = () => typeof DunFiend !== 'undefined' && DunFiend.KIT && DunFiend.KIT.qq() < 2;
    function screenPic(old, w, h, paint) { if (old && old.width === w && old.height === h) return old; const cv = old || document.createElement('canvas'); cv.width = w; cv.height = h; paint(cv.getContext('2d'), w, h); return cv; }
    const edgeGlow = (r, g2, b, k0, k1) => (x, w, h) => { const gr = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * (k0 || 0.3), w / 2, h / 2, Math.max(w, h) * (k1 || 0.75)); gr.addColorStop(0, `rgba(${r},${g2},${b},0)`); gr.addColorStop(1, `rgba(${r},${g2},${b},1)`); x.fillStyle = gr; x.fillRect(0, 0, w, h); };
    // (a Super Fiend's arena brings its own light and colour: no land's colour grade over it)
    const vigPaint = (x, w, h) => { if (PB.grade && !F.fiend && !(typeof HD !== 'undefined' && HD.on()) /* v639 HD */) { x.fillStyle = PB.grade; x.fillRect(0, 0, w, h); } const gr = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.hypot(w, h) / 2); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${typeof HD !== 'undefined' && HD.on() ? 0.20 /* v639 HD: (painted ground carries its own light and shade) */ : PB.out && !(F.dark > 0.3) ? 0.28 : 0.5})`); x.fillStyle = gr; x.fillRect(0, 0, w, h); };
    // the holes the lights cut in the dark: a light's picture is made once at each size (sizes a fortieth apart, which the
    // eye cannot tell from the size asked for) and copied at whole pixels, several times cheaper than enlarging it each time
    const HOLES = new Map(); let holePx = 0;
    function holeSprite(s2) {
      // (sizes 4% apart: a flickering torch asks for few of them; one let go is emptied at once, not when the page next
      // tidies up: at the start of a floor these were tens of megabytes a second)
      const q = Math.round(Math.log(Math.max(1, s2)) / Math.log(1.04));
      let h = HOLES.get(q);
      if (h) { HOLES.delete(q); HOLES.set(q, h); return h; }
      const R = Math.max(1, Math.round(Math.pow(1.04, q))), cv = document.createElement('canvas'); cv.width = cv.height = R * 2;
      cv.getContext('2d').drawImage(lightSprite(), 0, 0, R * 2, R * 2);
      h = { cv, R }; HOLES.set(q, h); holePx += R * R * 4;
      while (holePx > 2.4e6 && HOLES.size > 1) { const k = HOLES.keys().next().value, o = HOLES.get(k); holePx -= o.R * o.R * 4; HOLES.delete(k); if (o !== h) o.cv.width = o.cv.height = 0; }
      return h;
    }
    const vigPaintD = (x, w, h) => { if (PB.grade && !(typeof HD !== 'undefined' && HD.on()) /* v639 HD */) { x.fillStyle = PB.grade; x.fillRect(0, 0, w, h); } const gr = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.hypot(w, h) / 2); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${typeof HD !== 'undefined' && HD.on() ? 0.20 /* v639 HD: (painted ground carries its own light and shade) */ : PB.out && !(F.dark > 0.3) ? 0.28 : 0.5})`); x.fillStyle = gr; x.fillRect(0, 0, w, h); };
    /* v654: (the land's breath of dark with the pet's light in its middle, and the vignette over it: drawOverlay `soft`) */
    const vigDark = (x, w, h) => { const R = 6.0 * TS * w / api.W; x.fillStyle = `rgba(${PB.darkRGB || DARK_COL[F.biome] || '4,3,12'},${F.dark})`; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-out'; x.drawImage(lightSprite(), w / 2 - R, h / 2 - R, R * 2, R * 2); x.globalCompositeOperation = 'source-over'; vigPaintD(x, w, h); };
    /* v515 SE (the user: "I can see the edge of the background here, blend it better and make it more seamless"): in an open land
       the sky goes on past the map's edge, so the fog along the edge is carried on out to the screen's edge (its last pixels
       stretched), not cut off at the map's edge. At most four copies, only where the map's edge is on the screen */
    function fogEdge(x, k, bx0, by0, bx1, by1, T, W, H) { if (!PB.out) return; const sw = (bx1 - bx0 + 1) * FOGS, sh = (by1 - by0 + 1) * FOGS, L = sx(0), R = sx(MW), U = sy(0), D = sy(MH);
      if (bx0 === 0 && L > 0) x.drawImage(fogC, 0, by0 * FOGS, 1, sh, 0, sy(by0) * k, L * k + 1, sh / FOGS * T * k);
      if (bx1 === MW - 1 && R < W) x.drawImage(fogC, FW - 1, by0 * FOGS, 1, sh, R * k - 1, sy(by0) * k, (W - R) * k + 1, sh / FOGS * T * k);
      if (by0 === 0 && U > 0) x.drawImage(fogC, bx0 * FOGS, 0, sw, 1, sx(bx0) * k, 0, sw / FOGS * T * k, U * k + 1);
      if (by1 === MH - 1 && D < H) x.drawImage(fogC, bx0 * FOGS, FH - 1, sw, 1, sx(bx0) * k, D * k - 1, sw / FOGS * T * k, (H - D) * k + 1); }
    /* v683: where a box of the fog's picture holds any, as rectangles [x0, y0, x1, y1] of whole tiles that do not overlap. (Its own points are asked, 2 of 255 is none.) The picture is laid
       whole behind each of them, cut to it on whole pixels of the screen: the same points come out, wherever a cut runs. Too many pieces: rows taken two, then four at a time */
    const FP = [], fpAt = [0, 0, -1, -1, -1]; let fogV = 0, fpH = new Uint8Array(1024);
    function fogParts(x0, y0, x1, y1) { if (fpAt[0] === x0 && fpAt[1] === y0 && fpAt[2] === x1 && fpAt[3] === y1 && fpAt[4] === fogV) return FP; fpAt[0] = x0; fpAt[1] = y0; fpAt[2] = x1; fpAt[3] = y1; fpAt[4] = fogV; FP.length = 0;
      const w = x1 - x0 + 1, h = y1 - y0 + 1; if (w < 1 || h < 1) return FP; if (fpH.length < w * h) fpH = new Uint8Array(w * h * 2); const H1 = fpH; const D = fogImg.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let on = 0; for (let j = 0; j < FOGS && !on; j++) { let q = (((y0 + y) * FOGS + j) * FW + (x0 + x) * FOGS) * 4 + 3; for (let i = 0; i < FOGS; i++, q += 4) if (D[q] > 2) { on = 1; break; } } H1[y * w + x] = on; }
      for (const st of [1, 2, 4]) { FP.length = 0; let P = [], from = 0; for (let y = 0; y <= h + st - 1; y += st) { const Q = []; if (y < h) { let s = -1; for (let x = 0; x <= w; x++) { let on = false; if (x < w) for (let j = y; j < Math.min(h, y + st); j++) if (H1[j * w + x]) { on = true; break; } if (on && s < 0) s = x; else if (!on && s >= 0) { if (Q.length && s - Q[Q.length - 1] <= 1) Q[Q.length - 1] = x; else Q.push(s, x); s = -1; } } }
          if (y >= h || Q.length !== P.length || Q.some((q, i) => q !== P[i])) { for (let i = 0; i < P.length; i += 2) FP.push(x0 + P[i], y0 + from, x0 + P[i + 1] - 1, Math.min(y1, y0 + y - 1)); P = Q; from = y; } }
        if (FP.length <= 4 * 24) break; }
      return FP; }
    /* v683: the clear middle of the vignette's small picture (its alpha under 3 of 255), [x0, y0, x1, y1] in its pixels: looked at once when it is made, and not laid */
    function clearOf(cv) { try { const w = cv.width, h = cv.height, q = document.createElement('canvas'); q.width = w; q.height = h; const qx = q.getContext('2d', { willReadFrequently: true }); qx.drawImage(cv, 0, 0); /* (a copy is read: the picture itself stays the GPU's) */ const D = qx.getImageData(0, 0, w, h).data; q.width = q.height = 1; const ok = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (D[(y * w + x) * 4 + 3] > 2) return false; return true; }; let a = w >> 1, b = h >> 1, e = a, d = b, go = 15; while (go) { if (go & 1) { if (a > 0 && ok(a - 1, b, a, Math.max(d, b + 1))) a--; else go &= ~1; } if (go & 2) { if (e < w && ok(e, b, e + 1, Math.max(d, b + 1))) e++; else go &= ~2; } if (go & 4) { if (b > 0 && ok(a, b - 1, Math.max(e, a + 1), b)) b--; else go &= ~4; } if (go & 8) { if (d < h && ok(a, d, Math.max(e, a + 1), d + 1)) d++; else go &= ~8; } } return (e - a) * (d - b) > w * h * 0.06 ? [a, b, e, d] : null; } catch (er) { return null; } }
    let vigHole = null, vigSeen = '';
    function drawOverlay(c) {
      const W = api.W, H = api.H, dpr = arc.dpr, SKL = 1 - (AN && AN.skyLit ? AN.skyLit() : 0);   /* v654: (Samael's Wrath opens heavens of its own: a dungeon's dark and its fog do not lie over them, 31s6) */
      const T = Tz(), hurtA = g.hurtV > 0 || (me.hp < ST.hp * 0.25 && !me.dead) ? Math.max(g.hurtV * 0.6, me.hp < ST.hp * 0.25 && !me.dead ? 0.22 + 0.1 * Math.sin(g.t * 6) : 0) : 0;
      // fog on screen?
      let fx0 = 1e9, fx1 = -1, fy0 = 1e9, fy1 = -1;
      if (!SKIP.fog) {
        const fr = FOGS > 1 ? 3 : 1, hw = g.roll.a ? Math.hypot(W, H) / 2 : W / 2, hh = g.roll.a ? hw : H / 2, x0 = Math.max(0, Math.floor(cam.x - hw / T) - fr), x1 = Math.min(MW - 1, Math.ceil(cam.x + hw / T) + fr), y0 = Math.max(0, Math.floor(cam.y - hh / T) - fr), y1 = Math.min(MH - 1, Math.ceil(cam.y + hh / T) + fr);   /* (R13 Love city: a rolled camera sees the circle round the centre) */   // v467 CF: (a fogged tile just off the screen still shades the edge of it)
        for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (!explored[ty * MW + tx]) { if (tx < fx0) fx0 = tx; if (tx > fx1) fx1 = tx; if (ty < fy0) fy0 = ty; if (ty > fy1) fy1 = ty; }
      }
      // in the open (an arena, a lit land) there is nothing to cut holes in: a little fog goes straight onto the screen,
      // and the vignette and the red edges are pictures at the screen's own resolution, copied straight over it. (A screen
      // much of it still in fog takes the half-resolution layer below instead: fog enlarged smoothly over most of the
      // screen costs more than that layer and its copy)
      const fogBig = fx1 >= 0 && !SKIP.fogDirect && (Math.min(MW - 1, fx1 + 1) - Math.max(0, fx0 - 1) + 1) * (Math.min(MH - 1, fy1 + 1) - Math.max(0, fy0 - 1) + 1) * T * T > W * H * 0.2;
      /* v654: an HD ground carries its own shade (F.dark at most 0.07 there): the layer of half the screen's points, written anew and copied every frame for that breath of dark, is not made. The fog's own small picture goes straight onto the
         screen, and the vignette, with the dark and the pet's light in its middle, is ONE small still picture enlarged (all of it soft). window.__FOG_LAYER = 1: the layer as before */
      const soft = typeof HD !== 'undefined' && HD.on() && !g.roll.a && F.dark <= 0.1 && (typeof window === 'undefined' || window.__FOG_LAYER !== 1);
      if (soft || !(F.dark > 0 && !SKIP.light) && !fogBig) {
        if (fx1 >= 0) { fogSync(); const fm = FOGS > 1 ? 2 : 1, bx0 = Math.max(0, fx0 - fm), by0 = Math.max(0, fy0 - fm), bx1 = Math.min(MW - 1, fx1 + fm), by1 = Math.min(MH - 1, fy1 + fm);   // v467 CF: (the soft fog reaches two tiles past the last fogged one)
          c.save(); c.imageSmoothingEnabled = true; c.globalAlpha = (PB.out && !(F.dark > 0.3) ? 0.94 : 1) * SKL;
          /* v683: (HD: only where the picture holds any fog; open void holds none) */ if (soft && FOGS > 1) { const z = fogParts(bx0, by0, bx1, by1), m = c.getTransform(), px = v => (Math.round(v * m.a + m.e) - m.e) / m.a, py = v => (Math.round(v * m.d + m.f) - m.f) / m.d;
            for (let i = 0; i < z.length; i += 4) { const X0 = px(sx(z[i])), Y0 = py(sy(z[i + 1])), X1 = px(sx(z[i + 2] + 1)), Y1 = py(sy(z[i + 3] + 1)); if (X1 <= 0 || Y1 <= 0 || X0 >= W || Y0 >= H) continue; c.save(); c.beginPath(); c.rect(X0, Y0, X1 - X0, Y1 - Y0); c.clip(); c.drawImage(fogC, bx0 * FOGS, by0 * FOGS, (bx1 - bx0 + 1) * FOGS, (by1 - by0 + 1) * FOGS, sx(bx0), sy(by0), (bx1 - bx0 + 1) * T, (by1 - by0 + 1) * T); c.restore(); } }
          else c.drawImage(fogC, bx0 * FOGS, by0 * FOGS, (bx1 - bx0 + 1) * FOGS, (by1 - by0 + 1) * FOGS, sx(bx0), sy(by0), (bx1 - bx0 + 1) * T, (by1 - by0 + 1) * T); fogEdge(c, 1, bx0, by0, bx1, by1, T, W, H); c.restore(); }
        const fw = Math.round(W * dpr), fh = Math.round(H * dpr);
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false;
        // (a Super Fiend's arena on a device that has had to give up the fiend's light passes goes without its vignette:
        // a copy of the whole screen every frame for a shadow in its corners)
        const k4 = soft ? 0.25 : 1, sw4 = Math.round(fw * k4), sh4 = Math.round(fh * k4); if (soft) c.imageSmoothingEnabled = true;
        if (!SKIP.overlay && !(F.fiend && fiendLow())) { vigFull = screenPic(vigFull, sw4, sh4, soft && F.dark > 0 && !SKIP.light ? vigDark : vigPaint);
          if (soft) { const id = sw4 + 'x' + sh4; if (vigSeen !== id) { vigSeen = id; vigHole = clearOf(vigFull); } }
          if (soft && vigHole) { const [a, b, e, d] = vigHole, X = v => Math.round(v * fw / sw4), Y = v => Math.round(v * fh / sh4), lay = (x0, y0, x1, y1) => { if (x1 > x0 && y1 > y0) c.drawImage(vigFull, x0, y0, x1 - x0, y1 - y0, X(x0), Y(y0), X(x1) - X(x0), Y(y1) - Y(y0)); }; lay(0, 0, sw4, b); lay(0, b, a, d); lay(e, b, sw4, d); lay(0, d, sw4, sh4); }
          else c.drawImage(vigFull, 0, 0, fw, fh); }
        if (hurtA > 0) { redFull = screenPic(redFull, sw4, sh4, edgeGlow(255, 40, 70)); c.globalAlpha = Math.min(1, hurtA); c.drawImage(redFull, 0, 0, fw, fh); }
        c.restore(); return;
      }
      if (!lc) { lc = document.createElement('canvas'); lx = lc.getContext('2d'); }
      /* (R13 Love city) a rolled camera (Rift 13) lays this layer inside the world's turn: it covered only the turned screen rectangle
         (a darker band with hard edges across the backdrop). Rolled, it covers the circle round the centre (a square LW x LH, the
         screen's box offset ox, oy inside it); its vignette and red edges are turned back to stay upright on the screen */
      const RL = Math.abs(g.roll.a) > 1e-4, RR = Math.hypot(W, H) / 2, LW = RL ? RR * 2 : W, LH = RL ? RR * 2 : H, ox = RL ? RR - W / 2 : 0, oy = RL ? RR - H / 2 : 0;
      const cw = Math.ceil(LW * dpr / 2), ch = Math.ceil(LH * dpr / 2);
      if (lc.width !== cw || lc.height !== ch) { lc.width = cw; lc.height = ch; }
      const k3 = cw / LW;
      lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'source-over'; lx.globalAlpha = 1;
      lx.clearRect(0, 0, cw, ch);
      if (F.dark > 0 && !SKIP.light) {
        lx.fillStyle = `rgba(${PB.darkRGB || DARK_COL[F.biome] || '4,3,12'},${F.dark * SKL})`; lx.fillRect(0, 0, cw, ch);
        if (RL) lx.setTransform(1, 0, 0, 1, ox * k3, oy * k3);
        lx.globalCompositeOperation = 'destination-out';
        const put = (x, y, r, a) => { const s2 = r * T * k3, X = sx(x) * k3, Y = sy(y) * k3; if (s2 < 1 || X + s2 < 0 || Y + s2 < 0 || X - s2 > cw || Y - s2 > ch) return; const h = holeSprite(s2); lx.globalAlpha = a; lx.drawImage(h.cv, dpr >= 1.5 ? Math.round(X - h.R) : X - h.R, dpr >= 1.5 ? Math.round(Y - h.R) : Y - h.R); };
        const pr = (g.phoenixT > 0 ? 7.5 : 6.2) * (0.92 + 0.08 * SIZE);
        { const pz = me.ride ? Math.min(me.z || 0, 8) * 0.7 : 0; put(me.x, me.y - 0.3 - pz, pr, 1); put(me.x, me.y - 0.3 - pz, 3, 0.6); }   /* v488 WC: (pz) its light goes up with a pet riding high (20zzk3d) */
        for (const t of M.lights) { if (Math.abs(t.x - cam.x) > 14 || Math.abs(t.y - cam.y) > 18) continue; const f = 0.9 + 0.1 * Math.sin(g.t * 11 + t.ph); put(t.x, t.y + (t.kind === 'torch' ? 0.4 : -0.3), t.r * f, 0.85); }
        for (const l of lights) put(l.x, l.y, l.r, clamp(l.life / l.max, 0, 1));
        if (g.hdLit) for (const l of g.hdLit) if (l.a > 0) put(l.x, l.y, l.r, l.a);   /* v639 HD: what glows by itself and moves (the reef lanterns, 31b5b): { x, y, r, a }, kept by its owner */
        // (green fireflies light the night sand about them)
        for (const p of amb) if (p.kind === 'greenflies') { const a = clamp(Math.min(p.life, p.max - p.life) / 0.8, 0, 1) * (0.55 + 0.45 * Math.sin(g.t * 2.6 + p.ph)); if (a > 0.08) put(p.x, p.y, 1.7, 0.55 * a); }
        for (const s2 of shrines) if (!s2.used && Math.abs(s2.x - cam.x) < 14 && Math.abs(s2.y - cam.y) < 18) put(s2.x, s2.y - 1, 2.6, 0.7);
        if (g.boss && !g.boss.dead) put(g.boss.x, g.boss.y, 3.2, 0.7);
        // an Anima is a creature of the heavens: its own light keeps the whole of it out of the dark
        if (AN && AN.S && AN.S.list) for (const a of AN.S.list) if (a.alpha > 0.05 && !(a.delay > 0)) { const k = a.st === 'awaken' ? 3 : a.k, R = ANIMA_SIZE[k] * (a.id === 'ophiuchus' ? OPH_BIG * 1.9 : 1.2); put(a.x, a.y - R * 0.35, R, 0.8 * a.alpha); }
        for (const m of mons) if (!m.dead && m.laser && m.laser.st === 'fire') put(m.x + Math.cos(m.la) * 3, m.y + Math.sin(m.la) * 3, 4, 0.8);
        for (const s2 of stones) if (!s2.got && Math.abs(s2.x - cam.x) < 14 && Math.abs(s2.y - cam.y) < 18) put(s2.x, s2.y - 0.3, 2.2, 0.6);
        for (const t2 of traps) if (t2.kind === 'fence' && t2.on === 1 && Math.abs(t2.x - cam.x) < 14 && Math.abs(t2.y - cam.y) < 18) put((t2.x + t2.x1) / 2, (t2.y + t2.y1) / 2, 3, 0.5);
        lx.globalAlpha = 1; lx.globalCompositeOperation = 'source-over';
      }
      // fog over what hasn't been explored yet (only the part on screen)
      if (RL) lx.setTransform(1, 0, 0, 1, ox * k3, oy * k3);
      if (!SKIP.fog) {
        let bx0 = fx0, bx1 = fx1, by0 = fy0, by1 = fy1;
        if (bx1 >= 0) {
          fogSync();
          { const fm = FOGS > 1 ? 2 : 1; bx0 = Math.max(0, bx0 - fm); by0 = Math.max(0, by0 - fm); bx1 = Math.min(MW - 1, bx1 + fm); by1 = Math.min(MH - 1, by1 + fm); }   // v467 CF
          lx.imageSmoothingEnabled = true; lx.globalAlpha = (PB.out && !(F.dark > 0.3) ? 0.94 : 1) * SKL;
          lx.drawImage(fogC, bx0 * FOGS, by0 * FOGS, (bx1 - bx0 + 1) * FOGS, (by1 - by0 + 1) * FOGS, sx(bx0) * k3, sy(by0) * k3, (bx1 - bx0 + 1) * T * k3, (by1 - by0 + 1) * T * k3); fogEdge(lx, k3, bx0, by0, bx1, by1, T, W, H);
          lx.globalAlpha = 1;
        }
      }
      // (the land's colour grade and the vignette: a picture at the layer's own resolution, laid down as a plain copy)
      lx.setTransform(1, 0, 0, 1, 0, 0); const sw3 = RL ? Math.ceil(W * dpr / 2) : cw, sh3 = RL ? Math.ceil(H * dpr / 2) : ch;
      if (RL) { lx.translate(cw / 2, ch / 2); lx.rotate(g.roll.a); lx.translate(-sw3 / 2, -sh3 / 2); }   // (R13 Love city: upright on the screen)
      if (!SKIP.overlay) { vig = screenPic(vig, sw3, sh3, F.fiend ? vigPaint : vigPaintD); lx.drawImage(vig, 0, 0); }
      if (hurtA > 0) { redHalf = screenPic(redHalf, sw3, sh3, edgeGlow(255, 40, 70)); lx.globalAlpha = Math.min(1, hurtA); lx.drawImage(redHalf, 0, 0); lx.globalAlpha = 1; }
      lx.setTransform(1, 0, 0, 1, 0, 0);
      // the layer is all soft gradients, so on a sharp screen it is blown up to full size pixel for pixel, square by square
      // (each half-resolution pixel is a square of four, half a point across: a smoothed enlargement looks the same but
      // costs several times as much where the drawing is not done by the graphics chip)
      c.save(); if (dpr >= 1.5 && !RL) c.imageSmoothingEnabled = false; c.drawImage(lc, -ox, -oy, LW, LH); c.restore();
    }
    // the HUD's parts that look the same frame after frame (a button's face, the stick, the glows round them), kept as
    // pictures at the screen's resolution and laid down at whole pixels: a gradient disc, a glyph or an enlarged glow costs
    // far more to paint than to copy
    const HUD_PICS = new Map();
    function hudPic(key, w, h, paint) {
      const k = arc.dpr || 1, kk = key + '@' + k; let p = HUD_PICS.get(kk);
      if (p) return p;
      const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w * k)); cv.height = Math.max(1, Math.ceil(h * k));
      const x = cv.getContext('2d'); x.scale(k, k); paint(x, cv.width / k, cv.height / k);
      p = { cv, w: cv.width / k, h: cv.height / k }; HUD_PICS.set(kk, p);
      if (HUD_PICS.size > 96) HUD_PICS.delete(HUD_PICS.keys().next().value);
      return p;
    }
    // a kept picture laid down with its centre at x, y, its pixels on the screen's
    function blitC(c, p, x, y) {
      const M = c.getTransform(), k = M.a;
      if (M.b || M.c || k !== M.d || !(k >= 1.5)) { c.drawImage(p.cv, x - p.w / 2, y - p.h / 2, p.w, p.h); return; }
      c.drawImage(p.cv, (Math.round((x - p.w / 2) * k + M.e) - M.e) / k, (Math.round((y - p.h / 2) * k + M.f) - M.f) / k, p.w, p.h);
    }
    // a glow (or a shockwave's ring) of a given size, kept: sizes that pulse are kept a twentieth of the button apart
    const glowPic = (sprite, col, s) => hudPic('glow|' + sprite.name + '|' + col + '|' + s, s * 2, s * 2, (x, w) => x.drawImage(sprite(col), 0, 0, w, w));
    function drawHUD(c) {
      const W = api.W, H = api.H, HPF = g.prof && g.profHud ? profPieces(c) : null;
      const x0 = 10, y0 = 10, bw = Math.min(150, W * 0.4);
      GLASS_HUD.player(c, { x: 4, y: 4, sprites: arc.sprites, el: E8[party[cur].el] ? party[cur].el : 'dark', col: E8[party[cur].el].color, name: P.hero ? HERO.lookName() : P.name || '', lv: P.dlv || 1, xp: (P.dxp || 0) / Math.max(1, dunXpNeed(P.dlv || 1)), hp: me.hp, hpMax: ST.hp, trail: g.hpShow, guard: g.guardHP / ST.hp, mp: me.mp, mpMax: ST.mp, t: g.t, still: !!reduceMotion || jLow() });   /* v709 GH */
      drawParty(c); if (PFX) PFX.hud(c, { still: !!reduceMotion || jLow() }); /* v723 */ /* (v568 WP: the weapon's combo pips are gone: the user found them unneeded) */ if (ELEM) ELEM.draw(c, 'hud'); /* (an elemental move's marks on the party strip: Light's Salvation) */ if (HPF) HPF('hud:top');
      if (teamOk()) GLASS_HUD.team(c, btnTeam());
      // power-ups from shrines and perfect dodges
      let bxx = x0 - 2; const py0 = party.length > 1 ? 42 : 0;
      const chip = (col, label, t, max) => { GLASS_HUD.tag(c, bxx, y0 + 53 + py0, { label, col, f: t / max }); bxx += 66; };
      for (const b of SHRINE_KEYS) if (g.buff[b] > 0) chip(SHRINES[b].color, SHRINES[b].name.toUpperCase(), g.buff[b], SHRINES[b].t);
      if (g.counterT > 0) chip('#FFE37A', 'COUNTER', g.counterT, 2.6);
      if (g.bloodT > 0) chip('#FF4D6D', 'BLOOD MOON', g.bloodT, 12);
      if (g.zephyr && g.zephyr.t > 0) { chip('#73E8B6', 'ZEPHYR', g.zephyr.t, g.zephyr.dur);   /* (Wind's Zephyr's Blessing, 20k3j: its time, and a dot per Windguard charge left) */
        for (let i = 0; i < (g.zephyr.ch || 0); i++) { c.fillStyle = '#E7FFF6'; c.beginPath(); c.arc(bxx - 66 + 52 - i * 7, y0 + 59.5 + py0, 2.4, 0, 6.283); c.fill(); } }
      // power stones carried this floor
      { let px = x0 - 2, py = y0 + (bxx > x0 - 2 ? 76 : 52) + py0; const keys = Object.keys(g.pw); for (const k2 of keys) { const P = POWERS[k2]; if (px + 24 > W - 110) { px = x0 - 2; py += 26; } SLEEK.chip(c, px, py, 22, P.color, P.glyph, g.pw[k2]); /* v483 UB: a kept glass chip (SLEEK, 20b4) */ px += 25; } }
      if (HPF) HPF('hud:chips');
      // minimap
      const mm = Math.min(88, W * 0.24), cell = mm / 26, mx0 = W - mm - 10, my0 = 10, cxm = Math.floor(me.x), cym = Math.floor(me.y);
      GLASS_HUD.pane(c, mx0 - 4, my0 - 4, mm + 8, mm + 8, 14);
      c.save(); c.beginPath(); GFX.rr(c, mx0, my0, mm, mm, 11); c.clip();
      // the explored ground: one picture of the whole floor, a cell a tile, added to as tiles are explored; the window round
      // the pet is cut out of it
      const afMini = FR ? !!(FR.mini && FR.mini(c, { x0: mx0, y0: my0, mm, cell, cx: cxm, cy: cym, W, H })) : null;   /* AF H2: the forest draws its own window (30j), from AF_TERRAIN: true, and the marks below are its own too */
      if (afMini === null) { const k = arc.dpr || 1, cpx = cell * k;
        const tile = i => { const t = G[i]; if (!T_WALK[t]) return; const tx = i % MW, ty = (i - tx) / MW, X0 = Math.round(tx * cpx), Y0 = Math.round(ty * cpx); miniMap.x.fillStyle = t === T_BRIDGE ? 'rgba(232,180,120,.6)' : 'rgba(200,190,240,.45)'; miniMap.x.fillRect(X0, Y0, Math.round((tx + 1) * cpx) - X0, Math.round((ty + 1) * cpx) - Y0); };
        if (!miniMap || miniMap.cpx !== cpx || miniNew.full) {
          const cv = (miniMap && miniMap.cv) || document.createElement('canvas'); cv.width = Math.ceil(MW * cpx); cv.height = Math.ceil(MH * cpx);
          miniMap = { cv, x: cv.getContext('2d'), cpx }; miniNew.length = 0; miniNew.full = false;
          for (let i = 0; i < MW * MH; i++) if (explored[i]) tile(i);
        } else if (miniNew.length) { for (const i of miniNew) tile(i); miniNew.length = 0; }
        // the window, clipped to the picture (a window reaching past the floor's edge shows nothing there)
        const sc = mm / (26 * cpx); let sx0 = (cxm - 13) * cpx, sy0 = (cym - 13) * cpx, sw = 26 * cpx, sh = 26 * cpx, dx = mx0, dy = my0;
        if (sx0 < 0) { dx -= sx0 * sc; sw += sx0; sx0 = 0; } if (sy0 < 0) { dy -= sy0 * sc; sh += sy0; sy0 = 0; }
        sw = Math.min(sw, miniMap.cv.width - sx0); sh = Math.min(sh, miniMap.cv.height - sy0);
        if (sw > 0 && sh > 0) c.drawImage(miniMap.cv, sx0, sy0, sw, sh, dx, dy, sw * sc, sh * sc);
        { const rm2 = RIFT && RIFT.self && RIFT.self.mod; if (rm2 && rm2.mini) try { rm2.mini(c, { x0: mx0, y0: my0, mm, cell, cx: cxm, cy: cym, cpx }); } catch (e) {} } }   /* v488 WC: a stage's own marks on the map (Rift 12's islands and their zip lines / launchers, 20zzk3d) */
      const left = afMini ? [] : mons.filter(m => !m.dead);
      for (const s of shrines) if (!s.used && isExp(s.x, s.y)) { c.fillStyle = SHRINES[s.kind].color; c.beginPath(); c.arc(mx0 + (s.x - cxm + 13) * cell, my0 + (s.y - cym + 13) * cell, 3, 0, 6.283); c.fill(); }
      // the monsters within the map's window, a path for each kind of dot
      { const dots = new Map(), small = left.length <= 6;
        for (const m of left) { if (Math.abs(m.x - cxm) > 14 || Math.abs(m.y - cym) > 14) continue; const col = m.boss ? '#FF5C5C' : m.type === 'gremlin' ? '#9BD15E' : m.elite ? '#FFD447' : '#FF7A8A', r = m.boss ? 4 : m.type === 'gremlin' ? 3.4 : small ? 2.6 : 1.8, key = col + r;
          let d = dots.get(key); if (!d) dots.set(key, d = { col, r, pts: [] }); d.pts.push(mx0 + (m.x - cxm + 13) * cell, my0 + (m.y - cym + 13) * cell); }
        dots.forEach(d => { c.fillStyle = d.col; c.beginPath(); for (let i = 0; i < d.pts.length; i += 2) { c.moveTo(d.pts[i] + d.r, d.pts[i + 1]); c.arc(d.pts[i], d.pts[i + 1], d.r, 0, 6.283); } c.fill(); }); }
      if (RIFT && !FR) { const marks = []; if (RIFT.exit) marks.push([RIFT.exit.x, RIFT.exit.y, RIFT.done ? '#8FE0A6' : 'rgba(143,224,166,.45)', true]); const h = RIFT.hintObj && RIFT.hintObj(); if (h) marks.push([h.x, h.y, '#FFE37A', false]);
        marks.forEach(([wx, wy, col, door]) => { let px = (wx - cxm + 13) * cell, py = (wy - cym + 13) * cell; const edge = px < 4 || py < 4 || px > mm - 4 || py > mm - 4; px = Math.max(5, Math.min(mm - 5, px)); py = Math.max(5, Math.min(mm - 5, py)); c.save(); c.translate(mx0 + px, my0 + py); c.fillStyle = col; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1; if (door) { GFX.rr(c, -4, -5, 8, 10, 2); c.fill(); c.stroke(); } else { c.rotate(g.t * 3); c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? 2 : 5; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); c.stroke(); } if (edge) { c.globalAlpha = 0.5 + 0.5 * Math.sin(g.t * 8); c.beginPath(); c.arc(0, 0, 7, 0, 6.283); c.strokeStyle = col; c.lineWidth = 1.5; c.stroke(); } c.restore(); }); }
      for (const s2 of stones) if (!s2.got && isExp(s2.x, s2.y)) { c.fillStyle = POWERS[s2.kind].color; c.beginPath(); c.arc(mx0 + (s2.x - cxm + 13) * cell, my0 + (s2.y - cym + 13) * cell, 2.6, 0, 6.283); c.fill(); }
      if (!afMini) { c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(mx0 + 13 * cell + (me.x - cxm) * cell, my0 + 13 * cell + (me.y - cym) * cell, 3, 0, 6.283); c.fill(); }
      c.restore(); if (HPF) HPF('hud:map');
      /* v526 OB: the objectives, summed up under the minimap. The user (2026-12-15): "Summarize and put every stage/level's
         objectives in the corner right, just under the map, for example if player have to destroy the 3 crystals put it here
         and track their progress." The floor's goal line (the one the top bar cuts short) split at its dots into rows, each a
         counted row with its bar ("12 of 40 left", a foe's health "88%"), a done row ticked; then any rows of the stage's own
         (mod.objectives / its extra's: a list of { t, p 0..1, col, done } or strings). Laid out once per change of the text */
      { const rm3 = RIFT && RIFT.self && RIFT.self.mod; let extra = [];
        try { const f = rm3 && (rm3.objectives || (rm3.xm && rm3.xm.objectives)); if (f) extra = (rm3.objectives ? rm3.objectives() : rm3.xm.objectives()) || []; } catch (e) { extra = []; }
        const rows0 = String(hudGoal || '').split(' · ').map(t => t.trim()).filter(t => t && t !== 'go on').slice(0, 4).map(t => ({ t })).concat(extra.slice(0, 3).map(r => typeof r === 'string' ? { t: r } : r));
        if (rows0.length) {
          /* v527 OB2: the user (2026-12-15): "The boxes are info are too big and intrusive, I think it need to be the same lenght as
             the map and about halve the size." So the panel is the map's own width, its words cut to a few each ("Monsters 0/64",
             "Beat Howl", "Island clear"), small type, one thin bar a row */
          const pw = mm + 8, px1 = mx0 + mm + 4, px0 = px1 - pw, py0 = my0 + mm + 8, fam = arcFont, FS = 8.5, LH = 10, key = W + '|' + rows0.map(r => r.t + '|' + (r.p == null ? '' : Math.round(r.p * 40)) + (r.done ? 1 : 0) + (r.col || '')).join('~');
          if (!objC || objC.key !== key) { c.save(); c.font = `700 ${FS}px ${fam}`; const tw = pw - 19, rows = [];
            const cap = t => t ? t[0].toUpperCase() + t.slice(1) : t;
            const short = t => { let x = String(t).trim(), m;
              if ((m = /^(\d+) of (\d+) (?:left|monsters? left|of the [a-z ]+ left)$/i.exec(x))) return `Monsters ${+m[2] - +m[1]}/${m[2]}`;
              if ((m = /^(.+?):\s*(\d+)\s*(?:of|\/)\s*(\d+)(.*)$/.exec(x))) { const w = m[1].trim().split(' ').pop(); return `${cap(w)} ${m[2]}/${m[3]}${m[4]}`; }
              if ((m = /^Defeat (.+?)(?: the .+)?$/.exec(x))) return `Beat ${m[1]}`;
              if ((m = /^(?:this|the) (.+?) is (clear|open|done)$/i.exec(x))) return `${cap(m[1])} ${m[2]}`;
              x = x.replace(/(\d+)\s+of\s+(\d+)/g, '$1/$2').replace(/^(?:the|this)\s+/i, ''); return cap(x); };
            for (const r of rows0) { let p = r.p, done = !!r.done, col = r.col || '#FFE9A0'; const mN = /(\d+)\s*(?:of|\/)\s*(\d+)/.exec(r.t), mP = /(\d+)%/.exec(r.t);
              if (p == null && mN) { const a = +mN[1], b = Math.max(1, +mN[2]); p = /left|remain/i.test(r.t) ? 1 - a / b : a / b; if (/left|remain/i.test(r.t) && a === 0) done = true; }
              else if (p == null && mP) { p = 1 - Math.min(100, +mP[1]) / 100; col = r.col || '#FF8A8A'; }
              if (!done && /clear|open|done|solved|complete|!$/i.test(r.t) && !/not|until|to open|find/i.test(r.t)) done = true;
              let tx = r.t; const mB = /^(.+?) (\d+)%$/.exec(tx); if (mB && !r.p) tx = `Defeat ${mB[1]}`; tx = short(tx);
              const words = tx.split(' '), lines = []; let ln = ''; for (const w2 of words) { const t2 = ln ? ln + ' ' + w2 : w2; if (c.measureText(t2).width > tw && ln) { lines.push(ln); ln = w2; } else ln = t2; } if (ln) lines.push(ln);
              if (lines.length > 2) { lines.length = 2; lines[1] += '…'; }
              rows.push({ lines, p: p == null ? null : Math.max(0, Math.min(1, p)), done, col }); }
            let h = 13; for (const r of rows) h += r.lines.length * LH + (r.p != null ? 5 : 0) + 3; c.restore(); objC = { key, rows, h: h + 2 }; }
          const ph = objC.h; c.save(); GLASS_HUD.pane(c, px0, py0, pw, ph, 11);
          c.font = `800 6.5px ${fam}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = 'rgba(214,204,255,.85)'; c.fillText('OBJECTIVES', px0 + 7, py0 + 10);
          let yy = py0 + 13; c.font = `700 ${FS}px ${fam}`;
          for (const r of objC.rows) { const bx = px0 + 6, done = r.done;
            if (done) { c.strokeStyle = '#8FE0A6'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(bx, yy + 4.5); c.lineTo(bx + 2.2, yy + 6.8); c.lineTo(bx + 6, yy + 1.5); c.stroke(); }
            else { c.fillStyle = r.col; c.beginPath(); c.arc(bx + 3, yy + 4.2, 2, 0, 6.283); c.fill(); }
            c.fillStyle = done ? 'rgba(200,240,210,.85)' : '#FFFFFF'; r.lines.forEach((t, i) => c.fillText(t, bx + 9, yy + 7.5 + i * LH)); yy += r.lines.length * LH;
            if (r.p != null) { const bw = pw - 21; c.fillStyle = 'rgba(255,255,255,.14)'; GFX.rr(c, bx + 9, yy, bw, 3, 1.5); c.fill(); if (r.p > 0) { c.fillStyle = done ? '#8FE0A6' : r.col; GFX.rr(c, bx + 9, yy, Math.max(3, bw * r.p), 3, 1.5); c.fill(); } yy += 5; }
            yy += 3; }
          c.restore(); HUD_OBJ.x = px0; HUD_OBJ.y = py0; HUD_OBJ.w = pw; HUD_OBJ.h = ph; HUD_OBJ.W = W; HUD_OBJ.H = H; HUD_OBJ.on = true; HUD_OBJ.t = typeof performance !== 'undefined' ? performance.now() : 0;
        } else HUD_OBJ.on = false; }
      const bossUp = g.boss && !g.boss.dead, sleeping = bossUp && g.boss.act === 'sleep';
      if (!(AN && AN.skyLit && AN.skyLit() > 0.25) /* v665: (not across an Anima's heavens) */ && (!bossUp || sleeping) && left.length && (sleeping || left.length <= 8) && !left.some(m => !m.boss && Math.abs(sx(m.x) - W / 2) < W / 2 && Math.abs(sy(m.y) - H / 2) < H / 2)) {
        const t = sleeping ? g.boss : g.gremlin && !g.gremlin.dead ? g.gremlin : nearestMon(me.x, me.y, 99); if (t) { const a = Math.atan2(t.y - me.y, t.x - me.x), rr = Math.min(W, H) * 0.36; c.save(); c.translate(W / 2 + Math.cos(a) * rr, H / 2 + Math.sin(a) * rr); c.rotate(a); c.globalAlpha = 0.65 + 0.3 * Math.sin(g.t * 6); c.fillStyle = t.boss ? '#FF5C5C' : t.type === 'gremlin' ? '#9BD15E' : '#FF7A8A'; c.beginPath(); c.moveTo(14, 0); c.lineTo(-8, -10); c.lineTo(-3, 0); c.lineTo(-8, 10); c.closePath(); c.fill(); c.restore(); c.globalAlpha = 1; }
      }
      if (FD) FD.drawHud(c, W);
      // (the bar follows the floor's boss once it is up; before that, a mini boss that has noticed the pet: a rift dungeon's
      // Rift-touched Cocopet, a key keeper, a roamer; the nearest of them. Brutes are monsters and have none)
      let BB = bossUp && !sleeping && g.bossIntro <= 2.2 ? g.boss : null;
      if (!BB && !bossUp) { let bd = 15; for (const m of mons) if (m.lesser && !m.brute && !m.dead && m.aggro) { const d = hyp(m.x - me.x, m.y - me.y); if (d < bd) { bd = d; BB = m; } } }
      if (BB) g.stripT = g.t;   /* v649: (the notices stand under it) */
      if (BB && BB.ownBar && !FD) { try { BB.ownBar(c, W); } catch (e) { /* (its own bar failed: none this frame) */ } }   /* v420 CB: a boss that draws its own stacked bars (Abaddon, 20o2) */
      else if (BB && !FD) {
        // the finale boss (or a mini boss): one slim strip under the pet HUD
        const bw2 = Math.min(140, W * 0.36), BP = hudBarPos(W, bw2), bx0 = BP.x, by = BP.y, yb = by + 7, bh = 5;
        c.save(); c.globalAlpha = 0.92;
        c.font = `900 8.5px ${arcFont}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineJoin = 'round';
        let label = BB.bname.toUpperCase() + (BB.phase === 3 ? ' · FRENZY' : BB.phase === 2 ? ' · ENRAGED' : ''); while (label.length > 6 && c.measureText(label).width > bw2 - 34) label = label.slice(0, -2) + '…'; c.strokeText(label, bx0, by); c.fillStyle = '#FFFFFF'; c.fillText(label, bx0, by);
        c.fillStyle = 'rgba(0,0,0,.55)'; GFX.rr(c, bx0 - 1, yb - 1, bw2 + 2, bh + 2, 4); c.fill();
        const f2 = clamp(BB.hp / BB.maxhp, 0, 1); if (BB._show == null) BB._show = f2; BB._show += (f2 - BB._show) * 0.04;
        if (BB._show > f2) { c.fillStyle = 'rgba(255,255,255,.7)'; GFX.rr(c, bx0, yb, Math.max(6, bw2 * BB._show), bh, 3); c.fill(); }
        const gr = c.createLinearGradient(bx0, 0, bx0 + bw2, 0); gr.addColorStop(0, '#FF5C5C'); gr.addColorStop(1, BB.glow || '#FFE37A'); c.fillStyle = gr; if (f2 > 0) { GFX.rr(c, bx0, yb, Math.max(6, bw2 * f2), bh, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; GFX.rr(c, bx0, yb, Math.max(6, bw2 * f2), bh * 0.4, 2); c.fill(); }
        c.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 1; i < 3; i++) c.fillRect(bx0 + bw2 * i / 3, yb + 1, 1.5, bh - 2);
        c.font = `900 9px ${arcFont}`; c.textAlign = 'right'; const pct = `${Math.ceil(f2 * 100)}%`; c.strokeText(pct, bx0 + bw2, by); c.fillStyle = '#FFFFFF'; c.fillText(pct, bx0 + bw2, by);
        c.restore();
      }
      if (g.combo >= 3) { const s = 1 + Math.max(0, g.comboT - 2.3) * 1.2; c.save(); c.translate(W - 16, H * 0.36); c.scale(s, s); GFX.text(c, `${g.combo}`, 0, 0, 30, '#FF9BD2', 'right'); GFX.textS(c, 'COMBO', 0, 22, 12, '#FFFFFF', 'right'); c.restore(); }
      if (HPF) HPF('hud:boss');
      // buttons: Ult, Strong and Dodge (a rift stage may ask for its own single button instead: the Seedling March's Super Shot)
      const RH = RIFT && RIFT.hud ? RIFT.hud() : null;
      if (RH) { const b = btnU(), ready = RH.cd <= 0.01;   /* v483 UB: the sleek GPU-drawn widget (SLEEK, 20b4) */
        SLEEK.btn(c, b, { slot: 'rh', col: RH.col, ready, cd: RH.cd, cdMax: RH.max, glyph: 'star', pulse: true });
        SLEEK.label(c, [[RH.label, '#CFFFE8']], b.x, b.y + b.r + 9); }
      else {
      const sB = btnS(), uB = btnU(), dB = btnD();
      const drawBtn = (b, ab, cd, cdMax, ready, isUlt, num) => {
        /* v483 UB: a sleek GPU-drawn widget (SLEEK, 20b4): glass, the element's rim, the cooldown's sweep; the Ult breathes when ready */
        const E = EL(ab.el), can = me.mp >= ab.cost;
        SLEEK.btn(c, b, { slot: isUlt ? 'u' : 's' + (num || 1), col: E.color, ready, can, tier: !!ab.tier, cd, cdMax, glyph: ab.glyph, pulse: isUlt });
        const nm = isUlt ? (ab.tier ? 'ULT+' : 'ULT') : num ? `S${num}${ab.tier ? '+' : ''}` : `STRONG${ab.tier ? '+' : ''}`;
        const lb = isUlt && limitHas() ? 6 : 0; SLEEK.label(c, [[nm, '#F2EEFF'], [' · ', 'rgba(255,255,255,.45)'], [`${ab.cost}${isUlt || !num ? ' MP' : ''}`, can ? '#8FC2FF' : '#FF8FA3']], b.x, b.y + b.r + 9 + lb);
      };
      if (vehOn() && VEH.drawBtns) VEH.drawBtns(c, { B: vehBtns(), blitC, hudPic, glowPic, touchUI });   /* (Sports Car: Shooting Star, Love Sensation, the Supernova meter, Drift) */
      else {
      if (g.trialLock) { btnSs().concat([uB]).forEach((b, i) => SLEEK.btn(c, b, { slot: 'lk' + i, col: '#BFE6FF', ready: false, glyph: 'lock', dim: 0.6 })); }   /* v391 B2: locked in a move-and-roll trial (v483 UB: sleek, a lock glyph) */
      else {
      btnSs().forEach((b, i) => { const ab = KIT[b.k], cd = g[CDK[b.k]]; drawBtn(b, ab, cd, ab.cd, me.mp >= ab.cost && cd <= 0, false, SSL.length > 1 ? i + 1 : 0); });
      if (limitReady()) drawLimitBtn(c, uB); else drawBtn(uB, KIT.ult, g.cdU, KIT.ult.cd, me.mp >= KIT.ult.cost && g.cdU <= 0, true); drawLimit(c, uB); }
      const DVN = diveOK() ? 1 : comboOK() ? g.dvc.step + 1 : 0;   /* v527 DC: DIVE BOMB, then DOUBLE SPIN, then FINAL SMASH; v693: then SLIDE, SLIDE BACK, SKYBREAKER */
      if (DVN) { const col = EL(AB.el).color, now = g.t, rm = !!reduceMotion, low = jLow();   /* v526 DB: up in a double jump the button is the DIVE BOMB, lit in the pet's element */
        if (DBS.on !== DVN) { DBS.on = DVN; DBS.t0 = now; } const tIn = now - DBS.t0, sc = !rm && tIn < 0.3 ? 1 + 0.24 * Math.sin(tIn / 0.3 * Math.PI) : 1;
        c.save(); const br = rm || low ? 0.8 : 0.62 + 0.38 * Math.sin(now * 6), s = dB.r * 2.7 * sc; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.62 * br; blitSized(c, glowSprite(col), dB.x - s, dB.y - s, s * 2, s * 2);
        if (!rm && !low) for (let i = 0; i < 3; i++) { const a = -now * 3.6 + i * 2.094, rr = dB.r * sc + 6, ss = 5.5; c.globalAlpha = 0.9; blitSized(c, glowSprite('#FFFFFF'), dB.x + Math.cos(a) * rr - ss, dB.y + Math.sin(a) * rr - ss, ss * 2, ss * 2); }
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; if (sc !== 1) { c.translate(dB.x, dB.y); c.scale(sc, sc); c.translate(-dB.x, -dB.y); }
        SLEEK.btn(c, dB, { slot: 'dv' + DVN, col, ready: true, cd: 0, cdMax: 1, glyph: DVN === 1 ? 'dive' : DVN === 3 || DVN === 6 ? 'smash' : 'dodge', noText: true, pulse: true }); c.restore();
        SLEEK.label(c, [[['', 'DIVE BOMB', 'DOUBLE SPIN', 'FINAL SMASH', 'SLIDE', 'SLIDE BACK', 'SKYBREAKER'][DVN], col]], dB.x, dB.y + dB.r + 9, { size: 10.5, weight: 800 }); }
      else { DBS.on = 0; const ready = g.dodgeCd <= 0 && !me.dodge;   /* v483 UB: sleek, GPU-drawn (SLEEK, 20b4) */
        SLEEK.btn(c, dB, { slot: 'd', col: '#7FD3F2', ready, cd: g.dodgeCd, cdMax: 0.85 * (g.dodgeK || 1), glyph: 'dodge', noText: true });
        SLEEK.label(c, [['DODGE', '#D8F3FF']], dB.x, dB.y + dB.r + 9); }
      }
      drawJumpBtn(c);   /* v490 JB: Jump above Dodge (or a device's SUPER JUMP / ZIP / ZOOM) */
      if (party.length > 1 && !g.trialLock) { const b = btnSw(), nxt = party[(cur + [1, 2, 3].find(k => !party[(cur + k) % party.length].down && (cur + k) % party.length !== cur) || 0) % party.length], EE = E8[nxt.el], ready = g.swapCd <= 0; c.save();
        /* v483 UB: the switch as a sleek GPU-drawn widget (SLEEK, 20b4): the next pet's element on the rim, the turning arrow kept with it, the next pet's portrait over it */
        SLEEK.btn(c, b, { slot: 'sw', col: EE.color, ready, cd: g.swapCd, cdMax: 1.1, noText: true, glyph: 'swap', glyphFn: (x, cx, cy) => { const R = b.r + 5, a1 = -0.9, hx = cx + Math.cos(a1) * R, hy = cy + Math.sin(a1) * R; x.save(); x.strokeStyle = '#FFFFFF'; x.lineWidth = 2.2; x.lineCap = 'round'; x.lineJoin = 'round'; x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 3; x.beginPath(); x.arc(cx, cy, R, -2.35, a1); x.stroke(); x.beginPath(); x.moveTo(hx - 5, hy - 1); x.lineTo(hx + 1, hy); x.lineTo(hx - 1, hy - 6); x.stroke(); x.restore(); } });
        const s0 = arc.sprites; arc.sprites = nxt.sprites; c.globalAlpha = ready ? 1 : 0.5; api.pet(c, b.x, b.y + b.r * 0.55, b.r * 1.15, { icon: 1 }); arc.sprites = s0; c.globalAlpha = 1;
        SLEEK.label(c, [['SWITCH', '#FFFFFF']], b.x, b.y + b.r + 10); c.restore(); }
      if (jobRow()) { const C = jobRow(), b = btnJob(), k = C.next(), here = C.ready(k), ready = here && C.lock <= 0 && !me.jobc, im = HERO.faceImg(k), col = HERO.DEF[k].col.main; c.save();   /* v723: the next job's face in its own light, as SWITCH shows the next pet */
        if (ready) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = reduceMotion || jLow() ? 0.34 : 0.32 + 0.12 * Math.sin(g.t * 2.6); const s = b.r * 1.9; blitSized(c, glowSprite(col), b.x - s, b.y - s, s * 2, s * 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
        SLEEK.btn(c, b, { slot: 'job', col, ready, cd: here ? Math.max(C.lock, 0) : 0, cdMax: 1.5, noText: true, dim: here ? 1 : 0.5 }); if (im) { c.globalAlpha = ready ? 1 : here ? 0.6 : 0.3; c.beginPath(); c.arc(b.x, b.y - 0.5, b.r - 3.5, 0, 6.2832); c.clip(); const s = (b.r - 3.5) * 2; c.drawImage(im, b.x - s / 2, b.y - 0.5 - s / 2, s, s); }
        c.restore(); SLEEK.label(c, [['JOB', '#FFFFFF']], b.x, b.y + b.r + 9, {}); }
      if (party.length > 1 && !g.trialLock) {} else if (!vehOn() && !g.trialLock) { const nx = W - 218, ny = HB() - 10,   /* v595: where the switch always stands */ E = EL(KIT.normal.el), ready = g.normalT <= 0.01; c.globalAlpha = 0.9;   /* (no tap-attack hint while driving: there are none) */
        SLEEK.btn(c, { x: nx, y: ny, r: 13 }, { slot: 'tap', col: E.color, ready, glyph: KIT.normal.glyph });   /* v483 UB: sleek, GPU-drawn (SLEEK, 20b4) */
        SLEEK.label(c, [[touchUI ? 'TAP' : 'F', '#FFFFFF']], nx, ny + 20, { size: 7.5 }); /* v490 JB: Space jumps now; F attacks */ c.globalAlpha = 1; }
      }
      if (HPF) HPF('hud:btns'); if (AN && PI.anima && !RH) AN.drawBtn(c); if (HPF) HPF('hud:anima');
      // the move stick, resting faintly on the left until a thumb picks it up
      if (touchUI && !me.dead && !g.won) {
        const on = stick.id != null, hm = stickHome(), bx = on ? stick.ox : hm.x, by = on ? stick.oy : hm.y, E = EL(KIT.normal.el);
        let kx = bx, ky = by; if (on) { const dx = stick.x - stick.ox, dy = stick.y - stick.oy, d = hyp(dx, dy), k = d > STICK_R ? STICK_R / d : 1; kx = bx + dx * k; ky = by + dy * k; }
        /* v483 UB: a minimal ring and a glowing thumb, GPU-drawn (SLEEK, 20b4); resting, it breathes until the first move (still with reduced motion) */
        SLEEK.stick(c, bx, by, STICK_R, kx, ky, on, E.color, on ? 1 : 0.62 + (g.movedOnce || reduceMotion ? 0 : 0.2 * Math.sin(g.t * 4)));
        if (!on) SLEEK.label(c, [['MOVE', '#DCE6FF']], bx, by + STICK_R + 10, { alpha: g.movedOnce ? 0.6 : 0.95 });
      }
      if (HPF) HPF('hud:stick'); if (HEROD && P.hero && !RH) HEROD.enc.hud(c);   /* v697 */
      if (nav.goal && !nav.mon && !me.dead) { const X = sx(nav.goal.x), Y = sy(nav.goal.y), k2 = 0.55 + 0.25 * Math.sin(g.t * 8), s = TS * (0.5 + 0.12 * Math.sin(g.t * 8)); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = k2; blitSized(c, shockSprite(EL(KIT.normal.el).color), X - s, Y - s * 0.5, s * 2, s); c.restore(); }
      if (!touchUI && g.t < 6 && !g.movedOnce) { c.globalAlpha = 0.35 + 0.2 * Math.sin(g.t * 4); c.beginPath(); c.arc(78, HB() - 52, 46, 0, 6.283); c.lineWidth = 2.5; c.strokeStyle = '#FFFFFF'; c.setLineDash([6, 6]); c.stroke(); c.setLineDash([]); c.globalAlpha = 0.8; c.font = `800 11px ${arcFont}`; c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.fillText(touchUI ? 'Drag to move' : 'Arrow keys', 78, H - 82); if (!touchUI) { c.font = `800 9px ${arcFont}`; c.fillText('or WASD · Shift dodges', 78, H - 68); } c.globalAlpha = 1; }
      // until you've tapped a few times: a pulsing finger over the nearest monster
      const tapT = g.taps < 4 && g.intro <= 0 && !me.dead && !g.won && F.k % ACT_LEN === 0 && !F.fiend && (ST.L || 1) < 5 ? nearestMon(me.x, me.y, 9) : null;   // (QA v386: not for a pet of level 5 or more, never on a fiend's stage, never over a boss)
      if (tapT && !tapT.boss && !tapT.fiend && !tapT.fobj) {   // (only with a monster to point at: never over an empty puzzle room; v388: never over the court's idols, which blows barely scratch)
        const t = tapT; const X = t ? sx(t.x) : W / 2 + 90, Y = t ? sy(t.y) - t.r * Tz() - 10 : H / 2 - 60, pulse = 0.5 + 0.5 * Math.sin(g.t * 5);
        c.save(); c.globalAlpha = 0.75 + 0.25 * pulse; c.strokeStyle = '#FFFFFF'; c.lineWidth = 3; c.beginPath(); c.arc(X, Y + 26, 18 + pulse * 10, 0, 6.283); c.stroke();
        c.translate(X, Y - pulse * 6); c.fillStyle = '#FFE3C2'; c.strokeStyle = GFX.line; c.lineWidth = 2.2;
        c.beginPath(); GFX.rr(c, -6, -2, 12, 30, 6); c.fill(); c.stroke(); c.beginPath(); GFX.rr(c, -15, 12, 30, 20, 9); c.fill(); c.stroke();
        c.restore();
        GFX.text(c, touchUI ? 'TAP enemies to attack!' : 'Click enemies to attack!', X, Y + 64, 13, '#FFFFFF'); GFX.text(c, touchUI ? 'Drag the stick on the left to move' : 'Arrow keys or WASD to move', X, Y + 82, 11, '#CFE2FF');
      }
      // the tap ripple
      if (g.tapFx > 0 && g.tapScreen) { const u = 1 - g.tapFx / 0.3; c.globalAlpha = 1 - u; c.strokeStyle = '#FFFFFF'; c.lineWidth = 3 - u * 2; c.beginPath(); c.arc(g.tapScreen[0], g.tapScreen[1], 8 + u * 26, 0, 6.283); c.stroke(); c.globalAlpha = 1; }
      // combo fever: the edges glow pink on a long streak
      if (g.combo >= 15) { const a = Math.min(0.35, (g.combo - 15) / 60 + 0.12) * (0.75 + 0.25 * Math.sin(g.t * 8)), dpr = arc.dpr; feverFull = screenPic(feverFull, Math.round(W * dpr), Math.round(H * dpr), edgeGlow(255, 155, 210, 0.35, 0.72)); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.globalAlpha = a; c.drawImage(feverFull, 0, 0); c.restore(); }
    }
    /* v642 HD: the opening card's line: what the stage says there (its own mod.card() or its spec's card / introSub), else its goal */
    function cardLine() { if (g.introSay) return g.introSay; if (!RIFT) return ''; try { const md = RIFT.self && RIFT.self.mod, R2 = RIFT_BY_ID[F.rift.id], SP = R2 && R2.stages && R2.stages[F.rift.stage], s = (md && md.card && md.card()) || (SP && (SP.card || SP.introSub)); if (s) return s; } catch (e) {} return RIFT.goal(); }
    function drawBanners(c) {
      /* v483 UB: (the user: "make it modern and sleek ... when it comes to really long banners all the text are in frame") every
         banner and the stage's opening card by SLEEK (20b4-sleek-ui.js): plates, typography, every line fitted to the screen's
         safe width; the timings and the queue (banner(), above) as they were */
      const W = api.W, H = api.H;
      const nw = Math.min(140, W * 0.36), NB = hudBarPos(W, nw);   /* v649: the notices stand small at the right, under the objectives and a boss's strip (20b4 notes) */
      const by = FD || (g.stripT != null && g.t - g.stripT < 0.4) ? 21 : -7; g.noteY = g.noteY == null || !banners.length ? by : g.noteY + (by - g.noteY) * 0.18;   /* (below the strip when one is up, else right under the objectives) */
      SLEEK.banners(c, banners, W, H, g.t, { at: { x: NB.x + nw + 4, y: NB.y + g.noteY }, card: g.intro > 0 || g.introK > 0, puzzle: !!(F.rift && F.rift.kind === 'puzzle') });
      if (g.intro > 0 || g.introK > 0) {
        const spec = F.forest ? (FR && FR.intro && FR.intro()) || null /* AF: the forest's own card, or none */ : F.rift ? { kicker: F.name.toUpperCase(), title: F.rift.name.toUpperCase(), subs: [[F.rift.kind === 'boss' ? `${F.bossName} waits ahead` : cardLine(), '#FFE9A0']], color: PB.accent }
          : { kicker: PB.name.toUpperCase(), title: `FLOOR ${F.n}`, subs: [M.sec && M.sec !== F.biome ? [`with parts of ${BIOMES[M.sec].name}${M.ter ? ' and ' + BIOMES[M.ter].name : ''}`, 'rgba(232,224,255,.92)'] : null, [F.boss ? `Finale: ${F.bossName} waits in the arena` : `Guardian: ${F.bossName}`, '#FFE9A0']].filter(Boolean), color: PB.accent };
        if (spec) SLEEK.intro(c, W, H, spec, Math.min(1, Math.max(g.intro, g.introK || 0) / 0.6));
      }
    }
    // (a test can time the frame's pieces: with g.prof set, each piece is flushed and its time added there)
    function profPieces(c) { const P = g.prof, fl = g.profNoFlush ? () => {} : () => c.getImageData(0, 0, 1, 1); fl(); let t0 = performance.now(); return k => { fl(); const t = performance.now(); P[k] = (P[k] || 0) + t - t0; t0 = t; }; }
    /* v665 LY (the user, of an Anima's attacks: "sometimes their attacks are behind environmental layers, fix that"): what stands in the land (props, trees, pots, shrines, doors) is seen through (0.26) while an Anima or
       what it lays on the floor is behind it, as it already is while the pet is, and gone while a staged ultimate's heavens cover the place. How large a thing is seen is measured once, from its own pictures as they are drawn */
    const VEIL = (() => { const M = new WeakMap(), K = new Map(); let now = 0, dt = 0;
      const spy = (c, o, e) => { const T = Tz(), B = o.b = [1e9, 1e9, -1e9, -1e9], ox = e.x === +e.x ? sx(e.x) : sx(0), oy = e.y === +e.y ? sy(e.y) : sy(0), f0 = c.drawImage; o.own = Object.prototype.hasOwnProperty.call(c, 'drawImage') ? f0 : null;
        c.drawImage = function (im, a, b, w, h, x, y, w2, h2) { try { if (c.globalAlpha > 0.3 && c.globalCompositeOperation === 'source-over') { const m = c.getTransform(), nine = x !== undefined, X0 = nine ? x : a, Y0 = nine ? y : b, W0 = nine ? w2 : w === undefined ? im.width : w, H0 = nine ? h2 : h === undefined ? im.height : h;
          for (let i = 0; i < 4; i++) { const px = X0 + (i & 1 ? W0 : 0), py = Y0 + (i & 2 ? H0 : 0), qx = ((m.a * px + m.c * py + m.e - snE) / snK - ox) / T, qy = ((m.b * px + m.d * py + m.f - snF) / snK - oy) / T; if (qx < B[0]) B[0] = qx; if (qy < B[1]) B[1] = qy; if (qx > B[2]) B[2] = qx; if (qy > B[3]) B[3] = qy; } } } catch (er) {} return arguments.length === 3 ? f0.call(c, im, a, b) : arguments.length === 5 ? f0.call(c, im, a, b, w, h) : f0.apply(c, arguments); }; };
      let rk = 0, sk = 0, va = 1; return { begin(LY) { dt = clamp(g.t - now, 0, 0.1) || (g.t === now ? 0.016 : 0); now = g.t; { const q = LY.ult > 0.02 ? 1 - Math.max(LY.all, 0.78 * LY.ult) : 1; va += (q - va) * Math.min(1, dt * 14); if (Math.abs(q - va) < 0.012) va = q; } /* v670: how strong a thing is that is seen for the first time: a camp's fire and tent in the forest are made anew each frame, and stood bright over an ultimate */ rk += ((LY.ult > 0.02 ? (me.inv > 0.35 || LY.solo > 0 ? Math.max(LY.all, LY.solo, 0.85 * LY.ult) : 0.5 * LY.ult /* v670: (Leviathan's leaves the pet open to blows: a trap on its rope is dark too, but can be read) */) : 0) - rk) * Math.min(1, dt * 9); sk += ((me.inv > 0.35 || LY.solo > 0 ? 1 : 0) - sk) * Math.min(1, dt * 6); }, safe: () => sk /* v667 OV: 1 while the pet cannot be hurt */, /* how far what hangs over the land (a trap on its rope) is gone: only as long as the pet cannot be hurt */ over: LY => (LY ? rk : 0),
        of(c, kind, e, LY, depth) { if (!e || typeof e !== 'object' || !(kind === 1 || kind === 2 || kind === 3 || kind === 7 || (kind === 11 && !e.hdOwn && !/trap/i.test(e.kind || '')))) return null;
          let o = M.get(e); if (!o) { const id = kind === 11 ? (e.x === +e.x ? `${e.kind || ''}|${e.x.toFixed(2)}|${(+e.y).toFixed(2)}` : e.y === undefined ? '~' + (+depth).toFixed(3) /* v670: (it says nothing of itself: known by its depth) */ : null) : null; /* (some parts make their things anew each frame) */ o = id && K.get(id); if (!o) { o = { a: va, b: null, spied: false }; if (id) { if (K.size > 500) K.clear(); K.set(id, o); } } M.set(e, o); }
          let to = 1; if (LY.ult > 0.02) to = 1 - Math.max(LY.all, 0.78 * LY.ult); else if (o.b) { const x = e.x === +e.x ? e.x : 0, y = e.y === +e.y ? e.y : 0, b = o.b; let h = b[3] - b[1]; if (h > 0.55) { const x0 = x + b[0] * 0.8, x1 = x + b[2] * 0.8, y0 = y + b[1] * 0.92, y1 = y + Math.min(b[3], 0.15); for (const q of LY.boxes) if (y > q[4] && x1 > q[0] && x0 < q[2] && y1 > q[1] && y0 < q[3]) { to = 0.26; break; } } }
          o.a += (to - o.a) * Math.min(1, dt * (LY.ult > 0.02 ? 14 : 9)); if (Math.abs(to - o.a) < 0.012) o.a = to; if (!o.spied) { o.spied = true; o.spy = true; spy(c, o, e); } return o; },
        end(c, e, o) { if (!o.spy) return; o.spy = false; if (o.own) c.drawImage = o.own; else delete c.drawImage; o.own = null; if (o.b[2] < o.b[0]) o.b = [-0.6, -1.4, 0.6, 0.1]; } }; })();
    /* v667 OV (the user: "make sure all anima's ult are overlaying the entire scene, everything behind it is darkened"): while an Anima's ultimate runs (AN.layers().ult 0..1, any Anima) everything of the place lies BEHIND it.
       What is flat (land, hazards, traps, coins, gates' floors, whirlpools) is painted first and lies under the dark and under the ultimate's own ground; what stands (props, monsters and their bars, bosses) and what
       hangs in the air (sparks, weather, lamps) is painted dim. DIM.on(c, k) .. off(c): everything painted in between, by whoever and however, is k as strong: every alpha set on the canvas is multiplied (one accessor
       on the canvas's own context, put there the first time it is needed) */
    const DIM = (() => { let K = 1, own = null, D = null; const st = [];
      const put = c => { if (own === c) return !!D; own = c; D = null; for (let p = Object.getPrototypeOf(c); p; p = Object.getPrototypeOf(p)) { const d = Object.getOwnPropertyDescriptor(p, 'globalAlpha'); if (d) { if (d.get && d.set) D = d; break; } } if (!D) return false;
        try { Object.defineProperty(c, 'globalAlpha', { configurable: true, enumerable: true, get() { const v = D.get.call(c); return K === 1 ? v : Math.min(1, v / K); }, set(v) { if (K === 1) D.set.call(c, v); else if (v >= 0 && v <= 1) D.set.call(c, v * K); } }); } catch (e) { D = null; } return !!D; };
      return { on(c, k) { c.fillRect(0, 0, 0, 0); /* (light kept back by the painter, 20k6h layRun, is laid at the strength it was made for) */ c.save(); st.push(K); if (put(c)) { const a = c.globalAlpha; K = Math.max(0.004, K * k); c.globalAlpha = a; } else c.globalAlpha *= k; }, off(c) { if (!st.length) return; c.fillRect(0, 0, 0, 0); K = st.pop(); c.restore(); }, depth: () => st.length,
        reset(c) { while (st.length) { K = st.pop(); c.restore(); } K = 1; } }; })();
    /* the darkened place behind heavens that cover it whole: painted once, kept small and soft, and laid down again while the camera stays near: a frame of an ultimate then paints none of the land */
    const SNAP = (() => { let cv = null, x = 0, y = 0, T = 0, at = -9, W = 0, H = 0; const near = () => cv && W === api.W && H === api.H && Math.abs(Tz() / T - 1) < 0.05 && Math.abs(cam.x - x) * T < W * 0.16 && Math.abs(cam.y - y) * T < H * 0.09 && g.t - at < 20 && g.t >= at;
      return { ok: near, drop() { if (cv) { cv.width = cv.height = 1; cv = null; } },
        take(c) { try { W = api.W; H = api.H; const w = Math.max(2, Math.round(W * 0.62)), h = Math.max(2, Math.round(H * 0.62)); if (!cv) cv = document.createElement('canvas'); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const q = cv.getContext('2d'); q.globalCompositeOperation = 'copy'; q.imageSmoothingEnabled = true; q.drawImage(c.canvas, 0, 0, c.canvas.width, c.canvas.height, 0, 0, w, h); x = cam.x; y = cam.y; T = Tz(); at = g.t; } catch (e) { cv = null; } },
        lay(c) { const s = Tz() / T, dx = (x - cam.x) * T * s + shX, dy = (y - cam.y) * T * s + shY, z = s * (1 + 2 * Math.max(Math.abs(dx) / W, Math.abs(dy) / H) + (s < 1 ? 1 / s - 1 : 0)); c.save(); c.globalAlpha = 1; c.imageSmoothingEnabled = true; c.drawImage(cv, W / 2 + dx - W * z / 2, H / 2 + dy - H * z / 2, W * z, H * z); c.restore(); } }; })();
    function draw(c) {
      if (typeof EARTH_HD !== 'undefined' && EARTH_HD) EARTH_HD.frame();   /* v647 HD */
      const W = api.W, H = api.H, PF = g.prof ? profPieces(c) : null;
      if (typeof FXB !== 'undefined') FXB.begin(W, H);   /* v440 SQ: the cosmetic budget's frame */
      { const M = c.getTransform(); snOn = !M.b && !M.c && M.a === M.d && M.a >= 1.5; snK = M.a; snE = M.e; snF = M.f; }
      shX = cam.sm ? (Math.random() - 0.5) * cam.sm * 2 : 0; shY = cam.sm ? (Math.random() - 0.5) * cam.sm * 2 : 0;
      const rolled = Math.abs(g.roll.a) > 1e-4; if (rolled) { c.save(); c.translate(W / 2, H / 2); c.rotate(-g.roll.a); c.translate(-W / 2, -H / 2); }   /* v571 R13: the camera's roll (Rift 13's ceilings and walls): the world turns about the screen's centre; the HUD stays upright */
      if (typeof AF_ART !== 'undefined' && AF_ART && AF_ART.tick) { if (rolled) AF_ART.tock(1); else AF_ART.tick(sx(0), sy(0), Tz(), c.canvas.width); }   /* v651: the live pictures of the last frame, all in one copy (30a2, the sheet) */
      DIM.reset(c); const LY = AN && AN.layers ? AN.layers() : null;   /* v665 LY: an Anima is there: the land's own ground (hedges, rims, undergrowth) first, then what the Anima lays on the floor, then every warning */
      const UV = LY ? LY.ult : 0, SOLO = LY ? LY.solo : 0 /* v677: how far a film of an ultimate has the screen to itself: the pet, the monsters and all they throw are not seen */, SAFE = me.inv > 0.35 || SOLO > 0, HV = UV > 0 && LY.all > 0.985, KEPT = HV && SAFE && SNAP.ok(), kAir = UV > 0 ? Math.max(1 - 0.88 * LY.all, SAFE ? 0 : 0.7) * (1 - SOLO) : 1;   /* v667 OV: an ultimate is on; its heavens cover the place; what the place looked like is kept; how strong sparks and light in the air are */
      /* v736: a film of hers that covers the whole picture with a place of its own: the land under it, its warnings and all that stands there are not painted (1); in a shot of its own the crowd neither (2) */ const FILMD = !(UV > 0) && HEROD && P.hero && HEROD.covers || 0; if (FILMD) { c.fillStyle = '#030816'; c.fillRect(-W * 0.2, -H * 0.2, W * 1.4, H * 1.4); }
      if (!KEPT && !FILMD) { drawWorld(c); if (FR && FR.lay) FR.lay(c); } /* FA: light and mist lying on the forest's ground, under every warning */ if (PF) PF('world');
      if (ELEM) ELEM.draw(c, 'floor');   /* v450 MD: an elemental move's own floor (Moby Dick's ocean), under every warning, trap and pickup */
      // fog over the unexplored
      if (LY) { VEIL.begin(LY); if (RIFT && RIFT.land && !KEPT) RIFT.land(c); }
      if (!KEPT && !FILMD) drawZones(c, false, LY ? 1 : 0);
      const under = () => { if (AN && AN.drawUnder) AN.drawUnder(c); if (LY && SOLO < 0.985) { if (SOLO > 0) DIM.on(c, 1 - SOLO); drawZones(c, false, 2); if (SOLO > 0) DIM.off(c); } };   /* v646 HD: an Anima's fire, sky and rings on the floor, under every warning */
      if (!(UV > 0)) under();
      const lowDown = () => {   /* v667 OV: (what lies on the ground: over an Anima's floor in a fight, under it and in the dark while an ultimate runs) */
      if (FD) FD.drawGround(c);
      if (RX) RX.drawGround(c); if (RES) RES.drawGround(c);
      if (typeof BREAK_FX !== 'undefined') BREAK_FX.drawGround(c);   // v388 D: rubble, settled pieces, shadows
      // hazards and traps on the screen (a saw's track and a fence's span reach out from its anchor)
      { const T = Tz(), on = (x, y, m) => { const X = sx(x), Y = sy(y); return X > -m && X < W + m && Y > -m && Y < H + m; };
        const span = t => { const xs = [t.x, t.x0, t.x1].filter(v => v != null), ys = [t.y, t.y0, t.y1].filter(v => v != null), m = T * 2, X0 = sx(Math.min(...xs)), X1 = sx(Math.max(...xs)), Y0 = sy(Math.min(...ys)), Y1 = sy(Math.max(...ys)); return X1 > -m && X0 < W + m && Y1 > -m && Y0 < H + m; };
        for (const h of hazards) if (h.area || on(h.x, h.y, T * 2)) drawHazard(c, h);
        for (const t of traps) if (t.kind !== 'saw' && t.kind !== 'fence' && on(t.x, t.y, T * 2)) drawTrap(c, t);
        for (const t of traps) if ((t.kind === 'saw' || t.kind === 'fence') && span(t)) drawTrap(c, t); }
      if (PF) PF('ground');
      // pickups lie on the ground
      // (only what is on the screen: coins and drops can lie all over a floor)
      const DR = self.DROPS || null; if (DR) DR.tick();   /* v651: coins, health, mana, food, gems and ore as small modelled pictures (36c); the drawing below is the fallback, and the accessories' */
      for (const p of picks) { const X = sx(p.x), Y = sy(p.y) - p.z * TS * 0.2, T = Tz(); if (X < -T * 2 || X > W + T * 2 || Y < -T * 3 || Y > H + T * 2) continue; if (DR && DR.draw(c, p, X, sy(p.y), Y, T, g.t)) continue; if (p.kind === 'coin') { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(X, sy(p.y) + 3, 5, 2, 0, 0, 6.283); c.fill(); const w = Math.abs(Math.cos(g.t * 6 + p.x)) * T * 0.17 + 2; c.fillStyle = '#FFD447'; c.strokeStyle = '#A2680A'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(X, Y - 3, w, T * 0.17, 0, 0, 6.283); c.fill(); c.stroke(); } else if (p.kind === 'acc') { const Rr = ACC_R[p.acc.r], yy = Y - 9 + Math.sin(g.t * 3 + p.x) * 2.5; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 + 0.2 * Math.sin(g.t * 5 + p.y); const gs = T * (0.55 + 0.08 * p.acc.r); blitSized(c, glowSprite(Rr.c), X - gs, yy - gs, gs * 2, gs * 2); if (p.acc.r >= 3) { const bh = T * (1.6 + 0.4 * p.acc.r); c.globalAlpha = 0.5 + 0.12 * Math.sin(g.t * 4); blitSized(c, columnSprite(Rr.c), X - T * 0.18, yy - bh, T * 0.36, bh); } c.restore(); c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(X, sy(p.y) + 3, 7, 2.5, 0, 0, 6.283); c.fill(); accDraw(c, p.acc.t, p.acc.r, X, yy, T * 0.34, p.acc.t === 'necklace' && typeof hgDesignId === 'function' ? { hg: hgDesignId(p.acc) } : p.acc.t === 'armour' ? p.acc : undefined);   /* v596 AW (an armour drop: its design, d) */ } else if (p.kind === 'ore') drawOre(c, X, Y - 6 + Math.sin(g.t * 4 + p.x) * 2, T * 0.2, p.mat); else if (p.kind === 'gem') { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6; const s = T * 0.6; blitSized(c, glowSprite(GEMS[p.gem].color), X - s, Y - 6 - s, s * 2, s * 2); c.restore(); GFX.gem(c, X, Y - 6 + Math.sin(g.t * 4) * 2, T * 0.22, GEMS[p.gem].color); } else if (p.kind === 'food') { const col = { sunberry: '#FF6F59', carrot: '#FF9F43', pumpkin: '#F2A33A', starfruit: '#FFE37A', ambrosia: '#FFC45C', honeycomb: '#FFC23D', feast: '#D9772E', hearttart: '#FF6B9A', sundae: '#B8A3F2' }[p.food] || '#9BD178'; c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(X, sy(p.y) + 3, 6, 2.5, 0, 0, 6.283); c.fill(); GFX.blob(c, X, Y - 5, T * 0.19, col, 2); c.fillStyle = '#5DB36E'; c.beginPath(); c.ellipse(X + T * 0.06, Y - 5 - T * 0.2, T * 0.09, T * 0.045, -0.7, 0, 6.283); c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(X - T * 0.06, Y - 5 - T * 0.07, T * 0.045, 0, 6.283); c.fill(); }
        else { GFX.blob(c, X, Y - 4, T * 0.17, p.kind === 'hp' ? '#FF5C8A' : '#5DA8F0', 2); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(X - T * 0.05, Y - 4 - T * 0.06, T * 0.05, 0, 6.283); c.fill(); } }
      };
      const groundB = () => { if (RULES) RULES.drawGround(c); if (RIFT) RIFT.drawGround(c); if (ELEM) ELEM.draw(c, true); };
      if (!(UV > 0) && !FILMD) lowDown();
      else { if (KEPT) SNAP.lay(c); else { lowDown(); groundB(); const q = LY.deep; c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = `rgba(${q[0]},${q[1]},${q[2]},${(0.80 * UV).toFixed(3)})`; c.fillRect(0, 0, W, H); c.restore(); if (HV && SAFE) SNAP.take(c); }
        under(); }
      if (PF) PF('picks');
      // everything that stands up, sorted by depth
      const ents = [];
      const vx0 = cam.x - W / 2 / Tz() - 2, vx1 = cam.x + W / 2 / Tz() + 2, vy0 = cam.y - H / 2 / Tz() - 1, vy1 = cam.y + H / 2 / Tz() + 3;
      const vis = (x, y) => x > vx0 && x < vx1 && y > vy0 && y < vy1;
      /* (v392, the user: props popped in and out at the screen's edges) a prop is kept while any of its picture can be on the
         screen: tall ones (hanging chains, columns, falls) stand far above their foot, so the test reaches well below and around */
      const visP = (x, y) => x > vx0 - 3 && x < vx1 + 3 && y > vy0 - 1 && y < vy1 + 9;
      for (const p of propList) if (!p.broken && visP(p.x, p.y) && (explored[p.k] || explored[Math.min(MH - 1, Math.floor(p.y) + 1) * MW + Math.floor(p.x)])) ents.push([p.y, 1, p]);
      for (const p of pots) if (!p.broken && vis(p.x, p.y) && isExp(p.x, p.y)) ents.push([p.y + 0.3, 2, p]);
      for (const s of shrines) if (!s.broken && vis(s.x, s.y) && isExp(s.x, s.y)) ents.push([s.y + 0.3, 3, s]);   /* (!broken: smashed by a vehicle, 20k0v) */
      for (const m of mons) if (!m.dead && vis(m.x, m.y) && (isExp(m.x, m.y) || (m.boss && m.act !== 'sleep')) && !(FR && FR.hides && FR.hides(m)) /* AF H7 */) ents.push([m.y + (m.boss ? 0.3 : 0), 4, m]);
      ents.push([me.y + 0.01, 5, null]);
      helpers.forEach(h => { if (h.kind !== 'mirror') ents.push([h.y, 6, h]); });   /* v483 MO: Mirror Image's orb is light, drawn in the shots' GPU pass (drawMirrorOrbs), not a copy of the pet */
      for (const s of stones) if (!s.got && vis(s.x, s.y)) ents.push([s.y, 7, s]);
      if (AN) for (const [y, a] of AN.ents()) ents.push([y, 8, a]);
      if (RULES) for (const [y, kk] of RULES.ents()) ents.push([y, 10, kk]);
      if (RIFT) for (const [y, o] of RIFT.ents()) ents.push([y, 11, o]);
      if (FD) for (const p of FD.S.props) if (vis(p.x, p.y)) ents.push([p.y, 9, p]);
      if (WEAP) for (const e of WEAP.ents()) ents.push([e[0], 13, e[1]]);   /* v561 WP: the weapon's blade(s), depth-sorted */
      if (ELEM) for (const f of ELEM.fx) if (f.drawEnt && f.entY != null) ents.push([f.entOf ? f.entOf() : f.entY, 12, f]);   /* v478g: entOf: the depth read now, not as the last update left it (Blades of Wind's far half drew over a pet walking up the screen) */   /* (an elemental move's actor standing among the others, depth-sorted: Earth's Titan, 20k2j) */
      ents.sort((a, b) => a[0] - b[0]);
      if (HEROD && HEROD.hasFx) HEROD.drawGround(c, api.W, api.H);   /* v682 HERO */ if (hfx()) HFX.under(c);   /* v703 */
      if (WEAP && WEAP.hasGround()) { dqBegin(c); try { WEAP.drawGround(c, DQ); } catch (e) {} dqEnd(c); }   /* v563 WP: the Claymore's scars on the floor, under everything */
      // copies of the pet out (Mirror Twins, Shadow Army, Mirror Image): the pet drawn in parts once, into one picture, and
      // it and every copy laid down from that, so the copies walk and move with it at no extra cost
      petSnapF = helpers.some(h => h.kind !== 'mirror') && !me.dead ? api.petSnap(   /* v483 MO: (no picture of the pet for the orb alone) */c, Tz() * 1.02 * SIZE * PET_K * (g.pw.giant ? 1.35 : 1) * (g.petK || 1), petLook()) : null;
      if (AN) AN.drawGround(c);
      if (!(UV > 0) && !FILMD) groundB();
      const rollOn = rollActive();   /* v571 R13: surfaces of other orientations (Rift 13's ceilings and walls): each thing drawn upright on its own surface */
      const sf = VEIL.safe(), hush = UV > 0.6 && typeof AF_ART !== 'undefined' && AF_ART && AF_ART.hush; if (hush) AF_ART.hush(3);   /* v667 OV: (behind an ultimate a boss's live body is made anew every third frame) */
      const entK = (kind, e) => { if (kind === 4) return 1 - UV * (e.boss ? lerp(0.52, 0.58, sf) : lerp(0.60, 0.74, sf)) /* v670: (0.35 and 0.45 while the pet can be hurt: Ashkar stood bright before Leviathan) */; if (kind === 9 || kind === 10 || kind === 11) return 1 - Math.max(0.78 * UV, LY.all * lerp(0.7, 1, sf)); return kind === 6 ? 1 - 0.35 * UV : 1; };
      /* v686 the Assassin's night and her moon. The user: "sometimes behind the environment assets, make sure it's always on top of everything": while a dark of hers is up the scenery is laid down first (in its own order), then the sky, then those who fight, before it all */
      let seq; const VEILED = HEROD && (P.hero || HEROD.staged) && HEROD.veil, NIGHT = VEILED ? HEROD.night : 0, seq0 = VEILED ? ents.filter(q => !NIGHT_FRONT[q[1]]).concat([[0, 99, null]], ents.filter(q => NIGHT_FRONT[q[1]])) : ents, STANDS = !VEILED && HEROD && P.hero && HEROD.stands || null; seq = seq0;
      /* v728, the user's photo: a plant of the floor stood in the middle of Nightbloom's flower. The scenery that lies behind or in what she has raised is laid first, then that, then everybody else in their order */ if (STANDS) { const inIt = q => !NIGHT_FRONT[q[1]] && q[0] < STANDS.y + STANDS.r + 1.2 && !(q[2] && q[2].x != null && Math.abs(q[2].x - STANDS.x) > STANDS.r + 4); seq = ents.filter(inIt).concat([[0, 98, null]], ents.filter(q => !inIt(q))); }
      const dim0 = DIM.depth(); for (const [depth, kind, e] of seq) {
        if (kind === 99) { HEROD.sky(c, api.W, api.H); continue; } if (kind === 98) { HEROD.mid(c); continue; } if (FILMD && (!NIGHT_FRONT[kind] || FILMD > 1 && (kind === 6 || kind === 4 && !e.boss))) continue;
        let rw = false; if (rollOn) { const ex = kind === 5 ? me.x : e.x, ey = kind === 5 ? me.y : e.y; if (ex != null) { const ang = kind === 5 ? petSurf() : surfAng(ex, ey);   /* (v578) the world is already turned by -roll: a thing on surface θ turns by θ, so it stands upright once the camera has rolled onto its surface */ if (Math.abs(ang) > 1e-3) { rw = true; const X = sx(ex), Y = sy(ey); c.save(); c.translate(X, Y); c.rotate(ang); c.translate(-X, -Y); } } }
        if (SOLO >= 0.985) { if (rw) c.restore(); continue; }   /* v679: (nothing of the place is seen under the film. It has to be left here, before anything is made dim: left after that, the dimness stayed on the canvas and the heavens, Bahamut and the panels were painted all but invisible) */
        const see = LY && VEIL.of(c, kind, e, LY, depth); if (see) { if (see.a < 0.015) { if (rw) c.restore(); continue; } if (see.a < 1) DIM.on(c, see.a); }   /* v665 LY: scenery in front of an Anima or of what it does is seen through */
        const ek = (UV > 0.004 && !see ? entK(kind, e) : 1) * (1 - SOLO); if (ek < 0.015) { if (see) { if (see.a < 1) DIM.off(c); VEIL.end(c, e, see); } if (rw) c.restore(); continue; } if (hush && kind === 8) AF_ART.hush(0); if (ek < 1) DIM.on(c, ek);   /* v667 OV */
        if (kind === 1) drawProp(c, e);
        else if (kind === 2) drawPot(c, e);
        else if (kind === 3) drawShrine(c, e);
        else if (kind === 4) drawMon(c, e);
        else if (kind === 5) { if (!g.exitIn) drawPetLit(c); }   /* (v388 E: walking into an exit it is drawn after them all, below) */
        else if (kind === 7) drawStone(c, e);
        else if (kind === 8) AN.drawAnima(c, e);
        else if (kind === 9) FD.drawProp(c, e);
        else if (kind === 10) RULES.drawKey(c, e);
        else if (kind === 11) RIFT.drawObj(c, e);
        else if (kind === 12) { c.save(); e.drawEnt(c, e); c.restore(); }
        else if (kind === 13) { c.save(); try { WEAP.drawEnt(c, e); } catch (err) {} c.restore(); }
        else { c.save(); c.globalAlpha = 0.6; blitSized(c, glowSprite(e.color), sx(e.x) - TS * 0.8, sy(e.y) - TS * 1.2, TS * 1.6, TS * 1.6); const br = Math.sin(g.t * 2.4 + e.s) * 0.025; api.pet(c, sx(e.x), sy(e.y) + TS * 0.18, TS * 0.9 * SIZE, petSnapF ? { flip: me.face < 0, snap: petSnapF, sx: 1 + br, sy: 1 - br } : { flip: me.face < 0, face: 'happy' }); c.restore(); }
        if (ek < 1) DIM.off(c); if (hush && kind === 8) AF_ART.hush(3); if (see && see.a < 1) DIM.off(c); if (see) VEIL.end(c, e, see);
        if (rw) c.restore();
      }
      while (DIM.depth() > dim0) DIM.off(c);   /* v679: (whatever happens to one of them, none leaves its dimness on what is painted after it) */
      if (LY && AN.tells && SOLO < 0.5) AN.tells((z, k) => { DIM.on(c, k); paintTell(c, z, Tz(), true); DIM.off(c); });   /* v677: an Anima is solid whatever it stands before: a warning that it covers is painted over it */
      petSnapF = null; if (hush) AF_ART.hush(0); if (kAir < 1) DIM.on(c, kAir);
      const nightly = f => { if (NIGHT > 0.98) return; if (NIGHT > 0.004) DIM.on(c, 1 - NIGHT); f(); if (NIGHT > 0.004) DIM.off(c); };   /* v686: (the place's own light, dust and fog lie behind her night too) */
      nightly(() => { if (self.RELICS && !(LY && LY.all > 0.9)) RELICS.over(c, sx, sy, Tz(), g.t);   /* v398 PR: the shrines' and power stones' light in one GPU pass, their bursts */
      });
      if (g.exitIn) drawPetSwallowed(c);   /* (v388 E) over whatever stands at the door (a stage's own door art, beside its exit), going dark in it */
      if (typeof BREAK_FX !== 'undefined') nightly(() => BREAK_FX.drawWorld(c));   // v388 D: a breaking object's pre-crack and its flying pieces
      nightly(() => { if (PF) PF('ents');
      drawPowers(c); });
      if (FD) FD.drawFx(c);
      if (RX) RX.drawFx(c); if (STAR) { dqBegin(c); try { STAR.draw(c); } finally { dqEnd(c); } } if (ELEM) ELEM.draw(c); if (g.swOut || me.swIn) drawSwap(c);   /* (v354: the star moves' own drawing may add to the GPU pass: X.gq()) */
      if (kAir < 1) DIM.off(c);
      // wall torches and candle flames
      const LK = (UV > 0 ? 1 - Math.max(LY.all, 0.8 * UV) : 1) * (1 - NIGHT); if (LK < 1) { c.save(); c.globalAlpha = LK; }   /* v665 LY */
      if (LK > 0.02) for (const t of M.lights) { if (Math.abs(t.x - cam.x) > 14 || Math.abs(t.y - cam.y) > 18 || !isExp(t.x, t.y + 1)) continue; const X = sx(t.x), Y = sy(t.y - (t.kind === 'torch' ? 0.1 : 0)), T = Tz(), f = Math.sin(g.t * 9 + t.ph) * 0.15; if (t.kind === 'torch') { c.fillStyle = '#5A4632'; c.fillRect(X - T * 0.05, Y, T * 0.1, T * 0.28); c.fillStyle = '#FF9F43'; c.beginPath(); c.ellipse(X, Y - T * 0.06, T * 0.1, T * (0.17 + f * 0.1), 0, 0, 6.283); c.fill(); c.fillStyle = '#FFE37A'; c.beginPath(); c.ellipse(X, Y - T * 0.02, T * 0.05, T * 0.09, 0, 0, 6.283); c.fill(); } else if (t.kind === 'neon') { c.fillStyle = '#1C2438'; c.fillRect(X - T * 0.3, Y - T * 0.02, T * 0.6, T * 0.12); c.fillStyle = `rgba(77,240,255,${0.75 + 0.25 * Math.sin(g.t * 6 + t.ph)})`; c.fillRect(X - T * 0.25, Y + T * 0.01, T * 0.5, T * 0.06); } else if (t.kind === 'brazier' || t.kind === 'candles') { const fy = Y - T * (t.kind === 'brazier' ? 0.62 : 0.98); [-1, 0, 1].forEach(i => { if (t.kind === 'brazier' && i) return; const fx = X + i * T * 0.3; c.fillStyle = '#FF9F43'; c.beginPath(); c.ellipse(fx, fy - T * 0.12, T * (t.kind === 'brazier' ? 0.22 : 0.06), T * ((t.kind === 'brazier' ? 0.3 : 0.1) + f * 0.08), 0, 0, 6.283); c.fill(); c.fillStyle = '#FFE37A'; c.beginPath(); c.ellipse(fx, fy - T * 0.06, T * (t.kind === 'brazier' ? 0.1 : 0.03), T * (t.kind === 'brazier' ? 0.15 : 0.05), 0, 0, 6.283); c.fill(); }); } }
      if (LK < 1) c.restore();
      nightly(() => { if (PF) PF('powers');
      if (!(HV && SAFE)) drawOverlay(c); if (PF) PF('overlay'); });   /* v667 OV: (its fog and its dark lie behind the heavens) */
      if (ELEM && SOLO < 0.985) ELEM.draw(c, 'sky');   /* v451 TM: an elemental move's own light in the sky, over the darkness and the fog (Tiamat, a dragon of lightning), under the monsters' shots and rings */
      c.save(); c.globalCompositeOperation = 'lighter';
      for (const m of mons) { if (UV > 0.3 || m.dead || m.boss || hyp(m.x - me.x, m.y - me.y) < 6 || !isExp(m.x, m.y) || !(F.dark > 0.3)) continue; const X = sx(m.x), Y = sy(m.y) - m.r * TS * 0.15; c.fillStyle = '#FF5C5C'; c.globalAlpha = 0.85; c.beginPath(); c.arc(X - m.r * TS * 0.32, Y, 2.4, 0, 6.283); c.arc(X + m.r * TS * 0.32, Y, 2.4, 0, 6.283); c.fill(); c.globalAlpha = 1; }
      for (const t of M.lights) { if (Math.abs(t.x - cam.x) > 14 || Math.abs(t.y - cam.y) > 18 || !isExp(t.x, t.y + 1)) continue; const s = TS * (t.kind === 'torch' ? 0.55 : 0.75) * (1 + 0.1 * Math.sin(g.t * 13 + t.ph)); c.globalAlpha = 0.55 * LK; blitSized(c, glowSprite(t.color || '#FF9F43'), sx(t.x) - s, sy(t.y - (t.kind === 'torch' ? 0.2 : 0.7)) - s, s * 2, s * 2); }
      c.globalAlpha = 1;
      nightly(() => { if (PF) PF('glows'); });
      const kSh = UV > 0 ? Math.min(kAir, (SAFE ? 1 - 0.75 * UV : 1) * (1 - SOLO)) : 1, apart = kSh < 1 && !(kAir < 1);   /* v667 OV: (shots lie behind an ultimate too; where the Anima's own light goes into the same pass, theirs gets one of its own) */
      if (kSh < 1) DIM.on(c, kSh); dqBegin(c);
      drawShots(c); drawMirrorOrbs(c); /* v483 MO */ if (WEAP) WEAP.drawFx(c); /* v561 WP */ if (hfx()) HFX.over(c); /* v703 */ if (HEROD && HEROD.hasFx) HEROD.drawFx(c, DQ); /* v682 HERO */ drawRimOver(c); /* v703: the edge of whoever is played, seen through what stands or burns before it */ drawEShots(c); if (PF) PF('shots');
      if (apart) dqEnd(c); if (kSh < 1) DIM.off(c); if (apart) dqBegin(c); if (AN) AN.drawFx(c); if (kAir < 1) DIM.on(c, kAir);
      for (const r of rings) { const u = 1 - r.life / r.max, rr = lerp(r.r0, r.r1, 1 - Math.pow(1 - u, 2)) * Tz(), a = r.life / r.max; if (DQ && r.color && r.color[0] === '#' && rr > 2) { DQ.ewave(sx(r.x), sy(r.y), rr, hx6(r.color), 0.88, a * Math.min(1, 0.6 + r.w * 1.4), (r.sd = r.sd || Math.random() * 50), 1, Math.max(0.1, Math.min(0.4, r.w * 0.9))); } else if (r.color && r.color[0] === '#') { const s2 = rr / 0.86; c.globalAlpha = a * Math.min(1, 0.55 + r.w * 1.4); blitSized(c, shockSprite(r.color), sx(r.x) - s2, sy(r.y) - s2, s2 * 2, s2 * 2); } else { c.globalAlpha = a; c.strokeStyle = r.color; c.lineWidth = Math.max(1.5, r.w * TS * (1 - u * 0.6)); c.beginPath(); c.arc(sx(r.x), sy(r.y), rr, 0, 6.283); c.stroke(); } }
      c.globalAlpha = 1;
      c.lineJoin = 'round'; c.lineCap = 'round';
      // lightning: a soft glow along the bolt (one ray from end to end, no banded edges), its crackling line crisp inside it
      for (const b of bolts) { const a = b.life / b.max, p0 = b.pts[0], p1 = b.pts[b.pts.length - 1]; if (!p0) continue;
        /* v404 EM (the user: "the beams look like they're cropped"): on the GPU the whole bolt is light, in three layers (a wide
           haze, a coloured body, a white-hot thread) of overlapping links, and a bolt from the sky fades in out of the air over
           its first third (it began in a blunt cut, the crisp 2D line drawn over it ending hard at both ends); the 2D lines are
           only where the GPU is not */
        if (DQ) { const bc = hx6(b.color, '#BFE6FF'), n = b.pts.length, sky = n > 2 && p1[1] - p0[1] > 5, rmp = i => { if (!sky) return 1; const v = Math.min(1, i / ((n - 1) * 0.34)); return v * v * (3 - 2 * v); };
          for (let i = 1; i < n; i++) { const q0 = b.pts[i - 1], q1 = b.pts[i], X0 = sx(q0[0]), Y0 = sy(q0[1]), X1 = sx(q1[0]), Y1 = sy(q1[1]), dx = (X1 - X0) * 0.125, dy = (Y1 - Y0) * 0.125, e0 = rmp(i - 1), e1 = rmp(i);
            DQ.rbeam(X0 - dx, Y0 - dy, X1 + dx, Y1 + dy, b.w * 4.6, bc, a * 0.42, e0, e1); DQ.rbeam(X0 - dx, Y0 - dy, X1 + dx, Y1 + dy, b.w * 2.1, bc, a, e0, e1); DQ.rbeam(X0 - dx, Y0 - dy, X1 + dx, Y1 + dy, b.w * 0.95, '#FFFFFF', a, e0, e1); }
          DQ.glow(sx(p1[0]), sy(p1[1]), b.w * 6, bc, a * 0.6); DQ.star(sx(p1[0]), sy(p1[1]), b.w * 3, a * 0.75, '#FFFFFF'); continue; }
        c.globalAlpha = 1; softRay(c, sx(p0[0]), sy(p0[1]), sx(p1[0]), sy(p1[1]), b.w * 7, b.color, a * 0.55);
        c.beginPath(); b.pts.forEach(([x, y], i) => i ? c.lineTo(sx(x), sy(y)) : c.moveTo(sx(x), sy(y))); c.strokeStyle = b.color; c.lineCap = 'round'; c.lineJoin = 'round'; c.globalAlpha = a * 0.3; c.lineWidth = b.w * 2; c.stroke(); c.globalAlpha = a; c.lineWidth = b.w; c.stroke(); c.strokeStyle = '#FFFFFF'; c.lineWidth = b.w * 0.4; c.stroke(); }
      c.globalAlpha = 1;
      [me.beam, beamUlt].forEach(Bm => {
        if (!Bm) return;
        const E = EL(Bm.el), col = E.rainbow ? ['#FF7BB5', '#FFD447', '#6FE3A0', '#6FB6FF', '#B983F5'][Math.floor(g.t * 6) % 5] : E.color, T = Tz(), X = sx(me.x), Y = sy(me.y - 0.2);
        const fade = Math.min(1, Bm.t * 4, (Bm.max - Bm.t) * 8 + 0.25), bs = beamSprite(col), bw = beamSprite('#FFFFFF');
        (Bm.offs || [0]).forEach((o, oi) => {
          const len = (Bm.cur || Bm.len) * T * (o ? 0.85 : 1), w = Bm.w * T * (o ? 0.6 : 1) * (0.92 + 0.1 * Math.sin(g.t * 47 + oi * 2));
          c.save(); c.translate(X, Y); c.rotate(Bm.a + o);
          const many = (Bm.offs || [0]).length > 1, side = o ? 0.7 : 1;
          if (DQ) { const ang = Bm.a + o, ca = Math.cos(ang), sa = Math.sin(ang), hc = hx6(col), fire = Bm.el === 'fire', sd = oi * 3.1 + 1; dqChain(X, Y, X + ca * len, Y + sa * len, w * 0.95, hc, 0.8, (many ? 0.55 : 0.7) * fade * side, sd, 10, fire); DQ.eorb(X, Y, w * 1.3, hc, 0.85, 0.6 * fade, sd, 2); DQ.eorb(X + ca * len, Y + sa * len, w * 1.6, hc, 0.85, 0.6 * fade * side, sd + 9, -3); DQ.ewave(X + ca * len, Y + sa * len, w * 2.2, hc, 0.75, 0.4 * fade * side, sd + 4, 1, 0.3); }
          else { c.globalAlpha = (many ? 0.16 : 0.32) * fade * side; c.drawImage(bs, -w * 0.8, -w * 2.6, len + w * 2.2, w * 5.2);
          c.globalAlpha = (many ? 0.7 : 0.85) * fade * side; c.drawImage(bs, -w * 0.5, -w * 1.15, len + w * 1.4, w * 2.3); }
          c.globalAlpha = (many ? 0.8 : 0.95) * fade * side * (DQ ? 0.6 : 1); c.drawImage(bw, -w * 0.3, -w * 0.42, len + w * 0.9, w * 0.84);
          // energy filaments flowing out along the beam
          c.globalAlpha = 0.5 * fade; c.strokeStyle = '#FFFFFF'; c.lineWidth = Math.max(1, w * 0.06);
          for (let k = 0; k < 3; k++) { c.beginPath(); for (let i = 0; i <= 28; i++) { const u = i / 28, x = u * len, env = Math.sin(Math.PI * Math.min(1, u * 1.1)), y = Math.sin(u * 14 - g.t * 26 + k * 2.1) * w * 0.55 * env; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
          // muzzle and impact
          c.globalAlpha = fade * (DQ ? 0.4 : 1); const ms = w * 2.4; blitSized(c, glowSprite(col), -ms, -ms, ms * 2, ms * 2);
          if (!o) { const fs = w * (3 + 0.5 * Math.sin(g.t * 30)); c.save(); c.rotate(-Bm.a * 0.3 + g.t * 1.5); blitSized(c, flareSprite(col), -fs, -fs, fs * 2, fs * 2); c.restore(); }
          const is = w * 2.6; blitSized(c, glowSprite(col), len - is, -is, is * 2, is * 2); blitSized(c, glowSprite('#FFFFFF'), len - is * 0.4, -is * 0.4, is * 0.8, is * 0.8);
          c.restore();
        });
      });
      if (PF) PF('beams');
      drawParts(c, true); if (PF) PF('partsAdd');
      if (typeof BREAK_FX !== 'undefined' && NIGHT < 0.5) BREAK_FX.drawFx(c, DQ);   // v388 D: its light, dust and sparks on the GPU pass (2D when DQ is null)
      for (const Dg of dragons) {
        const T = Tz(), tr = Dg.trail; if (tr.length < 2) continue;
        if (DQ) { const fire = Dg.col === '#FF9F43' || Dg.col === '#FF7A3D' || Dg.col === '#FF6B3D', hc = hx6(Dg.col), sd = (Dg.sd = Dg.sd || Math.random() * 50); for (let i = tr.length - 1; i > 0; i--) { const u = 1 - i / tr.length, X0 = sx(tr[i][0]), Y0 = sy(tr[i][1]), X1 = sx(tr[i - 1][0]), Y1 = sy(tr[i - 1][1]), dx = X1 - X0, dy = Y1 - Y0, w = T * (0.12 + 0.42 * u); if (fire) DQ.firebeam(X0 - dx * 0.3, Y0 - dy * 0.3, X1 + dx * 0.3, Y1 + dy * 0.3, w, 0.7 + 0.35 * u, 0.85, sd + i * 0.37, 8); else DQ.ebeam(X0 - dx * 0.3, Y0 - dy * 0.3, X1 + dx * 0.3, Y1 + dy * 0.3, w, hc, 0.7 + 0.35 * u, 0.85, sd + i * 0.37, 8); } DQ.eorb(sx(tr[0][0]), sy(tr[0][1]), T * 0.75, hc, 1.0, 0.8, sd, 3); }   /* (v354: the spirit's body a stream of energy) */
        for (let i = tr.length - 1; i >= 0; i--) { const u = 1 - i / tr.length, X = sx(tr[i][0]), Y = sy(tr[i][1]), s2 = T * (0.3 + 0.95 * u); c.globalAlpha = (0.3 + 0.55 * u) * (DQ ? 0.25 : 1); blitSized(c, glowSprite(Dg.col), X - s2, Y - s2, s2 * 2, s2 * 2); if (i % 3 === 1) { const s3 = s2 * 0.42; c.globalAlpha = 0.55 * u; blitSized(c, glowSprite(Dg.hot), X - s3, Y - s3, s3 * 2, s3 * 2); }
          if (i % 4 === 2 && i < tr.length - 3) { const [ax, ay] = tr[i + 1], ang = Math.atan2(tr[i][1] - ay, tr[i][0] - ax) - Math.PI / 2 * Dg.dir; c.save(); c.translate(X, Y); c.rotate(ang + Math.sin(g.t * 9 + i) * 0.3); c.globalAlpha = 0.5 * u; blitSized(c, beamSprite(Dg.hot), -T * 0.05, -T * 0.13, T * (0.5 + 0.5 * u), T * 0.26); c.restore(); } }
        const HX = sx(tr[0][0]), HY = sy(tr[0][1]);
        c.save(); c.translate(HX, HY); c.scale(Dg.dir, 1);
        c.globalAlpha = 0.85; blitSized(c, glowSprite(Dg.col), -T * 1.5, -T * 1.5, T * 3, T * 3);
        c.globalAlpha = 0.7; blitSized(c, beamSprite(Dg.col), T * 0.2, -T * 0.32, T * 2.6, T * 0.64); blitSized(c, beamSprite(Dg.hot), T * 0.3, -T * 0.12, T * 1.7, T * 0.24);
        for (const [lw2, al] of [[T * 0.24, 0.22], [T * 0.08, 0.85]]) { c.globalAlpha = al; c.strokeStyle = Dg.hot; c.lineWidth = lw2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-T * 0.05, -T * 0.3); c.quadraticCurveTo(-T * 0.45, -T * 0.9, -T * 1.0, -T * (1.0 + Math.sin(g.t * 12) * 0.1)); c.moveTo(T * 0.15, -T * 0.25); c.quadraticCurveTo(-T * 0.05, -T * 0.85, -T * 0.4, -T * 1.15); c.stroke(); }
        c.globalAlpha = 1; blitSized(c, glowSprite('#FFFFFF'), T * 0.3, -T * 0.38, T * 0.36, T * 0.36);
        c.restore();
      }
      c.restore();
      if (self.TRAP_ART) TRAP_ART.lay(c, DQ, sx, sy, Tz(), g.t);   /* v443 SB: the saws', spike plates' and chests' light: into this pass when it has light of its own, else from 2D pictures (no GPU copy added) */
      if (DQ && self.SEP_TRAPS && F.rift) SEP_TRAPS.lay(c, DQ);   /* v463 ST: the Sepulchre traps' light in the air into this pass (no GPU copy of their own) */
      if (DQ && self.AUR_TRAPS && F.rift) AUR_TRAPS.lay(c, DQ);   /* v539 AT: the Last Shelter's traps' light in the air into this pass */
      dqEnd(c);
      if (PF) PF('dragons');
      { const fall = parts.some(p => p.kind === 'rockfall' || p.kind === 'iciclefall' || (p.kind === 'spike' && p.e8 && p.e8 !== 'fire' && p.e8 !== 'water')); if (fall) dqBegin(c); drawParts(c, false); if (fall) dqEnd(c); } if (kAir < 1) DIM.off(c); if (PF) PF('parts'); if (TG && !(RIFT && RIFT.hideHud && RIFT.hideHud())) TG.draw(c, (1 - UV) * (1 - NIGHT) * (1 - SOLO));   /* v720: Tilly's light: over the bodies, under every warning, number and button */   // (v358: falling rocks and icicles stream on the GPU)
      { const k = (UV > 0 ? 1 - 0.9 * UV : 1) * (1 - 0.95 * NIGHT); if (k < 1) DIM.on(c, k); drawAmbient(c); if (k < 1) DIM.off(c); } if (PF) PF('ambient');
      { const k = (UV > 0 && SAFE ? 1 - 0.75 * UV : 1) * (1 - SOLO); if (k < 1) DIM.on(c, k); if (k > 0.01) { drawLasers(c); drawZones(c, true); } if (k < 1) DIM.off(c); } if (PF) PF('zones');   /* v667 OV */
      if (me.lvFx > 0 && SOLO < 0.5) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = me.lvFx / 1.6; const X = sx(me.x), Y = sy(me.y); c.translate(X, Y + TS * 0.2); c.rotate(-Math.PI / 2); blitSized(c, pillarBeamSprite('#FFE37A'), -TS * 0.3, -TS * 0.6 * SIZE, TS * 5.6, TS * 1.2 * SIZE); blitSized(c, pillarBeamSprite('#FFFFFF'), -TS * 0.2, -TS * 0.18 * SIZE, TS * 4.2, TS * 0.36 * SIZE); c.restore(); }   /* (v388 E: the level-up column melts into the floor and dissolves upward, no cut top) */
      if (typeof window !== 'undefined' && window.__NUM === 0) { for (const t of texts) { const a = clamp(t.life / t.max * 1.6, 0, 1), sc = t.crit ? 1 + Math.max(0, t.life - t.max + 0.15) * 4 : 1; c.save(); c.globalAlpha = a; c.translate(sx(t.x), sy(t.y)); if (g.roll.a) c.rotate(g.roll.a); c.scale(sc, sc);
        // a number still climbing (hits landing on it) is written as it is; once it has held for a few frames it is a picture
        if (t._s !== t.s || t._z !== t.size) { t._s = t.s; t._z = t.size; t._n = 0; } (++t._n > 3 ? GFX.textS : GFX.text)(c, t.crit ? t.s + '!' : t.s, 0, 0, t.size, t.color); c.restore(); } } else FLOAT_NUM.paint(c, texts, sx, sy, g.roll.a);   /* v733 (20b4n) */
      if (g.eclipseT > 0) { const PX = sx(me.x), PY = sy(me.y - 0.3), a2 = Math.min(1, g.eclipseT * 2) * 0.5, gr = c.createRadialGradient(PX, PY, Math.min(W, H) * 0.12, PX, PY, Math.max(W, H) * 0.7); gr.addColorStop(0, 'rgba(10,4,24,0)'); gr.addColorStop(0.5, `rgba(10,4,24,${a2 * 0.6})`); gr.addColorStop(1, `rgba(4,2,12,${a2})`); c.fillStyle = gr; c.fillRect(0, 0, W, H); }
      if (g.stopT > 0 || g.warpT > 0) { const PX = sx(me.x), PY = sy(me.y - 0.3), a2 = g.stopT > 0 ? 0.34 + 0.06 * Math.sin(g.t * 5) : 0.22, gr = c.createRadialGradient(PX, PY, Math.min(W, H) * 0.18, PX, PY, Math.max(W, H) * 0.8); gr.addColorStop(0, 'rgba(110,80,220,0)'); gr.addColorStop(0.55, `rgba(110,80,220,${a2 * 0.45})`); gr.addColorStop(1, `rgba(80,50,190,${a2})`); c.fillStyle = gr; c.fillRect(0, 0, W, H);
        c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 2; i++) { const ph = (g.t * 0.5 + i * 0.5) % 1, R3 = TS * (2 + ph * 5) / 0.86; c.globalAlpha = 0.35 * (1 - ph); blitSized(c, shockSprite('#B9A6FF'), PX - R3, PY - R3, R3 * 2, R3 * 2); } c.restore(); }
      if (g.slowT > 0 && g.perfects && me.dodge && me.dodge.perf) { c.fillStyle = 'rgba(255,227,122,.08)'; c.fillRect(0, 0, W, H); }
      if (g.negT > 0 || g.negF > 0) { g.negF = Math.max(0, (g.negF || 0) - 1); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'difference'; c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); }
      if (g.flash > 0) { const PX = sx(me.x), PY = sy(me.y - 0.4), a2 = Math.min(0.85, g.flash), gr = c.createRadialGradient(PX, PY, 0, PX, PY, Math.max(W, H) * 0.85); gr.addColorStop(0, hexA(g.flashC, a2)); gr.addColorStop(0.4, hexA(g.flashC, a2 * 0.6)); gr.addColorStop(1, hexA(g.flashC, a2 * 0.2)); c.fillStyle = gr; c.fillRect(0, 0, W, H); }
      if (AN) AN.drawCine(c, W, H);
      if (PF) PF('fx');
      if (rolled) c.restore();
      if (typeof AF_ART !== 'undefined' && AF_ART && AF_ART.tock) AF_ART.tock();   /* v651 */
      if (RIFT && RIFT.drawUnder) { const k = (1 - VEIL.over(LY)) * (1 - NIGHT); if (k > 0.02) { if (k < 1) DIM.on(c, k); RIFT.drawUnder(c); if (k < 1) DIM.off(c); } }   /* (what a stage lays over its land but under the buttons: Rift 8's silver tide) */
      if (!(RIFT && RIFT.hideHud && RIFT.hideHud())) drawHUD(c); if (PF) PF('hud');   /* (v388 R: the sealing plays without the HUD) */
      { const k = (1 - VEIL.over(LY)) * (1 - NIGHT) /* v686 */; if (k < 1) DIM.on(c, k); if (RIFT && k > 0.02) RIFT.drawOver(c); if (k < 1) DIM.off(c); }   /* v665 LY: (what hangs over the land hangs behind an Anima's heavens too: the pet cannot be hurt under them) */
      drawBanners(c); if (PF) PF('banners');
    }
    /* v720: the small light that flies beside whoever leads (25e3): it reads the fight and changes nothing in it */
    const TG = typeof PT_GUIDE !== 'undefined' && PT_GUIDE ? PT_GUIDE.bind({ me, g, F, mons, zones, pots, party, sx, sy, Tz, los, limitReady, W: () => api.W, H: () => api.H, SIZE: () => SIZE, ST: () => ST, RIFT: () => RIFT, busy: () => !!(RIFT && RIFT.self && RIFT.self.cine) || !!(AN && AN.S && AN.S.circle) || !!(HEROD && HEROD.staged), land: () => (F.rift && !F.rift.gate ? riftStagePos(RIFT_BY_ID[F.rift.id], F.rift.stage).sec : 1), trial: () => !!(RIFT && RIFT.self && RIFT.self.S && RIFT.self.S.trial), host: () => document.getElementById('arcCanvas') }) : null;
    prewarm();

    const toWorld = (x, y) => { if (g.roll.a) { const cx = api.W / 2, cy = api.H / 2, ca = Math.cos(g.roll.a), sa = Math.sin(g.roll.a), dx = x - cx, dy = y - cy; x = cx + dx * ca - dy * sa; y = cy + dx * sa + dy * ca; }   /* (v571 R13: through the camera's roll) */
      return [(x - api.W / 2 - shX) / (TS * g.zoom) + cam.x, (y - api.H / 2 - shY) / (TS * g.zoom) + cam.y]; };
    function tapAt(x, y) {
      const [wx, wy] = toWorld(x, y);
      g.tapAim = aimTap(wx, wy); g.tapBuf = 0.35; g.tapFx = 0.3; g.tapScreen = [x, y];   // one tap, one attack: it waits a moment for the cooldown if it has to
      if (tryFire(g.tapAim)) { g.tapBuf = 0; g.tapAim = null; }
    }
    return {
      preloadJobs,   /* (v374: the loading screen's work: StageLoad.warm) */
      _dbg: { kit: () => KIT, btns: () => ({ job: jobRow() ? btnJob() : null, sw: btnSw(), s: btnSs(), u: btnU(), d: btnD(), j: btnJ(), stick: Object.assign({ r: STICK_R }, stickHome()) }) /* v723 */, petLook /* v608 AA (tests) */, normalRate, get WEAP() { return WEAP; }, get HEROD() { return HEROD; } /* v682 HERO */, get cam() { return cam; }, get RULES() { return RULES; }, get RIFT() { return RIFT; }, RU, lesserBoss, makeBoss, SKIP, stick, steerTo: (x, y) => { goTo(null, x, y); const d = navDir(1 / 60); nav.goal = null; return d; }, g, me, mons, M, get ST() { return ST; }, KIT, AB, useStrong, useUlt, dodge, hitMon, shots, eshots, zones, parts, texts /* v439 SP: the readout's label count */, rings, bolts, dragons, amb /* v440 SQ: tests (what a draw seeds lazily) and the long run's counts */, helpers, F, pots, picks, shrines, hazards, traps, stones, SIZE, chunks, walkAt, blocked, X, wakeBoss, takeStone, fireEvent, tapAt, toWorld, nav, holds, goTo, banners, get AN() { return AN; }, get FD() { return FD; }, get RX() { return RX; }, get STAR() { return STAR; }, get ELEM() { return ELEM; }, get RES() { return RES; }, propList, get KITR() { return KIT; }, setKit: (slot, a) => { KIT[slot] = a; }, get VEH() { return VEH; }, vehBtns, party, cur: () => cur, switchTo, hurtPet, btnSw, setBoss: id => { if (BOSS_BY_ID[id]) { BOSS_KIND = BOSS_BY_ID[id]; F.bossName = BOSS_KIND.name; } } },
      resize() { layout(); if (stick.id != null) { stick.ox = stick.x; stick.oy = stick.y; } },   /* (a resize, a browser bar sliding say, no longer drops a held stick: its base re-centres under the thumb) */
      /* a meal from the pantry while paused: heals the played pet and feeds it Tower experience */
      feed(k) {
        if (!SNACKS[k] || !(st.pantry[k] > 0) || me.dead) return false;
        st.pantry[k]--; const info = SNACKS[k], fx = info.bondLv ? 0 : foodXP(k, P);
        heal(ST.hp * (0.12 + info.food / 200)); me.mp = Math.min(ST.mp, me.mp + ST.mp * 0.15);
        if (info.bondLv) { addBondTo(P, bondFoodXP(P, info.bondLv)); text(me.x, me.y - 1.3, `${info.name} · +${info.bondLv} bond levels`, '#FF9BD2', 14); api.sfx.yum(); sparks(me.x, me.y - 0.5, '#FF9BD2', 12, 4); return true; }
        P.dxp = (P.dxp || 0) + fx; g.xp += fx; let up = 0;
        while (P.dxp >= dunXpNeed(P.dlv || 1) && (P.dlv || 1) < DLV_MAX) { P.dxp -= dunXpNeed(P.dlv || 1); P.dlv = (P.dlv || 1) + 1; g.lvls++; up++; }
        if (up) { const old = ST; ST = petCombat(P); party[cur].ST = ST; me.hp = Math.min(ST.hp, me.hp + (ST.hp - old.hp)); }
        // a grand feast says what it is: whole pet levels
        text(me.x, me.y - 1.3, info.lvAdd ? `${info.name} · +${up} pet levels!` : `${info.name} · +${fx} XP${up ? ' · LEVEL UP!' : ''}`, '#9BD178', 14); api.sfx.yum(); sparks(me.x, me.y - 0.5, '#9BD178', 10, 4);
        return true;
      },
      /* AF H9: the run's loot so far, handed over and zeroed (the forest banks it at camps, every 20 s out of combat, on leave and on page hide);
         food is already in the pantry (gotFood) and experience on the pets: they are reported, not owed */
      takeLoot() { return takeLoot(); },
      destroy() { if (AN) AN.stop(); if (WEAP) WEAP.end(); try { if (typeof HERO_INK !== 'undefined' && HERO_INK) HERO_INK.letGo(); if (typeof HFX !== 'undefined') HFX.letGo(); } catch (e) {}   /* v703 */
        try { if (typeof EARTH_HD !== 'undefined' && EARTH_HD) EARTH_HD.letGo(); } catch (e) {}   /* v647 HD */
        try { if (FR && FR.destroy) FR.destroy(); } catch (e) {}   /* AF: the forest's modules let go of what they hold */
        try { if (typeof SNAKEFLAME_GL !== 'undefined') SNAKEFLAME_GL.release(); } catch (e) {}   /* v450 SF: Snake Flame's GPU buffers given back with the stage (its meshes kept for the next one) */
        try { if (typeof MOBY_GL !== 'undefined') MOBY_GL.release(); } catch (e) {}   /* v450 MD: Moby Dick's GPU buffers given back with the stage (its mesh kept for the next one) */
        try { if (typeof GOLDEAGLE_GL !== 'undefined') GOLDEAGLE_GL.release(); } catch (e) {}   /* v451 GE: Golden Eagle's GPU buffers given back with the stage (its meshes kept for the next one) */
        try { if (typeof TIAMAT_GL !== 'undefined') TIAMAT_GL.release(); } catch (e) {}   /* v451 TM: Tiamat's GPU buffers given back with the stage (its meshes kept for the next one) */
        try { chunks.forEach(freeChunk); chunks.clear(); prepped.forEach(o => freeChunk(o.cv)); prepped.clear(); } catch (e) {}   /* v641: the ground's pictures given back with the stage, not when WebKit gets round to it */
        try { SLEEK.release(); } catch (e) {}   /* v483 UB: the controls' kept pictures given back with the stage (WebKit's canvas memory) */
        try { if (JUMP.live && JUMP.live.me === me) JUMP.live = null; JUMP.reset(); } catch (e) {}   /* v490 JB: no offers or leaps past the stage */
        // v404 IF: (the user, iPhone: the Ifrit fight "doesn't load") the closed stage's canvases are given back now, not when the
        // collector next runs: WebKit caps a page's canvas memory, and the next stage (Ifrit's, last in Rift 0) wants it at once
        try { const free = v => { const cv = v && v.cv ? v.cv : v; if (cv && cv.width != null && cv.getContext) cv.width = cv.height = 1; };
          chunks.forEach(free); chunks.clear(); stale.clear(); tileDirty.clear(); prepped.forEach(o => free(o.cv)); prepped.clear(); prepQ.length = 0; HOLES.forEach(free); HOLES.clear(); holePx = 0;
          [vig, vigFull, redFull, redHalf, feverFull, stormHaze, lc].forEach(free); vig = vigFull = redFull = redHalf = feverFull = stormHaze = null;
          if (FD && FD.release) FD.release(); if (DunWorld.dropProps) DunWorld.dropProps(); } catch (e) {} }, reparty,
      jobsReady(c) { if (HEROD && HEROD.change) { HEROD.change.list.forEach(k => HEROD.add(k)); if (c) { HEROD.change.warm(c); /* each body drawn once, small and out of the picture: its mesh sent, its programs used for the first time here and not in the first leap */ const T = Tz(); for (const k of HEROD.change.list) if (HERO.here(k) && HEROD.fight(k)) { c.save(); const dk = c.canvas.width / api.W; if (dk > 0) c.setTransform(dk, 0, 0, dk, 0, 0); /* (at the size of play) */ try { HERO.as(k, () => HEROD.fight(k).paint(c, -T * 6, -T * 6, T * 1.02, { tile: T, shadow: false })); } catch (e) {} c.restore(); } } } },   /* v723: behind the loading screen, once every body is there (12b) */
      partyState() { return party.map((m, k) => ({ uid: m.p.uid, down: !!m.down, cur: k === cur })); },   /* v460 META: who is knocked out, who leads (the Pets & Team sheet's double-tap, 21c) */
      start() { g.intro = 2.4; g.introK = F.rift && F.rift.kind !== 'boss' ? 3.4 : 0; /* v642 HD: the card stays a second longer in place of the second title (banner()) */ api.sfx.hum(); },
      down(x, y, id) {
        if (AN && AN.S.cine) return; if (HEROD && P.hero && HEROD.enc.tap(x, y)) { encPtr.add(id); return; }   /* v697: that finger is the Encore's alone: no attack, no stick, until it is lifted */
        const RHd = RIFT && RIFT.hud ? RIFT.hud() : null;   // (a rift stage with its own single button: only that, and the stick)
        if (RHd && onBtn(btnU(), x, y)) { SLEEK.press('rh'); /* v483 UB: the pressed look */ RIFT.act(); return; }
        if (!RHd && AN && PI.anima && !g.trialLock && AN.onBtn(x, y)) return;   /* v391 B2: no summons while g.trialLock */
        if (teamOk()) { const tb = btnTeam(); if (hyp(x - tb.x, y - tb.y) < tb.r + 8) { openRunTeam(); return; } }
        if (RIFT && RIFT.tap(x, y)) return;   // (a rift stage that takes the whole screen's taps: the Sandstorm Flight)
        if (!RHd && party.length > 1) { if (x < 60 && y < 62) { switchNext(); return; } const b = btnSw(); if (hyp(x - b.x, y - b.y) < b.r + 8) { SLEEK.press('sw'); /* v483 UB */ switchNext(); return; } if (y > 56 && y < 98 && x > 47 && x < 47 + (party.length - 1) * 42) { const k = Math.floor((x - 47) / 42); let idx = -1, seen = 0; for (let i = 0; i < party.length; i++) { if (i === cur) continue; if (seen === k) { idx = i; break; } seen++; } if (idx >= 0) { if (!switchTo(idx)) text(me.x, me.y - 1.2, party[idx].down ? 'Knocked out' : 'Not yet', '#CFE2FF', 12); return; } } }
        if (!RHd && jobRow()) { const b = btnJob(); if (hyp(x - b.x, y - b.y) < b.r + 8) { jobPress(); return; } }   /* v723 */
        if (!RHd && jumpShown() && (!vehOn() || JUMP.ctx())) { const jb = btnJ(), dB2 = btnD(), dj = hyp(x - jb.x, y - jb.y); if (dj < jb.r + 8 && dj < hyp(x - dB2.x, y - dB2.y)) { SLEEK.press('j'); jumpPress(); return; } }   /* v490 JB: Jump (the nearer of it and Dodge takes a touch between them) */
        if (!RHd && vehOn()) { const VB = vehBtns(); if (onBtn(VB.u, x, y)) { useUlt(); return; } for (const b of VB.s) if (hyp(x - b.x, y - b.y) < b.r + 6) { useStrong(b.k); return; } const dj = VB.j ? hyp(x - VB.j.x, y - VB.j.y) : 1e9; if (VB.j && dj < VB.j.r + 8 && dj < hyp(x - VB.d.x, y - VB.d.y)) { carJump(); return; } if (onBtn(VB.d, x, y)) { dodge(); return; } }   /* (Sports Car: its own two-Strong layout; Jump above Drift, the nearer of the two takes a touch between them) */
        if (!RHd) if (onBtn(btnU(), x, y)) { SLEEK.press('u'); /* v483 UB: the pressed look */ useUlt(); return; }
        if (!RHd) for (const b of btnSs()) if (hyp(x - b.x, y - b.y) < b.r + 6) { SLEEK.press('s' + (SSL.indexOf(b.k) + 1)); /* v483 UB */ useStrong(b.k); return; }
        if (!RHd) if (onBtn(btnD(), x, y)) { SLEEK.press('d'); /* v483 UB */ dodge(); return; }
        // the left half picks up the move stick, unless the thumb lands right on a monster
        // (a stick already held when a new thumb lands in its zone is a stick whose up was lost: the new thumb takes it)
        /* (smooth control: a stick held by a finger that is still down is never stolen by a second touch, which only
           attacks; a stick whose finger was lost is taken over; and the stick pad round the stick's home, under the
           left thumb, always gives the stick, even when a monster or a big vehicle stands under the thumb there) */
        if (inStickZone(x, y) && !me.dead) {
          const live = stick.id != null && (!api.ptrLive || api.ptrLive(stick.id));
          if (!live) {
            const hm = stickHome(), pad = hyp(x - hm.x, y - hm.y) < 120;
            const [wx, wy] = toWorld(x, y), onMon = !pad && mons.some(m => !m.dead && !m.under && !m.falling && hyp(m.x - wx, m.y - (m.z || 0) * 0.5 - wy) < m.r + 0.6);
            if (!onMon) { takeStick(id, x, y); return; }
          }
        }
        // anywhere else: one attack toward the tap
        tapAt(x, y);
      },
      move(x, y, id) { if (encPtr.has(id)) return;
        /* (smooth control: a finger on the left that is not the stick and not a held attack, one that went down during a
           cinematic, a pause or a resize, or landed on a monster, becomes the stick as soon as it drags) */
        if (stick.id == null && !holds.has(id) && !me.dead && !(AN && AN.S.cine) && inStickZone(x, y)) takeStick(id, x, y, true);
        if (id === stick.id) { stick.x = x; stick.y = y; const dx = x - stick.ox, dy = y - stick.oy, d = hyp(dx, dy); stick.far = Math.max(stick.far, d); if (d > STICK_R) { stick.ox = x - dx / d * STICK_R; stick.oy = y - dy / d * STICK_R; } return; }   // the base trails the thumb
        const h = holds.get(id); if (h) { h.x = x; h.y = y; } },
      up(x, y, id) { if (encPtr.delete(id)) return;
        if (id === stick.id) { const quick = !stick.adopt && x >= 0 && stick.far < 12 && g.t - stick.t0 < 0.35, ox = stick.ox, oy = stick.oy; stick.id = null; if (quick) tapAt(ox, oy); return; }   // a quick tap there still attacks
        holds.delete(id); },
      key(kk, on) { if (FR && FR.key && FR.key(kk, !!on)) return;   /* AF H5: the forest's own keys (interact, map) and its open sheets take a key first, press and release */ if (!on || kk === 'act' || kk === 'map') return;   /* (AF-int: G and M do nothing at all in any other stage) */
        { const pk = { ab2: 'u', dodge: 'd', ab1: 's1', ab3: 's2', ab4: 's3', swap: 'sw', jump: 'j' /* v490 JB */ }[kk]; if (pk) SLEEK.press(RIFT && RIFT.hud && RIFT.hud() && (kk === 'ab1' || kk === 'ab2') ? 'rh' : pk); }   /* v483 UB: a key shows its button pressed */ if (RIFT && !FR && (kk === 'tap' || kk === 'up' || kk === 'jump') && RIFT.tap(0, 0)) return; if (RIFT && RIFT.hud && RIFT.hud()) { if (kk === 'ab2' || kk === 'ab1') RIFT.act(); if (kk !== 'tap') return; } if (kk === 'encore') { if (HEROD && P.hero) HEROD.enc.key(); return; } if (kk === 'swap') { switchNext(); return; } if (kk === 'job') { jobPress(); return; } /* v723: R */ if (kk === 'carjump') { carJump(); return; } /* (Sports Car's Jump, J: nothing on foot) */ if (kk === 'ab2') useUlt(); else if (kk === 'dodge') dodge(); else if (kk === 'jump') jumpPress(); /* v490 JB: Space jumps (a device's action when one is offered; the car's Jump in a vehicle) */ else if (kk === 'ab1' || kk === 'drop') useStrong('strong'); else if (kk === 'ab3') useStrong('strong2'); else if (kk === 'ab4') useStrong('strong3'); else if (kk === 'ab5') { if (AN) AN.summon(); } else if (kk === 'tap') { g.tapAim = Object.assign((FR && FR.tapAim && FR.tapAim(me.y - OY)) || aim(), { key: true });   /* (AF-int: in the forest the attack key may aim at a trap's part) */
        g.tapBuf = 0.3; if (tryFire(g.tapAim)) g.tapBuf = 0; } g.movedOnce = true; },
      update, draw,
      idle(dt) { update(dt * 0.5); },
    };
  },
};
