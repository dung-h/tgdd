package com.tgdd.demo.data.repo

import androidx.room.withTransaction
import com.tgdd.demo.data.api.ApiClient
import com.tgdd.demo.data.api.dto.SyncOpDto
import com.tgdd.demo.data.api.dto.SyncPullResponse
import com.tgdd.demo.data.api.dto.SyncPushRequest
import com.tgdd.demo.data.api.dto.SyncPushResponse
import com.tgdd.demo.data.db.AppDatabase
import com.tgdd.demo.data.db.BrandEntity
import com.tgdd.demo.data.db.CategoryEntity
import com.tgdd.demo.data.db.PendingOpEntity
import com.tgdd.demo.data.db.ProductEntity
import com.tgdd.demo.data.db.ProductImageEntity
import com.tgdd.demo.data.db.ProductVariantEntity
import com.tgdd.demo.data.db.SyncStateEntity
import io.ktor.client.call.body
import io.ktor.client.plugins.ClientRequestException
import io.ktor.client.request.bearerAuth
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import java.time.Instant
import java.util.UUID

class SyncRepository(
  private val db: AppDatabase,
  private val api: ApiClient,
  private val auth: AuthRepository,
) {
  private val json = Json {
    ignoreUnknownKeys = true
    isLenient = true
  }

  suspend fun syncCatalog(): Long {
    val dao = db.dao()
    val state = dao.getSyncState("catalog")
    val cursor = state?.cursorMs ?: 0L

    val res: SyncPullResponse = api.http.get("sync/pull") {
      parameter("scope", "catalog")
      parameter("cursor", cursor)
    }.body()

    db.withTransaction {
      dao.upsertCategories(res.changes.categories.map {
        CategoryEntity(
          id = it.id,
          name = it.name,
          slug = it.slug,
          deleted = it.deleted,
          createdAt = parseIsoMs(it.createdAt),
          updatedAt = parseIsoMs(it.updatedAt),
        )
      })
      dao.upsertBrands(res.changes.brands.map {
        BrandEntity(
          id = it.id,
          name = it.name,
          slug = it.slug,
          deleted = it.deleted,
          createdAt = parseIsoMs(it.createdAt),
          updatedAt = parseIsoMs(it.updatedAt),
        )
      })
      dao.upsertProducts(res.changes.products.map {
        ProductEntity(
          id = it.id,
          name = it.name,
          slug = it.slug,
          description = it.description,
          status = it.status,
          deleted = it.deleted,
          createdAt = parseIsoMs(it.createdAt),
          updatedAt = parseIsoMs(it.updatedAt),
          categoryId = it.categoryId,
          brandId = it.brandId,
        )
      })
      dao.upsertVariants(res.changes.variants.map {
        ProductVariantEntity(
          id = it.id,
          sku = it.sku,
          attributesJson = json.encodeToString(JsonElement.serializer(), it.attributes),
          price = it.price,
          promoPrice = it.promoPrice,
          currency = it.currency,
          stockQty = it.stockQty,
          deleted = it.deleted,
          createdAt = parseIsoMs(it.createdAt),
          updatedAt = parseIsoMs(it.updatedAt),
          productId = it.productId,
        )
      })
      dao.upsertImages(res.changes.images.map {
        ProductImageEntity(
          id = it.id,
          url = it.url,
          sortOrder = it.sortOrder,
          deleted = it.deleted,
          createdAt = parseIsoMs(it.createdAt),
          updatedAt = parseIsoMs(it.updatedAt),
          productId = it.productId,
        )
      })

      dao.upsertSyncState(
        SyncStateEntity(
          scope = "catalog",
          cursorMs = res.nextCursor,
          lastSuccessAt = System.currentTimeMillis(),
        ),
      )
    }

    return res.nextCursor
  }

  suspend fun enqueueOrderCreate(
    items: List<Pair<String, Int>>,
    shipping: Map<String, String>,
  ): String {
    val now = System.currentTimeMillis()
    val clientOpId = "android:${UUID.randomUUID()}"

    val payload: JsonElement = JsonObject(
      mapOf(
        "items" to JsonArray(
          items.map { (variantId, qty) ->
            JsonObject(
              mapOf(
                "variantId" to JsonPrimitive(variantId),
                "qty" to JsonPrimitive(qty),
              ),
            )
          },
        ),
        "shippingAddress" to JsonObject(
          shipping.mapValues { JsonPrimitive(it.value) },
        ),
      ),
    )

    db.dao().insertPendingOp(
      PendingOpEntity(
        clientOpId = clientOpId,
        type = "order.create",
        payloadJson = json.encodeToString(JsonElement.serializer(), payload),
        status = "PENDING",
        createdAt = now,
        updatedAt = now,
        retryCount = 0,
        lastError = null,
      ),
    )

    return clientOpId
  }

  suspend fun processOutbox(limit: Int = 20): Int {
    val dao = db.dao()
    val pending = dao.listPendingOps(limit)
    if (pending.isEmpty()) return 0

    val access = auth.getAccessToken()
      ?: return 0 // Not logged in; keep ops pending.

    suspend fun markBatchError(message: String) {
      val now = System.currentTimeMillis()
      for (row in pending) {
        dao.updatePendingOp(
          id = row.id,
          status = "PENDING",
          updatedAt = now,
          retryCount = row.retryCount + 1,
          lastError = message,
        )
      }
    }

    fun buildOpsRows(rows: List<PendingOpEntity>): SyncPushRequest {
      val ops = rows.map { row ->
        val payload = json.decodeFromString(JsonElement.serializer(), row.payloadJson)
        SyncOpDto(
          clientOpId = row.clientOpId,
          type = row.type,
          payload = payload,
        )
      }
      return SyncPushRequest(ops = ops)
    }

    val request = buildOpsRows(pending)

    val response: SyncPushResponse = try {
      api.http.post("sync/push") {
        bearerAuth(access)
        setBody(request)
      }.body()
    } catch (e: ClientRequestException) {
      if (e.response.status.value == 401) {
        // Best-effort refresh then retry once.
        val refreshed = auth.refresh()
        val nextAccess = refreshed?.accessToken ?: return 0
        try {
          api.http.post("sync/push") {
            bearerAuth(nextAccess)
            setBody(request)
          }.body()
        } catch (e2: Exception) {
          markBatchError(e2.message ?: "Push failed after refresh")
          throw e2
        }
      } else {
        markBatchError("HTTP ${e.response.status.value} push failed")
        throw e
      }
    } catch (e: Exception) {
      markBatchError(e.message ?: "Push failed")
      throw e
    }

    val byClientOpId = response.results.associateBy { it.clientOpId }
    var done = 0
    val now = System.currentTimeMillis()
    for (row in pending) {
      val r = byClientOpId[row.clientOpId]
      if (r?.ok == true) {
        dao.updatePendingOp(
          id = row.id,
          status = "DONE",
          updatedAt = now,
          retryCount = row.retryCount,
          lastError = null,
        )
        done++
      } else {
        dao.updatePendingOp(
          id = row.id,
          status = "PENDING",
          updatedAt = now,
          retryCount = row.retryCount + 1,
          lastError = "Push failed (no result)",
        )
      }
    }

    return done
  }

  private fun parseIsoMs(s: String): Long {
    return Instant.parse(s).toEpochMilli()
  }
}
