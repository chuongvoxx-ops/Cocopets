from lib import *
V,T,FV,FT=tripo();m=rmi(game(V),FV);tc=texcol(T,FT);a=row([shot(m,None,tc,np.radians(-19-k*90),np.radians(5),c=(0.02,.03,.9),h=620/300,W=480,H=620) for k in range(4)]);b=Image.open('/tmp/w-raven5/s-t.png').convert('RGB');o=Image.new('RGB',(a.width,1240));o.paste(a,(0,0));o.paste(b,(0,620));o.save('/tmp/w-raven5/turn.jpg',quality=92)
