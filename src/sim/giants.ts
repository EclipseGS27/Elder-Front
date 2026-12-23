// Great Old servants, dread, gods woken too early, Gate posts, and whatever has been set in motion but has not landed yet.
import { BUILDS, GIANT, GOD, OMENS, RULES, UNITS } from './data';
import { T, dist, type Build, type Gate, type Sim, type Unit } from './sim';
import { castOmen } from './omens';
import { strength } from './ways';
import { omened } from './lore';

/** Something that will happen at a set time: a great Omen, the Haunter's passage, or Cthulhu coming back. */
export interface Later { k: 'omen' | 'dark' | 'reform'; at: number; o: number; x: number; y: number; i?: number; ids?: number[]; r?: number }
export function everyLater(s: Sim) {
  const due = s.later.filter((l) => l.at <= s.tick); if (!due.length) return; s.later = s.later.filter((l) => l.at > s.tick); for (const l of due) { const p = s.players[l.o]; if (!p.alive) continue;
    if (l.k === 'omen') cast(s, l.o, l.i!, l.x, l.y);
    else if (l.k === 'reform') { const h = s.builds.find((b) => b.o === l.o && b.k === 'heart' && b.done >= 1); if (h && !s.units.some((u) => u.o === l.o && UNITS[u.t].god && !u.copy)) arise(s, l.o, h.x, h.y + BUILDS.heart.size / 2 + 3, .5); }
    else { const us = l.ids!.map((i) => s.ents.get(i)).filter((u): u is Unit => u?.e === 'u' && u.hp > 0 && !u.away), lead = us[0]; if (!lead || lead.stun > s.tick || lead.sleep > s.tick) continue; us.forEach((u, n) => { const a = n ? RING[(n - 1) % 8] : [0, 0], x = l.x + a[0] * 3.2, y = l.y + a[1] * 3.2; s.release(u); u.x = s.shut(x, y) ? l.x : x; u.y = s.shut(x, y) ? l.y : y; u.q = []; s.give(u, { k: 'idle' }); }); s.ev.push({ k: 'blink', id: lead.id, x: lead.x, y: lead.y, x2: l.x, y2: l.y, o: l.o }); }
  }
}
const RING = [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]];
export function cast(s: Sim, o: number, i: number, x: number, y: number): boolean { if (!castOmen(s, o, i, x, y)) return false; omened(s, o, i, x, y, s.omenR(o, i)); s.ev.push({ k: 'omen', x, y, o, n: i, t: OMENS[s.players[o].f][i].name }); return true; }

// ------------------------------------------------------------------ gods
/** The health a god should have now: less while it is still half asleep, and for Nyarlathotep more with every Spellbook. */
export const fullHp = (s: Sim, u: Unit) => UNITS[u.t].hp * (u.t === 'Nyarlathotep' ? strength(s, u) : 1) * (1 - u.doze);
/** A god stands up. doze: how much of it is still asleep, 0 to 1. */
export function arise(s: Sim, o: number, x: number, y: number, doze = 0) { const p = s.players[o], g = s.addUnit(GOD[p.f], o, x, y); p.woke = true; g.doze = doze; g.max = g.hp = fullHp(s, g); p.felt = p.doom + s.signSum(o); if (!doze) s.sign(o); s.count(); s.ev.push({ k: 'god', id: g.id, x: g.x, y: g.y, o, t: g.t, n: doze }); return g; }
export function whyWake(s: Sim, o: number): string { const b = s.builds.find((b) => b.o === o && b.ritual > 0); if (!b) return 'No Awakening is under way'; return b.ritual / s.riteTicks(o) < RULES.early ? 'Not before half time' : ''; }
export function wakeEarly(s: Sim, o: number) { if (whyWake(s, o)) return; const b = s.builds.find((b) => b.o === o && b.ritual > 0)!, k = Math.min(1, b.ritual / s.riteTicks(o)); b.ritual = 0; arise(s, o, b.x, b.y + BUILDS[b.k].size / 2 + 3, 1 - k); }
/** The chance that a drowsy god falls asleep at the next turn of the clock. */
export const risk = (u: Unit) => u.doze * RULES.dozeRisk;

// ------------------------------------------------------------------ Gate posts
export function whyPost(s: Sim, o: number, g: Gate): string { if (g.o !== o || g.done < 1) return 'Hold the Gate first'; if (g.postUp) return 'Already being built'; if (g.post >= 2) return 'As strong as it gets'; return s.players[o].power < RULES.postCost[g.post] ? 'Not enough Power' : ''; }
/** The Gate post a creature is standing at. */
export const postAt = (s: Sim, o: number, x: number, y: number) => s.gates.find((g) => g.post > 0 && g.done >= 1 && g.o >= 0 && s.ally(g.o, o) && dist(g, { x, y }) < RULES.postR + 1.8);
export const setPost = (g: Gate, n: number) => { const k = g.hp / g.max; g.post = n; g.max = RULES.gateHp * RULES.postHp[n]; g.hp = g.max * Math.max(0, Math.min(1, k)); };

