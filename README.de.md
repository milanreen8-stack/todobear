<p align="center">
  <img src="docs/images/logo.png" width="112" alt="TodoBear">
</p>

<h1 align="center">TodoBear</h1>

<p align="center">
  <b>Eine verspielte, einfache To-do-App für Home Assistant</b><br>
  Aufgaben und gemeinsame Einkaufsliste, mit Handy-App, Windows-App und Spracheingabe über Alexa oder Google
</p>

<!-- ha-marketplace:exclude-start -->
<p align="center">
  <a href="https://www.home-assistant.io/integrations/marketplace/"><img src="https://img.shields.io/badge/Marketplace%20%2F%20HACS-custom-41BDF5.svg" alt="Marketplace / HACS: benutzerdefiniertes Repository"></a>
  <a href="https://github.com/milanreen8-stack/todobear/releases"><img src="https://img.shields.io/github/v/release/milanreen8-stack/todobear?label=release" alt="Release"></a>
  <a href="https://github.com/milanreen8-stack/todobear/actions/workflows/validate.yml"><img src="https://img.shields.io/github/actions/workflow/status/milanreen8-stack/todobear/validate.yml?label=tests" alt="Tests"></a>
  <img src="https://img.shields.io/badge/Home%20Assistant-2025.1%2B-18BCF2.svg" alt="Home Assistant 2025.1+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green.svg" alt="MIT"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · Deutsch
</p>
<!-- ha-marketplace:exclude-end -->

<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-de-dark.png"><img src="docs/images/hero-de.png" alt="TodoBear: Mein Tag am Desktop und die Einkaufsliste am Handy" width="880"></picture>
</p>

Mit TodoBear wird Home Assistant der Ort, an dem ein Haushalt seine Aufgaben und seine Einkaufsliste führt. Jede Person
hat eigene Aufgaben mit „Mein Tag“, Listen lassen sich teilen, und die Einkaufsliste sortiert sich selbst nach Laden
und Abteilung. Alles läuft in deinem Home Assistant, die Listen sind ganz normale To-do-Entitäten.

## Was es kann

