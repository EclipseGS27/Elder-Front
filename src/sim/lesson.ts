// Learn to play: one short, staged match on Drowned Harbour. Real orders and real creatures; only what the rival does is scripted.
// Each step waits for something to be true in the match, never for a click. It runs in solo play only and leaves nothing behind.
import { RULES, UNITS, type UnitType } from './data';
import { MAPS } from './map';
import { nextCost } from './lore';
import { Sim, T, dist, type Unit } from './sim';

/** What only the screen knows. */
export interface Eyes { moved: boolean; picked: Unit[] }
export interface Step { title: string; text: string; spot: { x: number; y: number } | null }
export const STEPS = ['Find your cult', 'Claim a Gate', 'Raise the brood', 'Win a fight', 'Choose a secret', 'Save the army', 'Break the lead', 'Wake the god'];
export class Lesson {
  at = 0; done = false; /** When this step began, and helpers it may need. */ private since = 0; private foes: number[] = []; private mark = 0; private flag = false; note = '';
  readonly s: Sim;
  constructor(seed = 7) {
    const s = (this.s = new Sim(MAPS.harbour(), [{ f: 'BG', team: 0, help: true }, { f: 'GC', team: 1 }], seed)); s.riteK = .28; const h = this.heart(); for (const [dx, dy] of [[-10, 2], [10, 2], [0, 11], [-10, -8], [11, -8], [0, -12]]) { const [x, y] = s.snap('shrine', h.x + dx, h.y + dy); if (s.fits(0, 'shrine', x, y)) { s.addBuild('shrine', 0, x, y, 1); break; } } s.look();
  }
  private heart() { return this.s.builds.find((b) => b.o === 0 && b.k === 'heart') ?? this.s.gates[0]; }
  private army() { return this.s.units.filter((u) => u.o === 0 && u.hp > 0 && !UNITS[u.t].worker && !UNITS[u.t].meek); }
  private cult() { return this.s.units.filter((u) => u.o === 0 && u.hp > 0 && u.t === 'Acolyte'); }
  private alive() { return this.foes.map((i) => this.s.ents.get(i)).filter((u): u is Unit => u?.e === 'u' && u.hp > 0); }
  private open(x: number, y: number): [number, number] { const s = this.s, h = this.heart(); for (let r = 0; r < 14; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (!s.shut(x + i, y + j) && s.landAt(x + i, y + j) === 0 && s.paths.joined(h.x, h.y + 6, x + i, y + j)) return [x + i, y + j]; return [x, y]; }
  private bring(t: UnitType, n: number, o: number, x: number, y: number) { const out: Unit[] = []; for (let i = 0; i < n; i++) { const [a, b] = this.open(x + (i % 3 - 1) * 2.2, y + (((i / 3) | 0) - 1) * 2.2), u = this.s.addUnit(t, o, a, b); out.push(u); this.s.ev.push({ k: 'rise', id: u.id, x: a, y: b, o }); } return out; }
  /** Nobody gets stuck: what a step needs is given again if it is gone. */
  private keep(power: number, cult: number, army: number) {
    const s = this.s, p = s.players[0], h = this.heart(); p.homeless = 0; s.players[1].homeless = 0; s.players[1].doom = Math.min(s.players[1].doom, 60); p.doom = Math.min(p.doom, 100); if (p.power < power) p.power = power; const c = this.cult().length; if (c < cult) { this.bring('Acolyte', cult - c, 0, h.x, h.y + 8); this.note = 'New Acolytes have come to help you.'; } const a = this.army().length; if (a < army) { this.bring('Ghoul', army - a, 0, h.x + 6, h.y - 7); this.note = 'Fresh Ghouls have joined you.'; }
  }
  private go(n: number) { this.at = n; this.since = this.s.tick; this.flag = false; this.foes = []; this.mark = 0; if (n >= STEPS.length) this.done = true; }
  private wild() { return this.s.gates.filter((g) => g.o < 0).sort((a, b) => dist(a, this.heart()) - dist(b, this.heart()) || a.id - b.id)[0]; }
  /** Call once for each step of the match, after it. Returns true when a new part begins. */
  tick(eyes: Eyes): boolean {
    const s = this.s, p = s.players[0], was = this.at, first = s.tick - this.since <= 1, sec = (s.tick - this.since) / T; if (this.done) return false;
    if (this.at === 0) { this.keep(300, 6, 0); if (eyes.moved && eyes.picked.some((u) => u.o === 0 && u.t === 'Acolyte')) this.go(1); }
    else if (this.at === 1) { this.keep(RULES.gateCost, 4, 0); if (s.holds(0) >= 2) this.go(2); }
    else if (this.at === 2) { this.keep(160, 4, 0); if (s.owns(0, 'den') && this.army().filter((u) => u.t === 'Ghoul').length >= 5) this.go(3); }
    else if (this.at === 3) {
      if (first || !this.foes.length) { const [x, y] = this.open(60, 49); this.foes = this.bring('DeepOne', 2, 1, x, y).map((u) => u.id); for (const u of this.alive()) { u.max = u.hp = 110; u.ord = { k: 'idle', x: u.x, y: u.y }; } s.look(); } this.keep(60, 4, 4); this.leash(60, 49, 16); if (!this.alive().length) this.go(4);
    } else if (this.at === 4) { this.keep(60, 4, 3); if (!this.flag) { this.flag = true; this.mark = p.arts.length; if (!p.offer.length) p.lore = Math.max(p.lore, nextCost(s, 0)); } if (p.arts.length > this.mark) this.go(5); }
    else if (this.at === 5) {
      this.keep(60, 4, 4); if (!this.foes.length) { const [x, y] = this.open(76, 30); this.foes = [...this.bring('Shoggoth', 2, 1, x, y), ...this.bring('DeepOne', 3, 1, x + 3, y + 3)].map((u) => u.id); } const a = this.army(), run = a.some((u) => u.ord.k === 'flee'); if (run && !this.flag) { this.flag = true; this.mark = s.tick; }
      const lead = a.slice().sort((q, r) => dist(q, this.heart()) - dist(r, this.heart()) || q.id - r.id).pop(); if (!this.flag && lead && sec > 9 && s.tick % 40 === 0) for (const u of this.alive()) if (!u.tgt) u.ord = { k: 'amove', x: lead.x, y: lead.y };
      if ((this.flag && !run && s.tick > this.mark + 2 * T) || !this.alive().length || (this.flag && s.tick > this.mark + 25 * T)) { for (const u of this.alive()) { s.ents.delete(u.id); u.hp = 0; } this.go(6); }
    } else if (this.at === 6) {
      if (!this.flag) { this.flag = true; for (const i of [3, 4, 5, 6]) { const g = s.gates[i]; if (g.o !== 1) { if (g.o >= 0) s.seize(g, 1); else s['winGate'](g, 1); } } const c = s.gates[6]; this.foes = this.bring('DeepOne', 2, 1, ...this.open(c.x + 5, c.y - 4)).map((u) => u.id); for (const u of this.alive()) { u.max = u.hp = 120; u.ord = { k: 'idle', x: u.x, y: u.y }; } s.players[1].doom = 40; for (const g of s.gates) if (g.o === 1) g.known |= s.bit(0); }
      this.keep(160, 4, 8); if (s.holds(1) < s.need) this.go(7);
    } else if (this.at === 7) {
      if (!this.flag) { this.flag = true; for (const id of ['Necrophagy', 'ThousandYoung', 'bBrood', 'bHold', 'bThorn', 'bBramble']) if (p.arts.length < RULES.ritualAt && !p.arts.includes(id)) p.arts.push(id); p.offer = []; const h = this.heart(); if (!s.owns(0, 'altar')) { let best: [number, number] | null = null, bd = 1e9; for (let y = -26; y <= 26; y += 2) for (let x = -26; x <= 26; x += 2) { const [a, b] = s.snap('altar', h.x + x, h.y + y), d = Math.abs(x) + Math.abs(y); if (d < bd && s.fits(0, 'altar', a, b)) { bd = d; best = [a, b]; } } const [a, b] = best ?? s.snap('altar', h.x + 14, h.y); s.addBuild('altar', 0, a, b, 1); } p.power = Math.max(p.power, s.ritualCost(0) + 40); }
      const rite = s.builds.some((b) => b.o === 0 && b.ritual > 0), god = s.units.find((u) => u.o === 0 && UNITS[u.t].god && !u.copy); this.keep(rite || god ? 60 : s.ritualCost(0) + 20, 6, 3); if (god) { this.mark ||= s.tick; if (s.tick > this.mark + 25 * T || (s.tick > this.mark + 4 * T && god.ord.k !== 'idle' && god.ord.x !== undefined && dist(god, { x: god.ord.x, y: god.ord.y! }) > 3)) this.go(8); }
    }
    return this.at !== was;
  }
  /** Guards who wander off come back, so the fight stays where the arrow points. */
  private leash(x: number, y: number, r: number) { for (const u of this.alive()) if (dist(u, { x, y }) > r) { u.tgt = 0; u.ord = { k: 'move', x, y }; } else if (u.ord.k === 'move' && dist(u, { x, y }) < 3) u.ord = { k: 'idle', x: u.x, y: u.y }; }
  /** What the line at the top says now, and where the arrow points. */
  say(): Step {
    const s = this.s, a = this.army(), g = this.wild(), foe = this.alive()[0], at = (x: number, y: number) => ({ x, y }), ghouls = a.filter((u) => u.t === 'Ghoul').length, claims = s.units.some((u) => u.o === 0 && u.ord.k === 'claim'), opening = s.gates.find((g) => g.o === 0 && g.done > 0 && g.done < 1), title = STEPS[Math.min(this.at, STEPS.length - 1)]; let text = '', spot: Step['spot'] = null;
    switch (this.at) {
      case 0: text = 'Move the view with W A S D or by pushing the mouse to an edge. Then hold the left button and drag a box round your Acolytes.'; spot = at(s.gates[0].x, s.gates[0].y); break;
      case 1: if (opening) text = `The Gate opens in ${Math.ceil((1 - opening.done) * RULES.gateTime)} seconds. Then Acolytes who chant there earn you Power.`; else if (claims) text = 'Good. They are on their way.'; else { text = 'Select two Acolytes and right-click the marked Gate. Gates give you Power, and holding most of them wins the match.'; if (g) spot = at(g.x, g.y); } if (opening) spot = at(opening.x, opening.y); break;
      case 2: text = !s.owns(0, 'den') ? (s.builds.some((b) => b.o === 0 && b.k === 'den') ? 'Your Den is rising. It will summon monsters.' : 'Click the glowing Den card, then click on your own dark ground to build it.') : `Click the glowing Ghoul card until you have 5 Ghouls. You have ${ghouls}.`; break;
      case 3: text = 'Select your Ghouls and right-click the marked place. They fight whatever they meet on the way.'; if (foe) spot = at(foe.x, foe.y); break;
      case 4: text = 'You learned something from the fight. Choose one secret below. Any of them is a good choice.'; break;
      case 5: text = this.flag ? 'They run to the nearest Gate and take no orders until they are there.' : 'Too many are coming. Select your army with 0 and press K to run home. Living creatures can fight again.'; if (foe && !this.flag) spot = at(foe.x, foe.y); break;
      case 6: { const c = s.gates[6]; text = this.alive().length ? 'Your rival holds 4 Gates and earns Doom. Press F, then click the marked Gate: your army clears the area.' : c.o === 1 && c.capBy !== 0 ? 'The guards are gone. Select an Acolyte and right-click the marked Gate to take it.' : 'Keep the Acolyte there. When the Gate changes hands, your rival stops earning Doom.'; spot = at(c.x, c.y); break; }
      case 7: { const b = s.builds.find((b) => b.o === 0 && b.k === 'altar'), god = s.units.find((u) => u.o === 0 && UNITS[u.t].god); text = god ? `${UNITS[god.t].name} walks. Select her and send her anywhere.` : b?.ritual ? `Four Acolytes chant at the Altar: ${Math.floor(b.ritual / s.riteTicks(0) * 100)}%. In a real match this takes ${RULES.riteTime} seconds, and everyone can see it.` : 'You were given five secrets, an Altar and the Power for this lesson. Press R to wake your god.'; if (god) spot = at(god.x, god.y); else if (b) spot = at(b.x, b.y); break; }
      default: text = 'You are ready.';
    }
    return { title, text, spot };
  }
  /** The card that should glow, as the hint line names it. */
  card(): string { return this.at === 2 ? (this.s.owns(0, 'den') ? 'unit:Ghoul' : this.s.builds.some((b) => b.o === 0 && b.k === 'den') ? '' : 'build:den') : ''; }
}
