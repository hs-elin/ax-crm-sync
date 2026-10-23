package com.hashsnap.callupload.watch

import java.io.File
import java.io.RandomAccessFile

/** A quiet file alone is insufficient: unfinished MP4 files may stop growing temporarily. */
object RecordingReadiness {
    const val QUIET_PERIOD_MS = 30_000L

    data class Snapshot(val size: Long, val modifiedAt: Long)

    fun snapshot(file: File): Snapshot? =
        if (file.isFile) Snapshot(file.length(), file.lastModified()) else null

    fun isStable(before: Snapshot?, after: Snapshot?, now: Long): Boolean =
        before != null && before == after && before.size > 0 &&
            before.modifiedAt > 0 && now - before.modifiedAt >= QUIET_PERIOD_MS

    /** Require complete MP4 boxes, media bytes and finalized positive movie duration. */
    fun isFinalized(file: File): Boolean = try {
        RandomAccessFile(file, "r").use { input ->
            val end = input.length()
            var position = 0L
            var hasMedia = false
            var hasDuration = false
            while (position < end) {
                val box = readBox(input, position, end) ?: return false
                if (box.type == "mdat" && box.end > box.payload) hasMedia = true
                if (box.type == "moov") {
                    var childPosition = box.payload
                    while (childPosition < box.end) {
                        val child = readBox(input, childPosition, box.end) ?: return false
                        if (child.type == "mvhd") {
                            input.seek(child.payload)
                            val version = input.readUnsignedByte()
                            val scaleOffset = when (version) {
                                0 -> 12L
                                1 -> 20L
                                else -> return false
                            }
                            val required = if (version == 0) 20L else 32L
                            if (child.end - child.payload < required) return false
                            input.seek(child.payload + scaleOffset)
                            val scale = input.readInt().toLong() and 0xffffffffL
                            val duration = if (version == 0) {
                                input.readInt().toLong() and 0xffffffffL
                            } else input.readLong()
                            hasDuration = scale > 0 && duration > 0 &&
                                duration != 0xffffffffL && duration != Long.MAX_VALUE
                        }
                        childPosition = child.end
                    }
                }
                position = box.end
            }
            hasMedia && hasDuration
        }
    } catch (_: Exception) {
        false
    }

    private data class Box(val type: String, val payload: Long, val end: Long)

    private fun readBox(input: RandomAccessFile, position: Long, limit: Long): Box? {
        if (limit - position < 8) return null
        input.seek(position)
        var size = input.readInt().toLong() and 0xffffffffL
        val type = ByteArray(4).also { input.readFully(it) }.toString(Charsets.US_ASCII)
        var header = 8L
        if (size == 1L) {
            if (limit - position < 16) return null
            size = input.readLong()
            header = 16L
        }
        // A zero-size/open-ended box is not an explicit finalized boundary.
        if (size < header || size > limit - position) return null
        return Box(type, position + header, position + size)
    }
}