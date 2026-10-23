package com.hashsnap.callupload.watch

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.hashsnap.callupload.FileNameParser
import com.hashsnap.callupload.Settings.enabled
import com.hashsnap.callupload.Settings.isConfigured
import com.hashsnap.callupload.Settings.startedAt
import com.hashsnap.callupload.data.UploadDb
import com.hashsnap.callupload.data.UploadRecord
import com.hashsnap.callupload.upload.Uploader
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import java.io.File

/**
 * 녹음 폴더를 스캔해서 새 파일을 찾아 CRM으로 보낸다.
 * 삼성 기본 경로: /sdcard/Recordings/Call
 */
class ScanWorker(
    context: Context,
    params: WorkerParameters,
) : CoroutineWorker(context, params) {

    companion object {
        private val scanMutex = Mutex()
        val RECORDING_DIRS = listOf(
            "/sdcard/Recordings/Call",
            "/sdcard/Recordings",
            "/sdcard/Call",
        )
    }

    override suspend fun doWork(): Result = scanMutex.withLock { scan() }

    private suspend fun scan(): Result = withContext(Dispatchers.IO) {
        val context = applicationContext
        if (!context.enabled || !context.isConfigured()) return@withContext Result.success()

        val dao = UploadDb.get(context).dao()
        val startedAt = context.startedAt

        // 1) 폴더 스캔 → 새 파일 등록 (설정 시점 이전 녹음은 제외)
        for (dirPath in RECORDING_DIRS) {
            val dir = File(dirPath)
            if (!dir.exists()) continue
            dir.listFiles { f -> f.isFile && f.extension.equals("m4a", true) }
                ?.forEach { file ->
                    if (file.lastModified() < startedAt) return@forEach
                    if (dao.find(file.absolutePath) == null) {
                        val parsed = FileNameParser.parse(file.name)
                        dao.insert(
                            UploadRecord(
                                filePath = file.absolutePath,
                                fileName = file.name,
                                identifier = parsed?.identifier ?: "",
                                recordedAt = parsed?.recordedAt ?: "",
                                status = "pending",
                            ),
                        )
                    }
                }
        }

        // All triggers (periodic, manual, close/rename) share this readiness gate.
        val pending = dao.pending()
        val snapshots = pending.associate { it.filePath to RecordingReadiness.snapshot(File(it.filePath)) }
        if (pending.isNotEmpty()) delay(RecordingReadiness.QUIET_PERIOD_MS)
        var needsRecheck = false
        for (record in pending) {
            // 스위치가 꺼지면 즉시 중단
            if (!context.enabled) return@withContext Result.success()
            val file = File(record.filePath)
            if (file.exists() && file.lastModified() < startedAt) continue
            if (!file.exists()) {
                dao.update(record.filePath, "failed", record.attempts + 1, "파일 없음", System.currentTimeMillis())
                continue
            }
            val current = RecordingReadiness.snapshot(file)
            if (!RecordingReadiness.isStable(snapshots[record.filePath], current, System.currentTimeMillis()) ||
                !RecordingReadiness.isFinalized(file)) {
                needsRecheck = true
                continue // Still recording: no failed status and no retry attempt consumed.
            }
            // Send an immutable copy, never a file the recorder can still mutate.
            val temporaryDir = File(context.cacheDir, "recording-${java.util.UUID.randomUUID()}")
            temporaryDir.mkdirs()
            val uploadFile = File(temporaryDir, file.name)
            try {
                file.copyTo(uploadFile, overwrite = true)
                if (RecordingReadiness.snapshot(file) != current ||
                    uploadFile.length() != current?.size || !RecordingReadiness.isFinalized(uploadFile)) {
                    needsRecheck = true
                    continue
                }
                if (!context.enabled) return@withContext Result.success()
                dao.update(record.filePath, "uploading", record.attempts, null, System.currentTimeMillis())
                when (val result = Uploader.upload(context, uploadFile, record.identifier, record.recordedAt)) {
                    is Uploader.Result.Ok -> {
                        dao.update(record.filePath, "done", record.attempts + 1, null, System.currentTimeMillis())
                        Notifier.notifySuccess(context, record.fileName)
                    }
                    is Uploader.Result.Fail -> {
                        dao.update(record.filePath, "failed", record.attempts + 1, result.message, System.currentTimeMillis())
                        Notifier.notifyFailure(context, record.fileName, result.message)
                    }
                }
            } catch (error: java.io.IOException) {
                dao.update(record.filePath, "failed", record.attempts + 1,
                    error.message ?: "녹음 파일 복사 실패", System.currentTimeMillis())
            } finally {
                temporaryDir.deleteRecursively()
            }
        }

        if (needsRecheck && context.enabled) UploadScheduler.recheckLater(context)
        Result.success()
    }
}
