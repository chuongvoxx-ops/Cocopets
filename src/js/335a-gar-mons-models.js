/* ---------- the Garden of Unborn Stars' brood as modelled creatures (vNEXT HD, gar-mons): the models. How they play is 335b; the march and its Colossus 335c ----------
   The same four the rift always had, each kept by what a player knows it by (20p MP):
     thornling   a knee-high PURPLE SEED POD on THREE TRIANGULAR FEET, one ivory THORN pointing ahead; now a ribbed pod with a wet amber eye between two soft lids
     milkcap     the milkcap grazer: a broad JADE mushroom beast under a CREAM DOME CAP with rose spots; the cap tips to block, and on its back its gills and soft belly lie open
     moth        the star pollen moth: a small dark DIAMOND of fur, two oversized pale TRIANGLES for wings, a LUMINOUS abdomen; it drinks along a golden thread
     egg         the unborn egg: CREAM shell in FOUR PLUM PLATES; what is inside turns in its sleep; it cracks as it nears hatching, and looks out
     sprout      the Seedling March's seedling: a plump pale-green seed, two leaves, two feet, a face (a crowd of ninety: tiny pictures)
   Units: 1 = the body's radius (MON's r), x where it faces, y its side, z up, the ground 0. A pose is a function of (action, how far into it 0..1); skins and limbs are
   drawn anew for each pose (30f3's tools), what is stiff is made once a detail. Nothing here knows a rule of the game.
   COATS (f0.y): 0 the grove (plum, rose), 1 the jade section, 2 the sapphire one. LEAD: an elite's or a leader's body: a mesh or two more, much grander.
   Materials 940..959 (garmons). ---------- */
