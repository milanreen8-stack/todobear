# Data format

TodoBear keeps everything in Home Assistant: the lists are ordinary Local To-do lists, the integration has its own
storage file. This page describes both, and the rules for changing them, so that an update never breaks existing data.

Current versions: **⚙ format 3**, **storage 1.13** (since TodoBear 0.31.9.1).

## Lists

TodoBear finds or creates one Local To-do list per purpose and keeps their entity ids in its storage (`lists`).
The names follow the language of Home Assistant:

| Purpose | German name | English name |
|---|---|---|
| Shopping list | Einkauf | Shopping |
| Shopping history (statistics) | Einkauf Historie | Shopping history |
| Shared tasks | Aufgaben geteilt | Tasks shared |
| Tasks of one person | Aufgaben {Name} | Tasks {name} |

Every item keeps its title in the summary and its state in the to-do status (`needs_action`, `completed`).
Everything else is a **⚙ block** in the description: the character ⚙, a space and a compact JSON object, for example
`⚙ {"l":"Work","d":"2026-12-24","s":"Offen","sub":[]}`.

A shopping item without a ⚙ block is new (typed in another app, or said to a voice assistant): the integration reads
it ("oat milk 2× at Lidl for Ben") and writes the block. A description `source:alexa` or `source:google` tells where
it came from.

### Tasks

| Field | Meaning |
|---|---|
| `l` | List name inside the person's (or the shared) list. `""` (from Alexa, Google or automations) shows up in the default list of the person, see the end of "Attached files". In a group: `Group / List` |
| `tg` | Not used any more and not written since 0.20.17. Older tasks may still have it (usually `[]`); it is ignored and kept |
| `day` | My Day: the date the task is planned for (`YYYY-MM-DD`), own lists |
| `dy` | My Day in the shared list, per person: `{"anna": "2026-12-21"}` (key is the person's slug) |
| `mo` | Position in My Day: `{"d": date, "p": index}`, own lists |
| `mdo` | The same per person in the shared list: `{"anna": {"d": …, "p": …}}` |
| `d` | Due date (`YYYY-MM-DD`). Kept in step with the item's own due date |
| `dn` | Due date last in step with the item's own due date (to notice changes made in Home Assistant's own view) |
| `r` | Reminder, local time `YYYY-MM-DDTHH:MM:00` |
| `rn` | 1 once the reminder push went out, else 0 |
| `rp` | Person who gets the reminder |
| `s` | Status: `Offen`, `In Arbeit`, `Warten` or `Erledigt` (fixed values). Since 0.29.0 the cards only use done or not done; the other values stay stored |
| `sub` | Steps: `[["text", 0], ["text", 1]]` (1 = done) |
| `no` | Note in Markdown: `**bold**`, `*italic*`, `++underline++`, `~~strikethrough~~`, `[text](url)`, `- ` and `1. ` lists, `- [ ]` and `- [x]` checklists, `\` escapes |
| `nach` | Waiting for: `["todo.entity|uid", …]` |
| `c` | Created (ISO time) |
| `cp` | Created by (`person.…`) |
| `x` | Completed by (`person.…`, or `ha` for an automation) |
| `xt` | Completed at (ISO time) |
| `f` | Attached files: `[{"i": id, "n": file name, "s": size in bytes, "t": MIME type}]`. Written by the integration; the files are in `todobear_files`, see below |
| `q` | Created by something else than the app: `ha` (automation), `alexa`, `google` |
| `k` | Key of a task created by an automation (`create_task` adds it once per key) |
| `mv` | How often the task was left over in My Day (counted at midnight) |
| `rr` | Repeats: `{"u": "d", "w", "m" or "y", "n": every n-th}`, plus `"w": [weekdays, Monday is 1]` for weeks, `"t": day` for months and years, or `"a": 1` instead if it counts from the day the task was done. On a completed task: the next one is still to be added |
| `rd` | Only on a later task of such a series: its date in the rhythm. `d` can be moved without changing the rhythm |
| `rz` | Reminder relative to the date in the rhythm, `[days, "HH:MM"]`, so that postponing it does not last |
| `p` | Only in shared lists: who has the task (`person.…`); missing or `""` = everyone. Reminders go to this person |
| `pv` | Who gave it to that person |
| `pr` | Priority: 1 urgent, 2 important, 3 can wait; missing = none |
| `rv` | Uid of the task before it in the series |
| `ro` | On a completed task: the rhythm it had, for when it is unchecked |
| `rh` | On a completed task: what the next one looked like when it was added. If it still does, unchecking removes it |
| `g` | Only in lists shared with another household: the id of the task that is the same in both (Local To-do gives each copy its own uid) |
| `fh` | Only there: how many files the task has in the other household. The files themselves stay there |

In a list shared with another household, `x`, `cp`, `p` and `pv` can also be `h.Name`: someone of the other household, who has no
person here.

### Shopping items

| Field | Meaning |
|---|---|
| `n` | Item name |
| `q` | Quantity, free text (`2×`, `500 g`) |
| `a` | Department |
| `l` | Store |
| `p` | For whom (`person.…`), or `""` |
| `u` | Urgent: 1 or 0 |
| `c` | Added (ISO time); since 0.22.0, items from before do not have it; without a connection the time on the phone. Adding the same item again keeps the first time |
| `s` | Source: `app`, `alexa`, `google` |
| `no` | Note (plain text) the item had before TodoBear sorted it in; missing if there is none |
| `x`, `xt` | Checked off by and at, as for tasks |
| `cp` | Added by: `person.…`, or `h.Name` for someone of another household the list is shared with. Missing for voice assistants, automations and items from before; adding the same item again keeps the first one |
| `g` | Only there: the id of the item that is the same in both households |
| `raw` | Only there, for a moment: what was typed in the other household, until the household the list belongs to has sorted it in |
| `xs` | 1: checked off together with others (multi-select); does not count for the push "… is out shopping" |

### Shopping history

Checked-off items move to the history list every night (and when the cart is cleared). Summary
`Name · YYYY-MM-DD HH:MM #n`, status `completed`, ⚙ block with `n`, `q`, `a`, `l`, `p`, `x` (and `no`, if there is one) as above and `d`, the day
it was bought.

