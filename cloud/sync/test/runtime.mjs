// Just enough of the Cloudflare runtime to run worker.js in Node: objects with SQLite, alarms and WebSockets.
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

export const clock = { now: 1_800_000_000_000 };
Date.now = () => clock.now;

globalThis.DurableObject = class { constructor(ctx, env) { this.ctx = ctx; this.env = env; } };
globalThis.WebSocketRequestResponsePair = class {};
class Socket {
  constructor() { this.readyState = 1; this.got = []; }
  send(text) { if (this.readyState !== 1) throw new Error('closed'); this.peer.got.push(JSON.parse(text)); }
  close(code) { if (this.readyState === 1) { this.readyState = 3; this.code = this.peer.code = code; } }
}
globalThis.WebSocketPair = class { constructor() { const a = new Socket(); const b = new Socket(); a.peer = b; b.peer = a; this[0] = a; this[1] = b; } };
const NodeResponse = globalThis.Response;
globalThis.Response = class extends NodeResponse {
  constructor(body, init = {}) {
    if (init.status === 101) { super(null); Object.defineProperty(this, 'status', { value: 101 }); this.webSocket = init.webSocket; } else super(body, init);
  }
};

const source = readFileSync(new URL('../worker.js', import.meta.url), 'utf8').replace(/^import .*'cloudflare:workers';$/m, '')
  .replace("'./page.js'", `'${new URL('../page.js', import.meta.url)}'`);
const { default: worker, Box, LIMITS } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
export { LIMITS };

class Storage {
  constructor() {
    this.clear(); this.alarm = null;
    this.sql = { exec: (q, ...p) => {
      const rows = this.db.prepare(q).all(...(/\?\d/.test(q) ? p : []));
      return { toArray: () => rows, one: () => { if (rows.length !== 1) throw new Error('one'); return rows[0]; }, [Symbol.iterator]: () => rows[Symbol.iterator]() };
    } };
  }
  clear() { this.db = new DatabaseSync(':memory:'); this.kv = new Map(); }
  async get(k) { return this.kv.get(k); }
  async put(k, v) { this.kv.set(k, structuredClone(v)); }
  async deleteAll() { this.clear(); }
  async getAlarm() { return this.alarm; }
  async setAlarm(t) { this.alarm = t; }
  async deleteAlarm() { this.alarm = null; }
}

/** Fresh service. */
export const service = () => {
  const env = { JURISDICTION: 'eu' };
  const all = [];
  const namespace = (Class) => {
    const objects = new Map();
    const get = (name) => {
      if (!objects.has(name)) {
        const sockets = [];
        const o = { storage: new Storage(), name, sockets };
        o.ctx = { storage: o.storage, setWebSocketAutoResponse() {}, getTags: (ws) => ws.tags,
          acceptWebSocket(ws, tags) { ws.tags = tags; ws.box = o; sockets.push(ws); },
          getWebSockets: (tag) => sockets.filter((ws) => ws.readyState === 1 && (!tag || ws.tags.includes(tag))) };
        // The object leaves memory between calls: only what it stored counts
        o.wake = () => new Class(o.ctx, env);
        objects.set(name, o); all.push(o);
      }
      const o = objects.get(name);
      return new Proxy({}, { get: (_, method) => (...args) => o.wake()[method](...args) });
    };
    return { objects, jurisdiction: (j) => { if (j !== 'eu') throw new Error(j); return { idFromName: (n) => n, get }; } };
  };
  env.BOX = namespace(Box);
  const call = (path, init) => worker.fetch(new Request(`https://x${path}`, init), env);
  return {
    env, all, call,
    post: async (path, data) => { const r = await call(path, { method: 'POST', body: JSON.stringify(data) }); return { status: r.status, ...await r.json() }; },
    connect: async (box, token) => {
      const r = await call(`/v1/box/${box}`, { headers: { upgrade: 'websocket', authorization: `Bearer ${token}` } });
      if (r.status !== 101) return r.status;
      const ws = r.webSocket;
      return { ws, say: (m) => ws.peer.box.wake().webSocketMessage(ws.peer, typeof m === 'string' ? m : JSON.stringify(m)), take: () => ws.got.splice(0),
        leave: () => { ws.close(1000); ws.peer.readyState = 3; ws.peer.box.wake().webSocketClose(ws.peer, 1000); } };
    },
    /** Let time pass; alarms go off when they are due. */
    pass: async (ms) => {
      const end = clock.now + ms;
      for (;;) {
        const due = all.filter((o) => o.storage.alarm !== null && o.storage.alarm <= end).sort((x, y) => x.storage.alarm - y.storage.alarm)[0];
        if (!due) break;
        clock.now = Math.max(clock.now, due.storage.alarm); due.storage.alarm = null;
        await due.wake().alarm();
      }
      clock.now = end;
    },
  };
};
