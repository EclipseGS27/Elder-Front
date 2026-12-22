// What the land is made of: scanned surfaces, plants, rocks, and the look of each map. All from Poly Haven (CC0), listed in tools/env/README.md.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const FILES = ['rocky_terrain_02', 'coast_sand_rocks_02', 'forest_ground_04', 'cobblestone_floor_04', 'rock_face_04', 'ganges_river_pebbles', 'damp_beach_sand_02', 'dark_rock_02', 'burned_ground_01', 'monastery_stone_floor', 'weathered_plank_siding', 'weathered_brown_planks', 'roof_slates_02', 'castle_brick_07', 'coral_stone_wall', 'large_sandstone_blocks_01', 'rusty_metal_02', 'bark_brown_02'] as const;
/** Where each surface sits in the stack of textures. */
export const L = { grass: 0, heath: 1, soil: 2, cobble: 3, cliff: 4, pebble: 5, sand: 6, basalt: 7, ash: 8, flags: 9, siding: 10, plank: 11, shingle: 12, brick: 13, rubble: 14, block: 15, rust: 16, bark: 17 };
export const SUN = new THREE.Vector3(-38, 48, 20).normalize();
type V = [number, number, number];
export interface Theme { sun: string; sunK: number; sky: string; floor: string; hemi: number; env: number; haze: string; far: string; layers: [number, number, number, number, number, number]; tints: [V, V, V, V, V, V]; scales: [number, number, number, number, number, number]; shallow: string; deep: string; rockTint: V; rockSat: number; sat: number; patch: number; lava: boolean; grass: V; dry: number; leaf: V; wet: number }
export const THEMES: Record<string, Theme> = {
  // a fishing town the morning after the storm: low gold sun, green downs, bottle-green sea
  harbour: { sun: '#ffdcb0', sunK: 4.7, sky: '#9cc0e2', floor: '#4a4632', hemi: 1.35, env: .5, haze: '#6f8792', far: '#33444d', layers: [L.grass, L.heath, L.soil, L.cobble, L.cliff, L.pebble], tints: [[1.5, 1.75, 1.6], [1.5, 1.7, 1.2], [1.3, 1.25, 1.15], [.7, .72, .76], [1.5, 1.6, 1.7], [.8, .84, .86]], scales: [.2, .16, .22, .24, .13, .24], shallow: '#23766c', deep: '#05242c', rockTint: [.82, .86, .9], rockSat: .22, sat: .95, patch: .35, lava: false, grass: [.95, 1, .8], dry: .3, leaf: [.85, .95, .8], wet: 1 },
  // a dead volcano at dusk: black rock, rust-red scrub, teal water, violet air
  coast: { sun: '#ffd3ac', sunK: 4.6, sky: '#9fa0e6', floor: '#3a2c36', hemi: 1.35, env: .55, haze: '#6b5674', far: '#2c2338', layers: [L.ash, L.heath, L.sand, L.flags, L.basalt, L.pebble], tints: [[.46, .47, .5], [1.2, .9, .66], [.46, .46, .52], [1.05, 1.15, 1.25], [2.2, 2.3, 2.6], [.4, .4, .46]], scales: [.15, .17, .12, .16, .11, .26], shallow: '#167f7c', deep: '#061c33', rockTint: [.42, .43, .5], rockSat: .12, sat: .6, patch: .9, lava: true, grass: [1.05, .72, .5], dry: 1, leaf: [1.2, .62, .5], wet: .5 },
};

export let colours: THREE.DataArrayTexture, reliefs: THREE.DataArrayTexture, leaves: THREE.Texture, leafLight: THREE.Texture;
export interface Plant { g: string; uv: [number, number, number, number]; b: [number, number, number, number] }
export const plants: Record<string, Plant[]> = {};
export interface Piece { geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial; fix: THREE.Matrix4; box: THREE.Box3 }
export const pieces: Record<string, Piece[]> = {};
/** How bright each surface is on average, so a paint colour comes out as chosen. */
export const mean = new Float32Array(FILES.length);
async function stack(end: string, srgb: boolean) {
  const S = 1024, d = new Uint8Array(S * S * 4 * FILES.length), c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true })!;
  const pics = await Promise.all(FILES.map(async (f) => createImageBitmap(await (await fetch(`./env/${f}${end}.webp`)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))); pics.forEach((p, i) => { x.drawImage(p, 0, 0); const q = x.getImageData(0, 0, S, S).data; d.set(q, i * S * S * 4); if (srgb) { let m = 0, n = 0; for (let k = 0; k < q.length; k += 996) { m += ((q[k] * .3 + q[k + 1] * .55 + q[k + 2] * .15) / 255) ** 2.2; n++; } mean[i] = m / n; } p.close(); });
  const t = new THREE.DataArrayTexture(d, S, S, FILES.length); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null as never; }; return t;
}
let once: Promise<void> | undefined;
export const loadLand = () => once ??= (async () => {
  const flat = async (f: string, srgb: boolean) => { const t = await new THREE.TextureLoader().loadAsync(`./env/${f}.webp`); t.flipY = false; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const [a, b, c, d, list, glb] = await Promise.all([stack('', true), stack('-n', false), flat('flora', true), flat('flora-l', false), fetch('./env/flora.json').then((r) => r.json()) as Promise<Plant[]>, new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('./env/scenery.glb')]); colours = a; reliefs = b; leaves = c; leafLight = d;
  for (const p of list) (plants[p.g] ??= []).push(p); glb.scene.updateMatrixWorld(true);
  glb.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; let n = o as THREE.Object3D; while (n && !n.name.match(/_\d\d.*\d$|statue/)) n = n.parent!; const k = (n?.name ?? m.name).replace(/#?\d+(_\d+)?$/, '').replace(/[#_]+$/, ''); (pieces[k] ??= []).push({ geo: m.geometry, mat: m.material as THREE.MeshStandardMaterial, fix: m.matrixWorld.clone(), box: new THREE.Box3().setFromObject(m) }); });
})();
/** The sky as light, for reflections on water, metal and wet stone. */
export function skyLight(gl: THREE.WebGLRenderer, t: Theme) {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { sun: { value: SUN }, a: { value: new THREE.Color(t.sky) }, b: { value: new THREE.Color(t.haze) }, c: { value: new THREE.Color(t.floor) }, q: { value: new THREE.Color(t.sun) } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }', fragmentShader: 'varying vec3 d; uniform vec3 sun, a, b, c, q; void main(){ vec3 n = normalize(d); float s = max(dot(n, sun), 0.); vec3 o = n.y > 0. ? mix(b*1.5, a*.8, pow(n.y, .5)) : mix(b*.7, c*.35, pow(-n.y, .4)); o += q*(pow(s, 6.)*.6 + pow(s, 60.)*6.); gl_FragColor = vec4(o, 1.); }' }); s.add(new THREE.Mesh(g, m)); const p = new THREE.PMREMGenerator(gl), r = p.fromScene(s, .02); p.dispose(); g.dispose(); m.dispose(); return r;
}
