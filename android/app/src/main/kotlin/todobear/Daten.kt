package io.github.milanreen8_stack.todobear

import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit
import java.util.Locale

// Was in den Widgets steht. Dieser Teil liest nur Daten und braucht nichts von Android, darum lässt er sich ohne Handy
// prüfen (DatenTest). Die Regeln sind dieselben wie in den Karten: aufgaben/daten.js (_inSicht) und einkauf/karte.js
// (_zeichnen). Das Datenformat steht in docs/data-format.md.

const val MERKER = "⚙ Listen"
private const val ZAHNRAD = "⚙"

/** Eine Zeile im Widget. gruppe: nur eine Zwischenüberschrift (Abteilung) */
data class Zeile(
    val ent: String,
    val uid: String,
    val text: String,
    val unter: String = "",
    val fertig: Boolean = false,
    val warnung: Boolean = false,
    val gruppe: Boolean = false,
)

/** Wörter, die in den Zeilen vorkommen */
data class Worte(val heute: String, val faellig: String, val imWagen: String, val aufgaben: String, val locale: Locale)

/** Was gerade zu sehen ist, auch ohne Verbindung */
class Bestand(val konfig: JSONObject, val items: Map<String, List<JSONObject>>, val person: String) {
    private val listen get() = konfig.optJSONObject("lists") ?: JSONObject()
    val eigene get() = (listen.optJSONObject("persons") ?: JSONObject()).wort(person)
    val geteilt get() = listen.wort("shared")
    val einkauf get() = listen.wort("shopping")
    val personen get() = konfig.optJSONArray("persons").worte()
    val laeden get() = (konfig.optJSONArray("stores") ?: JSONArray()).objekte().map { it.wort("n") }.filter { it.isNotEmpty() }
    fun von(ent: String) = items[ent].orEmpty()
}

// optString macht aus einem leeren Feld (null) das Wort „null“, darum nur echte Texte
fun JSONObject.wort(k: String): String = opt(k) as? String ?: ""
fun JSONArray?.worte(): List<String> = if (this == null) emptyList() else (0 until length()).mapNotNull { opt(it) as? String }
fun JSONArray.objekte(): List<JSONObject> = (0 until length()).mapNotNull { optJSONObject(it) }

fun metaLesen(text: String?): JSONObject? {
    if (text == null || !text.startsWith(ZAHNRAD)) return null
    return try { JSONObject(text.substring(ZAHNRAD.length).trim()) } catch (_: JSONException) { null }
}
fun metaSchreiben(m: JSONObject) = "$ZAHNRAD $m"

private fun JSONObject.offen() = wort("status") != "completed"
private fun zeitpunkt(t: String): Instant? = try {
    if (t.isEmpty()) null else DateTimeFormatter.ISO_DATE_TIME.parseBest(t, java.time.ZonedDateTime::from, java.time.LocalDateTime::from).let {
        if (it is java.time.ZonedDateTime) it.toInstant() else (it as java.time.LocalDateTime).atZone(ZoneId.systemDefault()).toInstant()
    }
} catch (_: Exception) { null }
private fun fertigSeit(it: JSONObject, m: JSONObject?): Instant? = zeitpunkt(m?.wort("xt").orEmpty()) ?: zeitpunkt(it.wort("completed"))
private fun Instant.tag() = atZone(ZoneId.systemDefault()).toLocalDate()

/** Die Liste, in der neue Aufgaben landen: die erste eigene. „Haus / “ ist nur eine Gruppe ohne Liste. */
fun ersteListe(items: List<JSONObject>): String {
    val l = items.find { it.wort("summary") == MERKER }?.let { try { JSONArray(it.wort("description")) } catch (_: JSONException) { null } }
    return l.worte().firstOrNull { it.isNotEmpty() && !it.endsWith(" / ") } ?: "Aufgaben"
}

/** Aus „Haus / 🧹 Putzen“ wird „Putzen“ */
private fun listenName(l: String, w: Worte): String {
    val n = l.substringAfterLast(" / ").trim()
    val ohne = n.dropWhile { !it.isLetterOrDigit() && it != '(' && it != '"' && it != '„' }.trim().ifEmpty { n }
    return if (ohne == "Aufgaben") w.aufgaben else ohne
}

private class Aufgabe(val ent: String, val it: JSONObject, val m: JSONObject, val liste: String, val tag: String, val platz: Double?)

