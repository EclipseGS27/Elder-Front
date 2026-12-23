"""What an upgrade grows on a body. 100 units is the creature's height; 0,0,0 is the joint it hangs from, +z is forward. R_ pieces are the L_ ones mirrored in the game."""
from clay import *
import YS as y
SIZE=2048;S=math.sin;O=math.cos
def box(x,yy,z,m,n=210):s=Clay(x,yy,z,n,m);s.k=.32;return s
def web(s,P,th=.45,m='skin',w=.9,tip=True):
    """a fin: P is a list of (root, tip) rays, skin stretched between them, ragged at the edge"""
    P=[(np.asarray(a,float),np.asarray(b,float)) for a,b in P]
    for (a,b),(c,d) in zip(P[:-1],P[1:]):
        for u in np.linspace(0,1,7):
            p=a+(c-a)*u;q=b+(d-b)*u;q=p+(q-p)*(.94-.34*S(u*math.pi));s.of(m).tube([p,q],[th*1.5,th*.7],n=0,k=.5)
    for a,b in P:s.of('shell').tube([a,(a+b)/2+(b-a)[::-1]*0,b],[w,w*.7,w*.18],k=.35)
    return s
# --- Great Cthulhu
def gLeap_back():
    s=box((-5,5),(-14,34),(-30,2),'skin');n=7;R=[]
    for i in range(n):q=i/(n-1);yy=-8+q*20;l=17*(.6+.55*S(q*math.pi*.9));R.append(((0,yy,-5.4),(0,yy+l*.95,-6-l)))
    web(s,R,.42);s.of('skin').tube([(0,-11,-4.6),(0,2,-5.6),(0,15,-5)],[1.2,2.3,1.2],k=.8)
    for a,b in R:b=np.array(b);s.of('g_gc').ell((a[0],a[1]+(b[1]-a[1])*.18,a[2]+(b[2]-a[2])*.18),(1.15,.9,.9))
    return s.rough(.05)
def gLeap_arm():
    s=box((-2,16),(-5,16),(-15,4),'skin');web(s,[((1.6,-3,-1),(6,-1,-7)),((2,0,-1),(10,5,-10)),((2,3,-1),(12.4,11,-11)),((1.6,5.4,-.6),(9,14,-7))],.36,w=.7);s.of('skin').tube([(1.4,-4,-.5),(2,1,-.8),(1.4,7,-.4)],[.8,1.7,.7],k=.6);return s
def gDrown():
    s=box((-7,7),(5,34),(-5,33),'skin');s.tube([(0,8,1),(0,17,5),(0,26.5,8),(0,30,15),(0,28,21),(0,23.6,25)],[2.1,1.6,1.25,1,.8,.6],k=.6,n=50);p=(0,20.4,26.4);s.orb(p,(3.1,3.4,3.1),'g_gc')
    for i in range(5):a=i*1.257;d=np.array([S(a),0,O(a)]);s.of('skin').tube([(0,24.4,25.6),np.array(p)+d*3+(0,1.4,0),np.array(p)+d*3.3-(0,1.6,0),np.array(p)+d*2.2-(0,4+(i%2)*1.6,0)],[.8,.62,.5,.2],k=.3)
    for i in range(8):q=i/7;s.of('shell').horn([(0,10+q*17,1.4+q*6-1.2),(0,12+q*18,-.6+q*6-1.4),(0,14+q*18,-1.2+q*6)],.75,ridge=.02,k=.3)
    g=np.random.default_rng(1);return s.barnacles((0,9,2),1.3,9,g).rough(.05)
def lids(L,m,g,x,yy,z,web_=True):
    s=box(x,yy,z,m,240)
    for (a,b,c,r) in L:
        t=(a*.55,.12*r,c)
        s.eye((a,b,c),r,t,g,m)
        if web_:
            for i in range(5):q=i*1.257+a;s.of(m).tube([(a+r*1.1*O(q),b+r*1.0*S(q),c-r*.2),(a+r*2*O(q),b+r*1.8*S(q),c-r*.9),(a+r*2.5*O(q+.3),b+r*2.3*S(q+.3),c-r*1.9)],[r*.42,r*.3,r*.1],k=r*.2)
    return s.rough(.05)
