<p align="center">
  <img src="docs/images/logo.png" width="112" alt="TodoBear">
</p>

<h1 align="center">TodoBear</h1>

<p align="center">
  <b>A quirky, simple to-do app for Home Assistant</b><br>
  Tasks and a shared shopping list, with a phone app, a Windows app and voice input via Alexa or Google
</p>

<!-- ha-marketplace:exclude-start -->
<p align="center">
  <a href="https://www.home-assistant.io/integrations/marketplace/"><img src="https://img.shields.io/badge/Marketplace%20%2F%20HACS-custom-41BDF5.svg" alt="Marketplace / HACS: custom repository"></a>
  <a href="https://github.com/milanreen8-stack/todobear/releases"><img src="https://img.shields.io/github/v/release/milanreen8-stack/todobear?label=release" alt="Release"></a>
  <a href="https://github.com/milanreen8-stack/todobear/actions/workflows/validate.yml"><img src="https://img.shields.io/github/actions/workflow/status/milanreen8-stack/todobear/validate.yml?label=tests" alt="Tests"></a>
  <img src="https://img.shields.io/badge/Home%20Assistant-2025.1%2B-18BCF2.svg" alt="Home Assistant 2025.1+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green.svg" alt="MIT"></a>
</p>

<p align="center">
  English · <a href="README.de.md">Deutsch</a>
</p>
<!-- ha-marketplace:exclude-end -->

<p align="center">
  <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-en-dark.png"><img src="docs/images/hero-en.png" alt="TodoBear: My Day on the desktop and the shopping list on the phone" width="880"></picture>
</p>

TodoBear turns Home Assistant into the place where a household keeps its tasks and its shopping list. Everyone gets
their own tasks with "My Day", lists can be shared, and the shopping list sorts itself by store and aisle. It runs
entirely in your Home Assistant, the lists are ordinary to-do entities.

## Features

