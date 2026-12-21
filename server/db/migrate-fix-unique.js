import pool from "./config.js";

async function migrateFixUnique() {
  try {
    const connection = await pool.getConnection();

    // 1. Cek apakah kolom mode sudah ada
    const [modeColumns] = await connection.query(`
      SHOW COLUMNS FROM scene_info LIKE 'mode'
    `);

    if (modeColumns.length === 0) {
      console.log("❌ Kolom mode belum ada. Jalankan migrate-tour-editor.js dulu.");
      connection.release();
      process.exit(1);
    }

    // 2. Cek constraint UNIQUE saat ini
    const [constraints] = await connection.query(`
      SELECT CONSTRAINT_NAME, COLUMN_NAME
      FROM information_schema.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'scene_info'
      AND CONSTRAINT_NAME = 'scene_id'
    `);

    // 3. Hapus constraint UNIQUE lama pada scene_id jika ada
    if (constraints.length > 0) {
      await connection.query(`
        ALTER TABLE scene_info DROP INDEX scene_id
      `);
      console.log("✅ Constraint UNIQUE lama pada scene_id dihapus");
    }

    // 4. Tambah constraint UNIQUE baru pada (scene_id, mode)
    const [newConstraints] = await connection.query(`
      SELECT CONSTRAINT_NAME
      FROM information_schema.TABLE_CONSTRAINTS
      WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'scene_info'
      AND CONSTRAINT_TYPE = 'UNIQUE'
      AND CONSTRAINT_NAME = 'scene_id_mode'
    `);

    if (newConstraints.length === 0) {
      await connection.query(`
        ALTER TABLE scene_info ADD UNIQUE KEY scene_id_mode (scene_id, mode)
      `);
      console.log("✅ Constraint UNIQUE baru (scene_id, mode) ditambahkan");
    } else {
      console.log("ℹ️  Constraint UNIQUE (scene_id, mode) sudah ada");
    }

    connection.release();
    console.log("✅ Migrasi fix unique constraint berhasil.");
  } catch (error) {
    console.error("❌ Gagal migrasi fix unique constraint:", error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrateFixUnique();
