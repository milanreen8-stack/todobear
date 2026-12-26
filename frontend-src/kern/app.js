// Als App-Seite gezeigt: HA-Seite mit ?kiosk (Handy- und Windows-App) oder die Karten direkt in der App ohne HA
const fueAppSeite = () => new URLSearchParams(location.search).has('kiosk') || !!window.__fueHuelle;
/** Installierte App auf Android: der Integration sagen, unter welcher Adresse sie läuft. Benachrichtigungen öffnen dann sie
 *  statt der App von Home Assistant (push.py). Einmal je Start; schlägt es fehl, frühestens nach 5 Minuten wieder. */
let fueAppGemeldet = 0;
const fueAppMelden = (hass) => {
  if (Date.now() < fueAppGemeldet || !fueAppSeite() || !window.isSecureContext || !/Android/.test(navigator.userAgent)) return;
  if (!hass || !hass.connection || !hass.connection.connected || typeof hass.callWS !== 'function') return;
  if (!matchMedia('(display-mode: standalone)').matches) return;
  fueAppGemeldet = Date.now() + 300000;
  hass.callWS({ type: 'todo_app/app_opened', url: location.origin }).then(() => { fueAppGemeldet = Infinity; }).catch(() => {});
};
// Warum gerade keine Verbindung besteht (für den Netz-Chip)
const fueNetzGrund = async () => {
  if (navigator.onLine === false) return { k: 'netz', kurz: 'Kein Netz', lang: 'Keine Netzverbindung. WLAN und mobile Daten prüfen.' };
  const internet = await Promise.race([
    fetch('https://www.gstatic.com/generate_204?p=' + Date.now(), { mode: 'no-cors', cache: 'no-store' }).then(() => true).catch(() => false),
    new Promise((r) => setTimeout(() => r(false), 4000)),
  ]);
  if (!internet) return { k: 'internet', kurz: 'Kein Internet', lang: 'Mit dem Netz verbunden, aber kein Internet erreichbar.' };
  return { k: 'server', kurz: 'Server antwortet nicht', lang: 'Internet geht, aber Home Assistant antwortet nicht.' };
};
const fueEingangAbrufen = (hass) => (fueApp(hass) ? hass.callService('todo_app', 'fetch_inbox', {}).catch(() => {}) : Promise.resolve());
const fueKiosk = () => fueAppSeite() || window.self !== window.top;
/** Handy oder Tablet. Das iPad meldet sich als Mac, nur mit Fingern. */
const fueHandy = () => /Android|iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
