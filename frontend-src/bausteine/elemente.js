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
const fuePause = (ms) => new Promise((r) => { setTimeout(r, ms); });
const fueRuhig = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
// Offene Auswahlblätter, das oberste zuletzt: „Zurück“ (Android) schließt sie von oben, vor allem anderen (aufgaben/karte.js)
const fueWahlOffen = [];
const fueWahlAn = (box, zu) => { fueWahlOffen.push({ box, zu }); window.dispatchEvent(new Event('fue-wahl')); };
const fueWahlDa = () => { for (let i = fueWahlOffen.length - 1; i >= 0; i--) if (!fueWahlOffen[i].box.isConnected) fueWahlOffen.splice(i, 1); return fueWahlOffen.length > 0; };
const fueWahlZurueck = () => { if (!fueWahlDa()) return false; fueWahlOffen.pop().zu(); return true; };
/** Auswahl am Feld k öffnen, w breit: darunter, sonst darüber, wo sie ganz hinpasst; passt sie nirgends, so nah wie möglich */
const fueWahlLage = (box, k, w) => {
  const r = k.getBoundingClientRect(); const hoch = window.innerHeight; const s = box.style; w = Math.min(w, window.innerWidth - 24);
  s.width = w + 'px'; const links = Math.max(12, Math.min(r.left, window.innerWidth - w - 12)); s.left = links + 'px';
  const h = box.offsetHeight; const unter = r.bottom + 6; const ueber = r.top - 6 - h; const oben = unter + h > hoch - 12 && ueber >= 12;
  const y = oben ? ueber : Math.max(12, Math.min(unter, hoch - h - 12)); s.top = y + 'px';
  s.transformOrigin = `${Math.round(r.left + Math.min(r.width, w) / 2 - links)}px ${Math.round(Math.max(0, Math.min(h, r.top + r.height / 2 - y)))}px`;
};
const fueWahl = (sel, root, flach) => {
  if (sel._wahl) return sel._wahl;
  sel.classList.add('versteckt');
  const k = document.createElement('button'); k.type = 'button'; k.className = 'wahlk';
  const sync = () => {
    const o = sel.options[sel.selectedIndex]; const t = o ? o.textContent : '';
    const em = fueEmoji(teil(t).pop()); k.replaceChildren();
    if (em.e) k.appendChild(fueEmoEl(em.e, 18));
    const sp = document.createElement('span'); sp.className = 'wt'; sp.textContent = em.e ? em.rest : t; k.appendChild(sp);
    const pf = document.createElement('ha-icon'); pf.setAttribute('icon', 'mdi:menu-down'); pf.className = 'wp'; k.appendChild(pf);
  };
  const name = sel.getAttribute('aria-label'); if (name) k.setAttribute('aria-label', name);
  const teil = (t) => (flach ? [t] : t.split(' / '));
  k._sync = sync;
  new MutationObserver(sync).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['selected'] });
  sel.addEventListener('change', sync);
  k.addEventListener('click', () => {
    sync();
    const sch = document.createElement('div'); sch.className = 'wahl-s';
    const box = document.createElement('div'); box.className = 'wahl'; box.setAttribute('role', 'listbox');
    const zu = () => { sch.remove(); box.remove(); };
    sch.addEventListener('click', zu);
    let gruppe = null;
    [...sel.options].forEach((o) => {
      const teile = teil(o.textContent);
      if (teile.length > 1 && teile[0] !== gruppe) {
        gruppe = teile[0]; const h = document.createElement('div'); h.className = 'wg';
        const em = fueEmoji(gruppe); if (em.e) h.appendChild(fueEmoEl(em.e, 16)); h.appendChild(document.createTextNode(em.e ? em.rest : gruppe)); box.appendChild(h);
      } else if (teile.length === 1) gruppe = null;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'wo' + (teile.length > 1 ? ' kind' : '') + (o.value === sel.value ? ' an' : '');
      b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(o.value === sel.value));
      const em = fueEmoji(teile[teile.length - 1]); if (em.e) b.appendChild(fueEmoEl(em.e, 20));
      const sp = document.createElement('span'); sp.textContent = em.e ? em.rest : teile[teile.length - 1]; b.appendChild(sp);
      if (o.value === sel.value) { const h = document.createElement('ha-icon'); h.setAttribute('icon', 'mdi:check'); h.className = 'wh'; b.appendChild(h); }
      b.addEventListener('click', () => { zu(); const neu = sel._nochmal && o.value === sel.value ? '' : o.value; if (neu !== sel.value) { sel.value = neu; sel.dispatchEvent(new Event('change')); } sync(); });
      box.appendChild(b);
    });
    root.append(sch, box); fueWahlAn(box, zu);
    const r = k.getBoundingClientRect(); const unter = window.innerHeight - r.bottom - 18; box.style.maxHeight = Math.max(200, unter >= 280 ? unter : Math.max(unter, r.top - 18)) + 'px';
    fueWahlLage(box, k, Math.max(r.width, 260));
    const an = box.querySelector('.wo.an'); if (an) an.scrollIntoView({ block: 'center' });
  });
  sel.after(k); sync(); sel._wahl = k; return k;
};
