/* ---------- HD (v720) · what Jörmungandr is made of (5440..5459), and the five sheets the GPU paints once for it ----------
   The vertex colour carries: x how far a plate ends in blue glass (1: all of it), y 1: it is engraved, z where on him (0 the head .. 1 the tail), along which a charge runs.
   f0: the reactor, the charge, how far it has run, the throat; f1: -, the eyes, the plates risen, > 0 going to water / < 0 come together out of it ---------- */
if (typeof HDJO !== 'undefined' && HDJO) (() => {
  const SHEET = `
float pv(vec2 i,vec2 n){return h21(mod(i,n)+.37);} vec2 pv2(vec2 i,vec2 n){return h22(mod(i,n)+.37);}
float pn(vec2 u,vec2 n){vec2 p=u*n,i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pv(i,n),pv(i+vec2(1,0),n),f.x),mix(pv(i+vec2(0,1),n),pv(i+vec2(1,1),n),f.x),f.y);}
float pf(vec2 u,vec2 n){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*pn(u+float(i)*.137,n);n*=2.;a*=.5;}return r*1.032;}
vec4 pc(vec2 u,vec2 n){vec2 p=u*n,i=floor(p),f=fract(p),k=vec2(0.),q=vec2(0.);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=pv2(i+g,n)*.86+.07,r=g+o-f;float d=dot(r,r);if(d<a){a=d;k=i+g;q=r;}}for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=vec2(x,y),o=pv2(i+g,n)*.86+.07,r=g+o-f;vec2 w=r-q;if(dot(w,w)>1e-5)b=min(b,dot(.5*(q+r),normalize(w)));}return vec4(sqrt(a),b,pv(k+7.,n),pv(k+13.,n));}
/* a wave that curls: the distance to a line that winds in on itself */
float curl(vec2 p,vec2 c,float r,float dir,float w){vec2 q=(p-c)*vec2(dir,1.);float a=atan(q.y,q.x),l=length(q),d=9.;for(int i=0;i<3;i++){float t=a+6.2831853*float(i),R=r*exp(-.30*t);if(t>-1.6&&t<9.)d=min(d,abs(l-R)-w*sqrt(max(R/r,0.)));}return d;}
float draw1(vec2 p){p.x=abs(p.x);vec2 q=vec2(p.x,p.y*2.3);float d=max(abs(p.x)-.026*sm(1.0,.1,p.y),max(.08-p.y,p.y-.92)*2.3);
  d=min(d,curl(q,vec2(.34,.52),.24,1.,.026));d=min(d,curl(q,vec2(.30,1.12),.20,1.,.023));d=min(d,curl(q,vec2(.22,1.62),.14,1.,.019));
  for(int i=0;i<3;i++){float y=.20+.23*float(i);float wv=q.y-2.3*y-.05*sin(p.x*11.+float(i));d=min(d,max(abs(wv)-.012,max(.10-p.x,p.x-.62)));}
  float bd=abs(p.x-.76)-.013;bd=max(bd,max(.12-p.y,p.y-.94)*2.3);d=min(d,bd);d=min(d,length(vec2(p.x,(p.y-.93)*2.3))-.055);return d;}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
float rune(vec2 p,float id){float h1=h11(id*3.1+1.),h2=h11(id*7.7+2.),h3=h11(id*5.3+4.),d=seg(p,vec2(0.,-.34),vec2(0.,.34));d=min(d,h1<.5?seg(p,vec2(0.,.30),vec2(.20,.08)):seg(p,vec2(0.,.05),vec2(-.20,.28)));d=min(d,h2<.4?seg(p,vec2(0.,-.02),vec2(.20,-.24)):h2<.7?abs(length(p-vec2(.0,-.10))-.15):seg(p,vec2(-.20,-.30),vec2(.0,-.06)));if(h3<.5)d=min(d,seg(p,vec2(-.17,.02+.2*h2),vec2(.17,.02+.2*h2)));return d;}
float HT(int l,vec2 u){
  if(l==0){float g=.44*pn(u,vec2(4.,24.))+.28*pn(u+.3,vec2(9.,57.))+.14*pn(u+.6,vec2(18.,120.));vec4 c=pc(u+.5,vec2(9.));float ch=step(.82,c.z)*sm(.15,.05,c.x+.10*(pn(u,vec2(48.))-.5));vec4 k=pc(u+vec2(pf(u,vec2(5.))-.5,pf(u+.5,vec2(5.))-.5)*.10,vec2(5.,4.));float cr=sm(.030,.004,k.y)*sm(.46,.62,pf(u+.21,vec2(4.)));return g*.75-ch*.55-cr*.8;}
  if(l==1){float d=draw1(vec2(u.x*2.-1.,u.y));return sm(.030,-.010,d)-.55*sm(.075,.03,d)*sm(.0,.03,d);}
  if(l==3){vec4 c=pc(u+.02*vec2(pn(u,vec2(20.)),pn(u+.4,vec2(20.))),vec2(13.)),c2=pc(u+.37,vec2(29.));return .50*sm(.0,.55,c.x)+.22*sm(0.,.5,c2.x)+.18*pn(u,vec2(6.,150.))*sm(.4,.6,pn(u+.2,vec2(5.)))-.5*sm(.62,.80,pf(u+.7,vec2(9.)));}
  return 0.;}
vec4 sheet(int l,vec2 u){float e=.0016;vec2 g=l==0||l==1||l==3?vec2(HT(l,u+vec2(e,0.))-HT(l,u-vec2(e,0.)),HT(l,u+vec2(0.,e))-HT(l,u-vec2(0.,e)))/(2.*e):vec2(0.);
  if(l==0){float w=.52*pf(u,vec2(3.,4.))+.30*pn(u,vec2(3.,24.))+.18*pn(u+.3,vec2(8.,57.));vec4 k=pc(u+vec2(pf(u,vec2(5.))-.5,pf(u+.5,vec2(5.))-.5)*.10,vec2(5.,4.));float cr=sm(.032,.006,k.y)*sm(.46,.62,pf(u+.21,vec2(4.)));return vec4(.5+g*vec2(.018,.006),sat((w-.5)*1.9+.5),cr);}
  if(l==1){float d=draw1(vec2(u.x*2.-1.,u.y));return vec4(.5+g*vec2(.010,.022),sm(-.02,.16,d),sm(.020,-.004,d));}
  if(l==2){/* cut crystal: long panes, the light caught in their edges; between them fine threads like the veins of a leaf */ vec2 w=u+vec2(pf(u,vec2(4.,3.))-.5,pf(u+.5,vec2(4.,3.))-.5)*.07;vec4 c=pc(w,vec2(4.,7.)),d=pc(w+.31,vec2(11.,19.)),f=pc(w+.77,vec2(26.,40.));vec2 t=(vec2(c.z,c.w)-.5)*.60+(vec2(d.w,d.z)-.5)*.34;float ln=max(sm(.045,.006,c.y),max(.62*sm(.050,.008,d.y)*step(.30,d.z),.26*sm(.060,.012,f.y)*step(.5,f.w)));t+=.22*sm(.10,.02,c.y)*vec2(c.z-.5,.5-c.w);return vec4(.5+t,sat(.16+.54*c.z+.30*d.w+.35*(pn(u,vec2(3.,36.))-.5)),ln);}
  if(l==3){float w=pf(u+.7,vec2(9.));return vec4(.5+g*.016,sat(.25+.9*HT(3,u)+.25*(pf(u,vec2(5.))-.5)),sm(.56,.76,w));}
  /* 4: the water's own light: a net of caustics (z), soft foam (w), and in x the signs, eight in a row */
  vec2 q=u*vec2(8.,1.);float id=floor(q.x),dr=rune((vec2(fract(q.x),u.y)-.5)*vec2(1.,1.25),id+1.);vec2 w=u+vec2(pn(u,vec2(5.))-.5,pn(u+.4,vec2(5.))-.5)*.12;vec4 a=pc(w,vec2(6.)),b=pc(w*1.+.43,vec2(9.));float cs=pow(sat(1.-a.y*3.4),3.)*.75+pow(sat(1.-b.y*3.0),3.)*.45;return vec4(sm(.050,.022,dr),sm(.14,.02,dr),sat(cs),pf(u+.6,vec2(7.)));}
`;
  const OWN = `
vec4 tx(float l,vec2 u){return texture(uTx,vec3(u,l));}
void tb(S s,out vec3 T,out vec3 B){vec3 p1=dFdx(s.w),p2=dFdy(s.w);vec2 a=dFdx(s.q),b=dFdy(s.q);vec3 r1=cross(p2,s.n),r2=cross(s.n,p1);T=r1*a.x+r2*b.x;B=r1*a.y+r2*b.y;T*=inversesqrt(max(dot(T,T),1e-14));B*=inversesqrt(max(dot(B,B),1e-14));}
vec3 dent(vec3 n,vec3 T,vec3 B,vec2 g,float k){return normalize(n-(T*(g.x-.5)+B*(g.y-.5))*k);}
vec3 cap(vec3 c,float m){float x=max(c.r,max(c.g,c.b));return x>m?c*((m+(x-m)*.22)/x):c;}
vec3 fold(vec3 n,vec3 B,float y,float k){return normalize(n+B*clamp(y*14.,-1.,1.)*k);}
const vec3 AQ=vec3(.065,.40,1.60),WH=vec3(1.15,2.15,3.3),HW=vec3(.40,1.50,3.4);
`;
  AF_ART.dress('jorm', { n: 5, size: 384, tex: SHEET, lib: OWN, relief: true });
  /* pu: the charge that runs along him; ca: the light of the water under him, moving on what looks down */
  const SIDE = `float nv=sat(dot(s.n,s.v)),ao=s.x.w*s.x.w,pu=s.f0.y*(exp(-pow((s.c.z-s.f0.z)*11.,2.))*1.3+.30*sm(.0,.12,s.f0.z-s.c.z));float ca=tx(4.,s.w.xy*.21+vec2(s.w.z*.13+s.t*.012,-s.w.z*.17+s.t*.017)).z*tx(4.,s.w.yx*.17-vec2(s.w.z*.11-s.t*.014,s.w.z*.15)+.4).z*2.6;`;
  /* the world he mirrors: a deep blue night, two soft windows of moonlight, the bright sea below */
  const ENV = `vec3 rr=reflect(-s.v,s.n);float up=rr.z;vec3 E=mix(vec3(.030,.120,.330),mix(vec3(.016,.030,.095),vec3(.13,.21,.44),sm(.1,.95,up)),sm(-.35,.12,up));float wd=dot(rr,normalize(vec3(-.48,.46,.75))),st0=dot(rr,vec3(.69,.72,0.));vec3 W=vec3(1.02,1.12,1.26)*(sm(.74,.93,wd)*((1.-sm(.045,.085,abs(st0)))*2.6+(1.-sm(.016,.045,abs(st0-.20)))*1.4)+sm(.60,.98,wd)*.16);float fre=pow(1.-nv,4.),dn=sat(.45-.55*s.n.z);vec3 two=(vec3(.30,.95,1.75)*sat(.30-.8*s.n.z+.5*s.n.x)+vec3(.35,.55,1.3)*sat(-.2-s.n.x))*(.03+.97*pow(1.-nv,1.8))*ao+AQ*ca*dn*ao*.42;`;
  const AU = `vec4 gt=tx(3.,s.p.xy*.9+vec2(s.p.z*.55,s.p.z*.8));float wr=sat(.34+.62*gt.z-.30*(1.-ao));vec3 AF=mix(vec3(.24,.080,.014),vec3(2.10,1.00,.17),wr*(1.-.45*gt.w));vec3 Eg=mix(E,vec3(dot(E,vec3(.3,.4,.3))),.50);vec3 au=(Eg*2.3+W*vec3(1.05,1.,.82)*3.1+vec3(.15,.13,.13)*(.25+.75*sat(s.n.z+.25)))*AF*(.18+.82*ao)+two*AF*.9+AF*fre*.30*ao;`;
  /* going to water, or coming together out of it: a ragged edge that climbs, bright as a wave's */
  const EAT = `float eq=1.,ew=-1.;if(abs(s.f1.w)>.001){eq=fb(s.p*2.6+2.)*.62+vn(s.p*13.)*.20+.18*s.x.y;ew=abs(s.f1.w)*1.14-.10;if(eq<ew){s.al=0.;return;}}`;
  const TAIL = `if(abs(s.f1.w)>.001){float ed=sm(.16,0.,eq-ew);s.em=mix(s.em,vec3(.10,.55,1.5)+WH*sm(.05,0.,eq-ew),ed);s.a*=1.-ed;}`;
  const M = (id, n, g, v, bare) => AF_ART.mat(id, { n, g: bare ? g : `${EAT}${g.replace(/return;/g, `{${TAIL}return;}`)}${TAIL}`, v });

  /* blue glass: what the ends of his plates, the belly and the stones are made of. t 0 deep .. 1 where the light comes through */
  const GLS = `vec4 a1=tx(2.,vec2(s.q.x*.11,s.q.y*.30)+.07),a2=tx(2.,vec2(s.q.x*.23,s.q.y*.55)+.4);`;
  const glass = t => `(ramp(vec3(.003,.014,.115),vec3(.022,.170,.82),vec3(.50,1.30,2.45),sat(${t}))*(.45+.75*sat(dot(s.n,normalize(vec3(-.42,.46,.78)))*.7+.35))*(.55+.90*a1.z)+AQ*a1.w*.75+vec3(.5,1.4,2.2)*a2.w*.42+(E*.6+W*.7)*(.22+fre))`;
  M(5440, 'a plate of white ceramic: along, edge = its thread of gold; .1 the dark back of it, .2 the bone of the skull', `float k=fract(s.id),e=s.x.x,u=s.x.y;vec3 p=s.p;${SIDE}vec3 T,B;tb(s,T,B);float ay=abs(s.q.y);
    if(k>.05&&k<.15){vec4 t=tx(0.,vec2(s.q.x*.09,s.q.y*.5));s.a=vec3(.014,.022,.060)*(.4+t.z);s.em=AQ*(.030*t.w+.05*pu);s.ro=.6;s.ri=.4;s.me=.1;return;}
    if(k>.15){vec4 t=tx(0.,vec2(p.x*.55+p.y*.3,p.z*1.1+p.y*.9)),t2=tx(0.,vec2(p.x*1.6,p.z*2.6));s.n=dent(s.n,vec3(1.,0.,0.),vec3(0.,0.,1.),t.xy,.35);nv=sat(dot(s.n,s.v));${ENV}
      vec3 cb=mix(vec3(.030,.045,.170),vec3(.66,.73,.88),sat(.05+.85*t.z+.35*(t2.z-.5)))*mix(.25,1.,ao);cb=mix(cb,vec3(.10,.13,.34),t.w*.55);cb=mix(cb,vec3(.07,.10,.30),sm(.85,1.7,s.q.y)*.55);s.a=cb;s.ro=.34;s.ri=.8;s.em=(E*.22+W*.26*(.3+t.z))*(.2+.8*ao)*(.45+.55*fre)+E*fre*.5*ao+two*(cb*1.2+.05)+AQ*.10*s.f0.w*sm(.6,.0,length(p.xy-vec2(.4,0.)));return;}
    vec4 t=tx(0.,vec2(s.q.x*.105,s.q.y*.34+floor(s.q.x*.025)*.31)),o=tx(1.,vec2(s.q.y*.5+.5,u));${GLS}float far1=1.-sm(30.,120.,s.px),gd=sm(.50+.16*far1,.66+.16*far1,e)*(1.-.35*far1),orn=step(.5,s.c.y),eg=o.w*orn*fine(s,11.)*(1.-gd);
    float bl=sat(s.c.x)*sm(mix(.62,-.25,s.c.x*s.c.x),mix(1.12,.30,s.c.x*s.c.x),u+.26*(t.z-.5)+.10*ay);
    s.n=fold(s.n,B,s.q.y,.34*(1.-gd));s.n=dent(s.n,T,B,mix(t.xy,a1.xy,bl),mix(.70,1.0,bl)*(1.-gd));if(orn>.5)s.n=dent(s.n,B,T,o.xy,.9*(1.-gd)*fine(s,7.)*(1.-bl));nv=sat(dot(s.n,s.v));${ENV}${AU}
    float pf0=sat(-.10+1.18*pow(u,.9)+.60*(t.z-.5));vec3 cb=mix(vec3(.018,.030,.130),vec3(.94,.97,1.03),pf0*pf0*(3.-2.*pf0));cb=mix(cb,cb*vec3(.26,.36,.74),sm(.30,1.,ay)*.70);cb=mix(cb,vec3(.07,.10,.32),t.w*.55*(1.-gd));cb*=mix(1.,.62,orn*(1.-o.z)*(1.-eg)*fine(s,11.));cb*=mix(.20,1.,ao)*(1.-.10*far1);
    vec3 gz=(E*.20+W*(.34-.16*far1)*(.25+t.z)*(.3+.7*pf0))*(.06+.94*ao)*(.36+.64*fre)+E*fre*.42*ao+two*(cb*1.3+.05)+AQ*(t.w*.30+.5*(1.-sm(0.,.25,u)))*pu;
    vec3 gb=${glass('.18+.62*u+.40*(a1.z-.45)+.35*pu')}*(.35+.65*ao)*(.62+.35*s.f0.x+.8*pu);
    gd=max(gd,eg*.92);s.a=mix(mix(cb,vec3(.02,.05,.12),bl),vec3(.32,.19,.07),gd);s.me=gd*.85;s.ro=mix(mix(.30,.14,bl),.28,gd);s.ri=mix(.8,.4,gd);s.em=mix(mix(gz,gb,bl),au+AQ*pu*eg*1.2,gd);`,
    `P+=aN.xyz*f1.z*.045*x.y*x.y;`);
  M(5441, 'the hide under the plates: small dark scales, the sea shining in their seams', `vec3 p=s.p;${SIDE}vec2 g=vec2(s.q.x*3.,s.q.y*7.);g.y+=.5*mod(floor(g.x),2.);vec2 f=fract(g)-.5;float d=length(f*vec2(.9,1.)),in1=sm(.52,.30,d),bel=s.x.x;vec4 t=tx(0.,vec2(s.q.x*.05,s.q.y*.5));s.n=normalize(s.n+.0);nv=sat(dot(s.n,s.v));${ENV}
    float fl=tx(4.,vec2(s.q.x*.055-s.t*.035,s.q.y*.45+.2)).z*1.2+.7*tx(4.,vec2(s.q.x*.033-s.t*.055,s.q.y*.8+.6)).z;s.a=mix(vec3(.004,.008,.040),vec3(.022,.044,.150),in1*(.4+.7*t.z));s.em=(E*.20+W*.22*t.z)*(.2+.8*ao)*(.4+.6*fre)+two*.25+AQ*((1.-in1)*(.16+.42*bel)+fl*(.10+.62*bel*bel))*(.55+.40*s.f0.x+1.6*pu)*(.35+.65*ao);s.ro=.30;s.ri=.8;`);
  M(5442, 'old brass and gold, worn bright on its edges; .2 a line of light', `float k=fract(s.id),e=s.x.x;vec3 p=s.p;${SIDE}if(k>.15){s.a=vec3(0.);s.ro=1.;s.ri=0.;float z1=pow(sat(dot(s.n,s.v)),2.);s.em=mix(AQ*1.1,HW*1.25,z1)*(.75+.5*s.f0.x+.6*pu);return;}vec3 T,B;tb(s,T,B);vec4 g0=tx(3.,s.p.yz*1.1+s.p.x*vec2(.7,.5));s.n=fold(s.n,B,s.q.y,.18);s.n=dent(s.n,T,B,g0.xy,.42);nv=sat(dot(s.n,s.v));${ENV}${AU}s.em=au*(.62+.66*e);s.a=mix(vec3(.09,.045,.018),vec3(.62,.38,.15),wr);s.me=.9;s.ro=.25;s.ri=.45;`);
  /* the feathers: deep at the quill, clear toward the point; the threads in them carry light, their rim is sharp and bright. The ground is seen through a little */
  M(5443, 'a feather of veined crystal: along, edge = how near its rim', `float e=s.x.x,u=s.x.y;vec3 p=s.p;${SIDE}vec3 T,B;tb(s,T,B);vec4 a=tx(2.,vec2(s.q.x*.070,s.q.y*.22+.1)),b=tx(2.,vec2(s.q.x*.17+.4,s.q.y*.50+.7));vec2 pv1=vec2(dot(s.v,T),dot(s.v,B))*.05;vec4 par=tx(2.,vec2(s.q.x*.070,s.q.y*.22+.1)+pv1+.13);
    s.n=dent(s.n,T,B,mix(a.xy,b.xy,.35),1.15);nv=sat(dot(s.n,s.v));${ENV}float sd=s.c.y,br=.5+.5*sin(s.t*1.5+s.q.x*.35+sd*6.);
    /* barbs: threads that leave the quill slantwise and run to the rim */ float bx=s.q.x*1.55-e*1.35+.20*sin(s.q.y*6.),bt=abs(fract(bx)-.5),bh=h11(floor(bx)*1.7+sd*9.),barb=sm(.055,.012,bt)*(.25+.75*bh)*sm(.02,.25,e)*sm(1.05,.75,e*(1.-.2*bh));
    float t0=sat(.06+.80*u+.42*(a.z-.45)+.20*(b.z-.5)+.16*e-.10*(1.-s.c.x)),run=sm(.93,1.,1.-abs(fract(u*.55-s.t*.23+sd*3.1+s.c.z)-.5)*2.)*sm(.05,.3,u);
    float fc0=dot(s.n,normalize(vec3(-.42,.46,.78)));vec3 c=ramp(vec3(.006,.013,.090),vec3(.040,.150,.72),vec3(.92,1.28,2.05),t0)*(.40+.90*sat(fc0*.75+.35))*(.45+.95*b.z);c+=vec3(.07,.06,.30)*sm(.5,.85,a.z)*(1.-u);
    float gv=.62+.40*s.f0.x+1.6*pu;c+=AQ*(a.w*(.25+.75*sm(.0,.6,u))*.95+barb*.95+b.w*.22)*(.60+.45*br)*gv+WH*(barb*run*1.1+a.w*run*.8)+AQ*par.w*.20*u;c+=AQ*exp(-e*9.)*sm(.9,.1,u)*.35*gv;
    float rim=sm(.88,.98,e);c*=1.-.72*sm(.55,.84,e)*(1.-rim)*sm(1.1,.3,u);c+=mix(vec3(.30,.70,1.75),WH*.80,u)*rim*(.30+.85*sm(.0,.65,u));c*=mix(.25,1.,sm(.0,.34,u));
    s.a=vec3(.015,.030,.060);s.me=.15;s.ro=.16;s.ri=.6;s.em=cap(c,2.1)*(.30+.70*ao)+(E*.45+W*.55)*(.12+.88*fre)*(.3+.7*ao)+two*.14;s.al=mix(.99,.84+.14*sat(rim+a.w+barb),sm(.18,.7,u)*(1.-fre*.8));`,
    `{float k=x.y*x.y;float a=uTm*2.6+aC.y*30.+aC.z*5.;P+=aN.xyz*sin(a)*.012*k;}`);
  M(5444, 'a stone of blue glass', `vec3 p=s.p;s.q=p.xy*3.+p.z;${SIDE}s.n=flat_(s);nv=sat(dot(s.n,s.v));${ENV}${GLS}s.a=vec3(.02,.05,.10);s.ro=.10;s.ri=.6;s.em=${glass('.45+.35*(a1.z-.4)+.3*s.x.x')}*(.7+.45*s.f0.x)+vec3(.6,.8,1.)*fre*.6+W*.8;`);
  M(5445, 'the eyes: light, a slit in it, a wet shine', `float v=s.q.y,u=s.x.y;vec2 q=vec2((u-.46)*2.6,v*.98);float r=length(q),an=atan(q.y,q.x),ir=.5+.5*sin(an*17.+4.*vn(vec2(an*3.,r*5.)));float sl=sm(.085,.035,abs(q.x+.02*sin(v*3.))*(1.+.8*v*v))*sm(.95,.55,abs(v));s.a=vec3(0.);s.ro=.3;s.ri=0.;vec3 c=mix(vec3(.9,4.2,9.0),vec3(.05,.60,3.6),sat(r*1.15-.10+.20*(ir-.5)));c=mix(c,vec3(.04,.35,1.6),sl*.55);c*=mix(1.,.40,sm(.82,1.,abs(v)));s.em=c*(.60+.70*s.f1.y);${SIDE}${ENV}s.em+=W*1.1;`, null, true);
  M(5446, 'a tooth, ivory; .1 the tongue', `float k=fract(s.id),u=s.x.y;vec3 p=s.p;${SIDE}${ENV}if(k>.05){float a=vn(p*26.);s.a=mix(vec3(.20,.10,.34),vec3(.46,.26,.66),a)*(.6+.5*u);s.em=s.a*.35+W*.35+AQ*.9*s.f0.w*(1.-u);s.ro=.22;s.ri=.8;return;}s.a=mix(vec3(.60,.62,.72),vec3(.95,.95,.96),u);s.em=(E+W)*.22+AQ*.22*(1.-u)*(.4+1.6*s.f0.w);s.ro=.22;s.ri=.8;`);
  M(5447, 'the inside of the mouth: dark, and what gathers in the throat', `float u=s.x.y;vec3 p=s.p;${SIDE}vec4 t=tx(2.,vec2(s.q.x*.4,s.q.y*.4)-vec2(s.t*.05*s.f0.w,0.));${ENV}s.a=mix(vec3(.030,.018,.085),vec3(.10,.06,.24),t.z);s.em=s.a*.30+W*.18+mix(AQ,WH,.3)*s.f0.w*(.35+.9*t.w+.8*u)+AQ*.10*(1.-u);s.ro=.30;s.ri=.5;`);
  /* the star in a wheel: a white heart, eight rays, rings, ticks; colour x 1: the great one of the breast; .1 a small one */
  M(5448, 'a core: a white heart, rays, rings', `float r=length(s.q),an=atan(s.q.y,s.q.x),k=fract(s.id);${SIDE}vec4 w1=tx(2.,vec2(an/6.2831853*2.,log(r+.08)*.42-s.t*.05)),w2=tx(4.,s.q*.36+.5+vec2(s.t*.010,-s.t*.013));float se=.7853982,b=abs(mod(an+s.t*.05+.5*se,se)-.5*se),b2=abs(mod(an-s.t*.05,se)-.5*se);
    float ray=exp(-b*r*46.)*sm(1.,.12,r)+.55*exp(-b2*r*70.)*sm(.72,.1,r),hz=exp(-abs(s.q.y)*26.)*exp(-abs(s.q.x)*1.6)+exp(-abs(s.q.x)*26.)*exp(-abs(s.q.y)*1.6);float rg1=(1.-sm(.010,.030,abs(r-.44))),rg2=1.-sm(.008,.026,abs(r-.68)),rg3=1.-sm(.010,.026,abs(r-.90)),ti=(1.-sm(.10,.22,abs(fract(an/6.2831853*32.)-.5)))*step(.74,r)*step(r,.85);
    vec3 c=mix(vec3(.10,.48,1.55),vec3(.006,.045,.290),sm(.0,.95,r))*(.55+.75*w1.z+.5*w2.z);c+=AQ*(w1.w*.35*sm(1.,.3,r)+w2.z*.45*sm(1.,.5,r));c+=mix(AQ*1.3,WH,.35)*(rg1*.60+rg2*.80+rg3*.55+ti*.45);c+=mix(AQ,HW,.65)*ray*.95+HW*hz*.65;c+=HW*(exp(-r*r*34.)*1.25+exp(-r*5.)*.35);
    s.a=vec3(0.);s.ro=1.;s.ri=0.;c+=HW*exp(-r*r*9.)*.45;s.em=c*(.56+.55*s.f0.x+.9*pu)*(1.-.70*sm(.90,1.,r));${ENV}s.em+=W*.16;`, null, true);
  M(5449, 'light laid over: the breast; .1 an eye, .2 the throat, .3 a wheel, .4 a lantern', `float k=fract(s.id);vec2 q=s.q;float d=length(q),c;s.a=vec3(0.);s.ro=1.;s.ri=0.;if(k<.05){float st=exp(-abs(q.y)*36.)*exp(-abs(q.x)*3.6)+exp(-abs(q.x)*36.)*exp(-abs(q.y)*3.4);c=exp(-d*7.)*.30+exp(-d*2.8)*.14+st*.55;c*=.25+.72*s.f0.x+.5*s.f0.y;}else if(k<.15){c=exp(-d*6.)*1.0+exp(-length(q*vec2(.45,3.2))*4.)*.60;c*=.55+.60*s.f1.y;}else if(k<.25){c=exp(-d*4.)*1.1*s.f0.w;}else if(k<.35){float st=exp(-abs(q.y)*44.)*exp(-abs(q.x)*4.6)+exp(-abs(q.x)*44.)*exp(-abs(q.y)*4.6);c=exp(-d*7.)*.25+exp(-d*3.)*.10+st*.40;c*=.35+.55*s.f0.x+.4*s.f0.y;}else{float st=exp(-abs(q.y)*40.)*exp(-abs(q.x)*5.)+exp(-abs(q.x)*40.)*exp(-abs(q.y)*4.);c=(exp(-d*4.4)*.42+st*.40)*(.88+.12*sin(s.t*3.+s.x.x*20.));}c*=1.-sm(.62,1.,d);if(abs(s.f1.w)>.4)c*=sat((1.-abs(s.f1.w))*1.7);s.em=mix(vec3(.06,.42,1.6),HW*1.1,sat(c*1.35-.15));s.al=sat(c)*.92;s.em*=sm(.018,.12,s.al);`, null, true);
  M(5450, 'a band with the water signs cut into it, light in them', `vec3 p=s.p;${SIDE}vec4 r1=tx(4.,vec2(s.q.x*.125,sat(s.q.y*.5+.5)));${ENV}${AU}float on=.55+.45*sin(s.t*1.3-s.q.x*.9)+2.*pu;s.a=mix(vec3(.05,.07,.16),vec3(.02),r1.x);s.em=(E*.5+W*.6)*(1.-r1.y)*(.3+.7*ao)+AQ*r1.y*.55*(.6+on)+WH*r1.x*(.35+.55*on);s.ro=.35;s.ri=.5;s.me=.3;`);
  M(5451, 'the crystal in a lantern', `vec3 p=s.p;s.q=vec2(p.x+p.y,p.z)*4.;${SIDE}s.n=flat_(s);nv=sat(dot(s.n,s.v));${ENV}vec4 a1=tx(2.,s.q*.3+vec2(0.,s.t*.03));float h=exp(-pow((s.x.y-.45)*3.2,2.));s.a=vec3(.02);s.ro=.1;s.ri=.5;s.em=mix(AQ*1.1,HW,sat(h*.9+.5*a1.w-.15))*(.65+.85*h)*(.7+.35*s.f0.x)+W*.3+vec3(.4,.7,1.)*fre*.6;`);
})();
