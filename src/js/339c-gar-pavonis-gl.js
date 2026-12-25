/* ---------- PAVONIS, THE STAINED STAR, in three dimensions (Rift 2, vNEXT HD; the rules are 339b's: this is the body behind AF_B2's draw(S)) ----------
   A great peacock out of the glasshouse's own wreck: a birdcage of dark verdigris iron, moss and a creeper at its hips, glass scales leaded between its ribs with a light
   behind them; a long glass neck, an iron mask, five glass quills with a star on each; folded wings of leaded panes; and THE FAN, the rose window it was made from:
   thirteen long feathers, twelve shorter between them, eleven short ones in front, each a strip of coloured panes in lead that ends in an EYE, a disc of blue night with an unborn star in it.
     the fan    every feather is a chain of bones. Shut it is a train on the floor (it whips after a turn); open it stands in a plane behind him that leans and turns a little to the
                viewer, whichever way he looks: a rose window seen from its own side is only a line. It opens feather by feather (S.st.v.o0 ..): a quarter at a time, or a wave
     the head   is led in the world, not on the body: it stands still while he steps, then darts on (the neck is a curve between breast and head)
     wounds     panes are missing from the first; more with every wound; under half his health some feathers are bare lead and iron (the threshold rides in the vertex)
     f0, f1     f0: crest, wounds, act, flash;  f1: the eyes' mask (bit i: eye i is lit, 13 bits), how far the mask counts, the light that runs out along the feathers (0 .. 1.4), the glass's own light
   Bind pose: standing, the wings folded, all feathers lying on one another along x. Materials 3820-3839 (the range `garpavo`, 30a2), made only for his stage. ---------- */
