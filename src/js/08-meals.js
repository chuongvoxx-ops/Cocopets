/* ---------- meals (v626 HS: what is left of the room's activities file) ----------
   The house and its room are gone (the pet lives in Cocopets Town, 24a), and with them the room's food bowl, the ball,
   the mini-activities (bubbles, treat catch, treasure dig, tricks, hide & seek) and the room's bath and brush. Feeding
   and the rest of pet care happen in town (24d: HubFacilities.onFeed and the care actions). What stays here is the
   bookkeeping they share: paying for a snack, what a meal does, and how long a real-time wait is. */
/* paying for a snack: pantry food is taken from the pantry, priced food costs coins; false (with the reason toasted) when
   there is none. Used by the town's Feed tray (HubFacilities.onFeed, 24d) */
function spendSnack(type) {
  const s = SNACKS[type];
  if (!s) return false;
  if (s.farm || s.drink || s.rare) {
    if (!(st.pantry[type] > 0)) { toast(s.drink ? `No ${s.name.toLowerCase()} left. Energy drinks come in gift boxes (Adventure, then Tower).` : s.rare ? `No ${s.name.toLowerCase()} left. The Shop sells it, treasure boxes hold it, and Tower monsters sometimes drop it.` : `No ${s.name.toLowerCase()} in the pantry yet. Grow them on the town's farm.`, 3400); sfx.wrong(); return false; }
    st.pantry[type]--; if (!st.pantry[type]) delete st.pantry[type];
  } else if (s.cost) {
    if (st.coins < s.cost) { toast(`${s.name} costs ${s.cost} coins. Adventures earn coins.`); sfx.wrong(); return false; }
    st.coins -= s.cost; updateHud();
  }
  return true;
}
/* what a meal does to the pet you play: food, joy, energy, the meal count and the daily streak, bond and Tower
   experience (the town's Feed tray, HubFacilities.onFeed, 24d). Returns the numbers for the caller's feedback.
   v626 HS: the kitchen room's bonus (a quarter more food, joy and growth) went with the house */
function applyMeal(type) {
  const info = SNACKS[type], foodie = st.dna.personality === 'foodie' ? 1.5 : 1;
  const food = info.food, joy = info.joy * foodie;
  st.food += food; st.joy += joy;
  if (info.energy) st.energy += info.energy;
  clampStats(st);
  st.meals++;
  const first = registerMeal();
  doneTip('feed');
  const growth = info.xp || 0;
  addXP(6 + growth);
  if (info.bondLv) addXP(bondFoodXP(st, info.bondLv));
  const fx = foodXP(type), ups = dunAddXP(fx);
  return { info, food, joy, first, growth, bondLv: info.bondLv || 0, fx, ups };
}
function fmtWait(petHours) {
  const real = petHours / (st.fast ? FAST : 1);
  if (real < 1 / 60) return Math.max(1, Math.ceil(real * 3600)) + ' s';
  const mins = Math.ceil(real * 60);
  if (mins < 60) return mins + ' min';
  return Math.floor(mins / 60) + ' h' + (mins % 60 ? ' ' + (mins % 60) + ' min' : '');
}
