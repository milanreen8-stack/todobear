// Die App am Handy, wie sie jemand benutzt: Start, Tastatur, Menü, Wechsel, Abhaken, Detailblatt. Jeder Test prüft auch
// die Bilder dazwischen (Flackern, Sprünge), denn dort steckten die Folgefehler. Echte Eigenheiten von Android finden
// diese Tests nicht.
// Aufruf: node --test tests/app/app.test.mjs   (braucht Playwright mit Chromium)
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { artikel, aufgabe, NEU, starten, TASTATUR, testdaten } from './umgebung.mjs';

let u;
before(async () => { u = await starten(); });
after(async () => { await u.schliessen(); });
const mit = (name, f, art) => test(name, { timeout: 60000 }, async () => {
  const h = await u.handy(art);
  try { await f(h); assert.deepEqual(h.fehler, [], 'Fehler in der Seite'); } finally { await h.zu(); }
});

const R = '__k().shadowRoot'; const KARTE = `${R}.querySelector('ha-card')`;
const knopf = (name) => `[...${R}.querySelectorAll('.lb')].find((b) => b.getAttribute('aria-label') === '${name}')`;
const zeile = (wurzel, art, text) => `[...${wurzel}.querySelectorAll('${art}')].find((z) => z.textContent.includes('${text}'))`;
// Zeilen „Gruppe“ und „Teilen“ (bausteine/wahlzeilen.js) und das Blatt dahinter
const wz = (t, w = R) => `[...${w}.querySelectorAll('.wz button')].find((b) => b.querySelector('b').textContent === '${t}')`;
const blatt = `${R}.querySelector('.stu')`; const stufe = (t, w = R) => `[...${w}.querySelectorAll('.stu .teiz')].find((b) => b.querySelector('.tt span').textContent === '${t}')`; const stufeWeiter = `${R}.querySelector('.stu .stf .nlb')`;
const druck = async (h, ...was) => { for (const x of was) { await h.bis(x); await h.wert(`${x}.click()`); } };

// Seite in der HA-App, ohne unsere Hülle: Beim Aufgehen der Tastatur schrumpft erst der sichtbare Bereich, dann das
// Fenster, dazwischen schwankt er. Nachgebaut nach Milans Aufnahme vom 2.1.2027: Das Feld ging sofort wieder zu.
const SCHWANKT = {
  'Bereich kurz doppelt verkleinert': [[870, 530], [530, 190], [530, 530]],
  'Bereich kurz wieder voll': [[870, 530], [870, 870], [530, 530]],
  'Fenster schrumpft in Schritten': [[870, 530], [780, 440], [690, 690], [600, 600], [530, 530]],
};
for (const [art, folge] of Object.entries(SCHWANKT)) for (const sicht of ['Mein Tag', 'Einkauf']) {
  mit(`Tastatur in der HA-App: ${sicht}, Feld bleibt offen und geht mit der Tastatur zu (${art})`, async (h) => {
    await h.p.addInitScript(() => {
      const v = new EventTarget(); v.height = 870; v.offsetTop = 0; v.scale = 1; Object.defineProperty(window, 'visualViewport', { value: v, configurable: true });
      let ih = 870; Object.defineProperty(window, 'innerHeight', { get: () => ih, configurable: true });
      window.__fenster = (i, s) => { const neu = i !== ih; ih = i; v.height = s; if (neu) { document.documentElement.style.height = `${i}px`; window.dispatchEvent(new Event('resize')); } v.dispatchEvent(new Event('resize')); };
      window.__karte = () => { const q = [document]; while (q.length) { const n = q.pop(); const e = n.querySelector('todo-app-listen'); if (e) return e; n.querySelectorAll('*').forEach((x) => x.shadowRoot && q.push(x.shadowRoot)); } return null; };
    });
    await h.p.goto(new URL('/todo-app', h.p.url()).href); await h.bis("__karte() && __karte().shadowRoot.querySelectorAll('.haupt .t').length > 0", 'Karte da', 20000);
    await h.wert(`(() => { const k = __karte(); k._sicht = '${sicht}'; k._zeichnen(); })()`); await h.p.waitForTimeout(800);
    const f = sicht === 'Einkauf' ? '__karte()._ek._feld' : '__karte()._feld'; const inp = sicht === 'Einkauf' ? '__karte()._ek._el.inp' : '__karte()._addInp';
    const lage = async (l, ms) => { for (const [i, s] of l) { await h.p.evaluate(([a, b]) => __fenster(a, b), [i, s]); await h.p.waitForTimeout(ms); } };
    await h.wert("__karte().shadowRoot.querySelector('.fab').click()"); await h.p.waitForTimeout(50);
    await lage(folge, 40); await h.p.waitForTimeout(1500);
    assert.equal(await h.wert(`${f}.offen && ${inp}.getRootNode().activeElement === ${inp}`), true, 'Feld ist offen und hat den Fokus');
    // Zurück-Taste: Die Tastatur geht, der Fokus bleibt zunächst
    await lage([[700, 700], [870, 870]], 40); await h.bis(`!${f}.offen`, 'leeres Feld geht mit der Tastatur zu');
  });
}

mit('Start: gemerkter Stand sofort, Übergabe an die Live-Seite ohne Lücke und ohne zweiten Anlauf des Balkens', async (h) => {
  await h.p.waitForTimeout(3200); // Balken der ersten Öffnung ist fertig
  await h.p.addInitScript(() => {
    if (window.top !== window) return;
    window.__start = []; const lauf = () => { try { const k = __k(); if (k && k.shadowRoot.querySelector('.haupt')) __start.push([__wo(), k.shadowRoot.querySelectorAll('.haupt .t').length, k._fo ? k._fo.zeige : null]); else if (__start.length) __start.push(['leer', 0, null]); } catch (e) { __start.push(['leer', 0, null]); } requestAnimationFrame(lauf); }; requestAnimationFrame(lauf);
  });
  await h.oeffnen(); await h.live(); await h.p.waitForTimeout(3200);
  const b = await h.wert('__start'); const ab = b.findIndex((x) => x[1] > 0); const da = b.slice(ab);
  assert.equal(b[0][0], 'gemerkt', 'der gemerkte Stand kommt zuerst'); assert.equal(b.at(-1)[0], 'live');
  assert.ok(ab <= 3, `Liste erst nach ${ab} Bildern da`);
  assert.deepEqual([...new Set(da.map((x) => x[1]))], [da[0][1]], 'die Aufgaben stehen in jedem Bild da');
  const balken = da.map((x) => x[2]).filter((x) => x !== null); let hoch = 0; let rueck = 0; // die Feder schwingt am Ende um 0,02 über
  balken.forEach((x) => { rueck = Math.max(rueck, hoch - x); hoch = Math.max(hoch, x); });
  assert.ok(rueck < 0.035, `Balken läuft um ${rueck.toFixed(3)} zurück`); assert.ok(Math.abs(balken.at(-1) - 0.25) < 0.01, `Balken steht bei ${balken.at(-1)}`);
});

