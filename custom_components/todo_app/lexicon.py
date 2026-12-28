"""Language and country data for the shopping and task parser.

Departments have language-neutral ids and a name per language (German, English). Default stores depend on the
country set in Home Assistant (local chains, department order as walked in the store); for other countries the
defaults of the language apply. Households edit their stores in the card, the defaults only apply until then.
"""

from __future__ import annotations

from typing import Any

# Department id → name per language
DEPARTMENTS: dict[str, dict[str, str]] = {
    "produce": {"de": "Obst & Gemüse", "en": "Fruit & Vegetables"},
    "bakery": {"de": "Brot & Backwaren", "en": "Bakery"},
    "chilled": {"de": "Milchprodukte", "en": "Dairy & Eggs"},
    "meat": {"de": "Fleisch & Wurst", "en": "Meat & Fish"},
    "deli": {"de": "Frische Theke", "en": "Deli Counter"},
    "pantry": {"de": "Trockenware", "en": "Pantry"},
    "snacks": {"de": "Süßes & Snacks", "en": "Sweets & Snacks"},
    "frozen": {"de": "Tiefkühl", "en": "Frozen"},
    "drinks": {"de": "Getränke", "en": "Drinks"},
    "care": {"de": "Drogerie", "en": "Personal care"},
    "household": {"de": "Haushalt", "en": "Household"},
    "other": {"de": "Sonstiges", "en": "Other"},
    "tools": {"de": "Werkzeug", "en": "Tools"},
    "small_parts": {"de": "Schrauben & Kleinteile", "en": "Screws & Small parts"},
    "electrical": {"de": "Elektro", "en": "Electrical"},
    "paint": {"de": "Farben & Lacke", "en": "Paint"},
    "plumbing": {"de": "Sanitär", "en": "Plumbing"},
    "wood": {"de": "Holz", "en": "Wood"},
    "garden": {"de": "Garten", "en": "Garden"},
    "furniture": {"de": "Möbel", "en": "Furniture"},
    "storage": {"de": "Aufbewahrung", "en": "Storage"},
    "kitchen": {"de": "Küche & Essen", "en": "Kitchen & Dining"},
    "textiles": {"de": "Textilien", "en": "Textiles"},
    "lighting": {"de": "Beleuchtung", "en": "Lighting"},
    "decor": {"de": "Deko", "en": "Decor"},
    "swedish": {"de": "Schwedenshop", "en": "Swedish food"},
    "bulk": {"de": "Gastro & Großpackungen", "en": "Bulk"},
}

# Names departments had before (until 0.31), with their language: "chilled" was one for everything in the fridge
OLD_CHILLED = {"Kühlregal": "de", "Dairy & Chilled": "en"}

