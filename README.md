# To Do

Aufgaben und Einkaufsliste für Home Assistant, mit Handy- und Windows-App. · Tasks and a shopping list for Home Assistant, with a phone app and a Windows app.

> **Status: Vorschau (0.2).** Läuft, wird aber noch auf weiteren Instanzen erprobt. · **Status: preview (0.2).** Works,
> still being tried out on more instances.

## Deutsch

### Was es kann
- **Seite „To Do“ in der Seitenleiste:** persönliche Aufgaben je Benutzer mit „Mein Tag“, eigenen Listen und Gruppen,
  Unteraufgaben, Tags, Fälligkeit und Erinnerung per Push, geteilten Listen und der gemeinsamen Einkaufsliste.
- **Einkaufsliste:** Läden, Abteilungen in Laufreihenfolge, Mengen und Personen. Laden, Menge und Person werden aus dem
  Text erkannt („Hafermilch 2× bei dm für Anna“), die Abteilung aus einem Wörterbuch; was du korrigierst, merkt sich
  die App. Die Startläden richten sich nach dem Land in Home Assistant (z. B. Rewe/Edeka in Deutschland, Mercadona in
  Spanien) und lassen sich in der Karte frei bearbeiten. Abgehakte Artikel wandern nachts in eine Historie mit Statistik.
- **Sprache und Auto:** To-do-Listen mit einem Label (z. B. Alexa-Einkaufsliste, Google Tasks) werden alle 2 Minuten
  übernommen: Einkäufe auf die Einkaufsliste, Aufgaben zur genannten Person („Anna: Zahnarzt anrufen morgen“) oder in
  die geteilte Liste („für uns“).
- **Handy-App** unter `/todo_app/app/`: auf dem Startbildschirm installierbar, mit Schnell-Hinzufügen und Offline-Ansicht.
- **Windows-App:** eigenes Fenster mit Symbol in Taskleiste und Startmenü (Chrome oder Edge im App-Modus). Den Installer
  lädt man in der Seite „To Do“ herunter; er ist auf die eigene Home-Assistant-Adresse zugeschnitten.
- **Für Automationen:** Aktionen `todo_app.create_task` (Aufgabe je Schlüssel nur einmal, z. B. „Batterie tauschen“) und
  `todo_app.complete_task`, Sensor „Erinnerungen fällig“.
- Oberfläche Deutsch und Englisch, nach der Sprache von Home Assistant.

### Installation
1. HACS → Integrationen → ⋮ → Benutzerdefinierte Repositories → `https://github.com/milanreen8-stack/ha-todo-app`,
   Typ „Integration“.
2. „To Do“ installieren und Home Assistant neu starten.
3. Einstellungen → Geräte & Dienste → Integration hinzufügen → „To Do“. Optional: ein Label für die Personen, die die
   App nutzen, und eine Kennung für Push-Meldungen.

To Do legt die nötigen Listen selbst an (Local To-do): Einkauf, Historie, geteilte Aufgaben und je Person eine
Aufgabenliste, auch für später hinzukommende Personen. Vorhandene Listen mit gleichem Namen werden übernommen.
Eingangslisten (Alexa, Google Tasks) stellt man in den Optionen der Integration über Labels ein.

Push-Meldungen gehen an die Handys der Person (Companion-App, als Gerät der Person zugeordnet).

Wer die Karten lieber im eigenen Dashboard hat: `type: custom:todo-app-listen` bzw. `custom:todo-app-einkauf`, ohne
weitere Optionen.

## English

### Features
- **"To Do" page in the sidebar:** personal tasks per user with "My Day", own lists and groups, subtasks, tags, due dates
  and push reminders, shared lists and the shared shopping list.
- **Shopping list:** stores, departments in walking order, quantities and people. Store, quantity and person are
  recognised from the text ("oat milk 2× at Lidl for Anna"), the department from a dictionary; corrections are learned.
  Default stores follow the country set in Home Assistant (e.g. Tesco/Sainsbury's in the UK) and can be edited freely.
  Checked-off items move to a history with statistics at night.
- **Voice and car:** to-do lists with a label (e.g. Alexa shopping list, Google Tasks) are taken over every 2 minutes:
  shopping items to the shopping list, tasks to the person named ("Anna: call dentist tomorrow") or the shared list
  ("for us").
- **Phone app** at `/todo_app/app/`: installable to the home screen, with quick add and an offline view.
- **Windows app:** its own window with an icon in the taskbar and Start menu (Chrome or Edge in app mode). The installer
  is downloaded from the "To Do" page and points to your own Home Assistant address.
- **For automations:** actions `todo_app.create_task` (once per key, e.g. "replace battery") and
  `todo_app.complete_task`, sensor "Reminders due".
- User interface in German and English, following the language of Home Assistant.

### Installation
1. HACS → Integrations → ⋮ → Custom repositories → `https://github.com/milanreen8-stack/ha-todo-app`, type
   "Integration".
2. Install "To Do" and restart Home Assistant.
3. Settings → Devices & services → Add integration → "To Do". Optional: a label for the people who use the app, and a
   prefix for push notifications.

To Do creates the lists it needs (Local To-do): shopping, history, shared tasks and one task list per person, also for
people added later. Existing lists with the same names are taken over. Inbox lists (Alexa, Google Tasks) are set in the
integration's options via labels.

Push notifications go to the person's phones (Companion app, assigned to the person as a device tracker).

To use the cards in your own dashboard: `type: custom:todo-app-listen` or `custom:todo-app-einkauf`, no options needed.

## Development
- Integration: `custom_components/todo_app/`; tests in `tests/` (`pytest`, uses a real Home Assistant with Local To-do).
- Card source: `frontend-src/todo-app.js` and the English dictionary `frontend-src/i18n-en.js`, built with
  `python3 scripts/build.py` (terser) into `custom_components/todo_app/frontend/todo-app.js`. Commit the built file
  together with the source.
- Phone app: `custom_components/todo_app/app/`; Windows installer template: `custom_components/todo_app/windows/`.

## License
MIT. The font Roboto Flex in `app/fonts/` is licensed under the SIL Open Font License (see `OFL.txt`).
