plugins {
  id("com.android.application")
  id("org.jetbrains.kotlin.android")
  id("org.jetbrains.kotlin.plugin.serialization")
  id("kotlin-kapt")
}

android {
  namespace = "com.tgdd.demo"
  compileSdk = 34

  defaultConfig {
    applicationId = "com.tgdd.demo"
    minSdk = 24
    targetSdk = 34
    versionCode = 1
    versionName = "0.3.0"

    // Physical phone (same Wi-Fi) -> laptop LAN IP.
    // Update this IP if your laptop LAN IP changes.
    buildConfigField("String", "API_BASE_URL", "\"http://192.168.1.9:35400/api/\"")
  }

  buildFeatures {
    compose = true
    buildConfig = true
  }

  composeOptions {
    kotlinCompilerExtensionVersion = "1.5.14"
  }

  packaging {
    resources {
      excludes += "/META-INF/{AL2.0,LGPL2.1}"
    }
  }

  compileOptions {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
  }
  kotlinOptions {
    jvmTarget = "17"
  }
}

kapt {
  arguments {
    // Keep Room schemas in VCS to make migrations auditable in later sprints.
    arg("room.schemaLocation", "$projectDir/schemas")
  }
}

dependencies {
  val composeUi = "1.6.8"
  val material3 = "1.2.1"
  val nav = "2.7.7"
  val lifecycle = "2.8.4"
  val activityCompose = "1.9.2"
  val room = "2.6.1"
  val work = "2.9.1"
  val datastore = "1.1.1"
  val ktor = "2.3.12"
  val coil = "2.6.0"
  val serialization = "1.6.3"

  implementation("androidx.core:core-ktx:1.13.1")
  implementation("androidx.activity:activity-compose:$activityCompose")

  implementation("androidx.lifecycle:lifecycle-runtime-ktx:$lifecycle")
  implementation("androidx.lifecycle:lifecycle-viewmodel-compose:$lifecycle")

  implementation("androidx.navigation:navigation-compose:$nav")

  implementation("androidx.compose.ui:ui:$composeUi")
  implementation("androidx.compose.ui:ui-tooling-preview:$composeUi")
  implementation("androidx.compose.material3:material3:$material3")
  implementation("androidx.compose.material:material-icons-extended:$composeUi")
  debugImplementation("androidx.compose.ui:ui-tooling:$composeUi")

  implementation("io.coil-kt:coil-compose:$coil")

  // Room (local cache + outbox)
  implementation("androidx.room:room-runtime:$room")
  implementation("androidx.room:room-ktx:$room")
  kapt("androidx.room:room-compiler:$room")

  // WorkManager (background sync)
  implementation("androidx.work:work-runtime-ktx:$work")

  // DataStore (auth tokens + cursor)
  implementation("androidx.datastore:datastore-preferences:$datastore")

  // HTTP + JSON
  implementation("io.ktor:ktor-client-okhttp:$ktor")
  implementation("io.ktor:ktor-client-content-negotiation:$ktor")
  implementation("io.ktor:ktor-serialization-kotlinx-json:$ktor")
  // Keep runtime compatible with Kotlin 1.9.x (Kotlin 2.0 can bump this later).
  implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:$serialization")
}



