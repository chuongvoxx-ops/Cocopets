/* (v626 HS: the house's furniture, its art and prices, the decor categories and the wall-and-floor themes went with the
   house; what was here before the food was all theirs) */
/* ---------- food ---------- */
const SNACKS = {
  berries: { name: 'Berries', food: 22, joy: 3, cost: 0 },
  fish: { name: 'Fish', food: 34, joy: 4, cost: 0 },
  cookie: { name: 'Cookie', food: 9, joy: 12, cost: 0 },
  cake: { name: 'Party cake', food: 30, joy: 25, cost: 25 },
  /* grown on the farm: packed with growth, so they add a lot of bond */
  sunberry: { name: 'Sunberries', food: 16, joy: 6, cost: 0, farm: true, xp: 10 },
  carrot: { name: 'Carrots', food: 26, joy: 4, cost: 0, farm: true, xp: 18 },
  pumpkin: { name: 'Pumpkin', food: 42, joy: 10, cost: 0, farm: true, xp: 40 },
  starfruit: { name: 'Starfruit', food: 24, joy: 25, cost: 0, farm: true, xp: 150 },
  /* special foods, bought in the Shop, found in treasure boxes and dropped in the Tower. Ambrosia, a honey-gold nectar,
     feeds a pet a third of the way to its next level whatever level it is; moon honeycomb half the way; a grand feast
     twenty whole pet levels at once. A heart tart is two whole bond levels, a kindred sundae three. (A pet's level is
     the one it fights at in the Tower: these raise the pet, never the Tower's floors) */
  ambrosia: { name: 'Ambrosia', food: 20, joy: 14, cost: 0, rare: true, lvFrac: 1 / 3 },
  honeycomb: { name: 'Moon honeycomb', food: 22, joy: 16, cost: 0, rare: true, lvFrac: 1 / 2 },
  feast: { name: 'Grand feast', food: 60, joy: 30, cost: 0, rare: true, lvAdd: 20 },
  hearttart: { name: 'Heart tart', food: 18, joy: 30, cost: 0, rare: true, bondLv: 2 },
  sundae: { name: 'Kindred sundae', food: 20, joy: 40, cost: 0, rare: true, bondLv: 3 },
  /* energy drinks come in gift boxes */
  soda: { name: 'Star soda', food: 3, joy: 8, cost: 0, drink: true, energy: 40 },
  tea: { name: 'Comet tea', food: 3, joy: 6, cost: 0, drink: true, energy: 100 },
};
const PANTRY_KEYS = ['sunberry', 'carrot', 'pumpkin', 'starfruit', 'ambrosia', 'honeycomb', 'feast', 'hearttart', 'sundae', 'soda', 'tea'];
/* the special foods, in the order they are shown */
const SPECIAL_FOODS = ['ambrosia', 'honeycomb', 'feast', 'hearttart', 'sundae'];
/* Tower experience a meal gives the pet that eats it: food levels pets up outside combat */
const FOOD_DXP = { berries: 8, fish: 12, cookie: 4, cake: 24, sunberry: 16, carrot: 28, pumpkin: 55, starfruit: 190, soda: 3, tea: 5 };
/* ambrosia and honeycomb scale with the level (a third or a half of what the next level needs, rounded up); a grand feast
   is all the experience of the next twenty levels, so the pet keeps its progress into the level it reaches */
const foodXP = (k, p) => {
  const s = SNACKS[k], q = p || st, L = (q && q.dlv) || 1;
  if (s && s.lvAdd) { let x = 0; for (let i = 0; i < s.lvAdd && L + i < DLV_MAX; i++) x += dunXpNeed(L + i); return x; }
  return s && s.lvFrac ? Math.ceil(dunXpNeed(L) * s.lvFrac) : (FOOD_DXP[k] || 5);
};
/* what a food does, in a few words for its button */
function foodEffect(k, p) { const s = SNACKS[k]; if (!s) return ''; if (s.bondLv) return `+${s.bondLv} bond levels`; if (s.lvAdd) return `+${s.lvAdd} pet levels`; if (s.lvFrac) return `+${s.lvFrac === 0.5 ? '½' : '⅓'} level · ${fmtNum(foodXP(k, p))} XP`; return `+${fmtNum(foodXP(k, p))} XP`; }
const FOOD_DROPS = [['sunberry', 50], ['carrot', 30], ['pumpkin', 15], ['starfruit', 5], ['ambrosia', 1.5], ['honeycomb', 0.8], ['hearttart', 1.5], ['sundae', 0.5]];
/* what a beaten boss leaves behind: richer food, with a real shot at ambrosia */
const BOSS_FOOD = [['carrot', 28], ['pumpkin', 36], ['starfruit', 26], ['ambrosia', 10], ['honeycomb', 7], ['hearttart', 10], ['sundae', 4], ['feast', 1.2]];
const CROPS = {
  sunberry: { name: 'Sunberries', seed: 20, hours: 0.5, yield: 3 },
  carrot: { name: 'Carrots', seed: 45, hours: 2, yield: 3 },
  pumpkin: { name: 'Pumpkin', seed: 90, hours: 6, yield: 2 },
  starfruit: { name: 'Starfruit', seed: 160, hours: 12, yield: 1 },
};
/* the town kitchen's recipes (24d-hub-facilities): crops from the pantry go in, a special food already in the game comes
   out, after real cooking time. Each dish turns cheap harvests into the foods the Shop sells for far more, so the farm
   loop (seed → plant → water → harvest → cook → feed) pays: `in` { crop: n } is taken from st.pantry, `out` [food, n] is
   added to it, `secs` is the real time it cooks, `line` says what the dish does (its food's foodEffect text follows) */