for (const [fenster, art] of [['Tastatur liegt über der Seite'], ['Android verkleinert das Fenster'], ['Chrome hängt auf 120 %', { zoom: 1.2 }]]) {
  mit(`Tastatur: Eingabefeld sitzt in Mein Tag und im Einkauf direkt darüber (${fenster})`, async (h) => {
    const klein = fenster.startsWith('Android'); const hoehe = await h.wert('innerHeight'); // CSS-Pixel nach dem Ausgleich
    assert.ok(Math.abs(hoehe - 870) < 6, `Maßstab ausgeglichen (${hoehe})`);
    const tastatur = async (auf) => { if (klein) await h.p.setViewportSize({ width: 412, height: auf ? hoehe - TASTATUR : hoehe }); else await h.tastatur(auf); };
    for (const [sicht, feld, inp, text, ent] of [['Mein Tag', '__k()._addBox', '__k()._addInp', 'Fenster putzen', 'todo.anna'], ['Einkauf', '__k()._ek._el.eingabe', '__k()._ek._el.inp', 'Butter', 'todo.ek']]) {
      if (sicht === 'Einkauf') { await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length === 3"); await h.p.waitForTimeout(400); }
      await h.tipp(`${R}.querySelector('.fab')`); await h.p.waitForTimeout(60); await tastatur(true); await h.p.waitForTimeout(900);
      const o = await h.wert(`__ort(${feld})`); const frei = hoehe - TASTATUR - o.unten;
      assert.ok(frei >= 0 && frei < 30, `${sicht}: Abstand zur Tastatur ${frei}`);
      assert.ok(await h.wert(`${inp}.getRootNode().activeElement === ${inp}`), `${sicht}: Feld hat den Fokus`);
      assert.equal(await h.wert(`+getComputedStyle(${feld}).opacity`), 1);
      await h.p.keyboard.type(text); await h.p.keyboard.press('Enter');
      await h.bis(`JSON.parse(localStorage.getItem('test-ha')).listen['${ent}'].some((i) => i.summary.includes('${text}') || i.description.includes('${text}'))`, `${text} kommt in Home Assistant an`);
      await h.wert(`${inp}.blur()`); await tastatur(false);
      await h.bis(`!__k()._feld.offen && !(__k()._ek && __k()._ek._feld.offen)`, `${sicht}: Feld schließt mit der Tastatur`); await h.p.waitForTimeout(600);
      const l = await h.wert(`__ort(${R}.querySelector('.leiste'))`); assert.ok(l.unten <= hoehe && l.y > hoehe - 140, `${sicht}: Leiste steht wieder unten (${l.y})`);
      assert.equal(await h.wert(`(() => { const o = __ort(${feld}); const d = __k().ownerDocument; return getComputedStyle(${feld}).visibility === 'hidden' || +getComputedStyle(${feld}).opacity === 0 || getComputedStyle(${feld}).pointerEvents === 'none' || o.y >= ${hoehe}; })()`), true, `${sicht}: Feld ist weg`);
    }
  }, art);
}

mit('Menü: fährt mit seinem Schleier weich herein, Liste wählen schließt es', async (h) => {
  const fertig = await h.mitschreiben(`[Math.round(__ort(${R}.querySelector('.nav')).x), +getComputedStyle(${R}.querySelector('.schleier')).opacity]`);
  await h.tipp(`${R}.querySelector('.menuk')`); await h.p.waitForTimeout(700);
  const b = await fertig(); const los = b.findIndex((x) => x[0] > b[0][0] || x[1] > 0);
  assert.deepEqual(await h.wert(`[__k().belegt(), __k().wieFrisch()]`), [true, false], 'die App-Hülle erkennt das offene Menü');
  assert.ok(b[0][0] < 0 && b[0][1] === 0, 'zu Beginn geschlossen'); assert.deepEqual(b.at(-1), [0, 1], 'am Ende ganz offen');
  const weg = b.slice(Math.max(0, los - 1)); assert.ok(weg.every((x, i) => !i || (x[0] >= weg[i - 1][0] && x[1] >= weg[i - 1][1])), 'läuft nur in eine Richtung');
  assert.ok(weg.filter((x) => x[1] > 0 && x[1] < 1).length >= 3, 'Schleier blendet ein, statt in einem Bild zu erscheinen');
  await h.tipp(zeile(`${R}.querySelector('.nav')`, '.li', 'Aufgaben')); await h.bis("__k()._sicht === 'Aufgaben'");
  await h.p.waitForTimeout(600); assert.equal(await h.wert(`__k()._menue.offen`), false);
  assert.ok(await h.wert(`${zeile(R, '.haupt .t', 'Eintrag 7')} !== undefined`));
  await h.tipp(`${R}.querySelector('.menuk')`); await h.p.waitForTimeout(500);
  await h.p.touchscreen.tap(395, 400); await h.p.waitForTimeout(500);
  assert.equal(await h.wert(`__k()._menue.offen`), false, 'Tippen daneben schließt'); assert.deepEqual(await h.wert(`[__k().belegt(), __k().wieFrisch()]`), [false, true]); assert.equal(await h.wert('__k()._sel || null'), null, 'der Tipp öffnet keine Aufgabe dahinter');
});

mit('Wechsel über die Leiste: nie leer, kein Zurückspringen, auch mit spätem Klick', async (h) => {
  let erst = true;
  for (const [ziel, liegt] of [['Einkauf', 60], ['Mein Tag', 300], ['Einkauf', 300], ['Mein Tag', 60]]) {
    const fertig = await h.mitschreiben(`(() => { const s = __k()._sicht || 'Mein Tag'; const inhalt = s === 'Einkauf' ? __ek().querySelectorAll('.it').length : ${R}.querySelectorAll('.haupt .t').length; return [s, inhalt, +getComputedStyle(${R}.querySelector('.haupt')).opacity]; })()`);
    await h.tipp(knopf(ziel), liegt); await h.p.waitForTimeout(700); const b = await fertig();
    assert.equal(b.at(-1)[0], ziel); assert.equal(b.at(-1)[2], 1, 'voll sichtbar');
    assert.equal(b.filter((x, i) => i && x[0] !== b[i - 1][0]).length, 1, 'genau ein Wechsel');
    assert.ok(Math.min(...b.map((x) => x[2])) > 0.15, 'nie ausgeblendet'); 
    // Der Einkauf holt seine Artikel erst beim ersten Öffnen
    const leer = b.filter((x) => !x[1]).length; assert.ok(leer <= (erst ? 15 : 2), `${ziel}: ${leer} Bilder ohne Inhalt`); erst = false;
    assert.deepEqual(await h.wert(`[...${R}.querySelectorAll('.lb.an')].map((x) => x.getAttribute('aria-label'))`), [ziel]);
  }
  for (const ziel of ['Einkauf', 'Mein Tag', 'Einkauf', 'Mein Tag', 'Einkauf']) { await h.tipp(knopf(ziel), 20); await h.p.waitForTimeout(80); }
  await h.p.waitForTimeout(700); assert.equal(await h.wert('__k()._sicht'), 'Einkauf'); assert.equal(await h.wert(`+getComputedStyle(${R}.querySelector('.haupt')).opacity`), 1);
});

mit('Ansicht wählen schließt, was darüber liegt: Suche, neue Liste, Ordner, Liste bearbeiten; Zurück schließt es zuerst', async (h) => {
  const SUCHE = `${R}.querySelector('.abk [aria-label="Suchen"]')`; const zeig = (s) => h.wert(`__k()._zeige('${s}')`);
  const frei = async (sicht, was) => { await h.p.waitForTimeout(400); assert.deepEqual(await h.wert(`[__k()._sicht, __k()._drueber(), !!${R}.querySelector('.haupt > .sk, .haupt > .nl')]`), [sicht, false, false], was); };
  const suchen = async () => { await h.tipp(SUCHE); await h.bis(`${R}.querySelector('.haupt > .sk')`, 'Suche ist offen'); await h.p.waitForTimeout(200); };
  await zeig('Aufgaben'); await h.p.waitForTimeout(400); await suchen();
  await h.tipp(knopf('Einkauf')); await h.p.waitForTimeout(500); await h.tipp(knopf('Mein Tag')); await frei('Mein Tag', 'Suche, Einkauf, Mein Tag');
  await suchen(); await h.tipp(knopf('Mein Tag')); await frei('Mein Tag', 'schon in Mein Tag');
  await zeig('Aufgaben'); await h.p.waitForTimeout(400); await suchen(); await h.tipp(`${R}.querySelector('.menuk')`); await h.p.waitForTimeout(500);
  await h.tipp(zeile(`${R}.querySelector('.nav')`, '.li', 'Aufgaben')); await frei('Aufgaben', 'dieselbe Liste im Menü'); await h.p.waitForTimeout(300);
  await suchen(); await h.wert('history.back()'); await frei('Aufgaben', 'Zurück schließt die Suche und bleibt in der Liste');
  for (const auf of ["__k()._bearbeitbar('Aufgaben')()", "__k()._grpDialog({ art: 'neu' })", '(() => { const k = __k(); k._neuVon = k._sicht; k._neuOffen = true; k._zeichnen(); })()']) {
    await zeig('Aufgaben'); await h.wert(auf); await h.p.waitForTimeout(300); assert.equal(await h.wert('__k()._drueber()'), true);
    await h.tipp(knopf('Mein Tag')); await frei('Mein Tag', auf); await zeig('Aufgaben'); await frei('Aufgaben', `${auf}, wieder zurück`);
  }
});

mit('Suchknopf schließt die Suche wieder: am Handy an derselben Stelle, in der Leiste zurück in Einkauf, Statistik und zur offenen Aufgabe', async (h) => {
  const L = `${R}.querySelector('.abk .suk')`; const S = `${R}.querySelector('.me .stk')`; const X = `${R}.querySelector('.sk .skx')`;
  const mitte = (el) => h.wert(`(() => { const r = ${el}.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2].map(Math.round); })()`);
  const offen = async (an, was) => { await h.bis(`!!__k()._suchAn === ${an} && !!${R}.querySelector('.haupt > .sk') === ${an}`, was); await h.p.waitForTimeout(400); };
  for (const s of ['Mein Tag', 'Aufgaben']) {
    await h.wert(`__k()._zeige('${s}')`); await h.p.waitForTimeout(400); const [x, y] = await mitte(L);
    await h.p.mouse.click(x, y); await offen(true, s); const [kx, ky] = await mitte(X); assert.ok(Math.hypot(kx - x, ky - y) < 8, `das Kreuz steht, wo die Lupe war (${[x, y, kx, ky]})`);
    await h.p.mouse.click(x, y); await offen(false, `${s}: zweiter Tipp schließt`); assert.equal(await h.wert('__k()._sicht'), s);
    // Mit Text leert der erste Tipp das Feld, der nächste schließt; der Pfeil schließt immer
    await h.p.mouse.click(x, y); await offen(true, s); await h.p.keyboard.type('Heiz'); await h.bis(`${R}.querySelector('.haupt .t mark')`); assert.equal(await h.wert(`${X}.getAttribute('aria-label')`), 'Eingabe löschen');
    await h.p.mouse.click(x, y); await offen(true, 'geleert, noch offen'); assert.deepEqual(await h.wert(`[${R}.querySelector('.sk input').value, ${R}.querySelectorAll('.haupt .t').length]`), ['', 0]);
    await h.p.mouse.click(x, y); await offen(false, `${s}: dann zu`);
    await h.tipp(L); await offen(true, s); await h.p.keyboard.type('Heiz'); await h.tipp(`${R}.querySelector('.sk .skz')`); await offen(false, `${s}: Pfeil`); assert.equal(await h.wert('__k()._sicht'), s);
  }
  // Eine lange Liste steht danach wieder dort, wo man war
  const roll = (y) => h.wert(`(() => { let n = __k(); while (!(n.dataset && 'fueRoll' in n.dataset)) n = n.parentNode || n.host; ${y === undefined ? '' : `n.scrollTop = ${y};`} return n.scrollTop; })()`);
  await h.p.setViewportSize({ width: 400, height: 320 }); await h.wert("__k()._zeige('Aufgaben')"); await h.p.waitForTimeout(500); const y0 = await roll(60); assert.ok(y0 > 20, `die Liste rollt (${y0})`);
  await h.tipp(L); await offen(true, 'gerollt'); await h.tipp(X); await offen(false, 'gerollt, wieder zu'); assert.equal(await roll(), y0);
  await h.p.setViewportSize({ width: 1240, height: 500 }); await h.p.waitForTimeout(500);
  for (const s of ['Einkauf', 'Statistik', 'Aufgaben']) for (const zu of [() => h.tipp(S), () => h.p.keyboard.press('Escape'), () => h.wert('history.back()')]) {
    await h.wert(`__k()._zeige('${s}')`); await h.p.waitForTimeout(400); const v = await h.wert('__k()._verlauf.length');
    await h.tipp(S); await offen(true, s); await zu(); await h.bis(`!__k()._suchAn && __k()._sicht === '${s}'`, `zurück in ${s}`); await h.p.waitForTimeout(300);
    assert.equal(await h.wert('__k()._verlauf.length'), v, 'die Suche hinterlässt keinen Schritt für Zurück');
  }
  await h.wert("(() => { const k = __k(); k._zeige('Aufgaben'); k._sel = 'a2'; k._zeichnen(); })()"); await h.bis(`${R}.querySelector('.det')`);
  await h.tipp(S); await offen(true, 'Suche über offener Aufgabe'); assert.equal(await h.wert('__k()._sel'), null);
  await h.tipp(S); await offen(false, 'wieder zu'); await h.bis(`__k()._sel === 'a2' && ${R}.querySelector('.det')`, 'die Aufgabe ist wieder offen');
});

mit('Suche: Treffer nach Listen, Text in PDFs kommt von Home Assistant dazu, ohne Netz steht es da', async (h) => {
  await h.wert(`localStorage.setItem('test-pdf', JSON.stringify({ ${'p'.repeat(32)}: 'Stadtwerke Fürth Betrag 124,50 Euro, Zählernummer 4711' }))`);
  const fund = `${R}.querySelector('.haupt .fund')`; const titel = () => h.wert(`[...${R}.querySelectorAll('.haupt .tz')].map((t) => t.textContent)`); const gefragt = async () => (await h.rufe()).filter(([x]) => x === 'todo_app/search_files').map(([, q]) => q);
  const tippe = async (t) => { await h.wert(`(() => { const i = ${R}.querySelector('.sk input'); i.value = ''; i.focus(); })()`); await h.p.keyboard.type(t); };
  await h.tipp(`${R}.querySelector('.abk .suk')`); await h.bis(`${R}.querySelector('.sleer')`);
  await tippe('zählernummer'); await h.bis(`${fund} && ${fund}.textContent.includes('Zählernummer 4711')`); assert.deepEqual(await titel(), ['Stromrechnung']);
  assert.equal(await h.wert(`${fund}.querySelector('mark').textContent`), 'Zählernummer'); assert.deepEqual(await gefragt(), ['zählernummer'], 'eine Frage, nicht je Zeichen');
  await tippe('re'); await h.bis(`${R}.querySelectorAll('.haupt .t').length === 2`); await h.p.waitForTimeout(500); assert.equal((await gefragt()).length, 1, 'erst ab drei Zeichen');
  assert.deepEqual(await h.wert(`[...${R}.querySelectorAll('.skh')].map((k) => k.textContent)`), ['Aufgaben1', 'Haus1']);
  // Wörter in beliebiger Reihenfolge, auch eins im Titel und eins im PDF. Mit Tippfehler im eigenen Abschnitt
  await tippe('124 strom'); await h.bis(`${fund} && ${fund}.querySelector('mark').textContent === '124'`); assert.deepEqual(await titel(), ['Stromrechnung']);
  await tippe('rechnugn'); await h.bis(`${R}.querySelector('.skh') && ${R}.querySelector('.skh').textContent === 'Ähnliche Treffer1'`); assert.deepEqual(await titel(), ['Stromrechnung']);
  assert.equal(await h.wert(`${R}.querySelector('.haupt .tz mark').textContent`), 'Stromrechnung');
  await tippe('gibtsnicht'); await h.bis(`${R}.querySelector('.sleer b').textContent === 'Sucht in PDFs …'`); await h.bis(`${R}.querySelector('.sleer b').textContent === 'Nichts gefunden'`);
  await h.p.context().setOffline(true); await h.bis(`${R}.querySelector('.sk .netz').getClientRects().length > 0`, 'Hinweis „Kein Netz“ steht im Suchfeld', 20000);
  await tippe('zähler'); await h.bis(`${R}.querySelector('.sleer span').textContent.includes('nur mit Verbindung')`); await h.p.context().setOffline(false);
}, { daten: () => { const d = testdaten(); return { listen: { ...d.listen, 'todo.anna': [{ uid: 'mk', summary: '⚙ Listen', status: 'completed', description: JSON.stringify(['Aufgaben', 'Haus']) }, { ...testdaten().listen['todo.anna'].find((i) => i.uid === 'a1') }, aufgabe('s', 'Stromrechnung', { l: 'Haus', f: [{ i: 'p'.repeat(32), n: 'Scan.pdf', s: 9, t: 'application/pdf' }] })] } }; } });

mit('Abhaken: in Mein Tag und im Einkauf, Balken und Listen in Home Assistant ziehen mit', async (h) => {
  await h.tipp(`${zeile(R, '.haupt .t', 'Heizung')}.querySelector('.cb')`);
  await h.bis("JSON.parse(localStorage.getItem('test-ha')).listen['todo.anna'].find((i) => i.uid === 'a2').status === 'completed'", 'Aufgabe ist in Home Assistant erledigt');
  await h.bis(`${R}.querySelector('.fort').textContent.includes('2 von 4')`, 'Balken zählt mit'); await h.p.waitForTimeout(1500);
  assert.ok(Math.abs(await h.wert('__k()._fo.zeige') - 0.5) < 0.02); assert.equal((await h.liste('todo.anna')).filter((i) => i.status === 'completed').length, 2, 'nur diese eine');
  await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length === 3"); await h.p.waitForTimeout(400);
  await h.tipp(`${zeile('__ek()', '.it', 'Milch')}.querySelector('.cb')`);
  await h.bis("JSON.parse(localStorage.getItem('test-ha')).listen['todo.ek'].find((i) => i.uid === 'e2').status === 'completed'", 'Artikel ist in Home Assistant abgehakt');
  await h.bis("[...__ek().querySelectorAll('.it:not(.ok)')].length === 2", 'Artikel verlässt die offene Liste');
  assert.equal((await h.liste('todo.ek')).filter((i) => i.status === 'completed').length, 1);
});

mit('„Kauft gerade ein“: Einschalten des Einkaufsmodus meldet nichts, erst der erste abgehakte Artikel, und nur einmal', async (h) => {
  const rufe = async () => (await h.rufe()).filter(([x]) => x === 'todo_app.shopping_started').map(([, d]) => d);
  const ab = async (name, uid) => { await h.tipp(`${zeile('__ek()', '.it', name)}.querySelector('.cb')`); await h.bis(`JSON.parse(localStorage.getItem('test-ha')).listen['todo.ek'].find((i) => i.uid === '${uid}').status === 'completed'`); await h.p.waitForTimeout(300); };
  await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length === 3");
  await h.wert('(() => { const e = __k()._ek; e._modus(true, true); e._modus(false, true); e._modus(true, true); })()'); await h.p.waitForTimeout(300);
  assert.deepEqual(await rufe(), [], 'Einschalten allein meldet nichts');
  const uids = await h.wert("__k()._ek._items.filter((i) => i.status === 'needs_action').map((i) => [i.uid, __k()._ek._meta(i).n, __k()._ek._laden(__k()._ek._meta(i).l)])");
  const sicht = []; for (const u of uids) if (await h.wert(`!!${zeile('__ek()', '.it', u[1])}`)) sicht.push(u);
  assert.ok(sicht.length >= 2, 'zwei Artikel im Laden');
  await ab(sicht[0][1], sicht[0][0]); assert.deepEqual(await rufe(), [{ store: sicht[0][2] }]);
  await ab(sicht[1][1], sicht[1][0]); assert.equal((await rufe()).length, 1, 'nicht bei jedem Artikel');
});

mit('Erledigte: zuletzt Abgehaktes steht oben, in Mein Tag, in der Suche und im Wagen', async (h) => {
  const texte = (wurzel, art, namen) => `[...${wurzel}.querySelectorAll('${art}')].map((z) => ${JSON.stringify(namen)}.find((n) => z.textContent.includes(n))).filter(Boolean)`;
  const fertig = async (ent, uid) => { await h.bis(`JSON.parse(localStorage.getItem('test-ha')).listen['${ent}'].find((i) => i.uid === '${uid}').status === 'completed'`); await h.p.waitForTimeout(500); };
  // Abgehakt in umgekehrter Reihenfolge der Liste, a4 (Steuer) hat keine Zeit und steht ganz unten
  for (const [n, uid] of [['Geschenk', 'a3'], ['Reifen', 'a1'], ['Heizung', 'a2']]) { await h.tipp(`${zeile(R, '.haupt .t', n)}.querySelector('.cb')`); await fertig('todo.anna', uid); }
  const soll = ['Heizung', 'Reifen', 'Geschenk', 'Steuer'];
  await h.tipp(`${R}.querySelector('.haupt > .zw')`); await h.p.waitForTimeout(600);
  assert.deepEqual(await h.wert(texte(R, '.haupt .t.ok', soll)), soll, 'Mein Tag');
  await h.wert("(() => { const k = __k(); k._suchAn = true; k._suche = 'e'; k._zeichnen(); })()"); await h.p.waitForTimeout(300);
  assert.deepEqual(await h.wert(texte(R, '.haupt .t.ok', soll)), soll, 'Suche');
  await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length === 3"); await h.p.waitForTimeout(500);
  for (const [n, uid] of [['Joghurt', 'e3'], ['Äpfel', 'e1'], ['Milch', 'e2']]) { await h.tipp(`${zeile('__ek()', '.it', n)}.querySelector('.cb')`); await fertig('todo.ek', uid); }
  await h.wert('(() => { const e = __k()._ek; e._wagen = true; e._zeichnen(); })()'); await h.p.waitForTimeout(400);
  assert.deepEqual(await h.wert(texte('__ek()', '.it.ok', ['Milch', 'Äpfel', 'Joghurt'])), ['Milch', 'Äpfel', 'Joghurt'], 'Wagen');
});

mit('Auf- und Zuklappen: Die anderen Zeilen stehen still (Erledigt, Aufgabe, Wagen)', async (h) => {
  const lagen = (wurzel, art) => `[...${wurzel}.querySelectorAll('${art}')].map((z) => [z.dataset.uid || 'kopf', __ort(z).y])`;
  /** Größter Weg, den eine Zeile in irgendeinem Bild von ihrem Platz entfernt war */
  const unruhe = async (wurzel, art, was, tun) => {
    const fertig = await h.mitschreiben(lagen(wurzel, art)); await tun(); await h.p.waitForTimeout(900); const b = await fertig();
    const start = new Map(b[0]); let weit = 0; let wer = '';
    b.forEach((bild) => { assert.ok(bild, `${was}: jedes Bild messbar`); bild.forEach(([k, y]) => { const d = Math.abs(y - start.get(k)); if (d > weit) { weit = d; wer = k; } }); });
    assert.ok(b.length > 15 && start.size > 3, `${was}: ${b.length} Bilder, ${start.size} Zeilen`); assert.ok(weit < 1, `${was}: ${wer} zuckt um ${weit.toFixed(1)} px`);
  };
  await h.tipp(`${R}.querySelector('.menuk')`); await h.p.waitForTimeout(500);
  await h.tipp(zeile(`${R}.querySelector('.nav')`, '.li', 'Aufgaben')); await h.bis("__k()._sicht === 'Aufgaben'"); await h.p.waitForTimeout(700);
  // Der Griff rechts entscheidet hier, ob der Titel ein- oder zweizeilig ist
  assert.ok(await h.wert(`${zeile(R, '.haupt .t', 'Umbruch')}.querySelector('.tz').offsetHeight > 30`), 'Titel ist zweizeilig');
  const offen = '.haupt > .wr:has(.t:not(.ok)), .haupt > .zw';
  for (const lage of ['oben', 'ganz unten']) {
    if (lage !== 'oben') { await h.wert(`${R}.querySelector('.haupt > .zw').scrollIntoView({ block: 'center' })`); await h.p.waitForTimeout(400); }
    if (lage !== 'oben') for (const was of ['auf', 'zu', 'auf']) await unruhe(R, offen, `Erledigt ${was}, ${lage}`, () => h.tipp(`${R}.querySelector('.haupt > .zw')`));
    // Weg von der Leiste unten, sonst trifft der Finger sie statt der Zeile
    if (lage !== 'oben') { await h.wert(`${zeile(R, '.haupt .t', 'Steuer')}.scrollIntoView({ block: 'center' })`); await h.p.waitForTimeout(400); }
    await unruhe(R, offen, `Aufgabe auf, ${lage}`, () => h.tipp(`${zeile(R, '.haupt .t', lage === 'oben' ? 'Umbruch' : 'Steuer')}.querySelector('.tt')`)); assert.ok(await h.wert(`!!${R}.querySelector('.det')`), 'Blatt ist offen');
    await unruhe(R, offen, `Aufgabe zu, ${lage}`, () => h.wert('history.back()')); await h.bis(`!${R}.querySelector('.det') && __k()._sicht === 'Aufgaben'`);
  }
  await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length > 3"); await h.p.waitForTimeout(900);
  for (const was of ['auf', 'zu']) await unruhe('__ek()', '.wr:has(.it:not(.ok)), .wkopf', `Wagen ${was}`, () => h.tipp("__ek().querySelector('.wkopf')"));
}, { daten: () => { const d = testdaten().listen; d['todo.anna'].splice(4, 0, aufgabe('lang', 'Umbruch nur neben dem Griff am Ende')); d['todo.ek'].push(artikel('e4', 'Mehl vom Bio-Bauernhof in der großen Tüte zum Backen', 'Sonstiges'), { ...artikel('e5', 'Brot', 'Sonstiges'), status: 'completed' }); return { listen: d }; } });

mit('Detailblatt: fährt herein, Schritt und Notiz da, Zurück schließt es', async (h) => {
  await h.tipp(`${zeile(R, '.haupt .t', 'Reifen')}.querySelector('.tt')`); await h.bis(`${R}.querySelector('.det')`); await h.p.waitForTimeout(700);
  const t = await h.wert(`${R}.querySelector('.det').textContent + [...${R}.querySelectorAll('.det textarea, .det input')].map((x) => x.value).join('|')`);
  for (const s of ['Reifen wechseln', 'Hinfahren', 'Bescheid liegt bei.']) assert.ok(t.includes(s), `${s} fehlt`);
  const o = await h.wert(`__ort(${R}.querySelector('.det'))`); assert.ok(o.x === 0 && o.w === 412 && o.y < 300, `Lage ${JSON.stringify(o)}`);
  await h.wert('history.back()'); await h.bis(`!${R}.querySelector('.det')`, 'Zurück schließt das Blatt'); assert.ok(await h.wert(`${R}.querySelectorAll('.haupt .t').length > 2`));
});

mit('Löschen mit Rückfrage: „Sicher?“ verschiebt nichts, erst das zweite Tippen löscht', async (h) => {
  await h.tipp(knopf('Einkauf')); await h.bis("__ek() && __ek().querySelectorAll('.it').length === 3"); await h.p.waitForTimeout(700);
  await h.tipp(`${zeile('__ek()', '.it', 'Milch')}.querySelector('.mehr')`); await h.bis("__ek().querySelector('.ed')"); await h.p.waitForTimeout(600);
  for (const breite of [360, 412]) {
    await h.p.setViewportSize({ width: breite, height: 870 }); await h.p.waitForTimeout(500);
    const fertig = await h.mitschreiben("(() => { const r = (s) => __ek().querySelector(s).getBoundingClientRect(); const e = r('.ed'); const k = r('.eweg'); return [Math.round(e.height), Math.round(k.top - e.top), Math.round(e.right - k.right), k.width]; })()");
    await h.tipp("__ek().querySelector('.eweg')"); await h.p.waitForTimeout(700); const b = await fertig();
    for (const i of [0, 1, 2]) assert.equal(new Set(b.map((x) => x[i])).size, 1, `${breite} px: ${['Höhe des Feldes', 'Höhe der Pille', 'rechter Rand'][i]} bleibt: ${[...new Set(b.map((x) => x[i]))]}`);
    assert.ok(b.at(-1)[3] > 70, 'Pille ist offen'); assert.equal((await h.liste('todo.ek')).length, 3, 'noch nichts gelöscht');
    if (process.env.BILD) await h.p.screenshot({ path: `${process.env.BILD}-${breite}.png` });
    await h.bis("!__ek().querySelector('.eweg.sicher')", 'klappt nach 3 s wieder zu'); await h.p.waitForTimeout(300);
  }
  await h.tipp("__ek().querySelector('.eweg')"); await h.p.waitForTimeout(400); await h.tipp("__ek().querySelector('.eweg')");
  const nichtDa = "![...__ek().querySelectorAll('.it')].some((z) => z.textContent.includes('Milch'))"; const zurueck = `${R}.querySelector('.rueck button')`;
  await h.bis(nichtDa, 'sofort nicht mehr zu sehen'); await h.bis(zurueck); await h.p.waitForTimeout(500); await h.tipp(zurueck);
  await h.bis(`!(${nichtDa})`, '„Rückgängig“ holt ihn zurück'); assert.deepEqual((await h.rufe()).filter((r) => JSON.stringify(r).includes('remove_item')), [], 'Home Assistant erfährt nichts davon');
  await h.wert(`${zeile('__ek()', '.it', 'Milch')}.querySelector('.mehr').click()`); await h.bis("__ek().querySelector('.eweg')"); await h.p.waitForTimeout(600);
  await h.tipp("__ek().querySelector('.eweg')"); await h.p.waitForTimeout(400); await h.tipp("__ek().querySelector('.eweg')"); await h.bis(nichtDa);
  await h.bis("!JSON.parse(localStorage.getItem('test-ha')).listen['todo.ek'].some((i) => i.uid === 'e2')", 'Artikel ist danach in Home Assistant gelöscht', 12000);
  assert.equal((await h.liste('todo.ek')).length, 2);
});

mit('Felder des Browsers bleiben versteckt: Datei, Datum und Auswahl in Aufgaben, Einkauf und Einstellungen, am Handy und am PC', async (h) => {
  const art = 'input[type=file],input[type=date],input[type=time],input[type=datetime-local],select';
  const offen = async (wo) => assert.deepEqual(await h.wert(`(() => { const l = []; const durch = (w) => w.querySelectorAll('*').forEach((e) => { if (e.shadowRoot) durch(e.shadowRoot); if (e.matches('${art}') && e.offsetWidth && getComputedStyle(e).opacity !== '0') l.push(e.type); }); durch(${R}); return l; })()`), [], wo);
  for (const [breite, wo] of [[412, 'Handy'], [1280, 'PC']]) {
    await h.p.setViewportSize({ width: breite, height: 870 }); await h.oeffnen(); await h.live(); await h.p.waitForTimeout(1200); await offen(`${wo}: Liste`);
    await h.wert(`${zeile(R, '.haupt .t', 'Reifen')}.querySelector('.tt').click()`); const datei = `${R}.querySelector('.det input[type=file]')`; await h.bis(datei); await h.p.waitForTimeout(600); await offen(`${wo}: Aufgabe`);
    const wahl = h.p.waitForEvent('filechooser', { timeout: 5000 }); await h.wert(`${R}.querySelector('.det .az.plus').scrollIntoView()`); await h.tipp(`${R}.querySelector('.det .az.plus')`); await wahl;
    if (process.env.BILD) await h.p.screenshot({ path: `${process.env.BILD}-datei-${breite}.png` });
    await h.wert(`[...${R}.querySelectorAll('.det .wahlk')].at(-1).click()`); await h.bis(`${R}.querySelector('.wann')`); await h.p.waitForTimeout(400); await offen(`${wo}: Wann`);
  }
  await h.wert(`__k()._einAuf({ art: 'ei-start', von: 'zu' })`); await h.p.waitForTimeout(800); await offen('Einstellungen');
  await h.p.setViewportSize({ width: 412, height: 870 }); await h.oeffnen(); await h.live(); await h.p.waitForTimeout(1200);
  await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length === 3"); await offen('Einkauf');
  await h.wert(`${zeile('__ek()', '.it', 'Milch')}.querySelector('.mehr').click()`); await h.bis("__ek().querySelector('.ed')"); await h.p.waitForTimeout(500); await offen('Artikel');
});

mit('Rückgängig: nach dem Abhaken in Aufgaben und Einkauf, auch mehrere nacheinander', async (h) => {
  const zurueck = `${R}.querySelector('.rueck button')`; const text = `(${R}.querySelector('.rueck') || {}).textContent`;
  const stand = async (e, n) => (await h.liste(e)).find((i) => i.summary === n).status;
  for (const n of ['Reifen wechseln', 'Heizung entlüften']) { await h.tipp(`${zeile(R, '.haupt .t', n)}.querySelector('.cb')`); await h.bis(`${text}.includes('${n}')`); }
  await h.bis("JSON.parse(localStorage.getItem('test-ha')).listen['todo.anna'].filter((i) => ['Reifen wechseln', 'Heizung entlüften'].includes(i.summary) && i.status === 'completed').length === 2", 'beide sind erledigt');
  await h.tipp(zurueck); await h.bis(`${text}.includes('Reifen wechseln')`, 'das davor steht wieder zur Wahl'); await h.p.waitForTimeout(500);
  await h.tipp(zurueck); await h.bis(`!${R}.querySelector('.rueck:not(.geht)')`, 'nichts mehr zurückzuholen'); await h.p.waitForTimeout(700);
  assert.deepEqual([await stand('todo.anna', 'Reifen wechseln'), await stand('todo.anna', 'Heizung entlüften')], ['needs_action', 'needs_action']);
  await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length === 3"); await h.p.waitForTimeout(500);
  await h.tipp(`${zeile('__ek()', '.liste > .wr', 'Milch')}.querySelector('.cb')`); await h.bis(`${text}.includes('Milch')`); await h.p.waitForTimeout(700); assert.equal(await stand('todo.ek', 'Milch'), 'completed');
  await h.tipp(zurueck); await h.p.waitForTimeout(900); assert.equal(await stand('todo.ek', 'Milch'), 'needs_action');
});

mit('Neue Aufgabe: was im Satz erkannt wurde, steht unter dem Feld und geht mit einem Tipp zurück in den Titel', async (h) => {
  const knoepfe = `[...__k()._addBox.querySelectorAll('.opt > *')].filter((c) => c.offsetWidth).map((c) => c.textContent)`;
  const angekommen = (n) => `JSON.parse(localStorage.getItem('test-ha')).listen['todo.anna'].find((i) => i.summary === '${n}')`;
  await h.tipp(`${R}.querySelector('.fab')`); await h.p.waitForTimeout(700); await h.p.keyboard.type('Müll rausbringen jeden Montag 18 Uhr'); await h.p.waitForTimeout(200);
  // Am Sonntag steht dort „Morgen“, am Montag vor 18 Uhr „Heute“
  const tag = { 0: /Fällig Morgen$/, 1: /Fällig (Heute$|Mo\., )/ }[new Date().getDay()] || /Fällig Mo\., /;
  const da = await h.wert(knoepfe); assert.ok(da.some((t) => tag.test(t)) && da.some((t) => t.includes('18:00')) && da.some((t) => t.includes('Wöchentlich')), da.join(' | '));
  await h.tipp("[...__k()._addBox.querySelectorAll('.opt > *')].find((c) => c.offsetWidth && c.textContent.includes('18:00'))"); await h.p.waitForTimeout(200);
  assert.ok(!(await h.wert(knoepfe)).some((t) => t.includes('18:00'))); await h.p.keyboard.press('Enter'); await h.bis(angekommen('Müll rausbringen 18 Uhr'));
  const m = JSON.parse((await h.wert(angekommen('Müll rausbringen 18 Uhr'))).description.slice(2)); assert.deepEqual([m.r, m.rr], ['', { u: 'w', n: 1, w: [1] }]); assert.equal(new Date(`${m.d}T12:00`).getDay(), 1);
});

mit('Für mich: Aufgabe jemandem geben und in der geteilten Liste nur die eigenen sehen', async (h) => {
  const sicht = (s) => h.wert(`__k()._zeige('${s}')`);
  const namen = `[...${R}.querySelectorAll('.haupt .t')].map((t) => t.querySelector('.tt').firstElementChild.textContent)`;
  await sicht('g:Haushalt'); await h.bis(`${namen}.length === 2`);
  await h.wert(`[...${R}.querySelectorAll('.pfi .chp')].find((c) => c.textContent.startsWith('Für mich')).click()`); await h.bis(`${namen}.join() === 'Müll'`);
  await h.wert(`[...${R}.querySelectorAll('.pfi .chp')].find((c) => c.textContent.startsWith('Alle')).click()`);
  await h.tipp(`${zeile(R, '.haupt .t', 'Keller')}.querySelector('.tt')`); await h.bis(`${R}.querySelector('.wer')`); await h.p.waitForTimeout(700);
  await h.tipp(zeile(R, '.wer .pp', 'Ben')); await h.p.waitForTimeout(900);
  const m = JSON.parse((await h.liste('todo.geteilt')).find((i) => i.summary === 'Keller').description.slice(2)); assert.deepEqual([m.p, m.pv], ['person.ben', 'person.anna']);
}, { daten: () => {
  const tag = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const auf = (uid, summary, m) => ({ uid, summary, status: 'needs_action', description: '⚙ ' + JSON.stringify({ s: 'Offen', sub: [], c: '2026-01-05T10:00:00Z', ...m }) });
  const st = (id, state, attributes) => [id, { entity_id: id, state, attributes, last_changed: '', last_updated: '' }]; const persons = ['person.anna', 'person.ben'];
  return {
    states: Object.fromEntries([st('person.anna', 'home', { friendly_name: 'Anna', user_id: 'u1' }), st('person.ben', 'home', { friendly_name: 'Ben', user_id: 'u2' }), st('todo.ek', '0', {}), st('todo.hist', '0', {}), st('todo.geteilt', '0', {}), st('todo.anna', '0', {}),
      st('sensor.t', '0', { stores: [], shops: {}, default: '', emoji: '', persons, no_push: [], lists: { shopping: 'todo.ek', history: 'todo.hist', shared: 'todo.geteilt', persons: { 'person.anna': 'todo.anna' } }, repeat: 1, assign: 1, share: 2, setup: 'done' })]),
    listen: { 'todo.anna': [auf('a1', 'Steuer', { l: 'Aufgaben', d: tag(-2) }), auf('a2', 'Zahnarzt', { l: 'Aufgaben', d: tag(1) }), auf('a3', 'Ohne Datum', { l: 'Aufgaben', day: tag(0) })], 'todo.ek': [], 'todo.hist': [],
      'todo.geteilt': [{ uid: 'g0', summary: '⚙ Listen', status: 'completed', description: JSON.stringify([{ n: 'Haushalt', p: persons }]) }, auf('g1', 'Müll', { l: 'Haushalt', d: tag(0), p: 'person.anna', pv: 'person.ben' }), auf('g2', 'Keller', { l: 'Haushalt' })] },
  };
} });

// Ein langer Titel wird kleiner gezeigt. Geschah das erst nach dem Messen, sprang die Liste bei jedem Zeichnen 12 px hoch
for (const maus of [false, true]) mit(`Langer Titel: Neu Zeichnen und Hinzufügen lassen die Liste nicht zucken (${maus ? 'PC' : 'Handy'})`, async (h) => {
  const lang = '🛠️ Brisa Tramuntana Planung';
  for (const [sicht, wurzel, art] of [[lang, R, '.haupt > .wr'], [`g:${lang}`, R, '.haupt > .wr'], ['Einkauf', '__ek()', '.wr']]) {
    await h.wert(`__k()._zeige('${sicht}')`); await h.bis(`${wurzel}.querySelectorAll('${art}').length > 1`); await h.p.waitForTimeout(700);
    const erste = `${wurzel}.querySelector('${art}')`; const vorher = await h.wert(`__ort(${erste}).y`);
    let lesen = await h.mitschreiben(`__ort(${erste}).y`);
    for (let i = 0; i < 2; i++) { await h.wert(`${sicht === 'Einkauf' ? '__k()._ek' : '__k()'}._zeichnen()`); await h.p.waitForTimeout(400); }
    const ruhig = await lesen(); assert.ok(ruhig.length > 10); assert.ok(ruhig.every((y) => Math.abs(y - vorher) < 1), `${sicht}: ${vorher} wird ${Math.min(...ruhig)} bis ${Math.max(...ruhig)}`);
    if (sicht === 'Einkauf') continue;
    const oben = `__ort([...${wurzel}.querySelectorAll('${art}')].find((z) => z.textContent.includes('Erste'))).y`;
    lesen = await h.mitschreiben(oben);
    await h.wert("(() => { const k = __k(); k._addInp.value = 'Neu'; k._hinzu(k._addInp); })()"); await h.bis(`${wurzel}.querySelectorAll('${art}').length === 3`); await h.p.waitForTimeout(900);
    const l = await lesen(); assert.ok(Math.min(...l) > vorher - 1, `${sicht}: beim Hinzufügen nach oben gesprungen, ${vorher} auf ${Math.min(...l)}`);
  }
}, { maus, daten: () => {
  const lang = '🛠️ Brisa Tramuntana Planung'; const d = testdaten(); const merker = (l) => ({ uid: 'mk', summary: '⚙ Listen', status: 'completed', description: JSON.stringify(l) });
  d.states['todo.ek'].attributes.friendly_name = 'Einkauf Brisa Tramuntana Santanyi';
  d.listen['todo.anna'] = [merker(['Aufgaben', lang]), aufgabe('p1', 'Erste', { l: lang, day: tagHeute() }), aufgabe('p2', 'Zweite', { l: lang })];
  d.listen['todo.geteilt'] = [merker([{ n: lang, p: ['person.anna', 'person.ben'] }]), aufgabe('q1', 'Erste', { l: lang, p: 'person.anna' }), aufgabe('q2', 'Zweite', { l: lang })];
  return { states: d.states, listen: d.listen };
} });

mit('Detailblatt: kurz gezogen federt es zurück, weit gezogen schließt es; Schritte lassen sich anlegen und abhaken', async (h) => {
  const det = `${R}.querySelector('.haupt > .det')`; const sub = async () => JSON.parse((await h.liste('todo.anna')).find((i) => i.uid === 'a1').description.replace('⚙ ', '')).sub;
  await h.tipp(`${zeile(R, '.haupt .t', 'Reifen wechseln')}.querySelector('.tt, .n, span')`); await h.bis(det); await h.p.waitForTimeout(700);
  await h.wert(`(() => { const i = ${det}.querySelector('.sub.neu input'); i.focus(); i.value = 'Reifen einlagern'; i.dispatchEvent(new Event('input')); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); i.blur(); })()`);
  await h.p.waitForTimeout(900); assert.deepEqual((await sub()).map((s) => s[0]), ['Termin machen', 'Hinfahren', 'Reifen einlagern']);
  await h.wert(`${zeile(det, '.sub', 'Hinfahren')}.querySelector('.cb').click()`); await h.p.waitForTimeout(900);
  assert.deepEqual((await sub()).map((s) => s[1]), [1, 1, 0]);
  const ziehen = async (weit) => {
    const o = await h.wert(`__ort(${det}.querySelector('.dhandle'))`); const y = o.y + 20;
    await h.p.mouse.move(206, y); await h.p.mouse.down(); for (let i = 1; i <= 8; i++) { await h.p.mouse.move(206, y + (weit * i) / 8); await h.p.waitForTimeout(40); }
    await h.p.waitForTimeout(150); await h.p.mouse.up(); await h.p.waitForTimeout(700);
  };
  await ziehen(16); assert.ok(await h.wert(`!!${det} && !${det}.style.transform`), 'bleibt offen');
  await ziehen(200); assert.equal(await h.wert(`!${det} && !__k()._sel`), true, 'geschlossen');
  const l = await h.wert(`__ort(${R}.querySelector('.leiste'))`); assert.ok(l.unten <= 872 && l.y > 730, 'Leiste ist wieder da');
});

mit('Ladenleiste: vorn steht die Auswahl, der getippte Laden gleitet dorthin, noch ein Tipp zeigt wieder alle', async (h) => {
  await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length === 3"); await h.p.waitForTimeout(500);
  const reihe = `[...__ek().querySelectorAll('.tabs .tab')].map((e) => e.firstChild.textContent)`; const laden = (n) => `[...__ek().querySelectorAll('.tab')].find((e) => e.firstChild.textContent === '${n}')`;
  const erst = await h.wert('__k()._ek._tab');
  if (erst !== 'Alle') { await h.tipp(laden(erst)); await h.p.waitForTimeout(700); }
  assert.equal((await h.wert(reihe))[0], 'Alle');
  const fertig = await h.mitschreiben(`Math.round(${laden('Markt')}.getBoundingClientRect().x)`);
  await h.wert(`(() => { window.__hap = []; __k().ownerDocument.defaultView.addEventListener('haptic', (e) => __hap.push(e.detail)); })()`);
  await h.tipp(laden('Markt')); await h.p.waitForTimeout(700); const b = await fertig();
  assert.equal((await h.wert(reihe))[0], 'Markt'); assert.ok(!(await h.wert(reihe)).includes('Alle'));
  assert.ok(b.every((x, i) => !i || x <= b[i - 1] + 1), 'gleitet nur nach vorn'); assert.ok(new Set(b).size >= 5, 'gleitet, statt zu springen');
  assert.equal(await h.wert(`__ek().querySelector('.tabs').classList.contains('gleitet')`), false);
  await h.tipp(laden('Markt')); await h.p.waitForTimeout(700); assert.equal((await h.wert(reihe))[0], 'Alle');
  assert.deepEqual(await h.wert('__hap'), ['light', 'light'], 'je Wechsel eine leichte Vibration');
});

const SCHMAL = 'Renovierung Ferienwohnung'; const LADEN = 'Edeka Center am Bahnhof';
const schmaleDaten = () => {
  const d = testdaten(); const ab = ['Obst & Gemüse', 'Milchprodukte', 'Sonstiges'];
  Object.assign(d.states['sensor.t'].attributes, { stores: [{ n: LADEN, w: ['edeka'], a: ab }], shops: { [LADEN]: ab }, default: LADEN });
  const e = (uid, n, m = {}) => ({ ...artikel(uid, n, 'Milchprodukte'), description: '⚙ ' + JSON.stringify({ n, l: LADEN, a: 'Milchprodukte', ...m }) });
  d.listen['todo.ek'] = [e('e1', 'Laktosefreie Weidemilch aus dem Allgäu mit 3,5 % Fett', { q: '6 Flaschen', no: 'Grüner Deckel' }), e('e2', 'Joghurt', { q: '2' })];
  d.listen['todo.anna'].push(aufgabe('s1', 'Farbe kaufen', { l: SCHMAL }), aufgabe('p1', 'Wichtiges', { pr: 1 }), aufgabe('p0', 'Übliches'));
  return d;
};
mit('Einkauf am Handy: Artikel mit Notiz lässt sich öffnen, die Menge bleibt bei langem Namen zu sehen, die Felder bleiben in der Karte', async (h) => {
  await h.p.setViewportSize({ width: 360, height: 800 }); await h.wert("__k()._zeige('Einkauf')"); const milch = zeile('__ek()', '.liste > .wr', 'Laktose'); await h.bis(milch); await h.p.waitForTimeout(400);
  assert.match(await h.wert(`${milch}.querySelector('.sub').textContent`), /^6 Flaschen · Grüner Deckel/); assert.match(await h.wert(`${zeile('__ek()', '.liste > .wr', 'Joghurt')}.querySelector('.tz').textContent`), /Joghurt · 2/);
  await h.tipp(`${milch}.querySelector('.nm')`); await h.bis("__ek().querySelector('.ed textarea.notiz')?.value === 'Grüner Deckel'"); await h.p.waitForTimeout(400);
  assert.ok(await h.wert(`(() => { const e = __ek().querySelector('.ed'); const r = e.getBoundingClientRect().right; return [...e.querySelectorAll('input, textarea, .wahlk')].every((x) => x.getBoundingClientRect().right <= r); })()`), 'nichts ragt aus der Karte');
}, { daten: schmaleDaten });

mit('Leiste unten: der Einkaufswagen bleibt auch auf schmalen Handys und bei langem Listennamen ganz zu sehen', async (h) => {
  for (const width of [320, 344, 360, 375, 390, 412]) {
    await h.p.setViewportSize({ width, height: 780 });
    for (const s of ['Mein Tag', SCHMAL, 'Einkauf']) {
      await h.wert(`__k()._zeige('${s}')`); const luft = `${R}.querySelector('.lp').getBoundingClientRect().right - ${knopf('Einkauf')}.getBoundingClientRect().right`;
      await h.bis(`${luft} >= 4`, `${width} px, ${s}: Einkauf liegt ganz in der Leiste`);
    }
  }
}, { daten: schmaleDaten });

mit('Mehrfachauswahl: Das Kästchen sieht mit und ohne Priorität gleich aus, wenn es ausgewählt ist', async (h) => {
  await h.wert("__k()._zeige('Aufgaben')"); await h.p.waitForTimeout(400); await h.wert('__k()._awStart()'); await h.p.waitForTimeout(400);
  const farbe = (n) => `getComputedStyle(${zeile(R, '.haupt .wr.aw', n)}.querySelector('.cb')).backgroundColor`;
  for (const n of ['Wichtiges', 'Übliches']) await h.wert(`${zeile(R, '.haupt .wr.aw', n)}.firstElementChild.click()`);
  await h.bis(`${farbe('Wichtiges')} === ${farbe('Übliches')} && ${zeile(R, '.haupt .wr.aw', 'Wichtiges')}.querySelector('.an .cb')`);
}, { daten: schmaleDaten });

// Neu Eingetragenes ist immer zu sehen (Meldung vom 27.12.2026: „Sachen verschwinden beim Hinzufügen“)
const VIELE = Array.from({ length: 14 }, (_, i) => artikel(`v${i}`, `Artikel ${i}`, 'Milchprodukte'));
const eintragen = async (h, text) => { await h.wert(`(() => { const k = __k()._ek; k._el.inp.value = ${JSON.stringify(text)}; k._hinzu(); })()`); };
const zuSehen = (t) => `(() => { const z = ${zeile('__ek()', '.wr', t)}; if (!z || +getComputedStyle(z).opacity < 1) return false; const o = __ort(z); return o.y > 60 && o.unten < 870; })()`;
const verbindung = '__k()._echt?.connection || __k()._hass.connection';

mit('Eintragen: Reißt das Abo der Liste ab, holt die Karte es selbst neu, in Einkauf und Aufgaben', async (h) => {
  await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length === 3");
  await h.wert(`(${verbindung}).abos.clear()`); await eintragen(h, 'Kapern');
  await h.bis(zuSehen('Kapern'), 'Artikel erscheint trotz abgerissenem Abo', 9000);
  await h.wert(`(${verbindung}).abos.clear()`); await h.wert("__k()._zeige('Aufgaben')");
  await h.wert("__k()._svc('todo', 'add_item', { entity_id: 'todo.anna', item: 'Zaun streichen' })");
  await h.bis(zeile(R, '.haupt .t', 'Zaun streichen'), 'Aufgabe erscheint trotz abgerissenem Abo', 9000);
  await h.wert("__k()._zeige('Einkauf')"); await h.bis('__k()._ek.isConnected');
  // Home Assistant war weg: neu abonnieren, auch wenn es die Listen zuerst noch nicht kennt. Danach genau ein Abo je Liste
  await h.wert(`(() => { const v = ${verbindung}; v.melden('disconnected'); v.abos.clear(); localStorage.setItem('test-abo-nein', '4'); v.melden('ready'); })()`);
  await h.bis(`['todo.ek', 'todo.anna', 'todo.geteilt'].every((e) => [...(${verbindung}).abos].filter((a) => a.e === e).length === 1)`, 'je Liste wieder ein Abo', 9000);
});

for (const [art, ruhig] of [['mit Einflug', false], ['mit „Bewegung reduzieren“', true]]) {
  mit(`Eintragen: Die Liste rollt zum neuen Artikel, auch wenn er schon draufsteht (${art})`, async (h) => {
    if (ruhig) await h.p.emulateMedia({ reducedMotion: 'reduce' });
    await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length === 17");
    assert.equal(await h.wert(zuSehen('Oliven')), false, 'liegt vorher unter dem Rand');
    await eintragen(h, 'Kapern'); await h.bis(zuSehen('Kapern'), 'neuer Artikel ist zu sehen');
    // Steht schon drauf: zu diesem Artikel, mit Hinweis, ob das Zusammenlegen vor, während oder nach dem Flug kommt
    for (const [n, ms] of [['Mandeln', 20], ['Oliven', 300], ['Vermut', 1500]]) {
      await h.bis('!__k()._ek._flug'); await h.p.waitForTimeout(300); await h.wert(`localStorage.setItem('test-doppelt', '${ms}')`);
      await h.wert("(() => { for (let e = __k(); e; e = e.parentNode || e.host) if (e.scrollTop) e.scrollTop = 0; })()"); await h.bis(`!(${zuSehen('Mandeln')})`);
      await eintragen(h, n); await h.bis(zuSehen(`${n} · 2×`), `${n} (${ms} ms) ist zu sehen`);
      await h.bis(`(${R}.querySelector('.meld') || {}).textContent === '${n} steht schon drauf, jetzt 2×'`, `Hinweis zu ${n}`);
    }
    await h.bis('!__k()._ek._flug', 'fertig'); assert.equal(await h.wert("__ek().querySelectorAll('.wartet, [data-flug]').length"), 0);
    assert.equal(await h.wert('__k()._ek._items.length'), 18, 'keine zweiten Einträge');
  }, { daten: () => { const d = testdaten(); return { listen: { ...d.listen, 'todo.ek': [...VIELE, ...['Mandeln', 'Oliven', 'Vermut'].map((n) => artikel(n, n, 'Sonstiges'))] } }; } });
}

mit('Laden mit wenigen Abteilungen: Fleisch & Wurst steht trotzdem in der Auswahl und beim Ziehen, neue Läden haben alle', async (h) => {
  await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length === 3"); await h.p.waitForTimeout(500);
  const abt = () => h.wert("__k()._ek._abteilungen('Markt')"); const alle = ['Obst & Gemüse', 'Brot & Backwaren', 'Milchprodukte', 'Fleisch & Wurst', 'Frischetheke', 'Trockenware', 'Süßes & Snacks', 'Tiefkühl', 'Getränke', 'Drogerie', 'Haushalt', 'Sonstiges'];
  const l = await abt(); assert.deepEqual([...l].sort(), [...alle].sort()); assert.equal(l.at(-1), 'Sonstiges');
  await h.tipp(`${zeile('__ek()', '.it', 'Milch')}.querySelector('.mehr')`); await h.bis("__ek().querySelectorAll('.ed .wahlk')[1]"); await h.p.waitForTimeout(600);
  await h.tipp("__ek().querySelectorAll('.ed .wahlk')[1]"); await h.bis("__ek().querySelector('.wahl')"); await h.p.waitForTimeout(450);
  await h.tipp("[...__ek().querySelectorAll('.wahl .wo')].find((x) => x.textContent.trim() === 'Fleisch & Wurst')");
  await h.bis("[...__ek().querySelectorAll('.grp')].some((g) => g.dataset.a === 'Fleisch & Wurst')", 'Milch steht unter Fleisch & Wurst'); await h.p.waitForTimeout(500);
  await h.tipp(`${zeile('__ek()', '.it', 'Milch')}.querySelector('.mehr')`); await h.bis("!__ek().querySelector('.ed')"); await h.p.waitForTimeout(500);
  // Eine Abteilung, die in der Liste steht, aber nicht beim Laden eingetragen ist, nimmt auch Gezogenes an
  const c = await h.p.context().newCDPSession(h.p); const t = (type, touchPoints) => c.send('Input.dispatchTouchEvent', { type, touchPoints }); const ort = async (w) => { const o = await h.wert(`__ort(${w})`); return { x: o.x + o.w / 2, y: o.y + o.h / 2 }; };
  const p = await ort(`${zeile('__ek()', '.liste > .wr', 'Joghurt')}.querySelector('.ezg')`); await t('touchStart', [p]); await t('touchMove', [{ x: p.x, y: p.y + 12 }]); await h.p.waitForTimeout(350);
  assert.ok((await h.wert("[...__ek().querySelectorAll('.ezl span')].map((s) => s.dataset.a)")).includes('Tiefkühl'));
  const q = await ort("[...__ek().querySelectorAll('.grp')].find((g) => g.dataset.a === 'Fleisch & Wurst')"); for (let i = 1; i <= 6; i++) { await t('touchMove', [{ x: p.x + ((q.x - p.x) * i) / 6, y: p.y + ((q.y - p.y) * i) / 6 }]); await h.p.waitForTimeout(30); }
  await h.p.waitForTimeout(100); await t('touchEnd', []);
  await h.bis("JSON.parse(JSON.parse(localStorage.getItem('test-ha')).listen['todo.ek'].find((i) => i.uid === 'e3').description.slice(2)).a === 'Fleisch & Wurst'", 'Joghurt gezogen');
  // Haushalt mit einer Version vor 0.31.9.1: sein „Kühlregal“ bleibt, die neuen Namen kommen nicht dazu
  assert.deepEqual(await h.wert("(() => { const e = __k()._ek; const k = e._hass.states['sensor.t'].attributes; k.shops.Alt = ['Kühlregal', 'Sonstiges']; const r = e._abteilungen('Alt'); delete k.shops.Alt; return r.filter((a) => /Kühl|Milch|Theke|Wurst/.test(a)); })()"), ['Kühlregal', 'Fleisch & Wurst']);
  // Ein Baumarkt bleibt ein Baumarkt
  assert.deepEqual(await h.wert("(() => { const e = __k()._ek; const k = e._hass.states['sensor.t'].attributes; k.shops.Baumarkt = ['Werkzeug', 'Sonstiges']; const r = e._abteilungen('Baumarkt'); delete k.shops.Baumarkt; return r; })()"), ['Werkzeug', 'Sonstiges']);
  // Neuer Laden: Das Blatt fragt nach der Art, erst danach gibt es ihn. Zuziehen legt nichts an
  const laden = () => h.rufe().then((r) => r.filter((x) => x[0] === 'todo_app.set_stores').map((x) => x[1].stores.at(-1))); const art = (t) => `[...__ek().querySelectorAll('.stu .teiz')].find((b) => b.querySelector('.tt span').textContent === '${t}')`;
  const neu = async (n) => { await h.wert(`(() => { const f = [...__ek().querySelectorAll('.led input')].find((i) => i.placeholder.startsWith('Neuer Laden')); f.scrollIntoView({ block: 'center' }); f.value = '${n}'; f.nextSibling.click(); })()`); await h.bis(art('Supermarkt')); await h.p.waitForTimeout(500); };
  await h.wert('__k()._ek._laedenUmschalten()'); await neu('Insel'); await h.wert('history.back()'); await h.bis("!__ek().querySelector('.stu')", 'Zurück schließt das Blatt'); assert.equal((await laden()).length, 0);
  for (const [n, t, soll] of [['Insel', 'Supermarkt', alle], ['Kiste', 'Technik', ['Computer', 'Handy', 'TV & Audio', 'Foto', 'Haushaltsgeräte', 'Kabel & Batterien', 'Sonstiges']], ['Blumen', 'Sonstiges', ['Sonstiges']]]) {
    await neu(n); await h.tipp(art(t)); await h.bis(`!__ek().querySelector('.stu') && __ek().querySelector('.led .lz.offen b').textContent === '${n}'`, `${n} ist angelegt und offen`);
    const l = (await laden()).at(-1); assert.deepEqual([l.n, l.w, l.a], [n, [n.toLowerCase()], soll]);
  }
  await h.bis("__ek().activeElement && __ek().activeElement.placeholder === '+ Abteilung'", 'bei „Sonstiges“ gleich eigene Abteilungen eintippen');
});

mit('Menge: Knopf unter dem Einkaufsfeld, Zahl und Einheit, getippte Mengen werden erkannt', async (h) => {
  await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length === 3"); await h.p.waitForTimeout(400);
  const lesen = (t) => h.wert(`(() => { const g = __k()._ek._mgLesen(${JSON.stringify(t)}); return g && [g.z, g.e, g.rest]; })()`);
  for (const [t, soll] of [['Mehl 500 g', ['500', 'g', 'Mehl']], ['2 Packungen Kaffee', ['2', 'Packungen', 'Kaffee']], ['Hafermilch 2× für Anna bei Markt', ['2', '×', 'Hafermilch für Anna bei Markt']], ['zwei Brote', ['2', '×', 'Brote']], ['1,5 l Milch', ['1,5', 'l', 'Milch']], ['Milch', null], ['7up', null]]) assert.deepEqual(await lesen(t), soll, t);
  await h.tipp(`${R}.querySelector('.fab')`); await h.p.waitForTimeout(60); await h.tastatur(true); await h.p.waitForTimeout(900);
  const inp = '__k()._ek._el.inp'; const einheit = (n) => `[...__ek().querySelectorAll('.ehs button')].find((b) => b.textContent === '${n}')`;
  await h.p.keyboard.type('Mehl'); await h.tipp("__ek().querySelector('.och')"); await h.bis("__ek().querySelector('.ehs')");
  await h.tipp(einheit('g')); await h.p.waitForTimeout(150); await h.tipp("__ek().querySelector('.stp button:last-child')"); await h.p.waitForTimeout(150);
  assert.ok(await h.wert(`${inp}.getRootNode().activeElement === ${inp}`), 'Tastatur bleibt offen'); assert.equal(await h.wert(`${inp}.value`), 'Mehl');
  await h.p.keyboard.press('Enter'); await h.bis("JSON.parse(localStorage.getItem('test-ha')).listen['todo.ek'].some((i) => i.summary === '550 g Mehl bei Markt')", '550 g Mehl kommt an');
  assert.equal(await h.wert("__ek().querySelector('.och').textContent"), 'Menge', 'danach wieder leer');
  // Ziffern: die etwas niedrigere Tastatur schließt das Feld nicht
  await h.tipp("__ek().querySelector('.och')"); await h.bis("__ek().querySelector('.stp input')"); await h.tipp("__ek().querySelector('.stp input')"); await h.p.waitForTimeout(200);
  await h.p.evaluate((t) => { navigator.virtualKeyboard.boundingRect = { height: t - 60 }; navigator.virtualKeyboard.dispatchEvent(new Event('geometrychange')); }, TASTATUR); await h.p.waitForTimeout(500);
  await h.p.keyboard.type('3'); assert.ok(await h.wert('__k()._ek._feld.offen')); assert.deepEqual(await h.wert('[__k()._ek._mg.z, __k()._ek._mg.e]'), ['3', '×']);
  await h.tastatur(false); await h.bis('!__k()._ek._feld.offen', 'Tastatur zu schließt das leere Feld');
});

mit('Ziehen im Einkauf: in eine Abteilung der Liste, in eine leere, Rückgängig; Tippen, Wischen und langer Druck bleiben', async (h) => {
  await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length === 3"); await h.p.waitForTimeout(500);
  const abt = async (uid) => JSON.parse((await h.liste('todo.ek')).find((i) => i.uid === uid).description.slice(2)).a;
  const griff = (n) => `${zeile('__ek()', '.liste > .wr', n)}.querySelector('.ezg')`; const c = await h.p.context().newCDPSession(h.p);
  const ziehen = async (von, ziel, loslassen = true) => {
    const a = await h.wert(`__ort(${von})`); const p = { x: a.x + a.w / 2, y: a.y + a.h / 2 }; const t = (type, punkte) => c.send('Input.dispatchTouchEvent', { type, touchPoints: punkte });
    await t('touchStart', [p]); await t('touchMove', [{ x: p.x, y: p.y + 12 }]); await h.p.waitForTimeout(350);
    const b = await h.wert(`__ort(${ziel})`); const q = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    for (let i = 1; i <= 6; i++) { await t('touchMove', [{ x: p.x + ((q.x - p.x) * i) / 6, y: p.y + ((q.y - p.y) * i) / 6 }]); await h.p.waitForTimeout(30); }
    await h.p.waitForTimeout(100); if (loslassen) await t('touchEnd', []); else await t('touchCancel', []);
  };
  await ziehen(griff('Milch'), "[...__ek().querySelectorAll('.grp')].find((g) => g.dataset.a.startsWith('Obst'))");
  await h.bis("JSON.parse(JSON.parse(localStorage.getItem('test-ha')).listen['todo.ek'].find((i) => i.uid === 'e2').description.slice(2)).a === 'Obst & Gemüse'", 'Milch liegt bei Obst'); await h.p.waitForTimeout(700);
  assert.deepEqual(await h.wert("['.ezb', '.ezq', '.ezl', '.ezz'].map((s) => __ek().querySelectorAll(s).length)"), [0, 0, 0, 0], 'nichts bleibt liegen');
  assert.equal(await h.wert("!!__ek().querySelector('.ed')"), false, 'Ziehen klappt nichts auf');
  await h.tipp(`${R}.querySelector('.rueck button')`); await h.p.waitForTimeout(700); assert.equal(await abt('e2'), 'Milchprodukte');
  await ziehen(griff('Joghurt'), "[...__ek().querySelectorAll('.ezl span')].find((s) => s.dataset.a === 'Sonstiges')"); await h.p.waitForTimeout(900);
  assert.equal(await abt('e3'), 'Sonstiges'); assert.ok(await h.wert("[...__ek().querySelectorAll('.grp')].some((g) => g.dataset.a === 'Sonstiges')"));
  const rufe = (await h.rufe()).length; await ziehen(griff('Milch'), "__ek().querySelector('.grp')", false); await h.p.waitForTimeout(600);
  assert.equal((await h.rufe()).length, rufe, 'abgebrochen ändert nichts'); assert.equal(await h.wert("__ek().querySelectorAll('.ezb, .ezq').length"), 0);
  const l = await h.wert(`__ort(${R}.querySelector('.leiste'))`); assert.ok(l.unten <= 872 && l.y > 730, 'Leiste ist wieder da');
  await h.tipp(griff('Milch')); await h.bis("__ek().querySelector('.ed')", 'Tipp auf den Griff öffnet den Artikel'); await h.tipp(`${zeile('__ek()', '.liste > .wr', 'Milch')}.querySelector('.mehr')`); await h.bis("!__ek().querySelector('.ed')"); await h.p.waitForTimeout(500);
  await h.tipp(`${zeile('__ek()', '.liste > .wr', 'Milch')}.querySelector('.nm')`, 700); await h.p.waitForTimeout(300); assert.ok(await h.wert('!!__k()._ek._aw'), 'langer Druck wählt aus');
});

mit('Mehrfachauswahl: in den Listen und im Einkauf da, in Mein Tag nicht', async (h) => {
  const wahl = `[...${R}.querySelectorAll('button')].filter((b) => b.getAttribute('aria-label') === 'Auswählen' && b.isConnected).length`;
  const menue = async () => {
    await h.wert(`(() => { const z = ${R}.querySelector('.haupt .t'); const x = __k()._aufgaben().find((y) => y.it.uid === 'a1'); __k()._kontext(x, z, false); })()`);
    const da = await h.wert(`[...${R}.querySelectorAll('.kmb')].map((b) => b.textContent.trim())`); await h.wert('__k()._kontextZu()'); await h.p.waitForTimeout(500); return da;
  };
  assert.equal(await h.wert(wahl), 0, 'kein Knopf in Mein Tag'); const m = await menue();
  assert.ok(m.length > 3 && !m.includes('Auswählen'), `Menü in Mein Tag: ${m}`);
  await h.wert(`(() => { __k()._sicht = 'Aufgaben'; __k()._zeichnen(); })()`); await h.p.waitForTimeout(500);
  assert.ok(await h.wert(wahl) > 0, 'Knopf in der Liste'); assert.ok((await menue()).includes('Auswählen'), 'Menü in der Liste');
  await h.tipp(knopf('Einkauf')); await h.bis("__ek() && __ek().querySelectorAll('.it').length === 3"); await h.p.waitForTimeout(500);
  assert.ok(await h.wert(wahl) > 0, 'Knopf im Einkauf');
});

mit('Schnell-Hinzufügen: „morgen“ wird zum Datum und steht nicht im Titel', async (h) => {
  await h.p.goto(new URL('/todo_app/app/index.html?schnell=aufgabe', h.p.url()).href);
  await h.p.fill('#sin', 'Paket abholen morgen'); await h.p.click('#sadd');
  const wartet = () => h.wert(`(JSON.parse(localStorage.getItem('fue-off-queue')) || []).map((o) => o.d).concat(JSON.parse(localStorage.getItem('test-ha')).listen['todo.anna'].map((i) => ({ item: i.summary, description: i.description }))).find((d) => d.item.startsWith('Paket'))`);
  const d = await wartet(); assert.equal(d.item, 'Paket abholen');
  const m = JSON.parse(d.description.replace('⚙ ', '')); const morgen = await h.wert("(() => { const j = new Date(); j.setDate(j.getDate() + 1); return j.toLocaleDateString('sv'); })()");
  assert.equal(m.d, morgen); assert.equal(m.r, ''); assert.ok(m.day);
});

mit('Schnell-Hinzufügen: Geht die Antwort von Home Assistant verloren, kommt der Eintrag trotzdem nur einmal an', async (h) => {
  const eintraege = () => h.p.evaluate(() => JSON.parse(localStorage.getItem('test-ha')).listen['todo.ek'].map((i) => ({ uid: i.uid, summary: i.summary })));
  let gesendet = 0;
  await h.p.route('**/api/**', async (r) => {
    const u = r.request().url();
    if (u.includes('get_items')) return r.fulfill({ json: { service_response: { 'todo.ek': { items: await eintraege() } } } });
    if (!u.includes('add_item')) return r.fulfill({ json: { state: u.endsWith('config') ? 'RUNNING' : '0' } });
    gesendet++;
    await h.p.evaluate((d) => { const t = JSON.parse(localStorage.getItem('test-ha')); t.listen['todo.ek'].push({ uid: 'neu', summary: d.item, description: '', status: 'needs_action' }); localStorage.setItem('test-ha', JSON.stringify(t)); }, r.request().postDataJSON());
    return r.abort();
  });
  await h.p.goto(new URL('/todo_app/app/index.html?schnell=einkauf', h.p.url()).href);
  await h.p.fill('#sin', 'Hefe'); await h.p.click('#sadd');
  await h.bis("localStorage.getItem('test-ha').includes('Hefe') && JSON.parse(localStorage.getItem('fue-off-queue') || '[]').length === 0", 'abgeglichen');
  assert.equal(gesendet, 1); assert.equal((await eintraege()).filter((i) => i.summary === 'Hefe').length, 1);
});

mit('Schnell-Hinzufügen und Mein Tag: „Aufgaben“ mit einem Symbol davor ist ohne Wahl die Standardliste, nicht „Ohne Liste“', async (h) => {
  await h.p.evaluate(() => {
    const t = JSON.parse(localStorage.getItem('test-ha')); const l = t.listen['todo.anna'];
    l.forEach((i) => { i.description = (i.description || '').replaceAll('"Aufgaben"', '"📋 Aufgaben"'); });
    l.push({ uid: 'mk', summary: '⚙ Listen', status: 'completed', description: JSON.stringify(['Arbeit', '📋 Aufgaben']) });
    localStorage.setItem('test-ha', JSON.stringify(t));
  });
  await h.p.reload(); await h.live(); await h.bis("__k()._listen().includes('Arbeit')");
  await h.wert("__k()._zeige('Mein Tag')"); assert.equal(await h.wert('__k()._addZiel()'), '📋 Aufgaben');
  await h.bis("(JSON.parse(localStorage.getItem('fue-off-items'))['todo.anna'] || { items: [] }).items.some((i) => i.uid === 'mk')", 'Stand gemerkt');
  await h.p.goto(new URL('/todo_app/app/index.html?schnell=aufgabe', h.p.url()).href);
  await h.p.fill('#sin', 'Paket abholen'); await h.p.click('#sadd');
  const d = await h.wert(`(JSON.parse(localStorage.getItem('fue-off-queue')) || []).map((o) => o.d).concat(JSON.parse(localStorage.getItem('test-ha')).listen['todo.anna'].map((i) => ({ item: i.summary, description: i.description }))).find((d) => d.item.startsWith('Paket'))`);
  assert.equal(JSON.parse(d.description.replace('⚙ ', '')).l, '📋 Aufgaben');
});

mit('Schnell-Hinzufügen: Steht eine leere Gruppe ganz oben, kommt die Aufgabe in die Standardliste; früher dort abgelegte tauchen wieder auf', async (h) => {
  await h.p.evaluate(() => {
    const t = JSON.parse(localStorage.getItem('test-ha')); const l = t.listen['todo.anna'];
    l.push({ uid: 'mk', summary: '⚙ Listen', status: 'completed', description: JSON.stringify(['Haus / ', 'Privat', 'Arbeit', 'Aufgaben']) });
    l.push({ uid: 'weg', summary: 'Verschwunden', status: 'needs_action', description: '⚙ ' + JSON.stringify({ l: 'Haus / ', s: 'Offen', sub: [] }) });
    localStorage.setItem('test-ha', JSON.stringify(t));
  });
  await h.p.reload(); await h.live(); await h.bis("__k()._listen().includes('Arbeit')");
  assert.equal(await h.wert("__k()._aufgaben().find((x) => x.it.uid === 'weg').k"), 'Aufgaben');
  await h.wert("__k()._stdSetzen('Arbeit')"); await h.bis("__k()._std() === 'Arbeit'"); await h.bis("__k()._aufgaben().find((x) => x.it.uid === 'weg').k === 'Aufgaben'", 'bleibt, wo sie stand');
  await h.bis("(JSON.parse(localStorage.getItem('fue-off-items'))['todo.anna'] || { items: [] }).items.some((i) => i.uid === 'mk')", 'Stand gemerkt');
  await h.p.goto(new URL('/todo_app/app/index.html?schnell=aufgabe', h.p.url()).href);
  await h.p.fill('#sin', 'Paket abholen'); await h.p.click('#sadd');
  const d = await h.wert(`(JSON.parse(localStorage.getItem('fue-off-queue')) || []).map((o) => o.d).concat(JSON.parse(localStorage.getItem('test-ha')).listen['todo.anna'].map((i) => ({ item: i.summary, description: i.description }))).find((d) => d.item.startsWith('Paket'))`);
  assert.equal(JSON.parse(d.description.replace('⚙ ', '')).l, 'Arbeit');
});

mit('Windows-App: Menü führt über https zur Installieren-Seite, der Browser installiert, danach einmal der Hinweis', async (h) => {
  assert.equal(await h.wert('__k()._windowsZiel()'), '', 'ohne https kein Eintrag');
  assert.equal(await h.wert("(() => { const k = __k(); return k._windowsZiel.call({ _appAdresse: k._appAdresse, _config: {}, _hass: { config: { external_url: 'https://ha.example.org/' } } }); })()"), 'https://ha.example.org/todo_app/app/index.html?installieren=');
  await h.p.setViewportSize({ width: 1000, height: 760 });
  const seite = () => h.wert("[getComputedStyle(document.getElementById('einbau')).display, document.getElementById('einh').textContent, getComputedStyle(document.getElementById('einja')).display, getComputedStyle(document.getElementById('inst')).display]");
  assert.equal((await seite())[0], 'none', 'im normalen Start nicht da');
  await h.p.goto(new URL('/todo_app/app/index.html?installieren=', h.p.url()).href); await h.live();
  await h.wert("(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.__gefragt = 1; }; e.userChoice = Promise.resolve({}); window.dispatchEvent(e); })()");
  assert.deepEqual(await seite(), ['flex', 'TodoBear installieren', 'block', 'none']);
  if (process.env.BILD) await h.p.screenshot({ path: `${process.env.BILD}-1.png` });
  await h.p.click('#einja'); assert.equal(await h.wert('window.__gefragt'), 1);
  await h.wert("window.dispatchEvent(new Event('appinstalled'))"); assert.equal((await seite())[1], 'TodoBear ist installiert');
  if (process.env.BILD) await h.p.screenshot({ path: `${process.env.BILD}-2.png` });
  await h.p.click('#einja'); assert.equal((await seite())[0], 'none'); assert.equal(await h.wert('location.search'), ''); assert.equal(await h.wert("JSON.parse(localStorage.getItem('fue-einbau'))"), null);
  // Zweiter Besuch, der Browser bietet nichts an: Erklärung statt totem Knopf
  await h.p.goto(new URL('/todo_app/app/index.html?installieren=', h.p.url()).href); await h.p.click('#einja'); assert.equal((await seite())[2], 'none');
  if (process.env.BILD) await h.p.screenshot({ path: `${process.env.BILD}-3.png` });
});

mit('Rollen: die Zeile über dem Titel bleibt unter der Leiste oben, großer und kleiner Titel lösen sich weich ab', async (h) => {
  // tut etwas zu Beginn eines Bildes und wartet, bis dieses Bild gemalt ist: Erst dann steht die Rollposition in den Titeln
  const imBild = (tun) => h.wert(`new Promise((r) => { const w = __k().ownerDocument.defaultView; w.requestAnimationFrame(() => { ${tun}; const m = new MessageChannel(); m.port1.onmessage = r; m.port2.postMessage(0); }); }).then(() => null)`);
  const rolle = async (y) => { await imBild(`let n = __k(); while (!(n.dataset && 'fueRoll' in n.dataset)) n = n.parentNode || n.host; n.scrollTop = ${y}`); await imBild(''); };
  for (const sicht of ['Mein Tag', 'Aufgaben', 'Einkauf', 'Statistik']) {
    await h.wert(`(() => { const k = __k(); k._sicht = '${sicht}'; k._zeichnen(); k._el.haupt.style.minHeight = '1500px'; })()`); await h.p.waitForTimeout(600);
    const gross = sicht === 'Einkauf' ? `__ek().querySelector('#titel')` : `${R}.querySelector('.haupt > .kopf b')`;
    const stand = () => h.wert(`[+getComputedStyle(${gross}).opacity, +getComputedStyle(__k()._el.abt).opacity]`);
    await rolle(0); assert.deepEqual(await stand(), [1, 0], `${sicht}: oben nur der große Titel`);
    let vor = [1, 0]; let zwischen = 0;
    for (let y = 3; y <= 120; y += 3) {
      await rolle(y); const s = await stand();
      assert.ok(s[0] <= vor[0] && s[1] >= vor[1], `${sicht}: läuft bei ${y} px zurück`); vor = s; if (s.some((x) => x > 0 && x < 1)) zwischen += 1;
      assert.ok(await h.wert(`(() => { const m = ${R}.querySelector('.menuk'); const b = m.getBoundingClientRect(); return m.contains(${R}.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); })()`), `${sicht}: Menü-Knopf bei ${y} px verdeckt`);
    }
    assert.deepEqual(vor, [0, 1], `${sicht}: am Ende nur der kleine Titel`); assert.ok(zwischen >= 5, `${sicht}: nur ${zwischen} Zwischenstufen`);
    await imBild('__k()._zeichnen()'); assert.deepEqual(await stand(), [0, 1], `${sicht}: schon das erste Bild nach dem Neuzeichnen stimmt`);
  }
});

mit('Rollen in der breiten Ansicht: der Titel wird klein und bleibt mit den Knöpfen oben stehen, am Handy wieder wie dort', async (h) => {
  const gemalt = `new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))))`;
  const rolle = async (y) => { await h.wert(`(() => { let n = __k(); while (!(n.dataset && 'fueRoll' in n.dataset)) n = n.parentNode || n.host; n.scrollTop = ${y}; })()`); await h.wert(gemalt); };
  await h.p.setViewportSize({ width: 1100, height: 800 }); await h.p.waitForTimeout(400);
  for (const sicht of ['Mein Tag', 'Aufgaben', 'Einkauf', 'Statistik']) {
    await h.wert(`(() => { const k = __k(); k._sicht = '${sicht}'; k._zeichnen(); k._el.haupt.style.minHeight = '1500px'; })()`); await h.p.waitForTimeout(600);
    const titel = sicht === 'Einkauf' ? `__ek().querySelector('#titel')` : `${R}.querySelector('.haupt > .kopf b')`;
    const stand = () => h.wert(`(() => { const t = ${titel}; return [new DOMMatrix(getComputedStyle(t).transform).a, t.parentElement.getBoundingClientRect().top]; })()`);
    await rolle(0); assert.equal((await stand())[0], 1, `${sicht}: oben groß`);
    await rolle(28); const halb = (await stand())[0]; assert.ok(halb < 0.95 && halb > 0.72, `${sicht}: dazwischen ${halb}`);
    await rolle(200); let [a, y] = await stand(); assert.ok(Math.abs(a * 32 - 22) < 0.5 && Math.abs(y - 8) < 1, `${sicht}: klein (${a}) und oben (${y})`);
    await h.wert('__k()._zeichnen()'); await h.wert(gemalt); [a, y] = await stand(); assert.ok(Math.abs(a * 32 - 22) < 0.5 && Math.abs(y - 8) < 1, `${sicht}: nach dem Neuzeichnen`);
  }
  await h.p.setViewportSize({ width: 412, height: 870 }); await h.p.waitForTimeout(500);
  await h.wert(`(() => { const k = __k(); k._sicht = 'Aufgaben'; k._zeichnen(); })()`); await rolle(200);
  assert.deepEqual(await h.wert(`(() => { const t = ${R}.querySelector('.haupt > .kopf b'); return [getComputedStyle(t).transform, +getComputedStyle(t).opacity, +getComputedStyle(__k()._el.abt).opacity]; })()`), ['none', 0, 1], 'schmal gilt die Leiste oben');
});

mit('Tipp auf den Namen: großer und kleiner Titel öffnen das Bearbeiten, Mein Tag und Statistik nicht, der Einkauf wird umbenannt', async (h) => {
  const gemalt = 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))))';
  const rolle = async (y) => { await h.wert(`(() => { let n = __k(); while (!(n.dataset && 'fueRoll' in n.dataset)) n = n.parentNode || n.host; n.scrollTop = ${y}; })()`); await h.wert(gemalt); };
  const zeig = async (s) => { await h.wert(`(() => { const k = __k(); k._listMenue = null; k._leEl = null; if (k._ek) { k._ek._lEdit = false; k._ek._zeichnen(); } k._sicht = '${s}'; k._zeichnen(); k._el.haupt.style.minHeight = '1500px'; })()`); await h.p.waitForTimeout(500); };
  const offen = () => h.wert(`[!!${R}.querySelector('.le'), !!(__k()._ek && __ek().querySelector('.led'))]`);
  const GROSS = `${R}.querySelector('.haupt > .kopf b')`; const EK = `__ek().querySelector('#titel')`; const KLEIN = '__k()._el.abt';
  for (const s of ['Mein Tag', 'Statistik']) {
    await zeig(s); assert.equal(await h.wert(`${GROSS}.getAttribute('role')`), null, s); await h.tipp(GROSS); await h.p.waitForTimeout(300);
    assert.deepEqual(await offen(), [false, false], `${s}: nichts zu bearbeiten`);
  }
  for (const [s, gross, soll] of [['Aufgaben', GROSS, [true, false]], ['Einkauf', EK, [false, true]]]) {
    await zeig(s); assert.equal(await h.wert(`${gross}.getAttribute('aria-label')`), `${s}, Liste bearbeiten`);
    await h.tipp(gross); await h.p.waitForTimeout(400); assert.deepEqual(await offen(), soll, `${s}: großer Titel`);
    await zeig(s); await rolle(200); await h.tipp(KLEIN); await h.p.waitForTimeout(500); assert.deepEqual(await offen(), soll, `${s}: kleiner Titel`);
    assert.equal(await h.wert(`${KLEIN}.getAttribute('role')`), null, `${s}: beim Bearbeiten kein Pfeil`);
  }
  // Läden: aufgeklappt stehen die Felder unter dem Namen, „Fertig“ ist auch am Handy da
  await h.tipp(`__ek().querySelector('.led .zz')`); await h.p.waitForTimeout(300);
  assert.ok(await h.wert(`(() => { const z = __ek().querySelector('.led .zz').getBoundingClientRect(); const d = __ek().querySelector('.led .ld').getBoundingClientRect(); return d.top >= z.bottom - 1 && d.height > 200 && z.width > 300; })()`), 'Laden klappt nach unten auf');
  if (process.env.BILD) await h.p.screenshot({ path: `${process.env.BILD}-laden.png` });
  await h.tipp(`__ek().querySelector('.led .hd .knopf')`); await h.p.waitForTimeout(300); assert.deepEqual(await offen(), [false, false], 'Fertig');
  await h.tipp(EK); await h.p.waitForTimeout(400);
  const FELD = `__ek().querySelector('.led input')`; const rufe = async () => (await h.wert("JSON.parse(localStorage.getItem('test-rufe') || '[]')")).filter((r) => r[0] === 'todo_app.set_stores').map((r) => r[1]);
  assert.equal(await h.wert(`${FELD}.readOnly`), false);
  await h.wert(`(() => { ${FELD}.focus(); ${FELD}.select(); })()`); await h.p.keyboard.type('🐻 Bären');
  await h.wert('__k()._ek._zeichnen()'); await h.wert(gemalt); await h.p.keyboard.type('futter');
  assert.equal(await h.wert(`${FELD}.value`), 'Bärenfutter', 'Neuzeichnen beim Tippen stört nicht');
  await h.p.keyboard.press('Enter'); await h.p.waitForTimeout(400);
  let r = await rufe(); assert.equal(r.length, 1); assert.equal(r[0].name, 'Bärenfutter'); assert.equal(r[0].emoji, '🐻'); assert.equal(r[0].stores[0].n, 'Markt');
  assert.ok((await h.wert(`${EK}.textContent`)).includes('Bärenfutter')); assert.ok((await h.wert(`${KLEIN}.textContent`)).includes('Bärenfutter'), 'Leiste oben');
  // leer: der alte Name bleibt
  await h.wert(`(() => { ${FELD}.focus(); ${FELD}.select(); })()`); await h.p.keyboard.press('Delete'); await h.p.keyboard.press('Enter'); await h.p.waitForTimeout(300);
  r = await rufe(); assert.ok(r.slice(1).every((x) => !x.name)); assert.ok((await h.wert(`${FELD}.value`)).endsWith('Bärenfutter'));
  if (process.env.BILD) await h.p.screenshot({ path: `${process.env.BILD}-ek.png` });
  // Integration vor dem Neustart: Namen zeigen, aber nicht änderbar und nie mitschicken
  await h.wert(`(() => { const k = __k()._ek; const s = k._hass.states['sensor.t']; k._hass = { ...k._hass, states: { ...k._hass.states, 'sensor.t': { ...s, attributes: { ...s.attributes, rename: undefined } } } }; k._lEdit = false; k._laedenUmschalten(); })()`);
  assert.equal(await h.wert(`${FELD}.readOnly`), true);
});

