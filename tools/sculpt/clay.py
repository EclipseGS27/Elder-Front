"""Pieces no drawing shows: sculpt them, say what each part is made of, and paint that by what the shape does.
Edges wear pale, cracks hold grime, moss sits on top, light runs in veins.   python tools/sculpt/clay.py [-q] WALL-GC GEAR-BG ...   see README, 'Building models'"""
import sys,os,time,math,importlib;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,cv2
from core import Solid,spline
from paint import raster,tri3,grad,_bil
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out','');ENV=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../client/public/env/')
SCAN=dict(slate=('roof_slates_02',26),plank=('weathered_brown_planks',30),siding=('weathered_plank_siding',26),stone=('large_sandstone_blocks_01',60),marble=('monastery_stone_floor',44),rock=('rock_face_04',40),coral=('coral_stone_wall',34),dark=('dark_rock_02',40),gold=('rusty_metal_02',26),cloth=('damp_beach_sand_02',30),bark=('bark_brown_02',24))
# what: scan, colour, pale edge, grime, roughness, metal, how strongly the scan shows, moss
M=dict(
 basalt=('rock',(74,82,80),(142,150,138),(20,27,25),.8,0,1.1,(74,90,38)),pale=('coral',(124,128,112),(176,176,152),(40,48,40),.85,0,.8,(82,98,44)),skin=('cloth',(66,78,60),(136,108,70),(24,36,34),.42,0,.9,None),belly=('cloth',(138,132,98),(178,164,126),(52,54,40),.4,0,.7,None),shell=('coral',(182,174,146),(222,214,186),(70,66,52),.7,0,.7,None),pink=('coral',(136,72,94),(186,120,138),(52,24,38),.75,0,.7,None),weed=('bark',(84,94,38),(128,132,64),(30,36,14),.5,0,.8,None),
 marble=('marble',(46,48,62),(112,114,138),(14,14,22),.34,0,.75,None),slab=('dark',(66,68,84),(128,130,148),(20,20,30),.6,0,.9,None),gold=('gold',(188,136,66),(238,196,116),(62,38,18),.36,.8,.45,None),blue=('cloth',(38,44,138),(74,84,186),(12,14,50),.7,0,.6,None),hide=('cloth',(52,50,68),(96,92,118),(16,14,24),.45,0,.8,None),
 bark=('bark',(88,72,60),(146,122,100),(26,18,16),.82,0,1.,(70,84,34)),flesh=('cloth',(138,36,40),(190,84,74),(46,8,12),.32,0,.9,None),bone=('coral',(150,130,100),(204,186,150),(48,34,24),.6,0,.8,None),stone=('stone',(112,107,97),(160,154,140),(38,36,32),.88,0,.9,(76,92,40)),pale_flesh=('cloth',(198,142,122),(226,182,160),(92,40,40),.34,0,.6,None),
 cap=('cloth',(84,24,30),(132,50,48),(26,6,10),.38,0,1.,None),
 ivory=('marble',(158,148,128),(198,188,166),(56,46,34),.55,0,.7,None),brass=('gold',(150,104,40),(214,168,86),(46,28,12),.34,.8,.45,None),silk=('cloth',(172,116,22),(206,154,56),(62,36,8),.6,0,.4,None),wax=('cloth',(214,200,168),(236,226,200),(130,100,60),.45,0,.25,None),rot=('cloth',(112,96,66),(156,140,102),(44,34,22),.75,0,.8,None),
 plank=('plank',(108,86,66),(158,136,108),(30,22,16),.85,0,1.2,None),grey=('siding',(112,104,92),(158,150,134),(34,30,26),.88,0,1.2,(74,86,42)),old=('plank',(80,64,52),(128,108,88),(24,18,14),.86,0,1.2,None),iron=('gold',(62,58,56),(124,116,108),(24,18,14),.55,.6,.7,None),rope=('bark',(122,104,76),(158,140,110),(62,48,30),.9,0,.6,None),sack=('cloth',(112,98,76),(146,132,108),(58,46,30),.92,0,.8,None),
 ink=('dark',(18,18,20),(40,40,44),(4,4,6),.5,0,.6,None),
 milk=((188,132,96),(255,196,150),(255,246,226)),
 g_gc=((16,120,74),(70,255,160),(214,255,232)),g_cc=((22,48,150),(80,150,255),(216,234,255)),g_bg=((120,14,8),(255,62,26),(255,168,84)),g_ys=((150,84,14),(255,176,62),(255,242,200)))
