"""stage 7: the sheets painted ready: the back's blue and pink light taken out, skin warmed, relief and metal; halved, spread past their edges"""
import numpy as np, cv2, sys
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt
lo=np.load('/tmp/w-tripo/low.npz');nm=[str(x) for x in lo['names']];I={k:i for i,k in enumerate(nm)};N=np.load('/tmp/w-tripo/lowN.npy');ud=np.load('/tmp/w-tripo/uvd.npz')
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));lum=lambda c:c@np.array([.30,.55,.15])
B=[np.load('/tmp/w-tripo/bake%d.npz'%p) for p in(0,1)];B=[{k:b[k] for k in b.files} for b in B]
# ---- her front hair's own row of colours, dark to light
def hair(b):return np.isin(b['lab'],[I[k] for k in('head','lockR','lockL','pony')])
S=[];
for b in B:
    c=b['c']/255.;h=hair(b)&(c[:,0]>c[:,1]*1.45)&(c[:,2]<c[:,1]*1.02)&(c[:,0]-c[:,2]>.08);S.append(c[h])
S=np.concatenate(S);L=lum(S);bins=np.linspace(.05,.62,24);ramp=np.array([np.median(S[(L>=a)&(L<b_)],0) if ((L>=a)&(L<b_)).sum()>200 else [np.nan]*3 for a,b_ in zip(bins[:-1],bins[1:])]);mid=(bins[1:]+bins[:-1])/2;ok=~np.isnan(ramp[:,0]);ramp=ramp[ok];mid=mid[ok];k=np.array([.25,.5,.25]);r2=ramp.copy();r2[1:-1]=ramp[:-2]*.25+ramp[1:-1]*.5+ramp[2:]*.25;ramp=r2;print('hair ramp',mid.min().round(2),mid.max().round(2));print((ramp*255).astype(int).tolist()[::4])
OUT=[]
for pg,b in enumerate(B):
    c=b['c'].astype(np.float32)/255;lab=b['lab'].astype(int);p=b['p'].astype(np.float32);l_=lum(c)
    # hair: pink where his painter lit it from behind -> her copper, as light as it was (a little calmer)
    h=hair(b);skin=(c[:,1]>.56*c[:,0])&(c[:,1]>c[:,2]*.99)&(l_>.22)&(lab==I['head']);grey=(np.ptp(c,1)<.10)
    pink=ss(.96,1.10,c[:,2]/np.maximum(c[:,1],.02))*(c[:,0]>c[:,1]*1.12)*h*(~skin);l2=l_*np.where(h,1-.16*pink,1);t=np.stack([np.interp(l2,mid,ramp[:,j]) for j in range(3)],1)*np.minimum(1,l2/mid[0])[:,None];t=t*(l2/np.maximum(lum(t),.01))[:,None]**.6;c=c*(1-pink[:,None]*.92)+t*pink[:,None]*.92
    # the hair's undersides came grey: copper too, a little deeper
    st=(c.max(1)-c.min(1))/np.maximum(c.max(1),.02);gy=ss(.50,.30,st)*np.where(np.isin(lab,[I['pony'],I['lockR'],I['lockL']]),1,(lab==I['head'])*ss(.05,.0,p[:,0]))*(~skin);l3=lum(c)*.80;t=np.stack([np.interp(l3,mid,ramp[:,j]) for j in range(3)],1)*np.minimum(1,l3/mid[0])[:,None];c=c*(1-gy[:,None])+t*gy[:,None];l_=lum(c)
    # cloth and feathers: the pale blue of the back goes back to the deep teal and ink of the front
    cl=np.isin(lab,[I[k] for k in('skirt','mantR','mantL','trunk')]);sat=(c.max(1)-c.min(1))/np.maximum(c.max(1),.02)
    low=ss(.74,.68,p[:,2])*(lab==I['skirt']);fea=np.isin(lab,[I['mantR'],I['mantL']]);z3=ss(.16,.02,p[:,0])
    bl=low*ss(.005,.05,c[:,1]-c[:,0])*ss(.22,.34,l_)*np.maximum(z3,ss(.46,.60,l_));L2=np.where(l_>.20,.20+(l_-.20)*.34,l_)
    b2=cl*(1-low)*np.where(fea,.40*ss(.10,.36,sat),ss(.16,.30,sat))*ss(.14,.24,l_)*np.maximum(z3,np.where(fea,0,ss(.34,.48,l_)));kn=np.where(fea,.27,.15);L3=np.where(l_>kn,kn+(l_-kn)*np.where(fea,.80,.30),l_)
    hue=c/np.maximum(l_,.01)[:,None];h1=hue*.50+np.array([.52,1.10,1.40])*.50;h2_=hue*.30+np.where(fea[:,None],[.72,1.0,1.56],[.70,1.0,1.62])*.70
    c=c*(1-bl[:,None])+h1*L2[:,None]*bl[:,None];c=c*(1-b2[:,None])+h2_*L3[:,None]*b2[:,None];l_=lum(c);zz=ss(.07,.02,p[:,0]);c=c*(1-zz*(1-np.where(fea&(l_>.34),(.34+(l_-.34)*.80)/np.maximum(l_,.01),1)))[:,None];l_=lum(c)
    if fea.any():   # the feathers' sides came grey and soft out of his pictures: ink between, silver on each rim (told by the form)
        cu=b['m'][:,2].astype(np.float32)/255;rim=ss(.60,.76,cu);pit=ss(.47,.33,cu);side=(lab==I['mantR'])*ss(.05,.12,p[:,1])*ss(.055,.015,p[:,0])*ss(-.14,-.08,p[:,0]);side=np.minimum(side,1)*fea;dk=c*(.62-.34*pit)[:,None];lt=np.maximum(c,np.array([.66,.66,.76]));t_=dk*(1-rim[:,None])+lt*rim[:,None]*.9;c=c*(1-side[:,None])+t_*side[:,None];l_=lum(c);print('curve',np.percentile(cu[fea],[5,25,50,75,95]).round(2))
    sil=cl*ss(.34,.20,sat)*ss(.30,.5,l_)*ss(.06,-.08,p[:,0]);c=c*(1-sil[:,None]*(1-np.array([.97,.95,.88])))
    c=np.where(fea[:,None],c*np.array([.93,.94,1.03]),c)
    # the collar: pale stains where a lock lay on it
    sc_=(lab==I['scarf'])&(p[:,0]<.085)&(p[:,2]>1.10);st=(c.max(1)-c.min(1))/np.maximum(c.max(1),.02);w_=np.maximum(ss(.46,.36,st),ss(1.65,1.42,c[:,2]/np.maximum(c[:,1],.02)))*sc_*ss(.085,.055,p[:,0]);l2=np.minimum(lum(c),.235);pu=np.array([.92,.70,1.75]);c=c*(1-w_[:,None])+l2[:,None]*pu*w_[:,None];l_=lum(c)
    # under the arms: cloth, not the collar's purple
    o_=np.abs(p[:,1]);u_=np.isin(lab,[I['trunk'],I['mantR'],I['mantL']])&(o_>.070)&(p[:,2]<1.118)&(p[:,2]>1.02)&(p[:,0]>-.07)&(p[:,0]<.055);w_=ss(1.35,1.7,c[:,2]/np.maximum(c[:,1],.02))*u_;c=c*(1-w_[:,None])+np.array([.065,.115,.165])*(lum(c)/.13).clip(.6,1.4)[:,None]*w_[:,None];l_=lum(c)
    # skin
    sk=np.isin(lab,[I[k] for k in('head','uarmR','skinL','handR','fistL','farmR','forL','elbL','neck')])&(c[:,0]>c[:,2]*1.10)&(c[:,1]>.52*c[:,0])&(l_>.25)&(c[:,1]>c[:,2]*.93)
    hand=np.isin(lab,[I['handR'],I['fistL']]);sk|=hand&(c[:,0]>.34)&(c[:,0]>c[:,1]*1.12)
    w=sk.astype(np.float32)[:,None];sc=l_[:,None]*np.array([1.36,.96,.76]);mixk=np.where(hand,.75,.38)[:,None]*w;c=c*(1-mixk)+sc*mixk;c=c*(1+w*np.array([.10,.04,.0]))
    # the scratches the scarf's shade left under her chin and on her jaw: gone to clean skin
    b['sk']=sk
    m=b['m'].astype(np.float32)/255;arm=~np.isin(lab,[I[k] for k in('head','lockR','lockL','pony','uarmR','skinL','forL','elbL','neck')])
    sat=(c.max(1)-c.min(1))/np.maximum(c.max(1),.02);metal=arm*np.where(lab==I['scarf'],ss(.22,.12,sat),ss(.34,.20,sat))*ss(.26,.44,l_)*(~sk)
    gold=np.isin(lab,[I['blR'],I['blL']])*(c[:,0]>c[:,2]*1.25)*ss(.25,.45,l_);metal=np.maximum(metal,gold)
    fea=np.isin(lab,[I['mantR'],I['mantL']]);metal=metal*np.where(fea,.35+.45*ss(.02,.07,p[:,0]),1);metal=np.where(lab==I['blR'],metal*.75,metal)
    gem=ss(.10,.22,np.minimum(c[:,1],c[:,2])-c[:,0]*1.15)*ss(.38,.55,l_)*np.isin(lab,[I[k] for k in('scarf','trunk','farmR','farmL','legR','legL','deco','skirt')])
    R=2048;n=b['n'].astype(np.float32)/127
    im=np.zeros((R,R,8),np.float32);im[b['yy'],b['xx']]=np.c_[np.clip(c,0,1)**2.2,n[:,0],n[:,1],metal,gem,np.ones(len(c))]
    sk_=np.zeros((R,R),np.uint8);sk_[b['yy'],b['xx']]=(sk&(p[:,2]<1.262)&(p[:,2]>1.17)&(lab==I['head'])).astype(np.uint8)
    # (chin: dark hairlines are lifted to the skin round them)
    if sk_.any():
        lm=im[...,:3]@np.array([.3,.55,.15],np.float32);hm=np.zeros((R,R),bool);hm[b['yy'],b['xx']]=(lab==I['head'])&(p[:,2]<1.262)&(p[:,2]>1.165)&(np.abs(p[:,1])<.10)&(l_>.10);k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(31,31));mx=cv2.GaussianBlur(cv2.morphologyEx(lm*hm,cv2.MORPH_CLOSE,k),(0,0),6);bad=hm&(lm<mx*.80)&(mx>.05);print('chin dots',bad.sum())
        fill=np.zeros_like(im[...,:3]);good=hm&~bad;idx=edt(~good,return_distances=False,return_indices=True);fl=im[idx[0],idx[1],:3];g=cv2.GaussianBlur(fl,(0,0),5);bd=cv2.GaussianBlur(cv2.dilate(bad.astype(np.float32),np.ones((5,5))),(0,0),2)[...,None]*hm[...,None];im[...,:3]=im[...,:3]*(1-bd)+g*bd
    h2=im.reshape(1024,2,1024,2,8).sum((1,3));w=h2[...,7:];h2=np.where(w>0,h2/np.maximum(w,1e-6),0);have=w[...,0]>0;idx=edt(~have,return_distances=False,return_indices=True);h2=h2[idx[0],idx[1]]
    OUT.append(h2)
