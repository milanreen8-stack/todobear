// Als App-Seite gezeigt: HA-Seite mit ?kiosk (Handy- und Windows-App) oder die Karten direkt in der App ohne HA
const fueAppSeite = () => new URLSearchParams(location.search).has('kiosk') || !!window.__fueHuelle;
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