# Keywords per language and department (lower case, matched inside the item name; the longest match wins)
WORDS: dict[str, dict[str, list[str]]] = {
    "de": {
        "produce": ["obst", "gemüse", "apfel", "äpfel", "banane", "birne", "orange", "zitrone", "limette", "trauben", "beeren", "erdbeer", "heidelbeer", "himbeer", "mango", "ananas", "avocado", "kiwi", "melone", "tomate", "gurke", "paprika", "zwiebel", "knoblauch", "kartoffel", "karotte", "möhre", "salat", "rucola", "spinat", "brokkoli", "blumenkohl", "zucchini", "aubergine", "pilz", "champignon", "lauch", "porree", "ingwer", "kräuter", "petersilie", "basilikum", "schnittlauch", "koriander", "sellerie", "kohl", "radieschen", "süßkartoffel", "mais", "frühlingszwiebel", "obst", "gemüse", "butternut", "eisberg", "paradeiser", "marille", "rüebli", "karfiol", "fisolen", "kukuruz", "zwetschke", "zwetschge", "pflaume", "pfirsich", "ribisel", "schwammerl", "peterli", "kürbis"],
        "bakery": ["brot", "brötchen", "semmel", "toast", "baguette", "croissant", "brezel", "laugen", "kuchen", "wrap", "tortilla", "knäcke", "gipfeli", "weggli", "palatschinken"],
        "chilled": ["milch", "joghurt", "quark", "butter", "käse", "mozzarella", "feta", "parmesan", "gouda", "sahne", "schmand", "creme fraiche", "frischkäse", "eier", " ei ", "skyr", "pudding", "margarine", "kefir", "buttermilch", "mascarpone", "ricotta", "topfen", " rahm ", "sauerrahm", "schlagrahm", "schlagobers"],
        "deli": ["hummus", "tofu", "allioli", "aioli", "tzatziki", "guacamole", "antipasti", "feinkost", "fleischsalat", "nudelsalat", "kartoffelsalat", "krautsalat", "flammkuchenteig", "blätterteig", "pizzateig", "frische nudeln", "gnocchi", "fisch", "lachs", "garnelen", "forelle", "matjes"],
        "meat": ["hähnchen", "huhn", "hühnchen", "pute", "rind", "hack", "schwein", "steak", "schnitzel", "wurst", "salami", "schinken", "speck", "bacon", "würstchen", "aufschnitt", "chorizo", "fleisch", "faschiertes", "hendl", "poulet", "cervelat", "cervelas"],
        "pantry": ["nudeln", "pasta", "spaghetti", "reis", "mehl", "zucker", "salz", "pfeffer", "gewürz", "öl", "essig", "kaffee", "tee", "müsli", "haferflocken", "cornflakes", "konserve", "dose", "tomatenmark", "passierte", "linsen", "bohnen", "kichererbsen", "brühe", "senf", "ketchup", "mayo", "pesto", "soße", "sauce", "honig", "marmelade", "nutella", "erdnussbutter", "backpulver", "hefe", "couscous", "bulgur", "quinoa", "nüsse", "mandeln", "kokosmilch", "kondensmilch", "powidl", "thunfisch", "fischsauce", "fischsoße"],
        "snacks": ["schokolade", "chips", "kekse", "gummibär", "süßigkeiten", "bonbon", "riegel", "popcorn", "cracker", "salzstangen", "eis am stiel", "reiswaffel"],
        "frozen": ["tiefkühl", "tk ", "pizza", "pommes", "eis", "erbsen", "spinat tk", "fischstäbchen", "gefroren"],
        "drinks": ["getränk", "wasser", "sprudel", "saft", "cola", "limo", "bier", "wein", "sekt", "prosecco", "schorle", "eistee", "mate", "energy", "tonic", "gin", "whisky", "rum", "vodka", "orangensaft", "apfelsaft", "traubensaft", "tomatensaft", "kirschsaft", "birnensaft", "möhrensaft", "karottensaft", "ananassaft", "mangosaft", "almdudler", "rivella"],
        "care": ["zahnpasta", "zahnbürste", "zahnseide", "duschgel", "shampoo", "spülung", "seife", "deo", "creme", "lotion", "rasier", "klopapier", "toilettenpapier", "taschentücher", "watte", "wattestäbchen", "pflaster", "tampons", "binden", "kosmetik", "make-up", "sonnencreme", "nagellack", "haargummi", "tabletten", "vitamin", "windel", "feuchttücher", "ibuprofen", "paracetamol", "aspirin", "hustensaft", "nasenspray", "babynahrung", "babybrei"],
        "tools": ["hammer", "schraubendreher", "schraubenzieher", "bohrer", "bits", "säge", "zange", "wasserwaage", "akkuschrauber", "bohrmaschine", "cuttermesser", "cutter", "maßband", "zollstock", "inbus", "werkzeug"],
        "small_parts": ["schraube", "dübel", "nagel", "nägel", "unterlegscheibe", "kabelbinder", "klebeband", "panzerband", "gewebeband", "silikon", "montagekleber", "sekundenkleber", "kleber", "winkel", "scharnier", "gewindestange"],
        "electrical": ["kabel", "verlängerungskabel", "steckdosenleiste", "mehrfachsteckdose", "lüsterklemme", "wago", "schalter", "sicherung", "leuchtmittel"],
        "paint": ["wandfarbe", "farbe", "lack", "pinsel", "farbrolle", "abdeckfolie", "malerkrepp", "kreppband", "grundierung", "spachtel", "acryl", "lasur"],
        "plumbing": ["duschkopf", "brauseschlauch", "siphon", "dichtung", "wasserhahn", "armatur", "abfluss", "perlator", "klobrille"],
        "wood": ["holz", "brett", "latte", "leiste", "spanplatte", "osb", "mdf", "kantholz"],
        "garden": ["blumenerde", "erde", "dünger", "samen", "saatgut", "blumentopf", "übertopf", "gartenschlauch", "rasen", "pflanze", "rindenmulch"],
        "furniture": ["regal", "schrank", "kommode", "tisch", "stuhl", "sofa", "bettgestell", "matratze", "hocker"],
        "storage": ["aufbewahrung", "korb", "körbe", "kleiderbügel", "skubb", "samla", "organizer", "ordnungsbox"],
        "kitchen": ["teller", "tasse", "becher", "besteck", "pfanne", "kochtopf", "schneidebrett", "schüssel", "trinkglas", "weingläser", "messer", "sieb"],
        "textiles": ["handtuch", "handtücher", "bettwäsche", "kissen", "decke", "vorhang", "gardine", "teppich", "laken", "spannbettlaken"],
        "lighting": ["lampe", "leuchte", "lichterkette", "led"],
        "decor": ["bilderrahmen", "vase", "teelicht", "deko", "kunstpflanze"],
        "swedish": ["köttbullar", "dajm", "lingonsylt", "preiselbeer", "zimtschnecke", "schwedenshop"],
        "bulk": ["großpackung", "gastro", "karton", "vorrat"],
        "household": ["spülmittel", "spültabs", "tabs", "waschmittel", "weichspüler", "müllbeutel", "müllsack", "küchenrolle", "alufolie", "frischhaltefolie", "backpapier", "schwamm", "reiniger", "putzmittel", "entkalker", "batterien", "kerzen", "glühbirne", "servietten", "gefrierbeutel", "filter", "hundefutter", "katzenfutter", "tierfutter", "katzenstreu"],
    },
    "en": {
        "produce": ["fruit", "vegetable", "apple", "banana", "pear", "orange", "lemon", "lime", "grape", "berries", "strawberr", "blueberr", "raspberr", "mango", "pineapple", "avocado", "kiwi", "melon", "tomato", "cucumber", "pepper", "onion", "garlic", "potato", "carrot", "lettuce", "salad", "rocket", "arugula", "spinach", "broccoli", "cauliflower", "zucchini", "courgette", "eggplant", "aubergine", "mushroom", "leek", "ginger", "herbs", "parsley", "basil", "chives", "coriander", "cilantro", "celery", "cabbage", "radish", "sweet potato", "corn", "spring onion", "fruit", "vegetable", "veggies", "butternut", "squash", "peach", "plum", "cherries"],
        "bakery": ["bread", "rolls", "bun", "toast", "baguette", "croissant", "pretzel", "bagel", "cake", "muffin", "wrap", "tortilla"],
        "chilled": ["milk", "yogurt", "yoghurt", "butter", "cheese", "mozzarella", "feta", "parmesan", "cheddar", "cream", "sour cream", "cream cheese", "eggs", " egg ", "pudding", "margarine", "kefir", "buttermilk", "mascarpone", "ricotta", "eggnog", "half and half"],
        "deli": ["hummus", "tofu", "aioli", "tzatziki", "guacamole", "antipasti", "coleslaw", "potato salad", "pasta salad", "puff pastry", "pizza dough", "fresh pasta", "gnocchi"],
        "meat": ["chicken", "turkey", "beef", "mince", "ground beef", "pork", "steak", "sausage", "salami", "ham", "bacon", "salmon", "fish", "tuna", "shrimp", "prawns", "cold cuts", "chorizo", "pepperoni"],
        "pantry": ["noodles", "pasta", "spaghetti", "rice", "flour", "sugar", "salt", "black pepper", "spice", "oil", "vinegar", "coffee", "tea", "cereal", "oats", "porridge", "cornflakes", "canned", "tin", "tomato paste", "lentils", "beans", "chickpeas", "stock", "broth", "mustard", "ketchup", "mayo", "pesto", "sauce", "honey", "jam", "nutella", "peanut butter", "baking powder", "yeast", "couscous", "quinoa", "nuts", "almonds", "coconut milk", "chicken stock", "beef stock", "vegetable stock", "chicken broth", "beef broth", "vegetable broth", "baking soda", "peppermint"],
        "snacks": ["chocolate", "chips", "crisps", "cookies", "biscuits", "gummy", "candy", "sweets", "bar", "popcorn", "crackers", "pretzels", "rice", "cake"],
        "frozen": ["frozen", "pizza", "fries", "ice cream", "peas", "fish fingers", "fish sticks"],
        "drinks": ["drinks", "water", "sparkling", "juice", "cola", "coke", "soda", "lemonade", "beer", "wine", "champagne", "prosecco", "iced tea", "energy drink", "tonic", "gin", "whisky", "whiskey", "rum", "vodka", "orange juice", "apple juice", "grape juice", "tomato juice", "pineapple juice", "cranberry juice", "carrot juice", "ginger ale", "ginger beer"],
        "care": ["toothpaste", "toothbrush", "floss", "shower gel", "body wash", "shampoo", "conditioner", "soap", "deodorant", "lotion", "razor", "shaving", "toilet paper", "tissues", "cotton", "plasters", "band-aid", "tampons", "pads", "makeup", "sunscreen", "nail polish", "hair tie", "tablets", "vitamin", "diaper", "nappies", "baby wipes", "baby food", "loo roll", "ibuprofen", "paracetamol", "painkiller", "cough syrup"],
        "tools": ["hammer", "screwdriver", "drill", "bits", "saw", "pliers", "spirit level", "utility knife", "tape measure", "allen key", "tool"],
        "small_parts": ["screw", "anchor", "dowel", "nail", "washer", "cable tie", "zip tie", "tape", "duct tape", "silicone", "glue", "superglue", "bracket", "hinge", "threaded rod"],
        "electrical": ["cable", "extension cord", "extension lead", "power strip", "terminal", "wago", "switch", "fuse", "bulb"],
        "paint": ["paint", "varnish", "lacquer", "brush", "roller", "drop cloth", "masking tape", "primer", "filler", "acrylic", "stain"],
        "plumbing": ["shower head", "shower hose", "siphon", "seal", "gasket", "faucet", "tap", "drain", "aerator", "toilet seat"],
        "wood": ["wood", "board", "plank", "batten", "chipboard", "osb", "mdf", "lumber", "timber"],
        "garden": ["potting soil", "soil", "compost", "fertilizer", "seeds", "flower pot", "planter", "garden hose", "lawn", "plant", "mulch"],
        "furniture": ["shelf", "cabinet", "wardrobe", "dresser", "table", "chair", "sofa", "couch", "bed frame", "mattress", "stool"],
        "storage": ["storage", "basket", "hanger", "organizer", "storage box"],
        "kitchen": ["plate", "cup", "mug", "cutlery", "pan", "pot", "cutting board", "bowl", "glass", "wine glass", "knife", "sieve", "colander"],
        "textiles": ["towel", "bedding", "bed linen", "pillow", "cushion", "blanket", "curtain", "rug", "carpet", "sheet", "fitted sheet"],
        "lighting": ["lamp", "light", "fairy lights", "string lights", "led"],
        "decor": ["picture frame", "frame", "vase", "tealight", "decor", "artificial plant"],
        "swedish": ["meatballs", "köttbullar", "daim", "lingonberry", "cinnamon bun"],
        "household": ["dish soap", "washing-up liquid", "dishwasher tabs", "tabs", "detergent", "laundry", "fabric softener", "trash bags", "bin bags", "garbage bags", "paper towels", "kitchen roll", "foil", "cling film", "plastic wrap", "baking paper", "parchment", "sponge", "cleaner", "descaler", "batteries", "candles", "light bulb", "napkins", "freezer bags", "filter", "washing up liquid", "dog food", "cat food", "pet food", "cat litter"],
    },
}

