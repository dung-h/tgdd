package com.tgdd.demo.data.db

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "categories")
data class CategoryEntity(
  @PrimaryKey val id: String,
  val name: String,
  val slug: String,
  val deleted: Boolean,
  val createdAt: Long,
  val updatedAt: Long,
)

@Entity(tableName = "brands")
data class BrandEntity(
  @PrimaryKey val id: String,
  val name: String,
  val slug: String,
  val deleted: Boolean,
  val createdAt: Long,
  val updatedAt: Long,
)

@Entity(tableName = "products")
data class ProductEntity(
  @PrimaryKey val id: String,
  val name: String,
  val slug: String,
  val description: String,
  val status: String,
  val deleted: Boolean,
  val createdAt: Long,
  val updatedAt: Long,
  val categoryId: String,
  val brandId: String,
)

@Entity(tableName = "product_variants")
data class ProductVariantEntity(
  @PrimaryKey val id: String,
  val sku: String,
  val attributesJson: String,
  val price: Int,
  val promoPrice: Int?,
  val currency: String,
  val stockQty: Int,
  val deleted: Boolean,
  val createdAt: Long,
  val updatedAt: Long,
  val productId: String,
)

@Entity(tableName = "product_images")
data class ProductImageEntity(
  @PrimaryKey val id: String,
  val url: String,
  val sortOrder: Int,
  val deleted: Boolean,
  val createdAt: Long,
  val updatedAt: Long,
  val productId: String,
)

@Entity(tableName = "cart_items")
data class CartItemEntity(
  @PrimaryKey val variantId: String,
  val qty: Int,
  val updatedAt: Long,
)

@Entity(tableName = "pending_ops")
data class PendingOpEntity(
  @PrimaryKey(autoGenerate = true) val id: Long = 0,
  val clientOpId: String,
  val type: String,
  val payloadJson: String,
  val status: String, // PENDING | DONE | FAILED
  val createdAt: Long,
  val updatedAt: Long,
  val retryCount: Int,
  val lastError: String?,
)

@Entity(tableName = "sync_state")
data class SyncStateEntity(
  @PrimaryKey val scope: String,
  val cursorMs: Long,
  val lastSuccessAt: Long?,
)

