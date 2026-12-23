// Bots against bots. Run: npm run balance [duels each way per pair] [four-player matches] [part/parts]
// "part/parts" plays only that share of the matches, so several copies can run side by side.
import { Sim, T } from '../src/sim/sim';
import { MAPS } from '../src/sim/map';
import { FACTION_IDS, type Faction } from '../src/sim/data';
declare const process: { argv: string[] };
const N = Number(process.argv[2] ?? 3), M = Number(process.argv[3] ?? 8), [part, parts] = (process.argv[4] ?? '0/1').split('/').map(Number); let n = 0;
const play = (map: 'harbour' | 'coast', fs: Faction[], seed: number) => { if (n++ % parts !== part) return; const s = new Sim(MAPS[map](), fs.map((f, i) => ({ f, team: i, bot: 'normal' })), seed); let gods = 0; const woke: string[] = []; while (s.winner < 0 && s.tick < 40 * 60 * T) { s.step(); for (const e of s.ev) if (e.k === 'god') { gods++; woke.push(`${fs[e.o!]} ${(s.tick / 60 / T).toFixed(1)}`); } s.ev = []; } console.log(JSON.stringify({ map, fs, won: s.winner < 0 ? 'none' : fs[s.winner], mins: +(s.tick / 60 / T).toFixed(1), gods, woke, signs: s.players.map((p, i) => s.signSum(i)), doom: s.players.map((p) => Math.round(p.doom)), books: s.players.map((p) => p.books.length), lost: s.players.map((p) => p.n.lost) })); };
for (const a of FACTION_IDS) for (const b of FACTION_IDS) if (a < b) for (let k = 0; k < N * 2; k++) play('harbour', k % 2 ? [b, a] : [a, b], 11 + k * 7);
for (let k = 0; k < M; k++) play('coast', FACTION_IDS.map((_, i) => FACTION_IDS[(i * (k % 8 < 4 ? 1 : 3) + k) % 4]), 5 + k);