gSplit_back=lambda:lids([(13,2,14,4.4),(-15,8,10,5.2),(3,14,13,3.5)],'skin','g_gc',(-30,30),(-13,26),(-3,22))
gSplit_hip=lambda:lids([(20,10,20,4.8),(-18,2,24,4)],'skin','g_gc',(-32,34),(-10,24),(5,32))
def gSlime():
    s=box((-42,42),(-9,17),(-42,42),'skin',300);g=np.random.default_rng(6);n=11
    for i in range(n):
        a=2*math.pi*i/n;h=3.6+2.4*(i%3);c=np.array([O(a)*30,-2+h*.45,S(a)*30]);s.of('skin').tube([(O(a)*19,-4,S(a)*19),(O(a)*25,-3,S(a)*25),c-(0,h*.4,0)],[3.4,3,h*.9],k=1.2)
        s.orb(c,(h,h*.86,h),'g_gc').of('skin')
        for j in range(5):q=a+j*1.257+g.uniform(-.2,.2);d=np.array([O(q),0,S(q)]);s.tube([c+d*h*1.15-(0,h*.75,0),c+d*h*1.06+(0,h*.1,0),c+d*h*.55+(0,h*.8,0)],[h*.3,h*.2,h*.07],k=h*.08)
        b=a+math.pi/n;s.tube([(O(a)*31,-5,S(a)*31),(O(b)*34,-6,S(b)*34),(O(b+.25)*31,-5,S(b+.25)*31)],[2.2,1.6,2],k=1)
    return s.rough(.06)
def gReform():
    s=box((-14,14),(3,27),(-16,12),'pink');g=np.random.default_rng(8);s.of('shell').ring((0,7,-2),6.6,1.3,'y');s.of('g_gc').ring((0,8.6,-2),6.7,.55,'y')
    def branch(p,d,l,r,k):
        q=p+d*l;s.of('pink').tube([p,(p+q)/2+g.normal(0,.35,3),q],[r,r*.85,r*.7],k=.3,n=0)
        if k:
            for _ in range(2+(k>1)):e=d+g.normal(0,.5,3);e[1]=abs(e[1])+.25;branch(q,e/np.linalg.norm(e),l*.72,r*.7,k-1)
        else:s.of('shell').ell(q,r*.95)
    for i in range(7):a=i*.8976;d=np.array([S(a)*.42,1,O(a)*.42]);branch(np.array([6.4*S(a),7,-2+6.4*O(a)]),d/np.linalg.norm(d),4.6+1.6*(i%2),1.05,2)
    return s
# --- Crawling Chaos
def cDrop():
    s=box((-8,8),(-19,4),(-6,15),'hide');s.of('gold').ring((0,.4,0),3,.75,'y').ring((0,-1.4,0),3.2,.45,'y')
    for q in(-1,0,1):
        s.of('hide').tube([(q*2.2,0,0),(q*3.2,-4,1.2),(q*3.9,-8.6,2.6)],[1.4,1.25,1.1],k=.5);s.of('gold').ring((q*3.8,-8,2.4),1.15,.4,'y');s.of('gold').horn([(q*3.9,-8.4,2.6),(q*4.2,-12.4,5),(q*3.6,-14.6,9),(q*3.2,-14.2,12.6)],1.25,ridge=.02,k=.2)
    s.of('hide').tube([(3,0,-1),(5.4,-3,0)],[1.1,.9],k=.4);s.of('gold').horn([(5.2,-3,0),(6.8,-6,2.6),(6,-8,5.6)],.95,ridge=.02,k=.2);return s
