// (FA-int) Every beast's and every plant's model made with the kit as it is NOW, in strict mode like the page (the lanes' own node tests run sloppy: there an assignment to a getter passes in silence,
// on the page it throws, the beast is marked bad and only ever wears its flat figure). usage: node tests/_fa-int-models.js
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '..', 'src/js') + '/'; global.window = {}; let bad = 0; const ok = (c, s) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + s); };
const fl = fs.readdirSync(R).filter(f => /^30g\d+a?-/.test(f)).sort(), src = ['30a-forest-data.js', '30b-forest-core.js', '30a2-forest-artkit.js', '30d6-forest-flora.js', '30g-forest-bosses.js', ...fl].map(f => fs.readFileSync(R + f, 'utf8')).join('\n');
const { B, F } = new Function("'use strict';\n" + src + '\n;return { B: AF_BM, F: AF_FLORA };')(), IDS = Object.keys(B.DEF); ok(IDS.includes('thornwake'), 'the models that are defined: ' + IDS.join(', '));
for (const id of IDS) { let m = null, e = ''; try { m = B.mesh(id, 1); } catch (x) { e = String(x.message); } ok(m && m.tris > 1000, `${id}: its model is made (${m ? m.tris + ' triangles' : e})`); }
{ const K = Object.keys(F.SP), no = []; let t = 0; for (const k of K) try { t += F.kit(k, 0).tris; } catch (x) { no.push(k + ': ' + x.message); } ok(K.length > 20 && !no.length, `${K.length} kinds of plant, ${t} triangles${no.length ? '; not made: ' + no.length + ', ' + no[0] : ''}`); }
process.exit(bad ? 1 : 0);