<table>
  <tr><td width="28%">☀️ <b>My Day</b></td><td>Personal tasks per user: own lists and groups, steps (drag to reorder, promote to a task), due dates, notes with a real text editor (bold, lists, checklists, links, full screen), attached files (up to 50 MB each, 200 MB per task). In your lists, select several tasks to complete, move or delete them together. Plan the day from suggestions. A springy progress bar counts along and floods the card once everything is done.</td></tr>
  <tr><td width="28%">🛒 <b>Shopping by store and aisle</b></td><td>"oat milk 2× at Lidl for Ben" becomes item, quantity, store and person, or tap "Quantity" for amount and unit. Items are sorted by department in the order you walk through the store; drag one by its handle into another. Select several items to check off, move or delete them together.</td></tr>
  <tr><td width="28%">💡 <b>Suggestions</b></td><td>Tap the field: one row with what you often buy, items due again first. While typing: items you bought before, and "+1" for ones already on the list.</td></tr>
  <tr><td width="28%">🧠 <b>Learns</b></td><td>Move an item to another department once, and it goes there next time. Default stores follow your country (e.g. Tesco/Sainsbury's in the UK, Rewe/Edeka in Germany).</td></tr>
  <tr><td width="28%">👥 <b>Shared</b></td><td>One shopping list for the household, shared task lists for some or all people, who checked off what. Added twice? The quantity goes up instead.</td></tr>
  <tr><td width="28%">🛍️ <b>"Anna is out shopping"</b></td><td>When someone starts shopping, the others get a push and can add what is missing right in it.</td></tr>
  <tr><td width="28%">⏰ <b>Reminders</b></td><td>Push to the phone of the person who set them, with "Done", "1 hr" and "Tomorrow".</td></tr>
  <tr><td width="28%">🎙️ <b>Voice and car</b></td><td>Lists of Alexa and Google Tasks (also filled by Gemini) are emptied into TodoBear: "buy milk" goes to the shopping list, "Anna: call the dentist tomorrow" to Anna. <a href="#voice-input-alexa-google">Set up</a></td></tr>
  <tr><td width="28%">📱 <b>Phone app</b></td><td>Installable to the home screen, quick add from the app icon. Works fully offline: the whole app with steps and details, changes are synced later, field by field.</td></tr>
  <tr><td width="28%">🪟 <b>Windows app</b></td><td>Own window and taskbar icon, works offline like the phone app; installed by Chrome or Edge itself, no download.</td></tr>
  <tr><td width="28%">📊 <b>Statistics</b></td><td>A page of its own for tasks and lists: how much of My Day you get done, new versus done, how long tasks wait, what you keep putting off, at which times you get things done. Week, month or year. "Household" compares everyone by numbers only, without showing anyone's tasks, and names three bears of the week, month or year: the busy bear (most tasks done), the shopping bear (most items checked off) and the speedy bear (shortest typical time to done). On the 1st at 6 pm everyone gets the bears of the past month as a push with a picture. Shopping statistics show what was bought, how often, where and by whom.</td></tr>
  <tr><td width="28%">🌙 <b>Light and dark</b></td><td>Follows the theme of Home Assistant in light and dark mode. The colors are derived from its primary color as a Material 3 palette.</td></tr>
  <tr><td width="28%">🐻 <b>A little quirky</b></td><td>A small bear lives in the app: it checks things off with you, moves the My Day progress bar along, pushes the shopping cart, types along and waves. As soon as you carry on, it steps aside. Turn it off per device if you prefer it calm.</td></tr>
  <tr><td width="28%">🤖 <b>Automations</b></td><td>Create a task once per key ("replace battery in the hallway sensor") and check it off automatically.</td></tr>
</table>

English and German, following the language of Home Assistant.

## Installation

<!-- ha-marketplace:exclude-start -->
[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=milanreen8-stack&repository=todobear&category=integration)

The button opens TodoBear in the Marketplace (Home Assistant 2026.11 and later) or in HACS (older versions).

**First add the repository.** Click the button above, or by hand: **Settings → Marketplace → Add from link**, enter
`milanreen8-stack/todobear`, select **Add**. Adding a repository from a link needs a connected GitHub account; the
Marketplace asks for it. Before 2026.11: HACS → ⋮ → Custom repositories, type "Integration".
<!-- ha-marketplace:exclude-end -->

1. **Install.** On the repository's page select **Install**, check the version and select **Install** again. Then
   restart Home Assistant (a repair under Settings → System → Repairs reminds you).
2. **Set it up:**

   [![Open your Home Assistant instance and start setting up a new integration.](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=todo_app)

Setup asks two things. First, who uses TodoBear: everyone with a phone is preselected; instead you can give a label,
then people who get the label later join automatically. Second, the voice assistants: TodoBear finds the lists of
Alexa and Google Tasks by itself, preselects Alexa's and links to setting them up if they are missing (see
[Voice input](#voice-input-alexa-google)); you can leave this empty. The shopping list Home Assistant comes with is
preselected as well, so that "add milk to my shopping list" ends up in TodoBear. At the end it tells you how to install
the apps.

The page "To Do" then appears in the sidebar. The integration creates the to-do lists it needs (Local To-do): shopping,
history, shared tasks and one task list per person. Existing lists with the same names are taken over. TodoBear does not
create a dashboard and does not change yours.

**The apps need https.** They can only be installed and used offline if Home Assistant has an address with
https, through Nabu Casa or your own domain. Over `http://homeassistant.local:8123` the page in the sidebar works, but
"Install as app" does not appear.

**Windows:** open TodoBear in Chrome or Edge, click "Install as Windows app" on the left and "Install" in the new tab.
To pin it, right-click the icon in the taskbar. Remove it like any app in the Windows settings.

<details><summary>Remove the Windows app from the old installer (up to 0.20.19, <code>ToDo-install.cmd</code>)</summary>

It keeps working next to the new one. To remove it, start the old file again and choose **No** (= remove); this also
undoes the taskbar setting. Without the file: delete the "To Do" shortcuts on the desktop and in the Start menu and the folder
`%LOCALAPPDATA%\FueToDo`. If it was pinned automatically, also delete, as administrator, the folder `%ProgramData%\FueToDo` and the
values `StartLayoutFile` and `LockedStartLayout` under `HKLM\SOFTWARE\Policies\Microsoft\Windows\Explorer` (only if
`StartLayoutFile` points to that folder).
</details>

## Screenshots

<table>
  <tr>
    <td width="40%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/desktop-einkauf-en-dark.png"><img src="docs/images/desktop-einkauf-en.png" alt="Shopping list by store and department"></picture></td>
    <td width="40%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/desktop-aufgabe-en-dark.png"><img src="docs/images/desktop-aufgabe-en.png" alt="Task with steps, reminder and note"></picture></td>
    <td width="20%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/handy-tag-en-dark.png"><img src="docs/images/handy-tag-en.png" alt="My Day in the phone app"></picture></td>
  </tr>
  <tr>
    <td align="center">Shopping by store and aisle</td>
    <td align="center">Steps, due date, reminder, note</td>
    <td align="center">Phone app</td>
  </tr>
</table>

<p align="center">
  <img src="docs/images/baer-en.gif" width="330" alt="Adding honey for Ben on the phone: the bear brings it in, TodoBear sorts it into the pantry"><br>
  <sub>Tap the field for suggestions, type, and the bear brings the item. TodoBear sorts it into the right aisle.</sub>
</p>

## Options

Settings → Devices & services → TodoBear → Configure opens a menu: **People and push**, **Voice assistants**,
**Set up Alexa and Google Tasks** (step-by-step instructions, what was found, links), **Install the apps**. The device "TodoBear" there has a button that opens the app.

| Option | What it does |
|---|---|
| People | Who uses the app; each person gets their own task list. Removing someone keeps their list. |
| Or: people with this label | Takes the place of the choice above: people who get the label later join automatically. |
| Push prefix | Put in front of every notification, e.g. the name of the home. |
| Push when someone goes shopping | On by default. Switching on shopping mode in the app, or checking off more than three items within 5 minutes, tells the others (at most once in 2 hours per person). They can type what is missing right into the notification. |
| Push "Bears of the month" | On by default. On the 1st of each month at 6 pm everyone gets the busy bear, shopping bear and speedy bear of the past month, with a picture of the bears. Tapping it opens the household statistics of that month. Needs two people or more. |
| Lists for shopping | Alexa or Google lists moved to the shopping list every 2 minutes. |
| Lists for tasks | Alexa or Google lists moved to the person named in the text, or to the shared list ("for us"). |
| Person for unnamed tasks | Gets inbox tasks that name nobody. |
| Labels instead of choosing | To-do lists with these labels are moved as well, also ones added later. |

Push notifications go to the phones of a person (Companion app, assigned to the person as device tracker). If a
person has no such phone, or a voice list cannot be read for an hour, TodoBear says so under Settings → System →
Repairs. Due reminders of a person without a phone appear in the notifications of Home Assistant instead (bell in the
sidebar). Everyone sees those, so they name the person but not the task. The TodoBear phone app cannot receive push
notifications by itself. For a bug report, the TodoBear entry under Devices & services offers "Download diagnostics" (no item texts
or names in it).

## Voice input (Alexa, Google)

TodoBear takes over the lists of a voice assistant as inbox lists: every 2 minutes it moves their items into the app
and empties them. In the Alexa or Google app these lists therefore stay empty; that is intended.

1. **Bring the lists into Home Assistant as to-do lists:**
   - **Alexa:** add the integration **Alexa Devices** (Home Assistant 2026.7 or later; the Amazon account needs an
     authenticator app as second factor). Your Alexa shopping list and to-do list appear as to-do lists.
   - **Google Tasks:** add the integration **Google Tasks** (needs a Google Cloud project with the Tasks API, the
     integration's page explains it step by step). Every task list appears as a to-do list.
   - **Gemini:** tasks ("add … to my to-dos") go to Google Tasks and come in that way. Shopping lists made with
     Gemini go to Google Keep, which Home Assistant has no built-in integration for.
2. **Choose them in TodoBear:** during setup, or later under Settings → Devices & services → TodoBear → Configure →
   Voice assistants. Alexa's shopping list and to-do list are preselected; pick Google lists yourself. Instead of
   choosing, you can give labels: lists that get the label later are picked up automatically.

Then, for example: "Alexa, put oat milk on my shopping list", or "Alexa, add Anna: call the dentist tomorrow to my
to-do list". A name at the start ("Anna: …") or "for Anna" sends the task to Anna, "for us" to the shared list,
words like "tomorrow" or "on Friday" set the due date. New lists with the label are picked up automatically.

**Assist**, the voice assistant of Home Assistant, needs no setup: "Add oat milk to Shopping" (with the name of your
shopping list) puts the item straight on the list, sorted by store and aisle like an item typed in the app. "My shopping
list" means the list Home Assistant comes with; it is preselected during setup, and TodoBear takes its items over. If
you set TodoBear up before 0.18, choose it under Configure → Voice assistants.

## Automations

```yaml
action: todo_app.create_task
data:
  title: Replace battery in the hallway sensor
  key: battery_hallway      # created only once per key
  list: Maintenance         # list inside the app
  due_today: true
  # target: person.anna     # empty: everyone
```

```yaml
action: todo_app.complete_task
data:
  key: battery_hallway
```

The sensor "Reminders due" counts reminders whose time has come. A task's due date is also the to-do item's own due
date, so the to-do view of Home Assistant, calendars and automations see it; a date changed there comes back into the
app. `todo_app.shopping_started` (optional `store`) tells the others that you are out shopping, as shopping mode does.

## Dashboard cards

The page in the sidebar is all you need. To put the app into a dashboard as well, add the card **TodoBear: Lists**
(everything) or **TodoBear: Shopping** (shopping list only) from the card picker, no options needed. In YAML:
`type: custom:todo-app-listen` or `type: custom:todo-app-einkauf`. For a page of its own, use a view of type
"Panel (single card)" with the Lists card.

## Shared learning

When you move a shopping item to another department, TodoBear remembers it for next time, and it also teaches all
other TodoBear installations. Once a day each installation sends its new corrections to a small service of the
TodoBear project (Cloudflare Worker, code in [`cloud/`](cloud/)) and fetches the list of all corrections in its
language and country. Your own corrections always come first.

What is sent: the item name (only if it is made of letters, at most 3 words and 30 characters), the department as an
ID such as `chilled`, the language and country of Home Assistant, and a random installation ID. Never sent: people,
stores, notes, tasks, quantities, departments you created yourself. The service stores no IP addresses and only a
salted hash of the installation ID. The word list is public. Shared learning is always on; if the service cannot be
reached, nothing changes in the app.

## Questions

**Do I always have to add the repository address?**
Yes, once per Home Assistant: TodoBear is installed as a custom repository. The button under Installation does it
with one click. After that the Marketplace shows updates like for any other integration.

**How do I find it in the Marketplace?**
Search for `TodoBear`. The Marketplace search needs every word you type to appear and sorts by stars, so a name made
of common words like "to do" gets lost among dozens of entries; "TodoBear" appears nowhere else. The button under
Installation opens the page directly.

**Where is my data?**
In your Home Assistant: the lists are Local To-do lists, store settings and learned words are stored by the
integration, files attached to tasks are in the folder `todobear_files` of its configuration. All of it is part of the
Home Assistant backups, so large files make those larger. Besides push notifications (see below), only two things go out: the department corrections for [shared learning](#shared-learning) (item name
and department; no people, stores or tasks), and, only when Home Assistant cannot be reached, one request of the app
to `www.gstatic.com` to find out whether the device is online and show the right message.
For offline use, the app keeps a copy of your lists in the browser. It is not encrypted, so the screen lock of the device
protects it. The copy is deleted when you log out, when the app finds that Home Assistant has ended your session, and
when someone else logs in. Reminders are sent as push notifications through Google or Apple, with title and note.

**Can the others see my tasks in the statistics?**
No. "Household" only shows numbers per person (tasks done, My Day, shopping items checked off, typical time to
done), never titles, and own lists stay private. Everyone in the household sees this comparison. The speedy bear
counts from 3 tasks done in a week (5 in a month, 10 in a year), so a single quick task does not win it; a tie shares
the title.

**Can the others see my tasks?**
Not in TodoBear: everyone sees their own tasks, the shared lists and the shopping list. The lists are ordinary to-do
lists of Home Assistant though, and its own page "To-do lists" shows every user all of them (with the technical ⚙ text
TodoBear keeps its details in). Home Assistant has no permissions for single lists.

**How do I remove TodoBear?**
Delete the entry under Settings → Devices & services → TodoBear, then remove TodoBear in the Marketplace and restart.
Your data stays: the to-do lists (delete them under Local To-do if you no longer want them), the folder `todobear_files`
and the settings in `.storage/todo_app`. If you set TodoBear up again, it continues with them.

**Do updates need a restart?**
Usually not. Most updates only change the app, and open pages then show "TodoBear was updated" with **Reload**; the
Marketplace still asks for a restart, but a reload is enough. Updates that change the integration itself need a
restart; the release notes say which kind an update is.

**Can I use my existing lists?**
Yes. Lists named like the ones TodoBear would create (for example "Shopping" or "Tasks Anna") are taken over. Shopping
items get a store and department, their notes stay; checked-off items move to the history at night. You can rename the
lists in Home Assistant later. If two people have the same first name, the second one's list carries the full name.

## Development

- Integration: `custom_components/todo_app/`, one file per topic; `manager.py` puts them together. Tests: `pytest` (uses a real
  Home Assistant with Local To-do).
- Cards: `frontend-src/`, one folder per layer (`kern`, `daten`, `design`, `bausteine`, `baeren`, `statistik`, `einkauf`,
  `aufgaben`, `seite`), listed in `reihenfolge.txt`, plus the English dictionary `i18n-en.js`. Built with
  `python3 scripts/build.py` into one file, `custom_components/todo_app/frontend/todo-app.js` (plus the icons the app needs
  offline, `app/mdi.json`). Commit both.
- App shell of the phone and Windows app: `huelle-src/`, one file per topic, built by `build.py` into the single page
  `custom_components/todo_app/app/index.html` (live page in a frame; without Home
  Assistant it runs the cards itself from its cache).
- The frontend loads `/todo_app/cards.js` (`views.CardsView`), which imports the cards under a hash of the built file.
  A new card version therefore arrives with a reload, without restarting Home Assistant; pages compare the hash and
  offer a reload. Changes to Python still need a restart: say so in the release notes.
- Data format of the lists and the storage, and the rules for changing it: [docs/data-format.md](docs/data-format.md).
- Pictures of the bears in the push "Bears of the month": `custom_components/todo_app/baeren/`, drawn from the cards
  with `node scripts/baeren_png.mjs` (needs Playwright) after changing a bear.
- App tests: `node --test tests/app/app.test.mjs` runs the built cards in the app shell on a simulated phone (needs
  Playwright; run `build.py` first). `TODOBEAR_DIR` points them to another version.
- Checks (GitHub runs them on every push): `pytest -q`, `node --test "cloud/test/*.test.mjs" "tests/js/*.test.mjs"`,
  `ruff check --select F,E9 custom_components`, `python3 scripts/build.py --check` (built cards match the source) and
  `node scripts/check_i18n.mjs` (every text of the cards has an English entry) and `node scripts/check_grenzen.mjs`
  (each layer of the cards only uses the layers below it; needs one run of `build.py` before).

## License

MIT. The font Roboto Flex in `app/fonts/` is licensed under the SIL Open Font License (see `OFL.txt`).
