// Movement, made by hand on top of whatever the body is already doing. The cycle is driven by distance, so feet do not slide.
// Every turn is written about the model's own axes (x to its left, y up, z forward) and applied in the parent joint's rest frame.
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';

type Turn = [string, (p: number, k: number) => [number, number, number]];
interface Gait { /** Heights travelled in one full cycle. */ cycle: number; turns: Turn[]; bob?: (p: number) => [number, number]; idle?: boolean }
const { sin, cos, max, abs } = Math, D = Math.PI / 180;
/** Two legs, two arms. lean and swing in degrees. */
const legs = (o: { cycle: number; thigh: number; knee: number; arm: number; lean: number; twist?: number; rock?: number; bob?: number; stiff?: number }): Gait => {
  const side = (s: number, ph: number): Turn[] => { const L = s > 0 ? 'L_' : 'R_'; return [
    [`${L}Thigh`, (p) => [(-o.thigh * sin(p + ph) - 4) * D, 0, 0]], [`${L}Calf`, (p) => [(o.knee * max(0, cos(p + ph - .35)) + 6) * D, 0, 0]], [`${L}Foot`, (p) => [(-.35 * o.knee * max(0, cos(p + ph - .35)) + .4 * o.thigh * max(0, -sin(p + ph))) * D, 0, 0]],
    [`${L}Upperarm`, (p) => [o.arm * sin(p + ph) * D, 0, 0]], [`${L}Forearm`, (p) => [-o.arm * .5 * (1 - sin(p + ph)) * D * (o.stiff ?? 1), 0, 0]]]; };
  return { cycle: o.cycle, turns: [...side(1, 0), ...side(-1, Math.PI), ['Hip', (p) => [0, (o.twist ?? 5) * sin(p) * D, (o.rock ?? 3) * cos(p) * D]], ['Spine01', (p) => [o.lean * .6 * D, -(o.twist ?? 5) * 1.6 * sin(p) * D, -(o.rock ?? 3) * .8 * cos(p) * D]], ['Spine02', (p) => [(o.lean * .4 + 1.5 * sin(2 * p)) * D, -(o.twist ?? 5) * .6 * sin(p) * D, 0]], ['Head', () => [-o.lean * .8 * D, 0, 0]]], bob: (p) => [-(o.bob ?? .018) * (.5 + .5 * cos(2 * p + .4)), 0] };
};
/** Flying: the body lies into the wind and the legs trail. */
const flight = (o: { cycle: number; lean: number; flap?: number; wings?: boolean; legs?: boolean }): Gait => ({ cycle: o.cycle, turns: [
  ['Hip', (p) => [o.lean * .7 * D, 0, 3 * sin(p * .5) * D]], ['Spine01', () => [o.lean * .3 * D, 0, 0]], ['Head', () => [-o.lean * .8 * D, 0, 0]], ['NeckTwist01', () => [-o.lean * .25 * D, 0, 0]],
  ...(o.legs ? ([['L_Thigh', (p) => [(10 + 5 * sin(p)) * D, 0, 0]], ['R_Thigh', (p) => [(16 - 5 * sin(p)) * D, 0, 0]], ['L_Calf', (p) => [(24 + 8 * sin(p - .8)) * D, 0, 0]], ['R_Calf', (p) => [(30 - 8 * sin(p - .8)) * D, 0, 0]], ['L_Clavicle', (p) => [0, 0, (o.flap ?? 0) * sin(p) * D]], ['R_Clavicle', (p) => [0, 0, -(o.flap ?? 0) * sin(p) * D]]] as Turn[]) : []),
  ...(o.wings ? ([['L_Wing1', (p) => [0, 0, (o.flap ?? 30) * sin(p) * D]], ['R_Wing1', (p) => [0, 0, -(o.flap ?? 30) * sin(p) * D]], ['L_Wing2', (p) => [0, 0, (o.flap ?? 30) * .8 * sin(p - .9) * D]], ['R_Wing2', (p) => [0, 0, -(o.flap ?? 30) * .8 * sin(p - .9) * D]]] as Turn[]) : []),
  ['Tail1', (p) => [(-o.lean * .3 + 7 * sin(p - 1.2)) * D, 9 * sin(p * .5) * D, 0]], ['Tail2', (p) => [9 * sin(p - 2) * D, 13 * sin(p * .5 - .9) * D, 0]]], bob: (p) => [.025 * sin(p - .5), 0] });
/** No legs to speak of: weight thrown from side to side. */
const heave = (o: { cycle: number; lean: number; roll: number; bob: number }): Gait => ({ cycle: o.cycle, turns: [['Hip', (p) => [o.lean * .5 * D, o.roll * sin(p) * D, o.roll * .8 * cos(p) * D]], ['Waist', (p) => [o.lean * .3 * D + .03 * sin(2 * p), -o.roll * .7 * sin(p) * D, 0]], ['Spine01', (p) => [o.lean * .4 * D, 0, -o.roll * .7 * cos(p - .4) * D]], ['Spine02', (p) => [.04 * sin(2 * p - .6), -o.roll * .5 * sin(p - .5) * D, 0]], ['Head', (p) => [-o.lean * D, 0, o.roll * .4 * cos(p) * D]]], bob: (p) => [o.bob * abs(sin(p)), 0] });

