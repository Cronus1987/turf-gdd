package com.turfgdd.app.ui

import android.widget.Toast
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Cloud
import androidx.compose.material.icons.filled.Groups
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.turfgdd.app.data.Cloud
import com.turfgdd.app.data.CloudConfig
import com.turfgdd.app.data.Repo
import com.turfgdd.app.data.signInProblems
import kotlinx.coroutines.launch

/** Sign in / sync status for sharing data with the iPad web app. */
@Composable
fun CloudCard() {
    if (!CloudConfig.configured) return
    val ctx = LocalContext.current
    val st by Cloud.state.collectAsStateWithLifecycle()
    val busy by Cloud.busy.collectAsStateWithLifecycle()
    val scope = rememberCoroutineScope()
    SectionCard(title = "Account & sync", icon = Icons.Filled.Cloud, fold = Fold("set-account", if (st.signedIn) st.email else "Not signed in", folded = false)) {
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
                FilledTonalButton(onClick = { scope.launch { Cloud.sync(); Cloud.reloadLibrary() } }, enabled = !busy) { Text("Sync now") }
                OutlinedButton(onClick = { Cloud.signOut() }) { Text("Sign out") }
            }
            var dialog by remember { mutableStateOf<String?>(null) }
            Row {
                TextButton(onClick = { dialog = "password" }) { Text("Change password") }
                TextButton(onClick = { dialog = "email" }) { Text("Change email") }
            }
            TextButton(onClick = { dialog = "delete" }) { Text("Delete account", color = MaterialTheme.colorScheme.error) }
            when (dialog) {
                "password" -> ChangePasswordDialog { dialog = null }
                "email" -> ChangeEmailDialog { dialog = null }
                "delete" -> DeleteAccountDialog { dialog = null }
            }
        } else {
            var email by remember { mutableStateOf(st.email) }
            var pw by remember { mutableStateOf("") }
            var working by remember { mutableStateOf(false) }
            var msg by remember { mutableStateOf<String?>(null) }
            var tried by remember { mutableStateOf<Boolean?>(null) } // tapped with something missing: true = Create account, false = Sign in
            val missing = tried?.let { signInProblems(email, pw, it) }
            // The buttons always work: with something missing they say what.
            fun ready(create: Boolean): Boolean {
                val ok = signInProblems(email, pw, create) == null
                tried = if (ok) null else create
                msg = null
                return ok
            }
            Text("Sign in to share your logs with Turf Pilot on your iPad. Your existing logs upload the first time you sign in.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Spacer(Modifier.height(8.dp))
            OutlinedTextField(email, { email = it }, label = { Text("Email") }, singleLine = true, modifier = Modifier.fillMaxWidth(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                isError = missing?.email != null, supportingText = missing?.email?.let { { Text(it) } })
            Spacer(Modifier.height(8.dp))
            OutlinedTextField(pw, { pw = it }, label = { Text("Password") }, singleLine = true, modifier = Modifier.fillMaxWidth(),
                visualTransformation = PasswordVisualTransformation(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                isError = missing?.password != null, supportingText = { Text(missing?.password ?: "At least 6 characters") })
            msg?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error) }
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(enabled = !working, onClick = {
                    if (ready(create = false)) {
                        working = true
                        scope.launch {
                            Cloud.signIn(email.trim(), pw)
                                .onSuccess { Toast.makeText(ctx, "Signed in. Syncing your logs…", Toast.LENGTH_SHORT).show() }
                                .onFailure { msg = it.message }
                            working = false
                        }
                    }
                }) { Text("Sign in") }
                OutlinedButton(enabled = !working, onClick = {
                    if (ready(create = true)) {
                        working = true
                        scope.launch {
                            Cloud.signUp(email.trim(), pw)
                                .onSuccess { live -> if (!live) msg = "Check your email and tap the confirmation link, then sign in here." }
                                .onFailure { msg = it.message }
                            working = false
                        }
                    }
                }) { Text("Create account") }
            }
            TextButton(enabled = !working && email.contains('@'), onClick = {
                working = true; msg = null
                scope.launch {
                    Cloud.sendPasswordReset(email.trim())
                        .onSuccess { msg = "If that email has an account, a reset link is on its way. Open it, choose a new password, then sign in here." }
                        .onFailure { msg = it.message }
                    working = false
                }
            }) { Text("Forgot password?") }
        }
    }
}