def cPull():
    s=box((-34,34),(-15,20),(-34,34),'gold',330);t=np.radians(np.linspace(0,360,73))
    with s.at((0,0,0),(8,0,0)):
        s.lathe([(28.6,-1.7),(31.4,-1.7),(31.4,1.7),(28.6,1.7),(28.6,-1.7)]) if 0 else None;s.tube(np.stack([30*np.sin(t),0*t,30*np.cos(t)],1),1.15,n=0).tube(np.stack([30*np.sin(t),0*t+1.5,30*np.cos(t)],1),.55,n=0).tube(np.stack([30*np.sin(t),0*t-1.5,30*np.cos(t)],1),.55,n=0)
        for i in range(24):
            a=i*math.pi/12
            with s.at((30*S(a),0,30*O(a)),(0,math.degrees(a),0)):
                if i%6==0:s.of('marble').lathe([(.1,-6.4),(2.4,0),(.1,8.4)],sides=4);s.of('gold').lathe([(2.5,-.8),(3,0),(2.5,.8)],sides=4);s.of('g_cc').ell((0,.4,2.1),(.8,1.3,.8))
                else:s.of('g_cc' if i%2 else 'gold').box((-.5,.5),(-1.7,1.7),(-.2,1.7))
    with s.at((0,6,0),(-24,20,0)):
        s.of('g_cc').tube(np.stack([22*np.sin(t),0*t,22*np.cos(t)],1),.75,n=0);s.of('gold')
        for i in range(8):a=i*math.pi/4+.3;s.ell((22*S(a),0,22*O(a)),1.5)
    return s
cTwin=lambda:lids([(20,6,16,4.8),(-20,4,16,4.8),(0,20,20,5.6),(10,-8,22,3.4),(-10,-10,22,3.4)],'hide','g_cc',(-34,34),(-20,34),(-2,30))
def cVeil():
    s=box((-13,13),(-1,23),(-22,9),'hide');s.of('marble').tube([(-4.6,4,1.4),(0,5.2,3.4),(4.6,4,1.4)],[.9,1.5,.9],k=.6)
    for q in(-1,-.42,.42,1):
        P=[(q*3.4,3.6,-1),(q*6.4,10,-5.4),(q*8.4,15.4,-11),(q*8,17+3*(abs(q)<1),-18)];s.of('hide').horn(P,1.55,ridge=.03,k=.5);Q=spline(np.asarray(P,float),40);s.of('gold')
        for u in(8,17,26):d=Q[u+1]-Q[u-1];d/=np.linalg.norm(d);s.tube([Q[u]-d*.4,Q[u]+d*.4],2.3*(1-u/52),n=0)
    s.eye((0,5.4,4.4),1.9,(0,.05,1),'g_cc','gold');return s
def cMasks():
    s=box((-41,41),(-8,29),(-36,33),'hide',330)
    for i in range(4):
        a=.9+i*1.45;p=np.array([O(a)*30,6+9*(i%2),-S(a)*24-3]);t=math.degrees(math.atan2(p[0],p[2]+3));s.of('hide').tube([(p[0]*.25,2,p[2]*.25),(p[0]*.6,p[1]-4,p[2]*.6),p-np.array([p[0],0,p[2]+3])*.03],[2.6,1.7,1.9],k=.8)
        with s.at(p,(-6,t*.8,(-1)**i*8)):
            s.of('ivory' if i%2 else 'marble');y.mask(s,15,(i%2)*1.).box((-8,8),(-10,10),(-7,-1),op='-');s.of('ink')
            for m in(-1,1):s.ell((m*2.4,1.75,3.6),(1.35,.7,.8))
            s.ell((0,-3.9,3.7),(1.3,2 if i%2 else .35,.9)).of('gold').tube([(-5.6,3,1.2),(-3.4,7,2),(0,8.4,2.4),(3.4,7,2),(5.6,3,1.2)],[.5,.7,.9,.7,.5],k=.3).horn([(0,8,2),(0,10.6,2.2),(0,13,1)],.9,ridge=.02);s.of('g_cc').ell((0,6.2,3.4),(.85,1.1,.8))
            for m in(-1,1):s.of('hide').tube([(m*4.6,-2,0),(m*6.4,-5,-1),(m*5.6,-9,0)],[.9,.65,.2],k=.4)
    return s.rough(.04)
# --- Black Goat
def rams(s,x,yy,l,r):
    s.of('bone')
    for q in(-1,1):s.horn([(q*x,yy,-.4),(q*(x+l*.42),yy+l*.22,-l*.12),(q*(x+l*.78),yy+l*.52,-l*.06),(q*(x+l*.74),yy+l*.95,l*.1),(q*(x+l*.44),yy+l*1.2,l*.28)],r,ridge=.09,k=.4).of('flesh').tube([(q*(x-1),yy-.4,-.4),(q*(x+l*.13),yy+l*.07,-l*.04)],[r*1.25,r*1.1],k=.5).of('bone')
    return s
