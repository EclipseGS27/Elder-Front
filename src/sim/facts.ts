// What the screen tells the player about the match: who is winning and when, what a blow is worth, what an order will do.
// Read only. Nothing here changes a match, so it can be asked as often as you like.
import { BUILDS, OMEN_AT, RULES, UNITS, buildName, type UnitType } from './data';
import { LORE, wisdom, type Art } from './lore';
import { T, dist, type Build, type Gate, type Sim, type Unit } from './sim';
import { able } from './ways';

// ------------------------------------------------------------------ the race
export interface Runner { o: number; doom: number; /** Gates of the whole side, and how many the side needs. */ gates: number; need: number; /** Steps until this player wins if nothing changes. Null while the side earns nothing. */ left: number | null }
/** Gates a player's whole side holds. Unfinished ones do not count. */
export const sideGates = (s: Sim, o: number) => s.players.reduce((n, q, k) => n + (q.team === s.players[o].team ? s.holds(k) : 0), 0);
/** Everybody's place in the race. Doom comes at whole steps of the match clock, so the time left is exact. */
export function race(s: Sim): Runner[] {
  const every = RULES.doomEvery * T, next = every - s.tick % every; return s.players.map((p, o) => { const gates = sideGates(s, o), points = Math.max(0, RULES.doomGoal - p.doom); return { o, doom: p.doom, gates, need: s.need, left: s.winner >= 0 || !p.alive || gates < s.need ? null : points ? next + (points - 1) * every : 0 }; });
}
/** Whole seconds, never 0:00 while the race is on. */
export const clock = (ticks: number) => { const n = Math.ceil(ticks / T); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
/** Rivals who are scoring now, the nearest to victory first. */
export const threats = (s: Sim, me: number) => race(s).filter((r) => r.left !== null && !s.ally(r.o, me)).sort((a, b) => a.left! - b.left! || a.o - b.o);
/** How many Gates a scoring side must lose before it stops. */
export const toBreak = (r: Runner) => r.gates - r.need + 1;
/** The nearest Gate of that side this player already knows about. */
export function weakGate(s: Sim, me: number, o: number, from: { x: number; y: number }): Gate | null { const bit = s.bit(me); return s.gates.filter((g) => g.o >= 0 && s.ally(g.o, o) && g.done >= 1 && (g.known & bit) !== 0).sort((a, b) => dist(a, from) - dist(b, from) || a.id - b.id)[0] ?? null; }

// ------------------------------------------------------------------ blows
/** What a creature does each second to a fighter, a cultist and a building, before armour, tricks and secrets. */
export const blows = (t: UnitType) => ({ fighter: UNITS[t].dps * RULES.hurt, cultist: UNITS[t].dps, building: UNITS[t].dps * RULES.brick, air: !!UNITS[t].air });

// ------------------------------------------------------------------ orders
/** How many one click will bring, and what stops it from being more. */
export function batch(s: Sim, o: number, t: UnitType): { most: number; n: number; stop: string } {
  const p = s.players[o], hub = p.f === 'BG' && UNITS[t].from !== 'shrine' && !UNITS[t].god && !UNITS[t].giant, most = hub ? s.builds.filter((b) => b.o === o && b.on && able(s, b, t)).length : 1, money = Math.floor(p.power / s.unitCost(o, t)), room = Math.floor((p.supMax - p.sup) / Math.max(1, UNITS[t].sup)), n = Math.max(0, Math.min(most, money, room)); return { most, n, stop: n >= most ? '' : money <= room ? 'Power' : 'supply' };
}
/** Why a building with a standing order is not working on it. */
export function waitsFor(s: Sim, b: Build): string { const t = b.auto; if (!t || b.busy || s.circles.some((c) => c.home === b.id)) return ''; const p = s.players[b.o]; if (p.power < s.unitCost(b.o, t) + RULES.standing) return `Waiting for ${s.unitCost(b.o, t) + RULES.standing} Power`; const why = s.whyUnit(b.o, t); return why ? `Waiting. ${why}` : ''; }
/** Who will run, who is already there, and who cannot. */
export function retreat(s: Sim, us: Unit[]) { const out = { run: 0, safe: 0, never: 0, already: 0 }; for (const u of us) { if (u.t === 'Undead' || UNITS[u.t].meek || u.away) out.never++; else if (u.ord.k === 'flee') out.already++; else { const g = s.refuge(u); if (!g) out.never++; else if (s.gap(u, g) < 6) out.safe++; else out.run++; } } return out; }

// ------------------------------------------------------------------ the Awakening
/** What is still missing before the god can be woken. */
export function needs(s: Sim, o: number): { ok: boolean; text: string }[] {
  const p = s.players[o], n = wisdom(s, o), cult = s.units.filter((u) => u.o === o && u.t === 'Acolyte' && !u.copy).length, c = s.ritualCost(o);
  return [{ ok: n >= RULES.ritualAt, text: `${Math.min(n, RULES.ritualAt)} of ${RULES.ritualAt} secrets` }, { ok: s.owns(o, 'altar'), text: buildName('altar', p.f) }, { ok: cult >= RULES.ritualBy, text: `${Math.min(cult, RULES.ritualBy)} of ${RULES.ritualBy} Acolytes` }, { ok: p.power >= c, text: `${Math.min(Math.floor(p.power), c)} of ${c} Power` }];
}
/** Chanters in their places at an Altar. */
export const chanting = (s: Sim, b: Build) => s.units.filter((u) => u.o === b.o && u.ord.k === 'ritual' && u.ord.id === b.id && s.gap(u, b) < 1.2).length;

// ------------------------------------------------------------------ secrets
export type Shelf = 'Land' | 'War' | 'Occult';
/** What a secret is mostly about: Gates and buildings, armies, or powers. */
export const shelf = (a: Art): Shelf => (a.omen !== undefined || a.on.some((k) => k === 'HighPriest' || (k in UNITS && UNITS[k as UnitType].god)) ? 'Occult' : a.on.some((k) => k === 'gate' || k === 'Acolyte' || k in BUILDS) ? 'Land' : 'War');
/** How much of what it helps the player already has, in words. */
function worth(s: Sim, o: number, a: Art): { n: number; text: string } {
  const f = s.players[o].f; if (a.omen !== undefined) return wisdom(s, o) >= OMEN_AT[a.omen] ? { n: 3, text: 'You can already call this Omen' } : { n: 0, text: '' }; let best = { n: 0, text: '' };
  for (const k of a.on) { const unit = k in UNITS, c = k === 'gate' ? s.holds(o) : unit ? s.units.filter((u) => u.o === o && u.t === k && !u.copy).length : s.builds.filter((b) => b.o === o && b.k === k && b.done >= 1).length; if (!c) continue; const n = unit ? c * Math.max(1, UNITS[k as UnitType].sup) * .8 : c * 2.2, name = k === 'gate' ? 'Gate' : unit ? UNITS[k as UnitType].name : buildName(k as Build['k'], f); if (n > best.n) best = { n, text: `You have ${c} ${plural(name, c)}` }; }
  if (!a.on.length) { const c = s.units.filter((u) => u.o === o && !UNITS[u.t].worker && !UNITS[u.t].meek).length; if (c > 5) best = { n: c * .5, text: `You have ${c} fighters` }; } return best;
}
export const plural = (n: string, c: number) => (c === 1 || /(s|i|horror of|dead|spawn|young|nyogtha)$/i.test(n) ? n : /y$/.test(n) && !/[aeo]y$/.test(n) ? `${n.slice(0, -1)}ies` : /(ch|sh|x)$/.test(n) ? `${n}es` : `${n}s`);
/** Of the secrets on offer, the one that fits what this player has now, and why. Advice, never the only right choice. */
export function advice(s: Sim, o: number): { id: string; text: string } | null { let best: { id: string; text: string } | null = null, bn = 0; for (const id of s.players[o].offer) { const a = LORE[s.players[o].f].find((a) => a.id === id); if (!a) continue; const w = worth(s, o, a); if (w.n > bn) { bn = w.n; best = { id, text: w.text }; } } return best; }
