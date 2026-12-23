// The whole game with no screen: 20 steps a second, the same result on every machine from the same orders.
// Only + - * / and sqrt touch positions, because browsers disagree about sine and friends. No Math.random and no clock in here.
import { DREAM, SCOUTS, BOOKS, BUILDS, FACTIONS, FINISH, GOD, OMENS, ROSTER, RULES, SIGNATURE, UNITS, buildCost, doomGates, ritualBooks, ritualTime, type BuildKind, type Faction, type UnitType } from './data';
import type { MapDef } from './map';
import { Paths } from './path';
import { TRICKS } from './tricks';
import { tickZones, type Zone } from './omens';
import { think, type Level, type Mind } from './bot';
import { able, advance, applaud, canSurface, court, depthAt, earn, everySecond, everyStep, hatch, levelOf, masks, mend, need, omenLevel, pilgrims, reserveSup, shallows, shoal, sight, sink, strength, surface, unfold, standing, whyLevel, type Brew } from './ways';
import { everyLore, faded, fallen, learn, struck, toppled, tricked, warded } from './lore';
import { arise, cast, everyGiant, hasGiant, mourn, postAt, setPost, smothered, steady, stepGiant, wakeEarly, whyPost, type Later } from './giants';

export type OrderKind = 'idle' | 'move' | 'amove' | 'attack' | 'hold' | 'chant' | 'claim' | 'build' | 'ritual' | 'cave' | 'dive' | 'dash' | 'haul' | 'ferry' | 'feed' | 'cell' | 'unfold' | 'flee' | 'charge';
export interface Order { k: OrderKind; x?: number; y?: number; id?: number; sx?: number; sy?: number; n?: number; /** Where it stood when last looked at, to tell when it is stuck in a crowd. */ px?: number; py?: number }
export interface Unit {
  e: 'u'; id: number; t: UnitType; o: number; x: number; y: number; fx: number; fy: number; hp: number; max: number; ord: Order; q: Order[]; tgt: number; cd: number; hit: number; hitId: number;
  trick: number; stun: number; root: number; slow: number; slowK: number; sleep: number; mad: number; flee: number; flx: number; fly: number; hide: number; guard: number; haste: number; taunt: number; tauntBy: number;
  grow: number; copy: number; seen: number; vx: number; vy: number; stuck: number; hurt: number; away: number; carry: { t: UnitType; o: number; hp: number }[]; under: number; brood: number; /** When a raised Undead falls apart. */ crumble: number; /** Seconds a priest has spied. */ spy: number; /** The building a pilgrim carries. */ load: BuildKind | null; /** Killing something in its grip until this step, what it holds, and when it may do so again. */ fin: number; finId: number; finNext: number; /** Held in a killer's grip until this step. */ held: number;
  /** Fear, 0 to 100, and whether its nerve has broken. */ dread: number; broke: number; /** Strikes faster until this step. */ zeal: number; /** When a priest may steady its people again. */ vow: number; /** How much of a god still sleeps, 0 to 1, and the seconds it has been up. */ doze: number; drowse: number; /** Gnoph-Keh: seconds grown. The Dweller: the dead inside it. */ age: number; size: number;
  /** In the air until this step, and its flight for each step. */ hop: number; hvx: number; hvy: number; /** When it may leap again. */ leap: number; /** Sick with spores: whose, plus one, and until when. */ spore: number; sporeT: number; /** Walking in its sleep to this player's Gate, plus one. */ lure: number;
}
export interface Build { e: 'b'; id: number; k: BuildKind; o: number; x: number; y: number; hp: number; max: number; done: number; on: boolean; busy: number; cd: number; seen: number; known: number; walk: { x: number; y: number } | null; prog: number; ritual: number; ritualHad: boolean; next: number; hurt: number; shown: boolean; level: number; up: number; born: number; fed: number; robbed: number; /** Keeps summoning this, and sends it there. */ auto: UnitType | null; rally: { x: number; y: number } | null }
export interface Gate { e: 'g'; id: number; site: number; x: number; y: number; o: number; hp: number; max: number; done: number; capBy: number; cap: number; r: number; hidden: boolean; seen: number; known: number; wet: boolean; count: number; born: number; cell: number; pay: number; /** Gate post: its level, and when the next one is done. */ post: number; postUp: number; /** Seconds a cell has gone unwatched. */ sap: number }
/** A barricade across a short way. Anyone can break it. */
export interface Wall { e: 'w'; id: number; o: number; x: number; y: number; w: number; d: number; hp: number; max: number; seen: number }
export interface Circle { e: 'c'; home: number; id: number; o: number; t: UnitType; x: number; y: number; hp: number; max: number; at: number; time: number; by: number; seen: number }
export type Ent = Unit | Build | Gate | Circle | Wall;
export interface Player {
  f: Faction; team: number; bot: Mind | null; name: string; power: number; doom: number; signs: number[]; books: string[]; omens: number[]; sup: number; supMax: number; alive: boolean; homeless: number; /** Has the first dream still to be answered? */ dream: boolean; gods: number; ready: BuildKind[]; prep: { k: BuildKind; at: number } | null; /** Yellow Sign: the Act, every death watched, and those since the last Act. */ act: number; seen: number; watched: number; deep: Brew[]; boil: { x: number; y: number; at: number } | null; woke: boolean; /** Forbidden Lore: what is known, what can be spent, and all that was ever earned. */ arts: string[]; lore: number; loreAll: number; /** Cthulhu has come back once. */ reformed: boolean; /** The Doom a drowsy god has already felt. */ felt: number;
  n: { kills: number; lost: number; cult: number; caught: number; /** High Priests captured. */ priests: number; lostCult: number; raised: number; spoiled: number; ate: number; gave: number; king: number; preach: number; regions: number; made: number; claps: number };
}
export type Cmd =
  | { p: number; c: 'order'; u: number[]; o: Order; q?: boolean } | { p: number; c: 'trick'; u: number[]; x: number; y: number; id?: number } | { p: number; c: 'power'; u: number[]; x: number; y: number }
  | { p: number; c: 'prep'; k: BuildKind } | { p: number; c: 'unprep'; k?: BuildKind } | { p: number; c: 'advance'; id: number } | { p: number; c: 'surface'; x: number; y: number } | { p: number; c: 'build'; k: BuildKind; x: number; y: number } | { p: number; c: 'scrap'; id: number } | { p: number; c: 'summon'; t: UnitType; x: number; y: number } | { p: number; c: 'unsummon'; id: number }
  | { p: number; c: 'omen'; i: number; x: number; y: number } | { p: number; c: 'ritual' } | { p: number; c: 'shelter'; id: number; on: boolean } | { p: number; c: 'walk'; id: number; x: number; y: number }
  | { p: number; c: 'dream'; i: number } | { p: number; c: 'learn'; id: string } | { p: number; c: 'wake' } | { p: number; c: 'post'; id: number } | { p: number; c: 'steady'; u: number[] }
  | { p: number; c: 'auto'; id: number; t: UnitType | null } | { p: number; c: 'rally'; id: number; x?: number; y?: number };
export type Ev = { k: string; x?: number; y?: number; id?: number; id2?: number; o?: number; t?: string; n?: number; x2?: number; y2?: number };
export interface Seat { f: Faction; team: number; bot?: Level; name?: string }
interface Shot { at: number; from: number; to: number; dmg: number; splash: number; o: number; air: boolean; x: number; y: number }
export interface Spot { x: number; y: number; r: number; max: number; o: number; keep: boolean; kind: 'gate' | 'spoil' | 'tree' | 'heart' | 'isle'; id: number }
export const T = RULES.tick, S2 = 2; // S2: metres per cell of the sight and corruption grids
const d2 = (ax: number, ay: number, bx: number, by: number) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.sqrt(d2(a.x, a.y, b.x, b.y));

