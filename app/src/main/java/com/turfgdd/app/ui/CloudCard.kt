package com.turfgdd.app.ui

import android.widget.Toast
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Cloud
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.turfgdd.app.data.Cloud
import com.turfgdd.app.data.CloudConfig
import kotlinx.coroutines.launch

/** Sign in / sync status for sharing data with the iPad web app. */
@Composable
fun CloudCard() {
    if (!CloudConfig.configured) return
    val ctx = LocalContext.current
    val st by Cloud.state.collectAsStateWithLifecycle()
    val busy by Cloud.busy.collectAsStateWithLifecycle()
    val scope = rememberCoroutineScope()
    SectionCard(title = "Account & sync", icon = Icons.Filled.Cloud) {
        if (st.signedIn) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(st.email, style = MaterialTheme.typography.bodyLarge)
                    Text(
                        when {
                            busy -> "Syncing…"
                            st.lastError != null -> "Sync problem: ${st.lastError}"
                            st.lastSync > 0 -> "Synced " + java.text.SimpleDateFormat("d MMM h:mm a", java.util.Locale.getDefault()).format(java.util.Date(st.lastSync))
                            else -> "Not synced yet"
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = if (st.lastError != null && !busy) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                if (busy) CircularProgressIndicator(Modifier.size(22.dp), strokeWidth = 2.dp)
            }
            Spacer(Modifier.height(6.dp))
            Text("Your logs, products, zones, settings and photos sync with Turf Pilot on your iPad when it's signed in to this account.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilledTonalButton(onClick = { scope.launch { Cloud.sync() } }, enabled = !busy) { Text("Sync now") }
                OutlinedButton(onClick = { Cloud.signOut() }) { Text("Sign out") }
            }
        } else {
            var email by remember { mutableStateOf(st.email) }
            var pw by remember { mutableStateOf("") }
            var working by remember { mutableStateOf(false) }
            var msg by remember { mutableStateOf<String?>(null) }
            Text("Sign in to share your logs with Turf Pilot on your iPad. Your existing logs upload the first time you sign in.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(8.dp))
            OutlinedTextField(email, { email = it }, label = { Text("Email") }, singleLine = true, modifier = Modifier.fillMaxWidth(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email))
            Spacer(Modifier.height(8.dp))
            OutlinedTextField(pw, { pw = it }, label = { Text("Password") }, singleLine = true, modifier = Modifier.fillMaxWidth(),
                visualTransformation = PasswordVisualTransformation(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                supportingText = { Text("At least 6 characters") })
            msg?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error) }
            Spacer(Modifier.height(8.dp))
            val ok = !working && email.isNotBlank() && pw.length >= 6
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(enabled = ok, onClick = {
                    working = true; msg = null
                    scope.launch {
                        Cloud.signIn(email.trim(), pw)
                            .onSuccess { Toast.makeText(ctx, "Signed in. Syncing your logs…", Toast.LENGTH_SHORT).show() }
                            .onFailure { msg = it.message }
                        working = false
                    }
                }) { Text("Sign in") }
                OutlinedButton(enabled = ok, onClick = {
                    working = true; msg = null
                    scope.launch {
                        Cloud.signUp(email.trim(), pw)
                            .onSuccess { live -> if (!live) msg = "Check your email and tap the confirmation link, then sign in here." }
                            .onFailure { msg = it.message }
                        working = false
                    }
                }) { Text("Create account") }
            }
        }
    }
}
