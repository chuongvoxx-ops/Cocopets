/* Rift 8's last boss asks the kit's stage (31a) for her rift, stage 9 alone, as long as the lands' own line is not there (MOON8, 410*: when it is, this file does nothing and may go).
   The gate of Pisces (35e3) speaks for all of 'moon' until then: its line is repeated here for the gate, and its parts are kept to the gate. */
if (typeof HD !== 'undefined' && typeof MOON8 === 'undefined' && typeof MOON_HEART !== 'undefined' && MOON_HEART) (() => {
  const gate = X => !!(X && X.F && X.F.rift && X.F.rift.gate), W1 = typeof window !== 'undefined' ? window : {}, here = () => { const c = HD.ctx(); return gate(c && c.X); };
  HD.rift('moon', { when: X => (gate(X) ? W1.__PISHD !== 0 : !!(X && X.F && X.F.rift && X.F.rift.stage === 9 && W1.__MOONB3HD !== 0)), cap: 24e6, get solo() { return here(); }, ranges: c => (gate(c.X) ? ['core', 'pisgate'] : ['core', 'moonboss3']), light: X => (gate(X) ? 'pisgate' : 'moonB3') });
  for (const p of HD.__parts('moon')) if (p.name === 'pisgate' && !p.__fenced) { p.__fenced = 1; for (const k of ['jobs', 'start', 'update', 'under', 'ground', 'over', 'leave']) { const f = p[k]; if (f) p[k] = function (...a) { return here() ? f.apply(this, a) : k === 'jobs' ? [] : undefined; }; } }
  HD.chunk('moon', c => { if (!here()) return false; const cv = c.canvas; if (cv) cv.width = cv.height = 1; return true; }, { open: here, quick: here });
})();
