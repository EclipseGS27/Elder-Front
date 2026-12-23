// The war table: what the land becomes when you look at all of it at once. An old sea chart, inked once for each match, and a painted
// mark for every creature. The shape says what kind it is, the dots how strong, the colour whose.
import * as THREE from 'three';
import { FACTIONS, UNITS, type BuildKind, type Faction, type UnitType } from '../src/sim/data';
import { wander, type MapDef } from '../src/sim/map';
import { U } from './ground';

/** Where creatures turn into marks, and where the land turns into the chart. */
export const FAR = { marks: [92, 118], chart: [104, 158] } as const;
export const far = (z: number, [a, b]: readonly [number, number]) => { const t = Math.max(0, Math.min(1, (z - a) / (b - a))); return t * t * (3 - 2 * t); };
const EDGE = 64, INK = '#2b1c10';

const art = (src: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
/** Metres from the nearest cell that is of a kind, counted in steps. */
function away(land: Uint8Array, w: number, h: number, kind: (v: number) => boolean) {
  const d = new Float32Array(w * h).fill(99); for (let i = 0; i < d.length; i++) if (kind(land[i])) d[i] = 0;
  const go = (x: number, y: number, dx: number, dy: number, c: number) => { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < w && b < h) d[y * w + x] = Math.min(d[y * w + x], d[b * w + a] + c); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { go(x, y, -1, 0, 1); go(x, y, 0, -1, 1); go(x, y, -1, -1, 1.41); go(x, y, 1, -1, 1.41); } for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { go(x, y, 1, 0, 1); go(x, y, 0, 1, 1); go(x, y, 1, 1, 1.41); go(x, y, -1, 1, 1.41); } return d;
}
/** The chart itself: vellum, washed seas with inked shores, hills, roads and a few warnings. */
async function ink(map: MapDef): Promise<HTMLCanvasElement> {
  const [skin] = await Promise.all([art('./hud/ui/vellum.webp'), document.fonts.load('40px "IM Fell English SC"')]), { w, h, land, solid } = map, W0 = w + EDGE * 2, H0 = h + EDGE * 2, K = 2048 / Math.max(W0, H0), W = Math.round(W0 * K), H = Math.round(H0 * K), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = '#c9ae7c'; g.fillRect(0, 0, W, H); if (skin) { g.globalAlpha = .55; g.drawImage(skin, 0, 0, W, H); g.globalAlpha = 1; }
  const sea = away(land, w, h, (v) => v === 1), dry = away(land, w, h, (v) => v !== 1), rock = away(land, w, h, (v) => v !== 2), at = (a: Float32Array, x: number, y: number) => { x = Math.max(0, Math.min(w - 1.001, x - .5)); y = Math.max(0, Math.min(h - 1.001, y - .5)); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * w + i, n = Math.min(k + w, w * h - 1), m = Math.min(k + w + 1, w * h - 1); return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[n] * (1 - u) + a[m] * u) * v; };
  const im = g.getImageData(0, 0, W, H), d = im.data, mix = (i: number, r: number, G: number, b: number, k: number) => { d[i] += (r - d[i]) * k; d[i + 1] += (G - d[i + 1]) * k; d[i + 2] += (b - d[i + 2]) * k; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x / K - EDGE, Y = y / K - EDGE, i = (y * W + x) * 4, n = wander(X * .09 + 30, Y * .09 + 12), n2 = wander(X * .6 + 3, Y * .6 + 8), out = Math.max(0, -X, -Y, X - w, Y - h), s = at(sea, X, Y) - at(dry, X, Y) + (n2 - .5) * .7, wet = out > 0 ? Math.max(0, Math.min(1, (at(dry, X, Y) > 0 ? 1 : 0) + out * .12 - .2 + (n - .5))) : Math.max(0, Math.min(1, .5 - s * 1.6)), deep = Math.min(1, Math.max(0, -s + out * .4) / 14);
    const grit = .94 + n2 * .12; d[i] *= grit * (.92 + n * .16); d[i + 1] *= grit * (.92 + n * .16); d[i + 2] *= grit * (.92 + n * .16);
    if (wet > 0) mix(i, 74 - 34 * deep, 122 - 42 * deep, 118 - 28 * deep, wet * (.56 + .22 * deep + (n - .5) * .25)); if (wet < 1 && out <= 0) { mix(i, 214, 188, 132, .3 * (1 - wet)); const n3 = wander(X * .35 + 70, Y * .35 + 5), r = at(rock, X + (n - .5) * 7 + (n3 - .5) * 5, Y + (n3 - .5) * 7 + (n2 - .5) * 2) + (n3 - .5) * 1.5; if (r > .4) mix(i, 104, 78, 52, Math.min(.4, (r - .4) * .13) * (.7 + n2 * .6)); }
    if (out <= 0) { const e = Math.abs(s); if (e < .62) mix(i, 38, 24, 14, (1 - e / .62) * .95); for (const [q, wd, k] of [[-2.1, .3, .55], [-3.9, .26, .36], [-6.2, .22, .22]] as const) { const e2 = Math.abs(s - q); if (e2 < wd) mix(i, 24, 40, 42, (1 - e2 / wd) * k); } if (s > .4 && s < 2.4 && Math.sin((X + Y) * 5.2) > .55) mix(i, 60, 38, 20, .3 * (1 - (s - .4) / 2)); }
    if (out > 0 && wet > .3) { const v = Math.sin(Y * 1.1 + Math.sin(X * .33 + Math.floor(Y / 5.7) * 2.1) * 1.4); if (v > .985 && wander(X * .12, Y * .3) > .52) mix(i, 24, 40, 42, .3); }
  } g.putImageData(im, 0, 0);
  g.translate(EDGE * K, EDGE * K); g.scale(K, K); g.lineCap = g.lineJoin = 'round'; const line = (st: string, lw: number, f: () => void, a = 1) => { g.strokeStyle = st; g.lineWidth = lw; g.globalAlpha = a; g.beginPath(); f(); g.stroke(); g.globalAlpha = 1; };
  // the compass, and the lines that run from it
  const rx = w + EDGE * .5, ry = h * .86, far_ = 900; for (let i = 0; i < 32; i++) { const a = i / 32 * 6.2832; line(i % 8 === 0 ? '#5a2412' : INK, i % 4 ? .1 : .18, () => { g.moveTo(rx, ry); g.lineTo(rx + Math.cos(a) * far_, ry + Math.sin(a) * far_); }, i % 4 ? .14 : .26); }
  const rose = (x: number, y: number, R: number) => { g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, R * .66, 0, 7); g.fillStyle = '#d8c08c'; g.fill(); line(INK, R * .03, () => g.arc(0, 0, R * .66, 0, 7)); line(INK, R * .014, () => g.arc(0, 0, R * .58, 0, 7)); for (const [n, L, off] of [[8, .62, .3927], [4, .8, .7854], [4, 1, 0]] as const) for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + off, p = [Math.cos(a) * L * R, Math.sin(a) * L * R], q = R * .13; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(p[0], p[1]); g.lineTo(Math.cos(a + s * .55) * q, Math.sin(a + s * .55) * q); g.closePath(); g.fillStyle = s > 0 ? (n === 4 && !off ? '#7a2a16' : INK) : '#ead5a2'; g.fill(); line(INK, R * .012, () => { g.moveTo(0, 0); g.lineTo(p[0], p[1]); g.lineTo(Math.cos(a + s * .55) * q, Math.sin(a + s * .55) * q); g.closePath(); }); } } g.beginPath(); g.arc(0, 0, R * .07, 0, 7); g.fillStyle = '#b8862e'; g.fill(); g.restore(); }; rose(rx, ry, 17);
  // hills where the rock is, drawn the old way: a peak, and hatching on its dark side
  for (let y = 5; y < h - 3; y += 4.4) for (let x = 4; x < w - 3; x += 5.2) { const X = x + (wander(x * .7, y * .9) - .5) * 5, Y = y + (wander(x * .9 + 40, y * .7) - .5) * 4, i = (Y | 0) * w + (X | 0); if (land[i] !== 2 || solid[i] || at(rock, X, Y) < 1.1) continue; const S = Math.min(4.2, 1.6 + at(rock, X, Y) * .5); g.beginPath(); g.moveTo(X - S, Y + S * .4); g.quadraticCurveTo(X - S * .3, Y - S * .3, X, Y - S); g.quadraticCurveTo(X + S * .4, Y - S * .1, X + S, Y + S * .4); g.fillStyle = '#c4a572'; g.fill(); line(INK, .3, () => { g.moveTo(X - S, Y + S * .4); g.quadraticCurveTo(X - S * .3, Y - S * .3, X, Y - S); g.quadraticCurveTo(X + S * .4, Y - S * .1, X + S, Y + S * .4); }); for (let k = 1; k < 5; k++) line(INK, .17, () => { g.moveTo(X + S * .13 * k, Y - S * (1 - k * .22)); g.lineTo(X + S * (.02 + .16 * k), Y + S * .34); }, .7); }
  g.setLineDash([1.5, 1.1]); for (const l of map.roads) line('#4a2f18', .5, () => l.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))), .75); g.setLineDash([]);
  for (const b of map.bridges) { const a = [b.x - b.ux * b.len * .52, b.y - b.uy * b.len * .52], z = [b.x + b.ux * b.len * .52, b.y + b.uy * b.len * .52], n = b.wide * .32; g.lineCap = 'butt'; line('#d9bf88', n * 2, () => { g.moveTo(a[0], a[1]); g.lineTo(z[0], z[1]); }); for (const s of [-1, 1]) line(INK, .42, () => { g.moveTo(a[0] - b.uy * n * s, a[1] + b.ux * n * s); g.lineTo(z[0] - b.uy * n * s, z[1] + b.ux * n * s); }); for (let i = 1; i < b.len / 1.4; i++) { const k = i * 1.4 / b.len, x = a[0] + (z[0] - a[0]) * k, y = a[1] + (z[1] - a[1]) * k; line(INK, .16, () => { g.moveTo(x - b.uy * n, y + b.ux * n); g.lineTo(x + b.uy * n, y - b.ux * n); }, .6); } g.lineCap = 'round'; }
  for (const p of map.props) { const a = Math.max(1.6, Math.min(3.4, p.w * .5)), y = p.y + 1; g.fillStyle = '#dcc592'; g.fillRect(p.x - a, y - a * .9, a * 2, a * 1.1); line(INK, .26, () => g.rect(p.x - a, y - a * .9, a * 2, a * 1.1)); g.beginPath(); g.moveTo(p.x - a * 1.25, y - a * .9); g.lineTo(p.x, y - a * 2); g.lineTo(p.x + a * 1.25, y - a * .9); g.closePath(); g.fillStyle = '#8a4326'; g.fill(); line(INK, .26, () => { g.moveTo(p.x - a * 1.25, y - a * .9); g.lineTo(p.x, y - a * 2); g.lineTo(p.x + a * 1.25, y - a * .9); g.closePath(); }); }
  // what waits off the edge of it
  const arm = (x: number, y: number, S: number, turn: number, flip: number) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(S * flip, S); for (const [st, lw] of [[INK, 1.9], ['#6f7d63', 1.45]] as const) { g.strokeStyle = st; for (let i = 0; i < 26; i++) { const p = (t: number) => { const a = t * 5.4; return [Math.sin(a) * (1 - t) * 3.4 + t * 5, -t * 11 + Math.cos(a * 1.1) * (1 - t) * 1.2]; }, [ax, ay] = p(i / 26), [bx, by] = p((i + 1) / 26); g.lineWidth = lw * (1 - i / 29); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); } } g.restore(); };
  for (const [x, y, S] of [[-34, h * .3, 1.7], [w * .3, -26, 1.4], [w * .72, h + 40, 1.6]]) { for (let i = -2; i <= 2; i++) arm(x + i * 4.6 * S, y + Math.abs(i) * 1.6, S * (1 - Math.abs(i) * .14), i * .2, i < 0 ? -1 : 1); for (let k = 0; k < 3; k++) line('#23403f', .3, () => g.ellipse(x, y + 2 + k * 1.3, 15 * S - k * 3, 1.6, 0, .15 + k * .2, 3 - k * .2), .7); }
  g.textAlign = 'center'; g.fillStyle = INK; g.globalAlpha = .82; g.font = `${h * .062}px "IM Fell English SC"`; g.fillText(map.name, w * .5, h * 1.062); g.globalAlpha = 1;
  // the ruled border
  const B = 9, bx = -EDGE + B, by = -EDGE + B, bw = W0 - B * 2, bh = H0 - B * 2; line(INK, .7, () => g.rect(bx, by, bw, bh)); line(INK, .3, () => g.rect(bx + 3.4, by + 3.4, bw - 6.8, bh - 6.8)); g.fillStyle = INK; for (let i = 0; i * 10 < bw; i++) if (i % 2) { const q = Math.min(10, bw - i * 10); g.fillRect(bx + i * 10, by + .9, q, 1.7); g.fillRect(bx + i * 10, by + bh - 2.6, q, 1.7); } for (let i = 0; i * 10 < bh; i++) if (i % 2) { const q = Math.min(10, bh - i * 10); g.fillRect(bx + .9, by + i * 10, 1.7, q); g.fillRect(bx + bw - 2.6, by + i * 10, 1.7, q); } return c;
}
/** The chart laid over the land. Corruption soaks into it like spilled ink, and what nobody watches lies in shadow. */
export class Chart {
  mesh: THREE.Mesh; private m: THREE.ShaderMaterial; private tex?: THREE.CanvasTexture; private gone = false;
  constructor(map: MapDef) {
    this.m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { ...U, sheet: { value: null }, k: { value: 0 }, edge: { value: EDGE } }, vertexShader: 'varying vec2 at; void main(){ vec4 w = modelMatrix*vec4(position, 1.); at = w.xz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec2 at; uniform sampler2D sheet, vis, stain, grain; uniform vec2 size; uniform float k, edge, now;
        void main(){ vec2 q = (at + edge)/(size + edge*2.), u = at/size, ins = step(vec2(0.), u)*step(u, vec2(1.)); float in_ = ins.x*ins.y; vec2 m = step(vec2(0.), q)*step(q, vec2(1.)); float n = texture2D(grain, at*.031).r, n2 = texture2D(grain, at*.13).r;
          vec3 c = pow(texture2D(sheet, q).rgb, vec3(2.2)); vec4 s = texture2D(stain, clamp(u, .001, .999))*in_; vec3 hue = s.rgb/max(s.a, .02); float a = s.a + (n - .5)*.4 + (n2 - .5)*.16, soak = smoothstep(.22, .55, a), rim = smoothstep(.2, .34, a)*smoothstep(.56, .38, a), hatch = smoothstep(.35, .7, sin((at.x - at.y)*2.1)*.5 + .5);
          float lum = dot(c, vec3(.3, .55, .15)); c = mix(c, hue*(.05 + lum*1.02) + c*.24, soak*(.55 + .16*hatch)); c = mix(c, hue*.5 + .02, rim*.75);
          float seen = mix(1., clamp((texture2D(vis, clamp(u, .003, .997)).r - .48)/.52, 0., 1.), in_); c = mix(c*vec3(.34, .38, .46), c, smoothstep(-.1, .8, seen + (n - .5)*.3*seen*(1. - seen)*4.));
          vec3 wood = vec3(.022, .012, .007)*(.6 + n*.9); c = mix(wood, c, m.x*m.y); gl_FragColor = vec4(c*1.02, k);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(map.w + 1600, map.h + 1600).rotateX(-Math.PI / 2), this.m); this.mesh.position.set(map.w / 2, .02, map.h / 2); this.mesh.renderOrder = 40; this.mesh.visible = false; this.mesh.frustumCulled = false;
    void ink(map).then((c) => { if (this.gone) return; this.tex = new THREE.CanvasTexture(c); this.tex.flipY = false; this.tex.anisotropy = 8; this.m.uniforms.sheet.value = this.tex; });
  }
  /** How much of it shows, 0 to 1. Returns what it managed. */
  show(k: number) { if (!this.tex) k = 0; this.m.uniforms.k.value = k; this.mesh.visible = k > .002; return k; }
  dispose() { this.gone = true; this.tex?.dispose(); this.m.dispose(); this.mesh.geometry.dispose(); }
}

