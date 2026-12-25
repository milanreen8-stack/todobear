package io.github.milanreen8_stack.todobear

import android.annotation.SuppressLint
import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Color
import android.net.Uri
import android.net.http.SslError
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.Editable
import android.text.TextWatcher
import android.util.TypedValue
import android.view.View
import android.view.WindowInsets
import android.view.inputmethod.EditorInfo
import android.webkit.CookieManager
import android.webkit.SslErrorHandler
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebStorage
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.TextView
import org.json.JSONArray
import org.json.JSONObject
import org.json.JSONTokener
import java.io.ByteArrayInputStream
import java.text.DateFormat
import java.time.LocalDate
import java.util.Date
import java.util.UUID
import kotlin.concurrent.thread

private fun Activity.dp(n: Int) = (n * resources.displayMetrics.density).toInt()

/** Android zeichnet bis an den Rand: Platz für Statusleiste, Gestenleiste und Tastatur lassen */
private fun Activity.randlos(v: View, innen: View = v) {
    window.setDecorFitsSystemWindows(false)
    val (l, o, r, u) = listOf(innen.paddingLeft, innen.paddingTop, innen.paddingRight, innen.paddingBottom)
    v.setOnApplyWindowInsetsListener { _, i ->
        val b = i.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout() or WindowInsets.Type.ime())
        innen.setPadding(l + b.left, if (innen === v) o + b.top else o, r + b.right, u + b.bottom)
        WindowInsets.CONSUMED
    }
}

private fun Activity.wahl(g: RadioGroup, eintraege: List<Pair<String, String>>, gewaehlt: String, fn: (String) -> Unit) {
    g.setOnCheckedChangeListener(null); g.removeAllViews()
    eintraege.forEach { (wert, name) ->
        g.addView(RadioButton(this).apply {
            id = View.generateViewId(); text = name; tag = wert; minHeight = dp(48); setPadding(dp(8), 0, 0, 0)
            setTextColor(getColor(R.color.text)); setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f); buttonTintList = ColorStateList.valueOf(getColor(R.color.blau))
        }, RadioGroup.LayoutParams(-1, -2))
    }
    g.findViewWithTag<RadioButton>(gewaehlt)?.isChecked = true
    g.setOnCheckedChangeListener { _, id -> g.findViewById<View>(id)?.let { fn(it.tag as String) } }
}

/** Die App selbst: verbinden, Person wählen, Widgets hinzufügen */
class StartActivity : Activity() {
    private val s get() = Speicher.von(this)
    private val uhr = Handler(Looper.getMainLooper())
    private var namen: Map<String, String> = emptyMap()

    override fun onCreate(b: Bundle?) {
        super.onCreate(b); setContentView(R.layout.start); randlos(findViewById(R.id.wurzel))
        text(R.id.version).text = getString(R.string.beta, packageManager.getPackageInfo(packageName, 0).versionName)
        val feld = findViewById<EditText>(R.id.adresse)
        findViewById<View>(R.id.verbinden).setOnClickListener { verbinden(feld.text.toString()) }
        feld.setOnEditorActionListener { _, a, _ -> if (a == EditorInfo.IME_ACTION_GO) { verbinden(feld.text.toString()); true } else false }
        findViewById<View>(R.id.widget_tag).setOnClickListener { hinzufuegen(TagWidget::class.java) }
        findViewById<View>(R.id.widget_einkauf).setOnClickListener { hinzufuegen(EinkaufWidget::class.java) }
        val weg = text(R.id.trennen); var gefragt = false
        val zurueck = Runnable { gefragt = false; weg.setText(R.string.trennen); weg.background = null; weg.setTextColor(getColor(R.color.warnung)) }
        weg.setOnClickListener {
            uhr.removeCallbacks(zurueck)
            if (!gefragt) {
                gefragt = true; weg.setText(R.string.sicher); weg.setBackgroundResource(R.drawable.knopf_rot); weg.setTextColor(Color.WHITE)
                uhr.postDelayed(zurueck, 3000)
            } else { zurueck.run(); trennen() }
        }
    }
    override fun onResume() { super.onResume(); zeigen(); laden() }
    override fun onDestroy() { super.onDestroy(); uhr.removeCallbacksAndMessages(null) }
    private fun text(id: Int) = findViewById<TextView>(id)
    private fun sicht(id: Int, an: Boolean) { findViewById<View>(id).visibility = if (an) View.VISIBLE else View.GONE }