fun meinTag(b: Bestand, heute: LocalDate, w: Worte): List<Zeile> {
    val h = heute.toString()
    val slug = b.person.substringAfter('.')
    val platz = { o: JSONObject? -> if (o != null && o.wort("d") == h) o.optDouble("p").takeIf { !it.isNaN() } else null }
    val erste = ersteListe(b.von(b.eigene))
    val eigene = b.von(b.eigene).filter { it.wort("summary") != MERKER }.map {
        val m = metaLesen(it.wort("description")) ?: JSONObject()
        Aufgabe(b.eigene, it, m, m.wort("l").takeIf { l -> l.isNotEmpty() && !l.endsWith(" / ") } ?: erste, m.wort("day"), platz(m.optJSONObject("mo")))
    }
    val meine = b.von(b.geteilt).find { it.wort("summary") == MERKER }
        ?.let { try { JSONArray(it.wort("description")) } catch (_: JSONException) { null } }?.objekte().orEmpty()
        .filter { b.person in it.optJSONArray("p").worte() }.map { it.wort("n") }.toSet()
    val geteilt = if (b.geteilt.isEmpty()) emptyList() else b.von(b.geteilt).filter { it.wort("summary") != MERKER }.map {
        val m = metaLesen(it.wort("description")) ?: JSONObject()
        Aufgabe(b.geteilt, it, m, m.wort("l"), m.optJSONObject("dy")?.wort(slug).orEmpty(), platz(m.optJSONObject("mdo")?.optJSONObject(slug)))
    }.filter { it.liste in meine }

    val drin = (eigene + geteilt).filter { a ->
        val d = a.m.wort("d")
        a.tag == h || (d.isNotEmpty() && d <= h && (a.it.offen() || fertigSeit(a.it, a.m)?.tag() == heute))
    }
    // Von Hand Sortiertes zuerst, dann heute Angelegtes (das Neueste oben), dann nach Fälligkeit
    val neu = { a: Aufgabe -> zeitpunkt(a.m.wort("c"))?.takeIf { it.tag() == heute } ?: Instant.EPOCH }
    val offen = drin.filter { it.it.offen() }.sortedWith(
        compareBy<Aufgabe> { it.platz ?: Double.MAX_VALUE }.thenByDescending(neu).thenBy { it.m.wort("d").ifEmpty { "9" } },
    )
    val fertig = drin.filter { !it.it.offen() }.sortedByDescending { fertigSeit(it.it, it.m) ?: Instant.EPOCH }
    return (offen + fertig).map { a ->
        val d = a.m.wort("d"); val r = a.m.wort("r"); val zu = !a.it.offen()
        val spaet = !zu && d.isNotEmpty() && d < h
        val unter = when {
            zu -> ""
            spaet -> w.faellig.format(tagKurz(d, w.locale))
            else -> listOf(listenName(a.liste, w), if (d == h) w.heute else "", if (r.startsWith(h) && r.length >= 16) r.substring(11, 16) else "").filter { it.isNotEmpty() }.joinToString(" · ")
        }
        Zeile(a.ent, a.it.wort("uid"), a.it.wort("summary"), unter, fertig = zu, warnung = spaet)
    }
}

private fun tagKurz(d: String, l: Locale) = try {
    LocalDate.parse(d).format(DateTimeFormatter.ofPattern(if (l.language == "de") "EEE, d.M." else "EEE, MMM d", l))
} catch (_: Exception) { d }

private class Artikel(val it: JSONObject, val name: String, val menge: String, val laden: String, val abteilung: String, val dringend: Boolean, val m: JSONObject?)

/** laden: leer heißt alle Läden */
fun einkauf(b: Bestand, laden: String, w: Worte): List<Zeile> {
    val k = b.konfig
    val stores = (k.optJSONArray("stores") ?: JSONArray()).objekte()
    val std = k.wort("default").ifEmpty { b.laeden.firstOrNull().orEmpty() }
    val sonst = k.wort("other").ifEmpty { if (w.locale.language == "de") "Sonstiges" else "Other" }
    fun ladenName(n: String): String {
        if (stores.isEmpty() || n in b.laeden) return n
        val s = n.lowercase()
        return stores.find { s.isNotEmpty() && (it.wort("n").lowercase() == s || s in it.optJSONArray("w").worte()) }?.wort("n") ?: std
    }
    val alle = b.von(b.einkauf).map {
        val m = metaLesen(it.wort("description"))
        if (m != null) Artikel(it, m.wort("n").ifEmpty { it.wort("summary") }, m.wort("q"), ladenName(m.wort("l")), m.wort("a").ifEmpty { sonst }, m.optInt("u") > 0 || m.optBoolean("u"), m)
        else Artikel(it, it.wort("summary"), "", std, sonst, false, null) // gerade erst eingetragen, noch nicht einsortiert
    }.filter { laden.isEmpty() || it.laden == laden }
    val abteilungen = k.optJSONObject("shops") ?: JSONObject()
    val reihe = (if (laden.isEmpty()) b.laeden.flatMap { abteilungen.optJSONArray(it).worte() } else abteilungen.optJSONArray(laden).worte()).distinct()
    val offen = alle.filter { it.it.offen() }
    val zeile = { a: Artikel, zu: Boolean ->
        val unter = if (zu) "" else listOf(a.menge, if (laden.isEmpty() && b.laeden.size > 1) a.laden else "").filter { it.isNotEmpty() }.joinToString(" · ")
        Zeile(b.einkauf, a.it.wort("uid"), a.name, unter, fertig = zu)
    }
    val out = mutableListOf<Zeile>()
    for (g in (reihe + offen.map { it.abteilung }).distinct()) {
        val z = offen.filter { it.abteilung == g }.sortedWith(compareBy<Artikel> { !it.dringend }.thenBy(String.CASE_INSENSITIVE_ORDER) { it.name })
        if (z.isEmpty()) continue
        out += Zeile("", "", g, gruppe = true)
        z.mapTo(out) { zeile(it, false) }
    }
    val bis = Instant.ofEpochSecond(k.optLong("cart_hidden_until"))
    val wagen = alle.filter { !it.it.offen() }.map { it to (fertigSeit(it.it, it.m) ?: Instant.EPOCH) }.filter { it.second > bis }.sortedByDescending { it.second }.take(15)
    if (wagen.isNotEmpty()) {
        out += Zeile("", "", w.imWagen, gruppe = true)
        wagen.mapTo(out) { zeile(it.first, true) }
    }
    return out
}