const GAR_MONS_GL = (() => {
  if (typeof AF_ART === 'undefined' || typeof AF_SPECIES_GL === 'undefined' || !AF_SPECIES_GL.TOOLS) return null;
  const { mk, loft, limb, sheet, lock, inF, joint, gait, spl, ss, lerp, cl, fr, rx, ry, rz, mm, mv, add, sub, mul, nrm, crs, mix3, len, rng, M3, I3, det } = AF_SPECIES_GL.TOOLS;
  const PI = Math.PI, TAU = PI * 2, abs = Math.abs, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min, hyp = Math.hypot;
  const P = (part, o, R, ex) => Object.assign({ part, o, R: R || I3 }, ex), pw = (v, k) => (v < 0 ? -1 : 1) * Math.pow(abs(v), k);

  /* ======================= materials 940..959 ======================= */
  /* e = s.q.x, a = s.q.y as each shape lays them; sb the pattern; x = s.x.x the edge; glow = f0.x the creature's own light, vr = f0.y its coat, cr = f0.z how far it is cracked.
     Set al (as seen), em, gl (0 dull .. 1.6 wet), fz, th (light through), rel (relief in units) */
  { const A = AF_ART, PRE = `float e=s.q.x,a=s.q.y,sb=floor(fract(s.id)*10.),x=s.x.x,glow=s.f0.x,vr=s.f0.y,cr=s.f0.z,gl=.3,fz=0.,th=0.,rel=0.;vec3 L=s.p,n=s.n,al=vec3(.6),em=vec3(0.);`,
    POST = `s.a=pow(max(al,0.),vec3(1.5));s.em=pow(max(em,0.),vec3(1.35));s.n=n;if(rel!=0.)s.n=bmp(s,rel);s.ro=clamp(.94-.52*gl,.07,1.);s.sh=fz;s.tr=th;`, M = (id, n, g) => A.mat(id, { n: 'gar mons ' + n, g: PRE + g + POST });
    M(940, 'pod skin: e top to foot, a round, seven ribs; .1 lid .2 leg (e along) .3 the pale seam inside', `vec3 dk=vec3(.10,.035,.17),md=vec3(.36,.155,.47),lt=vec3(.78,.47,.76),fk=vec3(1.,.80,.74);if(vr>1.5){dk=vec3(.050,.050,.20);md=vec3(.21,.19,.56);lt=vec3(.58,.62,.92);fk=vec3(.80,.90,1.);}else if(vr>.5){dk=vec3(.075,.045,.18);md=vec3(.30,.18,.50);lt=vec3(.55,.60,.80);fk=vec3(.66,1.,.86);}
      float b1=fb(L*2.3+4.),b2=fb(L*7.5+1.),b3=vn(L*27.);
      if(sb==3.){al=mix(vec3(.62,.22,.34),vec3(1.,.74,.66),b2);em=vec3(1.,.55,.30)*glow*.35;gl=1.2;th=.5;}
      else if(sb==2.){float rr=.5+.5*sin(e*24.+b2*5.);al=ramp(dk*1.1,md*.86,lt*.85,sat(-.12+.62*b2+.30*rr+.25*(1.-e)));al=mix(al,vec3(.42,.34,.26)*(.6+.7*b2),sm(.45,.95,e)*.55);rel=.012*rr+.012*b2;gl=.45;}
      else{float rb=pow(abs(cos(a*21.9911)),1.6),gv=sm(.30,.0,rb);if(sb==1.){rb=.35;gv=0.;}float t=-.10+.52*b1+.50*(b2-.32)+.34*rb;al=ramp(dk,md,lt,sat(t));al*=mix(1.,.50,gv);
        float st=vn(vec2(a*66.,e*5.+b1*2.));al*=.86+.26*st;                                              /* fine lengthwise fibres */
        vec3 c=cel(vec2(a*24.,e*11.)+b1*1.2);float fr1=sm(.20,.10,c.x*(1.+1.6*c.z))*sm(.12,.30,e)*sm(.80,.55,e)*sm(.44,.62,fb(vec2(a*6.,e*3.)+7.));al=mix(al,fk,fr1*.62);em=fk*fr1*(.05+glow*.55);     /* pale pores, that light up before it fires */
        float se=sb==1.?0.:gv*sm(.34,.52,e)*sm(.90,.72,e)*sm(.38,.60,vn(vec2(floor(a*7.)*3.7,2.))+.25*b2),in1=se*sm(.16,.02,rb);al=mix(al,vec3(1.,.72,.52),se*.55);em+=vec3(1.,.52,.22)*in1*(.34+1.05*glow);       /* it has begun to split along its seams, and there is light in it */
        al=mix(al,lt*vec3(.95,1.,1.08),sm(.35,.95,n.z)*.20*(.4+b2));                                  /* the bloom of a ripe fruit */
        al=mix(al,vec3(.27,.40,.30)*(.6+.6*b2),sm(.76,.98,e+.18*(b2-.5))*.62);if(sb==1.)al=mix(al,fk*vec3(1.,.80,.82),sm(.62,.95,x)*.72);
        rel=.020*rb*fine(s,7.)+.012*b2+.004*b3;gl=.62+.30*b2;fz=.18;s.ri=1.35;}`);
    M(941, 'thorn, horn and nail: e root to tip; .1 dark, .2 lit tip', `float g=vn(vec2(e*13.,a*3.)),f=vn(vec2(e*3.,a*40.)),b=fb(L*5.+3.);vec3 rt=vr>1.5?vec3(.42,.40,.74):vr>.5?vec3(.40,.50,.62):vec3(.62,.30,.46);al=mix(rt*.7,vec3(.98,.90,.72),sm(-.02,.42,e+.22*(b-.5)));al*=.84+.18*f+.14*(g-.5);al=mix(al,vec3(1.,.98,.90),sm(.70,1.,e)*.6);if(sb==1.){al=mix(vec3(.10,.055,.10),vec3(.40,.27,.32),b*.7+.35*e);}
      em=mix(vec3(1.,.50,.22),vec3(1.,.90,.62),e)*glow*(sb==2.?.9:.40)*sm(.15,.95,e);rel=.010*g+.008*b;gl=.85;th=.12;`);
    M(942, 'eye: e pupil to rim, amber; .1 the milkcap\'s, dark and mild .2 lid skin .3 crying light', `if(sb==1.){float r1=sm(.70,.80,e);al=mix(vec3(.018,.012,.020),vec3(.30,.18,.12),r1*.8);em=vec3(1.,.72,.34)*sm(.58,.72,e)*sm(.90,.76,e)*(.35+glow);em+=vec3(1.7)*sm(.930,.960,dot(n,normalize(vec3(-.45,.30,.84))));em+=vec3(.5,.42,.40)*sm(.955,.985,dot(n,normalize(vec3(.42,.55,.70))));gl=1.7;}
      else if(sb==2.){al=mix(vec3(.07,.03,.08),vec3(.28,.14,.24),fb(L*9.));gl=1.;}
      else{vec3 ir0=vr>1.5?vec3(1.,.80,.42):vec3(1.,.68,.20);float ra=vn(vec2(a*46.,e*3.)),pu=.23-.07*min(glow,1.2);vec3 ir=mix(ir0*vec3(.55,.34,.30),ir0*1.12,sm(.74,.28,e))*(.72+.50*ra);al=mix(vec3(.020,.008,.016),ir,sm(pu,pu+.08,e));al=mix(al,vec3(.16,.045,.05),sm(.70,.84,e));em=ir*sm(pu,pu+.12,e)*sm(.86,.62,e)*(.26+1.05*glow);em+=vec3(1.7)*sm(.945,.968,dot(n,normalize(vec3(-.45,.30,.84))));em+=vec3(.50,.36,.40)*sm(.95,.98,dot(n,normalize(vec3(.40,.55,.70))));gl=1.7;}`);
    M(943, 'milkcap hide: e along, a round (0 under, .5 back); .1 leg .2 muzzle .3 gill (e out, a round) .4 soft belly .5 skirt', `vec3 dk=vec3(.045,.135,.125),md=vec3(.18,.42,.355),lt=vec3(.52,.74,.56),pl=vec3(.93,.87,.72);if(vr>1.5){dk=vec3(.05,.10,.20);md=vec3(.18,.34,.52);lt=vec3(.54,.72,.80);pl=vec3(.88,.88,.90);}else if(vr>.5){dk=vec3(.030,.125,.150);md=vec3(.115,.385,.40);lt=vec3(.46,.76,.68);}
      float b1=fb(L*2.4+2.),b2=fb(L*8.+7.),b3=vn(L*30.),h=1.-abs(2.*a-1.);
      if(sb==3.){float gg=abs(fract(a*64.)-.5)*2.,g2=abs(fract(a*128.+.25)-.5)*2.;vec3 ro=vr>1.5?vec3(.62,.60,.92):vr>.5?vec3(.62,.86,.80):vec3(.98,.60,.66);float k=sm(.12,.75,gg)*(.75+.25*g2);al=mix(ro*.34,mix(ro,vec3(1.,.93,.82),.50+.25*e),k);em=ro*vec3(1.,.72,.55)*glow*(.30+.55*(1.-k))*sm(1.05,.2,e);rel=.020*gg;th=.45;gl=.5;}
      else if(sb==4.){al=mix(vec3(.80,.52,.50),vec3(1.,.90,.76),sat(.15+.9*b1));float v1=sm(.035,.0,abs(fb(L.xy*3.4+7.)-.5));al=mix(al,vec3(.78,.30,.42),v1*.45);em=vec3(1.,.46,.42)*glow*(.26+.7*v1);gl=1.0;th=.4;}
      else if(sb==5.){float w=vn(vec2(a*70.,e*3.));al=mix(pl*.72,pl*1.05,w*.6+.5*e);al*=.84+.22*sin(e*30.+b1*4.);th=.5;gl=.35;}
      else{float t=-.06+.60*b1+.55*(b2-.32)+.16*h;if(sb==1.)t-=.10*e;al=ramp(dk,md,lt,sat(t));vec3 c=cel(vec2(e*11.,a*13.)+b1);al*=.72+.36*sm(.03,.22,c.y-c.x);                /* a hide of soft plates */
        float mo=sm(.52,.68,fb(L*3.6+15.)+.30*(n.z-.5));al=mix(al,ramp(vec3(.03,.10,.045),vec3(.17,.31,.075),vec3(.52,.62,.20),sat(b2*1.3-.1+.3*(b3-.5))),mo*.70);fz=.30+.45*mo;
        if(sb==0.)al=mix(al,pl*.86,sm(.30,.06,h+.16*(b2-.5))*.75);if(sb==2.){al=mix(al,pl*vec3(1.,.90,.88),sm(.34,.80,e+.22*(b2-.5)));al=mix(al,vec3(.72,.36,.40),sm(.90,1.,e)*.55);gl=1.;}
        if(sb==1.)al=mix(al,vec3(.30,.25,.19)*(.6+.7*b2),sm(.62,1.,e)*.65);rel=.022*b2+.020*sm(.0,.25,c.y-c.x)+.005*b3;gl=max(gl,.42);s.ri=1.25;}`);
    M(944, 'the cap: e crown to lip, a round, x the lip; .1 wart .2 thorn moss .3 torn flesh; cr: cracks of light', `vec3 cm=vec3(.98,.90,.72),dp=vec3(.80,.60,.44),sp=vec3(.80,.34,.47);if(vr>1.5){cm=vec3(.90,.88,.88);dp=vec3(.52,.52,.72);sp=vec3(.42,.42,.80);}else if(vr>.5){cm=vec3(.95,.93,.76);dp=vec3(.52,.68,.56);sp=vec3(.86,.44,.46);}
      float b1=fb(L*1.7+3.),b2=fb(L*6.+2.),b3=vn(L*25.);
      if(sb==1.){al=mix(sp*.70,mix(sp,vec3(1.,.86,.80),.55),sat(.15+.75*b2+.35*n.z));em=sp*glow*.30;rel=.02*b2;gl=.8;th=.3;s.ri=1.4;}
      else if(sb==3.){al=mix(vec3(.90,.70,.62),vec3(1.,.93,.82),b2);gl=.6;th=.5;em=vec3(1.,.55,.35)*glow*.3;}
      else{float zn=.5+.5*sin(e*17.+b1*5.),fi=vn(vec2(a*120.,e*6.));al=mix(cm,dp,sat(.10+.36*zn*sm(.15,.8,e)+.75*(b1-.48)+.30*(b2-.45)));al*=.88+.17*fi;
        vec2 g=vec2(a*13.,e*5.2);vec3 c=cel(g+vec2(b1*.8,0.));float rr=c.x*(1.+.9*c.z),sk=sm(.36,.25,rr)*sm(.05,.16,e)*sm(1.0,.86,e);al=mix(al,sp*mix(.72,1.12,b2),sk*.84);al=mix(al,sp*.62,sm(.05,.0,abs(rr-.31))*sm(.05,.16,e)*sm(1.,.86,e)*.55);
        al=mix(al,cm*1.05,sm(.86,.99,e)*.7);al*=1.-.30*sm(.93,1.,e)*(1.-fi);                      /* the pale lip */
        al=mix(al,ramp(vec3(.04,.11,.05),vec3(.20,.33,.09),vec3(.56,.64,.22),sat(b2*1.25)),sm(.60,.74,fb(L*2.6+21.)+.16*(b2-.5))*.85);        /* moss in the old scars */
        rel=.016*b2+.012*sk+.007*zn;gl=.70+.25*b2;th=.22;fz=.12;s.ri=1.25;
        if(cr>.01){vec3 q=cel(L.xy*vec2(1.9,1.9)+b1*1.1+L.z*.7);float w1=.012+.055*cr,ck=sm(w1+.035,w1*.4,q.y-q.x)*sm(.0,.30,cr+.30*(b1-.5));vec3 hot=cr>1.2?vec3(1.,.62,.20):vec3(1.,.36,.48);al=mix(al,hot*.30,ck);em+=mix(hot,vec3(1.,.90,.72),sm(.72,1.,ck)*(cr>1.2?.75:.42))*ck*(.66+.6*glow);if(cr>1.2){float ch=sm(.35,.75,fb(L*2.2+9.)+.25*(cr-1.2));al=mix(al,vec3(.13,.055,.085)*(.6+.9*b2),ch*.88*(1.-ck));em+=vec3(1.,.36,.08)*sm(.62,.80,fb(L*5.+vec3(0.,0.,-s.t*.6)))*ch*.7;}rel-=.03*ck;}}`);
    M(945, 'moss and leaf blade: e root to tip; .1 sepal, thick .2 dry .3 rose petal .4 tendril .5 young leaf', `float b=vn(vec2(e*5.,a*9.)),b2=fb(L*8.),rb=sm(.10,.02,abs(a-.5));vec3 c0=vec3(.035,.095,.07),c1=vec3(.20,.35,.22),c2=vec3(.56,.62,.38);if(vr>1.5){c0=vec3(.04,.09,.15);c1=vec3(.18,.34,.42);c2=vec3(.55,.72,.76);}else if(vr>.5){c0=vec3(.02,.11,.10);c1=vec3(.14,.42,.33);c2=vec3(.56,.82,.58);}
      if(sb==3.){vec3 p0=vr>1.5?vec3(.40,.40,.86):vr>.5?vec3(.36,.70,.62):vec3(.72,.20,.44),p1=vr>1.5?vec3(.86,.90,1.):vr>.5?vec3(.88,1.,.92):vec3(1.,.82,.82);al=mix(p0,p1,sm(.10,.92,e+.25*(b-.5)));al*=.84+.2*sin(a*60.+b*3.);em=p1*glow*.20*e;th=.7;gl=.45;}
      else if(sb==5.){al=mix(vec3(.20,.44,.16),vec3(.72,.92,.42),sat(e*.75+.35*b));al=mix(al,vec3(.95,1.,.72),rb*.5);th=.6;gl=.7;}
      else{al=ramp(c0,c1,c2,sat(-.05+.80*e+.40*(b2-.4)+.12*b));al=mix(al,c2*1.15,rb*.45);if(sb==2.){al=mix(mix(vec3(.13,.16,.11),vec3(.45,.36,.30),sat(b2*1.2)),mix(vec3(.52,.30,.44),c1,vr>.5?.6:0.),sm(.25,1.,e+.25*(b-.5)));al*=.72+.45*sm(.0,.25,abs(a-.5));}if(sb==1.)al=mix(al,vec3(.66,.32,.46),sm(.62,1.,e+.2*(b-.5))*.55);gl=.7;th=.4;}n=normalize(mix(n,vec3(0.,.25,1.),.28));`);
    M(946, 'moth wing: e root to outer edge, a front to back; .1 hind wing', `vec3 cm=vec3(.99,.92,.80),ro=vec3(.76,.33,.50),dk=vec3(.30,.13,.25),gd=vec3(1.,.78,.36);if(vr>1.5){cm=vec3(.90,.91,.98);ro=vec3(.36,.40,.86);dk=vec3(.10,.12,.34);}else if(vr>.5){cm=vec3(.92,.96,.86);ro=vec3(.22,.62,.60);dk=vec3(.05,.24,.27);}
      float b=fb(vec2(e*9.,a*7.)),sc=vn(vec2(e*90.,a*80.)),vn1=1.;for(int i=0;i<6;i++){float c=(float(i)+.5)/6.;vn1=min(vn1,abs(a-mix(.5,c,sm(.0,.7,e))));}float ve=sm(.022,.004,vn1)*sm(.03,.12,e);
      al=mix(cm,cm*vec3(.86,.72,.72),sat(1.25*b-.20));al=mix(al,dk,sm(.30,.02,e)*.80);al=mix(al,dk*1.35,ve*.50);
      float bd=e+.030*sin(a*50.)+.05*(b-.5);al=mix(al,ro,sm(.050,.0,abs(bd-.835))*.85);al=mix(al,dk,sm(.93,.985,bd)*.80);al=mix(al,gd,sm(.022,.0,abs(bd-.915))*.75);
      vec2 q=sb==1.?vec2((e-.66)*1.5,(a-.52)*1.1):vec2((e-.60)*1.75,(a-.42)*1.42);float d=length(q)*(1.+.08*sin(atan(q.y,q.x)*5.));float ey=sm(.245,.225,d);
      al=mix(al,dk,sm(.275,.255,d));al=mix(al,ro*1.10,ey);al=mix(al,cm,sm(.165,.150,d));al=mix(al,dk*.6,sm(.125,.110,d));vec2 q2=q-vec2(-.02,-.035);float pu=sm(.045,.030,length(q2));al=mix(al,gd,pu);em=gd*(pu*(.45+1.1*glow)+sm(.025,.0,abs(d-.155))*(.12+.7*glow));
      em+=gd*sm(.94,.985,vn(vec2(e*60.,a*52.)))*(.25+glow)*sm(.25,.9,e);al*=.90+.16*sc;fz=.45;th=.62;gl=.25;rel=.010*(1.-ve);n=normalize(mix(n,vec3(0.,.12,1.),.18));`);
    M(947, 'moth fur: e root to tip; .1 cream ruff .2 feeler comb .3 leg', `float st=vn(vec2(e*4.,a*22.)),b=fb(L*7.);vec3 c0=vec3(.055,.030,.070),c1=vec3(.30,.18,.30);if(vr>1.5){c0=vec3(.030,.035,.10);c1=vec3(.20,.22,.46);}else if(vr>.5){c0=vec3(.022,.055,.075);c1=vec3(.14,.30,.33);}al=mix(c0,c1,sat(.15+.65*e+.40*(st-.4)));if(sb==1.){al=mix(vec3(.62,.44,.42),vec3(1.,.94,.82),sat(.2+.8*e+.3*(st-.5)));}if(sb==2.){al=mix(vec3(.34,.20,.20),vec3(.95,.80,.58),e);}if(sb==3.){al=mix(c0,c1,.4+.4*b);gl=.8;}fz=.7;th=.25;if(sb<1.5)n=normalize(mix(n,vec3(0.,.25,1.),.25));`);
    M(948, 'the lit abdomen: e along, rings; .1 bare light .2 golden dust', `vec3 gd=vec3(1.,.74,.26),wh=vec3(1.,.95,.72);if(vr>1.5){gd=vec3(1.,.82,.46);wh=vec3(1.,.98,.90);}float nv=sat(dot(n,s.v)),f=fb(L*8.+2.);
      if(sb==1.){em=mix(gd*vec3(.95,.60,.30),wh,pow(nv,1.5)*(.5+.6*f))*(.75+.6*glow);al=gd*.3;}
      else if(sb==2.){em=gd*(.5+.9*glow);al=gd;}
      else{float an=abs(fract(e*6.)-.5)*2.,sg=sm(.12,.34,an);al=mix(vec3(.20,.08,.10),gd*.9,sg);em=mix(gd*vec3(.80,.40,.14),mix(gd,wh,.55),pow(nv,1.3)*(.4+.7*f))*sg*(.62+.85*glow);rel=.02*sg;gl=1.1;th=.4;}`);
    /* the shell: thin enough for the light in it; what sleeps inside is a shadow reckoned where the look passes the middle (f1.xyz the heart, f1.w how far it has turned) */
    M(949, 'egg shell: e crown to foot, a round; .1 inside .2 plum plate (e root to tip) .3 the unborn .4 root .5 shell shard', `vec3 cm=vec3(.99,.92,.76),gd=vec3(1.,.70,.30),pm=vec3(.36,.15,.36),p2=vec3(.80,.46,.64);if(vr>1.5){cm=vec3(.90,.91,.96);gd=vec3(1.,.78,.46);pm=vec3(.12,.13,.36);p2=vec3(.46,.52,.86);}else if(vr>.5){cm=vec3(.95,.95,.80);gd=vec3(1.,.80,.40);pm=vec3(.10,.25,.30);p2=vec3(.42,.74,.70);}
      float b1=fb(L*2.6+5.),b2=fb(L*9.+1.),b3=vn(L*34.);
      if(sb==2.){float rb=sm(.10,.01,abs(a-.5));al=mix(pm*.42,pm*1.25,sat(-.05+.9*b1+.5*(b2-.4)+.25*e));al=mix(al,p2,sm(.66,1.,e+.16*(b2-.5))*.70+rb*.30);al=mix(al,p2*1.1,sm(.80,1.,abs(2.*a-1.)+.1*(b2-.5))*.55);rel=.02*b2-.02*rb;gl=.75;th=.18;s.ri=1.4;}
      else if(sb==1.){al=mix(gd*.5,cm,b1);em=gd*(.35+.8*glow);}
      else if(sb==3.){al=mix(vec3(.62,.32,.38),vec3(1.,.74,.62),b1);gl=1.4;th=.5;em=gd*glow*.25;}
      else if(sb==4.){al=mix(vec3(.10,.05,.09),vec3(.36,.22,.27),b2);rel=.02*b2;}
      else{float pt=sm(.60,.72,fb(vec2(a*16.,e*9.)+b1)),sp=sm(.17,.10,cel(vec2(a*17.,e*9.)).x);al=mix(cm,cm*vec3(.90,.76,.70),sat(b1*1.1-.15));al=mix(al,cm*vec3(.80,.56,.52),pt*.42+sp*.40);al*=.93+.12*b3;rel=.006*b2;gl=.85;th=.35;
        if(sb==5.){em=gd*glow*.3;}
        else{vec3 q=s.f1.xyz-L;float al0=dot(q,s.v);vec3 m=L+s.v*al0-s.f1.xyz;float D=length(m);float gw=exp(-D*D*2.7);                 /* the light in it */
          float tn=s.f1.w,c2=cos(tn),s2=sin(tn);vec2 u=vec2(m.x*c2-m.z*s2,m.x*s2+m.z*c2);float hd=length((u-vec2(.09,.20))*vec2(1.,1.05))-.215,sp2=abs(length(u-vec2(-.10,-.06))-.30)-.085*(1.-sm(.2,1.4,abs(atan(u.y+.06,-u.x-.10)))),lm=length((u-vec2(.16,-.14))*vec2(1.,1.7))-.10;float em1=min(min(hd,max(sp2,u.x-.02)),lm);float sh=sm(.075,-.06,em1);
          float k=(.30+.55*glow)*(1.-.62*sm(.5,.9,b1));em=gd*vec3(1.,.80,.62)*gw*k*(1.-.80*sh);al=mix(al,al*vec3(.72,.42,.44),sh*gw*.70);al=mix(al,al*vec3(1.,.90,.76),gw*.4);
          if(cr>.01){vec3 qc=cel(vec2(a*7.5,e*4.6)+b1*.7);float w1=.018+.07*cr,on=sm(.62,.38,e+.55*(b1-.5)-.55*cr+.12),ck=sm(w1+.03,w1*.45,qc.y-qc.x)*on;al=mix(al,vec3(.34,.13,.10),ck);em+=mix(gd,vec3(1.,.96,.80),ck)*ck*(.35+1.1*cr+.5*glow);rel-=.05*ck;}}}`);
    M(950, 'sprout: e crown to foot; .1 foot .2 cheek .3 eye .4 mouth .5 bud', `float b1=fb(L*3.+1.),b2=vn(L*14.);vec3 g0=vec3(.16,.42,.24),g1=vec3(.50,.76,.36),g2=vec3(.80,.94,.55);if(sb==1.){al=mix(vec3(.16,.36,.26),vec3(.36,.60,.38),b1);gl=.6;}else if(sb==2.){al=vec3(1.,.40,.50);gl=.5;}else if(sb==3.){al=vec3(.055,.035,.06);em=vec3(1.7)*sm(.90,.94,dot(n,normalize(vec3(-.45,.40,.80))));gl=1.7;}else if(sb==4.){al=vec3(.34,.10,.16);}else if(sb==5.){al=mix(vec3(.92,.44,.58),vec3(1.,.86,.84),e);em=vec3(1.,.6,.6)*.10;th=.6;}
      else{al=ramp(g2,g1,g0,sat(e*1.02-.06+.45*(b1-.5)));float ln=sm(.13,.03,abs(fract(a*7.)-.5))*sm(.92,.55,e)*sm(.0,.12,e);al=mix(al,g0*1.25,ln*.42);float sp=sm(.20,.12,cel(vec2(a*15.,e*9.)).x)*sm(.18,.34,e)*sm(.75,.55,e);al=mix(al,vec3(1.,.96,.70),sp*.55);al*=.92+.14*b2;gl=.85;th=.30;s.ri=1.3;}`);
    M(951, 'burst root: e foot to tip; .1 clod .2 pale splinter', `float b=fb(L*5.+2.),f=vn(vec2(e*5.,a*34.)),rr=.5+.5*sin(e*34.+b*5.);al=ramp(vec3(.085,.035,.10),vec3(.32,.17,.33),vec3(.62,.42,.50),sat(-.10+.65*b+.25*rr+.22*f));al=mix(al,vec3(.98,.90,.72),sm(.66,.95,e+.10*(b-.5)));em=vec3(1.,.36,.46)*glow*sm(.75,.2,e)*sm(.52,.66,b)*.6;rel=.020*rr+.02*b;gl=.6;if(sb==1.){al=mix(vec3(.09,.05,.09),vec3(.33,.22,.28),b);rel=.03*b;gl=.2;}if(sb==2.){al=mix(vec3(.74,.55,.50),vec3(1.,.92,.78),e);}`);
    M(952, 'laid over: pollen, spores and dust: e root to edge; .1 rose spores .2 pale dust .3 jade light .4 thorn wake', `float b=fb(L*2.6+vec3(0.,0.,s.f0.y*3.)),b2=fb(L*7.+3.);float nv=sat(dot(n,s.v));vec3 c0=vec3(.95,.62,.18),c1=vec3(1.,.93,.66);if(sb==1.){c0=vec3(.80,.30,.44);c1=vec3(1.,.80,.78);}else if(sb==2.){c0=vec3(.42,.34,.42);c1=vec3(.80,.72,.74);}else if(sb==3.){c0=vec3(.12,.62,.46);c1=vec3(.80,1.,.86);}else if(sb>3.5){c0=vec3(.46,.22,.74);c1=vec3(.95,.82,1.);}
      al=mix(c0,c1,sat(.2+.7*b+.5*(1.-e)));em=al*(sb==2.?.10:.34);float cd=fb(s.w*7.+vec3(0.,0.,s.f0.y*2.3)),c2=fb(s.w*17.+5.);s.al=sat(s.f0.x*pow(nv,sb==4.?1.4:2.1)*(sb==4.?sm(.30,.62,b+.35*nv+.15*(b2-.5)):sm(.40,.66,cd+.30*(nv-.4)+.28*(c2-.5))));gl=.1;th=.4;s.ri=0.;`);
    M(955, 'the Colossus: his eye, e pupil to rim, burning by his stage (cr 0 rose, 1 hot pink, 2 gold); .1 lid', `if(sb==1.){float b=fb(L*7.);al=mix(vec3(.05,.10,.10),vec3(.24,.40,.33),b);al=mix(al,vec3(.60,.34,.40),sm(.55,.95,x));rel=.03*b;gl=.8;}else{vec3 c0=mix(vec3(1.,.36,.52),vec3(1.,.16,.38),sat(cr)),ir0=mix(c0,vec3(1.,.66,.18),sat(cr-1.));float ra=vn(vec2(a*40.,e*4.)),sl=length(vec2(cos(a*6.2832)*2.6,sin(a*6.2832)))*e;vec3 ir=mix(ir0,vec3(1.,.95,.86),sm(.52,.16,sl)*.75)*(.70+.5*ra);float pu=sm(.20,.27,sl);al=ir*pu;al=mix(al,vec3(.10,.02,.05),sm(.76,.90,e));em=ir*pu*sm(.92,.60,e)*(.75+.9*glow);em+=vec3(1.7)*sm(.955,.975,dot(n,normalize(vec3(-.45,.30,.84))));gl=1.7;}`);
    M(953, 'moon stone: .0 cream .1 rose .2 jade', `vec3 c=sb==1.?vec3(1.,.62,.72):sb==2.?vec3(.56,.95,.78):vec3(1.,.94,.78);float nv=sat(dot(n,s.v)),f=fb(L*6.+sb);al=mix(c*.62,c,f);em=c*(.26+.5*glow)*(.5+.6*pow(nv,1.4));gl=1.5;s.ri=1.5;`);
    M(954, 'maw: .1 tongue .2 ember .3 slaver', `float b=fb(L*5.);if(sb==1.){al=mix(vec3(.56,.13,.24),vec3(.96,.46,.50),b);gl=1.4;}else if(sb==2.){em=mix(vec3(1.,.30,.10),vec3(1.,.88,.50),b)*(.5+glow);al=vec3(.3,.08,.04);}else{al=mix(vec3(.030,.008,.022),vec3(.30,.06,.13),e*e);em=mix(vec3(1.,.28,.40),vec3(1.,.70,.28),sat(cr-.9))*glow*sm(1.,.1,e)*(.5+.5*b);gl=.9;}`);
  }

  /* ======================= shapes of my own ======================= */
  /* a dome of an eye looking along d; e pupil .. rim */
  const eye = (B, p, d, r, m, n, k) => inF(B, p, fr(d), () => B.surf((u, v) => { const a = v * TAU, t = max(0.001, u * 1.8); return [cos(t) * r * (k || 0.92), sin(t) * cos(a) * r, sin(t) * sin(a) * r]; }, n || 9, (n || 9) * 2, () => m || 942, { e: u => u, a: (u, v) => v, x: u => u, cv: true }));
  /* a turned body: profile [[r, z], ...] from the top down, wob(a, u) a factor of r */
  const turned = (B, pr, nu, nv, m, o) => { o = o || {}; const n = pr.length - 1; return B.surf((u, v) => { const q = spl(pr, u), a = v * TAU + (o.tw ? o.tw(u) : 0), w = o.wob ? o.wob(v * TAU, u) : 1; return [cos(a) * max(0.001, q[0]) * w * (o.sx || 1), sin(a) * max(0.001, q[0]) * w * (o.sy || 1), q[1] + (o.lift ? o.lift(a, u) : 0)]; }, nu, nv, typeof m === 'function' ? m : () => m, { e: o.e || (u => u), a: (u, v) => v, x: o.x, cv: true }); };
  /* a leaf that curls: from p along d, its face toward up; L long, w half wide */
  const leaf = (B, p, d, up, L, w, m, o) => { o = o || {}; const f = o.f || (u => Math.pow(sin(PI * Math.pow(cl(u, 0.001, 0.999), 0.72)), 0.8)); return inF(B, p, fr(d, up), () => B.surf((u, v) => { const t = v * 2 - 1, W = w * max(0.02, f(u)), c = o.curl || 0; return [L * (c ? sin(c * u) / c : u), t * W + (o.side || 0) * u * u * L, L * (c ? (1 - cos(c * u)) / c : 0) + (o.cup || 0) * t * t * W + (o.wave || 0) * sin(u * 13 + (t < 0 ? 1.4 : 0)) * abs(t) * W]; }, o.nu || 8, o.nv || 4, () => m, { e: u => u, a: (u, v) => v, x: (u, v) => abs(v * 2 - 1) })); };
  /* a curling thread */
  const curlie = (B, p, d, L, r, turns, m, o) => { o = o || {}; const R = fr(d, o.up), pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12, th = turns * TAU * u * u, q = L * (0.35 + 0.65 * (1 - u)) * 0.5; pts.push(add(p, mv(R, [L * u * (1 - 0.55 * u) + 0.26 * L * sin(th) * u, (o.side || 0) * L * u, 0.30 * L * (1 - cos(th)) * u * (o.flip || 1)]))); } return limb(B, 1, pts, [r, r * 0.8, r * 0.5, r * 0.16], m, { n: 16, seg: 6 }); };
  const DEF = {}, BIG = { thornling: 1.22, milkcap: 1.16, moth: 1.30, egg: 1.22, sprout: 1 };   /* (drawn a little larger than they are hit, as the forest's and the Belfry's are, for a phone) */

  /* ======================= the thornling ======================= */
  const POD = [[0.075, 1.78], [0.125, 1.66], [0.23, 1.45], [0.45, 1.18], [0.68, 0.84], [0.765, 0.53], [0.69, 0.25], [0.47, 0.07], [0.15, 0.0]], podAt = z => { for (let i = 0; i < 8; i++) if (z <= POD[i][1] && z >= POD[i + 1][1]) return lerp(POD[i + 1][0], POD[i][0], (z - POD[i + 1][1]) / (POD[i][1] - POD[i + 1][1])); return 0.2; };
  DEF.thornling = { foot: 0.60, r: 0.36,
    build(q, lead) { const out = {};
      out.pod = (() => { const B = mk();
        turned(B, POD, 22, 56, 940, { wob: (a, u) => (1 + 0.075 * (pw(abs(cos(a * 3.5)), 0.55) - 0.55) * sin(PI * min(1, u * 1.06))) * (1 + 0.020 * sin(a * 2 + 1) + 0.014 * sin(a * 5 + u * 6)), tw: u => 1.5 * (1 - u) * (1 - u) });
        /* its crown: a withered calyx folded back, a curled stalk, a second whorl of young green */
        for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.25, d = [cos(a), sin(a), 0]; leaf(B, [d[0] * 0.10, d[1] * 0.10, 1.50 - 0.05 * (i % 2)], [d[0], d[1], 0.75], [-d[0] * 0.4, -d[1] * 0.4, 1], (lead ? 0.74 : 0.62) + 0.12 * sin(i * 2.7), 0.105, 945.2, { curl: -2.5 + 0.7 * sin(i * 1.9), cup: 0.5, side: 0.22 * sin(i * 3.1), f: u => (1 - u * 0.96) * min(1, 0.55 + u * 2.4), nu: 10 }); }
        curlie(B, [0, 0, 1.70], [-0.42, 0.10, 1], lead ? 0.30 : 0.56, 0.070, 0.9, 945.4, { up: [1, 0, 0], side: 0.05 });
        if (lead) { /* an elite's or a leader's: the pod has flowered, a star of petals round three moon stones */
          for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) { const a = (i + j * 0.5) / 6 * TAU + 0.1, d = [cos(a), sin(a), 0]; leaf(B, [d[0] * 0.07 - 0.02, d[1] * 0.07, 1.74 + 0.05 * j], [d[0], d[1], 0.55 + 0.75 * j], [-d[0], -d[1], 1], 0.74 - 0.18 * j, 0.215 - 0.05 * j, 945.3, { curl: 0.55 - 0.9 * (1 - j), cup: 0.30, nu: 9 }); }
          for (const [x, y, r1, m] of [[0.10, 0.0, 0.12, 953], [-0.08, 0.10, 0.105, 953.1], [-0.08, -0.10, 0.105, 953.2]]) B.ell([x - 0.02, y, 1.95], [r1, r1, r1], m, { seg: 12, rings: 8 }); }
        return B.done(); })();
      /* the thorn's collar and, on a leader, two lesser thorns on its shoulders */
      out.collar = (() => { const B = mk(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.52, y = cos(a), z = sin(a); leaf(B, [0.60, y * 0.10, 0.44 + z * 0.10], [0.80, y * 0.62, z * 0.62], [-0.5, y, z], 0.36 + 0.04 * sin(i * 2.3), 0.12, 945.1, { curl: 0.9, cup: 0.55, nu: 6 }); } return B.done(); })();
      const thorn = (B, p, d, L, w, m) => { const R = fr(d); const T = u => add(p, mv(R, [L * u, 0, 0.10 * L * u * u])); return B.surf((u, v) => { const c = T(min(1, u)), a = v * TAU, r1 = w * (Math.pow(1 - u, 0.72) * (1 - 0.30 * u) + 0.02) * (1 + 0.05 * sin(u * 40) * (1 - u)) * (1 + 0.10 * cos(a * 3) * (1 - u)); return add(c, mv(R, [0, cos(a) * r1, sin(a) * r1])); }, 14, 11, () => m || 941.2, { e: u => u, a: (u, v) => v, cv: true }); };
      out.thorn = (() => { const B = mk(); thorn(B, [0, 0, 0], [1, 0, 0.02], 1, 0.165); return B.done(); })();
      out.horns = lead ? (() => { const B = mk(); for (const s of [1, -1]) { thorn(B, [0.30, 0.52 * s, 0.98], [0.55, 0.75 * s, 0.75], 0.50, 0.105, 941); thorn(B, [-0.30, 0.52 * s, 0.80], [-0.5, 0.8 * s, 0.6], 0.38, 0.09, 941); } return B.done(); })() : null;
      out.eye = (() => { const B = mk(); B.ell([0.44, 0, 0.90], [0.30, 0.37, 0.34], 942.2, { seg: 14, rings: 9 }); eye(B, [0.50, 0, 0.90], [1, 0, 0.42], 0.315, 942, 10); return B.done(); })();
      /* a lid: a quarter of a shell over the eye, hinged at its side; u from its rim back */
      out.lid = (() => { const B = mk(), R = 0.375; B.surf((u, v) => { const y = (v * 2 - 1) * 0.985, c = Math.sqrt(1 - y * y), th = lerp(-0.06, 1.75, u), k = R * (1 + 0.055 * sin(PI * min(1, u * 7)) * (1 - y * y)); return [cos(th) * c * k, y * k * 1.03, sin(th) * c * k]; }, 10, 16, () => 940.1, { e: u => 0.35 + 0.3 * u, a: (u, v) => 0.1 + v * 0.1, x: u => 1 - min(1, u * 5) }); return B.done(); })();
      out.foot = (() => { const B = mk(); /* a triangular hoof: broad at the heel, a point ahead */ B.surf((u, v) => { const t = v * TAU, X = cos(t), Y = sin(t), zz = u, k = (1 - 0.42 * zz * zz), fwd = X > 0 ? 1 - abs(Y) : -0.42; const px = X > 0 ? 0.33 * Math.pow(X, 1.15) : 0.15 * X, py = 0.215 * Y * (X > 0 ? Math.pow(1 - X * 0.999, 0.42) : 1); return [px * k - 0.03 * zz, py * k, 0.17 * zz + (u > 0.99 ? 0.01 : 0)]; }, 4, 22, () => 941.1, { e: u => 1 - u * 0.7, a: (u, v) => v, cv: true }); B.ell([-0.03, 0, 0.15], [0.13, 0.12, 0.07], 940.2, { seg: 9, rings: 5 }); return B.done(); })();
      return out; },
    pose(A, B, o) { const L = [], act = A.act, u = A.u, g = u * TAU, lead = o.lead;
      let bz = 0.34 + 0.018 * sin(g), pt = 0.06, roll = 0, dx = 0, sz = 1, th = 1.02, col = 1, lid = 0.30, low = 0.20, glow = 0.05, mvx = 0, spread = 1, dead = 0, look = 0, thr = 0;
      if (act === 'walk') { mvx = 1; bz += 0.045 * abs(sin(g)); roll = 0.11 * sin(g); pt = 0.08 + 0.03 * sin(g * 2); }
      else if (act === 'hunch') { const k = ss(0, 0.45, u), tr = sin(u * 70) * 0.018 * ss(0.4, 0.95, u); sz = 1 - 0.27 * k; bz -= 0.13 * k; pt = lerp(0.06, -0.10, k) + tr; dx = -0.17 * k; th = lerp(1.02, 1.62, ss(0.15, 0.9, u)); lid = lerp(0.30, 0.66, k); low = lerp(0.20, 0.52, k); glow = 0.1 + 1.05 * u; spread = 1 + 0.17 * k; col = 1 + 0.35 * k; }
      else if (act === 'fire') { const k = 1 - ss(0, 0.45, u); sz = 1 + 0.17 * k; bz += 0.10 * k; pt = -0.30 * k + 0.06; dx = -0.16 * k; th = 1.02 * ss(0.35, 1, u) + 0.05; lid = 0.02 + 0.28 * (1 - k); low = 0.02 + 0.18 * (1 - k); glow = 0.6 * k; col = 1.65 - 0.65 * (1 - k); }
      else if (act === 'hit') { pt = -0.26; roll = 0.12; sz = 0.92; dx = -0.10; lid = 1.02; low = 0.85; spread = 1.1; }
      else if (act === 'daze') { sz = 0.86; bz -= 0.09; roll = 0.16 * sin(g); pt = 0.18; lid = 0.72; low = 0.30; spread = 1.22; }
      else if (act === 'fall') { const k = ss(0, 0.75, u); dead = k; pt = -1.25 * k; bz = lerp(0.34, 0.30, k) + 0.34 * sin(PI * min(1, u * 1.4)); dx = -0.35 * k; lid = lerp(0.05, 1.05, k); low = 0.9 * k; sz = 1 - 0.12 * k; th = 1.02 * (1 - 0.25 * k); }
      else { const bl = u > 0.60 && u < 0.90 ? 1 : 0; lid = bl ? 0.95 : 0.30; low = bl ? 0.55 : 0.20; sz = 1 + 0.018 * sin(g); }
      const Rb = mm(ry(pt), rx(roll)), sx = 1 / Math.sqrt(sz), S = [sx, sx, sz], o0 = [dx, 0, bz], at = p => add(o0, mv(Rb, [p[0] * S[0], p[1] * S[1], p[2] * S[2]])), pp = (n, ex) => P(n, o0, Rb, Object.assign({ sc: S, glow }, ex));
      L.push(pp('pod'), pp('collar', { sc: [S[0], S[1] * col, S[2]] })); if (lead) L.push(pp('horns')); L.push(pp('eye', { glow: 0.12 + glow }));
      { const c = at([0.50, 0, 0.90]); L.push(P('lid', c, mm(Rb, ry(-0.92 + lid * 0.98)), { glow, sc: [1, 1, 1] }), P('lid', c, mm(Rb, mm(ry(0.72 - low * 0.80), M3([1, 0, 0], [0, 1, 0], [0, 0, -1]))), { glow, sc: [1, 1, 1] })); }
      if (th > 0.06) L.push(P('thorn', at([0.58, 0, 0.44]), mm(Rb, ry(-0.06)), { sc: [th * (lead ? 1.12 : 1), 1, 1], glow: glow * 0.9 }));
      /* three legs of root: they turn out, bend at a knee and end in a triangle */
      for (let i = 0; i < 3; i++) { const a = [0.92, -0.92, PI][i], w = mvx ? gait(u + i / 3, 0.60) : act === 'daze' ? [0.2 * sin(g + i * 2), 0] : [0, 0], R1 = 0.94 * spread, hip = at([cos(a) * 0.36, sin(a) * 0.36, 0.20]); let f = [cos(a) * R1 + w[0] * 0.24 * mvx + dx * 0.25, sin(a) * R1, w[1] * 0.20 * mvx], tr = a;
        if (dead) { f = mix3(f, at([cos(a) * 0.86, sin(a) * 0.72, -0.42 + 0.10 * i]), dead); }
        const an = add(f, [-cos(a) * 0.05, -sin(a) * 0.05, 0.15]), kn = joint(hip, an, 0.46, 0.44, [cos(a) * 0.8, sin(a) * 0.8, 0.95]); limb(B, 1, [hip, mix3(hip, kn, 0.55), kn, mix3(kn, an, 0.55), an], [0.20, 0.155, 0.125, 0.105, 0.115], 940.2, { n: 10, seg: 9 }); L.push(P('foot', f, dead ? mm(rz(tr), ry(-0.9 * dead)) : mm(rz(tr), ry(w[1] * 0.5 * mvx)), { glow: 0 })); }
      const e1 = at([0.80, 0, 1.00]); return { parts: L, skinGlow: glow, halos: (lid > 0.9 ? [] : [[e1, 0.60, '#FFC45A', 0.14 + 0.42 * min(1, glow)]]).concat(lead ? [[at([0, 0, 2.0]), 0.95, '#FFD9E8', 0.30 + 0.25 * min(1, glow)]] : []) }; } };

  /* ======================= the milkcap grazer ======================= */
  const CAP = [[0.002, 0.80], [0.30, 0.775], [0.60, 0.68], [0.86, 0.50], [1.05, 0.26], [1.145, 0.02], [1.13, -0.085], [1.04, -0.10]], capW = a => 1 + 0.030 * sin(a * 3 + 0.8) + 0.022 * sin(a * 7 + 2) - 0.10 * Math.pow(max(0, cos(a - 2.35)), 40) - 0.07 * Math.pow(max(0, cos(a + 1.9)), 60), capAt = (r1, a) => { let lo = 0, hi = 0.86; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (spl(CAP, m)[0] < r1) lo = m; else hi = m; } return spl(CAP, lo)[1]; };
  DEF.milkcap = { foot: 0.58, r: 0.55,
    build(q, lead) { const out = {}, r = rng(97);
      out.cap = (() => { const B = mk();
        turned(B, CAP, 24, 60, 944, { wob: (a, u) => 1 + (capW(a) - 1) * u * u, lift: (a, u) => 0.030 * sin(a * 3 + 0.8) * u * u + 0.018 * sin(a * 9 + 1) * u * u * u, x: u => ss(0.84, 0.97, u) });
        /* the gills under it, drawn up to the neck */
        B.surf((u, v) => { const a = v * TAU, k = lerp(1.05, 0.26, u) * (1 + (capW(a) - 1) * (1 - u)); return [cos(a) * k, sin(a) * k, -0.095 + 0.20 * sin(u * PI * 0.62) + 0.030 * sin(a * 3 + 0.8) * (1 - u)]; }, 9, 64, () => 943.3, { e: u => 1 - u, a: (u, v) => v, cv: true });
        /* warts, each sunk into the skin, larger toward the crown */
        for (let i = 0; i < 26; i++) { const a = i * 2.399 + 0.4, k = 0.16 + 0.80 * Math.sqrt((i + 0.6) / 26), R1 = min(1.03, k * 1.06), z = capAt(R1, a), s = lerp(0.115, 0.050, k) * (0.75 + 0.5 * r()); inF(B, [cos(a) * R1, sin(a) * R1, z - s * 0.12], fr([cos(a) * k * 0.95, sin(a) * k * 0.95, 1.05 - 0.45 * k]), () => B.ell([0, 0, 0], [s * 0.60, s * 1.15, s], 944.1, { seg: 9, rings: 6 })); }
        /* a mossy scar with a family of small caps and ferns on its back */
        for (const [x, y, s, tl] of [[-0.52, 0.30, 0.15, 0.2], [-0.66, 0.12, 0.10, -0.3], [-0.40, 0.46, 0.085, 0.5]]) { const z = capAt(hyp(x, y), 0); limb(B, 1, [[x, y, z - 0.04], [x - 0.03, y + 0.02, z + s * 0.9], [x - 0.04 + tl * 0.06, y + 0.02, z + s * 1.7]], [s * 0.26, s * 0.20, s * 0.22], 943.5, { n: 5, seg: 7 }); inF(B, [x - 0.04 + tl * 0.06, y + 0.02, z + s * 1.55], mm(rx(tl * 0.5), ry(-0.25)), () => turned(B, [[0.002, s * 0.75], [s * 0.6, s * 0.58], [s * 1.02, s * 0.14], [s * 0.98, -0.02], [s * 0.4, 0.0]], 8, 14, 944.1)); }
        for (let i = 0; i < 9; i++) { const a = 2.75 + (i - 4) * 0.13 + 0.05 * sin(i * 3), k = 0.80 + 0.12 * sin(i * 1.7), z = capAt(k, a); leaf(B, [cos(a) * k, sin(a) * k, z - 0.02], [cos(a) * 0.8 + 0.3 * sin(i * 2), sin(a) * 0.8 + 0.3 * cos(i * 2.2), 0.9], [0, 0, 1], 0.26 + 0.07 * sin(i * 2.1), 0.045, 945, { curl: -1.1, nu: 6, nv: 2 }); }
        if (lead) { /* a leader's: a ring of thorns grown through the cap, and three unborn eggs hung from its rim */
          for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, k = 0.64, z = capAt(k, a); limb(B, 1, [[cos(a) * k, sin(a) * k, z - 0.05], [cos(a) * (k + 0.10), sin(a) * (k + 0.10), z + 0.20], [cos(a) * (k + 0.10), sin(a) * (k + 0.10), z + 0.44 + 0.08 * (i % 2)]], [0.095, 0.065, 0.008], 941, { n: 7, seg: 8 }); }
          B.ell([0, 0, 0.92], [0.17, 0.17, 0.17], 953, { seg: 14, rings: 9 }); for (const [a, m] of [[0.9, 953.1], [-0.9, 953.2]]) B.ell([cos(a) * 0.30, sin(a) * 0.30, 0.86], [0.11, 0.11, 0.11], m, { seg: 11, rings: 7 }); }
        return B.done(); })();
      out.skirt = (() => { const B = mk(); /* the torn veil round its neck */ B.surf((u, v) => { const a = v * TAU, tr = 0.55 + 0.45 * pw(sin(a * 9 + 1) * sin(a * 4), 1) , k = 0.36 + u * (0.20 + 0.08 * sin(a * 6)), zz = -u * (0.24 + 0.16 * tr); return [cos(a) * k, sin(a) * k, zz + 0.02 * sin(a * 18) * u]; }, 5, 72, () => 943.5, { e: u => u, a: (u, v) => v, cv: true }); return B.done(); })();
      const head = (shut, op) => { const B = mk(); /* its neck at the origin, x ahead: a long mild muzzle, broad soft lips */
        loft(B, 1, [[-0.10, 0, 0.06], [0.14, 0, 0.05], [0.36, 0, -0.02], [0.56, 0, -0.12], [0.68, 0, -0.17]], [[0.27, 0.24, 0.24], [0.285, 0.24, 0.25], [0.245, 0.20, 0.22], [0.225, 0.155, 0.17], [0.165, 0.10, 0.11]], 943.2, { n: 18, seg: 20 });
        for (const s of [1, -1]) { B.ell([0.655, 0.085 * s, -0.075], [0.034, 0.026, 0.024], 942.2, { seg: 8, rings: 5 }); const c = [0.24, 0.225 * s, 0.075], d = [0.42, s, 0.42]; B.ell(add(c, mul(nrm(d), -0.05)), [0.115, 0.10, 0.105], 942.2, { seg: 10, rings: 7 }); eye(B, c, d, 0.096, 942.1, 8); inF(B, c, fr(d), () => { const R1 = 0.112; B.surf((u, v) => { const y = (v * 2 - 1) * 0.98, cc = Math.sqrt(1 - y * y), th = lerp(shut ? -0.55 : 0.52, 1.9, u); return [cos(th) * cc * R1, y * R1, sin(th) * cc * R1]; }, 6, 10, () => 943, { e: u => 0.5, a: () => 0.45 }); });
          /* ears of bracket fungus */ inF(B, [0.02, 0.24 * s, 0.10], mm(rz(s * 1.15), rx(-0.25 * s)), () => B.surf((u, v) => { const a = lerp(-1.3, 1.3, v), k = u * 0.25 * (1 + 0.06 * sin(v * 16)); return [cos(a) * k, sin(a) * k * 0.8, 0.05 * sin(u * PI) - 0.10 * u * u]; }, 5, 12, () => 944, { e: u => u, a: (u, v) => v * 0.2, x: u => u })); }
        /* the under lip */ inF(B, [0.40, 0, -0.20], ry(op ? 0.42 : 0.10), () => loft(B, 1, [[0, 0, 0], [0.14, 0, -0.015], [0.26, 0, -0.005]], [[0.15, 0.05, 0.08], [0.16, 0.05, 0.075], [0.10, 0.035, 0.05]], 943.2, { n: 7, seg: 12 }));
        if (op) B.ell([0.52, 0, -0.205], [0.14, 0.11, 0.03], 954.1, { seg: 9, rings: 5 });
        for (let i = 0; i < 5; i++) { const y = (i - 2) * 0.055; limb(B, 1, [[0.36 + 0.04 * (i % 2), y, -0.27], [0.36, y * 1.2, -0.38], [0.31, y * 1.3, -0.46 - 0.04 * sin(i * 2)]], [0.026, 0.018, 0.004], 945, { n: 4, seg: 5 }); } return B.done(); };
      out.head = head(0, 0); out.headS = head(1, 1); out.headO = head(0, 1);
      out.foot = (() => { const B = mk(); for (const [a, k] of [[0, 1], [0.85, 0.9], [-0.85, 0.9]]) B.ell([cos(a) * 0.165, sin(a) * 0.165, 0.055], [0.085 * k, 0.075 * k, 0.065], 941.1, { seg: 9, rings: 6 }); B.ell([0, 0, 0.10], [0.205, 0.205, 0.115], 943.1, { seg: 14, rings: 7 }); return B.done(); })();
      return out; },
    pose(A, B, o) { const L = [], act = A.act, u = A.u, g = u * TAU, lead = o.lead;
      let bz = 0.02 + 0.014 * sin(g), pt = 0, roll = 0, dx = 0, cap = -0.20, cz = 0, cx = 0, hd = 0.10 + 0.05 * sin(g), hy = 0, hz = 0, hdx = 0, face = 'head', glow = 0.05, mvx = 0, mv2 = 1, flip = 0, legs = 1, kick = 0, csq = 1, sw = 0, dead = 0, z0 = 0;
      if (act === 'walk') { mvx = 1; bz += 0.030 * abs(sin(g)); roll = 0.045 * sin(g); cap = -0.18 + 0.03 * sin(g * 2 + 1); sw = 0.05 * sin(g - 0.7); hd = 0.14 + 0.07 * sin(g * 2); }
      else if (act === 'guard') { mvx = 1; bz += 0.022 * abs(sin(g)) - 0.05; roll = 0.03 * sin(g); cap = 0.60 + 0.025 * sin(g * 2); cx = 0.20; cz = -0.06; hd = 0.32; hz = -0.10; hdx = -0.10; }
      else if (act === 'paw') { const k = ss(0, 0.35, u); bz -= 0.07 * k; pt = 0.05 * k; cap = lerp(-0.2, 0.74, k) + 0.03 * sin(u * 55) * k; cx = 0.20 * k; cz = -0.07 * k; dx = -0.20 * k; hd = 0.35 * k; hz = -0.10 * k; hdx = -0.10 * k; glow = 0.75 * u; kick = 1; }
      else if (act === 'charge') { mvx = 1; mv2 = 1.7; bz += 0.10 * abs(sin(g)) - 0.02; pt = 0.10 + 0.06 * sin(g); cap = 0.86; cx = 0.26; cz = -0.08; hd = 0.45; hz = -0.12; hdx = -0.10; glow = 0.6; }
      else if (act === 'butt') { const k = u < 0.5 ? 1 : 0.35; dx = 0.20 * k; pt = 0.12 * k; cap = 0.46 * k - 0.1; cx = 0.20 * k; hd = -0.05; face = 'headO'; }
      else if (act === 'hit') { pt = -0.10; dx = -0.09; cap = -0.42; cz = 0.06; csq = 1.04; face = 'headS'; hd = -0.18; roll = 0.06; }
      else if (act === 'tumble') { flip = ss(0, 1, u) * PI; z0 = 0.55 * sin(PI * min(1, u * 1.05)) ; cap = lerp(0.8, 0.0, u); face = 'headO'; dx = 0.15 * (1 - u); glow = 0.3 * u; legs = 0.6; }
      else if (act === 'lie') { flip = PI + 0.10 * sin(g); cap = 0.05 * sin(g + 1); face = sin(g) > 0.2 ? 'headS' : 'headO'; hy = 0.12 * sin(g * 2); glow = 0.62 + 0.30 * sin(g * 2); legs = 0; roll = 0.09 * sin(g); }
      else if (act === 'daze') { bz -= 0.10; roll = 0.06 * sin(g); cap = 0.16 + 0.04 * sin(g); hd = 0.34; hy = 0.15 * sin(g); face = 'headS'; }
      else if (act === 'fall') { const k = ss(0, 0.8, u); dead = k; bz -= 0.34 * k; roll = 0.12 * k; cap = lerp(-0.4, 0.34, k); cx = 0.10 * k; cz = -0.05 * k; csq = 1 - 0.10 * k; hd = 0.45 * k; hz = 0.10 * k; face = 'headS'; }
      else { hd = 0.16 + 0.10 * sin(g); hy = 0.05 * sin(g + 1); }
      const Rb = mm(ry(pt), rx(roll + flip)), lifted = flip ? lerp(0, 1.86, 0.5 - 0.5 * cos(min(PI, flip))) + z0 : 0, o0 = [dx, 0, bz + lifted], at = p => add(o0, mv(Rb, p));
      /* the barrel of its body, slung under the cap: broad, low, a little belly */
      const br = 1 + 0.012 * sin(g); loft(B, 1, [[-0.96, 0, 0.50], [-0.70, 0, 0.62], [-0.28, 0, 0.66], [0.20, 0, 0.64], [0.56, 0, 0.60]].map(at), [[0.24, 0.20, 0.20], [0.44, 0.34, 0.34], [0.535 * br, 0.38, 0.42 * br], [0.50 * br, 0.36, 0.40 * br], [0.34, 0.28, 0.28]], 943, { n: 22, seg: 26, up: mv(Rb, [0, 0, 1]) });
      if (flip > 2) { B.surf((p, q2) => { const a = q2 * TAU, k = p; return at([-0.12 + cos(a) * 0.50 * k, sin(a) * 0.36 * k, 0.285 - 0.045 * (1 - k * k) - 0.0]); }, 5, 24, () => 943.4, { e: p => p, a: (p, q2) => q2, cv: true }); }
      /* the neck of the mushroom: a short thick stalk up into the gills */
      loft(B, 1, [at([0.02, 0, 0.80]), at([0.04 + cx * 0.5, 0, 0.98]), at([0.05 + cx, 0, 1.16 + cz])], [[0.36, 0.34, 0.34], [0.31, 0.30, 0.30], [0.34, 0.33, 0.33]], 943.4, { n: 8, seg: 20, up: mv(Rb, [1, 0, 0]) });
      const Rc = mm(Rb, mm(ry(cap), rx(sw))), oc = at([0.05 + cx, 0, 1.13 + cz]); L.push(P('cap', oc, Rc, { sc: [1 / Math.sqrt(csq), 1 / Math.sqrt(csq), csq], glow, f2: act === 'fall' ? dead * 0.5 : 0 }), P('skirt', at([0.04 + cx * 0.8, 0, 1.10 + cz]), Rc, { glow: 0 }));
      { const Rh = mm(Rb, mm(rz(hy), ry(hd))), oh = at([0.58 + hdx, 0, 0.62 + hz]); L.push(P(face, oh, Rh, { glow: glow * 0.7 })); }
      /* a tail of threads */
      for (let i = 0; i < 3; i++) { const s = i - 1; limb(B, 1, [at([-0.92, s * 0.05, 0.56]), at([-1.12, s * 0.10 + 0.05 * sin(g + i), 0.48]), at([-1.22, s * 0.15 + 0.09 * sin(g + i + 0.6), flip ? 0.52 : 0.26])], [0.050, 0.034, 0.012], 945, { n: 6, seg: 5 }); }
      /* four pillars of legs */
      for (let i = 0; i < 4; i++) { const s = i < 2 ? 1 : -1, f2 = i % 2 === 0, w = mvx ? gait(u + (i === 0 || i === 3 ? 0 : 0.5), mv2 > 1 ? 0.45 : 0.62) : [0, 0], hx = f2 ? 0.36 : -0.56, hip = at([hx, 0.36 * s, 0.46]); let f = [hx + (f2 ? 0.08 : -0.06) + w[0] * 0.20 * mv2 + dx * 0.3, 0.52 * s, w[1] * 0.17 * mv2], up = 0;
        if (kick && i === 0) { const k = abs(sin(u * 11)); f = add(f, [0.16 - 0.34 * k, 0, 0.16 * (1 - k)]); }
        if (flip > 0.4) { const kk = min(1, flip / 2), wv = sin(g + i * 1.9), p1 = at([hx + (f2 ? 0.20 : -0.20) + 0.12 * wv, 0.60 * s, -0.16 + 0.06 * sin(g * 2 + i)]); f = mix3(f, p1, kk); up = kk; }
        if (dead) f = add(f, [(f2 ? 0.22 : -0.20) * dead, 0.16 * s * dead, 0]);
        const Rf = up > 0.5 ? mm(Rb, ry(0.4 * sin(g + i))) : I3, an = add(f, mv(Rf, [0, 0, 0.13])), kn = add(mix3(hip, an, 0.55), up > 0.5 ? mv(Rb, [f2 ? 0.10 : -0.08, 0.08 * s, 0]) : [f2 ? 0.05 : -0.05, 0.07 * s, 0]); limb(B, 1, [hip, mix3(hip, kn, 0.5), kn, an], [0.25, 0.225, 0.185, 0.195], 943.1, { n: 9, seg: 12 }); L.push(P('foot', f, Rf, { glow: 0 })); }
      return { parts: L, skinGlow: glow, halos: flip > 2 ? [[at([-0.1, 0, 0.20]), 1.05, '#FF8FA0', 0.30 + 0.28 * glow]] : lead ? [[at([0, 0, 2.05]), 1.1, '#FFE9C8', 0.26 + 0.25 * min(1, glow)]] : [] }; } };

  /* ======================= the star pollen moth ======================= */
  DEF.moth = { foot: 0.86, r: 0.32,
    build(q, lead) { const out = {};
      /* one wing of a pair, its root at the origin, y out along it; the triangle: a long front edge, a corner behind, a scalloped rim. bend: how it bows */
      const wing = (hind, bend) => { const B = mk(); const A0 = hind ? [0.10, 0.02] : [0.26, 0.02], C0 = hind ? [-0.26, 0.02] : [-0.24, 0.02], A1 = hind ? [-0.30, 1.22] : [1.10, 2.10], C1 = hind ? [-1.28, 0.62] : [-0.86, 1.46];
        B.surf((u, v) => { const sc = 1 + (hind ? 0.10 : 0.055) * abs(sin(v * PI * 6)) * ss(0.7, 1, u) - 0.02, uu = u * sc, f = [lerp(A0[0], A1[0], uu) + 0.22 * sin(PI * u) * (hind ? 0.3 : 1), lerp(A0[1], A1[1], Math.pow(uu, 0.94))], k = [lerp(C0[0], C1[0], uu), lerp(C0[1], C1[1], uu)], bow = sin(PI * v) * (hind ? 0.16 : 0.20) * u; let x = lerp(f[0], k[0], v), y = lerp(f[1], k[1], v) + bow; if (hind) { const t = Math.pow(max(0, 1 - abs(v - 0.72) * 4.2), 1.6) * ss(0.6, 1, u); x -= 0.62 * t; y += 0.05 * t; } return [x, y, bend * u * u + 0.05 * sin(v * PI * 3) * u + 0.035 * sin(v * 26) * u * u]; }, 18, 30, () => hind ? 946.1 : 946, { e: u => u, a: (u, v) => v, x: u => u });
        return B.done(); };
      out.foreU = wing(0, 0.30); out.fore = wing(0, 0.0); out.foreD = wing(0, -0.34); out.hind = wing(1, 0.05);
      out.body = (() => { const B = mk(), r = rng(57); /* the dark diamond: thorax and head in one coat of tufts */
        B.ell([0.0, 0, 0], [0.40, 0.29, 0.27], 947, { seg: 14, rings: 8 }); B.ell([0.40, 0, 0.02], [0.20, 0.19, 0.17], 947, { seg: 12, rings: 7 });
        for (let i = 0; i < 74; i++) { const t = r() * TAU, z = -0.35 + 1.35 * r(), c = Math.sqrt(max(0, 1 - min(1, z) * min(1, z))), d = nrm([cos(t) * c, sin(t) * c, z]), p = [d[0] * 0.36, d[1] * 0.26, d[2] * 0.23]; lock(B, 1, p, [d[0] * 0.5 - 0.75, d[1] * 0.55, d[2] * 0.35 + 0.05], d, 0.24 + 0.10 * r(), 0.055, 947, { curl: -0.1 }); }
        /* a cream ruff between its head and its wings */
        for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, d = [0.55 + 0.2 * r(), cos(a), sin(a) + 0.25]; lock(B, 1, [0.24, cos(a) * 0.17, sin(a) * 0.15 + 0.02], d, [-1, cos(a), sin(a)], 0.20 + 0.06 * r(), 0.055, 947.1, { curl: 0.5 }); }
        for (const s of [1, -1]) { eye(B, [0.50, 0.125 * s, 0.075], [0.6, 0.85 * s, 0.55], 0.095, 942, 8);
          /* feelers like combs, swept out */ const pts = [[0.52, 0.07 * s, 0.13], [0.78, 0.20 * s, 0.30], [0.96, 0.46 * s, 0.36], [0.98, 0.78 * s, 0.30]]; limb(B, 1, pts, [0.026, 0.020, 0.014, 0.006], 947.2, { n: 9, seg: 5 }); for (let i = 1; i < 12; i++) { const t = i / 12, p = spl(pts, t), dd = nrm(sub(spl(pts, min(1, t + 0.05)), spl(pts, t - 0.05))), sd = nrm(crs([0, 0, 1], dd)); for (const z of [1, -1]) lock(B, 1, p, add(mul(sd, z), mul(dd, 0.75)), [0, 0, 1], 0.24 * sin(PI * (0.12 + 0.80 * t)), 0.022, 947.2, { nu: 3, curl: 0.1 }); } }
        if (lead) { for (const [y, r1, m] of [[0, 0.085, 953], [0.13, 0.062, 953.1], [-0.13, 0.062, 953.2]]) B.ell([0.36 - abs(y) * 0.6, y, 0.26 - abs(y) * 0.3], [r1, r1, r1], m, { seg: 10, rings: 7 }); for (let i = 0; i < 16; i++) { const a = (i / 15 - 0.5) * 3.4; lock(B, 1, [-0.10 - 0.10 * cos(a), sin(a) * 0.24, 0.16], [-0.6 * cos(a) - 0.2, sin(a), 0.95], [1, 0, 0.3], 0.42, 0.07, 947.1, { curl: -0.3 }); } }
        return B.done(); })();
      out.lamp = (() => { const B = mk(); /* the abdomen, its root at the origin, hanging back: seven rings of light */ loft(B, 1, [[0.02, 0, 0], [-0.24, 0, -0.03], [-0.52, 0, -0.12], [-0.80, 0, -0.27], [-0.96, 0, -0.42]], [[0.15, 0.14, 0.14], [0.235, 0.21, 0.22], [0.25, 0.22, 0.24], [0.175, 0.155, 0.17], [0.05, 0.045, 0.05]], 948, { n: 30, seg: 18 }); for (let i = 0; i < 7; i++) lock(B, 1, [-0.92, (i - 3) * 0.022, -0.40], [-0.75, (i - 3) * 0.20, -0.42], [0, 0, 1], 0.20, 0.03, 947.1, {}); return B.done(); })();
      return out; },
    pose(A, B, o) { const L = [], act = A.act, u = A.u, g = u * TAU, lead = o.lead; let z0 = 1.42, fl = [0.62, 0.02, -0.42][min(2, Math.floor(u * 3))], pt = 0.02, roll = 0, glow = 0.20, ab = 0, tongue = 0, dead = 0, legs = 1;
      z0 -= fl * 0.09;
      if (act === 'sip') { pt = 0.20; glow = 0.55 + 0.22 * (1 - u); ab = 0.35; tongue = 1; fl = [0.52, 0.12, -0.24][min(2, Math.floor(u * 3))]; }
      else if (act === 'hit') { fl = 1.02; pt = -0.36; roll = 0.24; glow = 0.05; z0 = 1.55; }
      else if (act === 'daze') { fl = -0.52 - 0.12 * sin(g); pt = 0.24; roll = 0.16 * sin(g); glow = 0.05; z0 = 0.62; }
      else if (act === 'fall') { const k = ss(0, 0.85, u); dead = k; fl = lerp(1.0, -0.16, k); roll = 0.9 * sin(u * 5) * (1 - k); pt = -0.2 + 0.25 * k; z0 = lerp(1.4, 0.26, k); glow = 0.5 * (1 - k); ab = 0.2; }
      const Rb = mm(ry(pt), rx(roll)), o0 = [0, 0, z0], at = p => add(o0, mv(Rb, p)); L.push(P('body', o0, Rb, { glow }));
      L.push(P('lamp', at([-0.28, 0, -0.03]), mm(Rb, ry(0.10 + ab)), { glow: glow + 0.12, s: 1 + 0.10 * glow }));
      const w = fl > 0.4 ? 'foreU' : fl < -0.1 ? 'foreD' : 'fore', sc = lead ? 1.10 : 1; for (const s of [1, -1]) { const mir = s < 0 ? M3([1, 0, 0], [0, -1, 0], [0, 0, 1]) : I3; L.push(P(w, at([0.10, 0.17 * s, 0.10]), mm(Rb, mm(rx(fl * s), mir)), { glow, s: sc }), P('hind', at([-0.10, 0.15 * s, 0.03]), mm(Rb, mm(rx((fl * 0.72 - 0.05) * s), mir)), { glow, s: sc * (lead ? 1.12 : 1) })); }
      for (let i = 0; i < 6; i++) { const s = i < 3 ? 1 : -1, j = i % 3, fx = [0.36, 0.10, -0.14][j], r1 = act === 'sip' && j === 0 ? 1 : 0, h = at([fx * 0.7, 0.12 * s, -0.16]), k1 = at([fx + 0.12 + 0.14 * r1, 0.30 * s, -0.20 + 0.10 * r1]), f = dead > 0.6 ? at([fx + 0.05, 0.10 * s, 0.10]) : at([fx + 0.10 + 0.34 * r1, (0.24 - 0.10 * r1) * s, -0.52 + 0.24 * r1 + 0.04 * sin(g + i)]); limb(B, 1, [h, k1, f], [0.034, 0.026, 0.010], 947.3, { n: 6, seg: 5 }); }
      const tip = tongue ? at([1.06, 0, -0.20]) : at([0.66, 0, -0.16]); limb(B, 1, tongue ? [at([0.56, 0, -0.06]), at([0.80, 0, -0.08]), tip] : [at([0.56, 0, -0.06]), at([0.70, 0, -0.13]), at([0.62, 0, -0.22]), at([0.57, 0, -0.16])], [0.024, 0.018, 0.012], 948.2, { n: 7, seg: 5 });
      return { parts: L, skinGlow: glow, tip, halos: [[at([-0.78, 0, -0.18]), 1.25 + 0.7 * glow, '#FFD36B', dead ? 0.4 * (1 - dead) : 0.42 + 0.35 * min(1, glow)]] }; } };

  /* ======================= the unborn egg ======================= */
  const EGG = [[0.002, 2.02], [0.24, 1.96], [0.46, 1.77], [0.64, 1.45], [0.735, 1.08], [0.72, 0.72], [0.58, 0.38], [0.34, 0.16], [0.06, 0.08]], HEARTE = [0, 0, 1.0];
  DEF.egg = { foot: 0.60, r: 0.40, one: 1,
    build() { const out = {};
      out.shell = (() => { const B = mk(); turned(B, EGG, 28, 44, 949, { wob: (a, u) => 1 + 0.012 * sin(a * 2 + 1) }); return B.done(); })();
      /* broken open: the crown gone along a jagged line, light inside; the lost crown a part of its own */
      const jag = v => 0.300 + 0.050 * sin(v * TAU * 5 + 1) + 0.045 * (abs(((v * 11) % 1) - 0.5) * 2 - 0.5) + 0.05 * sin(v * TAU * 2 + 2.6);
      out.cup = (() => { const B = mk(); B.surf((u, v) => { const t = lerp(jag(v), 1, u), q = spl(EGG, t), a = v * TAU; return [cos(a) * q[0], sin(a) * q[0], q[1]]; }, 20, 66, () => 949, { e: (u, v) => u, a: (u, v) => v, cv: true }); B.surf((u, v) => { const t = lerp(jag(v), 0.72, u), q = spl(EGG, t), a = v * TAU, k = 0.945; return [cos(a) * q[0] * k, sin(a) * q[0] * k, q[1] + 0.012]; }, 8, 66, () => 949.1, { e: u => u, a: (u, v) => v, cv: true }); B.surf((u, v) => { const q = spl(EGG, jag(v)), a = v * TAU, k = lerp(1, 0.945, u); return [cos(a) * q[0] * k, sin(a) * q[0] * k, q[1] + 0.012 * u]; }, 1, 66, () => 949.5, { e: u => u, a: (u, v) => v, cv: true }); return B.done(); })();
      out.crown = (() => { const B = mk(); for (const [k, m] of [[1, 949.5], [0.945, 949.1]]) B.surf((u, v) => { const t = u * jag(v), q = spl(EGG, t), a = v * TAU; return [cos(a) * q[0] * k, sin(a) * q[0] * k, q[1] * (k === 1 ? 1 : 0.995) - 1.6]; }, 9, 66, () => m, { e: u => u, a: (u, v) => v, cv: true }); return B.done(); })();
      /* four plum plates that hold it, and roots down into the loam */
      const plate = (B, a, op) => { const d = [cos(a), sin(a)]; B.surf((u, v) => { const t = v * 2 - 1, w = 0.80 * Math.pow(sin(PI * Math.pow(cl(u * 0.90 + 0.10, 0.001, 0.999), 0.62)), 0.75) * (1 - 0.15 * u), aa = a + t * w * 0.88, q = spl(EGG, cl(1 - u * (0.70 - op * 0.10), 0, 1)), k = 1.075 + 0.05 * (1 - abs(t)) + op * u * u * 0.60 + 0.05 * ss(0.85, 1, u); return [cos(aa) * (q[0] * k + 0.03), sin(aa) * (q[0] * k + 0.03), max(0.01, q[1] - 0.05 - op * u * u * 0.25)]; }, 13, 12, () => 949.2, { e: u => u, a: (u, v) => v }); };
      const plates = op => { const B = mk(); for (let i = 0; i < 4; i++) plate(B, i * PI / 2 + 0.55, op + 0.05 * sin(i * 2.2)); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.2, c = cos(a), s = sin(a), L = 0.95 + 0.22 * sin(i * 2.7); limb(B, 1, [[c * 0.30, s * 0.30, 0.22], [c * 0.62, s * 0.62, 0.14], [c * L - s * 0.10, s * L + c * 0.10, 0.05], [c * (L + 0.22) - s * 0.05, s * (L + 0.22), -0.05]], [0.095, 0.080, 0.050, 0.012], 949.4, { n: 9, seg: 7 }); } return B.done(); };
      out.plates = plates(0); out.platesO = plates(0.55);
      out.eye = (() => { const B = mk(); B.ell([0, 0, 0], [0.30, 0.30, 0.28], 949.3, { seg: 14, rings: 9 }); eye(B, [0, 0.10, 0.04], [0, 1, 0.62], 0.215, 942, 9); return B.done(); })();
      return out; },
    pose(A, B, o) { const L = [], act = A.act, u = A.u, g = u * TAU; const lv = act === 'calm1' ? 1 : act === 'calm2' ? 2 : 0; let cr = [0, 0.34, 0.66][lv], glow = 0.22 + [0.08, 0.14, 0.22][lv] * sin(g) + 0.12 * lv, tn = 0.35 * sin(g) + 0.5 * lv, rl = 0, pl = 'plates', sh = 'shell', eyeUp = -1, sc = 1 + 0.008 * sin(g), crown = null, ry1 = 0;
      if (act === 'quake') { cr = 0.72 + 0.28 * u; rl = 0.13 * sin(u * 44) * (0.45 + 0.55 * u); ry1 = 0.07 * cos(u * 37); glow = 0.55 + 0.65 * u; tn = 1.4 * sin(u * 23); if (u > 0.52) { sh = 'cup'; const k = ss(0.52, 1, u); crown = [k, 0]; eyeUp = lerp(1.02, 1.50, k); pl = 'platesO'; } }
      else if (act === 'hit') { rl = 0.14; cr = 0.4; glow = 0.5; tn = -0.8; }
      else if (act === 'fall') { const k = ss(0, 0.6, u); sh = 'cup'; pl = 'platesO'; cr = 1; glow = 0.75 * (1 - ss(0.2, 1, u)); rl = 0.42 * k; crown = [1, k]; }
      const Rb = mm(rx(rl), ry(ry1)), o0 = [0, 0, 0.0], at = p => add(o0, mv(Rb, p)); L.push(P(pl, [0, 0, 0], I3, { glow: 0 }), P(sh, at([0, 0, 0.03]), Rb, { glow, f2: cr, f1: [0, 0, 1.0, tn], sc: [sc, sc, 1] }));
      if (eyeUp > 0) L.push(P('eye', at([0, 0.02, eyeUp]), Rb, { glow: 0.8 }));
      if (crown) { const [k, f] = crown; L.push(P('crown', f ? [0.72 + 0.35 * f, -0.30, 0.42 * (1 - f) + 0.30] : at([0.05 + 0.14 * k, -0.16 * k, 1.60 + 0.20 * k]), f ? mm(ry(1.5 + 0.8 * f), rx(0.5)) : mm(Rb, mm(ry(0.35 * k), rx(-0.50 * k))), { glow: glow * 0.5 })); }
      if (act === 'fall') { const k = ss(0.1, 0.8, u); B.surf((v, w) => { const a = w * TAU, q = v * (0.55 + 0.55 * k) * (1 + 0.16 * sin(a * 5) + 0.10 * sin(a * 3 + 1)); return [cos(a) * q, 0.62 + sin(a) * q * 0.8, 0.03 + 0.06 * (1 - v * v) * k]; }, 5, 30, () => 948, { e: () => 0.05, a: (v, w) => w, cv: true }); }
      return { parts: L, skinGlow: glow * 0.6, halos: [[at([0, 0.2, 1.05]), 1.25 + 0.5 * glow, '#FFC96B', 0.20 + 0.40 * min(1.1, glow)]] }; } };

  /* ======================= the march's seedling: a crowd of tiny pictures ======================= */
  /* v 0 two leaves, 1 a bud, 2 one leaf bent over its brow, 3 a curl; it faces x; the walk is a hop from foot to foot */
  DEF.sprout = { foot: 0, r: 0.30,
    build(q, v) { const out = {}; out.body = (() => { const B = mk(); turned(B, [[0.002, 1.62], [0.16, 1.57], [0.36, 1.40], [0.60, 1.10], [0.745, 0.72], [0.70, 0.38], [0.48, 0.14], [0.02, 0.06]], 16, 26, 950); const at = (y, z) => { const zz = [1.62, 1.57, 1.40, 1.10, 0.72, 0.38, 0.14], rr = [0, 0.16, 0.36, 0.60, 0.745, 0.70, 0.48]; let R1 = 0.7; for (let i = 0; i < 6; i++) if (z <= zz[i] && z >= zz[i + 1]) R1 = lerp(rr[i], rr[i + 1], (zz[i] - z) / (zz[i] - zz[i + 1])); return Math.sqrt(max(0.01, R1 * R1 - y * y)); };
        for (const s of [1, -1]) { const y = 0.27 * s, z = 0.88; inF(B, [at(y, z) - 0.015, y, z], fr([1, y * 1.2, 0.25]), () => B.ell([0, 0, 0], [0.07, 0.112, 0.155], 950.3, { seg: 10, rings: 8 })); const y2 = 0.44 * s; inF(B, [at(y2, 0.64) - 0.012, y2, 0.64], fr([1, y2 * 1.5, 0]), () => B.ell([0, 0, 0], [0.03, 0.105, 0.065], 950.2, { seg: 8, rings: 5 })); }
        inF(B, [at(0, 0.64) + 0.0, 0, 0.64], fr([1, 0, 0]), () => { const pts = []; for (let i = 0; i <= 6; i++) { const t = (i / 6 - 0.5) * 2; pts.push([0.0, t * 0.085, 0.040 * t * t]); } limb(B, 1, pts, [0.016, 0.024, 0.016], 950.4, { n: 6, seg: 5 }); }); return B.done(); })();
      out.top = (() => { const B = mk(); limb(B, 1, [[0, 0, -0.04], [0.02, 0, 0.16], [0, 0, 0.30]], [0.060, 0.046, 0.044], 945.5, { n: 5, seg: 7 }); const lf = (s, up, L, w, c) => leaf(B, [0, 0.01 * s, 0.27], [0.10, s, up], [0, -s * 0.4, 1], L, w, 945.5, { curl: c, cup: 0.40, nu: 8 });
        if (v === 2) { leaf(B, [0, 0, 0.26], [0.9, 0.35, 0.7], [0, 0, 1], 0.86, 0.27, 945.5, { curl: -1.6, cup: 0.3 }); lf(-1, 0.75, 0.52, 0.19, -0.7); } else { lf(1, 0.62, 0.74, 0.25, -0.95); lf(-1, 0.72, 0.68, 0.24, -0.80); }
        if (v === 1) { B.ell([0, 0, 0.44], [0.115, 0.115, 0.165], 950.5, { seg: 10, rings: 7 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; leaf(B, [cos(a) * 0.06, sin(a) * 0.06, 0.30], [cos(a) * 0.45, sin(a) * 0.45, 1], [-cos(a), -sin(a), 0.4], 0.22, 0.07, 945.5, { curl: 0.5, nu: 4, nv: 2 }); } } if (v === 3) curlie(B, [0, 0, 0.26], [-0.2, 0.1, 1], 0.44, 0.040, 1.0, 945.5, { up: [1, 0, 0] }); return B.done(); })();
      out.foot = (() => { const B = mk(); B.ell([0.10, 0, 0.11], [0.29, 0.20, 0.13], 950.1, { seg: 10, rings: 6 }); return B.done(); })(); return out; },
    pose(A, B, o) { const L = [], u = A.u, g = u * TAU, hop = abs(sin(g)), sd = sin(g), leap = A.act === 'leap' ? 1 : 0, bz = 0.15 + 0.15 * hop + 0.05 * leap, sz = leap ? 1.12 : 0.95 + 0.10 * hop, roll = 0.13 * sd * (1 - leap), pt = leap ? 0.30 : 0.04, Rb = mm(ry(pt), rx(roll)), o0 = [0, 0, bz], at = p => add(o0, mv(Rb, [p[0], p[1], p[2] * sz]));
      L.push(P('body', o0, Rb, { sc: [1 / Math.sqrt(sz), 1 / Math.sqrt(sz), sz] }), P('top', at([0, 0, 1.58]), mm(Rb, mm(rx(-roll * 1.8), ry(-0.10 - 0.35 * leap))), {})); for (const s of [1, -1]) L.push(P('foot', leap ? at([-0.10, 0.28 * s, -0.10]) : [0.16 * sd * s, 0.34 * s, 0.20 * max(0, sd * s)], leap ? mm(Rb, ry(0.7)) : ry(-0.3 * max(0, sd * s)), {}));
      B.ell([0, 0, bz + 0.6], [0.2, 0.2, 0.2], 950, { seg: 6, rings: 4 }); return { parts: L, skinGlow: 0, halos: [] }; } };

  /* ======================= one picture ======================= */
  const PARTS = {}, ST = { solved: 0, ms: 0, tris: 0 }, now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const parts = (id, lead, q) => { const k = id + '|' + (lead || 0) + '|' + q; if (!PARTS[k]) { det(q); PARTS[k] = DEF[id].build(q, lead); } return PARTS[k]; };
  /* the posed creature as items for the kit: r its radius in tiles, head where it faces; the origin is the ground under it */
  function solve(id, act, u, r, head, o) { o = o || {}; const t0 = now(), D = DEF[id], q = o.q || 1, PT = parts(id, o.lead, q); det(q); const B = mk(), Q = D.pose({ act, u }, B, { lead: o.lead, coat: o.coat }), Rh = rz(D.one ? 0 : head), k = r * BIG[id], items = [];
    const put = (g, it) => { const R = it.R, X = mv(Rh, R.x), Y = mv(Rh, R.y), Z = mv(Rh, R.z), T = mv(Rh, it.o), c = it.sc || [1, 1, 1], s = it.s || 1, a = s * k * c[0], b = s * k * c[1], e = s * k * c[2], f1 = it.f1; items.push({ g, m: new Float32Array([X[0] * a, X[1] * a, X[2] * a, 0, Y[0] * b, Y[1] * b, Y[2] * b, 0, Z[0] * e, Z[1] * e, Z[2] * e, 0, T[0] * k, T[1] * k, T[2] * k, 1]), f: [it.glow || 0, o.coat || 0, it.f2 || 0, 0, f1 ? f1[0] : 0, f1 ? f1[1] : 0, f1 ? f1[2] : 0, f1 ? f1[3] || 0 : 0] }); };
    const skin = B.done(); if (skin.tris) put(skin, { R: I3, o: [0, 0, 0], glow: Q.skinGlow }); for (const it of Q.parts) if (PT[it.part]) put(PT[it.part], it);
    ST.solved++; ST.ms += now() - t0; ST.tris = items.reduce((n, i) => n + i.g.tris, 0); const flat = p => { const w = mv(Rh, p); return [w[0] * k, (w[1] * 0.7193 - w[2] * 0.6947) * k]; };
    return { items, tip: Q.tip ? flat(Q.tip) : null, halos: (Q.halos || []).filter(h => h[3] > 0.02).map(([p, R, col, a]) => { const w = flat(p); return [w[0], w[1], R * k * 1.2, col, a]; }) }; }
  return { DEF, BIG, solve, parts, PARTS, ST, eye, turned, leaf, curlie, pw, P, CAP, capW, close() { for (const k in PARTS) delete PARTS[k]; } };
})();
if (typeof window !== 'undefined') window.GAR_MONS_GL = GAR_MONS_GL;
