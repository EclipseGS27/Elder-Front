// Secrets. Lore fills a bar; when it is full you are shown three secrets and keep one. That is the only way anybody grows wiser.
// This file holds the ones that open new moves; the plainer half is BOOKS in data.ts. Same promises as sim.ts: nothing browsers disagree about.
import { BOOKS, BUILDS, OMENS, OMEN_AT, RULES, UNITS, FACTION_IDS, buildName, type BuildKind, type Faction, type UnitType } from './data';
import { T, dist, type Build, type Ent, type Sim, type Unit } from './sim';

/** late: only shown to someone who already knows a few. omen: which Omen it changes. */
export interface Art { id: string; name: string; icon: string; about: string; late: boolean; omen?: number; /** What it helps, and what wears its mark. */ on: (UnitType | BuildKind | 'gate')[] }
const A = (branch: 'Flesh' | 'Stone' | 'Star', tier: 1 | 2 | 3 | 4, id: string, name: string, icon: string, on: Art['on'], about: string): Art => ({ id, name, icon, about, on, late: tier === 4, omen: branch === 'Star' && tier < 4 ? tier - 1 : undefined });
export const LORE: Record<Faction, Art[]> = {
  GC: [
    A('Flesh', 1, 'gLeap', 'Leap from the Surf', 'claw', ['DeepOne'], 'Deep Ones leap 8 metres onto whatever they attack and knock it senseless for a moment.'),
    A('Flesh', 2, 'gSplit', 'Split Flesh', 'Absorb', ['Shoggoth'], 'A dying Shoggoth comes apart into two smaller ones that keep fighting.'),
    A('Flesh', 3, 'gSlime', 'Acid Flesh', 'Regenerate', ['Shoggoth'], 'Shoggoths leave burning slime wherever they crawl.'),
    A('Flesh', 4, 'gDrown', 'The Drowned Rise', 'Submerge', ['DeepOne'], 'Whatever your creatures kill in water joins your reserve as a free Deep One.'),
    A('Stone', 1, 'gPush', 'Breaker Stones', 'wave', ['ward'], 'Ward stones hurl whoever they hit 5 metres back.'),
    A('Stone', 2, 'gDoors', 'Flooded Gates', 'gate', ['gate'], 'Your reserve can surface beside any of your Gates near water.'),
    A('Stone', 3, 'gBreak', 'Bursting Walls', 'sail', ['shrine', 'den', 'pit', 'reliquary'], 'A building of yours that falls bursts: the sea floods out for 20 seconds and stuns everyone close by.'),
    A('Stone', 4, 'gMaw', 'Maelstrom', 'vortex', ['signature'], 'Every 12 seconds each Tide Cave drags one small enemy nearby into the dark for good.'),
    A('Star', 1, 'gWalk', 'Sleepwalkers', 'Dreams', [], 'Enemies put to sleep by The Call get up and walk to your nearest Gate.'),
    A('Star', 2, 'gTide', 'Second Tide', 'moon', [], 'Storm Surge also brings high tide everywhere for 15 seconds.'),
    A('Star', 3, 'gCity', 'The City Walks', 'YhaNthlei', [], "Two Starspawn climb out with R'lyeh Rises and fight for you."),
    A('Star', 4, 'gReform', 'That Is Not Dead', 'awaken', ['Cthulhu'], 'The first time Cthulhu is killed he takes shape again at your Heart after 45 seconds, at half health.'),
  ],
  CC: [
    A('Flesh', 1, 'cDrop', 'Carried Off', 'Abduct', ['Nightgaunt'], 'Nightgaunts can also seize small fighters and drop them from the sky.'),
    A('Flesh', 2, 'cPull', 'Indrawn Breath', 'vortex', ['FlyingPolyp'], 'The blast of a Flying Polyp drags everyone it hits to the middle.'),
    A('Flesh', 3, 'cTwin', 'Living Gale', 'Invisibility', ['FlyingPolyp'], 'A Polyp that vanishes leaves a double behind, and enemies attack the double.'),
    A('Flesh', 4, 'cVeil', 'Never There', 'SeekAndDestroy', ['HuntingHorror'], 'A flyer that kills something disappears for 5 seconds, or until it strikes.'),
    A('Stone', 1, 'cEyes', 'Whispering Eyes', 'Madness', ['eye'], 'Every 10 seconds each Eye drives one enemy nearby mad.'),
    A('Stone', 2, 'cHide', 'Night Wards', 'moon', ['ward'], 'Whoever rests near one of your ward stones cannot be seen from afar.'),
    A('Stone', 3, 'cDoors', 'Doors in the Dark', 'TheyBreakThrough', ['signature'], 'Right-click a Black Obelisk with an army to walk out of your farthest other one.'),
    A('Stone', 4, 'cInside', 'Opened from Inside', 'gate', ['gate'], 'A cell that goes 40 seconds with no monster guarding its Gate hands that Gate to you.'),
    A('Star', 1, 'cDark', 'Cover of Night', 'Invisibility', [], 'Nobody sees your creatures inside your Lightless Hour.'),
    A('Star', 2, 'cBurst', 'Paper Faces', 'ThousandForms', [], 'Stolen Faces burst when they end and hurt every enemy around them.'),
    A('Star', 3, 'cWind', 'The Wind Hunts', 'wing', [], 'The Black Wind follows the nearest enemies instead of standing still.'),
    A('Star', 4, 'cMasks', 'A Thousand Masks', 'Emissary', ['Nyarlathotep'], 'Whenever Nyarlathotep appears somewhere else, a double stays behind and fights for 20 seconds.'),
  ],
  BG: [
    A('Flesh', 1, 'bBrood', 'Gluttons', 'Necrophagy', ['Ghoul'], 'A Ghoul that feasts on a corpse births another Ghoul.'),
    A('Flesh', 2, 'bHold', 'Strangling Roots', 'RedSign', ['DarkYoung'], 'Take Root also holds every enemy walker close by for 3 seconds.'),
    A('Flesh', 3, 'bMilk', 'Black Milk', 'heart', ['DarkYoung'], 'A rooted Dark Young heals all your creatures around it.'),
    A('Flesh', 4, 'bSpore', 'Spores', 'flower', ['Fungi'], 'An enemy that dies while slowed by Cold Ray bursts into two Ghouls.'),
    A('Stone', 1, 'bThorn', 'Thorn Stones', 'claw', ['ward'], 'Ward stones nail whoever they hit to the ground for a second.'),
    A('Stone', 2, 'bBramble', 'Bramble Gates', 'gate', ['gate'], 'Every 10 seconds your Gates hold every enemy walker near them for 2 seconds.'),
    A('Stone', 3, 'bFeed', 'Bone Meal', 'Cannibalism', ['den'], 'Dens eat the dead around them. Each corpse makes a Den 10 seconds older.'),
    A('Stone', 4, 'bForest', 'The Forest Walks', 'ThousandYoung', ['signature'], 'Each Birthing Tree gives birth to a free Dark Young every 75 seconds, up to 2 alive.'),
    A('Star', 1, 'bRain', 'Rain on Graves', 'BloodSacrifice', [], 'Fertile Rain raises a Ghoul from every corpse it falls on.'),
    A('Star', 2, 'bGrove', 'Sudden Grove', 'flower', [], 'Grasping Wood leaves your corruption there for good.'),
    A('Star', 3, 'bThrow', 'Hard Birth', 'pain', [], 'The Dark Birth hurls every enemy near it through the air.'),
    A('Star', 4, 'bReborn', 'Back to the Womb', 'MillionFavoredOnes', ['ShubNiggurath'], 'Whatever of yours dies near Shub-Niggurath is born again as a Ghoul.'),
  ],
  YS: [
    A('Flesh', 1, 'yClutch', 'Dead Hands', 'Zingaya', ['Undead'], 'A dying Undead holds its killer in place for 2 seconds.'),
    A('Flesh', 2, 'yStones', 'Falling Dead', 'pain', ['Byakhee'], 'Undead dropped by Byakhee land like stones and crush what is under them.'),
    A('Flesh', 3, 'yShriek', 'Shriek of Hali', 'Shriek', ['Byakhee'], 'Every blow of a Byakhee slows the enemies around it for 2 seconds.'),
    A('Flesh', 4, 'yWhole', 'Not Yet Dead', 'ScreamingDead', ['HighPriest'], 'A big corpse rises as what it was, and fights for you for 45 seconds.'),
    A('Stone', 1, 'yTomb', 'Tomb Stones', 'miss', ['ward'], 'Whoever a ward stone kills rises as your Undead.'),
    A('Stone', 2, 'yTread', 'Heavy Scenery', 'move', ['shrine', 'den', 'pit', 'reliquary'], 'Your walking buildings crush and throw aside whoever stands in their way.'),
    A('Stone', 3, 'yOvation', 'Standing Ovation', 'Passion', ['signature'], 'Every 20 seconds enemies near a Theatre fight each other for 3.'),
    A('Stone', 4, 'yCarcosa', 'Carcosa Comes', 'YS', [], 'Every 30 seconds an Undead climbs out of each place you have desecrated.'),
    A('Star', 1, 'yMoon', 'Bad Moon', 'moon', [], 'Enemies under your Strange Moon move a third slower.'),
    A('Star', 2, 'yCast', 'Cast of the Dead', 'Passion', [], 'Whoever dies in The Masque rises as your Undead.'),
    A('Star', 3, 'yEncore', 'Encore', 'ScreamingDead', [], 'Every death in The Last Act brings your Omens 4 seconds closer.'),
    A('Star', 4, 'ySign', 'Have You Seen It?', 'sign', ['Hastur'], 'A small enemy that dies near Hastur gets up as your Undead.'),
  ],
};
export const artOf = (id: string) => Object.values(LORE).flat().find((a) => a.id === id)!;
/** Every secret of a faction, both halves, as the cards the player is shown. */
export const CARDS = Object.fromEntries(FACTION_IDS.map((f) => [f, [...BOOKS[f].map((b): Art => ({ id: b.id, name: b.name, icon: b.id, about: `${b.gives}.`, late: false, on: b.on })), ...LORE[f]]])) as Record<Faction, Art[]>;
export const cardOf = (f: Faction, id: string) => CARDS[f].find((a) => a.id === id)!;
/** What a secret is for, in a word or two. */
export const helps = (f: Faction, a: Art) => (a.omen !== undefined ? `Omen: ${OMENS[f][a.omen].name}` : !a.on.length ? 'Everyone' : a.on.slice(0, 2).map((k) => (k === 'gate' ? 'Gates' : k in UNITS ? UNITS[k as UnitType].name : buildName(k as BuildKind, f))).join(', '));
/** How many secrets a player knows. */
export const wisdom = (s: Sim, o: number) => s.players[o].books.length + s.players[o].arts.length;
/** Lore the next secret takes. */
export const nextCost = (s: Sim, o: number) => RULES.loreFirst + RULES.loreMore * wisdom(s, o);
/** Would this secret do anything for the player today? */
function useful(s: Sim, o: number, a: Art): boolean { const n = wisdom(s, o); if (a.omen !== undefined) return n >= OMEN_AT[a.omen] && s.owns(o, 'reliquary'); return !a.on.length || a.on.some((k) => k === 'gate' || (k in UNITS ? s.owns(o, UNITS[k as UnitType].from) : s.owns(o, k as BuildKind) || (BUILDS[k as BuildKind].line === 'guard' && s.owns(o, 'shrine')))); }
/** Three secrets to choose from: ones that help now come first. */
function deal(s: Sim, o: number): string[] {
  const p = s.players[o], known = (id: string) => p.books.includes(id) || p.arts.includes(id), left = CARDS[p.f].filter((a) => !known(a.id) && (!a.late || wisdom(s, o) >= 4)), now = left.filter((a) => useful(s, o, a)), rest = left.filter((a) => !now.includes(a)), out: string[] = [];
  while (out.length < 3 && now.length + rest.length) { const from = now.length ? now : rest; out.push(from.splice(Math.floor(s.rnd() * from.length), 1)[0].id); } return out;
}
export function learn(s: Sim, o: number, id: string) { const p = s.players[o]; if (!p.offer.includes(id)) return; p.lore = Math.max(0, p.lore - nextCost(s, o)); p.offer = []; (BOOKS[p.f].some((b) => b.id === id) ? p.books : p.arts).push(id); s.ev.push({ k: 'lore', o, t: id }); }
/** Kills are worth less the more a player has already earned, so a leader cannot run away. */
export const fade = (s: Sim, o: number) => 1 + s.players[o].loreAll / RULES.loreFade;
export function gain(s: Sim, o: number, n: number) { const p = s.players[o]; p.lore += n; p.loreAll += n; }
const say = (s: Sim, t: string, o: number, x: number, y: number, x2?: number, y2?: number, id?: number) => s.ev.push({ k: 'art', t, o, x, y, x2, y2, id });

