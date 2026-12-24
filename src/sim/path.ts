// Finding the way. One map of distances per destination, shared by everyone going there.
import { sq } from './data';
export type Mover = 'walk' | 'swim';
const OUT = 1e9, RING = 64;
export class Paths {
  version = 0; /** Maps drawn so far, for measuring. */ made_ = 0; private made = new Map<string, Int32Array>(); private at = 0;
  constructor(readonly w: number, readonly h: number, private land: Uint8Array, private occ: Int32Array) {}
  changed() { this.version++; this.made.clear(); this.parts = null; }
  /** Which stretch of ground each cell belongs to: two cells with the same number can be walked between. 0 is shut. */
  private parts: Int32Array | null = null; private wall = new Uint8Array(0);
  private survey() {
    const { w, h, land, occ } = this, a = new Int32Array(w * h), e = new Uint8Array(w * h), q: number[] = []; let n = 0; const shut = (i: number) => land[i] === 2 || occ[i] !== 0;
    for (let s = 0; s < a.length; s++) { if (a[s] || shut(s)) continue; a[s] = ++n; q.push(s); while (q.length) { const i = q.pop()!, x = i % w, y = (i / w) | 0; for (let k = 0; k < 8; k++) { const nx = x + DX[k], ny = y + DY[k]; if (nx < 0 || ny < 0 || nx >= w || ny >= h) { e[i] = 1; continue; } const j = ny * w + nx; if (shut(j)) { e[i] = 1; continue; } if (a[j] || (k > 3 && (shut(y * w + nx) || shut(ny * w + x)))) continue; a[j] = n; q.push(j); } } }
    this.parts = a; this.wall = e; return a;
  }
  /** Can somebody here walk to that very spot? */
  joined(ax: number, ay: number, bx: number, by: number) { const { w, h } = this; if (bx < 0 || by < 0 || bx >= w || by >= h) return false; const p = this.parts ?? this.survey(), a = p[(ay | 0) * w + (ax | 0)], b = p[(by | 0) * w + (bx | 0)]; return b > 0 && (a === b || a === 0); }
  /** Distances to a cell, in tenths of a metre. Whoever is inside a building may walk out, but nobody may walk in. */
  field(cx: number, cy: number, how: Mover, limit = OUT): Int32Array {
    const { w, h, land, occ } = this; cx = Math.max(0, Math.min(w - 1, cx)); cy = Math.max(0, Math.min(h - 1, cy)); if (land[cy * w + cx] === 2) [cx, cy] = this.free(cx, cy); const key = `${how}${limit < OUT ? 'n' : 'f'}${cy * w + cx}`; let f = this.made.get(key);
    if (f) { this.made.delete(key); this.made.set(key, f); return f; }
    if (!this.parts) this.survey(); const wall = this.wall; this.made_++; if (this.made.size > 90) this.made.delete(this.made.keys().next().value!);
    f = new Int32Array(w * h).fill(OUT); const ring: number[][] = Array.from({ length: RING }, () => []), start = cy * w + cx; f[start] = 0; ring[0].push(start); let live = 1;
    const cost = (i: number, k: number) => (land[i] === 1 ? (how === 'swim' ? (k * 3) >> 2 : (k * 5) / 3 | 0) : k), shut = (i: number) => land[i] === 2 || occ[i] !== 0;
    for (let d = 0; live > 0 && d < limit; d++) {
      const b = ring[d % RING]; for (let q = 0; q < b.length; q++) {
        const i = b[q]; live--; if (f[i] !== d) continue; const x = i % w, y = (i / w) | 0, inside = shut(i);
        for (let k = 0; k < 8; k++) {
          const dx = DX[k], dy = DY[k], nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const n = ny * w + nx; if (shut(n) && !(inside && occ[n] === occ[i] && land[n] !== 2)) continue;
          if (k > 3 && !inside && (shut(y * w + nx) || shut(ny * w + x))) continue;
          const nd = d + cost(n, k > 3 ? 14 : 10) + wall[n] * 5; if (nd < f[n]) { f[n] = nd; ring[nd % RING].push(n); live++; }
        }
      } b.length = 0;
    }
    this.made.set(key, f); return f;
  }
  private free(cx: number, cy: number): [number, number] {
    const { w, h, land } = this; for (let r = 1; r < 40; r++) { let best = 1e9, bx = -1, by = -1; for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { if (x < 0 || y < 0 || x >= w || y >= h || land[y * w + x] === 2) continue; const d = sq(x - cx) + sq(y - cy); if (d < best) { best = d; bx = x; by = y; } } if (bx >= 0) return [bx, by]; } return [cx, cy];
  }
  /** The next cells of the way, nearest first. */
  trail(f: Int32Array, x: number, y: number, steps: number): number[] {
    const { w, h } = this, out: number[] = []; let i = Math.min(h - 1, Math.max(0, y | 0)) * w + Math.min(w - 1, Math.max(0, x | 0)); if (f[i] >= OUT) return out;
    while (steps-- && f[i] > 0) { let best = f[i], to = -1; const cx = i % w, cy = (i / w) | 0; for (let k = 0; k < 8; k++) { const nx = cx + DX[k], ny = cy + DY[k]; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const n = ny * w + nx; if (f[n] < best && (k < 4 || (f[cy * w + nx] < OUT && f[ny * w + cx] < OUT))) { best = f[n]; to = n; } } if (to < 0) break; out.push(i = to); } return out;
  }
  /** The next place to head for from here, a few cells along the way. */
  next(f: Int32Array, x: number, y: number): { x: number; y: number } | null { const l = this.trail(f, x, y, 3), i = l[l.length - 1]; return i === undefined ? null : { x: (i % this.w) + .5, y: ((i / this.w) | 0) + .5 }; }
}
const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
