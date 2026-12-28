// Menge um eins erhöhen: „“ → 2×, 3× → 4×, sonst „ + 1×“ (wie die Integration beim Zusammenführen)
const fueMehr = (q) => {
  const s = String(q || '').trim(); if (!s) return '2×';
  const m = s.match(/^(\d+)\s*[×x]$/i);
  return m ? `${Number(m[1]) + 1}×` : `${s} + 1×`;
};
// Übliche Abteilungen eines Lebensmittelladens in Laufreihenfolge (FOOD in custom_components/todo_app/lexicon.py)
const FUE_LEBENSMITTEL = ['Obst & Gemüse', 'Brot & Backwaren', 'Milchprodukte', 'Fleisch & Wurst', 'Frische Theke', 'Trockenware', 'Süßes & Snacks', 'Tiefkühl', 'Getränke', 'Drogerie', 'Haushalt', 'Sonstiges'];
// Art eines neuen Ladens: Symbol, Name, Beispiele, Abteilungen
const FUE_LADENARTEN = [
  ['mdi:cart-outline', 'Supermarkt', 'Obst & Gemüse, Milchprodukte, Frische Theke …', FUE_LEBENSMITTEL],
  ['mdi:bottle-tonic-plus-outline', 'Drogerie', 'Drogerie, Haushalt, Süßes & Snacks …', ['Drogerie', 'Haushalt', 'Trockenware', 'Süßes & Snacks', 'Sonstiges']],
  ['mdi:hammer-screwdriver', 'Baumarkt', 'Werkzeug, Farben & Lacke, Garten …', ['Werkzeug', 'Schrauben & Kleinteile', 'Elektro', 'Farben & Lacke', 'Sanitär', 'Holz', 'Garten', 'Sonstiges']],
  ['mdi:laptop', 'Technik', 'Computer, Handy, TV & Audio …', ['Computer', 'Handy', 'TV & Audio', 'Foto', 'Haushaltsgeräte', 'Kabel & Batterien', 'Sonstiges']],
  ['mdi:shape-outline', 'Sonstiges', 'Eigene Abteilungen anlegen', ['Sonstiges']],
];