# Department order per kind of store (as walked through the store)
FOOD = ["produce", "bakery", "chilled", "meat", "deli", "pantry", "snacks", "frozen", "drinks", "care", "household", "other"]
DISCOUNT = ["produce", "chilled", "meat", "deli", "pantry", "snacks", "drinks", "frozen", "bakery", "care", "household", "other"]
DRUG = ["care", "household", "pantry", "snacks", "other"]
HARDWARE = ["tools", "small_parts", "electrical", "paint", "plumbing", "wood", "garden", "other"]
HOME = ["furniture", "storage", "kitchen", "textiles", "lighting", "decor", "swedish", "other"]
BULK = FOOD[:-1] + ["bulk", "other"]

# Default stores: name, keywords (lower case, "bei Aldi" / "at Tesco"), department order. Country lists use the local
# names of the chains; "de" and "en" are the defaults for countries without a list.
STORES: dict[str, list[tuple[str, list[str], list[str]]]] = {
    "de": [
        ("Rewe/Edeka", ["rewe", "edeka"], FOOD),
        ("Aldi/Netto", ["aldi", "netto"], DISCOUNT),
        ("dm/Rossmann", ["dm", "rossmann"], DRUG),
        ("Baumarkt", ["baumarkt", "obi", "hornbach", "bauhaus", "toom", "hagebau"], HARDWARE),
        ("Metro", ["metro"], BULK),
        ("IKEA", ["ikea"], HOME),
    ],
    "en": [
        ("Supermarket", ["supermarket", "grocery", "groceries", "aldi", "lidl", "tesco", "walmart", "kroger", "safeway"], FOOD),
        ("Drugstore", ["drugstore", "pharmacy", "chemist", "boots", "cvs", "walgreens"], DRUG),
        ("Hardware store", ["hardware", "hardware store", "home depot", "lowes", "b&q"], HARDWARE),
        ("IKEA", ["ikea"], HOME),
    ],
    "AT": [
        ("Billa/Spar", ["billa", "spar", "interspar", "merkur"], FOOD),
        ("Hofer/Lidl", ["hofer", "lidl", "penny"], DISCOUNT),
        ("dm/Bipa", ["dm", "bipa"], DRUG),
        ("Baumarkt", ["baumarkt", "obi", "hornbach", "bauhaus", "hagebau", "lagerhaus"], HARDWARE),
        ("Metro", ["metro"], BULK),
        ("IKEA", ["ikea"], HOME),
    ],
    "CH": [
        ("Migros/Coop", ["migros", "coop"], FOOD),
        ("Aldi/Lidl", ["aldi", "lidl", "denner"], DISCOUNT),
        ("Drogerie", ["drogerie", "dm", "müller"], DRUG),
        ("Baumarkt", ["baumarkt", "jumbo", "hornbach", "bauhaus", "obi", "do it"], HARDWARE),
        ("IKEA", ["ikea"], HOME),
    ],
    "ES": [
        ("Mercadona", ["mercadona"], FOOD),
        ("Lidl/Aldi", ["lidl", "aldi", "dia"], DISCOUNT),
        ("Carrefour/Eroski", ["carrefour", "eroski", "alcampo", "hipercentro", "spar"], FOOD),
        ("Droguería", ["drogueria", "droguería", "primor", "druni", "clarel"], DRUG),
        ("Bricolaje", ["bricolaje", "leroy merlin", "leroy", "bricomart", "bauhaus", "ferreteria", "ferretería"], HARDWARE),
        ("IKEA", ["ikea"], HOME),
    ],
    "GB": [
        ("Tesco/Sainsbury's", ["tesco", "sainsburys", "sainsbury's", "asda", "morrisons", "waitrose", "co-op"], FOOD),
        ("Aldi/Lidl", ["aldi", "lidl"], DISCOUNT),
        ("Boots/Superdrug", ["boots", "superdrug"], DRUG),
        ("B&Q/Wickes", ["b&q", "wickes", "homebase", "screwfix"], HARDWARE),
        ("IKEA", ["ikea"], HOME),
    ],
    "US": [
        ("Grocery store", ["grocery", "walmart", "kroger", "safeway", "publix", "whole foods", "trader joe's", "target"], FOOD),
        ("Costco", ["costco", "sam's club"], BULK),
        ("CVS/Walgreens", ["cvs", "walgreens"], DRUG),
        ("Home Depot/Lowe's", ["home depot", "lowe's", "lowes"], HARDWARE),
        ("IKEA", ["ikea"], HOME),
    ],
}

