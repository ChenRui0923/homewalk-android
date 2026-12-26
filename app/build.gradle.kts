import java.util.zip.GZIPInputStream

plugins { id("com.android.application") }

val keyFile = System.getenv("KEYSTORE_PATH")
android {
    namespace = "com.mopi.homewalk"
    compileSdk = 35
    buildToolsVersion = "35.0.0"
    defaultConfig {
        applicationId = "com.mopi.homewalk"
        minSdk = 26
        targetSdk = 35
        versionCode = providers.gradleProperty("versionCode").orElse("1").get().toInt()
        versionName = providers.gradleProperty("versionName").orElse("1.0.0").get()
    }
    signingConfigs {
        if (!keyFile.isNullOrBlank()) {
            create("privateRelease") {
                storeFile = file(keyFile)
                storePassword = System.getenv("KEYSTORE_PASS")
                keyAlias = System.getenv("KEY_ALIAS") ?: "homewalk"
                keyPassword = System.getenv("KEY_PASS") ?: storePassword
            }
        }
    }
    buildTypes {
        release {
            signingConfig = signingConfigs.findByName("privateRelease")
            isMinifyEnabled = false
        }
    }
    androidResources { noCompress += "gz" }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("androidx.webkit:webkit:1.12.1")
}

tasks.named("preBuild") {
    doFirst {
        for (page in listOf("index", "compare")) {
            val src = file("src/main/assets/site/$page.html.gz")
            require(src.isFile && src.length() > 10000) { "Missing or incomplete: $src" }
            GZIPInputStream(src.inputStream()).use { data ->
                require(data.bufferedReader().readLine().contains("<!doctype html>", true)) { "Bad HTML: $src" }
            }
        }
    }
}
