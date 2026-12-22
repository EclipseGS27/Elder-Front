import numpy as np,cv2,json,os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
L='rocky_terrain_02 coast_sand_rocks_02 forest_ground_04 cobblestone_floor_04 rock_face_04 ganges_river_pebbles damp_beach_sand_02 dark_rock_02 burned_ground_01 monastery_stone_floor weathered_plank_siding weathered_brown_planks roof_slates_02 castle_brick_07 coral_stone_wall large_sandstone_blocks_01 rusty_metal_02 bark_brown_02 leafy_grass aerial_grass_rock'.split()
def f(n):
    r=lambda k:cv2.resize(cv2.imread(f'tex/{n}/{k}.jpg',cv2.IMREAD_COLOR),(1024,1024),interpolation=cv2.INTER_AREA)
    d=r('Diffuse')[...,::-1];nn=r('nor_gl')[...,::-1];h=r('Displacement')[...,0].astype(float);lo,hi=np.percentile(h,1),np.percentile(h,99);h=((h-lo)/(hi-lo)).clip(0,1)*255;ro=r('Rough')[...,0]
    Image.fromarray(d).save(f'out/{n}.webp',quality=82,method=5);Image.fromarray(np.dstack([nn[...,0],nn[...,1],h.astype(np.uint8)])).save(f'out/{n}-n.webp',quality=84,method=5)
    lin=(d/255.)**2.2;return n,[round(float(v),3) for v in lin.reshape(-1,3).mean(0)],round(float(ro.mean()/255),2)
with ThreadPoolExecutor(2) as x:
    for q in x.map(f,L):print(*q)
