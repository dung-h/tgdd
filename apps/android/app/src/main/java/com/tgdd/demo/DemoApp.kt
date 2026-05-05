package com.tgdd.demo

import android.app.Application
import com.tgdd.demo.data.AppContainer

class DemoApp : Application() {
  // Simple manual DI to keep Sprint 3 lightweight (no Hilt yet).
  lateinit var container: AppContainer
    private set

  override fun onCreate() {
    super.onCreate()
    container = AppContainer(this)
  }
}

