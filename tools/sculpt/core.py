"""Sculpt a building as a solid (signed distance grid), then paint it from its four drawings.
Units: 1 = 1% of the drawing's width. x right, y up from the ground, z towards the viewer of the front."""
import numpy as np, numba as nb, os, math
from numba import prange
@nb.njit(parallel=True,fastmath=True,cache=True)
def _poly(px,py,P):
    n=len(P); o=np.empty(px.size,np.float32)
    for i in prange(px.size):
        x=px[i];y=py[i];d=1e18;s=1.0;j=n-1
        for k in range(n):
            ex=P[j,0]-P[k,0];ey=P[j,1]-P[k,1];wx=x-P[k,0];wy=y-P[k,1]
            t=(wx*ex+wy*ey)/(ex*ex+ey*ey+1e-12);t=min(1.,max(0.,t));bx=wx-ex*t;by=wy-ey*t;d=min(d,bx*bx+by*by)
            c1=y>=P[k,1];c2=y<P[j,1];c3=ex*wy>ey*wx
            if (c1 and c2 and c3) or not(c1 or c2 or c3): s=-s
            j=k
        o[i]=s*math.sqrt(d)
    return o
@nb.njit(parallel=True,fastmath=True,cache=True)
def _tube(px,py,pz,P,R):
    o=np.empty(px.size,np.float32)
    for i in prange(px.size):
        b=1e9
        for k in range(len(P)-1):
            ax,ay,az=P[k];ex=P[k+1,0]-ax;ey=P[k+1,1]-ay;ez=P[k+1,2]-az
            wx=px[i]-ax;wy=py[i]-ay;wz=pz[i]-az;t=(wx*ex+wy*ey+wz*ez)/(ex*ex+ey*ey+ez*ez+1e-12);t=min(1.,max(0.,t))
            d=math.sqrt((wx-ex*t)**2+(wy-ey*t)**2+(wz-ez*t)**2)-(R[k]+(R[k+1]-R[k])*t)
            if d<b:b=d
        o[i]=b
    return o
