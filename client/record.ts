// A short memory of the match, kept on this screen only, so the last page can say what decided it. It is read when the match is over, never during it.
import { RULES } from '../src/sim/data';
import { sideGates } from '../src/sim/facts';
import { T, type Ev, type Sim } from '../src/sim/sim';

interface Shot { t: number; /** Gates of each player's side, and everyone's Doom. */ gates: number[]; doom: number[] }
interface Note { t: number; k: string; o: number; n: number }
export const minutes = (t: number) => `${Math.floor(t / T / 60)}:${String(Math.floor(t / T) % 60).padStart(2, '0')}`;
export class Chronicle {
  private shots: Shot[] = []; private notes: Note[] = []; private from: number;
  constructor(private s: Sim, private me: number) { this.from = s.tick; }
  /** Once for each step of the match, with its news. */
  mark(ev: Ev[]) {
    const s = this.s; for (const e of ev) if (e.k === 'taken' || e.k === 'god' || e.k === 'banish') { this.notes.push({ t: s.tick, k: e.k, o: e.o ?? -1, n: e.n ?? -1 }); if (this.notes.length > 400) this.notes.shift(); }
    if (s.tick % (5 * T) === 0) { this.shots.push({ t: s.tick, gates: s.players.map((_, i) => sideGates(s, i)), doom: s.players.map((p) => p.doom) }); if (this.shots.length > 1500) this.shots.shift(); }
  }
  /** Why it ended, and the moment that mattered most. */
  tale(): { why: string; turn: string } {
    const s = this.s, name = (o: number) => (o === this.me ? 'You' : s.players[o].name), w = s.players.map((p, o) => ({ p, o })).filter((q) => q.p.team === s.winner).sort((a, b) => b.p.doom - a.p.doom)[0]; if (!w) return { why: 'You lost every Gate and could not claim another.', turn: '' };
    const why = w.p.doom >= RULES.doomGoal ? `${name(w.o)} reached ${RULES.doomGoal} Doom.` : 'Nobody else was left standing.'; let hold = -1; for (let i = this.shots.length - 1; i >= 0 && this.shots[i].gates[w.o] >= s.need; i--) hold = this.shots[i].t;
    const last = this.shots[this.shots.length - 1], long = last && hold >= 0 && last.t - hold > 40 * T, took = hold < 0 ? undefined : [...this.notes].reverse().find((n) => n.k === 'taken' && n.t <= hold && n.t > hold - 8 * T && s.players[n.o]?.team === s.winner), gods = this.notes.filter((n) => n.k === 'god' && n.n > 0 && s.players[n.o]?.team === s.winner), who = w.o === this.me ? 'you' : 'they';
    let turn = ''; if (long && hold > this.from + 10 * T) turn = took && took.n >= 0 ? `The turning point came at ${minutes(hold)}, when ${took.o === this.me ? 'you' : s.players[took.o].name} took a Gate from ${took.n === this.me ? 'you' : s.players[took.n].name}. From then on ${who} never held fewer than ${s.need}.` : `From ${minutes(hold)} to the end ${who} never held fewer than ${s.need} Gates.`; else if (gods.length) turn = `A god woke at ${minutes(gods[gods.length - 1].t)} and brought ${gods[gods.length - 1].n} Doom.`; return { why, turn };
  }
}
