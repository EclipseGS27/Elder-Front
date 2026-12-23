import { describe, expect, it } from 'vitest';
import { BEAT, CHECK, MODES, clean, cleanName, isCode, type Down, type RoomView, type Start, type Up } from '../src/net';
import { MAPS } from '../src/sim/map';
import { Sim, type Cmd } from '../src/sim/sim';
import { HOLD, Room, type Link } from '../server/room';

/** A browser with no screen: joins, runs the match from the turns it is sent, and answers like the real one. */
class Friend implements Link {
  got: Down[] = []; room: RoomView | null = null; sim: Sim | null = null; start: Start | null = null; turns = 0; cmds = new Map<number, Cmd[]>(); wait: Extract<Down, { t: 'wait' }> | null = null; me: ReturnType<Room['hello']> = null; no = ''; slow = false; shut = false;
  constructor(readonly r: Room, readonly key: string, readonly name: string, make = false, old = '') { this.me = r.hello(this, { t: 'hello', key, name, make, build: 'a', ...(old ? { old } : {}) }); }
  send(m: Down) {
    m = JSON.parse(JSON.stringify(m)); this.got.push(m);
    if (m.t === 'room') { this.room = m; if (!m.playing) this.sim = null; } else if (m.t === 'no') this.no = m.why; else if (m.t === 'wait') this.wait = m; else if (m.t === 'k') { expect(m.n).toBe(this.turns); if (m.c) this.cmds.set(m.n, m.c); this.turns++; }
    else if (m.t === 'start') { this.start = m; this.turns = m.turns; this.cmds = new Map(m.log); const M = MODES[m.mode]; this.sim = new Sim(MAPS[M.map](), m.seats.map((q, i) => ({ f: q.f, team: M.teams[i], bot: q.name ? undefined : m.level, name: q.name ?? undefined, help: !!q.name })), m.seed); }
  }
  close() { this.shut = true; }
  say(m: Up) { this.r.hear(this.me!, m); }
  run() { const s = this.sim; if (!s || this.slow) return; while (s.tick < this.turns * BEAT && s.winner < 0) { if (s.tick % BEAT === 0) for (const c of this.cmds.get(s.tick / BEAT) ?? []) s.send(c); s.step(); s.ev = []; if (s.tick % CHECK === 0) this.say({ t: 'at', n: s.tick, h: [s.tick, s.check()] }); } }
}
const K = (c: string) => c.repeat(20);
function room() { let now = 1e6, seed = 1; const r = new Room('ABCDEF', () => now, () => ((seed = (seed * 16807) % 2147483647) / 2147483647)), fs: Friend[] = []; const pass = (ms: number) => { for (let t = 0; t < ms; t += 100) { now += 100; r.tick(); for (const f of fs) if (!f.shut) { f.run(); if (t % 2000 === 0 && f.sim) f.say({ t: 'at', n: f.sim.tick }); } } }; return { r, fs, pass, add: (k: string, name: string, make = false) => { const f = new Friend(r, K(k), name, make); fs.push(f); return f; } }; }
const pair = () => { const q = room(), a = q.add('a', 'Ann', true), b = q.add('b', 'Ben'); a.say({ t: 'go' }); a.say({ t: 'ready' }); b.say({ t: 'ready' }); return { ...q, a, b }; };
const march = (f: Friend, x: number, y: number) => { const s = f.sim!, me = f.start!.you; f.say({ t: 'do', c: [{ p: me, c: 'order', u: s.units.filter((u) => u.o === me).map((u) => u.id), o: { k: 'move', x, y } }] }); };

