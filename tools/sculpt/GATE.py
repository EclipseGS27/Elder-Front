from core import *
from core import _poly
import YS as _y
def ring(hx,y0,y1,out,z,seed=0,lump=1.2,hz=None):
    """stone arch: hole half width hx from y0 to y1, outer outline 'out' (right half, bottom to top)"""
    pass
def base(s,rz,h=8.4,step=True):
    s.lathe([(45.6,0),(45.6,h-.8),(44.6,h)],sides=18,sq=(1,rz/45.6))
    for x in(-1,1):
        for z in(-1,1):s.box((x*32-7.4,x*32+7.4),(h-1,h+4),(z*rz*.56-5.4,z*rz*.56+5.4))
    return s.box((-13,13),(h-1,h+3),(-9,9))
def hoop(s,O,hole,z0,z1,k=1.4):
    O=np.asarray(O,float);O=np.vstack([O,(O*[-1,1])[::-1]]);cy,rx,ry=hole
    def f(X,Y,Z):
        d=_poly(np.abs(X).ravel().astype(np.float64),Y.ravel().astype(np.float64),O).reshape(X.shape);e=(1-np.hypot(X/rx,(Y-cy)/ry))*min(rx,ry);bz=np.abs(Z-(z0+z1)/2)-(z1-z0)/2;a=np.maximum(d,bz);r=2.2;q=np.minimum(np.maximum(d+r,bz+r),0)+np.hypot(np.maximum(d+r,0),np.maximum(bz+r,0))-r
        return np.maximum(np.maximum(a,q),e)
    return s._put(f,(-O[:,0].max(),O[:,1].min(),z0),(O[:,0].max(),O[:,1].max(),z1),'+',.6)
def cracks(s,cy,rx,ry,n=17,z=12,seed=3):
    g=np.random.default_rng(seed)
    for i in range(n):
        a=math.radians(-65+(310)*(i+g.uniform(-.25,.25))/n);d=np.array([math.cos(a),math.sin(a)])
        for m in(-1,1):s.tube([(d[0]*rx*.98,cy+d[1]*ry*.98,m*z),(d[0]*rx*1.5+g.uniform(-2,2),cy+d[1]*ry*1.45,m*(z+.4)),(d[0]*rx*2.1,cy+d[1]*ry*1.95,m*(z-1))],.75,op='-',k=.4)
    return s
def rock(s,c,r,g):
    with s.at(c,(g.uniform(0,180),g.uniform(0,180),g.uniform(0,180))):s.lathe([(r*.5,-r*.8),(r,-r*.3),(r*.9,r*.4),(r*.3,r*.9)],sides=5,sq=(1.2,.75))
    return s
def GC():
    s=Solid((-46.5,46.5),(0,93),(-37,37));base(s,36)
    hoop(s,[(32,8),(33,20),(35,34),(34.6,48),(31,62),(24,74),(13,82),(0,85.5)],(40.5,20,23.6),-10.5,10.5);cracks(s,40.5,20,23.6,14,10.4);g=np.random.default_rng(5)
    for a in(-38,-20,2,20,37,52,68,84,100,118,134,152,172,190,212):
        r=math.radians(a);q=g.uniform(1.62,1.78);
        for m in((-1,1)):rock(s,(20*q*math.cos(r),40.5+24*q*math.sin(r)*(.98),m*g.uniform(3.5,7)),g.uniform(5.6,8),g)
    t=np.linspace(0,1,1);R=lambda P,r:s.tube(P,r,k=.4)
    for m in(1,-1):
        z=m;R([(-22*m,9,z*18),(-25*m,14,z*16),(-32*m,18,z*12),(-37*m,26,z*8),(-36.4*m,34,z*1)],[4,3.8,3.5,3,2]);R([(-37*m,58,-z*2),(-34*m,64,z*7),(-26*m,68,z*11.6),(-19*m,74,z*11),(-17*m,82,z*6),(-11*m,85.4,z*1)],[2.4,3,3.2,2.9,2.3,1])
        R([(24*m,14,z*13),(27*m,24,z*14),(23.6*m,33,z*13.6),(29*m,42,z*12.6),(37*m,49,z*8),(36.6*m,58,z*2)],[2.2,3.4,3.8,3.6,3,1.2])
        for x,y in((-28,40),(24,68),(12,77),(-26,30),(30,24)):
            for i in range(5):s.ell((x*m+g.uniform(-3,3),y+g.uniform(-3,3),z*11),1.3)
    s.rough(.12);return dict(s=s,front_back=True,topmax=22,side='R',main=(-20,28),fe=8,sym=False,tris=17000)
