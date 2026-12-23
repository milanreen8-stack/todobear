var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.js
import { DurableObject } from "cloudflare:workers";
var MINUTE = 6e4;
var DAY = 24 * 60 * MINUTE;
var LIMITS = {
  message: 256 * 1024,
  // characters of d
  waiting: 5e3,
  // messages waiting for one household
  waitingSize: 8 * 1024 * 1024,
  before: 20,
  // the same before the two are paired
  beforeSize: 64 * 1024,
  keep: 30 * DAY,
  invite: 60 * MINUTE,
  idle: 180 * DAY,
  // mailbox nobody connected to
  places: 12
  // tries to find a free place
};
var HASH = /^[0-9a-f]{64}$/;
var PLACE = /^\d{3}$/;
var BOX = /^[0-9a-f]{32}$/;
var json = /* @__PURE__ */ __name((data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", ...headers }
}), "json");
var hex = /* @__PURE__ */ __name((bytes) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join(""), "hex");
var sha256 = /* @__PURE__ */ __name(async (text) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))), "sha256");
var other = /* @__PURE__ */ __name((role) => role === "a" ? "b" : "a", "other");
var object = /* @__PURE__ */ __name((env, ns, name) => {
  const sub = env.JURISDICTION ? ns.jurisdiction(env.JURISDICTION) : ns;
  return sub.get(sub.idFromName(name));
}, "object");
var Place = class extends DurableObject {
  static {
    __name(this, "Place");
  }
  async take(box, until) {
    const now = await this.ctx.storage.get("box");
    if (now && now.until > Date.now()) return false;
    await this.ctx.storage.put("box", { box, until });
    await this.ctx.storage.setAlarm(until);
    return true;
  }
  async find() {
    const now = await this.ctx.storage.get("box");
    return now && now.until > Date.now() ? now.box : null;
  }
  async free(box) {
    if ((await this.ctx.storage.get("box"))?.box === box) await this.alarm();
  }
  async alarm() {
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }
};
var Box = class extends DurableObject {
  static {
    __name(this, "Box");
  }
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.meta = {};
    if (this.sql.exec("SELECT 1 FROM sqlite_master WHERE name = 'meta'").toArray().length) this.read();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  read() {
    this.meta = Object.fromEntries(this.sql.exec("SELECT k, v FROM meta").toArray().map((r) => [r.k, JSON.parse(r.v)]));
    this.load = null;
  }
  set(k, v) {
    if (this.meta[k] === v) return;
    this.meta[k] = v;
    this.sql.exec("INSERT INTO meta (k, v) VALUES (?1, ?2) ON CONFLICT (k) DO UPDATE SET v = excluded.v", k, JSON.stringify(v));
  }
  /** What waits per household: [messages, characters]. Counted once after waking up, then kept in step. */
  waiting(role) {
    if (!this.load) {
      this.load = { a: [0, 0], b: [0, 0] };
      for (const r of this.sql.exec("SELECT role, COUNT(*) AS n, SUM(LENGTH(d)) AS size FROM msg GROUP BY role")) this.load[r.role] = [r.n, r.size];
    }
    return this.load[role];
  }
  async wipe() {
    for (const ws of this.ctx.getWebSockets()) ws.close(4404, "gone");
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    this.meta = {};
    this.load = null;
  }
  async open(box, place, until, h) {
    if (this.meta.a) return false;
    this.sql.exec("CREATE TABLE meta (k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID");
    this.sql.exec("CREATE TABLE msg (s INTEGER PRIMARY KEY, role TEXT NOT NULL, at INTEGER NOT NULL, d TEXT NOT NULL)");
    this.set("box", box);
    this.set("place", place);
    this.set("until", until);
    this.set("a", h);
    await this.ctx.storage.setAlarm(until);
    return true;
  }
  /** The other household found the place. Until the two are paired, a later one takes over (a wrong code before it). */
  join(h) {
    if (!this.meta.a || this.meta.paired || this.meta.until <= Date.now()) return false;
    for (const ws of this.ctx.getWebSockets("b")) ws.close(4409, "replaced");
    this.sql.exec("DELETE FROM msg");
    this.load = null;
    this.set("b", h);
    return true;
  }
  async fetch(request) {
    const token = /^Bearer ([\x21-\x7e]{16,200})$/.exec(request.headers.get("authorization") || "")?.[1];
    if (!this.meta.a) return json({ error: "not_found" }, 404);
    const h = token ? await sha256(token) : "";
    const role = h && h === this.meta.a ? "a" : h && h === this.meta.b ? "b" : null;
    if (!role) return json({ error: "forbidden" }, 403);
    if (this.meta.ended === role) return json({ error: "ended" }, 410);
    for (const ws of this.ctx.getWebSockets(role)) ws.close(4409, "replaced");
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [role]);
    if (Date.now() - (this.meta.seen || 0) > DAY) this.set("seen", Date.now());
    const say = /* @__PURE__ */ __name((m) => server.send(JSON.stringify(m)), "say");
    say({ t: "peer", on: this.sockets(other(role)).length ? 1 : 0 });
    if (this.meta[`gap_${role}`]) {
      say({ t: "gap" });
      this.set(`gap_${role}`, 0);
    }
    for (const r of this.sql.exec("SELECT s, d FROM msg WHERE role = ?1 ORDER BY s", role)) say({ t: "msg", s: r.s, d: r.d });
    if (this.meta.ended && !this.waiting(role)[0]) await this.over(role);
    else this.tell(other(role), { t: "peer", on: 1 });
    return new Response(null, { status: 101, webSocket: client });
  }
  /** Open connections of a household. One that is closing still shows up in getWebSockets. */
  sockets(role) {
    return this.ctx.getWebSockets(role).filter((ws) => ws.readyState === WebSocket.OPEN);
  }
  tell(role, m) {
    for (const ws of this.sockets(role)) ws.send(JSON.stringify(m));
  }
  /** The other household ended it and everything arrived: say so and delete the mailbox. */
  async over(role) {
    this.tell(role, { t: "ended" });
    await this.wipe();
  }
  async webSocketMessage(ws, raw) {
    const role = this.ctx.getTags(ws)[0];
    if (typeof raw !== "string" || raw.length > LIMITS.message + 200) {
      ws.close(1009, "too big");
      return;
    }
    if (!this.meta.a) return;
    let m;
    try {
      m = JSON.parse(raw);
    } catch {
      m = null;
    }
    if (m?.t === "put") await this.put(ws, role, m);
    else if (m?.t === "ack" && Number.isInteger(m.s)) await this.ack(role, m.s);
    else if (m?.t === "pair" && role === "a" && this.meta.b && !this.meta.paired) await this.pair();
    else if (m?.t === "end") await this.end(role);
  }
  async put(ws, role, m) {
    const no = /* @__PURE__ */ __name((e) => ws.send(JSON.stringify({ t: "err", n: m.n, e })), "no");
    if (!Number.isInteger(m.n) || typeof m.d !== "string" || !m.d || m.d.length > LIMITS.message) {
      no("bad");
      return;
    }
    if (this.meta.ended) {
      no("ended");
      return;
    }
    if (this.env.PUTS && !(await this.env.PUTS.limit({ key: this.meta.box })).success) {
      no("slow");
      return;
    }
    const to = other(role);
    const w = this.waiting(to);
    const [most, size] = this.meta.paired ? [LIMITS.waiting, LIMITS.waitingSize] : [LIMITS.before, LIMITS.beforeSize];
    if (w[0] >= most || w[1] + m.d.length > size) {
      if (!this.meta.paired) {
        no("full");
        return;
      }
      this.sql.exec("DELETE FROM msg WHERE role = ?1", to);
      w[0] = w[1] = 0;
      this.set(`gap_${to}`, 1);
      this.tell(to, { t: "gap" });
    }
    const now = Date.now();
    const { s } = this.sql.exec("INSERT INTO msg (role, at, d) VALUES (?1, ?2, ?3) RETURNING s", to, now, m.d).one();
    w[0] += 1;
    w[1] += m.d.length;
    if (this.meta.paired) {
      const alarm = await this.ctx.storage.getAlarm();
      if (alarm === null || alarm > now + LIMITS.keep) await this.ctx.storage.setAlarm(now + LIMITS.keep);
    }
    this.tell(to, { t: "msg", s, d: m.d });
    ws.send(JSON.stringify({ t: "ok", n: m.n }));
  }
  async ack(role, s) {
    const gone = this.sql.exec("DELETE FROM msg WHERE s = ?1 AND role = ?2 RETURNING LENGTH(d) AS size", s, role).toArray();
    if (gone.length && this.load) {
      this.load[role][0] -= 1;
      this.load[role][1] -= gone[0].size;
    }
    if (this.meta.ended === other(role) && !this.waiting(role)[0]) await this.over(role);
  }
  async pair() {
    this.set("paired", 1);
    this.set("seen", Date.now());
    await this.ctx.storage.setAlarm(Date.now() + LIMITS.idle);
    await object(this.env, this.env.PLACE, this.meta.place).free(this.meta.box);
  }
  async end(role) {
    if (!this.meta.paired || this.meta.ended === other(role)) {
      if (!this.meta.paired && role === "b") {
        this.set("b", "");
        return;
      }
      if (!this.meta.paired) await object(this.env, this.env.PLACE, this.meta.place).free(this.meta.box);
      await this.wipe();
      return;
    }
    if (this.meta.ended) return;
    this.set("ended", role);
    const to = other(role);
    if (this.sockets(to).length && !this.waiting(to)[0]) await this.over(to);
  }
  webSocketClose(ws, code) {
    this.left(ws, code);
  }
  webSocketError(ws) {
    this.left(ws);
  }
  left(ws, code) {
    const role = this.ctx.getTags(ws)[0];
    try {
      ws.close(code === 1005 || code === 1006 || !code ? 1e3 : code, "bye");
    } catch {
    }
    if (!this.sockets(role).some((x) => x !== ws)) this.tell(other(role), { t: "peer", on: 0 });
  }
  /** Clean up: invitation run out, messages too old, mailbox not used any more. */
  async alarm() {
    const now = Date.now();
    if (!this.meta.a) return;
    if (!this.meta.paired) {
      await this.wipe();
      return;
    }
    if (this.ctx.getWebSockets().length) this.set("seen", now);
    if (now - (this.meta.seen || 0) >= LIMITS.idle) {
      await this.wipe();
      return;
    }
    for (const r of this.sql.exec("SELECT DISTINCT role FROM msg WHERE at <= ?1", now - LIMITS.keep).toArray()) {
      this.sql.exec("DELETE FROM msg WHERE role = ?1", r.role);
      this.set(`gap_${r.role}`, 1);
      this.tell(r.role, { t: "gap" });
    }
    this.load = null;
    if (this.meta.ended && !this.waiting(other(this.meta.ended))[0]) {
      await this.wipe();
      return;
    }
    const { first } = this.sql.exec("SELECT MIN(at) AS first FROM msg").one();
    await this.ctx.storage.setAlarm(Math.min(first === null ? Infinity : first + LIMITS.keep, this.meta.seen + LIMITS.idle));
  }
};
var body = /* @__PURE__ */ __name(async (request) => {
  const text = await request.text();
  if (text.length > 1e3) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}, "body");
