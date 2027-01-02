from lib import *
V,T,FV,FT=tripo();G=game(V);m=rmi(G,FV);tc=texcol(T,FT);print(G.min(0).round(3),G.max(0).round(3))
Q=[(0,0,(0,0,1.62),1.15),(180,0,(0,0,1.62),1.15),(90,0,(-.1,0,1.62),1.15),(35,10,(-.1,0,1.62),1.15),
(0,0,(0,0,1.33),.42),(0,0,(0,0,1.1),.5),(180,0,(0,0,1.05),.6),(0,0,(0,.6,1.1),.6),
(0,0,(0,0,.65),.9),(180,0,(0,0,.6),.9),(0,-80,(0,0,.5),.9),(0,89,(0,.5,1.1),.8)]
L=[shot(m,None,tc,np.radians(y),np.radians(p),c=c,h=h,W=640,H=640) for y,p,c,h in Q]
L=[grid(i,np.radians(y),c,h,.1 if h>.7 else .05) if p==0 else i for i,(y,p,c,h) in zip(L,Q)]
o=Image.new('RGB',(2560,1920));[o.paste(i,(k%4*640,k//4*640)) for k,i in enumerate(L)];o.save('/tmp/w-boy5/v1.png')
