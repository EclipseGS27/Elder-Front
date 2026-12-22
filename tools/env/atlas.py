from flora import *;import pickle
from concurrent.futures import ProcessPoolExecutor
def rot(a,s=1.,lean=0,la=0):
    c,d=math.cos(a),math.sin(a);R=np.array([[c,0,d],[0,1,0],[-d,0,c]]);u,v=math.cos(lean),math.sin(lean);L=np.array([[u,-v,0],[v,u,0],[0,0,1]]);c,d=math.cos(la),math.sin(la);Q=np.array([[c,0,d],[0,1,0],[-d,0,c]]);return (s*Q@L@Q.T@R).astype(np.float32)
def patch(src,names,n,r,smin,smax,seed,al,tint=(1,1,1)):
    g=np.random.default_rng(seed);o=[];L={k:load(src,k,al) for k in names}
    for i in range(n):
        a=g.random()*6.28;d=r*g.random()**.6;k=names[g.integers(len(names))];s=g.uniform(smin,smax)*(1.15-.5*d/r)
        for p in L[k]:o.append({**p,'M':rot(g.random()*6.28,s,g.random()*.25,a),'at':(d*math.cos(a),0,d*math.sin(a)),'tint':tuple(np.array(tint)*g.uniform(.8,1.2))})
    return o
TW={'twig':'twig_alpha.png'};LV={'leaves':'leaves_alpha.png'};AL={'':'Alpha.png'};J=[]
for i,y in enumerate((.2,2.4)):J.append(('fir','fir_tree_01','fir_tree_01_a',TW,34,y))
for y in (.4,2.5,4.4):J.append(('fir','fir_tree_01','fir_tree_01_b',TW,40,y))
for y in (.4,2.6):J.append(('bare','fir_tree_01','fir_tree_01_c',TW,40,y))
for k,y in(('a',.5),('b',2.),('c',4.)):J.append(('pine','pine_tree_01','pine_tree_01_'+k,TW,34,y))
for y in (.3,2.4):J.append(('broad','jacaranda_tree',None,LV,24,y))
for y in (.3,2.2,4.2):J.append(('gnarl','island_tree_02',None,LV,150,y))
for k in 'abd':J.append(('bush','searsia_lucida','searsia_lucida_'+k,AL,100,ord(k)))
for k in 'abcd':J.append(('dead','shrub_02','shrub_02_'+k,AL,90,0))
for k in 'ab':J.append(('scrub','wild_rooibos_bush','wild_rooibos_bush_'+k,{'twigs':'Alpha.png','leaves':'Alpha.png'},230,1))
G1=['grass_medium_01_large_a','grass_medium_01_large_b','grass_medium_01_mid_a','grass_medium_01_mid_b'];G2=['grass_medium_02_b','grass_medium_02_c','grass_medium_02_d','grass_medium_02_e'];G3=['grass_medium_01_tall_a','grass_medium_01_tall_b','grass_medium_01_tall_c']
for s in range(5):J.append(('grass','P',('grass_medium_01',G1,26,.42,1.,1.7,s),AL,190,0))
for s in range(5):J.append(('dry','P',('grass_medium_02',G2,16,.36,.8,1.4,s),AL,190,0))
for s in range(3):J.append(('reed','P',('grass_medium_01',G3,34,.3,1.6,2.8,s),AL,150,0))
for s in range(3):J.append(('fern','P',('fern_02',['fern_02_a','fern_02_b','fern_02_c'],3,.3,.7,1.,s),AL,120,0))
def run(j):
    g,src,k,al,ppu,y=j
    p=patch(*k,al) if src=='P' else load(src,k,al)
    return (g,)+shot(p,ppu,y,SSS=3 if g!='pine' else 2,puff=.55 if g not in('grass','dry','reed','bare','dead') else .75 if g!='bare' and g!='dead' else .1)
if __name__=='__main__':
    with ProcessPoolExecutor(3) as x:R=list(x.map(run,J))
    pickle.dump(R,open('sp/r.pkl','wb'))
    W=2048;o=sorted(range(len(R)),key=lambda i:-R[i][1].shape[0]);x=y=h=0;pos={}
    for i in o:
        a,b=R[i][1].shape[:2]
        if x+b+6>W:y+=h+6;x=h=0
        pos[i]=(x,y);x+=b+6;h=max(h,a)
    H=(y+h+6+255)//256*256;print(W,H);c=np.zeros((H,W,4),np.uint8);l=np.full((H,W,3),128,np.uint8);M=[]
    for i,(g,r,q,b) in enumerate(R):
        px,py=pos[i];a,d=r.shape[:2];c[py:py+a,px:px+d]=r;l[py:py+a,px:px+d]=q;M.append(dict(g=g,uv=[round(v,5) for v in(px/W,py/H,(px+d)/W,(py+a)/H)],b=[round(float(v),3) for v in b]))
    Image.fromarray(c).save('out/flora.webp',quality=88,method=5,exact=True);Image.fromarray(l).save('out/flora-l.webp',quality=86,method=5);json.dump(M,open('out/flora.json','w'));z=c.astype(float);Image.fromarray((z[...,:3]*(z[...,3:]/255)+90*(1-z[...,3:]/255)).astype(np.uint8)).resize((W//1,H//1)).save('atlas.jpg',quality=85)
