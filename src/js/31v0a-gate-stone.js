/* ---------- HD (v678) · GATE_STONE: worn stone, and what lies about on it, for the zodiac gates' floors (31v8, 31v9, 31w8, 31w91) ----------
   The user: "Polish off the graphics of the arenas and the environment of the puzzle parts. They need to match the details of rifts 1 to 5."
     GATE_STONE.GLSL   for a picture painted once (31v0 still): gstone(p, jd, s) one slab at p (tiles), jd tiles inside its joint, s 0 .. 1 its own number -> Gs { h its height, on 1 stone 0 joint, bev 0 at the edge .. 1, crk cracks, pit }:
                       ragged edges with chips out of them, a bevel, hairline cracks, pits, a skin; gtone(...) its colour: dark, body, worn edge, dust in the hollows, joint. glight(...) the light on it: low from the upper left, so that every edge shows
     GATE_STONE.set(o) things in the round laid into a floor's picture, once, behind the loading screen: o = { shot(items, px, pitch, shadow) -> { cv, ax, ay, k }, models: { name: [n => mesh, how many kinds, pitch] } }
         steps(f, get)   the work of f (which puts, wakes and lights through do(...)) as short jobs, one after another, for the loading screen; get() -> the picture's context when they run
         put(c, list, px, x0, y0)   list: [name, kind, x, y (its foot, tiles), size, mirrored, alpha] from the back to the front, c the picture, whose corner is x0, y0        done() lets their pictures go
   Nothing here is drawn in play: it is all in the floor's one picture. ---------- */
var GATE_STONE = (() => {
  const GLSL = `
float gv(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
float gf(vec2 p){float a=.5*gv(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a+=.25*gv(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;return (a+.15*gv(p))*1.111;}
vec2 gc(vec2 p){vec2 b=floor(p),f=p-b;float a=9.,c=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),r=g+vec2(h2(b+g+5.1),h2(b+g+27.7))-f;float d=dot(r,r);if(d<a){c=a;a=d;}else c=min(c,d);}return sqrt(vec2(a,c));}
/* a hairline that wanders over a stone and dies out */
float ghair(vec2 p,float s){vec2 q=p*.62+s*23.+.12*(vec2(gv(p*5.),gv(p*5.+9.))-.5)+.03*(vec2(gv(p*19.),gv(p*19.+9.))-.5);vec2 k=gc(q);return sm(.026,.004,k.y-k.x)*sm(.46,.60,gv(p*.8+s*5.));}
float gpit(vec2 p){vec2 q=p*5.7,i=floor(q),o1=vec2(h2(i+1.3),h2(i+8.1))*.6+.2;float r=(.05+.17*h2(i+4.4))*step(.72,h2(i+2.2));return sm(r+.001,r*.35,length(q-i-o1));}
struct Gs{float h,on,bev,crk,pit;};
Gs gstone(vec2 p,float jd,float s){Gs g;float j=jd+.018*(gv(p*17.)-.5)+.010*(gv(p*47.)-.5)-.062*sm(.58,.80,gv(p*4.7+s*9.))*sm(.17,.0,jd);g.on=sm(.008,.022,j);g.bev=sm(.008,.070,j);g.crk=ghair(p,s)*step(.45,fract(s*7.31))*g.on;g.pit=gpit(p+s*31.)*g.on;
 g.h=mix(-.090+.020*gv(p*23.),.050*g.bev-.034+.034*(s-.5)+.034*(gf(p*1.1+s*9.)-.5)+.0042*(gv(p*27.)-.5)+.0028*(gv(p*59.)-.5)-.026*g.crk-.022*g.pit,g.on);return g;}
vec3 gtone(vec2 p,Gs g,float s,vec3 a,vec3 b,vec3 w,vec3 d,vec3 jt){float n1=gf(p*.9+s*31.),n2=gf(p*3.7+s*17.),n3=gv(p*39.);vec3 r=mix(a,b,sat(.10+.90*n1+.60*(n2-.5)));r*=(.70+.60*fract(s*13.7))*(.86+.28*n3);
 r=mix(r,w,(1.-sm(.20,1.,g.bev))*g.on*(.30+.60*sm(.35,.70,gv(p*3.1))));float du=sm(.46,.74,gf(p*.62+70.)+.24*(1.-g.bev));r=mix(r,d*(.65+.70*gv(p*31.)),du*(.10+.36*(1.-g.bev)));r=mix(r,w*.8,.35*sm(.70,.86,gv(p*7.3+s*3.))*sm(.5,.7,gv(p*1.1+s)));r*=(1.-.74*g.crk)*(1.-.60*g.pit);return mix(jt*(.5+gv(p*11.)),r,g.on);}
/* n's light: a key low from the upper left, a cool sky; k how strongly */
float gkey(vec3 n){return max(0.,dot(n,normalize(vec3(-.62,-.50,.60))));}
`;
  function set(o) { const P = new Map(); let why = '', Q = null, GET = null; const pic = (n, v, k) => { const key = n + v + '@' + k; let p = P.get(key); if (p !== undefined) return p; p = null; const m = o.models[n]; try { p = o.shot([{ g: m[0](v), f: [1, 1, 0, 0, 0, 0, 0, 0] }], k, m[2] == null ? 46 : m[2], m[3] == null ? 1 : m[3]); } catch (e) { why = n + ': ' + (e && e.message || e); } P.set(key, p); return p; };
    /* work asked for while steps() listens is written down, not done */ const later = f => { if (Q) Q.push(() => f(GET())); return !!Q; };
    const steps = (f, get) => { const q = (Q = []); try { f(); } finally { Q = null; } return q.map(j => () => { GET = get; try { j(); } finally { GET = null; } }); };
    function put(c, L, px, x0, y0) { if (Q) { for (let i = 0; i < L.length; i += 3) { const l = L.slice(i, i + 3); later(k => put(k, l, px, x0, y0)); } return; } c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; for (const [n, v, x, y, s, fl, al] of L) { const m = o.models[n]; if (!m) continue; const S = s || 1, K = Math.max(24, Math.round(px * S / 8) * 8), p = pic(n, v % m[1], K); if (!p) continue; const z = px * S / p.k; c.globalAlpha = al == null ? 1 : al; c.save(); c.translate((x - x0) * px, (y - y0) * px); if (fl) c.scale(-1, 1); c.drawImage(p.cv, -p.ax * z, -p.ay * z, p.cv.width * z, p.cv.height * z); c.restore(); } c.restore(); }
    const done = () => { P.forEach(p => { if (p) p.cv.width = p.cv.height = 1; }); P.clear(); };
    return { put, done, pic, steps, later, get why() { return why; }, get n() { return P.size; } }; }
  return { GLSL, set };
})();