NAMES=list(M)
class Clay(Solid):
    def __init__(s,x,y,z,n=300,m='stone'):super().__init__(x,y,z,n);s.mat=np.zeros(s.n,np.uint8);s.of(m);s.cut=0;s.gem=[]
    def of(s,m):s.m=NAMES.index(m)+1;return s
    def carve(s,m=None):s.cut=NAMES.index(m)+1 if m else 0;return s
    # --- parts many pieces share
    def orb(s,c,r,g):
        o=s.m;s.of(g).ell(c,r);s.m=o;return s
    def eye(s,c,r,to,g,lid,pupil=True):
        """a lidded eye looking along 'to'"""
        t=np.asarray(to,float);t/=np.linalg.norm(t);ry=math.degrees(math.atan2(t[0],t[2]));rx=-math.degrees(math.asin(t[1]));o=s.m
        with s.at(c,(rx,ry,0)):
            s.of(lid).ell((0,0,-r*.12),(r*1.42,r*1.22,r*1.05),k=r*.25).ell((0,0,r*.95),(r*1.12,r*.66,r*.95),op='-',k=r*.12);s.of(g).ell((0,0,0),r*.98)
            for m in(-1,1):s.of(lid).tube([(-r*1.25,0,r*.55),(-r*.6,m*r*.62,r*.86),(0,m*r*.78,r*.94),(r*.6,m*r*.62,r*.86),(r*1.25,0,r*.55)],[r*.1,r*.17,r*.19,r*.17,r*.1],k=r*.1)
            if pupil:s.of('ink').ell((0,0,r*.92),(r*.13,r*.5,r*.16))
        s.m=o;return s
    def suckers(s,P,r,side,n,m='belly'):
        """a row of suckers down a tentacle: P points, side the way they face"""
        Q=spline(np.asarray(P,float),60);o=s.m;sd=np.asarray(side,float);sd/=np.linalg.norm(sd)
        for i in range(n):
            u=(i+.5)/n;j=int(u*(len(Q)-1));q=r*(1-.8*u);c=Q[j]+sd*q*.8;s.of(m).ell(c,q*.42).ell(c+sd*q*.34,q*.24,op='-')
        s.m=o;return s
    def barnacles(s,c,r,n,g,m='shell'):
        o=s.m
        for _ in range(n):
            p=np.asarray(c)+g.normal(0,r,3)*(1,1,.45);q=g.uniform(.28,.5)*r;s.of(m).ell(p,(q,q*1.1,q)).ell(p+(0,q*.5,q*.7),q*.45,op='-')
        s.m=o;return s
def curv(s,P,N):
    """how far the surface bends away (edges, up) or in (cracks, down), at two sizes"""
    e=np.cross(N,np.where(np.abs(N[:,1:2])<.9,[[0,1,0]],[[1,0,0]]));e/=np.linalg.norm(e,axis=1,keepdims=True)+1e-9;f=np.cross(N,e);o=0
    for r in(s.h*2.2,s.h*5):o=o+sum(tri3(s.D,P+d*r,s.lo,s.h) for d in(e,-e,f,-f))/4/r
    return o
def noise(P,f,seed):
    from scipy.ndimage import map_coordinates
    return map_coordinates(np.random.default_rng(seed).normal(size=(48,48,48)).astype(np.float32),(P*f+seed*7.3).T,order=1,mode='grid-wrap')
_t={}
def scan(n,P,N,k):
    f,per=SCAN[n];per=per*k
    if n not in _t:t=cv2.imread(ENV+f+'.webp')[...,::-1].astype(np.float32);t=cv2.GaussianBlur(t,(0,0),.7);_t[n]=t/t.reshape(-1,3).mean(0)
    t=_t[n];T=t.shape[0];o=0;w=np.abs(N)**5+1e-6;w/=w.sum(1,keepdims=True)
    for a,(u,v) in enumerate([(2,1),(0,2),(0,1)]):o=o+_bil(t,(P[:,u]/per%1)*(T-1),(-P[:,v]/per%1)*(T-1))*w[:,a:a+1]
    return o
