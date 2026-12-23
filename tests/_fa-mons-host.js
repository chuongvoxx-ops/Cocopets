// (FA-mons) TEST ONLY: a small WebGL host for AF_SPECIES_GL.GLSL (ids 120..159) until the art kit's program carries it, and for studio pictures.
// It has GLM's vertex layout and render(W, H, S, items) signature; the light is the one the forest's kit is meant to have.
window.FA_HOST = (() => {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true }); gl.getExtension('OES_element_index_uint');
  const VS = `attribute vec3 aP; attribute vec3 aN; attribute vec3 aA; uniform vec3 uR0, uR1, uR2, uT, uPX, uPY, uPD, uOutV; uniform vec4 uCl; varying vec3 vW, vN, vL, vNL, vA;
void main(){ vec3 w = uR0 * aP.x + uR1 * aP.y + uR2 * aP.z + uT; vW = w; vN = uR0 * aN.x + uR1 * aN.y + uR2 * aN.z; vL = aP; vNL = aN; vA = aA;
 vec4 p = vec4(dot(w, uPX) * uCl.x + uCl.y, dot(w, uPY) * uCl.z + uCl.w, 0.5 - dot(w, uPD) * 0.06, 1.0);
 if (uOutV.z > 0.0) { vec2 d = vec2(dot(vN, uPX), dot(vN, uPY)); float l = length(d); if (l > 1e-5) p.xy += d / l * vec2(uOutV.x, -uOutV.y); p.z += uOutV.z; } gl_Position = p; }`;
  const FS = () => `precision highp float; varying vec3 vW, vN, vL, vNL, vA; uniform vec3 uV, uLK, uLS, uLR, uUP, uRim, uAmb; uniform float uGlow, uWear; uniform vec4 uOutF;
${AF_SPECIES_GL.GLSL}
void main(){ if (uOutF.w > 0.5) { gl_FragColor = uOutF; return; }
 vec3 n = normalize(vN); if (dot(n, uV) < 0.0) n = -n; vec3 al, em; float gl2, fz, th; fmMat(vA.x, vA.y, vA.z, vL, normalize(vNL), uGlow, uWear, n, al, em, gl2, fz, th);
 float ndv = max(0.0, dot(n, uV)), d = dot(n, uLK), wr = mix(0.12, 0.45, fz), dif = clamp((d + wr) / (1.0 + wr), 0.0, 1.0); dif = mix(dif, smoothstep(0.10, 0.62, dif), 0.45);
 float ao = mix(0.62, 1.0, smoothstep(-0.02, 0.62, vW.z)) * mix(0.70, 1.0, smoothstep(-1.0, 0.25, n.z));
 vec3 sky = vec3(0.40, 0.50, 0.58), gnd = vec3(0.34, 0.32, 0.22); vec3 c = al * (uAmb * dif * mix(0.75, 1.0, ao) + mix(gnd, sky, n.z * 0.5 + 0.5) * ao * 0.85);
 c += al * uAmb * th * max(0.0, -d) * 0.8;
 vec3 hv = normalize(uLK + uV); float sp = pow(max(0.0, dot(n, hv)), mix(12.0, 90.0, min(1.0, gl2))) * gl2; c += uAmb * sp * 0.42; vec3 r = reflect(-uV, n); c += sky * smoothstep(0.55, 0.95, r.z) * gl2 * 0.22 * (0.4 + 0.6 * (1.0 - ndv));
 float rm = pow(1.0 - ndv, 2.6) * max(0.0, dot(n, uLR) + 0.35); c += uRim * rm * (0.35 + 0.5 * fz + 0.3 * gl2) * (al * 0.7 + 0.3);
 c += em; float mx = max(max(c.r, c.g), c.b); c *= (1.0 - exp(-1.25 * mx)) / max(mx, 0.001); c = pow(max(c, 0.0), vec3(0.86)); float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.10); gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }`;
  let prog = null, U = {}; const buf = new Map();
  function init() { const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }; prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS())); ['aP', 'aN', 'aA'].forEach((n, i) => gl.bindAttribLocation(prog, i, n)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog)); for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(prog, i); U[a.name] = gl.getUniformLocation(prog, a.name); } }
  function up(m) { let g = buf.get(m); if (g) return g; g = {}; for (const k of ['pos', 'nrm', 'att']) { g[k] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g[k]); gl.bufferData(gl.ARRAY_BUFFER, m[k], gl.STATIC_DRAW); } g.idx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW); g.t = m.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; g.n = m.idx.length; buf.set(m, g); return g; }
  return { ok: () => true, free(m) { const g = buf.get(m); if (g) { for (const k of ['pos', 'nrm', 'att', 'idx']) gl.deleteBuffer(g[k]); buf.delete(m); } }, get held() { return buf.size; },
    render(W, H, S, items) { if (!prog) init(); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.useProgram(prog); for (const i of [0, 1, 2]) gl.enableVertexAttribArray(i);
      const f3 = (n, v) => U[n] && gl.uniform3fv(U[n], v); f3('uPX', S.px); f3('uPY', S.py); f3('uPD', S.pd); gl.uniform4fv(U.uCl, S.cl); f3('uV', S.v); f3('uLK', S.lk); f3('uLR', S.lr); f3('uRim', S.rim); f3('uAmb', S.amb);
      for (const pass of [0, 1]) { if (!pass) { gl.uniform3f(U.uOutV, 2 * S.outline / W, 2 * S.outline / H, 0.006); gl.uniform4f(U.uOutF, S.outlineCol[0], S.outlineCol[1], S.outlineCol[2], 1); } else { gl.uniform3f(U.uOutV, 0, 0, 0); gl.uniform4f(U.uOutF, 0, 0, 0, 0); }
        for (const it of items) { if (!pass && it.outline === false) continue; const g = up(it.mesh); ['pos', 'nrm', 'att'].forEach((k, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, g[k]); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.idx); f3('uR0', it.R0); f3('uR1', it.R1); f3('uR2', it.R2); f3('uT', it.T); if (U.uGlow) gl.uniform1f(U.uGlow, it.glow); if (U.uWear) gl.uniform1f(U.uWear, it.wear); gl.drawElements(gl.TRIANGLES, it.cnt || g.n, g.t, (it.first || 0) * (g.t === gl.UNSIGNED_INT ? 4 : 2)); } }
      return cv; } };
})();
