package io.github.milanreen8_stack.todobear

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate
import java.util.Locale

class DatenTest {
    private val heute = LocalDate.of(2026, 12, 24)
    private val w = Worte("Heute", "fällig %1\$s", "Im Wagen", "Aufgaben", Locale.GERMAN)
    private val konfig = JSONObject("""{"persons":["person.ben","person.mia"],"default":"Markt","other":"Sonstiges","cart_hidden_until":1798070400,
        "stores":[{"n":"Markt","w":["supermarkt"],"a":["Obst","Kühlregal"]},{"n":"Drogerie","a":["Bad"]}],
        "shops":{"Markt":["Obst","Kühlregal"],"Drogerie":["Bad"]},
        "lists":{"shopping":"todo.ek","shared":"todo.gt","persons":{"person.ben":"todo.ben","person.mia":"todo.mia"}}}""")
    private fun e(uid: String, name: String, meta: String? = null, zu: Boolean = false) =
        JSONObject().put("uid", uid).put("summary", name).put("status", if (zu) "completed" else "needs_action").apply { if (meta != null) put("description", "⚙ $meta") }
    private fun listen(json: String) = JSONObject().put("uid", "L").put("summary", MERKER).put("status", "completed").put("description", json)
    private fun b(vararg i: Pair<String, List<JSONObject>>) = Bestand(konfig, mapOf(*i), "person.ben")

    @Test fun meinTagZeigtHeuteUndUeberfaelliges() {
        val z = meinTag(b(
            "todo.ben" to listOf(
                listen("""["🏠 Haus / ","Haus / 🧹 Putzen","Aufgaben"]"""),
                e("1", "Später", """{"l":"Aufgaben","d":"2026-12-28"}"""),
                e("2", "Müll", """{"l":"Haus / 🧹 Putzen","d":"2026-12-24","r":"2026-12-24T18:00:00"}"""),
                e("3", "Steuer", """{"l":"Aufgaben","d":"2026-12-21"}"""),
                e("4", "Post", """{"l":"Aufgaben","day":"2026-12-24"}""", zu = true),
                e("5", "Lange fertig", """{"l":"Aufgaben","d":"2026-12-20","xt":"2026-12-20T10:00:00.000Z"}""", zu = true),
                e("6", "Ohne Daten"),
            ),
            "todo.gt" to listOf(
                listen("""[{"n":"WG","p":["person.ben","person.mia"]},{"n":"Geheim","p":["person.mia"]}]"""),
                e("7", "Bad", """{"l":"WG","dy":{"ben":"2026-12-24"}}"""), e("8", "Nur Mia", """{"l":"WG","dy":{"mia":"2026-12-24"}}"""),
                e("9", "Geschenk", """{"l":"Geheim","d":"2026-12-24"}"""),
            ),
        ), heute, w)
        assertEquals(listOf("Steuer", "Müll", "Bad", "Post"), z.map { it.text })
        assertEquals("fällig Mo., 21.12.", z[0].unter); assertTrue(z[0].warnung)
        assertEquals("Putzen · Heute · 18:00", z[1].unter); assertEquals("WG", z[2].unter); assertTrue(z[3].fertig)
    }

    @Test fun meinTagHaeltDieVonHandGewaehlteReihenfolge() {
        val z = meinTag(b("todo.ben" to listOf(
            e("1", "A", """{"day":"2026-12-24","mo":{"d":"2026-12-24","p":2}}"""), e("2", "B", """{"day":"2026-12-24","mo":{"d":"2026-12-24","p":1.5}}"""),
            e("3", "C", """{"day":"2026-12-24","mo":{"d":"2026-12-23","p":0}}"""))), heute, w)
        assertEquals(listOf("B", "A", "C"), z.map { it.text })
    }