// ------------------------------------------------------------------ dread
/** Can this one lose its nerve at all? */
export const brave = (u: Unit) => { const d = UNITS[u.t]; return !!d.god || !!d.giant || !!d.worker || !!d.meek || u.o < 0 || u.copy > 0 || u.t === 'Undead' || u.t === 'HighPriest' || u.t === 'KingInYellow'; };
/** Deaths frighten whoever stood close by on the same side. */
export function mourn(s: Sim, u: Unit) { if (u.o < 0 || UNITS[u.t].meek) return; const n = RULES.dreadDeath * Math.max(1, Math.min(4, UNITS[u.t].sup / 2)); for (const v of s.near(u.x, u.y, 9, (v) => s.ally(v.o, u.o) && !brave(v))) v.dread += n * (UNITS[v.t].sup >= 4 ? .5 : 1); }
function nerve(s: Sim) {
  const big = s.units.filter((u) => u.hp > 0 && !u.away && !u.copy && (UNITS[u.t].god || UNITS[u.t].giant)), priests = s.units.filter((u) => u.t === 'HighPriest' && u.hp > 0 && u.o >= 0);
  for (const u of [...s.units]) {
    if (u.hp <= 0 || u.away) continue; if (brave(u)) { u.dread = 0; u.broke = 0; continue; } let up = 0, own = 0;
    for (const g of big) { const d = dist(g, u) - UNITS[g.t].r; if (d > RULES.dreadR) continue; if (s.ally(g.o, u.o)) own = 1; else up = Math.max(up, (UNITS[g.t].god ? RULES.dreadGod * (1 - g.doze) : RULES.dreadGiant) * (d < 7 ? 1.25 : 1)); }
    if (UNITS[u.t].sup >= 4) up *= .6; if (own) up *= .5; const priest = priests.some((p) => s.ally(p.o, u.o) && dist(p, u) < 13);
    u.dread = Math.max(0, Math.min(100, u.dread + up - (up ? 0 : RULES.dreadFade * (own ? 2 : 1)) - (priest ? RULES.dreadPriest : 0)));
    if (!u.broke && u.dread >= 100) { const h = s.units.find((k) => k.t === 'Hastur' && k.hp > 0 && !k.copy && !s.ally(k.o, u.o) && s.knows(k.o, 'ySign') && dist(k, u) < 16); u.broke = 1; s.ev.push({ k: 'broke', id: u.id, x: u.x, y: u.y, o: u.o }); if (h && UNITS[u.t].small) { s.convert(u, h.o); u.dread = 0; u.broke = 0; } } else if (u.broke && u.dread < RULES.calm) { u.broke = 0; s.ev.push({ k: 'calm', id: u.id, x: u.x, y: u.y, o: u.o }); }
  }
}
export function whySteady(s: Sim, u: Unit): string { if (u.t !== 'HighPriest' || u.ord.k === 'flee') return 'Only a High Priest can do that'; if (u.vow > s.tick) return `Ready in ${Math.ceil((u.vow - s.tick) / T)} s`; return s.near(u.x, u.y, 10, (v) => v.o === u.o && v.t === 'Acolyte').length ? '' : 'Needs one of your Acolytes close by'; }
/** Kills an Acolyte so that everyone near takes heart and strikes faster. */
export function steady(s: Sim, u: Unit): boolean { if (whySteady(s, u)) return false; const a = s.near(u.x, u.y, 10, (v) => v.o === u.o && v.t === 'Acolyte').sort((x, y) => dist(x, u) - dist(y, u) || x.id - y.id)[0]; s.kill(a, -1, null, true); u.vow = s.tick + 20 * T; if (s.players[u.o].f === 'BG') s.players[u.o].n.gave++; for (const v of s.near(u.x, u.y, 13, (v) => v.o === u.o && !UNITS[v.t].worker)) { v.dread = 0; v.broke = 0; v.zeal = s.tick + RULES.steadyFor * T; } s.ev.push({ k: 'steady', id: u.id, id2: a.id, x: u.x, y: u.y, x2: a.x, y2: a.y, o: u.o }); return true; }

