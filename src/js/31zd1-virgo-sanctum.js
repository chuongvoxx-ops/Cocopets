/* ---------- HD · VIRGO_SANCTUM: Gabriel's Sanctum of Mercy (20zc), a rose window lying in the sky ----------
   One model (31v0b), painted once behind the loading screen: eight petals of stained glass lit from under, leaded in gold (the eight of Eden Reborn, 20zc2: each 45 degrees, the first due east), halo wheels sunk between them,
   the Virgin's sign in the heart, a coping of pearl with a lit groove, gratings over the light; under the rim an arcade of tall windows and a hanging dome of ribbed marble with crystal lamps; the bridge to the hall, its rails, its runner of glass.
   Tiles from the sanctum's middle, 20zc's BA (x right, y toward the eye, z up). ---------- */
var VIRGO_SANCTUM = (() => {
  if (typeof GATE_DEEP === 'undefined' || !GATE_DEEP) return null;
  const BA = { x: 22, y: 13.5 }, PX = 62, R = { x: -12.6, y: -12.2, w: 25.2, h: 30.4 };
  /* words both halves of Virgo's gate use (31zd2 too) */
  const WORDS = `
const vec3 ROS=vec3(1.55,.30,.66),GLD=vec3(1.55,.78,.26),RGO=vec3(.66,.33,.20),PEA=vec3(1.5,1.15,1.2);
/* the Virgin's sign, a stroke w wide, 1 from its middle to its top */
float virgin(vec2 p,float w){ float d=min(min(seg(p,vec2(-.62,-.42),vec2(-.62,.52)),seg(p,vec2(-.20,-.42),vec2(-.20,.52))),seg(p,vec2(.22,-.42),vec2(.22,.45))); vec2 a=p-vec2(-.41,-.42); d=min(d,a.y<0.?abs(length(a)-.21):9.); a=p-vec2(.01,-.42); d=min(d,a.y<0.?abs(length(a)-.21):9.); a=p-vec2(.47,.45); d=min(d,a.y>0.?abs(length(a)-.25):9.); d=min(d,length(p-vec2(-.74,-.50))-.01); a=(p-vec2(.40,.02))*vec2(1.,.80); a=rot(.35)*a; float e=abs(length(a*vec2(1.,.72))-.30); d=min(d,a.x>-.16?e:9.); return d-w; }
float heart(vec2 p,float r){ p/=r; p.x=abs(p.x); p.y=-p.y+.05; float d=(p.y+p.x>1.)?length(p-vec2(.25,.75))-.3536:min(length(p-vec2(0.,1.)),length(p-.5*max(p.x+p.y,0.)))*sign(p.x-p.y); return d*r; }
/* a petal lying along x, l half its length, w half its width */
float petal(vec2 p,float l,float w){ float k=(l*l-w*w)/(2.*w); return length(vec2(abs(p.y)+k,p.x))-(k+w); }
/* glass: its colour by its pane's number */
vec3 dawn(float t){ return ra(vec3(.16,.07,.62),vec3(.62,.06,.56),vec3(1.10,.13,.34),vec3(1.25,.42,.30),vec3(1.30,.86,.52),sat(t)); } vec3 pane(float h){ return h>.93?vec3(.20,.34,1.05):dawn(h*1.05); }
float lancet(vec2 p,float w,float h){ p.x=abs(p.x); return p.y<h?max(p.x-w,-p.y):length(p-vec2(-w,h))-2.*w; }
`;
  const HEAD = WORDS + `
float brg(vec2 p){ return max(abs(p.x)-2.42,max(9.5-p.y,p.y-15.6)); }
float outs(vec2 p){ return min(length(p)-10.95,brg(p)); }
/* the eight petals: local place in the nearest, its number */
vec2 pet(vec2 p,out float i){ return pm(p,8.,i)-vec2(5.95,0.); }
/* the leads of a petal's glass: a vein down its middle, others branching off, a row of panes along its edge; h a pane's number */
float leads(vec2 w,float e,out float h){ float v=abs(w.y),d=v; float s=(w.x+v*1.15)/.78,f=abs(fract(s)-.5)*.78/1.52; d=min(d,.39/1.52-f); float in1=abs(e+.42); d=min(d,in1); h=h2(vec2(floor(s)+(w.y>0.?7.:0.),e>-.42?3.:1.)); return d; }
`;
  const MAP = `
 vec2 p=q.xy; float z=q.z; if(z>1.)return z-.82; float r=length(p),o=outs(p); if(o>2.6)return o-2.3; float D=10.95-r,bx1=abs(p.x),bd=brg(p); bool br=p.y>9.&&bx1<3.; float a=atan(p.y,p.x);
 float i; vec2 w=pet(p,i); float pe=petal(w,3.18,1.72); float j; vec2 v=pm(rot(TA/16.)*p,8.,j)-vec2(8.05,0.); float er=length(v);
 float h=0.; if(!br&&D<.46)h=.10; if(r<2.36)h=.02; put(max(max(o,z-h),-.22-z),!br&&D<.46?2.:r<2.36?3.:br&&r>10.3?1.3:1.);
 if(z<.15||o>-.3){
 /* ---- under the rim: an arcade of tall windows, a hanging dome ---- */
 if(z<.2&&r-10.95>-3.6&&p.y>-2.){ float s=a/TA*48.,sx=(fract(s)-.5)*1.43,si=floor(s),oo=r-10.95; put(max(max(oo+.04,abs(z+.25)-.045),-oo-.4),3.5); put(max(max(oo+.12,z+.12),-.66-z),7.); { float tx=mod(s*3.,1.)-.5; put(max(length(vec2(tx*.47,z+.48))-.12,max(oo+.02,-oo-.3)),3.5); }
  put(max(max(oo+.24,z+.6),-2.75-z),7.); { vec2 l=vec2(sx,-(-z-2.55)); float la=lancet(vec2(sx,z+2.50),.40,1.05),lb=la-.085; put(max(max(lb,oo+.13),-oo-.5),2.); cut(max(la,-(oo+.52))); put(max(la+.01,abs(oo+.44)-.04),9.); float ld=min(min(abs(sx),abs(z+1.42)),abs(length(vec2(sx,z+1.15))-.17)); put(max(max(la,ld-.018),abs(oo+.36)-.03),3.5); put(max(abs(la)-.022,abs(oo+.11)-.03),3.5); }
  put(max(max(abs(abs(sx)-.715)-.10,abs(oo+.10)-.15),abs(z+1.72)-1.06),2.); put(cone(vec3((abs(sx)-.715),oo+.02,-(z+2.80)),.10,.02,.42),3.5); put(max(max(oo+.0,abs(z+2.80)-.085),-oo-.8),2.); put(max(max(oo-.02,abs(z+2.96)-.05),-oo-.8),3.5);
  /* the dome */ float dn=-3.-z,k=sat(dn/4.2),rb1=abs(fract(s*.5)-.5)*2.86; float f=.30+3.6*(1.-sqrt(max(0.,1.-k*k))); float rib=.13*sm(.20,.06,rb1); put(max(max(oo+f-rib,z+2.95),-7.2-z)*.80,rb1<.11?2.:7.2); if(rb1<.055)put(max(abs(oo+f-rib-.01)-.02,z+2.95)*.8,3.5); { float rw=mod(dn,1.05)-.52; vec2 ow=vec2(rb1-1.43+.0,rw*1.1); float od=length(vec2((fract(s*.5+.5)-.5)*2.86,rw)); if(dn>.1&&dn<3.2){ put(max(abs(od-.20)-.035,abs(oo+f-.02)-.05)*.8,3.5); put(max(od-.18,abs(oo+f-.0)-.02)*.8,11.); } }
  /* lamps of crystal let down from its ribs */ { float c0=(fract(s*.25+.1)-.5)*5.7,ci=floor(s*.25+.1),hh=h1(ci+5.),ln=2.0+2.0*hh,zz=z+2.7; vec3 e=vec3(c0,oo-.05,zz); float lk=mod(zz,.18)-.09,od=mod(floor(zz/.18),2.); vec3 w2=vec3(od<.5?e.xy:e.yx,lk); put(max(length(vec2(length(max(abs(w2.xz)-vec2(.0,.048),0.))-.040,w2.y))-.014,max(zz,-ln-zz)),3.5); e.z+=ln; put(cone(-e-vec3(0.,0.,-.04),.03,.17,.13),3.5); { float dd=max(abs(e.x)+abs(e.y)*.9+abs(e.z+.42)*.52-.20,-9.)*.72; put(dd,hh<.5?11.:12.); } put(rg(e+vec3(0.,0.,.42),.20,.018,.018),3.5); put(length(e+vec3(0.,0.,.86))-.045,3.5); } }
 /* ---- the bridge ---- */
 if(br){ float rl=abs(bx1-2.20); if(p.y>10.4){ put(max(max(rl-.14,abs(z-.06)-.08),max(10.3-p.y,p.y-15.6)),2.); put(max(max(rl-.11,abs(z-.56)-.05),max(10.3-p.y,p.y-15.6)),2.); put(max(max(rl-.03,abs(z-.625)-.02),max(10.3-p.y,p.y-15.6)),3.5); float yy=mod(p.y,.36)-.18,ye=p.y-15.45; float bal=length(vec2(bx1-2.20,yy))-.055-.035*sin(z*9.-.6); put(max(max(bal,abs(z-.32)-.22),ye)*.8,7.); float yp=mod(p.y+.3,1.8)-.9; put(max(rb(vec3(bx1-2.20,yp,z-.36),vec3(.17,.17,.38),.02),ye),2.); put(max(length(vec3(bx1-2.20,yp,z-.90))-.11,ye),3.5); }
  float gl1=max(abs(bx1)-.62,max(10.9-p.y,p.y-15.5)); cut(max(gl1,-.07-z)); put(max(gl1,abs(z+.08)-.02),13.); float ld=min(abs(abs(p.x)+abs(mod(p.y,1.24)-.62)-.62)*.7071,abs(abs(p.x)-.0)); put(max(max(ld-.020,gl1),abs(z+.045)-.03),3.5); put(max(abs(gl1)-.035,abs(z)-.028),3.5); { float lc=max(abs(bx1-1.55)-.05,max(10.6-p.y,p.y-15.5)); cut(max(lc,-.07-z)); put(max(lc,abs(z+.075)-.02),12.); put(max(max(abs(abs(bx1-1.55)-.10)-.025,max(10.6-p.y,p.y-15.5)),abs(z)-.022),3.5); } }
 /* ---- let into the floor ---- */
 bool mouth=p.y>0.&&bx1<2.3; { float lc=abs(D-.53)-.058; if(!mouth||D>.6){ cut(max(lc,-.085-z)); put(max(lc,abs(z+.09)-.02),12.); } }
 if(!mouth){ float s=a/TA*64.+.5,g1=(fract(s)-.5)*.96,gh=mod(floor(s)+.5,4.); float w1=b2(vec2(g1,D-1.10),vec2(.40,.33)); if(gh<1.){ put(max(w1-.02,abs(z-.005)-.022),2.5); put(ex(star(vec2(g1,D-1.10),.25,8.,.42),z-.02,.03),3.5); put(max(abs(length(vec2(g1,D-1.10))-.29)-.018,abs(z-.02)-.03),3.5); } else { cut(max(w1,-.55-z)); put(max(w1-.2,abs(z+.57)-.05),14.); float b=mod(s*.96,.12)-.06; put(max(max(abs(b)-.018,w1),abs(z+.04)-.03),3.5); put(max(max(abs(D-1.10)-.018,w1),abs(z+.05)-.03),3.5); put(max(length(vec2(D-1.25,z+.36))-.05,w1),12.); } }
 put(max(max(abs(D-1.52)-.032,mouth?9.:-9.),abs(z)-.025),3.5); put(max(max(abs(D-.69)-.026,mouth?9.:-9.),abs(z)-.025),3.5);
 /* the coping's gold and its stones of rose crystal */ if(D<.46&&D>-.1&&!mouth){ put(max(abs(D-.10)-.018,abs(z-.10)-.022),3.5); put(max(abs(D-.38)-.018,abs(z-.10)-.022),3.5); float s=(fract(a/TA*48.)-.5)*1.43; put(length(vec3(s,D-.24,z-.10)*vec3(.62,1.,1.3))-.075,16.); put(max(abs(length(vec2(s*.62,D-.24))-.088)-.016,abs(z-.10)-.030)*.8,3.5); vec2 lf=vec2(abs(s)-.36,D-.24); put(ex(petal(lf,.20,.060),z-.10,.022),3.5); }
 /* ---- the petals ---- */
 if(pe<.3){ cut(max(pe,-.075-z)); put(max(pe,abs(z+.095)-.03),15.); float ph,l=leads(w,pe,ph); put(max(max(l-.020,pe),abs(z+.050)-.030),3.5); put(max(abs(pe)-.055,abs(z-.002)-.034),3.5); put(max(abs(pe+.115)-.014,abs(z-.0)-.026),3.5); put(rg(vec3(w-vec2(.55,0.),z+.02),.40,.030,.05),3.5); put(max(length(w-vec2(.55,0.))-.38,abs(z+.06)-.012),16.); put(ex(heart((w-vec2(.55,0.)).yx*vec2(1.,-1.)+vec2(0.,.10),.25),z+.04,.04),3.5); }
 { /* gold stars between, and a thin line that binds the petals' feet */ vec2 u1=pm(rot(TA/16.)*p,8.,j); put(ex(star(u1-vec2(5.15,0.),.20,8.,.40),z,.032),3.5); put(ex(star(u1-vec2(3.9,0.),.11,4.,.34),z,.028),3.5); put(max(abs(seg(u1,vec2(4.2,0.),vec2(4.85,0.)))-.014,abs(z)-.024),3.5); }
 /* ---- halo wheels ---- */
 if(er<1.25&&!(br&&bx1<2.5)){ vec3 e=vec3(v,z); cut(max(er-.84,-.95-z)); put(max(er-.95,abs(z+1.0)-.08),14.); put(ex(max(er-1.02,.84-er),z,.055)-.004,2.5); put(max(abs(er-.87)-.025,abs(z-.04)-.03),3.5); put(max(abs(er-1.0)-.022,abs(z-.04)-.03),3.5); float k; vec2 t=pm(v,24.,k); put(max(b2(t-vec2(.70,0.),vec2(.10,.016)),abs(z+.20)-.02),3.5); put(rg(e+vec3(0.,0.,.20),.62,.035,.035),3.5); { vec3 g=e+vec3(0.,0.,.34); g.yz=rot(.55)*g.yz; put(tor(g,.47,.026),3.5); } { vec2 t8=pm(v,8.,k); put(max(petal(t8-vec2(.27,0.),.20,.085),abs(z+.40+.12*er)-.03),2.5); } put(length(e+vec3(0.,0.,.34))-.125,11.); }
 /* ---- the heart ---- */
 if(r<2.9){ put(max(abs(r-2.62)-.16,abs(z-.008)-.032),2.5); put(max(abs(abs(r-2.62)-.16)-.030,abs(z-.012)-.042),3.5); { float k; vec2 t=pm(p,32.,k); put(max(b2(t-vec2(2.62,0.),vec2(.075,mod(k,4.)<.5?.040:.018)),abs(z-.02)-.040),3.5); } { float lc=abs(r-2.34)-.050; cut(max(lc,-.07-z)); put(max(lc,abs(z+.075)-.02),12.); } put(max(abs(r-2.25)-.028,abs(z-.01)-.040),3.5); { float k; vec2 t=pm(rot(TA/32.)*p,16.,k)-vec2(1.72,0.); float e=petal(t,.40,.20); put(ex(abs(e)-.020,z-.015,.030),3.5); put(ex(e+.05,z-.008,.022),mod(k,2.)<.5?17.:2.5); } put(max(abs(r-1.24)-.030,abs(z-.01)-.040),3.5); put(ex(virgin(p/.92+vec2(-.04,0.),.085)*.92,z-.03,.045),3.5); } }`;
  const MAT = `
 if(id<1.2){ float r=length(q.xy),n=8.,a=atan(q.y,q.x); stone(m,vec3(.030,.014,.032),vec3(.140,.072,.118),vec3(.44,.28,.34),vec3(.15,.085,.09),vec3(.006,.003,.007)); m.ro=.34; m.bu=.7; if(fract(h2(floor(vec2(a/TA*48.,r*1.3)))*7.)>.80){ m.a=vec3(.055,.028,.048); m.b=vec3(.215,.125,.170); } }
 else if(id<1.5){ stone(m,vec3(.050,.028,.044),vec3(.205,.130,.165),vec3(.52,.38,.40),vec3(.15,.085,.09),vec3(.008,.004,.008)); m.ro=.36; m.bu=.7; }
 else if(id<2.2){ stone(m,vec3(.19,.150,.155),vec3(.50,.42,.41),vec3(.80,.68,.60),vec3(.24,.16,.15),vec3(.030,.018,.022)); m.ro=.40; m.bu=.55; }
 else if(id<2.8){ stone(m,vec3(.16,.110,.125),vec3(.42,.32,.34),vec3(.78,.62,.58),vec3(.22,.14,.14),vec3(.025,.014,.02)); m.ro=.26; m.bu=.4; }
 else if(id<3.2){ stone(m,vec3(.018,.007,.020),vec3(.078,.030,.068),vec3(.34,.20,.28),vec3(.08,.04,.06),vec3(.004)); m.ro=.16; m.bu=.4; }
 else if(id<3.8)metal(m,mix(GOLD,RGO,.35),vec3(.17,.075,.050),.26);
 else if(id<7.1){ stone(m,vec3(.11,.075,.090),vec3(.34,.26,.28),vec3(.66,.52,.48),vec3(.16,.10,.10),vec3(.018,.010,.014)); m.bu=.7; } else if(id<8.){ stone(m,vec3(.060,.034,.058),vec3(.215,.140,.190),vec3(.5,.38,.40),vec3(.10,.06,.08),vec3(.010,.005,.010)); m.bu=.7; }
 else if(id<9.5){ /* the windows of the arcade */ float s=atan(q.y,q.x)/TA*48.,x=(fract(s)-.5)*1.43; vec2 g=vec2(x*5.,q.z*4.); vec3 c=pane(h2(floor(g)+floor(s)*3.)); float f=sm(-2.7,-1.1,q.z); glow(m,c*(.28+1.05*f)*(.6+.7*gf(vec2(s*5.,q.z*3.)))+GLD*.35*exp(-sq(x*3.))*sm(-1.2,-2.5,q.z)); }
 else if(id<11.5)glow(m,GLD*1.05); else if(id<12.5)glow(m,ROS*(.80+.9*sm(.3,.75,t0(q.xy*.11).r)));
 else if(id<13.5){ vec2 g=vec2(q.x,mod(q.y,1.24)-.62); float l=abs(g.x)+abs(g.y)-.62; glow(m,pane(h2(vec2(floor(q.y/1.24)*2.+(l>0.?sign(g.y):0.),l>0.?sign(g.x):0.)+9.))*(.16+.42*gf(q.xy*2.))); }
 else if(id<14.5){ float g=gf(q.xy*2.3); glow(m,mix(vec3(.10,.016,.05),vec3(.95,.20,.42),sq(g)*1.3)); }
 else if(id<15.5){ float i,h; vec2 w=pet(q.xy,i); float e=petal(w,3.18,1.72); leads(w,e,h); float u1=fract(h*3.7+i*.13); vec3 c=u1>.94?vec3(.16,.30,1.05):dawn(sat((w.x+3.18)/6.36)*.86+.07+.34*(u1-.5)); float g=gf(q.xy*3.)+.5*t0(q.xy*.31).r; glow(m,c*(.16+.52*g)*mix(1.45,.80,sm(-1.5,-.1,e))); m.ro=.12; m.b=vec3(0.); }
 else if(id<16.5){ glow(m,vec3(1.1,.20,.42)*(.25+.5*gf(q.xy*5.))); } else { stone(m,vec3(.10,.018,.045),vec3(.34,.060,.150),vec3(.6,.3,.35),vec3(.1),vec3(.01)); m.ro=.14; m.bu=.2; }`;
  const JOINT = `
 if(id<1.2){ float r=length(q.xy),a=atan(q.y,q.x)/TA,k=floor(r/1.15),n=r<4.?16.:r<7.?32.:48.,f=a*n+.5*mod(k,2.)+.25; s=h2(vec2(floor(f),k+3.)); uv=q.xy; return min((.5-abs(fract(f)-.5))*r*TA/n,(.5-abs(fract(r/1.15)-.5))*1.15)*1.5; }
 if(id<1.5){ vec2 g=vec2(q.x/.82,q.y/.82); s=h2(floor(g)); uv=q.xy; return min(.5-abs(fract(g.x)-.5),.5-abs(fract(g.y)-.5))*.82*1.5; }
 if(id<2.2&&q.z>-.3){ float a=atan(q.y,q.x)/TA*48.; if(length(q.xy)<10.)return 9.; if(q.y>9.5&&abs(q.x)<2.6){ s=h1(floor(q.y/1.1)); return (.5-abs(fract(q.y/1.1)-.5))*1.6; } s=h1(floor(a)+5.); return (.5-abs(fract(a)-.5))*2.; }
 if(id>6.5&&id<7.1&&abs(n.z)<.7){ float a=atan(q.y,q.x)/TA*96.,y=q.z/.36,f=a+.5*mod(floor(y),2.); uv=vec2(a*.7,q.z); s=h2(vec2(floor(f),floor(y)+40.)); return min((.5-abs(fract(f)-.5))*.70,(.5-abs(fract(y)-.5))*.36)*1.9; }
 if(id>7.1&&id<8.){ float a=atan(q.y,q.x)/TA*48.,y=q.z/.62; uv=vec2(a*1.4,q.z); s=h2(vec2(floor(a),floor(y)+40.)); return (.5-abs(fract(y)-.5))*.62*2.; }`;
  const LIT = `
 vec2 p=q.xy; float r=length(p),D=10.95-r; if(q.z>-.9){ c+=ROS*.42*exp(-abs(D-.53)*5.)*sm(-.3,.0,q.z)*(.4+.6*ao); float u1=sat(-q.z/.4); c+=ROS*.9*u1*ao; float i; vec2 w=pet(p,i); float e=petal(w,3.18,1.72); c+=vec3(1.2,.36,.52)*.30*exp(-max(0.,e)*2.6)*ao; float j; vec2 v=pm(rot(TA/16.)*p,8.,j)-vec2(8.05,0.); c+=GLD*.35*exp(-max(0.,length(v)-.8)*2.4)*ao+GLD*.5*u1*step(length(v),.9); c+=ROS*.32*exp(-abs(r-2.34)*4.)*ao; if(p.y>10.)c+=ROS*.35*exp(-abs(abs(p.x)-1.55)*4.)*ao; }
 else { float s=atan(p.y,p.x)/TA*48.,x=(fract(s)-.5)*1.43; c+=vec3(1.5,.55,.60)*.62*exp(-length(vec2(x*1.1,(q.z+2.1)*.8))*1.7); }`;
  const POST = ` float w=sm(-3.6,-7.4,q.z); r.rgb=mix(r.rgb,vec3(.20,.105,.215),w*.72); r.a*=1.-sm(-6.3,-7.2,q.z); if(q.z>-.3&&length(q.xy)<12.)r.rgb*=mix(.74,1.06,exp(-dot(q.xy,q.xy)/95.));`;
  let SRC = null; const src = () => SRC || (SRC = GATE_DEEP.scene({ head: HEAD, map: MAP, mat: MAT, joint: JOINT, lit: LIT, post: POST, view: [1, 0.72], top: 1.0, bot: -7.3, steps: 104, below: [0.85, 0.50, 0.72], hor: [0.95, 0.66, 0.66], zen: [0.20, 0.20, 0.42], sky: [0.34, 0.33, 0.52], key: [2.15, 1.72, 1.52] }));
  return { src, R, PX, BA, WORDS };
})();
if (typeof window !== 'undefined') window.VIRGO_SANCTUM = VIRGO_SANCTUM;
