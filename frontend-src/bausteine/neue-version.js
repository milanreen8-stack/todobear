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

