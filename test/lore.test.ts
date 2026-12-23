import { describe, expect, it } from 'vitest';
import { FACTION_IDS, GIANT, GOD, RULES, UNITS, type Faction, type UnitType } from '../src/sim/data';
import { MAPS } from '../src/sim/map';
import { Sim, T, dist, type Unit } from '../src/sim/sim';
import { LORE, cardOf, fade, gain, nextCost, wisdom } from '../src/sim/lore';
import { canSurface, gatePay, waiting } from '../src/sim/ways';
import { castOmen } from '../src/sim/omens';

const duel = (a: Faction, b: Faction = a === 'GC' ? 'YS' : 'GC') => { const s = new Sim(MAPS.harbour(), [{ f: a, team: 0 }, { f: b, team: 1 }], 3); s.players[0].power = 5000; return s; };
const run = (s: Sim, sec: number) => { for (let i = 0; i < sec * T; i++) s.step(); };
const put = (s: Sim, t: UnitType, o: number, x: number, y: number) => { const u = s.addUnit(t, o, x, y); s.step(); s.look(); return u; };
const still = (u: Unit) => { u.ord = { k: 'hold' }; return u; };
const use = (s: Sim, u: Unit, x: number, y: number, id?: number) => { s.send({ p: u.o, c: 'trick', u: [u.id], x, y, id }); s.step(); };
const built = (s: Sim, k: Parameters<Sim['addBuild']>[0], x: number, y: number, o = 0) => s.addBuild(k, o, x, y, 1);
const X = 56, Y = 74; // open ground on the harbour