const RECIPES = {
  jam:   { name: 'Sunberry jam',   in: { sunberry: 3 },             out: ['ambrosia', 1],  secs: 30, line: 'A golden spoonful: a third of a pet level' },
  stew:  { name: 'Carrot stew',    in: { carrot: 2, sunberry: 1 },  out: ['honeycomb', 1], secs: 45, line: 'Slow and sweet: half a pet level, and a happy pet' },
  pie:   { name: 'Pumpkin pie',    in: { pumpkin: 1, sunberry: 2 }, out: ['hearttart', 1], secs: 60, line: 'Baked with care: two whole bond levels' },
  tart:  { name: 'Starfruit tart', in: { starfruit: 1, pumpkin: 1 }, out: ['sundae', 1],   secs: 90, line: 'The kitchen\'s finest: three whole bond levels' },
  salad: { name: 'Garden salad',   in: { carrot: 2, pumpkin: 1 },   out: ['tea', 2],       secs: 40, line: 'Crisp and bright: two comet teas, +100 energy each' },
};
const RECIPE_ORDER = ['jam', 'stew', 'pie', 'tart', 'salad'];
const SOL = 'stroke="var(--pet-line)" stroke-width="2.2" stroke-linejoin="round"';
const SNACK_SVG = {
  berries: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M19 12C18 7 22 3.5 28 4.5C27 9 24 12 19 12Z" fill="#7CC46E" ${SOL}/><circle cx="14" cy="26" r="7.5" fill="#D9487E" ${SOL}/><circle cx="26" cy="26" r="7.5" fill="#D9487E" ${SOL}/><circle cx="20" cy="17" r="7.5" fill="#E85C8F" ${SOL}/><g fill="#FFFFFF" opacity=".7"><circle cx="11.5" cy="23.5" r="1.8"/><circle cx="23.5" cy="23.5" r="1.8"/><circle cx="17.5" cy="14.5" r="1.8"/></g></svg>`,
  fish: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M28 21L36.5 14L35.5 28Z" fill="#5E9ED6" ${SOL}/><path d="M5 21C9 12 22 11 29 21C22 31 9 30 5 21Z" fill="#7DB8E8" ${SOL}/><path d="M14 15.5C16 19 16 23 14 26.5" fill="none" ${SOL}/><circle cx="10" cy="19.5" r="1.8" fill="var(--pet-line)"/></svg>`,
  cookie: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="22" r="14" fill="#E7B46C" ${SOL}/><g fill="#6B4428"><circle cx="15" cy="17" r="2.2"/><circle cx="25" cy="19" r="2"/><circle cx="18" cy="27" r="2.3"/><circle cx="26.5" cy="27" r="1.8"/><circle cx="12" cy="24" r="1.6"/></g></svg>`,
  cake: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 24H34V34Q34 36 32 36H8Q6 36 6 34Z" fill="#F7E3C4" ${SOL}/><path d="M6 24Q6 16 20 16Q34 16 34 24Z" fill="#FF8FB1" ${SOL}/><path d="M8 24q3 4 6 0q3 4 6 0q3 4 6 0q3 4 6 0" fill="#FF8FB1" ${SOL}/><path d="M20 16V9" stroke="var(--pet-line)" stroke-width="2.4"/><path d="M20 4Q23 7 20 9Q17 7 20 4Z" fill="#FFD447" ${SOL}/></svg>`,
  sunberry: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M19 12C18 7 22 3.5 28 4.5C27 9 24 12 19 12Z" fill="#7CC46E" ${SOL}/><circle cx="14" cy="26" r="7.5" fill="#FFAA3D" ${SOL}/><circle cx="26" cy="26" r="7.5" fill="#FFAA3D" ${SOL}/><circle cx="20" cy="17" r="7.5" fill="#FFC45C" ${SOL}/><g fill="#FFFFFF" opacity=".75"><circle cx="11.5" cy="23.5" r="1.8"/><circle cx="23.5" cy="23.5" r="1.8"/><circle cx="17.5" cy="14.5" r="1.8"/></g></svg>`,
  carrot: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 10Q16 2 11 4Q15 6 18 11M20 10Q24 1 29 4Q25 6 22 11" fill="#5FB85A" ${SOL}/><path d="M20 37L11 15Q20 8 29 15Z" fill="#FF9F43" ${SOL}/><path d="M14 20h6M16 26h5M18 31h3" stroke="#D9772E" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  pumpkin: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 13Q20 6 26 4" fill="none" stroke="#5FB85A" stroke-width="3.2" stroke-linecap="round"/><ellipse cx="20" cy="24" rx="16" ry="12" fill="#FF9F43" ${SOL}/><path d="M14 13Q10 24 14 35M26 13Q30 24 26 35M20 12V36" fill="none" stroke="#D9772E" stroke-width="1.8"/></svg>`,
  starfruit: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${starPath(20, 22, 15)}" fill="#FFE37A" ${SOL}/><circle cx="20" cy="22" r="4.2" fill="#FFF6C4"/><path d="M22 8Q25 2 31 3Q28 8 22 9Z" fill="#5FB85A" ${SOL}/><circle cx="15" cy="19" r="1.5" fill="#FFFFFF"/></svg>`,
  ambrosia: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 10h14v4q6 3 6 11q0 11-13 11T7 25q0-8 6-11z" fill="#FFC45C" ${SOL}/><path d="M12 6h16v5H12z" fill="#C98A12" ${SOL}/><path d="M10 23q10-6 20 0" fill="none" stroke="#FFF3B0" stroke-width="2.4" stroke-linecap="round"/><path d="${starPath(20, 26, 4)}" fill="#FFFFFF" opacity=".9"/><circle cx="14" cy="18" r="1.5" fill="#FFFFFF"/></svg>`,
  honeycomb: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 6L31.3 12.5V25.5L20 32L8.7 25.5V12.5Z" fill="#FFC23D" ${SOL}/><g fill="#E8A21C" stroke="#B87A0E" stroke-width="1.3" stroke-linejoin="round"><path d="M15 12.6l3.6 2.1v4.2L15 21l-3.6-2.1v-4.2z"/><path d="M25 12.6l3.6 2.1v4.2L25 21l-3.6-2.1v-4.2z"/><path d="M20 20.6l3.6 2.1v4.2L20 29l-3.6-2.1v-4.2z"/></g><path d="M12 31q1.2 6 3.2 0" fill="#FFC23D" ${SOL}/><path d="M29.5 3.2a5.2 5.2 0 1 0 5.6 7.2a4 4 0 1 1-5.6-7.2z" fill="#FFF6D0" ${SOL}/><circle cx="13.5" cy="10.5" r="1.4" fill="#FFFFFF"/></svg>`,
  feast: `<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="31" rx="17" ry="5.5" fill="#F4F0FF" ${SOL}/><ellipse cx="20" cy="30.5" rx="12" ry="3" fill="#E2DAF5"/><path d="M8 29q-1-12 12-14q13 1 12 14z" fill="#D9772E" ${SOL}/><path d="M12.5 23q3-5 9-5.5" fill="none" stroke="#F2A65A" stroke-width="2.4" stroke-linecap="round"/><path d="M27 17l5-5" stroke="var(--pet-line)" stroke-width="5" stroke-linecap="round"/><path d="M27 17l5-5" stroke="#FFF8EC" stroke-width="2.4" stroke-linecap="round"/><circle cx="33" cy="10.5" r="2.6" fill="#FFF8EC" ${SOL}/><path d="${starPath(10, 9, 4.6)}" fill="#FFD447" ${SOL}/><path d="M17 11q-2-3 0-6M22 11q-2-3 0-6" fill="none" stroke="#9FC2E8" stroke-width="2" stroke-linecap="round"/></svg>`,
  hearttart: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 35C8 27 4 20.5 4 14.5a8 8 0 0 1 16-3.2a8 8 0 0 1 16 3.2C36 20.5 32 27 20 35Z" fill="#E7B46C" ${SOL}/><path d="M20 29.5C12.5 24.5 9.5 20 9.5 16.2a4.8 4.8 0 0 1 10.5-1.6a4.8 4.8 0 0 1 10.5 1.6C30.5 20 27.5 24.5 20 29.5Z" fill="#FF6B9A" stroke="#C9356E" stroke-width="1.4" stroke-linejoin="round"/><g fill="#FFFFFF"><circle cx="14.5" cy="17" r="1.6"/><circle cx="24" cy="19.5" r="1.1"/><circle cx="19" cy="23.5" r="1"/></g></svg>`,
  sundae: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8.5 22H31.5L26.5 31H13.5Z" fill="#DFF6FF" ${SOL}/><path d="M18 31h4v3.5h-4z" fill="#DFF6FF" ${SOL}/><ellipse cx="20" cy="35.5" rx="7" ry="2" fill="#DFF6FF" ${SOL}/><circle cx="14" cy="19" r="5.6" fill="#FF9BD2" ${SOL}/><circle cx="26" cy="19" r="5.6" fill="#B8A3F2" ${SOL}/><circle cx="20" cy="13.5" r="6" fill="#FFF3E0" ${SOL}/><path d="M20 7.5q1-4 4-5" fill="none" stroke="#5FB85A" stroke-width="2" stroke-linecap="round"/><circle cx="20" cy="7" r="2.8" fill="#FF4D6D" ${SOL}/><path d="M14 26.5c-1.6-1-2.4-1.8-2.4-2.8a1.2 1.2 0 0 1 2.4-.4a1.2 1.2 0 0 1 2.4.4c0 1-.8 1.8-2.4 2.8z" fill="#FF6B9A"/><circle cx="18" cy="11.5" r="1.3" fill="#FFFFFF"/></svg>`,
  star: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${starPath(20, 20, 15)}" fill="#FFD447" ${SOL}/><circle cx="16" cy="18" r="1.5" fill="var(--pet-line)"/><circle cx="24" cy="18" r="1.5" fill="var(--pet-line)"/></svg>`,
  sock: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M14 4H26V22L30 28Q32 34 26 35H12Q7 35 8 30L14 22Z" fill="#B8A3F2" ${SOL}/><path d="M14 9H26M14 14H26" stroke="#FFFFFF" stroke-width="2.4"/></svg>`,
  soda: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M16 3.5h8v6.5l3.5 4.5v19q0 3-3 3h-9q-3 0-3-3v-19l3.5-4.5z" fill="#7FD3F2" ${SOL}/><path d="M16 3.5h8v3.5h-8z" fill="#FF6F59" ${SOL}/><path d="M12.5 19h15v9h-15z" fill="#FFFDF8" ${SOL}/><path d="${starPath(20, 23.5, 4.2)}" fill="#FFD447" stroke="var(--pet-line)" stroke-width="1.4" stroke-linejoin="round"/><path d="M15 12.5l1.5-2" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/></svg>`,
  tea: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M27 18h3q4 0 4 4t-4 4h-2" fill="none" ${SOL}/><path d="M7 15h22v9q0 10-11 10T7 24z" fill="#B983F5" ${SOL}/><path d="M11 18.5h14v3H11z" fill="#6E45B8"/><path d="${starPath(18, 26.5, 3.6)}" fill="#FFE37A" stroke="var(--pet-line)" stroke-width="1.3" stroke-linejoin="round"/><path d="M14 11q-2-3 1-5.5M20 11q-2-3 1-6.5" fill="none" stroke="#9FD8F0" stroke-width="2.4" stroke-linecap="round"/><circle cx="25.5" cy="6.5" r="2.4" fill="#FFE37A" ${SOL}/></svg>`,
};
/* (v626 HS: the room's toys and props, the ball, the dig mound, the tub and shower, and the room's activities list, went
   with the house; the tricks stay listed: older pets' saved tricks are kept) */
