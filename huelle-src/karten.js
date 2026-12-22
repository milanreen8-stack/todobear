// Karten ohne Home Assistant direkt in der Hülle
// Ersatz für die Bausteine der HA-Oberfläche, die die Karten benutzen; Symbole aus mdi.json (scripts/build.py)
const bausteine = async () => {
  let pfade = {};
  try { pfade = await (await fetch('mdi.json')).json(); } catch (e) {}
  if (!customElements.get('ha-icon')) {
    customElements.define('ha-icon', class extends HTMLElement {
      static get observedAttributes() { return ['icon']; }
      set icon(v) { this.setAttribute('icon', v); }
      get icon() { return this.getAttribute('icon'); }
      connectedCallback() { this.malen(); }
      attributeChangedCallback() { this.malen(); }
      malen() {
        if (!this.shadowRoot) this.attachShadow({ mode: 'open' }).innerHTML = '<style>:host{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;flex:none;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px);fill:currentColor}svg{width:100%;height:100%;display:block}</style><svg viewBox="0 0 24 24" aria-hidden="true"><path></path></svg>';
        this.shadowRoot.querySelector('path').setAttribute('d', pfade[(this.getAttribute('icon') || '').replace(/^mdi:/, '')] || '');
      }
    });
  }
  if (!customElements.get('ha-card')) customElements.define('ha-card', class extends HTMLElement { constructor() { super(); this.attachShadow({ mode: 'open' }).innerHTML = '<style>:host{display:block;position:relative}</style><slot></slot>'; } });
  if (!customElements.get('ha-menu-button')) customElements.define('ha-menu-button', class extends HTMLElement {});
};
// hass ohne Verbindung: Zustände und Listen aus dem gemerkten Stand, Aufrufe scheitern (die Karten reihen sie ein)
const offlineHass = (abb) => {
  const items = (ent) => ((lies(IK, {})[ent] || {}).items) || [];
  const dunkel = abb.dunkel == null ? !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) : abb.dunkel;
  return {
    states: abb.states, entities: abb.entities, user: abb.user, language: abb.language, locale: { language: abb.language },
    themes: { darkMode: dunkel }, selectedTheme: null,
    connection: {
      connected: false, addEventListener() {}, removeEventListener() {}, reconnect() { pruefen(); },
      subscribeMessage(cb, msg) {
        if (msg && msg.type === 'todo/item/subscribe') setTimeout(() => cb({ items: items(msg.entity_id) }), 0);
        return Promise.resolve(() => {});
      },
    },
    callService: () => Promise.reject(new Error('offline')),
    callWS: (m) => (m && m.type === 'todo/item/list' ? Promise.resolve({ items: items(m.entity_id) }) : Promise.reject(new Error('offline'))),
  };
};
const zeigeKarten = async () => {
  const abb = lies(HK, null);
  if (!abb || !abb.states || !abb.entities || !abb.user) return false;
  try {
    await bausteine();
    window.__fueHuelle = true; window.__fueFenster = true;
    await import(KARTEN);
  } catch (e) { return false; }
  if (!customElements.get('todo-app-listen')) return false;
  const box = document.getElementById('karten');
  karte = document.createElement('todo-app-listen'); karte.setConfig({}); karte.hass = offlineHass(abb);
  box.replaceChildren(karte); box.style.display = 'block'; startAuf(box); fueEigen = false; fueStatusleiste();
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (karte) karte.hass = offlineHass(abb); });
  return true;
};
// Karten für ohne Netz aktuell halten (der Service Worker legt sie im Speicher der App ab)
const kartenMerken = () => setTimeout(() => { fetch(KARTEN, { cache: 'no-cache' }).catch(() => {}); fetch('mdi.json', { cache: 'no-cache' }).catch(() => {}); }, 8000);
