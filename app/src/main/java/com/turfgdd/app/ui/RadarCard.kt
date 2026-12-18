package com.turfgdd.app.ui

import android.annotation.SuppressLint
import android.content.Intent
import android.view.ViewGroup
import android.widget.FrameLayout
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Fullscreen
import androidx.compose.material.icons.filled.OpenInBrowser
import androidx.compose.material.icons.filled.Radar
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.ln

/** Radius (km) the radar should show around the location, in every direction. */
private const val RADAR_RADIUS_KM = 250.0

/**
 * Largest whole Windy zoom at which a map of [minDp] (its shorter side) still shows
 * [RADAR_RADIUS_KM] each way from the centre. Windy only takes whole zoom steps.
 */
fun radarZoom(lat: Double, minDp: Float): Int {
    val metresPerPxAtZ0 = 156543.03 * cos(lat * PI / 180)
    val z = ln(metresPerPxAtZ0 * minDp / (RADAR_RADIUS_KM * 2000)) / ln(2.0)
    return floor(z).toInt().coerceIn(3, 11)
}

fun windyRadarUrl(lat: Double, lon: Double, zoom: Int): String =
    "https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=mm&metricTemp=%C2%B0C" +
        "&metricWind=km%2Fh&zoom=$zoom&overlay=radar&product=radar&level=surface" +
        "&lat=$lat&lon=$lon&detailLat=$lat&detailLon=$lon&marker=true&message=true"

/**
 * Windy's map is drawn with GPU layers (WebGL and composited tiles). When Compose hosts a WebView
 * directly in AndroidView, those layers never reach the screen: Windy's buttons show but the map is
 * grey (2.9 and 2.9.1 on Keith's phone, reproduced on an emulator). Putting the WebView inside a
 * plain FrameLayout, so it is drawn like a normal Android view, fixes it.
 */
@SuppressLint("SetJavaScriptEnabled", "ClickableViewAccessibility")
@Composable
private fun WindyWebView(url: String, modifier: Modifier) {
    AndroidView(
        modifier = modifier,
        factory = { ctx ->
            val web = WebView(ctx).apply {
                settings.javaScriptEnabled = true
                settings.domStorageEnabled = true
                webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                        // Keep the map in the card; open any other link in the browser.
                        if (!request.isForMainFrame) return false
                        val host = request.url.host ?: return false
                        if (host == "windy.com" || host.endsWith(".windy.com")) return false
                        runCatching { ctx.startActivity(Intent(Intent.ACTION_VIEW, request.url)) }
                        return true
                    }
                }
                // Let drags and pinches move the map instead of scrolling Home.
                setOnTouchListener { v, _ -> v.parent?.requestDisallowInterceptTouchEvent(true); false }
                tag = url
                loadUrl(url)
            }
            FrameLayout(ctx).apply { addView(web, ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)) }
        },
        update = { frame ->
            val web = frame.getChildAt(0) as WebView
            if (web.tag != url) { web.tag = url; web.loadUrl(url) }
        },
    )
}

@Composable
fun RadarCard(lat: Double, lon: Double, place: String) {
    var full by remember { mutableStateOf(false) }
    val ctx = androidx.compose.ui.platform.LocalContext.current
    // Not a SectionCard: a Card clips its content on a graphics layer, which hides the WebView's
    // map layers again. A shaped background looks the same without clipping.
    Column(
        Modifier.fillMaxWidth()
            .background(MaterialTheme.colorScheme.surfaceContainerLow, RoundedCornerShape(24.dp))
            .padding(16.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Filled.Radar, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(8.dp))
            Text("Rain radar", style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
            IconButton(onClick = { full = true }) { Icon(Icons.Filled.Fullscreen, "Full screen") }
        }
        Spacer(Modifier.height(12.dp))
        BoxWithConstraints(Modifier.fillMaxWidth().height(300.dp)) {
            val zoom = radarZoom(lat, minOf(maxWidth.value, maxHeight.value))
            WindyWebView(windyRadarUrl(lat, lon, zoom), Modifier.fillMaxSize())
        }
        Spacer(Modifier.height(6.dp))
        Text("Live radar from Windy, centred on $place (about 250 km each way). Press play to see the last few hours.",
            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
    if (full) {
        Dialog(onDismissRequest = { full = false }, properties = DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = false)) {
            Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.surface) {
                Column(Modifier.fillMaxSize().systemBarsPadding()) {
                    Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text("Rain radar", style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                        IconButton(onClick = {
                            // Fallback: the same radar in the phone's browser, which draws Windy's map fine.
                            runCatching { ctx.startActivity(Intent(Intent.ACTION_VIEW,
                                android.net.Uri.parse("https://www.windy.com/-Weather-radar-radar?radar,$lat,$lon,7"))) }
                        }) { Icon(Icons.Filled.OpenInBrowser, "Open in browser") }
                        IconButton(onClick = { full = false }) { Icon(Icons.Filled.Close, "Close") }
                    }
                    BoxWithConstraints(Modifier.fillMaxWidth().weight(1f)) {
                        val zoom = radarZoom(lat, minOf(maxWidth.value, maxHeight.value))
                        WindyWebView(windyRadarUrl(lat, lon, zoom), Modifier.fillMaxSize())
                    }
                }
            }
        }
    }
}
