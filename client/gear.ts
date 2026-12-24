// What a secret grows on a body, a building or a Gate.
// All sculpted and painted by tools/sculpt (WALL.py and GEAR.py); this file only loads the pieces and puts them in place.
import * as THREE from 'three';
import { blobs, loader } from './gltf';
import type { Faction } from '../src/sim/data';
import { fogged } from './ground';

/** By upgrade: the joints it hangs something on. R_ joints wear the L_ piece mirrored. */
const WORN: Record<string, string[]> = {
  Regenerate: ['gSlime:Hip'], Shriek: ['yShriek:Head'],
  gLeap: ['Spine02', 'L_Forearm', 'R_Forearm'], gDrown: ['Head'], gSplit: ['Spine02', 'Hip'], gReform: ['Head'],
  cDrop: ['L_Hand', 'R_Hand'], cPull: ['Spine02', 'cTwin:Spine01'], cVeil: ['Head'], cMasks: ['Spine01'],
  bBrood: ['Head'], bHold: ['Spine02', 'bMilk:Hip'], bSpore: ['Waist'], bReborn: ['Spine02'],
  yClutch: ['Spine02', 'L_Hand', 'R_Hand'], yStones: ['L_Foot', 'R_Foot'], yWhole: ['Head'], ySign: ['Head'],
};
export const wears = (art: string, on: string) => !!WORN[art] && !(art === 'Regenerate' && on !== 'Shoggoth');

interface Piece { geo: THREE.BufferGeometry; mat: THREE.Material; fit: THREE.Matrix4 }
const kits = new Map<string, Map<string, Piece>>(), plain = (n: string) => n.replace(/[^a-zA-Z0-9]/g, '');
const kit = async (n: string, glow: number) => {
  if (kits.has(n)) return; await blobs; const got = new Map<string, Piece>(), g = (await loader.loadAsync(`./models/pieces/${n}.glb`)).scene; g.updateMatrixWorld(true); let mat: THREE.MeshStandardMaterial | undefined;
  g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; if (!mat) { const c = m.material as THREE.MeshStandardMaterial; c.emissiveIntensity = glow; for (const t of [c.map, c.normalMap]) if (t) t.anisotropy = 4; mat = n.startsWith('GEAR') ? c : fogged(c); /* A body is only drawn where it is seen, so what it wears needs no fog. */ } got.set(plain(m.name || m.parent!.name), { geo: m.geometry, mat, fit: m.matrixWorld.clone() }); }); kits.set(n, got);
};
/** Fetch every piece a match can need before anything is raised. */
export const quarry = (fs: Faction[]) => Promise.all([...new Set(fs)].flatMap((f) => [kit(`WALL-${f}`, 1.7), kit(`GEAR-${f}`, 1.5)]).concat(kit('WALL-ROAD', 1)));
/** A curved wall at the side of a Gate: low, or the tall one that guards the Gate you began with. */
export const rampart = (f: Faction, tall: boolean): THREE.Group => many(`WALL-${f}`, tall ? 'post2' : 'post1', [place(1.75, 4.1, .6)]);
/** Barricades on the banks, left and right of where a bridge begins. */
export const barricades = (bridges: { x: number; y: number; ux: number; uy: number; len: number; wide: number }[], dry: (x: number, y: number) => boolean): THREE.Group => many('WALL-ROAD', 'fence', bridges.flatMap((b) => [1, -1].flatMap((e) => [1, -1].flatMap((s) => { const x = b.x + b.ux * e * (b.len / 2 + 1.5) - b.uy * s * (b.wide / 2 + 2.4), y = b.y + b.uy * e * (b.len / 2 + 1.5) + b.ux * s * (b.wide / 2 + 2.4); return dry(x, y) ? [new THREE.Matrix4().compose(new THREE.Vector3(x, 0, y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(b.ux * e, b.uy * e)), new THREE.Vector3(.5, .5, .5))] : []; }))));
const find = (n: string, k: string) => kits.get(n)?.get(plain(k));
/** The same piece standing in several places, drawn in one go. */
const many = (n: string, k: string, at: THREE.Matrix4[]) => { const p = find(n, k), g = new THREE.Group(); if (!p) return g; const m = new THREE.InstancedMesh(p.geo, p.mat, at.length); at.forEach((x, i) => m.setMatrixAt(i, x.clone().multiply(p.fit))); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); m.raycast = () => {}; g.add(m); return g; };
/** r metres out from the middle at an angle, facing outwards. */
const place = (a: number, r: number, k = 1, turn = 0) => new THREE.Matrix4().compose(new THREE.Vector3(Math.sin(a) * r, 0, Math.cos(a) * r), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a + turn), new THREE.Vector3(k, k, k));

/** The pieces of one upgrade, each for the joint it hangs from, in heights of the creature. */
export const gear = (art: string, f: Faction): [string, THREE.Object3D][] => WORN[art].flatMap((spot): [string, THREE.Object3D][] => {
  const [bone, from] = spot.split(':').reverse(), p = find(`GEAR-${f}`, `${from ?? art}-${bone.replace(/^R_/, 'L_')}`); if (!p) return []; const m = new THREE.Mesh(p.geo, p.mat), g = new THREE.Group(); m.matrixAutoUpdate = false; m.matrix.copy(p.fit); if (bone.startsWith('R_')) m.matrix.premultiply(new THREE.Matrix4().makeScale(-1, 1, 1)); m.castShadow = m.receiveShadow = true; m.raycast = () => {}; g.add(m); return [[bone, g]];
});

/** What grows round a building that carries Lore, r metres out from its middle. */
export const growth = (f: Faction, r: number): THREE.Group => many(`WALL-${f}`, 'grow', Array.from({ length: 6 }, (_, i) => place(Math.PI / 6 + i * Math.PI / 3, r, (.5 + r * .19) * (1.5 + .42 * (i % 3)), (i % 2 ? .35 : -.3))));
/** The same at the sides of a Gate, clear of the way through. */
export const flank = (f: Faction): THREE.Group => many(`WALL-${f}`, 'grow', [1.12, 1.95, -1.3, -2.1].map((a, i) => place(a, 3.45, [2.3, 1.5, 1.7, 2.2][i], i % 2 ? .3 : -.2)));
