package com.tgdd.demo.data

import android.content.Context
import androidx.datastore.preferences.preferencesDataStore
import com.tgdd.demo.data.api.ApiClient
import com.tgdd.demo.data.db.AppDatabase
import com.tgdd.demo.data.repo.AuthRepository
import com.tgdd.demo.data.repo.CartRepository
import com.tgdd.demo.data.repo.CatalogRepository
import com.tgdd.demo.data.repo.OrdersRepository
import com.tgdd.demo.data.repo.SyncRepository

private val Context.dataStore by preferencesDataStore(name = "tgdd_demo_store")

class AppContainer(private val appContext: Context) {
  val db: AppDatabase = AppDatabase.create(appContext)
  val api: ApiClient = ApiClient.create(appContext)

  val authRepository: AuthRepository = AuthRepository(appContext.dataStore, api)
  val catalogRepository: CatalogRepository = CatalogRepository(db)
  val cartRepository: CartRepository = CartRepository(db)
  val ordersRepository: OrdersRepository = OrdersRepository(api, authRepository)
  val syncRepository: SyncRepository = SyncRepository(
    db = db,
    api = api,
    auth = authRepository,
  )
}
