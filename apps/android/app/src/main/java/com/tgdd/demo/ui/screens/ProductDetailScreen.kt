package com.tgdd.demo.ui.screens

import androidx.compose.animation.Crossfade
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.tgdd.demo.data.db.AppDatabase
import com.tgdd.demo.data.db.ProductDetail
import com.tgdd.demo.data.db.ProductImageEntity
import com.tgdd.demo.data.db.ProductVariantEntity
import com.tgdd.demo.data.repo.CartRepository
import com.tgdd.demo.ui.components.AppCard
import com.tgdd.demo.ui.components.AsyncImageFallback
import com.tgdd.demo.ui.components.EmptyState
import com.tgdd.demo.ui.components.ErrorState
import com.tgdd.demo.ui.components.LoadingState
import com.tgdd.demo.ui.components.PriceTag
import com.tgdd.demo.ui.components.PrimaryButton
import com.tgdd.demo.ui.components.SecondaryButton
import com.tgdd.demo.ui.formatVnd
import com.tgdd.demo.ui.state.UiState
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun ProductDetailScreen(
  contentPadding: PaddingValues,
  db: AppDatabase,
  cart: CartRepository,
  slug: String,
  onGoToCart: () -> Unit,
  onGoToSync: () -> Unit,
) {
  val scope = rememberCoroutineScope()
  var uiState by remember { mutableStateOf<UiState<ProductDetail>>(UiState.Loading) }
  var selectedVariantId by remember { mutableStateOf<String?>(null) }
  var selectedImageUrl by remember { mutableStateOf<String?>(null) }
  var qty by remember { mutableIntStateOf(1) }
  var banner by remember { mutableStateOf<String?>(null) }

  LaunchedEffect(slug) {
    banner = null
    qty = 1
    uiState = UiState.Loading
    delay(120)
    try {
      val detail = db.dao().getProductDetail(slug)
      if (detail == null) {
        uiState = UiState.Empty(
          title = "Product unavailable",
          message = "This product is not in local cache yet. Pull Sync and try again.",
        )
      } else {
        selectedVariantId = detail.variants.firstOrNull()?.id
        selectedImageUrl = detail.images.firstOrNull()?.url
        uiState = UiState.Data(detail)
      }
    } catch (e: Exception) {
      uiState = UiState.Error(
        title = "Failed to open product",
        message = e.message ?: "Please try again.",
      )
    }
  }

  val detail = (uiState as? UiState.Data)?.value
  val selectedVariant = detail?.variants?.firstOrNull { it.id == selectedVariantId } ?: detail?.variants?.firstOrNull()
  val canAdd = selectedVariant != null && selectedVariant.stockQty > 0

  Scaffold(
    modifier = Modifier
      .fillMaxSize()
      .padding(contentPadding),
    bottomBar = {
      Surface(shadowElevation = 6.dp, tonalElevation = 2.dp) {
        BoxWithConstraints(
          modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 12.dp),
        ) {
          val compact = maxWidth < 360.dp
          if (compact) {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
              SecondaryButton(
                text = "Go to cart",
                onClick = onGoToCart,
                modifier = Modifier.fillMaxWidth(),
              )
              PrimaryButton(
                text = "Add (${qty})",
                onClick = {
                  val variant = selectedVariant ?: return@PrimaryButton
                  scope.launch {
                    if (variant.stockQty < qty) {
                      banner = "Only ${variant.stockQty} left in stock"
                    } else {
                      cart.add(variant.id, qty)
                      banner = "Added to cart"
                    }
                  }
                },
                enabled = canAdd,
                modifier = Modifier.fillMaxWidth(),
              )
            }
          } else {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
              SecondaryButton(
                text = "Go to cart",
                onClick = onGoToCart,
                modifier = Modifier.weight(1f),
              )
              PrimaryButton(
                text = "Add (${qty})",
                onClick = {
                  val variant = selectedVariant ?: return@PrimaryButton
                  scope.launch {
                    if (variant.stockQty < qty) {
                      banner = "Only ${variant.stockQty} left in stock"
                    } else {
                      cart.add(variant.id, qty)
                      banner = "Added to cart"
                    }
                  }
                },
                enabled = canAdd,
                modifier = Modifier.weight(1f),
              )
            }
          }
        }
      }
    },
  ) { innerPadding ->
    Column(
      modifier = Modifier
        .fillMaxSize()
        .padding(innerPadding)
        .padding(horizontal = 16.dp, vertical = 12.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      if (!banner.isNullOrBlank()) {
        AppCard {
          Text(banner!!, color = MaterialTheme.colorScheme.secondary)
        }
      }

      Crossfade(targetState = uiState, label = "detail_state") { state ->
        when (state) {
          UiState.Loading -> LoadingState(title = "Loading product")
          is UiState.Empty -> EmptyState(
            title = state.title,
            message = state.message,
            action = { SecondaryButton(text = "Open Sync", onClick = onGoToSync) },
          )

          is UiState.Error -> ErrorState(title = state.title, message = state.message)
          is UiState.Data -> DetailContent(
            detail = state.value,
            selectedVariantId = selectedVariantId,
            onSelectVariant = {
              selectedVariantId = it
              qty = 1
            },
            selectedImageUrl = selectedImageUrl,
            onSelectImage = { selectedImageUrl = it },
            qty = qty,
            onQtyChange = { qty = it },
          )
        }
      }
    }
  }
}

