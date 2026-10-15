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
        val RECORDING_DIRS = listOf(
            "/sdcard/Recordings/Call",
            "/sdcard/Recordings",
            "/sdcard/Call",
        )
    }

    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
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

        // 2) 대기 중인 파일 업로드
        for (record in dao.pending()) {
            // 스위치가 꺼지면 즉시 중단
            if (!context.enabled) return@withContext Result.success()
            val file = File(record.filePath)
            if (file.exists() && file.lastModified() < startedAt) continue
            if (!file.exists() || file.length() == 0L) {
                dao.update(record.filePath, "failed", record.attempts + 1, "파일 없음", System.currentTimeMillis())
                continue
            }
            dao.update(record.filePath, "uploading", record.attempts, null, System.currentTimeMillis())
            when (val result = Uploader.upload(context, file, record.identifier, record.recordedAt)) {
                is Uploader.Result.Ok -> {
                    dao.update(record.filePath, "done", record.attempts + 1, null, System.currentTimeMillis())
                    Notifier.notifySuccess(context, record.fileName)
                }
                is Uploader.Result.Fail -> {
                    dao.update(record.filePath, "failed", record.attempts + 1, result.message, System.currentTimeMillis())
                    Notifier.notifyFailure(context, record.fileName, result.message)
                }
            }
        }

        Result.success()
    }
}
