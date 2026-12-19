const CACHE = 'todo-app-v23';
const SHELL = ['index.html', 'mdi.json', 'fonts/roboto-flex.woff2', 'kurz-einkauf.png', 'kurz-aufgabe.png', 'icon-192-baer.png', 'icon-512-baer.png', 'icon-maskable-512-baer.png', 'apple-touch-icon.png'];
// Die Karten der Integration: ohne Home Assistant startet die App sie aus diesem Speicher
const KARTEN = '/todo_app/frontend/todo-app.js';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).then(() => c.add(KARTEN).catch(() => {}))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// Die Hülle (index.html) kommt zuerst kurz aus dem Netz (1,5 s) und nur ohne Antwort aus dem Speicher – so bleibt keine
// alte Fassung hängen. Alles andere (Bilder, Schrift, Symbole, Karten) kommt sofort aus dem Speicher und wird im
// Hintergrund erneuert.
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !(u.pathname.startsWith('/todo_app/app/') || u.pathname === KARTEN)) return;
  const key = u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname;
  const huelle = e.request.mode === 'navigate' || key.endsWith('.html');
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const alt = await c.match(key, { ignoreSearch: true });
    const neu = fetch(new Request(e.request, { cache: 'no-cache' })).then((r) => { if (r.ok) c.put(key, r.clone()); return r; });
    const spaeter = () => { try { e.waitUntil(neu.catch(() => {})); } catch (x) { neu.catch(() => {}); } };
    if (huelle) {
      const r = await Promise.race([neu.catch(() => null), new Promise((ok) => setTimeout(() => ok(null), 1500))]);
      if (r && r.ok) return r;
      if (alt) { spaeter(); return alt; }
      return neu.catch(() => c.match('/todo_app/app/index.html'));
    }
    if (alt) { spaeter(); return alt; }
    return neu.catch(() => (key === KARTEN ? Response.error() : c.match('/todo_app/app/index.html')));
  }));
});