STORES["DE"] = STORES["de"]

# Grammar of the free-text parser per language
GRAMMAR: dict[str, dict[str, Any]] = {
    "de": {
        "urgent": "dringend|wichtig|asap",
        "store_prep": "bei|beim|von|vom|im|in|für|fuer|aus",
        "for": "für|fuer",
        "numbers": {"ein": "1", "eine": "1", "einen": "1", "zwei": "2", "drei": "3", "vier": "4", "fünf": "5", "sechs": "6", "sieben": "7", "acht": "8", "neun": "9", "zehn": "10", "zwölf": "12"},
        "units_front": "x|×|mal|stück|stk|kg|g|gramm|l|liter|ml|pack|packung|packungen|flaschen|flasche|dosen|dose|kisten|kiste|beutel|bund|becher|gläser|glas|kilo|kilos|pfund|cl|dl|kasten|kästen|tüte|tüten|rolle|rollen|tafel|tafeln|netz|netze|kopf|köpfe|stange|stangen|scheibe|scheiben|sack|säcke|tube|tuben|kanister|päckchen|paket|pakete|eimer|paar|dutzend",
        "units_back": "x|×|kg|g|gramm|kilo|pfund|l|liter|ml|cl|dl|stück|pack|packungen|flaschen|dosen|kisten|kästen|tüten|rollen|tafeln|beutel|gläser",
        "units_count": ["", "x", "×", "mal", "stück", "stk"],
        "qty_filler": "",
        "few": "ein paar|einige", "dozen": "(?:ein )?dutzend",
        "shared": "uns|beide|alle",
        "possessive": "s",
        "day_prep": "bis|am|zum",
        # Next to a day they belong to it ("jeden Montag", "heute Abend"): the title keeps the day then
        "day_before": "jede|jeden|jeder|nächste|nächsten|nächster|diese|diesen|kommenden|immer|ab|seit|vor|nach|von|und|oder",
        "day_after": "früh|morgen|vormittag|mittag|nachmittag|abend|nacht|und|oder|bis",
        "days": {"heute": 0, "morgen": 1, "übermorgen": 2},
        "weekdays": ["montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag", "sonntag"],
        # Voice tasks that are shopping items (parser.py, shopping_from_task): shop always, shop_fetch only for groceries,
        # because people and parcels are fetched too. The group is the item. "Kauf der Wohnung" is a noun, not "kauf Milch"
        "shop": [
            r"kaufe?\s+(?!(?:der|des|von|vom|einer|eines)\s)(.+?)(?:\s+ein)?",
            r"(?:einkaufen|einkauf|einkaufsliste|kaufen)\s*:\s*(.+)",
            r"(.+?)(?:\s+zu)?\s+(?:(?:ein)?kaufen|einzukaufen|besorgen)",
            r"(?:(?:setze?|schreibe?|packe?|füge)\s+)?(.+?)\s+(?:auf|zur|zu der)\s+(?:(?:die|meine|unsere)\s+)?einkaufsliste(?:\s+(?:zu\s+)?(?:setzen|schreiben|packen|hinzu|hinzufügen))?",
        ],
        "shop_fetch": [r"hole?\s+(.+)", r"(.+?)(?:\s+zu)?\s+holen"],
        "shop_filler": r"(?:(?:bitte|noch|mal|schnell)\s+)+",
        # Any of these in it: fetched from or for somewhere, not bought
        "fetch_from": "aus|von|vom|zum|zur|in|im|auf|bei|beim|für|mit|nach",
        "word_start": r"(?:^|[\s-]|\w{3})", "word_end": "(?:n|en|e|er|s|es)?$",
        "not_bought": ["watte"],  # Krawatte
        "list_shopping": "Einkauf",
        "list_history": "Einkauf Historie",
        "list_shared": "Aufgaben geteilt",
        "list_person": "Aufgaben {name}",
        "tasks": "Aufgaben",
        "done": "Erledigt",
        "step": "Schritt",
        "steps": "Schritte",
        "open": "offen",
        "later": "1 Std.",
        "tomorrow": "Morgen",
        "reminder": "Erinnerung",
        "trip": "{name} kauft ein",
        "trip_items": "{n} Artikel offen",
        "trip_one": "1 Artikel offen",
        "trip_none": "Nichts mehr offen",
        "trip_ask": "Fehlt noch was?",
        "add": "Hinzufügen",
        "add_hint": "z. B. Hafermilch 2×",
        "share": "Liste von {name}",
        "quoted": "„{x}“",
        "share_items": "{n} offene Aufgaben",
        "share_one": "1 offene Aufgabe",
        "share_none": "Noch keine offenen Aufgaben",
        "assigned": "Aufgabe von {name}",
        "assigned_none": "Neue Aufgabe",
        "household_offer": "Liste von {name}",
        "household_offer_line": "„{list}“, zum Annehmen tippen",
        "household_offer_text": "Aus dem Haushalt „{home}“.",
        "household_accepted": "{name} macht mit",
        "household_accepted_line": "Liste „{list}“ angenommen",
        "household_accepted_text": "Ihr habt jetzt beide dieselbe Liste.",
        "household_declined": "{name} lehnt ab",
        "household_declined_line": "Liste „{list}“",
        "household_declined_text": "Die Liste bleibt nur bei dir.",
        "household_left": "Nicht mehr geteilt",
        "household_left_line": "Liste „{list}“ mit {name}",
        "household_left_text": "Ihr behaltet beide eure Kopie.",
        "household_shop_accepted": "{name} macht mit",
        "household_shop_accepted_line": "Sieht jetzt eure Einkaufsliste",
        "household_shop_accepted_text": "Der Haushalt „{home}“ kann dort eintragen und abhaken.",
        "household_shop_gone": "Nicht mehr geteilt",
        "household_shop_gone_line": "Eure Einkaufsliste mit {name}",
        "household_shop_gone_text": "Bei euch bleibt alles, wie es ist.",
        "household_shop_left": "Nicht mehr geteilt",
        "household_shop_left_line": "Einkaufsliste von {name}",
        "household_shop_left_text": "„{list}“ ist bei euch nicht mehr da.",
        "shop_added": "Neu von {name}",
        "shop_added_text": "Steht auf eurer Einkaufsliste.",
        "and": "und",
        "due_for": "Erinnerung fällig für {name}",
        "due_text": "Steht hier, weil kein Handy mit der Home-Assistant-App zugeordnet ist.",
        "due_open": "TodoBear öffnen",
        "csv": ["Aufgabe", "Liste", "Status", "Fällig", "Erinnerung", "Schritte", "Notiz", "Erstellt", "Erledigt am"],
        "csv_open": "Offen",
        "csv_done": "Erledigt",
    },
    "en": {
        "urgent": "urgent|important|asap",
        "store_prep": "at|from|in|for",
        "for": "for",
        "numbers": {"a": "1", "an": "1", "one": "1", "two": "2", "three": "3", "four": "4", "five": "5", "six": "6", "seven": "7", "eight": "8", "nine": "9", "ten": "10", "twelve": "12", "dozen": "12"},
        "units_front": "x|×|times|pcs|pc|piece|pieces|kg|g|grams|lb|lbs|oz|l|liter|litre|liters|litres|ml|pack|packs|bottle|bottles|can|cans|box|boxes|bag|bags|bunch|bunches|jar|jars|pound|pounds|ounce|ounces|kilo|kilos|gal|gallon|gallons|qt|quart|quarts|pt|pint|pints|cups|dozen|loaf|loaves|roll|rolls|heads|sticks|clove|cloves|case|cases|carton|cartons|tub|tubs|tube|tubes|slices|pair|pairs",
        "units_back": "x|×|kg|g|grams|lb|lbs|pounds|oz|l|ml|pcs|gallon|gallons|quarts|pints|pack|packs|bottles|cans|boxes|bags|jars|loaves|rolls|dozen",
        "units_count": ["", "x", "×", "times", "pcs", "pc", "piece", "pieces"],
        "qty_filler": "^of\\s+",
        "few": "a few|a couple of|a couple|some", "dozen": "a dozen",
        "shared": "us|both|all|everyone",
        "possessive": "'s",
        "day_prep": "by|on|until",
        "day_before": "every|each|next|this|last|from|since|before|after|and|or",
        "day_after": "morning|noon|afternoon|evening|night|and|or|to|until",
        "days": {"today": 0, "tomorrow": 1},
        "weekdays": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        "shop": [
            r"(?:add\s+)?(?:to\s+)?buy\s+(.+)",
            r"(?:shopping|shopping list|groceries|buy)\s*:\s*(.+)",
            r"(?:(?:add|put)\s+)?(.+?)\s+(?:to|on)\s+(?:(?:the|my|our)\s+)?shopping list",
        ],
        "shop_fetch": [r"(?:to\s+)?(?:get|grab|fetch|pick up)\s+(.+)"],
        "shop_filler": r"(?:(?:please|some|more)\s+)+",
        "fetch_from": "from|for|at|with|to|off|in|on|out",
        "word_start": r"(?:^|[\s-])", "word_end": "(?:s|es|y|ies)?$",
        "not_bought": ["laundry"],
        "list_shopping": "Shopping",
        "list_history": "Shopping history",
        "list_shared": "Tasks shared",
        "list_person": "Tasks {name}",
        "tasks": "Tasks",
        "done": "Done",
        "step": "step",
        "steps": "steps",
        "open": "open",
        "later": "1 hr",
        "tomorrow": "Tomorrow",
        "reminder": "Reminder",
        "trip": "{name} is shopping",
        "trip_items": "{n} items left",
        "trip_one": "1 item left",
        "trip_none": "Nothing left",
        "trip_ask": "Anything missing?",
        "add": "Add",
        "add_hint": "e.g. oat milk 2×",
        "share": "List from {name}",
        "quoted": "\"{x}\"",
        "share_items": "{n} open tasks",
        "share_one": "1 open task",
        "share_none": "No open tasks yet",
        "assigned": "Task from {name}",
        "assigned_none": "New task",
        "household_offer": "List from {name}",
        "household_offer_line": "\"{list}\", tap to accept",
        "household_offer_text": "From the household \"{home}\".",
        "household_accepted": "{name} joined",
        "household_accepted_line": "Accepted the list \"{list}\"",
        "household_accepted_text": "You both have the same list now.",
        "household_declined": "{name} declined",
        "household_declined_line": "List \"{list}\"",
        "household_declined_text": "The list stays with you only.",
        "household_left": "No longer shared",
        "household_left_line": "List \"{list}\" with {name}",
        "household_left_text": "You both keep your copy.",
        "household_shop_accepted": "{name} joined",
        "household_shop_accepted_line": "Now sees your shopping list",
        "household_shop_accepted_text": "The household \"{home}\" can add items and check them off.",
        "household_shop_gone": "No longer shared",
        "household_shop_gone_line": "Your shopping list with {name}",
        "household_shop_gone_text": "Nothing changes on your side.",
        "household_shop_left": "No longer shared",
        "household_shop_left_line": "Shopping list from {name}",
        "household_shop_left_text": "\"{list}\" is no longer here.",
        "shop_added": "New from {name}",
        "shop_added_text": "On your shopping list now.",
        "and": "and",
        "due_for": "Reminder due for {name}",
        "due_text": "Shown here because no phone with the Home Assistant app is assigned.",
        "due_open": "Open TodoBear",
        "csv": ["Task", "List", "Status", "Due", "Reminder", "Steps", "Note", "Created", "Completed on"],
        "csv_open": "Open",
        "csv_done": "Done",
    },
}


