// „Das ist neu“: Blatt mit den Neuerungen (am Handy von unten, am PC in der Mitte). Kommt nach einem größeren Update von
// selbst, einmal je Person (gemerkt in den Nutzerdaten von Home Assistant), und lässt sich über das Profilbild immer öffnen.
// Texte für Leute, die sich nicht für Technik interessieren: nur, was man beim Benutzen merkt, in ganzen Sätzen.
// Teil von FueListen (aufgaben/karte.js), dort an die Klasse gehängt; this ist die Karte.
/** Nächste größere Version: das bisherige FUE_NEU vorn in FUE_NEU_FRUEHER legen, dann v und seit ändern, gross und themen neu schreiben.
 *  seit = Tag, an dem sie erscheint: Nur wer davor schon Aufgaben hatte, bekommt das Blatt von selbst (nicht nach einer
 *  Neuinstallation). Ohne Tag kommt es bei niemandem von selbst: so, solange an der nächsten Zusammenfassung noch etwas
 *  fehlt. Ohne neues v kommt es bei einem Update nicht wieder.
 *  gross = [Titel, Text, Punkte], themen = [Bär, Titel, Punkte]: Was zusammengehört, steht in einem Kasten, damit man
 *  sieht, wo ein Thema aufhört. Punkt = [Titel oder '', Text], Bär = [Titel, Variante] aus
 *  FUE_TB.baeren oder [Name, Hintergrund t, f oder e] aus FUE_TB.blatt, passend zum Thema gezeichnet.
 *  bild = Bild über gross ('haeuser' oder ein Name aus FUE_TB.blatt), gruss = [letzter Tag, Titel, Text, Bär aus FUE_TB.blatt] steht darüber und danach nicht mehr. */