/** Shared shell for the account dialogs: shows errors and a busy state, and closes on success. */
@Composable
private fun AccountDialog(
    title: String, okText: String, canOk: Boolean, onClose: () -> Unit, danger: Boolean = false,
    onOk: suspend () -> Result<Unit>, content: @Composable ColumnScope.() -> Unit,
) {
    val scope = rememberCoroutineScope()
    var busy by remember { mutableStateOf(false) }
    var err by remember { mutableStateOf<String?>(null) }
    AlertDialog(
        onDismissRequest = { if (!busy) onClose() },
        properties = FormDialog,
        title = { Text(title) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                content()
                err?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error) }
            }
        },
        confirmButton = {
            TextButton(enabled = canOk && !busy, onClick = {
                busy = true; err = null
                scope.launch {
                    onOk().onSuccess { onClose() }.onFailure { err = it.message }
                    busy = false
                }
            }) { Text(if (busy) "Working…" else okText, color = if (danger && canOk && !busy) MaterialTheme.colorScheme.error else Color.Unspecified) }
        },
        dismissButton = { TextButton(enabled = !busy, onClick = onClose) { Text("Cancel") } },
    )
}

@Composable
private fun PasswordField(label: String, value: String, onChange: (String) -> Unit, supporting: String? = null) {
    OutlinedTextField(value, onChange, label = { Text(label) }, singleLine = true, modifier = Modifier.fillMaxWidth(),
        visualTransformation = PasswordVisualTransformation(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
        supportingText = supporting?.let { { Text(it) } })
}

@Composable
private fun ChangePasswordDialog(onClose: () -> Unit) {
    val ctx = LocalContext.current
    var cur by remember { mutableStateOf("") }
    var pw by remember { mutableStateOf("") }
    var pw2 by remember { mutableStateOf("") }
    AccountDialog("Change password", "Save", cur.isNotEmpty() && pw.length >= 6 && pw == pw2, onClose,
        onOk = { Cloud.changePassword(cur, pw).onSuccess { Toast.makeText(ctx, "Password changed. Use it on your iPad too.", Toast.LENGTH_LONG).show() } }) {
        PasswordField("Current password", cur, { cur = it })
        PasswordField("New password", pw, { pw = it }, "At least 6 characters")
        PasswordField("New password again", pw2, { pw2 = it }, if (pw2.isNotEmpty() && pw != pw2) "The passwords don't match" else null)
    }
}

@Composable
private fun ChangeEmailDialog(onClose: () -> Unit) {
    val ctx = LocalContext.current
    var email by remember { mutableStateOf("") }
    var cur by remember { mutableStateOf("") }
    AccountDialog("Change email", "Send link", email.contains('@') && cur.isNotEmpty(), onClose,
        onOk = { Cloud.changeEmail(cur, email.trim()).onSuccess { Toast.makeText(ctx, "Check your new inbox (and the old one) for a confirmation link.", Toast.LENGTH_LONG).show() } }) {
        Text("We'll email a link to the new address. The change happens once you open it. Sign in with the new address afterwards.",
            style = MaterialTheme.typography.bodySmall)
        OutlinedTextField(email, { email = it }, label = { Text("New email") }, singleLine = true, modifier = Modifier.fillMaxWidth(),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email))
        PasswordField("Current password", cur, { cur = it })
    }
}

