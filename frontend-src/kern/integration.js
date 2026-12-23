// Integration TodoBear (todo_app): Listen, Personen und Läden kommen aus ihrem Sensor, Änderungen laufen über ihre
// Aktionen. Ohne sie zeigen die Karten nur einen Hinweis.
const fueAppCache = new WeakMap();
const fueApp = (hass) => {
  if (!hass || !hass.entities) return null;
  let id = fueAppCache.get(hass.entities);
  if (id === undefined) {
    const e = Object.values(hass.entities).find((x) => x.platform === 'todo_app' && x.translation_key === 'shopping');
    id = e ? e.entity_id : null; fueAppCache.set(hass.entities, id);
  }
  const st = id && hass.states[id];
  return st && st.attributes.lists ? { id, a: st.attributes } : null;
};
// Konfigurationssensor der Integration lesen
const fueKA = (st) => {
  const a = (st && st.attributes) || {};
  return { liste: a.stores || [], laeden: a.shops || {}, standard: a.default || '', emoji: a.emoji || '', personen: a.persons || [], wagen: a.cart_hidden_until || 0, dateien: a.files || null, umbenennen: !!a.rename };
};
const fueSonst = (hass) => { const app = fueApp(hass); return (app && app.a.other) || (fueDe() ? 'Sonstiges' : 'Other'); };
// Einkaufslisten anderer Haushalte, die hier zu sehen sind (household_shopping.py)
const fueEkHaeuser = (hass) => { const app = fueApp(hass); return ((app && app.a.households) || []).filter((h) => h.shop_theirs).map((h) => ({ h, ...h.shop_theirs })); };
const FUE_FELD = { n: 'name', a: 'department', l: 'store', p: 'person', u: 'urgent', q: 'quantity', no: 'note' };
// Kein Push möglich (kein Handy mit der Home-Assistant-App zugeordnet, meldet die Integration ab 0.18.0)
const fueOhnePush = (hass, p) => { const app = fueApp(hass); return !!p && !!app && (app.a.no_push || []).includes(p); };
const fueAufgabenListe = (hass, p) => {
  const app = fueApp(hass);
  return app ? ((app.a.lists && app.a.lists.persons) || {})[p] || null : null;
};
// Hinweis statt Karte, solange die Integration fehlt (oder beim Start von Home Assistant noch nicht bereit ist)
const FUE_OHNE_APP_CSS = `:host([ohne-app]) ha-card{display:none}.ohne-app{display:none}
  :host([ohne-app]) .ohne-app{display:block;padding:16px 18px;border-radius:16px;background:var(--ha-card-background,var(--card-background-color));
    color:var(--primary-text-color);font:400 14px/1.5 var(--ha-font-family-body,Roboto,sans-serif)}
  .ohne-app b{display:block;font-size:16px;font-weight:500;margin-bottom:4px}.ohne-app a{color:var(--primary-color)}`;
const FUE_OHNE_APP_HTML = '<div class="ohne-app"><b>TodoBear ist nicht bereit</b><span>Home Assistant startet noch, oder die Integration ist nicht eingerichtet.</span> <a href="/_my_redirect/config_flow_start?domain=todo_app">TodoBear einrichten</a></div>';
const fueOhneApp = (el, hass) => {
  const ohne = !fueApp(hass);
  if (ohne && el.shadowRoot && !el.shadowRoot.querySelector('.ohne-app')) {
    const t = document.createElement('template'); t.innerHTML = `<style>${FUE_OHNE_APP_CSS}</style>${FUE_OHNE_APP_HTML}`;
    el.shadowRoot.append(t.content);
  }
  // Erst melden, wenn Home Assistant seine Entitäten geliefert hat, sonst blitzt der Hinweis beim Laden kurz auf
  el.toggleAttribute('ohne-app', ohne && !!hass.entities);
  return ohne;
};

