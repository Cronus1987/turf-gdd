package com.turfgdd.app.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.*
import androidx.compose.runtime.*
import kotlinx.coroutines.launch
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

/** How serious an alert is. The colours match the spray traffic light. */
enum class AlertLevel(val color: Color) {
    INFO(Color(0xFF1E88E5)),
    CAUTION(Color(0xFFF9A825)),
    WARNING(Color(0xFFD84315)),
}

/** Tinted alert box with an icon, a bold title and an optional body. Shared by Home cards and log dialogs. */
@Composable
fun AlertBanner(
    level: AlertLevel,
    title: String,
    body: String? = null,
    icon: ImageVector = Icons.Filled.Warning,
    iconTint: Color = level.color,
    modifier: Modifier = Modifier,
) {
    Surface(
        modifier.fillMaxWidth(), shape = RoundedCornerShape(12.dp),
        color = level.color.copy(alpha = 0.14f), border = BorderStroke(1.5.dp, level.color.copy(alpha = 0.7f)),
    ) {
        Row(Modifier.padding(horizontal = 12.dp, vertical = 10.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Icon(icon, null, tint = iconTint, modifier = Modifier.size(22.dp))
            Column {
                Text(title, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                if (body != null) Text(body, style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}

/** The weekly backup is on but hasn't worked for over 10 days. */
fun com.turfgdd.app.data.Settings.backupLate(now: Long = System.currentTimeMillis()): Boolean =
    com.turfgdd.app.gdd.backupOverdue(autoBackup && backupTreeUri.isNotBlank(), lastAutoBackup, now)

/** Says since when the weekly backup hasn't worked, with a button to try it now. */
@Composable
fun BackupWarning(s: com.turfgdd.app.data.Settings) {
    val ctx = androidx.compose.ui.platform.LocalContext.current
    val scope = androidx.compose.runtime.rememberCoroutineScope()
    var busy by androidx.compose.runtime.remember { androidx.compose.runtime.mutableStateOf(false) }
    Column {
        AlertBanner(AlertLevel.CAUTION, "The weekly backup has stopped working",
            (if (s.lastAutoBackup > 0) "The last one was on ${java.text.SimpleDateFormat("d MMM", java.util.Locale.getDefault()).format(java.util.Date(s.lastAutoBackup))}." else "None has been saved yet.") +
                " If Back up now fails, choose the folder again in Settings › Backup.")
        TextButton(onClick = {
            busy = true
            scope.launch {
            val r = kotlinx.coroutines.withContext(kotlinx.coroutines.Dispatchers.IO) { com.turfgdd.app.data.Storage.autoBackup(ctx) }
            busy = false
            android.widget.Toast.makeText(ctx, if (r.isSuccess) "Backed up" else "Backup failed: ${r.exceptionOrNull()?.message}", android.widget.Toast.LENGTH_LONG).show()
            }
        }, enabled = !busy) { Text("Back up now") }
    }
}
