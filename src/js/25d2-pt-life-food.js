/* ---------- PT_FOOD: Pocket Town's market, kitchen and meals (v720) ----------
   MONEY   ordinary gold (st.coins). The kit's prices are test units; ONE number turns them into the game's: GOLD = 5. By the engine's own drop rules (tests/_pt-life-field.js) a first Tower floor pays about 65 on average, the fifth 470, the eleventh 4,300: a broth's roots and herbs are half of the very first run, and the first bowl is free.
   PANTRY  st.pt.inv (nine ingredients), st.pt.di (twelve dishes), 99 of each at most. A sheet asks quote() and hands its rv back with the order: if the pantry moved in between, nothing happens and the sheet is drawn anew.
           buy, ready, cook, eat, share are each one step of the save (25d0): checked whole, taken once, written at once. A cancelled pot costs nothing: cook() is only called when it is served.
   FIRST   the first bowl of First Light Broth is free (st.pt.fr), whenever it is cooked.
   MEAL    one at a time (st.pt.ml = { d, t }): 900 seconds of play in the field (tick() from the engine's own update, so not in town, a menu or a pause). A new one takes the old one's place, never adds.
           hurtK(foe) blow of a monster or boss   trapK(trap)   k('atk') a normal attack's hit   k('heal')   k('push') how far a knock-back carries   spdK() out of combat   k('trail') ms more for a trail nobody pinned
           hp(party) +3% of the maximum while it lasts, every member keeping its share, put on and taken off again on the live numbers only: never saved
   FINDERS meals 4, 5, 10, 12 show in the Ancient Forest where the nearest plant, rich seam, pack or camp is (the chip, with its distance and direction). ---------- */
