import json,subprocess,os,sys
from concurrent.futures import ThreadPoolExecutor
H=['curl','-sf','-A','asset-fetch/1.0','--retry','3','-m','170']
def files(n):
    p=f'mod/{n}.json'
    if not os.path.exists(p): subprocess.run(H+[f'https://api.polyhaven.com/files/{n}','-o',p])
    return json.load(open(p))
def dl(u,o):
    if os.path.exists(o) and os.path.getsize(o)>0:return
    os.makedirs(os.path.dirname(o),exist_ok=True);r=subprocess.run(H+[u,'-o',o+'.part'])
    if r.returncode==0:os.replace(o+'.part',o)
    else:print('FAIL',r.returncode,u)
T='rocky_terrain_02 coast_sand_rocks_02 forest_ground_04 cobblestone_floor_04 rock_face_04 ganges_river_pebbles damp_beach_sand_02 dark_rock_02 burned_ground_01 monastery_stone_floor weathered_plank_siding weathered_brown_planks roof_slates_02 castle_brick_07 coral_stone_wall large_sandstone_blocks_01 rusty_metal_02 bark_brown_02 leafy_grass aerial_grass_rock'.split()
M='fir_tree_01 pine_tree_01 island_tree_02 jacaranda_tree grass_medium_01 grass_medium_02 fern_02 shrub_02 wild_rooibos_bush searsia_lucida namaqualand_cliff_01 namaqualand_cliff_02 boulder_01 namaqualand_boulder_02 namaqualand_boulder_03 rock_moss_set_01 rock_moss_set_02 rock_face_01 rock_face_02 rock_09 dead_tree_trunk_02 tree_stump_01 wine_barrel_01 wooden_crate_02 gothic_statue street_lamp_01 modular_wooden_pier'.split()
if __name__!="__main__": T=[];M=[]
J=[]
def tx(n):
    f=files(n);o=[]
    for k in('Diffuse','nor_gl','Displacement','Rough'):
        if k in f:o.append((f[k]['2k']['jpg']['url'],f'tex/{n}/{k}.jpg'))
        else:print('no',k,n,list(f)[:9])
    return o
def md(n):
    f=files(n)['gltf']['1k']['gltf'];o=[(f['url'],f'mod/{n}/m.gltf')]
    for k,v in f['include'].items():o.append((v['url'],f'mod/{n}/{k}'))
    print(n,sum(v['size'] for v in f['include'].values())//1000000,'MB');return o
with ThreadPoolExecutor(8) as x:
    for r in list(x.map(tx,T))+list(x.map(md,M)):J+=r
    list(x.map(lambda a:dl(*a),J))
