// What a browser and the server say to each other. Used by both, so they cannot disagree.
// Every browser runs the whole match. The server only collects orders, puts them in one order for everybody, and beats the time.
import { BUILDS, FACTION_IDS, UNITS, type Faction } from './sim/data';
import type { Level } from './sim/bot';
import { PREY, type Cmd, type Order, type OrderKind, type Prey } from './sim/sim';

export type Mode = 'duel' | 'all' | 'pairs' | 'siege';
export const MODES: Record<Mode, { name: string; about: string; map: string; teams: number[] }> = { duel: { name: 'Duel', about: 'One rival', map: 'harbour', teams: [0, 1] }, all: { name: 'Free-for-all', about: 'Everyone alone', map: 'coast', teams: [0, 1, 2, 3] }, pairs: { name: 'Two sides', about: 'You and an ally', map: 'coast', teams: [0, 1, 0, 1] }, siege: { name: 'Siege', about: 'Three against one', map: 'coast', teams: [0, 1, 1, 1] } };
/** Steps of the match in one turn, and how long a turn lasts. */
export const BEAT = 2, TURN_MS = 100;
/** How often browsers compare their matches, in steps. */
export const CHECK = 100;
/** Orders by turn. Turns without any are left out. */
export type Log = [number, Cmd[]][];
export interface RoomSeat { f: Faction; name: string | null; here: boolean; host: boolean }
export interface RoomView { t: 'room'; code: string; mode: Mode; level: Level; seats: RoomSeat[]; you: number; playing: boolean }
export interface Start { t: 'start'; id: number; seed: number; mode: Mode; level: Level; you: number; seats: { f: Faction; name: string | null }[]; turns: number; log: Log; fix: boolean }
export type Why = 'load' | 'gone' | 'pause' | 'slow';
export type Down =
  | RoomView | Start | { t: 'more'; from: number; turns: number; log: Log } | { t: 'k'; n: number; c?: Cmd[] } | { t: 'wait'; why: Why | null; who: string[]; left: number }
  | { t: 'you'; key: string } | { t: 'no'; why: 'full' | 'none' | 'old' | 'twice' } | { t: 'hb' };
export type Up =
  | { t: 'hello'; key: string; old?: string; name: string; make?: boolean; build: string; match?: number; have?: number }
  | { t: 'name'; name: string } | { t: 'pick'; f: Faction } | { t: 'sit'; i: number } | { t: 'mode'; mode: Mode } | { t: 'level'; level: Level } | { t: 'go' } | { t: 'ready' } | { t: 'do'; c: Cmd[] }
  | { t: 'at'; n: number; h?: [number, number] } | { t: 'pause'; on: boolean } | { t: 'drop' } | { t: 'out' } | { t: 'over' } | { t: 'leave' };

export const CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ', isCode = (s: unknown): s is string => typeof s === 'string' && /^[A-HJKMNP-Z]{6}$/.test(s);
export const isKey = (s: unknown): s is string => typeof s === 'string' && /^[a-z0-9]{16,40}$/.test(s);
export const cleanName = (s: unknown) => (typeof s === 'string' ? s.replace(/[^\p{L}\p{N} .'_-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16) : '') || 'Friend';

const num = (n: unknown, lo = -100, hi = 1000): n is number => typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi, whole = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;
const PLACE: OrderKind[] = ['move', 'amove'], THING: OrderKind[] = ['attack', 'chant', 'claim', 'build', 'ritual', 'cave'], BARE: OrderKind[] = ['idle', 'hold', 'flee'];
const has = (o: object, k: unknown): k is string => typeof k === 'string' && Object.hasOwn(o, k);
/** An order from a browser, checked and rebuilt field by field for the player who sent it. Null if it makes no sense. The match itself decides whether it is allowed. */
export function clean(v: unknown, p: number): Cmd | null {
  if (!v || typeof v !== 'object') return null; const c = v as Record<string, unknown>, x = c.x as number, y = c.y as number, at = num(c.x) && num(c.y), id = c.id as number;
  const ids = () => (Array.isArray(c.u) && c.u.length <= 400 && c.u.every(whole) ? [...new Set(c.u as number[])] : null);
  switch (c.c) {
    case 'order': {
      const u = ids(), o = c.o as Record<string, unknown> | null; if (!u || !o || typeof o !== 'object') return null; const k = o.k as OrderKind; let to: Order;
      if (PLACE.includes(k) && num(o.x) && num(o.y)) to = { k, x: o.x, y: o.y }; else if (k === 'sweep' && num(o.x) && num(o.y)) to = { k, x: o.x, y: o.y, want: PREY.includes(o.want as Prey) ? (o.want as Prey) : 'any' }; else if (THING.includes(k) && whole(o.id)) to = { k, id: o.id }; else if (BARE.includes(k)) to = { k }; else return null; return { p, c: 'order', u, o: to, q: c.q === true };
    }
    case 'trick': { const u = ids(); return u && at ? { p, c: 'trick', u, x, y, ...(whole(id) ? { id } : {}) } : null; }
    case 'surface': return at ? { p, c: 'surface', x, y } : null;
    case 'build': return has(BUILDS, c.k) && at ? { p, c: 'build', k: c.k as never, x, y } : null;
    case 'scrap': case 'unsummon': return whole(id) ? { p, c: c.c, id } : null;
    case 'summon': return has(UNITS, c.t) ? { p, c: 'summon', t: c.t as never } : null;
    case 'omen': return (c.i === 0 || c.i === 1 || c.i === 2) && at ? { p, c: 'omen', i: c.i, x, y } : null;
    case 'ritual': return { p, c: 'ritual' };
    case 'shelter': return whole(id) ? { p, c: 'shelter', id, on: c.on === true } : null;
    case 'walk': return whole(id) && at ? { p, c: 'walk', id, x, y } : null;
    case 'learn': return typeof c.id === 'string' && c.id.length < 40 ? { p, c: 'learn', id: c.id } : null;
    case 'auto': return whole(id) && (c.t === null || has(UNITS, c.t)) ? { p, c: 'auto', id, t: c.t as never } : null;
    case 'rally': return whole(id) ? { p, c: 'rally', id, ...(at ? { x, y } : {}) } : null;
  }
  return null;
}
export const isFaction = (f: unknown): f is Faction => FACTION_IDS.includes(f as Faction);
