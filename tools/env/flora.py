# Draws scanned plants once from the game camera's own angle: colour + alpha, and light data (normal x,y + sun shadow * hollow shade).
import json,sys,os,numpy as np,cv2,math
from numba import njit
from PIL import Image
PITCH=math.radians(50);C,S=math.cos(PITCH),math.sin(PITCH);SUN=np.array([-38,48,20.]);SUN/=np.linalg.norm(SUN)
CT={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def quat(q):
    x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def load(n,pick=None,alpha={}):
    d=f'mod/{n}/';g=json.load(open(d+'m.gltf'));B=[np.memmap(d+b['uri'],np.uint8,'r') for b in g['buffers']]
    def acc(i):
        a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];t=CT[a['componentType']];k=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0);sz=np.dtype(t).itemsize*k
        r=np.frombuffer(B[v['buffer']],np.uint8,(st or sz)*a['count'] if not st else st*(a['count']-1)+sz,o)
        return (np.lib.stride_tricks.as_strided(r,(a['count'],sz),(st,1)).copy().view(t) if st and st!=sz else r.view(t)).reshape(-1,k)
    out=[]
    for nd in g['nodes']:
        if 'mesh' not in nd or (pick and not nd.get('name','').startswith(pick)):continue
        R=quat(nd['rotation']) if 'rotation' in nd else np.eye(3);sc=np.array(nd.get('scale',[1,1,1]))
        for p in g['meshes'][nd['mesh']]['primitives']:
            m=g['materials'][p['material']];uri=g['images'][g['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['uri'];a=p['attributes']
            al=next((v for k,v in alpha.items() if k in m['name']),None)
            out.append(dict(V=((acc(a['POSITION'])*sc)@R.T).astype(np.float32),N=(acc(a['NORMAL'])@R.T).astype(np.float32),T=acc(a['TEXCOORD_0']).astype(np.float32) if 'TEXCOORD_0' in a else np.zeros((g['accessors'][a['POSITION']]['count'],2),np.float32),F=acc(p['indices']).reshape(-1,3).astype(np.int32),tex=d+uri,al=al and d+al))
    return out
_c={}
def tex(p,l=False):
    if p not in _c:_c[p]=np.asarray(Image.open(p).convert('L' if l else 'RGB'))
    return _c[p]
@njit(cache=True,fastmath=True)
def raster(X,Y,Z,U,V,F,al,has,zb,ib,mid,ub,vb):
    H,W=zb.shape;h,w=al.shape
    for f in range(F.shape[0]):
        a,b,c=F[f];x0,y0,x1,y1,x2,y2=X[a],Y[a],X[b],Y[b],X[c],Y[c];ar=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0)
        if abs(ar)<1e-9:continue
        l=max(0,math.ceil(min(x0,x1,x2)-.5));r=min(W-1,math.floor(max(x0,x1,x2)-.5));t=max(0,math.ceil(min(y0,y1,y2)-.5));e=min(H-1,math.floor(max(y0,y1,y2)-.5));ia=1/ar
        for y in range(t,e+1):
            py=y+.5
            for x in range(l,r+1):
                px=x+.5;w1=((px-x0)*(y2-y0)-(py-y0)*(x2-x0))*ia;w2=((x1-x0)*(py-y0)-(y1-y0)*(px-x0))*ia;w0=1-w1-w2
                if w0<0 or w1<0 or w2<0:continue
                z=w0*Z[a]+w1*Z[b]+w2*Z[c]
                if z<=zb[y,x]:continue
                u=w0*U[a]+w1*U[b]+w2*U[c];v=w0*V[a]+w1*V[b]+w2*V[c]
                if has and al[int((v-math.floor(v))*h)%h,int((u-math.floor(u))*w)%w]<90:continue
                zb[y,x]=z;ib[y,x]=mid;ub[y,x]=u;vb[y,x]=v
    return 0
@njit(cache=True,fastmath=True)
def normals(X,Y,Z,NX,NY,NZ,F,zb,nb):
    H,W=zb.shape
    for f in range(F.shape[0]):
        a,b,c=F[f];x0,y0,x1,y1,x2,y2=X[a],Y[a],X[b],Y[b],X[c],Y[c];ar=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0)
        if abs(ar)<1e-9:continue
        l=max(0,math.ceil(min(x0,x1,x2)-.5));r=min(W-1,math.floor(max(x0,x1,x2)-.5));t=max(0,math.ceil(min(y0,y1,y2)-.5));e=min(H-1,math.floor(max(y0,y1,y2)-.5));ia=1/ar
        for y in range(t,e+1):
            for x in range(l,r+1):
                w1=((x+.5-x0)*(y2-y0)-(y+.5-y0)*(x2-x0))*ia;w2=((x1-x0)*(y+.5-y0)-(y1-y0)*(x+.5-x0))*ia;w0=1-w1-w2
                if w0<0 or w1<0 or w2<0:continue
                if abs(w0*Z[a]+w1*Z[b]+w2*Z[c]-zb[y,x])<1e-4:
                    nb[y,x,0]=w0*NX[a]+w1*NX[b]+w2*NX[c];nb[y,x,1]=w0*NY[a]+w1*NY[b]+w2*NY[c];nb[y,x,2]=w0*NZ[a]+w1*NZ[b]+w2*NZ[c]
