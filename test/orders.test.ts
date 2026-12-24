import { describe, expect, it } from 'vitest';
import { FACTION_IDS, RULES, type UnitType } from '../src/sim/data';
import { MAPS } from '../src/sim/map';
import { Sim, T, dist, type Unit } from '../src/sim/sim';
import { advice, batch, blows, clock, race, retreat, toBreak } from '../src/sim/facts';
import { Lesson, STEPS } from '../src/sim/lesson';
import { clean } from '../src/net';
import { Chronicle } from '../client/record';

const duel = () => { const s = new Sim(MAPS.harbour(), [{ f: 'BG', team: 0 }, { f: 'YS', team: 1 }], 3); s.players[0].power = 5000; return s; };
const run = (s: Sim, sec: number) => { for (let i = 0; i < sec * T; i++) s.step(); };
const put = (s: Sim, t: UnitType, o: number, x: number, y: number) => { const u = s.addUnit(t, o, x, y); s.step(); s.look(); return u; };
const crowd = (s: Sim, t: UnitType, n: number, x: number, y: number) => { const out: Unit[] = []; for (let i = 0; out.length < n && i < 900; i++) { const a = x + (i % 6 - 2.5) * 2, b = y + (((i / 6) | 0) - 1) * 2; if (!s.shut(a, b) && s.landAt(a, b) === 0) out.push(s.addUnit(t, 0, a, b)); } s.step(); return out; };

