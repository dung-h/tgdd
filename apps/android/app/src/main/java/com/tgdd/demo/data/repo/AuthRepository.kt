package com.tgdd.demo.data.repo

import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import com.tgdd.demo.data.api.ApiClient
import com.tgdd.demo.data.api.dto.LoginRequest
import com.tgdd.demo.data.api.dto.RefreshRequest
import com.tgdd.demo.data.api.dto.TokenResponse
import io.ktor.client.call.body
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.client.statement.bodyAsText
import io.ktor.http.isSuccess
import kotlinx.coroutines.flow.first
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject

class AuthRepository(
  private val store: DataStore<Preferences>,
  private val api: ApiClient,
) {
  private val keyAccess = stringPreferencesKey("access_token")
  private val keyRefresh = stringPreferencesKey("refresh_token")
  private val keyEmail = stringPreferencesKey("user_email")
  private val keyRole = stringPreferencesKey("user_role")

  private val parser = Json {
    ignoreUnknownKeys = true
    isLenient = true
  }

  suspend fun login(email: String, password: String): TokenResponse {
    val response = api.http.post("auth/login") {
      setBody(LoginRequest(email = email, password = password))
    }

    if (!response.status.isSuccess()) {
      throw IllegalStateException(extractApiError(response.status.value, response.bodyAsText()))
    }

    val res: TokenResponse = response.body()
    saveTokens(res)
    return res
  }

  suspend fun logout() {
    store.edit { prefs ->
      prefs.remove(keyAccess)
      prefs.remove(keyRefresh)
      prefs.remove(keyEmail)
      prefs.remove(keyRole)
    }
  }

  suspend fun getAccessToken(): String? {
    return store.data.first()[keyAccess]
  }

  suspend fun getRefreshToken(): String? {
    return store.data.first()[keyRefresh]
  }

  suspend fun refresh(): TokenResponse? {
    val refreshToken = getRefreshToken() ?: return null

    val response = api.http.post("auth/refresh") {
      setBody(RefreshRequest(refreshToken = refreshToken))
    }

    if (!response.status.isSuccess()) {
      // Keep old session state; caller can decide whether to force logout.
      throw IllegalStateException(extractApiError(response.status.value, response.bodyAsText()))
    }

    val res: TokenResponse = response.body()
    saveTokens(res)
    return res
  }

  private suspend fun saveTokens(res: TokenResponse) {
    store.edit { prefs ->
      prefs[keyAccess] = res.accessToken
      prefs[keyRefresh] = res.refreshToken
      prefs[keyEmail] = res.user.email
      prefs[keyRole] = res.user.role
    }
  }

  private fun extractApiError(status: Int, raw: String): String {
    if (raw.isBlank()) return "API $status"
    return try {
      val root = parser.parseToJsonElement(raw)
      val message = when (val m = root.jsonObject["message"]) {
        is JsonPrimitive -> m.content
        is JsonArray -> m.joinToString(", ") { (it as? JsonPrimitive)?.content ?: it.toString() }
        is JsonElement -> m.toString()
        null -> null
      }
      if (!message.isNullOrBlank()) "API $status: $message" else "API $status: ${raw.take(220)}"
    } catch (_: Exception) {
      "API $status: ${raw.take(220)}"
    }
  }
}