// ---------------------------------------------------------------- marks
type Shape = 'disc' | 'blade' | 'eye' | 'wing' | 'bulk' | 'star' | 'drop';
const KIND: Record<UnitType, Shape> = { Acolyte: 'disc', Pilgrim: 'disc', Cell: 'drop', HighPriest: 'eye', DeepOne: 'blade', Ghoul: 'blade', Undead: 'blade', Nightgaunt: 'wing', Fungi: 'wing', Byakhee: 'wing', FlyingPolyp: 'wing', HuntingHorror: 'wing', Shoggoth: 'bulk', Starspawn: 'bulk', DarkYoung: 'bulk', KingInYellow: 'eye', Cthulhu: 'star', Nyarlathotep: 'star', ShubNiggurath: 'star', Hastur: 'star' };
export const SHAPES: [Shape, string][] = [['disc', 'Cultist'], ['blade', 'Fighter'], ['bulk', 'Big creature'], ['wing', 'Flyer'], ['eye', 'Caster'], ['star', 'God']];
const poly = (g: CanvasRenderingContext2D, p: number[][], S: number) => { p.forEach(([x, y], i) => (i ? g.lineTo(x * S, y * S) : g.moveTo(x * S, y * S))); g.closePath(); };
function outline(g: CanvasRenderingContext2D, s: Shape | 'house' | 'heart' | 'tower' | 'gate', S: number) {
  g.beginPath(); if (s === 'gate') { g.arc(0, 0, S * .9, 0, 6.2832); g.closePath(); g.moveTo(S * .46, 0); g.arc(0, 0, S * .46, 0, 6.2832, true); g.closePath(); } else if (s === 'disc') g.arc(0, 0, S * .62, 0, 7); else if (s === 'drop') { g.moveTo(0, -S * .8); g.quadraticCurveTo(S * .8, S * .2, 0, S * .62); g.quadraticCurveTo(-S * .8, S * .2, 0, -S * .8); g.closePath(); } else if (s === 'blade') { g.moveTo(-S * .74, -S * .62); g.quadraticCurveTo(0, -S * .84, S * .74, -S * .62); g.quadraticCurveTo(S * .7, S * .22, 0, S * .84); g.quadraticCurveTo(-S * .7, S * .22, -S * .74, -S * .62); g.closePath(); }
  else if (s === 'wing') { g.moveTo(0, -S * .5); g.quadraticCurveTo(S * .5, -S * .95, S * 1.06, -S * .42); g.quadraticCurveTo(S * .78, -S * .3, S * .68, S * .1); g.quadraticCurveTo(S * .4, -S * .06, 0, S * .74); g.quadraticCurveTo(-S * .4, -S * .06, -S * .68, S * .1); g.quadraticCurveTo(-S * .78, -S * .3, -S * 1.06, -S * .42); g.quadraticCurveTo(-S * .5, -S * .95, 0, -S * .5); g.closePath(); }
  else if (s === 'bulk') poly(g, [0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * 1.0472) * .92, Math.sin(i * 1.0472) * .84]), S); else if (s === 'eye') poly(g, [[0, -.9], [.8, 0], [0, .9], [-.8, 0]], S);
  else if (s === 'star') poly(g, Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? .64 : i % 4 ? .84 : 1.04; return [Math.sin(i * .3927) * r, -Math.cos(i * .3927) * r]; }), S); else if (s === 'heart') { g.moveTo(0, S * .8); g.bezierCurveTo(-S * 1.3, -S * .1, -S * .7, -S * 1.05, 0, -S * .4); g.bezierCurveTo(S * .7, -S * 1.05, S * 1.3, -S * .1, 0, S * .8); g.closePath(); } else if (s === 'tower') poly(g, [[-.5, .7], [-.4, -.35], [-.62, -.35], [-.62, -.75], [-.25, -.75], [-.25, -.55], [.25, -.55], [.25, -.75], [.62, -.75], [.62, -.35], [.4, -.35], [.5, .7]], S); else poly(g, [[-.7, .66], [-.7, -.1], [-.86, -.1], [0, -.86], [.86, -.1], [.7, -.1], [.7, .66]], S);
}
const made = new Map<string, HTMLCanvasElement>();
/** One painted mark: ink, a gilt or iron rim, a wash of the owner's colour with light from above. */
function mark(key: string, shape: Parameters<typeof outline>[1], color: string, px: number, dots: number, own: boolean) {
  let c = made.get(key); if (c) return c; c = document.createElement('canvas'); const D = 2, z = Math.ceil(px * 2.5) * D; c.width = c.height = z; const g = c.getContext('2d')!; g.translate(z / 2, z / 2 - px * .12 * D); g.lineJoin = 'round'; const S = px * D * .86, base = new THREE.Color(color), css = (k: number, w = 0) => `#${base.clone().multiplyScalar(k).lerp(new THREE.Color('#fff'), w).getHexString()}`;
  g.shadowColor = '#000b'; g.shadowBlur = px * .24 * D; g.shadowOffsetY = px * .1 * D; outline(g, shape, S); g.fillStyle = '#150d07'; g.strokeStyle = '#150d07'; g.lineWidth = S * .42; g.stroke(); g.fill(); g.shadowColor = 'transparent';
  const rim = g.createLinearGradient(0, -S, 0, S); for (const [k, q] of own ? [[0, '#fff0b8'], [.4, '#cf9f45'], [1, '#6a4416']] as const : [[0, '#b9b4aa'], [.45, '#6d675e'], [1, '#2f2a25']] as const) rim.addColorStop(k, q); outline(g, shape, S); g.strokeStyle = rim; g.lineWidth = S * .25; g.stroke();
  outline(g, shape, S); const f = g.createLinearGradient(0, -S, 0, S); f.addColorStop(0, css(1, .32)); f.addColorStop(.45, css(.85)); f.addColorStop(1, css(.3)); g.fillStyle = f; g.fill(); g.save(); outline(g, shape, S); g.clip(); for (let i = 0; i < 40; i++) { const a = wander(i * 3.7, 2) * 2 - 1, b = wander(9, i * 2.9) * 2 - 1; g.strokeStyle = i % 2 ? '#ffffff16' : '#00000020'; g.lineWidth = S * .09; g.beginPath(); g.moveTo((a - .5) * S, b * S); g.lineTo((a + .5) * S, (b - .25) * S); g.stroke(); } g.restore(); outline(g, shape, S * .97); g.strokeStyle = '#150d07'; g.lineWidth = S * .06; g.stroke();
  g.fillStyle = '#fff6d8'; g.strokeStyle = '#150d07'; g.lineWidth = S * .1; if (shape === 'eye' || shape === 'star') { const R = S * .34; g.beginPath(); g.moveTo(-R, 0); g.quadraticCurveTo(0, -R * 1.1, R, 0); g.quadraticCurveTo(0, R * 1.1, -R, 0); g.stroke(); g.fill(); g.beginPath(); g.arc(0, 0, R * .36, 0, 7); g.fillStyle = '#150d07'; g.fill(); }
  for (let i = 0; i < dots; i++) { const y = shape === 'eye' || shape === 'star' ? S * .5 : shape === 'wing' ? -S * .1 : -S * .02, x = (i - (dots - 1) / 2) * S * .4; g.beginPath(); g.arc(x, y, S * .135, 0, 7); g.fillStyle = '#fff6d8'; g.stroke(); g.fill(); } made.set(key, c); return c;
}
export const shapePic = (s: Shape) => mark(`how${s}`, s, '#7a5a34', 13, s === 'blade' || s === 'bulk' || s === 'wing' ? 1 : 0, true).toDataURL();
/** Over the head of everyone running home. */
export const runMark = () => mark('run', 'wing', '#f2ead2', 9, 0, true);
const hueOf = (f: Faction | null) => (f ? FACTIONS[f].color : '#c8c2b0');
/** Half its width on screen, and the picture. */
export function unitMark(t: UnitType, f: Faction | null, own: boolean): [HTMLCanvasElement, number] { const d = UNITS[t], s = KIND[t], px = s === 'star' ? 23 : s === 'disc' || s === 'drop' ? 8.5 : 10 + Math.min(6, d.sup) * .85, dots = s === 'star' || s === 'disc' || s === 'drop' ? 0 : d.sup >= 6 ? 3 : d.sup >= 3 ? 2 : 1; const c = mark(`${t}${f}${own}`, s, hueOf(f), px, t === 'HighPriest' ? 0 : dots, own); return [c, c.width / 4]; }
export function gateMark(f: Faction | null, own: boolean): [HTMLCanvasElement, number] { const c = mark(`g${f}${own}`, 'gate', hueOf(f), 13, 0, own); return [c, c.width / 4]; }
export function houseMark(k: BuildKind, f: Faction, own: boolean): [HTMLCanvasElement, number] { const s = k === 'heart' ? 'heart' : k === 'ward' || k === 'eye' ? 'tower' : k === 'altar' ? 'star' : 'house', c = mark(`b${k}${f}${own}`, s, hueOf(f), k === 'heart' ? 17 : s === 'tower' ? 9 : 12.5, 0, own); return [c, c.width / 4]; }
