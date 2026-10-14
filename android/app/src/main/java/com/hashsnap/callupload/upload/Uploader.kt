package com.hashsnap.callupload.upload

import android.content.Context
import com.hashsnap.callupload.Settings.token
import com.hashsnap.callupload.Settings.uploadEndpoint
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.asRequestBody
import java.io.File
import java.util.concurrent.TimeUnit

/** 녹음 파일 하나를 CRM 수신 API로 전송한다. */
object Uploader {

    private val client = OkHttpClient.Builder()
        .connectTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(10, TimeUnit.MINUTES) // 큰 녹음 파일 대비
        .readTimeout(60, TimeUnit.SECONDS)
        .build()

    sealed class Result {
        data object Ok : Result()
        data class Fail(val message: String) : Result()
    }

    fun upload(
        context: Context,
        file: File,
        identifier: String,
        recordedAt: String,
    ): Result {
        val body = MultipartBody.Builder()
            .setType(MultipartBody.FORM)
            .addFormDataPart("phone", identifier)
            .addFormDataPart("recorded_at", recordedAt)
            .addFormDataPart("file_name", file.name)
            .addFormDataPart(
                "file",
                file.name,
                file.asRequestBody("audio/mp4".toMediaType()),
            )
            .build()

        val request = Request.Builder()
            .url(context.uploadEndpoint())
            .header("Authorization", "Bearer ${context.token}")
            .post(body)
            .build()

        return try {
            client.newCall(request).execute().use { response ->
                if (response.isSuccessful) {
                    Result.Ok
                } else {
                    Result.Fail("서버 응답 ${response.code}: ${response.body?.string()?.take(200)}")
                }
            }
        } catch (e: Exception) {
            Result.Fail(e.message ?: e.javaClass.simpleName)
        }
    }
}