    private val ek = b("todo.ek" to listOf(
        e("1", "Milch · Markt", """{"n":"Milch","q":"2 Liter","l":"Markt","a":"Kühlregal"}"""), e("2", "Bananen", """{"n":"Bananen","l":"supermarkt","a":"Obst"}"""),
        e("3", "Äpfel", """{"n":"Äpfel","l":"Markt","a":"Obst","u":1}"""), e("4", "Seife", """{"n":"Seife","l":"Drogerie","a":"Bad"}"""), e("5", "gerade getippt"),
        e("6", "Brot", """{"n":"Brot","l":"Markt","a":"Backwaren","xt":"2026-12-24T09:00:00.000Z"}""", zu = true),
        e("7", "Weggeräumt", """{"n":"Weggeräumt","l":"Markt","xt":"2026-12-23T09:00:00.000Z"}""", zu = true)))

    @Test fun einkaufNachAbteilungen() {
        val z = einkauf(ek, "Markt", w)
        assertEquals(listOf("#Obst", "Äpfel", "Bananen", "#Kühlregal", "Milch", "#Sonstiges", "gerade getippt", "#Im Wagen", "Brot"), z.map { (if (it.gruppe) "#" else "") + it.text })
        assertEquals("2 Liter", z[4].unter)
        assertTrue(einkauf(ek, "", w).any { it.text == "Seife" && it.unter == "Drogerie" })
    }

    @Test fun abhakenLaesstAllesAndereStehen() {
        val m = metaLesen(abgehakt("""⚙ {"l":"Aufgaben","neuesFeld":{"a":1},"s":"Offen"}""", true, "person.ben", "T", false))!!
        assertEquals("Erledigt", m.getString("s")); assertEquals("person.ben", m.getString("x")); assertEquals("T", m.getString("xt")); assertEquals(1, m.getJSONObject("neuesFeld").getInt("a"))
        val z = metaLesen(abgehakt("""⚙ {"n":"Milch","x":"person.mia","xt":"T","xs":1}""", false, "person.ben", "T2", true))!!
        assertEquals("", z.getString("x")); assertFalse(z.has("xs")); assertFalse(z.has("s"))
        assertNull(abgehakt("nur Text", true, "person.ben", "T", false))
    }

    @Test fun auftraegeSindGleichZuSehen() {
        val n = mitAuftraegen(ek, listOf(
            JSONObject("""{"id":"a","art":"haken","e":"todo.ek","uid":"1","an":true,"wann":"2026-12-24T10:00:00.000Z","p":"person.ben"}"""),
            JSONObject("""{"id":"b","art":"neu","e":"todo.ek","item":"Tee"}""")))
        val z = einkauf(n, "", w)
        assertTrue(z.first { it.text == "Milch" }.fertig); assertTrue(z.any { it.uid == "neu:b" })
        assertFalse(einkauf(ek, "", w).first { it.text == "Milch" }.fertig)
    }

    @Test fun nichtDoppeltNachVerbindungsabbruch() {
        val o = JSONObject("""{"item":"2 Liter Milch","e":"todo.ek"}""")
        assertFalse(angekommen(o, ek.von("todo.ek"), true))
        assertTrue(angekommen(o.put("v", JSONArray(listOf("2", "3"))), ek.von("todo.ek"), true))
        assertFalse(angekommen(o.put("v", JSONArray(listOf("1", "2", "3"))), ek.von("todo.ek").take(3), true))
    }

    @Test fun ladenUndAdressen() {
        assertEquals("Milch bei Markt", mitLaden("Milch", "Markt", konfig, true)); assertEquals("Milch Drogerie", mitLaden("Milch Drogerie", "Markt", konfig, true))
        assertEquals("http://192.168.1.5:8123", Netz.adressen("192.168.1.5").first()); assertEquals("https://ha.example.com", Netz.adressen(" ha.example.com/ ").first())
        assertEquals(listOf("https://ha.example.com"), Netz.adressen("https://HA.example.com:443/lovelace"))
        assertEquals("Aufgaben", ersteListe(emptyList()))
    }
}