describe('the room', () => {
  it('seats friends, keeps factions apart, and lets only the host decide', () => {
    const q = room(), a = q.add('a', 'Ann', true), b = q.add('b', 'Ann');
    expect(a.room!.seats.map((s) => s.name)).toEqual(['Ann', 'Ann 2']); b.say({ t: 'mode', mode: 'all' }); expect(a.room!.mode).toBe('duel'); a.say({ t: 'mode', mode: 'all' }); expect(b.room!.seats.length).toBe(4);
    b.say({ t: 'pick', f: 'BG' }); expect(b.room!.seats[1].f).toBe('GC'); b.say({ t: 'pick', f: 'CC' }); expect(b.room!.seats[1].f).toBe('CC'); expect(new Set(b.room!.seats.map((s) => s.f)).size).toBe(4);
    b.say({ t: 'sit', i: 3 }); expect(b.room!.you).toBe(3); expect(b.room!.seats[3].f).toBe('CC'); a.say({ t: 'mode', mode: 'duel' }); expect(b.room!.you).toBe(1); expect(b.room!.seats[1].f).toBe('CC'); b.say({ t: 'go' }); expect(b.sim).toBeNull();
  });
  it('turns away a wrong code, a full room and an old version', () => {
    const q = room(); expect(new Friend(q.r, K('z'), 'Zed').no).toBe('none'); q.add('a', 'Ann', true); q.add('b', 'Ben'); expect(q.add('c', 'Cat').room!.seats.length).toBe(4); q.add('e', 'Eve'); expect(new Friend(q.r, K('f'), 'Fay').no).toBe('full'); const l = q.fs[0]; let no = ''; q.r.hello({ send: (m) => { if (m.t === 'no') no = m.why; }, close() {} }, { t: 'hello', key: K('d'), name: 'Dee', build: 'b' }); expect(no).toBe('old'); expect(l.room!.mode).toBe('all');
  });
  it('gives the room to the next friend when the host leaves, and keeps a dropped seat for a while', () => {
    const q = room(), a = q.add('a', 'Ann', true), b = q.add('b', 'Ben'); q.r.gone(b.me!, b); b.shut = true; expect(a.room!.seats[1]).toMatchObject({ name: 'Ben', here: false }); q.pass(20e3); const c = q.add('b', 'Ben'); expect(c.room!.you).toBe(1); a.say({ t: 'leave' }); expect(c.room!.seats[1].host).toBe(true);
  });
});

describe('a match between friends', () => {
  it('runs the same everywhere, at 20 steps a second, with orders from both', () => {
    const { a, b, pass } = pair(); expect(a.start!.you).toBe(0); expect(b.start!.you).toBe(1); pass(3000); march(a, 60, 60); march(b, 40, 50); pass(3000); march(a, 30, 70); pass(4000);
    expect(a.sim!.tick).toBeGreaterThan(190); expect(a.sim!.tick).toBeLessThanOrEqual(202); expect(a.sim!.tick).toBe(b.sim!.tick); expect(a.sim!.check()).toBe(b.sim!.check()); expect(a.got.some((m) => m.t === 'start' && m.fix)).toBe(false); expect(a.sim!.players.every((p) => !p.bot && p.help)).toBe(true);
  });
  it('does not begin until everyone has loaded', () => { const q = room(), a = q.add('a', 'Ann', true), b = q.add('b', 'Ben'); a.say({ t: 'go' }); a.say({ t: 'ready' }); q.pass(5000); expect(a.turns).toBe(0); expect(a.wait).toMatchObject({ why: 'load', who: ['Ben'] }); b.say({ t: 'ready' }); q.pass(1000); expect(a.turns).toBeGreaterThan(8); expect(a.wait!.why).toBeNull(); });
  it('waits for a friend who drops, and gives them the whole match back', () => {
    const { a, b, r, pass, fs } = pair(); pass(5000); march(b, 50, 50); pass(2000); r.gone(b.me!, b); b.shut = true; const at = a.turns; pass(10e3); expect(a.turns).toBe(at); expect(a.wait).toMatchObject({ why: 'gone', who: ['Ben'] });
    const c = new Friend(r, K('b'), 'Ben'); fs.push(c); c.run(); c.say({ t: 'ready' }); pass(3000); expect(c.start!.you).toBe(1); expect(c.sim!.tick).toBe(a.sim!.tick); expect(c.sim!.check()).toBe(a.sim!.check()); expect(a.turns).toBeGreaterThan(at + 25); expect(a.sim!.players[1].bot).toBeNull();
  });
  it('lets a computer stand in for someone who stays away, and gives the seat back', () => {
    const { a, b, r, pass, fs } = pair(); pass(2000); r.gone(b.me!, b); b.shut = true; pass(HOLD + 3000); expect(a.sim!.players[1].bot).not.toBeNull(); expect(a.sim!.players[1].name).toBe('Ben (computer)'); const t = a.sim!.tick; pass(3000); expect(a.sim!.tick).toBeGreaterThan(t + 50);
    const c = new Friend(r, K('b'), 'Ben'); fs.push(c); c.run(); c.say({ t: 'ready' }); pass(1000); expect(a.sim!.players[1].bot).toBeNull(); expect(c.sim!.check()).toBe(a.sim!.check());
  });
  it('carries on at once when a friend leaves on purpose', () => { const { a, b, pass } = pair(); pass(1000); b.say({ t: 'leave' }); b.shut = true; const t = a.turns; pass(2000); expect(a.turns).toBeGreaterThan(t + 15); expect(a.sim!.players[1].bot).not.toBeNull(); });
  it('lets a late friend take over a computer', () => { const q = room(), a = q.add('a', 'Ann', true); a.say({ t: 'go' }); a.say({ t: 'ready' }); q.pass(3000); const b = q.add('b', 'Ben'); b.run(); b.say({ t: 'ready' }); q.pass(1000); expect(a.sim!.players[1]).toMatchObject({ bot: null, name: 'Ben', help: true }); expect(a.sim!.check()).toBe(b.sim!.check()); });
  it('pauses for everyone, and anyone may carry on', () => { const { a, b, pass } = pair(); pass(1000); a.say({ t: 'pause', on: true }); const t = a.turns; pass(3000); expect(a.turns).toBe(t); expect(b.wait).toMatchObject({ why: 'pause', who: ['Ann'] }); b.say({ t: 'pause', on: false }); pass(1000); expect(a.turns).toBeGreaterThan(t + 7); });
  it('slows down for a slow computer instead of leaving it behind', () => { const { a, b, pass } = pair(); b.slow = true; pass(30e3); expect(a.turns * BEAT).toBeLessThan(215); expect(a.wait!.why).toBe('slow'); b.slow = false; pass(3000); expect(a.wait!.why).toBeNull(); });
  it('puts a match that drifted back in step', () => { const { a, b, pass } = pair(); pass(2000); b.sim!.players[0].power += 50; pass(8000); expect(b.start!.fix).toBe(true); expect(a.start!.fix).toBe(false); b.run(); b.say({ t: 'ready' }); pass(2000); expect(b.sim!.check()).toBe(a.sim!.check()); });
  it('goes back to the lobby when everyone has seen the end', () => { const { a, b, pass } = pair(); pass(1000); a.say({ t: 'over' }); expect(a.sim).not.toBeNull(); b.say({ t: 'over' }); expect(a.room!.playing).toBe(false); a.say({ t: 'go' }); expect(b.start!.turns).toBe(0); });
});

