// Sprache der Hülle
// Sprache wie Home Assistant (dort gewählt) oder wie das Gerät; alles außer Deutsch wird Englisch. Übersetzt wird
// die fertige Seite (Text, placeholder, aria-label), wie in den Karten.
const LANG = (() => { try { return String(JSON.parse(localStorage.getItem('selectedLanguage') || 'null') || navigator.language || 'de'); } catch (e) { return navigator.language || 'de'; } })().toLowerCase();
const DE = LANG.startsWith('de');
const EN = new Map(Object.entries({
  'TodoBear öffnen': 'Open TodoBear', 'Hinzufügen': 'Add', 'TodoBear installieren': 'Install TodoBear',
  'Als eigene App auf dem Startbildschirm.': 'As its own app on the home screen.', 'Später': 'Later', 'Installieren': 'Install',
  'Einkauf hinzufügen': 'Add shopping item', 'Aufgabe hinzufügen': 'Add task',
  'z. B. 2 Liter Milch': 'e.g. 2 litres of milk', 'z. B. Paket abholen morgen': 'e.g. pick up parcel tomorrow',
  'TodoBear bitte einmal normal öffnen, dann klappt das Schnell-Hinzufügen.': 'Please open TodoBear normally once, then quick add works.',
  'Landet in der Einkaufsliste und wird automatisch einsortiert.': 'Goes to the shopping list and is sorted automatically.',
  'Landet in Mein Tag.': 'Goes to My Day.', 'wird gesendet …': 'sending …', 'gespeichert ✓': 'saved ✓',
  'wartet, wird gesendet, sobald Netz da ist': 'waiting, sent once there is a connection',
  'Speicher voll, nicht gespeichert': 'Storage full, not saved',
  'Kein Netz': 'No network', 'Kein Internet': 'No internet', 'Server antwortet nicht': 'Server not responding',
  'Keine Netzverbindung. WLAN und mobile Daten prüfen.': 'No network connection. Check Wi-Fi and mobile data.',
  'Mit dem Netz verbunden, aber kein Internet erreichbar.': 'Connected to the network, but no internet.',
  'Internet geht, aber Home Assistant antwortet nicht.': 'Internet works, but Home Assistant does not respond.',
  'Teilen-Symbol antippen, dann Zum Home-Bildschirm.': 'Tap the share icon, then Add to Home Screen.',
  'Menü (drei Punkte oben rechts), dann Zum Startbildschirm hinzufügen, dann Installieren.': 'Menu (three dots top right), then Add to Home screen, then Install.',
  'Eigenes Fenster und Eintrag im Startmenü. Läuft auch ohne Netz.': 'Its own window and Start menu entry. Works without a network too.',
  'Eigenes Fenster und eigenes Symbol. Läuft auch ohne Netz.': 'Its own window and icon. Works without a network too.',
  'Zum Anheften: Rechtsklick auf das Symbol im Dock, dann „Optionen“ und „Im Dock behalten“.': 'To pin it, right-click the icon in the Dock, then "Options" and "Keep in Dock".',
  'Der Browser bietet es gerade nicht an. Vielleicht ist TodoBear schon installiert. Sonst im Menü des Browsers nach „installieren“ suchen.': 'The browser does not offer it right now. TodoBear may already be installed. Otherwise look for "install" in the browser menu.',
  'TodoBear ist installiert': 'TodoBear is installed', 'Los geht’s': 'Let’s go',
  'Rechtsklick auf das Symbol in der Taskleiste, dann „An Taskleiste anheften“. Entfernen geht wie bei jeder App über die Windows-Einstellungen.': 'Right-click the icon in the taskbar, then "Pin to taskbar". Remove it like any app in the Windows settings.',
  'In Firefox geht es über das App-Symbol rechts in der Adresszeile (ab Version 143). Oder diese Seite in Chrome oder Edge öffnen.': 'In Firefox, use the app icon on the right of the address bar (version 143 or later). Or open this page in Chrome or Edge.',
  'Der Browser bietet es gerade nicht an. Ist TodoBear schon installiert, steht es im Startmenü. Sonst im Menü des Browsers nach „installieren“ suchen.': 'The browser does not offer it right now. If TodoBear is already installed, it is in the Start menu. Otherwise look for "install" in the browser menu.',
  'Noch nichts gespeichert': 'Nothing saved yet', 'Öffne TodoBear einmal mit Verbindung, dann klappt es auch offline.': 'Open TodoBear once with a connection, then it works offline too.',
  'Erneut versuchen': 'Try again', 'Prüft …': 'Checking …', 'Offline': 'Offline',
}));
const EN_RX = [
  [/^App (v\d+)(?: · Speicher (.+))?$/, (m, v, k) => `App ${v}${k ? ` · cache ${k}` : ''}`],
  [/^Erkannt: (.+)$/, 'Recognized: $1'],
];
const T = (s) => {
  if (DE || typeof s !== 'string') return s;
  const t = s.trim(); if (!t) return s;
  let r = EN.get(t);
  if (r === undefined) for (const [rx, f] of EN_RX) { if (rx.test(t)) { r = t.replace(rx, f); break; } }
  return r === undefined ? s : s.replace(t, () => r);
};
if (!DE) {
  const attr = (el, a) => { const v = el.getAttribute && el.getAttribute(a); if (v) { const w = T(v); if (w !== v) el.setAttribute(a, w); } };
  const knoten = (n) => {
    if (n.nodeType === 3) { if (n.parentNode && !['SCRIPT', 'STYLE'].includes(n.parentNode.nodeName)) { const v = T(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; } return; }
    if (n.nodeType !== 1 || n.nodeName === 'SCRIPT' || n.nodeName === 'STYLE' || n.nodeName === 'IFRAME') return;
    ['placeholder', 'aria-label', 'title'].forEach((a) => attr(n, a));
    n.querySelectorAll('[placeholder],[aria-label],[title]').forEach((el) => ['placeholder', 'aria-label', 'title'].forEach((a) => attr(el, a)));
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) knoten(t);
  };
  document.documentElement.lang = 'en';
  knoten(document.body);
  new MutationObserver((ms) => ms.forEach((m) => {
    if (m.type === 'childList') m.addedNodes.forEach(knoten); else if (m.type === 'characterData') knoten(m.target); else attr(m.target, m.attributeName);
  })).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title'] });
}