<table>
  <tr><td width="28%">☀️ <b>Mein Tag</b></td><td>Eigene Aufgaben je Benutzer: Listen und Gruppen, Schritte (per Ziehen sortieren, zur Aufgabe machen), Fälligkeit, Notizen mit echtem Texteditor (fett, Listen, Checklisten, Links, Vollbild), angehängte Dateien (je bis 50 MB, 200 MB pro Aufgabe). In den Listen mehrere Aufgaben auswählen und zusammen erledigen, verschieben oder löschen. Den Tag aus Vorschlägen planen. Ein federnder Fortschrittsbalken zählt mit und flutet die Karte, sobald alles erledigt ist.</td></tr>
  <tr><td width="28%">🛒 <b>Einkauf nach Laden und Abteilung</b></td><td>„Hafermilch 2× bei dm für Ben“ wird zu Artikel, Menge, Laden und Person, oder du tippst auf „Menge“ und wählst Zahl und Einheit. Sortiert nach Abteilungen in der Reihenfolge, in der du durch den Laden gehst; am Griff ziehst du einen Artikel in eine andere. Mehrere Artikel auswählen und zusammen abhaken, verschieben oder löschen.</td></tr>
  <tr><td width="28%">💡 <b>Vorschläge</b></td><td>Feld antippen: eine Zeile mit dem, was du oft kaufst, zuerst was wieder dran wäre. Beim Tippen: früher gekaufte Artikel und „+1“ für die, die schon draufstehen.</td></tr>
  <tr><td width="28%">🧠 <b>Lernt mit</b></td><td>Einen Artikel einmal in eine andere Abteilung schieben, und er landet beim nächsten Mal dort. Die Startläden richten sich nach dem Land (z. B. Rewe/Edeka in Deutschland, Mercadona in Spanien).</td></tr>
  <tr><td width="28%">👥 <b>Gemeinsam</b></td><td>Eine Einkaufsliste für den Haushalt, geteilte Aufgabenlisten für einige oder alle, wer was abgehakt hat. Doppelt eingetragen? Dann steigt die Menge.</td></tr>
  <tr><td width="28%">🛍️ <b>„Anna kauft gerade ein“</b></td><td>Geht jemand einkaufen, bekommen die anderen eine Push und können darin direkt ergänzen, was fehlt.</td></tr>
  <tr><td width="28%">⏰ <b>Erinnerungen</b></td><td>Push aufs Handy der Person, die sie gesetzt hat, mit „Erledigt“, „1 Std.“ und „Morgen“.</td></tr>
  <tr><td width="28%">🎙️ <b>Sprache und Auto</b></td><td>Listen von Alexa und Google Tasks (auch über Gemini befüllt) wandern in TodoBear: „Milch kaufen“ auf die Einkaufsliste, „Anna: Zahnarzt anrufen morgen“ zu Anna. <a href="#spracheingabe-alexa-google">Einrichten</a></td></tr>
  <tr><td width="28%">📱 <b>Handy-App</b></td><td>Auf dem Startbildschirm installierbar, Schnell-Hinzufügen über das App-Symbol. Funktioniert ganz offline: die volle App mit Schritten und Details, Änderungen werden später feldgenau abgeglichen.</td></tr>
  <tr><td width="28%">🪟 <b>Windows-App</b></td><td>Eigenes Fenster und Symbol in der Taskleiste, funktioniert offline wie die Handy-App; Chrome oder Edge installiert sie selbst, ohne Download.</td></tr>
  <tr><td width="28%">📊 <b>Statistik</b></td><td>Eigene Seite für Aufgaben und Listen: wie viel von Mein Tag du schaffst, neu gegen erledigt, wie lange Aufgaben liegen, was du vor dir herschiebst, zu welchen Zeiten du Dinge erledigst. Woche, Monat oder Jahr. „Haushalt“ vergleicht alle nur in Zahlen, ohne Aufgaben zu zeigen, und kürt drei Bären der Woche, des Monats oder des Jahres: den Fleißbären (meiste erledigte Aufgaben), den Einkaufsbären (meiste abgehakte Einkäufe) und den Speed-Bären (kürzeste typische Liegezeit). Am 1. um 18 Uhr bekommen alle die Bären des Vormonats als Push mit Bild. Die Einkaufsstatistik zeigt, was gekauft wurde, wie oft, wo und von wem.</td></tr>
  <tr><td width="28%">🌙 <b>Hell und dunkel</b></td><td>Folgt dem Design von Home Assistant im hellen und im dunklen Modus. Die Farben werden als Material-3-Palette aus seiner Hauptfarbe abgeleitet.</td></tr>
  <tr><td width="28%">🐻 <b>Ein bisschen verspielt</b></td><td>In der App wohnt ein kleiner Bär: Er hakt mit ab, bringt den Balken in „Mein Tag“ voran, schiebt den Einkaufswagen, tippt mit und winkt. Sobald du weitermachst, macht er Platz. Wer es ruhiger mag, schaltet ihn pro Gerät ab.</td></tr>
  <tr><td width="28%">🤖 <b>Automationen</b></td><td>Eine Aufgabe je Schlüssel nur einmal anlegen („Batterie im Flursensor tauschen“) und automatisch abhaken.</td></tr>
</table>

Deutsch und Englisch, nach der Sprache von Home Assistant.

## Installation

<!-- ha-marketplace:exclude-start -->
[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=milanreen8-stack&repository=todobear&category=integration)

Der Knopf öffnet TodoBear im Marketplace (ab Home Assistant 2026.11) bzw. in HACS (ältere Versionen).

**Zuerst das Repository hinzufügen.** Knopf oben, oder von Hand: **Einstellungen → Marketplace → Über Link
hinzufügen**, `milanreen8-stack/todobear` eintragen, **Hinzufügen**. Dafür muss ein GitHub-Konto verbunden sein, der
Marketplace fragt danach. Vor 2026.11: HACS → ⋮ → Benutzerdefinierte Repositories, Typ „Integration“.
<!-- ha-marketplace:exclude-end -->

