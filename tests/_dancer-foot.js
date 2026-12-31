// How far his Run carries her in one round, by the feet that stand (node, no browser): node tests/_dancer-foot.js
const fs = require('fs'), vm = require('vm'), R = require('path').resolve(__dirname, '..'), rd = f => fs.readFileSync(R + '/' + f, 'utf8');
const ctx = { console, Math, performance, atob: s => Buffer.from(s, 'base64').toString('binary'), setTimeout }; ctx.window = ctx; vm.createContext(ctx);
for (const f of ['src/js/30a2-forest-artkit.js', 'assets/hero/dancer-clips.js', 'assets/hero/dancer-g5.js', 'src/js/31yk1-dancer-body.js', 'src/js/31yk2-dancer-moves.js']) vm.runInContext(rd(f), ctx);
const B = ctx.DANCER_BODY; B.bones(); const S = B.blank(), A = B.memory(), n = 80, F = []; for (let i = 0; i <= n; i++) { B.sample('Run', (i % n) / n * 0.8, S); B.pose(A, { q: S.q, tr: S.t, yaw: 0, z: 0 }, 0.01); F.push([A.at.tR.slice(), A.at.tL.slice(), A.at.fR.slice(), A.at.fL.slice()]); }
let lo = 9; for (const f of F) lo = Math.min(lo, f[0][2], f[1][2]); let d = 0, k = 0; for (let i = 0; i < n; i++) for (const s of [0, 1]) if (F[i][s][2] < lo + 0.05 && F[i + 1][s][2] < lo + 0.05) { d += F[i][s][0] - F[i + 1][s][0]; k++; }
console.log('lowest', lo.toFixed(3), 'standing samples', k, 'back per sample', (d / k).toFixed(4), 'a round', (d / k * n).toFixed(3)); if (process.env.V) F.forEach((f, i) => i % 5 || console.log(i, f.map(q => q.map(v => v.toFixed(2)).join(',')).join('  ')));
