// (AF-trav, W2) shared by the traversal tests: the authored course table read out of src/js/30e-forest-traverse.js, and ONE course
// driver used both in node (tools/forest/trav-sim.js: the world module with the engine's hop arithmetic) and in the game's page
// (it is sent as text: no outside names). The driver plays a course as a player would: it runs from pad to landing to lip, presses
// Jump half a tile before a trench (or at the last moment, or a tile to either side of the lane's middle), hops up a step it
// cannot walk, and reports every hop, fall and where it ended.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
function courseData() { const s = fs.readFileSync(path.join(ROOT, 'src/js/30e-forest-traverse.js'), 'utf8'), a = s.indexOf('/*<AF-COURSE-DATA>*/'), b = s.indexOf('/*</AF-COURSE-DATA>*/'); if (a < 0 || b < 0) throw new Error('no course table in 30e'); return vm.runInNewContext(s.slice(a, b) + '\n;AF_COURSE_DATA', {}); }
// env: { me, place(x, y, zMetres), frame(mx, my), jump() -> bool, falls() -> n, zq() -> the pet's height in quarter metres }
// c: a course of the table; A, B: its pads { x, y, z }; o: { rev, lead (tiles before the trench at which Jump is pressed), off (tiles off the lane's middle) }
function runCourse(env, c, A, B, o) {
  const me = env.me, out = { ok: false, hops: 0, steps: 0, falls: 0, frames: 0, log: [] }, f0 = env.falls();
  const go = (x, y, eps, max, hopSteps) => { let still = 0; for (let i = 0; i < (max || 900); i++) { const dx = x - me.x, dy = y - me.y, d = Math.hypot(dx, dy); if (d < (eps || 0.3)) return true; const px = me.x, py = me.y; env.frame(dx / d, dy / d); out.frames++;
      if (Math.hypot(me.x - px, me.y - py) < 0.01 && !me.jump && !me.ride) { if (++still > 4 && hopSteps) { if (env.jump()) { out.steps++; still = 0; } } if (still > 90) return false; } else still = 0; } return false; };
  const st = o.rev ? c.st.slice().reverse() : c.st, hops = o.rev ? c.hops.slice().reverse() : c.hops, P0 = o.rev ? B : A, P1 = o.rev ? A : B;
  env.place(P0.x, P0.y, P0.z);
  if (!go(st[0][0], st[0][1], 0.35, 900, true)) { out.log.push('did not reach the first landing'); out.at = [me.x, me.y]; return out; }
  for (let i = 0; i < hops.length; i++) { const h = hops[i], nx = st[i + 1];
    if (!h.ground) { const sg = o.rev ? -h.sg : h.sg, cm = (h.c0 + h.c1 + 1) / 2 + (o.off || 0), near = h.t + (sg > 0 ? 0 : 1) /* the trench's near edge along the axis */, lip = near - sg * 1.0, far = near + sg * 2.4;
      const P = (a, cc) => (h.ax ? [cc, a] : [a, cc]), p0 = P(lip - sg * 1.2, cm);
      if (!go(p0[0], p0[1], 0.25, 600, true)) { out.log.push(`hop ${i + 1}: did not reach its run-up`); break; }
      // the run at the trench: straight along the axis; Jump `lead` tiles before the edge (or when the lip stops the pet)
      let pressed = false, still = 0; const fb = env.falls();
      for (let k = 0; k < 240; k++) { const a = h.ax ? me.y : me.x, dEdge = sg * (near - a), px = me.x, py = me.y;
        if (!pressed && (dEdge <= (o.lead == null ? 0.5 : o.lead) || still > 2)) { pressed = env.jump(); if (pressed) out.hops++; }
        env.frame(h.ax ? 0 : sg, h.ax ? sg : 0); out.frames++; if (Math.hypot(me.x - px, me.y - py) < 0.01) still++; else still = 0;
        if (pressed && !me.jump && !me.ride && (me.z || 0) < 0.01) break; }
      const a = h.ax ? me.y : me.x, over = sg * (a - near) >= 1 && env.zq() >= h.zl - 4;      /* past the far edge, on the perch (not down in the trench or the pocket) */
      if (env.falls() > fb || !over) { out.log.push(`hop ${i + 1}: ${env.falls() > fb ? 'fell' : 'short'} (at ${me.x.toFixed(2)}, ${me.y.toFixed(2)}, ${env.zq() / 4} m)`); out.falls = env.falls() - f0; out.failed = i; out.at = [me.x, me.y]; return out; } }
    if (!go(nx[0], nx[1], 0.35, 900, true)) { out.log.push(`did not reach landing ${i + 2}`); out.at = [me.x, me.y]; return out; } }
  if (!go(P1.x, P1.y, 0.6, 900, true)) { out.log.push('did not reach the far pad'); out.at = [me.x, me.y]; return out; }
  out.falls = env.falls() - f0; out.ok = out.falls === 0 && Math.abs(env.zq() - Math.round(P1.z * 4)) <= 1; if (!out.ok) out.log.push(`ended at ${env.zq() / 4} m with ${out.falls} falls`); out.at = [me.x, me.y]; return out;
}
module.exports = { courseData, runCourse, ROOT };