describe('walking', () => {
  it('brings a group with a giant to where it was sent', () => { const s = duel(), us = [...crowd(s, 'Ghoul', 20, 60, 30), put(s, 'GnophKeh', 0, 58, 26)]; s.send({ p: 0, c: 'order', u: us.map((u) => u.id), o: { k: 'move', x: 50, y: 60 } }); run(s, 40); expect(us.filter((u) => dist(u, { x: 50, y: 60 }) < 12).length).toBe(us.length); expect(us.every((u) => u.ord.k === 'idle')).toBe(true); });
  it('walks as near as it can when a building is clicked', () => { const s = duel(), h = s.builds.find((b) => b.o === 0)!, u = put(s, 'Ghoul', 0, 60, 30); s.send({ p: 0, c: 'order', u: [u.id], o: { k: 'move', x: h.x, y: h.y } }); run(s, 30); expect(u.ord.k).toBe('idle'); expect(s.gap(u, h)).toBeLessThan(5); });
  it('lets big creatures squeeze through instead of standing still for ever', () => { const s = duel(), b = s.map.bridges[0], us: Unit[] = []; for (let i = 0; us.length < 14 && i < 4000; i++) { const x = b.x - b.ux * (b.len / 2 + 5 + s.rnd() * 26) + (s.rnd() - .5) * 40 * b.uy, y = b.y - b.uy * (b.len / 2 + 5 + s.rnd() * 26) + (s.rnd() - .5) * 40 * b.ux; if (!s.shut(x, y) && s.landAt(x, y) === 0) us.push(s.addUnit('DarkYoung', 0, x, y)); } s.send({ p: 0, c: 'order', u: us.map((u) => u.id), o: { k: 'move', x: b.x + b.ux * (b.len / 2 + 14), y: b.y + b.uy * (b.len / 2 + 14) } }); run(s, 60); expect(us.filter((u) => (u.x - b.x) * b.ux + (u.y - b.y) * b.uy > 0).length).toBe(14); });
});
describe('attack an area', () => {
  const field = (want: 'any' | 'cult' | 'big') => { const s = duel(), us = crowd(s, 'Ghoul', 6, 60, 36), big = put(s, 'Shoggoth' as UnitType, 1, 60, 47), cult = put(s, 'Acolyte', 1, 62, 55); for (const v of [big, cult]) { v.hp = v.max = 4000; v.ord = { k: 'hold' }; } s.look(); s.send({ p: 0, c: 'order', u: us.map((u) => u.id), o: { k: 'sweep', x: 61, y: 50, want } }); run(s, 9); return { us, big, cult, s }; };
  it('goes first for the kind it was sent for', () => { const a = field('cult'), b = field('big'); const on = (us: Unit[], v: Unit) => us.filter((u) => u.hp > 0 && u.tgt === v.id).length; expect(on(a.us, a.cult)).toBeGreaterThan(on(a.us, a.big)); expect(on(b.us, b.big)).toBeGreaterThan(on(b.us, b.cult)); });
  it('clears everyone and then rests', () => { const s = duel(), us = crowd(s, 'Ghoul', 12, 60, 36), foes = [put(s, 'Undead', 1, 56, 50), put(s, 'Undead', 1, 66, 52), put(s, 'Acolyte', 1, 61, 56)]; s.send({ p: 0, c: 'order', u: us.map((u) => u.id), o: { k: 'sweep', x: 61, y: 51, want: 'cult' } }); run(s, 45); expect(foes.every((f) => f.hp <= 0)).toBe(true); expect(us.filter((u) => u.hp > 0).every((u) => u.ord.k === 'idle')).toBe(true); });
  it('is passed on by the server, with nonsense taken out', () => { const o = (w: unknown) => (clean({ c: 'order', u: [1], o: { k: 'sweep', x: 5, y: 6, want: w, evil: 1 } } as never, 0) as { o?: unknown } | null)?.o; expect(o('big')).toEqual({ k: 'sweep', x: 5, y: 6, want: 'big' }); expect(o('everything')).toEqual({ k: 'sweep', x: 5, y: 6, want: 'any' }); });
});
describe('facts for the screen', () => {
  it('counts down to victory exactly', () => {
    const s = duel(), every = RULES.doomEvery * T; for (let i = 0; s.holds(0) < s.need; i++) if (s.gates[i].o !== 0) s.seize(s.gates[i], 0); s.players[0].doom = 94; s.tick = every * 10; expect(clock(race(s)[0].left!)).toBe('2:36'); s.tick += 5 * T; expect(clock(race(s)[0].left!)).toBe('2:31'); s.players[0].doom = 119; s.tick = every * 11 - 1; expect(race(s)[0].left).toBe(1); expect(clock(1)).toBe('0:01'); expect(race(s)[1].left).toBeNull(); expect(toBreak(race(s)[0])).toBe(1);
    s.tick = every * 11; s.players[0].doom = RULES.doomGoal - 3; const left = race(s)[0].left!; for (const u of [...s.units]) if (u.o === 1) u.ord = { k: 'hold' }; for (let i = 0; i < left - 1; i++) s.step(); expect(s.winner).toBe(-1); s.step(); s.step(); expect(s.winner).toBe(0);
  });
  it('knows what a blow is worth', () => { const b = blows('DarkYoung'); expect(b.fighter).toBeCloseTo(7.8); expect(b.cultist).toBe(26); expect(b.building).toBeCloseTo(15.6); expect(b.air).toBe(false); });
  it('says how many one click brings', () => { const s = duel(), h = s.builds.find((b) => b.o === 0)!; for (let i = 0; i < 3; i++) s.addBuild('den', 0, h.x - 20 + i * 10, h.y - 14, 1); s.players[0].power = 90; s.count(); expect(batch(s, 0, 'Ghoul')).toEqual({ most: 3, n: 2, stop: 'Power' }); });
  it('sorts who can run home', () => { const s = duel(), g = s.gates.find((g) => g.o === 0)!, a = put(s, 'Ghoul', 0, 60, 45), b = put(s, 'Ghoul', 0, g.x + 4, g.y), c = put(s, 'Undead', 0, 60, 46); expect(retreat(s, [a, b, c])).toEqual({ run: 1, safe: 1, never: 1, already: 0 }); });
  it('never changes the match', () => { for (const f of FACTION_IDS) { const s = new Sim(MAPS.harbour(), [{ f, team: 0 }, { f: f === 'GC' ? 'YS' : 'GC', team: 1 }], 5); run(s, 20); const was = s.check(); race(s); advice(s, 0); batch(s, 0, 'Acolyte'); retreat(s, s.units); expect(s.check()).toBe(was); } });
});
describe('the last page', () => {
  it('names the moment that decided the match', () => { const s = duel(), c = new Chronicle(s, 0); for (let i = 0; i < 200 * T; i++) { s.tick++; const n = s.tick === 90 * T; if (n) for (const k of [3, 4, 5, 6]) s.gates[k].o !== 1 && s.seize(s.gates[k], 1); c.mark(n ? [{ k: 'taken', o: 1, n: 0 }] : []); } s.players[1].doom = RULES.doomGoal; s.winner = 1; const t = c.tale(); expect(t.why).toMatch(/reached 120 Doom/); expect(t.turn).toMatch(/1:30, when .* took a Gate from you/); });
});
describe('Learn to play', () => {
  it('can be finished with ordinary orders, and helps when things go wrong', () => {
    const l = new Lesson(), s = l.s, mine = (t?: UnitType) => s.units.filter((u) => u.o === 0 && u.hp > 0 && (t ? u.t === t : u.t !== 'Acolyte')), seen: number[] = []; let last = -1, moved = false; const go = (o: object, us: Unit[]) => { if (us.length) s.send({ p: 0, c: 'order', u: us.map((u) => u.id), o: o as never }); };
    for (let i = 0; i < 700 * T && !l.done; i++) {
      if (l.at !== last) { seen.push((last = l.at)); if (l.at === 1) for (const u of mine('Acolyte').slice(0, 3)) s.kill(u, -1, null, true); }
      if (i % 30 === 0) { const q = l.say(); expect(q.text.length).toBeGreaterThan(10); switch (l.at) {
        case 0: moved = true; break; case 1: if (!mine().length && !s.units.some((u) => u.o === 0 && u.ord.k === 'claim')) { const g = s.gates.filter((g) => g.o < 0).sort((a, b) => dist(a, q.spot ?? a) - dist(b, q.spot ?? b))[0]; if (g) go({ k: 'claim', id: g.id }, mine('Acolyte').slice(0, 2)); } break;
        case 2: if (!s.builds.some((b) => b.o === 0 && b.k === 'den')) { const h = s.builds[0]; out: for (let y = -16; y < 17; y += 2) for (let x = -16; x < 17; x += 2) { const [a, b] = s.snap('den', h.x + x, h.y + y); if (s.fits(0, 'den', a, b)) { s.send({ p: 0, c: 'build', k: 'den', x: a, y: b }); break out; } } } else if (!s.whyUnit(0, 'Ghoul')) s.send({ p: 0, c: 'summon', t: 'Ghoul' }); break;
        case 3: if (q.spot && i % 90 === 0) go({ k: 'amove', ...q.spot }, mine()); break; case 4: if (s.players[0].offer.length) s.send({ p: 0, c: 'learn', id: s.players[0].offer[0] }); break;
        case 5: if (i % 300 === 0) go({ k: 'flee' }, mine()); break;
        case 6: { const g = s.gates[6]; if (s.near(g.x, g.y, 13, (u) => u.o === 1).length) { if (i % 150 === 0) go({ k: 'sweep', x: g.x, y: g.y, want: 'any' }, mine()); } else if (!s.units.some((u) => u.o === 0 && u.ord.k === 'claim')) go({ k: 'claim', id: g.id }, mine('Acolyte').slice(0, 2)); break; }
        case 7: { const god = mine('ShubNiggurath')[0]; if (god) go({ k: 'move', x: god.x + 8, y: god.y }, [god]); else if (!s.whyRitual(0)) s.send({ p: 0, c: 'ritual' }); break; } } }
      s.step(); l.tick({ moved, picked: mine('Acolyte') }); s.ev = [];
    }
    expect(seen).toEqual(STEPS.map((_, i) => i)); expect(l.done).toBe(true); expect(s.winner).toBe(-1);
  });
});
