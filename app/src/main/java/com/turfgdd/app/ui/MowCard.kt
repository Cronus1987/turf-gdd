package com.turfgdd.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ContentCut
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.turfgdd.app.data.AppData
import com.turfgdd.app.data.WeatherCache
import com.turfgdd.app.gdd.Engine
import com.turfgdd.app.gdd.MowPlan
import com.turfgdd.app.gdd.MowStress
import com.turfgdd.app.gdd.Src
import com.turfgdd.app.gdd.mowFrequencyText
import com.turfgdd.app.gdd.mowPlans
import com.turfgdd.app.gdd.stressText
import java.time.LocalDate

/** Home "Mowing" card: one line per zone with the next mow day, cut height and how often to mow right now. */
@Composable
fun MowCard(allData: AppData, wx: WeatherCache?, engine: Engine) {
    val plans = remember(allData, wx) { engine.mowPlans(allData) }
    val today = engine.today
    val multi = allData.multiZone
    SectionCard(title = "Mowing", icon = Icons.Filled.ContentCut) {
        plans.forEachIndexed { i, (z, p) ->
            Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                if (multi) {
                    Box(Modifier.size(10.dp).clip(CircleShape).background(ZoneColors[i % ZoneColors.size]))
                    Spacer(Modifier.width(8.dp))
                }
                Column(Modifier.weight(1f)) {
                    Text((if (multi) "${z.name}: " else "") + mowHeadline(p, today), style = MaterialTheme.typography.bodyLarge,
                        fontWeight = if (p.due(today)) FontWeight.SemiBold else null,
                        color = if (p.due(today)) Palette.warn else MaterialTheme.colorScheme.onSurface,
                        maxLines = 2, overflow = TextOverflow.Ellipsis)
                    Text(mowDetail(p), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Spacer(Modifier.width(8.dp))
                Column(horizontalAlignment = Alignment.End) {
                    Text("${num(p.raiseToMm ?: p.targetMm, 0)} mm", style = MaterialTheme.typography.titleMedium)
                    Text(if (p.raiseToMm != null) "raised" else "cut height", style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        plans.firstOrNull { it.second.stress != MowStress.NONE }?.let { (_, p) ->
            Spacer(Modifier.height(4.dp))
            Text("${stressText(p.stress)}. Raise the cut by about 20% this week.", style = MaterialTheme.typography.labelSmall, color = Palette.warn)
        }
    }
}

fun mowHeadline(p: MowPlan, today: LocalDate): String {
    val next = p.next
    return when {
        p.last == null -> "Log a mow to start the guide"
        next == null -> "No mow needed for a while"
        !next.isAfter(today) -> "Mow now" + (p.heightNowMm?.let { ", about ${num(it, 0)} mm tall" } ?: "")
        else -> "Mow ${next.format(java.time.format.DateTimeFormatter.ofPattern("EEE"))} (${relDays(next, today)})" +
            if (p.nextSrc == Src.NORMAL) " (climate avg)" else ""
    }
}

fun mowDetail(p: MowPlan): String {
    val freq = mowFrequencyText(p.intervalDays).replaceFirstChar { it.uppercase() } + " right now"
    val guide = "${p.profile.grass} ${p.profile.rangeText}"
    val lastCut = p.last?.heightMm?.takeIf { kotlin.math.abs(it - p.targetMm) >= 3 }?.let { " · last cut ${num(it, 0)} mm" } ?: ""
    return "$freq · $guide$lastCut"
}
