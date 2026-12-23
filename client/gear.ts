// What Forbidden Lore grows on a body, a building or a Gate. Shaped by hand from simple solids, in heights of the creature,
// around the place where the joint stands at rest. Also Gate posts and barricades.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FACTIONS, type Faction } from '../src/sim/data';
import { Kit } from './builds';
import { fogged } from './ground';

/** Scanned stone, bark or planks wrapped round a shape from three sides, tinted by its own colours. */
const skins = new Map<string, THREE.Material>();
const load = (f: string, srgb: boolean) => { const t = new THREE.TextureLoader().load(`./env/${f}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const clad = (scan: string, size: number, gain: number) => { let m = skins.get(scan); if (!m) { const map = { value: load(scan, true) }, rel = { value: load(scan + '-n', false) }; m = fogged(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: 0, flatShading: true }), (s) => {
  Object.assign(s.uniforms, { scan: map, relief: rel }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D scan, relief; vec3 wN, wB; vec2 cx, cy, cz;')
    .replace('#include <color_fragment>', `#include <color_fragment>\n { wN = normalize(cross(dFdx(vAt), dFdy(vAt))); wB = pow(abs(wN), vec3(6.)); wB /= wB.x + wB.y + wB.z; cx = vAt.zy/${size.toFixed(2)}; cy = vAt.xz/${size.toFixed(2)}; cz = vAt.xy/${size.toFixed(2)}; vec3 c = texture2D(scan, cx).rgb*wB.x + texture2D(scan, cy).rgb*wB.y + texture2D(scan, cz).rgb*wB.z; diffuseColor.rgb *= c*${gain.toFixed(2)}; diffuseColor.rgb *= .55 + .45*smoothstep(-.2, 1.6, vAt.y); }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n { vec2 a = texture2D(relief, cx).rg*2. - 1., b = texture2D(relief, cy).rg*2. - 1., c = texture2D(relief, cz).rg*2. - 1.; vec3 n = wN + (vec3(0., a.y, a.x)*wB.x + vec3(b.x, 0., b.y)*wB.y + vec3(c.x, c.y, 0.)*wB.z)*.9; normal = normalize((viewMatrix*vec4(n, 0.)).xyz); }`); }, 'clad' + scan); skins.set(scan, m); } return m; };
/** Horn, coral, bone and gilt on a body: grained along the piece itself, so nothing slides when it moves. */
const grown = fogged(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .58, metalness: .08 }), (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOwn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOwn;').replace('#include <color_fragment>', '#include <color_fragment>\n { float a = texture2D(grain, vOwn.xy*3.1 + vOwn.zz*1.7).r, b = texture2D(grain, vOwn.zy*9. + vOwn.xx*4.).g; diffuseColor.rgb *= .5 + .75*a + .35*b; diffuseColor.rgb *= vec3(1.08, 1., .88); }'); }, 'grown');
/** Fetch the surfaces a match will need before anything is raised. */
export const quarry = (fs: Faction[]) => { for (const f of fs) STONE[f](); };
/** Embers and lamps: hot where they face you, deep in colour at the edge, never a flat disc. */
const lit = new Map<string, THREE.Material>();
const lamp = (color: string) => { let m = lit.get(color); if (!m) { m = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(color) } }, vertexShader: 'varying vec3 n, v, p; void main(){ vec4 q = modelViewMatrix*vec4(position, 1.); n = normalize(normalMatrix*normal); v = -normalize(q.xyz); p = position; gl_Position = projectionMatrix*q; }', fragmentShader: 'varying vec3 n, v, p; uniform vec3 c; void main(){ float f = abs(dot(normalize(n), v)), k = .5 + .5*sin(p.x*23. + p.y*31. + p.z*19.); gl_FragColor = vec4(c*c*.35 + c*pow(f, 2.)*(.9 + .5*k) + vec3(.8)*pow(f, 9.)*(.35 + .4*k), 1.);\n#include <colorspace_fragment>\n }' }); lit.set(color, m); } return m; };
const STONE = { GC: () => clad('coral_stone_wall', 2.6, 3.4), CC: () => clad('large_sandstone_blocks_01', 3.4, 2.7), BG: () => clad('bark_brown_02', 1.7, 3.6), YS: () => clad('large_sandstone_blocks_01', 3.4, 2.7) };