/** Zeitpunkt wie in den Karten: 2026-12-24T18:00:00.000Z */
fun jetztText(): String = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'").withZone(java.time.ZoneOffset.UTC).format(Instant.now().truncatedTo(ChronoUnit.MILLIS))

/**
 * Abhaken oder wieder öffnen: liefert das geänderte Feld description. Alles andere darin bleibt, wie es ist.
 * Hat der Eintrag noch keine Daten von TodoBear, ergänzt sie die Integration selbst.
 */
fun abgehakt(description: String, an: Boolean, person: String, wann: String, imEinkauf: Boolean): String? {
    val m = metaLesen(description) ?: return null
    if (imEinkauf) m.remove("xs") else m.put("s", if (an) "Erledigt" else "Offen")
    m.put("x", if (an) person else "").put("xt", if (an) wann else "")
    return metaSchreiben(m)
}

/** satz: Ergebnis von fueSatz (frontend-src/kern/satz.js) */
fun neueAufgabe(satz: JSONObject, liste: String, person: String, heute: LocalDate, wann: String): String {
    val m = JSONObject().put("l", liste).put("day", heute.toString()).put("d", satz.wort("d")).put("r", satz.wort("r")).put("rn", 0)
    satz.optJSONObject("rr")?.let { m.put("rr", it) }
    if (satz.wort("r").isNotEmpty()) m.put("rp", person)
    m.put("s", "Offen").put("sub", JSONArray()).put("no", "").put("c", wann).put("cp", person)
    return metaSchreiben(m)
}

/** Ist im Text schon ein Laden genannt? Sonst kommt der im Widget gewählte dazu. */
fun mitLaden(text: String, laden: String, konfig: JSONObject, de: Boolean): String {
    if (laden.isEmpty()) return text
    val namen = (konfig.optJSONArray("stores") ?: JSONArray()).objekte().flatMap { listOf(it.wort("n")) + it.optJSONArray("w").worte() }.filter { it.isNotEmpty() }
    val genannt = namen.any { Regex("(^|\\s)${Regex.escape(it)}s?(\\s|$)", RegexOption.IGNORE_CASE).containsMatchIn(text) }
    return if (genannt) text else "$text ${if (de) "bei" else "at"} $laden"
}

/** Was noch nicht bei Home Assistant angekommen ist, ist im Widget trotzdem gleich zu sehen */
fun mitAuftraegen(b: Bestand, auftraege: List<JSONObject>): Bestand {
    if (auftraege.isEmpty()) return b
    val items = b.items.mapValues { it.value.toMutableList() }.toMutableMap()
    for (o in auftraege) {
        val l = items.getOrPut(o.wort("e")) { mutableListOf() }
        if (o.wort("art") == "haken") {
            val i = l.indexOfFirst { it.wort("uid") == o.wort("uid") }
            if (i >= 0) l[i] = hakenAnwenden(l[i], o, o.wort("e") == b.einkauf)
        } else {
            l += JSONObject().put("uid", "neu:" + o.wort("id")).put("summary", o.wort("item")).put("status", "needs_action").put("description", o.wort("description"))
        }
    }
    return Bestand(b.konfig, items, b.person)
}

fun hakenAnwenden(it: JSONObject, o: JSONObject, imEinkauf: Boolean): JSONObject {
    val n = JSONObject(it.toString()).put("status", if (o.optBoolean("an")) "completed" else "needs_action")
    if (o.optBoolean("an")) n.put("completed", o.wort("wann")) else n.remove("completed")
    abgehakt(it.wort("description"), o.optBoolean("an"), o.wort("p"), o.wort("wann"), imEinkauf)?.let { d -> n.put("description", d) }
    return n
}

/** Wurde der neue Eintrag schon gesendet, aber die Antwort ging verloren? Wie angekommen() in daten/offline.js. */
fun angekommen(o: JSONObject, items: List<JSONObject>, imEinkauf: Boolean): Boolean {
    val vorher = o.optJSONArray("v") ?: return false
    val alt = vorher.worte().toSet()
    val c = metaLesen(o.wort("description"))?.wort("c").orEmpty()
    return items.filter { it.wort("uid") !in alt }.any {
        val m = metaLesen(it.wort("description"))
        (it.wort("summary") == o.wort("item") && (c.isEmpty() || m?.wort("c") == c)) ||
            (imEinkauf && m != null && m.wort("n").isNotEmpty() && o.wort("item").contains(m.wort("n"), ignoreCase = true))
    }
}
