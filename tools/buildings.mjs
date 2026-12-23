// node tools/buildings.mjs <folder of .glb files> [name...]
// Gets generated building models ready for the game: front to +Z, standing on the ground, smaller textures, and a glow map cut from the painted light.
// Needs, without saving them: npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'; import { dequantize, reorder, quantize, prune, dedup, meshopt, clearNodeTransform, flatten } from '@gltf-transform/functions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import sharp from 'sharp'; import fs from 'fs';
const [RAW, ...PICK] = process.argv.slice(2), OUT = new URL('../client/public/models/buildings', import.meta.url).pathname; await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
/** Paint that counts as light: hue from, hue to, least saturation, least brightness. TURN is degrees, for a Tripo model whose front is not at +X. Models from tools/sculpt already face the right way. */
const HUE = { GC: [98, 172, .31, .36], CC: [190, 250, .5, .42], BG: [346, 376, .55, .42], YS: [22, 42, .74, .58] }, TURN = { 'GC-eye': -180 }, TUNE = { 'GC-eye': [72, 175, .36, .36], 'GC-signature': [118, 172, .36, .2] };
const TINT = { GC: [40, 255, 140], CC: [60, 130, 255], BG: [255, 50, 25], YS: [255, 165, 40] }; const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const names = PICK.length ? PICK : fs.readdirSync(RAW).filter((f) => /^(GC|CC|BG|YS|GATE|WALL|GEAR)-[a-zA-Z]+\.glb$/.test(f)).map((f) => f.slice(0, -4));
fs.mkdirSync(OUT, { recursive: true });
/** Sets of small pieces from tools/sculpt/clay.py: they keep their places, their names and their own light. */
const kit = async (n) => {
  const dir = OUT.replace(/buildings$/, 'pieces'), doc = await io.read(`${RAW}/${n}.glb`), mat = doc.getRoot().listMaterials()[0]; fs.mkdirSync(dir, { recursive: true }); doc.createExtension(EXTTextureWebP).setRequired(true); await doc.transform(dequantize());
  const N = 2048; for (const [t, size, q] of [[mat.getBaseColorTexture(), N, 88], [mat.getNormalTexture(), N, 86], [mat.getMetallicRoughnessTexture(), N / 2, 84], [mat.getEmissiveTexture(), N / 2, 86]]) t.setImage(await sharp(Buffer.from(t.getImage())).resize(size, size).webp({ quality: q }).toBuffer()).setMimeType('image/webp');
  await doc.transform(prune(), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(`${dir}/${n}.glb`, doc);
  console.log(n, doc.getRoot().listNodes().filter((x) => x.getMesh()).map((x) => `${x.getName()} ${x.getMesh().listPrimitives().reduce((a, p) => a + p.getIndices().getCount() / 3, 0)}`).join(', '), (fs.statSync(`${dir}/${n}.glb`).size / 1024 | 0) + 'KB');
};
for (const n of names) {
  if (/^(WALL|GEAR)-/.test(n)) { await kit(n); continue; }
  const doc = await io.read(`${RAW}/${n}.glb`), root = doc.getRoot(); await doc.transform(dequantize(), flatten());
  for (const nd of root.listNodes()) if (nd.getMesh()) clearNodeTransform(nd);
  const hand = /trimesh/.test(fs.readFileSync(`${RAW}/${n}.glb`).subarray(0, 400).toString('latin1')), a = (hand ? 0 : TURN[n] ?? -90) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), min = [9, 9, 9], max = [-9, -9, -9], v = [0, 0, 0], prims = root.listMeshes().flatMap((m) => m.listPrimitives());
  for (const p of prims) for (const k of ['POSITION', 'NORMAL', 'TANGENT']) { const A = p.getAttribute(k); if (!A) continue; const e = []; for (let i = 0; i < A.getCount(); i++) { A.getElement(i, e); const x = e[0], z = e[2]; e[0] = x * c + z * s; e[2] = -x * s + z * c; A.setElement(i, e); if (k === 'POSITION') for (let j = 0; j < 3; j++) { min[j] = Math.min(min[j], e[j]); max[j] = Math.max(max[j], e[j]); } } }
  for (const p of prims) { const A = p.getAttribute('POSITION'); for (let i = 0; i < A.getCount(); i++) { A.getElement(i, v); v[0] -= (min[0] + max[0]) / 2; v[1] -= min[1]; v[2] -= (min[2] + max[2]) / 2; A.setElement(i, v); } }
  const big = /heart|altar|signature/.test(n), fac = n.startsWith('GATE') ? n.slice(5) : n.slice(0, 2), mat = root.listMaterials()[0]; doc.createExtension(EXTTextureWebP).setRequired(true);
  const base = Buffer.from(mat.getBaseColorTexture().getImage()), put = async (t, size, q) => { if (t) t.setImage(await sharp(Buffer.from(t.getImage())).resize(size, size).webp({ quality: q }).toBuffer()).setMimeType('image/webp'); };
  await put(mat.getBaseColorTexture(), big ? 2048 : 1024, 88); await put(mat.getNormalTexture(), 1024, 88); await put(mat.getMetallicRoughnessTexture(), 512, 85); if (mat.getOcclusionTexture() && mat.getOcclusionTexture() !== mat.getMetallicRoughnessTexture()) mat.setOcclusionTexture(null);
  let lit = 0; if (HUE[fac]) { const [h0, h1, s0, v0] = TUNE[n] ?? HUE[fac], N = 1024, { data } = await sharp(base).resize(N, N).removeAlpha().raw().toBuffer({ resolveWithObject: true }), o = Buffer.alloc(N * N * 3);
    for (let i = 0; i < N * N * 3; i += 3) { const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255, M = Math.max(r, g, b), d = M - Math.min(r, g, b); if (!d) continue; let h = (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; if (h1 > 360 && h < 180) h += 360; const w = ss(h0 - 8, h0 + 4, h) * (1 - ss(h1 - 4, h1 + 8, h)) * ss(s0 - .1, s0 + .1, d / M) * ss(v0 - .12, v0 + .12, M); if (w > .5) lit++; for (let j = 0; j < 3; j++) o[i + j] = (data[i + j] * .45 + TINT[fac][j] * M * .55) * w; }
    const t = doc.createTexture('glow').setMimeType('image/webp').setImage(await sharp(o, { raw: { width: N, height: N, channels: 3 } }).blur(.8).resize(512, 512).webp({ quality: 85 }).toBuffer()); mat.setEmissiveTexture(t).setEmissiveFactor([1, 1, 1]); lit /= N * N; }
  await doc.transform(prune(), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(`${OUT}/${n}.glb`, doc);
  console.log(n, 'tris', prims.reduce((t, p) => t + p.getIndices().getCount() / 3, 0), 'size', [0, 1, 2].map((j) => (max[j] - min[j]).toFixed(2)).join(' x '), 'lit', (lit * 100).toFixed(2) + '%', (fs.statSync(`${OUT}/${n}.glb`).size / 1024 | 0) + 'KB');
}
fs.writeFileSync(`${OUT}/list.json`, JSON.stringify(fs.readdirSync(OUT).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4))));