    private fun zeigen() {
        val drin = s.angemeldet && s.fehler != "abgemeldet"
        sicht(R.id.teil_anmelden, !drin); sicht(R.id.teil_verbunden, drin)
        val feld = findViewById<EditText>(R.id.adresse)
        if (!drin) {
            if (feld.text.isEmpty() && s.basis.isNotEmpty()) feld.setText(s.basis)
            if (s.fehler == "abgemeldet") fehler(getString(R.string.neu_anmelden_app))
            return
        }
        fehler(""); text(R.id.server).text = getString(R.string.verbunden, Uri.parse(s.basis).host)
        text(R.id.zustand).text = when {
            s.fehler == "netz" -> getString(R.string.nicht_erreichbar)
            s.fehler == "fehlt" -> getString(R.string.kein_todobear)
            s.zuletzt > 0 -> getString(R.string.zuletzt, DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(Date(s.zuletzt)))
            else -> getString(R.string.laedt)
        }
        val personen = s.bestand()?.personen.orEmpty()
        sicht(R.id.karte_wer, personen.size > 1)
        wahl(findViewById(R.id.personen), personen.map { it to (namen[it] ?: it.substringAfter('.').replaceFirstChar { c -> c.uppercase() }) }, s.person) { s.person = it; Malen.alle(this); zeigen(); laden() }
        sicht(R.id.karte_widgets, s.person.isNotEmpty())
    }

    private fun laden() {
        if (!s.angemeldet) return
        Abgleich.starten(this) {
            // Läuft noch im Hintergrund, darum gleich die Namen dazu
            val n = Netz(s)
            if (namen.isEmpty()) namen = s.bestand()?.personen.orEmpty().associateWith { p -> try { n.name(p) } catch (_: Exception) { "" } }.filterValues { it.isNotEmpty() }
            runOnUiThread { if (!isDestroyed) zeigen() }
        }
    }

    private fun fehler(t: String) { text(R.id.fehler).text = t; sicht(R.id.fehler, t.isNotEmpty()) }

    private fun verbinden(eingabe: String) {
        val moeglich = Netz.adressen(eingabe); if (moeglich.isEmpty()) return
        val k = text(R.id.verbinden); k.isEnabled = false; k.setText(R.string.verbinde); fehler("")
        thread {
            var zertifikat = false
            val basis = moeglich.firstNotNullOfOrNull { a -> try { Netz.pruefen(a) } catch (_: javax.net.ssl.SSLException) { zertifikat = true; null } catch (_: Exception) { null } }
            runOnUiThread {
                k.isEnabled = true; k.setText(R.string.verbinden)
                if (basis == null) fehler(getString(if (zertifikat) R.string.zertifikat else R.string.kein_ha))
                else startActivityForResult(Intent(this, AnmeldeActivity::class.java).putExtra("basis", basis), 1)
            }
        }
    }
    @Deprecated("Deprecated in Java")
    override fun onActivityResult(nr: Int, r: Int, d: Intent?) { if (nr == 1 && r == RESULT_FIRST_USER) fehler(getString(R.string.anmeldung_fehler)) }

    private fun hinzufuegen(art: Class<*>) {
        val m = getSystemService(AppWidgetManager::class.java)
        if (!m.isRequestPinAppWidgetSupported || !m.requestPinAppWidget(ComponentName(this, art), null, null)) text(R.id.widgets_text).setText(R.string.widget_selbst)
    }

    private fun trennen() {
        val z = Speicher.von(this); val basis = z.basis; val alt = z.zugang
        z.leeren(); namen = emptyMap(); Malen.alle(this); zeigen(); findViewById<EditText>(R.id.adresse).setText(basis)
        // Die Anmeldung auch in Home Assistant streichen. Klappt das nicht, steht sie dort noch im Profil.
        thread { try { if (alt != null) Netz.abmelden(basis, alt) } catch (_: Exception) {} }
    }
}

/** Die Anmeldeseite von Home Assistant. Name und Passwort sieht nur Home Assistant, die App bekommt danach einen Schlüssel. */
class AnmeldeActivity : Activity() {
    private lateinit var web: WebView
    private var fertig = false

