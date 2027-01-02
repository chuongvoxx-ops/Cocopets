// Ravenveil's two daggers out of a3.js, as plain lists
const fs=require('fs'),H='/home/claude/wt-hero/';let s=fs.readFileSync(H+'src/js/31y1b-hero-raven.js','utf8');const win={};new Function('window',fs.readFileSync(H+'assets/hero/a3.js','utf8'))(win);
const a=s.indexOf('const W1'),b=s.indexOf('function aura(');const f=new Function('window','atob',s.slice(a,b)+';return unpack;')(win,x=>Buffer.from(x,'base64').toString('binary'));
const V=[],U=[],T=[],K=[];let bn=0;const B={nv:0,m(){return B},c(){return B},oc(){return B},fr(){return B},bn(x){bn=x;return B},vert(p,n,u,v){V.push(p);U.push([u,v]);K.push(bn)},tri(a,b,c){T.push([a,b,c])}};
const it=f(win.HERO_RAVEN.blade,0,B);while(!it.next().done);fs.writeFileSync('/tmp/w-nova/blades.json',JSON.stringify({V,U,T,K}));console.log(V.length,T.length,K.filter(x=>x).length);
win.HERO_RAVEN.tex.forEach((t,i)=>fs.writeFileSync('/tmp/w-nova/rv'+i+'.webp',Buffer.from(t.split(',')[1],'base64')));
