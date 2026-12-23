package com.turfgdd.app.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.ExpandLess
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter

val dayFmt: DateTimeFormatter = DateTimeFormatter.ofPattern("EEE d MMM")
val longFmt: DateTimeFormatter = DateTimeFormatter.ofPattern("EEE d MMM yyyy")
val shortFmt: DateTimeFormatter = DateTimeFormatter.ofPattern("d MMM")

fun String.toDate(): LocalDate = LocalDate.parse(this)
fun LocalDate.pretty(): String = format(if (year == LocalDate.now().year) dayFmt else longFmt)

fun num(v: Double, maxDp: Int = 2): String {
    if (v == Math.floor(v) && !v.isInfinite()) return v.toLong().toString()
    val s = "%.${maxDp}f".format(java.util.Locale.US, v) // a decimal point whatever the phone's language, because [parseNum] reads it back
    // Only trim zeros after a decimal point, or 30 becomes "3" and 20 becomes "2".
    return (if ('.' in s) s.trimEnd('0').trimEnd('.') else s).let { if (it == "-0") "0" else it }
}

private val thousands = Regex("""[1-9]\d{0,2}(,\d{3})+(\.\d+)?""")
/** A number someone typed: a comma is a decimal point, unless it groups thousands (1,200). Null when it isn't a number. */
fun parseNum(s: String): Double? {
    val t = s.trim()
    return (if (thousands.matches(t)) t.replace(",", "") else t.replace(',', '.')).toDoubleOrNull()?.takeIf { it.isFinite() }
}

fun relDays(d: LocalDate, today: LocalDate = LocalDate.now()): String {
    val n = java.time.temporal.ChronoUnit.DAYS.between(today, d)
    return when {
        n == 0L -> "today"
        n == 1L -> "tomorrow"
        n == -1L -> "yesterday"
        n > 0 -> "in $n days"
        else -> "${-n} days ago"
    }
}

/** The date and hour now. The app keeps it going, so nothing shows yesterday's jobs or a spray window that has passed. */
val LocalNow = compositionLocalOf { hourNow() }
fun hourNow(): java.time.LocalDateTime = java.time.LocalDateTime.now().truncatedTo(java.time.temporal.ChronoUnit.HOURS)

/** Room for two columns: a tablet held sideways, or a phone opened out. */
@Composable
fun wideLayout(): Boolean = androidx.compose.ui.platform.LocalConfiguration.current.run { screenWidthDp >= 840 && screenHeightDp >= 480 }

/** The menu goes down the side when there is room for two columns, and on a phone held sideways, where a bar takes too much height. */
@Composable
fun sideMenu(): Boolean = wideLayout() || androidx.compose.ui.platform.LocalConfiguration.current.run { screenHeightDp < 480 && screenWidthDp > screenHeightDp }

/** Inside this, cards that fold show open and without the arrow: Settings on a wide screen shows one at a time. */
val LocalUnfolded = compositionLocalOf { false }

/** For forms: a stray tap beside the dialog doesn't close it and lose what was typed. */
val FormDialog = androidx.compose.ui.window.DialogProperties(dismissOnClickOutside = false)

/**
 * Makes a [SectionCard] fold to one line, [summary], with a tap on its heading. [key] = the name this phone remembers it
 * by, [folded] = starts folded.
 */
class Fold(val key: String, val summary: String? = null, val folded: Boolean = true, val color: Color? = null)

/** Whether a folding card is open, remembered on this phone. */
@Composable
fun rememberFold(fold: Fold): MutableState<Boolean> {
    val prefs = androidx.compose.ui.platform.LocalContext.current.getSharedPreferences("folds", android.content.Context.MODE_PRIVATE)
    val open = remember(fold.key) { mutableStateOf(prefs.getBoolean(fold.key, !fold.folded)) }
    return remember(open) {
        object : MutableState<Boolean> by open {
            override var value: Boolean
                get() = open.value
                set(v) { open.value = v; prefs.edit().putBoolean(fold.key, v).apply() }
        }
    }
}

