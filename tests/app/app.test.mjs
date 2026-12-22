// Die App am Handy, wie sie jemand benutzt: Start, Tastatur, Menü, Wechsel, Abhaken, Detailblatt. Jeder Test prüft auch
// die Bilder dazwischen (Flackern, Sprünge), denn dort steckten die Folgefehler. Echte Eigenheiten von Android finden
// diese Tests nicht.
// Aufruf: node --test tests/app/app.test.mjs   (braucht Playwright mit Chromium)
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { starten, TASTATUR } from './umgebung.mjs';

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
  await h.bis("!JSON.parse(localStorage.getItem('test-ha')).listen['todo.ek'].some((i) => i.uid === 'e2')", 'Artikel ist in Home Assistant gelöscht');
  assert.equal((await h.liste('todo.ek')).length, 2);
});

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

mit('Windows-App: Menü führt über https zur Installieren-Seite, der Browser installiert, danach einmal der Hinweis', async (h) => {
  assert.equal(await h.wert('__k()._windowsZiel()'), '', 'ohne https kein Eintrag');
  assert.equal(await h.wert("(() => { const k = __k(); return k._windowsZiel.call({ _config: {}, _hass: { config: { external_url: 'https://ha.example.org/' } } }); })()"), 'https://ha.example.org/todo_app/app/index.html?installieren=');
  await h.p.setViewportSize({ width: 1000, height: 760 });
  const seite = () => h.wert("[getComputedStyle(document.getElementById('einbau')).display, document.getElementById('einh').textContent, getComputedStyle(document.getElementById('einja')).display, getComputedStyle(document.getElementById('inst')).display]");
  assert.equal((await seite())[0], 'none', 'im normalen Start nicht da');
  await h.p.goto(new URL('/todo_app/app/index.html?installieren=', h.p.url()).href); await h.live();
  await h.wert("(() => { const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = () => { window.__gefragt = 1; }; e.userChoice = Promise.resolve({}); window.dispatchEvent(e); })()");
  assert.deepEqual(await seite(), ['flex', 'To Do installieren', 'block', 'none']);
  if (process.env.BILD) await h.p.screenshot({ path: `${process.env.BILD}-1.png` });
  await h.p.click('#einja'); assert.equal(await h.wert('window.__gefragt'), 1);
  await h.wert("window.dispatchEvent(new Event('appinstalled'))"); assert.equal((await seite())[1], 'To Do ist installiert');
  if (process.env.BILD) await h.p.screenshot({ path: `${process.env.BILD}-2.png` });
  await h.p.click('#einja'); assert.equal((await seite())[0], 'none'); assert.equal(await h.wert('location.search'), ''); assert.equal(await h.wert("JSON.parse(localStorage.getItem('fue-einbau'))"), null);
  // Zweiter Besuch, der Browser bietet nichts an: Erklärung statt totem Knopf
  await h.p.goto(new URL('/todo_app/app/index.html?installieren=', h.p.url()).href); await h.p.click('#einja'); assert.equal((await seite())[2], 'none');
  if (process.env.BILD) await h.p.screenshot({ path: `${process.env.BILD}-3.png` });
});

mit('Rollen: die Zeile über dem Titel bleibt unter der Leiste oben, großer und kleiner Titel lösen sich weich ab', async (h) => {
  const rolle = async (y) => { await h.wert(`(() => { let n = __k(); while (!(n.dataset && 'fueRoll' in n.dataset)) n = n.parentNode || n.host; n.scrollTop = ${y}; })()`); await h.p.waitForTimeout(60); };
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
    await h.wert('__k()._zeichnen()'); assert.deepEqual(await stand(), [0, 1], `${sicht}: Neuzeichnen ändert nichts`);
  }
});
