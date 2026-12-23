// What makes the four factions different: how each one earns, builds, advances, makes creatures and heals.
// The rules they share live in sim.ts. Same promises here: no clock, no Math.random, nothing browsers disagree about.
import { BUILDS, GOD, LEVEL, OMEN_AT, OMEN_GROW, ROMAN, RULES, STEP, UNITS, type BuildKind, type UnitType } from './data';
import { S2, T, dist, type Build, type Gate, type Sim, type Unit } from './sim';
import { postAt } from './giants';
import { wisdom } from './lore';
import { TRICKS } from './tricks';

/** A creature of Great Cthulhu waiting under the water. It is ready once at reaches time. */
export interface Brew { id: number; t: UnitType; at: number; time: number; by: number }
const near2 = (a: { x: number; y: number }, x: number, y: number, r: number) => (a.x - x) * (a.x - x) + (a.y - y) * (a.y - y) < r * r;

// ------------------------------------------------------------------ the tide
/** Seconds until the tide turns. */
export const tideTurn = (s: Sim) => { const c = (s.tick / T) % RULES.tideEvery, low = RULES.tideEvery - RULES.tideHigh; return c < low ? low - c : RULES.tideEvery - c; };
export const tideHigh = (s: Sim) => s.tides && (s.swell > s.tick || (s.tick / T) % RULES.tideEvery >= RULES.tideEvery - RULES.tideHigh);
/** The land that goes under at high tide. */
export function shallows(w: number, h: number, land: Uint8Array): Uint8Array {
  const out = new Uint8Array(w * h), R = RULES.shallows; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (land[y * w + x] !== 1) continue; if (x > 0 && x < w - 1 && y > 0 && y < h - 1 && land[y * w + x - 1] === 1 && land[y * w + x + 1] === 1 && land[(y - 1) * w + x] === 1 && land[(y + 1) * w + x] === 1) continue;
    for (let b = Math.max(0, y - R); b <= Math.min(h - 1, y + R); b++) for (let a = Math.max(0, x - R); a <= Math.min(w - 1, x + R); a++) if ((a - x) * (a - x) + (b - y) * (b - y) <= R * R && land[b * w + a] === 0) out[b * w + a] = 1; } return out;
}
export const shoal = (s: Sim, x: number, y: number) => { const { w, h } = s.map; return x >= 0 && y >= 0 && x < w && y < h && s.shore[(y | 0) * w + (x | 0)] === 1; };

