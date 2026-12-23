// Finishers, made by hand. Each is a chain of short pieces (reach, seize, raise, crush, recover) posed on top of the living body,
// so it can be let go at any moment: the grip fades, the victim drops, and both fight on.
import * as THREE from 'three';
import type { Creature } from './creature';
import type { Sfx } from './audio';
import { v3, type Vfx, type V3 } from './vfx';

interface Body { root: THREE.Group; tall: number; m?: Creature; ang: number }
/** Where a held creature is, instead of where the rules have it. k: how firmly. */
export interface Hold { p: V3; r: THREE.Euler; s: V3; k: number }
type Hue = { c: string; e: string; dark: string; smoke: string };
const { sin, cos, min, max, PI } = Math, D = PI / 180, clamp = (x: number) => max(0, min(1, x));
/** Ease from a to b. slow: both ends soft. hit: gathers speed and stops dead. pop: overshoots, then settles. */
const slow = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }, hit = (t: number, a: number, b: number) => clamp((t - a) / (b - a)) ** 3, pop = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)) - 1; return x <= -1 ? 0 : 1 + 2.4 * x * x * x + 1.4 * x * x; };

/** Hand-made turns and reaching arms, laid over whatever the clip is doing and taken off again before the next frame. */
export class Rig {
  private kept = new Map<THREE.Object3D, THREE.Quaternion>(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private down = new THREE.Quaternion();
  constructor(private bones: Map<string, THREE.Object3D>, private rest: Map<string, THREE.Quaternion>) {}
  undo() { for (const [b, q] of this.kept) b.quaternion.copy(q); this.kept.clear(); }
  private keep(b: THREE.Object3D) { if (!this.kept.has(b)) this.kept.set(b, b.quaternion.clone()); }
  /** Turn a joint about the model's own axes, in degrees: x tips it forward, y turns it to its left, z rolls it. */
  turn(name: string, x: number, y = 0, z = 0) { const b = this.bones.get(name), up = this.rest.get(name); if (!b || !up) return; this.keep(b); this.q.setFromEuler(this.e.set(x * D, y * D, z * D)); b.quaternion.premultiply(this.q.premultiply(this.down.copy(up).invert()).multiply(up)); }
  /** Which way a hand is turned now, in the world; and turning it back that way after the arm has moved, so that what it holds stays upright. */
  facing(side: 'L' | 'R') { const b = this.bones.get(`${side}_Hand`); return b ? b.getWorldQuaternion(new THREE.Quaternion()) : undefined; }
  hold(side: 'L' | 'R', as: THREE.Quaternion | undefined, w: number) { const b = this.bones.get(`${side}_Hand`); if (!b || !as || !b.parent) return; this.keep(b); b.quaternion.slerp(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(as), w); b.updateMatrixWorld(true); }
  has(n: string) { return this.bones.has(n); }
  /** Bend an arm until its hand is at a point of the world. */
  reach(side: 'L' | 'R', to: V3, w: number) {
    const hand = this.bones.get(`${side}_Hand`); if (!hand || w <= .001) return; const chain = ['Forearm', 'Upperarm', 'Clavicle'].map((n) => this.bones.get(`${side}_${n}`)).filter((b): b is THREE.Object3D => !!b); if (!chain.length) return; const was = chain.map((b) => { this.keep(b); return b.quaternion.clone(); }), at = v3(), tip = v3(), a = v3(), b2 = v3(), r = new THREE.Quaternion(), pq = new THREE.Quaternion(), id = new THREE.Quaternion();
    chain[chain.length - 1].updateWorldMatrix(true, true); for (let i = 0; i < 4; i++) chain.forEach((b, j) => { b.getWorldPosition(at); hand.getWorldPosition(tip); a.subVectors(tip, at).normalize(); b2.subVectors(to, at).normalize(); r.setFromUnitVectors(a, b2); r.slerp(id, j === 2 ? .82 : j ? .25 : .35); b.parent!.getWorldQuaternion(pq); b.quaternion.premultiply(pq.clone().invert().multiply(r).multiply(pq)); b.updateMatrixWorld(true); });
    chain.forEach((b, i) => { const full = b.quaternion.clone(); b.quaternion.copy(was[i]).slerp(full, w); }); chain[chain.length - 1].updateMatrixWorld(true);
  }
}

interface Stage { /** 0 to 1 through the finisher. */ t: number; w: number; dt: number; rig: Rig; K: Body; V: Body; from: V3; at: (f: number, up: number, side?: number) => V3; hand: (s: 'L' | 'R', reach?: number) => V3; head: (reach?: number) => V3; hold: Hold; cue: (t: number, f: () => void) => void; v: Vfx; hue: Hue; snd: (n: Sfx, vol?: number, rate?: number) => void; flail: (a: number, b: number) => void; body: (o: { lean?: number; y?: number; f?: number; wide?: number; high?: number; roll?: number }) => void; carry: (p: V3, k: number, tilt?: number, roll?: number) => void }
/** Spread a bow of the whole back over its joints. */
const bow = (r: Rig, deg: number, twist = 0, head = 0) => { const s = r.has('Spine01') ? 1 : 1.6; r.turn('Hip', deg * .18 * s); r.turn('Waist', deg * .2, twist * .25); r.turn('Spine01', deg * .34, twist * .4); r.turn('Spine02', deg * .3 * s, twist * .35); r.turn('NeckTwist01', head * .4); r.turn('Head', head * .6); };
const gore = (s: Stage, p: V3, n = 1) => { s.v.debris(p, { n: 26 * n, kind: 'gob', color: '#4a0d0a', size: .13, speed: 4, up: 4 }); s.v.sparks(p, { n: 24 * n, color: s.hue.c, speed: 4, life: .5, size: .05 }); };
const thump = (s: Stage, p: V3, r: number) => { const g = p.clone().setY(.1); s.v.ground('crack', g, r, s.hue.c, 3); s.v.ground('gore', g, r * .6, '#5a100c', 5); s.v.dust(g, r * .8, '#5b534b', 9); s.v.debris(g, { n: 24, kind: 'rock', color: '#4a443e', size: .2, speed: 5, up: 6 }); s.v.ripple(g.clone().setY(1), r * 1.6, .9); s.v.quake(.42); };

/** What happens to the body when it dies: left lying, or gone. */
export const LEFT: Record<string, boolean> = { Cthulhu: true, Starspawn: true };
const PLAY: Record<string, (s: Stage) => void> = {
  // Plucks it off the ground, looks it over, and lets it drop.
  Cthulhu(s) {
    const { t, rig, K, V } = s, down = slow(t, 0, .2), up = slow(t, .27, .5), throw_ = hit(t, .64, .74), back = slow(t, .82, 1), sq = slow(t, .5, .6) * (1 - slow(t, .64, .68)); bow(rig, 40 * down * (1 - up) - 9 * up * (1 - throw_) + 30 * throw_ * (1 - back), -14 * down * (1 - back), 14 * down * (1 - up) + 10 * up * (1 - throw_) + 18 * throw_ * (1 - back)); s.body({ lean: 5 * down * (1 - up) + 6 * throw_ * (1 - back) });
    const p = s.from.clone().setY(V.tall * .55).lerp(s.at(.4, .84, -.12), up).lerp(s.at(.52, .2, -.05), throw_); p.x += sin(t * 210) * .05 * sq; rig.reach('R', p, slow(t, .02, .19) * (1 - back)); rig.reach('L', s.at(.12, .34, .42), .6 * down * (1 - back)); const h = s.hand('R', .05); s.flail(.2, .66);
    s.carry(h, slow(t, .19, .27) * (1 - hit(t, .67, .7)), -.35 * up, .5 * sin(t * 40) * (1 - sq) * .4); if (t > .66) { const f = hit(t, .66, .74), land = s.from.clone().lerp(s.at(.62, 0, -.05), .8).setY(.1); s.hold.k = 1; s.hold.p.copy(h.setY(h.y - V.tall * .5)).lerp(land, f); s.hold.r.set(-.35 - 1.2 * f, s.V.ang, .3 * f); } if (t > .735) s.hold.s.set(1.15, .8, 1.15);
    s.cue(.2, () => s.snd('wet', .8, .7)); s.cue(.32, () => s.snd('growl', .9, .55)); s.cue(.56, () => { gore(s, h, .6); s.snd('kill', .7, .8); }); s.cue(.735, () => { thump(s, s.hold.p, 5); gore(s, s.hold.p.clone().setY(.6), 1.4); s.snd('slam', 1, .75); }); void K;
  },
  // Both fists over its head, a held breath, and down.
  Starspawn(s) {
    const { t, rig, V } = s, wind = pop(t, 0, .34), blow = hit(t, .5, .6), back = slow(t, .76, 1), hang = slow(t, .34, .5); bow(rig, (-26 * wind - 5 * hang) * (1 - blow) + 48 * blow * (1 - back), 0, 16 * wind * (1 - blow) - 14 * blow * (1 - back)); s.body({ lean: (-5 * wind * (1 - blow) + 9 * blow) * (1 - back), y: .04 * wind * (1 - blow) });
    const top = s.at(-.02, 1.22), low = s.from.clone().setY(V.tall * (.75 - .62 * slow(t, .56, .6))); for (const d of ['L', 'R'] as const) { const o = s.at(0, 0, d === 'L' ? .07 : -.07).sub(s.at(0, 0)); rig.reach(d, top.clone().lerp(low, blow).add(o), slow(t, .02, .26) * (1 - back)); }
    const cower = slow(t, .08, .4), q = clamp((t - .57) / .03); s.hold.k = 1; s.hold.p.copy(s.from); s.hold.r.set(-.22 * cower, V.ang, 0); s.hold.s.set(1 + .5 * q, (1 - .16 * cower) * (1 - .8 * q), 1 + .5 * q); s.flail(.1, .5);
    s.cue(.1, () => s.snd('growl', .8, .8)); s.cue(.48, () => s.snd('whoosh', .8, .6)); s.cue(.59, () => { thump(s, s.from, 3.6); gore(s, s.from.clone().setY(.7), 1.5); s.snd('slam', 1, .95); s.snd('wet', .8, .8); });
  },
  // Rakes it up with both arms, tips back, and swallows it whole.
  DarkYoung(s) {
    const { t, rig, V, K } = s, down = slow(t, 0, .17), up = slow(t, .2, .46), gulp = slow(t, .46, .61), back = slow(t, .78, 1); bow(rig, 34 * down * (1 - up) - 24 * up * (1 - back) + 8 * slow(t, .6, .68) * (1 - back), 0, -20 * up * (1 - back)); const mouth = s.head(.06), swell = sin(clamp((t - .6) / .3) * PI);
    s.body({ lean: 4 * down * (1 - up) - 5 * up * (1 - back), wide: .1 * swell, high: -.05 * swell + .03 * sin(clamp((t - .5) / .1) * PI) }); const p = s.from.clone().setY(V.tall * .5).lerp(mouth.clone().add(v3(0, K.tall * .2, 0)), up).lerp(mouth, gulp * .8);
    for (const d of ['L', 'R'] as const) { const o = s.at(0, 0, d === 'L' ? .09 : -.09).sub(s.at(0, 0)); rig.reach(d, p.clone().add(o), slow(t, .02, .16) * (1 - slow(t, .62, .8))); } s.flail(.16, .6); s.carry(p, slow(t, .15, .22), PI * .92 * slow(t, .3, .48), .25 * sin(t * 50) * (1 - gulp)); const c = 1 - .9 * slow(t, .5, .61); s.hold.s.set(c, 1 - .45 * gulp, c);
    s.cue(.16, () => s.snd('troll', .8, .8)); s.cue(.47, () => { gore(s, mouth, .7); s.snd('wet', .9, .7); }); s.cue(.61, () => { gore(s, mouth, 1.1); s.v.dust(s.at(.1, 0), 3, '#4c3a30', 6); s.snd('kill', .8, .6); }); s.cue(.74, () => s.snd('growl', .6, .5));
  },
  // Rears like a wave and breaks over it.
  Shoggoth(s) { wave(s, 1); }, ShubNiggurath(s) { wave(s, .8); },
  // Bids it rise, turns it over in the air, and closes a fist it never touches.
  Nyarlathotep(s) {
    const { t, rig, V } = s, up = slow(t, .06, .4), turn = slow(t, .2, .6), shut = hit(t, .5, .61), back = slow(t, .72, 1); bow(rig, -8 * up * (1 - shut) + 12 * shut * (1 - back), 10 * up * (1 - back), 10 * up * (1 - back)); const hang = s.from.clone().lerp(s.at(.52, .3), .5 * up).setY(V.tall * .25 * up + 1.7 * up), mid = hang.clone().setY(hang.y + V.tall * .5); rig.reach('R', s.at(.34, .52 + .26 * up - .14 * shut, -.16), slow(t, 0, .18) * (1 - back)); rig.reach('L', s.at(.02, .4, .34), .55 * up * (1 - back));
    s.flail(.12, .5); s.hold.k = 1; const c = 1 - shut; s.hold.p.copy(hang).lerp(mid, shut); s.hold.r.set(.5 * sin(t * 9) * up, V.ang + turn * 5, 2.6 * turn * turn); s.hold.s.set(max(.02, c * (1 - .3 * turn)), max(.02, c * (1 + .25 * turn)), max(.02, c * (1 - .3 * turn)));
    s.cue(.06, () => { s.snd('whisper', 1, .8); s.v.gather(mid, s.hue.c, 3, 1, 50); }); s.cue(.3, () => s.v.ground('void', s.from.clone().setY(.1), 2.4, s.hue.c, 1.8)); s.cue(.5, () => s.v.gather(mid, s.hue.c, 4, .25, 60)); s.cue(.61, () => { s.v.smoke('ink', mid, { size: 4.6, grow: 1.7, life: 1, color: s.hue.dark, heat: s.hue.c, power: 3 }); s.v.rays(mid, 6, s.hue.c, .5); s.v.ripple(mid, 6, 1); s.v.light(mid, s.hue.c, 160, .7, 20); gore(s, mid); s.snd('arcane', 1, .6); s.snd('kill', .7, .7); });
  },
  // Touches its brow. It kneels, and is no longer there.
  KingInYellow(s) {
    const { t, rig, V, K } = s, near = slow(t, 0, .22), kneel = slow(t, .16, .38), fade = clamp((t - .36) / .3), back = slow(t, .74, 1); bow(rig, 22 * near * (1 - back), -10 * near * (1 - back), 12 * near * (1 - back)); s.body({ f: .05 * near * (1 - back) }); const brow = s.from.clone().setY(V.tall * (.95 - .24 * kneel)); rig.reach('R', brow.clone().add(s.at(-.05, 0).sub(s.at(0, 0))), near * (1 - slow(t, .66, .86))); rig.reach('L', s.at(-.02, .36, .3), .5 * near * (1 - back));
    s.hold.k = 1; s.hold.p.copy(s.from).setY(-V.tall * .26 * kneel); s.hold.r.set(-.3 * kneel, V.ang, 0); V.m?.fade(fade * .98, '#ffc21a'); if (t > .36 && t < .66 && Math.random() < s.dt * 60) s.v.sparks(s.from.clone().setY(V.tall * (.1 + Math.random() * .7)), { n: 3, color: '#ffc850', speed: .6, up: 1.4, fall: -1, life: 1, size: .05 });
    s.cue(.1, () => s.snd('whisper', .9, 1)); s.cue(.24, () => { s.v.ground('sigil', s.from.clone().setY(.1), 3, s.hue.c, 1.6); s.v.rays(brow, 2.6, s.hue.c, .8); s.snd('chorus', .5, 1.1); }); s.cue(.65, () => { s.v.smoke('ink', s.from.clone().setY(V.tall * .4), { size: V.tall * 1.2, grow: 1.6, life: 1.1, color: '#6a4a10', heat: '#ffc21a', power: 1.2 }); s.snd('hiss', .7, .7); }); void K;
  },
  // Raises it into the wind of the cloak and unravels it.
  Hastur(s) {
    const { t, rig, V } = s, open = slow(t, 0, .26), up = slow(t, .1, .55), pull = hit(t, .46, .66), back = slow(t, .74, 1); bow(rig, -16 * open * (1 - pull) + 10 * pull * (1 - back), 0, 14 * open * (1 - back)); s.body({ y: .06 * open * (1 - back) }); for (const d of ['L', 'R'] as const) { const q = d === 'L' ? 1 : -1; rig.reach(d, s.at(.16, .66, .46 * q).lerp(s.at(.3, .5, .1 * q), pull), open * (1 - back)); }
    const a = t * t * 26, rad = .8 * up * (1 - pull), hang = s.from.clone().lerp(s.at(.45, 0), .4 * up).lerp(s.at(.12, 0), pull).add(v3(cos(a) * rad, 0, sin(a) * rad)).setY(4.4 * up); s.flail(.1, .5); s.hold.k = 1; s.hold.p.copy(hang); s.hold.r.set(.7 * up, V.ang + a, .5 * sin(a)); const c = 1 - .7 * pull; s.hold.s.set(c, 1 + .5 * pull, c); V.m?.fade(clamp((t - .34) / .32) * .98, '#ffb21a');
    if (t > .1 && t < .66 && Math.random() < s.dt * 34) s.v.smoke('ink', hang.clone().setY(Math.random() * 5), { size: 2.6, grow: 1.6, life: .7, color: s.hue.dark, alpha: .5, heat: s.hue.c, power: 1.2, vel: v3(cos(a) * 4, 2, sin(a) * 4), turn: Math.random() * 6 }); s.cue(.04, () => s.snd('gale', .8, .8)); s.cue(.12, () => s.v.funnel(s.from, { r: 1.5, tall: 7, color: s.hue.c, dark: s.hue.dark, life: 1.1, alpha: .28 })); s.cue(.4, () => s.snd('sting-YS', .5, 1.2)); s.cue(.66, () => { s.v.rays(hang.clone().setY(5), 7, s.hue.c, .6); s.v.ripple(hang.clone().setY(4), 7, .9); gore(s, hang.clone().setY(4.5), .6); });
  },
  // Stoops, bites, shakes it like a rat, and bolts it down.
  HuntingHorror(s) {
    const { t, rig, V, K } = s, dive = hit(t, 0, .2), up = pop(t, .24, .46), shake = slow(t, .4, .46) * (1 - slow(t, .6, .66)), toss = slow(t, .6, .68), back = slow(t, .74, 1), low = dive * (1 - up); s.body({ y: -low * max(0, (K.root.position.y - .4) / K.tall) - .05 * low, f: .3 * low, lean: 30 * low - 14 * up * (1 - back) }); bow(rig, 30 * low - 22 * up * (1 - back), 34 * sin(t * 75) * shake, 26 * low - 24 * up * (1 - back)); rig.turn('Tail1', -24 * low + 10 * up * (1 - back), 26 * sin(t * 75 - 1) * shake); rig.turn('Tail2', -18 * low, 34 * sin(t * 75 - 2) * shake);
    const w = 30 * up * (1 - back) - 22 * low; for (const n of [1, 2]) { rig.turn(`L_Wing${n}`, 0, 0, w + 16 * sin(t * 44 - n)); rig.turn(`R_Wing${n}`, 0, 0, -w - 16 * sin(t * 44 - n)); } const jaw = s.head(.1); s.flail(.2, .6); s.carry(jaw.clone().add(v3(0, K.tall * .16 * sin(toss * PI), 0)), slow(t, .17, .22), 1.3 + .9 * sin(t * 75 - .6) * shake, 0); const c = 1 - .93 * toss; s.hold.s.set(c, c, c);
    s.cue(.04, () => s.snd('screech', .8, .8)); s.cue(.2, () => { gore(s, jaw, .8); s.v.dust(s.from.clone().setY(.1), 2, '#5b534b', 5); s.snd('claw', 1, .8); }); s.cue(.46, () => gore(s, jaw, .8)); s.cue(.54, () => gore(s, jaw, .8)); s.cue(.68, () => { gore(s, jaw, 1.2); s.snd('kill', .8, .8); });
  },
  // Draws it up into the wind, round and round, and hurls it at the ground.
  FlyingPolyp(s) {
    const { t, rig, V, K } = s, up = slow(t, .04, .46), fall = hit(t, .62, .72), back = slow(t, .78, 1), a = 14 * t * t + 1; bow(rig, -18 * up * (1 - fall) + 26 * fall * (1 - back), 26 * sin(a) * up * (1 - fall), -10 * up * (1 - fall)); s.body({ y: .12 * up * (1 - fall), roll: 10 * sin(a) * up * (1 - fall), lean: 16 * fall * (1 - back) }); const r = K.tall * .5 * up + .2, orbit = K.root.position.clone().add(v3(sin(a) * r, K.tall * .55, cos(a) * r)), p = s.from.clone().lerp(orbit, up).lerp(s.from.clone().setY(.1), fall);
    s.flail(.06, .6); s.hold.k = 1; s.hold.p.copy(p); s.hold.r.set(1.2 * up + 3 * t * up, V.ang + a, .8 * sin(a * 1.4) * up); if (t > .715) s.hold.s.set(1.2, .6, 1.2); if (t < .66 && Math.random() < s.dt * 40) s.v.smoke('dust', p.clone().add(v3(0, V.tall * .4, 0)), { size: 1.8, grow: 2, life: .6, color: s.hue.smoke, alpha: .45, turn: Math.random() * 6 });
    s.cue(.03, () => { s.snd('gale', .9, .9); s.v.funnel(s.from, { r: 1.5, tall: 6, color: s.hue.c, dark: s.hue.dark, life: 1, alpha: .28 }); }); s.cue(.62, () => s.snd('whoosh', .9, .7)); s.cue(.715, () => { thump(s, s.from, 3.4); gore(s, s.from.clone().setY(.6), 1.2); s.snd('slam', .9, 1); });
  },
  // Hugs it into the nest of feelers on its chest, and squeezes until it stops.
  Dagon(s) {
    const { t, rig, K, V } = s, down = slow(t, 0, .18), up = slow(t, .22, .44), sq = hit(t, .5, .6), hold = slow(t, .6, .74), back = slow(t, .78, 1), b = sin(t * 60) * sq * (1 - hold); bow(rig, 38 * down * (1 - up) - 12 * up * (1 - sq) + 20 * sq * (1 - back), 5 * b, 12 * down * (1 - up) + 20 * sq * (1 - back)); s.body({ lean: 5 * down * (1 - up) - 3 * up * (1 - back), high: -.03 * sq * (1 - back) });
    const chest = s.at(.2, .52), p = s.from.clone().setY(V.tall * .5).lerp(chest, up); for (const d of ['L', 'R'] as const) { const o = s.at(0, 0, d === 'L' ? .12 - .07 * sq : -.12 + .07 * sq).sub(s.at(0, 0)); rig.reach(d, p.clone().add(o), slow(t, .02, .17) * (1 - back)); } s.flail(.18, .56); s.carry(p, slow(t, .16, .22), -.2 * up, .3 * sin(t * 44) * (1 - sq)); const c = 1 - .35 * sq - .62 * hold; s.hold.s.set(max(.02, c), max(.02, 1 - .15 * sq - .8 * hold), max(.02, c));
    s.cue(.18, () => s.snd('wet', .9, .6)); s.cue(.3, () => s.snd('growl', .9, .6)); s.cue(.6, () => { gore(s, chest, 1.4); s.v.smoke('splash', chest, { size: 3.4, grow: 1.4, life: .9, color: '#6fb0a4', heat: s.hue.c, power: .6 }); s.v.quake(.35); s.snd('kill', .9, .6); s.snd('wave', .6, 1.2); }); void K;
  },
  // Lifts it by the throat. The dark climbs over it, and the hand closes on nothing.
  Haunter(s) {
    const { t, rig, V, K } = s, down = slow(t, 0, .16), up = slow(t, .2, .46), eat = clamp((t - .4) / .24), shut = hit(t, .58, .64), back = slow(t, .74, 1); bow(rig, 34 * down * (1 - up) - 6 * up * (1 - back), -12 * up * (1 - back), 10 * down * (1 - up) + 24 * up * (1 - back)); const p = s.from.clone().setY(V.tall * .75).lerp(s.at(.34, .74, -.1), up); rig.reach('R', p, slow(t, .02, .16) * (1 - back)); rig.reach('L', s.at(.06, .3, .34), .6 * up * (1 - back));
    s.flail(.16, .5); s.carry(p.clone().sub(v3(0, V.tall * .28, 0)), slow(t, .15, .21), -.15 * up, .18 * sin(t * 38) * (1 - eat)); V.m?.fade(eat * .99, '#6a7bff'); s.hold.s.setScalar(1 - .5 * shut); if (t > .24 && t < .64 && Math.random() < s.dt * 46) s.v.smoke('ink', p.clone().add(v3((Math.random() - .5) * .8, -V.tall * Math.random() * .7, (Math.random() - .5) * .8)), { size: 1.3, grow: 1.7, life: .8, color: '#04050f', alpha: .9, rise: .5, heat: s.hue.c, power: .7, turn: Math.random() * 6 });
    s.cue(.15, () => s.snd('hiss', .9, .6)); s.cue(.26, () => { s.snd('whisper', 1, .6); s.v.ground('void', s.from.clone().setY(.1), 3, s.hue.c, 2); }); s.cue(.64, () => { s.v.smoke('ink', p, { size: 4, grow: 1.7, life: 1.1, color: s.hue.dark, heat: s.hue.c, power: 2.4 }); s.v.gather(p, s.hue.c, 2.4, .3, 50); s.v.ripple(p, 5, -.8); s.snd('curse', .8, .7); }); void K;
  },
  // Head down, horn in, up and over: tossed high, and the forefeet are waiting where it lands.
  GnophKeh(s) {
    const { t, rig, V } = s, low = slow(t, 0, .16), toss = pop(t, .18, .32), rear = slow(t, .34, .5), stomp = hit(t, .5, .58), back = slow(t, .76, 1); bow(rig, 46 * low * (1 - toss) - 26 * max(toss * (1 - rear), rear) * (1 - stomp) + 44 * stomp * (1 - back), 0, 30 * low * (1 - toss) - 26 * toss * (1 - rear)); s.body({ lean: 12 * low * (1 - toss) - 10 * rear * (1 - stomp) + 14 * stomp * (1 - back), y: .05 * rear * (1 - stomp), f: .08 * low * (1 - back) });
    for (const d of ['L', 'R'] as const) { const q = d === 'L' ? .1 : -.1; rig.reach(d, s.at(.2, .95, q).lerp(s.from.clone().setY(.4).add(s.at(0, 0, q * .6).sub(s.at(0, 0))), stomp), rear * (1 - back)); } const q = clamp((t - .2) / .36), h = 4 * q * (1 - q) * (s.K.tall * .75); s.hold.k = t > .16 ? 1 : 0; s.hold.p.copy(s.from).setY(max(0, h)); s.hold.r.set(q < 1 ? -q * 7 : -1.5, V.ang, .6 * q); if (t > .575) { s.hold.s.set(1.25, .5, 1.25); s.hold.p.setY(.2); } s.flail(.18, .5);
    s.cue(.06, () => s.snd('troll', .9, .8)); s.cue(.19, () => { gore(s, s.from.clone().setY(V.tall * .6), .8); s.snd('stab', 1, .8); }); s.cue(.36, () => s.snd('whoosh', .7, .7)); s.cue(.578, () => { thump(s, s.from, 4.2); gore(s, s.from.clone().setY(.6), 1.5); s.snd('slam', 1, .75); });
  },
  // Falls on it and closes. Something struggles inside for a while.
  Dweller(s) { wave(s, 1.05); },
};
LEFT.FlyingPolyp = LEFT.GnophKeh = true;
function wave(s: Stage, much: number) {
  const { t, rig, V, K } = s, rear = pop(t, 0, .36), fall = hit(t, .4, .52), chew = slow(t, .5, .56) * (1 - slow(t, .74, .86)), back = slow(t, .8, 1), b = sin(t * 46) * chew; bow(rig, (-34 * rear * (1 - fall) + 46 * fall * (1 - back)) * much, 9 * b, (-14 * rear * (1 - fall) + 20 * fall * (1 - back)) * much); s.body({ lean: (-13 * rear * (1 - fall) + 24 * fall * (1 - back)) * much, high: .13 * rear * (1 - fall) - .16 * fall * (1 - back) + .05 * b, wide: -.05 * rear * (1 - fall) + .13 * fall * (1 - back) - .04 * b, f: .2 * fall * (1 - back), roll: 3 * b });
  const cower = slow(t, .1, .36), in_ = slow(t, .47, .62); s.hold.k = 1; s.hold.p.copy(s.from).lerp(s.at(.12, .12), in_); s.hold.r.set(-.35 * cower + 1.4 * in_, V.ang, .4 * b); const c = 1 - .85 * in_; s.hold.s.set(c, (1 - .1 * cower) * c, c); s.flail(.08, .5);
  s.cue(.05, () => s.snd(K.tall > 5 ? 'growl' : 'wet', .8, .5)); s.cue(.38, () => s.snd('whoosh', .6, .5)); s.cue(.51, () => { const p = s.from.clone().setY(.1); s.v.ground('gore', p, 2.8, s.hue.dark, 4); s.v.dust(p, 3, '#4c463f', 8); s.v.smoke('ink', p.clone().setY(1), { size: 3.4, grow: 1.5, life: .9, color: s.hue.dark, heat: s.hue.c, power: 1.4 }); s.v.quake(.3); s.snd('slam', .7, .7); s.snd('wet', 1, .6); }); s.cue(.61, () => { gore(s, s.at(.3, .3), 1.4); s.snd('kill', .8, .6); }); s.cue(.7, () => gore(s, s.at(.34, .22), .6));
}

/** One finisher, from the first reach to the last breath. */
export class Grip {
  hold: Hold; private t = 0; private w = 1; private free = false; private cues = new Set<number>(); private from: V3; private kicked = 0;
  constructor(private kind: string, readonly killer: Body, readonly victim: Body, private v: Vfx, private hue: Hue, private snd: Stage['snd'], private near: boolean) { this.from = victim.root.position.clone(); this.from.y = max(0, this.from.y); this.hold = { p: this.from.clone(), r: new THREE.Euler(0, victim.ang, 0, 'YXZ'), s: v3(1, 1, 1), k: 0 }; }
  /** Let go. The killer straightens up; whoever held the victim lets the hold fade. */
  loose() { this.free = true; }
  /** t: 0 to 1. False once there is nothing left to pose. */
  tick(dt: number, t: number): boolean {
    const K = this.killer, V = this.victim, m = K.m; if (this.free) this.w -= dt * 4.5; else this.t = max(this.t, t); if (!m || this.w <= 0 || this.t >= 1) { this.rest(); return false; } t = this.t; const rig = m.rig, g = K.root.rotation.y, f = v3(sin(g), 0, cos(g)), side = v3(cos(g), 0, -sin(g)), base = K.root.position, tall = K.tall * K.root.scale.y, h = this.hold; h.s.set(1, 1, 1); const share = this.w * this.w * (3 - 2 * this.w);
    const s: Stage = { t, w: this.w, dt, rig: share > .999 ? rig : faint(rig, share), K, V, from: this.from, hold: h, v: this.v, hue: this.hue, snd: this.snd, at: (a, up, q = 0) => base.clone().addScaledVector(f, a * tall).addScaledVector(side, q * tall).setY(base.y + up * tall), hand: (d, r = .04) => m.bone(`${d}_Hand`, r), head: (r = 0) => m.bone('Head', r),
      cue: (at, fn) => { if (this.t >= at && !this.cues.has(at) && !this.free) { this.cues.add(at); if (this.near) fn(); } }, flail: (a, b) => { if (!this.free && t > a && t < b && (this.kicked -= dt) <= 0) { this.kicked = .34; V.m?.writhe(); } },
      body: (o) => { const k = share; m.root.position.set(0, (o.y ?? 0) * K.tall * k, (o.f ?? 0) * K.tall * k); m.root.rotation.set((o.lean ?? 0) * D * k, 0, (o.roll ?? 0) * D * k); m.root.scale.set(K.tall * (1 + (o.wide ?? 0) * k), K.tall * (1 + (o.high ?? 0) * k), K.tall * (1 + (o.wide ?? 0) * k)); m.root.updateMatrixWorld(true); },
      carry: (p, k, tilt = 0, roll = 0) => { h.k = 1; h.r.set(tilt * k, V.ang, roll * k); const up = v3(0, V.tall * .55, 0).applyEuler(h.r); h.p.copy(this.from).lerp(p.clone().sub(up), k); } };
    K.root.updateWorldMatrix(true, false); PLAY[this.kind]?.(s); m.root.updateMatrixWorld(true); return true;
  }
  private rest() { const m = this.killer.m; if (m) { m.root.position.set(0, 0, 0); m.root.rotation.set(0, 0, 0); m.root.scale.setScalar(this.killer.tall); } }
}
/** The same rig with every pose at part strength, for letting go. */
const faint = (r: Rig, k: number) => ({ turn: (n: string, x: number, y = 0, z = 0) => r.turn(n, x * k, y * k, z * k), reach: (d: 'L' | 'R', to: V3, w: number) => r.reach(d, to, w * k), has: (n: string) => r.has(n) }) as unknown as Rig;
/** Lay a hold over a figure that has already been put where the rules have it. */
const qa = new THREE.Quaternion();
export function lay(f: Body, h: Hold) { const r = f.root; r.position.lerp(h.p, h.k); r.quaternion.slerp(qa.setFromEuler(h.r), h.k); r.scale.multiply(v3(1, 1, 1).lerp(h.s, h.k)); }