// ------------------------------------------------------------------ once a second, and every step
export function everyGiant(s: Sim) {
  nerve(s); const t = s.tick;
  for (const u of [...s.units]) { if (u.hp <= 0 || u.away) continue;
    if (UNITS[u.t].god && !u.copy && u.o >= 0) {
      const p = s.players[u.o], now = p.doom + s.signSum(u.o); if (u.doze > 0) { if (now > p.felt) { u.doze = Math.max(0, u.doze - (now - p.felt) * RULES.dozeDoom); if (!u.doze) { s.sign(u.o); s.ev.push({ k: 'awake', id: u.id, x: u.x, y: u.y, o: u.o, t: u.t }); } } p.felt = p.doom + s.signSum(u.o); u.drowse++; if (u.doze && u.drowse % RULES.dozeEvery === 0 && s.rnd() < risk(u)) { s.release(u); s.ents.delete(u.id); u.hp = 0; p.gods++; s.count(); s.ev.push({ k: 'slumber', id: u.id, x: u.x, y: u.y, o: u.o, t: u.t }); continue; } }
      const max = fullHp(s, u); if (Math.abs(max - u.max) > .01) { u.hp *= max / u.max; u.max = max; }
    }
    if (u.t === 'GnophKeh' && !u.copy) { u.age++; const size = Math.min(1.45, .82 + u.age / 400); if (size > u.size) { const k = (size / u.size) ** 2; u.size = size; u.max *= k; u.hp *= k; } const i = s.corpses.findIndex((c) => dist(c, u) < 5); if (i >= 0) { s.corpses.splice(i, 1); u.age += 12; u.hp = Math.min(u.max, u.hp + u.max * .04); } }
    if (u.t === 'Dweller' && u.age < 10) { const i = s.corpses.findIndex((c) => dist(c, u) < 9); if (i >= 0) { const c = s.corpses[i]; s.corpses.splice(i, 1); u.age++; u.hp = Math.min(u.max, u.hp + u.max * .05); s.ev.push({ k: 'art', t: 'swallow', o: u.o, x: c.x, y: c.y, x2: u.x, y2: u.y }); } }
    const post = u.o >= 0 && u.hp < u.max && s.players[u.o].f !== 'YS' ? postAt(s, u.o, u.x, u.y) : null; if (post) u.hp = Math.min(u.max, u.hp + u.max * RULES.postHeal[post.post] * (u.hurt > t - 5 * T ? .3 : 1));
    if (u.crumble && u.o >= 0 && postAt(s, u.o, u.x, u.y)) u.crumble = t + RULES.crumble * T;
  }
  for (const g of s.gates) if (g.post && g.o >= 0 && s.players[g.o].f === 'YS' && (t / T + g.id) % 3 === 0) { const i = s.corpses.findIndex((c) => dist(c, g) < RULES.postR); if (i >= 0) { const c = s.corpses[i]; if (s.raise(g.o, c.x, c.y, c.t)) s.corpses.splice(i, 1); } }
}
export function stepGiant(s: Sim) {
  everyLater(s); for (const g of s.gates) if (g.postUp && g.postUp <= s.tick) { g.postUp = 0; setPost(g, g.post + 1); s.ev.push({ k: 'post', id: g.id, x: g.x, y: g.y, o: g.o, n: g.post }); }
  for (const u of s.units) { if (u.hp <= 0 || u.copy) continue;
    if (u.t === 'Dagon') { let z = s.zones.find((z) => z.on === u.id); if (!z) s.zones.push((z = { k: 'flood', x: u.x, y: u.y, r: 9, o: u.o, until: 0, on: u.id })); z.x = u.x; z.y = u.y; z.until = s.tick + 4; }
    if (u.t === 'GnophKeh' && s.tick % 8 === u.id % 8 && (Math.abs(u.vx) + Math.abs(u.vy) > .03 || u.ord.k === 'charge')) for (const v of s.near(u.x, u.y, UNITS.GnophKeh.r * u.size + .6, (v) => !s.ally(v.o, u.o) && !!UNITS[v.t].small && !UNITS[v.t].fly && v.hop <= s.tick)) { const d = dist(u, v) || 1; s.hurl(v, v.x + (v.x - u.x) / d * 2.5, v.y + (v.y - u.y) / d * 2.5, 6); s.damage(v, u.ord.k === 'charge' ? 110 : 45, u, u.o); }
  }
}
/** Night walks with the Haunter: is this enemy building in it? */
export const smothered = (s: Sim, b: Build) => s.units.some((u) => u.t === 'Haunter' && u.hp > 0 && !s.ally(u.o, b.o) && !u.copy && dist(u, b) < 12);
export const hasGiant = (s: Sim, o: number) => { const t = GIANT[s.players[o].f]; return s.units.some((u) => u.o === o && u.t === t && !u.copy) || s.circles.some((c) => c.o === o && c.t === t) || s.players[o].deep.some((d) => d.t === t); };
