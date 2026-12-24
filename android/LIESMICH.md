# TodoBear Widgets für Android (Beta)

Kleine App mit zwei Widgets für den Startbildschirm: „Mein Tag“ und „Einkauf“. Tippen hakt ab, das Plus trägt ein. Sie spricht
direkt mit Home Assistant und braucht TodoBear dort ab 0.29, aber keine Änderung am Server.

- `Daten.kt`: was in den Widgets steht. Dieselben Regeln wie in den Karten, ohne Android, geprüft in `DatenTest.kt`
- `Netz.kt`, `Speicher.kt`: REST-Schnittstelle, Anmeldung (verschlüsselt auf dem Handy), letzter Stand, noch nicht Gesendetes
- `Abgleich.kt`: senden, holen, alle 15 Minuten auffrischen
- `Widgets.kt`, `Seiten.kt`: Widgets und die wenigen Seiten der App

Keine Zusatzbibliotheken, ab Android 12. Den Satz-Leser (`frontend-src/kern/satz.js`) nimmt der Bau unverändert aus den Karten mit.

## Bauen

GitHub baut bei jeder Änderung hier (`.github/workflows/android.yml`), die APK hängt am Lauf. Von Hand: Gradle 8.14, Java 17 und
das Android SDK, dann `gradle assembleRelease`.

## Signieren

Updates lassen sich nur installieren, wenn sie mit demselben Schlüssel signiert sind. Er liegt nie im Repo, sondern als Secret bei
GitHub: `TODOBEAR_KEYSTORE` (die Datei als Base64), `TODOBEAR_KEYSTORE_PASSWORD`, `TODOBEAR_KEY_ALIAS`. Ohne sie baut GitHub mit
einem Wegwerf-Schlüssel, dann muss vor jedem Update die alte App weg.
