// Scrollposition je Liste: Alle Listen teilen sich einen Scrollbereich, je nach Einbindung .inhalt im Panel,
// #karten in der Offline-Hülle oder das Fenster im Dashboard. Ohne Eingriff bliebe beim Wechsel die Position der
// vorigen Liste stehen. fueRoller sammelt alle Vorfahren (auch durch Shadow-DOM hindurch), die rollen können, und
// zuletzt das Fenster; gemerkt und wiederhergestellt werden alle, damit es in jeder Einbindung passt.
const fueRoller = (el) => {
  const out = [];
  const de = document.documentElement;
  for (let n = el.assignedSlot || el.parentNode; n; n = n.assignedSlot || n.parentNode) {
    if (n instanceof ShadowRoot) n = n.host;
    if (!(n instanceof Element) || n === de) continue;
    // body rollt nur selbst, wenn html nicht sichtbar überläuft (sonst gilt sein overflow fürs Fenster)
    if (n === document.body && getComputedStyle(de).overflowY === 'visible') continue;
    if (/auto|scroll|overlay/.test(getComputedStyle(n).overflowY)) out.push(n);
  }
  out.push(document.scrollingElement || de);
  return out;
};
/** Rollbalken im Material-Stil auf der eigenen Seite (Panel, Rollbereich mit data-fue-roll), nur bei Touch. Android
 *  zeigt sonst seinen grauen Balken über die ganze Höhe, auch über Titelleiste und Leiste unten (Milan 21.12.2026).
 *  Hier: 4 px breit, rund, 32 bis 64 px lang, nur zwischen Titelleiste und Leiste unten; erscheint beim Rollen und
 *  blendet 1 s danach aus. Gibt eine Funktion zum Abmelden zurück, ohne passenden Rollbereich null. */
const fueRollbalken = (host, karte) => {
  if (!window.matchMedia || !matchMedia('(pointer: coarse)').matches) return null;
  const roller = fueRoller(host).find((n) => n.dataset && 'fueRoll' in n.dataset);
  if (!roller) return null;
  const rb = document.createElement('div'); rb.className = 'rb'; rb.setAttribute('aria-hidden', 'true');
  const d = document.createElement('i'); rb.appendChild(d); karte.appendChild(rb);
  let uhr = 0; let bild = 0;
  const malen = () => {
    bild = 0;
    const rest = roller.scrollHeight - roller.clientHeight;
    if (rest < 2) { rb.classList.remove('an'); return; }
    const r = roller.getBoundingClientRect();
    let oben = r.top; let unten = r.bottom;
    const ab = karte.querySelector('.appbar');
    if (ab && getComputedStyle(ab).position === 'fixed') oben = Math.max(oben, ab.getBoundingClientRect().bottom);
    const le = karte.querySelector('.leiste');
    if (le && getComputedStyle(le).position === 'fixed') { const b = le.getBoundingClientRect(); if (b.height && b.top < unten) unten = b.top; }
    oben += 8; unten -= 8;
    const spur = unten - oben; if (spur < 48) { rb.classList.remove('an'); return; }
    const lang = Math.max(32, Math.min(64, spur * roller.clientHeight / roller.scrollHeight));
    const y = oben + (spur - lang) * Math.min(1, Math.max(0, roller.scrollTop / rest));
    d.style.height = `${Math.round(lang)}px`; d.style.transform = `translate3d(0,${Math.round(y)}px,0)`;
    rb.classList.add('an');
    clearTimeout(uhr); uhr = setTimeout(() => rb.classList.remove('an'), 1000);
  };
  const beimRollen = () => { if (!bild) bild = requestAnimationFrame(malen); };
  roller.addEventListener('scroll', beimRollen, { passive: true });
  return () => { roller.removeEventListener('scroll', beimRollen); clearTimeout(uhr); if (bild) cancelAnimationFrame(bild); rb.remove(); };
};
// Noch nicht besuchte Liste: so weit zurückrollen, dass der Anfang der Karte oben steht, beim Fenster unter der
// HA-Kopfleiste. Nie nach unten; steht der Anfang schon im Blick, passiert nichts. Sofort, ohne Animation.
const fueAnfangZeigen = (el, roller) => {
  const fenster = document.scrollingElement || document.documentElement;
  roller.forEach((n) => {
    if (!n.isConnected || n.scrollTop <= 0) return;
    const oben = n === fenster ? (fueKiosk() ? 0 : parseFloat(getComputedStyle(el).getPropertyValue('--header-height')) || 0)
      : n.getBoundingClientRect().top + n.clientTop + (parseFloat(getComputedStyle(n).paddingTop) || 0);
    const z = Math.max(0, el.getBoundingClientRect().top - oben + n.scrollTop - 12);
    if (n.scrollTop > z) n.scrollTop = z;
  });
};
