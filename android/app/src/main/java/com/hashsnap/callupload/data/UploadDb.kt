package com.hashsnap.callupload.data

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase

@Entity(tableName = "uploads")
data class UploadRecord(
    @PrimaryKey val filePath: String,
    val fileName: String,
    val identifier: String,
    val recordedAt: String,
    val status: String, // pending | uploading | done | failed
    val attempts: Int = 0,
    val lastError: String? = null,
    val updatedAt: Long = System.currentTimeMillis(),
)

@Dao
interface UploadDao {
    @Insert
    suspend fun insert(record: UploadRecord)

    @Query("SELECT * FROM uploads WHERE filePath = :path LIMIT 1")
    suspend fun find(path: String): UploadRecord?

    @Query("SELECT * FROM uploads WHERE status IN ('pending', 'failed') AND attempts < 10")
    suspend fun pending(): List<UploadRecord>

    @Query("UPDATE uploads SET status = :status, attempts = :attempts, lastError = :error, updatedAt = :now WHERE filePath = :path")
    suspend fun update(path: String, status: String, attempts: Int, error: String?, now: Long)

    @Query("SELECT * FROM uploads ORDER BY updatedAt DESC LIMIT 50")
    suspend fun recent(): List<UploadRecord>
}

@Database(entities = [UploadRecord::class], version = 1, exportSchema = false)
abstract class UploadDb : RoomDatabase() {
    abstract fun dao(): UploadDao

    companion object {
        @Volatile private var instance: UploadDb? = null

        fun get(context: Context): UploadDb =
            instance ?: synchronized(this) {
                instance ?: Room.databaseBuilder(
                    context.applicationContext,
                    UploadDb::class.java,
                    "call_upload.db",
                ).build().also { instance = it }
            }
    }
}