export class Sim {
  tick = 0; ents = new Map<number, Ent>(); units: Unit[] = []; builds: Build[] = []; gates: Gate[] = []; circles: Circle[] = []; players: Player[] = []; spots: Spot[] = []; zones: Zone[] = []; corpses: { x: number; y: number; t: UnitType; o: number; until: number }[] = [];
  walls: Wall[] = []; later: Later[] = []; /** High tide everywhere until this step, whatever the moon says. */ swell = 0;
  ev: Ev[] = []; winner = -1; need: number; sides: number; paths: Paths; occ: Int32Array; land: Uint8Array;
  /** High tide now? Only when Great Cthulhu is in the match. */ high = false; tides = false; shore: Uint8Array;
  readonly gw: number; readonly gh: number; stain: Uint8Array; edge: Uint8Array; vis: Uint8Array[]; been: Uint8Array[];
  private ids = 1; private seed: number; private cmds: Cmd[] = []; private shots: Shot[] = []; private head: Int32Array; private link: Int32Array = new Int32Array(1024); private hw: number; private hh: number;
  constructor(readonly map: MapDef, seats: Seat[], seed = 1) {
    this.seed = seed >>> 0; const { w, h } = map; this.land = map.land.slice(); this.tides = seats.some((s) => s.f === 'GC'); this.shore = shallows(w, h, this.land); this.occ = new Int32Array(w * h); this.paths = new Paths(w, h, this.land, this.occ);
    this.gw = Math.ceil(w / S2); this.gh = Math.ceil(h / S2); const n = this.gw * this.gh; this.stain = new Uint8Array(n); this.edge = new Uint8Array(n); this.hw = Math.ceil(w / 4); this.hh = Math.ceil(h / 4); this.head = new Int32Array(this.hw * this.hh);
    const teams = Math.max(...seats.map((s) => s.team)) + 1; this.vis = Array.from({ length: teams }, () => new Uint8Array(n)); this.been = Array.from({ length: teams }, () => new Uint8Array(n));
    this.sides = new Set(seats.map((s) => s.team)).size; this.need = doomGates(seats.length, this.sides);
    for (const s of map.sites) { let wet = false; for (let y = -16; y <= 16 && !wet; y++) for (let x = -16; x <= 16; x++) if (x * x + y * y < 256 && this.landAt(s.x + x, s.y + y) === 1) { wet = true; break; } const g: Gate = { e: 'g', id: this.ids++, site: this.gates.length, x: s.x, y: s.y, o: -1, hp: 0, max: RULES.gateHp, done: 0, capBy: -1, cap: 0, r: 0, hidden: false, seen: 0, known: 0, wet, count: 0, born: 0, cell: 0, pay: 0, post: 0, postUp: 0, sap: 0 }; this.gates.push(g); this.ents.set(g.id, g); this.block(s.x, s.y, 3, g.id); }
    for (const q of map.walls) { const b: Wall = { e: 'w', id: this.ids++, o: -1, x: q.x, y: q.y, w: q.w, d: q.d, hp: RULES.wallHp, max: RULES.wallHp, seen: -1 }; this.walls.push(b); this.ents.set(b.id, b); this.fence(b, b.id); }
    seats.forEach((s, i) => {
      this.players.push({ f: s.f, team: s.team, bot: s.bot ? { level: s.bot, plan: '', target: -1, wave: 0, fell: 0, next: 0, home: 0 } : null, name: s.name ?? FACTIONS[s.f].name, power: RULES.startPower, doom: 0, signs: [], books: [], omens: [0, 0, 0], sup: 0, supMax: 0, alive: true, homeless: 0, dream: true, gods: 0, ready: [], prep: null, act: 1, seen: 0, watched: 0, deep: [], boil: null, woke: false, arts: [], lore: 0, loreAll: 0, reformed: false, felt: 0, n: { kills: 0, lost: 0, cult: 0, caught: 0, priests: 0, lostCult: 0, raised: 0, spoiled: 0, ate: 0, gave: 0, king: 0, preach: 0, regions: 0, made: 0, claps: 0 } });
      const at = map.starts[i], g = this.gates[at.site]; this.addBuild('heart', i, at.x, at.y, 1); g.o = i; g.hp = g.max; g.done = 1; g.r = 14; this.spots.push({ x: g.x, y: g.y, r: 14, max: RULES.stain, o: i, keep: true, kind: 'gate', id: g.id });
      for (let k = 0; k < RULES.firstCult; k++) { const u = this.addUnit('Acolyte', i, g.x + (k % 2 ? 2.4 : -2.4) * (k < 4 ? 1 : 1.9), g.y + (k % 4 < 2 ? 2.4 : -2.4)); u.ord = k < RULES.chanters ? { k: 'chant', id: g.id } : { k: 'idle' }; }
    });
    this.spread(); this.look();
  }
  // ------------------------------------------------------------------ small helpers
  rnd() { this.seed = (this.seed + 0x6d2b79f5) | 0; let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  send(c: Cmd) { this.cmds.push(c); }
  has(o: number, book: string) { return o >= 0 && this.players[o].books.includes(book); }
  /** Has this player learned that piece of Lore? */
  knows(o: number, id: string) { return o >= 0 && this.players[o].arts.includes(id); }
  riteTicks(o: number) { return ritualTime(this.players[o].f) * T; }
  omenR(o: number, i: number) { return OMENS[this.players[o].f][i].r[Math.max(1, omenLevel(this, o, i)) - 1]; }
  private fence(b: Wall, id: number) { const { w } = this.map; for (let y = b.y - b.d / 2; y < b.y + b.d / 2; y++) for (let x = b.x - b.w / 2; x < b.x + b.w / 2; x++) this.occ[(y | 0) * w + (x | 0)] = id; this.paths.changed(); }
  /** Throws a creature through the air to a place, or as far as the first wall. */
  hurl(u: Unit, x: number, y: number, v: number, stun = true) { if (u.hop > this.tick || u.away || u.held > this.tick) return; const d = Math.sqrt(d2(u.x, u.y, x, y)), n = Math.max(4, Math.round(d / v * T)); this.release(u); u.hit = 0; u.hop = this.tick + n; u.hvx = (x - u.x) / n; u.hvy = (y - u.y) / n; if (stun) u.stun = Math.max(u.stun, u.hop + 8); this.ev.push({ k: 'hurl', id: u.id, x: u.x, y: u.y, x2: x, y2: y, o: u.o, n: n / T }); }
  /** A free creature waits below for Great Cthulhu. */
  gift(o: number, t: UnitType) { const p = this.players[o]; if (reserveSup(this, o) + UNITS[t].sup > RULES.reserve || p.sup + UNITS[t].sup > p.supMax) return; p.deep.push({ id: this.ids++, t, at: 1, time: 1, by: 0 }); this.count(); }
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
  regions(o: number) { const s = new Set<number>(); for (const u of this.units) if (u.o === o && u.t !== 'Acolyte' && !UNITS[u.t].meek) s.add(((u.x / 40) | 0) * 100 + ((u.y / 40) | 0)); return s.size; }
  working(o: number, k: BuildKind) { return this.builds.some((b) => b.o === o && b.k === k && b.done >= 1 && b.on && !b.walk); }
  owns(o: number, k: BuildKind) { return this.builds.some((b) => b.o === o && b.k === k && b.done >= 1); }
  starved(o: number) { return this.builds.reduce((n, b) => n + (b.o === o && b.k !== 'heart' ? 1 : 0), 0) > RULES.feeds * Math.max(1, this.holds(o)); }
  unitCost(o: number, t: UnitType) { const d = UNITS[t]; return Math.round(d.cost * (this.has(o, 'ThousandYoung') && !d.worker && !d.god ? .9 : 1)); }
  ritualCost(o: number) { const p = this.players[o]; let c = UNITS[GOD[p.f]].cost; if (p.f === 'GC') { if (p.gods) c = 240; } else for (let i = 0; i < p.gods; i++) c *= 1.5; return Math.round(c * (this.has(o, 'Emissary') ? .75 : 1)); }
  priceOf(o: number, k: BuildKind) { return buildCost(k, this.players[o].f); }
  signSum(o: number) { return this.players[o].signs.reduce((a, b) => a + b, 0); }
  radius(e: Ent) { return e.e === 'u' ? UNITS[e.t].r * e.size * (1 + e.grow * .12) : e.e === 'w' ? 2 : e.e === 'b' ? BUILDS[e.k].size * .5 : e.e === 'g' ? 1.8 : .8; }
  gap(a: Ent, b: Ent) { return dist(a, b) - this.radius(a) - this.radius(b); }
  block(x: number, y: number, s: number, id: number) { const { w } = this.map, x0 = Math.round(x - s / 2), y0 = Math.round(y - s / 2); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) this.occ[(y0 + j) * w + x0 + i] = id; this.paths.changed(); }
  addUnit(t: UnitType, o: number, x: number, y: number): Unit {
    const d = UNITS[t], c = this.map.w / 2, k = Math.sqrt(d2(x, y, c, this.map.h / 2)) || 1, u: Unit = { e: 'u', id: this.ids++, t, o, x, y, fx: (c - x) / k, fy: (this.map.h / 2 - y) / k, hp: d.hp, max: d.hp, ord: { k: 'idle' }, q: [], tgt: 0, cd: 0, hit: 0, hitId: 0, trick: this.tick, stun: 0, root: 0, slow: 0, slowK: 1, sleep: 0, mad: 0, flee: 0, flx: 0, fly: 0, hide: 0, guard: 0, haste: 0, taunt: 0, tauntBy: 0, grow: 0, copy: 0, seen: 0, vx: 0, vy: 0, stuck: 0, hurt: -999, away: 0, carry: [], under: 0, brood: 0, crumble: 0, spy: 0, load: null, fin: 0, finId: 0, finNext: 0, held: 0, dread: 0, broke: 0, zeal: 0, vow: 0, doze: 0, drowse: 0, age: 0, size: t === 'GnophKeh' ? .82 : 1, hop: 0, hvx: 0, hvy: 0, leap: 0, spore: 0, sporeT: 0, lure: 0 };
    this.units.push(u); this.ents.set(u.id, u); if (o >= 0) this.players[o].n.made++; return u;
  }
  addBuild(k: BuildKind, o: number, x: number, y: number, done: number): Build {
    const d = BUILDS[k], f = this.players[o]?.f, full = d.hp * (f === 'GC' && k === 'ward' ? 1.6 : 1), b: Build = { e: 'b', id: this.ids++, k, o, x, y, hp: done >= 1 ? full : full * (f === 'BG' ? .1 : .15), max: full, done, level: 1, up: 0, born: this.tick, fed: 0, robbed: 0, on: true, busy: 0, cd: 0, seen: 0, known: 0, walk: null, prog: 0, ritual: 0, ritualHad: false, next: this.tick + 25 * T, hurt: -999, shown: false, auto: null, rally: null };
    this.builds.push(b); this.ents.set(b.id, b); this.block(x, y, d.size, b.id); if (done >= 1) this.finished(b); return b;
  }
  private finished(b: Build) { b.done = 1; b.born = this.tick; if (b.k === 'heart') this.spots.push({ x: b.x, y: b.y, r: 12, max: RULES.heartStain, o: b.o, keep: true, kind: 'heart', id: b.id }); else if (this.players[b.o]?.f === 'BG') this.spots.push({ x: b.x, y: b.y, r: 3, max: 11, o: b.o, keep: true, kind: 'tree', id: b.id }); this.ev.push({ k: 'built', id: b.id, x: b.x, y: b.y, o: b.o, t: b.k }); }
  ground(x: number, y: number, r: number, o: number, kind: Spot['kind'] = 'spoil') { this.spots.push({ x, y, r: 2, max: r, o, keep: true, kind, id: 0 }); }

