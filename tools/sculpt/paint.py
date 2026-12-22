import numpy as np,numba as nb,math,cv2,os
from numba import prange
C=__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'../../art-source/buildings/')
def art(n,v):
    """drawing + cut-out mask; everything flat grey is background, holes included"""
    im=cv2.imread(f'{C}{n}-{v}.webp').astype(np.float32);H=im.shape[0]
    im=cv2.resize(im,(2048,2048),interpolation=cv2.INTER_CUBIC);s=cv2.resize(im,(512,512),interpolation=cv2.INTER_AREA)
    bd=np.zeros((512,512),bool);bd[:6]=bd[-3:]=True;bd[:,:4]=bd[:,-4:]=True
    yy,xx=np.mgrid[0:512,0:512]/512.;A=np.c_[np.ones(bd.sum()),xx[bd],yy[bd],xx[bd]**2,yy[bd]**2];bg=np.zeros_like(s)
    ref=np.median(s[bd],0);ok=np.abs(s[bd]-ref).max(1)<16
    for c in range(3):k=np.linalg.lstsq(A[ok],s[bd][ok,c],rcond=None)[0];bg[...,c]=k[0]+k[1]*xx+k[2]*yy+k[3]*xx**2+k[4]*yy**2
    B=cv2.resize(bg,(2048,2048));d=np.abs(im-B).max(2);d=cv2.GaussianBlur(d,(0,0),1.2);cand=(d<9).astype(np.uint8)
    nl,L,st,_=cv2.connectedComponentsWithStats(cand,connectivity=4);keep=np.zeros(nl,bool);edge=np.unique(np.r_[L[0],L[-1],L[:,0],L[:,-1]]);keep[edge]=True
    var=cv2.GaussianBlur(np.abs(cv2.Laplacian(im.mean(2),cv2.CV_32F)),(0,0),4)
    for i in range(1,nl):
        if st[i,4]>900 and var[L==i].mean()<1.6: keep[i]=True
    keep[0]=False;m=(~keep[L]).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5)))
    nl,L,st,_=cv2.connectedComponentsWithStats(m);m=np.isin(L,[i for i in range(1,nl) if st[i,4]>1500]).astype(np.uint8)
    return cv2.cvtColor(np.clip(im,0,255).astype(np.uint8),cv2.COLOR_BGR2RGB),m
def box_of(m):
    y,x=np.where(m);return x.min(),x.max(),y.min(),y.max()
class Cam:
    """ortho or perspective camera into a 2048 picture"""
    def __init__(s,az,el,scale,cx,cy,persp=0.,tgt=(0,0,0),ky=1.): s.ky=ky;s.p=(az,el,scale,cx,cy,persp);s.tgt=np.asarray(tgt,float)
    def basis(s):
        a,e=map(math.radians,s.p[:2]);b=np.array([math.sin(a)*math.cos(e),math.sin(e),math.cos(a)*math.cos(e)]);r=np.array([math.cos(a),0,-math.sin(a)]);return r,np.cross(b,r),b
    def pro(s,P):
        r,u,b=s.basis();Q=P-s.tgt;x,y,z=Q@r,Q@u,Q@b;_,_,k,cx,cy,p=s.p;w=1/(1-z*p) ;return np.stack([cx+x*k*w,cy-y*k*w*s.ky,z],-1)
    def toward(s,P):
        r,u,b=s.basis();p=s.p[5]
        if p<1e-6:return np.broadcast_to(b,P.shape)
        e=s.tgt+b/p-P;return e/np.linalg.norm(e,axis=-1,keepdims=True)