mit('Symbol für den Listennamen: Themen springen, Auswahl setzt das Emoji, beim nächsten Öffnen ist es markiert', async (h) => {
  await h.wert("(() => { const k = __k(); k._zeige('Aufgaben'); k._bearbeitbar('Aufgaben')(); })()"); await h.p.waitForTimeout(400);
  const emok = `${R}.querySelector('.emok')`; const thema = `${R}.querySelector('.emot .an').title`; const themen = `${R}.querySelectorAll('.emot button')`; const zelle = (e) => `[...${R}.querySelectorAll('.emof span')].find((x) => x.getAttribute('aria-label') === '${e}')`;
  await h.tipp(emok); await h.p.waitForTimeout(400); assert.equal(await h.wert(thema), 'Zuhause');
  for (let i = await h.wert(`${themen}.length`) - 1; i >= 0; i--) { await h.tipp(`${themen}[${i}]`); await h.p.waitForTimeout(700); assert.equal(await h.wert(thema), await h.wert(`${themen}[${i}].title`)); }
  assert.deepEqual(await h.wert("(() => { const f = __k().shadowRoot.querySelectorAll('.emof span .emo-grau'); return f.length; })()"), 0, 'jedes Emoji hat ein Symbol');
  await h.tipp(zelle('🍕')); await h.p.waitForTimeout(300); const name = `${R}.querySelector('.le input').value`; assert.equal(await h.wert(name), 'Aufgaben', 'das Emoji steht nur auf dem Knopf');
  await h.tipp(emok); await h.p.waitForTimeout(400); assert.deepEqual(await h.wert(`[...${R}.querySelectorAll('.emof span.an')].map((x) => x.getAttribute('aria-label'))`), ['🍕']); assert.equal(await h.wert(thema), 'Essen & Einkauf');
  await h.wert(`${themen}[0].click()`); await h.p.waitForTimeout(700); await h.tipp(zelle('ohne Emoji')); await h.p.waitForTimeout(300); assert.equal(await h.wert(name), 'Aufgaben');
  assert.equal(await h.wert(`${R}.querySelector('.le .nlb.an').disabled`), true, 'unverändert: nichts zu speichern');
  // vorn getipptes Emoji wandert auf den Knopf, gespeichert wird es im Namen
  await h.wert(`(() => { const i = ${R}.querySelector('.le input'); i.value = '🎿' + i.value; i.dispatchEvent(new Event('input')); })()`); assert.equal(await h.wert(name), 'Aufgaben');
  await h.wert(`${R}.querySelector('.le .nlb.an').click()`); await h.p.waitForTimeout(600); assert.equal(await h.wert('__k()._sicht'), '🎿 Aufgaben'); assert.ok(await h.wert("__k()._listen().includes('🎿 Aufgaben')"));
});

mit('Lange in den Karten der Hülle: Icon der Liste ändern, während dauernd getippt wird, kommt gleich an; danach übernimmt die Live-Seite dieselbe Ansicht', async (h) => {
  const wartet = "JSON.parse(localStorage.getItem('fue-off-queue') || '[]').length";
  // Der erste Tipp gleich, wenn die Seite steht: Die Live-Seite ist oft schon nach 0,25 s bereit und übernähme sonst vorher
  await h.p.addInitScript(() => { if (window.top !== window) return; const tipp = () => document.dispatchEvent(new Event('pointerdown')); document.addEventListener('DOMContentLoaded', tipp); window.__finger = setInterval(tipp, 300); });
  await h.oeffnen(); await h.bis("__wo() === 'gemerkt' && __k() && __k().shadowRoot.querySelectorAll('.haupt .t').length > 0"); await h.p.waitForTimeout(2500);
  // 46 s später, immer noch in den Karten der Hülle. Gleich mit einer Berührung, sonst gilt der Finger durch den Sprung der
  // Uhr als 46 s weg, und die Hülle übergibt, bevor die nächste kommt
  await h.wert('(() => { const n = Date.now.bind(Date); Date.now = () => n() + 46000; document.dispatchEvent(new Event("pointerdown")); })()'); await h.p.waitForTimeout(3200);
  assert.equal(await h.wert('__wo()'), 'gemerkt');
  await h.wert("(() => { const k = __k(); k._zeige('Aufgaben'); k._listenAendern(['📜 Aufgaben'], { Aufgaben: '📜 Aufgaben' }); })()");
  assert.ok(await h.wert(wartet) > 20, 'jede Aufgabe der Liste wartet einzeln');
  await h.p.waitForTimeout(4500); assert.equal(await h.wert(wartet), 0, 'alles angekommen, obwohl weiter getippt wird'); assert.equal(await h.wert('__wo()'), 'gemerkt');
  const l = (await h.liste('todo.anna')).filter((i) => i.description.startsWith('⚙ {')); assert.ok(l.every((i) => JSON.parse(i.description.slice(2)).l === '📜 Aufgaben'));
  assert.equal(await h.wert(`${R}.querySelectorAll('.haupt .sync').length`), 0);
  await h.wert('clearInterval(__finger)'); await h.bis("__wo() === 'live'", 'Live-Seite übernimmt'); assert.equal(await h.wert('__k()._sicht'), '📜 Aufgaben');
  await h.wert("(() => { const k = __k(); k._zeige('Mein Tag'); })()"); await h.p.waitForTimeout(400);
  assert.equal(await h.wert(`[...${R}.querySelectorAll('.haupt .t .mt')].filter((m) => m.textContent.includes('📜')).length`), 0, 'kein farbiges Emoji an den Aufgaben');
  assert.ok(await h.wert(`${R}.querySelectorAll('.haupt .t .mt .emo').length`) > 0, 'sondern das Symbol');
});

mit('Aufgabenzeile: Titel höchstens zwei Zeilen, Details in einer, geöffnet ganz zu lesen', async (h) => {
  const lang = 'Angebote für die neue Wärmepumpe vergleichen, den Termin mit dem Installateur festmachen und die alte Heizung abmelden';
  await h.p.evaluate((n) => {
    const s = JSON.parse(localStorage.getItem('test-ha')); const i = s.listen['todo.anna'].find((x) => x.uid === 'b5');
    const m = JSON.parse(i.description.slice(1)); i.summary = n; m.s = 'Warten'; localStorage.setItem('fue-listen-board', '1'); // das Board gibt es nicht mehr
    i.description = '⚙ ' + JSON.stringify({ ...m, day: '', d: '2030-05-04', r: '2030-05-04T17:00:00', no: 'Notiz', sub: [['Eins', 0], ['Zwei', 1]] }); localStorage.setItem('test-ha', JSON.stringify(s));
  }, lang);
  await h.oeffnen(); await h.live(); await h.wert("__k()._zeige('Aufgaben')"); const wr = `${R}.querySelector('.haupt .wr[data-uid="b5"]')`; await h.bis(wr);
  const masse = await h.wert(`(() => { const tz = ${wr}.querySelector('.tz'); const mt = ${wr}.querySelector('.mt'); return { t: tz.clientHeight, zeile: parseFloat(getComputedStyle(tz).lineHeight), ganz: tz.scrollHeight, mt: mt.clientHeight, text: mt.textContent }; })()`);
  assert.equal(masse.t, 2 * masse.zeile); assert.ok(masse.ganz > masse.t, 'der Titel wäre länger'); assert.equal(masse.mt, 16);
  assert.equal(masse.text.split('4.5.').length - 1, 1, 'Erinnerung am selben Tag nur mit Uhrzeit: ' + masse.text); assert.ok(masse.text.includes('17:00'));
  await h.tipp(`${wr}.querySelector('.tt')`); const feld = `${R}.querySelector('.det .titel')`; await h.bis(feld); await h.p.waitForTimeout(500);
  assert.ok(await h.wert(`${feld}.scrollHeight <= ${feld}.clientHeight + 1`), 'geöffnet steht der ganze Titel da');
});

mit('Schmale Schiene am PC: oben nur die Suche, das Menü am Profilbild ausgeklappt ganz zu sehen, dort auch die Statistik', async (h) => {
  await h.p.setViewportSize({ width: 760, height: 800 }); await h.p.waitForTimeout(500);
  const da = (q) => h.wert(`${R}.querySelector('${q}').getClientRects().length > 0`);
  assert.deepEqual([await da('.einstk'), await da('.me .stk')], [false, true]);
  await h.wert("__k()._zeige('Einkauf')"); await h.tipp(`${R}.querySelector('.me .stk')`); await h.bis(`${R}.querySelector('.haupt > .sk')`, 'Suche auch aus dem Einkauf');
  assert.equal(await h.wert(`${R}.querySelectorAll('.nav .li.an').length`), 0, 'gesucht wird in allen Listen, keine ist hervorgehoben'); await h.wert("__k()._zeige('Aufgaben')");
  assert.equal(await da('.haupt .suk'), false, 'die Suche steht nur einmal da');
  await h.tipp(`${R}.querySelector('.rk')`); await h.p.waitForTimeout(300);
  await h.tipp(`${R}.querySelector('.einstk')`); await h.bis(`${R}.querySelector('.einst')`); await h.p.waitForTimeout(300);
  assert.deepEqual(await h.wert(`[...${R}.querySelectorAll('.einst .en')].map((b) => { const r = b.getBoundingClientRect(); return [r.left + 4, r.right - 4].every((x) => b.contains(${R}.elementFromPoint(x, r.top + r.height / 2))); }).filter((x) => !x).length`), 0);
  assert.ok(await h.wert(`${R}.querySelectorAll('.einst .en').length`) > 0);
  await h.tipp(`${R}.querySelector('.einst .en')`); await h.bis(`__k()._sicht === 'Statistik' && !${R}.querySelector('.einst') && !${R}.querySelector('.w.breit')`);
});

for (const maus of [false, true]) mit(`Eintragen ${maus ? 'am PC' : 'am Handy'}: Liste und Fällig gehen direkt an ihrem Knopf auf, der offene ist umrandet`, async (h) => {
  const menue = `${R}.querySelector('.add .omen')`; const chip = (n) => `${R}.querySelectorAll('.add .opt > .och')[${n}]`;
  const druck = (el) => (maus ? h.wert(`${el}.click()`) : h.tipp(el));
  if (!maus) { await h.wert('__k()._feld.auf()'); await h.tastatur(true); await h.bis(`${R}.querySelector('.add').getBoundingClientRect().bottom <= ${870 - TASTATUR} && getComputedStyle(${R}.querySelector('.add')).opacity === '1'`); }
  for (const n of [0, 1]) {
    await druck(chip(n)); await h.bis(`${chip(n)}.classList.contains('offen')`);
    const [m, c] = [await h.wert(`__ort(${menue})`), await h.wert(`__ort(${chip(n)})`)]; const abstand = maus ? m.y - c.unten : c.y - m.unten;
    assert.ok(Math.abs(abstand - 4) <= 1 && Math.abs(m.x - c.x) <= 2, JSON.stringify({ n, m, c })); assert.ok(m.y >= 0);
    assert.equal(await h.wert(`${R}.querySelectorAll('.add .och.offen').length`), 1);
  }
  await druck(chip(1)); await h.bis(`${menue}.style.display === 'none' && !${R}.querySelector('.add .och.offen')`, 'noch ein Tipp schließt');
}, { maus });

