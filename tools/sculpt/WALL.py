"""Walls round a Gate post (one arc of four), what Lore grows round buildings, and the barricade. 16 units to the metre.
An arc is centred on x 0, z 0 with +z pointing away from the Gate, which stands 105.6 units behind it."""
from clay import *
import YS as y,CC as c
RAD=105.6;SIZE=2048
def arc(s,a,dz=0,up=0,turn=0,lean=0):
    r=math.radians(a);return s.at(((RAD+dz)*math.sin(r),up,(RAD+dz)*math.cos(r)-RAD),(lean,a+turn,0))
def at(a,dz,yy):
    r=math.radians(a);return np.array([(RAD+dz)*math.sin(r),yy,(RAD+dz)*math.cos(r)-RAD])
def block(s,x,yy,z,g,r=1.1,j=.35):
    """one rough-cut stone"""
    w=[(b-a)/2 for a,b in(x,z)];s.frus(yy[0],yy[1],(w[0],w[1]),(w[0]*g.uniform(.93,1),w[1]*g.uniform(.9,1)),((x[0]+x[1])/2+g.uniform(-j,j),(z[0]+z[1])/2+g.uniform(-j,j)),r=r)
    if g.random()<.5:
        m=1 if g.random()<.5 else -1
        with s.at(((x[0] if m<0 else x[1])+m*.6,yy[1]+.6,z[1]+.4),(g.uniform(20,50),g.uniform(-40,40),g.uniform(-30,30))):s.box((-3,3),(-1.7,1.7),(-3,3),op='-')
    return s
def course(s,y0,y1,z,ends,n,g,shift=0,m='basalt'):
    e=np.linspace(-ends,ends,n+1);e[1:-1]+=g.uniform(-1.2,1.2,n-1)+shift
    for a,b in zip(e[:-1],e[1:]):
        w=RAD*math.radians(b-a)/2-.35
        with arc(s.of(m),(a+b)/2):block(s,(-w,w),(y0,y1+g.uniform(-.5,.5)),z,g)
    return s
