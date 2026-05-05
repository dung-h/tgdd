package com.tgdd.demo.data.repo

import com.tgdd.demo.data.db.AppDatabase
import com.tgdd.demo.data.db.CartItemEntity
import com.tgdd.demo.data.db.CartLine
import kotlinx.coroutines.flow.Flow

class CartRepository(private val db: AppDatabase) {
  fun observeCartCount(): Flow<Int> = db.dao().observeCartCount()
  fun observeCartLines(): Flow<List<CartLine>> = db.dao().observeCartLines()

  suspend fun add(variantId: String, qty: Int) {
    val now = System.currentTimeMillis()
    val current = db.dao().getCartItem(variantId)?.qty ?: 0
    db.dao().upsertCartItem(
      CartItemEntity(
        variantId = variantId,
        qty = current + qty,
        updatedAt = now,
      ),
    )
  }

  suspend fun setQty(variantId: String, qty: Int) {
    val now = System.currentTimeMillis()
    if (qty <= 0) {
      db.dao().removeCartItem(variantId)
      return
    }
    db.dao().upsertCartItem(CartItemEntity(variantId = variantId, qty = qty, updatedAt = now))
  }

  suspend fun remove(variantId: String) {
    db.dao().removeCartItem(variantId)
  }

  suspend fun clear() {
    db.dao().clearCart()
  }
}
