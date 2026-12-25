// The processor time of one Chrome's graphics process (software GL: all of a picture's work), in ms: what a busy machine does not blur as it does the clock.
//   const { TAG, gpuMs } = require('./_gpu-cpu'); launch with args [..., TAG]; await gpuMs()
const fs = require('fs'), TAG = '--cpu-tag=' + process.pid + '-' + Date.now();
const args = pid => { try { return fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8'); } catch (e) { return ''; } }, ppid = pid => { try { return +fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' ')[1]; } catch (e) { return 0; } };
let gp = 0; function gpuMs() { if (!gp || !args(gp)) { const P = fs.readdirSync('/proc').filter(p => /^\d+$/.test(p)); for (const p of P) if (args(p).includes('--type=gpu-process')) { let q = p; for (let i = 0; i < 5 && q > 1; i++) { q = ppid(q); if (args(q).includes(TAG)) { gp = p; break; } } } } let t = 0; try { const f = fs.readFileSync(`/proc/${gp}/stat`, 'utf8').split(') ')[1].split(' '); t = (+f[11] + +f[12]) * 10; } catch (e) {} return t; }
module.exports = { TAG, gpuMs };