@Composable
private fun DetailContent(
  detail: ProductDetail,
  selectedVariantId: String?,
  onSelectVariant: (String) -> Unit,
  selectedImageUrl: String?,
  onSelectImage: (String) -> Unit,
  qty: Int,
  onQtyChange: (Int) -> Unit,
) {
  val selectedVariant = detail.variants.firstOrNull { it.id == selectedVariantId } ?: detail.variants.firstOrNull()
  val selectedPrice = selectedVariant?.promoPrice ?: selectedVariant?.price ?: 0

  BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
    val wide = maxWidth >= 760.dp

    if (wide) {
      Row(modifier = Modifier.fillMaxSize(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(10.dp)) {
          GallerySection(
            images = detail.images,
            selectedImageUrl = selectedImageUrl,
            onSelectImage = onSelectImage,
            fallbackTitle = detail.product.name,
          )
        }
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(10.dp)) {
          InfoSection(detail = detail, selectedVariant = selectedVariant, selectedPrice = selectedPrice)
          VariantSection(detail.variants, selectedVariantId, onSelectVariant)
          QuantitySection(qty = qty, maxQty = selectedVariant?.stockQty ?: 1, onQtyChange = onQtyChange)
        }
      }
    } else {
      Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        GallerySection(
          images = detail.images,
          selectedImageUrl = selectedImageUrl,
          onSelectImage = onSelectImage,
          fallbackTitle = detail.product.name,
        )
        InfoSection(detail = detail, selectedVariant = selectedVariant, selectedPrice = selectedPrice)
        VariantSection(detail.variants, selectedVariantId, onSelectVariant)
        QuantitySection(qty = qty, maxQty = selectedVariant?.stockQty ?: 1, onQtyChange = onQtyChange)
      }
    }
  }
}

