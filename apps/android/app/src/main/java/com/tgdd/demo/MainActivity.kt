package com.tgdd.demo

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Modifier
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Constraints
import androidx.work.OneTimeWorkRequestBuilder
import com.tgdd.demo.sync.SyncWorker
import com.tgdd.demo.ui.AppRoot
import com.tgdd.demo.ui.theme.TgddTheme
import java.util.concurrent.TimeUnit

class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)

    setContent {
      TgddTheme {
        Surface(
          modifier = Modifier.fillMaxSize(),
          color = MaterialTheme.colorScheme.background,
        ) {
          LaunchedEffect(Unit) {
            scheduleSync()
          }
          AppRoot()
        }
      }
    }
  }

  private fun scheduleSync() {
    val wm = WorkManager.getInstance(this)
    val constraints = Constraints.Builder()
      .setRequiredNetworkType(NetworkType.CONNECTED)
      .build()

    val oneShot = OneTimeWorkRequestBuilder<SyncWorker>()
      .setConstraints(constraints)
      .build()
    wm.enqueueUniqueWork("sync_now", ExistingWorkPolicy.KEEP, oneShot)

    val periodic = PeriodicWorkRequestBuilder<SyncWorker>(15, TimeUnit.MINUTES)
      .setConstraints(constraints)
      .build()
    wm.enqueueUniquePeriodicWork("sync_periodic", ExistingPeriodicWorkPolicy.KEEP, periodic)
  }
}