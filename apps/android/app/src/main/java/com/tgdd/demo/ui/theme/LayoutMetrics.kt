package com.tgdd.demo.ui.theme

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

@Immutable
data class AppLayoutMetrics(
  val horizontalPadding: Dp,
  val verticalPadding: Dp,
  val sectionGap: Dp,
  val cardGap: Dp,
  val compact: Boolean,
)

@Composable
fun rememberAppLayoutMetrics(): AppLayoutMetrics {
  val width = LocalConfiguration.current.screenWidthDp
  return when {
    width <= 360 -> AppLayoutMetrics(
      horizontalPadding = 12.dp,
      verticalPadding = 10.dp,
      sectionGap = 10.dp,
      cardGap = 10.dp,
      compact = true,
    )

    width <= 390 -> AppLayoutMetrics(
      horizontalPadding = 14.dp,
      verticalPadding = 11.dp,
      sectionGap = 11.dp,
      cardGap = 11.dp,
      compact = true,
    )

    width <= 412 -> AppLayoutMetrics(
      horizontalPadding = 16.dp,
      verticalPadding = 12.dp,
      sectionGap = 12.dp,
      cardGap = 12.dp,
      compact = false,
    )

    else -> AppLayoutMetrics(
      horizontalPadding = 18.dp,
      verticalPadding = 14.dp,
      sectionGap = 14.dp,
      cardGap = 14.dp,
      compact = false,
    )
  }
}