mit('Fensterbreiten am PC: Liste bleibt neben der offenen Aufgabe, Auswahlfelder unter der Eingabe, Profil nur in der breiten Leiste', async (h) => {
  const da = (s) => h.wert(`(() => { const e = ${R}.querySelector('${s}'); return !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; })()`);
  const nav = () => h.wert(`Math.round(${R}.querySelector('.nav').getBoundingClientRect().width)`);
  await h.p.setViewportSize({ width: 1072, height: 800 }); await h.wert("__k()._zeige('Aufgaben')"); await h.bis(`${R}.querySelector('.nav').getBoundingClientRect().width === 272`);
  assert.equal(await da('.einstk'), true); assert.ok(await h.wert(`(() => { const a = ${R}.querySelector('.haupt .add'); const o = a.querySelector('.och').getBoundingClientRect(); return a.offsetHeight <= 90 && o.top >= a.querySelector('input').getBoundingClientRect().bottom && o.bottom < a.getBoundingClientRect().bottom; })()`), 'zwei Zeilen');
  // Das Menü der Listen bleibt im Feld
  await h.wert(`${R}.querySelector('.add .och').click()`);
  assert.ok(await h.wert(`(() => { const a = ${R}.querySelector('.add').getBoundingClientRect(); const m = ${R}.querySelector('.add .omen').getBoundingClientRect(); return m.width > 0 && m.right <= a.right + 1 && m.left >= a.left; })()`));
  await h.wert(`${R}.querySelector('.add .och').click()`);
  await h.wert(`${zeile(R, '.haupt .t', 'Reifen')}.click()`); await h.bis(`${R}.querySelector('.w > .det')`);
  const frei = () => h.wert(`(() => { const t = ${R}.querySelector('.haupt .t').getBoundingClientRect(); return t.right <= ${R}.querySelector('.w > .det').getBoundingClientRect().left ? Math.round(t.width) : 0; })()`);
  assert.equal(await nav(), 272, 'auch neben der offenen Aufgabe ausgeklappt'); assert.equal(await da('.einstk'), true); assert.ok(await frei() >= 340, 'die Liste ist noch zu lesen');
  assert.ok(await h.wert(`(() => { const k = [...${R}.querySelectorAll('.haupt .kopf .knopf')].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().top)); return new Set(k).size === 1; })()`), 'Knöpfe am Titel in einer Zeile');
  // Die Aufgabe wird schmaler, statt die Leiste oder die Liste zu verdrängen
  await h.p.setViewportSize({ width: 1024, height: 800 }); await h.p.waitForTimeout(200); assert.equal(await nav(), 272); assert.ok(await frei() >= 338);
  await h.p.setViewportSize({ width: 1010, height: 800 }); await h.p.waitForTimeout(200);
  assert.ok(await nav() < 110, 'erst jetzt die schmale Schiene'); assert.equal(await da('.einstk'), false); assert.ok(await frei() >= 340);
  await h.wert(`${R}.querySelector('.det .dzu').click()`); await h.bis(`!${R}.querySelector('.w > .det')`); assert.equal(await nav(), 272, 'ohne Aufgabe wieder ausgeklappt');
  await h.p.setViewportSize({ width: 780, height: 800 }); await h.p.waitForTimeout(200); assert.ok(await nav() < 110);
  await h.p.setViewportSize({ width: 1700, height: 800 }); await h.wert("__k()._zeige('Mein Tag')"); await h.p.waitForTimeout(300);
  assert.equal(await h.wert(`Math.max(...[...${R}.querySelectorAll('.haupt > *')].map((e) => Math.round(e.getBoundingClientRect().width)))`), 900);
});

mit('Eintragen am PC: das Feld bleibt beim Rollen unter dem Titel stehen, der neue Eintrag landet sichtbar darunter', async (h) => {
  await h.p.setViewportSize({ width: 1200, height: 700 });
  for (const sicht of ['Aufgaben', 'Einkauf']) {
    const w = sicht === 'Einkauf' ? '__ek()' : R; const feld = `${w}.querySelector('.fe')`; const kopf = `${w}.querySelector('${sicht === 'Einkauf' ? '.hd' : '.haupt > .kopf'}')`;
    await h.wert(`__k()._zeige('${sicht}')`); await h.bis(`${feld} && ${feld}.getClientRects().length > 0`);
    for (const t of ['Zimt eins', 'Zimt zwei']) {
      await h.wert(`${feld}.querySelector('input').focus()`); await h.p.keyboard.type(t); await h.p.keyboard.press('Enter');
      await h.bis(`[...${w}.querySelectorAll('.wr:not(.wartet)')].some((x) => x.textContent.includes('${t}'))`, `${sicht}: ${t} ist gelandet`, 12000);
      const [k, f, z] = await h.wert(`[${kopf}, ${feld}, [...${w}.querySelectorAll('.wr')].find((x) => x.textContent.includes('${t}'))].map((e) => { const r = e.getBoundingClientRect(); return [r.top, r.bottom]; })`);
      assert.ok(f[0] >= k[1] - 1 && f[1] < 300, `${sicht}: Feld ${f} unter dem Titel ${k}`); assert.ok(z[0] >= f[1] && z[1] <= 700, `${sicht}: ${t} ${z} zu sehen, Feld ${f}`);
    }
    // Weit unten in einer langen Liste, auch nach dem Auswählen; dabei rollt das Feld mit
    await h.wert(`(() => { __k()._el.haupt.style.minHeight = '2500px'; const c = ${w}.host.shadowRoot.querySelector('ha-card'); c.style.minHeight = '2400px'; let n = __k(); while (!(n.dataset && 'fueRoll' in n.dataset)) n = n.parentNode || n.host; n.scrollTop = 500; })()`);
    const unten = `(() => { const k = ${kopf}.getBoundingClientRect(); const f = ${feld}.getBoundingClientRect(); return k.top === 8 && f.top >= k.bottom - 1 && f.top <= k.bottom + 9; })()`;
    await h.bis(unten, `${sicht}: Feld steht unter dem Titel`);
    const karte = `${w}.host`; await h.wert(`${karte}._awStart()`); await h.bis(`getComputedStyle(${feld}).position !== 'sticky'`); await h.wert(`${karte}._awEnde()`); await h.bis(unten, `${sicht}: nach dem Auswählen wieder`);
  }
});

mit('Gruppe im Menü: ihr Symbol sitzt auf dem Ordner, offen und zu, ohne Symbol bleibt er leer', async (h) => {
  await h.p.setViewportSize({ width: 1400, height: 800 });
  await h.bis(`${R}.querySelectorAll('.nav .ogr').length === 2`);
  const gr = (g) => `${R}.querySelector('.nav .ogr[data-g="${g}"]')`;
  const lage = (g) => h.wert(`(() => { const o = ${gr(g)}; const f = o.querySelector('.fo'); const da = (s) => { const e = f.querySelector(s); return !!e && getComputedStyle(e).display !== 'none'; };
    const s = f.querySelector('svg').getBoundingClientRect(); const e = f.querySelector('.emo') && f.querySelector('.emo').getBoundingClientRect();
    return { offen: da('.fa'), zu: da('.fz'), icon: f.querySelector('.emo') && f.querySelector('.emo').getAttribute('icon'), drin: !!e && e.width > 8 && e.left > s.left && e.right < s.right && e.top > s.top && e.bottom < s.bottom, name: o.querySelector('.ordner > span').textContent }; })()`);
  assert.deepEqual(await lage('🏠 Haus'), { offen: true, zu: false, icon: 'mdi:home-outline', drin: true, name: 'Haus' });
  assert.deepEqual(await lage('Verein'), { offen: true, zu: false, icon: null, drin: false, name: 'Verein' });
  await h.wert(`${gr('🏠 Haus')}.querySelector('.ordner').click()`);
  assert.deepEqual(await lage('🏠 Haus'), { offen: false, zu: true, icon: 'mdi:home-outline', drin: true, name: 'Haus' });
}, { daten: () => ({ listen: { 'todo.anna': [{ uid: 'm', summary: '⚙ Listen', status: 'completed', description: JSON.stringify(['Aufgaben', '🏠 Haus / Bad', 'Verein / Fest']) }, { uid: 'a', summary: 'Müll', status: 'needs_action', description: '⚙ ' + JSON.stringify({ l: 'Aufgaben', s: 'Offen', sub: [], day: heute(), c: '2026-01-05T10:00:00Z' }) }], 'todo.ek': [], 'todo.hist': [], 'todo.geteilt': [] } }) });

mit('Titel einer Liste in einer Gruppe: Gruppe klein darüber, Name ohne zerrissenes Wort, die Gruppe sonst nur bei doppeltem Namen', async (h) => {
  const zeig = async (s) => { await h.wert(`__k()._zeige('${s}')`); await h.bis(`__k()._sicht === '${s}'`); await h.wert('document.fonts.ready.then(() => 1)'); };
  const lage = () => h.wert(`(() => { const b = ${R}.querySelector('.haupt > .kopf b'); const t = b.querySelector('.tpt'); const c = getComputedStyle(b); return { titel: t.textContent, ueber: ${R}.querySelector('.haupt > .datum').textContent, zeilen: Math.round(t.clientHeight / parseFloat(c.lineHeight)), frei: t.scrollWidth <= t.clientWidth + 1, trennt: b.classList.contains('tk4'), klein: __k()._el.abt.querySelector('.tpt').textContent, leiste: ${knopf('Listen')}.querySelector('span').textContent, feld: __k()._addInp.placeholder }; })()`);
  assert.deepEqual(await h.wert(`[...${R}.querySelectorAll('.haupt .t .mt .lang b')].map((b) => b.textContent).sort()`), ['Haus / Garten', 'Smarthome Offen', 'Verein / Garten'], 'Mein Tag');
  await zeig('Haus / 🤖 Smarthome Offen');
  assert.deepEqual(await lage(), { titel: 'Smarthome Offen', ueber: 'Haus1 offen', zeilen: 1, frei: true, trennt: false, klein: 'Smarthome Offen', leiste: 'Smarthome Offen', feld: 'Aufgabe hinzufügen zu Smarthome Offen' });
  await zeig('Renovierung Ferienwohnung und Garten im Frühjahr'); let l = await lage();
  assert.deepEqual([l.ueber, l.zeilen, l.frei, l.trennt], ['0 offen', 2, true, false], 'langer Name: zwei Zeilen, ganze Wörter');
  await zeig('Haus / 🎁 Geburtstagsvorbereitungen'); l = await lage(); assert.deepEqual([l.zeilen, l.frei, l.trennt], [1, true, false], 'langes Wort: kleiner statt getrennt');
}, { daten: () => ({ listen: { 'todo.anna': [{ uid: 'm', summary: '⚙ Listen', status: 'completed', description: JSON.stringify(['Haus / 🤖 Smarthome Offen', 'Haus / Garten', 'Verein / Garten', 'Haus / 🎁 Geburtstagsvorbereitungen', 'Renovierung Ferienwohnung und Garten im Frühjahr']) },
  ...['Haus / 🤖 Smarthome Offen', 'Haus / Garten', 'Verein / Garten'].map((l, i) => ({ uid: `a${i}`, summary: `Aufgabe ${i}`, status: 'needs_action', description: '⚙ ' + JSON.stringify({ l, s: 'Offen', sub: [], day: heute(), c: '2026-01-05T10:00:00Z' }) }))], 'todo.ek': [], 'todo.hist': [], 'todo.geteilt': [] } }) });

mit('Leere Gruppe: anlegen, Liste hineinziehen, letzte Liste heraus, neue Liste gleich in die Gruppe, löschen', async (h) => {
  const merker = "JSON.parse(JSON.parse(localStorage.getItem('test-ha')).listen['todo.anna'].find((i) => i.summary === '⚙ Listen')?.description || '[]')";
  const taste = (t) => `[...${R}.querySelectorAll('.nl .nlb')].find((b) => b.textContent === '${t}')`;
  const gruppe = `${R}.querySelector('.nav .ogr[data-g="Projekte"]')`;
  await h.tipp(`${R}.querySelector('.menuk')`); await h.p.waitForTimeout(500);
  await h.tipp(`${R}.querySelector('.fuss .ng')`); await h.bis(`!!${R}.querySelector('.nl input')`); await h.p.waitForTimeout(400);
  assert.equal(await h.wert(`${R}.querySelectorAll('.nl input').length`), 1, 'nur der Name der Gruppe');
  await h.wert(`${R}.querySelector('.nl input').focus()`); await h.p.keyboard.type('Projekte'); await h.tipp(taste('Anlegen'));
  await h.bis(`__k()._menue.offen && !!${gruppe}?.querySelector('.oleer')`, 'Menü offen, leere Gruppe mit Ablagefeld');
  await h.bis(`${merker}.includes('Projekte / ')`, 'in Home Assistant gespeichert');
  // Die drei Punkte stehen nur an der offenen Gruppe, auch an einer leeren
  const punkte = `getComputedStyle(${gruppe}.querySelector('.omk')).display !== 'none'`; assert.equal(await h.wert(punkte), true);
  await h.wert(`${gruppe}.querySelector('.ordner').click()`); await h.bis(`${gruppe}.classList.contains('zu') && !(${punkte})`); await h.wert(`${gruppe}.querySelector('.ordner').click()`); await h.bis(punkte);
  // Den ersten Merker hakt die Karte kurz nach dem Anlegen ab und zeichnet dabei das Menü neu
  await h.bis("JSON.parse(localStorage.getItem('test-ha')).listen['todo.anna'].find((i) => i.summary === '⚙ Listen').status === 'completed'"); await h.p.waitForTimeout(500);
  const l = await h.wert(`${R}.querySelector('.nav .blk > .li.sort').dataset.key`);
  const [a, b] = [await h.wert(`__ort(${R}.querySelector('.nav .blk > .li.sort'))`), await h.wert(`__ort(${gruppe}.querySelector('.oleer'))`)];
  const c = await h.p.context().newCDPSession(h.p); const y0 = (a.y + a.unten) / 2; const y1 = (b.y + b.unten) / 2;
  const finger = (type, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 120, y }] });
  await finger('touchStart', y0); await h.bis('__k()._zieht === true', 'langer Druck nimmt die Liste auf');
  for (let i = 1; i <= 10; i++) await finger('touchMove', y0 + ((y1 - y0) * i) / 10);
  await h.bis(`${gruppe}.classList.contains('drop')`, 'das Ablagefeld nimmt sie an'); await finger('touchEnd');
  await h.bis(`${merker}.includes('Projekte / ${l}') && !${merker}.includes('Projekte / ')`, 'Liste ist in der Gruppe');
  await h.bis('!__k()._zieht'); await h.wert(`__k()._listeVerschieben('Projekte / ${l}', null)`);
  await h.bis(`${merker}.includes('${l}') && !!${gruppe}?.querySelector('.oleer')`, 'die Gruppe bleibt, wenn die letzte Liste geht');
  await h.wert("__k()._neuOffen = true; __k()._zeichnen()"); await h.bis(`!!${wz('Gruppe')}`);
  await h.wert('__k()._menue.zu()'); await h.p.waitForTimeout(500);
  await h.wert(`${R}.querySelector('.nl input').focus()`); await h.p.keyboard.type('Dach'); await druck(h, wz('Gruppe'), stufe('Projekte')); await h.bis(`!${blatt} && ${wz('Gruppe')}.textContent.includes('Projekte')`); await h.tipp(taste('Anlegen'));
  await h.bis(`${merker}.includes('Projekte / Dach') && __k()._sicht === 'Projekte / Dach'`);
  // Auch eine gefüllte Gruppe hat als letzte Zeile „Neue Liste“, mit ihr ausgewählt
  await h.wert('__k()._menue.auf()'); await h.p.waitForTimeout(500);
  assert.equal(await h.wert(`${gruppe}.querySelector('.okids').lastElementChild.className`), 'gneul'); await h.tipp(`${gruppe}.querySelector('.gneul')`);
  await h.bis(`!__k()._menue.offen && ${wz('Gruppe')} && ${wz('Gruppe')}.textContent.includes('Projekte')`); await h.wert('__k()._drueberZu(); __k()._zeichnen()');
  await h.wert(`__k()._listeVerschieben('Projekte / Dach', null)`); await h.bis(`!!${gruppe}?.querySelector('.oleer')`);
  // Tipp auf das leere Feld: „Neue Liste“ mit dieser Gruppe, der Knopf unten beginnt danach wieder ohne
  await h.wert('__k()._menue.auf()'); await h.p.waitForTimeout(500); await h.tipp(`${gruppe}.querySelector('.oleer')`);
  await h.bis(`!__k()._menue.offen && ${wz('Gruppe')} && ${wz('Gruppe')}.textContent.includes('Projekte')`);
  await h.wert('__k()._drueberZu(); __k()._zeichnen()'); await druck(h, `${R}.querySelector('.fuss .nli')`); await h.bis(`${wz('Gruppe')} && ${wz('Gruppe')}.textContent.includes('Keine')`);
  await h.wert(`${R}.querySelector('.nl .nlzu').click()`); await h.bis(`!${R}.querySelector('.nl')`); await h.p.waitForTimeout(500);
  await h.wert('__k()._oMenue = "Projekte"; __k()._menue.auf(); __k()._zeichnen()'); await h.p.waitForTimeout(500);
  const rot = `${gruppe}.querySelector('.omen .rot')`; await h.tipp(rot); await h.bis(`${rot}.textContent.includes('Sicher?')`); await h.tipp(rot);
  await h.bis(`!${gruppe} && !${merker}.some((x) => x.startsWith('Projekte'))`, 'gelöscht');
});

mit('Liste im Menü an Gruppen vorbeiziehen: nichts springt, erst Innehalten legt sie hinein, auch bei offener Gruppe', async (h) => {
  const merker = "JSON.parse(JSON.parse(localStorage.getItem('test-ha')).listen['todo.anna'].find((i) => i.summary === '⚙ Listen').description)";
  const sorte = (k) => `[...${R}.querySelectorAll('.nav .blk .sort')].find((x) => x.dataset.key === '${k}')`;
  const kopfVon = (g) => `${sorte('grp:' + g)}.querySelector('.ordner')`;
  await h.bis(`!!${sorte('Ski')}`); await h.wert(`${kopfVon('Zu')}.click()`); await h.tipp(`${R}.querySelector('.menuk')`); await h.p.waitForTimeout(500);
  const c = await h.p.context().newCDPSession(h.p); let y = 0;
  const finger = (type, wo) => { y = wo ?? y; return c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 120, y }] }); };
  const mitte = async (el) => { const o = await h.wert(`__ort(${el})`); return (o.y + o.unten) / 2; };
  const nehmen = async (el) => { await finger('touchStart', await mitte(el)); await h.bis('__k()._zieht === true'); };
  const hin = async (ziel) => { const n = Math.ceil(Math.abs(ziel - y) / 5); const von = y; for (let i = 1; i <= n; i++) { await finger('touchMove', von + ((ziel - von) * i) / n); await h.p.waitForTimeout(12); } };
  const los = async () => { await finger('touchEnd'); await h.bis('!__k()._zieht'); };
  // Jeder Wechsel des Platzes je Zeile und jede Gruppe, die sich zum Ablegen anbietet
  const mitlesen = () => h.wert(`(() => { window.__sp = []; window.__dr = 0; window.__mo?.disconnect(); window.__mo = new MutationObserver((ms) => ms.forEach((m) => { const e = m.target; if (e.classList.contains('drop')) window.__dr++; if (!e.classList.contains('zieht') && e.dataset.key && m.attributeName === 'style' && e.__t !== e.style.transform) { e.__t = e.style.transform; window.__sp.push(e.dataset.key + ' ' + e.style.transform); } }));
    ${R}.querySelectorAll('.nav .sort').forEach((e) => { e.__t = ''; window.__mo.observe(e, { attributes: true, attributeFilter: ['style', 'class'] }); }); return 1; })()`);
  const spruenge = () => h.wert('[window.__sp, window.__dr]');
  const zeile = await h.wert(`${sorte('Ski')}.offsetHeight`);

  // Unten nach oben, an der offenen und der zugeklappten Gruppe vorbei: Jede Zeile rückt genau einmal, um eine Zeile
  const oben = await mitte(sorte('Post'));
  await nehmen(sorte('Ski')); await mitlesen(); await hin(oben - 14);
  const [sp, angebote] = await spruenge(); const weit = sp.map((x) => +/\((.+)px/.exec(x)[1]);
  assert.deepEqual([sp.map((x) => x.split(' ')[0]), angebote], [['grp:Offen', 'grp:Zu', 'Post'], 0]);
  assert.ok(weit.every((w) => w >= zeile && w <= zeile + 6), `eine Zeile samt Rand der Gruppe: ${weit}`);
  // Und wieder zurück nach unten, ohne Ablegen
  await hin(await mitte(sorte('Ski'))); await los();
  // Neben die Gruppen gelegt landet sie zwischen ihnen, nicht darin
  await h.p.waitForTimeout(500); await h.wert(`__k()._sortSpeichern(['Aufgaben', 'Post', 'grp:Zu', 'grp:Offen', 'Ski'])`); await h.p.waitForTimeout(500);
  const zuOben = await h.wert(`__ort(${kopfVon('Zu')}).y`);
  await nehmen(sorte('Ski')); await hin(zuOben + 5); await los();
  await h.bis(`${merker}.join() === 'Aufgaben,Post,Ski,Zu / a,Offen / b,Offen / c,Offen / d'`, 'vor der Gruppe, nicht darin');
  // Nach unten an der zugeklappten vorbei, dann zurück auf sie und innehalten: jetzt nimmt sie die Liste
  await h.p.waitForTimeout(600); await nehmen(sorte('Ski')); await mitlesen();
  const zu = await mitte(kopfVon('Zu')); await hin(zu + 20); await hin(zu);
  assert.equal((await spruenge())[1], 0, 'noch kein Angebot');
  await h.bis(`${sorte('grp:Zu')}.classList.contains('drop')`, 'nach dem Innehalten'); await los();
  await h.bis(`${merker}.join() === 'Aufgaben,Post,Zu / a,Zu / Ski,Offen / b,Offen / c,Offen / d'`, 'in der Gruppe');
  // Die offene Gruppe selbst verschieben: Es reicht, mit der Kante über die Liste zu kommen
  await h.p.waitForTimeout(600); await h.wert(`${kopfVon('Zu')}.click()`); await h.p.waitForTimeout(700);
  await nehmen(kopfVon('Offen')); await mitlesen(); await hin(y - 40);
  assert.deepEqual((await spruenge())[0].length, 1); await los();
  await h.bis(`${merker}.join() === 'Aufgaben,Post,Offen / b,Offen / c,Offen / d,Zu / a,Zu / Ski'`);
  // Aus der Gruppe an einer anderen vorbei nach draußen
  await h.p.waitForTimeout(600); await nehmen(sorte('Offen / b')); await hin(await mitte(sorte('Aufgaben'))); await los();
  await h.bis(`${merker}.includes('b') && !${merker}.includes('Offen / b')`, 'heraus');
}, { daten: () => ({ listen: { 'todo.anna': [{ uid: 'm', summary: '⚙ Listen', status: 'completed', description: JSON.stringify(['Aufgaben', 'Post', 'Zu / a', 'Offen / b', 'Offen / c', 'Offen / d', 'Ski']) }, { uid: 'a', summary: 'Müll', status: 'needs_action', description: '⚙ ' + JSON.stringify({ l: 'Aufgaben', s: 'Offen', sub: [], day: heute(), c: '2026-01-05T10:00:00Z' }) }], 'todo.ek': [], 'todo.hist': [], 'todo.geteilt': [] } }) });

mit('Menü am PC: Profil, „Mein Tag“ und Einkauf bleiben beim Rollen stehen, Ziehen am Rand rollt mit', async (h) => {
  const namen = ['Aufgaben', ...Array.from({ length: 24 }, (_, i) => `Liste ${i + 1}`)];
  await h.p.evaluate((l) => { const s = JSON.parse(localStorage.getItem('test-ha')); s.listen['todo.anna'].push({ uid: 'm0', summary: '⚙ Listen', status: 'completed', description: JSON.stringify(l) }); localStorage.setItem('test-ha', JSON.stringify(s)); }, namen);
  await h.p.setViewportSize({ width: 1200, height: 700 }); await h.oeffnen(); await h.live();
  const nav = `${R}.querySelector('.nav')`; const zeileVon = (k) => `[...${R}.querySelectorAll('.nav .blk > .li.sort')].find((x) => x.dataset.key === '${k}')`;
  await h.bis(`!!${zeileVon('Liste 24')}`);
  const lage = () => h.wert(`[${nav}.querySelector('.navo').getBoundingClientRect().top - ${nav}.getBoundingClientRect().top, ${nav}.querySelector('.me').getBoundingClientRect().top, ...[...${nav}.querySelectorAll('.navo .li')].map((e) => e.getBoundingClientRect().top)].map(Math.round)`);
  const oben = await lage(); assert.deepEqual([oben[0], oben.length], [0, 4]);
  await h.wert(`${nav}.scrollTop = 99999`); assert.ok(await h.wert(`${nav}.scrollTop`) > 200); assert.deepEqual(await lage(), oben, 'steht');
  // Die letzte Liste an den Kopf ziehen: Das Menü rollt bis ganz nach oben, sie landet vorn
  const o = await h.wert(`__ort(${zeileVon('Liste 24')})`); const kopf = await h.wert(`${nav}.querySelector('.navo').getBoundingClientRect().bottom`);
  await h.p.mouse.move(120, (o.y + o.unten) / 2); await h.p.mouse.down(); await h.p.mouse.move(120, 400, { steps: 5 }); await h.p.mouse.move(120, kopf - 40, { steps: 5 });
  await h.bis(`${nav}.scrollTop === 0`, 'mitgerollt'); await h.p.mouse.up(); await h.bis('!__k()._zieht');
  await h.bis(`JSON.parse(JSON.parse(localStorage.getItem('test-ha')).listen['todo.anna'].find((i) => i.summary === '⚙ Listen').description)[0] === 'Liste 24'`);
  // Ist das Fenster sehr niedrig, rollt alles, damit Platz für die Listen bleibt
  await h.p.setViewportSize({ width: 1200, height: 460 }); await h.bis(`getComputedStyle(${nav}.querySelector('.navo')).position === 'static'`, 'steht nicht mehr'); await h.wert(`${nav}.scrollTop = 300`); assert.ok((await lage())[0] < -200);
});

mit('Geteilte Listen im Menü ziehen: keine fällt aus dem Merker, auch nicht zwischen den eigenen Listen', async (h) => {
  const alle = [{ n: 'Fremd', p: ['person.ben'] }, { n: 'Haus', p: ['person.anna', 'person.ben'] }, { n: 'Garten', p: ['person.anna'], h: 'ab'.repeat(8) }, { n: 'Urlaub', p: ['person.anna'] }];
  await h.p.evaluate((l) => {
    const s = JSON.parse(localStorage.getItem('test-ha')); s.listen['todo.geteilt'] = [{ uid: 'g0', summary: '⚙ Listen', status: 'completed', description: JSON.stringify(l) }];
    s.listen['todo.anna'].push({ uid: 'm0', summary: '⚙ Listen', status: 'completed', description: '["Aufgaben","Projekte"]' }); localStorage.setItem('test-ha', JSON.stringify(s));
  }, alle);
  await h.oeffnen(); await h.live();
  const merker = (e) => `JSON.parse(JSON.parse(localStorage.getItem('test-ha')).listen['${e}'].find((i) => i.summary === '⚙ Listen').description)`;
  const zeileVon = (k) => `[...${R}.querySelectorAll('.nav .blk > .li.sort')].find((x) => x.dataset.key === '${k}')`;
  await h.bis(`!!${zeileVon('g:Urlaub')} && !!${zeileVon('Projekte')}`); await h.tipp(`${R}.querySelector('.menuk')`); await h.p.waitForTimeout(500);
  const c = await h.p.context().newCDPSession(h.p);
  const zieh = async (von, nach) => {
    const mitte = async (k) => { const o = await h.wert(`__ort(${zeileVon(k)})`); return (o.y + o.unten) / 2; };
    const y0 = await mitte(von); const y1 = await mitte(nach) + (await mitte(nach) < y0 ? -12 : 12);
    const finger = (type, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 120, y }] });
    await finger('touchStart', y0); await h.bis('__k()._zieht === true');
    for (let i = 1; i <= 10; i++) await finger('touchMove', y0 + ((y1 - y0) * i) / 10);
    await finger('touchEnd'); await h.bis('!__k()._zieht');
  };
  const namen = `${merker('todo.geteilt')}.map((l) => l && l.n).join()`;
  // Eine eigene Liste ziehen lässt die geteilten, wie sie sind
  await zieh('Aufgaben', 'Projekte'); await h.bis(`${merker('todo.anna')}.join() === 'Projekte,Aufgaben'`); assert.deepEqual(await h.wert(merker('todo.geteilt')), alle);
  // Eine geteilte zwischen die eigenen: Sie bleibt geteilt und steht dort vorn
  await zieh('g:Urlaub', 'Aufgaben'); await h.bis(`${namen} === 'Fremd,Urlaub,Haus,Garten'`, 'nur die Plätze getauscht');
  assert.deepEqual(await h.wert(merker('todo.geteilt')), [alle[0], alle[3], alle[1], alle[2]]);
  await h.bis(`[...${R}.querySelectorAll('.nav .blk > .li.sort')].map((x) => x.dataset.key).join() === 'Projekte,Aufgaben,g:Urlaub,g:Haus,g:Garten'`);
  // Eigene und geteilte stehen in getrennten Flächen; die Knöpfe unten bleiben sichtbar, darunter die Version
  assert.deepEqual(await h.wert(`[...${R}.querySelectorAll('.nav .blk')].map((b) => [b.previousElementSibling.textContent, b.querySelectorAll('.li.sort').length])`), [['Privat', 2], ['Geteilt', 3]]);
  await h.p.setViewportSize({ width: 390, height: 420 }); await h.p.waitForTimeout(300);
  const fuss = await h.wert(`(() => { const n = ${R}.querySelector('.nav'); n.scrollTop = 0; const y = (s) => n.querySelector(s).getBoundingClientRect(); return { rollt: n.scrollHeight > n.clientHeight, liste: y('.fk').bottom, gruppe: y('.fk.ng').bottom, ver: y('.ver'), unten: n.getBoundingClientRect().bottom }; })()`);
  assert.ok(fuss.rollt && fuss.liste === fuss.gruppe && fuss.liste <= fuss.ver.top && fuss.ver.bottom <= fuss.unten, JSON.stringify(fuss));
});

mit('Eigene Liste nachträglich teilen: Person antippen, speichern, die geteilte Liste ist offen', async (h) => {
  const LE = `${R}.querySelector('.le')`; const waehlen = async () => { await druck(h, wz('Teilen'), stufe('Ben'), stufeWeiter); await h.bis(`!${blatt}`); }; const speichern = `[...${LE}.querySelectorAll('.nlk .nlb')].pop()`;
  const oeffnen = async () => { await h.wert("__k()._sicht = 'Aufgaben', __k()._listMenue = 'Aufgaben', __k()._zeichnen()"); await h.bis(LE); };
  await oeffnen();
  assert.equal(await h.wert(`!!${wz('Teilen')}`), false, 'ohne den Dienst (Integration noch nicht neu gestartet) kein „Liste teilen“');
  await h.p.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('test-ha')); const a = s.states['sensor.t'].attributes; a.share = 2; a.persons = ['person.anna', 'person.ben'];
    s.states['person.ben'] = { entity_id: 'person.ben', state: 'home', attributes: { friendly_name: 'Ben' }, last_changed: '', last_updated: '' }; localStorage.setItem('test-ha', JSON.stringify(s));
  });
  await h.oeffnen(); await h.live(); await h.p.waitForTimeout(1200);
  await oeffnen();
  assert.equal(await h.wert(`${speichern}.disabled`), true);
  await waehlen();
  await h.bis(`!${speichern}.disabled && ${wz('Gruppe')}.disabled && ${wz('Teilen')}.textContent.includes('Ben') && ${LE}.querySelector('.nlh').textContent.includes('Ben sieht nach dem Speichern alles')`);
  // Scheitert es, bleibt die Seite offen und lässt sich noch einmal speichern
  await h.wert(`(() => { const i = ${LE}.querySelector('input'); i.value = 'Kaputt'; i.dispatchEvent(new Event('input')); })()`);
  await h.tipp(speichern); await h.bis(`${LE}.inert`); await h.bis(`!${LE}.inert && !${speichern}.disabled && ${speichern}.textContent === 'Speichern'`);
  await h.wert(`(() => { const i = ${LE}.querySelector('input'); i.value = 'Haus'; i.dispatchEvent(new Event('input')); })()`);
  const sichten = await h.mitschreiben('__k()._sicht');
  await h.tipp(speichern);
  await h.bis(`!${LE} && __k()._sicht === 'g:Haus' && ${zeile(`${R}`, '.haupt .wr', 'Reifen wechseln')}`);
  assert.deepEqual([...new Set(await sichten())], ['Aufgaben', 'g:Haus'], 'zwischendurch keine andere Ansicht');
  assert.deepEqual((await h.rufe()).filter(([n]) => n === 'todo_app.share_list').pop()[1], { list: 'Aufgaben', name: 'Haus', persons: ['person.ben'] });
  // Und zurück: Ben abwählen gilt erst mit „Speichern“, dann ist es wieder eine eigene Liste
  await h.wert("__k()._listMenue = 'g:Haus', __k()._zeichnen()"); await h.bis(LE);
  const vorher = (await h.rufe()).length;
  await waehlen();
  await h.bis(`!${speichern}.disabled && ${LE}.querySelector('.nlh').textContent.includes('Ben sieht diese Liste nach dem Speichern nicht mehr')`);
  assert.equal((await h.rufe()).length, vorher, 'noch nichts gespeichert');
  const zurueck = await h.mitschreiben('__k()._sicht');
  await h.tipp(speichern);
  await h.bis(`!${LE} && __k()._sicht === 'Haus' && ${zeile(`${R}`, '.haupt .wr', 'Reifen wechseln')}`);
  assert.deepEqual([...new Set(await zurueck())], ['g:Haus', 'Haus']);
  assert.deepEqual((await h.rufe()).pop(), ['todo_app.unshare_list', { list: 'Haus', name: 'Haus' }]);
});