@Composable
private fun DeleteAccountDialog(onClose: () -> Unit) {
    val ctx = LocalContext.current
    var cur by remember { mutableStateOf("") }
    var word by remember { mutableStateOf("") }
    AccountDialog("Delete account?", "Delete forever", cur.isNotEmpty() && word.trim().equals("DELETE", ignoreCase = true), onClose, danger = true,
        onOk = { Cloud.deleteAccount(cur).onSuccess { Toast.makeText(ctx, "Your cloud account is deleted. Your logs are still on this phone.", Toast.LENGTH_LONG).show() } }) {
        Text("This permanently deletes your account and everything stored in the cloud: synced logs, products, zones, settings, photos and iPad reminders. It can't be undone.",
            style = MaterialTheme.typography.bodySmall)
        Text("Your logs stay on this phone. Make a backup first if you want a copy.",
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        PasswordField("Password", cur, { cur = it })
        OutlinedTextField(word, { word = it }, label = { Text("Type DELETE to confirm") }, singleLine = true, modifier = Modifier.fillMaxWidth())
    }
}

/** The shared product library: how many products it has, and for the owner, a button to publish their own list to it. */
@Composable
fun LibraryCard() {
    if (!CloudConfig.configured) return
    val st by Cloud.state.collectAsStateWithLifecycle()
    if (!st.signedIn) return
    val lib by Cloud.library.collectAsStateWithLifecycle()
    val data by Repo.data.collectAsStateWithLifecycle()
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    var ask by remember { mutableStateOf(false) }
    var working by remember { mutableStateOf(false) }
    val muted = MaterialTheme.colorScheme.onSurfaceVariant
    val mine = data.products.size
    SectionCard(title = "Shared product library", icon = Icons.Filled.Groups, fold = Fold("set-library", "Products everyone using Turf Pilot can pick")) {
        Text(if (lib.items.isNotEmpty()) "${lib.items.size} products shared with everyone using Turf Pilot" else "The shared library is empty.",
            style = MaterialTheme.typography.bodyLarge)
        Text(
            when {
                lib.error != null -> "Couldn't load it: ${lib.error}"
                lib.at > 0 -> "Checked " + java.text.SimpleDateFormat("d MMM h:mm a", java.util.Locale.getDefault()).format(java.util.Date(lib.at))
                else -> "Not loaded yet"
            },
            style = MaterialTheme.typography.bodySmall, color = if (lib.error != null) MaterialTheme.colorScheme.error else muted,
        )
        Spacer(Modifier.height(6.dp))
        Text("Library products show in Logs > Products and when you log an input. Their rates come from the brands' websites, " +
            "so the app asks you to check the label every time one is picked. Copy one to your products to change its rate or price.",
            style = MaterialTheme.typography.bodySmall, color = muted)
        if (lib.owner) {
            Spacer(Modifier.height(10.dp))
            HorizontalDivider()
            Spacer(Modifier.height(10.dp))
            Text("You manage this library", style = MaterialTheme.typography.titleSmall)
            Text("Edit or import your own products first, then publish. Everyone gets your $mine products in place of the current library. " +
                "Their own products and copies aren't touched.", style = MaterialTheme.typography.bodySmall, color = muted)
            Spacer(Modifier.height(8.dp))
            FilledTonalButton(onClick = { ask = true }, enabled = !working && mine > 0) {
                Text(if (working) "Publishing…" else "Publish my products to the library")
            }
        }
    }
    if (ask) AlertDialog(
        onDismissRequest = { ask = false },
        title = { Text("Publish to the shared library?") },
        text = { Text("This replaces the shared library (${lib.items.size} products) with your $mine products. Everyone signed in will see them.") },
        confirmButton = {
            TextButton(onClick = {
                ask = false; working = true
                scope.launch {
                    Cloud.publishLibrary(Repo.data.value.products)
                        .onSuccess { Toast.makeText(ctx, "Shared library updated: $it products", Toast.LENGTH_SHORT).show() }
                        .onFailure { Toast.makeText(ctx, "Couldn't publish: ${it.message}", Toast.LENGTH_LONG).show() }
                    working = false
                }
            }) { Text("Publish") }
        },
        dismissButton = { TextButton(onClick = { ask = false }) { Text("Cancel") } },
    )
}
