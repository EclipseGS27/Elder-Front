// The computer player. It only uses what its side can see, and gives the same orders a person could.
import { sq, BUILDS, GIANT, OMENS, RULES, UNITS, buildCost, type BuildKind, type UnitType } from './data';
import { T, dist, type Build, type Ent, type Gate, type Sim, type Unit } from './sim';
import { TRICKS } from './tricks';
import { hasGiant } from './giants';
import { wisdom } from './lore';
import { able, canSurface, cellOf, pilgrims, reserveSup, waiting, whySurface } from './ways';
export type Level = 'easy' | 'normal' | 'hard';
/** What a bot remembers between looks. Plain data, so it can be saved. */
export interface Mind { level: Level; plan: string; target: number; wave: number; fell: number; next: number; /** Who is out on the attack. */ band: number[]; home: number }
const PACE: Record<Level, { every: number; wave: number; grow: number; tricks: number; omens: boolean; gates: number; /** Seconds before the first attack, and of peace between attacks. */ calm: number; rest: number; /** Most creatures it sends at once, and how many more each time. */ band: number; more: number }> = { easy: { every: 4, wave: 26, grow: 7, tricks: .15, omens: false, gates: 3, calm: 480, rest: 120, band: 5, more: 2 }, normal: { every: 2, wave: 20, grow: 7, tricks: .6, omens: true, gates: 5, calm: 0, rest: 25, band: 999, more: 0 }, hard: { every: 1, wave: 15, grow: 5, tricks: 1, omens: true, gates: 9, calm: 0, rest: 25, band: 999, more: 0 } };
const WANT: Record<string, [UnitType, number][]> = {
  GC: [['DeepOne', 4], ['Shoggoth', 2], ['Starspawn', 2.5], ['Dagon', 9], ['HighPriest', 1]], CC: [['Nightgaunt', 3.5], ['FlyingPolyp', 2.5], ['HuntingHorror', 2.2], ['Haunter', 9], ['HighPriest', 1]],
  BG: [['Ghoul', 4], ['Fungi', 2], ['DarkYoung', 2.5], ['GnophKeh', 9], ['HighPriest', 1]], YS: [['Undead', 5], ['Byakhee', 2], ['KingInYellow', 5], ['Dweller', 9], ['HighPriest', 1.6]],
};
const might = (us: Unit[]) => us.reduce((n, u) => n + UNITS[u.t].sup * (.4 + .6 * u.hp / u.max), 0);

