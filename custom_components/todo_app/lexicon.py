"""Language data for the shopping and task parser (German and English)."""

from __future__ import annotations

from typing import Any

DE_FOOD = [
    "Obst & Gemüse", "Brot & Backwaren", "Kühlregal", "Fleisch & Wurst", "Trockenware",
    "Süßes & Snacks", "Tiefkühl", "Getränke", "Drogerie", "Haushalt", "Sonstiges",
]
EN_FOOD = [
    "Fruit & Vegetables", "Bakery", "Dairy & Chilled", "Meat & Fish", "Pantry",
    "Sweets & Snacks", "Frozen", "Drinks", "Personal care", "Household", "Other",
]

LEXICON: dict[str, dict[str, Any]] = {
    "de": {
        "other": "Sonstiges",
        "stores": [
            {"n": "Rewe/Edeka", "w": ["rewe", "edeka"], "a": DE_FOOD},
            {"n": "Aldi/Netto", "w": ["aldi", "netto"], "a": [
                "Obst & Gemüse", "Kühlregal", "Fleisch & Wurst", "Trockenware", "Süßes & Snacks", "Getränke",
                "Tiefkühl", "Brot & Backwaren", "Drogerie", "Haushalt", "Sonstiges"]},
            {"n": "dm/Rossmann", "w": ["dm", "rossmann"], "a": [
                "Drogerie", "Haushalt", "Trockenware", "Süßes & Snacks", "Sonstiges"]},
            {"n": "Baumarkt", "w": ["baumarkt", "obi", "hornbach", "bauhaus", "toom", "hagebau"], "a": [
                "Werkzeug", "Schrauben & Kleinteile", "Elektro", "Farben & Lacke", "Sanitär", "Holz", "Garten",
                "Sonstiges"]},
            {"n": "Metro", "w": ["metro"], "a": DE_FOOD[:-1] + ["Gastro & Großpackungen", "Sonstiges"]},
            {"n": "IKEA", "w": ["ikea"], "a": [
                "Möbel", "Aufbewahrung", "Küche & Essen", "Textilien", "Beleuchtung", "Deko", "Schwedenshop",
                "Sonstiges"]},
        ],
        "words": {
            "Obst & Gemüse": ["apfel", "äpfel", "banane", "birne", "orange", "zitrone", "limette", "trauben", "beeren", "erdbeer", "heidelbeer", "himbeer", "mango", "ananas", "avocado", "kiwi", "melone", "tomate", "gurke", "paprika", "zwiebel", "knoblauch", "kartoffel", "karotte", "möhre", "salat", "rucola", "spinat", "brokkoli", "blumenkohl", "zucchini", "aubergine", "pilz", "champignon", "lauch", "porree", "ingwer", "kräuter", "petersilie", "basilikum", "schnittlauch", "koriander", "sellerie", "kohl", "radieschen", "süßkartoffel", "mais", "frühlingszwiebel", "obst", "gemüse"],
            "Brot & Backwaren": ["brot", "brötchen", "semmel", "toast", "baguette", "croissant", "brezel", "laugen", "kuchen", "wrap", "tortilla", "knäcke"],
            "Kühlregal": ["milch", "joghurt", "quark", "butter", "käse", "mozzarella", "feta", "parmesan", "gouda", "sahne", "schmand", "creme fraiche", "frischkäse", "eier", " ei ", "skyr", "tofu", "hummus", "pudding", "margarine", "kefir", "buttermilch", "mascarpone", "ricotta"],
            "Fleisch & Wurst": ["hähnchen", "huhn", "hühnchen", "pute", "rind", "hack", "schwein", "steak", "schnitzel", "wurst", "salami", "schinken", "speck", "bacon", "würstchen", "lachs", "fisch", "thunfisch", "garnelen", "aufschnitt", "chorizo"],
            "Trockenware": ["nudeln", "pasta", "spaghetti", "reis", "mehl", "zucker", "salz", "pfeffer", "gewürz", "öl", "essig", "kaffee", "tee", "müsli", "haferflocken", "cornflakes", "konserve", "dose", "tomatenmark", "passierte", "linsen", "bohnen", "kichererbsen", "brühe", "senf", "ketchup", "mayo", "pesto", "soße", "sauce", "honig", "marmelade", "nutella", "erdnussbutter", "backpulver", "hefe", "couscous", "bulgur", "quinoa", "nüsse", "mandeln"],
            "Süßes & Snacks": ["schokolade", "chips", "kekse", "gummibär", "süßigkeiten", "bonbon", "riegel", "popcorn", "cracker", "salzstangen", "eis am stiel"],
            "Tiefkühl": ["tiefkühl", "tk ", "pizza", "pommes", "eis", "erbsen", "spinat tk", "fischstäbchen", "gefroren"],
            "Getränke": ["wasser", "sprudel", "saft", "cola", "limo", "bier", "wein", "sekt", "prosecco", "schorle", "eistee", "mate", "energy", "tonic", "gin", "whisky", "rum", "vodka"],
            "Drogerie": ["zahnpasta", "zahnbürste", "zahnseide", "duschgel", "shampoo", "spülung", "seife", "deo", "creme", "lotion", "rasier", "klopapier", "toilettenpapier", "taschentücher", "watte", "wattestäbchen", "pflaster", "tampons", "binden", "kosmetik", "make-up", "sonnencreme", "nagellack", "haargummi", "tabletten", "vitamin"],
            "Werkzeug": ["hammer", "schraubendreher", "schraubenzieher", "bohrer", "bits", "säge", "zange", "wasserwaage", "akkuschrauber", "bohrmaschine", "cuttermesser", "cutter", "maßband", "zollstock", "inbus", "werkzeug"],
            "Schrauben & Kleinteile": ["schraube", "dübel", "nagel", "nägel", "unterlegscheibe", "kabelbinder", "klebeband", "panzerband", "gewebeband", "silikon", "montagekleber", "sekundenkleber", "kleber", "winkel", "scharnier", "gewindestange"],
            "Elektro": ["kabel", "verlängerungskabel", "steckdosenleiste", "mehrfachsteckdose", "lüsterklemme", "wago", "schalter", "sicherung", "leuchtmittel"],
            "Farben & Lacke": ["wandfarbe", "farbe", "lack", "pinsel", "farbrolle", "abdeckfolie", "malerkrepp", "kreppband", "grundierung", "spachtel", "acryl", "lasur"],
            "Sanitär": ["duschkopf", "brauseschlauch", "siphon", "dichtung", "wasserhahn", "armatur", "abfluss", "perlator", "klobrille"],
            "Holz": ["holz", "brett", "latte", "leiste", "spanplatte", "osb", "mdf", "kantholz"],
            "Garten": ["blumenerde", "erde", "dünger", "samen", "saatgut", "blumentopf", "übertopf", "gartenschlauch", "rasen", "pflanze", "rindenmulch"],
            "Möbel": ["regal", "schrank", "kommode", "tisch", "stuhl", "sofa", "bettgestell", "matratze", "hocker"],
            "Aufbewahrung": ["aufbewahrung", "korb", "körbe", "kleiderbügel", "skubb", "samla", "organizer", "ordnungsbox"],
            "Küche & Essen": ["teller", "tasse", "becher", "besteck", "pfanne", "kochtopf", "schneidebrett", "schüssel", "trinkglas", "weingläser", "messer", "sieb"],
            "Textilien": ["handtuch", "handtücher", "bettwäsche", "kissen", "decke", "vorhang", "gardine", "teppich", "laken", "spannbettlaken"],
            "Beleuchtung": ["lampe", "leuchte", "lichterkette", "led"],
            "Deko": ["bilderrahmen", "vase", "teelicht", "deko", "kunstpflanze"],
            "Schwedenshop": ["köttbullar", "dajm", "lingonsylt", "preiselbeer", "zimtschnecke", "schwedenshop"],
            "Gastro & Großpackungen": ["großpackung", "gastro", "karton", "vorrat"],
            "Haushalt": ["spülmittel", "spültabs", "tabs", "waschmittel", "weichspüler", "müllbeutel", "müllsack", "küchenrolle", "alufolie", "frischhaltefolie", "backpapier", "schwamm", "reiniger", "putzmittel", "entkalker", "batterien", "kerzen", "glühbirne", "servietten", "gefrierbeutel", "filter"],
        },
        "urgent": r"dringend|wichtig|asap",
        "store_prep": r"bei|beim|von|vom|im|in|für|fuer|aus",
        "for": r"für|fuer",
        "numbers": {"ein": "1", "eine": "1", "einen": "1", "zwei": "2", "drei": "3", "vier": "4", "fünf": "5",
                    "sechs": "6", "sieben": "7", "acht": "8", "neun": "9", "zehn": "10", "zwölf": "12"},
        "units_front": r"x|×|mal|stück|stk|kg|g|gramm|l|liter|ml|pack|packung|packungen|flaschen|flasche|dosen|dose|kisten|kiste|beutel|bund|becher|gläser|glas",
        "units_back": r"x|×|kg|g|l|liter|ml|stück",
        "units_count": ["", "x", "×", "mal", "stück", "stk"],
        "qty_filler": r"",
        "shared": r"uns|beide|alle",
        "possessive": r"s",
        "day_prep": r"bis|am|zum",
        "days": {"heute": 0, "morgen": 1, "übermorgen": 2},
        "weekdays": ["montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag", "sonntag"],
        "shop_detect": r"(?i)\s(ein)?kaufen$|\sbesorgen$|einkaufsliste",
        "shop_strip": r"(?i)\s+(ein)?kaufen$|\s+besorgen$|\s+(auf|zur|zu der) (die |meine )?einkaufsliste( setzen| hinzufügen)?$",
        "list_shopping": "Einkauf",
        "list_history": "Einkauf Historie",
        "list_shared": "Aufgaben geteilt",
        "list_person": "Aufgaben {name}",
        "tasks": "Aufgaben",
        "done": "Erledigt",
        "step": "Schritt",
        "steps": "Schritte",
        "open": "offen",
    },
    "en": {
        "other": "Other",
        "stores": [
            {"n": "Supermarket", "w": ["supermarket", "grocery", "groceries", "aldi", "lidl", "tesco", "walmart", "kroger", "safeway"], "a": EN_FOOD},
            {"n": "Drugstore", "w": ["drugstore", "pharmacy", "chemist", "boots", "cvs", "walgreens"], "a": [
                "Personal care", "Household", "Pantry", "Sweets & Snacks", "Other"]},
            {"n": "Hardware store", "w": ["hardware", "hardware store", "home depot", "lowes", "b&q"], "a": [
                "Tools", "Screws & Small parts", "Electrical", "Paint", "Plumbing", "Wood", "Garden", "Other"]},
            {"n": "IKEA", "w": ["ikea"], "a": [
                "Furniture", "Storage", "Kitchen & Dining", "Textiles", "Lighting", "Decor", "Swedish food", "Other"]},
        ],
        "words": {
            "Fruit & Vegetables": ["apple", "banana", "pear", "orange", "lemon", "lime", "grape", "berries", "strawberr", "blueberr", "raspberr", "mango", "pineapple", "avocado", "kiwi", "melon", "tomato", "cucumber", "pepper", "onion", "garlic", "potato", "carrot", "lettuce", "salad", "rocket", "arugula", "spinach", "broccoli", "cauliflower", "zucchini", "courgette", "eggplant", "aubergine", "mushroom", "leek", "ginger", "herbs", "parsley", "basil", "chives", "coriander", "cilantro", "celery", "cabbage", "radish", "sweet potato", "corn", "spring onion", "fruit", "vegetable", "veggies"],
            "Bakery": ["bread", "rolls", "bun", "toast", "baguette", "croissant", "pretzel", "bagel", "cake", "muffin", "wrap", "tortilla"],
            "Dairy & Chilled": ["milk", "yogurt", "yoghurt", "butter", "cheese", "mozzarella", "feta", "parmesan", "cheddar", "cream", "sour cream", "cream cheese", "eggs", " egg ", "tofu", "hummus", "pudding", "margarine", "kefir", "buttermilk", "mascarpone", "ricotta"],
            "Meat & Fish": ["chicken", "turkey", "beef", "mince", "ground beef", "pork", "steak", "sausage", "salami", "ham", "bacon", "salmon", "fish", "tuna", "shrimp", "prawns", "cold cuts", "chorizo"],
            "Pantry": ["noodles", "pasta", "spaghetti", "rice", "flour", "sugar", "salt", "black pepper", "spice", "oil", "vinegar", "coffee", "tea", "cereal", "oats", "porridge", "cornflakes", "canned", "tin", "tomato paste", "lentils", "beans", "chickpeas", "stock", "broth", "mustard", "ketchup", "mayo", "pesto", "sauce", "honey", "jam", "nutella", "peanut butter", "baking powder", "yeast", "couscous", "quinoa", "nuts", "almonds"],
            "Sweets & Snacks": ["chocolate", "chips", "crisps", "cookies", "biscuits", "gummy", "candy", "sweets", "bar", "popcorn", "crackers", "pretzels"],
            "Frozen": ["frozen", "pizza", "fries", "ice cream", "peas", "fish fingers", "fish sticks"],
            "Drinks": ["water", "sparkling", "juice", "cola", "coke", "soda", "lemonade", "beer", "wine", "champagne", "prosecco", "iced tea", "energy drink", "tonic", "gin", "whisky", "whiskey", "rum", "vodka"],
            "Personal care": ["toothpaste", "toothbrush", "floss", "shower gel", "body wash", "shampoo", "conditioner", "soap", "deodorant", "lotion", "razor", "shaving", "toilet paper", "tissues", "cotton", "plasters", "band-aid", "tampons", "pads", "makeup", "sunscreen", "nail polish", "hair tie", "tablets", "vitamin"],
            "Tools": ["hammer", "screwdriver", "drill", "bits", "saw", "pliers", "spirit level", "utility knife", "tape measure", "allen key", "tool"],
            "Screws & Small parts": ["screw", "anchor", "dowel", "nail", "washer", "cable tie", "zip tie", "tape", "duct tape", "silicone", "glue", "superglue", "bracket", "hinge", "threaded rod"],
            "Electrical": ["cable", "extension cord", "extension lead", "power strip", "terminal", "wago", "switch", "fuse", "bulb"],
            "Paint": ["paint", "varnish", "lacquer", "brush", "roller", "drop cloth", "masking tape", "primer", "filler", "acrylic", "stain"],
            "Plumbing": ["shower head", "shower hose", "siphon", "seal", "gasket", "faucet", "tap", "drain", "aerator", "toilet seat"],
            "Wood": ["wood", "board", "plank", "batten", "chipboard", "osb", "mdf", "lumber", "timber"],
            "Garden": ["potting soil", "soil", "compost", "fertilizer", "seeds", "flower pot", "planter", "garden hose", "lawn", "plant", "mulch"],
            "Furniture": ["shelf", "cabinet", "wardrobe", "dresser", "table", "chair", "sofa", "couch", "bed frame", "mattress", "stool"],
            "Storage": ["storage", "basket", "hanger", "organizer", "storage box"],
            "Kitchen & Dining": ["plate", "cup", "mug", "cutlery", "pan", "pot", "cutting board", "bowl", "glass", "wine glass", "knife", "sieve", "colander"],
            "Textiles": ["towel", "bedding", "bed linen", "pillow", "cushion", "blanket", "curtain", "rug", "carpet", "sheet", "fitted sheet"],
            "Lighting": ["lamp", "light", "fairy lights", "string lights", "led"],
            "Decor": ["picture frame", "frame", "vase", "tealight", "decor", "artificial plant"],
            "Swedish food": ["meatballs", "köttbullar", "daim", "lingonberry", "cinnamon bun"],
            "Household": ["dish soap", "washing-up liquid", "dishwasher tabs", "tabs", "detergent", "laundry", "fabric softener", "trash bags", "bin bags", "garbage bags", "paper towels", "kitchen roll", "foil", "cling film", "plastic wrap", "baking paper", "parchment", "sponge", "cleaner", "descaler", "batteries", "candles", "light bulb", "napkins", "freezer bags", "filter"],
        },
        "urgent": r"urgent|important|asap",
        "store_prep": r"at|from|in|for",
        "for": r"for",
        "numbers": {"one": "1", "two": "2", "three": "3", "four": "4", "five": "5", "six": "6", "seven": "7",
                    "eight": "8", "nine": "9", "ten": "10", "twelve": "12", "dozen": "12"},
        "units_front": r"x|×|times|pcs|pc|piece|pieces|kg|g|grams|lb|lbs|oz|l|liter|litre|liters|litres|ml|pack|packs|bottle|bottles|can|cans|box|boxes|bag|bags|bunch|jar|jars",
        "units_back": r"x|×|kg|g|lb|lbs|oz|l|ml|pcs",
        "units_count": ["", "x", "×", "times", "pcs", "pc", "piece", "pieces"],
        "qty_filler": r"^of\s+",
        "shared": r"us|both|all|everyone",
        "possessive": r"'s",
        "day_prep": r"by|on|until",
        "days": {"today": 0, "tomorrow": 1},
        "weekdays": ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
        "shop_detect": r"(?i)^(buy|pick up)\s|shopping list",
        "shop_strip": r"(?i)^(add\s+)?(buy|pick up)\s+|^add\s+|\s+(to|on) (the |my )?shopping list$",
        "list_shopping": "Shopping",
        "list_history": "Shopping history",
        "list_shared": "Tasks shared",
        "list_person": "Tasks {name}",
        "tasks": "Tasks",
        "done": "Done",
        "step": "step",
        "steps": "steps",
        "open": "open",
    },
}


def lex(language: str | None) -> dict[str, Any]:
    """Return the lexicon for a Home Assistant language code (German or English)."""
    return LEXICON["de" if (language or "").lower().startswith("de") else "en"]
