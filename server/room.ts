// One room of friends: who sits where, and during a match the clock that keeps every browser in step.
// Knows nothing about sockets or Cloudflare, so the tests can run it with a clock of their own.
import { BEAT, MODES, TURN_MS, clean, cleanName, isFaction, isKey, type Down, type Log, type Mode, type RoomSeat, type Up, type Why } from '../src/net';
import { LEVELS, type Level } from '../src/sim/bot';
import type { Faction } from '../src/sim/data';
import type { Cmd } from '../src/sim/sim';

export interface Link { send(m: Down): void; close(): void }
interface Person { key: string; name: string; seat: number; link: Link | null; /** lobby, loading the match, playing it, or lost. */ state: 'lobby' | 'load' | 'in' | 'gone'; since: number; heard: number; /** A computer is playing for them. */ bot: boolean; /** Beaten or finished: nobody waits for them. */ out: boolean; over: boolean; at: number; fixes: number; burst: number }
interface Game { id: number; seed: number; turns: number; log: Log; queue: Cmd[]; credit: number; paused: string | null; sums: Map<number, Map<Person, number>>; said: string; waited: number }
/** How long everyone waits for one player, how long a slow start may take, and how long an empty lobby seat is kept. */
export const HOLD = 60e3, LOAD = 120e3, SEAT = 30e3, SILENT = 15e3;
/** Steps a browser may fall behind before the clock slows, and before it stops. */
const LAG = 120, STOP = 200, BURST = 40;

export class Room {
  people: Person[] = []; mode: Mode = 'duel'; level: Level = 'easy'; picks: Faction[] = ['BG', 'GC', 'YS', 'CC']; game: Game | null = null; private build = ''; private last = 0; private beatAt = 0; private ids = 0;
  constructor(readonly code: string, private now: () => number, private rnd: () => number) {}
  private get seats() { return MODES[this.mode].teams.length; }
  private get host() { return this.people.find((p) => p.link) ?? this.people[0]; }
  get empty() { return !this.people.some((p) => p.link); }
  private at(i: number) { return this.people.find((p) => p.seat === i); }
  private all(m: Down) { for (const p of this.people) p.link?.send(m); this.beatAt = this.now(); }

  /** Somebody opened the room. Gives back who they are, or null when they cannot come in. */
  hello(link: Link, m: Extract<Up, { t: 'hello' }>): Person | null {
    const no = (why: 'full' | 'none' | 'old') => { link.send({ t: 'no', why }); link.close(); return null; }, now = this.now(); if (!isKey(m.key)) return no('none');
    if (this.empty && !this.game) { this.people = this.people.filter((p) => now - p.since < SEAT); if (!this.people.length) this.build = ''; }
    if (!this.people.length && !m.make) return no('none'); if (this.build && this.build !== m.build) return no('old'); this.build = String(m.build).slice(0, 40);
    let p = this.people.find((q) => q.key === m.key) ?? this.people.find((q) => q.key === m.old && !q.link);
    if (p) { const was = p.link; p.link = null; if (was) { was.send({ t: 'no', why: 'twice' }); was.close(); } }
    else {
      const spot = () => [...Array(this.seats).keys()].find((i) => !this.at(i)); let free = spot(); if (free === undefined && !this.game && this.people.length < 4) { this.mode = 'all'; free = spot(); } /* a duel grows when a third friend comes */ if (free === undefined) return no('full');
      p = { key: m.key, name: '', seat: free, link: null, state: 'lobby', since: now, heard: now, bot: !!this.game, out: false, over: false, at: 0, fixes: 0, burst: 0 }; this.people.push(p);
    }
    p.link = link; p.heard = now; p.name = this.unique(cleanName(m.name), p); link.send({ t: 'you', key: p.key });
    const g = this.game; if (!g) { p.state = 'lobby'; this.show(); return p; }
    p.state = 'load'; p.since = now; if (m.match === g.id && Number.isSafeInteger(m.have) && m.have! >= 0 && m.have! <= g.turns) link.send({ t: 'more', from: m.have!, turns: g.turns, log: g.log.filter(([n]) => n >= m.have!) }); else this.brief(p, false); this.wait(true); return p;
  }
  private unique(n: string, me: Person) { let s = n, i = 2; while (this.people.some((p) => p !== me && p.name === s)) s = `${n.slice(0, 14)} ${i++}`; return s; }
  /** The line dropped. */
  gone(p: Person, link: Link) { if (p.link !== link) return; p.link = null; p.since = this.now(); if (this.game) { p.state = 'gone'; this.finish(); this.wait(true); } else this.show(); }

