// The maps. A grid of 1 metre cells: 0 land, 1 water, 2 rock. Both maps are the same when turned round, so no seat is better.
export interface MapDef { id: string; name: string; seats: number; about: string; w: number; h: number; land: Uint8Array; sites: { x: number; y: number }[]; starts: { x: number; y: number; site: number }[] }
type P = [number, number];
const segD = (x: number, y: number, [ax, ay]: P, [bx, by]: P) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), px = ax + dx * t - x, py = ay + dy * t - y; return Math.sqrt(px * px + py * py); };
function paint(w: number, h: number, wet: (x: number, y: number) => boolean, rocks: [number, number, number][], sites: P[], starts: P[]) {
  const land = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const cx = x + .5, cy = y + .5; let v = wet(cx, cy) ? 1 : 0;
    for (const [rx, ry, r] of rocks) { const d = Math.sqrt((cx - rx) ** 2 + (cy - ry) ** 2) + (((x * 7 + y * 13) % 5) - 2) * .22; if (d < r) v = 2; }
    if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) v = 2;
    for (const [sx, sy] of sites) if (Math.sqrt((cx - sx) ** 2 + (cy - sy) ** 2) < 9) v = 0;
    for (const [sx, sy] of starts) if (Math.sqrt((cx - sx) ** 2 + (cy - sy) ** 2) < 17) v = v === 2 && !(x < 2 || y < 2 || x >= w - 2 || y >= h - 2) ? 0 : v;
    land[y * w + x] = v;
  }
  return land;
}
const xy = ([x, y]: P) => ({ x, y });

function harbour(): MapDef {
  const w = 170, h = 100, turn = (p: P[]): P[] => p.map(([x, y]) => [w - x, h - y]);
  const river: P[] = [[0, 8], [40, 24], [85, 50], [130, 76], [170, 92]], fords: P[] = [[62, 37], [108, 63]];
  const near: P[] = [[24, 78], [62, 80], [34, 11]], sites: P[] = [...near, ...turn(near), [85, 50]], starts: P[] = [[24, 78]];
  const wet = (x: number, y: number) => { let d = 99; for (let i = 1; i < river.length; i++) d = Math.min(d, segD(x, y, river[i - 1], river[i])); return d < 7.5 && !fords.some(([a, b]) => Math.abs((x - a) * .87 + (y - b) * .5) < 4) && Math.sqrt((x - 85) ** 2 + (y - 50) ** 2) > 10; };
  const half: [number, number, number][] = [[45, 62, 3.5], [78, 74, 3], [14, 46, 5], [52, 93, 3.5], [98, 88, 4], [12, 30, 3]], rocks = [...half, ...half.map(([x, y, r]) => [w - x, h - y, r] as [number, number, number])];
  const all = [...starts, ...turn(starts)];
  return { id: 'harbour', name: 'Drowned Harbour', seats: 2, about: 'A river splits two shores. Three middle Gates decide the match.', w, h, land: paint(w, h, wet, rocks, sites, all), sites: sites.map(xy), starts: [{ ...xy([33, 70]), site: 0 }, { ...xy([w - 33, h - 70]), site: 3 }] };
}
function coast(): MapDef {
  const n = 240, c = n / 2, rot = ([x, y]: P): P => [n - y, x], four = (p: P): P[] => { const o = [p]; for (let i = 0; i < 3; i++) o.push(rot(o[i])); return o; };
  const home = four([34, 34]), second = four([76, 30]), mid = four([c, 36]), sites: P[] = [...home, ...second, ...mid, [c, c]];
  const bank = four([70, 70]), wet = (x: number, y: number) => {
    const d = Math.sqrt((x - c) ** 2 + (y - c) ** 2); if (d > 40 && d < 54 && Math.min(Math.abs(x - c), Math.abs(y - c)) > 9) return true;                // a ring of water round the ruined city, with four causeways
    return bank.some(([a, b]) => segD(x, y, [a, b], [a < c ? 6 : n - 6, b < c ? 6 : n - 6]) < 6 && Math.sqrt((x - (a < c ? 34 : n - 34)) ** 2 + (y - (b < c ? 34 : n - 34)) ** 2) > 15);
  };
  const rocks = ([[100, 62, 4], [52, 66, 4], [96, 20, 4], [24, 88, 4.5], [104, 98, 3], [14, 60, 3.5]] as [number, number, number][]).flatMap(([x, y, r]) => four([x, y]).map(([a, b]) => [a, b, r] as [number, number, number]));
  return { id: 'coast', name: 'Black Coast', seats: 4, about: 'Four corners, thirteen Gates and a ruined city in the middle.', w: n, h: n, land: paint(n, n, wet, rocks, sites, home), sites: sites.map(xy), starts: four([45, 45]).map((p, i) => ({ ...xy(p), site: i })) };
}
export const MAPS: Record<string, () => MapDef> = { harbour, coast };
