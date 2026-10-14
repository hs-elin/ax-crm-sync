package com.hashsnap.callupload.watch

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** 폰이 재부팅되면 감시를 다시 시작한다. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            UploadScheduler.schedule(context)
            WatcherService.start(context)
        }
    }
}
