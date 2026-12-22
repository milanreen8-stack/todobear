// To Do: Karten „Listen“ (todo-app-listen) und „Einkauf“ (todo-app-einkauf) für Home Assistant.
// Gebaut mit scripts/build.py nach custom_components/todo_app/frontend/todo-app.js; die Integration lädt die Datei
// auf jeder Seite des Frontends. Ohne eingerichtete Integration zeigen die Karten nur einen Hinweis.

window.customCards = window.customCards || [];
// Version der Karten: scripts/build.py setzt sie aus manifest.json ein (unten links im Menü zu sehen)
const FUE_VERSION = '__TODOBEAR_VERSION__';

// Sprache: Deutsch wie bisher; jede andere HA-Sprache bekommt Englisch (i18n-en.js). Übersetzt wird in der fertigen
// Karte (Text, placeholder, title, aria-label), Daten bleiben unberührt. Bei Deutsch ist die Schicht gar nicht aktiv.
let FUE_LANG = (() => { try { return String(JSON.parse(localStorage.getItem('selectedLanguage') || 'null') || navigator.language || 'de'); } catch (e) { return navigator.language || 'de'; } })().toLowerCase();
const fueDe = () => FUE_LANG.startsWith('de');
const fueLoc = () => (fueDe() ? 'de-DE' : FUE_LANG);
const fueSprache = (hass) => { const l = hass && ((hass.locale && hass.locale.language) || hass.language); if (l) FUE_LANG = String(l).toLowerCase(); };
const FUE_EN_MAP = new Map(Object.entries(FUE_EN));
const fueT = (s) => {
  if (fueDe() || typeof s !== 'string') return s;
  const t = s.trim(); if (!t) return s;
  let r = FUE_EN_MAP.get(t);
  if (r === undefined) {
    for (const [rx, en] of FUE_EN_RX) {
      const m = t.match(rx);
      if (m) { r = typeof en === 'function' ? en(fueT, ...m.slice(1)) : t.replace(rx, en); break; }
    }
  }
  if (r === undefined && t.includes(' · ')) { const x = t.split(' · ').map(fueT).join(' · '); if (x !== t) r = x; }
  if (r === undefined) { const v = t.match(/^([^\p{L}\p{N}\s„"(]{1,2}\s+)(.+)$/u); if (v) { const x = fueT(v[2]); if (x !== v[2]) r = v[1] + x; } }
  return r === undefined ? s : s.replace(t, () => r);
};
const FUE_I18N_ATTR = ['placeholder', 'title', 'aria-label'];
const fueI18nAttr = (el, a) => { const v = el.getAttribute(a); if (v) { const w = fueT(v); if (w !== v) el.setAttribute(a, w); } };
const fueI18nText = (n) => {
  const p = n.parentNode;
  if (!p || p.isContentEditable || p.nodeName === 'STYLE' || p.nodeName === 'SCRIPT' || p.nodeName === 'TEXTAREA') return;
  const v = fueT(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v;
};
const fueI18nBaum = (n) => {
  if (n.nodeType === 3) { fueI18nText(n); return; }
  if (n.nodeType !== 1 && n.nodeType !== 11) return;
  if (n.nodeType === 1) { if (n.nodeName === 'STYLE' || n.isContentEditable) return; FUE_I18N_ATTR.forEach((a) => fueI18nAttr(n, a)); }
  n.querySelectorAll('[placeholder],[title],[aria-label]').forEach((el) => FUE_I18N_ATTR.forEach((a) => fueI18nAttr(el, a)));
  const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let t;
  while ((t = w.nextNode())) fueI18nText(t);
};
const fueI18nRoots = new WeakSet();
const fueI18n = (root) => {
  if (!root || fueDe() || fueI18nRoots.has(root)) return;
  fueI18nRoots.add(root);
  fueI18nBaum(root);
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'childList') m.addedNodes.forEach(fueI18nBaum);
      else if (m.type === 'characterData') fueI18nText(m.target);
      else if (m.type === 'attributes') fueI18nAttr(m.target, m.attributeName);
    }
  }).observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: FUE_I18N_ATTR });
};

// Neue Version der Karten (Update ohne Neustart von HA): Der Lader der Integration (/todo_app/cards.js, views.CardsView)
// lädt die Karten unter einer Kennung ihres Inhalts (?v=…). Nennt er eine andere als die, mit der diese Seite läuft,
// bietet eine Leiste unten „Neu laden“ an. Geprüft wird beim Zurückholen der Seite, nach einer neuen Verbindung zu HA
// und sonst höchstens alle 5 Minuten. Ohne Kennung (Prüfaufbau, App-Hülle offline) gar nicht.
const FUE_STAND = (() => { try { return new URL(import.meta.url).searchParams.get('v') || ''; } catch (e) { return ''; } })();
const fueNeueVersion = (() => {
  let zuletzt = 0; let da = false; let leiste = null; let hass = null; const verb = new WeakSet();
  const zeigen = () => {
    if (leiste || !document.body) return;
    const dunkel = hass && hass.themes ? !!hass.themes.darkMode : matchMedia('(prefers-color-scheme: dark)').matches;
    const handy = innerWidth <= 720;
    leiste = document.createElement('div'); leiste.setAttribute('role', 'status');
    leiste.style.cssText = `position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom) + ${handy ? 96 : 24}px);z-index:9999;display:flex;align-items:center;gap:4px;box-sizing:border-box;min-height:48px;width:max-content;max-width:min(560px,calc(100vw - 24px));padding:4px 4px 4px 16px;border-radius:4px;box-shadow:0 3px 8px rgba(0,0,0,.3);font:400 14px/20px Roboto,'Roboto Flex',system-ui,sans-serif;background:${dunkel ? '#e6e0e9' : '#322f35'};color:${dunkel ? '#322f35' : '#f5eff7'}`;
    const text = document.createElement('span'); text.style.cssText = 'flex:1;padding:6px 8px 6px 0'; text.textContent = fueT('TodoBear wurde aktualisiert');
    const knopf = document.createElement('button'); knopf.textContent = fueT('Neu laden');
    knopf.style.cssText = `flex:none;height:40px;padding:0 12px;border:0;border-radius:20px;background:none;cursor:pointer;font-family:inherit;font-size:14px;line-height:20px;font-weight:500;color:${dunkel ? '#2d5da1' : '#a8c7fa'}`;
    knopf.addEventListener('click', () => location.reload());
    const zu = document.createElement('button'); zu.title = fueT('Schließen'); zu.setAttribute('aria-label', zu.title);
    zu.style.cssText = 'flex:none;width:40px;height:40px;border:0;border-radius:20px;background:none;cursor:pointer;color:inherit;display:grid;place-items:center;--mdc-icon-size:20px';
    zu.appendChild(fueSym('mdi:close', 20)); zu.addEventListener('click', () => { leiste.remove(); });
    leiste.append(text, knopf, zu); document.body.appendChild(leiste);
  };
  const pruefen = (sofort) => {
    if (!FUE_STAND || da || document.visibilityState === 'hidden' || navigator.onLine === false) return;
    if (Date.now() - zuletzt < (sofort ? 20000 : 300000)) return;
    zuletzt = Date.now();
    fetch('/todo_app/cards.js', { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')).then((t) => {
      const m = /[?&]v=([\w.-]+)/.exec(t); if (m && m[1] !== FUE_STAND) { da = true; zeigen(); }
    }).catch(() => {});
  };
  if (FUE_STAND) { document.addEventListener('visibilitychange', () => pruefen(true)); setInterval(() => pruefen(), 300000); zuletzt = Date.now(); }
  return {
    pruefen,
    // aus set hass der Karten: nach einer neuen Verbindung (z. B. nach dem Neustart von HA) gleich nachsehen
    hass(h) {
      hass = h; if (!FUE_STAND || !h || !h.connection || verb.has(h.connection)) return;
      verb.add(h.connection);
      try { h.connection.addEventListener('ready', () => pruefen(true)); } catch (e) { /* egal */ }
    },
  };
})();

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
  return { liste: a.stores || [], laeden: a.shops || {}, standard: a.default || '', emoji: a.emoji || '', personen: a.persons || [], wagen: a.cart_hidden_until || 0, dateien: a.files || null };
};
const fueSonst = (hass) => { const app = fueApp(hass); return (app && app.a.other) || (fueDe() ? 'Sonstiges' : 'Other'); };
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
const fueZiehbar = (box, fertig) => {
  box.querySelectorAll(':scope > .sort').forEach((el) => {
    const g = el.querySelector(':scope > .zz .griff, :scope > .griff'); if (!g) return;
    g.style.touchAction = 'none';
    g.addEventListener('pointerdown', (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      try { g.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
      el.classList.add('zieht'); fueHaptik('light');
      const mv = (m) => {
        const andere = [...box.querySelectorAll(':scope > .sort')].filter((o) => o !== el);
        const ziel = andere.find((o) => { const rr = o.getBoundingClientRect(); return m.clientY < rr.top + rr.height / 2; });
        if (ziel) { if (ziel.previousElementSibling !== el) box.insertBefore(el, ziel); } else if (andere.length) { const l = andere[andere.length - 1]; if (l.nextElementSibling !== el) l.after(el); }
      };
      const up = () => {
        g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
        el.classList.remove('zieht');
        fertig([...box.querySelectorAll(':scope > .sort')].map((o) => o.dataset.key));
      };
      g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    });
  });
};
const fueTastatur = (() => {
  let huelle = 0;
  const abos = new Set();
  let diag = null;
  const messen = () => {
    const ih = window.innerHeight; const vv = window.visualViewport;
    const vvUnten = vv ? vv.height + vv.offsetTop : ih;
    const hu = huelle > 0 && huelle < ih ? huelle : ih;
    const kleinste = Math.round(Math.min(ih, vvUnten, hu));
    // Bis 2 px sind Rundung (Maßstab der App-Hülle ungleich 1), keine Tastatur
    const sicht = ih - kleinste > 2 ? kleinste : ih;
    return { ih, vvh: vv ? Math.round(vv.height) : null, vvo: vv ? Math.round(vv.offsetTop) : null, huelle, sicht, unten: ih - sicht };
  };
  const diagAn = () => { try { return /[?&]diag(=1)?(&|$)/.test(location.search) || localStorage.getItem('fue-diag') === '1'; } catch (e) { return false; } };
  const diagZeigen = (m) => {
    if (!diagAn()) { if (diag) { diag.remove(); diag = null; } return; }
    if (!diag) {
      diag = document.createElement('div');
      diag.style.cssText = 'position:fixed;top:4px;right:4px;z-index:99999;background:rgba(0,0,0,.78);color:#fff;font:11px/1.35 monospace;padding:4px 7px;border-radius:6px;pointer-events:none;white-space:pre';
      document.body.appendChild(diag);
    }
    let aussen = '';
    try {
      const t = window.top; const v = t.visualViewport; const k = t.navigator.virtualKeyboard; const q = k && k.boundingRect; const f = t.document.querySelector('iframe#live');
      const z = (n) => Math.round(n * 10) / 10;
      aussen = `\naußen ${t.innerWidth}x${t.innerHeight}  vv ${z(v.height)}+${z(v.offsetTop)} x${z(v.scale)}\nVK ${q ? `${z(q.top)}+${z(q.height)}` : '–'}  Schirm ${t.screen.height}  Fenster ${t.outerWidth}x${t.outerHeight}`
        + `\nRand ${f ? z(parseFloat(t.getComputedStyle(f).paddingTop)) : '–'}  Rahmen ${f ? z(f.getBoundingClientRect().height) : '–'}  Chrome ${(navigator.userAgent.match(/Chrome\/(\d+)/) || [])[1] || '–'}`;
    } catch (e) { /* egal */ }
    diag.textContent = `innen ${m.ih}  vv ${m.vvh}+${m.vvo}\nhuelle ${m.huelle || '–'}  sicht ${m.sicht}\nTastatur ${m.unten}${aussen}`;
  };
  const melden = () => { const m = messen(); abos.forEach((f) => { try { f(m); } catch (e) { /* egal */ } }); diagZeigen(m); };
  const nachher = () => { melden(); setTimeout(melden, 120); setTimeout(melden, 350); };
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', nachher); window.visualViewport.addEventListener('scroll', melden); }
  window.addEventListener('resize', nachher);
  window.addEventListener('message', (e) => { if (e.origin === location.origin && e.data && e.data.fueSicht) { huelle = e.data.fueSicht; melden(); } });
  document.addEventListener('focusin', nachher, true);
  document.addEventListener('focusout', () => setTimeout(melden, 300), true);
  // Messwerte oben rechts ein- und ausblenden (fünfmal auf die Versionsnummer im Menü tippen, oder ?diag=1)
  const diagWechseln = () => { try { if (localStorage.getItem('fue-diag') === '1') localStorage.removeItem('fue-diag'); else localStorage.setItem('fue-diag', '1'); } catch (e) { /* egal */ } melden(); };
  return { messen, nachher, diagWechseln, an: (f) => { abos.add(f); f(messen()); return () => abos.delete(f); } };
})();
// zu(schliessen): nur bei Feldern, die hinter der Leiste mit FAB versteckt sind. Gibt zurück, ob das so ist, und
// schließt das Feld bei schliessen = true. Geht die Tastatur zu, wird ein leeres Feld dann an Ort und Stelle
// ausgeblendet, statt erst nach unten zu rutschen und dort noch kurz stehen zu bleiben.
// Das Feld folgt dem sichtbaren unteren Rand (sicht). Android verkleinert je nach Umgebung das ganze Fenster (App,
// HA-App) oder nur den sichtbaren Bereich, und Fenstergröße und Meldung der Hülle kommen in beliebiger Reihenfolge.
// Ändert sich die Fensterhöhe, setzt die Verschiebung deshalb dort an, wo das Feld gerade zu sehen ist: kein Sprung.
const fueTastaturLeiste = (leiste, inp, aktiv, zu) => {
  if (inp._fueTl) return;
  inp._fueTl = true;
  let vorher = null; let halt = 0;
  inp.addEventListener('touchend', (e) => {
    if (!aktiv() || inp.getRootNode().activeElement === inp) return;
    e.preventDefault();
    try { inp.focus({ preventScroll: true }); } catch (x) { inp.focus(); }
  }, { passive: false });
  // ziel: Verschiebung nach oben (px), null = an Ort und Stelle bleiben. dIh: Änderung der Fensterhöhe seit der
  // letzten Meldung. Die Verschiebung liegt auf translate (eigene Animation), transform bleibt dem Ein- und Ausblenden.
  let anim = null; let zielAlt = 0;
  const lage = (ziel, dIh) => {
    if (!dIh && ziel !== null && (ziel > 0 ? -ziel : 0) === zielAlt) return; // läuft schon dorthin
    const cs = getComputedStyle(leiste);
    const tr = (cs.translate || 'none').split(' '); const jetzt = tr.length > 1 ? parseFloat(tr[1]) || 0 : 0;
    const start = jetzt - (dIh || 0);
    const z = ziel === null ? start : (ziel > 0 ? -ziel : 0);
    if (anim) { anim.cancel(); anim = null; }
    zielAlt = z; leiste.style.translate = Math.abs(z) > 0.5 ? `0 ${z}px` : '';
    if (Math.abs(start - z) > 0.5 && +cs.opacity > 0 && !fueRuhig()) anim = leiste.animate([{ translate: `0 ${start}px` }, { translate: `0 ${z}px` }], { duration: 280, easing: 'cubic-bezier(.2,0,0,1)' });
  };
  const weg = () => { if (anim) { anim.cancel(); anim = null; } zielAlt = 0; leiste.style.translate = ''; };
  let schliesst = false; // leeres Feld blendet gerade an Ort und Stelle aus: weitere Meldungen bewegen es nicht mehr
  fueTastatur.an((m) => {
    const alt = vorher; vorher = m;
    if (!aktiv()) { weg(); return; }
    const dIh = alt ? m.ih - alt.ih : 0;
    if (schliesst) { if (dIh) lage(null, dIh); return; }
    const fokus = inp.getRootNode().activeElement === inp;
    if (zu && alt && m.sicht > alt.sicht + 40 && !(fokus && inp.value) && zu(false)) {
      schliesst = true;
      if (fokus) { zu(true); inp.blur(); }
      lage(null, dIh);
      clearTimeout(halt); halt = setTimeout(() => { schliesst = false; weg(); }, 280);
      return;
    }
    lage(m.unten, dIh);
  });
  inp.addEventListener('focus', () => { if (schliesst) { schliesst = false; clearTimeout(halt); } fueTastatur.nachher(); });
  inp.addEventListener('blur', () => setTimeout(fueTastatur.nachher, 300));
};
// Per FAB geöffnetes Feld erst zeigen, wenn die Tastatur Platz gemacht hat. Android verkleinert das Fenster sofort und
// lässt die Tastatur erst danach in die Lücke fahren; sonst taucht das Feld unten auf und springt dann hoch. Die Leiste
// verschwindet in dem Moment ganz, statt mit dem Fensterrand hochzuspringen. Ohne Tastatur (Maus) gleich zeigen.
const fueFeldMitTastatur = (feld, leiste) => {
  if (!feld || !window.matchMedia('(pointer: coarse)').matches) return;
  const m0 = fueTastatur.messen(); let aus = null; let fertig = false; let uhr = 0;
  const los = () => {
    if (fertig) return; fertig = true; clearTimeout(uhr); if (aus) aus();
    if (leiste) leiste.getAnimations().forEach((a) => { try { a.finish(); } catch (e) { /* egal */ } });
    requestAnimationFrame(() => feld.classList.remove('tw'));
  };
  feld.classList.add('tw');
  uhr = setTimeout(los, 450);
  aus = fueTastatur.an((m) => { if (Math.abs(m.sicht - m0.sicht) > 80) los(); });
};
const fueEmojiRx = /^((?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:\uFE0F|\u20E3|\p{Emoji_Modifier}|\u200D(?:\p{Extended_Pictographic}|\p{Regional_Indicator}))*)\s*/u;
const fueEmoji = (t) => { const m = String(t || '').match(fueEmojiRx); return m ? { e: m[1], rest: String(t).slice(m[0].length) } : { e: '', rest: String(t || '') }; };
const FUE_EMO_MDI = {
  '📋': 'clipboard-text-outline', '✅': 'check-circle-outline', '⭐': 'star-outline', '🏠': 'home-outline', '🛠️': 'tools', '🧹': 'broom',
  '🧺': 'basket-outline', '🛒': 'cart-outline', '🐻': 'teddy-bear', '🍞': 'bread-slice-outline', '🍎': 'food-apple-outline', '🍷': 'glass-wine',
  '☕': 'coffee-outline', '🎁': 'gift-outline', '🎄': 'pine-tree', '🎂': 'cake-variant-outline', '🙏': 'hands-pray', '❤️': 'heart-outline',
  '👶': 'baby-face-outline', '🐶': 'dog', '🌱': 'sprout-outline', '🌸': 'flower-outline', '💡': 'lightbulb-outline', '📦': 'package-variant-closed',
  '📬': 'email-outline', '💼': 'briefcase-outline', '💰': 'cash', '📚': 'book-open-variant', '🎓': 'school-outline', '✈️': 'airplane',
  '🚗': 'car-outline', '🏖️': 'beach', '⛰️': 'image-filter-hdr', '🎮': 'controller', '🎬': 'movie-open-outline', '🎵': 'music',
  '🏋️': 'dumbbell', '🩺': 'stethoscope', '🧾': 'receipt-text-outline', '📅': 'calendar-month-outline',
  '🔧': 'wrench-outline', '🔨': 'hammer', '🧰': 'toolbox-outline', '🔥': 'fire', '📱': 'cellphone', '💻': 'laptop', '🖥️': 'monitor',
  '🛡️': 'shield-outline', '🔒': 'lock-outline', '🔑': 'key-outline', '📷': 'camera-outline', '🌿': 'leaf', '🪴': 'flower-outline',
  '🔌': 'power-plug-outline', '🔋': 'battery-outline', '⚡': 'lightning-bolt-outline', '💧': 'water-outline', '🌡️': 'thermometer',
  '🚿': 'shower', '🛏️': 'bed-outline', '🔔': 'bell-outline', '📝': 'note-edit-outline', '📌': 'pin-outline', '🏡': 'home-variant-outline',
  '🏢': 'office-building-outline', '🐾': 'paw-outline', '🐱': 'cat', '👕': 'tshirt-crew-outline', '💊': 'pill', '🍽️': 'silverware-fork-knife',
  '🎉': 'party-popper', '📞': 'phone-outline', '✉️': 'email-outline', '🧠': 'head-lightbulb-outline', '💬': 'chat-outline', '🌍': 'earth',
  '🚲': 'bicycle', '⚽': 'soccer', '🎨': 'palette-outline', '📖': 'book-open-page-variant-outline', '🗑️': 'trash-can-outline'
};
const FUE_EMOJIS = Object.keys(FUE_EMO_MDI);
const fueEmoMdi = (e) => { if (!e) return null; const k = Object.keys(FUE_EMO_MDI).find((x) => x.replace(/\uFE0F/g, '') === e.replace(/\uFE0F/g, '')); return k ? 'mdi:' + FUE_EMO_MDI[k] : null; };
const fueEmoEl = (e, groesse) => {
  const m = fueEmoMdi(e);
  if (m) { const i = document.createElement('ha-icon'); i.setAttribute('icon', m); i.className = 'emo'; if (groesse) i.style.setProperty('--mdc-icon-size', groesse + 'px'); return i; }
  const sp = document.createElement('span'); sp.className = 'emo emo-grau'; sp.textContent = e; return sp;
};
const fueTitelEl = (text, groesse) => {
  const em = fueEmoji(text); const f = document.createDocumentFragment();
  if (em.e) { const el = fueEmoEl(em.e, groesse); el.style.marginRight = '6px'; el.style.verticalAlign = '-3px'; f.appendChild(el); f.appendChild(document.createTextNode(em.rest)); } else f.appendChild(document.createTextNode(text));
  return f;
};
const fueEmojiWahl = (inp, aufNeu) => {
  const b = document.createElement('button'); b.className = 'emok'; b.type = 'button';
  const g = document.createElement('div'); g.className = 'emog'; g.style.display = 'none';
  const zeigen = () => {
    const e = fueEmoji(inp.value).e; b.replaceChildren();
    if (e) b.appendChild(fueEmoEl(e, 20)); else { const i = document.createElement('ha-icon'); i.setAttribute('icon', 'mdi:emoticon-outline'); b.appendChild(i); }
  };
  FUE_EMOJIS.forEach((em) => {
    const x = document.createElement('span'); x.title = em; x.appendChild(fueEmoEl(em, 22));
    x.addEventListener('mousedown', (e) => e.preventDefault());
    x.addEventListener('click', () => { inp.value = `${em} ${fueEmoji(inp.value).rest}`; g.style.display = 'none'; zeigen(); if (aufNeu) aufNeu(); inp.focus(); });
    g.appendChild(x);
  });
  const ohne = document.createElement('span'); ohne.appendChild(fueSym('mdi:close', 22)); ohne.title = 'ohne Emoji';
  ohne.addEventListener('click', () => { inp.value = fueEmoji(inp.value).rest; g.style.display = 'none'; zeigen(); if (aufNeu) aufNeu(); inp.focus(); });
  g.appendChild(ohne);
  b.addEventListener('mousedown', (e) => e.preventDefault());
  b.addEventListener('click', () => { g.style.display = g.style.display === 'none' ? 'grid' : 'none'; });
  inp.addEventListener('input', zeigen);
  zeigen();
  return { knopf: b, raster: g };
};
const FUE_EMO_CSS = `.emok{flex:none;width:34px;height:34px;border-radius:6px;border:1px solid var(--divider-color);background:var(--card-background-color);font-size:18px;cursor:pointer;padding:0;line-height:1}
      .emog{grid-template-columns:repeat(auto-fill,minmax(36px,1fr));gap:2px;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:8px;padding:6px;margin:4px 0 8px}
      .emog span{font-size:20px;text-align:center;padding:4px 0;border-radius:6px;cursor:pointer;user-select:none}
      .emog span:active{background:rgba(var(--rgb-primary-color),.15)}
      .emo{width:20px;text-align:center;font-size:16px;flex:none;line-height:1;--mdc-icon-size:20px;color:var(--secondary-text-color)}
      .emo-grau{color:transparent;text-shadow:0 0 0 var(--secondary-text-color)}
      .emog span{display:flex;align-items:center;justify-content:center;color:var(--primary-text-color)}
      .emog .emo{color:var(--primary-text-color)}
      .emog .emo-grau,.emok .emo-grau{text-shadow:0 0 0 var(--primary-text-color)}
      .emok{display:inline-flex;align-items:center;justify-content:center;color:var(--primary-text-color)}
      .emok .emo{color:var(--primary-text-color)}`;
const fueFeiern = (wurzel, text, figuren) => {
  fueHaptik('heavy'); setTimeout(() => fueHaptik('success'), 180);
  const ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:50;overflow:hidden';
  const t = document.createElement('div'); t.textContent = text;
  t.style.cssText = 'position:absolute;left:50%;top:38%;transform:translate(-50%,-50%) scale(.6);background:var(--card-background-color);color:var(--primary-text-color);border:1px solid var(--divider-color);box-shadow:0 10px 30px rgba(0,0,0,.45);border-radius:12px;padding:14px 22px;font-size:20px;font-weight:600;opacity:0;white-space:nowrap';
  box.appendChild(t); wurzel.appendChild(box);
  const S = fueSzene(wurzel, { box, baer: figuren === 'wagen' });
  if (figuren === 'wagen' && !ruhig && !fueBaerAus()) fueBaerWagen(S, 4200);
  else if (figuren && figuren.length && figuren !== 'wagen') {
    const f = document.createElement('div');
    f.style.cssText = 'position:absolute;left:50%;top:38%;transform:translate(-50%,-125%);display:flex;align-items:flex-end;gap:6px;font-size:64px;line-height:1;opacity:0';
    box.appendChild(f);
    f.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: 2400, fill: 'forwards' });
    figuren.forEach((z, i) => {
      const e = document.createElement('span'); e.textContent = z;
      if (i === Math.floor(figuren.length / 2)) e.style.fontSize = '78px';
      f.appendChild(e);
      if (!ruhig) {
        const mitte = i === Math.floor(figuren.length / 2);
        e.animate(mitte
          ? [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(0deg)' }]
          : [{ transform: 'translateY(0)' }, { transform: 'translateY(-26px) rotate(' + (i < figuren.length / 2 ? '-' : '') + '10deg)' }, { transform: 'translateY(0)' }],
        { duration: mitte ? 600 : 520, delay: i * 90, iterations: 4, easing: 'ease-in-out' });
      }
    });
  }
  t.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.05)', offset: 0.25 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.8 }, { opacity: 0, transform: 'translate(-50%,-60%) scale(1)' }], { duration: figuren === 'wagen' ? 4100 : 2200, easing: 'ease-out', fill: 'forwards' });
  if (!ruhig) {
    const farben = ['#ff5449', '#f5c542', '#4f9a5b', '#4f8fe0', '#f08a4b', '#ff6e9c', '#4fc7d9', '#8d63d6'];
    const w = window.innerWidth; const h = window.innerHeight;
    for (let i = 0; i < 70; i++) {
      const c = document.createElement('i');
      const g = 6 + Math.random() * 6;
      c.style.cssText = `position:absolute;left:${w / 2}px;top:${h * 0.62}px;width:${g}px;height:${g * (Math.random() < 0.5 ? 1 : 0.45)}px;background:${farben[i % farben.length]};border-radius:${['50%', '999px', '35%'][i % 3]}`;
      box.appendChild(c);
      const winkel = (-90 + (Math.random() - 0.5) * 140) * Math.PI / 180; const v = h * (0.35 + Math.random() * 0.4);
      const zx = Math.cos(winkel) * v; const zy = Math.sin(winkel) * v;
      c.animate([
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${zx}px,${zy}px) rotate(${Math.random() * 540}deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${zx * 1.25}px,${zy + h * 0.55}px) rotate(${Math.random() * 1080}deg)`, opacity: 0 }
      ], { duration: 1700 + Math.random() * 900, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
    }
  }
  S.fx.fueZeit(() => S.ende(250), figuren === 'wagen' ? 4550 : 2550);
};
const fueRuhig = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
// Bären-Animationen pro Gerät aus (Schalter hinter dem Avatar in der To-Do-App, localStorage fue-baer-aus).
const fueBaerAus = () => fueMerk('fue-baer-aus') === '1';
const fueZaehl = (k) => {
  if (k.startsWith('fue-baer') && fueBaerAus()) return false;
  const neuZiel = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); return Math.max(2, Math.min(5, Math.round(3 + z * 1))); };
  let s = {}; try { s = JSON.parse(fueMerk(k) || '{}') || {}; } catch (e) { s = {}; }
  if (!s.z) s.z = neuZiel();
  s.n = (s.n || 0) + 1;
  const pause = Date.now() - (window.__fueBaerZuletzt || 0) < 10000;
  const los = s.n >= s.z && !pause; if (los) { s.n = 0; s.z = neuZiel(); window.__fueBaerZuletzt = Date.now() + 60000; }
  fueMerk(k, JSON.stringify(s)); return los;
};
const FUE_BAER_CSS = '.fbaer{position:absolute;pointer-events:none}.fbaer svg{display:block;width:100%;height:100%;overflow:visible}.fbaer .l1{transform-origin:33.5px 80px}.fbaer .l2{transform-origin:46.5px 80px}.fbaer .ar{transform-origin:54px 60px}.fbaer .al{transform-origin:26px 60px}.fbaer.lauf .l1{animation:fbs .28s ease-in-out infinite alternate}.fbaer.lauf .l2{animation:fbs .28s ease-in-out infinite alternate-reverse}.fbaer.lauf .kp{animation:fbob .28s ease-in-out infinite alternate}.fbaer.wink .ar{animation:fwk .3s ease-in-out infinite alternate}@keyframes fbs{from{transform:rotate(-24deg)}to{transform:rotate(24deg)}}@keyframes fbob{from{transform:translateY(0)}to{transform:translateY(-2px)}}@keyframes fwk{from{transform:rotate(-10deg)}to{transform:rotate(-70deg)}}.fsb{position:absolute;pointer-events:none}.fsb .dreh{width:100%;height:100%;transition:transform .14s ease-in-out}.fgans .dreh{transition:transform .14s ease-in-out}.fsb.links .dreh{transform:scaleX(-1)}.fsb svg{display:block;width:100%;height:100%;overflow:visible}.fsb .nb,.fsb .fb{transform-origin:47px 72px}.fsb .na{transform-origin:58px 44px}.fsb .fa{transform-origin:56px 44px}.fsb.geht .nb{animation:fbs2 .32s ease-in-out infinite alternate}.fsb.geht .fb{animation:fbs2 .32s ease-in-out infinite alternate-reverse}.fsb.geht .kp{animation:fbob .16s ease-in-out infinite alternate}.fsb.geht:not(.schiebt):not(.zieht) .na{animation:farm .32s ease-in-out infinite alternate-reverse}.fsb.geht:not(.schiebt):not(.zieht) .fa{animation:farm .32s ease-in-out infinite alternate}.fsb.schiebt .na,.fsb.schiebt .fa{transform:rotate(-8deg)}.fsb.schiebt .kp{transform:rotate(4deg)}.fsb .rumpf{transform-origin:45px 76px;transition:transform .2s}.fsb.geht .rumpf,.fsb.schiebt .rumpf,.fsb.zieht .rumpf{transform:rotate(12deg)}.fsb.renn .nb{animation-duration:.17s}.fsb.renn .fb{animation-duration:.17s}.fbaer .kopf{transform-origin:40px 34px}.fbaer.klatsch .al{animation:fkl .22s ease-in-out infinite alternate}.fbaer.klatsch .ar{animation:fkr .22s ease-in-out infinite alternate}@keyframes fkl{from{transform:rotate(0)}to{transform:rotate(-45deg)}}@keyframes fkr{from{transform:rotate(0)}to{transform:rotate(45deg)}}.fgans .gb1,.fgans .gb2{transform-origin:48px 74px}.fgans .hals{transform-origin:58px 60px}.fgans .gr{transform-origin:40px 80px}.fgans .fl{transform-origin:52px 56px}.fgans .sn{transform-origin:79px 17px}.fgans.links .dreh{transform:scaleX(-1)}.fgans.watschel .gb1{animation:fgw .22s ease-in-out infinite alternate}.fgans.watschel .gb2{animation:fgw .22s ease-in-out infinite alternate-reverse}.fgans.flatter .fl{animation:ffl .12s ease-in-out infinite alternate}@keyframes fgw{from{transform:rotate(-22deg)}to{transform:rotate(22deg)}}@keyframes ffl{from{transform:rotate(10deg)}to{transform:rotate(-60deg)}}.fsb.sitzt .nb,.fsb.sitzt .fb{transform:rotate(-80deg)}.fsb.sitzt .na,.fsb.sitzt .fa{transform:rotate(18deg)}.fsb.hoch.sitzt .na{transform:rotate(-110deg)}.fsb.streich .na{animation:fstr .35s ease-in-out infinite alternate}@keyframes fstr{from{transform:rotate(-10deg)}to{transform:rotate(15deg)}}.fsb.wink .na{animation:fwk2 .3s ease-in-out infinite alternate}@keyframes fwk2{from{transform:rotate(-80deg)}to{transform:rotate(-130deg)}}.fsb .kopf2{transform-origin:46px 30px}.fsb.nick .kopf2{animation:fni .25s ease-in-out 2 alternate}@keyframes fni{from{transform:rotate(0)}to{transform:rotate(12deg)}}.fsb .na,.fsb .fa{transition:transform .15s}.fsb.haengt .na,.fsb.haengt .fa{transform:rotate(75deg)}.fsb.haengt.geht .na{animation:fhg .32s ease-in-out infinite alternate}.fsb.haengt.geht .fa{animation:fhg .32s ease-in-out infinite alternate-reverse}@keyframes fhg{from{transform:rotate(60deg)}to{transform:rotate(90deg)}}.fsb.trag .na,.fsb.trag .fa{transform:rotate(-70deg)}.fsb.hoch .na{transform:rotate(-100deg)}.fbaer .al,.fbaer .ar{transition:transform .15s}.fbaer.fang .al{transform:rotate(70deg)}.fbaer.fang .ar{transform:rotate(-70deg)}.fbaer.zieh .al{transform:rotate(80deg)}.fbaer.zieh .ar{transform:rotate(-80deg)}.fbaer.halt .al{transform:rotate(40deg)}.fbaer.halt .ar{transform:rotate(-40deg)}.fbaer.jubel .al{transform:rotate(100deg)}.fbaer.jubel .ar{transform:rotate(-100deg)}.fbaer.tipp .al{animation:fta .16s ease-in-out infinite alternate}.fbaer.tipp .ar{animation:fta .16s ease-in-out infinite alternate-reverse}.fbaer.bauch .al{animation:fba .3s ease-in-out infinite alternate}@keyframes fba{from{transform:rotate(40deg) translateY(0)}to{transform:rotate(55deg) translateY(3px)}}@keyframes fta{from{transform:translateY(0)}to{transform:translateY(-4px)}}.fsb.zieht .na,.fsb.zieht .fa{transform:rotate(160deg)}.fsb.zieht .kp{transform:rotate(8deg)}.fsb.tippt .na{animation:ftipp .35s ease-in-out 1}@keyframes fbs2{from{transform:rotate(-28deg)}to{transform:rotate(28deg)}}@keyframes farm{from{transform:rotate(-30deg)}to{transform:rotate(20deg)}}@keyframes ftipp{0%,100%{transform:rotate(0)}50%{transform:rotate(55deg)}}';
const FUE_BAER_SVG = '<svg viewBox="0 0 80 100"><g class="l1"><rect x="28" y="78" width="11" height="16" rx="5.5" fill="#a0602e"/></g><g class="l2"><rect x="41" y="78" width="11" height="16" rx="5.5" fill="#a0602e"/></g><g class="kp"><ellipse cx="40" cy="66" rx="19" ry="16" fill="#c98352"/><ellipse cx="40" cy="69" rx="10" ry="9" fill="#ffdbc9"/><g class="al"><ellipse cx="22" cy="62" rx="7" ry="5" fill="#a0602e"/></g><g class="ar"><ellipse cx="58" cy="62" rx="7" ry="5" fill="#a0602e"/></g><circle cx="24" cy="18" r="8" fill="#a0602e"/><circle cx="56" cy="18" r="8" fill="#a0602e"/><g class="kopf"><ellipse cx="40" cy="34" rx="22" ry="18" fill="#c98352"/><ellipse cx="40" cy="40" rx="8" ry="5" fill="#ffdbc9"/><ellipse cx="40" cy="37" rx="3" ry="2.2" fill="#331200"/><circle cx="32" cy="30" r="2.2" fill="#331200"/><circle cx="48" cy="30" r="2.2" fill="#331200"/></g></g></svg>';
const FUE_WAGEN_SVG = '<svg viewBox="0 0 70 60" style="display:block;width:100%;height:100%"><circle cx="28" cy="30" r="5" fill="#f08a4b"/><path d="M38 33Q44 24 51 28" stroke="#f5c542" stroke-width="4" fill="none" stroke-linecap="round"/><g fill="#8d63d6"><circle cx="57" cy="27" r="2.4"/><circle cx="60" cy="31" r="2.4"/><circle cx="55" cy="31" r="2.4"/><circle cx="58" cy="35" r="2.4"/></g><rect x="27" y="0" width="7" height="20" rx="3.5" fill="#e0a15a" transform="rotate(32 30 10)"/><path d="M27 6l3 2M26 10l3 2M25 14l3 2" stroke="#b9773f" stroke-width="1.2" stroke-linecap="round" transform="rotate(32 30 10)"/><circle cx="21" cy="11" r="6" fill="#4f9a5b"/><circle cx="24" cy="8" r="4.5" fill="#7ccf8a"/><path d="M38 5l4-4 4 4v12h-8z" fill="#f1f0f4"/><rect x="38" y="9" width="8" height="4" fill="#4f8fe0"/><rect x="49" y="5" width="6" height="12" rx="2" fill="#4f9a5b"/><rect x="50.5" y="1" width="3" height="5" rx="1" fill="#4f9a5b"/><circle cx="60" cy="12" r="4.6" fill="#ff5449"/><path d="M60 7.5q1-2 3-2" stroke="#4f9a5b" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M17 24H63M19 32H60" stroke="#8e9099" stroke-width="1.5" opacity=".55"/><path d="M2 6h10l8 34h38l8-24H16" stroke="#8e9099" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/><circle cx="26" cy="52" r="5" fill="#5d5f67"/><circle cx="54" cy="52" r="5" fill="#5d5f67"/></svg>';
const fueBuehne = (wurzel) => {
  const b = document.createElement('div');
  b.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden';
  b.innerHTML = `<style>${FUE_BAER_CSS}</style>`;
  wurzel.appendChild(b);
  const o = b.getBoundingClientRect(); b._o = { x: o.left, y: o.top };
  return b;
};
const FUE_BAER_SEITE_SVG = '<div class="dreh"><svg viewBox="0 0 100 100"><g class="fb"><rect x="40" y="70" width="10" height="20" rx="5" fill="#7b4218"/><ellipse cx="48" cy="89" rx="7" ry="4" fill="#7b4218"/></g><g class="fa"><rect x="54" y="40" width="24" height="9" rx="4.5" fill="#7b4218"/></g><g class="kp"><circle cx="25" cy="64" r="4.5" fill="#a0602e"/><g class="rumpf"><ellipse cx="44" cy="56" rx="20" ry="23" fill="#c98352"/><ellipse cx="52" cy="60" rx="8" ry="14" fill="#ffdbc9"/></g><g class="kopf2"><circle cx="40" cy="9" r="5.5" fill="#7b4218"/><circle cx="45" cy="8" r="7" fill="#a0602e"/><ellipse cx="50" cy="22" rx="16" ry="14" fill="#c98352"/><ellipse cx="64" cy="26" rx="9" ry="6.5" fill="#ffdbc9"/><ellipse cx="72" cy="24" rx="3.2" ry="2.5" fill="#331200"/><circle cx="55" cy="18" r="2.3" fill="#331200"/></g></g><g class="nb"><rect x="41" y="70" width="11" height="20" rx="5.5" fill="#a0602e"/><ellipse cx="50" cy="89" rx="7.5" ry="4.2" fill="#a0602e"/></g><g class="na"><rect x="55" y="40" width="25" height="10" rx="5" fill="#a0602e"/><circle cx="79" cy="45" r="5.5" fill="#a0602e"/></g></svg></div>';
const fueBaerSeite = (eltern, g) => {
  const e = document.createElement('div'); e.className = 'fsb';
  e.style.cssText = `left:0;top:0;width:${g}px;height:${g}px`;
  e.innerHTML = FUE_BAER_SEITE_SVG; eltern.appendChild(e); return e;
};
const fueSchritt = (g) => 2 * 28 * Math.sin(28 * Math.PI / 180) * (g / 100) / 320;
// Szenen-Werkzeuge. Jede Bären-Szene bekommt eigene Kopien (fueWerkzeug(S)): nach einem Abbruch (S.ab) starten keine
// neuen Bewegungen, Pausen enden nie und Vibrationen bleiben aus. Die Szene steht damit still, ohne dass jede Szene
// selbst darauf achten muss; aufgeräumt wird über S.beiAbbruch. Gehen fährt kurz an und bremst ab (linear()-Kurve),
// in der Mitte bleibt es bei Schrittgeschwindigkeit, damit die Füße nicht rutschen.
const FUE_NIE = new Promise(() => {});
const FUE_LIN = (() => { try { return !!(window.CSS && CSS.supports('transition-timing-function', 'linear(0, 1)')); } catch (e) { return false; } })();
const fueRampe = (a) => {
  if (!FUE_LIN || !(a > 0.01)) return 'linear';
  a = Math.min(0.45, a); const k = 1 / (1 - a); const p = [];
  for (let i = 0; i <= 5; i++) { const t = a * i / 5; p.push([k * t * t / (2 * a), t]); }
  for (let i = 5; i >= 0; i--) { const t = 1 - a * i / 5; const u = 1 - t; p.push([1 - k * u * u / (2 * a), t]); }
  return `linear(${p.map(([y, t]) => `${y.toFixed(4)} ${(t * 100).toFixed(2)}%`).join(',')})`;
};
const fueBaerEl = (eltern, x, y, g) => {
  const e = document.createElement('div'); e.className = 'fbaer';
  e.style.cssText = `left:${x}px;top:${y}px;width:${g * 0.8}px;height:${g}px`;
  e.innerHTML = FUE_BAER_SVG; eltern.appendChild(e); return e;
};
const fueSpur = (b, r, rund) => {
  const l = document.createElement('div');
  l.style.cssText = `position:absolute;left:${r.left - b._o.x}px;top:${r.top - b._o.y}px;width:${r.width}px;height:${r.height}px;overflow:hidden;border-radius:${rund}px`;
  b.appendChild(l); return l;
};
const fueEl = (l, x, y, wd, ht, html) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;pointer-events:none;left:${x}px;top:${y}px;width:${wd}px;height:${ht}px`; d.innerHTML = html; l.appendChild(d); return d; };
const fueSeitBaer = (l, x, y, g, links) => { const b = fueBaerSeite(l, g); b.style.left = `${x}px`; b.style.top = `${y}px`; if (links) b.classList.add('links'); return b; };
const FUE_GANS_SVG = '<div class="dreh" style="position:absolute;inset:0"><svg viewBox="0 0 100 100" style="display:block;width:100%;height:100%;overflow:visible"><g class="gb2"><path d="M48 74V91" stroke="#d9743a" stroke-width="4" stroke-linecap="round"/><rect x="45" y="89" width="13" height="5" rx="2.5" fill="#d9743a"/></g><g class="gr"><path d="M20 56Q10 50 5 52Q8 62 18 66Z" fill="#dfe1e8" stroke="#dfe1e8" stroke-width="3" stroke-linejoin="round"/><g class="hals"><path d="M60 58C70 46 63 32 70 20" stroke="#dfe1e8" stroke-width="12" fill="none" stroke-linecap="round"/><circle cx="72" cy="18" r="9" fill="#dfe1e8"/><circle cx="75" cy="15.5" r="2" fill="#1a1c20"/><path class="sn" d="M79 14.5Q86 14 90 17.5Q86 20 79 20Z" fill="#f08a4b"/><path d="M79 19.5Q85 20.5 87 21.5Q84 23.5 79 23Z" fill="#d9743a"/></g><rect x="16" y="47" width="58" height="34" rx="17" fill="#dfe1e8"/><ellipse cx="46" cy="72" rx="20" ry="7" fill="#f4f4f8"/></g><g class="gb1"><path d="M44 74V91" stroke="#f08a4b" stroke-width="4" stroke-linecap="round"/><rect x="41" y="89" width="13" height="5" rx="2.5" fill="#f08a4b"/></g></svg></div>';
const FUE_GANS_FLUEGEL_SVG = '<div class="dreh" style="position:absolute;inset:0"><svg viewBox="0 0 100 100" style="display:block;width:100%;height:100%;overflow:visible"><g class="fl"><path d="M24 60Q34 48 56 55Q46 70 24 60Z" fill="#c4c6d0"/></g></svg></div>';
const fueWerkzeug = (S) => {
  const fueAn = (el, k, d, ease) => {
    if (S.ab) return FUE_NIE;
    const a = el.animate(k, { duration: d, easing: ease || 'ease', fill: 'forwards' });
    const w = () => (S.ab ? FUE_NIE : undefined);
    return a.finished.then(w, w);
  };
  const fuePause = (ms) => (S.ab ? FUE_NIE : new Promise((r) => { const t = setTimeout(() => { S.zeiten.delete(t); if (!S.ab) r(); }, ms); S.zeiten.add(t); }));
  const fueZeit = (fn, ms) => { const t = setTimeout(() => { S.zeiten.delete(t); if (!S.ab) fn(); }, ms); S.zeiten.add(t); return t; };
  const fueTakt = (fn, ms) => { const t = setInterval(() => { if (!S.ab) fn(); }, ms); S.takte.add(t); return t; };
  const fueRaf = (dauer, fn) => (S.ab ? FUE_NIE : new Promise((r) => {
    const t0 = performance.now();
    const bild = (jetzt) => { if (S.ab) return; const t = Math.min(1, (jetzt - t0) / dauer); fn(t); if (t < 1) requestAnimationFrame(bild); else r(); };
    requestAnimationFrame(bild);
  }));
  const fueVibra = (art) => { if (!S.ab) fueHaptik(art); };
  const fueWegZeit = (dist, v) => { const D = Math.abs(dist) / v; const r = FUE_LIN ? Math.min(110, D * 0.25) : 0; const d = Math.max(1, D + r); return { d, ease: fueRampe(r / d) }; };
  const fueWeg = (el, von, bis, v) => { const z = fueWegZeit(bis - von, v); return fueAn(el, [{ transform: `translateX(${von}px)` }, { transform: `translateX(${bis}px)` }], z.d, z.ease); };
  const fueGehen = (br, von, bis, g) => { br.classList.add('geht'); return fueWeg(br, von, bis, fueSchritt(g)); };
  const fueLauf = (b, von, bis, g, f) => { b.classList.add('geht'); if (f) b.classList.add('renn'); return fueWeg(b, von, bis, fueSchritt(g) * (f || 1)); };
  const fueKruemel = (l, x, y, farbe, n, dx, dy) => { for (let k = 0; k < n; k++) { const d = fueEl(l, x, y, 5, 5, `<div style="width:100%;height:100%;border-radius:50%;background:${farbe}"></div>`); fueAn(d, [{ transform: 'translate(0,0) scale(1)', opacity: 0.7 }, { transform: `translate(${dx()}px,${dy()}px) scale(.3)`, opacity: 0 }], 500).then(() => d.remove()); } };
  const fuePicken = async (ga) => {
    const sn = ga.querySelector('.sn'); const hals = ga.querySelector('.hals'); const gr = ga.querySelector('.gr');
    await fueAn(sn, [{ transform: 'rotate(0)' }, { transform: 'rotate(-14deg)' }, { transform: 'rotate(0)' }], 260);
    fueAn(gr, [{ transform: 'rotate(0)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(8deg)', offset: 0.75 }, { transform: 'rotate(0)' }], 620, 'ease-in-out');
    await fueAn(hals, [{ transform: 'rotate(0)' }, { transform: 'rotate(78deg)', offset: 0.35 }, { transform: 'rotate(70deg)', offset: 0.5 }, { transform: 'rotate(78deg)', offset: 0.62 }, { transform: 'rotate(0)' }], 620, 'ease-in-out');
  };
  const fueHupe = (l, x, y) => { const t = fueEl(l, x, y, 44, 16, '<div style="font-size:12px;font-weight:600;color:var(--secondary-text-color)">Hupp!</div>'); fueAn(t, [{ transform: 'translateY(0) scale(.6)', opacity: 0 }, { transform: 'translateY(-10px) scale(1)', opacity: 1, offset: 0.4 }, { transform: 'translateY(-18px)', opacity: 0 }], 700).then(() => t.remove()); };
  const fueHerz = (l, x, y) => { const h = fueEl(l, x, y, 10, 10, '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M5 9L1 5A2.2 2.2 0 1 1 5 2A2.2 2.2 0 1 1 9 5Z" fill="#ff6f61"/></svg>'); fueAn(h, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-24px)', opacity: 0 }], 900).then(() => h.remove()); };
  return { fueAn, fuePause, fueZeit, fueTakt, fueRaf, fueHaptik: fueVibra, fueWeg, fueWegZeit, fueGehen, fueLauf, fueKruemel, fuePicken, fueHupe, fueHerz };
};
const { fueAn, fuePause } = fueWerkzeug({ ab: false, zeiten: new Set(), takte: new Set() });
// Rahmen einer Bären-Szene: eigene Bühne (oder o.box), Werkzeuge in S.fx, sanftes Ein- und Ausblenden.
// Macht der Nutzer weiter (Tippen, Klicken, Scrollen, Taste), blendet die Bühne in 0,2 s aus und S.beiAbbruch räumt auf.
// o.ignorier(ev) nimmt Eingaben aus (Tipp-Bären: Tippen ins Eingabefeld), o.baer: false für Szenen ohne Bär.
const fueSzene = (wurzel, o = {}) => {
  const b = o.box || fueBuehne(wurzel);
  const S = { b, ab: false, zu: false, zeiten: new Set(), takte: new Set(), beiAbbruch: [], ignorier: o.ignorier || null };
  S.vorbei = new Promise((r) => { S.vorbeiR = r; }); S.fx = fueWerkzeug(S);
  if (!o.box) b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'ease-out' });
  const EV = ['pointerdown', 'keydown', 'wheel', 'touchstart']; const opt = { capture: true, passive: true };
  const hoer = (ev) => { if (S.ab || S.zu || (S.ignorier && S.ignorier(ev))) return; S.abbrechen(); };
  const an = setTimeout(() => EV.forEach((t) => window.addEventListener(t, hoer, opt)), o.schonzeit || 220);
  const ruhe = () => {
    clearTimeout(an); EV.forEach((t) => window.removeEventListener(t, hoer, opt));
    S.zeiten.forEach((t) => clearTimeout(t)); S.zeiten.clear(); S.takte.forEach((t) => clearInterval(t)); S.takte.clear();
    if (o.baer !== false) window.__fueBaerZuletzt = Date.now();
  };
  const ausblenden = (ms) => {
    const weg = () => b.remove(); let op = 1; try { op = parseFloat(getComputedStyle(b).opacity); } catch (e) { /* egal */ }
    b.animate([{ opacity: op }, { opacity: 0 }], { duration: ms, easing: 'ease-out', fill: 'forwards' }).finished.then(weg, weg);
    setTimeout(weg, ms + 500);
  };
  S.abbrechen = () => {
    if (S.ab || S.zu) return; S.ab = true; ruhe();
    S.beiAbbruch.forEach((f) => { try { f(); } catch (e) { /* egal */ } });
    ausblenden(200); S.vorbeiR();
  };
  S.ende = (ms) => { if (S.ab || S.zu) return; S.zu = true; ruhe(); ausblenden(ms || 180); S.vorbeiR(); };
  return S;
};
// Eine Zeile verschwindet: Höhe und Abstände klappen zu, damit die Lücke sofort zugeht und nach dem Neuzeichnen
// nichts springt. Solange ein Finger oder eine Maustaste unten ist, hält das Zuklappen an, sonst rutscht die nächste
// Zeile unter dem Finger weg und der Tipp geht ins Leere.
const fueGedrueckt = new Set(); const fueKlapp = new Set(); let fueKlappT = 0;
const fueKlappHalt = (halt) => fueKlapp.forEach((a) => { try { if (halt) { const t = a.currentTime; a.pause(); a.currentTime = t; } else if (a.playState === 'paused') a.play(); } catch (e) { /* egal */ } });
const fueKlappLos = () => { fueGedrueckt.clear(); clearTimeout(fueKlappT); fueKlappHalt(false); };
window.addEventListener('pointerdown', (ev) => { fueGedrueckt.add(ev.pointerId); fueKlappHalt(true); clearTimeout(fueKlappT); fueKlappT = setTimeout(fueKlappLos, 1200); }, { capture: true, passive: true });
['pointerup', 'pointercancel'].forEach((t) => window.addEventListener(t, (ev) => { fueGedrueckt.delete(ev.pointerId); if (!fueGedrueckt.size) { clearTimeout(fueKlappT); fueKlappT = setTimeout(fueKlappLos, 40); } }, { capture: true, passive: true }));
const fueZuklappen = (wr, ms) => new Promise((fertig) => {
  if (!wr || !wr.isConnected || fueRuhig()) { fertig(); return; }
  if (wr._zu) { wr._zu.then(fertig); return; }
  const h = wr.offsetHeight; const cs = getComputedStyle(wr);
  wr.style.overflow = 'hidden'; wr.style.pointerEvents = 'none';
  const a = wr.animate([{ height: `${h}px`, marginTop: cs.marginTop, marginBottom: cs.marginBottom, opacity: 1 }, { height: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0 }], { duration: ms || 220, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' });
  fueKlapp.add(a); if (fueGedrueckt.size) a.pause();
  const los = () => { fueKlapp.delete(a); fertig(); };
  wr._zu = a.finished.then(los, los); setTimeout(los, 2500);
});
// Gegenstück: eine neue Zeile wächst auf ihre Höhe, alles darunter rückt mit (für kleine Bereiche wie die Schritte)
const fueAufklappen = (el, ms) => {
  if (!el || !el.isConnected || fueRuhig()) return;
  const h = el.offsetHeight; if (!h) return; const cs = getComputedStyle(el);
  el.style.overflow = 'hidden'; el.style.boxSizing = 'border-box';
  const a = el.animate([{ height: '0px', paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0 },
    { height: `${h}px`, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, marginTop: cs.marginTop, marginBottom: cs.marginBottom, opacity: 1 }], { duration: ms || 240, easing: 'cubic-bezier(.2,0,0,1)' });
  const w = () => { el.style.overflow = ''; el.style.boxSizing = ''; }; a.finished.then(w, w);
};
// War es die letzte Zeile unter einer Überschrift (Klasse kls), klappt die Überschrift mit zu.
const fueKopfZu = (wr, kls) => {
  let k = wr && wr.previousElementSibling; while (k && !k.classList.contains(kls)) k = k.previousElementSibling;
  if (!k) return;
  for (let n = k.nextElementSibling; n && !n.classList.contains(kls); n = n.nextElementSibling) if (n !== wr && n.classList.contains('wr') && !n._zu && n.style.display !== 'none') return;
  fueZuklappen(k);
};
// Neubau ohne Springen (FLIP): Lage aller Zeilen mit Schlüssel vor und nach dem Neubau messen. Verschobene Zeilen
// gleiten an ihren neuen Platz (weite Wege, z. B. „Wieder öffnen“, über den anderen), neue blenden gestaffelt ein.
// Zeilen, die gerade zuklappen, zählen nicht mit. Nicht bei reduzierter Bewegung, beim ersten Zeichnen oder beim
// Wechsel der Ansicht (an = false); neue Zeilen mit eigenem Einflug (data-flug) übernimmt fueFlugPruefen.
// fueGleitMessen vor dem Neubau (möglichst bevor sich etwas im DOM ändert), fueGleitAnwenden danach.
const FUE_GLEIT = 'cubic-bezier(.2,0,0,1)';
const fueGleitLage = (box, sel, schluessel) => {
  const m = new Map(); const n = new Map();
  box.querySelectorAll(sel).forEach((el) => {
    let k = schluessel(el); if (k == null || el._zu) return;
    const z = (n.get(k) || 0) + 1; n.set(k, z); if (z > 1) k += '#' + z;
    const r = el.getBoundingClientRect(); if (r.height < 2) return;
    m.set(k, { el, top: r.top, h: r.height });
  });
  return m;
};
const fueGleitMessen = (box, sel, schluessel) => (fueRuhig() || !box || !box.isConnected ? null : { box, sel, schluessel, m: fueGleitLage(box, sel, schluessel) });
const fueGleitAnwenden = (v) => {
  if (!v || !v.m.size || v.m.size > 250 || !v.box.isConnected) return;
  const vor = v.m;
  const H = window.innerHeight; const sicht = (t, h) => t < H && t + h > 0;
  let neu = 0;
  fueGleitLage(v.box, v.sel, v.schluessel).forEach((b, k) => {
    const a = vor.get(k);
    if (a) {
      const dy = a.top - b.top;
      if (Math.abs(dy) < 1 || (!sicht(a.top, a.h) && !sicht(b.top, b.h))) return;
      const weit = Math.abs(dy) > b.h * 1.6;
      if (weit) b.el.style.zIndex = '3';
      const an2 = b.el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: weit ? 420 : 300, easing: FUE_GLEIT });
      if (weit) { const w = () => { b.el.style.zIndex = ''; }; an2.finished.then(w, w); }
    } else if (sicht(b.top, b.h) && !(b.el.dataset && b.el.dataset.flug)) {
      b.el.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: 40 + Math.min(neu++ * 30, 180), easing: FUE_GLEIT, fill: 'backwards' });
    }
  });
};
const fueGleiten = (box, sel, schluessel, bauen, an = true) => { const v = an ? fueGleitMessen(box, sel, schluessel) : null; bauen(); fueGleitAnwenden(v); };
// Pfeil eines Abschnittskopfs (Erledigt, Im Wagen) dreht sich beim Auf- und Zuklappen, statt umzuspringen
const fuePfeilDrehen = (kopf, auf) => { const i = kopf && kopf.querySelector('ha-icon'); if (i && !fueRuhig()) i.animate([{ transform: `rotate(${auf ? -90 : 90}deg)` }, { transform: 'none' }], { duration: 250, easing: FUE_GLEIT }); };
// Abschnitt zuklappen: alle Zeilen nach dem Kopf gleichzeitig zuklappen, dann fertig()
const fueAbschnittZu = (kopf, fertig) => {
  const zeilen = []; for (let n = kopf && kopf.nextElementSibling; n && n.classList.contains('wr'); n = n.nextElementSibling) zeilen.push(n);
  if (!zeilen.length || fueRuhig()) { fertig(); return; }
  Promise.all(zeilen.map((w) => fueZuklappen(w, 200))).then(fertig, fertig);
};
// Löschen mit Rückfrage: das erste Tippen klappt den Mülleimer zur roten Pille „Sicher?“ auf, das zweite löscht.
// Ohne zweites Tippen klappt sie nach 3 s wieder zu.
const fueSicherKnopf = (k, los) => {
  const t = document.createElement('span'); t.className = 'sk'; t.textContent = 'Sicher?'; k.appendChild(t);
  const label = k.getAttribute('aria-label') || '';
  const zu = () => { k.classList.remove('sicher'); k.setAttribute('aria-label', label); };
  k.addEventListener('click', () => {
    if (!k.classList.contains('sicher')) { k.classList.add('sicher'); k.setAttribute('aria-label', 'Nochmal tippen zum Löschen'); fueHaptik('warning'); clearTimeout(k._t); k._t = setTimeout(zu, 3000); return; }
    clearTimeout(k._t); los();
  });
};
// Mehrfachauswahl (Aufgaben und Einkauf): Knopf „Auswählen“, Menü bzw. langer Druck oder Strg-/Umschalt-Klick. Die Zeilen
// bekommen eckige Kästchen (rund heißt erledigt), der Kopf zeigt die Zahl, unten steht statt der Navigation eine Leiste
// mit drei Aktionen. FUE_AUSWAHL gehört zu beiden Karten; jede liefert _awVor (aufräumen vor dem Start), _awMitte
// (Element, unter dem die Leiste am PC mittig steht), _awWahl (gewählte Einträge) und _awTaten (Beschriftung und Aktionen).
// Zustand _aw: { ids, anker, kopf, leiste }; ausgewählt ist immer nur, was gerade zu sehen ist.
const FUE_AW_CSS = `
  .wr.aw > div{cursor:pointer}
  .wr.aw > div > .cb{border-radius:8px;border-color:var(--m-ol);background:none;color:var(--m-onp);--mdc-icon-size:18px;pointer-events:none}
  .wr.aw > .war :is(.tt,.nm){text-decoration:line-through;color:var(--m-onv)}
  .wr.aw > .war .mt{display:inline-flex;width:100%;text-decoration:none}
  .wr.aw > .an{background:var(--m-sc)}
  .wr.aw > .an > .cb{background:var(--m-p);border-color:var(--m-p)}
  .wr.aw > .an :is(.tt,.nm){color:var(--m-onsc)}
  @media (min-width:721px){.wr.aw > div > .cb{border-radius:7px;--mdc-icon-size:16px}}
  .wr.aw > div:focus-visible{outline:2px solid var(--m-p);outline-offset:-2px}
  .awk{display:flex !important;align-items:center;gap:4px;min-height:48px;margin:0 0 8px;color:var(--m-on)}
  .awk b,.kopf.awk b{flex:1;min-width:0;font-size:22px;line-height:28px;font-weight:700;letter-spacing:0;font-variation-settings:'wdth' 106}
  .awk button,.awl button{position:relative;box-sizing:border-box;height:48px;border:none;border-radius:24px;background:none;color:inherit;font:inherit;font-size:14px;line-height:20px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;-webkit-tap-highlight-color:transparent}
  .awk button{min-width:48px;--mdc-icon-size:24px}
  .awk .alle{padding:0 14px;color:var(--m-p)}
  .awl{position:fixed;z-index:7;box-sizing:border-box;display:flex;align-items:center;gap:4px;height:64px;padding:0 8px;border-radius:32px;background:var(--m-sfh);color:var(--m-on);box-shadow:var(--m-schatten);animation:fue-aw .25s cubic-bezier(.2,0,0,1)}
  .awl button{padding:0 16px 0 12px;--mdc-icon-size:22px;transition:background-color .2s,color .2s}
  :is(.awl,.awk) button::before{content:'';position:absolute;inset:0;border-radius:inherit;background:currentColor;opacity:0;pointer-events:none;transition:opacity .15s}
  @media (hover:hover){:is(.awl,.awk) button:not(:disabled):hover::before{opacity:.08}}
  :is(.awl,.awk) button:not(:disabled):is(:focus-visible,:active)::before{opacity:.1}
  .awl button:disabled{opacity:.38;cursor:default}
  .awl .weg{color:var(--m-err)}
  .awl .weg .sk{display:none}
  .awl .weg.sicher{background:#dc2626;color:#fff}
  .awl .weg.sicher .tx{display:none}
  .awl .weg.sicher .sk{display:inline}
  .awl .ziel[aria-expanded="true"]{background:var(--m-sc);color:var(--m-onsc)}
  .awm{position:absolute;bottom:calc(100% + 8px);z-index:2;box-sizing:border-box;min-width:220px;max-width:320px;max-height:min(60vh,480px);overflow-y:auto;overscroll-behavior:contain;padding:8px;border-radius:24px;background:var(--m-sfc);box-shadow:var(--m-sch2)}
  .awl .awm button{width:100%;justify-content:flex-start;gap:14px;padding:0 14px;border-radius:14px;font-size:14px;font-weight:500}
  .awm button ha-icon{color:var(--m-onv);flex:none}
  .awm button span{overflow:hidden;text-overflow:ellipsis}
  .awm .tr{height:1px;margin:4px 14px;background:var(--m-olv)}
  .awm .aut{display:none}
  .aws{display:none}
  ha-card.auswahl .add{opacity:.45;pointer-events:none}
  ha-card.auswahl .hd{display:none}
  @keyframes fue-aw{from{opacity:0}}
  @media (min-width:721px){
    :host([seite]) .awk{position:sticky;top:var(--wrand,12px);z-index:4;background:var(--m-sf);box-shadow:0 calc(-1 * var(--wrand,12px)) 0 var(--m-sf)}
    .awl{height:56px;bottom:20px;transform:translateX(-50%)}
    .awl button{height:44px}
    .awl.steht{position:sticky;left:auto;transform:none;width:max-content;margin:16px auto 0}
    ha-card.auswahl .haupt,:host([eingebettet]) ha-card.auswahl{padding-bottom:100px}
  }
  @media (max-width:720px){
    ha-card.app:is(.auswahl,.ekauswahl) .appbar .abt{opacity:1}
    .kopf.awk{position:sticky;top:0;z-index:4;background:var(--m-sf)}
    ha-card.app .kopf.awk{top:var(--abh,60px)}
    .awl{left:16px !important;right:16px;bottom:calc(20px + env(safe-area-inset-bottom, 0px));gap:0}
    .awl > button{flex:1 1 auto;min-width:0;padding:0 8px;gap:6px}
    .awl:has(.awm){z-index:22}
    .aws{display:block;position:fixed;inset:0;background:var(--m-scrim);animation:fue-aw .25s ease-out}
    .awm{position:fixed;left:0 !important;right:0;bottom:0;max-width:none;max-height:75vh;padding:12px 12px calc(20px + env(safe-area-inset-bottom, 0px));border-radius:28px 28px 0 0;animation:fue-aw-blatt .35s cubic-bezier(.2,.9,.25,1)}
    .awm .aut{display:block;padding:12px 14px 8px;font-size:18px;line-height:24px;font-weight:700}
    .awl .awm button{height:52px;font-size:16px}
    :host(:not([eingebettet])) ha-card.auswahl{padding-bottom:100px}
    ha-card.nv:is(.auswahl,.ekauswahl) .leiste{transform:translate3d(0,calc(100% + 48px),0);opacity:0;pointer-events:none}
  }
  @media (max-width:359px){.awl > button{font-size:13px;padding:0 5px;gap:4px;--mdc-icon-size:20px}}
  @keyframes fue-aw-blatt{from{transform:translateY(100%)}}
  @media (prefers-reduced-motion: reduce){.awl,.awm,.aws{animation:none}}
`;
// <fueAuswahlRechnen>
/** Umschalt-Klick: alle Einträge zwischen Anker und Ziel (in Reihenfolge der Ansicht), ohne Anker nur das Ziel */
const fueAwBereich = (sicht, anker, ziel) => {
  const a = sicht.indexOf(anker); const b = sicht.indexOf(ziel);
  return a < 0 || b < 0 ? [ziel] : sicht.slice(Math.min(a, b), Math.max(a, b) + 1);
};
/** Welche Aufgaben sich zusammen erledigen lassen: sperre(x) nennt, worauf x noch wartet ({ offen: [uid], unbekannt }).
 *  Ein Vorgänger stört nicht, wenn er selbst mit erledigt wird. */
const fueAwFrei = (xs, uid, sperre) => {
  let los = xs;
  for (;;) {
    const ids = new Set(los.map(uid));
    const frei = los.filter((x) => { const s = sperre(x); return !s.unbekannt && s.offen.every((u) => ids.has(u)); });
    if (frei.length === los.length) return los;
    los = frei;
  }
};
// </fueAuswahlRechnen>
const FUE_AUSWAHL = {
  _awStart(ids = []) {
    if (this._aw || !this._hass) return;
    this._awVor();
    const kopf = document.createElement('div'); kopf.className = 'kopf awk';
    const zu = document.createElement('button'); zu.setAttribute('aria-label', 'Auswahl beenden'); zu.title = 'Auswahl beenden'; zu.appendChild(fueSym('mdi:close'));
    zu.addEventListener('click', () => this._awEnde());
    const b = document.createElement('b'); b.setAttribute('role', 'status');
    const alle = document.createElement('button'); alle.className = 'alle';
    alle.addEventListener('click', () => {
      const a = this._aw; if (!a) return; fueHaptik('light');
      a.ids = new Set(a.ids.size === this._awDa.length ? [] : this._awDa); this._awSicherZu(); this._zeichnen();
    });
    kopf.append(zu, b, alle);
    this._aw = { ids: new Set(ids), anker: [...ids].pop() || null, kopf, sicht: this._sicht };
    this._aw.taste = (e) => { if (e.key !== 'Escape' || e.defaultPrevented) return; if (!this._awMenueZu()) this._awEnde(); };
    document.addEventListener('keydown', this._aw.taste);
    this._aw.aussen = (e) => { const l = this._aw && this._aw.leiste; if (l && !e.composedPath().includes(l)) this._awMenueZu(); };
    document.addEventListener('pointerdown', this._aw.aussen, true);
    this._aw.lage = new ResizeObserver(() => this._awLage()); this._aw.lage.observe(this._awMitte());
    fueHaptik('medium'); this._zeichnen();
    this.dispatchEvent(new CustomEvent('fue-aw'));
  },
  _awWeg() {
    const a = this._aw; if (!a) return; this._aw = null;
    document.removeEventListener('keydown', a.taste); document.removeEventListener('pointerdown', a.aussen, true); a.lage.disconnect();
    a.kopf.remove(); if (a.leiste) a.leiste.remove(); this._el.card.classList.remove('auswahl');
    this.dispatchEvent(new CustomEvent('fue-aw'));
  },
  _awEnde() { if (!this._aw) return; this._awWeg(); this._zeichnen(); },
  /** Nach einer Aktion: fertig, oder nur noch die Einträge ausgewählt, bei denen sie nicht ging */
  _awNach(rest) { if (rest.length) { this._aw.ids = new Set(rest); this._awMenueZu(); this._zeichnen(); } else this._awEnde(); },
  _awSicherZu() { const k = this._aw && this._aw.leiste && this._aw.leiste.querySelector('.weg.sicher'); if (k) { clearTimeout(k._t); k.classList.remove('sicher'); k.setAttribute('aria-label', 'Löschen'); } },
  _awTippen(id, ev) {
    const a = this._aw; if (!a) return; fueHaptik('light'); this._awSicherZu();
    if (ev && ev.shiftKey && a.anker) fueAwBereich(this._awDa, a.anker, id).forEach((i) => a.ids.add(i));
    else { if (a.ids.has(id)) a.ids.delete(id); else a.ids.add(id); a.anker = id; }
    this._zeichnen();
  },
  /** Zeile im Auswahlmodus: ganze Fläche schaltet um; kein Wischen, Ziehen oder Menü */
  _awReihe(id, cls, name, ...inhalt) {
    const an = this._aw.ids.has(id); this._awDa.push(id);
    const e = document.createElement('div'); e.className = cls.replace(/ ok\b/, ' war') + (an ? ' an' : '');
    const cb = document.createElement('div'); cb.className = 'cb'; if (an) cb.appendChild(fueSym('mdi:check'));
    e.append(cb, ...inhalt); fueTaste(e, 'checkbox', an); e.setAttribute('aria-label', name);
    e.addEventListener('click', (ev) => this._awTippen(id, ev));
    e.addEventListener('contextmenu', (ev) => ev.preventDefault());
    const wr = document.createElement('div'); wr.className = 'wr aw'; wr.dataset.uid = id; wr.appendChild(e);
    return wr;
  },
  /** Am Ende jedes Zeichnens: Kopf und Leiste an die Auswahl anpassen. Die Leiste bleibt stehen („Sicher?“, offenes Menü). */
  _awMalen() {
    const a = this._aw; if (!a) return;
    const da = new Set(this._awDa); a.ids = new Set([...a.ids].filter((i) => da.has(i)));
    const n = a.ids.size;
    const setz = (el, t) => { if (el._t0 !== t) { el._t0 = t; el.textContent = t; } };
    setz(a.kopf.children[1], `${n} ausgewählt`);
    a.kopf.children[2].hidden = !da.size; setz(a.kopf.children[2], n && n === da.size ? 'Keine' : 'Alle');
    if (!a.leiste) {
      const l = a.leiste = document.createElement('div'); l.className = 'awl'; l.setAttribute('role', 'toolbar'); l.setAttribute('aria-label', 'Auswahl');
      if (this._awSteht) l.classList.toggle('steht', this._awSteht());
      const k = (cls) => { const b = document.createElement('button'); b.className = cls; const t = document.createElement('span'); t.className = 'tx'; b.append(fueSym('mdi:check'), t); l.appendChild(b); return b; };
      k('fertig').addEventListener('click', () => { if (this._aw.ids.size) this._awTaten().fertig[2](); });
      const z = k('ziel'); z.setAttribute('aria-haspopup', 'menu'); z.setAttribute('aria-expanded', 'false');
      z.addEventListener('click', () => { if (!this._awMenueZu()) this._awMenue(z); });
      const w = k('weg'); w.firstChild.setAttribute('icon', 'mdi:trash-can-outline'); w.lastChild.textContent = 'Löschen'; w.setAttribute('aria-label', 'Löschen');
      fueSicherKnopf(w, () => { if (this._aw && this._aw.ids.size) this._awTaten().weg(); });
      this._el.card.appendChild(l); this._el.card.classList.add('auswahl');
    }
    const [bf, bz] = a.leiste.children; const t = this._awTaten();
    [[bf, t.fertig], [bz, t.ziel]].forEach(([b, [ic, tx]]) => { if (b.firstChild.getAttribute('icon') !== ic) b.firstChild.setAttribute('icon', ic); setz(b.children[1], tx); });
    [...a.leiste.children].slice(0, 3).forEach((b) => { b.disabled = !n; });
    if (!n) { this._awSicherZu(); this._awMenueZu(); }
    this._awLage();
  },
  _awLage() {
    const l = this._aw && this._aw.leiste; if (!l || l.classList.contains('steht')) return;
    const r = this._awMitte().getBoundingClientRect(); l.style.left = `${Math.round(r.left + r.width / 2)}px`;
  },
  _awMenue(knopf) {
    const t = this._awTaten(); const l = this._aw.leiste; this._awSicherZu();
    const s = document.createElement('div'); s.className = 'aws'; s.addEventListener('click', () => this._awMenueZu());
    const m = document.createElement('div'); m.className = 'awm'; m.setAttribute('role', 'menu');
    const h = document.createElement('div'); h.className = 'aut'; h.textContent = t.titel; m.appendChild(h);
    t.ziele.forEach((z) => {
      if (!z) { const tr = document.createElement('div'); tr.className = 'tr'; m.appendChild(tr); return; }
      const b = document.createElement('button'); b.setAttribute('role', 'menuitem'); const tx = document.createElement('span'); tx.textContent = z[1];
      b.append(fueSym(z[0]), tx); b.addEventListener('click', () => { this._awMenueZu(); this._awTaten().ziehen(z[2]); }); m.appendChild(b);
    });
    m.style.left = `${knopf.offsetLeft}px`; l.append(s, m); knopf.setAttribute('aria-expanded', 'true'); fueHaptik('light');
  },
  _awMenueZu() {
    const l = this._aw && this._aw.leiste; const m = l && l.querySelector('.awm'); if (!m) return false;
    m.remove(); l.querySelector('.aws').remove(); l.querySelector('.ziel').setAttribute('aria-expanded', 'false'); return true;
  },
  /** Änderungen einzeln nacheinander; scheitert eine, laufen die übrigen weiter */
  async _awNacheinander(xs, tu) {
    let fehler = 0;
    for (const x of xs) { try { await tu(x); } catch (e) { fehler++; } }
    if (fehler) fueOffline.hinweis('Nicht alles gespeichert', 5000);
  },
  /** Alle auf einmal löschen (ein Aufruf je Liste). Ist einer davon schon weg, lehnt HA alles ab: dann einzeln. */
  _awLoeschen(ent, uids) {
    return this._svc('todo', 'remove_item', { entity_id: ent, item: uids })
      .catch(() => this._awNacheinander(uids, (u) => (fueOffline.sicht(ent).some((i) => i.uid === u) ? this._svc('todo', 'remove_item', { entity_id: ent, item: u }) : null)));
  },
  /** Abhaken wie bei einer einzelnen Zeile (Haken, hinaus, zuklappen), nur für alle zugleich; gespeichert wird danach */
  _awAbhaken(uids, zeile, speichern, beimZuklappen) {
    this._abhaken = this._abhaken || new Set(); this._abZ = this._abZ || new Map(); this._abW = this._abW || new Map();
    const wr = (u) => { const w = this._abW.get(u); return w && w.isConnected ? w : null; };
    setTimeout(() => uids.forEach((u) => { this._abZ.set(u, 'raus'); const w = wr(u); const e = w && w.querySelector(`:scope > ${zeile}`); if (e) e.classList.add('raus'); }), 200);
    setTimeout(() => {
      const ws = uids.map((u) => { this._abZ.set(u, 'zu'); return wr(u); });
      const zu = ws.map((w) => fueZuklappen(w)); if (beimZuklappen) ws.forEach((w) => w && beimZuklappen(w));
      Promise.all(zu).then(() => this._awNacheinander(uids, async (u) => {
        try { await speichern(u); } finally { this._abhaken.delete(u); this._abZ.delete(u); this._abW.delete(u); this._bald(); }
      }));
    }, 260);
  },
};
const FUE_BAER_NEU = [
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    const g = 58; const b = fueBaerEl(l, W / 2 - 24, RT - g + 14, g);
    await fueAn(b, [{ transform: 'translateY(-90px)' }, { transform: 'translateY(0)' }], 420, 'cubic-bezier(.5,0,1,.6)');
    tick(); fueHaptik('medium');
    fueAn(e, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.72)', offset: 0.3 }, { transform: 'scaleY(1)' }], 380);
    await fueAn(b, [{ transform: 'translateY(0) scaleY(1)' }, { transform: 'translateY(10px) scaleY(.8)', offset: 0.3 }, { transform: 'translateY(0) scaleY(1)' }], 380);
    fueAn(b, [{ transform: 'translate(0,0)' }, { transform: 'translate(20px,-50px)', offset: 0.5 }, { transform: `translate(${W / 2}px,-140px)` }], 700, 'ease-out');
    await fuePause(200);
    await fueAn(e, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.2)', opacity: 0 }], 450, 'ease-in');
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    const g = Math.min(64, H); const y = RT + H - g; const b = fueSeitBaer(l, 0, y, g);
    const bs = fueEl(l, 0, y + 10, 40, 52, '<svg viewBox="0 0 40 52" style="display:block;width:100%;height:100%"><line x1="4" y1="2" x2="26" y2="40" stroke="#a0602e" stroke-width="3" stroke-linecap="round"/><path d="M18 38l20-4 2 16-22 2z" fill="#e8b43a"/></svg>');
    tick();
    const f = 2.2; let bsx = -30; let bsr = 0;
    const zg = (v, bis) => { const z = fueWegZeit(bis - v, fueSchritt(g) * f); const a = `translateX(${bsx}px) rotate(${bsr}deg)`; bsx = bis + 40; bsr = 0; return Promise.all([fueLauf(b, v, bis, g, f), fueAn(bs, [{ transform: a }, { transform: `translateX(${bsx}px) rotate(0)` }], z.d, z.ease)]); };
    await zg(-70, -20); let pos = 0; const schlag = 44;
    for (let k = 0; k < 2; k++) {
      b.classList.remove('geht', 'renn');
      const a = `translateX(${bsx}px) rotate(0)`; bsx += 30; bsr = -25;
      await fueAn(bs, [{ transform: a }, { transform: `translateX(${bsx}px) rotate(-25deg)` }], 200, 'ease-out');
      pos += schlag; fueHaptik('light');
      fueAn(e, [{ transform: `translateX(${pos - schlag}px)` }, { transform: `translateX(${pos}px)` }], 200, 'ease-out');
      fueKruemel(l, pos + 30, RT + H - 10, 'var(--secondary-text-color)', 5, () => 10 + Math.random() * 30, () => -10 - Math.random() * 25);
      if (k === 0) await zg(-20, -20 + schlag);
    }
    fueAn(e, [{ transform: `translateX(${pos}px)`, opacity: 1 }, { transform: `translateX(${W}px)`, opacity: 0 }], 420, 'ease-in');
    await fueAn(bs, [{ transform: `translateX(${bsx}px) rotate(-25deg)` }, { transform: `translateX(${bsx + 10}px) rotate(-38deg)` }], 220);
    await fuePause(120); b.classList.add('links');
    await Promise.all([fueLauf(b, -20 + schlag, -90, g, 3.2), fueAn(bs, [{ opacity: 1 }, { opacity: 0 }], 260)]);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, wr, W, H, RT, tick }) => {
    const b = fueBaerEl(l, 10, RT + H - 58, 58);
    fueAn(b, [{ transform: 'translateY(60px)' }, { transform: 'translateY(0)' }], 380, 'cubic-bezier(.3,1.4,.6,1)');
    const bl = fueEl(l, 40, RT - 20, 30, 60, '<svg viewBox="0 0 30 60" style="display:block;width:100%;height:100%"><ellipse cx="15" cy="13" rx="12" ry="14" fill="#ff5449"/><path d="M15 27 q-5 15 0 32" stroke="var(--secondary-text-color)" stroke-width="1.2" fill="none"/></svg>');
    await fueAn(bl, [{ transform: 'translateY(30px) scale(.2)' }, { transform: 'translateY(0) scale(1)' }], 450, 'cubic-bezier(.3,1.5,.5,1)');
    await fueAn(bl, [{ transform: 'translate(0,0)' }, { transform: `translate(${W / 2 - 60}px,-30px)` }], 600, 'ease-in-out');
    tick(); b.classList.add('wink');
    const of = wr.style.overflow; const zi = wr.style.zIndex; wr.style.overflow = 'visible'; wr.style.zIndex = '5';
    fueAn(bl, [{ transform: `translate(${W / 2 - 60}px,-30px)` }, { transform: `translate(${W / 2 - 40}px,-${RT + 120}px)` }], 1400, 'ease-in');
    await fueAn(e, [{ transform: 'translateY(0) rotate(0)', opacity: 1 }, { transform: 'translateY(-30px) rotate(-3deg)', opacity: 1, offset: 0.3 }, { transform: `translateY(-${RT + 100}px) rotate(4deg)`, opacity: 0 }], 1400, 'ease-in');
    wr.style.overflow = of; wr.style.zIndex = zi; await fuePause(300);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    const g = Math.min(64, H); const y = RT + H - g; const b = fueSeitBaer(l, W - g - 6, y, g, true);
    const NS = 'http://www.w3.org/2000/svg'; const sv = document.createElementNS(NS, 'svg');
    sv.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${RT + H}px;pointer-events:none;overflow:visible`;
    const ox = W - g * 0.6; const oy = y + g * 0.4; const sx = W - 110; const sy = RT - 50;
    sv.innerHTML = `<line x1="${ox}" y1="${oy}" x2="${sx}" y2="${sy}" stroke="#7b4218" stroke-width="3" stroke-linecap="round"/><path stroke="var(--secondary-text-color)" stroke-width="1" fill="none"/>`;
    l.appendChild(sv); const sn = sv.querySelector('path'); const ziel = 40;
    await fueRaf(380, (u) => { const t = 1 - (1 - u) * (1 - u); const xx = sx - (sx - ziel) * t; sn.setAttribute('d', `M${sx} ${sy} Q ${(sx + xx) / 2} ${sy + 40 * t} ${xx} ${sy + (RT + H / 2 - sy) * t}`); });
    tick(); await fuePause(200);
    const zieh = W - 200; let s = 0;
    for (let k = 0; k < 4; k++) {
      fueAn(b.querySelector('.na'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-30deg)' }, { transform: 'rotate(0)' }], 260); fueHaptik('light');
      await fueAn(e, [{ transform: `translateX(${s}px)` }, { transform: `translateX(${s + zieh / 4}px)` }], 260, 'ease-out'); s += zieh / 4;
      sn.setAttribute('d', `M${sx} ${sy} Q ${(sx + ziel + s) / 2} ${sy + 40} ${ziel + s} ${RT + H / 2}`);
    }
    await fueAn(e, [{ transform: `translateX(${s}px) scale(1)`, opacity: 1 }, { transform: `translateX(${W - 60}px) scale(.2)`, opacity: 0 }], 350, 'ease-in');
    sv.remove();
    await fueAn(b, [{ transform: 'translateY(0)' }, { transform: 'translateY(-18px)' }, { transform: 'translateY(0)' }], 400);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    tick(); const g = Math.min(64, H); const y = RT + H - g; const b = fueSeitBaer(l, 0, y, g);
    const rolle = fueEl(l, 0, RT + H - 44, 40, 40, '<svg viewBox="0 0 40 40" style="display:block;width:100%;height:100%"><circle cx="20" cy="20" r="18" fill="var(--card-background-color)" stroke="var(--divider-color)" stroke-width="1.5"/><path d="M20 20 m0 -12 a12 12 0 1 1 -12 12 a8 8 0 1 1 8 -8 a4 4 0 1 1 -4 4" stroke="var(--divider-color)" stroke-width="1.5" fill="none"/></svg>');
    await fueLauf(b, -70, -30, g, 2); b.classList.add('schiebt');
    const d = Math.min(2000, Math.max(1300, (W - 40) * 5.2));
    fueAn(rolle, [{ transform: 'translateX(0) rotate(0) scale(.4)' }, { transform: `translateX(${W - 40}px) rotate(${W * 2}deg) scale(1)` }], d, 'linear');
    fueAn(e, [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }], d, 'linear');
    await fueAn(b, [{ transform: 'translateX(-30px)' }, { transform: `translateX(${W - 110}px)` }], d, 'linear');
    b.classList.remove('schiebt', 'geht', 'renn'); fueHaptik('medium');
    fueAn(b, [{ transform: `translateX(${W - 110}px)` }, { transform: `translate(${W - 110}px,-14px)` }, { transform: `translateX(${W - 110}px)` }], 320, 'ease-out');
    await fueAn(rolle, [{ transform: `translateX(${W - 40}px) rotate(${W * 2}deg)` }, { transform: `translateX(${W + 40}px) rotate(${W * 2 + 300}deg)` }], 420, 'ease-in');
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    const b = fueBaerEl(l, 4, RT + H - 60, 60); tick();
    await fueAn(b, [{ transform: 'translateY(62px)' }, { transform: 'translateY(0)' }], 360, 'cubic-bezier(.3,1.4,.6,1)');
    const kopf = b.querySelector('.kopf');
    await fueAn(kopf, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }], 400);
    [0, 1, 2].forEach((k) => { const li = fueEl(l, 52, RT + 18 + k * 12, 30, 4, '<div style="height:2px;border-radius:2px;background:var(--secondary-text-color)"></div>'); fueAn(li, [{ transform: 'translateX(0) scaleX(.3)', opacity: 0 }, { transform: `translateX(${W * 0.4}px) scaleX(1.4)`, opacity: 1, offset: 0.5 }, { transform: `translateX(${W}px) scaleX(.6)`, opacity: 0 }], 700 + k * 80, 'ease-out'); });
    fueAn(kopf, [{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 400); fueHaptik('light');
    await fueAn(e, [{ transform: 'translateX(0) skewX(0)', opacity: 1 }, { transform: 'translateX(30px) skewX(-12deg)', offset: 0.3 }, { transform: `translateX(${W}px) skewX(-25deg)`, opacity: 0 }], 800, 'ease-in');
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    tick(); const g = Math.min(64, H); const y = RT + H - g; const b = fueSeitBaer(l, 0, y, g);
    const ball = fueEl(l, 90, RT + H / 2 - 20, 40, 40, '<div style="width:100%;height:100%;border-radius:50%;background:var(--card-background-color);border:2px solid var(--primary-color);box-sizing:border-box"></div>');
    fueAn(e, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.15)', opacity: 0 }], 420, 'ease-in-out');
    await Promise.all([fueAn(ball, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 420, 'cubic-bezier(.3,1.5,.5,1)'), fueLauf(b, -70, 30, g, 2.5)]); b.classList.remove('geht', 'renn');
    fueAn(b.querySelector('.nb'), [{ transform: 'rotate(28deg)' }, { transform: 'rotate(-60deg)' }, { transform: 'rotate(0)' }], 280);
    await fuePause(100); fueHaptik('medium');
    fueAn(ball, [{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${W * 0.5}px,-${RT}px) rotate(400deg)`, offset: 0.6 }, { transform: `translate(${W}px,-${RT * 0.6}px) rotate(720deg)` }], 750, 'ease-out');
    await fuePause(250);
    await fueAn(b, [{ transform: 'translate(30px,0)' }, { transform: 'translate(30px,-16px)' }, { transform: 'translate(30px,0)' }], 300, 'ease-out');
    b.classList.add('links'); await fueLauf(b, 30, -80, g, 2.6);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    tick(); const b = fueBaerEl(l, 0, RT - 40, 54);
    await fueAn(b, [{ transform: 'translate(-10px,-60px)', opacity: 0 }, { transform: 'translate(-10px,8px)', opacity: 1 }], 320, 'cubic-bezier(.3,1.4,.6,1)');
    const gu = fueEl(l, 0, RT + H / 2 - 10, 34, 20, '<div style="width:100%;height:100%;background:#ff9fbf;border-radius:4px;border-bottom:5px solid #7b7fd1;box-sizing:border-box"></div>');
    let bis = 0;
    for (let k = 0; k < 6; k++) {
      const z = Math.min(W - 30, (k + 1) * W / 6);
      fueAn(gu, [{ transform: `translateX(${bis}px) rotate(-6deg)` }, { transform: `translateX(${z}px) rotate(6deg)` }], 240, 'ease-in-out');
      fueAn(b, [{ transform: `translate(${bis - 10}px,8px)` }, { transform: `translate(${z - 10}px,8px)` }], 240, 'ease-in-out');
      fueAn(e, [{ clipPath: `inset(0 0 0 ${bis / W * 100}%)` }, { clipPath: `inset(0 0 0 ${z / W * 100}%)` }], 240, 'linear');
      fueKruemel(l, z, RT + H / 2 + 8, '#ff9fbf', 3, () => -10 + Math.random() * 20, () => 18 + Math.random() * 8);
      if (k % 2 === 0) fueHaptik('light');
      await fuePause(240); bis = z;
    }
    e.style.opacity = '0'; b.classList.add('wink');
    await fueAn(gu, [{ opacity: 1 }, { opacity: 0 }], 350); await fuePause(300);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    tick(); const g = Math.min(64, H);
    const gr = fueEl(l, 0, RT + H - g, 130, g, ''); const b = fueBaerSeite(gr, g);
    const kar = fueEl(gr, g * 0.8, g * 0.4, 64, 38, '<svg viewBox="0 0 64 38" style="display:block;width:100%;height:100%;transform:scaleX(-1)"><path d="M2 8h44l-6 18H8z" fill="#8e9099"/><line x1="44" y1="8" x2="62" y2="2" stroke="#7b4218" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="31" r="6" fill="#44474e"/></svg>');
    b.classList.add('schiebt', 'geht');
    b.classList.add('renn'); const zin = { d: 1000, ease: fueRampe(0.15) };
    await fueAn(gr, [{ transform: 'translateX(-130px)' }, { transform: 'translateX(10px)' }], zin.d, zin.ease); b.classList.remove('geht', 'renn');
    const kx = 10 + g * 0.8 + 20 - W / 2; fueHaptik('medium');
    await fueAn(e, [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${kx / 2}px,-14px) scale(.5) rotate(-10deg)`, offset: 0.5 }, { transform: `translate(${kx}px,-4px) scale(.18) rotate(5deg)` }], 560, 'ease-in-out');
    e.style.opacity = '0';
    const pa = fueEl(gr, g * 0.8 + 14, g * 0.4 - 6, 30, 12, '<div style="width:100%;height:100%;border-radius:3px;background:var(--card-background-color);border:1px solid var(--primary-color);box-sizing:border-box"></div>');
    fueAn(pa, [{ transform: 'translateY(-8px)' }, { transform: 'translateY(0)' }], 200); b.classList.add('geht', 'renn');
    await fueAn(gr, [{ transform: 'translateX(10px)' }, { transform: `translateX(${W + 20}px)` }], 1350, 'cubic-bezier(.45,0,.85,.7)');
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    const b = fueBaerEl(l, 2, RT + H - 56, 56);
    fueAn(b, [{ transform: 'translateY(58px)' }, { transform: 'translateY(0)' }], 360, 'cubic-bezier(.3,1.4,.6,1)');
    const ka = fueEl(l, 44, RT + H - 34, 46, 30, '<svg viewBox="0 0 46 30" style="display:block;width:100%;height:100%"><rect x="6" y="4" width="36" height="16" rx="4" fill="#5d5f67" transform="rotate(-18 24 12)"/><circle cx="14" cy="24" r="6" fill="#44474e"/></svg>');
    fueAn(ka, [{ transform: 'translateY(34px)' }, { transform: 'translateY(0)' }], 360, 'cubic-bezier(.3,1.4,.6,1)'); await fuePause(380);
    await fueAn(ka, [{ transform: 'scale(1)' }, { transform: 'scale(.9,1.1)' }, { transform: 'scale(1)' }], 320);
    tick(); fueHaptik('medium');
    const farben = ['#ff5449', '#f5c542', '#4f9a5b', '#4f8fe0', '#8d63d6', '#f08a4b'];
    for (let k = 0; k < 26; k++) {
      const c = fueEl(l, 84, RT + H - 40, 7, 4, `<div style="width:100%;height:100%;background:${farben[k % 6]};border-radius:${k % 2 ? '999px' : '35%'}"></div>`);
      const dx = 60 + Math.random() * (W - 80); const dy = -30 - Math.random() * (RT + 10);
      fueAn(c, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dx * 0.6}px,${dy}px) rotate(${Math.random() * 720}deg)`, offset: 0.5 }, { transform: `translate(${dx}px,${dy + 90}px) rotate(${Math.random() * 1080}deg)`, opacity: 0 }], 1200 + Math.random() * 400, 'ease-out');
    }
    fueAn(ka, [{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(0)' }], 300);
    b.classList.add('klatsch');
    await fueAn(e, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.2 }, { transform: 'scale(.6)', opacity: 0 }], 700, 'ease-in');
    await fuePause(500); b.classList.remove('klatsch');
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, wr, W, H, RT, tick }) => {
    tick(); const g = 64; const b = fueBaerEl(l, W - 58, RT + H - g, g);
    await fueAn(b, [{ transform: 'translateX(80px)' }, { transform: 'translateX(0)' }], 400, 'ease-out'); await fuePause(150);
    const k1 = e.cloneNode(true); const k2 = e.cloneNode(true);
    [k1, k2].forEach((k) => { k.style.cssText += `;position:absolute;left:${e.offsetLeft}px;top:${e.offsetTop}px;width:${e.offsetWidth}px;height:${e.offsetHeight}px;margin:0;box-sizing:border-box;transform-origin:50% 50%;z-index:2`; wr.appendChild(k); });
    k1.style.clipPath = 'inset(0 50% 0 0)'; k2.style.clipPath = 'inset(0 0 0 50%)'; e.style.opacity = '0';
    fueAn(b.querySelector('.al'), [{ transform: 'rotate(0)' }, { transform: 'rotate(60deg)' }, { transform: 'rotate(0)' }], 500);
    await fueAn(k1, [{ transform: 'perspective(600px) rotateY(0)' }, { transform: 'perspective(600px) rotateY(180deg)', filter: 'brightness(.85)' }], 500, 'ease-in-out');
    k1.style.clipPath = 'inset(0 0 50% 50%)'; k1.getAnimations().forEach((a) => a.cancel()); k2.style.clipPath = 'inset(50% 0 0 50%)';
    fueAn(b.querySelector('.ar'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-60deg)' }, { transform: 'rotate(0)' }], 450); fueHaptik('light');
    await fueAn(k1, [{ transform: 'perspective(600px) rotateX(0)' }, { transform: 'perspective(600px) rotateX(-180deg)', filter: 'brightness(.85)' }], 450, 'ease-in-out');
    k1.remove(); k2.remove();
    const pk = fueEl(l, W / 2, RT + H / 2, W / 2, H / 2, '<div style="width:100%;height:100%;background:var(--card-background-color);border:1px solid var(--divider-color);box-sizing:border-box;border-radius:3px"></div>');
    await fueAn(pk, [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${W / 4 - 30}px,-6px) scale(.25)` }], 400, 'ease-in-out');
    await fueAn(b, [{ transform: 'translateY(0)' }, { transform: 'translateY(-10px)' }, { transform: 'translateY(0)' }], 250);
    fueAn(pk, [{ transform: `translate(${W / 4 - 30}px,-6px) scale(.25)` }, { transform: `translate(${W / 2 + 40}px,0) scale(.2)` }], 500, 'ease-in');
    await fueAn(b, [{ transform: 'translateX(0)' }, { transform: 'translateX(90px)' }], 500, 'ease-in');
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    tick(); const g = 60; const y = RT + H - g;
    const b1 = fueBaerEl(l, 4, y, g); const b2 = fueBaerEl(l, W - 52, y, g);
    await Promise.all([fueAn(b1, [{ transform: 'translateX(-70px)' }, { transform: 'translateX(0)' }], 350, 'ease-out'), fueAn(b2, [{ transform: 'translateX(70px)' }, { transform: 'translateX(0)' }], 350, 'ease-out')]);
    const ball = fueEl(l, W / 2 - 18, RT + H / 2 - 18, 36, 36, '<div style="width:100%;height:100%;border-radius:50%;background:var(--card-background-color);border:2px solid var(--primary-color);box-sizing:border-box"></div>');
    fueAn(e, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.1)', opacity: 0 }], 350, 'ease-in');
    await fueAn(ball, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 350, 'cubic-bezier(.3,1.5,.5,1)');
    const xl = -(W / 2 - 60); const xr = W / 2 - 60; let pos = 0;
    const wurf = async (zu, bz) => { bz.classList.add('fang'); const mx = (pos + zu) / 2; await fueAn(ball, [{ transform: `translate(${pos}px,0) rotate(0)`, easing: 'cubic-bezier(.3,.6,.6,1)' }, { transform: `translate(${mx}px,-${RT * 0.65}px) rotate(180deg)`, easing: 'cubic-bezier(.4,0,.7,.4)' }, { transform: `translate(${zu}px,-6px) rotate(360deg)` }], 520, 'linear'); pos = zu; fueHaptik('light'); await fuePause(90); bz.classList.remove('fang'); };
    await wurf(xl, b1); await wurf(xr, b2);
    fueAn(b2.querySelector('.ar'), [{ transform: 'rotate(0)' }, { transform: 'rotate(60deg)' }, { transform: 'rotate(-120deg)' }], 300);
    fueAn(ball, [{ transform: `translate(${pos}px,-6px) rotate(0)` }, { transform: `translate(${pos + 60}px,-${RT + 60}px) rotate(540deg) scale(.6)` }], 600, 'ease-out');
    await fuePause(250); b1.classList.add('wink'); b2.classList.add('wink'); await fuePause(550);
    await Promise.all([fueAn(b1, [{ transform: 'translateX(0)' }, { transform: 'translateX(-70px)' }], 350, 'ease-in'), fueAn(b2, [{ transform: 'translateX(0)' }, { transform: 'translateX(70px)' }], 350, 'ease-in')]);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, wr, W, H, RT, tick }) => {
    tick(); const g = Math.min(62, H); const y = RT + H - g;
    const b1 = fueSeitBaer(l, 0, y, g); const b2 = fueSeitBaer(l, 0, y, g, true);
    await Promise.all([fueLauf(b1, -70, 24, g, 2.2), fueLauf(b2, W + 10, W - g - 30, g, 2.2)]);
    b1.classList.remove('geht', 'renn'); b2.classList.remove('geht', 'renn'); b2.classList.remove('links');
    b1.classList.add('trag'); b2.classList.add('trag');
    const of = wr.style.overflow; const zi = wr.style.zIndex; wr.style.overflow = 'visible'; wr.style.zIndex = '5';
    await fueAn(e, [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-40px) scale(.92)' }], 350, 'cubic-bezier(.3,1.4,.6,1)');
    fueHaptik('medium'); const d = 1500; const ea = 'cubic-bezier(.45,0,.8,.6)';
    fueAn(e, [{ transform: 'translateY(-40px) scale(.92)', opacity: 1 }, { transform: `translate(${W + 60}px,-40px) scale(.92)`, opacity: 1 }], d, ea);
    b1.classList.add('geht', 'renn'); b2.classList.add('geht', 'renn');
    await Promise.all([fueAn(b1, [{ transform: 'translateX(24px)' }, { transform: `translateX(${W + 84}px)` }], d, ea), fueAn(b2, [{ transform: `translateX(${W - g - 30}px)` }, { transform: `translateX(${2 * W - g + 30}px)` }], d, ea)]);
    e.style.opacity = '0'; wr.style.overflow = of; wr.style.zIndex = zi;
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, wr, W, H, RT, tick }) => {
    tick(); const g = 64; const y = RT + H - g;
    const b1 = fueBaerEl(l, -4, y, g); const b2 = fueBaerEl(l, W - 48, y, g);
    await Promise.all([fueAn(b1, [{ transform: 'translateX(-60px)' }, { transform: 'translateX(0)' }], 350), fueAn(b2, [{ transform: 'translateX(60px)' }, { transform: 'translateX(0)' }], 350)]);
    b1.classList.add('zieh'); b2.classList.add('zieh');
    for (let k = 0; k < 3; k++) {
      fueHaptik('light');
      await Promise.all([fueAn(e, [{ transform: `scaleX(${1 + k * 0.02})` }, { transform: `scaleX(${1.03 + k * 0.02})` }, { transform: `scaleX(${1 + k * 0.02})` }], 300), fueAn(b1, [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px) rotate(-6deg)' }, { transform: 'translateX(0)' }], 300), fueAn(b2, [{ transform: 'translateX(0)' }, { transform: 'translateX(6px) rotate(6deg)' }, { transform: 'translateX(0)' }], 300)]);
    }
    const li = e.cloneNode(true); const re = e.cloneNode(true);
    [li, re].forEach((k) => { k.style.cssText += `;position:absolute;left:${e.offsetLeft}px;top:${e.offsetTop}px;width:${e.offsetWidth}px;height:${e.offsetHeight}px;margin:0;box-sizing:border-box;z-index:2`; wr.appendChild(k); });
    li.style.clipPath = 'polygon(0 0,52% 0,47% 30%,53% 55%,46% 80%,50% 100%,0 100%)'; re.style.clipPath = 'polygon(52% 0,100% 0,100% 100%,50% 100%,46% 80%,53% 55%,47% 30%)';
    e.style.opacity = '0'; fueHaptik('medium');
    fueAn(li, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${-W * 0.6}px,20px) rotate(-12deg)`, opacity: 0 }], 700, 'ease-out');
    fueAn(re, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${W * 0.6}px,20px) rotate(12deg)`, opacity: 0 }], 700, 'ease-out');
    b1.classList.remove('zieh'); b2.classList.remove('zieh');
    await Promise.all([fueAn(b1, [{ transform: 'translate(0,0) rotate(0)' }, { transform: 'translate(-20px,16px) rotate(-70deg)' }], 350, 'ease-in'), fueAn(b2, [{ transform: 'translate(0,0) rotate(0)' }, { transform: 'translate(20px,16px) rotate(70deg)' }], 350, 'ease-in')]);
    await fuePause(600); li.remove(); re.remove();
    await Promise.all([fueAn(b1, [{ opacity: 1 }, { opacity: 0 }], 300), fueAn(b2, [{ opacity: 1 }, { opacity: 0 }], 300)]);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    tick(); const g = 62; const y = RT - g + 20; const m = W / 2;
    const b1 = fueSeitBaer(l, 0, y, g); const b2 = fueSeitBaer(l, 0, y, g, true);
    await Promise.all([fueLauf(b1, -70, m - 58, g, 3.6), fueLauf(b2, W + 10, m - 4, g, 3.6)]);
    b1.classList.remove('geht', 'renn'); b2.classList.remove('geht', 'renn');
    b1.classList.add('hoch'); b2.classList.add('hoch'); await fuePause(140); fueHaptik('medium');
    const farben = ['#f5c542', '#4f8fe0', '#ff5449', '#4f9a5b'];
    for (let k = 0; k < 14; k++) { const s = fueEl(l, m - 3, y + 14, 6, 6, `<div style="width:100%;height:100%;border-radius:50%;background:${farben[k % 4]}"></div>`); const a = k / 14 * Math.PI * 2; fueAn(s, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * 60}px,${Math.sin(a) * 40}px) scale(.3)`, opacity: 0 }], 600, 'ease-out'); }
    fueAn(e, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.05)', opacity: 1, offset: 0.25 }, { transform: 'scale(.7)', opacity: 0 }], 600, 'ease-in');
    await Promise.all([fueAn(b1, [{ transform: `translateX(${m - 58}px)` }, { transform: `translate(${m - 64}px,-8px)` }, { transform: `translateX(${m - 58}px)` }], 300), fueAn(b2, [{ transform: `translateX(${m - 4}px)` }, { transform: `translate(${m + 2}px,-8px)` }, { transform: `translateX(${m - 4}px)` }], 300)]);
    await fuePause(180); b1.classList.remove('hoch'); b2.classList.remove('hoch');
    b1.classList.add('links'); b2.classList.remove('links');
    await Promise.all([fueLauf(b1, m - 58, -80, g, 3.6), fueLauf(b2, m - 4, W + 20, g, 3.6)]);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, wr, W, H, RT, tick }) => {
    tick(); const g = 62; const y = RT + H - g + 6;
    const b1 = fueBaerEl(l, -6, y, g); const b2 = fueBaerEl(l, W - 44, y, g);
    await Promise.all([fueAn(b1, [{ transform: 'translateX(-60px)' }, { transform: 'translateX(0)' }], 350), fueAn(b2, [{ transform: 'translateX(60px)' }, { transform: 'translateX(0)' }], 350)]);
    b1.classList.add('halt'); b2.classList.add('halt');
    const of = wr.style.overflow; const zi = wr.style.zIndex; wr.style.overflow = 'visible'; wr.style.zIndex = '5';
    for (let k = 0; k < 2; k++) { fueHaptik('light'); await fueAn(e, [{ transform: 'translateY(0) scaleY(1)' }, { transform: 'translateY(12px) scaleY(.85)' }, { transform: 'translateY(-18px) scaleY(1)' }, { transform: 'translateY(0)' }], 520, 'ease-in-out'); }
    b1.classList.add('jubel'); b2.classList.add('jubel'); fueHaptik('medium');
    await fueAn(e, [{ transform: 'translateY(0) rotate(0)', opacity: 1 }, { transform: 'translateY(12px)', opacity: 1, offset: 0.15 }, { transform: `translateY(-${RT + 80}px) rotate(-8deg) scale(.8)`, opacity: 0 }], 800, 'ease-out');
    wr.style.overflow = of; wr.style.zIndex = zi;
    await fuePause(250); b1.classList.remove('halt', 'jubel'); b2.classList.remove('halt', 'jubel');
    await Promise.all([fueAn(b1, [{ transform: 'translateX(0)' }, { transform: 'translateX(-70px)' }], 350), fueAn(b2, [{ transform: 'translateX(0)' }, { transform: 'translateX(70px)' }], 350)]);
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    const G = Math.min(100, H + 36); const gy = RT + H - G * 0.95;
    const grp = fueEl(l, 0, 0, G, RT + H, '');
    const ga = fueEl(grp, 0, gy, G, G, FUE_GANS_SVG); ga.classList.add('fgans');
    const bg = Math.round(G * 0.56); const br = fueBaerSeite(grp, bg); br.style.left = `${G * 0.40 - bg * 0.44}px`; br.style.top = `${gy + G * 0.47 - bg * 0.80}px`; br.classList.add('sitzt');
    const fl = fueEl(grp, 0, gy, G, G, FUE_GANS_FLUEGEL_SVG); fl.classList.add('fgans');
    ga.classList.add('watschel');
    const bob = grp.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-3px)' }], { duration: 220, iterations: Infinity, direction: 'alternate', composite: 'add' });
    await fueAn(grp, [{ transform: 'translateX(-110px)' }, { transform: 'translateX(0)' }], 800, fueRampe(0.18));
    ga.classList.remove('watschel'); bob.pause(); fueHupe(l, G * 0.84, gy - 18);
    await fuePicken(ga);
    tick(); fueHaptik('medium');
    br.classList.add('hoch'); ga.classList.add('watschel'); fl.classList.add('flatter'); bob.play(); fueHupe(l, G * 0.9, gy - 28);
    fueAn(e, [{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${W * 0.3}px)`, opacity: 1, offset: 0.35 }, { transform: `translateX(${W}px)`, opacity: 0 }], 1150, 'ease-in');
    await fueAn(grp, [{ transform: 'translate(0,0)' }, { transform: `translate(${W * 0.35}px,0)`, offset: 0.45 }, { transform: `translate(${W + 40}px,-${RT}px) rotate(-12deg)` }], 1150, 'ease-in');
    bob.cancel();
  },
  async ({ fueAn, fuePause, fueHaptik, fueZeit, fueRaf, fueLauf, fueWegZeit, fueKruemel, fuePicken, fueHupe, l, e, W, H, RT, tick }) => {
    const G = Math.min(92, H + 28); const gy = RT + H - G * 0.95; const bg = Math.round(G * 0.9);
    const ga = fueEl(l, 0, gy, G, G, FUE_GANS_SVG + FUE_GANS_FLUEGEL_SVG.replace('<svg', '<svg style="position:absolute;inset:0;display:block;width:100%;height:100%"'));
    ga.classList.add('fgans', 'links', 'watschel'); tick();
    const br = fueBaerSeite(l, bg); br.style.top = `${RT + H - bg + 2}px`; br.classList.add('geht');
    const gx = W / 2 + 10; const bx = W / 2 - bg * 0.78;
    await Promise.all([fueAn(ga, [{ transform: `translateX(${W + 20}px)` }, { transform: `translateX(${gx}px)` }], 850, fueRampe(0.18)), fueAn(br, [{ transform: 'translateX(-90px)' }, { transform: `translateX(${bx}px)` }], 850, fueRampe(0.18))]);
    ga.classList.remove('watschel'); br.classList.remove('geht'); br.classList.add('streich');
    fueAn(ga.querySelector('.hals'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(0)' }], 800, 'ease-in-out');
    for (let k = 0; k < 2; k++) {
      const h = fueEl(l, W / 2 + 30 + k * 8, gy - 10, 14, 14, '<svg viewBox="0 0 24 24" style="display:block;width:100%;height:100%"><path d="M12 21s-7-4.4-9.3-9C1.2 8.6 3.4 5 7 5c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.6 0 5.8 3.6 4.3 7-2.3 4.6-9.3 9-9.3 9z" fill="#ff897d"/></svg>');
      fueAn(h, [{ transform: 'translateY(0) scale(.5)', opacity: 0 }, { transform: 'translateY(-24px) scale(1)', opacity: 1, offset: 0.5 }, { transform: 'translateY(-40px) scale(.8)', opacity: 0 }], 800).then(() => h.remove());
      if (k === 0) fueHaptik('light');
      await fuePause(170);
    }
    await fuePause(120); br.classList.remove('streich'); fueHupe(l, gx + 10, gy - 20);
    await fuePicken(ga);
    fueHaptik('medium'); ga.classList.add('watschel'); ga.classList.remove('links'); br.classList.add('wink');
    const by = RT + H - G * 0.78 - (RT + H / 2);
    fueAn(e, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${gx + G * 0.2 - W / 2}px,${by}px) scale(.22)`, opacity: 1, offset: 0.25 }, { transform: `translate(${W / 2 + 60}px,${by}px) scale(.22)`, opacity: 0.6 }], 1000, 'ease-in');
    await fueAn(ga, [{ transform: `translateX(${gx}px)` }, { transform: `translateX(${W + 20}px)` }], 1000, 'ease-in');
  },
];
const FUE_LAPTOP_SVG = '<svg viewBox="0 0 70 50" style="display:block;width:100%;height:100%"><rect x="6" y="2" width="58" height="36" rx="4" fill="#8e9099" stroke="#74777f"/><circle cx="35" cy="20" r="5" fill="#c4c6d0"/><circle cx="31" cy="15" r="2" fill="#c4c6d0"/><circle cx="39" cy="15" r="2" fill="#c4c6d0"/><path d="M0 38h70l-3 8H3z" fill="#74777f"/></svg>';
// Folger: eine Figur läuft dem Textende hinterher, pro Bild gerechnet. Geschwindigkeit begrenzt, kritisch gedämpft
// (sanft anfahren und abbremsen, kein Überschwingen); Lauf-, Renn- und Blickrichtung folgen der Bewegung.
const fueFolger = (S) => {
  const L = []; let letzt = 0; let aktiv = false;
  const bild = (jetzt) => {
    if (S.ab || S.zu || !L.length) { aktiv = false; return; }
    const dt = Math.min(50, letzt ? jetzt - letzt : 16); letzt = jetzt;
    L.forEach((f) => {
      const soll = f.ziel(); if (f.pos === null) f.pos = soll;
      const vz = Math.max(-f.vmax, Math.min(f.vmax, (soll - f.pos) / 220));
      f.v += (vz - f.v) * Math.min(1, dt / 55); f.pos += f.v * dt;
      const sp = Math.abs(f.v);
      if (f.geh) { if (sp > 0.02) f.laeuft = true; else if (sp < 0.008) f.laeuft = false; f.e.classList.toggle(f.geh, f.laeuft); }
      if (f.renn) f.e.classList.toggle(f.renn, sp > f.vmax * 0.6);
      if (f.dreh && sp > 0.04) f.e.classList.toggle('links', f.v < 0);
      f.e.style.transform = `translateX(${f.pos.toFixed(1)}px)`;
    });
    requestAnimationFrame(bild);
  };
  return {
    neu(e, ziel, o = {}) {
      const f = { e, ziel, geh: o.geh, renn: o.renn, dreh: o.dreh, vmax: o.v || 0.2, pos: o.pos === undefined ? null : o.pos, v: 0, laeuft: false };
      if (f.pos !== null) e.style.transform = `translateX(${f.pos}px)`;
      L.push(f); if (!aktiv) { aktiv = true; letzt = 0; requestAnimationFrame(bild); }
      return f;
    },
    stopp() { L.forEach((f) => { if (f.geh) f.e.classList.remove(f.geh); if (f.renn) f.e.classList.remove(f.renn); }); L.length = 0; },
  };
};
const fueTippBaer = (wurzel, leiste, inp, art) => {
  const S = fueSzene(wurzel, { ignorier: (ev) => ev.composedPath().includes(leiste) }); const b = S.b; const HO = 96;
  const { fueAn, fuePause, fueTakt, fueLauf } = S.fx; const F = fueFolger(S);
  const l = document.createElement('div'); l.style.cssText = 'position:absolute;overflow:hidden;pointer-events:none'; b.appendChild(l);
  const lage = () => { const r = leiste.getBoundingClientRect(); l.style.left = `${r.left - b._o.x}px`; l.style.top = `${r.top - b._o.y - HO + 6}px`; l.style.width = `${r.width}px`; l.style.height = `${HO}px`; return r; };
  let r = lage(); let fertig = false; let tippZeit = 0;
  const g = 62; let br; let lap; let schimmer; let fo = null; let zx = 0;
  const messen = (() => { const c = document.createElement('canvas').getContext('2d'); return () => { const cs = getComputedStyle(inp); c.font = cs.font; const ir = inp.getBoundingClientRect(); return ir.left - r.left + (parseFloat(cs.paddingLeft) || 0) + c.measureText(inp.value).width - inp.scrollLeft; }; })();
  const zielX = () => Math.max(10, Math.min(r.width - 80, messen() - 40));
  const rein = (async () => {
    if (art === 'computer') {
      br = fueBaerEl(l, r.width - 112, HO - 70, 56); lap = fueEl(l, r.width - 126, HO - 50, 76, 50, FUE_LAPTOP_SVG);
      schimmer = fueEl(l, r.width - 118, HO - 56, 60, 10, '<div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(closest-side,rgba(129,212,250,.35),rgba(129,212,250,0))"></div>'); schimmer.style.opacity = '0';
      await Promise.all([fueAn(br, [{ transform: 'translateY(80px)' }, { transform: 'translateY(0)' }], 350, 'cubic-bezier(.3,1.4,.6,1)'), fueAn(lap, [{ transform: 'translateY(80px)' }, { transform: 'translateY(0)' }], 350, 'cubic-bezier(.3,1.4,.6,1)')]);
      schimmer.style.transition = 'opacity .3s'; schimmer.style.opacity = '1';
    } else {
      br = fueSeitBaer(l, 0, HO - g - 2, g); br.classList.add('haengt'); zx = zielX();
      fo = F.neu(br, () => zx, { geh: 'geht', renn: 'renn', dreh: true, v: 0.2, pos: -70 });
    }
  })();
  fueTakt(() => { if (br && art === 'computer') br.classList.toggle('tipp', Date.now() - tippZeit < 450); }, 120);
  const update = () => { if (fertig || S.ab) return; r = lage(); tippZeit = Date.now(); if (fo) zx = zielX(); };
  const ende = async () => {
    if (fertig || S.ab) return; fertig = true; S.ignorier = null;
    await rein;
    if (art === 'computer') {
      br.classList.remove('tipp'); schimmer.style.opacity = '0';
      await fueAn(br.querySelector('.kopf'), [{ transform: 'translateY(0)' }, { transform: 'translateY(3px)' }, { transform: 'translateY(0)' }], 400);
      await Promise.all([fueAn(br, [{ transform: 'translateY(0)' }, { transform: 'translateY(80px)' }], 300, 'ease-in'), fueAn(lap, [{ transform: 'translateY(0)' }, { transform: 'translateY(80px)' }], 300, 'ease-in')]);
    } else {
      F.stopp(); br.classList.add('nick'); await fuePause(500); br.classList.remove('nick');
      const x = fo.pos; const links = x < r.width / 2; br.classList.toggle('links', links);
      await fueLauf(br, x, links ? -g - 10 : r.width + 20, g, 2.6);
    }
    S.ende();
  };
  return { update, ende };
};
// Abhak-Bär: löst auf, sobald die Zeile weg ist (Szene zu Ende) oder der Nutzer weitermacht. Beim Abbruch wird sofort
// abgehakt, die Zeile blendet in 0,16 s aus und die Bühne in 0,2 s; danach klappt die Karte die Zeile zu und speichert.
const fueBaerAbhaken = (wurzel, wr, e, tick) => new Promise((fertig) => {
  const S = fueSzene(wurzel); const b = S.b; const { fueAn, fuePause, fueHaptik, fueZeit, fueLauf } = S.fx;
  const r = wr.getBoundingClientRect();
  const W = r.width; const H = r.height;
  S.beiAbbruch.push(() => {
    tick();
    [...wr.children].filter((c) => !c.classList.contains('wbg')).forEach((c) => {
      let op = 1; try { op = parseFloat(getComputedStyle(c).opacity); } catch (x) { /* egal */ }
      c.animate([{ opacity: op }, { opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' });
    });
    setTimeout(fertig, 160);
  });
  const v = Math.floor(Math.random() * (4 + FUE_BAER_NEU.length));
  (async () => {
  if (v >= 4) {
    const RT = 90; const l2 = fueSpur(b, { left: r.left, top: r.top - RT, width: W, height: H + RT }, 13);
    await FUE_BAER_NEU[v - 4]({ ...S.fx, S, l: l2, e, wr, W, H, RT, tick });
    return;
  }
  const l = fueSpur(b, r, 13);
  {
    if (v === 0) {
      const g = Math.min(64, H); const br = fueBaerSeite(l, g); br.style.top = `${H - g}px`;
      const st = -g * 0.72; const weg = W * 0.28; const d = 900;
      tick();
      await fueLauf(br, -g - 6, st, g, 1.6); br.classList.remove('renn'); br.classList.add('schiebt'); fueHaptik('medium');
      fueAn(e, [{ transform: 'translateX(0)' }, { transform: `translateX(${weg}px)` }], d, 'cubic-bezier(.45,0,.55,1)');
      await fueAn(br, [{ transform: `translateX(${st}px)` }, { transform: `translateX(${st + weg}px)` }], d, 'cubic-bezier(.45,0,.55,1)');
      br.classList.remove('geht');
      fueAn(br.querySelector('.kp'), [{ transform: 'rotate(10deg)' }, { transform: 'rotate(20deg)' }, { transform: 'rotate(10deg)' }], 240); fueHaptik('medium');
      await fueAn(e, [{ transform: `translateX(${weg}px)`, opacity: 1 }, { transform: `translateX(${W + 20}px)`, opacity: 0 }], 460, 'cubic-bezier(.2,.6,.3,1)');
      br.classList.remove('schiebt'); br.classList.add('links');
      await fueLauf(br, st + weg, -g - 10, g, 3.4);
    } else if (v === 1) {
      const g = Math.min(60, H - 4); const br = fueBaerEl(l, 6, H - g * 0.75, g);
      await fueAn(br, [{ transform: `translateY(${H}px)` }, { transform: 'translateY(0)' }], 380, 'cubic-bezier(.3,1.4,.6,1)');
      await fueAn(br.querySelector('.ar'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-60deg)' }, { transform: 'rotate(0)' }], 240);
      tick(); await fuePause(180); fueHaptik('medium');
      fueAn(br, [{ transform: 'translateY(0)' }, { transform: `translateY(${H}px)` }], 500, 'ease-in');
      await fueAn(e, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${W * 0.35}px,-${H * 0.55}px) rotate(8deg)`, opacity: 0.8, offset: 0.4 }, { transform: `translate(${W}px,${H * 0.5}px) rotate(25deg)`, opacity: 0 }], 750, 'ease-in');
    } else if (v === 2) {
      const g = Math.min(50, H - 8); const br = fueBaerEl(l, 0, (H - g) / 2, g); const d = 1300;
      const rollen = fueAn(br, [{ transform: 'translateX(-60px) rotate(0)' }, { transform: `translateX(${W + 20}px) rotate(${(W + 80) * 1.4}deg)` }], d, 'cubic-bezier(.4,0,.7,1)');
      fueZeit(tick, d * 0.15);
      fueZeit(() => { fueHaptik('medium'); fueAn(e, [{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${W}px)`, opacity: 0 }], d * 0.6, 'cubic-bezier(.4,0,.7,1)'); }, d * 0.32);
      await rollen;
    } else {
      const g = Math.min(64, H); const br = fueBaerSeite(l, g); br.style.top = `${H - g}px`; br.classList.add('links'); const tempo = Math.max(0.15, fueSchritt(g) * 2.4);
      await fueLauf(br, W + 10, W - g - 6, g, 2.6); br.classList.remove('geht', 'renn'); tick(); await fuePause(150);
      const st = W - g * 0.82; br.classList.remove('links');
      await fueAn(br, [{ transform: `translateX(${W - g - 6}px)` }, { transform: `translateX(${st}px)` }], 200, 'ease-in-out');
      br.classList.add('zieht', 'geht', 'renn'); fueHaptik('medium');
      const weg = W * 0.45;
      fueAn(e, [{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${weg}px)`, opacity: 0.15 }], weg / tempo, 'cubic-bezier(.4,0,.8,.8)');
      await fueAn(br, [{ transform: `translateX(${st}px)` }, { transform: `translateX(${st + weg + g}px)` }], (weg + g) / tempo, 'cubic-bezier(.4,0,.8,.8)');
      e.style.opacity = '0';
    }
  }
  })().catch((x) => { console.warn('TodoBear: Bären-Szene', v, x); }).then(() => { if (S.ab) return; tick(); S.ende(); fertig(); });
});
// Balken-Bären in „Mein Tag“: ein Bär schiebt, zieht oder hüpft den Fortschrittsbalken zum neuen Stand. Kommen aus dem
// Abhak-Zähler (fue-baer-ab), daher keine eigene Häufigkeit. Der Motor des Balkens hält an (fo.halt), die Szene setzt
// fo.zeige Bild für Bild und lässt die Zahl erst am Ende umspringen. Nach dem Ende oder einem Abbruch übernimmt wieder
// die Feder des Balkens und läuft von dort zum echten Stand.
const FUE_BALKEN_ARTEN = ['schieben', 'ziehen', 'huepfen'];
// Welle des Mein-Tag-Balkens fließen lassen: läuft weich an (fliessAb) und weich aus (fliessBis).
// Wabbelt sie gerade nach dem Öffnen, geht das Tempo stetig in das normale Fließen über.
const fueFortFliessen = (fo, ms) => {
  const j = performance.now();
  if (fo.wab) { fo.wab = null; fo.fliessBis = 0; }
  if (j >= fo.fliessBis) { const f = Math.max(0, Math.min(1, fo.vIst / 22)); fo.fliessAb = j - 500 * (0.5 - Math.sin(Math.asin(1 - 2 * f) / 3)); }
  fo.fliessBis = Math.max(fo.fliessBis, j + ms);
};
// Mein Tag erscheint: Die Welle wabbelt kurz und wird weich still. Nur beim ersten Mal nach dem Öffnen der App fährt
// der Balken dabei von links ein, beim Zurückwechseln von einer anderen Liste steht er gleich da (Milan 22.12.2026).
// Beim Start der App zeichnet erst der gemerkte Stand, kurz danach löst ihn die Live-Seite mit einer neuen Karte ab.
// Beide teilen sich darum eine Uhr (fueFortUhr, im obersten Fenster): Die neue Karte macht mitten in der Bewegung weiter.
const FUE_WAB = { V: 14, an: 0.9, aus: 1.6, D: 2.8 };
const fueWabS = (x) => x * x * x - (x * x * x * x) / 2; // Fläche unter der smoothstep-Kurve von 0 bis x
const fueWabWeg = (t) => {
  const { V, an, aus, D } = FUE_WAB; const m = D - aus;
  if (t <= 0) return 0;
  if (t < an) return V * an * fueWabS(t / an);
  if (t < m) return V * (an / 2 + t - an);
  return V * (an / 2 + m - an + aus * (0.5 - fueWabS(Math.max(0, D - t) / aus)));
};
const fueWabTempo = (t) => { const g = (u) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); }; return FUE_WAB.V * g(t / FUE_WAB.an) * g((FUE_WAB.D - t) / FUE_WAB.aus); };
// Weiche Feder (k 160, Dämpfung 0,45), schwingt am Ende leicht über (etwa 7 %); x = Stand, v = Tempo
const fueFortFeder = (x, v, ziel, dt) => {
  const k = 160; const c = 2 * 0.45 * Math.sqrt(k); let r = dt;
  while (r > 0) { const h = Math.min(0.004, r); r -= h; v += (-k * (x - ziel) - c * v) * h; x += v * h; }
  return [x, v];
};
const fueFortGleiten = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - ((-2 * p + 2) ** 3) / 2);
const fueFortDa = (g) => { try { return !!(g.el && g.el.isConnected && g.el.ownerDocument.defaultView); } catch (e) { return false; } };
// tau: Sekunden seit dem Erscheinen, z/v: Stand und Tempo des Balkens, a: sein Ziel, el: Balken der Karte, die zuletzt erschien
const fueFortUhr = () => {
  let w = window; try { if (window.top.document) w = window.top; } catch (e) { /* fremdes Fenster außen herum */ }
  if (w.__fueFortUhr) return w.__fueFortUhr;
  const g = { lief: false, ein: false, tau: 99, jetzt: 0, p0: 0, z: 0, v: 0, zj: 0, a: 0, el: null }; w.__fueFortUhr = g;
  // Zurückgeholt und die Karte ist weg (Home Assistant baut sie neu): zählt wieder als Öffnen. Steht der Balken noch da, bleibt er.
  w.document.addEventListener('visibilitychange', () => { if (!w.document.hidden && !fueFortDa(g)) g.lief = false; });
  return g;
};
const fueFortTick = (g) => {
  // stockt die Seite beim Laden, wartet die Bewegung, statt zu springen
  const j = Date.now(); const dt = Math.min(0.064, Math.max(0, (j - g.jetzt) / 1000)); g.jetzt = j; g.tau += dt;
  if (g.ein) { g.zj = g.a * fueFortGleiten(Math.min(1, g.tau / (0.6 + 0.6 * g.a))); [g.z, g.v] = fueFortFeder(g.z, g.v, g.zj, dt); }
};
const fueFortErscheinen = (fo, anteil) => {
  const g = fueFortUhr();
  if (g.el === fo.el || !fueFortDa(g)) {
    // bei 100 % steht der Balken gleich voll da; dieselbe Karte fährt nie ein zweites Mal ein
    g.ein = !g.lief && !fo.uhr && anteil < 0.999; g.tau = 0; g.jetzt = Date.now(); g.p0 = fo.phase % 18; g.a = anteil; g.z = g.ein ? 0 : anteil; g.v = 0; g.zj = g.z;
  }
  g.lief = true; g.el = fo.el; fo.uhr = g; fo.fliessBis = 0;
  const gleich = Math.abs(g.a - anteil) < 1e-6; const t = Math.min(g.tau, FUE_WAB.D);
  fo.wab = g.tau < FUE_WAB.D ? g : null; fo.vIst = fueWabTempo(t); fo.phase = g.p0 + fueWabWeg(t);
  // zeigt die abgelöste Karte einen anderen Stand, gleitet der Balken von dort weiter
  if (anteil < 0.999) { fo.zeige = g.z; fo.tempo = g.v; fo.zj = gleich ? anteil : g.z; if (!gleich) fueFortFliessen(fo, 3200); }
};
const fueBaerBalken = (wurzel, karte, art, erwartet) => {
  const fo = karte._fo; const S = fueSzene(wurzel); const b = S.b; const { fueAn, fuePause, fueHaptik, fueRaf, fueLauf } = S.fx;
  const r = fo.svg.getBoundingClientRect(); const W = r.width; const ox = r.left - b._o.x; const oy = r.top - b._o.y;
  const l = document.createElement('div'); l.style.cssText = `position:absolute;left:${ox}px;top:${oy}px;width:${W}px;height:20px`; b.appendChild(l);
  const alt = fo.zeige; fo.halt = true;
  const fliessen = () => fueFortFliessen(fo, 900);
  const zahl = () => { if (fo.textNach) { const f = fo.textNach; fo.textNach = null; f(); } };
  const frei = () => { if (!fo.halt) return; fo.halt = false; fo.delle = null; fueFortFliessen(fo, 1200); zahl(); karte._fortStart(); };
  S.beiAbbruch.push(frei);
  const zz = () => (Math.abs(fo.ziel - alt) > 1e-4 ? fo.ziel : erwartet);
  const spitze = (z) => Math.max(0, Math.min(1, z)) * W - 2;
  // WAAPI-Bewegungen mit fill: forwards gehen vor; vor der Steuerung Bild für Bild deshalb abräumen
  const fest = (el, x) => { el.getAnimations().forEach((a) => a.cancel()); el.style.transform = `translateX(${x}px)`; };
  const weich = (t) => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2);
  const links0 = -ox - 70; const rechts0 = window.innerWidth - ox + 10;
  karte._fortStart();
  (async () => {
    if (art === 'schieben') {
      // Seitenbär läuft von links an die Spitze, stemmt sich dagegen und schiebt sie zum neuen Stand
      const g = 56; const hx = 0.82 * g; const br = fueSeitBaer(l, 0, 10 - 0.44 * g, g, false);
      const xs = () => spitze(fo.zeige) - hx;
      fliessen(); await fueLauf(br, links0, xs(), g, 1.8); fest(br, xs()); br.classList.remove('renn');
      br.classList.add('schiebt'); fueHaptik('medium');
      await fueRaf(360, (t) => { fliessen(); br.style.transform = `translateX(${xs() - Math.sin(t * Math.PI) * 3 + Math.sin(t * 46) * 0.9}px)`; });
      const a = fo.zeige; const zl = zz();
      if (zl - a > 0.004) await fueRaf(520 + 1500 * (zl - a), (t) => { fliessen(); fo.zeige = a + (zl - a) * weich(t); br.style.transform = `translateX(${xs()}px)`; });
      br.classList.remove('geht', 'schiebt'); fueHaptik('light'); zahl();
      br.classList.add('nick'); await fuePause(560); br.classList.remove('nick');
      frei(); br.classList.add('links'); await fueLauf(br, xs(), links0, g, 3);
    } else if (art === 'ziehen') {
      // Seitenbär kommt von rechts, legt sich ein Seil über die Schulter und zieht die Spitze zu sich; am Ende plumpst er hin
      const g = 56; const hx = 0.37 * g; const seilL = 30;
      const br = fueSeitBaer(l, 0, 10 - 0.5 * g, g, true);
      const xb = () => spitze(fo.zeige) + seilL - hx;
      await fueLauf(br, rechts0, xb() + 8, g, 4); fest(br, xb() + 8); br.classList.remove('geht', 'renn');
      await fuePause(140); br.classList.remove('links'); await fuePause(200);
      const ns = 'http://www.w3.org/2000/svg'; const sv = document.createElementNS(ns, 'svg'); sv.setAttribute('width', W); sv.setAttribute('height', 20);
      sv.style.cssText = 'position:absolute;left:0;top:0;overflow:visible'; const pf = document.createElementNS(ns, 'path');
      pf.setAttribute('fill', 'none'); pf.setAttribute('stroke', '#b9773f'); pf.setAttribute('stroke-width', '2.2'); pf.setAttribute('stroke-linecap', 'round'); sv.appendChild(pf); l.insertBefore(sv, br);
      let durch = 0; let haengt = 0; let bx = xb() + 8;
      const seil = () => { const x0 = spitze(fo.zeige) + 1; const x1 = bx + hx; const xm = x0 + (x1 - x0) * durch; pf.setAttribute('d', `M${x0.toFixed(1)} 10Q${((x0 + xm) / 2).toFixed(1)} ${(10 + haengt).toFixed(1)} ${xm.toFixed(1)} ${(10 + haengt * 0.15).toFixed(1)}`); };
      await fueRaf(220, (t) => { durch = t; haengt = 5 * (1 - t); seil(); });
      br.classList.add('zieht', 'geht'); fueHaptik('medium');
      await fueRaf(320, (t) => { fliessen(); bx = xb() + 8 * (1 - t); br.style.transform = `translateX(${bx}px)`; seil(); });
      const a = fo.zeige; const zl = zz();
      if (zl - a > 0.004) await fueRaf(560 + 1500 * (zl - a), (t) => { fliessen(); fo.zeige = a + (zl - a) * weich(t); bx = xb(); br.style.transform = `translateX(${bx}px)`; seil(); });
      br.classList.remove('geht', 'zieht'); br.classList.add('sitzt'); fueHaptik('medium'); zahl();
      fueRaf(380, (t) => { haengt = 7 * Math.sin(t * Math.PI / 2); seil(); });
      await fueAn(br, [{ translate: '0 0' }, { translate: `0 ${0.17 * g}px`, offset: 0.55 }, { translate: `0 ${0.13 * g}px`, offset: 0.8 }, { translate: `0 ${0.17 * g}px` }], 380, 'ease-in');
      frei(); await fuePause(480);
      fueAn(sv, [{ opacity: 1 }, { opacity: 0 }], 220);
      await fueAn(br, [{ translate: `0 ${0.17 * g}px` }, { translate: '0 0' }], 200, 'ease-out'); br.classList.remove('sitzt');
      await fueLauf(br, bx, rechts0, g, 3.4);
    } else {
      // Bär springt von unten auf die Spitze und hüpft sie wie auf einem Trampolin in drei Sprüngen weiter
      const g = 46; const w = 0.8 * g; const fuss = 0.94 * g; const br = fueBaerEl(l, 0, 0, g); const svg = br.querySelector('svg');
      svg.style.transformOrigin = '50% 100%';
      const pos = (x, y) => { br.style.transform = `translate(${x - w / 2}px,${y - fuss}px)`; };
      const oben = 7.5; let bx = spitze(fo.zeige) - 34; let by = 64;
      const sprung = (xe, ye, d, h) => { const xs = bx; const ys = by; return fueRaf(d, (t) => { bx = xs + (xe - xs) * t; by = ys + (ye - ys) * t - h * 4 * t * (1 - t); pos(bx, by); }); };
      const landen = async (stufe, schritt) => {
        fueHaptik('light'); fliessen();
        fueAn(svg, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.14,.8)', offset: 0.35 }, { transform: 'scale(.97,1.05)', offset: 0.7 }, { transform: 'scale(1,1)' }], 300);
        const a = fo.zeige; const x = bx;
        await fueRaf(340, (t) => { fliessen(); const tiefe = 7 * Math.exp(-t * 4) * Math.cos(t * 9); fo.delle = { x, t: tiefe }; by = oben + Math.max(0, tiefe); pos(bx, by); if (schritt) fo.zeige = a + (stufe - a) * Math.min(1, t * 1.6); });
        fo.delle = null;
      };
      pos(bx, by); br.classList.add('halt'); fueAn(br, [{ opacity: 0 }, { opacity: 1 }], 360, 'ease-out');
      const a0 = fo.zeige; const zl = Math.max(a0, zz()); const n = 3;
      await sprung(spitze(a0) - 6, oben, 460, 46); br.classList.remove('halt'); await landen(a0, false);
      for (let i = 1; i <= n; i++) {
        br.classList.add('halt'); await sprung(spitze(fo.zeige) - 6, oben - 1, 300, 26); br.classList.remove('halt');
        await landen(a0 + (zl - a0) * i / n, true);
      }
      fo.zeige = zl; zahl();
      if (zl >= 0.999) { br.classList.add('jubel'); fueHaptik('success'); await fuePause(700); br.classList.remove('jubel'); } else { br.classList.add('klatsch'); await fuePause(440); br.classList.remove('klatsch'); }
      frei(); br.classList.add('halt');
      await sprung(bx + 46, 110, 520, 40);
    }
  })().catch((x) => { console.warn('TodoBear: Balken-Bär', art, x); }).then(() => { frei(); if (!S.ab) S.ende(420); });
  return S.vorbei;
};
const FUE_BAER_RUECKEN_SVG = '<svg viewBox="0 0 80 100"><g class="l1"><rect x="28" y="78" width="11" height="16" rx="5.5" fill="#a0602e"/></g><g class="l2"><rect x="41" y="78" width="11" height="16" rx="5.5" fill="#a0602e"/></g><ellipse cx="40" cy="66" rx="19" ry="16" fill="#c98352"/><g class="rs"><rect x="27" y="54" width="26" height="16" rx="3" fill="var(--secondary-background-color,#262626)" stroke="var(--primary-color,#4a4a4a)"/><rect x="31" y="59" width="18" height="2" fill="#8e9099"/><rect x="31" y="63" width="11" height="2" fill="#8e9099"/></g><circle cx="40" cy="81" r="4" fill="#a0602e"/><g class="al"><ellipse cx="22" cy="62" rx="7" ry="5" fill="#a0602e"/></g><g class="ar"><ellipse cx="58" cy="62" rx="7" ry="5" fill="#a0602e"/></g><circle cx="24" cy="18" r="8" fill="#a0602e"/><circle cx="56" cy="18" r="8" fill="#a0602e"/><ellipse cx="40" cy="34" rx="22" ry="18" fill="#c98352"/><ellipse cx="40" cy="30" rx="15" ry="9" fill="#a0602e" opacity=".35"/></svg>';
const FUE_HINZU_CSS = '.fbaer.ffern .ar{transform:rotate(-35deg)}.fbaer.fputz .ar{animation:fpu2 .36s ease-in-out infinite alternate}.fbaer.fstreu .al{animation:fst3 .25s ease-in-out infinite alternate}.fbaer.fpuste .kopf{animation:fps2 .5s ease-in-out infinite alternate}.fbaer.fdruck .al{transform:rotate(30deg)}.fbaer.fdruck .ar{transform:rotate(-30deg)}@keyframes fpu2{from{transform:translateX(0) rotate(-5deg)}to{transform:translateX(26px) rotate(5deg)}}@keyframes fst3{from{transform:rotate(20deg)}to{transform:rotate(80deg)}}@keyframes fps2{from{transform:scale(1)}to{transform:scale(1.05,.97)}}.frue{position:absolute;pointer-events:none}.frue svg{display:block;width:100%;height:100%;overflow:visible}.frue .l1{transform-origin:32px 74px}.frue .l2{transform-origin:48px 74px}.frue .al{transform-origin:26px 60px;transform:rotate(140deg)}.frue .ar{transform-origin:54px 60px;transform:rotate(-140deg)}.frue.kl .al{animation:fkla .5s ease-in-out infinite alternate}.frue.kl .ar{animation:fklr .5s ease-in-out infinite alternate}.frue.kl .l1{animation:fklb .5s ease-in-out infinite alternate}.frue.kl .l2{animation:fklb .5s ease-in-out infinite alternate-reverse}.frue.leer .rs{display:none}@keyframes fkla{from{transform:rotate(120deg)}to{transform:rotate(155deg) translateY(-3px)}}@keyframes fklr{from{transform:rotate(-155deg) translateY(-3px)}to{transform:rotate(-120deg)}}@keyframes fklb{from{transform:translateY(0)}to{transform:translateY(-8px)}}.fgans .hals{transition:transform .12s}.fgans.fpk .hals{transform:rotate(95deg)}.fgans.flatter .gb1,.fgans.flatter .gb2{transform:rotate(40deg)}.fsb.vor .na,.fsb.vor .fa{transform:rotate(-15deg)}.fgans.fsitzt .gb1,.fgans.fsitzt .gb2{opacity:0}.fgans.fsitzt .gr{animation:fsz .45s ease-in-out infinite alternate;transform-origin:44px 80px}.fgans.fstolz .hals{transform:rotate(-12deg)}@keyframes fsz{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}.fblase{width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 30% 30%,rgba(255,255,255,.55),rgba(173,216,255,.12) 45%,rgba(200,170,255,.18) 70%,rgba(255,255,255,.35));border:1px solid rgba(255,255,255,.35);box-sizing:border-box}';
const fueEinfliegenNeu = async (S, k, v, z, fertig) => {
  const b = S.b; const { fueAn, fuePause, fueHaptik, fueTakt, fueLauf, fueKruemel } = S.fx;
  const { L, T0, T1, Wd, H } = z; const W = window.innerWidth; const VH = window.innerHeight;
  const st = document.createElement('style'); st.textContent = FUE_HINZU_CSS; b.appendChild(st);
  k.style.overflow = 'hidden'; k.style.zIndex = 'auto';
  const px = (n) => `${Math.round(n)}px`;
  const fr = (s) => ({ left: px(s.x), top: px(s.y), width: px(s.w), transform: `rotate(${s.r || 0}deg)` });
  let ks = { x: L, y: T0, w: Wd, r: 0 };
  const kz = (n, d, e) => { const a = ks; ks = Object.assign({}, ks, n); return fueAn(k, [fr(a), fr(ks)], d, e || 'ease-in-out'); };
  const P = (e, x, y) => { e._x = x; e._y = y; e.style.left = px(x); e.style.top = px(y); return e; };
  const zu = (e, x, y, d, ea) => { const a = { left: px(e._x), top: px(e._y) }; e._x = x; e._y = y; return fueAn(e, [a, { left: px(x), top: px(y) }], d, ea || 'ease-in-out'); };
  const ein = (e, d) => fueAn(e, [{ opacity: 0 }, { opacity: 1 }], d || 300);
  const aus = (...e) => Promise.all(e.map((x) => fueAn(x, [{ opacity: 1 }, { opacity: 0 }], 320)));
  const baer = (x, y, g, cls) => { const e = P(fueBaerEl(b, 0, 0, g), x, y); if (cls) e.classList.add(...cls.split(' ')); return e; };
  const glanz = (x, y) => { const e = fueEl(b, x, y, 14, 14, '<div style="color:#fff3d6;font-size:14px;line-height:14px">✦</div>'); fueAn(e, [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(1.6) rotate(90deg)', opacity: 1 }, { transform: 'scale(0)', opacity: 0 }], 600).then(() => e.remove()); };
  const ziel = (d) => kz({ x: L, y: T1, w: Wd, r: 0 }, d || 450);
  const dy = T0 - T1;
  if (v === 4) {
    const jy = Math.max(8, T1 - 46); const tx = W - 26; const hx = L + Wd / 2;
    let g = ''; for (let y = jy + 12; y < VH; y += 30) g += `M${tx - 7} ${y}l14 15l-14 15`;
    let j = ''; for (let x = hx - 50; x < tx; x += 26) j += `M${x} ${jy}l13 12`;
    const kran = fueEl(b, 0, 0, W, VH, `<svg width="${W}" height="${VH}" style="display:block"><g stroke="#e0a42a" stroke-width="3" fill="none"><path d="M${tx - 7} ${VH}V${jy}M${tx + 7} ${VH}V${jy}${g}"/><path d="M${hx - 60} ${jy}H${W}M${hx - 60} ${jy + 12}H${tx}${j}"/><path d="M${tx} ${jy}V${jy - 22}L${hx} ${jy}"/></g><rect x="${tx + 9}" y="${jy}" width="14" height="22" fill="#74777f"/></svg>`);
    const gb = 40; const bw = gb * 0.8; const bx = L + Wd * 0.2; const by = T0 - gb + 4;
    const br = baer(-50, by, gb, 'lauf'); await Promise.all([ein(kran, 300), zu(br, bx, by, 620, fueRampe(0.2))]); br.classList.replace('lauf', 'ffern');
    const fb = P(fueEl(b, 0, 0, 12, 20, '<svg width="12" height="20" viewBox="0 0 12 20"><line x1="9" y1="0" x2="9" y2="8" stroke="#bbb" stroke-width="1.5"/><circle cx="9" cy="1" r="1.6" fill="#ff5449" class="led"/><rect x="1" y="7" width="10" height="13" rx="2" fill="#44474e"/><circle cx="6" cy="12" r="1.5" fill="#8e9099"/><circle cx="6" cy="16.5" r="1.5" fill="#8e9099"/></svg>'), bx + bw * 0.78, by + gb * 0.4);
    fb.querySelector('.led').animate([{ opacity: 1 }, { opacity: 0.2 }], { duration: 300, iterations: Infinity, direction: 'alternate' });
    const seil = fueEl(b, hx - 1, jy + 12, 2, 10, '<div style="width:100%;height:100%;background:#bbb"></div>');
    const hak = P(fueEl(b, 0, 0, 16, 18, '<svg width="16" height="18" viewBox="0 0 16 18"><path d="M8 0v8a5 5 0 1 1-5 5" stroke="#bbb" stroke-width="2.5" fill="none"/></svg>'), hx - 8, jy + 18);
    await Promise.all([fueAn(seil, [{ height: '10px' }, { height: px(T0 - jy - 16) }], 700), zu(hak, hx - 8, T0 - 6, 700)]);
    await fuePause(100); fueHaptik('light');
    const t = Math.min(1600, Math.max(900, dy * 2.2));
    await Promise.all([fueAn(seil, [{ height: px(T0 - jy - 16) }, { height: px(Math.max(4, T1 - jy - 16)) }], t), zu(hak, hx - 8, T1 - 6, t), kz({ y: T1 }, t), zu(br, bx, by - dy, t), zu(fb, fb._x, fb._y - dy, t)]);
    await kz({ r: 2 }, 130); await kz({ r: -2 }, 130); await kz({ r: 0 }, 130);
    fertig(); br.classList.replace('ffern', 'jubel'); aus(seil, hak, fb); await fuePause(350); await aus(kran, br);
  } else if (v === 5) {
    const cw = Math.min(200, Wd * 0.6); const cx = L + 70; const cy = T0 - 70;
    const g = 64; const bw = g * 0.8; const bx = cx - 29; const by = cy + H / 2 - g * 0.62;
    const br = baer(-60, by, g, 'lauf'); await Promise.all([kz({ x: cx, y: cy, w: cw }, 420), zu(br, bx, by, 600, fueRampe(0.2))]); br.classList.replace('lauf', 'fputz');
    const tuch = fueEl(b, cx + 2, cy + H / 2 - 7, 22, 14, '<div style="width:100%;height:100%;border-radius:4px;background:#6fd0ea"></div>');
    tuch.animate([{ transform: 'translateX(0) rotate(-6deg)' }, { transform: `translateX(${26 * bw / 80}px) rotate(6deg)` }], { duration: 360, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
    for (let i = 0; i < 5; i++) { glanz(cx + 10 + Math.random() * (cw - 20), cy - 8 + Math.random() * (H + 6)); await fuePause(180); }
    k.animate([{ boxShadow: '0 0 0 rgba(255,255,255,0)' }, { boxShadow: '0 0 18px rgba(255,248,196,.8)' }, { boxShadow: '0 0 0 rgba(255,255,255,0)' }], { duration: 600 });
    fueAn(tuch, [{ opacity: 1 }, { opacity: 0 }], 150).then(() => tuch.remove()); br.classList.replace('fputz', 'halt'); await fuePause(150); br.classList.replace('halt', 'jubel'); fueHaptik('light');
    const a = ks; ks = { x: L, y: T1, w: Wd, r: 0 };
    await fueAn(k, [fr(a), fr({ x: L + Wd * 0.15, y: T1 - 70, w: cw + 20, r: -200 }), fr({ x: L, y: T1, w: Wd, r: -360 })], 950, 'cubic-bezier(.3,.6,.4,1)');
    fertig(); await fuePause(250); await aus(br);
  } else if (v === 6) {
    const g1 = 64; const lw = g1 * 0.8; const lx = L + 16; const ly = T0 - g1 + 6;
    const g2 = 48; const uw = g2 * 0.8; const ux = L + Wd - uw - 30; const uy = T1 - g2 * 0.75;
    const ob = baer(ux, uy, g2, 'fang'); fueAn(ob, [{ transform: 'translateY(-90px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 450, 'cubic-bezier(.3,1.4,.6,1)');
    const ub = baer(-70, ly, g1, 'lauf'); await zu(ub, lx, ly, 600, fueRampe(0.2)); ub.classList.replace('lauf', 'jubel');
    const p1 = { x: lx + lw / 2, y: ly + g1 * 0.12 }; const p2 = { x: ux + uw / 2, y: uy + g2 * 0.92 };
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y); const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI;
    k.style.transformOrigin = '12px 50%';
    await kz({ x: p1.x - 12, y: p1.y - H / 2, w: 140, r: 0 }, 400);
    await kz({ w: dist + 24, r: ang }, 750, 'cubic-bezier(.4,1.3,.5,1)');
    fueHaptik('light'); await fuePause(150); ub.classList.replace('jubel', 'fang');
    await Promise.all([ziel(650), fueAn(ob, [{ transform: 'translateY(0)' }, { transform: 'translateY(-20px)' }, { transform: 'translateY(0)' }], 750)]);
    fertig(); ob.classList.replace('fang', 'jubel'); ub.classList.replace('fang', 'jubel'); await fuePause(350); await aus(ob, ub);
  } else if (v === 7) {
    const sx = W - 76; const sy = T1 - 54;
    const sch = fueEl(b, sx, sy, 64, T0 + H - sy, '<div style="width:100%;height:100%;border:2px dashed rgba(127,127,127,.5);border-radius:6px;box-sizing:border-box"></div>');
    const c0 = T0 + H - 86; const c1 = T1 + H / 2 - 42;
    const c = P(fueEl(b, 0, 0, 60, 84, ''), sx + 2, c0); c.style.cssText += ';background:#3a3a3a;border-radius:4px;overflow:hidden';
    const cb = P(fueBaerEl(c, 0, 0, 44), 8, 14);
    const tl = fueEl(c, 0, 0, 30, 84, '<div style="width:100%;height:100%;background:#8e9099;border-right:1px solid #666"></div>');
    const tr = fueEl(c, 30, 0, 30, 84, '<div style="width:100%;height:100%;background:#8e9099"></div>');
    const auf = () => Promise.all([fueAn(tl, [{ transform: 'translateX(0)' }, { transform: 'translateX(-30px)' }], 300), fueAn(tr, [{ transform: 'translateX(0)' }, { transform: 'translateX(30px)' }], 300)]);
    const zuT = () => Promise.all([fueAn(tl, [{ transform: 'translateX(-30px)' }, { transform: 'translateX(0)' }], 300), fueAn(tr, [{ transform: 'translateX(30px)' }, { transform: 'translateX(0)' }], 300)]);
    await Promise.all([ein(sch), ein(c)]); await auf(); cb.classList.add('fang');
    await kz({ x: sx + 6, y: c0 + 36, w: 52 }, 500);
    await Promise.all([zuT(), fueAn(k, [{ opacity: 1 }, { opacity: 0 }], 300)]);
    await zu(c, sx + 2, c1, Math.min(1400, Math.max(800, dy * 2)));
    await auf(); cb.classList.replace('fang', 'jubel');
    ks = { x: sx + 6, y: c1 + 36, w: 52, r: 0 };
    await Promise.all([fueAn(k, [{ opacity: 0 }, { opacity: 1 }], 200), ziel(520)]);
    fertig(); fueHaptik('light'); await fuePause(250); await aus(sch, c);
  } else if (v === 8) {
    const g = 60; const bw = g * 0.8; const bx = W / 2 - bw / 2; const by = T0 - g + 4;
    const br = baer(bx, by, g, 'fpuste');
    const cy0 = by - 52;
    await Promise.all([fueAn(br, [{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 350, 'cubic-bezier(.3,1.4,.6,1)'), kz({ x: W / 2 - 50, y: cy0, w: 100 }, 420)]);
    const m = cy0 + H / 2;
    const bl = P(fueEl(b, 0, 0, 0, 0, '<div class="fblase"></div>'), W / 2, m);
    await fueAn(bl, [{ left: px(W / 2), top: px(m), width: '0px', height: '0px' }, { left: px(W / 2 - 60), top: px(m - 60), width: '120px', height: '120px' }], 800, 'cubic-bezier(.3,1.2,.6,1)');
    br.classList.replace('fpuste', 'jubel');
    const yE = T1 - 10; const d = cy0 - yE; const ox = [0, -30, 20, -20, 0];
    const kb = ox.map((o, i) => fr({ x: W / 2 - 50 + o, y: cy0 - d * i / 4, w: 100, r: 0 }));
    const bb = ox.map((o, i) => ({ left: px(W / 2 - 60 + o), top: px(m - 60 - d * i / 4), width: '120px', height: '120px' }));
    const t = Math.min(1800, Math.max(1000, d * 2.6));
    await Promise.all([fueAn(k, kb, t, 'ease-in-out'), fueAn(bl, bb, t, 'ease-in-out')]);
    ks = { x: W / 2 - 50, y: yE, w: 100, r: 0 };
    await fueAn(bl, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.4)', opacity: 0 }], 180);
    for (let i = 0; i < 6; i++) { const e = fueEl(b, W / 2 + Math.cos(i) * 50, yE + H / 2 + Math.sin(i) * 50, 6, 6, '<div style="width:100%;height:100%;border-radius:50%;background:rgba(200,230,255,.8)"></div>'); fueAn(e, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(20px)' }], 500).then(() => e.remove()); }
    await ziel(380); fertig(); fueHaptik('light'); await fuePause(200); await aus(br);
  } else if (v === 9) {
    const rx = W / 2 - 22; const ry = T0 + H / 2 - 96;
    const r = P(fueEl(b, 0, 0, 44, 96, '<svg width="44" height="96" viewBox="0 0 44 96"><path d="M22 2C34 14 36 34 34 70H10C8 34 10 14 22 2Z" fill="#f0f0f7" stroke="#c4c6d0"/><path d="M22 2C28 8 31 14 32 20H12C13 14 16 8 22 2Z" fill="#ff5449"/><circle cx="22" cy="38" r="7" fill="#6aa5f0" stroke="#a8abb4" stroke-width="2"/><path d="M10 54L0 74L10 70Z M34 54L44 74L34 70Z" fill="#ff5449"/><rect x="15" y="70" width="14" height="6" fill="#8e9099"/></svg>'), rx, VH + 10);
    const cy = ry - H + 4; await Promise.all([zu(r, rx, ry, 600, 'cubic-bezier(.2,.8,.3,1)'), kz({ x: W / 2 - 50, y: cy, w: 100 }, 520)]);
    const zx = L + 12; const zy = T0 - 22;
    const kiste = fueEl(b, zx, zy, 30, 22, '<div style="width:100%;height:100%;background:#c4252a;border-radius:3px"></div>');
    const griff = fueEl(b, zx + 4, zy - 26, 22, 26, '<svg width="22" height="26" viewBox="0 0 22 26"><rect x="0" y="0" width="22" height="6" rx="3" fill="#8e9099"/><rect x="8" y="4" width="6" height="22" fill="#8e9099"/></svg>');
    const g = 56; const br = baer(-60, T0 - g + 4, g, 'lauf'); await zu(br, zx + 22, T0 - g + 4, 520, fueRampe(0.2)); br.classList.replace('lauf', 'fdruck');
    for (const n of ['3', '2', '1']) {
      const e = fueEl(b, W / 2 + 40, ry + 10, 50, 50, `<div style="font-size:40px;font-weight:700;color:var(--primary-text-color,#fff);text-shadow:0 2px 6px rgba(0,0,0,.5)">${n}</div>`);
      await fueAn(e, [{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.3 }, { transform: 'scale(.8)', opacity: 0 }], 350); e.remove();
    }
    await Promise.all([fueAn(griff, [{ transform: 'translateY(0)' }, { transform: 'translateY(14px)' }], 150), fueAn(br, [{ transform: 'translateY(0)' }, { transform: 'translateY(8px)' }], 150)]);
    fueHaptik('medium');
    const fl = P(fueEl(b, 0, 0, 24, 34, '<svg width="24" height="34" viewBox="0 0 24 34"><path d="M2 0Q12 40 22 0Z" fill="#f08a4b"/><path d="M7 0Q12 24 17 0Z" fill="#f5c542"/></svg>'), rx + 10, ry + 76);
    fl.firstChild.animate([{ transform: 'scaleY(.7)' }, { transform: 'scaleY(1.25)' }], { duration: 80, iterations: Infinity, direction: 'alternate' });
    const puff = () => { const e = fueEl(b, rx + 10 + Math.random() * 12, fl._y + 24, 18, 18, '<div style="width:100%;height:100%;border-radius:50%;background:#8e9099"></div>'); fueAn(e, [{ opacity: 0.7, transform: 'scale(.6)' }, { opacity: 0, transform: 'scale(2.6)' }], 1000).then(() => e.remove()); };
    for (let i = 0; i < 3; i++) { puff(); r.animate([{ transform: 'translateX(-1.5px)' }, { transform: 'translateX(1.5px)' }], { duration: 60, iterations: 2 }); await fuePause(110); }
    br.classList.replace('fdruck', 'jubel');
    const iv = fueTakt(() => { fl._y = parseFloat(getComputedStyle(fl).top); puff(); }, 70);
    const d = cy - T1;
    try {
      await Promise.all([zu(r, rx, ry - d, 650, 'cubic-bezier(.6,0,.9,.6)'), zu(fl, rx + 10, ry + 76 - d, 650, 'cubic-bezier(.6,0,.9,.6)'), kz({ y: T1 }, 650, 'cubic-bezier(.6,0,.9,.6)')]);
      await Promise.all([ziel(450), zu(r, rx + 40, -220, 550, 'ease-in'), zu(fl, rx + 50, -144, 550, 'ease-in')]);
    } finally { clearInterval(iv); }
    fertig(); for (let i = 0; i < 4; i++) glanz(L + Wd * (0.15 + i * 0.22), T1 - 6);
    await fuePause(300); await aus(br, kiste, griff);
  } else if (v === 10) {
    const lx = W - 74; const ly = T1 - 24; const lh = T0 + H - ly;
    let s = ''; for (let y = 14; y < lh; y += 30) s += `<path d="M6 ${y}H50"/>`;
    const lei = fueEl(b, lx, ly, 56, lh, `<svg width="56" height="${lh}" style="display:block"><g stroke="#a0602e" stroke-width="5"><path d="M6 0V${lh}M50 0V${lh}"/>${s}</g></svg>`);
    await ein(lei);
    const g = 64; const bw = g * 0.8; const bx = lx + 28 - bw / 2; const y0 = T0 + H - g; const y1 = T1 - g * 0.4;
    const br = P(fueEl(b, 0, 0, bw, g, FUE_BAER_RUECKEN_SVG), bx, y0); br.className = 'frue';
    const rx = bx + bw * 0.34; const rw = bw * 0.33;
    await Promise.all([ein(br), kz({ x: rx, y: y0 + g * 0.54, w: rw }, 500)]);
    await fueAn(k, [{ opacity: 1 }, { opacity: 0 }], 150);
    br.classList.add('kl');
    await zu(br, bx, y1, Math.min(1700, Math.max(900, (y0 - y1) * 2.8)), fueRampe(0.12));
    br.classList.remove('kl'); br.classList.add('leer');
    ks = { x: rx, y: y1 + g * 0.54, w: rw, r: 0 };
    await Promise.all([fueAn(k, [{ opacity: 0 }, { opacity: 1 }], 150), ziel(480)]);
    fertig(); fueHaptik('light'); await fuePause(250); await aus(br, lei);
  } else if (v === 11) {
    const tx = W / 2 - 70; const ty = T0 - 30;
    const tr = fueEl(b, tx, ty, 140, 40, '<svg width="140" height="40" viewBox="0 0 140 40"><path d="M14 18L4 40M126 18L136 40M40 22L36 40M100 22L104 40" stroke="#74777f" stroke-width="4"/><ellipse cx="70" cy="16" rx="66" ry="10" fill="#3a6fb8"/><ellipse cx="70" cy="14" rx="56" ry="6" fill="#2d5da1"/></svg>');
    tr.style.transformOrigin = '50% 40%';
    const g = 60; const bw = g * 0.8; const bx = W / 2 - bw / 2; const by = ty - g + 18;
    const br = baer(bx, by, g, 'jubel'); await Promise.all([ein(tr), fueAn(br, [{ transform: 'translateY(-40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 380, 'cubic-bezier(.3,1.4,.6,1)')]);
    const c0 = by - H + 6; await kz({ x: W / 2 - 50, y: c0, w: 100 }, 400);
    const hF = c0 - T1;
    for (const h of [90, hF]) {
      const t1 = 300 + Math.min(h, 400) * 1.4;
      await Promise.all([fueAn(br, [{ transform: 'translateY(0)' }, { transform: `translateY(${-h}px)` }], t1, 'cubic-bezier(.2,.7,.4,1)'), kz({ y: c0 - h }, t1, 'cubic-bezier(.2,.7,.4,1)')]);
      if (h !== hF) {
        const t2 = 300 + h * 1.2;
        await Promise.all([fueAn(br, [{ transform: `translateY(${-h}px)` }, { transform: 'translateY(0)' }], t2, 'cubic-bezier(.6,0,.8,.3)'), kz({ y: c0 }, t2, 'cubic-bezier(.6,0,.8,.3)')]);
        tr.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.6)' }, { transform: 'scaleY(1)' }], { duration: 200 });
      }
    }
    await Promise.all([ziel(400), fueAn(br, [{ transform: `translateY(${-hF}px)` }, { transform: 'translateY(0)' }], 300 + Math.min(hF, 500) * 1.2, 'cubic-bezier(.6,0,.8,.3)')]);
    fertig(); fueHaptik('light');
    tr.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(.5)' }, { transform: 'scaleY(1)' }], { duration: 250 });
    await fuePause(250); await aus(br, tr);
  } else if (v === 12) {
    const g = 56; const bw = g * 0.8; const bx = L + Wd - bw - 6; const by = T0 - g + 4;
    const br = baer(W + 10, by, g, 'lauf'); await zu(br, bx, by, 600, fueRampe(0.2)); br.classList.replace('lauf', 'fstreu');
    const kk = [];
    for (let i = 0; i < 6; i++) {
      const x = L + 24 + i * (Wd - 90) / 5 + Math.random() * 8; const y = T0 + H * 0.45 + Math.random() * H * 0.3;
      const e = P(fueEl(b, 0, 0, 5, 4, '<div style="width:100%;height:100%;border-radius:50%;background:#e0a15a"></div>'), x, y);
      fueAn(e, [{ left: px(bx + bw * 0.25), top: px(by + g * 0.6) }, { left: px((bx + x) / 2), top: px(T0 - 30), offset: 0.5 }, { left: px(x), top: px(y) }], 500, 'ease-out');
      kk.push(e); await fuePause(85);
    }
    br.classList.replace('fstreu', 'jubel'); await fuePause(150);
    const G = 58; const gy = T0 + H - G * 0.93;
    const gans = (x, y, links) => { const e = P(fueEl(b, 0, 0, G, G, FUE_GANS_SVG + FUE_GANS_FLUEGEL_SVG.replace('<svg', '<svg style="position:absolute;inset:0;display:block;width:100%;height:100%"')), x, y); e.classList.add('fgans', 'flatter'); if (links) e.classList.add('links'); return e; };
    const g1 = gans(-70, gy - 140, false); const g2 = gans(W + 10, gy - 140, true);
    await Promise.all([zu(g1, L + 6, gy, 750, 'ease-out'), zu(g2, L + Wd - G - 6, gy, 750, 'ease-out')]); fueHaptik('light');
    aus(br);
    const t = Math.min(1600, Math.max(900, dy * 2.2));
    await Promise.all([zu(g1, g1._x, g1._y - dy, t), zu(g2, g2._x, g2._y - dy, t), kz({ y: T1 }, t), ...kk.map((e) => zu(e, e._x, e._y - dy, t))]);
    fertig();
    g1.classList.remove('flatter'); g2.classList.remove('flatter');
    const so = kk.slice().sort((a, c) => a._x - c._x); const a = so[0]; const c = so[so.length - 1];
    await Promise.all([zu(g1, a._x - G * 1.06, g1._y, 220), zu(g2, c._x + G * 0.06, g2._y, 220)]);
    g1.classList.add('fpk'); g2.classList.add('fpk'); await fuePause(130);
    a.remove(); c.remove(); g1.classList.remove('fpk'); g2.classList.remove('fpk'); aus(...so.slice(1, -1)); await fuePause(80);
    g1.classList.add('flatter'); g2.classList.add('flatter');
    await Promise.all([zu(g1, -90, g1._y - 100, 650, 'ease-in'), zu(g2, W + 30, g2._y - 100, 650, 'ease-in')]);
  } else if (v >= 13) {
    ks = { x: L, y: T1, w: Wd, r: 0 }; k.style.left = px(L); k.style.top = px(T1); k.style.opacity = '0';
    const g = Math.max(48, Math.min(64, H * 1.25)); const bw = g * 0.8;
    const leuchten = () => k.animate([{ boxShadow: '0 0 0 rgba(255,255,255,0)' }, { boxShadow: '0 0 16px rgba(255,248,196,.7)' }, { boxShadow: '0 0 0 rgba(255,255,255,0)' }], { duration: 500 });
    const wachsen = (ox) => { k.style.transformOrigin = `${ox} 100%`; return fueAn(k, [{ opacity: 0, transform: 'scale(.06,.15)' }, { opacity: 1, transform: 'scale(1.03)', offset: 0.75 }, { opacity: 1, transform: 'scale(1)' }], 650, 'ease-out'); };
    if (v === 13) {
      k.style.opacity = '1'; k.style.clipPath = `inset(0 ${px(Wd)} 0 0)`;
      const sb = fueSeitBaer(b, 0, T1 + H - g, g); sb.classList.add('trag');
      const ro = fueEl(b, 0, T1 + 2, 12, H - 4, '<div style="width:100%;height:100%;border-radius:4px;background:var(--primary-color,#4f8fe0);box-shadow:inset 0 0 0 2px rgba(255,255,255,.35)"></div>');
      const x0 = L - g; const x1 = L + Wd - g * 0.3; const vor = g * 0.85;
      const t = Math.min(2000, Math.max(1200, (x1 - x0) * 5));
      const t1 = Math.min(1, Math.max(0, (L + Wd - (x0 + vor)) / (x1 - x0)));
      fueAn(ro, [{ transform: `translateX(${x0 + vor}px)` }, { transform: `translateX(${x1 + vor}px)` }], t, 'linear');
      fueAn(k, [{ clipPath: `inset(0 ${px(Wd)} 0 0)` }, { clipPath: 'inset(0 0px 0 0)', offset: t1 }, { clipPath: 'inset(0 0px 0 0)' }], t, 'linear');
      sb.classList.add('geht', 'renn');
      await fueAn(sb, [{ transform: `translateX(${x0}px)` }, { transform: `translateX(${x1}px)` }], t, 'linear');
      sb.classList.remove('geht', 'renn'); leuchten(); fertig(); fueHaptik('light'); await aus(sb, ro);
    } else if (v === 14) {
      k.style.opacity = '1';
      const y0 = -H - 90; const n = 6; const t = Math.min(2800, Math.max(1400, (T1 - y0) * 3));
      const sch = fueEl(b, 0, 0, 140, 72, '<svg width="140" height="72" viewBox="0 0 140 72"><path d="M4 30Q70 -20 136 30Q120 22 104 30Q87 22 70 30Q53 22 36 30Q20 22 4 30Z" fill="#ff6f61"/><path d="M36 30Q53 22 70 30Q70 -10 36 30Z M104 30Q87 22 70 30Q70 -10 104 30Z" fill="#f1f0f4" opacity=".85"/><path d="M6 30L40 72M36 30L58 72M104 30L82 72M134 30L100 72" stroke="#c4c6d0" stroke-width="1"/></svg>');
      sch.style.transformOrigin = '50% 100%';
      const kf = []; const sf = [];
      for (let i = 0; i <= n; i++) {
        const y = y0 + (T1 - y0) * i / n; const dx = i === n ? 0 : Math.sin(i * 1.3) * 16; const r = i === n ? 0 : Math.sin(i * 1.3) * 4;
        kf.push(fr({ x: L + dx, y, w: Wd, r })); sf.push({ left: px(L + dx + Wd / 2 - 70), top: px(y - 70), transform: `rotate(${r}deg)` });
      }
      await Promise.all([fueAn(k, kf, t, 'ease-out'), fueAn(sch, sf, t, 'ease-out')]);
      fueAn(sch, [{ transform: 'scaleY(1)', opacity: 1 }, { transform: 'scaleY(.2) translateY(40px)', opacity: 0 }], 400);
      fertig(); fueHaptik('light');
      const br = baer(L + Wd - bw - 14, T1 - g * 0.55, g, 'jubel');
      await fueAn(br, [{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 300, 'cubic-bezier(.3,1.4,.6,1)');
      await fuePause(500); await aus(br, sch);
    } else if (v === 15) {
      const bx = L + Wd / 2 - 28; const by = T1 + H - 50;
      const box = fueEl(b, bx, by + 10, 56, 40, '<svg width="56" height="40" viewBox="0 0 56 40"><rect x="2" y="0" width="52" height="40" rx="3" fill="#ff5449"/><rect x="24" y="0" width="8" height="40" fill="#f5c542"/></svg>');
      const lid = fueEl(b, bx - 3, by - 20, 62, 34, '<svg width="62" height="34" viewBox="0 0 62 34"><path d="M31 22C21 6 13 14 25 22M31 22C41 6 49 14 37 22" stroke="#f5c542" stroke-width="3.5" fill="none"/><rect x="0" y="20" width="62" height="14" rx="3" fill="#d0342c"/><rect x="27" y="20" width="8" height="14" fill="#f5c542"/></svg>');
      await Promise.all([box, lid].map((e) => fueAn(e, [{ transform: 'translateY(-100px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: 0.7 }, { transform: 'translateY(-8px)', offset: 0.85 }, { transform: 'translateY(0)', opacity: 1 }], 600, 'ease-in')));
      const sb = fueSeitBaer(b, 0, T1 + H - g, g); await fueLauf(sb, Math.min(L - g, -g - 4), bx - g * 0.68, g, 4); sb.classList.remove('geht', 'renn');
      sb.style.transform = `translateX(${bx - g * 0.68}px)`; sb.classList.add('vor'); await fuePause(150);
      sb.classList.replace('vor', 'zieht');
      const band = fueEl(b, bx + 20, by - 6, 40, 4, '<div style="width:100%;height:100%;background:#f5c542;border-radius:2px"></div>');
      await Promise.all([fueAn(sb, [{ transform: `translateX(${bx - g * 0.68}px)` }, { transform: `translateX(${bx - g * 1.05}px)` }], 300), fueAn(band, [{ transform: 'translateX(0)' }, { transform: `translateX(${-20 - g * 0.25}px)` }], 300)]);
      band.remove(); fueHaptik('light');
      fueAn(lid, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(50px,-80px) rotate(60deg)', opacity: 0 }], 600, 'ease-out'); await fuePause(220);
      for (const c of ['#f5c542', '#6aa5f0', '#7ccf8a', '#ff6f61']) fueKruemel(b, bx + 28, by + 10, c, 6, () => (Math.random() - 0.5) * 120, () => -30 - Math.random() * 60);
      k.style.transformOrigin = '50% 50%';
      await Promise.all([fueAn(k, [{ opacity: 0, transform: 'scale(.12,.5) translateY(-10px)' }, { opacity: 1, transform: 'scale(1.03)', offset: 0.75 }, { opacity: 1, transform: 'scale(1)' }], 550, 'ease-out'), fueAn(box, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.4)', opacity: 0 }], 350)]);
      fertig(); sb.classList.replace('zieht', 'hoch'); await fuePause(400); await aus(sb);
    } else if (v === 16) {
      k.style.transformOrigin = '100% 50%';
      ks = { x: L, y: T1 - 8, w: Wd, r: -7 }; k.style.top = px(T1 - 8); k.style.transform = 'rotate(-7deg)';
      await fueAn(k, [{ opacity: 0 }, { opacity: 1 }], 200);
      const br = baer(L - 4, T1 + H - g, g, '');
      const ha = fueEl(br, bw * 0.62, -g * 0.12, 22, g * 0.55, '<svg width="22" height="100%" viewBox="0 0 22 34" preserveAspectRatio="xMidYMax meet"><rect x="9" y="8" width="4" height="26" rx="2" fill="#a0602e"/><rect x="0" y="0" width="22" height="10" rx="2" fill="#8e9099"/></svg>');
      ha.style.transformOrigin = '50% 100%';
      await fueAn(br, [{ transform: 'translateX(-40px)', opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }], 350);
      for (const s of [{ y: T1 - 3, r: -3 }, { y: T1, r: 0 }]) {
        await fueAn(ha, [{ transform: 'rotate(0)' }, { transform: 'rotate(-70deg)' }], 220);
        await fueAn(ha, [{ transform: 'rotate(-70deg)' }, { transform: 'rotate(35deg)' }], 110, 'ease-in');
        fueHaptik('medium'); glanz(L + 4, T1 - 4); glanz(L + 18, T1 + H - 10);
        await kz(s, 140, 'ease-out');
        await fueAn(ha, [{ transform: 'rotate(35deg)' }, { transform: 'rotate(0)' }], 150);
      }
      fueEl(b, L + 6, T1 + H / 2 - 3, 6, 6, '<div style="width:100%;height:100%;border-radius:50%;background:#8e9099"></div>');
      fertig(); await fuePause(350); await aus(br);
    } else if (v === 17) {
      k.style.opacity = '1';
      const stoff = 'background:repeating-linear-gradient(90deg,#93000a 0 10px,#c4252a 10px 20px)';
      const v1 = fueEl(b, L - 4, T1 - 8, Wd / 2 + 6, H + 16, `<div style="width:100%;height:100%;${stoff};border-radius:6px 0 0 6px"></div>`);
      const v2 = fueEl(b, L + Wd / 2 - 2, T1 - 8, Wd / 2 + 6, H + 16, `<div style="width:100%;height:100%;${stoff};border-radius:0 6px 6px 0"></div>`);
      const st2 = fueEl(b, L - 8, T1 - 14, Wd + 16, 8, '<div style="width:100%;height:100%;background:#f0b429;border-radius:4px"></div>');
      v1.style.transformOrigin = '0 50%'; v2.style.transformOrigin = '100% 50%';
      await Promise.all([v1, v2, st2].map((e) => ein(e)));
      const sb = fueSeitBaer(b, 0, T1 + H - g, g, true); await fueLauf(sb, L + Wd + 10, L + Wd - g * 0.55, g); sb.classList.remove('geht');
      sb.style.transform = `translateX(${L + Wd - g * 0.55}px)`; sb.classList.add('hoch');
      const sch = fueEl(b, L + Wd - g * 0.35, T1 - 12, 3, 40, '<div style="width:100%;height:100%;background:#f0b429"></div>');
      await fuePause(180);
      await Promise.all([fueAn(sch, [{ transform: 'translateY(0)' }, { transform: 'translateY(14px)' }], 250), fueAn(sb, [{ transform: `translateX(${L + Wd - g * 0.55}px) translateY(0)` }, { transform: `translateX(${L + Wd - g * 0.55}px) translateY(6px)` }], 250)]);
      fueHaptik('light');
      await Promise.all([v1, v2].map((e) => fueAn(e, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(.08)' }], 900, 'cubic-bezier(.5,0,.3,1)')));
      for (let i = 0; i < 5; i++) glanz(L + Wd * (0.12 + i * 0.18), T1 - 10 + Math.random() * (H + 10));
      fertig(); await fuePause(250); await aus(v1, v2, st2, sch, sb);
    } else if (v === 18) {
      const ys = T1 + H; const bx = L + Wd / 2 - g * 1.25; const pawX = bx + g * 0.79; const pawY = T1 + H - g + g * 0.45;
      const kx = pawX - 3; const ky = pawY - 12;
      const sb = fueSeitBaer(b, 0, T1 + H - g, g); await fueLauf(sb, Math.min(L - g, -g - 4), bx, g, 4); sb.classList.remove('geht', 'renn');
      sb.style.transform = `translateX(${bx}px)`; sb.classList.add('vor');
      const kan = fueEl(b, kx, ky, 36, 26, '<svg width="36" height="26" viewBox="0 0 36 26" style="overflow:visible"><path d="M0 12Q-4 18 2 20" stroke="#4f8fe0" stroke-width="2.5" fill="none"/><rect x="2" y="8" width="20" height="16" rx="3" fill="#6aa5f0"/><path d="M22 14L34 4" stroke="#6aa5f0" stroke-width="4"/><rect x="31" y="1" width="6" height="5" rx="1" fill="#4f8fe0" transform="rotate(-40 34 4)"/></svg>');
      kan.style.transformOrigin = '10% 70%'; await ein(kan, 150);
      const ox = kx + 3.6; const oy = ky + 18.2; const tx = 34 - 3.6; const ty = 4 - 18.2; const a = 35 * Math.PI / 180;
      const sx = ox + tx * Math.cos(a) - ty * Math.sin(a); const sy = oy + tx * Math.sin(a) + ty * Math.cos(a);
      const sp = fueEl(b, sx - 6, ys - 4, 14, 4, '<div style="width:100%;height:100%;background:#7b4218;border-radius:6px"></div>'); ein(sp, 200);
      await fueAn(kan, [{ transform: 'rotate(0)' }, { transform: 'rotate(35deg)' }], 300);
      for (let i = 0; i < 6; i++) { const d = fueEl(b, sx - 1, sy, 3, 6, '<div style="width:100%;height:100%;background:#a6c8ff;border-radius:2px"></div>'); fueAn(d, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${(Math.random() - 0.5) * 6}px,${ys - sy - 4}px)`, opacity: 0.2 }], 420, 'ease-in').then(() => d.remove()); await fuePause(70); }
      fueAn(kan, [{ transform: 'rotate(35deg)' }, { transform: 'rotate(0)' }], 300);
      const stg = fueEl(b, sx - 1, ys - 2, 4, 0, '<div style="width:100%;height:100%;background:#7ccf8a;border-radius:2px"></div>');
      await fueAn(stg, [{ height: '0px', top: px(ys - 2) }, { height: '30px', top: px(ys - 32) }], 400, 'ease-out');
      const bl = fueEl(b, sx - 13, ys - 40, 28, 14, '<svg width="28" height="14" viewBox="0 0 28 14"><path d="M14 12Q4 14 0 2Q10 0 14 12Z M14 12Q24 14 28 2Q18 0 14 12Z" fill="#7ccf8a"/></svg>');
      bl.style.transformOrigin = '50% 100%';
      await fueAn(bl, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], 300, 'cubic-bezier(.3,1.6,.5,1)');
      await fuePause(120);
      await Promise.all([wachsen(`${((sx + 1 - L) / Wd * 100).toFixed(1)}%`), aus(stg, bl, sp, kan)]);
      fertig(); fueHaptik('light'); sb.classList.replace('vor', 'trag'); await fuePause(300); await aus(sb);
    } else if (v === 19) {
      const ex = L + Wd / 2 - 20; const ey = T1 + H - 46; const G = Math.max(60, Math.min(72, H * 1.5));
      const ei = fueEl(b, ex, ey, 40, 46, '<svg width="40" height="46" viewBox="0 0 40 46" style="overflow:visible"><path d="M2 26Q2 46 20 46Q38 46 38 26L32 22L26 28L20 22L14 28L8 22Z" fill="#fff3d6" stroke="#ffdbc9"/><g class="o"><path d="M2 26Q4 0 20 0Q36 0 38 26L32 22L26 28L20 22L14 28L8 22Z" fill="#fff8e6" stroke="#ffdbc9"/><circle cx="14" cy="12" r="2.5" fill="#ffdbc9"/><circle cx="26" cy="16" r="2" fill="#ffdbc9"/></g></svg>');
      ei.style.transformOrigin = '50% 100%';
      await fueAn(ei, [{ transform: 'translateY(-60px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 450, 'cubic-bezier(.3,1.4,.6,1)');
      const gx = ex + 20 - G * 0.44; const gy = ey + 46 - G * 0.78;
      const gn = P(fueEl(b, 0, 0, G, G, FUE_GANS_SVG + FUE_GANS_FLUEGEL_SVG.replace('<svg', '<svg style="position:absolute;inset:0;display:block;width:100%;height:100%"')), -90, gy - 80); gn.classList.add('fgans', 'flatter');
      await zu(gn, gx, gy - 12, 700, 'ease-out');
      gn.classList.remove('flatter'); gn.classList.add('fsitzt'); await zu(gn, gx, gy, 200);
      for (let i = 0; i < 1; i++) { const h = fueEl(b, gx + G * 0.7, gy + 4, 10, 10, '<svg width="10" height="10" viewBox="0 0 10 10"><path d="M5 9L1 5A2.2 2.2 0 1 1 5 2A2.2 2.2 0 1 1 9 5Z" fill="#ff6f61"/></svg>'); fueAn(h, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translate(6px,-26px)', opacity: 0 }], 900).then(() => h.remove()); await fuePause(300); }
      gn.classList.remove('fsitzt');
      await fueAn(gn, [{ left: px(gx), top: px(gy) }, { left: px(gx - 70), top: px(gy - 16), offset: 0.5 }, { left: px(gx - 110), top: px(gy + 8) }], 450, 'ease-out');
      gn._x = gx - 110; gn._y = gy + 8; gn.classList.add('fstolz');
      await fueAn(ei, [{ transform: 'rotate(-9deg)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(0)' }], 360);
      const o = ei.querySelector('.o'); o.style.transformBox = 'fill-box'; o.style.transformOrigin = '50% 100%'; fueHaptik('light');
      fueAn(o, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(14px,-44px) rotate(70deg)', opacity: 0 }], 500, 'ease-out'); await fuePause(180);
      await Promise.all([wachsen('50%'), fueAn(ei, [{ opacity: 1 }, { opacity: 0 }], 400)]);
      fertig(); gn.classList.remove('fstolz'); gn.classList.add('flatter'); await zu(gn, -110, gy - 90, 650, 'ease-in');
    } else if (v === 20) {
      const pw = 84; const ph = H + 34; const dx = L - 4; const dy2 = T1 + H / 2 - ph / 2 - 6;
      const dr = fueEl(b, dx, dy2, pw, ph, `<svg width="${pw}" height="${ph}" viewBox="0 0 84 ${ph}"><rect x="12" y="0" width="52" height="14" rx="2" fill="#f0f0f7" transform="rotate(-12 38 14)"/><rect x="0" y="12" width="84" height="${ph - 24}" rx="8" fill="#dfe2eb"/><rect x="0" y="12" width="84" height="12" rx="6" fill="#c4c6d0"/><rect x="70" y="${ph / 2 + 6 - H / 2 - 4}" width="10" height="${H + 8}" rx="2" fill="#44474e"/><circle cx="14" cy="30" r="3.5" fill="#7ccf8a" class="led"/><rect x="10" y="40" width="26" height="8" rx="2" fill="#a8abb4"/><rect x="4" y="${ph - 12}" width="76" height="8" rx="3" fill="#a8abb4"/></svg>`);
      await fueAn(dr, [{ transform: 'translateY(-40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 400, 'cubic-bezier(.3,1.4,.6,1)');
      const br = baer(dx + 8, dy2 - g * 0.8 + 18, g * 0.8, 'tipp');
      await fueAn(br, [{ transform: 'translateY(20px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 300);
      dr.animate([{ transform: 'translateX(-1px)' }, { transform: 'translateX(1px)' }], { duration: 60, iterations: 18 });
      dr.querySelector('.led').animate([{ opacity: 1 }, { opacity: 0.2 }], { duration: 150, iterations: 10, direction: 'alternate' });
      const sx = dx + pw - 10;
      k.style.opacity = '1';
      await fueAn(k, [{ transform: `translateX(${sx - L - Wd}px)`, clipPath: `inset(0 0 0 ${px(Wd)})` }, { transform: 'translateX(0)', clipPath: `inset(0 0 0 ${px(sx - L)})` }], 1200, 'linear');
      br.classList.replace('tipp', 'jubel'); fueHaptik('light');
      await fueAn(dr, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-30px)', opacity: 0 }], 400, 'ease-in');
      await fueAn(k, [{ transform: 'translateX(0)', clipPath: `inset(0 0 0 ${px(sx - L)})` }, { transform: 'translateX(0)', clipPath: 'inset(0 0 0 0px)' }], 250);
      leuchten(); fertig(); await fuePause(250); await aus(br);
    } else {
      const teile = [[0, 0.34], [0.34, 0.67], [0.67, 1]]; const sp = [[-120, -60, -25], [0, -110, 15], [120, -70, 30]];
      const pz = teile.map(([a, e]) => {
        const t = fueEl(b, L, T1, Wd, H, ''); const c = k.cloneNode(true);
        c.style.left = '0px'; c.style.top = '0px'; c.style.opacity = '1'; c.style.transform = 'none'; c.style.clipPath = 'none'; t.appendChild(c);
        t.style.clipPath = `inset(0 ${px((1 - e) * Wd)} 0 ${px(a * Wd)})`; return t;
      });
      await Promise.all(pz.map((t, i) => fueAn(t, [{ transform: `translate(${sp[i][0]}px,${sp[i][1]}px) rotate(${sp[i][2]}deg)`, opacity: 0 }, { transform: `translate(${sp[i][0]}px,${sp[i][1]}px) rotate(${sp[i][2]}deg)`, opacity: 1 }], 300)));
      const sb = fueSeitBaer(b, 0, T1 + H - g, g); await fueLauf(sb, Math.min(L - g, -g - 4), L - g * 0.3, g, 2); sb.classList.remove('geht', 'renn');
      sb.style.transform = `translateX(${L - g * 0.3}px)`; sb.classList.add('schiebt');
      for (let i = 0; i < 3; i++) {
        await fueAn(pz[i], [{ transform: `translate(${sp[i][0]}px,${sp[i][1]}px) rotate(${sp[i][2]}deg)`, opacity: 1 }, { transform: 'translate(0,0) rotate(0)', opacity: 1 }], 400, 'cubic-bezier(.3,1.3,.5,1)');
        fueHaptik('light'); glanz(L + Wd * teile[i][1] - 8, T1 + H / 2 - 7); await fuePause(80);
      }
      k.style.opacity = '1'; pz.forEach((t) => t.remove()); leuchten();
      fertig(); sb.classList.replace('schiebt', 'hoch'); await fuePause(300); await aus(sb);
    }
  }
};
const fueFlugStart = (quelle, text, v) => { const r = quelle.getBoundingClientRect(); return { r, text, v, phase: 'warten', t: Date.now() }; };
const fueEinfliegen = (wurzel, f, z, landen) => {
  const S = fueSzene(wurzel, { baer: !!f.v }); const b = S.b; const s = f.r; const { fueAn, fuePause } = S.fx;
  return Promise.race([S.vorbei, (async () => {
  const L = z.left - b._o.x; const T0 = s.top + s.height / 2 - z.height / 2 - b._o.y; const T1 = z.top - b._o.y; const dy = T1 - T0;
  const k = document.createElement('div');
  k.style.cssText = `position:absolute;left:${L}px;top:${T0}px;width:${z.width}px;height:${z.height}px;box-sizing:border-box;display:flex;align-items:center;gap:12px;padding:0 12px;border-radius:13px;border:1px solid var(--primary-color);background:var(--secondary-background-color,var(--card-background-color));color:var(--primary-text-color);font-size:15px;box-shadow:0 6px 18px rgba(0,0,0,.3);z-index:2`;
  k.innerHTML = '<span style="width:22px;height:22px;border-radius:50%;border:2px solid var(--secondary-text-color);flex:none;box-sizing:border-box"></span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></span>';
  k.lastChild.textContent = f.text;
  let gelandet = false;
  const fertig = () => { if (gelandet) return; gelandet = true; landen(); k.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }); };
  if (f.v >= 4 && fueRuhig()) f.v = 1 + (f.v % 3);
  else if (f.v >= 4 && f.v <= 12 && dy > -140) f.v = 13 + Math.floor(Math.random() * 9);
  const notbremse = setTimeout(() => { fertig(); S.ende(); }, f.v >= 4 ? 16000 : 6000);
  S.beiAbbruch.push(() => { clearTimeout(notbremse); fertig(); });
  const hoch = dy < 0 ? -1 : 1;
  try {
    if (f.v >= 4) {
      b.appendChild(k);
      await fueEinfliegenNeu(S, k, f.v, { L, T0, T1, Wd: z.width, H: z.height }, fertig);
    } else if (!f.v) {
      b.appendChild(k);
      await fueAn(k, [{ transform: 'translateY(0) scale(1)' }, { transform: `translateY(${dy * 0.55}px) scale(1.04)`, offset: 0.6 }, { transform: `translateY(${dy}px) scale(1)` }], 480, 'cubic-bezier(.2,.8,.2,1)');
      fertig(); await fuePause(200);
    } else if (f.v === 1) {
      const g = 60; b.appendChild(k);
      const by = hoch < 0 ? T0 + z.height - g * 0.35 : T0 - g * 0.65;
      const br = fueBaerEl(b, L + 24, by, g); br.classList.add('lauf');
      await fueAn(br, [{ transform: `translateY(${-hoch * 90}px)`, opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 300, 'ease-out');
      fueAn(k, [{ transform: 'translateY(0)' }, { transform: `translateY(${dy}px)` }], 900, 'ease-in-out');
      await fueAn(br, [{ transform: 'translateY(0)' }, { transform: `translateY(${dy}px)` }], 900, 'ease-in-out');
      br.classList.remove('lauf'); fertig();
      await fueAn(br.querySelector('.ar'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-60deg)' }, { transform: 'rotate(0)' }], 300);
      await fueAn(br, [{ transform: `translateY(${dy}px)`, opacity: 1 }, { transform: `translateY(${dy - hoch * 60}px)`, opacity: 0 }], 450, 'ease-in');
    } else if (f.v === 2) {
      const g = 62; b.appendChild(k);
      const br = fueBaerEl(b, L + z.width - g * 0.8 - 8, T1 + z.height / 2 - g * 0.8, g);
      await fueAn(br, [{ transform: 'translateY(-80px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 350, 'cubic-bezier(.3,1.4,.6,1)');
      fueAn(br.querySelector('.al'), [{ transform: 'rotate(0)' }, { transform: 'rotate(60deg)' }], 300);
      fueAn(br.querySelector('.ar'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-60deg)' }], 300);
      await fueAn(k, [{ transform: 'translateY(0) rotate(0)' }, { transform: `translateY(${dy + hoch * 50}px) rotate(-6deg)`, offset: 0.7 }, { transform: `translateY(${dy}px) rotate(0)` }], 700, 'cubic-bezier(.3,.6,.4,1)');
      fertig();
      await fueAn(br, [{ transform: 'translateY(0)' }, { transform: 'translateY(-8px)' }, { transform: 'translateY(0)' }], 220);
      await fuePause(400);
      await fueAn(br, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-70px)', opacity: 0 }], 400, 'ease-in');
    } else {
      const g = 62; const bx = Math.max(4, L + 4);
      const br = fueBaerEl(b, bx, T0 + z.height / 2 - g * 0.75, g); b.appendChild(k); br.classList.add('lauf');
      await fueAn(br, [{ transform: `translateX(${-(bx + g)}px)` }, { transform: 'translateX(0)' }], 600, fueRampe(0.15));
      br.classList.remove('lauf');
      await fueAn(br.querySelector('.ar'), [{ transform: 'rotate(0)' }, { transform: 'rotate(40deg)' }, { transform: 'rotate(-90deg)' }], 350);
      await fueAn(k, [{ transform: 'translateY(0) rotate(0) scale(1)' }, { transform: `translateY(${dy - hoch * 60}px) rotate(200deg) scale(.8)`, offset: 0.55 }, { transform: `translateY(${dy}px) rotate(360deg) scale(1)`, offset: 0.88 }, { transform: `translateY(${dy - hoch * 8}px) rotate(360deg) scale(1)`, offset: 0.94 }, { transform: `translateY(${dy}px) rotate(360deg) scale(1)` }], 900, 'ease-out');
      fertig(); br.classList.add('wink'); await fuePause(600); br.classList.remove('wink'); br.classList.add('lauf');
      await fueAn(br, [{ transform: 'translateX(0)' }, { transform: `translateX(${-(bx + g)}px)` }], 650, fueRampe(0.15));
    }
  } finally { clearTimeout(notbremse); fertig(); S.ende(); }
  })()]);
};
const fueFlugPruefen = (wurzel, box, f, fertig) => {
  if (!f || f.phase !== 'warten') return;
  const wr = box.querySelector('.wr[data-flug]'); if (!wr) return;
  f.phase = 'fliegt';
  const h = wr.offsetHeight;
  const m = fueTastatur.messen(); const unten = Math.min(m.sicht, f.r.top > 0 ? f.r.top : m.sicht) - 12; const oben = 72;
  const r0 = wr.getBoundingClientRect();
  const los = () => { const w2 = (wr.isConnected ? wr : box.querySelector('.wr[data-flug]')) || wr; const r = w2.getBoundingClientRect(); fliegen({ left: r.left, top: r.top, width: r.width, height: h }); };
  if (r0.top + h > unten || r0.top < oben) {
    wr.style.scrollMarginBottom = `${Math.max(16, window.innerHeight - unten + 16) + h}px`; wr.style.scrollMarginTop = `${oben}px`;
    try { wr.scrollIntoView({ block: 'nearest', behavior: fueRuhig() ? 'auto' : 'smooth' }); } catch (e) { /* egal */ }
    setTimeout(() => { wr.style.scrollMarginBottom = ''; wr.style.scrollMarginTop = ''; los(); }, fueRuhig() ? 30 : 420);
  } else setTimeout(los, 0);
  const fliegen = (z) => fueEinfliegen(wurzel, f, z, () => {
    f.phase = 'fertig';
    box.querySelectorAll('.wr.wartet').forEach((w) => {
      w.classList.remove('wartet'); delete w.dataset.flug;
      const t = w.lastElementChild;
      if (t) t.animate([{ boxShadow: 'inset 0 0 0 2px var(--primary-color)', backgroundColor: 'rgba(var(--rgb-primary-color),.28)' }, { boxShadow: 'inset 0 0 0 2px transparent' }], { duration: 800, easing: 'ease-out' });
    });
    fueHaptik('light'); fertig();
  });
};
const fueFlugVerpuffen = (wurzel, f) => {
  const b = fueBuehne(wurzel); const s = f.r;
  const k = document.createElement('div');
  k.style.cssText = `position:absolute;left:${s.left - b._o.x}px;top:${s.top - b._o.y}px;width:${s.width}px;height:${s.height}px;display:flex;align-items:center;justify-content:center;border-radius:13px;background:var(--primary-color);color:var(--text-primary-color,#fff);font-size:14px;font-weight:500`;
  k.textContent = 'Hinzugefügt'; b.appendChild(k);
  fueAn(k, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-10px)', opacity: 1, offset: 0.5 }, { transform: 'translateY(-40px)', opacity: 0 }], 900, 'ease-out').then(() => b.remove());
};
const FUE_TASSE = '<g class="tasse"><path d="M62 50H76V60Q76 65 69 65Q62 65 62 60Z" fill="#f1f0f4" stroke="#c4c6d0" stroke-width=".8"/><rect x="63" y="50" width="12" height="2.5" fill="#7b4218"/><path d="M62 53Q56 53 56.5 57.5Q57 61 62 60" stroke="#f1f0f4" stroke-width="2.2" fill="none"/></g>';
const FUE_KOPFHOERER = '<g class="kh"><path d="M17 32Q17 8 40 8Q63 8 63 32" stroke="#44474e" stroke-width="4" fill="none"/><rect x="12" y="27" width="9" height="14" rx="4" fill="#7a4fc4"/><rect x="59" y="27" width="9" height="14" rx="4" fill="#7a4fc4"/></g>';
const FUE_FERNGLAS = '<g class="fg"><rect x="60" y="12" width="20" height="13" rx="3" fill="#44474e"/><rect x="78" y="10.5" width="8" height="16" rx="2.5" fill="#2e3036"/><ellipse cx="86" cy="18.5" rx="1.6" ry="5.5" fill="#a6c8ff"/><rect x="63" y="14" width="10" height="2" rx="1" fill="#5d5f67"/></g>';
const FUE_LUPE = '<g class="lp"><rect x="80" y="43" width="16" height="4" rx="2" fill="#a0602e"/><circle cx="108" cy="45" r="12" fill="rgba(144,202,249,.16)" stroke="#c4c6d0" stroke-width="3"/><path d="M101 39Q104 35 109 35" stroke="rgba(255,255,255,.6)" stroke-width="2" fill="none"/></g>';
const FUE_KUEKEN_SVG = '<svg width="24" height="24" viewBox="0 0 24 24" style="display:block;overflow:visible"><g class="bn"><line x1="10" y1="17" x2="10" y2="23" stroke="#f08a4b" stroke-width="1.6"/><line x1="14" y1="17" x2="14" y2="23" stroke="#f08a4b" stroke-width="1.6"/></g><ellipse cx="11" cy="14" rx="8" ry="6" fill="#ffe08a"/><circle cx="17" cy="8" r="4.5" fill="#ffe08a"/><circle cx="18.5" cy="7" r="1" fill="#1a1c20"/><path d="M21 8l3 1-3 1z" fill="#f08a4b"/></svg>';
const fueBaerSvg = (mit) => {
  let s = FUE_BAER_SVG.replace('<ellipse cx="40" cy="37" rx="3" ry="2.2" fill="#331200"/>', '<ellipse cx="40" cy="37" rx="3" ry="2.2" fill="#331200"/><ellipse class="gm" cx="40" cy="43.5" rx="3.2" ry="3" fill="#5c2a08"/>');
  if (mit === 'tasse') s = s.replace('<g class="ar"><ellipse cx="58"', `<g class="ar">${FUE_TASSE}<ellipse cx="58"`);
  if (mit === 'kopfhoerer') s = s.replace('<circle cx="48" cy="30" r="2.2" fill="#331200"/></g></g></svg>', `<circle cx="48" cy="30" r="2.2" fill="#331200"/>${FUE_KOPFHOERER}</g></g></svg>`);
  return s;
};
const fueBaerMit = (l, x, y, g, mit) => { const e = fueBaerEl(l, x, y, g); e.innerHTML = fueBaerSvg(mit); return e; };
const fueSeitMit = (l, x, y, g, teil) => { const e = fueSeitBaer(l, x, y, g); e.innerHTML = FUE_BAER_SEITE_SVG.replace('<g class="na">', `${teil}<g class="na">`); return e; };
const fueGansEl = (l, x, y, G, links) => { const e = fueEl(l, x, y, G, G, FUE_GANS_SVG + FUE_GANS_FLUEGEL_SVG.replace('<svg', '<svg style="position:absolute;inset:0;display:block;width:100%;height:100%"')); e.classList.add('fgans'); if (links) e.classList.add('links'); return e; };
const FUE_EXTRA_CSS = '.fbaer .al,.fbaer .ar,.fbaer .kopf{transition:transform .25s}.fbaer .gm{transform-box:fill-box;transform-origin:50% 50%;transform:scale(0);transition:transform .35s}.fbaer.gaehn .gm{transform:scale(1)}.fbaer.gaehn .kopf{transform:rotate(-8deg) translateY(-2px)}.fbaer.streck .al{transform:rotate(150deg)}.fbaer.streck .ar{transform:rotate(-150deg)}.fbaer.schreib .ar{animation:fsc4 .14s ease-in-out infinite alternate}@keyframes fsc4{from{transform:rotate(-10deg) translateX(-3px)}to{transform:rotate(-20deg) translateX(3px)}}.fbaer.fnick .kopf{animation:fnk4 .35s ease-in-out 2 alternate}@keyframes fnk4{from{transform:rotate(0)}to{transform:rotate(10deg) translateY(2px)}}.fbaer.legt .ar{transform:rotate(-60deg)}.fsb.fglas .na{transform:rotate(-50deg)}.fsb.fglas .fa{transform:rotate(-46deg)}.fsb .na,.fsb .fa{transition:transform .25s}.fsb .fg{transition:opacity .2s}.fsb:not(.fglas) .fg{opacity:0}.fgans.guck .hals{transform:rotate(18deg)}.fkueken{position:absolute;pointer-events:none}.fkueken .bn{transform-origin:12px 20px}.fkueken.lauf .bn{animation:fgw .18s ease-in-out infinite alternate}.fdampf{position:absolute;width:6px;height:14px;border-radius:3px;border-left:2px solid rgba(255,255,255,.6);pointer-events:none}.fnote{position:absolute;color:#d5b8ff;font-size:16px;line-height:16px;pointer-events:none}';
const fueStil = (b) => { const s = document.createElement('style'); s.textContent = FUE_HINZU_CSS + FUE_EXTRA_CSS; b.appendChild(s); };
const fueBaerWinken = (wurzel, ziel) => {
  if (fueRuhig() || fueBaerAus() || !ziel.isConnected) return Promise.resolve();
  const S = fueSzene(wurzel); const b = S.b; fueStil(b); const r = ziel.getBoundingClientRect();
  return Promise.race([S.vorbei, (async () => {
  const { fueAn, fuePause, fueHaptik, fueTakt, fueHerz } = S.fx;
  const l = fueSpur(b, r, 12); const W = r.width; const H = r.height;
  const zeilen = [...ziel.querySelectorAll('.vz')].slice(0, 3);
  const markier = (z, an) => { if (!z) return; z.style.transition = 'background .3s,box-shadow .3s'; z.style.background = an ? 'rgba(var(--rgb-primary-color,3,169,244),.2)' : ''; z.style.boxShadow = an ? 'inset 0 0 0 1.5px var(--primary-color)' : ''; z.style.borderRadius = an ? '10px' : ''; };
  S.beiAbbruch.push(() => zeilen.forEach((z) => markier(z, false)));
  const v = Math.floor(Math.random() * 5);
  try {
    if (v === 0) {
      const g = 70; const br = fueBaerEl(l, W - g * 0.8 - 14, H, g);
      await fueAn(br, [{ transform: 'translateY(0)' }, { transform: `translateY(${-g * 0.72}px)` }], 450, 'cubic-bezier(.3,1.4,.6,1)');
      br.classList.add('wink'); fueHaptik('light'); await fuePause(1100); br.classList.remove('wink');
      await fueAn(br, [{ transform: `translateY(${-g * 0.72}px)` }, { transform: 'translateY(0)' }], 400, 'ease-in');
    } else if (v === 1) {
      const g = 84; const sb = fueSeitMit(l, 20, H, g, FUE_FERNGLAS); sb.classList.add('fglas'); const h = -g * 0.5; const x2 = Math.max(60, Math.min(W - g - 10, W * 0.45)); const x3 = Math.max(40, x2 * 0.5);
      const t = (a, c) => ({ transform: `translate(${a}px,${c}px)` });
      await fueAn(sb, [t(0, 0), t(0, h)], 500, 'cubic-bezier(.3,1.4,.6,1)');
      await fueAn(sb, [t(0, h), t(x2, h)], 1050, 'ease-in-out');
      sb.classList.add('links'); await fuePause(220);
      await fueAn(sb, [t(x2, h), t(x3, h)], 650, 'ease-in-out');
      sb.classList.remove('links'); await fuePause(250); markier(zeilen[0], true); fueHaptik('light');
      await fueAn(sb, [t(x3, h), t(x3, h - 6), t(x3, h)], 300);
      sb.classList.remove('fglas'); await fuePause(200); sb.classList.add('wink'); await fuePause(1000); sb.classList.remove('wink'); markier(zeilen[0], false);
      await fueAn(sb, [t(x3, h), t(x3, 0)], 400, 'ease-in');
    } else if (v === 2) {
      const g = 78; const bw = g * 0.8; const s = bw / 80; const bx = W - bw - 12; const hoch = g * 0.6;
      const br = fueBaerEl(l, bx, H, g); const pX = 59 * s; const pY = 0.62 * g;
      const z0 = zeilen[0] && zeilen[0].getBoundingClientRect(); const SL = z0 ? Math.max(90, Math.min(W * 0.7, Math.hypot(z0.left - r.left + z0.width * 0.55 - (bx + pX), z0.top - r.top + z0.height / 2 - (H - hoch + pY)) - 12)) : 120;
      const stock = fueEl(br, pX - SL, pY - 2, SL, 4, '<div style="width:100%;height:100%;background:linear-gradient(90deg,#f1f0f4 0 6px,#a0602e 6px);border-radius:2px"></div>');
      stock.style.transformOrigin = '100% 50%'; stock.style.transform = 'rotate(-70deg)';
      await fueAn(br, [{ transform: 'translateY(0)' }, { transform: `translateY(${-hoch}px)` }], 500, 'cubic-bezier(.3,1.4,.6,1)');
      const px0 = bx + pX; const py0 = H - hoch + pY; let alt = -70;
      for (const z of zeilen) {
        const zr = z.getBoundingClientRect(); const tx = zr.left - r.left + zr.width * 0.55; const ty = zr.top - r.top + zr.height / 2;
        const ang = Math.atan2(ty - py0, tx - px0) * 180 / Math.PI - 180;
        await fueAn(stock, [{ transform: `rotate(${alt}deg)` }, { transform: `rotate(${ang}deg)` }], 380); alt = ang; markier(z, true); fueHaptik('light');
        await fueAn(stock, [{ transform: `rotate(${ang}deg) translateX(0)` }, { transform: `rotate(${ang}deg) translateX(-6px)` }, { transform: `rotate(${ang}deg) translateX(0)` }], 260);
        await fuePause(320); markier(z, false);
      }
      await fueAn(stock, [{ transform: `rotate(${alt}deg)` }, { transform: 'rotate(-70deg)' }], 300);
      br.classList.add('fnick'); await fuePause(500);
      await fueAn(br, [{ transform: `translateY(${-hoch}px)` }, { transform: 'translateY(0)' }], 400, 'ease-in');
    } else if (v === 3) {
      const g = 80; const bw = g * 0.8; const s = bw / 80; const bx = W - bw - 24; const br = fueBaerMit(l, bx, H, g, 'tasse');
      const ar = br.querySelector('.ar'); let hub = 0;
      await fueAn(br, [{ transform: 'translateY(0)' }, { transform: `translateY(${-g * 0.62}px)` }], 500, 'cubic-bezier(.3,1.4,.6,1)');
      const dampf = () => { const d = fueEl(l, bx + (66 + Math.random() * 6) * s, H - g * 0.62 + (46 + hub) * g / 100 - 14, 6, 14, ''); d.className = 'fdampf'; fueAn(d, [{ transform: 'translateY(0) scaleX(1)', opacity: 0.8 }, { transform: 'translateY(-20px) scaleX(-1)', opacity: 0 }], 900).then(() => d.remove()); };
      const iv = fueTakt(dampf, 230);
      try {
        await fuePause(400);
        const heb = (a, c, d) => { hub = c; return fueAn(ar, [{ transform: `translate(0px,${a}px)` }, { transform: `translate(${c ? 2 : 0}px,${c}px)` }], d); };
        await heb(0, -14, 300); fueHaptik('light');
        for (let i = 0; i < 2; i++) { await heb(-14, -19, 170); await heb(-19, -14, 170); }
        for (let i = 0; i < 3; i++) { fueHerz(l, bx + bw * 0.15 + i * 12, H - g * 0.62 - 8); await fuePause(200); }
        await fuePause(400); await heb(-14, 0, 300);
      } finally { clearInterval(iv); }
      await fueAn(br, [{ transform: `translateY(${-g * 0.62}px)` }, { transform: 'translateY(0)' }], 400, 'ease-in');
    } else {
      const g = 78; const bw = g * 0.8;
      const so = fueEl(l, W - 130, H + 30, 70, 70, '<svg width="70" height="70" viewBox="0 0 70 70"><path d="M64.2 35.0L62.5 37.4L59.0 39.2L57.0 40.9L57.9 43.3L60.0 46.7L60.3 49.6L57.6 50.8L53.7 50.7L51.1 51.1L50.7 53.7L50.8 57.6L49.6 60.3L46.7 60.0L43.3 57.9L40.9 57.0L39.2 59.0L37.4 62.5L35.0 64.2L32.6 62.5L30.8 59.0L29.1 57.0L26.7 57.9L23.3 60.0L20.4 60.3L19.2 57.6L19.3 53.7L18.9 51.1L16.3 50.7L12.4 50.8L9.7 49.6L10.0 46.7L12.1 43.3L13.0 40.9L11.0 39.2L7.5 37.4L5.8 35.0L7.5 32.6L11.0 30.8L13.0 29.1L12.1 26.7L10.0 23.3L9.7 20.4L12.4 19.2L16.3 19.3L18.9 18.9L19.3 16.3L19.2 12.4L20.4 9.7L23.3 10.0L26.7 12.1L29.1 13.0L30.8 11.0L32.6 7.5L35.0 5.8L37.4 7.5L39.2 11.0L40.9 13.0L43.3 12.1L46.7 10.0L49.6 9.7L50.8 12.4L50.7 16.3L51.1 18.9L53.7 19.3L57.6 19.2L60.3 20.4L60.0 23.3L57.9 26.7L57.0 29.1L59.0 30.8L62.5 32.6Z" fill="#f5c542"/><circle cx="35" cy="35" r="15" fill="#ffe08a"/></svg>');
      const tn = fueEl(l, 0, 0, W, H, '<div style="width:100%;height:100%;background:rgba(255,183,77,.1)"></div>'); tn.style.opacity = '0';
      const br = fueBaerMit(l, W - bw - 30, H, g, '');
      await Promise.all([fueAn(so, [{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-110px) rotate(90deg)' }], 1000, 'ease-out'), fueAn(tn, [{ opacity: 0 }, { opacity: 1 }], 1000)]);
      await fueAn(br, [{ transform: 'translateY(0)' }, { transform: `translateY(${-g * 0.62}px)` }], 600, 'ease-out');
      br.classList.add('streck', 'gaehn'); await fuePause(900); br.classList.remove('streck', 'gaehn'); await fuePause(150);
      br.classList.add('wink'); fueHaptik('light'); await fuePause(900); br.classList.remove('wink');
      await Promise.all([fueAn(br, [{ transform: `translateY(${-g * 0.62}px)` }, { transform: 'translateY(0)' }], 400, 'ease-in'), fueAn(so, [{ transform: 'translateY(-110px) rotate(90deg)' }, { transform: 'translateY(0) rotate(180deg)' }], 700, 'ease-in'), fueAn(tn, [{ opacity: 1 }, { opacity: 0 }], 600)]);
    }
  } finally { zeilen.forEach((z) => markier(z, false)); S.ende(); }
  })()]);
};
const fueTippNeu = (wurzel, leiste, inp, art) => {
  const S = fueSzene(wurzel, { ignorier: (ev) => ev.composedPath().includes(leiste) }); const b = S.b; fueStil(b); const HO = 110;
  const { fueAn, fuePause, fueHaptik, fueZeit, fueTakt } = S.fx; const F = fueFolger(S);
  const l = document.createElement('div'); l.style.cssText = 'position:absolute;overflow:hidden;pointer-events:none'; b.appendChild(l);
  let r;
  const lage = () => { r = leiste.getBoundingClientRect(); l.style.left = `${r.left - b._o.x}px`; l.style.top = `${r.top - b._o.y - HO}px`; l.style.width = `${r.width}px`; l.style.height = `${HO + r.height}px`; return r; };
  lage(); const W = r.width;
  const cv = document.createElement('canvas').getContext('2d');
  const messen = () => { const cs = getComputedStyle(inp); cv.font = cs.font; const ir = inp.getBoundingClientRect(); return ir.left - r.left + (parseFloat(cs.paddingLeft) || 0) + cv.measureText(inp.value).width - inp.scrollLeft; };
  const textY = () => { const ir = inp.getBoundingClientRect(); return ir.top - r.top + HO + ir.height / 2; };
  const caret = () => Math.max(8, Math.min(W - 8, messen()));
  let fertig = false; let tippZeit = 0; let laenge = inp.value.length; let zeichen = 0; let cx = caret();
  const T = {};
  fueTakt(() => { if (T.br && art === 'notiz') T.br.classList.toggle('schreib', Date.now() - tippZeit < 450); }, 100);
  const rein = (async () => {
    if (art === 'notiz') {
      const g = 58; const bx = W - 110; const by = HO - g + 6;
      T.br = fueBaerEl(l, bx, by, g);
      T.nb = fueEl(l, bx + g * 0.8 * 0.52, by + g * 0.48, 26, 22, '<svg width="26" height="22" viewBox="0 0 26 22"><rect x="0" y="2" width="26" height="20" rx="2" fill="#fff3d6" stroke="#ffdbc9"/><rect x="0" y="0" width="26" height="4" rx="1" fill="#ff6f61"/><g class="z" stroke="#8e9099" stroke-width="1.4"></g></svg>');
      const st = fueEl(T.br, g * 0.8 * 0.66, g * 0.44, 4, 14, '<div style="width:100%;height:100%;background:linear-gradient(#f5c542 0 75%,#6e3a12 75%);border-radius:1px"></div>'); st.style.transform = 'rotate(30deg)';
      await Promise.all([T.br, T.nb].map((e) => fueAn(e, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 400, 'cubic-bezier(.3,1.4,.6,1)')));
    } else if (art === 'lupe') {
      const g = 58; T.br = fueSeitMit(l, 0, textY() - g * 0.45, g, FUE_LUPE);
      T.f = F.neu(T.br, () => cx - 4 - g * 1.08, { geh: 'geht', renn: 'renn', v: 0.2, pos: -g * 1.3 });
    } else if (art === 'pick') {
      const G = 46; T.g = fueGansEl(l, 0, textY() - 4 - G * 0.93 + 10, G); T.G = G;
      T.f = F.neu(T.g, () => cx - G * 1.04, { geh: 'watschel', v: 0.22, pos: -G * 1.2 });
    } else if (art === 'musik') {
      const g = 62; T.bx = W - 90; T.by = HO - g + 8; T.br = fueBaerMit(l, T.bx, T.by, g, 'kopfhoerer');
      await fueAn(T.br, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 400, 'cubic-bezier(.3,1.4,.6,1)');
    } else if (art === 'gaense') {
      T.gs = []; T.G = 40;
    } else if (art === 'marsch') {
      const G = 44; T.mu = fueGansEl(l, 0, HO - G * 0.93 + 2, G); T.kk = [];
      T.f = F.neu(T.mu, () => cx - G * 0.85, { geh: 'watschel', v: 0.2, pos: -G * 1.3 });
    } else if (art === 'turm') {
      const g = 58; T.tx = W - 52; T.br = fueBaerEl(l, W - 104, HO - g + 8, g); T.st = [];
      await fueAn(T.br, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 400, 'cubic-bezier(.3,1.4,.6,1)');
      T.stein = async () => {
        if (T.st.length >= 7) return;
        const fa = ['#ff6f61', '#6aa5f0', '#7ccf8a', '#f5c542', '#a77fe6', '#ff8a65', '#4fb3a6'][T.st.length];
        const s = fueEl(l, T.tx, HO - 14 - T.st.length * 14, 30, 14, `<div style="width:100%;height:100%;border-radius:3px;background:${fa};box-shadow:inset 0 -3px 0 rgba(0,0,0,.2)"></div>`); T.st.push(s);
        s.style.opacity = '0'; T.br.classList.add('legt'); fueHaptik('light');
        await fueAn(s, [{ transform: 'translate(-24px,-30px) rotate(-20deg)', opacity: 0 }, { transform: 'translate(0,0) rotate(0)', opacity: 1 }], 320, 'cubic-bezier(.3,1.4,.6,1)'); T.br.classList.remove('legt');
      };
      await T.stein();
    }
  })();
  const update = () => {
    if (fertig || S.ab) return; lage(); tippZeit = Date.now(); cx = caret();
    const neu = inp.value.length > laenge; const letzt = inp.value.slice(-1); laenge = inp.value.length; if (!neu) return; zeichen++;
    if (art === 'notiz' && T.nb) {
      const zl = Math.floor(zeichen / 8); const x = 2 + (zeichen % 8) * 3;
      if (zl < 4) { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', `M${x} ${8 + zl * 4}h${(2 + Math.random() * 1.5).toFixed(1)}`); T.nb.querySelector('.z').appendChild(p); }
    } else if (art === 'pick' && T.g) {
      fueZeit(() => {
        if (fertig) return; T.g.classList.add('fpk'); fueZeit(() => T.g.classList.remove('fpk'), 120);
        const cs = getComputedStyle(inp); cv.font = cs.font; const cw = cv.measureText(letzt).width; const x = messen() - cw; const lh = parseFloat(cs.fontSize) * 1.3;
        if (letzt.trim() && x > 0) {
          const bg = getComputedStyle(leiste).backgroundColor;
          const e = fueEl(l, x, textY() - lh / 2, cw + 1, lh, ''); e.textContent = letzt;
          e.style.cssText += `;font:${cs.font};color:${cs.color};background:${bg};line-height:${lh}px;white-space:pre`;
          fueAn(e, [{ transform: 'translateY(0)' }, { transform: 'translateY(-7px)' }, { transform: 'translateY(0)' }], 260, 'ease-out').then(() => e.remove());
        }
      }, 80);
    } else if (art === 'musik' && T.br) {
      T.br.animate([{ transform: 'translateY(0) rotate(0)' }, { transform: `translateY(-5px) rotate(${zeichen % 2 ? 6 : -6}deg)` }, { transform: 'translateY(0) rotate(0)' }], { duration: 220, easing: 'ease-out' });
      if (zeichen % 2) { const n = fueEl(l, T.bx + 10 + Math.random() * 30, T.by, 16, 16, ''); n.className = 'fnote'; n.textContent = zeichen % 4 === 1 ? '♪' : '♫'; fueAn(n, [{ transform: 'translate(0,0) rotate(0)', opacity: 0 }, { transform: 'translate(0,-8px) rotate(4deg)', opacity: 1, offset: 0.15 }, { transform: `translate(${(Math.random() - 0.5) * 40}px,-50px) rotate(20deg)`, opacity: 0 }], 1100, 'ease-out').then(() => n.remove()); }
    } else if (art === 'gaense') {
      const G = T.G;
      if (zeichen % 5 === 2 && T.gs.length < 7) {
        const x = Math.max(6, cx - G * 0.9); const gn = fueGansEl(l, -50, HO - G * 0.93 + 2, G); gn.classList.add('watschel'); T.gs.push(gn);
        const d = (x + 50) * 6; fueAn(gn, [{ left: '-50px' }, { left: `${x}px` }], d, fueRampe(Math.min(110, d * 0.25) / d)).then(() => { gn.classList.remove('watschel'); if (Math.random() < 0.5) gn.classList.add('guck'); });
      } else if (T.gs.length && Math.random() < 0.3) { T.gs[Math.floor(Math.random() * T.gs.length)].animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(0)' }], { duration: 220, easing: 'ease-out' }); }
    } else if (art === 'marsch' && T.mu) {
      if (zeichen % 4 === 0 && T.kk.length < 6) {
        const k = fueEl(l, 0, HO - 22, 24, 24, FUE_KUEKEN_SVG); k.className = 'fkueken';
        const vor = T.kk.length ? T.kk[T.kk.length - 1] : T.f; T.kk.push(F.neu(k, () => vor.pos - 24 + (vor === T.f ? 4 : 0), { geh: 'lauf', v: 0.3, pos: -40 }));
      }
    } else if (art === 'turm' && T.stein && letzt === ' ') { T.stein(); }
  };
  const ende = async () => {
    if (fertig || S.ab) return; fertig = true; S.ignorier = null;
    await rein;
    if (art === 'notiz') { T.br.classList.remove('schreib'); T.br.classList.add('fnick'); await fuePause(600); await Promise.all([T.br, T.nb].map((e) => fueAn(e, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(30px)', opacity: 0 }], 350, 'ease-in'))); }
    else if (art === 'lupe') {
      await fuePause(250); F.stopp();
      const na = T.br.querySelector('.na'); const lu = T.br.querySelector('.lp'); [na, lu].forEach((e) => { e.style.transformOrigin = '58px 44px'; });
      await Promise.all([na, lu].map((e) => fueAn(e, [{ transform: 'rotate(0)' }, { transform: 'rotate(-35deg)' }, { transform: 'rotate(0)' }], 550)));
      await fueAn(T.br, [{ opacity: 1 }, { opacity: 0 }], 350);
    } else if (art === 'pick') {
      await fuePause(250); F.stopp(); T.g.classList.add('guck'); await fuePause(450); T.g.classList.remove('guck'); T.g.classList.add('flatter');
      await fueAn(T.g, [{ transform: `translateX(${T.f.pos}px)` }, { transform: `translate(${T.f.pos + 80}px,-200px)` }], 850, 'ease-in');
    } else if (art === 'musik') { T.br.classList.add('jubel'); await fuePause(600); await fueAn(T.br, [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(40px)', opacity: 0 }], 350, 'ease-in'); }
    else if (art === 'gaense') {
      await fuePause(350); T.gs.forEach((gn) => gn.classList.remove('guck', 'watschel'));
      await Promise.all(T.gs.map((gn, i) => { gn.classList.add('flatter'); return fueAn(gn, [{ transform: 'translate(0,0)' }, { transform: `translate(${120 + i * 20}px,${-220 - i * 15}px)` }], 850 + i * 60, 'ease-in'); }));
    } else if (art === 'marsch') {
      await fuePause(300); const alle = [T.f, ...T.kk]; F.stopp();
      T.mu.classList.add('watschel'); T.kk.forEach((k) => k.e.classList.add('lauf'));
      const d = 1500; await Promise.all(alle.map((f) => fueAn(f.e, [{ transform: `translateX(${f.pos}px)` }, { transform: `translateX(${f.pos + W + 60}px)` }], d, fueRampe(120 / d))));
    } else if (art === 'turm') {
      await T.stein();
      await Promise.all(T.st.map((s, j) => fueAn(s, [{ transform: 'translateX(0)' }, { transform: `translateX(${(j + 1) * 1.2}px)` }, { transform: `translateX(${-(j + 1) * 1.2}px)` }, { transform: 'translateX(0)' }], 400)));
      T.br.classList.add('jubel'); await fuePause(600); await Promise.all([T.br, ...T.st].map((e) => fueAn(e, [{ opacity: 1 }, { opacity: 0 }], 350)));
    }
    S.ende();
  };
  return { update, ende };
};
const FUE_TUETE_SVG = (f) => `<svg viewBox="0 0 30 36" style="display:block;width:100%;height:100%"><path d="M3 10h24l-2 24H5z" fill="${f}"/><path d="M9 10 q6-10 12 0" stroke="#a0602e" stroke-width="2" fill="none"/><rect x="16" y="0" width="5" height="16" rx="2" fill="#ffdbc9" transform="rotate(18 18 8)"/></svg>`;
const FUE_HONIG_SVG = '<svg viewBox="0 0 26 30" style="display:block;width:100%;height:100%"><rect x="3" y="6" width="20" height="22" rx="5" fill="#f0b429"/><rect x="5" y="2" width="16" height="6" rx="2" fill="#7b4218"/><rect x="6" y="14" width="14" height="7" rx="1.5" fill="#fff3d6"/></svg>';
const fueBaerWagen = (S, dauer) => {
  const box = S.b; const { fueAn, fuePause, fueHaptik } = S.fx;
  const st = document.createElement('style'); st.textContent = FUE_BAER_CSS; box.appendChild(st);
  const W = window.innerWidth; const Y = Math.round(window.innerHeight * 0.38 + 40); const tempo = fueSchritt(66);
  const v = Math.floor(Math.random() * 6);
  const wagen = (eltern, x, y) => fueEl(eltern, x, y, 80, 64, FUE_WAGEN_SVG);
  (async () => {
    if (v === 0) {
      const g = fueEl(box, 0, Y, 150, 100, ''); const br = fueBaerEl(g, 0, 0, 96); br.classList.add('lauf'); fueEl(g, 66, 36, 76, 64, FUE_WAGEN_SVG);
      const mitte = W / 2 - 75; const t = (dauer - 900) / 2;
      await fueAn(g, [{ transform: 'translateX(-160px)' }, { transform: `translateX(${mitte}px)` }], t, 'linear');
      br.classList.remove('lauf');
      for (let j = 0; j < 2; j++) {
        fueAn(br.querySelector('.al'), [{ transform: 'rotate(0)' }, { transform: 'rotate(80deg)' }, { transform: 'rotate(0)' }], 420);
        fueAn(br.querySelector('.ar'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-80deg)' }, { transform: 'rotate(0)' }], 420);
        if (j === 0) fueHaptik('light');
        await fueAn(br, [{ transform: 'translateY(0)' }, { transform: 'translateY(-26px)' }, { transform: 'translateY(0)' }], 420, 'ease-in-out');
      }
      br.classList.add('lauf');
      await fueAn(g, [{ transform: `translateX(${mitte}px)` }, { transform: `translateX(${W + 10}px)` }], t, 'linear');
    } else if (v === 1) {
      const g = fueEl(box, 0, Y, 160, 100, ''); const br = fueSeitBaer(g, 0, 14, 72); wagen(g, 66, 34);
      br.classList.add('schiebt', 'geht', 'renn'); const a = W * 0.18;
      await fueAn(g, [{ transform: 'translateX(-170px)' }, { transform: `translateX(${a}px)` }], (a + 170) / (tempo * 2.2), 'linear');
      br.classList.remove('geht', 'renn', 'schiebt'); br.classList.add('hoch');
      await fueAn(br, [{ transform: 'translate(0,0) rotate(0)' }, { transform: 'translate(40px,-50px) rotate(20deg)', offset: 0.5 }, { transform: 'translate(80px,-18px) rotate(0)' }], 500, 'ease-out');
      const fr = fueBaerEl(g, 86, -2, 64); fr.style.zIndex = '-1'; fr.classList.add('jubel'); fueHaptik('light');
      fueAn(fr, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }], 180, 'ease-out'); fueAn(br, [{ opacity: 1 }, { opacity: 0 }], 140).then(() => br.remove());
      await fueAn(g, [{ transform: `translateX(${a}px) rotate(0)` }, { transform: `translateX(${a + 30}px) rotate(-3deg)`, offset: 0.2 }, { transform: `translateX(${W + 20}px) rotate(0)` }], dauer - 1700, 'cubic-bezier(.3,0,.8,.6)');
    } else if (v === 2) {
      const g = fueEl(box, 0, Y, 110, 90, ''); const br = fueSeitBaer(g, 18, 0, 84); br.classList.add('haengt', 'geht');
      const t1 = fueEl(g, 42, 48, 28, 34, FUE_TUETE_SVG('#a8dcb0')); const t2 = fueEl(g, 68, 50, 26, 32, FUE_TUETE_SVG('#ffdbc9')); t1.style.zIndex = '-1';
      [t1, t2].forEach((t, i) => t.animate([{ transform: 'translateY(0) rotate(-4deg)' }, { transform: 'translateY(3px) rotate(4deg)' }], { duration: 320, iterations: Infinity, direction: 'alternate', delay: i * 120 }));
      const m = W / 2 - 55; const lauf = (dauer - 1300) / 2;
      await fueAn(g, [{ transform: 'translateX(-120px)' }, { transform: `translateX(${m}px)` }], lauf, 'linear');
      br.classList.remove('geht'); fueHaptik('light');
      await fueAn(g, [{ transform: `translateX(${m}px) rotateY(0)` }, { transform: `translateX(${m}px) rotateY(180deg)` }, { transform: `translateX(${m}px) rotateY(360deg)` }], 850, 'ease-in-out');
      await fueAn(g, [{ transform: `translateX(${m}px) translateY(0)` }, { transform: `translateX(${m}px) translateY(-18px)` }, { transform: `translateX(${m}px) translateY(0)` }], 400);
      br.classList.add('geht');
      await fueAn(g, [{ transform: `translateX(${m}px)` }, { transform: `translateX(${W + 20}px)` }], lauf, 'linear');
    } else if (v === 3) {
      const wa = wagen(box, W / 2 + 10, Y + 30);
      await fueAn(wa, [{ transform: `translateX(${W / 2 + 100}px)` }, { transform: 'translateX(0)' }], 700, 'ease-out');
      const br = fueBaerEl(box, W / 2 - 70, Y, 96); br.style.clipPath = 'inset(0 0 -40px 0)';
      await fueAn(br, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 400, 'cubic-bezier(.3,1.4,.6,1)');
      const h = fueEl(box, W / 2 + 44, Y + 34, 24, 28, FUE_HONIG_SVG);
      await fueAn(h, [{ transform: 'translate(0,0) scale(.6)' }, { transform: 'translate(-40px,-30px) scale(1)', offset: 0.6 }, { transform: 'translate(-76px,-2px) scale(1)' }], 600, 'ease-out');
      await fueAn(br.querySelector('.kopf'), [{ transform: 'rotate(0)' }, { transform: 'rotate(10deg) translateY(4px)' }, { transform: 'rotate(0)' }, { transform: 'rotate(10deg) translateY(4px)' }, { transform: 'rotate(0)' }], 900);
      br.classList.add('bauch'); fueHaptik('light');
      for (let k = 0; k < 4; k++) {
        const herz = fueEl(box, W / 2 - 30 + k * 6, Y, 14, 14, '<svg viewBox="0 0 24 24" style="display:block;width:100%;height:100%"><path d="M12 21s-7-4.4-9.3-9C1.2 8.6 3.4 5 7 5c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.6 0 5.8 3.6 4.3 7-2.3 4.6-9.3 9-9.3 9z" fill="#ff897d"/></svg>');
        fueAn(herz, [{ transform: 'translate(0,0) scale(.5)', opacity: 0 }, { transform: `translate(${-10 + k * 8}px,-50px) scale(1)`, opacity: 1, offset: 0.5 }, { transform: `translate(${-14 + k * 10}px,-80px) scale(.8)`, opacity: 0 }], 1100).then(() => herz.remove());
        await fuePause(220);
      }
      br.classList.remove('bauch');
      await Promise.all([fueAn(br, [{ opacity: 1 }, { opacity: 0 }], 300), fueAn(h, [{ opacity: 1 }, { opacity: 0 }], 300), fueAn(wa, [{ transform: 'translateX(0)' }, { transform: `translateX(${W / 2 + 100}px)` }], 600, 'ease-in')]);
    } else if (v === 4) {
      const br = fueBaerEl(box, W / 2 - 30, Y, 92);
      await fueAn(br, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], 400, 'cubic-bezier(.3,1.4,.6,1)');
      const bon = fueEl(box, W / 2 + 14, Y + 60, 22, 0, '<div style="width:100%;height:100%;background:#fff;border:0.5px solid #dfe2eb;box-sizing:border-box;background-image:repeating-linear-gradient(#fff 0 6px,#c4c6d0 6px 7px)"></div>');
      bon.style.transformOrigin = '50% 100%';
      await fueAn(bon, [{ height: '0px', top: `${Y + 60}px` }, { height: '70px', top: `${Y - 10}px` }], 900, 'linear');
      br.classList.add('jubel'); fueHaptik('light');
      for (let k = 0; k < 3; k++) { await fueAn(bon, [{ transform: 'rotate(-25deg)' }, { transform: 'rotate(25deg)' }], 300, 'ease-in-out'); await fueAn(bon, [{ transform: 'rotate(25deg)' }, { transform: 'rotate(-25deg)' }], 300, 'ease-in-out'); }
      await fueAn(bon, [{ transform: 'rotate(-25deg)', opacity: 1 }, { transform: 'translate(60px,-120px) rotate(200deg)', opacity: 0 }], 700, 'ease-out');
      br.classList.remove('jubel'); await fueAn(br, [{ opacity: 1 }, { opacity: 0 }], 300);
    } else {
      const z = W - 160;
      const mk = (y, zi) => { const g = fueEl(box, 0, y, 150, 80, ''); g.style.zIndex = zi; const br = fueSeitBaer(g, 0, 4, 68); wagen(g, 58, 18); br.classList.add('schiebt', 'geht', 'renn'); return { g, br }; };
      const A = mk(Y - 20, 2); const B = mk(Y + 16, 3);
      fueAn(A.g, [{ transform: 'translateX(-150px)' }, { transform: `translateX(${z * 0.55}px)`, offset: 0.5 }, { transform: `translateX(${z}px)` }], 1800, 'linear');
      await fueAn(B.g, [{ transform: 'translateX(-150px)' }, { transform: `translateX(${z * 0.6}px)`, offset: 0.5 }, { transform: `translateX(${z - 40}px)` }], 1800, 'linear');
      [A, B].forEach((o) => o.br.classList.remove('geht', 'renn', 'schiebt'));
      const fl = fueEl(box, W - 34, Y - 50, 24, 60, '<svg viewBox="0 0 24 60" style="display:block;width:100%;height:100%"><line x1="3" y1="2" x2="3" y2="58" stroke="#5d5f67" stroke-width="2"/><rect x="3" y="2" width="18" height="12" fill="#1a1c20"/><rect x="3" y="2" width="6" height="6" fill="#fff"/><rect x="15" y="2" width="6" height="6" fill="#fff"/><rect x="9" y="8" width="6" height="6" fill="#fff"/></svg>');
      A.br.classList.add('hoch'); fueHaptik('light');
      await fueAn(A.br, [{ transform: 'translateY(0)' }, { transform: 'translateY(-20px)' }, { transform: 'translateY(0)' }, { transform: 'translateY(-20px)' }, { transform: 'translateY(0)' }], 900);
      await fueAn(B.br.querySelector('.rumpf'), [{ transform: 'rotate(0)' }, { transform: 'rotate(20deg)' }, { transform: 'rotate(0)' }], 500);
      A.br.classList.remove('hoch');
      [A, B].forEach((o) => { o.br.classList.add('schiebt', 'geht'); fueAn(o.g, [{ transform: `translateX(${z - (o === B ? 40 : 0)}px)` }, { transform: `translateX(${W + 20}px)` }], 900, 'linear'); });
      await fuePause(950); fl.remove();
    }
  })();
};
const fueWach = (() => {
  let an = false, sperre = null, video = null;
  const holen = () => {
    if (!an || document.hidden) return;
    if (window.isSecureContext && navigator.wakeLock && !sperre) {
      navigator.wakeLock.request('screen').then((s) => { sperre = s; s.addEventListener('release', () => { sperre = null; }); }).catch(() => {});
      return;
    }
    if (!window.isSecureContext || !navigator.wakeLock) {
      if (!video) {
        video = document.createElement('video');
        video.src = '/local/fue-wach.mp4'; video.muted = true; video.loop = true; video.playsInline = true;
        video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
        video.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:0;top:0';
        document.body.appendChild(video);
      }
      video.play().catch(() => {});
    }
  };
  document.addEventListener('visibilitychange', holen);
  return (wert) => {
    an = !!wert;
    if (an) { holen(); return; }
    if (sperre) { sperre.release().catch(() => {}); sperre = null; }
    if (video) { video.pause(); video.remove(); video = null; }
  };
})();
// Als App-Seite gezeigt: HA-Seite mit ?kiosk (Handy- und Windows-App) oder die Karten direkt in der App ohne HA
const fueAppSeite = () => new URLSearchParams(location.search).has('kiosk') || !!window.__fueHuelle;
// Warum gerade keine Verbindung besteht (für den Netz-Chip)
const fueNetzGrund = async () => {
  if (navigator.onLine === false) return { k: 'netz', kurz: 'Kein Netz', lang: 'Keine Netzverbindung. WLAN und mobile Daten prüfen.' };
  const internet = await Promise.race([
    fetch('https://www.gstatic.com/generate_204?p=' + Date.now(), { mode: 'no-cors', cache: 'no-store' }).then(() => true).catch(() => false),
    new Promise((r) => setTimeout(() => r(false), 4000)),
  ]);
  if (!internet) return { k: 'internet', kurz: 'Kein Internet', lang: 'Mit dem Netz verbunden, aber kein Internet erreichbar.' };
  return { k: 'server', kurz: 'Server antwortet nicht', lang: 'Internet geht, aber Home Assistant antwortet nicht.' };
};
const fueEingangAbrufen = (hass) => (fueApp(hass) ? hass.callService('todo_app', 'fetch_inbox', {}).catch(() => {}) : Promise.resolve());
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
const fueZiehen = (host, aktion) => {
  if (host._fueZiehen || host.hasAttribute('eingebettet') || !(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || !host.shadowRoot) return;
  host._fueZiehen = true;
  const wurzel = host.shadowRoot;
  let start = null; let dy = 0; let laeuft = false; let ind = null;
  const oben = (pfad) => {
    if ((window.scrollY || 0) > 0 || (document.scrollingElement && document.scrollingElement.scrollTop > 0)) return false;
    return !pfad.some((el) => el instanceof Element && el.scrollTop > 0);
  };
  const verboten = (pfad) => pfad.some((el) => el instanceof Element && (el.matches('input,textarea,[contenteditable],.schleier,.wr.zieht') || el.getAttribute('icon') === 'mdi:drag'));
  const zeige = () => {
    if (!ind) {
      ind = document.createElement('div');
      ind.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 6px);z-index:70;width:38px;height:38px;margin-left:-19px;border-radius:50%;background:var(--card-background-color,#1c1c1c);box-shadow:0 2px 8px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:0';
      ind.innerHTML = '<ha-icon icon="mdi:refresh" style="--mdc-icon-size:22px;color:var(--primary-color)"></ha-icon>';
      wurzel.appendChild(ind);
    }
    return ind;
  };
  const zurueck = () => { if (!ind) return; ind.style.transition = 'transform .2s,opacity .2s'; ind.style.opacity = '0'; ind.style.transform = 'translateY(0)'; setTimeout(() => { if (ind) ind.style.transition = ''; }, 220); };
  host.addEventListener('touchstart', (e) => {
    start = null;
    if (laeuft || e.touches.length !== 1) return;
    const pfad = e.composedPath();
    if (verboten(pfad) || !oben(pfad) || fueTastatur.messen().unten > 0) return;
    if (host.shadowRoot && host.shadowRoot.querySelector('.haupt > .det, ha-card.menu')) return;
    start = { x: e.touches[0].clientX, y: e.touches[0].clientY }; dy = 0;
  }, { passive: true });
  host.addEventListener('touchmove', (e) => {
    if (!start) return;
    const ddx = e.touches[0].clientX - start.x; const ddy = e.touches[0].clientY - start.y;
    if (dy === 0 && Math.abs(ddx) > Math.abs(ddy)) { start = null; return; }
    if (ddy <= 0) { dy = 0; if (ind) ind.style.opacity = '0'; return; }
    dy = Math.min(ddy * 0.5, 110);
    if (e.cancelable) e.preventDefault();
    const i = zeige(); i.style.opacity = String(Math.min(1, dy / 70)); i.style.transform = `translateY(${dy}px) rotate(${dy * 3}deg)`;
  }, { passive: false });
  const ende = async () => {
    if (!start) return;
    start = null;
    if (dy < 70) { zurueck(); dy = 0; return; }
    laeuft = true; fueHaptik('light');
    const i = zeige(); i.style.transition = 'transform .2s'; i.style.transform = 'translateY(70px)';
    const dreh = i.firstChild.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 700, iterations: Infinity });
    try { await Promise.race([Promise.resolve().then(aktion), fuePause(5000)]); } catch (x) { /* egal */ }
    dreh.cancel(); zurueck(); laeuft = false; dy = 0;
  };
  host.addEventListener('touchend', ende); host.addEventListener('touchcancel', ende);
};
// Fenster der To-Do-App am Desktop (Chrome/Edge mit --app, siehe ToDo-installieren.cmd): Größe und Position merken
// und beim Öffnen wiederherstellen; Chrome tut das für --app-Fenster nicht zuverlässig. Nur im eigenen App-Fenster
// (kein Tab, kein iframe, Maus/Trackpad), gespeichert im localStorage des App-Profils. Liegt die Position auf einem
// fehlenden Bildschirm, rückt der Browser das Fenster selbst auf einen sichtbaren.
const fueFenster = () => {
  if (window.__fueFenster) return;
  window.__fueFenster = true;
  const mm = (q) => !!(window.matchMedia && window.matchMedia(q).matches);
  const app = mm('(display-mode: standalone)') || mm('(display-mode: minimal-ui)') || (window.toolbar && window.toolbar.visible === false);
  if (!app || !mm('(pointer: fine)') || window.top !== window) return;
  const K = 'fue-fenster';
  const ruhe = Date.now() + 2500;
  const jetzt = () => ({ w: window.outerWidth, h: window.outerHeight, x: window.screenX, y: window.screenY });
  const merken = () => {
    if (Date.now() < ruhe) return;
    const a = jetzt(); if (a.w < 300 || a.h < 300) return;
    try { localStorage.setItem(K, JSON.stringify(a)); } catch (e) { /* egal */ }
  };
  let g = null; try { g = JSON.parse(localStorage.getItem(K)); } catch (e) { /* egal */ }
  if (g && g.w >= 300 && g.h >= 300) {
    const a = jetzt();
    try {
      if (Math.abs(a.w - g.w) > 4 || Math.abs(a.h - g.h) > 4) window.resizeTo(g.w, g.h);
      if (Math.abs(a.x - g.x) > 4 || Math.abs(a.y - g.y) > 4) window.moveTo(g.x, g.y);
    } catch (e) { /* Browser lässt es nicht zu */ }
  }
  let uhr = null; let letzte = jetzt();
  const bald = () => { clearTimeout(uhr); uhr = setTimeout(merken, 600); };
  window.addEventListener('resize', bald);
  setInterval(() => { const a = jetzt(); if (a.x !== letzte.x || a.y !== letzte.y) { letzte = a; bald(); } }, 1500);
  window.addEventListener('pagehide', merken);
};
const fueNeuAbo = (obj, k, abo) => { if (obj[k]) { obj[k].then((u) => u && u()).catch(() => {}); obj[k] = null; } abo(); return obj[k]; };
// Beschreibung eines Eintrags (⚙ + JSON) beim Abgleich feldgenau zusammenführen: Nur was offline geändert wurde
// (basis → mein), landet auf dem aktuellen Serverstand (jetzt); was andere inzwischen geändert haben, bleibt.
// Objekte (z. B. „Mein Tag“ je Person in geteilten Listen) werden eine Ebene tiefer zusammengeführt.
// <fueMetaMischen>
const fueMetaMischen = (basis, mein, jetzt) => {
  const lies = (s) => {
    if (typeof s !== 'string' || !s.startsWith('⚙')) return null;
    try { const v = JSON.parse(s.slice(1).trim()); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch (e) { return null; }
  };
  const b = lies(basis); const m = lies(mein); const j = lies(jetzt);
  if (!b || !m || !j) return mein;
  const gleich = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const mischen = (bb, mm, jj) => {
    const r = { ...jj };
    for (const k of new Set([...Object.keys(bb), ...Object.keys(mm)])) {
      if (gleich(bb[k], mm[k])) continue;
      if (obj(mm[k]) && obj(jj[k]) && (obj(bb[k]) || bb[k] === undefined)) r[k] = mischen(bb[k] || {}, mm[k], jj[k]);
      else if (mm[k] === undefined) delete r[k];
      else r[k] = mm[k];
    }
    return r;
  };
  return '⚙ ' + JSON.stringify(mischen(b, m, j));
};
// </fueMetaMischen>
// Dateien an Aufgaben: Größe, Symbol, Vorschaubild (JPEG, 96 px), „werden gerade Dateien gezogen?“
const fueGroesse = (b) => { const [t, e] = b >= 1048576 ? [b / 1048576, 'MB'] : [Math.max(1, b / 1024), 'KB']; return `${t.toLocaleString(fueLoc(), { maximumFractionDigits: t < 10 && e === 'MB' ? 1 : 0 })} ${e}`; };
const fueDateiSymbol = (t) => {
  const s = String(t || '');
  if (s === 'application/pdf') return 'mdi:file-pdf-box';
  if (s.startsWith('image/')) return 'mdi:image-outline';
  if (s.startsWith('video/')) return 'mdi:movie-outline';
  if (s.startsWith('audio/')) return 'mdi:music-note';
  if (/excel|spreadsheet|csv/.test(s)) return 'mdi:file-excel-outline';
  if (/word|opendocument\.text/.test(s)) return 'mdi:file-word-outline';
  return 'mdi:file-outline';
};
const fueDateiKlein = async (datei) => {
  if (!datei || !/^image\/(png|jpeg|gif|webp|avif|bmp)$/.test(datei.type)) return null;
  const b = await createImageBitmap(datei); const k = Math.min(b.width, b.height); const c = document.createElement('canvas'); c.width = c.height = 96;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 96, 96); g.imageSmoothingQuality = 'high';
  g.drawImage(b, (b.width - k) / 2, (b.height - k) / 2, k, k, 0, 0, 96, 96); b.close();
  return new Promise((r) => { c.toBlob(r, 'image/jpeg', 0.8); });
};
const fueHatDateien = (ev) => !!ev.dataTransfer && [...ev.dataTransfer.types].includes('Files');
// Kleine Marke an Einträgen, deren Änderung noch nicht bei Home Assistant angekommen ist
const fueWartet = () => {
  const s = document.createElement('span'); s.className = 'sync';
  const i = document.createElement('ha-icon'); i.setAttribute('icon', 'mdi:cloud-upload-outline');
  s.append(i, document.createTextNode('wartet')); return s;
};
// Offline-Puffer: Änderungen ohne Verbindung landen in einer Warteschlange (localStorage), werden sofort lokal
// angezeigt und beim Wiederverbinden der Reihe nach an HA geschickt. Mitgeschrieben werden der letzte Stand jeder
// Liste und ein Abbild der nötigen Teile von hass (Personen, Listen, Einstellungen der Integration): Damit startet
// die Handy- und Windows-App die Karten auch ganz ohne Home Assistant (window.__fueHuelle, siehe app/index.html).
const fueOffline = (() => {
  const QK = 'fue-off-queue'; const IK = 'fue-off-items'; const CK = 'fue-off-cfg'; const HK = 'fue-off-hass'; const UK = 'fue-off-uids';
  const lies = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const legeAb = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  // Speicher voll: die gemerkte Einkaufs-Historie weglassen (nur für Vorschläge und Statistik ohne Netz), dann nochmal
  const schreib = (k, v) => {
    if (legeAb(k, v)) return true;
    const h = lies(CK, {}).historie; const alle = lies(IK, {});
    if (!h || !alle[h]) return false;
    delete alle[h];
    if (k === IK) { v = { ...v }; delete v[h]; }
    return legeAb(IK, alle) && legeAb(k, v);
  };
  const huelle = () => !!window.__fueHuelle;
  // Was der Browser über die Listen weiß (dieselben Schlüssel in app/index.html). Einstellungen des Geräts gehören nicht
  // dazu, die Warteschlange und ihr Besitzer (WK) nur beim Nutzerwechsel.
  const WK = 'fue-off-wer';
  const PERSOENLICH = [IK, CK, HK, UK, 'fue-listen-sicht', 'fue-listen-zu', 'fue-einkauf-tab', 'fue-statistik'];
  const vergessen = (auchWartende) => { try { [...PERSOENLICH, ...(auchWartende ? [QK, WK] : [])].forEach((k) => localStorage.removeItem(k)); } catch (e) { /* egal */ } };
  // Meldet sich im selben Browser jemand anderes an: Stand und wartende Änderungen des vorigen Nutzers löschen, bevor
  // etwas angezeigt oder abgeglichen wird
  let werGeprueft = '';
  const werPruefen = (h) => {
    const id = h && h.user && h.user.id; if (!id || id === werGeprueft || huelle()) return;
    const vor = lies(WK, null) || (lies(HK, {}).user || {}).id;
    if (vor && vor !== id) vergessen(true);
    werGeprueft = id; schreib(WK, id);
  };
  const roh = {}; const verb = new WeakSet();
  const FELD = { name: 'n', department: 'a', store: 'l', person: 'p', urgent: 'u', quantity: 'q', note: 'no' };
  const metaLesen = (s) => { if (typeof s !== 'string' || !s.startsWith('⚙')) return null; try { const v = JSON.parse(s.slice(1).trim()); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch (e) { return null; } };
  let hass = null; let leert = false; let nochmal = null; let versuche = 0; let pille = null; let aktiv = false;
  let hinweisText = ''; let hinweisBis = 0; let hinweisZiel = false;
  const queue = () => lies(QK, []);
  const opEnt = (op) => op.e || op.d.entity_id;
  const gleichOp = (o, op) => (op.id ? o.id === op.id : (o.t === op.t && o.s === op.s && o.d.item === op.d.item));
  const verbunden = () => !!(hass && hass.connection && hass.connection.connected) && navigator.onLine !== false;
  // hass, das Home Assistant erreicht. In der App-Hülle kann das schon die Live-Seite dahinter sein (index.html, __fueLive)
  const netz = () => { if (verbunden()) return hass; try { return (huelle() && navigator.onLine !== false && window.__fueLive && window.__fueLive()) || null; } catch (e) { return null; } };
  // Verbindung erst seit unter 5 s weg (Start der App, Zurückholen): noch nichts von „offline“ zeigen, das bringt nur Unruhe
  const kurz = () => !netz() && navigator.onLine !== false && (!offenSeit || Date.now() - offenSeit < 5000);
  // Marke „wartet“ und „Sync“ erst zeigen, wenn etwas wirklich hängt: ohne Verbindung (sobald der Hinweis „Offline“
  // steht) oder wenn eine Änderung nach 5 s noch nicht angekommen ist. Kurz in der Warteschlange liegen Änderungen auch
  // im normalen Betrieb: beim Start der App, nach dem Zurückholen, beim Umzug in eine andere Liste.
  let offlineGezeigt = false; let markeUhr = null;
  const haengt = (op) => offlineGezeigt || Date.now() - op.t >= 5000;
  const markeSpaeter = (q) => {
    clearTimeout(markeUhr); const offen = q.filter((op) => !haengt(op)).map((op) => op.t);
    if (offen.length) markeUhr = setTimeout(melden, Math.max(0, 5000 - (Date.now() - Math.min(...offen))) + 50);
  };
  const melden = () => { window.dispatchEvent(new CustomEvent('fue-offline')); zeigen(); };
  let offenSeit = 0; let zeigUhr = null; let grundUhr = null; let grund = null; let grundZeit = 0; let grundLaeuft = false;
  // Hintergrund: seit wann die Seite wieder vorn ist (0 = seit dem Start nie im Hintergrund gewesen)
  let warHinten = false; let vornSeit = 0;
  const grundPruefen = () => {
    if (grundLaeuft || (grund && Date.now() - grundZeit < 15000)) return;
    grundLaeuft = true;
    fueNetzGrund().then((g) => { grund = g; grundZeit = Date.now(); }).finally(() => { grundLaeuft = false; zeigen(); });
  };
  // In der App eingebettet: der Hülle melden, wann diese Seite live ist und nichts mehr wartet (dann darf sie von den
  // Offline-Karten auf diese Seite wechseln)
  const huelleMelden = (bereit) => { try { if (window.parent !== window) window.parent.postMessage({ fueLive: bereit ? 1 : 0 }, location.origin); } catch (e) { /* egal */ } };
  function zeigen() {
    if (!aktiv) return;
    // In der Hülle, nachdem die Live-Seite übernommen hat: nur sie prüft und meldet die Verbindung
    if (huelle() && window.__fueAbgeloest) { clearTimeout(zeigUhr); clearTimeout(zeigen._t); if (pille) pille.style.display = 'none'; return; }
    const q = queue(); const n = q.length; const on = !!netz();
    huelleMelden(verbunden() && !n && !leert);
    // Im Hintergrund nichts prüfen und nichts zeigen: HA schließt dort die Verbindung selbst (nach 5 min, auf Android
    // auch, wenn das System die Seite einfriert). Gezählt wird erst ab dem Zurückholen, sonst stünde der Hinweis dann
    // sofort da, obwohl HA gleich wieder verbunden ist. Der Grund von vorher gilt dann auch nicht mehr.
    const hinten = document.visibilityState === 'hidden';
    if (warHinten && !hinten) { vornSeit = Date.now(); offenSeit = 0; grund = null; grundZeit = 0; }
    warHinten = hinten;
    if (on || hinten) { offenSeit = 0; if (on) grund = null; } else {
      if (!offenSeit) offenSeit = Date.now();
      // Jeder Start der App läuft kurz ohne Verbindung: erst nach 3 s nach dem Grund suchen
      const zuFrueh = huelle() && navigator.onLine !== false ? 3000 - (Date.now() - offenSeit) : 0;
      if (zuFrueh > 0) { clearTimeout(grundUhr); grundUhr = setTimeout(zeigen, zuFrueh + 50); } else grundPruefen();
    }
    // Kurze Verbindungsaussetzer (Start der App, Zurückkehren, Wechsel der Hülle auf die Live-Seite) nicht melden:
    // erst nach 5 s ohne Verbindung, auch wenn Änderungen warten. Ganz ohne Netz sofort, außer in den ersten 5 s nach
    // dem Zurückholen (das WLAN braucht nach dem Aufwachen oft ein paar Sekunden).
    const frisch = vornSeit && Date.now() - vornSeit < 5000;
    const warte = navigator.onLine === false && !frisch ? 0 : 5000;
    const offlineLange = !on && !hinten && Date.now() - offenSeit > warte;
    if (offlineLange !== offlineGezeigt) { offlineGezeigt = offlineLange; if (n) window.dispatchEvent(new CustomEvent('fue-offline')); }
    markeSpaeter(q);
    const was = grund ? grund.kurz : 'Offline';
    const hinweis = !hinweisZiel && Date.now() < hinweisBis ? hinweisText : '';
    const text = hinten ? '' : hinweis || (!on ? (offlineLange ? (n ? `${was} · ${n} wartet` : was) : '') : (q.some(haengt) ? `Sync · ${n}` : ''));
    clearTimeout(zeigUhr);
    if (!on && !hinten && !offlineLange) zeigUhr = setTimeout(zeigen, warte - (Date.now() - offenSeit) + 100);
    if (window.__fueNetzZiel) { if (pille) pille.style.display = 'none'; window.__fueNetzZiel(text ? { text: fueT(text), on: on && !hinweis, lang: !on && grund ? fueT(grund.lang) : '', knapp: !on ? `Offline${n ? ` · ${n}` : ''}` : '' } : null); if (!on && text) { clearTimeout(zeigen._t); zeigen._t = setTimeout(zeigen, 16000); } return; }
    if (!text) { if (pille) pille.style.display = 'none'; return; }
    if (!pille) {
      pille = document.createElement('div');
      pille.style.cssText = 'position:fixed;right:10px;z-index:9999;padding:3px 10px 3px 8px;border-radius:12px;font:500 12px/16px Roboto,system-ui,sans-serif;color:var(--secondary-text-color,#bbb);background:var(--card-background-color,#1c1c1c);border:1px solid var(--divider-color,#333);pointer-events:none;display:flex;gap:6px;align-items:center;opacity:.92';
      pille.innerHTML = '<span style="width:7px;height:7px;border-radius:50%;display:inline-block"></span><span></span>';
      document.body.appendChild(pille);
    }
    pille.style.top = fueAppSeite() ? 'calc(env(safe-area-inset-top) + 14px)' : '64px';
    pille.firstChild.style.background = on ? 'var(--primary-color,#4f8fe0)' : '#d9743a';
    pille.lastChild.textContent = fueT(text); pille.title = !on && grund ? fueT(grund.lang) : ''; pille.style.display = 'flex';
    if (!on) { clearTimeout(zeigen._t); zeigen._t = setTimeout(zeigen, 16000); }
  }
  // Offline hinzugefügter Einkaufsartikel: bis HA ihn einordnet, Laden und Abteilung aus früheren Käufen raten
  function vorlaeufig(ent, text) {
    const cfg = lies(CK, {}); if (!ent || ent !== cfg.einkauf) return null;
    let n = String(text || '').trim(); let l = '';
    const b = n.match(/^(.+?)\s+(?:bei|at)\s+(\S.*)$/i); if (b) { n = b[1].trim(); l = b[2].trim(); }
    const key = n.toLowerCase();
    const alle = lies(IK, {});
    const kandidaten = [...(((alle[cfg.historie] || {}).items) || []), ...(((alle[ent] || {}).items) || [])];
    let treffer = null;
    for (const it of kandidaten) { const m = metaLesen(it.description); if (m && m.a && String(m.n || '').toLowerCase().trim() === key) treffer = m; }
    return { n, l: l || (treffer && treffer.l) || '', a: (treffer && treffer.a) || '' };
  }
  function sicht(ent) {
    const basis = (!huelle() && roh[ent]) || ((lies(IK, {})[ent]) || {}).items || [];
    const l = basis.map((i) => ({ ...i }));
    const finde = (k) => l.findIndex((x) => x.uid === k || x.summary === k);
    for (const op of queue()) {
      if (opEnt(op) !== ent) continue;
      const dom = op.dom || 'todo';
      if (op.ws) {
        const i = finde(op.d.uid); if (i < 0) continue;
        const [it] = l.splice(i, 1); it.wartet = 1; if (haengt(op)) it.haengt = 1;
        l.splice(op.d.previous_uid ? finde(op.d.previous_uid) + 1 : 0, 0, it);
        continue;
      }
      if (dom === 'todo' && op.s === 'add_item') {
        const it = { uid: op.tmp, summary: op.d.item, description: op.d.description || '', status: 'needs_action', due: op.d.due_date, wartet: 1 }; if (haengt(op)) it.haengt = 1;
        if (!it.description) it.vorl = vorlaeufig(ent, op.d.item);
        if (op.oben) l.unshift(it); else l.push(it);
        continue;
      }
      if (dom === 'todo' && op.s === 'remove_item') { [].concat(op.d.item).forEach((k) => { const i = finde(k); if (i >= 0) l.splice(i, 1); }); continue; }
      const i = finde(op.d.item); if (i < 0) continue;
      const it = l[i]; it.wartet = 1; if (haengt(op)) it.haengt = 1;
      if (dom === 'todo_app') {
        const m = metaLesen(it.description); const k = FELD[op.d.field];
        if (op.s === 'update_shopping_item' && m && k) { m[k] = k === 'u' ? (parseInt(op.d.value, 10) || 0) : String(op.d.value == null ? '' : op.d.value); it.description = '⚙ ' + JSON.stringify(m); }
        continue;
      }
      if (op.d.status) it.status = op.d.status;
      if ('description' in op.d) it.description = op.d.description;
      if (op.d.rename) it.summary = op.d.rename;
      if ('due_date' in op.d) it.due = op.d.due_date;
    }
    return l;
  }
  function einreihen(s, data, x = {}) {
    let q = queue(); const d = { ...data }; const dom = x.dom || 'todo';
    const ref = x.ws ? d.uid : d.item;
    // Offline angelegt und gleich wieder gelöscht: fällt ganz weg, samt allen Änderungen dazwischen
    if (dom === 'todo' && s === 'remove_item' && typeof ref === 'string' && ref.startsWith('off-')) {
      q = q.filter((o) => o.tmp !== ref && o.d.item !== ref && o.d.uid !== ref && o.d.previous_uid !== ref);
      schreib(QK, q); melden(); return true;
    }
    const op = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, s, d, t: Date.now() };
    if (dom !== 'todo') op.dom = dom;
    if (x.ws) op.ws = 1;
    if (x.e) op.e = x.e;
    if (x.oben) op.oben = 1;
    if (dom === 'todo' && !x.ws && s === 'add_item') op.tmp = x.tmp || `off-${op.id}`;
    if (x.nach) op.nach = x.nach; // erst senden, wenn der Eintrag mit dieser vorläufigen uid angekommen ist
    // Stand vor der Änderung merken: beim Abgleich wird nur übertragen, was sich gegenüber diesem Stand geändert hat
    if (dom === 'todo' && s === 'update_item' && 'description' in d) {
      const it = sicht(d.entity_id).find((y) => y.uid === d.item || y.summary === d.item);
      if (it) op.b = it.description || '';
    }
    q.push(op);
    if (!schreib(QK, q)) { api.hinweis('Speicher voll, Änderung nicht gespeichert', 10000); return false; }
    melden(); return true;
  }
  // Nimmt HA Änderungen schon an? Beim Hochfahren steht die Verbindung, bevor die Listen geladen sind.
  const haBereit = async () => { const c = await hass.callWS({ type: 'get_config' }); return !c || !c.state || c.state === 'RUNNING'; };
  // Dasselbe nach dem Stand der Oberfläche, ohne Nachfrage (Aufrufe an noch fehlende Listen gehen in HA still ins Leere)
  const startet = (h) => !!(h && h.config && h.config.state && h.config.state !== 'RUNNING');
  // Später noch einmal: nach 3 s, dann in größeren Abständen, höchstens 1 min
  const spaeter = () => { clearTimeout(nochmal); nochmal = setTimeout(leeren, Math.min(60000, 3000 * 2 ** Math.min(versuche, 5))); versuche++; };
  // Warteschlange der Reihe nach an HA schicken. Eine Änderung fällt nur heraus, wenn sie angekommen ist oder nie mehr
  // ankommen kann (Eintrag inzwischen gelöscht, von HA als ungültig abgelehnt). Bei jedem anderen Fehler (HA startet
  // noch, Liste nicht geladen, Speichern in HA gescheitert) bleibt sie stehen und wird später noch einmal versucht.
  async function leeren() {
    if (leert || huelle() || !verbunden() || !queue().length) { zeigen(); return; }
    leert = true; clearTimeout(nochmal); zeigen();
    const liste = async (ent) => { const r = await hass.callWS({ type: 'todo/item/list', entity_id: ent }); return (r && r.items) || []; };
    const merke = (op, teil) => schreib(QK, queue().map((o) => (gleichOp(o, op) ? { ...o, ...teil } : o)));
    let warten = false;
    try {
      if (!(await haBereit())) warten = true;
      while (!warten && verbunden()) {
        const q = queue(); if (!q.length) break;
        const op = q[0]; const ent = opEnt(op); const d = { ...op.d };
        const uids = lies(UK, {}); const fremd = (k) => typeof k === 'string' && k.startsWith('off-') && !uids[k];
        const echt = (k) => uids[k] || k;
        let weg = '';
        // Bezug auf einen offline angelegten Eintrag, den es nie gab: nichts mehr zu tun
        if ([].concat(op.ws ? [d.uid, d.previous_uid] : d.item).some(fremd) || (op.nach && !uids[op.nach])) weg = 'fehlt';
        else {
          try {
            // Fehlt die Liste (noch), scheitert schon das Lesen. HA selbst meldet bei fehlenden Listen keinen Fehler.
            const da = ent ? await liste(ent) : [];
            const st = ent && hass.states && hass.states[ent];
            if (!da.length && st && st.state === 'unavailable') throw new Error('unavailable');
            const gibt = (k) => da.some((i) => i.uid === k || i.summary === k);
            if (op.ws) {
              d.uid = echt(d.uid); if (d.previous_uid) d.previous_uid = echt(d.previous_uid);
              if (!gibt(d.uid) || (d.previous_uid && !gibt(d.previous_uid))) weg = 'fehlt';
              else await hass.callWS({ type: op.s, ...d });
            } else if (!op.dom && op.s === 'add_item') {
              // Neue uid merken, damit spätere Änderungen an diesem Eintrag ihn finden. op.v: was vor dem ersten Senden
              // da war; brach die Verbindung danach ab, zeigt das, ob der Eintrag schon angekommen ist.
              const neu = (l, vor) => l.filter((i) => !vor.includes(i.uid));
              let it = op.v ? neu(da, op.v).find((i) => i.summary === d.item) : null;
              if (!it) {
                const vor = da.map((i) => i.uid); merke(op, { v: vor });
                await hass.callService('todo', 'add_item', d);
                const n = neu(await liste(ent), vor);
                it = n.find((i) => i.summary === d.item) || (n.length === 1 ? n[0] : null);
              }
              if (it && op.tmp) schreib(UK, { ...lies(UK, {}), [op.tmp]: it.uid });
              if (it && op.oben) await hass.callWS({ type: 'todo/item/move', entity_id: ent, uid: it.uid }).catch(() => {});
            } else {
              if (Array.isArray(d.item)) { d.item = d.item.map(echt).filter(gibt); if (!d.item.length) weg = 'fehlt'; } else if (d.item !== undefined) { d.item = echt(d.item); if (!gibt(d.item)) weg = 'fehlt'; }
              if (!op.dom && op.s === 'update_item' && 'description' in d && op.b !== undefined) {
                const jetzt = da.find((i) => i.uid === d.item || i.summary === d.item);
                if (jetzt) d.description = fueMetaMischen(op.b, d.description, jetzt.description || '');
              }
              if (!weg) await hass.callService(op.dom || 'todo', op.s, d);
            }
          } catch (e) {
            if (!verbunden()) break;
            // Endgültig: HA lehnt den Aufruf als ungültig ab, oder es klappt auch nach einem Tag nicht
            if ((e && ['invalid_format', 'not_supported'].includes(e.code)) || (versuche >= 5 && Date.now() - op.t > 86400000)) weg = 'abgelehnt';
            else { warten = true; break; }
          }
        }
        if (weg === 'abgelehnt') api.hinweis('Eine Änderung wurde von Home Assistant abgelehnt', 10000);
        else if (!weg) versuche = 0;
        schreib(QK, queue().filter((o) => !gleichOp(o, op)));
      }
      if (!queue().length) { schreib(UK, {}); versuche = 0; }
    } catch (e) { warten = true; } finally {
      leert = false; melden();
      if (warten && verbunden()) spaeter();
    }
  }
  function anmelden(h) {
    werPruefen(h); hass = h; aktiv = true;
    const c = h && h.connection;
    if (c && !verb.has(c)) {
      verb.add(c);
      c.addEventListener('ready', () => setTimeout(leeren, 500));
      ['ready', 'disconnected'].forEach((t) => c.addEventListener(t, () => window.dispatchEvent(new CustomEvent('fue-netz'))));
      // HA lehnt die Anmeldung ab (Sitzung von einem anderen Gerät beendet): gemerkten Stand löschen. Wartende
      // Änderungen bleiben, bis sich derselbe Nutzer wieder anmeldet.
      c.addEventListener('reconnect-error', (_c, fehler) => { if (fehler === 2) vergessen(false); });
    }
    if (queue().length) setTimeout(leeren, 300); else zeigen();
  }
  // Abbild der Teile von hass, die die Karten brauchen; ohne Standorte o. Ä. der Personen
  let abbildText = ''; let abbildZeit = 0; let abbildUhr = null;
  function abbild(h) {
    if (huelle() || !h || !h.states || !h.entities || !h.user || !(h.connection && h.connection.connected)) return;
    werPruefen(h); hass = h;
    const jetzt = Date.now();
    if (jetzt - abbildZeit < 10000) { clearTimeout(abbildUhr); abbildUhr = setTimeout(() => abbild(h), 10000 - (jetzt - abbildZeit) + 50); return; }
    abbildZeit = jetzt;
    const entities = {}; const states = {};
    Object.values(h.entities).forEach((e) => { if (e.platform === 'todo_app') entities[e.entity_id] = { entity_id: e.entity_id, platform: e.platform, translation_key: e.translation_key }; });
    const nur = (a, keys) => Object.fromEntries(keys.filter((k) => a[k] !== undefined).map((k) => [k, a[k]]));
    Object.entries(h.states).forEach(([id, s]) => {
      let a = null;
      if (entities[id]) a = s.attributes;
      else if (id.startsWith('person.')) a = nur(s.attributes, ['friendly_name', 'user_id', 'entity_picture']);
      else if (id.startsWith('todo.')) a = nur(s.attributes, ['friendly_name', 'supported_features', 'icon']);
      if (a) states[id] = { entity_id: id, state: s.state, attributes: a, last_changed: s.last_changed, last_updated: s.last_updated };
    });
    const t = h.selectedTheme;
    const abb = { user: { id: h.user.id, name: h.user.name, is_admin: h.user.is_admin, is_owner: h.user.is_owner }, language: h.language,
      dunkel: t && typeof t.dark === 'boolean' ? t.dark : null, dark: !!(h.themes && h.themes.darkMode), entities, states };
    const text = JSON.stringify(abb);
    if (text === abbildText) return;
    abbildText = text; schreib(HK, { ...abb, t: jetzt });
  }
  window.addEventListener('online', () => setTimeout(leeren, 1500));
  window.addEventListener('offline', () => zeigen());
  window.addEventListener('fue-netz', () => zeigen());
  // In den Hintergrund und zurück: Hinweis ausblenden bzw. die Frist neu starten (siehe zeigen)
  document.addEventListener('visibilitychange', () => zeigen());
  // In der App ohne HA: was die eingebettete HA-Seite im Hintergrund abgleicht, sofort hier anzeigen
  if (huelle()) window.addEventListener('storage', (e) => { if (e.key === QK || e.key === IK) melden(); });
  // Die App fragt nach, ob diese (eingebettete) Seite schon live ist. Wartet noch etwas (in den Karten der Hülle
  // eingegeben, während diese Seite schon verbunden war), gleich abgleichen; leeren meldet den Stand in jedem Fall.
  window.addEventListener('message', (e) => { if (e.origin === location.origin && e.data && e.data.fueFrage) leeren(); });
  const api = {
    anmelden, sicht, leeren, verbunden, netz, kurz, abbild,
    speichern(ent, items) {
      if (huelle()) return;
      roh[ent] = items;
      const alle = lies(IK, {}); alle[ent] = { items, t: Date.now() }; schreib(IK, alle);
    },
    // Wann der Wagen zuletzt offline ausgeblendet wurde (ms), bis der Abgleich es an HA weitergibt
    alt(ent, ms) { const e = lies(IK, {})[ent]; return !e || !e.t || Date.now() - e.t > ms; },
    wagen() { return Math.max(0, ...queue().filter((o) => o.dom === 'todo_app' && o.s === 'hide_cart').map((o) => o.t)); },
    // Kurze Meldung: unten in der Seite (FueListen, Ereignis fue-hinweis), ohne sie in der Pille des Netz-Hinweises
    hinweis(text, ms = 3500) {
      hinweisZiel = !window.dispatchEvent(new CustomEvent('fue-hinweis', { detail: { text, ms }, cancelable: true }));
      hinweisText = text; hinweisBis = Date.now() + ms; zeigen(); setTimeout(zeigen, ms + 100);
    },
    konfig(teil) { schreib(CK, { ...lies(CK, {}), ...teil }); },
    svc(h, d, s, data, x = {}) {
      if (h) anmelden(h);
      const puffer = (d === 'todo' && ['add_item', 'update_item', 'remove_item'].includes(s)) || (d === 'todo_app' && ['update_shopping_item', 'hide_cart'].includes(s));
      if (!puffer) {
        // Einstellungen (Läden u. Ä.) gehen nur mit Verbindung; Hintergrundaufrufe (Eingang abrufen, kauft gerade ein) still
        if (!verbunden() && d === 'todo_app' && !['shopping_started', 'fetch_inbox'].includes(s)) { this.hinweis('Offline nicht möglich'); return Promise.reject(new Error('offline')); }
        return h.callService(d, s, data);
      }
      const merken = () => (einreihen(s, data, extra) ? undefined : Promise.reject(new Error('voll')));
      const extra = { dom: d, oben: x.oben, e: d === 'todo_app' ? lies(CK, {}).einkauf : undefined };
      if (verbunden() && !startet(h) && !queue().length) {
        // Steht die Verbindung, aber HA startet noch: warten lassen wie ohne Verbindung
        return h.callService(d, s, data).catch(async (e) => {
          if (verbunden() && await haBereit().catch(() => false)) throw e;
          const r = merken(); spaeter(); return r;
        });
      }
      const r = merken(); leeren(); return Promise.resolve(r);
    },
    // Erledigten Eintrag in eine andere Liste umziehen. HA legt neue Einträge immer offen an, darum anlegen, erledigen und
    // erst dann den alten löschen, alles über die Warteschlange: nur sie kennt die uid des neuen Eintrags.
    umzugErledigt(h, von, uid, nach, data) {
      if (h) anmelden(h);
      const tmp = `off-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
      const ok = einreihen('add_item', { entity_id: nach, ...data }, { tmp }) && einreihen('update_item', { entity_id: nach, item: tmp, status: 'completed' })
        && einreihen('remove_item', { entity_id: von, item: uid }, { nach: tmp });
      leeren(); return ok ? Promise.resolve() : Promise.reject(new Error('voll'));
    },
    // Websocket-Befehl, der offline warten darf (Reihenfolge: todo/item/move)
    ws(h, msg) {
      if (h) anmelden(h);
      const { type, ...d } = msg;
      if (verbunden() && !startet(h) && !queue().length) return h.callWS(msg).catch(async (e) => { if (verbunden() && await haBereit().catch(() => false)) throw e; einreihen(type, d, { ws: 1 }); spaeter(); return null; });
      einreihen(type, d, { ws: 1 }); leeren(); return Promise.resolve(null);
    },
  };
  return api;
})();
// Text in die Zwischenablage: erst Clipboard-API, sonst (z. B. Android-WebView der HA-App) über ein verstecktes Textfeld.
const fueMerk = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { /* egal */ } return null; };
// Farbe aus dem HA-Thema (Design-Prüfung 13): M3-Tonpalette „Tonal Spot“ aus --primary-color.
// Kompakte HCT-Rechnung (CAM16 mit den Standard-Sehbedingungen von Material, Ton = L*), ohne Bibliothek.
const fueHct = (() => {
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const gam = (c) => { const v = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; return Math.round(Math.max(0, Math.min(1, v)) * 255); };
  const yAusL = (l) => 100 * (l > 8 ? ((l + 16) / 116) ** 3 : l / 903.2962963);
  // Sehbedingungen wie ViewingConditions.DEFAULT (D65, Umfeld L* 50, Umgebung „durchschnittlich“)
  const W = [95.047, 100, 108.883];
  const rW = W[0] * 0.401288 + W[1] * 0.650173 + W[2] * -0.051461, gW = W[0] * -0.250268 + W[1] * 1.204414 + W[2] * 0.045854, bW = W[0] * -0.002079 + W[1] * 0.048952 + W[2] * 0.953127;
  const la = (200 / Math.PI) * yAusL(50) / 100, f = 1, c = 0.69;
  const d = Math.max(0, Math.min(1, f * (1 - (1 / 3.6) * Math.exp((-la - 42) / 92))));
  const rgbD = [d * (100 / rW) + 1 - d, d * (100 / gW) + 1 - d, d * (100 / bW) + 1 - d];
  const k = 1 / (5 * la + 1), k4 = k ** 4, fl = k4 * la + 0.1 * (1 - k4) ** 2 * Math.cbrt(5 * la);
  const n = yAusL(50) / 100, z = 1.48 + Math.sqrt(n), nbb = 0.725 / n ** 0.2;
  const anp = (x) => { const p = (fl * Math.abs(x) / 100) ** 0.42; return Math.sign(x) * 400 * p / (p + 27.13); };
  const [rWa, gWa, bWa] = [rW, gW, bW].map((x, i) => anp(rgbD[i] * x));
  const aw = (2 * rWa + gWa + 0.05 * bWa) * nbb;
  const fak = (1.64 - 0.29 ** n) ** 0.73;
  /** sRGB-Hex → { h, c, t } */
  const aus = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16)));
    const x = (0.41233895 * r + 0.35762064 * g + 0.18051042 * b) * 100, y = (0.2126 * r + 0.7152 * g + 0.0722 * b) * 100, zz = (0.01932141 * r + 0.11916382 * g + 0.95034478 * b) * 100;
    const rA = anp(rgbD[0] * (0.401288 * x + 0.650173 * y - 0.051461 * zz)), gA = anp(rgbD[1] * (-0.250268 * x + 1.204414 * y + 0.045854 * zz)), bA = anp(rgbD[2] * (-0.002079 * x + 0.048952 * y + 0.953127 * zz));
    const a = (11 * rA - 12 * gA + bA) / 11, bb = (rA + gA - 2 * bA) / 9, u = (20 * rA + 20 * gA + 21 * bA) / 20, p2 = (40 * rA + 20 * gA + bA) / 20;
    const h = ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360;
    const j = 100 * ((p2 * nbb) / aw) ** (c * z);
    const eH = 0.25 * (Math.cos(((h < 20.14 ? h + 360 : h) * Math.PI) / 180 + 2) + 3.8);
    const t = ((50000 / 13) * eH * f * nbb * Math.hypot(a, bb)) / (u + 0.305);
    const l = y / 100 > 216 / 24389 ? 116 * Math.cbrt(y / 100) - 16 : (24389 / 27) * (y / 100);
    return { h, c: t ** 0.9 * fak * Math.sqrt(j / 100), t: l };
  };
  /** CAM16 (J, C, h) → lineares sRGB */
  const rgb = (j, ch, h) => {
    const t = (j && ch ? ch / Math.sqrt(j / 100) / fak : 0) ** (1 / 0.9);
    const hr = (h * Math.PI) / 180, eH = 0.25 * (Math.cos(hr + 2) + 3.8);
    const p2 = (aw * (j / 100) ** (1 / c / z)) / nbb, p1 = eH * (50000 / 13) * f * nbb;
    const s = Math.sin(hr), co = Math.cos(hr);
    const ga = (23 * (p2 + 0.305) * t) / (23 * p1 + 11 * t * co + 108 * t * s);
    const a = ga * co, b = ga * s;
    const inv = (v, i) => { const q = Math.max(0, (27.13 * Math.abs(v)) / (400 - Math.abs(v))); return (Math.sign(v) * (100 / fl) * q ** (1 / 0.42)) / rgbD[i]; };
    const rF = inv((460 * p2 + 451 * a + 288 * b) / 1403, 0), gF = inv((460 * p2 - 891 * a - 261 * b) / 1403, 1), bF = inv((460 * p2 - 220 * a - 6300 * b) / 1403, 2);
    const x = 1.86206786 * rF - 1.01125463 * gF + 0.14918677 * bF, y = 0.38752654 * rF + 0.62144744 * gF - 0.00897398 * bF, zz = -0.0158415 * rF - 0.03412294 * gF + 1.04996444 * bF;
    return [3.2413774792388685 * x - 1.5376652402851851 * y - 0.49885366846268053 * zz, -0.9691452513005321 * x + 1.8758853451067872 * y + 0.04156585616912061 * zz, 0.05562093689691305 * x - 0.20395524564742123 * y + 1.0571799111220335 * zz].map((v) => v / 100);
  };
  /** Ton t mit Farbton h und höchstens Buntheit ch (so bunt wie in sRGB möglich) → Hex */
  const ton = (h, ch, t) => {
    if (t <= 0) return '#000000'; if (t >= 100) return '#ffffff';
    const yZiel = yAusL(t) / 100;
    const trifft = (cc) => { // J so suchen, dass die Helligkeit Y stimmt
      let lo = 0, hi = 100, r = null;
      for (let i = 0; i < 26; i++) { const j = (lo + hi) / 2; r = rgb(j, cc, h); const y = 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]; if (y < yZiel) lo = j; else hi = j; }
      return r;
    };
    const drin = (r) => r.every((v) => v >= -1e-4 && v <= 1.0001);
    let r = trifft(ch);
    if (!drin(r)) { let lo = 0, hi = ch; r = trifft(0); for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; const x = trifft(m); if (drin(x)) { lo = m; r = x; } else hi = m; } }
    return '#' + r.map((v) => gam(v).toString(16).padStart(2, '0')).join('');
  };
  return { aus, ton };
})();
// Rollen wie M3 „Tonal Spot“: Primär C36, Sekundär C16, Neutral C6, Neutral-Variante C8 (Peach und Fehlerfarbe bleiben fest)
const fuePalette = (seed, dunkel) => {
  const { h } = fueHct.aus(seed);
  const P = (t) => fueHct.ton(h, 36, t), S = (t) => fueHct.ton(h, 16, t), N = (t) => fueHct.ton(h, 6, t), V = (t) => fueHct.ton(h, 8, t);
  const v = dunkel
    ? { sf: N(6), sfl: N(10), sfc: N(12), sfh: N(17), sfhh: N(22), on: N(90), onv: V(80), ol: V(60), olv: V(30), p: P(80), onp: P(20), pc: P(30), onpc: P(90), sc: S(30), onsc: S(90) }
    : { sf: N(98), sfl: N(96), sfc: N(94), sfh: N(92), sfhh: N(90), on: N(10), onv: V(30), ol: V(50), olv: V(80), p: P(40), onp: P(100), pc: P(90), onpc: P(30), sc: S(90), onsc: S(30) };
  const o = {}; Object.entries(v).forEach(([k, x]) => { o['--m-' + k] = x; });
  const rgb = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)).join(',');
  o['--m-rgbp'] = rgb(v.p); o['--m-rgbon'] = rgb(v.on);
  return o;
};
const FUE_PAL_ROLLEN = ['--m-sf', '--m-sfl', '--m-sfc', '--m-sfh', '--m-sfhh', '--m-on', '--m-onv', '--m-ol', '--m-olv', '--m-p', '--m-onp', '--m-pc', '--m-onpc', '--m-sc', '--m-onsc', '--m-rgbp', '--m-rgbon'];
/** beliebige CSS-Farbe → #rrggbb, sonst '' */
const fueFarbeLesen = (v) => {
  v = String(v || '').trim(); if (!v) return '';
  try {
    const c = fueFarbeLesen.c || (fueFarbeLesen.c = document.createElement('canvas').getContext('2d'));
    c.fillStyle = '#010203'; c.fillStyle = v; const f = String(c.fillStyle).toLowerCase();
    return /^#[0-9a-f]{6}$/.test(f) && (f !== '#010203' || v.toLowerCase() === '#010203') ? f : '';
  } catch (e) { return ''; }
};
// Schrift auf einer Personenfarbe: Weiß, außer der Kontrast bleibt unter 4,5:1
const fueAufFarbe = (bg) => {
  const h = fueFarbeLesen(bg); if (!h) return '#fff';
  const l = [1, 3, 5].map((i) => { const x = parseInt(h.slice(i, i + 2), 16) / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 1.05 / (0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] + 0.05) >= 4.5 ? '#fff' : '#1f1f1f';
};
const fueFarbenSetzen = (z, v) => { if (z) FUE_PAL_ROLLEN.forEach((k) => (v ? z.style.setProperty(k, v[k]) : z.style.removeProperty(k))); };
/** Palette aus der Akzentfarbe des HA-Themas (--primary-color außerhalb der Karte) auf el und ziele legen. Ohne HA (App
 *  offline) gilt die zuletzt gesehene Akzentfarbe, ganz ohne bleibt die eingebaute Palette. Gibt die Stile von außen
 *  zurück, wenn neu gelesen wurde. */
const fueFarben = (el, hass, ziele) => {
  const t = hass && hass.themes; const sel = hass && hass.selectedTheme;
  if (el._fbKey !== undefined && el._fbT === t && el._fbS === sel) return null;
  el._fbT = t; el._fbS = sel;
  const r = el.getRootNode && el.getRootNode();
  const draussen = el.parentElement || (r && r.host) || document.documentElement;
  let cs = null; try { cs = getComputedStyle(draussen); } catch (e) { /* egal */ }
  let seed = cs ? fueFarbeLesen(cs.getPropertyValue('--primary-color')) : '';
  if (seed) fueMerk('fue-farbe', seed); else seed = fueFarbeLesen(fueMerk('fue-farbe'));
  const dunkel = !(t && t.darkMode === false);
  const key = `${seed}|${dunkel}`;
  if (key !== el._fbKey) {
    el._fbKey = key;
    try { el._fbVars = seed ? fuePalette(seed, dunkel) : null; } catch (e) { el._fbVars = null; }
    ziele.forEach((z) => fueFarbenSetzen(z, el._fbVars));
  }
  return cs;
};
/** Fläche im dunklen Modus auch an die Integration melden: Android färbt die Gestenleiste unten der installierten App
 *  aus dem Manifest (theme_color), nicht aus der Seite. Die Integration merkt sich die Farbe und schreibt sie dort
 *  hinein. Einmal je Farbe; schlägt es fehl (z. B. Integration vor dem Neustart noch ohne den Befehl), frühestens nach
 *  5 Minuten wieder. Offline nicht. */
let fueAppFarbe = { f: '', bis: 0 };
const fueAppFarbeMelden = (hass, f) => {
  if (!hass || !hass.connection || !hass.connection.connected || typeof hass.callWS !== 'function') return;
  if (fueAppFarbe.f === f || Date.now() < fueAppFarbe.bis) return;
  fueAppFarbe = { f: '', bis: Date.now() + 300000 };
  hass.callWS({ type: 'todo_app/app_color', color: f }).then(() => { fueAppFarbe = { f, bis: 0 }; }).catch(() => {});
};
/** In der Handy- und Windows-App (Hülle app/index.html): Farbe der Fläche (--m-sf) an die Hülle melden. Die färbt
 *  damit Statusleiste (theme-color), Ränder und Hintergrund, sonst bleibt oben und unten eine Kante. Ohne Home
 *  Assistant laufen die Karten in der Hülle selbst, dann geht die Meldung an dasselbe Fenster. */
const fueFlaecheMelden = (el, hass) => {
  if (!fueAppSeite()) return;
  let f = ''; try { f = fueFarbeLesen(getComputedStyle(el).getPropertyValue('--m-sf')); } catch (e) { /* egal */ }
  const dunkel = !(hass && hass.themes && hass.themes.darkMode === false);
  if (f && dunkel) fueAppFarbeMelden(hass, f);
  const k = `${f}|${dunkel}`;
  if (!f || el._flaecheGemeldet === k) return;
  el._flaecheGemeldet = k;
  try { window.parent.postMessage({ fueFlaeche: f, dunkel }, location.origin); } catch (e) { /* egal */ }
};
// Material 3 Expressive für die To-Do-App (todo-app-listen, todo-app-einkauf): Farbrollen dunkel/hell, Roboto Flex
// (von der Integration ausgeliefert), gewellte Formen. Die HA-Variablen werden im Shadow-DOM auf die
// Farbrollen umgelegt, damit alle bestehenden Regeln automatisch passen.
const FUE_M3_KEKS = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28"><path d="M14.0 0.4L15.5 1.2L16.7 2.8L17.7 3.9L19.2 3.7L21.1 3.2L22.7 3.6L23.4 5.1L23.2 7.1L23.4 8.6L24.6 9.4L26.4 10.3L27.4 11.6L26.9 13.2L25.5 14.7L24.6 15.9L25.0 17.3L25.8 19.1L25.8 20.8L24.3 21.7L22.4 21.9L20.9 22.3L20.3 23.6L19.8 25.5L18.7 26.8L17.0 26.6L15.3 25.4L14.0 24.8L12.7 25.4L11.0 26.6L9.3 26.8L8.2 25.5L7.7 23.6L7.1 22.3L5.6 21.9L3.7 21.7L2.2 20.8L2.2 19.1L3.0 17.3L3.4 15.9L2.5 14.7L1.1 13.2L0.6 11.6L1.6 10.3L3.4 9.4L4.6 8.6L4.8 7.1L4.6 5.1L5.3 3.6L6.9 3.2L8.8 3.7L10.3 3.9L11.3 2.8L12.5 1.2Z"/></svg>')}")`;
const fueWahl = (sel, root) => {
  if (sel._wahl) return sel._wahl;
  sel.classList.add('versteckt');
  const k = document.createElement('button'); k.type = 'button'; k.className = 'wahlk';
  const sync = () => {
    const o = sel.options[sel.selectedIndex]; const t = o ? o.textContent : '';
    const em = fueEmoji(t.split(' / ').pop()); k.replaceChildren();
    if (em.e) k.appendChild(fueEmoEl(em.e, 18));
    const sp = document.createElement('span'); sp.className = 'wt'; sp.textContent = em.e ? em.rest : t; k.appendChild(sp);
    const pf = document.createElement('ha-icon'); pf.setAttribute('icon', 'mdi:menu-down'); pf.className = 'wp'; k.appendChild(pf);
  };
  k._sync = sync;
  new MutationObserver(sync).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['selected'] });
  sel.addEventListener('change', sync);
  k.addEventListener('click', () => {
    sync();
    const handy = window.innerWidth <= 720;
    const sch = document.createElement('div'); sch.className = 'wahl-s';
    const box = document.createElement('div'); box.className = 'wahl' + (handy ? ' unten' : ''); box.setAttribute('role', 'listbox');
    const zu = () => { sch.remove(); box.remove(); };
    sch.addEventListener('click', zu);
    if (handy) { const g = document.createElement('div'); g.className = 'wgriff'; box.appendChild(g); }
    let gruppe = null;
    [...sel.options].forEach((o) => {
      const teile = o.textContent.split(' / ');
      if (teile.length > 1 && teile[0] !== gruppe) {
        gruppe = teile[0]; const h = document.createElement('div'); h.className = 'wg';
        const em = fueEmoji(gruppe); if (em.e) h.appendChild(fueEmoEl(em.e, 16)); h.appendChild(document.createTextNode(em.e ? em.rest : gruppe)); box.appendChild(h);
      } else if (teile.length === 1) gruppe = null;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'wo' + (teile.length > 1 ? ' kind' : '') + (o.value === sel.value ? ' an' : '');
      b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(o.value === sel.value));
      const em = fueEmoji(teile[teile.length - 1]); if (em.e) b.appendChild(fueEmoEl(em.e, 20));
      const sp = document.createElement('span'); sp.textContent = em.e ? em.rest : teile[teile.length - 1]; b.appendChild(sp);
      if (o.value === sel.value) { const h = document.createElement('ha-icon'); h.setAttribute('icon', 'mdi:check'); h.className = 'wh'; b.appendChild(h); }
      b.addEventListener('click', () => { zu(); if (o.value !== sel.value) { sel.value = o.value; sel.dispatchEvent(new Event('change')); } sync(); });
      box.appendChild(b);
    });
    root.append(sch, box);
    if (!handy) {
      const r = k.getBoundingClientRect(); const w = Math.max(r.width, 260);
      box.style.width = w + 'px'; box.style.left = Math.min(r.left, window.innerWidth - w - 12) + 'px';
      const platzUnten = window.innerHeight - r.bottom - 12;
      if (platzUnten > 240 || platzUnten > r.top) { box.style.top = (r.bottom + 6) + 'px'; box.style.maxHeight = Math.max(160, platzUnten) + 'px'; }
      else { box.style.bottom = (window.innerHeight - r.top + 6) + 'px'; box.style.maxHeight = (r.top - 18) + 'px'; }
    }
    const an = box.querySelector('.wo.an'); if (an) an.scrollIntoView({ block: 'center' });
  });
  sel.after(k); sync(); sel._wahl = k; return k;
};
const fueM3Schrift = () => {
  if (document.getElementById('fue-m3-schrift')) return;
  const st = document.createElement('style'); st.id = 'fue-m3-schrift';
  // Schrift neben der Handy-App, von der Integration unter /todo_app/app ausgeliefert
  const schrift = '/todo_app/app/fonts/roboto-flex.woff2';
  st.textContent = `@font-face{font-family:'Roboto Flex';src:url('${schrift}') format('woff2');font-weight:400 900;font-stretch:100% 125%;font-display:swap}`;
  document.head.appendChild(st);
};
const FUE_M3_BASIS = `
  :host{--m-sf:#111111;--m-sfl:#1a1c20;--m-sfc:#1e2024;--m-sfh:#292a2f;--m-sfhh:#33353a;--m-on:#e3e2e6;--m-onv:#c4c6d0;--m-ol:#8e9099;--m-olv:#44474e;
    --m-p:#a6c8ff;--m-onp:#003061;--m-pc:#00468a;--m-onpc:#d5e3ff;--m-sc:#3d4758;--m-onsc:#d8e3f8;--m-tc:#ffb68d;--m-ontc:#542200;--m-err:#ffb4ab;--m-tcc:#6e3a12;--m-ontcc:#ffdbc9;--m-stern:#ffb68d;
    --m-rgbp:166,200,255;--m-rgbon:227,226,230;--m-feder:cubic-bezier(.34,1.56,.64,1);--m-errc:#93000a;--m-onerrc:#ffdad6;
    --m-scrim:rgba(0,0,0,.32);--m-sch1:0 1px 3px rgba(0,0,0,.5);--m-sch2:0 3px 10px rgba(0,0,0,.45);--m-sch3:0 6px 20px rgba(0,0,0,.45);--m-schatten:var(--m-sch3);
    --m-hl:32px;--m-hs:24px;--m-tl:22px;--m-tm:16px;--m-bl:16px;--m-bm:14px;--m-bs:12px;--m-ll:14px;--m-lm:12px;--m-ls:11px;
    --primary-color:var(--m-p);--rgb-primary-color:var(--m-rgbp);--text-primary-color:var(--m-onp);--primary-text-color:var(--m-on);--secondary-text-color:var(--m-onv);
    --secondary-background-color:var(--m-sfc);--card-background-color:var(--m-sfl);--primary-background-color:var(--m-sf);--divider-color:var(--m-olv);
    --green-color:var(--m-p);--rgb-green-color:var(--m-rgbp);--red-color:var(--m-err);--amber-color:var(--m-stern);--rgb-primary-text-color:var(--m-rgbon);
    --input-fill-color:var(--m-sfh);--input-idle-line-color:transparent;--ha-card-border-radius:24px;--warning-color:var(--m-tc);
    font-family:'Roboto Flex',Roboto,system-ui,sans-serif;color:var(--m-on)}
  :host([hell]){--m-sf:#f9f9ff;--m-sfl:#f3f3fa;--m-sfc:#ededf4;--m-sfh:#e7e8ee;--m-sfhh:#e1e2e9;--m-on:#191c20;--m-onv:#44474e;--m-ol:#74777f;--m-olv:#c4c6d0;
    --m-p:#2d5da1;--m-onp:#ffffff;--m-pc:#d5e3ff;--m-onpc:#001b3c;--m-sc:#d8e3f8;--m-onsc:#111c2b;--m-tc:#ffdbc9;--m-ontc:#331200;--m-err:#ba1a1a;--m-tcc:#ffdbc9;--m-ontcc:#331200;--m-stern:#b25d1d;
    --m-rgbp:45,93,161;--m-rgbon:25,28,32;--m-errc:#ffdad6;--m-onerrc:#410002;
    --m-sch1:0 1px 2px rgba(0,0,0,.2);--m-sch2:0 2px 8px rgba(0,0,0,.16);--m-sch3:0 4px 14px rgba(0,0,0,.16)}
  button,input,select,textarea{font-family:inherit}
  .cb path{stroke:var(--m-onp)}
  .ok .cb,.ok > .cb,.it.ok .cb,.sub.ok .cb,.dkopf.ok .cb,.t.ok .cb{border:none !important;border-radius:0 !important;background:var(--m-p) !important;-webkit-mask:${FUE_M3_KEKS} center/100% 100% no-repeat;mask:${FUE_M3_KEKS} center/100% 100% no-repeat}
  .tick .cb{animation:fue-m3-keks .3s var(--m-feder) !important}
  @keyframes fue-m3-keks{0%{transform:rotate(-60deg) scale(.55)}100%{transform:rotate(0) scale(1)}}
  .tick{background:rgba(var(--m-rgbp),.18) !important}
  @media (prefers-reduced-motion: reduce){.tick .cb{animation:none !important}}
  .nm span.sync,.mt span.sync{display:inline-flex;align-items:center;gap:3px;margin-left:6px;padding:0 7px 0 5px;border-radius:8px;font-size:11px;font-weight:500;line-height:18px;white-space:nowrap;vertical-align:middle;background:var(--m-tcc);color:var(--m-ontcc);--mdc-icon-size:13px}
  .mt span.sync{margin-left:0}
  /* Zustandsebenen (8 % Hover, 10 % Fokus und Druck) und Fokusring für alles Bedienbare */
  :is(.it,.t,.tab,.chp,.knopf,.lb,.fab,.li,.wo,.mehr,.zw,.wkopf,.vplus,.och,.chip,.pa,.fil .av,.fl,.tk,.nlb,.wahlk,.stk,.kmb,.menuk,.rk,.vtext,.stern,.eweg){position:relative}
  :is(.it,.t,.tab,.chp,.knopf,.lb,.fab,.li,.wo,.mehr,.zw,.wkopf,.vplus,.och,.chip,.pa,.fil .av,.fl,.tk,.nlb,.wahlk,.stk,.kmb,.menuk,.rk,.vtext,.stern,.eweg)::before{content:'';position:absolute;inset:0;border-radius:inherit;background:currentColor;opacity:0;pointer-events:none;transition:opacity .15s}
  @media (hover:hover){:is(.it,.t,.tab,.chp,.knopf,.lb,.fab,.li,.wo,.mehr,.zw,.wkopf,.vplus,.och,.chip,.pa,.fil .av,.fl,.tk,.nlb,.wahlk,.stk,.kmb,.menuk,.rk,.vtext,.stern,.eweg):hover::before{opacity:.08}}
  :is(.it,.t,.tab,.chp,.knopf,.lb,.fab,.li,.wo,.mehr,.zw,.wkopf,.vplus,.och,.chip,.pa,.fil .av,.fl,.tk,.nlb,.wahlk,.stk,.kmb,.menuk,.rk,.vtext,.stern,.eweg):is(:focus-visible,:active)::before{opacity:.1}
  :is(button,a,select,[role="button"],[role="checkbox"],[tabindex]):focus-visible{outline:2px solid var(--m-p);outline-offset:2px}
  .wr :is(.t,.it):focus-visible{outline-offset:-2px}
  /* größere Trefferfläche bei kleinen Bedienelementen (48 px) */
  :is(.mehr,.pa,.fil .av,.fl,.eweg,.x,.ox,.stern,.griff,.cb,.och)::after{content:'';position:absolute;inset:auto;left:50%;top:50%;width:max(100%,48px);height:max(100%,48px);transform:translate(-50%,-50%)}
  .sub :is(.cb,.x,.griff)::after{height:32px}
  :is(.x,.ox,.griff){position:relative}
`;
const FUE_M3_LISTEN = `
  :host{background:var(--m-sf)}
  ha-card{background:var(--m-sf) !important}
  .w{min-height:calc(100vh - var(--header-height, 56px))}
  /* App: die Leiste oben (fest, --abh) steht über dem Polster der Karte; mit ihr zusammen genau eine Bildschirmhöhe, damit
     wenig Inhalt nicht rollt */
  ha-card.app .w{min-height:calc(100vh - var(--abh, 60px))}
  .w{grid-template-columns:300px minmax(0,1fr);gap:12px;padding:12px;box-sizing:border-box}
  ha-card{--wrand:12px}
  /* Eigene Seite (Panel), breit: Titelzeile der Liste und Seitenleiste bleiben beim Scrollen stehen, nur die Liste
     rollt (Milan 21.12.2026). Der Schatten deckt den Rand über der Titelzeile ab, damit dort nichts durchscheint. */
  @media (min-width:721px){
    ha-card.app{--wrand:20px}
    :host([seite]) .haupt > .kopf{position:sticky;top:var(--wrand);z-index:4;background:var(--m-sf);box-shadow:0 calc(-1 * var(--wrand)) 0 var(--m-sf)}
    :host([seite]) ha-card:not(.app) .nav{position:sticky;top:var(--wrand);max-height:calc(100vh - 2 * var(--wrand));box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
  }
  .rb{position:fixed;top:0;right:3px;width:4px;z-index:4;pointer-events:none;opacity:0;transition:opacity .3s}
  .rb.an{opacity:1;transition:opacity .12s}
  .rb i{display:block;width:4px;border-radius:2px;background:var(--m-onv);opacity:.55;will-change:transform}
  .w.mitdet{grid-template-columns:300px minmax(0,1fr)}
  .nav{background:var(--m-sfl);border-right:none;border-radius:28px;padding:16px 12px;align-self:start;gap:2px}
  .me{font-size:12px;padding:4px 8px 14px;gap:12px}
  .me .av{width:40px;height:40px;border-radius:14px;font-size:16px;font-weight:800}
  .li{min-height:44px;box-sizing:border-box;padding:8px 16px;gap:14px;border-radius:22px;font-size:14px;font-weight:500;line-height:1.25;transition:background-color .25s var(--m-feder)}
  .li>span{flex:1;min-width:0;overflow:hidden;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
  .li:hover{background:rgba(var(--m-rgbon),.08)}
  .li.an{background:var(--m-sc);color:var(--m-onsc);font-weight:700}
  .li.an ha-icon,.li.an i{color:var(--m-onsc)}
  .li ha-icon{--mdc-icon-size:22px;color:var(--m-onv)}
  .li i{font-size:12px;font-weight:600;color:var(--m-onv)}
  .trenn{background:var(--m-olv);margin:10px 16px}
  .gh{font-size:12px;font-weight:600;letter-spacing:.1px;text-transform:none;padding:10px 16px 4px;color:var(--m-onv)}
  .ogr{background:var(--m-sfc);border-radius:24px;padding:2px 0 4px;margin:4px 0}
  .ogr.zu{background:transparent}
  .ogr .li:not(.ordner){min-height:40px;font-size:14px}
  .neu{min-height:48px;display:flex;align-items:center;gap:10px;border-radius:24px;padding:0 16px;font-weight:700;color:var(--m-p)}
  .li.neu{background:transparent}
  .appdl{border-top:none;border-radius:20px;padding:10px 16px}
  .nav .ver{margin-top:auto;padding:20px 16px 4px;font-size:11px;line-height:16px;color:var(--m-onv);opacity:.6;user-select:text}
  .chp.appchip{gap:6px;background:var(--m-pc);color:var(--m-onpc);text-decoration:none;font-weight:600;--mdc-icon-size:18px}
  .nav .appdl.appand{display:flex;margin-top:10px;min-height:48px;box-sizing:border-box;background:var(--m-pc);color:var(--m-onpc);border-radius:24px;padding:0 16px;gap:12px;font-size:14px;font-weight:600;--mdc-icon-size:20px}
  .appban{background:var(--m-pc);color:var(--m-onpc);border-radius:28px;padding:16px 18px}
  .appban .abt,.appban .abt b{color:var(--m-onpc)}
  .appban .abk .abi{background:var(--m-p);color:var(--m-onp);border-radius:20px}
  .haupt{padding:20px 20px 28px}
  .kopf{gap:6px;margin-bottom:0;flex-wrap:wrap}
  .kopf b{font-size:45px;line-height:52px;font-weight:800;font-variation-settings:'wdth' 118;letter-spacing:-.4px;min-width:0}
  .kopf b{display:flex;align-items:center;gap:12px;flex:1 1 auto}
  .kopf b .emo{width:auto;--mdc-icon-size:40px !important;margin-right:0 !important;vertical-align:0 !important;color:var(--m-onv);flex:none;font-size:36px;line-height:1}
  .datum{font-size:14px;line-height:20px;color:var(--m-onv);margin:0 0 14px}
  /* über dem Schatten der stehenden Titelzeile (:host([seite]) .haupt > .kopf), der sonst die Zeile verdeckt */
  .datum.vor-kopf{margin:0 0 2px;position:relative;z-index:5}
  .knopf{height:40px;min-width:40px;padding:0 14px;border-radius:20px;background:var(--m-sfh);color:var(--m-on);font-size:14px;font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:6px;--mdc-icon-size:20px;transition:border-radius .3s var(--m-feder),background-color .2s}
  .knopf:active{border-radius:12px}
  .knopf.vbk.an{outline:none;background:var(--m-p);color:var(--m-onp)}
  .chips{gap:4px;padding:12px 16px 4px}
  .chp{height:36px;box-sizing:border-box;display:flex;align-items:center;padding:0 14px;border-radius:8px;background:var(--m-sfh);font-size:14px;font-weight:500}
  .chp.an{outline:none;background:var(--m-p);color:var(--m-onp);border-radius:18px;font-weight:700}
  .fort{background:var(--m-pc);color:var(--m-onpc);border-radius:28px;padding:18px 20px 16px;margin:16px 0 18px;display:flex;flex-direction:column;gap:12px}
  .fort .fz{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
  .fort b{font-size:22px;line-height:28px;font-weight:700;font-variation-settings:'wdth' 112}
  .fort .fz span{font-size:12px;color:var(--m-p)}
  .fort{position:relative}
  .fort .flut{position:absolute;inset:0;border-radius:inherit;background:var(--m-p);opacity:0;pointer-events:none}
  .fort .fz,.fort .wl{position:relative}
  .fort b{display:block;min-width:0;position:relative}
  .fort .fz .alt{position:absolute;pointer-events:none}
  .fort .fz b span{display:inline-block;transform-origin:0 60%;white-space:nowrap;font-size:inherit;color:inherit}
  .fort .fz .rest{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;position:relative}
  .fort .ziel-ic{display:none;--mdc-icon-size:18px;color:var(--m-p)}
  .fort.fin .ziel-ic{display:inline-flex}
  .fort .wl{height:20px}
  .fort .wl svg{display:block;width:100%;height:20px;overflow:visible}
  .fort .wl svg .ak,.fort .wl svg .pp{stroke:var(--m-p);stroke-width:5;transition:stroke .4s ease-in-out}
  .fort .wl svg .tr{stroke:rgba(var(--m-rgbp),.28);stroke-width:5}
  .fort .funken{position:absolute;inset:0;pointer-events:none}
  .fort .funken i{position:absolute;display:block}
  .fort b,.fort .fz .rest,.fort .fz .rest span,.fort .ziel-ic{transition:color .4s ease-in-out}
  .fort.voll b,.fort.voll .fz .rest,.fort.voll .fz .rest span,.fort.voll .ziel-ic{color:var(--m-onp)}
  .fort.voll .wl svg .ak,.fort.voll .wl svg .pp{stroke:var(--m-onp)}
  .fort.voll b,.fort.voll .fz .rest,.fort.voll .fz .rest span,.fort.voll .ziel-ic,.fort.voll .wl svg .ak,.fort.voll .wl svg .pp{transition-delay:.3s}
  .vor{background:var(--m-sfc);border-radius:24px;padding:14px 16px 10px;margin:0 0 16px}
  .vz{border-bottom-color:var(--m-olv)}
  .vplus{border:none;background:var(--m-sfh);width:40px;height:40px}
  .add{background:var(--m-sfh) !important;border:none !important;border-radius:24px !important;min-height:64px;box-sizing:border-box;padding:8px 8px 8px 22px !important;box-shadow:none !important;margin-bottom:18px}
  .add:focus-within{outline:2px solid var(--m-p)}
  .add input{font-size:16px !important}
  .add > button,.add button:last-of-type{background:var(--m-tc);color:var(--m-ontc);border-radius:16px;height:48px;min-width:48px;font-weight:500}
  .add .opt{padding:6px 0 4px;gap:4px}
  .add .och{height:32px;box-sizing:border-box;border-radius:8px;border-color:var(--m-olv);font-size:14px;color:var(--m-onv)}
  .add .och.an{background:var(--m-sc);border-color:transparent;color:var(--m-onsc)}
  .add .omen{background:var(--m-sfc);border:none;border-radius:16px;padding:8px 0}
  .add.unten{box-shadow:var(--m-schatten) !important}
  .wr{margin:1px 0;border-radius:6px}
  .wr:not(.wr + .wr):not(.det + .wr){border-top-left-radius:24px;border-top-right-radius:24px}
  .wr:not(:has(+ .wr)):not(:has(+ .det + .wr)){border-bottom-left-radius:24px;border-bottom-right-radius:24px}
  .wbg{inset:0;border-radius:inherit}
  .t{background:var(--m-sfc);border:none;border-radius:inherit;padding:12px 12px 12px 16px;gap:14px;min-height:60px;align-items:center;margin:0}
  .t.sel{background:var(--m-sc)}
  .t.sel .tt{color:var(--m-onsc);font-weight:600}
  .cb{width:26px;height:26px;border-color:var(--m-ol)}
  .tt{font-size:16px;line-height:22px}
  .mt{font-size:12px;line-height:16px;gap:2px 8px;margin-top:3px;color:var(--m-onv)}
  .tg{border-radius:8px;padding:1px 8px;background:var(--m-sc);color:var(--m-onsc);font-size:11px}
  .st{font-size:20px}.st.an{color:var(--m-stern)}
  .leer{color:var(--m-onv);padding:36px 0}
  .hin{border-radius:12px}
  .w > .det{top:calc(var(--header-height, 56px) + 12px);right:12px;bottom:12px;background:var(--m-sfc);border-left:none;border-radius:28px;box-shadow:var(--m-schatten);padding:20px 22px 24px}
  .w.mitdet > .haupt{padding-right:calc(var(--detb, 340px) + 28px)}
  .w.ueber.mitdet > .haupt{padding-right:16px}
  .w.ueber > .det{left:calc(var(--detl, 220px) + 4px)}
  .me{position:relative}
  .me .av.einstk{cursor:pointer}
  .einst{position:absolute;left:0;right:0;top:52px;z-index:30;background:var(--m-sfh);color:var(--m-on);border-radius:16px;box-shadow:var(--m-schatten);padding:10px 14px 12px}
  .einst .eh{font-size:12px;font-weight:600;color:var(--m-onv);margin-bottom:6px}
  .einst .ez{display:flex;align-items:center;justify-content:space-between;gap:16px;font-size:14px;min-height:36px;cursor:pointer}
  .einst input{appearance:none;-webkit-appearance:none;margin:0;flex:none;width:44px;height:26px;border-radius:13px;background:var(--m-sfh);border:2px solid var(--m-ol);box-sizing:border-box;position:relative;cursor:pointer;transition:background-color .2s,border-color .2s}
  .einst input::after{content:'';position:absolute;left:4px;top:50%;width:14px;height:14px;margin-top:-7px;border-radius:50%;background:var(--m-ol);transition:left .2s var(--m-feder),width .2s,height .2s,margin .2s,background-color .2s}
  .einst input:checked{background:var(--m-p);border-color:var(--m-p)}
  .einst input:checked::after{left:20px;width:18px;height:18px;margin-top:-9px;background:var(--m-onp)}
  .einst input:focus-visible{outline:2px solid var(--m-p);outline-offset:2px}
  @media (min-width:721px){
    .w,.w.mitdet{grid-template-columns:284px minmax(0,1fr)}
    .nav{padding:12px 10px}
    .me{padding:2px 6px 10px;gap:10px}
    .me .av{width:34px;height:34px;border-radius:12px;font-size:16px}
    .einst{top:44px}
    .li{min-height:38px;padding:7px 14px;gap:12px;font-size:14px;border-radius:19px}
    .li ha-icon{--mdc-icon-size:20px}
    .li i{font-size:12px}
    .trenn{margin:8px 14px}
    .neu{min-height:40px;padding:0 14px;font-size:14px}
    .haupt{padding:14px 16px 24px}
    .kopf b{font-size:32px;line-height:40px;letter-spacing:-.2px}
    .kopf b .emo{--mdc-icon-size:30px !important;font-size:28px}
    .datum{font-size:14px;line-height:20px;margin:0 0 10px}
    .knopf{height:34px;min-width:34px;padding:0 12px;font-size:14px;--mdc-icon-size:20px}
    .fort{border-radius:20px;padding:12px 16px 12px;margin:12px 0 12px;gap:8px}
    .fort b{font-size:16px;line-height:24px}
    .fort .fz span{font-size:12px}
    .vor{border-radius:20px;padding:10px 14px 8px;margin:0 0 12px}
    .add{min-height:50px;padding:5px 5px 5px 18px !important;border-radius:18px !important;margin-bottom:12px}
    .add > button,.add button:last-of-type{height:40px;min-width:40px;border-radius:13px;--mdc-icon-size:22px}
    .add .och{height:28px;font-size:12px}
    .wr:not(.wr + .wr):not(.det + .wr){border-top-left-radius:18px;border-top-right-radius:18px}
    .wr:not(:has(+ .wr)):not(:has(+ .det + .wr)){border-bottom-left-radius:18px;border-bottom-right-radius:18px}
    .t{padding:7px 10px 7px 14px;gap:12px;min-height:46px}
    .cb{width:22px;height:22px}
    .tt{font-size:14px;line-height:20px}
    .mt{font-size:12px;line-height:16px;margin-top:2px}
    .w > .det{padding:16px 18px 20px}
    .det .dzu{width:38px;height:38px;top:12px;right:12px}
    .dkopf{margin:2px 46px 12px 0}
    .dl{margin:14px 0 6px}
    .det input,.det textarea,.det select{font-size:14px;padding:9px 12px !important;border-radius:14px}
    .det select{height:40px;background-position:calc(100% - 18px) 17px,calc(100% - 13px) 17px}
    .sub{padding:6px 0;font-size:14px}
    .sub .cb{width:20px;height:20px}
    .tk{height:40px}
    .dfuss{margin-top:14px}
  }
  @media (min-width:721px){
    ha-card.app .w{padding:20px;gap:16px}
    ha-card.app .nav{position:sticky;top:20px;height:calc(100vh - 40px);box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
    ha-card.app .w > .det{top:20px;right:20px;bottom:20px}
    ha-card.app .w.mitdet > .haupt{padding-right:calc(var(--detb, 340px) + 36px)}
    ha-card.app .det .dgriff{top:20px;bottom:20px;right:calc(var(--detb, 340px) + 16px)}
  }
  .dhandle{display:none}
  .det .dgriff{top:calc(var(--header-height, 56px) + 12px);bottom:12px;right:calc(var(--detb, 340px) + 8px)}
  .det .dzu{background:var(--m-sfh);width:44px;height:44px;top:16px;right:16px}
  .det input,.det textarea,.det select{background:var(--m-sfh);border:none !important;border-radius:16px;padding:12px 14px !important;font-size:14px}
  .det input:focus,.det textarea:focus,.det select:focus{outline:2px solid var(--m-p)}
  .det .dkopf .titel,.det .dkopf .titel:focus{outline:none;border-radius:0;box-shadow:none;transition:box-shadow .15s}
  .det .dkopf .titel:focus{box-shadow:inset 0 -2px 0 var(--m-p)}
  .det select{background-position:calc(100% - 18px) 21px,calc(100% - 13px) 21px;height:48px}
  .dkopf{margin:4px 54px 16px 0;gap:12px;align-items:flex-start}
  .dkopf > .cb{flex:none;margin-top:6px}
  .az{display:flex;align-items:center;gap:12px;min-height:56px;box-sizing:border-box;padding:6px 4px 6px 8px;background:var(--m-sfh);border-radius:6px;margin-bottom:2px;position:relative;overflow:hidden;cursor:pointer;transition:opacity .2s}
  .az:first-child{border-top-left-radius:18px;border-top-right-radius:18px}
  .az:last-child{border-bottom-left-radius:18px;border-bottom-right-radius:18px;margin-bottom:0}
  .az:focus-visible{outline:2px solid var(--m-p);outline-offset:-2px}
  .az.weg{opacity:.35;pointer-events:none}
  .anhb{position:relative}
  .az .ab{flex:none;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:var(--m-sc);color:var(--m-onsc);overflow:hidden}
  .az .ab img{width:100%;height:100%;object-fit:cover}
  .az .at{flex:1;min-width:0}
  .az .at b{display:block;font-weight:500;font-size:14px;line-height:20px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .az .at span{display:block;font-weight:400;font-size:12px;line-height:16px;color:var(--m-onv)}
  .az .at span.f{color:var(--error-color,#dc2626)}
  .az .ak{flex:none;width:44px;height:44px;border:none;border-radius:50%;background:none;padding:0;display:flex;align-items:center;justify-content:center;color:var(--m-onv);cursor:pointer}
  .az .bal{position:absolute;left:0;bottom:0;height:3px;border-radius:2px;background:var(--m-p);transition:width .2s linear}
  .az.plus .ab{background:none;color:var(--m-p)}
  .az.plus .at b{color:var(--m-p)}
  .az.plus.aus{opacity:.6}
  .meld{position:fixed;z-index:30;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);box-sizing:border-box;width:max-content;max-width:min(560px,calc(100vw - 32px));padding:14px 20px;border-radius:16px;background:var(--m-on);color:var(--m-sf);font-size:14px;line-height:20px;font-weight:500;box-shadow:var(--m-schatten);pointer-events:none;animation:fue-meld .25s cubic-bezier(.2,0,0,1);transition:opacity .2s}
  .meld.zu{opacity:0}
  @keyframes fue-meld{from{opacity:0;transform:translate(-50%,16px)}}
  @media (max-width:720px){ha-card.nv:not(:has(.haupt > .det))~.meld{bottom:calc(100px + env(safe-area-inset-bottom,0px))}}
  .abl{position:fixed;z-index:9;display:flex;background:color-mix(in srgb,var(--m-sfc) 95%,transparent);pointer-events:none}
  .abl > div{flex:1;margin:14px;border:2.5px dashed var(--m-p);border-radius:22px;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center;text-align:center;color:var(--m-p)}
  .abl b{font-size:18px;color:var(--m-on)}
  .abl span{font-size:13px;color:var(--m-onv)}
  .det .dkopf .titel{flex:1 1 auto;min-width:0;width:auto;margin-right:0;font-size:22px;line-height:28px;font-weight:800;font-variation-settings:'wdth' 106;background:transparent !important;padding:4px 2px !important;display:block;resize:none;field-sizing:content;max-height:92px;overflow-y:auto;overflow-wrap:anywhere;scrollbar-width:none}
  .dl{font-size:14px;font-weight:700;color:var(--m-on);margin:20px 0 8px}
  .sbox{background:transparent;padding:0}
  .sub{border-bottom:none;padding:8px 0;font-size:14px}
  .sub .cb{width:22px;height:22px}
  .sub.neu{color:var(--m-p);font-weight:600}
  .tgl{gap:4px;margin-top:16px}
  .tk{border:none;background:var(--m-sfh);height:48px;border-radius:8px;font-weight:500;transition:border-radius .3s var(--m-feder),background-color .2s}
  .tgl .tk:nth-child(odd){border-radius:24px 8px 8px 24px}
  .tgl .tk:nth-child(even){border-radius:8px 24px 24px 8px}
  .tgl .tk:last-child:nth-child(odd){border-radius:24px}
  .tk.sonnig.an,.tk.wichtig.an{background:var(--m-p);color:var(--m-onp);border:none}
  .tk.sonnig.an ha-icon,.tk.wichtig.an ha-icon{color:var(--m-onp)}
  .tgc{border-radius:8px;background:var(--m-sc);color:var(--m-onsc)}
  .nvor{background:var(--m-sfh);border-radius:20px;padding:14px 16px}
  .dfuss{border-top:none;margin-top:20px;padding-top:0}
  .eweg{border-radius:20px}
  .mit .pp{border-radius:8px;border-color:var(--m-olv)}
  .mit .pp.an{background:var(--m-sc);border-color:transparent}
  .col{background:var(--m-sfc);border-radius:24px}
  .kc{background:var(--m-sfh);border-radius:16px}
  .nl .nlf{border-radius:32px}
  .nlb{height:40px;border-radius:20px;font-weight:600}
  .nlb.an{background:var(--m-p);color:var(--m-onp)}
  .sk input{background:var(--m-sfh);border:none;border-radius:28px;height:56px;padding:0 20px}
  .dl{font-size:12px;font-weight:600;color:var(--m-onv);margin:12px 0 5px}
  .det input,.det textarea,.det select{padding:8px 12px !important;font-size:14px;border-radius:12px}
  .det select{height:40px;background-position:calc(100% - 18px) 17px,calc(100% - 13px) 17px}
  .tk{height:40px}
  .tgl{margin-top:10px}
  .tgl .tk:nth-child(odd){border-radius:20px 8px 8px 20px}
  .tgl .tk:nth-child(even){border-radius:8px 20px 20px 8px}
  .tgl .tk:last-child:nth-child(odd){border-radius:20px}
  .sub{padding:5px 0}
  .nvor{padding:10px 12px;border-radius:14px}
  .nleiste{gap:1px}.nleiste button{width:32px;height:32px;--mdc-icon-size:20px}.nleiste .tr{margin:0 3px}
  .nlink .f,.nlink .ok{height:40px}
  .dfuss{margin-top:12px}
  .netz{display:inline-flex;align-items:center;gap:6px;height:32px;box-sizing:border-box;padding:0 12px 0 10px;border-radius:16px;background:var(--m-sc);color:var(--m-onsc);font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;--mdc-icon-size:18px}
  .netz.off{background:var(--m-tcc);color:var(--m-ontcc)}
  .netz[hidden]{display:none}
  .me .netz{margin-left:auto;max-width:190px}
  .me .knopf.stk{margin-left:auto;flex:none;width:40px;height:40px;min-width:40px;padding:0;border:0;border-radius:20px;background:var(--m-sfh);color:var(--m-onv);cursor:pointer;--mdc-icon-size:22px}
  .me .netz:not([hidden])+.knopf.stk{margin-left:8px}
  .me .knopf.stk:active{border-radius:12px}
  .me .knopf.stk.an{background:var(--m-sc);color:var(--m-onsc)}
  .appbar .netz{margin-left:4px;max-width:calc(100vw - 190px)}
  .appbar .netz span{overflow:hidden;text-overflow:ellipsis}
  .det select.versteckt{display:none}
  .wahlk{width:100%;height:40px;box-sizing:border-box;border:none;border-radius:12px;background:var(--m-sfh);color:var(--m-on);font-size:14px;display:flex;align-items:center;gap:8px;padding:0 8px 0 12px;text-align:left;cursor:pointer;--mdc-icon-size:18px}
  .wahlk .wt{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .wahlk .emo{width:auto;color:var(--m-onv)}
  .wahlk .wp{color:var(--m-onv);--mdc-icon-size:22px}
  .wahl-s{position:fixed;inset:0;z-index:30;background:var(--m-scrim);animation:fue-m3-schleier .2s ease-out}
  .wahl::-webkit-scrollbar{display:none}
  .wahl{position:fixed;z-index:31;box-sizing:border-box;scrollbar-width:none;background:var(--m-sfc);border-radius:20px;box-shadow:var(--m-schatten);padding:8px;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:2px;animation:fue-m3-auf .22s cubic-bezier(.2,.9,.25,1)}
  .wahl.unten{left:0;right:0;bottom:0;max-height:72vh;border-radius:28px 28px 0 0;padding:0 12px calc(16px + env(safe-area-inset-bottom, 0px));animation:fue-m3-blatt .32s cubic-bezier(.2,.9,.25,1)}
  .wgriff{flex:none;width:36px;height:4px;border-radius:2px;background:var(--m-ol);margin:12px auto 10px}
  .wg{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;color:var(--m-onv);padding:12px 14px 4px;--mdc-icon-size:16px}
  .wg .emo{width:auto;color:var(--m-onv)}
  .wo{flex:none;display:flex;align-items:center;gap:12px;min-height:48px;box-sizing:border-box;padding:0 14px;border:none;border-radius:24px;background:none;color:var(--m-on);font-size:16px;text-align:left;cursor:pointer;--mdc-icon-size:20px}
  .wo:hover{background:rgba(var(--m-rgbon),.08)}
  .wo span{flex:1;min-width:0}
  .wo .emo{width:auto;color:var(--m-onv)}
  .wo.kind{padding-left:30px;min-height:44px;font-size:14px}
  .wo.an{background:var(--m-sc);color:var(--m-onsc);font-weight:600}
  .wo.an .emo,.wo .wh{color:var(--m-onsc)}
  @keyframes fue-m3-auf{from{opacity:0;transform:scale(.96)}}
  .appbar{padding:12px 12px 0 8px}
  .appbar .menuk{width:48px;height:48px}
  .appbar .abk .knopf{background:transparent}
  .schleier{background:var(--m-scrim)}
  .leiste{display:none}
  @media (max-width:720px){
    ha-card.nv .leiste{display:flex;justify-content:center;position:fixed;left:16px;right:16px;bottom:calc(20px + env(safe-area-inset-bottom, 0px));z-index:6;gap:12px;align-items:center}
    ha-card.nv .leiste{transition:transform .38s cubic-bezier(.2,0,0,1) .1s,opacity .28s .1s}
    ha-card.nv.eingeben .leiste,ha-card.nv.menu .leiste{transform:translate3d(0,calc(100% + 48px),0);opacity:0;pointer-events:none;transition:transform .24s cubic-bezier(.3,0,.8,.15),opacity .18s}
    ha-card.nv .add.unten{transition:opacity .24s,transform .28s cubic-bezier(.2,0,0,1)}
    ha-card.nv:not(.eingeben) .add.unten{opacity:0;transform:translate3d(0,18px,0) scale(.97);pointer-events:none;transition:opacity .18s,transform .22s}
    ha-card.nv .add.unten.tw{opacity:0 !important;transform:translate3d(0,18px,0) scale(.97) !important;transition:none !important}
    .lp{flex:0 1 auto;min-width:0;height:64px;box-sizing:border-box;border-radius:32px;background:var(--m-sfh);display:flex;align-items:center;gap:4px;padding:0 8px;box-shadow:var(--m-schatten)}
    .lb{height:48px;min-width:48px;flex:none;border:none;border-radius:24px;background:none;color:var(--m-onv);display:flex;align-items:center;justify-content:flex-start;gap:8px;padding:0 12px;font-size:14px;font-weight:600;cursor:pointer;touch-action:manipulation;--mdc-icon-size:24px;transition:background-color .25s,color .25s;-webkit-tap-highlight-color:transparent}
    .lb.an{background:var(--m-sc);color:var(--m-onsc);padding:0 16px 0 12px;--mdc-icon-size:22px;min-width:0}
    .lb ha-icon,.lb span{flex:none}
    .lb:not(.an,.geht) span{display:none}
    .lb span{max-width:92px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .fab{flex:none;width:64px;height:64px;border:none;border-radius:20px;background:var(--m-tc);color:var(--m-ontc);display:flex;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;--mdc-icon-size:28px;box-shadow:var(--m-schatten);transition:border-radius .3s var(--m-feder)}
    .fab:active{border-radius:32px}
    .w,.w.mitdet{padding:0;gap:0;grid-template-columns:minmax(0,1fr)}
    .w > .det{position:static;width:auto;max-width:none;box-shadow:none;border-radius:0;background:transparent;padding:14px 16px}
    .w.mitdet > .haupt{padding-right:16px}
    .haupt{padding:8px 16px 28px}
    .kopf b{font-size:32px;line-height:40px;hyphens:auto;-webkit-hyphens:auto}
    .kopf b .emo{--mdc-icon-size:30px !important;font-size:28px}
    .wr:has(.t.sel){border-radius:6px}
    .t.sel{border-radius:inherit}
    .haupt > .det{position:fixed;left:0;right:0;bottom:0;top:auto;width:auto;max-height:calc(100% - 64px - env(safe-area-inset-top, 0px));box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;z-index:21;margin:0;background:var(--m-sfc);border:none;border-radius:28px 28px 0 0;padding:10px 20px calc(24px + env(safe-area-inset-bottom, 0px));box-shadow:var(--m-sch2);animation:fue-m3-blatt .4s cubic-bezier(.2,.9,.25,1)}
    .haupt > .det{padding-top:0}
    .haupt > .det::-webkit-scrollbar{display:none}
    .haupt > .det .dhandle{display:flex;justify-content:center;align-items:flex-start;padding-top:12px;box-sizing:border-box;position:sticky;top:0;z-index:2;height:54px;margin:0 -20px 0;background:var(--m-sfc);touch-action:none;cursor:grab}
    .haupt > .det .dhandle::after{content:'';width:36px;height:4px;border-radius:2px;background:var(--m-ol)}
    .haupt > .det .dkopf{display:flex !important;margin:0 56px 12px 0}
    .haupt > .det .dzu{display:flex !important;position:absolute;top:56px;right:16px;z-index:3}
    .haupt:has(> .det)::after{content:'';position:fixed;inset:0;background:var(--m-scrim);opacity:calc(1 - var(--zug, 0));z-index:20;animation:fue-m3-schleier .25s ease-out;transition:opacity var(--zugms, 0ms) var(--zugkurve, linear)}
    ha-card:has(.haupt > .det:not(.zu)) .add.unten{display:none}
    ha-card.nv .leiste{transition:transform .4s cubic-bezier(.2,0,0,1),opacity .3s}
    ha-card.nv:has(.haupt > .det) .leiste{transform:translate3d(0,calc(100% + 48px),0);opacity:0;pointer-events:none;transition:none}
    ha-card.nv:has(.haupt > .det.zu) .leiste{transform:none;opacity:1;transition:transform .4s cubic-bezier(.2,0,0,1) .06s,opacity .25s .06s}
    @keyframes fue-m3-blatt{from{transform:translateY(100%)}to{transform:none}}
    @keyframes fue-m3-schleier{from{opacity:0}}
    @media (prefers-reduced-motion: reduce){.haupt > .det,.haupt:has(> .det)::after{animation:none}}
    .add.unten{left:16px;right:16px;bottom:calc(20px + env(safe-area-inset-bottom, 0px))}
    /* Platz unter dem letzten Eintrag: Leiste unten (84 px) plus 24 px Luft, nicht mehr, sonst rollt eine Liste, die
       ganz zu sehen ist (Milan 21.12.2026). Einkauf genauso (:host([leiste]) ha-card) */
    .haupt.voll{padding-bottom:104px}
    ha-card.app .kopf{display:flex}
    ha-card.app .appbar .abt{opacity:0;transition:opacity .2s}
    ha-card.app{display:block;padding-top:var(--abh, 60px)}
    ha-card.app .appbar{position:fixed;top:0;left:0;right:0;z-index:5;box-sizing:border-box;background:var(--m-sf);transition:background-color .2s}
    ha-card.app.gerollt .appbar .abt{opacity:1}
    ha-card.nv .nav{background:var(--m-sfl);border-radius:0 28px 28px 0;padding:calc(env(safe-area-inset-top) + 16px) 12px 20px;align-self:stretch;height:auto}
    ha-card.nv .nav .li{padding-top:8px;padding-bottom:8px}
  }
  .rk{display:none}
  .appbar .abk .knopf.an{background:var(--m-sc);color:var(--m-onsc)}
  .add > button,.add button:last-of-type{display:flex;align-items:center;justify-content:center;--mdc-icon-size:26px}
  .mt > span:not(.sync){display:inline-flex;align-items:center;gap:3px;--mdc-icon-size:14px}
  .mt > span.nt{--mdc-icon-size:15px}
  .tt[tabindex]{border-radius:8px}
  .sonne{display:flex;align-items:center;justify-content:center;width:32px;height:32px;margin:-4px -4px -4px 0;padding:0;border-radius:16px;--mdc-icon-size:20px;font-size:0}
  .wbg .wl{display:flex;align-items:center;gap:6px;--mdc-icon-size:20px}
  .wbg.gruen{background:var(--m-p);color:var(--m-onp)}
  .wbg{font-size:var(--m-ll)}
  .add .och .ox{display:inline-flex;align-items:center;margin-left:2px;padding:0;--mdc-icon-size:14px}
  .zw{display:flex;align-items:center;gap:8px;min-height:48px;box-sizing:border-box;margin:16px 0 4px;padding:0 12px 0 8px;border-radius:24px;font-size:var(--m-ll);font-weight:600;color:var(--m-onv);cursor:pointer;--mdc-icon-size:22px;user-select:none}
  .zw .anz{min-width:24px;height:24px;padding:0 8px;box-sizing:border-box;border-radius:12px;background:var(--m-sfh);color:var(--m-on);font-size:var(--m-lm);display:inline-flex;align-items:center;justify-content:center}
  @media (min-width:721px){.zw{min-height:40px;margin:12px 0 4px}}
  /* Tablet: eingeklappte Navigationsschiene (M3 Expressive, statt Seitenleiste), per Knopf ausklappbar */
  @media (min-width:721px) and (max-width:1000px){
    .w,.w.mitdet{grid-template-columns:96px minmax(0,1fr)}
    .rk{display:flex;align-items:center;justify-content:center;flex:none;width:56px;height:56px;margin:0 0 4px;padding:0;border:none;border-radius:16px;background:none;color:var(--m-onv);cursor:pointer;--mdc-icon-size:24px}
    .w.breit .rk{margin-left:4px}
    .w:not(.breit) .nav{padding:8px 4px;align-items:center;gap:4px;border-radius:24px}
    .w:not(.breit) .me{flex-direction:column;padding:4px 0 8px;gap:6px}
    .w:not(.breit) .me .met,.w:not(.breit) .me .netz span{display:none}
    .w:not(.breit) .me .netz{padding:0 7px;max-width:none}
    .w:not(.breit) .me .knopf.stk{margin-left:0}
    .w:not(.breit) .einst{right:auto;width:280px}
    .w:not(.breit) .li{flex-direction:column;justify-content:center;gap:4px;width:84px;min-height:56px;padding:4px 0;border-radius:16px;background:none !important;color:var(--m-onv);font-size:var(--m-lm);font-weight:500;text-align:center}
    .w:not(.breit) .li::before{display:none}
    .w:not(.breit) .li > :first-child{flex:none;box-sizing:content-box;width:24px;height:24px;padding:4px 16px;border-radius:16px;--mdc-icon-size:24px;display:flex;align-items:center;justify-content:center;font-size:20px;transition:background-color .2s}
    .w:not(.breit) .li:hover > :first-child{background:rgba(var(--m-rgbon),.08)}
    .w:not(.breit) .li.an > :first-child{background:var(--m-sc);color:var(--m-onsc)}
    .w:not(.breit) .li.an{color:var(--m-on);font-weight:700}
    .w:not(.breit) .li > span{display:block;flex:none;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;-webkit-line-clamp:none}
    .w:not(.breit) .li > i,.w:not(.breit) .li .mini,.w:not(.breit) .gh,.w:not(.breit) .appdl,.w:not(.breit) .ordner .omk,.w:not(.breit) .ordner .pf,.w:not(.breit) .li .ng{display:none}
    .w:not(.breit) .trenn{width:56px;margin:6px auto}
    .w:not(.breit) .nav .ver{width:84px;padding:16px 0 4px;text-align:center;font-size:10px;line-height:14px}
    .w:not(.breit) .ogr{background:none;padding:0;margin:0;display:flex;flex-direction:column;align-items:center}
    .w:not(.breit) .okids{display:flex;flex-direction:column;align-items:center}
    .w.breit .nav{z-index:21;width:284px;box-sizing:border-box;box-shadow:var(--m-sch3)}
    ha-card:not(.app) .w.breit .nav{position:relative}
    .w.breit ~ .schleier{opacity:1;visibility:visible;transition:opacity .3s cubic-bezier(.2,0,0,1)}
  }
  /* Neue Liste / Liste bearbeiten: Beschriftung über den Chips, M3-Filterchips, Knöpfe mit Zuständen */
  .nl .mit,.nl .grw{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:4px 0 16px;font-size:var(--m-ll);color:var(--m-onv)}
  .nl .lbl{flex-basis:100%;margin:0 4px;font-size:var(--m-bs);line-height:16px;font-weight:600;color:var(--m-onv)}
  .nl .pp{position:relative;display:inline-flex;align-items:center;gap:8px;height:32px;box-sizing:border-box;padding:0 16px;border-radius:8px;border:1px solid var(--m-olv);background:none;color:var(--m-onv);font-size:var(--m-ll);line-height:20px;font-weight:500;cursor:pointer;--mdc-icon-size:18px}
  .nl .pp::before{content:'';position:absolute;inset:0;border-radius:inherit;background:currentColor;opacity:0;pointer-events:none;transition:opacity .15s}
  @media (hover:hover){.nl .pp:hover::before{opacity:.08}}
  .nl .pp:is(:focus-visible,:active)::before{opacity:.1}
  .nl .pp::after{content:'';position:absolute;left:0;right:0;top:50%;height:40px;transform:translateY(-50%)}
  .nl .pp > ha-icon{margin-left:-8px}
  .nl .pp .ja,.nl .pp.an .nein{display:none}
  .nl .pp.an .ja{display:inline-flex}
  .nl .pp.an{background:var(--m-sc);color:var(--m-onsc);border-color:transparent}
  .nl .pp.gneu{border-style:solid;color:var(--m-p)}
  .nl .mit:not(.grw) .pp{padding:0 16px 0 4px}
  .nl .mit .pp .av{width:24px;height:24px;font-size:var(--m-lm);opacity:1}
  .nl .nlh{margin:0 4px 16px;font-size:var(--m-bm);line-height:20px;color:var(--m-onv)}
  .nlb{display:inline-flex;align-items:center;gap:8px;padding:0 16px;color:var(--m-p);--mdc-icon-size:18px}
  .nlb.an{padding:0 24px}
  .nlb::after{content:'';position:absolute;left:0;right:0;top:50%;height:48px;transform:translateY(-50%)}
  .nlb:disabled{opacity:1;color:color-mix(in srgb,var(--m-on) 38%,transparent)}
  .nlb.an:disabled{background:color-mix(in srgb,var(--m-on) 12%,transparent)}
  .nlb.rot{color:var(--m-err);padding:0 16px 0 12px}
  .nlb.rot.an{background:#dc2626;color:#fff}
  .ogr .omen{background:var(--m-sfc);border:none;border-radius:16px;box-shadow:var(--m-sch2);padding:8px 0}
  .ogr .omen button{min-height:48px;padding:0 16px;gap:12px;color:var(--m-on);--mdc-icon-size:20px}
  @media (hover:hover){.ogr .omen button:hover{background:color-mix(in srgb,var(--m-on) 8%,transparent)}}
  .ogr .omen button.rot{color:var(--m-err)}
  :is(.ogr,.add) .omen button.rot.sicher,:is(.ogr,.add) .omen button.rot.sicher ha-icon{background:#dc2626;color:#fff}
`;
const FUE_M3_EINKAUF = `
  :host(:not([eingebettet])) ha-card{background:var(--fue-k-bg,var(--m-sfl));border-radius:var(--fue-k-r,24px);border:var(--fue-k-bw,1px) solid var(--fue-k-bc,var(--m-olv));box-shadow:var(--fue-k-sh,none);padding:16px}
  .hd{padding:2px 4px 12px;gap:4px}
  @media (min-width:721px){:host([seite]) .hd{position:sticky;top:var(--wrand,12px);z-index:4;background:var(--m-sf);box-shadow:0 calc(-1 * var(--wrand,12px)) 0 var(--m-sf)}}
  .hd b{font-size:var(--m-hl);line-height:40px;font-weight:800;font-variation-settings:'wdth' 118;letter-spacing:-.2px;min-width:0;hyphens:auto;-webkit-hyphens:auto}
  .hd b{display:flex;align-items:center;gap:12px;flex:1 1 auto}
  .hd b .emo{width:auto;--mdc-icon-size:30px !important;margin-right:0 !important;vertical-align:0 !important;color:var(--m-onv);flex:none;font-size:28px;line-height:1}
  .knopf{height:40px;min-width:40px;padding:0 14px;border-radius:20px;background:var(--m-sfh);color:var(--m-on);font-size:var(--m-ll);font-weight:500;display:inline-flex;align-items:center;justify-content:center;gap:6px;--mdc-icon-size:22px;transition:border-radius .3s var(--m-feder),background-color .2s}
  .knopf:active{border-radius:12px}
  .knopf.an{background:var(--m-p);color:var(--m-onp)}
  .hd .knopf.sym{width:40px;padding:0}
  .tabs{gap:4px;padding:0 0 14px}
  .tab{height:36px;box-sizing:border-box;display:flex;align-items:center;padding:0 14px;border:none;border-radius:8px;background:var(--m-sfh);color:var(--m-on);font-size:var(--m-ll);font-weight:500;transition:border-radius .3s var(--m-feder)}
  .tab.an{background:var(--m-p);color:var(--m-onp);border-radius:18px;font-weight:700}
  .tab i{opacity:.8;font-size:var(--m-lm)}
  .add{background:var(--m-sfh) !important;border:none !important;border-radius:24px !important;min-height:64px;box-sizing:border-box;padding:8px 8px 8px 22px !important;box-shadow:none !important}
  .add:focus-within{outline:2px solid var(--m-p)}
  .add input{font-size:var(--m-bl) !important}
  .add button{background:var(--m-tc);color:var(--m-ontc);border-radius:16px;height:48px;min-width:48px;display:flex;align-items:center;justify-content:center;--mdc-icon-size:26px}
  .hint{font-size:var(--m-bs);padding:4px 8px 10px}
  .fil{gap:8px;padding:0 6px 10px;font-size:var(--m-lm);color:var(--m-onv)}
  .fil .av{width:32px;height:32px;font-size:var(--m-ll);opacity:1}
  .fil .av:not(.an),.pa:not(.an):not(.alle){background:none !important;color:var(--m-onv);box-shadow:inset 0 0 0 2px var(--m-ol)}
  .grp{font-size:var(--m-tl);line-height:28px;font-weight:700;font-variation-settings:'wdth' 110;color:var(--m-on);margin:20px 4px 10px;gap:10px}
  .grp:after{display:none}
  .wr{margin:1px 0;border-radius:6px}
  .wr:not(.wr + .wr){border-top-left-radius:24px;border-top-right-radius:24px}
  .wr:not(:has(+ .wr)){border-bottom-left-radius:24px;border-bottom-right-radius:24px}
  .wr.auf{border-bottom-left-radius:0 !important;border-bottom-right-radius:0 !important;margin-bottom:0}
  .wr.auf > .it{border-radius:inherit}
  .wbg{inset:0;border-radius:inherit;font-size:var(--m-ll)}
  .wbg .wl{display:flex;align-items:center;gap:6px;--mdc-icon-size:20px}
  .wbg.gruen{background:var(--m-p);color:var(--m-onp)}
  .it{background:var(--m-sfc);border-left:none;border-radius:inherit;margin:0;min-height:60px;box-sizing:border-box;padding:12px 12px 12px 16px;gap:14px;font-size:var(--m-bl);line-height:22px}
  .wr > .it{border-radius:inherit}
  .cb{border-radius:50%;border-color:var(--m-ol)}
  .nm span,.sub{color:var(--m-onv)}
  .sub{font-size:var(--m-bs);line-height:16px;margin-top:2px}
  .nm .drf{--mdc-icon-size:18px;color:var(--m-err);margin:-2px 4px 0 0;vertical-align:middle}
  .mehr{flex:none;width:40px;height:40px;margin:-8px -6px -8px 0;padding:0;border-radius:20px;display:flex;align-items:center;justify-content:center;color:var(--m-onv);--mdc-icon-size:24px}
  .mehr ha-icon{transition:transform .25s var(--m-feder)}
  .wr.auf .mehr ha-icon{transform:rotate(180deg)}
  .it > .av{width:28px;height:28px;font-size:var(--m-lm)}
  .ed{background:var(--m-sfc);border:none;border-top:1px solid var(--m-olv);border-radius:0 0 24px 24px;margin:0 0 6px;padding:14px 16px 16px}
  .ed input,.ed select{background:var(--m-sfh);border:none !important;border-radius:14px;padding:10px 12px;font-size:var(--m-bl);height:44px}
  .ed input:focus,.ed select:focus{outline:2px solid var(--m-p)}
  .fd > span,.ft{font-size:var(--m-lm);font-weight:600;color:var(--m-onv)}
  .fuer{gap:8px;margin-top:10px}
  .pa{width:32px;height:32px;font-size:var(--m-lm);opacity:1;border:none}
  .pa.an:not(.alle){box-shadow:0 0 0 2px var(--m-sfc),0 0 0 4px var(--m-on)}
  .pa.alle{height:32px;padding:0 12px;border-radius:16px;background:var(--m-sfh);color:var(--m-on);font-size:var(--m-lm)}
  .pa.alle.an{background:var(--m-sc);color:var(--m-onsc)}
  .fl{height:40px;padding:0 14px;border-radius:20px;border-color:var(--m-olv);color:var(--m-onv);font-size:var(--m-ll);--mdc-icon-size:18px}
  .fl.an{background:var(--m-errc);color:var(--m-onerrc);border-color:transparent}
  .eweg{min-width:40px;height:40px;border-radius:20px;--mdc-icon-size:20px}
  .eweg .sk{font-size:var(--m-ll)}
  .chip{border-radius:8px;border-color:var(--m-olv);height:32px;padding:0 12px;font-size:var(--m-lm);display:inline-flex;align-items:center;gap:6px;box-sizing:border-box}
  .chip.an{background:var(--m-sc);border-color:transparent;color:var(--m-onsc)}
  .wkopf{display:flex;align-items:center;gap:8px;min-height:48px;box-sizing:border-box;margin:16px 0 4px;padding:0 4px 0 8px;border-radius:24px;font-size:var(--m-ll);font-weight:600;color:var(--m-onv);cursor:pointer;--mdc-icon-size:22px;user-select:none}
  .wkopf .anz{min-width:24px;height:24px;padding:0 8px;box-sizing:border-box;border-radius:12px;background:var(--m-sfh);color:var(--m-on);font-size:var(--m-lm);display:inline-flex;align-items:center;justify-content:center}
  .wkopf .sp{flex:1}
  .wkopf button{position:relative;height:40px;padding:0 12px;border:none;border-radius:20px;background:none;color:var(--m-p);font:inherit;font-size:var(--m-ll);font-weight:600;cursor:pointer}
  .stk{border-radius:20px;background:var(--m-sfc);border:none;padding:0 16px;min-height:48px;box-sizing:border-box;font-size:var(--m-ll);color:var(--m-onv);--mdc-icon-size:20px}
  .lkopf select{font-size:var(--m-hl);font-weight:800;font-variation-settings:'wdth' 116}
  .lkopf span{font-size:var(--m-bm)}
  .gross .it{min-height:68px;padding:16px 14px 16px 18px;font-size:var(--m-tl);line-height:28px}
  .gross .cb{width:30px;height:30px}
  .led .lz{background:var(--m-sfc);border-radius:20px}
  .led .zz{min-height:48px;box-sizing:border-box;padding:4px 8px 4px 6px}
  .led .zz b{font-size:var(--m-bl)}
  .led .griff{display:flex;align-items:center;letter-spacing:0;padding:4px;--mdc-icon-size:20px;color:var(--m-onv)}
  .led .stern{width:40px;height:40px;padding:0;border-radius:20px;display:flex;align-items:center;justify-content:center;color:var(--m-onv);--mdc-icon-size:22px}
  .led .stern.an{color:var(--m-stern)}
  .led .pf{display:flex;color:var(--m-onv);--mdc-icon-size:22px;transition:transform .25s var(--m-feder)}
  .led .lz.offen .pf{transform:rotate(180deg)}
  .led .ld label{font-size:var(--m-lm);font-weight:600;color:var(--m-onv)}
  .led input{background:var(--m-sfh);border:none;border-radius:12px;font-size:var(--m-bm);padding:10px 12px}
  .led .ab{background:var(--m-sfh);border-radius:12px;font-size:var(--m-bm);min-height:44px;box-sizing:border-box}
  .led .x{display:inline-flex;align-items:center;--mdc-icon-size:18px}
  .led .chip .x{--mdc-icon-size:16px}
  .st .k b{font-size:var(--m-tm)}
  .st .nav{font-size:var(--m-bm)}
  .st .nav button{width:40px;height:40px;padding:0;border-radius:20px;display:flex;align-items:center;justify-content:center;--mdc-icon-size:24px;color:var(--m-on)}
  .st .m div{background:var(--m-sfc);border-radius:16px}
  .st .m b{font-size:var(--m-tl);line-height:28px}
  .st .m b.lang{font-size:var(--m-bm);line-height:28px}
  .st .m span,.st .h{font-size:var(--m-ls)}
  .st .bars div{background:rgba(var(--m-rgbp),.45);border-radius:6px 6px 2px 2px}
  .st .bars div.an{background:var(--m-p)}
  .st .bars div i,.st .lbl{font-size:var(--m-ls)}
  .st .hb{font-size:var(--m-bs)}
  .st .nix{font-size:var(--m-bm)}
  .leer{color:var(--m-onv)}
  @media (min-width:721px){
    .hd{padding:2px 4px 8px}
    .knopf{height:34px;min-width:34px;padding:0 12px;--mdc-icon-size:20px}
    .hd .knopf.sym{width:34px}
    .tab{height:32px;padding:0 12px}
    .tabs{padding-bottom:10px}
    .add{min-height:50px;padding:5px 5px 5px 18px !important;border-radius:18px !important}
    .add input{height:38px}
    .add button{height:40px;min-width:40px;border-radius:13px;--mdc-icon-size:22px}
    .grp{font-size:var(--m-tm);line-height:24px;margin:16px 6px 6px}
    .wr:not(.wr + .wr){border-top-left-radius:18px;border-top-right-radius:18px}
    .wr:not(:has(+ .wr)){border-bottom-left-radius:18px;border-bottom-right-radius:18px}
    .ed{border-radius:0 0 18px 18px}
    .it{min-height:46px;padding:7px 10px 7px 14px;gap:12px;font-size:var(--m-bm);line-height:20px}
    .cb{width:22px;height:22px}
    .mehr{width:32px;height:32px;margin:-6px -4px -6px 0;--mdc-icon-size:20px}
    .it > .av{width:24px;height:24px;font-size:var(--m-ls)}
    .nm .drf{--mdc-icon-size:16px}
    .ed input,.ed select{height:40px;font-size:var(--m-bm)}
    .wkopf{min-height:40px;margin:12px 0 4px}
    .gross .it{min-height:60px;padding:14px 14px 14px 16px;font-size:var(--m-tl)}
    .gross .cb{width:28px;height:28px}
  }
  @media (max-width:720px){
    :host([eingebettet]) .eingabe{left:16px;right:16px;bottom:calc(20px + env(safe-area-inset-bottom, 0px))}
    .eingabe .add{box-shadow:var(--m-schatten) !important}
    :host(:not([eingebettet])) .eingabe .add{box-shadow:none !important}
    .hd{flex-wrap:nowrap}
    .hd .knopf .kt{display:none}
    .hd .knopf{width:40px;padding:0}
    :host([appleiste]) .hd .knopf{display:none}
    :host([leiste]) .eingabe{opacity:0;transform:translate3d(0,18px,0) scale(.97);pointer-events:none;transition:opacity .18s,transform .22s}
    :host([leiste][eingeben]) .eingabe{opacity:1;transform:none;pointer-events:auto;transition:opacity .24s,transform .28s cubic-bezier(.2,0,0,1)}
    :host([leiste]) .eingabe.tw{opacity:0 !important;transform:translate3d(0,18px,0) scale(.97) !important;transition:none !important}
    :host([leiste][gross]) .eingabe{display:none}
    :host([leiste]) ha-card{padding-bottom:70px}
  }
`;
// Vorschläge im Einkauf (nur Einkaufsliste): „Oft gekauft“ bei leerem Feld, passende Artikel beim Tippen.
// Grundlage ist die Historie-Liste; höchstens zwei Zeilen, deutlich vom Hintergrund abgehoben.
const FUE_VK_CSS = `
  .add{position:relative}
  .add.vkoffen{z-index:8}
  .vk{position:absolute;left:-2px;right:-2px;top:calc(100% + 8px);z-index:8;box-sizing:border-box;padding:12px 12px 10px;border-radius:24px;
    background:var(--m-sfhh,var(--card-background-color));border:1px solid var(--m-olv,var(--divider-color));box-shadow:var(--m-sch3,0 10px 32px rgba(0,0,0,.42));
    color:var(--m-on,var(--primary-text-color));font-size:16px;text-align:left;cursor:default}
  :host([hell]) .vk{background:#fff}
  .vk[hidden]{display:none}
  .vk .kopf{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;color:var(--m-onv,var(--secondary-text-color));margin:0 4px 10px}
  .vk .kopf ha-icon{--mdc-icon-size:18px;color:var(--m-p,var(--primary-color))}
  .vk .kopf .leg{margin-left:auto;display:flex;align-items:center;gap:6px;font-weight:500;font-size:12px}
  .vk .kopf .leg i{width:10px;height:10px;border-radius:3px;background:var(--m-pc,var(--primary-color))}
  .vk .chips{display:flex;flex-wrap:wrap;gap:8px;max-height:80px;overflow:hidden}
  .vk .c{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 12px 0 8px;border-radius:8px;cursor:pointer;
    background:rgba(var(--m-rgbon,127,127,127),.08);font-weight:500;color:var(--m-on,var(--primary-text-color));white-space:nowrap;max-width:100%;box-sizing:border-box}
  .vk .c span{overflow:hidden;text-overflow:ellipsis}
  .vk .c ha-icon{--mdc-icon-size:18px;color:var(--m-p,var(--primary-color));flex:none}
  .vk .c.f{background:var(--m-pc,var(--primary-color));color:var(--m-onpc,#fff)}
  .vk .c.f ha-icon{color:var(--m-onpc,#fff)}
  .vk .z{display:flex;align-items:center;gap:12px;padding:8px 4px;cursor:pointer}
  .vk .z + .z{border-top:1px solid var(--m-olv,var(--divider-color))}
  .vk .z .ic{width:36px;height:36px;border-radius:10px;background:rgba(var(--m-rgbon,127,127,127),.08);display:flex;align-items:center;justify-content:center;flex:none}
  .vk .z .ic ha-icon{--mdc-icon-size:20px;color:var(--m-onv,var(--secondary-text-color))}
  .vk .z.d .ic{background:var(--m-tc,var(--accent-color))} .vk .z.d .ic ha-icon{color:var(--m-ontc,#fff)}
  .vk .z .tx{flex:1;min-width:0}
  .vk .z b{display:block;font-size:16px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .vk .z b u{text-decoration:none;font-weight:700}
  .vk .z small{display:block;font-size:12px;color:var(--m-onv,var(--secondary-text-color));margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .vk .z .pl{flex:none;height:36px;min-width:36px;padding:0 10px;box-sizing:border-box;border-radius:18px;background:var(--m-p,var(--primary-color));color:var(--m-onp,#fff);
    display:flex;align-items:center;justify-content:center;font-weight:600;font-size:14px}
  .vk .z .pl ha-icon{--mdc-icon-size:20px}
  .vk .z.d .pl{background:var(--m-tc,var(--accent-color));color:var(--m-ontc,#fff)}
  @media (max-width:720px){.vk{top:auto;bottom:calc(100% + 10px)}}
`;
// Menge um eins erhöhen: „“ → 2×, 3× → 4×, sonst „ + 1×“ (wie die Integration beim Zusammenführen)
const fueMehr = (q) => {
  const s = String(q || '').trim(); if (!s) return '2×';
  const m = s.match(/^(\d+)\s*[×x]$/i);
  return m ? `${Number(m[1]) + 1}×` : `${s} + 1×`;
};
const fueVor = (t) => {
  const d = Math.floor((Date.now() - t) / 864e5);
  return d <= 0 ? 'heute' : d === 1 ? 'gestern' : d < 14 ? `vor ${d} Tagen` : d < 60 ? `vor ${Math.round(d / 7)} Wochen` : `vor ${Math.round(d / 30)} Monaten`;
};
class FueEinkauf extends HTMLElement {
  setConfig(config) {
    this._user = config || {};
    this._config = { entity: '', konfig: '', historie: '', ...config };
    this._stat = false; this._statArt = 'monat'; this._statVers = 0; this._hItems = null;
    fueM3Schrift();
    this._tab = fueMerk('fue-einkauf-tab'); this._gross = fueMerk('fue-einkauf-gross') === '1'; this._wagen = false; this._offen = null; this._items = []; this._abhaken = new Set();
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `<style>
      :host{display:block}
      ${FUE_EMO_CSS}
      ${FUE_VK_CSS}
      ha-card{padding:12px 12px 14px}
      :host([eingebettet]) ha-card{padding:0;background:transparent;border:none;box-shadow:none}
      .hd{display:flex;align-items:center;gap:8px;padding:2px 4px 10px}
      .hd b{flex:1;font-size:22px;font-weight:500}
      .knopf{font:inherit;font-size:12px;padding:6px 11px;border-radius:6px;border:none;cursor:pointer;background:var(--secondary-background-color);color:var(--primary-text-color)}
      .knopf.an{background:var(--green-color);color:#fff}
      .tabs{display:flex;gap:6px;overflow-x:auto;padding:0 2px 10px;scrollbar-width:none}
      .tab{flex:none;padding:7px 12px;border-radius:6px;background:var(--secondary-background-color);font-size:14px;cursor:pointer;border:1px solid transparent;color:var(--secondary-text-color)}
      .tab.an{border-color:var(--primary-color);color:var(--primary-text-color)}
      .tab i{font-style:normal;font-size:11px;margin-left:5px;opacity:.7}
      .add{display:flex;gap:6px;background:var(--secondary-background-color);border-radius:14px;padding:6px 6px 6px 12px;margin:0 0 4px;align-items:center}
      .add input{flex:1;min-width:0;background:transparent;border:none;color:var(--primary-text-color);font:inherit;font-size:15px;outline:none;height:32px}
      .add{padding:8px 8px 8px 14px} .add input{font-size:16px;height:38px}
      .add{background:color-mix(in srgb,var(--card-background-color) 88%,var(--primary-text-color) 12%);border:1px solid rgba(var(--rgb-primary-text-color,255,255,255),.16);box-shadow:0 2px 10px rgba(0,0,0,.25);transition:border-color .15s,box-shadow .15s}
      .add:focus-within{border-color:rgba(var(--rgb-primary-text-color,255,255,255),.38)}
      .add input::placeholder{color:var(--secondary-text-color);opacity:1}
      .add button{background:var(--primary-color);color:var(--text-primary-color,#fff);border:none;border-radius:10px;height:34px;width:40px;font-size:20px;cursor:pointer}
      .hint{font-size:11px;color:var(--secondary-text-color);padding:2px 8px 8px}
      .fil{display:flex;gap:6px;align-items:center;font-size:12px;color:var(--secondary-text-color);padding:0 6px 6px}
      .fil .av{cursor:pointer;opacity:.35}.fil .av.an{opacity:1}
      .grp{display:flex;align-items:center;gap:8px;margin:10px 4px 4px;font-size:12px;color:var(--secondary-text-color)}
      .grp:after{content:"";flex:1;height:1px;background:var(--divider-color)}
      .wr{position:relative;margin:5px 0;border-radius:13px;overflow:hidden}
      .wr.wartet{opacity:0}
      .wbg{position:absolute;inset:1px;border-radius:12px;display:flex;align-items:center;justify-content:space-between;padding:0 0 0 16px;font-size:13px;color:#fff;background:transparent}
      .wbg.gruen{background:var(--green-color,#4caf50)}.wbg.rot{background:#dc2626}
      .wbg .wl{opacity:0}.wbg.gruen .wl{opacity:1}
      .wd{height:100%;width:96px;border:none;background:transparent;color:#fff;font:inherit;font-size:14px;font-weight:500;cursor:pointer;opacity:0}
      .wbg.rot .wd{opacity:1}
      .wr > .it{position:relative;margin:0;touch-action:pan-y}
      .it{display:flex;align-items:center;gap:12px;background:var(--secondary-background-color);border-radius:13px;padding:13px 12px;margin:5px 0;cursor:pointer;border-left:3px solid transparent;user-select:none;font-size:16px;transition:opacity .2s ease, transform .2s ease, background-color .2s;-webkit-tap-highlight-color:transparent}
      .it:active{transform:scale(.985)}
      .gross .it{padding:17px 14px;font-size:22px}
      .lkopf{display:flex;align-items:center;gap:12px;padding:2px 4px 6px;width:100%}
      .lkopf select{appearance:none;-webkit-appearance:none;font:inherit;font-size:22px;font-weight:500;color:var(--primary-text-color);background:transparent;border:none;padding:4px 26px 4px 0;cursor:pointer;outline:none;min-width:0;background-image:linear-gradient(45deg,transparent 50%,var(--secondary-text-color) 50%),linear-gradient(135deg,var(--secondary-text-color) 50%,transparent 50%);background-position:calc(100% - 12px) 55%,calc(100% - 6px) 55%;background-size:6px 6px;background-repeat:no-repeat}
      .lkopf select option{font-size:16px;background:var(--card-background-color)}
      .lkopf span{margin-left:auto;font-size:14px;color:var(--secondary-text-color);white-space:nowrap}
      .it.tick{background:rgba(var(--rgb-green-color,76,175,80),.16)}
      .it.tick .cb{animation:fue-ek-pop .3s cubic-bezier(.3,1.6,.5,1)}
      .it.tick .cb path{stroke-dasharray:24;stroke-dashoffset:24;animation:fue-ek-haken .2s ease-out forwards}
      .it.tick .nm{animation:fue-ek-grau .2s ease-out}
      .it.raus{opacity:0;transform:translateX(28px)}
      @keyframes fue-ek-pop{0%{transform:scale(.7)}55%{transform:scale(1.25)}100%{transform:scale(1)}}
      @keyframes fue-ek-haken{to{stroke-dashoffset:0}}
      @keyframes fue-ek-grau{from{color:var(--primary-text-color)}to{color:var(--secondary-text-color)}}
      @media (prefers-reduced-motion: reduce){.it,.it.tick .cb,.it.tick .cb path,.it.tick .nm{animation:none;transition:none}.it.tick .cb path{stroke-dashoffset:0}}
      .it.dr{border-left-color:var(--red-color,#f44336)}
      .cb{width:26px;height:26px;border-radius:8px;border:2px solid var(--secondary-text-color);flex:none;display:flex;align-items:center;justify-content:center;box-sizing:border-box;transition:background-color .15s,border-color .15s;position:relative;cursor:pointer}
      .cb::after{content:'';position:absolute;inset:-10px}
      .gross .cb{width:30px;height:30px}
      .it.ok .cb{background:var(--green-color);border-color:var(--green-color)}
      .it.ok .nm{text-decoration:line-through;color:var(--secondary-text-color)}
      .nm{flex:1;min-width:0;line-height:1.25}
      .nm span{color:var(--secondary-text-color)}
      .sub{display:block;font-size:11px;color:var(--secondary-text-color);margin-top:1px}
      .av{width:24px;height:24px;border-radius:50%;font-size:11px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;color:#fff;flex:none}
      .mehr{background:none;border:none;color:var(--secondary-text-color);cursor:pointer;padding:0 2px}
      .wr.auf{border-radius:13px 13px 0 0;margin-bottom:0}.wr.auf > .it{border-radius:13px 13px 0 0}
      .ed{background:var(--card-background-color);border:1px solid var(--divider-color);border-top:none;border-radius:0 0 13px 13px;padding:12px;margin:0 0 8px}
      .ed textarea.notiz{box-sizing:border-box;width:100%;background:var(--m-sfh,var(--secondary-background-color));color:var(--primary-text-color);border:none;border-radius:14px;font:inherit;font-size:15px;line-height:20px;padding:10px 12px;outline:none;resize:vertical}.ed textarea.notiz:focus{outline:2px solid var(--m-p,var(--primary-color))}
      .nrow{display:grid;grid-template-columns:1fr 84px;gap:8px}
      .ed input,.ed select{box-sizing:border-box;width:100%;min-width:0;background:var(--input-fill-color,var(--secondary-background-color));color:var(--primary-text-color);border:none;border-bottom:1px solid var(--input-idle-line-color,var(--divider-color));border-radius:4px 4px 0 0;font:inherit;font-size:15px;padding:9px 10px;height:40px;outline:none}
      .ed select{appearance:none;-webkit-appearance:none;padding-right:28px;background-image:linear-gradient(45deg,transparent 50%,var(--secondary-text-color) 50%),linear-gradient(135deg,var(--secondary-text-color) 50%,transparent 50%);background-position:calc(100% - 15px) 17px,calc(100% - 10px) 17px;background-size:5px 5px;background-repeat:no-repeat;cursor:pointer}
      .ed input:focus,.ed select:focus{border-bottom:2px solid var(--primary-color)}
      .g2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px}
      .fd{display:block}.fd > span,.ft{display:block;font-size:11px;color:var(--secondary-text-color);margin:8px 0 5px}
      .fuer{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px}.fuer .ft{margin:0 4px 0 0}
      .pa{width:30px;height:30px;font-size:12px;cursor:pointer;opacity:.4;border:2px solid transparent;box-sizing:border-box;transition:opacity .15s}
      .pa.an{opacity:1;border-color:var(--primary-text-color)}
      .pa.alle{width:auto;height:30px;padding:0 11px;border-radius:15px;background:var(--secondary-background-color);color:var(--primary-text-color);font:inherit;font-size:12px}
      .fuer .sp{flex:1}
      .fl{display:inline-flex;align-items:center;gap:5px;--mdc-icon-size:18px;font:inherit;font-size:14px;height:34px;padding:0 11px;border-radius:8px;border:1px solid var(--divider-color);background:none;color:var(--secondary-text-color);cursor:pointer}
      .fl.an{border-color:var(--orange-color,#ef6c00);color:var(--orange-color,#ff9800);background:rgba(255,152,0,.1)}
      .eweg{min-width:34px;height:34px;padding:0;border-radius:17px;border:none;background:none;color:var(--red-color,#f44336);display:flex;align-items:center;justify-content:center;cursor:pointer;--mdc-icon-size:19px;font:inherit;transition:background-color .15s,color .15s,padding .22s cubic-bezier(.2,.8,.2,1)}
      .eweg .sk{max-width:0;overflow:hidden;white-space:nowrap;opacity:0;font-size:14px;font-weight:600;transition:max-width .22s cubic-bezier(.2,.8,.2,1),opacity .15s,margin .22s}
      .eweg.sicher{background:#dc2626;color:#fff;padding:0 12px 0 9px}
      .eweg.sicher .sk{max-width:80px;opacity:1;margin-left:5px}
      .chip{font:inherit;font-size:12px;padding:4px 9px;border-radius:5px;border:1px solid var(--divider-color);background:none;color:var(--primary-text-color);cursor:pointer}
      .chip.an{background:var(--primary-color);border-color:var(--primary-color);color:var(--text-primary-color,#fff)}
      .chip.weg{color:var(--red-color,#f44336)}
      .leer{text-align:center;color:var(--secondary-text-color);padding:26px 0}
      .wagen{display:flex;justify-content:space-between;margin:12px 0 0;padding:9px 12px;border-radius:12px;background:var(--secondary-background-color);font-size:12px;color:var(--secondary-text-color);cursor:pointer}
      .wagen button{font:inherit;font-size:12px;background:none;border:none;color:var(--primary-color);cursor:pointer}
      .led .lz{background:var(--secondary-background-color);border-radius:12px;margin:5px 0;padding:2px 0}
      .led .zz{display:flex;align-items:center;gap:8px;padding:9px 10px;cursor:pointer}
      .led .zz b{flex:1;font-weight:500;font-size:16px}
      .led .griff{color:var(--secondary-text-color);letter-spacing:-3px;padding:2px 6px 2px 2px;cursor:grab;user-select:none}
      .led .stern{background:none;border:none;cursor:pointer;color:var(--secondary-text-color);padding:0 4px}.led .stern.an{color:#ffca28}
      .led .ld{padding:0 12px 12px 30px}
      .led .ld label{display:block;font-size:11px;color:var(--secondary-text-color);margin:10px 0 4px}
      .led input{box-sizing:border-box;width:100%;background:var(--card-background-color);color:var(--primary-text-color);border:1px solid var(--divider-color);border-radius:8px;font:inherit;font-size:14px;padding:7px 9px}
      .led .chips{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
      .led .chips input{width:120px}
      .led .ab{display:flex;align-items:center;gap:8px;background:var(--card-background-color);border-radius:8px;padding:6px 8px;margin:3px 0;font-size:14px}
      .led .ab span.t{flex:1}
      .led .ab .x,.led .chip .x{cursor:pointer;color:var(--secondary-text-color)}
      .led .zieht{opacity:.6;outline:2px dashed var(--primary-color);outline-offset:-2px}
      .led .hint{padding:2px 4px 8px}
      .led .unten{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
      .st{container-type:inline-size}
      @media (max-width:720px){
        :host([eingebettet]) ha-card{padding-bottom:86px;background:transparent;border:none;box-shadow:none}
        :host([eingebettet]) .eingabe{transition:transform .12s ease-out;position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom, 0px));z-index:6}
        :host([eingebettet]) .eingabe .add{background:color-mix(in srgb,var(--card-background-color) 88%,var(--primary-text-color) 12%);border:1px solid rgba(var(--rgb-primary-text-color,255,255,255),.16);padding:8px 8px 8px 14px;margin:0}
        .eingabe .add input{height:42px}
        :host([eingebettet]) .eingabe .hint{display:none}
      }
      .stk{display:flex;align-items:center;justify-content:center;gap:6px;margin:10px 0 0;padding:9px 12px;border-radius:12px;font-size:13px;color:var(--secondary-text-color);cursor:pointer;border:1px dashed var(--divider-color)}
      .st{margin-top:10px}
      .st .k{display:flex;align-items:center;gap:6px;margin-bottom:6px}
      .st .k b{flex:1;font-size:16px;font-weight:500;white-space:nowrap}
      .st .k .knopf{flex:none}
      .st .nav{display:flex;align-items:center;justify-content:center;gap:6px;font-size:14px;margin:0 0 10px}
      .st .nav span{min-width:140px;text-align:center;white-space:nowrap}
      .st .nav button{background:none;border:none;color:var(--primary-text-color);cursor:pointer;padding:2px 12px;line-height:1}
      .st .nav button:disabled{opacity:.25;cursor:default}
      .st .m{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-bottom:6px}
      .st .m div{background:var(--secondary-background-color);border-radius:10px;padding:8px 10px;min-width:0}
      .st .m b{display:block;font-size:22px;font-weight:500;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .st .m b.lang{font-size:14px;line-height:1.53}
      .st .m span{display:block;font-size:11px;color:var(--secondary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      @container (min-width:520px){.st .m{grid-template-columns:repeat(4,minmax(0,1fr))}}
      .st .h{font-size:11px;color:var(--secondary-text-color);margin:14px 0 6px;text-transform:uppercase;letter-spacing:.04em}
      .st .bars{display:flex;align-items:flex-end;gap:4px;height:112px;padding-top:16px;box-sizing:border-box}
      .st .bars div{flex:1;background:rgba(var(--rgb-primary-color),.45);border-radius:3px 3px 0 0;min-height:2px;position:relative;cursor:pointer}
      .st .bars div.an{background:var(--primary-color)}
      .st .bars div i{position:absolute;top:-15px;left:0;right:0;text-align:center;font-style:normal;font-size:11px;color:var(--secondary-text-color)}
      .st .lbl{display:flex;gap:4px;font-size:11px;color:var(--secondary-text-color);margin-top:3px}.st .lbl span{flex:1;text-align:center}
      .st .hb{display:grid;grid-template-columns:minmax(0,42%) minmax(0,1fr) auto;gap:8px;align-items:center;margin:5px 0;font-size:13px;line-height:1.2}
      .st .hb span{overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:break-word;hyphens:auto}
      .st .hb em{min-width:28px}
      .st .hb i{display:block;height:10px;border-radius:5px;min-width:3px;transition:width .4s ease}
      .st .hb em{font-style:normal;color:var(--secondary-text-color);text-align:right;font-size:12px}
      .st .sp{display:grid;grid-template-columns:minmax(0,1fr);gap:0 24px}
      .st .sp > div{min-width:0}
      .st .nix{color:var(--secondary-text-color);font-size:14px;padding:6px 0}
      @container (min-width:640px){.st .sp{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
      ${FUE_M3_BASIS}${FUE_M3_EINKAUF}${FUE_AW_CSS}
    </style><ha-card><div class="hd"><b id="titel">Einkauf</b><button class="knopf sym" id="ledit" title="Läden bearbeiten" aria-label="Läden bearbeiten"><ha-icon icon="mdi:store-edit-outline"></ha-icon></button><button class="knopf sym" id="wahl" title="Auswählen" aria-label="Auswählen"><ha-icon icon="mdi:checkbox-multiple-marked-outline"></ha-icon></button><button class="knopf" id="modus" title="Einkaufsmodus" aria-label="Einkaufsmodus"><ha-icon icon="mdi:cart-check"></ha-icon><span class="kt">Einkaufsmodus</span></button></div>
      <div class="tabs"></div>
      <div class="eingabe"><div class="add"><input placeholder="Hafermilch 2× bei dm" enterkeyhint="done" autocapitalize="sentences"><button aria-label="Hinzufügen"><ha-icon icon="mdi:plus"></ha-icon></button><div class="vk" hidden></div></div>
      <div class="hint">Laden, Menge und Person werden aus dem Text erkannt, auch per Alexa</div></div>
      <div class="fil"></div><div class="liste"></div><div class="wagen"></div><div class="stk"></div><div class="st"></div></ha-card>`;
    const r = this.shadowRoot;
    this._el = { tabs: r.querySelector('.tabs'), eingabe: r.querySelector('.eingabe'), inp: r.querySelector('input'), fil: r.querySelector('.fil'), liste: r.querySelector('.liste'), wagen: r.querySelector('.wagen'), stk: r.querySelector('.stk'), st: r.querySelector('.st'), card: r.querySelector('ha-card'), modus: r.querySelector('#modus'), wahl: r.querySelector('#wahl') };
    r.querySelector('.add button').addEventListener('mousedown', (e) => e.preventDefault());
    r.querySelector('.add button').addEventListener('click', () => { this._hinzu(); this._el.inp.focus(); });
    this._el.inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') this._hinzu(); });
    // Vorschläge: beim Antippen des Felds „Oft gekauft“, beim Tippen passende Artikel. Ein Tipp darauf lässt den
    // Fokus im Feld (Tastatur bleibt offen).
    this._el.vk = r.querySelector('.vk');
    const vkAuf = () => { this._vkOffen = true; this._hAbo(); this._vorschlaege(); };
    this._el.inp.addEventListener('focus', vkAuf);
    this._el.inp.addEventListener('input', () => (this._vkOffen ? this._vorschlaege() : vkAuf()));
    this._el.inp.addEventListener('blur', () => setTimeout(() => { if (this.shadowRoot.activeElement !== this._el.inp) { this._vkOffen = false; this._vorschlaege(); } }, 150));
    this._el.inp.addEventListener('keydown', (e) => { if (e.key === 'Escape') { this._vkOffen = false; this._vorschlaege(); } });
    ['pointerdown', 'mousedown'].forEach((t) => this._el.vk.addEventListener(t, (e) => e.preventDefault()));
    fueTastaturLeiste(this._el.eingabe, this._el.inp, () => this.hasAttribute('eingebettet') && window.matchMedia('(max-width:720px)').matches,
      (schliessen) => { if (!this.hasAttribute('leiste')) return false; if (schliessen) this.dispatchEvent(new CustomEvent('fue-ek-zu')); return true; });
    // Hat das versteckte Feld den Fokus (z. B. Tastatur nach dem Zurückkehren in die App), Feld zeigen statt ins Leere zu tippen
    this._el.inp.addEventListener('focus', () => { if (this.hasAttribute('leiste') && !this.hasAttribute('eingeben')) this.dispatchEvent(new CustomEvent('fue-ek-auf')); });
    fueTastatur.an((m) => { this._el.liste.style.paddingBottom = m.unten > 0 && this.hasAttribute('eingebettet') && window.matchMedia('(max-width:720px)').matches ? `${m.unten + 96}px` : ''; });
    r.querySelector('#ledit').addEventListener('click', () => this._laedenUmschalten());
    this._el.modus.addEventListener('click', () => this._modus(!this._gross, true));
    this._el.wahl.addEventListener('click', () => this._awStart());
    this._el.card.addEventListener('pointerdown', () => { if (this._gross) this._beruehrt(); }, { passive: true });
    this._pf = null;
  }
  /** Läden bearbeiten an/aus (Knopf im Kopf oder in der App-Leiste der Listen-Karte) */
  _laedenUmschalten() {
    if (!this._hass) return;
    this._lEdit = !this._lEdit;
    if (this._lEdit) {
      const ka = fueKA(this._hass.states[this._config.konfig]);
      this._lCfg = { liste: JSON.parse(JSON.stringify(this._lListe())), standard: ka.standard, emoji: ka.emoji };
      this._lOffen = null;
    }
    this._zeichnen();
  }
  set hass(hass) {
    fueSprache(hass); fueI18n(this.shadowRoot); fueNeueVersion.hass(hass);
    if (fueOhneApp(this, hass)) return;
    const erst = !this._hass;
    this._hass = hass;
    this._appAnwenden(hass);
    this.toggleAttribute('hell', !!(hass.themes && hass.themes.darkMode === false));
    if (!this.hasAttribute('eingebettet')) {
      // eigene Karte im Dashboard: Farben aus dem HA-Thema, Kartenfläche, Rahmen und Radius wie die anderen HA-Karten
      const cs = fueFarben(this, hass, [this]);
      if (cs) {
        const g = (k) => cs.getPropertyValue(k).trim(); const setz = (k, v) => (v ? this.style.setProperty(k, v) : this.style.removeProperty(k));
        setz('--fue-k-bg', g('--ha-card-background') || g('--card-background-color')); setz('--fue-k-r', g('--ha-card-border-radius'));
        setz('--fue-k-bc', g('--ha-card-border-color') || g('--divider-color')); setz('--fue-k-bw', g('--ha-card-border-width')); setz('--fue-k-sh', g('--ha-card-box-shadow'));
      }
    }
    if (erst && this.isConnected) this._abo();
    fueOffline.abbild(hass);
    // Historie für Vorschläge, Statistik und das Einordnen ohne Netz höchstens alle 12 Stunden neu merken
    if (!this._hUnsub && !this._hPlan && this._config.historie && fueOffline.verbunden() && fueOffline.alt(this._config.historie, 12 * 3600000)) {
      this._hPlan = setTimeout(() => { this._hPlan = null; if (this.isConnected && fueOffline.verbunden()) this._hAbo(); }, 5000);
    }
    this._platzhalter();
    const k = hass.states[this._config.konfig];
    const key = k ? JSON.stringify(k.attributes) : '';
    if (key !== this._kkey) { this._kkey = key; this._zeichnen(); }
  }
  /** Integration eingerichtet: Listen und Konfiguration von ihr (ausdrücklich gesetzte Kartenoptionen haben Vorrang) */
  _appAnwenden(hass) {
    if (this._appId) return;
    const app = fueApp(hass); if (!app) return;
    this._appId = app.id; const l = app.a.lists || {};
    this._config = { ...this._config, entity: l.shopping || '', konfig: app.id, historie: l.history || '', ...this._user };
  }
  _wagenBis() { return Math.max(fueKA(this._hass.states[this._config.konfig]).wagen * 1000, fueOffline.wagen()); }
  _wagenAus() { return this._svc('todo_app', 'hide_cart', {}); }
  connectedCallback() {
    this._fbT = undefined;
    if (!this._groesse) this._groesse = () => this._fuellen();
    window.addEventListener('resize', this._groesse);
    if (this._hass && !this._unsub) this._abo();
    fueZiehen(this, () => this._aktualisieren());
    if (this._gross) {
      const z = +(fueMerk('fue-einkauf-zuletzt') || 0);
      if (z && Date.now() - z > 45 * 60000) this._modus(false); else { fueWach(true); this._beruehrt(); }
    }
    if (!this._sichtbar) {
      this._sichtbar = () => {
        if (document.hidden || !this._gross) return;
        const z = +(fueMerk('fue-einkauf-zuletzt') || 0);
        if (z && Date.now() - z > 45 * 60000) this._modus(false);
      };
    }
    document.addEventListener('visibilitychange', this._sichtbar);
  }
  _fuellen() { /* Leiste ist am Handy position: fixed, keine Höhenrechnung nötig */ }
  _modus(an, vonHand) {
    this._gross = an; fueMerk('fue-einkauf-gross', an ? '1' : '0'); this._offen = null;
    if (an && vonHand && this._tab === 'Alle') this._tab = this._meisterLaden() || this._tab;
    // Die anderen erfahren, dass hier jemand einkauft (die Integration entscheidet, ob und an wen)
    if (an && vonHand && fueApp(this._hass)) this._hass.callService('todo_app', 'shopping_started', this._tab && this._tab !== 'Alle' ? { store: this._tab } : {}).catch(() => {});
    if (an) this._beruehrt(); else clearTimeout(this._modusUhr);
    fueWach(an && this.isConnected);
    if (this._hass) this._zeichnen();
  }
  _beruehrt() {
    fueMerk('fue-einkauf-zuletzt', String(Date.now()));
    clearTimeout(this._modusUhr);
    this._modusUhr = setTimeout(() => { if (this._gross) this._modus(false); }, 45 * 60000);
  }
  _meisterLaden() {
    const z = {};
    this._items.filter((i) => i.status === 'needs_action').forEach((i) => { const m = this._meta(i); const l = m ? this._laden(m.l) : ''; if (l) z[l] = (z[l] || 0) + 1; });
    return Object.keys(z).sort((a, b) => z[b] - z[a])[0] || '';
  }
  disconnectedCallback() {
    if (this._groesse) { window.removeEventListener('resize', this._groesse);  }
    if (this._sichtbar) document.removeEventListener('visibilitychange', this._sichtbar);
    clearTimeout(this._modusUhr); fueWach(false);
    if (this._unsub) { this._unsub.then((u) => u && u()).catch(() => {}); this._unsub = null; }
    if (this._hUnsub) { this._hUnsub.then((u) => u && u()).catch(() => {}); this._hUnsub = null; this._hItems = null; }
  }
  _aktualisieren() {
    if (!fueOffline.verbunden()) { try { this._hass.connection.reconnect(true); } catch (e) { /* egal */ } return fuePause(1500).then(() => fueOffline.leeren()); }
    return Promise.all([fueNeuAbo(this, '_unsub', () => this._abo()), fueEingangAbrufen(this._hass)]).then(() => fuePause(3500));
  }
  _abo() {
    fueOffline.anmelden(this._hass); fueOffline.konfig({ einkauf: this._config.entity, historie: this._config.historie || '' });
    if (!this._offH) { this._offH = () => { this._items = fueOffline.sicht(this._config.entity); this._bald(); }; window.addEventListener('fue-offline', this._offH); }
    if (!(this._items && this._items.length)) { const c = fueOffline.sicht(this._config.entity); if (c.length) { this._items = c; this._zeichnen(); } }
    this._unsub = this._hass.connection.subscribeMessage((m) => { fueOffline.speichern(this._config.entity, (m && m.items) || []); this._items = fueOffline.sicht(this._config.entity); this._bald(); },
      { type: 'todo/item/subscribe', entity_id: this._config.entity });
  }
  _hAbo() {
    if (this._hUnsub || !this._hass.states[this._config.historie]) return;
    this._hUnsub = this._hass.connection.subscribeMessage((m) => { this._hItems = (m && m.items) || []; fueOffline.speichern(this._config.historie, this._hItems); this._statZeichnen(); if (this._vkOffen) this._vorschlaege(); },
      { type: 'todo/item/subscribe', entity_id: this._config.historie });
  }
  _laedenEditor() {
    const cfg = this._lCfg; const L = cfg.liste;
    const div = (c, t) => { const d = document.createElement('div'); if (c) d.className = c; if (t !== undefined) d.textContent = t; return d; };
    const knopf = (t, fn, cls) => { const b = document.createElement('button'); b.className = 'knopf' + (cls ? ' ' + cls : ''); b.textContent = t; b.addEventListener('click', (e) => { e.stopPropagation(); fn(b); }); return b; };
    const speichern = () => {
      if (!L.some((l) => l.n === cfg.standard)) cfg.standard = L.length ? L[0].n : '';
      this._svc('todo_app', 'set_stores', { stores: L, default: cfg.standard || '', emoji: cfg.emoji || '' });
      this._zeichnen();
    };
    const ed = div('led');
    const kopf = div('hd'); kopf.style.padding = '2px 4px 4px';
    const b = document.createElement('b'); b.textContent = 'Läden bearbeiten'; kopf.appendChild(b);
    kopf.appendChild(knopf('Fertig', () => { this._lEdit = false; this._zeichnen(); }, 'an'));
    ed.appendChild(kopf);
    ed.appendChild(div('hint', 'Ziehen = Reihenfolge · Stern = Standard-Laden · Antippen zum Bearbeiten'));
    const ent = this._hass.states[this._config.entity];
    const er = div('add'); er.style.marginBottom = '10px';
    const ei = document.createElement('input'); ei.value = `${cfg.emoji ? cfg.emoji + ' ' : ''}${(ent && ent.attributes.friendly_name) || 'Einkauf'}`; ei.readOnly = true;
    const ew = fueEmojiWahl(ei, () => { cfg.emoji = fueEmoji(ei.value).e; this._svc('todo_app', 'set_stores', { stores: L, default: cfg.standard || '', emoji: cfg.emoji }); });
    er.append(ew.knopf, ei); ed.append(div('hint', 'Emoji der Liste'), er, ew.raster);
    const box = div('lliste');
    L.forEach((l, i) => {
      const z = div('lz sort' + (this._lOffen === l.n ? ' offen' : '')); z.dataset.key = l.n;
      const zz = div('zz'); fueTaste(zz); zz.setAttribute('aria-expanded', this._lOffen === l.n ? 'true' : 'false');
      const g = document.createElement('span'); g.className = 'griff'; g.appendChild(fueSym('mdi:drag')); g.setAttribute('aria-label', 'Verschieben');
      const n = document.createElement('b'); n.textContent = l.n;
      const std = cfg.standard === l.n;
      const st = document.createElement('button'); st.className = 'stern' + (std ? ' an' : ''); st.appendChild(fueSym(std ? 'mdi:star' : 'mdi:star-outline')); st.title = 'Standard-Laden'; st.setAttribute('aria-label', 'Standard-Laden'); st.setAttribute('aria-pressed', std ? 'true' : 'false');
      st.addEventListener('click', (e) => { e.stopPropagation(); cfg.standard = l.n; speichern(); });
      const pf = document.createElement('span'); pf.className = 'pf'; pf.appendChild(fueSym('mdi:chevron-down'));
      zz.append(g, n, st, pf);
      zz.addEventListener('click', () => { this._lOffen = this._lOffen === l.n ? null : l.n; this._zeichnen(); });
      z.appendChild(zz);
      if (this._lOffen === l.n) {
        const d = div('ld');
        const lb = (t) => { const x = document.createElement('label'); x.textContent = t; return x; };
        const ni = document.createElement('input'); ni.value = l.n;
        ni.addEventListener('change', () => {
          const neu = ni.value.trim(); if (!neu || neu === l.n || L.some((y) => y.n === neu) || neu === 'Alle') { ni.value = l.n; return; }
          const alt = l.n.toLowerCase(); l.w = [...new Set([...(l.w || []), alt])];
          if (cfg.standard === l.n) cfg.standard = neu;
          l.n = neu; this._lOffen = neu; speichern();
        });
        d.append(lb('Name'), ni);
        const ch = div('chips');
        (l.w || []).forEach((w, j) => { const c = document.createElement('span'); c.className = 'chip'; c.textContent = w; const x = document.createElement('span'); x.className = 'x'; x.appendChild(fueSym('mdi:close')); fueTaste(x); x.setAttribute('aria-label', 'Entfernen'); x.addEventListener('click', () => { l.w.splice(j, 1); speichern(); }); c.appendChild(x); ch.appendChild(c); });
        const wi = document.createElement('input'); wi.placeholder = '+ Stichwort';
        wi.addEventListener('keydown', (e) => { if (e.key === 'Enter' && wi.value.trim()) { l.w = [...new Set([...(l.w || []), wi.value.trim().toLowerCase()])]; this._lFokus = 'w'; speichern(); } });
        ch.appendChild(wi);
        d.append(lb('Stichwörter (Text oder Alexa: „… bei edeka“)'), ch);
        d.appendChild(lb('Abteilungen in Laufreihenfolge'));
        const ab = div('abt');
        (l.a || []).forEach((a, j) => {
          const r2 = div('ab sort'); r2.dataset.key = a;
          const g2 = document.createElement('span'); g2.className = 'griff'; g2.appendChild(fueSym('mdi:drag'));
          const t2 = document.createElement('span'); t2.className = 't'; t2.textContent = a;
          const x2 = document.createElement('span'); x2.className = 'x'; x2.appendChild(fueSym('mdi:close')); fueTaste(x2); x2.setAttribute('aria-label', 'Entfernen');
          x2.addEventListener('click', () => { l.a.splice(j, 1); speichern(); });
          r2.append(g2, t2, x2); ab.appendChild(r2);
        });
        d.appendChild(ab);
        fueZiehbar(ab, (keys) => { l.a = keys; speichern(); });
        const ai = document.createElement('input'); ai.placeholder = '+ Abteilung';
        ai.addEventListener('keydown', (e) => { if (e.key === 'Enter' && ai.value.trim() && !(l.a || []).includes(ai.value.trim())) { const v = ai.value.trim(); const s2 = (l.a || []).indexOf(fueSonst(this._hass)); l.a = s2 >= 0 ? [...l.a.slice(0, s2), v, ...l.a.slice(s2)] : [...(l.a || []), v]; this._lFokus = 'a'; speichern(); } });
        d.appendChild(ai);
        const un = div('unten');
        un.appendChild(knopf('Laden löschen', (bt) => {
          if (L.length < 2) { bt.textContent = 'letzter Laden'; return; }
          if (bt.dataset.sicher !== '1') { bt.dataset.sicher = '1'; bt.textContent = 'Wirklich löschen? Offene Artikel → Standard'; return; }
          L.splice(i, 1); this._lOffen = null; speichern();
        }, 'weg'));
        d.appendChild(un);
        z.appendChild(d);
        if (this._lFokus) { const f = this._lFokus === 'w' ? wi : ai; this._lFokus = null; setTimeout(() => f.focus(), 0); }
      }
      box.appendChild(z);
    });
    ed.appendChild(box);
    fueZiehbar(box, (keys) => { cfg.liste = keys.map((k) => L.find((l) => l.n === k)).filter(Boolean); L.splice(0, L.length, ...cfg.liste); speichern(); });
    const neu = div('add'); neu.style.marginTop = '8px';
    const nin = document.createElement('input'); nin.placeholder = 'Neuer Laden, z. B. Kaufland';
    const nb = document.createElement('button'); nb.appendChild(fueSym('mdi:plus')); nb.setAttribute('aria-label', 'Hinzufügen');
    const anlegen = () => {
      const v = nin.value.trim(); if (!v || v === 'Alle' || L.some((l) => l.n === v)) return;
      L.push({ n: v, w: [v.toLowerCase()], a: ['Obst & Gemüse', 'Kühlregal', 'Trockenware', 'Getränke', 'Drogerie', 'Haushalt', 'Sonstiges'].map(fueT) });
      this._lOffen = v; speichern();
    };
    nb.addEventListener('click', anlegen); nin.addEventListener('keydown', (e) => { if (e.key === 'Enter') anlegen(); });
    neu.append(nin, nb); ed.appendChild(neu);
    const un = div('unten');
    un.appendChild(knopf('Auf Vorgaben zurücksetzen', (bt) => {
      if (bt.dataset.sicher !== '1') { bt.dataset.sicher = '1'; bt.textContent = 'Sicher? Eigene Änderungen gehen verloren'; return; }
      this._svc('todo_app', 'set_stores', { stores: [], default: '' });
      this._lEdit = false; this._zeichnen();
    }));
    ed.appendChild(un);
    return ed;
  }
  _statDaten() {
    const heute = new Date(); const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const h = (this._hItems || []).map((it) => this._meta(it)).filter((m) => m && m.n && m.d).map((m) => ({ ...m, l: m.l ? this._laden(m.l) : '' }));
    const jetzt = this._items.filter((it) => it.status === 'completed').map((it) => {
      const m = this._meta(it); if (!m) return null;
      const t = m.xt ? new Date(m.xt) : heute;
      return { ...m, l: this._laden(m.l), a: m.a || fueSonst(this._hass), d: iso(isNaN(t) ? heute : t) };
    }).filter(Boolean);
    return [...h, ...jetzt];
  }
  _statZeichnen() {
    const el = this._el; if (!el || !this._hass) return;
    el.stk.innerHTML = '';
    const ic = document.createElement('ha-icon'); ic.setAttribute('icon', 'mdi:chart-bar'); ic.style.setProperty('--mdc-icon-size', '18px');
    el.stk.append(ic, document.createTextNode(this._stat ? 'Statistik ausblenden' : 'Statistik'));
    el.stk.style.display = this._gross ? 'none' : '';
    el.stk.onclick = () => { this._stat = !this._stat; if (this._stat) this._hAbo(); this._statZeichnen(); };
    if (!this._stat || this._gross) { el.st.replaceChildren(); return; }
    if (!this._hass.states[this._config.historie]) { el.st.innerHTML = '<div class="nix">Historie-Liste fehlt.</div>'; return; }
    const daten = this._statDaten();
    const jahr = this._statArt === 'jahr';
    const ref = new Date(); ref.setDate(1);
    if (jahr) ref.setFullYear(ref.getFullYear() + this._statVers); else ref.setMonth(ref.getMonth() + this._statVers);
    const key = (d) => (jahr ? String(d.getFullYear()) : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    const k = key(ref);
    const vor = new Date(ref); if (jahr) vor.setFullYear(vor.getFullYear() - 1); else vor.setMonth(vor.getMonth() - 1);
    const im = daten.filter((m) => m.d.startsWith(k));
    const imVor = daten.filter((m) => m.d.startsWith(key(vor)));
    const zaehl = (arr, f) => { const z = {}; arr.forEach((m) => { const v = f(m); if (v) z[v] = (z[v] || 0) + 1; }); return Object.entries(z).sort((a, b) => b[1] - a[1]); };
    const div = (c, t) => { const d = document.createElement('div'); if (c) d.className = c; if (t !== undefined) d.textContent = t; return d; };
    const out = [];
    const kopf = div('k'); kopf.appendChild(Object.assign(document.createElement('b'), { textContent: 'Statistik' }));
    const nav = div('nav');
    const pfeil = (t, d) => { const b = document.createElement('button'); b.appendChild(fueSym(t)); b.setAttribute('aria-label', d < 0 ? 'zurück' : 'weiter'); if (d > 0 && this._statVers >= 0) b.disabled = true; b.addEventListener('click', () => { this._statVers = Math.min(0, this._statVers + d); this._statZeichnen(); }); return b; };
    nav.append(pfeil('mdi:chevron-left', -1), Object.assign(document.createElement('span'), { textContent: jahr ? k : ref.toLocaleDateString(fueLoc(), { month: 'long', year: 'numeric' }) }), pfeil('mdi:chevron-right', 1));
    ['monat', 'jahr'].forEach((a) => {
      const b = document.createElement('button'); b.className = 'knopf' + (this._statArt === a ? ' an' : ''); b.textContent = a === 'monat' ? 'Monat' : 'Jahr';
      if (this._statArt === a) b.style.background = 'var(--primary-color)';
      b.addEventListener('click', () => { this._statArt = a; this._statVers = 0; this._statZeichnen(); });
      kopf.appendChild(b);
    });
    out.push(kopf, nav);
    const tage = new Set(im.map((m) => m.d)).size;
    const delta = imVor.length ? Math.round((im.length - imVor.length) / imVor.length * 100) : null;
    const laden1 = zaehl(im, (m) => m.l)[0];
    const mm = div('m');
    [[im.length, 'Artikel'], [tage, 'Einkäufe'], [laden1 ? laden1[0] : '–', 'häufigster Laden'], [delta === null ? '–' : `${delta > 0 ? '+' : ''}${delta} %`, jahr ? 'zum Vorjahr' : 'zum Vormonat']]
      .forEach(([w, t]) => { const c = div(); const bw = Object.assign(document.createElement('b'), { textContent: w, title: String(w) }); if (String(w).length > 8) bw.className = 'lang'; c.append(bw, Object.assign(document.createElement('span'), { textContent: t })); mm.appendChild(c); });
    out.push(mm);
    const sp = div('sp'); const links = div(); const rechts = div(); sp.append(links, rechts);
    const verlauf = [];
    if (jahr) {
      const jahre = [...new Set(daten.map((m) => m.d.slice(0, 4)))].map(Number);
      const bis = ref.getFullYear(); const von = Math.min(bis - 4, ...(jahre.length ? jahre : [bis]));
      for (let j = Math.max(von, bis - 9); j <= bis; j++) verlauf.push([String(j), String(j).slice(2), j - new Date().getFullYear()]);
    } else {
      for (let i = 11; i >= 0; i--) { const d = new Date(ref); d.setMonth(d.getMonth() - i); verlauf.push([key(d), d.toLocaleDateString(fueLoc(), { month: 'narrow' }), this._statVers - i]); }
    }
    const werte = verlauf.map(([vk]) => daten.filter((m) => m.d.startsWith(vk)).length);
    const max = Math.max(1, ...werte);
    links.appendChild(div('h', jahr ? 'Verlauf · Jahre' : 'Verlauf · 12 Monate'));
    const bars = div('bars'); const lbl = div('lbl');
    verlauf.forEach(([vk, kurz, vers], i) => {
      const b = div(vk === k ? 'an' : ''); b.style.height = `${Math.round(werte[i] / max * 100)}%`; b.title = `${vk}: ${werte[i]}`;
      if (werte[i]) { const z = document.createElement('i'); z.textContent = werte[i]; b.appendChild(z); }
      b.addEventListener('click', () => { if (vers <= 0) { this._statVers = vers; this._statZeichnen(); } });
      bars.appendChild(b); lbl.appendChild(Object.assign(document.createElement('span'), { textContent: kurz }));
    });
    links.append(bars, lbl);
    const farben = ['#4caf50', '#29b6f6', '#ffb74d', '#ba68c8', '#4db6ac', '#f06292', '#9575cd', '#aed581', '#ff8a65', '#4fc3f7'];
    const farbe = (t, i) => (t === fueSonst(this._hass) ? '#90a4ae' : farben[i % farben.length]);
    const balken = (ziel, titel, liste, f, suffix, n) => {
      ziel.appendChild(div('h', titel));
      if (!liste.length) { ziel.appendChild(div('nix', 'Noch keine Daten')); return; }
      const top = liste.slice(0, n || 8); const mx = top[0][1];
      top.forEach(([t, z], i) => {
        const r = div('hb'); const sp1 = document.createElement('span'); sp1.textContent = t; sp1.title = t;
        const bar = document.createElement('i'); bar.style.width = `${Math.round(z / mx * 100)}%`; bar.style.background = f(t, i);
        const em = document.createElement('em'); em.textContent = `${z}${suffix || ''}`;
        r.append(sp1, bar, em); ziel.appendChild(r);
      });
    };
    const personName = (id) => { const st = this._hass.states[id]; return (st && st.attributes.friendly_name) || id.split('.')[1] || id; };
    balken(rechts, 'Kategorien', zaehl(im, (m) => m.a || fueSonst(this._hass)), farbe);
    balken(rechts, 'Top 10 Artikel', zaehl(im, (m) => (m.n || '').trim().replace(/^./, (c) => c.toUpperCase())), () => 'var(--primary-color)', '×', 10);
    balken(links, 'Läden', zaehl(im, (m) => m.l || 'ohne Laden'), (t, i) => farben[(i + 5) % farben.length]);
    const wer = zaehl(im, (m) => m.x).map(([id, z]) => [personName(id), z, id]);
    balken(links, 'Abgehakt von', wer, (t) => { const e = wer.find((w) => w[0] === t); return e ? this._farbe(e[2]) : '#90a4ae'; });
    out.push(sp);
    if (!daten.length) out.push(div('nix', 'Die Statistik sammelt ab jetzt: Abgehakte Artikel landen beim Leeren des Wagens bzw. nachts in der Historie.'));
    el.st.replaceChildren(...out);
  }
  _meta(it) {
    const d = it.description || '';
    if (d.startsWith('⚙')) { try { return JSON.parse(d.slice(1).trim()); } catch (e) { /* roh */ } }
    return null;
  }
  _personen() {
    const k = this._hass && this._hass.states[this._config.konfig];
    return fueKA(k).personen.map((id) => {
      const s = this._hass.states[id]; const n = (s && s.attributes.friendly_name) || id.split('.')[1];
      return { id, n, k: n.slice(0, 1).toUpperCase() };
    });
  }
  /** Beispiel im Eingabefeld mit dem Namen einer anderen Person aus der Konfiguration („für <Name>“), sonst ohne */
  _platzhalter() {
    const inp = this.shadowRoot && this.shadowRoot.querySelector('.eingabe input');
    if (!inp || this._platzhalterGesetzt) return;
    const ich = fueIch(this._hass);
    const andere = this._personen().find((p) => p.id !== ich);
    if (!andere) return;
    inp.placeholder = `Hafermilch 2× für ${andere.n.split(' ')[0]} bei dm`;
    this._platzhalterGesetzt = true;
  }
  _farbe(id) {
    const fest = (this._config.farben || {})[id];
    if (fest) return fest;
    const f = ['#1565c0', '#ad1457', '#2e7d32', '#bf360c', '#6a1b9a', '#00695c'];
    const ids = this._personen().map((p) => p.id); const i = ids.indexOf(id);
    return f[(i < 0 ? 0 : i) % f.length];
  }
  _av(id) {
    const p = this._personen().find((x) => x.id === id);
    const a = document.createElement('span'); a.className = 'av'; a.style.background = this._farbe(id); a.style.color = fueAufFarbe(a.style.background);
    a.textContent = p ? p.k : '?'; a.title = p ? p.n : id; return a;
  }
  _svc(d, s, data) { return fueOffline.svc(this._hass, d, s, data); }
  _lListe() {
    const k = this._hass && this._hass.states[this._config.konfig];
    const l = fueKA(k).liste;
    return Array.isArray(l) ? l : [];
  }
  _laden(name) {
    const liste = this._lListe(); if (!liste.length) return name;
    if (liste.some((l) => l.n === name)) return name;
    const k = String(name || '').toLowerCase();
    const t = k && liste.find((l) => l.n.toLowerCase() === k || (l.w || []).includes(k));
    if (t) return t.n;
    return fueKA(this._hass.states[this._config.konfig]).standard || liste[0].n;
  }
  _hinzu() {
    const t = this._el.inp.value.trim(); if (!t) return;
    const esc = (v) => v.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    const genannt = this._lListe().some((l) => [l.n, ...(l.w || [])].some((w) => w && new RegExp(`(^|\\s)${esc(w)}s?(\\s|$)`, 'i').test(t)));
    const text = !genannt && this._tab && this._tab !== 'Alle' ? `${t} ${fueDe() ? 'bei' : 'at'} ${this._tab}` : t;
    if (!fueRuhig()) {
      const f = fueFlugStart(this._el.inp, t, fueZaehl('fue-baer-einkauf') ? 1 + Math.floor(Math.random() * 21) : 0); f.vorher = new Set(this._items.map((i) => i.uid)); this._flug = f;
      setTimeout(() => { if (this._flug === f && f.phase === 'warten') { this._flug = null; fueFlugVerpuffen(this.shadowRoot, f); } }, 2500);
    }
    this._svc('todo', 'add_item', { entity_id: this._config.entity, item: text });
    this._el.inp.value = '';
    this._vorschlaege();
  }
  /** Gekaufte Artikel aus der Historie: je Name Anzahl, Kauftage, üblicher Laden, Abteilung, ob er wieder dran wäre */
  _kaeufe() {
    if (this._kCache && this._kCache.von === this._hItems) return this._kCache.k;
    const je = new Map();
    for (const it of this._hItems || []) {
      const m = this._meta(it); if (!m || !m.n || !m.d) continue;
      const key = String(m.n).toLowerCase().trim();
      const e = je.get(key) || { n: m.n, key, zahl: 0, tage: new Set(), laeden: {}, a: '' };
      e.zahl += 1; e.tage.add(m.d); if (m.a) e.a = m.a;
      const l = m.l ? this._laden(m.l) : ''; if (l) e.laeden[l] = (e.laeden[l] || 0) + 1;
      je.set(key, e);
    }
    const jetzt = Date.now();
    const k = [...je.values()].map((e) => {
      const tage = [...e.tage].sort(); const erst = Date.parse(tage[0]); const letzt = Date.parse(tage[tage.length - 1]);
      // Üblicher Abstand ab drei Kauftagen; „wieder dran“, wenn seit dem letzten Kauf fast so viel Zeit vergangen ist
      const abstand = tage.length >= 3 ? (letzt - erst) / (tage.length - 1) : 0;
      const l = Object.keys(e.laeden).sort((x, y) => e.laeden[y] - e.laeden[x])[0] || '';
      return { n: e.n, key: e.key, zahl: e.zahl, tage: tage.length, letzt, l, a: e.a, dran: abstand > 0 && jetzt - letzt >= abstand * 0.9 };
    });
    this._kCache = { von: this._hItems, k };
    return k;
  }
  _offeneNamen() {
    return new Set(this._items.filter((i) => i.status === 'needs_action').map((i) => { const m = this._meta(i); return String((m && m.n) || i.summary || '').toLowerCase().trim(); }));
  }
  _vorschlaege() {
    const vk = this._el && this._el.vk; if (!vk) return;
    const add = vk.parentElement;
    const inhalt = this._vkOffen && this._hass && !this._gross && !this._lEdit ? (this._el.inp.value.trim() ? this._vkTippen(this._el.inp.value.trim()) : this._vkOft()) : null;
    if (!inhalt) { vk.hidden = true; vk.replaceChildren(); add.classList.remove('vkoffen'); return; }
    vk.replaceChildren(inhalt); vk.hidden = false; add.classList.add('vkoffen');
  }
  _vkEl(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  _vkIcon(icon) { const i = document.createElement('ha-icon'); i.setAttribute('icon', icon); return i; }
  /** Feld leer: was oft gekauft wird und gerade nicht auf der Liste steht, im gewählten Laden; „wieder dran“ zuerst */
  _vkOft() {
    const offen = this._offeneNamen(); const tab = this._tab && this._tab !== 'Alle' ? this._tab : '';
    const k = this._kaeufe().filter((e) => e.tage >= 2 && !offen.has(e.key) && (!tab || !e.l || e.l === tab))
      .sort((a, b) => (b.dran - a.dran) || (b.zahl - a.zahl) || (b.letzt - a.letzt)).slice(0, 14);
    if (!k.length) return null;
    const f = document.createDocumentFragment();
    const kopf = this._vkEl('div', 'kopf'); kopf.append(this._vkIcon('mdi:history'), this._vkEl('span', '', 'Oft gekauft'));
    if (k.some((e) => e.dran)) { const leg = this._vkEl('span', 'leg'); leg.append(this._vkEl('i'), this._vkEl('span', '', 'wieder dran')); kopf.append(leg); }
    const chips = this._vkEl('div', 'chips');
    k.forEach((e) => {
      const c = this._vkEl('span', 'c' + (e.dran ? ' f' : '')); c.setAttribute('role', 'button');
      if (e.dran) c.title = 'Wäre wieder dran';
      c.append(this._vkIcon('mdi:plus'), this._vkEl('span', '', e.n));
      c.addEventListener('click', () => this._vkNehmen(e));
      chips.append(c);
    });
    f.append(kopf, chips);
    return f;
  }
  /** Beim Tippen: Artikel, die schon drauf stehen (+1), und früher gekaufte; höchstens zwei */
  _vkTippen(q) {
    const w = q.toLowerCase().replace(/^\d+([.,]\d+)?\s*(×|x|stk\.?|stück|g|kg|ml|l|pck\.?)?\s+/i, '').trim();
    if (w.length < 2) return null;
    const passt = (n) => {
      const s = String(n).toLowerCase();
      return s.startsWith(w) ? 3 : s.split(/[\s-]+/).some((x) => x.startsWith(w)) ? 2 : w.length >= 3 && s.includes(w) ? 1 : 0;
    };
    const zeilen = [];
    this._items.forEach((it) => {
      if (it.status !== 'needs_action') return;
      const m = this._meta(it); const p = m && m.n ? passt(m.n) : 0;
      if (p) zeilen.push({ p: p + 10, it, m });
    });
    const offen = this._offeneNamen();
    this._kaeufe().forEach((e) => { const p = offen.has(e.key) ? 0 : passt(e.n); if (p) zeilen.push({ p, e }); });
    if (!zeilen.length) return null;
    zeilen.sort((a, b) => (b.p - a.p) || ((b.e ? b.e.zahl : 0) - (a.e ? a.e.zahl : 0)));
    const tab = this._tab && this._tab !== 'Alle' ? this._tab : '';
    const name = (n) => {
      const b = document.createElement('b');
      if (String(n).toLowerCase().startsWith(w)) b.append(this._vkEl('u', '', String(n).slice(0, w.length)), document.createTextNode(String(n).slice(w.length)));
      else b.textContent = n;
      return b;
    };
    const f = document.createDocumentFragment();
    zeilen.slice(0, 2).forEach((z) => {
      const d = this._vkEl('div', 'z' + (z.it ? ' d' : '')); d.setAttribute('role', 'button');
      const ic = this._vkEl('span', 'ic'); ic.append(this._vkIcon(z.it ? 'mdi:cart-outline' : 'mdi:history'));
      const tx = this._vkEl('span', 'tx');
      const pl = this._vkEl('span', 'pl');
      if (z.it) {
        tx.append(name(z.m.n), this._vkEl('small', '', ['Steht schon drauf', z.m.q, this._laden(z.m.l)].filter(Boolean).join(' · ')));
        pl.textContent = '+1';
        d.addEventListener('click', () => this._vkPlus(z.it, z.m));
      } else {
        const e = z.e;
        tx.append(name(e.n), this._vkEl('small', '', [e.a, `${e.zahl}× gekauft`, e.l !== tab ? e.l : '', fueVor(e.letzt)].filter(Boolean).join(' · ')));
        pl.append(this._vkIcon('mdi:plus'));
        d.addEventListener('click', () => this._vkNehmen(e));
      }
      d.append(ic, tx, pl); f.append(d);
    });
    return f;
  }
  _vkNehmen(e) {
    const text = e.l ? `${e.n} ${fueDe() ? 'bei' : 'at'} ${e.l}` : e.n;
    this._svc('todo', 'add_item', { entity_id: this._config.entity, item: text });
    fueHaptik('light'); this._el.inp.value = ''; this._vorschlaege();
  }
  _vkPlus(it, m) {
    this._svc('todo_app', 'update_shopping_item', { item: it.uid, field: 'quantity', value: fueMehr(m.q) });
    fueHaptik('light'); this._el.inp.value = ''; this._vorschlaege();
  }
  // Neuzeichnen aus Abo, Speichern und Netz im nächsten Bild bündeln: kommen Antwort und Abo-Update kurz nacheinander,
  // wird die Liste einmal statt zwei- bis dreimal neu gebaut (jeder Neubau kostet auf dem Handy spürbar Zeit)
  _bald() { if (!this._baldR) this._baldR = requestAnimationFrame(() => { this._baldR = 0; this._zeichnen(); }); }
  _zeichnen() {
    if (this._baldR) { cancelAnimationFrame(this._baldR); this._baldR = 0; }
    if (!this._hass || !this._el) return;
    if (this._aw && (this._gross || this._lEdit)) this._awWeg();
    this._awDa = [];
    const gleitVor = fueGleitMessen(this._el.liste, ':scope > *', (el) => el.dataset.uid || (el.dataset.ed ? 'ed:' + el.dataset.ed : el.classList.contains('grp') ? 'grp:' + el.textContent : el.classList.contains('wkopf') ? 'wkopf' : el.classList.contains('leer') ? 'leer' : null));
    if (this._vkOffen) this._vorschlaege();
    fueZiehen(this, () => this._aktualisieren());
    const ent = this._hass.states[this._config.entity];
    const k = this._hass.states[this._config.konfig];
    const ka = fueKA(k); const emo = ka.emoji;
    this.shadowRoot.querySelector('#titel').replaceChildren(fueTitelEl(`${emo ? emo + ' ' : ''}${(ent && ent.attributes.friendly_name) || 'Einkauf'}`, 22));
    const laeden = ka.laeden;
    const std = ka.standard || Object.keys(laeden)[0];
    const pers = this._personen();
    if (!this._pf) this._pf = new Set(['', ...pers.map((p) => p.id)]);
    if (!this._tab || (this._tab !== 'Alle' && Object.keys(laeden).length && !(this._tab in laeden))) this._tab = std;
    const alle = this._items.map((it) => {
      const m = this._meta(it); const v = it.vorl || {};
      return { it, m: m ? { ...m, l: this._laden(m.l) } : { n: v.n || it.summary, q: '', l: (v.l && this._laden(v.l)) || std, p: '', a: v.a || fueSonst(this._hass), u: 0, roh: true } };
    });
    this._el.wahl.style.display = this._gross || this._lEdit || !alle.length ? 'none' : '';
    if (this._aw && this._aw.kopf.parentNode !== this._el.card) this._el.tabs.before(this._aw.kopf);
    if (this._lEdit && !this._gross) {
      [this._el.tabs, this._el.eingabe, this._el.fil, this._el.wagen, this._el.stk, this._el.st].forEach((x) => { x.style.display = 'none'; });
      this._el.liste.replaceChildren(this._laedenEditor()); this._gleitAnsicht = null;
      return;
    }
    [this._el.tabs, this._el.fil].forEach((x) => { x.style.display = ''; });
    this._el.card.classList.toggle('gross', this._gross);
    this._el.modus.classList.toggle('an', this._gross);
    this._el.eingabe.style.display = this._gross || (this._offen && this.clientWidth <= 720 && this.hasAttribute('eingebettet') && !this.hasAttribute('leiste')) ? 'none' : '';
    this.toggleAttribute('gross', this._gross);
    const tabs = ['Alle', ...Object.keys(laeden)];
    if (this._gross) {
      const kopf = document.createElement('div'); kopf.className = 'lkopf';
      const n = alle.filter((x) => x.it.status === 'needs_action' && (this._tab === 'Alle' || x.m.l === this._tab)).length;
      const sel = document.createElement('select'); sel.setAttribute('aria-label', 'Laden wechseln');
      tabs.forEach((t) => { const o = document.createElement('option'); o.value = t; o.textContent = t; if (t === this._tab) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', () => { this._tab = sel.value; fueMerk('fue-einkauf-tab', sel.value); this._zeichnen(); });
      const zahl = document.createElement('span'); zahl.textContent = `${n} offen`;
      kopf.append(sel, zahl);
      this._el.tabs.replaceChildren(kopf);
    } else this._el.tabs.replaceChildren(...tabs.map((t) => {
      const e = document.createElement('div'); e.className = 'tab' + (t === this._tab ? ' an' : ''); fueTaste(e); e.setAttribute('aria-pressed', t === this._tab ? 'true' : 'false');
      const n = alle.filter((x) => x.it.status === 'needs_action' && (t === 'Alle' || x.m.l === t)).length;
      e.textContent = t; const i = document.createElement('i'); i.textContent = n; e.appendChild(i);
      e.addEventListener('click', () => { this._tab = t; fueMerk('fue-einkauf-tab', t); this._offen = null; this._zeichnen(); });
      return e;
    }));
    if (pers.length > 1) {
      const f = [document.createTextNode('Für:')];
      pers.forEach((p) => {
        const a = this._av(p.id); a.classList.toggle('an', this._pf.has(p.id)); fueTaste(a); a.setAttribute('aria-pressed', this._pf.has(p.id) ? 'true' : 'false'); a.setAttribute('aria-label', p.n);
        a.addEventListener('click', () => { this._pf.has(p.id) ? this._pf.delete(p.id) : this._pf.add(p.id); this._zeichnen(); });
        f.push(a);
      });
      this._el.fil.replaceChildren(...f);
    }
    const sicht = alle.filter((x) => (this._tab === 'Alle' || x.m.l === this._tab) && this._pf.has(x.m.p || ''));
    const offen = sicht.filter((x) => x.it.status === 'needs_action');
    this._offenSicht = offen.map((x) => x.it.uid);
    const grenze = this._wagenBis();
    const zeit = (x) => { const d = Date.parse(x.m.xt || x.it.completed || ''); return isNaN(d) ? 0 : d; };
    const fertigAlle = sicht.filter((x) => x.it.status === 'completed');
    const versteckt = fertigAlle.filter((x) => grenze && zeit(x) <= grenze);
    const fertig = this._zeigAus ? fertigAlle : fertigAlle.filter((x) => !versteckt.includes(x));
    const reihe = this._tab === 'Alle' ? [...new Set(Object.values(laeden).flat())] : (laeden[this._tab] || []);
    const gruppen = [...reihe, ...new Set(offen.map((x) => x.m.a).filter((a) => !reihe.includes(a)))];
    const out = [];
    gruppen.forEach((g) => {
      const z = offen.filter((x) => (x.m.a || fueSonst(this._hass)) === g).sort((a, b) => (b.m.u || 0) - (a.m.u || 0) || a.m.n.localeCompare(b.m.n, 'de'));
      if (!z.length) return;
      const h = document.createElement('div'); h.className = 'grp'; h.textContent = g; out.push(h);
      z.forEach((x) => out.push(...this._zeile(x, laeden, reihe)));
    });
    if (!out.length) { const l = document.createElement('div'); l.className = 'leer'; l.textContent = 'Nichts zu kaufen'; out.push(l); }
    if (fertigAlle.length) {
      // Kopf „Im Wagen“ wie „Erledigt“ bei den Aufgaben: Pfeil, Zähler, rechts die Knöpfe
      const wk = document.createElement('div'); wk.className = 'wkopf';
      if (fertig.length) { fueTaste(wk); wk.setAttribute('aria-expanded', this._wagen ? 'true' : 'false'); wk.appendChild(fueSym(this._wagen ? 'mdi:chevron-down' : 'mdi:chevron-right')); }
      wk.appendChild(document.createTextNode(fertig.length ? 'Im Wagen' : 'Wagen leer'));
      if (fertig.length) { const z = document.createElement('span'); z.className = 'anz'; z.textContent = fertig.length; wk.appendChild(z); }
      const sp = document.createElement('span'); sp.className = 'sp'; wk.appendChild(sp);
      if (fertig.length && !this._zeigAus) {
        const b = document.createElement('button'); b.textContent = 'Wagen ausblenden';
        b.addEventListener('click', (e) => { e.stopPropagation(); fueHaptik('light'); fueAbschnittZu(wk, () => {}); this._wagen = false; this._wagenAus(); });
        wk.appendChild(b);
      }
      if (versteckt.length) {
        const v = document.createElement('button'); v.textContent = this._zeigAus ? 'Ausgeblendete verbergen' : `Ausgeblendete anzeigen (${versteckt.length})`;
        v.addEventListener('click', (e) => { e.stopPropagation(); this._zeigAus = !this._zeigAus; this._wagen = this._zeigAus || this._wagen; this._zeichnen(); });
        wk.appendChild(v);
      }
      wk.addEventListener('click', () => {
        if (!fertig.length) return;
        const auf = !this._wagen;
        const los = () => { this._wagen = auf; this._zeichnen(); fuePfeilDrehen(this._el.liste.querySelector(':scope > .wkopf'), auf); };
        if (auf) los(); else fueAbschnittZu(wk, los);
      });
      out.push(wk);
      if (this._wagen) fertig.forEach((x) => out.push(...this._zeile(x, laeden, reihe)));
    }
    // wie bei den Aufgaben: Zeilen gleiten statt zu springen, nur innerhalb derselben Ansicht (Laden, Filter, Modus)
    const ansicht = [this._tab, [...this._pf].sort().join(','), this._gross ? 'g' : ''].join('|');
    const gleiten = this._gleitAnsicht === ansicht; this._gleitAnsicht = ansicht;
    this._el.liste.replaceChildren(...out);
    fueFlugPruefen(this.shadowRoot, this._el.liste, this._flug, () => { this._flug = null; });
    this._el.wagen.style.display = 'none';
    this._statZeichnen(); this._awMalen();
    this.dispatchEvent(new CustomEvent('fue-ek'));
    this._fuellen();
    if (gleiten && !(this._ruheBis > Date.now())) fueGleitAnwenden(gleitVor);
  }
  _zeile(x, laeden, reihe) {
    const { it, m } = x;
    const e = document.createElement('div');
    const haken = '<svg width="16" height="16" viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const laeuft = this._abhaken.has(it.uid);
    e.className = 'it' + (m.u ? ' dr' : '') + (it.status === 'completed' || laeuft ? ' ok' : '') + (laeuft ? ' tick' : '');
    const cb = document.createElement('div'); cb.className = 'cb';
    if (it.status === 'completed' || laeuft) cb.innerHTML = haken;
    fueTaste(cb, 'checkbox', it.status === 'completed' || laeuft); cb.setAttribute('aria-label', m.n);
    const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = m.n;
    if (m.u) { const f = fueSym('mdi:flag'); f.className = 'drf'; f.setAttribute('aria-label', 'dringend'); f.setAttribute('role', 'img'); nm.prepend(f); }
    if (m.q) { const q = document.createElement('span'); q.textContent = ` · ${m.q}`; nm.appendChild(q); }
    const sub = [it.status === 'completed' ? fueWer(this._hass, m) : '', this._tab === 'Alle' ? m.l : '', m.s === 'alexa' ? 'per Alexa' : m.s === 'google' ? 'per Gemini' : '', m.no ? String(m.no).split('\n')[0] : '', m.roh ? 'wird eingeordnet …' : ''].filter(Boolean).join(' · ');
    if (sub || it.haengt) { const s = document.createElement('span'); s.className = 'sub'; s.textContent = sub; if (it.haengt) s.appendChild(fueWartet()); nm.appendChild(s); }
    if (this._aw && !laeuft) return [this._awReihe(it.uid, e.className, m.n, nm, ...(m.p ? [this._av(m.p)] : []))];
    e.append(cb, nm);
    if (m.p) e.appendChild(this._av(m.p));
    const mehr = document.createElement('button'); mehr.className = 'mehr'; mehr.appendChild(fueSym('mdi:chevron-down')); mehr.setAttribute('aria-label', 'Bearbeiten'); mehr.setAttribute('aria-expanded', this._offen === it.uid ? 'true' : 'false');
    if (!this._gross && !m.roh) e.appendChild(mehr);
    const umschalten = () => {
      if (this._abhaken.has(it.uid)) return;
      const roh = this._meta(it);
      const mitWer = (x, xt) => (roh ? { description: '⚙ ' + JSON.stringify({ ...roh, x, xt, xs: undefined }) } : {});
      if (it.status === 'completed') { fueHaptik('light'); this._svc('todo', 'update_item', { entity_id: this._config.entity, item: it.uid, status: 'needs_action', ...mitWer('', '') }); return; }
      fueHaptik('success');
      const rest = (this._offenSicht || []).filter((u) => u !== it.uid && !this._abhaken.has(u));
      if (it.status === 'needs_action' && rest.length === 0) { setTimeout(() => fueFeiern(this.shadowRoot, 'Alles erledigt!', 'wagen'), 450); if (this._gross) setTimeout(() => { if (this._gross) this._modus(false); }, 4000); }
      this._abhaken.add(it.uid);
      e.classList.add('ok', 'tick'); cb.innerHTML = haken;
      const zst = (z) => { (this._abZ = this._abZ || new Map()).set(it.uid, z); };
      const akt = () => { const w = this._abW && this._abW.get(it.uid); return w && w.isConnected ? w : wr; };
      setTimeout(() => { zst('raus'); (akt().querySelector(':scope > .it') || e).classList.add('raus'); }, 200);
      setTimeout(() => {
        zst('zu'); fueKopfZu(akt(), 'grp');
        fueZuklappen(akt()).then(() => this._svc('todo', 'update_item', { entity_id: this._config.entity, item: it.uid, status: 'completed', ...mitWer(fueIch(this._hass), new Date().toISOString()) })
          .finally(() => { this._abhaken.delete(it.uid); this._abZ.delete(it.uid); if (this._abW) this._abW.delete(it.uid); this._bald(); }));
      }, 260);
    };
    const wr = document.createElement('div'); wr.className = 'wr'; wr.dataset.uid = it.uid;
    if (laeuft) { (this._abW = this._abW || new Map()).set(it.uid, wr); const z = this._abZ && this._abZ.get(it.uid); if (z) e.classList.add('raus'); if (z === 'zu') wr.style.display = 'none'; }
    if (this._flug && this._flug.phase !== 'fertig' && !this._flug.vorher.has(it.uid) && it.status === 'needs_action') { wr.classList.add('wartet'); wr.dataset.flug = '1'; }
    const bg = document.createElement('div'); bg.className = 'wbg';
    const wl = document.createElement('span'); wl.className = 'wl'; wl.append(fueSym(it.status === 'completed' ? 'mdi:undo' : 'mdi:cart-check'), document.createTextNode(it.status === 'completed' ? 'zurück' : 'Im Wagen'));
    const wd = document.createElement('button'); wd.className = 'wd'; wd.textContent = 'Löschen';
    wd.addEventListener('click', (ev) => { ev.stopPropagation(); this._offenWisch = null; fueHaptik('light'); if (it.status === 'needs_action') fueKopfZu(wr, 'grp'); fueZuklappen(wr); this._svc('todo', 'remove_item', { entity_id: this._config.entity, item: it.uid }); });
    bg.append(wl, wd); wr.append(bg, e);
    if (this._offenWisch === it.uid) { e.style.transform = 'translateX(-96px)'; bg.classList.add('rot'); }
    let x0 = null, y0 = 0, dx = 0, wisch = false;
    e.addEventListener('touchstart', (ev) => { const t = ev.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; wisch = false; e.style.transition = 'none'; }, { passive: true });
    e.addEventListener('touchmove', (ev) => {
      if (x0 === null) return;
      const t = ev.touches[0]; const ddx = t.clientX - x0; const ddy = t.clientY - y0;
      if (!wisch && Math.abs(ddx) > 12 && Math.abs(ddx) > Math.abs(ddy) * 1.5) wisch = true;
      if (!wisch) return;
      dx = ddx + (this._offenWisch === it.uid ? -96 : 0);
      bg.classList.toggle('rot', dx < 0); bg.classList.toggle('gruen', dx > 0);
      e.style.transform = `translateX(${Math.max(-140, Math.min(140, dx))}px)`;
    }, { passive: true });
    e.addEventListener('touchend', () => {
      if (x0 === null) return; x0 = null;
      e.style.transition = '';
      if (!wisch) return;
      e._wischte = true; setTimeout(() => { e._wischte = false; }, 350);
      if (dx > 80) { e.style.transform = ''; this._offenWisch = null; bg.classList.remove('gruen'); umschalten(); }
      else if (dx < -60) { e.style.transform = 'translateX(-96px)'; this._offenWisch = it.uid; fueHaptik('light'); }
      else { e.style.transform = ''; bg.classList.remove('rot', 'gruen'); if (this._offenWisch === it.uid) this._offenWisch = null; }
    });
    e.addEventListener('touchcancel', () => {
      if (x0 === null) return; x0 = null;
      e.style.transition = '';
      e.style.transform = this._offenWisch === it.uid ? 'translateX(-96px)' : '';
      if (!e.style.transform) bg.classList.remove('rot', 'gruen');
    });
    cb.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (e._wischte) return;
      if (this._offenWisch) { this._offenWisch = null; this._zeichnen(); return; }
      umschalten();
    });
    // langer Druck (Handy): Auswahl starten. Android schickt dazu selbst ein contextmenu, das Loslassen ergibt keinen Klick.
    let lp = null, lx = 0, ly = 0;
    const lpStop = () => { clearTimeout(lp); lp = null; };
    const lang = () => { lpStop(); if (e._lang || this._gross) return; e._lang = true; this._awStart([it.uid]); };
    e.addEventListener('touchstart', (ev) => {
      lpStop(); e._lang = false; if (this._gross || ev.touches.length !== 1 || (ev.target.closest && ev.target.closest('.cb, .mehr'))) return;
      lx = ev.touches[0].clientX; ly = ev.touches[0].clientY; e._finger = true; lp = setTimeout(lang, 480);
    }, { passive: true });
    e.addEventListener('touchmove', (ev) => { if (lp && (Math.abs(ev.touches[0].clientX - lx) > 8 || Math.abs(ev.touches[0].clientY - ly) > 8)) lpStop(); }, { passive: true });
    ['touchend', 'touchcancel'].forEach((t) => e.addEventListener(t, (ev) => { lpStop(); e._finger = false; if (e._lang && ev.cancelable) ev.preventDefault(); }));
    e.addEventListener('contextmenu', (ev) => { if (!e._finger || this._gross) return; ev.preventDefault(); lang(); });
    e.addEventListener('click', (ev) => {
      if (e._wischte || e._lang) return;
      if (this._offenWisch) { this._offenWisch = null; this._zeichnen(); return; }
      if (!this._gross && (ev.ctrlKey || ev.metaKey || ev.shiftKey)) { this._awStart([it.uid]); return; }
      if (this._gross || m.roh) { umschalten(); return; }
      this._offen = this._offen === it.uid ? null : it.uid; this._zeichnen();
    });
    mehr.addEventListener('click', (ev) => { ev.stopPropagation(); this._offen = this._offen === it.uid ? null : it.uid; this._zeichnen(); });
    if (this._offen !== it.uid) return [wr];
    const ed = document.createElement('div'); ed.className = 'ed'; ed.dataset.ed = it.uid;
    const setz = (feld, wert) => this._svc('todo_app', 'update_shopping_item', { item: it.uid, field: FUE_FELD[feld], value: String(wert) });
    wr.classList.add('auf');
    const feld = (titel, inhalt) => { const d = document.createElement('label'); d.className = 'fd'; const b = document.createElement('span'); b.textContent = titel; d.append(b, inhalt); return d; };
    const auswahl = (werte, akt, fn, text) => {
      const sel = document.createElement('select');
      const liste = akt && !werte.includes(akt) ? [akt, ...werte] : werte;
      liste.forEach((w) => { const o = document.createElement('option'); o.value = w; o.textContent = text ? text(w) : w; if (w === akt) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', () => fn(sel.value));
      return sel;
    };
    const nr = document.createElement('div'); nr.className = 'nrow';
    const ni = document.createElement('input'); ni.value = m.n || ''; ni.placeholder = 'Artikel'; ni.className = 'nin';
    const qi = document.createElement('input'); qi.value = m.q || ''; qi.placeholder = 'Menge'; qi.className = 'qin';
    ni.addEventListener('change', () => { const v = ni.value.trim(); if (v && v !== m.n) setz('n', v); });
    qi.addEventListener('change', () => { const v = qi.value.trim(); if (v !== (m.q || '')) setz('q', v); });
    [ni, qi].forEach((x) => x.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') x.blur(); }));
    nr.append(ni, qi);
    const g2 = document.createElement('div'); g2.className = 'g2';
    g2.append(
      feld('Laden', auswahl(Object.keys(laeden), m.l, (v) => setz('l', v))),
      feld('Abteilung', auswahl(laeden[m.l] || reihe, m.a, (v) => setz('a', v))),
    );
    const fuer = document.createElement('div'); fuer.className = 'fuer';
    const ft = document.createElement('span'); ft.className = 'ft'; ft.textContent = 'Für'; fuer.appendChild(ft);
    const alle = document.createElement('button'); alle.className = 'pa alle' + (!m.p ? ' an' : ''); alle.textContent = 'alle';
    alle.addEventListener('click', () => setz('p', '')); fuer.appendChild(alle);
    this._personen().forEach((p) => {
      const a = this._av(p.id); a.classList.add('pa'); if (m.p === p.id) a.classList.add('an');
      a.addEventListener('click', () => setz('p', m.p === p.id ? '' : p.id)); fuer.appendChild(a);
    });
    const sp = document.createElement('span'); sp.className = 'sp'; fuer.appendChild(sp);
    const fl = document.createElement('button'); fl.className = 'fl' + (m.u ? ' an' : ''); fl.innerHTML = `<ha-icon icon="${m.u ? 'mdi:flag' : 'mdi:flag-outline'}"></ha-icon>Dringend`;
    fl.addEventListener('click', () => { fueHaptik('light'); setz('u', m.u ? 0 : 1); }); fuer.appendChild(fl);
    const del = document.createElement('button'); del.className = 'eweg'; del.setAttribute('aria-label', 'Löschen');
    del.innerHTML = '<ha-icon icon="mdi:trash-can-outline"></ha-icon>';
    fueSicherKnopf(del, () => { this._offen = null; if (it.status === 'needs_action') fueKopfZu(wr, 'grp'); fueZuklappen(ed); fueZuklappen(wr); this._svc('todo', 'remove_item', { entity_id: this._config.entity, item: it.uid }); });
    fuer.appendChild(del);
    ed.append(nr, g2);
    // Notiz aus einer anderen App oder einer übernommenen Liste: zeigen, ändern, leeren
    if (m.no) {
      const no = document.createElement('textarea'); no.className = 'notiz'; no.value = m.no; no.rows = Math.min(4, String(m.no).split('\n').length);
      no.addEventListener('change', () => { const v = no.value.trim(); if (v !== m.no) setz('no', v); });
      ed.append(feld('Notiz', no));
    }
    ed.append(fuer);
    return [wr, ed];
  }
  // Mehrfachauswahl (FUE_AUSWAHL)
  _awVor() { this._offen = null; this._offenWisch = null; this._vkOffen = false; if (this.hasAttribute('eingeben')) { this._el.inp.blur(); this.dispatchEvent(new CustomEvent('fue-ek-zu')); } }
  _awMitte() { return this; }
  _awSteht() { return !this.hasAttribute('eingebettet'); }
  _awWahl() { const ids = this._aw.ids; const l = this._items.filter((i) => ids.has(i.uid)); return this._awDa.map((u) => l.find((i) => i.uid === u)).filter(Boolean); }
  _awTaten() {
    const xs = this._awWahl(); const zu = xs.length > 0 && xs.every((i) => i.status === 'completed');
    const uids = xs.map((i) => i.uid); const da = (u) => this._items.find((i) => i.uid === u);
    const haken = (u, an) => {
      const i = da(u); if (!i) return null; const m = this._meta(i);
      // xs: gesammelt abgehakt, zählt in der Integration nicht als „kauft gerade ein“
      const wer = m ? { description: '⚙ ' + JSON.stringify({ ...m, x: an ? fueIch(this._hass) : '', xt: an ? new Date().toISOString() : '', xs: an ? 1 : undefined }) } : {};
      return this._svc('todo', 'update_item', { entity_id: this._config.entity, item: u, status: an ? 'completed' : 'needs_action', ...wer });
    };
    const laeden = Object.keys(fueKA(this._hass.states[this._config.konfig]).laeden);
    return {
      fertig: zu ? ['mdi:undo', 'Zurück', () => { fueHaptik('light'); this._awEnde(); this._awNacheinander(uids, (u) => haken(u, false)); }]
        : ['mdi:cart-check', 'Im Wagen', () => {
          const los = xs.filter((i) => i.status === 'needs_action').map((i) => i.uid);
          fueHaptik('success'); los.forEach((u) => this._abhaken.add(u));
          if (!(this._offenSicht || []).some((u) => !this._abhaken.has(u))) setTimeout(() => fueFeiern(this.shadowRoot, 'Alles erledigt!', 'wagen'), 450);
          this._awEnde(); this._awAbhaken(los, '.it', (u) => haken(u, true), (w) => fueKopfZu(w, 'grp'));
        }],
      ziel: ['mdi:store-outline', 'Laden'],
      titel: xs.length === 1 ? '1 Artikel in anderen Laden' : `${xs.length} Artikel in anderen Laden`,
      ziele: laeden.map((l) => ['mdi:store-outline', l, l]),
      ziehen: (l) => {
        const los = xs.filter((i) => { const m = this._meta(i); return m && this._laden(m.l) !== l; });
        fueHaptik('light'); this._awEnde();
        if (this._tab !== 'Alle' && this._tab !== l) { const ws = los.map((i) => this._wrVon(i.uid)); ws.forEach((w) => fueZuklappen(w)); ws.forEach((w) => fueKopfZu(w, 'grp')); }
        this._awNacheinander(los, (i) => this._svc('todo_app', 'update_shopping_item', { item: i.uid, field: FUE_FELD.l, value: l }));
      },
      weg: () => {
        this._awEnde(); const ws = uids.map((u) => this._wrVon(u)); const offen = xs.map((i) => i.status === 'needs_action');
        ws.forEach((w) => fueZuklappen(w)); ws.forEach((w, i) => { if (offen[i]) fueKopfZu(w, 'grp'); });
        this._awLoeschen(this._config.entity, uids);
      },
    };
  }
  _wrVon(uid) { return this._el.liste.querySelector(`:scope > .wr[data-uid="${CSS.escape(uid)}"]`); }
  getCardSize() { return 6; }
  getGridOptions() { return { columns: 'full' }; }
}
Object.assign(FueEinkauf.prototype, FUE_AUSWAHL);
if (!customElements.get('todo-app-einkauf')) customElements.define('todo-app-einkauf', FueEinkauf);
window.customCards.push({ type: 'todo-app-einkauf', name: fueT('TodoBear: Einkauf'), description: fueT('Einkaufsliste mit Läden, Abteilungen und Personen') });

// Listen: richtet sich nach dem angemeldeten Benutzer. Person, die TodoBear nutzt → Mein Tag,
// Einkauf (gemeinsam, eingebettete todo-app-einkauf) und eigene Listen aus der Liste der Person; alle anderen
// (Kiosk, Wall-Display) sehen nur die Einkaufsliste. Aufgaben-Meta als „⚙ {json}“ in der Beschreibung:
// l Liste, tg Tags, day Mein-Tag-Datum, d fällig (YYYY-MM-DD), r Erinnerung (ISO), rn erinnert, s Kanban-Spalte,
// sub [[Text, 0/1]], st Stern, no Notiz (Markdown), rp Person der Erinnerung. Listen stehen im erledigten
// Merker-Eintrag „⚙ Listen“. Geteilte Listen liegen in der geteilten Aufgabenliste (Merker: [{n, p:[person…]}]),
// dort ist „Mein Tag“ je Person in dy {<person>: Datum} gespeichert; sichtbar nur für Mitglieder.
// Konfiguration: type: custom:todo-app-listen, keine Optionen nötig (Listen und Personen kommen von der Integration)
// Notiz der Aufgaben: gespeichert als Markdown im Feld no (**fett**, *kursiv*, ++unterstrichen++, ~~durchgestrichen~~,
// [Text](Adresse), Zeilen „- “, „1. “, „- [ ] “/„- [x] “, \ vor Zeichen, die wörtlich gemeint sind). Bearbeitet wird sie
// formatiert in einem Editor (contenteditable): fueNotizHtml macht daraus HTML, fueNotizMd liest den Editor zurück.
const fueNotizEsc = (v) => v.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** Ziel eines Links: http(s), mailto, tel; www. und alles, was nach Domain aussieht (spiegel.de/x), mit https:// */
const fueNotizZiel = (u) => {
  u = String(u || '').trim(); if (/^www\./i.test(u)) u = 'https://' + u;
  if (/^(https?:\/\/[^\s/]|mailto:\S|tel:\S)/i.test(u)) return u;
  return /^[^\s/:?#.]+(\.[^\s/:?#.]+)+(:\d+)?([/?#]|$)/.test(u) ? 'https://' + u : '';
};
const FUE_NOTIZ_TAG = { '**': 'b', '*': 'i', '~~': 's', '++': 'u' };
/** Fett und Co. mit einem Stapel wie in CommonMark: Sternchen öffnen nur vor, schließen nur nach einem Zeichen, das kein
 *  Leerraum ist (5 * 3 bleibt Text); ~~ und ++ nur paarweise. Was nicht geschlossen wird, bleibt als Zeichen stehen. */
const fueNotizFormat = (s) => {
  const out = []; const stapel = []; let text = '';
  const leer = (c) => c === undefined || /\s/.test(c);
  const weg = () => { if (text) { out.push(fueNotizEsc(text)); text = ''; } };
  for (let i = 0; i < s.length;) {
    const c = s[i];
    if (c !== '*' && c !== '~' && c !== '+') { text += c; i++; continue; }
    let j = i; while (s[j] === c) j++;
    let n = j - i;
    if (c !== '*' && n !== 2) { text += s.slice(i, j); i = j; continue; }
    weg();
    if (!leer(s[i - 1])) {
      while (n > 0 && stapel.length) {
        const top = stapel[stapel.length - 1];
        if (top.m[0] !== c || n < top.m.length) break;
        out[top.i] = `<${FUE_NOTIZ_TAG[top.m]}>`; out.push(`</${FUE_NOTIZ_TAG[top.m]}>`); stapel.pop(); n -= top.m.length;
      }
    }
    while (n > 0 && !leer(s[j])) { const m = c === '*' ? (n >= 2 ? '**' : '*') : c + c; out.push(m); stapel.push({ m, i: out.length - 1 }); n -= m.length; }
    if (n > 0) out.push(c.repeat(n));
    i = j;
  }
  weg();
  return out.join('');
};
/** Eine Zeile Markdown → HTML. Escapes, Links und nackte Adressen (https://, www.) erst als Platzhalter, damit Sternchen
 *  in Adressen nichts formatieren; Satzzeichen und nicht geöffnete Klammern am Ende gehören nicht zur Adresse. */
const fueNotizInline = (v) => {
  const teile = [];
  const platz = (html) => { teile.push(html); return `\uE000${teile.length - 1}\uE001`; };
  const a = (h, inhalt) => platz(`<a href="${fueNotizEsc(h)}" target="_blank" rel="noopener">${inhalt}</a>`);
  const s = String(v || '')
    .replace(/\\([!-/:-@[-`{-~])/g, (_, c) => platz(fueNotizEsc(c)))
    .replace(/\[([^\]]+)\]\(\s*((?:[^\s()]|\([^\s()]*\))+)\s*\)/g, (g, txt, u) => { const h = fueNotizZiel(u); return h ? a(h, fueNotizFormat(txt)) : g; })
    .replace(/\b(?:https?:\/\/|www\.)[^\s<>"\uE000\uE001]+/gi, (u) => {
      let rest = '';
      while (/[.,;:!?'*]$/.test(u) || (u.endsWith(')') && u.split('(').length < u.split(')').length)) { rest = u.slice(-1) + rest; u = u.slice(0, -1); }
      const h = fueNotizZiel(u);
      return (h ? a(h, fueNotizEsc(u)) : u) + rest;
    });
  let html = fueNotizFormat(s);
  for (let k = 0; k < 4 && html.includes('\uE000'); k++) html = html.replace(/\uE000(\d+)\uE001/g, (_, i) => teile[+i]);
  return html;
};
/** Markdown der Notiz → HTML für Anzeige und Editor (Zeilen als div, Listen als ul/ol, Kästchen als li.nck mit ::before,
 *  damit Enter, Entf und die Schreibmarke im Editor wie in jeder Liste funktionieren) */
const fueNotizHtml = (t) => {
  let html = ''; let typ = null;
  const zu = () => { if (typ) { html += typ === 'ol' ? '</ol>' : '</ul>'; typ = null; } };
  const liste = (art) => { if (typ !== art) { zu(); html += art === 'ol' ? '<ol>' : art === 'cl' ? '<ul class="cl">' : '<ul>'; typ = art; } };
  String(t || '').split('\n').forEach((z) => {
    let mm;
    if ((mm = z.match(/^\s*[-*•] \[( |x)\] ?(.*)$/i))) {
      liste('cl'); html += `<li class="nck${mm[1].trim() ? ' an' : ''}">${fueNotizInline(mm[2]) || '<br>'}</li>`;
    } else if ((mm = z.match(/^\s*[-*•] (.*)$/))) {
      liste('ul'); html += `<li>${fueNotizInline(mm[1]) || '<br>'}</li>`;
    } else if ((mm = z.match(/^\s*\d+[.)] (.*)$/))) {
      liste('ol'); html += `<li>${fueNotizInline(mm[1]) || '<br>'}</li>`;
    } else { zu(); const x = fueNotizInline(z); html += `<div>${x.trim() ? x : '<br>'}</div>`; }
  });
  zu();
  return String(t || '').trim() ? html : '';
};
/** Formatierte Läufe einer Zeile → Markdown. Formate werden in fester Reihenfolge geöffnet (fett, kursiv, unter-, durch-
 *  gestrichen) und von innen geschlossen, Leerraum steht außerhalb der Zeichen; das liest fueNotizFormat wieder ein. */
const fueNotizLaeufe = (laeufe) => {
  const ORD = ['b', 'i', 'u', 's']; const MK = { b: '**', i: '*', u: '++', s: '~~' };
  const gleich = (p, r) => ORD.every((x) => !!p[x] === !!r[x]) && p.a === r.a;
  const L = [];
  laeufe.forEach((r) => { const p = L[L.length - 1]; if (p && gleich(p, r)) p.t += r.t; else L.push({ ...r }); });
  const esc = (t) => t.replace(/\\/g, '\\\\').replace(/\*/g, '\\*').replace(/~~/g, '\\~\\~').replace(/\+\+/g, '\\+\\+')
    .replace(/\[(?=[^\]]*\]\()/g, '\\[');
  const fmt = (runs, modus) => {
    let out = ''; const st = []; let ws = '';
    runs.forEach((r) => {
      const m = r.t.match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m[2]) { ws += r.t; return; }
      const soll = ORD.filter((x) => r[x]);
      let k = 0; while (k < st.length && st[k] === soll[k]) k++;
      while (st.length > k) out += MK[st.pop()];
      out += ws + m[1]; ws = '';
      soll.slice(k).forEach((x) => { out += MK[x]; st.push(x); });
      out += modus === 'roh' ? m[2] : modus === 'text' ? esc(m[2]).replace(/\]/g, '\\]') : esc(m[2]); ws = m[3];
    });
    while (st.length) out += MK[st.pop()];
    return out + ws;
  };
  let out = '';
  for (let i = 0; i < L.length;) {
    let j = i; while (j < L.length && L[j].a === L[i].a) j++;
    const g = L.slice(i, j);
    if (!L[i].a) out += fmt(g);
    else {
      const txt = g.map((x) => x.t).join('').trim();
      const nackt = /^(https?:\/\/|www\.)\S+$/i.test(txt) && fueNotizZiel(txt) === L[i].a && g.every((x) => ORD.every((y) => !!x[y] === !!g[0][y]));
      if (nackt) out += fmt(g, 'roh');
      else {
        const h = L[i].a.replace(/ /g, '%20');
        out += '[' + fmt(g, 'text') + '](' + (/^(?:[^\s()]|\([^\s()]*\))+$/.test(h) ? h : h.replace(/\(/g, '%28').replace(/\)/g, '%29')) + ')';
      }
    }
    i = j;
  }
  return out;
};
const FUE_NOTIZ_BLOCK = /^(DIV|P|LI|UL|OL|H[1-6]|BLOCKQUOTE|PRE|SECTION|ARTICLE|HEADER|FOOTER|ASIDE|NAV|MAIN|FIGURE|FIGCAPTION|TABLE|THEAD|TBODY|TFOOT|TR|TD|TH|DL|DT|DD|ADDRESS|HR)$/;
const FUE_NOTIZ_WEG = /^(STYLE|SCRIPT|HEAD|META|LINK|TITLE|TEMPLATE|NOSCRIPT|IMG|SVG|VIDEO|AUDIO|IFRAME|OBJECT|EMBED|CANVAS|BUTTON|INPUT|SELECT|TEXTAREA|HA-ICON)$/;
/** Editor (oder eingefügtes HTML mit eingefuegt = true) → Markdown. Blöcke und <br> sind Zeilen, das <br> am Ende eines
 *  Blocks nur Platzhalter. Fett/kursiv/… auch aus style (Google Docs, Word), Kästchen aus li.nck, Listen neu nummeriert. */
const fueNotizMd = (wurzel, eingefuegt = false) => {
  const zeilen = []; let laeufe = null; let pre = ''; let liPre = null;
  const zu = () => {
    if (!laeufe) return;
    let z = fueNotizLaeufe(laeufe);
    if (!pre) z = z.replace(/^(\s*)([-•+] )/, '$1\\$2').replace(/^(\s*\d+)([.)] )/, '$1\\$2');
    zeilen.push(pre + z); laeufe = null; pre = '';
  };
  const auf = () => { if (!laeufe) { laeufe = []; pre = liPre || ''; liPre = null; } };
  const art = (el, f) => {
    const s = el.style || {}; const t = el.tagName; const n = { ...f };
    const fw = String(s.fontWeight || '');
    if (/^(B|STRONG|H[1-6])$/.test(t)) n.b = !/^(normal|lighter|[1-4]00)$/.test(fw); else if (/^(bold|bolder|[6-9]00)$/.test(fw)) n.b = true; else if (/^(normal|[1-4]00)$/.test(fw)) n.b = false;
    if (/^(I|EM|CITE|VAR)$/.test(t) || s.fontStyle === 'italic') n.i = true; else if (s.fontStyle === 'normal') n.i = false;
    const td = String(s.textDecorationLine || s.textDecoration || '');
    if (/^(U|INS)$/.test(t) || /underline/.test(td)) n.u = true;
    if (/^(S|STRIKE|DEL)$/.test(t) || /line-through/.test(td)) n.s = true;
    if (t === 'A') n.a = el.dataset && el.dataset.neu ? '' : fueNotizZiel(el.getAttribute('href'));
    return n;
  };
  const br = () => { if (laeufe) zu(); else { zeilen.push(liPre || ''); liPre = null; } };
  // <br> als letztes im Block ist nur Platzhalter (leere Zeile hält ihre Höhe), außer direkt nach einem anderen <br>
  const amEnde = (k) => { for (let n = k; n && n !== wurzel; n = n.parentNode) { if (n.nextSibling) return false; if (n.parentNode && n.parentNode.nodeType === 1 && FUE_NOTIZ_BLOCK.test(n.parentNode.tagName)) return true; } return false; };
  const geh = (knoten, f) => {
    for (const k of knoten.childNodes) {
      if (k.nodeType === 3) {
        let t = k.data.replace(/\u00a0/g, ' ');
        if (eingefuegt) { t = t.replace(/[\t\n\r ]+/g, ' '); if (!laeufe && !t.trim()) continue; auf(); laeufe.push({ ...f, t }); continue; }
        t.split('\n').forEach((x, i) => { if (i) br(); if (x) { auf(); laeufe.push({ ...f, t: x }); } });
        continue;
      }
      if (k.nodeType !== 1) continue;
      const tag = k.tagName;
      if (FUE_NOTIZ_WEG.test(tag)) continue;
      if (tag === 'BR') { if (amEnde(k)) { if (k.previousSibling && k.previousSibling.nodeName === 'BR') zeilen.push(''); continue; } br(); continue; }
      const nf = art(k, f);
      if (!FUE_NOTIZ_BLOCK.test(tag)) { geh(k, nf); continue; }
      zu(); const vorher = zeilen.length;
      if (tag === 'LI') {
        const ol = k.parentElement && k.parentElement.tagName === 'OL';
        const nr = ol ? [...k.parentElement.children].filter((x) => x.tagName === 'LI').indexOf(k) + 1 : 0;
        liPre = k.classList.contains('nck') ? (k.classList.contains('an') ? '- [x] ' : '- [ ] ') : ol ? `${nr}. ` : '- ';
      }
      geh(k, nf);
      if (laeufe) zu(); else if (zeilen.length === vorher && tag !== 'UL' && tag !== 'OL') { zeilen.push(liPre || ''); liPre = null; }
      if (tag === 'LI') liPre = null;
    }
  };
  geh(wurzel, {});
  zu();
  while (zeilen.length && !zeilen[0].trim()) zeilen.shift();
  while (zeilen.length && /^\s*([-*•] (\[[ x]\] ?)?|\d+[.)] )?\s*$/i.test(zeilen[zeilen.length - 1])) zeilen.pop();
  return zeilen.join('\n').replace(/\s+$/, '');
};
/** Auswahl im Editor als Range (auch im Shadow DOM: getSelection der Wurzel, sonst getComposedRanges) oder null */
const fueNotizBereich = (ed) => {
  const wz = ed.getRootNode(); const sel = wz.getSelection ? wz.getSelection() : document.getSelection(); if (!sel) return null;
  let r = null;
  if (sel.rangeCount) { const x = sel.getRangeAt(0); if (ed.contains(x.startContainer)) r = x.cloneRange(); }
  if (!r && sel.getComposedRanges) {
    let c = null;
    try { c = sel.getComposedRanges({ shadowRoots: [wz] })[0]; } catch (e) { try { c = sel.getComposedRanges(wz)[0]; } catch (e2) { /* egal */ } }
    if (c && ed.contains(c.startContainer)) { r = document.createRange(); r.setStart(c.startContainer, c.startOffset); r.setEnd(c.endContainer, c.endOffset); }
  }
  return r && ed.contains(r.endContainer) ? r : null;
};
/** Notiz als Klartext (für die Suche): ohne Formatierungszeichen und Escapes, Links als ihr Text */
const fueNotizKlar = (() => {
  const zwischen = new Map(); let d = null;
  return (t) => {
    t = String(t || ''); if (!t) return '';
    let v = zwischen.get(t);
    if (v === undefined) {
      d = d || document.createElement('div'); d.innerHTML = fueNotizHtml(t); v = d.textContent;
      if (zwischen.size > 300) zwischen.clear(); zwischen.set(t, v);
    }
    return v;
  };
})();
// <fueFundstelle>
/** Suchtext vergleichbar machen: NFC, weil Dateinamen vom Mac oder iPhone Umlaute zerlegt speichern (u + ¨) */
const fueSuchText = (t) => String(t || '').normalize('NFC');
/** Ausschnitt um den Treffer als [davor, Treffer, danach], null ohne Treffer. q ist klein geschrieben. */
const fueFundstelle = (t, q) => {
  const s = fueSuchText(t).replace(/\s+/g, ' ').trim(); const i = s.toLowerCase().indexOf(q); if (i < 0) return null;
  let von = i > 24 ? i - 16 : 0;
  if (von) { const w = s.indexOf(' ', von - 1); if (w >= 0 && w < i - 1) von = w + 1; } // möglichst am Wortanfang
  return [(von ? '…' : '') + s.slice(von, i), s.slice(i, i + q.length), s.slice(i + q.length, i + q.length + 120)];
};
// </fueFundstelle>
const fueNotizEl = (n) => (n.nodeType === 1 ? n : n.parentElement);
const fueNotizBefehl = (cmd, wert) => { try { document.execCommand('styleWithCSS', false, false); } catch (e) { /* egal */ } try { return document.execCommand(cmd, false, wert); } catch (e) { return false; } };
const fueNotizAuspacken = (a) => { const p = a.parentNode; if (!p) return; while (a.firstChild) p.insertBefore(a.firstChild, a); p.removeChild(a); };
// Statistik (Seite „Statistik“ der Karte „Listen“): Zeiträume, Fächer und kleine Rechenhilfen. Datumsschlüssel sind
// lokale Tage als „JJJJ-MM-TT“, so lassen sie sich als Text vergleichen.
const fueIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fueAusIso = (s) => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const fueKw = (d) => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const w = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - w); return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7); };
const fueZahl = (v, stellen) => Number(v).toLocaleString(fueLoc(), { maximumFractionDigits: stellen === undefined ? 1 : stellen });
const fueMedian = (a) => { if (!a.length) return null; const s = [...a].sort((p, q) => p - q); const i = s.length >> 1; return s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
/** Zeitraum: Woche (ab Montag), Monat oder Jahr, vers = 0 der jetzige, -1 der davor … */
const fueStatZeitraum = (art, vers, heute) => {
  let von; let bis;
  if (art === 'woche') { von = new Date(heute); von.setDate(von.getDate() - ((von.getDay() + 6) % 7) + 7 * vers); bis = new Date(von); bis.setDate(bis.getDate() + 7); }
  else if (art === 'jahr') { von = new Date(heute.getFullYear() + vers, 0, 1); bis = new Date(von.getFullYear() + 1, 0, 1); }
  else { von = new Date(heute.getFullYear(), heute.getMonth() + vers, 1); bis = new Date(von.getFullYear(), von.getMonth() + 1, 1); }
  const ende = new Date(Math.min(bis - 1, heute.getTime() + 864e5 - 1)); ende.setHours(0, 0, 0, 0);
  const tage = Math.max(1, Math.round((ende - von) / 864e5) + 1);
  return { art, von, bis, vonI: fueIso(von), bisI: fueIso(bis), ende, tage, im: (t) => !!t && t >= fueIso(von) && t < fueIso(bis) };
};
/** Fächer eines Zeitraums für Diagramme: Tage (Woche, Monat), Monate (Jahr) oder Kalenderwochen (Monat, Haushalt) */
const fueStatFaecher = (z, wochen) => {
  const out = [];
  if (z.art === 'jahr') {
    for (let m = 0; m < 12; m++) { const a = new Date(z.von.getFullYear(), m, 1); out.push({ von: fueIso(a), bis: fueIso(new Date(z.von.getFullYear(), m + 1, 1)), kurz: a.toLocaleDateString(fueLoc(), { month: 'narrow' }), lang: a.toLocaleDateString(fueLoc(), { month: 'long' }), a }); }
    return out;
  }
  for (let d = new Date(z.von); d < z.bis; d.setDate(d.getDate() + 1)) {
    const a = new Date(d); const b = new Date(d); b.setDate(b.getDate() + 1);
    if (wochen) {
      const kw = fueKw(a); const l = out[out.length - 1];
      if (l && l.kw === kw) { l.bis = fueIso(b); continue; }
      out.push({ von: fueIso(a), bis: fueIso(b), kurz: `KW ${kw}`, lang: `KW ${kw}`, kw, a });
      continue;
    }
    out.push({ von: fueIso(a), bis: fueIso(b), kurz: String(a.getDate()), lang: a.toLocaleDateString(fueLoc(), { weekday: 'short', day: 'numeric', month: 'numeric' }), wt: a.toLocaleDateString(fueLoc(), { weekday: 'short' }).replace('.', ''), a });
  }
  return out;
};
/** Dauer in Stunden als [Zahl, Einheit] */
const fueDauer = (h) => {
  if (h < 1) return [fueZahl(Math.max(1, Math.round(h * 60)), 0), 'Min.'];
  if (h < 23.5) return [fueZahl(Math.round(h), 0), 'Std.'];
  const d = h / 24; const w = d < 10 ? Math.round(d * 10) / 10 : Math.round(d);
  return [fueZahl(w), w === 1 ? 'Tag' : 'Tage'];
};
/** Tageszeit eines Abhakens: 0 bis 12 Uhr, 1 bis 17, 2 bis 21, 3 später */
const fueSlot = (std) => (std < 12 ? 0 : std < 17 ? 1 : std < 21 ? 2 : 3);
const FUE_SLOTS = ['Morgens', 'Mittags', 'Abends', 'Spät'];
const FUE_SLOTS_KLEIN = ['morgens', 'mittags', 'abends', 'spät'];
/** Wochentag (Mo = 0) eines Datumsschlüssels */
const fueWt = (t) => (fueAusIso(t).getDay() + 6) % 7;
const fueWtName = (i, art) => new Date(2024, 0, 1 + i).toLocaleDateString(fueLoc(), { weekday: art || 'short' }).replace('.', '');
const fueStEl = (tag, cls, ...kinder) => {
  const e = document.createElement(tag); if (cls) e.className = cls;
  kinder.forEach((k) => { if (k === null || k === undefined || k === false) return; e.append(typeof k === 'object' ? k : document.createTextNode(String(k))); });
  return e;
};
// Bären der drei Titel (Statistik, Haushalt): Fleißbär (Champion, Checkliste, Bastler), Einkaufsbär (Wagen, Tüte, Korb),
// Speed-Bär (Rennen, Skateboard, Superheld). Stil wie FUE_BAER_SVG. Bewegt per CSS (Klassen tb-*, je Variante tbv-*),
// Drehpunkte relativ zum eigenen Umriss (fill-box). Die Integration schickt dieselben Bären als Bild in der Push am
// Monatsersten (custom_components/todo_app/baeren/, gebaut mit scripts/baeren_png.mjs).
const FUE_TB = (() => {
  const F = '#c98352', D = '#a0602e', DD = '#7b4218', M = '#ffdbc9', E = '#331200';
  const frontKopf = (extra = '', augen = 'auf') => `<circle cx="24" cy="18" r="8" fill="${D}"/><circle cx="56" cy="18" r="8" fill="${D}"/><ellipse cx="40" cy="34" rx="22" ry="18" fill="${F}"/><ellipse cx="40" cy="40" rx="8" ry="5" fill="${M}"/><ellipse cx="40" cy="37" rx="3" ry="2.2" fill="${E}"/>${augen === 'froh' ? `<path d="M29.5 31Q32 27.5 34.5 31M45.5 31Q48 27.5 50.5 31" stroke="${E}" stroke-width="1.8" fill="none" stroke-linecap="round"/>` : `<g class="tb-blink"><circle cx="32" cy="30" r="2.2" fill="${E}"/><circle cx="48" cy="30" r="2.2" fill="${E}"/></g>`}<path d="M37 42.2Q40 44.8 43 42.2" stroke="${E}" stroke-width="1.2" fill="none" stroke-linecap="round"/>${extra}`;
  const frontBeine = `<rect x="28" y="78" width="11" height="16" rx="5.5" fill="${D}"/><rect x="41" y="78" width="11" height="16" rx="5.5" fill="${D}"/>`;
  const frontBauch = `<ellipse cx="40" cy="66" rx="19" ry="16" fill="${F}"/><ellipse cx="40" cy="69" rx="10" ry="9" fill="${M}"/>`;
  const funkel = (x, y, r, c = '#f2c230', d = 0) => `<path class="tb-fk" style="animation-delay:${d}s" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${c}"/>`;
  const svg = (w, inhalt) => `<svg aria-hidden="true" viewBox="0 0 ${w} 100" width="100%" height="100%" style="display:block;overflow:visible">${inhalt}</svg>`;
  const linien = (x, ys, c = 'rgba(127,127,127,.55)') => ys.map(([y, l], i) => `<rect class="tb-tl" style="animation-delay:${-i * 0.13}s" x="${x - l}" y="${y - 1.5}" width="${l}" height="3" rx="1.5" fill="${c}"/>`).join('');
  // Seitenbär (schaut nach rechts). Winkel null: Glied ohne Grundhaltung, die Bewegung (CSS) gibt den ganzen Winkel vor;
  // dann liegt der Drehpunkt (Hüfte, Schulter) an fester Stelle im Umriss: Bein 33 % 9 %, hinterer Arm 8 % 50 %, vorderer Arm 10 % 50 %.
  const rot = (a, x, y) => (a === null ? '' : ` transform="rotate(${a} ${x} ${y})"`);
  const seit = ({ hb = 0, vb = 0, ha = 0, va = 0, rumpf = 0, vorn = '', kopfExtra = '', hinten = '' } = {}) =>
    `${hinten}<g class="tb-hb"><g${rot(hb, 45, 72)}><rect x="40" y="70" width="10" height="20" rx="5" fill="${DD}"/><ellipse cx="48" cy="89" rx="7" ry="4" fill="${DD}"/></g></g>` +
    `<g transform="rotate(${rumpf} 45 76)"><g class="tb-ha"><g${rot(ha, 56, 44)}><rect x="54" y="40" width="24" height="9" rx="4.5" fill="${DD}"/></g></g>` +
    `<g class="tb-rumpf"><circle cx="25" cy="64" r="4.5" fill="${D}"/><ellipse cx="44" cy="56" rx="20" ry="23" fill="${F}"/><ellipse cx="52" cy="60" rx="8" ry="14" fill="${M}"/>` +
    `<circle cx="40" cy="9" r="5.5" fill="${DD}"/><circle cx="45" cy="8" r="7" fill="${D}"/><ellipse cx="50" cy="22" rx="16" ry="14" fill="${F}"/><ellipse cx="64" cy="26" rx="9" ry="6.5" fill="${M}"/><ellipse cx="72" cy="24" rx="3.2" ry="2.5" fill="${E}"/><circle class="tb-blink" cx="55" cy="18" r="2.3" fill="${E}"/><path d="M64 30.5Q68 32.5 71.5 29.5" stroke="${E}" stroke-width="1.2" fill="none" stroke-linecap="round"/>${kopfExtra}</g></g>` +
    `<g class="tb-vb"><g${rot(vb, 47, 72)}><rect x="41" y="70" width="11" height="20" rx="5.5" fill="${D}"/><ellipse cx="50" cy="89" rx="7.5" ry="4.2" fill="${D}"/></g></g>` +
    `${vorn}<g transform="rotate(${rumpf} 45 76)"><g class="tb-va"><g${rot(va, 58, 44)}><rect x="55" y="40" width="25" height="10" rx="5" fill="${D}"/><circle cx="79" cy="45" r="5.5" fill="${D}"/></g></g></g>`;
  const baeren = {
    fleiss: [
      { k: 'tbv-fa', svg: svg(100, `<g transform="translate(10 4)"><g class="tb-bob">
        <g class="tb-al"><ellipse cx="18" cy="44" rx="5.5" ry="9" fill="${D}" transform="rotate(-28 18 44)"/></g><g class="tb-ar"><ellipse cx="62" cy="44" rx="5.5" ry="9" fill="${D}" transform="rotate(28 62 44)"/></g>
        ${frontBeine}${frontBauch}
        <path d="M33 52L40 63L47 52" stroke="#d93a3a" stroke-width="3.2" fill="none" stroke-linejoin="round"/><circle cx="40" cy="66" r="5.5" fill="#f2c230" stroke="#c98a1b" stroke-width="1.2"/>${funkel(40, 66, 3, '#fff6d0', 0.3)}
        ${frontKopf('<path d="M27 16L29 5L35 11L40 2L45 11L51 5L53 16Z" fill="#f2c230" stroke="#c98a1b" stroke-width="1.2" stroke-linejoin="round"/><circle cx="40" cy="9" r="1.6" fill="#d93a3a"/>', 'froh')}
        </g></g>${funkel(10, 16, 5, '#f2c230', 0)}${funkel(92, 12, 4, '#f2c230', 0.5)}${funkel(90, 46, 3, '#f2c230', 0.9)}${funkel(6, 50, 3, '#f2c230', 1.2)}`) },
      { k: 'tbv-fb', svg: svg(100, `<g transform="translate(8 4)">
        ${frontBeine}${frontBauch}
        <g class="tb-stift"><ellipse cx="61" cy="50" rx="5" ry="9" fill="${D}" transform="rotate(25 61 50)"/><rect x="62" y="26" width="5" height="22" rx="1.5" fill="#f2c230" transform="rotate(25 64.5 37)"/><path d="M66.6 46.5l-1.2 5.2 3.7-3.4z" fill="#331200"/></g>
        <rect x="24" y="52" width="30" height="34" rx="3.5" fill="#8d5a2b"/><rect x="27" y="56" width="24" height="27" rx="1.5" fill="#fffdf7"/><rect x="34" y="50" width="10" height="5" rx="1.5" fill="#9aa0a6"/>
        ${[61, 68.5, 76].map((y, i) => `<path d="M29.5 ${y}l2.2 2.2l4.2-4.6" stroke="${i < 2 ? '#2e7d32' : '#c4c6d0'}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${i === 2 ? `<path class="tb-haken" d="M29.5 ${y}l2.2 2.2l4.2-4.6" stroke="#2e7d32" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : ''}<rect x="38" y="${y - 1}" width="${i === 1 ? 9 : 11}" height="2.2" rx="1.1" fill="#c4c6d0"/>`).join('')}
        <ellipse cx="23" cy="70" rx="5" ry="6" fill="${D}"/>
        ${frontKopf('<path class="tb-tropf" d="M63 18q2.6 4.2 0 6.4q-2.6-2.2 0-6.4z" fill="#90caf9"/>')}
        </g>`) },
      { k: 'tbv-fc', svg: svg(110, `
        <path class="tb-licht" d="M33 44L14 72L58 72Z" fill="#ffe08a" opacity=".45"/>
        <g transform="translate(15 2)"><g class="tb-nick">
        <circle cx="24" cy="18" r="8" fill="${D}"/><circle cx="56" cy="18" r="8" fill="${D}"/><ellipse cx="40" cy="62" rx="19" ry="12" fill="${F}"/><ellipse cx="40" cy="64" rx="10" ry="7" fill="${M}"/>
        <ellipse cx="40" cy="34" rx="22" ry="18" fill="${F}"/><ellipse cx="41.5" cy="40" rx="8" ry="5" fill="${M}"/><ellipse cx="42" cy="37" rx="3" ry="2.2" fill="${E}"/>
        <g class="tb-blink"><circle cx="34" cy="30" r="2.2" fill="${E}"/><circle cx="50" cy="30" r="2.2" fill="${E}"/></g>
        <path d="M38 42.2Q41.5 44.6 45 42.2" stroke="${E}" stroke-width="1.2" fill="none" stroke-linecap="round"/><ellipse cx="44" cy="44.5" rx="2" ry="1.6" fill="#ef7a8a"/>
        <rect x="29" y="23.5" width="8" height="2.4" rx="1.2" fill="${DD}" transform="rotate(-10 33 24.7)"/><rect x="46" y="23.5" width="8" height="2.4" rx="1.2" fill="${DD}" transform="rotate(10 50 24.7)"/>
        </g></g>
        <rect x="2" y="72" width="106" height="6" rx="2" fill="#8d5a2b"/><rect x="8" y="78" width="6" height="20" rx="1.5" fill="#6d4420"/><rect x="96" y="78" width="6" height="20" rx="1.5" fill="#6d4420"/><rect x="66" y="78" width="30" height="14" rx="1.5" fill="#a5703f"/><rect x="77" y="83" width="8" height="2.4" rx="1.2" fill="#6d4420"/>
        <ellipse cx="12" cy="71" rx="8" ry="2.4" fill="#5d5f67"/><path d="M12 70L18 48L31 42" stroke="#5d5f67" stroke-width="2.6" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="M27 37L40 42L33 49Z" fill="#4f6fbf"/><circle cx="33" cy="45" r="2.2" fill="#fff6c2"/>
        <g class="tb-zahnrad"><circle cx="40" cy="67" r="3.6" fill="none" stroke="#9aa0a6" stroke-width="2.8" stroke-dasharray="1.9 1.25"/><circle cx="40" cy="67" r="1.4" fill="#9aa0a6"/></g><rect x="48" y="67" width="6" height="2" rx="1" fill="#9aa0a6"/>
        <ellipse cx="44" cy="69" rx="7" ry="4.5" fill="${D}"/>
        <g class="tb-robo"><rect x="79" y="52" width="18" height="20" rx="3" fill="#90a4ae"/><rect x="82" y="56" width="12" height="6" rx="1.5" fill="#cfd8dc"/><circle cx="85" cy="59" r="1.3" fill="#37474f"/><circle cx="91" cy="59" r="1.3" fill="#37474f"/>
        <rect x="83" y="42" width="10" height="10" rx="2" fill="#b0bec5"/><line x1="88" y1="42" x2="88" y2="36" stroke="#78909c" stroke-width="1.4"/><circle class="tb-lampe" cx="88" cy="35" r="2.2" fill="#e53935"/><rect x="97" y="58" width="6" height="3.5" rx="1.75" fill="#90a4ae"/></g>
        <g class="tb-werk"><ellipse cx="70" cy="64" rx="9" ry="5" fill="${D}" transform="rotate(-15 70 64)"/><rect x="72" y="58.5" width="7" height="4" rx="1.5" fill="#d93a3a" transform="rotate(-15 75 60.5)"/><rect x="78" y="58" width="6" height="1.6" fill="#c4c6d0" transform="rotate(-15 81 59)"/></g>
        ${funkel(84, 50, 3, '#f2c230', 0)}${funkel(78, 46, 2.2, '#f2c230', 0.5)}${funkel(102, 46, 2.6, '#f2c230', 0.9)}`) },
    ],
    einkauf: [
      { k: 'tbv-ea', svg: svg(124, `<g transform="translate(-4 2)">
        <g class="tb-bob">${seit({ hb: null, vb: null, ha: 4, va: 0, rumpf: 8 })}</g>
        <g class="tb-wagen"><g class="tb-ware"><ellipse cx="98" cy="37" rx="4.5" ry="14" fill="#e0a458" transform="rotate(35 98 37)"/><path d="M95 30l3 2M99 34l3 2M103 38l3 2" stroke="#b97a32" stroke-width="1.2"/>
        <circle cx="113" cy="41" r="6.5" fill="#e53935"/><path d="M113 34.5q2-3 5-3" stroke="#2e7d32" stroke-width="1.8" fill="none"/>
        <circle cx="90" cy="43" r="7" fill="#66bb6a"/><circle cx="94" cy="40" r="5" fill="#81c784"/></g>
        <path d="M82 40L86 44L124 44L119 68L91 68Z" fill="rgba(144,164,174,.25)" stroke="#5d5f67" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M93 50L122 50M95 56L121 56M97 62L120 62M100 44L102 68M109 44L109 68M118 44L116 68" stroke="#5d5f67" stroke-width="1.1"/>
        <path d="M91 68L93 76L118 76" stroke="#5d5f67" stroke-width="2.4" fill="none" stroke-linejoin="round"/></g><circle cx="97" cy="82" r="4.5" fill="#44474e"/><circle cx="115" cy="82" r="4.5" fill="#44474e"/>
        </g>`) },
      { k: 'tbv-eb', svg: svg(100, `<g transform="translate(4 4)"><g class="tb-bob">
        <g class="tb-al"><ellipse cx="18" cy="44" rx="5.5" ry="9" fill="${D}" transform="rotate(-30 18 44)"/></g>
        ${frontBeine}${frontBauch}
        <g class="tb-lauch"><ellipse cx="68" cy="34" rx="4.5" ry="17" fill="#e0a458" transform="rotate(16 68 34)"/><path d="M63 27l4 1.5M64.5 33l4 1.5M66 39l4 1.5" stroke="#b97a32" stroke-width="1.2"/>
        <path d="M78 52Q80 30 88 22" stroke="#43a047" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M80 50Q86 34 95 30" stroke="#66bb6a" stroke-width="3.5" fill="none" stroke-linecap="round"/><rect x="74" y="44" width="7" height="12" rx="3" fill="#f1f0e8"/></g>
        <path d="M52 52L88 52L86 90L54 90Z" fill="#d7a86e"/><path d="M52 52L88 52L87.5 57L52.5 57Z" fill="#c08f52"/><path d="M60 70q10 4 20 0" stroke="#c08f52" stroke-width="1.5" fill="none"/>
        <ellipse cx="56" cy="68" rx="9" ry="5.5" fill="${D}" transform="rotate(-10 56 68)"/>
        ${frontKopf('', 'froh')}
        </g></g>`) },
      { k: 'tbv-ec', svg: svg(100, `<g transform="translate(12 4)">
        ${frontBeine}${frontBauch}
        <g class="tb-korb"><path d="M2 56Q12 40 24 56" stroke="#a66a2c" stroke-width="2.6" fill="none"/>
        <circle cx="8" cy="57" r="5" fill="#e53935"/><rect x="14" y="48" width="5" height="12" rx="2" fill="#43a047"/><rect x="15" y="46" width="3" height="3" rx="1" fill="#2e7d32"/>
        <path d="M0 58L26 58L23 74L3 74Z" fill="#c98a4b"/><path d="M1.5 63h23M2.5 68.5h21.5M7 58l1 16M13 58v16M19 58l-1 16" stroke="#a66a2c" stroke-width="1"/></g>
        <ellipse cx="20" cy="56" rx="7" ry="5" fill="${D}" transform="rotate(-35 20 56)"/>
        <g class="tb-zettel"><path d="M58 58L70 58L71 86Q71 92 66 96L56 96Q61 92 60 86Z" fill="#fffdf7" stroke="#c4c6d0" stroke-width=".8"/>
        ${[63, 68, 73, 78, 83].map((y, i) => `<rect x="${60.5 + (i > 2 ? 0.5 : 0)}" y="${y}" width="${i % 2 ? 6 : 8}" height="1.6" rx=".8" fill="#9aa0a6"/>`).join('')}</g>
        <ellipse cx="60" cy="60" rx="7" ry="5" fill="${D}" transform="rotate(30 60 60)"/>
        ${frontKopf()}
        </g>`) },
    ],
    tempo: [
      { k: 'tbv-sa', svg: svg(110, `<g transform="translate(18 2)"><g class="tb-bob">
        ${seit({ hb: null, vb: null, ha: null, va: null, rumpf: 14 })}
        </g></g>${linien(30, [[30, 18], [44, 26], [58, 14], [72, 22]])}<circle class="tb-staub" cx="34" cy="92" r="5" fill="rgba(158,158,158,.35)"/><circle class="tb-staub" style="animation-delay:-.17s" cx="24" cy="94" r="3.5" fill="rgba(158,158,158,.3)"/><circle class="tb-staub" style="animation-delay:-.34s" cx="16" cy="95" r="2.2" fill="rgba(158,158,158,.25)"/>`) },
      { k: 'tbv-sb', svg: svg(110, `<g class="tb-bob"><g transform="translate(16 -4)">
        ${seit({ hb: 8, vb: -6, ha: -60, va: -35, rumpf: 10, hinten: '<path class="tb-schal" d="M38 34Q22 30 8 36Q16 38 6 44Q22 42 36 40Z" fill="#e53935"/>', kopfExtra: '<rect x="35" y="32" width="24" height="6" rx="3" fill="#e53935"/>' })}
        </g><rect x="34" y="88" width="56" height="4.5" rx="2.25" fill="#5c6bc0"/><circle cx="44" cy="96" r="3.4" fill="#44474e"/><circle cx="80" cy="96" r="3.4" fill="#44474e"/></g>${linien(26, [[50, 16], [64, 22], [80, 14]])}`) },
      { k: 'tbv-sc', svg: svg(124, `<g transform="translate(0 6)"><g class="tb-bob">
        <path class="tb-cape" d="M68 40Q40 30 14 22Q24 34 10 40Q26 44 14 56Q42 54 66 52Z" fill="#e53935"/><g class="tb-cape" style="animation-delay:-.07s"><path d="M34 34l-6 9h6l-4 9l10-12h-6l4-6z" fill="#f2c230"/></g>
        <rect x="26" y="52" width="24" height="10" rx="5" fill="${DD}"/><ellipse cx="25" cy="57" rx="4.2" ry="6" fill="${DD}"/>
        <ellipse cx="58" cy="54" rx="22" ry="14" fill="${F}"/><ellipse cx="60" cy="60" rx="13" ry="6" fill="${M}"/>
        <rect x="28" y="60" width="26" height="11" rx="5.5" fill="${D}"/><ellipse cx="27" cy="65.5" rx="4.5" ry="6.5" fill="${D}"/>
        <circle cx="76" cy="31" r="5.5" fill="${DD}"/><circle cx="81" cy="30" r="7" fill="${D}"/><ellipse cx="86" cy="44" rx="16" ry="14" fill="${F}"/><ellipse cx="100" cy="48" rx="9" ry="6.5" fill="${M}"/><ellipse cx="108" cy="46" rx="3.2" ry="2.5" fill="${E}"/><circle class="tb-blink" cx="91" cy="40" r="2.3" fill="${E}"/><path d="M100 52.5Q104 54.5 107.5 51.5" stroke="${E}" stroke-width="1.2" fill="none" stroke-linecap="round"/>
        <rect x="74" y="52" width="36" height="9.5" rx="4.75" fill="${D}"/><circle cx="110" cy="56.75" r="5.8" fill="${D}"/>
        </g></g>${linien(12, [[40, 10], [56, 12], [72, 8]])}`) },
    ],
  };
  for (const vs of Object.values(baeren)) vs.forEach((v) => { v.svg = v.svg.replace('<svg ', `<svg class="tb ${v.k}" `); });
  return { baeren, css: `.tb [class^="tb-"]{transform-box:fill-box}.tb-fk{transform-origin:50% 50%;animation:tbfk 1.6s ease-in-out infinite}@keyframes tbfk{0%,100%{transform:scale(.55);opacity:.5}50%{transform:scale(1.1);opacity:1}}.tb-blink{transform-origin:50% 50%;animation:tbbl 4s infinite}@keyframes tbbl{0%,46%,50%,100%{transform:scaleY(1)}48%{transform:scaleY(.1)}}.tb-tl{animation:tbtl .52s linear infinite}@keyframes tbtl{0%{transform:translateX(6px);opacity:0}25%{opacity:1}100%{transform:translateX(-10px);opacity:0}}.tbv-fa .tb-bob{animation:tbbob .55s ease-in-out infinite alternate}.tbv-fa .tb-al{transform-origin:85% 85%;animation:tbwl .55s ease-in-out infinite alternate}.tbv-fa .tb-ar{transform-origin:15% 85%;animation:tbwr .55s ease-in-out infinite alternate}@keyframes tbbob{from{transform:translateY(0)}to{transform:translateY(-2.5px)}}@keyframes tbwl{from{transform:rotate(8deg)}to{transform:rotate(-14deg)}}@keyframes tbwr{from{transform:rotate(-8deg)}to{transform:rotate(14deg)}}.tbv-fb .tb-stift{transform-origin:10% 100%;animation:tbsch .18s ease-in-out infinite alternate}@keyframes tbsch{from{transform:rotate(-5deg)}to{transform:rotate(4deg)}}.tbv-fb .tb-haken{stroke-dasharray:10;animation:tbhk 2.6s ease-in-out infinite}@keyframes tbhk{0%,35%{stroke-dashoffset:10}60%,92%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}.tbv-fb .tb-tropf{animation:tbtr 1.8s ease-in infinite}@keyframes tbtr{0%,30%{transform:translateY(0);opacity:0}40%{opacity:1}100%{transform:translateY(9px);opacity:0}}.tbv-fc .tb-werk{transform-origin:20% 60%;animation:tbdr .22s ease-in-out infinite alternate}@keyframes tbdr{from{transform:rotate(-7deg)}to{transform:rotate(6deg) translateX(.6px)}}.tbv-fc .tb-nick{transform-origin:50% 80%;animation:tbni 1.4s ease-in-out infinite alternate}@keyframes tbni{from{transform:rotate(0)}to{transform:rotate(4deg) translateY(1px)}}.tbv-fc .tb-lampe{animation:tbla2 .9s steps(1) infinite}@keyframes tbla2{0%{fill:#e53935}50%{fill:#ffcdd2}}.tbv-fc .tb-licht{animation:tbli 2.2s ease-in-out infinite alternate}@keyframes tbli{from{opacity:.35}to{opacity:.55}}.tbv-fc .tb-zahnrad{transform-origin:50% 50%;animation:tbzr 3s linear infinite}@keyframes tbzr{to{transform:rotate(360deg)}}.tbv-fc .tb-robo{transform-origin:50% 100%;animation:tbrw .22s ease-in-out infinite alternate}@keyframes tbrw{from{transform:rotate(0)}to{transform:rotate(1.2deg)}}.tbv-ea .tb-hb,.tbv-ea .tb-vb{transform-origin:33% 9%;animation:tbgeh .8s ease-in-out infinite}.tbv-ea .tb-vb{animation-delay:-.4s}@keyframes tbgeh{0%,100%{transform:rotate(24deg)}50%{transform:rotate(-20deg)}}.tbv-ea .tb-bob{animation:tbhop .4s ease-in-out infinite}@keyframes tbhop{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.5px)}}.tbv-ea .tb-wagen{animation:tbwg .4s ease-in-out infinite alternate}@keyframes tbwg{from{transform:translateY(0)}to{transform:translateY(-1px)}}.tbv-ea .tb-ware{transform-origin:50% 100%;animation:tbwa .8s ease-in-out infinite alternate}@keyframes tbwa{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}.tbv-eb .tb-al{transform-origin:85% 85%;animation:tbwk .32s ease-in-out infinite alternate}@keyframes tbwk{from{transform:rotate(10deg)}to{transform:rotate(-22deg)}}.tbv-eb .tb-lauch{transform-origin:0% 100%;animation:tbla 1.1s ease-in-out infinite alternate}@keyframes tbla{from{transform:rotate(-5deg)}to{transform:rotate(6deg)}}.tbv-eb .tb-bob{animation:tbbob .64s ease-in-out infinite alternate}.tbv-ec .tb-korb{transform-origin:75% 0%;animation:tbko .8s ease-in-out infinite alternate}@keyframes tbko{from{transform:rotate(-7deg)}to{transform:rotate(6deg)}}.tbv-ec .tb-zettel{transform-origin:30% 0%;animation:tbze .5s ease-in-out infinite alternate}@keyframes tbze{from{transform:rotate(-4deg) skewX(0)}to{transform:rotate(3deg) skewX(-4deg)}}.tbv-sa .tb-hb,.tbv-sa .tb-vb{transform-origin:33% 9%;animation:tbrn .44s ease-in-out infinite}.tbv-sa .tb-vb{animation-delay:-.22s}@keyframes tbrn{0%,100%{transform:rotate(55deg)}50%{transform:rotate(-50deg)}}.tbv-sa .tb-ha{transform-origin:8% 50%;animation:tbra .44s ease-in-out infinite}.tbv-sa .tb-va{transform-origin:10% 50%;animation:tbra .44s ease-in-out infinite;animation-delay:-.22s}@keyframes tbra{0%,100%{transform:rotate(25deg)}50%{transform:rotate(125deg)}}.tbv-sa .tb-bob{animation:tbsp .22s ease-in-out infinite}@keyframes tbsp{0%,100%{transform:translateY(1px)}50%{transform:translateY(-4px)}}.tbv-sa .tb-staub{transform-origin:50% 50%;animation:tbst .44s ease-out infinite}@keyframes tbst{0%{transform:translateX(4px) scale(.4);opacity:.9}100%{transform:translateX(-10px) scale(1.4);opacity:0}}.tbv-sb .tb-bob{animation:tbsk .3s ease-in-out infinite alternate}@keyframes tbsk{from{transform:translateY(0) rotate(0)}to{transform:translateY(-1.5px) rotate(-1deg)}}.tbv-sb .tb-schal{transform-origin:100% 30%;animation:tbsc .16s ease-in-out infinite alternate}@keyframes tbsc{from{transform:scaleY(1) rotate(0)}to{transform:scaleY(.7) rotate(5deg)}}.tbv-sc .tb-bob{animation:tbfl 1s ease-in-out infinite alternate}@keyframes tbfl{from{transform:translateY(2px) rotate(1deg)}to{transform:translateY(-3px) rotate(-2deg)}}.tbv-sc .tb-cape{transform-origin:100% 50%;animation:tbca .14s ease-in-out infinite alternate}@keyframes tbca{from{transform:scaleY(1) skewY(0)}to{transform:scaleY(.82) skewY(-6deg)}}@media (prefers-reduced-motion:reduce){.tb *{animation:none!important}}` };
})();
/** Rechteck mit runden Ecken am freien Ende (nach oben oder unten wachsend) als SVG-Pfad */
const fueSaeule = (x, y0, w, h, oben, farbe) => {
  if (!(h > 0.4)) return '';
  const r = Math.min(4, w / 2, h);
  return oben ? `<path d="M${x.toFixed(1)},${y0}v${-(h - r).toFixed(1)}q0,${-r} ${r},${-r}h${(w - 2 * r).toFixed(1)}q${r},0 ${r},${r}v${(h - r).toFixed(1)}z" fill="${farbe}"/>`
    : `<path d="M${x.toFixed(1)},${y0}v${(h - r).toFixed(1)}q0,${r} ${r},${r}h${(w - 2 * r).toFixed(1)}q${r},0 ${r},${-r}v${-(h - r).toFixed(1)}z" fill="${farbe}"/>`;
};
const fueRund = (v) => { if (v <= 4) return 4; const p = 10 ** Math.floor(Math.log10(v)); const f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };

// Seite „Statistik“ (Karte „Listen“): Kennzahlen, Diagramme, Listen und Haushalt. Reihe 1 der Diagrammfarben folgt der
// Primärfarbe (dunkel einen Ton kräftiger), Reihe 2 ist fest; beide Paare sind auf Farbsehschwäche geprüft.
const FUE_STAT_CSS = `
  :host{--sx-c1:color-mix(in srgb,var(--m-p) 65%,var(--m-pc));--sx-c2:#dc7a35;--sx-c1w:rgba(var(--m-rgbp),.28);--sx-gold:#574500;--sx-ongold:#ffe08b;--sx-goldk:#f0c341}
  :host([hell]){--sx-c1:var(--m-p);--sx-c2:#b25d1d;--sx-c1w:rgba(var(--m-rgbp),.22);--sx-gold:#ffe08b;--sx-ongold:#241a00;--sx-goldk:#8a6a00}
  .sx-kopf{align-items:center}
  .sx-zeit{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .sx-seg{display:inline-flex;height:40px;border:1px solid var(--m-ol);border-radius:20px;overflow:hidden;box-sizing:border-box}
  .sx-seg button{border:none;background:none;color:var(--m-on);font:inherit;font-size:14px;font-weight:500;padding:0 14px;display:flex;align-items:center;gap:6px;cursor:pointer;--mdc-icon-size:18px}
  .sx-seg button+button{border-left:1px solid var(--m-ol)}
  .sx-seg button.an{background:var(--m-sc);color:var(--m-onsc);font-weight:700}
  .sx-blaettern{display:flex;align-items:center;gap:4px}
  .sx-blaettern .knopf{width:40px;padding:0;--mdc-icon-size:22px}
  .sx-blaettern .knopf:disabled{opacity:.38;cursor:default}
  .sx-name{font-size:14px;font-weight:600;min-width:118px;text-align:center;white-space:nowrap}
  .sx-reiter{display:flex;gap:8px;margin:18px 0}
  .sx-tab{height:40px;display:flex;align-items:center;gap:8px;padding:0 18px;border:none;border-radius:20px;background:var(--m-sfh);color:var(--m-on);font:inherit;font-size:14px;font-weight:600;cursor:pointer;transition:border-radius .3s var(--m-feder),background-color .2s}
  .sx-tab:active{border-radius:12px}
  .sx-tab.an{background:var(--m-p);color:var(--m-onp)}
  .sx-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:12px}
  .sx-kpi{background:var(--m-sfc);border-radius:24px;padding:16px 18px;display:flex;flex-direction:column;gap:2px;min-width:0}
  .sx-kpi.hero{background:var(--m-pc);color:var(--m-onpc)}
  .sx-kt{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:var(--m-onv)}
  .sx-kpi.hero .sx-kt,.sx-kpi.hero .sx-ks{color:var(--m-onpc)}
  .sx-kw{font-size:34px;line-height:42px;font-weight:800;font-variation-settings:'wdth' 116;letter-spacing:-.3px;margin-top:4px;white-space:nowrap}
  .sx-kw small{font-size:18px;font-weight:700;margin-left:2px}
  .sx-ks{font-size:12px;line-height:16px;color:var(--m-onv)}
  .sx-delta{display:inline-flex;align-items:center;gap:2px;font-weight:700;color:var(--m-p);white-space:nowrap;--mdc-icon-size:14px}
  .sx-kpi.hero .sx-delta{color:inherit}
  .sx-delta.mehr{color:var(--sx-c2)}
  .sx-delta .sx-zu{font-weight:400;color:var(--m-onv);margin-left:4px}
  .sx-raster{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:12px;align-items:stretch}
  .sx-karte{background:var(--m-sfc);border-radius:24px;padding:18px 20px;min-width:0}
  .sx-kh{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:700;margin-bottom:2px}
  .sx-kh ha-icon{color:var(--m-p)}
  .sx-ku{font-size:13px;line-height:18px;color:var(--m-onv);margin-bottom:14px}
  .sx-ku b{color:var(--m-on);font-weight:700}
  .sx-karte.sx-ku{margin:0}
  .sx-legende{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:var(--m-onv);margin-top:10px}
  .sx-legende span{display:inline-flex;align-items:center;gap:6px;--mdc-icon-size:12px}
  .sx-legende i{width:10px;height:10px;border-radius:3px;display:inline-block}
  .sx-legende.sx-unten{padding:0 6px}
  .c1{background:var(--sx-c1)}.c2{background:var(--sx-c2)}.c1w{background:var(--sx-c1w)}
  .sx-hinweis{display:flex;gap:8px;align-items:flex-start;font-size:12px;line-height:16px;color:var(--m-onv);margin:12px 6px 0}
  .sx-mt{display:flex;align-items:flex-end;gap:6px;height:150px}
  .sx-mt.viel{gap:2px}
  .sx-tag{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;align-items:center;gap:6px}
  .sx-platz{flex:1;width:100%;display:flex;align-items:flex-end;justify-content:center;padding-top:18px;box-sizing:border-box}
  .sx-s{position:relative;width:100%;max-width:26px;display:flex;flex-direction:column;gap:2px}
  .sx-s .sx-rest{background:var(--sx-c1w);border-radius:4px 4px 0 0;min-height:2px}
  .sx-s .sx-ok{background:var(--sx-c1);min-height:2px}
  .sx-s .sx-ok:first-child{border-radius:4px 4px 0 0}
  .sx-mt.viel .sx-s .sx-rest,.sx-mt.viel .sx-s .sx-ok:first-child{border-radius:2px 2px 0 0}
  .sx-s ha-icon{position:absolute;top:-16px;left:50%;transform:translateX(-50%);color:var(--m-p)}
  .sx-tag.heute .sx-rest{background:none;outline:1.5px dashed var(--sx-c1);outline-offset:-1.5px}
  .sx-lbl{font-size:11px;line-height:14px;color:var(--m-onv);text-align:center;white-space:nowrap}
  .sx-tag.heute .sx-lbl{color:var(--m-p);font-weight:700}
  .sx-mzeile{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:4px 0 12px}
  .sx-mz b{display:flex;align-items:center;gap:6px;font-size:22px;line-height:28px;font-weight:800;font-variation-settings:'wdth' 112}
  .sx-mz b .sx-delta{font-size:13px}
  .sx-mz > span{font-size:12px;color:var(--m-onv)}
  .sx-bild svg{font-family:inherit}
  .sx-gitter{stroke:var(--m-olv);stroke-width:1;stroke-dasharray:2 3}
  .sx-achse{stroke:var(--m-ol);stroke-width:1}
  .sx-ax{font-size:10px;fill:var(--m-onv)}
  .sx-wert{font-size:11px;font-weight:700;fill:var(--m-on)}
  .sx-hb{display:grid;grid-template-columns:104px 1fr 32px;align-items:center;gap:10px;font-size:13px;margin:7px 0}
  .sx-hb > span{color:var(--m-onv)}
  .sx-hb em,.sx-pz em{font-style:normal;font-weight:700;text-align:right;white-space:nowrap}
  .sx-spur{min-width:0}
  .sx-bar{height:14px;background:var(--sx-c1);border-radius:0 4px 4px 0;min-width:2px}
  .sx-bar.null{background:var(--m-olv)}
  .sx-duo{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}
  .sx-mini{background:var(--m-sfh);border-radius:16px;padding:12px 14px;min-width:0}
  .sx-mini b{display:block;font-size:22px;line-height:28px;font-weight:800;font-variation-settings:'wdth' 112;overflow:hidden;text-overflow:ellipsis}
  .sx-mini > span{display:block;font-size:12px;line-height:16px;color:var(--m-onv)}
  .sx-dauer{margin-top:14px}
  .sx-dk{font-size:13px;font-weight:700;margin-bottom:6px}
  .sx-dz{display:flex;align-items:center;gap:12px;width:100%;padding:10px 12px;margin-bottom:2px;border:none;background:var(--m-sf);color:var(--m-on);font:inherit;font-size:14px;text-align:left;border-radius:6px;cursor:pointer;box-sizing:border-box}
  .sx-dz:first-of-type{border-top-left-radius:16px;border-top-right-radius:16px}
  .sx-dz:last-child{border-bottom-left-radius:16px;border-bottom-right-radius:16px}
  .sx-kr{width:20px;height:20px;border-radius:50%;border:2px solid var(--m-onv);flex:none;box-sizing:border-box}
  .sx-dt{flex:1;min-width:0;display:flex;flex-direction:column}
  .sx-dn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sx-dt small{font-size:12px;color:var(--m-onv);margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sx-pill{font-size:12px;font-weight:700;padding:3px 9px;border-radius:10px;background:var(--m-tc);color:var(--m-ontc);white-space:nowrap;flex:none}
  .sx-hm{display:grid;grid-template-columns:30px repeat(4,minmax(0,1fr));gap:4px;font-size:11px;color:var(--m-onv)}
  .sx-hk{text-align:center;padding-bottom:2px}
  .sx-hr{display:flex;align-items:center}
  .sx-z{height:28px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:var(--m-onv);background:rgba(var(--m-rgbp),var(--a))}
  .sx-z.hell{color:var(--m-onp)}
  .sx-einsicht{display:flex;gap:12px;align-items:flex-start;background:var(--m-pc);color:var(--m-onpc);border-radius:24px;padding:16px 18px;margin-bottom:12px;font-size:14px;line-height:20px}
  .sx-einsicht > div{display:flex;flex-direction:column;gap:4px}
  .sx-listen .sx-lz{background:var(--m-sfc);border-radius:6px;padding:14px 18px;margin-bottom:2px}
  .sx-listen .sx-lz:first-child{border-top-left-radius:24px;border-top-right-radius:24px}
  .sx-listen .sx-lz:last-child{border-bottom-left-radius:24px;border-bottom-right-radius:24px}
  .sx-lz.kind{padding-left:34px;background:var(--m-sfl)}
  .sx-lk{display:flex;align-items:center;gap:12px;width:100%;border:none;background:none;padding:0;color:var(--m-on);font:inherit;font-size:15px;font-weight:700;text-align:left;--mdc-icon-size:22px}
  button.sx-lk{cursor:pointer}
  .sx-lk > ha-icon{color:var(--m-onv)}
  .sx-ln{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sx-ln small{font-weight:500;color:var(--m-onv);font-size:12px;margin-left:8px}
  .sx-lbalken{display:flex;gap:2px;height:10px;margin:12px 0 10px;background:transparent}
  .sx-lbalken i{display:block;height:100%}
  .sx-lbalken .e{background:var(--sx-c1);border-radius:4px 0 0 4px}
  .sx-lbalken .o{background:var(--sx-c1w);border-radius:0 4px 4px 0}
  .sx-lbalken i:only-child{border-radius:4px}
  .sx-lw{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
  .sx-lw > div{font-size:12px;line-height:16px;color:var(--m-onv);min-width:0}
  .sx-lw b{display:block;font-size:16px;line-height:22px;color:var(--m-on);font-weight:700;white-space:nowrap}
  .sx-lw b.warn{color:var(--sx-c2)}
  .sx-baeren{margin-bottom:12px}
  .sx-bk{display:flex;align-items:baseline;gap:10px;margin:2px 4px 8px}
  .sx-bk b{font-size:18px;line-height:24px;font-weight:800}
  .sx-bk small{font-size:12px;font-weight:600;color:var(--m-onv)}
  .sx-bg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
  .sx-bt{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:end;gap:10px 14px;border-radius:24px;padding:16px 16px 16px 18px;min-width:0;background:var(--sx-gold);color:var(--sx-ongold)}
  .sx-bt > .sx-bav{grid-row:1;grid-column:1;margin-bottom:6px}
  .sx-bt > .sx-bx{grid-row:2;grid-column:1 / 3}
  .sx-bt > .sx-bbild{grid-row:1;grid-column:2;justify-self:end}
  .sx-bt.einkauf{background:var(--m-tc);color:var(--m-ontc)}
  .sx-bt.tempo{background:var(--m-pc);color:var(--m-onpc)}
  .sx-bt.frei{background:var(--m-sfc);color:var(--m-onv)}
  .sx-bav{position:relative;flex:none;display:flex}
  .sx-bav .av.sx-av{width:52px;height:52px;border-radius:17px;font-size:21px;font-weight:800;box-sizing:border-box}
  .sx-bav.mehr .av.sx-av{width:44px;height:44px;border-radius:15px;font-size:18px;outline:3px solid var(--sx-bg)}
  .sx-bav.mehr .av.sx-av + .av.sx-av{margin-left:-14px}
  .sx-bt{--sx-bg:var(--sx-gold)}
  .sx-bt.einkauf{--sx-bg:var(--m-tc)}
  .sx-bt.tempo{--sx-bg:var(--m-pc)}
  .sx-bsym{position:absolute;right:-8px;bottom:-6px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--m-sf);color:var(--m-on);box-shadow:0 1px 3px rgba(0,0,0,.25);--mdc-icon-size:16px}
  .sx-bt.fleiss .sx-bsym{color:var(--sx-goldk)}
  .sx-bfrei{width:52px;height:52px;border-radius:17px;border:2px dashed var(--m-olv);display:grid;place-items:center;box-sizing:border-box;color:var(--m-onv);opacity:.8}
  .sx-bx{flex:1;min-width:0;display:flex;flex-direction:column}
  .sx-bx small{font-size:12px;line-height:16px;font-weight:700;letter-spacing:.2px;opacity:.85}
  .sx-bx b{font-size:20px;line-height:26px;font-weight:800;font-variation-settings:'wdth' 112;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sx-bx span{font-size:13px;line-height:18px;opacity:.85}
  .sx-bt.frei .sx-bx b{font-size:17px;font-weight:700}
  .sx-bbild{flex:none;height:100px;width:calc(100px * var(--w));margin:-6px -4px -4px 0}
  .sx-bt.frei .sx-bbild{filter:grayscale(1);opacity:.35}
  .sx-bt:not(.frei){cursor:pointer;-webkit-tap-highlight-color:transparent}
  ${FUE_TB.css}
  .sx-baeren:not(.an) .tb *{animation-play-state:paused}
  .sx-baeren .tb .tb-blink{animation-play-state:running}
  .sx-bt.frei .tb *{animation:none!important}
  .sx-vg{margin:4px 0 16px}
  .sx-vg:last-child{margin-bottom:0}
  .sx-vt{display:flex;justify-content:space-between;gap:8px;font-size:13px;font-weight:700;margin-bottom:6px}
  .sx-vt small{font-weight:500;color:var(--m-onv);font-size:12px}
  .sx-pz{display:grid;grid-template-columns:96px 1fr 70px;align-items:center;gap:10px;font-size:13px;margin:3px 0}
  .sx-pn{display:flex;align-items:center;gap:6px;color:var(--m-onv);min-width:0}
  .sx-pn > span:last-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sx-pn .av.sx-avk{width:18px;height:18px;border-radius:6px;font-size:10px;font-weight:800}
  .sx-leer{display:flex;align-items:center;gap:12px;font-size:14px;color:var(--m-onv)}
  ha-card.nv.stat .fab{display:none}
  @media (max-width:720px){
    .sx-zeit{justify-content:space-between;margin:0 0 14px;width:100%}
    .sx-bg{grid-template-columns:1fr;gap:2px}
    .sx-bt{display:flex;align-items:center;gap:14px;border-radius:6px;padding:12px 16px 12px 18px}
    .sx-bt > .sx-bav{margin-bottom:0}
    .sx-bt:first-child{border-top-left-radius:24px;border-top-right-radius:24px}
    .sx-bt:last-child{border-bottom-left-radius:24px;border-bottom-right-radius:24px}
    .sx-bbild{height:76px;width:calc(76px * var(--w));margin:-10px -6px -14px -4px}
    .sx-seg button{padding:0 12px}
    .sx-name{min-width:84px}
    .sx-reiter{margin:14px 0 10px}
    .sx-tab{flex:1;justify-content:center;padding:0 10px}
    .sx-kpis{grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}
    .sx-kpi{padding:14px}
    .sx-kw{font-size:30px;line-height:36px}
    .sx-raster{grid-template-columns:minmax(0,1fr);gap:8px}
    .sx-karte{padding:16px}
    .sx-lw{grid-template-columns:repeat(3,minmax(0,1fr));row-gap:10px}
    .sx-hb{grid-template-columns:96px 1fr 30px}
    .sx-pz{grid-template-columns:84px 1fr 64px}
  }
`;

class FueListen extends HTMLElement {
  setConfig(config) {
    this._user = config || {};
    this._config = { einkauf: '', konfig: '', geteilt: '', ...config };
    fueM3Schrift();
    { const b = parseInt(fueMerk('fue-listen-detb') || '', 10); if (b >= 260) this.style.setProperty('--detb', b + 'px'); }
    this._sicht = fueMerk('fue-listen-sicht'); this._sel = null; this._items = []; this._gItems = []; this._board = false; this._neuMit = new Set(); this._laeuft = 0;
    try { this._board = localStorage.getItem('fue-listen-board') === '1'; } catch (e) { /* egal */ }
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `<style>
      ${FUE_EMO_CSS}
      :host{display:block}
      ha-card{overflow:clip;background:transparent;border:none;box-shadow:none}
      .w{display:grid;grid-template-columns:200px minmax(0,1fr);min-height:calc(100vh - var(--header-height, 56px) - 56px)}
      .w.mitdet{grid-template-columns:200px minmax(0,1fr)}
      .w > .det{position:fixed;top:var(--header-height, 56px);right:0;bottom:0;width:var(--detb, 340px);max-width:calc(100vw - 120px);z-index:6;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;background:var(--primary-background-color);border-left:1px solid var(--divider-color);box-shadow:var(--m-sch3);padding:14px 16px 24px}
      .w.mitdet > .haupt{padding-right:calc(var(--detb, 340px) + 16px)}
      .det .dzu{position:absolute;top:10px;right:10px;background:none;border:none;color:var(--secondary-text-color);cursor:pointer;width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;--mdc-icon-size:20px}.det .dzu:hover{background:rgba(var(--rgb-primary-text-color,255,255,255),.08)}
      .det .dgriff{position:fixed;top:var(--header-height, 56px);bottom:0;right:calc(var(--detb, 340px) - 4px);width:8px;cursor:col-resize;z-index:7;touch-action:none}
      .det .dgriff::after{content:'';position:absolute;left:3px;top:50%;width:2px;height:40px;margin-top:-20px;border-radius:2px;background:var(--divider-color)}
      .det .dgriff:hover::after,.det .dgriff.zieht::after{background:var(--primary-color)}
      .w.ueber > .det{left:var(--detl, 220px);width:auto;max-width:none}
      .w.ueber.mitdet > .haupt{padding-right:16px;visibility:hidden}
      .w.ueber .det .dgriff{display:none}
      ha-card.app .w.ueber > .det{top:20px}
      .det .titel{margin-right:34px}
      .nav{background:transparent;border-right:1px solid var(--divider-color);padding:12px 10px 12px 4px;display:flex;flex-direction:column;gap:2px}
      .me{display:flex;align-items:center;gap:8px;padding:2px 6px 12px;font-size:12px;color:var(--secondary-text-color)}
      .av{width:26px;height:26px;border-radius:50%;color:#fff;font-size:12px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;flex:none}
      .li{display:flex;align-items:center;gap:8px;padding:8px 9px;border-radius:9px;cursor:pointer;font-size:14px}
      .li.an{background:rgba(var(--rgb-primary-color),.18)}
      .li ha-icon{--mdc-icon-size:18px;color:var(--secondary-text-color)}
      .li i{font-style:normal;margin-left:auto;font-size:12px;color:var(--secondary-text-color)}
      .trenn{height:1px;background:var(--divider-color);margin:6px 4px}
      .neu{color:var(--primary-color);cursor:pointer;padding:8px 9px;font-size:14px}
      .li.neu{--mdc-icon-size:20px}
      .ogr{border-radius:9px}.ogr .ordner .pf{--mdc-icon-size:18px;margin-left:2px;color:var(--secondary-text-color);transition:transform .2s ease}.ogr.zu .ordner .pf{transform:rotate(-90deg)}.ogr .ordner i{margin-left:auto}.ogr .ordner .omk{background:none;border:none;padding:0 2px;margin:0;color:var(--secondary-text-color);cursor:pointer;display:flex;opacity:0;--mdc-icon-size:18px}.ogr .ordner:hover .omk,.ogr .ordner .omk.an{opacity:1}@media (pointer:coarse){.ogr .ordner .omk{opacity:1}}@media (pointer:fine){.ogr .ordner .omk{display:none}.ogr .ordner:hover .omk,.ogr .ordner .omk.an{display:flex}.ogr .ordner:hover>i,.ogr .ordner:has(.omk.an)>i{display:none}}.okids{overflow:hidden;transition:max-height .25s ease;margin-left:17px;padding-left:3px;border-left:1px solid var(--divider-color)}.ogr.zu .okids{max-height:0}.okids:has(.zieht){overflow:visible}.ogr:has(.okids .zieht){z-index:3;position:relative}.ogr.drop>.ordner{background:rgba(var(--rgb-primary-color),.22);outline:1px dashed var(--primary-color);outline-offset:-1px}.okids.raus{border-left-color:var(--primary-color)}.ogr.zieht{position:relative;z-index:3;box-shadow:var(--m-sch2);background:var(--card-background-color)}.ogr.sort{touch-action:pan-x pan-y}.omen{display:flex;flex-direction:column;margin:2px 6px 6px 26px;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:10px;overflow:hidden}.omen button{background:none;border:none;text-align:left;padding:9px 12px;font:inherit;font-size:14px;color:var(--primary-text-color);cursor:pointer;display:flex;gap:8px;align-items:center;--mdc-icon-size:18px}.omen button:hover{background:var(--secondary-background-color)}.omen button.rot{color:var(--error-color,#db4437)}.li.neu .ng{margin-left:auto;background:none;border:none;color:var(--secondary-text-color);cursor:pointer;display:flex;padding:0;--mdc-icon-size:20px}.li.neu .ng:hover{color:var(--primary-color)}
      .sk{display:flex;align-items:center;gap:8px;margin:4px 0 10px}.sk input{flex:1;min-width:0;box-sizing:border-box;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:12px;color:var(--primary-text-color);font:inherit;font-size:16px;padding:10px 12px}
      .sk button{background:none;border:none;color:var(--secondary-text-color);cursor:pointer;display:flex;padding:6px;--mdc-icon-size:22px}
      .fund{display:inline-flex;width:100%;box-sizing:border-box;align-items:center;gap:5px;margin-top:4px;font-size:13px;line-height:18px;color:var(--primary-text-color);--mdc-icon-size:15px}.fund ha-icon{flex:none;color:var(--secondary-text-color)}
      .fund .ft{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fund .ft + span{flex:none;color:var(--secondary-text-color)}
      .tt mark{background:rgba(var(--rgb-primary-color),.35);color:inherit;border-radius:3px;padding:0 1px}.sz{font-size:12px;color:var(--secondary-text-color);margin:12px 4px 4px}
      .appdl{display:flex;align-items:center;gap:10px;margin-top:12px;padding:8px 9px;border-top:1px solid var(--divider-color);font-size:13px;color:var(--secondary-text-color);text-decoration:none;--mdc-icon-size:18px;border-radius:0 0 8px 8px}
      .appdl:hover{color:var(--primary-color)}
      @media (max-width:720px),(pointer:coarse){.appdl{display:none}}
      .appban{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;align-items:start;background:rgba(var(--rgb-primary-color),.12);border-radius:12px;padding:12px 14px;margin:4px 0 12px;--mdc-icon-size:24px}
      .appban>ha-icon{color:var(--primary-color);margin-top:2px}
      .appban .abt{display:flex;flex-direction:column;gap:2px;font-size:14px;color:var(--secondary-text-color)}
      .appban .abt b{font-size:16px;color:var(--primary-text-color)}
      .appban .abk{grid-column:1/-1;display:flex;justify-content:flex-end;gap:6px;margin-top:6px}
      .appban .abk button,.appban .abk a{height:34px;padding:0 14px;border-radius:17px;border:none;background:none;color:var(--primary-color);font:inherit;font-size:14px;font-weight:500;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
      .appban .abk .abi{background:var(--primary-color);color:var(--text-primary-color,#fff)}
      .nl{max-width:560px}
      .nl .kopf{justify-content:space-between;margin-bottom:12px}
      .nl .nlzu{--mdc-icon-size:20px}
      .nl .nlf{padding:6px 12px;margin-bottom:10px}
      .nl .nlf input{height:40px;font-size:16px}
      .nlh{font-size:14px;color:var(--secondary-text-color);margin:4px 4px 16px}
      .nlk{display:flex;justify-content:flex-end;gap:8px}
      .nlb{height:36px;padding:0 16px;border-radius:18px;border:none;background:none;color:var(--primary-color);font:inherit;font-size:14px;font-weight:500;cursor:pointer}
      .nlb.an{background:var(--primary-color);color:var(--text-primary-color,#fff)}
      .nlb:disabled{opacity:.4;cursor:default}
      .nlk .sp{flex:1}
      .nlb.rot{color:var(--error-color,#db4437)}
      .nlb.rot.an{background:var(--error-color,#db4437);color:#fff}
      .grw{margin:4px 0 14px 4px;font-size:14px;gap:8px}
      .grw .pp{padding:6px 12px;font-size:14px}
      .grw .pp.gneu{border-style:dashed;color:var(--secondary-text-color)}
      .le .mit{margin-bottom:14px}
      .chips{display:none;gap:6px;overflow-x:auto;padding:12px 12px 4px;scrollbar-width:none}
      .chp{flex:none;padding:7px 12px;border-radius:6px;background:var(--secondary-background-color);font-size:13px;cursor:pointer;white-space:nowrap}
      .chp.an{outline:1px solid var(--primary-color)}
      .haupt{padding:14px 16px;min-width:0}
      .kopf{display:flex;align-items:center;gap:8px;margin-bottom:2px}
      .kopf b{font-size:22px;font-weight:500;flex:1}
      .knopf{font:inherit;font-size:12px;padding:6px 11px;border-radius:6px;border:none;cursor:pointer;background:var(--secondary-background-color);color:var(--primary-text-color)}
      .datum{font-size:12px;color:var(--secondary-text-color);margin-bottom:10px}
      .knopf.vbk{display:inline-flex;align-items:center;gap:4px;margin-left:auto;--mdc-icon-size:20px}.knopf.vbk span{font-size:12px}
      .knopf.vbk.an{color:var(--primary-color);outline:1px solid var(--primary-color)}
      .vor{background:var(--secondary-background-color);border-radius:var(--ha-card-border-radius,12px);padding:10px 12px 6px;margin:4px 0 12px}
      .vkopf{display:flex;align-items:center;gap:8px;margin-bottom:4px}
      .vkopf b{flex:1;display:flex;align-items:center;gap:8px;font-weight:500;font-size:16px;--mdc-icon-size:20px}.vkopf b ha-icon{color:var(--amber-color,#ffc107)}
      .vtext{background:none;border:none;color:var(--primary-color);font:inherit;font-size:14px;cursor:pointer;padding:6px 8px;border-radius:8px}
      .vzu{background:none;border:none;color:var(--secondary-text-color);cursor:pointer;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;--mdc-icon-size:18px}
      .vgr{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--secondary-text-color);margin:10px 0 2px;--mdc-icon-size:15px}
      .vz{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--divider-color);transition:opacity .25s,transform .25s}
      .vz:last-child{border-bottom:none}.vz.weg{opacity:0;transform:translateX(30px)}
      .vtx{flex:1;min-width:0;display:flex;flex-direction:column}.vtx span{font-size:14px}.vtx small{font-size:12px;color:var(--secondary-text-color)}
      .vplus{flex:none;width:34px;height:34px;border-radius:50%;border:1px solid var(--divider-color);background:none;color:var(--primary-color);cursor:pointer;display:flex;align-items:center;justify-content:center;--mdc-icon-size:20px}
      .vleer{font-size:14px;color:var(--secondary-text-color);padding:4px 0 8px}
      .add{display:flex;gap:6px;background:var(--secondary-background-color);border-radius:12px;padding:6px 6px 6px 12px;margin-bottom:8px;align-items:center}
      .add input{flex:1;min-width:0;background:transparent;border:none;color:var(--primary-text-color);font:inherit;font-size:15px;outline:none;height:32px}
      .add{padding:8px 8px 8px 14px} .add input{font-size:16px;height:38px}
      .add{background:color-mix(in srgb,var(--card-background-color) 88%,var(--primary-text-color) 12%);border:1px solid rgba(var(--rgb-primary-text-color,255,255,255),.16);box-shadow:0 2px 10px rgba(0,0,0,.25);transition:border-color .15s,box-shadow .15s}
      .add:focus-within{border-color:rgba(var(--rgb-primary-text-color,255,255,255),.38)}
      .add input::placeholder{color:var(--secondary-text-color);opacity:1}
      .add button{background:var(--primary-color);color:var(--text-primary-color,#fff);border:none;border-radius:10px;height:34px;width:40px;font-size:20px;cursor:pointer}
      .add{flex-wrap:wrap}
      .add{position:relative}
      .add .opt{flex-basis:100%;display:flex;gap:6px;padding:4px 0 0;overflow-x:auto;scrollbar-width:none}
      .add .och{position:relative;display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border-radius:5px;border:1px solid var(--divider-color);font-size:12px;color:var(--secondary-text-color);white-space:nowrap;cursor:pointer;flex:none;user-select:none;-webkit-tap-highlight-color:transparent}
      .add .och.an{color:var(--primary-color);border-color:var(--primary-color)}
      .add .och ha-icon{--mdc-icon-size:15px}
      .add .och .ox{margin-left:2px;padding:0 2px;font-size:11px}
      .add .odat{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;left:0;bottom:0;border:0;padding:0}
      .add .omen::-webkit-scrollbar{display:none}.add .omen{scrollbar-width:none;position:absolute;bottom:calc(100% + 6px);z-index:8;min-width:190px;max-width:min(300px,calc(100% - 8px));max-height:50vh;overflow-y:auto;background:var(--card-background-color);border:1px solid var(--divider-color);border-radius:8px;box-shadow:var(--m-sch2);padding:4px 0}
      .add .oit{display:flex;align-items:center;gap:10px;padding:8px 14px;font-size:14px;cursor:pointer;white-space:nowrap}
      .add .oit ha-icon{--mdc-icon-size:18px;color:var(--secondary-text-color)}
      .add .oit.an{color:var(--primary-color)}.add .oit.an ha-icon{color:var(--primary-color)}
      .add .oit:active{background:rgba(var(--rgb-primary-color),.12)}
      .add .otr{height:1px;background:var(--divider-color);margin:4px 0}
      .add:not(.unten) .omen{bottom:auto;top:calc(100% + 6px)}
      .haupt.voll{padding-bottom:128px}
      .add.unten{transition:transform .12s ease-out;position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom, 0px));z-index:6;margin:0;background:color-mix(in srgb,var(--card-background-color) 88%,var(--primary-text-color) 12%);border:1px solid rgba(var(--rgb-primary-text-color,255,255,255),.16);box-shadow:0 -4px 18px rgba(0,0,0,.35);padding:10px 10px 10px 16px}
      .add.unten input{font-size:16px;height:42px}
      .wr{position:relative;margin:4px 0;border-radius:11px;overflow:hidden}
      .wr.wartet{opacity:0}
      .griff{color:var(--secondary-text-color);display:flex;align-items:center;justify-content:center;padding:4px 2px 4px 6px;cursor:grab;touch-action:none;user-select:none;align-self:center;--mdc-icon-size:22px}
      @media (pointer:coarse){.griff{padding:12px 6px 12px 12px;margin:-12px -6px -12px 0;--mdc-icon-size:24px}}
      .t{min-height:64px;box-sizing:border-box;align-items:center}
      .wr.zieht,.li.zieht,.chp.zieht{position:relative;z-index:3;box-shadow:var(--m-sch3)}
      .wr.zieht .t{background:rgba(var(--rgb-primary-color),.22);border-color:var(--primary-color)}
      .li.zieht,.chp.zieht{background:rgba(var(--rgb-primary-color),.22)}
      .sortiert{transition:transform .18s ease}
      .li.sort,.chp.sort{touch-action:pan-x pan-y}
      .wbg{position:absolute;inset:1px;border-radius:10px;display:flex;align-items:center;justify-content:space-between;padding:0 0 0 14px;font-size:13px;color:#fff;background:transparent}
      .wbg.gruen{background:var(--orange-color,#ff9800)}.wbg.rot{background:#dc2626}
      .wbg .wl{opacity:0}.wbg.gruen .wl{opacity:1}
      .wd{height:100%;width:96px;border:none;background:transparent;color:#fff;font:inherit;font-size:14px;font-weight:500;cursor:pointer;opacity:0}
      .wbg.rot .wd{opacity:1}
      .t{position:relative;display:flex;align-items:flex-start;gap:12px;background:var(--secondary-background-color);border-radius:13px;padding:12px 12px;cursor:pointer;border:1px solid transparent;touch-action:pan-y;transition:opacity .2s ease, transform .2s ease, background-color .2s;-webkit-tap-highlight-color:transparent}
      .t.raus{opacity:0;transform:translateX(28px)}
      .t.sel{border-color:var(--primary-color)}
      .cb{width:22px;height:22px;border-radius:50%;border:2px solid var(--secondary-text-color);flex:none;margin-top:0;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;position:relative;transition:background-color .15s,border-color .15s}
      .t > .cb::after{content:'';position:absolute;inset:-10px}
      .t.tick .cb path{stroke-dasharray:24;stroke-dashoffset:24;animation:fue-ek-haken .2s ease-out forwards}
      .sub.tick .cb path{stroke-dasharray:24;stroke-dashoffset:24;animation:fue-ek-haken .2s .06s ease-out forwards}
      .sub.tick .stx{animation:fue-sub-grau .25s ease-out}
      @keyframes fue-sub-grau{from{color:var(--primary-text-color);text-decoration-color:transparent}}
      .t.tick .tt{animation:fue-ek-grau .2s ease-out}
      @keyframes fue-ek-haken{to{stroke-dashoffset:0}}
      @keyframes fue-ek-grau{from{color:var(--primary-text-color)}to{color:var(--secondary-text-color)}}
      @media (prefers-reduced-motion: reduce){.t,.t.tick .cb,.t.tick .cb path,.t.tick .tt,.sub.tick .cb,.sub.tick .cb path,.sub.tick .stx{animation:none;transition:none}.t.tick .cb path,.sub.tick .cb path{stroke-dashoffset:0}}
      .t.ok .cb{background:var(--green-color);border-color:var(--green-color)}
      .t.tick .cb{animation:fue-ek-pop .3s cubic-bezier(.3,1.6,.5,1)}
      .t.tick{background:rgba(var(--rgb-green-color,76,175,80),.16);transition:background-color .2s}
      @keyframes fue-ek-pop{0%{transform:scale(.7)}55%{transform:scale(1.25)}100%{transform:scale(1)}}
      .t.ok .tt{text-decoration:line-through;color:var(--secondary-text-color)}
      .tt{flex:1;min-width:0;line-height:1.3;font-size:16px}
      .mt{display:flex;flex-wrap:wrap;gap:7px;margin-top:3px;font-size:11px;color:var(--secondary-text-color);align-items:center}
      .mt .vonha{display:inline-flex;align-items:center;gap:2px;--mdc-icon-size:12px}
      .mt .lock,.mt .wart,.mt .bereit{display:inline-flex;align-items:center;gap:2px;--mdc-icon-size:13px}
      .mt .lock{color:var(--warning-color,#ffb74d)}.mt .wart{color:var(--info-color,#64b5f6)}.mt .bereit{color:var(--success-color,#66bb6a)}
      .t.gesperrt .cb{border-style:dashed;opacity:.75}
      .hin{display:none;align-items:center;gap:6px;font-size:12px;color:var(--warning-color,#ffb74d);background:rgba(255,183,77,.12);border-radius:8px;padding:6px 10px;margin:4px 0 2px;--mdc-icon-size:15px}
      .wr.hinw .hin{display:flex}.hin button{margin-left:auto;background:none;border:1px solid currentColor;color:inherit;border-radius:8px;padding:3px 8px;font:inherit;font-size:11px;cursor:pointer}
      .abh{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
      .abc{display:inline-flex;align-items:center;gap:4px;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:16px;padding:3px 4px 3px 10px;font-size:13px;--mdc-icon-size:14px}
      .abc.ok{opacity:.55;text-decoration:line-through}.abc button{background:none;border:none;color:var(--secondary-text-color);cursor:pointer;display:flex;padding:2px}
      .abs{width:100%;box-sizing:border-box;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:10px;color:var(--primary-text-color);padding:8px 10px;font:inherit;font-size:13px;margin-bottom:4px}
      .abv{display:flex;align-items:center;gap:8px;width:100%;background:none;border:none;border-bottom:1px solid var(--divider-color);color:var(--primary-text-color);font:inherit;font-size:13px;padding:7px 4px;cursor:pointer;text-align:left;--mdc-icon-size:15px}
      .abv small{margin-left:auto;color:var(--secondary-text-color);font-size:11px}
      .dhin{font-size:12px;color:var(--warning-color,#ffb74d);margin:-4px 0 8px;display:none}.dhin.an{display:block}
      .rot{color:var(--red-color,#f44336)}
      .tg{padding:1px 7px;border-radius:8px;font-size:11px;background:rgba(var(--rgb-primary-color),.18);color:var(--primary-text-color)}
      .st{color:var(--secondary-text-color);font-size:16px;line-height:1;cursor:pointer;padding:0 2px}.st.an{color:#ffca28}
      .sonne{color:var(--secondary-text-color);font-size:16px;line-height:1;cursor:pointer;padding:0 4px;opacity:0;transition:opacity .15s}
      .t:hover .sonne,.sonne.an{opacity:1}.sonne.an{color:var(--primary-color)}
      @media (max-width:720px){.sonne{display:none}}
      .zw{font-size:12px;color:var(--secondary-text-color);margin:12px 2px 4px;cursor:pointer}
      .det{background:transparent;padding:14px 12px;border-left:1px solid var(--divider-color)}
      .det input,.det textarea,.det select{width:100%;box-sizing:border-box;background:var(--input-fill-color,var(--secondary-background-color));color:var(--primary-text-color);border:none;border-bottom:1px solid var(--input-idle-line-color,var(--divider-color));border-radius:4px 4px 0 0;font:inherit;font-size:14px;padding:9px 10px;outline:none;transition:border-color .15s}
      .det input:focus,.det textarea:focus,.det select:focus{border-bottom:2px solid var(--primary-color);padding-bottom:8px}
      .det select{appearance:none;-webkit-appearance:none;padding-right:30px;cursor:pointer;height:40px;background-image:linear-gradient(45deg,transparent 50%,var(--secondary-text-color) 50%),linear-gradient(135deg,var(--secondary-text-color) 50%,transparent 50%);background-position:calc(100% - 16px) 18px,calc(100% - 11px) 18px;background-size:5px 5px;background-repeat:no-repeat}
      .det select.leer{color:var(--secondary-text-color)}
      .dkopf{display:flex;align-items:center;gap:10px;margin:2px 34px 14px 0}
      .dkopf .cb{width:24px;height:24px}.dkopf.ok .cb{background:var(--green-color);border-color:var(--green-color)}
      .det .dkopf .titel{font-size:22px;font-weight:500;background:transparent;padding:6px 2px;border-radius:0}
      .dkopf.ok .titel{text-decoration:line-through;color:var(--secondary-text-color)}
      .dl{font-size:12px;color:var(--secondary-text-color);margin:14px 0 6px}
      .sbox{background:var(--secondary-background-color);border-radius:var(--ha-card-border-radius,12px);padding:2px 12px}
      .sub{display:flex;align-items:center;gap:10px;padding:9px 0;font-size:14px;border-bottom:1px solid var(--divider-color)}
      .sub:last-child{border-bottom:none}
      .sub .cb{width:18px;height:18px;border-width:2px}
      .sub.ok .cb{background:var(--green-color);border-color:var(--green-color)}
      .sub .stx{flex:1;min-width:0;word-break:break-word}
      .sub.ok .stx{text-decoration:line-through;color:var(--secondary-text-color)}
      .sub .stx[contenteditable]{outline:none;cursor:text;border-radius:3px;padding:2px 3px;margin:-2px -3px;-webkit-user-select:text;user-select:text}
      .sub .stx[contenteditable]:focus{box-shadow:inset 0 -2px 0 var(--m-p, var(--primary-color));text-decoration:none;color:var(--primary-text-color)}
      .sub .x{background:none;border:none;padding:0;color:var(--secondary-text-color);cursor:pointer;--mdc-icon-size:18px;display:flex;opacity:.7}
      .sub .griff{--mdc-icon-size:18px;padding:2px 0 2px 8px;opacity:.7}
      @media (pointer:coarse){.sub .griff{padding:8px 4px 8px 12px;margin:-8px -4px -8px 0;--mdc-icon-size:20px}}
      .sub.zieht{position:relative;z-index:3;margin:0 -12px;padding-left:12px;padding-right:12px;border-radius:14px;background:var(--m-sfhh,var(--secondary-background-color));box-shadow:var(--m-sch3,0 4px 14px rgba(0,0,0,.3))}
      .sub.raufgabe{color:var(--m-p,var(--primary-color));font-weight:600;--mdc-icon-size:22px}
      .sub .stx:not([contenteditable]){cursor:text;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
      .sub.neu{color:var(--primary-color);--mdc-icon-size:20px}
      .det .sub.neu input{background:transparent;border:none;padding:0;height:auto;font-size:14px}
      .det .sub.neu input:focus{border:none;padding:0}
      .tgl{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
      .tk{display:flex;align-items:center;justify-content:center;gap:7px;height:40px;border-radius:10px;border:1px solid var(--divider-color);background:none;color:var(--primary-text-color);font:inherit;font-size:14px;cursor:pointer;--mdc-icon-size:19px;transition:background-color .15s,border-color .15s,color .15s}
      .tk ha-icon{color:var(--secondary-text-color)}
      .tk.sonnig.an{border-color:var(--primary-color);background:rgba(var(--rgb-primary-color),.14);color:var(--primary-color)}.tk.sonnig.an ha-icon{color:var(--primary-color)}
      .tk.wichtig.an{border-color:var(--amber-color,#ffc107);background:rgba(255,193,7,.12)}.tk.wichtig.an ha-icon{color:var(--amber-color,#ffc107)}
      .dg2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
      .mitvers{position:relative}
      .ohnep{display:flex;gap:8px;align-items:flex-start;margin-top:8px;font-size:12px;line-height:16px;color:var(--m-onv,var(--secondary-text-color))}.ohnep ha-icon{flex:none}
      .det input.vers{position:absolute;left:0;bottom:0;width:100%;height:1px;opacity:0;pointer-events:none;padding:0;border:none}
      .tags{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
      .tgc{display:inline-flex;align-items:center;gap:3px;padding:4px 4px 4px 9px;border-radius:6px;background:rgba(var(--rgb-primary-color),.15);font-size:12px}
      .tgc button{background:none;border:none;padding:0;color:var(--secondary-text-color);cursor:pointer;--mdc-icon-size:15px;display:flex}
      .det input.tgn{width:90px;height:30px;padding:4px 9px;font-size:12px;border-radius:6px;border:1px dashed var(--divider-color);background:transparent}
      .det input.tgn:focus{border:1px solid var(--primary-color);padding:4px 9px}
      .dfuss{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:18px;padding-top:12px;border-top:1px solid var(--divider-color);font-size:12px;color:var(--secondary-text-color)}
      .eweg{min-width:36px;height:36px;padding:0;border-radius:10px;border:none;background:none;color:var(--red-color,#f44336);display:flex;align-items:center;justify-content:center;cursor:pointer;--mdc-icon-size:21px;margin-left:auto;font:inherit;transition:background-color .15s,color .15s,padding .22s cubic-bezier(.2,.8,.2,1)}
      .eweg:hover{background:rgba(244,67,54,.1)}
      .eweg .sk{max-width:0;overflow:hidden;white-space:nowrap;opacity:0;font-size:14px;font-weight:600;transition:max-width .22s cubic-bezier(.2,.8,.2,1),opacity .15s,margin .22s}
      .eweg.sicher{background:#dc2626;color:#fff;padding:0 13px 0 9px}
      .eweg.sicher .sk{max-width:80px;opacity:1;margin-left:6px}
      .weg{color:var(--red-color,#f44336)}
      .kb{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:6px}
      .col{background:var(--secondary-background-color);border-radius:11px;padding:8px;min-height:300px;display:flex;flex-direction:column;gap:6px}
      .col.drop{outline:2px dashed var(--primary-color)}
      .ch{display:flex;justify-content:space-between;font-size:12px;color:var(--secondary-text-color);padding:0 2px 2px}
      .kc{background:var(--card-background-color);border-radius:9px;padding:9px;cursor:grab;font-size:14px}
      .leer{text-align:center;color:var(--secondary-text-color);padding:30px 0}
      .gh{font-size:11px;color:var(--secondary-text-color);padding:6px 9px 2px;text-transform:uppercase;letter-spacing:.04em}
      .mini{display:inline-flex;margin-left:auto}.mini .av{width:20px;height:20px;font-size:11px;margin-left:-5px;border:2px solid var(--secondary-background-color)}
      .li .mini + i{margin-left:6px}
      .kopf .mini .av{width:24px;height:24px;font-size:11px;border-color:var(--card-background-color)}
      .mit{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12px;color:var(--secondary-text-color);margin:-2px 0 8px 4px}
      .mit .pp{display:inline-flex;align-items:center;gap:5px;padding:3px 9px 3px 3px;border-radius:6px;border:1px solid var(--divider-color);cursor:pointer;color:var(--primary-text-color);font-size:12px}
      .mit .pp .av{width:20px;height:20px;font-size:11px;opacity:.45}
      .mit .pp.an{border-color:var(--primary-color);background:rgba(var(--rgb-primary-color),.15)}.mit .pp.an .av{opacity:1}
      .nvor{background:var(--secondary-background-color);border:none;border-radius:var(--ha-card-border-radius,12px);padding:10px 12px;font-size:14px;min-height:7em;cursor:text;line-height:1.4;word-break:break-word}
      .nvor{position:relative;white-space:pre-wrap;outline:none;-webkit-user-select:text;user-select:text}
      .nvor.nleer::before{content:attr(data-ph);position:absolute;left:0;top:0;padding:inherit;box-sizing:border-box;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--secondary-text-color);pointer-events:none}
      .nw.ed .nvor{box-shadow:inset 0 0 0 2px var(--m-p,var(--primary-color))}.nw .nvor:focus-visible{outline:none}
      .nvor ul,.nvor ol{margin:2px 0;padding-left:22px}
      .nvor li.nck{list-style:none;position:relative;margin-left:-22px;padding-left:22px}
      .nvor li.nck::before{content:'';position:absolute;left:2px;top:calc(.7em - 6px);width:12px;height:12px;border:1.5px solid var(--secondary-text-color);border-radius:3px;box-sizing:border-box;cursor:pointer}
      .nvor li.nck.an::before{background:var(--green-color);border-color:var(--green-color)}
      .nvor a{color:var(--m-p,var(--primary-color));text-underline-offset:2px}
      .nleiste{display:none;gap:2px;margin-top:6px;align-items:center;flex-wrap:wrap}.nw.ed .nleiste{display:flex}
      .nleiste button{width:40px;height:40px;min-width:0;padding:0;border:none;border-radius:20px;background:transparent;color:var(--m-onv,var(--secondary-text-color));display:inline-flex;align-items:center;justify-content:center;cursor:pointer;--mdc-icon-size:22px;transition:border-radius .2s,background-color .2s}
      .nleiste button.an{background:var(--m-sc,rgba(var(--rgb-primary-color),.15));color:var(--m-onsc,var(--primary-color));border-radius:12px}
      .nleiste .tr{width:1px;height:24px;background:var(--m-olv,var(--divider-color));margin:0 4px}
      .nlink{display:flex;gap:6px;align-items:center;margin-top:8px}.nlink[hidden]{display:none}
      .nlink .f{flex:1;min-width:0;display:flex;align-items:center;gap:6px;height:48px;box-sizing:border-box;border-radius:24px;background:var(--m-sfh,var(--secondary-background-color));padding:0 4px 0 14px;color:var(--primary-text-color);--mdc-icon-size:20px;box-shadow:inset 0 0 0 2px var(--m-p,var(--primary-color))}
      .nlink .f.fehl{box-shadow:inset 0 0 0 2px #dc2626}
      .det .nlink input{flex:1;min-width:0;width:auto;height:auto;border:none !important;background:none !important;outline:none !important;box-shadow:none;padding:0 !important;font:inherit;font-size:14px;color:inherit;border-radius:0}
      .nlink .x,.nlink .auf{width:40px;height:40px;flex:none;border:none;background:none;border-radius:20px;color:var(--m-onv,var(--secondary-text-color));display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer}.nlink .auf[hidden]{display:none}
      .nlink .ok{height:48px;flex:none;padding:0 18px;border:none;border-radius:24px;background:var(--m-p,var(--primary-color));color:var(--m-onp,#fff);font:inherit;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap}
      .nleiste .nvollk{margin-left:auto}.nkopf{display:none}
      .nw.voll{position:fixed;z-index:12;display:flex;flex-direction:column;box-sizing:border-box;margin:0;background:var(--m-sfc,var(--card-background-color,#fff));padding-bottom:env(safe-area-inset-bottom,0px);animation:fue-notiz-voll .18s ease-out}
      .nw.voll.tast{padding-bottom:0}
      @keyframes fue-notiz-voll{from{opacity:0;transform:translateY(12px)}}
      .nw.voll .nkopf{display:flex;flex:none;align-items:center;gap:6px;padding:calc(8px + env(safe-area-inset-top,0px)) 16px 4px 6px}
      .nkopf button{width:48px;height:48px;flex:none;border:none;border-radius:24px;background:none;color:var(--primary-text-color);display:inline-flex;align-items:center;justify-content:center;padding:0;cursor:pointer;--mdc-icon-size:24px}
      .nkt{min-width:0;flex:1}.nkt div{font-size:20px;font-weight:700;line-height:26px;color:var(--primary-text-color)}
      .nkt small{display:block;font-size:13px;line-height:18px;color:var(--secondary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .nw.voll .nvor{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;background:transparent;border-radius:0;box-shadow:none;padding:8px 20px 24px;font-size:16px;line-height:1.5}
      .nw.voll .nlink{order:2;margin:0 12px 6px}
      .nw.voll .nleiste{order:3;flex:none;margin:0;padding:6px 8px;gap:2px;flex-wrap:nowrap;overflow-x:auto;justify-content:safe center;border-top:1px solid var(--m-olv,var(--divider-color));scrollbar-width:none}
      .nw.voll .nleiste button{width:40px;height:40px;flex:none;--mdc-icon-size:22px}
      .nw.voll .nleiste .nvollk{display:none}
      @media (min-width:721px){
        .nw.voll{border-radius:28px;box-shadow:var(--m-schatten,0 8px 28px rgba(0,0,0,.22)),0 0 0 100vmax var(--m-scrim,rgba(0,0,0,.32));overflow:hidden;padding-bottom:0}
        .nw.voll .nvor{order:1}
        .nw.voll .nkopf{padding:12px 20px 4px 10px}
        .nw.voll .nleiste{order:0;border-top:none;border-bottom:1px solid var(--m-olv,var(--divider-color));padding:4px 12px 8px}
        .nw.voll .nlink{order:0;margin:8px auto 0;width:min(720px,calc(100% - 40px))}
        .nw.voll .nvor{padding:20px max(24px,calc((100% - 720px) / 2)) 32px}
      }
      @media (max-width:720px){
        ha-card{background:transparent;border:none;box-shadow:none}
        .w,.w.mitdet{grid-template-columns:minmax(0,1fr)}
        .w > .det{position:static;width:auto;max-width:none;box-shadow:none;background:transparent;overflow:visible;padding:14px 12px}
        .w.mitdet > .haupt{padding-right:16px}
        .det .dgriff,.det .dzu{display:none}
        .nav{display:none}.chips{display:flex}
        .w > .det{border-left:none;border-top:1px solid var(--divider-color)}
        .haupt > .det{background:rgba(var(--rgb-primary-color),.10);border:none;border-radius:0 0 13px 13px;margin:-4px 0 10px;padding:12px 12px 14px}
        .wr:has(.t.sel){border-radius:13px 13px 0 0}
        .t.sel{background:rgba(var(--rgb-primary-color),.18);border-color:transparent;border-radius:13px 13px 0 0}
        .knopf.bo{display:none}
        ha-card.app .chips,ha-card.nv .chips{display:none}
        ha-card.app .appbar{display:flex}
        ha-card.app .kopf{display:none}
        .haupt > .det .dkopf{display:none}
        ha-card.app .kopf + .datum{margin-top:2px}
        ha-card.nv .nav{display:flex;position:fixed;left:0;top:0;bottom:0;width:min(82vw,310px);z-index:20;overflow-y:auto;background:var(--card-background-color,#1c1c1c);border-right:none;padding:calc(env(safe-area-inset-top) + 14px) 10px 20px;transform:translateX(-105%);transition:transform .22s cubic-bezier(.3,0,.8,.15),box-shadow 0s .22s;box-shadow:none}
        ha-card.nv.menu .nav{transform:none;box-shadow:var(--m-sch3);transition:transform .3s cubic-bezier(.2,0,0,1)}
        ha-card.nv .nav .li{padding-top:13px;padding-bottom:13px}
        ha-card.nv.menu .schleier{opacity:1;visibility:visible;transition:opacity .3s cubic-bezier(.2,0,0,1)}
      }
      .appbar{display:none;align-items:center;gap:6px;padding:8px 8px 2px 4px}
      .appbar .menuk{width:44px;height:44px;border:none;background:none;color:var(--primary-text-color);border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;--mdc-icon-size:24px}
      .appbar .abt{font-size:22px;font-weight:500;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .appbar .abk{display:flex;align-items:center;gap:6px;padding-right:6px}
      /* blendet zusammen mit dem Menü ein und aus, statt in einem Bild zu erscheinen */
      .schleier{position:fixed;inset:0;z-index:19;background:var(--m-scrim);opacity:0;visibility:hidden;touch-action:manipulation;transition:opacity .22s,visibility 0s .22s}
      .t{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}
      .km-s{position:fixed;inset:0;z-index:40;background:var(--m-scrim,rgba(0,0,0,.32));opacity:0;transition:opacity .18s}
      .km-s.auf{opacity:1}
      .km-z{position:fixed;z-index:41;pointer-events:none;margin:0!important;transform-origin:50% 50%;transition:transform .2s cubic-bezier(.2,.9,.3,1.2),box-shadow .2s,top .22s cubic-bezier(.2,.9,.3,1);
        background:var(--m-sfhh,#33353a)!important;border-radius:16px!important;box-shadow:0 0 0 rgba(0,0,0,0)}
      .km-z.auf{transform:scale(1.03);box-shadow:var(--m-sch3)}
      .km::-webkit-scrollbar{display:none}.km{scrollbar-width:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;position:fixed;z-index:42;box-sizing:border-box;width:min(320px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;border-radius:20px;padding:6px 0;
        background:var(--m-sfh,#292a2f);color:var(--m-on,#e3e2e6);box-shadow:var(--m-sch2);opacity:0;transform:scale(.92);transition:opacity .16s,transform .2s cubic-bezier(.2,.9,.3,1.1)}
      .km.auf{opacity:1;transform:none}
      .km .kmc{display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px 10px}
      .km .kmc button{flex:none;height:34px;padding:0 10px;border-radius:10px;border:1px solid var(--m-olv,#44474e);background:none;color:var(--m-on,#e3e2e6);font:inherit;font-size:14px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
      .km .kmc button.an{background:var(--m-sc,#3d4758);border-color:transparent;color:var(--m-onsc,#d8e3f8)}
      .km .kmc ha-icon{--mdc-icon-size:16px}
      .km .kml{font-size:12px;font-weight:600;letter-spacing:.3px;color:var(--m-onv,#c4c6d0);padding:6px 16px 0}
      .km .kmt{height:1px;background:var(--m-olv,#44474e);opacity:.6;margin:4px 0}
      .km .kmb{display:flex;align-items:center;gap:14px;width:100%;min-height:48px;padding:0 16px;border:none;background:none;color:inherit;font:inherit;font-size:16px;text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
      .km .kmb:active{background:rgba(255,255,255,.06)}
      .km .kmb ha-icon{--mdc-icon-size:21px;color:var(--m-onv,#c4c6d0);flex:none}
      .km .kmb span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .km .kmb .pf{--mdc-icon-size:18px;transition:transform .2s}
      .km .kmb.offen .pf{transform:rotate(90deg)}
      .km .kmb.rot,.km .kmb.rot ha-icon{color:var(--m-err,#ffb4ab)}
      .km .kmu{padding:0 0 4px}
      .km .kmu .kmb{min-height:42px;padding-left:51px;font-size:14px}
      .km .kmu .kmb.akt{color:var(--m-p,#a6c8ff)}
      @media (prefers-reduced-motion:reduce){.km,.km-z,.km-s{transition:none}}
      ${FUE_M3_BASIS}${FUE_M3_LISTEN}${FUE_STAT_CSS}${FUE_AW_CSS}
    </style><ha-card><div class="appbar"><button class="menuk" aria-label="Listen"><ha-icon icon="mdi:menu"></ha-icon></button><span class="netz" role="status" hidden></span><span class="abt"></span><span class="abk"></span></div><div class="chips"></div><div class="w"><div class="nav"></div><div class="haupt"></div></div><div class="schleier"></div><nav class="leiste" aria-label="Bereiche"><div class="lp"></div><button class="fab" aria-label="Neue Aufgabe"><ha-icon icon="mdi:plus"></ha-icon></button></nav></ha-card>`;
    const r = this.shadowRoot;
    this._el = { leiste: r.querySelector('.leiste'), chips: r.querySelector('.chips'), w: r.querySelector('.w'), nav: r.querySelector('.nav'), haupt: r.querySelector('.haupt'), card: r.querySelector('ha-card'), abt: r.querySelector('.abt'), abk: r.querySelector('.abk') };
    this._el.haupt.addEventListener('click', (e) => { if (e.target === this._el.haupt && this._sel && this.clientWidth <= 720) this._blattZu(this._el.haupt.querySelector(':scope > .det')); });
    if (fueAppSeite()) {
      const card = this._el.card; card.classList.add('app');
      fueFenster();
      const leiste = r.querySelector('.appbar');
      new ResizeObserver(() => {
        const h = leiste.offsetHeight;
        card.style.setProperty('--abh', h + 'px');
        if (this._io) this._io.disconnect();
        this._ioZiel = null;
        const meldung = (es) => { const e = es[es.length - 1]; if (e.target === this._ioZiel) card.classList.toggle('gerollt', !e.isIntersecting); };
        const rand = `-${h}px 0px 0px 0px`;
        try { this._io = new IntersectionObserver(meldung, { root: document, rootMargin: rand }); } catch (e) { this._io = new IntersectionObserver(meldung, { rootMargin: rand }); }
        this._rollZiel();
      }).observe(leiste);
      const zu = () => card.classList.remove('menu');
      r.querySelector('.menuk').addEventListener('click', () => card.classList.add('menu'));
      this._verlauf = []; this._guard = false;
      window.addEventListener('popstate', (ev) => {
        if (ev.state && ev.state.fueListen) { this._guard = true; clearTimeout(this._vorUhr); return; }
        this._guard = false;
        if (card.classList.contains('menu')) zu();
        else if (this._notizVoll) { this._notizVoll(); }
        else if (this._awOffen()) { const w = this._awOffen(); if (!w._awMenueZu()) w._awEnde(); }
        else if (this._sel) { this._zurueck = true; this._blattZu(this._el.haupt.querySelector(':scope > .det')); }
        else if (this._neuOffen) { this._neuOffen = false; this._zurueck = true; this._zeichnen(); }
        else if (this._listMenue) { this._listMenue = null; this._leEl = null; this._zurueck = true; this._zeichnen(); }
        else if (this._verlauf.length) { this._sicht = this._verlauf.pop(); this._zurueck = true; this._zeichnen(); }
        else if (this._sicht && this._sicht !== 'Mein Tag') { this._sicht = 'Mein Tag'; this._zurueck = true; this._zeichnen(); }
        this._wache(true);
      });
      r.querySelector('.menuk').addEventListener('click', () => this._wache());
    }
    // Handy (App und HA-Seite): Navigationsmenü von links; Tablet: ausgeklappte Schiene. Schleier, Auswahl oder Wischen nach links schließen.
    {
      const card = this._el.card;
      const zu = () => { card.classList.remove('menu'); this._el.w.classList.remove('breit'); this._railSymbol(); };
      this._menuZu = () => setTimeout(zu, 120);
      r.querySelector('.schleier').addEventListener('click', zu);
      this._el.nav.addEventListener('click', (e) => { if (e.target.closest('.li') && !e.target.closest('.ordner')) setTimeout(zu, 120); });
      let x0 = null;
      this._el.nav.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
      this._el.nav.addEventListener('touchend', (e) => { if (x0 !== null && e.changedTouches[0].clientX - x0 < -60) zu(); x0 = null; }, { passive: true });
      // FAB: Eingabefeld der aktuellen Ansicht öffnen (Aufgaben oder Einkauf)
      r.querySelector('.fab').addEventListener('click', () => {
        const ek = this._sicht === 'Einkauf' && this._ek;
        fueFeldMitTastatur(ek ? this._ek._el && this._ek._el.eingabe : this._addBox, r.querySelector('.leiste'));
        card.classList.add('eingeben');
        if (ek) { this._ek.setAttribute('eingeben', ''); const i = this._ek._el && this._ek._el.inp; if (i) i.focus(); return; }
        if (this._addInp) this._addInp.focus();
      });
    }
  }
  _railSymbol() { const rk = this._el && this._el.nav.querySelector('.rk'); if (rk) rk.replaceChildren(fueSym(this._el.w.classList.contains('breit') ? 'mdi:menu-open' : 'mdi:menu')); }
  /** Einkauf in der Listen-Karte: Knöpfe in der App-Leiste aktuell halten, FAB-Eingabe wieder schließen */
  _ekAnbinden() {
    const ek = this._ek;
    ek.addEventListener('fue-ek', () => { if (this._sicht === 'Einkauf') this._ekKnoepfe(); });
    ek.addEventListener('fue-aw', () => { this._el.card.classList.toggle('ekauswahl', !!ek._aw); this._ekKnoepfe(); setTimeout(() => this._wache(), 0); });
    ek.addEventListener('fue-ek-zu', () => { ek.removeAttribute('eingeben'); this._el.card.classList.remove('eingeben'); });
    ek.addEventListener('fue-ek-auf', () => { if (this._sicht !== 'Einkauf' || !this._el.card.classList.contains('nv')) return; ek.setAttribute('eingeben', ''); this._el.card.classList.add('eingeben'); });
    ek.addEventListener('focusout', () => setTimeout(() => {
      if (!ek.hasAttribute('eingeben')) return;
      const a = ek.shadowRoot && ek.shadowRoot.activeElement; const box = ek._el && ek._el.eingabe;
      if ((box && a && box.contains(a)) || (ek._el && ek._el.inp && ek._el.inp.value)) return;
      ek.removeAttribute('eingeben'); this._el.card.classList.remove('eingeben');
    }, 120));
  }
  /** Am Handy in der App: „Läden bearbeiten“ und „Einkaufsmodus“ als Symbole in der App-Leiste (wie Suche bei Aufgaben) */
  _ekKnoepfe() {
    const ek = this._ek; const abk = this._el.abk; if (!ek || !abk) return;
    const app = this._el.card.classList.contains('app');
    ek.toggleAttribute('appleiste', app); ek.toggleAttribute('seite', this.hasAttribute('seite'));
    if (!app || this._sicht !== 'Einkauf' || this.clientWidth > 720) return;
    const k = (icon, titel, an, fn) => {
      const b = document.createElement('button'); b.className = 'knopf' + (an ? ' an' : ''); b.title = titel; b.setAttribute('aria-label', titel); b.setAttribute('aria-pressed', an ? 'true' : 'false');
      b.appendChild(fueSym(icon)); b.addEventListener('click', fn); return b;
    };
    if (ek._aw) { abk.replaceChildren(); return; }
    abk.replaceChildren(k('mdi:store-edit-outline', 'Läden bearbeiten', !!ek._lEdit, () => ek._laedenUmschalten()), ...(ek._gross || ek._lEdit || !ek._items.length ? [] : [k('mdi:checkbox-multiple-marked-outline', 'Auswählen', false, () => ek._awStart())]), k('mdi:cart-check', 'Einkaufsmodus', !!ek._gross, () => ek._modus(!ek._gross, true)));
  }
  set hass(hass) {
    fueSprache(hass); fueI18n(this.shadowRoot); fueNeueVersion.hass(hass);
    if (fueOhneApp(this, hass)) return;
    this._hass = hass;
    if (location.search.includes('statistik=')) this._statLink();
    this._appAnwenden(hass);
    fueOffline.abbild(hass);
    fueFarben(this, hass, [this, this._ek]);
    if (this._ek) this._ek.hass = hass;
    this.toggleAttribute('hell', !!(hass.themes && hass.themes.darkMode === false));
    fueFlaecheMelden(this, hass);
    const p = this._person();
    const ent = p ? fueAufgabenListe(hass, p) : null;
    const eig = ent && hass.states[ent] ? ent : null;
    if (eig !== this._ent) {
      this._ent = eig;
      if (this._unsub) { this._unsub.then((u) => u && u()).catch(() => {}); this._unsub = null; }
      if (eig && this.isConnected) this._abo();
      if (!this._sicht) this._sicht = eig ? 'Mein Tag' : 'Einkauf';
      this._zeichnen();
    }
    const g = eig && hass.states[this._config.geteilt] ? this._config.geteilt : null;
    if (g !== this._gEnt) {
      this._gEnt = g; this._gItems = [];
      if (this._gUnsub) { this._gUnsub.then((u) => u && u()).catch(() => {}); this._gUnsub = null; }
      if (g && this.isConnected) this._gAbo();
      this._zeichnen();
    }
  }
  connectedCallback() {
    // Datei neben die geöffnete Aufgabe fallen gelassen: nichts tun, sonst öffnet der Browser sie statt der App
    if (!this._ablage) { this._ablage = true; ['dragover', 'drop'].forEach((t) => this.addEventListener(t, (ev) => { if (fueHatDateien(ev) && !ev.defaultPrevented) { ev.preventDefault(); ev.dataTransfer.dropEffect = 'none'; } })); }
    this._fbT = undefined;
    if (!this._groesse) { this._groesse = () => this._detLage(); }
    window.addEventListener('resize', this._groesse);
    if (this._hass && this._ent && !this._unsub) this._abo();
    if (this._hass && this._gEnt && !this._gUnsub) this._gAbo();
    fueZiehen(this, () => this._aktualisieren());
    this._netzZiel = (z) => { this._netz = z; this._netzMalen(); }; window.__fueNetzZiel = this._netzZiel;
    if (!this._hinwH) this._hinwH = (e) => { if (this._hinweis(e.detail.text, e.detail.ms)) e.preventDefault(); };
    window.addEventListener('fue-hinweis', this._hinwH);
    // Ohne Home Assistant bekommt die Karte hass, bevor sie im Dokument hängt: Fläche erst jetzt messbar
    this._flaecheGemeldet = undefined; if (this._hass) fueFlaecheMelden(this, this._hass);
    if (!this._rbWeg) this._rbWeg = fueRollbalken(this, this._el.card);
  }
  /** App: Diese Seite löst die Karten der Hülle ab (app/index.html), die mit dem gemerkten Stand gestartet sind. Hat der
   *  Nutzer dort inzwischen die Ansicht gewechselt, hier dieselbe zeigen. */
  uebernimm(k) {
    const a = k._ek; const b = this._ek; let neu = false;
    if (a && b && a._gross !== b._gross) { b._modus(a._gross); neu = true; }
    if (a && b && a._tab !== b._tab) { b._tab = a._tab; b._zeichnen(); }
    if (k._board !== this._board) { this._board = k._board; neu = true; }
    if (k._sicht && k._sicht !== this._sicht) { this._sicht = k._sicht; this._sel = null; this._verlauf = [...(k._verlauf || [])]; neu = true; }
    // Offene Aufgabe mitnehmen
    if ((k._sel || null) !== (this._sel || null)) { this._sel = k._sel || null; neu = true; }
    // Ohne Übergang, zu sehen ist die Ansicht ja schon
    if (neu) { this._ohneBlende = true; try { this._zeichnen(); } finally { this._ohneBlende = false; } }
    // Laufende Mehrfachauswahl mitnehmen
    [[k, this], [a, b]].forEach(([von, zu]) => { if (von && zu && von._aw && !zu._aw) zu._awStart(von._aw.ids); });
  }
  _aktualisieren() {
    if (!fueOffline.verbunden()) { try { this._hass.connection.reconnect(true); } catch (e) { /* egal */ } return fuePause(1500).then(() => fueOffline.leeren()); }
    const p = [fueEingangAbrufen(this._hass)];
    if (this._ent) p.push(fueNeuAbo(this, '_unsub', () => this._abo()));
    if (this._gEnt) p.push(fueNeuAbo(this, '_gUnsub', () => this._gAbo()));
    return Promise.all(p).then(() => fuePause(3500));
  }
  disconnectedCallback() {
    if (this._rbWeg) { this._rbWeg(); this._rbWeg = null; }
    if (window.__fueNetzZiel === this._netzZiel) window.__fueNetzZiel = null;
    window.removeEventListener('fue-hinweis', this._hinwH);
    if (this._groesse) { window.removeEventListener('resize', this._groesse);  }
    if (this._sichtbar) document.removeEventListener('visibilitychange', this._sichtbar);
    clearTimeout(this._modusUhr); fueWach(false);
    if (this._unsub) { this._unsub.then((u) => u && u()).catch(() => {}); this._unsub = null; }
    if (this._gUnsub) { this._gUnsub.then((u) => u && u()).catch(() => {}); this._gUnsub = null; }
  }
  _offAn() {
    fueOffline.anmelden(this._hass);
    fueOffline.konfig({ aufgaben: this._ent, geteilt: this._gEnt || '', ich: this._person() || '', einkauf: this._config.einkauf });
    if (!this._offH) {
      this._offH = () => { if (this._ent) this._items = fueOffline.sicht(this._ent); if (this._gEnt) this._gItems = fueOffline.sicht(this._gEnt); this._bald(); this._dateienMalen(); };
      window.addEventListener('fue-offline', this._offH);
      ['fue-netz', 'online', 'offline'].forEach((t) => window.addEventListener(t, () => this._dateienMalen()));
    }
    let neu = false;
    if (this._ent && !(this._items && this._items.length)) { const c = fueOffline.sicht(this._ent); if (c.length) { this._items = c; neu = true; } }
    if (this._gEnt && !(this._gItems && this._gItems.length)) { const c = fueOffline.sicht(this._gEnt); if (c.length) { this._gItems = c; neu = true; } }
    if (neu) this._zeichnen();
  }
  _abo() {
    this._offAn(); const ent = this._ent;
    this._unsub = this._hass.connection.subscribeMessage((m) => { fueOffline.speichern(ent, (m && m.items) || []); this._items = fueOffline.sicht(ent); this._nachObenPruefen(); this._bald(); },
      { type: 'todo/item/subscribe', entity_id: ent });
  }
  _gAbo() {
    this._offAn(); const ent = this._gEnt;
    this._gUnsub = this._hass.connection.subscribeMessage((m) => { fueOffline.speichern(ent, (m && m.items) || []); this._gItems = fueOffline.sicht(ent); this._nachObenPruefen(); this._bald(); },
      { type: 'todo/item/subscribe', entity_id: ent });
  }
  _nachObenPruefen() {
    const z = this._nachOben; if (!z || !fueOffline.verbunden()) return;
    if (Date.now() - z.t > 20000) { this._nachOben = null; return; }
    const liste = z.ent === this._gEnt ? this._gItems : this._items;
    const it = (liste || []).find((i) => i.summary === z.n && !String(i.uid).startsWith('off-') && (i.description || '').includes(z.c));
    if (!it) return;
    this._nachOben = null;
    if (liste[0] && liste[0].uid === it.uid) return;
    this._hass.callWS({ type: 'todo/item/move', entity_id: z.ent, uid: it.uid }).catch(() => {});
  }
  /** Integration eingerichtet: Listen und Personen von ihr (ausdrücklich gesetzte Kartenoptionen haben Vorrang) */
  _appAnwenden(hass) {
    if (this._appId) return;
    const app = fueApp(hass); if (!app) return;
    this._appId = app.id; const l = app.a.lists || {};
    this._config = { ...this._config, einkauf: l.shopping || '', konfig: app.id, geteilt: l.shared || '', ...this._user };
  }
  _slug() { const p = this._person(); return p ? p.split('.')[1] : ''; }
  _bewohner() {
    const app = fueApp(this._hass);
    return app ? [...(app.a.persons || [])].sort() : [];
  }
  _farbe(p) {
    const fest = (this._config.farben || {})[p];
    if (fest) return fest;
    const f = ['#2e7d32', '#6a1b9a', '#bf360c', '#00695c', '#5d4037']; let h = 0;
    for (const c of p) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return f[h % f.length];
  }
  _avatar(p) {
    const st = this._hass.states[p]; const n = (st && st.attributes.friendly_name) || p.split('.')[1];
    const a = document.createElement('span'); a.className = 'av'; a.style.background = this._farbe(p); a.style.color = fueAufFarbe(a.style.background); a.textContent = n.slice(0, 1).toUpperCase(); a.title = n;
    return a;
  }
  // Kleines Menü hinter dem Avatar: Einstellungen nur für dieses Gerät (Browser), z. B. Bären-Animationen.
  _einstellungen() {
    const box = document.createElement('div'); box.className = 'einst'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Auf diesem Gerät');
    box.addEventListener('click', (ev) => ev.stopPropagation());
    const h = document.createElement('div'); h.className = 'eh'; h.textContent = 'Auf diesem Gerät';
    const z = document.createElement('label'); z.className = 'ez';
    const t = document.createElement('span'); t.textContent = 'Bären-Animationen';
    const sw = document.createElement('input'); sw.type = 'checkbox'; sw.setAttribute('role', 'switch'); sw.checked = !fueBaerAus();
    sw.addEventListener('change', () => { fueMerk('fue-baer-aus', sw.checked ? '0' : '1'); fueHaptik('light'); });
    z.append(t, sw); box.append(h, z);
    if (!this._einstZu) {
      this._einstZu = (ev) => { if (!this._einstOffen) return; if (ev.composedPath().some((x) => x.classList && (x.classList.contains('einst') || x.classList.contains('einstk')))) return; this._einstOffen = false; this._zeichnen(); };
      window.addEventListener('click', this._einstZu, true);
    }
    return box;
  }
  _minis(ps) { const m = document.createElement('span'); m.className = 'mini'; ps.forEach((p) => m.appendChild(this._avatar(p))); return m; }
  _entVon(uid) { return this._gEnt && this._gItems.some((i) => i.uid === uid) ? this._gEnt : this._ent; }
  _titel(k) { return k === 'Einkauf' ? this._ekName() : k.startsWith('g:') ? k.slice(2) : k.startsWith('grp:') ? k.slice(4) : k; }
  /** Eigene Person. Durchsucht alle Entitäten und wird beim Zeichnen je Aufgabe gebraucht, darum je Stand von hass gemerkt */
  _person() {
    if (this._personVon !== this._hass) { this._personVon = this._hass; this._personId = this._personSuchen(); }
    return this._personId;
  }
  _personSuchen() {
    const uid = this._hass.user && this._hass.user.id;
    const p = Object.values(this._hass.states).find((s) => s.entity_id.startsWith('person.') && s.attributes.user_id === uid);
    const app = fueApp(this._hass);
    return p && app && (app.a.persons || []).includes(p.entity_id) ? p.entity_id : null;
  }
  _rollZiel() {
    if (!this._io) return;
    const z = this._sicht === 'Einkauf' ? (this._ek && this._ek.shadowRoot && this._ek.shadowRoot.querySelector('#titel')) : this._el.haupt.querySelector(':scope > .kopf b');
    if (z === this._ioZiel) return;
    if (this._ioZiel) this._io.unobserve(this._ioZiel);
    this._ioZiel = z || null;
    if (z) this._io.observe(z); else this._el.card.classList.remove('gerollt');
  }
  _heute() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  _meta(it, geteilt) {
    const d = it.description || '';
    let m = {};
    if (d.startsWith('⚙')) { try { m = JSON.parse(d.slice(1).trim()); } catch (e) { m = {}; } }
    m = { l: '', tg: [], day: '', d: '', r: '', rn: 0, s: '', sub: [], no: '', nach: [], ...m };
    if (geteilt) { m.day = (m.dy || {})[this._slug()] || ''; m.mo = (m.mdo || {})[this._slug()] || null; }
    return m;
  }
  _kopie(m) { return { ...m, sub: [...(m.sub || []).map((s) => [...s])], tg: [...(m.tg || [])], nach: [...(m.nach || [])], dy: { ...(m.dy || {}) }, mdo: { ...(m.mdo || {}) } }; }
  _fuerEnt(m, ent) {
    const mm = this._kopie(m);
    if (ent === this._gEnt) { const sl = this._slug(); if (m.day) mm.dy[sl] = m.day; else delete mm.dy[sl]; delete mm.day; if (m.mo) mm.mdo[sl] = m.mo; else delete mm.mdo[sl]; delete mm.mo; } else { delete mm.dy; delete mm.mdo; }
    if (!mm.mo) delete mm.mo; if (mm.mdo && !Object.keys(mm.mdo).length) delete mm.mdo; if (!mm.nach || !mm.nach.length) delete mm.nach;
    delete mm.st; // seit Format 2 entfallen (docs/data-format.md)
    return mm;
  }
  _ekName() {
    const e = this._hass.states[this._config.einkauf]; const k = this._hass.states[this._config.konfig];
    const emo = fueKA(k).emoji;
    return `${emo ? emo + ' ' : ''}${(e && e.attributes.friendly_name) || 'Einkauf'}`;
  }
  _merker() { return this._items.find((i) => i.summary === '⚙ Listen'); }
  _listen() {
    const mk = this._merker(); let l = [];
    if (mk) { try { l = JSON.parse((mk.description || '[]')); } catch (e) { l = []; } }
    const aus = this._items.filter((i) => i.summary !== '⚙ Listen').map((i) => this._meta(i).l).filter(Boolean);
    l = [...new Set([...(l.length ? l : ['Aufgaben']), ...aus])];
    return l;
  }
  _gMerker() { return this._gItems.find((i) => i.summary === '⚙ Listen'); }
  _gAlle() {
    const mk = this._gMerker(); let l = [];
    if (mk) { try { l = JSON.parse(mk.description || '[]'); } catch (e) { l = []; } }
    return Array.isArray(l) ? l.filter((x) => x && x.n) : [];
  }
  _geteilt() { const p = this._person(); return p && this._gEnt ? this._gAlle().filter((l) => (l.p || []).includes(p)) : []; }
  _gListenSpeichern(l) {
    if (!this._gEnt) return Promise.resolve();
    const mk = this._gMerker();
    if (mk) return this._svc('todo', 'update_item', { entity_id: this._gEnt, item: mk.uid, description: JSON.stringify(l) });
    return this._svc('todo', 'add_item', { entity_id: this._gEnt, item: '⚙ Listen', description: JSON.stringify(l) })
      .then(() => setTimeout(() => { const m = this._gMerker(); if (m) this._svc('todo', 'update_item', { entity_id: this._gEnt, item: m.uid, status: 'completed' }); }, 800));
  }
  _sortSpeichern(keys) {
    const ls = this._listen();
    const eig = keys.filter((k) => !k.startsWith('g:')).flatMap((k) => (k.startsWith('grp:') ? ls.filter((x) => this._gruppe(x) === k.slice(4)) : [k]));
    const g = keys.filter((k) => k.startsWith('g:')).map((k) => k.slice(2));
    if (eig.length) this._listenSpeichern(eig);
    if (g.length) {
      const alle = this._gAlle(); const sicht = new Set(g); let i = 0;
      const neu = alle.map((l) => (sicht.has(l.n) ? alle.find((y) => y.n === g[i++]) : l));
      if (neu.some((l, j) => l !== alle[j])) this._gListenSpeichern(neu);
    }
  }
  _vorKonto(h) {
    const key = 'fue-listen-vorschlag';
    const zeigen = () => { this._vorOffen = true; this._vorWinken = true; this._zeichnen(); };
    const lokal = () => { if (fueMerk(key) !== h) { fueMerk(key, h); zeigen(); } };
    if (!fueOffline.verbunden()) { lokal(); return; }
    this._hass.callWS({ type: 'frontend/get_user_data', key }).then((r) => {
      if (r && r.value === h) return null;
      return this._hass.callWS({ type: 'frontend/set_user_data', key, value: h }).then(() => { fueMerk(key, h); zeigen(); });
    }).catch(lokal);
  }
  _vorschlaege(alle) {
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const h = this._heute(); const g = new Date(); g.setDate(g.getDate() - 1); const gestern = iso(g);
    const b = new Date(); b.setDate(b.getDate() + 2); const bald = iso(b);
    const offen = alle.filter((x) => x.it.status === 'needs_action' && x.m.day !== h && !(x.m.d && x.m.d <= h));
    const schon = new Set();
    const nimm = (f) => offen.filter((x) => !schon.has(x.it.uid) && !this._gesperrt(x) && f(x)).map((x) => { schon.add(x.it.uid); return x; });
    return [
      { t: 'Gestern nicht erledigt', i: 'mdi:history', e: nimm((x) => x.m.day && x.m.day < h && x.m.day >= gestern) },
      { t: 'Demnächst fällig', i: 'mdi:calendar-clock-outline', e: nimm((x) => x.m.d && x.m.d > h && x.m.d <= bald).sort((p, q) => (p.m.d > q.m.d ? 1 : -1)) },
      { t: 'Früher in Mein Tag', i: 'mdi:white-balance-sunny', e: nimm((x) => x.m.day && x.m.day < gestern).sort((p, q) => (p.m.day < q.m.day ? 1 : -1)).slice(0, 3) },
    ].filter((gr) => gr.e.length);
  }
  _vorschlagBox(gruppen, h) {
    const box = document.createElement('div'); box.className = 'vor';
    const kopf = document.createElement('div'); kopf.className = 'vkopf';
    const ti = document.createElement('b'); ti.innerHTML = '<ha-icon icon="mdi:lightbulb-on-outline"></ha-icon>Vorschläge für heute';
    const alleB = document.createElement('button'); alleB.className = 'vtext'; alleB.textContent = 'Alle übernehmen';
    const zu = document.createElement('button'); zu.className = 'vzu'; zu.setAttribute('aria-label', 'Vorschläge schließen'); zu.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>';
    zu.addEventListener('click', () => { this._vorOffen = false; this._zeichnen(); });
    const nehmen = (x) => this._speichern(x.it, { ...x.m, day: h });
    alleB.addEventListener('click', () => { fueHaptik('success'); gruppen.forEach((gr) => gr.e.forEach(nehmen)); this._vorOffen = false; });
    if (!gruppen.length) { alleB.style.display = 'none'; }
    kopf.append(ti, alleB, zu); box.appendChild(kopf);
    if (!gruppen.length) { const l = document.createElement('div'); l.className = 'vleer'; l.textContent = 'Keine Vorschläge, alles Wichtige ist schon in Mein Tag.'; box.appendChild(l); }
    gruppen.forEach((gr) => {
      const gh = document.createElement('div'); gh.className = 'vgr'; gh.innerHTML = `<ha-icon icon="${gr.i}"></ha-icon>`; gh.appendChild(document.createTextNode(gr.t)); box.appendChild(gh);
      gr.e.forEach((x) => {
        const z = document.createElement('div'); z.className = 'vz';
        const tx = document.createElement('div'); tx.className = 'vtx';
        const n = document.createElement('span'); n.textContent = x.it.summary;
        const sub = document.createElement('small');
        sub.textContent = [x.m.d ? `fällig ${this._datum(x.m.d)}` : '', this._titel(x.k)].filter(Boolean).join(' · ');
        tx.append(n, sub);
        const plus = document.createElement('button'); plus.className = 'vplus'; plus.setAttribute('aria-label', 'Zu Mein Tag hinzufügen'); plus.innerHTML = '<ha-icon icon="mdi:plus"></ha-icon>';
        plus.addEventListener('click', () => { fueHaptik('light'); z.classList.add('weg'); nehmen(x); });
        z.append(tx, plus); box.appendChild(z);
      });
    });
    return box;
  }
  /** Alle sichtbaren Aufgaben. Während eines Zeichnens (dutzende Aufrufe, schon für die Zahlen in der Seitenleiste) nur
   *  einmal gelesen, darum die Einträge nie ändern, sondern mit _kopie arbeiten */
  _aufgaben() {
    if (!this._gelesen) return this._aufgabenLesen();
    return this._gelesen.a || (this._gelesen.a = this._aufgabenLesen());
  }
  _aufgabenLesen() {
    const l0 = this._listen()[0];
    const a = this._items.filter((i) => i.summary !== '⚙ Listen').map((it) => { const m = this._meta(it, false); return { it, m, e: this._ent, k: m.l || l0 }; });
    const sicht = new Set(this._geteilt().map((l) => l.n));
    const g = this._gItems.filter((i) => i.summary !== '⚙ Listen').map((it) => { const m = this._meta(it, true); return { it, m, e: this._gEnt, k: 'g:' + m.l }; })
      .filter((x) => sicht.has(x.m.l));
    return [...a, ...g];
  }
  _ref(x) { return `${x.e}|${x.it.uid}`; }
  _findRef(r) {
    const i = r.indexOf('|'); const ent = r.slice(0, i); const uid = r.slice(i + 1);
    if (ent === this._ent || ent === this._gEnt) {
      const it = (ent === this._ent ? this._items : this._gItems).find((y) => y.uid === uid);
      return it ? { it, name: it.summary, offen: it.status === 'needs_action' } : null;
    }
    this._fremd = this._fremd || {}; const c = this._fremd[ent];
    if (!c || (!c.laedt && Date.now() - c.t > 60000)) this._fremdLaden(ent);
    if (!c || !c.items) return { unbekannt: true };
    const it = c.items.find((y) => y.uid === uid);
    return it ? { it, name: null, fremd: true, offen: it.status === 'needs_action' } : null;
  }
  _fremdLaden(ent) {
    const c = this._fremd[ent];
    this._fremd[ent] = { ...(c || {}), laedt: true, t: Date.now() };
    this._hass.callWS({ type: 'todo/item/list', entity_id: ent })
      .then((r) => { this._fremd[ent] = { t: Date.now(), items: (r && r.items) || [] }; this._zeichnen(); })
      .catch(() => { this._fremd[ent] = { t: Date.now(), items: null }; });
  }
  _sperre(x) {
    const out = { offen: [], unbekannt: 0 };
    (x.m.nach || []).forEach((r) => { const f = this._findRef(r); if (!f) return; if (f.unbekannt || (f.fremd && f.offen)) out.unbekannt++; else if (f.offen) out.offen.push(f); });
    return out;
  }
  _gesperrt(x) { if (x.it.status !== 'needs_action') return false; const s = this._sperre(x); return s.offen.length + s.unbekannt > 0; }
  _warten(x) { const r = this._ref(x); return this._aufgaben().filter((y) => y.it.status === 'needs_action' && (y.m.nach || []).includes(r)); }
  _svc(d, s, data, x) { return fueOffline.svc(this._hass, d, s, data, x); }
  _speichern(it, m, extra = {}) {
    const ent = this._entVon(it.uid);
    this._laeuft++;
    return this._svc('todo', 'update_item', { entity_id: ent, item: it.uid, description: '⚙ ' + JSON.stringify(this._fuerEnt(m, ent)), ...extra })
      .finally(() => { this._laeuft = Math.max(0, this._laeuft - 1); if (!this._laeuft) this._bald(); });
  }
  _umziehen(x, m, ziel) {
    if (ziel === '@einkauf') {
      const t = x.it.summary.replace(/\s+(ein)?kaufen$|\s+besorgen$/i, '').trim() || x.it.summary;
      this._sel = null;
      return this._svc('todo', 'add_item', { entity_id: this._config.einkauf, item: t })
        .then(() => this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid }));
    }
    const ent = ziel.startsWith('g:') ? this._gEnt : this._ent;
    const nm = this._kopie(m); nm.l = ziel.startsWith('g:') ? ziel.slice(2) : ziel;
    if (ent === x.e) return this._speichern(x.it, nm);
    nm.rn = 0; if (nm.r) nm.rp = this._person();
    this._sel = null;
    const neu = { item: x.it.summary, description: '⚙ ' + JSON.stringify(this._fuerEnt(nm, ent)) };
    if (x.it.status === 'completed') return fueOffline.umzugErledigt(this._hass, x.e, x.it.uid, ent, neu);
    return this._svc('todo', 'add_item', { entity_id: ent, ...neu })
      .then(() => this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid }));
  }
  _listenSpeichern(l) {
    const mk = this._merker();
    if (mk) return this._svc('todo', 'update_item', { entity_id: this._ent, item: mk.uid, description: JSON.stringify(l) });
    return this._svc('todo', 'add_item', { entity_id: this._ent, item: '⚙ Listen', description: JSON.stringify(l) })
      .then(() => setTimeout(() => { const m = this._merker(); if (m) this._svc('todo', 'update_item', { entity_id: this._ent, item: m.uid, status: 'completed' }); }, 800));
  }
  _parse(text) {
    if (!fueDe()) return this._parseEn(text);
    let t = ` ${text} `; const m = { tg: [], d: '', r: '' };
    const heute = new Date(); heute.setHours(0, 0, 0, 0);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    let tag = null;
    const rel = { 'heute': 0, 'morgen': 1, 'übermorgen': 2 };
    t = t.replace(/\s(heute|morgen|übermorgen)(?=\s)/i, (_, w) => { tag = new Date(heute); tag.setDate(tag.getDate() + rel[w.toLowerCase()]); return ' '; });
    const wt = ['sonntag', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag'];
    t = t.replace(/\s(?:am\s+)?(sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag)(?=\s)/i, (_, w) => {
      tag = new Date(heute); const z = wt.indexOf(w.toLowerCase()); let diff = (z - tag.getDay() + 7) % 7; if (diff === 0) diff = 7; tag.setDate(tag.getDate() + diff); return ' ';
    });
    t = t.replace(/\s(?:am\s+)?(\d{1,2})\.(\d{1,2})\.(\d{2,4})?(?=\s)/, (_, d, mo, j) => {
      tag = new Date(j ? (j.length === 2 ? 2000 + +j : +j) : heute.getFullYear(), +mo - 1, +d); if (!j && tag < heute) tag.setFullYear(tag.getFullYear() + 1); return ' ';
    });
    let zeit = null;
    t = t.replace(/\s(?:um\s+)?(\d{1,2})(?::(\d{2}))?\s*uhr(?=\s)/i, (_, h, mi) => { zeit = [+h, +(mi || 0)]; return ' '; });
    if (!zeit) t = t.replace(/\sum\s+(\d{1,2}):(\d{2})(?=\s)/i, (_, h, mi) => { zeit = [+h, +mi]; return ' '; });
    if (zeit) {
      const r = new Date(tag || heute); r.setHours(zeit[0], zeit[1], 0, 0);
      if (!tag && r < new Date()) r.setDate(r.getDate() + 1);
      tag = new Date(r); tag.setHours(0, 0, 0, 0);
      m.r = `${iso(r)}T${String(zeit[0]).padStart(2, '0')}:${String(zeit[1]).padStart(2, '0')}:00`;
    }
    if (tag) m.d = iso(tag);
    m.n = t.replace(/\s+/g, ' ').trim();
    return m;
  }
  /** Englisch: today/tomorrow, (on) monday, 12/24, (at) 9am / 9:30 pm / at 14:00 */
  _parseEn(text) {
    let t = ` ${text} `; const m = { tg: [], d: '', r: '' };
    const heute = new Date(); heute.setHours(0, 0, 0, 0);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    let tag = null;
    t = t.replace(/\s(today|tomorrow)(?=\s)/i, (_, w) => { tag = new Date(heute); tag.setDate(tag.getDate() + (w.toLowerCase() === 'tomorrow' ? 1 : 0)); return ' '; });
    const wt = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    t = t.replace(/\s(?:on\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)(?=\s)/i, (_, w) => {
      tag = new Date(heute); const z = wt.indexOf(w.toLowerCase()); let diff = (z - tag.getDay() + 7) % 7; if (diff === 0) diff = 7; tag.setDate(tag.getDate() + diff); return ' ';
    });
    t = t.replace(/\s(?:on\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=\s)/, (_, mo, d, j) => {
      tag = new Date(j ? (j.length === 2 ? 2000 + +j : +j) : heute.getFullYear(), +mo - 1, +d); if (!j && tag < heute) tag.setFullYear(tag.getFullYear() + 1); return ' ';
    });
    let zeit = null;
    t = t.replace(/\s(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)(?=\s)/i, (_, h, mi, ap) => { zeit = [(+h % 12) + (ap.toLowerCase() === 'pm' ? 12 : 0), +(mi || 0)]; return ' '; });
    if (!zeit) t = t.replace(/\sat\s+(\d{1,2}):(\d{2})(?=\s)/i, (_, h, mi) => { zeit = [+h, +mi]; return ' '; });
    if (zeit) {
      const r = new Date(tag || heute); r.setHours(zeit[0], zeit[1], 0, 0);
      if (!tag && r < new Date()) r.setDate(r.getDate() + 1);
      tag = new Date(r); tag.setHours(0, 0, 0, 0);
      m.r = `${iso(r)}T${String(zeit[0]).padStart(2, '0')}:${String(zeit[1]).padStart(2, '0')}:00`;
    }
    if (tag) m.d = iso(tag);
    m.n = t.replace(/\s+/g, ' ').trim();
    return m;
  }
  _hinzu(inp) {
    if (this._tippBaer) { this._tippBaer.ende(); this._tippBaer = null; }
    this._tippGeprueft = false;
    const t = inp.value.trim(); if (!t || !this._ent) return;
    if (this._addZiel() === 'Einkauf') {
      this._svc('todo', 'add_item', { entity_id: this._config.einkauf, item: t });
      inp.value = ''; return;
    }
    const p = this._parse(t); if (!p.n) return;
    const k = this._addZiel() ;
    const ent = k.startsWith('g:') ? this._gEnt : this._ent;
    const m = { l: k.startsWith('g:') ? k.slice(2) : k, tg: p.tg, day: this._sicht === 'Mein Tag' ? this._heute() : '', d: p.d || this._addFaellig || '', r: p.r, rn: 0, s: 'Offen', sub: [], no: '', c: new Date().toISOString(), cp: fueIch(this._hass) };
    this._addFaellig = ''; if (this._addOptZeichnen) this._addOptZeichnen();
    if (p.r) m.rp = this._person();
    this._nachOben = { ent, n: p.n, c: m.c, t: Date.now() };
    this._frisch = { n: p.n, c: m.c, t: Date.now() };
    if (!fueRuhig()) {
      const f = fueFlugStart(inp, p.n, fueZaehl('fue-baer-hinzu') ? 1 + Math.floor(Math.random() * 21) : 0); f.n = p.n; f.c = m.c; this._flug = f;
      setTimeout(() => { if (this._flug === f && f.phase === 'warten') { this._flug = null; fueFlugVerpuffen(this.shadowRoot, f); } }, 2500);
    }
    this._svc('todo', 'add_item', { entity_id: ent, item: p.n, description: '⚙ ' + JSON.stringify(this._fuerEnt(m, ent)) }, { oben: true });
    inp.value = '';
  }
  _addZiel() {
    const listen = this._listen(); const g = this._geteilt().map((l) => 'g:' + l.n);
    const gs = this._sicht.startsWith('grp:') ? listen.find((l) => this._gruppe(l) === this._sicht.slice(4)) : null;
    const std = gs || (this._sicht === 'Mein Tag' || this._sicht === 'Einkauf' || this._sicht === 'Statistik' ? listen[0] : this._sicht);
    const w = this._addListe && this._addListe.sicht === this._sicht ? this._addListe.k : std;
    return [...listen, ...g, 'Einkauf'].includes(w) ? w : listen[0];
  }
  _datum(s) {
    if (!s) return '';
    const d = new Date(s.length === 10 ? s + 'T00:00:00' : s); const h = new Date(); h.setHours(0, 0, 0, 0);
    const tage = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - h) / 86400000);
    const tag = tage === 0 ? 'Heute' : tage === 1 ? 'Morgen' : tage === -1 ? 'Gestern' : d.toLocaleDateString(fueLoc(), { weekday: 'short', day: 'numeric', month: 'numeric' });
    return s.length > 10 ? `${tag} ${d.toLocaleTimeString(fueLoc(), { hour: '2-digit', minute: '2-digit' })}` : tag;
  }
  _ordner(g, kinder, offen, eintrag) {
    const w = document.createElement('div'); w.className = 'ogr sort' + (offen ? '' : ' zu'); w.dataset.key = 'grp:' + g; w.dataset.g = g;
    const k = document.createElement('div'); k.className = 'li ordner';
    const ic = document.createElement('ha-icon'); ic.setAttribute('icon', offen ? 'mdi:folder-open-outline' : 'mdi:folder-outline');
    const s = document.createElement('span'); s.textContent = fueEmoji(g).rest || g;
    const z = document.createElement('i'); const n = kinder.reduce((a, x) => a + this._zaehl(x), 0); z.textContent = n || '';
    const mk = document.createElement('button'); mk.className = 'omk' + (this._oMenue === g ? ' an' : ''); mk.title = 'Gruppe bearbeiten'; mk.setAttribute('aria-label', 'Gruppe bearbeiten'); mk.innerHTML = '<ha-icon icon="mdi:dots-horizontal"></ha-icon>';
    const pf = document.createElement('ha-icon'); pf.className = 'pf'; pf.setAttribute('icon', 'mdi:chevron-down');
    k.append(ic, s, z, mk, pf);
    const kids = document.createElement('div'); kids.className = 'okids';
    kinder.forEach((x) => {
      const e = eintrag(x, 'mdi:format-list-bulleted', this._zaehl(x)); e.classList.add('sort'); e.dataset.key = x;
      const em = fueEmoji(this._kurz(x)); let i2;
      if (em.e) i2 = fueEmoEl(em.e); else { i2 = document.createElement('ha-icon'); i2.setAttribute('icon', 'mdi:format-list-bulleted'); }
      e.replaceChild(i2, e.firstChild); e.children[1].textContent = em.e ? em.rest : this._kurz(x);
      kids.appendChild(e);
    });
    if (offen) kids.style.maxHeight = 'none';
    const menue = (ev) => { ev.preventDefault(); ev.stopPropagation(); if (this._zieht) return; this._oMenue = this._oMenue === g ? null : g; this._zeichnen(); };
    mk.addEventListener('click', menue);
    k.addEventListener('contextmenu', menue);
    k.addEventListener('click', () => {
      if (this._gezogenBis > Date.now()) return;
      let zu = []; try { zu = JSON.parse(fueMerk('fue-listen-zu') || '[]'); } catch (e2) { zu = []; }
      const jetztZu = !w.classList.contains('zu');
      fueMerk('fue-listen-zu', JSON.stringify(jetztZu ? [...zu.filter((x) => x !== g), g] : zu.filter((x) => x !== g)));
      ic.setAttribute('icon', jetztZu ? 'mdi:folder-outline' : 'mdi:folder-open-outline');
      const hoch = kids.scrollHeight;
      if (jetztZu) { kids.style.maxHeight = hoch + 'px'; void kids.offsetHeight; w.classList.add('zu'); kids.style.maxHeight = '0px'; }
      else { kids.style.maxHeight = '0px'; void kids.offsetHeight; w.classList.remove('zu'); kids.style.maxHeight = hoch + 'px'; setTimeout(() => { if (!w.classList.contains('zu')) kids.style.maxHeight = 'none'; }, 260); }
      fueHaptik('light');
    });
    w.append(k);
    if (this._oMenue === g) w.appendChild(this._ordnerMenue(g, kinder));
    w.append(kids);
    return w;
  }
  _ordnerMenue(g, kinder) {
    const m = document.createElement('div'); m.className = 'omen';
    const knopf = (icon, text, f, rot) => { const b = document.createElement('button'); if (rot) b.className = 'rot'; b.innerHTML = `<ha-icon icon="${icon}"></ha-icon><span></span>`; b.querySelector('span').textContent = text; b.addEventListener('click', (ev) => { ev.stopPropagation(); f(b); }); return b; };
    const listen = this._listen();
    const zu = () => { this._oMenue = null; this._zeichnen(); };
    const um = knopf('mdi:pencil-outline', 'Umbenennen', () => { this._oMenue = null; this._grpDialog({ art: 'um', g }); });
    const auf = knopf('mdi:folder-remove-outline', 'Gruppe auflösen', () => {
      const map = {}; const belegt = new Set(listen.filter((l) => !kinder.includes(l)));
      kinder.forEach((x) => { let v = this._kurz(x); if (belegt.has(v)) v = `${v} (${g})`; belegt.add(v); map[x] = v; });
      this._oMenue = null; this._listenAendern(listen.map((l) => map[l] || l), map);
    });
    const weg = knopf('mdi:trash-can-outline', 'Gruppe löschen', (b) => {
      const alle = this._aufgaben().filter((x) => kinder.includes(x.k));
      const offen = alle.filter((x) => x.it.status === 'needs_action').length;
      const sp = b.querySelector('span');
      if (offen) { sp.textContent = `Noch ${offen} offen, erst erledigen oder verschieben`; return; }
      if (b.dataset.sicher !== '1') {
        // wie überall: rote Rückfrage, nach 3 s wieder zu
        b.dataset.sicher = '1'; b.classList.add('sicher'); fueHaptik('warning');
        clearTimeout(b._t); b._t = setTimeout(() => { b.dataset.sicher = ''; b.classList.remove('sicher'); sp.textContent = 'Gruppe löschen'; }, 3000);
        sp.textContent = `Sicher? Löscht ${kinder.length} Liste${kinder.length === 1 ? '' : 'n'}${alle.length ? ` und ${alle.length} erledigte Aufgabe${alle.length === 1 ? '' : 'n'}` : ''}`; return; }
      clearTimeout(b._t); this._oMenue = null;
      if (kinder.includes(this._sicht)) this._sicht = 'Mein Tag';
      this._listenSpeichern(listen.filter((l) => !kinder.includes(l)));
      alle.forEach((x) => this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid }));
      this._zeichnen();
    }, true);
    m.append(um, auf, weg);
    setTimeout(() => {
      const raus = (ev) => { if (ev.composedPath().includes(m) || ev.composedPath().some((el) => el.classList && el.classList.contains('omk'))) return; document.removeEventListener('pointerdown', raus, true); if (this._oMenue === g) zu(); };
      document.addEventListener('pointerdown', raus, true);
    }, 0);
    return m;
  }
  _ordnerUnter(pt, el) {
    const os = [...this._el.nav.querySelectorAll(':scope > .ogr')].filter((o) => o !== el && !o.contains(el));
    const eig = el.closest('.ogr');
    return [...os, ...(eig && eig !== el ? [eig] : [])].find((o) => { const r = o.querySelector(':scope > .ordner').getBoundingClientRect(); const ty = parseFloat((/translateY\((-?[\d.]+)px/.exec(o.style.transform || '') || [])[1] || 0); return pt.clientY >= r.top - ty && pt.clientY <= r.bottom - ty && pt.clientX >= r.left - 20 && pt.clientX <= r.right + 20; }) || null;
  }
  _listenAendern(liste, map) {
    this._listenSpeichern([...new Set(liste)]);
    this._aufgaben().filter((x) => !x.k.startsWith('g:') && map[x.k]).forEach((x) => this._speichern(x.it, { ...x.m, l: map[x.k] }));
    if (map[this._sicht]) this._sichtHalten(map[this._sicht]);
    this._zeichnen();
  }
  // Eine eben angelegte oder umbenannte Liste ist erst nach der Antwort von HA in der Listenliste; bis dahin (höchstens
  // 8 s) bleibt die Ansicht trotzdem auf ihr, statt auf „Mein Tag“ zurückzufallen.
  _sichtHalten(s) { this._sicht = s; this._halten = { s, bis: Date.now() + 8000 }; setTimeout(() => this._zeichnen(), 8100); }
  _listeVerschieben(l, g, kurz) {
    const listen = this._listen(); if (!listen.includes(l)) return;
    const k = kurz || this._kurz(l);
    let neu = g ? `${g} / ${k}` : k;
    if (neu === l) return;
    if (listen.includes(neu)) neu = g ? `${neu} (${this._gruppe(l) || 'neu'})` : `${neu} (${this._gruppe(l)})`;
    const alt = listen.indexOf(l); const rest = listen.filter((x) => x !== l);
    const letzte = rest.map((x) => this._gruppe(x)).lastIndexOf(g || this._gruppe(l));
    const pos = g ? (letzte < 0 ? alt : letzte + 1) : Math.max(alt, letzte + 1);
    rest.splice(pos, 0, neu);
    if (g) { let zl = []; try { zl = JSON.parse(fueMerk('fue-listen-zu') || '[]'); } catch (e2) { zl = []; } if (zl.includes(g)) fueMerk('fue-listen-zu', JSON.stringify(zl.filter((x) => x !== g))); }
    this._listenAendern(rest, { [l]: neu });
  }
  _gruppeSort(g, keys) {
    const ls = this._listen(); let drin = false;
    const neu = ls.flatMap((x) => { if (this._gruppe(x) !== g) return [x]; if (drin) return []; drin = true; return keys; });
    this._listenSpeichern(neu);
  }
  _neueGruppe() { this._grpDialog({ art: 'neu' }); }
  _grpDialog(d) {
    this._grpDlg = d; this._grpEl = null; this._sel = null; if (this._sicht === 'Einkauf') this._sicht = 'Mein Tag'; this._neuOffen = false; this._listMenue = false;
    if (this._el.card) this._el.card.classList.remove('menu');
    this._zeichnen();
  }
  _grpDialogEl(listen) {
    const d = this._grpDlg;
    if (this._grpEl && this._grpEl._d === d) return this._grpEl;
    const zu = () => { this._grpDlg = null; this._grpEl = null; this._zeichnen(); };
    const sauber = (v) => v.trim().replace(/ \/ /g, ' ');
    const gruppen = [...new Set(listen.map((l) => this._gruppe(l)).filter(Boolean))];
    const box = document.createElement('div'); box.className = 'nl'; box._d = d;
    const kopf = document.createElement('div'); kopf.className = 'kopf';
    const b = document.createElement('b'); b.textContent = d.art === 'um' ? 'Gruppe umbenennen' : 'Neue Gruppe';
    const x = document.createElement('button'); x.className = 'knopf nlzu'; x.setAttribute('aria-label', 'Abbrechen'); x.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>'; x.addEventListener('click', zu);
    kopf.append(b, x); box.appendChild(kopf);
    const feld = (ph, wert) => {
      const r = document.createElement('div'); r.className = 'add nlf';
      const i = fueGross(document.createElement('input')); i.placeholder = ph; i.value = wert || '';
      const ew = fueEmojiWahl(i, () => pruef());
      r.append(ew.knopf, i); box.append(r, ew.raster);
      i.addEventListener('input', () => pruef()); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok.click(); if (e.key === 'Escape') zu(); });
      return i;
    };
    const ig = feld('Name der Gruppe', d.art === 'um' ? d.g : '');
    const il = d.art === 'neu' ? feld('Name der ersten Liste', '') : null;
    const hin = document.createElement('div'); hin.className = 'nlh';
    const ab = document.createElement('button'); ab.className = 'nlb'; ab.textContent = 'Abbrechen'; ab.addEventListener('click', zu);
    const ok = document.createElement('button'); ok.className = 'nlb an'; ok.textContent = d.art === 'um' ? 'Speichern' : 'Anlegen';
    const grundText = d.art === 'um' ? 'Alle Listen der Gruppe ziehen mit um.' : d.art === 'liste' ? `„${this._kurz(d.l)}“ kommt in die neue Gruppe.` : 'Eine Gruppe braucht mindestens eine Liste, die legst du gleich mit an.';
    const pruef = () => {
      const g = sauber(ig.value); const l = il ? sauber(il.value) : 'x';
      let f = '';
      if (g && g !== d.g && gruppen.includes(g)) f = `Die Gruppe „${g}“ gibt es schon.`;
      else if (g && (g === 'Mein Tag' || g === 'Einkauf' || g === 'Statistik')) f = 'Dieser Name ist reserviert.';
      hin.textContent = f || grundText; hin.style.color = f ? 'var(--error-color,#db4437)' : '';
      ok.disabled = !!f || !g || !l || (d.art === 'um' && g === d.g);
    };
    ok.addEventListener('click', () => {
      if (ok.disabled) return;
      const g = sauber(ig.value);
      this._grpDlg = null; this._grpEl = null;
      let zl = []; try { zl = JSON.parse(fueMerk('fue-listen-zu') || '[]'); } catch (e2) { zl = []; }
      fueMerk('fue-listen-zu', JSON.stringify(zl.filter((y) => y !== g && y !== d.g)));
      if (d.art === 'um') {
        const map = {}; listen.filter((l) => this._gruppe(l) === d.g).forEach((l) => { map[l] = `${g} / ${this._kurz(l)}`; });
        this._listenAendern(listen.map((l) => map[l] || l), map); return;
      }
      if (d.art === 'liste') { this._listeVerschieben(d.l, g); return; }
      const n = `${g} / ${sauber(il.value)}`;
      this._listenSpeichern([...listen, n]); this._sichtHalten(n); this._zeichnen();
    });
    const knoepfe = document.createElement('div'); knoepfe.className = 'nlk'; knoepfe.append(ab, ok);
    box.append(hin, knoepfe);
    pruef(); setTimeout(() => { ig.focus(); if (d.art === 'um') ig.select(); }, 0);
    this._grpEl = box;
    return box;
  }
  _gruppe(l) { const i = (l || '').indexOf(' / '); return i > 0 ? l.slice(0, i) : null; }
  _kurz(l) { const i = (l || '').indexOf(' / '); return i > 0 ? l.slice(i + 3) : l; }
  _inSicht(x, sicht, h) {
    if (sicht === 'Mein Tag') {
      if (x.m.day === h) return true;
      if (!(x.m.d && x.m.d <= h)) return false;
      if (x.it.status === 'needs_action') return true;
      const t = new Date(x.m.xt || x.it.completed || 0);
      return !isNaN(t) && t.getTime() > 0 && `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}` === h;
    }
    if (sicht.startsWith('grp:')) return !x.k.startsWith('g:') && this._gruppe(x.k) === sicht.slice(4);
    return x.k === sicht;
  }
  _zaehl(l) {
    const h = this._heute();
    return this._aufgaben().filter((x) => x.it.status === 'needs_action' && (l === 'Mein Tag' ? (x.m.day === h || (x.m.d && x.m.d <= h)) : l.startsWith('grp:') ? this._inSicht(x, l, h) : x.k === l)).length;
  }
  // Neuzeichnen aus Abo, Speichern und Netz im nächsten Bild bündeln: kommen Antwort und Abo-Update kurz nacheinander,
  // wird die Liste einmal statt zwei- bis dreimal neu gebaut (jeder Neubau kostet auf dem Handy spürbar Zeit)
  _bald() { if (!this._baldR) this._baldR = requestAnimationFrame(() => { this._baldR = 0; this._zeichnen(); }); }
  _zeichnen() {
    const vorher = this._gelesen; this._gelesen = {};
    try { this._neuZeichnen(); } finally { this._gelesen = vorher; }
  }
  _neuZeichnen() {
    if (this._baldR) { cancelAnimationFrame(this._baldR); this._baldR = 0; }
    if (!this._hass || !this._el) return;
    fueZiehen(this, () => this._aktualisieren());
    if (this._zieht) { this._nachZiehen = true; return; }
    // Auswahl endet mit der Ansicht, in der sie begonnen hat
    if (this._aw && (this._aw.sicht !== this._sicht || this._sel || this._neuOffen || this._suchAn || this._grpDlg || this._brett())) this._awWeg();
    if (this._ek && this._ek._aw && (this._sicht !== 'Einkauf' || this._neuOffen)) this._ek._awWeg();
    this._awDa = [];
    this._gleitVor = fueGleitMessen(this._el.haupt, ':scope > .wr, :scope > .zw, :scope > .leer',
      (el) => el.dataset.uid || (el.classList.contains('zw') ? 'zw' : el.classList.contains('leer') ? 'leer' : null));
    const eig = !!this._ent;
    const listen = eig ? this._listen() : [];
    const gl = eig ? this._geteilt() : [];
    if (!eig && !this._person()) this._sicht = 'Einkauf';
    else if (this._items.length && this._sicht && !['Mein Tag', 'Einkauf', 'Statistik', ...listen].includes(this._sicht) && !this._sicht.startsWith('g:')
      && !(this._halten && this._halten.s === this._sicht && this._halten.bis > Date.now())) this._sicht = 'Mein Tag';
    if (eig && this._sicht) fueMerk('fue-listen-sicht', this._sicht);
    // Andere Liste (oder „Neue Liste“) gewählt, egal wie (Leiste, Menü, Chips, Seitenleiste, Zurück, Suchtreffer):
    // Position der alten Liste merken (nur bis zum Neuladen), die neue steht dort, wo man sie verlassen hat, beim
    // ersten Besuch oben. Hier steht noch die alte Liste; gerollt wird nach dem Neuzeichnen.
    { const blatt = this._neuOffen ? '+' : this._sicht;
      if (this._blattAlt !== undefined && blatt !== this._blattAlt) {
        this._blendeEin();
        const roller = fueRoller(this); if (!this._rollPos) this._rollPos = new Map();
        this._rollPos.set(this._blattAlt, roller.map((n) => [n, n.scrollTop]));
        const pos = blatt === '+' ? null : this._rollPos.get(blatt);
        requestAnimationFrame(() => {
          if (!pos) { fueAnfangZeigen(this, roller); return; }
          pos.forEach(([n, t]) => { if (n.isConnected && n.scrollTop !== t) n.scrollTop = t; });
        });
      }
      this._blattAlt = blatt; }
    if (this._verlauf) {
      if (this._zurueck) this._zurueck = false;
      else if (this._letzteSicht && this._sicht !== this._letzteSicht) { this._verlauf.push(this._letzteSicht); if (this._verlauf.length > 30) this._verlauf.shift(); }
      this._letzteSicht = this._sicht;
      setTimeout(() => this._wache(), 0);
    }
    const gk = gl.map((l) => 'g:' + l.n);
    const p = this._person();
    const fok = this.shadowRoot.activeElement;
    const altDet = this.shadowRoot.querySelector('.det:not(.w)');
    // Offenes Detailblatt bleibt stehen, solange dieselbe Aufgabe gewählt ist – auch ohne Fokus darin.
    // Sonst baute jedes Speichern (Schritt abhaken/löschen) das Blatt neu, und es fuhr mit Animation
    // wieder hoch. Inhalte frischt _update() auf.
    this._keepDet = altDet && altDet._uid === this._sel && this._sicht !== 'Einkauf' ? altDet : null;
    this._keep = this._keepDet && fok && this._keepDet.contains(fok) ? this._keepDet : null;
    if (!this._keep && this._addBox && fok && this._addBox.contains(fok) && this._sicht !== 'Einkauf') this._keep = this._addBox;
    if (!this._keep && this._keepDet && this._keepDet.parentNode === this._el.haupt) this._keep = this._keepDet;
    this._detDa = false;
    const ps = p && this._hass.states[p];
    const name = (ps && ps.attributes.friendly_name) || '';
    const ek = this._hass.states[this._config.einkauf];
    const nav = [];
    if (eig) {
      // Tablet (721 bis 1000 px): Navigation als schmale Schiene, dieser Knopf klappt sie aus
      const rk = document.createElement('button'); rk.className = 'rk'; rk.title = 'Navigation'; rk.setAttribute('aria-label', 'Navigation');
      rk.appendChild(fueSym(this._el.w.classList.contains('breit') ? 'mdi:menu-open' : 'mdi:menu'));
      rk.addEventListener('click', (ev) => { ev.stopPropagation(); this._el.w.classList.toggle('breit'); this._railSymbol(); });
      nav.push(rk);
      const me = document.createElement('div'); me.className = 'me';
      const mt = document.createElement('span'); mt.className = 'met'; mt.textContent = `${name} · nur für dich`;
      const nz = document.createElement('span'); nz.className = 'netz'; nz.setAttribute('role', 'status'); nz.hidden = true;
      const av = this._avatar(p); av.classList.add('einstk'); av.setAttribute('role', 'button'); av.tabIndex = 0; av.title = 'Einstellungen für dieses Gerät';
      av.addEventListener('click', (ev) => { ev.stopPropagation(); this._einstOffen = !this._einstOffen; this._zeichnen(); });
      // Statistik: runder Knopf rechts neben dem Profil (Milans Wunsch 20.12.2026)
      const sk = document.createElement('button'); sk.className = 'knopf stk' + (this._sicht === 'Statistik' && !this._neuOffen ? ' an' : '');
      sk.title = 'Statistik'; sk.setAttribute('aria-label', 'Statistik'); sk.appendChild(fueSym('mdi:chart-box-outline', 22));
      sk.addEventListener('click', (ev) => { ev.stopPropagation(); if (this._gezogenBis > Date.now()) return; this._grpDlg = null; this._sicht = 'Statistik'; this._sel = null; this._neuOffen = false; this._einstOffen = false; this._zeichnen(); if (this._menuZu) this._menuZu(); });
      me.append(av, mt, nz, sk);
      if (this._einstOffen) me.appendChild(this._einstellungen());
      nav.push(me); this._netzMalen(me);
    }
    const eintrag = (sicht, icon, zahl, mit) => {
      const e = document.createElement('div'); e.className = 'li' + (sicht === this._sicht && !this._neuOffen ? ' an' : '');
      const em = fueEmoji(this._titel(sicht));
      let i;
      if (em.e) { i = fueEmoEl(em.e); } else { i = document.createElement('ha-icon'); i.setAttribute('icon', icon); }
      const s = document.createElement('span'); s.textContent = em.e ? em.rest : this._titel(sicht);
      const z = document.createElement('i'); z.textContent = zahl || '';
      e.append(i, s); if (mit) e.appendChild(this._minis(mit)); e.appendChild(z); e.addEventListener('click', () => { if (this._gezogenBis > Date.now()) return; this._grpDlg = null; this._sicht = sicht; this._sel = null; this._neuOffen = false; this._zeichnen(); });
      return e;
    };
    if (eig) nav.push(eintrag('Mein Tag', 'mdi:white-balance-sunny', this._zaehl('Mein Tag')));
    nav.push(eintrag('Einkauf', 'mdi:cart-outline', ek ? ek.state : ''));
    if (eig) {
      const tr = document.createElement('div'); tr.className = 'trenn'; nav.push(tr);
      let zu = []; try { zu = JSON.parse(fueMerk('fue-listen-zu') || '[]'); } catch (e2) { zu = []; }
      const gesehen = new Set();
      listen.forEach((l) => {
        const g = this._gruppe(l);
        if (!g) { const e = eintrag(l, 'mdi:format-list-bulleted', this._zaehl(l)); e.classList.add('sort'); e.dataset.key = l; nav.push(e); return; }
        if (gesehen.has(g)) return; gesehen.add(g);
        nav.push(this._ordner(g, listen.filter((x) => this._gruppe(x) === g), !zu.includes(g), eintrag));
      });
      if (gl.length) {
        const gh = document.createElement('div'); gh.className = 'gh'; gh.textContent = 'Geteilt'; nav.push(gh);
        gl.forEach((l) => { const k = 'g:' + l.n; const e = eintrag(k, 'mdi:account-multiple-outline', this._zaehl(k), (l.p || []).filter((x) => x !== p)); e.classList.add('sort'); e.dataset.key = k; nav.push(e); });
      }
      nav.push(this._neuListe(listen));
      if (/Windows/.test(navigator.userAgent) && !/Mobi|Android|iPhone|iPad/.test(navigator.userAgent) && !fueAppSeite()) {
        const app = document.createElement('a'); app.className = 'appdl';
        // Installer: von der Integration für diese Instanz erzeugt. Beim Klick einen kurz gültigen signierten Link
        // holen und laden.
        app.href = '#';
        app.addEventListener('click', (ev) => {
          ev.preventDefault();
          const pfad = `/api/todo_app/windows?origin=${encodeURIComponent(location.origin)}`;
          this._hass.callWS({ type: 'auth/sign_path', path: pfad, expires: 120 }).then((r) => {
            const a = document.createElement('a'); a.href = r.path; a.download = fueDe() ? 'ToDo-installieren.cmd' : 'ToDo-install.cmd';
            document.body.appendChild(a); a.click(); a.remove();
          }).catch(() => {});
        });
        app.title = 'Lädt den Installer herunter: Doppelklick richtet „To Do“ im Startmenü, auf dem Desktop und in der Taskleiste ein';
        app.innerHTML = '<ha-icon icon="mdi:microsoft-windows"></ha-icon><span>Als Windows-App installieren</span>';
        nav.push(app);
      }
      const az = this._appZiel();
      if (az && /Android/.test(navigator.userAgent) && window.top === window && !matchMedia('(display-mode: standalone)').matches) {
        const app = document.createElement('a'); app.className = 'appdl appand'; app.href = az;
        app.innerHTML = '<ha-icon icon="mdi:cellphone-arrow-down"></ha-icon><span>Als App installieren</span>';
        nav.push(app);
      }
    }
    const ver = document.createElement('div'); ver.className = 'ver'; ver.textContent = `TodoBear ${FUE_VERSION}`; nav.push(ver);
    ver.addEventListener('click', () => { const t = Date.now(); this._verTipp = [...(this._verTipp || []).filter((x) => t - x < 2500), t]; if (this._verTipp.length >= 5) { this._verTipp = []; fueTastatur.diagWechseln(); } });
    this._el.nav.replaceChildren(...nav);
    if (this._el.abt) this._el.abt.replaceChildren(this._neuOffen ? 'Neue Liste' : fueTitelEl(this._titel(this._sicht || 'Mein Tag'), 22));
    this._ziehbar(this._el.nav, 'y', false, (keys) => this._sortSpeichern(keys), {
      finden: (pt, el) => (el.classList.contains('ogr') ? null : this._ordnerUnter(pt, el)),
      ablegen: (el, t) => this._listeVerschieben(el.dataset.key, t.dataset.g),
    });
    this._el.nav.querySelectorAll(':scope > .ogr > .okids').forEach((kids) => {
      const g = kids.parentNode.dataset.g;
      this._ziehbar(kids, 'y', false, (keys) => this._gruppeSort(g, keys), {
        finden: (pt, el) => { const o = this._ordnerUnter(pt, el); if (o) return o.dataset.g === g ? null : o; const r = kids.getBoundingClientRect(); const k = kids.parentNode.querySelector(':scope > .ordner').getBoundingClientRect(); return pt.clientY > r.bottom + 10 || pt.clientY < k.top - 4 || pt.clientX > r.right + 30 ? kids : null; },
        ablegen: (el, t) => this._listeVerschieben(el.dataset.key, t === kids ? null : t.dataset.g),
      });
    });
    this._el.chips.replaceChildren(...[...(eig ? ['Mein Tag'] : []), 'Einkauf', ...(eig ? ['Statistik'] : []), ...listen, ...gk, ...(eig ? ['+'] : [])].map((l) => {
      const c = document.createElement('div'); c.className = 'chp' + ((l === '+' ? this._neuOffen : l === this._sicht && !this._neuOffen) ? ' an' : '');
      const z = l === 'Einkauf' ? (ek ? ek.state : '') : l === '+' || l === 'Statistik' ? '' : this._zaehl(l);
      if (l === '+') c.textContent = '+ Liste';
      else { c.appendChild(fueTitelEl(this._titel(l), 16)); if (l.startsWith('g:')) c.insertBefore(fueSym('mdi:account-multiple-outline', 16), c.firstChild); if (z) c.appendChild(document.createTextNode(' ' + z)); }
      if (listen.includes(l) || gk.includes(l)) { c.classList.add('sort'); c.dataset.key = l; }
      c.addEventListener('click', () => { if (this._gezogenBis > Date.now()) return; if (l === '+') { if (!this._neuOffen) this._neuVon = this._sicht; this._neuOffen = true; this._sicht = this._sicht === 'Einkauf' ? 'Mein Tag' : this._sicht; } else { this._sicht = l; this._neuOffen = false; } this._sel = null; this._zeichnen(); });
      return c;
    }));
    this._ziehbar(this._el.chips, 'x', false, (keys) => this._sortSpeichern(keys));
    { const az = this._appZiel();
      if (az && /Android/.test(navigator.userAgent) && window.top === window && !matchMedia('(display-mode: standalone)').matches) {
        const c = document.createElement('a'); c.className = 'chp appchip'; c.href = az; c.innerHTML = '<ha-icon icon="mdi:cellphone-arrow-down"></ha-icon><span>Als App</span>'; this._el.chips.appendChild(c);
      } }
    if (this._sicht && this._sicht.startsWith('g:') && !gk.includes(this._sicht) && this._gEnt && this._gItems.length && !(this._gNeuBis > Date.now())) { this._sicht = 'Mein Tag'; this._sel = null; }
    this._el.chips.style.display = eig ? '' : 'none';
    this._el.nav.style.display = eig ? '' : 'none';
    if (!eig) this._el.w.style.gridTemplateColumns = 'minmax(0,1fr)';
    else this._el.w.style.gridTemplateColumns = '';
    const alt = this._el.w.querySelector(':scope > .det'); if (alt && alt !== this._keepDet) alt.remove();
    this._el.w.classList.remove('mitdet');
    if (this._el.abk) this._el.abk.replaceChildren();
    this._el.card.classList.toggle('nv', eig);
    if (this._ek) { this._ek.toggleAttribute('leiste', eig); if (this._sicht !== 'Einkauf') this._ek.removeAttribute('eingeben'); }
    this._leiste();
    if (this._sicht === 'Einkauf') {
      if (!this._ek) { this._ek = document.createElement('todo-app-einkauf'); this._ek.setAttribute('eingebettet', ''); this._ek.toggleAttribute('seite', this.hasAttribute('seite')); fueFarbenSetzen(this._ek, this._fbVars); this._ekAnbinden(); this._ek.setConfig({ entity: this._config.einkauf, konfig: this._config.konfig, farben: this._config.farben }); this._ek.hass = this._hass; }
      // gleich beim Anlegen, sonst steht das Eingabefeld bis zum nächsten Zeichnen hinter der Leiste
      this._ek.toggleAttribute('leiste', eig);
      // Solange die Ansicht einblendet, blenden ihre Zeilen nicht noch einmal einzeln ein
      if (this._blenden) this._ek._ruheBis = Date.now() + 500;
      if (this._el.haupt.firstChild !== this._ek || this._el.haupt.childNodes.length !== 1) this._el.haupt.replaceChildren(this._ek);
      this._el.haupt.classList.remove('voll'); this._gleitAnsicht = null;
      this._ekKnoepfe();
      this._rollZiel();
      return;
    }
    if (this._sicht === 'Statistik' && !this._neuOffen && !this._grpDlg) {
      const det = this._el.w.querySelector(':scope > .det'); if (det) det.remove();
      this._statistik(); this._gleitAnsicht = null;
      this._rollZiel();
      return;
    }
    this._stBaerWahl = null;
    this._haupt(listen, gl);
    this._rollZiel();
    const rest = this._el.w.querySelector(':scope > .det');
    if (rest && !this._detDa) rest.remove();
  }
  // Zurück-Geste (Android): Ein Wächter-Eintrag im Browserverlauf fängt „Zurück“ ab, bis „Mein Tag“ erreicht ist.
  // Chrome überspringt beim Zurück Verlaufseinträge, die ohne Nutzeraktion angelegt wurden (History Manipulation
  // Intervention) – sonst schließt das zweite Zurück die App. Deshalb: neuen Eintrag nur mit Nutzeraktion
  // (navigator.userActivation), nach einem Zurück per history.forward() auf den vorhandenen Wächter vorspringen.
  _wache(nachZurueck) {
    if (!this._el.card.classList.contains('app')) return;
    const offen = this._el.card.classList.contains('menu') || this._sel || this._awOffen() || this._neuOffen || this._verlauf.length || (this._sicht && this._sicht !== 'Mein Tag');
    if (!offen || this._guard) return;
    if (nachZurueck) {
      this._guard = true; history.forward();
      clearTimeout(this._vorUhr); this._vorUhr = setTimeout(() => { this._guard = false; this._wacheSpaeter(); }, 400);
      return;
    }
    const ua = navigator.userActivation;
    if (ua && !ua.isActive) { this._wacheSpaeter(); return; }
    this._guard = true; history.pushState({ fueListen: 1 }, '');
  }
  _wacheSpaeter() {
    if (this._wacheL) return;
    this._wacheL = () => {
      ['pointerup', 'keydown'].forEach((t) => window.removeEventListener(t, this._wacheL, true));
      this._wacheL = null; setTimeout(() => this._wache(), 0);
    };
    ['pointerup', 'keydown'].forEach((t) => window.addEventListener(t, this._wacheL, true));
  }
  _ersetzen(box, nodes) {
    const k = this._keep;
    if (!k || !nodes.includes(k) || k.parentNode !== box) { box.replaceChildren(...nodes); return; }
    [...box.childNodes].forEach((n) => { if (n !== k) n.remove(); });
    const i = nodes.indexOf(k);
    k.before(...nodes.slice(0, i)); k.after(...nodes.slice(i + 1));
  }
  // reihe = false: keine Aufgabenreihenfolge merken (_lokalReihe), z. B. für Schritte im Detail
  _ziehbar(box, achse, griff, fertig, ab, reihe = true) {
    const X = achse === 'x';
    box.querySelectorAll(':scope > .sort').forEach((el) => {
      const quelle = griff ? el.querySelector('.griff') : el;
      if (!quelle) return;
      let st = null;
      const pos = (p) => (X ? p.clientX : p.clientY);
      const beginnen = (p) => {
        const items = [...box.querySelectorAll(':scope > .sort')];
        const r = items.map((o) => o.getBoundingClientRect());
        const i0 = items.indexOf(el);
        const anf = (q) => (X ? q.left : q.top); const end = (q) => (X ? q.right : q.bottom);
        const schritt = i0 < items.length - 1 ? anf(r[i0 + 1]) - anf(r[i0]) : i0 > 0 ? anf(r[i0]) - anf(r[i0 - 1]) : (X ? r[i0].width : r[i0].height);
        Object.assign(st, { aktiv: true, items, r, i0, ziel: i0, p0: pos(p), d: 0, anf, end, schritt });
        this._zieht = true; el.classList.add('zieht');
        items.forEach((o) => { if (o !== el) o.classList.add('sortiert'); });
        el.style.transition = 'box-shadow .12s ease';
        el.style.transform = 'scale(1.02)';
        fueHaptik('light');
      };
      const bewegen = (p) => {
        if (!st || !st.aktiv) return;
        const { items, r, i0, anf, end, schritt } = st;
        const lo = anf(r[0]) - anf(r[i0]); const hi = end(r[r.length - 1]) - end(r[i0]);
        st.d = ab ? pos(p) - st.p0 : Math.max(lo - 12, Math.min(hi + 12, pos(p) - st.p0));
        el.style.transform = `${X ? 'translateX' : 'translateY'}(${st.d}px) scale(1.02)`;
        if (ab) {
          const t = ab.finden(p, el);
          if (t !== st.drop) { if (st.drop) st.drop.classList.remove(st.drop.classList.contains('okids') ? 'raus' : 'drop'); st.drop = t; if (t) { t.classList.add(t.classList.contains('okids') ? 'raus' : 'drop'); fueHaptik('light'); } }
          if (t) { if (st.ziel !== i0) { st.ziel = i0; items.forEach((o) => { if (o !== el) o.style.transform = ''; }); } return; }
        }
        const mitte = (anf(r[i0]) + end(r[i0])) / 2 + st.d;
        let z = i0;
        for (let i = 0; i < items.length; i++) { if (i === i0) continue; const m = (anf(r[i]) + end(r[i])) / 2; if (i > i0 && mitte > m) z = Math.max(z, i); if (i < i0 && mitte < m) z = Math.min(z, i); }
        if (z === st.ziel) return;
        st.ziel = z; fueHaptik('light');
        items.forEach((o, i) => {
          if (o === el) return;
          const v = i0 < z && i > i0 && i <= z ? -schritt : i0 > z && i >= z && i < i0 ? schritt : 0;
          o.style.transform = v ? `${X ? 'translateX' : 'translateY'}(${v}px)` : '';
        });
      };
      const ende = () => {
        if (!st) return;
        clearTimeout(st.t);
        const s = st; st = null;
        if (!s.aktiv) return;
        const { items, r, i0, ziel, anf, end } = s;
        if (s.drop) {
          const t = s.drop; t.classList.remove('drop', 'raus');
          el.style.transition = 'transform .16s ease, opacity .16s ease'; el.style.transform = 'scale(.9)'; el.style.opacity = '.3';
          setTimeout(() => {
            items.forEach((o) => { o.classList.remove('sortiert'); o.style.transform = ''; o.style.transition = ''; });
            el.classList.remove('zieht'); el.style.transition = ''; el.style.transform = ''; el.style.opacity = '';
            this._zieht = false; this._gezogenBis = Date.now() + 400;
            ab.ablegen(el, t);
            if (this._nachZiehen) { this._nachZiehen = false; setTimeout(() => this._zeichnen(), 50); }
          }, 170);
          return;
        }
        const soll = ziel === i0 ? 0 : ziel > i0 ? end(r[ziel]) - end(r[i0]) : anf(r[ziel]) - anf(r[i0]);
        el.style.transition = 'transform .16s ease, box-shadow .16s ease';
        el.style.transform = `${X ? 'translateX' : 'translateY'}(${soll}px)`;
        setTimeout(() => {
          items.forEach((o) => { o.classList.remove('sortiert'); o.style.transform = ''; o.style.transition = ''; });
          el.classList.remove('zieht'); el.style.transition = ''; el.style.transform = '';
          if (ziel !== i0) { const rest = items.filter((o) => o !== el); const vor = rest[ziel]; if (vor) box.insertBefore(el, vor); else if (rest.length) rest[rest.length - 1].after(el); }
          this._zieht = false; this._gezogenBis = Date.now() + 400;
          if (ziel !== i0) {
            const keys = [...box.querySelectorAll(':scope > .sort')].map((o) => o.dataset.key);
            if (reihe) this._lokalReihe = { keys, bis: Date.now() + 8000 };
            fertig(keys, el.dataset.key);
          }
          if (this._nachZiehen) { this._nachZiehen = false; setTimeout(() => this._zeichnen(), 50); }
        }, 170);
      };
      if (griff) {
        quelle.addEventListener('pointerdown', (ev) => {
          if (ev.pointerType === 'mouse' && ev.button !== 0) return;
          ev.stopPropagation(); ev.preventDefault();
          try { quelle.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
          st = { aktiv: false }; beginnen(ev);
          const mv = (m) => { if (st && st.aktiv) { m.preventDefault(); bewegen(m); } };
          const up = () => { quelle.removeEventListener('pointermove', mv); quelle.removeEventListener('pointerup', up); quelle.removeEventListener('pointercancel', up); ende(); };
          quelle.addEventListener('pointermove', mv); quelle.addEventListener('pointerup', up); quelle.addEventListener('pointercancel', up);
        });
        quelle.addEventListener('touchstart', (ev) => ev.stopPropagation(), { passive: true });
        return;
      }
      quelle.addEventListener('mousedown', (ev) => {
        if (ev.button !== 0) return;
        if (ab) ev.stopPropagation();
        st = { x: ev.clientX, y: ev.clientY, aktiv: false };
        const mv = (m) => {
          if (!st) return;
          if (!st.aktiv && Math.hypot(m.clientX - st.x, m.clientY - st.y) > 6) beginnen(m);
          if (st.aktiv) { m.preventDefault(); bewegen(m); }
        };
        const up = () => { document.removeEventListener('mousemove', mv); document.removeEventListener('mouseup', up); ende(); };
        document.addEventListener('mousemove', mv); document.addEventListener('mouseup', up);
      });
      quelle.addEventListener('touchstart', (ev) => {
        if (ab) ev.stopPropagation();
        const t = ev.touches[0];
        st = { x: t.clientX, y: t.clientY, aktiv: false, t: null };
        st.t = setTimeout(() => { if (st) beginnen({ clientX: st.x, clientY: st.y }); }, 380);
      }, { passive: true });
      quelle.addEventListener('touchmove', (ev) => {
        if (!st) return;
        const t = ev.touches[0];
        if (!st.aktiv) { if (Math.hypot(t.clientX - st.x, t.clientY - st.y) > 8) { clearTimeout(st.t); st = null; } return; }
        ev.preventDefault(); bewegen(t);
      }, { passive: false });
      quelle.addEventListener('touchend', ende);
      quelle.addEventListener('touchcancel', ende);
      quelle.addEventListener('contextmenu', (ev) => { if (st && st.aktiv) ev.preventDefault(); });
    });
  }
  _suchen(alle0) {
    let alle = alle0;
    if (!this._suchSk) {
      const sk0 = document.createElement('div'); sk0.className = 'sk';
      const inp0 = document.createElement('input'); inp0.type = 'search'; inp0.placeholder = 'In allen Listen suchen …';
      const zu0 = document.createElement('button'); zu0.setAttribute('aria-label', 'Suche schließen'); zu0.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>';
      zu0.addEventListener('click', () => { this._suchAn = false; this._suche = ''; this._keep = null; this._zeichnen(); });
      inp0.addEventListener('input', () => { this._suche = inp0.value; this._suchZeigen(); });
      inp0.addEventListener('keydown', (e) => { if (e.key === 'Escape') zu0.click(); });
      sk0.append(inp0, zu0); this._suchSk = sk0; this._suchInp = inp0; this._suchErg = document.createElement('div');
    }
    const sk = this._suchSk; const inp = this._suchInp; const erg = this._suchErg;
    if (document.activeElement !== this && inp.value !== (this._suche || '')) inp.value = this._suche || '';
    const out = [sk, erg];
    const zeigen = this._suchZeigen = () => {
      alle = this._aufgaben();
      const q = fueSuchText(this._suche).replace(/\s+/g, ' ').trim().toLowerCase(); erg.replaceChildren();
      if (!q) { const l = document.createElement('div'); l.className = 'leer'; l.textContent = 'Titel, Notizen, Schritte und Dateinamen in allen Listen'; erg.appendChild(l); return; }
      // Fundstellen außerhalb des Titels: je Art die erste, mit Anzahl der weiteren
      const stellen = (x) => [
        ['mdi:note-text-outline', 'Notiz', [[fueNotizKlar(x.m.no)]]],
        ['mdi:checkbox-marked-circle-outline', 'Schritt', (x.m.sub || []).map((s2) => [s2[0]])],
        ['mdi:paperclip', 'Datei', (x.m.f || []).map((f) => [f.n, fueDateiSymbol(f.t)])],
      ].map(([icon, art, texte]) => {
        const fund = texte.map(([t, ic]) => [fueFundstelle(t, q), ic]).filter(([f]) => f);
        return fund.length ? { icon: fund[0][1] || icon, art, teile: fund[0][0], mehr: fund.length - 1 } : null;
      }).filter(Boolean);
      const imTitel = (x) => !!fueFundstelle(x.it.summary, q);
      const tr = alle.filter((x) => imTitel(x) || stellen(x).length);
      // Steckt der Treffer nicht im Titel, steht darunter, wo er ist
      const wo = (x, wr) => {
        const tt = wr.querySelector('.tt'); if (!tt || imTitel(x)) return;
        stellen(x).forEach((f) => {
          const z = document.createElement('div'); z.className = 'fund'; const t = document.createElement('span'); t.className = 'ft';
          const m = document.createElement('mark'); m.textContent = f.teile[1]; t.append(f.teile[0], m, f.teile[2]);
          const ic = fueSym(f.icon); ic.title = f.art; ic.setAttribute('role', 'img'); ic.setAttribute('aria-label', f.art);
          z.append(ic, t); if (f.mehr) { const n = document.createElement('span'); n.textContent = `+${f.mehr}`; z.appendChild(n); }
          tt.appendChild(z);
        });
      };
      const offen = tr.filter((x) => x.it.status === 'needs_action'); const fertig = tr.filter((x) => x.it.status !== 'needs_action');
      const mark = (wr) => {
        const tt = wr.querySelector('.tt'); const tn = tt && tt.firstChild; if (!tn || tn.nodeType !== 3) return;
        const t = tn.textContent; const i = t.toLowerCase().indexOf(q); if (i < 0) return;
        const m = document.createElement('mark'); m.textContent = t.slice(i, i + q.length);
        tt.replaceChild(document.createTextNode(t.slice(i + q.length)), tn); tt.insertBefore(m, tt.firstChild); tt.insertBefore(document.createTextNode(t.slice(0, i)), m);
      };
      const hin = (x, el) => el.addEventListener('click', (ev) => { if (ev.target.closest && ev.target.closest('.cb')) return; this._suchAn = false; this._keep = null; this._sicht = x.k; this._sel = x.it.uid; this._zeichnen(); });
      offen.forEach((x) => this._zeile(x, true, false).forEach((el) => { mark(el); wo(x, el); hin(x, el); erg.appendChild(el); }));
      if (fertig.length) { const z = document.createElement('div'); z.className = 'sz'; z.textContent = `Erledigt ${fertig.length}`; erg.appendChild(z); fertig.forEach((x) => this._zeile(x, true, false).forEach((el) => { mark(el); wo(x, el); hin(x, el); el.style.opacity = '.6'; erg.appendChild(el); })); }
      if (!tr.length) { const l = document.createElement('div'); l.className = 'leer'; l.textContent = 'Nichts gefunden'; erg.appendChild(l); }
    };
    zeigen();
    if (sk.parentNode === this._el.haupt) this._keep = sk;
    this._ersetzen(this._el.haupt, out); this._keep = null;
    if (this._el.abk) this._el.abk.replaceChildren();
    if (!this._suchFokus) { this._suchFokus = true; setTimeout(() => { inp.focus(); this._suchFokus = false; }, 30); }
  }
  _meinTagReihe(keys) {
    const h = this._heute(); const alle = this._aufgaben();
    keys.forEach((uid, i) => {
      const x = alle.find((y) => y.it.uid === uid); if (!x) return;
      if (x.m.mo && x.m.mo.d === h && x.m.mo.p === i) return;
      this._speichern(x.it, { ...x.m, mo: { d: h, p: i } });
    });
  }
  _aufgabeVerschieben(keys, uid) {
    const i = keys.indexOf(uid); if (i < 0) return;
    const ent = this._entVon(uid);
    let prev = i > 0 ? keys[i - 1] : null;
    if (!prev && keys.length > 1) {
      const alle = (ent === this._gEnt ? this._gItems : this._items).map((x) => x.uid).filter((u) => u !== uid);
      const j = alle.indexOf(keys[1]); prev = j > 0 ? alle[j - 1] : null;
    }
    const msg = { type: 'todo/item/move', entity_id: ent, uid };
    if (prev) msg.previous_uid = prev;
    fueOffline.ws(this._hass, msg).catch(() => this._zeichnen());
  }
  _neuListe(listen, offen) {
    if (!offen) {
      const n = document.createElement('div'); n.className = 'li neu' + (this._neuOffen ? ' an' : '');
      const ic = document.createElement('ha-icon'); ic.setAttribute('icon', 'mdi:plus');
      const t = document.createElement('span'); t.textContent = 'Neue Liste';
      const ng = document.createElement('button'); ng.className = 'ng'; ng.title = 'Neue Gruppe'; ng.setAttribute('aria-label', 'Neue Gruppe');
      ng.innerHTML = '<ha-icon icon="mdi:folder-plus-outline"></ha-icon>';
      ng.addEventListener('click', (ev) => { ev.stopPropagation(); this._neueGruppe(); });
      n.append(ic, t, ng);
      n.addEventListener('click', () => { this._grpDlg = null; if (this._neuOffen) return; this._neuVon = this._sicht; this._neuOffen = true; this._sel = null; if (this._sicht === 'Einkauf') this._sicht = 'Mein Tag'; this._zeichnen(); });
      return n;
    }
    const zu = () => { this._neuOffen = false; this._neuName = ''; this._neuMit = new Set(); if (this._neuVon) this._sicht = this._neuVon; this._zeichnen(); };
    const box = document.createElement('div'); box.className = 'nl';
    const kopf = document.createElement('div'); kopf.className = 'kopf';
    const b = document.createElement('b'); b.textContent = 'Neue Liste';
    const x = document.createElement('button'); x.className = 'knopf nlzu'; x.title = 'Abbrechen'; x.setAttribute('aria-label', 'Abbrechen');
    x.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>'; x.addEventListener('click', zu);
    kopf.append(b, x);
    const r = document.createElement('div'); r.className = 'add nlf';
    const ni = fueGross(document.createElement('input')); ni.placeholder = 'Name der Liste'; ni.value = this._neuName || '';
    const nEw = fueEmojiWahl(ni, () => { this._neuName = ni.value; pruef(); });
    const ab = document.createElement('button'); ab.className = 'nlb'; ab.textContent = 'Abbrechen'; ab.addEventListener('click', zu);
    const ok = document.createElement('button'); ok.className = 'nlb an'; ok.textContent = 'Anlegen';
    const pruef = () => { const v = ni.value.trim(); ok.disabled = !v || v === 'Mein Tag' || v === 'Einkauf' || v === 'Statistik'; };
    ni.addEventListener('input', () => { this._neuName = ni.value; pruef(); });
    const anlegen = () => {
      const n = ni.value.trim(); const mit = [...this._neuMit]; const ich = this._person();
      if (!n || n === 'Mein Tag' || n === 'Einkauf' || n === 'Statistik') return;
      this._neuOffen = false; this._neuName = ''; this._neuMit = new Set(); this._sel = null;
      const gAlle = this._gAlle();
      if (mit.length && this._gEnt) {
        if (!gAlle.some((l) => l.n === n)) { this._gNeuBis = Date.now() + 4000; this._gListenSpeichern([...gAlle, { n, p: [ich, ...mit] }]); }
        this._sicht = 'g:' + n;
      } else {
        if (!listen.includes(n)) this._listenSpeichern([...listen, n]);
        this._sichtHalten(n);
      }
      this._zeichnen();
    };
    ok.addEventListener('click', anlegen);
    ni.addEventListener('keydown', (e) => { if (e.key === 'Enter') anlegen(); if (e.key === 'Escape') zu(); });
    setTimeout(() => ni.focus(), 0);
    r.append(nEw.knopf, ni); box.append(kopf, r, nEw.raster);
    const andere = this._bewohner().filter((y) => y !== this._person());
    if (this._gEnt && andere.length) box.appendChild(this._mitWahl(andere, this._neuMit, () => { this._neuName = ni.value; this._zeichnen(); }, this._neuMit.size ? 'Geteilt mit' : 'Teilen mit'));
    const hin = document.createElement('div'); hin.className = 'nlh';
    hin.textContent = this._neuMit.size ? 'Die Liste sehen alle, mit denen du sie teilst.' : 'Die Liste siehst nur du. Zum Teilen oben Personen antippen.';
    const knoepfe = document.createElement('div'); knoepfe.className = 'nlk'; knoepfe.append(ab, ok);
    box.append(hin, knoepfe);
    pruef();
    return box;
  }
  // Liste bearbeiten: eigene Seite wie „Neue Liste“ – Name mit Emoji, Gruppe als Chips (eigene Listen), Teilen (geteilte
  // Listen), Löschen mit Rückfrage. Löschen nimmt alle Aufgaben der Liste mit (sonst taucht sie über erledigte wieder auf).
  _listeBearbeiten(listen, gl) {
    const sicht = this._sicht;
    if (this._leEl && this._leEl._s === sicht) return this._leEl;
    const gIst = sicht.startsWith('g:');
    const gAlle = this._gAlle();
    const gL = gIst ? gl.find((l) => 'g:' + l.n === sicht) : null;
    const titel = gIst ? this._titel(sicht) : this._kurz(sicht);
    const sauber = (v) => v.trim().replace(/ \/ /g, ' ');
    const zu = () => { this._listMenue = null; this._leEl = null; this._zeichnen(); };
    const box = document.createElement('div'); box.className = 'nl le'; box._s = sicht;
    const kopf = document.createElement('div'); kopf.className = 'kopf';
    const b = document.createElement('b'); b.textContent = 'Liste bearbeiten';
    const x = document.createElement('button'); x.className = 'knopf nlzu'; x.title = 'Schließen'; x.setAttribute('aria-label', 'Schließen');
    x.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>'; x.addEventListener('click', zu);
    kopf.append(b, x);
    const r = document.createElement('div'); r.className = 'add nlf';
    const ni = fueGross(document.createElement('input')); ni.placeholder = 'Name der Liste'; ni.value = titel;
    const ew = fueEmojiWahl(ni, () => pruef());
    r.append(ew.knopf, ni); box.append(kopf, r, ew.raster);
    let gruppe = gIst ? null : this._gruppe(sicht);
    if (!gIst) {
      const gruppen = [...new Set(listen.map((l) => this._gruppe(l)).filter(Boolean))];
      const w = document.createElement('div'); w.className = 'mit grw'; w.appendChild(fueText('span', 'lbl', 'Gruppe'));
      const chip = (wert, text) => {
        const c = document.createElement('span'); c.className = 'pp' + (wert === gruppe ? ' an' : ''); fueTaste(c, 'button');
        const ja = fueSym('mdi:check'); ja.classList.add('ja'); c.appendChild(ja);
        if (wert) { const nein = fueSym('mdi:folder-outline'); nein.classList.add('nein'); c.appendChild(nein); }
        c.appendChild(document.createTextNode(text));
        c.addEventListener('mousedown', (e) => e.preventDefault());
        c.addEventListener('click', () => { gruppe = wert; w.querySelectorAll('.pp').forEach((y) => y.classList.toggle('an', y === c)); pruef(); });
        return c;
      };
      w.append(chip(null, 'Keine'), ...gruppen.map((g) => chip(g, g)));
      const ng = document.createElement('span'); ng.className = 'pp gneu'; fueTaste(ng, 'button'); ng.append(fueSym('mdi:plus'), document.createTextNode('Neue Gruppe'));
      ng.addEventListener('click', () => { this._listMenue = null; this._leEl = null; this._grpDialog({ art: 'liste', l: sicht }); });
      w.appendChild(ng); box.appendChild(w);
    }
    if (gL) {
      const ich = this._person(); const andere = this._bewohner().filter((y) => y !== ich);
      const gew = new Set((gL.p || []).filter((y) => y !== ich));
      const mw = this._mitWahl(andere, gew, () => {
        mw.querySelectorAll('.pp').forEach((c, i) => c.classList.toggle('an', gew.has(andere[i])));
        this._gListenSpeichern(gAlle.map((l) => (l.n === gL.n ? { ...l, p: [ich, ...andere.filter((y) => gew.has(y))] } : l)));
      }, 'Geteilt mit');
      box.appendChild(mw);
    }
    const teil = this._aufgaben().filter((y) => y.k === sicht);
    const offen = teil.filter((y) => y.it.status === 'needs_action').length; const fertig = teil.length - offen;
    const anzahl = [offen ? `${offen} offenen` : '', fertig ? `${fertig} erledigten` : ''].filter(Boolean).join(' und ') + (teil.length === 1 ? ' Aufgabe' : ' Aufgaben');
    const hin = document.createElement('div'); hin.className = 'nlh';
    const los = document.createElement('button'); los.className = 'nlb rot';
    const losT = document.createElement('span'); losT.textContent = 'Löschen'; los.append(fueSym('mdi:trash-can-outline'), losT);
    const sp = document.createElement('span'); sp.className = 'sp';
    const ab = document.createElement('button'); ab.className = 'nlb'; ab.textContent = 'Abbrechen'; ab.addEventListener('click', zu);
    const ok = document.createElement('button'); ok.className = 'nlb an'; ok.textContent = 'Speichern';
    const fehler = 'var(--m-err)';
    const pruef = () => {
      const kurz = sauber(ni.value);
      const neu = gIst ? ni.value.trim() : (gruppe ? `${gruppe} / ${kurz}` : kurz);
      const alt = gIst ? this._titel(sicht) : sicht;
      let f = '';
      if (kurz && (kurz === 'Mein Tag' || kurz === 'Einkauf' || kurz === 'Statistik')) f = 'Dieser Name ist reserviert.';
      else if (kurz && neu !== alt && (gIst ? gAlle.some((l) => l.n === neu) : listen.includes(neu))) f = `Eine Liste „${kurz}“ gibt es ${gruppe ? `in „${gruppe}“ ` : ''}schon.`;
      if (!los.classList.contains('an')) { hin.textContent = f; hin.style.color = f ? fehler : ''; }
      ok.disabled = !!f || !kurz || neu === alt;
      box._neu = neu; box._kurz = kurz;
    };
    ni.addEventListener('input', pruef);
    ni.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok.click(); if (e.key === 'Escape') zu(); });
    los.addEventListener('click', () => {
      if (!los.classList.contains('an')) {
        los.classList.add('an'); losT.textContent = 'Sicher?'; fueHaptik('warning');
        hin.textContent = teil.length ? `Löscht „${titel}“ mit ${anzahl}. Das lässt sich nicht rückgängig machen.` : `Löscht die leere Liste „${titel}“.`;
        hin.style.color = fehler;
        clearTimeout(los._t); los._t = setTimeout(() => { los.classList.remove('an'); losT.textContent = 'Löschen'; pruef(); }, 3000);
        return;
      }
      clearTimeout(los._t); fueHaptik('success');
      this._listMenue = null; this._leEl = null;
      if (gIst) this._gListenSpeichern(gAlle.filter((l) => l.n !== gL.n));
      else this._listenSpeichern(listen.filter((l) => l !== sicht));
      teil.forEach((y) => this._svc('todo', 'remove_item', { entity_id: y.e, item: y.it.uid }));
      this._sicht = 'Mein Tag'; this._sel = null;
      this._zeichnen();
    });
    ok.addEventListener('click', () => {
      if (ok.disabled) return;
      const neu = box._neu;
      this._listMenue = null; this._leEl = null;
      if (gIst) {
        this._gListenSpeichern(gAlle.map((l) => (l.n === gL.n ? { ...l, n: neu } : l)));
        teil.forEach((y) => this._speichern(y.it, { ...y.m, l: neu }));
        this._gNeuBis = Date.now() + 4000; this._sicht = 'g:' + neu; this._zeichnen();
      } else if ((gruppe || null) !== (this._gruppe(sicht) || null)) this._listeVerschieben(sicht, gruppe, box._kurz);
      else this._listenAendern(listen.map((l) => (l === sicht ? neu : l)), { [sicht]: neu });
    });
    const knoepfe = document.createElement('div'); knoepfe.className = 'nlk'; knoepfe.append(los, sp, ab, ok);
    box.append(hin, knoepfe);
    pruef();
    this._leEl = box;
    return box;
  }
  _appZiel() {
    // Die HA-App öffnet nur Links auf fremde Adressen im Browser. Läuft sie selbst über die App-Adresse,
    // bekommt der Link den Hostnamen mit Punkt am Ende; index.html leitet in Chrome auf die normale Adresse um.
    const url = this._config.app_url || (location.protocol === 'https:' ? `${location.origin}/todo_app/app/index.html` : '');
    if (!url) return '';
    try { const z = new URL(url); if (z.host === location.host) z.hostname = `${z.hostname}.`; return z.href; } catch (e) { return ''; }
  }
  _appBanner() {
    if (!/Android/.test(navigator.userAgent) || window.top !== window || matchMedia('(display-mode: standalone)').matches) return null;
    const merk = fueMerk('fue-todo-app-hinweis') || '';
    if (merk === 'fertig' || (/^\d+$/.test(merk) && Date.now() < Number(merk))) return null;
    const b = document.createElement('div'); b.className = 'appban';
    const url = this._appZiel();
    if (!url) return null;
    b.innerHTML = `<ha-icon icon="mdi:cellphone-arrow-down"></ha-icon><div class="abt"><b>To Do als eigene App</b><span>Öffnet getrennt von Home Assistant, mit eigenem Symbol.</span></div>`;
    const knoepfe = document.createElement('div'); knoepfe.className = 'abk';
    const inst = document.createElement('a'); inst.className = 'abi'; inst.textContent = 'Installieren';
    inst.href = url;
    const spaeter = document.createElement('button'); spaeter.textContent = 'Später';
    spaeter.addEventListener('click', () => { fueMerk('fue-todo-app-hinweis', String(Date.now() + 7 * 86400000)); this._zeichnen(); });
    const fertig = document.createElement('button'); fertig.textContent = 'Habe ich schon';
    fertig.addEventListener('click', () => { fueMerk('fue-todo-app-hinweis', 'fertig'); this._zeichnen(); });
    knoepfe.append(spaeter, fertig, inst); b.appendChild(knoepfe);
    return b;
  }
  _mitWahl(andere, gewaehlt, neu, text) {
    const w = document.createElement('div'); w.className = 'mit'; w.appendChild(fueText('span', 'lbl', text));
    andere.forEach((x) => {
      const st = this._hass.states[x];
      const b = document.createElement('span'); b.className = 'pp' + (gewaehlt.has(x) ? ' an' : ''); fueTaste(b, 'button');
      b.append(this._avatar(x), document.createTextNode((st && st.attributes.friendly_name) || x));
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('click', () => { if (gewaehlt.has(x)) gewaehlt.delete(x); else gewaehlt.add(x); neu(); });
      w.appendChild(b);
    });
    return w;
  }
  // Zeile einer Aufgabe in der Liste (für Zuklappen vor dem Speichern)
  _wrVon(uid) { return this._el.haupt.querySelector(`:scope > .wr[data-uid="${CSS.escape(uid)}"]`); }
  // Zeile verlässt nach dem Speichern die Ansicht (aus „Mein Tag“ entfernt, Fälligkeit geändert, andere Liste):
  // gleich zuklappen, statt erst nach der Antwort von Home Assistant zu verschwinden
  /** Board statt Liste zu sehen (nur ab 721 px Kartenbreite, nicht in Mein Tag und Gruppen) */
  _brett() { return !!this._board && this._sicht !== 'Mein Tag' && !String(this._sicht).startsWith('grp:') && this.clientWidth > 720; }
  // Mehrfachauswahl (FUE_AUSWAHL)
  _awOffen() { return this._aw ? this : this._ek && this._ek._aw ? this._ek : null; }
  _awVor() { this._sel = null; this._offenWisch = null; this._kontextZu(); this._el.card.classList.remove('eingeben'); if (this._addInp) this._addInp.blur(); }
  _awMitte() { return this._el.haupt; }
  _awWahl() { const ids = this._aw.ids; const l = this._aufgaben().filter((x) => ids.has(x.it.uid)); return this._awDa.map((u) => l.find((x) => x.it.uid === u)).filter(Boolean); }
  _awTaten() {
    const xs = this._awWahl(); const uid = (x) => x.it.uid; const istOffen = (x) => x.it.status === 'needs_action';
    const zu = xs.length > 0 && !xs.some(istOffen);
    const da = (u) => this._aufgaben().find((y) => y.it.uid === u);
    const status = (u, an) => { const y = da(u); return y ? this._speichern(y.it, { ...y.m, s: an ? 'Erledigt' : 'Offen', x: an ? fueIch(this._hass) : '', xt: an ? new Date().toISOString() : '' }, { status: an ? 'completed' : 'needs_action' }) : null; };
    const n = xs.length;
    return {
      fertig: zu ? ['mdi:restore', 'Wieder öffnen', () => { fueHaptik('light'); this._awEnde(); this._awNacheinander(xs.map(uid), (u) => status(u, false)); }]
        : ['mdi:check-circle-outline', 'Erledigt', () => {
          const offen = xs.filter(istOffen);
          const los = fueAwFrei(offen, uid, (x) => { const s = this._sperre(x); return { offen: s.offen.map((f) => f.it.uid), unbekannt: s.unbekannt }; }).map(uid);
          const rest = offen.map(uid).filter((u) => !los.includes(u));
          if (rest.length) fueOffline.hinweis(rest.length === 1 ? '1 Aufgabe wartet noch auf eine andere' : `${rest.length} Aufgaben warten noch auf andere`, 5000);
          fueHaptik(los.length ? 'success' : 'warning');
          this._abhaken = this._abhaken || new Set(); los.forEach((u) => this._abhaken.add(u));
          this._awNach(rest); if (!los.length) return;
          // Höchstens eine Bärenszene je Aktion, und nur am Balken von „Mein Tag“
          const fo = this._fo; const fr = this._sicht === 'Mein Tag' && fo && fo.el.isConnected ? fo.el.getBoundingClientRect() : null;
          if (fr && fr.width && fr.top >= 0 && fr.bottom <= window.innerHeight && !fueRuhig() && fueZaehl('fue-baer-ab')) {
            fueBaerBalken(this.shadowRoot, this, FUE_BALKEN_ARTEN[Math.floor(Math.random() * FUE_BALKEN_ARTEN.length)], fo.gesamt ? Math.min(1, (fo.fertig + los.length) / fo.gesamt) : 1);
          }
          this._awAbhaken(los, '.t', (u) => status(u, true));
        }],
      ziel: ['mdi:folder-move-outline', 'Verschieben'],
      titel: n === 1 ? '1 Aufgabe verschieben nach' : `${n} Aufgaben verschieben nach`,
      ziele: [...this._listen().map((l) => ['mdi:format-list-bulleted', l, l]),
        ...(this._geteilt().length ? [null, ...this._geteilt().map((l) => ['mdi:account-multiple-outline', l.n, 'g:' + l.n])] : []),
        ...(this._config.einkauf && !zu ? [null, ['mdi:cart-outline', 'Einkaufsliste', '@einkauf']] : [])],
      ziehen: (ziel) => {
        // Auf die Einkaufsliste nur Offenes, wie im Menü einer einzelnen Aufgabe
        const wahl = xs.filter((x) => x.k !== ziel); const los = wahl.filter((x) => istOffen(x) || ziel !== '@einkauf');
        const rest = wahl.filter((x) => !los.includes(x)).map(uid);
        if (rest.length) fueOffline.hinweis(rest.length === 1 ? '1 erledigte Aufgabe bleibt in ihrer Liste' : `${rest.length} erledigte Aufgaben bleiben in ihrer Liste`, 5000);
        fueHaptik('light'); this._awNach(rest);
        los.forEach((x) => (ziel === '@einkauf' ? fueZuklappen(this._wrVon(uid(x))) : this._rausKlappen(x, x.m, ziel)));
        this._awNacheinander(los.map(uid), (u) => { const y = da(u); return y ? this._umziehen(y, this._kopie(y.m), ziel) : null; });
      },
      weg: () => {
        this._awEnde(); xs.forEach((x) => fueZuklappen(this._wrVon(uid(x))));
        [...new Set(xs.map((x) => x.e))].forEach((ent) => this._awLoeschen(ent, xs.filter((x) => x.e === ent).map(uid)));
      },
    };
  }
  _rausKlappen(x, nm, k) {
    if (!this._sicht || this._inSicht({ ...x, m: nm, k: k === undefined ? x.k : k }, this._sicht, this._heute())) return;
    fueZuklappen(this._wrVon(x.it.uid));
  }
  _haupt(listen, gl) {
    // Gleiten nur, wenn dieselbe Ansicht neu gezeichnet wird (nicht beim Wechsel von Liste, Suche, Board, Dialog)
    const ansicht = [this._sicht, this._grpDlg ? 'g' : '', this._neuOffen ? 'n' : '', this._listMenue === this._sicht ? 'l' : '', this._suchAn ? 's' : '', this._board ? 'b' : '', this.clientWidth <= 720 ? 'h' : ''].join('|');
    const gleiten = this._gleitAnsicht === ansicht; this._gleitAnsicht = ansicht;
    if (this._grpDlg) {
      const el = this._grpDialogEl(listen);
      if (this._el.haupt.firstChild !== el || this._el.haupt.childNodes.length !== 1) this._el.haupt.replaceChildren(el);
      this._el.haupt.classList.remove('voll');
      return;
    }
    if (this._neuOffen) {
      this._ersetzen(this._el.haupt, [this._neuListe(listen, true)]);
      this._el.haupt.classList.remove('voll');
      return;
    }
    if (this._listMenue && this._listMenue === this._sicht && !['Mein Tag', 'Einkauf'].includes(this._sicht) && !this._sicht.startsWith('grp:')) {
      const el = this._listeBearbeiten(listen, gl);
      if (this._el.haupt.firstChild !== el || this._el.haupt.childNodes.length !== 1) this._el.haupt.replaceChildren(el);
      this._el.haupt.classList.remove('voll');
      return;
    }
    const h = this._heute();
    const alle = this._aufgaben();
    const sicht = this._sicht;
    const gIst = sicht.startsWith('g:');
    const gL = gIst ? gl.find((l) => 'g:' + l.n === sicht) : null;
    if (this._suchAn) { this._suchen(alle); return; }
    const grpIst = sicht.startsWith('grp:');
    const teil = alle.filter((x) => this._inSicht(x, sicht, h));
    const out = [];
    let kopf = document.createElement('div'); kopf.className = 'kopf';
    const b = document.createElement('b'); b.appendChild(fueTitelEl(this._titel(sicht), 22)); kopf.appendChild(b);
    if (gL) kopf.appendChild(this._minis(gL.p || []));
    const vorschlaege = sicht === 'Mein Tag' ? this._vorschlaege(alle) : null;
    if (vorschlaege) {
      const anzahl = vorschlaege.reduce((n, g) => n + g.e.length, 0);
      if (anzahl && this._vorTag !== h) { this._vorTag = h; this._vorKonto(h); }
      const vb = document.createElement('button'); vb.className = 'knopf vbk' + (this._vorOffen ? ' an' : '');
      vb.title = 'Vorschläge für heute'; vb.setAttribute('aria-label', 'Vorschläge für heute');
      vb.innerHTML = `<ha-icon icon="mdi:lightbulb-on-outline"></ha-icon>${anzahl ? `<span>${anzahl}</span>` : ''}`;
      vb.addEventListener('click', () => { this._vorOffen = !this._vorOffen; this._zeichnen(); });
      kopf.appendChild(vb);
    }
    const su = document.createElement('button'); su.className = 'knopf'; su.title = 'Suchen'; su.setAttribute('aria-label', 'Suchen'); su.innerHTML = '<ha-icon icon="mdi:magnify"></ha-icon>';
    su.addEventListener('click', () => { this._suchAn = true; this._suche = ''; this._zeichnen(); });
    kopf.appendChild(su);
    if (teil.length && !this._brett()) {
      const wa = document.createElement('button'); wa.className = 'knopf'; wa.title = 'Auswählen'; wa.setAttribute('aria-label', 'Auswählen'); wa.appendChild(fueSym('mdi:checkbox-multiple-marked-outline'));
      wa.addEventListener('click', () => this._awStart());
      kopf.appendChild(wa);
    }
    if (sicht !== 'Mein Tag' && !grpIst) {
      // Board gibt es nur ab 721 px Kartenbreite (siehe unten), schmaler wäre der Knopf ohne Wirkung
      if (this.clientWidth > 720) {
        const bo = document.createElement('button'); bo.className = 'knopf bo'; bo.textContent = this._board ? 'Liste' : 'Board';
        bo.addEventListener('click', () => { this._board = !this._board; try { localStorage.setItem('fue-listen-board', this._board ? '1' : '0'); } catch (e) { /* egal */ } this._zeichnen(); });
        kopf.appendChild(bo);
      }
      const lo = document.createElement('button'); lo.className = 'knopf'; lo.appendChild(fueSym('mdi:pencil-outline'));
      lo.title = 'Liste bearbeiten'; lo.setAttribute('aria-label', 'Liste bearbeiten');
      lo.addEventListener('click', () => { this._listMenue = this._listMenue === sicht ? null : sicht; this._leEl = null; this._sel = null; this._zeichnen(); });
      kopf.appendChild(lo);
    }
    if (this._aw) kopf = this._aw.kopf;
    out.push(kopf);
    if (this._el.abk) this._el.abk.replaceChildren(...(!this._aw && this._el.card.classList.contains('app') && this.clientWidth <= 720 ? [...kopf.children].filter((c) => c.tagName !== 'B') : []));
    const ab = this._appBanner(); if (ab) out.push(ab);
    const dt = document.createElement('div'); dt.className = 'datum';
    dt.textContent = sicht === 'Mein Tag' ? new Date().toLocaleDateString(fueLoc(), { weekday: 'long', day: 'numeric', month: 'long' }) : `${teil.filter((x) => x.it.status === 'needs_action').length} offen`;
    dt.classList.add('vor-kopf'); out.splice(out.indexOf(kopf), 0, dt);
    if (sicht === 'Mein Tag' && teil.length) out.push(this._fortschritt(teil.filter((x) => x.it.status === 'completed').length, teil.length));
    else if (sicht !== 'Mein Tag') { const ab = document.createElement('div'); ab.style.height = '14px'; out.push(ab); }
    if (vorschlaege && this._vorOffen && !this._aw) out.push(this._vorschlagBox(vorschlaege, h));
    if (!this._addBox) {
      const add = document.createElement('div'); add.className = 'add';
      const inp = fueGross(document.createElement('input')); inp.enterKeyHint = 'send';
      const ab = document.createElement('button'); ab.appendChild(fueSym('mdi:plus')); ab.setAttribute('aria-label', 'Hinzufügen');
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this._hinzu(inp); } });
      ab.addEventListener('mousedown', (e) => e.preventDefault());
      ab.addEventListener('click', () => { this._hinzu(inp); inp.focus(); });
      const opt = document.createElement('div'); opt.className = 'opt';
      const tippen = (el, fn) => {
        el.addEventListener('mousedown', (e) => e.preventDefault());
        el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
        el.addEventListener('touchend', (e) => { e.preventDefault(); e.stopPropagation(); fn(e); }, { passive: false });
        el.addEventListener('click', (e) => { e.stopPropagation(); fn(e); });
      };
      const chip = (icon) => {
        const c = document.createElement('span'); c.className = 'och';
        const i = document.createElement('ha-icon'); i.setAttribute('icon', icon);
        const t = document.createElement('span');
        c.append(i, t); return { c, t };
      };
      const menue = document.createElement('div'); menue.className = 'omen';
      const zu = () => { menue.replaceChildren(); menue.style.display = 'none'; };
      zu();
      const zeigen = (unter, eintraege) => {
        menue.replaceChildren(...eintraege.map((e) => {
          if (e === '-') { const h = document.createElement('div'); h.className = 'otr'; return h; }
          const z = document.createElement('div'); z.className = 'oit' + (e.an ? ' an' : '');
          const i = document.createElement('ha-icon'); i.setAttribute('icon', e.icon);
          const t = document.createElement('span'); t.textContent = e.text;
          z.append(i, t);
          tippen(z, () => { zu(); e.fn(); });
          return z;
        }));
        menue.style.display = 'block';
        menue.style.left = `${Math.max(0, unter.offsetLeft)}px`;
      };
      document.addEventListener('click', (e) => { if (!e.composedPath().includes(add)) zu(); });
      document.addEventListener('touchstart', (e) => { if (!e.composedPath().includes(add)) zu(); }, { passive: true });
      const cl = chip('mdi:format-list-bulleted');
      const cd = chip('mdi:calendar-blank-outline');
      const dat = document.createElement('input'); dat.type = 'date'; dat.className = 'odat'; dat.tabIndex = -1;
      dat.addEventListener('change', () => { this._addFaellig = dat.value; this._addOptZeichnen(); });
      const weg = document.createElement('span'); weg.className = 'ox'; weg.appendChild(fueSym('mdi:close')); weg.setAttribute('aria-label', 'Entfernen');
      tippen(weg, () => { this._addFaellig = ''; zu(); this._addOptZeichnen(); });
      cd.c.append(weg, dat);
      const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const wt = (d) => d.toLocaleDateString(fueLoc(), { weekday: 'long' });
      tippen(cl.c, () => {
        if (menue.style.display === 'block' && menue._art === 'l') { zu(); return; }
        const ziel = this._addZiel();
        const eig = this._listen().map((l) => ({ icon: 'mdi:format-list-bulleted', text: l, an: l === ziel, fn: () => { this._addListe = { sicht: this._sicht, k: l }; this._addOptZeichnen(); } }));
        const gl = this._geteilt().map((l) => ({ icon: 'mdi:account-multiple-outline', text: l.n, an: 'g:' + l.n === ziel, fn: () => { this._addListe = { sicht: this._sicht, k: 'g:' + l.n }; this._addOptZeichnen(); } }));
        const ek = { icon: 'mdi:cart-outline', text: this._ekName(), an: ziel === 'Einkauf', fn: () => { this._addListe = { sicht: this._sicht, k: 'Einkauf' }; this._addOptZeichnen(); } };
        zeigen(cl.c, [...eig, ...(gl.length ? ['-', ...gl] : []), '-', ek]); menue._art = 'l';
      });
      tippen(cd.c, () => {
        if (menue.style.display === 'block' && menue._art === 'd') { zu(); return; }
        const h = new Date(); const m = new Date(h); m.setDate(h.getDate() + 1);
        const mo = new Date(h); mo.setDate(h.getDate() + (((8 - h.getDay()) % 7) || 7));
        const sa = new Date(h); sa.setDate(h.getDate() + (((6 - h.getDay()) + 7) % 7 || 7));
        const setz = (d) => () => { this._addFaellig = iso(d); this._addOptZeichnen(); };
        zeigen(cd.c, [
          { icon: 'mdi:calendar-today-outline', text: `Heute (${wt(h)})`, fn: setz(h) },
          { icon: 'mdi:calendar-arrow-right', text: `Morgen (${wt(m)})`, fn: setz(m) },
          { icon: 'mdi:calendar-weekend-outline', text: `Am Wochenende (${wt(sa)})`, fn: setz(sa) },
          { icon: 'mdi:calendar-week', text: `Nächste Woche (${wt(mo)})`, fn: setz(mo) },
          { icon: 'mdi:calendar-month-outline', text: 'Datum auswählen', fn: () => { try { dat.showPicker(); } catch (x) { dat.focus(); dat.click(); } } }
        ]); menue._art = 'd';
      });
      opt.append(cl.c, cd.c);
      this._addOptZeichnen = () => {
        const ziel = this._addZiel();
        cl.t.replaceChildren(fueTitelEl(this._titel(ziel), 14));
        dat.value = this._addFaellig || '';
        cd.t.textContent = this._addFaellig ? `Fällig ${this._datum(this._addFaellig)}` : 'Fällig';
        cd.c.style.display = ziel === 'Einkauf' ? 'none' : '';
        cd.c.classList.toggle('an', !!this._addFaellig); weg.style.display = this._addFaellig ? '' : 'none';
      };
      add.appendChild(menue);
      add.append(inp, ab, opt); this._addBox = add; this._addInp = inp;
      // Feld hinter Leiste und FAB (nv): schließen bzw. nur prüfen, ob es so eines ist
      const addZu = (schliessen) => { const c = this._el.card; if (!c.classList.contains('nv')) return false; if (schliessen) c.classList.remove('eingeben'); return true; };
      inp.addEventListener('focus', () => {
        // Fokus auf dem versteckten Feld (z. B. Tastatur nach dem Zurückkehren in die App): Feld zeigen
        const c = this._el.card; if (c.classList.contains('nv') && add.classList.contains('unten')) c.classList.add('eingeben');
      });
      add.addEventListener('focusout', (e) => { if (!add.contains(e.relatedTarget)) setTimeout(() => {
        if (add.contains(this.shadowRoot.activeElement)) return;
        const card = this._el.card;
        if (card.classList.contains('nv') && !inp.value) card.classList.remove('eingeben');
      }, 120); });
      fueTastaturLeiste(add, inp, () => add.classList.contains('unten'), addZu);
      inp.addEventListener('input', () => {
        if (!inp.value) { if (this._tippBaer) { this._tippBaer.ende(); this._tippBaer = null; } return; }
        if (this._tippBaer) { this._tippBaer.update(); return; }
        if (this._tippGeprueft || fueRuhig()) return;
        this._tippGeprueft = true;
        if (fueZaehl('fue-baer-tippen')) { const arten = ['computer', 'mitlesen', 'notiz', 'lupe', 'gaense', 'pick', 'musik', 'marsch', 'turm']; const a = arten[Math.floor(Math.random() * arten.length)]; this._tippBaer = (a === 'computer' || a === 'mitlesen' ? fueTippBaer : fueTippNeu)(this.shadowRoot, add, inp, a); }
      });
      inp.addEventListener('blur', () => setTimeout(() => { if (this._tippBaer && this.shadowRoot.activeElement !== inp) { this._tippBaer.ende(); this._tippBaer = null; } this._tippGeprueft = false; }, 300));
    }
    const handy = this.clientWidth <= 720;
    const add = this._addBox;
    add.classList.toggle('unten', handy);
    this._addOptZeichnen();
    this._addInp.placeholder = handy ? `Aufgabe hinzufügen${sicht === 'Mein Tag' ? '' : ' zu ' + this._titel(sicht)}` : 'Aufgabe · z. B. „Reifen wechseln morgen 9 Uhr“';
    if (!handy) out.push(add);
    const sort = (a, b2) => ((a.m.d || '9') < (b2.m.d || '9') ? -1 : (a.m.d || '9') > (b2.m.d || '9') ? 1 : 0);
    if (this._brett()) {
      const kb = document.createElement('div'); kb.className = 'kb';
      ['Offen', 'In Arbeit', 'Warten', 'Erledigt'].forEach((c) => {
        const col = document.createElement('div'); col.className = 'col';
        const z = teil.filter((x) => (x.it.status === 'completed' ? 'Erledigt' : (x.m.s && x.m.s !== 'Erledigt' ? x.m.s : 'Offen')) === c).sort(sort);
        const ch = document.createElement('div'); ch.className = 'ch'; ch.innerHTML = '<span></span><span></span>';
        ch.children[0].textContent = c; ch.children[1].textContent = z.length; col.appendChild(ch);
        z.forEach((x) => {
          const k = document.createElement('div'); k.className = 'kc'; k.draggable = true;
          k.textContent = x.it.summary; k.appendChild(this._metaZeile(x, false));
          k.addEventListener('dragstart', (e) => e.dataTransfer.setData('text', x.it.uid));
          k.addEventListener('click', () => { this._sel = x.it.uid; this._zeichnen(); });
          col.appendChild(k);
        });
        col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('drop'); });
        col.addEventListener('dragleave', () => col.classList.remove('drop'));
        col.addEventListener('drop', (e) => {
          e.preventDefault(); col.classList.remove('drop');
          const x = teil.find((y) => y.it.uid === e.dataTransfer.getData('text')); if (!x) return;
          this._speichern(x.it, { ...x.m, s: c, x: c === 'Erledigt' ? fueIch(this._hass) : '', xt: c === 'Erledigt' ? new Date().toISOString() : '' }, { status: c === 'Erledigt' ? 'completed' : 'needs_action' });
        });
        kb.appendChild(col);
      });
      out.push(kb);
    } else {
      const offen = teil.filter((x) => x.it.status === 'needs_action');
      if (sicht === 'Mein Tag') {
        const mitternacht = new Date(); mitternacht.setHours(0, 0, 0, 0);
        const neu = (x) => (x.m.c && new Date(x.m.c) >= mitternacht ? x.m.c : '');
        offen.sort((a, b2) => (neu(b2) > neu(a) ? 1 : neu(b2) < neu(a) ? -1 : 0) || sort(a, b2));
        const hh = this._heute(); const pos = (x) => (x.m.mo && x.m.mo.d === hh ? x.m.mo.p : null);
        if (offen.some((x) => pos(x) !== null)) { const mit = offen.filter((x) => pos(x) !== null).sort((a, b2) => pos(a) - pos(b2)); const ohne = offen.filter((x) => pos(x) === null); offen.splice(0, offen.length, ...mit, ...ohne); }
      }
      const lr = this._lokalReihe && this._lokalReihe.bis > Date.now() ? this._lokalReihe.keys : null;
      if (lr) { const ix = (x) => { const i = lr.indexOf(x.it.uid); return i < 0 ? 1e6 : i; }; offen.sort((a, b2) => ix(a) - ix(b2)); }
      const fertig = teil.filter((x) => x.it.status === 'completed');
      const fr = this._frisch && Date.now() - this._frisch.t < 15000 ? this._frisch : null;
      const fi = fr ? offen.findIndex((x) => x.it.summary === fr.n && x.m.c === fr.c) : -1;
      if (fi > 0) offen.unshift(...offen.splice(fi, 1));
      offen.forEach((x) => out.push(...this._zeile(x, sicht === 'Mein Tag' || grpIst, !grpIst)));
      if (!offen.length) { const l = document.createElement('div'); l.className = 'leer'; l.textContent = sicht === 'Mein Tag' ? 'Nichts für heute geplant' : 'Alles erledigt'; out.push(l); }
      if (fertig.length) {
        const z = document.createElement('div'); z.className = 'zw'; fueTaste(z); z.setAttribute('aria-expanded', this._fertigAuf ? 'true' : 'false');
        const za = document.createElement('span'); za.className = 'anz'; za.textContent = fertig.length;
        z.append(fueSym(this._fertigAuf ? 'mdi:chevron-down' : 'mdi:chevron-right'), document.createTextNode('Erledigt'), za);
        z.addEventListener('click', () => {
          // Zu: die erledigten Zeilen klappen erst zu; auf: sie blenden beim Neuzeichnen ein (fueGleiten). Der Pfeil dreht sich.
          const auf = !this._fertigAuf;
          const los = () => { this._fertigAuf = auf; this._zeichnen(); fuePfeilDrehen(this._el.haupt.querySelector(':scope > .zw'), auf); };
          if (auf) los(); else fueAbschnittZu(z, los);
        }); out.push(z);
        if (this._fertigAuf) fertig.forEach((x) => out.push(...this._zeile(x, false)));
      }
    }
    if (handy && !alle.some((y) => y.it.uid === this._sel)) out.push(add);
    // Blatt, das gerade herunterfährt (z. B. nach dem Löschen der Aufgabe), bleibt bis zum Ende stehen
    if (this._keep && this._keep._zu && this._keep.parentNode === this._el.haupt && !out.includes(this._keep)) out.push(this._keep);
    this._ersetzen(this._el.haupt, out);
    fueFlugPruefen(this.shadowRoot, this._el.haupt, this._flug, () => { this._flug = null; });
    if (this._vorWinken) { const vb = this._el.haupt.querySelector('.vor'); if (vb) { this._vorWinken = false; requestAnimationFrame(() => fueBaerWinken(this.shadowRoot, vb)); } }
    this._el.haupt.classList.toggle('voll', handy);
    { const blatt = handy && !!this._el.haupt.querySelector(':scope > .det'); const ob = blatt ? 'none' : ''; document.documentElement.style.overscrollBehaviorY = ob; if (document.body) document.body.style.overscrollBehaviorY = ob; }
    if (sicht !== 'Mein Tag') this._ziehbar(this._el.haupt, 'y', true, (keys, uid) => this._aufgabeVerschieben(keys, uid));
    else this._ziehbar(this._el.haupt, 'y', true, (keys) => this._meinTagReihe(keys));
    const x = alle.find((y) => y.it.uid === this._sel);
    if (x && this.clientWidth > 720) {
      this._el.w.classList.add('mitdet');
      const det = this._detail(x, listen);
      if (det.parentNode !== this._el.w) this._el.w.appendChild(det);
      this._detDa = true;
    }
    this._detLage(); this._awMalen();
    if (gleiten) fueGleitAnwenden(this._gleitVor);
    this._gleitVor = null;
  }
  // Detail rechts neben den Aufgaben – bleiben daneben weniger als 420 px für die Aufgaben (schmales Fenster),
  // liegt es stattdessen über der ganzen Aufgabenspalte.
  _detLage() {
    const w = this._el && this._el.w; if (!w) return;
    if (!w.classList.contains('mitdet') || this.clientWidth <= 720) { w.classList.remove('ueber'); return; }
    const detb = this._detB || parseInt(getComputedStyle(this).getPropertyValue('--detb'), 10) || 340;
    const r = this._el.haupt.getBoundingClientRect();
    const ueber = r.width - detb - 44 < 420;
    w.classList.toggle('ueber', ueber);
    if (ueber) this.style.setProperty('--detl', `${Math.max(0, Math.round(r.left))}px`);
  }
  // Kurze Meldung unten in der Mitte, am Handy über der Leiste. false: diese Karte ist gerade nicht zu sehen.
  _hinweis(text, ms) {
    if (!this.isConnected || !this.offsetParent && !this.getClientRects().length) return false;
    let s = this.shadowRoot.querySelector('.meld');
    if (!s) { s = document.createElement('div'); s.className = 'meld'; s.setAttribute('role', 'status'); this.shadowRoot.appendChild(s); }
    s.textContent = text; s.classList.remove('zu'); s.style.animation = 'none'; void s.offsetWidth; s.style.animation = '';
    clearTimeout(this._meldUhr); this._meldUhr = setTimeout(() => { s.classList.add('zu'); this._meldUhr = setTimeout(() => s.remove(), 250); }, ms);
    return true;
  }
  _netzMalen(neu) {
    const z = this._netz;
    // neu: gerade gebauter Teil, der noch nicht im Shadow-DOM hängt (Kopf der Navigation)
    [...this.shadowRoot.querySelectorAll('.netz'), ...(neu ? neu.querySelectorAll('.netz') : [])].forEach((n) => {
      n.hidden = !z; if (!z) return;
      n.classList.toggle('off', !z.on); n.title = z.lang || '';
      n.innerHTML = `<ha-icon icon="${z.on ? 'mdi:sync' : 'mdi:cloud-off-outline'}"></ha-icon><span></span>`; n.lastChild.textContent = (n.closest('.me') && z.knapp) || z.text;
      n.onclick = z.lang ? () => fueOffline.hinweis(z.lang, 5000) : null; n.style.cursor = z.lang ? 'pointer' : '';
    });
    const me = (neu && neu.querySelector('.met')) || this.shadowRoot.querySelector('.me .met'); if (me) me.hidden = !!z;
  }
  // Wechsel der Ansicht am Handy weich: Die neue Ansicht blendet nach dem Zeichnen ein, von Anfang an schwach sichtbar,
  // damit nie ein leeres Bild steht. Die alte bleibt bis dahin voll stehen: Am echten Handy kommt der Klick bis zu
  // 0,3 s nach dem Aufsetzen, früheres Ausblenden flackert (0.20.4). Nur Deckkraft: Eine Verschiebung auf .haupt würde
  // die fest stehenden Teile darin (Eingabefeld, Detailblatt) versetzen, und der Mein-Tag-Balken soll stehen bleiben.
  _blendeEin() {
    (this._blenden || []).forEach((a) => a.cancel()); this._blenden = null;
    if (this._ohneBlende || fueRuhig() || !this._el.card.classList.contains('nv') || this.clientWidth > 720) return;
    const an = this._blenden = [this._el.haupt, this._el.abk].filter(Boolean).map((el) => el.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 240, easing: 'cubic-bezier(.2,0,.4,1)' }));
    an[0].finished.then(() => { if (this._blenden === an) this._blenden = null; }, () => {});
  }
  _leiste() {
    if (this._sicht === 'Einkauf' || !this._sel) { document.documentElement.style.overscrollBehaviorY = ''; if (document.body) document.body.style.overscrollBehaviorY = ''; }
    const card = this._el.card; const l = this._el.leiste; if (!l || !card.classList.contains('nv')) return;
    const s = this._sicht || 'Mein Tag';
    card.classList.toggle('ek', s === 'Einkauf');
    card.classList.toggle('stat', s === 'Statistik');
    l.querySelector('.fab').setAttribute('aria-label', s === 'Einkauf' ? 'Neuer Artikel' : 'Neue Aufgabe');
    const an = s === 'Mein Tag' ? 'Mein Tag' : s === 'Einkauf' ? 'Einkauf' : 'listen';
    let name = 'Listen'; try { if (an === 'listen') name = fueEmoji(this._titel(s)).rest || 'Listen'; } catch (e) { /* egal */ }
    const knoepfe = [['Mein Tag', 'mdi:white-balance-sunny', 'Mein Tag'], ['listen', s === 'Statistik' ? 'mdi:chart-box-outline' : 'mdi:format-list-bulleted', name], ['Einkauf', 'mdi:cart-outline', 'Einkauf']];
    // Die drei Knöpfe bleiben über alle Neuzeichnungen stehen; beim Wechsel wächst die Markierung am neuen Knopf auf,
    // am alten schrumpft sie. Die neue Breite wird erst nach dem ganzen Neubau gemessen, sonst rechnet der Browser das
    // Layout doppelt; die alte ist gemerkt, nur mitten in einer Bewegung wird sie gelesen
    if (!this._lbs) {
      this._lbs = knoepfe.map(([z]) => {
        const b = document.createElement('button'); b.className = 'lb'; b.append(document.createElement('ha-icon'), document.createElement('span'));
        b.addEventListener('click', () => {
          if (z === 'listen') { card.classList.add('menu'); if (this._wache) this._wache(); return; }
          card.classList.remove('eingeben'); if (this._sicht === z) return;
          this._sicht = z; this._sel = null; this._neuOffen = false; this._zeichnen();
        });
        return b;
      });
      l.firstChild.replaceChildren(...this._lbs);
    }
    const stand = `${an}|${name}`;
    if (this._lbStand !== stand) {
      const vor = this._ohneBlende ? [] : this._lbs.map((b, i) => (b._an || (this._lbBreit && !this._lbBreit[i]) ? b.getBoundingClientRect().width : (this._lbBreit || [])[i]));
      this._lbStand = stand;
      this._lbs.forEach((b, i) => {
        const [z, ic, t] = knoepfe[i];
        if (b._an) { b._an.cancel(); b._an = null; }
        b.lastChild.getAnimations().forEach((a) => a.cancel());
        b.classList.remove('geht'); b.classList.toggle('an', z === an); b.setAttribute('aria-label', z === 'listen' ? 'Listen' : t);
        if (b.firstChild.getAttribute('icon') !== ic) b.firstChild.setAttribute('icon', ic);
        b.lastChild.textContent = t;
      });
      queueMicrotask(() => {
        const breit = this._lbBreit = this._lbs.map((b) => b.getBoundingClientRect().width);
        if (fueRuhig()) return;
        this._lbs.forEach((b, i) => {
          if (!vor[i] || !breit[i] || Math.abs(vor[i] - breit[i]) < 1) return;
          const a = b._an = b.animate([{ width: `${vor[i]}px`, overflow: 'hidden' }, { width: `${breit[i]}px`, overflow: 'hidden' }], { duration: 300, easing: FUE_GLEIT });
          a.finished.then(() => { if (b._an === a) { b._an = null; b.classList.remove('geht'); } }, () => {});
          if (b.classList.contains('an')) b.lastChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 60, easing: 'ease-out', fill: 'backwards' });
          else { b.classList.add('geht'); b.lastChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-out', fill: 'forwards' }); }
        });
      });
    }
    const add = this._addBox;
    if (add && !add._leiste) {
      add._leiste = true;
      add.addEventListener('focusout', () => setTimeout(() => { if (!add.contains(this.shadowRoot.activeElement) && !(this._addInp && this._addInp.value)) card.classList.remove('eingeben'); }, 300));
    }
  }
  // Fortschritt in „Mein Tag“ (Federsprung): das Element bleibt über alle Neuzeichnungen bestehen, ein eigener Motor
  // (requestAnimationFrame) führt den angezeigten Anteil mit einer weichen Feder zum Ziel. Sie schwingt über, dabei
  // sprühen Funken an der Spitze und die Karte federt; bei 100 % flutet die Primärfarbe die Karte. Beim Öffnen läuft
  // der Balken einmal hoch, die Welle fließt nur kurz nach einer Änderung. Balken-Bären halten den Motor an (fo.halt),
  // bewegen den Balken selbst und lassen die Zahl erst am Ende umspringen. Reduzierte Bewegung: alles ohne Animation.
  _fortschritt(fertig, gesamt) {
    if (!this._fo) this._fo = this._fortBauen();
    const fo = this._fo; const ruhig = fueRuhig();
    const war = fo.el.isConnected;
    const anteil = gesamt ? Math.max(0, Math.min(1, fertig / gesamt)) : 0;
    const geaendert = fo.fertig !== fertig || fo.gesamt !== gesamt;
    if (!war) {
      // Bei 100 % gleich voll, die Flut ohne Animation; sonst siehe fueFortErscheinen
      fo.zeige = anteil; fo.tempo = 0; fo.knall = 0; fo.knallT = 0; fo.funkeBei = null; fo.leise = true; fo.tw = null; fo.zj = anteil; fo.amp = anteil >= 0.999 ? 0 : 2.2;
      if (fo.fin) this._fortFinale(fo, false, true);
      if (ruhig) fo.wab = null; else fueFortErscheinen(fo, anteil);
    }
    const vorher = fo.tw ? fo.tw.nach : war ? fo.ziel : fo.zj;
    const altF = fo.fertig || 0; fo.fertig = fertig; fo.gesamt = gesamt; fo.ziel = anteil;
    if (war && fertig > altF) fo.funkeBei = anteil;
    // Neuer Stand: das Ziel gleitet weich (langsam an, langsam aus) dorthin, die Feder folgt
    if (!ruhig && Math.abs(anteil - vorher) > 1e-6) { const von = fo.zj === undefined ? fo.zeige : fo.zj; fo.tw = { von, nach: anteil, t0: performance.now(), d: 600 + 600 * Math.abs(anteil - von) }; }
    fo.el.setAttribute('aria-valuemax', String(gesamt)); fo.el.setAttribute('aria-valuenow', String(fertig));
    const offen = gesamt - fertig;
    const text = () => this._fortText(fo, `${fertig} von ${gesamt} erledigt`, offen ? `noch ${offen} offen` : 'alles geschafft', war && !ruhig);
    if (fo.halt && war) { if (geaendert) fo.textNach = text; } else { fo.textNach = null; text(); }
    if (!ruhig && war && geaendert) fueFortFliessen(fo, 3200);
    if (ruhig && !fo.halt) fo.zeige = anteil;
    this._fortStart();
    return fo.el;
  }
  _fortBauen() {
    const el = document.createElement('div'); el.className = 'fort';
    el.innerHTML = '<div class="flut"></div><div class="fz"><b><span></span></b><span class="rest"><ha-icon class="ziel-ic" icon="mdi:party-popper"></ha-icon><span></span></span></div><div class="wl"><svg aria-hidden="true"><path class="tr" fill="none" stroke-linecap="round"/><path class="ak" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path class="pp" fill="none" stroke-linecap="round"/></svg><div class="funken"></div></div>';
    el.setAttribute('role', 'progressbar'); el.setAttribute('aria-valuemin', '0');
    const fo = { el, svg: el.querySelector('svg'), ak: el.querySelector('.ak'), tr: el.querySelector('.tr'), pp: el.querySelector('.pp'), b: el.querySelector('b'), rest: el.querySelector('.rest > span'), ic: el.querySelector('.ziel-ic'), flut: el.querySelector('.flut'), funken: el.querySelector('.funken'),
      zeige: 0, ziel: 0, tempo: 0, amp: 0, ampZ: 0, phase: 0, fliessBis: 0, knall: 0, fin: false, halt: false, delle: null, raf: 0, W: 0, funkeBei: null, textNach: null, leise: false, fliessAb: 0, vIst: 0, wab: null, uhr: null, knallT: 0, tw: null, zj: undefined };
    if (window.ResizeObserver) new ResizeObserver((e) => { const w = e[0].contentRect.width; if (w && w !== fo.W) { fo.W = w; this._fortMalen(fo); } }).observe(fo.svg);
    return fo;
  }
  _fortText(fo, txt, rest, blenden) {
    // Alter Text blendet nach oben aus, der neue kommt kurz danach von unten (kein harter Wechsel)
    const ueber = (sp, neu, dy) => {
      if (sp.textContent === neu) return;
      if (!blenden || !sp.textContent) { sp.textContent = neu; return; }
      const alt = sp.cloneNode(true); alt.className = 'alt'; alt.style.left = `${sp.offsetLeft}px`; alt.style.top = `${sp.offsetTop}px`;
      sp.parentNode.appendChild(alt); const weg = () => alt.remove();
      alt.animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: `translateY(${-dy}px)` }], { duration: 220, easing: 'ease-out', fill: 'forwards' }).finished.then(weg, weg);
      setTimeout(weg, 800);
      sp.textContent = neu;
      sp.animate([{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: 'translateY(0)' }], { duration: 380, delay: 150, easing: 'ease-out', fill: 'backwards' });
    };
    ueber(fo.b.firstChild, txt, 5); ueber(fo.rest, rest, 3);
  }
  _fortStart() {
    const fo = this._fo; if (!fo || fo.raf) return;
    let last = performance.now();
    const bild = (jetzt) => {
      fo.raf = 0;
      if (!fo.el.isConnected) return;
      const dt = Math.min(0.064, Math.max(0, (jetzt - last) / 1000)); last = jetzt;
      const ruhig = fueRuhig();
      if (fo.wab) fueFortTick(fo.wab);
      if (!fo.halt) {
        if (ruhig) { fo.zeige = fo.ziel; fo.tempo = 0; fo.tw = null; fo.zj = fo.ziel; } else if (fo.wab && fo.wab.ein) {
          fo.zeige = fo.wab.z; fo.tempo = fo.wab.v; fo.zj = fo.wab.zj;
        } else {
          // Das Ziel gleitet mit ease-in-out (fo.tw), die Feder folgt ihm: läuft sanft an und pendelt sich in gut 1 s ein
          let zj = fo.ziel;
          if (fo.tw) { const p = Math.min(1, (jetzt - fo.tw.t0) / fo.tw.d); zj = fo.tw.von + (fo.tw.nach - fo.tw.von) * fueFortGleiten(p); if (p >= 1) fo.tw = null; }
          fo.zj = zj; [fo.zeige, fo.tempo] = fueFortFeder(fo.zeige, fo.tempo, zj, dt);
        }
      } else { fo.tw = null; fo.zj = fo.zeige; }
      const z = Math.max(0, Math.min(1, fo.zeige));
      fo.ampZ = z >= 0.999 ? 0 : 2.2;
      fo.amp = ruhig ? fo.ampZ : fo.amp + (fo.ampZ - fo.amp) * (1 - Math.exp(-dt / 0.16));
      if (fo.wab) {
        // nach dem Erscheinen: Weg der Welle aus der gemeinsamen Uhr (fueFortErscheinen)
        const t = fo.wab.tau;
        fo.phase = fo.wab.p0 + fueWabWeg(t); fo.vIst = ruhig ? 0 : fueWabTempo(t);
        if (ruhig || t >= FUE_WAB.D) { fo.wab = null; fo.vIst = 0; }
      } else {
        // Welle: läuft in 0,5 s weich an und in der letzten Sekunde weich aus, das Tempo folgt geglättet
        const glatt = (u) => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
        const vZ = ruhig ? 0 : 22 * glatt((jetzt - fo.fliessAb) / 500) * glatt((fo.fliessBis - jetzt) / 1000);
        fo.vIst = ruhig ? 0 : fo.vIst + (vZ - fo.vIst) * (1 - Math.exp(-dt / 0.12));
        fo.phase += dt * fo.vIst;
      }
      // Spitze schwillt in 0,14 s an und klingt weich ab
      if (fo.knallT) { const t = (jetzt - fo.knallT) / 1000; fo.knall = t < 0.14 ? Math.sin(t / 0.14 * Math.PI / 2) : Math.exp(-(t - 0.14) / 0.22); if (t > 0.14 && fo.knall < 0.01) { fo.knall = 0; fo.knallT = 0; } }
      if (fo.funkeBei !== null && fo.zeige >= fo.funkeBei - 0.003) {
        fo.funkeBei = null;
        if (!ruhig && fo.ziel < 0.999) {
          fo.knallT = jetzt; this._fortFunken(fo, z * fo.W - 2, 10, 7, false);
          fo.el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.008,.982)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 600, easing: 'ease-in-out' });
        }
      }
      const fin = fo.ziel >= 0.999 && fo.zeige >= 0.995;
      if (fin && !fo.fin) this._fortFinale(fo, true, fo.leise);
      else if (!fin && fo.fin && fo.ziel < 0.999) this._fortFinale(fo, false);
      this._fortMalen(fo);
      // Stand merken, falls gleich eine neue Karte übernimmt
      if (fo.uhr && fo.uhr.el === fo.el && !(fo.wab && fo.wab.ein)) { fo.uhr.z = fo.zeige; fo.uhr.v = fo.tempo; fo.uhr.a = fo.ziel; fo.uhr.ein = false; if (!fo.wab) { fo.uhr.tau = 99; fo.uhr.p0 = (fo.phase - fueWabWeg(FUE_WAB.D)) % 18; } }
      const ruht = !fo.halt && Math.abs(fo.zeige - fo.ziel) < 0.0005 && Math.abs(fo.tempo) < 0.003 && jetzt > fo.fliessBis && fo.knall < 0.01 && !fo.knallT && !fo.tw && !fo.wab && fo.vIst < 0.05 && Math.abs(fo.amp - fo.ampZ) < 0.02;
      if (ruht) { fo.zeige = fo.ziel; fo.tempo = 0; fo.knall = 0; fo.amp = fo.ampZ; fo.vIst = 0; fo.leise = false; this._fortMalen(fo); return; }
      fo.raf = requestAnimationFrame(bild);
    };
    fo.raf = requestAnimationFrame(bild);
  }
  _fortMalen(fo) {
    let W = fo.W; if (!W && fo.el.isConnected) W = fo.W = fo.svg.getBoundingClientRect().width;
    if (!W) return;
    const z = Math.max(0, Math.min(1, fo.zeige)); const Y = 10; const A = fo.amp; const R = 2.5; const G = 4;
    const yAn = (x) => { let y = Y - A * Math.sin(2 * Math.PI * (x - 3 - fo.phase) / 18); if (fo.delle) y += fo.delle.t * Math.exp(-(((x - fo.delle.x) / 16) ** 2)); return y; };
    const welle = (x0, x1) => { let d = ''; for (let x = x0; ; x += 1.5) { const xx = Math.min(x, x1); d += (d ? 'L' : 'M') + xx.toFixed(1) + ' ' + yAn(xx).toFixed(2); if (xx >= x1) break; } return d; };
    const xa = z * W; const ende = Math.max(R, z < 0.999 ? xa - G / 2 - R : W - R);
    fo.ak.setAttribute('d', z > 0.002 ? welle(R, ende) : '');
    const t0 = Math.max(R, xa + G / 2 + R);
    fo.tr.setAttribute('d', z < 0.999 && t0 <= W - R ? `M${t0.toFixed(1)} ${Y}L${(W - R).toFixed(1)} ${Y}` : '');
    // Spitze: ein Punkt, der beim Aufprall kurz anschwillt
    fo.pp.setAttribute('d', fo.knall > 0.02 && z > 0.002 ? `M${ende.toFixed(1)} ${yAn(ende).toFixed(2)}l0.01 0` : '');
    fo.pp.style.strokeWidth = 5 + 6 * fo.knall;
  }
  _fortFunken(fo, x, y, n, gross) {
    if (fueRuhig()) return;
    const farben = ['#ff5449', '#f5c542', '#4f9a5b', '#4f8fe0', '#ff6e9c', '#f08a4b'];
    const formen = ['<circle cx="5" cy="5" r="4.2"/>', '<path d="M5 0Q5.9 4.1 10 5Q5.9 5.9 5 10Q4.1 5.9 0 5Q4.1 4.1 5 0Z"/>', '<rect x="0" y="3" width="10" height="4" rx="2"/>'];
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i'); const gr = (gross ? 10 : 8) + Math.random() * 5;
      s.style.cssText = `left:${x - gr / 2}px;top:${y - gr / 2}px;width:${gr}px;height:${gr}px`;
      s.innerHTML = `<svg viewBox="0 0 10 10" style="display:block;width:100%;height:100%;overflow:visible;fill:${farben[i % farben.length]}">${formen[i % 3]}</svg>`;
      fo.funken.appendChild(s);
      const w = (i / n) * Math.PI * 2 + Math.random() * 0.6 - Math.PI / 2; const dist = (gross ? 40 : 24) + Math.random() * (gross ? 50 : 20);
      const dx = Math.cos(w) * dist; const dy = Math.sin(w) * dist * 0.8; const weg = () => s.remove();
      s.animate([{ transform: 'translate(0,0) scale(.3) rotate(0)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${dx}px,${dy}px) scale(1) rotate(${(Math.random() * 300) | 0}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${dx * 1.18}px,${dy * 1.18 + 6}px) scale(.2) rotate(${(Math.random() * 400) | 0}deg)`, opacity: 0 }], { duration: (gross ? 900 : 700) + Math.random() * 220, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' }).finished.then(weg, weg);
      setTimeout(weg, 1500);
    }
  }
  // 100 %: die Primärfarbe flutet von der Spitze aus die Karte, Konfetti, Partyhupe neben „alles geschafft“
  _fortFinale(fo, an, leise) {
    const still = fueRuhig() || leise;
    fo.fin = an; fo.el.classList.toggle('fin', an); fo.el.classList.toggle('voll', an);
    fo.flut.getAnimations().forEach((a) => a.cancel()); fo.ic.getAnimations().forEach((a) => a.cancel());
    if (!an) {
      if (!still) fo.flut.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-in-out' });
      fo.flut.style.opacity = '0'; return;
    }
    fo.flut.style.opacity = '1';
    if (still) return;
    const r = fo.el.getBoundingClientRect(); const sr = fo.svg.getBoundingClientRect();
    const x = sr.right - r.left - 2; const y = sr.top - r.top + 10; const R = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) + 4;
    fo.flut.animate([{ clipPath: `circle(0px at ${x}px ${y}px)`, opacity: 0 }, { opacity: 1, offset: 0.35 }, { clipPath: `circle(${R}px at ${x}px ${y}px)`, opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.4,0,.2,1)' });
    this._fortFunken(fo, sr.width - 2, 10, 16, true);
    fo.el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.015,.975)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 700, easing: 'ease-in-out' });
    fo.ic.animate([{ transform: 'scale(.4) rotate(-60deg)', opacity: 0 }, { transform: 'scale(1.1) rotate(6deg)', opacity: 1, offset: 0.6 }, { transform: 'scale(1) rotate(0)', opacity: 1 }], { duration: 680, delay: 350, easing: 'ease-in-out', fill: 'both' });
  }
  _metaZeile(x, mitListe) {
    const mt = document.createElement('div'); mt.className = 'mt'; const h = this._heute();
    const add = (txt, cls, icon, titel) => { const s = document.createElement('span'); if (icon) s.appendChild(fueSym(icon)); if (txt) s.appendChild(document.createTextNode(txt)); if (cls) s.className = cls; if (titel) { s.title = titel; s.setAttribute('aria-label', titel); } mt.appendChild(s); };
    if (x.it.status === 'completed' && x.m.x) add(fueWer(this._hass, x.m));
    if (x.m.day === h) add('Mein Tag', '', 'mdi:white-balance-sunny');
    if (x.m.d) add(this._datum(x.m.d), x.m.d < h && x.it.status === 'needs_action' ? 'rot' : '', 'mdi:calendar-blank-outline');
    if (x.m.r) add(this._datum(x.m.r), '', 'mdi:bell-outline');
    if (x.m.sub.length) add(`${x.m.sub.filter((s) => s[1]).length}/${x.m.sub.length}`, '', 'mdi:checkbox-marked-circle-outline');
    if (mitListe) add(x.m.l || '', '', x.k && x.k.startsWith('g:') ? 'mdi:account-multiple-outline' : '');
    if (x.m.no) add('', 'nt', 'mdi:note-text-outline', 'Notiz');
    if ((x.m.f || []).length) add(String(x.m.f.length), '', 'mdi:paperclip', 'Dateien');
    if (x.m.q === 'ha') { const s = document.createElement('span'); s.className = 'vonha'; const i = document.createElement('ha-icon'); i.setAttribute('icon', 'mdi:home-assistant'); s.append(i, document.createTextNode('von HA')); mt.appendChild(s); }
    if (x.it.status === 'needs_action') {
      const mk = (cls, ic, txt) => { const s = document.createElement('span'); s.className = cls; const i = document.createElement('ha-icon'); i.setAttribute('icon', ic); s.append(i, document.createTextNode(txt)); mt.appendChild(s); };
      const sp = this._sperre(x);
      if (sp.offen.length || sp.unbekannt) mk('lock', 'mdi:lock-outline', 'wartet auf: ' + [...sp.offen.map((f) => f.name), ...(sp.unbekannt ? [`${sp.unbekannt} ${sp.unbekannt > 1 ? 'Aufgaben' : 'Aufgabe'}`] : [])].join(', '));
      else if (this._bereit && this._bereit[x.it.uid] > Date.now()) mk('bereit', 'mdi:lock-open-variant-outline', 'bereit');
      const w = this._warten(x).length; if (w) mk('wart', 'mdi:arrow-right-bold', `${w} ${w > 1 ? 'warten' : 'wartet'} darauf`);
    }
    if (x.it.haengt) mt.appendChild(fueWartet());
    return mt;
  }
  _zeile(x, mitListe, sortierbar) {
    const ziehbar = (sortierbar || !mitListe) && x.it.status === 'needs_action';
    const e = document.createElement('div'); e.className = 't' + (x.it.uid === this._sel ? ' sel' : '') + (x.it.status === 'completed' ? ' ok' : '');
    const cb = document.createElement('div'); cb.className = 'cb';
    const haken = '<svg width="13" height="13" viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    if (!this._abhaken) this._abhaken = new Set();
    const laeuft = this._abhaken.has(x.it.uid);
    if (x.it.status === 'completed' || laeuft) { e.classList.add('ok'); cb.innerHTML = haken; }
    if (laeuft) e.classList.add('tick');
    const gesp = this._gesperrt(x);
    this._warGesp = this._warGesp || new Set(); this._bereit = this._bereit || {};
    if (gesp) { e.classList.add('gesperrt'); this._warGesp.add(x.it.uid); }
    else if (this._warGesp.has(x.it.uid)) { this._warGesp.delete(x.it.uid); if (x.it.status === 'needs_action') { this._bereit[x.it.uid] = Date.now() + 5000; setTimeout(() => this._bald(), 5100); } }
    let hinEl = null;
    cb.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (this._abhaken.has(x.it.uid)) return;
      if (x.it.status !== 'completed' && this._gesperrt(x) && this._trotz !== x.it.uid) {
        fueHaptik('warning'); e.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 250 });
        if (hinEl) { hinEl.parentNode.classList.add('hinw'); clearTimeout(hinEl._t); hinEl._t = setTimeout(() => hinEl.parentNode && hinEl.parentNode.classList.remove('hinw'), 6000); }
        return;
      }
      this._trotz = null;
      const fertig = x.it.status !== 'completed';
      const daten = () => this._speichern(x.it, { ...x.m, s: fertig ? 'Erledigt' : 'Offen', x: fertig ? fueIch(this._hass) : '', xt: fertig ? new Date().toISOString() : '' }, { status: fertig ? 'completed' : 'needs_action' });
      if (!fertig) { fueHaptik('light'); daten(); return; }
      fueHaptik('success');
      this._abhaken.add(x.it.uid);
      const uid = x.it.uid; const zst = (z) => { (this._abZ = this._abZ || new Map()).set(uid, z); };
      const akt = () => { const w = this._abW && this._abW.get(uid); return w && w.isConnected ? w : (e.parentNode || e); };
      const fertigMachen = () => { zst('zu'); fueZuklappen(akt()).then(() => daten().finally(() => { this._abhaken.delete(uid); this._abZ.delete(uid); if (this._abW) this._abW.delete(uid); this._bald(); })); };
      if (!fueRuhig() && fueZaehl('fue-baer-ab')) {
        // In „Mein Tag“ mit sichtbarem Balken wird etwa jede zweite Abhak-Szene zum Balken-Bären; die Zeile hakt dann
        // wie ohne Bär ab und der Bär kümmert sich um den Balken.
        const fo = this._fo; const fr = this._sicht === 'Mein Tag' && fo && fo.el.isConnected ? fo.el.getBoundingClientRect() : null;
        if (fr && fr.width && fr.top >= 0 && fr.bottom <= window.innerHeight && Math.random() < 0.5) {
          fueBaerBalken(this.shadowRoot, this, FUE_BALKEN_ARTEN[Math.floor(Math.random() * FUE_BALKEN_ARTEN.length)], fo.gesamt ? Math.min(1, (fo.fertig + 1) / fo.gesamt) : 1);
        } else {
          let getickt = false; const tick = () => { if (getickt) return; getickt = true; e.classList.add('ok', 'tick'); cb.innerHTML = haken; };
          fueBaerAbhaken(this.shadowRoot, e.parentNode || e, e, tick).then(fertigMachen, fertigMachen);
          return;
        }
      }
      e.classList.add('ok', 'tick'); cb.innerHTML = haken;
      setTimeout(() => { zst('raus'); (akt().querySelector(':scope > .t') || e).classList.add('raus'); }, 200);
      setTimeout(fertigMachen, 260);
    });
    const tt = document.createElement('div'); tt.className = 'tt'; tt.textContent = x.it.summary; tt.appendChild(this._metaZeile(x, mitListe));
    if (this._aw && !laeuft) return [this._awReihe(x.it.uid, e.className, x.it.summary, tt)];
    fueTaste(tt);
    fueTaste(cb, 'checkbox', x.it.status === 'completed'); cb.setAttribute('aria-label', x.it.summary);
    const heuteAn = x.m.day === this._heute();
    const so = document.createElement('span'); so.className = 'sonne' + (heuteAn ? ' an' : '');
    so.appendChild(fueSym('mdi:white-balance-sunny')); so.title = heuteAn ? 'Aus „Mein Tag“ entfernen' : 'Zu „Mein Tag“ hinzufügen'; so.setAttribute('aria-label', so.title); so.setAttribute('role', 'button');
    so.addEventListener('click', (ev) => { ev.stopPropagation(); fueHaptik('light'); this._speichern(x.it, { ...x.m, day: heuteAn ? '' : this._heute() }); });
    if (!mitListe && x.it.status === 'needs_action') e.append(cb, tt, so); else e.append(cb, tt);
    if (ziehbar) {
      const g = document.createElement('span'); g.className = 'griff'; g.innerHTML = '<ha-icon icon="mdi:drag"></ha-icon>'; g.setAttribute('aria-label', 'Verschieben');
      g.addEventListener('click', (ev) => ev.stopPropagation());
      e.appendChild(g);
    }
    const wr = document.createElement('div'); wr.className = 'wr'; wr.dataset.uid = x.it.uid;
    if (laeuft) { (this._abW = this._abW || new Map()).set(x.it.uid, wr); const z = this._abZ && this._abZ.get(x.it.uid); if (z) e.classList.add('raus'); if (z === 'zu') wr.style.display = 'none'; }
    if (ziehbar) { wr.classList.add('sort'); wr.dataset.key = x.it.uid; }
    if (gesp) {
      const sp2 = this._sperre(x); hinEl = document.createElement('div'); hinEl.className = 'hin';
      const hi = document.createElement('ha-icon'); hi.setAttribute('icon', 'mdi:lock-outline');
      const ht = document.createElement('span'); ht.textContent = sp2.offen.length ? `Erst „${sp2.offen.map((f) => f.name).join('“, „')}“ erledigen` : 'Erst die anderen Aufgaben erledigen';
      const hb = document.createElement('button'); hb.textContent = 'Trotzdem erledigen';
      hb.addEventListener('click', (ev) => { ev.stopPropagation(); this._trotz = x.it.uid; wr.classList.remove('hinw'); cb.click(); });
      hinEl.append(hi, ht, hb);
    }
    const fl = this._flug;
    if (fl && fl.phase !== 'fertig' && x.it.status === 'needs_action' && x.it.summary === fl.n && x.m.c === fl.c) { wr.classList.add('wartet'); wr.dataset.flug = '1'; }
    const bg = document.createElement('div'); bg.className = 'wbg';
    const links = document.createElement('span'); links.className = 'wl'; links.append(fueSym('mdi:white-balance-sunny'), document.createTextNode(x.m.day === this._heute() ? 'aus Mein Tag' : 'Mein Tag'));
    const rechts = document.createElement('button'); rechts.className = 'wd'; rechts.textContent = 'Löschen';
    rechts.addEventListener('click', (ev) => { ev.stopPropagation(); this._offenWisch = null; this._sel = null; fueZuklappen(this._wrVon(x.it.uid) || wr); this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid }); });
    bg.append(links, rechts); wr.append(bg, e);
    if (hinEl) wr.appendChild(hinEl);
    if (this._offenWisch === x.it.uid) { e.style.transform = 'translateX(-96px)'; bg.classList.add('rot'); }
    let x0 = null, y0 = 0, dx = 0, wisch = false;
    e.addEventListener('touchstart', (ev) => { if (ev.target.closest && ev.target.closest('.griff')) { x0 = null; return; } const t = ev.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; wisch = false; e.style.transition = 'none'; }, { passive: true });
    e.addEventListener('touchmove', (ev) => {
      if (x0 === null) return;
      const t = ev.touches[0]; const ddx = t.clientX - x0; const ddy = t.clientY - y0;
      if (!wisch && Math.abs(ddx) > 12 && Math.abs(ddx) > Math.abs(ddy) * 1.5) wisch = true;
      if (!wisch) return;
      dx = ddx + (this._offenWisch === x.it.uid ? -96 : 0);
      bg.classList.toggle('rot', dx < 0); bg.classList.toggle('gruen', dx > 0);
      e.style.transform = `translateX(${Math.max(-140, Math.min(140, dx))}px)`;
    }, { passive: true });
    e.addEventListener('touchend', () => {
      if (x0 === null) return; x0 = null;
      e.style.transition = 'transform .18s';
      if (!wisch) return;
      e._wischte = true; setTimeout(() => { e._wischte = false; }, 350);
      if (dx > 80) {
        e.style.transform = '';
        this._offenWisch = null;
        const nm = { ...x.m, day: x.m.day === this._heute() ? '' : this._heute() };
        this._rausKlappen(x, nm); this._speichern(x.it, nm);
      } else if (dx < -60) {
        e.style.transform = 'translateX(-96px)'; this._offenWisch = x.it.uid;
      } else { e.style.transform = ''; if (this._offenWisch === x.it.uid) this._offenWisch = null; }
      if (!e.style.transform) setTimeout(() => { if (!e.style.transform) bg.classList.remove('rot', 'gruen'); }, 200);
    });
    e.addEventListener('touchcancel', () => {
      if (x0 === null) return; x0 = null;
      e.style.transition = 'transform .18s';
      e.style.transform = this._offenWisch === x.it.uid ? 'translateX(-96px)' : '';
      if (!e.style.transform) setTimeout(() => { if (!e.style.transform) bg.classList.remove('rot', 'gruen'); }, 200);
    });
    // langer Druck (Handy) bzw. Rechtsklick: Kontextmenü (_kontext). Bewegung > 8 px bricht ab (Wischen, Scrollen);
    // Griff und Haken behalten ihre eigene Bedienung. Android schickt nach dem langen Druck selbst ein contextmenu und
    // beim Loslassen einen Klick an das, was dann unter dem Finger liegt – deshalb bleibt das Menü gesperrt, bis der
    // Finger weg ist, und das touchend unterdrückt den Klick.
    let lp = null, lx = 0, ly = 0;
    const lpStop = () => { if (lp) { clearTimeout(lp); lp = null; } };
    const lang = () => { lpStop(); if (e._lang) return; e._lang = true; this._kontext(x, e, true); };
    const los = (ev) => {
      lpStop(); e._finger = false;
      if (!e._lang) return;
      if (ev.cancelable) ev.preventDefault();
      setTimeout(() => { e._lang = false; this._kmSperre = false; }, 80);
    };
    e.addEventListener('touchstart', (ev) => {
      if (ev.touches.length !== 1 || (ev.target.closest && ev.target.closest('.griff, .cb'))) return;
      lx = ev.touches[0].clientX; ly = ev.touches[0].clientY; lpStop(); e._finger = true; e._lang = false;
      lp = setTimeout(lang, 480);
    }, { passive: true });
    e.addEventListener('touchmove', (ev) => { if (lp && (Math.abs(ev.touches[0].clientX - lx) > 8 || Math.abs(ev.touches[0].clientY - ly) > 8)) lpStop(); }, { passive: true });
    e.addEventListener('touchend', los); e.addEventListener('touchcancel', los);
    e.addEventListener('contextmenu', (ev) => {
      ev.preventDefault(); if (this._zieht) return;
      if (e._finger) { if (!(ev.target.closest && ev.target.closest('.griff, .cb'))) lang(); return; }
      this._kontext(x, e, false);
    });
    e.addEventListener('click', (ev) => {
      if (e._wischte || e._lang || this._gezogenBis > Date.now()) return;
      if (this._offenWisch) { this._offenWisch = null; this._zeichnen(); return; }
      if ((ev.ctrlKey || ev.metaKey || ev.shiftKey) && !this._suchAn) { this._awStart([x.it.uid]); return; }
      this._sel = this._sel === x.it.uid ? null : x.it.uid; this._zeichnen();
    });
    if (this._sel === x.it.uid && this.clientWidth <= 720) { this._detDa = true; return [wr, this._detail(x, this._listen())]; }
    return [wr];
  }
  // Kontextmenü einer Aufgabe: die Zeile hebt sich ab, der Rest wird abgedunkelt, darunter (oder darüber, wenn unten kein
  // Platz ist) ein Menü – zuerst immer Mein Tag, dann Fälligkeit als Chips, Erledigt, Verschieben (aufklappbar), Bearbeiten, Text kopieren,
  // Löschen (zweiter Tipp bestätigt). Schließen: daneben tippen oder Escape.
  // Rahmen der Kontextmenüs (Aufgabe, Schritt): die Zeile hebt sich als Kopie ab, der Rest wird abgedunkelt.
  // rand: Kopie seitlich breiter mit Innenabstand, für Zeilen ohne eigenen (Schritte im Detail).
  _kmRahmen(zeile, gesperrt, rand = 0) {
    this._kontextZu();
    this._kmSperre = !!gesperrt;
    clearTimeout(this._kmSperreT); if (gesperrt) this._kmSperreT = setTimeout(() => { this._kmSperre = false; }, 8000);
    fueHaptik('medium');
    const b0 = zeile.getBoundingClientRect();
    const rect = rand ? { left: b0.left - rand, right: b0.right + rand, top: b0.top, bottom: b0.bottom, width: b0.width + 2 * rand, height: b0.height } : b0;
    const sc = document.createElement('div'); sc.className = 'km-s';
    const kl = zeile.cloneNode(true); kl.classList.add('km-z'); kl.classList.remove('sel', 'sort');
    Object.assign(kl.style, { left: rect.left + 'px', top: rect.top + 'px', width: rect.width + 'px', height: rect.height + 'px', transform: '' });
    if (rand) Object.assign(kl.style, { paddingLeft: rand + 'px', paddingRight: rand + 'px', boxSizing: 'border-box' });
    const mn = document.createElement('div'); mn.className = 'km'; mn.setAttribute('role', 'menu');
    const zu = () => this._kontextZu();
    const frei = (ev) => { ev.stopPropagation(); if (this._kmSperre) { ev.preventDefault(); return false; } return true; };
    const knopf = (icon, text, f, cls = '') => {
      const b = document.createElement('button'); b.className = 'kmb ' + cls; b.setAttribute('role', 'menuitem');
      b.innerHTML = `<ha-icon icon="${icon}"></ha-icon><span></span>`; b.querySelector('span').textContent = text;
      b.addEventListener('click', (ev) => { if (frei(ev)) f(b); }); return b;
    };
    const zeigen = () => {
      sc.addEventListener('click', (ev) => { if (frei(ev)) zu(); });
      sc.addEventListener('contextmenu', (ev) => { ev.preventDefault(); if (!this._kmSperre) zu(); });
      mn.addEventListener('contextmenu', (ev) => ev.preventDefault());
      (this._el.card || this.shadowRoot).append(sc, kl, mn);
      this._km = { sc, kl, mn, esc: (ev) => { if (ev.key === 'Escape') zu(); } };
      document.addEventListener('keydown', this._km.esc);
      const zt = this._kontextLage(rect, mn);
      requestAnimationFrame(() => { kl.style.top = zt + 'px'; sc.classList.add('auf'); kl.classList.add('auf'); mn.classList.add('auf'); });
    };
    return { rect, kl, mn, zu, frei, knopf, zeigen };
  }
  _kontext(x, zeile, gesperrt) {
    const { rect, kl, mn, zu, frei, knopf, zeigen } = this._kmRahmen(zeile, gesperrt);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const h = new Date(); const mo = new Date(h); mo.setDate(h.getDate() + 1);
    const nw = new Date(h); nw.setDate(h.getDate() + (((8 - h.getDay()) % 7) || 7));
    const m = this._kopie(x.m); const offen = x.it.status === 'needs_action';
    const tag = m.day === this._heute();
    mn.appendChild(knopf('mdi:white-balance-sunny', tag ? 'Aus „Mein Tag“ entfernen' : 'Zu „Mein Tag“ hinzufügen', () => { zu(); fueHaptik('light'); const nm = { ...m, day: tag ? '' : this._heute() }; this._rausKlappen(x, nm); this._speichern(x.it, nm); }));
    if (offen) {
      const tr0 = document.createElement('div'); tr0.className = 'kmt'; mn.appendChild(tr0);
      const lb = document.createElement('div'); lb.className = 'kml'; lb.textContent = 'Fällig';
      const ch = document.createElement('div'); ch.className = 'kmc';
      [['mdi:calendar-today', 'Heute', iso(h)], ['mdi:calendar-arrow-right', 'Morgen', iso(mo)], ['mdi:calendar-week', 'Nächste Woche', iso(nw)], ...(m.d ? [['mdi:calendar-remove-outline', 'Kein Datum', '']] : [])]
        .forEach(([ic, t, v]) => {
          const b = document.createElement('button'); if (v && m.d === v) b.className = 'an';
          b.innerHTML = `<ha-icon icon="${ic}"></ha-icon><span></span>`; b.querySelector('span').textContent = t;
          b.addEventListener('click', (ev) => { if (!frei(ev)) return; fueHaptik('light'); zu(); const nm = { ...m, d: v }; this._rausKlappen(x, nm); this._speichern(x.it, nm); });
          ch.appendChild(b);
        });
      const tr = document.createElement('div'); tr.className = 'kmt';
      mn.append(lb, ch, tr);
    }
    mn.appendChild(knopf(offen ? 'mdi:check-circle-outline' : 'mdi:restore', offen ? 'Erledigt' : 'Wieder öffnen', () => { zu(); const cb = zeile.querySelector('.cb'); if (cb) cb.click(); }));
    const ll = [...this._listen().map((l) => [l, l]), ...this._geteilt().map((l) => ['g:' + l.n, l.n + ' (geteilt)']), ...(this._config.einkauf && offen ? [['@einkauf', '🛒 Einkaufsliste']] : [])];
    const uw = document.createElement('div'); uw.className = 'kmu'; uw.hidden = true;
    ll.forEach(([v, t]) => {
      const b = knopf(v === x.k ? 'mdi:check' : 'mdi:format-list-bulleted', t, () => { zu(); if (v !== x.k) { this._rausKlappen(x, x.m, v); this._umziehen(x, this._kopie(x.m), v); } }, v === x.k ? 'akt' : '');
      uw.appendChild(b);
    });
    const vb = knopf('mdi:folder-move-outline', 'Verschieben nach …', (b) => { uw.hidden = !uw.hidden; b.classList.toggle('offen', !uw.hidden); this._kontextLage(rect, mn, kl); });
    const pf = document.createElement('ha-icon'); pf.className = 'pf'; pf.setAttribute('icon', 'mdi:chevron-right'); vb.appendChild(pf);
    mn.append(vb, uw);
    if (!this._suchAn) mn.appendChild(knopf('mdi:checkbox-multiple-marked-outline', 'Auswählen', () => { zu(); this._awStart([x.it.uid]); }));
    mn.appendChild(knopf('mdi:pencil-outline', 'Bearbeiten', () => { zu(); this._sel = x.it.uid; this._zeichnen(); }));
    mn.appendChild(knopf('mdi:content-copy', 'Text kopieren', () => { zu(); try { navigator.clipboard.writeText(x.it.summary); fueHaptik('light'); } catch (e2) { /* egal */ } }));
    const tr2 = document.createElement('div'); tr2.className = 'kmt'; mn.appendChild(tr2);
    mn.appendChild(knopf('mdi:trash-can-outline', 'Löschen', (b) => {
      if (b.dataset.sicher !== '1') { b.dataset.sicher = '1'; b.querySelector('span').textContent = 'Sicher?'; fueHaptik('warning'); return; }
      zu(); fueZuklappen(this._wrVon(x.it.uid)); this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid });
    }, 'rot'));
    zeigen();
  }
  _kontextLage(rect, mn, kl) {
    // unter der Zeile, sonst darüber; passt beides nicht, rückt die Zeile so weit nach oben, dass Zeile + Menü passen
    // (wie bei iOS); erst wenn auch das nicht reicht, scrollt das Menü
    const vh = window.innerHeight, vw = window.innerWidth;
    mn.style.maxHeight = '';
    const hoch = mn.offsetHeight, br = mn.offsetWidth;
    const unten = vh - rect.bottom - 12, oben = rect.top - 12;
    let zt = rect.top, top;
    if (unten >= hoch + 8) top = rect.bottom + 8;
    else if (oben >= hoch + 8) top = rect.top - 8 - hoch;
    else {
      zt = Math.max(12, vh - 12 - hoch - 8 - rect.height);
      top = zt + rect.height + 8;
      if (top + hoch > vh - 12) mn.style.maxHeight = (vh - 12 - top) + 'px';
    }
    if (kl) kl.style.top = zt + 'px';
    const left = Math.min(Math.max(12, rect.left + 8), vw - 12 - br);
    mn.style.left = left + 'px'; mn.style.top = top + 'px';
    mn.style.transformOrigin = `${Math.min(br - 20, Math.max(20, rect.left + rect.width / 2 - left))}px ${top > zt ? 0 : mn.offsetHeight}px`;
    return zt;
  }
  _kontextZu() {
    const k = this._km; if (!k) return; this._km = null;
    document.removeEventListener('keydown', k.esc);
    k.sc.classList.remove('auf'); k.kl.classList.remove('auf'); k.mn.classList.remove('auf');
    setTimeout(() => { k.sc.remove(); k.kl.remove(); k.mn.remove(); }, 200);
  }
  _blattZu(d, v = 0, dy = 0) {
    const fertig = () => { this._sel = null; this._zeichnen(); };
    if (!d || !d.isConnected || getComputedStyle(d).position !== 'fixed' || matchMedia('(prefers-reduced-motion: reduce)').matches) { fertig(); return; }
    if (d._zu) return; d._zu = true;
    const h = this._el.haupt; const rest = Math.max(1, d.offsetHeight - dy);
    let ms = 320, kurve = 'cubic-bezier(.3,0,.2,1)';
    if (v > 0.15) { ms = Math.round(Math.max(220, Math.min(380, (rest / v) * 1.8))); const y1 = Math.min(1, (0.25 * v * ms) / rest); kurve = `cubic-bezier(.25,${y1.toFixed(3)},.4,1)`; }
    d.style.willChange = 'transform'; d.style.transition = `transform ${ms}ms ${kurve}`; d.classList.add('zu');
    if (h) { h.style.setProperty('--zugms', ms + 'ms'); h.style.setProperty('--zugkurve', kurve); }
    requestAnimationFrame(() => { d.style.transform = 'translate3d(0,100%,0)'; if (h) h.style.setProperty('--zug', '1'); });
    setTimeout(() => {
      fertig();
      d.style.transform = ''; d.style.transition = ''; d.style.willChange = ''; d.classList.remove('zu'); d._zu = false;
      if (h) { h.style.removeProperty('--zug'); h.style.removeProperty('--zugms'); h.style.removeProperty('--zugkurve'); }
    }, ms + 20);
  }
  _detail(x, listen) {
    if (this._keepDet && this._keepDet._uid === x.it.uid) { if (!this._laeuft) this._keepDet._update(x); return this._keepDet; }
    const d = document.createElement('div'); d.className = 'det'; d._uid = x.it.uid;
    const zu = document.createElement('button'); zu.className = 'dzu'; zu.innerHTML = '<ha-icon icon="mdi:close"></ha-icon>'; zu.setAttribute('aria-label', 'Schließen');
    zu.addEventListener('click', () => this._blattZu(d));
    const dg = document.createElement('div'); dg.className = 'dgriff'; dg.title = 'Breite ziehen';
    dg.addEventListener('pointerdown', (ev) => {
      ev.preventDefault(); try { dg.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
      dg.classList.add('zieht');
      const mv = (m) => { const b = Math.max(260, Math.min(Math.round(window.innerWidth * 0.7), Math.round(window.innerWidth - m.clientX))); this._detB = b; this.style.setProperty('--detb', b + 'px'); this._detLage(); };
      const up = () => { dg.classList.remove('zieht'); dg.removeEventListener('pointermove', mv); dg.removeEventListener('pointerup', up); dg.removeEventListener('pointercancel', up); if (this._detB) fueMerk('fue-listen-detb', String(this._detB)); };
      dg.addEventListener('pointermove', mv); dg.addEventListener('pointerup', up); dg.addEventListener('pointercancel', up);
    });
    d.append(zu, dg);
    const griff = document.createElement('div'); griff.className = 'dhandle'; griff.setAttribute('aria-hidden', 'true');
    let y0 = null, dy = 0, vy = 0, yl = 0, tl = 0, raf = 0;
    const malen = () => { raf = 0; d.style.transform = dy ? `translate3d(0,${dy}px,0)` : ''; const h = this._el.haupt; if (h) h.style.setProperty('--zug', String(Math.min(1, dy / Math.max(1, d.offsetHeight)))); };
    griff.addEventListener('pointerdown', (e) => { y0 = e.clientY; yl = e.clientY; tl = performance.now(); dy = 0; vy = 0; d.style.transition = 'none'; d.style.willChange = 'transform'; try { griff.setPointerCapture(e.pointerId); } catch (er) { /* egal */ } });
    griff.addEventListener('pointermove', (e) => {
      if (y0 === null) return;
      const t = performance.now(); if (t > tl) vy = 0.7 * vy + 0.3 * ((e.clientY - yl) / (t - tl)); yl = e.clientY; tl = t;
      const roh = e.clientY - y0; dy = roh > 0 ? roh : -Math.min(24, Math.sqrt(-roh) * 3);
      if (!raf) raf = requestAnimationFrame(malen);
    });
    const los = () => {
      if (y0 === null) return; y0 = null; cancelAnimationFrame(raf); raf = 0;
      const h = this._el.haupt;
      if (dy > 110 || (vy > 0.45 && dy > 20)) {
        this._blattZu(d, Math.max(0, vy), dy);
      } else { d.style.transition = 'transform .32s cubic-bezier(.34,1.56,.64,1)'; d.style.transform = ''; d.style.willChange = ''; dy = 0; if (h) h.style.removeProperty('--zug'); }
    };
    griff.addEventListener('pointerup', los); griff.addEventListener('pointercancel', los);
    d.prepend(griff);
    const m = this._kopie(x.m);
    const sp = (extra) => this._speichern(x.it, m, extra);
    const icon = (i) => { const e = document.createElement('ha-icon'); e.setAttribute('icon', i); return e; };
    const lbl = (t) => { const l = document.createElement('div'); l.className = 'dl'; l.textContent = t; return l; };
    const iso = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    const kopf = document.createElement('div'); kopf.className = 'dkopf';
    const dcb = document.createElement('div'); dcb.className = 'cb dcb';
    const dhin = document.createElement('div'); dhin.className = 'dhin';
    dcb.addEventListener('click', () => {
      const fertig = x.it.status !== 'completed';
      if (fertig && this._gesperrt(x) && !dhin.classList.contains('an')) {
        fueHaptik('warning'); dhin.textContent = 'Wartet noch auf andere Aufgaben. Nochmal tippen zum Erledigen'; dhin.classList.add('an');
        clearTimeout(dhin._t); dhin._t = setTimeout(() => dhin.classList.remove('an'), 4000); return;
      }
      dhin.classList.remove('an');
      fueHaptik(fertig ? 'success' : 'light');
      Object.assign(m, { s: fertig ? 'Erledigt' : 'Offen', x: fertig ? fueIch(this._hass) : '', xt: fertig ? new Date().toISOString() : '' });
      sp({ status: fertig ? 'completed' : 'needs_action' });
    });
    // Titel als mitwachsendes Feld (bis 3 Zeilen), damit lange Titel nicht abgeschnitten werden; Enter speichert, keine Zeilenumbrüche
    const titel = fueGross(document.createElement('textarea')); titel.className = 'titel'; titel.rows = 1; titel.value = x.it.summary;
    titel.setAttribute('enterkeyhint', 'done'); titel.setAttribute('aria-label', 'Titel');
    const tHoehe = () => { if (window.CSS && CSS.supports('field-sizing', 'content')) return; titel.style.height = 'auto'; if (titel.scrollHeight) titel.style.height = titel.scrollHeight + 'px'; };
    titel._hoehe = tHoehe; requestAnimationFrame(tHoehe);
    titel.addEventListener('input', () => { if (/[\r\n]/.test(titel.value)) titel.value = titel.value.replace(/\s*[\r\n]+\s*/g, ' '); tHoehe(); });
    titel.addEventListener('change', () => { if (titel.value.trim()) sp({ rename: titel.value.trim() }); });
    titel.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); titel.blur(); } });
    kopf.append(dcb, titel); d.append(kopf, dhin);
    const sbox = document.createElement('div'); sbox.className = 'sbox';
    const zeilen = document.createElement('div');
    // Schritte: Text antippen = direkt bearbeiten (Enter/Wegtippen speichert, Esc verwirft, leer = löschen).
    // Handler suchen ihren Schritt per Objekt, nicht per Index, damit Löschen/Ändern einzelner Zeilen ohne
    // Neubau der Liste geht (ein Neubau während eines Tipps würde den Tipp auf Häkchen/✕ verschlucken).
    // Kommt während der Bearbeitung ein Update, wird die Liste erst danach neu aufgebaut.
    // Der Text wird erst beim Antippen bearbeitbar: so bleibt der lange Druck (Handy) bzw. Rechtsklick frei für das
    // Menü des Schritts, ohne dass Android vorher ein Wort markiert und die Tastatur öffnet. Ab zwei Schritten
    // lassen sie sich am Griff rechts in eine andere Reihenfolge ziehen.
    const bearbeitet = () => zeilen.contains(d.getRootNode().activeElement);
    // Abhaken mit derselben Haken-Animation wie bei Aufgaben (Klasse tick nur beim Neubau direkt danach)
    const sAbhaken = (s) => { const j = m.sub.indexOf(s); if (j < 0) return; s[1] = s[1] ? 0 : 1; fueHaptik(s[1] ? 'success' : 'light'); zeilen._tick = s[1] ? s : null; schritte(); sp(); };
    // Entfernen: Zeile klappt zu, statt dass die Schritte darunter springen
    const sZu = (r) => { zeilen._halt = (zeilen._halt || 0) + 1; fueZuklappen(r).then(() => { r.remove(); zeilen._halt--; if (!zeilen._halt && zeilen._spaeter && !bearbeitet()) schritte(); }); };
    const sWeg = (s, r) => { const j = m.sub.indexOf(s); if (j < 0) return; m.sub.splice(j, 1); sZu(r); sp(); };
    // Schritt wird eigene Aufgabe: gleiche Liste, „Mein Tag“ wie die Aufgabe, sonst leer; steht oben wie jede neue Aufgabe.
    // Die Zeile zeigt kurz „Als Aufgabe angelegt“ und klappt dann zu.
    const sBefoerdern = (s, r) => {
      const j = m.sub.indexOf(s); if (j < 0 || !s[0]) return;
      const c = new Date().toISOString();
      const nm = { l: m.l || '', tg: [], day: m.day === this._heute() ? m.day : '', d: '', r: '', rn: 0, s: 'Offen', sub: [], no: '', c, cp: fueIch(this._hass) };
      // erst die Zeile umstellen und die Aufgabe ohne den Schritt speichern, dann die neue Aufgabe anlegen: ein
      // Update dazwischen baut die Schritte so nicht mit dem alten Stand neu auf
      m.sub.splice(j, 1); fueHaptik('success');
      const ht = document.createElement('span'); ht.className = 'stx'; ht.textContent = 'Als Aufgabe angelegt';
      r.className = 'sub raufgabe'; r.replaceChildren(icon('mdi:arrow-up-circle-outline'), ht);
      zeilen._halt = (zeilen._halt || 0) + 1;
      setTimeout(() => fueZuklappen(r).then(() => { zeilen._halt--; if (zeilen._halt) return; if (bearbeitet()) zeilen._spaeter = true; else schritte(); }), 900);
      sp();
      this._nachOben = { ent: x.e, n: s[0], c, t: Date.now() };
      this._svc('todo', 'add_item', { entity_id: x.e, item: s[0], description: '⚙ ' + JSON.stringify(this._fuerEnt(nm, x.e)) }, { oben: true });
    };
    const schritte = () => {
      zeilen._spaeter = false;
      const mehr = m.sub.length > 1;
      const zr = m.sub.map((s, i) => {
        const r = document.createElement('div'); r.className = 'sub' + (s[1] ? ' ok' : '') + (mehr ? ' sort' : '') + (s === zeilen._tick ? ' tick' : ''); r.dataset.key = String(i); r._s = s;
        const c = document.createElement('div'); c.className = 'cb';
        if (s[1]) c.innerHTML = '<svg width="10" height="10" viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" stroke="#fff" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        c.addEventListener('click', () => sAbhaken(s));
        const t = document.createElement('span'); t.className = 'stx'; t.textContent = s[0]; t.tabIndex = 0;
        t.setAttribute('role', 'textbox'); t.setAttribute('aria-label', 'Schritt bearbeiten');
        const editierbar = () => {
          if (t.isContentEditable) return;
          try { t.contentEditable = 'plaintext-only'; } catch (e) { t.contentEditable = 'true'; }
          if (t.contentEditable !== 'plaintext-only') t.contentEditable = 'true';
          t.setAttribute('autocapitalize', 'sentences'); t.spellcheck = true; t.setAttribute('enterkeyhint', 'done');
        };
        // Schreibmarke an die getippte Stelle (sonst ans Ende), falls der Browser sie nicht schon gesetzt hat
        const marke = (ev) => {
          const wz = t.getRootNode(); const sel = wz.getSelection ? wz.getSelection() : document.getSelection();
          if (sel && sel.rangeCount && t.contains(sel.anchorNode)) return;
          let p = null;
          try {
            if (ev && document.caretPositionFromPoint) { const q = document.caretPositionFromPoint(ev.clientX, ev.clientY, { shadowRoots: [wz] }); if (q && t.contains(q.offsetNode)) p = [q.offsetNode, q.offset]; }
            if (ev && !p && document.caretRangeFromPoint) { const q = document.caretRangeFromPoint(ev.clientX, ev.clientY); if (q && t.contains(q.startContainer)) p = [q.startContainer, q.startOffset]; }
            const ds = document.getSelection(); if (p) ds.collapse(p[0], p[1]); else { ds.selectAllChildren(t); ds.collapseToEnd(); }
          } catch (e) { /* egal */ }
        };
        const bearbeiten = (ev) => { editierbar(); if (d.getRootNode().activeElement !== t) t.focus(); marke(ev); };
        let alt = s[0], abbruch = false;
        t.addEventListener('focus', () => { editierbar(); alt = s[0]; abbruch = false; });
        t.addEventListener('click', (ev) => { if (r._lang || this._km) return; bearbeiten(ev); });
        // Rechtsklick (auch Strg+Klick am Mac) soll das Menü öffnen, nicht vorher den Text zum Bearbeiten fokussieren
        t.addEventListener('mousedown', (ev) => { if ((ev.button === 2 || ev.ctrlKey) && d.getRootNode().activeElement !== t) ev.preventDefault(); });
        t.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); t.blur(); } else if (e.key === 'Escape') { e.preventDefault(); abbruch = true; t.blur(); }
        });
        t.addEventListener('beforeinput', (e) => { if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') { e.preventDefault(); t.blur(); } });
        t.addEventListener('blur', () => {
          t.removeAttribute('contenteditable');
          const v = abbruch ? alt : (t.textContent || '').replace(/\s*\n\s*/g, ' ').trim();
          let j = m.sub.indexOf(s); if (j < 0) j = m.sub.findIndex((z) => z[0] === alt);
          if (j >= 0 && !v) { m.sub.splice(j, 1); sZu(r); fueHaptik('light'); sp(); } else {
            t.textContent = v || alt;
            if (j >= 0 && v !== m.sub[j][0]) { m.sub[j][0] = v; sp(); }
          }
          if (zeilen._spaeter) setTimeout(() => { if (!bearbeitet() && !zeilen._halt) schritte(); }, 350);
        });
        const xx = document.createElement('button'); xx.className = 'x'; xx.setAttribute('aria-label', 'Schritt entfernen'); xx.appendChild(icon('mdi:close'));
        xx.addEventListener('click', () => sWeg(s, r));
        r.append(c, t, xx);
        if (mehr) {
          const g = document.createElement('span'); g.className = 'griff'; g.appendChild(icon('mdi:drag')); g.setAttribute('aria-label', 'Schritt verschieben');
          r.appendChild(g);
        }
        // Menü: langer Druck (Handy) bzw. Rechtsklick, wie bei Aufgaben. Beim Bearbeiten bleibt das Menü des
        // Browsers (Rechtschreibung, Einfügen). Griff, Haken und ✕ behalten ihre eigene Bedienung.
        const menue = (gesperrt) => {
          const { zu, knopf, mn, zeigen } = this._kmRahmen(r, gesperrt, 12);
          if (!s[1]) mn.appendChild(knopf('mdi:arrow-up-circle-outline', 'Zur Aufgabe machen', () => { zu(); sBefoerdern(s, r); }));
          mn.appendChild(knopf(s[1] ? 'mdi:restore' : 'mdi:check-circle-outline', s[1] ? 'Wieder öffnen' : 'Erledigt', () => { zu(); sAbhaken(s); }));
          mn.appendChild(knopf('mdi:pencil-outline', 'Bearbeiten', () => { zu(); bearbeiten(null); }));
          mn.appendChild(knopf('mdi:content-copy', 'Text kopieren', () => { zu(); try { navigator.clipboard.writeText(s[0]); fueHaptik('light'); } catch (e2) { /* egal */ } }));
          const tr = document.createElement('div'); tr.className = 'kmt'; mn.appendChild(tr);
          mn.appendChild(knopf('mdi:trash-can-outline', 'Löschen', (b) => {
            if (b.dataset.sicher !== '1') { b.dataset.sicher = '1'; b.querySelector('span').textContent = 'Sicher?'; fueHaptik('warning'); return; }
            zu(); sWeg(s, r);
          }, 'rot'));
          zeigen();
        };
        const frei = (ev) => !(ev.target.closest && ev.target.closest('.griff, .cb, .x'));
        let lp = null, lx = 0, ly = 0;
        const lpStop = () => { if (lp) { clearTimeout(lp); lp = null; } };
        const lang = () => { lpStop(); if (r._lang) return; r._lang = true; menue(true); };
        r.addEventListener('touchstart', (ev) => {
          if (ev.touches.length !== 1 || !frei(ev) || d.getRootNode().activeElement === t) return;
          lx = ev.touches[0].clientX; ly = ev.touches[0].clientY; lpStop(); r._finger = true; r._lang = false;
          lp = setTimeout(lang, 480);
        }, { passive: true });
        r.addEventListener('touchmove', (ev) => { if (lp && (Math.abs(ev.touches[0].clientX - lx) > 8 || Math.abs(ev.touches[0].clientY - ly) > 8)) lpStop(); }, { passive: true });
        const los = (ev) => {
          lpStop(); r._finger = false;
          if (!r._lang) return;
          if (ev.cancelable) ev.preventDefault();
          setTimeout(() => { r._lang = false; this._kmSperre = false; }, 80);
        };
        r.addEventListener('touchend', los); r.addEventListener('touchcancel', los);
        r.addEventListener('contextmenu', (ev) => {
          if (d.getRootNode().activeElement === t) return;
          ev.preventDefault(); if (this._zieht) return;
          if (r._finger) { if (frei(ev)) lang(); return; }
          menue(false);
        });
        return r;
      });
      // neuer Schritt (auch von anderen): wächst auf, das Feld „Schritt hinzufügen“ und der Rest des Blatts rücken mit
      const alt = zeilen._gebaut ? new Set([...zeilen.children].map((r) => r._s && r._s[0])) : null;
      zeilen.replaceChildren(...zr);
      if (alt) zr.forEach((r) => { if (!alt.has(r._s[0])) fueAufklappen(r); });
      zeilen._gebaut = true; zeilen._tick = null;
      if (mehr) {
        // neue Reihenfolge aus den Zeilen selbst (je Zeile ihr Schritt-Objekt), nicht aus Indizes
        this._ziehbar(zeilen, 'y', true, () => {
          const neu = [...zeilen.querySelectorAll(':scope > .sort')].map((o) => o._s).filter((z) => m.sub.includes(z));
          m.sub.splice(0, m.sub.length, ...neu, ...m.sub.filter((z) => !neu.includes(z)));
          schritte(); sp();
        }, null, false);
      }
    };
    schritte();
    const nsr = document.createElement('div'); nsr.className = 'sub neu';
    const ns = fueGross(document.createElement('input')); ns.placeholder = 'Schritt hinzufügen'; ns.enterKeyHint = 'next';
    nsr.append(icon('mdi:plus'), ns);
    if (this._entwurf && this._entwurf.uid === x.it.uid) ns.value = this._entwurf.t;
    ns.addEventListener('input', () => { this._entwurf = { uid: x.it.uid, t: ns.value }; });
    ns.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const v = ns.value.trim(); if (!v) { ns.blur(); return; }
        m.sub.push([v, 0]); ns.value = ''; this._entwurf = null; schritte(); sp();
      } else if (e.key === 'Escape') { ns.value = ''; this._entwurf = null; ns.blur(); }
    });
    sbox.append(zeilen, nsr); d.appendChild(sbox);
    const tgl = document.createElement('div'); tgl.className = 'tgl';
    const tag = document.createElement('button'); tag.className = 'tk sonnig';
    tag.append(icon('mdi:white-balance-sunny'), document.createTextNode('Mein Tag'));
    tag.addEventListener('click', () => { fueHaptik('light'); m.day = m.day === this._heute() ? '' : this._heute(); ui(); sp(); });
    tgl.append(tag); d.appendChild(tgl);
    const g2 = document.createElement('div'); g2.className = 'dg2';
    const sel = document.createElement('select');
    const lw = document.createElement('div'); lw.append(lbl('Liste'), sel);
    sel.addEventListener('change', () => this._umziehen(x, m, sel.value));
    const fsel = document.createElement('select');
    const fdat = document.createElement('input'); fdat.type = 'date'; fdat.className = 'vers'; fdat.tabIndex = -1;
    fdat.addEventListener('change', () => { m.d = fdat.value; ui(); sp(); });
    const fw = document.createElement('div'); fw.className = 'mitvers'; fw.append(lbl('Fällig'), fsel, fdat);
    g2.append(lw, fw); d.appendChild(g2);
    const rsel = document.createElement('select');
    const rdat = document.createElement('input'); rdat.type = 'datetime-local'; rdat.className = 'vers'; rdat.tabIndex = -1;
    const rSetz = (v) => { m.r = v; m.rn = 0; m.rp = v ? this._person() : ''; if (v && !m.d) m.d = v.slice(0, 10); ui(); sp(); };
    rdat.addEventListener('change', () => rSetz(rdat.value ? rdat.value.slice(0, 16) + ':00' : ''));
    const rw = document.createElement('div'); rw.className = 'mitvers'; const ohnePush = fueOhnePush(this._hass, this._person());
    rw.append(lbl(ohnePush ? 'Erinnerung' : 'Erinnerung (Push an dein Handy)'), rsel, rdat);
    if (ohnePush) {
      const oh = document.createElement('div'); oh.className = 'ohnep';
      oh.append(fueSym('mdi:cellphone-off', 18), fueText('span', '', 'Kein Handy verbunden: Die Erinnerung steht dann nur unter „Benachrichtigungen“ in Home Assistant. Für Push die Home-Assistant-App installieren und das Handy deiner Person zuordnen.'));
      rw.appendChild(oh);
    }
    d.appendChild(rw);
    const picker = (inp) => { try { inp.showPicker(); } catch (e) { inp.focus(); inp.click(); } };
    const optionen = (s, liste, akt) => {
      s.replaceChildren(...liste.map(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; if (v === akt) o.selected = true; return o; }));
    };
    fsel.addEventListener('change', () => {
      const v = fsel.value;
      if (v === '?') { optionen(fsel, fsel._liste, m.d || ''); fdat.value = m.d || ''; picker(fdat); return; }
      m.d = v; ui(); sp();
    });
    rsel.addEventListener('change', () => {
      const v = rsel.value;
      if (v === '?') { optionen(rsel, rsel._liste, m.r || ''); rdat.value = m.r ? m.r.slice(0, 16) : ''; picker(rdat); return; }
      rSetz(v);
    });
    const meinRef = this._ref(x);
    const abW = document.createElement('div'); abW.className = 'abh';
    const such = document.createElement('input'); such.className = 'abs'; such.placeholder = '+ Aufgabe suchen …';
    const tref = document.createElement('div');
    const lblW = lbl('Darauf warten'); const wW = document.createElement('div'); wW.className = 'abh';
    d.append(lbl('Wartet auf'), abW, such, tref, lblW, wW);
    const haengtAb = (r, ziel, t = 0) => { if (t > 25) return false; const y = this._aufgaben().find((z) => this._ref(z) === r); return !!y && (y.m.nach || []).some((n) => n === ziel || haengtAb(n, ziel, t + 1)); };
    // Vorschläge, sobald das Feld den Fokus hat: leer zuerst offene Aufgaben aus derselben Liste, beim Tippen gefiltert
    // über alle Listen. Ein Tipp auf einen Vorschlag hält den Fokus im Feld (pointerdown), danach schließt die Liste.
    const treffer = () => {
      const q = such.value.trim().toLowerCase(); tref.replaceChildren();
      if (d.getRootNode().activeElement !== such) return;
      const kand = this._aufgaben().filter((y) => y.it.status === 'needs_action' && this._ref(y) !== meinRef && !(m.nach || []).includes(this._ref(y)) && !haengtAb(this._ref(y), meinRef) && (!q || y.it.summary.toLowerCase().includes(q)));
      if (!q) kand.sort((a, b2) => (b2.k === x.k) - (a.k === x.k));
      kand.slice(0, 6).forEach((y) => {
        const b = document.createElement('button'); b.className = 'abv'; b.append(icon('mdi:format-list-bulleted'), document.createTextNode(y.it.summary));
        const sm = document.createElement('small'); sm.textContent = this._titel(y.k); b.appendChild(sm);
        b.addEventListener('pointerdown', (ev) => ev.preventDefault()); b.addEventListener('mousedown', (ev) => ev.preventDefault());
        b.addEventListener('click', () => { fueHaptik('light'); m.nach = [...(m.nach || []), this._ref(y)]; such.value = ''; tref.replaceChildren(); ui(); sp(); such.blur(); });
        tref.appendChild(b);
      });
    };
    such.addEventListener('input', treffer);
    such.addEventListener('focus', treffer);
    such.addEventListener('blur', () => tref.replaceChildren());
    such.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); such.value = ''; such.blur(); } });
    const chip = (txt, ok, weg) => { const c = document.createElement('span'); c.className = 'abc' + (ok ? ' ok' : ''); c.appendChild(document.createTextNode(txt)); const xx = document.createElement('button'); xx.setAttribute('aria-label', 'Entfernen'); xx.appendChild(icon('mdi:close')); xx.addEventListener('click', weg); c.appendChild(xx); return c; };
    d._abh = () => {
      abW.replaceChildren(...(m.nach || []).map((r) => { const f = this._findRef(r); const txt = !f ? 'gelöscht' : f.unbekannt || f.fremd ? 'Aufgabe einer anderen Person' : f.name; return chip(txt, !!f && !f.unbekannt && !f.offen, () => { m.nach = m.nach.filter((z) => z !== r); ui(); sp(); }); }));
      const wl = this._warten(x); lblW.style.display = wl.length ? '' : 'none'; wW.style.display = wl.length ? '' : 'none';
      wW.replaceChildren(...wl.map((y) => chip(y.it.summary, false, () => this._speichern(y.it, { ...y.m, nach: (y.m.nach || []).filter((z) => z !== meinRef) }))));
    };
    d.appendChild(lbl('Notiz'));
    const notiz = this._notiz(m, sp, () => x.it.summary); d.appendChild(notiz);
    const dateien = this._dateien(d, () => x, m); d.appendChild(dateien);
    const fuss = document.createElement('div'); fuss.className = 'dfuss';
    const info = document.createElement('span');
    const del = document.createElement('button'); del.className = 'eweg'; del.setAttribute('aria-label', 'Aufgabe löschen'); del.title = 'Aufgabe löschen';
    del.appendChild(icon('mdi:trash-can-outline'));
    fueSicherKnopf(del, () => {
      // Handy: Blatt fährt herunter, die Zeile klappt dabei zu; am PC verschwindet das Detail wie bisher
      fueZuklappen(this._wrVon(x.it.uid));
      if (d.isConnected && getComputedStyle(d).position === 'fixed') this._blattZu(d); else this._sel = null;
      this._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid });
    });
    fuss.append(info, del); d.appendChild(fuss);
    const ui = () => {
      const h = new Date(); const mo = new Date(h); mo.setDate(h.getDate() + 1);
      const nw = new Date(h); nw.setDate(h.getDate() + (((8 - h.getDay()) % 7) || 7));
      const sa = new Date(h); sa.setDate(h.getDate() + (((6 - h.getDay()) + 7) % 7 || 7));
      const wt = (dt) => dt.toLocaleDateString(fueLoc(), { weekday: 'short' });
      const ok = x.it.status === 'completed';
      kopf.classList.toggle('ok', ok);
      dcb.innerHTML = ok ? '<svg width="13" height="13" viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '';
      tag.classList.toggle('an', m.day === this._heute());
      const ll = [...listen.map((l) => [l, l]), ...this._geteilt().map((l) => ['g:' + l.n, l.n + ' (geteilt)']), ...(this._config.einkauf ? [['@einkauf', '🛒 Einkaufsliste']] : [])];
      optionen(sel, ll, x.k);
      const fl = [['', 'Kein Datum'], [iso(h), `Heute (${wt(h)})`], [iso(mo), `Morgen (${wt(mo)})`], [iso(sa), `Am Wochenende (${wt(sa)})`], [iso(nw), `Nächste Woche (${wt(nw)})`]];
      if (m.d && !fl.some(([v]) => v === m.d)) fl.push([m.d, this._datum(m.d)]);
      fl.push(['?', 'Datum auswählen …']);
      fsel._liste = fl; optionen(fsel, fl, m.d || ''); fsel.classList.toggle('leer', !m.d);
      const t9 = (dt) => `${iso(dt)}T09:00:00`;
      const spaeter = new Date(h.getTime() + 3 * 3600000); spaeter.setMinutes(0, 0, 0);
      const rl = [['', 'Keine Erinnerung']];
      if (spaeter.getDate() === h.getDate() && spaeter.getHours() <= 21) rl.push([`${iso(spaeter)}T${String(spaeter.getHours()).padStart(2, '0')}:00:00`, `Heute später (${String(spaeter.getHours()).padStart(2, '0')}:00)`]);
      rl.push([t9(mo), `Morgen (${wt(mo)} 09:00)`], [t9(nw), `Nächste Woche (${wt(nw)} 09:00)`]);
      if (m.r && !rl.some(([v]) => v === m.r)) rl.push([m.r, this._datum(m.r)]);
      rl.push(['?', 'Datum und Uhrzeit …']);
      rsel._liste = rl; optionen(rsel, rl, m.r || ''); rsel.classList.toggle('leer', !m.r);
      const wer = m.cp && this._hass.states[m.cp] ? this._hass.states[m.cp].attributes.friendly_name : '';
      const c = m.c ? new Date(m.c) : null;
      info.textContent = c && !isNaN(c) ? `Erstellt ${c.toLocaleDateString(fueLoc(), { day: 'numeric', month: 'short' })}${wer ? ' · ' + wer : ''}` : '';
      if (d._abh) d._abh();
    };
    ui();
    [sel, fsel, rsel].forEach((w) => fueWahl(w, this.shadowRoot));
    let tAus = null;
    const tast = (mm) => {
      if (!d.isConnected) { if (d._warDa && tAus) { tAus(); tAus = null; } return; }
      d._warDa = true;
      const blatt = this.clientWidth <= 720 && d.parentNode && d.parentNode.classList.contains('haupt');
      const u = blatt ? (mm.unten || 0) : 0;
      d.style.bottom = u ? u + 'px' : ''; d.style.maxHeight = u ? Math.max(180, mm.sicht - 56) + 'px' : '';
      d.style.borderBottomLeftRadius = d.style.borderBottomRightRadius = u ? '28px' : '';
      const ak = d.getRootNode().activeElement;
      if (u && ak && d.contains(ak) && ak.matches('input:not(.vers),textarea,[contenteditable]')) requestAnimationFrame(() => ak.scrollIntoView({ block: ak === such ? 'start' : 'center' }));
    };
    tAus = fueTastatur.an(tast);
    d.addEventListener('focusin', (e) => {
      if (this.clientWidth > 720 || !e.target.matches('input:not(.vers),textarea,[contenteditable]')) return;
      const t = e.target; const wo = t === such ? 'start' : 'center';
      [320, 700].forEach((ms) => setTimeout(() => { if (d.getRootNode().activeElement === t) t.scrollIntoView({ block: wo, behavior: 'smooth' }); }, ms));
    });
    d._update = (nx) => {
      x = nx; const f = this._kopie(nx.m); const altSub = m.sub;
      Object.keys(m).forEach((k) => delete m[k]); Object.assign(m, f);
      // Schritte unverändert (meist das Echo der eigenen Änderung): Zeilen stehen lassen, sonst bricht ihre Animation ab
      if (altSub && JSON.stringify(altSub) === JSON.stringify(m.sub || [])) m.sub = altSub;
      else if (bearbeitet() || zeilen._halt) zeilen._spaeter = true; else schritte();
      if (d.getRootNode().activeElement !== titel && titel.value !== nx.it.summary) { titel.value = nx.it.summary; titel._hoehe(); }
      if (notiz._sync) notiz._sync();
      dateien._malen();
      ui();
      d.querySelectorAll('.wahlk').forEach((b) => b._sync && b._sync());
    };
    return d;
  }
  // Dateien an der Aufgabe (custom_components/todo_app/files.py). Die Integration legt sie ab und trägt sie selbst in den
  // ⚙-Block ein (f: [{i, n, s, t}]); die Karte lädt hoch, zeigt und entfernt nur. Nur mit Verbindung. Laufende Uploads
  // (this._hoch) überleben das Schließen der Aufgabe.
  _dateien(d, akt, m) {
    const box = document.createElement('div'); box.className = 'anhb';
    const lb = document.createElement('div'); lb.className = 'dl'; lb.textContent = 'Dateien';
    const l = document.createElement('div'); l.className = 'anh';
    const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.className = 'vers'; inp.tabIndex = -1; inp.setAttribute('aria-hidden', 'true');
    const grenze = () => (fueKA(this._hass.states[this._config.konfig]) || {}).dateien;
    const uid = d._uid; this._hoch = this._hoch || [];
    const nehmen = (fl) => { const x = akt(); if (fl.length) this._hochladen(x.e, uid, [...fl], m.f || [], grenze()); };
    inp.addEventListener('change', () => { nehmen(inp.files); inp.value = ''; });
    const zeile = (bild, name, unter, fehler) => {
      const z = document.createElement('div'); z.className = 'az';
      const ab = document.createElement('div'); ab.className = 'ab'; ab.appendChild(fueSym(bild, 22));
      const t = document.createElement('div'); t.className = 'at'; const b = document.createElement('b'); b.textContent = name; const s = document.createElement('span'); s.textContent = unter;
      if (fehler) s.className = 'f';
      t.append(b, s); z.append(ab, t); return z;
    };
    const knopf = (bild, titel, f) => { const b = document.createElement('button'); b.className = 'ak'; b.title = titel; b.setAttribute('aria-label', titel); b.appendChild(fueSym(bild, 20)); b.addEventListener('click', (ev) => { ev.stopPropagation(); f(); }); return b; };
    const gesagt = new Map();
    const datei = (f) => {
      const z = zeile(fueDateiSymbol(f.t), f.n, fueGroesse(f.s)); z.tabIndex = 0; z.setAttribute('role', 'button');
      // Meldung in der Zeile selbst, unter dem Dateinamen; bleibt, wenn die Zeilen dabei neu gebaut werden
      const zeigen = (zz) => { const g = gesagt.get(f.i); const s = zz.querySelector('.at span'); s.textContent = g ? g.text : fueGroesse(f.s); s.classList.toggle('f', !!(g && g.fehler)); };
      const sagen = (text, fehler) => {
        const g = text ? { text, fehler } : null; if (g) gesagt.set(f.i, g); else gesagt.delete(f.i);
        const jetzt = () => [...l.children].forEach((zz) => { if (zz._datei === f.i) zeigen(zz); }); jetzt();
        if (fehler) { fueHaptik('warning'); setTimeout(() => { if (gesagt.get(f.i) === g) { gesagt.delete(f.i); jetzt(); } }, 5000); }
      };
      z._datei = f.i; zeigen(z);
      const auf = (laden) => this._dateiOeffnen(f, laden === true, sagen);
      z.addEventListener('click', () => auf()); z.addEventListener('keydown', (ev) => { if (ev.target === z && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); auf(); } });
      const menue = () => {
        const { zu, knopf: k, mn, zeigen } = this._kmRahmen(z, false);
        mn.appendChild(k('mdi:open-in-new', 'Öffnen', () => { zu(); auf(); }));
        mn.appendChild(k('mdi:download', 'Herunterladen', () => { zu(); auf(true); }));
        const tr = document.createElement('div'); tr.className = 'kmt'; mn.appendChild(tr);
        mn.appendChild(k('mdi:trash-can-outline', 'Löschen', (b) => {
          const s = b.querySelector('span');
          if (b.dataset.sicher !== '1') { b.dataset.sicher = '1'; s.textContent = 'Sicher?'; fueHaptik('warning'); setTimeout(() => { b.dataset.sicher = ''; s.textContent = 'Löschen'; }, 3000); return; }
          zu(); z.classList.add('weg');
          this._dateiRuf(`/${f.i}`, { method: 'DELETE' }).catch(() => { z.classList.remove('weg'); sagen(fueOffline.netz() ? 'Nicht gelöscht' : 'Keine Verbindung zu Home Assistant', true); });
        }, 'rot'));
        zeigen();
      };
      z.addEventListener('contextmenu', (ev) => { ev.preventDefault(); menue(); });
      z.appendChild(knopf('mdi:dots-vertical', 'Mehr', menue));
      // Eben hochgeladen: das Vorschaubild kommt erst mit dem Ende des Uploads
      if (/^image\//.test(f.t || '') && !this._hoch.some((h) => h.uid === uid && !h.fehler && !h.id && h.name === f.n)) this._dateiBild(f).then((url) => { if (!url) return; const ab = z.querySelector('.ab'); const im = document.createElement('img'); im.alt = ''; im.src = url; ab.replaceChildren(im); });
      return z;
    };
    let bild = '';
    box._malen = () => {
      const g = grenze(); const fl = m.f || []; const x = akt();
      const lauf = this._hoch.filter((h) => h.uid === uid && !fl.some((f) => f.i === h.id));
      const gleich = fueOffline.kurz(); clearTimeout(box._uhr); if (gleich) box._uhr = setTimeout(() => { if (box.isConnected) box._malen(); }, 1000);
      const geht = !!g && (gleich || !!fueOffline.netz()) && !uid.startsWith('off-') && !x.it.wartet;
      box.style.display = g || fl.length ? '' : 'none';
      const neu = JSON.stringify([fl, geht, lauf.map((h) => [h.nr, h.fehler, h.fertig])]);
      lauf.forEach((h) => { if (h.z && h.z.isConnected && !h.fehler) { h.z.querySelector('.at span').textContent = h.text(); h.z._bal.style.width = `${h.p}%`; } });
      if (neu === bild) return; bild = neu;
      const zn = fl.map(datei);
      lauf.forEach((h) => {
        const z = zeile(fueDateiSymbol(h.typ), h.name, h.fehler || h.text(), !!h.fehler); h.z = z;
        z.appendChild(knopf('mdi:close', h.fehler ? 'Schließen' : 'Abbrechen', () => h.weg()));
        z._bal = document.createElement('div'); z._bal.className = 'bal'; z._bal.style.width = `${h.p}%`; if (!h.fehler) z.appendChild(z._bal);
        zn.push(z);
      });
      if (g) {
        const summe = fl.reduce((s, f) => s + (f.s || 0), 0);
        const z = zeile('mdi:paperclip', 'Datei hinzufügen', !geht ? 'Wartet auf Verbindung zu Home Assistant' : summe ? `${fueGroesse(summe)} von ${fueGroesse(g.task)}` : `je bis ${fueGroesse(g.file)}, zusammen bis ${fueGroesse(g.task)}`);
        z.classList.add('plus'); z.setAttribute('role', 'button'); z.tabIndex = 0; z.classList.toggle('aus', !geht); z.setAttribute('aria-disabled', geht ? 'false' : 'true');
        const los = () => { if (geht) inp.click(); };
        z.addEventListener('click', los); z.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); los(); } });
        zn.push(z);
      }
      l.replaceChildren(...zn);
    };
    d._anhang = box;
    box.append(lb, l, inp); box._malen();
    // Am PC: Dateien auf die geöffnete Aufgabe ziehen
    let ueber = null; let uhr = null;
    const aus = () => { clearTimeout(uhr); if (ueber) { ueber.remove(); ueber = null; } };
    d.addEventListener('dragover', (ev) => {
      if (!fueHatDateien(ev) || !grenze()) return;
      ev.preventDefault(); const geht = (fueOffline.kurz() || !!fueOffline.netz()) && !uid.startsWith('off-'); ev.dataTransfer.dropEffect = geht ? 'copy' : 'none';
      if (!ueber && geht) {
        ueber = document.createElement('div'); ueber.className = 'abl'; const r = d.getBoundingClientRect();
        Object.assign(ueber.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: getComputedStyle(d).borderRadius });
        const i = document.createElement('div'); const t = document.createElement('b'); t.textContent = 'Hier ablegen'; const u = document.createElement('span'); u.textContent = 'An diese Aufgabe anhängen';
        i.append(fueSym('mdi:tray-arrow-down', 44), t, u); ueber.appendChild(i); d.appendChild(ueber);
      }
      clearTimeout(uhr); uhr = setTimeout(aus, 400);
    });
    d.addEventListener('drop', (ev) => { if (!fueHatDateien(ev)) return; ev.preventDefault(); aus(); if (grenze() && (fueOffline.kurz() || fueOffline.netz()) && !uid.startsWith('off-')) nehmen(ev.dataTransfer.files); });
    return box;
  }
  _dateienMalen() { const d = this.shadowRoot.querySelector('.det'); if (d && d._anhang) d._anhang._malen(); }
  // Aufruf an die Integration mit der Anmeldung von HA; ein Fehler trägt den Code der Integration (e.code)
  async _dateiRuf(pfad, init) {
    const h = fueOffline.netz(); if (!h) throw new Error('offline');
    const r = await h.fetchWithAuth('/api/todo_app/files' + pfad, init);
    if (!r.ok) throw Object.assign(new Error('datei'), { code: ((await r.json().catch(() => null)) || {}).error });
    return r;
  }
  // Öffnen über einen kurz gültigen signierten Link, damit der Browser selbst anzeigen oder speichern kann
  // Startet die App gerade, kurz auf die Verbindung warten; länger als 4 s ließe der Browser den neuen Tab nicht mehr zu
  async _dateiOeffnen(f, laden, sagen) {
    let h = fueOffline.netz();
    if (!h && navigator.onLine !== false) for (let i = 0; !h && i < 20; i++) { if (i === 3) sagen('Verbindet …'); await fuePause(200); h = fueOffline.netz(); }
    if (!h) { sagen('Keine Verbindung zu Home Assistant', true); return; }
    sagen('');
    h.callWS({ type: 'auth/sign_path', path: `/api/todo_app/files/${f.i}${laden ? '?download=1' : ''}`, expires: 3600 }).then((r) => {
      const a = document.createElement('a'); a.href = r.path; if (laden) a.download = f.n; else { a.target = '_blank'; a.rel = 'noopener'; }
      document.body.appendChild(a); a.click(); a.remove();
    }).catch(() => sagen('Lässt sich nicht öffnen', true));
  }
  _dateiBild(f) {
    this._dBilder = this._dBilder || new Map();
    if (!this._dBilder.has(f.i)) {
      if (!fueOffline.netz()) return Promise.resolve(null);
      this._dBilder.set(f.i, this._dateiRuf(`/${f.i}/thumb`).then((r) => r.blob()).then((b) => URL.createObjectURL(b)).catch(() => { setTimeout(() => this._dBilder.delete(f.i), 5000); return null; }));
    }
    return this._dBilder.get(f.i);
  }
  _hochladen(ent, uid, dateien, da, g) {
    const summe = () => da.reduce((s, f) => s + (f.s || 0), 0) + this._hoch.filter((h) => h.uid === uid && !h.fehler && !da.some((f) => f.i === h.id)).reduce((s, h) => s + h.gr, 0);
    dateien.forEach((datei) => {
      const h = { nr: (this._hochNr = (this._hochNr || 0) + 1), ent, uid, datei, name: datei.name, typ: datei.type, gr: datei.size, p: 0, fehler: '', fertig: false };
      h.text = () => (h.fertig ? 'wird gespeichert …' : h.xhr ? `wird hochgeladen · ${Math.round(h.p)} %` : 'wartet');
      h.weg = () => { if (h.xhr) h.xhr.abort(); this._hoch = this._hoch.filter((o) => o !== h); this._dateienMalen(); };
      if (datei.size > g.file) h.fehler = `Zu groß (${fueGroesse(datei.size)}, höchstens ${fueGroesse(g.file)})`;
      else if (!datei.size) h.fehler = 'Leere Datei oder Ordner';
      else if (summe() + datei.size > g.task) h.fehler = `Kein Platz mehr (höchstens ${fueGroesse(g.task)} pro Aufgabe)`;
      this._hoch.push(h);
    });
    this._dateienMalen(); this._hochWeiter();
  }
  // Ein Upload nach dem anderen
  async _hochWeiter() {
    if (this._hochLaeuft) return;
    const h = this._hoch.find((o) => !o.fehler && !o.fertig && !o.xhr); if (!h) return;
    this._hochLaeuft = true;
    try {
      for (let i = 0; !fueOffline.netz() && navigator.onLine !== false && i < 50; i++) await fuePause(200);
      const auth = (fueOffline.netz() || {}).auth; if (!auth) throw new Error('offline');
      if (auth.expired) await auth.refreshAccessToken();
      if (!this._hoch.includes(h)) throw Object.assign(new Error('ab'), { code: 'ab' }); // inzwischen abgebrochen
      const e = await new Promise((ok, nein) => {
        const r = new XMLHttpRequest(); h.xhr = r;
        r.open('POST', `/api/todo_app/files?list=${encodeURIComponent(h.ent)}&task=${encodeURIComponent(h.uid)}`);
        r.setRequestHeader('Authorization', `Bearer ${auth.data.access_token}`); r.setRequestHeader('X-File-Name', encodeURIComponent(h.name));
        r.setRequestHeader('Content-Type', 'application/octet-stream');
        r.upload.onprogress = (ev) => { h.p = ev.total ? (ev.loaded / ev.total) * 100 : 0; this._dateienMalen(); };
        r.upload.onload = () => { h.fertig = true; this._dateienMalen(); };
        r.onload = () => { let j = {}; try { j = JSON.parse(r.responseText); } catch (x) { /* kein JSON, z. B. von einem Proxy */ } if (r.status === 200 && j.i) ok(j); else nein(Object.assign(new Error('datei'), { code: j.error || (r.status === 413 ? 'proxy' : '') })); };
        r.onerror = () => nein(new Error('netz')); r.onabort = () => nein(Object.assign(new Error('ab'), { code: 'ab' }));
        r.send(h.datei);
      });
      const klein = await fueDateiKlein(h.datei).catch(() => null);
      if (klein) { this._dBilder = this._dBilder || new Map(); this._dBilder.set(e.i, Promise.resolve(URL.createObjectURL(klein))); this._dateiRuf(`/${e.i}/thumb`, { method: 'POST', body: klein }).catch(() => {}); }
      h.id = e.i; this._dateienMalen();
      fueHaptik('success');
      // Die Zeile bleibt, bis die Aufgabe mit der neuen Datei da ist
      setTimeout(() => { this._hoch = this._hoch.filter((o) => o !== h); this._dateienMalen(); }, 5000);
    } catch (e) {
      const t = { too_large: 'Zu groß', task_full: 'Kein Platz mehr an dieser Aufgabe', no_space: 'Zu wenig Speicherplatz in Home Assistant', no_task: 'Die Aufgabe gibt es nicht mehr', not_allowed: 'Keine Berechtigung', proxy: 'Zu groß für den Zugang von außen' };
      if (e.code !== 'ab') { h.fehler = t[e.code] || 'Hochladen fehlgeschlagen'; fueHaptik('warning'); }
      h.fertig = false;
    } finally { h.datei = null; this._hochLaeuft = false; this._dateienMalen(); this._hochWeiter(); }
  }
  _md(t) { return fueNotizHtml(t); }
  // Notiz als Editor wie in einer Textverarbeitung: zeigt die Formatierung an, wird beim Antippen bearbeitbar (Schreibmarke an
  // der getippten Stelle), Links und Kästchen lassen sich ohne Bearbeiten antippen. Gespeichert wird Markdown (fueNotizMd)
  // 1,5 s nach der letzten Änderung und beim Verlassen; danach wird neu aus dem Markdown gezeichnet.
  // Vollbild: dieselbe Notiz deckt den ganzen Platz über der Tastatur (am PC die Fläche der Karte), Zurück verkleinert.
  _notiz(m, sp, titel) {
    const w = document.createElement('div'); w.className = 'nw';
    const ed = document.createElement('div'); ed.className = 'nvor'; ed.tabIndex = 0;
    ed.setAttribute('role', 'textbox'); ed.setAttribute('aria-multiline', 'true'); ed.setAttribute('aria-label', 'Notiz');
    ed.dataset.ph = fueT('Notiz hinzufügen'); ed.setAttribute('autocapitalize', 'sentences'); ed.spellcheck = true;
    const leiste = document.createElement('div'); leiste.className = 'nleiste';
    const lz = document.createElement('div'); lz.className = 'nlink'; lz.hidden = true;
    const icon = (i) => { const e = document.createElement('ha-icon'); e.setAttribute('icon', i); return e; };
    const kopf = document.createElement('div'); kopf.className = 'nkopf';
    const klein = document.createElement('button'); klein.type = 'button'; klein.title = 'Verkleinern'; klein.setAttribute('aria-label', 'Verkleinern'); klein.appendChild(icon('mdi:arrow-collapse'));
    const kt = document.createElement('div'); kt.className = 'nkt'; const kn = document.createElement('div'); kn.textContent = 'Notiz'; const ks = document.createElement('small'); kt.append(kn, ks);
    kopf.append(klein, kt);
    let gezeigt = null; let geaendert = false; let uhr = 0; let tippen = 0; let zeiger = 0; let linkA = [];
    const editiert = () => w.classList.contains('ed');
    const leer = () => ed.classList.toggle('nleer', !ed.textContent.trim() && !ed.querySelector('li'));
    // Kästchen: ::before am li.nck, getroffen wird es links in den ersten 24 px der Zeile
    const kaestchen = (e) => { const li = e.target.closest && e.target.closest('li.nck'); return li && ed.contains(li) && e.clientX - li.getBoundingClientRect().left < 24 ? li : null; };
    const zeigen = () => { gezeigt = m.no || ''; ed.innerHTML = fueNotizHtml(gezeigt); leer(); };
    const merken = () => {
      clearTimeout(uhr); if (!geaendert) return; geaendert = false;
      const v = fueNotizMd(ed); if (v !== (m.no || '')) { m.no = v; gezeigt = v; sp(); }
    };
    const spaeter = () => { geaendert = true; clearTimeout(uhr); uhr = setTimeout(merken, 1500); };
    const bereich = () => fueNotizBereich(ed);
    const sel = () => document.getSelection();
    const knoepfe = [];
    const zustand = () => {
      const an = {}; const r = editiert() ? bereich() : null;
      if (r) {
        ['bold', 'italic', 'underline', 'strikeThrough'].forEach((c) => { try { an[c] = document.queryCommandState(c); } catch (e) { an[c] = false; } });
        const el = fueNotizEl(r.startContainer); const li = el.closest('li'); const drin = li && ed.contains(li);
        const ck = drin && li.classList.contains('nck');
        an.insertUnorderedList = drin && !ck && li.parentElement.tagName === 'UL'; an.insertOrderedList = drin && li.parentElement.tagName === 'OL';
        an.ck = !!ck; const a = el.closest('a'); an.link = (!!a && ed.contains(a)) || !lz.hidden;
      }
      knoepfe.forEach(([b, c]) => { b.classList.toggle('an', !!an[c]); b.setAttribute('aria-pressed', an[c] ? 'true' : 'false'); });
    };
    const aufSel = () => { if (!w.isConnected) { document.removeEventListener('selectionchange', aufSel); return; } if (editiert()) zustand(); };
    // Schreibmarke an die getippte Stelle (wie bei den Schritten), sonst ans Ende
    const marke = (ev) => {
      if (bereich()) return;
      let p = null; const wz = ed.getRootNode();
      try {
        if (ev && document.caretPositionFromPoint) { const q = document.caretPositionFromPoint(ev.clientX, ev.clientY, { shadowRoots: [wz] }); if (q && ed.contains(q.offsetNode)) p = [q.offsetNode, q.offset]; }
        if (ev && !p && document.caretRangeFromPoint) { const q = document.caretRangeFromPoint(ev.clientX, ev.clientY); if (q && ed.contains(q.startContainer)) p = [q.startContainer, q.startOffset]; }
        if (p) sel().collapse(p[0], p[1]); else { sel().selectAllChildren(ed); sel().collapseToEnd(); }
      } catch (e) { /* egal */ }
    };
    const anfangen = () => {
      if (!ed.isContentEditable) ed.contentEditable = 'true';
      if (!editiert()) { w.classList.add('ed'); document.addEventListener('selectionchange', aufSel); }
    };
    // Vollbild: .nw wird fest über den sichtbaren Bereich gelegt (Tastatur aus fueTastatur), der Inhalt bleibt derselbe
    let voll = false; let vollAus = null;
    const vollLage = (mm) => {
      if (!voll) return;
      if (!w.isConnected) { vollWeg(); return; }
      const st = w.style;
      if (window.innerWidth <= 720) { st.top = st.left = st.right = '0px'; st.bottom = (mm.unten || 0) + 'px'; w.classList.toggle('tast', mm.unten > 0); return; }
      const det = w.closest('.det'); const k = this.getBoundingClientRect(); const dr = det ? det.getBoundingClientRect() : k;
      const rand = Math.max(0, window.innerWidth - dr.right);
      st.top = Math.max(0, dr.top) + 'px'; st.bottom = Math.max(0, window.innerHeight - dr.bottom) + 'px';
      st.left = Math.max(0, k.left + rand) + 'px'; st.right = rand + 'px';
    };
    const vollWeg = () => {
      if (!voll) return; voll = false; if (vollAus) { vollAus(); vollAus = null; } window.removeEventListener('resize', vollGroesse);
      if (this._notizVoll === vollZu) this._notizVoll = null;
      w.classList.remove('voll', 'tast'); ['top', 'left', 'right', 'bottom'].forEach((k) => w.style.removeProperty(k));
    };
    const vollGroesse = () => vollLage(fueTastatur.messen());
    const vollZu = () => { if (!voll) return; vollWeg(); if (w.isConnected) requestAnimationFrame(() => w.scrollIntoView({ block: 'nearest' })); zustand(); };
    const vollAuf = () => {
      if (voll) return; voll = true; ks.textContent = titel ? titel() : '';
      w.classList.add('voll'); this._notizVoll = vollZu;
      vollAus = fueTastatur.an(vollLage); window.addEventListener('resize', vollGroesse);
      requestAnimationFrame(() => {
        const r = bereich(); const b = r && (r.getClientRects()[0] || fueNotizEl(r.startContainer).getBoundingClientRect()); if (!b) return;
        const e = ed.getBoundingClientRect(); if (b.bottom > e.bottom - 24 || b.top < e.top) ed.scrollTop += b.top - e.top - e.height / 3;
      });
      if (typeof this._wache === 'function') this._wache();
      zustand();
    };
    klein.addEventListener('mousedown', (e) => e.preventDefault());
    klein.addEventListener('touchstart', (e) => { e.preventDefault(); vollZu(); }, { passive: false });
    klein.addEventListener('click', vollZu);
    const ende = () => {
      if (!editiert()) return;
      vollWeg(); linkZu(); merken();
      w.classList.remove('ed'); ed.removeAttribute('contenteditable'); document.removeEventListener('selectionchange', aufSel);
      zeigen(); zustand();
    };
    // Antippen: Link öffnet, Kästchen hakt ab, sonst bearbeiten
    ed.addEventListener('pointerdown', (e) => { zeiger = Date.now(); if (!editiert() && ((e.target.closest && e.target.closest('a')) || kaestchen(e))) tippen = Date.now(); });
    ed.addEventListener('mousedown', (e) => { if (kaestchen(e)) e.preventDefault(); });
    ed.addEventListener('focus', () => {
      if (Date.now() - tippen < 800) return;
      if (!lz.hidden) linkZu();
      const neu = !editiert(); anfangen();
      if (neu && Date.now() - zeiger > 800) marke();
    });
    ed.addEventListener('click', (e) => {
      const ck = kaestchen(e);
      if (ck) { ck.classList.toggle('an'); fueHaptik('light'); if (editiert()) spaeter(); else { geaendert = true; merken(); } return; }
      if (!editiert() && e.target.closest && e.target.closest('a')) return;
      anfangen(); if (ed.getRootNode().activeElement !== ed) ed.focus(); marke(e); zustand();
    });
    w.addEventListener('focusout', () => setTimeout(() => { if (!w.contains(w.getRootNode().activeElement)) ende(); }, 0));
    ed.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); tun('link'); }
      else if (e.key === 'Escape') { e.preventDefault(); if (voll) vollZu(); else ed.blur(); }
    });
    // Kürzel am Zeilenanfang: „- “ oder „* “ Aufzählung, „1. “ Nummerierung, „[] “ Checkliste
    const kuerzel = () => {
      const r = bereich(); if (!r || !r.collapsed) return false;
      const n = r.startContainer; if (n.nodeType !== 3 || fueNotizEl(n).closest('li')) return false;
      const vorher = n.previousSibling; if (vorher && !(vorher.nodeName === 'BR' || FUE_NOTIZ_BLOCK.test(vorher.nodeName))) return false;
      const t = n.data.slice(0, r.startOffset).replace(/\u00a0/g, ' ');
      const art = /^[-*•] $/.test(t) ? 'ul' : /^1[.)] $/.test(t) ? 'ol' : /^\[ ?\] $/.test(t) ? 'ck' : '';
      if (!art) return false;
      sel().setBaseAndExtent(n, 0, n, r.startOffset); fueNotizBefehl('delete');
      if (art === 'ck') checkliste(); else fueNotizBefehl(art === 'ol' ? 'insertOrderedList' : 'insertUnorderedList');
      return true;
    };
    // Adresse vor dem gerade getippten Leerzeichen wird zum Link
    const autolink = () => {
      const r = bereich(); if (!r || !r.collapsed) return;
      const n = r.startContainer; if (n.nodeType !== 3 || fueNotizEl(n).closest('a')) return;
      const mm = n.data.slice(0, r.startOffset).match(/(^|[\s\u00a0(])((?:https?:\/\/|www\.)[^\s\u00a0]+?)([.,;:!?)'"]*)[\s\u00a0]$/i);
      const h = mm && fueNotizZiel(mm[2]); if (!h) return;
      const a0 = r.startOffset - mm[0].length + mm[1].length;
      const rr = document.createRange(); rr.setStart(n, a0); rr.setEnd(n, a0 + mm[2].length);
      const a = document.createElement('a'); a.href = h; a.target = '_blank'; a.rel = 'noopener'; rr.surroundContents(a);
      if (a.nextSibling) sel().collapse(a.nextSibling, mm[3].length + 1);
    };
    ed.addEventListener('input', (e) => {
      spaeter(); leer();
      // Neue Zeile in der Checkliste: der Browser kopiert li.nck samt Haken, die neue (leere) Zeile ist aber offen
      if (e.inputType === 'insertParagraph') {
        const r = bereich(); const li = r && fueNotizEl(r.startContainer).closest('li');
        if (li && ed.contains(li)) {
          const v = li.previousElementSibling;
          if (!li.textContent.trim()) li.classList.remove('an'); else if (v && v.tagName === 'LI' && !v.textContent.trim()) v.classList.remove('an');
        }
      }
      if (e.inputType === 'insertText' && e.data === ' ' && !kuerzel()) autolink();
      zustand();
    });
    // Einfügen: Fett, Listen und Links bleiben, Farben, Schriften und Bilder fallen weg; reiner Text bleibt wörtlich
    ed.addEventListener('paste', (e) => {
      const dt = e.clipboardData; if (!dt || !editiert()) return;
      e.preventDefault();
      const html = dt.getData('text/html'); let md;
      if (html) { const t = document.createElement('template'); t.innerHTML = html; md = fueNotizMd(t.content, true); }
      else md = (dt.getData('text/plain') || '').replace(/\r\n?/g, '\n').replace(/[\\*[\]~+]/g, '\\$&');
      if (!md) return;
      const z = md.split('\n');
      const h = z.length === 1 && !/^\s*([-*•] |\d+[.)] )/.test(z[0]) ? fueNotizInline(z[0]) : fueNotizHtml(md);
      fueNotizBefehl('insertHTML', h); spaeter(); leer(); zustand();
    });
    ed.addEventListener('drop', (e) => { if (editiert()) e.preventDefault(); });
    // Checkliste an/aus für die markierten Zeilen
    const lis = (r) => [...ed.querySelectorAll('li')].filter((li) => r.intersectsNode(li));
    const checkliste = () => {
      let r = bereich(); if (!r) return;
      let L = lis(r);
      if (L.length && L.every((li) => li.classList.contains('nck'))) { L.forEach((li) => li.classList.remove('nck', 'an')); fueNotizBefehl('insertUnorderedList'); return; }
      if (!L.length || L.some((li) => li.parentElement.tagName !== 'UL')) { fueNotizBefehl('insertUnorderedList'); r = bereich(); if (!r) return; L = lis(r); }
      L.forEach((li) => li.classList.add('nck'));
    };
    // Link: Feld unter der Leiste. Neuer Link: Markierung (sonst Wort am Cursor, sonst „Link“) wird sofort zum Link mit
    // vorläufigem Ziel, Übernehmen setzt die Adresse, Abbrechen nimmt ihn wieder weg. Leere Adresse entfernt den Link.
    const NEU = '#todobear-neu';
    const f = document.createElement('div'); f.className = 'f';
    const inp = document.createElement('input'); inp.type = 'url'; inp.placeholder = 'Adresse'; inp.setAttribute('inputmode', 'url');
    inp.setAttribute('autocapitalize', 'off'); inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('enterkeyhint', 'done');
    const xb = document.createElement('button'); xb.type = 'button'; xb.className = 'x'; xb.title = 'Leeren'; xb.setAttribute('aria-label', 'Leeren'); xb.appendChild(icon('mdi:close-circle'));
    f.append(icon('mdi:link-variant'), inp, xb);
    const auf = document.createElement('button'); auf.type = 'button'; auf.className = 'auf'; auf.title = 'Link öffnen'; auf.setAttribute('aria-label', 'Link öffnen'); auf.appendChild(icon('mdi:open-in-new'));
    const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'ok'; ok.textContent = 'Übernehmen';
    lz.append(f, auf, ok);
    const linkZu = () => { linkA.filter((a) => a.dataset.neu).forEach(fueNotizAuspacken); linkA = []; lz.hidden = true; };
    const linkAuf = () => {
      const r = bereich(); if (!r) return;
      const el = fueNotizEl(r.startContainer); let a = el.closest('a'); if (a && !ed.contains(a)) a = null;
      if (a) { linkA = [a]; inp.value = a.getAttribute('href') || ''; auf.hidden = false; } else {
        if (r.collapsed) {
          const n = r.startContainer; let x = r.startOffset; let y = x;
          if (n.nodeType === 3) { while (x > 0 && /\S/.test(n.data[x - 1])) x--; while (y < n.data.length && /\S/.test(n.data[y])) y++; }
          if (x < y) sel().setBaseAndExtent(n, x, n, y); else {
            const t = fueT('Link'); fueNotizBefehl('insertText', t); const r2 = bereich();
            if (r2 && r2.startContainer.nodeType === 3 && r2.startOffset >= t.length) sel().setBaseAndExtent(r2.startContainer, r2.startOffset - t.length, r2.startContainer, r2.startOffset);
          }
        }
        const r3 = bereich(); const markiert = r3 ? r3.toString().trim() : '';
        fueNotizBefehl('createLink', NEU);
        linkA = [...ed.querySelectorAll('a')].filter((x) => x.getAttribute('href') === NEU);
        if (!linkA.length) return;
        linkA.forEach((x) => { x.dataset.neu = '1'; });
        inp.value = /^(https?:\/\/|www\.)\S+$/i.test(markiert) ? markiert : ''; auf.hidden = true;
      }
      f.classList.remove('fehl'); lz.hidden = false; zustand(); inp.focus();
    };
    const linkSetzen = () => {
      const roh = inp.value.trim(); const h = roh && fueNotizZiel(roh);
      if (roh && !h) { f.classList.add('fehl'); inp.focus(); return; }
      linkA.forEach((a) => { if (!a.isConnected) return; if (h) { a.setAttribute('href', h); a.removeAttribute('data-neu'); a.target = '_blank'; a.rel = 'noopener'; } else fueNotizAuspacken(a); });
      const letzt = h ? linkA[linkA.length - 1] : null; linkA = []; lz.hidden = true;
      tippen = Date.now(); ed.focus();
      if (letzt && letzt.isConnected) { const p = letzt.parentNode; sel().collapse(p, [...p.childNodes].indexOf(letzt) + 1); } else marke();
      spaeter(); zustand();
    };
    inp.addEventListener('input', () => f.classList.remove('fehl'));
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); linkSetzen(); } else if (e.key === 'Escape') { e.preventDefault(); linkZu(); tippen = Date.now(); ed.focus(); marke(); zustand(); }
    });
    xb.addEventListener('click', () => { inp.value = ''; f.classList.remove('fehl'); inp.focus(); });
    auf.addEventListener('click', () => { const a = linkA[0]; if (a && a.href) window.open(a.href, '_blank', 'noopener'); });
    ok.addEventListener('click', linkSetzen);
    // Leiste: Knöpfe nehmen den Fokus nicht weg (Markierung bleibt), am Handy schon beim Berühren
    const tun = (cmd) => {
      if (!editiert()) return;
      if (!bereich()) { ed.focus(); marke(); }
      if (cmd === 'voll') { if (voll) vollZu(); else vollAuf(); return; }
      if (cmd === 'link') { if (lz.hidden) linkAuf(); else linkZu(); return; }
      const r = bereich(); const L = r ? lis(r) : [];
      const ckLis = L.length && L.every((li) => li.classList.contains('nck'));
      if (cmd === 'ck') checkliste();
      else if (cmd === 'insertUnorderedList' && ckLis) L.forEach((li) => li.classList.remove('nck', 'an'));
      else { if (cmd === 'insertOrderedList' && ckLis) L.forEach((li) => li.classList.remove('nck', 'an')); fueNotizBefehl(cmd); }
      spaeter(); leer(); zustand();
    };
    [['mdi:format-bold', 'Fett', 'bold'], ['mdi:format-italic', 'Kursiv', 'italic'], ['mdi:format-underline', 'Unterstrichen', 'underline'],
      ['mdi:format-strikethrough-variant', 'Durchgestrichen', 'strikeThrough'], null, ['mdi:format-list-bulleted', 'Aufzählung', 'insertUnorderedList'],
      ['mdi:format-list-numbered', 'Nummeriert', 'insertOrderedList'], ['mdi:format-list-checks', 'Checkliste', 'ck'], null, ['mdi:link-variant', 'Link', 'link'], ['mdi:arrow-expand', 'Vollbild', 'voll']]
      .forEach((k) => {
        if (!k) { const t = document.createElement('span'); t.className = 'tr'; leiste.appendChild(t); return; }
        const [ic, titelT, cmd] = k;
        const b = document.createElement('button'); b.type = 'button'; b.title = titelT; if (cmd === 'voll') b.className = 'nvollk'; b.setAttribute('aria-label', titelT); b.setAttribute('aria-pressed', 'false'); b.appendChild(icon(ic));
        b.addEventListener('mousedown', (e) => e.preventDefault());
        b.addEventListener('touchstart', (e) => { e.preventDefault(); tun(cmd); }, { passive: false });
        b.addEventListener('click', () => tun(cmd));
        knoepfe.push([b, cmd]); leiste.appendChild(b);
      });
    w.append(kopf, ed, leiste, lz);
    zeigen();
    w._sync = () => { if (!editiert() && (m.no || '') !== gezeigt) zeigen(); };
    return w;
  }
  // Seite „Statistik“: Reiter Ich, Listen und Haushalt, Zeitraum Woche, Monat oder Jahr. „Ich“ und „Listen“ rechnet die
  // Karte aus den eigenen Aufgaben (auch offline). Mein Tag je Tag und „Haushalt“ kommen von der Integration
  // (todo_app/statistics: nur Zahlen je Person, keine Titel); die letzte Antwort liegt für offline in fue-statistik.
  _stLaden() {
    if (!this._stDaten) { try { const c = JSON.parse(fueMerk('fue-statistik') || 'null'); if (c && Array.isArray(c.persons)) this._stDaten = c; } catch (e) { /* egal */ } }
    if (this._stLaedt || Date.now() - (this._stVersuch || 0) < 60000 || !fueOffline.verbunden()) return;
    this._stLaedt = true; this._stVersuch = Date.now();
    Promise.resolve(this._hass.callWS({ type: 'todo_app/statistics' })).then((r) => {
      this._stLaedt = false;
      if (r && Array.isArray(r.persons)) { this._stDaten = r; this._stFehler = false; fueMerk('fue-statistik', JSON.stringify(r)); } else this._stFehler = true;
      if (this._sicht === 'Statistik') this._zeichnen();
    }).catch(() => { this._stLaedt = false; this._stFehler = true; if (this._sicht === 'Statistik') this._zeichnen(); });
  }
  /** Link aus dem Push „Bären des Monats“: ?statistik=haushalt&monat=2026-11 öffnet Statistik, Reiter und Monat.
   *  Die Angaben verschwinden danach aus der Adresse, Neuladen bleibt also bei der zuletzt gewählten Ansicht. */
  _statLink() {
    const q = new URLSearchParams(location.search);
    const tab = q.get('statistik'); const m = /^(\d{4})-(\d{2})$/.exec(q.get('monat') || '');
    q.delete('statistik'); q.delete('monat');
    try { history.replaceState(history.state, '', location.pathname + (String(q) ? `?${q}` : '') + location.hash); } catch (e) { /* Adresse bleibt */ }
    if (!['ich', 'listen', 'haushalt'].includes(tab)) return;
    this._sicht = 'Statistik'; this._stTab = tab; this._sel = null; this._neuOffen = false; this._einstOffen = false; this._grpDlg = null;
    if (m) {
      const h = new Date();
      this._stArt = 'monat'; this._stVers = Math.min(0, Number(m[1]) * 12 + Number(m[2]) - 1 - (h.getFullYear() * 12 + h.getMonth()));
    }
    this._zeichnen();
  }
  _statistik() {
    this._stLaden();
    const handy = this.clientWidth <= 720;
    const tab = this._stTab || 'ich'; const art = this._stArt || 'monat'; const vers = this._stVers || 0;
    const h0 = new Date(); h0.setHours(0, 0, 0, 0);
    const z = fueStatZeitraum(art, vers, h0);
    const dt = fueStEl('div', 'datum vor-kopf');
    const spanne = (d, mitJahr) => d.toLocaleDateString(fueLoc(), { day: 'numeric', month: 'long', ...(mitJahr ? { year: 'numeric' } : {}) });
    if (z.ende < z.von) dt.textContent = '–';
    else dt.append(fueStEl('span', '', spanne(z.von)), ' bis ', fueStEl('span', '', spanne(z.ende, z.von.getFullYear() !== h0.getFullYear())));
    const kopf = fueStEl('div', 'kopf sx-kopf', fueStEl('b', '', 'Statistik'));
    const zr = this._stZeitwahl(z, art, vers, handy);
    if (!handy) kopf.appendChild(zr);
    const reiter = fueStEl('div', 'sx-reiter'); reiter.setAttribute('role', 'tablist');
    [['ich', 'mdi:account-outline', 'Ich'], ['listen', 'mdi:format-list-bulleted', 'Listen'], ['haushalt', 'mdi:home-heart', 'Haushalt']].forEach(([k, ic, t]) => {
      const r = fueStEl('button', 'sx-tab' + (k === tab ? ' an' : ''), fueSym(ic, 20), fueStEl('span', '', t));
      r.setAttribute('role', 'tab'); r.setAttribute('aria-selected', String(k === tab));
      r.addEventListener('click', () => { if (this._stTab === k) return; this._stTab = k; fueHaptik('light'); this._zeichnen(); });
      reiter.appendChild(r);
    });
    const out = [dt, kopf, reiter];
    if (handy) out.push(zr);
    out.push(...(tab === 'listen' ? this._stListen(z) : tab === 'haushalt' ? this._stHaushalt(z, h0) : this._stIch(z, h0)));
    if (this._el.abk) this._el.abk.replaceChildren();
    const y = window.scrollY;
    this._el.haupt.replaceChildren(...out);
    this._el.haupt.classList.add('voll');
    if (window.scrollY !== y) window.scrollTo(0, y);
  }
  _stZeitwahl(z, art, vers, handy) {
    const seg = fueStEl('div', 'sx-seg'); seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Zeitraum');
    [['woche', 'Woche'], ['monat', 'Monat'], ['jahr', 'Jahr']].forEach(([k, t]) => {
      const bt = fueStEl('button', k === art ? 'an' : '', k === art && !handy ? fueSym('mdi:check', 18) : null, fueStEl('span', '', t));
      bt.setAttribute('aria-pressed', String(k === art));
      bt.addEventListener('click', () => { if (this._stArt === k) return; this._stArt = k; this._stVers = 0; this._zeichnen(); });
      seg.appendChild(bt);
    });
    const pfeil = (ic, d, label) => {
      const bt = fueStEl('button', 'knopf', fueSym(ic)); bt.setAttribute('aria-label', label); bt.title = label;
      if (d > 0 && vers >= 0) bt.disabled = true;
      bt.addEventListener('click', () => { this._stVers = Math.min(0, vers + d); this._zeichnen(); });
      return bt;
    };
    const name = z.art === 'jahr' ? String(z.von.getFullYear()) : z.art === 'monat' ? z.von.toLocaleDateString(fueLoc(), { month: handy ? 'short' : 'long', year: 'numeric' }) : `KW ${fueKw(z.von)}`;
    return fueStEl('div', 'sx-zeit', seg, fueStEl('div', 'sx-blaettern', pfeil('mdi:chevron-left', -1, 'Zeitraum davor'), fueStEl('span', 'sx-name', name), pfeil('mdi:chevron-right', 1, 'Zeitraum danach')));
  }
  /** Eigene Aufgaben für die Statistik: erledigt (von mir), neu angelegt (von mir bzw. in meiner Liste) und offen */
  _stEigene() {
    const me = this._person(); const fertig = []; const neu = []; const offen = [];
    this._aufgaben().forEach((x) => {
      const m = x.m; const eigen = x.e === this._ent;
      const c = m.c ? new Date(m.c) : null; const cOk = c && !isNaN(c);
      if (cOk && (eigen || m.cp === me)) neu.push(fueIso(c));
      if (x.it.status !== 'completed') { offen.push({ x, alter: cOk ? Math.floor((Date.now() - c) / 864e5) : null }); return; }
      const von = m.x || '';
      if (!(von === me || (eigen && !(von.startsWith('person.') && von !== me)))) return;
      const t = new Date(m.xt || x.it.completed || '');
      if (isNaN(t)) return;
      fertig.push({ tag: fueIso(t), std: t.getHours(), h: cOk ? Math.max(0, (t - c) / 36e5) : null, d: String(m.d || '').slice(0, 10), k: x.k, x });
    });
    return { fertig, neu, offen };
  }
  /** Mein Tag je Tag ({Tag: [geplant, geschafft]}): gemerkt von der Integration, heute live aus den Aufgaben */
  _stMeinTag(h0) {
    const me = this._person(); const d = this._stDaten;
    const p = d && d.persons.find((x) => x.id === me);
    const tage = { ...((p && p.myday) || {}) };
    const h = fueIso(h0); let plan = 0; let ok = 0;
    this._aufgaben().forEach((x) => {
      if (x.m.day !== h) return; plan++;
      if (x.it.status === 'completed') { const t = new Date(x.m.xt || x.it.completed || ''); if (!isNaN(t) && fueIso(t) === h) ok++; }
    });
    if (plan) tage[h] = [plan, ok]; else delete tage[h];
    return { tage, seit: (d && d.since) || '' };
  }
  _stKachel(cls, ic, titel, wert, einheit, ...unter) {
    return fueStEl('div', 'sx-kpi' + (cls ? ' ' + cls : ''), fueStEl('div', 'sx-kt', fueSym(ic, 16), fueStEl('span', '', titel)),
      fueStEl('div', 'sx-kw', wert, einheit ? fueStEl('small', '', einheit) : null), fueStEl('div', 'sx-ks', ...unter));
  }
  _stDelta(jetzt, vorher, art) {
    if (!vorher) return null;
    const p = Math.round((jetzt - vorher) / vorher * 100);
    const zu = art === 'woche' ? 'zur Vorwoche' : art === 'jahr' ? 'zum Vorjahr' : 'zum Vormonat';
    return fueStEl('span', 'sx-delta' + (p < 0 ? ' runter' : ''), fueSym(p < 0 ? 'mdi:arrow-down' : 'mdi:arrow-up', 14), fueStEl('span', '', `${Math.abs(p)} %`), fueStEl('span', 'sx-zu', zu));
  }
  _stKarte(ic, titel, ...inhalt) {
    return fueStEl('div', 'sx-karte', fueStEl('div', 'sx-kh', fueSym(ic, 20), fueStEl('span', '', titel)), ...inhalt);
  }
  _stBreite(halb) {
    const w = this.clientWidth || 800;
    if (w <= 720) return Math.max(260, w - 64);
    const haupt = w - (w > 1000 ? 324 : 96) - 40;
    return Math.max(280, Math.round(halb && haupt > 700 ? (haupt - 12) / 2 - 40 : haupt - 40));
  }
  _stIch(z, h0) {
    const { fertig, neu, offen } = this._stEigene();
    const vor = fueStatZeitraum(z.art, (this._stVers || 0) - 1, h0);
    const im = fertig.filter((f) => z.im(f.tag)); const imVor = fertig.filter((f) => vor.im(f.tag));
    const neuIm = neu.filter((t) => z.im(t));
    const { tage, seit } = this._stMeinTag(h0); const h = fueIso(h0);
    const mtIm = Object.entries(tage).filter(([t]) => z.im(t) && t < h);
    const plan = mtIm.reduce((s, [, v]) => s + v[0], 0); const ok = mtIm.reduce((s, [, v]) => s + v[1], 0);
    let serie = 0; for (let d = new Date(h0); ; ) { d.setDate(d.getDate() - 1); const v = tage[fueIso(d)]; if (!v || v[1] < v[0]) break; serie++; }
    const out = [];
    // Kennzahlen
    const k = fueStEl('div', 'sx-kpis');
    const mtUnter = plan ? [fueStEl('span', '', `${ok} von ${plan} geschafft`), serie > 1 && !this._stVers ? fueStEl('span', '', ` · ${serie} Tage in Folge alles`) : null]
      : [fueStEl('span', '', seit ? `zählt ab ${fueAusIso(seit).toLocaleDateString(fueLoc())}` : 'Noch keine Daten')];
    k.appendChild(this._stKachel('hero', 'mdi:white-balance-sunny', 'Mein Tag geschafft', plan ? fueZahl(Math.round(ok / plan * 100), 0) : '–', plan ? '%' : '', ...mtUnter));
    const delta = this._stDelta(im.length, imVor.length, z.art);
    k.appendChild(this._stKachel('', 'mdi:check-circle-outline', 'Erledigt', fueZahl(im.length, 0), '',
      fueStEl('span', '', `Ø ${fueZahl(im.length / z.tage)}`), fueStEl('span', '', ' am Tag'), delta ? ' · ' : null, delta));
    const liege = fueMedian(im.map((f) => f.h).filter((v) => v !== null));
    const [lw, le] = liege === null ? ['–', ''] : fueDauer(liege);
    k.appendChild(this._stKachel('', 'mdi:timer-sand', 'Typische Liegezeit', lw, le ? ' ' + le : '', fueStEl('span', '', 'vom Anlegen bis Erledigt (Median)')));
    const mitD = im.filter((f) => f.d); const puenktlich = mitD.filter((f) => f.tag <= f.d).length;
    k.appendChild(this._stKachel('', 'mdi:calendar-check-outline', 'Pünktlich', mitD.length ? fueZahl(Math.round(puenktlich / mitD.length * 100), 0) : '–', mitD.length ? '%' : '',
      fueStEl('span', '', mitD.length ? `${puenktlich} von ${mitD.length} mit Fälligkeit` : 'keine fälligen Aufgaben')));
    out.push(k);
    const raster = fueStEl('div', 'sx-raster');
    raster.append(this._stMeinTagKarte(z, tage, seit, h), this._stFlussKarte(z, im, neuIm, offen.length));
    raster.append(this._stAufschiebenKarte(im, offen, z, tage), this._stRhythmusKarte(im, 'Am meisten geschafft:'));
    out.push(raster);
    out.push(fueStEl('div', 'sx-hinweis', fueSym('mdi:information-outline', 16), fueStEl('span', '',
      seit ? `Mein Tag und „liegen geblieben“ zählt TodoBear seit ${fueAusIso(seit).toLocaleDateString(fueLoc())}, alles andere ab der ersten Aufgabe.` : 'Mein Tag zählt TodoBear, sobald die Integration mindestens Version 0.13.0 hat.')));
    return out;
  }
  _stMeinTagKarte(z, tage, seit, h) {
    const f = fueStatFaecher(z);
    const werte = f.map((b) => {
      let p = 0; let o = 0; let da = false;
      Object.entries(tage).forEach(([t, v]) => { if (t >= b.von && t < b.bis) { p += v[0]; o += v[1]; da = true; } });
      return { b, p, o, da, heute: z.art !== 'jahr' && b.von === h };
    });
    const mit = werte.filter((w) => w.da && !w.heute);
    const karte = this._stKarte('mdi:white-balance-sunny', 'Mein Tag');
    if (!mit.length && !werte.some((w) => w.heute && w.da)) {
      karte.appendChild(fueStEl('div', 'sx-ku', seit && seit > z.vonI ? `Mein Tag zählt ab ${fueAusIso(seit).toLocaleDateString(fueLoc())}.` : 'In diesem Zeitraum stand nichts in Mein Tag.'));
      return karte;
    }
    const n = z.art === 'jahr' ? mit.reduce((s, w) => s + Object.keys(tage).filter((t) => t >= w.b.von && t < w.b.bis).length, 0) : mit.length;
    if (mit.length) karte.appendChild(fueStEl('div', 'sx-ku', `Ø ${fueZahl(mit.reduce((s, w) => s + w.p, 0) / n)} geplant · Ø ${fueZahl(mit.reduce((s, w) => s + w.o, 0) / n)} geschafft`));
    const max = Math.max(1, ...werte.map((w) => w.p));
    const viel = werte.length > 16;
    const saeulen = fueStEl('div', 'sx-mt' + (viel ? ' viel' : ''));
    werte.forEach((w, i) => {
      const s = fueStEl('div', 'sx-s' + (w.heute ? ' heute' : '') + (w.da && w.p && w.o >= w.p ? ' voll' : ''));
      s.style.height = `${Math.round(w.p / max * 100)}%`;
      if (w.p > w.o) { const r = fueStEl('div', 'sx-rest'); r.style.flex = String(w.p - w.o); s.appendChild(r); }
      if (w.o) { const o = fueStEl('div', 'sx-ok'); o.style.flex = String(w.o); s.appendChild(o); }
      if (!viel && w.da && w.p && w.o >= w.p && !w.heute) s.appendChild(fueSym('mdi:star-four-points', 12));
      s.title = `${w.b.lang}: ${w.o} von ${w.p}`;
      const zeigen = z.art !== 'monat' || i % 7 === 0 || i === werte.length - 1;
      const lbl = fueStEl('div', 'sx-lbl', zeigen ? (z.art === 'woche' ? w.b.wt : w.b.kurz) : '\u00a0');
      if (z.art === 'woche') lbl.append(fueStEl('br'), fueDe() ? `${w.b.kurz}.` : w.b.kurz);
      saeulen.appendChild(fueStEl('div', 'sx-tag' + (w.heute ? ' heute' : ''), fueStEl('div', 'sx-platz', s), lbl));
    });
    karte.appendChild(saeulen);
    karte.appendChild(fueStEl('div', 'sx-legende', fueStEl('span', '', fueStEl('i', 'c1'), 'geschafft'), fueStEl('span', '', fueStEl('i', 'c1w'), 'liegen geblieben'),
      viel ? null : fueStEl('span', '', fueSym('mdi:star-four-points', 12), 'alles geschafft')));
    return karte;
  }
  _stFlussKarte(z, fertig, neu, offenJetzt) {
    const f = fueStatFaecher(z);
    const raus = f.map((b) => fertig.filter((x) => x.tag >= b.von && x.tag < b.bis).length);
    const rein = f.map((b) => neu.filter((t) => t >= b.von && t < b.bis).length);
    const karte = this._stKarte('mdi:swap-vertical', 'Neu und erledigt');
    const diff = neu.length - fertig.length;
    const zahl = (w, t, extra) => fueStEl('div', 'sx-mz', fueStEl('b', '', w, extra || null), fueStEl('span', '', t));
    karte.appendChild(fueStEl('div', 'sx-mzeile', zahl(fueZahl(neu.length / z.tage), 'neu pro Tag'), zahl(fueZahl(fertig.length / z.tage), 'erledigt pro Tag'),
      zahl(fueZahl(offenJetzt, 0), 'offen jetzt', diff ? fueStEl('span', 'sx-delta' + (diff > 0 ? ' mehr' : ' runter'), fueSym(diff > 0 ? 'mdi:arrow-up' : 'mdi:arrow-down', 14), String(Math.abs(diff))) : null)));
    const W = this._stBreite(true); const H = 64; const L = 26; const n = f.length; const bw = (W - L) / n;
    const max = fueRund(Math.max(1, ...raus, ...rein)); const y0 = H + 4;
    let s = `<svg viewBox="0 0 ${W} ${H * 2 + 30}" width="100%" role="img" aria-hidden="true" style="display:block;overflow:visible">`;
    [max / 2, max].forEach((v) => {
      const yo = y0 - v / max * H; const yu = y0 + 2 + v / max * H;
      s += `<line x1="${L}" x2="${W}" y1="${yo}" y2="${yo}" class="sx-gitter"/><text x="${L - 6}" y="${yo + 3.5}" class="sx-ax" text-anchor="end">${fueZahl(v, 0)}</text>`;
      s += `<line x1="${L}" x2="${W}" y1="${yu}" y2="${yu}" class="sx-gitter"/><text x="${L - 6}" y="${yu + 3.5}" class="sx-ax" text-anchor="end">${fueZahl(v, 0)}</text>`;
    });
    const gap = Math.min(3, bw * 0.25);
    f.forEach((b, i) => {
      const x = L + i * bw + gap / 2; const w = bw - gap;
      s += fueSaeule(x, y0, w, raus[i] / max * H, true, 'var(--sx-c1)') + fueSaeule(x, y0 + 2, w, rein[i] / max * H, false, 'var(--sx-c2)');
      const zeigen = z.art !== 'monat' || i % 7 === 0 || i === n - 1;
      if (zeigen) s += `<text x="${(x + w / 2).toFixed(1)}" y="${H * 2 + 26}" class="sx-ax" text-anchor="middle">${z.art === 'woche' ? b.wt : b.kurz}</text>`;
    });
    s += `<line x1="${L}" x2="${W}" y1="${y0 + 1}" y2="${y0 + 1}" class="sx-achse"/></svg>`;
    const bild = fueStEl('div', 'sx-bild'); bild.innerHTML = s;
    karte.appendChild(bild);
    karte.appendChild(fueStEl('div', 'sx-legende', fueStEl('span', '', fueStEl('i', 'c1'), 'erledigt (nach oben)'), fueStEl('span', '', fueStEl('i', 'c2'), 'neu angelegt (nach unten)')));
    return karte;
  }
  _stAufschiebenKarte(fertig, offen, z, tage) {
    const karte = this._stKarte('mdi:sleep', 'Aufschieben', fueStEl('div', 'sx-ku', 'Wie lange eine Aufgabe liegt, bis du sie erledigst'));
    const grenzen = [[1, '< 1 Stunde'], [24, '< 1 Tag'], [72, '1 bis 3 Tage'], [168, '3 bis 7 Tage'], [336, '1 bis 2 Wochen'], [Infinity, 'länger']];
    const z0 = grenzen.map(() => 0);
    fertig.forEach((f) => { if (f.h === null) return; z0[grenzen.findIndex(([g]) => f.h < g)]++; });
    const max = Math.max(1, ...z0);
    grenzen.forEach(([, t], i) => {
      const bar = fueStEl('div', 'sx-bar' + (z0[i] ? '' : ' null')); bar.style.width = `${z0[i] / max * 100}%`;
      karte.appendChild(fueStEl('div', 'sx-hb', fueStEl('span', '', t), fueStEl('div', 'sx-spur', bar), fueStEl('em', '', fueZahl(z0[i], 0))));
    });
    const spaet = fertig.filter((f) => f.d && f.tag > f.d);
    const tageSpaet = spaet.map((f) => (fueAusIso(f.tag) - fueAusIso(f.d)) / 864e5);
    const mt = Object.entries(tage).filter(([t]) => z.im(t) && t < fueIso(new Date()));
    const liegen = mt.reduce((s, [, v]) => s + Math.max(0, v[0] - v[1]), 0);
    karte.appendChild(fueStEl('div', 'sx-duo',
      fueStEl('div', 'sx-mini', fueStEl('b', '', `${fueZahl(spaet.length, 0)}×`), fueStEl('span', '', 'nach Fälligkeit erledigt'), spaet.length ? fueStEl('span', '', `Ø ${fueZahl(tageSpaet.reduce((a, b) => a + b, 0) / spaet.length)} Tage zu spät`) : null),
      fueStEl('div', 'sx-mini', fueStEl('b', '', mt.length ? `${fueZahl(liegen, 0)}×` : '–'), fueStEl('span', '', 'in Mein Tag liegen geblieben'))));
    const vorHer = offen.filter((o) => (o.alter !== null && o.alter >= 7) || (+o.x.m.mv || 0) >= 2)
      .sort((a, b) => ((+b.x.m.mv || 0) - (+a.x.m.mv || 0)) || ((b.alter || 0) - (a.alter || 0))).slice(0, 3);
    if (vorHer.length) {
      const liste = fueStEl('div', 'sx-dauer', fueStEl('div', 'sx-dk', 'Schiebst du vor dir her'));
      vorHer.forEach((o) => {
        const mv = +o.x.m.mv || 0;
        const unter = fueStEl('small', '', fueTitelEl(this._titel(o.x.k), 14), mv ? fueStEl('span', '', ` · ${mv}× liegen geblieben`) : null);
        const zeile = fueStEl('button', 'sx-dz', fueStEl('span', 'sx-kr'), fueStEl('span', 'sx-dt', fueStEl('span', 'sx-dn', o.x.it.summary), unter),
          o.alter !== null ? fueStEl('span', 'sx-pill', o.alter === 1 ? '1 Tag' : `${o.alter} Tage`) : null);
        zeile.addEventListener('click', () => { this._sicht = o.x.k; this._sel = o.x.it.uid; this._zeichnen(); });
        liste.appendChild(zeile);
      });
      karte.appendChild(liste);
    }
    return karte;
  }
  _stRhythmusKarte(fertig, satz) {
    const m = [0, 1, 2, 3, 4, 5, 6].map(() => [0, 0, 0, 0]);
    fertig.forEach((f) => { m[fueWt(f.tag)][fueSlot(f.std)]++; });
    const max = Math.max(0, ...m.flat());
    const karte = this._stKarte('mdi:clock-outline', 'Rhythmus');
    if (!max) { karte.appendChild(fueStEl('div', 'sx-ku', 'Noch nichts erledigt in diesem Zeitraum.')); return karte; }
    let bt = 0; let bs = 0; m.forEach((r, i) => r.forEach((v, j) => { if (v > m[bt][bs]) { bt = i; bs = j; } }));
    karte.appendChild(fueStEl('div', 'sx-ku', fueStEl('span', '', satz), ' ', fueStEl('b', '', fueWtName(bt, 'long')), ', ', fueStEl('b', '', FUE_SLOTS_KLEIN[bs])));
    const hm = fueStEl('div', 'sx-hm', fueStEl('div'), ...FUE_SLOTS.map((s) => fueStEl('div', 'sx-hk', s)));
    m.forEach((r, i) => {
      hm.appendChild(fueStEl('div', 'sx-hr', fueWtName(i)));
      r.forEach((v) => {
        const a = v ? 0.14 + 0.86 * v / max : 0.05;
        const c = fueStEl('div', 'sx-z' + (a > 0.58 ? ' hell' : ''), v >= max * 0.75 ? fueZahl(v, 0) : '');
        c.style.setProperty('--a', a.toFixed(2)); c.title = String(v);
        hm.appendChild(c);
      });
    });
    karte.append(hm, fueStEl('div', 'sx-legende', fueStEl('span', '', 'bis 12 Uhr · 12 bis 17 · 17 bis 21 · ab 21 Uhr')));
    return karte;
  }
  _stListen(z) {
    const { fertig, offen } = this._stEigene();
    const me = this._person();
    const zeilen = new Map();
    const zeile = (k) => { if (!zeilen.has(k)) zeilen.set(k, { k, e: 0, o: 0, n: 0, h: [], alt: null, kinder: new Map() }); return zeilen.get(k); };
    const ober = (k) => { const g = !k.startsWith('g:') && this._gruppe(k); return g ? 'grp:' + g : k; };
    const ziele = (k) => { const o = ober(k); const r = [zeile(o)]; if (o !== k) { const p = zeile(o); if (!p.kinder.has(k)) p.kinder.set(k, { k, e: 0, o: 0, n: 0, h: [], alt: null }); r.push(p.kinder.get(k)); } return r; };
    fertig.filter((f) => z.im(f.tag)).forEach((f) => ziele(f.k).forEach((r) => { r.e++; if (f.h !== null) r.h.push(f.h); }));
    offen.forEach((o) => ziele(o.x.k).forEach((r) => { r.o++; if (o.alter !== null) r.alt = Math.max(r.alt || 0, o.alter); }));
    this._aufgaben().forEach((x) => {
      const c = x.m.c ? new Date(x.m.c) : null;
      if (c && !isNaN(c) && z.im(fueIso(c)) && (x.e === this._ent || x.m.cp === me)) ziele(x.k).forEach((r) => { r.n++; });
    });
    const reihen = [...zeilen.values()].filter((r) => r.e || r.o || r.n).sort((a, b) => (b.e - a.e) || (b.o - a.o));
    const out = [];
    const name = (k) => fueEmoji(this._titel(k)).rest || this._titel(k);
    const einsicht = [];
    const wachs = reihen.filter((r) => r.n >= 3 && r.n > r.e).sort((a, b) => (b.n - b.e) - (a.n - a.e))[0];
    if (wachs) einsicht.push(`„${name(wachs.k)}“ wächst: ${wachs.n} neu, ${wachs.e} erledigt.`);
    const lang = reihen.filter((r) => r.h.length >= 3 && fueMedian(r.h) >= 48).sort((a, b) => fueMedian(b.h) - fueMedian(a.h))[0];
    if (lang) { const [w, e] = fueDauer(fueMedian(lang.h)); einsicht.push(`In „${name(lang.k)}“ liegen Aufgaben am längsten, typisch ${w} ${e}.`); }
    const leer = reihen.find((r) => !r.o && r.e);
    if (leer) einsicht.push(`„${name(leer.k)}“ ist leer.`);
    if (einsicht.length) out.push(fueStEl('div', 'sx-einsicht', fueSym('mdi:lightbulb-on-outline', 22), fueStEl('div', '', ...einsicht.map((t) => fueStEl('div', '', t)))));
    if (!reihen.length) { out.push(fueStEl('div', 'sx-karte sx-ku', 'In diesem Zeitraum ist in deinen Listen nichts passiert.')); return out; }
    const box = fueStEl('div', 'sx-listen');
    const offenG = this._stOffen || (this._stOffen = new Set());
    const malen = (r, kind) => {
      const grp = r.k.startsWith('grp:'); const geteilt = r.k.startsWith('g:');
      const titel = fueTitelEl(this._titel(r.k), 20);
      const ic = fueEmoji(this._titel(r.k)).e ? null : fueSym(grp ? 'mdi:folder-outline' : geteilt ? 'mdi:account-multiple-outline' : 'mdi:format-list-bulleted', 22);
      const kopf = fueStEl(grp ? 'button' : 'div', 'sx-lk', ic, fueStEl('span', 'sx-ln', titel, grp ? fueStEl('small', '', r.kinder.size === 1 ? '1 Liste' : `${r.kinder.size} Listen`) : null),
        grp ? fueSym(offenG.has(r.k) ? 'mdi:chevron-up' : 'mdi:chevron-down', 22) : null);
      if (grp) { kopf.setAttribute('aria-expanded', String(offenG.has(r.k))); kopf.addEventListener('click', () => { if (offenG.has(r.k)) offenG.delete(r.k); else offenG.add(r.k); this._zeichnen(); }); }
      const balken = fueStEl('div', 'sx-lbalken');
      if (r.e) { const e = fueStEl('i', 'e'); e.style.flex = String(r.e); balken.appendChild(e); }
      if (r.o) { const o = fueStEl('i', 'o'); o.style.flex = String(r.o); balken.appendChild(o); }
      const lz = fueMedian(r.h); const [lw, le] = lz === null ? ['–', ''] : fueDauer(lz);
      const wert = (w, t, cls) => fueStEl('div', '', fueStEl('b', cls || '', w), fueStEl('span', '', t));
      const werte = fueStEl('div', 'sx-lw', wert(fueZahl(r.e, 0), 'erledigt'), wert(fueZahl(r.o, 0), 'offen'), wert(fueZahl(r.n, 0), 'neu'),
        wert(le ? `${lw} ${le}` : lw, 'Liegezeit', lz !== null && lz >= 72 ? 'warn' : ''), wert(r.alt === null || !r.o ? '–' : r.alt === 0 ? 'heute' : r.alt === 1 ? '1 Tag' : `${r.alt} Tage`, 'älteste offen'));
      box.appendChild(fueStEl('div', 'sx-lz' + (kind ? ' kind' : ''), kopf, balken, werte));
      if (grp && offenG.has(r.k)) [...r.kinder.values()].filter((c) => c.e || c.o || c.n).sort((a, b) => (b.e - a.e) || (b.o - a.o)).forEach((c) => malen(c, true));
    };
    reihen.forEach((r) => malen(r, false));
    out.push(box);
    out.push(fueStEl('div', 'sx-legende sx-unten', fueStEl('span', '', fueStEl('i', 'c1'), 'im Zeitraum erledigt'), fueStEl('span', '', fueStEl('i', 'c1w'), 'jetzt offen')));
    return out;
  }
  // Drei Bären des Zeitraums (Haushalt): Fleißbär (meiste Aufgaben erledigt), Einkaufsbär (meiste Einkäufe abgehakt),
  // Speed-Bär (kürzeste typische Liegezeit, zählt erst ab einigen erledigten Aufgaben je Person). Gleichstand: alle
  // Gleichen teilen sich den Titel (bei der Liegezeit gleich, was gleich angezeigt wird). Ohne Werte bleibt der Titel frei.
  // Je Titel ein zufälliger Bär aus FUE_TB, neu gewürfelt bei jedem Öffnen der Statistik. Die Bären bewegen sich 5 s lang,
  // danach blinzeln sie nur noch; Antippen einer Kachel spielt es erneut ab. Gleiche Regeln: manager._bears (Push).
  _stBaeren(z, P, h) {
    if (!this._stBaerWahl) { const r = () => Math.floor(Math.random() * 3); this._stBaerWahl = { fleiss: r(), einkauf: r(), tempo: r() }; this._stBaerBis = Date.now() + 5000; }
    const mind = z.art === 'woche' ? 3 : z.art === 'jahr' ? 10 : 5;
    const zeit = z.art === 'woche' ? 'der Woche' : z.art === 'jahr' ? 'des Jahres' : 'des Monats';
    const liste = (namen) => { try { return new Intl.ListFormat(fueLoc(), { type: 'conjunction' }).format(namen); } catch (e) { return namen.join(', '); } };
    const kachel = (art, titel, sym, name, werte, wertText, kleinBesser, leerText) => {
      const ok = P.map((p, i) => ({ p, v: werte[i] })).filter((x) => x.v !== null && (kleinBesser || x.v > 0));
      const k = fueStEl('div', `sx-bt ${art}`);
      const v = FUE_TB.baeren[titel][this._stBaerWahl[titel]];
      const bild = fueStEl('div', 'sx-bbild'); bild.style.setProperty('--w', +/viewBox="0 0 (\d+)/.exec(v.svg)[1] / 100); bild.innerHTML = v.svg;
      if (!ok.length) {
        k.classList.add('frei');
        k.append(fueStEl('span', 'sx-bav', fueStEl('span', 'sx-bfrei', fueSym(sym, 26))),
          fueStEl('div', 'sx-bx', fueStEl('small', '', name), fueStEl('b', '', 'Noch frei'), fueStEl('span', '', leerText)), bild);
        return k;
      }
      const best = kleinBesser ? Math.min(...ok.map((x) => x.v)) : Math.max(...ok.map((x) => x.v));
      const wer = ok.filter((x) => wertText(x.v) === wertText(best)).map((x) => x.p);
      const avs = fueStEl('span', 'sx-bav' + (wer.length > 1 ? ' mehr' : ''));
      wer.slice(0, 3).forEach((p) => { const av = this._avatar(p.id); av.classList.add('sx-av'); avs.appendChild(av); });
      avs.appendChild(fueStEl('span', 'sx-bsym', fueSym(sym, 18)));
      k.append(avs, fueStEl('div', 'sx-bx', fueStEl('small', '', name), fueStEl('b', '', liste(wer.map((p) => p.name))),
        fueStEl('span', '', (wer.length > 1 && !kleinBesser ? 'je ' : '') + wertText(best))), bild);
      return k;
    };
    const aufg = (v) => `${fueZahl(v, 0)} ${v === 1 ? 'Aufgabe' : 'Aufgaben'} erledigt`;
    const eink = (v) => `${fueZahl(v, 0)} ${v === 1 ? 'Einkauf' : 'Einkäufe'} abgehakt`;
    const tempo = (v) => `typische Liegezeit ${fueDauer(v).join(' ')}`;
    const laeuft = h < z.bisI;
    const el = fueStEl('div', 'sx-baeren',
      fueStEl('div', 'sx-bk', fueStEl('b', '', `Bären ${zeit}`), laeuft ? fueStEl('small', '', 'läuft noch') : null),
      fueStEl('div', 'sx-bg',
        kachel('fleiss', 'fleiss', 'mdi:crown', 'Fleißbär', P.map((p) => p.n), aufg, false, 'Die erste erledigte Aufgabe zählt'),
        kachel('einkauf', 'einkauf', 'mdi:cart', 'Einkaufsbär', P.map((p) => p.shop), eink, false, 'Der erste Einkauf zählt'),
        kachel('tempo', 'tempo', 'mdi:lightning-bolt', 'Speed-Bär', P.map((p) => (p.n >= mind ? p.liege : null)), tempo, true, `ab ${mind} erledigten Aufgaben je Person`)));
    const spielen = () => {
      const rest = this._stBaerBis - Date.now(); clearTimeout(el._t);
      el.classList.toggle('an', rest > 0); if (rest > 0) el._t = setTimeout(() => el.classList.remove('an'), rest);
    };
    spielen();
    el.addEventListener('click', (e) => { if (!e.target.closest('.sx-bt:not(.frei)')) return; this._stBaerBis = Date.now() + 5000; spielen(); });
    return el;
  }
  _stHaushalt(z, h0) {
    const d = this._stDaten; const out = [];
    if (!d) {
      out.push(fueStEl('div', 'sx-karte sx-leer', fueSym(this._stLaedt ? 'mdi:progress-clock' : 'mdi:cloud-off-outline', 22),
        fueStEl('span', '', this._stLaedt ? 'Lädt …' : 'Der Vergleich braucht eine Verbindung zu Home Assistant.')));
      return out;
    }
    const h = fueIso(h0);
    const P = d.persons.map((p) => {
      const done = (p.done || []).filter((r) => z.im(r[0]));
      const md = Object.entries(p.myday || {}).filter(([t]) => z.im(t) && t < h);
      const plan = md.reduce((s, [, v]) => s + v[0], 0); const ok = md.reduce((s, [, v]) => s + v[1], 0);
      return { id: p.id, name: p.name || p.id.split('.')[1], done, n: done.length, shop: (p.shop || []).filter((t) => z.im(t)).length,
        geteilt: done.filter((r) => r[3]).length, quote: plan ? Math.round(ok / plan * 100) : null, liege: fueMedian(done.map((r) => r[2]).filter((v) => v !== null && v !== undefined)) };
    });
    if (P.length > 1) out.push(this._stBaeren(z, P, h));
    const raster = fueStEl('div', 'sx-raster');
    const vg = this._stKarte('mdi:scale-balance', 'Wer macht wie viel', fueStEl('div', 'sx-ku', P.length === 1 ? 'Im Haushalt gibt es bisher nur eine Person.' : 'Alle Personen im Zeitraum'));
    const metrik = (titel, unter, wert, text) => {
      const werte = P.map(wert); const max = Math.max(0, ...werte.filter((v) => v !== null));
      if (!werte.some((v) => v !== null)) return;
      const g = fueStEl('div', 'sx-vg', fueStEl('div', 'sx-vt', fueStEl('span', '', titel), unter ? fueStEl('small', '', unter) : null));
      P.forEach((p, i) => {
        const bar = fueStEl('div', 'sx-bar'); bar.style.width = werte[i] === null || !max ? '0' : `${werte[i] / max * 100}%`; bar.style.background = this._farbe(p.id);
        const av = this._avatar(p.id); av.classList.add('sx-avk');
        g.appendChild(fueStEl('div', 'sx-pz', fueStEl('span', 'sx-pn', av, fueStEl('span', '', p.name)), fueStEl('div', 'sx-spur', bar), fueStEl('em', '', werte[i] === null ? '–' : text(werte[i]))));
      });
      vg.appendChild(g);
    };
    metrik('Aufgaben erledigt', '', (p) => p.n, (v) => fueZahl(v, 0));
    metrik('Mein Tag geschafft', '', (p) => p.quote, (v) => `${fueZahl(v, 0)} %`);
    metrik('Einkäufe abgehakt', '', (p) => p.shop, (v) => fueZahl(v, 0));
    if (P.some((p) => p.geteilt)) metrik('Geteilte Aufgaben erledigt', '', (p) => p.geteilt, (v) => fueZahl(v, 0));
    metrik('Typische Liegezeit', 'kürzer ist besser', (p) => p.liege, (v) => fueDauer(v).join(' '));
    raster.appendChild(vg);
    // Erledigt je Tag, Woche oder Monat
    const f = fueStatFaecher(z, z.art === 'monat');
    const titel = z.art === 'woche' ? 'Erledigt je Tag' : z.art === 'jahr' ? 'Erledigt je Monat' : 'Erledigt je Woche';
    const reihe = P.map((p) => f.map((b) => p.done.filter((r) => r[0] >= b.von && r[0] < b.bis).length));
    const W = this._stBreite(true); const H = 120; const L = 24;
    const max = fueRund(Math.max(1, ...reihe.flat())); const gw = (W - L) / f.length;
    const bw = Math.max(3, Math.min(30, (gw - 8) / P.length - 2)); const zahlen = f.length * P.length <= 16;
    let s = `<svg viewBox="0 0 ${W} ${H + 24}" width="100%" aria-hidden="true" style="display:block;overflow:visible">`;
    [max / 2, max].forEach((v) => { const y = H - v / max * (H - 14); s += `<line x1="${L}" x2="${W}" y1="${y}" y2="${y}" class="sx-gitter"/><text x="${L - 6}" y="${y + 3.5}" class="sx-ax" text-anchor="end">${fueZahl(v, 0)}</text>`; });
    f.forEach((b, i) => {
      const x0 = L + i * gw + (gw - (bw + 2) * P.length + 2) / 2;
      P.forEach((p, j) => {
        const v = reihe[j][i]; const hh = v / max * (H - 14); const x = x0 + j * (bw + 2);
        s += fueSaeule(x, H, bw, hh, true, this._farbe(p.id));
        if (zahlen && v) s += `<text x="${(x + bw / 2).toFixed(1)}" y="${(H - hh - 5).toFixed(1)}" class="sx-wert" text-anchor="middle">${v}</text>`;
      });
      if (z.art !== 'jahr' || i % 2 === 0) s += `<text x="${(L + i * gw + gw / 2).toFixed(1)}" y="${H + 18}" class="sx-ax" text-anchor="middle">${z.art === 'woche' ? b.wt : b.kurz}</text>`;
    });
    s += `<line x1="${L}" x2="${W}" y1="${H}" y2="${H}" class="sx-achse"/></svg>`;
    const bild = fueStEl('div', 'sx-bild'); bild.innerHTML = s;
    const leg = fueStEl('div', 'sx-legende');
    P.forEach((p) => { const i = fueStEl('i'); i.style.background = this._farbe(p.id); leg.appendChild(fueStEl('span', '', i, p.name)); });
    const minis = fueStEl('div', 'sx-duo');
    P.forEach((p) => {
      const m = [0, 1, 2, 3, 4, 5, 6].map(() => [0, 0, 0, 0]); p.done.forEach((r) => { m[fueWt(r[0])][fueSlot(r[1])]++; });
      let bt = 0; let bs = 0; m.forEach((r, i) => r.forEach((v, j) => { if (v > m[bt][bs]) { bt = i; bs = j; } }));
      minis.appendChild(fueStEl('div', 'sx-mini', fueStEl('b', '', p.name), p.n ? fueStEl('span', '', fueStEl('span', '', 'am meisten:'), ' ', fueWtName(bt, 'long'), ', ', fueStEl('span', '', FUE_SLOTS_KLEIN[bs])) : fueStEl('span', '', 'noch nichts erledigt')));
    });
    raster.appendChild(this._stKarte('mdi:chart-bar', titel, fueStEl('div', 'sx-ku', 'Aufgaben, ohne Einkäufe'), bild, leg, P.length > 1 ? minis : null));
    out.push(raster);
    out.push(fueStEl('div', 'sx-hinweis', fueSym('mdi:shield-account-outline', 16), fueStEl('span', '', 'Hier stehen nur Zahlen, keine Aufgaben. Eigene Listen der anderen bleiben privat.')));
    if (this._stFehler || !fueOffline.verbunden()) out.push(fueStEl('div', 'sx-hinweis', fueSym('mdi:cloud-off-outline', 16), fueStEl('span', '', 'Stand der letzten Verbindung.')));
    return out;
  }
  getCardSize() { return 8; }
  getGridOptions() { return { columns: 'full' }; }
}
Object.assign(FueListen.prototype, FUE_AUSWAHL);
if (!customElements.get('todo-app-listen')) customElements.define('todo-app-listen', FueListen);
// Seite „To Do“ in der Seitenleiste (von der Integration angemeldet): die Listen-Karte über die ganze Fläche.
// Mit ?kiosk oder eingebettet (Handy- und Windows-App) ohne Seitenleiste und Menüknopf von Home Assistant.
const fueKiosk = () => fueAppSeite() || window.self !== window.top;
// In der App den Hinweis „Verbindung getrennt. Wird erneut verbunden …“ von Home Assistant weglassen: Nach 5 min im
// Hintergrund trennt HA selbst, beim Zurückholen blitzte er darum jedes Mal kurz auf. Bleibt die Verbindung weg, meldet
// das der eigene Hinweis (fueOffline, nach 5 s). Andere Hinweise von HA und das Schließen (duration 0) bleiben.
// Die Karten laden auf jeder HA-Seite, darum nur auf der Seite „To Do“ selbst.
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
      .inhalt{height:100%;overflow:auto;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:rgba(127,127,127,.45) transparent}
      @media (pointer:coarse){.inhalt{scrollbar-width:none}.inhalt::-webkit-scrollbar{display:none}}
      :host([kopf]) .inhalt{height:calc(100% - var(--header-height,56px))}
    </style><div class="kopf"><span class="mb"></span><b>To Do</b></div><div class="inhalt" data-fue-roll></div>`;
  }
  set hass(hass) {
    this._hass = hass;
    if (!this._karte) {
      this._karte = document.createElement('todo-app-listen'); this._karte.setAttribute('seite', ''); this._karte.setConfig({});
      this.shadowRoot.querySelector('.inhalt').appendChild(this._karte);
    }
    this._karte.hass = hass;
    this._kopf();
  }
  set narrow(n) { this._narrow = n; this._kopf(); }
  set panel(p) { this._panel = p; }
  set route(r) { this._route = r; }
  connectedCallback() { if (fueKiosk()) fueKioskHuelle(); }
  _kopf() {
    const zeigen = !!this._narrow && !fueKiosk();
    this.toggleAttribute('kopf', zeigen);
    if (!zeigen || !this._hass) return;
    if (!this._mb) { this._mb = document.createElement('ha-menu-button'); this.shadowRoot.querySelector('.mb').appendChild(this._mb); }
    this._mb.hass = this._hass; this._mb.narrow = this._narrow;
  }
}
if (!customElements.get('todo-app-panel')) customElements.define('todo-app-panel', TodoAppPanel);

window.customCards.push({ type: 'todo-app-listen', name: fueT('TodoBear: Listen'), description: fueT('Persönliche Aufgaben je Benutzer plus gemeinsame Einkaufsliste') });

