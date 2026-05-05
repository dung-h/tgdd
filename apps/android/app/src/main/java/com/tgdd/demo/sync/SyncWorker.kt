package com.tgdd.demo.sync

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.tgdd.demo.DemoApp

class SyncWorker(
  appContext: Context,
  params: WorkerParameters,
) : CoroutineWorker(appContext, params) {
  override suspend fun doWork(): Result {
    val app = applicationContext as DemoApp
    val repo = app.container.syncRepository

    return try {
      repo.syncCatalog()
      repo.processOutbox()
      Result.success()
    } catch (e: Exception) {
      // Network/transient failures should retry; persistent errors will still be visible in logs.
      Result.retry()
    }
  }
}

