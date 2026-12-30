/* ---------- v712 GAIA: the ground of the world map (the user's own kit, "Cocopets Gaia across three continents": art/gaia.png, src/world.js) ----------
   A painted relief: the picture (assets/gaia/gaia.webp, 1024 x 1536) is a projection from one reference eye, and every point of the ground, the landmarks and the bowl of the whirlpool
   stands at its height on that eye's rays, so the painting lines up exactly from the front and has depth as the camera leans. Scene 0 is Gaia, scene 1 the Dunes seen closer.
   v715 added: the sea past the painting (assets/gaia/sea.webp, woven from the painting's own waves).
   Otherwise kept as the kit has it (coordinates, terraces, profiles, camera, shaders); its demo progress, places and page are not here: the game's own are in 23c. */
const GAIA_RELIEF = (() => {
const TAU=2*Math.PI,{sin,cos,sqrt,hypot,abs,pow,min,max,floor,PI,round}=Math;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
function S(x){x=clamp(x);return x*x*(3-2*x)}
const scenes=[{
 name:'Gaia',w:1024,h:1536,
 points:{

  town:[290,722],tower:[870,614],forest:[214,576],plateau:[264,1367],frozen:[260,239],magma:[932,344],rotten:[714,1238],caldera:[726,140],beacon:[124,620],harbor:[156,697],lake:[730,767],bridge:[443,760],salt:[113,814],cinder:[795,355],cliffs:[953,727],quarry:[917,1042],coral:[829,1444],ferry:[234,852],grey:[723,1329],dusk:[382,1171],thorn:[76,1221],
  r01:[54,738],r02:[297,1113],r03:[755,1063],r04:[904,784],r05:[117,226],r06:[687,289],r07:[148,1119],r08:[910,1372],r09:[660,535],r10:[925,79],r11:[412,143],r12:[244,51],r13:[578,55],abyss:[518,928],
  g01:[128,769],g02:[347,1154],g03:[842,1152],g04:[818,818],g05:[171,292],g06:[773,318],g07:[182,1151],g08:[866,1404],g09:[758,568],g10:[968,98],g11:[358,170],g12:[325,111]
 },
 flocks:[[383,468,6.2],[397,807,6.3],[490,1092,5.7]],
 emit:[[212,573,25,6,2],[217,570,3.3,11,24],[275,487,2.5,11,12],[268,1367,21,12,2],[192,1345,2.5,13,13],[330,1396,2,13,15],[259,223,16,6,1],[270,220,2.4,14,44],[187,209,2.6,14,19],[935,338,23,1,2],[917,323,2.5,15,27],[936,254,2.6,15,18],[719,1256,30,16,1],[743,1236,3.3,17,16],[574,1339,3.5,17,10],[726,140,42,1,2],[759,1076,12,1,1],[739,99,34,3,6],[292,719,21,1,1],[871,617,34,2,1],[868,663,28,2,2],[243,50,23,1,1],[265,55,2,4,18],[298,1108,31,1,2],[309,1108,2.3,4,17],[925,1376,27,1,1],[905,792,22,1,1],[119,232,24,6,1],[412,139,19,1,1],[143,1122,22,1,1],[728,715,22,5,3,.58],[722,707,3,7,16],[418,846,2,7,13],[329,1245,2,7,12],[271,1315,3,7,14],[135,1141,3,7,9],[204,349,20,5,2,.4],[874,588,2.4,4,16],[737,143,2.4,4,18],[687,341,20,6,2],[687,312,4,18,12],[661,534,24,19,1],[242,50,20,20,1]]
},{
 name:'The Dunes',w:1024,h:1536,points:{r03:[533,325],g03:[885,538],camp:[209,1347],spine:[494,605],spring:[340,944]},

 emit:[[534,324,72,1,2],[885,538,42,1,2],[810,617,20,1,2],[962,621,17,1,2],[176,478,22,1,2],[327,1338,24,1,1],[219,1338,29,1,2],[842,1019,20,1,2],[343,942,28,6,2],[231,378,21,6,1],[224,1293,15,3,5],[163,778,149,9,7,.26],[767,1103,164,9,6,.27],[413,978,125,9,6,.13],[309,431,132,9,6,.17],[644,1275,169,9,8,.25],[534,317,3,4,18],[885,538,3,4,15],[219,1338,2,4,13]]
}]
const road=[[218,1347],[296,1287],[417,1264],[339,1231],[249,1172],[191,1103],[297,1044],[376,990],[483,948],[614,915],[643,859],[574,803],[523,745],[510,691],[486,601],[476,524],[477,434],[515,378],[535,328]]


// Gaia • Camera-matched environment. The painting is a projection from the
// reference eye. Its pixel coordinates are not distances on a plan view.
const PITCH=.78, CS=cos(PITCH), SN=sin(PITCH), REF=16400, LEVEL=70
function toWorld(x,y,h){
 const d=y-768,dh=h-LEVEL,k=(REF*CS-dh)/(REF*CS+SN*d)
 return [512+(x-512)*k,768+(d*k+SN*dh)/CS,h]
}
function toPainting(X,Y,Z){
 let k=1-((Y-768)*SN+(Z-LEVEL)*CS)/REF
 return [512+(X-512)/k,768+((Y-768)*CS-(Z-LEVEL)*SN)/k,Z]
}
function upright(py,foot){
 let d=py-768
 return LEVEL+((foot-768)*(REF*CS+d*SN)-d*REF)/(REF*SN-d*CS)
}
// Traced silhouettes of the plateau tops. Elevation interpolates through
// the vertical cliff bands, and the reservoir and open sea have fixed levels.
// These polygons define the six shores and two small offshore groups.

function shelf(target,h,r,points){
 const edges=points.map((p,i)=>{
 let [x,y]=p,[a,b]=points[(i+1)%points.length],dx=a-x,dy=b-y
 return {x,y,dx,dy,d:1/(dx*dx+dy*dy||1),xmin:min(a,x),xmax:max(a,x),ymin:min(b,y),ymax:max(b,y)}
 })
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
 target.push({h,r,edges,x0:min(...xs)-r,x1:max(...xs)+r,y0:min(...ys)-r,y1:max(...ys)+r})
}
const terraces=[[],[]],isle=(h,r,p)=>shelf(terraces[0],h,r,p),mesa=(h,r,p)=>shelf(terraces[1],h,r,p)
// North-west ice shelf
isle(42,13,[[30,181],[26,121],[91,79],[208,138],[305,127],[416,88],[518,130],[528,191],[447,247],[393,264],[413,317],[269,386],[204,346],[143,353],[42,319],[18,286],[35,240]])
isle(96,14,[[27,137],[84,101],[156,119],[226,150],[388,115],[473,114],[510,166],[454,217],[351,231],[339,162],[233,189],[147,157],[54,194]])
isle(62,9,[[47,206],[164,187],[285,215],[382,251],[348,309],[294,315],[222,297],[103,258]])
isle(53,9,[[171,241],[274,246],[337,256],[366,279],[325,302],[222,282]])
// Volcanic crescent. The saucer overhangs the inner bay.
isle(42,12,[[611,187],[667,150],[727,137],[820,158],[959,214],[990,261],[999,341],[932,382],[781,434],[721,394],[581,374],[551,338],[608,315],[702,359],[750,322],[835,327],[871,271],[821,251],[795,209],[719,209],[655,205]])
isle(81,12,[[631,177],[727,129],[855,176],[932,213],[966,245],[936,277],[863,254],[781,198],[661,196]])
isle(60,11,[[889,238],[973,257],[988,338],[945,369],[807,391],[803,358],[870,324]])
isle(45,11,[[559,333],[610,317],[697,335],[794,317],[874,302],[832,361],[790,380],[670,380],[580,363]])
isle(28,7,[[858,89],[912,57],[972,66],[991,106],[945,118],[893,102]])
// Forest coast
isle(40,13,[[42,537],[119,463],[191,446],[259,466],[367,459],[449,514],[473,550],[393,577],[362,606],[431,618],[492,681],[518,757],[531,796],[458,821],[397,864],[303,864],[232,922],[141,899],[81,850],[48,841],[110,788],[152,716],[63,671],[34,653],[86,610]])
isle(50,11,[[42,532],[193,486],[347,497],[410,555],[353,605],[318,629],[200,582],[90,602]])
isle(48,10,[[158,745],[266,660],[431,694],[447,754],[392,822],[312,829],[228,873],[108,843],[112,778]])
isle(10,6,[[33,750],[61,734],[77,769],[47,776]])
// Sanctuary and its lagoon
isle(43,11,[[522,613],[572,566],[730,550],[803,506],[961,565],[996,629],[963,707],[992,760],[958,830],[890,885],[818,859],[723,847],[611,810],[674,790],[757,807],[813,777],[777,730],[672,728],[592,669],[550,648]])
isle(62,10,[[532,604],[639,556],[732,573],[783,602],[750,635],[706,697],[586,650]])
isle(59,12,[[777,623],[795,566],[927,569],[980,617],[954,707],[903,726],[781,694]])
isle(34,9,[[816,752],[928,753],[987,812],[905,861],[723,836],[744,809],[806,818]])
isle(9,5,[[708,767],[737,754],[751,772],[734,782],[701,778]])
// Dream archipelago
isle(39,12,[[27,1086],[100,1016],[229,992],[366,1043],[448,1151],[454,1192],[375,1224],[315,1232],[346,1279],[319,1332],[377,1433],[292,1476],[198,1437],[71,1390],[30,1320],[79,1260],[35,1214],[103,1159]])
isle(49,11,[[56,1079],[172,1022],[301,1055],[405,1144],[364,1179],[215,1162],[100,1147]])
isle(26,9,[[53,1212],[207,1179],[300,1231],[385,1222],[277,1282],[201,1260],[88,1258]])
isle(19,10,[[51,1315],[160,1282],[304,1302],[303,1344],[350,1413],[255,1436],[164,1408],[97,1388]])
// Sunscorch and southern marsh
isle(44,13,[[537,989],[641,945],[729,980],[880,956],[982,997],[997,1087],[929,1132],[967,1248],[847,1268],[790,1320],[747,1381],[668,1411],[539,1371],[485,1340],[526,1272],[598,1267],[540,1206],[596,1155],[485,1080],[493,1057],[610,1016]])
isle(60,12,[[553,987],[665,953],[744,980],[892,959],[965,1001],[978,1050],[932,1125],[803,1111],[682,1133],[553,1090],[534,1060],[622,1022]])
isle(33,11,[[603,1157],[782,1148],[930,1175],[962,1225],[884,1269],[755,1280],[607,1316],[588,1242],[568,1227]])
isle(24,10,[[484,1332],[554,1282],[671,1269],[797,1303],[749,1362],[660,1400],[553,1367]])
isle(26,9,[[789,1444],[851,1401],[954,1398],[969,1447],[910,1471],[807,1466]])


// The Dunes. Free space in the chasm, with three levels of bedrock.
mesa(81,38,[[-104,169],[98,246],[321,175],[371,267],[511,255],[821,199],[1111,240],[1062,338],[966,349],[907,400],[777,409],[752,480],[616,502],[535,442],[373,496],[280,569],[218,594],[285,649],[71,679],[-55,687]])
mesa(110,29,[[149,331],[404,202],[713,191],[829,368],[740,425],[647,451],[501,413],[354,483],[146,506]])
mesa(70,30,[[715,600],[928,586],[1102,618],[1088,757],[988,741],[923,857],[780,944],[665,954],[501,1081],[268,1060],[208,1031],[339,946],[443,802],[557,742],[592,696],[706,660],[661,626]])
mesa(101,27,[[305,997],[445,819],[567,774],[737,836],[622,919],[516,958],[479,1028],[309,1075]])
mesa(91,30,[[711,610],[868,581],[1050,624],[1051,702],[944,693],[802,659],[689,662]])
mesa(85,37,[[-35,1060],[156,1011],[349,945],[476,955],[592,1050],[638,1227],[812,1298],[1070,1224],[1070,1680],[-53,1671]])
mesa(109,30,[[138,1089],[323,972],[532,990],[556,1049],[441,1118],[405,1191],[166,1187]])
mesa(65,29,[[50,1297],[172,1250],[457,1295],[684,1353],[544,1431],[259,1500],[3,1466]])
// Land bridges trace the three painted passes. Each overlaps both adjacent shelves.
isle(47,12,[[309,200],[475,112],[641,107],[747,145],[858,202],[892,263],[891,342],[789,357],[694,365],[551,382],[446,370],[366,365],[329,316],[391,253]])
isle(92,18,[[338,155],[419,99],[504,116],[606,101],[671,109],[724,141],[663,187],[577,205],[478,233],[426,213]])
isle(61,12,[[398,260],[512,222],[625,210],[717,225],[747,278],[689,305],[571,342],[429,360],[374,333]])
isle(36,14,[[48,811],[171,809],[278,837],[386,828],[364,935],[414,1018],[381,1101],[278,1114],[67,1057],[71,983],[28,937],[54,876]])
isle(45,9,[[68,861],[182,876],[315,865],[363,883],[367,963],[332,996],[199,954],[83,955]])
isle(39,10,[[668,812],[766,829],[866,819],[965,811],[996,907],[962,975],[935,1029],[778,1041],[605,1026],[560,1021],[624,937],[664,875]])
isle(50,11,[[698,846],[819,870],[976,843],[961,944],[848,933],[737,977],[642,938]])
isle(26,7,[[26,733],[117,696],[177,708],[160,805],[56,784],[29,775]])
const slopes=[
 [[579,153,110,40,22],[174,914,108,71,9],[742,902,85,54,13],[94,121,62,51,12],[410,137,90,76,21],[334,494,112,50,12],[213,565,135,65,15],[892,995,78,50,12],[843,533,54,32,14],[746,1109,80,59,9]],
 [[422,1089,145,118,8],[438,842,130,140,11],[202,416,99,114,9],[873,738,158,129,11],[766,1374,208,68,6]]]
function strata(k,x,y){
 let h=k?-21:0
 for(let q of terraces[k]){
  if(x<q.x0||x>q.x1||y<q.y0||y>q.y1)continue
  let d=q.r*q.r,inset=false
  for(let e of q.edges){
   if(y<e.ymin-q.r||y>e.ymax+q.r)continue
   if(y>=e.ymin&&y<e.ymax&&(x<e.x+e.dx*(y-e.y)/e.dy))inset=!inset
   if(x<e.xmin-q.r||x>e.xmax+q.r)continue
   let a=x-e.x,b=y-e.y,t=clamp((a*e.dx+b*e.dy)*e.d)
   d=min(d,(a-e.dx*t)**2+(b-e.dy*t)**2)
  }
  h=mix(h,q.h,S(.5+(inset?.5:-.5)*sqrt(d)/q.r))
 }
 for(let [a,b,c,d,v] of slopes[k]){
  let f=1-((x-a)/c)**2-((y-b)/d)**2;if(f>0)h+=v*f*f
 }
 if(!k&&x>387&&x<649&&y>816&&y<1015){
  const r=hypot((x-518)/115,(y-921)/80)
  // Lower the centre of the ocean surface along each registration ray.
  if(r<1.02)h=mix(-37*(1-S(r/.86))+3.6*Math.exp(-((r-.73)**2)/.012),h,S((r-.84)/.18))
 }
 return h
}
// Each profile is sampled from the visible contour. An upright part intersects
// each source ray with its own facade plane. The bridge has its own deck.
const parts=[[],[]]
function piece(k,name,foot,type,width,rows){
 let base=rows[rows.length-1][0],Y=toWorld(512,base,foot)[1]
 parts[k].push({k,name,base,foot,type,width,rows,Y})
}
const G=(name,foot,w,rows,mode='face')=>piece(0,name,foot,mode,w,rows)
const D=(name,foot,w,rows,mode='face')=>piece(1,name,foot,mode,w,rows)
// The cathedral, the great ice shelf and the mountain sanctuary
G('North • snow saddle',87,5,[[83,565,573],[109,544,614],[137,484,646],[161,490,643]],'slope')
G('North • basalt ridge',67,6,[[98,668,673],[143,638,706],[191,576,713],[211,611,722]],'slope')
G('North • headland',52,4,[[212,565,581],[237,544,601],[273,492,615],[297,504,579]],'slope')
G('West • orchard road',45,4,[[870,250,260],[901,210,361],[924,244,356],[954,202,372]],'slope')
G('West • blossom grove',44,5,[[862,110,170],[894,59,179],[931,31,175]],'canopy')
G('East • amber trail',44,5,[[844,721,752],[857,654,772],[899,643,739],[927,628,686]],'slope')
G('East • sandstone terrace',45,4,[[883,928,944],[907,881,976],[943,877,979]],'slope')
G('Cathedral of Uncreation • crown',81,9,[[8,243,244],[36,231,256],[45,220,267],[68,215,275],[87,234,254],[113,243,245]],'spire')
G('Cathedral of Uncreation • west wing',96,5,[[22,202,208],[39,179,193],[53,166,215],[68,164,236],[82,179,232],[94,198,230]],'wing')
G('Cathedral of Uncreation • east wing',96,5,[[21,274,281],[33,287,300],[50,266,317],[63,256,323],[76,255,309],[92,258,279]],'wing')
G('The Choir • golden nave',97,6,[[101,411,412],[113,400,423],[137,394,425],[143,366,452],[169,341,467],[178,360,465]])
G('Pale Aurora • ice arch',63,7,[[165,139,141],[183,78,159],[211,61,179],[245,43,184]],'arc')
G('Frozen Wilds • glass ridge',58,6,[[165,258,259],[192,245,267],[220,224,278],[253,212,312]],'spire')
G('Frozen Wilds • peak',94,4,[[63,409,411],[90,365,443],[133,294,514]],'slope')
G('Frozen Wilds • glacier',29,4,[[290,187,217],[314,149,206],[361,123,184]],'slope')
// Caldera and Yuggoth
G('Blackfire summit',80,10,[[125,717,734],[146,685,753],[164,682,800],[183,662,822],[208,642,831]],'slope')
G('Magma Carta • arch',61,9,[[298,918,942],[311,906,966],[327,886,977],[346,880,982],[362,877,991]],'arc')
G('Magma Carta • spillway',25,4,[[370,872,926],[388,826,895],[429,815,853]],'slope')
G('Magma Carta • basalt ridge',57,5,[[202,940,948],[229,918,970],[263,936,991],[287,908,981]],'slope')
G('Yuggoth Engine • hull',106,8,[[267,705,726],[272,672,744],[283,641,751],[296,624,737],[306,620,714],[314,641,687]],'lens')
G('Yuggoth Engine • cockpit',138,4,[[256,684,701],[260,672,712],[271,660,710],[276,668,699]],'lens')
G('Yuggoth Engine • light column',48,3,[[310,676,695],[345,668,703]],'spire')
G('Yuggoth Engine • receiver',48,7,[[328,644,725],[340,633,744],[361,645,739],[366,661,722]])
G('Yuggoth Engine • flywheel',48,5,[[297,767,780],[306,754,792],[323,746,797],[344,762,786]])
G('Fallen Colours • garden isle',30,4,[[40,927,942],[63,903,974],[79,872,984],[102,907,990]],'slope')
// Greenhollow
G('Ancient Forest • elder canopy',92,23,[[412,159,179],[429,113,215],[457,58,270],[485,29,318],[518,15,349],[556,48,353],[569,94,277]],'canopy')
G('Ancient Forest • hollow',51,8,[[483,180,223],[514,160,259],[545,136,268],[578,122,301],[611,94,311]],'roots')
G('Ancient Forest • west grove',56,7,[[536,97,120],[563,55,120],[604,90,145]],'slope')
G('Pocket Town • keep',54,10,[[597,304,305],[620,293,312],[640,289,321],[665,273,321],[684,271,334],[709,253,341],[748,221,358]])
G('Pocket Town • west turret',54,5,[[650,232,233],[680,216,247],[709,212,251],[729,196,262]])
G('Pocket Town • east turret',54,6,[[650,354,355],[681,340,366],[718,339,374],[745,338,373]])
G('Pocket Town • windmill',42,5,[[809,227,231],[832,213,246],[863,205,245]])
G('Drowned Belfry',9,6,[[687,43,44],[700,31,51],[707,27,60],[732,37,62],[747,42,72],[773,41,79]])
G('Hermit’s Bridge',48,3,[[750,448,483],[762,425,494],[778,421,493]],'deck')
// Petrified Sanctuary
G('Basilica of the Unveiled Eye • nave',63,8,[[484,660,661],[500,651,668],[526,622,696],[557,625,692],[583,624,699]])
G('Basilica of the Unveiled Eye • west steeple',64,5,[[470,621,624],[509,609,634],[517,606,638],[546,610,634],[580,607,635]])
G('Basilica of the Unveiled Eye • east steeple',64,5,[[470,698,701],[511,685,713],[517,680,716],[529,686,712],[582,684,711]])
G('Basilica of the Unveiled Eye • rose window',124,4,[[523,658,662],[534,638,682],[545,657,664]],'pearl')
G('Basilica of the Unveiled Eye • marble stair',63,3,[[578,649,672],[613,635,685]],'slope')
G('Oblivion • keep',59,11,[[489,870,871],[521,865,877],[544,850,891],[554,854,885],[570,855,886],[596,850,892],[624,845,896],[646,829,905],[686,816,922],[704,787,945]])
G('Oblivion • west tower',61,5,[[594,831,832],[637,820,843],[692,803,857]])
G('Oblivion • east tower',60,5,[[606,909,910],[669,897,928],[696,894,951]])
G('Sepulchre • hourglass',37,4,[[752,896,912],[759,883,922],[769,891,916],[785,897,909],[805,888,918],[814,881,923]])
G('Sepulchre • marble gate',37,4,[[738,858,871],[749,847,885],[802,837,888]])
// The library, garden and coral shelf
G('The Library • shrine',51,6,[[1054,133,135],[1076,107,158],[1113,93,170],[1149,97,187]])
G('The Garden • lantern blossom',51,6,[[1074,298,301],[1101,261,338],[1111,263,334],[1129,284,311],[1146,287,308]],'slope')
G('The Garden • star tree',48,8,[[974,192,213],[1006,123,267],[1045,73,333],[1084,150,241],[1136,181,257]],'canopy')
G('Coral Plateau • reef',30,6,[[1184,120,134],[1204,79,146],[1232,75,177],[1286,71,188]],'slope')
G('Coral Plateau • sea fans',22,9,[[1303,205,221],[1329,164,251],[1367,131,232],[1380,145,221]],'slope')
G('Coral Plateau • luminous shell',20,6,[[1334,248,274],[1340,228,291],[1356,223,305],[1385,244,285],[1393,253,281]],'pearl')
// The desert and southern marsh
G('The Mouth • fossil crown',57,9,[[998,774,784],[1018,724,831],[1042,677,848],[1076,658,877],[1107,669,824]],'skull')
G('The Mouth • great rib',65,3,[[959,811,812],[980,783,797],[1017,757,790]],'spire')
G('The Mouth • curved rib',64,3,[[995,698,704],[1027,666,682],[1063,645,660],[1094,640,667]],'spire')
G('The Amber Vigil • mesa',38,5,[[1109,846,867],[1137,809,889],[1161,816,891],[1184,832,882]],'slope')
G('Rotten Land • blighted tree',36,10,[[1118,658,723],[1139,591,769],[1157,565,821],[1193,594,799],[1227,662,762],[1266,604,828],[1281,669,783]],'roots')
G('Rotten Land • east caps',33,4,[[1190,882,900],[1216,848,922],[1243,867,914]],'slope')
G('Rotten Land • violet toadstools',31,5,[[1322,575,592],[1341,548,617],[1383,547,623]],'slope')
G('Rotten Land • crypt',27,3,[[1293,717,723],[1303,705,738],[1331,705,742],[1346,697,753]])
G('Hollow Moon • crescent',26,4,[[1336,885,903],[1348,905,924],[1367,911,934],[1384,909,932],[1404,881,921]])

D('Vertebrae • spanning deck',112,3,[[410,453,508],[433,436,519],[454,433,514],[476,429,511],[502,434,513],[523,434,515],[542,442,521],[571,446,531],[600,448,544],[633,460,552],[665,466,563],[693,472,569],[731,469,573],[757,475,559],[780,487,556]],'bridge')
D('Vertebrae • left rail',107,5,[[431,421,449],[443,403,443],[464,392,435],[479,391,436],[496,400,437],[527,392,437],[559,399,445],[582,411,450],[617,403,455],[652,427,462],[693,421,473],[722,436,473],[748,446,481],[763,471,489]],'bridge')
D('Vertebrae • right rail',107,5,[[419,504,514],[442,514,538],[473,510,548],[503,514,535],[531,514,551],[564,520,562],[601,534,574],[638,546,590],[672,553,595],[719,564,608],[746,561,593],[769,553,577]],'bridge')
D('The Mouth • skull crown',112,15,[[98,482,540],[112,405,596],[128,320,683],[164,283,710],[206,251,728],[258,212,730],[314,196,747],[342,248,724],[395,354,693]],'skull')
D('The Mouth • east tusk',122,6,[[181,732,733],[211,740,760],[246,751,779],[286,753,793],[322,747,791],[351,731,787],[397,710,761],[427,669,729]])
D('The Mouth • left fang',122,4,[[199,400,440],[237,381,421],[277,380,404],[304,390,401],[318,395,399]],'tooth')
D('The Mouth • right fang',122,4,[[199,566,607],[233,589,627],[262,585,620],[291,580,603],[317,579,582]],'tooth')
D('Amber Vigil • arch',96,6,[[461,922,923],[477,927,948],[484,864,952],[509,822,963],[545,816,961],[581,805,971],[606,773,987]],'slope')
D('Amber Vigil • west pylon',92,5,[[525,779,800],[530,770,808],[543,772,806],[552,779,800],[602,775,799],[610,769,805],[618,763,810]])
D('Amber Vigil • east pylon',92,5,[[530,965,989],[536,955,997],[547,963,993],[561,968,989],[606,966,993],[623,958,1003],[634,953,1008]])
D('Lower path • sandstone column',99,11,[[998,498,534],[1008,472,563],[1036,435,581],[1064,418,610],[1094,444,601],[1107,462,593],[1144,456,533],[1196,442,508]],'slope')
D('Crystal guild • obelisk',71,4,[[1260,374,377],[1278,361,391],[1340,354,400],[1354,350,403]])
function bounds(part,y){
 let r=part.rows
 if(y<r[0][0]||y>part.base)return
 for(let j=1;j<r.length;j++)if(y<=r[j][0]){
  let [z,a,b]=r[j-1], [q,c,d]=r[j],f=(y-z)/(q-z)
  return [mix(a,c,f),mix(b,d,f)]
 }
}
function faceH(o,x,y,t){
 let span=o.base-o.rows[0][0],dh=(o.base-y)/span,cyl=1-sqrt(max(0,1-(t*2-1)**2))
 if(o.type==='lens')return o.foot+28*dh+17*sin(dh*PI)*sin(PI*t)-6*cyl
 if(o.type==='wing')return o.foot+span*.74*dh+9*sin(t*PI)-9*cyl
 if(o.type==='spire')return o.foot+span*.77*dh-5*cyl
 if(o.type==='canopy')return o.foot+34*dh+18*sin(dh*PI)-23*cyl
 if(o.type==='arc')return o.foot+span*.83*dh+5*sin(t*PI)
 if(o.type==='roots')return o.foot+span*.68*dh-4*cyl
 if(o.type==='pearl')return o.foot+span*.55*dh+16*sin(t*PI)*sin(dh*PI)
 if(o.type==='deck')return o.foot+2*sin(t*PI)
 if(o.type==='bridge')return o.foot-9*dh+3.5*sin(dh*PI)+.8*sin(t*PI)
 if(o.type==='skull')return o.foot+12+92*dh*(1-.58*cyl)+21*Math.sin(t*PI)+7*sin(3.15*dh)
 if(o.type==='tooth')return 179+(319-y)*.46
 if(o.type==='slope')return o.foot+dh*span*.48*(1-.39*cyl)
 return upright(y,o.Y-o.width*cyl)
}
function hill(sc,x,y){
 const k=+(sc===scenes[1]);let z=strata(k,x,y)
 for(let p of parts[k]){
  const d=bounds(p,y)
  if(d&&d[0]<=x&&d[1]>=x)z=max(z,faceH(p,x,y,(x-d[0])/(d[1]-d[0])))
 }
 return z
}
// The pick ray, DOM label projection and WebGL use precisely the same lens.
function camera(i,v,w,h,orth=false){
 const sc=scenes[i],scale=min(w/sc.w,(h-(h>500?92:98))/sc.h)*v.zoom
 const angle=compensatedPitch(i,v),ax=cos(v.a),bx=sin(v.a),ay=cos(angle),by=sin(angle),cr=cos(v.roll||0),sr=sin(v.roll||0)
 const inv=orth?0:v.zoom/REF, focus=toWorld(v.x,v.y,v.z)
 return {scale,ax,bx,ay,by,cr,sr,inv,focus,
  project(p){
   if(orth)return [w/2+(p[0]-v.x)*scale,v.oy*h+(p[1]-v.y)*scale]
   const c=toWorld(...p)
   let x=c[0]-focus[0],y=focus[1]-c[1],z=c[2]-focus[2],side=ax*x+bx*y,along=ax*y-bx*x,up=ay*along+by*z
   let k=scale/max(.001,1+inv*(by*along-ay*z))
   return [w/2+k*(side*cr-up*sr),v.oy*h-k*(up*cr+side*sr)]
  },
  unproject(x,y,z){
   const X=(x-w/2)/scale,Y=(h*v.oy-y)/scale,up=Y*cr-X*sr,r=X*cr+Y*sr,d=z-focus[2]
   if(orth)return [v.x+X,v.y-Y]
   const f=(up*(1-inv*ay*d)-by*d)/(ay-up*inv*by),s=r*(1+inv*(by*f-ay*d))
   return toPainting(focus[0]+ax*s-bx*f,focus[1]-bx*s-ax*f,z)
  }
 }
}
// A small yaw about a single pivot. No roll, changes of distance or target tracking.
// A continuous sinusoid avoids the visible stop at a repeated animation key.
const ORBIT_PERIOD=20, ORBIT_ANGLE=2.6*PI/180
function orbitalYaw(sec){
 return ORBIT_ANGLE*sin(TAU*sec/ORBIT_PERIOD)
}
function orbitPose(sec){
 return {x:512,y:768,z:LEVEL,a:orbitalYaw(sec),b:PITCH,zoom:.928,roll:0,oy:.5}
}

function compensatedPitch(k,v){return v.b}
function mesh(k,nx=144){
 const sc=scenes[k],W=sc.w,H=sc.h,ny=round(nx*H/W)
 let v=[],e=[],seed=3298,rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 function pt(x,y,z,u,vv,type=0,id=0,arg=0){v.push(x,y,z,u,vv,type,id,arg)}
 function patch(i){e.push(i,i+1,i+2,i+2,i+1,i+3)}
 function surfacePoint(x,y,z,u=x,vv=y){
  const a=toWorld(x,y,z);pt(...a,u/W,vv/H)
 }
 let step=nx+1
 for(let j=0;j<=ny;j++)for(let a=0;a<=nx;a++){
  let x=a*W/nx,y=j*H/ny,p=j*step+a
  surfacePoint(x,y,strata(k,x,y))
  if(j<ny&&a<nx)e.push(p,p+step,p+1,p+1,p+step,p+step+1)
 }
 for(let shell of parts[k]){
  const rows=shell.rows,ys=[rows[0][0]],top=ys[0],bottom=rows.at(-1)[0]
  for(let j=1;j<rows.length;j++){
   const y0=rows[j-1][0],y1=rows[j][0],n=Math.ceil((y1-y0)/6)
   for(let t=1;t<=n;t++)ys.push(mix(y0,y1,t/n))
  }
  const cols=shell.type==='skull'?38:shell.type==='bridge'?7:10
  const wing=6,steps=6,keep=shell.name.includes('keep'),bridge=shell.type==='bridge'
  let edge=keep?49:bridge?11:clamp((bottom-top)*.133,9,36)
  let prev=null
  // Textured return strips sit outside the rigid wall, down into the
  // supporting terrace. Each vertex is also on its source projection ray.
  const stepOut=bridge?13:edge
  for(let j=-steps;j<ys.length+steps;j++){
   const y=j<0?top+j*stepOut/steps:j>=ys.length?bottom+(j-ys.length+1)*min(14,edge)/steps:ys[j]
   let sample=clamp(y,top,bottom),[a,b]=bounds(shell,sample),base=v.length/8
   const level=j<0?1+j/steps:j>=ys.length?1-(j-ys.length+1)/steps:1
   let pad=keep?13:bridge?4:4.4
   let left=a-pad,right=b+pad
   for(let i=-wing;i<=cols+wing;i++){
    let r=clamp(i/cols),q=clamp(1-max(-i,i-cols,0)/wing)
    let x=mix(left,right,r)+edge*(min(0,i)+max(i-cols,0))/wing
    let t=clamp((x-a)/(b-a)),f=faceH(shell,x,sample,t),back=strata(k,x,y)
    let m=S(q)*S(level)
    let z=mix(back-3.8,f,m)
    surfacePoint(x,y,z)
   }
   if(prev!==null)for(let i=0;i<cols+wing*2;i++)e.push(prev+i,base+i,prev+i+1,prev+i+1,base+i,base+i+1)
   prev=base
  }
 }

 // v715: the sea around the painting lies on the same level as the painted one, a few points under it, so that nothing shifts or gapes as the camera turns
 if(!k)for(const [a,b,c,d] of [[-4,5,-4,.003],[-4,5,.997,5],[-4,.004,0,1],[.996,5,0,1]]){const q=v.length/8;for(const y of [c,d])for(const x of [a,b])surfacePoint(x*W,y*H,0);patch(q)}
 const surface=e.length;
 // A deep backdrop, separated from the ground by an air gap.
 let base=v.length/8
 for(let y of [-4,5])for(let x of [-4,5])surfacePoint(x*W,y*H,k?-35:-79)
 patch(base)

 function sprite(x,y,z,r,kind,fn=rand(),ar=1){
  let start=v.length/8
  for(let i of [-1,1])for(let j of [-1,1])pt(x+j*r,y+i*r*ar,z,j,i,kind,fn,ar)
  patch(start)
 }
 for(let [x,y,size,kind,n,l=1] of sc.emit){
  for(let j=0;j<n;j++){
   let a=rand()*TAU,R=(kind===4?66:kind===7?23:kind===3?9:kind===9?4:0)*rand()
   sprite(x+R*cos(a),y+R*sin(a),hill(sc,x,y)+11,size*(1+rand()*.6),kind,rand(),l)
  }
 }
 // Suspended dust and moving cloud banks are spatially separate from the ground.
 for(let i=0;i<(k?154:86);i++)sprite(rand()*W,rand()*H,55+rand()*142,.8+rand()*1.85,4)
 if(!k)for(let [x,y,r] of [[234,585,84],[572,267,78],[658,836,75],[383,1171,68],[793,1295,93]])sprite(x,y,235,r,8,rand(),.45)
 for(let j=0;j<8;j++)sprite((j%2?1:0)*W+(rand()-.5)*85,(.1+floor(j/2)*.28)*H,188+66*rand(),135+rand()*100,8,rand(),.48)
 // Surface gulls have a curved, articulated shoulder, elbow and wing tip.
 if(!k)for(let [x,y,size] of sc.flocks)for(let j=0;j<6;j++){
  let X=x+rand()*86,Y=y+rand()*70,Z=86+rand()*35,sz=size*(.7+rand()*.55),id=rand()
  for(let d of [-1,1]){
   let b=v.length/8
   for(let i=0;i<=9;i++){
    let q=i/9,dx=q*d,dy=-.4*sin(q*3.72)
    for(let a of [-1,1])pt(X+dx*sz,Y+(dy+.15*(1-q*q)*a)*sz,Z+sz*q*.2,dx,a,10,id,sz)
    if(i)patch(b+2*i-2)
   }
  }
 }
 return {v:new Float32Array(v),indices:new Uint32Array(e),surface}
}
const vs=`#version 300 es
precision highp float;
layout(location=0) in vec3 p;
layout(location=1) in vec2 texel;
layout(location=2) in vec3 tag;
uniform vec3 center;
uniform vec4 rot,screen;
uniform vec3 lens;
out vec2 uv;
out vec3 world;
out vec3 fx;
void main(){
 vec3 w=p;uv=texel;fx=tag;
 float t=screen.w,id=tag.y,j=id*6.283;
 int k=int(tag.x);
 if(k==3||k==9){
  float f=fract(id+t*(k==9?.34:.17));w.x+=(k==9?78.:32.)*f+11.*sin(j+t*.61);w.y-=(k==9?18.:84.)*f;w.z+=30.*f;fx.z=sin(3.14159*f);
 }
 if(k==4){
  w.xy+=vec2(22.*sin(t*.41+j),-34.*sin(t*.53+2.*j));w.z+=6.*cos(t*.37+j);
 }
 if(k==5)w.x+=8.*sin(j+3.*t);
 if(k==7){float f=fract(t*.46+id);w.y+=f*18.;w.x+=5.*sin(4.*f+j);fx.z=sin(3.14159*f);}
 if(k==8){w.x+=113.*sin(t*.09+j);w.y+=41.*sin(.13*t+j);}
 if(k==18){float f=fract(id+.56*t);w.x+=sin(4.*f+j)*7.;w.y+=31.*(f-.4);fx.z=sin(3.14159*f);}
 if(k==11){w.x+=14.*sin(.77*t+j);w.y+=10.*cos(.51*t+j);w.z+=7.*sin(t+j);}
 if(k==13||k==14||k==15||k==17){
  float f=fract(id+t*(k==15?.38:k==17?.13:k==13?.19:.12));
  w.y+=(f-.5)*(k==14?87.:-45.);w.x+=9.*sin(6.28*f+j);
  w.z+=(k==14?-21.:16.)*f;fx.z=sin(3.14159*f);
 }
 if(k==10){
  float beat=sin(t*4.2+j);
  w.x+=93.*sin(t*.22+floor(p.y/300.));w.y+=47.*cos(t*.28+floor(p.y/300.))+(abs(uv.x)*.43+uv.x*uv.x*.33)*beat*tag.z;
  w.z+=uv.x*uv.x*beat*tag.z*.56;
 }
 if(k>0){
  float cs=cos(.78),sn=sin(.78),r=w.y-768.,dz=w.z-70.;
  float m=(16400.*cs-dz)/(16400.*cs+sn*r);
  w=vec3(512.+(w.x-512.)*m,768.+(r*m+sn*dz)/cs,w.z);
 }
 vec3 q=w-center;q.y=-q.y;
 float side=dot(q.xy,rot.xy);
 float along=dot(q.xy,vec2(-rot.y,rot.x));
 float up=along*rot.z+q.z*rot.w;
 float depth=1.+lens.z*(along*rot.w-q.z*rot.z);
 float rx=side*lens.x-up*lens.y,ry=side*lens.y+up*lens.x;
 gl_Position=vec4(rx*screen.x,ry*screen.y+screen.z*depth,1.032520325*depth-975.6097561*lens.z,depth);
 world=w;
}`
const fs=`#version 300 es
precision highp float;
in vec2 uv;
in vec3 world,fx;
uniform vec4 screen;
uniform float dusk,desert,awakening;
uniform sampler2D atlas,sea;
out vec4 pixel;
float hash(vec2 v){vec3 r=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));r+=dot(r,r.yzx+33.33);return fract((r.x+r.y)*r.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float cloud(vec2 p){return .53*noise(p)+.26*noise(p*2.1)+.14*noise(p*4.2)+.07*noise(p*8.4);}
void main(){
 float t=screen.w;vec2 P=uv*vec2(1024.,1536.);
 int kind=int(round(fx.x));float a=fx.y*6.283,d=dot(uv,uv);
 if(kind>0){
  float e=max(0.,1.-d);
  if(kind==10){pixel=vec4(vec3(.99,.965,.91)*mix(1.,.68,dusk),.91);return;}
  if(kind>=11){
   if(kind==18){pixel=vec4(.49,.99,1.,e*e*fx.z*.84);return;}
   if(kind==19){pixel=vec4(.94,.47,1.,e*e*(.18+.17*sin(1.88*t)));return;}
   if(kind==20){pixel=vec4(1.,.78,.20,e*e*(.30+.22*cos(1.57*t)));return;}
   if(kind==11){pixel=vec4(.76,1.,.43,e*e*pow(.55+.44*sin(2.2*t+a),1.6));return;}
   if(kind==12){pixel=vec4(1.,.75,.65,(.23+.14*sin(2.*t))*e*e);return;}
   if(kind==13){pixel=vec4(.82,1.,1.,(1.-smoothstep(.07,.2,abs(d-.46)))*fx.z*.8);return;}
   if(kind==14){pixel=vec4(.87,.97,1.,e*fx.z*.92);return;}
   if(kind==15){pixel=vec4(1.,.63,.2,e*fx.z);return;}
   if(kind==16){pixel=vec4(.75,1.,.12,e*e*(.24+.16*cos(1.95*t)));return;}
   pixel=vec4(.79,1.,.16,e*fx.z*.82);return;
  }
  if(kind==1||kind==2||kind==6){vec3 c=kind==1?vec3(1.,.46,.065):kind==2?vec3(.67,.2,1.):vec3(.19,.95,1.);
   pixel=vec4(c+vec3(.33)*exp(-34.*d),(.14+.12*sin(t*1.81+a)+.11*dusk)*e*e+.50*exp(-74.*d));return;}
  if(kind==4){pixel=vec4(vec3(1.,.84,.5),e*e*pow(.5+.5*sin(t*2.5+a),2.)*.99);return;}
  if(kind==5){pixel=vec4(.87,.97,1.,e*e*(.14+.12*sin(t*3.+a)));return;}
  if(kind==7){pixel=vec4(1.,.99,.89,e*fx.z*.72);return;}
  float h=cloud(uv*2.7+vec2(a-.17*t,.15*t));
  vec3 shade=kind==3?vec3(.28,.17,.21):desert>.5?vec3(.99,.68,.42):vec3(.97,.97,1.);
  pixel=vec4(shade*(1.-.44*dusk),e*smoothstep(.24,.79,h)*(kind==8?.59:fx.z*.46));return;
 }
 // Reproject each fragment so the shallow sea and its large backdrop share identical wave coordinates.
 vec2 eye=vec2(world.y-768.,world.z-70.);
 float curve=1.-dot(eye,vec2(sin(.78),cos(.78)))/16400.;
 P=vec2(512.,768.)+vec2(world.x-512.,dot(eye,vec2(cos(.78),-sin(.78))))/curve;
 vec2 sampleUV=P/vec2(1024.,1536.);
 vec3 c=texture(atlas,clamp(sampleUV,vec2(.001),vec2(.999))).rgb;
 float b=min(min(sampleUV.x,1.-sampleUV.x),min(sampleUV.y,1.-sampleUV.y));
 float seaFade=(1.-smoothstep(.24,.53,c.g))*(1.-smoothstep(.08,.26,c.r))*smoothstep(.07,.15,c.b-c.r);
 float edge=1.-smoothstep(0.,.013,b);
 // v715: past the painting the same sea goes on, to the ends of the screen: a tile woven from the painting's own waves, drifting a little.
 // The painted water gives way to it along an uneven line, the shores only at the very rim.
 vec2 gx=dFdx(P),gy=dFdy(P);
 if(desert<.5){float bp=min(min(P.x,1024.-P.x),min(P.y,1536.-P.y));edge=bp>96.?0.:1.-smoothstep(0.,mix(9.,34.+60.*noise(P*.021),seaFade),bp);}
 float cover=noise(P*.004+vec2(.054*t,.021*t));
 vec3 deep=mix(vec3(.020,.141,.220),vec3(.012,.243,.365),cover);
 if(desert<.5&&edge>0.){
  vec2 q=P+3.*vec2(sin(P.y*.021+t*.55),sin(P.x*.017-t*.43)),q2=mat2(.86,.51,-.51,.86)*q*.79+vec2(191.,77.);
  deep=mix(textureGrad(sea,q/504.,gx/504.,gy/504.).rgb,textureGrad(sea,q2/504.,gx*.79/504.,gy*.79/504.).rgb,smoothstep(.38,.62,noise(P*.0031+7.)));
  deep*=mix(.84,1.,smoothstep(-40.,190.,P.y))*mix(1.,.8,smoothstep(1340.,1560.,P.y));
 }
 if(desert>.5)deep=mix(vec3(.15,.083,.19),vec3(.49,.23,.18),cover);
 c=mix(c,deep,edge);
 float water=desert>.5?0.:smoothstep(.048,.27,min(c.b-c.r,c.g-c.r))*smoothstep(.09,.6,c.b)*(1.-smoothstep(61.,84.,world.z));
 if(water>0.){
  vec2 n=P*vec2(.068,.27);
  float sw=noise(n*.39+vec2(t*.4,-t*.8));
  float shine=noise(n+sw*1.72+vec2(.15*t,-.91*t));
  float falls=1.-smoothstep(.0,14.,abs(P.x-333.));falls*=smoothstep(1180.,1190.,P.y)*(1.-smoothstep(1257.,1265.,P.y));falls+=max(0.,1.-length((P-vec2(729.,685.))/vec2(25.,29.)));float waves=.19*falls*noise(P*vec2(.4,.17)-vec2(0.,2.9*t))+.09*(sw-.45)+.07*(shine-.56)+smoothstep(.78,.98,shine)*.49;
  c+=vec3(.75,.95,1.)*water*waves;
 }
 if(desert<.5&&P.y<550.){
  vec2 q=(P-vec2(244.,52.))/vec2(121.,48.);
  float vortex=exp(-abs(length(q)-1.)*15.)*smoothstep(.12,.43,c.b-c.g);
  c+=vortex*vec3(.15,.075,.22)*(.6+.4*sin(3.*atan(q.y,q.x+.0001)+t*1.88495));
  float engine=(1.-smoothstep(0.8,1.,length((P-vec2(685.,302.))/vec2(74.,51.))))*smoothstep(.18,.58,c.b-c.r);
  c+=engine*vec3(.05,.21,.25)*(.45+.55*sin(.095*P.x+.15*P.y-4.08*t));
 }
 if(desert<.5 && P.x>435. && P.x<958. && P.y>1075. && P.y<1425.){
  float toxic=smoothstep(.12,.38,min(c.g-c.b,c.g-c.r+.16));
  c+=vec3(.061,.088,.002)*toxic*sin(1.8*t+P.y*.1+P.x*.03);
 }
 if(desert<.5 && P.x>688. && P.y<474.){
  float lava=smoothstep(.52,.77,c.r-c.b)*smoothstep(.49,.90,c.r);
  c+=lava*vec3(.07,.102,.009)*sin(.20*P.y-t*3.+sin(.075*P.x));
 }
 if(desert>.5){
  float sand=noise(P*vec2(.004,.071)-vec2(.52*t,.23*t));
  c+=.097*vec3(1.,.73,.22)*smoothstep(.51,.95,sand)*smoothstep(.25,.56,c.r);
 }
 float lamps=smoothstep(.69,.97,c.r)*smoothstep(.14,.44,c.r-c.b)*smoothstep(.35,.72,c.g);
 c*=.96+.098*cover;
 vec3 night=c*vec3(.307,.382,.69)+vec3(.046,.038,.09)+vec3(.81,.43,.095)*lamps;
 vec3 result=mix(c,night,dusk);
 if(desert<.5 && abs(P.x-518.)<123. && abs(P.y-919.)<90.){
   // Curling foam over a concave, independently exported ocean basin.
   vec2 z=(P-vec2(518.,919.))/vec2(108.,74.);
   float r=length(z), angle=atan(z.y,z.x+.000001);
   float mask=1.-smoothstep(.83,1.13,r);
   float wake=awakening;
   float phase=angle*4.+r*14.-t*2.513274;
   float spiral=pow(max(0.,.5+.5*sin(phase)),8.);
   float dust=noise(vec2(r*40.+t*3.,cos(angle*13.+r*35.-t*2.)*2.));
   float foam=smoothstep(.14,.48,r)*mask*(spiral*(.12+.5*dust)+.085*dust);
   result+=vec3(.43,.89,.99)*foam*(.65+.45*wake);
   if(wake>.001){
    float ring=exp(-abs(r-.83)*89.)+exp(-abs(r-.88)*79.)*.8;
    float ticks=pow(max(0.,cos(angle*12.+t*1.884956)),17.)*exp(-abs(r-.859)*22.);
    float glow=(.58+.18*sin(t*3.14159))*(1.-smoothstep(.04,.82,r));
    float heart=exp(-r*r*56.)*(.72+.28*sin(t*3.14159));
    float cusp=exp(-abs(r-.47-.034*sin(phase))*37.);
    result=mix(result,result*vec3(.70,.48,.97)+vec3(.15,.018,.32),mask*wake*.96);
    result+=wake*(vec3(.92,.74,.34)*(ring*.76+ticks)+vec3(.58,.14,1.)*(glow+cusp*.8+spiral*mask*.36)+vec3(1.,.83,.95)*heart);
   }
 }
 pixel=vec4(result,1.);

}`

return { scenes, road, hill, camera, mesh, vs, fs, toWorld, orbitalYaw, PITCH, REF, LEVEL };
})();
