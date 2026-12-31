/* ---------- HD (v721) · what Michael is made of (6390..6449), and the five sheets the GPU paints once for him ----------
   The vertex colour of a plate carries: x how far its end goes over into light and gold (1: all of it), y 1: it is engraved, .25: panel lines; z 1: a seam of light at its foot.
   f0: the Thunder Hearts, the charge, how far it has run, the throat; f1: the arcs on him, the eyes, his hair on end, > 0 going into light / < 0 come together out of it ---------- */
if (typeof HDMC !== 'undefined' && HDMC) (() => {
  const SHEET = `
float pv(vec2 i,vec2 n){return h21(mod(i,n)+.37);} vec2 pv2(vec2 i,vec2 n){return h22(mod(i,n)+.37);}
float pn(vec2 u,vec2 n){vec2 p=u*n,i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pv(i,n),pv(i+vec2(1,0),n),f.x),mix(pv(i+vec2(0,1),n),pv(i+vec2(1,1),n),f.x),f.y);}
float pf(vec2 u,vec2 n){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*pn(u+float(i)*.137,n);n*=2.;a*=.5;}return r*1.032;}
vec4 pc(vec2 u,vec2 n){vec2 p=u*n,i=floor(p),f=fract(p),k=vec2(0.),q=vec2(0.);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=pv2(i+g,n)*.86+.07,r=g+o-f;float d=dot(r,r);if(d<a){a=d;k=i+g;q=r;}}for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=vec2(x,y),o=pv2(i+g,n)*.86+.07,r=g+o-f;vec2 w=r-q;if(dot(w,w)>1e-5)b=min(b,dot(.5*(q+r),normalize(w)));}return vec4(sqrt(a),b,pv(k+7.,n),pv(k+13.,n));}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
/* the engraving of his plates: a sun with eight rays, from it flames that run up the plate and lick outward, mirrored about its middle */
float lick(vec2 p,vec2 a,float l,float s){vec2 q=(p-a)/l;q.x*=s;float c=q.x-.42*q.y*q.y+.10*sin(q.y*5.);float w=.115*sm(0.,.15,q.y)*sm(1.,.25,q.y);return max(abs(c)-w,max(-q.y,q.y-1.))*l;}
float draw1(vec2 p){p.x=abs(p.x);vec2 q=vec2(p.x,p.y*2.3);vec2 c=q-vec2(0.,.52);float r=length(c),an=atan(c.x,c.y),d=abs(r-.125)-.018;d=min(d,r-.055);float a8=abs(mod(an+.3927,.7854)-.3927);d=min(d,max(a8*r-.030*sm(.42,.17,r),max(.165-r,r-.40)));
  d=min(d,lick(q,vec2(.10,.86),.62,1.));d=min(d,lick(q,vec2(.05,1.10),.86,-.35));d=min(d,lick(q,vec2(.30,.80),.44,1.4));d=min(d,lick(q,vec2(.20,1.30),.46,1.3));d=min(d,max(abs(p.x)-.016,max(1.02-q.y,q.y-2.05)));
  float bd=abs(p.x-.80+.10*p.y)-.012;bd=max(bd,max(.10-p.y,p.y-.90)*2.3);return min(d,bd);}
float HT(int l,vec2 u){
  if(l==0){float g=.44*pn(u,vec2(4.,24.))+.28*pn(u+.3,vec2(9.,57.))+.14*pn(u+.6,vec2(18.,120.));vec4 c=pc(u+.5,vec2(9.));float ch=step(.84,c.z)*sm(.15,.05,c.x+.10*(pn(u,vec2(48.))-.5));return g*.70-ch*.55;}
  if(l==1){/* hair: strands that run along u, in bundles that cross a little */ vec2 w=u+vec2(0.,(pn(u,vec2(3.,4.))-.5)*.055);float a=pn(w,vec2(2.,38.)),b=pn(w+.3,vec2(3.,86.)),c=pn(w+.6,vec2(4.,14.));return .46*a+.30*b+.36*c;}
  if(l==3){vec4 c=pc(u+.02*vec2(pn(u,vec2(20.)),pn(u+.4,vec2(20.))),vec2(13.)),c2=pc(u+.37,vec2(29.));return .50*sm(.0,.55,c.x)+.22*sm(0.,.5,c2.x)+.18*pn(u,vec2(6.,150.))*sm(.4,.6,pn(u+.2,vec2(5.)))-.5*sm(.62,.80,pf(u+.7,vec2(9.)));}
  if(l==4){float d=draw1(vec2(u.x*2.-1.,u.y));return sm(.030,-.010,d)-.55*sm(.075,.03,d)*sm(.0,.03,d);}
  return 0.;}
vec4 sheet(int l,vec2 u){float e=.0016;vec2 g=l==2?vec2(0.):vec2(HT(l,u+vec2(e,0.))-HT(l,u-vec2(e,0.)),HT(l,u+vec2(0.,e))-HT(l,u-vec2(0.,e)))/(2.*e);
  if(l==0){float w=.52*pf(u,vec2(3.,4.))+.30*pn(u,vec2(3.,24.))+.18*pn(u+.3,vec2(8.,57.));return vec4(.5+g*vec2(.018,.006),sat((w-.5)*1.9+.5),sm(.60,.78,pf(u+.21,vec2(7.))));}
  if(l==1){return vec4(.5+g*vec2(.020,.0075),sat(HT(1,u)*1.35-.22),pn(u+vec2(0.,(pn(u,vec2(3.,4.))-.5)*.055),vec2(2.,9.)));}
  if(l==2){/* the light in his feathers and his hearts: a net of fine bolts (z the broad veins, w the threads), x y a slow marbling */ vec2 w=u+vec2(pf(u,vec2(5.,4.))-.5,pf(u+.5,vec2(5.,4.))-.5)*.16;vec4 c=pc(w,vec2(5.,6.)),d=pc(w+.31,vec2(12.,15.));float a=sm(.040,.004,c.y),b=sm(.050,.006,d.y)*step(.35,d.z);return vec4(pf(u,vec2(3.)),pf(u+.4,vec2(6.)),max(a,.5*b),sat(exp(-c.y*9.)*.8+.35*b));}
  if(l==3){float w=pf(u+.7,vec2(9.));return vec4(.5+g*.016,sat(.25+.9*HT(3,u)+.25*(pf(u,vec2(5.))-.5)),sm(.56,.76,w));}
  float d=draw1(vec2(u.x*2.-1.,u.y));return vec4(.5+g*vec2(.010,.022),sm(-.02,.16,d),sm(.020,-.004,d));}
`;
  const OWN = `
vec4 tx(float l,vec2 u){return texture(uTx,vec3(u,l));}
void tb(S s,out vec3 T,out vec3 B){vec3 p1=dFdx(s.w),p2=dFdy(s.w);vec2 a=dFdx(s.q),b=dFdy(s.q);vec3 r1=cross(p2,s.n),r2=cross(s.n,p1);T=r1*a.x+r2*b.x;B=r1*a.y+r2*b.y;T*=inversesqrt(max(dot(T,T),1e-14));B*=inversesqrt(max(dot(B,B),1e-14));}
vec3 dent(vec3 n,vec3 T,vec3 B,vec2 g,float k){return normalize(n-(T*(g.x-.5)+B*(g.y-.5))*k);}
vec3 cap(vec3 c,float m){float x=max(c.r,max(c.g,c.b));return x>m?c*((m+(x-m)*.22)/x):c;}
vec3 fold(vec3 n,vec3 B,float y,float k){return normalize(n+B*clamp(y*14.,-1.,1.)*k);}
/* polished white steel in a storm that breaks: a bright sky above, a hard line, violet dark below it, gold thrown up from the ground */
vec3 chrome(vec3 r){float h=r.z;vec3 sk=mix(vec3(.150,.145,.270),vec3(1.24,1.20,1.22),sm(.22,.96,h)),gr=mix(vec3(.040,.026,.052),vec3(.62,.36,.105),sm(-.18,-.95,h));vec3 c=mix(gr,sk,sm(-.05,.14,h));return c*(.78+.34*sm(.45,-.45,r.x));}
/* the fire of his eyes on his own face, and the glow of his throat; p: in the head's own measure */
vec3 facel(vec3 p,float ey,float th){float d=length(vec3((p.x-.466)*.85,abs(p.y)-.212,p.z-.112)),d2=length(p-vec3(.46,0.,-.17));return vec3(2.3,.78,.075)*(exp(-d*d*150.)*1.05+exp(-d*11.)*.30)*ey+vec3(2.0,.72,.12)*exp(-d2*d2*26.)*th*.6;}
const vec3 AM=vec3(1.38,.62,.090),GO=vec3(2.6,1.40,.30),HW=vec3(3.4,2.75,1.60);
`;
  AF_ART.dress('michael', { n: 5, size: 384, tex: SHEET, lib: OWN, relief: true });
  /* pu: the charge, a beat that runs outward from his heart */
  const SIDE = `float nv=sat(dot(s.n,s.v)),ao=s.x.w*s.x.w,pu=s.f0.y*(.55+.45*sin(s.t*8.5-length(s.w-vec3(0.,0.,2.))*2.3));`;
  /* what he mirrors: storm violet, two bright breaks in the cloud, gold below; behind him the sun of his own crown */
  const ENV = `vec3 rr=reflect(-s.v,s.n);float up=rr.z;vec3 E=mix(vec3(.42,.250,.080),mix(vec3(.060,.052,.115),vec3(.36,.36,.56),sm(.1,.95,up)),sm(-.40,.10,up));float wd=dot(rr,normalize(vec3(-.46,.50,.74))),st0=dot(rr,vec3(.72,.69,0.));vec3 W=vec3(1.26,1.18,1.06)*(sm(.74,.93,wd)*((1.-sm(.045,.085,abs(st0)))*2.4+(1.-sm(.016,.045,abs(st0-.20)))*1.3)+sm(.58,.98,wd)*.20);float fre=pow(1.-nv,4.);vec3 two=(vec3(1.75,.90,.26)*sat(.22-.75*s.n.z+.45*s.n.x)+vec3(1.45,.86,.36)*sat(-.15+s.n.x-.3*s.n.y))*(.05+.95*pow(1.-nv,2.6))*ao;`;
  const AU = `vec4 gt=tx(3.,s.p.xy*.9+vec2(s.p.z*.55,s.p.z*.8));float wr=sat(.40+.62*gt.z-.30*(1.-ao));vec3 AF=mix(vec3(.13,.040,.006),vec3(1.55,.76,.135),wr*(1.-.45*gt.w));vec3 Eg=mix(E,vec3(dot(E,vec3(.3,.4,.3))),.45);float am2=dot(chrome(rr),vec3(.3,.4,.3));vec3 au=(vec3(1.75)*pow(am2,1.35)+Eg*.55+W*vec3(1.05,1.,.86)*3.6)*AF*(.14+.86*ao)+vec3(.16,.050,.006)*(.35+.65*ao)+two*AF*.9+AF*fre*.40*ao;`;
  /* going into light, or coming together out of it: an edge that climbs from below, white hot, forked like a bolt */
  const EAT = `float eq=1.,ew=-1.;if(abs(s.f1.w)>.001){float hh0=sat(s.w.z/5.2);eq=.55*(s.f1.w>0.?1.-hh0:hh0)+fb(s.p*2.8+2.)*.30+vn(s.p*12.)*.15;ew=abs(s.f1.w)*1.16-.10;if(eq<ew){s.al=0.;return;}}`;
  const TAIL = `if(abs(s.f1.w)>.001){float ed=sm(.15,0.,eq-ew);s.em=mix(s.em,AM*1.3+HW*sm(.05,0.,eq-ew),ed);s.a*=1.-ed;}`;
  const M = (id, n, g, v, bare) => AF_ART.mat(id, { n, g: bare ? g : `${EAT}${g.replace(/return;/g, `{${TAIL}return;}`)}${TAIL}`, v });

  M(6390, 'his armour: white heavenly alloy with a thread of gold for a rim, its end gone over into light; .1 the dark back of it, .2 smooth (the serpent), .3 dark violet steel', `float k=fract(s.id),e=s.x.x,u=s.x.y;vec3 p=s.p;${SIDE}vec3 T,B;tb(s,T,B);float ay=abs(s.q.y);
    if(k>.05&&k<.15){vec4 t=tx(0.,vec2(s.q.x*.09,s.q.y*.5));s.a=vec3(.055,.040,.070)*(.4+t.z);s.em=AM*(.030*t.w+.10*pu);s.ro=.6;s.ri=.4;s.me=.1;return;}
    float dk=step(.25,k);vec4 t=tx(0.,vec2(s.q.x*.055,s.q.y*.42+floor(s.q.x*.025)*.31)),o=tx(4.,vec2(s.q.y*.5+.5,u));
    float far1=1.-sm(30.,120.,s.px),gd=sm(.50+.10*far1,.64+.12*far1,e)*(1.-.15*far1),orn=step(.7,s.c.y)*(1.-dk),rn=step(.03,s.c.y)*step(s.c.y,.3)*(1.-dk),eg=o.w*orn*fine(s,11.)*(1.-gd);
    float bl=sat(s.c.x)*sm(mix(.74,-.15,s.c.x*s.c.x),mix(1.10,.55,s.c.x*s.c.x),u+.05*(t.z-.5)+.12*ay)*(1.-dk);
    /* its faces: a ridge along the middle, a bevel along each side */ float bv=sm(.70,.76,ay)*(1.-gd),ub=sm(.86,.92,u);
    s.n=fold(s.n,B,s.q.y,.18*(1.-gd));s.n=normalize(s.n+B*sign(s.q.y)*bv*.55+T*ub*.25);if(orn>.5)s.n=dent(s.n,B,T,o.xy,1.0*(1.-gd)*fine(s,7.));nv=sat(dot(s.n,s.v));${ENV}${AU}
    float br=(vn(vec2(s.q.y*70.+7.,s.q.x*.35))-.5)*fine(s,26.);vec3 mc=chrome(rr);float sw=exp(-pow((fract(p.x*.13+p.z*.09-s.t*.10+.08*s.q.y)-.5)*13.,2.));
    vec3 tint=mix(vec3(1.02,.985,1.02),vec3(.36,.28,.46),dk)*(.95+.14*br);tint*=mix(1.,.62,orn*(1.-o.z)*(1.-eg)*fine(s,11.)*.8);
    { float d1=abs(u-.34)*.9,d2=abs(ay-.62)*.42,d3=abs(u-.70-.10*ay)*.9,dl=min(d3,min(d1,d2)),lw=max(.0032,.8/max(s.px,1.));float ln=1.-sm(lw,lw*2.2,dl),lp=sm(lw*2.,lw*3.,dl)*(1.-sm(lw*3.,lw*5.,dl));vec2 rv=vec2((u-.34)*.9,(ay-.62)*.42);tint*=1.+rn*(1.-gd)*(lp*.22-ln*.72)*fine(s,4.);tint+=vec3(.9,.7,.4)*exp(-dot(rv,rv)*5200.)*rn; }
    float occ=mix(.03,1.,ao*ao*(3.-2.*ao))*mix(.22,1.,sm(.0,.28,u)),lt=dot(s.n,normalize(vec3(-.46,.50,.74)));vec3 cb=tint*vec3(.150,.135,.170)*occ;
    vec3 gz=mc*tint*occ*.58*(1.+.55*sw)+W*(.62+.6*sw)*tint*(.12+.88*occ)*(.55+.45*fre)+tint*vec3(.82,.78,.76)*sm(.34,.98,lt)*occ*(.92-.76*dk)+tint*vec3(.25,.225,.36)*sat(.40+.60*s.n.z+.25*s.n.y)*occ*(1.-.6*dk)+E*fre*.4*ao+two*(.20+.25*(1.-dk));
    /* warm light from below creeps up his sides; the end of a blade is gold that lets the light through */ gz+=vec3(.85,.42,.10)*sat(.10-.70*s.n.z)*occ*.55*(1.-.5*dk);
    vec3 gb=mix(vec3(1.05,.50,.16),vec3(2.9,1.75,.52),sat(.2+.8*bl))*(.35+.65*sat(lt*.6+.5))*(.75+.30*s.f0.x+.9*pu)+W*.7;
    gz+=step(.5,s.c.z)*(AM*.9+GO*.45*pu)*(sm(.20,.0,u)*.75)*(.6+.4*s.f0.x)*(1.-gd);
    gd=max(gd,eg*.92);s.a=mix(mix(cb,vec3(.20,.10,.03),bl),vec3(.34,.21,.07),gd);s.me=mix(.45,.85,gd);s.ro=mix(mix(.24,.18,bl),.26,gd);s.ri=mix(.5,.4,gd);s.em=mix(mix(gz,gb,bl*.86),au+GO*pu*(.30+.8*eg),gd);`,
    `P+=aN.xyz*f0.y*.030*x.y*x.y;`);
  /* his face: short white hair that lies back from the nose; dark round the eyes, warm on the bridge, pale at the lips */
  M(6391, 'the skin of his head: short white hair; .1 the jaw, .2 the skin of the cheek', `float k=fract(s.id);vec3 p=s.p;${SIDE}float ay=abs(p.y),cr=p.z+ay*.80;vec2 fu=vec2(p.x*.95-cr*.25,cr*1.55+p.x*.10);vec4 f=tx(1.,fu),f2=tx(1.,fu*2.3+.31);vec3 T=normalize(dFdx(s.w)*dFdx(p.x)+dFdy(s.w)*dFdy(p.x)+vec3(1e-6)),B=normalize(cross(s.n,T));float fn1=fine(s,9.);
    s.n=normalize(s.n-B*((f.y-.5)*1.1+(f2.y-.5)*.7)*fn1*.75);nv=sat(dot(s.n,s.v));${ENV}
    float h=mix(.55,f.z*.65+f2.z*.45,fn1),de=length(vec3((p.x-.478)*.72,(ay-.196),(p.z-.110))),lin=sm(.105,.045,de);vec3 c=mix(vec3(.60,.52,.62),vec3(1.06,1.02,.985),sat(.26+h*1.15));c=mix(c,vec3(.98,.86,.70),.45*sm(.05,.0,abs(ay-.02))*sm(.55,.90,p.x)*sm(.02,.09,p.z));
    /* marks: a dark line from the eye toward the nose, spots on the pads, grey stripes over the cheek */ float tear=exp(-pow((p.z-(.112-(p.x-.56)*-.12))*32.-(p.x-.56)*3.,2.))*sm(.50,.55,p.x)*sm(.72,.60,p.x)*sm(.05,.09,ay);c*=1.-.30*tear;c*=1.-.72*lin;float st=sm(.55,.80,.5+.5*sin((p.x*17.+p.z*21.)+2.*f.w))*sm(.10,.20,ay)*sm(.36,.24,p.x)*sm(.30,.12,p.z);c*=1.-.24*st;
    float rose=sm(.10,.02,abs(p.z+.115+(k>.05?.05:0.)))*sm(.30,.7,p.x);c=mix(c,c*vec3(1.,.80,.78),rose*.45);
    s.a=c*.52*(.14+.86*ao);s.ro=.80;s.sh=.20;s.ri=.35;s.em=c*(vec3(.095,.080,.130)*(.35+.65*sat(s.n.z*.6+.5))+vec3(.42,.21,.06)*sat(.05-.75*s.n.z)*.55)*ao+two*.55*c+c*facel(p,s.f1.y*.75,s.f0.w)*(.25+.75*ao)+AM*pu*.10*f.w;if(k>.15){s.a=mix(c*vec3(.90,.70,.70),c,sm(.1,.6,s.x.y))*(.30+.70*ao)*.8;s.em*=.7;}`);
  /* a lock: strands along it; a violet shade at its root, cream in the light, gold where the light comes through its end; f1.z sets it on end with light */
  M(6392, 'a lock of the mane', `vec3 p=s.p;${SIDE}float u=s.x.y,ac=s.x.x;vec3 T,B;tb(s,T,B);vec2 q=vec2(s.q.x*.21,s.q.y*.34);vec4 f=tx(1.,q),f2=tx(1.,q*vec2(1.6,2.2)+.37);float fn1=fine(s,7.);s.n=normalize(s.n-B*((f.y-.5)*1.25+(f2.y-.5)*.65)*fn1);nv=sat(dot(s.n,s.v));${ENV}
    float h=mix(.5,f.z*.62+f2.z*.48,mix(.35,1.,fn1)),id=s.c.x,dp=sat(s.c.y);vec3 hv=normalize(s.v+normalize(vec3(-.46,.50,.74)));float th1=dot(T,hv)+(h-.5)*.30,sp=pow(sqrt(max(0.,1.-th1*th1)),46.),sp2=pow(sqrt(max(0.,1.-pow(th1+.20,2.))),14.);
    vec3 lo1=mix(vec3(.37,.27,.33),vec3(.62,.36,.15),.25+.75*id),hi1=mix(vec3(1.03,1.0,1.0),vec3(1.06,.975,.87),id);float lt=sat(dot(s.n,normalize(vec3(-.46,.50,.74)))*.62+.42);vec3 c=mix(lo1,hi1,sat(-.22+1.25*h+.42*lt-.30*(1.-dp)+.20*u));c*=mix(vec3(.42,.24,.13),vec3(1.),sm(.0,.42,u));
    float thr=sm(.42,1.,u)*(.45+.55*pow(1.-nv,1.5)),ed=sm(.72,1.,ac)*sm(.25,.8,u);s.a=c*.47*(.08+.92*ao);s.ro=.62;s.sh=.12;s.ri=.35;
    s.em=c*(vec3(.075,.060,.105)*(.35+.65*sat(.5+.6*s.n.z)))*ao+(vec3(1.05,.98,.90)*sp*.34+vec3(.90,.62,.34)*sp2*.10)*(.25+.75*ao)*lt+vec3(1.55,.72,.17)*thr*.26*(.5+.5*h)+vec3(1.75,.90,.26)*ed*.22+two*c*.75+AM*(s.f1.z*.9+pu*.5)*(.25*f2.w+.9*ed*u+.6*sm(.8,1.,u));`,
    `{float a=uTm*2.1+aC.x*31.;P+=aN.xyz*(sin(a+x.y*4.)*.010*x.y+f1.z*.03*x.y*sin(uTm*31.+aC.x*60.));}`);
  M(6393, 'gold, hammered, worn bright on its edges; .2 a line of light', `float k=fract(s.id),e=s.x.x;vec3 p=s.p;${SIDE}if(k>.15){s.a=vec3(0.);s.ro=1.;s.ri=0.;float z1=.35+.65*pow(sat(dot(s.n,s.v)),2.);s.em=mix(GO*.8,HW*1.0,z1)*(.70+.45*s.f0.x+.8*pu);return;}vec3 T,B;tb(s,T,B);vec4 g0=tx(3.,s.p.yz*1.1+s.p.x*vec2(.7,.5));s.n=fold(s.n,B,s.q.y,.18);s.n=dent(s.n,T,B,g0.xy,.42);nv=sat(dot(s.n,s.v));${ENV}${AU}s.em=au*(.62+.66*e)+GO*pu*.10;s.a=mix(vec3(.11,.052,.016),vec3(.70,.43,.15),wr);s.me=.9;s.ro=.25;s.ri=.45;`);
  /* his feathers: blades of pearl, lavender at the quill, that go over into amber and end in white fire; veins that leave the quill aslant; a rim of light */
  M(6394, 'a feather: along, edge = how near its rim', `float e=s.x.x,u=s.x.y;vec3 p=s.p;${SIDE}vec3 T,B;tb(s,T,B);float sd=s.c.y,rw=s.c.x;vec4 t=tx(0.,vec2(s.q.x*.060,s.q.y*.10+sd)),n2=tx(2.,vec2(s.q.x*.050+sd,s.q.y*.09));
    float bx=s.q.x*1.35-e*1.55+.16*sin(s.q.y*5.),bh=h11(floor(bx)*1.7+sd*9.),bt=abs(fract(bx)-.5),barb=sm(.060,.014,bt)*(.30+.70*bh)*sm(.02,.20,e)*sm(1.04,.72,e*(1.-.2*bh)),hair=(vn(vec2((s.q.x-e*1.1)*26.,e*2.+sd*7.))-.5)*fine(s,18.);
    s.n=normalize(s.n+T*hair*.40+(T*.8-B*sign(s.q.y)*.4)*(fract(bx)-.5)*.16*fine(s,5.));nv=sat(dot(s.n,s.v));${ENV}
    float br=.5+.5*sin(s.t*1.4+s.q.x*.3+sd*6.),lt=dot(s.n,normalize(vec3(-.46,.50,.74)))*.5+.5,am=sat(.80*pow(u,4.5)+.62*sm(.50,1.,e)*sm(.10,.85,u)+.10*(n2.x-.5));
    vec3 pl=mix(vec3(.155,.130,.250),vec3(.66,.63,.74),sat(lt*1.10-.12+.22*(t.z-.5)+hair*.35)),c=mix(pl,vec3(.78,.46,.30)*(.40+.75*lt),sm(.06,.46,am));c=mix(c,vec3(1.22,.56,.115)*(.60+.50*lt),sm(.36,.74,am));c=mix(c,vec3(2.6,1.65,.60),sm(.74,1.06,am));
    float gv=.60+.35*s.f0.x+1.5*pu,run=sm(.94,1.,1.-abs(fract(u*.5-s.t*.21+sd*3.1)-.5)*2.)*sm(.05,.3,u);c+=mix(vec3(.40,.24,.10),AM*1.2,sm(.1,.7,u))*barb*(.55+.45*br)*gv+GO*(barb*run*.7+n2.z*run*.30)+AM*n2.w*pu*.8;
    c*=mix(.20,1.,sm(.0,.36,u));float rim=sm(.86,.97,e);c*=1.-.60*sm(.46,.82,e)*(1.-rim)*sm(1.05,.3,u);c+=mix(vec3(.80,.42,.12),GO*.9,sm(.1,.8,u))*rim*(.45+.75*sm(.0,.65,u))*(.7+.3*gv);
    s.a=vec3(.16,.13,.14)*(1.-am);s.me=.2;s.ro=.22;s.ri=.5;s.em=cap(c,2.5)*(.24+.76*ao)*.80+(E*.35+W*.70)*(.15+.85*fre)*(.3+.7*ao)+two*.25;s.al=mix(1.,.93,sm(.4,.9,u));`,
    `{float k=x.y*x.y;float a=uTm*2.3+aC.y*30.;P+=aN.xyz*sin(a)*.010*k;}`);
  M(6395, 'sinew between the plates: dark cords, a dull shine, light far down in them', `vec3 p=s.p;${SIDE}vec2 q=vec2(p.x*.55+p.z*.35,p.z*.55-p.x*.25+abs(p.y)*.5);float w=pf_(q*3.);float a=(q.y+w*.10)*15.,c=abs(fract(a)-.5)*2.,rb=sm(0.,.55,c);vec4 t=tx(1.,q*vec2(1.2,.9));s.n=normalize(s.n+vec3(0.,0.,1.)*(fract(a)-.5)*.7*fine(s,8.));nv=sat(dot(s.n,s.v));${ENV}s.a=mix(vec3(.020,.012,.026),vec3(.150,.098,.150),rb*(.45+.65*t.z));s.ro=.42;s.ri=.7;s.em=(E*.30+W*.30*t.z)*rb*(.15+.85*ao)*(.35+.65*fre)+two*.30+AM*(1.-rb)*(.10+.75*pu)*ao;`.replace('pf_(q*3.)', 'vn(q*7.)'));
  /* the ram's horn: thick rings, each worn pale on its lip and dark in its groove, a glow in the grooves of the inner side */
  M(6396, 'horn, ringed', `float u=s.x.y,r=s.x.x;vec3 p=s.p;${SIDE}vec3 T,B;tb(s,T,B);float an=s.q.y*6.2832,ins=sm(.1,.9,sin(an+.0)*-1.*.0+cos(an));vec4 t=tx(1.,vec2(s.q.y*3.,s.q.x*.11).yx*vec2(1.,1.)),g=tx(3.,vec2(s.q.x*.17,s.q.y*2.));s.n=dent(s.n,T,B,g.xy,.30*fine(s,6.));nv=sat(dot(s.n,s.v));${ENV}vec3 mc=chrome(rr);float gr=sm(.16,.0,r)+sm(.95,1.,r)*.5,lip=sm(.55,.90,r)*(1.-sm(.93,1.,r)),lt=sat(dot(s.n,normalize(vec3(-.46,.50,.74))));
    vec3 c=mix(vec3(.105,.082,.120),vec3(.40,.35,.43),sat(.25+.55*r+.45*(t.z-.5)));c=mix(c,vec3(.80,.74,.80),lip*.65);s.a=c*.62*(1.-.85*gr)*(.25+.75*ao);s.ro=.38;s.ri=.7;s.me=.15;s.em=(mc*c*.62+W*c*.80+c*vec3(.95,.88,.85)*lt*.40)*(1.-.9*gr)*(.25+.75*ao)+two*.85*(c+.12)+AM*gr*(.16+.95*sm(.2,.85,-cos(an)))*(.45+.45*s.f0.x+1.3*pu)*ao;`);
  /* a Thunder Heart: a white star, a cross and its diagonals, rings of light with dark cells between them; the colour's x: 1 the great one */
  M(6397, 'a reactor: a white heart, a cross, rings', `float r=length(s.q),an=atan(s.q.y,s.q.x);${SIDE}vec4 w1=tx(2.,vec2(an/6.2831853*2.,log(r+.08)*.42-s.t*.06)),w2=tx(2.,s.q*.36+.5+vec2(s.t*.013,-s.t*.010));float se=.7853982,b=abs(mod(an+.5*se,se)-.5*se)*r,b4=min(abs(s.q.x),abs(s.q.y));
    float ray=exp(-b*30.)*sm(1.02,.2,r),crs=exp(-b4*30.)*sm(1.,.1,r),spk=(1.-sm(.018,.040,b))*sm(.99,.95,r);float g1=1.-sm(.016,.036,abs(r-.36)),g2=1.-sm(.018,.040,abs(r-.64)),g3=1.-sm(.020,.045,abs(r-.92)),ti=(1.-sm(.10,.22,abs(fract(an/6.2831853*40.)-.5)))*step(.70,r)*step(r,.80);
    vec3 c=mix(vec3(2.1,.78,.080),vec3(.42,.105,.008),sm(.10,.95,r))*(.55+.55*w1.x+.45*w2.y);c+=AM*(w1.z*.8*sm(1.,.3,r)+w2.w*.30);c+=mix(GO,HW,.30)*(g1*.45+g2*.62+g3*.50+spk*.52+ti*.30);c+=mix(GO,HW,.6)*(ray*.35+crs*.55);c+=HW*(exp(-r*r*30.)*1.5+exp(-r*4.4)*.50);
    s.a=vec3(0.);s.ro=1.;s.ri=0.;s.em=c*(.50+.50*s.f0.x+.8*pu)*(1.-.75*sm(.94,1.,r));${ENV}s.em+=W*.12;`, null, true);
  /* the eye: gold that burns, a round pupil almost lost in the light, a dark ring, a wet shine */
  M(6398, 'the eyes: burning gold', `float v=s.q.y,u=s.x.y;vec2 q=vec2((u-.54)*2.55,v*.86);float r=length(q),an=atan(q.y,q.x),ir=.5+.5*sin(an*31.+5.*vn(vec2(an*3.,r*5.)))*sm(.10,.34,r);vec3 c=mix(vec3(7.4,5.0,1.9),vec3(5.0,1.75,.12),sm(.10,.46,r+.12*(ir-.5)));c=mix(c,vec3(1.15,.20,.008),sm(.46,.86,r));c*=.70+.55*ir*sm(.9,.2,r);c*=1.-.80*sm(.150,.085,r)*(1.-.35*s.f1.y);c=mix(c,vec3(.035,.012,.004),sm(.84,1.04,r)*.85);c+=vec3(6.,5.2,3.8)*exp(-dot(q-vec2(.16,.30),q-vec2(.16,.30))*60.)+vec3(3.,1.6,.4)*exp(-dot(q-vec2(-.22,-.30),q-vec2(-.22,-.30))*26.);c*=mix(1.,.40,sm(.80,1.,abs(v)));s.a=vec3(0.);s.ro=.3;s.ri=0.;s.em=c*(.40+.62*s.f1.y);${SIDE}${ENV}s.em+=W*.8;`, null, true);
  M(6399, 'a tooth, ivory; .1 a claw of gold, .2 a whisker', `float k=fract(s.id),u=s.x.y;vec3 p=s.p;${SIDE}if(k>.15){s.a=vec3(.9);s.em=vec3(.75,.68,.62)*(1.-.4*u);s.ro=.5;return;}${ENV}if(k>.05){${AU}vec4 g=tx(1.,vec2(u*.6,s.q.y*.8));s.a=vec3(.42,.25,.08);s.me=.8;s.ro=.20;s.ri=.6;s.em=au*(.75+.5*g.z)*mix(.55,1.05,sm(0.,.3,u))+W*.55+GO*(sm(.45,1.,u)*.20+pu*.35*u);return;}s.a=mix(vec3(.72,.58,.44),vec3(.98,.95,.90),sm(0.,.45,u));s.em=(E+W)*.24+s.a*vec3(.12,.10,.10)+AM*.18*(1.-u)*(.2+1.4*s.f0.w);s.ro=.20;s.ri=.7;`);
  M(6400, 'the inside of the mouth; .1 the tongue, .2 black lips', `float k=fract(s.id),u=s.x.y;vec3 p=s.p;${SIDE}${ENV}if(k>.15){s.a=vec3(.030,.022,.030);s.ro=.26;s.ri=.5;s.em=W*.10+E*.08*fre+facel(p,s.f1.y*.4,0.)*.10;return;}if(k>.05){vec4 t=tx(3.,s.q*vec2(1.2,.5));float md=sm(.10,.0,abs(s.q.y))*step(0.,s.n.z);s.a=mix(vec3(.60,.145,.150),vec3(.90,.34,.31),sat(.2+.6*u+.5*(t.z-.4)))*(1.-.4*md)*(.35+.65*ao);s.ro=.30;s.ri=.6;s.em=s.a*.16+W*.20+GO*s.f0.w*.35*(1.-u);return;}
    float rib=.5+.5*sin(s.q.x*13.);vec4 t=tx(2.,vec2(s.q.x*.3,s.q.y*.3)-vec2(s.t*.05*s.f0.w,0.));s.a=mix(vec3(.34,.070,.070),vec3(.62,.21,.19),rib*.6+.3*t.x)*mix(1.,.10,sm(.25,.95,u))*(.4+.6*ao);s.em=s.a*.12+W*.10+mix(AM,GO,.4)*s.f0.w*(.35+1.2*t.w+1.1*u);s.ro=.30;s.ri=.4;`);
  M(6401, 'the nose: dark, warm, wet', `vec3 p=s.p;${SIDE}vec4 t=tx(3.,p.yz*4.);s.n=normalize(s.n+vec3(t.x-.5,t.y-.5,0.)*.25*fine(s,20.));${ENV}s.a=mix(vec3(.030,.013,.010),vec3(.115,.045,.026),sat(.35+.6*s.n.z+.3*(t.z-.5)))*(.3+.7*ao);s.ro=.30;s.ri=.5;s.em=W*.20+E*.05;`);
  M(6402, 'light laid over: a Thunder Heart; .1 an eye, .2 the throat, .3 a turbine, .4 the crown\'s star', `float k=fract(s.id);vec2 q=s.q;float d=length(q),c;s.a=vec3(0.);s.ro=1.;s.ri=0.;
    if(k<.05){float st=exp(-abs(q.y)*34.)*exp(-abs(q.x)*3.6)+exp(-abs(q.x)*34.)*exp(-abs(q.y)*3.4);c=exp(-d*6.)*.30+exp(-d*2.8)*.12+st*.42;c*=.25+.62*s.f0.x+.6*s.f0.y;}else if(k<.15){c=exp(-d*7.5)*.52+exp(-length(q*vec2(.36,3.8))*5.0)*.52;c*=.42+.62*s.f1.y;}else if(k<.25){c=exp(-d*4.)*1.1*s.f0.w;}
    else if(k<.35){float st=exp(-abs(q.y)*44.)*exp(-abs(q.x)*4.6)+exp(-abs(q.x)*44.)*exp(-abs(q.y)*4.6);c=exp(-d*7.)*.20+exp(-d*3.)*.09+st*.34;c*=.35+.55*s.f0.x+.5*s.f0.y;}
    else{vec2 r2=vec2(q.x+q.y,q.x-q.y)*.7071;float st=exp(-abs(q.x)*46.)*exp(-abs(q.y)*2.6)+exp(-abs(q.y)*46.)*exp(-abs(q.x)*4.4)+.5*(exp(-abs(r2.x)*40.)*exp(-abs(r2.y)*7.)+exp(-abs(r2.y)*40.)*exp(-abs(r2.x)*7.));c=(exp(-d*7.)*.50+exp(-d*2.6)*.16+st*.80)*(.62+.40*s.f0.x+.5*s.f0.y+.06*sin(s.t*5.));}
    c*=1.-sm(.62,1.,d);if(abs(s.f1.w)>.4)c*=sat((1.-abs(s.f1.w))*1.7);s.em=mix(vec3(1.5,.52,.06),HW*1.05,sat(c*1.35-.15));s.al=sat(c)*.92;s.em*=sm(.018,.12,s.al);`, null, true);
  M(6403, 'the Crown of Leo: gold that is lit from within', `float e=s.x.x;vec3 p=s.p;${SIDE}vec3 T,B;tb(s,T,B);s.n=fold(s.n,B,s.q.y,.15);nv=sat(dot(s.n,s.v));${ENV}${AU}vec4 t=tx(2.,vec2(s.q.x*.03+s.t*.03,s.q.y*.2));s.a=vec3(.5,.3,.1);s.me=.9;s.ro=.25;s.ri=.5;s.em=au*1.05+mix(AM,GO,.5)*(.30*pow(e,3.)+.30*t.z*t.z)*(.45+.40*s.f0.x+.8*pu)+HW*s.c.x*.28;`);
})();