### The item "⚙ Listen"

A completed item with the summary `⚙ Listen` holds the list names; its description is plain JSON without ⚙:

- in a person's task list: the names of the lists, in order, e.g. `["Home", "Work / Reports", "Work / Travel"]`.
  A group without lists is an entry with nothing after the slash, `"Work / "`; it is not a list. An object is a shared
  list the person keeps in one of their groups: `{"s": "Holiday", "g": "Work"}` (0.31). Only they see it there; the
  tasks stay in the shared list
- in the shared task list: the shared lists and who sees them, `[{"n": "Holiday", "p": ["person.anna", "person.ben"]}]`.
  A list shared with another household also has `h`, its id, which is the same in both households

## Storage of the integration

`.storage/todo_app`, Home Assistant's usual storage file, version **1.13**:

| Key | Meaning |
|---|---|
| `stores` | Own stores: `[{"n": name, "w": [words that mean it], "a": [departments in walking order]}]`; empty = the defaults for the country |
| `default` | Default store |
| `emoji` | Emoji of the shopping list |
| `learned` | Departments learned from corrections: `{"oat milk": "Dairy & Eggs"}` |
| `lists` | Entity ids: `shopping`, `history`, `shared`, `persons` (`{"person.anna": "todo.tasks_anna"}`) |
| `cart_hidden_until` | When the cart was last cleared (timestamp) |
| `install_id`, `outbox`, `shared`, `shared_at`, `seeded` | Shared learning: own id, corrections waiting to be sent, corrections from everyone, last exchange, first send done |
| `myday`, `myday_since`, `myday_at` | My Day per person and day, `[planned, done]`; first counted day; last counted day |
| `format` | ⚙ format the lists are in |
| `app_color` | Surface of the phone app in dark mode, as the app reported it (`#rrggbb`), for the manifest; empty = not reported yet |
| `bears_sent` | Month (`YYYY-MM`) whose bears the push on the 1st has announced; empty = none yet |
| `shares` | Shared lists and their people as last seen, `{"Holiday": ["person.anna", "person.ben"]}`, to send a push to people who are new to one; `null` = not looked yet |
| `colors` | Profile color per person: `pink`, `green`, `orange`, `blue`, `teal`, `purple`, `yellow` or `red`. Chosen by the person, else given once and kept |
| `households` | Connected households by mailbox id: name, people, access token and key, messages waiting to be sent, and per list who has it there (`who`) and here (`told`), the tasks as last agreed (each field with the time of its last change) and the ids of deleted ones. A shopping list has `shop` (`own` or `guest`) and `conf` (its stores), and as `guest` also `eid` and `entry` (the to-do list that mirrors it). `via`: links that led to this household again, `via_offer`: the list of the last one. Deleted ones are forgotten after a year (shopping: 90 days) |
| `restored` | Lists brought back from their copy (see below) in the last 7 days: `{"todo.tasks_anna": time}` |
| `notified` | Reminders that are on phones, `{"todo.tasks_anna|uid": ["person.anna"]}`, to take them off once the task is done |
| `assigned` | Open tasks of the shared lists that someone has, `{uid: ["person.anna", 1]}` (1: a push went out, it is taken off once the task is done); `null` = not looked yet |
| `apps` | Who opened TodoBear as an installed app on Android, `{"person.anna": {"url": "https://ha.example.com", "seen": "2026-12-26"}}`: their notifications open the app at this address. Not used any more after 60 days without a visit |
| `invites` | Invitations nobody has accepted yet, by mailbox id, with their secret and the time they end |
| `ended` | Mailboxes that are over, but the service could not be reached to say so: `{id: access token}`. It is told as soon as possible, then the entry goes |

