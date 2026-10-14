package com.hashsnap.callupload

import android.content.Context

/** CRM 주소와 법인폰 토큰을 기기에 저장한다. */
object Settings {
    private const val PREFS = "call_upload_settings"
    private const val KEY_BASE_URL = "base_url"
    private const val KEY_TOKEN = "token"
    private const val KEY_ENABLED = "enabled"

    private fun prefs(context: Context) =
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    var Context.baseUrl: String
        get() = prefs(this).getString(KEY_BASE_URL, "") ?: ""
        set(value) = prefs(this).edit().putString(KEY_BASE_URL, value.trim().trimEnd('/')).apply()

    var Context.token: String
        get() = prefs(this).getString(KEY_TOKEN, "") ?: ""
        set(value) = prefs(this).edit().putString(KEY_TOKEN, value.trim()).apply()

    var Context.enabled: Boolean
        get() = prefs(this).getBoolean(KEY_ENABLED, false)
        set(value) = prefs(this).edit().putBoolean(KEY_ENABLED, value).apply()

    fun Context.isConfigured(): Boolean = baseUrl.isNotBlank() && token.isNotBlank()

    /** CRM 수신 API 전체 주소 */
    fun Context.uploadEndpoint(): String = "$baseUrl/api/public/phone-recordings"
}