# ---------------------------------------------------------------- Great Cthulhu: drowned blocks, a tentacle through them, coral and barnacles
def gc(lv):
    H=26 if lv<2 else 36;s=Clay((-56,56),(0,H+17 if lv<2 else 100),(-27,16 if lv<2 else 29),330,'basalt');g=np.random.default_rng(4+lv);E=27
    for i in range(9):
        a=-26+i*6.5
        with arc(s,a):s.of('basalt').box((-7,7),(-1,3.6),(-9.5,9.5),r=1)
    rows=[(3,13),(12.6,21),(20.6,H-2)] if lv>1 else [(3,12.4),(12,20)]
    for k,(a,b) in enumerate(rows):course(s,a,b,(-7.4+k*.5,7.4-k*.5),E-k*1.2,[7,6,7][k],g,[0,2.4,-1][k])
    top=rows[-1][1]
    for i in range(6):
        a=-23+i*9.2+g.uniform(-1,1);h=g.uniform(6,12)
        with arc(s.of('basalt'),a,g.uniform(-2,2),top-2,g.uniform(-30,30)):s.stone((0,0),h+3,g.uniform(3.4,5),(g.uniform(-9,9),g.uniform(-9,9)),turn=g.uniform(0,60))
    s.of('g_gc')
    for a,b in((-15.5,-9),(8.6,14.6)):s.tube([at(a,7.2,4),at((a+b)/2-1,7.1,10),at(b,6.6,18)],[.5,1.3,.4])
    T=[at(-27,9,3),at(-21,11,7),at(-14,9.6,16),at(-8,4,top+2),at(-1,-6,top+3.2),at(5,-9.6,top-6),at(11,-10.4,9),at(17,-10,3)] if lv<2 else [at(-28,8,3),at(-23,11,8),at(-19,9.6,18),at(-15,3,top+2),at(-12,-7,top+1),at(-8,-15,top-8)]
    s.of('skin').tube(T,np.linspace(4.6,2.2,len(T)),k=1,n=60);s.suckers(T[:4],5.4,(.1,.55,.8),10)
    T2=[at(29,-4,2),at(27.5,8,6),at(23,10.6,13),at(20,8,20),at(21.5,3,top+4),at(25,1,top+7),at(27,3,top+4)];s.of('skin').tube(T2,[4.6,4.3,3.8,3.2,2.6,2,1],k=1,n=60);s.suckers(T2[:5],4.9,(-.5,.3,.8),11)
    for m in(-1,1):# a lamp at each end, held in stone claws
        p=at(m*26.5,0,top+5.2);s.orb(p,3.9,'g_gc').of('basalt')
        for i in range(4):r=math.radians(45+90*i);d=np.array([math.sin(r),0,math.cos(r)]);s.horn([p+d*3.4-(0,7,0),p+d*5.2-(0,1.5,0),p+d*4+(0,3.4,0),p+d*1.6+(0,5.6,0)],2.1,ridge=.03,k=.6)
    for a,h in((-24,7),(-5,11),(3,6),(15,12),(-17,16)):s.barnacles(at(a,7.4,h),3,9,g)
    s.of('pink')
    for a,h,z in((-10,3.6,10),(1,3.6,10.4),(24,3.4,-10),(7,top,2),(-20,top,-3)):
        p=at(a,z,h)
        for _ in range(9):d=g.normal(0,1,3);d[1]=abs(d[1])+.8;d/=np.linalg.norm(d);q=p+d*3.2;s.tube([p,q,q+(d+g.normal(0,.35,3))*2.6],[1,.75,.8],k=.3,n=0)
    if lv>1:
        s.of('basalt')
        for a,b,w,t in((0,12,18,16.6),(11,34,15.4,13.6),(33,54,13.4,11.6)):s.frus(a,b,(w,w),(t,t),(0,2),r=1.4)
        for yy,w in((12,17.4),(33.4,14.6),(53,13.6)):s.of('pale').box((-w,w),(yy-1.4,yy+1.8),(2-w,2+w),r=.7)
        s.carve('g_gc')
        for r in(0,180):
            with s.at((0,0,2),(0,r,0)):s.slab([(-3,15),(-2.2,30),(2.2,30),(3,15)],11,30,op='-').slab([(-1.8,38),(-1.4,49),(1.4,49),(1.8,38)],9.6,30,op='-')
        s.carve('basalt').of('basalt')
        for r in(0,180):
            with s.at((0,0,2),(0,r,0)):
                for x in(-1.9,1.9):s.tube([(x*.45,14,13.4),(x*.4,31,12.2)],.55,n=0)
        s.carve();s.of('g_gc').box((-9,9),(16,48),(-7,11));s.of('basalt')
        for i in range(12):# battered corner stones
            a=math.radians(45+90*(i%4));yy=[4,20,40][i//4]+g.uniform(-2,2);w=[17,14.4,12.4][i//4];p=(w*math.copysign(1,math.sin(a)),yy,2+w*math.copysign(1,math.cos(a)))
            with s.at(p,(g.uniform(-9,9),g.uniform(-9,9),g.uniform(-9,9))):s.box((-3.4,3.4),(-4.6,4.6),(-3.4,3.4),r=.9)
        t=np.linspace(0,1,15);A=np.radians(-40+t*560);R=np.interp(t,[0,.35,.75,1],[24,18.6,15,9]);Y=3+t**.92*70;P=np.stack([R*np.sin(A),Y,2+R*np.cos(A)],1);s.of('skin').tube(P,np.interp(t,[0,.5,1],[5.4,4.6,3]),k=1,n=150)
        for i in range(24):
            u=.06+.84*i/24;j=u*14;k=int(j);p=P[k]+(P[k+1]-P[k])*(j-k);d=np.array([0,-1,0])*.8+np.array([p[0],0,p[2]-2])/np.hypot(p[0],p[2]-2)*.75;d/=np.linalg.norm(d);r=np.interp(u,[0,.5,1],[5,4.4,3]);s.of('belly').ell(p+d*r*.82,r*.36).ell(p+d*r*1.1,r*.2,op='-')
        e=P[-1];s.orb((0,83,2),8,'g_gc').of('skin').tube([e,(e[0]*1.25,78,e[2]*1.1),(9,84,-3),(7,92,3),(-1,94.6,5),(-6,91,8)],[3,2.9,2.6,2.2,1.7,.8],k=1,n=60).tube([(0,60,2),(-7,68,-3),(-10,78,1),(-7,86,6)],[4,3.2,2.4,.9],k=1).tube([(0,60,2),(4,68,9),(4,77,12),(0,84,11)],[4,3,2.1,.8],k=1).tube([(-3,58,2),(3,58,2)],8,k=2,n=0)
        for p,q in(((-14,14,18),3.4),((14,36,14),3),((-12,55,12),2.8)):s.barnacles(p,q*.6,12,g)
    s.rough(.12);return s
# ---------------------------------------------------------------- Crawling Chaos: black marble, gilt edges, blue light in the seams
def cc(lv):
    H=25 if lv<2 else 34;s=Clay((-56,56),(0,H+22 if lv<2 else 106),(-28,15 if lv<2 else 28),330,'marble');E=26.4;n=5
    for i in range(9):
        with arc(s.of('slab'),-25.6+i*6.4):s.frus(-1,4.6,(6.9,9.4),(6.6,8.6),r=.5)
    w=E*2/n
    for i in range(n):
        a=-E+w*(i+.5);h=RAD*math.radians(w)/2-1.2
        with arc(s,a):
            s.of('marble').frus(4,H,(h,6.8),(h,4.6),r=.5);s.carve('blue').slab([(-h+2.6,8),(-h+2.6,H-6),(h-2.6,H-6),(h-2.6,8)],5,12,op='-') if i%2 else s.carve('g_cc').slab([(-1,8),(-.7,H-5),(.7,H-5),(1,8)],3.4,12,op='-');s.carve()
            if i%2:
                s.of('gold').slab([(-h+2,7.2),(-h+2,H-5.2),(h-2,H-5.2),(h-2,7.2)],4.4,7).slab([(-h+3.4,8.8),(-h+3.4,H-6.8),(h-3.4,H-6.8),(h-3.4,8.8)],3,12,op='-');s.of('blue').box((-h+3,h-3),(8,H-6),(2,5.3));c.tri(s.of('gold'),(0,H*.5),.62,1.4,5.6)
            else:
                for m in(-1,1):s.of('gold').slab([(m*2.2,6),(m*1.5,H-3.4),(m*3,H-3.4),(m*3.9,6)],3,7.2)
            s.of('gold').frus(H-1.6,H+1.4,(h+1,5.7),(h+1.3,6.2),r=.4);s.of('marble').frus(H+1.2,H+4,(h-.6,4.6),(h-2.4,1.6))
    for i in range(n+1):# blades between the panels, tallest at the ends
        a=-E+w*i;end=i in(0,n);h=H+(16 if end else 7)
        with arc(s.of('marble'),a):
            s.lathe([(4.6 if end else 3.2,0),(4.4 if end else 3,H*.7),(3.4 if end else 2.4,h-8),(.1,h)],sides=4,turn=0,sq=(.8,1.9));s.of('gold').frus(H*.52,H*.52+2.4,(4.1 if end else 3.2,8.2 if end else 6.4),r=.4)
            if end:
                s.carve('g_cc')
                for m in(-1,1):s.slab([(-.9,H*.62),(-.8,h-9),(0,h-3),(.8,h-9),(.9,H*.62)],*((2.2,14) if m>0 else(-14,-2.2)),op='-')
                s.carve()
    if lv>1:
        s.of('slab').frus(-1,7,(19,19),(18,18),(0,1),r=.6);s.of('marble').frus(6,24,(16.6,16.6),(12.6,12.6),(0,1),r=.5);s.of('gold').frus(23,26,(14,14),(13.6,13.6),(0,1),r=.4).frus(6.4,8.4,(17.4,17.4),(16.9,16.9),(0,1),r=.4)
        for r in(0,90,180,270):
            with s.at((0,0,1),(0,r,0)):
                s.of('gold').slab([(-8,9),(-6,22),(6,22),(8,9)],10,16.4).slab([(-6.4,10.4),(-4.8,20.6),(4.8,20.6),(6.4,10.4)],8,17.4,op='-');s.of('blue').slab([(-6.4,10),(-4.6,21),(4.6,21),(6.4,10)],8,13.8)
                for x in(-2.6,0,2.6):s.of('g_cc').tube([(x,11,14.4),(x*.85,20,13.4)],.8,n=0)
        s.of('marble').lathe([(12.4,25),(11.6,44),(10,70),(5,90),(.1,105)],(0,1),sides=6,sq=(.86,1.04))
        with s.at((0,0,1)):
            s.carve('g_cc')
            for m in(-1,1):s.slab([(-1.1,40),(-1.2,72),(0,101),(1.2,72),(1.1,40)],*((6.2,15) if m>0 else(-15,-6.2)),op='-')
            s.carve();s.of('g_cc').lathe([(6.4,38),(5.8,70),(.1,99)],sides=4,turn=45)
            s.of('gold').lathe([(12.6,44),(13.6,45),(13.6,47),(12.2,48.4)],sides=6,sq=(.86,1.04)).lathe([(11,60),(11.8,61),(11.8,62.4),(10.8,63.4)],sides=6,sq=(.86,1.04))
            for m in(-1,1):
                with s.at((m*8.6,0,6),(0,m*48,0)):s.of('hide').wing((0,56),[(m*3,68),(m*15,50),(m*14,36),(m*5,27)],(m*-4,34),th=1.1,z=3.4,rib=1.,bow=-.1*m)
                with s.at((m*8.6,0,-6),(0,m*132,0)):s.of('hide').wing((0,52),[(m*2,63),(m*12,46),(m*11,34),(m*4,27)],(m*-4,32),th=1.1,z=3.4,rib=1.,bow=-.1*m)
        c.tri(s.of('gold'),(0,33.6),1.15,3,15.6);
        for a in(90,200,340):r=math.radians(a);s.of('g_cc').ell((5.4*math.cos(r),33.6+5.4*math.sin(r),16.2),(2.6 if a!=90 else 1.3,1.2 if a!=90 else 2.6,1.7))
    s.rough(.05);return s
# ---------------------------------------------------------------- Black Goat: a hedge of living root, thorns, standing stones and raw flesh
def bg(lv):
    H=25 if lv<2 else 36;s=Clay((-57,57),(0,H+20 if lv<2 else 106),(-29,16 if lv<2 else 30),330,'bark');g=np.random.default_rng(9+lv)
    for i in range(17):
        a=-26+i*3.25;s.of('flesh').tube([at(a,g.uniform(-2,2),0),at(a+g.uniform(-1,1),0,H*g.uniform(.42,.6))],[5.2,2.6],k=1.6)
    s.of('bark')
    for j in range(15):# roots braided along the wall
        b=-28+j*4;d=1 if j%2 else -1;L=g.uniform(9,14);ph=g.uniform(0,6);t=np.linspace(0,1,7);P=[at(float(np.clip(b+d*L*u,-28.4,28.4)),4.6*math.sin(ph+u*7),H*(.02+.98*math.sin(min(1,u*1.25)*1.57))*(1+.12*math.sin(ph*3))) for u in t];r=g.uniform(2,3.2);s.tube(P,r*np.array([1.5,1.15,1.05,1,.9,.75,.5]),k=.7,n=40)
    for j in range(6):
        yy=H*(.16+.15*j);s.tube([at(-28+i*7,5.4*math.cos(i*1.9+j*2),yy+g.uniform(-2,2)+3*math.sin(i+j)) for i in range(9)],np.r_[1.2,np.full(7,g.uniform(1.5,2.3)),1.2],k=.7,n=70)
    for i in range(8):# thorns
        a=-25+i*7.1+g.uniform(-1,1);l=g.uniform(11,18);o=g.uniform(-3,6);s.of('bone').horn([at(a,1,H*.75),at(a+g.uniform(-1,1),4+o*.4,H+l*.35),at(a+g.uniform(-3,3),2+o,H+l)],3,ridge=.03,k=.7)
    for i in range(9):a=-24+i*6;s.of('bone').horn([at(a,4,H*.4+g.uniform(-4,8)),at(a+1,9,H*.45+g.uniform(-2,8)),at(a+2,13,H*.55+g.uniform(0,10))],1.7,ridge=.03,k=.5)
    for a,h,z in((-14,17,8),(10,20,8),(24,15,7),(-25,16,7.5)):
        with arc(s.of('stone'),a,z,0,g.uniform(-20,20)):s.stone((0,0),h,4.4,(g.uniform(-5,5),g.uniform(-5,5)))
    for a in(-27.4,27.4):# a pod at each end, half wrapped
        p=at(a,0,H+4);s.orb(p,(4.4,5.4,4.4),'g_bg').of('bark')
        for i in range(5):r=math.radians(72*i);d=np.array([math.sin(r),0,math.cos(r)]);s.tube([p+d*2.4-(0,12,0),p+d*4.9-(0,3,0),p+d*4.6+(0,1.6,0),p+d*(1.6 if i%2 else 3)+(0,6+i%2*2,0)],[2.4,1.5,1.1,.4],k=.5)
    s.of('g_bg')
    for a in(-19,-8,4,17):s.tube([at(a,5.2,2),at(a+1.4,5.6,H*.3),at(a+.4,5,H*.55)],[1.8,1.5,.5],k=.4)
    if lv>1:
        T=[(0,0,-2),(2,18,-3),(-2,36,0),(1,54,2),(0,70,1)];s.of('flesh').tube(T,[13,10.6,9.4,8.8,7.6],k=2);Q=spline(np.asarray(T,float),50)
        s.of('bark')
        for i in range(8):
            v=np.linspace(0,1,len(Q));A=np.radians(i*45+v*230);R=np.interp(v,[0,.12,.4,1],[17,13,10.4,9.4]);s.tube(Q+np.stack([R*np.sin(A),0*A,R*np.cos(A)],1),np.interp(v,[0,.2,1],[5,3.9,2.6])*g.uniform(.8,1.15),k=.8,n=0)
        for i in range(9):r=math.radians(i*40+g.uniform(-8,8));d=np.array([math.sin(r),0,math.cos(r)]);(s.leg if i%3==0 else s.tube)([d*12+(0,16,0),d*18+(0,11,0),d*23+(0,5,0),d*27+(0,2.4,0)],np.array([5,4.2,3.2,2.2]),k=.7)
        for i in range(7):r=math.radians(i*51);d=np.array([math.sin(r),0,math.cos(r)]);yy=24+i*6;s.of('bone').horn([d*8+(0,yy,0),d*14+(0,yy+4,0),d*17+(0,yy+12,0)],2.7,ridge=.03,k=.6)
        s.of('g_bg').tube([(1,20,9.4),(-3,34,10),(1,48,11),(-1,58,10.6)],[1,2.3,2,.6],k=.5)
        for m in(-1,1):s.of('bark').tube([(m*4,66,-2),(m*13,76,-6),(m*15,88,-5),(m*9,97,-2),(m*12,104,0)],[4.4,3.2,2.4,1.7,.5],k=.8).tube([(m*13,78,-6),(m*21,82,-9),(m*23,90,-8)],[2.2,1.5,.5],k=.5)
        s.orb((0,88,-3),(6.6,8,6.6),'g_bg').of('bark').tube([(0,70,-4),(-7,80,-1),(-6,90,3),(0,97,-1)],[3,2,1.4,.5],k=.6).tube([(0,70,-4),(6,80,2),(6.4,89,-8),(1,97,-5)],[3,2,1.4,.5],k=.6)
        s.of('bone')
        with s.at((0,54,10),(-10,0,0)):s.skull(25)
        s.of('ink')
        for m in(-1,1):s.ell((m*4.2,71,12),(1.7,2,1.4))
        s.of('bone')
        for m in(-1,1):s.curl((11,72),8.4,150,-170,4,m,z=8,dz=8)
    s.rough(.14);return s
# ---------------------------------------------------------------- Yellow Sign: an ivory balustrade, brass, swags of silk, candles
def ys(lv):
    H=24 if lv<2 else 32;s=Clay((-56,56),(0,H+20 if lv<2 else 108),(-28,15 if lv<2 else 28),330,'ivory');E=26;n=4
    for i in range(9):
        with arc(s.of('stone'),-25.6+i*6.4):s.box((-6.9,6.9),(-1,3),(-9,9),r=.6);s.of('ivory').box((-6.7,6.7),(2.6,5.4),(-7.4,7.4),r=.5)
    w=E*2/n
    for i in range(n):
        a=-E+w*(i+.5);h=RAD*math.radians(w)/2
        with arc(s,a):
            s.of('ivory').box((-h,h),(H-5,H-1.4),(-5,5),r=.6);s.of('brass').box((-h,h),(H-1.8,H+.8),(-6,6),r=.7).box((-h,h),(5,6.4),(-5.4,5.4),r=.4);s.of('ivory')
            for x in(-h*.62,-h*.2,h*.2,h*.62):s.lathe([(1.5,5),(2.5,9),(1.3,13),(1.1,H-10),(2,H-6),(2.3,H-4)],(x,0),smooth=3)
            if lv>1:s.of('ivory').box((-h,h),(5,H-4),(-2.4,-.4)) 
            O=[(-h+1,H-1)]+[(x,H-6.5-6*math.cos(x/(h-1)*1.57)) for x in np.linspace(-h+1,h-1,9)]+[(h-1,H-1)];y.drape(s.of('silk'),O,6.4,.8,1.7,.7,bulge=1.4)
            if i%2:s.of('brass').ell((0,H-3,7.6),(2.6,2.6,1.2)).ring((0,H-3,7.6),3.2,.6)
    for i in range(n+1):
        a=-E+w*i;end=i in(0,n);r=4.6 if end else 3.7;h=H+(5 if end else 1.6)
        with arc(s.of('ivory'),a):
            y.column(s,0,0,3,h,r);s.of('brass').lathe([(r*1.5,h-1),(r*1.7,h+.2),(r*1.7,h+1.4),(r*1.1,h+2)]).lathe([(r*1.06,H*.44),(r*1.2,H*.47),(r*1.2,H*.53),(r*1.06,H*.56)])
            if end:
                s.of('wax')
                for q,(x,z,l) in enumerate(((0,0,8.4),(2.8,1,5.6),(-2.6,1.6,6.6),(.6,-2.8,5),(-1.8,-2,4))):s.of('wax').tube([(x,h+1,z),(x,h+1+l,z)],[1.5,1.15],n=0,k=.3).tube([(x+.9,h+1+l,z),(x+1.2,h+l-2,z+.2)],[.5,.25],n=0,k=.3);s.of('g_ys').tube([(x,h+l+1,z),(x+.2,h+l+3,z),(x,h+l+5.6,z)],[.6,1.05,.12],n=0)
            else:s.of('brass').ell((0,h+4,0),2.6).lathe([(1.4,h+1.6),(.8,h+3)]).lathe([(.9,h+6),(.1,h+9)])
    if lv>1:
        s.of('stone').box((-18,18),(-1,5),(-17,19),r=.8);s.of('ivory').box((-16.4,16.4),(4.6,8),(-15.4,17.4),r=.7);s.of('brass').box((-15.2,15.2),(7.6,9),(-14.2,16.2),r=.5)
        with s.at((0,0,1)):
            s.of('g_ys').lathe([(6.4,9),(6.4,50)],sides=8)
            for r in(0,90,180,270):
                with s.at(r=(0,r,0)):
                    s.of('ivory').slab([(-13,8),(-13,54),(13,54),(13,8)],9.4,12.4);s.of('ivory').slab(y.arch(5.6,12,44),6,14,op='-');s.of('brass').slab(y.arch(6.6,11,45.4),11,13.2).slab(y.arch(5.4,8,43.8),6,14,op='-')
                    for x in(-2.7,0,2.7):s.of('brass').tube([(x,10,10.4),(x,43,10.4)],.55,n=0)
                    for yy in(20,30):s.of('brass').tube([(-6,yy,10.4),(6,yy,10.4)],.5,n=0)
            for i in range(4):
                a=math.radians(45+90*i);y.column(s.of('ivory'),12.6*math.copysign(1,math.sin(a)),12.6*math.copysign(1,math.cos(a)),8.6,54,3.2)
            s.of('brass').box((-16.6,16.6),(53,56),(-16.6,16.6),r=.7);s.of('ivory').frus(55.6,59,(15,15),(13.4,13.4),r=.5);s.of('silk').lathe([(18.5,57),(15.4,62),(10,69),(6.4,78),(4.4,84)],smooth=3,flute=20);s.of('brass').ring((0,57.4,0),18.4,1.2,'y')
            for i in range(10):a=2*math.pi*i/10;s.of('silk').slab([(-4.6,59),(-4.2,50),(0,45),(4.2,50),(4.6,59)],-.7,.7) if 0 else None;s.of('brass').ell((18.6*math.sin(a),54.6,18.6*math.cos(a)),(1.2,1.9,1.2))
            y.crown(s.of('brass').at((0,83,0)),7,9,8,1.1,1.3);s.__exit__();s.of('g_ys').lathe([(4.6,83),(5,87),(3,94),(1,99),(.1,106)],smooth=3)
            with s.at((0,64,14.6),(-14,0,0)):y.mask(s.of('ivory'),17,.0);s.of('ink');[s.ell((m*2.7,2,4.4),(1.5,.8,.9)) for m in(-1,1)];s.ell((0,-4.4,5),(1.6,.5,.9))
            for m in(-1,1):y.drape(s.of('silk'),[(m*13,55),(m*21,54),(m*22,34),(m*19.4,30),(m*17.6,33.6),(m*15.6,28),(m*13.6,32)],10,.9,1.8,1)
    s.rough(.06);return s
# ---------------------------------------------------------------- what Lore grows at the foot of a building or a Gate; +z faces out, 1 unit = 1/40 of its height
def g_gc():
    s=Clay((-15,15),(0,48),(-13,17),260,'skin');g=np.random.default_rng(3);s.k=.6;P=[(0,-3,-2),(1,9,5),(-2,21,7),(-3,32,2),(1,40,-4),(6,40,-8)];s.tube(P,[6.4,5,3.9,3,2.2,1.6],k=1,n=60);s.suckers(P[:5],6.6,(.25,.1,1),12);p=(8,36.6,-7)
    s.orb(p,3.6,'g_gc');s.of('skin').tube([(6,40,-8),(11.6,40.4,-9),(12.4,35,-7),(9,32.4,-4.6)],[1.7,1.4,1.1,.5],k=.5)
    for i in range(7):a=i*.9;r=g.uniform(6,10);s.of('basalt').stone((r*math.sin(a),r*math.cos(a)),g.uniform(5,13),g.uniform(2.6,4.4),(g.uniform(-14,14),g.uniform(-14,14)),turn=g.uniform(0,60),y0=-1)
    s.of('skin').tube([(-7,-2,2),(-9,8,5),(-6,15,8),(-9,20,6)],[3,2.3,1.5,.5],k=.6);s.barnacles((3,6,9),2.2,10,g).barnacles((-5,4,8),2,8,g);return s.rough(.1)
def g_cc():
    s=Clay((-13,13),(0,48),(-13,13),260,'marble');s.k=.6;s.of('slab').lathe([(12,0),(11,4),(8.6,5.4)],sides=6);s.of('gold').lathe([(9,5),(9.4,6),(8.6,7.4)],sides=6)
    for a,h,r,l in((0,46,5,0),(75,27,3.4,15),(190,31,3.8,12),(290,21,3.2,20)):
        t=math.radians(a)
        with s.at((5*math.sin(t)*(l>0),3,5*math.cos(t)*(l>0)),(l*math.cos(t),0,-l*math.sin(t))):s.of('marble').lathe([(r,0),(r*1.15,h*.35),(r*.9,h*.72),(.1,h-3)],sides=5,turn=a);s.carve('g_cc').slab([(-.5,h*.2),(-.6,h*.7),(0,h*.93),(.6,h*.7),(.5,h*.2)],r*.7,r*3,op='-').carve()
    s.of('gold').lathe([(6.2,16),(6.8,17),(6.8,18.4),(6,19.4)],sides=5);c.tri(s,(0,24),.62,2,6);s.orb((0,24,7),(1.5,1.5,1.2),'g_cc');return s.rough(.05)
def g_bg():
    s=Clay((-15,15),(0,48),(-14,16),260,'bark');g=np.random.default_rng(5);s.k=.6
    for i in range(6):a=i*1.05;t=np.linspace(0,1,7);A=a+t*3.4;R=8*(1-t)**1.3+1.7;s.tube(np.stack([R*np.sin(A),-2+44*t**.9,R*np.cos(A)-3*t],1),np.linspace(3.2,1,7),k=.6,n=50)
    s.of('flesh').tube([(0,0,0),(0,20,0)],[5.6,2],k=1,n=0);s.orb((0,17,3.6),(3.8,5,3.8),'g_bg').of('bark').tube([(-4,8,3),(-3.6,17,6),(0,23,5)],[1.6,1,.4],k=.4).tube([(4,8,3),(3.6,16,6.4),(1,22,6)],[1.6,1,.4],k=.4)
    for i in range(8):a=i*2.1;yy=14+i*3.4;d=np.array([math.sin(a),0,math.cos(a)]);s.of('bone').horn([d*2+(0,yy,0),d*6+(0,yy+2.4,0),d*8.4+(0,yy+7,0)],1.5,ridge=.03,k=.4)
    for i in range(5):a=i*1.3+.4;s.of('bark').tube([(5*math.sin(a),3,5*math.cos(a)),(10*math.sin(a),3,10*math.cos(a)),(14*math.sin(a),-1,14*math.cos(a))],[2.6,1.8,.9],k=.6)
    return s.rough(.12)
def g_ys():
    s=Clay((-13,13),(0,48),(-13,13),260,'ivory');s.k=.6;y.column(s,0,0,0,25,6);s.of('brass').lathe([(8.6,24.6),(10.2,26),(10.2,27.6),(7,28.4)]).lathe([(6.4,11),(7.2,12),(7.2,14),(6.4,15)]);g=np.random.default_rng(2)
    for i,(x,z,l,r) in enumerate(((0,0,14,2.1),(4.6,1.4,9,1.6),(-4.4,2,10.6,1.7),(1.6,-4.6,8,1.5),(-3,-3.6,6,1.4),(3,5,5,1.4),(-1,5.4,7,1.3))):
        s.of('wax').tube([(x,27,z),(x,28+l,z)],[r*1.15,r*.85],n=0,k=.4)
        for j in range(3):a=j*2.1+i;s.tube([(x+r*.8*math.sin(a),28+l,z+r*.8*math.cos(a)),(x+r*1.05*math.sin(a),28+l*g.uniform(.3,.7),z+r*1.05*math.cos(a))],[.45,.6],n=0,k=.3)
        s.of('g_ys').tube([(x,28+l,z),(x+.2,29.6+l,z),(x,33+l if i else 34+l,z)],[.55,1.15,.1],n=0)
    y.drape(s.of('silk'),[(-8,26),(8,26),(7.4,17),(4,12.6),(1.4,15),(-1,10),(-4,14),(-7.4,12)],7.6,.6,1.5,.7);return s.rough(.06)
# ---------------------------------------------------------------- a barricade across a road, 6 metres by 3
def fence():
    s=Clay((-50,50),(0,56),(-25,25),330,'plank');g=np.random.default_rng(11);W=['plank','grey','old'];B=lambda w,h,l:((-w,w),(-h,h),(-l,l))
    def beam(a,b,w,h,m,turn=0):
        a,b=np.asarray(a,float),np.asarray(b,float);d=b-a;L=np.linalg.norm(d);d/=L;ry=math.degrees(math.atan2(d[0],d[2]));rx=-math.degrees(math.asin(d[1]))
        with s.at((a+b)/2,(rx,ry,turn)):
            s.of(m).box((-w,w),(-h,h),(-L/2,L/2),r=.35)
            for e in(-1,1):# split ends
                for _ in range(3):
                    with s.at((0,g.uniform(-h,h),e*L/2),(g.uniform(-8,8),0,0)):s.box((-w*1.2,w*1.2),(-.22,.22),(-g.uniform(2,6),g.uniform(2,6)),op='-')
            s.of(m)
    def nail(p):s.of('iron').ell(p,.62)
    for i in range(12):# sharpened stakes, leaning out both ways
        x=-45+i*8.2+g.uniform(-1.4,1.4);h=g.uniform(36,52);l=g.uniform(-7,7);z=g.uniform(-4,4);r=g.uniform(2.6,3.5);top=np.array([x+l*.5,h,z+l]);b=np.array([x,-2,z-l*.4]);s.of(W[i%3]).tube([b,(b+top)/2+(g.uniform(-1,1),0,0),top],[r*1.05,r,r*.92],k=.2).tube([top,top+(top-b)*.12],[r*.92,.15],n=0)
        for q in(.34,.7):
            p=b+(top-b)*q;s.of('rope').ring(p,r+.5,.65,'y').ring(p+(0,1.2,0),r+.5,.65,'y')
    for i,(yy,z) in enumerate(((13,6),(27,6.4),(20,-6.4),(33,-5.6))):beam((-48+g.uniform(0,5),yy+g.uniform(-3,3),z),(47-g.uniform(0,6),yy+g.uniform(-3,3),z),1.3,3,W[(i+1)%3])
    for i in range(9):
        x=-40+i*10;z=7.6 if i%2 else -7.8;beam((x-g.uniform(6,12),g.uniform(3,10),z),(x+g.uniform(6,12),g.uniform(26,42),z+g.uniform(-1,1)),2.6,1,W[i%3])
        for q in(-2,2):nail((x+q,20+g.uniform(-3,3),z+math.copysign(1.4,z)))
    for m in(-1,1):# crossed spikes in front
        for x in(-34,-6,24):
            x+=m*4;z=m*17;beam((x-7,0,z-m*3),(x+7,22,z+m*4),1.7,1.7,W[(x>0)+0]);beam((x+7,0,z-m*3),(x-7,22,z+m*4),1.7,1.7,'old');s.of('rope');[s.ring((x,11,z),2.9+.2*q,.6,'xyz'[q%3]) for q in range(3)]
            beam((x-1,7,z-m*7),(x+1,15,z+m*8),1.5,1.5,'grey')
    def barrel(p,ry=0,rx=0,k=1.):
        with s.at(p,(rx,ry,0),k):
            s.of('plank').lathe([(5.6,0),(6.6,3.5),(7,7.5),(6.6,11.5),(5.6,15)],smooth=3)
            for i in range(14):a=i*math.pi/7;s.tube([(5.75*math.sin(a),0,5.75*math.cos(a)),(7.1*math.sin(a),7.5,7.1*math.cos(a)),(5.75*math.sin(a),15,5.75*math.cos(a))],.28,op='-')
            s.lathe([(4.9,14),(4.9,16)],op='-');s.of('iron')
            for yy,r in((2.4,6.5),(4.4,6.85),(10.8,6.85),(12.8,6.5)):s.lathe([(r,yy-.75),(r+.35,yy-.6),(r+.35,yy+.6),(r,yy+.75)])
    barrel((30,0,14),20);barrel((40,0,9),50,0,.9);barrel((-12,7.4,-19),70,90);barrel((-41,0,-12),0)
    def crate(p,w,ry):
        with s.at(p,(0,ry,0)):
            s.of('old').box((-w+.8,w-.8),(.8,2*w-.8),(-w+.8,w-.8));s.of('grey')
            for r in(0,90,180,270):
                with s.at((0,w,0),(0,r,0)):
                    for q in(-1,1):s.box((-w,w),(q*(w-1.3)-1.3,q*(w-1.3)+1.3),(w-1.5,w)).box((q*(w-1.3)-1.3,q*(w-1.3)+1.3),(-w,w),(w-1.5,w+.1))
                    with s.at((0,0,w-.8),(0,0,45)):s.box((-w*1.15,w*1.15),(-1.2,1.2),(-.7,.7))
                    for q in(-.3,.3):s.box((-w+2,w-2),(q*w*1.4-.18,q*w*1.4+.18),(w-1.4,w),op='-')
    crate((-24,0,16),7.4,14);crate((-29,14.6,15),5.4,40);crate((10,0,-16),7,-12);crate((-43,0,10),6,-30)
    s.of('sack')
    for i,(x,yy,z,r) in enumerate(((4,2.6,16,20),(13,2.8,17,-10),(8,7,16,5),(20,2.6,-16,30),(28,2.8,-17,0),(24,7,-16,15),(-30,2.8,-17,-20),(-22,2.6,-18,10))):
        with s.at((x,yy,z),(0,r,g.uniform(-7,7))):s.ell((0,0,0),(6,3,3.7),k=.2).tube([(5.4,0,0),(7,.6,0)],[1.1,1.5],n=0,k=.4)
    with s.at((-3,20,9.6),(0,0,16)):# a cart wheel nailed on
        s.of('grey').ring((0,0,0),11,1.5).ring((0,0,0),11.9,.9);s.of('iron').ring((0,0,0),12.9,.75);s.of('old').ell((0,0,0),(2.6,2.6,2.4))
        for i in range(8):a=i*math.pi/4;s.of('grey').tube([(0,0,0),(11*math.cos(a),11*math.sin(a),0)],.85,n=0)
    return s.rough(.07)
P=lambda f:{'post1':(lambda:f(1),6500,16),'post2':(lambda:f(2),12500,16)}
PARTS=dict(GC={**P(gc),'grow':(g_gc,2200,40)},CC={**P(cc),'grow':(g_cc,1600,40)},BG={**P(bg),'grow':(g_bg,2200,40)},YS={**P(ys),'grow':(g_ys,2200,40)},ROAD=dict(fence=(fence,14000,16)))