@Composable
private fun GallerySection(
  images: List<ProductImageEntity>,
  selectedImageUrl: String?,
  onSelectImage: (String) -> Unit,
  fallbackTitle: String,
) {
  val selected = selectedImageUrl ?: images.firstOrNull()?.url

  AppCard {
    AsyncImageFallback(
      imageUrl = selected,
      contentDescription = fallbackTitle,
      modifier = Modifier.fillMaxWidth(),
      aspectRatio = 16f / 10f,
    )

    if (images.size > 1) {
      LazyRow(
        modifier = Modifier
          .fillMaxWidth()
          .padding(top = 10.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
      ) {
        items(images, key = { it.id }) { img ->
          AsyncImageFallback(
            imageUrl = img.url,
            contentDescription = "Thumbnail",
            modifier = Modifier
              .size(66.dp)
              .clip(MaterialTheme.shapes.small)
              .border(
                width = 1.dp,
                color = if (img.url == selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline,
                shape = MaterialTheme.shapes.small,
              )
              .clickable { onSelectImage(img.url) },
            aspectRatio = 1f,
          )
        }
      }
    }
  }
}

@Composable
private fun InfoSection(
  detail: ProductDetail,
  selectedVariant: ProductVariantEntity?,
  selectedPrice: Int,
) {
  AppCard {
    Text(
      text = detail.product.name,
      style = MaterialTheme.typography.titleLarge,
      fontWeight = FontWeight.SemiBold,
      maxLines = 2,
      overflow = TextOverflow.Ellipsis,
    )
    Text(
      text = "${detail.brand.name} • ${detail.category.name}",
      style = MaterialTheme.typography.bodySmall,
      color = MaterialTheme.colorScheme.onSurfaceVariant,
      maxLines = 1,
      overflow = TextOverflow.Ellipsis,
      modifier = Modifier.padding(top = 4.dp),
    )

    Row(
      modifier = Modifier
        .fillMaxWidth()
        .padding(top = 10.dp),
      horizontalArrangement = Arrangement.SpaceBetween,
      verticalAlignment = Alignment.CenterVertically,
    ) {
      PriceTag(text = formatVnd(selectedPrice))
      Text(
        text = "Stock: ${selectedVariant?.stockQty ?: 0}",
        style = MaterialTheme.typography.bodySmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
      )
    }

    if (detail.product.description.isNotBlank()) {
      Text(
        text = detail.product.description,
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        modifier = Modifier.padding(top = 10.dp),
      )
    }
  }
}

@Composable
private fun VariantSection(
  variants: List<ProductVariantEntity>,
  selectedVariantId: String?,
  onSelectVariant: (String) -> Unit,
) {
  AppCard {
    Text("Variants", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
    LazyRow(
      modifier = Modifier
        .fillMaxWidth()
        .padding(top = 10.dp),
      horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
      items(variants, key = { it.id }) { v ->
        val active = v.id == selectedVariantId
        FilterChip(
          selected = active,
          onClick = { onSelectVariant(v.id) },
          label = {
            Text(
              "${v.sku} • ${formatVnd(v.promoPrice ?: v.price)}",
              maxLines = 1,
              overflow = TextOverflow.Ellipsis,
            )
          },
        )
      }
    }
  }
}

@Composable
private fun QuantitySection(
  qty: Int,
  maxQty: Int,
  onQtyChange: (Int) -> Unit,
) {
  val max = if (maxQty <= 0) 1 else maxQty
  AppCard {
    Text("Quantity", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
    Row(
      modifier = Modifier
        .fillMaxWidth()
        .padding(top = 8.dp),
      horizontalArrangement = Arrangement.spacedBy(8.dp),
      verticalAlignment = Alignment.CenterVertically,
    ) {
      SecondaryButton(
        text = "-",
        onClick = { onQtyChange((qty - 1).coerceAtLeast(1)) },
        enabled = qty > 1,
      )
      Surface(
        modifier = Modifier
          .heightIn(min = 48.dp)
          .weight(1f),
        shape = MaterialTheme.shapes.medium,
        tonalElevation = 1.dp,
      ) {
        Row(
          modifier = Modifier.fillMaxSize(),
          verticalAlignment = Alignment.CenterVertically,
          horizontalArrangement = Arrangement.Center,
        ) {
          Text("$qty", style = MaterialTheme.typography.titleMedium)
        }
      }
      SecondaryButton(
        text = "+",
        onClick = { onQtyChange((qty + 1).coerceAtMost(max)) },
        enabled = qty < max,
      )
    }
  }
}
