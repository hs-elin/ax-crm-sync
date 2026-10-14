package com.hashsnap.callupload.watch

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import com.hashsnap.callupload.MainActivity
import com.hashsnap.callupload.R

object Notifier {
    const val CHANNEL_ID = "upload_status"
    const val FOREGROUND_ID = 1

    fun ensureChannel(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(
            NotificationChannel(
                CHANNEL_ID,
                context.getString(R.string.channel_status),
                NotificationManager.IMPORTANCE_LOW,
            ),
        )
    }

    private fun contentIntent(context: Context): PendingIntent =
        PendingIntent.getActivity(
            context,
            0,
            Intent(context, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE,
        )

    fun foregroundNotification(context: Context, text: String) =
        NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.stat_sys_upload)
            .setContentTitle("통화 녹음 자동 업로드")
            .setContentText(text)
            .setContentIntent(contentIntent(context))
            .setOngoing(true)
            .build()

    fun notifySuccess(context: Context, fileName: String) {
        ensureChannel(context)
        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.stat_sys_upload_done)
            .setContentTitle("녹음 업로드 완료")
            .setContentText(fileName)
            .setContentIntent(contentIntent(context))
            .setAutoCancel(true)
            .build()
        context.getSystemService(NotificationManager::class.java)
            .notify(fileName.hashCode(), notification)
    }

    fun notifyFailure(context: Context, fileName: String, reason: String) {
        ensureChannel(context)
        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.stat_notify_error)
            .setContentTitle("녹음 업로드 실패 — 자동 재시도 예정")
            .setContentText("$fileName · $reason")
            .setContentIntent(contentIntent(context))
            .setAutoCancel(true)
            .build()
        context.getSystemService(NotificationManager::class.java)
            .notify(fileName.hashCode(), notification)
    }
}