1. **Installieren.** Auf der Seite des Repositorys **Installieren**, Version prüfen, nochmals **Installieren**. Danach
   Home Assistant neu starten (eine Reparaturmeldung unter Einstellungen → System → Reparaturen erinnert daran).
2. **Einrichten:**

   [![Open your Home Assistant instance and start setting up a new integration.](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=todo_app)

Die Einrichtung fragt zwei Dinge. Zuerst, wer TodoBear nutzt: Vorausgewählt sind alle mit Handy; stattdessen geht
auch ein Label, dann kommen Personen, die es später bekommen, automatisch dazu. Danach die Sprachassistenten: TodoBear
findet die Listen von Alexa und Google Tasks selbst, wählt die von Alexa vor und verlinkt die Einrichtung, wenn sie
fehlen (siehe [Spracheingabe](#spracheingabe-alexa-google)); das kann man auch leer lassen. Die Einkaufsliste, die Home
Assistant selbst mitbringt, ist ebenfalls vorausgewählt, damit „auf meine Einkaufsliste“ in TodoBear landet. Zum Schluss
steht da, wie man die Apps installiert.

Danach steht die Seite „To Do“ in der Seitenleiste. Die Integration legt die nötigen To-do-Listen an (Local To-do):
Einkauf, Historie, geteilte Aufgaben und je Person eine Aufgabenliste. Vorhandene Listen mit gleichem Namen werden
übernommen. Ein Dashboard legt TodoBear nicht an, vorhandene bleiben unverändert.

**Die Apps brauchen https.** Sie lassen sich nur installieren und offline nutzen, wenn Home Assistant eine
Adresse mit https hat, über Nabu Casa oder eine eigene Domain. Über `http://homeassistant.local:8123` funktioniert die
Seite in der Seitenleiste, aber „Als App installieren“ erscheint nicht.

**Windows:** TodoBear in Chrome oder Edge öffnen, links „Als Windows-App installieren“ klicken und im neuen Tab
„Installieren“. Zum Anheften: Rechtsklick auf das Symbol in der Taskleiste. Entfernen geht wie bei jeder App über die
Windows-Einstellungen.

<details><summary>Windows-App aus dem alten Installer entfernen (bis 0.20.19, <code>ToDo-installieren.cmd</code>)</summary>

Sie läuft neben der neuen weiter. Zum Entfernen die alte Datei nochmal starten und **Nein** (= entfernen) wählen; das
nimmt auch die Einstellung der Taskleiste zurück. Ohne die Datei: die Verknüpfungen „To Do“ auf dem Desktop und im Startmenü
löschen, dazu den Ordner `%LOCALAPPDATA%\FueToDo`. Wurde sie automatisch angeheftet, als Administrator auch den Ordner
`%ProgramData%\FueToDo` und die Werte `StartLayoutFile` und `LockedStartLayout` unter
`HKLM\SOFTWARE\Policies\Microsoft\Windows\Explorer` löschen (nur wenn `StartLayoutFile` auf diesen Ordner zeigt).
</details>

## Bilder

<table>
  <tr>
    <td width="40%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/desktop-einkauf-de-dark.png"><img src="docs/images/desktop-einkauf-de.png" alt="Einkaufsliste nach Laden und Abteilung"></picture></td>
    <td width="40%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/desktop-aufgabe-de-dark.png"><img src="docs/images/desktop-aufgabe-de.png" alt="Aufgabe mit Schritten, Erinnerung und Notiz"></picture></td>
    <td width="20%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/handy-tag-de-dark.png"><img src="docs/images/handy-tag-de.png" alt="Mein Tag in der Handy-App"></picture></td>
  </tr>
  <tr>
    <td align="center">Einkauf nach Laden und Abteilung</td>
    <td align="center">Schritte, Fälligkeit, Erinnerung, Notiz</td>
    <td align="center">Handy-App</td>
  </tr>
</table>

<p align="center">
  <img src="docs/images/baer-de.gif" width="330" alt="Honig für Ben am Handy eintragen: Der Bär bringt ihn, TodoBear sortiert ihn in die Trockenware"><br>
  <sub>Feld antippen für Vorschläge, eintippen, und der Bär bringt den Artikel. TodoBear sortiert ihn in die richtige Abteilung.</sub>
</p>

## Einstellungen

Einstellungen → Geräte & Dienste → TodoBear → Konfigurieren öffnet ein Menü: **Personen und Push**,
**Sprachassistenten**, **Alexa und Google Tasks einrichten** (Anleitung Schritt für Schritt, was gefunden wurde,
Links), **Apps installieren**. Das Gerät „TodoBear“ dort hat einen Knopf, der die App öffnet.

| Einstellung | Wirkung |
|---|---|
| Personen | Wer die App nutzt; jede Person bekommt eine eigene Aufgabenliste. Wer herausgenommen wird, behält seine Liste. |
| Oder: Personen mit diesem Label | Ersetzt die Auswahl darüber: Personen, die das Label später bekommen, kommen automatisch dazu. |
| Kennung für Push | Steht vor jeder Meldung, z. B. der Name des Zuhauses. |
| Push, wenn jemand einkaufen geht | Ab Werk an. Einkaufsmodus in der App einschalten oder mehr als drei Artikel in 5 Minuten abhaken sagt es den anderen (je Person höchstens einmal in 2 Stunden). Sie können direkt in der Benachrichtigung eintippen, was fehlt. |
| Push „Bären des Monats“ | Ab Werk an. Am 1. jedes Monats um 18 Uhr bekommen alle den Fleißbären, Einkaufsbären und Speed-Bären des Vormonats, mit Bild der Bären. Antippen öffnet die Haushalt-Statistik dieses Monats. Braucht mindestens zwei Personen. |
| Listen für Einkauf | Alexa- oder Google-Listen, die alle 2 Minuten auf die Einkaufsliste wandern. |
| Listen für Aufgaben | Alexa- oder Google-Listen, die zur genannten Person oder in die geteilte Liste („für uns“) wandern. |
| Person für Aufgaben ohne Namen | Bekommt Eingangsaufgaben, in denen niemand genannt ist. |
| Labels statt Auswahl | To-do-Listen mit diesen Labels wandern auch, auch später hinzukommende. |

Push-Meldungen gehen an die Handys der Person (Companion-App, der Person als Geräte-Tracker zugeordnet). Hat eine
Person kein solches Handy oder ist eine Sprachliste seit einer Stunde nicht lesbar, meldet TodoBear das unter
Einstellungen → System → Reparaturen. Fällige Erinnerungen einer Person ohne Handy erscheinen stattdessen unter
„Benachrichtigungen“ in Home Assistant (Glocke in der Seitenleiste). Die sehen alle, deshalb steht dort die Person, aber nicht die
Aufgabe. Die TodoBear-App selbst kann keine Push-Meldungen empfangen. Für eine Fehlermeldung bietet der Eintrag TodoBear unter Geräte & Dienste
„Diagnosedaten herunterladen“ (ohne Artikeltexte und Namen).

## Spracheingabe (Alexa, Google)

TodoBear übernimmt die Listen eines Sprachassistenten als Eingangslisten: Alle 2 Minuten wandern ihre Einträge in die
App, danach sind sie dort leer. In der Alexa- oder Google-App bleiben diese Listen deshalb leer, das ist so gewollt.

1. **Listen als To-do-Listen in Home Assistant holen:**
   - **Alexa:** Integration **Alexa Devices** hinzufügen (ab Home Assistant 2026.7; das Amazon-Konto braucht eine
     Authenticator-App als zweiten Faktor). Alexa-Einkaufsliste und Alexa-To-do-Liste erscheinen als To-do-Listen.
   - **Google Tasks:** Integration **Google Tasks** hinzufügen (braucht ein Google-Cloud-Projekt mit der Tasks-API,
     die Seite der Integration erklärt es Schritt für Schritt). Jede Aufgabenliste erscheint als To-do-Liste.
   - **Gemini:** Aufgaben („füg … zu meinen To-dos hinzu“) landen in Google Tasks und kommen so an. Einkaufslisten
     legt Gemini in Google Keep an, dafür hat Home Assistant keine eingebaute Integration.
2. **In TodoBear auswählen:** bei der Einrichtung oder später unter Einstellungen → Geräte & Dienste → TodoBear →
   Konfigurieren → Sprachassistenten. Alexa-Einkaufsliste und Alexa-To-do-Liste sind vorausgewählt, Google-Listen
   wählt man selbst. Statt der Auswahl gehen auch Labels: Listen, die das Label später bekommen, kommen automatisch dazu.

Danach zum Beispiel: „Alexa, setz Hafermilch auf die Einkaufsliste“ oder „Alexa, füg Anna: Zahnarzt anrufen morgen
zu meiner To-do-Liste hinzu“. Ein Name am Anfang („Anna: …“) oder „für Anna“ schickt die Aufgabe zu Anna, „für uns“
in die geteilte Liste, Wörter wie „morgen“ oder „am Freitag“ setzen das Fälligkeitsdatum. Neue Listen mit dem Label
werden automatisch mitgenommen.

**Assist**, der Sprachassistent von Home Assistant, braucht keine Einrichtung: „Füge Hafermilch zu Einkauf hinzu“ (mit
dem Namen deiner Einkaufsliste) setzt den Artikel direkt auf die Liste, nach Laden und Abteilung einsortiert wie in
der App getippt. „Meine Einkaufsliste“ meint die Liste, die Home Assistant selbst mitbringt; sie ist bei der Einrichtung
vorausgewählt, TodoBear übernimmt ihre Einträge. Wer TodoBear vor 0.18 eingerichtet hat, wählt sie unter Konfigurieren →
Sprachassistenten aus.

## Automationen

```yaml
action: todo_app.create_task
data:
  title: Batterie im Flursensor tauschen
  key: batterie_flur        # je Schlüssel nur einmal
  list: Wartung             # Liste in der App
  due_today: true
  # target: person.anna     # leer: alle
```

```yaml
action: todo_app.complete_task
data:
  key: batterie_flur
```

Der Sensor „Erinnerungen fällig“ zählt Erinnerungen, deren Zeit gekommen ist. Die Fälligkeit einer Aufgabe ist auch
das Fälligkeitsdatum des To-do-Eintrags, damit die To-do-Ansicht von Home Assistant, Kalender und Automationen sie
sehen; ein dort geändertes Datum kommt in die App zurück. `todo_app.shopping_started` (optional `store`) sagt den
anderen, dass du gerade einkaufst, wie der Einkaufsmodus.

## Dashboard-Karten

Die Seite in der Seitenleiste reicht. Wer die App zusätzlich im Dashboard haben will, nimmt unter „Karte hinzufügen“
die Karte **TodoBear: Listen** (alles) oder **TodoBear: Einkauf** (nur Einkauf), ohne weitere Optionen. In YAML:
`type: custom:todo-app-listen` bzw. `type: custom:todo-app-einkauf`. Für eine eigene Seite eine Ansicht vom Typ
„Panel (einzelne Karte)“ mit der Listen-Karte anlegen.

## Gemeinsam lernen

Wer einen Artikel in eine andere Abteilung schiebt, bringt das TodoBear fürs nächste Mal bei, und zwar auch allen
anderen TodoBear-Installationen. Einmal am Tag schickt jede Installation ihre neuen Korrekturen an einen kleinen Dienst
des TodoBear-Projekts (Cloudflare Worker, Code in [`cloud/`](cloud/)) und holt die Liste aller Korrekturen für ihre
Sprache und ihr Land. Eigene Korrekturen haben immer Vorrang.

Was gesendet wird: der Artikelname (nur wenn er aus Buchstaben besteht, höchstens 3 Wörter und 30 Zeichen), die
Abteilung als Kennung wie `chilled`, Sprache und Land von Home Assistant und eine zufällige Installations-ID. Nie
gesendet werden: Personen, Läden, Notizen, Aufgaben, Mengen, selbst angelegte Abteilungen. Der Dienst speichert keine
IP-Adressen und von der Installations-ID nur einen Hash mit Salz. Die Wortliste ist öffentlich. Gemeinsames Lernen ist
immer an; ist der Dienst nicht erreichbar, ändert sich in der App nichts.

## Fragen

**Muss ich die Repository-Adresse immer eintragen?**
Ja, einmal je Home Assistant: TodoBear wird als benutzerdefiniertes Repository installiert. Der Knopf unter
Installation erledigt das mit einem Klick. Danach zeigt der Marketplace Updates wie bei jeder anderen Integration.

**Wie finde ich es im Marketplace?**
Nach `TodoBear` suchen. Die Marketplace-Suche verlangt, dass jedes getippte Wort vorkommt, und sortiert nach Sternen.
Ein Name aus Allerweltswörtern wie „to do“ geht zwischen Dutzenden Einträgen unter, „TodoBear“ gibt es sonst nirgends.
Der Knopf unter Installation öffnet die Seite direkt.

**Wo liegen meine Daten?**
In deinem Home Assistant: Die Listen sind Local-To-do-Listen, Läden und gelernte Wörter speichert die Integration,
angehängte Dateien liegen im Ordner `todobear_files` seiner Konfiguration. Alles davon ist in den Backups von Home
Assistant enthalten, große Dateien machen sie also größer.
Nach außen gehen neben Push-Nachrichten (siehe unten) nur zwei Dinge: die Abteilungs-Korrekturen fürs [gemeinsame Lernen](#gemeinsam-lernen) (Artikelname
und Abteilung, keine Personen, Läden oder Aufgaben) und, nur wenn Home Assistant nicht erreichbar ist, eine Anfrage
der App an `www.gstatic.com`, um zu prüfen, ob das Gerät online ist, und die passende Meldung zu zeigen.
Für die Nutzung ohne Netz merkt sich die App eine Kopie deiner Listen im Browser. Sie ist nicht verschlüsselt, es schützt
sie die Gerätesperre. Gelöscht wird sie, wenn du dich abmeldest, wenn die App merkt, dass Home Assistant deine Sitzung
beendet hat, und wenn sich jemand anderes anmeldet. Erinnerungen laufen als Push mit Titel und Notiz über Google oder Apple.

**Sehen die anderen in der Statistik meine Aufgaben?**
Nein. „Haushalt“ zeigt nur Zahlen je Person (erledigte Aufgaben, Mein Tag, abgehakte Einkäufe, typische Liegezeit),
nie Titel, und eigene Listen bleiben privat. Diesen Vergleich sehen alle im Haushalt. Der Speed-Bär zählt ab 3 erledigten
Aufgaben in der Woche (5 im Monat, 10 im Jahr), eine einzelne schnelle Aufgabe gewinnt ihn also nicht; bei Gleichstand
teilen sich alle den Titel.

**Sehen die anderen meine Aufgaben?**
In TodoBear nicht: Jeder sieht die eigenen Aufgaben, die geteilten Listen und den Einkauf. Die Listen sind aber normale
To-do-Listen von Home Assistant, und dessen eigene Seite „To-do-Listen“ zeigt jedem Nutzer alle (mit dem technischen
⚙-Text, in dem TodoBear die Details ablegt). Rechte für einzelne Listen kennt Home Assistant nicht.

**Wie entferne ich TodoBear?**
Den Eintrag unter Einstellungen → Geräte & Dienste → TodoBear löschen, dann TodoBear im Marketplace entfernen und neu
starten. Deine Daten bleiben: die To-do-Listen (bei Bedarf unter Local To-do löschen), der Ordner `todobear_files` und
die Einstellungen in `.storage/todo_app`. Richtest du TodoBear wieder ein, macht es damit weiter.

**Brauchen Updates einen Neustart?**
Meist nicht. Die meisten Updates ändern nur die App, offene Seiten zeigen dann „TodoBear wurde aktualisiert“ mit
**Neu laden**. Der Marketplace verlangt trotzdem einen Neustart, Neuladen reicht aber. Updates, die die Integration
selbst ändern, brauchen einen Neustart; das steht in den Versionshinweisen.

**Kann ich meine vorhandenen Listen weiter nutzen?**
Ja. Listen mit den Namen, die TodoBear anlegen würde (z. B. „Einkauf“ oder „Aufgaben Anna“), werden übernommen. Artikel
bekommen Laden und Abteilung, ihre Notizen bleiben; abgehakte wandern nachts in die Historie. Umbenennen in Home
Assistant ist später jederzeit möglich. Haben zwei Personen denselben Vornamen, trägt die Liste der zweiten den vollen
Namen.

## Entwicklung

- Integration: `custom_components/todo_app/`, je Thema eine Datei; `manager.py` setzt sie zusammen. Tests: `pytest` (mit echtem
  Home Assistant und Local To-do).
- Karten: `frontend-src/`, ein Ordner je Schicht (`kern`, `daten`, `design`, `bausteine`, `baeren`, `statistik`,
  `einkauf`, `aufgaben`, `seite`), aufgeführt in `reihenfolge.txt`, dazu das englische Wörterbuch `i18n-en.js`. Gebaut mit
  `python3 scripts/build.py` in eine Datei, `custom_components/todo_app/frontend/todo-app.js` (dazu die Symbole, die die App
  offline braucht, `app/mdi.json`). Beides committen.
- App-Hülle der Handy- und Windows-App: `huelle-src/`, je Thema eine Datei, von `build.py` zu einer Seite gebaut,
  `custom_components/todo_app/app/index.html` (Live-Seite in einem Rahmen; ohne Home
  Assistant startet sie die Karten selbst aus ihrem Speicher).
- Das Frontend lädt `/todo_app/cards.js` (`views.CardsView`), das die Karten unter einem Hash der gebauten Datei
  importiert. Neue Karten kommen so mit Neuladen an, ohne Neustart von Home Assistant; Seiten vergleichen den Hash und
  bieten Neuladen an. Änderungen an Python brauchen weiter einen Neustart: in den Versionshinweisen angeben.
- Datenformat der Listen und des Speichers samt Regeln für Änderungen (Englisch): [docs/data-format.md](docs/data-format.md).
- Bilder der Bären im Push „Bären des Monats“: `custom_components/todo_app/baeren/`, nach einer Änderung an einem Bären
  aus den Karten gezeichnet mit `node scripts/baeren_png.mjs` (braucht Playwright).
- App-Tests: `node --test tests/app/app.test.mjs` startet die gebauten Karten in der App-Hülle auf einem nachgestellten
  Handy (braucht Playwright; vorher `build.py`). `TODOBEAR_DIR` zeigt auf eine andere Fassung.
- Prüfungen (GitHub führt sie bei jedem Push aus): `pytest -q`, `node --test "cloud/test/*.test.mjs" "tests/js/*.test.mjs"`,
  `ruff check --select F,E9 custom_components`, `python3 scripts/build.py --check` (gebaute Karten passen zur Quelle),
  `node scripts/check_i18n.mjs` (jeder Text der Karten hat einen englischen Eintrag) und `node scripts/check_grenzen.mjs`
  (jede Schicht der Karten benutzt nur die Schichten darunter; braucht vorher einen Lauf von `build.py`).

## Lizenz

MIT. Die Schrift Roboto Flex in `app/fonts/` steht unter der SIL Open Font License (siehe `OFL.txt`).
