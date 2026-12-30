<p align="center">
  <img src="docs/images/logo.png" width="112" alt="TodoBear">
</p>

<h1 align="center">TodoBear</h1>

<p align="center">
  <b>The to-do app for everyday life at home, in Home Assistant</b><br>
  Your own tasks, shared lists, shopping, and an animated bear that helps out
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

TodoBear is a to-do app for everyday life at home. Calling the dentist, putting out the trash, changing the filter, planning
the vacation, and yes, the milk too. Everyone has their own tasks, you share the rest, and a small bear walks through the
app while you use it.

We used Microsoft To Do for this. Microsoft is [retiring the To Do apps on June 30, 2027](https://support.microsoft.com/en-us/planner/to-do-to-planner),
and there is no replacement for personal accounts. We needed an alternative, and since Home Assistant is running at our place
anyway, our tasks now live there.

## The bear

<p align="center">
  <img src="docs/images/baer-en.gif" width="330" alt="Adding honey for Ben on the phone: the bear brings it in, TodoBear sorts it into the pantry"><br>
  <sub>Honey for Ben. The bear carries it in, and it ends up in the right aisle.</sub>
</p>

He carries in what you add, ticks things off with you, pushes the shopping cart and shoves the progress bar of your day
along. Sometimes he just waves. All of it is animated, and he gets out of the way as soon as you carry on. If you'd
rather have it quiet, switch him off on that device.

## What you can do with it

### Tasks

Type "change tires tomorrow 9 am" or "take out the trash every Monday" and the date is set. What TodoBear understood is shown
below the field, and one tap removes it. In the morning you pick what you want to get done today, and it goes to
My Day. Tasks can have steps, notes with formatting, files, a due date, a priority and a reminder. The reminder comes to your phone, and
you can tick the task off or postpone it right there. At the very bottom of a task, tap "Created" to see its log:
who changed what, and when.

To get paper onto a task on an Android phone, scan it with Files by Google, tap Share and pick TodoBear. The app then
asks which task the scan belongs to. Photos and files from other apps work the same way.

A task can also repeat: daily, on weekdays, weekly, every other week, monthly, yearly or in a rhythm of your own. When you tick it off,
the next one appears with its new date. It brings along the note, files, steps and reminder. If you missed a few
weeks, you still get only one. If it should count from the day you got it done, you can set that too.

In a shared list you can give a task to someone.
They get a push, and "For me" shows only what is yours.

Ticked off too early, or deleted or moved the wrong one? For a few seconds "Undo" brings it back, for tasks and for shopping. On
a computer Ctrl+Z does the same, N starts a new task and / opens the search.

The search goes through all lists: titles, notes, steps, file names and the text in attached PDFs. A scan that is only a picture has no text to find. The order of the words does not matter, “muell” also finds “Müll”, and small typos still lead to the right task (not inside PDFs).

You sort your tasks into lists and groups, and you can share a list with some or all of the others, also later
when it is already full, and stop sharing it again. New tasks from My Day go to your default list, which you pick in "Edit list". If you delete it, "No list" at the bottom collects what has no list. Within a list you drag the tasks into your own order or have them sorted: by due date, by priority, by open
steps or by what has been waiting the longest. Your own tasks stay
yours in the app ([what that means exactly](#questions)).

A list can also be shared with [another household](#sharing-with-another-household) that has a Home Assistant of its own,
your friends for example. Their shopping list can be in your app as well, if they share it with you.

### The shopping list

"Oat milk 2× at Lidl for Ben" is all you type. TodoBear works out the item, quantity, store and person, and sorts the list by
aisle in the order you walk through the store. If something is in the wrong aisle, drag it to the right one. Next time it goes
there by itself. The stores you start with depend on your country, and you can change them.

Tap the field and you see what you buy often and what is probably due again. If two people add milk, it is on the
list once, with a higher quantity.

When one of you goes shopping, the others get a notification and can reply with whatever is still missing.

### By voice

You can keep telling Alexa or Google what you need. TodoBear collects it from there: "buy milk" goes on the shopping list,
"Anna: call the dentist tomorrow" goes to Anna. Assist works too. [How to set it up](#voice-input-alexa-google)

### On the phone and the PC

TodoBear is a page in the sidebar of Home Assistant. You can also install it as an app on your phone, tablet or computer. The app
works without a connection as well, for example in the basement of a supermarket, and syncs once you are back online.

### Statistics

You can look up how much of your day you got done, what you keep putting off, and what you bought where. The household
comparison shows only numbers, never anyone's tasks. It also awards three bears: one for the most tasks, one for the most
shopping and one for the quickest. On the 1st of the month everyone gets the winners as a notification with a picture.

After a bigger update, TodoBear shows once what is new. You find it again later in the menu behind your profile picture.

### In automations

An automation can create a task, for example when the battery of a sensor runs low, and tick it off again after the
battery has been changed. [Example](#automations)

TodoBear speaks English and German and follows the theme of your Home Assistant, light or dark. The lists are normal
to-do lists in Home Assistant, so you can use them elsewhere too.

## Who makes this

I'm Milan. I decide what TodoBear should do, and we use it at home every day, which is where many bugs turn up. Most of the
code was written by Claude, the AI from Anthropic, and so was a good part of this text. You can see it in the commits, where
Claude is listed as co-author. If something doesn't work, [tell me](https://github.com/milanreen8-stack/todobear/issues).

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

Home Assistant asks nothing here, one click on "Submit" is enough. Then open TodoBear in the sidebar, and it asks who is taking
part. Everyone who has the Home Assistant app on their phone is already switched on. If someone is missing, it shows how to add
the person in Home Assistant.

Everything else can wait and is in the settings in the app (tap your profile picture): Alexa and Google, the app for your phone,
notifications and sharing with others. When someone who hasn't joined yet opens TodoBear later, it asks whether they want to join
or only see the shopping list.

TodoBear creates the lists it needs with Local To-do: shopping, history,
shared tasks and one for each person. If you already have lists with those names, it uses them. Your dashboards stay as they are.

**For the apps you need https,** through Nabu Casa or your own domain. Browsers only install apps and let them work offline from
such an address. Over `http://homeassistant.local:8123` the page in the sidebar works, but "Install as app" doesn't show up.

**iPhone and iPad:** open TodoBear, go to Settings → Install app and copy the address. Open it in Safari, sign in, tap the share
icon and then "Add to Home Screen".

**Android:** open TodoBear, go to Settings → Install app and tap "Install as app". Chrome opens and offers to install it.

**Windows:** open TodoBear in Chrome or Edge, click "Install as Windows app" on the left and "Install" in the new tab.
To pin it, right-click the icon in the taskbar. Remove it like any app in the Windows settings.

**Mac:** Settings → Install app. In Chrome and Edge the browser installs it, in Safari you add it with File → Add to Dock.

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

## Options

You change most things in TodoBear itself: tap your profile picture, then **Settings**. Everyone picks their own profile
color there. Only Home Assistant administrators see user management, notifications and voice assistants.

If you switch off someone who has tasks, TodoBear asks what should happen to them: keep them stored (if the person joins again,
everything is back), export them as a CSV table, or delete them for good. Tasks in shared lists stay for the others.

Everything, including choosing by label, is also available in Home Assistant:
Settings → Devices & services → TodoBear → Configure opens a menu: **People and push**, **Voice assistants**,
**Set up Alexa and Google Tasks** (step-by-step instructions, what was found, links), **Install the apps**. The device "TodoBear" there has a button that opens the app.

| Option | What it does |
|---|---|
| People | Who uses the app; each person gets their own task list. Removing someone keeps their list. |
| Or: people with this label | Takes the place of the choice above: people who get the label later join automatically. |
| Push prefix | Put in front of every notification, e.g. the name of the home. With several servers, the Home Assistant app shows the name anyway, so better leave it empty. |
| Push when someone goes shopping | On by default. Checking off the first item in the app's shopping mode, or more than three items within 5 minutes, tells the others (at most once in 2 hours per person). They can type what is missing right into the notification. |
| Push "Bears of the month" | On by default. On the 1st of each month at 6 pm everyone gets the busy bear, shopping bear and speedy bear of the past month, with a picture of the bears. Tapping it opens the household statistics of that month. Needs two people or more. |
| Lists for shopping | Alexa or Google lists moved to the shopping list every 2 minutes. |
| Lists for tasks | Alexa or Google lists moved to the person named in the text, or to the shared list ("for us"). |
| Person for unnamed tasks | Gets inbox tasks that name nobody. |
| Labels instead of choosing | To-do lists with these labels are moved as well, also ones added later. |

When someone shares a list with you, you get a push within a minute. Tapping it opens the list. The same goes for lists
from another household, and you are told when your invitation is accepted.

Push notifications go to the phones of a person (Companion app, assigned to the person as device tracker). If a
person has no such phone, or a voice list cannot be read for an hour, TodoBear says so under Settings → System →
Repairs. Due reminders of a person without a phone appear in the notifications of Home Assistant instead (bell in the
sidebar). Everyone sees those, so they name the person but not the task. The TodoBear phone app cannot receive push
notifications by itself. For a bug report, the TodoBear entry under Devices & services offers "Download diagnostics" (no item texts
or names of people and lists in it).

## Voice input (Alexa, Google)

TodoBear takes over the lists of a voice assistant as inbox lists: every 2 minutes it moves their items into the app
and empties them. So don't be surprised if they are empty in the Alexa or Google app.

1. **Bring the lists into Home Assistant as to-do lists:**
   - **Alexa:** in TodoBear tap your profile picture, then **Settings → Alexa**, and sign in with your Amazon account
     (Home Assistant 2026.7 or later). TodoBear uses this to set up the integration **Alexa Devices** and suggests Alexa's
     shopping list and to-do list right away. If you already have the integration, TodoBear finds it by itself.
     TodoBear shows a short code for this that you enter on Amazon's website. You only need your password there.
   - **Google Tasks:** add the integration **Google Tasks** (needs a Google Cloud project with the Tasks API,
     TodoBear explains it step by step under **Settings → Google Tasks**). Every task list appears as a to-do list.
   - **Gemini:** tasks ("add … to my to-dos") go to Google Tasks and come in that way. Shopping lists made with
     Gemini go to Google Keep, which Home Assistant has no built-in integration for. So for shopping, say "create a task:
     buy milk". "Get milk" and "pick up milk" go on the shopping list too, "pick up the kids" stays a task.
2. **Connect them in TodoBear:** tap your profile picture, then **Settings → Voice assistants**. Switch on the lists there; they are only
   emptied after that. Under Settings → Devices & services → TodoBear → Configure → Voice assistants you can give labels
   instead: lists that get the label later are picked up automatically.

Then, for example: "Alexa, put oat milk on my shopping list", or "Alexa, add Anna: call the dentist tomorrow to my
to-do list". A name at the start ("Anna: …") or "for Anna" sends the task to Anna, "for us" to the shared list,
words like "tomorrow" or "on Friday" set the due date. New lists with the label are picked up automatically.

**Assist**, the voice assistant of Home Assistant, needs no setup: "Add oat milk to Shopping" (with the name of your
shopping list) puts the item straight on the list, sorted by store and aisle like an item typed in the app. "My shopping
list" means the list Home Assistant comes with; if you switch it on under
**Settings → Voice assistants → Assist**, TodoBear takes its items over.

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
app. `todo_app.shopping_started` (optional `store`) tells the others that you are out shopping, as the first item checked off in shopping mode does.

## Dashboard cards

The page in the sidebar is all you need. If you want the app in a dashboard as well, add the card **TodoBear: Lists**
(everything) or **TodoBear: Shopping** (shopping list only) from the card picker, no options needed. In YAML:
`type: custom:todo-app-listen` or `type: custom:todo-app-einkauf`. For a page of its own, use a view of type
"Panel (single card)" with the Lists card.

## Sharing with another household

Open the list, tap the share button at the top, then **Share**, **Invite a household** and **Send invitation**. For a new
list, choose it when you create it. That opens the share menu of your phone, and
you send the link by WhatsApp, text message or whatever you use. It lasts 24 hours and works once. Until someone
accepts, you can withdraw the invitation or send it again in the same place. The others tap it and then
**Accept in Home Assistant**, and you get a push. The list then shows up everywhere they use TodoBear, including the TodoBear app. Without the
Home Assistant app on the device: copy the link, open TodoBear, tap your profile picture and choose **Settings → Accept invitation**. After that you are connected, and either side can offer more lists without a link: choose the household by its name, then the people there. Only they get the invitation once both sides have version 0.31, until then everyone there does.

This works from version 0.24 on and is still new. Both sides need at least that version, each in their own Home Assistant. Both keep a full copy of the list. If one side is off, the
other carries on and the changes arrive later. If both change the same task, each field keeps its latest change. Steps
are merged one by one, and if both rewrote the note, both texts stay. Repeating tasks repeat for both, and it doesn't matter who ticks them off; both sides need version 0.28 to see and change the rhythm. You can also give tasks to each other if both sides are up to date. The log of a task names who changed something over there once both sides have version 0.31, until then it shows the name of the household. Files, reminders and My Day stay in the household they belong to. To stop, switch the household off under **Share**. Both keep their copy.

The connected household sees the name of your Home Assistant, the first names and profile colors of the people in TodoBear, and
who added or completed something in a shared list. It never sees your other lists.

From version 0.25 on you can share the shopping list as well. In the shopping list, tap the title, then **Share shopping list**, and choose
the household, or **Invite a household** if you are not connected yet. The other household then finds it under "Shared", named "Shopping" and the name of
your Home Assistant, next to their own shopping list. They see your whole list with your stores and departments and can add, check off and delete
items, also offline. On your side the item says who added it, and one push sums up what is new. Editing
stores, the statistics and "is out shopping" stay with you. You only see their shopping list if they offer it to you too.
When you stop sharing, the list disappears there and yours stays as it is.

The changes go through a second small service I run (a Cloudflare Worker in the EU, the code is in
[`cloud/sync/`](cloud/sync/)), so nobody has to open a port. Everything is encrypted from one Home Assistant to the other,
and the service has no key. It sees that two mailboxes exchange messages, when and how large they are, and deletes each
message once it has arrived, after 30 days at the latest. Treat the link like a key until it is used: whoever opens it first gets the list.
If you never invite anyone, your Home Assistant never contacts this service.

## Shared learning

If you move an item to another department, all other TodoBear installations learn from it too. Once a day yours sends its new
corrections to a small service I run for TodoBear (a Cloudflare Worker, the code is in [`cloud/`](cloud/)) and fetches what
others in your language and country have corrected. Your own corrections always win.

What is sent: the item name (only if it is made of letters, at most 3 words and 30 characters), the department as an
ID such as `chilled`, the language and country of Home Assistant, and a random installation ID. Never sent: people,
stores, notes, tasks, quantities, departments you created yourself. The service stores no IP addresses. It keeps a
salted hash of the installation ID and, for the daily limit, a salted hash of the address that is different every day. The word list is public. You can't switch shared learning off. If the
service can't be reached, the app works as usual.

## Questions

**Do I always have to add the repository address?**
Yes, but only once, because TodoBear isn't in the catalog yet. The button under Installation fills it in for you. After that
you get updates like for any other integration.

**How do I find it in the Marketplace?**
Once you have added the repository, search for `TodoBear`, in one word. With "to do" you get dozens of other entries. The button
under Installation takes you straight to the page.

**Where is my data?**
In your Home Assistant: the lists are Local To-do lists, store settings and learned words are stored by the
integration, files attached to tasks (up to 50 MB each, 200 MB per task) are in the folder `todobear_files` of its configuration. All of it is part of the
Home Assistant backups, so large files make those larger. TodoBear also keeps a copy of each list. If a list comes up empty
after a power failure or with a full disk, TodoBear brings it back and tells you under Settings → System → Repairs. This does not replace
backups.
If you share lists with another household, the keys for that are in the backups too, not encrypted. Someone who gets hold of a backup
could read and change the shared lists with them, so encrypt your backups or keep them somewhere safe. If one does get lost, disconnect
the household in TodoBear and connect again: the old keys then no longer fit.
Besides push notifications (see below), only these things go out: the department corrections for [shared learning](#shared-learning) (item name
and department; no people, stores or tasks), the encrypted changes to lists you share with
[another household](#sharing-with-another-household), signing in and fetching the lists at Amazon or Google if you connect
Alexa or Google Tasks, and, only when Home Assistant cannot be reached, one request of the app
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
If you share lists with another household, stop that first, otherwise the others only see that you can't be reached.
Delete the entry under Settings → Devices & services → TodoBear, then remove TodoBear in the Marketplace and restart.
Your data stays: the to-do lists (delete them under Local To-do if you no longer want them), the folder `todobear_files`
and the settings in `.storage/todo_app`. If you set TodoBear up again, it continues with them.

**Do updates need a restart?**
Usually not, even though the Marketplace always asks for one. Most updates only change the app. Open pages then show "TodoBear
was updated", and tapping **Reload** is enough. If an update does need a restart, the release notes say so.

**Can I use my existing lists?**
Yes. Lists named like the ones TodoBear would create (for example "Shopping" or "Tasks Anna") are taken over. Shopping
items get a store and department, their notes stay; checked-off items move to the history at night. You can rename the
shopping list with a tap on its name, the others in Home Assistant. If two people have the same first name, the second one's list carries the full name.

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
- Checks (GitHub runs them on every push): `pytest -q`, `node --test "cloud/**/test/*.test.mjs" "tests/js/*.test.mjs"`,
  `ruff check --select F,E9 custom_components`, `python3 scripts/build.py --check` (built cards match the source) and
  `node scripts/check_i18n.mjs` (every text of the cards has an English entry) and `node scripts/check_grenzen.mjs`
  (each layer of the cards only uses the layers below it; needs one run of `build.py` before). All at once: `scripts/check_all.sh`.

## License

MIT. The font Roboto Flex in `app/fonts/` is licensed under the SIL Open Font License (see `OFL.txt`).
