package com.hashsnap.callupload.watch

import android.app.Service
import android.content.Intent
import android.os.FileObserver
import android.os.IBinder
import com.hashsnap.callupload.Settings.enabled
import com.hashsnap.callupload.Settings.isConfigured

/**
 * 녹음 폴더를 실시간 감시하는 포그라운드 서비스.
 * 새 파일이 감지되면 즉시 스캔을 실행한다. (WorkManager 15분 주기의 보완)
 */
class WatcherService : Service() {

    private val observers = mutableListOf<FileObserver>()

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Notifier.ensureChannel(this)
        startForeground(
            Notifier.FOREGROUND_ID,
            Notifier.foregroundNotification(this, "통화 녹음 폴더를 감시 중입니다"),
        )

        if (observers.isEmpty()) {
            for (dir in ScanWorker.RECORDING_DIRS) {
                val observer = object : FileObserver(dir, CREATE or MOVED_TO or CLOSE_WRITE) {
                    override fun onEvent(event: Int, path: String?) {
                        if (path?.endsWith(".m4a", ignoreCase = true) == true) {
                            UploadScheduler.scanNow(applicationContext)
                        }
                    }
                }
                observer.startWatching()
                observers.add(observer)
            }
        }

        UploadScheduler.schedule(this)
        return START_STICKY
    }

    override fun onDestroy() {
        observers.forEach { it.stopWatching() }
        observers.clear()
        super.onDestroy()
    }

    companion object {
        fun start(context: android.content.Context) {
            if (!context.enabled || !context.isConfigured()) return
            context.startForegroundService(Intent(context, WatcherService::class.java))
        }
    }
}
