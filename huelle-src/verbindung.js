// Ist Home Assistant erreichbar, und wenn nicht, warum?
const erreichbar = (ms = 5000) => Promise.race([
  fetch('/manifest.json?p=' + Date.now(), { cache: 'no-store' }).then((r) => r.ok || r.status < 500).catch(() => false),
  new Promise((r) => setTimeout(() => r(false), ms)),
]);
// Nach dem Aufwachen braucht das WLAN oft ein paar Sekunden: bis zu 6 s lang immer wieder versuchen, erst dann offline.
const erreichbarMitGeduld = async () => {
  const bis = Date.now() + 6000;
  for (;;) {
    const rest = bis - Date.now();
    if (navigator.onLine !== false && await erreichbar(Math.max(800, Math.min(2500, rest)))) return true;
    if (Date.now() >= bis) return false;
    await new Promise((r) => setTimeout(r, 400));
  }
};
const netzGrund = async () => {
  if (navigator.onLine === false) return { kurz: 'Kein Netz', lang: 'Keine Netzverbindung. WLAN und mobile Daten prüfen.' };
  const internet = await Promise.race([
    fetch('https://www.gstatic.com/generate_204?p=' + Date.now(), { mode: 'no-cors', cache: 'no-store' }).then(() => true).catch(() => false),
    new Promise((r) => setTimeout(() => r(false), 4000)),
  ]);
  if (!internet) return { kurz: 'Kein Internet', lang: 'Mit dem Netz verbunden, aber kein Internet erreichbar.' };
  return { kurz: 'Server antwortet nicht', lang: 'Internet geht, aber Home Assistant antwortet nicht.' };
};