mit('Aufgaben sortieren: wählen, umdrehen, aufheben; die Wahl bleibt je Liste und zieht beim Umbenennen mit', async (h) => {
  const tag = (n) => new Date(Date.now() + n * 864e5).toISOString();
  await h.p.evaluate(([alt, neu, d1, d2]) => {
    const s = JSON.parse(localStorage.getItem('test-ha')); const l = s.listen['todo.anna'];
    const setze = (uid, o) => { const i = l.find((x) => x.uid === uid); i.description = '⚙ ' + JSON.stringify({ ...JSON.parse(i.description.slice(1)), ...o }); };
    setze('b5', { c: alt, d: d2 }); setze('b9', { c: neu, d: d1 }); localStorage.setItem('test-ha', JSON.stringify(s));
  }, [tag(-41), tag(0), tag(2).slice(0, 10), tag(9).slice(0, 10)]);
  await h.oeffnen(); await h.live(); await h.p.waitForTimeout(1200);
  await h.wert("__k()._zeige('Aufgaben')"); await h.p.waitForTimeout(500);
  const titel = `[...${R}.querySelectorAll('.haupt .wr:not(:has(.ok)) .tt')].map((t) => t.firstChild.textContent)`; const eigen = await h.wert(titel);
  const wahl = `${R}.querySelector('.wahl')`; const punkt = (t) => `[...${wahl}.querySelectorAll('button')].find((b) => b.textContent.includes('${t}'))`;
  const griffe = `${R}.querySelectorAll('.haupt .griff').length`; const marke = `${R}.querySelector('.ordz')`; const knopfS = `${R}.querySelector('.abk .ordk')`;
  assert.ok(await h.wert(griffe) > 20); assert.equal(await h.wert(`!!${marke}`), false);
  await h.tipp(knopfS); await h.bis(wahl); await h.p.waitForTimeout(400);
  assert.equal(await h.wert('__k().belegt()'), true, 'die App-Hülle wechselt die Seite nicht unter der Auswahl weg');
  await h.tipp(punkt('Fälligkeit')); await h.bis(marke);
  assert.deepEqual((await h.wert(titel)).slice(0, 2), ['Eintrag 9', 'Eintrag 5']); assert.equal(await h.wert(griffe), 0, 'keine Griffe');
  assert.deepEqual((await h.wert(titel)).slice(2), eigen.filter((t) => !['Eintrag 9', 'Eintrag 5'].includes(t)), 'der Rest in eigener Reihenfolge');
  await h.tipp(punkt('Späteste zuerst')); await h.bis(`!${wahl}`); assert.deepEqual((await h.wert(titel)).slice(0, 2), ['Eintrag 5', 'Eintrag 9']);
  await h.tipp(`${marke}.querySelector('.oa')`); await h.bis(wahl); await h.p.waitForTimeout(400);
  await h.tipp(punkt('Hinzugefügt')); await h.bis(punkt('Älteste zuerst')); await h.p.waitForTimeout(100);
  await h.tipp(punkt('Älteste zuerst')); await h.bis(`!${wahl}`);
  assert.equal((await h.wert(titel))[0], 'Eintrag 5'); assert.ok(await h.wert(`${zeile(R, '.haupt .t', 'Eintrag 5')}.textContent.includes('seit 41 Tagen')`));
  await h.tipp(`${marke}.querySelector('.oa')`); await h.bis(wahl); await h.p.waitForTimeout(400);
  assert.equal(await h.wert(`${wahl}.querySelectorAll(':focus-visible').length`), 0, 'nach einem Tipp kein Rahmen');
  // Zurück am Handy schließt nur die Auswahl
  await h.wert('history.back()'); await h.bis(`!${wahl}`); assert.equal(await h.wert('__k()._sicht'), 'Aufgaben');
  // Mein Tag lässt sich nicht sortieren, auch nicht mit einer Wahl aus 0.22.0
  await h.wert("__k()._ordSpeichern({ ...__k()._ordAlle(), 'Mein Tag': ['c', 1] })");
  await h.wert("__k()._zeige('Mein Tag')"); await h.p.waitForTimeout(300);
  assert.equal(await h.wert(`!!${marke}`), false); assert.equal(await h.wert(`!!${knopfS}`), false); assert.ok(await h.wert(griffe) > 0, 'Mein Tag lässt sich ziehen');
  await h.wert("__k()._ordSpeichern({ Aufgaben: __k()._ordAlle().Aufgaben })"); await h.p.waitForTimeout(300);
  // Nur diese Liste, und nach dem Neuladen noch da, auch auf einem Gerät ohne Abbild
  await h.wert("localStorage.removeItem('fue-listen-sortierung')"); await h.oeffnen(); await h.live(); await h.p.waitForTimeout(1200);
  await h.wert("__k()._zeige('Aufgaben')"); await h.bis(marke); assert.equal((await h.wert(titel))[0], 'Eintrag 5');
  await h.wert("__k()._listenAendern(['Haus'], { Aufgaben: 'Haus' })"); await h.p.waitForTimeout(800);
  assert.equal(await h.wert('__k()._sicht'), 'Haus'); assert.equal((await h.wert(titel))[0], 'Eintrag 5');
  await h.tipp(`${marke}.querySelector('.ow')`); await h.bis(`!${marke}`);
  assert.deepEqual(await h.wert(titel), eigen, 'die eigene Reihenfolge ist unverändert'); assert.ok(await h.wert(griffe) > 20);
  assert.deepEqual(await h.wert("JSON.parse(localStorage.getItem('test-nutzer'))['fue-listen-sortierung']"), { '': 'Haus' }, 'nur noch die Standardliste, umbenannt');
});

mit('Standardliste: Ziel für Mein Tag bleibt beim Umsortieren und Umbenennen, beim Löschen steht das neue Ziel da', async (h) => {
  const chip = async () => { await h.wert("__k()._zeige('Mein Tag')"); return h.wert('__k()._addZiel()'); };
  const auf = async (l) => { await h.wert(`(() => { const k = __k(); k._zeige('${l}'); k._listMenue = '${l}'; k._leEl = null; k._zeichnen(); })()`); await h.bis(`${R}.querySelector('.le') && ${R}.querySelector('.le')._s === '${l}'`); };
  const schalter = `${R}.querySelector('.le .wz input')`; const ok = `${R}.querySelector('.le .nlk .nlb.an:not(.rot)')`; const rot = `${R}.querySelector('.le .nlb.rot')`; const hin = `${R}.querySelector('.le .nlh').textContent`;
  await h.wert("__k()._listenSpeichern(['Haus / Putzen', 'Aufgaben', 'Arbeit'])"); await h.bis('__k()._listen().length === 3');
  assert.equal(await chip(), 'Aufgaben', 'ohne Wahl „Aufgaben“, auch wenn es nicht oben steht');
  // Einschalten gilt erst mit dem Speichern
  await auf('Arbeit'); await h.tipp(schalter); await h.bis(`!${ok}.disabled`); await h.wert("__k()._listMenue = null; __k()._leEl = null"); assert.equal(await chip(), 'Aufgaben');
  await auf('Arbeit'); assert.equal(await h.wert(`${schalter}.checked`), false); await h.tipp(schalter); await h.bis(`!${ok}.disabled`);
  await h.wert(`(() => { const i = ${R}.querySelector('.le .nlf input'); i.value = 'Büro'; i.dispatchEvent(new Event('input')); })()`); await h.tipp(ok);
  await h.bis("__k()._listen().includes('Büro') && !__k()._listen().includes('Arbeit')"); assert.equal(await chip(), 'Büro', 'umbenannt');
  await h.wert("__k()._listeVerschieben('Büro', 'Haus')"); await h.bis("__k()._listen().includes('Haus / Büro')"); assert.equal(await chip(), 'Haus / Büro', 'in eine Gruppe gezogen');
  await h.wert("localStorage.removeItem('fue-listen-sortierung')"); await h.oeffnen(); await h.live(); await h.bis("__k()._std() === 'Haus / Büro'", 'aus Home Assistant geholt');
  // Die Aufgabe landet wirklich dort
  await h.wert("(() => { const k = __k(); k._zeige('Mein Tag'); k._addInp.value = 'Brief'; k._hinzu(k._addInp); })()");
  await h.bis("__k()._aufgaben().some((x) => x.it.summary === 'Brief' && x.k === 'Haus / Büro')");
  await auf('Haus / Büro'); assert.equal(await h.wert(`${schalter}.checked && ${schalter}.disabled`), true); await h.tipp(rot); await h.bis(`${rot}.classList.contains('an')`);
  assert.equal(await h.wert(hin), 'Das ist deine Standardliste. Neue Aufgaben ohne Liste kommen danach automatisch in „Ohne Liste“. Löscht „Büro“ mit 1 offenen Aufgabe. Das lässt sich nicht rückgängig machen.');
  await h.tipp(rot); await h.bis("!__k()._listen().includes('Haus / Büro')"); assert.equal(await chip(), 'Ohne Liste', 'nicht still die nächste'); assert.equal(await h.wert("__k()._listen().includes('Ohne Liste')"), false, 'erst mit der ersten Aufgabe');
  await auf('Aufgaben'); await h.tipp(schalter); await h.bis(`!${ok}.disabled`); await h.tipp(ok); await h.bis("__k()._std() === 'Aufgaben'");
  // Ohne Liste (Alexa, Automation): steht in der Standardliste und bleibt dort, wenn sie wechselt
  const lOhne = "(() => { const i = __k()._items.find((x) => x.summary === 'Von Alexa'); return __k()._meta(i).l; })()"; const kOhne = "(__k()._aufgaben().find((x) => x.it.summary === 'Von Alexa') || {}).k";
  await h.wert("__k()._listenSpeichern(['Haus / Putzen', 'Aufgaben', 'Arbeit'])"); await h.wert("__k()._svc('todo', 'add_item', { entity_id: __k()._ent, item: 'Von Alexa' })");
  await h.bis(`${kOhne} === 'Aufgaben'`); assert.equal(await h.wert(lOhne), '');
  await auf('Arbeit'); await h.tipp(schalter); await h.bis(`!${ok}.disabled`); await h.tipp(ok); await h.bis("__k()._std() === 'Arbeit'"); await h.bis(`${lOhne} === 'Aufgaben'`); assert.equal(await h.wert(kOhne), 'Aufgaben');
  await h.wert("__k()._aufgaben().filter((x) => x.k !== 'Aufgaben').forEach((x) => __k()._svc('todo', 'remove_item', { entity_id: x.e, item: x.it.uid }))");
  // Alles gelöscht: „Ohne Liste“ entsteht mit der ersten Aufgabe, unter allen anderen, und verschwindet mit der letzten
  for (const l of ['Aufgaben', 'Arbeit', 'Haus / Putzen']) if (await h.wert(`__k()._listen().includes('${l}')`)) { await auf(l); await h.tipp(rot); await h.bis(`${rot}.classList.contains('an')`); await h.tipp(rot); await h.bis(`!__k()._listen().includes('${l}')`); }
  await h.bis('__k()._aufgaben().length === 0'); assert.deepEqual(await h.wert('__k()._listen()'), []); assert.equal(await chip(), 'Ohne Liste');
  await h.wert("__k()._svc('todo', 'add_item', { entity_id: __k()._ent, item: 'Von Google' })"); await h.bis("__k()._listen().join() === 'Ohne Liste'");
  await h.wert("__k()._listenSpeichern([...__k()._listenRoh(), 'Neu'])"); await h.bis("__k()._listen().join() === 'Neu,Ohne Liste'");
  await h.wert("(() => { const k = __k(); k._zeige('Mein Tag'); k._addInp.value = 'Brief'; k._hinzu(k._addInp); })()"); await h.bis("__k()._aufgaben().filter((x) => x.k === 'Ohne Liste').length === 2");
  assert.deepEqual(JSON.parse((await h.liste('todo.anna')).find((i) => i.summary === '⚙ Listen').description), ['Haus / ', 'Neu'], 'steht nicht im Merker');
  // Umbenannt ist sie eine gewöhnliche Liste und bleibt die Standardliste
  await auf('Ohne Liste'); await h.wert(`(() => { const i = ${R}.querySelector('.le .nlf input'); i.value = 'Kram'; i.dispatchEvent(new Event('input')); })()`); await h.tipp(ok);
  await h.bis("__k()._listen().join() === 'Neu,Kram' && __k()._std() === 'Kram'");
});

mit('Blätter lassen sich nach unten wegziehen: Sortieren, Auswahlfelder, Verschieben, Aufgabe an der Titelzeile', async (h) => {
  const wahl = `${R}.querySelector('.wahl')`; const det = `${R}.querySelector('.haupt > .det')`; const lage = (el) => `new DOMMatrix(getComputedStyle(${el}).transform).f`;
  const auf = async (knopfDavon) => { await h.tipp(knopfDavon); await h.bis(wahl); await h.p.waitForTimeout(450); };
  await h.wert("__k()._zeige('Aufgaben')"); await h.p.waitForTimeout(500);
  // Das Aktualisieren der Seite darunter darf dabei nie anspringen
  const kreis = (w) => `${w}.querySelectorAll('ha-icon[icon="mdi:refresh"]').length`;
  const sortieren = `${R}.querySelector('.abk .ordk')`; const eintrag = `${wahl}.querySelectorAll('.wo')[1]`;
  await auf(sortieren);
  // Kurz gezogen und gehalten: federt zurück, nichts gewählt. Quer: nichts
  const weg = await h.mitschreiben(lage(wahl)); await h.ziehen(eintrag, 70, { halt: 400 }); await h.p.waitForTimeout(500);
  assert.ok(Math.max(...await weg()) > 40, 'das Blatt folgt dem Finger'); assert.equal(await h.wert(lage(wahl)), 0);
  await h.ziehen(eintrag, 10, { dx: 150 }); await h.p.waitForTimeout(400); assert.equal(await h.wert(lage(wahl)), 0);
  const deckkraft = await h.mitschreiben(`+getComputedStyle(${R}.querySelector('.wahl-s')).opacity`);
  await h.ziehen(eintrag, 220); await h.bis(`!${wahl} && !${R}.querySelector('.wahl-s')`, 'Sortieren ist weg');
  assert.ok(Math.min(...(await deckkraft()).filter((x) => x !== null)) < 0.3, 'der Schleier blendet mit aus'); assert.equal(await h.wert('__k()._ord()'), null, 'nichts gewählt');
  await auf(sortieren); await h.tipp(`${wahl}.querySelectorAll('.wo')[0]`); await h.bis(`!${wahl}`); // Tippen wählt weiterhin

  // Aufgabe: Auswahlfelder
  await h.tipp(zeile(R, '.haupt .t', 'Eintrag 0')); await h.bis(det); await h.p.waitForTimeout(600);
  for (const [i, el] of [["querySelectorAll('.wahlk')[0]", '.wo'], ["querySelectorAll('.wahlk')[1]", '.wdt'], ["querySelector('.tk.prio')", '.wo']]) {
    await auf(`${det}.${i}`); await h.ziehen(`${wahl}.querySelector('${el}')`, 200); await h.bis(`!${wahl}`, `Auswahl ${i} ist weg`);
    assert.ok(await h.wert(`!!${det}`), 'die Aufgabe bleibt offen');
  }
  // Lange Liste: gerollt rollt sie erst zurück, oben zieht sie das Blatt
  await h.wert(`(() => { const s = ${det}.querySelector('select'); for (let i = 0; i < 30; i++) s.add(new Option('Liste ' + i, 'x' + i)); })()`);
  await auf(`${det}.querySelectorAll('.wahlk')[0]`); await h.wert(`${wahl}.scrollTop = 150`); await h.p.waitForTimeout(100);
  await h.ziehen(wahl, 300, { halt: 100 }); await h.p.waitForTimeout(700); assert.ok(await h.wert(`!!${wahl}`)); assert.equal(await h.wert(`${wahl}.scrollTop`), 0);
  await h.ziehen(wahl, -200, { halt: 100 }); await h.p.waitForTimeout(700); assert.ok(await h.wert(`${wahl}.scrollTop`) > 80, 'rollt wie bisher');
  await h.wert(`${wahl}.scrollTop = 0`); await h.p.waitForTimeout(100); await h.ziehen(wahl, 300); await h.bis(`!${wahl}`);

  // Titelzeile: Tippen bearbeitet, beim Tippen kein Ziehen, sonst zieht sie; darunter rollt das Blatt
  const titel = `${det}.querySelector('.titel')`; const tippt = `${R}.activeElement === ${titel}`;
  await h.tipp(titel); await h.bis(tippt); await h.ziehen(titel, 200); await h.p.waitForTimeout(500); assert.ok(await h.wert(`!!${det}`)); assert.equal(await h.wert(lage(det)), 0);
  await h.wert(`${titel}.blur()`); await h.p.waitForTimeout(400);
  await h.ziehen(`${det}.querySelector('.tgl')`, 200); await h.p.waitForTimeout(500); assert.ok(await h.wert(`!!${det}`));
  await h.ziehen(titel, 60, { halt: 400 }); await h.p.waitForTimeout(500); assert.equal(await h.wert(lage(det)), 0); assert.equal(await h.wert(tippt), false);
  await h.ziehen(titel, 220); await h.bis(`!${det}`, 'die Aufgabe ist zu');
  await h.tipp(zeile(R, '.haupt .t', 'Eintrag 0')); await h.bis(det); await h.p.waitForTimeout(600);
  await h.ziehen(`${det}.querySelector('.dhandle')`, 220); await h.bis(`!${det}`, 'am Streifen wie bisher');

  // Verschieben bei mehreren, Aufgaben und Einkauf
  await h.p.waitForTimeout(400); await h.wert("__k()._awStart(['b1', 'b2'])");
  await h.tipp(`${R}.querySelector('.awl .ziel')`); await h.bis(`${R}.querySelector('.awm')`); await h.p.waitForTimeout(450);
  await h.ziehen(`${R}.querySelector('.awm button')`, 200); await h.bis(`!${R}.querySelector('.awm') && !${R}.querySelector('.aws')`);
  assert.ok(await h.wert(`!!${R}.querySelector('.awl')`), 'die Auswahl bleibt'); await h.wert('__k()._awEnde()'); await h.p.waitForTimeout(500);
  assert.equal(await h.wert(kreis(R)), 0, 'kein Aktualisieren unter dem Blatt');
  await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length === 3"); await h.p.waitForTimeout(500);
  await h.wert("__ek().host._awStart(['e1'])"); await h.tipp("__ek().querySelector('.awl .ziel')"); await h.bis("__ek().querySelector('.awm')"); await h.p.waitForTimeout(450);
  if (process.env.BILD) await h.p.screenshot({ path: process.env.BILD });
  await h.ziehen("__ek().querySelector('.awm')", 200); await h.bis("!__ek().querySelector('.awm')");
  assert.equal(await h.wert(kreis('__ek()')), 0);
});

