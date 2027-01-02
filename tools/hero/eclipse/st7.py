"""stage 7 (rank V): the sheets painted ready: his colours as they are; what is gold, what is stone; halved, spread past their edges"""
import numpy as np, cv2, sys, io
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt
W_='/tmp/w-raven5/';lo=np.load(W_+'low.npz');nm=[str(x) for x in lo['names']];I={k:i for i,k in enumerate(nm)}
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));lum=lambda c:c@np.array([.30,.55,.15])
OUT=[];EYE=[]
# ---- where her lids close: lid.py
import cv2
from lid import A5 as lidmask,still
h=np.load(W_+'high.npz');HP,HC=h['P'].astype(float),h['C'].astype(float);hn=[str(x) for x in h['names']];q=(h['l']==hn.index('head'))&(HP[:,0]>.05);X,Cx=HP[q],HC[q]**2.2
ay=np.abs(X[:,1]-.001);l=np.hypot((ay-.0575)/.050,(X[:,2]-1.3315)/.0365);r_=Cx[:,1]/np.maximum(Cx[:,0],.01);q=(l>1.0)&(l<1.45)&(X[:,2]<1.335)&(Cx[:,0]>.55)&(r_>.48)&(r_<.72);A_=np.stack([np.ones(q.sum()),(ay[q]-.0575)/.05,(X[q,2]-1.3315)/.04],1);FIT=np.linalg.lstsq(A_,Cx[q],rcond=None)[0];print('her skin round the eyes (linear): mid, outward, up',FIT.round(3).tolist(),int(q.sum()))
for pg in(0,1):
    b=np.load(W_+'bake%d.npz'%pg);c=b['c'].astype(np.float32)/255;lab=b['lab'].astype(int);p=b['p'].astype(np.float32);l_=lum(c);L=lambda *q:np.isin(lab,[I[k] for k in q if k in I]);mn,mx=c.min(1),c.max(1);rr=np.maximum(c[:,0],.02)
    # plumes: the inner side lies in no painted shade (it is seen when she lifts her arms)
    pl=L('mantR','mantL');t=np.maximum(l_,.55*l_+.085);c=np.where(pl[:,None],c*(t/np.maximum(l_,.02))[:,None]*.6+.4*np.array([.34,.20,.50])*(t/.27)[:,None],c)*1. if pl.any() else c;l_=lum(c);mx=c.max(1);mn=c.min(1)
    # the scarf: what the plates' gold left on its edge becomes cloth again
    sf=L('scarf')&((np.abs(p[:,1])>.078)|(p[:,0]<.055));bad=sf&((c[:,1]>c[:,0]*.46)|(c[:,2]>c[:,0]*.80));
    if bad.any():m_=np.median(c[sf&~bad],0);c[bad]=m_*np.clip(l_[bad]/max(lum(m_),.01),.75,1.15)[:,None];l_=lum(c);mx=c.max(1);mn=c.min(1);print('scarf mended',bad.sum())
    hr=L('head','pony','lockR','lockL')&(c[:,1]<c[:,0]*.60);face=L('head')&(p[:,2]<1.415)&(p[:,0]>.03)
    gold=ss(.66,.54,c[:,2]/rr)*ss(.58,.66,c[:,1]/rr)*ss(.30,.46,c[:,0]);skinp=L('eupR','eupL','efoR','efoL','neck')|face|(L('handR','fistL')&(c[:,2]/rr>.45));gold=gold*(~hr)*(~skinp)*(~L('pony','lockR','lockL','wrR','wrL','wfR','wfL'));gold=np.where(L('head')&(p[:,2]<1.40),0,gold);gold=np.where(L('halo'),1,gold);gold=np.where(L('blR')&(l_>.62),gold*.25,gold)
    # the pauldrons' plates: violet silver
    plate=L('pauR','pauL')*ss(.26,.42,l_)*(gold<.4)*.55
    sat=np.minimum(c[:,0],c[:,2])-c[:,1];hi_=L('skirt');gem=ss(.17,.30,sat)*ss(.52,.68,c[:,2])*L('trunk','scarf','pauR','pauL','farmR','farmL','legR','legL','crown','head','bow','skirt','wing','wing1','wing2','blL','blR')*(gold<.3)*(~hr)
    gem=np.where(L('head')&(p[:,2]<1.43),0,gem);gem=np.where(hi_&~((p[:,0]>.055)&(p[:,2]>.36)),0,gem);gem=np.where(hi_,gem*ss(.58,.72,c[:,2]),gem)
    gem=np.where(L('wing','wing1','wing2'),gem*ss(.72,.86,c[:,2])*ss(.60,.44,np.abs(p[:,1])),gem);gem=np.where(L('blL','blR'),0,gem);plate=plate*(gem<.3)
    metal=np.maximum(gold,plate);R=2048;n=b['n'].astype(np.float32)/127
    im=np.zeros((R,R,8),np.float32);im[b['yy'],b['xx']]=np.c_[np.clip(c,0,1)**2.2,n[:,0],n[:,1],metal,gem,np.ones(len(c))]
    # the lids' mask; what lies between the islands takes its nearest island's word
    v_=np.zeros(len(p),np.float32);hd_=L('head')|L('lockR','lockL');v_[hd_]=lidmask(p[hd_].astype(float),c[hd_].astype(float));print('lids on',{nm[k]:int(n) for k,n in zip(*np.unique(lab[v_>.5],return_counts=True))})
    Z=np.zeros((R,R),np.float32);Z[b['yy'],b['xx']]=v_;H_=np.zeros((R,R),bool);H_[b['yy'],b['xx']]=1;ix=edt(~H_,return_distances=False,return_indices=True);Z=still(Z[ix[0],ix[1]]);EYE.append(Z.reshape(1024,2,1024,2).mean((1,3)));print('eye zone',int(Z.sum()))
    h2=im.reshape(1024,2,1024,2,8).sum((1,3));w=h2[...,7:];h2=np.where(w>0,h2/np.maximum(w,1e-6),0);have=w[...,0]>0;idx=edt(~have,return_distances=False,return_indices=True);OUT.append(h2[idx[0],idx[1]])
