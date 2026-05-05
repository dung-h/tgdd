package com.tgdd.demo.ui.screens

import androidx.compose.animation.Crossfade
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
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
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.tgdd.demo.data.repo.AuthRepository
import com.tgdd.demo.data.repo.OrderSummary
import com.tgdd.demo.data.repo.OrdersRepository
import com.tgdd.demo.ui.components.AppCard
import com.tgdd.demo.ui.components.AsyncImageFallback
import com.tgdd.demo.ui.components.EmptyState
import com.tgdd.demo.ui.components.ErrorState
import com.tgdd.demo.ui.components.OrderSkeletonList
import com.tgdd.demo.ui.components.PrimaryButton
import com.tgdd.demo.ui.components.SecondaryButton
import com.tgdd.demo.ui.formatVnd
import com.tgdd.demo.ui.state.UiState
import com.tgdd.demo.ui.theme.rememberAppLayoutMetrics
import kotlinx.coroutines.launch

@Composable
fun OrdersScreen(
  contentPadding: PaddingValues,
  orders: OrdersRepository,
  auth: AuthRepository,
  onLogin: () -> Unit,
  onOpenOrder: (String) -> Unit,
) {
  val layout = rememberAppLayoutMetrics()
  val scope = rememberCoroutineScope()
  var state by remember { mutableStateOf<UiState<List<OrderSummary>>>(UiState.Loading) }

  suspend fun load() {
    state = UiState.Loading
    try {
      val token = auth.getAccessToken()
      if (token == null) {
        state = UiState.Empty(
          title = "Login required",
          message = "Sign in to view your orders and shipping timeline.",
        )
        return
      }

      val rows = orders.listOrders()
      state = if (rows.isEmpty()) {
        UiState.Empty(
          title = "No orders yet",
          message = "Once you place an order, it will appear here.",
        )
      } else {
        UiState.Data(rows)
      }
    } catch (e: Exception) {
      state = UiState.Error(
        title = "Failed to load orders",
        message = e.message ?: "Please try again.",
      )
    }
  }

  LaunchedEffect(Unit) {
    load()
  }

  Column(
    modifier = Modifier
      .fillMaxSize()
      .padding(contentPadding)
      .padding(horizontal = layout.horizontalPadding, vertical = layout.verticalPadding),
    verticalArrangement = Arrangement.spacedBy(layout.sectionGap),
  ) {
    OrdersActions(
      onLogin = onLogin,
      onRefresh = { scope.launch { load() } },
      onLogout = {
        scope.launch {
          auth.logout()
          state = UiState.Empty(
            title = "Logged out",
            message = "Sign in again to load orders.",
          )
        }
      },
    )

    Crossfade(targetState = state, label = "orders_state") { ui ->
      when (ui) {
        UiState.Loading -> OrderSkeletonList(count = 3)
        is UiState.Empty -> EmptyState(
          title = ui.title,
          message = ui.message,
          action = {
            PrimaryButton(text = "Go to login", onClick = onLogin)
          },
        )

        is UiState.Error -> ErrorState(
          title = ui.title,
          message = ui.message,
          onRetry = { scope.launch { load() } },
        )

        is UiState.Data -> LazyColumn(
          modifier = Modifier.fillMaxSize(),
          verticalArrangement = Arrangement.spacedBy(layout.cardGap),
          contentPadding = PaddingValues(bottom = 96.dp),
        ) {
          items(ui.value, key = { it.id }) { row ->
            OrderCard(row = row, onOpenOrder = onOpenOrder)
          }
        }
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun OrdersActions(
  onLogin: () -> Unit,
  onRefresh: () -> Unit,
  onLogout: () -> Unit,
) {
  FlowRow(
    modifier = Modifier.fillMaxWidth(),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
    verticalArrangement = Arrangement.spacedBy(8.dp),
    maxItemsInEachRow = 2,
  ) {
    SecondaryButton(text = "Login", onClick = onLogin, modifier = Modifier.widthIn(min = 120.dp))
    SecondaryButton(text = "Refresh", onClick = onRefresh, modifier = Modifier.widthIn(min = 120.dp))
    SecondaryButton(text = "Logout", onClick = onLogout)
  }
}

@Composable
private fun OrderCard(
  row: OrderSummary,
  onOpenOrder: (String) -> Unit,
) {
  AppCard(onClick = { onOpenOrder(row.id) }) {
    androidx.compose.foundation.layout.Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.Top) {
      AsyncImageFallback(
        imageUrl = row.firstImageUrl,
        contentDescription = row.firstItemName ?: "Product",
        modifier = Modifier.weight(0.35f),
        aspectRatio = 1f,
      )

      Column(modifier = Modifier.weight(0.65f)) {
        Text(
          text = row.firstItemName ?: "Order ${row.id.take(8)}",
          style = MaterialTheme.typography.titleMedium,
          fontWeight = FontWeight.SemiBold,
          maxLines = 2,
          overflow = TextOverflow.Ellipsis,
        )
        Text(
          text = "Status: ${row.status}",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          modifier = Modifier.padding(top = 2.dp),
        )
        Text(
          text = "Payment: ${row.paymentStatus ?: "N/A"}",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          modifier = Modifier.padding(top = 2.dp),
        )
        Text(
          text = "Total: ${row.total?.let { formatVnd(it) } ?: "N/A"}",
          style = MaterialTheme.typography.labelLarge,
          modifier = Modifier.padding(top = 4.dp),
        )
        if (!row.createdAt.isNullOrBlank()) {
          Text(
            text = row.createdAt,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(top = 2.dp),
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
          )
        }

        PrimaryButton(
          text = "Open detail",
          onClick = { onOpenOrder(row.id) },
          modifier = Modifier.padding(top = 8.dp),
        )
      }
    }
  }
}
