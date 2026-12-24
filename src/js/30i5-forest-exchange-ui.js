/* ---------- AF economy: the camps' exchange screen (v635 P2-exchange; the rules and the rates are 30i3's AF_ECON.EX) ----------
   A camp service beside the field bag (camp.service, 30k2), drawn into the pause panel in its own look. Two pages:
     LIST    what can be traded now first, what is still short below it, each with what one trade takes, gives and what the bag holds.
     TRADE   "You get" (one chosen thing, with what it is good for and how many are owned), "You give" (exactly what will be paid;
             of a pool the fullest stacks first, and any kind can be kept back), how many times, and one line that says why not.
   What is shown is AF_ECON.quote's answer for the very step the button runs. The button carries a transaction id made when the
   trade was opened, so the same press can be paid once only, and it rests for DEB ms after a trade. A trade that finds no room or
   too little takes nothing. It works only while the party stands in a camp. Only outputs that something in the game uses are offered
   (`get`): the refined parts and parts of armour and headgear wait for the Refit, and can be traded away here. ---------- */
(() => {
  const E = AF_ECON, DEB = 650;
  const wOnly = kind => E.ofKind(kind).filter(id => E.ITEMS[id].slot === 'weapon');
  /* the order of the list; take / give: the row's words; one, many: what the pool is called; get: the outputs offered (else EX's own) */
  const UI = [
    { id: 'trophy', take: '1 trophy', give: '1 Starstone, 1 Dragonstar Heart or 2 High-grade Catalysts', one: 'trophy', many: 'trophies' },
    { id: 'gem1', take: '3 gems', give: '1 gemstone you choose', one: 'gem', many: 'gems', get: ['gem:quartz', 'gem:amethyst', 'gem:citrine'] },
    { id: 'gem2', take: '3 flawless gems', give: '1 high-grade gemstone you choose', one: 'flawless gem', many: 'flawless gems', get: ['gem:emerald', 'gem:sapphire'] },
    { id: 'stone1', take: '1 Upgrade Stone', give: '1 Iron Stone' },
    { id: 'stone2', take: '2 Upgrade Stones', give: '1 Moonsilver Stone' },
    { id: 'cat', take: '3 Catalysts', give: '1 rare weapon material you choose' },
    { id: 'cat2', take: '3 High-grade Catalysts', give: '1 Dragonstar Heart' },
    { id: 'fuse', take: '5 Catalysts', give: '1 Fusion Stone' },
    { id: 'catdown', take: '1 High-grade Catalyst', give: '2 Catalysts' },
    { id: 'wpart1', take: '3 Antler chips', give: '1 Iron Stone' },
    { id: 'wpart2', take: '3 Coil tendons', give: '1 Moonsilver Stone' },
    { id: 'wpart3', take: '3 Ember pins', give: '1 Skyglass Shard' },
    { id: 'wref', take: '2 refined weapon parts', give: '1 Phoenix Ember', one: 'refined weapon part', many: 'refined weapon parts' },
    { id: 'part', take: '4 parts', give: '1 weapon part you choose', one: 'part', many: 'parts', get: wOnly('part') },
    { id: 'ref', take: '3 refined parts', give: '1 refined weapon part you choose', one: 'refined part', many: 'refined parts', get: wOnly('ref') },
    { id: 'fibre', take: '8 Binding fibres', give: '1 refined weapon part you choose', get: wOnly('ref') },
    { id: 'herb', take: '6 Leaf polish or Cap resin', give: '1 refined weapon part you choose', one: 'Leaf polish or Cap resin', many: 'Leaf polish or Cap resin', get: wOnly('ref') },
  ];
  E.EX_UI = UI;
  const row = id => UI.find(u => u.id === id), exOf = id => E.EX.find(x => x.id === id), outs = u => u.get || exOf(u.id).out;
  const isPool = q => !!E.POOLS[q], plural = (n, one, many) => (n === 1 ? one : many || one + 's');
  /* what a thing is good for, in a few words */
  const USE = { 'gem:starstone': 'Evolution and Animas', 'cur:fusionStones': 'Fuses pets', af_cat: 'For the trades here', af_cat2: '3 make a Dragonstar Heart', af_part_brinebuck: '3 make an Iron Stone', af_part_reedvolt: '3 make a Moonsilver Stone', af_part_cinderquill: '3 make a Skyglass Shard' };
  E.useOf = id => USE[id] || (id.indexOf('wmat:') === 0 ? 'Upgrades weapons' : id.indexOf('gem:') === 0 ? 'Evolution and Animas' : id.indexOf('af_ref_') === 0 ? '2 make a Phoenix Ember' : '');
  /* the one sentence why a trade cannot be made ('' when it can). Whatever it says, nothing has been taken */
  E.whyNot = (u, q, kept) => {
    if (q.why === 'choice') return 'Choose what you want.'; if (q.why === 'none' || q.why === 'save') return 'This trade is not open right now. Nothing was taken.';
    if (q.why === 'short') { const n = q.need.find(k => k.have < k.n), pool = isPool(n.id), what = k => (pool ? plural(k, u.one, u.many) : plural(k, E.name(n.id)));
      return `Needs ${n.n} ${what(n.n)}, you have ${n.have || 'none'}${pool && kept ? ' besides the kept ones' : pool && E.POOLS[n.id].indexOf(q.choice) >= 0 && E.have(q.choice) ? ' besides the one you chose' : ''}.`; }
    if (q.why === 'full') { const left = q.cap - q.hold, per = q.got[0][1] / q.times; return left < per ? `No room for another ${E.name(q.choice)}: you have ${q.hold}, and ${q.cap} is the most.` : `Room for only ${left} more (${E.name(q.choice)}: ${q.cap} is the most).`; }
    return ''; };

  /* mount the service on a stage's camp; ic(id): an item's picture as HTML (30i3). Returns its off() */
  E.exchangeScreen = (X, made, drawIcon) => {
    const camp = made.camp; if (!camp || !camp.service || typeof arcPanel === 'undefined' || !arcPanel) return () => {};
    let S = null, rest = 0, cssIn = false; const keep = new Set();
    const now = () => performance.now(), here = () => camp.here();
    const css = () => { if (cssIn || document.getElementById('afxCss')) return; cssIn = true; const el = document.createElement('style'); el.id = 'afxCss';
      el.textContent = '.ar-card.afx{animation:none;scroll-padding-bottom:150px}.afx h3{margin:14px 0 6px;font-family:var(--f-display);font-weight:400;font-size:13px;text-align:left;color:var(--muted)}.afx .ico{flex:none;width:30px;height:30px;display:grid;place-items:center}.afx .ico svg,.afx .ico img{width:30px;height:30px;display:block}'
        + '.afx-list{display:grid;gap:7px}.afx-row{display:grid;grid-template-columns:30px minmax(0,1fr) 30px;align-items:center;gap:10px;width:100%;min-height:56px;padding:7px 11px;border:0;border-radius:14px;background:var(--track);color:var(--fg);text-align:left;font:inherit;cursor:pointer}.afx-row b{display:block;font-family:var(--f-display);font-weight:400;font-size:14.5px;line-height:1.2}.afx-row small{display:block;font-size:12px;line-height:1.3;color:var(--muted)}.afx-row.off .ico{opacity:.5}.afx-row.off b{color:var(--muted)}'
        + '.afx-get{display:grid;grid-template-columns:minmax(0,1fr);gap:7px}.afx-get .afx-row{grid-template-columns:30px minmax(0,1fr) auto;border:2.5px solid transparent;padding:5px 9px;min-height:52px}.afx-get .afx-row[aria-pressed=true]{border-color:var(--line);background:var(--paper);box-shadow:0 3px 0 var(--line)}.afx-get .own{font-size:12px;color:var(--muted);text-align:right}'
        + '.afx-pay{display:grid;gap:5px}.afx-pay>div{display:grid;grid-template-columns:30px minmax(0,1fr) auto;align-items:center;gap:10px;min-height:46px;padding:2px 4px 2px 9px;border-radius:12px;background:var(--track);text-align:left}.afx-pay b{display:block;font-weight:600;font-size:13.5px;line-height:1.2}.afx-pay small{display:block;font-size:12px;color:var(--muted)}.afx-pay .keep{min-height:44px;min-width:62px;padding:0 10px;border:0;border-radius:10px;background:none;color:var(--fg);font:inherit;font-size:12.5px;text-decoration:underline;cursor:pointer}.afx-pay .kept{opacity:.6}'
        + '.afx-foot{position:sticky;bottom:-18px;margin:12px -18px -18px;padding:10px 18px 16px;background:var(--paper);border-top:2px solid var(--track)}.afx-foot .ar-row{margin-top:8px}.afx-step{display:flex;align-items:center;justify-content:center;gap:8px}.afx-step .btn{height:44px;min-width:44px;padding:0 12px}.afx-step output{min-width:86px;font-family:var(--f-display);font-size:15px}.afx-say{min-height:34px;margin:8px 0 0;font-size:13px;line-height:1.3;display:grid;place-items:center}.afx-say.good{font-weight:600}.afx .btn[aria-disabled=true]{opacity:.45}.afx-row:focus-visible,.afx .btn:focus-visible,.afx .keep:focus-visible{outline:3px solid var(--coral);outline-offset:2px}';
      document.head.appendChild(el); };
    /* the game's own pictures for its own things, the forest's for the forest's */
    const pic = id => { let h = ''; try { h = id.indexOf('gem:') === 0 ? gemSVG(id.slice(4)) : id.indexOf('wmat:') === 0 ? wepMatSVG(id.slice(5), 30) : id === 'cur:fusionStones' ? ICON.fusion : drawIcon(id); } catch (e) {} return `<span class="ico" aria-hidden="true">${h}</span>`; };
    /* a pool shows as its fullest stack */
    const rep = q => (isPool(q) ? E.POOLS[q].slice().sort((a, b) => E.have(b) - E.have(a))[0] : q);
    const kept = () => Array.from(keep);
    /* the best that could be traded of a row, whatever is chosen (the list) */
    const best = u => { let b = null; for (const o of outs(u)) { const q = E.quote(u.id, o, {}); if (!b || q.max > b.max || (q.max === b.max && b.why === 'full' && q.why === 'short')) b = q; } return b; };
    const quote = () => E.quote(S.id, S.choice, { times: S.times, keep: kept() });
    const open = html => { css(); const old = arcPanel.querySelector('.afx'), top = old && old.dataset.page === (S ? S.id : 'list') ? old.scrollTop : 0, f = document.activeElement && arcPanel.contains(document.activeElement) ? document.activeElement.dataset.afx + '|' + (document.activeElement.dataset.id || '') : ''; arcPanel.innerHTML = html;
      const el = arcPanel.querySelector('.afx'); if (el) el.scrollTop = top; if (f) { const g = Array.from(arcPanel.querySelectorAll('[data-afx]')).find(b => b.dataset.afx + '|' + (b.dataset.id || '') === f); if (g) g.focus({ preventScroll: true }); } };
    const head = t => `<p class="eyebrow">Ancient Forest \u00b7 ${esc(here() ? AF.camps.of(here()).name : 'camp')}</p><h2>${t}</h2>`;

    function list() { S = null; const can = [], not = [];
      for (const u of UI) { const q = best(u), n = q.need[0]; (q.max > 0 ? can : not).push({ u, q, n }); }
      const line = ({ u, q, n }) => { const own = isPool(n.id) ? E.POOLS[n.id].reduce((s, i) => s + E.have(i), 0) : n.have, say = q.max > 0 ? `You have ${own} \u00b7 ${q.max >= 99 ? '99 or more' : q.max} ${plural(q.max, 'trade')}` : q.why !== 'short' ? E.whyNot(u, q) : own >= n.n ? `Needs ${u.take} besides the kind you want.` : `Needs ${n.n}, you have ${own || 'none'}`;
        return `<button class="afx-row${q.max > 0 ? '' : ' off'}" type="button" data-afx="open" data-id="${u.id}">${pic(rep(n.id))}<span><b>${esc(u.take)}</b><small>for ${esc(u.give)}</small><small>${esc(say)}</small></span>${pic(q.choice)}</button>`; };
      const ch = E.choices().length, e = E.eco(), box = e ? e.inbox.length : 0;
      open(`<div class="ar-card af-pause afx" data-page="list">${head('Exchange')}<p class="note">Trade what you gathered for what your pets and weapons need. Nothing here costs coins or crystals.</p>
        ${ch ? `<p class="note"><b>${ch} ${plural(ch, 'reward')} waiting for your choice</b> in the field bag.</p>` : ''}${box ? `<p class="note">${box} ${box > 1 ? 'deliveries wait' : 'delivery waits'} for room in the bag. Trading makes room.</p>` : ''}
        ${can.length ? `<h3>Ready to trade</h3><div class="afx-list">${can.map(line).join('')}</div>` : '<p class="note">Nothing can be traded yet. Mine ore and defeat monsters, then come back to a camp.</p>'}
        ${not.length ? `<h3>Not enough yet</h3><div class="afx-list">${not.map(line).join('')}</div>` : ''}
        <div class="afx-foot"><div class="ar-row" style="margin-top:0"><button class="btn" type="button" data-af="back">Back</button><button class="btn" type="button" data-af="svc" data-k="afbag">Field bag</button></div></div></div>`); }

    function trade(id) { const u = row(id); if (!u) return list(); const o = outs(u); if (!S || S.id !== id) S = { id, choice: o.length === 1 ? o[0] : null, times: 1, tx: AF.tx.next('ex'), msg: '', good: false }; page(); }
    function page() { const u = row(S.id), x = exOf(S.id), q0 = S.choice ? quote() : null;
      if (q0 && q0.max > 0 && S.times > q0.max) { S.times = q0.max; return page(); }
      const q = q0 || { why: 'choice', max: 0, times: 1, paid: null }, pays = new Map(q.paid || []), per = x.in[0][1];
      const get = outs(u).map(o => { const n = ((x.outN && x.outN[o]) || x.n) * S.times, on = o === S.choice; return `<button class="afx-row" type="button" data-afx="get" data-id="${o}" aria-pressed="${on}">${pic(o)}<span><b>${n > 1 ? n + ' \u00d7 ' : ''}${esc(E.name(o))}</b><small>${esc(E.useOf(o))}</small></span><span class="own">you have<br>${E.have(o)}</span></button>`; }).join('');
      const pay = x.in.map(([p]) => { if (!isPool(p)) return `<div>${pic(p)}<span><b>${per * S.times} \u00d7 ${esc(E.name(p))}</b><small>you have ${E.have(p)}</small></span></div>`;
        const own = E.POOLS[p].filter(i => E.have(i) > 0); if (!own.length) return `<div style="grid-template-columns:minmax(0,1fr)"><span><small>You have no ${esc(u.many)} yet.</small></span></div>`;
        return own.map(i => { const k = keep.has(i), same = i === S.choice, n = pays.get(i) || 0; return `<div class="${k || same ? 'kept' : ''}">${pic(i)}<span><b>${n ? n + ' \u00d7 ' : ''}${esc(E.name(i))}</b><small>you have ${E.have(i)}${same ? ' \u00b7 the one you chose' : k ? ' \u00b7 kept' : n ? '' : q.paid ? ' \u00b7 not used' : ''}</small></span>${same ? '' : `<button class="keep" type="button" data-afx="keep" data-id="${i}" aria-pressed="${k}" aria-label="${k ? 'Use' : 'Keep'} ${esc(E.name(i))}">${k ? 'Use' : 'Keep'}</button>`}</div>`; }).join(''); }).join('');
      const used = x.in.some(([p]) => isPool(p) && E.POOLS[p].some(i => keep.has(i) && E.have(i))), why = E.whyNot(u, q, used), say = S.msg && S.good ? S.msg + (why ? ' ' + why : '') : why || S.msg;
      open(`<div class="ar-card af-pause afx" data-page="${S.id}">${head(esc(u.take))}<p class="note">for ${esc(u.give)}</p>
        <h3>You get</h3><div class="afx-get" role="group" aria-label="You get">${get}</div>
        <h3>You give${isPool(x.in[0][0]) ? ` ${per * S.times} of these` : ''}</h3><div class="afx-pay">${pay}</div>
        <div class="afx-foot"><div class="afx-step"><button class="btn" type="button" data-afx="less" aria-label="Fewer trades"${S.times <= 1 ? ' aria-disabled="true"' : ''}>\u2212</button><output>${S.times} ${plural(S.times, 'trade')}</output><button class="btn" type="button" data-afx="more" aria-label="More trades"${S.times >= q.max ? ' aria-disabled="true"' : ''}>+</button><button class="btn" type="button" data-afx="max"${q.max <= 1 || S.times >= q.max ? ' aria-disabled="true"' : ''}>Max${q.max > 1 ? ' ' + q.max : ''}</button></div>
        <p class="afx-say${S.msg && S.good ? ' good' : ''}" role="status">${esc(say || 'Ready.')}</p>
        <div class="ar-row"><button class="btn" type="button" data-afx="list">Back</button><button class="btn primary" type="button" data-afx="do"${q.ok && here() ? '' : ' aria-disabled="true"'}>Trade</button></div></div></div>`); }

    const play = n => { try { (sfx[n] || sfx.boop)(); } catch (e) {} };
    function make() { if (now() < rest) return; const u = row(S.id);
      if (!here()) { S.msg = 'Trades are made at a camp. Nothing was taken.'; S.good = false; play('wrong'); return page(); }
      const q = S.choice ? quote() : null; if (!q || !q.ok) { S.msg = ''; play('wrong'); return page(); }
      /* what is paid is what was shown: the plan of the quote on the screen */
      const r = E.exchange(S.id, S.choice, { times: S.times, pay: q.paid, keep: kept(), tx: S.tx }); rest = now() + DEB; S.tx = AF.tx.next('ex');
      if (r.ok) { const [id, n] = r.got[0]; E.claim(); if (AF.tx.commit) AF.tx.commit(); S.good = true; S.msg = `Done: ${n} \u00d7 ${E.name(id)}. You have ${E.have(id)} now.`; S.times = 1; play('chirp'); try { updateHud(); } catch (e) {} }
      else { S.good = false; S.msg = r.why === 'dup' ? 'That trade was already made.' : E.whyNot(u, Object.assign({}, quote(), { why: r.why })); play('wrong'); }
      page(); }
    const fn = ev => { const b = ev.target.closest && ev.target.closest('[data-afx]'); if (!b || !arcPanel.contains(b)) return; const k = b.dataset.afx, id = b.dataset.id, off = b.getAttribute('aria-disabled') === 'true';
      if (k === 'list') { play('boop'); return list(); } if (k === 'open') { play('boop'); return trade(id); } if (!S) return;
      if (k === 'do') return make(); if (off) return; S.msg = ''; S.good = false;
      if (k === 'get') S.choice = id; else if (k === 'keep') { if (keep.has(id)) keep.delete(id); else keep.add(id); }
      else if (k === 'less') S.times = Math.max(1, S.times - 1); else if (k === 'more' || k === 'max') { const m = S.choice ? quote().max : 1; S.times = Math.max(1, k === 'max' ? m : Math.min(m, S.times + 1)); }
      play('boop'); page(); };
    arcPanel.addEventListener('click', fn);
    const off = camp.service({ key: 'afex', label: 'Exchange', note: 'Trade gems, parts, catalysts and trophies', ready: () => true, open: () => { E.claim(); list(); } });
    return () => { arcPanel.removeEventListener('click', fn); if (off) off(); };
  };
})();
