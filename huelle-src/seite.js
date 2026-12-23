// Die HA-Seite im iframe: was sie gerade zeigt
// Live: die Seite der Integration in Home Assistant. Ohne Home Assistant: dieselben Karten direkt hier, mit dem
// zuletzt gemerkten Stand (fue-off-hass, fue-off-items); Änderungen warten in der Warteschlange. Sobald Home
// Assistant wieder antwortet, lädt die Live-Seite unsichtbar dahinter, gleicht die Warteschlange ab und übernimmt,
// wenn gerade nichts getippt oder geöffnet ist. Auch jeder normale Start beginnt so (mitStandStarten).
let modus = 'live'; let karte = null; let live = null; let liveBereit = false; let liveSeit = 0; let beruehrt = 0;
const sichtSchluessel = () => [localStorage.getItem('fue-listen-sicht'), localStorage.getItem('fue-einkauf-tab'), localStorage.getItem('fue-einkauf-tab-haus')].join('|');
// Die HA-Seite im iframe erst zeigen, wenn sie fertig ist. Bis dahin liegt die Fläche der App darüber (#decke),
// sonst sähe man kurz HAs Startbildschirm mit Logo: beim Start (auch wenn Android die App im Hintergrund beendet hat
// und sie beim Zurückholen neu lädt) und wenn HA die Seite selbst neu lädt (neue HA-Version, Anmeldung abgelaufen).
const haDoc = (f) => { try { return f.contentDocument; } catch (e) { return null; } };
const haPfad = (f) => { try { return f.contentWindow.location.pathname; } catch (e) { return ''; } };
const haHass = (f) => { const d = haDoc(f); const ha = d && d.querySelector('home-assistant'); return (ha && ha.hass) || null; };
const anmeldung = (f) => /^\/(auth|onboarding)/.test(haPfad(f));
// Fertig: HA hat seinen Startbildschirm entfernt, oder HA will eine Anmeldung (die muss man sofort sehen).
// vorher: das Dokument vor dem Neuladen, es zählt nicht
const seiteFertig = (f, vorher) => {
  const d = haDoc(f); if (!d || d === vorher) return false;
  if (anmeldung(f)) return true;
  return d.readyState !== 'loading' && !!d.querySelector('home-assistant') && !d.getElementById('ha-launch-screen');
};
const modulUrl = (f) => {
  const h = haHass(f); const p = h && h.panels && h.panels['todo-app'];
  return (p && p.config && p.config._panel_custom && p.config._panel_custom.module_url) || '';
};
const verbundenLive = (f) => { const h = haHass(f); return !!(h && h.connected); };
// Erstes passendes Element, auch in Shadow-DOM
const tief = (wurzel, sel) => {
  const stapel = [wurzel];
  while (stapel.length) {
    const r = stapel.pop(); const t = r.querySelector(sel); if (t) return t;
    r.querySelectorAll('*').forEach((el) => { if (el.shadowRoot) stapel.push(el.shadowRoot); });
  }
  return null;
};
const tippt = (d) => {
  let a = d && d.activeElement; while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
  return !!(a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable));
};
