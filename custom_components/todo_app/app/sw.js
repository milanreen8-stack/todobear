const CACHE = 'todo-app-v17';
const SHELL = ['index.html', 'manifest.webmanifest?v=5', 'kurz-einkauf.png', 'kurz-aufgabe.png', 'icon-192-baer.png', 'icon-512-baer.png', 'icon-maskable-512-baer.png', 'apple-touch-icon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// Die Hülle (index.html) kommt zuerst kurz aus dem Netz (1,5 s) und nur ohne Antwort aus dem Speicher – so bleibt keine
// alte Fassung hängen. Bilder und Manifest kommen sofort aus dem Speicher und werden im Hintergrund erneuert.
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith('/todo_app/app/')) return;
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
    return neu.catch(() => c.match('/todo_app/app/index.html'));
  }));
});
