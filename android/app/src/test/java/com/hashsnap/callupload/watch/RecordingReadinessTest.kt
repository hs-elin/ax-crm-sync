package com.hashsnap.callupload.watch

import java.io.ByteArrayOutputStream
import java.io.DataOutputStream
import java.io.File
import org.junit.Assert.*
import org.junit.Test

class RecordingReadinessTest {
    private fun box(type: String, payload: ByteArray): ByteArray =
        ByteArrayOutputStream().also { bytes ->
            DataOutputStream(bytes).use { out ->
                out.writeInt(payload.size + 8)
                out.writeBytes(type)
                out.write(payload)
            }
        }.toByteArray()

    private fun recording(duration: Int): ByteArray {
        val header = ByteArrayOutputStream().also { bytes ->
            DataOutputStream(bytes).use { out ->
                out.writeInt(0); out.writeInt(0); out.writeInt(0)
                out.writeInt(1000); out.writeInt(duration)
            }
        }.toByteArray()
        return box("ftyp", "M4A ".toByteArray()) + box("mdat", byteArrayOf(1, 2, 3)) +
            box("moov", box("mvhd", header))
    }

    private fun finalized(bytes: ByteArray): Boolean {
        val file = File.createTempFile("recording", ".m4a")
        return try { file.writeBytes(bytes); RecordingReadiness.isFinalized(file) }
        finally { file.delete() }
    }

    @Test fun growingRecordingMustWait() {
        assertFalse(RecordingReadiness.isStable(
            RecordingReadiness.Snapshot(100, 1000), RecordingReadiness.Snapshot(200, 2000), 60_000))
    }

    @Test fun emptyRecordingMustWait() {
        val empty = RecordingReadiness.Snapshot(0, 1000)
        assertFalse(RecordingReadiness.isStable(empty, empty, 60_000))
    }

    @Test fun stableRecordingNeedsFullQuietPeriod() {
        val snapshot = RecordingReadiness.Snapshot(100, 1000)
        assertFalse(RecordingReadiness.isStable(snapshot, snapshot, 30_999))
        assertTrue(RecordingReadiness.isStable(snapshot, snapshot, 31_000))
    }

    @Test fun noFinalMovieHeaderMustWaitEvenIfMediaExists() {
        assertFalse(finalized(box("mdat", byteArrayOf(1, 2, 3))))
    }

    @Test fun unfinishedDurationMustWait() {
        assertFalse(finalized(recording(0)))
        assertFalse(finalized(recording(-1)))
    }

    @Test fun truncatedRecordingMustWait() {
        assertFalse(finalized(recording(5000).dropLast(1).toByteArray()))
    }

    @Test fun completeRecordingCanUpload() {
        assertTrue(finalized(recording(5000)))
    }

    @Test fun openEndedMediaBoxMustWait() {
        val bytes = recording(5000)
        // ftyp is 12 bytes; leave mdat's size unfinalized.
        for (index in 12..15) bytes[index] = 0
        assertFalse(finalized(bytes))
    }
}