describe('what a browser may send', () => {
  it('always gives an order to the player who sent it', () => { expect(clean({ p: 0, c: 'ritual' }, 2)).toEqual({ p: 2, c: 'ritual' }); const { a, b, pass } = pair(); pass(500); b.say({ t: 'do', c: [{ p: 0, c: 'order', u: a.sim!.units.filter((u) => u.o === 0).map((u) => u.id), o: { k: 'move', x: 90, y: 90 } }] }); pass(1000); expect(a.sim!.units.some((u) => u.o === 0 && u.ord.k === 'move')).toBe(false); });
  it('drops nonsense', () => { for (const c of [null, 1, 'x', [], {}, { c: 'seat', bot: 'hard', name: 'x' }, { c: 'build', k: 'constructor', x: 1, y: 1 }, { c: 'build', k: 'den', x: null, y: 2 }, { c: 'summon', t: '__proto__' }, { c: 'order', u: [1], o: { k: 'move', x: 1 } }, { c: 'order', u: [1], o: { k: 'haul', id: 2 } }, { c: 'order', u: ['a'], o: { k: 'hold' } }, { c: 'order', u: [1] }, { c: 'omen', i: 7, x: 1, y: 1 }, { c: 'trick', u: [1], x: 1e9, y: 1 }, { c: 'learn', id: 5 }]) expect(clean(c, 0)).toBeNull(); });
  it('survives odd messages', () => { const { a, pass } = pair(); pass(500); for (const m of [null, 3, {}, { t: 'sit', i: -1 }, { t: 'mode', mode: 'toString' }, { t: 'at', n: 1e9, h: [NaN, 2] }, { t: 'do', c: 'x' }, { t: 'do', c: [null, { c: 'attack' }] }, { t: 'name', name: { a: 1 } }]) a.say(m as never); pass(500); expect(a.sim!.tick).toBeGreaterThan(10); });
  it('reads names and codes', () => { expect(cleanName('  <b>George</b>\n ')).toBe('bGeorgeb'); expect(cleanName('')).toBe('Friend'); expect(isCode('ABCDEF')).toBe(true); expect(isCode('ABCDEI')).toBe(false); });
});
