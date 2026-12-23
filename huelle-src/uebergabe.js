// Von den Karten der Hülle zur Live-Seite wechseln
// Für die Karten hier: die Verbindung der Live-Seite, die schon dahinter bereitsteht (Dateien öffnen und hochladen,
// Hinweis „Offline“). Ohne das stünden sie bis zum Wechsel ohne Verbindung da, obwohl Home Assistant erreichbar ist.
window.__fueLive = () => { if (modus !== 'karten' || !live) return null; const h = haHass(live); return h && h.connected ? h : null; };
// Gerade beschäftigt (Tippen, Menü offen, Datei lädt hoch, eben berührt)? Dann noch nicht auf die Live-Seite wechseln.
// Eine offene Aufgabe hält den Wechsel nicht auf, sie geht mit (uebernehmen). Ein Knopf mit Fokus auch nicht: den
// Fokus behält er nach jedem Antippen.
const beschaeftigt = () => {
  if (Date.now() - beruehrt < 4000) return true;
  return !!karte && (tippt(document) || !!(karte.belegt && karte.belegt()));
};
['pointerdown', 'keydown', 'wheel'].forEach((t) => document.addEventListener(t, () => { beruehrt = Date.now(); }, { capture: true, passive: true }));
// Live-Seite will eine Anmeldung, meldet sich 45 s nicht oder bekommt dieselbe Änderung 45 s nicht los: dann trotzdem
// zeigen, die Warteschlange bleibt erhalten und wird dort abgeglichen
let liveZuletzt = 0; let stau = { op: '', seit: 0 };
const fragen = () => { try { live.contentWindow.postMessage({ fueFrage: 1 }, location.origin); } catch (e) {} };
const liveHaengt = () => {
  try { if (/^\/(auth|onboarding)/.test(live.contentWindow.location.pathname)) return true; } catch (e) {}
  return Date.now() - Math.max(liveSeit, liveZuletzt) > 45000 || (!!stau.op && Date.now() - stau.seit > 45000);
};
let mitgabe = null;
const uebernehmen = (trotzdem, sofort) => {
  if (modus !== 'karten' || !live || !(liveBereit || trotzdem)) return;
  if (!trotzdem && lies(QK, []).length) return;
  // Die Karten melden sich live, kurz bevor HA seinen Startbildschirm entfernt: so lange noch warten
  if (!trotzdem && !seiteFertig(live)) return;
  if (!sofort && beschaeftigt()) return;
  // Inzwischen eine andere Ansicht gewählt: die Live-Seite zeigt dieselbe
  const auf = !trotzdem && karte && karte.offeneAufgabe ? karte.offeneAufgabe() : null;
  if (karte) try { tief(haDoc(live), 'todo-app-listen').uebernimm(karte); } catch (e) {}
  // Offene Aufgabe: die Live-Seite öffnet sie erst verdeckt (das Blatt fährt am Handy von unten herein), dann wechseln
  if (auf && mitgabe !== auf) { mitgabe = auf; setTimeout(() => uebernehmen(), 450); setTimeout(() => { mitgabe = null; }, 3000); return; }
  modus = 'live'; aufdecken(); if (lies(QK, []).length) fragen();
  live.removeAttribute('aria-hidden');
  const box = document.getElementById('karten');
  // Gerollte Liste: die Live-Seite an derselben Stelle zeigen
  const inhalt = !trotzdem && ((tief(haDoc(live), 'todo-app-panel') || {}).shadowRoot || document).querySelector('.inhalt');
  if (inhalt) inhalt.scrollTop = box.scrollTop;
  if (auf) try { tief(haDoc(live), 'todo-app-listen').blattRollen(karte); } catch (e) {}
  box.style.display = 'none'; box.replaceChildren(); karte = null;
  // Die abgelösten Karten haben keine Verbindung und dürfen nichts mehr dazu melden; ab hier meldet es die Live-Seite.
  // Der leere Empfänger gilt auch für ältere Karten, die noch im Speicher der App liegen.
  window.__fueAbgeloest = true; window.__fueNetzZiel = () => {};
  document.getElementById('leer').style.display = 'none'; fueEigen = false; fueStatusleiste();
  hoehe();
};
// Nach einem Aufruf, den nur die Live-Seite sieht (Liste geteilt oder angenommen): gleich wechseln
window.__fueWechsel = () => uebernehmen(false, true);
// Fläche der Karten (siehe fueFlaeche oben): von der Live-Seite im iframe oder, ohne Home Assistant, von den Karten hier
window.addEventListener('message', (e) => {
  const f = e.data && e.data.fueFlaeche;
  if (e.origin !== location.origin || typeof f !== 'string' || !/^#[0-9a-f]{6}$/i.test(f)) return;
  const d = !!e.data.dunkel; const m = lies('fue-flaeche', {});
  m[d ? 'd' : 'h'] = f; m.z = d ? 'd' : 'h'; schreib('fue-flaeche', m);
  fueFlaeche(f, d); fueStatusleiste();
});
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || !e.data || !('fueLive' in e.data)) return;
  // Neue Seite, die unsichtbar hinter der sichtbaren lädt (auffrischen): seit wann sie live ist
  if (neu && e.source === neu.contentWindow) { if (!e.data.fueLive) neuBereit = 0; else if (!neuBereit) neuBereit = Date.now(); return; }
  if (!live || e.source !== live.contentWindow) return;
  liveZuletzt = Date.now(); liveBereit = !!e.data.fueLive; if (modus === 'karten') window.dispatchEvent(new CustomEvent('fue-netz'));
  if (liveBereit) uebernehmen();
});
// Karten der Hülle, die schon abgelöst sind, sollen auf „Zurück“ und neue Daten nicht mehr reagieren (hier vor ihnen
// angemeldet). „Zurück“ zu einem Schritt, den sie noch angelegt haben (z. B. offene Aufgabe), bekommt die Live-Seite.
['popstate', 'fue-offline'].forEach((t) => window.addEventListener(t, (e) => {
  if (modus !== 'live') return;
  e.stopImmediatePropagation();
  if (t === 'popstate' && live) try { const w = live.contentWindow; w.dispatchEvent(new w.PopStateEvent('popstate', { state: e.state })); } catch (x) {}
}, true));
let prueft = false;
const pruefen = async () => {
  if (prueft || modus !== 'karten') return; prueft = true;
  try {
    if (live) {
      // Hier etwas eingegeben, nachdem die Live-Seite schon bereit war: erst abgleichen lassen (fueFrage)
      const erste = lies(QK, [])[0]; if (erste) liveBereit = false;
      const op = erste && liveZuletzt > liveSeit ? erste.id || String(erste.t) : ''; if (op !== stau.op) stau = { op, seit: Date.now() };
      if (liveBereit) { uebernehmen(); return; }
      // Immer fragen, auch wenn der Wechsel gerade nicht geht, weil jemand tippt: sonst bliebe alles liegen (bis 0.20.30)
      fragen(); if (liveHaengt()) uebernehmen(true);
      return;
    }
    if (await erreichbar(2500)) zeigeLive(true);
  } finally { prueft = false; }
};