const TRICKS = [
  { id: 'jump', name: 'Jump', how: 'Swipe up', stage: 1 },
  { id: 'spin', name: 'Spin', how: 'Draw a circle', stage: 2 },
  { id: 'roll', name: 'Roll over', how: 'Swipe down', stage: 3 },
  { id: 'five', name: 'High five', how: 'Double-tap your pet', stage: 3 },
  { id: 'flip', name: 'Backflip', how: 'Swipe up mid-jump', stage: 4 },
  { id: 'float', name: 'Float', how: 'Long swipe up', stage: 5 },
  { id: 'starfall', name: 'Starfall', how: 'Draw two circles', stage: 7 },
];

/* ---------- interface icons ---------- */
const IS = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const ICON = {
  bowl: `<svg ${IS}><path d="M4.5 11c.5 4.6 3.5 8 7.5 8s7-3.4 7.5-8z" fill="var(--food)"/><path d="M3 11h18"/><circle cx="9" cy="7.6" r="1.4"/><circle cx="12.5" cy="5.6" r="1.4"/><circle cx="15.2" cy="8.2" r="1.4"/></svg>`,
  ball: `<svg ${IS}><circle cx="12" cy="12" r="8.5" fill="#D4E85B"/><path d="M4.6 8.2c3.4 2 3.4 5.6 0 7.6M19.4 8.2c-3.4 2-3.4 5.6 0 7.6"/></svg>`,
  heart: `<svg ${IS}><path d="M12 20s-7.5-4.6-7.5-10.2A4.1 4.1 0 0 1 12 7.4a4.1 4.1 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z" fill="var(--joy)"/></svg>`,
  bolt: `<svg ${IS}><path d="M13.5 2.5 5 13.5h6l-1 8 8.5-11h-6z" fill="var(--zap)"/></svg>`,
  drop: `<svg ${IS}><path d="M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z" fill="var(--soap)"/><path d="M9.5 14.5a2.6 2.6 0 0 0 2 2.4"/></svg>`,
  sponge: `<svg ${IS}><rect x="3.5" y="9" width="17" height="10" rx="3" fill="var(--gold)"/><circle cx="8" cy="13" r="1"/><circle cx="12.5" cy="15.5" r="1"/><circle cx="16" cy="12.5" r="1"/><circle cx="7" cy="5.5" r="2" fill="var(--soap)"/><circle cx="12" cy="4.5" r="1.4" fill="var(--soap)"/></svg>`,
  sofa: `<svg ${IS}><path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3" fill="var(--coral-soft)"/><path d="M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z" fill="var(--coral)"/><path d="M5 17v2M19 17v2"/></svg>`,
  card: `<svg ${IS}><rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="var(--coral-soft)"/><circle cx="8.5" cy="11" r="2"/><path d="M5.8 15.6c.6-1.4 1.6-2.1 2.7-2.1s2.1.7 2.7 2.1M14 10h4M14 13.6h3"/></svg>`,
  team: `<svg ${IS}><circle cx="6.4" cy="10.6" r="2.6" fill="var(--coral-soft)"/><circle cx="17.6" cy="10.6" r="2.6" fill="var(--coral-soft)"/><circle cx="12" cy="8.4" r="3.1" fill="var(--gold)"/><path d="M2.6 19.4c.5-2.6 2-4 3.8-4M21.4 19.4c-.5-2.6-2-4-3.8-4M7 20c.7-3 2.6-4.6 5-4.6s4.3 1.6 5 4.6"/></svg>`,
  moon: `<svg ${IS}><path d="M19 14.6A7.6 7.6 0 0 1 9.4 5a7.6 7.6 0 1 0 9.6 9.6z" fill="var(--lilac)"/></svg>`,
  sun: `<svg ${IS}><circle cx="12" cy="12" r="4" fill="var(--gold)"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5"/></svg>`,
  dots: `<svg ${IS}><circle cx="5" cy="12" r="2.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="2.2" fill="currentColor" stroke="none"/></svg>`,
  brush: `<svg ${IS}><rect x="3" y="12" width="18" height="5" rx="2" fill="var(--brass)"/><path d="M5 12V7M8 12V6M11 12V7M14 12V6M17 12V7"/></svg>`,
  bath: `<svg ${IS}><path d="M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z" fill="#FFFFFF"/><path d="M6 19l-1 2M18 19l1 2M6 12V6a2 2 0 0 1 4 0"/><circle cx="14" cy="7" r="1.6" fill="var(--soap)"/><circle cx="17.5" cy="9" r="1.2" fill="var(--soap)"/></svg>`,
  coin: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#FFC83D" stroke="var(--pet-line)" stroke-width="2"/><circle cx="12" cy="12" r="6" fill="none" stroke="#E0A11B" stroke-width="1.6"/><path d="M9.5 9.2q1-1.4 2.5-1.4M12 8v8" stroke="#B9800F" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  pearl: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#EDE6FF" stroke="var(--pet-line)" stroke-width="2"/><path d="M15.5 6.8a6 6 0 0 1 2.4 5" fill="none" stroke="#B9A6E8" stroke-width="2" stroke-linecap="round"/><circle cx="9" cy="9" r="2.4" fill="#FFFFFF"/></svg>`,
  cal: `<svg ${IS}><rect x="3.5" y="5" width="17" height="15" rx="3" fill="var(--coral-soft)"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><ellipse cx="12" cy="16" rx="2.1" ry="1.7" fill="currentColor" stroke="none"/><circle cx="9" cy="13.1" r=".95" fill="currentColor" stroke="none"/><circle cx="12" cy="12.2" r=".95" fill="currentColor" stroke="none"/><circle cx="15" cy="13.1" r=".95" fill="currentColor" stroke="none"/></svg>`,
  close: `<svg ${IS} stroke-width="2.6"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
  down: `<svg ${IS} stroke-width="2.6"><path d="M6 9l6 6 6-6"/></svg>`,
  up: `<svg ${IS} stroke-width="2.6"><path d="M6 15l6-6 6 6"/></svg>`,
  hand: `<svg ${IS}><path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V11M11 10.5V5a1.5 1.5 0 0 1 3 0v5.5M14 10.5V7a1.5 1.5 0 0 1 3 0v6c0 4-2.5 7-6 7-2.5 0-4-1.5-5.5-3.5L4 14.2a1.5 1.5 0 0 1 2.3-1.9L8 14"/></svg>`,
  bubbles: `<svg ${IS}><circle cx="9" cy="14" r="5.5" fill="#E6F6FF"/><circle cx="16.5" cy="8" r="3.5" fill="#E6F6FF"/><circle cx="18" cy="17" r="2" fill="#E6F6FF"/><path d="M7 12.5a2 2 0 0 1 2-2"/></svg>`,
  basket: `<svg ${IS}><path d="M4 10h16l-2 9H6z" fill="var(--brass)"/><path d="M8 10l3-6M16 10l-3-6"/><circle cx="12" cy="8" r="2" fill="var(--joy)"/></svg>`,
  shovel: `<svg ${IS}><path d="M14 4l6 6" /><path d="M17 7l-7 7" /><path d="M10.5 13.5l-2.5-2.5-4 4c-1 1-1 3 0 4s3 1 4 0z" fill="#9C7149"/></svg>`,
  star: `<svg ${IS}><path d="${starPath(12, 12, 9)}" fill="var(--gold)"/></svg>`,
  eye: `<svg ${IS}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" fill="var(--coral-soft)"/><circle cx="12" cy="12" r="3"/></svg>`,
  paw: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><ellipse cx="12" cy="15.5" rx="4.6" ry="3.8"/><circle cx="6.5" cy="10" r="2"/><circle cx="10" cy="7" r="2"/><circle cx="14" cy="7" r="2"/><circle cx="17.5" cy="10" r="2"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10 4.5 19 3v11.5a2.8 2.3 0 1 1-1.8-2.1V7.2L11.8 8v9a2.8 2.3 0 1 1-1.8-2.1z"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c.6 4.8 2.2 7.4 7 8-4.8.6-6.4 3.2-7 8-.6-4.8-2.2-7.4-7-8 4.8-.6 6.4-3.2 7-8z" fill="var(--gold)" stroke="var(--pet-line)" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  heartFx: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.4A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 2.5c0 5.8-7.5 10.4-7.5 10.4z" fill="var(--joy)" stroke="var(--pet-line)" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  widget: `<svg ${IS}><rect x="3" y="3" width="8" height="8" rx="2" fill="var(--coral-soft)"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="18" height="8" rx="2" fill="var(--brass-hi)"/></svg>`,
  dice: `<svg ${IS}><rect x="4" y="4" width="16" height="16" rx="4" fill="var(--paper)"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/></svg>`,
  map: `<svg ${IS}><path d="M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2z" fill="var(--brass-hi)"/><path d="M9 4.5v13M15 6.5v13"/><circle cx="17.6" cy="9.5" r="1.3" fill="var(--coral)"/></svg>`,
  wrench: `<svg ${IS}><path d="M14.5 4a4.5 4.5 0 0 0-4.2 6.1L4 16.4a2 2 0 0 0 2.8 2.8l6.3-6.3A4.5 4.5 0 0 0 19.4 8.6l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6A4.5 4.5 0 0 0 14.5 4z" fill="var(--brass)"/></svg>`,
  planet: `<svg ${IS}><circle cx="11.5" cy="12.5" r="6" fill="var(--lilac)"/><path d="M2.6 16c-.9-1.9 3.2-4.7 8.8-6.5s10.4-1.9 9.6.1-3.6 3.6-8.9 5.4S3.5 17.9 2.6 16z"/><path d="M18.5 3.2l.6 1.7 1.7.6-1.7.6-.6 1.7-.6-1.7-1.7-.6 1.7-.6z" fill="var(--gold)" stroke-width="1.2"/></svg>`,
  trophy: `<svg ${IS}><path d="M7 4h10v5a5 5 0 0 1-10 0z" fill="var(--gold)"/><path d="M7 6H4.5a2.5 2.5 0 0 0 3 3.6M17 6h2.5a2.5 2.5 0 0 1-3 3.6M12 14v3M8.5 20h7l-1-3h-5z"/></svg>`,
  lock: `<svg ${IS}><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="var(--brass-hi)"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.5" r="1.4" fill="currentColor"/></svg>`,
  play: `<svg ${IS}><path d="M8 5.5v13l10-6.5z" fill="var(--coral)"/></svg>`,
  pause: `<svg ${IS} stroke-width="2.4"><path d="M9 6v12M15 6v12"/></svg>`,
  back: `<svg ${IS} stroke-width="2.6"><path d="M15 6l-6 6 6 6"/></svg>`,
  next: `<svg ${IS} stroke-width="2.6"><path d="M9 6l6 6-6 6"/></svg>`,
  house: `<svg ${IS}><path d="M3.5 11.5 12 4l8.5 7.5" /><path d="M5.5 10v10h13V10" fill="var(--coral-soft)"/><path d="M10 20v-5.5h4V20"/><path d="M16 6.5V4h2.5v4.6"/></svg>`,
  leaf: `<svg ${IS}><path d="M5 19C5 10 11 5 20 4c0 9-5 15-14 15z" fill="#8FD9B6"/><path d="M5 19 13 11"/></svg>`,
  sprout: `<svg ${IS}><path d="M12 20v-8"/><path d="M12 12C12 8 9 6 5 6c0 4 3 6 7 6z" fill="#8FD9B6"/><path d="M12 13c0-4 3-6 7-6 0 4-3 6-7 6z" fill="#8FD9B6"/><path d="M7 20h10"/></svg>`,
  egg: `<svg ${IS}><path d="M12 3c3.6 0 6.5 5.5 6.5 10a6.5 6.5 0 0 1-13 0C5.5 8.5 8.4 3 12 3z" fill="#FFF6E6"/><circle cx="10" cy="10" r="1.4" fill="var(--coral)" stroke="none"/><circle cx="14.5" cy="14" r="1.4" fill="#86C8F2" stroke="none"/></svg>`,
  can: `<svg ${IS}><path d="M5 10h10v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" fill="#86C8F2"/><path d="M15 12l5-4M8 10V7h4v3"/><path d="M21 6.5v.01M19.5 4.5v.01" stroke-width="2.6"/></svg>`,
  plus: `<svg ${IS} stroke-width="2.6"><path d="M12 5v14M5 12h14"/></svg>`,
  gift: `<svg ${IS}><path d="M4 10h16v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" fill="#FF8FB1"/><path d="M3 7h18v3H3z" fill="#FF6F59"/><path d="M12 7v14"/><path d="M12 7c-2-4-6-4-6-1.5S10 7 12 7zm0 0c2-4 6-4 6-1.5S14 7 12 7z" fill="#FFD447"/></svg>`,
  sword: `<svg ${IS}><path d="M14.5 3H21v6.5L10 20.5 3.5 14z" fill="#DCE3F0"/><path d="M5 15.5l3.5 3.5M3 21l3-3M12 12l4.5-4.5"/></svg>`,
  cards: `<svg ${IS}><rect x="3.5" y="5" width="10" height="14" rx="2" transform="rotate(-10 8.5 12)" fill="#B983F5"/><rect x="10" y="4" width="10" height="14" rx="2" transform="rotate(8 15 11)" fill="#FFC93C"/></svg>`,
  door: `<svg ${IS}><path d="M5 21V9a7 7 0 0 1 14 0v12z" fill="#6E5A9E"/><path d="M3 21h18M12 4v17"/><circle cx="10" cy="14" r=".9" fill="currentColor"/></svg>`,
  crystal: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 18.5 9 12 21.5 5.5 9z" fill="#8FD9F7" stroke="var(--pet-line)" stroke-width="2" stroke-linejoin="round"/><path d="M5.5 9h13M12 2.5 9.2 9 12 21.5 14.8 9" fill="none" stroke="#2F80B7" stroke-width="1.4" stroke-linejoin="round" opacity=".7"/><path d="M8.5 7.5 11 4.5" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  fusion: `<svg viewBox="0 0 24 24" aria-hidden="true"><g stroke="var(--pet-line)" stroke-width=".7" stroke-linejoin="round"><path d="M2.5 9.5 7 5 7.25 9.5z" fill="#FF7BB5"/><path d="M7 5 12 9.5H7.25z" fill="#FFD447"/><path d="M7 5h5L12 9.5z" fill="#FFF3A0"/><path d="M12 5h5L12 9.5z" fill="#9FF0C9"/><path d="M17 5 16.75 9.5H12z" fill="#6FB6FF"/><path d="M17 5 21.5 9.5H16.75z" fill="#B983F5"/><path d="M2.5 9.5h4.75L12 21.5z" fill="#9D6BF0"/><path d="M7.25 9.5H12v12z" fill="#5AA2FF"/><path d="M12 9.5h4.75L12 21.5z" fill="#4FD69A"/><path d="M16.75 9.5h4.75L12 21.5z" fill="#FF6FA8"/></g><path d="M7 5h10l4.5 4.5L12 21.5 2.5 9.5z" fill="none" stroke="var(--pet-line)" stroke-width="1.9" stroke-linejoin="round"/><path d="M8 7.2 9.4 5.9M5.6 9.6l3.6 5" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round" opacity=".9"/></svg>`,
  flask: `<svg ${IS}><path d="M9 3h6M10 3v6l-5.2 9.2A2 2 0 0 0 6.6 21h10.8a2 2 0 0 0 1.8-2.8L14 9V3"/><path d="M7.4 15h9.2l2 3.6a1.3 1.3 0 0 1-1.2 1.9H6.6a1.3 1.3 0 0 1-1.2-1.9z" fill="#B983F5" stroke="none"/><circle cx="10.5" cy="17.5" r=".9" fill="#FFF" stroke="none"/></svg>`,
  mansion: `<svg ${IS}><path d="M2.5 11 12 3l9.5 8"/><path d="M4.5 10v11h15V10" fill="var(--coral-soft)"/><path d="M8 21v-5h3v5M13 21v-5h3v5M7 12.5h2.5M14.5 12.5H17"/><path d="M10 3.5h4v3h-4z" fill="var(--gold)"/></svg>`,
};
const CRYSTALS_PER_STAGE = 5, CRYSTALS_PER_FLOOR = 20, CRYSTAL_PACK = 5000, FUSION_COST = 500;   // (v460 META: crystal packs and their prices: CRYSTAL_PACKS and STORE_CFG, 07h)
/* what a fusion takes in Fusion Stones: one to fuse two pets, two to merge three to six, three to merge seven or more */
const fuseStonesFor = n => n <= 2 ? 1 : n <= 6 ? 2 : 3;
const APPS = {
  camera: ['Camera', '#6E7F9C', '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/>'],
  photos: ['Photos', '#E08A3C', '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 16l5-5 4 4 2-2 5 5"/><circle cx="15.5" cy="9" r="1.5"/>'],
  maps: ['Maps', '#3F9E7A', '<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>'],
  mail: ['Mail', '#4F7BD6', '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>'],
  notes: ['Notes', '#C9933A', '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>'],
  calendar: ['Calendar', '#D9574A', '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>'],
  clock: ['Clock', '#59626F', '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'],
  weather: ['Weather', '#3D9CC9', '<circle cx="9" cy="9" r="3"/><path d="M8 18h9a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.5 1.5A2.8 2.8 0 0 0 8 18z"/>'],
  music: ['Music', '#C9507E', '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>'],
  games: ['Games', '#7A5FCC', '<path d="M7 9h10a4 4 0 0 1 4 4v1a3 3 0 0 1-5.2 2H8.2A3 3 0 0 1 3 14v-1a4 4 0 0 1 4-4z"/><path d="M8 11.5v3M6.5 13h3"/><circle cx="16" cy="13" r=".9"/>'],
  phone: ['Phone', '#3E9C5B', '<path d="M6.5 3.5h3l1.5 4-2 1.3a10 10 0 0 0 6.2 6.2l1.3-2 4 1.5v3a2 2 0 0 1-2 2A16.5 16.5 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>'],
  chat: ['Messages', '#5A6FD8', '<path d="M4 5h16v10H9l-5 4z"/>'],
  browser: ['Browser', '#2F8FB5', '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4a12 12 0 0 1 0 16M12 4a12 12 0 0 0 0 16"/>'],
  settings: ['Settings', '#6B7280', '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'],
};
function appIcon(k, tag) {
  const a = APPS[k];
  return `<${tag || 'div'} class="app-ic"${tag === 'button' ? ' type="button"' : ''} data-app="${k}"><i style="--c:${a[1]}"><svg viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${a[2]}</svg></i><span>${a[0]}</span></${tag || 'div'}>`;
}
