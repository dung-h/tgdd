package com.tgdd.demo.ui.state

sealed interface UiState<out T> {
  data object Loading : UiState<Nothing>
  data class Data<T>(val value: T) : UiState<T>
  data class Empty(val title: String, val message: String) : UiState<Nothing>
  data class Error(val title: String, val message: String) : UiState<Nothing>
}