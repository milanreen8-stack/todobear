package io.github.milanreen8_stack.todobear

import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

/** Home Assistant hat geantwortet, aber abgelehnt */
class Abgelehnt(val code: Int) : IOException("HTTP $code")
/** Die Anmeldung gilt nicht mehr (in Home Assistant widerrufen oder Person gelöscht) */
class Abgemeldet : IOException()

private class Antwort(val code: Int, val text: String, val ziel: String?)

private fun rufe(url: String, art: String = "GET", token: String? = null, json: String? = null, formular: Map<String, String>? = null): Antwort {
    val c = URL(url).openConnection() as HttpURLConnection
    try {
        c.requestMethod = art; c.connectTimeout = 8000; c.readTimeout = 15000; c.instanceFollowRedirects = false; c.useCaches = false
        if (token != null) c.setRequestProperty("Authorization", "Bearer $token")
        val koerper = json ?: formular?.map { (k, v) -> "$k=${URLEncoder.encode(v, "UTF-8")}" }?.joinToString("&")
        if (koerper != null) {
            c.doOutput = true
            c.setRequestProperty("Content-Type", if (json != null) "application/json" else "application/x-www-form-urlencoded")
            c.outputStream.use { it.write(koerper.toByteArray()) }
        }
        val code = c.responseCode
        val text = (if (code < 400) c.inputStream else c.errorStream)?.use { it.readBytes().decodeToString() }.orEmpty()
        return Antwort(code, text, c.getHeaderField("Location"))
    } finally { c.disconnect() }
}

/** Die REST-Schnittstelle von Home Assistant. Nie im Hauptfaden aufrufen. */
class Netz(private val s: Speicher) {
    private fun token(neu: Boolean = false): String {
        val z = s.zugang ?: throw Abgemeldet()
        if (!neu && System.currentTimeMillis() < z.optLong("bis") - 60_000) return z.wort("access_token")
        val a = rufe("${s.basis}/auth/token", "POST", formular = mapOf("grant_type" to "refresh_token", "refresh_token" to z.wort("refresh_token"), "client_id" to s.basis + "/"))
        // Nur diese Antwort heißt wirklich „abgemeldet“. Alles andere kann auch ein Proxy oder ein startendes HA sein.
        if (a.code == 400 && a.text.contains("invalid")) throw Abgemeldet()
        if (a.code != 200) throw Abgelehnt(a.code)
        val j = JSONObject(a.text)
        s.zugang = z.put("access_token", j.getString("access_token")).put("bis", System.currentTimeMillis() + j.optLong("expires_in", 1800) * 1000)
        return j.getString("access_token")
    }

    private fun api(pfad: String, daten: JSONObject? = null): String {
        val los = { t: String -> rufe("${s.basis}/api/$pfad", if (daten == null) "GET" else "POST", t, daten?.toString()) }
        var a = los(token()); if (a.code == 401) a = los(token(neu = true))
        if (a.code !in 200..299) throw Abgelehnt(a.code)
        return a.text
    }

    private fun JSONObject.vonTodoBear() = wort("entity_id").startsWith("sensor.") && optJSONObject("attributes")?.let { it.has("shops") && it.optJSONObject("lists")?.has("shopping") == true } == true

    /** Einstellungen von TodoBear (Listen, Läden, Personen). null: gibt es dort nicht oder ist noch nicht bereit */
    fun konfig(): JSONObject? {
        if (s.sensor.isNotEmpty()) {
            val z = try { JSONObject(api("states/${s.sensor}")) } catch (e: Abgelehnt) { if (e.code == 404) null else throw e }
            if (z != null && z.vonTodoBear()) return z.getJSONObject("attributes")
        }
        val z = JSONArray(api("states")).objekte().find { it.vonTodoBear() } ?: return null
        s.sensor = z.wort("entity_id")
        return z.getJSONObject("attributes")
    }
    fun name(person: String): String = try { JSONObject(api("states/$person")).getJSONObject("attributes").wort("friendly_name") } catch (e: Abgelehnt) { "" }
    fun laeuft() = JSONObject(api("config")).wort("state").let { it.isEmpty() || it == "RUNNING" }

    /** Nur Listen, die Home Assistant gerade hat: Beim Starten fehlen sie noch */
    fun listen(ents: List<String>): Map<String, List<JSONObject>> {
        val d = JSONObject().put("entity_id", JSONArray(ents)).put("status", JSONArray(listOf("needs_action", "completed")))
        val r = JSONObject(api("services/todo/get_items?return_response", d)).getJSONObject("service_response")
        return ents.filter { r.optJSONObject(it)?.has("items") == true }.associateWith { r.getJSONObject(it).getJSONArray("items").objekte() }
    }
    fun todo(dienst: String, daten: JSONObject) { api("services/todo/$dienst", daten) }

    companion object {
        fun abmelden(basis: String, zugang: JSONObject) { rufe("$basis/auth/revoke", "POST", formular = mapOf("token" to zugang.wort("refresh_token"))) }
        /** Was jemand eintippt → mögliche Adressen. Zu Hause (IP, .local, ohne Punkt) meist http mit Port 8123 */
        fun adressen(eingabe: String): List<String> {
            val t = eingabe.trim().trimEnd('/')
            if (t.isEmpty()) return emptyList()
            if (Regex("^https?://", RegexOption.IGNORE_CASE).containsMatchIn(t)) return listOf(ursprung(t) ?: return emptyList())
            val host = t.substringBefore('/'); val name = host.substringBefore(':'); val port = host.contains(':')
            val daheim = Regex("^[0-9.]+$").matches(name) || name.endsWith(".local") || !name.contains('.')
            return if (daheim) listOfNotNull(if (port) null else "http://$name:8123", "http://$host", "https://$host") else listOf("https://$host", "http://$host")
        }
        fun ursprung(u: String): String? = try { URL(u).let { "${it.protocol}://${it.host}${if (it.port > 0 && it.port != it.defaultPort) ":${it.port}" else ""}".lowercase() }.takeIf { !it.endsWith("://") } } catch (_: Exception) { null }

        /** Folgt Weiterleitungen (http → https) und liefert die Adresse, unter der Home Assistant wirklich antwortet */
        fun pruefen(adresse: String): String? {
            var b = adresse
            repeat(4) {
                val a = rufe("$b/auth/providers")
                if (a.code == 200 && a.text.contains("providers")) return b
                b = a.ziel?.let { z -> ursprung(if (z.startsWith("/")) b else z) }?.takeIf { it != b } ?: return null
            }
            return null
        }
        fun einloesen(basis: String, code: String): JSONObject {
            val a = rufe("$basis/auth/token", "POST", formular = mapOf("grant_type" to "authorization_code", "code" to code, "client_id" to "$basis/"))
            if (a.code != 200) throw Abgelehnt(a.code)
            val j = JSONObject(a.text)
            return JSONObject().put("access_token", j.getString("access_token")).put("refresh_token", j.getString("refresh_token")).put("bis", System.currentTimeMillis() + j.optLong("expires_in", 1800) * 1000)
        }
    }
}
