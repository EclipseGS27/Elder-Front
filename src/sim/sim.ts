// The whole game with no screen: 20 steps a second, the same result on every machine from the same orders.
// Only + - * / and sqrt touch positions, because browsers disagree about sine and friends. No Math.random and no clock in here.
import { sq, BUILDS, FACTIONS, FINISH, GOD, OMENS, OMEN_AT, ROSTER, RULES, UNITS, buildCost, buildName, doomGates, type BuildKind, type Faction, type UnitType, EYE, RELIQUARY } from './data';
import type { MapDef } from './map';
import { Paths } from './path';
import { TRICKS } from './tricks';
import { tickZones, type Zone } from './omens';
import { think, type Level, type Mind } from './bot';
import { able, applaud, berth, earn, lendHand, everySecond, everyStep, masks, mend, omenOpen, reserveSup, shallows, shoal, sight, sink, standing, strength, summon, surface, unfold, type Brew } from './ways';
import { everyLore, faded, fallen, learn, struck, tricked, warded, wisdom } from './lore';
import { arise, cast, everyGiant, hasGiant, smothered, stepGiant, type Later } from './giants';

export type OrderKind = 'idle' | 'move' | 'amove' | 'attack' | 'hold' | 'chant' | 'claim' | 'build' | 'ritual' | 'cave' | 'dash' | 'haul' | 'ferry' | 'cell' | 'unfold' | 'flee' | 'charge' | 'sweep';
/** Whom an attack on an area goes for first. */
export type Prey = 'any' | 'cult' | 'small' | 'big' | 'fly' | 'build';
export const PREY: Prey[] = ['any', 'cult', 'small', 'big', 'fly', 'build'];
export interface Order { k: OrderKind; x?: number; y?: number; id?: number; sx?: number; sy?: number; n?: number; /** Whom a sweep goes for first. */ want?: Prey; /** Where it stood when last looked at, to tell when it is stuck in a crowd. */ px?: number; py?: number }
export interface Unit {
  /** The corner it is walking to, what for, on which map, and when to look again. */ wx: number; wy: number; wk: number; wv: number; wt: number; /** Which side it passes whoever stands in the way, until when, how long it has been held up, and until when it waits. */ side: number; sideT: number; bump: number; rest: number; /** Squeezing through a gap narrower than itself, until then. */ tight: number;
  e: 'u'; id: number; t: UnitType; o: number; x: number; y: number; fx: number; fy: number; hp: number; max: number; ord: Order; q: Order[]; tgt: number; cd: number; hit: number; hitId: number;
  trick: number; stun: number; root: number; slow: number; slowK: number; sleep: number; mad: number; flee: number; flx: number; fly: number; hide: number; guard: number; haste: number; taunt: number; tauntBy: number;
  grow: number; copy: number; seen: number; vx: number; vy: number; stuck: number; hurt: number; away: number; carry: { t: UnitType; o: number; hp: number }[]; brood: number; /** When a raised Undead falls apart. */ crumble: number; /** The building a pilgrim carries. */ load: BuildKind | null; /** Killing something in its grip until this step, what it holds, and when it may do so again. */ fin: number; finId: number; finNext: number; /** Held in a killer's grip until this step. */ held: number;
  /** Gnoph-Keh: seconds grown. The Dweller: the dead inside it. */ age: number; size: number;
  /** In the air until this step, and its flight for each step. */ hop: number; hvx: number; hvy: number; /** When it may leap again. */ leap: number; /** Sick with spores: whose, plus one, and until when. */ spore: number; sporeT: number; /** Walking in its sleep to this player's Gate, plus one. */ lure: number;
}
export interface Build { e: 'b'; id: number; k: BuildKind; o: number; x: number; y: number; hp: number; max: number; done: number; on: boolean; busy: number; cd: number; seen: number; known: number; walk: { x: number; y: number } | null; prog: number; ritual: number; ritualHad: boolean; next: number; hurt: number; shown: boolean; born: number; /** Keeps summoning this, and sends it there. */ auto: UnitType | null; rally: { x: number; y: number } | null }
export interface Gate { e: 'g'; id: number; site: number; x: number; y: number; o: number; hp: number; max: number; done: number; capBy: number; cap: number; r: number; hidden: boolean; seen: number; known: number; wet: boolean; count: number; born: number; cell: number; pay: number; /** Seconds a cell has gone unwatched. */ sap: number; /** Its Eye stands. */ eye: boolean }
export interface Circle { e: 'c'; home: number; id: number; o: number; t: UnitType; x: number; y: number; hp: number; max: number; at: number; time: number; by: number; seen: number }
export type Ent = Unit | Build | Gate | Circle;
export interface Player {
  f: Faction; team: number; bot: Mind | null; name: string; power: number; doom: number; omens: number[]; sup: number; supMax: number; alive: boolean; homeless: number; gods: number; /** Yellow Sign: every death watched. */ seen: number; deep: Brew[]; boil: { x: number; y: number; at: number } | null; /** The secrets this player knows; what is gathered towards the next one; all that was ever earned; and the three on offer. */ arts: string[]; lore: number; loreAll: number; offer: string[]; /** Creatures use tricks by themselves, and idle Acolytes find work. */ help: boolean; /** Cthulhu has come back once. */ reformed: boolean;
  n: { kills: number; lost: number; cult: number; caught: number; lostCult: number; raised: number; spoiled: number; ate: number; gave: number; made: number; claps: number };
}
export type Cmd =
  | { p: number; c: 'order'; u: number[]; o: Order; q?: boolean } | { p: number; c: 'trick'; u: number[]; x: number; y: number; id?: number } 
  | { p: number; c: 'surface'; x: number; y: number } | { p: number; c: 'build'; k: BuildKind; x: number; y: number } | { p: number; c: 'scrap'; id: number } | { p: number; c: 'summon'; t: UnitType } | { p: number; c: 'unsummon'; id: number }
  | { p: number; c: 'omen'; i: number; x: number; y: number } | { p: number; c: 'ritual' } | { p: number; c: 'shelter'; id: number; on: boolean } | { p: number; c: 'walk'; id: number; x: number; y: number }
  /** Only the server sends this one: a computer takes a player's place, or gives it back. */ | { p: number; c: 'seat'; bot: Level | null; name: string }
  | { p: number; c: 'learn'; id: string } | { p: number; c: 'auto'; id: number; t: UnitType | null } | { p: number; c: 'rally'; id: number; x?: number; y?: number };
export type Ev = { k: string; x?: number; y?: number; id?: number; id2?: number; o?: number; t?: string; n?: number; x2?: number; y2?: number };
export interface Seat { f: Faction; team: number; bot?: Level; name?: string; help?: boolean }
interface Shot { at: number; from: number; to: number; dmg: number; splash: number; o: number; air: boolean; x: number; y: number }
export interface Spot { x: number; y: number; r: number; max: number; o: number; keep: boolean; kind: 'gate' | 'spoil' | 'tree' | 'heart' | 'isle'; id: number }
export const T = RULES.tick, S2 = 2; // S2: metres per cell of the sight and corruption grids
/** Directions of a sunflower's seeds: k spots at root k metres fill a disc evenly. */
const SPIN: [number, number][] = [[1, 0]]; for (let i = 1; i < 400; i++) { const [x, y] = SPIN[i - 1]; SPIN.push([x * -.7373688780783197 - y * .6754902942615238, x * .6754902942615238 + y * -.7373688780783197]); }
const d2 = (ax: number, ay: number, bx: number, by: number) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.sqrt(d2(a.x, a.y, b.x, b.y));

