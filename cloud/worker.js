// TodoBear: shared learning of shopping departments.
//
// POST /v1/contribute  {id, lang, country, items: [{w, a}]}  department corrections of one installation
// GET  /v1/lexicon?lang=de&country=DE                        {v, lang, country, generated, words: {word: department}}
//
// Stored per vote: language, country, item name, department, SHA-256 of the installation ID, day of the last change.
// No IP addresses: the daily limit per address uses a hash that changes every day.
// A word is published as soon as one installation sent it; with several votes the department with the most wins.

export const DEPARTMENTS = [
  'produce', 'bakery', 'chilled', 'meat', 'deli', 'pantry', 'snacks', 'frozen', 'drinks', 'care', 'household', 'other',
  'tools', 'small_parts', 'electrical', 'paint', 'plumbing', 'wood', 'garden', 'furniture', 'storage', 'kitchen',
  'textiles', 'lighting', 'decor', 'swedish', 'bulk',
];
const DEPTS = new Set(DEPARTMENTS);

export const LIMITS = { body: 32 * 1024, items: 100, perInstall: 300, perAddress: 1000, words: 20000 };
const WORD = /^\p{L}+(?:[ '\-]\p{L}+){0,2}$/u;
const LANG = /^[a-z]{2}$/;
const COUNTRY = /^[A-Z]{2}$/;
const ID = /^[A-Za-z0-9-]{16,64}$/;
const CACHE_SECONDS = 3600;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS votes (lang TEXT NOT NULL, country TEXT NOT NULL, word TEXT NOT NULL, dept TEXT NOT NULL,
     inst TEXT NOT NULL, day TEXT NOT NULL, PRIMARY KEY (lang, country, word, inst))`,
  'CREATE INDEX IF NOT EXISTS votes_lang ON votes (lang, country)',
  `CREATE TABLE IF NOT EXISTS limits (kind TEXT NOT NULL, who TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL,
     PRIMARY KEY (kind, who, day))`,
  'CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)',
];

// Tables are created on first use, once per database binding and isolate
const ready = new WeakMap();
const setup = (db) => {
  if (!ready.has(db)) ready.set(db, db.batch(SCHEMA.map((s) => db.prepare(s))).catch((e) => { ready.delete(db); throw e; }));
  return ready.get(db);
};

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers },
});

export const normalize = (w) => String(w ?? '').normalize('NFC').toLowerCase().trim().replace(/\s+/g, ' ');
export const validWord = (w) => w.length >= 2 && w.length <= 30 && WORD.test(w);

const sha256 = async (text) => {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
};

// Random salt, created on first use and kept in the database, so neither installation IDs nor addresses can be
// recovered from the stored hashes.
const salt = async (db) => {
  const row = await db.prepare("SELECT v FROM meta WHERE k = 'salt'").first();
  if (row) return row.v;
  const fresh = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');
  await db.prepare("INSERT OR IGNORE INTO meta (k, v) VALUES ('salt', ?1)").bind(fresh).run();
  return (await db.prepare("SELECT v FROM meta WHERE k = 'salt'").first()).v;
};

// Reserves up to `want` of the day's allowance and returns how many were granted.
const allowance = async (db, kind, who, day, want, max) => {
  const row = await db.prepare('SELECT n FROM limits WHERE kind = ?1 AND who = ?2 AND day = ?3').bind(kind, who, day).first();
  const used = row ? row.n : 0;
  const grant = Math.max(0, Math.min(want, max - used));
  if (grant) {
    await db.prepare(`INSERT INTO limits (kind, who, day, n) VALUES (?1, ?2, ?3, ?4)
      ON CONFLICT (kind, who, day) DO UPDATE SET n = n + excluded.n`).bind(kind, who, day, grant).run();
  }
  return grant;
};

/** Text of the body, null once it is longer than max bytes: the rest is not read, whatever content-length says. */
const readCapped = async (request, max) => {
  if (Number(request.headers.get('content-length') || 0) > max) return null;
  if (!request.body) return '';
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = ''; let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > max) { await reader.cancel().catch(() => {}); return null; }
    text += decoder.decode(value, { stream: true });
  }
};

async function contribute(request, env, now) {
  const text = await readCapped(request, LIMITS.body);
  if (text === null) return json({ error: 'too_large' }, 413);
  let body;
  try { body = JSON.parse(text); } catch { return json({ error: 'bad_json' }, 400); }
  const id = String(body?.id ?? '');
  const lang = String(body?.lang ?? '');
  const country = String(body?.country ?? '');
  if (!ID.test(id) || !LANG.test(lang) || (country && !COUNTRY.test(country)) || !Array.isArray(body.items)) {
    return json({ error: 'bad_request' }, 400);
  }
  const seen = new Map();
  for (const it of body.items.slice(0, LIMITS.items)) {
    const w = normalize(it?.w);
    const a = String(it?.a ?? '');
    if (validWord(w) && DEPTS.has(a)) seen.set(w, a);
  }
  if (!seen.size) return json({ ok: true, accepted: 0, rejected: body.items.length });

  const db = env.DB;
  await setup(db);
  const day = now.toISOString().slice(0, 10);
  const s = await salt(db);
  const inst = await sha256(`${s}:i:${id}`);
  const addr = await sha256(`${s}:a:${day}:${request.headers.get('cf-connecting-ip') || ''}`);
  await db.prepare('DELETE FROM limits WHERE day < ?1').bind(day).run();
  let grant = await allowance(db, 'i', inst, day, seen.size, LIMITS.perInstall);
  grant = grant && await allowance(db, 'a', addr, day, grant, LIMITS.perAddress);
  if (!grant) return json({ error: 'limit' }, 429, { 'retry-after': '86400' });

  const upsert = db.prepare(`INSERT INTO votes (lang, country, word, dept, inst, day) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
    ON CONFLICT (lang, country, word, inst) DO UPDATE SET dept = excluded.dept, day = excluded.day`);
  const rows = [...seen].slice(0, grant);
  await db.batch(rows.map(([w, a]) => upsert.bind(lang, country, w, a, inst, day)));
  return json({ ok: true, accepted: rows.length, rejected: body.items.length - rows.length });
}

// Majority per word; a tie goes to the more recent vote, then to the department name.
const pick = (rows) => {
  const best = new Map();
  for (const r of rows) {
    const b = best.get(r.word);
    if (!b || r.n > b.n || (r.n === b.n && (r.last > b.last || (r.last === b.last && r.dept < b.dept)))) best.set(r.word, r);
  }
  return best;
};

async function lexicon(url, env, now) {
  const lang = url.searchParams.get('lang') || '';
  const country = url.searchParams.get('country') || '';
  if (!LANG.test(lang) || (country && !COUNTRY.test(country))) return json({ error: 'bad_request' }, 400);
  const db = env.DB;
  await setup(db);
  const q = `SELECT word, dept, COUNT(*) AS n, MAX(day) AS last FROM votes WHERE lang = ?1 %s GROUP BY word, dept`;
  const [local, all] = await db.batch([
    db.prepare(q.replace('%s', 'AND country = ?2')).bind(lang, country),
    db.prepare(q.replace('%s', '')).bind(lang),
  ]);
  // The country decides first (stores differ), words not seen there come from the whole language
  const merged = pick(all.results);
  for (const [w, r] of pick(country ? local.results : [])) merged.set(w, r);
  const top = [...merged.values()].sort((p, q2) => q2.n - p.n || (p.word < q2.word ? -1 : 1)).slice(0, LIMITS.words);
  const words = Object.fromEntries(top.map((r) => [r.word, r.dept]).sort(([a], [b]) => (a < b ? -1 : 1)));
  return json({ v: 1, lang, country, generated: now.toISOString(), words }, 200,
    { 'cache-control': `public, max-age=${CACHE_SECONDS}` });
}

export default {
  async fetch(request, env, ctx, now = new Date()) {
    const url = new URL(request.url);
    try {
      if (url.pathname === '/v1/contribute') {
        if (request.method !== 'POST') return json({ error: 'method' }, 405, { allow: 'POST' });
        return await contribute(request, env, now);
      }
      if (url.pathname === '/v1/lexicon') {
        if (request.method !== 'GET') return json({ error: 'method' }, 405, { allow: 'GET' });
        const cache = typeof caches !== 'undefined' ? caches.default : null;
        const hit = cache && await cache.match(request);
        if (hit) return hit;
        const res = await lexicon(url, env, now);
        if (cache && res.ok && ctx?.waitUntil) ctx.waitUntil(cache.put(request, res.clone()));
        return res;
      }
      if (url.pathname === '/') return new Response('TodoBear shared learning. https://github.com/milanreen8-stack/todobear\n');
      return json({ error: 'not_found' }, 404);
    } catch {
      return json({ error: 'server' }, 500);
    }
  },
};
