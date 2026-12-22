import sys,os,time,importlib,traceback;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from paint import *;from paint import _bil;import core
# python tools/sculpt/make.py [-q] CC-den ...   see README, 'Building models'
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out','');os.makedirs(OUT,exist_ok=True)
def colours(tex,I,V,F,UV,cam,q,HW,shade=None):
    ys,xs=np.where(I>=0);t=F[I[ys,xs]];a,b,c=q[t[:,0]],q[t[:,1]],q[t[:,2]];px=xs+.5;py=ys+.5;ar=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0])
    u=((b[:,0]-px)*(c[:,1]-py)-(b[:,1]-py)*(c[:,0]-px))/ar;v=((c[:,0]-px)*(a[:,1]-py)-(c[:,1]-py)*(a[:,0]-px))/ar;w=1-u-v
    uv=UV[t[:,0]]*u[:,None]+UV[t[:,1]]*v[:,None]+UV[t[:,2]]*w[:,None];T=tex.shape[0];o=np.full((HW,HW,3),128,np.float32);col=_bil(tex.astype(np.float32),uv[:,0]*T-.5,uv[:,1]*T-.5)
    if shade is not None:
        n=shade[t[:,0]]*u[:,None]+shade[t[:,1]]*v[:,None]+shade[t[:,2]]*w[:,None];col=np.clip((n@np.array([-.4,.75,.55])).clip(0,1)*.75+.35,0,1.2)[:,None]*np.array([[185,180,172]])
    o[ys,xs]=col[:,:3];return np.clip(o,0,255).astype(np.uint8)
def view(V,F,UV,tex,cam,HW=900,shade=None):
    c=Cam(*cam.p,cam.tgt,cam.ky);k=HW/2048;p=list(c.p);p[2]*=k;p[3]*=k;p[4]*=k;c.p=tuple(p);q=c.pro(V).astype(np.float64);return colours(tex,raster(q,F,HW,HW)[1],V,F,UV,c,q,HW,shade)