type Part = [bone: string, make: (k: Kit) => void];
const { sin, cos, PI } = Math, H = PI / 2;
const COL = { GC: ['#3f5f52', '#8fae98', '#1f3a34'], CC: ['#4a5078', '#b08a42', '#23273f'], BG: ['#6b5247', '#cbbd9e', '#7a2a20'], YS: ['#7d6a35', '#d9cda8', '#4a3a16'] }, HUE = (f: Faction) => FACTIONS[f].color;
/** A row of fins or thorns standing off the back. */
const fins = (k: Kit, n: number, y0: number, y1: number, z: number, len: number, col: string, lit: string) => { for (let i = 0; i < n; i++) { const q = n > 1 ? i / (n - 1) : 0, y = y0 + (y1 - y0) * q, l = len * (.65 + .5 * sin(q * PI)); k.limb([[0, y, z], [0, y + l * .35, z - l * .6], [0, y + l * .95, z - l]], l * .15, l * .02, col).ball(l * .1, lit, 0, y + l * .97, z - l * 1.02, undefined, true); } };
/** Horns that sweep out from the head. */
const horns = (k: Kit, x: number, y: number, s: number, col: string) => { for (const q of [-1, 1]) k.limb([[q * x, y, 0], [q * (x + s * .5), y + s * .3, -s * .1], [q * (x + s * .75), y + s * .75, s * .05], [q * (x + s * .45), y + s * 1.15, s * .25]], s * .13, s * .02, col); };
const eyes = (k: Kit, list: [number, number, number, number][], shell: string, lit: string) => { for (const [x, y, z, r] of list) k.ball(r * 1.3, shell, x, y, z, [1, .8, .7]).ball(r, lit, x, y, z + r * .55, [1, .7, .7], true); };
const face = (k: Kit, r: number, x: number, y: number, z: number, lit: string) => { k.ball(r, '#d9d2bd', x, y, z, [.75, 1, .3]); for (const q of [-1, 1]) k.ball(r * .2, lit, x + q * r * .3, y + r * .12, z + r * .26, [1, .5, .5], true); k.ball(r * .17, '#181208', x, y - r * .45, z + r * .22, [1.5, .8, .5]); };
/** By upgrade: what it puts on whichever creature wears it. */
const WORN: Record<string, Part[]> = {
  gLeap: [['Spine02', (k) => fins(k, 4, -.06, .12, -.07, .17, COL.GC[1], HUE('GC'))], ['L_Forearm', (k) => { k.limb([[.02, 0, 0], [.08, .05, -.05], [.11, .12, -.1]], .02, .004, COL.GC[1]); }], ['R_Forearm', (k) => { k.limb([[-.02, 0, 0], [-.08, .05, -.05], [-.11, .12, -.1]], .02, .004, COL.GC[1]); }]],
  gDrown: [['Head', (k) => { k.limb([[0, .1, .03], [0, .27, .08], [0, .3, .2], [0, .22, .27]], .013, .006, COL.GC[2]).ball(.036, HUE('GC'), 0, .2, .275, undefined, true); }]],
  gSplit: [['Spine02', (k) => eyes(k, [[.13, .02, .14, .045], [-.15, .08, .1, .055], [.03, .14, .13, .035]], COL.GC[2], HUE('GC'))], ['Hip', (k) => eyes(k, [[.2, .1, .2, .05], [-.18, .02, .24, .04]], COL.GC[2], HUE('GC'))]],
  gSlime: [['Hip', (k) => { k.round(9, .3, (x, z, _a, i) => { const h = .05 + .035 * (i % 3); k.ball(h, HUE('GC'), x, -.02 + h * .5, z, [1, .8, 1], true); }); }]],
  gReform: [['Head', (k) => { k.round(7, .062, (x, z, _a, i) => k.limb([[x, .07, z - .02], [x * 1.5, .13 + .02 * (i % 2), z * 1.5 - .02], [x * 1.35, .2 + .035 * (i % 2), z * 1.35 - .03]], .014, .003, COL.GC[1])); k.ring(.066, .008, HUE('GC'), 0, .075, -.02, [H, 0, 0], 6.283, true); }]],
  cDrop: [['L_Hand', (k) => { for (const q of [-1, 0, 1]) k.limb([[q * .025, -.02, 0], [q * .04, -.1, .03], [q * .035, -.15, .1]], .013, .002, COL.CC[1]); }], ['R_Hand', (k) => { for (const q of [-1, 0, 1]) k.limb([[q * .025, -.02, 0], [q * .04, -.1, .03], [q * .035, -.15, .1]], .013, .002, COL.CC[1]); }]],
  cPull: [['Spine02', (k) => { k.ring(.3, .017, COL.CC[1], 0, 0, 0, [H * .85, 0, 0]).ring(.23, .008, HUE('CC'), 0, .07, 0, [H * 1.1, .2, 0], 6.283, true); }]],
  cTwin: [['Spine01', (k) => eyes(k, [[.2, .06, .16, .05], [-.2, .04, .16, .05], [0, .2, .2, .06], [.1, -.08, .22, .035], [-.1, -.1, .22, .035]], COL.CC[2], HUE('CC'))]],
  cVeil: [['Head', (k) => { for (const q of [-1, 0, 1]) k.limb([[q * .03, .03, -.02], [q * .07, .11, -.07], [q * .08, .17, -.17]], .014, .002, COL.CC[1]); k.ball(.02, HUE('CC'), 0, .055, .05, [1.3, .7, .6], true); }]],
  cMasks: [['Spine01', (k) => { [0, 1, 2, 3].forEach((i) => { const a = .9 + i * 1.45; face(k, .062, cos(a) * .3, .05 + .09 * (i % 2), -sin(a) * .24 - .03, HUE('CC')); }); }]],
  bBrood: [['Head', (k) => horns(k, .05, .07, .17, COL.BG[1])]],
  bHold: [['Spine02', (k) => { k.round(9, .17, (x, z, _a, i) => k.limb([[x * .7, .02, z * .7], [x * 1.4, .1, z * 1.4], [x * 1.6, .2 + .05 * (i % 3), z * 1.6]], .02, .003, COL.BG[0])); }]],
  bMilk: [['Hip', (k) => { k.round(6, .19, (x, z, _a, i) => k.ball(.05 + .013 * (i % 2), '#ffd9c0', x, -.02 - .03 * (i % 2), z, [.85, 1.2, .85], true)); }]],
  bSpore: [['Waist', (k) => { for (const [x, y, z, s] of [[0, .16, -.12, 1], [.09, .1, -.12, .7], [-.1, .12, -.1, .8], [.04, .2, -.04, .55]]) k.cyl(.016 * s, .013 * s, .1 * s, COL.BG[1], x, y - .1 * s, z, 6).ball(.065 * s, COL.BG[2], x, y, z, [1, .5, 1]).ball(.05 * s, HUE('BG'), x, y - .014 * s, z, [1, .35, 1], true); }]],
  bReborn: [['Spine02', (k) => { horns(k, .13, .1, .17, COL.BG[1]); k.round(5, .24, (x, z) => k.ball(.045, HUE('BG'), x, .02, z, [.9, 1.2, .9], true)); }]],
  yClutch: [['Spine02', (k) => { k.ring(.12, .014, COL.YS[0], 0, .02, 0, [H * .9, 0, 0]); for (let i = 0; i < 6; i++) k.ring(.022, .006, COL.YS[1], .03 - .005 * i, -.02 - i * .035, .12, [0, i % 2 ? H : 0, 0]); }], ['L_Hand', (k) => k.ball(.03, HUE('YS'), 0, -.03, 0, undefined, true)], ['R_Hand', (k) => k.ball(.03, HUE('YS'), 0, -.03, 0, undefined, true)]],
  yStones: [['L_Foot', (k) => k.box(.09, .1, .09, '#8d8674', 0, -.12, 0, [.2, .4, .1])], ['R_Foot', (k) => k.box(.09, .1, .09, '#8d8674', 0, -.12, 0, [-.1, .2, .2])]],
  yShriek: [['Head', (k) => face(k, .085, 0, .05, .1, HUE('YS'))]],
  yWhole: [['Head', (k) => { k.ring(.15, .01, HUE('YS'), 0, .1, -.06, [0, 0, 0], 6.283, true); k.round(9, .15, (x, y) => k.put(new THREE.ConeGeometry(.013, .07, 4), COL.YS[1], [x * 1.22, .1 + y * 1.22, -.06], [0, 0, Math.atan2(y, x) - H])); }]],
  ySign: [['Head', (k) => { for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5, p = (r: number, b: number): [number, number, number] => [cos(a + b) * r, .27 + sin(a + b) * r, -.03]; k.limb([p(.01, 0), p(.06, .2), p(.105, .75), p(.09, 1.4)], .014, .004, HUE('YS'), true); } k.ring(.135, .006, COL.YS[1], 0, .27, -.03, [0, 0, 0]); }]],
};
export const wears = (art: string) => !!WORN[art];
/** Rounds off the facets, but keeps real corners. */
const round = (g: THREE.BufferGeometry) => { const p = g.attributes.position, n = g.attributes.normal, at = new Map<string, number[]>(), out = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`; (at.get(k) ?? at.set(k, []).get(k)!).push(i); } for (const l of at.values()) for (const i of l) { let x = 0, y = 0, z = 0; for (const j of l) if (n.getX(i) * n.getX(j) + n.getY(i) * n.getY(j) + n.getZ(i) * n.getZ(j) > .3) { x += n.getX(j); y += n.getY(j); z += n.getZ(j); } const d = Math.hypot(x, y, z) || 1; out.set([x / d, y / d, z / d], i * 3); } g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g; };
const made = new Map<string, THREE.Group>();
const build = (key: string, color: string, f: (k: Kit) => void, skin: THREE.Material = grown): THREE.Group => { let g = made.get(key); if (!g) { const k = new Kit(); f(k); g = new THREE.Group(); if (k.matte.length) { const m = new THREE.Mesh(skin === grown ? round(mergeGeometries(k.matte)) : mergeGeometries(k.matte), skin); m.castShadow = m.receiveShadow = true; g.add(m); } if (k.glow.length) g.add(new THREE.Mesh(round(mergeGeometries(k.glow)), lamp(color))); g.traverse((o) => { o.raycast = () => {}; }); made.set(key, g); } return g.clone() as THREE.Group; };
/** The pieces of one upgrade, each for the joint it hangs from. */
export const gear = (art: string, f: Faction): [string, THREE.Object3D][] => WORN[art].map(([bone, m]) => [bone, build(`${art}|${bone}`, HUE(f), m)]);

/** What grows round a building or a Gate that carries Lore: r metres out from its middle. */
export const growth = (f: Faction, r: number): THREE.Group => build(`grow|${f}|${r}`, HUE(f), (k) => {
  const c = COL[f], s = .75 + r * .16; k.round(6, r, (x, z, a, i) => { const ix = cos(a), iz = sin(a), h = s * (1.5 + .5 * (i % 3) * .6);
    if (f === 'GC') k.limb([[x, -.2, z], [x + ix * .5 * s, h * .5, z + iz * .5 * s], [x + ix * .1, h, z + iz * .1], [x - ix * .35 * s, h * .92, z - iz * .35 * s]], .22 * s, .05, c[0]).ball(.13 * s, HUE(f), x - ix * .4 * s, h * .86, z - iz * .4 * s, undefined, true);
    if (f === 'CC') k.taper(.5 * s, h, .5 * s, .4, c[0], x, 0, z, [iz * .16, -a, -ix * .16]).box(.4 * s, .1, .4 * s, c[1], x, h * .55, z, [0, -a, 0]).put(new THREE.OctahedronGeometry(.18 * s), HUE(f), [x * 1.02, h + .3 * s, z * 1.02], [0, a, 0], true);
    if (f === 'BG') { k.limb([[x, -.2, z], [x + ix * .45 * s, h * .45, z + iz * .45 * s], [x - ix * .1 * s, h, z - iz * .1 * s]], .2 * s, .02, c[0]); for (const q of [.3, .55, .8]) k.limb([[x + ix * .3 * s * (1 - q), h * q, z + iz * .3 * s * (1 - q)], [x + ix * .7 * s, h * q + .25, z + iz * .7 * s]], .06 * s, .01, c[1]); k.ball(.11 * s, HUE(f), x + ix * .32 * s, h * .3, z + iz * .32 * s, [1, 1.3, 1], true); }
    if (f === 'YS') k.cyl(.3 * s, .24 * s, h * .7, c[1], x, 0, z, 7).cyl(.1 * s, .09 * s, h * .3, '#efe6cc', x, h * .7, z, 6).cyl(.09 * s, .01, .3 * s, HUE(f), x, h * 1.01, z, 5, undefined, true);
  }, .4); }, STONE[f]());

/** The walls round a Gate post. Four arcs, open where the roads run. Level 2 is taller, with a tower on each arc. */
export const post = (f: Faction, lv: number): THREE.Group => build(`post|${f}|${lv}`, HUE(f), (k) => {
  const c = COL[f], R = 6.6, stone = f === 'YS' ? '#b3a88f' : f === 'CC' ? '#5c6488' : f === 'BG' ? '#85695a' : '#3d5249';
  for (let q = 0; q < 4; q++) for (let i = -3; i <= 3; i++) { const a = PI / 4 + q * H + i * .135, x = cos(a) * R, z = sin(a) * R, h = (lv > 1 ? 2.3 : 1.25) * (1 - .07 * Math.abs(i)) + .16 * k.rnd();
    if (f === 'BG') { k.limb([[x, -.3, z], [x * 1.03, h * .6, z * 1.03], [x * (.98 + .05 * (i % 2)), h * 1.35, z * (.98 + .05 * (i % 2))]], .34, .06, i % 2 ? stone : c[0]); if (i < 3) k.box(.95, .16, .16, c[0], cos(a + .067) * R, h * .55, sin(a + .067) * R, [0, -a + H, .1]); }
    else { k.taper(.96, h, .72, .9, i % 2 ? stone : c[0], x, 0, z, [0, -a + H, 0]); if (f === 'GC') k.taper(.3, .6, .3, .1, c[1], x, h - .05, z, [0, a, 0]); if (f === 'CC') k.box(1, .1, .76, c[1], x, h - .16, z, [0, -a + H, 0]); if (f === 'YS' && i % 2) k.cyl(.05, .05, 1, c[0], x, h, z, 5).box(.4, .55, .05, '#b98a1c', x, h + .4, z, [0, -a + H, 0]); } if (Math.abs(i) === 3) k.ball(.17, HUE(f), x, h + .32, z, [1, 1.35, 1], true);
  }
  if (lv > 1) for (let q = 0; q < 4; q++) { const a = PI / 4 + q * H, x = cos(a) * (R + .3), z = sin(a) * (R + .3); if (f === 'BG') { for (let j = 0; j < 5; j++) { const b = j * 1.257 + q, u = cos(b), w = sin(b); k.limb([[x + u * 1.3, -.3, z + w * 1.3], [x + u * .55, .9, z + w * .55], [x + cos(b + 1) * .45, 2.4, z + sin(b + 1) * .45], [x + cos(b + 1.9) * .5, 4.3, z + sin(b + 1.9) * .5]], .5, .2, j % 2 ? stone : c[0]); } } else k.taper(2.1, .7, 2.1, .88, c[0], x, 0, z, [0, -a, 0]).taper(1.65, 3.4, 1.65, .78, stone, x, .6, z, [0, -a, 0]).box(1.5, .2, 1.5, c[0], x, 2.5, z, [0, -a, 0]).taper(1.35, .45, 1.35, 1.25, c[0], x, 3.95, z, [0, -a, 0]);
    if (f === 'GC') k.round(4, .6, (u, w) => k.limb([[x + u, 4.4, z + w], [x + u * 1.4, 5.1, z + w * 1.4], [x + u * .5, 5.6, z + w * .5]], .16, .04, c[1])); if (f === 'CC') k.cyl(.62, .03, 1.5, c[1], x, 4.5, z, 4); if (f === 'BG') { k.ball(.5, c[1], x, 4.95, z, [.8, .95, .8]); for (const s of [-1, 1]) k.limb([[x + s * .3, 5.1, z], [x + s * .9, 5.6, z], [x + s * .7, 6.1, z + .2]], .14, .03, c[1]); } if (f === 'YS') k.box(1.4, .2, 1.4, '#b98a1c', x, 4.5, z, [0, -a, 0]).cyl(.05, .05, 1.8, c[0], x, 4.6, z, 5).box(.75, 1, .06, '#d29a1e', x + .4, 5.2, z);
    k.ball(.3, HUE(f), cos(a) * (R - .62), 3.3, sin(a) * (R - .62), [1, 1.4, 1], true); }
}, STONE[f]());

/** A barricade: piled timber, carts and barrels across a gap, w by d metres. */
export const barricade = (w: number, d: number): THREE.Group => build(`wall|${w}|${d}`, '#ff9a3a', (k) => {
  const long = Math.max(w, d), deep = Math.min(w, d), turn = w >= d, wood = ['#6b5a48', '#544638', '#7a6a56', '#463c32'], P = (u: number, y: number, v: number): [number, number, number] => (turn ? [u, y, v] : [v, y, u]), n = Math.max(3, Math.round(long / .85));
  for (let i = 0; i < n; i++) { const u = (i + .5) / n * long - long / 2, h = 2 + k.rnd() * 1.1, [x, , z] = P(u, 0, (k.rnd() - .5) * deep * .3); k.taper(.42, h, .42, .7, wood[i % 4], x, -.1, z, [(k.rnd() - .5) * .3, k.rnd(), (k.rnd() - .5) * .3]).cyl(.2, .02, .5, wood[i % 4], x, h - .15, z, 5); }
  for (let i = 0; i < n; i++) { const u = (k.rnd() - .5) * long * .8, y = .35 + k.rnd() * 1.5, [x, , z] = P(u, 0, (k.rnd() - .5) * deep * .7), L = 1.6 + k.rnd() * 1.4; k.put(new THREE.BoxGeometry(turn ? L : .14, .3, turn ? .14 : L), wood[(i + 1) % 4], [x, y, z], turn ? [0, (k.rnd() - .5) * .5, (k.rnd() - .5) * .7] : [(k.rnd() - .5) * .7, (k.rnd() - .5) * .5, 0]); }
  for (let i = 0; i < n; i++) { const [x, , z] = P((k.rnd() - .5) * long * .9, 0, (i % 2 ? 1 : -1) * deep * (.3 + k.rnd() * .2)); if (i % 3) k.box(.8, .75, .8, wood[i % 4], x, 0, z, [0, k.rnd() * 3, 0]); else k.cyl(.36, .36, .95, wood[2], x, 0, z, 9).ring(.38, .035, '#2c2a28', x, .3, z).ring(.38, .035, '#2c2a28', x, .68, z); }
  for (const q of [-1, 1]) { const [x, , z] = P(q * long * .32, 0, deep * .42); for (const s of [-1, 1]) { const [a, , b] = P(s * .5, 0, 0); k.limb([[x - a, 0, z - b], [x + a * 1.2, 1.7, z + b * 1.2]], .1, .05, wood[3]); } }
}, clad('weathered_brown_planks', 1.9, 3.6));
