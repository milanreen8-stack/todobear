package io.github.milanreen8_stack.todobear

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject
import java.io.IOException
import java.util.concurrent.Executors

/** Sendet, was abgehakt oder eingetragen wurde, holt den neuen Stand und malt die Widgets neu */
object Abgleich {
    private const val REGELMAESSIG = 1
    const val NACHHOLEN = 2
    private val NACH_OEFFNEN = mapOf(3 to 20_000L, 4 to 90_000L, 5 to 300_000L)
    private val faden = Executors.newSingleThreadExecutor()

    /** fertig bekommt true, wenn alles gesendet und geholt ist */
    fun starten(ctx: Context, fertig: (Boolean) -> Unit = {}) {
        val c = ctx.applicationContext
        faden.execute { fertig(try { lauf(c) } catch (_: Exception) { false }) }
    }

    fun planen(ctx: Context) {
        val js = ctx.getSystemService(JobScheduler::class.java)
        if (js.getPendingJob(REGELMAESSIG) == null) js.schedule(auftrag(ctx, REGELMAESSIG).setPeriodic(15 * 60_000L).setPersisted(true).build())
    }
    fun planenEnde(ctx: Context) = ctx.getSystemService(JobScheduler::class.java).cancelAll()
    /** Falls Android die App vor dem Senden beendet oder gerade kein Netz da ist */
    fun nachholen(ctx: Context) {
        ctx.getSystemService(JobScheduler::class.java).schedule(auftrag(ctx, NACHHOLEN).setMinimumLatency(20_000).setBackoffCriteria(30_000, JobInfo.BACKOFF_POLICY_EXPONENTIAL).setPersisted(true).build())
    }
    private fun nachgeholt(ctx: Context) = ctx.getSystemService(JobScheduler::class.java).cancel(NACHHOLEN)
    /** Wer TodoBear über das Widget öffnet, ändert dort meist gleich etwas */
    fun nachOeffnen(ctx: Context) {
        val js = ctx.getSystemService(JobScheduler::class.java)
        NACH_OEFFNEN.forEach { (id, ms) -> js.schedule(auftrag(ctx, id).setMinimumLatency(ms).setOverrideDeadline(ms + 30_000).build()) }
    }
    private fun auftrag(ctx: Context, id: Int) = JobInfo.Builder(id, ComponentName(ctx, AbgleichJob::class.java)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)

    /** Abhaken aus dem Widget: gleich zeigen, dann senden */
    fun haken(ctx: Context, ent: String, uid: String, an: Boolean) {
        if (uid.startsWith("neu:")) return // noch gar nicht bei Home Assistant angekommen
        val s = Speicher.von(ctx)
        s.auftrag(JSONObject().put("art", "haken").put("e", ent).put("uid", uid).put("an", an).put("wann", jetztText()).put("p", s.person))
        Malen.alle(ctx); nachholen(ctx)
    }
    fun neu(ctx: Context, ent: String, item: String, description: String) {
        val o = JSONObject().put("art", "neu").put("e", ent).put("item", item)
        if (description.isNotEmpty()) o.put("description", description)
        Speicher.von(ctx).auftrag(o)
        Malen.alle(ctx); nachholen(ctx); starten(ctx)
    }

    private fun lauf(ctx: Context): Boolean {
        val s = Speicher.von(ctx)
        if (!s.angemeldet) { Malen.alle(ctx); return true }
        val gut = try {
            abgleichen(s) { Malen.alle(ctx) }
        } catch (_: Abgemeldet) { s.fehler = "abgemeldet"; true // Wiederholen hilft nicht
        } catch (_: IOException) { s.fehler = "netz"; false
        } catch (_: JSONException) { s.fehler = "netz"; false } // z. B. die Seite eines Proxys statt Home Assistant
        Malen.alle(ctx)
        if (gut && s.auftraege().isEmpty()) nachgeholt(ctx)
        return gut
    }

