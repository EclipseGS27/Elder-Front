// What Acolytes do with their bodies while they work, made by hand over the idle clip. Each faction prays its own way and a ring keeps one beat,
// so a Gate that is earning can be told from a crowd that is only standing by it.
import * as THREE from 'three';
import type { Rig } from './finish';
import type { Faction } from '../src/sim/data';
import { v3, type V3 } from './vfx';

/** chant: earning at a Gate. rite: waking the god. raise: opening a Gate or putting up a building. */
export type Work = 'chant' | 'rite' | 'raise';
const { sin, cos, PI } = Math, D = PI / 180, TAU = PI * 2;
const clamp = (x: number) => Math.max(0, Math.min(1, x)), ease = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
/** Falls faster and faster and stops dead. */
const drop = (t: number, a: number, b: number) => clamp((t - a) / (b - a)) ** 3;
/** Seconds in one round of the prayer. */
export const BEAT: Record<Faction, number> = { GC: 4.4, CC: 2.8, BG: 2.6, YS: 5.2 };

interface Body { root: THREE.Object3D; tall: number }
export interface Pose { rig: Rig; f: Faction; work: Work; /** Seconds. */ t: number; /** Place in the ring, 0 to 1. */ seat: number; /** How far into it, 0 to 1. */ w: number }
/** Bend the back, spread over its joints. */
const bow = (r: Rig, deg: number, twist: number, lean: number, head: number) => { r.turn('Hip', deg * .14, 0, lean * .3); r.turn('Waist', deg * .22, twist * .25, lean * .3); r.turn('Spine01', deg * .34, twist * .4, lean * .25); r.turn('Spine02', deg * .3, twist * .35, lean * .15); r.turn('NeckTwist01', head * .4); r.turn('Head', head * .6, twist * .2, -lean * .5); };
/** Bend the knees and keep the feet where they are. Gives back how far the body sinks, in heights. */
const kneel = (r: Rig, deg: number) => { for (const s of ['L_', 'R_']) { r.turn(`${s}Thigh`, -deg); r.turn(`${s}Calf`, deg * 2); r.turn(`${s}Foot`, -deg); } return .5 * (1 - cos(deg * D)); };

const to = v3();
export function pray(b: Body, p: Pose) {
  const { rig, w } = p, hard = p.work === 'rite' ? 1 : 0, len = BEAT[p.f] * (hard ? .72 : 1), wave = p.f === 'GC' ? p.seat * .5 : p.seat * .03, n = p.t / len + wave, t = n - Math.floor(n), a = t * TAU;
  /** A point by the body, in heights: forward, up, to its left. */
  const at = (f: number, up: number, side: number) => b.root.localToWorld(to.set(side, up, f).multiplyScalar(b.tall)).clone(), arm = (s: 'L' | 'R', q: V3, k = 1) => rig.reach(s, q, w * k);
  let sink = 0; b.root.updateMatrixWorld(true); const grip = p.f === 'GC' ? undefined : rig.facing('R');
  if (p.work === 'raise') { // Palms out, pushing the thing into being, in slow heaves.
    const h = .5 - .5 * cos(p.t * TAU / 1.7 + p.seat * 1.4); bow(rig, (10 + 12 * h) * w, 0, 0, (-6 - 10 * h) * w); sink = kneel(rig, (10 + 12 * h) * w); arm('L', at(.34 + .12 * h, .7 + .12 * h, .13)); arm('R', at(.34 + .12 * h, .7 + .12 * h, -.13));
  } else if (p.f === 'GC') { // The tide: arms swell up and wide, then the whole body goes under. It runs round the ring as a wave.
    const up = ease(t, .02, .4) * (1 - ease(t, .55, .82)), low = ease(t, .56, .82) * (1 - ease(t, .9, 1)), sway = sin(a) * 6; bow(rig, (-14 * up + 40 * low + 4) * w, 0, sway * w, (-20 * up + 14 * low) * w); sink = kneel(rig, (4 + 26 * low) * w);
    const y = .42 + .72 * up - .08 * low, s = .3 + .1 * sin(up * PI) - .04 * up, f = .2 - .06 * up + .14 * low; arm('L', at(f, y, s)); arm('R', at(f, y, -s));
  } else if (p.f === 'CC') { // The candle is held up and never comes down; the free hand claws at the sky and the head will not keep still.
    const j = sin(a) * .5 + .5, snap = ease(t, .7, .76) * (1 - ease(t, .84, 1)), shake = snap * sin(p.t * 38) * 5; bow(rig, (-4 + 15 * j - 22 * snap) * w, (10 * sin(a) + shake) * w, shake * .6 * w, (-14 - 22 * snap) * w); sink = kneel(rig, (5 + 9 * j) * w);
    arm('R', at(.2 + .05 * j, 1.04 + .08 * snap, -.1)); arm('L', at(.3 - .12 * snap, .72 + .2 * (1 - j) + .3 * snap, .16 + .1 * snap));
  } else if (p.f === 'BG') { // The staff goes up slowly and comes down on the beat.
    const up = ease(t, .1, .52), hit = drop(t, .58, .68), back = ease(t, .8, 1), h = up * (1 - hit), k = hit * (1 - back); bow(rig, (6 - 22 * h + 40 * k) * w, (-8 * h + 6 * k) * w, 0, (-16 * h + 6 * k) * w); sink = kneel(rig, (6 + 28 * k) * w);
    arm('R', at(.24 + .04 * h, .56 + .46 * h - .1 * k, -.2)); arm('L', at(.14 + .16 * k, .62 + .46 * h - .2 * k, .26));
  } else { // The lantern swings overhead from side to side, as if to an audience, and every round ends in a courtier's bow.
    const s = sin(a), b2 = ease(t, .74, .84) * (1 - ease(t, .92, 1)); bow(rig, (-6 + 38 * b2) * w, 16 * s * (1 - b2) * w, -9 * s * (1 - b2) * w, (-10 + 18 * b2) * w); sink = kneel(rig, (4 + 14 * b2) * w);
    arm('R', at(.22 + .1 * b2, 1 - .12 * Math.abs(s) - .42 * b2, -.1 + .28 * s * (1 - b2) - .16 * b2)); arm('L', at(.16 - .06 * b2, .74 - .16 * s - .2 * b2, .34 + .08 * b2));
  }
  rig.hold('R', grip, w * .92); b.root.position.y -= sink * b.tall * b.root.scale.y; b.root.updateMatrixWorld(true);
  return n;
}
/** Part of the round at which the blow lands or the voices swell. */
export const PEAK: Record<Faction, number> = { GC: .42, CC: .74, BG: .67, YS: .25 };