### Keys in backups

`households`, `invites` and `ended` hold secrets, not encrypted, like other files in `.storage`. They are in every backup of Home
Assistant. Diagnostics only contain counts of them.

- `households`: the access token of the mailbox and the key both households encrypt with. Whoever has them can read what is
  exchanged from then on, and send changes to the shared lists in the name of this household.
- `invites`: the token and the secret of a link nobody has accepted yet. It ends after a day.

Disconnecting closes the mailbox, and the keys in older backups open nothing any more. If the service cannot be reached at that
moment, the household is gone here at once, and the mailbox is closed later (`ended`).

## Copies of the lists

Local To-do writes a list straight into its file, so a full disk or a power failure can leave an empty or half one, and
after the next start the list is empty. Every minute the integration therefore copies the files of its lists that changed
to `.storage/todo_app.list.<config entry id>.ics`, written in one go. If a list's own file does not end with
`END:VCALENDAR`, it is written anew from the copy. Changes made in between that another household already has come
back from there. The copies are deleted with the integration.

## Log of the tasks

`.storage/todo_app.log` holds what happened to the tasks (not to shopping items): `{"tasks": {uid: {"e": [entries], "x": time}}}`,
oldest entry first, `x` only once the task is gone. At most 100 entries per task; 30 days after a task is deleted its log
goes too. A lost file only costs the log. An entry:

| Key | Meaning |
|---|---|
| `t` | Time of the change (UTC); without a connection the time on the phone |
| `s` | When it arrived, if that was more than a minute later |
| `w` | Who: `person.x`, `h.Name` (another household), `u.<user id>` (user without a person), `ha`, `alexa`, `google`, empty = unknown |
| `a` | What: `new`, `next`, `title`, `due`, `remind`, `repeat`, `prio`, `for`, `note`, `wait`, `step_add`, `step_del`, `step_done`, `step_open`, `step_name`, `file_add`, `file_del`, `move`, `done`, `open`, `day_add`, `day_del` |
| `v` | Details, usually `[before, after]`. Never the text of a note |
| `o` | Only this person sees the entry (My Day, and what happened before the task was in a shared list) |

## Attached files

The files are in the folder `todobear_files` of the Home Assistant configuration, so they are part of its backups. Per
file: `<id>` (the content), `<id>.json` (name, type, size) and, for pictures, `<id>.thumb` (a small preview). The names
of tasks are not in there; which task a file belongs to is only in the task's `f` field. At most 50 MB per file and
200 MB per task. Every night the integration looks for files that no task mentions any more and deletes those it found
in two nights in a row. If a list cannot be read, it deletes nothing.

