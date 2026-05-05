package com.tgdd.demo.data.repo

import com.tgdd.demo.data.db.AppDatabase
import com.tgdd.demo.data.db.ProductRow
import kotlinx.coroutines.flow.Flow

class CatalogRepository(private val db: AppDatabase) {
  fun observeProducts(): Flow<List<ProductRow>> = db.dao().observeProducts()
  fun observeProductsSearch(q: String): Flow<List<ProductRow>> = db.dao().observeProductsSearch(q)
}