const robe = legs({ cycle: .95, thigh: 24, knee: 34, arm: 14, lean: 7, bob: .016 }), G: Record<string, Gait> = {
  DeepOne: legs({ cycle: 1.25, thigh: 38, knee: 58, arm: 30, lean: 20, twist: 9, rock: 5, bob: .03 }), Ghoul: legs({ cycle: 1.45, thigh: 44, knee: 70, arm: 36, lean: 26, twist: 10, rock: 5, bob: .04 }), Undead: legs({ cycle: .8, thigh: 20, knee: 20, arm: 9, lean: 10, twist: 9, rock: 7, bob: .02, stiff: .3 }),
  Starspawn: legs({ cycle: 1.1, thigh: 28, knee: 40, arm: 20, lean: 10, twist: 8, rock: 6, bob: .028 }), DarkYoung: legs({ cycle: .9, thigh: 22, knee: 34, arm: 14, lean: 5, twist: 6, rock: 6, bob: .025 }), Cthulhu: legs({ cycle: 1, thigh: 26, knee: 38, arm: 14, lean: 7, twist: 6, rock: 5, bob: .022 }), Nyarlathotep: legs({ cycle: 1.1, thigh: 26, knee: 36, arm: 16, lean: 8, twist: 6, rock: 3 }),
  Nightgaunt: flight({ cycle: 1.5, lean: 48, flap: 16, legs: true }), Byakhee: flight({ cycle: 1.6, lean: 40, flap: 18, legs: true }), HuntingHorror: flight({ cycle: 1.5, lean: 14, flap: 32, wings: true }), Fungi: flight({ cycle: 1.2, lean: 26, flap: 34, wings: true }), FlyingPolyp: flight({ cycle: 1.4, lean: 20 }),
  Abomination: legs({ cycle: 1.05, thigh: 30, knee: 40, arm: 22, lean: 13, twist: 9, rock: 8, bob: .03 }), Ithaqua: legs({ cycle: 1.35, thigh: 34, knee: 42, arm: 10, lean: 9, twist: 5, rock: 2, bob: .014 }), GnophKeh: legs({ cycle: 1.2, thigh: 34, knee: 48, arm: 34, lean: 24, twist: 11, rock: 9, bob: .04 }), FormlessSpawn: heave({ cycle: .8, lean: 14, roll: 9, bob: .03 }),
  Shoggoth: heave({ cycle: .9, lean: 12, roll: 9, bob: .03 }), ShubNiggurath: heave({ cycle: .7, lean: 6, roll: 5, bob: .012 }), Hastur: heave({ cycle: 1.2, lean: 13, roll: 3, bob: .01 }), KingInYellow: heave({ cycle: 1.1, lean: 11, roll: 4, bob: .01 }),
};
const frames = new Map<string, Map<string, THREE.Quaternion>>();
/** Each joint's parent, as it stands at rest in the model's own space. */
export function rest(scene: THREE.Object3D, clips: THREE.AnimationClip[], name: string) {
  let f = frames.get(name); if (f) return f; f = new Map(); const r = clone(scene), idle = clips.find((c) => c.name === 'Idle'); r.position.set(0, 0, 0); r.quaternion.identity(); r.scale.setScalar(1);
  if (idle) { const m = new THREE.AnimationMixer(r); m.clipAction(idle).play(); m.setTime(0); } r.updateMatrixWorld(true); r.traverse((o) => { if ((o as THREE.Bone).isBone && o.parent) f!.set(o.name, o.parent.getWorldQuaternion(new THREE.Quaternion())); }); frames.set(name, f); return f;
}
const q = new THREE.Quaternion(), e = new THREE.Euler();
export class Walker {
  private g: Gait; private joints: { b: THREE.Object3D; up: THREE.Quaternion; down: THREE.Quaternion; base: THREE.Quaternion; f: Turn[1] }[] = []; private phase = Math.random() * 6.28; private k = 0; private hip?: THREE.Object3D; private hipAt = new THREE.Vector3(); private posed = false; private up = new THREE.Vector3(0, 1, 0);
  constructor(scene: THREE.Object3D, clips: THREE.AnimationClip[], name: string, bones: Map<string, THREE.Object3D>) {
    this.g = G[name] ?? robe; const f = rest(scene, clips, name); for (const [n, turn] of this.g.turns) { const b = bones.get(n), up = f.get(n); if (b && up) this.joints.push({ b, up, down: up.clone().invert(), base: new THREE.Quaternion(), f: turn }); }
    this.hip = bones.get('Hip'); const h = f.get('Hip'); if (h) this.up.applyQuaternion(h.clone().invert());
  }
  move(step: number, dt: number) { const going = step > dt * .02; this.k += ((going ? 1 : 0) - this.k) * Math.min(1, dt * 7); this.phase += step / this.g.cycle * 6.283; }
  /** Put the joints back as the clip left them; the clip only writes the ones that changed. */
  undo() { if (!this.posed) return; for (const j of this.joints) j.b.quaternion.copy(j.base); if (this.hip) this.hip.position.copy(this.hipAt); this.posed = false; }
  pose(share: number) {
    const k = this.k * share; if (k < .01) return; for (const j of this.joints) { j.base.copy(j.b.quaternion); const [x, y, z] = j.f(this.phase, k); q.setFromEuler(e.set(x * k, y * k, z * k)); j.b.quaternion.premultiply(q.premultiply(j.down).multiply(j.up)); }
    if (this.hip) { this.hipAt.copy(this.hip.position); if (this.g.bob) this.hip.position.addScaledVector(this.up, this.g.bob(this.phase)[0] * k); } this.posed = true;
  }
}
