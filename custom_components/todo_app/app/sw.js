const CACHE = 'todo-app-v43';
// Dateien, die jemand aus einer anderen App an TodoBear teilt (share_target im Manifest, views.py). Sie warten hier, bis
// die Karten gefragt haben, an welche Aufgabe sie sollen (frontend-src/aufgaben/ablegen.js).
const GETEILT = 'todo-app-geteilt';
const SHELL = ['index.html', 'mdi.json', 'fonts/roboto-flex.woff2', 'kurz-einkauf.png', 'kurz-aufgabe.png', 'icon-192-baer.png', 'icon-512-baer.png', 'icon-maskable-512-baer.png', 'apple-touch-icon.png'];
// Die Karten der Integration: ohne Home Assistant startet die App sie aus diesem Speicher
const KARTEN = '/todo_app/frontend/todo-app.js';
self.addEventListener('install', (e) => {
  // reload: am Browser-Cache vorbei, sonst läge neben der neuen Hülle noch die alte Fassung der Karten
  const frisch = (u) => new Request(u, { cache: 'reload' });
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map(frisch)).then(() => c.add(frisch(KARTEN)).catch(() => {}))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== GETEILT).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// Alles (Hülle, Bilder, Schrift, Symbole, Karten) kommt sofort aus dem Speicher und wird im Hintergrund erneuert, damit
// die App ohne Warten auf das Netz startet. Eine neue Fassung gilt darum ab dem nächsten Start.
const annehmen = async (anfrage) => {
  let da = 0;
  try {
    const dateien = (await anfrage.formData()).getAll('dateien').filter((f) => typeof f !== 'string' && f.size);
    await caches.delete(GETEILT); const c = await caches.open(GETEILT);
    for (const f of dateien) await c.put(`/todo_app/app/geteilt/${da++}`, new Response(f, { headers: { 'Content-Type': f.type || 'application/octet-stream', 'X-Name': encodeURIComponent(f.name) } }));
  } catch (e) { da = 0; }
  return Response.redirect(`/todo_app/app/index.html?geteilt=${da}`, 303);
};
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method === 'POST' && u.origin === location.origin && u.pathname === '/todo_app/app/teilen') { e.respondWith(annehmen(e.request)); return; }
  if (e.request.method !== 'GET' || u.origin !== location.origin || !(u.pathname.startsWith('/todo_app/app/') || u.pathname === KARTEN)) return;
  const key = u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname;
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const alt = await c.match(key, { ignoreSearch: true });
    const neu = fetch(new Request(e.request, { cache: 'no-cache' })).then((r) => { if (r.ok) c.put(key, r.clone()); return r; });
    const spaeter = () => { try { e.waitUntil(neu.catch(() => {})); } catch (x) { neu.catch(() => {}); } };
    if (alt) { spaeter(); return alt; }
    return neu.catch(() => (key === KARTEN ? Response.error() : c.match('/todo_app/app/index.html')));
  }));
});