def shot(parts,ppu,yaw=0,SSS=3,sink=0,shade=1.,puff=.55):
    """parts: list of load() pieces, each may have its own M (3x3) and at. Returns rgba, light, and metres: left, right, down, up in view plane."""
    ca,sa=math.cos(yaw),math.sin(yaw);Y=np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]],np.float32);P=[]
    for p in parts:
        M=Y@p.get('M',np.eye(3,dtype=np.float32)).astype(np.float32);V=p['V']@M.T+(Y@np.asarray(p.get('at',(0,0,0)),np.float32));N=p['N']@M.T;P.append((V,N,p))
    allv=np.concatenate([v[::7] for v,_,_ in P]);r=allv[:,0];u=allv[:,1]*C-allv[:,2]*S;x0,x1,y0,y1=r.min()-.02,r.max()+.02,u.min()-.02,u.max()+.02
    k=ppu*SSS;W=int((x1-x0)*k)+2;H=int((y1-y0)*k)+2;zb=np.full((H,W),-1e9,np.float32);ib=np.full((H,W),-1,np.int16);ub=np.zeros((H,W),np.float32);vb=ub.copy();nb=np.zeros((H,W,3),np.float32);one=np.zeros((1,1),np.uint8);J=[]
    for i,(V,N,p) in enumerate(P):
        X=(V[:,0]-x0)*k;Yy=(y1-(V[:,1]*C-V[:,2]*S))*k;Z=V[:,1]*S+V[:,2]*C;al=tex(p['al'],True) if p['al'] else one;raster(X,Yy,Z,p['T'][:,0],p['T'][:,1],p['F'],al,bool(p['al']),zb,ib,i,ub,vb);J.append((X,Yy,Z))
    for (V,N,p),(X,Yy,Z) in zip(P,J):normals(X,Yy,Z,N[:,0].copy(),N[:,1].copy(),N[:,2].copy(),p['F'],zb,nb)
    hit=ib>=0;rgb=np.zeros((H,W,3),np.float32)
    for i,(_,_,p) in enumerate(P):
        m=ib==i;t=tex(p['tex']);h,w=t.shape[:2];tint=np.array(p.get('tint',(1,1,1)));rgb[m]=(t[(np.mod(vb[m],1)*h).astype(int)%h,(np.mod(ub[m],1)*w).astype(int)%w]/255.)**2.2*tint
    # sun shadow map
    A=np.cross([0,1,0],SUN);A/=np.linalg.norm(A);B=np.cross(SUN,A);la=allv@A;lb=allv@B;ks=k*.6;a0,b1=la.min()-.05,lb.max()+.05;sw=int((la.max()-a0+.1)*ks)+2;sh=int((b1-lb.min()+.1)*ks)+2;sz=np.full((sh,sw),-1e9,np.float32);sd=np.zeros((sh,sw),np.int16);t1=np.zeros((sh,sw),np.float32);t2=t1.copy()
    for i,(V,N,p) in enumerate(P):
        al=tex(p['al'],True) if p['al'] else one;raster(((V@A.astype(np.float32))-a0)*ks,(b1-(V@B.astype(np.float32)))*ks,V@SUN.astype(np.float32),p['T'][:,0],p['T'][:,1],p['F'],al,bool(p['al']),sz,sd,i,t1,t2)
    ys,xs=np.where(hit);px=x0+(xs+.5)/k;pu=y1-(ys+.5)/k;pz=zb[ys,xs];W3=np.stack([px,pu*C+pz*S,-pu*S+pz*C],1)
    size=max(x1-x0,.3);ls=W3@SUN;ia=((W3@A-a0)*ks).astype(int).clip(0,sw-1);jb=((b1-W3@B)*ks).astype(int).clip(0,sh-1);lit=np.zeros(len(ls));sm=cv2.blur(np.where(sz>-1e8,sz,-1e3),(3,3))
    rr=max(1,int(size*ks*.012))
    for dx,dy in((0,0),(rr,0),(-rr,0),(0,rr),(0,-rr)):lit+=(sz[(jb+dy).clip(0,sh-1),(ia+dx).clip(0,sw-1)]<ls+size*.018)/5
    # hollows: how deep behind the crown's smoothed front this pixel sits
    zf=np.where(hit,zb,0);w=hit.astype(np.float32);s=size*k*.06;zm=cv2.GaussianBlur(zf,(0,0),s)/np.maximum(cv2.GaussianBlur(w,(0,0),s),1e-4);ao=np.clip(1-(zm-zb)/(size*.16),.25,1.15)
    n=nb/np.maximum(np.linalg.norm(nb,axis=2,keepdims=True),1e-6);view=np.array([0,S,C]);f=(n@view)<0;n[f]*=-1
    if puff>0:
        cen=np.array([W3[:,0].mean(),np.percentile(W3[:,1],35),W3[:,2].mean()]);b=W3-cen;b/=np.maximum(np.linalg.norm(b,axis=1,keepdims=True),1e-6);q=n[ys,xs]*(1-puff)+b*puff;n[ys,xs]=q/np.maximum(np.linalg.norm(q,axis=1,keepdims=True),1e-6)
    L=np.zeros((H,W,3),np.float32);L[...,0]=n[...,0]*.5+.5;L[...,1]=n[...,2]*.5+.5;g=np.zeros((H,W),np.float32);g[ys,xs]=(.12+.88*lit)*ao[ys,xs];L[...,2]=g.clip(0,1)
    rgb*=np.where(hit,ao*.35+.65,1)[...,None]
    h,wd=H//SSS,W//SSS;a=cv2.resize(w,(wd,h),interpolation=cv2.INTER_AREA);ar=lambda I:cv2.resize(I*w[...,None],(wd,h),interpolation=cv2.INTER_AREA)/np.maximum(a,1e-4)[...,None]
    c=ar(rgb).clip(0,1)**(1/2.2);l=ar(L);a=np.clip(a*1.35,0,1);m=a<.02
    for I in(c,l): # bleed colour outwards so edges stay clean
        q=I*(~m)[...,None];wt=(~m).astype(np.float32);g1=cv2.GaussianBlur(q,(0,0),5);g2=cv2.GaussianBlur(wt,(0,0),5);I[m]=np.where(g2[m][:,None]>1e-3,g1[m]/np.maximum(g2[m],1e-3)[:,None],I[~m].mean(0))
    return (np.dstack([c,a])*255).astype(np.uint8),(l*255).clip(0,255).astype(np.uint8),(x0,x1,y0,y1)
