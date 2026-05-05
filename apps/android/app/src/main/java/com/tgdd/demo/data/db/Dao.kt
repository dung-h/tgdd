package com.tgdd.demo.data.db

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import kotlinx.coroutines.flow.Flow

data class ProductRow(
  val id: String,
  val name: String,
  val slug: String,
  val brandName: String,
  val categoryName: String,
  val imageUrl: String?,
  val minPrice: Int?,
  val updatedAt: Long,
)

data class VariantRow(
  val id: String,
  val sku: String,
  val price: Int,
  val promoPrice: Int?,
  val stockQty: Int,
)

data class ProductDetail(
  val product: ProductEntity,
  val brand: BrandEntity,
  val category: CategoryEntity,
  val images: List<ProductImageEntity>,
  val variants: List<ProductVariantEntity>,
)

data class CartLine(
  val variantId: String,
  val qty: Int,
  val sku: String,
  val price: Int,
  val promoPrice: Int?,
  val currency: String,
  val stockQty: Int,
  val productId: String,
  val productName: String,
  val productSlug: String,
  val imageUrl: String?,
)

@Dao
interface AppDao {
  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun upsertCategories(rows: List<CategoryEntity>)

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun upsertBrands(rows: List<BrandEntity>)

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun upsertProducts(rows: List<ProductEntity>)

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun upsertVariants(rows: List<ProductVariantEntity>)

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun upsertImages(rows: List<ProductImageEntity>)

  @Query("SELECT * FROM sync_state WHERE scope = :scope LIMIT 1")
  suspend fun getSyncState(scope: String): SyncStateEntity?

  @Query("SELECT * FROM sync_state WHERE scope = :scope LIMIT 1")
  fun observeSyncState(scope: String): Flow<SyncStateEntity?>

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun upsertSyncState(row: SyncStateEntity)

  @Query(
    """
    SELECT
      p.id AS id,
      p.name AS name,
      p.slug AS slug,
      b.name AS brandName,
      c.name AS categoryName,
      (SELECT url FROM product_images WHERE productId = p.id AND deleted = 0 ORDER BY sortOrder ASC LIMIT 1) AS imageUrl,
      (SELECT MIN(COALESCE(promoPrice, price)) FROM product_variants WHERE productId = p.id AND deleted = 0) AS minPrice,
      p.updatedAt AS updatedAt
    FROM products p
    JOIN brands b ON b.id = p.brandId
    JOIN categories c ON c.id = p.categoryId
    WHERE p.deleted = 0 AND p.status = 'ACTIVE' AND b.deleted = 0 AND c.deleted = 0
    ORDER BY p.updatedAt DESC
    """
  )
  fun observeProducts(): Flow<List<ProductRow>>

  @Query(
    """
    SELECT
      p.id AS id,
      p.name AS name,
      p.slug AS slug,
      b.name AS brandName,
      c.name AS categoryName,
      (SELECT url FROM product_images WHERE productId = p.id AND deleted = 0 ORDER BY sortOrder ASC LIMIT 1) AS imageUrl,
      (SELECT MIN(COALESCE(promoPrice, price)) FROM product_variants WHERE productId = p.id AND deleted = 0) AS minPrice,
      p.updatedAt AS updatedAt
    FROM products p
    JOIN brands b ON b.id = p.brandId
    JOIN categories c ON c.id = p.categoryId
    WHERE p.deleted = 0 AND p.status = 'ACTIVE'
      AND b.deleted = 0 AND c.deleted = 0
      AND (p.name LIKE '%' || :q || '%' OR p.slug LIKE '%' || :q || '%')
    ORDER BY p.updatedAt DESC
    """
  )
  fun observeProductsSearch(q: String): Flow<List<ProductRow>>

  @Query("SELECT * FROM products WHERE slug = :slug LIMIT 1")
  suspend fun getProductBySlug(slug: String): ProductEntity?

  @Query("SELECT * FROM brands WHERE id = :id LIMIT 1")
  suspend fun getBrand(id: String): BrandEntity?

  @Query("SELECT * FROM categories WHERE id = :id LIMIT 1")
  suspend fun getCategory(id: String): CategoryEntity?

  @Query("SELECT * FROM product_images WHERE productId = :productId AND deleted = 0 ORDER BY sortOrder ASC")
  suspend fun listImages(productId: String): List<ProductImageEntity>

  @Query("SELECT * FROM product_variants WHERE productId = :productId AND deleted = 0 ORDER BY price ASC")
  suspend fun listVariants(productId: String): List<ProductVariantEntity>

  @Transaction
  suspend fun getProductDetail(slug: String): ProductDetail? {
    val product = getProductBySlug(slug) ?: return null
    val brand = getBrand(product.brandId) ?: return null
    val category = getCategory(product.categoryId) ?: return null
    val images = listImages(product.id)
    val variants = listVariants(product.id)
    return ProductDetail(product, brand, category, images, variants)
  }

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun upsertCartItem(row: CartItemEntity)

  @Query("SELECT * FROM cart_items WHERE variantId = :variantId LIMIT 1")
  suspend fun getCartItem(variantId: String): CartItemEntity?

  @Query("DELETE FROM cart_items WHERE variantId = :variantId")
  suspend fun removeCartItem(variantId: String)

  @Query("DELETE FROM cart_items")
  suspend fun clearCart()

  @Query("SELECT COUNT(*) FROM cart_items")
  fun observeCartCount(): Flow<Int>

  @Query(
    """
    SELECT
      ci.variantId AS variantId,
      ci.qty AS qty,
      v.sku AS sku,
      v.price AS price,
      v.promoPrice AS promoPrice,
      v.currency AS currency,
      v.stockQty AS stockQty,
      p.id AS productId,
      p.name AS productName,
      p.slug AS productSlug,
      (SELECT url FROM product_images WHERE productId = p.id AND deleted = 0 ORDER BY sortOrder ASC LIMIT 1) AS imageUrl
    FROM cart_items ci
    JOIN product_variants v ON v.id = ci.variantId
    JOIN products p ON p.id = v.productId
    WHERE v.deleted = 0 AND p.deleted = 0
    ORDER BY ci.updatedAt DESC
    """
  )
  fun observeCartLines(): Flow<List<CartLine>>

  @Insert(onConflict = OnConflictStrategy.REPLACE)
  suspend fun insertPendingOp(row: PendingOpEntity): Long

  @Query("SELECT * FROM pending_ops WHERE status = 'PENDING' ORDER BY createdAt ASC LIMIT :limit")
  suspend fun listPendingOps(limit: Int): List<PendingOpEntity>

  @Query("SELECT * FROM pending_ops ORDER BY createdAt DESC LIMIT :limit")
  fun observeRecentOps(limit: Int): Flow<List<PendingOpEntity>>

  @Query("SELECT COUNT(*) FROM pending_ops WHERE status = 'PENDING'")
  fun observePendingOpsCount(): Flow<Int>

  @Query("UPDATE pending_ops SET status = :status, updatedAt = :updatedAt, retryCount = :retryCount, lastError = :lastError WHERE id = :id")
  suspend fun updatePendingOp(
    id: Long,
    status: String,
    updatedAt: Long,
    retryCount: Int,
    lastError: String?,
  )

  @Query("DELETE FROM pending_ops WHERE status = 'DONE'")
  suspend fun deleteDoneOps(): Int
}
