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

# Push button "Done": TODO_APP_DONE|<todo entity>|<item uid>
ACTION_DONE = "TODO_APP_DONE"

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
