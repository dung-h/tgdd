package com.tgdd.demo.ui.components

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.unit.dp

@Composable
private fun shimmerBrush(): Brush {
  val transition = rememberInfiniteTransition(label = "skeleton")
  val offset = transition.animateFloat(
    initialValue = 0f,
    targetValue = 1000f,
    animationSpec = infiniteRepeatable(
      animation = tween(durationMillis = 1200),
      repeatMode = RepeatMode.Restart,
    ),
    label = "offset",
  )

  return Brush.linearGradient(
    colors = listOf(
      MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
      MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.18f),
      MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f),
    ),
    start = androidx.compose.ui.geometry.Offset(offset.value - 300f, 0f),
    end = androidx.compose.ui.geometry.Offset(offset.value, 300f),
  )
}

@Composable
fun ProductSkeletonList(count: Int = 4) {
  Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
    repeat(count) {
      ProductSkeletonCard()
    }
  }
}

@Composable
fun ProductSkeletonCard() {
  val brush = shimmerBrush()
  AppCard {
    Box(
      modifier = Modifier
        .fillMaxWidth()
        .height(180.dp)
        .clip(RoundedCornerShape(14.dp))
        .background(brush),
    )
    Box(
      modifier = Modifier
        .padding(top = 10.dp)
        .fillMaxWidth(0.82f)
        .height(18.dp)
        .clip(RoundedCornerShape(10.dp))
        .background(brush),
    )
    Box(
      modifier = Modifier
        .padding(top = 8.dp)
        .fillMaxWidth(0.5f)
        .height(14.dp)
        .clip(RoundedCornerShape(10.dp))
        .background(brush),
    )
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .padding(top = 12.dp),
      horizontalArrangement = Arrangement.SpaceBetween,
    ) {
      Box(
        modifier = Modifier
          .fillMaxWidth(0.3f)
          .height(30.dp)
          .clip(RoundedCornerShape(999.dp))
          .background(brush),
      )
      Box(
        modifier = Modifier
          .fillMaxWidth(0.38f)
          .height(38.dp)
          .clip(RoundedCornerShape(999.dp))
          .background(brush),
      )
    }
  }
}

@Composable
fun OrderSkeletonList(count: Int = 3) {
  Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
    repeat(count) {
      val brush = shimmerBrush()
      AppCard {
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
          Box(
            modifier = Modifier
              .weight(0.32f)
              .height(96.dp)
              .clip(RoundedCornerShape(12.dp))
              .background(brush),
          )
          Column(modifier = Modifier.weight(0.68f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Box(
              modifier = Modifier
                .fillMaxWidth(0.8f)
                .height(16.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(brush),
            )
            Box(
              modifier = Modifier
                .fillMaxWidth(0.6f)
                .height(14.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(brush),
            )
            Box(
              modifier = Modifier
                .fillMaxWidth(0.45f)
                .height(14.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(brush),
            )
          }
        }
      }
    }
  }
}
