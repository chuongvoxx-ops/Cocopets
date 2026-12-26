/* ---------- What lies and flies about after a fight: coins, health, mana, food, gems, ore (DROPS; vNEXT) ----------
   The user, after v650: the drops were flat ovals with a thick line in rooms that are modelled to the last chip. PICTURE only: what drops, how much of it, how near one must be and how it flies is 20b's as ever.
   HOW   one sheet, 640 x 384 (0.98 MB), made once behind the loading screen: every thing is modelled in its own small shader (4150, 4151: true solids, true reflections, glass one can look into), then it is a plain
         picture for the whole visit. In play a drop is one small drawImage, and one more for its shadow and the gleam it throws on the floor. No gradient, no path, no blend mode, no WebGL copy.
   READ  at phone size by SHAPE first, then colour: coin = a disc that turns (8 steps, a paw struck in it, a star of light once in three turns); health = a rosy HEART of glass; mana = a blue DROP of glass; food = the very
         thing, as its icon in the pantry shows it; gem = a cut stone, its own cut each; ore = a rock with its vein.
     DROPS.draw(c, p, X, YF, Y, T, t) -> true when it has painted p (X, YF its spot on the floor, Y with its height)      .jobs()  .tick()  .stats       window.__DROPS = 0: the old look ---------- */
