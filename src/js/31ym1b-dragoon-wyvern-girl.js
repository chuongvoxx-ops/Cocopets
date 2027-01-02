/* ---------- v746 HERO · the Dragoon, rank V, the girl: the user's own model (Tripo, 1.1 million triangles), taken apart, brought into the Dragoon's own joints and packed by tools/hero/wyvern-girl (README there) ----------
   It lies beside the page (assets/hero/dragoon-girl5.js, fetched when first worn) and is a look of DRAGOON_BODY (31ym1 `also`): every film of 31ym2 plays on her unchanged. Lance and seal are those of the look before (range `dragoon`); dragoon-g5.js stays for when the new file cannot be had.
   Painted as the Assassins' new bodies are (31y1b `paint`): two sheets of colour, one of relief (normal x, normal y; blue: 0 cloth, .07 .. .27 her lids, .35 cut stone, .5 to 1 steel). A point: x.x 0 clothes, .5 her head, 1 her tail of hair; x.z how loosely it hangs; x.w where things touch.
   Materials: 7460 she, 7461 her wings. ---------- */
(() => {
  if (typeof DRAGOON_BODY === 'undefined' || !DRAGOON_BODY || !DRAGOON_BODY.also || typeof HERO_BODY === 'undefined' || !HERO_BODY || !HERO_BODY.paint || typeof AF_ART === 'undefined') return;
  const W1 = typeof window !== 'undefined' ? window : {}, { keeper, unpack, LIB, PRE, G1 } = HERO_BODY.paint, M0 = 7460, cl = v => (v < 0 ? 0 : v > 1 ? 1 : v), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const L = { data: () => (W1.HERO_DRAGOON || {}).g5n, file: 'dragoon-girl5.js?v=1', range: 'dragoong5', light: DRAGOON_BODY.LIGHT, lid: { at: ['.0090', '.0680', '1.325'], mid: '.895,.590,.485', out: '-.050,-.110,-.100', up: '-.020,-.040,-.040', tone: '1.0,1.0,1.0' },
    metal: `vec3 silver(S s,vec3 c,vec3 n,float nv){ vec3 F=mix(mix(c,vec3(dot(c,vec3(.34))),.45)*vec3(1.42,1.46,1.54)+.02,vec3(.84,.92,1.08),pow(1.-nv,4.)); return F*studio(reflect(-uV,n)); }` };
  /* (this body's numbers: uF[0] shut, flare, lag; uF[1] rim, a lancer of ice, -, air) */
  const own = t => t.replace(/uF\[0\]\.y/g, '0.'), LIBD = own(LIB(L)).replace('vec3(.42,.22,.85)', 'vec3(.16,.50,.85)').replace(/vec3\(\.060,\.045,\.110\),vec3\(\.022,\.020,\.050\)/, 'vec3(.030,.055,.130),vec3(.018,.026,.060)') + `
void her(inout S s){ float o=mix(s.x.w,1.,small(s)*.45); s.a*=mix(vec3(.34,.38,.50),vec3(1.),sm(.0,.62,o)); vec3 n=normalize(s.n); float nv=max(0.,dot(n,uV)); s.em+=vec3(.30,.72,1.25)*sm(.50,.95,1.-nv)*s.f1.x*.75;
  if(s.f1.y>0.){ float k=s.f1.y; vec3 f=flat_(s); float fv=sat(dot(f,uV)),e=pow(1.-nv,2.2),a=fb(s.p.xz*5.+s.p.y*3.),cr=sm(.03,.0,abs(a-.5))*.5; vec3 i=mix(vec3(.012,.070,.24),vec3(.10,.40,.86),fv*fv)+vec3(.55,.95,1.25)*(e*1.15+cr*.5)+studio(reflect(-uV,f))*.30; s.em=mix(s.em,i,k); s.a*=1.-k; s.me*=1.-k; s.sh*=1.-k; s.ri*=1.-k; s.al*=mix(1.,(.42+.58*sat(e*1.4+fv*.2))*sm(-.05,.30,s.p.z+(a-.5)*.3),k); }
  if(s.f1.z<-1.01)inked(s); }
`;
  const V = `float w=x.z; if(w>.002){ float ww=w*w; vec2 r=P.xy; float l=max(.05,length(r)); vec2 o=r/l; float up=P.z; float fl=f0.y*w; P.xy+=o*fl*(.55+.45*w); P.z+=fl*.34*step(0.,f0.y); P.xy+=f0.zw*ww; P.z+=length(f0.zw)*ww*.30; float ph=uTm*(3.1+f1.w*2.2)-up*7.-l*5.+atan(r.y,r.x)*3.; float am=(.010+.030*f1.w)*ww*(x.x>.9?.35:1.); P.xy+=o*sin(ph)*am+vec2(-o.y,o.x)*cos(ph*.73+up*4.)*am*.8; P.z+=sin(ph*1.21+1.7)*am*.55; }`;
  const E = ['.0090', '.0680', '1.3240', '1.33', '.0090', '1.3240', '.0385,.0295'];
  AF_ART.mat(M0, { n: 'dragoong5', v: V, g: own(G1 + PRE(L)) + `
      { float l=dot(c,vec3(.30,.55,.15)); c=max(vec3(0.),mix(vec3(l),c,hd>.25?1.04:1.16))*mix(.86,1.06,sm(.005,.30,l)); }
      float gr=sqrt(c.g/max(c.r,.002)),warmth=sm(.05,.14,c.r-c.b),sk=(hd<.25?warmth*sm(.60,.68,gr)*sm(.20,.34,c.r)*step(.12,abs(s.p.y))*(1.-step(1.16,s.p.z)):hd<.75?warmth*sm(.58,.66,gr)*sm(.10,.20,c.r):0.)*(1.-sm(.5,.7,m.b)),hr=sm(.25,.45,hd)*(1.-sk);
      float eye=0.; bool shut=false; if(lz>.01){ shut=lids(c,s.p); if(shut){ sk=1.; hr=0.; s.n=normalize(mix(s.n,ln,lz)); s.x.w=mix(s.x.w,1.,lz); } else { vec2 e=vec2(abs(s.p.y-${E[4]})-${E[1]},s.p.z-${E[5]}); eye=sm(1.05,.90,length(e/vec2(${E[6]})))*sm(.05,.20,max(c.r,max(c.g,c.b))); } }
      float me=sm(.55,.85,m.b)*(1.-sk),gem=sm(.10,.28,m.b)*sm(.72,.45,m.b)*(1.-sk),ice=(1.-sk)*(1.-hr)*(1.-me)*(1.-gem)*(1.-eye)*sm(.06,.30,c.b);
      s.a=c*mix(vec3(.50,.53,.58),mix(vec3(.50,.53,.52),vec3(.60),sm(.80,.92,gr)*eye),hr)*mix(vec3(1.),vec3(1.14,1.12,1.08),sk); s.ro=mix(.66,.50,hr); s.sh=mix(.14,.05,max(hr,sk)); s.ri=mix(.24,.30,max(sk,hr)); s.tr=.20*ice;
      if(me>.01){ s.a*=1.-.34*me; s.me=.28*me; s.ro=mix(s.ro,.30,me); s.sh*=1.-me; }
      if(sk>.01){ float nl=dot(normalize(s.n),uL); s.x.w=mix(s.x.w,mix(.45,1.,s.x.w),sk); s.a*=mix(vec3(1.),mix(vec3(1.),vec3(1.05,.90,.84),sm(.35,-.25,nl)),sk); }
      vec3 k=s.a; if(eye>.01){ s.x.w=mix(s.x.w,1.,eye); s.ro=mix(s.ro,.16,eye); s.sh*=1.-eye; }
      her(s); float live=s.f1.z<-1.01?0.:1.-s.f1.y; if(live>0.){
        vec3 em=k*mix(vec3(.050,.055,.068),vec3(.13,.075,.055),sk); em=mix(em,k*.44,eye);
        if(hr>.01){ vec3 T=normalize(cross(n,vec3(.25,.95,.15))),h=normalize(uL+uV); float th=dot(T,h),an=pow(sqrt(max(0.,1.-th*th)),34.)*sm(-.2,.45,dot(n,uL)); em+=hr*(k*.07+(k*1.5+vec3(.11,.040,.026))*an*.36*mix(.25,1.,s.x.w)+vec3(.07,.13,.22)*pow(1.-nv,3.)*sm(-.2,.6,n.z)*.15); }
        if(me>.01)em+=me*silver(s,c,n,nv)*mix(.22,1.,sm(.1,.75,s.x.w))*.44;
        if(gem>.01)em+=gem*(c*vec3(.60,1.30,1.45)*(.46+.95*pow(nv,2.5))+studio(reflect(-uV,normalize(mix(n,flat_(s),.5))))*.30);
        if(ice>.01)em+=ice*(c*vec3(.55,.95,1.20)*(.07+.30*pow(1.-nv,2.))+(big>0.?studio(reflect(-uV,n)):vec3(.30,.34,.46))*mix(.05,.20,pow(1.-nv,2.))*mix(.35,1.,s.x.w));
        float cloth=(1.-sk)*(1.-hr)*(1.-me)*(1.-eye); em+=cloth*(k*pow(1.-nv,2.2)*vec3(.55,.85,1.35)*.8+(k*.30+vec3(.002,.006,.018))*small(s)); s.em+=em*live; }
      else if(s.f1.z<-1.01&&eye>.3)s.em=vec3(3.2,.75,.12)*(.35+1.6*sat(dot(c,vec3(.5))))*eye;
      if(s.f1.y>0.)s.em+=vec3(1.2,2.6,3.4)*s.f1.y*eye;` });
  /* the skins of her wings: thin ice, the light behind comes through; their bones are steel */
  AF_ART.mat(M0 + 1, { n: 'dragoong51', v: V, g: own(G1) + `float me=sm(.55,.85,m.b),pale=sm(.25,.75,c.r); s.a=c*mix(.50,.60,pale); s.ro=mix(.30,.28,me); s.me=.20*me; s.sh=.05*(1.-me); s.ri=.35; float back=pow(sat(dot(-uV,uL)*.5+.55),1.3)+sat(-dot(n,uL))*.7; vec3 k=s.a; her(s);
      if(s.f1.z>=-1.01)s.em+=((1.-me)*(c*vec3(.55,.95,1.20)*(.16+.50*back)+c*c*vec3(.5,.9,1.1)*(.14+.05*sin(s.t*1.3+s.p.z*5.))+(big>0.?studio(reflect(-uV,n)):vec3(.3,.34,.46))*mix(.05,.30,pow(1.-nv,2.)))+me*silver(s,c,n,nv)*.48+k*.12*small(s))*(1.-s.f1.y);` });
  /* how loosely a point hangs (as tools/hero/pack-dragoon.py has it): along the chain of joints it belongs to */
  const N0 = () => W1.HERO_DRAGOON.clips, HANG = { Ponytail: ['Ponytail_1', 0.55, 0.55], Tail: ['Tail_1', 0.70, 0.55], Train: ['Train', 0.62, 0.95], Tasset: ['Tasset_', 0.50, 0.62] };
  function hangs() { const C = N0(), F = L.data(), R = F.bones.map(i => { const n = C.names[i], [a, b] = n.split('_'), h = HANG[a]; if (/^Wing/.test(n)) return { p: [-0.13, n.endsWith('_R') ? 0.09 : -0.09, 1.10], l: 1.1 * 0.95, t: 0.16 }; return h ? { p: C.at[C.names.indexOf(h[0].endsWith('_') ? h[0] + b : h[0])], l: h[1] * 0.95, t: h[2] } : null; }), one = (r, x, y, z) => (r ? r.t * ss(0.02, r.l, Math.hypot(x - r.p[0], y - r.p[1], z - r.p[2])) : 0); return (x, y, z, a, b, w) => one(R[a], x, y, z) * (1 - w) + (w > 0 ? one(R[b], x, y, z) * w : 0); }
  const build = function* () { const F = L.data(), B = AF_ART.builder(1), h = hangs(); yield* unpack(F.body, M0, B, h); yield* unpack(F.wing, M0 + 1, B, h); const body = yield* B.doneIn(900); body.skin = true; yield; const lance = yield* DRAGOON_BODY.unpack(F.lance); yield; const sigil = yield* DRAGOON_BODY.unpack(F.sigil); return { body, lance, sigil }; };
  const Z = keeper('dragoon g5', L, LIBD, build, ['body', 'lance']);
  const at = n => N0().names.indexOf(n); let PV = null; const pivots = () => PV || (PV = { [at('Wing_R')]: [-0.13, 0.09, 1.10], [at('WingTip_R')]: [-0.2962, 0.382, 1.3819], [at('Wing_L')]: [-0.13, -0.09, 1.10], [at('WingTip_L')]: [-0.2962, -0.382, 1.3819] });
  DRAGOON_BODY.also('g5', { key: 'dragoon g5', range: L.range, data: L.data, has: Z.has, load: Z.load, mesh: Z.mesh, rest: Z.rest, get pivots() { return pivots(); }, lift: 0.46 /* how much more the skirt goes up with a thigh */, fists: { R: [0.03489, 0.19069, 0.98103], L: [-0.6392, -0.7690, 0] } /* where the thumb's side of each fist looks at rest */ });
})();