export class Sim {
  tick = 0; ents = new Map<number, Ent>(); units: Unit[] = []; builds: Build[] = []; gates: Gate[] = []; circles: Circle[] = []; players: Player[] = []; spots: Spot[] = []; zones: Zone[] = []; corpses: { x: number; y: number; t: UnitType; o: number; until: number }[] = [];
  later: Later[] = []; /** High tide everywhere until this step, whatever the moon says. */ swell = 0;
  ev: Ev[] = []; winner = -1; need: number; sides: number; paths: Paths; occ: Int32Array; land: Uint8Array;
  /** High tide now? Only when Great Cthulhu is in the match. */ high = false; tides = false; shore: Uint8Array;
  readonly gw: number; readonly gh: number; stain: Uint8Array; edge: Uint8Array; vis: Uint8Array[]; been: Uint8Array[];
  private ids = 1; private seed: number; private cmds: Cmd[] = []; private shots: Shot[] = []; private head: Int32Array; private link: Int32Array = new Int32Array(1024); private hw: number; private hh: number;
  constructor(readonly map: MapDef, seats: Seat[], seed = 1) {
    this.seed = seed >>> 0; const { w, h } = map; this.land = map.land.slice(); this.tides = seats.some((s) => s.f === 'GC'); this.shore = shallows(w, h, this.land); this.occ = new Int32Array(w * h); this.paths = new Paths(w, h, this.land, this.occ);
    this.gw = Math.ceil(w / S2); this.gh = Math.ceil(h / S2); const n = this.gw * this.gh; this.stain = new Uint8Array(n); this.edge = new Uint8Array(n); this.hw = Math.ceil(w / 4); this.hh = Math.ceil(h / 4); this.head = new Int32Array(this.hw * this.hh);
    const teams = Math.max(...seats.map((s) => s.team)) + 1; this.vis = Array.from({ length: teams }, () => new Uint8Array(n)); this.been = Array.from({ length: teams }, () => new Uint8Array(n));
    this.sides = new Set(seats.map((s) => s.team)).size; this.need = doomGates(seats.length, this.sides);
    for (const s of map.sites) { let wet = false; for (let y = -16; y <= 16 && !wet; y++) for (let x = -16; x <= 16; x++) if (x * x + y * y < 256 && this.landAt(s.x + x, s.y + y) === 1) { wet = true; break; } const g: Gate = { e: 'g', id: this.ids++, site: this.gates.length, x: s.x, y: s.y, o: -1, hp: 0, max: RULES.gateHp, done: 0, capBy: -1, cap: 0, r: 0, hidden: false, seen: 0, known: 0, wet, count: 0, born: 0, cell: 0, pay: 0, sap: 0, eye: false }; this.gates.push(g); this.ents.set(g.id, g); this.block(s.x, s.y, 3, g.id); }
    seats.forEach((s, i) => {
      this.players.push({ f: s.f, team: s.team, bot: s.bot ? this.mind(s.bot) : null, name: s.name ?? FACTIONS[s.f].name, power: RULES.startPower, doom: 0, omens: [0, 0, 0], sup: 0, supMax: 0, alive: true, homeless: 0, gods: 0, seen: 0, deep: [], boil: null, arts: [], lore: 0, loreAll: 0, offer: [], help: !!s.help, reformed: false, n: { kills: 0, lost: 0, cult: 0, caught: 0, lostCult: 0, raised: 0, spoiled: 0, ate: 0, gave: 0, made: 0, claps: 0 } });
      const at = map.starts[i], g = this.gates[at.site]; this.addBuild('heart', i, at.x, at.y, 1); g.o = i; g.hp = g.max; g.done = 1; g.r = 14; this.spots.push({ x: g.x, y: g.y, r: 14, max: RULES.stain, o: i, keep: true, kind: 'gate', id: g.id });
      for (let k = 0; k < RULES.firstCult; k++) { const u = this.addUnit('Acolyte', i, g.x + (k % 2 ? 2.4 : -2.4) * (k < 4 ? 1 : 1.9), g.y + (k % 4 < 2 ? 2.4 : -2.4)); u.ord = k < RULES.chanters ? { k: 'chant', id: g.id } : { k: 'idle' }; }
    });
    this.spread(); this.look();
  }
  // ------------------------------------------------------------------ small helpers
  rnd() { this.seed = (this.seed + 0x6d2b79f5) | 0; let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  private mind(level: Level): Mind { return { level, plan: '', target: -1, wave: 0, fell: 0, next: 0, band: [], home: 0 }; }
  send(c: Cmd) { this.cmds.push(c); }
  /** Has this player learned that secret? */
  knows(o: number, id: string) { return o >= 0 && this.players[o].arts.includes(id); }
  /** Only the lesson shortens this. */ riteK = 1;
  riteTicks(_o: number) { return RULES.riteTime * T * this.riteK; }
  omenR(o: number, i: number) { return OMENS[this.players[o].f][i].r; }
  /** Throws a creature through the air to a place, or as far as the first wall. */
  hurl(u: Unit, x: number, y: number, v: number, stun = true) { if (u.hop > this.tick || u.away || u.held > this.tick) return; const d = Math.sqrt(d2(u.x, u.y, x, y)), n = Math.max(4, Math.round(d / v * T)); this.release(u); u.hit = 0; u.hop = this.tick + n; u.hvx = (x - u.x) / n; u.hvy = (y - u.y) / n; if (stun) u.stun = Math.max(u.stun, u.hop + 8); this.ev.push({ k: 'hurl', id: u.id, x: u.x, y: u.y, x2: x, y2: y, o: u.o, n: n / T }); }
  /** A free creature waits below for Great Cthulhu. */
  gift(o: number, t: UnitType) { const p = this.players[o]; if (p.sup + UNITS[t].sup > p.supMax) return; p.deep.push({ id: this.ids++, t, at: 1, time: 1, by: 0 }); this.count(); }
  seize(g: Gate, o: number) { this.loseGate(g, -1); this.winGate(g, o); }
  ally(a: number, b: number) { return a === b || (a >= 0 && b >= 0 && this.players[a].team === this.players[b].team); }
  bit(o: number) { return o < 0 ? 0 : 1 << this.players[o].team; }
  sees(o: number, e: { seen: number; o: number }) { return this.ally(o, e.o) || o < 0 || (e.seen & this.bit(o)) !== 0; }
  landAt(x: number, y: number) { const { w, h } = this.map; return x < 0 || y < 0 || x >= w || y >= h ? 2 : this.land[(y | 0) * w + (x | 0)]; }
  wet(x: number, y: number) { const l = this.landAt(x, y); if (l === 1) return true; if (l === 0) for (const z of this.zones) if (z.k === 'flood' && d2(x, y, z.x, z.y) < z.r * z.r) return true; return l === 0 && this.high && shoal(this, x, y); }
  shut(x: number, y: number) { const { w, h } = this.map; if (x < 0 || y < 0 || x >= w || y >= h) return true; const i = (y | 0) * w + (x | 0); return this.land[i] === 2 || this.occ[i] !== 0; }
  cell(x: number, y: number) { return Math.max(0, Math.min(this.gh - 1, (y / S2) | 0)) * this.gw + Math.max(0, Math.min(this.gw - 1, (x / S2) | 0)); }
  stainAt(x: number, y: number) { return this.stain[this.cell(x, y)] - 1; }
  lit(o: number, x: number, y: number) { return this.vis[this.players[o].team][this.cell(x, y)] > 0; }
  holds(o: number) { return this.gates.reduce((n, g) => n + (g.o === o && g.done >= 1 ? 1 : 0), 0); }
  working(o: number, k: BuildKind) { return this.builds.some((b) => b.o === o && b.k === k && b.done >= 1 && b.on && !b.walk); }
  owns(o: number, k: BuildKind) { return this.builds.some((b) => b.o === o && b.k === k && b.done >= 1); }
  unitCost(o: number, t: UnitType) { const d = UNITS[t]; return Math.round(d.cost * (this.knows(o, 'ThousandYoung') && !d.worker && !d.god ? .9 : 1)); }
  ritualCost(o: number) { const p = this.players[o]; return UNITS[GOD[p.f]].cost; }
  priceOf(o: number, k: BuildKind) { return buildCost(k, this.players[o].f); }
  radius(e: Ent) { return e.e === 'u' ? UNITS[e.t].r * e.size * (1 + e.grow * .12) : e.e === 'b' ? BUILDS[e.k].size * .5 : e.e === 'g' ? 1.8 : .8; }
  gap(a: Ent, b: Ent) { return dist(a, b) - this.radius(a) - this.radius(b); }
  /** The ground a building stands on; a Heart has its Reliquary beside it. */
  private foot(b: Build, id: number) { this.block(b.x, b.y, BUILDS[b.k].size, id); if (b.k === 'heart') this.block(b.x + RELIQUARY.x, b.y + RELIQUARY.y, RELIQUARY.size, id); }
  block(x: number, y: number, s: number, id: number) { const { w } = this.map, x0 = Math.round(x - s / 2), y0 = Math.round(y - s / 2); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) this.occ[(y0 + j) * w + x0 + i] = id; this.paths.changed(); }
  addUnit(t: UnitType, o: number, x: number, y: number): Unit {
    const d = UNITS[t], c = this.map.w / 2, k = Math.sqrt(d2(x, y, c, this.map.h / 2)) || 1, u: Unit = { e: 'u', id: this.ids++, t, o, x, y, fx: (c - x) / k, fy: (this.map.h / 2 - y) / k, hp: d.hp, max: d.hp, ord: { k: 'idle' }, q: [], tgt: 0, cd: 0, hit: 0, hitId: 0, trick: this.tick, stun: 0, root: 0, slow: 0, slowK: 1, sleep: 0, mad: 0, flee: 0, flx: 0, fly: 0, hide: 0, guard: 0, haste: 0, taunt: 0, tauntBy: 0, grow: 0, copy: 0, seen: 0, vx: 0, vy: 0, stuck: 0, hurt: -999, away: 0, carry: [], brood: 0, crumble: 0, load: null, fin: 0, finId: 0, finNext: 0, held: 0, age: 0, size: t === 'GnophKeh' ? .82 : 1, hop: 0, hvx: 0, hvy: 0, leap: 0, spore: 0, sporeT: 0, lure: 0, wx: 0, wy: 0, wk: -1, wv: -1, wt: 0, side: 0, sideT: 0, bump: 0, rest: 0, tight: 0 };
    this.units.push(u); this.ents.set(u.id, u); if (o >= 0) this.players[o].n.made++; return u;
  }
  addBuild(k: BuildKind, o: number, x: number, y: number, done: number): Build {
    const d = BUILDS[k], f = this.players[o]?.f, full = d.hp * (f === 'GC' && k === 'ward' ? 1.6 : 1), b: Build = { e: 'b', id: this.ids++, k, o, x, y, hp: done >= 1 ? full : full * (f === 'BG' ? .1 : .15), max: full, done, born: this.tick, on: true, busy: 0, cd: 0, seen: 0, known: 0, walk: null, prog: 0, ritual: 0, ritualHad: false, next: this.tick + 25 * T, hurt: -999, shown: false, auto: null, rally: null };
    this.builds.push(b); this.ents.set(b.id, b); this.foot(b, b.id); if (done >= 1) this.finished(b); return b;
  }
  private finished(b: Build) { b.done = 1; b.born = this.tick; if (b.k === 'heart') this.spots.push({ x: b.x, y: b.y, r: 12, max: RULES.heartStain, o: b.o, keep: true, kind: 'heart', id: b.id }); else if (this.players[b.o]?.f === 'BG') this.spots.push({ x: b.x, y: b.y, r: 3, max: 11, o: b.o, keep: true, kind: 'tree', id: b.id }); this.ev.push({ k: 'built', id: b.id, x: b.x, y: b.y, o: b.o, t: b.k }); }
  ground(x: number, y: number, r: number, o: number, kind: Spot['kind'] = 'spoil') { this.spots.push({ x, y, r: 2, max: r, o, keep: true, kind, id: 0 }); }

