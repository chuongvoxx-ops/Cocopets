"""stage 7 (rank III): the sheet painted ready: his colours; what is silver, gold, stone; where her lids close. One or two sheets of colour, one of relief, 1024"""
import numpy as np, cv2, sys, io
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt
from lid import B5 as lidmask,still
W_='/tmp/w-boy5/';lo=np.load(W_+'low.npz');nm=[str(x) for x in lo['names']];I={k:i for i,k in enumerate(nm)}
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));lum=lambda c:c@np.array([.30,.55,.15])
NP=int(np.load(W_+'uvd.npz')['pg'].max())+1;B_=[dict(np.load(W_+'bake%d.npz'%g)) for g in range(NP)];PG=np.concatenate([np.full(len(q['yy']),g) for g,q in enumerate(B_)]);b={k:np.concatenate([q[k] for q in B_]) for k in B_[0]};c=b['c'].astype(np.float32)/255;lab=b['lab'].astype(int);p=np.nan_to_num(b['p'].astype(np.float32));l_=lum(c);L=lambda *q:np.isin(lab,[I[k] for k in q if k in I]);mn,mx=c.min(1),c.max(1);rr=np.maximum(c[:,0],.02)
# her skin round the eyes, for the lids
a=np.abs(p[:,1]-.003)-.071;q=L('head')&(p[:,0]>.05)&(np.hypot(a/.05,(p[:,2]-1.331)/.038)>1.0)&(np.hypot(a/.05,(p[:,2]-1.331)/.038)<1.5)&(p[:,2]<1.33)&(c[:,0]>.75)&(c[:,1]/rr>.6);A_=np.stack([np.ones(q.sum()),a[q]/.05,(p[q,2]-1.331)/.04],1);print('skin round the eyes: mid, outward, up',np.linalg.lstsq(A_,c[q]**2.2,rcond=None)[0].round(3).tolist(),q.sum())
# the plumes' inner side lies in no painted shade
pl=L('pauR','pauL');t=np.maximum(l_,.55*l_+.085);c=np.where(pl[:,None]&(l_<.18)[:,None],c*(t/np.maximum(l_,.02))[:,None],c);l_=lum(c);mn,mx=c.min(1),c.max(1)
# pale light painted on the hair (it would be taken for skin): auburn again, a little lighter where it was light
a=np.abs(p[:,1]-.003);ear=(a>.118)&(p[:,2]>1.235)&(p[:,2]<1.372)&(p[:,0]>-.060)&(p[:,0]<.075)&~((c[:,1]<c[:,0]*.38)&(c[:,0]<.55));hz=L('head')&~ear&(True&((p[:,2]>1.455)|(p[:,0]<-.078)|(a>.140)|((p[:,0]>.125)&(p[:,2]>1.345))));AU=np.array([.64,.315,.25]);t=.9*ss(.49,.62,c[:,1]/rr)*hz*ss(.10,.2,l_);l2=np.where(l_>.33,.33+(l_-.33)*.42,l_);c=c*(1-t[:,None])+np.clip(AU*(l2/lum(AU))[:,None],0,1)*t[:,None];print('pale hair',int((t>.5).sum()));l_=lum(c);mn,mx=c.min(1),c.max(1);rr=np.maximum(c[:,0],.02)
# his hair is chestnut: the violet and orange glints go to one brown, as light as they were
hq=L('head')&~ear&((c[:,1]<c[:,0]*.60)|(hz&(c[:,1]<c[:,0]*.66)))&~((p[:,2]<1.42)&(p[:,0]>.060)&(a<.125)&(c[:,0]>.45)&(c[:,1]>c[:,0]*.50));g_=np.array([1.,.475,.365]);br=np.clip(g_*(l_/lum(g_))[:,None],0,1);c[hq]=c[hq]*.35+br[hq]*.65;l_=lum(c);mn,mx=c.min(1),c.max(1);rr=np.maximum(c[:,0],.02)
hairs=L('pony','lockR','lockL')|(L('head')&(c[:,1]<c[:,0]*.62));skin=(c[:,2]>c[:,0]*.60)&(c[:,0]>c[:,2]*1.12)&(c[:,1]>c[:,2]*.88)&(c[:,0]>.5)&L('head','trunk','legR','legL','handR','handL','eupR','eupL','efoR','efoL','neck','scarf')
sat=(mx-mn)/np.maximum(mx,.02);gold=ss(.72,.56,c[:,2]/rr)*ss(.52,.62,c[:,1]/rr)*ss(.34,.50,c[:,0])
toe=L('legR','legL')&(p[:,2]<.16)&(p[:,0]>.02);brooch=L('scarf','trunk')&(p[:,0]>.045)&(np.abs(p[:,1])<.055)&(p[:,2]>1.04)&(p[:,2]<1.19)
gold=ss(.68,.55,c[:,2]/rr)*ss(.42,.55,c[:,1]/rr)*ss(.30,.46,c[:,0])*(~L('head','neck','eupR','eupL','efoR','efoL','slvR','slvL','wrR','wrL','wfR','wfL'));gold=np.where(L('handR','handL'),gold*(c[:,2]/rr<.5),gold)
# silver: the pale trims and buckles on leather and plumes
silver=gold*0
blade=np.where(L('blR')&(sat<.2)&(l_>.45),.45,0);guard=L('blR','blL')&(c[:,0]>c[:,2]*1.15)&(l_>.25);metal=np.maximum(np.maximum(gold,silver),np.maximum(blade,guard*.9))
pink=ss(.15,.27,np.minimum(c[:,0],c[:,2])-c[:,1])*ss(.50,.64,c[:,2])*L('scarf','trunk','orn','legR','legL');red=ss(.46,.60,c[:,0])*ss(.36,.26,c[:,1]/rr)*(L('wing','wing1','wing2')|(L('orn')&(np.abs(p[:,1])<.06)&(p[:,0]>.1))|(L('legR','legL')&(p[:,2]>.27)&(p[:,0]>.02))|(L('trunk')&(p[:,0]>.05)&(np.abs(p[:,1])<.03)&(p[:,2]>1.0)&(p[:,2]<1.09)));red=np.where(L('wing','wing1','wing2'),red*(c[:,2]/rr<.62),red);gem=np.maximum(pink,red);metal=metal*(gem<.3);metal=np.where(hairs,0,metal)
R=2048;n=b['n'].astype(np.float32)/127
v_=np.zeros(len(p),np.float32);h_=L('head','lockR','lockL');v_[h_]=lidmask(p[h_].astype(float),c[h_].astype(float));print('lids on',{nm[k]:int(x) for k,x in zip(*np.unique(lab[v_>.5],return_counts=True))})
OO=[];EE=[]
for g in range(NP):
    w_=PG==g;yy,xx=b['yy'][w_],b['xx'][w_];im=np.zeros((R,R,8),np.float32);im[yy,xx]=np.c_[np.clip(c,0,1)**2.2,n[:,0],n[:,1],metal,gem,np.ones(len(c))][w_]
    Z=np.zeros((R,R),np.float32);Z[yy,xx]=v_[w_];H_=np.zeros((R,R),bool);H_[yy,xx]=1;ix=edt(~H_,return_distances=False,return_indices=True);Z=still(Z[ix[0],ix[1]]);EE.append(Z.reshape(1024,2,1024,2).mean((1,3)))
    h2=im.reshape(1024,2,1024,2,8).sum((1,3));w=h2[...,7:];h2=np.where(w>0,h2/np.maximum(w,1e-6),0);ix=edt(~(w[...,0]>0),return_distances=False,return_indices=True);OO.append(h2[ix[0],ix[1]])
