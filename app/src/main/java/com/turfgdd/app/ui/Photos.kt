package com.turfgdd.app.ui

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AddPhotoAlternate
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.PhotoCamera
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.content.FileProvider
import com.turfgdd.app.data.Storage
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File

@Composable
fun PhotoThumb(name: String, size: Dp, modifier: Modifier = Modifier, maxPx: Int = 400, onClick: (() -> Unit)? = null) {
    val ctx = LocalContext.current
    val bmp by produceState<ImageBitmap?>(null, name, maxPx) {
        value = withContext(Dispatchers.IO) { Storage.loadThumb(ctx, name, maxPx)?.asImageBitmap() }
    }
    Box(
        modifier.size(size).clip(RoundedCornerShape(12.dp)).background(MaterialTheme.colorScheme.surfaceVariant)
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier)
    ) {
        bmp?.let { Image(it, null, Modifier.fillMaxSize(), contentScale = ContentScale.Crop) }
    }
}

@Composable
fun PhotoStrip(photos: List<String>, size: Dp = 64.dp) {
    if (photos.isEmpty()) return
    var view by remember { mutableStateOf<String?>(null) }
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        photos.forEach { p -> PhotoThumb(p, size) { view = p } }
    }
    view?.let { PhotoViewer(it) { view = null } }
}

@Composable
fun PhotoViewer(name: String, onDismiss: () -> Unit) {
    Dialog(onDismissRequest = onDismiss, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Box(Modifier.fillMaxSize().background(Color.Black).clickable(onClick = onDismiss), contentAlignment = Alignment.Center) {
            val ctx = LocalContext.current
            val bmp by produceState<ImageBitmap?>(null, name) {
                value = withContext(Dispatchers.IO) { Storage.loadThumb(ctx, name, 2000)?.asImageBitmap() }
            }
            bmp?.let { Image(it, null, Modifier.fillMaxWidth(), contentScale = ContentScale.Fit) }
            IconButton(onClick = onDismiss, modifier = Modifier.align(Alignment.TopEnd).padding(16.dp)) {
                Icon(Icons.Filled.Close, "Close", tint = Color.White)
            }
        }
    }
}

/** Tells the form around a photo picker how many photos are still being added (+1, -1), so Save waits for them. */
val LocalPhotoBusy = compositionLocalOf<(Int) -> Unit> { {} }

/** Editable photo list for entry dialogs: gallery picker + camera. */
@Composable
fun PhotoEditor(photos: List<String>, onChange: (List<String>) -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val form = LocalPhotoBusy.current
    var adding by remember { mutableIntStateOf(0) }
    val latest = remember { arrayOf(photos) }
    SideEffect { latest[0] = photos }
    fun change(l: List<String>) { latest[0] = l; onChange(l) } // two can finish before the form is drawn again
    fun add(uri: Uri) {
        adding++; form(1)
        scope.launch {
            try {
                val n = withContext(Dispatchers.IO) { Storage.importPhoto(ctx, uri) }
                if (n != null) change(latest[0] + n) else android.widget.Toast.makeText(ctx, "Couldn't add that photo", android.widget.Toast.LENGTH_LONG).show()
            } finally { adding--; form(-1) }
        }
    }
    val pick = rememberLauncherForActivityResult(ActivityResultContracts.PickMultipleVisualMedia(6)) { uris -> uris.forEach { add(it) } }
    var camUri by androidx.compose.runtime.saveable.rememberSaveable { mutableStateOf<Uri?>(null) }
    val camera = rememberLauncherForActivityResult(ActivityResultContracts.TakePicture()) { ok -> if (ok) camUri?.let { add(it) } }

    Text("Photos", style = MaterialTheme.typography.labelLarge)
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically) {
        photos.forEach { p ->
            Box {
                PhotoThumb(p, 64.dp)
                Box(Modifier.align(Alignment.TopEnd).padding(2.dp).size(22.dp).clip(CircleShape).background(Color(0x99000000))
                    .clickable { change(latest[0] - p) }, contentAlignment = Alignment.Center) {
                    Icon(Icons.Filled.Close, "Remove", tint = Color.White, modifier = Modifier.size(14.dp))
                }
            }
        }
        if (adding > 0) CircularProgressIndicator(Modifier.size(24.dp), strokeWidth = 2.dp)
        FilledTonalIconButton(onClick = {
            pick.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
        }) { Icon(Icons.Filled.AddPhotoAlternate, "Add from gallery") }
        FilledTonalIconButton(onClick = {
            val dir = File(ctx.cacheDir, "camera").apply { mkdirs() }
            val f = File(dir, "cam_${System.currentTimeMillis()}.jpg")
            val u = FileProvider.getUriForFile(ctx, ctx.packageName + ".files", f)
            camUri = u
            camera.launch(u)
        }) { Icon(Icons.Filled.PhotoCamera, "Take photo") }
    }
}
