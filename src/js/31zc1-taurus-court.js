/* ---------- HD · TAURUS_COURT: the Court of the World Pillar (20q), a great engine of dark stone and old gold hung in a golden dusk ----------
   One model (31v0b), painted once behind the loading screen: slabs with plates and gratings let in among them, a wheel of bronze turning under the middle, four round engines sunk in the floor, light running under all of it,
   a coping with a lit groove, and below the rim the drum it stands on: arches with fire in them, courses of stone, rock, chains, broken columns. Tiles from the court's middle (x right, y toward the eye, z up).
   Its plan is 20q's: the rounded square |x / 11.2|^2.6 + |y / 8|^2.6 = 1, the rings at 1.92, 3.71 and 5.5, the two paths, the hollows (HOLES). ---------- */
var TAURUS_COURT = (() => {
  if (typeof GATE_DEEP === 'undefined' || !GATE_DEEP) return null;
  const AC = { x: 16.5, y: 12.5 }, PX = 66, R = { x: -13.2, y: -9.4, w: 26.4, h: 23.2 }, HOLES = [[-8.4, 1.8], [2.9, 5.8], [-3.0, -5.1], [8.7, 1.7]], EN = [[-6.9, -2.6], [6.9, -2.6], [-6.9, 3.6], [6.9, 3.6]];
  const HEAD = `
const vec2 EN[4]=vec2[4](${EN.map(e => `vec2(${e[0].toFixed(2)},${e[1].toFixed(2)})`).join(',')}); const vec2 HO[4]=vec2[4](${HOLES.map(e => `vec2(${e[0].toFixed(2)},${e[1].toFixed(2)})`).join(',')});
const vec3 AMB=vec3(1.35,.50,.085),DKA=vec3(.95,.30,.05);
/* how far inside the walkable edge; along it */
float rim(vec2 p){vec2 a=max(abs(p),1e-3)/vec2(11.2,8.);vec2 b=pow(a,vec2(1.6));float e=max(pow(dot(a,b),.384615),1e-3);return (1.-e)/max(length(b*pow(e,-1.6)/vec2(11.2,8.)),.055);}
float arc(vec2 p){return atan(p.y/8.,p.x/11.2)/TA*66.;}
/* the field's cells: x, y from its middle; z what it is (0 slab, 1 grating, 2 plate, 3 sunk slab); w its number */
vec4 cell(vec2 p){ float j=floor(p.y/1.24),ox=mod(j,2.)*.8,i=floor((p.x-ox)/1.6); vec2 c=vec2((i+.5)*1.6+ox,(j+.5)*1.24); float h=h2(vec2(i+31.,j+17.)),k=0.; float r=length(c); if(r>6.60&&rim(c)>1.50&&abs(c.x)>1.62&&abs(c.y)>1.42){ float e=9.; for(int n=0;n<4;n++){e=min(e,length(c-EN[n])-2.12);e=min(e,length(c-HO[n])-1.38);} if(e>0.)k=h<.40?1.:h<.66?2.:h<.78?3.:0.; } else if(r>6.6&&h>.8)k=3.; return vec4(p-c,k,h); }
/* an engine the point is near: from its middle, its number */
vec3 eng(vec2 p){ vec2 a=abs(p.x)*vec2(1.,0.)+vec2(0.,p.y); vec2 c=vec2(6.9,p.y<.5?-2.6:3.6); return vec3((a-c)*vec2(sign(p.x),1.),(p.x>0.?1.:0.)+(p.y<.5?0.:2.)); }
float hol(vec2 p,out float k){ float d=9.; k=0.; for(int i=0;i<4;i++){ vec2 q=p-HO[i]; float a=atan(q.y,q.x)+float(i)*2.1,e=length(q*vec2(1.,1.12))-.62-.13*sin(a*3.+1.)-.07*sin(a*7.+float(i)); if(e<d){d=e;k=float(i);} } return d; }
`;
  const MAP = `
 vec2 p=q.xy; float z=q.z; if(z>.55){ return z-.36; } float r=length(p),D=rim(p)+.45,o=-D; if(o>2.6) return o-2.3; float ax=abs(p.x),ay=abs(p.y),path=min(ax,ay);
 vec4 ce=cell(p); float field=min(min(r-5.86,D-1.68),path-.98),hk; vec3 en=eng(p); float er=length(en.xy); float ho=hol(p,hk);
 /* ---- the top ---- */
 float h=0.; if(field>0.&&er>1.42){ h=ce.z>2.5?-.045:ce.z>1.5?-.012:.016*(ce.w*2.-1.); } if(r<5.05&&r>3.87)h=.012; if(r<1.80)h=-.05; if(path<.80&&r>5.05&&D>.58)h=.030;
 if(D<.44)h=.11; put(max(max(o,z-h),-.20-z),D<.44?2.:r<1.80?3.:path<.80&&r>5.05?3.:1.);
 if(z<.1||o>-.3){
 /* ---- the drum under the rim ---- */
 if(z<.2&&o>-2.2){ float s=arc(p),sx=mod(s,1.22)-.61,si=floor(s/1.22);
  put(max(max(o+.10,z+.14),-.60-z),7.); { float tx=mod(s,.305)-.1525; put(max(b2(vec2(tx,z+.40),vec2(.095,.16)),max(o+.045,-o-.3)),7.); } put(max(max(o+.02,abs(z+.20)-.035),-o-.3),4.);
  put(max(max(o+.24,z+.5),-2.05-z),8.); { float ar=min(b2(vec2(sx,z+1.50),vec2(.34,.50)),length(vec2(sx,z+1.00))-.34); float a2=min(b2(vec2(sx,z+1.50),vec2(.42,.50)),length(vec2(sx,z+1.00))-.42); put(max(max(a2,o+.17),-o-.5),7.); cut(max(ar,-(o+.86))); put(max(ar+.02,abs(o+.62)-.05),9.); }
  { float pl=b2(vec2(abs(sx)-.61,z+1.2),vec2(.085,.72)); put(max(pl,abs(o+.17)-.11),7.); } put(max(max(o+.06,abs(z+2.06)-.09),-o-.6),7.); put(max(max(o+.12,abs(z+2.22)-.07),-o-.6),4.);
  /* the rock it was torn out with */ float dn=-2.2-z,n1=gv(vec2(s*.62,3.)),dp=1.1+2.9*n1*n1+1.3*sq(gv(vec2(s*2.1,7.)))+.4*gv(vec2(s*6.,2.)); float r1=1.-abs(2.*gv(vec2(s*1.1,z*.5+4.))-1.),r2=1.-abs(2.*gv(vec2(s*2.7+z*.7,z*1.3+9.))-1.),r3=1.-abs(2.*gv(vec2(s*6.3-z,z*3.3))-1.); float rk=o+.52+.10*dn+1.15*sq(sat(dn/dp))-.42*r1-.24*r2-.11*r3; put(max(max(rk,z+2.18),-2.2-dp-z)*.60,10.);
  /* what hangs: chains with a drum of a column, a lantern or a broken block at the end */ { float c0=mod(s+1.3,3.05)-1.525,ci=floor((s+1.3)/3.05),hh=h1(ci+3.),ln=2.1+2.2*hh,zz=z+2.0; vec3 w=vec3(c0,o+.02,0.); float lk=mod(zz,.20)-.10,od=mod(floor(zz/.20),2.); vec3 w2=vec3(od<.5?w.xy:w.yx,lk); float ch=length(vec2(length(max(abs(w2.xz)-vec2(.0,.055),0.))-.048,w2.y))-.017; put(max(ch,max(zz,-ln-zz)),5.);
    vec3 e=vec3(c0,o+.02,zz+ln); if(hh<.42){ float a=atan(e.y,e.x); put(max(max(length(e.xy)-.25-.012*abs(sin(a*6.)),e.z),-.62-e.z-.10*sin(a*2.+hh*9.)),8.); } else if(hh<.75){ put(cyr(e+vec3(0.,0.,.06),.15,.035,.01),4.); put(cyr(e+vec3(0.,0.,.25),.095,.15,.03),11.); put(cyr(e+vec3(0.,0.,.44),.13,.03,.01),4.); } else put(rb(vec3(rot(hh*6.)*e.xz,e.y).xzy+vec3(0.,0.,.2),vec3(.26,.2,.17),.03),8.); }
  /* pipes let down along the wall */ { float pd=mod(s+.4,4.1)-2.05; put(length(vec2(abs(pd)-.10,o+.03))-.055+max(0.,abs(z+1.55)-1.1)*.5,4.); put(max(length(vec2(abs(pd)-.10,o+.03))-.085,abs(mod(z,.62)-.31)-.035)+max(0.,abs(z+1.55)-1.1)*.5,4.); } }
 /* ---- what is let into it ---- */
 { float lc=abs(D-.50)-.065; cut(max(lc,-.085-z)); put(max(lc,abs(z+.09)-.02),11.); }
 { /* the gallery round the rim: plates and gratings over the works */ float s=arc(p),g1=mod(s,1.5)-.75,gi=floor(s/1.5),gh=h1(mod(gi,44.)+.5),w=b2(vec2(g1,D-1.12),vec2(.66,.36)); if(path>.98||path==ax&&p.y<0.){ if(gh<.62){ cut(max(w,-.62-z)); put(max(w-.2,abs(z+.64)-.05),12.); float b=mod(s,.125)-.0625; put(max(max(abs(b)-.022,w),abs(z+.045)-.035),5.); put(max(max(abs(abs(D-1.12)-.16)-.020,w),abs(z+.055)-.03),5.); put(max(length(vec2(abs(D-1.12)-.19,z+.36))-.085,w),4.); put(max(length(vec2(D-1.12,z+.46))-.06,w),11.); } else { put(max(w-.02,abs(z-.005)-.022),4.); vec2 bo=vec2(abs(g1)-.56,abs(D-1.12)-.27); put(max(length(bo)-.045,abs(z-.02)-.03),3.5); if(gh>.84){ put(rg(vec3(g1,D-1.12,z-.03),.17,.025,.03),4.); } } } put(max(max(abs(D-1.60)-.030,path<.84?9.:-9.),abs(z)-.022),3.5); put(max(max(abs(D-.64)-.024,path<.84?9.:-9.),abs(z)-.022),3.5); }
 if(field>-.3){ /* the field's own */
  if(ce.z>.5&&ce.z<1.5&&er>1.42&&ho>.2){ float w=b2(ce.xy,vec2(.60,.40)); cut(max(w,-.55-z)); put(max(w-.1,abs(z+.60)-.06),12.); float b=mod(ce.x,.14)-.07; put(max(max(abs(b)-.024,w),abs(z+.05)-.035),5.); put(max(max(abs(ce.y)-.022,w),abs(z+.05)-.030),5.); float vy=ce.w<.17?.18:-.15; put(max(length(vec2(ce.y-vy,z+.33))-.10,w),4.); put(max(length(vec2(ce.y+vy*.9,z+.40))-.055,w),11.); put(max(abs(w)-.040,abs(z)-.020),4.); }
  else if(ce.z>1.5&&ce.z<2.5){ put(exr(b2(ce.xy,vec2(.66,.47)),z,.018,.008),4.); vec2 bo=abs(ce.xy)-vec2(.57,.38); put(max(length(bo)-.042,abs(z-.015)-.028),3.5); if(ce.w>.45)put(max(abs(length(ce.xy)-.20)-.03,abs(z-.01)-.026),3.5); } }
 { /* light led from the wheel to the engines */ vec2 c=vec2(6.9*sign(p.x),p.y<.5?-2.6:3.6),u1=normalize(c); float al=dot(p,u1),ac=abs(dot(p,vec2(-u1.y,u1.x))); if(al>5.5&&al<length(c)-1.2){ cut(max(ac-.13,-.10-z)); put(max(ac-.06,abs(z+.085)-.03),11.); put(max(abs(ac-.15)-.035,abs(z)-.028),4.); } }
 if(z<.25&&D>.7&&r>2.1&&er>1.5&&ho>.05){ /* what has broken off and lies about */ vec2 g=p*1.9,i=floor(g); float k=h2(i+61.); vec2 w=fract(g)-.5-.30*(vec2(h2(i+3.),h2(i+5.))-.5); float nb=sat(1.-ho*.55)+sat(1.-(D-.8)*.9)*.35; if(k<.10+.50*nb){ float sz=.05+.13*h2(i+9.); vec3 b=vec3(rot(k*90.)*w,z*1.9-sz*.55); b.xz=rot(k*31.)*b.xz; put((rb(b,sz*vec3(1.25,.85,.62),.022)+.05*sz*wob(b,31.))/1.9,1.2); } }
 /* ---- the wheel under the ring at 5.4 ---- */
 if(r>4.9&&r<5.95){ cut(max(abs(r-5.40)-.33,-.46-z)); put(max(abs(r-5.40)-.36,abs(z+.50)-.05),12.); put(ex(max(gear(p,5.37,84.,.13),5.14-r),z+.20,.075),4.); { float i; vec2 w=pm(p,42.,i); put(max(length(w-vec2(5.25,0.))-.045,abs(z+.12)-.03),3.5); } put(max(abs(abs(r-5.40)-.375)-.045,abs(z)-.030),3.5); if(path<.80){ float pb=max(path-.80,abs(r-5.40)-.40); put(max(pb,abs(z+.02)-.05),3.); } }
 if(r<4.05){ put(tor(q-vec3(0.,0.,-.010),3.71,.052),3.5); put(max(abs(r-3.71)-.16,abs(z)-.016),3.); put(max(abs(r-1.93)-.15,abs(z-.005)-.035),4.); { float lc=abs(r-1.93)-.035; cut(max(lc,-.03-z)); put(max(lc,abs(z+.01)-.02),11.); } float i; vec2 w=pm(rot(TA/24.)*p,12.,i)-vec2(2.82,0.); { float c=length(w)-.46; cut(max(c,-.05-z)); put(max(abs(c)-.028,abs(z)-.022),3.5); put(ex(star(w,.36,8.,.42)*.9,z+.035,.035-.05*length(w)),3.5); }
   vec2 b=p*.86+vec2(0.,.12); float bu=bull(b,.105)/.86; put(ex(bu,z+.03,.055)+.02*sat(1.+bu/.09),3.5); float i2; vec2 tk=pm(p,48.,i2); put(max(b2(tk-vec2(1.62,0.),vec2(.07,mod(i2,4.)<.5?.030:.014)),abs(z+.035)-.022),3.5); }
 { /* gold edges of the paths */ float e=abs(path-.80)-.030; if(r>5.72&&D>.66)put(max(e,abs(z)-.050),3.5); float t=(ax<ay?p.y:p.x),u1=mod(t,1.5)-.75; if(r>5.9&&D>1.){ float lz=(abs(path)+abs(u1))*.7071; put(max(abs(lz-.24)-.030,abs(z-.01)-.040),3.5); put(max(lz-.10,abs(z-.01)-.045),3.5); } }
 /* ---- the engines ---- */
 if(er<1.75){ vec3 e=vec3(en.xy,z); cut(max(er-1.16,-1.25-z)); put(max(er-1.3,abs(z+1.32)-.10),12.); put(ex(max(er-1.40,1.16-er),z,.060)-.004,4.); float i; vec2 w=pm(e.xy,16.,i); put(max(length(w-vec2(1.28,0.))-.050,abs(z-.06)-.035),3.5); { float lc=abs(er-1.44)-.035; put(max(lc,abs(z-.005)-.012),11.); }
   put(ex(max(gear(e.xy,.99,36.,.09),.84-er),z+.34,.075),4.); { float k; vec2 v=pm(rot(.35+.5*en.z)*e.xy,5.,k); float b=max(abs(v.y-.16*sin(v.x*2.6))-.085-.05*v.x,max(v.x-.92,.18-v.x)); put(ex(b,z+.50+.16*v.y,.035),4.); } put(length(e+vec3(0.,0.,.44))-.25,11.); put(tor(vec3(e.xy,z+.36),.33,.045),3.5); { vec3 t=e+vec3(0.,0.,.36); t.yz=rot(.95)*t.yz; t.xy=rot(.6+en.z)*t.xy; put(tor(t,.56,.030),3.5); } }
 /* ---- where the pull has torn stones out ---- */
 if(ho<.6){ cut(max(ho+.10*max(0.,-z)*-.6,-1.7-z)); put(max(ho-.3,abs(z+1.8)-.1),13.); float a=gv(p*7.)*.5+gv(p*17.)*.25; put(max(max(ho-.02-.25*gv(vec2(z*5.,hk+floor(a*9.)))*step(z,-.12),-(ho+.16+.22*gv(p*6.+z*3.))),max(z+.14,-1.7-z))*.7,10.); put(max(length(vec2(p.y-HO[int(hk)].y-.18,z+.62))-.075,ho+.02),4.); put(max(length(vec2(p.y-HO[int(hk)].y+.12,z+.95))-.05,ho+.02),11.); }
 }`;
  const MAT = `
 if(id<1.5||(id>6.5&&id<8.5)){ stone(m,vec3(.016,.014,.022),vec3(.088,.072,.080),vec3(.34,.27,.22),vec3(.125,.085,.055),vec3(.005,.003,.005)); if(id>6.5){ stone(m,vec3(.045,.034,.032),vec3(.175,.135,.110),vec3(.42,.33,.25),vec3(.10,.06,.04),vec3(.008,.005,.005)); } if(id>7.5){m.a*=.75;m.b*=.75;} float r=length(q.xy); if(id<1.5&&r<5.05&&r>3.87){ m.a=vec3(.040,.030,.028); m.b=vec3(.170,.130,.100); } else if(id<1.5&&r<3.6&&r>2.){ m.a=vec3(.020,.016,.024); m.b=vec3(.105,.082,.080); } if(id<1.5&&r>5.9){ vec4 c=cell(q.xy); if(fract(c.w*17.)>.72){ m.a*=1.5; m.b*=1.45; } if(c.z>2.5){ m.a=vec3(.018,.016,.026); m.b=vec3(.060,.052,.070);} } }
 else if(id<2.5){ /* the coping: black stone and gold, turn about */ float s=arc(q.xy),D=rim(q.xy)+.45; stone(m,vec3(.010,.009,.014),vec3(.050,.045,.062),vec3(.26,.22,.20),vec3(.12,.08,.05),vec3(.004)); if(n.z>.5){ float c=fract((s+(D-.22)*.9)/.62); float g=sm(.50,.53,c)*sm(1.,.97,c); if(g>.5&&D>.06&&D<.38){ metal(m,GOLD*.80,vec3(.10,.055,.025),.36); } } else m.b*=1.4; }
 else if(id<3.2){ stone(m,vec3(.007,.007,.012),vec3(.034,.032,.050),vec3(.20,.18,.20),vec3(.10,.07,.05),vec3(.003)); m.ro=.20; m.bu=.45; }
 else if(id<3.8)metal(m,GOLD,vec3(.13,.070,.028),.30); else if(id<4.5)metal(m,BRZ*1.05,vec3(.045,.060,.050),.40); else if(id<5.5)metal(m,IRON*1.6,vec3(.060,.030,.016),.48);
 else if(id<9.5){ /* the back of an arch: fire behind it */ float s=arc(q.xy),x=mod(s,1.22)-.61; float f=exp(-sq(x*2.6))*sm(-.62,-1.9,q.z); glow(m,mix(vec3(.05,.014,.004),vec3(2.1,.85,.20),f*(.55+.7*gf(vec2(s*3.,q.z*2.)))*(.55+.45*h1(floor(s/1.22))))); }
 else if(id<10.5){ stone(m,vec3(.018,.013,.014),vec3(.092,.064,.052),vec3(.24,.17,.12),vec3(.06,.035,.022),vec3(.008)); m.bu=1.7; m.ro=.85; }
 else if(id<11.5)glow(m,AMB*(.75+1.0*sm(.3,.75,t0(q.xy*.11).r))); else if(id<12.5){ float g=gf(q.xy*2.3); glow(m,DKA*(.10+.95*sq(g))*.85); } else { float g=gf(q.xy*3.1); glow(m,vec3(1.9,.70,.13)*(.25+1.1*g*g)); }`;
  const JOINT = `
 if(id<1.5){ float r=length(q.xy),D=rim(q.xy)+.45; if(r>5.86&&D>1.62){ vec4 c=cell(q.xy); s=c.w; return -b2(c.xy,vec2(.80,.62))*1.25; } if(D<1.62){ float a=arc(q.xy)/1.5; s=h1(floor(a)+7.); return min(.5-abs(fract(a)-.5),1.)*1.5; } float n=r>3.8?28.:12.,a=atan(q.y,q.x)/TA*n; s=h1(floor(a)+n); float j=(.5-abs(fract(a)-.5))*r*TA/n; uv=q.xy; if(r>3.8)j=min(j,min(r-3.86,5.05-r)+.02); return j; }
 if(id>6.5&&id<8.5&&abs(n.z)<.6){ float a=arc(q.xy),ro=id>7.5?.31:.40,y=q.z/ro,rw=floor(y),f=a/.72+.5*mod(rw,2.); uv=vec2(a,q.z); s=h2(vec2(floor(f),rw+40.)); return min((.5-abs(fract(f)-.5))*.72,(.5-abs(fract(y)-.5))*ro)*1.9; }
 if(id>1.5&&id<2.5){ float a=arc(q.xy)/1.24; s=h1(floor(a)+77.); return (.5-abs(fract(a)-.5))*1.24; }
 if(id>2.9&&id<3.2&&length(q.xy)>5.){ float t=abs(q.x)<abs(q.y)?q.y:q.x; s=h1(floor(t/1.5)+3.); return (.5-abs(fract(t/1.5)-.5))*1.5; }`;
  const LIT = `
 vec2 p=q.xy; float r=length(p),D=rim(p)+.45; if(q.z>-.8&&D>-.5){ c+=AMB*.60*exp(-abs(D-.50)*6.)*sm(-.3,.0,q.z)*(.4+.6*ao); float u1=sat(-q.z/.5); vec3 en=eng(p); float er=length(en.xy); c+=AMB*1.3*u1*u1*ao*step(er,1.5)+AMB*.75*u1*ao*step(1.5,er); c+=AMB*.22*exp(-max(0.,er-1.4)*2.6)*step(1.4,er)*ao+AMB*.16*exp(-abs(r-5.4)*3.)*ao+AMB*.30*exp(-abs(r-1.93)*4.5)*ao; float k,ho=hol(p,k); c+=AMB*.5*exp(-max(0.,ho)*3.)*ao+AMB*sat(-q.z)*.8*step(ho,.3); }
 if(q.z<-.3&&D<2.){ float s=arc(p),x=mod(s,1.22)-.61; c+=vec3(1.8,.75,.20)*.8*exp(-length(vec2(x*1.3,(q.z+1.75)*.9))*2.0)*(.35+.65*sat(-D*.2+.8)); }`;
  const POST = ` float w=sm(-2.6,-6.6,q.z); r.rgb=mix(r.rgb,vec3(.20,.085,.085),w*.75); r.a*=1.-sm(-6.0,-7.0,q.z); if(q.z>-.3){ r.rgb*=mix(.74,1.04,exp(-dot(q.xy/vec2(9.5,7.),q.xy/vec2(9.5,7.)))); }`;
  let SRC = null; const src = () => SRC || (SRC = GATE_DEEP.scene({ head: HEAD, map: MAP, mat: MAT, joint: JOINT, lit: LIT, post: POST, view: [1, 0.72], top: 0.5, bot: -7.2, steps: 96, below: [1.15, 0.52, 0.24], hor: [1.0, 0.55, 0.26], zen: [0.16, 0.13, 0.26], sky: [0.34, 0.33, 0.50], key: [2.3, 1.75, 1.25] }));
  return { src, R, PX, AC, HOLES, EN };
})();
if (typeof window !== 'undefined') window.TAURUS_COURT = TAURUS_COURT;
