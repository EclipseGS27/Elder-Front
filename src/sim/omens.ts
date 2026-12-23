// The free map powers, and the zones some of them leave behind.
import { OMENS, UNITS } from './data';
import { omenLevel, shallows } from './ways';
import { T, dist, type Sim } from './sim';
export interface Zone { k: 'flood' | 'dark' | 'wind' | 'moon' | 'act' | 'rain' | 'slime'; /** Follows this creature. */ on?: number; x: number; y: number; r: number; o: number; until: number }
export function castOmen(s: Sim, o: number, i: number, x: number, y: number): boolean {
  const f = s.players[o].f, lv = Math.max(1, omenLevel(s, o, i)) - 1, r = OMENS[f][i].r[lv], n = OMENS[f][i].n[lv], t = s.tick, zone = (k: Zone['k'], sec: number) => { s.zones.push({ k, x, y, r, o, until: t + sec * T }); return true; }, foes = () => s.foes(o, x, y, r);
  switch (f + i) {
    case 'GC0': return zone('flood', n);
    case 'GC1': for (const u of foes()) if (!UNITS[u.t].god) u.sleep = t + n * T; return true;
    case 'GC2': { const { w, h } = s.map; for (let b = Math.floor(y - r * .6); b < y + r * .6; b++) for (let a = Math.floor(x - r * .6); a < x + r * .6; a++) if (a > 2 && b > 2 && a < w - 2 && b < h - 2 && (a - x) ** 2 + (b - y) ** 2 < r * r * .36 && s.land[b * w + a] === 1) s.land[b * w + a] = 0; s.paths.changed(); s.shore = shallows(w, h, s.land); s.ground(x, y, r, o, 'isle'); for (const u of foes()) { s.damage(u, n, null, o); u.stun = t + T; } return true; }
    case 'CC0': return zone('dark', n);
    case 'CC1': { const f = foes().filter((u) => !UNITS[u.t].god && !UNITS[u.t].meek && !u.copy).sort((a, b) => UNITS[b.t].sup - UNITS[a.t].sup || a.id - b.id).slice(0, n); for (const u of f) { const c = s.addUnit(u.t, o, u.x + 1, u.y + 1); c.copy = t + 30 * T; c.ord = { k: 'amove', x, y }; s.ev.push({ k: 'rise', id: c.id, x: c.x, y: c.y, o }); } return f.length > 0; }
    case 'CC2': return zone('wind', n);
    case 'BG0': for (const u of s.near(x, y, r, (u) => u.o === o)) { u.hp = Math.min(u.max, u.hp + u.max * n / 100); u.haste = t + 8 * T; } return zone('rain', 3);
    case 'BG1': for (const u of foes()) if (!UNITS[u.t].fly && !UNITS[u.t].god) u.root = t + n * T; return true;
    case 'BG2': if (s.shut(x, y)) return false; for (let k = 0; k < n; k++) { const u = s.addUnit(k < lv ? 'DarkYoung' : 'Ghoul', o, x + (k % 3 - 1) * 2, y + ((k / 3 | 0) - 1) * 2); u.brood = 1; u.ord = { k: 'amove', x, y }; s.ev.push({ k: 'rise', id: u.id, x: u.x, y: u.y, o }); } return true;
    case 'YS0': return zone('moon', n);
    case 'YS1': for (const u of foes()) if (!UNITS[u.t].god) { u.mad = t + n * T; u.tgt = 0; } return true;
    case 'YS2': return zone('act', n);
  } return false;
}
export function tickZones(s: Sim) {
  for (const z of s.zones) if (z.k === 'slime' && s.tick % 10 === 0) { for (const u of s.near(z.x, z.y, z.r, (u) => !s.ally(u.o, z.o) && !UNITS[u.t].fly)) s.damage(u, 7, null, z.o); }
  for (const z of s.zones) if (z.k === 'wind' && s.knows(z.o, 'cWind')) { const v = s.foes(z.o, z.x, z.y, 45, (u) => !UNITS[u.t].meek).sort((a, b) => dist(a, z) - dist(b, z) || a.id - b.id)[0], d = v ? dist(v, z) : 0; if (v && d > 1) { z.x += (v.x - z.x) / d * 4 / T; z.y += (v.y - z.y) / d * 4 / T; } }
  for (const z of s.zones) if (z.k === 'wind' && s.tick % 10 === 0) { for (const u of s.near(z.x, z.y, z.r, (u) => !s.ally(u.o, z.o))) s.damage(u, 28, null, z.o); for (const b of [...s.builds, ...s.gates]) if (b.o >= 0 && !s.ally(b.o, z.o) && dist(b, z) < z.r) s.damage(b, 32, null, z.o); }
  if (s.zones.some((z) => z.until <= s.tick)) s.zones = s.zones.filter((z) => z.until > s.tick);
}