// ------------------------------------------------------------------ where the upgrades take hold
/** A creature's blow has landed. */
export function struck(s: Sim, u: Unit, t: Ent) {
  if (u.o < 0 || u.copy) return;
  if (u.t === 'FlyingPolyp' && s.knows(u.o, 'cPull')) { const l = s.foes(u.o, t.x, t.y, 3.5, (v) => !UNITS[v.t].fly && !UNITS[v.t].god && !UNITS[v.t].giant && v.id !== t.id); for (const v of l) s.hurl(v, t.x + (v.x - t.x) * .25, t.y + (v.y - t.y) * .25, 7, false); if (l.length) say(s, 'cPull', u.o, t.x, t.y); }
  if (u.t === 'Byakhee' && s.knows(u.o, 'yShriek')) for (const v of s.foes(u.o, t.x, t.y, 5)) { v.slow = Math.max(v.slow, s.tick + 2 * T); v.slowK = .6; }
}
/** A ward stone's shot has landed. */
export function warded(s: Sim, b: Build, t: Unit) {
  const big = UNITS[t.t].god || UNITS[t.t].giant; if (t.hp <= 0) { if (s.knows(b.o, 'yTomb') && !big) { const i = s.corpses.findIndex((c) => dist(c, t) < .5); if (i >= 0) s.corpses.splice(i, 1); s.raise(b.o, t.x, t.y); say(s, 'yTomb', b.o, t.x, t.y); } return; } if (big || UNITS[t.t].fly) return;
  if (s.knows(b.o, 'gPush')) { const d = dist(b, t) || 1; s.hurl(t, t.x + (t.x - b.x) / d * 5, t.y + (t.y - b.y) / d * 5, 9); say(s, 'gPush', b.o, t.x, t.y); }
  if (s.knows(b.o, 'bThorn')) { t.root = s.tick + T; say(s, 'bThorn', b.o, t.x, t.y); }
}
/** Something has died, for real. True when nothing is left of the body. */
export function fallen(s: Sim, u: Unit, by: number, src: Unit | null): boolean {
  let used = false; if (src && src.o >= 0 && src.hp > 0 && UNITS[src.t].fly && !s.ally(src.o, u.o) && s.knows(src.o, 'cVeil')) { src.hide = s.tick + 5 * T; src.tgt = 0; say(s, 'cVeil', src.o, src.x, src.y, undefined, undefined, src.id); }
  const d = UNITS[u.t], t = s.tick; if (by >= 0 && !s.ally(by, u.o)) gain(s, by, d.sup * RULES.loreKill / fade(s, by)); if (u.o >= 0) gain(s, u.o, d.sup * RULES.loreLoss / fade(s, u.o));
  for (const z of s.zones) if (z.k === 'act' && s.knows(z.o, 'yEncore') && dist(z, u) < z.r) s.players[z.o].omens = s.players[z.o].omens.map((n) => n - 4 * T);
  if (u.mad > t && !d.god && !d.giant && !d.worker) { const o = s.players.findIndex((p, i) => p.f === 'YS' && !s.ally(i, u.o) && s.knows(i, 'yCast')); if (o >= 0 && s.raise(o, u.x, u.y)) used = true; }
  if (u.spore && u.sporeT > t && !s.ally(u.spore - 1, u.o)) { for (const k of [-1, 1]) { const g = s.addUnit('Ghoul', u.spore - 1, u.x + k, u.y); g.brood = 1; g.ord = { k: 'amove', x: u.x, y: u.y }; } say(s, 'bSpore', u.spore - 1, u.x, u.y); used = true; }
  if (src && src.o >= 0 && !s.ally(src.o, u.o) && s.knows(src.o, 'gDrown') && s.wet(u.x, u.y)) { s.gift(src.o, 'DeepOne'); say(s, 'gDrown', src.o, u.x, u.y); }
  if (u.o < 0) return used; const p = s.players[u.o];
  if (u.t === 'Shoggoth' && u.size === 1 && s.knows(u.o, 'gSplit')) { for (const k of [-1, 1]) { const v = s.addUnit('Shoggoth', u.o, u.x + k * 1.3, u.y); v.size = .62; v.brood = 1; v.max *= .4; v.hp = v.max; v.ord = u.ord.k === 'attack' ? { k: 'idle' } : { ...u.ord }; } say(s, 'gSplit', u.o, u.x, u.y); used = true; }
  if (u.t === 'Undead' && src && !UNITS[src.t].god && !UNITS[src.t].giant && !UNITS[src.t].fly && s.knows(u.o, 'yClutch') && s.gap(u, src) < 4) { src.root = Math.max(src.root, t + 2 * T); say(s, 'yClutch', u.o, src.x, src.y); }
  if (u.t !== 'Ghoul' && !d.worker && !d.god && s.knows(u.o, 'bReborn') && s.units.some((k) => k.o === u.o && k.t === 'ShubNiggurath' && k.hp > 0 && !k.copy && dist(k, u) < 14)) { const g = s.addUnit('Ghoul', u.o, u.x, u.y); g.brood = 1; g.ord = { k: 'amove', x: u.x, y: u.y }; used = true; say(s, 'bReborn', u.o, u.x, u.y); }
  if (d.small && !used) { const o = s.players.findIndex((q, i) => q.f === 'YS' && !s.ally(i, u.o) && s.knows(i, 'ySign') && s.units.some((k) => k.o === i && k.t === 'Hastur' && k.hp > 0 && !k.copy && dist(k, u) < 16)); if (o >= 0 && s.raise(o, u.x, u.y)) { used = true; say(s, 'ySign', o, u.x, u.y); } }
  if (u.t === 'Cthulhu' && !p.reformed && s.knows(u.o, 'gReform')) { p.reformed = true; s.later.push({ k: 'reform', at: t + 45 * T, o: u.o, x: u.x, y: u.y }); say(s, 'gReform', u.o, u.x, u.y); }
  return used;
}
/** One of a player's buildings has been broken. */
export function toppled(s: Sim, b: Build) { if (!s.knows(b.o, 'gBreak') || b.done < 1) return; s.zones.push({ k: 'flood', x: b.x, y: b.y, r: 10, o: b.o, until: s.tick + 20 * T }); for (const v of s.foes(b.o, b.x, b.y, 9)) if (!UNITS[v.t].god) v.stun = s.tick + 1.5 * T; say(s, 'gBreak', b.o, b.x, b.y); }
/** A trick has just been used. x and y are where its user stood. */
export function tricked(s: Sim, u: Unit, x: number, y: number, t?: Ent) {
  const now = s.tick; if (u.t === 'FlyingPolyp' && s.knows(u.o, 'cTwin')) { const c = s.addUnit('FlyingPolyp', u.o, x, y); c.copy = now + 8 * T; c.hp = c.max * .6; c.ord = { k: 'hold' }; for (const v of s.foes(u.o, x, y, 12)) { v.taunt = c.copy; v.tauntBy = c.id; v.tgt = 0; } say(s, 'cTwin', u.o, x, y); }
  if (u.t === 'Nyarlathotep' && s.knows(u.o, 'cMasks')) { const c = s.addUnit('Nyarlathotep', u.o, x, y); c.copy = now + 20 * T; c.max *= .35; c.hp = c.max; c.ord = { k: 'amove', x, y }; }
  if (u.t === 'Ghoul' && s.knows(u.o, 'bBrood') && s.units.filter((v) => v.o === u.o && v.t === 'Ghoul' && v.brood).length < 14) { const g = s.addUnit('Ghoul', u.o, u.x + 1, u.y); g.brood = 1; g.ord = u.ord.k === 'attack' ? { k: 'idle' } : { ...u.ord }; s.ev.push({ k: 'rise', id: g.id, x: g.x, y: g.y, o: u.o }); }
  if (u.t === 'DarkYoung' && s.knows(u.o, 'bHold')) { for (const v of s.foes(u.o, u.x, u.y, 6.5, (v) => !UNITS[v.t].fly && !UNITS[v.t].god)) v.root = now + 3 * T; say(s, 'bHold', u.o, u.x, u.y); }
  if (u.t === 'Fungi' && t?.e === 'u' && s.knows(u.o, 'bSpore')) { t.spore = u.o + 1; t.sporeT = now + 5 * T; }
}
/** An Omen has just come down. */
export function omened(s: Sim, o: number, i: number, x: number, y: number, r: number) {
  switch (s.players[o].f + i) {
    case 'GC0': if (s.knows(o, 'gTide')) s.swell = s.tick + 15 * T; return;
    case 'GC1': if (s.knows(o, 'gWalk')) for (const u of s.foes(o, x, y, r)) if (u.sleep > s.tick) u.lure = o + 1; return;
    case 'GC2': if (s.knows(o, 'gCity')) for (const k of [-1, 1]) { const u = s.addUnit('Starspawn', o, x + k * 2.5, y); u.brood = 1; u.ord = { k: 'amove', x, y }; s.ev.push({ k: 'rise', id: u.id, x: u.x, y: u.y, o, t: 'Starspawn' }); } return;
    case 'BG0': if (s.knows(o, 'bRain')) { let n = 0; s.corpses = s.corpses.filter((c) => { if (n >= 12 || dist(c, { x, y }) > r) return true; n++; const g = s.addUnit('Ghoul', o, c.x, c.y); g.brood = 1; s.ev.push({ k: 'rise', id: g.id, x: g.x, y: g.y, o }); return false; }); } return;
    case 'BG1': if (s.knows(o, 'bGrove')) s.ground(x, y, r, o); return;
    case 'BG2': if (s.knows(o, 'bThrow')) for (const v of s.foes(o, x, y, 8, (v) => !UNITS[v.t].god && !UNITS[v.t].giant && !UNITS[v.t].fly)) { const d = dist(v, { x, y }) || 1; s.hurl(v, v.x + (v.x - x) / d * 8, v.y + (v.y - y) / d * 8, 12); } return;
  }
}
/** A copy has ended, by time or by claw. */
export function faded(s: Sim, u: Unit) { if (u.o < 0 || !s.knows(u.o, 'cBurst')) return; for (const v of s.foes(u.o, u.x, u.y, 3.5)) s.damage(v, 40, null, u.o); say(s, 'cBurst', u.o, u.x, u.y); }
/** Once a second. */
export function everyLore(s: Sim) {
  const sec = Math.round(s.tick / T), t = s.tick;
  s.players.forEach((p, i) => { if (p.alive) gain(s, i, RULES.loreDrip + RULES.loreGate * s.holds(i)); if (p.alive && !p.offer.length && p.lore >= nextCost(s, i)) { p.offer = deal(s, i); if (p.offer.length) s.ev.push({ k: 'offer', o: i }); } });
  for (const u of [...s.units]) { if (u.o < 0 || u.hp <= 0 || u.copy) continue;
    if (u.t === 'Shoggoth' && s.knows(u.o, 'gSlime') && (u.vx || u.vy) && s.zones.length < 60) s.zones.push({ k: 'slime', x: u.x, y: u.y, r: 1.9 * u.size, o: u.o, until: t + 6 * T });
    if (u.t === 'DarkYoung' && u.guard > t && s.knows(u.o, 'bMilk')) { for (const v of s.near(u.x, u.y, 8, (v) => v.o === u.o && v !== u)) v.hp = Math.min(v.max, v.hp + v.max * .04); say(s, 'bMilk', u.o, u.x, u.y); }
  }
  for (const b of [...s.builds]) { if (b.done < 1 || !b.on || b.walk) continue; const o = b.o, at = sec + b.id;
    if (b.k === 'signature' && at % 12 === 0 && s.knows(o, 'gMaw')) { const v = s.foes(o, b.x, b.y, 10, (v) => !!UNITS[v.t].small && !UNITS[v.t].fly).sort((a, c) => dist(a, b) - dist(c, b) || a.id - c.id)[0]; if (v) { say(s, 'gMaw', o, v.x, v.y, b.x, b.y); s.kill(v, o, null); } }
    if (b.k === 'eye' && at % 10 === 0 && s.knows(o, 'cEyes')) { const v = s.foes(o, b.x, b.y, 14, (v) => !UNITS[v.t].god && !UNITS[v.t].giant && !UNITS[v.t].worker).sort((a, c) => dist(a, b) - dist(c, b) || a.id - c.id)[0]; if (v) { v.mad = t + 3 * T; v.tgt = 0; say(s, 'cEyes', o, b.x, b.y, v.x, v.y); } }
    if (b.k === 'den' && s.knows(o, 'bFeed')) { const n = s.corpses.findIndex((c) => dist(c, b) < 11); if (n >= 0) { const c = s.corpses[n]; say(s, 'bFeed', o, c.x, c.y, b.x, b.y); s.corpses.splice(n, 1); b.fed += 10; } }
    if (b.k === 'signature' && at % 75 === 0 && s.knows(o, 'bForest') && s.units.filter((u) => u.o === o && u.t === 'DarkYoung' && u.brood === 3).length < 2) { const u = s.addUnit('DarkYoung', o, b.x, b.y + 4.6); u.brood = 3; s.ev.push({ k: 'rise', id: u.id, x: u.x, y: u.y, o, t: 'DarkYoung' }); }
    if (b.k === 'signature' && at % 20 === 0 && s.knows(o, 'yOvation')) { const l = s.foes(o, b.x, b.y, 13, (v) => !UNITS[v.t].god && !UNITS[v.t].giant); if (l.length > 1) { for (const v of l) { v.mad = t + 3 * T; v.tgt = 0; } say(s, 'yOvation', o, b.x, b.y); } }
  }
  for (const g of s.gates) { if (g.done < 1 || g.o < 0) continue;
    if ((sec + g.id) % 10 === 0 && s.knows(g.o, 'bBramble')) { const l = s.foes(g.o, g.x, g.y, 9, (v) => !UNITS[v.t].fly && !UNITS[v.t].god); if (l.length) { for (const v of l) v.root = t + 2 * T; say(s, 'bBramble', g.o, g.x, g.y); } }
    const c = g.cell ? s.ents.get(g.cell) : null; if (c?.e === 'u' && c.o >= 0 && !s.ally(c.o, g.o) && s.knows(c.o, 'cInside')) { if (s.near(g.x, g.y, 9, (u) => s.ally(u.o, g.o) && !UNITS[u.t].worker && !UNITS[u.t].meek).length) g.sap = 0; else if (++g.sap >= 40) { const o = c.o, was = g.o; g.sap = 0; g.cell = 0; s.kill(c, -1, null, true); s.seize(g, o); s.ev.push({ k: 'taken', x: g.x, y: g.y, o, n: was }); } } else g.sap = 0;
  }
  if (sec % 30 === 0) for (const p of [...s.spots]) if (p.kind === 'spoil' && s.knows(p.o, 'yCarcosa') && s.raise(p.o, p.x, p.y)) say(s, 'yCarcosa', p.o, p.x, p.y);
  for (const z of s.zones) if (z.k === 'moon' && s.knows(z.o, 'yMoon')) for (const v of s.foes(z.o, z.x, z.y, z.r)) { v.slow = Math.max(v.slow, t + T + 2); v.slowK = .67; }
}