def webp(a,q):s=io.BytesIO();Image.fromarray((a*255).round().clip(0,255).astype(np.uint8)).save(s,'WEBP',quality=q,method=6);return s.getvalue()
for i,g in enumerate(([.55,.38,.21],[.82,.64,.38],[.98,.87,.62])):OUT[1][1004:1024,1024-92+i*28:1024-64+i*28]=[*(np.array(g)**2.2),0,0,1,0,1]
cols=[np.clip(o[...,:3],0,1)**(1/2.2) for o in OUT];half=lambda o:o.reshape(1024,512,2,8).mean(2);R_=np.concatenate([half(OUT[0]),half(OUT[1])],1);mt=np.where(R_[...,6]>R_[...,5]*1.1,.35*ss(.25,.6,R_[...,6]),np.where(R_[...,5]>.3,.5+.5*R_[...,5],0));ez=np.concatenate([e.reshape(1024,512,2).mean(2) for e in EYE],1);mt=np.where(ez>0,.34*ez,mt);nr=np.stack([R_[...,3]*.5+.5,R_[...,4]*.5+.5,mt],-1)
Q=int(sys.argv[1]) if len(sys.argv)>1 else 82
W=[webp(cols[0],Q),webp(cols[1],Q),webp(nr,Q-2)];print('sheets',[len(x) for x in W])
for i,x in enumerate(W):open(W_+'sheet%d.webp'%i,'wb').write(x)
Image.fromarray((np.concatenate([cols[0],cols[1],nr],1)*255).astype(np.uint8)).resize((1950,650),Image.LANCZOS).save(W_+'sheets.jpg',quality=90)
