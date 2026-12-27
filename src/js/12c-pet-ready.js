/* ---------- the pets painted before they are seen (v662; the user: "I want the new updated model and texture there from the beginning on the menu as well as in town") ----------
   PetReady.party(say): behind the opening screen: the party painted (the first time after a change of the painter; from then on read back from the
     phone, 02b4g), at the sharpness the town draws them, with the faces they show there; at most LIMIT ms. The lists' small pictures of every pet are read back too.
   PetReady.stage(pets): the same behind a stage's loading screen, for whoever fights in it.
   PetReady.stock(): afterwards, only while nobody touches the screen and no stage is open: every other pet's small picture, then the layers the Team page
     shows (the party's and the strongest TOP others), one at a time, kept on the phone; a pet that is not in the party leaves the GPU again. */
const PetReady = (() => {
  const LIMIT = window.__PREP_MS || 24000, TOP = 24, QUIET = 2500; let touched = 0, running = false; const did = new Set();
  const can = () => typeof PetGL !== 'undefined' && typeof PETPAINT !== 'undefined' && !window.__noPetGL && PETPAINT.on() && PetGL.available();
  const dpr = () => Math.min(3, window.devicePixelRatio || 1), tall = f => (f.legs.len || 0) + 9 + f.body.h;
  const townD = f => PetGL.dens(54 * clamp(1 + (innerWidth - 390) / 600, 1, 1.3) * 1.15 * dpr() / tall(f));
  const wear = f => { try { const a = typeof armOfForm === 'function' ? armOfForm(f) : null, h = typeof hgOfForm === 'function' ? hgOfForm(f) : null; if (a) armWant(a); if (h) hgWant(h); } catch (e) {} };
  /* the layers of the party's pets (with their armour's stripped copy) are the last to be let go */ let OWN = new Set(), ownT = -1e9; const own = fk => { const t = performance.now(); if (t - ownT > 700) { ownT = t; OWN = new Set(); try { for (const p of partyPets()) { const f = formOf(p); OWN.add(f.__glk || JSON.stringify(f)); if (typeof arm30Strip === 'function') { const f2 = arm30Strip(f); if (f2 !== f) OWN.add(f2.__glk || JSON.stringify(f2)); } } } catch (e) {} } return OWN.has(fk); };
  async function party(say) { if (!can()) return; const L = partyPets(), t0 = performance.now(); await PETSTORE.open(); L.forEach(p => wear(formOf(p)));
    /* (the lists' pictures, side by side: a few milliseconds each) */ const all = [st].concat(st.others); let i = 0; const thumbs = Promise.all(all.map(p => thumbKept(p).catch(() => 0)));
    for (const p of L) { say(i / L.length); const f = formOf(p); let u = 0; try { await PetGL.prep(f, townD(f), i ? ['blink'] : ['blink', 'happy'], Math.max(500, LIMIT - (performance.now() - t0)), () => { u += (0.9 - u) * 0.02; say((i + u) / L.length); }); } catch (e) {} i++; }
    await Promise.race([thumbs, new Promise(r => setTimeout(r, 1500))]); say(1); watch(); }
  /* a stage's party: with the faces a fight shows */ async function stage(L) { if (!can()) return; const t0 = performance.now(); for (const p of L) { const f = formOf(p); wear(f); await PetGL.prep(f, townD(f), ['attack', 'hurt', 'happy'], Math.max(400, 12000 - (performance.now() - t0))); }
    /* (and their small portraits) */ await Promise.race([Promise.all(L.map(p => petIconReady(formOf(p)))), new Promise(r => setTimeout(r, 4000))]); }
  /* a list picture already on the phone is put at hand; one that is not is left to stock() */
  async function thumbKept(p) { const k = petThumbKey(p); if (PTH.done.has(k)) return; const v = await PETSTORE.get('T|' + PETSTORE.hash(k)); if (typeof v === 'string') petThumbSet(k, v); }
  function watch() { if (running) return; running = true; const t = () => { touched = performance.now(); }; for (const e of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove']) window.addEventListener(e, t, { passive: true, capture: true }); touched = performance.now(); stock(); }
  const quiet = async () => { while (document.hidden || performance.now() - touched < QUIET || (typeof arc !== 'undefined' && arc.open) || (typeof PetPics !== 'undefined' && PetPics.pending)) await new Promise(r => setTimeout(r, 600)); };
  async function stock() { for (;;) { await quiet(); if (!can()) return; const j = next(); if (!j) { await new Promise(r => setTimeout(r, 15000)); continue; } did.add(j.id); try { await j.go(); } catch (e) {} await new Promise(r => setTimeout(r, 350)); } }
  function next() { if (typeof st === 'undefined' || !st) return null; const P = partyPets(), all = P.concat([st].concat(st.others).filter(p => !P.includes(p)).sort((a, b) => (starsOf(b.rarity) - starsOf(a.rarity)) || ((b.dlv || 1) - (a.dlv || 1))));
    for (const p of all) { const f = formOf(p), id = 't' + p.uid + '|' + p.stage + '|' + PETSTORE.hash(JSON.stringify(f)); if (!did.has(id)) return { id, go: () => { const am = armOfForm(f), hg = hgOfForm(f); return petThumbWant(petThumbKey(p), f, am, hg); } }; }
    for (const p of all.slice(0, P.length + TOP)) { const f = formOf(p), id = 'l' + p.uid + '|' + p.stage + '|' + PETSTORE.hash(JSON.stringify(f)); if (!did.has(id)) return { id, go: async () => { const mine = P.includes(p); wear(f); await PetGL.prep(f, teamD(f), ['happy', 'blink'], 20000); if (!mine) { PetGL.drop(f, '', true); if (typeof arm30Strip === 'function') { const f2 = arm30Strip(f); if (f2 !== f) PetGL.drop(f2, '', true); } } } }; }
    return null; }
  /* (the Team page's stage: 21d tsResize) */ const teamD = f => PetGL.dens((PetReady.teamH || 150) * dpr() / tall(f));
  return { party, stage, stock, townD, teamD, teamH: 0, did, busy: false, own };
})();
