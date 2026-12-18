"""Constants for To Do."""

DOMAIN = "todo_app"

# Lovelace cards (todo-app-listen, todo-app-einkauf), served and loaded on every frontend page
URL_FRONTEND = "/todo_app/frontend"
CARDS_FILE = "todo-app.js"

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
# Integrations whose to-do lists are voice inboxes: Alexa (Alexa Devices, HA 2026.7+) and Google Tasks (also Gemini)
VOICE_PLATFORMS = ("alexa_devices", "google_tasks")

# Push buttons of a reminder: <action>|<todo entity>|<item uid> (done, again in an hour, again tomorrow)
ACTION_DONE = "TODO_APP_DONE"
ACTION_LATER = "TODO_APP_LATER"
ACTION_TOMORROW = "TODO_APP_TOMORROW"
# Push button with a text field on "… is out shopping": the text goes on the shopping list
ACTION_ADD = "TODO_APP_ADD"

STORAGE_VERSION = 1
# Shared learning service (cloud/worker.js)
CLOUD_URL = "https://todobear.flat-cloud-04fd.workers.dev"
STORAGE_KEY = DOMAIN

# Service fields of update_shopping_item → keys in the item's ⚙ block
SHOPPING_FIELDS = {"department": "a", "store": "l", "person": "p", "urgent": "u", "quantity": "q"}

# Predecessor (YAML packages): taken over once on first start, if present
LEGACY_LEARNED = "todo.einkauf_worter"
LEGACY_STORES = "sensor.einkauf_laeden"
LEGACY_CART = "input_datetime.einkauf_wagen_geleert"
