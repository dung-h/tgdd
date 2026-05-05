package com.tgdd.demo.ui

import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.CenterAlignedTopAppBar
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.tgdd.demo.DemoApp
import com.tgdd.demo.ui.navigation.AppRoute
import com.tgdd.demo.ui.navigation.BottomTab
import com.tgdd.demo.ui.screens.CartScreen
import com.tgdd.demo.ui.screens.CheckoutScreen
import com.tgdd.demo.ui.screens.LoginScreen
import com.tgdd.demo.ui.screens.OrderDetailScreen
import com.tgdd.demo.ui.screens.OrdersScreen
import com.tgdd.demo.ui.screens.ProductDetailScreen
import com.tgdd.demo.ui.screens.ProductsScreen
import com.tgdd.demo.ui.screens.SyncScreen

@Composable
@OptIn(ExperimentalMaterial3Api::class)
fun AppRoot() {
  val ctx = LocalContext.current
  val container = remember(ctx) { (ctx.applicationContext as DemoApp).container }
  val nav = rememberNavController()
  val compactNav = LocalConfiguration.current.screenWidthDp < 390

  val cartCount by container.cartRepository.observeCartCount().collectAsState(initial = 0)
  val pendingOpsCount by container.db.dao().observePendingOpsCount().collectAsState(initial = 0)
  val backStackEntry by nav.currentBackStackEntryAsState()
  val currentRoute = backStackEntry?.destination?.route

  var rememberedTab by rememberSaveable { mutableStateOf(BottomTab.Products) }
  val activeTab = AppRoute.activeTab(currentRoute, rememberedTab)
  LaunchedEffect(activeTab) {
    rememberedTab = activeTab
  }

  Scaffold(
    modifier = Modifier.fillMaxSize(),
    topBar = {
      CenterAlignedTopAppBar(
        colors = TopAppBarDefaults.centerAlignedTopAppBarColors(
          containerColor = MaterialTheme.colorScheme.surface,
          titleContentColor = MaterialTheme.colorScheme.onSurface,
        ),
        title = {
          Text(
            text = AppRoute.title(currentRoute),
            style = MaterialTheme.typography.titleMedium,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
          )
        },
      )
    },
    bottomBar = {
      NavigationBar(
        containerColor = MaterialTheme.colorScheme.surface,
        tonalElevation = 3.dp,
      ) {
        BottomTab.entries.forEach { tab ->
          val badgeCount = when (tab) {
            BottomTab.Cart -> cartCount
            BottomTab.Sync -> pendingOpsCount
            else -> 0
          }

          NavigationBarItem(
            selected = tab == activeTab,
            alwaysShowLabel = !compactNav,
            onClick = {
              nav.navigate(tab.route) {
                popUpTo(nav.graph.findStartDestination().id) {
                  saveState = true
                }
                launchSingleTop = true
                restoreState = true
              }
            },
            icon = {
              BadgedBox(
                badge = {
                  if (badgeCount > 0) {
                    Badge {
                      Text(if (badgeCount > 99) "99+" else badgeCount.toString())
                    }
                  }
                },
              ) {
                Icon(tab.icon, contentDescription = tab.label)
              }
            },
            label = {
              Text(
                tab.label,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
              )
            },
          )
        }
      }
    },
  ) { padding ->
    Crossfade(targetState = activeTab, animationSpec = tween(220), label = "tab_transition") {
      AppNavHost(nav = nav, padding = padding)
    }
  }
}

@Composable
private fun AppNavHost(nav: NavHostController, padding: PaddingValues) {
  val ctx = LocalContext.current
  val container = remember(ctx) { (ctx.applicationContext as DemoApp).container }

  NavHost(
    navController = nav,
    startDestination = AppRoute.PRODUCTS,
    modifier = Modifier.fillMaxSize(),
  ) {
    composable(AppRoute.PRODUCTS) {
      ProductsScreen(
        contentPadding = padding,
        catalog = container.catalogRepository,
        onOpenProduct = { slug -> nav.navigate(AppRoute.product(slug)) },
        onLogin = { nav.navigate(AppRoute.LOGIN) },
      )
    }
    composable(AppRoute.PRODUCT_DETAIL) { backStack ->
      val slug = backStack.arguments?.getString("slug") ?: ""
      ProductDetailScreen(
        contentPadding = padding,
        db = container.db,
        cart = container.cartRepository,
        slug = slug,
        onGoToCart = { nav.navigate(AppRoute.CART) },
        onGoToSync = { nav.navigate(AppRoute.SYNC) },
      )
    }
    composable(AppRoute.CART) {
      CartScreen(
        contentPadding = padding,
        cart = container.cartRepository,
        onCheckout = { nav.navigate(AppRoute.CHECKOUT) },
        onOpenProduct = { slug -> nav.navigate(AppRoute.product(slug)) },
        onBrowseProducts = {
          nav.navigate(AppRoute.PRODUCTS) {
            popUpTo(nav.graph.findStartDestination().id) { saveState = true }
            launchSingleTop = true
            restoreState = true
          }
        },
      )
    }
    composable(AppRoute.CHECKOUT) {
      CheckoutScreen(
        contentPadding = padding,
        cart = container.cartRepository,
        auth = container.authRepository,
        sync = container.syncRepository,
        onLogin = { nav.navigate(AppRoute.LOGIN) },
        onOpenSync = { nav.navigate(AppRoute.SYNC) },
      )
    }
    composable(AppRoute.ORDERS) {
      OrdersScreen(
        contentPadding = padding,
        orders = container.ordersRepository,
        auth = container.authRepository,
        onLogin = { nav.navigate(AppRoute.LOGIN) },
        onOpenOrder = { id -> nav.navigate(AppRoute.order(id)) },
      )
    }
    composable(AppRoute.ORDER_DETAIL) { backStack ->
      val id = backStack.arguments?.getString("id") ?: ""
      OrderDetailScreen(
        contentPadding = padding,
        id = id,
        orders = container.ordersRepository,
        auth = container.authRepository,
        onLogin = { nav.navigate(AppRoute.LOGIN) },
      )
    }
    composable(AppRoute.LOGIN) {
      LoginScreen(
        contentPadding = padding,
        auth = container.authRepository,
        onDone = { nav.popBackStack() },
      )
    }
    composable(AppRoute.SYNC) {
      SyncScreen(
        contentPadding = padding,
        db = container.db,
        auth = container.authRepository,
        sync = container.syncRepository,
        onLogin = { nav.navigate(AppRoute.LOGIN) },
      )
    }
  }
}