    @SuppressLint("SetJavaScriptEnabled") // Die Anmeldeseite von Home Assistant braucht es
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        val basis = intent.getStringExtra("basis") ?: return finish()
        val pruef = UUID.randomUUID().toString(); val ziel = "$basis/?auth_callback=1"
        web = WebView(this); setContentView(LinearLayout(this).apply { addView(web, LinearLayout.LayoutParams(-1, -1)); setBackgroundColor(getColor(R.color.flaeche)) })
        randlos(web.parent as View)
        web.settings.apply { javaScriptEnabled = true; domStorageEnabled = true; allowFileAccess = false; allowContentAccess = false }
        web.webViewClient = object : WebViewClient() {
            private fun fang(u: Uri): Boolean {
                val code = u.getQueryParameter("code") ?: return false
                if (Netz.ursprung(u.toString()) != basis || u.path.orEmpty().trimEnd('/').isNotEmpty()) return false
                runOnUiThread { if (u.getQueryParameter("state") == pruef) einloesen(basis, code) else ende(RESULT_FIRST_USER) }
                return true
            }
            override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest) = r.isForMainFrame && fang(r.url)
            // Nicht jeder Seitenwechsel aus einem Skript kommt oben vorbei. Hier kommt jeder an, und die Oberfläche von
            // Home Assistant darf den Code nicht selbst einlösen, er gilt nur einmal.
            override fun shouldInterceptRequest(v: WebView, r: WebResourceRequest): WebResourceResponse? =
                if (r.isForMainFrame && fang(r.url)) WebResourceResponse("text/html", "utf-8", ByteArrayInputStream(ByteArray(0))) else null
            override fun onReceivedError(v: WebView, r: WebResourceRequest, e: WebResourceError) { if (r.isForMainFrame) ende(RESULT_FIRST_USER) }
            override fun onReceivedSslError(v: WebView, h: SslErrorHandler, e: SslError) { h.cancel(); ende(RESULT_FIRST_USER) }
        }
        web.loadUrl(Uri.parse("$basis/auth/authorize").buildUpon().appendQueryParameter("response_type", "code").appendQueryParameter("client_id", "$basis/").appendQueryParameter("redirect_uri", ziel).appendQueryParameter("state", pruef).build().toString())
    }
    private fun einloesen(basis: String, code: String) {
        if (fertig) return; fertig = true
        thread {
            val z = try { Netz.einloesen(basis, code) } catch (_: Exception) { null }
            if (z != null) Speicher.von(this).apply { if (this.basis != basis) leeren(); this.basis = basis; zugang = z; fehler = "" }
            runOnUiThread { fertig = false; ende(if (z != null) RESULT_OK else RESULT_FIRST_USER) }
        }
    }
    private fun ende(r: Int) { if (fertig) return; fertig = true; setResult(r); finish() }
    override fun onDestroy() {
        super.onDestroy()
        // Nichts von der Anmeldung zurücklassen
        if (::web.isInitialized) { web.destroy(); WebStorage.getInstance().deleteAllData(); CookieManager.getInstance().removeAllCookies(null) }
    }
}

/** Das Plus im Widget: ein Feld über der Tastatur */
class EingabeActivity : Activity() {
    private lateinit var feld: EditText
    private lateinit var satz: WebView
    private var einkauf = false
    private var laden = ""
    private var schickt = false