// ------------------------------------------------------------------ earning
/** What a Gate pays each second with four chanters, before thieves. */
export function gatePay(s: Sim, g: Gate): number { if (g.o < 0) return 0; const f = s.players[g.o].f; return f === 'GC' ? (s.high ? RULES.tidePay : RULES.tideLow) : f === 'BG' ? Math.min(RULES.ripeTo, RULES.ripeFrom + RULES.ripeBy * (s.tick - g.born) / T / 60) : RULES.gatePay; }
/** How ripe a Black Goat Gate is, 0 to 1. */
export const ripeness = (s: Sim, g: Gate) => (g.o >= 0 && s.players[g.o].f === 'BG' && g.done >= 1 ? (gatePay(s, g) - RULES.ripeFrom) / (RULES.ripeTo - RULES.ripeFrom) : 0);
export const cellOf = (s: Sim, g: Gate): Unit | null => { const c = g.cell ? s.ents.get(g.cell) : null; return c?.e === 'u' && c.hp > 0 ? c : null; };
export function earn(s: Sim, g: Gate): number {
  let k = Math.min(RULES.chanters, g.count) / RULES.chanters * gatePay(s, g) * RULES.rich * (s.map.sites[g.site].rich ? RULES.richGate : 1) + RULES.postPay[g.post] * Math.min(RULES.chanters, g.count) / RULES.chanters; if (g.wet && s.has(g.o, 'YhaNthlei')) k += 1; if (s.players.some((q, i) => q.alive && !s.ally(i, g.o) && s.has(i, 'Ghroth'))) k *= .85;
  const c = cellOf(s, g); if (!c) g.cell = 0; else if (!s.ally(c.o, g.o)) { const n = Math.min(k, RULES.cellSteal); k -= n; s.players[c.o].power += n / T; } return k;
}
/** An Acolyte of the Crawling Chaos gives itself up beside an enemy Gate. */
export function sink(s: Sim, u: Unit, g: Gate): boolean { const p = s.players[u.o]; if (p.power < RULES.cellCost || s.units.filter((c) => c.o === u.o && c.t === 'Cell').length >= RULES.cellMost || cellOf(s, g) || g.o < 0 || s.ally(g.o, u.o)) return false; p.power -= RULES.cellCost; const c = s.addUnit('Cell', u.o, u.x, u.y); c.ord = { k: 'hold' }; g.cell = c.id; s.kill(u, -1, null, true); s.ev.push({ k: 'cell', id: g.id, x: g.x, y: g.y, o: c.o }); return true; }
/** Every death near a Yellow Sign creature or building pays it. */
export function applaud(s: Sim, u: Unit) {
  if (u.crumble || u.copy) return; s.players.forEach((p, i) => { if (p.f !== 'YS' || !p.alive) return; const r = RULES.applauseR; if (!s.units.some((v) => v.o === i && v !== u && v.hp > 0 && !v.copy && near2(v, u.x, u.y, r)) && !s.builds.some((b) => b.o === i && b.done >= 1 && near2(b, u.x, u.y, r)) && !(u.o === i)) return;
    const n = Math.round(UNITS[u.t].cost * RULES.applause); p.power += n; p.seen++; p.watched++; p.n.claps += n; s.ev.push({ k: 'applause', x: u.x, y: u.y, o: i, n }); });
}