    private fun abgleichen(s: Speicher, malen: () -> Unit): Boolean {
        val netz = Netz(s)
        val konfig = netz.konfig()
        // Beim Start von Home Assistant fehlt der Sensor kurz: dann den alten Stand behalten
        if (konfig == null) { s.fehler = if (s.bestand() == null) "fehlt" else "netz"; return s.bestand() == null }
        val personen = konfig.optJSONArray("persons").worte()
        if (s.person !in personen) s.person = personen.singleOrNull().orEmpty()
        val items = s.bestand()?.items.orEmpty().toMutableMap()
        var b = Bestand(konfig, items, s.person)
        val ents = listOf(b.eigene, b.geteilt, b.einkauf).filter { it.isNotEmpty() }.distinct()
        fun holen() {
            items.keys.retainAll(ents.toSet())
            if (ents.isNotEmpty()) items.putAll(netz.listen(ents))
            b = Bestand(konfig, items, s.person); s.bestandSetzen(konfig, items)
        }
        holen()
        var bereit: Boolean? = null
        var alles = true
        for (runde in 1..5) {
            val offen = s.auftraege(); if (offen.isEmpty()) break
            alles = true
            var einsortieren = false
            for (o in offen) {
                val e = o.wort("e"); val imEinkauf = e == b.einkauf
                val liste = items[e]
                if (liste == null) { if (e in ents) alles = false else s.auftragWeg(o.wort("id")); continue }
                try {
                    if (o.wort("art") == "haken") {
                        val i = liste.indexOfFirst { it.wort("uid") == o.wort("uid") }
                        if (i >= 0) {
                            val n = hakenAnwenden(liste[i], o, imEinkauf)
                            netz.todo("update_item", JSONObject().put("entity_id", e).put("item", o.wort("uid")).put("status", n.wort("status")).apply { if (metaLesen(n.wort("description")) != null) put("description", n.wort("description")) })
                            items[e] = liste.toMutableList().also { it[i] = n }; s.bestandSetzen(konfig, items)
                        } // sonst hat es inzwischen jemand gelöscht
                    } else if (!angekommen(o, liste, imEinkauf)) {
                        // Startet Home Assistant noch, verwirft es neue Einträge, ohne es zu melden
                        if (bereit == null) bereit = netz.laeuft()
                        if (bereit == false) { alles = false; continue }
                        s.auftragAendern(o.put("v", JSONArray(liste.map { it.wort("uid") })))
                        netz.todo("add_item", JSONObject().put("entity_id", e).put("item", o.wort("item")).apply { if (o.wort("description").isNotEmpty()) put("description", o.wort("description")) })
                        einsortieren = einsortieren || imEinkauf
                        // Der nächste neue Eintrag darf diesen nicht für seinen eigenen halten
                        netz.listen(listOf(e))[e]?.let { items[e] = it }
                    }
                    s.auftragWeg(o.wort("id"))
                } catch (x: Abgelehnt) {
                    // Hat Home Assistant es mehrmals abgelehnt, bringt noch ein Versuch nichts
                    val n = o.optInt("n") + 1
                    if (x.code >= 502 || n < 5) { if (x.code < 502) s.auftragAendern(o.put("n", n)); alles = false } else s.auftragWeg(o.wort("id"))
                }
            }
            malen()
            if (einsortieren) Thread.sleep(1500) // so lange braucht die Integration, um Laden und Abteilung zu finden
            holen()
            if (!alles) break
        }
        s.fehler = ""; s.zuletzt = System.currentTimeMillis()
        return alles
    }
}

class AbgleichJob : JobService() {
    override fun onStartJob(p: JobParameters): Boolean {
        Abgleich.starten(this) { gut -> jobFinished(p, !gut && p.jobId == Abgleich.NACHHOLEN) }
        return true
    }
    override fun onStopJob(p: JobParameters) = true
}