from halo import SW
for i,(g,t) in enumerate(SW):OO[1][1003:1024,1024-98+i*12:1024-86+i*12]=[*(np.array(g)**2.2),0,0,float(t==1),float(t==2),1];EE[1][1003:1024,926:]=0
def webp(a,q):s=io.BytesIO();Image.fromarray((a*255).round().clip(0,255).astype(np.uint8)).save(s,'WEBP',quality=q,method=6);return s.getvalue()
cols=[np.clip(o[...,:3],0,1)**(1/2.2) for o in OO];half=lambda o:o.reshape(1024,512,2,-1).mean(2) if NP>1 else o;O=np.concatenate([half(o) for o in OO],1);EZ=np.concatenate([half(e[...,None])[...,0] for e in EE],1)
mt=np.where(O[...,6]>O[...,5]*1.1,.35*ss(.25,.6,O[...,6]),np.where(O[...,5]>.3,.5+.5*O[...,5],0));mt=np.where(EZ>0,.34*EZ,mt);nr=np.stack([O[...,3]*.5+.5,O[...,4]*.5+.5,mt],-1)
Q=int(sys.argv[1]) if len(sys.argv)>1 else 86
W=[webp(q,Q) for q in cols]+[webp(nr,Q-(3 if NP>1 else 6))];print('sheets',[len(x) for x in W])
for i,x in enumerate(W):open(W_+'sheet%d.webp'%i,'wb').write(x)
Image.fromarray((np.concatenate(cols+[nr,np.repeat(mt[...,None],3,2)],1)*255).astype(np.uint8)).resize((600*(NP+2),600),Image.LANCZOS).save(W_+'sheets.jpg',quality=90)
