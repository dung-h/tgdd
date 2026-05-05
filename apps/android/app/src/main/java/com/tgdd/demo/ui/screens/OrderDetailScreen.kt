package com.tgdd.demo.ui.screens

import androidx.compose.animation.Crossfade
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.tgdd.demo.data.repo.AuthRepository
import com.tgdd.demo.data.repo.OrderDetail
import com.tgdd.demo.data.repo.OrdersRepository
import com.tgdd.demo.ui.components.AppCard
import com.tgdd.demo.ui.components.EmptyState
import com.tgdd.demo.ui.components.ErrorState
import com.tgdd.demo.ui.components.LoadingState
import com.tgdd.demo.ui.components.PrimaryButton
import com.tgdd.demo.ui.components.SecondaryButton
import com.tgdd.demo.ui.formatVnd
import com.tgdd.demo.ui.state.UiState
import kotlinx.coroutines.launch

@Composable
fun OrderDetailScreen(
  contentPadding: PaddingValues,
  id: String,
  orders: OrdersRepository,
  auth: AuthRepository,
  onLogin: () -> Unit,
) {
  val scope = rememberCoroutineScope()
  var state by remember { mutableStateOf<UiState<OrderDetail>>(UiState.Loading) }

  suspend fun load() {
    if (id.isBlank()) {
      state = UiState.Error(title = "Invalid order", message = "Order id is missing")
      return
    }

    state = UiState.Loading
    try {
      val token = auth.getAccessToken()
      if (token == null) {
        state = UiState.Empty(
          title = "Login required",
          message = "Sign in to open order details.",
        )
        return
      }

      val row = orders.getOrder(id)
      state = if (row == null) {
        UiState.Empty(
          title = "Order not found",
          message = "It may have been removed or not synced yet.",
        )
      } else {
        UiState.Data(row)
      }
    } catch (e: Exception) {
      state = UiState.Error(
        title = "Failed to load order",
        message = e.message ?: "Please try again.",
      )
    }
  }

  LaunchedEffect(id) {
    load()
  }

  Column(
    modifier = Modifier
      .fillMaxSize()
      .padding(contentPadding)
      .padding(horizontal = 16.dp, vertical = 12.dp),
    verticalArrangement = Arrangement.spacedBy(12.dp),
  ) {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
      SecondaryButton(text = "Login", onClick = onLogin)
      SecondaryButton(text = "Refresh", onClick = { scope.launch { load() } })
    }

    Crossfade(targetState = state, label = "order_detail_state") { ui ->
      when (ui) {
        UiState.Loading -> LoadingState(title = "Loading order")
        is UiState.Empty -> EmptyState(
          title = ui.title,
          message = ui.message,
          action = { PrimaryButton(text = "Go to login", onClick = onLogin) },
        )

        is UiState.Error -> ErrorState(title = ui.title, message = ui.message, onRetry = { scope.launch { load() } })

        is UiState.Data -> OrderDetailContent(row = ui.value)
      }
    }
  }
}

@Composable
private fun OrderDetailContent(row: OrderDetail) {
  LazyColumn(verticalArrangement = Arrangement.spacedBy(12.dp), contentPadding = PaddingValues(bottom = 96.dp)) {
    item {
      AppCard {
        Text("Summary", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
        Text("Status: ${row.status}", modifier = Modifier.padding(top = 8.dp))
        Text("Payment: ${row.paymentStatus ?: "N/A"}", modifier = Modifier.padding(top = 2.dp))
        Text("Total: ${row.total?.let { formatVnd(it) } ?: "N/A"}", modifier = Modifier.padding(top = 2.dp))
        if (!row.createdAt.isNullOrBlank()) {
          Text(
            "Created: ${row.createdAt}",
            modifier = Modifier.padding(top = 2.dp),
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            style = MaterialTheme.typography.bodySmall,
          )
        }
        Text(
          "Order ID: ${row.id}",
          modifier = Modifier.padding(top = 2.dp),
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          style = MaterialTheme.typography.bodySmall,
        )
      }
    }

    item {
      AppCard {
        Text("Shipping timeline", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
        if (row.events.isEmpty()) {
          Text(
            "No shipment events yet.",
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(top = 8.dp),
          )
        }
      }
    }

    items(row.events) { ev ->
      AppCard {
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.Top) {
          Box(
            modifier = Modifier
              .size(10.dp)
              .background(MaterialTheme.colorScheme.primary, CircleShape)
              .padding(top = 4.dp),
          )
          Column {
            Text(ev.status ?: "UNKNOWN", fontWeight = FontWeight.SemiBold)
            Text(
              ev.createdAt ?: "",
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
          }
        }
      }
    }
  }
}