  hear(p: Person, m: Up) {
    const now = this.now(), g = this.game; p.heard = now; if (!m || typeof m !== 'object') return; const boss = this.host === p;
    switch (m.t) {
      case 'name': p.name = this.unique(cleanName(m.name), p); break;
      case 'pick': if (g || !isFaction(m.f)) return; { const i = this.picks.indexOf(m.f), o = this.at(i); if (o && o !== p) return; this.picks[i] = this.picks[p.seat]; this.picks[p.seat] = m.f; } break;
      case 'sit': if (g || !Number.isSafeInteger(m.i) || m.i < 0 || m.i >= this.seats || this.at(m.i)) return; { const f = this.picks[p.seat]; this.picks[p.seat] = this.picks[m.i]; this.picks[m.i] = f; p.seat = m.i; } break;
      case 'mode': if (g || !boss || !Object.hasOwn(MODES, m.mode) || MODES[m.mode].teams.length < this.people.length) return; this.mode = m.mode; for (const q of this.people) if (q.seat >= this.seats) { const i = [...Array(this.seats).keys()].find((k) => !this.at(k))!, f = this.picks[q.seat]; this.picks[q.seat] = this.picks[i]; this.picks[i] = f; q.seat = i; } break;
      case 'level': if (g || !boss || !LEVELS.some((l) => l.id === m.level)) return; this.level = m.level; break;
      case 'go': if (g || !boss) return; return this.begin();
      case 'leave': { const l = p.link; p.link = null; l?.close(); if (!g) { this.people = this.people.filter((q) => q !== p); break; } p.state = 'gone'; p.since = now; if (!p.bot && !p.out) this.replace(p); this.finish(); return this.wait(true); }
      case 'ready': if (!g || p.state !== 'load') return; p.state = 'in'; p.at = g.turns * BEAT; if (p.bot && !p.out) { p.bot = false; g.queue.push({ p: p.seat, c: 'seat', bot: null, name: p.name }); } return this.wait(true);
      case 'do': if (!g || p.state !== 'in' || p.bot || !Array.isArray(m.c)) return; for (const v of m.c.slice(0, BURST)) { if (p.burst++ >= BURST) return; const c = clean(v, p.seat); if (c) g.queue.push(c); } return;
      case 'at': if (!g || p.state !== 'in' || !Number.isSafeInteger(m.n)) return; p.at = Math.max(p.at, Math.min(m.n, g.turns * BEAT)); if (p.bot && g.turns * BEAT - p.at < 40) { p.bot = false; g.queue.push({ p: p.seat, c: 'seat', bot: null, name: p.name }); } if (Array.isArray(m.h) && Number.isSafeInteger(m.h[0]) && Number.isSafeInteger(m.h[1]) && m.h[0] <= g.turns * BEAT) this.compare(p, m.h[0], m.h[1]); return;
      case 'pause': if (!g || p.state !== 'in') return; g.paused = m.on ? p.name : null; return this.wait(true);
      case 'drop': if (!g || now - g.waited < 5e3) return; for (const q of this.late()) if (q !== p) this.replace(q); return this.wait(true);
      case 'out': if (g) p.out = true; return;
      case 'over': if (g) { p.out = p.over = true; this.finish(); } return;
      default: return;
    }
    this.show();
  }
  private view(p: Person): Down { const seats: RoomSeat[] = Array.from({ length: this.seats }, (_, i) => { const q = this.at(i); return { f: this.picks[i], name: q?.name ?? null, here: !!q?.link, host: !!q && q === this.host }; }); return { t: 'room', code: this.code, mode: this.mode, level: this.level, seats, you: p.seat, playing: !!this.game }; }
  private show() { for (const p of this.people) p.link?.send(this.view(p)); this.beatAt = this.now(); }

