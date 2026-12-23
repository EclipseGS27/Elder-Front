// The hosted game on Cloudflare: the built site, and one Durable Object for each room.
import { DurableObject } from 'cloudflare:workers';
import { CODE, TURN_MS, isCode, type Up } from '../src/net';
import { Room, type Link } from './room';

const IDLE = 180e3, MAX = 16; // an empty room is kept this long; sockets open at once in one room

export class Table extends DurableObject {
  private room: Room | null = null; private timer: ReturnType<typeof setInterval> | null = null; private quiet = 0; private open = 0;
  async fetch(req: Request): Promise<Response> {
    if (this.open >= MAX) return new Response('full', { status: 429 }); const code = new URL(req.url).pathname.slice(4), room = (this.room ??= new Room(code, Date.now, () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296));
    const pair = new WebSocketPair(), mine = pair[0], ws = pair[1]; ws.accept(); this.open++; this.quiet = 0; this.timer ??= setInterval(() => this.beat(), TURN_MS); let me: ReturnType<Room['hello']> = null, done = false, met = false;
    const link: Link = { send: (m) => { try { ws.send(JSON.stringify(m)); } catch { /* gone */ } }, close: () => { try { ws.close(1000, 'bye'); } catch { /* gone */ } } }, end = () => { if (done) return; done = true; this.open--; if (me) room.gone(me, link); };
    ws.addEventListener('message', (e) => { if (done || typeof e.data !== 'string' || e.data.length > 16384) return; let m: Up; try { m = JSON.parse(e.data); } catch { return; } if (m?.t === 'hello') { if (!met) { met = true; me = room.hello(link, m); } } else if (me) room.hear(me, m); });
    ws.addEventListener('close', () => { link.close(); end(); }); ws.addEventListener('error', end); return new Response(null, { status: 101, webSocket: mine } as ResponseInit);
  }
  private beat() { const r = this.room; if (!r) return; r.tick(); if (!r.empty || this.open) this.quiet = 0; else if ((this.quiet += TURN_MS) > IDLE) { clearInterval(this.timer!); this.timer = null; this.room = null; } }
}

interface Env { TABLES: { idFromName(n: string): unknown; get(id: unknown): { fetch(r: Request): Promise<Response> } }; ASSETS: { fetch(r: Request): Promise<Response> } }
export default {
  async fetch(req: Request, env: Env) {
    const { pathname } = new URL(req.url);
    if (pathname === '/api/new') { const b = crypto.getRandomValues(new Uint32Array(6)); return Response.json({ code: [...b].map((n) => CODE[n % CODE.length]).join('') }, { headers: { 'cache-control': 'no-store' } }); }
    if (pathname.startsWith('/ws/')) { const code = pathname.slice(4); return isCode(code) && req.headers.get('Upgrade') === 'websocket' ? env.TABLES.get(env.TABLES.idFromName(code)).fetch(req) : new Response('not a room', { status: 400 }); }
    return env.ASSETS.fetch(req);
  },
};
