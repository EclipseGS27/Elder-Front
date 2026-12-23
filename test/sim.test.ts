import { describe, expect, it } from 'vitest';
import { BOOKS, BUILDS, BUILD_IDS, FACTION_IDS, OMENS, ROSTER, RULES, UNITS, type BuildKind, type Faction, type UnitType } from '../src/sim/data';
import { MAPS } from '../src/sim/map';
import { Sim, T, dist, type Unit } from '../src/sim/sim';
import { castOmen } from '../src/sim/omens';

const duel = (a: Faction, b: Faction = a === 'GC' ? 'YS' : 'GC') => { const s = new Sim(MAPS.harbour(), [{ f: a, team: 0 }, { f: b, team: 1 }], 3); s.players[0].power = 5000; return s; };
const run = (s: Sim, sec: number) => { for (let i = 0; i < sec * T; i++) s.step(); };
const all = (s: Sim, o = 0, kinds: BuildKind[] = BUILD_IDS) => { const h = s.builds.find((b) => b.o === o)!; kinds.filter((k) => k !== 'heart').forEach((k, i) => s.addBuild(k, o, h.x - 24 + (i % 4) * 10, h.y + (i < 4 ? -14 : 14), 1)); };
const put = (s: Sim, t: UnitType, o: number, x: number, y: number) => { const u = s.addUnit(t, o, x, y); s.step(); s.look(); return u; };
const use = (s: Sim, u: Unit, x: number, y: number, id?: number) => { s.send({ p: u.o, c: 'trick', u: [u.id], x, y, id }); s.step(); };

