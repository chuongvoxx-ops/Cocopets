// (AF-int) The names a real stage hands the forest, for the node tests' stand-ins: strict(X, own) throws if a stand-in offers what a stage has not (its own
// notes apart). The list is tests/fixtures/af-stage-names.json, read out of the engine's source by tests/_forest-names.js, which fails when it is stale
// (WRITE=1 writes it). A stand-in that offered X.ai.mvMod hid for a whole pass that the root snare held nobody.
const N = require('./fixtures/af-stage-names.json'), S = {}; for (const k in N) S[k] = new Set(N[k]);
function strict(X, own) { const ok = new Set(own || []), bad = []; for (const k of Object.keys(X)) if (!S.stage.has(k) && !ok.has(k)) bad.push(k); for (const q of ['ai', 'sfx']) if (X[q]) for (const k of Object.keys(X[q])) if (!S[q].has(k)) bad.push(q + '.' + k);
  if (bad.length) throw new Error('a stand-in offers what a real stage does not: ' + bad.join(', ')); return X; }
module.exports = { strict };
