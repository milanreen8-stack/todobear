# To Do

Aufgaben und Einkaufsliste für Home Assistant, mit Handy- und Windows-App. · Tasks and a shopping list for Home Assistant, with a phone app and a Windows app.

> **Status: Vorschau (0.1).** Die Karten und die Handy-App sind schon dabei, die Einrichtung von Listen, Personen und
> Push-Benachrichtigungen folgt in der nächsten Version. Bis dahin erwarten die Karten Listen und Helfer, die man selbst
> anlegt (siehe unten).
>
> **Status: preview (0.1).** The cards and the phone app are included; setting up lists, people and push notifications
> follows in the next version. Until then the cards expect lists and helpers you create yourself (see below).

## Deutsch

### Was es kann
- **Karte „To Do: Listen“** (`custom:todo-app-listen`): persönliche Aufgaben je Benutzer mit „Mein Tag“, eigenen
  Listen und Gruppen, Unteraufgaben, Tags, Fälligkeit und Erinnerung, geteilten Listen und der Einkaufsliste.
- **Karte „To Do: Einkauf“** (`custom:todo-app-einkauf`): Einkaufsliste mit Läden, Abteilungen, Mengen und Personen.
  Laden, Menge und Person werden aus dem Text erkannt („Hafermilch 2× bei dm“).
- **Handy-App** unter `/todo_app/app/`: lässt sich auf dem Startbildschirm installieren, mit Schnell-Hinzufügen und
  einer Offline-Ansicht.
- **Windows-App:** eigenes Fenster mit Symbol in der Taskleiste und im Startmenü (Chrome oder Edge im App-Modus, merkt
  sich Größe und Position). Den Installer lädt man aus der Karte „Listen“ herunter; er ist auf die eigene
  Home-Assistant-Adresse zugeschnitten (ab Version 0.2).

### Installation
1. HACS → Integrationen → ⋮ → Benutzerdefinierte Repositories → `https://github.com/milanreen8-stack/ha-todo-app`,
   Typ „Integration“.
2. „To Do“ installieren und Home Assistant neu starten.
3. Einstellungen → Geräte & Dienste → Integration hinzufügen → „To Do“.

Die Karten werden danach automatisch geladen, eine Dashboard-Ressource muss nicht eingetragen werden.

### Was die Karten in dieser Version erwarten
- Einkaufsliste `todo.einkauf` und Konfigurationssensor `sensor.einkauf_konfig` (Läden, Personen).
- Persönliche Listen `todo.aufgaben_<person>` für jede Person mit dem Label `bewohner`, optional `todo.aufgaben_geteilt`.

Mit Optionen in der Karte lassen sich die Namen ändern (`einkauf`, `konfig`, `label`, `geteilt`), Personenfarben setzt
`farben` (z. B. `person.anna: "#d81b60"`).

## English

### Features
- **Card "To Do: Lists"** (`custom:todo-app-listen`): personal tasks per user with "My Day", own lists and groups,
  subtasks, tags, due dates and reminders, shared lists and the shopping list.
- **Card "To Do: Shopping"** (`custom:todo-app-einkauf`): shopping list with stores, aisles, quantities and people.
- **Phone app** at `/todo_app/app/`: installable to the home screen, with quick add and an offline view.
- **Windows app:** its own window with an icon in the taskbar and the Start menu (Chrome or Edge in app mode, remembers
  size and position). The installer is downloaded from the "Lists" card and points to your own Home Assistant address
  (from version 0.2).

### Installation
1. HACS → Integrations → ⋮ → Custom repositories → `https://github.com/milanreen8-stack/ha-todo-app`, type
   "Integration".
2. Install "To Do" and restart Home Assistant.
3. Settings → Devices & services → Add integration → "To Do".

The cards are then loaded automatically; no dashboard resource needs to be added.

### What the cards expect in this version
- Shopping list `todo.einkauf` and the configuration sensor `sensor.einkauf_konfig` (stores, people).
- Personal lists `todo.aufgaben_<person>` for every person with the label `bewohner`, optionally `todo.aufgaben_geteilt`.

Card options change these names (`einkauf`, `konfig`, `label`, `geteilt`); `farben` sets colors per person
(e.g. `person.anna: "#d81b60"`). The user interface of the cards is German for now; English follows.

## Development
- Card source: `frontend-src/todo-app.js`, built with `python3 scripts/build.py` (terser) into
  `custom_components/todo_app/frontend/todo-app.js`. Commit the built file together with the source.
- Phone app: `custom_components/todo_app/app/`.

## License
MIT. The font Roboto Flex in `app/fonts/` is licensed under the SIL Open Font License (see `OFL.txt`).