def bBrood():
    s=box((-24,24),(3,31),(-7,8),'bone',240);rams(s,4.6,7,17,2.5);s.of('flesh').tube([(-5,6.4,0),(0,8,-.6),(5,6.4,0)],[1.4,1.9,1.4],k=.8);s.of('bone')
    for q in(-1,1):s.horn([(q*2,7.6,0),(q*3,11.4,.4),(q*2.4,15,2)],1.1,ridge=.06,k=.4)
    return s.rough(.04)
def bHold():
    s=box((-33,33),(-5,34),(-33,33),'bark',290);g=np.random.default_rng(12);n=11;t=np.linspace(0,2*math.pi,60)
    for w in range(3):s.tube(np.stack([(13.5+1.2*np.sin(t*4+w*2.1))*np.sin(t),1.6+1.3*np.cos(t*4+w*2.1),(13.5+1.2*np.sin(t*4+w*2.1))*np.cos(t)],1),1.35,k=.5,n=0)
    for i in range(n):a=2*math.pi*i/n;d=np.array([S(a),0,O(a)]);h=20+5*(i%3);s.of('bark').horn([d*12+(0,1,0),d*20+(0,6,0),d*25+(0,h*.62,0),d*(26-3*(i%2))+(0,h,0)],2.5,ridge=.02,k=.7).horn([d*22+(0,9,0),d*27+np.array([O(a),0,-S(a)])*4*(-1)**i+(0,13,0)],1.1,ridge=.02,k=.5);s.of('g_bg').ell(d*15+(0,3.4,0),(1.2,1.2,1.2))
    return s.rough(.09)
def bMilk():
    """gourds of pale milk slung in root"""
    s=box((-29,29),(-18,10),(-29,29),'bark',280);n=6;t=np.linspace(0,2*math.pi,60)
    for w in range(2):s.of('bark').tube(np.stack([(18+np.sin(t*5+w*3))*np.sin(t),4+1.2*np.cos(t*5+w*3),(18+np.sin(t*5+w*3))*np.cos(t)],1),1.3,k=.5,n=0)
    for i in range(n):
        a=2*math.pi*i/n;r=4.4+1.1*(i%2);yy=-4-3*(i%2);c=np.array([O(a)*21,yy,S(a)*21]);s.of('milk').lathe([(.1,yy-r*1.2),(r*.62,yy-r*1.02),(r,yy-r*.25),(r*.86,yy+r*.45),(r*.42,yy+r*1.05),(r*.3,yy+r*1.5)],(c[0],c[2]),smooth=3);s.of('bark')
        for j in range(4):
            q=a+.4+j*1.571;d=lambda b:np.array([O(b),0,S(b)]);s.tube([c+d(q)*r*.35+(0,r*1.6,0),c+d(q+.35)*r*.95+(0,r*.5,0),c+d(q+.8)*r*1.06-(0,r*.3,0),c+d(q+1.3)*r*.6-(0,r*1.1,0)],[r*.2,r*.17,r*.14,r*.07],k=.3);s.tube([c+d(q)*r*.35+(0,r*1.6,0),c+d(q-.35)*r*.95+(0,r*.5,0),c+d(q-.8)*r*1.06-(0,r*.3,0)],[r*.18,r*.13,r*.05],k=.3)
        s.tube([(O(a)*18,4,S(a)*18),c+(0,r*1.7,0)],[1.5,r*.34],k=.6)
    return s.rough(.06)
def bSpore():
    s=box((-21,16),(-2,29),(-25,6),'bone',250);g=np.random.default_rng(4)
    for x,yy,z,k in((0,18,-13,1),(9.6,11.6,-13,.72),(-11,13.4,-11,.82),(4.4,23,-4.6,.55),(-4.4,9,-17,.5),(13,17.4,-6,.42)):
        s.of('bone').tube([(x*.55,yy-9*k-2,z*.6),(x*.9,yy-5*k,z*.95),(x,yy,z)],[2.1*k,1.5*k,1.7*k],k=.5);R=6.8*k
        with s.at((x,yy,z),(g.uniform(-14,4),0,g.uniform(-12,12))):
            s.of('cap').lathe([(R*.2,0),(R*.96,-.25*R),(R*1.03,-.08*R),(R*.86,.26*R),(R*.5,.48*R),(.1,.56*R)],smooth=3);s.of('g_bg')
            for i in range(14):a=i*math.pi/7;s.tube([(R*.24*S(a),-.02*R,R*.24*O(a)),(R*.9*S(a),-.22*R,R*.9*O(a))],[.1+.26*k,.34*k],n=0)
            s.of('bone')
            for i in range(9):a=i*2.4;q=R*.92*math.sqrt((i+.6)/10);s.ell((q*S(a),.56*R-.5*R*(q/R)**2,q*O(a)),(R*.12,R*.07,R*.12))
    return s.rough(.05)
