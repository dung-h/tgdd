package com.tgdd.demo.ui.screens

import androidx.compose.animation.Crossfade
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.tgdd.demo.data.db.CartLine
import com.tgdd.demo.data.repo.CartRepository
import com.tgdd.demo.ui.components.AppCard
import com.tgdd.demo.ui.components.AsyncImageFallback
import com.tgdd.demo.ui.components.DangerTextButton
import com.tgdd.demo.ui.components.EmptyState
import com.tgdd.demo.ui.components.PrimaryButton
import com.tgdd.demo.ui.components.SecondaryButton
import com.tgdd.demo.ui.formatVnd
import kotlinx.coroutines.launch

@Composable
fun CartScreen(
  contentPadding: PaddingValues,
  cart: CartRepository,
  onCheckout: () -> Unit,
  onOpenProduct: (slug: String) -> Unit,
  onBrowseProducts: () -> Unit,
) {
  val scope = rememberCoroutineScope()
  val lines by cart.observeCartLines().collectAsState(initial = emptyList())
  val total = lines.sumOf { (it.promoPrice ?: it.price) * it.qty }

  Scaffold(
    modifier = Modifier
      .fillMaxSize()
      .padding(contentPadding),
    bottomBar = {
      if (lines.isNotEmpty()) {
        Surface(shadowElevation = 6.dp, tonalElevation = 2.dp) {
          Column(modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)) {
            Row(
              modifier = Modifier.fillMaxWidth(),
              horizontalArrangement = Arrangement.SpaceBetween,
              verticalAlignment = Alignment.CenterVertically,
            ) {
              Text("Total", style = MaterialTheme.typography.titleMedium)
              Text(formatVnd(total), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            }
            Row(
              modifier = Modifier
                .fillMaxWidth()
                .padding(top = 10.dp),
              horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
              SecondaryButton(
                text = "Clear",
                onClick = { scope.launch { cart.clear() } },
                modifier = Modifier.weight(1f),
              )
              PrimaryButton(
                text = "Checkout",
                onClick = onCheckout,
                modifier = Modifier.weight(1f),
              )
            }
          }
        }
      }
    },
  ) { innerPadding ->
    Crossfade(targetState = lines.isEmpty(), label = "cart_state") { empty ->
      if (empty) {
        Column(
          modifier = Modifier
            .fillMaxSize()
            .padding(innerPadding)
            .padding(horizontal = 16.dp, vertical = 12.dp),
        ) {
          EmptyState(
            title = "Your cart is empty",
            message = "Add products from the catalog to start checkout.",
            action = { PrimaryButton(text = "Browse products", onClick = onBrowseProducts) },
          )
        }
      } else {
        LazyColumn(
          modifier = Modifier
            .fillMaxSize()
            .padding(innerPadding)
            .padding(horizontal = 16.dp, vertical = 12.dp),
          verticalArrangement = Arrangement.spacedBy(12.dp),
          contentPadding = PaddingValues(bottom = 96.dp),
        ) {
          items(lines, key = { it.variantId }) { line ->
            CartLineCard(
              line = line,
              onOpenProduct = onOpenProduct,
              onDecrease = { scope.launch { cart.setQty(line.variantId, (line.qty - 1).coerceAtLeast(0)) } },
              onIncrease = { scope.launch { cart.setQty(line.variantId, line.qty + 1) } },
              onRemove = { scope.launch { cart.remove(line.variantId) } },
            )
          }
        }
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun CartLineCard(
  line: CartLine,
  onOpenProduct: (slug: String) -> Unit,
  onDecrease: () -> Unit,
  onIncrease: () -> Unit,
  onRemove: () -> Unit,
) {
  val unitPrice = line.promoPrice ?: line.price
  val lineTotal = unitPrice * line.qty

  AppCard(onClick = { onOpenProduct(line.productSlug) }) {
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = Alignment.Top) {
      AsyncImageFallback(
        imageUrl = line.imageUrl,
        contentDescription = line.productName,
        modifier = Modifier.weight(0.36f),
        aspectRatio = 1f,
      )

      Column(modifier = Modifier.weight(0.64f)) {
        Text(
          text = line.productName,
          style = MaterialTheme.typography.titleMedium,
          fontWeight = FontWeight.SemiBold,
          maxLines = 2,
          overflow = TextOverflow.Ellipsis,
        )
        Text(
          text = "SKU: ${line.sku}",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
          modifier = Modifier.padding(top = 2.dp),
        )
        Text(
          text = "Unit: ${formatVnd(unitPrice)}",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          modifier = Modifier.padding(top = 2.dp),
        )
        Text(
          text = "Subtotal: ${formatVnd(lineTotal)}",
          style = MaterialTheme.typography.labelLarge,
          modifier = Modifier.padding(top = 6.dp),
        )

        FlowRow(
          modifier = Modifier
            .fillMaxWidth()
            .padding(top = 8.dp),
          horizontalArrangement = Arrangement.spacedBy(8.dp),
          verticalArrangement = Arrangement.spacedBy(8.dp),
          maxItemsInEachRow = 3,
        ) {
          SecondaryButton(text = "-", onClick = onDecrease, modifier = Modifier.widthIn(min = 52.dp))
          Text("${line.qty}", style = MaterialTheme.typography.titleSmall)
          SecondaryButton(text = "+", onClick = onIncrease, modifier = Modifier.widthIn(min = 52.dp))
          DangerTextButton(text = "Remove", onClick = onRemove)
        }
      }
    }
  }
}