def paint(s,P,N,ao,k=1.):
    """colour, light, roughness and metal for every spot"""
    q=np.clip(np.round((P-N*s.h*.6-s.lo)/s.h).astype(int),0,np.array(s.n)-1);m=s.mat[q[:,0],q[:,1],q[:,2]];L=s.lo[1];C=np.zeros((len(P),3),np.float32);E=np.zeros_like(C);R=np.full(len(P),.8,np.float32);X=np.zeros(len(P),np.float32);cv=curv(s,P,N);n1=noise(P,.06/k,1);n2=noise(P,.22/k,2);n3=noise(P,.9/k,3);nn=n1*.5+n2*.35+n3*.25
    for i in np.unique(m):
        j=np.where(m==i)[0];nm=NAMES[max(0,i-1)];a=M[nm];p=P[j];c=cv[j];z=nn[j]
        if len(a)==3:
            deep,hot,core=[np.asarray(v,np.float32) for v in a];v=np.abs(noise(p+n2[j][:,None]*2.4*k,.34/k,5));r=np.exp(-(v/.12)**2);v2=np.abs(noise(p,.95/k,6));r=np.clip(r+.45*np.exp(-(v2/.1)**2),0,1);b=np.clip(.5+.35*n1[j]+.2*N[j,1],.12,1)
            C[j]=deep*(.5+.5*b)[:,None]+(hot-deep)*(r*.4)[:,None];E[j]=(deep*(.35+.55*b)[:,None]+(hot-deep)*(r*.5+.3*b)[:,None]+(core-hot)*(r**3*b*.45)[:,None])*(.35+.65*ao[j])[:,None];R[j]=.22;continue
        sc,col,edge,grime,ro,me,ct,moss=a;t=scan(sc,p,N[j],k);l=(t@np.array([.3,.6,.1],np.float32))[:,None];t=np.maximum(t*.35+l*.65,.02)**ct;o=np.asarray(col,np.float32)*t*(1+.13*z)[:,None]*(1+.06*np.stack([n1[j],0*z,-n1[j]],1))
        up=np.clip(c*3.4-.12+.18*z,0,1)[:,None]*(.75 if me else .6);dn=np.clip(-c*3.2-.05+.12*z,0,1)[:,None]*.8;o=o*(1-up)+np.asarray(edge,np.float32)*(.72+.28*t)*up;o=o*(1-dn)+np.asarray(grime,np.float32)*dn
        drip=np.clip(noise(p*(1,.12,1),.5/k,8)-.55,0,1)*np.clip(1-np.abs(N[j,1]),0,1)*(.0 if me else .5);o=o*(1-drip)[:,None]+np.asarray(grime,np.float32)*drip[:,None]
        if moss:w=np.clip((N[j,1]-.35)*1.6,0,1)*np.clip(z*1.5+.1,0,1)*.75+np.clip(1-(p[:,1]-L)/(9*k),0,1)*np.clip(z+.35,0,1)*.6;w=np.clip(w,0,.85)[:,None];o=o*(1-w)+np.asarray(moss,np.float32)*(.55+.45*t)*w
        C[j]=o*(.42+.58*ao[j])[:,None]*(.9+.2*N[j,1])[:,None];R[j]=np.clip(ro-.25*(l[:,0]-1)*.5+.3*dn[:,0]-.1*up[:,0],.18,1);X[j]=me*np.clip(1-1.2*dn[:,0]-.25*(z>.9),0,1)
    return np.clip(C,0,255),np.clip(E,0,255),R,X
def shaded(s,V,F,az,el,HW,C=None):
    """a quick look, lit from the upper left"""
    from paint import Cam
    t=(V.max(0)+V.min(0))/2;r=np.linalg.norm(V.max(0)-V.min(0))/2;c=Cam(az,el,HW*.47/r,HW/2,HW/2,0,t);q=c.pro(V).astype(np.float64);I=raster(q,F,HW,HW)[1];ys,xs=np.where(I>=0);f=F[I[ys,xs]];a,b,d=q[f[:,0]],q[f[:,1]],q[f[:,2]];px=xs+.5;py=ys+.5;ar=(b[:,0]-a[:,0])*(d[:,1]-a[:,1])-(b[:,1]-a[:,1])*(d[:,0]-a[:,0]);u=((b[:,0]-px)*(d[:,1]-py)-(b[:,1]-py)*(d[:,0]-px))/ar;v=((d[:,0]-px)*(a[:,1]-py)-(d[:,1]-py)*(a[:,0]-px))/ar;w=1-u-v
    P=V[f[:,0]]*u[:,None]+V[f[:,1]]*v[:,None]+V[f[:,2]]*w[:,None];N=grad(s.D,P,s.lo,s.h);ao=occ(s,P,N);k=s.k;C,E,_,_=paint(s,P,N,ao,k);rt,up,bk=c.basis();l=rt*-.55+up*.6+bk*.55;l/=np.linalg.norm(l);sh=np.clip(N@l,0,1)*1.15+.32;o=np.full((HW,HW,3),118,np.float32);o[ys,xs]=np.clip(C*sh[:,None]+E*.8,0,255);return o.astype(np.uint8)