def _lang(language: str | None) -> str:
    return "de" if (language or "").lower().startswith("de") else "en"


lang_of = _lang


def list_shown(name: str, language: str | None) -> str:
    """The first list is always called "Aufgaben" in the data, the one for tasks without a list "Ohne Liste"; people see them in their language."""
    return {"Aufgaben": "Tasks", "Ohne Liste": "No list"}.get(name, name) if _lang(language) != "de" else name


def lex(language: str | None) -> dict[str, Any]:
    """Grammar plus keywords by department name and of groceries, and the name of the catch-all department, for one language."""
    lang = _lang(language)
    return {
        **GRAMMAR[lang],
        "other": DEPARTMENTS["other"][lang],
        "words": {DEPARTMENTS[i][lang]: words for i, words in WORDS[lang].items()},
        # What a supermarket has, without things that are rather fetched
        "groceries": [w.strip() for i in FOOD for w in WORDS[lang].get(i, []) if w not in GRAMMAR[lang]["not_bought"]],
    }


def default_stores(language: str | None, country: str | None = None) -> list[dict[str, Any]]:
    """Default stores for the country (else for the language), department names in the language: [{n, w, a}]."""
    lang = _lang(language)
    stores = STORES.get((country or "").upper()) or STORES[lang]
    return [{"n": n, "w": list(w), "a": [DEPARTMENTS[i][lang] for i in a]} for n, w, a in stores]
