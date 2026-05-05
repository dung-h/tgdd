package com.tgdd.demo.data.db

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
  entities = [
    CategoryEntity::class,
    BrandEntity::class,
    ProductEntity::class,
    ProductVariantEntity::class,
    ProductImageEntity::class,
    CartItemEntity::class,
    PendingOpEntity::class,
    SyncStateEntity::class,
  ],
  version = 1,
  exportSchema = true,
)
abstract class AppDatabase : RoomDatabase() {
  abstract fun dao(): AppDao

  companion object {
    fun create(context: Context): AppDatabase {
      return Room.databaseBuilder(
        context.applicationContext,
        AppDatabase::class.java,
        "tgdd_demo.db",
      )
        .fallbackToDestructiveMigration()
        .build()
    }
  }
}