mit('Anderer Haushalt: einladen, Einladung aus der Adresse annehmen, Stand und Beenden', async (h) => {
  const HH = `${R}.querySelector('.hh')`; const LE = `${R}.querySelector('.le')`; const knopf = (wo, t) => `[...${wo}.querySelectorAll('.nlb, .teiz')].find((b) => (b.querySelector('.tt span') || b).textContent === '${t}')`;
  const rufe = async (n) => (await h.rufe()).filter(([x]) => x === `todo_app.${n}`).map(([, d]) => d);
  const setzen = (f, x) => h.p.evaluate(([g, y]) => { const s = JSON.parse(localStorage.getItem('test-ha')); new Function('s', 'x', g)(s, y); localStorage.setItem('test-ha', JSON.stringify(s)); }, [f, x]);
  const antworten = (x) => h.p.evaluate((y) => localStorage.setItem('test-antworten', JSON.stringify(y)), x);
  const link = `https://dienst.example/e#${'A'.repeat(43)}`; const see = { id: 'box1', name: 'Haus am See', people: ['Peter'], on: true, seen: 1766480000, state: 'on', waiting: 0, lists: {}, asked: [], offers: [] };
  await setzen("Object.assign(s.states['sensor.t'].attributes, { share: 2, persons: ['person.anna'], households: [], invites: [] })");
  await antworten({ invite_household: { link, by: 'Anna' }, open_invitation: { household: 'box1', name: 'Haus am See', offers: [{ id: 'ab'.repeat(8), name: 'Garten', count: 4, by: 'Peter' }] }, answer_offer: { fehler: 'list_exists' } });
  await h.oeffnen(); await h.live(); await h.p.waitForTimeout(1200);
  // Einladen: Der Text mit dem Link geht an das Teilen-Menü des Handys
  await h.wert("(() => { const k = __k(); const w = k.ownerDocument.defaultView; w.navigator.share = (x) => { window.__geteilt = x; return Promise.resolve(); }; k._sicht = 'Aufgaben'; k._listMenue = 'Aufgaben'; k._zeichnen(); })()"); await h.bis(LE);
  await druck(h, wz('Teilen'), stufe('Haushalt einladen')); await h.bis(`!${blatt} && ${knopf(HH, 'Einladung senden')}`);
  assert.deepEqual(await rufe('invite_household'), [], 'ohne Tippen entsteht keine Einladung');
  await h.tipp(knopf(HH, 'Einladung senden')); await h.bis('window.__geteilt');
  assert.match(await h.wert('window.__geteilt.text'), /^Anna teilt die Liste „Aufgaben“ mit dir\.[^]*\nhttps:\/\/dienst\.example\/e#A{43}&v=Anna&n=Aufgaben$/);
  await h.bis(`${HH}.textContent.includes('Du bekommst eine Nachricht')`);
  await h.tipp(knopf(HH, 'Einladung senden')); await h.p.waitForTimeout(200);
  assert.deepEqual(await rufe('invite_household'), [{ list: 'Aufgaben', shared: false }], 'noch einmal gesendet: derselbe Link');
  // „Einladung annehmen“ steht in den Einstellungen, nicht in der Listenleiste oder im Menü am Profilbild
  await h.wert('(() => { const k = __k(); k._grpDlg = null; k._einstOffen = true; k._zeichnen(); k._menue.auf(); })()'); await h.p.waitForTimeout(500);
  assert.equal(await h.wert(`[...${R}.querySelectorAll('.nav .li, .einst .en')].some((x) => x.textContent.includes('Einladung annehmen'))`), false);
  await h.tipp(`[...${R}.querySelectorAll('.einst .en')].find((x) => x.textContent === 'Einstellungen')`); const zeile = `[...${R}.querySelectorAll('.gz .teiz')].find((x) => x.textContent.includes('Einladung annehmen'))`; await h.bis(zeile); await h.p.waitForTimeout(500);
  await h.tipp(zeile); await h.bis(`${HH}.textContent.includes('Einladung annehmen')`);
  // Annehmen: aus der Seite hinter dem Link. Den Namen gibt es schon, also unter einem anderen
  const seite = new URL('/todo-app', h.p.url()).href; const karte = "document.querySelector('home-assistant').shadowRoot.querySelector('todo-app-panel').shadowRoot.querySelector('todo-app-listen')";
  const H2 = `${karte}.shadowRoot.querySelector('.hh')`;
  await h.p.goto(`${seite}?einladung=${'A'.repeat(43)}`); await h.bis(`${H2} && ${H2}.textContent.includes('Peter teilt „Garten“ mit dir')`);
  assert.equal(await h.wert('location.search'), '');
  await h.wert(`${knopf(H2, 'Annehmen')}.click()`); await h.bis(`${H2}.textContent.includes('gibt es hier schon') && !${H2}.querySelector('.nlf').hidden`);
  await antworten({ answer_offer: { list: 'Garten Peter' } });
  await setzen("s.states['sensor.t'].attributes.households = [x]; s.listen['todo.geteilt'] = [{ uid: 'gl', summary: '⚙ Listen', status: 'completed', description: JSON.stringify([{ n: 'Garten Peter', p: ['person.anna'], h: 'abababababababab' }]) }, { uid: 'g1', summary: 'Hecke', status: 'needs_action', description: '⚙ {\"l\":\"Garten Peter\"}' }]", { ...see, people: ['Ines', 'Peter', 'Zoe'], who: { abababababababab: ['Peter'] }, lists: { abababababababab: 'Garten Peter' }, offers: [{ id: 'cd'.repeat(8), name: 'Fest', count: 1, by: 'Peter' }] });
  await h.wert(`${knopf(H2, 'Annehmen')}.click()`); await h.bis(`${H2} && ${H2}.textContent.includes('„Garten Peter“ ist da')`);
  await h.wert(`${knopf(H2, 'Liste öffnen')}.click()`); await h.bis(`!${H2} && ${karte}._sicht === 'g:Garten Peter'`);
  assert.deepEqual((await rufe('answer_offer')).pop(), { household: 'box1', offer: 'ab'.repeat(8), accept: true, persons: [], name: 'Garten Peter' });
  // Push zu einer weiteren Liste, danach Stand und Beenden
  await h.p.goto(`${seite}?einladung=${'cd'.repeat(8)}`); await h.bis(`${H2} && ${H2}.textContent.includes('Peter teilt „Fest“ mit dir') && ${H2}.textContent.includes('1 Aufgabe')`);
  await h.bis(`${karte}._gItems.length > 1`);
  await h.wert(`(() => { const k = ${karte}; k._grpDlg = null; k._sicht = 'g:Garten Peter'; k._listMenue = 'g:Garten Peter'; k._zeichnen(); })()`);
  const L2 = `${karte}.shadowRoot.querySelector('.le')`; await h.bis(`${L2} && ${wz('Teilen', `${karte}.shadowRoot`)}.textContent.includes('Peter (Haus am See)')`);
  const speichern = `[...${L2}.querySelectorAll('.nlk .nlb')].pop()`;
  // Genannt wird, wer die Liste dort hat, nicht der Haushalt oder irgendjemand daraus
  const T2 = wz('Teilen', `${karte}.shadowRoot`); const see2 = stufe('Haus am See', `${karte}.shadowRoot`); assert.equal(await h.wert(`${T2}.querySelector('.av').textContent`), 'P');
  assert.equal(await h.wert(`${karte}._hhLeute(${karte}._gAlle()[0]).join()`), 'person.anna,h.Peter');
  assert.equal(await h.wert(`${speichern}.disabled`), true, 'nur mit dem Haushalt geteilt ist keine eigene Liste');
  await druck(h, T2); await h.bis(`${see2} && ${see2}.textContent.includes('Peter · Verbunden')`); await druck(h, see2, `${karte}.shadowRoot.querySelector('.stu .stf .nlb')`); await h.bis(`!${speichern}.disabled && ${L2}.querySelector('.nlh').textContent.includes('Das Teilen mit Peter endet')`);
  await h.wert(`${speichern}.click()`); await h.bis(`!${L2}`);
  assert.deepEqual((await h.rufe()).pop(), ['todo_app.unshare_list', { list: 'Garten Peter', name: 'Garten Peter' }]);
});

mit('Einrichten in der App: wer mitmacht, Einstellungen, jemand geht, später dazukommen', async (h) => {
  const karte = "document.querySelector('home-assistant').shadowRoot.querySelector('todo-app-panel').shadowRoot.querySelector('todo-app-listen')"; const G = `${karte}.shadowRoot.querySelector('.gz')`;
  const kn = (t) => `[...${G}.querySelectorAll('.nlb, .teiz')].find((b) => (b.querySelector('.tt span') || b).textContent === '${t}')`; const an = (n) => `${kn(n)}.querySelector('input').checked`;
  const titel = (t) => h.bis(`${G}.querySelector('h1').textContent === '${t}'`); const klick = (x) => h.wert(`${x}.click()`); const wahl = (n) => klick(`${kn(n)}.querySelector('input')`);
  const rufe = async (n) => (await h.rufe()).filter(([x]) => x === n).map(([, d]) => d);
  const setzen = (f) => h.p.evaluate((g) => { const s = JSON.parse(localStorage.getItem('test-ha')); const P = (n, u) => { s.states[`person.${n.toLowerCase()}`] = { entity_id: `person.${n.toLowerCase()}`, state: 'home', attributes: { friendly_name: n, ...(u ? { user_id: u } : {}) }, last_changed: '', last_updated: '' }; }; new Function('s', 'a', 'P', g)(s, s.states['sensor.t'].attributes, P); localStorage.setItem('test-ha', JSON.stringify(s)); }, f);
  const seite = new URL('/todo-app', h.p.url()).href;
  // Frisch installiert: Die App fragt, wer mitmacht. Vorausgewählt sind man selbst und alle mit Handy
  await setzen("P('Ben', 'u2'); P('Carla'); s.einr = { push: { 'person.ben': 1 }, tasks: { 'person.ben': 14 } }; a.persons = []; a.lists.persons = {}; a.setup = 'open'; a.share = 2; a.households = []; a.invites = []");
  await h.p.goto(seite); await titel('Nutzer auswählen');
  assert.deepEqual(await h.wert(`[${an('Anna (du)')}, ${an('Ben')}, ${an('Carla')}]`), [true, true, false]);
  await klick(kn('Los geht’s')); await h.bis(`!${G} && ${karte}._sicht === 'Mein Tag' && ${karte}.shadowRoot.querySelector('.magst')`, 'danach steht „Weitere Einrichtung“ in Mein Tag');
  assert.deepEqual(await rufe('todo_app/setup_save'), [{ persons: ['person.anna', 'person.ben'] }]);
  await klick(`${karte}.shadowRoot.querySelector('.magst .teik button')`); await h.bis(`!${karte}.shadowRoot.querySelector('.magst')`);
  // Einstellungen: jemanden mit Aufgaben ausschalten fragt erst, was damit passiert
  await h.wert(`${karte}._einAuf({ art: 'ei-start', von: 'zu' })`); await titel('Einstellungen'); await h.bis(kn('Ben'));
  await wahl('Ben'); await titel('Ben entfernen'); await wahl('Als CSV exportieren'); await klick(kn('Exportieren und entfernen')); await titel('Einstellungen');
  assert.deepEqual(await rufe('auth/sign_path'), ['/api/todo_app/export/person.ben']); assert.deepEqual(await rufe('todo_app/set_person'), [{ person: 'person.ben', on: false, delete: false }]);
  await h.bis(`${G}.textContent.includes('Gespeicherte Aufgaben') && !${an('Ben')}`);
  // Löschen erst beim zweiten Tippen
  await klick(`[...${G}.querySelectorAll('.teiz')].filter((b) => b.textContent.includes('Ben')).pop()`); await titel('Aufgaben von Ben'); await wahl('Alle löschen'); await klick(kn('14 Aufgaben löschen'));
  assert.equal((await rufe('todo_app/set_person')).length, 1); await klick(kn('Wirklich endgültig löschen?')); await titel('Einstellungen');
  assert.deepEqual((await rufe('todo_app/set_person'))[1], { person: 'person.ben', on: false, delete: true }); await h.bis(`${kn('Ben')} && !${G}.textContent.includes('Gespeicherte Aufgaben')`);
  // Die letzte Person bleibt
  await wahl('Anna (du)'); await h.bis(`${G}.textContent.includes('Mindestens eine Person muss mitmachen.') && ${an('Anna (du)')}`);
  // Ben öffnet TodoBear: erst nur den Einkauf (bleibt gemerkt), dann doch mitmachen
  await setzen("s.user = { id: 'u2', name: 'Ben', is_admin: false }"); await h.p.goto(seite); await titel('Hallo Ben!'); await klick(kn('Nur die Einkaufsliste zeigen'));
  const zeile = `${karte}.shadowRoot.querySelector('.gzr button')`; await h.bis(`!${G} && ${zeile}`); await h.p.goto(seite); await h.bis(zeile); assert.equal(await h.wert(`!!${G}`), false);
  await klick(zeile); await titel('Hallo Ben!'); await klick(kn('Mitmachen')); await h.bis(`!${G} && ${karte}._person() === 'person.ben' && ${karte}._sicht === 'Mein Tag'`); assert.deepEqual(await rufe('todo_app/join'), [{}]);
  // Nutzerverwaltung, Benachrichtigungen und Sprachassistenten sieht nur, wer Home Assistant verwaltet
  await h.wert(`${karte}._einAuf({ art: 'ei-start', von: 'zu' })`); await titel('Einstellungen'); await h.bis(`${karte}._einDaten && ${karte}._einDaten.admin === false`); await h.p.waitForTimeout(100);
  assert.equal(await h.wert(`/Nutzerverwaltung|Benachrichtigungen|Sprachassistenten|Administrator/.test(${G}.textContent)`), false); assert.equal(await h.wert(`${G}.textContent.includes('Bären-Animationen')`), true);
  // Anmeldung ohne Person: nur wer Home Assistant verwaltet, darf sich eine vorhandene nehmen
  await setzen("s.user = { id: 'u3', name: 'Carla', is_admin: true }"); await h.p.goto(seite); await titel('Wer bist du?'); await klick(`${kn('Carla')}.querySelector('button')`);
  await h.bis(`!${G} && ${karte}._person() === 'person.carla'`); assert.deepEqual((await rufe('todo_app/join')).pop(), { person: 'person.carla' });
});

mit('Person hinzufügen: am Handy in die App von Home Assistant, daneben der Browser, am PC wie bisher', async (h) => {
  const G = `${R}.querySelector('.gz')`; const links = () => h.wert(`[...${G}.querySelectorAll('.gzu a')].map((a) => [a.textContent, a.getAttribute('href'), a.target])`);
  const geraet = (ua) => h.wert(`(() => { for (const n of [navigator, __k().ownerDocument.defaultView.navigator]) { Object.defineProperty(n, 'userAgent', { value: '${ua}', configurable: true }); Object.defineProperty(n, 'maxTouchPoints', { value: 0, configurable: true }); } })()`);
  const auf = async (name) => { await h.wert(`(() => { const k = __k(); k._hass = { ...k._hass, config: { ...k._hass.config, location_name: ${JSON.stringify(name)} } }; k._einAuf({ art: 'ei-start', von: 'zu' }); k._einAuf({ art: 'ei-fehlt' }); })()`); await h.bis(`${G}.querySelector('h1').textContent === 'Person hinzufügen' && ${G}.querySelector('.gzu a')`); };
  await geraet('Mozilla/5.0 (Linux; Android 17; Pixel 11) Chrome/150'); await auf('Haus Süd & Co');
  const browser = ['Im Browser öffnen', '/config/person', '_blank'];
  assert.deepEqual(await links(), [['Personen öffnen', 'homeassistant://navigate/config/person?server=Haus%20S%C3%BCd%20%26%20Co', '_top'], browser]);
  // Ohne die App von Home Assistant passiert beim Antippen nichts: TodoBear bleibt stehen, kein leeres Fenster
  await h.p.waitForTimeout(500); if (process.env.BILD) await h.p.screenshot({ path: process.env.BILD }); await h.tipp(`${G}.querySelector('.gzu a')`); await h.p.waitForTimeout(800);
  assert.equal(await h.wert(`${G}.querySelector('h1').textContent`), 'Person hinzufügen'); assert.equal(h.p.context().pages().length, 1);
  await auf(''); assert.deepEqual((await links())[0][1], 'homeassistant://navigate/config/person');
  await geraet('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/150'); await auf('Zuhause'); assert.deepEqual(await links(), [['Personen öffnen', '/config/person', '_blank']]);
});

mit('Profilfarbe: acht zur Wahl, vergebene zeigen den Buchstaben, gilt sofort in der Leiste', async (h) => {
  const karte = "document.querySelector('home-assistant').shadowRoot.querySelector('todo-app-panel').shadowRoot.querySelector('todo-app-listen')"; const G = `${karte}.shadowRoot.querySelector('.gz')`;
  const setzen = (f) => h.p.evaluate((g) => { const s = JSON.parse(localStorage.getItem('test-ha')); new Function('s', 'a', g)(s, s.states['sensor.t'].attributes); localStorage.setItem('test-ha', JSON.stringify(s)); }, f);
  const seite = new URL('/todo-app', h.p.url()).href; const auf = async () => { await h.p.goto(seite); await h.bis(`${karte} && ${karte}._person()`); await h.wert(`${karte}._einAuf({ art: 'ei-start', von: 'zu' })`); await h.bis(`${G} && ${G}.textContent.includes('Bären-Animationen')`); };
  // Die Integration kennt den Befehl noch nicht (vor dem Neustart): kein Profil
  await auf(); assert.equal(await h.wert(`!!${G}.querySelector('.profil')`), false);
  await setzen("s.states['person.ben'] = { entity_id: 'person.ben', state: 'home', attributes: { friendly_name: 'Ben' }, last_changed: '', last_updated: '' }; a.persons = ['person.anna', 'person.ben']; a.colors = { 'person.anna': 'pink', 'person.ben': 'green' }");
  await auf(); const stand = `[...${G}.querySelectorAll('.pfk')].map((b) => b.getAttribute('aria-checked') === 'true' ? '✓' : b.textContent || '-').join('')`;
  assert.equal(await h.wert(stand), '---B---✓');
  await h.wert(`${G}.querySelectorAll('.pfk')[5].click()`); await h.bis(`${stand} === '---B-✓--'`);
  assert.deepEqual((await h.rufe()).filter(([n]) => n === 'todo_app/set_color').map(([, d]) => d), [{ color: 'blue' }]);
  await h.bis(`${karte}.shadowRoot.querySelector('.me .av').style.background === ${G}.querySelectorAll('.pfk')[5].style.background`);
  await h.p.waitForTimeout(400); assert.equal(await h.wert(stand), '---B-✓--');
});

mit('Alexa mit Code: anzeigen, kopieren, abbrechen, abgelaufen, nach dem Wiederkommen fertig, neu anmelden', async (h) => {
  const seite = new URL('/todo-app', h.p.url()).href; const karte = "document.querySelector('home-assistant').shadowRoot.querySelector('todo-app-panel').shadowRoot.querySelector('todo-app-listen')";
  const G = `${karte}.shadowRoot.querySelector('.gz')`; const knopfT = (t) => `[...${G}.querySelectorAll('.nlb')].find((b) => b.textContent === '${t}' && !b.hidden)`; const klick = (t) => h.wert(`${knopfT(t)}.click()`); const titel = (t) => h.bis(`${G}.querySelector('h1').textContent === '${t}'`);
  const alexa = (x) => h.p.evaluate((v) => { const s = JSON.parse(localStorage.getItem('test-ha')); const leer = { set_up: false, lists: [] }; s.einr = { voice: { alexa_devices: v, google_tasks: leer, shopping_list: leer } }; localStorage.setItem('test-ha', JSON.stringify(s)); }, x);
  const listen = (on) => ['shop', 'todo', 'camping'].map((k) => ({ id: `todo.alexa_${k}`, name: k, kind: k === 'shop' ? 'inbox_shopping_lists' : 'inbox_tasks_lists', main: k !== 'camping', on: on && k !== 'camping' }));
  const neu = { set_up: false, lists: [], possible: true, renew: null, code: null }; const da = { ...neu, set_up: true, lists: listen(false) };
  const auf = async (k) => { await h.p.goto(seite); await h.bis(`${karte} && ${karte}._person()`); await h.wert(`${karte}._einAuf({ art: 'ei-start', von: 'zu' })`); await h.bis(knopfT(k)); await klick(k); };
  const codes = async () => (await h.rufe()).filter(([n]) => n === 'todo_app/alexa_code').map(([, d]) => d);
  await alexa(neu); await auf('Einrichten'); await h.bis(knopfT('Verbinden')); await h.p.waitForTimeout(300);
  await klick('Verbinden'); await h.bis(`${G}.textContent.includes('Bitte zuerst die E-Mail eintragen.')`); assert.deepEqual(await codes(), []);
  await h.wert(`${G}.querySelector('input[name=username]').value = 'anna@example.com'`); await klick('Verbinden'); await titel('Mit Code anmelden');
  assert.equal(await h.wert(`${G}.querySelector('.acode').textContent`), 'ABCDE'); assert.equal(await h.wert(`${knopfT('Amazon öffnen')}.href`), 'https://www.amazon.de/code'); assert.equal(await h.wert(`${G}.querySelectorAll('input[type=password]').length`), 0);
  await h.wert(`${karte}._hhKopieren = async (t) => { window.kopiert = t; }`); await h.wert(`${G}.querySelector('.akop').click()`); await h.bis(`${G}.querySelector('.akop').textContent === 'Kopiert'`); assert.equal(await h.wert('window.kopiert'), 'ABCDE');
  await klick('Abbrechen'); await h.bis(knopfT('Verbinden')); for (let i = 0; i < 50 && (await codes()).length < 2; i++) await h.p.waitForTimeout(50); assert.deepEqual(await codes(), [{ account: 'anna@example.com' }, {}]);
  await klick('Verbinden'); await titel('Mit Code anmelden'); await alexa({ ...neu, code: { state: 'expired' } }); await h.bis(`${G}.textContent.includes('Der Code wurde nicht rechtzeitig bestätigt.')`);
  // Die App war zwischendurch zu, während man bei Amazon war: der Code steht wieder da, danach kommen die Listen
  await klick('Verbinden'); await titel('Mit Code anmelden'); await auf('Einrichten'); await h.bis(`${G}.querySelector('.acode')`);
  await alexa(da); await titel('Alexa ist verbunden'); const gespeichert = async () => (await h.rufe()).filter(([n]) => n === 'todo_app/setup_save').map(([, d]) => d);
  assert.deepEqual(await h.wert(`[...${G}.querySelectorAll('.teiz input')].map((i) => i.checked)`), [true, true, false]); assert.deepEqual(await gespeichert(), [], 'geleert wird erst nach dem Knopf');
  await klick('Listen einschalten'); await h.bis(`${G}.textContent.includes('Fertig. TodoBear holt')`); assert.deepEqual(await gespeichert(), [{ inbox_shopping_lists: ['todo.alexa_shop'], inbox_tasks_lists: ['todo.alexa_todo'] }]);
  // Abgelaufene Anmeldung: derselbe Weg, die Listen bleiben an
  await alexa({ ...da, lists: listen(true), renew: { account: 'anna@example.com' } }); await auf('Neu anmelden'); await titel('Bei Alexa neu anmelden'); await klick('Neu anmelden'); await h.bis(`${G}.querySelector('.acode')`);
  assert.deepEqual((await codes()).at(-1), { account: 'anna@example.com' }); await alexa({ ...da, lists: listen(true) }); await h.bis(`${G}.textContent.includes('Alexa ist wieder verbunden.')`);
  await alexa({ ...da, lists: listen(true), renew: { account: 'anna@example.com' } }); await auf('Neu anmelden'); await klick('Neu anmelden'); await titel('Mit Code anmelden'); await alexa({ ...da, lists: listen(true), renew: { account: 'anna@example.com' }, code: { state: 'other_account' } }); await h.bis(`${G}.textContent.includes('mit einem anderen Konto angemeldet')`);
  // Vor dem Neustart nach dem Update kennt die Integration das noch nicht
  await alexa({ set_up: false, lists: [], possible: true, renew: null }); await auf('Einrichten'); await h.bis(`${G}.textContent.includes('Bitte starte Home Assistant einmal neu.')`); assert.equal(await h.wert(`${G}.querySelectorAll('form').length`), 0);
});

mit('Haushalt trennen: Einstellungen, zweites Tippen, danach ist er weg', async (h) => {
  const seite = new URL('/todo-app', h.p.url()).href; const karte = "document.querySelector('home-assistant').shadowRoot.querySelector('todo-app-panel').shadowRoot.querySelector('todo-app-listen')";
  const G = `${karte}.shadowRoot.querySelector('.gz')`; const zeile = (t) => `[...${G}.querySelectorAll('.nlb, .teiz')].find((b) => (b.querySelector('.tt span') || b).textContent === '${t}')`;
  const titel = (t) => h.bis(`${G} && ${G}.querySelector('h1').textContent === '${t}'`); const klick = (t) => h.wert(`${zeile(t)}.click()`);
  const setzen = (x) => h.p.evaluate((y) => {
    const s = JSON.parse(localStorage.getItem('test-ha')); Object.assign(s.states['sensor.t'].attributes, { share: 2, persons: ['person.anna'], invites: [], household_shop: 1, households: y });
    s.listen['todo.geteilt'] = [{ uid: 'gl', summary: '⚙ Listen', status: 'completed', description: JSON.stringify([{ n: 'Garten', p: ['person.anna'], h: 'abababababababab' }]) }]; localStorage.setItem('test-ha', JSON.stringify(s));
  }, x);
  const see = { id: 'box1', name: 'Haus am See', people: ['Peter', 'Monika'], on: true, seen: 1766480000, since: 1766480000, state: 'on', waiting: 0, who: { abababababababab: ['Peter'] }, lists: { abababababababab: 'Garten', cdcdcdcdcdcdcdcd: 'Geheim' }, asked: [], offers: [], can_shop: true, shop: { id: 'ef'.repeat(8), on: true, who: ['Peter'] } };
  await setzen([see, { ...see, id: 'box2', name: 'Oma', people: ['Oma'], state: 'lost', on: false, lists: {}, who: {}, shop: undefined }]);
  await h.p.goto(seite); await h.bis(`${karte} && ${karte}._geteilt && ${karte}._hh() && ${karte}._geteilt().length`, 'geteilte Liste geladen');
  await h.wert(`${karte}._einAuf({ art: 'ei-start', von: 'zu' })`); await h.bis(`${zeile('Haus am See')}.textContent.includes('Verbunden · 3 Listen') && ${zeile('Oma')}.textContent.includes('Verbindung beendet')`);
  await klick('Haus am See'); await titel('Haus am See');
  const text = await h.wert(`${G}.textContent`);
  for (const t of ['Haushalt „Haus am See“', '2025', 'Mit Peter', '1 weitere Liste', 'Peter und Monika', 'Haus am See kann eintragen', 'Eure Einkaufsliste verschwindet drüben.']) assert.ok(text.includes(t), t);
  assert.ok(!text.includes('Geheim'), 'Listen der anderen hier stehen ohne Namen da');
  const rufe = async () => (await h.rufe()).filter(([x]) => x === 'todo_app.disconnect_household').map(([, d]) => d);
  await klick('Verbindung trennen'); await h.bis(zeile('Sicher? Verbindung trennen')); assert.deepEqual(await rufe(), []);
  await h.bis(zeile('Verbindung trennen'), 'ohne zweites Tippen nach 3 s wieder ruhig');
  await klick('Verbindung trennen'); await klick('Sicher? Verbindung trennen'); await titel('Einstellungen'); assert.deepEqual(await rufe(), [{ household: 'box1' }]);
  await klick('Oma'); await h.bis(zeile('Haushalt entfernen'));
});
mit('Einkaufsliste eines anderen Haushalts: freigeben, annehmen, benutzen (auch ohne Netz) und beenden', async (h) => {
  const HH = `${R}.querySelector('.hh')`; const knopfIn = (wo, t) => `[...${wo}.querySelectorAll('.nlb, .teiz')].find((b) => (b.querySelector('.tt span') || b).textContent === '${t}')`;
  const rufe = async (n) => (await h.rufe()).filter(([x]) => x === `todo_app.${n}`).map(([, d]) => d);
  const setzen = async (f, x) => { await h.p.evaluate(([g, y]) => { const s = JSON.parse(localStorage.getItem('test-ha')); new Function('s', 'x', g)(s, y); localStorage.setItem('test-ha', JSON.stringify(s)); }, [f, x]); await h.wert('document.querySelector("iframe#live").contentWindow.__bauen()'); };
  const lid = 'ab'.repeat(8); const haus = { id: 'box1', name: 'Lindenhof', people: ['Peter', 'Maria'], on: true, seen: 1766480000, state: 'on', waiting: 0, lists: {}, asked: [], offers: [], can_shop: true };
  await setzen("Object.assign(s.states['sensor.t'].attributes, { share: 2, persons: ['person.anna'], households: [x], invites: [], household_shop: 1 })", haus);
  // Freigeben: Zeile in „Liste bearbeiten“ des Einkaufs
  await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length === 3"); await h.wert('__k()._ek._laedenUmschalten()');
  await druck(h, wz('Einkaufsliste teilen', '__ek()')); await h.bis(`${stufe('Lindenhof', '__ek()')} && ${stufe('Lindenhof', '__ek()')}.textContent.includes('Peter und Maria')`); await druck(h, stufe('Lindenhof', '__ek()'));
  await h.bis(knopfIn(HH, 'Anbieten')); await h.wert(`${knopfIn(HH, 'Anbieten')}.click()`); await h.bis(`!${HH} && __k()._sicht === 'Einkauf'`);
  assert.deepEqual(await rufe('offer_list'), [{ household: 'box1', shopping: true }]);
  // Annehmen: Danach steht deren Liste da
  await setzen("s.states['sensor.t'].attributes.households = [x]", { ...haus, offers: [{ id: lid, name: 'Einkauf Lindenhof', count: 2, by: 'Peter', shop: 1 }] });
  await h.bis('__k()._hhAngebote().length === 1'); await h.wert('(() => { const k = __k(); k._grpDialog({ art: "hh-angebot", ganz: true, ...k._hhAngebote()[0] }); })()');
  await h.bis(`${HH}.textContent.includes('Peter teilt die Einkaufsliste mit euch')`); await h.wert(`${knopfIn(HH, 'Annehmen')}.click()`); await h.bis(knopfIn(HH, 'Liste öffnen')); await h.wert(`${knopfIn(HH, 'Liste öffnen')}.click()`); await h.bis(`!${HH}`);
  assert.deepEqual(await rufe('answer_offer'), [{ household: 'box1', offer: lid, accept: true, persons: [] }]);
  const theirs = { id: lid, list: 'todo.linde', name: 'Einkauf Lindenhof', who: ['Peter', 'Maria'], stores: [{ n: 'Hofladen', w: ['hof'], a: ['Obst', 'Brot'] }, { n: 'Drogerie', w: [], a: ['Bad'] }], default: 'Hofladen', emoji: '', other: 'Sonstiges' };
  await setzen("s.states['sensor.t'].attributes.households = [x.h]; s.states['todo.linde'] = { entity_id: 'todo.linde', state: '0', attributes: { friendly_name: 'Einkauf Lindenhof' }, last_changed: '', last_updated: '' }; s.listen['todo.linde'] = x.l", { h: { ...haus, shop_theirs: theirs }, l: [['l1', 'Kartoffeln', 'Obst', 'Hofladen', { q: '2 kg' }], ['l2', 'Zitronen', 'Obst', 'Hofladen', { cp: 'person.anna', p: 'h.Peter' }], ['l3', 'Brot', 'Brot', 'Hofladen', {}], ['l4', 'Seife', 'Bad', 'Drogerie', {}]].map(([uid, n, a, l, m]) => ({ uid, summary: n, status: 'needs_action', description: '⚙ ' + JSON.stringify({ n, l, a, g: `${uid}`.padEnd(16, '0'), ...m }) })) });
  await h.bis(`__k()._sicht === 'ek:${lid}' && __k()._ek.shadowRoot.querySelectorAll('.it').length === 3`, 'nach dem Annehmen öffnet sich die Liste');
  const text = await h.wert(`__ek().querySelector('ha-card').innerText`);
  for (const t of ['Geteilt mit', 'Hofladen', 'Drogerie', 'Kartoffeln', 'von Anna']) assert.ok(text.includes(t), `${t} steht da`);
  assert.ok(!/Statistik|Äpfel|Markt/.test(text), 'nichts von der eigenen Liste, keine Statistik');
  assert.equal(await h.wert(`${R}.querySelector('.lb.an').textContent.trim()`), 'Lindenhof');
  await h.wert('__k()._menue.auf()'); await h.p.waitForTimeout(500);
  assert.ok(await h.wert(`${zeile(`${R}.querySelector('.nav')`, '.li', 'Einkauf Lindenhof')}.classList.contains('an')`)); await h.wert('__k()._menue.fachZu()'); await h.p.waitForTimeout(500);
  // Eintragen und ändern gehen an diese Liste, die eigene bleibt, wie sie ist
  await h.wert("(() => { const e = __k()._ek; e._el.inp.value = 'Butter'; e._hinzu(); e._svc('todo_app', 'update_shopping_item', { item: 'l1', field: 'quantity', value: '3 kg' }); })()");
  await h.bis("JSON.parse(localStorage.getItem('test-ha')).listen['todo.linde'].some((i) => i.summary === 'Butter bei Hofladen')");
  assert.deepEqual((await rufe('update_shopping_item')).pop(), { item: 'l1', field: 'quantity', value: '3 kg', list: 'todo.linde' }); assert.equal((await h.liste('todo.ek')).length, 3);
  await h.wert("(() => { const e = __k()._ek; e._modus(true, true); e._einkaufMelden('Hofladen'); })()"); assert.deepEqual(await rufe('shopping_started'), [], 'die eigenen Leute hören davon nichts'); await h.wert('__k()._ek._modus(false)');
  // Wechsel zur eigenen Liste und zurück: jede behält ihre Läden
  await h.tipp(knopf('Einkauf')); await h.bis("__k()._sicht === 'Einkauf' && __ek().textContent.includes('Äpfel') && !__ek().textContent.includes('Kartoffeln')");
  await h.wert(`__k()._zeige('ek:${lid}')`); await h.bis("__ek().textContent.includes('Kartoffeln')");
  // Neu geöffnet ohne Netz: Der gemerkte Stand zeigt sie, Änderungen warten auf die Verbindung
  await h.p.waitForTimeout(10500); const weg = /\/(todo-app|manifest\.json)(\?|$)/; await h.p.route(weg, (r) => r.fulfill({ status: 503, body: '' })); await h.oeffnen();
  await h.bis("__wo() === 'gemerkt' && __ek().textContent.includes('Kartoffeln')", 'gemerkter Stand ohne Netz');
  await h.wert("(() => { const e = __k()._ek; e._svc('todo_app', 'update_shopping_item', { item: 'l3', field: 'quantity', value: '2×' }); e._el.inp.value = 'Salz'; e._hinzu(); })()");
  await h.bis("__ek().textContent.includes('Brot · 2×') && __ek().textContent.includes('Salz')");
  await h.p.unroute(weg); await h.oeffnen(); await h.bis("JSON.parse(localStorage.getItem('test-ha')).listen['todo.linde'].some((i) => i.summary.startsWith('Salz'))", 'kommt nach');
  assert.equal((await h.liste('todo.ek')).length, 3); await h.bis("__wo() === 'live' && __ek().textContent.includes('Kartoffeln')"); await h.p.waitForTimeout(500);
  // Nicht mehr anzeigen, mit Nachfrage
  await h.wert('__k()._ek._laedenUmschalten()'); const nicht = "[...__ek().querySelectorAll('.led button')].pop()"; await h.bis(`${nicht}.textContent === 'Nicht mehr anzeigen'`);
  await h.wert(`${nicht}.click()`); assert.deepEqual(await rufe('leave_household_list'), []); await h.wert(`${nicht}.click()`); await h.bis("JSON.parse(localStorage.getItem('test-rufe')).pop()[0] === 'todo_app.leave_household_list'");
  assert.deepEqual(await rufe('leave_household_list'), [{ shopping: lid }]);
  await setzen("s.states['sensor.t'].attributes.households = [x]; delete s.states['todo.linde']; delete s.listen['todo.linde']", { ...haus, shop: { id: 'cd'.repeat(8), on: true, who: ['Peter'] } });
  await h.bis("__k()._sicht === 'Mein Tag'");
});

mit('Einladung zurückziehen, während die App noch die gemerkten Karten zeigt oder sich gerade verbindet; ohne Netz eine klare Meldung', async (h) => {
  const HH = `${R}.querySelector('.hh')`; const LE = `${R}.querySelector('.le')`; const knopf = (wo, t) => `[...${wo}.querySelectorAll('.nlb, .teiz')].find((b) => (b.querySelector('.tt span') || b).textContent === '${t}')`;
  const rufe = async (n) => (await h.rufe()).filter(([x]) => x === `todo_app.${n}`).map(([, d]) => d);
  const setzen = (inv) => h.p.evaluate((i) => { const s = JSON.parse(localStorage.getItem('test-ha')); Object.assign(s.states['sensor.t'].attributes, { share: 2, persons: ['person.anna'], households: [], invites: i }); localStorage.setItem('test-ha', JSON.stringify(s)); }, inv);
  const inv = { id: 'kasten1', list: 'Aufgaben', shared: false, until: Math.floor(Date.now() / 1000) + 80000 };
  const offen = async () => { await h.wert("(() => { const k = __k(); k._sicht = 'Aufgaben'; k._grpDlg = null; k._listMenue = 'Aufgaben'; k._zeichnen(); })()"); await h.bis(LE); await druck(h, wz('Teilen'), stufe('Anderer Haushalt')); await h.bis(knopf(HH, 'Zurückziehen')); };
  await setzen([inv]); await h.oeffnen(); await h.live(); await h.p.waitForTimeout(1200);
  // Neu geöffnet, der Finger tippt weiter: Die Karten der Hülle bleiben stehen, die Live-Seite dahinter macht den Aufruf
  await h.p.addInitScript(() => { if (window.top !== window) return; const tipp = () => document.dispatchEvent(new Event('pointerdown')); document.addEventListener('DOMContentLoaded', tipp); window.__finger = setInterval(tipp, 300); });
  await h.oeffnen(); await h.bis("__wo() === 'gemerkt' && __k() && __k().shadowRoot.querySelectorAll('.haupt .t').length > 0");
  await offen(); await h.wert('clearInterval(__finger)');
  await h.p.waitForTimeout(5500); assert.equal(await h.wert('__wo()'), 'gemerkt', 'die offene Seite geht nicht durch den Wechsel verloren'); assert.ok(await h.wert(HH));
  // Kommt der neue Stand in Home Assistant an, kennen ihn nach dem Aufruf auch die gemerkten Karten
  await setzen([]); await h.wert("document.querySelector('iframe#live').contentWindow.__bauen()");
  await h.wert(`${knopf(HH, 'Zurückziehen')}.click()`); await h.bis(`!${HH}`);
  assert.deepEqual(await rufe('cancel_invite'), [{ invite: 'kasten1' }]);
  await h.wert("(() => { const k = __k(); k._listMenue = 'Aufgaben'; k._zeichnen(); })()"); await h.bis(LE); await druck(h, wz('Teilen')); await h.bis(`${stufe('Haushalt einladen')}`); await druck(h, stufeWeiter);
  // Danach ist der gemerkte Stand überholt: Teilen und Annehmen wechseln gleich, ohne die 4 s Ruhe abzuwarten
  await h.wert("(() => { const k = __k(); k._listMenue = null; k._leEl = null; k._zeichnen(); document.dispatchEvent(new Event('pointerdown')); window.__fueWechsel(); })()"); assert.equal(await h.wert('__wo()'), 'live');
  // Live-Seite, die sich nach dem Zurückholen erst wieder verbindet: warten statt aufgeben
  await setzen([inv]); await h.wert("document.querySelector('iframe#live').contentWindow.__bauen()"); await offen();
  await h.wert(`(() => { const c = __k()._hass.connection; c.connected = false; ${knopf(HH, 'Zurückziehen')}.click(); setTimeout(() => { c.connected = true; }, 1500); })()`);
  await h.p.waitForTimeout(700); assert.equal((await rufe('cancel_invite')).length, 1); assert.ok(await h.wert(`${HH}.textContent.includes('Einen Moment')`));
  await h.bis(`!${HH}`); assert.equal((await rufe('cancel_invite')).length, 2);
  // Wirklich ohne Netz: eine Meldung, die den Grund nennt
  await offen(); await h.p.context().setOffline(true); await h.wert(`${knopf(HH, 'Zurückziehen')}.click()`);
  await h.bis(`${HH}.querySelector('.nlh').textContent === 'Keine Verbindung zu Home Assistant'`); assert.equal((await rufe('cancel_invite')).length, 2);
  await h.p.context().setOffline(false);
});

mit('Neue Liste gleich mit einem anderen Haushalt teilen; der Teilen-Knopf im Kopf öffnet „Liste bearbeiten“', async (h) => {
  const NL = `${R}.querySelector('.nl')`; const ok = `[...${NL}.querySelectorAll('.nlk .nlb')].pop()`;
  await h.p.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('test-ha')); Object.assign(s.states['sensor.t'].attributes, { share: 2, persons: ['person.anna', 'person.ben'], invites: [], households: [{ id: 'box1', name: 'Haus am See', people: ['Peter', 'Maria'], pick: 1, on: true, seen: 1766480000, state: 'on', waiting: 0, lists: {}, asked: [], offers: [] }] });
    s.states['person.ben'] = { entity_id: 'person.ben', state: 'home', attributes: { friendly_name: 'Ben' }, last_changed: '', last_updated: '' }; localStorage.setItem('test-ha', JSON.stringify(s));
  });
  await h.oeffnen(); await h.live(); await h.p.waitForTimeout(1200);
  const neu = async (name) => {
    await h.wert("(() => { const k = __k(); k._grpDlg = null; k._neuOffen = true; k._zeichnen(); })()"); await h.bis(`${NL} && ${wz('Teilen')}`);
    await h.wert(`(() => { const i = ${NL}.querySelector('.nlf input'); i.value = '${name}'; i.dispatchEvent(new Event('input')); })()`);
  };
  await neu('Fest'); assert.equal(await h.wert(`${ok}.textContent`), 'Anlegen');
  await druck(h, wz('Teilen'), stufe('Haushalt einladen')); await h.bis(`${ok}.textContent === 'Anlegen und einladen' && ${stufe('Haushalt einladen')}.getAttribute('aria-checked') === 'true'`);
  // Erst der Haushalt, dann die Personen dort; ohne jemanden darin ist er wieder abgewählt
  await druck(h, stufe('Haus am See')); await h.bis(`${stufe('Peter')} && ${stufe('Maria')}`); await druck(h, stufeWeiter); await h.bis(`${stufe('Ben')} && ${wz('Teilen')}.textContent.includes('ein anderer Haushalt')`);
  await druck(h, stufe('Haus am See'), stufe('Peter'), stufeWeiter); await h.bis(`${stufe('Haus am See')} && ${stufe('Haus am See')}.textContent.includes('Peter ausgewählt') && ${stufe('Haushalt einladen')}.getAttribute('aria-checked') === 'false'`);
  await druck(h, stufe('Ben'), stufeWeiter); await h.bis(`!${blatt} && ${wz('Teilen')}.textContent.includes('Ben und Peter (Haus am See)')`);
  await h.tipp(ok); await h.bis(`!${NL} && __k()._sicht === 'g:Fest'`);
  await h.bis("JSON.parse(localStorage.getItem('test-rufe')).some(([n]) => n === 'todo_app.offer_list')");
  assert.deepEqual((await h.rufe()).filter(([n]) => n === 'todo_app.offer_list').map(([, d]) => d), [{ household: 'box1', list: 'Fest', shared: true, people: ['Peter'] }]);
  // Eigene Liste mit Einladung; danach steht sie da, auch wenn man die Einladung nicht schickt
  await neu('Oma'); await druck(h, wz('Teilen'), stufe('Haushalt einladen'), stufeWeiter); await h.tipp(ok);
  await h.bis(`${NL}.textContent.includes('„Oma“ mit einem anderen Haushalt teilen')`);
  await h.tipp(`${NL}.querySelector('.nlzu')`); await h.bis(`!${NL} && __k()._sicht === 'Oma'`);
  const teilen = `[...${R}.querySelectorAll('[title="Teilen"]')].find((b) => b.offsetWidth)`;
  await h.tipp(teilen); await h.bis(`${R}.querySelector('.le') && ${wz('Teilen')}.textContent.includes('Nur du siehst')`);
  await h.wert("(() => { const k = __k(); k._listMenue = null; k._leEl = null; k._sicht = 'g:Fest'; k._zeichnen(); })()"); await h.bis(`${teilen} && ${teilen}.classList.contains('mini')`);
  await h.tipp(teilen); await h.bis(`${R}.querySelector('.le') && ${wz('Teilen')}.textContent.includes('Ben')`);
});

mit('Geteilte Liste in eine eigene Gruppe: ziehen, umbenennen, auflösen; sie bleibt geteilt', async (h) => {
  const geteilt = [{ n: 'Haus', p: ['person.anna', 'person.ben'] }, { n: 'Urlaub', p: ['person.anna', 'person.ben'] }];
  const setzen = (share) => h.p.evaluate(([l, n]) => {
    const s = JSON.parse(localStorage.getItem('test-ha')); s.listen['todo.geteilt'] = [{ uid: 'g0', summary: '⚙ Listen', status: 'completed', description: JSON.stringify(l) }]; s.states['sensor.t'].attributes.share = n;
    s.listen['todo.anna'] = [...s.listen['todo.anna'].filter((i) => i.uid !== 'm0'), { uid: 'm0', summary: '⚙ Listen', status: 'completed', description: '["Aufgaben","Reise / Packen"]' }]; localStorage.setItem('test-ha', JSON.stringify(s));
  }, [geteilt, share]);
  const merker = (e) => `JSON.parse(JSON.parse(localStorage.getItem('test-ha')).listen['${e}'].find((i) => i.summary === '⚙ Listen').description)`; const eigene = async () => h.wert(merker('todo.anna'));
  const drin = (g) => `[...${R}.querySelectorAll('.nav .ogr[data-g="${g}"] .okids .li')].map((x) => x.dataset.key).join()`;
  // Vor dem Neustart von Home Assistant kennt die Integration das noch nicht
  await setzen(2); await h.oeffnen(); await h.live(); await h.wert("__k()._listeVerschieben('g:Urlaub', 'Reise')"); await h.p.waitForTimeout(300); assert.deepEqual(await eigene(), ['Aufgaben', 'Reise / Packen']);
  await setzen(3); await h.oeffnen(); await h.live(); await h.bis(`${drin('Reise')} === 'Reise / Packen'`);
  await h.tipp(`${R}.querySelector('.menuk')`); await h.p.waitForTimeout(500);
  const c = await h.p.context().newCDPSession(h.p); const mitte = async (x) => { const o = await h.wert(`__ort(${x})`); return (o.y + o.unten) / 2; };
  const finger = (type, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 120, y }] });
  const y0 = await mitte(`[...${R}.querySelectorAll('.nav .li.sort')].find((x) => x.dataset.key === 'g:Urlaub')`); const y1 = await mitte(`${R}.querySelector('.nav .ogr[data-g="Reise"] .ordner')`);
  await finger('touchStart', y0); await h.bis('__k()._zieht === true'); for (let i = 1; i <= 10; i++) await finger('touchMove', y0 + ((y1 - y0) * i) / 10);
  await h.bis(`${R}.querySelector('.nav .ogr[data-g="Reise"]').classList.contains('drop')`); await finger('touchEnd'); await h.bis('!__k()._zieht');
  await h.bis(`${drin('Reise')} === 'Reise / Packen,g:Urlaub'`); await h.bis(`${merker('todo.anna')}.length === 3`); assert.deepEqual((await eigene())[2], { s: 'Urlaub', g: 'Reise' });
  assert.deepEqual(await h.wert(`[...${R}.querySelectorAll('.nav .blk')].map((b) => b.querySelectorAll(':scope > .li.sort').length)`), [1, 1], 'nicht mehr unter „Geteilt“');
  assert.deepEqual(await h.wert(merker('todo.geteilt')), geteilt, 'für die anderen ändert sich nichts');
  // Umbenennen der Gruppe und der Liste, „Liste bearbeiten“ zeigt die Gruppe
  await h.wert("__k()._menue.zu(); __k()._grpDialog({ art: 'um', g: 'Reise' })"); await h.bis(`${R}.querySelector('.nl input')`);
  await h.wert(`(() => { const i = ${R}.querySelector('.nl input'); i.value = 'Ferien'; i.dispatchEvent(new Event('input')); [...${R}.querySelectorAll('.nl .nlb')].pop().click(); })()`);
  await h.bis(`${merker('todo.anna')}.some((x) => x.s === 'Urlaub' && x.g === 'Ferien')`);
  await h.wert("(() => { const k = __k(); k._sicht = 'g:Urlaub'; k._listMenue = 'g:Urlaub'; k._zeichnen(); })()"); await h.bis(`${R}.querySelector('.le') && ${wz('Gruppe')}.textContent.includes('Ferien')`);
  await h.wert(`(() => { const i = ${R}.querySelector('.le .nlf input'); i.value = 'Meer'; i.dispatchEvent(new Event('input')); [...${R}.querySelectorAll('.le .nlk .nlb')].pop().click(); })()`);
  await h.bis(`__k()._sicht === 'g:Meer' && ${merker('todo.anna')}.some((x) => x.s === 'Meer' && x.g === 'Ferien') && ${merker('todo.geteilt')}.some((x) => x.n === 'Meer')`);
  await h.wert("__k()._oMenue = 'Ferien'; __k()._zeichnen()"); await druck(h, `[...${R}.querySelectorAll('.nav .omen button')].find((b) => b.textContent === 'Gruppe auflösen')`);
  await h.bis(`${merker('todo.anna')}.join() === 'Aufgaben,Packen'`); await h.bis(`!!${R}.querySelectorAll('.nav .blk')[1].querySelector(':scope > .li.sort') && ${R}.querySelectorAll('.nav .blk')[1].querySelectorAll(':scope > .li.sort').length === 2`);
});