// ------------------------------------------------------------------ advancing
/** The level of one building: how old a Den is, or what was paid for it. */
export function levelOf(s: Sim, b: Build): number { const p = s.players[b.o]; if (p.f === 'YS') return p.act; if (p.f !== 'BG') return b.level; const a = agedFor(s, b); return b.done < 1 ? 1 : a >= STEP.BG.time[1] ? 3 : a >= STEP.BG.time[0] ? 2 : 1; }
/** Seconds a Black Goat building has grown, counting what it was fed. */
export const agedFor = (s: Sim, b: Build) => (b.done < 1 ? 0 : (s.tick - b.born) / T + b.fed);
/** The best level the whole faction has reached. */
export function reach(s: Sim, o: number): number { const p = s.players[o]; if (p.f === 'YS') return p.act; const l = s.builds.filter((b) => b.o === o && b.done >= 1 && (p.f === 'GC' ? b.k === 'heart' : p.f === 'BG' ? b.k === 'den' : b.k === 'den' || b.k === 'pit')); return l.reduce((n, b) => Math.max(n, levelOf(s, b)), 1); }
export const need = (s: Sim, o: number, k: UnitType | BuildKind) => LEVEL[s.players[o].f][k] ?? 1;
export function whyLevel(s: Sim, o: number, k: UnitType | BuildKind): string { const n = need(s, o, k), f = s.players[o].f; return n <= reach(s, o) ? '' : f === 'BG' ? `Needs a Den of ${STEP.BG.time[n - 2] === 90 ? '90 seconds' : '4 minutes'}` : f === 'CC' ? (k === 'altar' ? 'Needs a Den or Pit at level III' : 'Needs a Pit at level II') : `Needs ${STEP[f].name} ${ROMAN[n]}`; }
/** Can this building bring forth this creature? */
export function able(s: Sim, b: Build, t: UnitType): boolean { const f = s.players[b.o].f, n = need(s, b.o, t); if (b.k !== UNITS[t].from || b.done < 1 || b.walk) return false; return n <= 1 || (f === 'CC' ? b.level : f === 'BG' && b.k === 'den' ? levelOf(s, b) : reach(s, b.o)) >= n; }
export interface Step { name: string; to: number; cost: number; time: number; why: string; /** 0 to 1 while it is under way. */ k: number }
/** The next step up for a building, or for the whole faction where that is how it works. Null when there is nothing left to buy. */
export function stepOf(s: Sim, o: number, b?: Build | null): Step | null {
  const p = s.players[o], d = STEP[p.f]; if (p.f === 'YS') { if (p.act >= 3) return null; const cost = Math.max(0, d.cost[p.act - 1] - RULES.actOff * p.watched); return { name: `Act ${ROMAN[p.act + 1]}`, to: p.act + 1, cost, time: 0, k: 0, why: p.power < cost ? 'Not enough Power' : '' }; }
  if (!b || b.o !== o || b.done < 1) return null;
  if (p.f === 'BG') { const l = levelOf(s, b); if (b.k !== 'den' || l >= 3) return null; const a = agedFor(s, b), from = l > 1 ? d.time[0] : 0; return { name: `Age ${ROMAN[l + 1]}`, to: l + 1, cost: 0, time: Math.ceil(d.time[l - 1] - a), k: (a - from) / (d.time[l - 1] - from), why: s.units.some((u) => u.o === o && u.t === 'Acolyte' && !u.copy) ? '' : 'Needs an Acolyte to feed it' }; }
  if (p.f === 'GC' ? b.k !== 'heart' : b.k !== 'den' && b.k !== 'pit') return null; if (b.level >= 3) return null; const cost = d.cost[b.level - 1], time = d.time[b.level - 1];
  return { name: `${d.name} ${ROMAN[b.level + 1]}`, to: b.level + 1, cost, time, k: b.up ? 1 - (b.up - s.tick) / (time * T) : 0, why: b.up ? 'Already under way' : b.walk ? 'Not while it walks' : p.power < cost ? 'Not enough Power' : '' };
}
export function advance(s: Sim, o: number, id: number) {
  const p = s.players[o], e = s.ents.get(id), b = e?.e === 'b' ? e : null, n = stepOf(s, o, b); if (!n || n.why) return; p.power -= n.cost;
  if (p.f === 'YS') { p.act++; p.watched = 0; s.ev.push({ k: 'level', o, n: p.act }); } else if (p.f === 'BG') { const u = s.units.filter((u) => u.o === o && u.t === 'Acolyte' && !u.copy && !['ritual', 'claim', 'feed'].includes(u.ord.k)).sort((a, c) => dist(a, b!) - dist(c, b!) || a.id - c.id)[0]; if (u) { u.q = []; s.give(u, { k: 'feed', id }); } } else b!.up = s.tick + n.time * T;
}

