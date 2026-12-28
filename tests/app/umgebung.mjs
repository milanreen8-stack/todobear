// Umgebung der App-Tests: kleiner Server mit der echten App-Hülle und den gebauten Karten, dahinter ein nachgebautes
// Home Assistant (ha.html), dazu ein Handy (Chromium, 412 x 870, Finger, Tastatur über navigator.virtualKeyboard).
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(process.env.PLAYWRIGHT_DIR ? join(process.env.PLAYWRIGHT_DIR, 'x.js') : import.meta.url)('playwright');
const HIER = fileURLToPath(new URL('.', import.meta.url));
const INTEGRATION = process.env.TODOBEAR_DIR || fileURLToPath(new URL('../../custom_components/todo_app/', import.meta.url)); // andere Fassung prüfen
const ARTEN = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
export const TASTATUR = 340;
/** Version, deren Neuerungen das Blatt „Das ist neu“ zeigt */
export const [, NEU, NEU_VON_SELBST] = /v: '([\d.]+)', seit: '(.*?)'/.exec(await readFile(new URL('../../frontend-src/aufgaben/neuerungen.js', import.meta.url), 'utf8'));

const hochgeladen = []; // was die Karten als Datei an die Integration schicken: { task, name, text }
const antworten = async (q, r) => {
  const pfad = new URL(q.url, 'http://x').pathname;
  if (q.method === 'POST' && pfad === '/api/todo_app/files') {
    const teile = []; for await (const t of q) teile.push(t);
    hochgeladen.push({ task: new URL(q.url, 'http://x').searchParams.get('task'), name: decodeURIComponent(q.headers['x-file-name']), text: Buffer.concat(teile).toString() });
    r.writeHead(200, { 'Content-Type': 'application/json' }); r.end(JSON.stringify({ i: `f${hochgeladen.length}` })); return;
  }
  const datei = pfad === '/todo-app' ? join(HIER, 'ha.html') : pfad.startsWith('/todo_app/') && !pfad.includes('..') ? join(INTEGRATION, pfad.slice(10)) : '';
  try {
    let inhalt = datei ? await readFile(datei) : pfad === '/manifest.json' ? '{}' : null;
    if (inhalt === null) throw new Error('fehlt');
    // Steht dort gerade kein Tag, kommt das Blatt „Das ist neu“ bei niemandem von selbst. Den Weg prüfen die Tests trotzdem
    if (pfad.endsWith('/frontend/todo-app.js') && !NEU_VON_SELBST) inhalt = String(inhalt).replace(/(v:"[\d.]+",seit:)""/, `$1"${new Date(Date.now() + 864e5).toISOString().slice(0, 10)}"`);
    r.writeHead(200, { 'Content-Type': ARTEN[extname(datei)] || 'application/json', 'Cache-Control': 'no-store' }); r.end(inhalt);
  } catch (e) { r.writeHead(404); r.end(); }
};

const heute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const aufgabe = (uid, summary, m = {}) => ({ uid, summary, status: 'needs_action', description: '⚙ ' + JSON.stringify({ l: 'Aufgaben', s: 'Offen', sub: [], no: '', c: new Date(Date.now() - 864e5).toISOString(), cp: 'person.anna', ...m }) });
export const artikel = (uid, n, a) => ({ uid, summary: n, status: 'needs_action', description: '⚙ ' + JSON.stringify({ n, l: 'Markt', a }) });
export const testdaten = () => {
  const st = (id, state, attributes) => [id, { entity_id: id, state, attributes, last_changed: '', last_updated: '' }];
  const abteilungen = ['Obst & Gemüse', 'Milchprodukte', 'Sonstiges'];
  return {
    user: { id: 'u1', name: 'Anna', is_admin: true },
    entities: { 'sensor.t': { entity_id: 'sensor.t', platform: 'todo_app', translation_key: 'shopping' } },
    states: Object.fromEntries([
      st('person.anna', 'home', { friendly_name: 'Anna', user_id: 'u1' }),
      st('sensor.t', '0', { stores: [{ n: 'Markt', w: ['markt'], a: abteilungen }], shops: { Markt: abteilungen }, default: 'Markt', emoji: '', persons: ['person.anna'], no_push: [], lists: { shopping: 'todo.ek', history: 'todo.hist', shared: 'todo.geteilt', persons: { 'person.anna': 'todo.anna' } }, cart_hidden_until: null, other: 'Sonstiges', inbox: false, panel: '/todo-app', files: { file: 52428800, task: 209715200 }, rename: true, repeat: 1, setup: 'done' }),
      st('todo.ek', '0', { friendly_name: 'Einkauf' }), st('todo.hist', '0', { friendly_name: 'Historie' }),
      st('todo.geteilt', '0', { friendly_name: 'Geteilt' }), st('todo.anna', '0', { friendly_name: 'Aufgaben Anna' }),
    ]),
    listen: {
      'todo.anna': [aufgabe('a1', 'Reifen wechseln', { day: heute(), sub: [['Termin machen', 1], ['Hinfahren', 0]], no: 'Bescheid liegt bei.' }), aufgabe('a2', 'Heizung entlüften', { day: heute() }), aufgabe('a3', 'Geschenk bestellen', { day: heute() }), { ...aufgabe('a4', 'Steuer abgeben', { day: heute(), dn: new Date().toISOString() }), status: 'completed' }, ...Array.from({ length: 20 }, (_, i) => aufgabe(`b${i}`, `Eintrag ${i}`))],
      'todo.ek': [artikel('e1', 'Äpfel', 'Obst & Gemüse'), artikel('e2', 'Milch', 'Milchprodukte'), artikel('e3', 'Joghurt', 'Milchprodukte')],
      'todo.hist': [], 'todo.geteilt': [],
    },
  };
};

