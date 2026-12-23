// The line to the server: the room we are in, the turns of the match as they come, and getting back after a drop.
import { BEAT, isCode, type Down, type RoomView, type Start, type Up } from '../src/net';
import type { Cmd, Sim } from '../src/sim/sim';
declare const BUILD: string;

const got = (s: Storage | undefined, k: string) => { try { return s?.getItem(k) ?? ''; } catch { return ''; } }, put = (k: string, v: string) => { try { sessionStorage.setItem(k, v); localStorage.setItem(k, v); } catch { /* private window */ } };
/** A room's code out of whatever was typed or pasted: the code, or the whole link. */
export const roomOf = (s: string) => { const c = (/room=([a-z]{6})/i.exec(s)?.[1] ?? s).trim().toUpperCase(); return isCode(c) ? c : null; };
type No = Extract<Down, { t: 'no' }>['why'] | 'lost';
interface Ears { room(): void; start(m: Start): void; turn(): void; wait(): void; no(why: No): void }

export class Party {
  /** True where the game is served with its own server. */ static here = false;
  static async look() { try { const r = await fetch('./api/new'); this.here = r.ok && isCode((await r.json()).code); } catch { this.here = false; } return this.here; }
  static async open(): Promise<string> { return (await (await fetch('./api/new')).json()).code; }
  view: RoomView | null = null; /** Whole turns received so far. */ turns = 0; wait: Extract<Down, { t: 'wait' }> | null = null; waitAt = 0; waitFrom = 0; up = false; sum: [number, number] | null = null; /** How far our match has run. */ where: (() => number) | null = null;
  private ws: WebSocket | null = null; private cmds = new Map<number, Cmd[]>(); private match = 0; private met = false; private heard = 0; private tries = 0; private closed = false; private queue: Cmd[] = []; private key: string; private clock: number; private born = performance.now();
  constructor(readonly code: string, private name: string, private make: boolean, private on: Ears) {
    this.key = got(globalThis.sessionStorage, 'ef-key') || [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); this.dial();
    this.clock = window.setInterval(() => { if (this.up && performance.now() - this.heard > 11e3) this.ws?.close(); if (this.up && this.where) { this.say({ t: 'at', n: this.where(), ...(this.sum ? { h: this.sum } : {}) }); this.sum = null; } }, 2000);
  }
  private dial() {
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${this.code}`); this.ws = ws; const slow = window.setTimeout(() => ws.close(), 9000);
    ws.onopen = () => { this.heard = performance.now(); const old = got(globalThis.localStorage, 'ef-key'); ws.send(JSON.stringify({ t: 'hello', key: this.key, ...(old && old !== this.key ? { old } : {}), name: this.name, make: this.make || this.met, build: BUILD, ...(this.match ? { match: this.match, have: this.turns } : {}) } satisfies Up)); };
    ws.onmessage = (e) => { clearTimeout(slow); if (this.ws === ws && !this.closed) this.hear(JSON.parse(e.data)); };
    ws.onclose = () => { clearTimeout(slow); if (this.closed || this.ws !== ws) return; if (this.up) { this.up = false; this.born = performance.now(); this.tries = 0; } this.on.wait(); if (performance.now() - this.born > 75e3 || (!this.met && this.tries > 2)) { this.shut(); return this.on.no('lost'); } setTimeout(() => { if (!this.closed) this.dial(); }, Math.min(5000, 400 * 2 ** this.tries++)); };
  }
  private hear(m: Down) {
    this.heard = performance.now(); if (!this.up && m.t !== 'no') { this.up = true; this.on.wait(); }
    switch (m.t) {
      case 'you': this.key = m.key; this.met = true; put('ef-key', m.key); break; case 'room': this.view = m; if (!m.playing) { this.match = 0; this.wait = this.where = null; } this.on.room(); break;
      case 'start': this.match = m.id; this.turns = m.turns; this.cmds = new Map(m.log); this.where = this.sum = null; if (this.view) this.view.playing = true; else this.view = { t: 'room', code: this.code, mode: m.mode, level: m.level, seats: [], you: m.you, playing: true }; this.on.start(m); break;
      case 'more': for (const [n, c] of m.log) if (n >= this.turns) this.cmds.set(n, c); this.turns = m.turns; if (this.where) this.say({ t: 'ready' }); break;
      case 'k': if (m.n !== this.turns) return; if (m.c) this.cmds.set(m.n, m.c); this.turns++; this.on.turn(); break;
      case 'wait': if (m.why !== this.wait?.why) this.waitFrom = this.heard; this.wait = m; this.waitAt = this.heard; this.on.wait(); break; case 'no': this.shut(); this.on.no(m.why); break;
    }
  }
  say(m: Up) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  /** Orders given in the same moment travel together. */
  order(c: Cmd) { if (!this.queue.length) setTimeout(() => { this.say({ t: 'do', c: this.queue }); this.queue = []; }, 25); this.queue.push(c); }
  /** Hands the match the orders of the turn it is about to begin. */
  feed(s: Sim) { if (s.tick % BEAT) return; const n = s.tick / BEAT, c = this.cmds.get(n); if (c) { for (const x of c) s.send(x); this.cmds.delete(n); } }
  private shut() { this.closed = true; this.up = false; clearInterval(this.clock); this.ws?.close(); }
  leave() { if (this.closed) return; this.say({ t: 'leave' }); this.shut(); }
}
