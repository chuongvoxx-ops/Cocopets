/* ---------- v736 HERO · the girl Assassin's third rank, Ravenveil, in a new body: the user's own model (Tripo, 1.3 million triangles), taken apart, brought out of its pose into the bones of 31y0 and packed by tools/hero/raven (README there) ----------
   It lies beside the page (assets/hero/a3.js, fetched when it is first worn) and is one of HERO_BODY's looks (31y1 `also`): her bones, clips, blades' places and A.at are the same as every other look's.
   { body, blade } two meshes (31y1b `unpack`: a small binary coder, the other half of st8.py), aura (the seal on the floor, the wisps), tex: two sheets of colour and one of relief (both sheets' halves side by side: normal x, normal y; blue: 0 cloth, .35 cut stone, 1 silver).
   A point's bytes: x.x 0 clothes, .5 her head (skin or hair, told by the colour), 1 hair; x.w where things touch. Materials 5410 her, 5411 her daggers, 5412 the aura's light (range `raven`). uF as in 31y1. ---------- */
(() => {
  if (typeof HERO_BODY === 'undefined' || !HERO_BODY || !HERO_BODY.also || typeof AF_ART === 'undefined') return;
  const W1 = typeof window !== 'undefined' ? window : {}, HER = 5410, FEATHER = 5411, AURA = 5412, VER = 1, D = () => W1.HERO_RAVEN || null, abs = Math.abs, hyp = Math.hypot;
  /* ================= the file ================= */
  let LD = null, gave = false; /* she may be put on when her sheets are read and her program is made: till then the look before stays (no moment without her). gave: it took too long, she comes as she is */
  const ready = () => { dress(); return gave || !AF_ART.holders.length || AF_ART.ready('raven', false); }, warm = async () => { for (let i = 0; i < 400 && !ready(); i++) await new Promise(r => setTimeout(r, 25)); if (!ready()) gave = true; return true; };
  const load = () => (D() ? warm() : LD || (LD = (async () => { const go = u => new Promise(r => { const s = document.createElement('script'); s.src = u + 'a3.js?v=' + VER; s.onload = () => { s.remove(); r(!!D()); }; s.onerror = () => { s.remove(); r(false); }; document.head.appendChild(s); }), ok = (await go('hero/')) || (await go('assets/hero/')); if (!ok) LD = null; else await warm(); return ok; })()));
  const bytes = d => { const s = atob(d), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return b; };
  /* ================= the mesh: triangles told from edge to edge, a new point from the two before it and the one across ================= */
  function* unpack(M, mat, B) { const b = bytes(M.d); yield; let o = 1, rg = 0xffffffff, cd = 0; for (let i = 0; i < 4; i++) cd = ((cd << 8) | b[o++]) >>> 0;
    const pr = new Uint16Array(7040).fill(1024), bit = c => { const p = pr[c], bd = (rg >>> 11) * p; let r; if (cd < bd) { rg = bd; pr[c] = p + ((2048 - p) >> 4); r = 0; } else { rg -= bd; cd = (cd - bd) >>> 0; pr[c] = p - (p >> 4); r = 1; } while (rg < 0x1000000) { rg = (rg << 8) >>> 0; cd = ((cd << 8) | (b[o++] || 0)) >>> 0; } return r; };
    const uint = st => { const q = st * 96; let c = 1; for (let i = 0; i < 5; i++) c = c * 2 + bit(q + c); const k = c & 31; if (k < 2) return k; let v = 1; for (let i = k - 2; i >= 0; i--) { const j = k - 2 - i; v = v * 2 + bit(q + (j < 2 ? 32 + j * 20 + k : 72 + (i < 8 ? i : 8))); } return v; }, sint = st => { const u = uint(st); return u & 1 ? -((u + 1) >> 1) : u >> 1; };
    const n = M.n, nt = M.t, X = new Int32Array(n * 2), at = new Int32Array(n), P = new Int32Array(n * 3), N = new Int16Array(n * 2), O = new Int16Array(n), BA = new Uint8Array(n), BB = new Uint8Array(n), W = new Uint8Array(n), H = new Uint8Array(n), I = new Uint32Array(nt * 3), E = new Set(), K = n + 1, st = []; let nc = 0, np = 0, t = 0;
    const vert = (a, b1, d) => { const v = nc++, p2 = v * 2; if (a < 0) a = v - 1; if (bit(7000)) at[v] = np - 1 - uint(1); else { const p = np++, q = p * 3; at[v] = p; const pa = a < 0 ? -1 : at[a]; let wq = 0;
        if (pa < 0) O[p] = 32; else { const i = pa * 3; if (d < 0) { for (let j = 0; j < 3; j++) P[q + j] = P[i + j]; N[p * 2] = N[pa * 2]; N[p * 2 + 1] = N[pa * 2 + 1]; O[p] = O[pa]; } else { const pb = at[b1], pd = at[d]; for (let j = 0; j < 3; j++) P[q + j] = P[i + j] + P[pb * 3 + j] - P[pd * 3 + j]; N[p * 2] = (N[pa * 2] + N[pb * 2]) >> 1; N[p * 2 + 1] = (N[pa * 2 + 1] + N[pb * 2 + 1]) >> 1; O[p] = (O[pa] + O[pb]) >> 1; } BA[p] = BA[pa]; BB[p] = BB[pa]; wq = W[pa]; H[p] = H[pa]; }
        const s0 = d < 0 ? 5 : 2; for (let j = 0; j < 3; j++) P[q + j] += sint(s0 + j); N[p * 2] += sint(8); N[p * 2 + 1] += sint(9); O[p] += sint(10); const same = bit(7001); if (!same) { BA[p] = uint(11); BB[p] = uint(12); wq = 0; } W[p] = BA[p] !== BB[p] ? wq + sint(same ? 13 : 14) : 0; H[p] = (H[p] + uint(21)) % 3; }
      if (a >= 0) { if (d < 0) { X[p2] = X[a * 2]; X[p2 + 1] = X[a * 2 + 1]; } else { X[p2] = X[a * 2] + X[b1 * 2] - X[d * 2]; X[p2 + 1] = X[a * 2 + 1] + X[b1 * 2 + 1] - X[d * 2 + 1]; } } const s1 = d < 0 ? 17 : 15; X[p2] += sint(s1); X[p2 + 1] += sint(s1 + 1); return v; };
    const tri = (a, b1, c) => { I[t * 3] = a; I[t * 3 + 1] = b1; I[t * 3 + 2] = c; t++; E.add(a * K + b1); E.add(b1 * K + c); E.add(c * K + a); };
    while (t < nt) { const T = [0, 0, 0]; let pv = -1; for (let i = 0; i < 3; i++) { T[i] = bit(7020) ? vert(pv, -1, -1) : nc - 1 - uint(20); pv = T[i]; } const [a, b1, c] = T; tri(a, b1, c); st.push(a, b1, c, b1, c, a, c, a, b1);
      while (st.length) { const d = st.pop(), q = st.pop(), p = st.pop(); if (E.has(q * K + p) || !bit(7030)) continue; let c1; if (bit(7031)) c1 = vert(p, q, d); else if (bit(7010)) { const j = bit(7011), m = st.length - 3 - j * 3; c1 = st[m + bit(7012 + j)]; } else c1 = nc - 1 - uint(19); tri(q, p, c1); st.push(p, c1, q, c1, q, p); if (t % 3000 === 0) yield; } }
    if (o > b.length + 8 || nc !== n) throw new Error('hero a3: the file is damaged'); yield;
    const base = B.nv || 0; for (let v = 0; v < n; v++) { const p = at[v], q = p * 3; let x = N[p * 2] / 127, y = N[p * 2 + 1] / 127; const z = 1 - abs(x) - abs(y); if (z < 0) { const r = x; x = (1 - abs(y)) * (x >= 0 ? 1 : -1); y = (1 - abs(r)) * (y >= 0 ? 1 : -1); } const l = hyp(x, y, z) || 1; B.m(mat).c([1, 1, 1]).oc(O[p] / 63).fr(0).bn(BA[p], BB[p], W[p] / 63); const sh = X[v * 2] >> 12; B.vert([M.lo[0] + P[q] * M.s, M.lo[1] + P[q + 1] * M.s, M.lo[2] + P[q + 2] * M.s], [x / l, y / l, z / l], sh + (X[v * 2] & 4095) / 4095, X[v * 2 + 1] / 4095, H[p] / 2, 0); if (v % 4000 === 3999) yield; }
    for (let i = 0; i < I.length; i += 3) B.tri(base + I[i], base + I[i + 1], base + I[i + 2]); B.nv = base + n; }
  function aura(M, B) { const b = bytes(M.d).buffer, n = M.n, P = new Uint16Array(b, 0, n * 3), I = new Uint16Array(b, n * 6, M.t * 3), C = new Uint8Array(b, n * 6 + M.t * 6, n * 3), Q = new Uint8Array(b, n * 9 + M.t * 6, n * 2), base = B.nv || 0, f = (a, k) => M.lo[k] + (M.hi[k] - M.lo[k]) * a / 65535; for (let i = 0; i < n; i++) { const j = i * 3; B.m(AURA).c([C[j] / 255, C[j + 1] / 255, C[j + 2] / 255]).oc(1).fr(0).bn(Q[i * 2], Q[i * 2 + 1], 0); B.vert([f(P[j], 0), f(P[j + 1], 1), f(P[j + 2], 2)], [0, 0, 1], 0, 0, 0, 0); } for (let i = 0; i < I.length; i += 3) B.tri(base + I[i], base + I[i + 1], base + I[i + 2]); B.nv = base + n; }
  function* make() { const F = D(), B = AF_ART.builder(1), L = AF_ART.builder(1); yield* unpack(F.body, HER, B); aura(F.aura, B); yield; const body = B.done(); body.skin = true; yield; yield* unpack(F.blade, FEATHER, L); const blade = L.done(); blade.skin = true; return { body, blade }; }

  /* ================= her surface ================= */
  const LIB = `
vec3 tx(float l,vec2 u){return lin(texture(uTx,vec3(u,l)).rgb);}
${HERO_BODY.INKED}
/* a studio of soft lamps round her: a tall window left, a strip right, violet from behind and under, a dark band at the horizon (that is what makes silver read as silver) */
vec3 studio(vec3 r){ float up=r.z; vec3 c=mix(vec3(.060,.045,.110),vec3(.022,.020,.050),sm(-.70,.02,up)); c=mix(c,vec3(.36,.38,.52),sm(.02,.62,up)); c+=vec3(2.45,2.40,2.50)*sm(.78,.95,dot(r,normalize(vec3(-.55,.42,.72)))); c+=vec3(1.25,1.20,1.50)*sm(.90,.97,dot(r,normalize(vec3(.78,.52,.34)))); c+=vec3(.42,.22,.85)*sm(.72,.96,dot(r,normalize(vec3(.10,.90,-.42)))); c+=vec3(.70,.62,1.05)*sm(.90,.985,dot(r,normalize(vec3(-.92,-.10,.36)))); c*=1.-.60*sm(.13,.02,abs(up-.10)); return c; }
/* the relief, laid in the frame the sheet makes on the screen */
vec3 relief(S s,vec2 u,vec2 m){ vec3 N=normalize(s.n)*s.fc,a=dFdx(s.w),b=dFdy(s.w); vec2 p=dFdx(s.q),q=dFdy(s.q); float d=p.x*q.y-p.y*q.x; d=d<0.?-1.:1.; vec3 T=(a*q.y-b*p.y)*d,B=(b*p.x-a*q.x)*d; T-=N*dot(T,N); B-=N*dot(B,N); float lt=dot(T,T),lb=dot(B,B); if(lt<1e-16||lb<1e-16)return normalize(s.n); vec3 n=normalize(T*inversesqrt(lt)*m.x+B*inversesqrt(lb)*m.y+N*sqrt(max(.03,1.-dot(m,m)))); float k=dot(n,uV); if(k<.03)n=normalize(n+uV*(.03-k)); return n; }
/* (the same words as 31y1's hero: her shadows, a violet rim, a shade of ink, a blow's light, black in the white) */
void hero(inout S s){ float o=s.x.w; s.a*=mix(.62,1.,sm(.0,.55,o)); float nv=max(0.,dot(normalize(s.n),uV)),r=sm(.55,.92,1.-nv); s.em+=vec3(.55,.22,1.)*r*uF[1].x; float k=uF[1].y; if(k>0.){ float rr=pow(1.-nv,1.6); s.a=mix(s.a,vec3(.014,.006,.034),k); s.em=mix(s.em,vec3(.34,.10,.80)*rr*1.3+vec3(.030,.010,.075),k); s.ri*=1.-k; s.sh*=1.-k; s.me*=1.-k; } float bl=uF[1].z; if(bl>0.){ float q=max(0.,dot(normalize(s.n),normalize(vec3(.40,-.35,-.25)))),e=pow(1.-nv,3.); s.em+=(s.a*1.1+.03)*mix(vec3(.62,.30,1.35),vec3(.85,.92,1.15),uF[1].w)*(q*q*1.5+e*.8)*bl; } else if(bl<-1.01){ inked(s); } else if(bl<0.){ s.a*=1.+bl*.93; s.em*=1.+bl; s.sh*=1.+bl; s.ri*=1.+bl; } }
/* her eyes shut: skin over them and one dark line, low for a blink, arched for joy */
bool lids(inout vec3 a,vec3 p){ if(max(uF[0].x,uF[0].y)<.5||p.x<.07)return false; vec2 e=vec2(abs(p.y-.0030)-.0595,p.z-1.3300); e.y-=.10*e.x; float l=length(e/vec2(.0400,.0280)); if(l>1.)return false; float x=e.x/.036,y=uF[0].y>.5?.008-.019*x*x:-.014+.010*x*x; a=mix(a,mix(vec3(.78,.385,.255),vec3(.030,.013,.020),sm(.0036,.0020,abs(e.y-y))*sm(1.04,.90,abs(x))),sm(1.,.84,l)); return true; }
/* (small on the map the dark cloth would close up to one dark mass: it lights up a little) */
float small(S s){ return sm(300.,100.,s.px); }
vec3 silver(S s,vec3 c,vec3 n,float nv){ vec3 F=mix(mix(c,vec3(dot(c,vec3(.34))),.70)*vec3(1.50,1.46,1.44)+.02,vec3(.86,.84,1.02),pow(1.-nv,4.)); return F*studio(reflect(-uV,n)); }
`;
  const G1 = `float pg=step(1.,s.q.x); vec2 u=vec2(s.q.x-pg,s.q.y); vec3 c=tx(pg,u),m=texture(uTx,vec3((u.x+pg)*.5,u.y,2.)).rgb; vec3 n=relief(s,u,(m.xy-.50196)*2.); s.n=n; float nv=sat(dot(n,uV)),hd=s.x.x;`;
  const MATS = {
    [HER]: G1 + `
      { float l=dot(c,vec3(.30,.55,.15)); c=max(vec3(0.),mix(vec3(l),c,1.10))*mix(.66,1.10,sm(.005,.22,l)); } /* (his painting: deeper darks, fuller colours than the baked sheet) */
      float gr=sqrt(c.g/max(c.r,.002)),br=sqrt(c.b/max(c.r,.002)),warmth=sm(.06,.16,c.r-c.b),sk=(hd<.25?warmth*sm(.56,.64,gr)*sm(.16,.30,c.r):hd<.75?warmth*sm(.60,.67,gr)*sm(.10,.20,c.r):0.)*(1.-sm(.5,.7,m.b)),hr=sm(.25,.45,hd)*(1.-sk);
      float eye=0.; bool shut=false; if(hd>.25&&s.p.x>.07&&abs(s.p.z-1.33)<.03&&abs(abs(s.p.y-.003)-.0595)<.042){ shut=lids(c,s.p); if(shut){ sk=1.; hr=0.; s.n=normalize(vN)*s.fc; } else { vec2 e=vec2(abs(s.p.y-.003)-.0595,s.p.z-1.331); eye=sm(1.05,.90,length(e/vec2(.037,.0235)))*sm(.05,.20,max(c.r,max(c.g,c.b))); } }
      float me=sm(.55,.85,m.b)*(1.-sk),gem=sm(.10,.28,m.b)*sm(.72,.45,m.b)*sm(.02,.14,min(c.g,c.b)-c.r);
      s.a=c*mix(vec3(.60,.60,.62),vec3(.56,.40,.41),hr)*mix(vec3(1.),vec3(1.16,1.24,1.30),sk)*(1.+.22*(1.-max(sk,hr))*(1.-m.b)*sm(.02,.10,min(c.g,c.b)-c.r*1.3)); s.ro=mix(.78,.50,hr); s.sh=mix(.14,.08,max(hr,sk)); s.ri=mix(.16,.30,max(sk,hr)); if(sk+hr<.5)s.a*=mix(.74,1.06,sm(.0,.16,dot(c,vec3(.34))));
      if(me>.01){ s.a*=1.-.30*me; s.me=.28*me; s.ro=mix(s.ro,.30,me); s.sh*=1.-me; }
      if(sk>.01){ float nl=dot(normalize(s.n),uL); s.x.w=mix(s.x.w,mix(.45,1.,s.x.w),sk); s.a*=mix(vec3(1.),mix(vec3(1.),vec3(1.05,.90,.84),sm(.35,-.25,nl)),sk); }
      vec3 k=s.a; if(eye>.01){ s.x.w=mix(s.x.w,1.,eye); s.ro=mix(s.ro,.16,eye); s.sh*=1.-eye; }
      hero(s); float live=uF[1].z<-1.01?0.:1.-uF[1].y; if(live>0.){
        vec3 em=k*mix(vec3(.050,.052,.060),vec3(.13,.070,.048),sk); em=mix(em,k*.44,eye);
        if(hr>.01){ vec3 T=normalize(cross(n,vec3(.25,.95,.15))),h=normalize(uL+uV); float th=dot(T,h),an=pow(sqrt(max(0.,1.-th*th)),34.)*sm(-.2,.45,dot(n,uL)); em+=hr*(k*.06+(k*1.6+vec3(.10,.030,.016))*an*.34*mix(.25,1.,s.x.w)); }
        if(me>.01)em+=me*silver(s,c,n,nv)*mix(.22,1.,sm(.1,.75,s.x.w))*.60;
        if(gem>.01){ em+=gem*(c*vec3(.60,1.35,1.45)*(.42+.95*pow(nv,2.5))+studio(reflect(-uV,normalize(mix(n,flat_(s),.5))))*.30); }
        float cl=(1.-sk)*(1.-hr)*(1.-me)*(1.-eye); em+=cl*(k*pow(1.-nv,2.2)*vec3(.9,.85,1.35)+studio(reflect(-uV,n))*mix(k,vec3(.06,.07,.14),.15)*.10+(k*.34+vec3(.002,.004,.010))*small(s)); s.em+=em*(uF[1].z<0.?1.+uF[1].z:1.)*live; }
      else if(uF[1].z<-1.01&&eye>.3)s.em=mix(vec3(3.4,.55,.06),vec3(3.2,1.7,.55),uF[1].w)*(.35+1.6*sat(dot(c,vec3(.9))))*eye;
      if(uF[1].y>0.)s.em+=vec3(.75,.45,1.)*uF[1].y*eye;`,
    [FEATHER]: G1 + `float me=sm(.45,.85,m.b); s.a=c*(.68-.12*me); s.ro=mix(.52,.30,me); s.me=.25*me; s.sh=.16*(1.-me); s.ri=.5; vec3 k=s.a; hero(s); if(uF[1].z>=-1.01)s.em+=(k*.07+k*pow(1.-nv,2.)*vec3(.8,.75,1.2)*.8+silver(s,c,n,nv)*mix(.10,.42,me))*(1.-uF[1].y)*(uF[1].z<0.?1.+uF[1].z:1.);`,
    [AURA]: `s.a=vec3(0.); s.em=s.c.rgb*mix(1.35,.30,uF[1].y); s.ri=0.; s.sh=0.; s.oc=1.;` };
  for (const id in MATS) AF_ART.mat(+id, { n: 'raven' + id, g: MATS[id] });
  let dressed = false; const dress = () => { if (!dressed && D()) { dressed = true; AF_ART.dress('raven', { img: D().tex, size: 1024, lib: LIB }); } return dressed; };
  HERO_BODY.also('a3', { range: 'raven', hang: 0.62, mantle: 0.5, has: () => !!D() && ready(), load, make, dress });
})();