  // ------------------------------------------------------------------ what the rules allow; the screen and the bots ask these
  why(p: number, k: BuildKind): string { const pl = this.players[p], d = BUILDS[k]; if (!this.builds.some((b) => b.o === p && b.k === 'heart' && b.done >= 1 && !b.walk) ) return 'Needs a planted Heart'; if (d.needs && !this.owns(p, d.needs)) return `Needs a ${BUILDS[d.needs].name}`; if (pl.f === 'GC' && k === 'heart') return 'There is only one Heart'; const lv = whyLevel(this, p, k); if (lv && !pl.ready.includes(k)) return lv; if (this.lineBusy(p, d.line)) return pl.f === 'GC' && !pl.prep ? 'Two buildings are ready: place one first' : pl.f === 'CC' ? 'Three pilgrims are walking' : 'Already building'; if (!pl.ready.includes(k) && pl.power < buildCost(k, pl.f)) return 'Not enough Power'; return ''; }
  lineBusy(p: number, line: 'base' | 'guard') { const pl = this.players[p]; if (pl.f === 'GC') return !!pl.prep || pl.ready.length > 1; if (pl.f === 'CC') return pilgrims(this, p).length >= RULES.pilgrims; if (pl.f === 'BG') return false; return this.builds.filter((b) => b.o === p && b.done < 1 && BUILDS[b.k].line === line).length >= this.builds.filter((b) => b.o === p && b.k === 'heart' && b.done >= 1).length; }
  fits(p: number, k: BuildKind, x: number, y: number, ignore = 0): boolean {
    const s = BUILDS[k].size, f = this.players[p].f, { w, h } = this.map, x0 = Math.round(x - s / 2), y0 = Math.round(y - s / 2); if (x0 < 2 || y0 < 2 || x0 + s > w - 2 || y0 + s > h - 2) return false;
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const n = (y0 + j) * w + x0 + i; if (this.land[n] === 2 || (this.occ[n] !== 0 && this.occ[n] !== ignore) || (this.land[n] === 1 && f !== 'GC')) return false; }
    for (const g of this.gates) if (Math.abs(g.x - x) < s / 2 + 4.5 && Math.abs(g.y - y) < s / 2 + 4.5) return false;
    for (const u of this.units) if (!this.ally(u.o, p) && !UNITS[u.t].fly && this.sees(p, u) && Math.abs(u.x - x) < s / 2 + 1 && Math.abs(u.y - y) < s / 2 + 1) return false;
    if (f === 'CC') return this.been[this.players[p].team][this.cell(x, y)] > 0; if (!this.lit(p, x, y)) return false;
    if (f === 'GC') { const n = need(this, p, k); if (n > 1 && depthAt(this, p, x, y) < n) return false; }
    const c = [[x, y], [x0 + .5, y0 + .5], [x0 + s - .5, y0 + .5], [x0 + .5, y0 + s - .5], [x0 + s - .5, y0 + s - .5]]; return c.every(([a, b]) => this.stainAt(a, b) === p && !this.edge[this.cell(a, b)]);
  }
  whyUnit(p: number, t: UnitType): string { const pl = this.players[p], d = UNITS[t]; if (d.god) return 'Woken at the Altar'; if (d.meek) return 'Not summoned'; if (!this.owns(p, d.from)) return `Needs a ${d.from === 'signature' ? SIGNATURE[pl.f].name : BUILDS[d.from].name}`; if (t === 'KingInYellow' && (this.units.some((u) => u.o === p && u.t === t) || this.circles.some((c) => c.o === p && c.t === t))) return 'Only one King'; if (t === 'KingInYellow' && !pl.books.length) return 'Needs 1 Spellbook'; if (d.giant && hasGiant(this, p)) return 'Only one at a time'; if (d.giant && pl.books.length < RULES.giantBooks) return `Needs ${RULES.giantBooks} Spellbooks`; if (!this.builds.some((b) => b.o === p && able(this, b, t))) return whyLevel(this, p, t) || (pl.f === 'GC' ? `Its Pit must stand within ${RULES.depthR} metres of that Depth` : 'Its building is not ready'); if (pl.f === 'GC' && t !== 'Acolyte' && reserveSup(this, p) + d.sup > RULES.reserve) return 'The reserve is full: surface it first'; if (pl.sup + d.sup > pl.supMax) return 'Not enough supply: take more Gates'; if (pl.power < this.unitCost(p, t)) return 'Not enough Power'; return ''; }
  canCircle(p: number, x: number, y: number) { if (this.shut(x, y)) return false; if (this.lit(p, x, y) && postAt(this, p, x, y)) { /* a Gate post will do */ } else if (this.players[p].f === 'CC') { if (!this.lit(p, x, y) || !(this.builds.some((b) => b.o === p && b.done >= 1 && d2(b.x, b.y, x, y) < (BUILDS[b.k].size / 2 + 7) ** 2) || this.gates.some((g) => g.o === p && g.done >= 1 && d2(g.x, g.y, x, y) < 81))) return false; } else if (this.stainAt(x, y) !== p || this.edge[this.cell(x, y)]) return false; for (const u of this.units) if (!this.ally(u.o, p) && this.sees(p, u) && d2(u.x, u.y, x, y) < RULES.circleClear ** 2) return false; return true; }
  whyRitual(p: number): string { const pl = this.players[p]; if (!this.owns(p, 'altar')) return 'Needs an Altar'; if (this.units.some((u) => u.o === p && UNITS[u.t].god && !u.copy)) return 'Your god already walks'; if (this.builds.some((b) => b.o === p && b.ritual > 0)) return 'The ritual has begun'; if (this.later.some((l) => l.k === 'reform' && l.o === p)) return 'He is already taking shape again'; const nb = ritualBooks(pl.f), na = RULES.ritualBy + (pl.f === 'BG' ? 2 : 0); if (pl.books.length < nb) return `Needs ${nb} Spellbooks`; if (pl.f === 'GC' && whyLevel(this, p, 'altar')) return whyLevel(this, p, 'altar'); if (this.units.filter((u) => u.o === p && u.t === 'Acolyte' && !u.copy).length < na) return pl.f === 'BG' ? 'Needs 6 Acolytes: two are given up' : 'Needs 4 Acolytes'; if (pl.f === 'YS' && court(this, p) === 'none') return 'Needs the King in Yellow'; if (pl.power < this.ritualCost(p)) return `Needs ${this.ritualCost(p)} Power`; return ''; }
  whyOmen(p: number, i: number): string { const pl = this.players[p], o = OMENS[pl.f][i]; if (!omenLevel(this, p, i)) return `Needs ${o.books.map((b) => BOOKS[pl.f].find((x) => x.id === b)!.name).join(' or ')}`; if (!this.working(p, 'reliquary')) return 'Needs a working Reliquary'; if (pl.omens[i] > this.tick) return `Ready in ${Math.ceil((pl.omens[i] - this.tick) / T)} s`; return ''; }

  // ------------------------------------------------------------------ orders
  private obey(c: Cmd) {
    const pl = this.players[c.p]; if (!pl?.alive) return; const mine = (id: number) => { const u = this.ents.get(id); return u?.e === 'u' && u.o === c.p && !u.copy ? u : u?.e === 'u' && u.o === c.p ? u : null; };
    if (c.c === 'order') {
      const us = c.u.map(mine).filter((u): u is Unit => !!u && u.ord.k !== 'flee'), slots = this.slots(us, c.o);
      if (c.o.k === 'flee') { for (const u of us) this.flee(u); return; } us.forEach((u, i) => { let o: Order = { ...c.o }; const d = UNITS[u.t]; if (u.t === 'Cell') return; if (u.t === 'Pilgrim') { if (o.x === undefined || !u.load) return; const [a, b] = this.snap(u.load, o.x, o.y!); if (this.fits(c.p, u.load, a, b)) this.give(u, { k: 'unfold', x: a, y: b }); return; } if (['chant', 'claim', 'build', 'ritual'].includes(o.k) && !d.worker) { const g = this.ents.get(o.id!); o = g?.e === 'g' && g.o >= 0 && !this.ally(g.o, u.o) ? { k: 'attack', id: g.id } : { k: 'amove', x: g?.x ?? u.x, y: (g?.y ?? u.y) + 4 }; }
        if (o.x !== undefined && (o.k === 'move' || o.k === 'amove')) { o.sx = slots[i][0]; o.sy = slots[i][1]; }
        if (c.q && u.ord.k !== 'idle') u.q.push(o); else { if (u.ord.k === 'haul' || u.ord.k === 'ferry') this.drop(u); u.q = []; this.give(u, o); } });
    } else if (c.c === 'trick') {
      const all = c.u.map(mine).filter((u): u is Unit => !!u && this.trickReady(u)); let best: Unit | null = null, bd = 1e9; const t = c.id ? this.ents.get(c.id) : undefined; for (const u of all) { const d = d2(u.x, u.y, t?.x ?? c.x, t?.y ?? c.y); if (d < bd) { bd = d; best = u; } } if (best) this.useTrick(best, c.x, c.y, t);
    } else if (c.c === 'power') {
      if (pl.f === 'GC' && this.has(c.p, 'Submerge') && this.wet(c.x, c.y) && this.lit(c.p, c.x, c.y)) for (const u of c.u.map(mine)) { if (u && u.t !== 'Acolyte' && u.ord.k !== 'flee') { u.q = []; this.give(u, { k: 'dive', x: c.x, y: c.y }); } }
      if (pl.f === 'YS' && this.has(c.p, 'Unnamed')) for (const u of c.u.map(mine)) if (u?.t === 'Hastur' && u.away <= this.tick) { const a = this.units.filter((x) => x.o === c.p && x.t === 'Acolyte').sort((a, b) => d2(a.x, a.y, c.x, c.y) - d2(b.x, b.y, c.x, c.y) || a.id - b.id)[0]; if (a) { this.ev.push({ k: 'blink', id: u.id, x: u.x, y: u.y, x2: a.x, y2: a.y, o: u.o }); u.x = a.x + 2; u.y = a.y + 2; u.away = this.tick + 60 * T; this.give(u, { k: 'idle' }); } }
    } else if (c.c === 'dream') { if (pl.dream && this.tick >= DREAM.from * T) this.dream(c.p, c.i); } else if (c.c === 'prep') { if (pl.f === 'GC' && !this.why(c.p, c.k) ) { pl.power -= buildCost(c.k, pl.f); pl.prep = { k: c.k, at: this.tick + BUILDS[c.k].time * T }; } }
    else if (c.c === 'unprep') { const i = c.k ? pl.ready.indexOf(c.k) : pl.ready.length - 1; if (i >= 0) { pl.power += buildCost(pl.ready[i], pl.f); pl.ready.splice(i, 1); } else if (pl.prep && (!c.k || pl.prep.k === c.k)) { pl.power += buildCost(pl.prep.k, pl.f); pl.prep = null; } }
    else if (c.c === 'advance') advance(this, c.p, c.id); else if (c.c === 'surface') surface(this, c.p, c.x, c.y);
    else if (c.c === 'build') {
      if (pl.f === 'GC') { const at = pl.ready.indexOf(c.k); if (at < 0 || !this.fits(c.p, c.k, c.x, c.y)) return; pl.ready.splice(at, 1); this.addBuild(c.k, c.p, ...this.snap(c.k, c.x, c.y), 1); this.ev.push({ k: 'burst', x: c.x, y: c.y, o: c.p }); return; }
      if (this.why(c.p, c.k) || !this.fits(c.p, c.k, c.x, c.y)) return; pl.power -= buildCost(c.k, pl.f); if (pl.f === 'CC') { const h = this.builds.find((b) => b.o === c.p && b.k === 'heart' && b.done >= 1 && !b.walk)!, [x, y] = this.snap(c.k, c.x, c.y), l = Math.sqrt(d2(x, y, h.x, h.y)) || 1, u = this.addUnit('Pilgrim', c.p, h.x + (x - h.x) / l * 5.6, h.y + (y - h.y) / l * 5.6); u.load = c.k; u.ord = { k: 'unfold', x, y }; this.ev.push({ k: 'pilgrim', id: u.id, x: u.x, y: u.y, o: c.p }); return; } const b = this.addBuild(c.k, c.p, ...this.snap(c.k, c.x, c.y), .01);
      if (pl.f === 'YS') this.units.filter((u) => u.o === c.p && u.t === 'Acolyte' && u.ord.k !== 'ritual' && u.ord.k !== 'claim' && u.ord.k !== 'build').sort((a, z) => dist(a, b) - dist(z, b) || a.id - z.id).slice(0, 3).forEach((u) => { u.q = u.ord.k === 'chant' ? [u.ord] : []; this.give(u, { k: 'build', id: b.id }); });
    } else if (c.c === 'scrap') { const b = this.ents.get(c.id); if (b?.e === 'u' && b.t === 'Pilgrim' && b.o === c.p) { pl.power += Math.round(buildCost(b.load!, pl.f) * .75); this.kill(b, -1, null, true); } if (b?.e === 'b' && b.o === c.p && (b.k !== 'heart' || b.done < 1)) { pl.power += Math.round(buildCost(b.k, pl.f) * (b.done < 1 ? .75 : .4)); this.removeBuild(b); this.ev.push({ k: 'fall', x: b.x, y: b.y, o: b.o, t: b.k, id: b.id }); } }
    else if (c.c === 'summon') { if (this.whyUnit(c.p, c.t)) return; if (pl.f === 'GC' && c.t !== 'Acolyte') this.brew(c.p, c.t); else if (pl.f === 'BG' && UNITS[c.t].from !== 'shrine') hatch(this, c.p, c.t, c.x, c.y); else if (this.canCircle(c.p, c.x, c.y)) this.call(c.p, c.t, c.x, c.y, 0); }
    else if (c.c === 'unsummon') { const i = pl.deep.findIndex((d) => d.id === c.id); if (i >= 0) { const d = pl.deep[i], b = this.ents.get(d.by); if (b?.e === 'b') b.busy = 0; pl.deep.splice(i, 1); pl.power += this.unitCost(c.p, d.t); this.count(); return; } const k = this.ents.get(c.id); if (k?.e === 'c' && k.o === c.p) { pl.power += this.unitCost(c.p, k.t); this.removeCircle(k); } }
    else if (c.c === 'omen') { if (this.whyOmen(c.p, c.i) || (!this.lit(c.p, c.x, c.y) && !(pl.f === 'YS' && c.i === 0)) || (c.i === 2 ? pl.f === 'BG' && this.shut(c.x, c.y) : !cast(this, c.p, c.i, c.x, c.y))) return; pl.omens[c.i] = this.tick + OMENS[pl.f][c.i].cd * T; if (c.i === 2) { this.later.push({ k: 'omen', at: this.tick + Math.round(RULES.omenWarn * T), o: c.p, i: 2, x: c.x, y: c.y, r: this.omenR(c.p, 2) }); this.ev.push({ k: 'omenwarn', x: c.x, y: c.y, o: c.p, n: this.omenR(c.p, 2), t: OMENS[pl.f][2].name }); } }
    else if (c.c === 'learn') learn(this, c.p, c.id); else if (c.c === 'wake') wakeEarly(this, c.p);
    else if (c.c === 'post') { const g = this.ents.get(c.id); if (g?.e === 'g' && !whyPost(this, c.p, g)) { pl.power -= RULES.postCost[g.post]; g.postUp = this.tick + RULES.postTime[g.post] * T; this.ev.push({ k: 'postup', id: g.id, x: g.x, y: g.y, o: c.p }); } }
    else if (c.c === 'steady') { for (const u of c.u.map(mine)) if (u && steady(this, u)) break; }
    else if (c.c === 'ritual') { if (this.whyRitual(c.p)) return; const a = this.builds.find((b) => b.o === c.p && b.k === 'altar' && b.done >= 1 && !b.walk); if (!a) return; pl.power -= this.ritualCost(c.p); a.ritual = 1; a.ritualHad = false; this.units.filter((u) => u.o === c.p && u.t === 'Acolyte' && !u.copy).sort((x, y) => dist(x, a) - dist(y, a) || x.id - y.id).slice(0, RULES.ritualBy).forEach((u) => { u.q = []; this.give(u, { k: 'ritual', id: a.id }); }); if (pl.f === 'BG') this.units.filter((u) => u.o === c.p && u.t === 'Acolyte' && !u.copy && u.ord.k !== 'ritual').sort((x, y) => dist(x, a) - dist(y, a) || x.id - y.id).slice(0, 2).forEach((u) => { this.ev.push({ k: 'given', x: u.x, y: u.y, o: c.p }); this.kill(u, -1, null, true); pl.n.gave++; });
      if (pl.f === 'YS' && court(this, c.p) === 'away') { const k = this.units.find((u) => u.o === c.p && u.t === 'KingInYellow' && !u.copy)!, g = this.gates.filter((g) => g.o === c.p && g.done >= 1).sort((x, y) => dist(x, k) - dist(y, k) || x.id - y.id)[0]; if (g) { k.q = []; this.give(k, { k: 'move', x: g.x + 3.5, y: g.y + 3.5 }); } }
      this.ev.push({ k: 'ritual', x: a.x, y: a.y, o: c.p, id: a.id }); }
    else if (c.c === 'shelter') { const g = this.ents.get(c.id); if (g?.e === 'g' && g.o === c.p) g.hidden = c.on; }
    else if (c.c === 'auto') { const b = this.ents.get(c.id); if (b?.e === 'b' && b.o === c.p) b.auto = c.t && ROSTER[pl.f].includes(c.t) && UNITS[c.t].from === b.k && !UNITS[c.t].god ? c.t : null; }
    else if (c.c === 'rally') { const b = this.ents.get(c.id); if (b?.e === 'b' && b.o === c.p) b.rally = c.x === undefined || c.y === undefined || d2(c.x, c.y, b.x, b.y) < 16 ? null : { x: Math.max(3, Math.min(this.map.w - 3, c.x)), y: Math.max(3, Math.min(this.map.h - 3, c.y)) }; }
    else if (c.c === 'walk') { const b = this.ents.get(c.id); if (b?.e === 'b' && b.o === c.p && b.done >= 1 && !b.ritual && (b.k === 'heart' || pl.f === 'YS') && this.landAt(c.x, c.y) === 0) { if (!b.walk) { this.block(b.x, b.y, BUILDS[b.k].size, 0); for (const s of this.spots) if (s.id === b.id) s.keep = false; this.ev.push({ k: 'uproot', id: b.id, x: b.x, y: b.y, o: b.o }); } b.walk = { x: c.x, y: c.y }; } }
  }
  /** Pays for a creature of Great Cthulhu's reserve. */
  brew(o: number, t: UnitType) { const p = this.players[o]; p.power -= this.unitCost(o, t); p.deep.push({ id: this.ids++, t, at: 0, time: 0, by: 0 }); this.count(); }
  /** Opens a summoning circle and pays for it. A circle with a home is served only by that building. */
  call(o: number, t: UnitType, x: number, y: number, home: number) { this.players[o].power -= this.unitCost(o, t); const k: Circle = { e: 'c', id: this.ids++, o, t, x, y, hp: RULES.circleHp, max: RULES.circleHp, at: 0, time: 0, by: 0, seen: 0, home }; this.circles.push(k); this.ents.set(k.id, k); this.count(); this.ev.push({ k: 'circle', x, y, o, id: k.id }); }
  snap(k: BuildKind, x: number, y: number): [number, number] { const s = BUILDS[k].size; return [Math.round(x - s / 2) + s / 2, Math.round(y - s / 2) + s / 2]; }
  /** Places for a group round a point, so they do not all fight for one spot. */
  private slots(us: Unit[], o: Order): [number, number][] {
    if (o.x === undefined || us.length < 2) return us.map(() => [o.x ?? 0, o.y ?? 0]); let ax = 0, ay = 0; for (const u of us) { ax += u.x; ay += u.y; } ax = o.x - ax / us.length; ay = o.y! - ay / us.length; const l = Math.sqrt(ax * ax + ay * ay) || 1; ax /= l; ay /= l;
    const big = Math.max(...us.map((u) => UNITS[u.t].r)), gap = us.length > 60 ? Math.min(5, big * 2 + .5) : Math.min(6, big * 2 + 1.1), cols = Math.max(1, Math.ceil(Math.sqrt(us.length * 1.8))), order = us.map((u, i) => i).sort((a, b) => UNITS[us[a].t].range - UNITS[us[b].t].range || a - b), out: [number, number][] = [];
    order.forEach((i, n) => { const row = (n / cols) | 0, inRow = Math.min(cols, us.length - row * cols), c = (n % cols) - (inRow - 1) / 2, rows = Math.ceil(us.length / cols), back = row - (rows - 1) / 2; let x = o.x! - ay * c * gap - ax * back * gap, y = o.y! + ax * c * gap - ay * back * gap; if (this.shut(x, y) && !UNITS[us[i].t].fly) { x = o.x!; y = o.y!; } out[i] = [x, y]; }); return out;
  }
  /** The first dream: scouts, more hands, or Power. */
  private dream(o: number, i: number) {
    const p = this.players[o], h = this.builds.find((b) => b.o === o && b.k === 'heart') ?? this.gates.find((g) => g.o === o && g.done >= 1); if (!h || (i !== 0 && i !== 1)) { p.dream = false; p.power += DREAM.hoard; this.ev.push({ k: 'dream', o, n: 2 }); return; } p.dream = false;
    const [t, n] = i ? (['Acolyte', DREAM.hands] as const) : SCOUTS[p.f]; for (let k = 0; k < n; k++) { const side = h.x < this.map.w / 2 ? 1 : -1, u = this.addUnit(t, o, h.x + side * (5.5 + (k >> 1) * 1.4), h.y + (k % 2 ? 1.2 : -1.2)); this.unstick(u); this.ev.push({ k: 'arrive', id: u.id, x: u.x, y: u.y, o, t }); } this.count(); this.ev.push({ k: 'dream', o, n: i, x: h.x, y: h.y });
  }
  /** Can this side still come back? It needs a Gate, or an Acolyte who can claim one, now or on the way. */
  hopeless(i: number) { return !this.holds(i) && (!this.builds.some((b) => b.o === i && b.k === 'heart') || !(this.units.some((u) => u.o === i && u.t === 'Acolyte' && !u.copy && u.hp > 0) || this.circles.some((c) => c.o === i && c.t === 'Acolyte'))); }
  /** Where a creature runs to: the nearest Gate of its side, or the Heart when there is none. */
  refuge(u: Unit): Gate | Build | null { let to: Gate | Build | null = null, bd = 1e9; for (const g of this.gates) if (g.o >= 0 && g.done >= 1 && this.ally(g.o, u.o)) { const q = dist(g, u); if (q < bd) { bd = q; to = g; } } return to ?? this.builds.find((b) => b.o === u.o && b.k === 'heart') ?? null; }
  /** Runs home. Nothing can be ordered of it until it gets there. The Undead have nothing to fear. */
  flee(u: Unit): boolean { if (u.t === 'Undead' || UNITS[u.t].meek || u.away || u.ord.k === 'flee') return false; const g = this.refuge(u); if (!g || this.gap(u, g) < 6) return false; if (u.carry.length) this.drop(u); u.q = []; this.give(u, { k: 'flee', id: g.id }); this.ev.push({ k: 'flee', id: u.id, x: u.x, y: u.y, o: u.o }); return true; }
  /** Lets go of whatever is in its grip. */
  release(u: Unit) { if (!u.fin) return; const v = this.ents.get(u.finId); if (v?.e === 'u') v.held = 0; u.fin = 0; this.ev.push({ k: 'loose', id: u.id, id2: u.finId, x: u.x, y: u.y, o: u.o }); }
  give(u: Unit, o: Order) { this.release(u); u.ord = o; u.tgt = 0; u.stuck = 0; if (u.hit && o.k !== 'attack') { u.hit = 0; } }
  private done(u: Unit) { const n = u.q.shift(); this.give(u, n ?? { k: 'idle' }); }
  trickReady(u: Unit) { const t = TRICKS[u.t]; return !!t && u.trick <= this.tick && u.stun <= this.tick && u.sleep <= this.tick && !u.away && !u.copy && u.held <= this.tick && u.ord.k !== 'flee' && (!t.book || this.has(u.o, t.book)); }
  useTrick(u: Unit, x: number, y: number, t?: Ent) { const k = TRICKS[u.t]!; if (!this.trickReady(u)) return false; this.release(u); const ox = u.x, oy = u.y; if (!k.use(this, u, x, y, t)) return false; tricked(this, u, ox, oy, t); u.trick = this.tick + Math.round(k.cd(this, u) * T); if (u.hide > this.tick && u.t !== 'FlyingPolyp') u.hide = 0; this.ev.push({ k: 'trick', id: u.id, id2: t?.id, x: u.x, y: u.y, x2: t?.x ?? x, y2: t?.y ?? y, o: u.o, t: u.t }); return true; }
  drop(u: Unit) { if (u.t === 'Byakhee' && u.carry.length && this.knows(u.o, 'yStones')) { for (const v of this.foes(u.o, u.x, u.y, 3.5, (v) => !UNITS[v.t].fly)) { this.damage(v, 30 * u.carry.length, null, u.o); if (!UNITS[v.t].god) v.stun = Math.max(v.stun, this.tick + T); } this.ev.push({ k: 'slam', id: u.id, x: u.x, y: u.y, o: u.o }); } for (const c of u.carry) { const v = this.addUnit(c.t, c.o, u.x + this.rnd() - .5, u.y + this.rnd() - .5); v.hp = c.hp; } u.carry = []; }

  // ------------------------------------------------------------------ hurting and dying
  /** `soft`: a blow from one creature to another, which RULES.hurt turns down. Wards, Omens and storms hit at full strength. */
  damage(t: Ent, n: number, by: Unit | null, o: number, soft = !!by) {
    if (t.e === 'w') { t.hp -= n * (soft ? RULES.brick : 1); this.ev.push({ k: 'hit', id: t.id, id2: by?.id, x: t.x, y: t.y, n, o }); if (t.hp <= 0) { this.ents.delete(t.id); this.walls = this.walls.filter((w) => w !== t); this.fence(t, 0); this.ev.push({ k: 'opened', id: t.id, x: t.x, y: t.y, o }); } return; }
    if (t.e === 'g' && t.done <= 0) return; if (t.e === 'u') { if (t.away) return; if (soft && !UNITS[t.t].worker) n *= RULES.hurt; if (t.guard > this.tick) n *= .5; if (t.ord.k === 'flee') n *= by && UNITS[by.t].range <= 3 ? RULES.fleeClaw : RULES.fleeShot; if (t.fin && n >= t.max * RULES.finBreak) this.release(t); t.sleep = 0; t.hurt = this.tick; if (by && t.ord.k === 'idle' && !t.tgt && !UNITS[t.t].worker && this.canHit(t, by)) t.tgt = by.id; }
    else if (t.e !== 'c') { if (soft) n *= RULES.brick; if (t.e === 'b') { if (t.walk) n *= 1.5; t.hurt = this.tick; } this.warn(t); }
    t.hp -= n; this.ev.push({ k: 'hit', id: t.id, id2: by?.id, x: t.x, y: t.y, n, o }); if (t.hp > 0) return;
    if (t.e === 'u') this.kill(t, o, by); else if (t.e === 'c') { this.players[t.o].power += this.unitCost(t.o, t.t) / 2; this.removeCircle(t); this.ev.push({ k: 'broken', x: t.x, y: t.y, o: t.o }); }
    else if (t.e === 'g') this.loseGate(t, o); else { const c = buildCost(t.k, this.players[t.o].f); if (o >= 0 && !this.ally(o, t.o)) this.players[o].power += Math.round(c * .25); this.removeBuild(t); toppled(this, t); this.ev.push({ k: 'fall', x: t.x, y: t.y, o: t.o, t: t.k, id: t.id }); if (t.k === 'pit' && t.done >= 1) this.addUnit(ROSTER[this.players[t.o].f][3], -1, t.x, t.y); }
  }
  private warned = new Map<number, number>();
  private warn(t: Build | Gate) { if (t.o < 0 || (this.warned.get(t.o) ?? -9999) > this.tick - 12 * T) return; this.warned.set(t.o, this.tick); this.ev.push({ k: 'alarm', x: t.x, y: t.y, o: t.o }); }
  kill(u: Unit, by: number, src: Unit | null, quiet = false) {
    if (!this.ents.has(u.id)) return; const d = UNITS[u.t]; this.ents.delete(u.id); u.hp = 0; if (u.carry.length) this.drop(u); const own = u.o >= 0 ? this.players[u.o] : null, foe = by >= 0 && !this.ally(by, u.o) ? this.players[by] : null;
    if (u.copy) { this.ev.push({ k: 'gone', id: u.id, x: u.x, y: u.y, o: u.o, t: u.t }); faded(this, u); return; }
    let used = false; if (!quiet) { applaud(this, u); mourn(this, u); used = fallen(this, u, by, src); } if (u.t === 'Dweller' && u.o >= 0) for (let i = 0; i < u.age; i++) this.raise(u.o, u.x + (this.rnd() - .5) * 5, u.y + (this.rnd() - .5) * 5); if (own && !quiet) { own.n.lost++; if (u.t === 'Acolyte') { own.n.lostCult++; if (this.has(u.o, 'Passion')) own.power += d.cost; } }
    if (own && d.god) own.gods++;
    if (foe) { foe.n.kills++; const cult = d.worker || u.t === 'HighPriest'; if (cult) { foe.n.cult++; if (src && !UNITS[src.t].worker && !UNITS[src.t].god && !this.units.some((v) => v.hp > 0 && this.ally(v.o, u.o) && !UNITS[v.t].worker && !UNITS[v.t].meek && v !== u && d2(v.x, v.y, u.x, u.y) < 81)) { this.capture(by, u.t); this.ev.push({ k: 'caught', id: u.id, id2: src.id, x: u.x, y: u.y, o: by, t: u.t }); return; } } }
    this.ev.push({ k: 'die', id: u.id, x: u.x, y: u.y, o: u.o, t: u.t, n: quiet ? 1 : 0 });
    if (quiet || used || d.god || d.meek) return; const act = this.zones.find((z) => z.k === 'act' && d2(z.x, z.y, u.x, u.y) < z.r * z.r); if (act) { this.raise(act.o, u.x, u.y); return; }
    this.corpses.push({ x: u.x, y: u.y, t: u.t, o: u.o, until: this.tick + RULES.corpse * T }); for (const v of this.units) if (v.t === 'Ghoul' && v.hp > 0 && this.has(v.o, 'Necrophagy') && d2(v.x, v.y, u.x, u.y) < 100) v.hp = Math.min(v.max, v.hp + 25);
  }
  capture(by: number, t: UnitType) { const p = this.players[by]; p.power += RULES.captive * (this.has(by, 'Abduct') ? 2 : 1); p.n.caught++; if (t === 'HighPriest' && ++p.n.priests <= RULES.priestSigns) this.sign(by); }
  sign(o: number) { const v = [2, 4, 6][(this.rnd() * 3) | 0]; this.players[o].signs.push(v); this.ev.push({ k: 'sign', o, n: v }); }
  /** The dead get up. Told what the body was, a big one may rise as itself. */
  raise(o: number, x: number, y: number, was?: UnitType) { const p = this.players[o]; if (was && UNITS[was].sup >= 4 && !UNITS[was].giant && this.knows(o, 'yWhole')) { const u = this.addUnit(was, o, x, y); u.brood = 4; u.crumble = this.tick + 45 * T; u.ord = { k: 'amove', x, y, sx: x, sy: y }; p.n.raised++; this.ev.push({ k: 'rise', id: u.id, x, y, o, t: was }); return u; } if (p.sup + 1 > RULES.supMax) return null; p.sup++; const u = this.addUnit('Undead', o, x, y); u.crumble = this.tick + RULES.crumble * T; u.ord = { k: 'amove', x, y, sx: x, sy: y }; p.n.raised++; this.ev.push({ k: 'rise', id: u.id, x, y, o }); return u; }
  removeBuild(b: Build) { this.ents.delete(b.id); this.builds = this.builds.filter((x) => x !== b); if (!b.walk) this.block(b.x, b.y, BUILDS[b.k].size, 0); for (const s of this.spots) if (s.id === b.id) s.keep = false; for (const c of [...this.circles]) if (c.home === b.id) { this.players[c.o].power += this.unitCost(c.o, c.t); this.removeCircle(c); } else if (c.by === b.id) { c.by = 0; c.at = 0; } for (const d of this.players[b.o]?.deep ?? []) if (d.by === b.id) { d.by = 0; d.at = 0; d.time = 0; } }
  removeCircle(c: Circle) { this.ents.delete(c.id); this.circles = this.circles.filter((x) => x !== c); const b = this.ents.get(c.by); if (b?.e === 'b') b.busy = 0; this.count(); }
  private loseGate(g: Gate, to: number) { this.ev.push({ k: 'gatefall', x: g.x, y: g.y, o: g.o, id: g.id }); for (const s of this.spots) if (s.id === g.id) { s.keep = false; s.id = 0; } g.o = -1; g.done = 0; setPost(g, 0); g.postUp = 0; g.sap = 0; g.hp = 0; g.hidden = false; g.cap = 0; g.capBy = -1; if (to >= 0) this.players[to].power += 40; }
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
  private findTarget(u: Unit, r: number): Ent | null {
    let best: Ent | null = null, bs = 1e9; const mad = u.mad > this.tick; if (u.taunt > this.tick) { const t = this.ents.get(u.tauntBy); if (t && this.canHit(u, t)) return t; }
    for (const v of this.near(u.x, u.y, r + UNITS[u.t].r, (v) => v !== u && (mad || (!this.ally(v.o, u.o) && this.sees(u.o, v))) && this.canHit(u, v))) { const s = this.gap(u, v) + (UNITS[v.t].worker ? 3 : 0); if (s < bs) { bs = s; best = v; } } if (best || mad) return best;
    for (const c of this.circles) if (!this.ally(c.o, u.o) && this.sees(u.o, c)) { const s = this.gap(u, c); if (s < r && s < bs) { bs = s; best = c; } }
    for (const b of this.builds) if (!this.ally(b.o, u.o) && this.sees(u.o, b)) { const s = this.gap(u, b) + (b.k === 'ward' || b.k === 'eye' ? -3 : 2); if (s < r && s < bs) { bs = s; best = b; } }
    for (const g of this.gates) if (g.o >= 0 && g.done > 0 && !this.ally(g.o, u.o)) { const s = this.gap(u, g) + 2; if (s < r && s < bs) { bs = s; best = g; } } return best;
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
    const t = this.ents.get(s.to), by = this.ents.get(s.from), src = by?.e === 'u' ? by : null, soft = by?.e !== 'b'; if (t && t.hp > 0) { s.x = t.x; s.y = t.y; this.damage(t, s.dmg, src, s.o, soft); if (src) struck(this, src, t); else if (by?.e === 'b' && by.k === 'ward' && t.e === 'u') warded(this, by, t); if (src?.t === 'HighPriest' && t.e === 'u' && t.t === 'Acolyte' && t.hp > 0 && this.has(s.o, 'Dreams') && !this.ally(t.o, s.o)) this.convert(t, s.o); }
    if (s.splash) for (const v of this.near(s.x, s.y, s.splash, (v) => v.id !== s.to && !this.ally(v.o, s.o) && (s.air || !UNITS[v.t].fly))) this.damage(v, s.dmg * .6, src, s.o, soft);
  }
  convert(t: Unit, o: number) { if (this.players[o].sup + 1 > this.players[o].supMax) return; t.o = o; t.q = []; this.give(t, { k: 'idle' }); this.count(); this.ev.push({ k: 'convert', id: t.id, x: t.x, y: t.y, o }); }
  power(u: Unit) { return UNITS[u.t].dps * UNITS[u.t].period * strength(this, u) * (u.t === 'Acolyte' && this.has(u.o, 'Frenzy') ? 3 : 1) * (1 + (u.t === 'Shoggoth' && this.has(u.o, 'Absorb') ? u.grow * .2 : 0)) * (u.broke ? RULES.broken : 1) * u.size * (1 - u.doze); }
  speed(u: Unit) { const d = UNITS[u.t], t = this.tick; let v = d.speed; if (u.ord.k === 'flee') v *= RULES.fleeFast; if (!d.fly) { const w = this.wet(u.x, u.y); if (w) { const deep = this.landAt(u.x, u.y) === 1; v *= u.o >= 0 && this.players[u.o].f === 'GC' && !d.worker ? (d.swim && deep ? 1.33 : RULES.waterHaste) : d.swim ? 1.33 : deep || !shoal(this, u.x, u.y) || !this.high ? .6 : .8; } } if (u.slow > t) v *= u.slowK; if (u.haste > t) v *= 1.5; if (u.t === 'Byakhee' && this.has(u.o, 'Shriek')) v *= 1.4; if (u.t === 'Undead' && u.brood !== 2 && this.has(u.o, 'ScreamingDead') && this.near(u.x, u.y, 14, (k) => k.o === u.o && (k.t === 'KingInYellow' || k.t === 'Hastur')).length) v *= 1.7; return v; }
  /** Head for a place. True once close enough. */
  private go(u: Unit, x: number, y: number, near = .35, k = 1, gx = x, gy = y): boolean {
    const dx = x - u.x, dy = y - u.y, d = Math.sqrt(dx * dx + dy * dy); if (d <= near) return true; if (u.root > this.tick) return false; const def = UNITS[u.t], v = this.speed(u) * k / T; let tx = x, ty = y;
    if (!def.fly && (d > 2.5 || this.shut(x, y))) { const how = def.swim ? 'swim' : 'walk'; if (d > 14 ? d > 70 || !this.open(u, x, y) : !this.clear(u.x, u.y, x, y)) { if (d < 12) { gx = x; gy = y; } const n = (d < 26 ? this.paths.next(this.paths.field(gx | 0, gy | 0, how, 420), u.x, u.y) : null) ?? this.paths.next(this.paths.field(gx | 0, gy | 0, how), u.x, u.y); if (n) { tx = n.x; ty = n.y; } } }
    const ex = tx - u.x, ey = ty - u.y, e = Math.sqrt(ex * ex + ey * ey) || 1, s = Math.min(v, e); u.vx = ex / e * s; u.vy = ey / e * s; u.fx = ex / e; u.fy = ey / e; return false;
  }
  clear(ax: number, ay: number, bx: number, by: number) { const n = Math.ceil(Math.sqrt(d2(ax, ay, bx, by)) * 1.5) || 1; for (let i = 1; i <= n; i++) if (this.shut(ax + (bx - ax) * i / n, ay + (by - ay) * i / n)) return false; return true; }
  /** Nothing in the way of a body this wide, and no water to wade through. Then it walks straight there. */
  private open(u: Unit, x: number, y: number) { const dx = x - u.x, dy = y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1, r = Math.min(1.2, UNITS[u.t].r), ox = -dy / d * r, oy = dx / d * r, n = Math.ceil(d * 1.2), swim = !!UNITS[u.t].swim; for (let i = 1; i <= n; i++) { const a = u.x + dx * i / n, b = u.y + dy * i / n; if (this.shut(a, b) || (!swim && this.landAt(a, b) === 1)) return false; if (i < n && (this.shut(a + ox, b + oy) || this.shut(a - ox, b - oy))) return false; } return true; }
  /** Can any of these get to that spot? Flyers always can. */
  reaches(us: Unit[], x: number, y: number) { return us.some((u) => UNITS[u.t].fly || this.paths.joined(u.x, u.y, x, y)); }
  private act(u: Unit) {
    const t = this.tick, d = UNITS[u.t]; u.vx = u.vy = 0;
    if (u.copy && u.copy <= t) { this.kill(u, -1, null); return; } if (u.away) { if (u.t === 'Hastur') u.away = u.away > t ? u.away : 0; else if (u.away <= t) { u.away = 0; this.ev.push({ k: 'surface', id: u.id, x: u.x, y: u.y, o: u.o }); } else return; }
    if (t % T === 0 && u.hp < u.max) u.hp = Math.min(u.max, u.hp + mend(this, u) * (u.hurt > t - 5 * T ? RULES.hurt : 1));
    if (u.hop > t) { u.hit = 0; const x = u.x + u.hvx, y = u.y + u.hvy; if (!d.fly && this.shut(x, y)) u.hop = t; else { u.vx = u.hvx; u.vy = u.hvy; } return; }
    if (u.lure) { if (u.sleep <= t) u.lure = 0; else { const g = this.gates.filter((g) => g.o === u.lure - 1 && g.done >= 1).sort((a, b) => dist(a, u) - dist(b, u) || a.id - b.id)[0]; if (g && u.stun <= t) this.go(u, g.x, g.y, 4, .7); u.hit = 0; return; } }
    if (u.stun > t || u.sleep > t) { u.hit = 0; this.release(u); return; }
    if (u.held > t) { u.hit = 0; return; }
    if (u.flee > t) { u.hit = 0; this.release(u); this.go(u, Math.max(3, Math.min(this.map.w - 3, u.x + u.flx * 6)), Math.max(3, Math.min(this.map.h - 3, u.y + u.fly * 6)), .1, 1.2); return; }
    if (u.fin) return this.finish(u);
    if (u.hit) { const v = this.ents.get(u.hitId); if (v) this.face(u, v); if (u.hit > t) return; u.hit = 0; if (v && this.canHit(u, v) && this.gap(u, v) < d.range + 2.2) { const far = d.range > 3 ? Math.max(1, Math.round(this.gap(u, v) / 22 * T)) : 0; this.shots.push({ at: t + far, from: u.id, to: v.id, dmg: this.power(u), splash: d.splash ?? 0, o: u.mad > t ? -2 : u.o, air: !!d.air || !!d.fly, x: v.x, y: v.y }); if (far) this.ev.push({ k: 'shot', id: u.id, id2: v.id, x: u.x, y: u.y, x2: v.x, y2: v.y, o: u.o, n: far, t: u.t }); } return; }
    const o = u.ord, busy = o.k === 'chant' || o.k === 'claim' || o.k === 'build' || o.k === 'ritual' || o.k === 'cave' || o.k === 'dive' || o.k === 'haul' || o.k === 'ferry' || o.k === 'dash' || o.k === 'feed' || o.k === 'cell' || o.k === 'unfold' || o.k === 'flee' || o.k === 'charge' || !!d.meek;
    if (o.k === 'flee') { u.hit = 0; let g = this.ents.get(o.id!); if (!g || g.o < 0 || !this.ally(g.o, u.o) || (g.e === 'g' && g.done < 1)) { g = this.refuge(u) ?? undefined; o.id = g?.id; } if (!g || this.gap(u, g) < 5 || ++u.stuck > 90 * T) { this.ev.push({ k: 'safe', id: u.id, x: u.x, y: u.y, o: u.o }); return this.done(u); } this.go(u, g.x, g.y, 0); return; }
    // fight first: whatever is being attacked, or whatever comes near
    if (!busy || u.mad > t) {
      let v = u.tgt ? this.ents.get(u.tgt) : undefined; if (v && (!this.canHit(u, v) || (u.mad <= t && !this.sees(u.o, v)) || (o.k !== 'attack' && u.mad <= t && this.ally(v.o, u.o)))) v = undefined; if (!v) u.tgt = 0;
      if (o.k === 'attack' && u.mad <= t) { v = this.ents.get(o.id!); if (!v || !this.canHit(u, v) || (v.o < 0 && v.e === 'g') || this.ally(v.o, u.o)) { this.done(u); return; } u.tgt = v.id; }
      else if (o.k !== 'move' && !(d.worker && !this.has(u.o, 'Frenzy') && o.k === 'idle' && u.hurt < t - 40) && (t + u.id) % 5 === 0) { const w = this.findTarget(u, o.k === 'hold' ? d.range : Math.max(d.range + 1, 10)); if (w && (!v || v.e !== 'u' || this.gap(u, w) < this.gap(u, v) - 1.5 || u.taunt > t)) { u.tgt = w.id; v = w; } }
      if (v && o.k !== 'move') {
        const g = this.gap(u, v); if (g <= d.range) { this.face(u, v); if (u.cd <= t && this.grip(u, v)) return; if (u.cd <= t) { u.cd = t + Math.round(d.period * T * (u.zeal > t ? RULES.zeal : 1)); u.hit = t + Math.max(1, Math.round(d.wind * T)); u.hitId = v.id; u.hide = 0; this.ev.push({ k: 'atk', id: u.id, id2: v.id, o: u.o }); } return; }
        if (u.t === 'DeepOne' && v.e === 'u' && !UNITS[v.t].fly && g > 2.2 && g < 8 && u.leap <= t && u.root <= t && this.knows(u.o, 'gLeap') && this.clear(u.x, u.y, v.x, v.y)) { const l = dist(u, v), k = (l - this.radius(v) - .6) / l; u.leap = t + 9 * T; this.hurl(u, u.x + (v.x - u.x) * k, u.y + (v.y - u.y) * k, 15, false); if (!UNITS[v.t].god && !UNITS[v.t].giant) v.stun = Math.max(v.stun, u.hop + .7 * T); return; }
        if (o.k !== 'hold') { if (o.k === 'idle' && o.x === undefined) { o.x = u.x; o.y = u.y; } if (o.k === 'idle' && d2(u.x, u.y, o.x!, o.y!) > 324) { u.tgt = 0; } else { this.go(u, v.x, v.y, 0); return; } } else u.tgt = 0;
      } else if (o.k === 'idle' && o.x !== undefined && !v) { if (this.go(u, o.x, o.y!, 1.5)) o.x = undefined; return; }
    }
    if (o.k === 'move' || o.k === 'amove') { const x = o.sx ?? o.x!, y = o.sy ?? o.y!; if (this.go(u, x, y, .4, 1, o.x!, o.y!)) return this.done(u); const near = d2(u.x, u.y, x, y); if (near < 36) { if (++u.stuck > 50) this.done(u); } else if (u.root > t) { /* held fast: it keeps its order */ } else if (o.px === undefined || ++u.stuck > 60) { const still = o.px !== undefined && d2(u.x, u.y, o.px, o.py!) < 6; u.stuck = 0; o.px = u.x; o.py = u.y; /* going nowhere in a crowd: first find its own way to its own place, then settle for this one */ if (still && near < 1600) { if (o.x === x && o.y === y) this.done(u); else { o.x = x; o.y = y; } } } return; }
    if (o.k === 'chant') { const g = this.ents.get(o.id!); if (g?.e !== 'g' || !this.ally(g.o, u.o)) return this.done(u); if (this.ring(u, g, 2.9)) g.count++; return; }
    if (o.k === 'claim') { const g = this.ents.get(o.id!); if (g?.e !== 'g') return this.done(u); if (g.o >= 0 && this.ally(g.o, u.o) && g.done >= 1) { u.ord = { k: 'chant', id: g.id }; return; } if (this.ring(u, g, 2.9)) this.claim(u, g); return; }
    if (o.k === 'build' || o.k === 'ritual') { const b = this.ents.get(o.id!); if (b?.e !== 'b' || b.o !== u.o || (o.k === 'build' ? b.done >= 1 : !b.ritual) || b.walk) return this.done(u); if (this.gap(u, b) < 1.1) { this.face(u, b); b.prog++; } else this.go(u, b.x, b.y, 0); return; }
    if (o.k === 'feed') { const b = this.ents.get(o.id!); if (b?.e !== 'b' || b.o !== u.o || levelOf(this, b) >= 3) return this.done(u); if (this.gap(u, b) < 1.1) { b.fed += RULES.fed; this.players[u.o].n.gave++; this.ev.push({ k: 'given', x: u.x, y: u.y, o: u.o, id: b.id }); this.kill(u, -1, null, true); } else this.go(u, b.x, b.y, 0); return; }
    if (o.k === 'cell') { const g = this.ents.get(o.id!); if (g?.e !== 'g' || g.o < 0 || this.ally(g.o, u.o)) return this.done(u); if (this.gap(u, g) < 2.6) { this.face(u, g); if ((o.n = (o.n ?? 0) + 1) > 2 * T && !sink(this, u, g)) this.done(u); } else this.go(u, g.x, g.y, 0); return; }
    if (o.k === 'unfold') { if (this.go(u, o.x!, o.y!, 1) || (Math.abs(u.vx) + Math.abs(u.vy) < .02 && ++u.stuck > 100)) unfold(this, u); return; }
    if (o.k === 'cave') { const b = this.ents.get(o.id!); if (b?.e !== 'b' || b.k !== 'signature' || !this.ally(b.o, u.o) || (this.players[b.o].f !== 'GC' && !this.knows(b.o, 'cDoors'))) return this.done(u); if (this.gap(u, b) < 1.4) { const out = this.builds.filter((c) => c.k === 'signature' && c.o === b.o && c !== b && c.done >= 1).sort((a, z) => dist(z, b) - dist(a, b) || a.id - z.id)[0]; if (out) { this.ev.push({ k: 'dive', id: u.id, x: u.x, y: u.y, o: u.o }); u.x = out.x + (this.rnd() - .5) * 3; u.y = out.y + BUILDS.signature.size / 2 + 1.2 + this.rnd() * 2; u.away = t + 2 * T; } return this.done(u); } this.go(u, b.x, b.y, 0); return; }
    if (o.k === 'dive') { if (this.wet(u.x, u.y)) { const far = Math.sqrt(d2(u.x, u.y, o.x!, o.y!)); this.ev.push({ k: 'dive', id: u.id, x: u.x, y: u.y, o: u.o }); for (let i = 0; i < 12; i++) { const x = o.x! + (this.rnd() - .5) * 8, y = o.y! + (this.rnd() - .5) * 8; if (this.wet(x, y)) { u.x = x; u.y = y; break; } if (i === 11) { u.x = o.x!; u.y = o.y!; } } u.away = t + Math.round((1 + far / 12) * T); return this.done(u); }
      if (o.n === undefined) { let best = 1e9; for (let y = -40; y <= 40; y += 2) for (let x = -40; x <= 40; x += 2) { const q = x * x + y * y; if (q < best && this.wet(u.x + x, u.y + y)) { best = q; o.sx = u.x + x; o.sy = u.y + y; } } o.n = 1; if (best === 1e9) return this.done(u); } if (o.sx !== undefined) this.go(u, o.sx, o.sy!, .3); return; }
    if (o.k === 'haul') { let to: Ent | null = null, bd = 1e9; for (const g of [...this.gates.filter((g) => g.o === u.o && g.done >= 1), ...this.builds.filter((b) => b.o === u.o && b.k === 'heart')]) { const q = dist(g, u); if (q < bd) { bd = q; to = g; } } if (!to || !u.carry.length) { this.drop(u); return this.done(u); } if (this.gap(u, to) < 1.5) { for (const c of u.carry) this.capture(u.o, c.t); this.ev.push({ k: 'caught', id: u.id, x: to.x, y: to.y, o: u.o, t: 'home' }); u.carry = []; return this.done(u); } this.go(u, to.x, to.y, 0, .8); return; }
    if (o.k === 'ferry') { if (this.go(u, o.x!, o.y!, 1.5)) { if (this.shut(u.x, u.y)) { o.x = this.map.w / 2; o.y = this.map.h / 2; return; } this.drop(u); this.done(u); } return; }
    if (o.k === 'charge') { const w = this.walls.find((w) => this.gap(u, w) < 1.2); if (w) this.damage(w, 1e5, null, u.o); if (this.go(u, o.x!, o.y!, 1, 3.4) || ++u.stuck > 3 * T || Math.abs(u.vx) + Math.abs(u.vy) < .02) { for (const b of [...this.builds, ...this.gates]) if (b.o >= 0 && !this.ally(b.o, u.o) && this.gap(u, b) < 3) this.damage(b, 160, null, u.o); this.ev.push({ k: 'slam', id: u.id, x: u.x, y: u.y, o: u.o }); this.done(u); } return; }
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
        const ma = a.r * a.r * (u.vx || u.vy ? 1 : u.ord.k === 'chant' || u.root > this.tick ? 6 : 1.6), mb = b.r * b.r * (v.vx || v.vy ? 1 : v.ord.k === 'chant' || v.root > this.tick ? 6 : 1.6), k = (r - d) * .5 / d / (ma + mb); u.x -= dx * k * mb; u.y -= dy * k * mb; v.x += dx * k * ma; v.y += dy * k * ma;
        const side = (r - d) * .12 / d; if (u.vx || u.vy) { u.x += dy * side; u.y -= dx * side; } if (v.vx || v.vy) { v.x -= dy * side; v.y += dx * side; }
      }
    }
    for (const u of us) { if (u.hp <= 0) continue; u.x = Math.max(2.2, Math.min(w - 2.2, u.x)); u.y = Math.max(2.2, Math.min(h - 2.2, u.y)); if (UNITS[u.t].fly || !this.shut(u.x, u.y)) continue; this.unstick(u); }
  }
  private unstick(u: { x: number; y: number }) { const cx = u.x | 0, cy = u.y | 0; for (let r = 1; r < 14; r++) { let best = 1e9, bx = 0, by = 0; for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { if (this.shut(x + .5, y + .5)) continue; const px = Math.max(x + .05, Math.min(x + .95, u.x)), py = Math.max(y + .05, Math.min(y + .95, u.y)), q = d2(px, py, u.x, u.y); if (q < best) { best = q; bx = px; by = py; } } if (best < 1e9) { u.x = bx; u.y = by; return; } } }
  private actBuild(b: Build) {
    const p = this.players[b.o], d = BUILDS[b.k], t = this.tick; if (!this.ents.has(b.id)) return;
    if (b.done < 1) { const speed = p.f === 'YS' ? Math.min(6, b.prog) / 2 : p.f === 'BG' ? 1 / 1.5 : p.f === 'CC' ? d.time / RULES.unfold : 1; b.prog = 0; const k = speed / (d.time * T); b.done += k; b.hp = Math.min(b.max, b.hp + b.max * (p.f === 'BG' ? .9 : .85) * k); if (b.done >= 1) this.finished(b); return; }
    if (b.walk) { const w = b.walk, dx = w.x - b.x, dy = w.y - b.y, l = Math.sqrt(dx * dx + dy * dy), v = (b.k === 'heart' ? 1.6 : 2.2) / T; if (t % 12 === 0 && this.knows(b.o, 'yTread')) for (const f of this.foes(b.o, b.x, b.y, d.size / 2 + 1.2, (f) => !UNITS[f.t].fly && !UNITS[f.t].god)) { const q = dist(f, b) || 1; this.damage(f, 55, null, b.o); this.hurl(f, f.x + (f.x - b.x) / q * 4, f.y + (f.y - b.y) / q * 4, 8); } if (l > .4) { const n = this.paths.next(this.paths.field(w.x | 0, w.y | 0, 'walk'), b.x, b.y), tx = n && l > 4 ? n.x : w.x, ty = n && l > 4 ? n.y : w.y, e = Math.sqrt(d2(tx, ty, b.x, b.y)) || 1; b.x += (tx - b.x) / e * Math.min(v, e); b.y += (ty - b.y) / e * Math.min(v, e); return; }
      const spot = this.settle(b.o, b.k, b.x, b.y, b.id); if (!spot) { b.walk = { x: b.x + (this.rnd() - .5) * 14, y: b.y + (this.rnd() - .5) * 14 }; if (this.landAt(b.walk.x, b.walk.y) !== 0) b.walk = { x: b.x, y: b.y }; return; } [b.x, b.y] = spot; b.walk = null; this.block(b.x, b.y, d.size, b.id); if (b.k === 'heart') this.spots.push({ x: b.x, y: b.y, r: 4, max: RULES.heartStain, o: b.o, keep: true, kind: 'heart', id: b.id }); this.ev.push({ k: 'plant', id: b.id, x: b.x, y: b.y, o: b.o }); return; }
    if (t % 20 === b.id % 20) { const z = this.zones.some((z) => z.k === 'dark' && !this.ally(z.o, b.o) && d2(z.x, z.y, b.x, b.y) < z.r * z.r); b.on = !z && !smothered(this, b) && (b.k === 'heart' || p.f === 'CC' || this.ally(this.stainAt(b.x, b.y), b.o)); if (b.hp < b.max && b.hurt < t - 15 * T && p.f !== 'YS') b.hp = Math.min(b.max, b.hp + b.max * (p.f === 'BG' ? .02 : .006)); if (b.hurt > t - 5 * T) b.shown = true; else b.shown = false; }
    if (b.auto && t % 10 === b.id % 10) standing(this, b);
    if ((b.k === 'ward' || b.k === 'eye') && b.cd <= t && b.on && !this.starved(b.o)) { const sky = b.k === 'eye', r = sky ? 11 : 14; let best: Unit | null = null, bd = 1e9; for (const u of this.foes(b.o, b.x, b.y, r, (u) => !!UNITS[u.t].fly === sky)) { const q = dist(u, b); if (q < bd) { bd = q; best = u; } } if (best) { const n = Math.max(1, Math.round(bd / 26 * T)); b.cd = t + (sky ? 20 : 40); b.shown = true; if (p.f === 'BG' && !sky) { best.slow = t + 2 * T; best.slowK = .55; } this.shots.push({ at: t + n, from: b.id, to: best.id, dmg: sky ? 24 : p.f === 'GC' ? 70 : 46, splash: sky ? 0 : 1.2, o: b.o, air: sky, x: best.x, y: best.y }); this.ev.push({ k: 'shot', id: b.id, id2: best.id, x: b.x, y: b.y, x2: best.x, y2: best.y, o: b.o, n, t: b.k }); } }
    if (b.k === 'signature' && b.on && p.f === 'BG' && b.next <= t) { b.next = t + 25 * T; if (this.units.filter((u) => u.brood === b.id).length < 6) { const g = this.addUnit('Ghoul', b.o, b.x, b.y + 4.2); g.brood = b.id; this.ev.push({ k: 'rise', id: g.id, x: g.x, y: g.y, o: b.o }); } }
    if (b.k === 'signature' && b.on && p.f === 'YS' && t % 40 === 0) { const i = this.corpses.findIndex((c) => d2(c.x, c.y, b.x, b.y) < 256); if (i >= 0) { const c = this.corpses[i]; if (this.raise(b.o, c.x, c.y, c.t)) this.corpses.splice(i, 1); } }
    if (b.ritual) {
      const n = b.prog, king = p.f === 'YS' ? court(this, b.o) : 'here'; b.prog = 0; if (n > 0) b.ritualHad = true; if (n >= RULES.ritualBy && b.on && king === 'here') b.ritual++; if (king === 'none' && b.ritual > 1) { b.ritual = 1; this.ev.push({ k: 'restart', x: b.x, y: b.y, o: b.o }); }
      if (b.ritualHad && !this.units.some((u) => u.o === b.o && u.hp > 0 && u.ord.k === 'ritual')) { b.ritual = 0; p.power += Math.round(this.ritualCost(b.o) / 2); this.ev.push({ k: 'ritualfail', x: b.x, y: b.y, o: b.o }); }
      else if (b.ritual > this.riteTicks(b.o)) { b.ritual = 0; arise(this, b.o, b.x, b.y + d.size / 2 + 3); }
    }
  }
  settle(o: number, k: BuildKind, x: number, y: number, id: number): [number, number] | null { const own = this.players[o].f; for (let r = 0; r < 8; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const [a, b] = this.snap(k, x + i, y + j), s = BUILDS[k].size; let ok = true; for (let v = 0; v < s && ok; v++) for (let u = 0; u < s; u++) { const gx = a - s / 2 + u + .5, gy = b - s / 2 + v + .5; if (this.shut(gx, gy) || (this.landAt(gx, gy) === 1 && own !== 'GC')) { ok = false; break; } } if (ok && this.gates.every((g) => Math.abs(g.x - a) > s / 2 + 3.5 || Math.abs(g.y - b) > s / 2 + 3.5)) return [a, b]; } return null; }
  private economy() {
    const t = this.tick;
    for (const g of this.gates) {
      if (g.o >= 0 && g.done > 0 && g.done < 1 && g.cap < t - 30 * T) { this.loseGate(g, -1); } else if (g.o >= 0 && g.done >= 1) {
        if (g.capBy >= 0) { const guards = this.near(g.x, g.y, 9, (u) => this.ally(u.o, g.o) && !UNITS[u.t].worker).length, by = this.near(g.x, g.y, 4, (u) => u.o === g.capBy && u.ord.k === 'claim' && u.ord.id === g.id).length; if (by >= RULES.captureBy && !guards) { g.cap++; if (g.cap > RULES.captureTime * T) { const to = g.capBy, was = g.o; this.loseGate(g, -1); this.winGate(g, to); this.ev.push({ k: 'taken', x: g.x, y: g.y, o: to, n: was }); } } else if (g.cap > 0) g.cap = Math.max(0, g.cap - 2); if (!by) { g.capBy = g.cap ? g.capBy : -1; } }
        else { const p = this.players[g.o]; if (!g.hidden) { g.pay = earn(this, g); p.power += g.pay / T; } else g.pay = 0; if (g.hp < g.max && t % 20 === 0) g.hp = Math.min(g.max, g.hp + 2 * g.count); }
      } g.count = 0;
    }
    this.players.forEach((p, i) => {
      if (!p.alive) return; if (!this.holds(i) && this.builds.some((b) => b.o === i && b.k === 'heart' && b.done >= 1)) p.power += RULES.heartPay / T; if (p.dream && t >= DREAM.until * T) this.dream(i, 2); if (p.f === 'YS' && this.has(i, 'ThirdEye')) p.power += .5 / T * this.spots.filter((s) => s.o === i && s.kind === 'spoil').length;
      if (p.prep && p.prep.at <= t) { const k = p.prep.k; p.ready.push(k); p.prep = null; this.ev.push({ k: 'ready', o: i, t: k }); }
      for (const c of this.circles) if (c.o === i && !c.by) { let best: Build | null = null, bd = 1e9; for (const b of this.builds) if (!b.busy && b.on && b.o === i && (!c.home || c.home === b.id) && able(this, b, c.t)) { const q = dist(b, c); if (q < bd) { bd = q; best = b; } } if (best) { best.busy = c.id; c.by = best.id; c.time = Math.round((UNITS[c.t].time + 1 + Math.max(0, Math.min(8, (bd - 15) / 5.6))) * T * (p.f === 'CC' ? 1 / (.75 + .25 * best.level) : 1)); } }
    });
    for (const c of [...this.circles]) if (c.by) { c.at += this.starved(c.o) ? .5 : 1; if (c.at >= c.time) { const o = c.o, u = this.addUnit(c.t, o, c.x, c.y), from = this.ents.get(c.by), to = from?.e === 'b' ? from.rally : null; u.ord = { k: 'idle' }; this.removeCircle(c); if (c.t === 'KingInYellow') this.players[o].n.king = 1; this.ev.push({ k: 'arrive', id: u.id, x: c.x, y: c.y, o, t: c.t }); const g = c.t === 'Acolyte' ? this.gates.filter((g) => g.o === o && g.done >= 1 && dist(g, u) < 26 && this.units.filter((v) => v.ord.k === 'chant' && v.ord.id === g.id).length < RULES.chanters).sort((a, b) => dist(a, u) - dist(b, u))[0] : null; if (to) this.sendOff(u, to); else if (g) u.ord = { k: 'chant', id: g.id }; } }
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
    for (const u of this.units) if (!u.away) eye(u.o, u.x, u.y, UNITS[u.t].sight); for (const b of this.builds) eye(b.o, b.x, b.y, b.done >= 1 ? BUILDS[b.k].sight : 8); for (const g of this.gates) if (g.o >= 0) eye(g.o, g.x, g.y, RULES.postSight[g.post]); sight(this, eye);
    for (const q of this.map.idols) for (const u of this.near(q.x, q.y, 5, (u) => u.o >= 0)) eye(u.o, q.tx, q.ty, q.r);
    for (const z of this.zones) if (z.k === 'moon') eye(z.o, z.x, z.y, z.r); this.spots.forEach((s) => { if (s.kind === 'spoil' && this.has(s.o, 'ThirdEye')) eye(s.o, s.x, s.y, 14); });
    const team = (e: Ent, hidden: boolean) => { let m = 0; for (let k = 0; k < this.vis.length; k++) if (this.vis[k][this.cell(e.x, e.y)] && (!hidden || this.finds(k, e))) m |= 1 << k; return m; };
    const { fogs } = this.map, inFog = (u: Unit) => fogs.some((f) => d2(f.x, f.y, u.x, u.y) < f.r * f.r), lamps = this.units.filter((u) => u.t === 'Haunter' && !u.copy), stones = this.builds.filter((b) => b.k === 'ward' && b.on && b.done >= 1 && this.knows(b.o, 'cHide')), nights = this.zones.filter((z) => z.k === 'dark' && this.knows(z.o, 'cDark'));
    const towers = this.builds.filter((b) => b.k === 'signature' && b.on && b.done >= 1 && this.players[b.o].f === 'CC');
    for (const u of this.units) { const veil = u.t === 'Cell' || u.hide > t || nights.some((z) => this.ally(z.o, u.o) && d2(z.x, z.y, u.x, u.y) < z.r * z.r) || (u.hit === 0 && u.cd < t - 40 && (inFog(u) || towers.some((b) => b.o === u.o && d2(b.x, b.y, u.x, u.y) < 196) || stones.some((b) => b.o === u.o && d2(b.x, b.y, u.x, u.y) < 100) || (u.t !== 'Haunter' && lamps.some((h) => h.o === u.o && d2(h.x, h.y, u.x, u.y) < 144)))); u.seen = team(u, veil); if (!veil && !UNITS[u.t].fly && this.wet(u.x, u.y)) for (let i = 0; i < this.players.length; i++) if (this.players[i].f === 'GC') u.seen |= this.bit(i); if (u.t === 'Acolyte') for (const b of towers) if (!this.ally(b.o, u.o)) u.seen |= this.bit(b.o); }
    for (const b of this.builds) { const secret = this.players[b.o].f === 'CC' && !b.shown && !b.ritual; b.seen = team(b, secret); if (b.ritual) for (let k = 0; k < this.vis.length; k++) b.seen |= 1 << k; b.known |= b.seen; } for (const g of this.gates) { g.seen = team(g, false); if (g.seen) g.known = (g.known & ~g.seen) | (g.o >= 0 ? g.seen : 0); } for (const c of this.circles) c.seen = team(c, false);
  }
  private finds(k: number, e: Ent) { const mine = (o: number) => o >= 0 && this.players[o].team === k; if (mine(e.o)) return true; if (!(e.e === 'u' && e.t === 'Cell') && this.near(e.x, e.y, e.e === 'b' ? BUILDS[e.k].size / 2 + 6 : 3.5, (u) => mine(u.o)).length) return true; if (this.zones.some((z) => z.k === 'moon' && mine(z.o) && d2(z.x, z.y, e.x, e.y) < z.r * z.r)) return true; return this.builds.some((b) => b.k === 'eye' && b.done >= 1 && b.on && mine(b.o) && d2(b.x, b.y, e.x, e.y) < 256); }
  private second() {
    const t = this.tick; everySecond(this); everyLore(this); everyGiant(this); this.count();
    this.players.forEach((p, i) => {
      if (!p.alive) return; const n = p.n; n.regions = this.regions(i); if (this.units.some((u) => u.o === i && u.t === 'HighPriest' && this.stainAt(u.x, u.y) >= 0 && !this.ally(this.stainAt(u.x, u.y), i))) n.preach = 1;
      const room = this.owns(i, 'reliquary') ? 6 : 3; for (const b of BOOKS[p.f]) if (p.books.length < room && !p.books.includes(b.id)) { const [a, z] = this.bookAt(i, b.id); if (a >= z) { p.books.push(b.id); this.sign(i); this.ev.push({ k: 'book', o: i, t: b.id }); } }
      const team = this.players.map((q, k) => (q.team === p.team ? this.holds(k) : 0)).reduce((a, b) => a + b, 0); if (team >= this.need && t % (RULES.doomEvery * T) === 0) p.doom++;
      if (this.hopeless(i)) { if (++p.homeless === 1) this.ev.push({ k: 'hopeless', o: i }); if (p.homeless >= RULES.banish) this.banish(i); } else p.homeless = 0;
      if (p.doom + this.signSum(i) >= RULES.doomGoal && p.doom > 0) this.win(p.team);
    });
    const left = new Set(this.players.filter((p) => p.alive).map((p) => p.team)); if (left.size === 1 && this.sides > 1) this.win([...left][0]);
  }
  private win(team: number) { if (this.winner >= 0) return; this.winner = team; this.ev.push({ k: 'win', n: team }); }
  banish(i: number) { const p = this.players[i]; p.alive = false; for (const u of [...this.units]) if (u.o === i) this.kill(u, -1, null); for (const b of [...this.builds]) if (b.o === i) { this.removeBuild(b); this.ev.push({ k: 'fall', x: b.x, y: b.y, o: i, t: b.k, id: b.id }); } for (const c of [...this.circles]) if (c.o === i) this.removeCircle(c); for (const g of this.gates) if (g.o === i) this.loseGate(g, -1); p.deep = []; p.boil = null; this.ev.push({ k: 'banish', o: i }); }
  /** How far a player is towards a Spellbook: [now, needed]. */
  bookAt(i: number, id: string): [number, number] {
    const p = this.players[i], n = p.n, g = this.holds(i);
    switch (id) {
      case 'Devolve': return [n.kills, 5]; case 'Submerge': return [this.gates.filter((x) => x.o === i && x.done >= 1 && x.wet).length, 2]; case 'Regenerate': return [n.lost, 10]; case 'Dreams': case 'Madness': return [n.preach, 1]; case 'Absorb': return [n.kills, 20];
      case 'YhaNthlei': case 'ThousandForms': case 'ThousandYoung': return [g, 3]; case 'Abduct': return [n.caught, 3]; case 'Invisibility': return [g, 2]; case 'SeekAndDestroy': return [n.kills, 8]; case 'Emissary': return [Math.floor(p.power), 500];
      case 'Frenzy': return [n.regions, 4]; case 'Ghroth': return [n.regions, 7]; case 'Necrophagy': return [n.ate, 6]; case 'RedSign': return [n.kills, 10]; case 'BloodSacrifice': return [n.gave, 2];
      case 'Passion': return [n.lostCult, 5]; case 'Shriek': return [n.cult, 3]; case 'ScreamingDead': return [n.raised, 15]; case 'Zingaya': return [n.spoiled, 1]; case 'Unnamed': return [n.spoiled, 3]; case 'ThirdEye': return [n.king, 1];
    } return [0, 1];
  }
  /** A short number for comparing two machines, and for tests. */
  check() { let h = this.tick | 0; const mix = (n: number) => { h = Math.imul(h ^ (n * 1024 | 0), 16777619) >>> 0; }; for (const u of this.units) { mix(u.id); mix(u.x); mix(u.y); mix(u.hp); } for (const b of this.builds) { mix(b.id); mix(b.hp); mix(b.x); } for (const p of this.players) { mix(p.power); mix(p.doom); mix(p.act); mix(p.seen); mix(p.deep.length); mix(p.lore); mix(p.arts.length); } for (const g of this.gates) { mix(g.o); mix(g.born); mix(g.cell); } for (const b of this.builds) { mix(b.level); mix(b.fed); } return h; }
}