  // ------------------------------------------------------------- the match
  private begin() {
    const now = this.now(); this.people = this.people.filter((p) => p.link); this.game = { id: ++this.ids * 1e6 + Math.floor(this.rnd() * 1e6), seed: Math.floor(this.rnd() * 1e9), turns: 0, log: [], queue: [], credit: 0, paused: null, sums: new Map(), said: '', waited: now }; this.last = now; this.crew = Array.from({ length: this.seats }, (_, i) => ({ f: this.picks[i], name: this.at(i)?.name ?? null }));
    for (const p of this.people) { Object.assign(p, { state: 'load', since: now, bot: false, out: false, over: false, at: 0, fixes: 0, burst: 0 }); this.brief(p, false); } this.wait(true);
  }
  /** Who sat where when the match began: every browser must build the same match, whoever has come or gone since. */
  private crew: { f: Faction; name: string | null }[] = [];
  private brief(p: Person, fix: boolean) { const g = this.game!; p.link?.send({ t: 'start', id: g.id, seed: g.seed, mode: this.mode, level: this.level, you: p.seat, seats: this.crew, turns: g.turns, log: g.log, fix }); }
  /** A computer takes over until they are back. */
  private replace(p: Person) { const g = this.game!; if (p.bot || p.out) return; p.bot = true; g.queue.push({ p: p.seat, c: 'seat', bot: this.level, name: `${p.name} (computer)` }); }
  private late() { const g = this.game!; return this.people.filter((p) => !p.bot && !p.out && (p.state !== 'in' || g.turns * BEAT - p.at > STOP)); }
  /** Tells everyone what the match is waiting for, when that changes. True while it waits. */
  private wait(again = false) {
    const g = this.game; if (!g) return true; const now = this.now(), late = this.late(), load = late.filter((p) => p.state === 'load'), gone = late.filter((p) => p.state === 'gone'), who = gone.length ? gone : load.length ? load : late; let why: Why | null = null, left = 0;
    if (who.length) { why = gone.length ? 'gone' : load.length ? 'load' : 'slow'; left = Math.max(0, Math.ceil((Math.max(...who.map((p) => (why === 'slow' ? now : p.since + (why === 'load' && !g.turns ? LOAD : HOLD)))) - now) / 1000)); } else if (g.paused) why = 'pause';
    const names = why === 'pause' ? [g.paused!] : who.map((p) => p.name), key = `${why}|${names}`; if (key !== g.said) { if (why && !g.said.startsWith(`${why}|`)) g.waited = now; g.said = key; again = true; } if (again) this.all({ t: 'wait', why, who: names, left }); return !!why;
  }
  /** Called about ten times a second. */
  tick() {
    const now = this.now(), g = this.game; if (now - this.beatAt > 4e3) this.all({ t: 'hb' });
    if (!g) { const n = this.people.length; this.people = this.people.filter((p) => p.link || now - p.since < SEAT); if (this.people.length !== n) this.show(); return; }
    for (const p of this.people) if (p.link && p.state === 'in' && !p.out && now - p.heard > SILENT) { const l = p.link; this.gone(p, l); l.close(); }
    const dt = Math.min(500, now - this.last); this.last = now; if (this.empty) return;
    for (const p of this.late()) if (p.state !== 'in' && now - p.since > (p.state === 'load' && !g.turns ? LOAD : HOLD)) this.replace(p);
    if (this.wait()) { g.credit = 0; return; }
    const behind = Math.max(0, ...this.people.filter((p) => p.state === 'in' && !p.out && !p.bot).map((p) => g.turns * BEAT - p.at)); g.credit = Math.min(4, g.credit + dt / TURN_MS * Math.max(.1, Math.min(1, (STOP - behind) / (STOP - LAG)))); while (g.credit >= 1) { g.credit--; this.turn(g); }
  }
  private turn(g: Game) { const c = g.queue, n = g.turns++; g.queue = []; for (const p of this.people) p.burst = 0; if (c.length) g.log.push([n, c]); this.all(c.length ? { t: 'k', n, c } : { t: 'k', n }); }
  /** Two browsers that disagree about the same step have drifted apart. The odd one out rebuilds its match from the orders. */
  private compare(p: Person, n: number, h: number) {
    const g = this.game!; if (n % 100) return; const m = g.sums.get(n) ?? new Map<Person, number>(); m.set(p, h); g.sums.set(n, m); if (g.sums.size > 12) g.sums.delete(g.sums.keys().next().value!); const v = [...m.values()]; if (v.every((x) => x === v[0])) return;
    const votes = (x: number) => v.filter((y) => y === x).length, best = v.reduce((a, x) => (votes(x) > votes(a) ? x : a), m.get(this.host!) ?? v[0]); for (const [q, x] of m) if (x !== best && q.state === 'in' && q.fixes < 2 && q.link) { q.fixes++; q.state = 'load'; q.since = this.now(); this.brief(q, true); } g.sums.clear(); this.wait(true);
  }
  /** Back to the lobby once everyone still here has seen the end. */
  private finish() { const here = this.people.filter((p) => p.link); if (!this.game || !here.some((p) => p.over) || !here.every((p) => p.over || p.state !== 'in' || p.out)) return; this.game = null; const now = this.now(); for (const p of this.people) { p.state = 'lobby'; } this.people = this.people.filter((p) => p.link || now - p.since < SEAT); this.show(); }
}