Settings of a single device (open view, collapsed groups, bear on or off, offline copy) stay in that browser. How a
person sorts their task lists is in Home Assistant's own user data (key `fue-listen-sortierung`): `{"Work": ["d", 0]}`,
that is per view the order (`d` due, `pr` priority, `c` added, `sub` open steps) and 1 for reversed. My Day always has the person's own order; an entry for it (possible in 0.22.0) is ignored.
Under the empty name is the person's default list, where new tasks from My Day and tasks without a list go: `{"": "Work"}`. Missing, or no list of that name: `Aufgaben`, and without that `Ohne Liste` ("No list"). That list is never in the item with the names of the lists: the cards show it at the end as long as it has tasks.

## Rules for changes

1. **Readers are lenient.** A missing field has its default (`""`, `0`, `[]`), an unknown field is ignored and kept.
2. **Only add.** A new feature gets a new field. An existing field never changes its meaning or type and is never
   renamed. Older versions then keep working with newer data, and the other way round.
3. **Removing or reshaping a field needs a format step.** The ⚙ format number (`ITEM_FORMAT` in `const.py`) goes up by
   one and `ITEM_STEPS` in `core.py` gets a step for it. At the next start the integration brings every list up to
   the new format once and remembers it in `format`; if a list is missing or a write fails, it tries again at the
   next start, so every step must be safe to run twice. The cards stop writing the old field and drop it when they
   save an item.
4. **Storage:** an addition raises `STORAGE_MINOR` and adds a step to `AppStore._async_migrate_func`; older versions keep
   reading the file. A change that older versions could not read raises `STORAGE_VERSION`; older versions then refuse
   the file instead of misreading it.
5. Every change of the format is listed below.

## History

| TodoBear | Change |
|---|---|
| 0.1.0 | ⚙ format 1, storage 1.1 |
| 0.4.0 | Storage: shared learning (`outbox`, `shared`, `shared_at`, `seeded`) |
| 0.7.0 | Tasks: `dn`, the due date is kept in step with the item's own due date |
| 0.12.0 | Notes also know `++underline++`, `~~strikethrough~~` and checklists |
| 0.13.0 | Tasks: `mv`. Storage: `myday`, `myday_since`, `myday_at` |
| 0.14.0 | ⚙ format 2: the unused task field `st` is removed. Storage 1.2: `format` |
| 0.15.5 | Storage 1.3: `app_color` |
| 0.16.0 | Tasks: `f`, folder `todobear_files` |
| 0.17.0 | Shopping items: `xs` |
| 0.18.0 | Shopping items and history: `no` |
| 0.20.0 | Storage 1.4: `bears_sent` |
| 0.20.17 | Tasks: `tg` is no longer written (tasks that have it keep it) |
| 0.22.0 | Shopping items: `c` |
| 0.23.0 | Storage 1.5: `shares` |
| 0.24.0 | Storage 1.6: `households`, `invites`. Tasks: `g`, `fh`, and `h.Name` in `x` and `cp`. List entries: `h` |
| 0.25.0 | Storage 1.7: shopping lists in `households` (`shop`, `conf`, `eid`, `entry`). Shopping items: `cp`, `g`, `raw` |
| 0.27.0 | Item "⚙ Listen": empty groups (`"Work / "`) |
| 0.28.0 | Tasks: `rr`, `rd`, `rz`, `rv`, `ro`, `rh`. Between households: the field `repeat` |
| 0.29.0 | Storage 1.8: `colors`, and `colors` per household. Between households: `c` in the message `who` |
| 0.30.0 | Storage 1.9: `restored`, `notified`. Copies of the lists |
| 0.30.0 | Tasks: `p`, `pv`, `pr`. Storage 1.10: `assigned`. Between households: the fields `for` and `prio` |
| 0.31.0 | New file: log of the tasks. Between households: `w` in a message (who changed which field), kept as `by` with the task. Item "⚙ Listen" of a person: shared lists in groups (`{"s", "g"}`). Between households: `for` in the message `offer` (first names of the people it is for), kept with the offer; ability `pick` |
| 0.31.5 | Storage 1.11: `apps` |
| 0.31.8 | Storage 1.12: `ended` |
| 0.31.9.1 | ⚙ format 3, storage 1.13: the department "Dairy & Chilled" ("Kühlregal") is split into "Dairy & Eggs" ("Milchprodukte") and "Deli Counter" ("Frischetheke"), in shopping items, history, `stores`, `learned` and `shared`. Shared learning: new department ID `deli` |
| 0.31.9.3 | Shopping items: `cp` (added by) in every shopping list, so far only in shared ones |
