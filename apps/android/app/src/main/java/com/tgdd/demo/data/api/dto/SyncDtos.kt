package com.tgdd.demo.data.api.dto

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject

@Serializable
data class SyncPullResponse(
  val nextCursor: Long,
  val changes: CatalogChangesDto,
)

@Serializable
data class CatalogChangesDto(
  val categories: List<CategoryDto> = emptyList(),
  val brands: List<BrandDto> = emptyList(),
  val products: List<ProductDto> = emptyList(),
  val variants: List<ProductVariantDto> = emptyList(),
  val images: List<ProductImageDto> = emptyList(),
)

@Serializable
data class CategoryDto(
  val id: String,
  val name: String,
  val slug: String,
  val deleted: Boolean = false,
  val createdAt: String,
  val updatedAt: String,
)

@Serializable
data class BrandDto(
  val id: String,
  val name: String,
  val slug: String,
  val deleted: Boolean = false,
  val createdAt: String,
  val updatedAt: String,
)

@Serializable
data class ProductDto(
  val id: String,
  val name: String,
  val slug: String,
  val description: String = "",
  val status: String,
  val deleted: Boolean = false,
  val createdAt: String,
  val updatedAt: String,
  val categoryId: String,
  val brandId: String,
)

@Serializable
data class ProductVariantDto(
  val id: String,
  val sku: String,
  val attributes: JsonElement = JsonObject(emptyMap()),
  val price: Int,
  val promoPrice: Int? = null,
  val currency: String = "VND",
  val stockQty: Int,
  val deleted: Boolean = false,
  val createdAt: String,
  val updatedAt: String,
  val productId: String,
)

@Serializable
data class ProductImageDto(
  val id: String,
  val url: String,
  val sortOrder: Int = 0,
  val deleted: Boolean = false,
  val createdAt: String,
  val updatedAt: String,
  val productId: String,
)

@Serializable
data class SyncPushRequest(
  val ops: List<SyncOpDto>,
)

@Serializable
data class SyncOpDto(
  val clientOpId: String,
  val type: String,
  val payload: JsonElement,
)

@Serializable
data class SyncPushResponse(
  val results: List<SyncPushResultDto>,
)

@Serializable
data class SyncPushResultDto(
  val clientOpId: String,
  val ok: Boolean,
  val result: JsonElement? = null,
)
