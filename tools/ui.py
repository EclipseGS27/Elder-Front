# python tools/ui.py   makes each faction's own set of painted frames, and the mouse pointers, from the art in client/public/hud
import cv2,numpy as np,os
H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../client/public/hud/');rd=lambda p:cv2.imread(H+p,-1)
# metal and patina colours (r,g,b), then how strongly light parts shine
SKIN=dict(CC=((104,110,132),(52,84,255),1.25),BG=((142,112,92),(186,34,24),1.1),YS=((214,160,62),(150,96,34),1.2))
def skin(n,metal,patina,shine):
    i=rd(f'ui/{n}.webp').astype(np.float32);rgb=i[...,2::-1];l=rgb@np.array([.3,.59,.11],np.float32)
    cool=(rgb[...,1]*.5+rgb[...,2]*.5)-rgb[...,0];k=cv2.GaussianBlur(np.clip((cool+4)/22,0,1),(0,0),1.2)[...,None]
    L=(l/105.)[...,None]**1.12;c=np.array(metal,np.float32)*(1-k)+np.array(patina,np.float32)*k;o=c*L*shine;w=np.clip(L-1.1,0,1);o=o*(1-w*.35)+np.array([255,244,220],np.float32)*w*.35*L
    o=np.clip(o*.86+rgb*.14,0,255)[...,::-1];return np.dstack([o,i[...,3]]) if i.shape[2]==4 else o
for f,a in SKIN.items():
    os.makedirs(H+f'ui/{f}',exist_ok=True)
    for n in('frame','btn','cartouche','socket','seal'):cv2.imwrite(H+f'ui/{f}/{n}.webp',skin(n,*a),[cv2.IMWRITE_WEBP_QUALITY,88])
# pointers: name, picture, size, glow, flips, where its tip is
S=48
def sprite(p,size,glow,flip=None,rot=0,at=(24,24),gain=1.25):
    i=rd(p+'.png').astype(np.float32)
    if flip is not None:i=cv2.flip(i,flip)
    ys,xs=np.where(i[...,3]>40);i=i[ys.min():ys.max()+1,xs.min():xs.max()+1];k=size/max(i.shape[:2]);a=i[...,3:]/255;i=np.dstack([i[...,:3]*a,a]);i=cv2.resize(i,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
    if rot:i=np.rot90(i,rot)
    o=np.zeros((S,S,4),np.float32);h,w=i.shape[:2];x=int(at[0]-w/2);y=int(at[1]-h/2);x=max(0,min(S-w,x));y=max(0,min(S-h,y));o[y:y+h,x:x+w]=i;a=o[...,3]
    e=np.clip(cv2.GaussianBlur(cv2.dilate(a,np.ones((3,3))),(0,0),.7)*1.6,0,1);g=np.clip(cv2.GaussianBlur(cv2.dilate(a,np.ones((3,3))),(0,0),3)*1.1,0,1)*.75
    c=np.clip(o[...,:3]*gain,0,255);G=np.array(glow[::-1],np.float32);A=e[...,None];c=c+(1-a[...,None])*A*np.array([6,8,10]);ga=(1-A)*g[...,None];al=A+ga;c=(c+G*ga)/np.maximum(al,1e-3);return np.dstack([c,al*255])
os.makedirs(H+'cursor',exist_ok=True)
for n,a in dict(point=('undo',38,(20,16,8),0,0,(19,19),1.7),pick=('undo',38,(120,255,190),0,0,(19,19),2),attack=('battle',40,(255,50,30),None,0,(24,24),1.6),claim=('gate',42,(70,255,170)),chant=('cult',42,(120,255,190),None,0,(24,24),1.6),scrap=('kill',36,(255,60,30)),place=('build',42,(255,210,120)),summon=('summon',42,(90,255,160)),trick=('sign',42,(255,210,90)),walk=('move',44,(255,220,140),None,0,(24,24),1.6),barred=('miss',38,(255,40,20),None,0,(24,24),1.1)).items():cv2.imwrite(H+f'cursor/{n}.png',sprite(*a))