// ------------------------------------------------------------------ making creatures
export const reserveSup = (s: Sim, o: number) => s.players[o].deep.reduce((n, d) => n + UNITS[d.t].sup, 0);
export const waiting = (s: Sim, o: number) => s.players[o].deep.filter((d) => d.time > 0 && d.at >= d.time);
/** Where Great Cthulhu's reserve may come up. */
export function canSurface(s: Sim, o: number, x: number, y: number): boolean {
  if (s.shut(x, y)) return false; if (s.builds.some((b) => b.o === o && (b.k === 'heart' || b.k === 'signature') && b.done >= 1 && !b.walk && near2(b, x, y, 11)) || s.units.some((u) => u.t === 'Dagon' && u.o === o && !u.copy && near2(u, x, y, 9)) || s.gates.some((g) => g.o === o && g.done >= 1 && (g.post > 0 || (g.wet && s.knows(o, 'gDoors'))) && near2(g, x, y, 9))) return true;
  if (s.landAt(x, y) !== 1 && !shoal(s, x, y)) return false; return s.stainAt(x, y) === o || (s.high && s.lit(o, x, y));
}
export function whySurface(s: Sim, o: number): string { const p = s.players[o]; return p.boil ? 'The water is already boiling' : !waiting(s, o).length ? 'Nothing is ready below' : ''; }
export function surface(s: Sim, o: number, x: number, y: number) { if (s.players[o].f !== 'GC' || whySurface(s, o) || !canSurface(s, o, x, y)) return; s.players[o].boil = { x, y, at: s.tick + RULES.boil * T }; s.ev.push({ k: 'boil', x, y, o }); }
const RINGS: [number, number][] = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]];
function below(s: Sim, o: number) {
  const p = s.players[o];
  for (const d of p.deep) if (!d.by && !d.time) { const b = s.builds.find((b) => b.o === o && !b.busy && b.on && able(s, b, d.t)); if (b) { b.busy = d.id; d.by = b.id; d.time = (UNITS[d.t].time + 1) * T; } } else if (d.by && d.at < d.time) { d.at++; if (d.at >= d.time) { const b = s.ents.get(d.by); if (b?.e === 'b') b.busy = 0; d.by = 0; s.ev.push({ k: 'below', o, t: d.t }); } }
  if (p.boil && p.boil.at <= s.tick) { const { x, y } = p.boil, up = waiting(s, o).sort((a, b) => UNITS[b.t].sup - UNITS[a.t].sup || a.id - b.id); p.boil = null; up.forEach((d, i) => { const r = ((i + 7) / 8 | 0) * 2.6, [a, b] = i ? RINGS[1 + (i - 1) % 8] : RINGS[0]; let X = x + a * r, Y = y + b * r; if (s.shut(X, Y)) { X = x; Y = y; } const u = s.addUnit(d.t, o, X, Y); s.ev.push({ k: 'rise', id: u.id, x: X, y: Y, o, t: d.t }); }); p.deep = p.deep.filter((d) => !up.includes(d)); s.count(); s.ev.push({ k: 'surged', x, y, o, n: up.length }); }
}
/** A free place for a circle beside a building. */
function beside(s: Sim, b: Build, skip = 0): [number, number] | null { const r = BUILDS[b.k].size / 2 + 1.8; for (let i = 0; i < 16; i++) { const [a, c] = RINGS[1 + (i + skip * 3) % 8], q = r * (Math.abs(a) < 1 && Math.abs(c) < 1 && a !== 0 && c !== 0 ? 1.4 : 1) + (i > 7 ? 2.5 : 0), x = b.x + a * q, y = b.y + c * q; if (!s.shut(x, y) && !s.circles.some((k) => near2(k, x, y, 1.5))) return [x, y]; } return null; }
/** A building with a standing order starts the next one as soon as it is free and there is Power to spare. Acolytes stop when every Gate is full. */
export function standing(s: Sim, b: Build) {
  const t = b.auto!, o = b.o, p = s.players[o]; if (b.busy || !b.on || !able(s, b, t) || s.whyUnit(o, t) || p.power < s.unitCost(o, t) + RULES.standing) return; if (t === 'Acolyte' && s.units.filter((u) => u.o === o && u.t === t && !u.copy).length >= RULES.chanters * s.gates.filter((g) => g.o === o && g.done > 0).length + 2) return;
  if (p.f === 'GC' && t !== 'Acolyte') { if (p.deep.some((d) => !d.by && !d.time)) return; s.brew(o, t); return; } if (s.circles.some((c) => c.home === b.id)) return; const at = beside(s, b); if (at) s.call(o, t, at[0], at[1], b.id);
}
/** One order, and every Den or Pit old enough hatches one. */
export function hatch(s: Sim, o: number, t: UnitType, x = -1, y = -1) {
  const post = postAt(s, o, x, y); let there = !!post && s.canCircle(o, x, y);
  for (const b of s.builds.filter((b) => b.o === o && able(s, b, t))) { const lined = s.circles.filter((c) => c.home === b.id); if (lined.length > 2 || s.whyUnit(o, t)) continue; const at: [number, number] | null = there ? [x, y] : beside(s, b, lined.length); there = false; if (at) s.call(o, t, at[0], at[1], b.id); }
}

