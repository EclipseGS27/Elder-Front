// Bots against bots, every faction pair from both seats. Run: npm run balance
import { Sim } from '../src/sim/sim';
import { MAPS } from '../src/sim/map';
import { FACTION_IDS, type Faction } from '../src/sim/data';
declare const process: { argv: string[] };
const N = Number(process.argv[2] ?? 3), win: Record<string, number> = {}, pair: Record<string, string> = {}; let mins = 0, games = 0, gods = 0, stall = 0;
for (const a of FACTION_IDS) for (const b of FACTION_IDS) if (a < b) { let w = 0; for (let k = 0; k < N * 2; k++) { const fs: Faction[] = k % 2 ? [b, a] : [a, b], s = new Sim(MAPS.harbour(), fs.map((f, i) => ({ f, team: i, bot: 'normal' })), 11 + k * 7); while (s.winner < 0 && s.tick < 40 * 1200) { s.step(); for (const e of s.ev) if (e.k === 'god') gods++; s.ev = []; } games++; mins += s.tick / 1200; if (s.winner < 0) stall++; else { const f = fs[s.winner]; win[f] = (win[f] ?? 0) + 1; if (f === a) w++; } } pair[`${a} v ${b}`] = `${w}-${N * 2 - w}`; }
console.log(pair, win, 'average minutes', (mins / games).toFixed(1), 'gods', gods, 'unfinished', stall);
const ffa: Record<string, number> = {}; for (let k = 0; k < 8; k++) { const fs = FACTION_IDS.map((_, i) => FACTION_IDS[(i + k) % 4]), s = new Sim(MAPS.coast(), fs.map((f, i) => ({ f, team: i, bot: 'normal' })), 5 + k); while (s.winner < 0 && s.tick < 40 * 1200) { s.step(); s.ev = []; } const f = s.winner < 0 ? 'none' : fs[s.winner]; ffa[f] = (ffa[f] ?? 0) + 1; } console.log('free-for-all', ffa);
