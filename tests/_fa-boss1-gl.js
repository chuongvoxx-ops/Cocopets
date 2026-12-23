/* (FA-boss1) the studio's own small painter for AF_BM's bosses: a stand-in for the art kit's live path (AF_ART) with the same terms (a skinned mesh, 48 bones, eight
   numbers an item, registered materials, a flattened shadow, an outline). Browser only; loaded by tests/_fa-boss1-studio.js, never in the bundle */
window.FA_DEV = (() => {
  const VS = `attribute vec3 aP,aN,aA;attribute vec4 aB;uniform vec4 uBn[96];uniform vec3 uPX,uPY,uPD;uniform vec4 uCl;uniform vec3 uSh;uniform vec3 uOl;varying vec3 vW,vN,vL,vNL,vA;varying float vO;
vec3 qr(vec4 q,vec3 v){return v+2.0*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){int ia=int(aB.x+0.5)*2,ib=int(aB.y+0.5)*2;vec4 qa=uBn[ia],ta=uBn[ia+1],qb=uBn[ib],tb=uBn[ib+1];if(dot(qa,qb)<0.0)qb=-qb;vec3 w=mix(qr(qa,aP*ta.w)+ta.xyz,qr(qb,aP*tb.w)+tb.xyz,aB.z);vN=qr(normalize(mix(qa,qb,aB.z)),aN);
if(uSh.z>0.5){w.xy-=uSh.xy*max(0.0,w.z);w.z=0.004;}vW=w;vL=aP;vNL=aN;vA=aA;vO=aB.w;vec4 p=vec4(dot(w,uPX)*uCl.x+uCl.y,dot(w,uPY)*uCl.z+uCl.w,0.5-dot(w,uPD)*0.06,1.0);
if(uOl.z>0.0){vec2 d=vec2(dot(vN,uPX),dot(vN,uPY));float l=length(d);if(l>1e-5)p.xy+=d/l*vec2(uOl.x,-uOl.y);p.z+=uOl.z;}gl_Position=p;}`;
  const FS = m => `precision highp float;precision highp int;varying vec3 vW,vN,vL,vNL,vA;varying float vO;uniform vec3 uPD,uLK,uLR,uKC,uRC;uniform vec4 uX0,uX1,uFl;uniform float uT;
float afH(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float afN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(afH(i),afH(i+vec3(1,0,0)),f.x),mix(afH(i+vec3(0,1,0)),afH(i+vec3(1,1,0)),f.x),f.y),mix(mix(afH(i+vec3(0,0,1)),afH(i+vec3(1,0,1)),f.x),mix(afH(i+vec3(0,1,1)),afH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float afF(vec3 p){return afN(p)*0.55+afN(p*2.1+3.0)*0.3+afN(p*4.3+7.0)*0.15;}
struct Mt{vec3 alb;float rough,metal;vec3 em;float trans;vec3 nud;float ao,cut;};
void main(){float mid=floor(vA.x+0.001),fr=vA.x-mid;int id=int(mid);vec3 L=vL,NL=normalize(vNL),N=normalize(vN);float e=vA.y,a=vA.z,T=uT;vec4 X0=uX0,X1=uX1;Mt m;m.alb=vec3(0.5);m.rough=0.7;m.metal=0.0;m.em=vec3(0.0);m.trans=0.0;m.nud=vec3(0.0);m.ao=vO;m.cut=0.0;
${m}
if(m.cut>0.5)discard;if(uFl.w>0.0){gl_FragColor=vec4(uFl.rgb*uFl.w,uFl.w);return;}
vec3 V=uPD,n=normalize(N+m.nud);if(dot(N,V)<0.0&&m.trans>0.05)n=-n;float nl=dot(n,uLK),nv=max(0.02,dot(n,V)),up=n.z*0.5+0.5,ao=m.ao;
float d=clamp((nl+0.22)/1.22,0.0,1.0);d*=mix(ao,1.0,0.35);vec3 amb=mix(vec3(0.30,0.27,0.22),vec3(0.56,0.66,0.74),up)*ao;
vec3 h=normalize(uLK+V);float sh=2.0/(m.rough*m.rough*m.rough*m.rough+0.002)-1.0,sp=pow(max(0.0,dot(n,h)),min(sh,240.0))*(min(sh,240.0)+8.0)/25.0*max(0.0,nl);vec3 F0=mix(vec3(0.04),m.alb,m.metal);float fz=pow(1.0-nv,4.0);
vec3 r=reflect(-V,n);float env=mix(0.25,1.0,smoothstep(-0.3,0.7,r.z))+1.4*smoothstep(0.75,1.0,dot(r,normalize(uLK+vec3(0.0,0.0,0.4))));
vec3 c=m.alb*(1.0-m.metal)*(d*uKC+amb)+F0*sp*uKC*1.6*ao+(F0+(1.0-F0)*fz*0.35)*env*(1.0-m.rough*0.75)*ao*mix(0.5,1.0,m.metal);
c+=m.alb*m.trans*uKC*max(0.0,-dot(N,uLK))*0.8+m.alb*m.trans*0.12;c+=uRC*fz*max(0.0,dot(n,uLR)+0.3)*0.5*ao;c+=m.em;c=c*(1.0+c/5.0)/(1.0+c*0.62);gl_FragColor=vec4(c,1.0);}`;
  let gl, cv, P, U = {}, ST = { calls: 0, tris: 0, compile: 0 };
  function init(B) { cv = document.createElement('canvas'); gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: false }); const t0 = performance.now(), sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }; P = gl.createProgram(); const src = Object.values(B.MAT).join('\n'); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS(src))); ['aP', 'aN', 'aA', 'aB'].forEach((n, i) => gl.bindAttribLocation(P, i, n)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); ST.compile = performance.now() - t0; for (const n of ['uBn', 'uPX', 'uPY', 'uPD', 'uCl', 'uSh', 'uOl', 'uLK', 'uLR', 'uKC', 'uRC', 'uX0', 'uX1', 'uFl', 'uT']) U[n] = gl.getUniformLocation(P, n); }
  function draw(v, it) { const Q = window.FA_SS || 1, W = Math.ceil(v.box[2] * Q), H = Math.ceil(v.box[3] * Q); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.useProgram(P); const M = it.mesh;
    if (!M.gl) { const mk = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; }; M.gl = [mk(gl.ARRAY_BUFFER, M.pos), mk(gl.ARRAY_BUFFER, M.nrm), mk(gl.ARRAY_BUFFER, M.att), mk(gl.ARRAY_BUFFER, M.bon), mk(gl.ELEMENT_ARRAY_BUFFER, M.idx)]; }
    [3, 3, 3, 4].forEach((k, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, M.gl[i]); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 0, 0); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, M.gl[4]);
    gl.uniform4fv(U.uBn, it.bones); gl.uniform3fv(U.uPX, v.px); gl.uniform3fv(U.uPY, v.py); gl.uniform3fv(U.uPD, v.pd); const k = v.k; gl.uniform4f(U.uCl, 2 * k / v.box[2], 2 * -v.box[0] / v.box[2] - 1, -2 * k / v.box[3], 1 + 2 * v.box[1] / v.box[3]);
    const l = v.light; gl.uniform3fv(U.uLK, l.lk); gl.uniform3fv(U.uLR, l.lr); gl.uniform3fv(U.uKC, l.key); gl.uniform3fv(U.uRC, l.rim); gl.uniform4fv(U.uX0, it.x.slice(0, 4)); gl.uniform4fv(U.uX1, it.x.slice(4, 8)); gl.uniform1f(U.uT, v.t); ST.calls = 0; ST.tris = 0;
    const type = M.idx instanceof Uint32Array ? (gl.getExtension('OES_element_index_uint'), gl.UNSIGNED_INT) : gl.UNSIGNED_SHORT, go = () => { gl.drawElements(gl.TRIANGLES, M.idx.length, type, 0); ST.calls++; ST.tris += M.idx.length / 3; };
    gl.disable(gl.BLEND); gl.uniform3f(U.uOl, 0, 0, 0); if (it.shadow > 0) { gl.uniform3f(U.uSh, l.lk[0] / l.lk[2], l.lk[1] / l.lk[2], 1); gl.uniform4f(U.uFl, 0.05, 0.06, 0.09, it.shadow); go(); gl.clear(gl.DEPTH_BUFFER_BIT); } gl.uniform3f(U.uSh, 0, 0, 0);
    if (it.ol > 0) { gl.uniform3f(U.uOl, 2 * it.ol * 1.1 * Q / W, 2 * it.ol * 1.1 * Q / H, 0.004); gl.uniform4f(U.uFl, 0.07, 0.055, 0.06, 1); go(); } gl.uniform3f(U.uOl, 0, 0, 0); gl.uniform4f(U.uFl, 0, 0, 0, 0); go(); return { cv, sx: 0, sy: 0, sw: W, sh: H }; }
  return { init, draw, ST };
})();
