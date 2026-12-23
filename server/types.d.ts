// The few Cloudflare names the worker uses. The full package would clash with the browser's own types.
declare module 'cloudflare:workers' { export class DurableObject { constructor(ctx: unknown, env: unknown); } }
declare class WebSocketPair { 0: WebSocket; 1: WebSocket & { accept(): void } }
