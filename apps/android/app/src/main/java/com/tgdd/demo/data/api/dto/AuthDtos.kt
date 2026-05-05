package com.tgdd.demo.data.api.dto

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class LoginRequest(
  val email: String,
  val password: String,
)

@Serializable
data class RefreshRequest(
  val refreshToken: String,
)

@Serializable
data class UserDto(
  val id: String,
  val email: String,
  val role: String,
)

@Serializable
data class TokenResponse(
  val user: UserDto,
  val accessToken: String,
  val refreshToken: String,
)