def occ(s,P,N):
    ao=np.ones(len(P),np.float32);k=s.k
    for d in(1*k,2.5*k,5*k):ao-=np.clip(d-tri3(s.D,P+N*d,s.lo,s.h).clip(-3,None)-max(0,d-3),0,3)/min(d,3)*.2
    return ao.clip(.25,1)
def tidy(V,F,least=.004):
    """drop crumbs that hang in the air"""
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    L=connected_components(coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),shape=(len(V),)*2),directed=False)[1];l=L[F[:,0]];n=np.bincount(l);F=F[n[l]>=least*len(F)];u,i=np.unique(F,return_inverse=True);return V[u],i.reshape(-1,3).astype(F.dtype)
def build(name,parts,T=2048,quick=False):
    """parts: name -> (sculpting function, triangles, units to the metre or to the creature's height)"""
    import fast_simplification as fs,xatlas,trimesh;from PIL import Image;t0=time.time();S=[]
    for n,(fn,tris,unit) in parts.items():
        s=fn();s.k=getattr(s,'k',1.);V,F=tidy(*s.mesh());S.append((n,s,V,F,tris,unit))
    print(name,'sculpted',len(S),f'{time.time()-t0:.0f}s',flush=True)
    if quick:
        H=420 if len(S)>4 else 760;pic=[np.hstack([shaded(s,V,F,a,e,H) for a,e in((-28,24),(152,24))]) for _,s,V,F,_,_ in S];w=max(1,round(math.sqrt(len(pic)/2*1.2)));w=max(1,min(w,len(pic)));pic+=[np.full_like(pic[0],118)]*(-len(pic)%w);cv2.imwrite(OUT+name+'.q.jpg',np.vstack([np.hstack(pic[i:i+w]) for i in range(0,len(pic),w)])[...,::-1],[1,88]);print(f'  quick {time.time()-t0:.0f}s');return
    at=xatlas.Atlas();lo=[]
    for n,s,V,F,tris,unit in S:v,f=fs.simplify(V,F,target_count=tris,agg=5);lo.append((v,f));at.add_mesh(v*(1/unit).__float__()*100,f)
    co=xatlas.ChartOptions();co.max_iterations=2;po=xatlas.PackOptions();po.resolution=T;po.padding=4;po.bilinear=True;at.generate(co,po);wh=max(at.width,at.height);out=[]
    tex=[np.zeros((T,T,3),np.float32) for _ in range(4)];cov=np.zeros((T,T),np.float32)
    for i,(n,s,V,F,tris,unit) in enumerate(S):
        vm,f,uv=at[i];f=f.astype(np.int32);v=lo[i][0][vm];uv=uv*np.array([at.width,at.height])/wh;nv=grad(s.D,v,s.lo,s.h,s.h*1.6);q=np.c_[uv*T,np.zeros(len(uv))].astype(np.float64);I=raster(q,f,T,T)[1];ys,xs=np.where(I>=0);t=f[I[ys,xs]];a,b,c=q[t[:,0]],q[t[:,1]],q[t[:,2]];px=xs+.5;py=ys+.5;ar=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]);B=np.stack([((b[:,0]-px)*(c[:,1]-py)-(b[:,1]-py)*(c[:,0]-px))/ar,((c[:,0]-px)*(a[:,1]-py)-(c[:,1]-py)*(a[:,0]-px))/ar],1);B=np.c_[B,1-B.sum(1)];mix=lambda Q:(Q[t]*B[...,None]).sum(1)
        P=mix(v).astype(np.float64);ns=mix(nv);ns/=np.linalg.norm(ns,axis=1,keepdims=True)+1e-9
        for _ in range(2):P-=np.clip(tri3(s.D,P,s.lo,s.h),-.6,.6)[:,None]*grad(s.D,P,s.lo,s.h)
        N=grad(s.D,P,s.lo,s.h);ao=occ(s,P,grad(s.D,P,s.lo,s.h,s.h*2.2));C,E,R,X=paint(s,P,N,ao,s.k)
        e1=v[f[:,1]]-v[f[:,0]];e2=v[f[:,2]]-v[f[:,0]];d1=uv[f[:,1]]-uv[f[:,0]];d2=uv[f[:,2]]-uv[f[:,0]];dt=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1];dt=np.where(np.abs(dt)<1e-12,1e-12,dt);Tn=((e1*d2[:,1:]-e2*d1[:,1:])/dt[:,None])[I[ys,xs]];Bn=((e2*d1[:,:1]-e1*d2[:,:1])/dt[:,None])[I[ys,xs]];Tp=Tn-ns*(Tn*ns).sum(1,keepdims=True);Tp/=np.maximum(np.linalg.norm(Tp,axis=1,keepdims=True),1e-9);Bp=np.cross(ns,Tp);Bp*=np.sign((Bp*Bn).sum(1,keepdims=True)+1e-12)
        tex[0][ys,xs]=C;tex[1][ys,xs]=np.stack([(N*Tp).sum(1),(N*Bp).sum(1),(N*ns).sum(1)],1);tex[2][ys,xs]=np.stack([255*ao,255*R,255*X],1);tex[3][ys,xs]=E;cov[ys,xs]=1
        fc=f if ((np.cross(e1,e2)*nv[f[:,0]]).sum(1)>0).mean()>.5 else f[:,::-1];out.append((n,(v/unit).astype(np.float32),fc,nv,np.c_[uv[:,0],1-uv[:,1]]))
    def fill(z):
        k=z.copy();w=cov.copy()
        for sg in(1.5,4,16):
            a=cv2.GaussianBlur(z,(0,0),sg);b=cv2.GaussianBlur(cov,(0,0),sg);h=(w==0)&(b>1e-3);k[h]=a[h]/b[h][:,None];w[h]=1
        return k
    C=fill(tex[0]);n=tex[1];lum=(C@np.array([.3,.6,.1])).astype(np.float32)/255;hi=cv2.GaussianBlur(lum,(0,0),1.)-cv2.GaussianBlur(lum,(0,0),7);n[...,0]-=cv2.Sobel(hi,cv2.CV_32F,1,0,scale=.25)*4*cov;n[...,1]-=cv2.Sobel(hi,cv2.CV_32F,0,1,scale=.25)*4*cov;n[...,2]=np.maximum(n[...,2],.25*cov);n/=np.linalg.norm(n,axis=2,keepdims=True)+1e-9;n[...,1]*=-1;nm=fill((n*127.5+127.5)*cov[...,None]);nm[nm.sum(2)==0]=[128,128,255]
    im=lambda x:Image.fromarray(np.clip(x,0,255).astype(np.uint8));mat=trimesh.visual.material.PBRMaterial(name='clay',baseColorTexture=im(C),normalTexture=im(nm),metallicRoughnessTexture=im(fill(tex[2])),emissiveTexture=im(fill(tex[3])),emissiveFactor=[1,1,1],metallicFactor=1.,roughnessFactor=1.);sc=trimesh.Scene()
    for nme,v,f,nv,uv in out:sc.add_geometry(trimesh.Trimesh(v,f,vertex_normals=nv,visual=trimesh.visual.TextureVisuals(uv=uv,material=mat),process=False),node_name=nme,geom_name=nme)
    sc.export(OUT+name+'.glb');cv2.imwrite(OUT+name+'.t.jpg',cv2.resize(np.hstack([C,fill(tex[3])]),(2000,1000),interpolation=cv2.INTER_AREA)[...,::-1],[1,85]);print(name,'tris',sum(len(o[2]) for o in out),f'full {cov.mean():.2f} {time.time()-t0:.0f}s',flush=True)
if __name__=='__main__':
    a=sys.argv[1:];q='-q' in a
    for n in[x for x in a if x!='-q']:
        kind,_,rest=n.partition('-');f,_,only=rest.partition(':');m=importlib.import_module(kind);p=m.PARTS[f]
        if only:p={k:v for k,v in p.items() if any(k.startswith(o) for o in only.split(','))}
        build(f'{kind}-{f}',p,getattr(m,'SIZE',2048),q)
