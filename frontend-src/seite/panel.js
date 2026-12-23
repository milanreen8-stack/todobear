// Seite „TodoBear“ in der Seitenleiste (von der Integration angemeldet): die Listen-Karte über die ganze Fläche.
// Mit ?kiosk oder eingebettet (Handy- und Windows-App) ohne Seitenleiste und Menüknopf von Home Assistant.
// In der App den Hinweis „Verbindung getrennt. Wird erneut verbunden …“ von Home Assistant weglassen: Nach 5 min im
// Hintergrund trennt HA selbst, beim Zurückholen blitzte er darum jedes Mal kurz auf. Bleibt die Verbindung weg, meldet
// das der eigene Hinweis (fueOffline, nach 5 s). Andere Hinweise von HA und das Schließen (duration 0) bleiben.
// Die Karten laden auf jeder HA-Seite, darum nur auf der Seite „TodoBear“ selbst.
window.addEventListener('hass-notification', (e) => {
  if (!location.pathname.startsWith('/todo-app') || !fueKiosk()) return;
  if (e.detail && e.detail.id === 'connection-lost' && e.detail.duration !== 0) e.stopImmediatePropagation();
}, true);
const fueKioskHuelle = (versuch = 0) => {
  const ha = document.querySelector('home-assistant');
  const main = ha && ha.shadowRoot && ha.shadowRoot.querySelector('home-assistant-main');
  const drawer = main && main.shadowRoot && main.shadowRoot.querySelector('ha-drawer');
  if (!drawer || !drawer.shadowRoot) { if (versuch < 40) setTimeout(() => fueKioskHuelle(versuch + 1), 250); return; }
  // Kioskmodus von Home Assistant (ab HA 2026.2, wie bei App-Seiten): HA blendet die Seitenleiste samt ihrem Platz aus.
  // Sonst bleibt ab 871 px Breite links die leere Fläche der Leiste stehen (56 oder 256 px).
  if (!fueKioskHuelle._an) { fueKioskHuelle._an = true; window.dispatchEvent(new CustomEvent('hass-kiosk-mode', { detail: { enable: true } })); }
  const stil = (root, css) => {
    if (root.querySelector('style[data-todo-kiosk]')) return;
    const st = document.createElement('style'); st.dataset.todoKiosk = ''; st.textContent = css; root.appendChild(st);
  };
  // Rückfall per CSS: HA bis 2026.5 (mdc-drawer) und ab 2026.6 (sidebar-shell, app-content)
  stil(main.shadowRoot, 'ha-sidebar{display:none!important}ha-drawer{--mdc-drawer-width:0px!important}');
  stil(drawer.shadowRoot, '.mdc-drawer,.sidebar-shell{display:none!important}.mdc-drawer-app-content,.app-content{margin-left:0!important;margin-right:0!important;padding-left:0!important;padding-right:0!important;padding-inline-start:0!important}');
};
class TodoAppPanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = `<style>
      /* Feste Höhe (Bildschirm ohne sichere Ränder, die ha-panel-custom als Polster setzt): sonst wächst die Seite mit
         der Liste und das ganze HA-Fenster rollt, dann bleiben Seitenleiste und Titelzeile nicht stehen */
      :host{display:block;height:100vh;height:calc(100dvh - var(--safe-area-inset-top, 0px) - var(--safe-area-inset-bottom, 0px));background:var(--primary-background-color)}
      .kopf{display:none;align-items:center;gap:4px;height:var(--header-height,56px);padding:0 4px;box-sizing:border-box;
        background:var(--app-header-background-color,var(--primary-background-color));color:var(--app-header-text-color,var(--primary-text-color))}
      .kopf b{font:400 20px/1 var(--ha-font-family-body,Roboto,sans-serif);margin-left:4px}
      :host([kopf]) .kopf{display:flex}
      :host(:not([kopf])){--todo-seite-hoehe:calc(100dvh - var(--safe-area-inset-top, 0px) - var(--safe-area-inset-bottom, 0px))}
      .inhalt{height:100%;overflow:auto;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:rgba(127,127,127,.45) transparent}
      @media (pointer:coarse){.inhalt{scrollbar-width:none}.inhalt::-webkit-scrollbar{display:none}}
      :host([kopf]) .inhalt{height:calc(100% - var(--header-height,56px))}
    </style><div class="kopf"><span class="mb"></span><b>TodoBear</b></div><div class="inhalt" data-fue-roll></div>`;
  }
  set hass(hass) {
    this._hass = hass;
    if (!this._karte) {
      this._karte = document.createElement('todo-app-listen'); this._karte.setAttribute('seite', ''); this._karte.setConfig({});
      this.shadowRoot.querySelector('.inhalt').appendChild(this._karte);
      // Ganze Seite (Einstellungen, Einrichten, Einladung): Sie hat ihren eigenen Kopf
      this._karte.addEventListener('fue-ganz', (e) => { this._ganz = e.detail; this._kopf(); });
    }
    this._karte.hass = hass;
    this._kopf();
  }
  set narrow(n) { this._narrow = n; this._kopf(); }
  set panel(p) { this._panel = p; }
  set route(r) { this._route = r; }
  connectedCallback() { if (fueKiosk()) fueKioskHuelle(); }
  _kopf() {
    const zeigen = !!this._narrow && !fueKiosk() && !this._ganz;
    this.toggleAttribute('kopf', zeigen);
    if (!zeigen || !this._hass) return;
    if (!this._mb) { this._mb = document.createElement('ha-menu-button'); this.shadowRoot.querySelector('.mb').appendChild(this._mb); }
    this._mb.hass = this._hass; this._mb.narrow = this._narrow;
  }
}
if (!customElements.get('todo-app-panel')) customElements.define('todo-app-panel', TodoAppPanel);

window.customCards.push({ type: 'todo-app-listen', name: fueT('TodoBear: Listen'), description: fueT('Persönliche Aufgaben je Benutzer plus gemeinsame Einkaufsliste') });

