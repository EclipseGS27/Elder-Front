import { NodeIO, Document } from '@gltf-transform/core';import { ALL_EXTENSIONS, EXTTextureWebP, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { weld, simplify, dedup, prune, quantize, reorder, flatten, join, mergeDocuments, unpartition, textureCompress, transformMesh, getBounds, clearNodeTransform } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';
await MeshoptSimplifier.ready;await MeshoptEncoder.ready;const E=new URL('./mod/',import.meta.url).pathname;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
// name, triangles per node, texture size, node filter
const L=[['namaqualand_cliff_01',2600,1024],['namaqualand_cliff_02',4200,1024],['namaqualand_boulder_02',2200,1024],['namaqualand_boulder_03',900,1024],['rock_moss_set_01',500,1024],['rock_moss_set_02',420,1024],['rock_face_01',1500,1024],['rock_face_02',1600,1024],['dead_tree_trunk_02',1500,512],['tree_stump_01',900,512],['wine_barrel_01',420,512],['wooden_crate_02',500,512],['gothic_statue',4500,1024],['street_lamp_01',1500,512]];
const out=new Document();const os=out.createScene('s');const ox=out.createBuffer();
for(const[n,tri,size]of L){const d=await io.read(E+n+'/m.gltf');
  if(/barrel|crate|lamp|statue/.test(n))await d.transform(flatten(),join({keepNamed:false}));
  for(const m of d.getRoot().listMaterials()){m.setExtras({src:n})}
  await d.transform(weld());
  for(const me of d.getRoot().listMeshes()){let t=0;for(const p of me.listPrimitives())t+=p.getIndices().getCount()/3;for(const p of me.listPrimitives()){const r=Math.min(1,tri/t);if(r<1){const{simplifyPrimitive}=await import('@gltf-transform/functions');simplifyPrimitive(p,{simplifier:MeshoptSimplifier,ratio:r,error:1,lockBorder:false})}}}
  await d.transform(prune(),textureCompress({encoder:sharp,targetFormat:'webp',resize:[size,size],quality:80}));
  let k=0;for(const nd of d.getRoot().listNodes())if(nd.getMesh())nd.setName(n+'#'+k++),nd.setTranslation([0,0,0]);
  const b=d.getRoot().listNodes().filter(x=>x.getMesh()).map(x=>{let t=0;for(const p of x.getMesh().listPrimitives())t+=p.getIndices().getCount()/3;const q=getBounds(x);return x.getName()+' '+t+' '+q.min.map(v=>v.toFixed(1))+' '+q.max.map(v=>v.toFixed(1))});console.log(b.join('\n'));
  const s=d.getRoot().listScenes()[0];mergeDocuments(out,d);}
for(const s of out.getRoot().listScenes().slice(1)){for(const c of s.listChildren())os.addChild(c);s.dispose()}
await out.transform(unpartition(),prune(),reorder({encoder:MeshoptEncoder}),quantize());out.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:'filter'});
await io.write(E+'../out/scenery.glb',out);console.log(fs.statSync(E+'../out/scenery.glb').size/1e6);
