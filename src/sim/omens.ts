// The free map powers, and the zones some of them leave behind.
import { OMENS, UNITS } from './data';
import { T, dist, type Sim } from './sim';
export interface Zone { k: 'flood' | 'dark' | 'wind' | 'moon' | 'act' | 'rain'; x: number; y: number; r: number; o: number; until: number }
export function castOmen(s: Sim, o: number, i: number, x: number, y: number): boolean {
  const f = s.players[o].f, r = OMENS[f][i].r, t = s.tick, zone = (k: Zone['k'], sec: number) => { s.zones.push({ k, x, y, r, o, until: t + sec * T }); return true; }, foes = () => s.foes(o, x, y, r);
  switch (f + i) {
    case 'GC0': return zone('flood', 30);
    case 'GC1': for (const u of foes()) if (!UNITS[u.t].god) u.sleep = t + 10 * T; return true;
    case 'GC2': { const { w, h } = s.map; for (let b = Math.floor(y - 8); b < y + 8; b++) for (let a = Math.floor(x - 8); a < x + 8; a++) if (a > 2 && b > 2 && a < w - 2 && b < h - 2 && (a - x) ** 2 + (b - y) ** 2 < 64 && s.land[b * w + a] === 1) s.land[b * w + a] = 0; s.paths.changed(); s.ground(x, y, r, o, 'isle'); for (const u of foes()) { s.damage(u, 80, null, o); u.stun = t + T; } return true; }
    case 'CC0': return zone('dark', 20);
    case 'CC1': { const f = foes().filter((u) => !UNITS[u.t].god && !u.copy).sort((a, b) => UNITS[b.t].sup - UNITS[a.t].sup || a.id - b.id).slice(0, 5); for (const u of f) { const c = s.addUnit(u.t, o, u.x + 1, u.y + 1); c.copy = t + 30 * T; c.ord = { k: 'amove', x, y }; s.ev.push({ k: 'rise', id: c.id, x: c.x, y: c.y, o }); } return f.length > 0; }
    case 'CC2': return zone('wind', 8);
    case 'BG0': for (const u of s.near(x, y, r, (u) => u.o === o)) { u.hp = Math.min(u.max, u.hp + u.max * .5); u.haste = t + 8 * T; } return zone('rain', 3);
    case 'BG1': for (const u of foes()) if (!UNITS[u.t].fly && !UNITS[u.t].god) u.root = t + 6 * T; return true;
    case 'BG2': if (s.shut(x, y)) return false; for (let k = 0; k < 7; k++) { const u = s.addUnit(k ? 'Ghoul' : 'DarkYoung', o, x + (k % 3 - 1) * 2, y + ((k / 3 | 0) - 1) * 2); u.brood = 1; u.ord = { k: 'amove', x, y }; s.ev.push({ k: 'rise', id: u.id, x: u.x, y: u.y, o }); } return true;
    case 'YS0': return zone('moon', 20);
    case 'YS1': for (const u of foes()) if (!UNITS[u.t].god) { u.mad = t + 4 * T; u.tgt = 0; } return true;
    case 'YS2': return zone('act', 20);
  } return false;
}
export function tickZones(s: Sim) {
  for (const z of s.zones) if (z.k === 'wind' && s.tick % 10 === 0) { for (const u of s.near(z.x, z.y, z.r, (u) => !s.ally(u.o, z.o))) s.damage(u, 28, null, z.o); for (const b of [...s.builds, ...s.gates]) if (b.o >= 0 && !s.ally(b.o, z.o) && dist(b, z) < z.r) s.damage(b, 32, null, z.o); }
  if (s.zones.some((z) => z.until <= s.tick)) s.zones = s.zones.filter((z) => z.until > s.tick);
}
