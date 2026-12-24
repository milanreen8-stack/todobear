// Fläche und Statusleiste in der Farbe der Karten, schon beim ersten Anstrich
// Fläche der Karten (Farbe aus dem HA-Thema, fuePalette in todo-app.js): Hintergrund, Ränder und Statusleiste
// (theme-color) bekommen genau diese Farbe, sonst bleibt oben und unten eine Kante. Die Karten melden sie per
// fueFlaeche; gemerkt je hell und dunkel, damit schon der erste Anstrich beim nächsten Start passt.
// --fl: Fläche hinter den Karten. --bg: eigene Seiten der Hülle (Schnell-Hinzufügen, Leerseite) im Farbschema des Geräts.
let fueEigen = new URLSearchParams(location.search).has('schnell');
// Startbild (#start) nur, wenn es länger lädt: mit gemerktem Stand stehen die Karten sofort da
try { if (fueEigen || (localStorage.getItem('hassTokens') && localStorage.getItem('fue-off-hass'))) document.documentElement.classList.add('ohne-start'); } catch (e) {}
const fueGeraetDunkel = () => !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
const fueFlaeche = (farbe, dunkel) => {
  const s = document.documentElement.style;
  s.setProperty('--fl', farbe);
  // die eigenen Seiten nehmen die Farbe nur, wenn sie zum Farbschema des Geräts passt (sonst stimmt die Schrift nicht)
  if (dunkel === fueGeraetDunkel()) s.setProperty('--bg', farbe); else s.removeProperty('--bg');
};
const fueStatusleiste = () => {
  const f = getComputedStyle(document.documentElement).getPropertyValue(fueEigen ? '--bg' : '--fl').trim();
  if (f) document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', f));
  fueManifest();
};
// Leiste ganz unten auf Android: Die färbt Chrome nur aus dem Manifest, eine Farbe für hell und dunkel. Darum holt jedes
// Handy das Manifest mit der Fläche, die es zuletzt gezeigt hat. Android übernimmt sie erst, wenn es die App aktualisiert.
const fueManifest = () => {
  let f = ''; try { const m = JSON.parse(localStorage.getItem('fue-flaeche') || '{}'); f = m[m.z] || ''; } catch (e) {}
  if (!f) f = getComputedStyle(document.documentElement).getPropertyValue('--fl').trim(); // noch nie eine Karte gezeigt
  const l = document.querySelector('link[rel="manifest"]'); if (!l || !/^#[0-9a-f]{6}$/i.test(f)) return;
  const u = `/todo_app/manifest.webmanifest?color=${f.slice(1).toLowerCase()}`; if (l.getAttribute('href') !== u) l.setAttribute('href', u);
};
const fueFlaecheGemerkt = () => {
  try {
    const m = JSON.parse(localStorage.getItem('fue-flaeche') || 'null'); if (!m) return;
    const g = fueGeraetDunkel() ? 'd' : 'h'; const k = m[g] ? g : m.z;
    if (m[k]) fueFlaeche(m[k], k === 'd');
  } catch (e) {}
};
fueFlaecheGemerkt(); fueStatusleiste();
if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { fueFlaecheGemerkt(); fueStatusleiste(); });
