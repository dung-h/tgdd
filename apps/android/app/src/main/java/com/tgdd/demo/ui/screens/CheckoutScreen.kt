package com.tgdd.demo.ui.screens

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
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.tgdd.demo.data.repo.AuthRepository
import com.tgdd.demo.data.repo.CartRepository
import com.tgdd.demo.data.repo.SyncRepository
import com.tgdd.demo.ui.components.AppCard
import com.tgdd.demo.ui.components.DangerTextButton
import com.tgdd.demo.ui.components.PrimaryButton
import com.tgdd.demo.ui.components.SecondaryButton
import com.tgdd.demo.ui.formatVnd
import kotlinx.coroutines.launch

data class CheckoutFieldErrors(
  val fullName: String? = null,
  val phone: String? = null,
  val line1: String? = null,
  val city: String? = null,
)

@Composable
fun CheckoutScreen(
  contentPadding: PaddingValues,
  cart: CartRepository,
  auth: AuthRepository,
  sync: SyncRepository,
  onLogin: () -> Unit,
  onOpenSync: () -> Unit,
) {
  val scope = rememberCoroutineScope()
  val lines by cart.observeCartLines().collectAsState(initial = emptyList())
  val total = lines.sumOf { (it.promoPrice ?: it.price) * it.qty }

  var fullName by remember { mutableStateOf("Demo Customer") }
  var phone by remember { mutableStateOf("0900000000") }
  var line1 by remember { mutableStateOf("123 Demo Street") }
  var city by remember { mutableStateOf("Ho Chi Minh City") }
  var note by remember { mutableStateOf("") }

  var fieldErrors by remember { mutableStateOf(CheckoutFieldErrors()) }
  var statusMessage by remember { mutableStateOf<String?>(null) }
  var statusError by remember { mutableStateOf<String?>(null) }
  var isAuthed by remember { mutableStateOf(false) }
  var busy by remember { mutableStateOf(false) }

  fun validate(): CheckoutFieldErrors {
    return CheckoutFieldErrors(
      fullName = if (fullName.trim().isBlank()) "Full name is required" else null,
      phone = if (phone.trim().isBlank()) "Phone is required" else null,
      line1 = if (line1.trim().isBlank()) "Address is required" else null,
      city = if (city.trim().isBlank()) "City is required" else null,
    )
  }

  LaunchedEffect(Unit) {
    isAuthed = auth.getAccessToken() != null
  }

  Scaffold(
    modifier = Modifier
      .fillMaxSize()
      .padding(contentPadding),
    bottomBar = {
      Surface(shadowElevation = 6.dp, tonalElevation = 2.dp) {
        Column(modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)) {
          Text(
            text = "Total: ${formatVnd(total)}",
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.SemiBold,
          )
          PrimaryButton(
            text = if (busy) "Queueing..." else "Queue order (outbox)",
            enabled = lines.isNotEmpty() && !busy,
            onClick = {
              scope.launch {
                statusError = null
                statusMessage = null
                fieldErrors = validate()
                val hasErrors = listOf(
                  fieldErrors.fullName,
                  fieldErrors.phone,
                  fieldErrors.line1,
                  fieldErrors.city,
                ).any { !it.isNullOrBlank() }

                if (hasErrors) {
                  statusError = "Please complete required fields"
                  return@launch
                }

                val token = auth.getAccessToken()
                isAuthed = token != null
                if (token == null) {
                  statusError = "Login required to queue order"
                  return@launch
                }

                busy = true
                try {
                  val items = lines.map { it.variantId to it.qty }
                  val shipping = buildMap {
                    put("fullName", fullName.trim())
                    put("phone", phone.trim())
                    put("line1", line1.trim())
                    put("city", city.trim())
                    if (note.trim().isNotEmpty()) put("note", note.trim())
                  }

                  val opId = sync.enqueueOrderCreate(items, shipping)
                  cart.clear()
                  statusMessage = "Order queued: $opId"
                } catch (e: Exception) {
                  statusError = e.message ?: "Failed to queue order"
                } finally {
                  busy = false
                }
              }
            },
            modifier = Modifier
              .fillMaxWidth()
              .padding(top = 8.dp),
          )
        }
      }
    },
  ) { innerPadding ->
    LazyColumn(
      modifier = Modifier
        .fillMaxSize()
        .padding(innerPadding)
        .padding(horizontal = 16.dp, vertical = 12.dp),
      verticalArrangement = Arrangement.spacedBy(12.dp),
      contentPadding = PaddingValues(bottom = 96.dp),
    ) {
      item {
        AccountSection(
          isAuthed = isAuthed,
          onLogin = onLogin,
          onRefresh = {
            scope.launch {
              isAuthed = auth.getAccessToken() != null
            }
          },
          onLogout = {
            scope.launch {
              auth.logout()
              isAuthed = false
              statusMessage = "Logged out"
            }
          },
        )
      }

      item {
        AppCard {
          Text("Shipping", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)

          OutlinedTextField(
            modifier = Modifier
              .fillMaxWidth()
              .padding(top = 10.dp),
            value = fullName,
            onValueChange = { fullName = it },
            label = { Text("Full name") },
            isError = fieldErrors.fullName != null,
            supportingText = { if (fieldErrors.fullName != null) Text(fieldErrors.fullName!!) },
          )

          OutlinedTextField(
            modifier = Modifier
              .fillMaxWidth()
              .padding(top = 8.dp),
            value = phone,
            onValueChange = { phone = it },
            label = { Text("Phone") },
            isError = fieldErrors.phone != null,
            supportingText = { if (fieldErrors.phone != null) Text(fieldErrors.phone!!) },
          )

          OutlinedTextField(
            modifier = Modifier
              .fillMaxWidth()
              .padding(top = 8.dp),
            value = line1,
            onValueChange = { line1 = it },
            label = { Text("Address line") },
            isError = fieldErrors.line1 != null,
            supportingText = { if (fieldErrors.line1 != null) Text(fieldErrors.line1!!) },
          )

          OutlinedTextField(
            modifier = Modifier
              .fillMaxWidth()
              .padding(top = 8.dp),
            value = city,
            onValueChange = { city = it },
            label = { Text("City") },
            isError = fieldErrors.city != null,
            supportingText = { if (fieldErrors.city != null) Text(fieldErrors.city!!) },
          )

          OutlinedTextField(
            modifier = Modifier
              .fillMaxWidth()
              .padding(top = 8.dp),
            value = note,
            onValueChange = { note = it },
            label = { Text("Note (optional)") },
          )
        }
      }

      item {
        AppCard {
          Text("Order summary", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
          Text(
            text = "Items: ${lines.size}",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(top = 6.dp),
          )
          Text(
            text = "Estimated total: ${formatVnd(total)}",
            style = MaterialTheme.typography.labelLarge,
            modifier = Modifier.padding(top = 4.dp),
          )
          SecondaryButton(
            text = "Open Sync",
            onClick = onOpenSync,
            modifier = Modifier.padding(top = 10.dp),
          )
        }
      }

      if (!statusError.isNullOrBlank()) {
        item {
          AppCard {
            Text(
              statusError!!,
              color = MaterialTheme.colorScheme.error,
              maxLines = 4,
              overflow = TextOverflow.Ellipsis,
            )
          }
        }
      }
      if (!statusMessage.isNullOrBlank()) {
        item {
          AppCard {
            Text(
              statusMessage!!,
              color = MaterialTheme.colorScheme.secondary,
              maxLines = 4,
              overflow = TextOverflow.Ellipsis,
            )
          }
        }
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun AccountSection(
  isAuthed: Boolean,
  onLogin: () -> Unit,
  onRefresh: () -> Unit,
  onLogout: () -> Unit,
) {
  AppCard {
    Text("Account", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
    Text(
      if (isAuthed) "Authenticated" else "Not logged in",
      color = if (isAuthed) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.error,
      style = MaterialTheme.typography.bodyMedium,
      modifier = Modifier.padding(top = 6.dp),
    )

    FlowRow(
      modifier = Modifier
        .fillMaxWidth()
        .padding(top = 8.dp),
      horizontalArrangement = Arrangement.spacedBy(8.dp),
      verticalArrangement = Arrangement.spacedBy(8.dp),
      maxItemsInEachRow = 2,
    ) {
      SecondaryButton(text = "Login", onClick = onLogin, modifier = Modifier.widthIn(min = 120.dp))
      SecondaryButton(text = "Refresh", onClick = onRefresh, modifier = Modifier.widthIn(min = 120.dp))
      DangerTextButton(text = "Logout", onClick = onLogout)
    }
  }
}
