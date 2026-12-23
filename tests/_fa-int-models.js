// (FA-int) Every beast's model made with the kit as it is NOW, in strict mode like the page (the lanes' own node tests run sloppy: there an assignment to a getter passes in silence,
// on the page it throws, the beast is marked bad and only ever wears its flat figure). usage: node tests/_fa-int-models.js
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '..', 'src/js') + '/'; global.window = {}; let bad = 0; const ok = (c, s) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + s); };
const fl = fs.readdirSync(R).filter(f => /^30g\d+a?-/.test(f)).sort(), src = ['30a-forest-data.js', '30b-forest-core.js', '30a2-forest-artkit.js', '30g-forest-bosses.js', ...fl].map(f => fs.readFileSync(R + f, 'utf8')).join('\n');
const { B } = new Function("'use strict';\n" + src + '\n;return { B: AF_BM };')(), IDS = Object.keys(B.DEF); ok(IDS.includes('thornwake'), 'the models that are defined: ' + IDS.join(', '));
for (const id of IDS) { let m = null, e = ''; try { m = B.mesh(id, 1); } catch (x) { e = String(x.message); } ok(m && m.tris > 1000, `${id}: its model is made (${m ? m.tris + ' triangles' : e})`); }
process.exit(bad ? 1 : 0);