export function think(s: Sim, p: number) {
  const me = s.players[p], m = me.bot!, pace = PACE[m.level], sec = Math.round(s.tick / T); if ((sec + p) % pace.every) return;
  const f = me.f, mine = s.units.filter((u) => u.o === p && u.hp > 0), workers = mine.filter((u) => u.t === 'Acolyte'), army = mine.filter((u) => u.t !== 'Acolyte' && !UNITS[u.t].meek && !u.away && u.ord.k !== 'haul' && u.ord.k !== 'ferry' && u.ord.k !== 'flee'), builds = s.builds.filter((b) => b.o === p), gates = s.gates.filter((g) => g.o === p), heart = builds.find((b) => b.k === 'heart');
  const base = heart ?? gates[0] ?? builds[0]; if (!base && !workers.length && !army.length) return; const home = base ?? workers[0] ?? army[0];
  const seen = s.units.filter((u) => !s.ally(u.o, p) && s.sees(p, u) && u.hp > 0 && !u.away), order = (us: Unit[], o: Parameters<typeof s.give>[1]) => { if (us.length) s.send({ p, c: 'order', u: us.map((u) => u.id), o }); };
  const altar = builds.find((b) => b.k === 'altar'), ritual = altar && altar.ritual > 0, wise = wisdom(s, p);

  // ---- cultists: chant, claim, raise buildings, hide from raids
  const count = new Map<number, number>(); for (const u of workers) if (u.ord.id && (u.ord.k === 'chant' || u.ord.k === 'claim')) count.set(u.ord.id, (count.get(u.ord.id) ?? 0) + 1);
  const danger = (x: number, y: number, r: number) => seen.filter((u) => u.t !== 'Acolyte' && !UNITS[u.t].meek && Math.sqrt(sq(u.x - x) + sq(u.y - y)) < r);
  for (const g of gates) if (g.done >= 1) { const bad = danger(g.x, g.y, 13).length > 0 && army.filter((u) => dist(u, g) < 14).length === 0; if (bad !== g.hidden && m.level !== 'easy') s.send({ p, c: 'shelter', id: g.id, on: bad }); }
  if (f === 'YS') for (const b of builds) if (b.done < 1) { const n = workers.filter((u) => u.ord.k === 'build' && u.ord.id === b.id).length; if (n < 2) order(workers.filter((u) => !['build', 'ritual', 'claim'].includes(u.ord.k)).sort((a, z) => dist(a, b) - dist(z, b) || a.id - z.id).slice(0, 3 - n), { k: 'build', id: b.id }); }
  if (ritual) { const n = workers.filter((u) => u.ord.k === 'ritual').length; if (n < RULES.ritualBy) order(workers.filter((u) => u.ord.k !== 'ritual').sort((a, b) => dist(a, altar) - dist(b, altar) || a.id - b.id).slice(0, RULES.ritualBy - n), { k: 'ritual', id: altar.id }); }
  let free = workers.filter((u) => u.ord.k === 'idle');
  for (const g of gates) if (g.done >= 1) { const need = RULES.chanters - (count.get(g.id) ?? 0); if (need > 0) { const go = free.sort((a, b) => dist(a, g) - dist(b, g) || a.id - b.id).slice(0, need); order(go, { k: 'chant', id: g.id }); free = free.filter((u) => !go.includes(u)); } } else if (!(count.get(g.id) ?? 0)) { const go = [...free, ...workers.filter((u) => u.ord.k === 'chant')].sort((a, b) => dist(a, g) - dist(b, g) || a.id - b.id).slice(0, 2); order(go, { k: 'claim', id: g.id }); }
  const open = s.gates.filter((g) => !s.ally(g.o, p) && (g.o < 0 || (s.lit(p, g.x, g.y) && !danger(g.x, g.y, 12).length && army.filter((u) => dist(u, g) < 14).length > 1)) && danger(g.x, g.y, 14).length <= army.filter((u) => dist(u, g) < 16).length).sort((a, b) => dist(a, home) - dist(b, home) || a.id - b.id);
  const going = workers.filter((u) => u.ord.k === 'claim').length; const g0 = open[0]; let saving = 0;
  if (g0 && gates.length < pace.gates + (sec > 420 ? 3 : 0) && going < 4 && !ritual && s.owns(p, 'shrine')) { if (me.power > RULES.gateCost * .7) { if (!(count.get(g0.id) ?? 0) && workers.length >= 4) order(workers.filter((u) => u.ord.k !== 'claim' && u.ord.k !== 'build').sort((a, b) => dist(a, g0) - dist(b, g0) || a.id - b.id).slice(0, 2), { k: 'claim', id: g0.id }); } }
  if (workers.some((u) => u.ord.k === 'claim' && s.ents.get(u.ord.id!)?.o === -1)) saving = RULES.gateCost;

  // ---- buildings
  const done = gates.filter((g) => g.done >= 1).length, out = f === 'CC' ? pilgrims(s, p) : [], has = (k: BuildKind) => builds.filter((b) => b.k === k).length + out.filter((u) => u.load === k).length, room = builds.length - 1 + out.length < RULES.feeds * Math.max(1, done);
  const raising = f === 'CC' ? out.length > 1 : builds.filter((b) => b.done < 1).length > 1;
  const list: [BuildKind, boolean][] = [['shrine', !has('shrine')], ['den', !has('den')], ['ward', !has('ward') && sec > 100], ['pit', !has('pit') && done >= 2], ['signature', !has('signature') && has('pit') > 0], ['altar', !has('altar') && wise >= RULES.ritualAt - 1 && has('pit') > 0], ['den', has('den') < 2 && done >= 3 && has('pit') > 0], ['pit', has('pit') < 2 && done >= 4 && has('altar') > 0], ['ward', has('ward') < (has('altar') ? done * 2 : 2) && has('pit') > 0 && sec > 240]];
  const pick = list.find(([k, want]) => want && (!BUILDS[k].needs || s.owns(p, BUILDS[k].needs!)) && (f === 'BG' || !raising)); let wanted = 0;
  if (pick && room && heart) { const k = pick[0], c = buildCost(k, f); if (me.power - saving >= c) place(s, p, k, gates, home); else if (k !== 'ward') wanted = c; }
  if (f === 'CC' && me.power - saving > 90 && workers.length > 6 && !ritual && !workers.some((u) => u.ord.k === 'cell') && s.units.filter((u) => u.o === p && u.t === 'Cell').length < RULES.cellMost) { const bit = s.bit(p), g = s.gates.filter((g) => g.o >= 0 && g.done >= 1 && !s.ally(g.o, p) && (g.known & bit || sec > 150) && cellOf(s, g)?.o !== p && !danger(g.x, g.y, 12).length).sort((a, b) => dist(a, home) - dist(b, home) || a.id - b.id)[0], u = g && workers.filter((u) => u.ord.k === 'chant' || u.ord.k === 'idle').sort((a, b) => dist(a, g) - dist(b, g) || a.id - b.id)[0]; if (g && u && s.rnd() < .3) s.send({ p, c: 'trick', u: [u.id], x: g.x, y: g.y, id: g.id }); }
  if (m.level !== 'easy' && !s.whyRitual(p) && army.length > 5) s.send({ p, c: 'ritual' }); const awaking = altar && wise >= RULES.ritualAt && !ritual && altar.done >= 1 && m.level !== 'easy' && s.whyRitual(p).endsWith('Power') && done >= 3;

  // ---- secrets
  if (me.offer.length) s.send({ p, c: 'learn', id: me.offer[Math.floor(s.rnd() * me.offer.length)] });

  // ---- summoning
  const spare = me.power - saving - (wanted && army.length > 4 ? wanted : 0) - (awaking && army.length > 8 ? 9999 : 0), coming: { t: UnitType }[] = [...s.circles.filter((c) => c.o === p), ...me.deep], wish = Math.min(4 * (done + (going ? 1 : 0)) + 2, m.level === 'easy' ? 12 : 26), cults = workers.length + coming.filter((c) => c.t === 'Acolyte').length; let purse = spare;
  const call = (t: UnitType) => { const many = f === 'BG' && UNITS[t].from !== 'shrine' ? builds.filter((b) => able(s, b, t)).length : 1; if (coming.filter((c) => UNITS[c.t].from === UNITS[t].from).length > 2 * many || s.whyUnit(p, t) || purse < s.unitCost(p, t)) return false; s.send({ p, c: 'summon', t }); purse -= s.unitCost(p, t) * many; return true; };
  // chanters first, even while saving for a Gate: they pay for themselves within the minute
  if (cults < wish) { purse = Math.max(spare, me.power - 30); for (let k = 0; k < (m.level === 'easy' ? 1 : 2) && cults + k < wish; k++) call('Acolyte'); purse = Math.min(purse, spare); }
  if (cults >= Math.min(wish, 6)) for (let k = 0; k < 2; k++) {
    const have = (t: UnitType) => army.filter((u) => u.t === t).length + coming.filter((c) => c.t === t).length, want = WANT[f].filter(([t]) => builds.some((b) => able(s, b, t)) && (t !== 'KingInYellow' || !have(t)) && (t !== 'HighPriest' || army.length >= (have(t) + 1) * 5) && (t !== GIANT[f] || (m.level !== 'easy' && wise >= RULES.giantAt && army.length > 5 && !hasGiant(s, p) && me.sup + UNITS[t].sup <= me.supMax))).sort((a, b) => (have(a[0]) + .5) * UNITS[a[0]].sup / a[1] - (have(b[0]) + .5) * UNITS[b[0]].sup / b[1]); if (!want.length) break; if (!call(want[0][0]) && me.sup + 6 < me.supMax && want[1] && purse > s.unitCost(p, want[0][0])) call(want[1][0]);
  }

  // ---- Great Cthulhu's reserve: up beside whatever is under attack, or by the enemy when the tide is high
  if (f === 'GC' && !whySurface(s, p)) { const sup = waiting(s, p).reduce((n, d) => n + UNITS[d.t].sup, 0), hurt = [...builds, ...gates].find((b) => danger(b.x, b.y, 15).some((u) => UNITS[u.t].dps > 5)), prey = s.high ? aim(s, p, home) : undefined;
    const spot = (c: { x: number; y: number }, r: number) => { let best: [number, number] | null = null, bd = 1e9; for (let i = 0; i < 50; i++) { const x = c.x + (s.rnd() - .5) * r * 2, y = c.y + (s.rnd() - .5) * r * 2, d = sq(x - c.x) + sq(y - c.y); if (d < bd && canSurface(s, p, x, y)) { bd = d; best = [x, y]; } } if (best) s.send({ p, c: 'surface', x: best[0], y: best[1] }); return !!best; };
    if (hurt) { if (!spot(hurt, 14)) spot(home, 11); } else if (sup >= 10 && prey && spot(prey, 30)) { /* they come up on the enemy's shore */ } else if (sup >= 18 || reserveSup(s, p) >= 21 || (s.high && sup >= 8)) spot(home, 11); }
  // ---- the army: defend first, then attack in waves, and run when it goes badly
  const wild = seen.find((u) => u.t === 'Cell'); if (wild) order(army.filter((u) => u.ord.k !== 'attack').sort((a, b) => dist(a, wild) - dist(b, wild) || a.id - b.id).slice(0, 2), { k: 'attack', id: wild.id });
  const fight = army.filter((u) => (u.t !== 'HighPriest' || army.length > 3) && u.ord.k !== 'attack'), strength = might(fight), hit: Ent | undefined = [...builds, ...gates].find((b) => danger(b.x, b.y, 15).some((u) => UNITS[u.t].dps > 5));
  const rite = s.builds.find((b) => b.ritual > 0 && !s.ally(b.o, p)); const all = me.sup > me.supMax * .82 && (f !== 'GC' || s.high || me.power > 500);
  if (hit) { const foes = danger(hit.x, hit.y, 20), t = foes[0]; if (m.plan !== 'defend') { m.plan = 'defend'; } order(fight.filter((u) => dist(u, t) < 60 || m.level !== 'easy').filter((u) => u.ord.k !== 'amove' || dist({ x: u.ord.x!, y: u.ord.y! }, t) > 8), { k: 'amove', x: t.x, y: t.y }); }
  else {
    if (m.plan === 'defend') m.plan = '';
    if (m.plan === 'attack') {
      const band = fight.filter((u) => m.band.includes(u.id)), force = m.level === 'easy' ? band : fight;
      const t = s.ents.get(m.target), lead = force.slice().sort((a, b) => dist(a, t ?? home) - dist(b, t ?? home) || a.id - b.id)[0], van = lead ? force.filter((u) => dist(u, lead) < 22) : [], foes = lead ? danger(lead.x, lead.y, 18) : [];
      const wards = lead ? s.builds.filter((b) => b.k === 'ward' && !s.ally(b.o, p) && s.sees(p, b) && b.done >= 1 && dist(b, lead) < 16).length * 3 : 0;
      if (!t || (t.e === 'g' && (t.o < 0 || s.ally(t.o, p)))) { if (m.level === 'easy') { m.plan = ''; m.next = sec + pace.rest; } else m.plan = strength > pace.wave * .7 ? 'pick' : ''; } else if (!lead || (might(foes) + wards > might(van) * 1.35 && m.level !== 'easy')) { m.plan = ''; m.fell++; m.next = sec + pace.rest; if (m.level !== 'easy') order(force, { k: 'flee' }); order(m.level === 'easy' ? force : force.filter((u) => u.t === 'Undead'), { k: 'move', x: gates[0]?.x ?? home.x, y: (gates[0]?.y ?? home.y) + 5 }); }
      else if (van.length < force.length * .55 && foes.length === 0 && dist(lead, t) > 30) order(force.filter((u) => u.ord.k !== 'amove' || u === lead), { k: 'amove', x: lead.x, y: lead.y }); else order(force.filter((u) => u.ord.k !== 'amove' || dist({ x: u.ord.x!, y: u.ord.y! }, t) > 9), { k: 'amove', x: t.x, y: t.y + 3 });
    }
    if (m.plan === '' || m.plan === 'pick') {
      const need = Math.min(pace.wave + m.wave * pace.grow, me.supMax * .6); if (m.plan === 'pick' || (rite && m.level !== 'easy') || ((strength >= need || all) && sec > Math.max(m.next, pace.calm))) { const t = aim(s, p, fight[0] ?? home, rite); if (t && fight.length) { if (m.plan === '') m.wave++; m.plan = 'attack'; m.target = t.id; const go = fight.slice(0, pace.band + m.wave * pace.more); m.band = go.map((u) => u.id); order(go, { k: 'amove', x: t.x, y: t.y + 3 }); } else m.plan = ''; }
      if (m.plan === '') { const out = gates.slice().sort((a, b) => dist(b, home) - dist(a, home) || a.id - b.id)[(sec / 40 | 0) % Math.max(1, Math.min(2, gates.length))] ?? home; const w = s.map.w / 2 - out.x, h = s.map.h / 2 - out.y, l = Math.sqrt(w * w + h * h) || 1, x = out.x + w / l * 7, y = out.y + h / l * 7; order(fight.filter((u) => u.ord.k === 'idle' && dist(u, { x, y }) > 12), { k: 'amove', x, y });
        if (f === 'YS') { const k = army.find((u) => u.t === 'KingInYellow' && u.ord.k === 'idle'); if (k && k.trick <= s.tick && s.spots.some((q) => q.o === p && dist(q, k) < 17)) { const g = s.gates[(sec / 7 | 0) % s.gates.length]; if (!danger(g.x, g.y, 18).length && s.ally(g.o < 0 ? p : g.o, p)) order([k], { k: 'move', x: g.x + 14 * (g.x < s.map.w / 2 ? 1 : -1), y: g.y + 11 * (g.y < s.map.h / 2 ? 1 : -1) }); } } }
    }
  }
  // ---- tricks and Omens
  for (const u of mine) { const t = TRICKS[u.t]; if (!t || !s.trickReady(u) || s.rnd() > pace.tricks) continue; const a = t.ai(s, u); if (a) s.send({ p, c: 'trick', u: [u.id], ...a }); }
  if (pace.omens) OMENS[f].forEach((o, i) => {
    if (s.whyOmen(p, i)) return; const good = f + i === 'BG0', group = good ? fight.filter((u) => u.hp < u.max * .65) : seen.filter((u) => !UNITS[u.t].god && u.t !== 'Acolyte'); let best: Unit | null = null, bn = 0; for (const u of group) { const n = might(group.filter((v) => dist(u, v) < o.r)); if (n > bn) { bn = n; best = u; } }
    if (f + i === 'YS0' || f + i === 'GC0') return; if (f + i === 'CC0') { const t = m.plan === 'attack' ? s.builds.find((b) => b.k === 'ward' && !s.ally(b.o, p) && s.sees(p, b) && army.some((u) => dist(u, b) < 18)) : undefined; if (t) s.send({ p, c: 'omen', i, x: t.x, y: t.y }); return; }
    if (rite && i === 2 && f === 'CC' && s.lit(p, rite.x, rite.y)) { s.send({ p, c: 'omen', i, x: rite.x, y: rite.y }); return; } if (best && bn >= (i === 2 ? 14 : 8) && fight.some((u) => dist(u, best!) < 16)) s.send({ p, c: 'omen', i, x: best.x, y: best.y });
  });
}
/** What to attack: a ritual before anything, then the nearest enemy Gate or building it knows about. */
function aim(s: Sim, p: number, from: { x: number; y: number }, rite?: Build): Gate | Build | undefined {
  if (rite) return rite; const bit = s.bit(p), list: (Gate | Build)[] = [...s.gates.filter((g) => g.o >= 0 && !s.ally(g.o, p) && (g.known & bit)), ...s.builds.filter((b) => !s.ally(b.o, p) && (b.known & bit))], score = (e: Gate | Build) => dist(e, from) * (e.e === 'g' ? .8 : 1.2);
  if (list.length) return list.sort((a, b) => score(a) - score(b) || a.id - b.id)[0]; return s.gates.filter((g) => g.o >= 0 && !s.ally(g.o, p)).sort((a, b) => dist(a, from) - dist(b, from) || a.id - b.id)[0];
}
function place(s: Sim, p: number, k: BuildKind, gates: Gate[], home: { x: number; y: number }) {
  const guard = !!BUILDS[k].guard, own = (g: Gate) => s.builds.filter((b) => b.o === p && b.k === k && dist(b, g) < 16).length, ok = gates.filter((g) => g.done >= 1), g = guard ? ok.sort((a, b) => own(a) - own(b) || dist(b, home) - dist(a, home) || a.id - b.id)[0] : ok.sort((a, b) => dist(a, home) - dist(b, home) || a.id - b.id)[0]; if (!g) return;
  const gap = BUILDS[k].size / 2 + 1.5, cx = s.map.w / 2, cy = s.map.h / 2; let best: [number, number] | null = null, bs = 1e9;
  for (let i = 0; i < 48; i++) { const c = guard || (i % 3 && k !== 'altar' && k !== 'pit') ? g : home, x = c.x + (s.rnd() - .5) * (guard ? 24 : 46), y = c.y + (s.rnd() - .5) * (guard ? 24 : 46), [a, b] = s.snap(k, x, y); if (!s.fits(p, k, a, b)) continue; if (s.builds.some((q) => Math.abs(q.x - a) < BUILDS[q.k].size / 2 + gap && Math.abs(q.y - b) < BUILDS[q.k].size / 2 + gap)) continue; const v = guard ? Math.sqrt(sq(a - cx) + sq(b - cy)) : -Math.sqrt(sq(a - cx) + sq(b - cy)) * .3 + dist({ x: a, y: b }, home); if (v < bs) { bs = v; best = [a, b]; } }
  if (best) s.send({ p, c: 'build', k, x: best[0], y: best[1] });
}
export const LEVELS: { id: Level; name: string; about: string }[] = [{ id: 'easy', name: 'Easy', about: 'Slow to build, attacks late. Start here' }, { id: 'normal', name: 'Normal', about: 'Uses tricks and Omens, wakes its god' }, { id: 'hard', name: 'Hard', about: 'Expands fast and never stops attacking' }];