@nb.njit(fastmath=True,cache=True)
def raster(V,F,W,H):
    Z=np.full((H,W),-1e9,np.float32);I=np.full((H,W),-1,np.int32)
    for i in range(len(F)):
        a,b,c=V[F[i,0]],V[F[i,1]],V[F[i,2]];ar=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
        if abs(ar)<1e-9:continue
        x0=max(0,int(math.floor(min(a[0],b[0],c[0])-.5)));x1=min(W-1,int(math.ceil(max(a[0],b[0],c[0]))));y0=max(0,int(math.floor(min(a[1],b[1],c[1])-.5)));y1=min(H-1,int(math.ceil(max(a[1],b[1],c[1]))))
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):
                px=x+.5;py=y+.5;u=((b[0]-px)*(c[1]-py)-(b[1]-py)*(c[0]-px))/ar;v=((c[0]-px)*(a[1]-py)-(c[1]-py)*(a[0]-px))/ar;w=1-u-v
                if u<-1e-6 or v<-1e-6 or w<-1e-6:continue
                z=u*a[2]+v*b[2]+w*c[2]
                if z>Z[y,x]:Z[y,x]=z;I[y,x]=i
    return Z,I
def fit(v,f,mask,x0,span,tgt,tag='',N=256):
    """find a camera by matching outlines. x0: az,el,scale,cx,cy (0..1),persp,ky   span: how far each may move"""
    from scipy.optimize import minimize
    import fast_simplification as fs
    vv,ff=fs.simplify(v,f,target_count=9000);m=cv2.resize(mask*1.,(N,N),interpolation=cv2.INTER_AREA)>.5;d=cv2.distanceTransform((~m).astype(np.uint8),cv2.DIST_L2,5)+cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,5)
    x0=np.asarray(x0,float);span=np.asarray(span,float);act=np.where(span>0)[0]
    def cost(q,full=False):
        p=x0.copy();p[act]+=q*span[act];pen=(np.maximum(np.abs(q)-1,0)**2).sum()*3;c=Cam(p[0],p[1],p[2]/8,p[3]*N,p[4]*N,max(0,p[5])/100,tgt,p[6])
        r=raster(c.pro(vv).astype(np.float64),ff,N,N)[1]>=0
        if full:return r,p
        return ((r^m)*(1+.5*d)).sum()/m.sum()+pen
    best=None
    for sgn in(-.5,.5):
        q0=np.zeros(len(act));q0[0]=sgn;sx=np.vstack([q0]+[q0+.45*np.eye(len(act))[i] for i in range(len(act))]);r=minimize(cost,q0,method='Nelder-Mead',options=dict(maxiter=260,initial_simplex=sx))
        if best is None or r.fun<best.fun:best=r
    r=minimize(cost,best.x,method='Nelder-Mead',options=dict(maxiter=200));sil,p=cost(r.x,True)
    print(f'  {tag} az {p[0]:.0f} el {p[1]:.1f} persp {max(0,p[5]):.2f} ky {p[6]:.2f} overlap {(sil&m).sum()/(sil|m).sum():.3f}',flush=True)
    return Cam(p[0],p[1],p[2],p[3]*2048,p[4]*2048,max(0,p[5])/100,tgt,p[6])
def bil(im,xy):
    return cv2.remap(im,xy[:,0].astype(np.float32).reshape(1,-1)[:, :] if len(xy)<32000 else xy[:,0].astype(np.float32).reshape(-1,1)[:0],None,1) if 0 else _bil(im.astype(np.float32),xy[:,0]-.5,xy[:,1]-.5)
@nb.njit(parallel=True,fastmath=True,cache=True)
def _bil(im,x,y):
    H,W,K=im.shape;o=np.empty((x.size,K),np.float32)
    for i in prange(x.size):
        a=min(W-1.001,max(0.,x[i]));b=min(H-1.001,max(0.,y[i]));u=int(a);v=int(b);a-=u;b-=v
        for k in range(K):o[i,k]=(im[v,u,k]*(1-a)+im[v,u+1,k]*a)*(1-b)+(im[v+1,u,k]*(1-a)+im[v+1,u+1,k]*a)*b
    return o
def tri3(D,P,lo,h):
    from scipy.ndimage import map_coordinates
    return map_coordinates(D,((P-lo)/h).T,order=1,mode='nearest')
def grad(D,P,lo,h,e=None):
    e=h*.9 if e is None else e;g=np.stack([tri3(D,P+np.eye(3)[a]*e,lo,h)-tri3(D,P-np.eye(3)[a]*e,lo,h) for a in range(3)],1);return g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-6)
