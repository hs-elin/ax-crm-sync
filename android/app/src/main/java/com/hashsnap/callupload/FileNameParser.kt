package com.hashsnap.callupload

import java.time.LocalDateTime
import java.time.format.DateTimeFormatter

/**
 * 삼성 통화 녹음 파일명에서 정보를 추출한다.
 * 예: "통화 녹음 01012345678_261014_150820.m4a"
 *  - 식별자: 전화번호 또는 저장된 연락처 이름
 *  - 날짜: yymmdd, 시각: hhmmss
 */
object FileNameParser {

    data class Parsed(
        val identifier: String,   // 전화번호 또는 연락처 이름
        val recordedAt: String,   // ISO-8601 (예: 2026-10-14T15:08:20)
    )

    private val pattern = Regex("""통화 녹음 (.+?)_(\d{6})_(\d{6})\.m4a$""")
    private val digitsOnly = Regex("""^\d+$""")

    fun parse(fileName: String): Parsed? {
        val match = pattern.find(fileName) ?: return null
        val rawId = match.groupValues[1]
        val date = match.groupValues[2] // yymmdd
        val time = match.groupValues[3] // hhmmss

        val year = 2000 + date.substring(0, 2).toInt()
        val month = date.substring(2, 4).toInt()
        val day = date.substring(4, 6).toInt()
        val hour = time.substring(0, 2).toInt()
        val minute = time.substring(2, 4).toInt()
        val second = time.substring(4, 6).toInt()

        val dt = LocalDateTime.of(year, month, day, hour, minute, second)
        val iso = dt.format(DateTimeFormatter.ISO_LOCAL_DATE_TIME)

        // 숫자만 있으면 전화번호로 정규화, 아니면 연락처 이름 그대로
        val identifier = if (digitsOnly.matches(rawId)) normalizePhone(rawId) else rawId
        return Parsed(identifier = identifier, recordedAt = iso)
    }

    /** 01012345678 → 010-1234-5678 형태로 정규화 (CRM 쪽에서 다시 정규화하므로 참고용) */
    private fun normalizePhone(raw: String): String = when (raw.length) {
        11 -> "${raw.substring(0, 3)}-${raw.substring(3, 7)}-${raw.substring(7)}"
        10 -> "${raw.substring(0, 3)}-${raw.substring(3, 6)}-${raw.substring(6)}"
        else -> raw
    }
}
