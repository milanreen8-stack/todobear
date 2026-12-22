// Adressen und Fassung der Hülle
const STAND = 'v34';
// Seite der Integration in Home Assistant, im Kiosk-Modus (ohne Seitenleiste)
const ZIEL = '/todo-app?kiosk';
// Karten der Integration: ohne Home Assistant laufen sie direkt hier, aus dem Speicher der App (sw.js)
const KARTEN = '/todo_app/frontend/todo-app.js';
// Windows-App (Chrome/Edge mit --app, siehe windows/install.cmd)
const WIN = new URLSearchParams(location.search).has('win');