// Läuft in jeder Seite vor allem anderen. In der Hülle: __k() ist die gerade sichtbare Karte, __ort(el) ihre Lage auf dem
// Schirm, __bilder schreibt je Bild mit, was mitschreiben() verlangt.
const vorab = ({ daten, tastatur, zoom, nutzer }) => {
  if (!localStorage.getItem('test-ha')) {
    localStorage.setItem('test-ha', JSON.stringify(daten)); localStorage.setItem('hassTokens', JSON.stringify({ access_token: 'x', refresh_token: 'x', expires: Date.now() + 9e6 }));
    localStorage.setItem('selectedLanguage', '"de"'); localStorage.setItem('fue-baer-aus', '1');
    localStorage.setItem('test-nutzer', JSON.stringify(nutzer));
  }
  if (window.top !== window) return;
  if (zoom !== 1) Object.defineProperty(window, 'outerWidth', { get: () => 412, configurable: true });
  const vk = new EventTarget(); vk.boundingRect = { height: 0 }; Object.defineProperty(navigator, 'virtualKeyboard', { value: vk, configurable: true });
  window.__tastatur = (auf) => { vk.boundingRect = { height: auf ? tastatur : 0 }; vk.dispatchEvent(new Event('geometrychange')); };
  const tief = (r, sel) => { const q = [r]; while (q.length) { const n = q.pop(); const e = n.querySelector(sel); if (e) return e; n.querySelectorAll('*').forEach((x) => x.shadowRoot && q.push(x.shadowRoot)); } return null; };
  window.__wo = () => { const k = document.getElementById('karten'); return k && k.style.display === 'block' ? 'gemerkt' : 'live'; };
  window.__k = () => { if (__wo() === 'gemerkt') return document.querySelector('#karten todo-app-listen'); const f = document.querySelector('iframe#live'); return f && f.contentDocument && f.contentDocument.body && tief(f.contentDocument, 'todo-app-listen'); };
  window.__ek = () => __k().shadowRoot.querySelector('todo-app-einkauf').shadowRoot;
  window.__ort = (el) => { const b = el.getBoundingClientRect(); const f = el.ownerDocument.defaultView.frameElement; const o = f ? f.getBoundingClientRect().top + parseFloat(getComputedStyle(f).paddingTop) : 0; return { x: b.x, y: b.y + o, w: b.width, h: b.height, unten: b.bottom + o }; };
};