mit('Neue Gruppe mit bestehenden Listen: Was schon in einer Gruppe ist, zieht um, und das steht vorher da', async (h) => {
  await h.p.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('test-ha')); s.listen['todo.geteilt'] = [{ uid: 'g0', summary: '⚙ Listen', status: 'completed', description: JSON.stringify([{ n: 'Fest', p: ['person.anna', 'person.ben'] }]) }]; s.states['sensor.t'].attributes.share = 3; s.states['person.ben'] = { entity_id: 'person.ben', state: 'home', attributes: { friendly_name: 'Ben' } };
    s.listen['todo.anna'] = [...s.listen['todo.anna'].filter((i) => i.uid !== 'm0'), { uid: 'm0', summary: '⚙ Listen', status: 'completed', description: '["Aufgaben","Garten","Haus / Garten","Haus / Bad","Reise / Pass"]' }]; localStorage.setItem('test-ha', JSON.stringify(s));
  });
  await h.oeffnen(); await h.live(); await h.wert('__k()._neueGruppe()'); await h.bis(`!!${wz('Listen')}`);
  const hin = `${R}.querySelector('.nl .nlh').textContent`; const klein = (n) => `[...${R}.querySelectorAll('.stu .teiz')].filter((b) => b.querySelector('.tt span').textContent === '${n}').map((b) => b.querySelector('small').textContent).join('|')`;
  await druck(h, wz('Listen')); await h.bis(`!!${stufe('Pass')}`);
  assert.deepEqual(await h.wert(`[...${R}.querySelectorAll('.stu .ab')].map((x) => x.textContent)`), ['Ohne Gruppe', 'Schon in „Haus“', 'Schon in „Reise“']);
  assert.equal(await h.wert(klein('Fest')), 'Geteilt mit Ben');
  await druck(h, stufe('Pass')); await druck(h, stufe('Fest')); await druck(h, stufe('Garten')); await h.wert(`[...${R}.querySelectorAll('.stu .teiz')].filter((b) => b.querySelector('.tt span').textContent === 'Garten')[1].click()`);
  await h.bis(`${klein('Garten')} === '|Zieht aus „Haus“ um · heißt dann „Garten (Haus)“'`); assert.equal(await h.wert(klein('Pass')), 'Zieht aus „Reise“ um');
  await druck(h, stufeWeiter); await h.bis(`!${blatt}`);
  assert.equal(await h.wert(hin), '„Garten“ zieht aus „Haus“ hierher um. „Pass“ zieht aus „Reise“ hierher um. „Reise“ bleibt leer stehen.');
  await h.wert(`(() => { const i = ${R}.querySelector('.nl input'); i.value = 'Neu'; i.dispatchEvent(new Event('input')); [...${R}.querySelectorAll('.nl .nlk .nlb')].pop().click(); })()`);
  const merker = "JSON.parse(JSON.parse(localStorage.getItem('test-ha')).listen['todo.anna'].find((i) => i.summary === '⚙ Listen').description)";
  await h.bis(`${merker}.includes('Neu / Garten')`);
  assert.deepEqual((await h.wert(merker)).map((x) => (x.s ? `${x.g} > ${x.s}` : x)).sort(), ['Aufgaben', 'Haus / Bad', 'Neu / Garten', 'Neu / Garten (Haus)', 'Neu / Pass', 'Neu > Fest', 'Reise / ']);
});

mit('Push „teilt mit dir“ angetippt: die geteilte Liste ist offen, auch wenn sie erst danach eintrifft', async (h) => {
  const haus = (l) => ({ uid: 'gl', summary: '⚙ Listen', status: 'completed', description: JSON.stringify(l) });
  const setzen = (l) => h.p.evaluate((x) => { const s = JSON.parse(localStorage.getItem('test-ha')); s.listen['todo.geteilt'] = x; localStorage.setItem('test-ha', JSON.stringify(s)); }, l);
  const urlaub = { n: 'Urlaub', p: ['person.anna'] }; const karte = "document.querySelector('home-assistant').shadowRoot.querySelector('todo-app-panel').shadowRoot.querySelector('todo-app-listen')";
  await setzen([haus([urlaub])]);
  const seite = new URL('/todo-app', h.p.url()).href;
  await h.p.goto(seite); await h.p.waitForTimeout(800); // merkt sich die alten geteilten Listen
  await setzen([haus([urlaub, { n: 'Haus & Hof', p: ['person.ben', 'person.anna'] }]), { uid: 'g1', summary: 'Zaun streichen', status: 'needs_action', description: '⚙ {"l":"Haus & Hof"}' }]);
  await h.p.goto(`${seite}?liste=Haus%20%26%20Hof`);
  await h.bis(`${karte}._sicht === 'g:Haus & Hof' && ${karte}.shadowRoot.querySelector('.haupt').textContent.includes('Zaun streichen')`);
  assert.equal(await h.wert('location.search'), '', 'Neuladen springt nicht wieder zu dieser Liste');
});

const heute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const alteAufgabe = () => ({ listen: { 'todo.anna': [{ uid: 'alt', summary: 'Alte Aufgabe', status: 'needs_action', description: '⚙ ' + JSON.stringify({ l: 'Aufgaben', s: 'Offen', sub: [], day: heute(), c: '2026-01-05T10:00:00Z' }) }], 'todo.ek': [], 'todo.hist': [], 'todo.geteilt': [] } });
const NU = `${R}.querySelector('.nu')`;
/** App von vorn öffnen, ohne dass die Person das Blatt kennt; weiter, sobald ein Element da ist, noch vor dem Blatt */
const neuOeffnen = async (h, wahl) => {
  await h.wert(`localStorage.removeItem('fue-neuerungen')`); await h.wert(`localStorage.setItem('test-nutzer', '{}')`);
  await h.oeffnen(); await h.bis(`!!${R}.querySelector('${wahl}')`);
};
mit('Neuerungen: kommen einmal von selbst, nicht beim Tippen, und nach „Alles klar“ nicht wieder', async (h) => {
  await neuOeffnen(h, '.fab');
  await h.tipp(`${R}.querySelector('.fab')`); await h.tastatur(true); await h.p.waitForTimeout(3500);
  assert.equal(await h.wert(`!!${NU}`), false, 'nicht beim Tippen');
  await h.wert('__k()._addInp.blur()'); await h.tastatur(false);
  await h.bis(`!!${NU}`, 'das Blatt kommt von selbst');
  assert.equal(await h.wert('__k().belegt()'), true, 'die App-Hülle lädt die Seite nicht neu, solange es offen ist');
  await h.p.waitForTimeout(600);
  const o = await h.wert(`__ort(${NU})`); assert.ok(o.y > 60 && Math.abs(o.unten - 870) < 2, `Blatt liegt unten an (${o.y} bis ${o.unten})`);
  const ok = await h.wert(`__ort(${NU}.querySelector('.nuo button'))`); assert.ok(ok.unten <= 870, 'Knopf ist ohne Rollen zu sehen');
  await h.tipp(`${NU}.querySelector('.nuo button')`); await h.bis(`!${NU}`);
  assert.equal(await h.wert(`JSON.parse(localStorage.getItem('test-nutzer'))['fue-neuerungen']`), NEU, 'in Home Assistant gemerkt');
  await h.wert(`localStorage.removeItem('fue-neuerungen')`); // wie ein zweites Gerät derselben Person
  await h.oeffnen(); await h.live(); await h.p.waitForTimeout(4500); assert.equal(await h.wert(`!!${NU}`), false, 'nicht noch einmal');
}, { nutzer: {}, daten: alteAufgabe });

mit('Neuerungen: kommen auch, wenn man nach dem Öffnen gleich weitertippt', async (h) => {
  // Wer alle 1,5 s tippt, bleibt auf den gemerkten Karten (Wechsel erst nach 4 s Ruhe). Bis 0.24.0-beta.2 kam es dann nie.
  await neuOeffnen(h, '.menuk');
  let da = false; for (let i = 0; i < 6 && !da; i++) { await h.p.touchscreen.tap(206, 560); await h.p.waitForTimeout(1500); da = await h.wert(`!!${NU}`); }
  assert.ok(da, 'das Blatt kommt in der Pause zwischen zwei Tipps'); assert.equal(await h.wert('__wo()'), 'gemerkt');
  await h.p.waitForTimeout(600); await h.tipp(`${NU}.querySelector('.nuo button')`); await h.bis(`!${NU}`);
  assert.equal(await h.wert(`JSON.parse(localStorage.getItem('test-nutzer'))['fue-neuerungen']`), NEU, 'in Home Assistant gemerkt');
  await h.live(); await h.p.waitForTimeout(2500); assert.equal(await h.wert(`!!${NU}`), false, 'auf der Live-Seite nicht noch einmal');
}, { nutzer: {}, daten: alteAufgabe });

mit('Neuerungen: nicht nach einer Neuinstallation, aber immer über das Profilbild', async (h) => {
  await h.p.waitForTimeout(3500); assert.equal(await h.wert(`!!${NU}`), false);
  const auf = async () => {
    await h.tipp(`${R}.querySelector('.menuk')`); await h.p.waitForTimeout(500); await h.tipp(`${R}.querySelector('.einstk')`); await h.p.waitForTimeout(200);
    assert.ok(await h.wert(`!${R}.querySelector('.einst input') && !${R}.querySelector('.me').textContent.includes('nur für dich')`), 'Bären-Schalter steht in den Einstellungen');
    await h.tipp(`${R}.querySelector('.einst .en:last-child')`); await h.bis(`!!${NU} && !__k()._menue.offen`); await h.p.waitForTimeout(600);
  };
  await auf();
  assert.equal(await h.wert(`${NU}.querySelector('.nua').hidden`), true, 'frühere Zusammenfassungen sind zugeklappt');
  await h.tipp(`${NU}.querySelector('.nuf')`); await h.bis(`!${NU}.querySelector('.nua').hidden && ${NU}.querySelector('.nua').textContent.includes('Listen mit einem anderen Haushalt teilen')`);
  await h.p.waitForTimeout(500); await h.tipp(`[...${NU}.querySelectorAll('.nuf')].pop()`); await h.bis(`${NU}.querySelectorAll('.nud details').length > 15`, 'Details zeigen alle Versionen');
  assert.equal(await h.wert(`${NU}.querySelectorAll('.nud details[open]').length`), 1, 'nur die neueste ist aufgeklappt');
  await h.wert('history.back()'); await h.bis(`${NU} && !${NU}.querySelector('.nud')`, 'Zurück führt von den Details zu den Neuerungen'); await h.p.waitForTimeout(600);
  await h.wert(`${NU}.scrollTop = 0`);
  await h.ziehen(`${NU}.querySelector('h2')`, 300); await h.bis(`!${NU}`, 'Wegwischen schließt');
  await auf(); await h.wert('history.back()'); await h.bis(`!${NU}`, 'Zurück schließt nur das Blatt'); assert.equal(await h.wert(`__k()._sicht`), 'Mein Tag');
}, { nutzer: {}, daten: () => ({ listen: { 'todo.anna': [{ uid: 'neu', summary: 'Neue Aufgabe', status: 'needs_action', description: '⚙ ' + JSON.stringify({ l: 'Aufgaben', s: 'Offen', sub: [], day: heute(), c: '2099-01-05T10:00:00Z' }) }], 'todo.ek': [], 'todo.hist': [], 'todo.geteilt': [] } }) });

mit('Wann und Priorität: ein Blatt für Datum, Erinnerung und Wiederholung, gilt erst mit „Fertig“', async (h) => {
  const det = `${R}.querySelector('.haupt > .det')`; const wahl = `${R}.querySelector('.wahl')`; const blatt = `${R}.querySelector('.wann')`; const oben = `[...${R}.querySelectorAll('.wahl')].pop()`;
  const feld = `${det}.querySelectorAll('.wahlk')[1]`; const prio = `${det}.querySelector('.tk.prio')`; const knopf = (wo, text) => `[...${wo}.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('${text}'))`;
  const m = async () => JSON.parse((await h.liste('todo.anna')).find((i) => i.uid === 'a2').description.replace('⚙ ', ''));
  const gespeichert = async (was, f) => { for (let i = 0; i < 100; i++) { if (f(await m())) return; await h.p.waitForTimeout(100); } assert.fail(`${was}: ${JSON.stringify(await m())}`); };
  const auf = async (el, was) => { await h.tipp(el); await h.bis(was); await h.p.waitForTimeout(450); };
  const fertig = async (text = 'Fertig') => { await h.tipp(knopf(blatt, text)); await h.bis(`!${wahl}`); };
  const wdh = async (text) => { await auf(`${blatt}.querySelector('.wahlk')`, `${R}.querySelectorAll('.wahl').length === 2`); await h.tipp(knopf(oben, text)); await h.p.waitForTimeout(450); };
  await h.tipp(`${zeile(R, '.haupt .t', 'Heizung')}.querySelector('.tt')`); await h.bis(det); await h.p.waitForTimeout(600);
  const [e, w] = [await h.wert(`__ort(${det}.querySelector('.wahlk'))`), await h.wert(`__ort(${feld})`)];
  assert.ok(Math.abs(e.y - w.y) < 1 && Math.abs(e.w - w.w) < 2 && w.x > e.x + e.w, `nebeneinander, gleich groß ${JSON.stringify([e, w])}`);

  // Abbrechen lässt alles, wie es war
  const vorher = await m(); await auf(feld, blatt); await h.tipp(knopf(blatt, 'Morgen')); await fertig('Abbrechen'); await h.p.waitForTimeout(300); assert.deepEqual(await m(), vorher);
  // Morgen 9 Uhr und täglich, dann ein Tag weiter: Die Erinnerung geht mit
  await auf(feld, blatt); await h.tipp(knopf(blatt, 'Morgen')); await h.tipp(knopf(blatt, '09:00')); await wdh('Täglich'); await fertig();
  await gespeichert('morgen 9 Uhr, täglich', (x) => JSON.stringify(x.rr) === '{"u":"d","n":1}' && /^\d{4}-\d\d-\d\d$/.test(x.d) && x.r === `${x.d}T09:00:00` && x.rp === 'person.anna');
  assert.equal((await h.wert(`${feld}.textContent`)).trim(), 'Morgen 09:00'); const morgen = (await m()).d;
  await auf(feld, blatt); await h.tipp(`[...${blatt}.querySelectorAll('.chs')[0].querySelectorAll('.ch')].slice(-2)[0]`); await fertig();
  await gespeichert('später', (x) => x.d > morgen && x.r === `${x.d}T09:00:00`);
  // Denselben Rhythmus noch einmal gewählt: weg damit
  await auf(feld, blatt); await wdh('Täglich'); await h.bis(`${blatt}.querySelector('.wahlk').textContent.trim() === 'Nie'`); await fertig('Abbrechen');
  // Eigener Rhythmus über dem Blatt
  await auf(feld, blatt); await wdh('Eigener'); await h.bis(`${oben}.querySelector('.stp')`);
  await h.tipp(`${oben}.querySelectorAll('.stp button')[1]`); await h.tipp(knopf(oben, 'Wochen')); await h.tipp(knopf(oben, 'Ab Erledigung')); await h.tipp(knopf(oben, 'Fertig'));
  await h.bis(`${R}.querySelectorAll('.wahl').length === 1`); assert.match(await h.wert(`${blatt}.querySelector('.wahlk').textContent`), /2 Wochen nach Erledigung/); await fertig();
  await gespeichert('alle 2 Wochen ab Erledigung', (x) => JSON.stringify(x.rr) === '{"u":"w","n":2,"a":1}');
  // Ein zweiter Tipp nimmt weg, was an ist. Ohne Fälligkeit endet die Wiederholung, die Erinnerung bleibt stehen
  const mitR = await m(); const an = (i) => `${blatt}.querySelectorAll('.chs')[${i}].querySelector('.ch.an')`; await auf(feld, blatt); await h.tipp(an(0)); await h.bis(`!${an(0)} && !!${an(1)}`); await fertig('Abbrechen'); assert.deepEqual(await m(), mitR);
  await auf(feld, blatt); await h.tipp(an(0)); await h.bis(`!${an(0)}`); await fertig(); await gespeichert('nur die Erinnerung', (x) => !x.rr && !x.d && x.r === mitR.r && x.rp === 'person.anna');
  await auf(feld, blatt); await h.tipp(knopf(blatt, 'Morgen')); await h.bis(an(0)); await h.tipp(knopf(blatt, 'Morgen')); await h.bis(`!${an(0)}`); await h.tipp(an(1)); await h.bis(`!${an(1)}`); await fertig(); await gespeichert('ohne Datum', (x) => !x.rr && !x.d && !x.r);
  assert.equal((await h.wert(`${feld}.textContent`)).trim(), 'Ohne Datum');

  // Priorität: im Blatt, in der Zeile und wieder weg
  await auf(prio, wahl); await h.tipp(knopf(wahl, 'Dringend')); await gespeichert('dringend', (x) => x.pr === 1);
  assert.equal((await h.wert(`${prio}.textContent`)).trim(), 'Dringend'); await h.bis(`${zeile(R, '.haupt .t', 'Heizung')}.querySelector('.mt .prio.pr1')`);
  await auf(prio, wahl); await h.tipp(knopf(wahl, 'Keine')); await gespeichert('keine Priorität', (x) => !('pr' in x));
});

mit('Wann im Menü: Läge die Erinnerung in der Vergangenheit, wird gefragt', async (h) => {
  const wahl = `${R}.querySelector('.wahl')`; const knopf = (text) => `[...${wahl}.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('${text}'))`;
  const m = async () => JSON.parse((await h.liste('todo.anna')).find((i) => i.uid === 'a2').description.replace('⚙ ', ''));
  const start = await h.p.evaluate(() => { const t = new Date(); t.setDate(t.getDate() + 1); const d = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; const s = JSON.parse(localStorage.getItem('test-ha')); const a = s.listen['todo.anna'].find((i) => i.uid === 'a2'); a.description = '⚙ ' + JSON.stringify({ ...JSON.parse(a.description.slice(1)), d, r: `${d}T00:00:00`, rn: 0, rp: 'person.anna' }); localStorage.setItem('test-ha', JSON.stringify(s)); return d; });
  await h.oeffnen(); await h.live(); await h.p.waitForTimeout(1200);
  const heute = async () => {
    await h.wert(`(() => { const z = ${zeile(R, '.haupt .t', 'Heizung')}; __k()._kontext(__k()._aufgaben().find((y) => y.it.uid === 'a2'), z, false); })()`); await h.p.waitForTimeout(500);
    await h.tipp(`[...${R}.querySelectorAll('.kmc button')].find((b) => b.textContent.trim() === 'Heute')`); await h.bis(wahl); await h.p.waitForTimeout(450);
  };
  await heute(); assert.match(await h.wert(`${wahl}.textContent`), /Wann erinnern\?Schon vorbei: Heute 00:00/); if (process.env.BILD) await h.p.screenshot({ path: `${process.env.BILD}-frage.png` });
  await h.tipp(knopf('Abbrechen')); await h.bis(`!${wahl}`); await h.p.waitForTimeout(300); assert.equal((await m()).d, start, 'Abbrechen verschiebt nichts');
  await heute(); await h.tipp(knopf('Morgen 09:00')); await h.bis(`!${wahl}`);
  for (let i = 0; i < 50 && (await m()).d === start; i++) await h.p.waitForTimeout(100);
  const n = await m(); assert.ok(n.d < start); assert.equal(n.r, `${start}T09:00:00`);
});

mit('Wann mit eigenem Datum und eigener Uhrzeit, Zurück schließt nur das Blatt', async (h) => {
  const det = `${R}.querySelector('.haupt > .det')`; const blatt = `${R}.querySelector('.wann')`; const feld = `[...${det}.querySelectorAll('.wahlk')].find((b) => b.querySelector('.wj') || b.textContent.includes('Ohne Datum'))`;
  const knopf = (text) => `[...${blatt}.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith('${text}'))`;
  const m = async () => JSON.parse((await h.liste('todo.anna')).find((i) => i.uid === 'a2').description.replace('⚙ ', ''));
  const auf = async () => { await h.tipp(feld); await h.bis(blatt); await h.p.waitForTimeout(450); };
  await h.tipp(`${zeile(R, '.haupt .t', 'Heizung')}.querySelector('.tt')`); await h.bis(det); await h.p.waitForTimeout(600);
  // Zurück: erst die Auswahl im Blatt, dann das Blatt, dann die Aufgabe
  await auf(); await h.tipp(`${blatt}.querySelector('.wahlk')`); await h.bis(`${R}.querySelectorAll('.wahl').length === 2`); await h.p.waitForTimeout(300);
  await h.wert('history.back()'); await h.bis(`${R}.querySelectorAll('.wahl').length === 1`); await h.p.waitForTimeout(600); assert.ok(await h.wert(`!!${blatt} && !!${det}`));
  await h.wert('history.back()'); await h.bis(`!${blatt}`); await h.p.waitForTimeout(600); assert.ok(await h.wert(`!!${det}`), 'die Aufgabe bleibt offen');
  // Eigener Kalender: Tag im nächsten Monat. „Abbrechen“ und Zurück lassen alles, wie es war
  const kal = `${R}.querySelector('.kal')`; const im = (text) => `[...${kal}.querySelectorAll('.wdk button')].find((b) => b.textContent === '${text}')`; const kauf = async () => { await h.bis(kal); await h.p.waitForTimeout(450); }; const an = () => h.wert(`[...${blatt}.querySelectorAll('.ch.an')].map((b) => b.textContent).join('|')`);
  const tag = async (n) => { await h.tipp(`${kal}.querySelectorAll('.kk button')[1]`); await h.tipp(`[...${kal}.querySelectorAll('.kt button')].find((b) => b.textContent === '${n}')`); };
  await auf(); await h.tipp(knopf('Datum')); await kauf(); await h.tipp(im('Abbrechen')); await h.bis(`!${kal}`); assert.equal(await an(), '');
  await h.tipp(knopf('Andere')); await kauf(); await h.wert('history.back()'); await h.bis(`!${kal}`); await h.p.waitForTimeout(600); assert.equal(await an(), '');
  await h.tipp(knopf('Datum')); await kauf(); await tag(17); await h.bis(`!${kal}`); assert.match(await an(), / 17\.\d+\.$/);
  // Uhrzeit drehen; der Vorschlag gilt auch, wenn man ihn nur bestätigt
  await h.tipp(knopf('Andere')); await kauf(); await h.tipp(im('Fertig')); await h.bis(`!${kal}`); assert.match(await an(), /\|09:00$/);
  await h.tipp(`[...${blatt}.querySelectorAll('.chs')[1].children].pop()`); await kauf(); await h.ziehen(`${kal}.querySelector('.rad')`, -88, { halt: 100 }); await h.bis(`${kal}.querySelector('.rad .an').textContent !== '09'`); await h.p.waitForTimeout(700);
  const std = await h.wert(`${kal}.querySelector('.rad .an').textContent`); assert.ok(await h.wert(`__ort(${im('Fertig')}).unten <= 870`), '„Fertig“ ist zu sehen'); await h.tipp(im('Fertig')); await h.bis(`!${kal}`);
  await h.tipp(knopf('Fertig')); await h.bis(`!${blatt}`); for (let i = 0; i < 50 && !(await m()).r; i++) await h.p.waitForTimeout(100);
  const x = await m(); const mo = new Date(); mo.setDate(1); mo.setMonth(mo.getMonth() + 1); assert.equal(x.d, `${mo.getFullYear()}-${String(mo.getMonth() + 1).padStart(2, '0')}-17`); assert.equal(x.r, `${x.d}T${std}:00:00`);
  await h.wert('history.back()'); await h.bis(`!${det}`, 'Zurück schließt danach die Aufgabe');
  // Blatt über „Mein Tag“ (langer Druck): Zurück bleibt in der App
  await h.wert(`(() => { const z = ${zeile(R, '.haupt .t', 'Heizung')}; __k()._kontext(__k()._aufgaben().find((y) => y.it.uid === 'a2'), z, false); })()`); await h.p.waitForTimeout(500);
  await h.tipp(`[...${R}.querySelectorAll('.kmc button')].find((b) => b.className === 'an')`); await h.bis(blatt); await h.p.waitForTimeout(450); await h.wert('history.back()'); await h.bis(`!${blatt}`); assert.equal((await m()).d, x.d);
});

mit('Neue Aufgabe: Das leere Feld bleibt offen, wenn der Kalender die Tastatur verdrängt', async (h) => {
  await h.wert('__k()._feld.auf()'); await h.tastatur(true); await h.p.waitForTimeout(700);
  await h.tipp(`[...${R}.querySelectorAll('.add .och')].find((x) => x.textContent.includes('Fällig'))`); await h.p.waitForTimeout(300);
  await h.tipp(`[...${R}.querySelectorAll('.omen > *')].find((x) => x.textContent.includes('Datum auswählen'))`); await h.bis(`${R}.querySelector('.kal')`); await h.tastatur(false); await h.p.waitForTimeout(600);
  await h.tipp(`${R}.querySelector('.kal .kk').lastElementChild`); await h.tipp(`${R}.querySelector('.kal .kt button')`); await h.bis('!!__k()._addFaellig'); assert.equal(await h.wert('__k()._feld.offen'), true);
  await h.tastatur(true); await h.p.waitForTimeout(1500); await h.tastatur(false); await h.bis('!__k()._feld.offen', 'ohne Kalender geht es weiter zu');
});

mit('Neue Aufgabe in „Mein Tag“: Auswahl der Liste lässt sich mit offener Tastatur rollen, Wischen wählt nichts', async (h) => {
  const menue = `${R}.querySelector('.add .omen')`; const chip = `${R}.querySelector('.add .och')`; const eintrag = (n) => `[...${menue}.children].find((x) => x.textContent === '${n}')`;
  const offen = () => h.wert(`getComputedStyle(${menue}).display !== 'none'`); const fokus = () => h.wert('__k()._addInp.getRootNode().activeElement === __k()._addInp');
  await h.tipp(`${R}.querySelector('.fab')`); await h.p.waitForTimeout(60); await h.tastatur(true); await h.p.waitForTimeout(900); await h.p.keyboard.type('Fenster putzen');
  await h.tipp(chip); await h.p.waitForTimeout(200); assert.equal(await offen(), true);
  const o = await h.wert(`__ort(${menue})`); assert.ok(o.y >= 0 && o.unten <= await h.wert(`__ort(${chip}).y`), `ganz auf dem Schirm (${o.y})`);
  await h.ziehen(eintrag('Liste 5'), -200); await h.p.waitForTimeout(600);
  assert.ok(await h.wert(`${menue}.scrollTop`) > 100, 'rollt mit dem Finger'); assert.equal(await offen(), true); assert.equal(await h.wert('__k()._addZiel()'), 'Aufgaben', 'Wischen wählt nichts');
  assert.equal(await fokus(), true, 'die Tastatur bleibt offen');
  await h.ziehen(menue, -500); await h.p.waitForTimeout(800); assert.ok(await h.wert(`${menue}.scrollTop + ${menue}.clientHeight >= ${menue}.scrollHeight - 1`), 'bis zum Ende');
  await h.ziehen(menue, 500); await h.p.waitForTimeout(800); assert.equal(await h.wert(`${menue}.scrollTop`), 0, 'und zurück'); assert.equal(await offen(), true);
  await h.ziehen(menue, -500); await h.p.waitForTimeout(800); await h.tipp(eintrag('Liste 14')); await h.bis("__k()._addZiel() === 'Liste 14'"); assert.equal(await offen(), false); assert.equal(await fokus(), true);
  await h.p.keyboard.press('Enter'); await h.bis("JSON.parse(localStorage.getItem('test-ha')).listen['todo.anna'].some((i) => i.summary === 'Fenster putzen' && i.description.includes('Liste 14'))");
}, { daten: () => { const d = testdaten().listen; d['todo.anna'].unshift({ uid: 'm', summary: '⚙ Listen', status: 'completed', description: JSON.stringify(['Aufgaben', ...Array.from({ length: 14 }, (_, i) => `Liste ${i + 1}`)]) }); return { listen: d }; } });

mit('Laden und Abteilung im Einkauf: Blatt von unten statt Systemdialog', async (h) => {
  const E = '__ek()'; const wahl = `${E}.querySelector('.wahl')`; const feld = (i) => `${E}.querySelectorAll('.ed .wahlk')[${i}]`; const art = async () => (await h.liste('todo.ek')).find((i) => i.uid === 'e2');
  await h.p.evaluate(() => { const s = JSON.parse(localStorage.getItem('test-ha')); const a = s.states['sensor.t'].attributes; a.stores.push({ n: 'Drogerie', w: [], a: ['Bad / Pflege', 'Milchprodukte'] }); a.shops.Drogerie = ['Bad / Pflege', 'Milchprodukte']; localStorage.setItem('test-ha', JSON.stringify(s)); });
  await h.oeffnen(); await h.live(); await h.p.waitForTimeout(1200); await h.tipp(knopf('Einkauf')); await h.bis(`${E} && ${E}.querySelectorAll('.it').length === 3`); await h.p.waitForTimeout(700);
  await h.tipp(`${zeile(E, '.it', 'Milch')}.querySelector('.mehr')`); await h.bis(feld(1)); await h.p.waitForTimeout(600);
  const [l, a] = [await h.wert(`__ort(${feld(0)})`), await h.wert(`__ort(${E}.querySelector('.ed .nin'))`)]; assert.equal(Math.round(l.unten - l.y), Math.round(a.unten - a.y), 'so hoch wie die anderen Felder');
  if (process.env.BILD) await h.p.screenshot({ path: `${process.env.BILD}-artikel.png` });
  for (const i of [1, 0]) { // der neue Laden zuletzt: Der Artikel steht danach unter dem anderen Reiter
    const vorher = JSON.stringify(await art()); await h.tipp(feld(i)); await h.bis(wahl); await h.p.waitForTimeout(450);
    const o = await h.wert(`__ort(${wahl})`); assert.ok(o.x === 0 && o.w === 412 && Math.abs(o.unten - 870) < 1, `unten ${JSON.stringify(o)}`);
    assert.ok(await h.wert(`(() => { const b = [...${wahl}.querySelectorAll('.wo')].pop(); const r = b.getBoundingClientRect(); return b.getRootNode().elementFromPoint(r.x + 40, r.y + r.height / 2)?.closest('.wo') === b; })()`), 'nichts liegt darüber');
    if (process.env.BILD) await h.p.screenshot({ path: `${process.env.BILD}-${i}.png` });
    const ziel = `[...${wahl}.querySelectorAll('.wo:not(.an)')][0]`; const name = (await h.wert(`${ziel}.textContent`)).trim(); await h.tipp(ziel); await h.bis(`!${wahl}`);
    if (i) await h.bis(`${feld(i)} && ${feld(i)}.textContent.trim() === ${JSON.stringify(name)}`, name); for (let n = 0; n < 50 && JSON.stringify(await art()) === vorher; n++) await h.p.waitForTimeout(100);
    assert.notEqual(JSON.stringify(await art()), vorher, 'gespeichert'); await h.p.waitForTimeout(500);
  }
  // Einkaufsmodus: Laden wechseln
  await h.wert(`${E}.host._modus(true)`); await h.bis(`${E}.querySelector('.lkopf .wahlk')`); await h.p.waitForTimeout(500); if (process.env.BILD) await h.p.screenshot({ path: `${process.env.BILD}-modus.png` });
  await h.tipp(`${E}.querySelector('.lkopf .wahlk')`); await h.bis(wahl); await h.p.waitForTimeout(450); const ziel = `[...${wahl}.querySelectorAll('.wo:not(.an)')][0]`; const name = (await h.wert(`${ziel}.textContent`)).trim();
  await h.tipp(ziel); await h.bis(`!${wahl} && ${E}.querySelector('.lkopf .wahlk').textContent.trim() === ${JSON.stringify(name)}`);
});

for (const fenster of ['Tastatur liegt über der Seite', 'Android verkleinert das Fenster']) mit(`Tastatur: Felder auf ganzen Seiten rollen darüber (${fenster})`, async (h) => {
  const klein = fenster.startsWith('Android'); const G = `${R}.querySelector('.gz')`; const rand = 870 - TASTATUR;
  const tastatur = async (auf) => { if (klein) await h.p.setViewportSize({ width: 412, height: auf ? rand : 870 }); else await h.tastatur(auf); };
  const frei = (el, was) => h.bis(`(() => { const o = __ort(${el}); return o.y >= 0 && o.unten <= ${rand} - 8; })()`, `${was} ist über der Tastatur zu sehen`);
  const setzen = (f) => h.p.evaluate((g) => { const s = JSON.parse(localStorage.getItem('test-ha')); new Function('s', g)(s); localStorage.setItem('test-ha', JSON.stringify(s)); }, f);
  // Läden bearbeiten: neue Abteilung weit unten, danach bei offener Tastatur ein anderes Feld
  const led = (platz) => `[...__ek().querySelectorAll('.led input')].find((i) => i.placeholder === '${platz}')`;
  await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length === 3"); await h.wert("(() => { const e = __ek().host; e._laedenUmschalten(); e._lOffen = 'Markt'; e._zeichnen(); })()"); await h.bis(led('+ Abteilung')); await h.p.waitForTimeout(400);
  await h.wert(`${led('+ Abteilung')}.focus({ preventScroll: true })`); await tastatur(true); await frei(led('+ Abteilung'), 'die Abteilung'); await h.p.waitForTimeout(600);
  await h.wert(`${led('Name der Liste')}.focus({ preventScroll: true })`); await frei(led('Name der Liste'), 'der Name der Liste');
  await h.wert(`${led('Name der Liste')}.blur()`); await tastatur(false); await h.p.waitForTimeout(400);
  // Einrichten: „Wer bist du?“ mit dem Namen unter den vorhandenen Personen
  await setzen("['Ben', 'Carla', 'Dora'].forEach((n) => { const e = `person.${n.toLowerCase()}`; s.states[e] = { entity_id: e, state: 'home', attributes: { friendly_name: n }, last_changed: '', last_updated: '' }; }); s.user = { id: 'u9', name: 'Emil', is_admin: true }");
  const name = `${G}.querySelector('input')`; await h.oeffnen(); await h.bis(`__wo() === 'live' && ${name}`, 'die Frage nach dem Namen'); await h.p.waitForTimeout(1200);
  await h.tipp(name); await h.bis(`${R}.activeElement === ${name}`); await tastatur(true); await frei(name, 'der Name');
  // Von Hand weiterrollen bleibt, auch wenn die App ihre Höhe jede Sekunde wieder meldet; bis zum letzten Knopf ist Platz
  await h.p.waitForTimeout(600); await h.wert('__k().parentNode.scrollTop = 1e6'); const unten = await h.wert('__k().parentNode.scrollTop'); await h.p.waitForTimeout(1500);
  assert.equal(await h.wert('__k().parentNode.scrollTop'), unten); await frei(`[...${G}.querySelectorAll('.nlb')].pop()`, 'der letzte Knopf');
  await h.wert(`${name}.blur()`); await tastatur(false); await h.bis("__k().style.paddingBottom === ''", 'der Platz unten ist wieder weg');
  // Alexa: die E-Mail
  await setzen("s.user = { id: 'u1', name: 'Anna', is_admin: true }; const leer = { set_up: false, lists: [] }; s.einr = { voice: { alexa_devices: { ...leer, possible: true, renew: null, code: null }, google_tasks: leer, shopping_list: leer } }");
  const mail = `${G}.querySelector('input[name=username]')`; await h.oeffnen(); await h.bis("__wo() === 'live' && __k()._person()"); await h.p.waitForTimeout(800); await h.wert("__k()._einAuf({ art: 'ei-liste', was: 'alexa_devices' })"); await h.bis(mail); await h.p.waitForTimeout(300);
  await h.tipp(mail); await tastatur(true); await frei(mail, 'die E-Mail'); await h.wert('__k().parentNode.scrollTop = 1e6'); await frei(`[...${G}.querySelectorAll('.nlb')].pop()`, 'Verbinden');
  if (process.env.BILD) await h.p.screenshot({ path: `${process.env.BILD}-${klein}.png` });
});

