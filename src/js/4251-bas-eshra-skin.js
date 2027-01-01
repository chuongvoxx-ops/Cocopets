/* ---------- ESHRA THE MANY-LIDDED, his skins (Rift 9, HD; the stone and metal they stand on: 4250, the body: 425a, the play: 425b, the rules: 20zv's). Materials 7250 .. (basboss1) ---------- */
var BAS9_ESHRA_SKIN = (() => {
  'use strict';
  const K = typeof BAS9_KIT12 !== 'undefined' ? BAS9_KIT12 : null; if (!K) return null;
  const EYES = {
    EYR: ['the great eye: a ball of ruby, its look toward +x; f0: look y, look z, slit 0 wide .. 1 a hair, dead ; f1: light, fire, daze, clock', `vec3 d=normalize(s.p);vec2 q=d.yz-s.f0.xy*.30;float r=length(q),a=atan(q.y,q.x),li=s.f1.x,fi=s.f1.y,dz=s.f1.z,tm=s.f1.w;if(dz>.01){a+=dz*(2.2*sm(.0,.6,r)*sin(tm*3.)+1.2*r);}
      /* cut like a stone: twelve long facets over a bowl of fibres, the lower layer seen shifted */ vec2 q2=q*.84+s.v.yz*.05;float a2=atan(q2.y,q2.x),r2=length(q2);float f1_=vn(vec2(a2*9.549+40.,r2*3.-tm*.35)),f2=vn(vec2(a2*23.87+9.,r2*6.)),f3=vn(vec2(a2*57.3+3.,r2*4.-tm*.2));float fib=sat(f1_*.55+f2*.40+f3*.28-.16);float fac=abs(fract(a*1.9099+.5)-.5)*2.;
      float ir=sm(.84,.79,r),lim=sm(.50,.80,r);vec3 lo=mix(vec3(.085,.003,.008),vec3(.60,.030,.020),fib),up=mix(vec3(.42,.012,.016),vec3(1.50,.52,.16),pow(fib,1.7));vec3 c=mix(up,lo,sm(.16,.62,r));c=mix(c,vec3(1.55,.80,.30),sm(.34,.17,r)*(.35+.65*fib)*.75);c*=.62+.62*fac*sm(.15,.5,r);
      /* rings let into it: gold, with degrees cut across; the star of a star ruby */ for(int i=0;i<2;i++){float R=i==0?.735:.455;float g=sm(.022,.010,abs(r-R)),tk=step(.5,fract(a/6.2832*(i==0?72.:36.)+tm*(i==0?.03:-.06)))*sm(.060,.045,abs(r-R+.045))*fine(s,12.);c=mix(c,vec3(1.15,.66,.24)*(.5+.6*f2),max(g,tk*.45));}
      float st=0.;for(int i=0;i<3;i++){float b=a-.35-float(i)*1.0472;st+=exp(-pow(sin(b)*r*17.,2.))*exp(-r*2.3);}c+=vec3(1.3,.55,.38)*st*.30;
      c*=mix(1.,.12,lim*lim);
      /* the slit: a lancet window, a hair of fire down it when it aims */ float w=mix(.135,.030,s.f0.z);float y=q.y;float sl=sm(w+.014,w-.010,abs(q.x)/max(.06,sqrt(sat(1.-pow(abs(y)/.60,1.7)))));float pu=sl*ir;float hal=sm(w+.13,w,abs(q.x))*sm(.66,.40,abs(y))*(1.-pu);c=mix(c,vec3(1.7,.72,.22),hal*(.25+.5*li));
      vec3 wh=mix(vec3(.16,.018,.018),vec3(.050,.004,.007),sm(.80,1.,r));float ve=sm(.024,.0,abs(fb(d*3.3)-.5))+.6*sm(.018,.0,abs(fb(d*7.1+3.)-.5));wh=mix(wh,vec3(.55,.045,.030),sat(ve)*.7*sm(1.05,.80,r));vec3 col=mix(wh,c,ir)*(1.-pu*.99);
      float top_=mix(.30,1.,sm(.62,-.05,q.y)),cau=pow(sat(dot(normalize(vec2(q.x,q.y+.001)),vec2(.30,-.95))),3.)*sm(.10,.55,r)*ir;float al=1.-.94*s.f0.w;s.a=mix(col*.40*top_,vec3(.30,.27,.24)*(.5+.5*fib),s.f0.w*.85);
      s.em=col*ir*(.42+.95*li+1.3*fi)*(.35+1.0*fib)*top_*(1.+1.4*cau)*al+wh*(1.-ir)*.20*li*al+vec3(2.2,1.0,.45)*pu*sm(.030,.004,abs(q.x))*sm(.52,.30,abs(y))*(li*.8+fi*1.6)*al+vec3(2.,1.3,.8)*fi*sm(.50,.0,r)*al;
      s.ro=mix(.26,.6,s.f0.w);s.n=normalize(s.n);s.oc=1.;s.ri=.35;`],
    COR: ['the skin of an eye: clear, a window and its bars in it (blend)', `float nv=sat(dot(s.n,s.v)),fr=pow(1.-nv,2.6);vec3 r=reflect(-s.v,s.n);float w=sm(.925,.965,dot(r,normalize(vec3(-.54,.00,.82)))),b=.10+.90*sm(.03,.08,abs(fract(r.x*6.4+.1)-.5))*sm(.03,.07,abs(fract(r.z*7.+.2)-.5));float l=pow(sat(dot(r,normalize(vec3(.30,.70,.55)))),320.);s.a=vec3(.02,.002,.003);s.em=vec3(1.,.93,.84)*(w*b*.80+l*.9)+vec3(1.,.20,.12)*fr*(.35+.5*s.f1.x);s.al=sat(.02+.34*fr+w*b*.70+l)*(1.-.8*s.f0.w);s.ro=.05;s.ri=.4;`],
  };
  const M = K.skins('basboss1', 7250, EYES);
  return { M, K, EYES };
})();
if (typeof window !== 'undefined') window.BAS9_ESHRA_SKIN = BAS9_ESHRA_SKIN;
