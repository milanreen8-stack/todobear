package io.github.milanreen8_stack.todobear

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Paint
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.View
import android.widget.RemoteViews
import java.time.LocalDate
import java.util.Locale
import java.util.concurrent.atomic.AtomicBoolean

fun deutsch() = Locale.getDefault().language == "de"
fun Context.worte() = Worte(getString(R.string.heute), getString(R.string.faellig), getString(R.string.im_wagen), getString(R.string.v_aufgaben), Locale.getDefault())

/** Android lässt einem Empfänger rund 10 Sekunden. Dauert es länger, macht der Job aus Abgleich.nachholen weiter. */
private fun abgleichen(ctx: Context, w: BroadcastReceiver.PendingResult) {
    val fertig = AtomicBoolean(); val ende = { if (!fertig.getAndSet(true)) w.finish() }
    Handler(Looper.getMainLooper()).postDelayed({ ende() }, 8000)
    Abgleich.starten(ctx) { ende() }
}

abstract class Widget : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, m: AppWidgetManager, ids: IntArray) {
        ids.forEach { Malen.eins(ctx, m, it, this is EinkaufWidget) }
        Abgleich.planen(ctx)
        abgleichen(ctx, goAsync())
    }
    override fun onAppWidgetOptionsChanged(ctx: Context, m: AppWidgetManager, id: Int, o: Bundle) = Malen.eins(ctx, m, id, this is EinkaufWidget)
    override fun onDeleted(ctx: Context, ids: IntArray) = Speicher.von(ctx).ladenWeg(ids)
    override fun onDisabled(ctx: Context) { if (Malen.ids(ctx).isEmpty()) Abgleich.planenEnde(ctx) }
}
class TagWidget : Widget()
class EinkaufWidget : Widget()

/** Tippen im Widget */
class TippEmpfaenger : BroadcastReceiver() {
    override fun onReceive(ctx: Context, i: Intent) {
        when (i.getStringExtra("was")) {
            "haken" -> Abgleich.haken(ctx, i.getStringExtra("ent") ?: return, i.getStringExtra("uid") ?: return, i.getBooleanExtra("an", true))
            "laden" -> Malen.alle(ctx, laedt = true)
            else -> return
        }
        abgleichen(ctx, goAsync())
    }
}

object Malen {
    // Mehr passt nicht sicher in eine Nachricht an den Startbildschirm
    private const val HOECHSTENS = 60

    fun ids(ctx: Context): List<Pair<Int, Boolean>> = AppWidgetManager.getInstance(ctx).let { m ->
        m.getAppWidgetIds(ComponentName(ctx, TagWidget::class.java)).map { it to false } + m.getAppWidgetIds(ComponentName(ctx, EinkaufWidget::class.java)).map { it to true }
    }
    fun alle(ctx: Context, laedt: Boolean = false) = AppWidgetManager.getInstance(ctx).let { m -> ids(ctx).forEach { (id, ek) -> eins(ctx, m, id, ek, laedt) } }

    fun eins(ctx: Context, m: AppWidgetManager, id: Int, einkauf: Boolean, laedt: Boolean = false) {
        val s = Speicher.von(ctx)
        val v = RemoteViews(ctx.packageName, R.layout.widget)
        val roh = s.bestand(); val b = roh?.let { mitAuftraegen(it, s.auftraege()) }
        v.setTextViewText(R.id.titel, ctx.getString(if (einkauf) R.string.einkauf else R.string.mein_tag))
        v.setViewVisibility(R.id.balken, View.GONE)

        val bereit = s.angemeldet && s.fehler != "abgemeldet" && b != null && s.person.isNotEmpty()
        val sichtbar = if (bereit) View.VISIBLE else View.GONE
        v.setViewVisibility(R.id.plus, sichtbar); v.setViewVisibility(R.id.neu_laden, sichtbar); v.setViewVisibility(R.id.stand, sichtbar)
        if (!bereit) {
            v.setTextViewText(R.id.leer, ctx.getString(when {
                !s.angemeldet -> R.string.verbinden_tippen
                s.fehler == "abgemeldet" -> R.string.neu_anmelden
                s.fehler == "fehlt" -> R.string.kein_todobear
                b != null -> R.string.wer
                else -> R.string.laedt
            }))
            v.setViewVisibility(R.id.leer, View.VISIBLE); v.setViewVisibility(R.id.liste, View.GONE)
            v.setOnClickPendingIntent(android.R.id.background, seite(ctx, Intent(ctx, StartActivity::class.java), 1))
            m.updateAppWidget(id, v); return
        }

        val laden = if (einkauf) s.laden(id).takeIf { it in b.laeden }.orEmpty() else ""
        val zeilen = if (einkauf) einkauf(b, laden, ctx.worte()) else meinTag(b, LocalDate.now(), ctx.worte())
        val echte = zeilen.filter { !it.gruppe }; val fertig = echte.count { it.fertig }
        if (einkauf) {
            val offen = ctx.getString(R.string.offen, echte.size - fertig)
            v.setTextViewText(R.id.stand, if (b.laeden.size > 1) "$offen · ${laden.ifEmpty { ctx.getString(R.string.alle_laeden) }} ▾" else offen)
            if (b.laeden.size > 1) v.setOnClickPendingIntent(R.id.stand, seite(ctx, Intent(ctx, LadenActivity::class.java).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id), 1000 + id))
        } else {
            v.setTextViewText(R.id.stand, if (echte.isEmpty()) LocalDate.now().format(java.time.format.DateTimeFormatter.ofPattern(if (deutsch()) "EEEE, d. MMMM" else "EEEE, MMMM d")) else ctx.getString(R.string.stand, fertig, echte.size))
            if (echte.isNotEmpty()) { v.setViewVisibility(R.id.balken, View.VISIBLE); v.setProgressBar(R.id.balken, 100, 100 * fertig / echte.size, false) }
        }
        if (laedt) v.setTextViewText(R.id.stand, ctx.getString(R.string.laedt))
        v.setViewVisibility(R.id.leer, if (zeilen.isEmpty()) View.VISIBLE else View.GONE)
        v.setViewVisibility(R.id.liste, if (zeilen.isEmpty()) View.GONE else View.VISIBLE)
        v.setTextViewText(R.id.leer, ctx.getString(if (einkauf) R.string.nichts_kaufen else R.string.nichts_heute))