mit('Farbe im Manifest: jedes Handy fragt mit der Fläche, die es gerade zeigt, auch nach dem nächsten Start', async (h) => {
  const link = "document.querySelector('link[rel=manifest]').getAttribute('href')"; const flaeche = (hell) => h.p.evaluate((x) => { const w = document.querySelector('iframe#live').contentWindow; const k = __k(); k.hass = { ...k._hass, themes: { darkMode: !x } }; return w.location.pathname; }, hell);
  const soll = "'/todo_app/manifest.webmanifest?color=' + getComputedStyle(document.documentElement).getPropertyValue('--fl').trim().slice(1)";
  await h.bis(`${link} === ${soll}`); const dunkel = await h.wert(link);
  await flaeche(true); await h.bis(`${link} !== '${dunkel}' && ${link} === ${soll}`); const hell = await h.wert(link);
  assert.ok(parseInt(hell.slice(-6, -4), 16) > 200, `helle Fläche (${hell})`);
  // Festhalten, sobald die Seite steht: Etwas später meldet die Live-Karte wieder die dunkle Fläche, das ist richtig so
  await h.p.addInitScript(() => { if (window.top !== window) return; const o = new MutationObserver(() => { if (!document.body) return; o.disconnect(); window.__ersteFarbe = document.querySelector('link[rel=manifest]').getAttribute('href'); }); o.observe(document, { childList: true, subtree: true }); });
  await h.p.reload({ waitUntil: 'commit' }); await h.p.waitForFunction(() => window.__ersteFarbe); assert.equal(await h.wert('window.__ersteFarbe'), hell, 'schon beim ersten Anstrich');
});

mit('Tastatur: lange Notiz zeigt die Schreibmarke und bleibt beim Weiterrollen stehen, „Wartet auf“ liegt unter dem Griff', async (h) => {
  const det = `${R}.querySelector('.det')`; const notiz = `${det}.querySelector('.nvor')`; const rand = 870 - TASTATUR;
  await h.p.evaluate(() => { const s = JSON.parse(localStorage.getItem('test-ha')); const a = s.listen['todo.anna'][0]; a.description = '⚙ ' + JSON.stringify({ ...JSON.parse(a.description.slice(1)), no: `${'Zeile\n'.repeat(40)}Ende` }); localStorage.setItem('test-ha', JSON.stringify(s)); });
  await h.oeffnen(); await h.live(); await h.p.waitForTimeout(1200);
  await h.tipp(zeile(R, '.haupt .t', 'Reifen')); await h.bis(det); await h.p.waitForTimeout(600);
  // Letzte Zeile antippen: Die Tastatur kommt, die Zeile bleibt zu sehen
  await h.wert(`${notiz}.scrollIntoView({ block: 'end' })`); await h.p.waitForTimeout(200); const o = await h.wert(`__ort(${notiz})`); await h.p.touchscreen.tap(100, o.unten - 20);
  await h.bis(`${R}.activeElement === ${notiz}`); await h.tastatur(true);
  const letzte = `(() => { const n = ${notiz}; const r = n.ownerDocument.createRange(); r.selectNodeContents(n); const l = [...r.getClientRects()].pop(); return l.bottom + __ort(n).y - n.getBoundingClientRect().y; })()`;
  await h.p.waitForTimeout(1500); const y = await h.wert(letzte); assert.ok(y > 120 && y <= rand, `Schreibmarke bei ${Math.round(y)}, Tastatur ab ${rand}`);
  // Von Hand nach oben gerollt: Die Meldung der App jede Sekunde zieht nicht zurück
  await h.wert(`${det}.scrollTop -= 250`); const t = await h.wert(`${det}.scrollTop`); await h.p.waitForTimeout(2300); assert.equal(await h.wert(`${det}.scrollTop`), t, 'das Blatt springt nicht zurück');
  await h.wert(`${notiz}.blur()`); await h.tastatur(false); await h.p.waitForTimeout(500);
  const such = `${det}.querySelector('input.abs')`; await h.wert(`${such}.scrollIntoView({ block: 'center' })`); await h.tipp(such); await h.tastatur(true); await h.p.waitForTimeout(1500);
  const lage = await h.wert(`[__ort(${such}).y, __ort(${det}.querySelector('.dhandle')).unten]`); assert.ok(lage[0] >= lage[1], `Feld bei ${lage[0]}, Griffstreifen bis ${lage[1]}`);
});

const eintrag = (uid, n, m) => ({ uid, summary: n, status: 'needs_action', description: '⚙ ' + JSON.stringify({ s: 'Offen', sub: [], no: '', c: '2026-12-01T10:00:00Z', cp: 'person.anna', ...m }) });
const merker = (l) => ({ uid: 'mk', summary: '⚙ Listen', status: 'completed', description: JSON.stringify(l) });
const tagHeute = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const listenDazu = (l) => () => ({ listen: { 'todo.anna': [eintrag('h', 'Heute', { l: 'Aufgaben', day: tagHeute() })], 'todo.ek': [], 'todo.hist': [], 'todo.geteilt': [], ...l } });

mit('Liste löschen: Was andere inzwischen verschoben haben, bleibt, für Neues wird noch einmal gefragt', async (h) => {
  const rot = `${R}.querySelector('.nlb.rot')`; const da = async () => (await h.liste('todo.geteilt')).filter((i) => i.uid !== 'mk').map((i) => i.summary);
  const vonBen = (dienst, d) => h.p.evaluate(([s, x]) => document.querySelector('iframe#live').contentDocument.querySelector('home-assistant').hass.callService('todo', s, { entity_id: 'todo.geteilt', ...x }), [dienst, d]);
  await h.wert(`(() => { const k = __k(); k._sicht = k._listMenue = 'g:Garten'; k._zeichnen(); })()`); await h.bis(`!!${rot}`); await h.wert(`${rot}.click()`);
  await vonBen('update_item', { item: 't1', description: eintrag('', '', { l: 'Haus' }).description }); await vonBen('add_item', { item: 'Neu', description: eintrag('', '', { l: 'Garten' }).description });
  await h.bis(`__k()._aufgaben().some((x) => x.it.summary === 'Neu')`);
  await h.wert(`${rot}.click()`); await h.p.waitForTimeout(300);
  assert.deepEqual((await da()).sort(), ['Hecke', 'Neu', 'Rasen'], 'erst noch einmal fragen'); assert.ok(await h.wert(`${rot}.classList.contains('an')`));
  await h.wert(`${rot}.click()`); await h.bis(`JSON.parse(localStorage.getItem('test-ha')).listen['todo.geteilt'].length === 2`);
  assert.deepEqual(await da(), ['Rasen']);
}, { daten: listenDazu({ 'todo.geteilt': [merker([{ n: 'Garten', p: ['person.anna'] }, { n: 'Haus', p: ['person.anna'] }]), eintrag('t1', 'Rasen', { l: 'Garten' }), eintrag('t2', 'Hecke', { l: 'Garten' })] }) });

mit('Neue geteilte Liste: Ist der Name vergeben, sagt die Seite es und legt nichts an', async (h) => {
  const ok = `${R}.querySelector('.nl .nlk .nlb.an')`;
  await h.wert(`(() => { const k = __k(); k._neuOffen = true; k._neuName = 'Geschenke'; k._neuMit = new Set(['person.ben']); k._zeichnen(); })()`); await h.bis(`!!${ok}`);
  assert.equal(await h.wert(`${ok}.disabled`), true); assert.match(await h.wert(`${R}.querySelector('.nl .nlh').textContent`), /gibt es schon/);
}, { daten: listenDazu({ 'todo.geteilt': [merker([{ n: 'Geschenke', p: ['person.ben'] }])] }) });

mit('Einkauf: Artikel für jemanden, der nicht mehr dabei ist, steht in der Liste', async (h) => {
  await h.tipp(knopf('Einkauf')); await h.bis("__ek().querySelectorAll('.it').length === 2");
}, { daten: listenDazu({ 'todo.ek': [['e1', 'Milch', ''], ['e2', 'Bier', 'person.weg']].map(([u2, n, p]) => ({ uid: u2, summary: n, status: 'needs_action', description: '⚙ ' + JSON.stringify({ n, l: 'Markt', a: 'Milchprodukte', p }) })) }) });

mit('Englisch: Die erste Liste heißt überall „Tasks“, auch in der Einladung; in den Daten bleibt ihr Name', async (h) => {
  const LE = `${R}.querySelector('.le')`; const HH = `${R}.querySelector('.hh')`; const taste = (wo, t) => `[...${wo}.querySelectorAll('.nlb, .teiz')].find((b) => (b.querySelector('.tt span') || b).textContent === '${t}')`;
  await h.p.evaluate(() => { const s = JSON.parse(localStorage.getItem('test-ha')); Object.assign(s.states['sensor.t'].attributes, { share: 2, persons: ['person.anna'], households: [], invites: [] }); localStorage.setItem('test-ha', JSON.stringify(s)); localStorage.setItem('selectedLanguage', '"en"'); });
  await h.p.addInitScript(() => { try { localStorage.setItem('selectedLanguage', '"en"'); } catch (e) { /* Rahmen ohne Speicher */ } });
  await h.oeffnen(); await h.live(); await h.p.waitForTimeout(1200);
  await h.wert("(() => { const k = __k(); k._sicht = 'Aufgaben'; k._zeichnen(); })()"); await h.bis("__k()._el.abt.getAttribute('aria-label') === 'Tasks, Edit list'");
  await h.wert("(() => { const k = __k(); k._listMenue = 'Aufgaben'; k._zeichnen(); })()"); await h.bis(LE);
  assert.equal(await h.wert(`${LE}.querySelector('.nlf input').value`), 'Tasks'); assert.equal(await h.wert(`${LE}._neu`), 'Aufgaben', 'nur gezeigt, nicht umbenannt'); assert.ok(await h.wert(`${taste(LE, 'Save')}.disabled`));
  await druck(h, wz('Share')); await h.bis(`${blatt} && !/[äöüß]|Haushalt/.test(${blatt}.textContent)`); await druck(h, stufe('Invite a household')); await h.bis(HH); const text = await h.wert(`${HH}.textContent`); assert.ok(text.includes('"Tasks"') && !text.includes('Aufgaben'), text);
}, { daten: { sprache: 'en' } });

mit('App installieren: iPhone, iPad und Mac bekommen ihre eigene Anleitung', async (h) => {
  const seite = (ua, finger) => h.wert(`(() => { const k = __k(); const w = k.ownerDocument.defaultView; k._config = { ...k._config, app_url: 'https://ha.test/todo_app/app/index.html' };
    for (const n of [w.navigator, navigator]) { Object.defineProperty(n, 'userAgent', { value: '${ua}', configurable: true }); Object.defineProperty(n, 'maxTouchPoints', { value: ${finger}, configurable: true }); }
    return k._eiApp().map((e) => e.textContent).join(' '); })()`);
  const safari = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
  for (const [ua, finger, da, weg] of [['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari', 5, 'Home-Bildschirm', 'Dock'], [safari, 5, 'Home-Bildschirm', 'Dock'], [safari, 0, 'Zum Dock hinzufügen', 'Home-Bildschirm'],
    ['Mozilla/5.0 (Macintosh) Chrome/140.0 Safari/537.36', 0, 'Auf diesem Computer installieren', 'Dock'], ['Mozilla/5.0 (Windows NT 10.0) Chrome/140.0', 0, 'Auf diesem Computer installieren', 'Dock']]) {
    const t = await seite(ua, finger); assert.ok(t.includes(da) && !t.includes(weg), `${ua}: ${t}`);
  }
});

mit('App installieren im WLAN ohne https: die Adresse von Nabu Casa kommt von Home Assistant', async (h) => {
  const ANDROID = 'Mozilla/5.0 (Linux; Android 17; Pixel 11) Chrome/150'; const CASA = 'https://abc.ui.nabu.casa'; const APP = `${CASA}/todo_app/app/index.html`;
  await h.p.addInitScript((ua) => Object.defineProperty(navigator, 'userAgent', { get: () => localStorage.getItem('test-ua') || ua }), ANDROID);
  const start = async (url, ua) => { await h.p.evaluate(([u, a]) => { localStorage.setItem('test-url', JSON.stringify(u)); localStorage.setItem('test-ua', a); }, [url, ua]); await h.oeffnen(); await h.live(); await h.wert("__k()._einAuf({ art: 'ei-app' })"); };
  const S = '__k().shadowRoot'; const links = `[...${S}.querySelectorAll('a.nlb')].map((a) => [a.textContent, a.href])`; const text = `${S}.textContent`;
  await start({ internal: 'http://192.168.1.2:8123', external: CASA, cloud: CASA }, ANDROID);
  await h.bis(`${links}.length === 1`); assert.deepEqual(await h.wert(links), [['Als App installieren', APP]]); assert.ok(!(await h.wert(text)).includes('Adresse mit https'));
  // Extern eingetragen, aber ohne https: dann die von Nabu Casa
  await start({ internal: null, external: 'http://zuhause.test', cloud: CASA }, 'Mozilla/5.0 (Windows NT 10.0) Chrome/140.0');
  await h.bis(`${links}.length === 1`); assert.deepEqual(await h.wert(links), [['Auf diesem Computer installieren', `${APP}?installieren=`]]);
  await start({ internal: null, external: null, cloud: CASA }, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari');
  await h.bis(`${text}.includes('${APP}')`);
  // Keine https-Adresse, oder Home Assistant verrät sie nicht (ältere Version, kein Administrator): der Hinweis bleibt
  for (const u of [{ internal: 'http://192.168.1.2:8123', external: null, cloud: null }, null]) { await start(u, ANDROID); await h.bis(`${text}.includes('Dafür braucht Home Assistant eine Adresse mit https')`); assert.deepEqual(await h.wert(links), []); }
});

mit('Vorlesen und große Schrift: Fortschritt und Datumsfelder haben Namen, die zwei Texte im Balken stoßen nicht aneinander', async (h) => {
  const f = `${R}.querySelector('.fort')`; assert.deepEqual(await h.wert(`['aria-label', 'aria-valuetext'].map((a) => ${f}.getAttribute(a))`), ['Fortschritt', `${await h.wert(`${f}.getAttribute('aria-valuenow')`)} von ${await h.wert(`${f}.getAttribute('aria-valuemax')`)} erledigt`]);
  assert.deepEqual(await h.wert(`[...${R}.querySelectorAll('input[type=date], input[type=datetime-local]')].filter((i) => !i.getAttribute('aria-label')).length`), 0);
  const lage = () => h.wert(`(() => { const [a, b] = ['.fz b span', '.fz .rest'].map((s) => ${f}.querySelector(s).getBoundingClientRect()); return { gleich: Math.abs(a.bottom - b.bottom) < 12, frei: b.left - a.right >= 8 || b.top >= a.bottom - 2, drin: b.right <= ${f}.getBoundingClientRect().right }; })()`);
  assert.deepEqual(await lage(), { gleich: true, frei: true, drin: true }, 'sonst wie bisher eine Zeile');
  await h.wert(`(() => { ${f}.style.width = '200px'; ${f}.querySelector('b').style.fontSize = '24px'; })()`); assert.deepEqual(await lage(), { gleich: false, frei: true, drin: true });
});

mit('Falsch bearbeitete Einträge: die App zeichnet trotzdem und lässt weg, was nicht stimmt', async (h) => {
  assert.deepEqual(h.fehler, []);
  await h.wert(`(() => { const k = __k(); k._sicht = 'Aufgaben'; k._zeichnen(); })()`);
  await h.bis(`${R}.textContent.includes('Kaputt 5') && ${R}.textContent.includes('Heil')`);
  for (const uid of ['k0', 'k1', 'k2', 'k3', 'k4', 'k5']) await h.wert(`(() => { const k = __k(); k._sel = '${uid}'; k._zeichnen(); })()`);
  assert.ok(!(await h.wert(`${R}.textContent`)).includes('Invalid Date')); assert.deepEqual(h.fehler, []);
}, { daten: () => {
  const e = (uid, summary, m) => ({ uid, summary, status: 'needs_action', description: '⚙ ' + JSON.stringify(m) });
  const falsch = [{ l: 5, sub: 'x', nach: 'y', f: 'z' }, { l: ['a'], sub: [1, null, ['gut', 0]], f: [null, 3], dy: 'x' }, [], { no: { a: 1 }, rr: 'x', mo: 4 }, { l: '', d: '2026-13-45', r: 'quatsch', day: 7 }, 'text'];
  return { listen: { 'todo.anna': [{ uid: 'm', summary: '⚙ Listen', status: 'completed', description: '["Aufgaben",7,null]' }, ...falsch.map((m, i) => e('k' + i, 'Kaputt ' + i, m)), e('h', 'Heil', { l: 'Aufgaben', day: new Date().toLocaleDateString('sv') })],
    'todo.ek': [e('e1', 'Milch', { n: 7, q: 5, l: {}, a: null })], 'todo.hist': [], 'todo.geteilt': [] } };
} });

// Der Griff steht in jeder Zeile ganz rechts, mit und ohne Person; am PC erscheint er erst beim Drüberfahren
for (const maus of [false, true]) {
  mit(`Griff rechts neben dem Profilbild, ${maus ? 'PC' : 'Handy'}`, async (h) => {
    const lage = (w, art, n) => h.wert(`(() => { const z = ${zeile(w, art, n)}; const l = (s) => { const e = z.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), o: getComputedStyle(e).opacity }; }; return { bild: l('.av'), griff: l('.griff, .mehr'), sonne: l('.sonne.an') }; })()`);
    const pruefen = async (w, art, mitBild, ohne) => {
      await h.bis(zeile(w, art, mitBild)); const a = await lage(w, art, mitBild); const b = await lage(w, art, ohne);
      assert.ok(a.bild && !b.bild, 'nur eine Zeile hat ein Profilbild'); assert.ok(a.bild.l < a.griff.l, `Bild links vom Griff: ${JSON.stringify(a)}`); assert.equal(a.griff.l, b.griff.l, 'Griffe stehen untereinander');
      if (a.sonne) assert.ok(a.sonne.l < a.griff.l, 'Sonne links vom Griff');
      if (!maus) return;
      assert.equal(a.griff.o, '0'); const o = await h.wert(`__ort(${zeile(w, art, mitBild)})`); await h.p.mouse.move(o.x + o.w / 2, o.y + o.h / 2); await h.p.waitForTimeout(300);
      const c = await lage(w, art, mitBild); assert.equal(c.griff.o, '1', 'Griff beim Drüberfahren'); assert.deepEqual([c.bild, c.griff.l], [a.bild, a.griff.l], 'nichts verrutscht');
    };
    await h.wert(`${zeile(R, '.li', 'Haushalt')}.click()`); await h.p.waitForTimeout(700); await pruefen(R, '.haupt .t', 'Müll', 'Keller');
    await h.wert(`${zeile(R, '.li', 'Einkauf')}.click()`); await h.p.waitForTimeout(700); await pruefen('__ek()', '.liste .it', 'Äpfel', 'Birnen');
  }, { maus, daten: () => {
    const e = (uid, summary, m) => ({ uid, summary, status: 'needs_action', description: '⚙ ' + JSON.stringify({ s: 'Offen', sub: [], c: '2026-01-05T10:00:00Z', ...m }) }); const persons = ['person.anna', 'person.ben'];
    const st = (id, state, attributes) => [id, { entity_id: id, state, attributes, last_changed: '', last_updated: '' }]; const a = ['Obst & Gemüse', 'Sonstiges'];
    return {
      states: Object.fromEntries([st('person.anna', 'home', { friendly_name: 'Anna', user_id: 'u1' }), st('person.ben', 'home', { friendly_name: 'Ben', user_id: 'u2' }), st('todo.ek', '0', {}), st('todo.hist', '0', {}), st('todo.geteilt', '0', {}), st('todo.anna', '0', {}),
        st('sensor.t', '0', { stores: [{ n: 'Markt', w: ['markt'], a }], shops: { Markt: a }, default: 'Markt', emoji: '', persons, no_push: [], lists: { shopping: 'todo.ek', history: 'todo.hist', shared: 'todo.geteilt', persons: { 'person.anna': 'todo.anna' } }, repeat: 1, assign: 1, share: 2, setup: 'done' })]),
      listen: { 'todo.anna': [e('a1', 'Steuer', { l: 'Aufgaben', day: new Date().toLocaleDateString('sv') })], 'todo.hist': [], 'todo.ek': [e('e1', 'Äpfel', { n: 'Äpfel', l: 'Markt', a: a[0], p: 'person.ben' }), e('e2', 'Birnen', { n: 'Birnen', l: 'Markt', a: a[0] })],
        'todo.geteilt': [{ uid: 'g0', summary: '⚙ Listen', status: 'completed', description: JSON.stringify([{ n: 'Haushalt', p: persons }]) }, e('g1', 'Müll', { l: 'Haushalt', p: 'person.ben', dy: { 'person.anna': new Date().toLocaleDateString('sv') } }), e('g2', 'Keller', { l: 'Haushalt' })] },
    };
  } });
}

mit('Aus einer Benachrichtigung: Die App springt an die richtige Stelle, eine Einladung wartet auf die Live-Seite', async (h) => {
  const seite = new URL('/todo_app/app/index.html', h.p.url()).href; const da = () => h.bis("__wo() === 'live' && __k() && __k()._sicht"); // auch ohne Aufgaben in der Ansicht
  await h.p.goto(`${seite}?statistik=listen&monat=2026-11`); await h.bis("__k() && __k()._sicht === 'Statistik'"); await da();
  const h0 = new Date(); assert.deepEqual(await h.wert('[__k()._sicht, __k()._stTab, __k()._stArt, __k()._stVers]'), ['Statistik', 'listen', 'monat', Math.min(0, 2026 * 12 + 10 - h0.getFullYear() * 12 - h0.getMonth())]);
  assert.equal(await h.wert('location.search'), '', 'Neuladen springt nicht wieder dorthin');
  await h.p.goto(`${seite}?einkauf=`); await h.bis("__k() && __k()._sicht === 'Einkauf'"); await da(); assert.equal(await h.wert('__k()._sicht'), 'Einkauf');
  await h.p.goto(`${seite}?liste=Garten`); await da(); assert.equal(await h.wert('__k()._sicht'), 'g:Garten');
  await h.wert("(() => { const s = JSON.parse(localStorage.getItem('test-ha')); s.states['sensor.t'].attributes.households = []; localStorage.setItem('test-ha', JSON.stringify(s)); localStorage.setItem('test-antworten', JSON.stringify({ open_invitation: { household: 'box1', name: 'Haus am See', offers: [{ id: 'abababababababab', name: 'Garten', count: 4, by: 'Peter' }] } })); })()");
  await h.p.goto(`${seite}?einladung=${'A'.repeat(43)}`); await da(); await h.bis(`(${R}.querySelector('.hh') || {}).textContent?.includes('Peter teilt „Garten“ mit dir')`); assert.equal(await h.wert('location.search'), '');
});

mit('Installierte App auf Android meldet ihre Adresse einmal je Start, im Browser nicht', async (h) => {
  const gemeldet = () => h.wert("(JSON.parse(localStorage.getItem('test-rufe') || '[]')).filter((r) => r[0] === 'todo_app/app_opened').map((r) => r[1])");
  await h.live(); await h.p.waitForTimeout(500); assert.deepEqual(await gemeldet(), []);
  await h.p.addInitScript(() => {
    const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (q === '(display-mode: standalone)' ? { matches: true, addEventListener() {} } : mm(q));
    Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (Linux; Android 17; Pixel 11) Chrome/150' });
  });
  await h.oeffnen(); await h.live(); await h.p.waitForTimeout(800); assert.deepEqual(await gemeldet(), [{ url: new URL(h.p.url()).origin }]);
});

mit('Notiz: Kopieren nimmt Nummern, Kästchen und Adressen mit, Links heißen wie die Seite', async (h) => {
  await h.p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await h.wert(`${zeile(R, '.haupt .t', 'Reifen')}.querySelector('.tt').click()`); const n = `${R}.querySelector('.det .nvor')`; await h.bis(n); await h.p.waitForTimeout(500);
  const auswahl = `${n}.ownerDocument.getSelection()`; const li = (i) => `${n}.querySelectorAll('li')[${i}].firstChild`;
  assert.equal(await h.wert(`[...${n}.querySelectorAll('a')].map((a) => a.textContent + ' ' + a.getAttribute('href')).join('|')`), 'Meinebackwelt https://meinebackwelt.de/Rezepte|Oma https://x.de/1');
  await h.wert(`(() => { ${n}.click(); ${n}.focus(); })()`); await h.bis(`${n}.isContentEditable`);
  const kopie = async (taste, ...von) => { await h.wert(`${auswahl}.setBaseAndExtent(${von.join(', ')})`); await h.p.keyboard.press(`Control+${taste}`); await h.p.waitForTimeout(150); return h.p.evaluate(() => navigator.clipboard.readText()); };
  assert.equal(await kopie('C', li(0), 0, li(0), 2), 'Me', 'Teil einer Zeile bleibt, wie er ist');
  assert.equal(await kopie('C', li(1), 0, `${n}.lastChild.lastChild.firstChild`, 3), '2. Hefe\n☐ Papier\n☑ Form\nhttps://meinebackwelt.de/Rezepte und Oma (https://x.de/1)');
  assert.equal(await kopie('X', li(0), 0, li(1), 4), '1. Mehl\n2. Hefe'); assert.ok(!(await h.wert(`${n}.textContent`)).includes('Hefe'));
  await h.p.evaluate(() => navigator.clipboard.writeText('☐ eins\n☑ zwei')); await h.wert(`(() => { ${auswahl}.selectAllChildren(${n}); })()`); await h.p.keyboard.press('Control+V');
  await h.bis(`${n}.querySelectorAll('li.nck').length === 2 && ${n}.querySelectorAll('li.nck.an').length === 1`, '☐ und ☑ werden Kästchen');
}, { daten: () => { const t = testdaten(); t.listen['todo.anna'][0] = aufgabe('a1', 'Reifen wechseln', { day: new Date().toLocaleDateString('sv'), no: '1. Mehl\n2. Hefe\n- [ ] Papier\n- [x] Form\n[Link](https://meinebackwelt.de/Rezepte) und [Oma](https://x.de/1)' }); return { listen: t.listen }; } });

// Wie Android es macht: Teilen ruft die Adresse aus dem Manifest mit der Datei auf, der Service Worker nimmt sie an
const teilen = async (h, ...namen) => {
  await h.p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(async () => { await h.oeffnen(); await h.p.waitForFunction(() => navigator.serviceWorker.controller); });
  await Promise.all([h.p.waitForNavigation({ url: /geteilt=/ }), h.p.evaluate((l) => {
    const f = document.createElement('form'); f.method = 'POST'; f.enctype = 'multipart/form-data'; f.action = '/todo_app/app/teilen'; const i = document.createElement('input'); i.type = 'file'; i.name = 'dateien'; i.multiple = true;
    const d = new DataTransfer(); l.forEach((n) => d.items.add(new File([`Inhalt ${n}`], n, { type: 'application/pdf' }))); i.files = d.files; f.append(i); document.body.append(f); f.submit();
  }, namen)]);
};
const abgelegt = "caches.has('todo-app-geteilt')";

mit('Scan aus einer anderen App geteilt: Das Blatt fragt nach der Aufgabe, zuletzt geöffnete zuerst, und hängt ihn an', async (h) => {
  await h.wert(`${zeile(R, '.haupt .t', 'Geschenk')}.querySelector('.tt').click()`); await h.bis(`${R}.querySelector('.det')`);
  const vorher = u.hochgeladen.length; await teilen(h, 'Scan_1.pdf');
  await h.bis(stufe('Geschenk bestellen')); assert.deepEqual(await h.wert(`[...${blatt}.querySelectorAll('.ab, .teiz .tt > span:first-child')].map((e) => e.textContent)`), ['Zuletzt geöffnet', 'Geschenk bestellen', 'Mein Tag', 'Reifen wechseln', 'Heizung entlüften', 'Oder', 'Andere Aufgabe', 'Neue Aufgabe']);
  assert.equal(await h.wert(`${blatt}.querySelector('p').textContent`), 'Scan_1.pdf');
  await h.p.reload(); await druck(h, stufe('Geschenk bestellen')); // Neuladen verliert die Datei nicht
  await h.bis(`${R}.querySelector('.det .titel')?.value === 'Geschenk bestellen'`);
  for (let i = 0; i < 100 && u.hochgeladen.length === vorher; i++) await h.p.waitForTimeout(100);
  assert.deepEqual(u.hochgeladen.slice(vorher), [{ task: 'a3', name: 'Scan_1.pdf', text: 'Inhalt Scan_1.pdf' }]);
  assert.equal(await h.wert('location.search'), ''); await h.p.waitForFunction(() => caches.has('todo-app-geteilt').then((x) => !x));
  await h.live(); await h.p.waitForTimeout(500); assert.equal(await h.wert(`!!${blatt}`), false, 'die Live-Seite fragt nicht noch einmal');
}, { sw: true });

mit('Geteilte Dateien: neue Aufgabe, Aufgabe aus einer Liste, Abbrechen', async (h) => {
  const vorher = u.hochgeladen.length; const neu = () => u.hochgeladen.slice(vorher).map((x) => x.name);
  await teilen(h, 'Rechnung_Heizung.pdf', 'Seite 2.pdf'); await druck(h, stufe('Neue Aufgabe'));
  await h.bis(`${R}.querySelector('.det .titel')?.value === 'Rechnung Heizung'`);
  for (let i = 0; i < 100 && neu().length < 2; i++) await h.p.waitForTimeout(100);
  const da = (await h.liste('todo.anna')).filter((i) => i.summary === 'Rechnung Heizung'); assert.equal(da.length, 1); assert.deepEqual(neu(), ['Rechnung_Heizung.pdf', 'Seite 2.pdf']); assert.ok(u.hochgeladen.slice(vorher).every((x) => x.task === da[0].uid));
  await teilen(h, 'a.pdf'); await druck(h, stufe('Andere Aufgabe'), stufe('Aufgaben')); await h.bis(`${blatt}.querySelectorAll('.teiz').length > 5`);
  await h.wert(`${blatt}.querySelector('.stuk button').click()`); await h.bis(stufe('Aufgaben')); await druck(h, stufe('Aufgaben'), stufe('Reifen wechseln')); await h.bis(`${R}.querySelector('.det .titel')?.value === 'Reifen wechseln'`);
  for (let i = 0; i < 100 && neu().length < 3; i++) await h.p.waitForTimeout(100); assert.equal(u.hochgeladen.at(-1).task, 'a1');
  await teilen(h, 'b.pdf'); await h.bis(blatt); assert.equal(await h.wert(abgelegt), true); await h.wert(`${R}.querySelector('.wahl-s').click()`);
  await h.bis(`!${blatt} && location.search === ''`); await h.p.waitForFunction(() => caches.has('todo-app-geteilt').then((x) => !x)); assert.equal(neu().length, 3);
}, { sw: true });

const vieleHeute = () => ({ listen: { ...testdaten().listen, 'todo.anna': Array.from({ length: 12 }, (_, i) => { const d = new Date(); const h = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; return aufgabe(`z${i}`, `Zeile ${i} Ende`, { day: h, mo: { d: h, p: i } }); }) } });
mit('Ohne Netz ziehen und umbenennen: „wartet“ nur an der gezogenen Aufgabe, beim Rollen bleibt der Titel lesbar, alles kommt an', async (h) => {
  const griff = (n) => `${zeile(R, '.haupt .sort', `Zeile ${n} Ende`)}.querySelector('.griff')`; const pille = `${R}.querySelector('.appbar .netz')`;
  const marken = `[...${R}.querySelectorAll('.haupt .sort')].filter((z) => z.querySelector('.sync')).map((z) => z.dataset.key).join()`;
  const schlange = "JSON.parse(localStorage.getItem('fue-off-queue') || '[]')"; const plaetze = async () => (await h.liste('todo.anna')).filter((i) => i.uid.startsWith('z')).sort((a, b) => JSON.parse(a.description.slice(1)).mo.p - JSON.parse(b.description.slice(1)).mo.p).map((i) => i.uid);
  await h.p.context().setOffline(true); await h.bis(`${pille}.innerText === 'Kein Netz'`);
  await h.ziehen(griff(5), await h.wert(`__ort(${griff(1)}).y - __ort(${griff(5)}).y - 6`), { halt: 200 });
  await h.bis(`${schlange}.length === 5`, 'alle Plätze sind gemerkt'); await h.bis(`${marken} === 'z5'`, 'nur die gezogene trägt die Marke');
  assert.equal(await h.wert(`${pille}.innerText`), 'Kein Netz · 1 wartet');
  // Gerollt steht der kleine Titel daneben und passt ganz hinein, wieder oben steht der volle Hinweis
  const titel = `${R}.querySelector('.appbar .abt')`; const rollen = (y) => h.wert(`(() => { for (let n = __k(); n; n = n.parentNode || n.host) if (n.scrollHeight > n.clientHeight + 5) n.scrollTop = ${y}; })()`);
  await rollen(250); await h.bis(`${pille}.innerText.trim() === '1' && ${titel}.innerText === 'Mein Tag' && ${titel}.scrollWidth <= ${titel}.clientWidth`, 'Titel ganz zu lesen');
  assert.equal(await h.wert(`${pille}.getAttribute('aria-label')`), 'Kein Netz · 1 wartet');
  await rollen(0); await h.bis(`${pille}.innerText === 'Kein Netz · 1 wartet'`);
  // Liste umbenennen: Jede Aufgabe wird geändert, Marken kommen keine dazu
  await h.wert("__k()._listenAendern(['Haus'], { Aufgaben: 'Haus' })"); await h.bis(`${schlange}.length > 12`); await h.bis(`${marken} === 'z5'`);
  await h.p.context().setOffline(false); await h.bis(`${schlange}.length === 0`, 'alles übertragen', 20000);
  assert.deepEqual((await plaetze()).slice(0, 7), ['z0', 'z5', 'z1', 'z2', 'z3', 'z4', 'z6']);
  assert.ok((await h.liste('todo.anna')).filter((i) => i.uid.startsWith('z')).every((i) => JSON.parse(i.description.slice(1)).l === 'Haus'));
}, { daten: vieleHeute });