const FUE_NEU = {
  v: '0.33.0', seit: '2027-01-02', bild: 'karte',
  gruss: ['2027-01-10', 'Frohes neues Jahr!', 'Dir und allen, mit denen du Listen teilst.', 'neujahr'],
  gross: ['Die Bären sind neu', 'Alle Bären bewegen sich jetzt viel lebendiger, und 25 neue Auftritte sind dabei.', [
    ['Sie packen richtig an', 'Die Bären greifen sich deine Aufgabe und tragen, ziehen oder schubsen sie aus der Liste.'],
    ['15 neue beim Abhaken', 'Mal wird die Aufgabe zum Surfbrett, mal zur Schaukel, und einmal will die Gans sie nicht hergeben.'],
  ]],
  themen: [
    [['tempo', 1], 'Der Balken in „Mein Tag“', [
      ['', 'Fünf neue Bären bringen ihn voran: Einer surft, einer pumpt ihn auf, und einer lässt sich von der Gans ziehen.'],
    ]],
    [['einkauf', 0], 'Einkauf fertig', [
      ['', 'Hast du alles im Wagen, siehst du fünf neue Bären, zum Beispiel an der Kasse oder beim Jonglieren.'],
    ]],
  ],
};
/** Frühere Zusammenfassungen, neueste zuerst, aufgebaut wie FUE_NEU. Leer: „Entdecke die letzten Updates“ fehlt im Blatt. */
const FUE_NEU_FRUEHER = [
  {
    v: '0.32.0', seit: '2026-12-30', bild: 'suche',
    gross: ['Finde alles wieder', 'Die Suche sieht neu aus und findet viel mehr als bisher.', [
      ['Auch in PDFs', 'Hängt an einer Aufgabe ein PDF, sucht TodoBear auch darin. Nur Scans, die bloß ein Bild sind, kann es nicht lesen.'],
      ['Fast richtig reicht', 'Die Reihenfolge der Wörter ist egal, „muell“ findet auch „Müll“, und bei einem Tippfehler zeigt dir TodoBear ähnliche Treffer.'],
      ['Nach Listen geordnet', 'Du siehst gleich, in welcher Liste ein Treffer steht. Die Lupe ist immer oben, am PC neben deinem Namen.'],
    ]],
    themen: [
      [['datei', 'e'], 'Dateien aus anderen Apps', [
        ['', 'Tippe in einer anderen App auf „Teilen“ und wähl TodoBear, zum Beispiel für einen Scan aus Google Files. Dann suchst du nur noch die Aufgabe aus. Das geht auf Android.'],
      ]],
      [['einkauf', 0], 'Einkaufen', [
        ['Wer wollte das?', 'Klapp einen Artikel auf, und ganz unten steht, wer ihn wann hinzugefügt hat.'],
        ['Neue Abteilungen', 'Statt „Kühlregal“ gibt es jetzt „Milchprodukte“, „Fleisch & Wurst“ und „Frischetheke“.'],
        ['Steht schon drauf?', 'Dann bringt dich TodoBear zum Artikel und nennt dir die neue Menge.'],
      ]],
      [['glocke', 'f'], 'Benachrichtigungen', [
        ['Auf einen Blick', 'Der Titel sagt kurz, worum es geht, darunter steht die Aufgabe. Auf Android ist auch ein Bär dabei.'],
        ['Ein Tipp öffnet TodoBear', 'Hast du die App auf Android installiert, landest du gleich in der richtigen Liste.'],
      ]],
    ],
  },
  {
    v: '0.31.2', seit: '2026-12-25', bild: 'menue',
    gross: ['Mehr Ordnung in deinen Listen', 'Im Menü siehst du jetzt auf einen Blick, was nur dir gehört und was du mit anderen teilst.', [
      ['Zwei Bereiche', 'Oben stehen deine eigenen Listen, darunter die geteilten. Beide Bereiche heben sich jetzt deutlicher vom Hintergrund ab.'],
      ['Geteilte Listen in deine Gruppen', 'Zieh eine geteilte Liste einfach in eine deiner Gruppen. Das gilt nur für dich, bei den anderen ändert sich nichts.'],
      ['Immer zur Hand', '„Neue Liste“ und „Neue Gruppe“ bleiben unten stehen, auch wenn du viele Listen hast.'],
    ]],
    themen: [
      [['protokoll', 'e'], 'Wer hat was geändert?', [
        ['Das Protokoll', 'Tippe ganz unten in einer Aufgabe auf „Erstellt“. Dann siehst du, wer wann was geändert hat.'],
        ['Ab jetzt', 'Es beginnt mit diesem Update. Bei älteren Aufgaben steht nur, wann sie erstellt und erledigt wurden.'],
      ]],
      [['ordner', 'f'], 'Gruppen', [
        ['Direkt in die Gruppe', 'In jeder offenen Gruppe steht „Neue Liste“. Tippst du darauf, landet die Liste gleich in dieser Gruppe. Ist die Gruppe noch leer, tippe auf das Feld darin.'],
        ['Gruppen füllen', 'Bei „Neue Gruppe“ suchst du dir bestehende Listen jetzt in einem eigenen Blatt aus. Ist eine Liste schon in einer anderen Gruppe, steht vorher da, dass sie umzieht.'],
      ]],
      [['haushalt', 't'], 'Listen anlegen und teilen', [
        ['Übersichtlicher', 'Bei einer neuen Liste stellst du Gruppe und Teilen jetzt in zwei klaren Zeilen ein.'],
        ['Erst der Haushalt, dann die Personen', 'Beim Teilen wählst du zuerst den Haushalt deiner Freunde und dann, wen du dort einladen möchtest.'],
        ['Beide brauchen Version 0.31', 'Hat der andere Haushalt noch eine ältere Version, bekommen dort alle die Einladung.'],
      ]],
    ],
  },
  {
    v: '0.30.0', seit: '2026-12-25',
    gross: ['Prioritäten und ganze Sätze', 'Du siehst sofort, was wichtig ist. Und das Datum schreibst du einfach dazu.', [
      ['Priorität', 'Gib einer Aufgabe Dringend, Wichtig oder Hat Zeit. Du erkennst sie an der Farbe und kannst die Liste danach sortieren.'],
      ['TodoBear versteht ganze Sätze', 'Aus „Müll rausbringen jeden Montag 18 Uhr“ wird eine Aufgabe, die jeden Montag wiederkommt und dich um 18 Uhr erinnert.'],
      ['Falsch verstanden?', 'Unter dem Feld siehst du, was TodoBear erkannt hat. Tippe darauf, und es ist wieder weg.'],
    ]],
    themen: [
      [['korb', 'e'], 'Rückgängig', [
        ['', 'Zu früh abgehakt oder das Falsche gelöscht? Ein paar Sekunden lang holst du es mit einem Tipp zurück, auch beim Einkaufen.'],
      ]],
      [['wann', 't'], 'Neue Fälligkeitsverwaltung', [
        ['', 'Fälligkeit, Erinnerung und Wiederholung findest du jetzt zusammen unter „Wann“. Änderst du den Tag, wandert die Erinnerung mit.'],
      ]],
      [['geben', 'f'], 'Wer macht was?', [
        ['Aufgaben verteilen', 'In geteilten Listen kannst du eine Aufgabe jemandem geben. Die Person bekommt eine Nachricht aufs Handy.'],
        ['Nur deine sehen', 'Hat jemand eine Aufgabe bekommen, steht über der Liste „Für mich“.'],
        ['Auch mit deinen Freunden', 'Teilt ihr eine Liste zwischen zwei Haushalten, brauchen beide Version 0.30.'],
      ]],
      [['pc', 't'], 'Am PC', [
        ['Schneller mit der Tastatur', 'N beginnt eine neue Aufgabe, / öffnet die Suche und Strg+Z macht rückgängig.'],
      ]],
    ],
  },
  {
    v: '0.29.0', seit: '2026-12-24',
    gross: ['Alexa verbinden', 'Was du Alexa sagst, landet in TodoBear. Das richtest du jetzt direkt in der App ein.', [
      ['So geht’s', 'Tippe auf dein Profilbild, dann auf „Einstellungen“ und „Alexa“. Melde dich mit deinem Amazon-Konto an und wähl deine Listen aus.'],
      ['Das brauchst du', 'Home Assistant ab 2026.7. Einrichten kann es nur, wer Home Assistant verwaltet.'],
      ['Schon eingerichtet?', 'Das erkennt TodoBear von selbst. Eingeschaltete Listen bleiben an.'],
    ]],
    themen: [
      [['ordner', 't'], 'Seitenleiste', [
        ['Alles auf einer Linie', 'Zahlen und Personen stehen jetzt sauber untereinander. So findest du deine Listen schneller.'],
        ['Icons für Gruppen', 'Hast du für eine Gruppe ein Icon gewählt, sitzt es jetzt auf dem Ordner.'],
      ]],
      [['fleiss', 1], 'Aufgaben in den Listen', [
        ['Kürzere Titel', 'Mehr als zwei Zeilen braucht keiner mehr. Den ganzen Titel siehst du, wenn du die Aufgabe öffnest.'],
        ['Weniger Kleingedrucktes', 'Unter dem Titel steht zuerst die Liste, dann der Rest, alles in einer Zeile.'],
      ]],
      [['farbe', 'e'], 'Deine eigene Farbe', [
        ['', 'In den Einstellungen kannst du dir eine von acht Farben aussuchen. Deine Freunde sehen sie ab Version 0.29 auch.'],
      ]],
      [['pc', 't'], 'Am PC', [
        ['Liste und Aufgabe nebeneinander', 'Öffnest du eine Aufgabe, bleibt die Liste daneben stehen.'],
        ['Mehr Platz', 'Das Eingabefeld braucht nur noch eine Zeile.'],
      ]],
    ],
  },
  {
    v: '0.28.1', seit: '2026-12-23',
    gross: ['Die Einkaufsliste mit einem anderen Haushalt teilen', 'Bei deinen Freunden ist der Kaffee alle? Setz ihn in deiner App auf ihre Liste.', [
      ['So geht’s', 'Deine Freunde tippen im Einkauf auf den Titel und dann auf „Anbieten“ oder „Einladen“.'],
      ['Anders als andere geteilte Listen', 'Sonst wählst du aus, wer eine Liste sieht. Die Einkaufsliste deiner Freunde sehen bei dir zu Hause alle. Deine eigene bleibt getrennt.'],
      ['Klarere Einladung', 'Im Link steht jetzt, wer welche Liste teilt.'],
      ['Wieder trennen', 'Das geht in den Einstellungen. Gemeinsame Aufgabenlisten behalten beide, die Einkaufsliste nur, wem sie gehört.'],
    ]],
    themen: [
      [['fleiss', 0], 'Aufgaben', [
        ['Aufgaben, die wiederkommen', 'Zum Beispiel jeden Dienstag der Müll. Das stellst du bei „Wann“ ein.'],
        ['Gruppen ohne Liste', 'Leg eine Gruppe an und zieh die Listen später hinein.'],
      ]],
      [['einkauf', 0], 'Einkaufen zu Hause', [
        ['„Kauft gerade ein“ kommt später', 'Im Einkaufsmodus erfahren es die anderen erst, wenn du den ersten Artikel abhakst.'],
      ]],
      [['tempo', 1], 'Die App', [
        ['Einstellungen in der App', 'Wer mitmacht, Nachrichten, Alexa und Google: Tippe dafür auf dein Profilbild.'],
        ['Leichter dabei sein', 'Wer neu ist, tippt nur auf „Mitmachen“.'],
        ['Aus „To Do“ wird TodoBear', 'Der neue Name steht in der Seitenleiste und auf der App.'],
      ]],
    ],
  },
  {
    v: '0.24.0', seit: '2026-12-23',
    gross: ['Listen mit einem anderen Haushalt teilen', 'Zum Beispiel mit deinen Freunden, wenn sie auch TodoBear haben. Die Einladung schickst du per WhatsApp oder SMS.', []],
    themen: [
      [['einkauf', 0], 'Einkaufen', [['', 'Geht jemand einkaufen, bekommen die anderen eine Nachricht und antworten, was noch fehlt.']]],
      [['fleiss', 1], 'Aufgaben', [['', 'Erinnerungen verschiebst du gleich in der Nachricht. Fotos und Dateien hängst du an die Aufgabe.']]],
      [['einkauf', 2], 'Zu Hause teilen', [['', 'Eine Liste kannst du jetzt auch später noch teilen. Alles darin kommt mit.']]],
      [['tempo', 1], 'Auch ohne Netz', [['', 'Im Supermarkt ohne Empfang hast du jetzt die ganze App dabei.']]],
      [['fleiss', 0], 'Bären des Monats', [['', 'Wer war am fleißigsten? Am 1. kommen die Gewinner als Nachricht mit Bild.']]],
      [['fleiss', 2], 'Neues Aussehen', [['', 'Alles ist runder und ruhiger. Den Balken in „Mein Tag“ schiebt manchmal ein Bär mit an.']]],
    ],
  },
];
const FUE_NEU_MERK = 'fue-neuerungen';
const FUE_NEU_CSS = `
  /* über den Bären-Szenen (60) */
  .wahl-s.nus{z-index:61}
  .nu{position:fixed;z-index:62;scroll-padding-bottom:84px;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;background:var(--m-sfc);color:var(--m-on);box-shadow:var(--m-schatten);outline:none;--nu-e:#5b3524;--nu-f:#574500;--nu-t:#2a4674}
  :host([hell]) .nu{--nu-e:#ffdbca;--nu-f:#ffe9b0;--nu-t:#d7e3ff}
  .nu::-webkit-scrollbar{display:none}
  .nu.unten{left:0;right:0;bottom:0;max-height:88%;border-radius:28px 28px 0 0;padding:0 16px;animation:fue-m3-blatt .4s cubic-bezier(.2,.9,.25,1)}
  .nu.mitte{inset:0;margin:auto;width:720px;max-width:calc(100% - 48px);height:fit-content;max-height:calc(100% - 48px);border-radius:28px;padding:26px 24px 0;animation:fue-m3-auf .22s cubic-bezier(.2,.9,.25,1)}
  .nu h2{margin:0;padding:4px 8px 14px;font-size:28px;line-height:34px;font-weight:800;letter-spacing:-.01em}
  .nu.mitte h2{padding:0 0 16px}
  .nug,.nuth{border-radius:24px;padding:16px 18px}
  .nug{background:var(--m-pc);color:var(--m-onpc)}
  .nug > span{display:block;margin-top:6px;font-size:14px;line-height:20px}
  .nu h3{margin:0;font-size:18px;line-height:23px;font-weight:700}
  .nu h3.nux{margin:22px 8px 10px;font-size:16px;line-height:22px}
  .nuth{background:var(--m-sfh);margin-bottom:10px;padding-top:14px;break-inside:avoid}
  .nutk{display:flex;align-items:center;gap:12px}
  .nub:is(.alexa,.satz,.menue,.suche,.karte){width:220px;height:84px}
  .nub:is(.alexa,.satz,.menue,.suche,.karte) > div{position:static;width:100%;height:100%;margin:0}
  .nugr{display:flex;align-items:center;gap:14px;margin-bottom:10px;padding:12px 18px;border-radius:24px;background:var(--nu-e)}
  .nugr > div:first-child{flex:none;width:96px;height:64px}
  .nugr span{display:block;margin-top:2px;font-size:14px;line-height:20px}
  .nupt{margin-top:12px}
  .nupt b,.nuv .nupt b{display:block;margin:0;font-size:15px;line-height:20px;font-weight:650}
  .nupt span{display:block;font-size:14px;line-height:20px}
  .nuth .nupt span,.nuv .nupt span{color:var(--m-onv)}
  .nu.mitte .nugp{display:grid;grid-template-columns:1fr 1fr;column-gap:28px}
  .nu.mitte .nuts{columns:2;column-gap:12px;margin-bottom:10px}
  .nub{position:relative;width:230px;max-width:100%;height:64px;margin:0 auto 12px}
  .nub > svg{position:absolute;inset:0;width:100%;height:100%}
  .nub > div{position:absolute;left:72px;top:-4px;width:84px;height:68px}
  .nuk{flex:none;width:48px;height:48px;box-sizing:border-box;padding:4px;border-radius:15px}
  .nuv b{display:block;font-size:16px;line-height:21px;font-weight:650}
  .nuv span{display:block;font-size:14px;line-height:19px;color:var(--m-onv)}
  .nuf{width:100%;min-height:52px;margin-bottom:10px;padding:0 16px;display:flex;align-items:center;gap:12px;border:none;border-radius:20px;background:var(--m-sfh);color:var(--m-on);font:inherit;font-size:15px;font-weight:600;text-align:left;cursor:pointer;--mdc-icon-size:22px}
  .nuf span{flex:1}
  .nuf ha-icon{color:var(--m-onv)}
  .nuf ha-icon:last-child{transition:transform .2s}
  .nuf[aria-expanded="true"] ha-icon:last-child{transform:rotate(180deg)}
  .nua{margin:6px 0 0;padding:0 12px;scroll-margin-top:64px}
  .nua[hidden]{display:none}
  .nuv{padding:12px 4px;border-top:1px solid var(--m-olv)}
  .nuv:first-child{border-top:none}
  .nuv small{display:block;font-size:12px;line-height:16px;color:var(--m-onv)}
  .nuv b{margin-top:12px}
  .nuv .nupt{margin-top:6px}
  .nuv > b + .nupt{margin-top:0}
  .nu [hidden]{display:none}
  .nudk{position:sticky;top:0;z-index:1;display:flex;align-items:center;gap:8px;margin:0 -8px;padding:0 0 10px;background:var(--m-sfc)}
  .nu.mitte .nudk{top:-26px;margin-top:-10px;padding-top:10px}
  .nu .nudk h2{padding:0}
  .nudk button{flex:none;width:48px;height:48px;border:none;border-radius:24px;background:none;color:var(--m-on);cursor:pointer;--mdc-icon-size:24px}
  .nud{display:grid;gap:2px}
  .nud details{background:var(--m-sfh);border-radius:6px;overflow:hidden}
  .nud details:first-child{border-radius:20px 20px 6px 6px}
  .nud details:last-child{border-radius:6px 6px 20px 20px}
  .nud summary{display:flex;align-items:center;gap:12px;min-height:56px;box-sizing:border-box;padding:8px 14px 8px 16px;list-style:none;cursor:pointer;--mdc-icon-size:22px}
  .nud summary::-webkit-details-marker{display:none}
  .nud summary:focus-visible{outline:2px solid var(--m-p);outline-offset:-3px;border-radius:12px}
  .nud i{flex:none;width:42px;font-style:normal;font-size:16px;font-weight:750;color:var(--m-p)}
  .nud summary span{flex:1;min-width:0}
  .nud summary b{display:block;font-size:15px;line-height:20px;font-weight:650}
  .nud small{display:block;font-size:12px;line-height:16px;color:var(--m-onv)}
  .nud ha-icon{color:var(--m-onv);transition:transform .2s}
  .nud details[open] ha-icon{transform:rotate(180deg)}
  .nud p{margin:0;padding:0 16px 10px;font-size:14px;line-height:20px}
  .nud p.n{color:var(--m-onv);padding-bottom:8px}
  .nud p.n b{display:block;font-size:12px;line-height:16px;font-weight:650;color:var(--m-p)}
  .nud details>p:last-child{padding-bottom:16px}
  .nuo{position:sticky;bottom:0;z-index:1;margin:0 -16px;padding:12px 16px calc(18px + env(safe-area-inset-bottom, 0px));background:linear-gradient(to top,var(--m-sfc) calc(100% - 12px),transparent)}
  .nu.mitte .nuo{margin:0 -24px;padding:16px 24px 22px;display:flex;justify-content:flex-end}
  .nuo button{width:100%;height:52px;border:none;border-radius:26px;background:var(--m-p);color:var(--m-onp);font:inherit;font-size:16px;font-weight:650;cursor:pointer}
  .nu.mitte .nuo button{width:auto;height:44px;padding:0 32px;font-size:14px}
  .nu[role]:focus-visible{outline:none}
  .nu button:focus-visible{outline:2px solid var(--m-p);outline-offset:2px}
  .nu:not(.an) .tb *{animation-play-state:paused}
  .einst .en{width:100%;min-height:48px;padding:0;display:flex;align-items:center;gap:10px;border:none;border-top:1px solid var(--m-olv);background:none;color:var(--m-on);font:inherit;font-size:14px;text-align:left;cursor:pointer;--mdc-icon-size:20px}
  .einst .en:first-child{border-top:none}
  .einst .en span{flex:1}
  .einst .en ha-icon{color:var(--m-onv)}
  .einst .en:focus-visible{outline:2px solid var(--m-p);outline-offset:2px;border-radius:8px}
  @media (prefers-reduced-motion: reduce){
    .nu.unten,.nu.mitte{animation:none}
    .nuf ha-icon:last-child,.nud ha-icon{transition:none}
  }
`;
/** Ein Punkt innerhalb eines Themas, der Titel darf fehlen */
const fueNeuPunkt = ([titel, text]) => {
  const p = document.createElement('div'); p.className = 'nupt';
  if (titel) p.appendChild(fueText('b', '', titel));
  p.appendChild(fueText('span', '', text)); return p;
};
/** Sieht der Nutzer diese Seite gerade? In der App lädt sie erst verdeckt hinter dem gemerkten Stand (huelle-src/live.js). */
const fueZuSehen = () => {
  if (document.visibilityState !== 'visible') return false;
  try {
    const f = window.frameElement; if (!f) return true;
    const r = f.getBoundingClientRect(); return f.ownerDocument.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === f;
  } catch (e) { return true; }
};
const FUE_AG_NEUERUNGEN = {
  /** Soll das Blatt von selbst kommen? Bei neuen Daten und sobald Home Assistant da ist, denn nur dort steht, wer es schon
   *  kennt. In der App fragen schon die Karten der Hülle, über die Live-Seite dahinter (fueOffline.netz): Wer gleich
   *  lostippt, sieht minutenlang nur sie, und die Live-Seite käme nie dazu. */
  _nuPruefen() {
    const hass = fueOffline.netz();
    if (this._nuGeprueft || !hass || !this.isConnected || !(window.__fueHuelle || this.hasAttribute('seite'))) return;
    if (fueMerk(FUE_NEU_MERK) === FUE_NEU.v) { this._nuGeprueft = true; return; }
    const seit = Date.parse(FUE_NEU.seit); const vorher = (geteilt) => (i) => Date.parse(this._meta(i, geteilt).c) < seit;
    if (!(this._items || []).some(vorher(false)) && !(this._gItems || []).some(vorher(true))) return;
    this._nuGeprueft = true;
    hass.callWS({ type: 'frontend/get_user_data', key: FUE_NEU_MERK }).then((r) => {
      if (r && r.value === FUE_NEU.v) fueMerk(FUE_NEU_MERK, FUE_NEU.v); else this._nuWarten();
    }).catch(() => { this._nuGeprueft = false; });
  },
  /** Auf die nächste kurze Pause warten: Seite zu sehen, nichts offen, kein Finger auf dem Schirm, seit 0,7 s keine Eingabe */
  _nuWarten() {
    if (this._nuUhr) return;
    let ruhe = Date.now(); let gedrueckt = false; let da = false;
    const an = (e) => {
      ruhe = Date.now();
      if (/^(pointerdown|touchstart)$/.test(e.type)) gedrueckt = true; else if (/^(pointerup|touchend|touchcancel)$/.test(e.type)) gedrueckt = false;
    };
    const arten = ['pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'touchcancel', 'keydown', 'wheel'];
    arten.forEach((t) => window.addEventListener(t, an, { capture: true, passive: true }));
    const aus = () => { clearInterval(this._nuUhr); this._nuUhr = null; arten.forEach((t) => window.removeEventListener(t, an, { capture: true })); };
    this._nuUhr = setInterval(() => {
      if (!this.isConnected || this._nuOffen || fueMerk(FUE_NEU_MERK) === FUE_NEU.v) { aus(); if (!this.isConnected) this._nuGeprueft = false; return; }
      if (!fueZuSehen()) { da = false; return; }
      if (!da) { da = true; ruhe = Date.now(); gedrueckt = false; }
      if (gedrueckt || Date.now() - ruhe < 700 || this._nuBelegt()) return;
      aus(); this._nuAuf();
    }, 150);
  },
  _nuBelegt() {
    let a = document.activeElement; while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
    return !this.wieFrisch() || this._drueber() || this._awOffen() || this._einstOffen || !!(a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)));
  },
  _nuGesehen() {
    if (fueMerk(FUE_NEU_MERK) === FUE_NEU.v) return;
    fueMerk(FUE_NEU_MERK, FUE_NEU.v);
    const hass = fueOffline.netz();
    if (hass) hass.callWS({ type: 'frontend/set_user_data', key: FUE_NEU_MERK, value: FUE_NEU.v }).catch(() => {});
  },
  /** Zeile im Menü hinter dem Profilbild */
  _nuZeile() {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'en';
    b.append(fueSym('mdi:star-outline'), fueText('span', '', 'Neuerungen'), fueSym('mdi:chevron-right'));
    b.addEventListener('click', () => { this._einstOffen = false; this._menue.zu(); this._zeichnen(); this._nuAuf(); });
    return b;
  },
  _nuAuf() {
    this._nuZu();
    const handy = this.clientWidth <= 720; const baer = ([n, i]) => (FUE_TB.blatt[n] || FUE_TB.baeren[n][i]).svg;
    const sch = document.createElement('div'); sch.className = 'wahl-s nus';
    const box = document.createElement('div'); box.className = 'nu ' + (handy ? 'unten' : 'mitte'); box.tabIndex = -1;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Das ist neu');
    if (handy) box.appendChild(fueText('div', 'wgriff', ''));
    const gross = document.createElement('div'); gross.className = 'nug';
    const buehne = document.createElement('div'); buehne.className = 'nub ' + FUE_NEU.bild;
    if (FUE_TB.blatt[FUE_NEU.bild]) buehne.innerHTML = `<div>${FUE_TB.blatt[FUE_NEU.bild].svg}</div>`;
    else {
      const haus = (x, c) => `<path d="M${x} 34L${x + 27} 11L${x + 54} 34V58a5 5 0 0 1-5 5H${x + 5}a5 5 0 0 1-5-5z" fill="${c}"/><rect x="${x + 19}" y="42" width="16" height="21" rx="3" fill="#7b4218"/>`;
      buehne.innerHTML = `<svg aria-hidden="true" viewBox="0 0 230 64">${haus(4, '#ffb78f')}${haus(172, '#ffd75e')}</svg><div>${baer(['tempo', 2])}</div>`;
    }
    gross.append(buehne, fueText('h3', '', FUE_NEU.gross[0]), fueText('span', '', FUE_NEU.gross[1]));
    const dazu = document.createElement('div'); dazu.className = 'nugp'; dazu.append(...FUE_NEU.gross[2].map(fueNeuPunkt)); gross.appendChild(dazu);
    const themen = document.createElement('div'); themen.className = 'nuts';
    FUE_NEU.themen.forEach(([b, titel, punkte]) => {
      const z = document.createElement('div'); z.className = 'nuth'; const kopf = document.createElement('div'); kopf.className = 'nutk';
      const k = document.createElement('div'); k.className = 'nuk'; k.style.background = `var(--nu-${FUE_TB.blatt[b[0]] ? b[1] : b[0][0]})`; k.innerHTML = baer(b);
      kopf.append(k, fueText('h3', '', titel)); z.append(kopf, ...punkte.map(fueNeuPunkt)); themen.appendChild(z);
    });
    box.append(fueText('h2', '', `Neu in Version ${FUE_NEU.v.replace(/\.0$/, '')}`), ...this._nuGruss(), gross, fueText('h3', 'nux', 'Außerdem neu'), themen, ...this._nuFrueher(), this._nuDetailsZeile(box));
    const fuss = document.createElement('div'); fuss.className = 'nuo';
    // Kam es gerade erst unter dem Finger hervor, zählt der Tipp nicht: sonst wäre es ungelesen weg und käme nie wieder
    const t0 = Date.now(); const zu = () => { if (Date.now() - t0 > 500) this._nuZu(); };
    const ok = fueText('button', '', 'Alles klar'); ok.type = 'button'; ok.addEventListener('click', zu); fuss.appendChild(ok); box.appendChild(fuss);
    const esc = (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); this._nuZurueck(); } };
    // Die Bären bewegen sich 5 s lang, wie in der Statistik
    let uhr = 0; if (!fueBaerAus() && !fueRuhig()) { box.classList.add('an'); uhr = setTimeout(() => box.classList.remove('an'), 5000); }
    this._nuOffen = () => { clearTimeout(uhr); document.removeEventListener('keydown', esc, true); sch.remove(); box.remove(); this._nuDetails = null; };
    sch.addEventListener('click', zu); document.addEventListener('keydown', esc, true);
    this.shadowRoot.append(sch, box); if (handy) fueWegziehen(box, sch, () => this._nuZu());
    box.focus({ preventScroll: true }); this._wache();
  },
  /** Gruß über den Neuerungen, nur bis zu seinem letzten Tag: Wer das Blatt später öffnet, sieht ihn nicht mehr */
  _nuGruss() {
    const [bis, titel, text, baer] = FUE_NEU.gruss || []; if (!bis || new Date() > new Date(`${bis}T23:59:59`)) return [];
    const g = document.createElement('div'); g.className = 'nugr'; const b = document.createElement('div'); b.innerHTML = FUE_TB.blatt[baer].svg;
    const t = document.createElement('div'); t.append(fueText('h3', '', titel), fueText('span', '', text)); g.append(b, t); return [g];
  },
  /** Frühere Zusammenfassungen zum Aufklappen, je Version ein Abschnitt */
  _nuFrueher() {
    if (!FUE_NEU_FRUEHER.length) return [];
    const auf = document.createElement('button'); auf.type = 'button'; auf.className = 'nuf'; auf.setAttribute('aria-expanded', 'false');
    auf.append(fueSym('mdi:history'), fueText('span', '', 'Entdecke die letzten Updates'), fueSym('mdi:chevron-down'));
    const alt = document.createElement('div'); alt.className = 'nua'; alt.hidden = true;
    FUE_NEU_FRUEHER.forEach(({ v, seit, gross, themen }) => {
      const z = document.createElement('div'); z.className = 'nuv';
      z.append(fueText('small', '', `${v} · ${new Date(`${seit}T12:00:00`).toLocaleDateString(fueLoc(), { day: 'numeric', month: 'long', year: 'numeric' })}`));
      z.append(fueText('b', '', gross[0]), fueText('span', '', gross[1]), ...gross[2].map(fueNeuPunkt));
      themen.forEach(([, titel, punkte]) => z.append(fueText('b', '', titel), ...punkte.map(fueNeuPunkt)));
      alt.appendChild(z);
    });
    auf.addEventListener('click', () => {
      alt.hidden = !alt.hidden; auf.setAttribute('aria-expanded', String(!alt.hidden)); fueHaptik('light');
      if (!alt.hidden) alt.scrollIntoView({ block: 'start', behavior: fueRuhig() ? 'auto' : 'smooth' });
    });
    return [auf, alt];
  },
  _nuDetailsZeile(box) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'nuf';
    b.append(fueSym('mdi:format-list-bulleted'), fueText('span', '', 'Details'), fueSym('mdi:chevron-right'));
    b.addEventListener('click', () => this._nuDetailsAuf(box));
    return b;
  },
  /** „Details“: alle Versionen im selben Blatt statt der Neuerungen, je Hauptversion ein Abschnitt zum Aufklappen */
  _nuDetailsAuf(box) {
    const rolle = box.scrollTop; const hoehe = box.clientHeight;
    const weg = [...box.children].filter((k) => !k.matches('.wgriff, .nuo'));
    const kopf = document.createElement('div'); kopf.className = 'nudk';
    const zur = document.createElement('button'); zur.type = 'button'; zur.append(fueSym('mdi:arrow-left')); zur.setAttribute('aria-label', fueT('Zu den Neuerungen'));
    zur.addEventListener('click', () => this._nuZurueck()); kopf.append(zur, fueText('h2', '', 'Details'));
    const liste = document.createElement('div'); liste.className = 'nud';
    FUE_VERSIONEN.forEach(([v, tag, titel, text, neben], i) => {
      const d = document.createElement('details'); d.open = !i;
      const s = document.createElement('summary'); const t = document.createElement('span');
      t.append(fueText('b', '', titel), fueText('small', '', new Date(`${tag}T12:00:00`).toLocaleDateString(fueLoc(), { day: 'numeric', month: 'long' })));
      s.append(fueText('i', '', v), t, fueSym('mdi:chevron-down')); d.append(s, fueText('p', '', text));
      neben.forEach(([nr, was]) => { const p = document.createElement('p'); p.className = 'n'; p.append(fueText('b', '', nr), fueText('span', '', was)); d.appendChild(p); });
      liste.appendChild(d);
    });
    weg.forEach((k) => { k.hidden = true; }); box.lastElementChild.before(kopf, liste);
    box.style.minHeight = `${hoehe}px`; box.scrollTop = 0; box.focus({ preventScroll: true });
    this._nuDetails = () => { kopf.remove(); liste.remove(); weg.forEach((k) => { k.hidden = k.classList.contains('nua'); }); box.style.minHeight = ''; box.scrollTop = rolle; box.focus({ preventScroll: true }); };
  },
  /** Zurück und Escape: von den Details zu den Neuerungen, von dort schließen */
  _nuZurueck() {
    if (this._nuDetails) { this._nuDetails(); this._nuDetails = null; } else this._nuZu();
  },
  _nuZu() {
    if (!this._nuOffen) return;
    this._nuOffen(); this._nuOffen = null; this._nuGesehen();
  },
};
