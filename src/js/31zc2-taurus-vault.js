/* ---------- HD · TAURUS_VAULT: the Star Vault before the great door (20q), an observatory's floor hung in the night ----------
   One model (31v0b), painted once behind the loading screen: a dial of lapis and gold whose wheels turn in lit channels, four round star engines sunk beside it, gratings over starlight, a wall of lapis panels and pale pilasters
   round the door, a parapet with a gold rail, and under the south edge its courses and lit windows, a great ring of bronze, chains with star lanterns. Tiles from the dial's middle, 20q's FC (x right, y toward the eye, z up).
   Its plan is 20q's chamber (17 x 12 tiles, two corners cut); the lines between the stars are laid over it live, sky by sky: LINES, one small picture each. ---------- */
var TAURUS_VAULT = (() => {
  if (typeof GATE_DEEP === 'undefined' || !GATE_DEEP) return null;
  const FC = { x: 16.5, y: 27 }, PX = 66, R = { x: -11.2, y: -8.2, w: 22.4, h: 22.2 }, EN = [[-6.95, -1.5], [6.95, -1.5], [-6.6, 2.75], [6.6, 2.75]];
  const HEAD = `
const vec3 STA=vec3(.30,.50,1.45),AMB=vec3(1.35,.50,.085),DKS=vec3(.10,.10,.42); const vec2 EN[4]=vec2[4](${EN.map(e => `vec2(${e[0].toFixed(2)},${e[1].toFixed(2)})`).join(',')});
/* how far inside the chamber; along its edge */
float ins(vec2 p){ float a=abs(p.x); return min(min(8.5-a,7.-p.y),min(p.y+5.,(12.5-a-p.y)*.7071)); }
float arc(vec2 p){ float a=abs(p.x),d1=8.5-a,d2=7.-p.y,d3=(12.5-a-p.y)*.7071; return d3<d1&&d3<d2?sign(p.x)*(20.+(a-p.y)*.7071):d2<d1?p.x:sign(p.x)*(30.-p.y); }
vec4 cell(vec2 p){ float j=floor((p.y+.1)/1.24),ox=mod(j,2.)*.8,i=floor((p.x-ox)/1.6); vec2 c=vec2((i+.5)*1.6+ox,(j+.5)*1.24-.1); float h=h2(vec2(i+71.,j+57.)),k=0.,r=length(c); if(r>6.35&&ins(c)>.95){ float e=9.; for(int n=0;n<4;n++)e=min(e,length(c-EN[n])-1.95); e=min(e,length(c-vec2(0.,-5.))-3.1); if(e>0.)k=h<.46?1.:h<.74?2.:3.; } return vec4(p-c,k,h); }
vec3 eng(vec2 p){ vec2 c=p.y<.6?vec2(6.95,-1.5):vec2(6.6,2.75); return vec3((vec2(abs(p.x),p.y)-c)*vec2(sign(p.x),1.),(p.x>0.?1.:0.)+(p.y<.6?0.:2.)); }
`;
  const MAP = `
 vec2 p=q.xy; float z=q.z; if(z>1.75)return z-1.62; float r=length(p),D=ins(p),o=-D-.95; if(o>2.4)return o-2.1; float ax=abs(p.x),nw=max(abs(p.y+5.5)-.5,1.5-ax); bool north=p.y<-4.;
 if(north&&p.y<-7.4)return -7.2-p.y; if(D>1.2&&z>.55&&p.y>-3.6)return min(z-.4,D-.3);
 vec4 ce=cell(p); vec3 en=eng(p); float er=length(en.xy),th=length(p-vec2(0.,-5.)),field=min(min(r-5.98,D-.62),min(er-1.42,th-2.42));
 float h=0.; if(field>0.)h=ce.z>2.5?-.04:ce.z>1.5?-.012:.016*(ce.w*2.-1.); if(r<1.66)h=-.03; if(th<2.35)h=.075; put(max(max(north?max(o,-6.-p.y):o,z-h),-.22-z),r<1.66?3.:th<2.35?2.:r<4.85&&r>1.66?1.:r<5.95?3.:1.1);
 /* ---- the wall with the door's place in it ---- */
 if(north){ float w=max(max(abs(p.y+5.55)-.42,1.58-ax),ax-9.5); put(max(w,z-1.30),1.3); float s1=mod(p.x+1.,2.)-1.; if(ax>1.6&&ax<9.7){ float pl=max(abs(mod(p.x+1.,2.)-1.)*0.+abs(abs(s1)-1.)-.19,abs(p.y+5.13)-.13); put(max(pl,abs(z-.66)-.66)-.0,2.); put(max(max(abs(abs(s1)-1.)-.25,abs(p.y+5.10)-.18),abs(z-.10)-.10),2.); put(max(max(abs(abs(s1)-1.)-.25,abs(p.y+5.10)-.18),abs(z-1.24)-.07),3.5);
   vec2 pn=vec2(s1,z-.72); put(max(abs(b2(pn,vec2(.56,.38)))-.025,abs(p.y+5.13)-.035),3.5); float m1=mod(floor((p.x+1.)/2.),3.); if(m1<.5){ put(max(abs(length(pn)-.25)-.022,abs(p.y+5.12)-.05),3.5); put(length(vec3(pn,p.y+5.10))-.10,11.); put(max(seg(pn,vec2(-.25,-.16),vec2(.25,.16))-.014,abs(p.y+5.11)-.03),3.5); } else if(m1<1.5){ put(ex(star(pn,.27,8.,.45),p.y+5.13,.05),3.5); } else { put(max(abs(length(pn+vec2(.10,0.))-.24)-.03+.05*sat(pn.x*3.),abs(p.y+5.12)-.04),3.5); put(length(vec3(pn-vec2(.16,.02),p.y+5.10))-.055,11.); } }
   put(max(max(abs(p.y+5.55)-.55,1.5-ax),max(abs(z-1.38)-.08,ax-9.6)),2.); put(max(max(abs(p.y+5.02)-.05,1.5-ax),max(abs(z-1.46)-.03,ax-9.6)),3.5); put(max(max(abs(p.y+5.55)-.035,1.7-ax),max(abs(z-1.455)-.03,ax-9.4)),11.); put(max(max(abs(abs(p.y+5.55)-.075)-.025,1.66-ax),max(abs(z-1.46)-.045,ax-9.44)),3.5); put(max(max(abs(p.y+4.96)-.10,1.6-ax),max(abs(z-.05)-.07,ax-8.6)),2.); }
 /* ---- the parapet ---- */
 else if(D<.1){ float w=abs(D+.52)-.30; put(max(w,abs(z-.20)-.22),2.); put(max(abs(D+.52)-.37,abs(z-.45)-.05),2.); put(max(abs(abs(D+.52)-.24)-.03,abs(z-.51)-.022),3.5); float s=arc(p),s1=mod(s,1.7)-.85; put(max(max(abs(D+.52)-.38,abs(s1)-.17),abs(z-.32)-.34),2.); put(length(vec3(s1,(D+.52),z-.76)*vec3(1.,1.,1.1))-.115,3.5); put(max(max(abs(D+.84)-.03,abs(abs(s1)-.48)-.22),abs(z-.18)-.09),3.5); }
 if(z<.15||o>-.3){
 /* ---- under the edge ---- */
 if(z<.2&&!north&&o>-2.2){ float s=arc(p),sx=mod(s,1.7)-.85,si=floor(s/1.7); put(max(max(o+.02,abs(z+.24)-.05),-o-.4),3.5); put(max(max(o+.10,z+.10),-.72-z),7.); { float tx=mod(s,.34)-.17; put(max(b2(vec2(tx,z+.50),vec2(.10,.15)),max(o+.03,-o-.3)),7.); }
  put(max(max(o+.22,z+.6),-2.60-z),8.); { float ar=min(b2(vec2(sx,z+1.85),vec2(.40,.55)),length(vec2(sx,z+1.30))-.40),a2=min(b2(vec2(sx,z+1.85),vec2(.50,.60)),length(vec2(sx,z+1.30))-.50); put(max(max(a2,o+.12),-o-.5),7.); cut(max(ar,-(o+.60))); put(max(ar+.01,abs(o+.46)-.04),9.); put(max(max(ar,min(abs(sx),abs(z+1.45))-.022),abs(o+.34)-.03),3.5); put(max(abs(ar)-.022,abs(o+.11)-.03),3.5); }
  put(max(max(abs(abs(sx)-.85)-.13,abs(o+.13)-.13),abs(z+1.62)-1.0),7.); put(max(max(o+.02,abs(z+2.66)-.10),-o-.7),7.); put(max(max(o-.01,abs(z+2.84)-.05),-o-.7),3.5);
  float dn=-2.85-z,dp=1.0+2.9*sq(gv(vec2(s*.7+5.,3.)))+1.3*sq(gv(vec2(s*2.3,7.)))+.3*gv(vec2(s*6.,2.)); float r1=1.-abs(2.*gv(vec2(s*1.1,z*.5+4.))-1.),r2=1.-abs(2.*gv(vec2(s*2.7+z*.7,z*1.3+9.))-1.),r3=1.-abs(2.*gv(vec2(s*6.3-z,z*3.3))-1.); put(max(max(o+.50+.12*dn+1.1*sq(sat(dn/dp))-.40*r1-.22*r2-.11*r3,z+2.82),-2.85-dp-z)*.60,10.);
  { float c0=mod(s+1.0,2.55)-1.275,ci=floor((s+1.0)/2.55),hh=h1(ci+13.),ln=1.5+2.3*hh,zz=z+2.5; vec3 w=vec3(c0,o-.04,0.); float lk=mod(zz,.20)-.10,od=mod(floor(zz/.20),2.); vec3 w2=vec3(od<.5?w.xy:w.yx,lk); put(max(length(vec2(length(max(abs(w2.xz)-vec2(.0,.055),0.))-.048,w2.y))-.017,max(zz,-ln-zz)),5.);
   vec3 e=vec3(c0,o-.04,zz+ln); if(hh<.55){ put(cyr(e+vec3(0.,0.,.05),.14,.03,.01),3.5); put(length(e+vec3(0.,0.,.30))-.16,12.5); put(tor(vec3(e.x,e.z+.30,e.y),.21,.020),3.5); put(tor(e+vec3(0.,0.,.30),.22,.018),3.5); put(cone(-e-vec3(0.,0.,.50),.06,.0,.22),3.5); } else { put(tor(vec3(e.x,e.z+.42,e.y),.38,.035),4.); { vec3 t=e+vec3(0.,0.,.42); t.xy=rot(1.1)*t.xy; put(tor(vec3(t.x,t.z,t.y),.33,.026),3.5); } put(length(e+vec3(0.,0.,.42))-.11,3.5); } } }
 /* the great ring that carries it */ if(z<-1.6&&p.y>2.){ vec3 w=q-vec3(0.,8.15,-4.5); w.yz=rot(-.30)*w.yz; float a=atan(w.z,w.x)/TA*48.; float rr=length(w.xz)-2.45; put(max(abs(rr)-.22,abs(w.y)-.13)-.02,4.); put(max(abs(abs(rr)-.18)-.030,abs(w.y)-.17),3.5); put(max(max(abs(fract(a)-.5)-.10,abs(rr)-.10),abs(w.y)-.165),3.5); }
 /* ---- let into the floor ---- */
 { float lc=max(abs(D-.36)-.055,2.55-th); cut(max(lc,-.08-z)); put(max(lc,abs(z+.085)-.02),12.5); put(max(max(abs(abs(D-.36)-.115)-.028,2.5-th),abs(z)-.022),3.5); }
 if(field>-.3){ if(ce.z>.5&&ce.z<1.5){ float w=b2(ce.xy,vec2(.60,.40)); cut(max(w,-.60-z)); put(max(w-.1,abs(z+.66)-.06),12.); float b=mod(ce.x,.14)-.07; put(max(max(abs(b)-.024,w),abs(z+.05)-.035),5.); put(max(max(abs(ce.y)-.022,w),abs(z+.05)-.030),5.); float vy=ce.w<.2?.18:-.15; put(max(length(vec2(ce.y-vy,z+.33))-.095,w),4.); put(max(length(vec2(ce.y+vy*.9,z+.40))-.055,w),12.5); put(max(abs(w)-.040,abs(z)-.020),3.5); }
  else if(ce.z>1.5&&ce.z<2.5){ put(exr(b2(ce.xy,vec2(.66,.47)),z,.018,.008),4.); vec2 bo=abs(ce.xy)-vec2(.57,.38); put(max(length(bo)-.042,abs(z-.015)-.028),3.5); if(ce.w>.58)put(ex(abs(star(ce.xy,.34,6.,.5))-.022,z,.030),3.5); else { put(max(abs(length(ce.xy)-.25)-.026,abs(z-.01)-.026),3.5); put(max(seg(ce.xy,vec2(-.22,-.12),vec2(.22,.12))-.016,abs(z-.01)-.026),3.5); } } }
 if(r<6.1&&(r<4.6||th>2.40)){ float i; /* the dial */ put(max(abs(r-1.74)-.085,abs(z-.005)-.030),3.5); { float lc=abs(r-1.74)-.022; cut(max(lc,-.02-z)); put(max(lc,abs(z+.01)-.02),12.5); } put(ex(star(rot(TA/32.)*p,1.50,8.,.32),z+.025,.032-.018*r),3.5); put(ex(max(star(rot(TA/32.+TA/16.)*p,1.18,8.,.36),.30-r),z+.03,.024),4.); put(rg(q+vec3(0.,0.,.02),.42,.028,.03),3.5);
  cut(max(abs(r-3.36)-.25,-.40-z)); put(max(abs(r-3.36)-.28,abs(z+.45)-.05),12.); put(ex(max(gear(p,3.33,60.,.11),3.17-r),z+.18,.065),4.); { vec2 w=pm(p,30.,i); put(max(length(w-vec2(3.24,0.))-.036,abs(z+.11)-.03),3.5); } put(max(abs(abs(r-3.36)-.285)-.036,abs(z)-.028),3.5);
  put(max(abs(r-5.20)-.30,abs(z-.012)-.030),4.); put(max(abs(abs(r-5.20)-.29)-.030,abs(z-.016)-.040),3.5); { vec2 w=pm(p,96.,i); float lg=mod(i,8.)<.5?.20:mod(i,4.)<.5?.14:.075; put(max(b2(w-vec2(5.43-lg,0.),vec2(lg,mod(i,8.)<.5?.026:.014)),abs(z-.02)-.040),3.5); } { vec2 w=pm(rot(TA/24.)*p,12.,i); put(ex(star(w-vec2(5.75,0.),.19,8.,.40),z,.030),3.5); }
  /* stars let into the lapis, and the thin lines of old constellations */ { vec2 w=pm(p,12.,i); float rr=mod(i,2.); vec2 a=vec2(2.05+.30*rr,-.28),b=vec2(2.62,.16+.2*rr),c=vec2(2.95,-.30+.22*rr); float l=min(seg(w,a,b),seg(w,b,c))-.009; l=min(l,min(min(length(w-a),length(w-b)),length(w-c))-.040); vec2 a1=vec2(3.95,-.5+.3*rr),b1=vec2(4.45,.10),c1=vec2(4.10,.72-.2*rr); l=min(l,min(seg(w,a1,b1),seg(w,b1,c1))-.010); l=min(l,min(min(length(w-a1),length(w-b1)),length(w-c1))-.046); put(ex(l,z,.014),3.5); } }
 { /* gold star dust in the outer slabs */ vec2 g=p*2.3,i=floor(g); float k=h2(i+21.); if(k<.16&&field>.05&&ce.z<.5){ vec2 w=(fract(g)-.5-.5*(vec2(h2(i+3.),h2(i+5.))-.5))/2.3; put(ex(k<.05?star(w,.10,4.,.30):length(w)-.030,z-h,.012),3.5); } }
 /* ---- the threshold ---- */
 if(th<2.6&&p.y>-5.05){ put(max(abs(th-2.36)-.055,abs(z-.05)-.060),3.5); put(max(abs(th-1.36)-.030,abs(z-.05)-.045),3.5); vec2 b=(p-vec2(0.,-4.28))/.58; put(ex(bull(b,.13)*.58,z-.06,.050),3.5); }
 /* ---- the star engines ---- */
 if(er<1.7){ vec3 e=vec3(en.xy,z); cut(max(er-1.12,-1.20-z)); put(max(er-1.3,abs(z+1.28)-.10),12.); put(ex(max(er-1.36,1.12-er),z,.060)-.004,4.); float i; vec2 w=pm(e.xy,16.,i); put(max(length(w-vec2(1.24,0.))-.045,abs(z-.06)-.035),3.5); put(max(abs(er-1.39)-.030,abs(z-.005)-.012),12.5);
   put(ex(max(gear(e.xy,.97,40.,.08),.86-er),z+.30,.06),3.5); for(int k=0;k<3;k++){ float fk=float(k),a=fk*2.2+en.z*1.3,R1=.36+.20*fk; vec3 t=e+vec3(0.,0.,.42); put(rg(t,R1,.016,.016),3.5); put(length(t-vec3(R1*cos(a),R1*sin(a),0.))-.060-.022*fk,k==1?4.:3.5); } put(length(e+vec3(0.,0.,.42))-.185,11.); put(tor(vec3((rot(.5)*e.xy).x,z+.42,(rot(.5)*e.xy).y),.27,.016),3.5); }
 }`;
  const MAT = `
 if(id<1.05){ stone(m,vec3(.006,.010,.040),vec3(.026,.048,.190),vec3(.13,.20,.52),vec3(.055,.060,.13),vec3(.003,.003,.010)); m.ro=.28; m.bu=.55; }
 else if(id<1.2){ stone(m,vec3(.014,.015,.036),vec3(.062,.066,.145),vec3(.24,.25,.42),vec3(.080,.070,.095),vec3(.004,.004,.009)); vec4 c=cell(q.xy); if(fract(c.w*17.)>.74){ m.a=vec3(.008,.014,.050); m.b=vec3(.032,.060,.21); m.ro=.34; } if(c.z>2.5){m.a*=.55;m.b*=.55;} }
 else if(id<1.5){ stone(m,vec3(.007,.011,.040),vec3(.030,.050,.180),vec3(.15,.20,.48),vec3(.05,.05,.10),vec3(.003,.003,.010)); m.ro=.34; }
 else if(id<2.5)stone(m,vec3(.085,.072,.066),vec3(.300,.255,.215),vec3(.60,.50,.38),vec3(.11,.085,.085),vec3(.016,.011,.014));
 else if(id<3.2){ stone(m,vec3(.005,.006,.016),vec3(.022,.026,.066),vec3(.15,.17,.30),vec3(.05,.045,.07),vec3(.003)); m.ro=.20; m.bu=.45; }
 else if(id<3.8)metal(m,GOLD,vec3(.13,.070,.028),.28); else if(id<4.5)metal(m,BRZ*1.05,vec3(.040,.055,.065),.38); else if(id<5.5)metal(m,IRON*1.6,vec3(.030,.030,.045),.46);
 else if(id<8.5){ stone(m,vec3(.030,.028,.045),vec3(.115,.105,.150),vec3(.34,.30,.34),vec3(.06,.05,.07),vec3(.006,.005,.010)); if(id>7.5){m.a*=.7;m.b*=.7;} }
 else if(id<9.5){ float s=arc(q.xy),x=mod(s,1.7)-.85,f=exp(-sq(x*2.0))*sm(-.7,-2.1,q.z),w=h1(floor(s/1.7)+2.); glow(m,mix(vec3(.035,.014,.010),vec3(2.0,.90,.26),f*(.5+.8*gf(vec2(s*3.,q.z*2.)))*(w>.28?.5+.5*w:.05))); }
 else if(id<10.5){ stone(m,vec3(.014,.012,.022),vec3(.066,.056,.092),vec3(.20,.17,.24),vec3(.04,.03,.05),vec3(.006)); m.bu=1.7; m.ro=.85; }
 else if(id<11.5)glow(m,AMB*1.25); else if(id<12.2){ float g=gf(q.xy*2.3),st=step(.93,h2(floor(q.xy*26.))); glow(m,DKS*(.15+1.1*sq(g))+vec3(.8,.9,1.3)*st*h2(floor(q.xy*26.)+4.)); } else glow(m,STA*(.75+.9*sm(.3,.75,t0(q.xy*.11).r)));`;
  const JOINT = `
 if(id<1.05){ float r=length(q.xy),n=r<3.2?12.:24.,a=atan(q.y,q.x)/TA*n+.5; s=h1(floor(a)+n); uv=q.xy; return min((.5-abs(fract(a)-.5))*r*TA/n,r<3.2?min(r-1.80,3.10-r):min(r-3.60,4.90-r))*1.35; }
 if(id<1.2){ vec4 c=cell(q.xy); s=c.w; return -b2(c.xy,vec2(.80,.62))*1.35; }
 if(id<1.5)return 9.;
 if(id<2.5){ uv=abs(n.z)>.6?q.xy:abs(n.y)>.6?q.xz:q.yz; if(length(q.xy-vec2(0.,-5.))<2.5&&n.z>.6){ vec2 w=q.xy-vec2(0.,-5.); float r=length(w),k=r<1.36?5.:9.,a=atan(w.y,w.x)/TA*2.*k; s=h1(floor(a)+k); return (.5-abs(fract(a)-.5))*r*TA*.5/k; } float t=(abs(n.y)>.6||n.z>.6&&(q.y>6.5||q.y<-4.5))?q.x:q.y; s=h1(floor(t/1.1)+5.); return (.5-abs(fract(t/1.1)-.5))*1.3; }
 if(id>6.5&&id<8.5&&abs(n.z)<.6){ float a=arc(q.xy),ro=id>7.5?.34:.40,y=q.z/ro,f=a/.80+.5*mod(floor(y),2.); uv=vec2(a,q.z); s=h2(vec2(floor(f),floor(y)+40.)); return min((.5-abs(fract(f)-.5))*.80,(.5-abs(fract(y)-.5))*ro)*1.9; }`;
  const LIT = `
 vec2 p=q.xy; float r=length(p),D=ins(p),th=length(p-vec2(0.,-5.)); if(q.z>-.9&&D>-1.){ c+=STA*.42*exp(-abs(D-.36)*4.5)*sm(-.3,.0,q.z)*step(2.4,th)*(.4+.6*ao); float u1=sat(-q.z/.5); vec3 en=eng(p); float er=length(en.xy); c+=STA*1.0*u1*ao+AMB*.9*u1*ao*step(er,1.2)*exp(-er*1.6); c+=STA*.20*exp(-max(0.,er-1.36)*2.6)*step(1.3,er)*ao+STA*.16*exp(-abs(r-3.36)*3.5)*ao+STA*.28*exp(-abs(r-1.74)*4.5)*ao;
  /* the braziers by the door, the light over the threshold */ for(int i=0;i<2;i++){ vec3 b=vec3(i==0?-4.:4.,-4.35,1.05); c+=lamp(q,n,b,vec3(2.3,1.0,.30),4.6)*(.3+.7*ao); } c+=lamp(q,n,vec3(0.,-4.2,2.2),vec3(.85,.50,.24),4.4)*ao; if(p.y<-4.8)c+=STA*.25*exp(-abs(q.z-1.40)*3.)*ao; }
 if(q.z<-.4&&D<1.){ float s=arc(p),x=mod(s,1.7)-.85; c+=vec3(1.7,.78,.24)*.75*exp(-length(vec2(x*1.1,(q.z+2.2)*.9))*1.9)*step(.28,h1(floor(s/1.7)+2.)); }`;
  const POST = ` float w=sm(-3.2,-7.0,q.z); r.rgb=mix(r.rgb,vec3(.055,.040,.120),w*.75); r.a*=1.-sm(-6.2,-7.2,q.z); if(q.z>-.3)r.rgb*=mix(.72,1.05,exp(-dot(q.xy/vec2(8.,7.),q.xy/vec2(8.,7.))));`;
  let SRC = null; const src = () => SRC || (SRC = GATE_DEEP.scene({ head: HEAD, map: MAP, mat: MAT, joint: JOINT, lit: LIT, post: POST, view: [1, 0.72], top: 1.7, bot: -7.3, steps: 104, below: [0.42, 0.34, 0.80], hor: [0.55, 0.42, 0.62], zen: [0.12, 0.14, 0.34], sky: [0.30, 0.34, 0.62], key: [1.9, 1.62, 1.50] }));
  return { src, R, PX, FC, EN };
})();
if (typeof window !== 'undefined') window.TAURUS_VAULT = TAURUS_VAULT;