import io,json
def webp(a,q,**k):s=io.BytesIO();Image.fromarray((a*255).round().clip(0,255).astype(np.uint8)).save(s,'WEBP',quality=q,method=6,**k);return s.getvalue()
cols=[np.clip(o[...,:3],0,1)**(1/2.2) for o in OUT]
# relief: both sheets side by side at half the width; what is not metal nor stone 0, stone .35, metal 1
half=lambda o:o.reshape(1024,512,2,8).mean(2);R_=np.concatenate([half(OUT[0]),half(OUT[1])],1);mt=np.where(R_[...,6]*.9>R_[...,5],0,R_[...,5]);nr=np.stack([R_[...,3]*.5+.5,R_[...,4]*.5+.5,mt],-1)
Q=int(sys.argv[1]) if len(sys.argv)>1 else 84
W=[webp(cols[0],Q),webp(cols[1],Q),webp(nr,Q-2)];print('sheets',[len(x) for x in W])
for i,x in enumerate(W):open('/tmp/w-tripo/sheet%d.webp'%i,'wb').write(x)
Image.fromarray((np.concatenate([cols[0],cols[1],nr],1)*255).astype(np.uint8)).resize((1950,650),Image.LANCZOS).save('/tmp/w-tripo/sheets.jpg',quality=90)