/** The heading of a folding card: the title, and the summary while it's folded. A tap opens or folds it. */
@Composable
fun FoldHeading(title: String, icon: ImageVector?, action: (@Composable () -> Unit)?, fold: Fold, open: Boolean, onToggle: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clickable(onClickLabel = if (open) "Fold" else "Open", role = androidx.compose.ui.semantics.Role.Button, onClick = onToggle)
            .heightIn(min = 52.dp).padding(horizontal = 16.dp, vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) {
            Icon(icon, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(8.dp))
        }
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium)
            if (!open && !fold.summary.isNullOrEmpty()) Text(fold.summary, style = MaterialTheme.typography.bodySmall,
                color = fold.color ?: MaterialTheme.colorScheme.onSurfaceVariant)
        }
        if (open) action?.invoke()
        Icon(if (open) Icons.Filled.ExpandLess else Icons.Filled.ExpandMore, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun FoldingCard(modifier: Modifier, title: String, icon: ImageVector?, action: (@Composable () -> Unit)?, container: Color, fold: Fold,
                        content: @Composable ColumnScope.() -> Unit) {
    var open by rememberFold(fold)
    Card(modifier.fillMaxWidth(), shape = RoundedCornerShape(24.dp), colors = CardDefaults.cardColors(containerColor = container)) {
        FoldHeading(title, icon, action, fold, open) { open = !open }
        if (open) Column(Modifier.padding(start = 16.dp, end = 16.dp, bottom = 16.dp)) { content() }
    }
}

@Composable
fun SectionCard(
    modifier: Modifier = Modifier,
    title: String? = null,
    icon: ImageVector? = null,
    action: (@Composable () -> Unit)? = null,
    container: Color = MaterialTheme.colorScheme.surfaceContainerLow,
    fold: Fold? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    if (fold != null && !LocalUnfolded.current) {
        FoldingCard(modifier, title.orEmpty(), icon, action, container, fold, content)
        return
    }
    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
        colors = CardDefaults.cardColors(containerColor = container),
    ) {
        Column(Modifier.padding(16.dp)) {
            if (title != null) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (icon != null) {
                        Icon(icon, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
                        Spacer(Modifier.width(8.dp))
                    }
                    Text(title, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                    action?.invoke()
                }
                Spacer(Modifier.height(12.dp))
            }
            content()
        }
    }
}

@Composable
fun DateField(label: String, date: LocalDate?, onChange: (LocalDate) -> Unit, modifier: Modifier = Modifier) {
    var open by remember { mutableStateOf(false) }
    Box(modifier) {
        OutlinedTextField(
            value = date?.format(longFmt).orEmpty(), onValueChange = {}, readOnly = true,
            label = { Text(label) },
            trailingIcon = { Icon(Icons.Filled.CalendarMonth, null) },
            modifier = Modifier.fillMaxWidth(),
        )
        // transparent overlay to catch taps (read-only text fields swallow clicks)
        Box(
            Modifier.matchParentSize().clickable(
                interactionSource = remember { MutableInteractionSource() }, indication = null
            ) { open = true }
        )
    }
    if (open) {
        val state = rememberDatePickerState(
            initialSelectedDateMillis = (date ?: LocalDate.now()).atStartOfDay().toInstant(ZoneOffset.UTC).toEpochMilli()
        )
        DatePickerDialog(
            onDismissRequest = { open = false },
            confirmButton = {
                TextButton(onClick = {
                    state.selectedDateMillis?.let { onChange(Instant.ofEpochMilli(it).atZone(ZoneOffset.UTC).toLocalDate()) }
                    open = false
                }) { Text("OK") }
            },
            dismissButton = { TextButton(onClick = { open = false }) { Text("Cancel") } },
        ) { DatePicker(state = state) }
    }
}

@Composable
fun NumberField(
    label: String, value: String, onChange: (String) -> Unit, modifier: Modifier = Modifier,
    suffix: String? = null, supporting: String? = null, decimal: Boolean = true,
    error: Boolean = false, keyboardActions: androidx.compose.foundation.text.KeyboardActions = androidx.compose.foundation.text.KeyboardActions.Default,
) {
    val bad = value.isNotBlank() && parseNum(value) == null
    OutlinedTextField(
        value = value,
        onValueChange = onChange,
        label = { Text(label) },
        singleLine = true,
        isError = bad || error,
        suffix = suffix?.let { { Text(it) } },
        supportingText = supporting?.let { { Text(it) } },
        keyboardOptions = KeyboardOptions(keyboardType = if (decimal) KeyboardType.Decimal else KeyboardType.Number),
        keyboardActions = keyboardActions,
        modifier = modifier.fillMaxWidth(),
    )
}

@Composable
fun StatTile(label: String, value: String, sub: String?, icon: ImageVector, tint: Color, modifier: Modifier = Modifier) {
    Card(
        modifier = modifier,
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow),
    ) {
        Column(Modifier.padding(14.dp)) {
            Icon(icon, null, tint = tint, modifier = Modifier.size(22.dp))
            Spacer(Modifier.height(8.dp))
            Text(value, style = MaterialTheme.typography.titleLarge)
            Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            if (sub != null) Text(sub, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
fun SourceBadge(text: String, color: Color) {
    Surface(color = color.copy(alpha = 0.15f), shape = RoundedCornerShape(8.dp)) {
        Text(text, color = color, style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp))
    }
}

@Composable
fun ConfirmDelete(what: String, onConfirm: () -> Unit, onDismiss: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Delete $what?") },
        text = { Text("This can't be undone.") },
        confirmButton = { TextButton(onClick = { onConfirm(); onDismiss() }) { Text("Delete") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel") } },
    )
}

@Composable
fun EmptyState(icon: ImageVector, title: String, body: String) {
    Column(
        Modifier.fillMaxWidth().padding(vertical = 48.dp, horizontal = 24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Icon(icon, null, modifier = Modifier.size(48.dp), tint = MaterialTheme.colorScheme.outline)
        Spacer(Modifier.height(12.dp))
        Text(title, style = MaterialTheme.typography.titleMedium)
        Spacer(Modifier.height(4.dp))
        Text(body, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}
