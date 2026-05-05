package com.tgdd.demo.ui.screens

import android.widget.Toast
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.tgdd.demo.BuildConfig
import com.tgdd.demo.data.repo.AuthRepository
import com.tgdd.demo.ui.components.AppCard
import com.tgdd.demo.ui.components.PrimaryButton
import com.tgdd.demo.ui.theme.rememberAppLayoutMetrics
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun LoginScreen(
  contentPadding: PaddingValues,
  auth: AuthRepository,
  onDone: () -> Unit,
) {
  val layout = rememberAppLayoutMetrics()
  val scope = rememberCoroutineScope()
  val ctx = LocalContext.current

  var email by remember { mutableStateOf("customer@example.com") }
  var password by remember { mutableStateOf("Customer@12345") }
  var error by remember { mutableStateOf<String?>(null) }
  var loading by remember { mutableStateOf(false) }

  LazyColumn(
    modifier = Modifier
      .fillMaxSize()
      .padding(contentPadding)
      .padding(horizontal = layout.horizontalPadding, vertical = layout.verticalPadding),
    verticalArrangement = Arrangement.spacedBy(layout.sectionGap),
    contentPadding = PaddingValues(bottom = 96.dp),
  ) {
    item {
      AppCard {
        Text(
          "Welcome back",
          style = MaterialTheme.typography.headlineSmall,
          fontWeight = FontWeight.SemiBold,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
        )
        Text(
          "Sign in to sync orders, outbox, and account history.",
          style = MaterialTheme.typography.bodyMedium,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          modifier = Modifier.padding(top = 6.dp),
        )

        BoxWithConstraints(modifier = Modifier.padding(top = 10.dp)) {
          val compact = layout.compact || maxWidth < 330.dp
          if (compact) {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
              Text(
                "Demo account",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
              )
              Text(
                "customer@example.com",
                style = MaterialTheme.typography.bodySmall,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
              )
              Text(
                "Customer@12345",
                style = MaterialTheme.typography.bodySmall,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
              )
            }
          } else {
            Text(
              "Demo: customer@example.com / Customer@12345",
              style = MaterialTheme.typography.bodySmall,
              color = MaterialTheme.colorScheme.onSurfaceVariant,
              maxLines = 1,
              overflow = TextOverflow.Ellipsis,
            )
          }
        }

        Text(
          "API ${BuildConfig.API_BASE_URL}",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
          modifier = Modifier.padding(top = 4.dp),
        )
      }
    }

    item {
      AppCard {
        OutlinedTextField(
          modifier = Modifier.fillMaxWidth(),
          value = email,
          onValueChange = { email = it },
          label = { Text("Email") },
          singleLine = true,
          enabled = !loading,
        )

        OutlinedTextField(
          modifier = Modifier
            .fillMaxWidth()
            .padding(top = 10.dp),
          value = password,
          onValueChange = { password = it },
          label = { Text("Password") },
          singleLine = true,
          visualTransformation = PasswordVisualTransformation(),
          enabled = !loading,
        )

        PrimaryButton(
          text = if (loading) "Signing in..." else "Sign in",
          onClick = {
            scope.launch {
              error = null
              loading = true
              try {
                val res = auth.login(email.trim(), password)
                Toast.makeText(ctx, "Welcome ${res.user.email}", Toast.LENGTH_SHORT).show()
                delay(180)
                onDone()
              } catch (e: Exception) {
                error = e.message ?: "Login failed"
              } finally {
                loading = false
              }
            }
          },
          enabled = !loading,
          modifier = Modifier
            .fillMaxWidth()
            .padding(top = 12.dp),
        )
      }
    }

    if (!error.isNullOrBlank()) {
      item {
        AppCard {
          Text(error!!, color = MaterialTheme.colorScheme.error)
        }
      }
    }
  }
}