    override fun onCreate(b: Bundle?) {
        super.onCreate(b); setContentView(R.layout.eingabe); randlos(findViewById(R.id.wurzel), findViewById(R.id.blatt))
        findViewById<View>(R.id.wurzel).setOnClickListener { finish() }
        feld = findViewById(R.id.feld)
        // Den Satz liest derselbe Code wie im Eingabefeld von TodoBear. Die Seite ist leer und lädt nichts aus dem Netz.
        satz = WebView(this).apply {
            @SuppressLint("SetJavaScriptEnabled")
            settings.javaScriptEnabled = true
            settings.blockNetworkLoads = true
            loadDataWithBaseURL(null, "<script>${assets.open("satz.js").use { it.readBytes().decodeToString() }}</script>", "text/html", "utf-8", null)
        }
        feld.addTextChangedListener(object : TextWatcher {
            override fun afterTextChanged(e: Editable) = erkannt()
            override fun beforeTextChanged(t: CharSequence, a: Int, b: Int, c: Int) = Unit
            override fun onTextChanged(t: CharSequence, a: Int, b: Int, c: Int) = Unit
        })
        feld.setOnEditorActionListener { _, a, _ -> if (a == EditorInfo.IME_ACTION_SEND) { senden(); true } else false }
        findViewById<View>(R.id.senden).setOnClickListener { senden() }
        uebernehmen(intent)
    }
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); uebernehmen(i) }
    override fun onStop() { super.onStop(); if (!isChangingConfigurations) finish() }
    override fun onDestroy() { super.onDestroy(); satz.destroy() }
    private fun uebernehmen(i: Intent) {
        einkauf = i.getBooleanExtra("einkauf", false); laden = i.getStringExtra("laden").orEmpty()
        findViewById<TextView>(R.id.titel).setText(if (einkauf) R.string.neuer_artikel else R.string.neue_aufgabe)
        feld.setHint(if (einkauf) R.string.bsp_artikel else R.string.bsp_aufgabe); feld.requestFocus()
    }

    private fun lesen(t: String, fn: (JSONObject?) -> Unit) {
        val wdh = Speicher.von(this).bestand()?.konfig?.has("repeat") == true
        satz.evaluateJavascript("JSON.stringify(fueSatz(${JSONObject.quote(t)}, ${deutsch()}, { wdh: $wdh }))") { r ->
            fn(try { JSONObject(JSONTokener(r).nextValue() as String) } catch (_: Exception) { null })
        }
    }
    private fun erkannt() {
        if (einkauf) return
        val t = feld.text.toString()
        lesen(t) { r ->
            if (isDestroyed || t != feld.text.toString()) return@lesen
            val g = findViewById<LinearLayout>(R.id.teile); g.removeAllViews()
            (r?.optJSONArray("teile") ?: JSONArray()).objekte().forEach {
                g.addView(TextView(this).apply {
                    text = it.wort("text"); setTextColor(getColor(R.color.auf_ton)); textSize = 13f; setBackgroundResource(R.drawable.marke); setPadding(dp(10), dp(5), dp(10), dp(5))
                }, LinearLayout.LayoutParams(-2, -2).apply { marginEnd = dp(6) })
            }
            g.visibility = if (g.childCount > 0) View.VISIBLE else View.GONE
        }
    }
    private fun senden() {
        val t = feld.text.toString().trim(); val b = Speicher.von(this).bestand()
        if (t.isEmpty() || b == null || schickt) return
        if (einkauf) { Abgleich.neu(this, b.einkauf, mitLaden(t, laden, b.konfig, deutsch()), ""); gemerkt(t); return }
        schickt = true
        lesen(t) { r ->
            schickt = false
            val s = r ?: JSONObject()
            Abgleich.neu(this, b.eigene, s.wort("n").ifEmpty { t }, neueAufgabe(s, ersteListe(b.von(b.eigene)), b.person, LocalDate.now(), jetztText()))
            gemerkt(s.wort("n").ifEmpty { t })
        }
    }
    private fun gemerkt(t: String) {
        feld.setText("")
        findViewById<TextView>(R.id.gemerkt).apply { text = getString(R.string.gemerkt, t); visibility = View.VISIBLE }
    }
}

/** Welchen Laden zeigt das Einkaufs-Widget? Über „Alle Läden ▾“ im Widget oder beim Bearbeiten des Widgets */
class LadenActivity : Activity() {
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        val id = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID)
        val s = Speicher.von(this); val laeden = s.bestand()?.laeden.orEmpty()
        setResult(RESULT_OK, Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id))
        if (id == AppWidgetManager.INVALID_APPWIDGET_ID || laeden.isEmpty()) return finish()
        setContentView(R.layout.laden); randlos(findViewById(R.id.wurzel), findViewById(R.id.blatt))
        findViewById<View>(R.id.wurzel).setOnClickListener { finish() }
        wahl(findViewById(R.id.laeden), listOf("" to getString(R.string.alle_laeden)) + laeden.map { it to it }, s.laden(id).takeIf { it in laeden }.orEmpty()) {
            s.ladenSetzen(id, it); Malen.alle(this); finish()
        }
    }
}

/** Öffnet TodoBear. Ist die Web-App installiert, geht sie auf, sonst der Browser. */
class OeffnenActivity : Activity() {
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        Abgleich.nachOeffnen(this)
        try { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(Speicher.von(this).basis + "/todo_app/app/index.html")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: ActivityNotFoundException) {}
        finish()
    }
}
