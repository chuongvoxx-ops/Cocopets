/* ---------- the Shop: the merchant's room every house has. Everything that can be bought is here in one place: crystals,
   treasure boxes and eggs (test purchases), Fusion Stones, the special foods that level pets and deepen their bond, the
   farm's food and energy drinks, and the way to the furniture catalogue. Bought food goes to the pantry, where any pet
   can have it: the one you play from the Feed tray, any other from Team ---------- */
// c: coins each, cr: crystals each
const SHOP_FOOD = {
  levels: [{ k: 'ambrosia', c: 150 }, { k: 'honeycomb', c: 250 }, { k: 'feast', cr: 600 }],
  bond: [{ k: 'hearttart', c: 400 }, { k: 'sundae', c: 600 }],
  pantry: [{ k: 'sunberry', c: 20 }, { k: 'carrot', c: 40 }, { k: 'pumpkin', c: 80 }, { k: 'starfruit', c: 220 }, { k: 'soda', c: 60 }, { k: 'tea', c: 150 }],
};
const SHOP_ITEMS = [].concat(SHOP_FOOD.levels, SHOP_FOOD.bond, SHOP_FOOD.pantry);
const SHOP_WHAT = {
  ambrosia: 'A third of the way to your pet\'s next level, at any level',
  honeycomb: 'Half of the way to your pet\'s next level, at any level',
  feast: 'Twenty pet levels at once, progress kept',
  hearttart: 'Two whole bond levels, progress kept',
  sundae: 'Three whole bond levels, progress kept',
  sunberry: 'Food and a little bond', carrot: 'Food and bond', pumpkin: 'A big meal and bond', starfruit: 'Joy and a lot of bond',
  soda: '+40 energy for adventures', tea: '+100 energy for adventures',
};
/* (v718: the food page is the Collection's Food, 22e; eggs and Blank Cards its Treasures) */
function openSupply(section) { openColl(section === 'blanks' || section === 'eggs' ? 'gifts' : 'food'); }
function shopBuy(k, n) {
  const it = SHOP_ITEMS.find(x => x.k === k); if (!it || !st) return;
  n = Math.max(1, Math.min(99, n | 0 || 1));
  const cost = (it.cr || it.c) * n, key = it.cr ? 'crystals' : 'coins', have = st[key] || 0, name = SNACKS[k].name;
  if (have < cost) { sfx.wrong(); toast(`${n} ${name} cost${n > 1 ? '' : 's'} ${fmtNum(cost)} ${key}. You have ${fmtNum(have)}.`); return; }
  st[key] = have - cost; st.pantry[k] = Math.min(999, (st.pantry[k] || 0) + n);
  sfx.coin(); toast(`${n} ${name} put in the pantry`); updateHud(); saveSoon(); if (sheetKind === 'coll') renderColl();
}
