// Abo einer Liste (todo/item/subscribe), das nicht still abreißen kann. Home Assistant lehnt es ab, solange die Liste noch
// nicht geladen ist (kurz nach einem Neustart), und nach einem Neuladen der Integration kommt über das alte nichts mehr.
// Beides meldet niemand: Die Karte bliebe stehen, und neu Eingetragenes wäre nicht zu sehen. Darum:
//   abgelehnt → nach 1, 2, 4 … höchstens 30 s noch einmal; neu verbunden → neu abonnieren; Liste wieder da → neu abonnieren;
//   offene Einträge stimmen 3 s lang nicht mit dem Zustand der Liste überein → neu abonnieren (je Zustand einmal).
// Rückgabe wie von subscribeMessage (Promise mit der Abmeldung), dazu .wacht(hass) für jeden neuen Stand von hass.
const fueListenAbo = (hass, liste, melden) => {
  const v = hass.connection; let nr = 0; let zu = false; let abmelden = null; let versuche = 0; let uhr = 0; let wachUhr = 0;
  let offen = null; let jetzt = hass; let weg = false; let geprueft = '';
  const los = () => {
    clearTimeout(uhr); const n = ++nr; const gilt = () => !zu && n === nr;
    if (abmelden) { abmelden(); abmelden = null; }
    let p;
    try {
      p = Promise.resolve(v.subscribeMessage((m) => {
        if (!gilt()) return;
        offen = ((m && m.items) || []).filter((i) => i.status === 'needs_action').length; versuche = 0; melden(m); pruefen();
      }, { type: 'todo/item/subscribe', entity_id: liste }, { resubscribe: false }));
    } catch (e) { p = Promise.reject(e); }
    p.then((u) => {
      const ab = () => { try { Promise.resolve(u && u()).catch(() => {}); } catch (e) { /* schon weg */ } };
      if (gilt()) abmelden = ab; else ab();
    }, () => { if (gilt()) uhr = setTimeout(los, Math.min(30000, 1000 * 2 ** Math.min(versuche++, 5))); });
  };
  // Mit der Verbindung endet auch das Abo in Home Assistant, abzumelden ist dann nichts mehr
  const getrennt = () => { abmelden = null; };
  const verbunden = () => { abmelden = null; los(); };
  const falsch = () => {
    const st = jetzt.states[liste]; const z = st && st.state;
    return v.connected && /^\d+$/.test(z || '') && +z !== offen && z !== geprueft ? z : '';
  };
  const pruefen = () => {
    if (!falsch()) { if (!wachUhr) return; clearTimeout(wachUhr); wachUhr = 0; return; }
    if (!wachUhr) wachUhr = setTimeout(() => { wachUhr = 0; const z = falsch(); if (z) { geprueft = z; los(); } }, 3000);
  };
  const wacht = (h) => {
    if (zu) return; jetzt = h;
    const st = h.states[liste];
    if (st && +st.state === offen) geprueft = '';
    if (!st || st.state === 'unavailable') weg = true; else if (weg) { weg = false; los(); }
    pruefen();
  };
  const ende = () => {
    zu = true; clearTimeout(uhr); clearTimeout(wachUhr); v.removeEventListener('ready', verbunden); v.removeEventListener('disconnected', getrennt);
    if (abmelden) { abmelden(); abmelden = null; }
  };
  v.addEventListener('ready', verbunden); v.addEventListener('disconnected', getrennt);
  los(); wacht(hass);
  const abo = Promise.resolve(ende); abo.wacht = wacht; return abo;
};
