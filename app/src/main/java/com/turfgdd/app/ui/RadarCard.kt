package com.turfgdd.app.ui

import android.annotation.SuppressLint
import android.content.Intent
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Fullscreen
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
 * The Windy embed is loaded inside an iframe on a tiny local page (like the iPad web app does),
 * and the rounded corners are done in that page. In 2.9 the WebView loaded Windy directly and was
 * clipped from Compose, and on Keith's phone the map layer stayed grey while Windy's buttons showed.
 */
private fun wrapperHtml(url: String, cornerPx: Int): String =
    "<!DOCTYPE html><html><head><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">" +
        "<style>html,body{margin:0;height:100%;overflow:hidden;background:transparent}" +
        "div{height:100%;border-radius:${cornerPx}px;overflow:hidden;background:#888}" +
        "iframe{border:0;width:100%;height:100%;display:block}</style></head>" +
        "<body><div><iframe src=\"${url.replace("&", "&amp;")}\" allow=\"fullscreen\" title=\"Windy rain radar\"></iframe></div></body></html>"

/** Same origin the iPad web app embeds Windy from. */
private const val WRAPPER_BASE = "https://turf-pilot-dlg.netlify.app/"

@SuppressLint("SetJavaScriptEnabled", "ClickableViewAccessibility")
@Composable
private fun WindyWebView(url: String, modifier: Modifier, cornerPx: Int = 16) {
    val key = "$cornerPx|$url"
    AndroidView(
        modifier = modifier,
        factory = { ctx ->
            WebView(ctx).apply {
                settings.javaScriptEnabled = true
                settings.domStorageEnabled = true
                android.webkit.CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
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
                setBackgroundColor(android.graphics.Color.TRANSPARENT)
                tag = key
                loadDataWithBaseURL(WRAPPER_BASE, wrapperHtml(url, cornerPx), "text/html", "utf-8", null)
            }
        },
        update = {
            if (it.tag != key) {
                it.tag = key
                it.loadDataWithBaseURL(WRAPPER_BASE, wrapperHtml(url, cornerPx), "text/html", "utf-8", null)
            }
        },
    )
}

@Composable
fun RadarCard(lat: Double, lon: Double, place: String) {
    var full by remember { mutableStateOf(false) }
    SectionCard(
        title = "Rain radar", icon = Icons.Filled.Radar,
        action = { IconButton(onClick = { full = true }) { Icon(Icons.Filled.Fullscreen, "Full screen") } },
    ) {
        BoxWithConstraints(Modifier.fillMaxWidth().height(300.dp)) {
            val zoom = radarZoom(lat, minOf(maxWidth.value, maxHeight.value))
            WindyWebView(windyRadarUrl(lat, lon, zoom), Modifier.fillMaxSize())
        }
        Spacer(Modifier.height(6.dp))
        Text("Live radar from Windy, centred on $place (about 250 km each way). Press play to see the last few hours.",
            style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
    if (full) {
        Dialog(onDismissRequest = { full = false }, properties = DialogProperties(usePlatformDefaultWidth = false)) {
            Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.surface) {
                Column(Modifier.fillMaxSize().systemBarsPadding()) {
                    Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text("Rain radar", style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                        IconButton(onClick = { full = false }) { Icon(Icons.Filled.Close, "Close") }
                    }
                    BoxWithConstraints(Modifier.fillMaxWidth().weight(1f)) {
                        val zoom = radarZoom(lat, minOf(maxWidth.value, maxHeight.value))
                        WindyWebView(windyRadarUrl(lat, lon, zoom), Modifier.fillMaxSize(), cornerPx = 0)
                    }
                }
            }
        }
    }
}
