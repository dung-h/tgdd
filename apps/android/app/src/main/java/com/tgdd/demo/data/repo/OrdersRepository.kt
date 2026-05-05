package com.tgdd.demo.data.repo

import com.tgdd.demo.data.api.ApiClient
import io.ktor.client.call.body
import io.ktor.client.request.bearerAuth
import io.ktor.client.request.get
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.intOrNull

data class OrderSummary(
  val id: String,
  val status: String,
  val paymentStatus: String?,
  val total: Int?,
  val createdAt: String?,
  val firstItemName: String?,
  val firstImageUrl: String?,
)

data class ShipmentEvent(
  val status: String?,
  val createdAt: String?,
)

data class OrderDetail(
  val id: String,
  val status: String,
  val paymentStatus: String?,
  val total: Int?,
  val createdAt: String?,
  val events: List<ShipmentEvent>,
)

class OrdersRepository(
  private val api: ApiClient,
  private val auth: AuthRepository,
) {
  suspend fun listOrders(): List<OrderSummary> {
    val token = auth.getAccessToken() ?: return emptyList()
    val el: JsonElement = api.http.get("orders") {
      bearerAuth(token)
    }.body()
    val arr = el as? JsonArray ?: return emptyList()
    return arr.mapNotNull { row -> parseSummary(row) }
  }

  suspend fun getOrder(id: String): OrderDetail? {
    val token = auth.getAccessToken() ?: return null
    val el: JsonElement = api.http.get("orders/$id") {
      bearerAuth(token)
    }.body()
    return parseDetail(el)
  }

  private fun parseSummary(el: JsonElement): OrderSummary? {
    val o = el as? JsonObject ?: return null
    val id = o.str("id") ?: return null
    val status = o.str("status") ?: "UNKNOWN"
    val paymentStatus = o.str("paymentStatus")
    val createdAt = o.str("createdAt")
    val total = o.obj("totals")?.int("total")

    val firstItem = o.arr("items")?.firstOrNull() as? JsonObject
    val product = firstItem
      ?.obj("variant")
      ?.obj("product")
    val firstItemName = product?.str("name")
    val firstImageUrl = (product?.arr("images")?.firstOrNull() as? JsonObject)?.str("url")

    return OrderSummary(
      id = id,
      status = status,
      paymentStatus = paymentStatus,
      total = total,
      createdAt = createdAt,
      firstItemName = firstItemName,
      firstImageUrl = firstImageUrl,
    )
  }

  private fun parseDetail(el: JsonElement): OrderDetail? {
    val o = el as? JsonObject ?: return null
    val id = o.str("id") ?: return null
    val status = o.str("status") ?: "UNKNOWN"
    val paymentStatus = o.str("paymentStatus")
    val createdAt = o.str("createdAt")
    val total = o.obj("totals")?.int("total")

    val events = o.obj("shipment")
      ?.arr("events")
      ?.mapNotNull { ev ->
        val e = ev as? JsonObject ?: return@mapNotNull null
        ShipmentEvent(
          status = e.str("status"),
          createdAt = e.str("createdAt"),
        )
      }
      ?: emptyList()

    return OrderDetail(
      id = id,
      status = status,
      paymentStatus = paymentStatus,
      total = total,
      createdAt = createdAt,
      events = events,
    )
  }
}

private fun JsonObject.str(key: String): String? {
  val p = this[key] as? JsonPrimitive ?: return null
  return p.content
}

private fun JsonObject.int(key: String): Int? {
  val p = this[key] as? JsonPrimitive ?: return null
  return p.intOrNull
}

private fun JsonObject.obj(key: String): JsonObject? = this[key] as? JsonObject
private fun JsonObject.arr(key: String): JsonArray? = this[key] as? JsonArray
