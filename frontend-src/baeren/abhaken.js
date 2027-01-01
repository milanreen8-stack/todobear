// Abhak-Bär: löst auf, sobald die Zeile weg ist (die Bären gehen dann noch ab) oder der Nutzer weitermacht. Beim Abbruch wird sofort
// abgehakt und die Bühne blendet in 0,2 s aus; danach klappt die Karte die Zeile zu und speichert.
const fueBaerAbhaken = (wurzel, wr, e, tick) => new Promise((fertig) => {
  fueBaerKarte(wurzel, wr, e, tick, FUE_KARTEN_ARTEN[Math.floor(Math.random() * FUE_KARTEN_ARTEN.length)], fertig);
});