  // ------------------------------------------------------------------ what the rules allow; the screen and the bots ask these
  why(p: number, k: BuildKind): string { const pl = this.players[p], d = BUILDS[k]; if (k === 'heart') return 'There is only one Heart'; if (!this.builds.some((b) => b.o === p && b.k === 'heart' && b.done >= 1 && !b.walk)) return 'Needs a standing Heart'; if (d.needs && !this.owns(p, d.needs)) return `Needs a ${BUILDS[d.needs].name}`; return pl.power < buildCost(k, pl.f) ? 'Not enough Power' : ''; }
  fits(p: number, k: BuildKind, x: number, y: number, ignore = 0): boolean {
    const s = BUILDS[k].size, f = this.players[p].f, { w, h } = this.map, x0 = Math.round(x - s / 2), y0 = Math.round(y - s / 2); if (x0 < 2 || y0 < 2 || x0 + s > w - 2 || y0 + s > h - 2) return false;
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const n = (y0 + j) * w + x0 + i; if (this.land[n] === 2 || (this.occ[n] !== 0 && this.occ[n] !== ignore) || (this.land[n] === 1 && f !== 'GC')) return false; }
    for (const g of this.gates) if (Math.abs(g.x - x) < s / 2 + 5 && Math.abs(g.y - y) < s / 2 + 5) return false;
    for (const u of this.units) if (!this.ally(u.o, p) && !UNITS[u.t].fly && this.sees(p, u) && Math.abs(u.x - x) < s / 2 + 1 && Math.abs(u.y - y) < s / 2 + 1) return false;
    if (f === 'CC') return this.been[this.players[p].team][this.cell(x, y)] > 0; if (!this.lit(p, x, y)) return false;
    const c = [[x, y], [x0 + .5, y0 + .5], [x0 + s - .5, y0 + .5], [x0 + .5, y0 + s - .5], [x0 + s - .5, y0 + s - .5]]; return c.every(([a, b]) => this.stainAt(a, b) === p && !this.edge[this.cell(a, b)]);
  }
  whyUnit(p: number, t: UnitType): string { const pl = this.players[p], d = UNITS[t]; if (d.god) return 'Woken at the Altar'; if (d.meek) return 'Not summoned'; if (!this.owns(p, d.from)) return `Needs a ${buildName(d.from, pl.f)}`; if (t === 'KingInYellow' && (this.units.some((u) => u.o === p && u.t === t) || this.circles.some((c) => c.o === p && c.t === t))) return 'Only one King'; if (d.giant && hasGiant(this, p)) return 'Only one at a time'; if (d.giant && wisdom(this, p) < RULES.giantAt) return `Needs ${RULES.giantAt} secrets`; if (!this.builds.some((b) => b.o === p && able(this, b, t))) return 'Its building is not ready'; if (pl.sup + d.sup > pl.supMax) return 'Not enough supply: take more Gates'; if (pl.power < this.unitCost(p, t)) return 'Not enough Power'; if (!this.builds.some((b) => b.o === p && b.on && able(this, b, t))) return 'Its building has stopped working'; return (pl.f === 'GC' && t !== 'Acolyte') || berth(this, p, t) ? '' : 'Enemies are too close'; }
  canCircle(p: number, x: number, y: number) { if (this.shut(x, y)) return false; if (this.players[p].f === 'CC') { if (!this.lit(p, x, y) || !(this.builds.some((b) => b.o === p && b.done >= 1 && d2(b.x, b.y, x, y) < sq(BUILDS[b.k].size / 2 + 7)) || this.gates.some((g) => g.o === p && g.done >= 1 && d2(g.x, g.y, x, y) < 81))) return false; } else if (this.stainAt(x, y) !== p || this.edge[this.cell(x, y)]) return false; for (const u of this.units) if (!this.ally(u.o, p) && this.sees(p, u) && d2(u.x, u.y, x, y) < sq(RULES.circleClear)) return false; return true; }
  whyRitual(p: number): string { const pl = this.players[p]; if (!this.owns(p, 'altar')) return 'Needs an Altar'; if (this.units.some((u) => u.o === p && UNITS[u.t].god && !u.copy)) return 'Your god already walks'; if (this.builds.some((b) => b.o === p && b.ritual > 0)) return 'The ritual has begun'; if (this.later.some((l) => l.k === 'reform' && l.o === p)) return 'He is already taking shape again'; if (wisdom(this, p) < RULES.ritualAt) return `Needs ${RULES.ritualAt} secrets`; if (this.units.filter((u) => u.o === p && u.t === 'Acolyte' && !u.copy).length < RULES.ritualBy) return `Needs ${RULES.ritualBy} Acolytes`; if (pl.power < this.ritualCost(p)) return `Needs ${this.ritualCost(p)} Power`; return ''; }
  whyOmen(p: number, i: number): string { const pl = this.players[p]; if (!omenOpen(this, p, i)) return `Needs ${OMEN_AT[i]} ${OMEN_AT[i] === 1 ? 'secret' : 'secrets'}`; if (pl.omens[i] > this.tick) return `Ready in ${Math.ceil((pl.omens[i] - this.tick) / T)} s`; return ''; }

  // ------------------------------------------------------------------ orders
  private obey(c: Cmd) {
    const pl = this.players[c.p]; if (!pl?.alive) return; const mine = (id: number) => { const u = this.ents.get(id); return u?.e === 'u' && u.o === c.p && !u.copy ? u : u?.e === 'u' && u.o === c.p ? u : null; };
    if (c.c === 'order') {
      const us = c.u.map(mine).filter((u): u is Unit => !!u && u.ord.k !== 'flee'), slots = this.slots(us, c.o);
      if (c.o.k === 'flee') { for (const u of us) this.flee(u); return; } us.forEach((u, i) => { let o: Order = { ...c.o }; const d = UNITS[u.t]; if (u.t === 'Cell') return; if (u.t === 'Pilgrim') { if (o.x === undefined || !u.load) return; const [a, b] = this.snap(u.load, o.x, o.y!); if (this.fits(c.p, u.load, a, b)) this.give(u, { k: 'unfold', x: a, y: b }); return; } if (['chant', 'claim', 'build', 'ritual'].includes(o.k) && !d.worker) { const g = this.ents.get(o.id!); o = g?.e === 'g' && g.o >= 0 && !this.ally(g.o, u.o) ? { k: 'attack', id: g.id } : { k: 'amove', x: g?.x ?? u.x, y: (g?.y ?? u.y) + 4 }; }
        if (o.x !== undefined && (o.k === 'move' || o.k === 'amove' || o.k === 'sweep')) { o.sx = slots[i][0]; o.sy = slots[i][1]; }
        if (c.q && u.ord.k !== 'idle') u.q.push(o); else { if (u.ord.k === 'haul' || u.ord.k === 'ferry') this.drop(u); u.q = []; this.give(u, o); } });
    } else if (c.c === 'trick') {
      const all = c.u.map(mine).filter((u): u is Unit => !!u && this.trickReady(u)); let best: Unit | null = null, bd = 1e9; const t = c.id ? this.ents.get(c.id) : undefined; for (const u of all) { const d = d2(u.x, u.y, t?.x ?? c.x, t?.y ?? c.y); if (d < bd) { bd = d; best = u; } } if (best) this.useTrick(best, c.x, c.y, t);
    } else if (c.c === 'surface') surface(this, c.p, c.x, c.y);
    else if (c.c === 'build') {
      if (this.why(c.p, c.k) || !this.fits(c.p, c.k, c.x, c.y)) return; pl.power -= buildCost(c.k, pl.f); if (pl.f === 'CC') { const h = this.builds.find((b) => b.o === c.p && b.k === 'heart' && b.done >= 1 && !b.walk)!, [x, y] = this.snap(c.k, c.x, c.y), l = Math.sqrt(d2(x, y, h.x, h.y)) || 1, u = this.addUnit('Pilgrim', c.p, h.x + (x - h.x) / l * 5.6, h.y + (y - h.y) / l * 5.6); u.load = c.k; u.ord = { k: 'unfold', x, y }; this.ev.push({ k: 'pilgrim', id: u.id, x: u.x, y: u.y, o: c.p }); return; } const b = this.addBuild(c.k, c.p, ...this.snap(c.k, c.x, c.y), .01);
      if (pl.f === 'YS') this.units.filter((u) => u.o === c.p && u.t === 'Acolyte' && u.ord.k !== 'ritual' && u.ord.k !== 'claim' && u.ord.k !== 'build').sort((a, z) => dist(a, b) - dist(z, b) || a.id - z.id).slice(0, 3).forEach((u) => { u.q = u.ord.k === 'chant' ? [u.ord] : []; this.give(u, { k: 'build', id: b.id }); });
    } else if (c.c === 'scrap') { const b = this.ents.get(c.id); if (b?.e === 'u' && b.t === 'Pilgrim' && b.o === c.p) { pl.power += Math.round(buildCost(b.load!, pl.f) * .75); this.kill(b, -1, null, true); } if (b?.e === 'b' && b.o === c.p && (b.k !== 'heart' || b.done < 1)) { pl.power += Math.round(buildCost(b.k, pl.f) * (b.done < 1 ? .75 : .4)); this.removeBuild(b); this.ev.push({ k: 'fall', x: b.x, y: b.y, o: b.o, t: b.k, id: b.id }); } }
    else if (c.c === 'summon') summon(this, c.p, c.t);
    else if (c.c === 'unsummon') { const i = pl.deep.findIndex((d) => d.id === c.id); if (i >= 0) { const d = pl.deep[i], b = this.ents.get(d.by); if (b?.e === 'b') b.busy = 0; pl.deep.splice(i, 1); pl.power += this.unitCost(c.p, d.t); this.count(); return; } const k = this.ents.get(c.id); if (k?.e === 'c' && k.o === c.p) { pl.power += this.unitCost(c.p, k.t); this.removeCircle(k); } }
    else if (c.c === 'omen') { if (this.whyOmen(c.p, c.i) || (!this.lit(c.p, c.x, c.y) && !(pl.f === 'YS' && c.i === 0)) || (c.i === 2 ? pl.f === 'BG' && this.shut(c.x, c.y) : !cast(this, c.p, c.i, c.x, c.y))) return; pl.omens[c.i] = this.tick + OMENS[pl.f][c.i].cd * T; if (c.i === 2) { this.later.push({ k: 'omen', at: this.tick + Math.round(RULES.omenWarn * T), o: c.p, i: 2, x: c.x, y: c.y, r: this.omenR(c.p, 2) }); this.ev.push({ k: 'omenwarn', x: c.x, y: c.y, o: c.p, n: this.omenR(c.p, 2), t: OMENS[pl.f][2].name }); } }
    else if (c.c === 'seat') { pl.bot = c.bot ? this.mind(c.bot) : null; pl.help = !c.bot; pl.name = c.name; this.ev.push({ k: 'seat', o: c.p, n: c.bot ? 1 : 0 }); }
    else if (c.c === 'learn') learn(this, c.p, c.id);
    else if (c.c === 'ritual') { if (this.whyRitual(c.p)) return; const a = this.builds.find((b) => b.o === c.p && b.k === 'altar' && b.done >= 1 && !b.walk); if (!a) return; pl.power -= this.ritualCost(c.p); a.ritual = 1; a.ritualHad = false; this.units.filter((u) => u.o === c.p && u.t === 'Acolyte' && !u.copy).sort((x, y) => dist(x, a) - dist(y, a) || x.id - y.id).slice(0, RULES.ritualBy).forEach((u) => { u.q = []; this.give(u, { k: 'ritual', id: a.id }); });
      this.ev.push({ k: 'ritual', x: a.x, y: a.y, o: c.p, id: a.id }); }
    else if (c.c === 'shelter') { const g = this.ents.get(c.id); if (g?.e === 'g' && g.o === c.p) g.hidden = c.on; }
    else if (c.c === 'auto') { const b = this.ents.get(c.id); if (b?.e === 'b' && b.o === c.p) b.auto = c.t && ROSTER[pl.f].includes(c.t) && UNITS[c.t].from === b.k && !UNITS[c.t].god ? c.t : null; }
    else if (c.c === 'rally') { const b = this.ents.get(c.id); if (b?.e === 'b' && b.o === c.p) b.rally = c.x === undefined || c.y === undefined || d2(c.x, c.y, b.x, b.y) < 16 ? null : { x: Math.max(3, Math.min(this.map.w - 3, c.x)), y: Math.max(3, Math.min(this.map.h - 3, c.y)) }; }
    else if (c.c === 'walk') { const b = this.ents.get(c.id); if (b?.e === 'b' && b.o === c.p && b.done >= 1 && !b.ritual && pl.f === 'YS' && this.landAt(c.x, c.y) === 0) { if (!b.walk) { this.foot(b, 0); for (const s of this.spots) if (s.id === b.id) s.keep = false; this.ev.push({ k: 'uproot', id: b.id, x: b.x, y: b.y, o: b.o }); } b.walk = { x: c.x, y: c.y }; } }
  }
  /** Pays for a creature of Great Cthulhu's reserve. */
  brew(o: number, t: UnitType) { const p = this.players[o]; p.power -= this.unitCost(o, t); p.deep.push({ id: this.ids++, t, at: 0, time: 0, by: 0 }); this.count(); }
  /** Opens a summoning circle and pays for it. A circle with a home is served only by that building. */
  call(o: number, t: UnitType, x: number, y: number, home: number) { this.players[o].power -= this.unitCost(o, t); const k: Circle = { e: 'c', id: this.ids++, o, t, x, y, hp: RULES.circleHp, max: RULES.circleHp, at: 0, time: 0, by: 0, seen: 0, home }; this.circles.push(k); this.ents.set(k.id, k); this.count(); this.ev.push({ k: 'circle', x, y, o, id: k.id }); }
  snap(k: BuildKind, x: number, y: number): [number, number] { const s = BUILDS[k].size; return [Math.round(x - s / 2) + s / 2, Math.round(y - s / 2) + s / 2]; }
  /** Places for a group round a point, so they do not all fight for one spot. */
  /** A place for each of them round the goal: fighters in front, shooters behind, nobody crossing over, and never behind a wall. */
  private slots(us: Unit[], o: Order): [number, number][] {
    if (o.x === undefined || !us.length) return us.map(() => [0, 0]); const walks = us.find((u) => !UNITS[u.t].fly); if (walks) [o.x, o.y] = this.footing(walks, o.x, o.y!); const gx = o.x, gy = o.y!; if (us.length < 2) return [[gx, gy]];
    let ax = 0, ay = 0; for (const u of us) { ax += u.x; ay += u.y; } ax = gx - ax / us.length; ay = gy - ay / us.length; const l = Math.sqrt(ax * ax + ay * ay) || 1; ax /= l; ay /= l;
    // each takes the room of its own body, so one giant does not spread the small ones over half the map
    const R = us.map((u) => UNITS[u.t].r + (us.length > 60 ? .2 : .35)), far = (u: Unit) => (UNITS[u.t].range > 3 ? 1 : 0), ahead = us.map((u) => ax * u.x + ay * u.y), across = us.map((u) => ax * u.y - ay * u.x), order = us.map((_, i) => i).sort((a, b) => far(us[a]) - far(us[b]) || R[b] - R[a] || ahead[b] - ahead[a] || a - b);
    const wide = Math.max(4, Math.sqrt(R.reduce((n, r) => n + r * r * 4, 0) * 1.8)), lines: number[][] = []; let line: number[] = [], w = 0; for (const i of order) { if (w > 0 && (w + R[i] > wide || (line.length && R[line[0]] > R[i] * 1.8))) { lines.push(line); line = []; w = 0; } line.push(i); w += R[i] * 2; } lines.push(line);
    const deep = lines.map((l) => 2 * Math.max(...l.map((i) => R[i]))), all = deep.reduce((n, d) => n + d, 0), out: [number, number][] = [], taken: [number, number, number][] = [], late: number[] = []; let back = -all / 2;
    const good = (i: number, x: number, y: number) => !this.shut(x, y) && this.clear(gx, gy, x, y) && taken.every(([a, b, r]) => d2(a, b, x, y) > sq((r + R[i]) * .9)), take = (i: number, x: number, y: number) => { out[i] = [x, y]; taken.push([x, y, R[i]]); };
    lines.forEach((l, n) => { l.sort((a, b) => across[a] - across[b] || a - b); let c = -l.reduce((k, i) => k + R[i], 0); const b = back + deep[n] / 2; for (const i of l) { c += R[i]; const x = gx - ay * c - ax * b, y = gy + ax * c - ay * b; c += R[i]; if (UNITS[us[i].t].fly) out[i] = [x, y]; else if (good(i, x, y)) take(i, x, y); else late.push(i); } back += deep[n]; });
    for (const i of late) { let done = false; for (let k = 1; k < 400 && !done; k++) { const d = .55 * Math.sqrt(k) * R[i] * 2, [cx, cy] = SPIN[k % SPIN.length], x = gx + cx * d, y = gy + cy * d; if (good(i, x, y)) { take(i, x, y); done = true; } } if (!done) out[i] = [gx, gy]; }
    return out;
  }
  /** The nearest spot this creature can really stand on, when somebody points at a wall or a roof. */
  private footing(u: Unit, x: number, y: number): [number, number] { if (!this.shut(x, y) && this.paths.joined(u.x, u.y, x, y)) return [x, y]; let best = 1e9, bx = x, by = y; const cx = x | 0, cy = y | 0; for (let r = 1; r < 45 && r * r < best * 2; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i += j === -r || j === r ? 1 : 2 * r) { const a = cx + i + .5, b = cy + j + .5, q = d2(a, b, x, y); if (q < best && !this.shut(a, b) && this.paths.joined(u.x, u.y, a, b)) { best = q; bx = a; by = b; } } return [bx, by]; }
  /** Can this side still come back? It needs a Gate, or an Acolyte who can claim one, now or on the way. */
  hopeless(i: number) { return !this.holds(i) && (!this.builds.some((b) => b.o === i && b.k === 'heart') || !(this.units.some((u) => u.o === i && u.t === 'Acolyte' && !u.copy && u.hp > 0) || this.circles.some((c) => c.o === i && c.t === 'Acolyte'))); }
  /** Where a creature runs to: the nearest Gate of its side, or the Heart when there is none. */
  refuge(u: Unit): Gate | Build | null { let to: Gate | Build | null = null, bd = 1e9; for (const g of this.gates) if (g.o >= 0 && g.done >= 1 && this.ally(g.o, u.o)) { const q = dist(g, u); if (q < bd) { bd = q; to = g; } } return to ?? this.builds.find((b) => b.o === u.o && b.k === 'heart') ?? null; }
  /** Runs home. Nothing can be ordered of it until it gets there. The Undead have nothing to fear. */
  flee(u: Unit): boolean { if (u.t === 'Undead' || UNITS[u.t].meek || u.away || u.ord.k === 'flee') return false; const g = this.refuge(u); if (!g || this.gap(u, g) < 6) return false; if (u.carry.length) this.drop(u); u.q = []; this.give(u, { k: 'flee', id: g.id }); this.ev.push({ k: 'flee', id: u.id, x: u.x, y: u.y, o: u.o }); return true; }
  /** Lets go of whatever is in its grip. */
  release(u: Unit) { if (!u.fin) return; const v = this.ents.get(u.finId); if (v?.e === 'u') v.held = 0; u.fin = 0; this.ev.push({ k: 'loose', id: u.id, id2: u.finId, x: u.x, y: u.y, o: u.o }); }
  give(u: Unit, o: Order) { this.release(u); u.ord = o; u.tgt = 0; u.stuck = 0; if (u.hit && o.k !== 'attack') { u.hit = 0; } }
  /** The walk is over: from here on this spot is its own. */
  private rest(u: Unit, x: number, y: number) { this.done(u); if (u.ord.k === 'idle') { u.ord.x = x; u.ord.y = y; } }
  private done(u: Unit) { const n = u.q.shift(); this.give(u, n ?? { k: 'idle' }); }
  trickReady(u: Unit) { const t = TRICKS[u.t]; return !!t && u.trick <= this.tick && u.stun <= this.tick && u.sleep <= this.tick && !u.away && !u.copy && u.held <= this.tick && u.ord.k !== 'flee'; }
  useTrick(u: Unit, x: number, y: number, t?: Ent) { const k = TRICKS[u.t]!; if (!this.trickReady(u)) return false; this.release(u); const ox = u.x, oy = u.y; if (!k.use(this, u, x, y, t)) return false; tricked(this, u, ox, oy, t); u.trick = this.tick + Math.round(k.cd(this, u) * T); if (u.hide > this.tick && u.t !== 'FlyingPolyp') u.hide = 0; this.ev.push({ k: 'trick', id: u.id, id2: t?.id, x: u.x, y: u.y, x2: t?.x ?? x, y2: t?.y ?? y, o: u.o, t: u.t }); return true; }
  drop(u: Unit) { if (u.t === 'Byakhee' && u.carry.length && this.knows(u.o, 'yStones')) { for (const v of this.foes(u.o, u.x, u.y, 3.5, (v) => !UNITS[v.t].fly)) { this.damage(v, 30 * u.carry.length, null, u.o); if (!UNITS[v.t].god) v.stun = Math.max(v.stun, this.tick + T); } this.ev.push({ k: 'slam', id: u.id, x: u.x, y: u.y, o: u.o }); } for (const c of u.carry) { const v = this.addUnit(c.t, c.o, u.x + this.rnd() - .5, u.y + this.rnd() - .5); v.hp = c.hp; } u.carry = []; }

  // ------------------------------------------------------------------ hurting and dying
  /** `soft`: a blow from one creature to another, which RULES.hurt turns down. Wards, Omens and storms hit at full strength. */
  damage(t: Ent, n: number, by: Unit | null, o: number, soft = !!by) {
    if (t.e === 'g' && t.done <= 0) return; if (t.e === 'u') { if (t.away) return; if (soft && !UNITS[t.t].worker) n *= RULES.hurt; if (t.guard > this.tick) n *= .5; if (t.ord.k === 'flee') n *= by && UNITS[by.t].range <= 3 ? RULES.fleeClaw : RULES.fleeShot; if (t.fin && n >= t.max * RULES.finBreak) this.release(t); t.sleep = 0; t.hurt = this.tick; if (by && t.ord.k === 'idle' && !t.tgt && !UNITS[t.t].worker && this.canHit(t, by)) t.tgt = by.id; }
    else if (t.e !== 'c') { if (soft) n *= RULES.brick; if (t.e === 'b') { if (t.walk) n *= 1.5; t.hurt = this.tick; } this.warn(t); }
    t.hp -= n; this.ev.push({ k: 'hit', id: t.id, id2: by?.id, x: t.x, y: t.y, n, o }); if (t.hp > 0) return;
    if (t.e === 'u') this.kill(t, o, by); else if (t.e === 'c') { this.players[t.o].power += this.unitCost(t.o, t.t) / 2; this.removeCircle(t); this.ev.push({ k: 'broken', x: t.x, y: t.y, o: t.o }); }
    else if (t.e === 'g') this.loseGate(t, o); else { const c = buildCost(t.k, this.players[t.o].f); if (o >= 0 && !this.ally(o, t.o)) this.players[o].power += Math.round(c * .25); this.removeBuild(t); this.ev.push({ k: 'fall', x: t.x, y: t.y, o: t.o, t: t.k, id: t.id }); }
  }
  private warned = new Map<number, number>();
  private warn(t: Build | Gate) { /* one warning at a time for each part of the map, so a second attack elsewhere is heard */ const key = t.o * 1e4 + ((t.x / 32) | 0) * 100 + ((t.y / 32) | 0); if (t.o < 0 || (this.warned.get(key) ?? -9999) > this.tick - 12 * T) return; this.warned.set(key, this.tick); this.ev.push({ k: 'alarm', x: t.x, y: t.y, o: t.o, id: t.id, t: t.e === 'g' ? 'gate' : t.k }); }
  kill(u: Unit, by: number, src: Unit | null, quiet = false) {
    if (!this.ents.has(u.id)) return; const d = UNITS[u.t]; this.ents.delete(u.id); u.hp = 0; if (u.carry.length) this.drop(u); const own = u.o >= 0 ? this.players[u.o] : null, foe = by >= 0 && !this.ally(by, u.o) ? this.players[by] : null;
    if (u.copy) { this.ev.push({ k: 'gone', id: u.id, x: u.x, y: u.y, o: u.o, t: u.t }); faded(this, u); return; }
    let used = false; if (!quiet) { applaud(this, u); used = fallen(this, u, by, src); } if (u.t === 'Dweller' && u.o >= 0) for (let i = 0; i < u.age; i++) this.raise(u.o, u.x + (this.rnd() - .5) * 5, u.y + (this.rnd() - .5) * 5); if (own && !quiet) { own.n.lost++; if (u.t === 'Acolyte') { own.n.lostCult++; if (this.knows(u.o, 'Passion')) own.power += d.cost; } }
    if (own && d.god) own.gods++;
    if (foe) { foe.n.kills++; const cult = d.worker || u.t === 'HighPriest'; if (cult) { foe.n.cult++; if (src && !UNITS[src.t].worker && !UNITS[src.t].god) { this.capture(by); this.ev.push({ k: 'caught', id: u.id, id2: src.id, x: u.x, y: u.y, o: by, t: u.t }); return; } } }
    this.ev.push({ k: 'die', id: u.id, x: u.x, y: u.y, o: u.o, t: u.t, n: quiet ? 1 : 0 });
    if (quiet || used || d.god || d.meek) return; const act = this.zones.find((z) => z.k === 'act' && d2(z.x, z.y, u.x, u.y) < z.r * z.r); if (act) { this.raise(act.o, u.x, u.y); return; }
    this.corpses.push({ x: u.x, y: u.y, t: u.t, o: u.o, until: this.tick + RULES.corpse * T }); for (const v of this.units) if (v.t === 'Ghoul' && v.hp > 0 && this.knows(v.o, 'Necrophagy') && d2(v.x, v.y, u.x, u.y) < 100) v.hp = Math.min(v.max, v.hp + 25);
  }
  /** A cultist caught by a monster is worth Power. */
  capture(by: number) { const p = this.players[by]; p.power += RULES.captive * (this.knows(by, 'Abduct') ? 2 : 1); p.n.caught++; }
  /** The dead get up. Told what the body was, a big one may rise as itself. */
  raise(o: number, x: number, y: number, was?: UnitType) { const p = this.players[o]; if (was && UNITS[was].sup >= 4 && !UNITS[was].giant && this.knows(o, 'yWhole')) { const u = this.addUnit(was, o, x, y); u.brood = 4; u.crumble = this.tick + 45 * T; u.ord = { k: 'amove', x, y, sx: x, sy: y }; p.n.raised++; this.ev.push({ k: 'rise', id: u.id, x, y, o, t: was }); return u; } if (p.sup + 1 > RULES.supMax) return null; p.sup++; const u = this.addUnit('Undead', o, x, y); u.crumble = this.tick + RULES.crumble * T; u.ord = { k: 'amove', x, y, sx: x, sy: y }; p.n.raised++; this.ev.push({ k: 'rise', id: u.id, x, y, o }); return u; }
  removeBuild(b: Build) { this.ents.delete(b.id); this.builds = this.builds.filter((x) => x !== b); if (!b.walk) this.foot(b, 0); for (const s of this.spots) if (s.id === b.id) s.keep = false; for (const c of [...this.circles]) if (c.home === b.id) { this.players[c.o].power += this.unitCost(c.o, c.t); this.removeCircle(c); } else if (c.by === b.id) { c.by = 0; c.at = 0; } for (const d of this.players[b.o]?.deep ?? []) if (d.by === b.id) { d.by = 0; d.at = 0; d.time = 0; } }
  removeCircle(c: Circle) { this.ents.delete(c.id); this.circles = this.circles.filter((x) => x !== c); const b = this.ents.get(c.by); if (b?.e === 'b') b.busy = 0; this.count(); }
  private loseGate(g: Gate, to: number) { this.ev.push({ k: 'gatefall', x: g.x, y: g.y, o: g.o, id: g.id }); for (const s of this.spots) if (s.id === g.id) { s.keep = false; s.id = 0; } g.o = -1; g.done = 0; g.sap = 0; g.hp = 0; g.hidden = false; g.cap = 0; g.capBy = -1; if (to >= 0) this.players[to].power += 40; }
  private winGate(g: Gate, o: number) { g.o = o; g.done = 1; g.born = this.tick; g.hp = Math.max(g.hp, g.max * .5); g.cap = 0; g.capBy = -1; this.spots.push({ x: g.x, y: g.y, r: 5, max: RULES.stain, o, keep: true, kind: 'gate', id: g.id }); this.ev.push({ k: 'gate', x: g.x, y: g.y, o, id: g.id }); }
  count() { this.players.forEach((p, i) => { p.sup = 0; p.supMax = Math.min(RULES.supMax, RULES.supBase + RULES.supGate * this.holds(i)); for (const u of this.units) if (u.o === i && u.hp > 0 && !u.copy && !u.brood) p.sup += UNITS[u.t].sup; for (const u of this.units) if (u.o === i) for (const c of u.carry) if (c.o === i) p.sup += UNITS[c.t].sup; for (const c of this.circles) if (c.o === i) p.sup += UNITS[c.t].sup; p.sup += reserveSup(this, i); }); }

  // ------------------------------------------------------------------ who can hit whom, and who is near
  canHit(u: Unit, t: Ent) { const d = UNITS[u.t]; if (t.id === u.id || t.hp <= 0) return false; if (t.e === 'u') { if (t.away || (UNITS[t.t].fly && !d.air)) return false; const g = t.ord.k === 'chant' ? this.ents.get(t.ord.id!) : null; if (g?.e === 'g' && g.hidden && dist(g, t) < 4) return false; } return true; }
  foes(o: number, x: number, y: number, r: number, f?: (u: Unit) => boolean) { return this.near(x, y, r, (u) => !this.ally(u.o, o) && this.sees(o, u) && (!f || f(u))); }
  near(x: number, y: number, r: number, f: (u: Unit) => boolean): Unit[] {
    const out: Unit[] = [], { hw, hh } = this, R = r + 3, x0 = Math.max(0, ((x - R) / 4) | 0), x1 = Math.min(hw - 1, ((x + R) / 4) | 0), y0 = Math.max(0, ((y - R) / 4) | 0), y1 = Math.min(hh - 1, ((y + R) / 4) | 0);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) for (let n = this.head[j * hw + i]; n > 0; n = this.link[n - 1]) { const u = this.units[n - 1]; if (!u || u.hp <= 0 || u.away) continue; const q = r + UNITS[u.t].r; if (d2(u.x, u.y, x, y) <= q * q && f(u)) out.push(u); } return out.sort((a, b) => a.id - b.id);
  }
  private hash() { this.head.fill(0); if (this.link.length < this.units.length) this.link = new Int32Array(this.units.length * 2); this.units.forEach((u, n) => { const c = Math.max(0, Math.min(this.hh - 1, (u.y / 4) | 0)) * this.hw + Math.max(0, Math.min(this.hw - 1, (u.x / 4) | 0)); this.link[n] = this.head[c]; this.head[c] = n + 1; }); }
  /** Is this the kind of thing a sweep was sent for? */
  prized(w: Prey | undefined, e: Ent): boolean { if (!w || w === 'any') return false; if (e.e !== 'u') return w === 'build'; const d = UNITS[e.t], cult = !!d.worker || !!d.meek || e.t === 'HighPriest'; return w === 'cult' ? cult : w === 'fly' ? !!d.fly : w === 'small' ? !!d.small && !cult : w === 'big' ? !d.small : false; }
  /** What a sweep attacks next: inside its circle whoever it was sent for, then anyone; on the way there only who gets close. */
  private prey(u: Unit, o: Order): Ent | null {
    const x = o.x!, y = o.y!, r = RULES.sweep, close = d2(u.x, u.y, x, y) < sq(r + 12); if (u.taunt > this.tick || !close) return this.findTarget(u, 10, o.want); let best: Ent | null = null, bs = 1e9;
    const look = (e: Ent) => { const g = this.gap(u, e), s = g + (this.prized(o.want, e) ? 0 : 100) + (e.e === 'u' ? 0 : 8) - (e.id === u.tgt ? 1.5 : 0); if (s < bs && (UNITS[u.t].fly || g < 4 || this.paths.joined(u.x, u.y, e.x, e.y) || e.e !== 'u')) { bs = s; best = e; } };
    for (const v of this.near(x, y, r, (v) => !this.ally(v.o, u.o) && this.sees(u.o, v) && this.canHit(u, v))) look(v); for (const l of [this.circles, this.builds, this.gates] as Ent[][]) for (const e of l) if (e.o >= 0 && !this.ally(e.o, u.o) && (e.e !== 'g' || e.done > 0) && this.sees(u.o, e) && d2(e.x, e.y, x, y) < sq(r + this.radius(e))) look(e); return best ?? this.findTarget(u, 10, o.want);
  }
  private findTarget(u: Unit, r: number, want?: Prey): Ent | null {
    let best: Ent | null = null, bs = 1e9; const mad = u.mad > this.tick; if (u.taunt > this.tick) { const t = this.ents.get(u.tauntBy); if (t && this.canHit(u, t)) return t; }
    for (const v of this.near(u.x, u.y, r + UNITS[u.t].r, (v) => v !== u && (mad || (!this.ally(v.o, u.o) && this.sees(u.o, v))) && this.canHit(u, v) && this.handy(u, v))) { const s = this.gap(u, v) + (UNITS[v.t].worker ? 3 : 0) - (want && this.prized(want, v) ? 9 : 0); if (s < bs) { bs = s; best = v; } } if ((best && want !== 'build') || mad) return best;
    for (const c of this.circles) if (!this.ally(c.o, u.o) && this.sees(u.o, c)) { const s = this.gap(u, c); if (s < r && s < bs) { bs = s; best = c; } }
    for (const b of this.builds) if (!this.ally(b.o, u.o) && this.sees(u.o, b)) { const s = this.gap(u, b) + (b.k === 'ward' ? -3 : 2) - (want === 'build' ? 9 : 0); if (s < r && s < bs && this.handy(u, b)) { bs = s; best = b; } }
    for (const g of this.gates) if (g.o >= 0 && g.done > 0 && !this.ally(g.o, u.o)) { const s = this.gap(u, g) + 2; if (s < r && s < bs && this.handy(u, g)) { bs = s; best = g; } } return best;
  }

  // ------------------------------------------------------------------ one step
  step() {
    if (this.winner >= 0) return; this.tick++; const t = this.tick; const cs = this.cmds; this.cmds = []; for (const c of cs) this.obey(c); everyStep(this); this.hash(); stepGiant(this);
    this.players.forEach((p, i) => { if (p.bot && p.alive && (t + i * 5) % 20 === 0) think(this, i); });
    tickZones(this); for (const s of this.shots) if (s.at <= t) this.land_(s); this.shots = this.shots.filter((s) => s.at > t);
    for (const u of this.units) if (u.hp > 0) this.act(u); this.push(); if (this.units.some((u) => u.hp <= 0 || !this.ents.has(u.id))) this.units = this.units.filter((u) => u.hp > 0 && this.ents.has(u.id));
    for (const b of [...this.builds]) this.actBuild(b); this.economy(); if (t % 10 === 0) this.spread(); if (t % 5 === 0) this.look(); if (t % 20 === 0) this.second();
  }
  private land_(s: Shot) {
    const t = this.ents.get(s.to), by = this.ents.get(s.from), src = by?.e === 'u' ? by : null, soft = by?.e !== 'b'; if (t && t.hp > 0) { s.x = t.x; s.y = t.y; this.damage(t, s.dmg, src, s.o, soft); if (src) struck(this, src, t); else if (by?.e === 'b' && by.k === 'ward' && t.e === 'u') warded(this, by, t); if (src?.t === 'HighPriest' && t.e === 'u' && t.t === 'Acolyte' && t.hp > 0 && this.knows(s.o, 'Dreams') && !this.ally(t.o, s.o)) this.convert(t, s.o); }
    if (s.splash) for (const v of this.near(s.x, s.y, s.splash, (v) => v.id !== s.to && !this.ally(v.o, s.o) && (s.air || !UNITS[v.t].fly))) this.damage(v, s.dmg * .6, src, s.o, soft);
  }
  convert(t: Unit, o: number) { if (this.players[o].sup + 1 > this.players[o].supMax) return; t.o = o; t.q = []; this.give(t, { k: 'idle' }); this.count(); this.ev.push({ k: 'convert', id: t.id, x: t.x, y: t.y, o }); }
  power(u: Unit) { return UNITS[u.t].dps * UNITS[u.t].period * strength(this, u) * u.size; }
  speed(u: Unit) { const d = UNITS[u.t], t = this.tick; let v = d.speed; if (u.ord.k === 'flee') v *= RULES.fleeFast; if (!d.fly) { const w = this.wet(u.x, u.y); if (w) { const deep = this.landAt(u.x, u.y) === 1; v *= u.o >= 0 && this.players[u.o].f === 'GC' && !d.worker ? (d.swim && deep ? 1.33 : RULES.waterHaste) : d.swim ? 1.33 : deep || !shoal(this, u.x, u.y) || !this.high ? .6 : .8; } } if (u.slow > t) v *= u.slowK; if (u.haste > t) v *= 1.5; if (u.t === 'Byakhee' && this.knows(u.o, 'Shriek')) v *= 1.4; return v; }
  /** Head for a place. True once close enough. gx, gy: the middle of the group's goal, so that everyone can share one map of the way. */
  private go(u: Unit, x: number, y: number, near = .35, k = 1, gx = x, gy = y, prey = 0): boolean {
    const dx = x - u.x, dy = y - u.y, d = Math.sqrt(dx * dx + dy * dy), t = this.tick; if (d <= near) return true; if (u.root > t) return false; const def = UNITS[u.t], v = this.speed(u) * k / T; let tx = x, ty = y;
    if (!def.fly && (d > 1.2 || this.shut(x, y))) {
      const key = (y | 0) * this.map.w + (x | 0); if (u.wt <= t || u.wv !== this.paths.version || (u.wk !== key && (u.wk < 0 || d < 16 || t + 4 < u.wt)) || d2(u.x, u.y, u.wx, u.wy) < .5) { u.wk = key; u.wv = this.paths.version; u.wt = t + 9 + u.id % 5; [u.wx, u.wy] = this.corner(u, x, y, gx, gy, d); } tx = u.wx; ty = u.wy;
    }
    let ex = tx - u.x, ey = ty - u.y; const e = Math.sqrt(ex * ex + ey * ey) || 1; ex /= e; ey /= e; if (!def.fly && k <= 1.2 && !(prey && d < 2.6 + def.r + (this.ents.has(prey) ? this.radius(this.ents.get(prey)!) : 0))) { const way = this.around(u, ex, ey, e, prey); if (!way) return false; [ex, ey] = way; }
    const s = Math.min(v, e); u.vx = ex * s; u.vy = ey * s; const turn = .34; u.fx += (ex - u.fx) * turn; u.fy += (ey - u.fy) * turn; const f = Math.sqrt(u.fx * u.fx + u.fy * u.fy); if (f > .05) { u.fx /= f; u.fy /= f; } else { u.fx = ex; u.fy = ey; } return false;
  }
  /** The farthest point of the way that can be walked to in a straight line: a path pulled tight round its corners. */
  private corner(u: Unit, x: number, y: number, gx: number, gy: number, d: number): [number, number] {
    if (d < 60 && this.open(u, x, y)) return [x, y]; const near = Math.sqrt(d2(x, y, gx, gy)) * 1.5 + 9; if (d < near || this.shut(gx, gy)) { gx = x; gy = y; }
    const how = UNITS[u.t].swim ? 'swim' : 'walk', { w } = this.map; let f = this.paths.field(gx | 0, gy | 0, how, d < 26 ? 420 : undefined), l = this.paths.trail(f, u.x, u.y, 30); if (!l.length && d < 26) { f = this.paths.field(gx | 0, gy | 0, how); l = this.paths.trail(f, u.x, u.y, 30); } if (!l.length) return [x, y];
    let best = -1; for (let i = 0, miss = 0; i < l.length && miss < 4; i += i < 6 ? 1 : 2) { const c = l[i]; if (this.open(u, c % w + .5, ((c / w) | 0) + .5)) { best = c; miss = 0; } else miss++; }
    if (best < 0) { u.tight = this.tick + 24; best = l[0]; for (let i = 1; i < Math.min(4, l.length); i++) if (this.clear(u.x, u.y, l[i] % w + .5, ((l[i] / w) | 0) + .5)) best = l[i]; } return [best % w + .5, ((best / w) | 0) + .5];
  }
  /** Walk round whoever stands in the way, skimming past on one side. Null: there is no way round just now, so wait a moment. */
  private around(u: Unit, ex: number, ey: number, left: number, prey: number): [number, number] | null {
    const t = this.tick; if (u.rest > t) return null; const r = UNITS[u.t].r, cx = (u.x / 4) | 0, cy = (u.y / 4) | 0, l: Unit[] = [];
    for (let j = Math.max(0, cy - 1); j <= Math.min(this.hh - 1, cy + 1); j++) for (let i = Math.max(0, cx - 1); i <= Math.min(this.hw - 1, cx + 1); i++) for (let m = this.head[j * this.hw + i]; m > 0; m = this.link[m - 1]) {
      const v = this.units[m - 1]; if (!v || v === u || v.id === prey || v.hp <= 0 || v.away || UNITS[v.t].fly) continue; const come = v.vx || v.vy ? (v.vx * ex + v.vy * ey) * T < -.8 : false; if ((v.vx || v.vy) && !come) continue; if (!come && (v.ord.k === 'idle' || v.ord.k === 'chant') && !v.tgt && !v.hit && v.root <= t && this.ally(v.o, u.o)) continue; /* friends at ease step aside */
      const q = r + UNITS[v.t].r + 2; if (d2(v.x, v.y, u.x, u.y) < q * q) l.push(v);
    }
    let X = ex, Y = ey, met = false; for (let n = 0; n < 5; n++) {
      let near = 1e9, still: Unit | null = null, off = 0; for (const v of l) { const dx = v.x - u.x, dy = v.y - u.y, along = dx * X + dy * Y, R = (r + UNITS[v.t].r) * .96, o = X * dy - Y * dx; if (along <= 0 || along > left + r || Math.abs(o) >= R || along >= near) continue; near = along; still = v; off = o; }
      if (!still) break; met = true; if (still.vx || still.vy) { if (Math.abs(off) < 1.2) u.side = 1; else u.side = off > 0 ? -1 : 1; } else if (u.sideT <= t) u.side = off > 0 ? -1 : 1; u.sideT = t + 12;
      const dx = still.x - u.x, dy = still.y - u.y, q = Math.sqrt(dx * dx + dy * dy) || 1, sin = Math.min(1, (r + UNITS[still.t].r) / q), cos = Math.sqrt(1 - sin * sin), a = dx / q, b = dy / q; X = a * cos - b * sin * u.side; Y = b * cos + a * sin * u.side;
      if (X * ex + Y * ey < -.5 || this.shut(u.x + X * (r + .4), u.y + Y * (r + .4))) { u.side = -u.side; X = ex; Y = ey; if (n) break; }
    }
    if (!met) { if (u.bump) u.bump--; return [ex, ey]; } if (prey && ++u.bump > 90) { u.bump = 0; u.side = -u.side; u.rest = t + 14 + u.id % 9; return null; } return [X, Y];
  }
  /** Close enough to walk to, not only to see: nothing in between, or one corner to go round. */
  private handy(u: Unit, v: Ent) {
    if (UNITS[u.t].fly) return true; const dx = v.x - u.x, dy = v.y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1, k = Math.max(0, d - (v.e === 'u' ? 0 : this.radius(v) * 1.45 + .4)) / d, x = u.x + dx * k, y = u.y + dy * k; if (this.gap(u, v) <= UNITS[u.t].range || this.clear(u.x, u.y, x, y)) return true;
    for (const w of [4, -4, 7, -7]) { const a = (u.x + x) / 2 - dy / d * w, b = (u.y + y) / 2 + dx / d * w; if (this.clear(u.x, u.y, a, b) && this.clear(a, b, x, y)) return true; } return false;
  }
  clear(ax: number, ay: number, bx: number, by: number) { const n = Math.ceil(Math.sqrt(d2(ax, ay, bx, by)) * 1.5) || 1; for (let i = 1; i <= n; i++) if (this.shut(ax + (bx - ax) * i / n, ay + (by - ay) * i / n)) return false; return true; }
  /** Nothing in the way of a body this wide, and no water to wade through. Then it walks straight there. */
  private open(u: Unit, x: number, y: number) { const dx = x - u.x, dy = y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1, r = Math.min(1.2, UNITS[u.t].r), ox = -dy / d * r, oy = dx / d * r, n = Math.ceil(d * 1.2), swim = !!UNITS[u.t].swim; for (let i = 1; i <= n; i++) { const a = u.x + dx * i / n, b = u.y + dy * i / n; if (this.shut(a, b) || (!swim && this.landAt(a, b) === 1)) return false; if (i < n && (this.shut(a + ox, b + oy) || this.shut(a - ox, b - oy))) return false; } return true; }
  /** Can any of these get to that spot? Flyers always can. */
  reaches(us: Unit[], x: number, y: number) { return us.some((u) => UNITS[u.t].fly || this.paths.joined(u.x, u.y, x, y)); }
  private act(u: Unit) {
    const t = this.tick, d = UNITS[u.t]; u.vx = u.vy = 0;
    if (u.copy && u.copy <= t) { this.kill(u, -1, null); return; } if (u.away) { if (u.away <= t) { u.away = 0; this.ev.push({ k: 'surface', id: u.id, x: u.x, y: u.y, o: u.o }); } else return; }
    if (t % T === 0 && u.hp < u.max) u.hp = Math.min(u.max, u.hp + mend(this, u) * (u.hurt > t - 5 * T ? RULES.hurt : 1));
    if (u.hop > t) { u.hit = 0; const x = u.x + u.hvx, y = u.y + u.hvy; if (!d.fly && this.shut(x, y)) u.hop = t; else { u.vx = u.hvx; u.vy = u.hvy; } return; }
    if (u.lure) { if (u.sleep <= t) u.lure = 0; else { const g = this.gates.filter((g) => g.o === u.lure - 1 && g.done >= 1).sort((a, b) => dist(a, u) - dist(b, u) || a.id - b.id)[0]; if (g && u.stun <= t) this.go(u, g.x, g.y, 4, .7); u.hit = 0; return; } }
    if (u.stun > t || u.sleep > t) { u.hit = 0; this.release(u); return; }
    if (u.held > t) { u.hit = 0; return; }
    if (u.flee > t) { u.hit = 0; this.release(u); this.go(u, Math.max(3, Math.min(this.map.w - 3, u.x + u.flx * 6)), Math.max(3, Math.min(this.map.h - 3, u.y + u.fly * 6)), .1, 1.2); return; }
    if (u.fin) return this.finish(u);
    if (u.hit) { const v = this.ents.get(u.hitId); if (v) this.face(u, v); if (u.hit > t) return; u.hit = 0; if (v && this.canHit(u, v) && this.gap(u, v) < d.range + 2.2) { const far = d.range > 3 ? Math.max(1, Math.round(this.gap(u, v) / 22 * T)) : 0; this.shots.push({ at: t + far, from: u.id, to: v.id, dmg: this.power(u), splash: d.splash ?? 0, o: u.mad > t ? -2 : u.o, air: !!d.air || !!d.fly, x: v.x, y: v.y }); if (far) this.ev.push({ k: 'shot', id: u.id, id2: v.id, x: u.x, y: u.y, x2: v.x, y2: v.y, o: u.o, n: far, t: u.t }); } return; }
    const o = u.ord, busy = o.k === 'chant' || o.k === 'claim' || o.k === 'build' || o.k === 'ritual' || o.k === 'cave' || o.k === 'haul' || o.k === 'ferry' || o.k === 'dash' || o.k === 'cell' || o.k === 'unfold' || o.k === 'flee' || o.k === 'charge' || !!d.meek;
    if (o.k === 'flee') { u.hit = 0; let g = this.ents.get(o.id!); if (!g || g.o < 0 || !this.ally(g.o, u.o) || (g.e === 'g' && g.done < 1)) { g = this.refuge(u) ?? undefined; o.id = g?.id; } if (!g || this.gap(u, g) < 5 || ++u.stuck > 90 * T) { this.ev.push({ k: 'safe', id: u.id, x: u.x, y: u.y, o: u.o }); return this.done(u); } this.go(u, g.x, g.y, 0); return; }
    // fight first: whatever is being attacked, or whatever comes near
    if (!busy || u.mad > t) {
      let v = u.tgt ? this.ents.get(u.tgt) : undefined; if (v && (!this.canHit(u, v) || (u.mad <= t && !this.sees(u.o, v)) || (o.k !== 'attack' && u.mad <= t && this.ally(v.o, u.o)))) v = undefined; if (!v) u.tgt = 0;
      if (o.k === 'attack' && u.mad <= t) { v = this.ents.get(o.id!); if (!v || !this.canHit(u, v) || (v.o < 0 && v.e === 'g') || this.ally(v.o, u.o)) { this.done(u); return; } u.tgt = v.id; }
      else if (o.k === 'sweep' && u.mad <= t) { if ((t + u.id) % 5 === 0 || !v) { const w = this.prey(u, o); if (!v || !w || this.prized(o.want, w) || !this.prized(o.want, v)) { u.tgt = w?.id ?? 0; v = w ?? undefined; } } }
      else if (o.k !== 'move' && !(d.worker && o.k === 'idle' && u.hurt < t - 40) && (t + u.id) % 5 === 0) { const w = this.findTarget(u, o.k === 'hold' ? d.range : Math.max(d.range + 1, 10)); if (w && (!v || v.e !== 'u' || this.gap(u, w) < this.gap(u, v) - 1.5 || u.taunt > t)) { u.tgt = w.id; v = w; } }
      if (v && o.k !== 'move') {
        const g = this.gap(u, v); if (g <= d.range) { this.face(u, v); if (u.cd <= t && this.grip(u, v)) return; if (u.cd <= t) { u.cd = t + Math.round(d.period * T); u.hit = t + Math.max(1, Math.round(d.wind * T)); u.hitId = v.id; u.hide = 0; this.ev.push({ k: 'atk', id: u.id, id2: v.id, o: u.o }); } return; }
        if (u.t === 'DeepOne' && v.e === 'u' && !UNITS[v.t].fly && g > 2.2 && g < 8 && u.leap <= t && u.root <= t && this.knows(u.o, 'gLeap') && this.clear(u.x, u.y, v.x, v.y)) { const l = dist(u, v), k = (l - this.radius(v) - .6) / l; u.leap = t + 9 * T; this.hurl(u, u.x + (v.x - u.x) * k, u.y + (v.y - u.y) * k, 15, false); if (!UNITS[v.t].god && !UNITS[v.t].giant) v.stun = Math.max(v.stun, u.hop + .7 * T); return; }
        if (o.k !== 'hold') { if (o.k === 'idle' && o.x === undefined) { o.x = u.x; o.y = u.y; } if (o.k === 'idle' && d2(u.x, u.y, o.x!, o.y!) > 324) { u.tgt = 0; } else { this.go(u, v.x, v.y, 0, 1, v.x, v.y, v.id); return; } } else u.tgt = 0;
      } else if (o.k === 'idle' && o.x !== undefined && !v) { /* shoved off its spot, or back from a chase: it returns, unless the place is taken */ if (this.go(u, o.x, o.y!, 1.5)) o.n = 0; else if ((o.n = (o.n ?? 0) + 1) > 12 * T) o.x = undefined; return; }
    }
    if (o.k === 'move' || o.k === 'amove' || o.k === 'sweep') {
      const x = o.sx ?? o.x!, y = o.sy ?? o.y!; if (this.go(u, x, y, .4, 1, o.x!, o.y!)) return this.rest(u, x, y); if (u.root > t) return;
      if (o.px === undefined) { o.px = u.x; o.py = u.y; o.n = 0; } if (++u.stuck < 30) return; u.stuck = 0; const near = d2(u.x, u.y, x, y), moved = d2(u.x, u.y, o.px, o.py!); o.px = u.x; o.py = u.y; if (moved > (near < 9 ? .12 : .6)) { o.n = 0; return; }
      // going nowhere: at its place, or as near as the crowd allows, it stops. Further off it waits its turn
      o.n = (o.n ?? 0) + 1; u.wt = 0; u.side = -u.side; if (near < 4 || (near < 144 && o.n > 1) || (near < 625 && o.n > 7)) this.rest(u, u.x, u.y); return;
    }
    if (o.k === 'chant') { const g = this.ents.get(o.id!); if (g?.e !== 'g' || !this.ally(g.o, u.o)) return this.done(u); if (this.ring(u, g, 2.9)) g.count++; return; }
    if (o.k === 'claim') { const g = this.ents.get(o.id!); if (g?.e !== 'g') return this.done(u); if (g.o >= 0 && this.ally(g.o, u.o) && g.done >= 1) { u.ord = { k: 'chant', id: g.id }; return; } if (this.ring(u, g, 2.9)) this.claim(u, g); return; }
    if (o.k === 'build' || o.k === 'ritual') { const b = this.ents.get(o.id!); if (b?.e !== 'b' || b.o !== u.o || (o.k === 'build' ? b.done >= 1 : !b.ritual) || b.walk) return this.done(u); if (this.gap(u, b) < 1.1) { this.face(u, b); b.prog++; } else this.go(u, b.x, b.y, 0); return; }
    if (o.k === 'cell') { const g = this.ents.get(o.id!); if (g?.e !== 'g' || g.o < 0 || this.ally(g.o, u.o)) return this.done(u); if (this.gap(u, g) < 2.6) { this.face(u, g); if ((o.n = (o.n ?? 0) + 1) > 2 * T && !sink(this, u, g)) this.done(u); } else this.go(u, g.x, g.y, 0); return; }
    if (o.k === 'unfold') { if (this.go(u, o.x!, o.y!, 1) || (Math.abs(u.vx) + Math.abs(u.vy) < .02 && ++u.stuck > 100)) unfold(this, u); return; }
    if (o.k === 'cave') { const b = this.ents.get(o.id!); if (b?.e !== 'b' || b.k !== 'signature' || !this.ally(b.o, u.o) || this.players[b.o].f !== 'GC') return this.done(u); if (this.gap(u, b) < 1.4) { const out = this.builds.filter((c) => c.k === 'signature' && c.o === b.o && c !== b && c.done >= 1).sort((a, z) => dist(z, b) - dist(a, b) || a.id - z.id)[0]; if (out) { this.ev.push({ k: 'dive', id: u.id, x: u.x, y: u.y, o: u.o }); u.x = out.x + (this.rnd() - .5) * 3; u.y = out.y + BUILDS.signature.size / 2 + 1.2 + this.rnd() * 2; u.away = t + 2 * T; } return this.done(u); } this.go(u, b.x, b.y, 0); return; }
    if (o.k === 'haul') { let to: Ent | null = null, bd = 1e9; for (const g of [...this.gates.filter((g) => g.o === u.o && g.done >= 1), ...this.builds.filter((b) => b.o === u.o && b.k === 'heart')]) { const q = dist(g, u); if (q < bd) { bd = q; to = g; } } if (!to || !u.carry.length) { this.drop(u); return this.done(u); } if (this.gap(u, to) < 1.5) { for (const _ of u.carry) this.capture(u.o); this.ev.push({ k: 'caught', id: u.id, x: to.x, y: to.y, o: u.o, t: 'home' }); u.carry = []; return this.done(u); } this.go(u, to.x, to.y, 0, .8); return; }
    if (o.k === 'ferry') { if (this.go(u, o.x!, o.y!, 1.5)) { if (this.shut(u.x, u.y)) { o.x = this.map.w / 2; o.y = this.map.h / 2; return; } this.drop(u); this.done(u); } return; }
    if (o.k === 'charge') { if (this.go(u, o.x!, o.y!, 1, 3.4) || ++u.stuck > 3 * T || Math.abs(u.vx) + Math.abs(u.vy) < .02) { for (const b of [...this.builds, ...this.gates]) if (b.o >= 0 && !this.ally(b.o, u.o) && this.gap(u, b) < 3) this.damage(b, 160, null, u.o); this.ev.push({ k: 'slam', id: u.id, x: u.x, y: u.y, o: u.o }); this.done(u); } return; }
    if (o.k === 'dash') { if (this.go(u, o.x!, o.y!, 1, 4.5) || ++u.stuck > 30) { for (const v of this.near(u.x, u.y, 3.5, (v) => !this.ally(v.o, u.o))) this.damage(v, 90, u, u.o); this.ev.push({ k: 'slam', id: u.id, x: u.x, y: u.y, o: u.o }); this.done(u); } return; }
  }
  /** Takes hold of a small, weakened enemy to finish it. */
  private grip(u: Unit, v: Ent): boolean {
    const f = FINISH[u.t], d = UNITS[u.t], t = this.tick; if (!f || v.e !== 'u' || u.finNext > t || u.copy || u.mad > t) return false; const e = UNITS[v.t]; if (!e.small || e.worker || e.meek || v.t === 'HighPriest' || v.held > t || v.guard > t || v.hp > v.max * RULES.finAt || this.gap(u, v) > Math.max(1.6, d.r)) return false;
    u.fin = t + Math.round(f.time * T); u.finId = v.id; u.finNext = u.fin + RULES.finEvery * T; u.hit = 0; u.cd = u.fin; v.held = u.fin; v.hit = 0; this.face(u, v); this.ev.push({ k: 'grip', id: u.id, id2: v.id, x: u.x, y: u.y, o: u.o, n: f.time }); return true;
  }
  private finish(u: Unit) { const f = FINISH[u.t]!, v = this.ents.get(u.finId), left = u.fin - this.tick, end = Math.round(f.time * (1 - f.at) * T); if (v?.e === 'u' && left > end) { this.face(u, v); return; } if (v?.e === 'u') { this.ev.push({ k: 'eaten', id: u.id, id2: v.id, x: v.x, y: v.y, o: u.o }); this.kill(v, u.o, u); } else if (left > end) { this.release(u); return; } if (left <= 0) u.fin = 0; }
  face(u: Unit, t: { x: number; y: number }) { const dx = t.x - u.x, dy = t.y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1; u.fx = dx / d; u.fy = dy / d; }
  /** Stand in a ring round a Gate. True when in place. */
  private ring(u: Unit, g: Gate, r: number) { const d = dist(u, g); if (d < r + .7) { this.face(u, g); return true; } this.go(u, g.x, g.y, 0); return false; }
  private claim(u: Unit, g: Gate) {
    if (g.o < 0) { const p = this.players[u.o]; if (p.power < RULES.gateCost) return; p.power -= RULES.gateCost; g.o = u.o; g.done = 1 / (RULES.gateTime * T); g.hp = g.max * .2; g.cap = this.tick; this.ev.push({ k: 'gatestart', x: g.x, y: g.y, o: u.o, id: g.id }); return; }
    if (g.o === u.o || this.ally(g.o, u.o)) { if (g.cap !== this.tick) { g.cap = this.tick; g.done += 1 / (RULES.gateTime * T); g.hp = Math.min(g.max, g.hp + g.max * .8 / (RULES.gateTime * T)); if (g.done >= 1) this.winGate(g, g.o); } return; }
    g.count++; if (g.capBy !== u.o) { g.capBy = u.o; }
  }
  private push() {
    this.hash(); const us = this.units, { w, h } = this.map;
    for (const u of us) if (u.hp > 0 && !u.away) { u.x += u.vx; u.y += u.vy; }
    for (let n = 0; n < us.length; n++) {
      const u = us[n]; if (u.hp <= 0 || u.away) continue; const a = UNITS[u.t], cx = Math.max(0, Math.min(this.hw - 1, (u.x / 4) | 0)), cy = Math.max(0, Math.min(this.hh - 1, (u.y / 4) | 0));
      for (let j = Math.max(0, cy - 1); j <= Math.min(this.hh - 1, cy + 1); j++) for (let i = Math.max(0, cx - 1); i <= Math.min(this.hw - 1, cx + 1); i++) for (let m = this.head[j * this.hw + i]; m > 0; m = this.link[m - 1]) {
        if (m - 1 <= n) continue; const v = us[m - 1], b = UNITS[v.t]; if (v.hp <= 0 || v.away || !!a.fly !== !!b.fly) continue; const r = a.r + b.r; let dx = v.x - u.x, dy = v.y - u.y; const q = dx * dx + dy * dy; if (q >= r * r * 2.6) continue; let d = Math.sqrt(q); if (d >= r) { /* at ease, a crowd loosens until everyone can be told apart */ if (u.o === v.o && u.ord.k === 'idle' && v.ord.k === 'idle' && !u.vx && !u.vy && !v.vx && !v.vy) { const k = Math.min(.03, (r * 1.6 - d) * .05) / d; u.x -= dx * k; u.y -= dy * k; v.x += dx * k; v.y += dy * k; } continue; } if (d < .01) { dx = (n & 1 ? 1 : -1) * .01; dy = (m & 1 ? 1 : -1) * .01; d = .0142; }
        const ma = a.r * a.r * this.heft(u, v), mb = b.r * b.r * this.heft(v, u), k = (r - d) * .5 / d / (ma + mb); u.x -= dx * k * mb; u.y -= dy * k * mb; v.x += dx * k * ma; v.y += dy * k * ma;
        const side = (r - d) * .12 / d; if (u.vx || u.vy) { u.x += dy * side; u.y -= dx * side; } if (v.vx || v.vy) { v.x -= dy * side; v.y += dx * side; }
      }
    }
    for (const u of us) { if (u.hp <= 0) continue; u.x = Math.max(2.2, Math.min(w - 2.2, u.x)); u.y = Math.max(2.2, Math.min(h - 2.2, u.y)); if (UNITS[u.t].fly) continue; if (this.shut(u.x, u.y)) this.unstick(u); else if (u.hop <= this.tick) this.elbow(u); }
  }
  /** How firmly it stands against somebody pushing: busy ones hold their ground, friends at ease step aside. */
  private heft(u: Unit, by: Unit) { if (u.vx || u.vy) return 1; const kin = this.ally(u.o, by.o); if ((u.ord.k === 'chant' && !kin) || u.root > this.tick || u.fin) return 6; if (u.tgt || u.hit) return 1.6; return kin && (u.ord.k === 'idle' || u.ord.k === 'chant') ? .5 : 1.6; }
  /** Keep a body, not only its middle, out of walls and buildings. Between two walls it ends up half way. */
  private elbow(u: Unit) { const r = u.tight > this.tick ? .3 : Math.min(.95, UNITS[u.t].r * .9), x = u.x, y = u.y; let ax = 0, ay = 0; const X = x | 0, Y = y | 0; if (this.shut(x + r, y)) ax += X + 1 - r - x; if (this.shut(x - r, y)) ax += X + r - x; if (this.shut(x, y + r)) ay += Y + 1 - r - y; if (this.shut(x, y - r)) ay += Y + r - y; if (ax || ay) { ax = Math.max(-.12, Math.min(.12, ax)); ay = Math.max(-.12, Math.min(.12, ay)); if (!this.shut(x + ax, y + ay)) { u.x += ax; u.y += ay; } } }
  private unstick(u: { x: number; y: number }) { const cx = u.x | 0, cy = u.y | 0; for (let r = 1; r < 14; r++) { let best = 1e9, bx = 0, by = 0; for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { if (this.shut(x + .5, y + .5)) continue; const px = Math.max(x + .05, Math.min(x + .95, u.x)), py = Math.max(y + .05, Math.min(y + .95, u.y)), q = d2(px, py, u.x, u.y); if (q < best) { best = q; bx = px; by = py; } } if (best < 1e9) { u.x = bx; u.y = by; return; } } }
  private actBuild(b: Build) {
    const p = this.players[b.o], d = BUILDS[b.k], t = this.tick; if (!this.ents.has(b.id)) return;
    if (b.done < 1) { const speed = p.f === 'YS' ? Math.min(6, b.prog) / 2 : p.f === 'BG' ? 1 / 1.5 : p.f === 'CC' ? d.time / RULES.unfold : 1; b.prog = 0; const k = speed / (d.time * T); b.done += k; b.hp = Math.min(b.max, b.hp + b.max * (p.f === 'BG' ? .9 : .85) * k); if (b.done >= 1) this.finished(b); return; }
    if (b.walk) { const w = b.walk, dx = w.x - b.x, dy = w.y - b.y, l = Math.sqrt(dx * dx + dy * dy), v = (b.k === 'heart' ? 1.6 : 2.2) / T; if (l > .4) { const n = this.paths.next(this.paths.field(w.x | 0, w.y | 0, 'walk'), b.x, b.y), tx = n && l > 4 ? n.x : w.x, ty = n && l > 4 ? n.y : w.y, e = Math.sqrt(d2(tx, ty, b.x, b.y)) || 1; b.x += (tx - b.x) / e * Math.min(v, e); b.y += (ty - b.y) / e * Math.min(v, e); return; }
      const spot = this.settle(b.o, b.k, b.x, b.y, b.id); if (!spot) { b.walk = { x: b.x + (this.rnd() - .5) * 14, y: b.y + (this.rnd() - .5) * 14 }; if (this.landAt(b.walk.x, b.walk.y) !== 0) b.walk = { x: b.x, y: b.y }; return; } [b.x, b.y] = spot; b.walk = null; this.foot(b, b.id); if (b.k === 'heart') this.spots.push({ x: b.x, y: b.y, r: 4, max: RULES.heartStain, o: b.o, keep: true, kind: 'heart', id: b.id }); this.ev.push({ k: 'plant', id: b.id, x: b.x, y: b.y, o: b.o }); return; }
    if (t % 20 === b.id % 20) { const z = this.zones.some((z) => z.k === 'dark' && !this.ally(z.o, b.o) && d2(z.x, z.y, b.x, b.y) < z.r * z.r); b.on = !z && !smothered(this, b) && (b.k === 'heart' || p.f === 'CC' || this.ally(this.stainAt(b.x, b.y), b.o)); if (b.hp < b.max && b.hurt < t - 15 * T && p.f !== 'YS') b.hp = Math.min(b.max, b.hp + b.max * (p.f === 'BG' ? .02 : .006)); if (b.hurt > t - 5 * T) b.shown = true; else b.shown = false; }
    if (b.auto && t % 10 === b.id % 10) standing(this, b);
    if (b.k === 'ward' && b.cd <= t && b.on) { let best: Unit | null = null, bd = 1e9; for (const u of this.foes(b.o, b.x, b.y, 14)) { const q = dist(u, b); if (q < bd) { bd = q; best = u; } } if (best) { const n = Math.max(1, Math.round(bd / 26 * T)); b.cd = t + 40; b.shown = true; if (p.f === 'BG') { best.slow = t + 2 * T; best.slowK = .55; } this.shots.push({ at: t + n, from: b.id, to: best.id, dmg: p.f === 'GC' ? 70 : 46, splash: 1.2, o: b.o, air: !!UNITS[best.t].fly, x: best.x, y: best.y }); this.ev.push({ k: 'shot', id: b.id, id2: best.id, x: b.x, y: b.y, x2: best.x, y2: best.y, o: b.o, n, t: b.k }); } }
    if (b.k === 'signature' && b.on && p.f === 'BG' && b.next <= t) { b.next = t + 25 * T; if (this.units.filter((u) => u.brood === b.id).length < 6) { const g = this.addUnit('Ghoul', b.o, b.x, b.y + 4.2); g.brood = b.id; this.ev.push({ k: 'rise', id: g.id, x: g.x, y: g.y, o: b.o }); } }
    if (b.k === 'signature' && b.on && p.f === 'YS' && t % 40 === 0) { const i = this.corpses.findIndex((c) => d2(c.x, c.y, b.x, b.y) < 256); if (i >= 0) { const c = this.corpses[i]; if (this.raise(b.o, c.x, c.y, c.t)) this.corpses.splice(i, 1); } }
    if (b.ritual) {
      const n = b.prog; b.prog = 0; if (n > 0) b.ritualHad = true; if (n >= RULES.ritualBy && b.on) b.ritual++;
      if (b.ritualHad && !this.units.some((u) => u.o === b.o && u.hp > 0 && u.ord.k === 'ritual')) { b.ritual = 0; p.power += Math.round(this.ritualCost(b.o) / 2); this.ev.push({ k: 'ritualfail', x: b.x, y: b.y, o: b.o }); }
      else if (b.ritual > this.riteTicks(b.o)) { b.ritual = 0; arise(this, b.o, b.x, b.y + d.size / 2 + 3); }
    }
  }
  settle(o: number, k: BuildKind, x: number, y: number, id: number): [number, number] | null { const own = this.players[o].f; for (let r = 0; r < 8; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const [a, b] = this.snap(k, x + i, y + j), s = BUILDS[k].size; let ok = true; for (let v = 0; v < s && ok; v++) for (let u = 0; u < s; u++) { const gx = a - s / 2 + u + .5, gy = b - s / 2 + v + .5; if (this.shut(gx, gy) || (this.landAt(gx, gy) === 1 && own !== 'GC')) { ok = false; break; } } if (k === 'heart') for (let v = 0; v < RELIQUARY.size && ok; v++) for (let u = 0; u < RELIQUARY.size; u++) { const gx = a + RELIQUARY.x - RELIQUARY.size / 2 + u + .5, gy = b + RELIQUARY.y - RELIQUARY.size / 2 + v + .5; if (this.shut(gx, gy) || (this.landAt(gx, gy) === 1 && own !== 'GC')) { ok = false; break; } } if (ok && this.gates.every((g) => Math.abs(g.x - a) > s / 2 + 5 || Math.abs(g.y - b) > s / 2 + 5)) return [a, b]; } return null; }
  private economy() {
    const t = this.tick;
    for (const g of this.gates) {
      const eye = g.o >= 0 && g.done >= 1; if (eye !== g.eye) { g.eye = eye; this.block(g.x + EYE.x, g.y + EYE.y, EYE.size, eye ? g.id : 0); }
      if (g.o >= 0 && g.done > 0 && g.done < 1 && g.cap < t - 30 * T) { this.loseGate(g, -1); } else if (g.o >= 0 && g.done >= 1) {
        if (g.capBy >= 0) { const guards = this.near(g.x, g.y, 9, (u) => this.ally(u.o, g.o) && !UNITS[u.t].worker).length, by = this.near(g.x, g.y, 4, (u) => u.o === g.capBy && u.ord.k === 'claim' && u.ord.id === g.id).length; if (by >= RULES.captureBy && !guards) { g.cap++; if (g.cap > RULES.captureTime * T) { const to = g.capBy, was = g.o; this.loseGate(g, -1); this.winGate(g, to); this.ev.push({ k: 'taken', x: g.x, y: g.y, o: to, n: was }); } } else if (g.cap > 0) g.cap = Math.max(0, g.cap - 2); if (!by) { g.capBy = g.cap ? g.capBy : -1; } }
        else { const p = this.players[g.o]; if (!g.hidden) { g.pay = earn(this, g); p.power += g.pay / T; } else g.pay = 0; if (g.hp < g.max && t % 20 === 0) g.hp = Math.min(g.max, g.hp + 2 * g.count); }
      } g.count = 0;
    }
    this.players.forEach((p, i) => {
      if (!p.alive) return; if (!this.holds(i) && this.builds.some((b) => b.o === i && b.k === 'heart' && b.done >= 1)) p.power += RULES.heartPay / T;
      for (const c of this.circles) if (c.o === i && !c.by) { let best: Build | null = null, bd = 1e9; for (const b of this.builds) if (!b.busy && b.on && b.o === i && (!c.home || c.home === b.id) && able(this, b, c.t)) { const q = dist(b, c); if (q < bd) { bd = q; best = b; } } if (best) { best.busy = c.id; c.by = best.id; c.time = Math.round((UNITS[c.t].time + 1 + Math.max(0, Math.min(8, (bd - 15) / 5.6))) * T); } }
    });
    for (const c of [...this.circles]) if (c.by) { c.at++; if (c.at >= c.time) { const o = c.o, u = this.addUnit(c.t, o, c.x, c.y), from = this.ents.get(c.by), to = from?.e === 'b' ? from.rally : null; u.ord = { k: 'idle' }; this.removeCircle(c); this.ev.push({ k: 'arrive', id: u.id, x: c.x, y: c.y, o, t: c.t }); const g = c.t === 'Acolyte' ? this.gates.filter((g) => g.o === o && g.done >= 1 && dist(g, u) < 26 && this.units.filter((v) => v.ord.k === 'chant' && v.ord.id === g.id).length < RULES.chanters).sort((a, b) => dist(a, u) - dist(b, u))[0] : null; if (to) this.sendOff(u, to); else if (g) u.ord = { k: 'chant', id: g.id }; } }
    this.corpses = this.corpses.filter((c) => c.until > t);
  }
  /** A new creature goes where its building sends it. Acolytes sent to a Gate start work there. */
  private sendOff(u: Unit, to: { x: number; y: number }) { const w = UNITS[u.t].worker, g = w ? this.gates.find((g) => d2(g.x, g.y, to.x, to.y) < 25) : undefined; u.ord = g && (g.o < 0 || g.done < 1 || !this.ally(g.o, u.o)) ? { k: 'claim', id: g.id } : g ? { k: 'chant', id: g.id } : { k: w ? 'move' : 'amove', x: to.x, y: to.y, sx: to.x + (this.rnd() - .5) * 5, sy: to.y + (this.rnd() - .5) * 5 }; }
  /** Corruption: every source stains a disc, the nearest source wins, and a thin line between rivals belongs to nobody. */
  private spread() {
    const { gw, gh } = this, best = new Float64Array(gw * gh).fill(9), rival = new Float64Array(gw * gh).fill(9), own = new Uint8Array(gw * gh);
    this.spots = this.spots.filter((s) => { s.r = s.keep ? Math.min(s.max, s.r + RULES.stainGrow / 2 * (s.kind === 'gate' ? 1 : 2)) : s.r - RULES.stainDie / 2; return s.r > 1; });
    for (const s of this.spots) { const R = s.r / S2, cx = s.x / S2, cy = s.y / S2; for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(gh - 1, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(gw - 1, cx + R); x++) { const k = Math.sqrt(d2(x + .5, y + .5, cx, cy)) / R; if (k > 1) continue; const i = y * gw + x; if (k < best[i]) { if (own[i] && own[i] !== s.o + 1) rival[i] = best[i]; best[i] = k; own[i] = s.o + 1; } else if (own[i] !== s.o + 1 && k < rival[i]) rival[i] = k; } }
    for (let i = 0; i < own.length; i++) { this.stain[i] = own[i]; this.edge[i] = own[i] && rival[i] - best[i] < .14 ? 1 : 0; }
  }
  /** Works out what each side can see. */
  look() {
    const { gw, gh, tick: t } = this; for (const v of this.vis) v.fill(0);
    const eye = (o: number, x: number, y: number, r: number) => { if (o < 0) return; const v = this.vis[this.players[o].team], b = this.been[this.players[o].team], R = r / S2, cx = x / S2, cy = y / S2; for (let j = Math.max(0, Math.floor(cy - R)); j <= Math.min(gh - 1, cy + R); j++) for (let i = Math.max(0, Math.floor(cx - R)); i <= Math.min(gw - 1, cx + R); i++) if (d2(i + .5, j + .5, cx, cy) <= R * R) { v[j * gw + i] = 1; b[j * gw + i] = 1; } };
    for (const u of this.units) if (!u.away) eye(u.o, u.x, u.y, UNITS[u.t].sight); for (const b of this.builds) eye(b.o, b.x, b.y, b.done >= 1 ? BUILDS[b.k].sight : 8); for (const g of this.gates) if (g.o >= 0) eye(g.o, g.x, g.y, RULES.gateSight); sight(this, eye);
    for (const z of this.zones) if (z.k === 'moon') eye(z.o, z.x, z.y, z.r);
    const team = (e: Ent, hidden: boolean) => { let m = 0; for (let k = 0; k < this.vis.length; k++) if (this.vis[k][this.cell(e.x, e.y)] && (!hidden || this.finds(k, e))) m |= 1 << k; return m; };
    const lamps = this.units.filter((u) => u.t === 'Haunter' && !u.copy);
    const towers = this.builds.filter((b) => b.k === 'signature' && b.on && b.done >= 1 && this.players[b.o].f === 'CC');
    for (const u of this.units) { const veil = u.t === 'Cell' || u.hide > t || (u.hit === 0 && u.cd < t - 40 && (towers.some((b) => b.o === u.o && d2(b.x, b.y, u.x, u.y) < 196) || (u.t !== 'Haunter' && lamps.some((h) => h.o === u.o && d2(h.x, h.y, u.x, u.y) < 144)))); u.seen = team(u, veil); if (!veil && !UNITS[u.t].fly && this.wet(u.x, u.y)) for (let i = 0; i < this.players.length; i++) if (this.players[i].f === 'GC') u.seen |= this.bit(i); if (u.t === 'Acolyte') for (const b of towers) if (!this.ally(b.o, u.o)) u.seen |= this.bit(b.o); }
    for (const b of this.builds) { const secret = this.players[b.o].f === 'CC' && !b.shown && !b.ritual; b.seen = team(b, secret); if (b.ritual) for (let k = 0; k < this.vis.length; k++) b.seen |= 1 << k; b.known |= b.seen; } for (const g of this.gates) { g.seen = team(g, false); if (g.seen) g.known = (g.known & ~g.seen) | (g.o >= 0 ? g.seen : 0); } for (const c of this.circles) c.seen = team(c, false);
  }
  private finds(k: number, e: Ent) { const mine = (o: number) => o >= 0 && this.players[o].team === k; if (mine(e.o)) return true; if (!(e.e === 'u' && e.t === 'Cell') && this.near(e.x, e.y, e.e === 'b' ? BUILDS[e.k].size / 2 + 6 : 3.5, (u) => mine(u.o)).length) return true; if (this.zones.some((z) => z.k === 'moon' && mine(z.o) && d2(z.x, z.y, e.x, e.y) < z.r * z.r)) return true; return this.builds.some((b) => b.k === 'ward' && b.done >= 1 && b.on && mine(b.o) && d2(b.x, b.y, e.x, e.y) < 256); }
  private second() {
    const t = this.tick; everySecond(this); everyLore(this); everyGiant(this); this.count();
    this.players.forEach((p, i) => {
      if (!p.alive) return; if (p.help && !p.bot) lendHand(this, i);
      const team = this.players.map((q, k) => (q.team === p.team ? this.holds(k) : 0)).reduce((a, b) => a + b, 0); if (team >= this.need && t % (RULES.doomEvery * T) === 0) p.doom++;
      if (this.hopeless(i)) { if (++p.homeless === 1) this.ev.push({ k: 'hopeless', o: i }); if (p.homeless >= RULES.banish) this.banish(i); } else p.homeless = 0;
      if (p.doom >= RULES.doomGoal) this.win(p.team);
    });
    const left = new Set(this.players.filter((p) => p.alive).map((p) => p.team)); if (left.size === 1 && this.sides > 1) this.win([...left][0]);
  }
  private win(team: number) { if (this.winner >= 0) return; this.winner = team; this.ev.push({ k: 'win', n: team }); }
  banish(i: number) { const p = this.players[i]; p.alive = false; for (const u of [...this.units]) if (u.o === i) this.kill(u, -1, null); for (const b of [...this.builds]) if (b.o === i) { this.removeBuild(b); this.ev.push({ k: 'fall', x: b.x, y: b.y, o: i, t: b.k, id: b.id }); } for (const c of [...this.circles]) if (c.o === i) this.removeCircle(c); for (const g of this.gates) if (g.o === i) this.loseGate(g, -1); p.deep = []; p.boil = null; this.ev.push({ k: 'banish', o: i }); }
  /** A short number for comparing two machines, and for tests. */
  check() { let h = this.tick | 0; const mix = (n: number) => { h = Math.imul(h ^ (n * 1024 | 0), 16777619) >>> 0; }; for (const u of this.units) { mix(u.id); mix(u.x); mix(u.y); mix(u.hp); } for (const b of this.builds) { mix(b.id); mix(b.hp); mix(b.x); } for (const p of this.players) { mix(p.power); mix(p.doom); mix(p.seen); mix(p.deep.length); mix(p.lore); mix(p.arts.length); } for (const g of this.gates) { mix(g.o); mix(g.born); mix(g.cell); } return h; }
}
