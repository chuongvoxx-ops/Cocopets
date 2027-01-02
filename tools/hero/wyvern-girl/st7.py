"""stage 7: the sheets painted ready: what is metal, stone, hair, skin; where her lids close. Two sheets of colour, one of relief, 1024"""
import numpy as np, cv2, sys, io
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt
from lid import G5 as lidmask,still
W_='/tmp/w-goon/';lo=np.load(W_+'low.npz');nm=[str(x) for x in lo['names']];I={k:i for i,k in enumerate(nm)}
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));lum=lambda c:c@np.array([.30,.55,.15])
NP=int(np.load(W_+'uvd.npz')['pg'].max())+1;B_=[dict(np.load(W_+'bake%d.npz'%g)) for g in range(NP)];PG=np.concatenate([np.full(len(q['yy']),g) for g,q in enumerate(B_)]);b={k:np.concatenate([q[k] for q in B_]) for k in B_[0]};c=b['c'].astype(np.float32)/255;lab=b['lab'].astype(int);p=np.nan_to_num(b['p'].astype(np.float32));L=lambda *q:np.isin(lab,[I[k] for k in q if k in I]);rr=np.maximum(c[:,0],.02)
x,y,z=p.T
# round her eyes: what is seen from straight ahead (front.py)
fd=np.load(W_+'front.npz');pl=np.zeros((1400,1900),np.uint8)
for q in lidmask.P:cv2.fillPoly(pl,[np.array(q,np.int32)+[200,400]],255)
dt=cv2.distanceTransform(pl,cv2.DIST_L2,5);ui,vi_=((y+.14)*5000+200).clip(0,1899).astype(int),((1.402-z)*5000+400).clip(0,1399).astype(int);e_=((np.abs(y-.0095)-.066)/.064)**2+((z-1.327)/.050)**2;wf=ss(9,18,dt[vi_,ui])*ss(1.0,.72,e_)*L('head')*(x>.050);k=wf>0
H_,W_2=fd['im'].shape[:2];gx=((y[k]-fd['y0'])*fd['S']).clip(0,W_2-1.001);gz=((z[k]-fd['z0'])*fd['S']).clip(0,H_-1.001);i0,j0=gx.astype(int),gz.astype(int);fx,fz=(gx-i0)[:,None],(gz-j0)[:,None];I_=fd['im'];cf=(I_[j0,i0]*(1-fx)+I_[j0,i0+1]*fx)*(1-fz)+(I_[j0+1,i0]*(1-fx)+I_[j0+1,i0+1]*fx)*fz;c[k]=c[k]*(1-wf[k][:,None])+cf*wf[k][:,None];print('seen from ahead',int(k.sum()))
# her face and ears: skin; all else of the head that is not crown is hair, and hair is red: the pale light painted on it would be taken for skin
ya=np.abs(y-.0095);f_=lidmask(p.astype(float)[:1],c.astype(float)[:1]) if 0 else None
ear=(ya>.100)&(z>1.235)&(z<1.365)&(x>-.060)&(x<.060)&(c[:,1]>c[:,0]*.50)
W,H=1500,800;poly=np.zeros((1400,1900),np.uint8)
for q in lidmask.P:cv2.fillPoly(poly,[np.array(q,np.int32)+[200,400]],255)
u=((y+.14)*5000+200).astype(int).clip(0,1899);v=((1.402-z)*5000+400).astype(int).clip(0,1399);front=(x>.045)&((poly[v,u]>0)|(z<1.302));near=(x>.03)&(z<1.47)&(ya<.125)&(c[:,1]>c[:,0]*.56)&(c[:,2]>c[:,0]*.45)
jaw=(z<1.262)&(c[:,1]>c[:,0]*.50)
wide=cv2.dilate(poly,np.ones((91,91),np.uint8));skc=(c[:,1]>c[:,0]*.52)&(c[:,2]<c[:,0]*.92)&(c[:,0]>.45);face=L('head')&((front&skc)|ear|jaw|(near&(wide[v,u]>0)&skc)|((dt[v,u]>10)&(x>.045)))
hair=(L('head')&~face)|L('pony');tie=L('pony','head')&hair&(c[:,2]>c[:,0]*.98)&(z>1.50);hair&=~tie
l_=lum(c);AU=np.array([.72,.28,.25]);pale=np.maximum(ss(.44,.56,c[:,1]/rr),ss(.46,.58,c[:,2]/rr))*hair;l2=np.where(l_>.42,.42+(l_-.42)*.45,l_);hue=np.maximum(pale,.62*hair);l2=l_*(1-pale)+l2*pale;c=c*(1-hue[:,None])+np.clip(AU*(l2/lum(AU))[:,None],0,1)*hue[:,None];print('pale hair',int((pale>.5).sum()),'skin',int(face.sum()),'tie',int(tie.sum()))
l_=lum(c);mn,mx=c.min(1),c.max(1);rr=np.maximum(c[:,0],.02);sat=(mx-mn)/np.maximum(mx,.02)
a=ya-.068;q=face&(x>.05)&(np.hypot(a/.05,(z-1.325)/.038)>1.0)&(np.hypot(a/.05,(z-1.325)/.038)<1.5)&(z<1.325)&(c[:,0]>.75)&(c[:,1]/rr>.6);A_=np.stack([np.ones(q.sum()),a[q]/.05,(z[q]-1.325)/.04],1);print('skin round the eyes: mid, outward, up',np.linalg.lstsq(A_,c[q]**2.2,rcond=None)[0].round(3).tolist(),q.sum())
# stones: cyan, lit from within; the ice of the horns half so
body=~hair&~face&~L('wingR','neck','handR','handL');cy=ss(.50,.34,c[:,0]/np.maximum(c[:,2],.02))*ss(.52,.66,c[:,1]/np.maximum(c[:,2],.02))*ss(.45,.60,c[:,2]);gem=cy*(body&L('trunk','skirt','pauR','pauL','legR','legL','armR','armL','farmR','farmL'));horn=L('orn')&(z>1.55)&(c[:,2]>c[:,0]*1.30);gem=np.where(L('orn'),np.where(horn,.42*ss(1.25,1.6,c[:,2]/rr),cy),gem);tip=L('tail')&(z<.52)&(c[:,2]>c[:,0]*1.35);gem=np.where(tip,.8*cy+.2,gem)
gem=np.where(L('skirt')&(np.abs(y)>.06),0,gem)   # (the cloth has cyan in it too)
# steel: the plates, and the pale trims of the cloth
plate=L('pauR','pauL','armR','armL','farmR','farmL','orn','legR','legL','trunk');pale_=ss(.36,.50,l_)*ss(.46,.34,sat);trim=ss(.40,.50,l_)*ss(.94,1.02,c[:,0]/np.maximum(c[:,2],.02))
metal=np.where(plate,pale_,0);metal=np.where(L('skirt'),np.maximum(trim,pale_*(z>.88)),metal);metal=np.where(L('tail'),.35*pale_,metal);metal=np.where(L('wingR'),ss(.52,.66,l_)*ss(.34,.22,sat),metal);metal=metal*(gem<.3)*~(hair|face)
R=2048;n=b['n'].astype(np.float32)/127;n[:,:2]*=(1-wf)[:,None]
v_=np.zeros(len(p),np.float32);h_=L('head');v_[h_]=lidmask(p[h_].astype(float),c[h_].astype(float));print('lids on',int((v_>.5).sum()))
OO=[];EE=[]
for g in range(NP):
    w_=PG==g;yy,xx=b['yy'][w_],b['xx'][w_];im=np.zeros((R,R,8),np.float32);im[yy,xx]=np.c_[np.clip(c,0,1)**2.2,n[:,0],n[:,1],metal,gem,np.ones(len(c))][w_]
    Z=np.zeros((R,R),np.float32);Z[yy,xx]=v_[w_];H_=np.zeros((R,R),bool);H_[yy,xx]=1;ix=edt(~H_,return_distances=False,return_indices=True);Z=still(Z[ix[0],ix[1]]);EE.append(Z.reshape(1024,2,1024,2).mean((1,3)))
    h2=im.reshape(1024,2,1024,2,8).sum((1,3));w=h2[...,7:];h2=np.where(w>0,h2/np.maximum(w,1e-6),0);ix=edt(~(w[...,0]>0),return_distances=False,return_indices=True);OO.append(h2[ix[0],ix[1]])
