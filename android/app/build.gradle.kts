plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Der Schlüssel zum Signieren liegt nie im Repo, sondern kommt beim Bauen aus der Umgebung (GitHub-Secrets, siehe
// LIESMICH.md). Ohne ihn wird mit einem Wegwerf-Schlüssel signiert: Dann lässt sich die App nicht über eine ältere
// installieren, die alte muss erst weg.
val schluessel: String? = System.getenv("TODOBEAR_KEYSTORE")

android {
    namespace = "io.github.milanreen8_stack.todobear"
    compileSdk = 36

    defaultConfig {
        applicationId = "io.github.milanreen8_stack.todobear"
        minSdk = 31
        targetSdk = 36
        versionCode = 1
        versionName = "0.1.0-beta.1"
    }
    signingConfigs {
        if (schluessel != null) create("fest") {
            storeFile = file(schluessel)
            storePassword = System.getenv("TODOBEAR_KEYSTORE_PASSWORD")
            keyAlias = System.getenv("TODOBEAR_KEY_ALIAS")
            keyPassword = System.getenv("TODOBEAR_KEYSTORE_PASSWORD")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.getByName(if (schluessel != null) "fest" else "debug")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    // Der Satz-Leser der Karten kommt unverändert mit in die App
    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("satz"))
    lint { abortOnError = true; warningsAsErrors = false }
}

kotlin { jvmToolchain(17) }

val satz by tasks.registering(Copy::class) {
    from(rootDir.resolve("../frontend-src/kern/satz.js"))
    into(layout.buildDirectory.dir("satz"))
}
tasks.named("preBuild") { dependsOn(satz) }

dependencies {
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}
