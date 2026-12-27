// Menge um eins erhöhen: „“ → 2×, 3× → 4×, sonst „ + 1×“ (wie die Integration beim Zusammenführen)
const fueMehr = (q) => {
  const s = String(q || '').trim(); if (!s) return '2×';
  const m = s.match(/^(\d+)\s*[×x]$/i);
  return m ? `${Number(m[1]) + 1}×` : `${s} + 1×`;
};
// Übliche Abteilungen eines Lebensmittelladens in Laufreihenfolge (FOOD in custom_components/todo_app/lexicon.py)
const FUE_LEBENSMITTEL = ['Obst & Gemüse', 'Brot & Backwaren', 'Kühlregal', 'Fleisch & Wurst', 'Trockenware', 'Süßes & Snacks', 'Tiefkühl', 'Getränke', 'Drogerie', 'Haushalt', 'Sonstiges'];
