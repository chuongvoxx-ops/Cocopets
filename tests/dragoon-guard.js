/* v735: Icicle Stance in the REAL hurtPet: node tests/dragoon-guard.js. hurtPet and the hook "ward" are cut out of 20b and run on plain stand-ins, the guard is DRAGOON_FIGHT's own */
// the real hurtPet and the real hook, cut out of 20b, run on plain stand-ins; the guard is the real DRAGOON_FIGHT's
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../src/js/20b-game-dungeon.js','utf8');
const a=s.indexOf('function hurtPet(d, src, o) {'),b=s.indexOf('function wipeParty(why)'),body=s.slice(a,b);
const h=s.match(/ward: fn => \{[^]*?return \(\) => \{[^]*?\}; \}/)[0].replace('ward: ','');
const mk=()=>new Function(`let wornBy=null; const petWards=[]; let petWard=null; const me={x:0,y:0,hp:1000,inv:0,sq:0},g={t:1,won:false,buff:{},dmgTaken:0,combo:0,shieldT:0,phoenixT:0,guardHP:0,shownTips:{dodge:1}},ST={hp:1000},F={},FR=null,RX=null,FOOD=null,PFX=null,RULES=null,AN=null,god=false,gndHit=false,SIZE=1,OY=0,party=[{}],cur=0; const accK=()=>0,jobK=()=>0,jumpAir=()=>false,no=()=>{},ring=no,text=no,sparks=no,shake=no,buzz=no,banner=no,touchUI=false,api={sfx:{squeak(){}}}; ${body}; return {me,g,hurtPet,ward:${h},wards:petWards,run:(m,f)=>{const w=wornBy;wornBy=m;try{f()}finally{wornBy=w}}};`)();
const S=mk(),lost=(src,o)=>{S.me.hp=1000;S.me.inv=0;S.hurtPet(200,src,o);return 1000-S.me.hp},foe=x=>({x,y:0,maxhp:10}); let bad=0; const eq=(w,v,t)=>{const k=Math.abs(v-t)<1e-6;if(!k)bad++;console.log(k?'ok':'FAIL',w,v)}; eq('no guard',lost(foe(3)),200);
// her guard as the fight makes it
const vm=require('vm'),W={Math,Object,console,Set,Map,Array,Number,String};W.window=W;vm.createContext(W);vm.runInContext(fs.readFileSync(__dirname+'/../src/js/31ym4-dragoon-fight.js','utf8'),W);
const Q=[],H={ward:S.ward,mons:[],shake(){},hitstop(){},sfx:{}},st={cid:0,yaw:0,stats:{}},ctx={H,S:st,me:S.me,g:S.g,her:{},K:2.8,IV:.42,P:b=>b,on:()=>true,live:()=>true,strike(){},hit(){},inside:()=>[],lane:()=>[],cone:()=>[],pick:()=>null,thick:()=>0,to:()=>0,face:v=>{st.yaw=v},act(){},later:(s,f)=>Q.push([S.g.t+s,f]),field:(s,f)=>Q.push([S.g.t+s,f]),lasting:(s,f)=>Q.push([S.g.t+s,f]),begin:()=>++st.cid,free:()=>true,brk(){},brkAll(){},glide(){},pfx:null};
const J=W.DRAGOON_FIGHT(ctx),step=t=>{while(S.g.t<t){S.g.t+=1/60;for(let i=0;i<Q.length;i++)if(Q[i][0]<=S.g.t){const f=Q[i][1];Q.splice(i--,1);f()}J.update(1/60)}};
J.strong('hg_stance',{t:null,x:1,y:0,a:0},50);step(1.4);eq('braced, from the front',lost(foe(3)),90);eq('from behind',lost(foe(-3)),200);eq('a pool (dot)',lost(foe(3),{dot:true}),200);
let by;S.run(foe(3),()=>{by=lost(null)});eq('a blow that names no source, set going by a foe in front',by,90);eq('a trap of nobody',lost(null),200);
step(2.6);eq('after the second, from the front',lost(foe(3)),200);eq('wards left',S.wards.length,0);process.exit(bad?1:0);