var DROPS = (() => {
  if (typeof AF_ART === 'undefined' || typeof document === 'undefined') return null;
  const A = AF_ART, W1 = typeof window !== 'undefined' ? window : {}, TAU = Math.PI * 2;
  if (!A.RANGES.some(r => r[2] === 'drops')) A.RANGES.push([4150, 4159, 'drops']);
  /* 4150 shared: the solids (dMap: the distance and what it is made of), the light about them.  f0 = [which thing, how far it has turned, its light's moment, sides of the cut]   f1 = its colour */
  A.mat(4150, { n: 'shared: the solids of the drops', g: `}
float dI,dN,dT;vec3 dC;
void zO2(inout S s,vec3 L,float al){s.a=vec3(0.);s.em=L;s.al=al;s.ro=1.;s.ri=0.;s.sh=0.;s.tr=0.;s.me=1.;}
void dU(inout vec2 a,float d,float m){if(d<a.x)a=vec2(d,m);}
float dSm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
vec2 dR(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float dE(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/length(p/(r*r));}
float dCy(vec3 p,float r,float h){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float dCa(vec3 p,vec3 a,vec3 b,float r,float q){vec3 u=p-a,v=b-a;float h=clamp(dot(u,v)/dot(v,v),0.,1.);return length(u-v*h)-mix(r,q,h);}
float dHt(vec2 p){p.x=abs(p.x);if(p.y+p.x>1.){vec2 q=p-vec2(.25,.75);return length(q)-.35355;}vec2 a=p-vec2(0.,1.),b=p-.5*max(p.x+p.y,0.);return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y);}
float dEx(float d,float z,float r){vec2 w=vec2(d+r,abs(z));return length(max(w,0.))+min(max(w.x,w.y-r),0.)-r;}
float dLeaf(vec3 p,float l){p.x-=l;return max(length(vec3(p.x,p.y,p.z*.6)-vec3(0.,-l*.72,0.))-l*1.23,length(vec3(p.x,p.y,p.z*.6)-vec3(0.,l*.72,0.))-l*1.23)*.8;}
/* a stone cut with n sides: table, crown, girdle, pavilion */
float dGem(vec3 p,float n,float up){float w=6.28318/n,a=atan(p.z,p.x),l=length(p.xz),b=mod(a+w*.5,w)-w*.5,c=mod(a,w)-w*.5,x=l*cos(b),y=l*cos(c);float d=max(p.y-.40*up,x*.60+p.y*.80-.66);d=max(d,y*.78+p.y*.63-.70);d=max(d,x-.80);d=max(d,x*.74-p.y*.67-.55);return max(d,y*.80-p.y*.60-.565);}
vec2 dMap(vec3 p){vec2 r=vec2(9.,0.);
 if(dI<.5){float l=length(p.xy),a=atan(p.y,p.x);vec2 q=vec2(abs(p.x),p.y);float th=.125-.055*sm(.655,.615,l);
  float pw=min(length((q-vec2(0.,-.15))*vec2(.86,1.))-.21,min(length(q-vec2(.125,.29))-.098,length(q-vec2(.335,.10))-.092));th+=.050*sm(.035,-.035,pw);
  dU(r,max(l-.86+.013*cos(a*30.),abs(p.z)-th)-.012,1.);}
 else if(dI<1.5){vec3 q=p/1.30;q.y+=.62;dU(r,dEx(dHt(q.xy)+.02,q.z,.30)*1.30,8.);dU(r,dCy(p-vec3(0.,.50,0.),.17,.16)-.02,1.);dU(r,dCy(p-vec3(0.,.70,0.),.215,.035)-.03,1.);dU(r,dCy(p-vec3(0.,.81,0.),.13,.09)-.03,2.);}
 else if(dI<2.5){float b=dSm(length(p-vec3(0.,-.33,0.))-.54,dCa(p,vec3(0.,-.20,0.),vec3(0.,.50,0.),.36,.12),.22);dU(r,b,8.);dU(r,dCy(p-vec3(0.,.47,0.),.165,.045)-.03,1.);dU(r,dGem((p-vec3(0.,.71,0.))/.26,6.,1.)*.26,7.);vec3 q=p-vec3(0.,-.33,0.);dU(r,length(vec2(length(q.xz)-.545,q.y))-.032,1.);}
 else if(dI<10.5){dU(r,length(p-vec3(-.36,-.33,.05))-.42,4.);dU(r,length(p-vec3(.37,-.35,.02))-.41,4.);dU(r,length(p-vec3(0.,.18,-.05))-.42,4.);vec3 q=p-vec3(0.,.54,-.02);q.xy=dR(q.xy,-.55);dU(r,dLeaf(q,.24),3.);q=p-vec3(0.,.54,.02);q.x=-q.x;q.xy=dR(q.xy,-.25);dU(r,dLeaf(q,.17),3.);}
 else if(dI<11.5){vec3 q=p;q.xy=dR(q.xy,.62);float g=.018*sin(q.y*26.+sin(q.y*9.)*2.);dU(r,dCa(q,vec3(0.,.26,0.),vec3(0.,-.80,0.),.30+g*.6,.035)*.85,4.);for(int i=0;i<4;i++){float f=float(i)-1.5;dU(r,dCa(q,vec3(f*.05,.48,0.),vec3(f*.21,.92-abs(f)*.08,.10*sin(f*4.)),.045,.075),3.);}}
 else if(dI<12.5){float a=atan(p.z,p.x),l=length(p.xz);vec3 q=p-vec3(0.,-.16,0.);float rb=.075*(1.-pow(abs(cos(a*4.5)),.7))*sm(.05,.5,l);dU(r,(dE(q,vec3(.84,.60,.80))+rb+.16*exp(-l*5.)*step(0.,q.y))*.8,4.);dU(r,dCa(p,vec3(0.,.30,0.),vec3(.10,.62,0.),.10,.065),3.);dU(r,dCa(p,vec3(.10,.62,0.),vec3(.27,.72,0.),.065,.075),3.);}
 else if(dI<13.5){vec2 q=p.xy-vec2(0.,-.08);float a=atan(q.x,q.y),w=1.256637,b=abs(mod(a+w*.5,w)-w*.5),l=length(q);vec2 v=vec2(l*cos(b),l*sin(b));float s=(v.x-.80)*.588+v.y*.809;dU(r,dEx(s+.03,p.z,.22)*.9,4.);vec3 u=p-vec3(0.,.66,0.);u.xy=dR(u.xy,-.5);dU(r,dLeaf(u,.19),3.);}
 else if(dI<14.5){dU(r,dSm(dE(p-vec3(0.,-.28,0.),vec3(.68,.56,.66)),dCy(p-vec3(0.,.22,0.),.36,.16)-.05,.18),8.);dU(r,dCy(p-vec3(0.,.52,0.),.42,.09)-.04,1.);dU(r,length(p-vec3(0.,.70,0.))-.12,1.);}
 else if(dI<15.5){vec2 q=abs(p.xy);float hx=max(q.x*.866+q.y*.5,q.y)-.74;vec2 g=p.xy*3.1;vec2 k=vec2(1.,1.7320508),h=k*.5,a=mod(g,k)-h,b=mod(g-h,k)-h,m=dot(a,a)<dot(b,b)?a:b;m=abs(m);float ce=max(m.x,m.x*.5+m.y*.866);float d=dEx(hx+.02,p.z,.16);dU(r,max(d,-(max(ce-.38,.05-abs(p.z)))/3.1),4.);dU(r,max(hx+.05,abs(p.z)-.085),14.);dU(r,dCa(p,vec3(-.30,-.62,.06),vec3(-.30,-.80,.06),.075,.11),14.);}
 else if(dI<16.5){dU(r,dCy(p-vec3(0.,-.52,0.),.60,.02)-.05,5.);dU(r,abs(dE(p-vec3(0.,-.30,0.),vec3(.88,.30,.80)))*.7+max(0.,p.y+.42)*1.,5.);dU(r,dSm(dE(p-vec3(-.06,-.18,0.),vec3(.60,.42,.46)),dE(p-vec3(.34,.02,.16),vec3(.27,.24,.23)),.14),4.);dU(r,dCa(p,vec3(.44,.12,.18),vec3(.68,.40,.18),.07,.06),13.);dU(r,min(length(p-vec3(.67,.49,.18)),length(p-vec3(.77,.40,.18)))-.085,13.);}
 else if(dI<17.5){vec3 q=p/1.42;q.y+=.56;float h=dHt(q.xy);dU(r,dEx(h+.02,q.z,.20)*1.42,9.);dU(r,(dEx(h+.15,q.z-.12,.13)+.0)*1.42,15.);}
 else if(dI<18.5){float y=p.y;dU(r,max(abs(length(p.xz)-(.36+.30*(y+.42)))-.035,abs(y+.22)-.26)*.8,16.);dU(r,dCy(p-vec3(0.,-.62,0.),.07,.18),16.);dU(r,dCy(p-vec3(0.,-.81,0.),.33,.02)-.03,16.);dU(r,length(p-vec3(-.27,.09,.06))-.30,11.);dU(r,length(p-vec3(.28,.09,.04))-.30,12.);dU(r,length(p-vec3(0.,.36,.0))-.31,13.);dU(r,length(p-vec3(0.,.71,.04))-.135,10.);dU(r,dCa(p,vec3(0.,.80,.04),vec3(.12,.95,.0),.022,.022),3.);}
 else if(dI<20.5){dU(r,dGem(p-vec3(0.,.10,0.),dN,1.),7.);}
 else if(dI<21.5){vec3 q=p-vec3(0.,-.26,0.);float d=dE(q,vec3(.78,.48,.60));for(int i=0;i<9;i++){float f=float(i);vec3 n=normalize(vec3(sin(f*2.4),cos(f*1.7)*.8+.1,cos(f*2.4)));d=max(d,dot(q,n)-(.42+.13*fract(f*.618)-.10*abs(n.y)));}dU(r,d,6.);
  for(int i=0;i<4;i++){float f=float(i);vec3 u=p-vec3(-.34+f*.23,-.12,.12*sin(f*3.));u.xy=dR(u.xy,-.55+f*.36);u.xz=dR(u.xz,f);vec2 v=abs(u.xz);float h=.42+.30*fract(f*.618+.4),x=max(v.x*.866+v.y*.5,v.y)-.155-.03*fract(f*.4);dU(r,max(max(x,max(u.y-h,-.05-u.y)),(x+.155)*.75+(u.y-h)*.66),dN>1.5?7.:17.);}}
 else{vec3 q=p;float n=6.,w=6.28318/n,a=mod(atan(q.z,q.x)+w*.5,w)-w*.5,x=length(q.xz)*cos(a);dU(r,max(max(x-.56,x*.86+q.y*.50-.52),x*.80-q.y*.60-.60),18.);for(int i=0;i<3;i++){float f=float(i)*2.0944+.5;vec3 c=vec3(cos(f),0.,sin(f));dU(r,dCa(p,c*.30+vec3(0.,-.84,0.),c*.60+vec3(0.,-.34,0.),.12,.05),6.);}dU(r,dE(p-vec3(0.,-.80,0.),vec3(.46,.13,.42)),6.);}
 return r;}
vec3 dNo(vec3 p){vec2 e=vec2(.009,-.009);return normalize(e.xyy*dMap(p+e.xyy).x+e.yyx*dMap(p+e.yyx).x+e.yxy*dMap(p+e.yxy).x+e.xxx*dMap(p+e.xxx).x);}
/* the room it mirrors: a tall window at the left, a warm floor, a cool sky, a thin light behind */
vec3 dEn(vec3 r,float w){vec3 c=mix(vec3(.16,.085,.05),vec3(.36,.42,.56),sm(-.35-w,.55+w,r.y));c+=vec3(3.6,3.2,2.5)*sm(.80-w*.6,.97,dot(r,vec3(-.50,.62,.605)))*(1.-w*.55);c+=vec3(1.1,1.25,1.6)*sm(.86-w*.5,.98,dot(r,vec3(.80,.36,-.48)));return c*mix(1.,.55,sm(.1,-.25,r.y)*sm(-.75,-.25,r.y));}
void m4150x(inout S s){` });
  A.mat(4151, { n: 'a drop, seen a little from above', g: `dI=s.f0.x;dN=s.f0.w;dT=s.f0.z;dC=s.f1.rgb;float yw=s.f0.y,pt=dI<.5?.20:dI>19.5&&dI<20.5?.42:.30;vec3 F=vec3(0.,sin(pt),cos(pt)),Up=vec3(0.,cos(pt),-sin(pt)),ro=vec3(s.q.x,0.,0.)+Up*s.q.y+F*1.6,rd=-F;
    ro.xz=dR(ro.xz,yw);rd.xz=dR(rd.xz,yw);float t=0.,bd=9.,bt=0.;vec2 h=vec2(9.,0.);for(int i=0;i<64;i++){h=dMap(ro+rd*t);if(h.x<bd){bd=h.x;bt=t;}if(h.x<.0025||t>3.2)break;t+=h.x*.86;}
    float al=sm(.024,.004,bd);if(al<.004){zO2(s,vec3(0.),0.);}else{vec3 p=ro+rd*bt;float m=dMap(p).y;vec3 n=dNo(p),v=-rd;float nv=sat(dot(n,v)),fr=pow(1.-nv,4.);vec3 L=vec3(-.50,.62,.605);
    vec3 nw=n,rw=reflect(rd,n);nw.xz=dR(nw.xz,-yw);rw.xz=dR(rw.xz,-yw);float di=sat(dot(nw,L)*.72+.28),ao=sat(.45+.55*dMap(p+n*.14).x/.14),sk=nw.y*.5+.5;vec3 am=mix(vec3(.20,.13,.09),vec3(.34,.38,.47),sk),c=vec3(0.);float gl=.35,sp=.04;vec3 a=dC;
    if(m<1.5){vec3 f0=mix(vec3(1.,.60,.085),vec3(1.,.84,.45),fr);c=f0*dEn(rw,.22)*1.45+f0*f0*(di*di*1.05+.16);c*=mix(.34,1.,ao);}
    else if(m>6.5&&m<7.5||m>17.5){/* a cut stone: into it, once off its back, and out */vec3 q=refract(rd,n,.62),b=p+q*.05;float u=.05;for(int i=0;i<26;i++){float d=-dMap(p+q*u).x;if(d<.004)break;u+=max(d,.01);}b=p+q*u;vec3 nb=-dNo(b),w=reflect(q,nb);w.xz=dR(w.xz,-yw);vec3 cc=dC*mix(vec3(1.),dC/max(max(dC.r,dC.g),dC.b),.75);if(m<7.5&&dI<3.)cc=vec3(.55,.85,1.);
      float fc=dot(nb,vec3(.4,.8,-.45))*.5+.5;c=cc*(.10+.55*fc*fc)+mix(cc,vec3(1.),.14)*dEn(w,.12)*.62+cc*cc*.25;c+=dEn(rw,.05)*(.07+.7*fr);c*=mix(.42,1.,sm(.0,.30,nv));if(m>17.5){float co=exp(-dot(p.xy,p.xy)*2.6);c+=cc*(1.1*co)+vec3(1.,.9,.7)*co*co*.9;}}
    else if(m>7.5&&m<8.5){/* glass, and a light alive in what it holds */vec3 ce=dI<1.5?vec3(0.,.02,0.):dI<2.5?vec3(0.,-.33,0.):vec3(0.,-.28,0.);vec3 q=refract(rd,n,.80);float k=dot(ce-p,q),d=length(ce-p-q*k);vec3 x=p+q*max(k,0.)-ce;float an=atan(x.y,x.x),sw=.5+.5*sin(an*(dI<1.5?2.:3.)+d*13.-dT*6.28318);
      float su=dI<1.5?.40:dI<2.5?.12:.30,li=sm(su+.02,su-.02,p.y),R=dI<1.5?.55:.5;vec3 hot=mix(dC,vec3(1.),.62);c=dC*(.16+.55*exp(-d*d/(R*R)*3.))+hot*exp(-d*d*(34.-6.*sin(dT*6.28318)))*1.9+dC*sw*exp(-d*4.5)*1.15;c=mix(vec3(.30,.34,.40)*(.35+.5*sk),c,li);c+=mix(dC,vec3(1.),.45)*sm(.035,.0,abs(p.y-su))*.55;
      c+=dC*pow(1.-nv,2.)*.55;c*=mix(.36,1.,sm(.0,.36,nv));c+=dEn(rw,.03)*(.13+.6*fr);}
    else{if(m<2.5)a=vec3(.33,.17,.07);else if(m<3.5){a=vec3(.085,.30,.045);gl=.45;}else if(m<4.5){gl=.65;sp=.06;if(dI>15.5&&dI<16.5){a=mix(vec3(.50,.17,.035),vec3(.20,.045,.010),fb(p.xy*5.)*sm(-.4,.5,p.y));}else if(dI>10.5&&dI<11.5)gl=.4;}else if(m<5.5){a=vec3(.78,.76,.82);gl=.8;}else if(m<6.5){a=mix(vec3(.055,.045,.050),vec3(.17,.14,.13),fb(p.xy*4.+p.z*3.))+dC*.03;gl=.1;}
      else if(m<9.5){a=mix(vec3(.60,.31,.10),vec3(.42,.17,.04),fb(p.xy*6.));gl=.3;}else if(m<10.5){a=vec3(.72,.010,.045);gl=1.;sp=.07;}else if(m<11.5)a=vec3(.95,.27,.52);else if(m<12.5)a=vec3(.44,.32,.88);else if(m<13.5)a=vec3(.93,.80,.60);else if(m<14.5){a=vec3(1.,.42,.03);gl=1.;sp=.08;}else if(m<15.5){a=dC;gl=1.;sp=.08;}else if(m<16.5){a=vec3(.62,.80,.92);gl=1.;sp=.12;}else{a=dC*.8;gl=1.;sp=.45;}
      vec3 ss=(m>3.5&&m<4.5||m>13.5&&m<15.5)?a*sqrt(a)*.42*(1.-nv*.4):vec3(0.);c=a*(am*ao+vec3(2.15,1.92,1.55)*di*di*mix(.65,1.,ao))+ss;c+=dEn(rw,.30-.24*gl)*gl*(sp+.55*fr)*ao;c*=mix(.40,1.,sm(.0,.34,nv));}
    if(dI<.5&&dT>.5){vec2 g=s.q-vec2(-.34,.42);float st=exp(-abs(g.x)*26.)*exp(-abs(g.y)*4.6)+exp(-abs(g.y)*26.)*exp(-abs(g.x)*4.6)+exp(-dot(g,g)*42.);c+=vec3(1.7,1.55,1.15)*st;}
    zO2(s,c*(dI<.5?1.42:dI<2.5?1.5:1.22),al);}` });

  /* ======================= the sheet ======================= */
  const CELL = 64, COLS = 10, ROWS = 6, SW = CELL * COLS, SH = CELL * ROWS, FOODS = ['sunberry', 'carrot', 'pumpkin', 'starfruit', 'ambrosia', 'honeycomb', 'feast', 'hearttart', 'sundae'];
  const lin = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [16, 8, 0].map(b => Math.pow((n >> b & 255) / 255, 2.2)); };
  const FCOL = { sunberry: '#FFA62E', carrot: '#FF7A1C', pumpkin: '#FF8A24', starfruit: '#FFD83A', ambrosia: '#FFB52E', honeycomb: '#FFB21C', feast: '#D9772E', hearttart: '#FF4F8A', sundae: '#B8A3F2' }, CUT = { quartz: 7, amethyst: 6, citrine: 5, emerald: 4, sapphire: 8, starstone: 9 };
  const AT = {}, WORK = []; let nc = 0;
  const cell = (key, it, yaw, tm, n, col) => { AT[key] = [(nc % COLS) * CELL, Math.floor(nc / COLS) * CELL]; nc++; WORK.push([key, [it, yaw, tm, n, ...lin(col), 0]]); };
  for (let i = 0; i < 8; i++) cell('coin' + i, 0, i * Math.PI / 8, 0, 0, '#FFD447'); cell('coin8', 0, Math.PI / 8 * 0, 1, 0, '#FFD447');
  for (let i = 0; i < 4; i++) cell('hp' + i, 1, 0.12, i / 4, 0, '#FF2A5E'); for (let i = 0; i < 4; i++) cell('mp' + i, 2, 0, i / 4, 0, '#2E8CFF');
  FOODS.forEach((f, i) => cell('food:' + f, 10 + i, f === 'pumpkin' ? 0.3 : f === 'honeycomb' ? 0.35 : f === 'starfruit' ? 0.25 : 0, 0, 0, FCOL[f]));
  for (const k in CUT) for (let i = 0; i < 3; i++) cell('gem:' + k + i, 20, i / 3 * TAU / CUT[k] + 0.2, 0, CUT[k], typeof GEMS !== 'undefined' && GEMS[k] ? GEMS[k].color : '#FFFFFF');
  const ORES = typeof WEP_MATS !== 'undefined' ? WEP_MATS : []; ORES.slice(0, 5).forEach(m => cell('ore:' + m.id, m.t >= 4 ? 22 : 21, 0.3, 0, m.t, m.c));
  /* the shadow and the gleam: two to a cell, 64 x 32 */
  const FEET = [['coin', '255,200,70', 0.30], ['hp', '255,60,110', 0.55], ['mp', '70,150,255', 0.55], ['food', '255,190,90', 0.22]]; const rgbS = h => { const n = parseInt(h.slice(1, 7), 16) || 0; return (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255); };
  for (const k in CUT) FEET.push(['gem:' + k, rgbS(typeof GEMS !== 'undefined' && GEMS[k] ? GEMS[k].color : '#FFFFFF'), 0.62]); ORES.slice(0, 5).forEach(m => FEET.push(['ore:' + m.id, rgbS(m.c), m.t >= 4 ? 0.7 : 0.4]));
  const FOOT = {}; FEET.forEach((f, i) => { const k = nc * 2 + i; FOOT[f[0]] = [(Math.floor(k / 2) % COLS) * CELL, Math.floor(k / 2 / COLS) * CELL + (k % 2) * CELL / 2]; });
  const ST = { made: 0, ms: 0, max: 0, bytes: 0, why: '', drawn: 0, cells: nc + Math.ceil(FEET.length / 2) }; let sheet = null, sc = null, ready = false, held = false, dead = false, i0 = 0, FIXL = null, asked = false;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  function start() { if (sheet) return; sheet = document.createElement('canvas'); sheet.width = SW; sheet.height = SH; sc = sheet.getContext('2d'); sc.imageSmoothingEnabled = true; sc.imageSmoothingQuality = 'high'; ST.bytes = SW * SH * 4;
    for (const [k, col, a] of FEET) { const [x, y] = FOOT[k], w = CELL, h = CELL / 2; sc.save(); sc.translate(x + w / 2, y + h / 2); sc.scale(1, 0.5); let g = sc.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, 'rgba(' + col + ',' + a + ')'); g.addColorStop(0.45, 'rgba(' + col + ',' + a * 0.42 + ')'); g.addColorStop(1, 'rgba(' + col + ',0)'); sc.fillStyle = g; sc.fillRect(-w / 2, -h, w, h * 2);
      g = sc.createRadialGradient(0, 0, 0, 0, 0, 13); g.addColorStop(0, 'rgba(14,8,10,.62)'); g.addColorStop(0.55, 'rgba(14,8,10,.42)'); g.addColorStop(1, 'rgba(14,8,10,0)'); sc.fillStyle = g; sc.fillRect(-w / 2, -h, w, h * 2); sc.restore(); } }
  function one() { if (i0 >= WORK.length) return false; const t0 = now(), [key, f] = WORK[i0]; start();
    if (!FIXL) FIXL = Object.assign({}, A.LIGHTS.lower, { l: [-0.52, -0.34, 0.78], key: [1.5, 1.4, 1.2], sky: [0.4, 0.4, 0.45], gnd: [0.2, 0.18, 0.15], rim: [0.5, 0.5, 0.5], shade: [0.16, 0.12, 0.16] });
    try { const B = A.builder(1); B.m(4151).c([1, 1, 1]); B.quad([0, 2, 0], [2, 2, 0], [2, 0, 0], [0, 0, 0], [0, 0, 1], [-1, -1, 1, 1]); const pic = A.bake('drops:' + key, [{ g: B.done(), blend: true, noShadow: true, f }], { h: 1, px: CELL, pitch: 90, light: FIXL, shadow: 0, ink: 0, pad: 0, now: true, q: 1 });
      if (!pic.ready || !pic.fr.length) throw new Error(A.S.why || key); const r = pic.fr[0], [x, y] = AT[key]; sc.drawImage(r.cv, r.x + r.ax, r.y + r.ay, CELL * 2, CELL * 2, x + 0.5, y + 0.5, CELL - 1, CELL - 1); A.drop('drops:' + key); ST.made++; } catch (e) { ST.why = key + ': ' + (e && e.message); dead = true; let_(); return false; }
    i0++; const ms = now() - t0; ST.ms += ms; ST.max = Math.max(ST.max, ms); if (i0 >= WORK.length) { ready = true; let_(); return false; } return true; }
  const hold = () => { if (held && A.gl) return true; held = A.hold('drops', { own: 'drops', ranges: ['drops'], cap: 1e6 }); if (!held) { dead = true; ST.why = A.S.why || 'no kit'; } return held; }, let_ = () => { if (held) { A.release('drops'); held = false; } };
  /* in play, when the loading screen has not done it: a picture or two a frame */
  function tick() { if (ready || dead || !asked) return; if (!hold() || !A.ready('drops', false)) return; const t0 = now(); while (one() && now() - t0 < 2.5); }
  function jobs() { if (ready || dead || W1.__DROPS === 0) return []; if (!hold()) return []; const J = [() => { hold(); A.ready('drops', true); }]; for (let i = i0; i < WORK.length; i += 5) J.push(() => { for (let j = 0; j < 5; j++) if (!one()) break; }); return J; }

  /* ======================= a drop ======================= */
  const calm = () => { try { return typeof reduceMotion !== 'undefined' && !!reduceMotion; } catch (e) { return false; } };
  /* X, YF: its spot on the floor (px); Y: with its height; T a tile; sizes as they were (coin 0.34 tiles across, the rest 0.34-0.44) */
  function draw(c, p, X, YF, Y, T, t) {
    if (W1.__DROPS === 0 || dead) return false; if (!ready) { asked = true; return false; }
    let k, ft, w, up, i, still = calm(); const kd = p.kind, ph = p.x * 1.7 + p.y;
    if (kd === 'coin') { const a = (still ? 0.35 : t * 6 + p.x) / Math.PI * 8; i = Math.floor(a); const n = ((i % 8) + 8) % 8; k = 'coin' + (n === 0 && ((Math.floor(i / 8) % 3) + 3) % 3 === 0 ? 8 : n); ft = 'coin'; w = 0.46; up = 3 + T * 0.02; }
    else if (kd === 'hp' || kd === 'mp') { i = still ? 0 : Math.floor(t * 5 + ph) & 3; k = kd + i; ft = kd; w = 0.54; up = 4 + (still ? 0 : Math.sin(t * 2.6 + ph) * 1.2); }
    else if (kd === 'food') { k = 'food:' + p.food; ft = 'food'; w = 0.56; up = 5; }
    else if (kd === 'gem') { i = still ? 0 : Math.floor(t * 4 + ph) % 3; k = 'gem:' + p.gem + (i < 0 ? i + 3 : i); ft = 'gem:' + p.gem; w = 0.56; up = 6 - (still ? 0 : Math.sin(t * 4) * 2); }
    else if (kd === 'ore') { k = 'ore:' + p.mat; if (!AT[k]) k = 'ore:iron'; ft = k; w = 0.56; up = 6 - (still ? 0 : Math.sin(t * 4 + p.x) * 2); }
    const q = k && AT[k], f = ft && FOOT[ft]; if (!q || !f) return false; const s = T * w, fw = T * (kd === 'gem' || kd === 'ore' ? 1.15 : 0.92); ST.drawn++;
    c.drawImage(sheet, f[0], f[1], CELL, CELL / 2, X - fw / 2, YF + 3 - fw / 4, fw, fw / 2); c.drawImage(sheet, q[0], q[1], CELL, CELL, X - s / 2, Y - up - s / 2, s, s); return true; }
  return { draw, jobs, tick, ready: () => ready, get sheet() { return sheet; }, get stats() { return Object.assign({ dead, ready }, ST); }, AT, FOOT, all: () => { asked = true; } };
})();
if (typeof window !== 'undefined') window.DROPS = DROPS;
