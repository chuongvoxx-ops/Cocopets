// (AF-int) Ancient Forest: every engine name the forest's files reach for exists on the real stage. No browser.
// The root snare could not hold the pet for a whole pass: it called X.ai.mvMod, which a stage is not given, inside a guard that swallowed it, and the
// node tests' stand-ins offered it. So the names are read from the source itself, in ONE place:
//   REAL.stage   what 20b hands AF.game.create (the RIFTX literal and what is assigned to it there), with what 30*.js itself puts on X
//   REAL.ai      the monsters' API (20b's `X` literal), which a stage has as X.ai and a species' brain as its third argument
//   REAL.sfx     the sounds (05-sfx.js)      globals: every top-level name of src/js      made: what each forest module answers to, once started
// Then every X.name, X.ai.name, X.sfx.name and `typeof name` in src/js/30*.js is looked up; and a stand-in may offer nothing a stage has not
// (_forest-stage-names.js checks each of them).
// usage: node tests/_forest-names.js   (V=1: the names)
const fs = require('fs'), path = require('path'), SRC = path.resolve(__dirname, '../src/js'), need = n => { for (const p of ['/opt/npm-tools/node_modules/', '/opt/node-tools/node_modules/', '']) try { return require(p + n); } catch (e) {} return null; };
const acorn = need('acorn'), walk = need('acorn-walk'), files = fs.readdirSync(SRC).filter(f => f.endsWith('.js')).sort(), rd = f => fs.readFileSync(path.join(SRC, f), 'utf8');
const OPT = { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, locations: true }, parse = f => acorn.parse(rd(f), OPT), key = p => (p.key ? p.key.name || p.key.value : null), keys = o => o.properties.map(key).filter(Boolean);
let MEMO = null;
function names() {
  if (MEMO) return MEMO; const stage = new Set(), ai = new Set(), sfx = new Set(), A = parse('20b-game-dungeon.js');
  walk.ancestor(A, {
    VariableDeclarator(n) { if (n.id.name === 'RIFTX') walk.simple(n.init, { ConditionalExpression(c) { if (c.consequent.type === 'ObjectExpression' && !stage.size) keys(c.consequent).forEach(k => stage.add(k)); } });
      if (n.id.name === 'X' && n.init && n.init.type === 'ObjectExpression' && keys(n.init).includes('hurtPet') && keys(n.init).includes('moveEnt') && !ai.size) keys(n.init).forEach(k => ai.add(k)); },
    CallExpression(n) { const c = n.callee; if (c.type === 'MemberExpression' && c.property.name === 'assign' && n.arguments[0] && n.arguments[0].name === 'RIFTX' && n.arguments[1] && n.arguments[1].type === 'ObjectExpression') keys(n.arguments[1]).forEach(k => stage.add(k)); },
    AssignmentExpression(n) { const l = n.left; if (l.type === 'MemberExpression' && !l.computed && l.object.name === 'RIFTX') stage.add(l.property.name); } });
  for (const f of files) { const t = rd(f); if (!/\bsfx = \{|const sfx\b|sfx: ?\{|api = \{|sfx\.\w+ = /.test(t)) continue; let B; try { B = parse(f); } catch (e) { continue; }
    walk.simple(B, { VariableDeclarator(n) { if (n.id.name === 'sfx' && n.init) walk.simple(n.init, { ObjectExpression(o) { keys(o).forEach(k => sfx.add(k)); }, ReturnStatement() {} }); }, AssignmentExpression(n) { const l = n.left; if (l.type === 'MemberExpression' && !l.computed && l.object.name === 'sfx') sfx.add(l.property.name); } }); }
  return (MEMO = { stage, ai, sfx });
}
module.exports = { names };
if (require.main === module) {
  const N = names(), top = new Set(), WEB = new Set(Object.getOwnPropertyNames(globalThis).concat(['window', 'document', 'navigator', 'requestAnimationFrame', 'cancelAnimationFrame', 'self', 'AudioContext', 'webkitAudioContext', 'OffscreenCanvas', 'localStorage', 'location', 'matchMedia', 'Image', 'Path2D', 'DOMMatrix', 'createImageBitmap', 'ImageBitmap', 'WebGL2RenderingContext']));
  for (const f of files) { let B; try { B = parse(f); } catch (e) { const t = rd(f); for (const m of t.matchAll(/^(?:const|let|var|function|class|async function)\s+([\w$]+)/gm)) top.add(m[1]); continue; } for (const n of B.body) { if (n.type === 'VariableDeclaration') for (const d of n.declarations) walk.simple(d.id, { Identifier(q) { top.add(q.name); }, Pattern() {} }), d.id.name && top.add(d.id.name); else if (n.id) top.add(n.id.name); } }
  const own = new Set(), uses = []; const F30 = files.filter(f => /^30/.test(f));
  /* the modules' own names, as they stand once every module is made and started (node, the seams' stand-in engine) */
  const FILES = F30, W = require('./_forest-pop-lib').world({ files: FILES, seed: 5, levels: [12], extra: { setTimeout, clearTimeout, setInterval, clearInterval, saveLocalNow() {}, Store: { touch() {} }, esc: String, ICON: {}, partyPets: () => [] } }), made = W.FR && W.FR.made || {};
  for (const f of F30) { const ast = parse(f), locals = new Set(), alias = new Map(); const pat = q => { if (!q) return; if (q.type === 'Identifier') locals.add(q.name); else if (q.type === 'ObjectPattern') q.properties.forEach(p => pat(p.value || p.argument)); else if (q.type === 'ArrayPattern') q.elements.forEach(pat); else if (q.type === 'AssignmentPattern') pat(q.left); else if (q.type === 'RestElement') pat(q.argument); };
    const isMade = q => q && ((q.type === 'MemberExpression' && !q.computed && q.object.type === 'Identifier' && q.object.name === 'made' && q.property.name) || (q.type === 'LogicalExpression' && isMade(q.operator === '&&' ? q.right : q.left)));
    walk.full(ast, n => { if (n.params) n.params.forEach(pat); if (n.type === 'VariableDeclarator' && !ast.body.some(b => b.type === 'VariableDeclaration' && b.declarations.includes(n))) { pat(n.id); const m = isMade(n.init); if (m && n.id.type === 'Identifier') { if (alias.has(n.id.name) && alias.get(n.id.name) !== m) alias.set(n.id.name, null); else alias.set(n.id.name, m); } } if (n.type === 'CatchClause') pat(n.param); });
    /* the nearest declaration of a name round a place: its first value, 'param', or null (a top-level or outer name) */
    const near = (name, st) => { for (let i = st.length - 1; i >= 0; i--) { const q = st[i]; if (q.params && q.params.some(r => r.name === name || (r.left && r.left.name === name))) return 'param'; const L = Array.isArray(q.body) ? q.body : []; for (const b of L) if (b.type === 'VariableDeclaration') for (const d of b.declarations) if (d.id.name === name) return d.init || 'none'; if (q.init && q.init.type === 'VariableDeclaration') for (const d of q.init.declarations) if (d.id.name === name) return 'loop'; } return null; };
    walk.ancestor(ast, {
      AssignmentExpression(n) { const l = n.left; if (l.type === 'MemberExpression' && !l.computed && l.object.type === 'Identifier' && l.object.name === 'X') own.add(l.property.name); },
      CallExpression(n) { const c = n.callee, a = n.arguments[0], at = f + ':' + n.loc.start.line; if (c.type === 'Identifier' && a && a.type === 'Literal' && typeof a.value === 'string') { if (c.name === 'call' && f.startsWith('30g')) uses.push(['stage', a.value, at]); if (c.name === 'snd') uses.push(['sfx', a.value, at]); } },
      MemberExpression(n, st) { if (n.computed) return; const o = n.object, at = f + ':' + n.loc.start.line, p = n.property.name;
        /* an X or a W of a function's own (30h's contest, a table of widths) is not the stage's */
        const nx = near('X', st), mine = nx && typeof nx === 'object' && !(nx.type === 'MemberExpression' && nx.property.name === 'X');
        const isX = q => (q.type === 'Identifier' && q.name === 'X' && !mine) || (q.type === 'MemberExpression' && !q.computed && q.property.name === 'X' && ['LIVE', 'L'].includes(q.object.name));
        const m = isMade(o) || (o.type === 'Identifier' && alias.has(o.name) && isMade(near(o.name, st))); if (m && made[m]) { uses.push(['made', m + '.' + p, at]); return; }
        if (isX(o)) { /* a species' brain and its helpers get the monsters' API as X: (m, A, X), (m, X, ...) */ const fn = st.slice().reverse().find(q => q.params && q.params.some(r => r.name === 'X')), brain = fn && fn.params[0] && fn.params[0].name === 'm' && f === '30f2-forest-species.js'; uses.push([brain ? 'ai' : 'stage', p, at]); }
        else if (o.type === 'MemberExpression' && !o.computed && isX(o.object) && (o.property.name === 'ai' || o.property.name === 'sfx')) uses.push([o.property.name, p, at]); },
      UnaryExpression(n) { if (n.operator === 'typeof' && n.argument.type === 'Identifier' && !locals.has(n.argument.name)) uses.push(['global', n.argument.name, f + ':' + n.loc.start.line]); } }); }
  /* looked up on purpose where a stand-in has it: the save's own st comes first in the game */
  const FINE = new Set(['stage.st']); N.made = { has: q => { const [m, k] = q.split('.'); return k in made[m]; } };
  let bad = 0; const miss = new Map(); for (const [k, p, at] of uses) { const have = k === 'global' ? top.has(p) || WEB.has(p) : N[k].has(p) || (k === 'stage' && own.has(p)) || FINE.has(k + '.' + p); if (!have) { const id = k + '.' + p; if (!miss.has(id)) miss.set(id, []); miss.get(id).push(at); } }
  console.log(`the real stage: ${N.stage.size} names, the monsters' API ${N.ai.size}, sounds ${N.sfx.size}; ${uses.length} uses in ${F30.length} files; the forest adds ${[...own].join(' ') || 'nothing'}`); if (process.env.V) for (const k of ['stage', 'ai', 'sfx']) console.log(k, [...N[k]].join(' '));
  for (const [k, at] of miss) { bad++; console.log('FAIL not on the real stage: ' + k + '  ' + at.slice(0, 6).join(' ')); }
  { const fx = path.resolve(__dirname, 'fixtures/af-stage-names.json'), now = JSON.stringify({ stage: [...N.stage].sort(), ai: [...N.ai].sort(), sfx: [...N.sfx].sort() }); if (process.env.WRITE) fs.writeFileSync(fx, now + '\n'); if (!fs.existsSync(fx) || fs.readFileSync(fx, 'utf8').trim() !== now) { bad++; console.log('FAIL tests/fixtures/af-stage-names.json is not what 20b passes now: WRITE=1 node tests/_forest-names.js, then the node suites'); } }
  console.log(bad ? `forest names: ${bad} missing` : 'forest names: every one exists'); process.exit(bad ? 1 : 0);
}
