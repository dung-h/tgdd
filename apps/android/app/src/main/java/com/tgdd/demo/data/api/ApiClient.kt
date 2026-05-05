package com.tgdd.demo.data.api

import android.content.Context
import com.tgdd.demo.BuildConfig
import io.ktor.client.HttpClient
import io.ktor.client.engine.okhttp.OkHttp
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.plugins.defaultRequest
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.contentType
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.json.Json

class ApiClient private constructor(val http: HttpClient) {
  companion object {
    fun create(@Suppress("UNUSED_PARAMETER") context: Context): ApiClient {
      val json = Json {
        ignoreUnknownKeys = true
        isLenient = true
      }

      val http = HttpClient(OkHttp) {
        install(ContentNegotiation) {
          json(json)
        }
        defaultRequest {
          url(BuildConfig.API_BASE_URL)
          contentType(ContentType.Application.Json)
          headers.append(HttpHeaders.Accept, ContentType.Application.Json.toString())
        }
      }

      return ApiClient(http)
    }
  }
}