describe('economy', () => {
  it('pays chanting Acolytes', () => { const s = duel('CC'); s.players[0].power = 0; run(s, 10); expect(s.players[0].power).toBeCloseTo(4 * RULES.chant * 10, 0); });
  it('pays nothing while the chanters hide', () => { const s = duel('CC'); s.players[0].power = 0; s.send({ p: 0, c: 'shelter', id: s.gates.find((g) => g.o === 0)!.id, on: true }); run(s, 5); expect(s.players[0].power).toBeLessThan(1); });
  it('claims a free Gate, spreads corruption and gives supply', () => { const s = duel('BG'), g = s.gates[1], a = s.units.filter((u) => u.o === 0).slice(0, 2); s.send({ p: 0, c: 'order', u: a.map((u) => u.id), o: { k: 'claim', id: g.id } }); run(s, 45); expect(g.o).toBe(0); expect(g.done).toBe(1); expect(s.stainAt(g.x + 3, g.y)).toBe(0); s.count(); expect(s.players[0].supMax).toBe(RULES.supBase + 2 * RULES.supGate); });
  it('takes an unguarded enemy Gate with two Acolytes, but not a guarded one', () => { for (const guard of [false, true]) { const s = duel('BG'), g = s.gates.find((g) => g.o === 1)!; for (const u of s.units) if (u.o === 1) s.kill(u, -1, null, true); if (guard) put(s, 'Shoggoth', 1, g.x + 5, g.y).ord = { k: 'hold' }; const a = [put(s, 'Acolyte', 0, g.x + 3, g.y + 3), put(s, 'Acolyte', 0, g.x - 3, g.y + 3)]; s.send({ p: 0, c: 'order', u: a.map((u) => u.id), o: { k: 'claim', id: g.id } }); run(s, RULES.captureTime + 3); expect(g.o).toBe(guard ? 1 : 0); } });
});
describe('building', () => {
  it('asks for the right building first', () => { const s = duel('BG'); expect(s.why(0, 'den')).toMatch(/Shrine/); expect(s.why(0, 'shrine')).toBe(''); });
  for (const f of FACTION_IDS) it(`${f} raises a Shrine its own way`, () => {
    const s = duel(f), h = s.builds[0]; if (f === 'GC') { s.send({ p: 0, c: 'prep', k: 'shrine' }); run(s, BUILDS.shrine.time + 1); expect(s.players[0].ready).toBe('shrine'); }
    const at = [[-9, 8], [-9, 2], [0, 10], [-2, 10], [8, 6], [-10, -4]].map(([x, y]) => s.snap('shrine', h.x + x, h.y + y)).find(([x, y]) => s.fits(0, 'shrine', x, y))!; expect(at).toBeTruthy(); s.send({ p: 0, c: 'build', k: 'shrine', x: at[0], y: at[1] }); s.step(); expect(s.builds.some((b) => b.o === 0 && b.k === 'shrine')).toBe(true); run(s, 30); expect(s.owns(0, 'shrine')).toBe(true);
  });
  it('refuses to build off corruption, except beside Crawling Chaos creatures', () => { const g = MAPS.harbour().sites[1]; for (const f of ['BG', 'CC'] as const) { const s = duel(f); put(s, 'HighPriest', 0, g.x, g.y - 12); run(s, 1); expect(s.fits(0, 'ward', g.x + 2, g.y - 12)).toBe(f === 'CC'); } });
  it('lets Yellow Sign buildings and every Heart walk', () => { const s = duel('YS'), h = s.builds[0], x = h.x; s.send({ p: 0, c: 'walk', id: h.id, x: h.x + 14, y: h.y - 2 }); run(s, 25); expect(h.walk).toBeNull(); expect(h.x).toBeGreaterThan(x + 8); expect(s.shut(h.x, h.y)).toBe(true); });
  it('frees something angry when a Pit breaks', () => { const s = duel('GC'); all(s); const b = s.builds.find((b) => b.k === 'pit')!; s.damage(b, 1e5, null, 1); expect(s.units.some((u) => u.o === -1 && u.t === 'Shoggoth')).toBe(true); });
  it('silences buildings beyond six for each Gate', () => { const s = duel('BG'); all(s); expect(s.starved(0)).toBe(true); });
});
describe('summoning', () => {
  it('brings a creature through a circle, paid once', () => { const s = duel('GC'); const h = s.builds[0]; s.addBuild('shrine', 0, h.x - 10, h.y - 2, 1); s.addBuild('den', 0, h.x + 1, h.y - 11, 1); run(s, 1); const at = [[7, 7], [-7, 7], [7, -7], [0, 8], [-3, 8]].map(([a, b]) => [h.x + a, h.y + b]).find(([a, b]) => s.canCircle(0, a, b))!, p = s.players[0].power; s.send({ p: 0, c: 'summon', t: 'DeepOne', x: at[0], y: at[1] }); s.step(); expect(p - s.players[0].power).toBeGreaterThan(48); run(s, 14); expect(s.units.filter((u) => u.t === 'DeepOne').length).toBe(1); });
  it('gives half back when the circle is broken', () => { const s = duel('GC'); const h = s.builds[0]; s.addBuild('shrine', 0, h.x - 10, h.y - 2, 1); s.addBuild('den', 0, h.x + 1, h.y - 11, 1); run(s, 1); let at = [h.x + 7, h.y + 7]; for (const [a, b] of [[7, 7], [-7, 7], [0, 8]]) if (s.canCircle(0, h.x + a, h.y + b)) at = [h.x + a, h.y + b]; s.send({ p: 0, c: 'summon', t: 'DeepOne', x: at[0], y: at[1] }); s.step(); const p = s.players[0].power; s.damage(s.circles[0], 999, null, 1); expect(s.players[0].power - p).toBe(25); expect(s.circles.length).toBe(0); });
});
describe('fighting', () => {
  it('fights on its own, and walkers cannot reach flyers', () => { const s = duel('GC', 'CC'), a = put(s, 'Shoggoth', 0, 62, 74), b = put(s, 'Nightgaunt', 1, 66, 74); run(s, 12); expect(a.hp).toBeLessThan(a.max); expect(b.hp).toBe(b.max); });
  it('captures a cultist nobody guards', () => { const s = duel('CC'), a = put(s, 'Acolyte', 1, 62, 74); put(s, 'HuntingHorror', 0, 64, 74); run(s, 6); expect(s.ents.has(a.id)).toBe(false); expect(s.players[0].n.caught).toBe(1); });
  it('finds a way round water and rock', () => { const s = duel('BG'), u = put(s, 'Ghoul', 0, 62, 70); s.send({ p: 0, c: 'order', u: [u.id], o: { k: 'move', x: 120, y: 40 } }); run(s, 45); expect(dist(u, { x: 120, y: 40 })).toBeLessThan(3); });
});
describe('tricks', () => {
  const near = (f: Faction, t: UnitType, foe: UnitType, d = 2, foeF?: Faction) => { const s = duel(f, foeF), a = s.addUnit(t, 0, 62, 72), b = s.addUnit(foe, 1, 62 + d, 72); a.ord = b.ord = { k: 'hold' }; s.step(); s.look(); return { s, a, b }; };
  it('Mind Crush stuns', () => { const { s, a, b } = near('GC', 'Starspawn', 'Undead', 4); use(s, a, b.x, b.y); expect(b.stun).toBeGreaterThan(s.tick); });
  it('Drag Under needs water', () => { const { s, a, b } = near('GC', 'DeepOne', 'Undead'); use(s, a, b.x, b.y, b.id); expect(b.stun).toBe(0); s.zones.push({ k: 'flood', x: 63, y: 72, r: 9, o: 0, until: 1e6 }); use(s, a, b.x, b.y, b.id); expect(b.stun).toBeGreaterThan(s.tick); });
  it('Absorb eats a friend and grows', () => { const s = duel('GC'), a = put(s, 'Shoggoth', 0, 62, 72), b = put(s, 'DeepOne', 0, 64, 72); use(s, a, b.x, b.y, b.id); expect(s.ents.has(b.id)).toBe(false); expect(a.grow).toBe(1); });
  it('Cthulhu devours anything but a god', () => { const { s, a, b } = near('GC', 'Cthulhu', 'KingInYellow', 5); use(s, a, b.x, b.y, b.id); expect(s.ents.has(b.id)).toBe(false); });
  it('Abduct carries a cultist home for Power', () => { const { s, a, b } = near('CC', 'Nightgaunt', 'Acolyte'); use(s, a, b.x, b.y, b.id); expect(s.ents.has(b.id)).toBe(false); expect(a.carry.length).toBe(1); run(s, 25); expect(a.carry.length).toBe(0); expect(s.players[0].n.caught).toBe(1); });
  it('Vanish hides from enemies until it strikes', () => { const { s, a } = near('CC', 'FlyingPolyp', 'Acolyte', 9); a.ord = { k: 'move', x: 62, y: 72 }; use(s, a, 0, 0); for (let i = 0; i < 6; i++) s.step(); expect(s.sees(1, a)).toBe(false); });
  it('Dive strikes far away', () => { const { s, a, b } = near('CC', 'HuntingHorror', 'DeepOne', 14, 'GC'); use(s, a, b.x, b.y); run(s, 1); expect(b.hp).toBeLessThan(b.max); });
  it('Thousand Masks moves the god', () => { const { s, a, b } = near('CC', 'Nyarlathotep', 'DeepOne', 9, 'GC'); use(s, a, b.x + 1, b.y); expect(a.x).toBeGreaterThan(70); expect(b.stun).toBeGreaterThan(s.tick); });
  it('Whisper turns an enemy on its friends', () => { const { s, a, b } = near('CC', 'HighPriest', 'Shoggoth', 8, 'GC'), c = put(s, 'DeepOne', 1, b.x + 2, b.y); use(s, a, b.x, b.y, b.id); run(s, 3); expect(c.hp).toBeLessThan(c.max); });
  it('Feast eats a corpse', () => { const s = duel('BG'), a = put(s, 'Ghoul', 0, 62, 72); a.hp = 20; s.corpses.push({ x: 63, y: 72, t: 'Undead', o: 1, until: 1e6 }); use(s, a, 0, 0); expect(a.hp).toBeGreaterThan(60); expect(s.corpses.length).toBe(0); });
  it('Sacrifice pays Power', () => { const s = duel('BG'), a = put(s, 'HighPriest', 0, 62, 72), b = put(s, 'Acolyte', 0, 64, 72), p = s.players[0].power; use(s, a, b.x, b.y, b.id); expect(s.players[0].power - p).toBeGreaterThan(59); });
  it('Take Root halves damage and draws attacks', () => { const { s, a, b } = near('BG', 'DarkYoung', 'DeepOne', 5); use(s, a, 0, 0); s.damage(a, 100, null, 1); expect(a.max - a.hp).toBeGreaterThanOrEqual(50); expect(a.max - a.hp).toBeLessThan(75); expect(b.tauntBy).toBe(a.id); });
  it('A Thousand Young', () => { const s = duel('BG'), a = put(s, 'ShubNiggurath', 0, 62, 72); use(s, a, 0, 0); expect(s.units.filter((u) => u.t === 'Ghoul').length).toBe(5); });
  it('Cold Ray slows and Clutch holds', () => { const { s, a, b } = near('BG', 'Fungi', 'DeepOne', 7); use(s, a, b.x, b.y, b.id); expect(s.speed(b)).toBeLessThan(2); const n = near('YS', 'Undead', 'DeepOne', 1.5); use(n.s, n.a, n.b.x, n.b.y, n.b.id); expect(n.b.root).toBeGreaterThan(n.s.tick); });
  it('Raise makes Undead of the dead', () => { const s = duel('YS'), a = put(s, 'HighPriest', 0, 62, 72); for (let i = 0; i < 5; i++) s.corpses.push({ x: 60 + i, y: 73, t: 'DeepOne', o: 1, until: 1e6 }); use(s, a, 0, 0); expect(s.units.filter((u) => u.t === 'Undead').length).toBe(4); });
  it('Byakhee carry Undead over the river', () => { const s = duel('YS'), a = put(s, 'Byakhee', 0, 62, 72); for (let i = 0; i < 3; i++) put(s, 'Undead', 0, 61 + i, 74); use(s, a, 92, 30); expect(a.carry.length).toBe(3); run(s, 14); expect(s.units.filter((u) => u.t === 'Undead' && dist(u, { x: 92, y: 30 }) < 6).length).toBe(3); });
  it('Desecrate leaves lasting corruption', () => { const s = duel('YS'), a = put(s, 'KingInYellow', 0, 62, 66); use(s, a, 0, 0); s.kill(a, -1, null); run(s, 15); expect(s.stainAt(62, 66)).toBe(0); expect(s.players[0].books).toContain('Zingaya'); });
  it('Hastur scatters a crowd', () => { const { s, a, b } = near('YS', 'Hastur', 'DeepOne', 6), d = dist(a, b); use(s, a, 0, 0); run(s, 2); expect(dist(a, b)).toBeGreaterThan(d + 4); });
});
describe('Omens', () => { for (const f of FACTION_IDS) OMENS[f].forEach((o, i) => it(`${f}: ${o.name}`, () => { const s = duel(f), x = 62, y = 70; for (let k = 0; k < 5; k++) put(s, 'Shoggoth', 1, x + k, y); put(s, 'Ghoul', 0, x, y + 4).hp = 5; const n = s.units.length, z = s.zones.length, sp = s.spots.length; expect(castOmen(s, 0, i, x, y)).toBe(true); const marked = s.units.some((u) => u.sleep > s.tick || u.root > s.tick || u.mad > s.tick || u.haste > s.tick); expect(s.units.length > n || s.zones.length > z || s.spots.length > sp || marked).toBe(true); run(s, 9); })); });
describe('gods and winning', () => {
  it('wakes the god after a protected ritual', () => { const s = duel('GC'); all(s, 0, ['shrine', 'den', 'reliquary', 'altar']); const p = s.players[0]; p.books = BOOKS.GC.slice(0, 4).map((b) => b.id); run(s, 1); expect(s.whyRitual(0)).toBe(''); s.send({ p: 0, c: 'ritual' }); run(s, 130); expect(s.units.some((u) => u.t === 'Cthulhu')).toBe(true); expect(p.signs.length).toBeGreaterThan(0); });
  it('fails the ritual when the chanters die', () => { const s = duel('GC'); all(s, 0, ['shrine', 'den', 'reliquary', 'altar']); s.players[0].books = BOOKS.GC.slice(0, 4).map((b) => b.id); s.send({ p: 0, c: 'ritual' }); run(s, 40); for (const u of [...s.units]) if (u.o === 0) s.kill(u, 1, null); run(s, 2); expect(s.builds.find((b) => b.k === 'altar')!.ritual).toBe(0); });
  it('needs a Reliquary for a fourth Spellbook', () => { const s = duel('GC'), p = s.players[0]; p.n.kills = 99; p.n.lost = 99; p.n.preach = 1; run(s, 2); expect(p.books.length).toBe(3); all(s, 0, ['reliquary']); run(s, 2); expect(p.books.length).toBeGreaterThan(3); });
  it('wins on Doom while holding enough Gates', () => { const s = duel('GC'); s.gates.forEach((g, i) => { if (i < 5) { g.o = 0; g.done = 1; g.hp = g.max; } }); s.players[0].doom = RULES.doomGoal - 1; run(s, RULES.doomEvery + 2); expect(s.winner).toBe(0); });
  it('banishes a player with nothing left', () => { const s = duel('GC'); s.removeBuild(s.builds.find((b) => b.o === 1)!); const g = s.gates.find((g) => g.o === 1)!; s.damage(g, 1e6, null, 0); for (const u of [...s.units]) if (u.o === 1) s.kill(u, -1, null); run(s, RULES.banish + 3); expect(s.players[1].alive).toBe(false); expect(s.winner).toBe(0); });
});
describe('fairness', () => {
  it('hides what nobody can see', () => { const s = duel('GC'); expect(s.units.filter((u) => u.o === 1).every((u) => !s.sees(0, u))).toBe(true); });
  it('gives the same match from the same seed', () => { const m = () => { const s = new Sim(MAPS.coast(), FACTION_IDS.map((f, i) => ({ f, team: i, bot: 'hard' as const })), 9); run(s, 240); return s.check(); }; expect(m()).toBe(m()); });
  it('has every creature and building in the data', () => { for (const f of FACTION_IDS) for (const t of ROSTER[f]) expect(UNITS[t].from).toBeTruthy(); });
  it('bots finish a match', () => { const s = new Sim(MAPS.harbour(), [{ f: 'CC', team: 0, bot: 'normal' }, { f: 'YS', team: 1, bot: 'normal' }], 4); while (s.winner < 0 && s.tick < 45 * 60 * T) s.step(); expect(s.winner).toBeGreaterThanOrEqual(0); }, 60000);
});
describe('taking a building back', () => {
  it('returns all its Power, while it is being prepared and once it is ready', () => {
    const s = duel('GC'), p = s.players[0], full = p.power; s.send({ p: 0, c: 'prep', k: 'shrine' }); run(s, 1); expect(p.prep?.k).toBe('shrine'); s.send({ p: 0, c: 'unprep' }); run(s, 1); expect(p.prep).toBeNull(); expect(p.power).toBeGreaterThanOrEqual(full);
    s.send({ p: 0, c: 'prep', k: 'shrine' }); run(s, BUILDS.shrine.time + 1); expect(p.ready).toBe('shrine'); const now = p.power; s.send({ p: 0, c: 'unprep' }); run(s, 1); expect(p.ready).toBeNull(); expect(p.power).toBeGreaterThanOrEqual(now + BUILDS.shrine.cost); const after = p.power; s.send({ p: 0, c: 'unprep' }); s.step(); expect(p.power - after).toBeLessThan(5);
  });
});
