package br.com.mercavilo.mobile

import android.content.Intent
import android.content.pm.PackageManager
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
import java.util.concurrent.atomic.AtomicBoolean

class MercaviloUpdatePackage : ReactPackage {
    override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
        listOf(MercaviloUpdater(context))
    override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}

class MercaviloUpdater(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    private val executor = Executors.newSingleThreadExecutor()
    private val installing = AtomicBoolean(false)
    override fun getName() = "MercaviloUpdater"

    @ReactMethod
    fun install(version: String, promise: Promise) {
        if (!installing.compareAndSet(false, true)) {
            promise.reject("UPDATE_BUSY", "Já existe uma atualização em andamento.")
            return
        }
        executor.execute {
            val directory = File(context.cacheDir, "updates")
            val apk = File(directory, "mercavilo.apk")
            try {
                require(Regex("[0-9]+\\.[0-9]+\\.[0-9]+").matches(version)) { "Versão da atualização inválida." }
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
                require(Regex("[a-fA-F0-9]{64}").matches(expected)) { "Checksum da atualização inválido." }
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
                                require(count <= 500L * 1024 * 1024) { "APK maior que o limite permitido." }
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
                    require(total <= 0 || count == total) { "Download incompleto. Tente novamente." }
                } finally { download.disconnect() }
                require(digest.digest().joinToString("") { "%02x".format(it) }.equals(expected, true)) { "Integridade do APK inválida." }
                val pm = context.packageManager
                @Suppress("DEPRECATION")
                val archive = pm.getPackageArchiveInfo(apk.absolutePath, PackageManager.GET_SIGNING_CERTIFICATES)
                    ?: error("APK inválido.")
                @Suppress("DEPRECATION")
                val installed = pm.getPackageInfo(context.packageName, PackageManager.GET_SIGNING_CERTIFICATES)
                require(archive.packageName == context.packageName && archive.versionName == version) {
                    "O APK não corresponde à versão anunciada."
                }
                require(archive.longVersionCode > installed.longVersionCode) { "A atualização não é mais recente." }
                val installedSigners = installed.signingInfo?.apkContentsSigners?.toSet().orEmpty()
                val archiveSigners = archive.signingInfo?.apkContentsSigners?.toSet().orEmpty()
                // O certificado atual, e não um ancestral da linhagem, precisa coincidir.
                require(installedSigners.isNotEmpty() && installedSigners == archiveSigners) {
                    "A assinatura do APK difere do Mercavilo instalado."
                }
                val uri = FileProvider.getUriForFile(context, context.packageName + ".updates", apk)
                val intent = Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                context.startActivity(intent)
                promise.resolve(null)
            } catch (e: Exception) {
                apk.delete()
                val message = if (e is IllegalArgumentException || e is IllegalStateException) {
                    e.message ?: "APK inválido."
                } else {
                    "Não foi possível concluir o download ou abrir o instalador. Tente novamente."
                }
                promise.reject("UPDATE_FAILED", message)
            } finally {
                installing.set(false)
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
        var current = URL(address)
        repeat(6) {
            require(current.protocol == "https" && current.userInfo == null &&
                current.host.lowercase() in setOf("github.com", "release-assets.githubusercontent.com", "objects.githubusercontent.com")) {
                "Endereço HTTPS da atualização inválido."
            }
            val conn = current.openConnection() as HttpsURLConnection
            conn.connectTimeout = 15000
            conn.readTimeout = 30000
            conn.instanceFollowRedirects = false
            val code = try { conn.responseCode } catch (error: Exception) {
                conn.disconnect()
                throw error
            }
            if (code == 200) return conn
            val redirect = if (code in setOf(301, 302, 303, 307, 308)) conn.getHeaderField("Location") else null
            conn.disconnect()
            if (redirect == null) error("Download indisponível (HTTP $code).")
            current = URL(current, redirect)
        }
        error("Excesso de redirecionamentos no download.")
    }
}
