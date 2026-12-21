package br.com.mercavilo.mobile

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.File
import java.net.URL
import javax.net.ssl.HttpsURLConnection
import java.security.MessageDigest
import java.util.concurrent.Executors

class MercaviloUpdatePackage : ReactPackage {
    override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
        listOf(MercaviloUpdater(context))
    override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}

class MercaviloUpdater(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    private val executor = Executors.newSingleThreadExecutor()
    override fun getName() = "MercaviloUpdater"

    @ReactMethod
    fun install(version: String, promise: Promise) {
        executor.execute {
            val directory = File(context.cacheDir, "updates")
            val apk = File(directory, "mercavilo.apk")
            try {
                require(Regex("[0-9]+\\.[0-9]+\\.[0-9]+").matches(version))
                if (Build.VERSION.SDK_INT >= 26 && !context.packageManager.canRequestPackageInstalls()) {
                    val intent = Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + context.packageName))
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    context.startActivity(intent)
                    promise.reject("PERMISSION", "Autorize a instalação e tente novamente.")
                    return@execute
                }
                directory.mkdirs()
                apk.delete()
                val base = "https://github.com/pethersonzada/mercavilo-mobile/releases/download/v" + version + "/mercavilo.apk"
                val checksum = connection(base + ".sha256")
                val expected = try {
                    checksum.inputStream.use { String(it.readBytesLimited(), Charsets.UTF_8).trim().split(Regex("\\s+")).first() }
                } finally { checksum.disconnect() }
                require(Regex("[a-fA-F0-9]{64}").matches(expected))
                val download = connection(base)
                val digest = MessageDigest.getInstance("SHA-256")
                try {
                    val total = download.contentLengthLong
                    var count = 0L
                    var last = -1
                    download.inputStream.use { input ->
                        apk.outputStream().use { output ->
                            val buffer = ByteArray(65536)
                            while (true) {
                                val n = input.read(buffer)
                                if (n < 0) break
                                count += n
                                require(count <= 500L * 1024 * 1024)
                                digest.update(buffer, 0, n)
                                output.write(buffer, 0, n)
                                val progress = if (total > 0) (count * 100 / total).toInt().coerceIn(0, 100) else -1
                                if (progress != last) {
                                    last = progress
                                    context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                                        .emit("MercaviloUpdateProgress", progress)
                                }
                            }
                        }
                    }
                } finally { download.disconnect() }
                require(digest.digest().joinToString("") { "%02x".format(it) }.equals(expected, true))
                val pm = context.packageManager
                @Suppress("DEPRECATION")
                val archive = pm.getPackageArchiveInfo(apk.absolutePath, 0) ?: error("APK inválido")
                @Suppress("DEPRECATION")
                val installed = pm.getPackageInfo(context.packageName, 0)
                require(archive.packageName == context.packageName && archive.versionName == version)
                @Suppress("DEPRECATION")
                require(archive.versionCode > installed.versionCode)
                val uri = FileProvider.getUriForFile(context, context.packageName + ".updates", apk)
                val intent = Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                context.startActivity(intent)
                promise.resolve(null)
            } catch (e: Exception) {
                apk.delete()
                promise.reject("UPDATE_FAILED", "Não foi possível verificar ou instalar o APK.")
            }
        }
    }

    private fun java.io.InputStream.readBytesLimited(): ByteArray {
        val output = java.io.ByteArrayOutputStream()
        val buffer = ByteArray(256)
        while (true) {
            val count = read(buffer)
            if (count < 0) break
            require(output.size() + count <= 1024)
            output.write(buffer, 0, count)
        }
        return output.toByteArray()
    }

    private fun connection(address: String): HttpsURLConnection {
        val conn = URL(address).openConnection() as HttpsURLConnection
        conn.connectTimeout = 15000
        conn.readTimeout = 30000
        conn.instanceFollowRedirects = true
        if (conn.responseCode != 200) {
            conn.disconnect()
            error("Download indisponível")
        }
        return conn
    }
}