// ------------------------------------------------------------------ building
/** A pilgrim has reached its place: the building starts to unfold, and the pilgrim is gone. */
export function unfold(s: Sim, u: Unit) { const k = u.load!, [a, b] = s.snap(k, u.ord.x ?? u.x, u.ord.y ?? u.y), at = s.fits(u.o, k, a, b) ? ([a, b] as [number, number]) : s.settle(u.o, k, a, b, 0); u.load = null; s.kill(u, -1, null, true); if (at) s.addBuild(k, u.o, at[0], at[1], .01); else s.players[u.o].power += s.priceOf(u.o, k); }
export const pilgrims = (s: Sim, o: number) => s.units.filter((u) => u.o === o && u.t === 'Pilgrim' && u.hp > 0);

// ------------------------------------------------------------------ gods and Omens
export function omenLevel(s: Sim, o: number, i: number): number { const n = wisdom(s, o); return n < OMEN_AT[i] ? 0 : s.players[o].woke ? 3 : n >= OMEN_AT[i] + OMEN_GROW ? 2 : 1; }
/** Nyarlathotep fights with his own secrets and his wisest rival's. */
export const masks = (s: Sim, o: number) => wisdom(s, o) + s.players.reduce((n, _q, i) => (s.ally(i, o) ? n : Math.max(n, wisdom(s, i))), 0);
export function strength(s: Sim, u: Unit): number { return u.t === 'Hastur' && u.o >= 0 ? Math.min(180, 100 + Math.floor(s.players[u.o].seen / 3)) / UNITS.Hastur.dps : u.t === 'Nyarlathotep' && u.o >= 0 && !u.copy ? 1 + Math.min(1, .04 * masks(s, u.o)) : 1; }

// ------------------------------------------------------------------ once a second, and every step
/** What a creature heals this second. Nobody heals just by standing at home. */
export function mend(s: Sim, u: Unit): number {
  if (u.o < 0 || u.hp >= u.max) return 0; const f = s.players[u.o].f; if (f === 'GC') return (s.wet(u.x, u.y) ? u.max * RULES.waterHeal : 0) + ((u.t === 'Shoggoth' || u.t === 'Starspawn') && s.has(u.o, 'Regenerate') ? u.max * .02 : 0);
  if (f === 'CC') return u.hurt < s.tick - 4 * T && s.builds.some((b) => b.o === u.o && b.k === 'signature' && b.done >= 1 && b.on && near2(b, u.x, u.y, RULES.darkR)) ? u.max * RULES.darkHeal : 0;
  if (f === 'BG' && !UNITS[u.t].worker && u.hp < u.max * .75) { const i = s.corpses.findIndex((c) => near2(c, u.x, u.y, 3.5)); if (i >= 0) { s.corpses.splice(i, 1); s.players[u.o].n.ate++; return Math.min(170, u.max * .4); } } return 0;
}
export function everySecond(s: Sim) {
  for (const u of [...s.units]) { if (u.hp <= 0) continue;
    if (u.crumble) { if (u.brood !== 4 && (s.units.some((k) => k.o === u.o && k.t === 'KingInYellow' && k.hp > 0 && near2(k, u.x, u.y, RULES.crumbleR)) || s.builds.some((b) => b.o === u.o && b.k === 'signature' && b.done >= 1 && near2(b, u.x, u.y, RULES.crumbleR)))) u.crumble = s.tick + RULES.crumble * T; else if (u.crumble <= s.tick) { s.ents.delete(u.id); u.hp = 0; s.ev.push({ k: 'gone', id: u.id, x: u.x, y: u.y, o: u.o, t: 'crumble' }); } }
 }
  for (const b of s.builds) if (b.done >= 1 && s.players[b.o].f === 'BG') { const max = BUILDS[b.k].hp * (1 + Math.min(.6, agedFor(s, b) / 600)); if (max > b.max) { b.hp += max - b.max; b.max = max; } }
}
export function everyStep(s: Sim) {
  const was = s.high; s.high = tideHigh(s); if (was !== s.high) s.ev.push({ k: 'tide', n: s.high ? 1 : 0 });
  s.players.forEach((p, i) => { if (p.alive && p.f === 'GC') below(s, i); });
  for (const b of s.builds) if (b.up && b.up <= s.tick) { b.up = 0; b.level++; s.ev.push({ k: 'level', o: b.o, n: b.level, id: b.id, x: b.x, y: b.y }); }
}
/** What each faction sees for free: the dead, its own ground, or whatever wades. */
export function sight(s: Sim, eye: (o: number, x: number, y: number, r: number) => void) {
  s.players.forEach((p, i) => { if (!p.alive) return; if (p.f === 'YS') for (const c of s.corpses) eye(i, c.x, c.y, 7); else if (p.f === 'BG') { const v = s.vis[p.team], b = s.been[p.team]; for (let c = 0; c < v.length; c++) if (s.stain[c] === i + 1) v[c] = b[c] = 1; } }); void S2;
}
export const godOf = (s: Sim, o: number) => s.units.find((u) => u.o === o && u.t === GOD[s.players[o].f] && !u.copy);

