"""Constants for TodoBear."""

DOMAIN = "todo_app"

# Lovelace cards (todo-app-listen, todo-app-einkauf), served and loaded on every frontend page
URL_FRONTEND = "/todo_app/frontend"
CARDS_FILE = "todo-app.js"
# Loader of the cards (views.CardsView): names the file as it is on disk now, so new cards arrive with a reload
URL_CARDS = "/todo_app/cards.js"
# Picture of the bears in the push "Bears of the month" (views.BearsImageView), put together from baeren/*.png
URL_BEARS = "/todo_app/bears.png"

# Phone app (installable web app)
URL_APP = "/todo_app/app"

# Sidebar page; push notifications open it
PANEL_URL = "todo-app"

# Options
CONF_PERSONS = "persons"
CONF_PERSON_LABEL = "person_label"
CONF_PUSH_PREFIX = "push_prefix"
CONF_INBOX_SHOPPING = "inbox_shopping_label"
CONF_INBOX_TASKS = "inbox_tasks_label"
CONF_INBOX_PERSON = "inbox_person"
CONF_INBOX_SHOPPING_LISTS = "inbox_shopping_lists"
CONF_INBOX_TASKS_LISTS = "inbox_tasks_lists"
# Push to the others when someone goes shopping (on unless switched off)
CONF_SHOPPING_PUSH = "shopping_push"
# Push "Bears of the month" on the 1st at 18:00 (on unless switched off)
CONF_BEARS_PUSH = "bears_push"
# Fresh installation: nobody has said yet who takes part (the app asks on first opening, onboarding.py)
CONF_SETUP_OPEN = "setup_open"
# Integrations whose to-do lists are voice inboxes: Alexa (Alexa Devices, HA 2026.7+) and Google Tasks (also Gemini)
ALEXA = "alexa_devices"
VOICE_PLATFORMS = (ALEXA, "google_tasks")
# Home Assistant's own shopping list (set up with every new Home Assistant): "add milk to my shopping list" lands there
HA_SHOPPING = "shopping_list"

# Push buttons of a reminder: <action>|<todo entity>|<item uid> (done, again in an hour, again tomorrow)
ACTION_DONE = "TODO_APP_DONE"
ACTION_LATER = "TODO_APP_LATER"
ACTION_TOMORROW = "TODO_APP_TOMORROW"
# Push button with a text field on "… is out shopping": the text goes on the shopping list
ACTION_ADD = "TODO_APP_ADD"

# Data format (docs/data-format.md). Stored data of the integration: additions raise STORAGE_MINOR (older versions
# keep reading it), changes they could not read raise STORAGE_VERSION.
STORAGE_VERSION = 1
STORAGE_MINOR = 10
# Version of the ⚙ blocks in the lists; core.ITEM_STEPS brings older blocks up to it once
ITEM_FORMAT = 2
# Shared learning service (cloud/worker.js)
CLOUD_URL = "https://todobear.flat-cloud-04fd.workers.dev"
# Mailboxes between households that share lists (cloud/sync/worker.js)
SYNC_URL = "https://todobear-sync.flat-cloud-04fd.workers.dev"
STORAGE_KEY = DOMAIN
# The log of the tasks (history.py)
LOG_KEY = f"{DOMAIN}.log"

# Profile colors people can choose (the shades are in the cards, frontend-src/design/farben.js), in the order in which
# they are given to people who have not chosen one
COLORS = ["pink", "green", "orange", "blue", "teal", "purple", "yellow", "red"]

# Service fields of update_shopping_item → keys in the item's ⚙ block
SHOPPING_FIELDS = {"name": "n", "department": "a", "store": "l", "person": "p", "urgent": "u", "quantity": "q", "note": "no"}