        v.setOnClickPendingIntent(R.id.kopf, seite(ctx, Intent(ctx, OeffnenActivity::class.java), 2))
        v.setContentDescription(R.id.kopf, ctx.getString(R.string.oeffnen))
        v.setOnClickPendingIntent(R.id.plus, seite(ctx, Intent(ctx, EingabeActivity::class.java).putExtra("einkauf", einkauf).putExtra("laden", laden).setData(Uri.parse("todobear:neu/$id")), 3))
        v.setOnClickPendingIntent(R.id.neu_laden, PendingIntent.getBroadcast(ctx, 4, Intent(ctx, TippEmpfaenger::class.java).putExtra("was", "laden").setAction("laden"), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
        // Veränderlich, weil jede Zeile selbst dazuschreibt, welcher Eintrag gemeint ist. Das Ziel steht fest.
        v.setPendingIntentTemplate(R.id.liste, PendingIntent.getBroadcast(ctx, 5, Intent(ctx, TippEmpfaenger::class.java).setAction("zeile"), PendingIntent.FLAG_MUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))

        val l = RemoteViews.RemoteCollectionItems.Builder().setHasStableIds(true).setViewTypeCount(2)
        zeilen.take(HOECHSTENS).forEachIndexed { i, z ->
            l.addItem((if (z.gruppe) "g:" + z.text else z.ent + z.uid).hashCode().toLong(), if (z.gruppe) gruppe(ctx, z.text) else zeile(ctx, z, zeilen.getOrNull(i - 1)?.gruppe != false, zeilen.getOrNull(i + 1)?.gruppe != false))
        }
        if (zeilen.size > HOECHSTENS) l.addItem(1, gruppe(ctx, ctx.getString(R.string.noch, zeilen.drop(HOECHSTENS).count { !it.gruppe })))
        v.setRemoteAdapter(R.id.liste, l.build())
        m.updateAppWidget(id, v)
    }

    private fun gruppe(ctx: Context, t: String) = RemoteViews(ctx.packageName, R.layout.gruppe).apply { setTextViewText(R.id.gruppe, t) }

    private fun zeile(ctx: Context, z: Zeile, oben: Boolean, unten: Boolean) = RemoteViews(ctx.packageName, R.layout.zeile).apply {
        setInt(R.id.zeile, "setBackgroundResource", when { oben && unten -> R.drawable.zeile_allein; oben -> R.drawable.zeile_oben; unten -> R.drawable.zeile_unten; else -> R.drawable.zeile_mitte })
        setImageViewResource(R.id.kreis, if (z.fertig) R.drawable.kreis_an else R.drawable.kreis)
        setContentDescription(R.id.kreis, ctx.getString(if (z.fertig) R.string.zurueck else R.string.abhaken, z.text))
        setTextViewText(R.id.text, z.text)
        setInt(R.id.text, "setPaintFlags", Paint.ANTI_ALIAS_FLAG or Paint.SUBPIXEL_TEXT_FLAG or if (z.fertig) Paint.STRIKE_THRU_TEXT_FLAG else 0)
        setColor(R.id.text, "setTextColor", if (z.fertig) R.color.leise else R.color.text)
        setTextViewText(R.id.unter, z.unter)
        setViewVisibility(R.id.unter, if (z.unter.isEmpty()) View.GONE else View.VISIBLE)
        setColor(R.id.unter, "setTextColor", if (z.warnung) R.color.warnung else R.color.leise)
        // Die ganze Zeile hakt ab. Vertippt? Noch einmal tippen, der Eintrag bleibt durchgestrichen stehen.
        setOnClickFillInIntent(R.id.zeile, Intent().putExtra("was", "haken").putExtra("ent", z.ent).putExtra("uid", z.uid).putExtra("an", !z.fertig))
    }

    private fun seite(ctx: Context, i: Intent, nr: Int) = PendingIntent.getActivity(ctx, nr, i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
}
