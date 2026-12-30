<p align="center">
  <img src="docs/images/logo.png" width="112" alt="TodoBear">
</p>

<h1 align="center">TodoBear</h1>

<p align="center">
  <b>Die To-do-App für den Alltag zu Hause, in Home Assistant</b><br>
  Eigene Aufgaben, geteilte Listen, Einkauf, und ein animierter Bär, der mithilft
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

TodoBear ist eine To-do-App für den Alltag zu Hause. Zahnarzt anrufen, Müll rausbringen, Filter wechseln, Urlaub planen,
und klar, auch die Milch. Jeder hat seine eigenen Aufgaben, den Rest teilt ihr euch, und durch die App läuft ein kleiner Bär,
während du sie benutzt.

Wir haben dafür Microsoft To Do benutzt. Microsoft [stellt die To-Do-Apps zum 30. Juni 2027 ein](https://support.microsoft.com/en-us/planner/to-do-to-planner),
und für private Konten gibt es keinen Ersatz. Wir brauchten also eine Alternative, und weil bei uns sowieso Home Assistant
läuft, sind unsere Aufgaben jetzt dort.

## Der Bär

<p align="center">
  <img src="docs/images/baer-de.gif" width="330" alt="Honig für Ben am Handy eintragen: Der Bär bringt ihn, TodoBear sortiert ihn in die Trockenware"><br>
  <sub>Honig für Ben. Der Bär trägt ihn rein, und er landet in der richtigen Abteilung.</sub>
</p>

Er bringt, was du einträgst, hakt mit dir ab, schiebt den Einkaufswagen und stemmt sich gegen den Fortschrittsbalken
deines Tages. Manchmal winkt er auch nur. Das ist alles animiert, und sobald du weitermachst, geht er aus dem Weg. Wer es
lieber ruhig hat, schaltet ihn auf dem Gerät ab.

## Was du damit machen kannst

### Aufgaben

Du tippst „Reifen wechseln morgen 9 Uhr“ oder „Müll rausbringen jeden Montag“, und das Datum sitzt. Was TodoBear verstanden
hat, steht unter dem Feld und geht mit einem Tipp wieder weg. Morgens suchst du dir aus, was du heute schaffen willst,
das steht dann in „Mein Tag“. Eine Aufgabe kann Schritte haben, eine Notiz mit Formatierung, Dateien, ein Datum, eine Priorität
und eine Erinnerung. Die Erinnerung kommt aufs Handy, und du kannst die Aufgabe dort gleich abhaken oder verschieben.
Tippst du ganz unten in der Aufgabe auf „Erstellt“, siehst du ihr Protokoll: wer wann was geändert hat.

Papier bekommst du am Android-Handy so an eine Aufgabe: mit Google Files scannen, „Teilen“ antippen und TodoBear auswählen.
Die App fragt dann, zu welcher Aufgabe der Scan gehört. Mit Fotos und Dateien aus anderen Apps geht das genauso.

Aufgaben können sich auch wiederholen: täglich, werktags, wöchentlich, alle zwei Wochen, monatlich, jährlich oder im eigenen
Rhythmus. Hakst du eine ab, steht die nächste mit dem neuen Datum da und bringt Notiz, Dateien, Schritte und
Erinnerung mit. Hast du ein paar Wochen verpasst, kommt trotzdem nur eine. Auf Wunsch zählt der Rhythmus ab dem Tag, an
dem du sie erledigt hast.

In einer geteilten Liste kannst du eine
Aufgabe jemandem geben. Wer sie bekommt, erfährt es per Push, und mit „Für mich“ siehst du nur deine.

Zu früh abgehakt, das Falsche gelöscht oder verschoben? Ein paar Sekunden lang holt „Rückgängig“ alles zurück, bei Aufgaben und
im Einkauf. Am Computer geht das auch mit Strg+Z, N beginnt eine neue Aufgabe und / öffnet die Suche.

Die Suche geht durch alle Listen: Titel, Notizen, Schritte, Dateinamen und den Text in angehängten PDFs. In einem Scan, der nur ein Bild ist, gibt es keinen Text zu finden. Die Reihenfolge der Wörter ist egal, „muell“ findet auch „Müll“, und kleine Tippfehler führen trotzdem zur richtigen Aufgabe (nur nicht in PDFs).

Deine Aufgaben sortierst du in Listen und Gruppen, und eine Liste kannst du mit einigen oder allen teilen, auch später,
wenn sie schon voll ist, und das Teilen wieder beenden. Neue Aufgaben aus „Mein Tag“ landen in deiner Standardliste, welche das ist, legst du in „Liste bearbeiten“ fest. Löschst du sie, sammelt „Ohne Liste“ ganz unten, was keine Liste hat. In einer Liste ziehst du die Aufgaben in deine Reihenfolge oder lässt sie sortieren: nach
Fälligkeit, nach Priorität, nach offenen Schritten oder danach, was am längsten liegt. Was dir gehört,
siehst in der App nur du ([was das genau heißt](#fragen)).

Eine Liste geht auch mit [einem anderen Haushalt](#teilen-mit-einem-anderen-haushalt), der ein eigenes Home Assistant hat,
zum Beispiel mit deinen Freunden. Auch deren Einkaufsliste kann bei dir stehen, wenn sie sie freigeben.

### Die Einkaufsliste

„Hafermilch 2× bei dm für Ben“ reicht. TodoBear erkennt Artikel, Menge, Laden und Person und sortiert die Liste nach
Abteilungen, in der Reihenfolge, in der du durch den Laden gehst. Steht etwas in der falschen Abteilung, ziehst du es in die
richtige. Beim nächsten Mal landet es von selbst dort. Welche Läden am Anfang da sind, hängt von deinem Land ab, und du kannst
sie ändern.

Tippst du das Feld an, siehst du, was ihr oft kauft und was wohl wieder dran ist. Schreiben zwei Leute Milch auf, steht
sie einmal da, mit höherer Menge.

Geht einer von euch einkaufen, bekommen die anderen eine Nachricht und können direkt antworten, was noch fehlt.

### Per Sprache

Alexa oder Google kannst du weiter sagen, was du brauchst. TodoBear holt es sich dort ab: „Milch kaufen“ kommt auf die
Einkaufsliste, „Anna: Zahnarzt anrufen morgen“ geht an Anna. Mit Assist klappt es auch.
[So richtest du es ein](#spracheingabe-alexa-google)

### Am Handy und am PC

TodoBear ist eine Seite in der Seitenleiste von Home Assistant. Du kannst es aber auch als App installieren, am Handy, am Tablet
und am Computer. Die App läuft auch ohne Netz, zum Beispiel im Supermarkt im Untergeschoss, und gleicht sich ab, sobald du
wieder online bist.

### Statistik

Du kannst nachsehen, wie viel du von deinem Tag geschafft hast, was du vor dir herschiebst und was ihr wo gekauft habt. Der
Vergleich im Haushalt zeigt nur Zahlen, nie die Aufgaben der anderen. Dazu gibt es drei Bären: für die meisten Aufgaben,
die meisten Einkäufe und den Schnellsten. Am 1. des Monats bekommen alle die Gewinner als Nachricht mit Bild.

Nach einem größeren Update zeigt TodoBear einmal, was neu ist. Später findest du das im Menü hinter deinem Profilbild.

### In Automationen

Eine Automation kann eine Aufgabe anlegen, etwa wenn die Batterie eines Sensors schwach wird, und sie nach dem Wechsel
wieder abhaken. [Beispiel](#automationen)

TodoBear gibt es auf Deutsch und Englisch, hell und dunkel, im Design deines Home Assistant. Die Listen sind normale
To-do-Listen in Home Assistant, du kannst sie also auch anderswo verwenden.

## Wer das macht

Ich bin Milan. Ich entscheide, was TodoBear können soll, und wir benutzen es zu Hause jeden Tag, dabei fallen viele
Fehler auf. Den größten Teil des Codes hat Claude geschrieben, die KI von Anthropic, und einen guten Teil dieses Textes auch.
In den Commits siehst du das, dort steht Claude als Co-Autor. Wenn etwas nicht klappt,
[sag mir Bescheid](https://github.com/milanreen8-stack/todobear/issues).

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

Home Assistant fragt dabei nichts, ein Klick auf „Absenden“ genügt. Danach öffnest du TodoBear in der Seitenleiste, und es
fragt, wer mitmacht. Wer die Home-Assistant-App auf dem Handy hat, ist schon eingeschaltet. Fehlt jemand, steht dort, wie du
die Person in Home Assistant anlegst.

Alles andere hat Zeit und liegt in den Einstellungen in der App (auf dein Profilbild tippen): Alexa und Google, die App fürs Handy,
Nachrichten und das Teilen mit anderen. Öffnet später jemand TodoBear, der noch nicht dabei ist, fragt es, ob er oder sie mitmachen
oder nur die Einkaufsliste sehen möchte.

Die nötigen Listen legt TodoBear mit Local To-do an: Einkauf, Historie,
geteilte Aufgaben und eine je Person. Hast du schon Listen mit diesen Namen, nimmt es die. Deine Dashboards bleiben, wie sie sind.

**Für die Apps brauchst du https,** über Nabu Casa oder eine eigene Domain. Nur von so einer Adresse installieren Browser Apps und
lassen sie offline laufen. Über `http://homeassistant.local:8123` geht die Seite in der Seitenleiste, aber „Als App
installieren“ taucht nicht auf.

**iPhone und iPad:** In TodoBear unter Einstellungen → App installieren die Adresse kopieren. In Safari öffnen, anmelden, auf das
Teilen-Symbol tippen, dann „Zum Home-Bildschirm“.

**Android:** In TodoBear unter Einstellungen → App installieren auf „Als App installieren“ tippen. Chrome öffnet sich und bietet
die Installation an.

**Windows:** TodoBear in Chrome oder Edge öffnen, links „Als Windows-App installieren“ klicken und im neuen Tab
„Installieren“. Zum Anheften: Rechtsklick auf das Symbol in der Taskleiste. Entfernen geht wie bei jeder App über die
Windows-Einstellungen.

**Mac:** Einstellungen → App installieren. In Chrome und Edge installiert der Browser, in Safari geht es über Ablage → Zum Dock
hinzufügen.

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

## Einstellungen

Das meiste stellst du in TodoBear selbst ein: auf dein Profilbild tippen, dann **Einstellungen**. Deine Profilfarbe wählst
du dort selbst. Nutzerverwaltung, Benachrichtigungen und Sprachassistenten sehen nur Administratoren von Home Assistant.

Schaltest du jemanden aus, der Aufgaben hat, fragt TodoBear, was damit passieren soll: gespeichert lassen (macht die
Person wieder mit, ist alles wieder da), als CSV-Tabelle exportieren oder endgültig löschen. Aufgaben in geteilten Listen bleiben
für die anderen da.

Alles, auch die Auswahl über Labels, gibt es außerdem in Home Assistant:
Einstellungen → Geräte & Dienste → TodoBear → Konfigurieren öffnet ein Menü: **Personen und Push**,
**Sprachassistenten**, **Alexa und Google Tasks einrichten** (Anleitung Schritt für Schritt, was gefunden wurde,
Links), **Apps installieren**. Das Gerät „TodoBear“ dort hat einen Knopf, der die App öffnet.

| Einstellung | Wirkung |
|---|---|
| Personen | Wer die App nutzt; jede Person bekommt eine eigene Aufgabenliste. Wer herausgenommen wird, behält seine Liste. |
| Oder: Personen mit diesem Label | Ersetzt die Auswahl darüber: Personen, die das Label später bekommen, kommen automatisch dazu. |
| Kennung für Push | Steht vor jeder Meldung, z. B. der Name des Zuhauses. Bei mehreren Servern zeigt die Home-Assistant-App den Namen ohnehin an, dann bleibt das Feld besser leer. |
| Push, wenn jemand einkaufen geht | Ab Werk an. Im Einkaufsmodus der App den ersten Artikel abhaken oder sonst mehr als drei in 5 Minuten sagt es den anderen (je Person höchstens einmal in 2 Stunden). Sie können direkt in der Benachrichtigung eintippen, was fehlt. |
| Push „Bären des Monats“ | Ab Werk an. Am 1. jedes Monats um 18 Uhr bekommen alle den Fleißbären, Einkaufsbären und Speed-Bären des Vormonats, mit Bild der Bären. Antippen öffnet die Haushalt-Statistik dieses Monats. Braucht mindestens zwei Personen. |
| Listen für Einkauf | Alexa- oder Google-Listen, die alle 2 Minuten auf die Einkaufsliste wandern. |
| Listen für Aufgaben | Alexa- oder Google-Listen, die zur genannten Person oder in die geteilte Liste („für uns“) wandern. |
| Person für Aufgaben ohne Namen | Bekommt Eingangsaufgaben, in denen niemand genannt ist. |
| Labels statt Auswahl | To-do-Listen mit diesen Labels wandern auch, auch später hinzukommende. |

Teilt jemand eine Liste mit dir, bekommst du innerhalb einer Minute einen Push. Ein Tipp darauf öffnet die Liste.
Das gilt auch für Listen aus einem anderen Haushalt, und du erfährst, wenn deine Einladung angenommen wurde.

Push-Meldungen gehen an die Handys der Person (Companion-App, der Person als Geräte-Tracker zugeordnet). Hat eine
Person kein solches Handy oder ist eine Sprachliste seit einer Stunde nicht lesbar, meldet TodoBear das unter
Einstellungen → System → Reparaturen. Fällige Erinnerungen einer Person ohne Handy erscheinen stattdessen unter
„Benachrichtigungen“ in Home Assistant (Glocke in der Seitenleiste). Die sehen alle, deshalb steht dort die Person, aber nicht die
Aufgabe. Die TodoBear-App selbst kann keine Push-Meldungen empfangen. Für eine Fehlermeldung bietet der Eintrag TodoBear unter Geräte & Dienste
„Diagnosedaten herunterladen“ (ohne Artikeltexte und ohne Namen von Personen und Listen).

## Spracheingabe (Alexa, Google)

TodoBear übernimmt die Listen eines Sprachassistenten als Eingangslisten: Alle 2 Minuten wandern ihre Einträge in die
App. Wundere dich also nicht, wenn sie in der Alexa- oder Google-App leer sind.

1. **Listen als To-do-Listen in Home Assistant holen:**
   - **Alexa:** in TodoBear auf dein Profilbild tippen, dann **Einstellungen → Alexa**, und mit deinem Amazon-Konto anmelden
     (ab Home Assistant 2026.7). TodoBear richtet damit die Integration **Alexa Devices** ein und schlägt dir Alexas
     Einkaufsliste und To-do-Liste gleich vor. Hast du die Integration schon, findet TodoBear sie von selbst.
     TodoBear zeigt dir dafür einen kurzen Code, den du auf der Seite von Amazon eingibst. Dein Passwort brauchst du nur dort.
   - **Google Tasks:** Integration **Google Tasks** hinzufügen (braucht ein Google-Cloud-Projekt mit der Tasks-API,
     TodoBear erklärt es unter **Einstellungen → Google Tasks** Schritt für Schritt). Jede Aufgabenliste erscheint als To-do-Liste.
   - **Gemini:** Aufgaben („füg … zu meinen To-dos hinzu“) landen in Google Tasks und kommen so an. Einkaufslisten
     legt Gemini in Google Keep an, dafür hat Home Assistant keine eingebaute Integration. Sag für den Einkauf deshalb
     „Erstelle eine Aufgabe: Milch kaufen“. Auch „Kaufe Milch“ und „Milch holen“ kommen auf die Einkaufsliste, „Kinder holen“
     bleibt eine Aufgabe.
2. **In TodoBear verbinden:** auf dein Profilbild tippen, dann **Einstellungen → Sprachassistenten**. Dort schaltest du die Listen ein,
   erst danach werden sie geleert. Unter Einstellungen → Geräte & Dienste → TodoBear → Konfigurieren → Sprachassistenten gehen
   statt der Auswahl auch Labels: Listen, die das Label später bekommen, kommen automatisch dazu.

Danach zum Beispiel: „Alexa, setz Hafermilch auf die Einkaufsliste“ oder „Alexa, füg Anna: Zahnarzt anrufen morgen
zu meiner To-do-Liste hinzu“. Ein Name am Anfang („Anna: …“) oder „für Anna“ schickt die Aufgabe zu Anna, „für uns“
in die geteilte Liste, Wörter wie „morgen“ oder „am Freitag“ setzen das Fälligkeitsdatum. Neue Listen mit dem Label
werden automatisch mitgenommen.

**Assist**, der Sprachassistent von Home Assistant, braucht keine Einrichtung: „Füge Hafermilch zu Einkauf hinzu“ (mit
dem Namen deiner Einkaufsliste) setzt den Artikel direkt auf die Liste, nach Laden und Abteilung einsortiert wie in
der App getippt. „Meine Einkaufsliste“ meint die Liste, die Home Assistant selbst mitbringt; schaltest du sie unter
**Einstellungen → Sprachassistenten → Assist** ein, übernimmt TodoBear ihre Einträge.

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
anderen, dass du gerade einkaufst, wie der erste abgehakte Artikel im Einkaufsmodus.

## Dashboard-Karten

Eigentlich reicht die Seite in der Seitenleiste. Willst du die App auch im Dashboard haben, nimm unter „Karte hinzufügen“
die Karte **TodoBear: Listen** (alles) oder **TodoBear: Einkauf** (nur Einkauf), ohne weitere Optionen. In YAML:
`type: custom:todo-app-listen` bzw. `type: custom:todo-app-einkauf`. Für eine eigene Seite eine Ansicht vom Typ
„Panel (einzelne Karte)“ mit der Listen-Karte anlegen.

## Teilen mit einem anderen Haushalt

Öffne die Liste, tippe oben auf den Teilen-Knopf, dann auf **Teilen**, **Haushalt einladen** und **Einladung
senden**. Bei einer neuen Liste wählst du das gleich beim Anlegen. Das öffnet das Teilen-Menü
deines Handys, und du schickst den Link per WhatsApp, SMS oder womit du magst. Er gilt 24 Stunden und nur einmal. Solange
niemand angenommen hat, kannst du die Einladung an derselben Stelle zurückziehen oder neu senden. Die
anderen tippen ihn an und dann auf **In Home Assistant annehmen**, und du bekommst einen Push. Die Liste steht danach überall, wo
sie TodoBear benutzen, auch in der TodoBear-App. Ohne Home-Assistant-App auf dem Gerät: Link kopieren, TodoBear öffnen, auf dein
Profilbild tippen und **Einstellungen → Einladung annehmen** wählen. Danach seid ihr verbunden, und beide Seiten können weitere
Listen ohne Link anbieten: erst den Haushalt mit seinem Namen wählen, dann die Personen dort. Nur sie bekommen die Einladung, sobald beide Seiten Version 0.31 haben, bis dahin alle dort.

Das geht ab Version 0.24 und ist noch neu. Beide Seiten brauchen mindestens diese Version, jede im eigenen Home Assistant. Beide haben eine volle Kopie der Liste. Ist eine
Seite aus, arbeitet die andere weiter, und die Änderungen kommen später an. Ändert ihr beide dieselbe Aufgabe, gilt je Feld
die letzte Änderung, Schritte werden einzeln zusammengeführt, und habt ihr beide die Notiz umgeschrieben, bleiben beide Texte stehen. Wiederkehrende Aufgaben kommen bei beiden wieder, egal wer sie abhakt; den Rhythmus sehen und ändern könnt ihr beide ab Version 0.28. Aufgaben könnt ihr euch auch gegenseitig geben, wenn beide Seiten auf dem neuesten Stand sind. Im Protokoll einer Aufgabe steht, wer drüben etwas geändert hat, sobald beide Version 0.31 haben, bis dahin der Name des Haushalts. Dateien, Erinnerungen und „Mein Tag“ bleiben im jeweiligen
Haushalt. Zum Beenden schaltest du den Haushalt unter **Teilen** aus. Beide behalten ihre Kopie.

Der verbundene Haushalt sieht den Namen deines Home Assistant, die Vornamen und Profilfarben der Personen in TodoBear und
wer in einer geteilten Liste etwas eingetragen oder erledigt hat. Deine anderen Listen sieht er nie.

Die Einkaufsliste könnt ihr ab Version 0.25 auch teilen. Tippe im Einkauf auf den Titel, dann auf **Einkaufsliste teilen** und
wähle den Haushalt, oder **Haushalt einladen**, wenn ihr noch nicht verbunden seid. Beim anderen Haushalt steht sie dann unter „Geteilt“
als „Einkauf“ mit dem Namen deines Home Assistant, neben der eigenen Einkaufsliste. Die anderen sehen deine ganze Liste mit
deinen Läden und Abteilungen, tragen ein, haken ab und löschen, auch ohne Netz. Bei dir steht unter dem Artikel, von wem er ist,
und du bekommst einen Push, der alles Neue zusammenfasst. Läden bearbeiten, Statistik und „kauft gerade ein“ bleiben bei dir. Die Einkaufsliste
der anderen siehst du nur, wenn sie sie dir ebenfalls anbieten. Endet das Teilen, verschwindet die Liste drüben und deine bleibt, wie sie ist.

Die Änderungen laufen über einen zweiten kleinen Dienst, den ich betreibe (ein Cloudflare Worker in der EU, der Code liegt
in [`cloud/sync/`](cloud/sync/)). So muss niemand einen Port öffnen. Alles ist von einem Home Assistant zum anderen
verschlüsselt, der Dienst hat keinen Schlüssel. Er sieht, dass zwei Postfächer Nachrichten austauschen, wann und wie groß
sie sind, und löscht jede Nachricht, sobald sie angekommen ist, spätestens nach 30 Tagen. Behandle den Link wie einen
Schlüssel, bis er benutzt ist: Wer ihn zuerst öffnet, bekommt die Liste. Lädst du niemanden ein, fragt dein Home Assistant diesen Dienst nie an.

## Gemeinsam lernen

Schiebst du einen Artikel in eine andere Abteilung, lernen auch alle anderen TodoBear-Installationen davon. Einmal am Tag schickt
deine ihre neuen Korrekturen an einen kleinen Dienst, den ich für TodoBear betreibe (ein Cloudflare Worker, der Code liegt in
[`cloud/`](cloud/)), und holt sich, was andere in deiner Sprache und deinem Land korrigiert haben. Deine eigenen
Korrekturen gehen immer vor.

Was gesendet wird: der Artikelname (nur wenn er aus Buchstaben besteht, höchstens 3 Wörter und 30 Zeichen), die
Abteilung als Kennung wie `chilled`, Sprache und Land von Home Assistant und eine zufällige Installations-ID. Nie
gesendet werden: Personen, Läden, Notizen, Aufgaben, Mengen, selbst angelegte Abteilungen. Der Dienst speichert keine
IP-Adressen. Er merkt sich einen Hash mit Salz von der Installations-ID und, für die Obergrenze pro Tag, einen von der Adresse, der jeden Tag anders ist. Die Wortliste ist öffentlich. Abschalten lässt sich
das gemeinsame Lernen nicht. Ist der Dienst nicht erreichbar, läuft die App ganz normal weiter.

## Fragen

**Muss ich die Repository-Adresse immer eintragen?**
Ja, aber nur einmal, weil TodoBear noch nicht im Katalog ist. Der Knopf unter Installation trägt sie für dich ein. Updates bekommst
du danach wie bei jeder anderen Integration.

**Wie finde ich es im Marketplace?**
Wenn du das Repository hinzugefügt hast, such nach `TodoBear`, in einem Wort. Bei „to do“ kommen Dutzende andere Einträge. Der Knopf
unter Installation bringt dich direkt auf die Seite.

**Wo liegen meine Daten?**
In deinem Home Assistant: Die Listen sind Local-To-do-Listen, Läden und gelernte Wörter speichert die Integration,
angehängte Dateien (je bis 50 MB, 200 MB pro Aufgabe) liegen im Ordner `todobear_files` seiner Konfiguration. Alles davon ist in den Backups von Home
Assistant enthalten, große Dateien machen sie also größer.
Zusätzlich hält TodoBear von jeder Liste eine Sicherheitskopie. Ist eine Liste nach einem Stromausfall oder bei vollem Speicher
plötzlich leer, holt TodoBear sie zurück und meldet es unter Einstellungen → System → Reparaturen. Backups ersetzt das nicht.
Teilst du Listen mit einem anderen Haushalt, liegen auch die Schlüssel dafür unverschlüsselt in den Backups. Wer ein Backup in die Hand
bekommt, könnte damit die geteilten Listen mitlesen und ändern. Verschlüssle deine Backups also oder bewahr sie sicher auf. Kommt doch
eines weg, trenn den Haushalt in TodoBear und verbinde ihn neu: Die alten Schlüssel passen dann nicht mehr.
Nach außen gehen neben Push-Nachrichten (siehe unten) nur diese Dinge: die Abteilungs-Korrekturen fürs [gemeinsame Lernen](#gemeinsam-lernen) (Artikelname
und Abteilung, keine Personen, Läden oder Aufgaben), die verschlüsselten Änderungen an Listen, die du mit
[einem anderen Haushalt](#teilen-mit-einem-anderen-haushalt) teilst, die Anmeldung und das Abholen der Listen bei Amazon oder Google, wenn du Alexa oder Google Tasks verbindest, und, nur wenn Home Assistant nicht erreichbar ist, eine Anfrage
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
Teilst du Listen mit einem anderen Haushalt, beende das zuerst, sonst sehen die anderen nur, dass du nicht erreichbar bist.
Den Eintrag unter Einstellungen → Geräte & Dienste → TodoBear löschen, dann TodoBear im Marketplace entfernen und neu
starten. Deine Daten bleiben: die To-do-Listen (bei Bedarf unter Local To-do löschen), der Ordner `todobear_files` und
die Einstellungen in `.storage/todo_app`. Richtest du TodoBear wieder ein, macht es damit weiter.

**Brauchen Updates einen Neustart?**
Meist nicht, auch wenn der Marketplace immer danach fragt. Die meisten Updates ändern nur die App. Offene Seiten zeigen dann
„TodoBear wurde aktualisiert“, und ein Tipp auf **Neu laden** reicht. Braucht ein Update doch einen Neustart, steht es in den
Versionshinweisen.

**Kann ich meine vorhandenen Listen weiter nutzen?**
Ja. Listen mit den Namen, die TodoBear anlegen würde (z. B. „Einkauf“ oder „Aufgaben Anna“), werden übernommen. Artikel
bekommen Laden und Abteilung, ihre Notizen bleiben; abgehakte wandern nachts in die Historie. Die
Einkaufsliste benennst du mit einem Tipp auf ihren Namen um, die anderen in Home Assistant. Haben zwei Personen denselben Vornamen, trägt die Liste der zweiten den vollen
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
- Prüfungen (GitHub führt sie bei jedem Push aus): `pytest -q`, `node --test "cloud/**/test/*.test.mjs" "tests/js/*.test.mjs"`,
  `ruff check --select F,E9 custom_components`, `python3 scripts/build.py --check` (gebaute Karten passen zur Quelle),
  `node scripts/check_i18n.mjs` (jeder Text der Karten hat einen englischen Eintrag) und `node scripts/check_grenzen.mjs`
  (jede Schicht der Karten benutzt nur die Schichten darunter; braucht vorher einen Lauf von `build.py`).
  Alles auf einmal: `scripts/check_all.sh`.

## Lizenz

MIT. Die Schrift Roboto Flex in `app/fonts/` steht unter der SIL Open Font License (siehe `OFL.txt`).
