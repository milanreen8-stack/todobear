// Adressen und Fassung der Hülle
const STAND = 'v41';
// Seite der Integration in Home Assistant, im Kiosk-Modus (ohne Seitenleiste)
const ZIEL = '/todo-app?kiosk';
// Aus einer Benachrichtigung geöffnet (push.py): Liste, Einkauf, Statistik oder Einladung geht an die Live-Seite mit.
// Die Karten mit dem gemerkten Stand springen auch gleich hin, nur eine neue Einladung kennen sie noch nicht.
const LINK = (() => {
  const q = new URLSearchParams(location.search); const mit = new URLSearchParams();
  ['liste', 'einkauf', 'statistik', 'monat', 'einladung'].forEach((k) => { if (q.has(k)) mit.set(k, q.get(k)); });
  if (!String(mit)) return '';
  q.delete('einladung');
  try { history.replaceState(history.state, '', location.pathname + (String(q) ? `?${q}` : '')); } catch (e) {}
  return `&${mit}`;
})();
// Karten der Integration: ohne Home Assistant laufen sie direkt hier, aus dem Speicher der App (sw.js)
const KARTEN = '/todo_app/frontend/todo-app.js';
// Windows-App aus dem früheren Installer (bis 0.20.19: Chrome/Edge mit --app und eigenem Profil)
const WIN = new URLSearchParams(location.search).has('win');
