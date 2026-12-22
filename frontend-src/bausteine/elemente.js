const fueGross = (el) => {
  if (!(el instanceof Element)) return el;
  const ziel = el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' ? el : el.isContentEditable ? el.closest('[contenteditable]') : null;
  if (!ziel || ziel.hasAttribute('autocapitalize')) return el;
  if (ziel.tagName === 'INPUT' && !['', 'text'].includes((ziel.getAttribute('type') || '').toLowerCase())) return el;
  ziel.setAttribute('autocapitalize', 'sentences');
  return el;
};
if (!window.__fueGross) {
  window.__fueGross = true;
  const fueGrossEvent = (e) => {
    const pfad = e.composedPath ? e.composedPath() : [];
    if (pfad.some((n) => n.tagName && n.tagName.startsWith('FUE-'))) fueGross(pfad[0]);
  };
  document.addEventListener('pointerdown', fueGrossEvent, true);
  document.addEventListener('focusin', fueGrossEvent, true);
}
// Tastatur: nicht-native Bedienelemente (Zeilen, Reiter, Checkboxen) per Tab erreichbar, Enter/Leertaste lösen den Klick aus
const fueTaste = (el, rolle = 'button', an) => {
  el.tabIndex = 0; el.setAttribute('role', rolle);
  if (rolle === 'checkbox') el.setAttribute('aria-checked', an ? 'true' : 'false');
  el.addEventListener('keydown', (e) => { if (e.target !== el || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); el.click(); });
  return el;
};
const fueSym = (icon, groesse) => { const i = document.createElement('ha-icon'); i.setAttribute('icon', icon); if (groesse) i.style.setProperty('--mdc-icon-size', groesse + 'px'); return i; };
const fueText = (tag, cls, txt) => { const e = document.createElement(tag); e.className = cls; e.textContent = txt; return e; };
const fueHaptik = (art = 'success') => { try { window.dispatchEvent(new CustomEvent('haptic', { detail: art, bubbles: true, composed: true })); } catch (e) { /* egal */ } };
const fueIch = (hass) => { const u = hass && hass.user && hass.user.id; const p = u && Object.values(hass.states).find((x) => x.entity_id.startsWith('person.') && x.attributes.user_id === u); return p ? p.entity_id : ''; };
const fueWer = (hass, m) => {
  if (!m || !m.x) return '';
  // „ha“: abgehakt von einer Automation (todo_app.complete_task)
  const st = hass.states[m.x]; const n = m.x === 'ha' ? 'Home Assistant' : (st && st.attributes.friendly_name) || m.x.split('.')[1] || '';
  const t = m.xt ? new Date(m.xt) : null; const h = new Date(); h.setHours(0, 0, 0, 0);
  const z = t && !isNaN(t) ? (t >= h ? t.toLocaleTimeString(fueLoc(), { hour: '2-digit', minute: '2-digit' }) : t.toLocaleDateString(fueLoc(), { weekday: 'short', day: 'numeric', month: 'numeric' })) : '';
  return `✓ ${n}${z ? ' · ' + z : ''}`;
};