def webp(a,q):s=io.BytesIO();Image.fromarray((a*255).round().clip(0,255).astype(np.uint8)).save(s,'WEBP',quality=q,method=6);return s.getvalue()
cols=[np.clip(o[...,:3],0,1)**(1/2.2) for o in OO];half=lambda o:o.reshape(1024,512,2,-1).mean(2) if NP>1 else o;O=np.concatenate([half(o) for o in OO],1);EZ=np.concatenate([half(e[...,None])[...,0] for e in EE],1)
mt=np.where(O[...,6]>O[...,5]*1.1,.35*ss(.2,.55,O[...,6]),np.where(O[...,5]>.25,.5+.5*O[...,5],0));mt=np.where(EZ>0,.34*EZ,mt);nr=np.stack([O[...,3]*.5+.5,O[...,4]*.5+.5,mt],-1)
Q=int(sys.argv[1]) if len(sys.argv)>1 else 86
Wb=[webp(q,Q) for q in cols]+[webp(nr,Q-3)];print('sheets',[len(x) for x in Wb])
for i,x in enumerate(Wb):open(W_+'sheet%d.webp'%i,'wb').write(x)
Image.fromarray((np.concatenate(cols+[nr,np.repeat(mt[...,None],3,2)],1)*255).astype(np.uint8)).resize((700*(NP+2),700),Image.LANCZOS).save(W_+'sheets.jpg',quality=90)