async function invite(request, env) {
  const b = await body(request);
  if (!HASH.test(b?.h ?? "")) return json({ error: "bad_request" }, 400);
  const box = hex(crypto.getRandomValues(new Uint8Array(16)));
  const until = Date.now() + LIMITS.invite;
  for (let i = 0; i < LIMITS.places; i++) {
    const place = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e3).padStart(3, "0");
    if (await object(env, env.PLACE, place).take(box, until)) {
      await object(env, env.BOX, box).open(box, place, until, b.h);
      return json({ place, box, until });
    }
  }
  return json({ error: "busy" }, 503, { "retry-after": "600" });
}
__name(invite, "invite");
async function join(request, env) {
  const b = await body(request);
  if (!PLACE.test(b?.place ?? "") || !HASH.test(b?.h ?? "")) return json({ error: "bad_request" }, 400);
  const box = await object(env, env.PLACE, b.place).find();
  if (!box || !await object(env, env.BOX, box).join(b.h)) return json({ error: "not_found" }, 404);
  return json({ box });
}
__name(join, "join");
var worker_default = {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const post = pathname === "/v1/invite" ? invite : pathname === "/v1/join" ? join : null;
    const box = /^\/v1\/box\/([0-9a-f]+)$/.exec(pathname)?.[1];
    if (pathname === "/") return new Response("TodoBear household sharing. https://github.com/milanreen8-stack/todobear\n");
    if (!post && !box) return json({ error: "not_found" }, 404);
    if (post && request.method !== "POST") return json({ error: "method" }, 405, { allow: "POST" });
    const from = request.headers.get("cf-connecting-ip") || "";
    const limit = post ? env.INVITES : env.CONNECTS;
    if (limit && !(await limit.limit({ key: from })).success) return json({ error: "limit" }, 429, { "retry-after": "60" });
    try {
      if (post) return await post(request, env);
      if (!BOX.test(box)) return json({ error: "not_found" }, 404);
      if (request.headers.get("upgrade")?.toLowerCase() !== "websocket") return json({ error: "upgrade" }, 426, { upgrade: "websocket" });
      return await object(env, env.BOX, box).fetch(request);
    } catch (e) {
      console.error(e);
      return json({ error: "server" }, 500);
    }
  }
};

// ../../../../../tmp/wr/node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// ../../../../../tmp/wr/node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body2 = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body2);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body2, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-tGS5G2/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = worker_default;

// ../../../../../tmp/wr/node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-tGS5G2/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  Box,
  LIMITS,
  Place,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=worker.js.map
