package com.tgdd.demo.ui.screens

import androidx.compose.animation.Crossfade
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items as gridItems
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.tgdd.demo.data.db.ProductRow
import com.tgdd.demo.data.repo.CatalogRepository
import com.tgdd.demo.ui.components.AppCard
import com.tgdd.demo.ui.components.AsyncImageFallback
import com.tgdd.demo.ui.components.EmptyState
import com.tgdd.demo.ui.components.PriceTag
import com.tgdd.demo.ui.components.PrimaryButton
import com.tgdd.demo.ui.components.ProductSkeletonList
import com.tgdd.demo.ui.components.SecondaryButton
import com.tgdd.demo.ui.formatVnd
import com.tgdd.demo.ui.state.UiState
import com.tgdd.demo.ui.theme.rememberAppLayoutMetrics
import kotlinx.coroutines.delay

private sealed interface QuickFilter {
  data object None : QuickFilter
  data class Brand(val name: String) : QuickFilter
  data class Category(val name: String) : QuickFilter
}

@Composable
fun ProductsScreen(
  contentPadding: PaddingValues,
  catalog: CatalogRepository,
  onOpenProduct: (slug: String) -> Unit,
  onLogin: () -> Unit,
) {
  val layout = rememberAppLayoutMetrics()
  var query by remember { mutableStateOf("") }
  var quickFilter by remember { mutableStateOf<QuickFilter>(QuickFilter.None) }
  var ready by remember { mutableStateOf(false) }

  val allProducts by (if (query.isBlank()) catalog.observeProducts() else catalog.observeProductsSearch(query))
    .collectAsState(initial = emptyList())

  LaunchedEffect(allProducts) {
    if (!ready) {
      delay(180)
      ready = true
    }
  }

  val brands = remember(allProducts) { allProducts.map { it.brandName }.distinct().take(6) }
  val categories = remember(allProducts) { allProducts.map { it.categoryName }.distinct().take(6) }

  val filtered = remember(allProducts, quickFilter) {
    when (val filter = quickFilter) {
      QuickFilter.None -> allProducts
      is QuickFilter.Brand -> allProducts.filter { it.brandName == filter.name }
      is QuickFilter.Category -> allProducts.filter { it.categoryName == filter.name }
    }
  }

  val uiState: UiState<List<ProductRow>> = when {
    !ready -> UiState.Loading
    filtered.isEmpty() -> {
      if (query.isNotBlank()) {
        UiState.Empty(
          title = "No matching products",
          message = "Try another keyword or clear filters.",
        )
      } else {
        UiState.Empty(
          title = "Catalog is empty",
          message = "Open Sync tab and pull catalog data first.",
        )
      }
    }

    else -> UiState.Data(filtered)
  }

  Column(
    modifier = Modifier
      .fillMaxSize()
      .padding(contentPadding)
      .padding(horizontal = layout.horizontalPadding, vertical = layout.verticalPadding),
    verticalArrangement = Arrangement.spacedBy(layout.sectionGap),
  ) {
    BrandBanner(productCount = filtered.size)

    AppCard {
      BoxWithConstraints(modifier = Modifier.fillMaxWidth()) {
        val compact = layout.compact || maxWidth < 420.dp
        if (compact) {
          Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(
              modifier = Modifier.fillMaxWidth(),
              value = query,
              onValueChange = { query = it },
              label = { Text("Search products") },
              singleLine = true,
            )
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
              SecondaryButton(text = "Sign in", onClick = onLogin)
            }
          }
        } else {
          Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalAlignment = Alignment.CenterVertically,
          ) {
            OutlinedTextField(
              modifier = Modifier.weight(1f),
              value = query,
              onValueChange = { query = it },
              label = { Text("Search products") },
              singleLine = true,
            )
            SecondaryButton(text = "Sign in", onClick = onLogin)
          }
        }
      }

      if (brands.isNotEmpty() || categories.isNotEmpty()) {
        LazyRow(
          modifier = Modifier
            .fillMaxWidth()
            .padding(top = 12.dp),
          horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
          item {
            FilterChip(
              selected = quickFilter is QuickFilter.None,
              onClick = { quickFilter = QuickFilter.None },
              label = { Text("All", maxLines = 1, overflow = TextOverflow.Ellipsis) },
            )
          }
          items(brands) { brand ->
            FilterChip(
              selected = quickFilter == QuickFilter.Brand(brand),
              onClick = { quickFilter = QuickFilter.Brand(brand) },
              label = { Text(brand, maxLines = 1, overflow = TextOverflow.Ellipsis) },
            )
          }
          items(categories) { category ->
            FilterChip(
              selected = quickFilter == QuickFilter.Category(category),
              onClick = { quickFilter = QuickFilter.Category(category) },
              label = { Text(category, maxLines = 1, overflow = TextOverflow.Ellipsis) },
            )
          }
        }
      }
    }

    Crossfade(targetState = uiState, label = "products_state") { state ->
      when (state) {
        UiState.Loading -> ProductSkeletonList(count = 3)
        is UiState.Empty -> {
          EmptyState(
            title = state.title,
            message = state.message,
            action = {
              if (query.isNotBlank() || quickFilter !is QuickFilter.None) {
                SecondaryButton(
                  text = "Clear filters",
                  onClick = {
                    query = ""
                    quickFilter = QuickFilter.None
                  },
                )
              }
            },
          )
        }

        is UiState.Error -> {
          com.tgdd.demo.ui.components.ErrorState(title = state.title, message = state.message)
        }

        is UiState.Data -> {
          BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
            val columns = if (maxWidth >= 720.dp) 2 else 1
            LazyVerticalGrid(
              columns = GridCells.Fixed(columns),
              modifier = Modifier.fillMaxSize(),
              horizontalArrangement = Arrangement.spacedBy(layout.cardGap),
              verticalArrangement = Arrangement.spacedBy(layout.cardGap),
              contentPadding = PaddingValues(bottom = 96.dp),
            ) {
              gridItems(state.value, key = { it.id }) { p ->
                ProductCard(
                  row = p,
                  onOpenProduct = onOpenProduct,
                )
              }
            }
          }
        }
      }
    }
  }
}

