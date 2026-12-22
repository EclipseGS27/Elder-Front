// The land, the water, the corruption that spreads over it, and the dark that hides what nobody can see.
import * as THREE from 'three';
import { FACTIONS } from '../src/sim/data';
import { S2, type Sim } from '../src/sim/sim';
import { SCENERY, matte } from './builds';
import { noise } from './vfx';

/** Shared by everything the dark can cover. */
const U = { vis: { value: null as THREE.Texture | null }, size: { value: new THREE.Vector2(1, 1) }, stain: { value: null as THREE.Texture | null }, land: { value: null as THREE.Texture | null }, grain: { value: null as THREE.Texture | null }, now: { value: 0 } };
export function fogged<T extends THREE.Material>(m: T, extra?: (s: THREE.WebGLProgramParametersWithUniforms) => void, key = ''): T {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 at_ = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        at_ = instanceMatrix*at_;
      #endif
      vAt = (modelMatrix*at_).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform sampler2D vis; uniform vec2 size;').replace('#include <opaque_fragment>', `vec2 vu = vAt.xz/size; float seen = texture2D(vis, clamp(vu, .002, .998)).r; if (vu.x < 0. || vu.y < 0. || vu.x > 1. || vu.y > 1.) seen *= .5;
      outgoingLight = mix(vec3(dot(outgoingLight, vec3(.33)))*vec3(.55, .62, .8), outgoingLight, smoothstep(.3, .9, seen))*(.05 + .95*seen);
      #include <opaque_fragment>`); extra?.(s);
  }; m.customProgramCacheKey = () => `fog${key}`; return m;
}
const tex = (d: Uint8Array, w: number, h: number, f: THREE.PixelFormat = THREE.RGBAFormat) => { const t = new THREE.DataTexture(d, w, h, f); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };

