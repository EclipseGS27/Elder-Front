// The maps. A grid of 1 metre cells: 0 land, 1 water, 2 rock. Both maps are the same when turned round, so no seat is better.
export type PropKind = 'house' | 'hall' | 'shed' | 'church' | 'light' | 'yard' | 'wreck' | 'pillar' | 'wall' | 'arch' | 'monolith' | 'idol' | 'obelisk' | 'tomb';
/** Something standing on the map. x, y is its middle, w and d the cells it fills, a its quarter turns. */
export interface Prop { k: PropKind; x: number; y: number; w: number; d: number; a: number }
export interface MapDef { id: string; name: string; seats: number; about: string; w: number; h: number; land: Uint8Array; sites: { x: number; y: number; /** Pays more, and stands where everyone can reach it. */ rich?: boolean }[]; /** Breakable barricades across a short way. */ walls: { x: number; y: number; w: number; d: number }[]; /** Stand beside one and it shows you somewhere else. */ idols: { x: number; y: number; tx: number; ty: number; r: number }[]; /** Fog that hides whoever stands in it. */ fogs: { x: number; y: number; r: number }[]; starts: { x: number; y: number; site: number }[]; props: Prop[]; /** Cells filled by a prop: closed like rock, but flat. */ solid: Uint8Array; roads: [number, number][][]; /** Where a road crosses water. For the eye only: the cells are plain land. x, y the middle, ux, uy the way it runs, len and wide in metres. */ bridges: { x: number; y: number; ux: number; uy: number; len: number; wide: number }[] }
type P = [number, number]; type Ridge = [number, number, number, number, number];
const segD = (x: number, y: number, [ax, ay]: P, [bx, by]: P) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), px = ax + dx * t - x, py = ay + dy * t - y; return Math.sqrt(px * px + py * py); };
/** Smooth noise from 0 to 1 with plain arithmetic, so every machine agrees. */
const spot = (x: number, y: number) => { const v = (x * 7919 + y * 104729 + x * y * 31) % 9973, k = v < 0 ? v + 9973 : v; return (k * k % 9973) / 9973; };
export function wander(x: number, y: number) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (spot(i, j) * (1 - a) + spot(i + 1, j) * a) * (1 - b) + (spot(i, j + 1) * (1 - a) + spot(i + 1, j + 1) * a) * b; }
const SIZE: Record<PropKind, P> = { house: [6, 5], hall: [9, 6], shed: [4, 4], church: [7, 12], light: [5, 5], yard: [7, 6], wreck: [12, 5], pillar: [2, 2], wall: [7, 2], arch: [7, 2], monolith: [3, 3], idol: [6, 6], obelisk: [3, 3], tomb: [6, 8] };
const prop = (k: PropKind, x: number, y: number, a = 0): Prop => { const [w, d] = SIZE[k]; return a % 2 ? { k, x, y, w: d, d: w, a } : { k, x, y, w, d, a }; };
interface Plan { w: number; h: number; wet: (x: number, y: number) => boolean; ridges: Ridge[]; edge: (x: number, y: number) => number; sites: P[]; starts: P[]; props: Prop[]; walls: MapDef['walls']; /** Map a point to its twin, so noise is the same for every seat. */ twin: (x: number, y: number) => P }
function paint({ w, h, wet, ridges, edge, sites, starts, props, walls, twin }: Plan) {
  const land = new Uint8Array(w * h), solid = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const cx = x + .5, cy = y + .5, [tx, ty] = twin(cx, cy), n = wander(tx * .23 + 3, ty * .23 + 9), n2 = wander(tx * .61 + 40, ty * .61 + 7), rough = (n - .5) * 2.6 + (n2 - .5) * 1.2, side = Math.min(cx, cy, w - cx, h - cy), out = side < 2; let v = wet(cx + (n - .5) * 4, cy + (n2 - .5) * 3) ? 1 : 0;
    for (const [ax, ay, bx, by, r] of ridges) if (segD(cx, cy, [ax, ay], [bx, by]) + rough < r) v = 2;
    if (v === 0 && side < edge(tx, ty) + rough * .8) v = 2; if (out) v = 2;
    for (const [sx, sy] of sites) if (Math.sqrt((cx - sx) ** 2 + (cy - sy) ** 2) < 9) v = 0;
    for (const [sx, sy] of starts) if (Math.sqrt((cx - sx) ** 2 + (cy - sy) ** 2) < 17) v = v === 2 && !out ? 0 : v;
    land[y * w + x] = v;
  }
  for (const q of walls) { const tall = q.d > q.w, along = (tall ? q.d : q.w) / 2, thick = (tall ? q.w : q.d) / 2; for (let a = -along - 1; a < along + 1; a++) for (let b = -thick - 4; b < thick + 4; b++) { const end = a < -along || a >= along, i = Math.floor(tall ? q.y + a : q.y + b) * w + Math.floor(tall ? q.x + b : q.x + a); if (!end) land[i] = 0; else if (b >= -thick - 1 && b < thick + 1) land[i] = 2; } }        // the gap a barricade closes, and room to walk up to it
  for (const p of props) for (let y = Math.round(p.y - p.d / 2); y < Math.round(p.y + p.d / 2); y++) for (let x = Math.round(p.x - p.w / 2); x < Math.round(p.x + p.w / 2); x++) if (x >= 0 && y >= 0 && x < w && y < h) { land[y * w + x] = 2; solid[y * w + x] = 1; }
  // one-cell gaps and crumbs look bad and trap creatures: fill holes, drop lone rocks
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, r = (+(land[i - 1] === 2)) + (+(land[i + 1] === 2)) + (+(land[i - w] === 2)) + (+(land[i + w] === 2)); if (land[i] !== 2 && r === 4) land[i] = 2; else if (land[i] === 2 && r === 0) land[i] = 0; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [a, b] = twin(x + .5, y + .5), j = Math.floor(b) * w + Math.floor(a), i = y * w + x; land[i] = land[j]; solid[i] = solid[j]; }        // every seat gets exactly the same ground
  return { land, solid };
}
const xy = ([x, y]: P) => ({ x, y });

