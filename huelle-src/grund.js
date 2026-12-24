// Adressen und Fassung der Hülle
const STAND = 'v39';
// Seite der Integration in Home Assistant, im Kiosk-Modus (ohne Seitenleiste)
const ZIEL = '/todo-app?kiosk';
// Karten der Integration: ohne Home Assistant laufen sie direkt hier, aus dem Speicher der App (sw.js)
const KARTEN = '/todo_app/frontend/todo-app.js';
// Windows-App aus dem früheren Installer (bis 0.20.19: Chrome/Edge mit --app und eigenem Profil)
const WIN = new URLSearchParams(location.search).has('win');
