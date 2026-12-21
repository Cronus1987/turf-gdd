package com.turfgdd.app.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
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