ENV=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../client/public/env/')
SCAN=dict(slate=('roof_slates_02',26),plank=('weathered_brown_planks',34),stone=('large_sandstone_blocks_01',60),marble=('monastery_stone_floor',44),rock=('rock_face_04',46),earth=('forest_ground_04',44),gold=('rusty_metal_02',30),cloth=('damp_beach_sand_02',40),bark=('bark_brown_02',30))
def dress(C,P,N,ao,own):
    """tops and floors no drawing shows: a scanned surface in the drawing's colour. own: (where, scan, colour, how to lay it)"""
    C=C.copy()
    for w,k,c,*uv in own:
        i=np.where(w(P[:,0],P[:,1],P[:,2],N))[0]
        if len(i)==0:continue
        f,per=SCAN[k];t=cv2.imread(ENV+f+'.webp')[...,::-1].astype(np.float32);t=cv2.GaussianBlur(t,(0,0),.8);m=np.abs(N[i]);u,v=uv[0](*P[i].T) if uv else (np.where((m[:,1]>.6)|(m[:,2]>=m[:,0]),P[i,0],P[i,2]),np.where(m[:,1]>.6,P[i,2],-P[i,1]))
        n=len(i);wd=8192;h=-(-n//wd);pad=lambda z:np.pad(((z/per)%1*1024).astype(np.float32),(0,h*wd-n)).reshape(h,wd);q=cv2.remap(t,pad(u),pad(v),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP).reshape(-1,3)[:n];l=q@np.array([.3,.6,.1]);l=(l/l.mean())[:,None];q=(q/q.mean(0)*.35+l*.65)
        col=np.asarray(c(*P[i].T) if callable(c) else c,np.float32);C[i]=np.clip(col*q**(.8 if k in('gold','cloth') else 1.1),0,255)*(.5+.5*ao[i])[:,None]
    return C
def build(name,fn,quick=False):
    t0=time.time();o=fn();s=o['s'];side=o.get('side','R');V,F=s.mesh();print(name,'sculpt',F.shape[0],f'{time.time()-t0:.0f}s',flush=True)
    A={v:art(name,v) for v in('main','front','side','back')};fx0,fx1,fy0,fy1=box_of(A['front'][1]);U=20.48;hf=None
    def cam(v,az):
        x0,x1,y0,y1=box_of(A[v][1]);k=U;m=A[v][1];b=np.where(m[y1-60:y1-20].any(0))[0];return Cam(az,o.get('el',0),k,(b.min()+b.max())/2,y1,0)
    cams=dict(front=cam('front',0),back=cam('back',180),side=cam('side',-90 if side=='R' else 90));tg=(V.max(0)+V.min(0))/2;mid=lambda m:((box_of(m)[0]+box_of(m)[1])/4096,(box_of(m)[2]+box_of(m)[3])/4096)
    
    for v in('side','back'):c=cams[v];mk=A[v][1];b=box_of(mk);cams[v]=fit(V,F,mk,(c.p[0],o.get('se',0),U,*mid(mk),0,o.get('sky',1.)),(0,0 if not o.get('se') else 6,1.6,.012,.03,0,.12),tg,v)
    cams['front']=fit(V,F,A['front'][1],(0,o.get('fe',7),cams['front'].p[2],*mid(A['front'][1]),0,1),(0,o.get('fs',3),1.0,.015,.03,0,.05),tg,'front');a0,e0=o.get('main',(-25,32));cams['main']=fit(V,F,A['main'][1],(a0,e0,U*.95,*mid(A['main'][1]),.12,1),(8,o.get('mes',4),3,.04,.04,.12,.06),tg,'main')
    flip=np.array([-1.,1,1])
    if quick:
        rows=[];n=grad(s.D,V,s.lo,s.h)
        for v in('main','front','side','back'):
            c=cams[v];r=view(V,F,np.zeros((len(V),2),np.float32),np.zeros((4,4,3),np.uint8),c,700,n);a=cv2.resize(A[v][0],(700,700),interpolation=cv2.INTER_AREA);e=cv2.Canny(cv2.GaussianBlur(cv2.cvtColor(r,cv2.COLOR_RGB2GRAY),(0,0),1),40,90);ov=a.copy();ov[e>0]=[255,60,255];rows.append(np.vstack([r,ov]))
        cv2.imwrite(OUT+name+'.q.jpg',np.hstack(rows)[...,::-1],[1,88]);print(f'  quick {time.time()-t0:.0f}s');return
    import fast_simplification as fs,xatlas
    lv,lf=fs.simplify(V,F,target_count=o.get('tris',15500),agg=5)
    at=xatlas.Atlas();at.add_mesh(lv,lf);co=xatlas.ChartOptions();co.max_iterations=2;po=xatlas.PackOptions();po.resolution=2048;po.padding=5;po.bilinear=True;at.generate(co,po);vm,f,uv=at[0];f=f.astype(np.int32);v=lv[vm];uv=uv.astype(np.float32);nv=grad(s.D,v,s.lo,s.h,s.h*1.6);T=2048
    print('  mesh',len(f),'islands',at.chart_count,f'{time.time()-t0:.0f}s',flush=True)
    q=np.c_[uv*T,np.zeros(len(uv))].astype(np.float64);I=raster(q,f,T,T)[1];ys,xs=np.where(I>=0);t=f[I[ys,xs]];a,b,c=q[t[:,0]],q[t[:,1]],q[t[:,2]];px=xs+.5;py=ys+.5;ar=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]);B=np.stack([((b[:,0]-px)*(c[:,1]-py)-(b[:,1]-py)*(c[:,0]-px))/ar,((c[:,0]-px)*(a[:,1]-py)-(c[:,1]-py)*(a[:,0]-px))/ar],1);B=np.c_[B,1-B.sum(1)]
    mix=lambda Q:(Q[t]*B[...,None]).sum(1)
    P=mix(v).astype(np.float64);ns=mix(nv);ns/=np.linalg.norm(ns,axis=1,keepdims=True)
    for _ in range(2):P-=np.clip(tri3(s.D,P,s.lo,s.h),-.6,.6)[:,None]*grad(s.D,P,s.lo,s.h)
    N=grad(s.D,P,s.lo,s.h);Ng=grad(s.D,P,s.lo,s.h,s.h*2.2)
    ao=np.ones(len(P),np.float32)
    for d in(1,2.5,5):ao-=np.clip(d-tri3(s.D,P+Ng*d,s.lo,s.h).clip(-3,None)-(d-3 if d>3 else 0),0,3)/min(d,3)*.2
    ao=ao.clip(.25,1)
    dep={}
    for k,cm in cams.items():
        qq=cm.pro(V).astype(np.float64);dep[k]=raster(qq,F,2048,2048)[0]
    near={k:cv2.dilate(cv2.resize(d,(512,512),interpolation=cv2.INTER_NEAREST),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))) for k,d in dep.items()}
    er={k:cv2.GaussianBlur(cv2.erode(A[k][1],np.ones((7,7))).astype(np.float32),(0,0),2) for k in A}
    def shot(k,P,Ng,pw,flow=None,mir=False):
        if mir is not False:fl_=np.array([1.,1,-1]) if mir=='z' else flip;P=P*fl_;Ng=Ng*fl_
        cm=cams[k];Q=cm.pro(P);xi=np.clip(Q[:,0].astype(int),0,2047);yi=np.clip(Q[:,1].astype(int),0,2047);vis=(dep[k][yi,xi]<Q[:,2]+.55+.5*(1-(Ng*cm.toward(P)).sum(1)).clip(0,1))
        vis=vis*np.where(near[k][yi//4,xi//4]>Q[:,2]+3.,.012,1.)
        xy=Q[:,:2].copy()
        if flow is not None:xy+=_bil(flow,xy[:,0]/2,xy[:,1]/2)
        m=_bil(er[k][...,None],xy[:,0]-.5,xy[:,1]-.5)[:,0];w=((Ng*cm.toward(P)).sum(1)-.12).clip(0,1)/.88;return _bil(A[k][0].astype(np.float32),xy[:,0]-.5,xy[:,1]-.5),(w**pw)*vis*(m**4)
    sym=o.get('sym',True);pw=5
    def blend(L):
        W=sum(w for _,w in L);C=sum(c*(w**1)[:,None] for c,w in L)/np.maximum(W,1e-6)[:,None];return C,W
    def first():
        L=[shot('front',P,Ng,pw),shot('back',P,Ng,pw)];sg=-1 if side=='R' else 1
        cS,wS=shot('side',P,Ng,pw);cM,wM=shot('side',P,Ng,pw,mir=True);L+=[(cS,wS*.55),(cM,wM*.55)];return L
    L=first()
    def fill(C,W,thr=.025):
        """spots no drawing shows: the calm colour of the material around them, with a worn-stone grain"""
        from scipy.spatial import cKDTree
        from scipy.ndimage import map_coordinates
        ok=W>thr;idx=np.where(ok)[0];idx=idx[::max(1,len(idx)//150000)];bad=np.where(~ok)[0];C=C.copy()
        if len(bad)==0:return C
        K=np.c_[P,Ng*7];g=np.random.default_rng(1);an=idx[g.permutation(len(idx))[:9000]];col=C[idx];lum=col@np.array([.3,.6,.1])
        d,j=cKDTree(K[idx]).query(K[an],k=40,workers=2);q=col[j];l=lum[j];sat=q.max(2)-q.min(2);w=np.exp(-((l-np.median(l,1)[:,None])/22)**2)+1e-3;ac=(q*w[...,None]).sum(1)/w.sum(1)[:,None]
        d,j=cKDTree(K[an]).query(K[bad],k=20,workers=2);w=np.exp(-(d/(d[:,:1]+3.5))**2*2);c=(ac[j]*w[...,None]).sum(1)/w.sum(1)[:,None]
        n=0;Q=P[bad]
        for f,a in((.45,.5),(1.1,.32),(2.6,.24)):N3=g.normal(size=(48,48,48));n=n+a*map_coordinates(N3,(Q*f).T,order=1,mode='grid-wrap')
        N3=g.normal(size=(48,48,48));cr=np.abs(map_coordinates(N3,(Q*.33).T,order=1,mode='grid-wrap')+.25*n);n=np.clip(n*.22,-.35,.4)-.35*np.exp(-(cr/.035)**2)
        C[bad]=np.clip(c*(1+n)[:,None],0,255)*(.6+.4*ao[bad])[:,None];return C
    def image(C):
        tex=np.zeros((T,T,3),np.float32);tex[ys,xs]=C;m=np.zeros((T,T),np.float32);m[ys,xs]=1;k=tex.copy();w=m.copy()
        for sg in(1.5,4,16,64):
            a=cv2.GaussianBlur(tex,(0,0),sg);b=cv2.GaussianBlur(m,(0,0),sg);h=(w==0)&(b>1e-3);k[h]=a[h]/b[h][:,None];w[h]=1
        return k
    # line the three-quarter drawing up with the sculpt, then let it paint what it sees best
    print(f'  first paint {time.time()-t0:.0f}s',flush=True);C,W=blend(L);tex=image(fill(C,W))
    from scipy.optimize import minimize
    ax=cv2.resize(A['main'][0],(384,384),interpolation=cv2.INTER_AREA);ams=cv2.resize(A['main'][1].astype(np.uint8)*255,(384,384),interpolation=cv2.INTER_AREA)/255.;c0=cams['main'];st=cv2.resize(tex,(1024,1024),interpolation=cv2.INTER_AREA)
    def feat(i,m,sg):
        g=i.astype(np.float32)/255*m[...,None];b=lambda q,z:cv2.GaussianBlur(q,(0,0),z);return b(g-b(g,sg*4),sg)*6,b(m.astype(np.float32),sg)
    def move(p):return Cam(c0.p[0]+p[0]*5,float(np.clip(c0.p[1]+p[1]*o.get('mes',5),12,60)),c0.p[2]*(1+.05*p[2]),c0.p[3]+p[3]*60,c0.p[4]+p[4]*60,max(0,c0.p[5]+p[5]*.0012),c0.tgt,c0.ky*(1+.04*p[6]))
    p=np.zeros(7);
    for sg,it in((4,130),(1.8,130)):
        fa,ma=feat(ax,ams,sg)
        def cost(p):
            R=view(v,f,uv,st,move(p),384);m=(np.abs(R.astype(int)-128).max(2)>0)*1.;fr,mr=feat(R,m,sg);return float(np.abs(fr-fa).mean()*1.+1.2*np.abs(mr-ma).mean()+.002*(np.maximum(np.abs(p)-1.5,0)**2).sum())
        r0=cost(p);q=minimize(cost,p,method='Nelder-Mead',options=dict(maxfev=it,initial_simplex=np.vstack([p]+[p+(.5 if sg>3 else .2)*np.eye(7)[i] for i in range(7)])));p=q.x;print(f'  line up {r0:.4f} -> {q.fun:.4f}',np.round(p,1),f'{time.time()-t0:.0f}s',flush=True)
    cams['main']=move(p);dep['main']=raster(cams['main'].pro(V).astype(np.float64),F,2048,2048)[0];near['main']=cv2.dilate(cv2.resize(dep['main'],(512,512),interpolation=cv2.INTER_NEAREST),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
    R=view(v,f,uv,tex,cams['main'],1024);conf=view(v,f,uv,image(np.repeat((np.minimum(W,.3)/.3*255)[:,None],3,1)),cams['main'],1024)[...,0]/255.
    Mr=(np.abs(R.astype(int)-128).max(2)>0).astype(np.float32);a=cv2.resize(A['main'][0],(1024,1024),interpolation=cv2.INTER_AREA);am=cv2.resize(A['main'][1],(1024,1024),interpolation=cv2.INTER_AREA);a[am==0]=128
    g=lambda i:cv2.createCLAHE(3,(8,8)).apply(cv2.cvtColor(i,cv2.COLOR_RGB2GRAY));dis=cv2.DISOpticalFlow_create(2);dis.setFinestScale(1);dis.setPatchSize(12);dis.setVariationalRefinementAlpha(40.);fl=dis.calc(g(R),g(a),None);mag=np.linalg.norm(fl,axis=2);cw=(Mr*(conf*.95+.05)*np.exp(-(mag/14)**4)).astype(np.float32);fl=cv2.GaussianBlur(fl*cw[...,None],(0,0),18)/(cv2.GaussianBlur(cw,(0,0),18)[...,None]+1e-3);fl=fl*2
    mp=o.get('mainw',.42);cM,wM=shot('main',P,Ng,2,fl.astype(np.float32));up=np.clip((Ng[:,1]-.45)/.3,0,1);bw=np.max([w for _,w in L],0);wM=wM*np.maximum(up,.04+.96*(bw<.03));wM=wM*np.where(P[:,1]>o.get('topmax',999),.02*(bw<.03),1.);kill=1-.985*up*(wM>.05)*(o.get('topw',1.)>.5);L=[(c,w*kill) for c,w in L];L.append((cM,wM*np.where(up>.5,o.get('topw',1.),mp)))
    if sym:cN,wN=shot('main',P,Ng,2,fl.astype(np.float32),True);wN=wN*np.maximum(up,.04+.96*(bw<.03));L.append((cN,wN*mp*.25))
    if o.get('front_back'):cZ,wZ=shot('main',P,Ng,2,fl.astype(np.float32),'z');L.append((cZ,wZ*.15*np.where(up>.5,1.,.05)))
    # keep the sharpest source at each spot; soft only where they meet
    W=np.stack([w for _,w in L],1);w2=W/np.maximum(W.max(1,keepdims=True),1e-6);w2=w2**14*(W>1e-4);C=sum(c*w2[:,i:i+1] for i,(c,_) in enumerate(L))/np.maximum(w2.sum(1),1e-6)[:,None];C=dress(fill(C,W.max(1)),P,Ng,ao,o.get('own',[]));tex=image(C).clip(0,255)
    # normal map: true sculpt + fine relief read from the paint
    e1=v[f[:,1]]-v[f[:,0]];e2=v[f[:,2]]-v[f[:,0]];d1=uv[f[:,1]]-uv[f[:,0]];d2=uv[f[:,2]]-uv[f[:,0]];dt=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1];dt=np.where(np.abs(dt)<1e-12,1e-12,dt);Tn=(e1*d2[:,1:]-e2*d1[:,1:])/dt[:,None]
    Tp=Tn[I[ys,xs]];Tp=Tp-ns*(Tp*ns).sum(1,keepdims=True);Tp/=np.maximum(np.linalg.norm(Tp,axis=1,keepdims=True),1e-9);hand=np.sign((np.cross(Tp,-1*np.zeros_like(Tp)+ns)*0).sum(1)+1)
    Bn=(e2*d1[:,:1]-e1*d2[:,:1])/dt[:,None];Bp=np.cross(ns,Tp);Bp*=np.sign((Bp*Bn[I[ys,xs]]).sum(1,keepdims=True)+1e-12)
    n3=np.stack([(N*Tp).sum(1),(N*Bp).sum(1),(N*ns).sum(1)],1)
    lum=(tex@np.array([.3,.6,.1])).astype(np.float32)/255;hi=cv2.GaussianBlur(lum,(0,0),1.)-cv2.GaussianBlur(lum,(0,0),7);gx=cv2.Sobel(hi,cv2.CV_32F,1,0,scale=.25)*o.get('bump',5);gy=cv2.Sobel(hi,cv2.CV_32F,0,1,scale=.25)*o.get('bump',5);n3[:,0]-=gx[ys,xs];n3[:,1]-=gy[ys,xs];n3[:,2]=np.maximum(n3[:,2],.25);n3/=np.linalg.norm(n3,axis=1,keepdims=True)
    # glTF: v runs down the picture, so the green channel follows -v
    n3[:,1]*=-1;nm=image(n3*127.5+127.5);nm[(nm.sum(2)==0)]=[128,128,255]
    hsv=cv2.cvtColor(tex.astype(np.uint8),cv2.COLOR_RGB2HSV).astype(np.float32);gold=np.clip((hsv[...,1]-85)/50,0,1)*np.clip((hsv[...,2]-60)/50,0,1)*((hsv[...,0]>11)&(hsv[...,0]<27))*o.get('metal',1.);gold=cv2.GaussianBlur(gold.astype(np.float32),(0,0),1.5);orm=np.stack([np.full((T,T),255.),255*np.clip(.86-.35*gold-(lum-cv2.GaussianBlur(lum,(0,0),20))*.5,.3,1),255*gold*.75],-1)
    import trimesh;from PIL import Image
    H=v[:,1].max();im=lambda x:Image.fromarray(np.clip(x,0,255).astype(np.uint8));mat=trimesh.visual.material.PBRMaterial(baseColorTexture=im(tex),normalTexture=im(nm),metallicRoughnessTexture=im(orm),metallicFactor=1.,roughnessFactor=1.)
    # triangles go anticlockwise seen from outside
    fc=f if ((np.cross(e1,e2)*nv[f[:,0]]).sum(1)>0).mean()>.5 else f[:,::-1]
    trimesh.Trimesh((v/H).astype(np.float32),fc,vertex_normals=nv,visual=trimesh.visual.TextureVisuals(uv=np.c_[uv[:,0],1-uv[:,1]],material=mat),process=False).export(OUT+name+'.glb')
    big=[];c=cams['main'];views=[c,Cam(-c.p[0],c.p[1],c.p[2],c.p[3],c.p[4],c.p[5],c.tgt,c.ky),Cam(c.p[0]+180,c.p[1],c.p[2],c.p[3],c.p[4],c.p[5],c.tgt,c.ky)]
    pics=[cv2.resize(A['main'][0],(800,800),interpolation=cv2.INTER_AREA)]+[view(v,f,uv,tex,x,800) for x in views];pic2=[view(V,F,np.zeros((len(V),2),np.float32),tex,c,800,grad(s.D,V,s.lo,s.h)),view(v,f,uv,tex,cams['front'],800),view(v,f,uv,tex,cams['side'],800),view(v,f,uv,tex,cams['back'],800)]
    cv2.imwrite(OUT+name+'.jpg',np.vstack([np.hstack(pics),np.hstack(pic2)])[...,::-1],[1,88]);print(f'  done {time.time()-t0:.0f}s seen {(W.max(1)>.02).mean():.2f}',flush=True)
if __name__=='__main__':
    q='-q' in sys.argv;
    for n in [a for a in sys.argv[1:] if a!='-q']:
        m=importlib.import_module(n.split('-')[0]);
        try:build(n,getattr(m,n.split('-')[1]),q)
        except Exception as e:print(n,'FAILED',repr(e)[:200],[x.lineno for x in traceback.extract_tb(e.__traceback__)])