function harbour(): MapDef {
  const w = 170, h = 100, turn = (p: P[]): P[] => p.map(([x, y]) => [w - x, h - y]);
  const river: P[] = [[0, 8], [40, 24], [85, 50], [130, 76], [170, 92]], fords: P[] = [[62, 37], [108, 63]];
  const near: P[] = [[24, 78], [62, 80], [34, 11]], sites: P[] = [...near, ...turn(near), [85, 50]], starts: P[] = [[24, 78]];
  const wet = (x: number, y: number) => { let d = 99; for (let i = 1; i < river.length; i++) d = Math.min(d, segD(x, y, river[i - 1], river[i])); return d < 7.7 && !fords.some(([a, b]) => Math.abs((x - a) * .87 + (y - b) * .5) < 4.6) && Math.sqrt((x - 85) ** 2 + (y - 50) ** 2) > 10.5; };
  const half: Ridge[] = [[80, 71, 88, 78, 3], [8, 40, 15, 50, 3.4], [51, 94, 58, 97, 3], [101, 84, 97, 97, 3.6], [4, 28, 12, 31, 3], [118, 88, 121, 97, 3], [97, 72, 97.5, 84, 2.6]], ridges = [...half, ...half.map(([a, b, c, d, r]): Ridge => [w - a, h - b, w - c, h - d, r])];
  const town: Prop[] = [prop('light', 11, 30), prop('house', 55, 53, 1), prop('hall', 65, 56), prop('house', 44, 45), prop('shed', 34, 42), prop('church', 75, 88), prop('house', 84, 92), prop('yard', 66, 92), prop('house', 76, 65, 1), prop('shed', 95, 72), prop('house', 105, 77, 1), prop('hall', 91, 85, 1), prop('house', 48, 86), prop('idol', 66, 64)];
  const props = [...town, ...town.map((p): Prop => ({ ...p, x: w - p.x, y: h - p.y, a: p.a + 2 }))];
  const walls: MapDef['walls'] = [{ x: 97.5, y: 78, w: 3, d: 6 }, { x: w - 97.5, y: h - 78, w: 3, d: 6 }];
  const all = [...starts, ...turn(starts)], lane: P[][] = [[[24, 78], [33, 70], [50, 63], [62, 48], [62, 37], [66, 27], [78, 20], [108, 20], [124, 26], [137, 30]], [[62, 48], [74, 50], [85, 50]], [[50, 63], [62, 72], [62, 80], [70, 76]], [[34, 11], [48, 14], [66, 27]]], { land, solid } = paint({ w, h, wet, ridges, edge: () => 3.2, sites, starts: all, props, walls, twin: (x, y) => (y * w + x > h * w / 2 ? [w - x, h - y] : [x, y]) });
  return { id: 'harbour', name: 'Drowned Harbour', seats: 2, about: 'A fishing town split by a river. The rich Gate in the middle pays half as much again, and a barricade closes the short way.', w, h, land, solid, props, bridges: fords.map(([x, y]) => ({ x, y, ux: -.5, uy: .87, len: 16.4, wide: 9.2 })), roads: [...lane, ...lane.map(turn)], sites: sites.map((p, i) => ({ ...xy(p), rich: i === 6 })), walls, idols: [{ x: 66, y: 64, tx: 104, ty: 34, r: 26 }, { x: w - 66, y: h - 64, tx: w - 104, ty: h - 34, r: 26 }], fogs: [{ x: 88, y: 66, r: 8 }, { x: w - 88, y: h - 66, r: 8 }, { x: 110, y: 85, r: 7 }, { x: w - 110, y: h - 85, r: 7 }], starts: [{ ...xy([33, 70]), site: 0 }, { ...xy([w - 33, h - 70]), site: 3 }] };
}
function coast(): MapDef {
  const n = 240, c = n / 2, rot = ([x, y]: P): P => [n - y, x], four = (p: P): P[] => { const o = [p]; for (let i = 0; i < 3; i++) o.push(rot(o[i])); return o; };
  const home = four([34, 34]), second = four([76, 30]), mid = four([c, 36]), sites: P[] = [...home, ...second, ...mid, [c, c]];
  const bank = four([70, 70]), wet = (x: number, y: number) => {
    const d = Math.sqrt((x - c) ** 2 + (y - c) ** 2); if (d > 40 && d < 54 && Math.min(Math.abs(x - c), Math.abs(y - c)) > 9) return true;                // a ring of water round the ruined city, with four causeways
    return bank.some(([a, b]) => segD(x, y, [a, b], [a < c ? 6 : n - 6, b < c ? 6 : n - 6]) < 6 && Math.sqrt((x - (a < c ? 34 : n - 34)) ** 2 + (y - (b < c ? 34 : n - 34)) ** 2) > 15 && Math.sqrt((x - (a < c ? 45 : n - 45)) ** 2 + (y - (b < c ? 45 : n - 45)) ** 2) > 12);
  };
  const ridges = ([[93, 60, 104, 65, 3.4], [44, 66, 55, 72, 3.4], [95, 12, 99, 24, 3.2], [18, 84, 27, 92, 3.8], [8, 56, 16, 65, 3.4], [134, 61, 145, 56, 3.2], [60, 20, 63, 27, 2.8], [140, 14, 146, 22, 3], [98, 26, 92, 44, 2.4]] as Ridge[]).flatMap(([a, b, d, e, r]) => { const p = four([a, b]), q = four([d, e]); return p.map((v, i): Ridge => [...v, ...q[i], r]); });
  const walls = four([95.5, 34]).map(([x, y], i) => ({ x, y, w: i % 2 ? 6 : 3, d: i % 2 ? 3 : 6 }));
  const props = ([['idol', c, 97, 0], ['pillar', 108, 90, 0], ['pillar', 132, 90, 0], ['wall', 101, 101, 0], ['monolith', 98, 110, 0], ['obelisk', 107, 73, 0], ['obelisk', 133, 73, 0], ['tomb', 90, 47, 0], ['arch', 147, 47, 0], ['pillar', 62, 50, 0], ['monolith', 66, 58, 0], ['wall', 109, 53, 0], ['pillar', 131, 51, 0], ['wreck', 72, 9, 0], ['wall', 106, 26, 1], ['pillar', 88, 24, 0], ['obelisk', 54, 34, 0], ['arch', 150, 30, 1], ['pillar', 84, 62, 0], ['pillar', 79, 57, 0]] as [PropKind, number, number, number][]).flatMap(([k, x, y, a]) => four([x, y]).map(([p, q], i) => prop(k, p, q, a + i)));
  const roads = ([[[45, 45], [62, 36], [76, 30], [98, 34], [c, 36], [142, 40], [164, 50], [190, 62], [195, 45]], [[c, 36], [c, 66], [c, 90], [c, c]]] as P[][]).flatMap((r) => { const o = [r]; for (let i = 0; i < 3; i++) o.push(o[i].map(rot)); return o; }), { land, solid } = paint({ w: n, h: n, wet, ridges, edge: () => 3.4, sites, starts: home, props, walls, twin: (x, y) => { let p: P = [x, y]; for (let i = 0; i < 3 && !(p[0] <= c && p[1] < c); i++) p = rot(p); return p; } });
  return { id: 'coast', name: 'Black Coast', seats: 4, about: 'A dead volcano island. Four shores, thirteen Gates, barricaded roads, and a rich Gate in the drowned city.', w: n, h: n, land, solid, props, bridges: four([c, c - 47]).map(([x, y], i) => ({ x, y, ux: i % 2, uy: 1 - i % 2, len: 15, wide: 18 })), roads, sites: sites.map((p, i) => ({ ...xy(p), rich: i === 12 })), walls, idols: four([c, 97]).map(([x, y], i) => { const [tx, ty] = four([c, 46])[i]; return { x, y, tx, ty, r: 30 }; }), fogs: [...four([107, 45]), ...four([62, 88])].map(([x, y]) => ({ x, y, r: 9 })), starts: four([45, 45]).map((p, i) => ({ ...xy(p), site: i })) };
}
export const MAPS: Record<string, () => MapDef> = { harbour, coast };