@Composable
private fun BrandBanner(productCount: Int) {
  Box(
    modifier = Modifier
      .fillMaxWidth()
      .clip(RoundedCornerShape(22.dp))
      .background(
        brush = Brush.linearGradient(
          listOf(
            MaterialTheme.colorScheme.primaryContainer,
            MaterialTheme.colorScheme.surfaceVariant,
          ),
        ),
      )
      .padding(16.dp),
  ) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
      Text(
        text = "Premium electronics, curated for everyday life",
        style = MaterialTheme.typography.titleMedium,
        fontWeight = FontWeight.SemiBold,
      )
      Text(
        text = "$productCount products ready for fast local demo",
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
      )
    }
  }
}

@Composable
private fun ProductCard(
  row: ProductRow,
  onOpenProduct: (slug: String) -> Unit,
) {
  AppCard(onClick = { onOpenProduct(row.slug) }) {
    AsyncImageFallback(
      imageUrl = row.imageUrl,
      contentDescription = row.name,
      modifier = Modifier.fillMaxWidth(),
      aspectRatio = 16f / 9f,
    )

    Text(
      text = row.name,
      style = MaterialTheme.typography.titleMedium,
      fontWeight = FontWeight.SemiBold,
      maxLines = 2,
      overflow = TextOverflow.Ellipsis,
      modifier = Modifier.padding(top = 10.dp),
    )
    Text(
      text = "${row.brandName} • ${row.categoryName}",
      style = MaterialTheme.typography.bodySmall,
      color = MaterialTheme.colorScheme.onSurfaceVariant,
      maxLines = 1,
      overflow = TextOverflow.Ellipsis,
      modifier = Modifier.padding(top = 2.dp),
    )

    val price = row.minPrice ?: 0
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .padding(top = 10.dp),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically,
    ) {
      PriceTag(text = formatVnd(price))
      PrimaryButton(
        text = "View",
        onClick = { onOpenProduct(row.slug) },
      )
    }

    Text(
      text = "Tap card for full specs and variants",
      style = MaterialTheme.typography.bodySmall,
      color = MaterialTheme.colorScheme.onSurfaceVariant,
      modifier = Modifier.padding(top = 6.dp),
    )
  }
}
