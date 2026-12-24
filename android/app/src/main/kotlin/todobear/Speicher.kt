package io.github.milanreen8_stack.todobear

import android.content.Context
import android.content.SharedPreferences
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import java.io.File
import java.security.KeyStore
import java.util.UUID
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/** Alles, was auf dem Handy liegt: Adresse, Anmeldung (verschlüsselt), letzter Stand und was noch zu senden ist */
class Speicher private constructor(ctx: Context) {
    private val p: SharedPreferences = ctx.getSharedPreferences("todobear", Context.MODE_PRIVATE)
    private val datei = File(ctx.filesDir, "bestand.json")

    var basis: String by Text("basis")
    var person: String by Text("person")
    var sensor: String by Text("sensor")
    /** leer: alles gut, sonst "netz", "abgemeldet" oder "fehlt" (kein TodoBear in Home Assistant) */
    var fehler: String by Text("fehler")
    var zuletzt: Long
        get() = p.getLong("zuletzt", 0)
        set(v) = p.edit().putLong("zuletzt", v).apply()

    fun laden(widget: Int): String = p.getString("laden_$widget", "")!!
    fun ladenSetzen(widget: Int, laden: String) = p.edit().putString("laden_$widget", laden).apply()
    fun ladenWeg(widgets: IntArray) = p.edit().apply { widgets.forEach { remove("laden_$it") } }.apply()

    /** { access_token, refresh_token, bis } oder null */
    var zugang: JSONObject?
        get() = p.getString("zugang", null)?.let { entschluesseln(it) }?.let { try { JSONObject(it) } catch (_: JSONException) { null } }
        set(v) = p.edit().apply { if (v == null) remove("zugang") else putString("zugang", verschluesseln(v.toString())) }.apply()
    val angemeldet get() = basis.isNotEmpty() && p.contains("zugang")

    @Synchronized fun bestand(): Bestand? = try {
        val j = JSONObject(datei.readText()); val i = j.getJSONObject("items")
        Bestand(j.getJSONObject("konfig"), i.keys().asSequence().associateWith { i.getJSONArray(it).objekte() }, person)
    } catch (_: Exception) { null }
    @Synchronized fun bestandSetzen(konfig: JSONObject, items: Map<String, List<JSONObject>>) {
        val i = JSONObject(); items.forEach { (e, l) -> i.put(e, JSONArray(l)) }
        val neu = File(datei.path + ".neu")
        neu.writeText(JSONObject().put("konfig", konfig).put("items", i).toString()); neu.renameTo(datei)
    }

    // Aufträge: { id, art: "haken", e, uid, an, wann, p } oder { id, art: "neu", e, item, description, v }, dazu n Versuche
    @Synchronized fun auftraege(): List<JSONObject> = try { JSONArray(p.getString("auftraege", "[]")).objekte() } catch (_: JSONException) { emptyList() }
    @Synchronized fun auftrag(o: JSONObject) {
        // Zweimal auf denselben Kreis getippt: nur das Letzte zählt
        val rest = auftraege().filter { o.wort("art") != "haken" || it.wort("art") != "haken" || it.wort("uid") != o.wort("uid") || it.wort("e") != o.wort("e") }
        auftraegeSetzen(rest + o.put("id", UUID.randomUUID().toString()))
    }
    @Synchronized fun auftragAendern(o: JSONObject) = auftraegeSetzen(auftraege().map { if (it.wort("id") == o.wort("id")) o else it })
    @Synchronized fun auftragWeg(id: String) = auftraegeSetzen(auftraege().filter { it.wort("id") != id })
    // commit: Der Empfänger kann gleich danach beendet werden
    private fun auftraegeSetzen(l: List<JSONObject>) { p.edit().putString("auftraege", JSONArray(l).toString()).commit() }

    @Synchronized fun leeren() { p.edit().clear().commit(); datei.delete() }

    private inner class Text(val k: String) {
        operator fun getValue(a: Any?, b: Any?): String = p.getString(k, "")!!
        operator fun setValue(a: Any?, b: Any?, v: String) = p.edit().putString(k, v).apply()
    }

    companion object {
        @Volatile private var da: Speicher? = null
        fun von(ctx: Context) = da ?: synchronized(this) { da ?: Speicher(ctx.applicationContext).also { da = it } }

        // Der Schlüssel bleibt im Schlüsselspeicher von Android und verlässt das Handy nie
        private const val NAME = "todobear"
        private fun schluessel(): SecretKey {
            val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
            (ks.getKey(NAME, null) as? SecretKey)?.let { return it }
            return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").apply {
                init(KeyGenParameterSpec.Builder(NAME, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                    .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build())
            }.generateKey()
        }
        private fun verschluesseln(t: String): String {
            val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, schluessel()) }
            return Base64.encodeToString(c.iv + c.doFinal(t.toByteArray()), Base64.NO_WRAP)
        }
        private fun entschluesseln(t: String): String? = try {
            val b = Base64.decode(t, Base64.NO_WRAP)
            val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.DECRYPT_MODE, schluessel(), GCMParameterSpec(128, b, 0, 12)) }
            String(c.doFinal(b, 12, b.size - 12))
        } catch (_: Exception) { null }
    }
}
