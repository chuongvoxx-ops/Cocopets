from lib import *
V,T,FV,FT=tripo();m=rmi(game(V),FV);tc=texcol(T,FT);a=row([shot(m,None,tc,-k*np.pi/3*1.0,np.radians(5),c=(0.02,0,.87),h=580/300,W=320,H=580) for k in range(6)]);b=Image.open('/tmp/w-tripo/a-t.png').convert('RGB');o=Image.new('RGB',(a.width,1160));o.paste(a,(0,0));o.paste(b,(0,580));o.save('/tmp/w-tripo/turn.jpg',quality=92)
