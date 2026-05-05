package com.tgdd.demo.ui.navigation

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ReceiptLong
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material.icons.filled.Sync
import androidx.compose.ui.graphics.vector.ImageVector

enum class BottomTab(
  val route: String,
  val label: String,
  val icon: ImageVector,
) {
  Products(route = AppRoute.PRODUCTS, label = "Products", icon = Icons.Filled.ShoppingBag),
  Cart(route = AppRoute.CART, label = "Cart", icon = Icons.Filled.ShoppingCart),
  Orders(route = AppRoute.ORDERS, label = "Orders", icon = Icons.AutoMirrored.Filled.ReceiptLong),
  Sync(route = AppRoute.SYNC, label = "Sync", icon = Icons.Filled.Sync),
}

object AppRoute {
  const val PRODUCTS = "products"
  const val PRODUCT_DETAIL = "product/{slug}"
  const val CART = "cart"
  const val CHECKOUT = "checkout"
  const val ORDERS = "orders"
  const val ORDER_DETAIL = "orders/{id}"
  const val LOGIN = "login"
  const val SYNC = "sync"

  fun product(slug: String): String = "product/$slug"
  fun order(id: String): String = "orders/$id"

  fun title(route: String?): String {
    return when (route) {
      PRODUCTS -> "Shop"
      PRODUCT_DETAIL -> "Product details"
      CART -> "Cart"
      CHECKOUT -> "Checkout"
      ORDERS -> "Orders"
      ORDER_DETAIL -> "Order details"
      LOGIN -> "Login"
      SYNC -> "Sync center"
      else -> "Shop"
    }
  }

  fun activeTab(route: String?, rememberedTab: BottomTab): BottomTab {
    return when (route) {
      PRODUCTS, PRODUCT_DETAIL -> BottomTab.Products
      CART, CHECKOUT -> BottomTab.Cart
      ORDERS, ORDER_DETAIL -> BottomTab.Orders
      SYNC -> BottomTab.Sync
      LOGIN -> rememberedTab
      else -> rememberedTab
    }
  }
}