// ------------------------------------------------------------------ the helping hand
/** Tricks nobody would mind a creature using by itself. The rest spend something, or take it somewhere else. */
const LEND = new Set<UnitType>(['DeepOne', 'Starspawn', 'Cthulhu', 'Nightgaunt', 'FlyingPolyp', 'HuntingHorror', 'Ghoul', 'Fungi', 'DarkYoung', 'ShubNiggurath', 'Undead', 'KingInYellow', 'Dagon', 'GnophKeh', 'Dweller', 'Hastur', 'HighPriest']);
/** Once a second, for a player who asked for it: creatures use their tricks when the moment is good, and idle Acolytes go back to work. */
export function lendHand(s: Sim, o: number) {
  const p = s.players[o], full = new Map<number, number>(); for (const u of s.units) if (u.o === o && (u.ord.k === 'chant' || u.ord.k === 'claim')) full.set(u.ord.id!, (full.get(u.ord.id!) ?? 0) + 1);
  for (const g of s.gates) if (g.o === o && g.done >= 1) { const near = (r: number, mine: boolean) => s.near(g.x, g.y, r, (u) => (mine ? u.o >= 0 && s.ally(u.o, o) : !s.ally(u.o, o)) && !UNITS[u.t].worker && !UNITS[u.t].meek && u.t !== 'HighPriest').length; g.hidden = g.hidden ? near(18, false) > 0 && !near(12, true) : near(12, false) > 0 && !near(12, true); }
  for (const u of [...s.units]) { if (u.o !== o || u.hp <= 0 || u.copy || u.away) continue;
    if (u.t === 'Acolyte') { if (u.ord.k !== 'idle' || u.tgt) continue; if (++u.stuck < 5) continue; const g = s.gates.filter((g) => g.o === o && g.done >= 1 && !g.hidden && (full.get(g.id) ?? 0) < RULES.chanters && dist(g, u) < 60).sort((a, b) => dist(a, u) - dist(b, u) || a.id - b.id)[0]; if (g) { full.set(g.id, (full.get(g.id) ?? 0) + 1); s.give(u, { k: 'chant', id: g.id }); } continue; }
    if (!LEND.has(u.t) || (u.t === 'HighPriest' && p.f === 'BG') || !['idle', 'amove', 'attack', 'hold'].includes(u.ord.k) || (u.ord.k === 'hold' && (u.t === 'HuntingHorror' || u.t === 'GnophKeh')) || !s.trickReady(u)) continue; const a = TRICKS[u.t]!.ai(s, u); if (a) s.useTrick(u, a.x, a.y, a.id ? s.ents.get(a.id) : undefined); }
}
