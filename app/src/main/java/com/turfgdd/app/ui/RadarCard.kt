package com.turfgdd.app.ui

import android.annotation.SuppressLint
import android.content.Intent
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.layout.*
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
private fun WindyWebView(url: String, modifier: Modifier, cornerPx: Int = 16, diag: RadarDiag? = null) {
    val key = "$cornerPx|$url"
    AndroidView(
        modifier = modifier,
        factory = { ctx ->
            WebView(ctx).apply {
                settings.javaScriptEnabled = true
                settings.domStorageEnabled = true
                // Compose hosts this WebView in a way that makes it think it is off screen, so it
                // skipped drawing Windy's map layers (grey map). Pre-raster draws them regardless.
                settings.offscreenPreRaster = true
                android.webkit.CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
                webChromeClient = object : WebChromeClient() {
                    override fun onConsoleMessage(m: ConsoleMessage): Boolean {
                        if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) diag?.add("JS: " + m.message().take(140))
                        return true
                    }
                }
                webViewClient = object : WebViewClient() {
                    override fun onPageFinished(view: WebView, url: String?) {
                        view.evaluateJavascript(
                            "(function(){var c=document.createElement('canvas');var g=c.getContext('webgl2')||c.getContext('webgl');" +
                                "if(!g)return 'none';var d=g.getExtension('WEBGL_debug_renderer_info');" +
                                "return (c.getContext('webgl2')?'webgl2':'webgl')+(d?' '+g.getParameter(d.UNMASKED_RENDERER_WEBGL):'')})()",
                        ) { r -> diag?.webgl?.value = r?.trim('"') }
                    }
                    override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
                        if (response.statusCode >= 400) diag?.add("HTTP ${response.statusCode} ${request.url.host}${request.url.path?.take(40) ?: ""}")
                    }
                    override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                        diag?.add("Load failed (${error.description}) ${request.url.host}${request.url.path?.take(40) ?: ""}")
                    }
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
                loadUrl(url)
            }
        },
        update = {
            if (it.tag != key) {
                it.tag = key
                it.loadUrl(url)
            }
        },
    )
}

/** Temporary check (2.9.1) to find out why the Windy map shows grey on Android. Remove once the radar is confirmed working. */
class RadarDiag {
    val webgl = mutableStateOf<String?>(null)
    val problems = mutableStateListOf<String>()
    fun add(s: String) { if (problems.size < 20 && s !in problems) problems.add(s) }
}

@Composable
private fun RadarDiagText(d: RadarDiag) {
    val gl = d.webgl.value
    if (gl == null && d.problems.isEmpty()) return
    if (gl != null && gl != "none" && d.problems.isEmpty()) {
        Text("Radar check: WebGL OK ($gl), no load errors.", style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant)
        return
    }
    Text("Radar check: WebGL ${gl ?: "?"}; ${d.problems.size} problem(s)" +
        d.problems.take(6).joinToString("") { "\n• $it" },
        style = MaterialTheme.typography.labelSmall, color = Palette.danger)
}

@Composable
fun RadarCard(lat: Double, lon: Double, place: String) {
    var full by remember { mutableStateOf(false) }
    val diag = remember { RadarDiag() }
    val ctx = androidx.compose.ui.platform.LocalContext.current
    SectionCard(
        title = "Rain radar", icon = Icons.Filled.Radar,
        action = { IconButton(onClick = { full = true }) { Icon(Icons.Filled.Fullscreen, "Full screen") } },
    ) {
        BoxWithConstraints(Modifier.fillMaxWidth().height(300.dp)) {
            val zoom = radarZoom(lat, minOf(maxWidth.value, maxHeight.value))
            WindyWebView(windyRadarUrl(lat, lon, zoom), Modifier.fillMaxSize(), diag = diag)
        }
        Spacer(Modifier.height(6.dp))
        RadarDiagText(diag)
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
                        WindyWebView(windyRadarUrl(lat, lon, zoom), Modifier.fillMaxSize(), cornerPx = 0)
                    }
                }
            }
        }
    }
}