def bReborn():
    s=box((-34,34),(-9,34),(-31,31),'bark',290);rams(s,12,9,17,2.7)
    for i in range(5):
        a=2*math.pi*i/5+.3;c=np.array([O(a)*24,2.4,S(a)*24]);s.of('bark').tube([c*(.45,1,.45),c*(.75,.4,.75),c-(0,4.4,0)],[2.4,1.9,2.2],k=.8);s.orb(c,(3.9,5,3.9),'g_bg').of('bark')
        for j in range(5):q=a+j*1.257;d=np.array([O(q),0,S(q)]);s.tube([c+d*2.4-(0,6,0),c+d*4.6-(0,1,0),c+d*3.6+(0,3.6,0),c+d*1+(0,6.4+j%2*1.4,0)],[1.5,1,.7,.2],k=.35)
    return s.rough(.08)
# --- Yellow Sign
def link(s,c,r,turn,th=.6):
    t=np.linspace(0,2*math.pi,25);P=np.stack([r*.72*np.sin(t),r*1.25*np.cos(t),0*t],1)
    with s.at(c,(0,turn,0)):return s.tube(P,th,n=0)
def yClutch_back():
    s=box((-15,15),(-29,8),(-16,18),'brass',250)
    with s.at((0,2,0),(9,0,0)):
        s.lathe([(11.4,-2),(12.8,-2),(13.2,0),(12.8,2),(11.4,2)]);s.lathe([(11.2,-4),(11.2,4)],op='-');s.ring((0,2,0),12.4,.7,'y').ring((0,-2,0),12.4,.7,'y')
        for i in range(12):a=i*math.pi/6;s.of('brass').horn([(12.6*S(a),0,12.6*O(a)),(14*S(a),.4,14*O(a)),(15*S(a),1.4,15*O(a))],1,ridge=.02,k=.2)
    s.of('g_ys').ell((0,1,13.8),(2,2.3,1.2));s.of('brass').ring((0,1,13.6),2.5,.55)
    for i in range(6):link(s.of('iron' if i%2 else 'brass'),(.3*(-1)**i,-3.4-i*3.7,13.4-i*.25),2.2,90*(i%2))
    s.of('brass').lathe([(.1,-25.4),(1.9,-26.6),(1.9,-27.4),(.1,-28.4)],(.2,12));return s
def yClutch_hand():
    s=box((-7,7),(-12,5),(-7,7),'brass',170);s.lathe([(2.4,3.6),(3.2,2.4),(3.2,1.2),(2.2,0)]);s.orb((0,-3.6,0),3,'g_ys').of('brass')
    for i in range(5):a=i*1.257;d=np.array([S(a),0,O(a)]);s.horn([d*2.2+(0,1,0),d*4.2-(0,2.6,0),d*3.4-(0,6.6,0),d*1.2-(0,9.4,0)],.85,ridge=.02,k=.3)
    return s
def yStones():
    s=box((-9,9),(-21,5),(-10,9),'stone',210);s.of('iron').ring((0,0,0),4.4,.95,'y').ring((0,1.6,0),4.2,.5,'y');link(s,(0,-2.4,4.6),1.8,0,.55);link(s.of('iron'),(0,-5.4,4.6),1.8,90,.55)
    with s.at((0,-13,.4),(8,24,6)):
        s.of('stone').frus(-6.4,6,(5.6,5.4),(4.7,4.6),r=.9);s.carve('ink')
        for r in(0,90,180,270):
            with s.at(r=(0,r,0)):s.tube([(-1.6,2.6,5.4),(0,.6,5.6),(1.8,2.4,5.3)],.42,op='-').tube([(0,.6,5.6),(-.4,-3,5.7)],.42,op='-')
        s.carve()
    return s.rough(.14)