describe('Secrets', () => {
  it('has ten a faction, each with its own name, picture and use', () => { const ids = new Set<string>(); for (const f of FACTION_IDS) { expect(LORE[f].length).toBe(10); expect(new Set(LORE[f].map((a) => a.icon)).size).toBe(10); expect(LORE[f].filter((a) => !a.late).length).toBeGreaterThan(5); LORE[f].forEach((a) => { ids.add(a.id); expect(cardOf(f, a.id).about.length).toBeGreaterThan(10); }); } expect(ids.size).toBe(40); });
  it('offers three when the bar is full, and keeps the one you choose', () => { const s = duel('GC'), p = s.players[0]; s.send({ p: 0, c: 'learn', id: 'gLeap' }); s.step(); expect(wisdom(s, 0)).toBe(0); gain(s, 0, nextCost(s, 0)); run(s, 1.1); expect(p.offer.length).toBe(3); expect(new Set(p.offer).size).toBe(3); expect(s.ev.some((e) => e.k === 'offer' && e.o === 0)).toBe(true); const [a, b] = p.offer; s.send({ p: 0, c: 'learn', id: a }); s.send({ p: 0, c: 'learn', id: b }); s.step(); expect(p.arts).toEqual([a]); expect(p.offer).toEqual([]); expect(p.lore).toBeLessThan(.5); });
  it('never offers what is known, and stops when all is known', () => { const s = duel('YS'), p = s.players[0]; for (let i = 0; i < 10; i++) { p.lore = 99; run(s, 1.1); expect(p.offer.length).toBe(Math.min(3, 10 - i)); expect(p.offer.some((id) => p.arts.includes(id))).toBe(false); s.send({ p: 0, c: 'learn', id: p.offer[0] }); s.step(); } p.lore = 99; run(s, 2); expect(p.offer).toEqual([]); expect(wisdom(s, 0)).toBe(10); });
  it('comes slowly by itself and faster with Gates', () => { const s = duel('BG'); run(s, 20); const a = s.players[0].lore; expect(a).toBeCloseTo(20 * (RULES.loreDrip + RULES.loreGate), 2); s.seize(s.gates[1], 0); run(s, 20); expect(s.players[0].lore - a).toBeGreaterThan(a); });
  it('pays both sides of a kill, and a leader less', () => { const s = duel('BG'), v = put(s, 'Starspawn', 1, X, Y), a = s.players[0].lore, b = s.players[1].lore; s.kill(v, 0, null); const won = s.players[0].lore - a; expect(won).toBeGreaterThan(.5); expect(s.players[1].lore - b).toBeGreaterThan(.2); gain(s, 0, 24); expect(fade(s, 0)).toBeGreaterThan(2.9); const c = s.players[0].lore; s.kill(put(s, 'Starspawn', 1, X, Y), 0, null); expect(s.players[0].lore - c).toBeLessThan(won / 2); });
});
describe('Lore that changes creatures', () => {
  it('GC: Deep Ones leap, Shoggoths split, the drowned join the army below', () => {
    const s = duel('GC'); s.players[0].arts = ['gLeap', 'gSplit', 'gDrown']; put(s, 'DeepOne', 0, X, Y); const v = still(put(s, 'Shoggoth', 1, X + 7, Y)); let hop = false; for (let i = 0; i < 60; i++) { s.step(); hop ||= s.ev.some((e) => e.k === 'hurl' && e.o === 0); s.ev = []; } expect(hop).toBe(true); expect(v.hp).toBeLessThan(v.max);
    const g = put(s, 'Shoggoth', 0, X, Y - 10); s.kill(g, 1, null); const small = s.units.filter((u) => u.o === 0 && u.t === 'Shoggoth' && u.hp > 0); expect(small.length).toBe(2); expect(small[0].size).toBeLessThan(1); s.kill(small[0], 1, null); expect(s.units.filter((u) => u.o === 0 && u.t === 'Shoggoth' && u.hp > 0).length).toBe(1);
    castOmen(s, 0, 0, X, Y); const d = put(s, 'Undead', 1, X, Y); s.kill(d, 0, put(s, 'DeepOne', 0, X + 1, Y)); expect(waiting(s, 0).length).toBe(1);
  });
  it('CC: Nightgaunts drop fighters, killers vanish', () => {
    const s = duel('CC'); s.players[0].arts = ['cDrop', 'cVeil']; const n = still(put(s, 'Nightgaunt', 0, X, Y)), v = still(put(s, 'DeepOne', 1, X + 2, Y)); v.max = v.hp = 400; s.step(); use(s, n, v.x, v.y, v.id); expect(v.hop).toBeGreaterThan(s.tick); expect(v.hp).toBeLessThan(390);
    const h = put(s, 'HuntingHorror', 0, X, Y + 8), w = still(put(s, 'DeepOne', 1, X + 2, Y + 8)); w.hp = 1; let hid = false; for (let i = 0; i < 80; i++) { s.step(); hid ||= h.hide > s.tick; } expect(hid).toBe(true);
  });
  it('BG: gluttons breed, roots hold, spores burst into Ghouls', () => {
    const s = duel('BG'); s.players[0].arts = ['bBrood', 'bHold', 'bSpore']; const g = put(s, 'Ghoul', 0, X, Y); s.corpses.push({ x: X, y: Y, t: 'DeepOne', o: 1, until: 1e9 }); use(s, g, g.x, g.y); expect(s.units.filter((u) => u.t === 'Ghoul').length).toBe(2);
    const d = still(put(s, 'DarkYoung', 0, X, Y - 12)), v = still(put(s, 'Shoggoth', 1, X + 5, Y - 12)); use(s, d, d.x, d.y); expect(v.root).toBeGreaterThan(s.tick + T);
    const f = still(put(s, 'Fungi', 0, X, Y + 9)), w = still(put(s, 'DeepOne', 1, X + 5, Y + 9)); w.hp = w.max = 500; use(s, f, w.x, w.y, w.id); const n = s.units.filter((u) => u.t === 'Ghoul').length; s.kill(w, 0, f); expect(s.units.filter((u) => u.t === 'Ghoul' && u.hp > 0).length).toBe(n + 2);
  });
  it('YS: dead hands hold, the dead fall like stones, a big body rises whole', () => {
    const s = duel('YS'); s.players[0].arts = ['yClutch', 'yStones', 'yWhole']; const u = put(s, 'Undead', 0, X, Y), k = put(s, 'DeepOne', 1, X + 1, Y); s.kill(u, 1, k); expect(k.root).toBeGreaterThan(s.tick + T);
    const b = still(put(s, 'Byakhee', 0, X, Y + 9)), v = still(put(s, 'Shoggoth', 1, X, Y + 9)); b.carry = [{ t: 'Undead', o: 0, hp: 50 }, { t: 'Undead', o: 0, hp: 50 }]; const hp = v.hp; s.step(); s.drop(b); expect(v.hp).toBeLessThan(hp - 50);
    const r = s.raise(0, X, Y, 'Starspawn')!; expect(r.t).toBe('Starspawn'); expect(r.o).toBe(0); run(s, 46); expect(s.ents.has(r.id)).toBe(false);
  });
});
describe('Lore that changes the ground', () => {
  it('CC: a cell nobody guards opens the Gate', () => { const s = duel('CC'); s.players[0].arts = ['cInside']; const g = s.gates.find((g) => g.o === 1)!, c = s.addUnit('Cell', 0, g.x + 3, g.y); c.ord = { k: 'hold' }; g.cell = c.id; run(s, 42); expect(g.o).toBe(0); });
  it('a ward pushes, nails or raises', () => { const s = duel('GC'); s.players[0].arts = ['gPush']; const h = s.builds[0]; s.seize(s.gates[1], 0); const w = built(s, 'ward', h.x + 8, h.y - 6), v = put(s, 'Shoggoth', 1, w.x + 7, w.y); let far = 0; for (let i = 0; i < 200 && !far; i++) { s.step(); if (s.ev.some((e) => e.k === 'art' && e.t === 'gPush')) far = 1; s.ev = []; } expect(far).toBe(1); expect(v.hp).toBeLessThan(v.max); });
});
describe('Lore of the stars', () => {
  it('Cthulhu comes back once, at half health', () => { const s = duel('GC'); s.players[0].arts = ['gReform']; s.kill(put(s, 'Cthulhu', 0, X, Y), 1, null); run(s, 46); const c = s.units.find((u) => u.t === 'Cthulhu')!; expect(c.hp).toBeLessThan(c.max * .6); s.kill(c, 1, null); run(s, 50); expect(s.units.some((u) => u.t === 'Cthulhu')).toBe(false); });
  it('the Black Wind hunts', () => { const s = duel('CC'); s.players[0].arts = ['cWind']; const v = still(put(s, 'Shoggoth', 1, X + 25, Y)); v.hp = v.max = 1e5; put(s, 'HighPriest', 0, X + 14, Y); castOmen(s, 0, 2, X, Y); run(s, 4); expect(s.zones[0].x).toBeGreaterThan(X + 8); });
});
describe('Great Old servants', () => {
  for (const f of FACTION_IDS) it(`${f} calls one, after three secrets, and only one`, () => {
    const s = duel(f), h = s.builds[0], t = GIANT[f]; for (let i = 1; i < 4; i++) s.seize(s.gates[i], 0); const p = built(s, 'pit', h.x + 12, h.y - 8); built(s, 'shrine', h.x - 10, h.y - 2); built(s, 'den', h.x + 1, h.y - 11); run(s, 6); void p; s.players[0].arts = []; expect(s.whyUnit(0, t)).toBe('Needs 3 secrets'); s.players[0].arts = ['a', 'b', 'c']; expect(s.whyUnit(0, t)).toBe('');
    s.send({ p: 0, c: 'summon', t }); s.step(); expect(s.whyUnit(0, t)).toBe('Only one at a time'); run(s, UNITS[t].time + 9); expect(f === 'GC' ? waiting(s, 0).length : s.units.filter((u) => u.t === t).length).toBe(1);
  });
  it('Dagon brings the sea and throws walkers', () => { const s = duel('GC'), d = still(put(s, 'Dagon', 0, X, Y)); s.step(); expect(s.wet(X + 6, Y)).toBe(true); expect(canSurface(s, 0, X + 5, Y)).toBe(true); const v = still(put(s, 'Ghoul', 1, X + 6, Y)); v.hp = v.max = 900; use(s, d, X + 10, Y); run(s, 1); expect(v.x).toBeGreaterThan(X + 11); });
  it('the Haunter silences buildings and carries an army through the dark', () => { const s = duel('CC'), h = still(put(s, 'Haunter', 0, X, Y)), b = built(s, 'ward', X + 6, Y, 1), w = still(put(s, 'HighPriest', 0, X - 2, Y)); run(s, 1.1); expect(b.on).toBe(false); s.damage(b, 1e6, null, 0); put(s, 'HighPriest', 0, X + 18, Y + 4); use(s, h, X + 17, Y + 2); run(s, 3); expect(h.x).toBeGreaterThan(X + 14); expect(w.x).toBeGreaterThan(X + 10); });
  it('Gnoph-Keh grows, and charges', () => { const s = duel('BG'), g = still(put(s, 'GnophKeh', 0, X, Y)), n = g.size; s.corpses.push({ x: X, y: Y, t: 'DeepOne', o: 1, until: 1e9 }); run(s, 40); expect(g.size).toBeGreaterThan(n + .1); const k = put(s, 'GnophKeh', 0, X - 5, Y), x = k.x; use(s, k, X + 12, Y); run(s, 4); expect(k.x).toBeGreaterThan(x + 8); });
  it('the Dweller swallows the dead and lets them out again', () => { const s = duel('YS'), d = still(put(s, 'Dweller', 0, X, Y)); for (let i = 0; i < 3; i++) s.corpses.push({ x: X + 3, y: Y, t: 'DeepOne', o: 1, until: 1e9 }); run(s, 4); expect(d.age).toBe(3); s.kill(d, 1, null); expect(s.units.filter((u) => u.t === 'Undead').length).toBe(3); });
});
describe('maps', () => {
  it('leaves the short way through the rock open', () => { const s = duel('BG'); for (const [x, y] of [[97.5, 78], [72.5, 22]]) expect(s.clear(x - 4, y, x + 4, y)).toBe(true); });
  it('the rich Gate pays half as much again', () => { const s = duel('CC'), g = s.gates.find((g) => s.map.sites[g.site].rich)!; s.seize(g, 0); for (let i = 0; i < 4; i++) s.addUnit('Acolyte', 0, g.x + (i % 2 ? 2 : -2), g.y + (i < 2 ? 2 : -2)).ord = { k: 'chant', id: g.id }; run(s, 2); expect(g.pay).toBeCloseTo(RULES.gatePay * RULES.rich * RULES.richGate, 5); });
  it('a great Omen gives warning before it lands', () => { const s = duel('GC'); s.players[0].arts = ['a', 'b', 'c', 'd']; const h = s.builds[0]; s.seize(s.gates[1], 0); const v = still(put(s, 'Shoggoth', 1, h.x + 4, h.y - 8)); run(s, 1.1); expect(s.whyOmen(0, 2)).toBe(''); s.send({ p: 0, c: 'omen', i: 2, x: v.x, y: v.y }); s.step(); expect(s.ev.some((e) => e.k === 'omenwarn')).toBe(true); expect(s.ev.some((e) => e.k === 'omen')).toBe(false); run(s, RULES.omenWarn + .2); expect(s.ev.some((e) => e.k === 'omen')).toBe(true); });
});
