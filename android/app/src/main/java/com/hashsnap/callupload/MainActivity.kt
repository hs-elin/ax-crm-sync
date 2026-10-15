package com.hashsnap.callupload

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.PowerManager
import android.provider.Settings as AndroidSettings
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import com.hashsnap.callupload.Settings.baseUrl
import com.hashsnap.callupload.Settings.enabled
import com.hashsnap.callupload.Settings.isConfigured
import com.hashsnap.callupload.Settings.markStartedIfNeeded
import com.hashsnap.callupload.Settings.token
import androidx.work.WorkManager
import com.hashsnap.callupload.data.UploadDb
import com.hashsnap.callupload.data.UploadRecord
import com.hashsnap.callupload.watch.UploadScheduler
import com.hashsnap.callupload.watch.WatcherService

class MainActivity : ComponentActivity() {

    private val notificationPermission =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) {}

    /** Android 10 이하: 저장소 읽기 권한 */
    private val storagePermission =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            if (granted) UploadScheduler.scanNow(this)
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        handleSetupLink(intent)
        if (Build.VERSION.SDK_INT >= 33) {
            notificationPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
        if (Build.VERSION.SDK_INT < 30 && !hasFileAccess()) {
            storagePermission.launch(Manifest.permission.READ_EXTERNAL_STORAGE)
        }
        setContent { MaterialTheme { AppScreen() } }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleSetupLink(intent)
        recreate()
    }

    /** QR 코드 링크(callupload://setup?url=...&token=...)로 자동 설정 */
    private fun handleSetupLink(intent: Intent?) {
        val data = intent?.data ?: return
        if (data.scheme == "callupload" && data.host == "setup") {
            data.getQueryParameter("url")?.let { baseUrl = it }
            data.getQueryParameter("token")?.let { token = it }
            markStartedIfNeeded()
            enabled = true
            UploadScheduler.schedule(this)
            WatcherService.start(this)
        }
    }

    private fun hasFileAccess(): Boolean =
        if (Build.VERSION.SDK_INT >= 30) {
            Environment.isExternalStorageManager()
        } else {
            checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) ==
                PackageManager.PERMISSION_GRANTED
        }

    private fun ignoresBattery(): Boolean =
        getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(packageName)

    private fun openFileAccessSettings() {
        if (Build.VERSION.SDK_INT >= 30) {
            startActivity(
                Intent(
                    AndroidSettings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION,
                    Uri.parse("package:$packageName"),
                ),
            )
        } else {
            storagePermission.launch(Manifest.permission.READ_EXTERNAL_STORAGE)
        }
    }

    private fun openBatterySettings() {
        startActivity(
            Intent(
                AndroidSettings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                Uri.parse("package:$packageName"),
            ),
        )
    }

    @Composable
    private fun AppScreen() {
        var url by remember { mutableStateOf(baseUrl) }
        var tok by remember { mutableStateOf(token) }
        var on by remember { mutableStateOf(enabled) }
        var fileOk by remember { mutableStateOf(hasFileAccess()) }
        var batteryOk by remember { mutableStateOf(ignoresBattery()) }
        var recent by remember { mutableStateOf<List<UploadRecord>>(emptyList()) }
        var refreshKey by remember { mutableIntStateOf(0) }

        LaunchedEffect(refreshKey) {
            fileOk = hasFileAccess()
            batteryOk = ignoresBattery()
            recent = withContext(Dispatchers.IO) { UploadDb.get(this@MainActivity).dao().recent() }
        }

        Scaffold { padding ->
            Column(
                Modifier
                    .padding(padding)
                    .padding(20.dp)
                    .fillMaxSize(),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                Text("통화 녹음 자동 업로드", style = MaterialTheme.typography.headlineSmall)

                OutlinedTextField(
                    value = url,
                    onValueChange = { url = it },
                    label = { Text("CRM 주소 (예: https://crm.hashsnap.com)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = tok,
                    onValueChange = { tok = it },
                    label = { Text("법인폰 토큰") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = {
                        baseUrl = url
                        token = tok
                        markStartedIfNeeded()
                        enabled = true
                        on = true
                        UploadScheduler.schedule(this@MainActivity)
                        UploadScheduler.scanNow(this@MainActivity)
                        WatcherService.start(this@MainActivity)
                        refreshKey++
                    }, enabled = url.isNotBlank() && tok.isNotBlank()) {
                        Text("저장하고 시작")
                    }
                    OutlinedButton(onClick = {
                        UploadScheduler.scanNow(this@MainActivity)
                        refreshKey++
                    }, enabled = isConfigured()) {
                        Text("지금 확인")
                    }
                }

                Row {
                    Text("자동 업로드", Modifier.weight(1f))
                    Switch(checked = on, onCheckedChange = {
                        on = it
                        enabled = it
                        if (it) {
                            UploadScheduler.schedule(this@MainActivity)
                            UploadScheduler.scanNow(this@MainActivity)
                            WatcherService.start(this@MainActivity)
                        } else {
                            WorkManager.getInstance(this@MainActivity).cancelAllWork()
                            stopService(Intent(this@MainActivity, WatcherService::class.java))
                        }
                    })
                }

                HorizontalDivider()
                Text("필수 권한", style = MaterialTheme.typography.titleMedium)
                PermissionRow("모든 파일 접근 (녹음 폴더 읽기)", fileOk) { openFileAccessSettings() }
                PermissionRow("배터리 최적화 제외 (백그라운드 동작)", batteryOk) { openBatterySettings() }
                TextButton(onClick = { refreshKey++ }) { Text("권한 상태 새로고침") }

                HorizontalDivider()
                Text("최근 전송", style = MaterialTheme.typography.titleMedium)
                LazyColumn(Modifier.weight(1f)) {
                    items(recent) { r ->
                        Column(Modifier.padding(vertical = 6.dp)) {
                            Text(r.fileName, style = MaterialTheme.typography.bodyMedium)
                            Text(
                                when (r.status) {
                                    "done" -> "완료"
                                    "uploading" -> "전송 중"
                                    "failed" -> "실패 (${r.attempts}회) ${r.lastError ?: ""}"
                                    else -> "대기"
                                },
                                style = MaterialTheme.typography.bodySmall,
                            )
                        }
                    }
                }
            }
        }
    }

    @Composable
    private fun PermissionRow(label: String, ok: Boolean, onFix: () -> Unit) {
        Row(Modifier.fillMaxWidth()) {
            Text((if (ok) "✓ " else "✗ ") + label, Modifier.weight(1f))
            if (!ok) TextButton(onClick = onFix) { Text("허용하기") }
        }
    }
}