export const starten = async () => {
  const server = createServer(antworten); await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(process.env.PW_KANAL ? { channel: process.env.PW_KANAL } : {});
  const basis = `http://127.0.0.1:${server.address().port}`;
  const schliessen = async () => { await browser.close(); server.closeAllConnections(); server.close(); };

  /** Neues Handy mit frischen Daten; App ist offen und auf der Live-Seite. zoom = 1.2: Chrome hängt nach dem
   *  Desktopmodus auf 120 % (siehe Anfang von app/index.html): weniger CSS-Pixel als das Fenster, Tastatur geteilt.
   *  daten: auch als Funktion, für alles mit dem heutigen Tag (sonst schlägt der Test über Mitternacht fehl)
   *  nutzer: Nutzerdaten in Home Assistant, ohne Angabe kennt die Person die Neuerungen schon
   *  maus: PC mit Maus und breitem Fenster statt Handy mit Finger
   *  sw: mit dem Service Worker der App */
  const handy = async ({ zoom = 1, daten = {}, nutzer = { 'fue-neuerungen': NEU }, maus = false, sw = false } = {}) => {
    const kontext = await browser.newContext({ ...(maus ? { viewport: { width: 1400, height: 800 } } : { viewport: { width: Math.round(412 / zoom), height: Math.round(870 / zoom) }, screen: { width: 412, height: 870 }, hasTouch: true, isMobile: true }), colorScheme: 'dark', locale: 'de-DE', serviceWorkers: sw ? 'allow' : 'block' });
    await kontext.addInitScript(vorab, { daten: { ...testdaten(), ...(typeof daten === 'function' ? daten() : daten) }, tastatur: Math.floor(TASTATUR / zoom), zoom, nutzer });
    const p = await kontext.newPage(); const cdp = await kontext.newCDPSession(p); const fehler = [];
    p.on('pageerror', (e) => fehler.push(e.message));
    p.on('console', (m) => { if (m.text().startsWith('TodoBear:')) fehler.push(m.text()); });
    const h = {
      p, fehler,
      oeffnen: async () => { await p.goto(`${basis}/todo_app/app/index.html`); },
      live: () => p.waitForFunction(() => { try { return __wo() === 'live' && __k().shadowRoot.querySelectorAll('.haupt .t').length > 0; } catch (e) { return false; } }, null, { timeout: 20000 }),
      /** Finger auf ein Element (Ausdruck in der Seite); liegt = ms bis zum Loslassen, echte Handys melden den Klick spät */
      tipp: async (wahl, liegt = 60) => {
        const o = await p.evaluate((w) => { const el = (0, eval)(w); if (!el) throw new Error(`nicht gefunden: ${w}`); el.scrollIntoView({ block: 'nearest' }); return __ort(el); }, wahl);
        const punkt = { x: o.x + o.w / 2, y: o.y + o.h / 2 };
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [punkt] }); await p.waitForTimeout(liegt);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      },
      /** Finger auf ein Element, dann in Schritten um dy nach unten (dx quer); halt = ms Pause vor dem Loslassen */
      ziehen: async (wahl, dy, { dx = 0, halt = 0 } = {}) => {
        const o = await p.evaluate((w) => { const el = (0, eval)(w); if (!el) throw new Error(`nicht gefunden: ${w}`); return __ort(el); }, wahl);
        const x = o.x + o.w / 2; const y = o.y + o.h / 2; const n = 12;
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / n, y: y + (dy * i) / n }] }); await p.waitForTimeout(16); }
        await p.waitForTimeout(halt); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      },
      tastatur: (auf) => p.evaluate((a) => __tastatur(a), auf),
      /** Ab jetzt in jedem Bild den Wert des Ausdrucks mitschreiben; Rückgabe liefert ihn als Liste und hört auf */
      mitschreiben: async (ausdruck) => {
        await p.evaluate((a) => { const f = (0, eval)(`() => (${a})`); const l = window.__bilder = []; const lauf = () => { if (window.__bilder !== l) return; try { l.push(f()); } catch (e) { l.push(null); } requestAnimationFrame(lauf); }; lauf(); }, ausdruck);
        return () => p.evaluate(() => { const l = window.__bilder; window.__bilder = null; return l; });
      },
      wert: (ausdruck) => p.evaluate((a) => (0, eval)(a), ausdruck),
      bis: (ausdruck, was = ausdruck, frist = 6000) => p.waitForFunction((a) => { try { return (0, eval)(a); } catch (e) { return false; } }, ausdruck, { timeout: frist }).catch(() => { throw new Error(`Nicht eingetreten: ${was}`); }),
      rufe: () => p.evaluate(() => JSON.parse(localStorage.getItem('test-rufe') || '[]')),
      liste: (e) => p.evaluate((x) => JSON.parse(localStorage.getItem('test-ha')).listen[x], e),
      zu: () => kontext.close(),
    };
    await h.oeffnen(); await h.live(); await p.waitForTimeout(1200); // Startbild ist weg, die Karte steht
    return h;
  };
  return { handy, schliessen, hochgeladen };
};