const PT_FOOD = (() => {
  const D = PT.D, S = () => PT_SAVE.at(), GOLD = 5, SECS = 900, CAP = PT_SAVE.CAP, N = D.recipes.length;
  const ING = [null].concat(D.ingredients.map((q, i) => ({ id: i + 1, name: q.name, price: q.price * GOLD, stall: q.stall }))), ingId = n => ING.findIndex(q => q && q.name === n);
  const FX = [null, { t: 'Monsters’ blows hurt 3% less', hurt: 0.97 }, { t: '3% more health', hp: 0.03 }, { t: 'Normal attacks hit 3% harder', atk: 1.03 }, { t: 'Points to the nearest plant to gather within 45 m', find: 'plant', wild: 1 }, { t: 'Points to the nearest rich seam within 60 m', find: 'ore', wild: 1 },
    { t: 'Trails last 30 seconds longer', trail: 30000, wild: 1 }, { t: 'Traps hurt 10% less', trap: 0.9 }, { t: 'Knock-backs push you 5% less', push: 0.95 }, { t: '5% faster on foot when no fight is on', spd: 1.05 }, { t: 'Points to the nearest pack within 60 m', find: 'pack', wild: 1 }, { t: 'Healing gives 4% more', heal: 1.04 }, { t: 'Points to the nearest camp, and blows hurt 2% less', find: 'camp', hurt: 0.98 }];
  /* the gesture of each dish (played by 25d5; whatever the player does, the meal is the same) */
  const DO = [null, { k: 'stir', art: 'pot' }, { k: 'drag', art: 'dough', to: 'mark' }, { k: 'time', art: 'skewer' }, { k: 'hold', art: 'berry', l: 'Crush' }, { k: 'stir', art: 'tart' }, { k: 'tap', n: 3, art: 'cup' }, { k: 'drag', art: 'gratin', to: 'plate2' }, { k: 'stir', art: 'pot' }, { k: 'time', art: 'lid', n: 2 }, { k: 'tap', n: 5, art: 'pie' }, { k: 'tap', n: 4, art: 'parcel' }, { k: 'tap', n: 2, art: 'pot' }];
  const DISH = [null].concat(D.recipes.map((r, i) => ({ id: i + 1, name: r.name, cue: r.cue, needs: r.ingredients.map(ingId), at: r.readyAt || 0, ready: r.readyPrice ? r.readyPrice * GOLD : 0, fx: FX[i + 1], do: Object.assign({ ask: r.cue }, DO[i + 1]) })));
  const stock = id => D.stops[id - 1] && { ing: ING.filter(q => q && q.stall === id), ready: DISH.filter(q => q && q.at === id) };
  const have = i => { const s = S(); return (s && s.inv[i]) || 0; }, dishes = d => { const s = S(); return (s && s.di[d]) || 0; }, coins = () => (typeof st !== 'undefined' && st && st.coins) || 0, no = why => ({ ok: false, why });
  const put = (m, k, n) => { const v = (m[k] || 0) + n; if (v > 0) m[k] = Math.min(CAP, v); else delete m[k]; };
  /* L: { ingredient: n } */
  function quote(L) { const s = S(); let gold = 0, room = true; for (const k in L) { gold += ING[k].price * L[k]; if (have(+k) + L[k] > CAP) room = false; } return { rv: s ? s.rv : 0, gold, room, can: room && coins() >= gold }; }
  function buy(L, rv) { const s = S(); if (!s) return no('bad'); if (rv != null && rv !== s.rv) return no('changed'); for (const k in L) if (!ING[k] || !Number.isInteger(L[k]) || L[k] < 1) return no('bad'); const q = quote(L); if (!q.gold) return no('bad'); if (!q.room) return no('full'); if (coins() < q.gold) return no('gold');
    st.coins -= q.gold; for (const k in L) put(s.inv, k, L[k]); s.rv++; PT_SAVE.commit(); return { ok: true, gold: q.gold }; }
  function buyReady(d, n, rv) { const s = S(), R = DISH[d]; n = n || 1; if (!s || !R || !R.ready || !Number.isInteger(n) || n < 1) return no('bad'); if (rv != null && rv !== s.rv) return no('changed'); if (dishes(d) + n > CAP) return no('full'); if (coins() < R.ready * n) return no('gold');
    st.coins -= R.ready * n; put(s.di, d, n); s.rv++; PT_SAVE.commit(); return { ok: true, gold: R.ready * n }; }
  const free = d => { const s = S(); return !!(s && d === 1 && s.fr < 2); };
  /* how many servings the pantry allows (five at most), what is short for n */
  const most = d => { const R = DISH[d]; let m = 5; for (const i of R.needs) m = Math.min(m, have(i)); return Math.max(m, free(d) ? 1 : 0); };
  const short = (d, n) => { const o = {}; if (free(d) && n === 1) return o; for (const i of DISH[d].needs) { const q = n - have(i); if (q > 0) o[i] = q; } return o; };
  function cook(d, n, rv) { const s = S(), R = DISH[d]; if (!s || !R || !Number.isInteger(n) || n < 1 || n > 5) return no('bad'); if (rv != null && rv !== s.rv) return no('changed'); if (dishes(d) + n > CAP) return no('full'); const gift = free(d) && n === 1;
    if (!gift) { for (const i of R.needs) if (have(i) < n) return no('short'); for (const i of R.needs) put(s.inv, i, -n); }
    put(s.di, d, n); s.ck[d] = Math.min(9999, (s.ck[d] || 0) + n); if (d === 1) s.fr = 2; s.rv++; PT_SAVE.commit(); return { ok: true, free: gift }; }
  function eat(d) { const s = S(); if (!s || !DISH[d] || !dishes(d)) return no('none'); const was = s.ml && s.ml.d; put(s.di, d, -1); s.ml = { d, t: SECS }; s.rv++; PT_SAVE.commit(); return { ok: true, was: was || 0 }; }
  /* a bowl for the table: one dish, no bonus */
  function share(d) { const s = S(); if (!s || !DISH[d] || !dishes(d)) return no('none'); put(s.di, d, -1); s.sh++; s.rv++; PT_SAVE.commit(); return { ok: true, n: s.sh }; }

  /* ---- in the field ---- */
  const meal = () => { const s = S(); return s && s.ml ? s.ml : null }, fx = () => { const m = meal(); return m ? DISH[m.d].fx : null; };
  let play = 0, acc = 0, cT = 0, calm = false, chipT = 0, E = null;
  const k = n => { const f = fx(); return f && f[n] != null ? f[n] : n === 'trail' ? 0 : 1; };
  const hurtK = foe => { const f = fx(); return f && f.hurt && foe ? f.hurt : 1; }, trapK = trap => { const f = fx(); return f && f.trap && trap ? f.trap : 1; };
  const spdK = () => { const f = fx(); return f && f.spd && calm ? f.spd : 1; };
  const quiet = e => { const me = e.me, g = e.g; if (me.dead || me.hurtT < 4 || (g.lastHit > 0 && g.t - g.lastHit < 4) || (g.boss && !g.boss.dead && g.boss.act !== 'sleep')) return false; for (const m of e.mons) if (!m.dead && m.aggro && Math.abs(m.x - me.x) < 14 && Math.abs(m.y - me.y) < 14) return false; return true; };
  /* the maximum health: put on whatever stats object is there now (a level up makes a new one), taken off the same way */
  function hp(e) { const f = fx(), up = f && f.hp ? f.hp : 0; e.party.forEach((m, i) => { const T = m.ST, was = T.ptHp || 0; if (was === up) return; const base = T.ptHp0 != null && was ? T.ptHp0 : T.hp, max = up ? Math.round(base * (1 + up)) : base, mine = i === e.cur, now = mine ? e.me.hp : m.hp, share = T.hp > 0 ? now / T.hp : 1; T.ptHp0 = base; T.ptHp = up; T.hp = max; const v = m.down ? 0 : Math.min(max, Math.max(now > 0 ? 1 : 0, share * max)); if (mine) e.me.hp = v; else m.hp = v; }); }
  /* once an update of the engine while a stage is being played (20b) */
  function tick(dt, e) { E = e; play += dt; hp(e); if (typeof PT_HUNT !== 'undefined') PT_HUNT.watch(dt, e, play); cT -= dt; if (cT <= 0) { cT = 0.25; calm = quiet(e); }
    const s = S(), m = s && s.ml; if (m) { m.t -= dt; acc += dt; if (m.t <= 0) { const n = DISH[m.d].name; s.ml = null; hp(e); PT_SAVE.commit(); say(n + ' has worn off'); } else if (acc >= 10) { acc = 0; PT_SAVE.soon(); } }
    chipT -= dt; if (chipT <= 0) { chipT = 0.3; chip(true); } }
  const say = t => { try { if (typeof toast === 'function') toast(t, 2600); } catch (x) {} };

  /* ---- the finders: tiles (2 m) of the forest's own lists ---- */
  function find(kind) { const L = typeof AF !== 'undefined' && AF.game && AF.game.live ? AF.game.live() : null; if (!L || !L.X || !L.made) return null; const me = L.X.me, W = L.made.world; let best = null, bd = kind === 'plant' ? 22.5 : kind === 'camp' ? 1e9 : 30;
    const near = (x, y, l, zz) => { const d = Math.hypot(x - me.x, y - me.y); if (d >= bd) return; if (zz != null && W && W.zOf) try { if (Math.abs(W.zOf(me) - zz) > 4) return; } catch (q) {} bd = d; best = { l, x, y }; };
    try { if (kind === 'plant' && typeof AF_WAY !== 'undefined') for (const q of AF_WAY.layout().all) { if (Math.abs(q.x - me.x) < 23 && Math.abs(q.y - me.y) < 23 && !AF_WAY.isRare(q.k) && AF_WAY.has(q)) near(q.x, q.y, (AF_WAY.KINDS[q.k] || {}).name || 'Plant'); }
      else if (kind === 'ore') { for (const q of AF_ECON.sites()) if (q.rich && Math.abs(q.x - me.x) < 30 && Math.abs(q.y - me.y) < 30 && AF_ECON.siteReady(q.ix)) near(q.x, q.y, 'Rich seam', q.z); }
      else if (kind === 'pack' && L.made.pop) { for (const m of L.made.pop.live || []) if (!m.dead && !(m.af && m.af.flee)) near(m.x, m.y, m.name || (typeof MON !== 'undefined' && MON[m.type] && MON[m.type].name) || 'Pack'); }
      else if (kind === 'camp' && AF.camps) for (const c of AF.camps.list) near(c.x, c.y, c.name); } catch (q) { return null; }
    if (!best) return null; best.d = bd; best.m = Math.round(bd * 2); best.a = Math.atan2(best.y - me.y, best.x - me.x); return best; }
  /* the chip on the stage: the meal, its minutes, and what it points to */
  let el = null; const css = () => { if (typeof document === 'undefined' || document.getElementById('ptChipCss')) return; const c = document.createElement('style'); c.id = 'ptChipCss'; c.textContent = '#ptChip{position:absolute;z-index:6;left:calc(12px + env(safe-area-inset-left,0px));top:calc(var(--sat,env(safe-area-inset-top,0px)) + 176px);display:flex;align-items:center;gap:6px;max-width:190px;height:30px;padding:0 11px 0 5px;border-radius:15px;background:rgba(27,22,54,.78);border:1px solid #8f80a7;color:#fff8e7;font:700 12.500px var(--tn,system-ui);pointer-events:none;white-space:nowrap}#ptChip[hidden]{display:none}#ptChip svg{width:22px;height:22px;flex:none}#ptChip i{display:inline-block;width:0;height:0;border:5px solid transparent;border-left:9px solid #ffdf96;border-right:0}#ptChip span{overflow:hidden;text-overflow:ellipsis}'; document.head.appendChild(c); };
  function chip(on) { if (typeof document === 'undefined') return; const m = on ? meal() : null; if (!m) { if (el) el.hidden = true; return; } if (!el) { const h = document.getElementById('arcade'); if (!h) return; css(); el = document.createElement('div'); el.id = 'ptChip'; el.innerHTML = '<b></b><span></span><i></i>'; h.appendChild(el); }
    el.hidden = false; const F = DISH[m.d].fx, f = F.find ? find(F.find) : null, q = m.d + '|' + Math.ceil(m.t / 60) + '|' + (f ? f.l + f.m : ''); if (el._d !== m.d) { el._d = m.d; el.firstChild.innerHTML = typeof PT_ART !== 'undefined' ? PT_ART.dish(m.d) : ''; }
    if (el._q !== q) { el._q = q; el.children[1].textContent = f ? `${f.l} ${f.m} m` : `${Math.ceil(m.t / 60)} min`; } const a = el.children[2]; a.style.display = f ? '' : 'none'; if (f) a.style.transform = `rotate(${f.a}rad)`; }
  return { GOLD, SECS, ING, DISH, stock, have, dishes, quote, buy, buyReady, free, most, short, cook, eat, share, meal, k, hurtK, trapK, spdK, tick, find, chip, get played() { return play; }, get calm() { return calm; }, _hp: hp };
})();