def CC():
    s=Solid((-46.5,46.5),(0,88),(-40,40));base(s,39,7.6)
    O=[(37,7),(33,14),(30.6,22),(33.6,30),(34.6,44),(33,55),(27,67),(17,75),(9,79),(0,82)];hoop(s,O,(38.6,19.6,23.6),-9.6,9.6)
    for m in(-1,1):s.frus(6,24,(7,15.6),(4.4,9.4),(m*28,0),(m*27,0),k=2).box((m*17-3,m*17+3),(7,15),(-9,9),k=.5)
    for x,y,r in((-28,26,7.6),(-30,45,6),(24,63,7),(29,34,7),(-22,64,8),(27,50,5)):
        for z in(-1,1):s.ell((x,y,z*7.4),(r,r*1.25,3.4),k=1.2)
    for z in(-1,1):
        for a in(90,210,330):r=math.radians(a);s.ell((4.7*math.cos(r),70.6+4.7*math.sin(r),z*9.6),(4.8,4.8,2),k=.2)
        t=np.radians(np.linspace(0,360,49));q=8.4+1.5*np.cos(3*(t-np.pi/2));s.tube(np.stack([q*np.cos(t),70.6+q*np.sin(t),0*t+z*10.4],1),.75,n=0)
    s.rough(.1);return dict(s=s,front_back=True,topmax=22,side='R',main=(-20,28),fe=8,tris=14000)
def BG():
    s=Solid((-46.5,46.5),(0,93),(-38,38));base(s,37,8.6)
    hoop(s,[(26,8),(31,20),(34,34),(34,48),(31,60),(24,71),(13,79),(0,82)],(43,19.6,23),-10.6,9.6);cracks(s,43,19.6,23,17,10)
    s.tube([(-26,70,2),(0,82,0),(26,70,2)],2,k=.5);C=lambda a,R=1.38:(19.6*R*math.cos(math.radians(a)),43+24*R*math.sin(math.radians(a)))
    for m in(-1,1):
        for ph,a0,a1,r in((0,-62,84,2.3),(2.2,-60,100,2.),(4.2,-58,70,1.8)):
            a=np.linspace(a0,a1,34);th=ph+np.radians(a-a0)*3.1;R=1.4+.38*np.cos(th);s.tube(np.stack([m*19.6*R*np.cos(np.radians(a)),43+24*R*np.sin(np.radians(a)),12.4*np.sin(th)],1),np.linspace(r*1.25,r*.8,34),k=.4,n=0)
        for x,z in((14,24),(24,28),(38,12),(20,-26),(36,-14),(30,22),(41,-3)):s.tube([(m*28,22,z*.35),(m*(28+x)/2,14.5,z*.62),(m*x,9.4,z)],[2.9,2.4,1.],k=.7)
        s.horn([(m*4,83,8),(m*9,89,5),(m*16,88,4),(m*19.6,81,6),(m*15.6,75.6,9),(m*12,78.6,11)],4.6).tube([(m*17,75,0),(m*24,78.6,-2),(m*28.6,81,-1),(m*26,85,0),(m*25.4,89,0)],[2.4,2,1.7,1.3,.4])
    with s.at((0,66,10),(-9,0,0)):s.skull(20)
    s.rough(.1);return dict(s=s,front_back=True,topmax=22,side='R',main=(-19,28),fe=8,tris=18000)
def YS():
    s=Solid((-46.5,46.5),(0,93),(-29.5,29.5));
    s.lathe([(45.6,0),(45.6,7.4)],sides=18,sq=(1,.62)).lathe([(43,7),(43,12)],sides=18,sq=(.98,.5));s.box((-13,13),(8,14.5),(-9,9))
    for x in(-1,1):s.box((x*32-7,x*32+7),(7,12.6),(11,21))
    hoop(s,[(28,11),(31,22),(34,36),(34.6,48),(32,60),(25,72),(14,80),(0,82.5)],(41.6,20,24.4),-10.4,8.6);cracks(s,41.6,20,24.4,17,9.4)
    g=np.random.default_rng(2)
    for a in range(-40,221,20):
        r=math.radians(a);s.ell((20*1.42*math.cos(r),41.6+24.4*1.36*math.sin(r),-1),(7,6.4,11.4),k=1)
    for m in(-1,1):
        _y.drape(s,[(m*4,75),(m*12,73),(m*24,58),(m*35,42),(m*35.4,37),(m*26,37),(m*22,46),(m*14,58),(m*5,68)],11.4,1.1,1.6,.9)
        s.lathe([(4.9,34.6),(5.4,35.4),(5.4,40),(4.9,41)],(m*30.6,8),sq=(1,.95));s.lathe([(4,36),(5,28),(7,18),(9.6,13),(11,12)],(m*31,11),smooth=3,flute=16,sq=(1,.75),k=.3)
        s.slab([(m*4,79),(m*9,80.6),(m*13,75),(m*18,74),(m*20,70),(m*15,69),(m*8,70)],8,13,r=.8)
    with s.at((0,75,9.6)):_y.mask(s,18)
    with s.at((0,81,5)):_y.crown(s,8.6,8,7,.9,1.15,(1,.7))
    s.rough(.12);return dict(s=s,front_back=True,topmax=22,side='R',main=(-19,28),fe=8,tris=17000,own=[(lambda X,Y,Z,N:(Y>44)&(N[:,1]>.28)&(Z<8.4),'rock',(112,111,108)),(lambda X,Y,Z,N:(Z<4)&(np.abs(X)>17)&(Y<30)&(Y>11.6)&(np.abs(X)<46),'rock',(104,103,100)),(lambda X,Y,Z,N:(Y>83.4),'gold',(150,106,44))])