const AF_PAVONIS = (() => {
  if (typeof AF_B2 === 'undefined') return null;
  const { sin, cos, max, min, pow, abs, sqrt, hypot, PI, TAU, GY, ZK, cl, lerp, ss, hash, angd, add, sub, mul, cross, nrm, mix, se, tab, bez, chain, smooth, step, dirM, floor } = AF_B2;
  const IRON = 3820, PANE = 3821, NIGHT = 3822, SCALE = 3823, WING = 3824, LEAD = 3825, GOLD = 3826, SPUR = 3827, SEYE = 3828, STAR = 3829, MOSS = 3830, LEAF = 3831;
  /* ---- the anatomy (tiles; x ahead, y his right, z up) ---- */
  const HIPJ = [-0.1, 0, 1.2], CHJ = [0.34, 0, 1.3], RUMP = [-0.6, 0, 1.3], NN = 6, NB0 = [0.52, 0, 1.42], HJ = [0.86, 0, 2.62], JJ = [0.94, 0, 2.56], SG = [1, -1];
  const HL = g => [[0.02, 0.26 * g, 1.08], [-0.2, 0.33 * g, 0.62], [0.08, 0.34 * g, 0.12]];                           // hip, hock (it bends back), foot
  const WS = g => [0.36, 0.33 * g, 1.44], WW = g => [-0.12, 0.44 * g, 1.3];                                           // the wing's shoulder and wrist, folded along the flank
  const NC = [NB0, [0.86, 0, 1.72], [0.44, 0, 2.18], HJ], NP = u => bez(NC, u), LL = 2.5, L2 = 1.84, L3 = 1.02, SPAN = 1.8, N1 = 13, N2 = 12, N3 = 11;
  let n = 0; const ROOT = n++, HIP = n++, CH = n++, NK = n; n += NN; const HD = n++, JW = n++, CR = n; n += 5; const LG = n; n += 6; const WG = n; n += 10; const TB = n++, FA = n; n += N1 * 3; const FB = n; n += N2 * 2; const FC = n; n += N3; const N = n;
  const leg = i => LG + i * 3, wing = i => WG + i * 5;
  function rest(F) { const R = F.rest, set = (i, p) => { R[i * 3] = p[0]; R[i * 3 + 1] = p[1]; R[i * 3 + 2] = p[2]; }; set(ROOT, [0, 0, 0]); set(HIP, HIPJ); set(CH, CHJ); for (let i = 0; i < NN; i++) set(NK + i, NP(i / NN)); set(HD, HJ); set(JW, JJ); for (let i = 0; i < 5; i++) set(CR + i, QR(i)); set(TB, RUMP);
    SG.forEach((g, k) => { HL(g).forEach((p, j) => set(leg(k) + j, p)); set(wing(k), WS(g)); for (let j = 0; j < 4; j++) set(wing(k) + 1 + j, mix(WS(g), WW(g), j / 3)); });
    for (let i = 0; i < N1; i++) for (let j = 0; j < 3; j++) set(FA + i * 3 + j, [LL * j / 3, 0, 0]); for (let i = 0; i < N2; i++) for (let j = 0; j < 2; j++) set(FB + i * 2 + j, [L2 * j / 2, 0, 0]); for (let i = 0; i < N3; i++) set(FC + i, [0, 0, 0]); }
  const QR = i => add(HJ, [-0.02 - 0.055 * abs(i - 2) * 0, (i - 2) * 0.045, 0.17 - 0.012 * abs(i - 2)]), QD = i => nrm([-0.36, (i - 2) * 0.3, 1]), QL = i => 0.62 - 0.05 * abs(i - 2);

  /* ================= what the surfaces are ================= */
  if (typeof AF_ART !== 'undefined') {
    const FL = `+s.f0.w*vec3(.55)`;
    /* leaded glass: C the pane's colour, d how far its lead is (units), hh a number of its own, lt how much light is behind it. The bevel catches the light, the lead stands proud, streaks run in the melt */
    const GLASS = `float lw=max(.0125,.62/s.px),aa=max(.006,.9/s.px),ld=1.-sm(lw,lw+aa,d),bv=sm(lw,lw+.045,d);float st=vn(vec3(s.q.x*3.,s.q.y*5.,hh*9.)*vec3(3.,1.,1.)),gr=vn(s.w*31.);
      vec3 gl=C*(.55+.75*hh)*(.62+.7*st);s.a=gl*.62;s.em=gl*lt*(.62+.55*bv)+C*lt*.9*pow(sat(1.-abs(d-lw-.016)/.02),2.)*(.3+.9*hh);s.ro=.13;s.ri=1.25;s.tr=.25;
      s.n=bmp(s,bv*.014*(1.-.5*ld)+(st-.5)*.004+(hh-.5)*s.q.y*.02+ld*.012);
      if(ld>.01){vec3 lc=mix(vec3(.012,.020,.022),vec3(.055,.10,.095),vn(s.w*17.));s.a=mix(s.a,lc,ld);s.em*=1.-ld;s.ro=mix(s.ro,.45,ld);s.me=.35*ld;s.tr*=1.-ld;}s.em+=s.a*0.${FL};`;
    AF_ART.mat(IRON, { n: 'the glasshouse frame: near-black iron, verdigris in its hollows, bright worn edges', g: `float a=fb(s.p*4.3),b=vn(s.p*23.),e=sm(.35,.75,fb(s.p*7.+3.));vec3 c=mix(lin(vec3(.13,.17,.17)),lin(vec3(.26,.30,.27)),a);c=mix(c,lin(vec3(.23,.53,.46)),e*(.55+.3*b));c=mix(c,lin(vec3(.62,.66,.52)),sm(.72,1.,s.x.x)*.25*b);s.a=c;s.n=bmp(s,a*.02+b*.004);s.ro=mix(.38,.8,e);s.me=.3*(1.-e);s.ri=1.2;s.em=vec3(0.)${FL};` });
    AF_ART.mat(LEAD, { n: 'lead came: dark, a soft bright line along it', g: `float b=vn(s.p*vec3(40.,20.,20.));vec3 c=mix(lin(vec3(.10,.15,.155)),lin(vec3(.30,.42,.40)),b*.6);s.a=c;s.ro=.36;s.me=.4;s.ri=1.5;s.em=vec3(0.)${FL};` });
    AF_ART.mat(GOLD, { n: 'old gilt; .2 the beak', g: `float a=vn(s.p*9.),b=vn(s.p*34.);vec3 c=mix(lin(vec3(.62,.36,.10)),lin(vec3(1.,.80,.36)),sat(a*.8+.25));c=mix(c,lin(vec3(.25,.50,.42)),sm(.62,.8,b)*.35);if(fract(s.id)>.1)c=mix(c,lin(vec3(.22,.16,.12)),sm(.55,1.,s.x.y));s.a=c;s.me=.42;s.ro=.27;s.ri=1.3;s.em=c*.12${FL};` });
    /* a feather's strip: uv = (feather + along 0..1, across -1..1); c.r a dice of its own, c.g the wound at which it is bare. Chevrons of panes, their colours in rings round the whole fan */
    AF_ART.mat(PANE, { n: 'the fan: a strip of leaded panes', g: `float id=floor(s.q.x),u=fract(s.q.x),v=s.q.y,av=abs(v),sd=v<0.?0.:1.,row=step(19.5,id)+step(39.5,id);float NR=row<.5?10.:row<1.5?7.:4.,LN=row<.5?${LL.toFixed(2)}:row<1.5?${L2.toFixed(2)}:${L3.toFixed(2)},W=s.c.b*.3;
      float k=u*NR-av*.62,ce=floor(k),f=fract(k);float hh=h21(vec2(ce+sd*17.,id*3.1+2.)),h2=h21(vec2(ce*1.7+sd*5.+3.,id*2.3)),h3=h21(vec2(ce*3.1+sd*11.,id+7.));
      float d=min(min(av,1.-av)*W,min(f,1.-f)*LN/NR*.86);if(h3>.6&&ce>1.)d=min(d,abs(av-.36-.4*f)*W*.8);
      float r=(ce+.6)/NR*LN;vec3 deep=vec3(.010,.115,.165),jade=vec3(.035,.52,.30),aqua=vec3(.05,.60,.66),gold=vec3(1.,.60,.12),rose=vec3(.95,.20,.38),pale=vec3(.55,.95,.82);
      vec3 C=mix(deep,jade,sm(.25,.95,r));C=mix(C,aqua,sm(.95,1.35,r));C=mix(C,vec3(.03,.24,.55),sm(1.45,1.75,r)*.85);C=mix(C,jade*1.1,sm(1.85,2.1,r));if(h2>.86)C=pale;if(h2<.09)C=rose;
      if(abs(r-1.02)<.15&&row>.5||abs(r-1.38)<.13&&row<.5||(row>1.5&&ce>=3.))C=gold;if(row<.5&&ce>7.5)C=mix(aqua,gold,step(.5,hh));
      float hurt=s.f0.y,gone=step(h3,.045+.30*hurt),bare=step(s.c.g,hurt);gone=max(gone,bare);float lt=(.30+.42*s.f1.w)*(1.-.35*hurt);lt+=2.1*s.f1.z*exp(-pow((r-2.7*s.f1.z)*2.2,2.));
      if(gone>.5&&d>.016+.030*vn(vec2(ang_(v,f)*9.,hh*40.)))s.al=0.;
      ${GLASS}`.replace('ang_(v,f)', '(v*1.7+f)') });
    /* an eye: uv = (4 x feather + 2 + x, y), x and y -1 .. 1 */
    AF_ART.mat(NIGHT, { n: 'an eye of the fan: blue night, an unborn star', g: `float id=floor(s.q.x*.25);vec2 e=vec2(s.q.x-id*4.-2.,s.q.y);float r=length(e),an=atan(e.y,e.x),hurt=s.f0.y,big=1.-step(19.5,id),bare=step(s.c.g,hurt);
      float bit=big>.5?mod(floor(s.f1.x/exp2(id)+.001),2.):0.,m=s.f1.y,on=mix(.72,mix(.03,2.6,bit),m*big);if(big<.5)on=mix(.6,.12,m);on*=1.-.92*bare;float tw=.8+.2*sin(s.t*2.1+id*2.4);
      float k=an/6.2832*(big>.5?12.:8.)+.5,sg=floor(k),f=fract(k),R0=.62;float hh=h21(vec2(sg,id+3.));float d,lt=.42+.5*s.f1.w+1.3*bit*m;vec3 C;
      if(r>R0){d=min(min(f,1.-f)*r*6.2832/(big>.5?12.:8.),min(1.-r,r-R0-.03))*.29;C=mod(sg,2.)<.5?vec3(1.,.56,.10):vec3(.05,.58,.55);if(hh>.8)C=vec3(.95,.24,.40);if(hh<.05+.3*hurt&&d>.02)s.al=0.;
        ${GLASS}
      }else{vec2 q=e-s.n.xy*.10;float nb=fb(q*2.6+id*3.7),rr=length(q);vec3 c=mix(vec3(.002,.005,.030),vec3(.012,.040,.20),nb*1.25);c+=vec3(.16,.05,.26)*sm(.52,.85,nb)*.45;
        vec2 z=mat2(.8,.6,-.6,.8)*q;float ray=exp(-abs(z.x)*26.)*exp(-abs(z.y)*4.6)+exp(-abs(z.y)*26.)*exp(-abs(z.x)*4.6);float core=exp(-rr*rr*90.),hz=exp(-rr*5.);
        vec2 gi=floor(e*9.+id*5.),gf=fract(e*9.+id*5.)-.5;float dust=step(.80,h21(gi))*(1.-sm(.05,.22,length(gf)));vec3 sc=mix(vec3(1.,.86,.52),vec3(.72,1.,.98),step(.5,h11(id+.5)));
        s.a=c;s.em=c*.8+sc*(core*1.7+ray*.95+hz*.30)*on*tw+vec3(.5,.7,.9)*dust*.35*min(1.,on);s.ro=.06;s.ri=.7;s.em+=sc*.6*bit*m*(1.-sm(.2,.62,r));float ed=sm(.52,.62,r);s.a*=1.-ed;s.em*=1.-ed*.9;s.em+=vec3(0.)${FL};}` });
    /* the scales of neck and body: uv = (along, 0 back .. 1 under), laid like slates, leaded */
    AF_ART.mat(SCALE, { n: 'glass scales in lead; .2 the neck', g: `float nk=step(.1,fract(s.id));vec2 g=vec2(s.q.x*(nk>.5?7.5:5.6),s.q.y*(nk>.5?4.:6.));float r=1.,hx=0.;vec2 ci=vec2(0.);for(int k=1;k>=0;k--){float i=floor(g.x)-float(k),y=g.y-.5*mod(i,2.),j=floor(y);vec2 e=vec2(g.x-i,y-j-.5);float q=e.x*e.x/1.96+e.y*e.y/.27;if(q<1.){r=q;ci=vec2(i,j);hx=e.x;break;}}
      float hh=h21(ci+2.7),h3=h21(ci*1.3+9.),d=(1.-sqrt(r))*(nk>.5?.085:.115);vec3 C=nk>.5?mix(vec3(.02,.22,.60),vec3(.02,.62,.50),sm(.2,1.5,s.q.x)):mix(vec3(.02,.42,.34),vec3(.03,.42,.62),sm(.35,.9,s.q.y));if(h3>.90)C=vec3(1.,.55,.12);if(h3<.06)C=vec3(.9,.2,.36);
      float hurt=s.f0.y;if(h3>.10&&h3<.13+.22*hurt)C*=.06;float lt=(nk>.5?.34:.44)+.30*s.f1.w;lt*=.8+.2*sin(s.t*1.6+s.p.x*2.);lt*=mix(1.15,.55,sat(hx*.7));
      ${GLASS}` });
    AF_ART.mat(WING, { n: 'a wing pane: uv = (feather + along, across)', g: `float id=floor(s.q.x),u=fract(s.q.x),v=s.q.y,av=abs(v),sd=v<0.?0.:1.,W=s.c.b*.3,LN=s.c.r*2.;float NR=max(2.,floor(LN/.24+.5)),k=u*NR-av*.55,ce=floor(k),f=fract(k);float hh=h21(vec2(ce+sd*13.,id*2.9)),h3=h21(vec2(ce*2.1+sd*7.,id+1.));float d=min(min(av+.02,1.-av)*W,min(f,1.-f)*LN/NR*.86);
      vec3 C=mix(vec3(.012,.16,.30),vec3(.03,.50,.42),sm(.1,.7,u));C=mix(C,vec3(.10,.70,.72),sm(.6,.95,u)*.8);if(h3>.93)C=vec3(.95,.22,.38);if(ce>=NR-1.)C=vec3(1.,.58,.12);float hurt=s.f0.y;if(h3<.05+.24*hurt&&d>.016+.02*vn(vec2(v*9.,f*7.)))s.al=0.;float lt=.26+.34*s.f1.w;
      ${GLASS}` });
    AF_ART.mat(SPUR, { n: 'clear glass, sharp: spurs, quills, claws', g: `float nv=sat(dot(s.n,s.v)),b=vn(s.p*12.);vec3 C=mix(vec3(.10,.62,.66),vec3(.75,1.,.92),s.x.y);s.a=C*.45;s.em=C*(.16+.75*pow(1.-nv,2.))+vec3(.9,1.,.95)*.5*sm(.82,1.,nv)*b;s.em*=.7+.5*s.f1.w+.9*s.f0.z*s.x.y;s.ro=.07;s.ri=1.4;s.em+=vec3(0.)${FL};` });
    AF_ART.mat(SEYE, { n: 'his own eye', g: `s.a=vec3(.6,.35,.05);s.em=mix(vec3(1.4,.85,.25),vec3(2.2,2.,1.4),sm(.55,.95,dot(s.n,s.v)));s.ro=.1;` });
    AF_ART.mat(STAR, { n: 'a star on a quill', g: `float nv=sat(dot(s.n,s.v));s.a=vec3(.8,.7,.45);s.em=mix(vec3(.95,.62,.22),vec3(1.9,1.75,1.2),nv)*(.65+.35*sin(s.t*2.6+s.p.y*40.)*.5+.8*s.f0.z);s.ro=.3;s.ri=.4;` });
    AF_ART.mat(MOSS, { n: 'moss on iron', g: `float a=fb(s.p*8.),t=vn(s.p*44.);s.a=ramp(lin(vec3(.08,.20,.14)),lin(vec3(.22,.42,.20)),lin(vec3(.52,.62,.28)),sat(a*1.2+t*.35-.35));s.n=bmp(s,a*.05+t*.014*fine(s,24.));s.ro=.95;s.sh=.5;s.oc=.6+.4*sm(.3,.6,a);s.em=vec3(0.)${FL};` });
    AF_ART.mat(LEAF, { n: 'creeper leaf', g: `float av=abs(s.q.y);vec3 c=mix(lin(vec3(.10,.30,.18)),lin(vec3(.40,.60,.28)),s.q.x);c*=.8+.3*(1.-sm(.0,.12,av));s.a=c;s.tr=.4;s.ro=.5;s.em=vec3(0.)${FL};` });
  }

  /* ================= the meshes ================= */
  /* a long feather along x: a strip that widens to its shoulder, came along both edges, an iron shaft, loose barbs under the eye, the eye in its ring. (id: which, bare: the wound at which its panes are gone) */
  const wid = (u, W, ey) => W * (0.30 + 0.70 * ss(0.02, 0.72, u)) * (1 - 0.42 * ss(0.80, 1, u)) * (ey ? 1 : sqrt(max(0.02, 1 - pow(max(0, (u - 0.72) / 0.28), 2))));
  function feather(G, id, L, W, ER, segs, bare, o) {
    const Lp = L - ER * 1.55, bk = x => 0.05 * sin(PI * x / L), P = (u, s) => [Lp * u, wid(u, W, ER > 0) * s, bk(Lp * u) - 0.10 * s * s * W * 2]; o = o || {};
    G.col([hash(id * 1.7), bare, W / 0.3 * 1]);
    G.sheet((u, v) => P(u, v * 2 - 1), o.nu || 9, 4, PANE, { out: [0, 0, 1], a: u => id + 0.0015 + u * 0.997, e: (u, v) => v * 2 - 1, x: (u, v) => abs(v * 2 - 1), l: u => u });
    G.col();
    const E = s => Array.from({ length: 9 }, (q, i) => add(P(i / 8, s), [0, 0, 0.004])); for (const s of [-1, 1]) G.wire(E(s), () => 0.0135, LEAD, 3, { up: [0, 0, 1] });
    G.wire(Array.from({ length: 9 }, (q, i) => add(P(i / 8, 0), [0, 0, 0.012])), u => 0.026 - 0.012 * u, IRON, 4, { up: [0, 0, 1] });
    if (!(ER > 0)) { G.wire(Array.from({ length: 7 }, (q, i) => P(1, -1 + i / 3)), () => 0.013, LEAD, 3, { up: [0, 0, 1] }); return; }
    /* the loose barbs that hold the eye */
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const u = 0.84 + 0.12 * i, p = P(u, s * 0.6); G.col([0.25, bare, 0.25]); G.blade(p, [1, s * (0.62 - 0.22 * i), 0.12], [0, 0, 1], ER * (1.5 - 0.3 * i), ER * 0.23, WING, { nu: 3, nv: 2, bend: 0.06, a: u2 => id * 2 + i + 0.002 + u2 * 0.99, e: (u2, v) => v * 2 - 1 }); G.col(); }
    /* the eye: a bossed disc in a double ring */
    const cx = L - ER, z0 = 0.03; G.col([0, bare, 0]);
    for (const f of [1, -1]) G.sheet((u, v) => { const a = v * TAU, r = u * ER; return [cx + cos(a) * r * 1.06, sin(a) * r, z0 + f * (0.012 + 0.10 * ER * 3 * (1 - u * u) * 0.35)]; }, 4, o.es || 18, NIGHT, { out: [0, 0, f], cv: true, a: (u, v) => id * 4 + 2 + cos(v * TAU) * u * 0.999, e: (u, v) => sin(v * TAU) * u * 0.999, x: u => u, l: u => u }); G.col();
    const ring = (r, w, m) => { const K = o.es || 18, Q = Array.from({ length: K + 1 }, (q, i) => { const a = i / K * TAU; return [cx + cos(a) * r * 1.06, sin(a) * r, z0]; }); G.wire(Q, () => w, m, 4, { up: [0, 0, 1] }); };
    ring(ER * 1.01, 0.021, LEAD); ring(ER * 0.64, 0.015, GOLD);
    G.horn([[cx + ER * 1.02, 0, z0], [cx + ER * 1.25, 0, z0 + 0.01], [cx + ER * 1.45, 0, z0 + 0.03], [cx + ER * 1.62, 0, z0 + 0.06]], 0.028, GOLD, 3, 4);
  }
  /* which feathers lose all their glass, and when (share of his health gone): some at half, more near the end */
  const BARE = [0.86, 9, 0.52, 9, 9, 0.72, 9, 0.55, 9, 9, 0.8, 0.5, 9].map(v => min(1, v)), BAR2 = [9, 0.6, 9, 9, 0.52, 9, 0.75, 9, 0.56, 9, 9, 0.66].map(v => min(1, v));
  const segs = (b0, len, k) => p => { const f = cl(p[0] / len * k, 0, k - 1e-3), i = floor(f), t = f - i; return t > 0.62 && i < k - 1 ? [b0 + i, b0 + i + 1, (t - 0.62) / 0.76] : t < 0.38 && i > 0 ? [b0 + i - 1, b0 + i, 0.5 + t / 0.76] : [b0 + i, b0 + i, 0]; };
  function fanA(G) { for (let i = 0; i < N1; i++) G.on(segs(FA + i * 3, LL, 3), () => feather(G, i, LL, 0.168, 0.30, 3, BARE[i])); }
  function fanB(G) { for (let i = 0; i < N2; i++) G.on(segs(FB + i * 2, L2, 2), () => feather(G, 20 + i, L2, 0.150, 0.195, 2, BAR2[i], { nu: 7, es: 14 }));
    for (let i = 0; i < N3; i++) G.on(FC + i, () => feather(G, 40 + i, L3, 0.150, 0, 1, 1, { nu: 5 })); }

  const TRUNK = [[-0.78, 1.33, 0.05, 0.05, 0.05], [-0.66, 1.32, 0.16, 0.13, 0.15], [-0.36, 1.25, 0.29, 0.25, 0.27], [0.02, 1.2, 0.36, 0.32, 0.33], [0.36, 1.27, 0.37, 0.33, 0.40], [0.6, 1.36, 0.29, 0.28, 0.36], [0.76, 1.44, 0.15, 0.16, 0.2], [0.82, 1.46, 0.03, 0.03, 0.03]];
  const skin = (x, a, k) => { const s = tab(TRUNK, x), z = cos(a); return [x, s[2] * se(sin(a), 2) * k, s[1] + (z > 0 ? s[3] : s[4]) * z * k]; };
  function build(G) {
    const hc = p => [HIP, CH, ss(-0.2, 0.35, p[0])];
    G.on(hc, () => { G.loft(TRUNK, 16, 20, SCALE, { a: u => u * 1.6 });
      /* the cage: ribs, a keel, two stringers and the ridge; rivets where they cross */
      for (const x of [-0.5, -0.22, 0.08, 0.36, 0.6]) G.wire(Array.from({ length: 17 }, (q, i) => skin(x + 0.03 * cos(i / 16 * TAU * 2), i / 16 * TAU, 1.03)), () => 0.03, IRON, 5, { up: [1, 0, 0] });
      for (const a of [PI, 2.2, -2.2, 1.25, -1.25, 0]) G.wire(Array.from({ length: 13 }, (q, i) => skin(lerp(-0.7, 0.76, i / 12), a, 1.035)), u => (a === PI ? 0.045 : 0.026) * (0.5 + 0.5 * sin(PI * u)), IRON, 5);
      for (const x of [-0.5, -0.22, 0.08, 0.36, 0.6]) for (const a of [2.2, -2.2, 1.25, -1.25]) G.ell(skin(x, a, 1.08), [0.034, 0.034, 0.034], GOLD, 6, 4);
      /* moss on the hips and the back, a creeper that has climbed him */
      for (let i = 0; i < 16; i++) { const a = (hash(i) - 0.5) * 3.4, x = -0.62 + 0.62 * hash(i * 3 + 1), p = skin(x, a, 0.98), r = 0.07 + 0.08 * hash(i * 5); G.ell(p, [r * 1.3, r, r * 0.62], MOSS, 7, 5); }
      for (const [x0, a0, tw, len, g] of [[-0.6, 0.4, 3.6, 1.15, 1], [-0.5, -0.8, -3.0, 0.9, -1]]) { const Q = Array.from({ length: 22 }, (q, i) => { const u = i / 21; return skin(x0 + len * u, a0 + tw * u + 0.18 * sin(u * 17), 1.09 + 0.02 * sin(u * 23)); }); G.wire(Q, u => 0.021 * (1 - 0.7 * u), MOSS, 4); for (let i = 1; i < 21; i += 2) { const p = Q[i], q = nrm([0, p[1], p[2] - 1.25]); G.blade(p, add(mul(q, 0.55), [0.3 * (hash(i + g) - 0.5), (hash(i * 2) - 0.5), 0.5]), q, 0.13 + 0.05 * hash(i * 7), 0.05, LEAF, { nu: 3, nv: 2, cup: 0.3, bend: -0.04 }); } } });
    /* the rump's iron rose, where the feathers are set */
    G.on(TB, () => { G.ell(add(RUMP, [-0.03, 0, 0.02]), [0.15, 0.2, 0.17], IRON, 12, 7); for (let i = 0; i < 9; i++) { const a = i / 8 * PI - PI / 2; G.ell(add(RUMP, [-0.1, 0.17 * sin(a), 0.06 + 0.13 * cos(a)]), [0.035, 0.035, 0.035], GOLD, 6, 4); } });
    /* the neck: a glass throat between iron collars */
    const nb = p => { let bi = 0, bd = 9; for (let i = 0; i <= 24; i++) { const q = NP(i / 24), d = hypot(p[0] - q[0], p[2] - q[2]); if (d < bd) { bd = d; bi = i / 24; } } const f = bi * NN - 0.5; return f <= 0 ? [CH, NK, ss(-0.5, 0.0, f) * 0.999] : f >= NN - 1 ? [NK + NN - 1, HD, ss(NN - 1, NN - 0.5, f) * 0.6] : [NK + floor(f), NK + floor(f) + 1, f - floor(f)]; };
    G.on(nb, () => { const Q = Array.from({ length: 23 }, (q, i) => NP(i / 22)); G.limb([[0.36, 0, 1.33]].concat(Q), [[0, 0.27, 0.30], [0.12, 0.25, 0.27], [0.3, 0.185, 0.2], [0.6, 0.125, 0.135], [0.88, 0.105, 0.115], [1, 0.12, 0.125]], SCALE + 0.2, 14, { up: [-1, 0, 0.5] });
      [0.09, 0.3, 0.52, 0.74, 0.93].forEach((u, i) => { const p = NP(u), t = nrm(sub(NP(min(1, u + 0.03)), NP(max(0, u - 0.03)))), b = nrm(cross(t, [0, 1, 0])), r = [0.262, 0.178, 0.139, 0.118, 0.116][i]; G.wire(Array.from({ length: 15 }, (q, j) => { const a = j / 14 * TAU; return add(p, add(mul(b, cos(a) * r * 1.03), [0, sin(a) * r, 0])); }), () => (i % 2 ? 0.02 : 0.027), i % 2 ? GOLD : IRON, 5, { up: t }); if (i < 4) for (const a of [0.7, 1.57, 2.4, -0.7, -1.57, -2.4]) G.blade(add(p, add(mul(b, cos(a) * r), [0, sin(a) * r, 0])), add(mul(t, -1), mul(add(mul(b, cos(a)), [0, sin(a), 0]), 0.28)), add(mul(b, cos(a)), [0, sin(a), 0]), 0.21 - 0.02 * i, 0.062 - 0.008 * i, GOLD, { nu: 3, nv: 2, cup: 0.35 }); }); });
    head(G);
    /* the legs: an iron thigh in moss, a fluted shank, three toes and a spur of glass */
    SG.forEach((g, k) => { const J = HL(g), b = leg(k); G.on(chain(J.concat([[J[2][0] + 0.06, J[2][1], 0.03]]), [b, b + 1, b + 2], 0.25), () => { G.limb(smooth([[0.02, 0.2 * g, 1.2]].concat([J[0]], [mix(J[0], J[1], 0.55)], [J[1]]), 4), [[0, 0.12, 0.16], [0.3, 0.165, 0.2], [0.62, 0.11, 0.13], [0.9, 0.06, 0.065], [1, 0.062, 0.066]], IRON, 10, { up: [1, 0, 0.2] }); G.limb([J[1], mix(J[1], J[2], 0.25), mix(J[1], J[2], 0.5), mix(J[1], J[2], 0.75), J[2]], [[0, 0.06, 0.066], [0.12, 0.045, 0.05], [0.8, 0.04, 0.045], [1, 0.058, 0.058]], IRON, 8, { up: [1, 0, 0.3], d: (t, a) => 1 + 0.10 * cos(a * 4) }); });
      G.on(b, () => { for (let i = 0; i < 9; i++) { const u = i / 9, p = mix(J[0], J[1], u * 0.75); G.col([0.18, 1, 0.22]); G.blade(add(p, [0.06 - 0.1 * (i % 3), (0.13 - 0.06 * u) * g, 0.05]), [-0.35 + 0.1 * (i % 3), 0.18 * g, -1], [0, g, 0.15], 0.33 - 0.07 * u, 0.075, WING, { nu: 3, nv: 2, cup: 0.25, a: a => 60 + i + 0.002 + a * 0.99, e: (u2, v) => v * 2 - 1, rim: 0.009, rm: LEAD, rn: 4 }); G.col(); } });
      G.on(b + 1, () => { G.ell(J[1], [0.078, 0.07, 0.078], GOLD, 9, 6); const s = mix(J[1], J[2], 0.52); G.wire(Array.from({ length: 9 }, (q, i) => add(s, [0.055 * cos(i / 8 * TAU), 0.055 * sin(i / 8 * TAU), 0])), () => 0.017, GOLD, 4, { up: [0, 0, 1] });
        G.horn([add(s, [-0.03, 0, 0]), add(s, [-0.2, 0.01 * g, -0.02]), add(s, [-0.36, 0.02 * g, 0.1]), add(s, [-0.42, 0.02 * g, 0.32])], 0.062, SPUR, 7, 5, { pw: 0.8, flat: 0.6 }); });
      G.on(b + 2, () => { const f = J[2]; G.ell(add(f, [0.01, 0, -0.03]), [0.07, 0.066, 0.06], IRON, 8, 5); for (const [a, l] of [[0, 0.34], [0.55, 0.29], [-0.55, 0.29], [PI, 0.17]]) { const c = cos(a), s = sin(a) * g; G.horn([add(f, [0, 0, -0.03]), add(f, [c * l * 0.4, s * l * 0.4, 0.03]), add(f, [c * l * 0.75, s * l * 0.75, -0.05]), add(f, [c * l, s * l, -0.08])], 0.046, IRON, 5, 6, { pw: 0.25 }); G.horn([add(f, [c * l * 0.9, s * l * 0.9, -0.05]), add(f, [c * (l + 0.08), s * (l + 0.08), 0.0]), add(f, [c * (l + 0.15), s * (l + 0.15), -0.04]), add(f, [c * (l + 0.18), s * (l + 0.18), -0.11])], 0.032, SPUR, 4, 5); } }); });
    /* the wings, folded: an iron arm along the flank, three rows of panes on four bones that swing out one after another */
    SG.forEach((g, k) => { const b = wing(k), S = WS(g), W = WW(g); let id = 80 + k * 40; const put = (j, at, d, L, w, dz, dy) => G.on(b + 1 + j, () => { G.col([L / 2, 1, w / 0.3]); G.blade(add(mix(S, W, at), [0, (dy || 0) * g, dz]), d, [0, g * 0.92, 0.42], L, w, WING, { nu: 6, nv: 4, cup: 0.22, bend: -0.05, prof: u => (0.55 + 0.45 * ss(0, 0.45, u)) * sqrt(max(0.004, 1 - pow(max(0, (u - 0.6) / 0.4), 2.2))), a: u => id + 0.002 + u * 0.99, e: (u, v) => v * 2 - 1, rim: 0.0125, rm: LEAD, rn: 7 }); G.col(); id++; });
      G.on(b, () => { G.limb([add(S, [0.1, -0.05 * g, 0.02]), S, mix(S, W, 0.35), mix(S, W, 0.7), W, add(W, [-0.05, 0, -0.02])], [[0, 0.07, 0.08], [0.2, 0.085, 0.1], [0.7, 0.052, 0.06], [1, 0.04, 0.04]], IRON, 8); G.ell(add(S, [0.03, 0.03 * g, 0.02]), [0.1, 0.06, 0.1], GOLD, 10, 6); G.ell(add(S, [0.03, 0.075 * g, 0.03]), [0.055, 0.03, 0.055], SPUR, 8, 5); });
      for (let i = 0; i < 7; i++) put(min(3, floor(i / 1.8)), 0.2 + 0.8 * i / 6, [-1, 0.02 * g, -0.13 - 0.035 * i], 1.36 - 0.06 * i, 0.098, -0.02 - 0.012 * i, 0.012);
      for (let i = 0; i < 6; i++) put(min(3, floor(i / 1.6)), 0.12 + 0.8 * i / 5, [-1, 0.05 * g, -0.16 - 0.06 * i], 0.92 - 0.05 * i, 0.102, -0.0 - 0.012 * i, 0.05);
      for (let i = 0; i < 5; i++) put(min(3, floor(i / 1.4)), 0.02 + 0.85 * i / 4, [-1, 0.09 * g, -0.2 - 0.09 * i], 0.5, 0.098, 0.03 - 0.012 * i, 0.085); });
  }
  function head(G) { const o = p => add(HJ, p), at = S => S.map(s => [s[0] + HJ[0], s[1] + HJ[2]].concat(s.slice(2)));
    G.on(HD, () => { G.loft(at([[-0.19, 0.0, 0.03, 0.03, 0.03], [-0.15, 0.01, 0.1, 0.1, 0.1], [-0.02, 0.04, 0.142, 0.14, 0.13], [0.12, 0.04, 0.125, 0.115, 0.1], [0.23, 0.02, 0.08, 0.075, 0.062], [0.28, 0.01, 0.055, 0.05, 0.045]]), 11, 14, IRON, { e: (u, v) => abs(v * 2 - 1) });
      /* the mask: gilt brow lines that run back into points, pale cheeks of glass */
      for (const g of SG) { G.horn([o([0.24, 0.05 * g, 0.075]), o([0.12, 0.13 * g, 0.13]), o([-0.03, 0.17 * g, 0.12]), o([-0.24, 0.17 * g, 0.21])], 0.03, GOLD, 7, 5, { pw: 0.6, tin: 0.2 }); G.ell(o([0.105, 0.112 * g, 0.055]), [0.052, 0.034, 0.045], SEYE, 10, 7); G.wire(Array.from({ length: 13 }, (q, i) => o([0.105 + 0.066 * cos(i / 12 * TAU), 0.122 * g, 0.055 + 0.058 * sin(i / 12 * TAU)])), () => 0.013, LEAD, 4, { up: [0, 1, 0] });
        G.col([0.1, 1, 0.2]); G.blade(o([0.1, 0.112 * g, -0.01]), [-1, 0.22 * g, -0.3], [0.1, g, 0.1], 0.24, 0.06, WING, { nu: 3, nv: 2, cup: 0.2, a: u => 200 + u * 0.99, e: (u, v) => v * 2 - 1, rim: 0.01, rm: GOLD, rn: 5 }); G.col(); }
      G.loft(at([[0.24, 0.02, 0.062, 0.062, 0.03, 2.3], [0.36, 0.012, 0.046, 0.054, 0.028, 2.2], [0.47, -0.012, 0.03, 0.045, 0.03, 2], [0.55, -0.055, 0.016, 0.034, 0.034, 2], [0.575, -0.11, 0.004, 0.012, 0.014, 2]]), 9, 9, GOLD + 0.2); G.ell(o([-0.01, 0, 0.16]), [0.08, 0.1, 0.03], GOLD, 10, 5); });
    G.on(JW, () => G.loft(at([[0.16, -0.045, 0.06, 0.02, 0.035], [0.3, -0.035, 0.042, 0.018, 0.03], [0.42, -0.045, 0.022, 0.012, 0.018], [0.49, -0.065, 0.004, 0.004, 0.004]]), 6, 8, GOLD + 0.2));
    /* the crest: five thin quills of glass, a star on the tip of each */
    for (let i = 0; i < 5; i++) G.on(CR + i, () => { const a = QR(i), d = QD(i), L = QL(i), b = add(a, mul(d, L)); G.wire(Array.from({ length: 7 }, (q, j) => add(a, add(mul(d, L * j / 6), [-0.05 * sin(PI * j / 6), 0, 0]))), u => 0.0145 - 0.004 * u, SPUR, 4); star(G, b, 0.105, d); }); }
  /* a small solid star of eight points, four long */
  function star(G, c, R, d) { const X = nrm(cross(d, [1, 0, 0.2])), Y = nrm(cross(d, X)); for (const [v, l, w] of [[d, 1.15, 0.3], [mul(d, -1), 0.8, 0.3], [X, 0.95, 0.28], [mul(X, -1), 0.95, 0.28], [Y, 0.7, 0.28], [mul(Y, -1), 0.7, 0.28]]) G.horn([c, add(c, mul(v, R * l * 0.33)), add(c, mul(v, R * l * 0.66)), add(c, mul(v, R * l))], R * w, STAR, 3, 4, { pw: 1 }); }

  /* ================= the pose ================= */
  /* z crouch, bp body pitch, hx / hz the head's place ahead and up of its own, hp its pitch, jw the beak, cr the crest (+ forward), wg how far the wings are spread, fn the four quarters of the fan (his left to his right), rt how it rattles, gl the glass's light, up the height over the ground */
  const A0 = [0, 0, 0, 0], ALL = [1, 1, 1, 1], HALF = [0, 1, 1, 0];
  const POSE = {
    idle: { q: 6 }, walk: { q: 7 }, run: { bp: 0.1, hx: 0.12, hz: -0.1, q: 8 }, recover: { z: 0.06, hz: -0.12, hx: 0.05, hp: 0.15, jw: 0.12, q: 5 },
    stagger: { z: 0.14, bp: -0.26, hx: -0.42, hz: -0.15, hp: -0.5, jw: 0.5, cr: -0.5, wg: 0.65, fn: [0.55, 0.3, 0.7, 0.35], rt: 1, q: 13 }, stun: { z: 0.3, bp: 0.12, hx: 0.12, hz: -0.95, hp: 0.5, cr: 0.7, wg: 0.15, fn: [0.25, 0.42, 0.2, 0.36], gl: -0.35, q: 6 },
    call: { bp: -0.16, hx: -0.12, hz: 0.18, hp: -0.55, jw: 0.7, cr: -0.35, wg: 0.35, fn: ALL, rt: 0.8, gl: 0.6, q: 7 }, threat: { bp: -0.1, hz: 0.1, hp: -0.1, jw: 0.4, wg: 0.5, fn: ALL, rt: 1, gl: 0.5, q: 7 }, exposed: { z: 0.26, bp: 0.14, hx: 0.2, hz: -1.05, hp: 0.45, jw: 0.3, cr: 0.6, wg: 0.25, fn: A0, gl: -0.45, q: 4 },
    t0: { bp: -0.22, z: 0.04, hx: -0.16, hz: 0.05, hp: 0.05, wg: 0.55, fn: HALF, rt: 0.5, gl: 0.15, q: 8 }, s0: { bp: -0.34, hx: -0.2, hz: 0.0, jw: 0.45, wg: 0.9, fn: HALF, gl: 0.2, q: 14 },
    t1: { bp: 0.1, z: 0.08, hx: 0.1, hz: -0.28, hp: 0.55, cr: 0.9, fn: HALF, gl: 0.1, q: 8 }, s1: { bp: 0.16, z: 0.08, hx: 0.26, hz: -0.34, hp: 0.5, cr: 1.15, jw: 0.35, fn: HALF, gl: 0.25, q: 16 },
    t2: { bp: -0.06, hz: 0.06, hp: -0.05, wg: 0.2, fn: ALL, rt: 0.9, gl: 0.3, q: 8 }, s2: { bp: 0.06, hx: 0.1, hz: -0.05, jw: 0.4, wg: 0.3, fn: ALL, gl: 0.6, q: 9 },
    t3: { z: 0.34, bp: -0.05, hx: -0.1, hz: -0.3, hp: 0.1, wg: 0.35, fn: A0, gl: 0.1, q: 7 }, s3: { hx: 0.15, hz: -0.1, wg: 1, fn: A0, bp: 0.05, gl: 0.3, q: 12 },
    t4: { bp: -0.14, hx: -0.1, hz: 0.14, hp: -0.3, jw: 0.2, wg: 0.4, fn: ALL, rt: 0.7, gl: 0.5, q: 7 }, s4: { bp: -0.05, hx: 0.12, hz: 0.12, hp: -0.55, jw: 0.85, cr: -0.4, wg: 0.75, fn: ALL, gl: 0.9, q: 10 },
    t5: { bp: -0.18, hx: -0.16, hz: 0.2, hp: -0.7, jw: 0.3, wg: 0.6, fn: ALL, rt: 0.4, gl: 0.4, q: 6 }, s5: { bp: -0.1, hx: -0.1, hz: 0.16, hp: -0.5, jw: 0.3, wg: 0.6, fn: ALL, gl: -0.2, q: 7 } };
  const SEC = [[0.8, 0.8], [1.0, 1.7], [1.2, 1.9], [1.1, 1.25], [1.45, 1.1], [1.7, 3.5]], o3 = [0, 0, 0], d3 = [0, 0, 0], K0 = 1.06;
  const NU = new Float64Array(3), J = Array.from({ length: 4 }, () => [0, 0, 0]);
  function solve(S, s, dt, F, sp, snap) {
    const A = F.A, t = S.t, rm = AF_B2.reduce() ? 0.4 : 1, k = S.k, ix = S.ix, u = S.u || 0, tl = k === 'tell' ? ix : -1, st = k === 'strike' ? ix : -1, sd = S.side || 1, P = POSE[tl >= 0 ? 't' + ix : st >= 0 ? 's' + ix : k] || POSE.idle, T = st >= 0 ? u * SEC[ix][1] : 0, br = sin(t * 1.7), hurt = S.hurt || 0;
    if (tl >= 0 || st >= 0) s.hot = t; const hot = s.hot != null && t - s.hot < 7 && t >= s.hot;
    let q = P.q, z = P.z || 0, bp = P.bp || 0, hx = P.hx || 0, hz = P.hz || 0, hy = 0, hp = P.hp || 0, hw = 0, wg = P.wg || 0, cr = P.cr || 0, up = 0, ty = 0, rt = P.rt || 0, gl = P.gl || 0, jw = P.jw || 0, fn = P.fn || (hot ? HALF : A0), run = 0, mask = S.mask == null ? 0 : S.mask, mon = S.mon || 0, kick = -1, kx = 0, ky = 0, kz = 0, air = 0;
    if (S.fan) fn = S.fan;
    /* calm: now and then one quarter is shaken open and folded again */
    if ((k === 'idle' || k === 'walk') && !S.fan) { const c = t / 5.5, i = floor(c), e = c - i; if (!hot && e > 0.55 && e < 0.9) { fn = [0, 0, 0, 0].map((v, j) => (j === floor(hash(i) * 4) ? 0.85 : 0)); rt = max(rt, 0.7 * (1 - ss(0.68, 0.76, e))); } hw += 0.5 * sin(t * 0.6) * sin(t * 0.37 + 1); hz += 0.02 * br; }
    if (st === 0) { const two = T >= 0.4, e = two ? T - 0.4 : T, g = two ? -sd : sd, w = ss(0.0, 0.2, e), lf = sin(PI * cl(e / 0.4)); kick = g > 0 ? 0 : 1; const a = lerp(1.15, -0.5, w) * g; kx = cos(a) * 1.05; ky = sin(a) * 1.0; kz = 0.75 + 0.35 * sin(PI * w); air = lf; hw = -0.35 * g; ty = -0.5 * g * lf; } if (tl === 0) { kick = sd > 0 ? 0 : 1; kx = -0.15; ky = 0.5 * sd; kz = 0.62 * ss(0.15, 0.7, u); air = ss(0.15, 0.7, u); hw = 0.2 * sd; }
    if (st === 1) { const e = T < 0.85 ? T : T - 0.85; cr -= 0.9 * ss(0, 0.05, e) * (1 - ss(0.2, 0.6, e)); hz += 0.12 * sin(PI * cl(e / 0.25)); }
    if (st === 2) { run = T < 1.8 ? (T % 0.32) / 0.32 * 1.2 : 0; }
    if (st === 3) { const e = cl(T / 0.74); up = 2.0 * sin(PI * pow(e, 0.9)); bp = lerp(-0.35, 0.25, e); if (T > 0.74) { bp = 0.1; z = 0.24 * (1 - ss(0.95, 1.2, T)); wg = 0.9; } ty = sd * (T < 0.7 ? -1.5 * ss(0.2, 0.7, T) : lerp(-1.6, 1.6, ss(0.74, 1.16, T))); q = T < 0.1 ? 18 : 14; }
    if (tl === 4) { run = 0; mon = max(mon, ss(0.15, 0.4, u)); } if (st === 4) { mon = max(mon, 1); run = cl(T / 0.5) * 1.3; } if (tl === 4 || tl === 2) rt *= ss(0.1, 0.4, u);
    if (tl === 5) { mon = max(mon, ss(0.3, 0.6, u)); } if (st === 5) mon = 1;
    if (k === 'stagger') { hw = 0.6 * sd; } if (k === 'call' || k === 'threat' || st === 4) hw += 0.05 * sin(t * 23) * rm; if (S.aim != null) hw += cl(angd(S.aim, S.a), -1, 1);
    z = sp('z', z, q); bp = sp('bp', bp, q); hx = sp('hx', hx, q); hz = sp('hz', hz, q); hp = sp('hp', hp, q); hw = sp('hw', hw, q); wg = sp('wg', wg, q, 0.7); cr = sp('cr', cr, 11, 0.5); up = st === 3 ? up : sp('up', 0, 9); s.v.up[0] = up; ty = sp('ty', ty, st === 3 ? 24 : 9); jw = max(0, sp('jw', jw, q + 3)); rt = sp('rt', rt, 8); gl = sp('gl', gl, 5); mon = sp('mon', mon, 9);
    /* ---- the stride ---- */
    let v = 0; if (s.x != null && !snap) { const dx = S.x - s.x, dy = S.y - s.y; v = min(1.2, hypot(dx, dy)); s.dir = v > 1e-4 ? (dx * cos(S.a) + dy * sin(S.a) < 0 ? -1 : 1) : s.dir || 1; } s.x = S.x; s.y = S.y; if (v === 0 && k === 'walk' && S.demo) v = dt * 1.8; const go = sp('go', st === 3 ? 0 : k === 'walk' || v > 0.004 ? 1 : 0, 8), str = 0.72; s.ph = (s.ph || 0) + v * (s.dir || 1) / (str * 1.7);
    const tr = angd(S.a, s.a == null ? S.a : s.a) / max(dt, 0.016); s.a = S.a; const lag = sp('lag', cl(tr * 0.22, -1.1, 1.1), 5, 0.6);
    dirM(S.a, d3); const fx = d3[0], fy = d3[1], rx = -fy, ry = fx;
    F.aim(ROOT, fx, fy, 0, 0, 0, 1); F.at(ROOT, 0, 0, (S.z || 0) + up); F.sc[ROOT] = K0; F.on(HIP, ROOT); F.mv(HIP, 0, 0, -z + 0.035 * go * abs(sin(s.ph * TAU)) - 0.01 * br * rm); F.ry(HIP, bp); F.rx(HIP, 0.07 * go * sin(s.ph * TAU) - (kick >= 0 ? 0.16 * (kick ? -1 : 1) * air : 0)); F.on(CH, HIP); F.rz(CH, 0.12 * go * sin(s.ph * TAU)); F.sc[CH] = K0 * (1 + 0.012 * br * rm);
    /* ---- the head: led in the world. While he walks it hangs where it is as the body comes on beneath it, then darts ahead ---- */
    const hs = (s.ph * 2) - floor(s.ph * 2), hold = go * (hs < 0.7 ? lerp(0.17, -0.17, hs / 0.7) : lerp(-0.17, 0.17, ss(0.7, 1, hs))), kx2 = HJ[0] * K0 + hx + hold, kz2 = HJ[2] * K0 + hz - z * 0.6, cw = cos(hw * 0.45), sw = sin(hw * 0.45), Hx = kx2 * cw, Hy = kx2 * sw;
    F.p(CH, NB0[0], NB0[1], NB0[2], o3); const bx = o3[0], by = o3[1], bz = o3[2], tx = fx * Hx + rx * Hy, ty0 = fy * Hx + ry * Hy, tz = max(0.35, kz2 + up + (S.z || 0)), oC = CH * 12, c1 = [bx + (A[oC] * 0.34 + A[oC + 6] * 0.3) * K0, by + (A[oC + 1] * 0.34 + A[oC + 7] * 0.3) * K0, bz + (A[oC + 2] * 0.34 + A[oC + 8] * 0.3) * K0], c2 = [tx - fx * 0.42, ty0 - fy * 0.42, tz - 0.44 * K0];
    const cv = (e, o) => { const a = 1 - e, w0 = a * a * a, w1 = 3 * a * a * e, w2 = 3 * a * e * e, w3 = e * e * e; o[0] = w0 * bx + w1 * c1[0] + w2 * c2[0] + w3 * tx; o[1] = w0 * by + w1 * c1[1] + w2 * c2[1] + w3 * ty0; o[2] = w0 * bz + w1 * c1[2] + w2 * c2[2] + w3 * tz; return o; };
    for (let i = 0; i < NN; i++) { const b = NK + i, p = cv(i / NN, J[0]), r = cv((i + 1) / NN, J[1]), l = sub(NP((i + 1) / NN), NP(i / NN)); F.on(b, CH); F.at(b, p[0], p[1], p[2]); F.point(b, l, r[0] - p[0], r[1] - p[1], r[2] - p[2]); }
    F.on(HD, ROOT); F.at(HD, tx, ty0, tz); F.rz(HD, hw + 0.12 * sin(t * 0.9) * rm); F.ry(HD, hp + 0.03 * br); F.rx(HD, 0.08 * sin(t * 0.5) * rm); F.sc[HD] = K0 * 1.3; F.on(JW, HD); F.ry(JW, jw); F.sc[HD] = K0 * 1.3; for (let i = 0; i < 5; i++) { F.on(CR + i, HD); F.ry(CR + i, cr * 0.95 + 0.05 * sin(t * 2.3 + i * 0.9) * rm + 0.05 * rt * sin(t * 41 + i * 2)); F.rx(CR + i, (i - 2) * -0.05 * cr); }
    /* ---- the legs ---- */
    for (let i = 0; i < 2; i++) { const g = SG[i], b = leg(i), R = HL(g)[2], p = step(s.ph + (i ? 0.5 : 0), 0.6), h = p[1] * go, dn = h < 0.02; if (dn && s['u' + i]) mark(F, s, S, i, R[0] + p[0] * str * go, R[1]); s['u' + i] = !dn && go > 0.3; let x = R[0] + p[0] * str * go, y = R[1], w = R[2] + h * 0.3; const fly = cl(up * 2), on = kick === i ? air : 0; x = lerp(x, R[0] - 0.25, fly); w = lerp(w, 0.45, fly); x = lerp(x, kx, on); y = lerp(y, ky + 0.1 * g, on); w = lerp(w, kz, on);
      F.p(ROOT, x, y, w, o3); F.on(b, HIP); F.reach(b, b + 1, b + 2, o3[0], o3[1], o3[2]); F.face(b + 2, ROOT); F.ry(b + 2, h * 0.7 + 0.8 * fly - 0.7 * on); }
    /* ---- the wings ---- */
    for (let i = 0; i < 2; i++) { const g = SG[i], b = wing(i), w = cl(wg, 0, 1.1), fl = w * 0.06 * sin(t * 9 + i) * rm + (st === 3 && T < 0.7 ? 0.45 * sin(T * 13) : 0); F.on(b, CH); F.rz(b, -g * 1.5 * w); F.ry(b, 0.05 * w); F.rx(b, g * (0.28 * w + fl)); for (let j = 0; j < 4; j++) { F.on(b + 1 + j, b); F.mv(b + 1 + j, -0.42 * w * j / 3, 0, 0); F.rz(b + 1 + j, g * w * (1.5 - [0.3, 0.72, 1.15, 1.55][j])); F.rx(b + 1 + j, g * (0.02 * sin(t * 1.4 + j) * rm - 0.42 * w)); } }
    /* ---- THE FAN ---- */
    F.on(TB, HIP); F.p(HIP, RUMP[0], RUMP[1], RUMP[2], o3); const X0 = o3[0], Y0 = o3[1], Z0 = o3[2], gz = S.z || 0;
    /* the open plane: its face looks ahead, turned a little to the viewer; it leans back so that the camera (46 degrees up) sees the wheel: a third of the way to the ground when he looks south, two thirds when he looks north and it would hide him */
    const dS = angd(PI / 2, Math.atan2(fy, fx)), nz = (1 - fy) / 2, psi = 0.62 * sin(dS) * (1 - 0.6 * nz), lean = lerp(0.46, 1.2, nz * nz) + 0.08 * bp, ca = cos(psi), sa = sin(psi), nx = fx * ca - fy * sa, ny = fy * ca + fx * sa, cL = cos(lean), sL = sin(lean), Ux = -nx * sL, Uy = -ny * sL, Uz = cL, Vx = -ny, Vy = nx, Nx = nx * cL, Ny = ny * cL, Nz = sL;
    const t1 = sp('t1', ty * 0.5 - lag * 0.35, 11, 0.75), t2 = sp('t2', ty - lag * 0.7, 8, 0.62), t3 = sp('t3', ty * 1.25 - lag, 6.5, 0.55), YW = [t1, t2, t3], hi = cl(up * 1.4) , eye = s.eye || (s.eye = Array.from({ length: N1 }, () => [0, 0, 0]));
    const O = s.o || (s.o = new Float64Array(N1)); for (let i = 0; i < N1; i++) { const f = i / (N1 - 1) * 4 - 0.5, a = cl(floor(f), 0, 3), b = cl(a + 1, 0, 3), w = ss(0.25, 0.75, f - floor(f)), to = f < 0 ? fn[0] : lerp(fn[a], fn[b], w); O[i] = sp('o' + i, to, 7.5 - 0.22 * abs(i - 6), 0.62); }
    const feather = (th, o, L, nj, b0, lay, i, kf) => { const e1 = ss(0.02, 0.62, o), e2 = ss(0.12, 1, o), jit = rt * 0.035 * sin(t * 47 + i * 2.3) * rm + 0.012 * sin(t * 1.9 + i * 0.7) * rm * o, an = th * lerp(0.35, 1, e2) + jit, c = cos(an), r = sin(an), Dx = Ux * c + Vx * r, Dy = Uy * c + Vy * r, Dz = Uz * c, sg = L / nj * K0, fold = th / SPAN * 0.30 * kf, back = -(1 - e1) * 0.13 * ((i * 5) % 3) * (kf > 0.9 ? 1 : 0);
      let px = X0 + Nx * lay * 0.04 * e1 + fx * back, py = Y0 + Ny * lay * 0.04 * e1 + fy * back, pz = Z0 + lerp(0.03 * lay - 0.02 * abs(th), 0.03 + Nz * lay * 0.04, e1), h = pz;
      for (let j = 0; j < nj; j++) { /* on the floor: down in an arc, then out along it, swung after him */ const w = fold * (0.7 + 0.5 * j) + YW[min(2, j + (nj < 3 ? 1 : 0))], cw2 = cos(w), sw2 = sin(w), gxx = -fx * cw2 + fy * sw2 * 1, gyy = -fy * cw2 - fx * sw2 * 1, fl0 = gz + 0.10 + 0.045 * lay + 0.012 * (6 - abs(th) * 3) + up * 0.75, want = j === 0 ? lerp(h, fl0, 0.62 + 0.3 * (nj < 3 ? 0.2 : 0)) : fl0 + (j === nj - 1 ? 0.03 : 0), dz = cl(want - h, -sg * 0.92, sg * 0.6), hd = sqrt(max(1e-4, sg * sg - dz * dz));
        const wx = gxx * hd, wy = gyy * hd, curl = 0.13 * e1 * (j - 0.4) * sg; let x = lerp(wx, Dx * sg + Nx * curl, e1), y = lerp(wy, Dy * sg + Ny * curl, e1), zz = lerp(dz, Dz * sg + Nz * curl, e1); const l = sg / (hypot(x, y, zz) || 1); x *= l; y *= l; zz *= l; if (pz + zz < gz + 0.08) zz = gz + 0.08 - pz;
        const b = b0 + j; F.aim(b, x, y, zz, lerp(-gxx * 0.25, Nx, e1), lerp(-gyy * 0.25, Ny, e1), lerp(1, Nz, e1)); F.at(b, px, py, pz); F.sc[b] = K0; px += x; py += y; pz += zz; h = pz; } J[3][0] = px; J[3][1] = py; J[3][2] = pz; };
    for (let i = 0; i < N1; i++) { feather((i - 6) / 6 * SPAN, O[i], LL, 3, FA + i * 3, 0, i, 1); const E = eye[i], b = (FA + i * 3 + 2) * 12, r = 0.30 * K0; E[0] = J[3][0] - A[b] * r; E[1] = J[3][1] - A[b + 1] * r; E[2] = J[3][2] - A[b + 2] * r; }
    for (let i = 0; i < N2; i++) feather((i - 5.5) / 6 * SPAN, (O[i] + O[i + 1]) / 2, L2, 2, FB + i * 2, 1.2, i, 0.8);
    for (let i = 0; i < N3; i++) feather((i - 5) / 5 * SPAN * 0.93, O[i + 1], L3, 1, FC + i, 2.4, i, 1.1);
    const out = s.out || (s.out = { f: new Float32Array(8), crest: Array.from({ length: 5 }, () => [0, 0, 0]), foot: [0, 0, 0] }); for (let i = 0; i < 5; i++) { const a = QR(i), d = QD(i), l = QL(i); F.p(CR + i, a[0] + d[0] * l, a[1] + d[1] * l, a[2] + d[2] * l, out.crest[i]); }
    if (kick >= 0) F.p(leg(kick) + 1, -0.2, 0.33 * SG[kick], 0.5, out.foot); out.up = up + gz; out.tl = tl; out.st = st; out.T = T; out.u = u; out.go = go; out.rt = rt; out.eye = eye; out.O = O; out.mask = mask; out.mon = mon; out.air = air; out.gl = gl; out.hurt = hurt; const f = out.f; f[0] = cr; f[1] = hurt; f[2] = tl === 1 ? ss(0.2, 1, u) : st === 1 ? 0.6 : 0.1; f[3] = S.flash || 0; f[4] = mask; f[5] = mon; f[6] = run; f[7] = cl(0.35 + gl * 0.7, 0, 1.4); return out; }
  const mark = (F, s, S, i, x, y) => { F.p(ROOT, x, y, 0, o3); (s.fp || (s.fp = [0, 0]))[i] = [S.x + o3[0], S.y + o3[1] * GY, S.t]; };
  /* ---- light on the canvas: what the lit eyes and the quills' stars throw into the air ---- */
  let GA = null, GG = null;
  function under(c, S, I) { AF_B2.falls(c, S, S.st.fp, '#9FC7B4'); }
  function over(c, S, I) { if (!GA) { GA = AF_B2.glow('rgba(235,255,250,.9)', 'rgba(110,235,220,.42)', 'rgba(40,170,190,.12)'); GG = AF_B2.glow('rgba(255,250,225,.95)', 'rgba(255,205,110,.45)', 'rgba(230,140,50,.12)'); } const T = S.T, at = p => [S.X + p[0] * T, S.Y + (p[1] * GY - p[2] * ZK) * T], lo = AF_B2.low();
    if (I.mon > 0.05) for (let i = 0; i < N1; i++) if (floor(I.mask / pow(2, i)) % 2) { const p = at(I.eye[i]); AF_B2.shine(c, hash(i + 0.5) > 0.5 ? GA : GG, p[0], p[1], T * (0.62 + 0.06 * sin(S.t * 9 + i)), 0.55 * I.mon); }
    if (!lo) for (let i = 0; i < 5; i++) { const p = at(I.crest[i]); AF_B2.shine(c, GG, p[0], p[1], T * 0.24, 0.34 + 0.4 * I.f[2] + 0.1 * sin(S.t * 3 + i * 2)); } }
  const flat = G => { const { q, line, area, dot } = G; for (let i = 0; i < N1; i++) { const b = FA + i * 3; line([q(b, [0, 0, 0]), q(b + 1, [LL / 3, 0, 0]), q(b + 2, [LL * 2 / 3, 0, 0]), q(b + 2, [LL - 0.4, 0, 0])], [0.08, 0.3], i % 2 ? '#1E8F86' : '#2A9A66'); dot(q(b + 2, [LL - 0.3, 0, 0]), 0.3, '#E8A93A'); dot(q(b + 2, [LL - 0.3, 0, 0]), 0.19, '#101C4A'); dot(q(b + 2, [LL - 0.3, 0, 0]), 0.06, '#FFF6D2'); }
    SG.forEach((g, k) => { const Q = HL(g), b = leg(k); line([q(b, Q[0]), q(b + 1, Q[1]), q(b + 2, Q[2]), q(b + 2, add(Q[2], [0.3, 0, -0.08]))], [0.26, 0.08], '#3C5A52'); }); line([q(HIP, [-0.6, 0, 1.3]), q(HIP, HIPJ), q(CH, [0.55, 0, 1.36])], [0.4, 0.66], '#2F6E66'); line(Array.from({ length: NN }, (e, i) => q(NK + i, NP(i / NN))).concat([q(HD, HJ)]), [0.46, 0.24], '#1F7FA0'); line([q(HD, HJ), q(HD, add(HJ, [0.24, 0, 0.02])), q(HD, add(HJ, [0.56, 0, -0.06]))], [0.32, 0.06], '#D9A23C'); for (let i = 0; i < 5; i++) { const a = QR(i), e = add(a, mul(QD(i), QL(i))); line([q(CR + i, a), q(CR + i, e)], [0.03, 0.03], '#BFF6EC'); dot(q(CR + i, e), 0.07, '#FFE9A8'); } };
  return AF_B2.model('pavonis', { range: 'garpavo', shade: 0.8, ink: 0.5, under, over, flat, nb: N, rest, solve, secs: SEC, parts: [{ name: 'body', build }, { name: 'fan', build: fanA }, { name: 'fan2', build: fanB }] });
})();
if (typeof window !== 'undefined') window.AF_PAVONIS = AF_PAVONIS;
