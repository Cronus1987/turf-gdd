package com.turfgdd.app

import android.annotation.SuppressLint
import android.os.Bundle
import android.view.View
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView

/** Debug-only harness: which way of hosting the Windy WebView actually draws the map? */
class RadarTestActivity : ComponentActivity() {
    private val radarUrl = "https://embed.windy.com/embed.html?type=map&location=coordinates&zoom=6&overlay=radar&product=radar&level=surface&lat=-32.25&lon=148.6&marker=true"

    @SuppressLint("SetJavaScriptEnabled")
    private fun web(hw: Boolean = false, soft: Boolean = false, pre: Boolean = false) = WebView(this).apply {
        settings.javaScriptEnabled = true
        if (pre) settings.offscreenPreRaster = true
        settings.domStorageEnabled = true
        webViewClient = WebViewClient()
        if (hw) setLayerType(View.LAYER_TYPE_HARDWARE, null)
        if (soft) setLayerType(View.LAYER_TYPE_SOFTWARE, null)
        loadUrl(radarUrl)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        when (intent.getStringExtra("v") ?: "plain") {
            "plain" -> setContentView(web())
            "soft" -> setContentView(web(soft = true))
            "compose" -> setContent { AndroidView({ web() }, Modifier.fillMaxSize()) }
            "card" -> setContent {
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
                    Card { Box(Modifier.fillMaxWidth().height(300.dp)) { AndroidView({ web() }, Modifier.fillMaxSize()) } }
                }
            }
            "framewrap" -> setContent {
                AndroidView({ c -> android.widget.FrameLayout(c).apply { addView(web(), android.view.ViewGroup.LayoutParams(-1, -1)) } }, Modifier.fillMaxSize())
            }
            "cardframe" -> setContent {
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
                    Card { Box(Modifier.fillMaxWidth().height(300.dp)) {
                        AndroidView({ c -> android.widget.FrameLayout(c).apply { addView(web(), android.view.ViewGroup.LayoutParams(-1, -1)) } }, Modifier.fillMaxSize())
                    } }
                }
            }
            "bgframe" -> setContent {
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
                    Column(Modifier.background(androidx.compose.ui.graphics.Color(0xFFEEF2E8), androidx.compose.foundation.shape.RoundedCornerShape(24.dp)).padding(16.dp)) {
                        Box(Modifier.fillMaxWidth().height(300.dp)) {
                            AndroidView({ c -> android.widget.FrameLayout(c).apply { addView(web(), android.view.ViewGroup.LayoutParams(-1, -1)) } }, Modifier.fillMaxSize())
                        }
                    }
                }
            }
            "overlay" -> {
                setContent { Text("compose underneath") }
                addContentView(web(), android.view.ViewGroup.LayoutParams(-1, 900))
            }
            "composepre" -> setContent { AndroidView({ web(pre = true) }, Modifier.fillMaxSize()) }
            "cardpre" -> setContent {
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
                    Card { Box(Modifier.fillMaxWidth().height(300.dp)) { AndroidView({ web(pre = true) }, Modifier.fillMaxSize()) } }
                }
            }
            "cardhw" -> setContent {
                Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
                    Card { Box(Modifier.fillMaxWidth().height(300.dp)) { AndroidView({ web(hw = true) }, Modifier.fillMaxSize()) } }
                }
            }
        }
    }
}