export class Ground {
  group = new THREE.Group(); private visData: Uint8Array; private visNow: Float32Array; private stainNow: Float32Array; private stainData: Uint8Array; private visTex: THREE.DataTexture; private stainTex: THREE.DataTexture; private cols: THREE.Color[]; private landSum = 0; private bones: THREE.InstancedMesh; private landData: Uint8Array; private landTex: THREE.DataTexture; private mesh!: THREE.Mesh;
  constructor(private s: Sim, private team: number) {
    const { w, h } = s.map, n = s.gw * s.gh; this.visData = new Uint8Array(n); this.visNow = new Float32Array(n); this.stainNow = new Float32Array(n * 4); this.stainData = new Uint8Array(n * 4); this.visTex = tex(this.visData, s.gw, s.gh, THREE.RedFormat); this.stainTex = tex(this.stainData, s.gw, s.gh); this.landData = new Uint8Array(w * h); this.landTex = tex(this.landData, w, h, THREE.RedFormat); this.readLand();
    this.cols = s.players.map((p) => new THREE.Color(FACTIONS[p.f].color)); U.vis.value = this.visTex; U.stain.value = this.stainTex; U.land.value = this.landTex; U.size.value.set(w, h); const g = noise(); U.grain.value = g;
    this.shape(); this.water(); this.scenery(); this.bones = new THREE.InstancedMesh(SCENERY.bone(), matte, 400); this.bones.count = 0; this.bones.frustumCulled = false; this.group.add(this.bones); this.tick(1, true);
  }
  private readLand() { const l = this.s.land; let sum = 0; for (let i = 0; i < l.length; i++) { this.landData[i] = l[i] === 1 ? 255 : 0; sum += l[i] * (i % 97 + 1); } this.landSum = sum; this.landTex.needsUpdate = true; }
  private height(x: number, y: number) {
    const { w, h } = this.s.map, l = this.s.land; let sum = 0, rock = 0, n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = Math.max(0, Math.min(w - 1, Math.floor(x) + i)), b = Math.max(0, Math.min(h - 1, Math.floor(y) + j)), v = l[b * w + a]; n++; if (v === 1) sum++; else if (v === 2) rock++; }
    const wob = Math.sin(x * .9 + y * 1.7) * .5 + Math.sin(x * 2.3 - y * 1.1) * .3 + Math.sin(x * .31 + y * .23) * .7, out = Math.max(0, -x, -y, x - w, y - h); return -1.5 * sum / n + rock / n * (3 + wob * 1.1 + Math.min(9, out * .5)) + .05 * wob;
  }
  private shape() {
    const { w, h } = this.s.map, P = 34, W = w + P * 2, H = h + P * 2, g = new THREE.PlaneGeometry(W, H, W, H); g.rotateX(-Math.PI / 2); g.translate(w / 2, 0, h / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, this.height(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    const m = fogged(new THREE.MeshStandardMaterial({ color: '#fff', roughness: .95 }), (s) => {
      s.fragmentShader = s.fragmentShader.replace('uniform vec2 size;', 'uniform vec2 size; uniform sampler2D stain, land, grain; uniform float now;').replace('#include <color_fragment>', `vec2 q = vAt.xz; vec4 n1 = texture2D(grain, q*.021), n2 = texture2D(grain, q*.11 + .3), n3 = texture2D(grain, q*.43); float wetness = texture2D(land, q/size).r, rock = smoothstep(.35, 1.2, vAt.y);
          vec3 peat = mix(vec3(.085, .078, .066), vec3(.125, .128, .09), smoothstep(.35, .65, n1.r + .25*(n2.r - .5))), clay = vec3(.15, .128, .1); vec3 c = mix(peat, clay, smoothstep(.55, .75, n2.r)*.6);
          c = mix(c, vec3(.17, .165, .16)*(.6 + .8*n2.b), smoothstep(.62, .8, n1.b)*.5); c = mix(c, vec3(.1, .092, .078), smoothstep(.05, .5, wetness)); c = mix(c, vec3(.13, .135, .145)*(.55 + .9*n2.g), rock); vec4 n4 = texture2D(grain, q*.9 + .17); float peb = smoothstep(.28, .12, n4.g)*smoothstep(.45, .7, n2.b + .3*n1.r); c *= (.55 + .9*n3.r)*(.8 + .4*n4.a); c += vec3(.05, .048, .042)*peb; c *= .8 + .5*smoothstep(.3, .7, n1.g);
          vec4 st = texture2D(stain, q/size); float k = smoothstep(.12, .6, st.a + .3*(n2.r - .5)); vec3 sc = st.rgb/max(st.a, .02); float vein = smoothstep(.09, .0, abs(n2.r + .35*n1.g - .62))*(.6 + .4*sin(now*1.3 + n1.r*20.));
          c = mix(c, c*.5 + sc*.02, k); diffuseColor.rgb = c;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float rim = smoothstep(.1, .3, st.a)*smoothstep(.62, .34, st.a); totalEmissiveRadiance += sc*(vein*.05*k + rim*.075*(.6 + .4*n2.r))*(1. - rock);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 b = vec3(texture2D(grain, q*.43 + vec2(.004, 0.)).r - n3.r, 0., texture2D(grain, q*.43 + vec2(0., .004)).r - n3.r)*5. + vec3(texture2D(grain, q*.11 + .3 + vec2(.004, 0.)).r - n2.r, 0., texture2D(grain, q*.11 + .3 + vec2(0., .004)).r - n2.r)*3.; normal = normalize(normal - (viewMatrix*vec4(b, 0.)).xyz); }`);
    }, 'ground');
    this.mesh = new THREE.Mesh(g, m); this.mesh.receiveShadow = true; this.group.add(this.mesh);
  }
  private water() {
    const { w, h } = this.s.map, g = new THREE.PlaneGeometry(w, h); g.rotateX(-Math.PI / 2); g.translate(w / 2, -.42, h / 2);
    const m = new THREE.ShaderMaterial({ transparent: true, uniforms: { ...U }, vertexShader: 'varying vec3 at; void main(){ at = (modelMatrix*vec4(position, 1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(at, 1.); }', fragmentShader: `varying vec3 at; uniform sampler2D vis, land, grain, stain; uniform vec2 size; uniform float now;
      void main(){ vec2 q = at.xz; float d = texture2D(land, q/size).r; if (d < .04) discard; float seen = texture2D(vis, q/size).r;
        float a = texture2D(grain, q*.045 + vec2(now*.011, now*.007)).r, b = texture2D(grain, q*.06 - vec2(now*.009, -now*.012)).r, e = .006; vec2 g = vec2(texture2D(grain, q*.045 + vec2(now*.011 + e, now*.007)).r - a + texture2D(grain, q*.06 - vec2(now*.009 - e, -now*.012)).r - b, texture2D(grain, q*.045 + vec2(now*.011, now*.007 + e)).r - a + texture2D(grain, q*.06 - vec2(now*.009, -now*.012 - e)).r - b);
        vec3 n = normalize(vec3(-g.x*9., 1., -g.y*9.)), v = normalize(cameraPosition - at), l = normalize(vec3(-.45, .8, -.5)); float f = pow(1. - max(dot(n, v), 0.), 3.), s = pow(max(dot(n, normalize(l + v)), 0.), 90.);
        vec3 c = mix(vec3(.012, .035, .042), vec3(.02, .07, .075), a) + vec3(.12, .17, .2)*f*.7 + vec3(.75, .85, .9)*s*.9; float foam = smoothstep(.42, .12, d + .22*(a - .5) + .05*sin(now*1.2 + a*12.))*smoothstep(.04, .12, d); c += vec3(.3, .36, .35)*foam*.45*b; vec4 st = texture2D(stain, q/size); c += st.rgb*.09*(.5 + a);
        gl_FragColor = vec4(c*(.06 + .94*seen), mix(.55, .94, smoothstep(.1, .6, d))); 
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    const o = new THREE.Mesh(g, m); o.renderOrder = 1; this.group.add(o);
  }
  private scenery() {
    const { w, h } = this.s.map, l = this.s.land; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; const lists: Record<'rock' | 'tree' | 'tuft', [number, number, number, number, number][]> = { rock: [], tree: [], tuft: [] };
    for (let y = -26; y < h + 26; y++) for (let x = -26; x < w + 26; x++) { const inside = x >= 0 && y >= 0 && x < w && y < h, v = inside ? l[y * w + x] : 2, r = rnd(); if (v === 2 && r < .16) lists.rock.push([x + rnd(), y + rnd(), .5 + rnd() * 1.5, rnd() * 6, this.height(x + .5, y + .5)]); else if (v === 2 && r < .24) lists.tree.push([x + rnd(), y + rnd(), .8 + rnd() * .7, rnd() * 6, this.height(x + .5, y + .5) - .3]); else if (v === 0 && r < .05) lists.tuft.push([x + rnd(), y + rnd(), .6 + rnd() * .9, rnd() * 6, 0]); else if (v === 0 && r < .056) lists.rock.push([x + rnd(), y + rnd(), .12 + rnd() * .22, rnd() * 6, 0]); }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); for (const k of ['rock', 'tree', 'tuft'] as const) { const m = new THREE.InstancedMesh(SCENERY[k](), matte, lists[k].length); lists[k].forEach(([x, y, s, a, up], i) => { M.compose(new THREE.Vector3(x, up, y), q.setFromEuler(e.set(k === 'rock' ? a : 0, a * 2, 0)), new THREE.Vector3(s, s * (k === 'rock' ? .8 : 1), s)); m.setMatrixAt(i, M); const v = .75 + (i % 7) * .07; m.setColorAt(i, k === 'rock' ? c.setRGB(.13 * v, .135 * v, .145 * v) : c.setRGB(v, v, v)); }); m.castShadow = k !== 'tuft'; m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); }
  }
  tick(dt: number, all = false) {
    const s = this.s, v = s.vis[this.team], b = s.been[this.team]; U.now.value += dt; const k = all ? 1 : Math.min(1, dt * 5), k2 = all ? 1 : Math.min(1, dt * 1.6);
    for (let i = 0; i < v.length; i++) { const goal = v[i] ? 1 : b[i] ? .34 : 0; this.visNow[i] += (goal - this.visNow[i]) * k; this.visData[i] = this.visNow[i] * 255; const o = s.stain[i], known = b[i] || all, c = o && known ? this.cols[o - 1] : null, a = c ? (s.edge[i] ? .35 : 1) : 0, j = i * 4; const n = this.stainNow; n[j] += ((c ? c.r * a : 0) - n[j]) * k2; n[j + 1] += ((c ? c.g * a : 0) - n[j + 1]) * k2; n[j + 2] += ((c ? c.b * a : 0) - n[j + 2]) * k2; n[j + 3] += (a - n[j + 3]) * k2; this.stainData[j] = n[j] * 255; this.stainData[j + 1] = n[j + 1] * 255; this.stainData[j + 2] = n[j + 2] * 255; this.stainData[j + 3] = n[j + 3] * 255; } this.visTex.needsUpdate = this.stainTex.needsUpdate = true;
    if (s.tick % 20 === 0) { let sum = 0; const l = s.land; for (let i = 0; i < l.length; i++) sum += l[i] * (i % 97 + 1); if (sum !== this.landSum) { this.readLand(); const p = this.mesh.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, this.height(p.getX(i), p.getZ(i))); p.needsUpdate = true; } }
    const M = new THREE.Matrix4(); let n = 0; for (const c of s.corpses) if (n < 400 && v[s.cell(c.x, c.y)]) { M.makeRotationY(c.x * 7).setPosition(c.x, 0, c.y); this.bones.setMatrixAt(n++, M); } this.bones.count = n; this.bones.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); if (m.material !== matte) (m.material as THREE.Material).dispose(); } }); this.visTex.dispose(); this.stainTex.dispose(); this.landTex.dispose(); }
}
