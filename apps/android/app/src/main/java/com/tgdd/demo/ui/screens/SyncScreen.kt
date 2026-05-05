package com.tgdd.demo.ui.screens

import androidx.compose.foundation.layout.Arrangement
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
import com.tgdd.demo.data.db.AppDatabase
import com.tgdd.demo.data.repo.AuthRepository
import com.tgdd.demo.data.repo.SyncRepository
import com.tgdd.demo.ui.components.AppCard
import com.tgdd.demo.ui.components.DangerTextButton
import com.tgdd.demo.ui.components.PrimaryButton
import com.tgdd.demo.ui.components.SecondaryButton
import java.util.Date
import kotlinx.coroutines.launch

@Composable
fun SyncScreen(
  contentPadding: PaddingValues,
  db: AppDatabase,
  auth: AuthRepository,
  sync: SyncRepository,
  onLogin: () -> Unit,
) {
  val scope = rememberCoroutineScope()
  val state by db.dao().observeSyncState("catalog").collectAsState(initial = null)
  val pending by db.dao().observePendingOpsCount().collectAsState(initial = 0)
  val ops by db.dao().observeRecentOps(50).collectAsState(initial = emptyList())

  var message by remember { mutableStateOf<String?>(null) }
  var error by remember { mutableStateOf<String?>(null) }
  var isAuthed by remember { mutableStateOf(false) }

  LaunchedEffect(Unit) {
    isAuthed = auth.getAccessToken() != null
  }

  LazyColumn(
    modifier = Modifier
      .fillMaxSize()
      .padding(contentPadding)
      .padding(horizontal = 16.dp, vertical = 12.dp),
    verticalArrangement = Arrangement.spacedBy(12.dp),
    contentPadding = PaddingValues(bottom = 96.dp),
  ) {
    item {
      AppCard {
        Text("Sync status", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
        Text(
          text = "Catalog cursor: ${state?.cursorMs ?: 0}",
          style = MaterialTheme.typography.bodyMedium,
          modifier = Modifier.padding(top = 8.dp),
        )
        Text(
          text = "Last success: ${state?.lastSuccessAt?.let { Date(it).toString() } ?: "(never)"}",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          modifier = Modifier.padding(top = 2.dp),
          maxLines = 2,
          overflow = TextOverflow.Ellipsis,
        )
        Text(
          text = "Pending outbox ops: $pending",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          modifier = Modifier.padding(top = 2.dp),
        )
        Text(
          text = if (isAuthed) "Authenticated" else "Not logged in",
          color = if (isAuthed) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.error,
          style = MaterialTheme.typography.bodySmall,
          modifier = Modifier.padding(top = 2.dp),
        )
      }
    }

    item {
      AppCard {
        Text("Actions", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
        SyncActions(
          onPull = {
            scope.launch {
              error = null
              message = null
              try {
                val next = sync.syncCatalog()
                message = "Catalog pulled. nextCursor=$next"
              } catch (e: Exception) {
                error = e.message ?: "Sync failed"
              }
            }
          },
          onPush = {
            scope.launch {
              error = null
              message = null
              try {
                val done = sync.processOutbox()
                message = "Outbox pushed. Done=$done"
              } catch (e: Exception) {
                error = e.message ?: "Push failed"
              }
            }
          },
          onClearDone = {
            scope.launch {
              val deleted = db.dao().deleteDoneOps()
              message = "Cleared DONE ops: $deleted"
            }
          },
          onLogin = onLogin,
          onLogout = {
            scope.launch {
              auth.logout()
              isAuthed = false
              message = "Logged out"
            }
          },
        )
      }
    }

    if (!error.isNullOrBlank()) {
      item {
        AppCard {
          Text("Error: $error", color = MaterialTheme.colorScheme.error, maxLines = 4, overflow = TextOverflow.Ellipsis)
        }
      }
    }
    if (!message.isNullOrBlank()) {
      item {
        AppCard {
          Text(message!!, color = MaterialTheme.colorScheme.secondary, maxLines = 4, overflow = TextOverflow.Ellipsis)
        }
      }
    }

    item {
      Text("Outbox", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
    }

    items(ops, key = { it.id }) { row ->
      AppCard {
        Text("${row.status} • ${row.type}", fontWeight = FontWeight.SemiBold)
        Text(
          "clientOpId: ${row.clientOpId}",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          modifier = Modifier.padding(top = 4.dp),
          maxLines = 1,
          overflow = TextOverflow.Ellipsis,
        )
        Text(
          "created: ${Date(row.createdAt)} • retries: ${row.retryCount}",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
          modifier = Modifier.padding(top = 2.dp),
          maxLines = 2,
          overflow = TextOverflow.Ellipsis,
        )
        if (!row.lastError.isNullOrBlank()) {
          Text(
            "lastError: ${row.lastError}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.error,
            modifier = Modifier.padding(top = 2.dp),
            maxLines = 3,
            overflow = TextOverflow.Ellipsis,
          )
        }
      }
    }

    item {
      AppCard {
        Text(
          "Offline-first pattern: Room cache + cursor pull + outbox push with idempotency.",
          style = MaterialTheme.typography.bodySmall,
          color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
      }
    }
  }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun SyncActions(
  onPull: () -> Unit,
  onPush: () -> Unit,
  onClearDone: () -> Unit,
  onLogin: () -> Unit,
  onLogout: () -> Unit,
) {
  FlowRow(
    modifier = Modifier
      .fillMaxWidth()
      .padding(top = 10.dp),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
    verticalArrangement = Arrangement.spacedBy(8.dp),
    maxItemsInEachRow = 2,
  ) {
    PrimaryButton(text = "Pull catalog", onClick = onPull, modifier = Modifier.widthIn(min = 132.dp))
    SecondaryButton(text = "Push outbox", onClick = onPush, modifier = Modifier.widthIn(min = 132.dp))
    SecondaryButton(text = "Clear DONE", onClick = onClearDone, modifier = Modifier.widthIn(min = 132.dp))
    SecondaryButton(text = "Login", onClick = onLogin, modifier = Modifier.widthIn(min = 132.dp))
    DangerTextButton(text = "Logout", onClick = onLogout)
  }
}