def yShriek():
    s=box((-12,12),(-10,20),(0,20),'ivory',230)
    with s.at((0,4.6,8.4)):
        y.mask(s,17,1.).box((-9,9),(-11,12),(-8,-.6),op='-');s.of('ink');[s.ell((m*2.7,2,4),(1.6,.9,1)) for m in(-1,1)];s.ell((0,-4.4,3.6),(1.7,3,1.2)).of('g_ys');[s.ell((m*2.7,2,4.6),(.62,.5,.6)) for m in(-1,1)];s.of('brass')
        for q in(-1,1):s.tube([(q*2,-1.4,4.8),(q*3.2,-4,4.2),(q*2.8,-8,3.4)],[.2,.42,.14],k=.2)
        s.tube([(-6.4,1,.4),(-5.4,6,1.4),(0,9,2.6),(5.4,6,1.4),(6.4,1,.4)],[.6,.9,1.1,.9,.6],k=.4)
        for q in range(-2,3):s.horn([(q*2.5,8.4-abs(q)*1.1,2),(q*3,11-abs(q)*.8,2),(q*3.3,13.6-abs(q)*1.4,1)],.85,ridge=.02,k=.3)
    return s
def ringz(s,c,R,r):t=np.radians(np.linspace(0,360,49));return s.tube(np.stack([c[0]+R*np.sin(t),c[1]+R*np.cos(t),c[2]+0*t],1),r,n=0)
def yWhole():
    s=box((-25,25),(-15,35),(-10,-1),'brass',300);c=(0,10,-6);ringz(s,c,15,1);ringz(s.of('g_ys'),(0,10,-5.2),15,.55);ringz(s.of('brass'),c,12.8,.5)
    for i in range(16):
        a=i*math.pi/8;d=np.array([S(a),O(a),0]);p=np.array(c)+d*15;l=8.4 if i%2==0 else 5;s.of('brass').horn([p,p+d*l*.5,p+d*l],1.35 if i%2==0 else 1,ridge=0,k=.3)
        if i%2:s.tube([np.array(c)+d*12.8,p],.42,n=0)
        else:s.of('g_ys').ell(p+(0,0,1),(.8,.8,.7))
    return s
def ySign():
    s=box((-17,17),(9,44),(-7,2),'brass',290);c=np.array([0,27,-3.]);ringz(s,c,13.6,.75);ringz(s,c,14.9,.3)
    for i in range(3):
        a=i*2.0944+.5;p=lambda r,b:c+(O(a+b)*r,S(a+b)*r,0);P=[p(.6,0),p(5.6,.2),p(9.4,.68),p(10.6,1.15),p(8.2,1.62)];s.of('brass').tube(P,[2,1.75,1.3,.95,.35],k=.6);s.of('g_ys').tube([q+(0,0,1) for q in P],[1.45,1.25,.9,.6,.2],k=.4);s.of('brass').ell(p(13.6,.5),1.5)
    s.of('g_ys').ell(c+(0,0,.8),(2,2,1.5));return s
G=lambda f,t:(f,t,100)
PARTS=dict(GC={'gLeap-Spine02':G(gLeap_back,1800),'gLeap-L_Forearm':G(gLeap_arm,800),'gDrown-Head':G(gDrown,1500),'gSplit-Spine02':G(gSplit_back,2600),'gSplit-Hip':G(gSplit_hip,1900),'gSlime-Hip':G(gSlime,3600),'gReform-Head':G(gReform,2600)},
 CC={'cDrop-L_Hand':G(cDrop,1000),'cPull-Spine02':G(cPull,3400),'cTwin-Spine01':G(cTwin,3400),'cVeil-Head':G(cVeil,1500),'cMasks-Spine01':G(cMasks,4200)},
 BG={'bBrood-Head':G(bBrood,1500),'bHold-Spine02':G(bHold,3000),'bMilk-Hip':G(bMilk,2600),'bSpore-Waist':G(bSpore,3400),'bReborn-Spine02':G(bReborn,3400)},
 YS={'yClutch-Spine02':G(yClutch_back,2800),'yClutch-L_Hand':G(yClutch_hand,900),'yStones-L_Foot':G(yStones,900),'yShriek-Head':G(yShriek,1900),'yWhole-Head':G(yWhole,2200),'ySign-Head':G(ySign,2200)})
