"""where her lids close: on her face only. Inside the edges of fringe, locks and brows (traced on a straight view of the model, 5000 points a unit), and behind the locks' edges too (her head turns: what they hide from the front is seen from the side), told from hair by colour. Sharp at the hair, soft on the cheek."""
import numpy as np,cv2
class Lid:
    def __init__(s,y0,at,polys,red,far=9999,up=.042,crease=None,top=None):s.up=up;s.crease=crease;s.top=top;s.y0,s.at,s.red,s.far=y0,at,red,far;s.P=[np.array(q,np.int32) for q in polys]
    def __call__(s,p,c):
        """p: places, c: colours 0..1 (sRGB)"""
        W,H=1500,800;ins=np.zeros((H,W),np.uint8)
        for q in s.P:cv2.fillPoly(ins,[q],255)
        el=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*n+1,)*2);deep=cv2.erode(ins,el(26));wide=cv2.dilate(ins,el(70))
        u=((p[...,1]-s.y0)*5000);v=((1.402-p[...,2])*5000);ok=(u>=0)&(u<W-1)&(v>=0)&(v<H-1)&(p[...,0]>.045);ui,vi=np.where(ok,u,0).astype(int),np.where(ok,v,0).astype(int);I,D,X=[np.where(ok,m[vi,ui]>0,False) for m in(ins,deep,wide)]
        a=np.abs(p[...,1]-s.at[0])
        B=lambda a,z:np.stack([a*0+1,a*10,(a*10)**2,(a*10)**3,(z-1.33)*25,((z-1.33)*25)**2,a*10*(z-1.33)*25,(a*10)**2*(z-1.33)*25],-1)
        k=I&(D|(c[...,1]>c[...,0]*.5));
        for _ in range(6):w=np.linalg.lstsq(B(a[k],p[...,2][k]),p[...,0][k],rcond=None)[0];d=p[...,0]-B(a,p[...,2])@w;k=k&(np.abs(d)<max(.003,2*np.std(d[k])))
        r=c[...,1]/np.maximum(c[...,0],.02);hair=(r<s.red)&(c[...,0]>.20)
        outer=X&~I&(a>s.at[1]+.020)&(v>np.where(u<740,205,150))&(v<500)&(u<s.far)&(np.abs(d)<.012)&~hair
        f=D|(I&~(hair&(d>-.004)))|outer
        if s.crease is not None:   # at the temple the face turns away: it ends on the crease before the lock (z, x)
            zz,xx=np.array(s.crease).T;t_=np.clip((p[...,0]-np.interp(p[...,2],zz,xx))/.0025,0,1);f=np.where(a>.100,(I|(X&(v>200)))&(a<.130)&(p[...,0]<.105),f)*np.where(a>.100,t_,1)
        q=a-s.at[1];e=p[...,2]-s.at[2]-.10*q;l=(np.abs(q/np.where(q>0,.080,.050))**3+np.abs(e/np.where(e>0,s.up,.0365))**3)**(1/3);t=np.clip((1.16-l)/.24,0,1);g=1.
        if s.top:   # soft towards the brow (skin there), not towards the hair: [u from, u to, v above]
            o=np.zeros((H,W),np.uint8)+1
            for u0,u1,v1 in s.top:o[:v1,u0:u1]=np.where(ins[:v1,u0:u1]>0,1,0)
            g=np.where(ok,cv2.distanceTransform(o,cv2.DIST_L2,5)[vi,ui]/24.,0).clip(0,1);g=g*g*(3-2*g)
        return (f*g*t*t*(3-2*t)).astype(np.float32)
A5=Lid(-.135,(.001,.0575,1.3315),[[(182,212),(250,192),(330,158),(385,146),(450,170),(500,188),(528,200),(531,272),(556,294),(580,296),(582,360),(596,370),(655,335),(700,420),(640,600),(420,600),(362,546),(300,508),(250,468),(212,402),(196,345),(188,290)],[(722,262),(745,295),(774,262),(802,220),(860,202),(920,168),(985,138),(1034,166),(1060,208),(1082,252),(1087,300),(1086,362),(1076,428),(1056,478),(1008,512),(1030,522),(1070,531),(1000,600),(760,600),(690,420),(690,330)]],.42)
A3=Lid(-.14,(.003,.0595,1.330),[[(166,212),(186,183),(226,192),(272,175),(330,150),(374,124),(402,146),(480,188),(550,219),(574,232),(579,258),(594,266),(622,226),(624,340),(634,390),(700,352),(745,420),(640,640),(420,640),(340,534),(326,514),(277,496),(277,477),(238,416),(219,350),(210,300),(172,248)],[(794,250),(820,261),(849,236),(884,204),(892,170),(960,142),(1040,117),(1097,97),(1132,152),(1167,202),(1178,250),(1183,300),(1180,356),(1160,402),(1126,457),(1100,490),(1038,518),(1040,537),(1000,640),(760,640),(700,420),(730,330)]],.47,740)
def still(Z):
    """single points that stand alone go with their neighbours"""
    return cv2.medianBlur(cv2.morphologyEx((Z*255).round().astype(np.uint8),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13))),9).astype(np.float32)/255
A1=Lid(-.14,(.003,.067,1.328),[[(134,252),(212,203),(302,122),(400,152),(480,198),(560,248),(584,254),(584,330),(570,418),(548,440),(552,470),(700,480),(740,570),(640,660),(420,660),(288,640),(232,568),(187,490),(157,420),(142,340)],[(908,208),(985,175),(1080,131),(1180,95),(1228,80),(1260,142),(1288,222),(1303,300),(1311,370),(1306,430),(1283,490),(1238,540),(1212,556),(1170,585),(1165,605),(1100,660),(900,660),(700,560),(705,452),(800,388),(862,312)]],.47)
B1=Lid(-.14,(.006,.071,1.331),[[(86,190),(98,122),(160,96),(240,92),(330,98),(400,128),(470,164),(560,204),(604,206),(620,217),(700,288),(790,347),(880,386),(940,402),(820,540),(600,600),(420,610),(300,600),(236,582),(192,507),(149,407),(117,307),(96,232)],[(876,194),(1000,145),(1115,92),(1180,127),(1258,146),(1278,143),(1310,128),(1378,178),(1366,238),(1342,332),(1310,422),(1264,502),(1210,572),(1150,605),(900,605),(820,545),(880,402),(944,394),(914,310),(888,240)]],.47,up=.052,crease=[(1.285,.080),(1.300,.0735),(1.310,.0695),(1.320,.0670),(1.335,.0640),(1.365,.0625),(1.38,.066)],top=[(112,600,212),(880,1290,200)])
