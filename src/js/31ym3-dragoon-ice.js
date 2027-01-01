/* ---------- DRAGOON_ICE (v735): the ice that all of the Dragoon's powers are made of (docs/DRAGOON.md, part C; used by 31ym5, 31ym6, 31ym7) ----------
   Materials 7000-7019 (`dragoonult`). One arctic night lights everything: a cold moon from the upper left, a pale horizon all round, a breath of aurora from the right.
   ---------- */
var DRAGOON_ICE = (() => {
  if (typeof AF_ART === 'undefined' || !AF_ART) return null;
  const A = AF_ART, V = A.V3, W1 = typeof window !== 'undefined' ? window : {}, TAU = Math.PI * 2, PI = Math.PI, { sin, cos, min, max, abs, exp, pow, hypot, sqrt, floor: flr, ceil } = Math;
  const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, eo = (u, p) => 1 - pow(1 - cl(u), p || 3), ei = (u, p) => pow(cl(u), p || 3), hs = n => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - flr(v); }, bump = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t));

  /* ================= I the surface ================= */
  A.dress('dragoonult', { lib: `
const vec3 LK=vec3(-.50,-.42,.757);
float sq1(float x){return x*x;}
/* what ice mirrors and what shines through it: a dark zenith, a pale band all round, the moon, a breath of aurora, blue snow below */
vec3 nite(vec3 r){ float y=r.z; vec3 c=mix(vec3(.060,.20,.50),vec3(.006,.026,.105),sm(-.02,.80,y)); c=mix(c,vec3(.030,.115,.31),sm(.02,-.50,y)); c+=vec3(.26,.55,.90)*exp(-sq1((y-.10)*4.6))*(.55+.45*sm(.6,-.6,r.x)); c+=vec3(.02,.42,.40)*exp(-sq1((y-.42)*3.4))*sm(.1,.95,r.x)*.8; float m=max(0.,dot(r,LK)); return c+vec3(.80,.92,1.05)*(pow(m,5.)*.62+pow(m,26.)*1.6); }
vec3 h33(vec3 p){ return vec3(h31(p),h31(p+17.3),h31(p+41.7)); }
/* the flaws inside: broken cells; n the way the nearest one looks, d how far its border is */
void flaw(vec3 p,out vec3 n,out float d,out float id){ vec3 i=floor(p),f=p-i; float a=9.,b=9.; vec3 k=vec3(0.); for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec3 g=vec3(float(x),float(y),float(z)),o=h33(i+g)*.8+.1; vec3 v=g+o-f; float q=dot(v,v); if(q<a){b=a;a=q;k=i+g;}else if(q<b)b=q; } d=sqrt(b)-sqrt(a); vec3 h=h33(k+5.1); n=normalize(h-.5); id=h.x; }
/* colours are given as they shall be seen (linear): what the kit's tone does to them is taken back beforehand */
vec3 pre(vec3 c){ c=clamp(c,0.,1.6); vec3 b=.42*c-1.; return max(vec3(0.),(b+sqrt(b*b+.48*c))/.24); }
void own(inout S s,vec3 c){ s.a=vec3(0.); s.me=1.; s.ro=1.; s.ri=0.; s.em=pre(c); }
void way(inout S s,vec3 n){ s.a=vec3(0.); s.me=1.; s.ro=1.; s.ri=0.; vec3 R=vec3(1.,0.,0.),U=normalize(cross(s.v,R)); vec3 e=vec3(dot(n,R),dot(n,U),dot(n,s.v)); s.em=pre(pow(e*.5+.5,vec3(2.2))); }
/* f0.x 1: the second picture (which way it looks); f0.y size of its flaws; f0.z snow on it; f0.w clouded */
vec3 glass(S s,vec3 n,float h,float e,vec3 tone,float br,float ao,float sh){
  vec3 V=s.v; float nv=sat(dot(n,V)),fr=.025+.975*pow(1.-nv,4.6); vec3 rf=reflect(-V,n);
  /* through the front facet, past three layers of flaws, out of the back */
  vec3 rd=refract(-V,n,.763); float fq=s.f0.y<=0.?3.2:s.f0.y; vec3 acc=vec3(0.); float tr=1.; vec3 P=s.p*vec3(1.,1.,.62); float wh=0.;
  for(int i=0;i<3;i++){ float dd=(i==0?.10:i==1?.27:.56)/fq*3.2; vec3 k; float d,id; flaw((P+rd*dd)*fq+float(i)*7.,k,d,id); vec3 r2=refract(rd,k*sign(-dot(k,rd)+.0001),.90); if(dot(r2,r2)<.1)r2=reflect(rd,k); vec3 dir=reflect(r2,normalize(k+vec3(.3,-.5,.4))); vec3 l=nite(normalize(mix(r2,dir,.55))); vec3 ab=exp(-vec3(2.5,.88,.30)*dd*fq*.52); float w=.34+.3*id; acc+=tr*w*l*ab*(.55+.9*id); tr*=1.-w; float cr=sm(.055,.0,d)*sm(.35,.75,id); wh+=tr*cr*(i==0?.55:.38); }
  acc+=tr*nite(rd)*vec3(.16,.42,.86)*.8;
  vec3 c=acc*mix(vec3(.72,.92,1.10),vec3(1.05,1.08,1.10),tone.x)*(.52+1.05*tone.y*tone.y);
  /* light gathered in it: thin places and points glow */
  c+=vec3(.050,.30,.62)*(.10+.55*h*h)*(.35+.65*tone.z);
  c+=vec3(.70,.90,1.05)*wh*(.35+.65*sh);
  c=mix(c,nite(rf)*1.08,fr*.92+.035); float dl=dot(n,LK); c+=vec3(.55,.78,1.)*sm(.15,.95,dl)*.26*sh*(.5+.7*tone.y); c+=vec3(1.)*pow(sat(dot(rf,LK)),90.)*1.4*sh;
  /* a ground edge: thin, white where the moon is, blue where not */
  float w=fwidth(e)+1e-5,ln=sm(2.6,.7,(1.-e)/w); c+=mix(vec3(.10,.38,.74),vec3(.95,1.,1.05),sm(-.35,.6,dl))*ln*.52;
  /* where it broke: a skin of white frost, its grain */
  float g=fb(s.p*9.)*.6+vn(s.p*46.)*.4; float ft=sat(br*1.15-.25+(g-.45)*1.1)*step(.02,br); vec3 sn=mix(vec3(.16,.36,.68),vec3(.84,.94,1.02),sat(dl*.75+.30+(g-.5)*.5)*mix(.45,1.,sh)); c=mix(c,sn,ft*.9);
  c*=mix(.30,1.,ao); return c; }
` });
  const OPEN = `float sh=uPx.z>.5?shT(0,s.w+s.n*.02,.004,.011):1.,ao=skyV(s.w+s.n*.03,s.n);`;
  /* c: three numbers of a facet; edge 0 middle .. 1 rim; along: height 0..1; free: broken 0..1 */
  A.mat(7000, { n: 'cut ice', g: `vec3 n=normalize(s.n); float e=s.x.x,h=s.x.y; vec3 to=pow(s.c.rgb,vec3(.4545)); ${OPEN} vec3 w1=vec3(fb(s.p*2.1+3.),fb(s.p*2.1+9.),fb(s.p*2.1+15.))-.5; vec3 nn=normalize(n+w1*.34+(vec3(vn(s.p*17.),vn(s.p*17.+5.),vn(s.p*17.+11.))-.5)*.07);
    float sn=s.f0.z*sm(.42,.80,n.z+.55*(fb(s.p*4.3)-.45)); if(s.f0.x>.5){way(s,normalize(mix(nn,normalize(n+w1),sn)));return;} vec3 c=glass(s,nn,h,e,to,max(s.x.z,s.f0.w*sm(.5,.0,h+(fb(s.p*5.)-.5)*.7)),ao,sh);
    if(sn>.01){ float g=fb(s.p*11.)*.55+vn(s.p*60.)*.45; vec3 q=normalize(n+w1*1.1); float dl=sat(dot(q,LK)*.85+.15); vec3 k=mix(vec3(.10,.26,.56),vec3(.80,.92,1.03),dl*mix(.35,1.,sh))*(.82+.3*g)*mix(.45,1.,ao); k+=vec3(.9)*step(.985,vn(s.p*90.))*sh; c=mix(c,k,sm(.15,.6,sn+(g-.5)*.5)); } own(s,c);` });
  /* glacier: old pressed ice, in tilted bands, clear blue where it broke, snow on top */
  A.mat(7001, { n: 'glacier ice: banded, deep blue in the breaks', g: `vec3 n=normalize(s.n); float e=s.x.x,h=s.x.y; vec3 to=pow(s.c.rgb,vec3(.4545)); ${OPEN} vec3 w1=vec3(fb(s.p*1.7+3.),fb(s.p*1.7+9.),fb(s.p*1.7+15.))-.5; float bd=s.p.z*6.+s.p.x*1.3+w1.x*3.; float ba=vn(vec2(bd*1.7,2.)),b2=vn(vec2(bd*5.1,7.)); vec3 nn=normalize(n+w1*.55+(vec3(vn(s.p*13.),vn(s.p*13.+5.),vn(s.p*13.+11.))-.5)*.16+vec3(0.,0.,(b2-.5)*.25));
    float sn=s.f0.z*sm(.34,.74,n.z+.6*(fb(s.p*3.1)-.45)); if(s.f0.x>.5){way(s,normalize(mix(nn,normalize(n+w1),sn)));return;} vec3 c=glass(s,nn,h*.55,e,to,max(s.x.z,.30*sm(.45,.75,ba)),ao,sh); c*=mix(.72,1.18,ba); c+=vec3(.05,.20,.34)*sm(.55,.8,b2)*.35; float cr=1.-sm(.01,.055,abs(fb(s.p*vec3(1.6,1.6,.7)+21.)-.5)); c=mix(c,vec3(.010,.060,.21),cr*.62); c+=vec3(.04,.34,.60)*cr*h*.25;
    if(sn>.01){ float g=fb(s.p*8.)*.55+vn(s.p*50.)*.45; vec3 q=normalize(n+w1*1.0); float dl=sat(dot(q,LK)*.85+.15); vec3 k=mix(vec3(.10,.26,.56),vec3(.80,.92,1.03),dl*mix(.35,1.,sh))*(.82+.3*g)*mix(.45,1.,ao); c=mix(c,k,sm(.15,.55,sn+(g-.5)*.5)); } own(s,c);` });
  /* snow: soft, heavy, blue in its shade; free: how hard it is packed */
  A.mat(7002, { n: 'snow', g: `vec3 n=normalize(s.n); ${OPEN} float g=fb(s.p*6.)*.6+vn(s.p*40.)*.4; vec3 w1=vec3(fb(s.p*5.+3.),fb(s.p*5.+9.),fb(s.p*5.+15.))-.5; n=normalize(n+w1*.8); if(s.f0.x>.5){way(s,n);return;} float dl=sat(dot(n,LK)*.80+.18); vec3 k=mix(vec3(.060,.19,.47),vec3(.82,.93,1.03),dl*mix(.30,1.,sh))*(.84+.28*g)*mix(.35,1.,ao); k+=vec3(.05,.20,.34)*pow(1.-sat(dot(n,s.v)),2.)+vec3(.95)*step(.988,vn(s.p*95.))*sh*.8; own(s,k);` });

  /* ================= the solids ================= */
  /* what is left of a great box when these planes have been cut off: [n, d, tag]: kept is n.p < d */
  function cut(PL, R) { R = R || 4; let F = []; for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const u = (a + 1) % 3, v = (a + 2) % 3, P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const p = [0, 0, 0]; p[a] = s * R; p[u] = x * R; p[v] = y * R; return p; }), n = [0, 0, 0]; n[a] = s; F.push({ n, P, tag: -1 }); }
    for (const [n0, d0, tag] of PL) { const l = V.len(n0), n = V.mul(n0, 1 / l), d = d0 / l, G = [], rim = []; let any = false; for (const f of F) { const P = f.P, O = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = V.dot(n, a) - d, db = V.dot(n, b) - d; if (da <= 1e-9) O.push(a); if ((da < -1e-9 && db > 1e-9) || (da > 1e-9 && db < -1e-9)) { const q = V.lerp(a, b, da / (da - db)); O.push(q); rim.push(q); } if (da > 1e-9) any = true; } if (O.length > 2) G.push({ n: f.n, P: O, tag: f.tag }); } if (!any) continue;
      if (rim.length > 2) { let c = [0, 0, 0]; for (const p of rim) c = V.add(c, p); c = V.mul(c, 1 / rim.length); const x = V.nrm(abs(n[2]) < 0.9 ? V.cross([0, 0, 1], n) : V.cross([1, 0, 0], n)), y = V.cross(n, x), L = rim.map(p => [Math.atan2(V.dot(V.sub(p, c), y), V.dot(V.sub(p, c), x)), p]).sort((a, b) => a[0] - b[0]), Q = []; for (const [, p] of L) if (!Q.length || V.len(V.sub(p, Q[Q.length - 1])) > 1e-5) Q.push(p); if (Q.length > 2 && V.len(V.sub(Q[0], Q[Q.length - 1])) < 1e-5) Q.pop(); if (Q.length > 2) G.push({ n, P: Q, tag }); } F = G; } return F; }
  /* its edges ground off: b how wide */
  function ground(PL, b, R) { const F = cut(PL, R), E = new Map(), k = p => p.map(v => Math.round(v * 2e4)).join(), X = []; for (const f of F) for (let i = 0; i < f.P.length; i++) { const p = f.P[i], q = f.P[(i + 1) % f.P.length], a = k(p), c = k(q), id = a < c ? a + '|' + c : c + '|' + a, o = E.get(id); if (o) { if (V.dot(o.n, f.n) < 0.985 && o.tag !== -2 && f.tag !== -2) { const n = V.nrm(V.add(o.n, f.n)); X.push([n, V.dot(n, p) - b * (0.5 + hs(X.length * 3.7 + PL.length)), 9]); } } else E.set(id, { n: f.n, tag: f.tag }); } return cut(PL.concat(X), R); }
  /* faces into the mesh: M places a point (and turns a way); hz its height 0..1; br(f) how broken */
  function faces(B, F, M, hz, sd, br) { F.forEach((f, i) => { let c = [0, 0, 0]; for (const p of f.P) c = V.add(c, p); c = V.mul(c, 1 / f.P.length); const n = M ? M.n(f.n) : f.n, q = p => (M ? M.p(p) : p), r = j => hs(sd * 7.31 + i * 3.17 + j * 11.3), bv = f.tag === 9; B.c(bv ? [0.9, 0.62 + 0.38 * r(1), 0.8] : [r(1), 0.10 + 0.90 * r(2), r(3)]); B.fr(br ? cl(br(f, c)) : 0); const e1 = bv ? 0.8 : 0, a = B.vert(q(c), n, 0, 0, e1, cl(hz(c))), I = f.P.map(p => B.vert(q(p), n, 0, 0, bv ? 0.8 : 1, cl(hz(p)))); for (let j = 0; j < I.length; j++) B.tri(a, I[j], I[(j + 1) % I.length]); }); }
  const frame = (o, d, roll) => { d = V.nrm(d); const u0 = V.nrm(V.cross(abs(d[2]) < 0.95 ? [0, 0, 1] : [0, 1, 0], d)), v0 = V.cross(d, u0), c = cos(roll || 0), s = sin(roll || 0), u = V.add(V.mul(u0, c), V.mul(v0, s)), v = V.cross(d, u); const n = p => V.add(V.add(V.mul(u, p[0]), V.mul(v, p[1])), V.mul(d, p[2])); return { n, p: p => V.add(o, n(p)) }; };
  /* a crystal: sides not alike, leaning in a little, a point off its middle cut by a few steep planes. foot o, way d, long l, half wide w; q: { n, sd, H (height its bytes are told in), tl how long its point is (a part of l), dbl (a point below too), flat } */
  function gem(B, o, d, l, w, q) { const n = q.n || 6, r = k => hs(q.sd * 5.13 + k * 1.71), PL = [], fl = q.flat || 1, lean = q.lean == null ? 0.05 : q.lean; for (let i = 0; i < n; i++) { const a = (i + 0.6 * (r(i) - 0.5)) / n * TAU, k = w * (0.74 + 0.42 * r(i + 20)), x = cos(a), y = sin(a); PL.push([[x, y / fl, lean * (0.3 + r(i + 30))], k, 0]); }
    const ax = [w * (r(41) - 0.5), w * fl * (r(42) - 0.5), l], m = q.tips || 4, st = w / (l * (q.tl || 0.34)); for (let i = 0; i < m; i++) { const a = (i + 0.7 * (r(i + 50) - 0.5)) / m * TAU + r(60) * 6, c = [cos(a), sin(a) / fl, st * (0.55 + 0.95 * r(i + 70))]; PL.push([c, V.dot(c, ax), 1]); if (r(i + 90) < 0.5) { const e = [cos(a + 0.5), sin(a + 0.5) / fl, st * (1.6 + r(i + 80))]; PL.push([e, V.dot(e, ax) - w * 0.05, 1]); } } if (q.dbl) for (let i = 0; i < m; i++) { const a = (i + 0.7 * (r(i + 150) - 0.5)) / m * TAU + r(160) * 6, c = [cos(a), sin(a) / fl, -st * (0.7 + 0.9 * r(i + 170)) / (q.dbl * 1.6)]; PL.push([c, V.dot(c, [-ax[0], -ax[1], -l * q.dbl]), 1]); } else PL.push([[0, 0, -1], 0.04, -2]);
    const M = frame(o, d, q.roll == null ? r(99) * 6 : q.roll), H = q.H || l, z0 = q.dbl ? -l * q.dbl : 0; faces(B, ground(PL, w * (q.bev == null ? 0.07 : q.bev), max(l, w) * 2.2), M, p => (q.H ? M.p(p)[2] / H : (p[2] - z0) / (l - z0)), q.sd, q.br); }
  /* a block out of a few planes: half sizes h; q: { cuts, sd, rough 0..1 (how many of its faces are broken white) } */
  function block(B, o, h, q) { const r = k => hs(q.sd * 3.97 + k * 2.13), PL = []; for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const n = [0, 0, 0]; n[a] = s; n[(a + 1) % 3] = (r(a * 2 + s + 3) - 0.5) * 0.5; n[(a + 2) % 3] = (r(a * 2 + s + 13) - 0.5) * 0.5; PL.push([n, h[a] * (0.9 + 0.2 * r(a + s + 23)), 0]); } for (let i = 0, m = q.cuts == null ? 9 : q.cuts; i < m; i++) { const z = (r(i + 40) * 2 - 1) * 0.9, a = r(i + 50) * TAU, k = sqrt(1 - z * z), n = [cos(a) * k, sin(a) * k, z], e = hypot(n[0] * h[0], n[1] * h[1], n[2] * h[2]); PL.push([n, e * (0.86 + 0.34 * r(i + 60)), 1]); } const M = q.d ? frame(o, q.d, q.roll) : { n: p => p, p: p => V.add(o, p) }, H = q.H || h[2] * 2, z0 = q.H ? 0 : -h[2]; faces(B, ground(PL, min(h[0], h[1], h[2]) * (q.bev == null ? 0.07 : q.bev), 8), M, p => (q.H ? M.p(p)[2] / H : (p[2] - z0) / H), q.sd, (f, c) => (f.tag !== 9 && hs(q.sd + c[0] * 13.7 + c[2] * 7.1) < (q.rough || 0) ? 0.75 : 0)); }
  const GM = {}, once = (k, f) => GM[k] || (GM[k] = f());
  const mesh = (k, f) => () => once(k, () => { const B = A.builder(1); B.m(7000); f(B, A.rnd(k.length * 31 + k.charCodeAt(k.length - 1) * 7 + k.charCodeAt(0))); return B.done(); });

  return { A, cut, ground, gem, block, faces, frame, mesh, GM, once, hs };
})();
if (typeof window !== 'undefined') window.DRAGOON_ICE = DRAGOON_ICE;