def spline(P,n=24):
    """smooth curve through the points (any number of columns)"""
    P=np.asarray(P,float)
    if len(P)<3: return P
    Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);o=[]
    for i in range(1,len(Q)-2):
        t=np.linspace(0,1,max(2,n//(len(P)-1)+1),endpoint=(i==len(Q)-3))[:,None];a,b,c,d=Q[i-1:i+3]
        o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.vstack(o)
def rot(ax=0,ay=0,az=0):
    ax,ay,az=np.radians([ax,ay,az]);cx,sx,cy,sy,cz,sz=np.cos(ax),np.sin(ax),np.cos(ay),np.sin(ay),np.cos(az),np.sin(az)
    return np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
class Solid:
    def __init__(s,x,y,z,n=None):
        """x,y,z: (min,max) of the space the building fits in"""
        n=n or int(os.environ.get('GRID','330'));s.lo=np.array([x[0],y[0],z[0]],float)-1.5;hi=np.array([x[1],y[1],z[1]],float)+1.5;s.h=float(max(hi-s.lo)/n)
        s.n=np.ceil((hi-s.lo)/s.h).astype(int)+1;s.D=np.full(s.n,3.,np.float32);s.M=[(np.eye(3),np.zeros(3),1.)]
        if x[0]==-x[1]:  s.lo[0]=-s.h*(s.n[0]-1)/2
    # --- placing groups of parts
    def at(s,t=(0,0,0),r=(0,0,0),k=1.):
        A,b,q=s.M[-1];R=rot(*r);s.M.append((A@R*1.,b+q*(A@np.asarray(t,float)),q*k));return s
    def __enter__(s):return s
    def __exit__(s,*a):s.M.pop()
    def _put(s,f,lo,hi,op="+",k=0):
        A,b,q=s.M[-1];lo=np.asarray(lo,float);hi=np.asarray(hi,float);m=3.*max(.35,k)+1
        cs=np.array([[a,c,e] for a in(lo[0],hi[0]) for c in(lo[1],hi[1]) for e in(lo[2],hi[2])])*q@A.T+b
        i0=np.maximum(0,np.floor((cs.min(0)-m-s.lo)/s.h).astype(int));i1=np.minimum(s.n,np.ceil((cs.max(0)+m-s.lo)/s.h).astype(int)+1)
        if (i1<=i0).any():return s
        g=[s.lo[a]+s.h*np.arange(i0[a],i1[a]) for a in range(3)];X,Y,Z=np.meshgrid(*g,indexing='ij')
        if not(np.allclose(A,np.eye(3)) and q==1 and not b.any()):
            P=np.stack([X.ravel()-b[0],Y.ravel()-b[1],Z.ravel()-b[2]],1)@A/q;sh=X.shape;X,Y,Z=[P[:,a].reshape(sh) for a in range(3)]
        d=(np.asarray(f(X,Y,Z),np.float32)*q);sl=tuple(slice(a,c) for a,c in zip(i0,i1));D=s.D[sl]
        if getattr(s,'mat',None) is not None:
            w=s.mat[sl]
            if op=='+':w[d<D]=s.m
            elif s.cut:w[(-d>D-s.h)&(d<s.h*2.5)]=s.cut
        if op=='-': d=-d
        if k>0:
            if op=='+': e=np.maximum(k-np.abs(D-d),0)/k;r=np.minimum(D,d)-e*e*k*.25
            else: e=np.maximum(k-np.abs(D-d),0)/k;r=np.maximum(D,d)+e*e*k*.25
        else: r=np.minimum(D,d) if op=='+' else np.maximum(D,d)
        s.D[sl]=r;return s
    # --- shapes
    def frus(s,y0,y1,b,t=None,c=(0,0),ct=None,op='+',k=0,r=0):
        """tapered block: b,t = half sizes (x,z) at bottom and top, c,ct = centres"""
        t=b if t is None else t;ct=c if ct is None else ct;H=y1-y0
        def f(X,Y,Z):
            u=(Y-y0)/H;ax=b[0]+(t[0]-b[0])*u;az=b[1]+(t[1]-b[1])*u;x=X-(c[0]+(ct[0]-c[0])*u);z=Z-(c[1]+(ct[1]-c[1])*u)
            sx=(abs(t[0]-b[0])+abs(ct[0]-c[0]))/H;sz=(abs(t[1]-b[1])+abs(ct[1]-c[1]))/H
            q=[(np.abs(x)-ax)/math.hypot(1,sx)+r,np.abs(Y-(y0+y1)/2)-H/2+r,(np.abs(z)-az)/math.hypot(1,sz)+r]
            if not r:return np.maximum(np.maximum(*q[:2]),q[2])
            return np.sqrt(sum(np.maximum(a,0)**2 for a in q))+np.minimum(np.maximum(np.maximum(*q[:2]),q[2]),0)-r
        mx=max(b[0],t[0]);mz=max(b[1],t[1]);return s._put(f,(min(c[0],ct[0])-mx,y0,min(c[1],ct[1])-mz),(max(c[0],ct[0])+mx,y1,max(c[1],ct[1])+mz),op,k)
    def box(s,x,y,z,op='+',k=0,r=0):
        return s.frus(y[0],y[1],((x[1]-x[0])/2,(z[1]-z[0])/2),None,((x[0]+x[1])/2,(z[0]+z[1])/2),op=op,k=k,r=r)
    def slab(s,P,a,b,axis='z',op='+',k=0,smooth=0,r=0):
        """flat outline P pushed along an axis from a to b. z: P=(x,y)  x: P=(z,y)  y: P=(x,z)"""
        P=np.asarray(P,float)
        if smooth: P=spline(np.vstack([P,P[:1]]),smooth*len(P))[:-1]
        def f(X,Y,Z):
            u,v,w=dict(z=(X,Y,Z),x=(Z,Y,X),y=(X,Z,Y))[axis];d=_poly(u.ravel(),v.ravel(),P).reshape(X.shape)
            e=np.abs(w-(a+b)/2)-(b-a)/2
            if r: d=d+r;e=e+r;return np.sqrt(np.maximum(d,0)**2+np.maximum(e,0)**2)+np.minimum(np.maximum(d,e),0)-r
            return np.maximum(d,e)
        l,h=P.min(0),P.max(0);B=dict(z=((l[0],l[1],a),(h[0],h[1],b)),x=((a,l[1],l[0]),(b,h[1],h[0])),y=((l[0],a,l[1]),(h[0],b,h[1])))[axis]
        return s._put(f,*B,op,k)
    def tube(s,P,R,op='+',k=0,n=24,flat=None):
        """round rod through points; R one radius or one per point. flat=(axis, factor) squashes it"""
        P=np.asarray(P,float);R=np.broadcast_to(np.asarray(R,float),(len(P),));Q=spline(np.c_[P,R],n) if len(P)>2 and n else np.c_[P,R]
        P,R=Q[:,:3].copy(),np.maximum(Q[:,3],.02).copy();m=R.max()
        return s._put(lambda X,Y,Z:_tube(X.ravel(),Y.ravel(),Z.ravel(),P,R).reshape(X.shape),P.min(0)-m,P.max(0)+m,op,k)
    def ell(s,c,r,op='+',k=0):
        c=np.asarray(c,float);r=np.broadcast_to(np.asarray(r,float),(3,))
        def f(X,Y,Z):
            a,b,e=(X-c[0]),(Y-c[1]),(Z-c[2]);k0=np.sqrt((a/r[0])**2+(b/r[1])**2+(e/r[2])**2);k1=np.sqrt((a/r[0]**2)**2+(b/r[1]**2)**2+(e/r[2]**2)**2);return k0*(k0-1)/np.maximum(k1,1e-6)
        return s._put(f,c-r,c+r,op,k)
    def lathe(s,P,c=(0,0),op='+',k=0,sides=0,turn=0,flute=0,smooth=0,sq=(1,1)):
        """turned shape: P=(radius,y) outline, closed to the axis. sides=n gives an n-sided one"""
        P=np.asarray(P,float)
        if smooth:P=spline(P,smooth*len(P))
        P=np.vstack([[0,P[0,1]],P,[0,P[-1,1]]])
        def f(X,Y,Z):
            x=(X-c[0])/sq[0];z=(Z-c[1])/sq[1];R=np.hypot(x,z)
            if sides or flute:
                a=np.arctan2(x,z)+math.radians(turn)
                if sides: w=2*math.pi/sides;R=R*np.cos((a+w/2)%w-w/2)
                if flute: R=R*(1+.05*np.abs(np.cos(a*flute/2)))
            return _poly(R.ravel().astype(np.float64),Y.ravel(),P).reshape(X.shape)
        m=P[:,0].max()/ (math.cos(math.pi/sides) if sides else 1);return s._put(f,(c[0]-m*sq[0],P[:,1].min(),c[1]-m*sq[1]),(c[0]+m*sq[0],P[:,1].max(),c[1]+m*sq[1]),op,k)
    def ring(s,c,R,r,axis='z',op='+',k=0,sq=(1,1)):
        a=np.linspace(0,2*np.pi,49);u,v=R*sq[0]*np.cos(a),R*sq[1]*np.sin(a);o=np.zeros_like(a);c=np.asarray(c,float)
        return s.tube(c+np.stack(dict(z=(u,v,o),x=(o,v,u),y=(u,o,v))[axis],1),r,op,k,n=0)
    def stairs(s,x,y0,y1,z0,z1,n,op='+'):
        """steps rising from z0 (low, front) to z1 (high)"""
        P=[(z0,y0)];dz=(z1-z0)/n;dy=(y1-y0)/n
        for i in range(n):P+=[(z0+dz*i,y0+dy*(i+1)),(z0+dz*(i+1),y0+dy*(i+1))]
        P+=[(z1,y0)];return s.slab(P,x[0],x[1],'x',op)
    def mirror(s,axis=0):
        s.D=np.minimum(s.D,np.flip(s.D,axis));return s
    def quad(s):
        """same on all four sides (needs x and z spaces equal)"""
        s.D=np.minimum(s.D,np.flip(s.D,0));r=np.rot90(s.D,1,(0,2));s.D=np.minimum(np.minimum(s.D,r),np.flip(r,2)) if r.shape==s.D.shape else s.D;return s
    def rough(s,a=.05,f=.35,seed=1,where=None):
        """worn stone: gentle lumps"""
        from scipy.ndimage import gaussian_filter,zoom
        g=np.random.default_rng(seed);w=1/(f*s.h);m=np.maximum(4,np.ceil(s.n/ (w/2)).astype(int)+3);N=g.normal(size=m).astype(np.float32);N=zoom(N,np.array(s.n)/np.array(m)*1.001+1e-3,order=1)[:s.n[0],:s.n[1],:s.n[2]]
        s.D[:N.shape[0],:N.shape[1],:N.shape[2]]+=N*a;return s
    def ground(s): return s.box((s.lo[0],s.lo[0]+s.h*s.n[0]),(-9,0),(s.lo[2],s.lo[2]+s.h*s.n[2]),op='-')
    # --- figures
    def wing(s,root,tips,bot,th=.5,z=0,rib=.7,k=.0,bow=0.):
        """bat wing in the x,y plane at z: root point, finger tips, and the last point low by the body"""
        T=[np.asarray(t,float) for t in tips];root=np.asarray(root,float);P=[root]
        for i,t in enumerate(T):
            P.append(t);n=T[i+1] if i+1<len(T) else np.asarray(bot,float);m=(t+n)/2;P.append(m+(root-m)*.22)
        P.append(np.asarray(bot,float));s.slab(P,z-th,z+th,k=k)
        for t in T:
            m=(root+t)/2+np.array([-(t-root)[1],(t-root)[0]])*bow;s.tube([(*root,z+th*.6),(*m,z+th*.9),(*t,z+th*.4)],[rib,rib*.8,rib*.45])
        return s
    def seated(s,h=10,cloth=True):
        """seated statue facing +z, feet at 0"""
        q=h/10
        with s.at(k=q):
            s.box((-1.7,1.7),(0,3.6),(-1.9,1.1)).box((-1.7,1.7),(3.6,6.4),(-1.9,-1.2))
            for x in(-.8,.8):s.tube([(x,4.2,-.6),(x,4.2,1.6),(x,.6,1.9)],[.85,.78,.6],n=0,k=.2);s.ell((x,.4,2.3),(.6,.45,.9),k=.2);s.tube([(x*2,7.2,-.3),(x*2.2,5.4,.1),(x*1.1,4.9,1.4)],[.6,.5,.42],n=0,k=.2)
            s.lathe([(1.3,3.8),(1.15,5.2),(1.75,7),(1.3,7.7),(.5,8.1)],(0,-.4),k=.3,smooth=3,sq=(1,.7))
            s.ell((0,8.9,-.2),(.72,1.0,.8),k=.25).slab([(-1.35,7.3),(-1.2,9.2),(-.6,10),(.6,10),(1.2,9.2),(1.35,7.3)],-1.1,-.3,k=.3)
        return s
    def robed(s,h=10,hood=True):
        q=h/10
        with s.at(k=q):
            s.lathe([(1.75,0),(1.55,1.2),(1.35,3.5),(1.3,5.2),(1.55,6.6),(1.45,7.4),(.8,8.0),(.4,8.4)],smooth=4,sq=(1,.8),flute=14)
            s.tube([(0,8.1,-.1),(0,9.0,-.05),(0,9.7,-.25)],[1.05,.95,.35],k=.35).ell((0,8.75,.85),(.5,.8,.6),op='-',k=.15).ell((0,8.8,.25),(.5,.65,.5))
            for x in(-1,1):s.tube([(x*1.15,7.0,0),(x*1.3,5.9,.5),(x*.25,5.75,1.25)],[.62,.6,.48],n=0,k=.3).slab([(x*.5,6),(x*1.5,5.9),(x*1.25,3.6),(x*.9,3.4)],.1,.95,k=.3)
        return s
    def kneel(s,h=10,bowl=True):
        """kneeling, holding a bowl in front (+z)"""
        q=h/10
        with s.at(k=q):
            for x in(-1.1,1.1):s.tube([(x,1.3,-1.6),(x*1.15,1.5,1.7)],[1.3,1.05],n=0,k=.3).tube([(x*1.15,1.1,1.6),(x,.6,-2)],[.8,.6],n=0,k=.3).tube([(x*1.7,6.6,-.3),(x*1.9,4.4,1.2),(x*.9,4.6,3.2)],[.75,.62,.5],n=0,k=.3)
            s.lathe([(1.9,.6),(1.6,3),(2.1,6),(1.5,7.2),(.6,7.8)],(0,-.8),smooth=4,k=.4,sq=(1,.75)).ell((0,8.5,-.1),(.85,1.15,1.0),k=.3).tube([(0,8.6,-.7),(0,5.5,-2),(0,.6,-2.8)],[1.2,1.7,1.9],k=.4)
            if bowl:s.lathe([(.5,4.0),(1.5,4.7),(1.9,5.6),(1.9,5.9)],(0,3.8)).lathe([(1.4,5.5),(1.2,6.5),(.8,7.4),(.1,8.6)],(0,3.8),smooth=3)
        return s
    # --- roots, bones, stones
    def horn(s,P,r,tip=.15,ridge=.09,n=60,k=0,step=None):
        Q=spline(np.asarray(P,float),n);t=np.linspace(0,1,len(Q));L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))];R=(r*(1-t)**.75+tip)*(1+ridge*np.sin(L*2*np.pi/(step or r*.62)));return s.tube(Q,R,k=k,n=0)
    def curl(s,c,R,a0,a1,r,m=1,z=0,dz=0,shrink=.45,**k):
        """ram's horn: turns from a0 to a1 degrees round c, closing in"""
        a=np.radians(np.linspace(a0,a1,40));q=np.linspace(1,shrink,40);return s.horn(np.stack([m*(c[0]+R*q*np.cos(a)),c[1]+R*q*np.sin(a),z+dz*np.linspace(0,1,40)],1),r,n=60,**k)
    def skull(s,h=10):
        """goat skull, hanging nose down, facing +z; bottom at 0"""
        q=h/10
        with s.at(k=q):
            s.ell((0,7.7,-.2),(2.2,2.2,2.3)).tube([(0,7.6,.9),(0,4.2,1.9),(0,1.6,2.3),(0,.5,2.3)],[2.0,1.45,.95,.55],k=.4)
            for x in(-1,1):s.ell((x*1.75,6.9,1.5),(.85,1.0,1.1),op='-',k=.15).tube([(x*2.2,7.9,.9),(x*2.35,6.6,1.0),(x*1.3,4.9,1.6)],[.45,.5,.35],k=.15).ell((x*.38,2.2,3.0),(.24,.9,.6),op='-')
        return s
    def leg(s,P,R,hoof=None,k=.6):
        """root that ends in a cloven hoof"""
        P=np.asarray(P,float);s.tube(P,R,k=k);d=P[-1]-P[-2];d[1]=0;d/=np.linalg.norm(d)+1e-9;n=np.array([d[2],0,-d[0]]);h=hoof or np.atleast_1d(R)[-1]*1.05
        for m in(-1,1):
            a=P[-1]+n*m*h*.55;s.tube([a+(0,h*.55,0)-d*h*.2,a+d*h*1.5+(0,-h*.1,0)],[h*.75,h*.36],n=0,k=.12)
        return s
    def stone(s,c,h,w,lean=(0,0),turn=20,y0=0,d=None,sides=6):
        d=d or w*.8
        with s.at((c[0],y0,c[1]),(lean[1],turn,lean[0])):s.lathe([(1.02*w,0),(w,h*.35),(.92*w,h*.72),(.62*w,h*.93),(.3*w,h)],sides=sides,sq=(1,d/w))
        return s
    def tangle(s,c,top,foot,n,r,seed=1,y0=2,wob=3.,twist=40,k=.5,sq=(1,1),a0=0,a1=360,mid=None):
        """n roots running down from a ring (radius,y) to a ring on the ground"""
        g=np.random.default_rng(seed)
        for i in range(n):
            a=a0+(a1-a0)*(i+.5+g.uniform(-.3,.3))/n;t=np.linspace(0,1,7);A=np.radians(a+twist*(1-t)*g.uniform(.4,1.2)+g.normal(0,1,7)*wob);R=top[0]+(foot-top[0])*t**1.7;Y=top[1]+(y0-top[1])*t**.8
            if mid is not None:R=np.interp(Y,mid[1],mid[0]) if mid[1][0]<mid[1][-1] else np.interp(Y,mid[1][::-1],mid[0][::-1])
            q=r*g.uniform(.75,1.25);s.tube(np.stack([c[0]+R*np.sin(A)*sq[0],Y+g.normal(0,.5,7),c[1]+R*np.cos(A)*sq[1]],1),q*np.array([.8,.95,1.05,1.1,1,.8,.55]),k=k)
        return s
    def mesh(s):
        from skimage.measure import marching_cubes
        s.D[[0,-1]]=np.maximum(s.D[[0,-1]],.1);s.D[:,[0,-1]]=np.maximum(s.D[:,[0,-1]],.1);s.D[:,:,[0,-1]]=np.maximum(s.D[:,:,[0,-1]],.1)
        from scipy.ndimage import gaussian_filter
        s.D=gaussian_filter(np.clip(s.D,-3,3),.45);v,f,_,_=marching_cubes(s.D,0);return (v*s.h+s.lo).astype(np.float32),f[:,::-1].astype(np.int32)
