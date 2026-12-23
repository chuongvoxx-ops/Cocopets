/* (FA-sky, development only) a stand-in for the art kit (30a2 AF_ART) until fa-world's lands: one small WebGL program round AF_FAR.GLSL.
   Loaded by tests/_fa-sky-studio.js; never part of the build. */
if (typeof AF_ART === 'undefined') window.AF_ART = (() => {
  let gl = null, pr = null, cv = null; const U = {}, stats = { bakes: 0, tris: 0, ms: 0, compileMs: 0 };
  const VS = `precision highp float;attribute vec3 aP,aN,aA;uniform vec4 uC;uniform vec2 uZ;varying vec3 vP,vN,vA;void main(){vP=aP;vN=aN;vA=aA;vec2 s=vec2(aP.x,aP.y*.72-aP.z*.695);float d=aP.y*.6945+aP.z*.7195;gl_Position=vec4(s.x*uC.x+uC.y,s.y*uC.z+uC.w,-(d-uZ.x)*uZ.y,1.);}`;
  const FS = () => `precision highp float;varying vec3 vP,vN,vA;uniform float uS;${AF_FAR.GLSL}
void main(){vec4 c=skyMat(vA.x,vP,normalize(vN),vA,vec3(0.,.6945,.7195),vec3(-.539,.353,.765),uS);if(c.a<.02)discard;gl_FragColor=vec4(clamp(c.rgb,0.,1.)*c.a,c.a);}`;
  function init() { if (gl) return; const t = performance.now(); cv = document.createElement('canvas'); gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); gl.getExtension('OES_element_index_uint');
    const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS())); ['aP', 'aN', 'aA'].forEach((n, i) => gl.bindAttribLocation(pr, i, n)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); for (const n of ['uC', 'uZ', 'uS']) U[n] = gl.getUniformLocation(pr, n); stats.compileMs = performance.now() - t; }
  /* bake(mesh, s): the mesh drawn at s px a unit -> { cv, s, foot: [x, y] } (s px of supersampling 2) */
  function bake(M, s, o) { init(); const t = performance.now(), p = M.pos; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, d0 = 1e9, d1 = -1e9;
    for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1] * 0.72 - p[i + 2] * 0.695, d = p[i + 1] * 0.6945 + p[i + 2] * 0.7195; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (d < d0) d0 = d; if (d > d1) d1 = d; }
    const SSA = 2, W = Math.ceil((x1 - x0) * s + 4), H = Math.ceil((y1 - y0) * s + 4), GW = W * SSA, GH = H * SSA; if (cv.width < GW || cv.height < GH) { cv.width = Math.max(cv.width, GW); cv.height = Math.max(cv.height, GH); }
    gl.viewport(0, cv.height - GH, GW, GH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(pr); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const ox = 2 - x0 * s, oy = 2 - y0 * s; gl.uniform4f(U.uC, 2 * s / W, 2 * ox / W - 1, -2 * s / H, 1 - 2 * oy / H); gl.uniform2f(U.uZ, (d0 + d1) / 2, 1.9 / (d1 - d0 + 0.01)); gl.uniform1f(U.uS, s);
    const bufs = [M.pos, M.nrm, M.att].map((a, i) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STREAM_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); return b; }), ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.idx, gl.STREAM_DRAW);
    gl.drawElements(gl.TRIANGLES, M.idx.length, M.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0); bufs.concat(ib).forEach(b => gl.deleteBuffer(b));
    const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, GW, GH, 0, 0, W, H); stats.bakes++; stats.tris += M.ntri; stats.ms += performance.now() - t; return { cv: out, s, foot: [ox, oy] }; }
  return { standin: true, builder: q => GLM.builder(q), bake, stats, ok: () => true };
})();
