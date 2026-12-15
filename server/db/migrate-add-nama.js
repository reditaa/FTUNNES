import pool from "./config.js";

async function migrateAddNama() {
  try {
    const connection = await pool.getConnection();

    // Cek apakah kolom nama sudah ada
    const [columns] = await connection.query(`
      SHOW COLUMNS FROM scene_info LIKE 'nama'
    `);

    if (columns.length === 0) {
      // Tambah kolom nama
      await connection.query(`
        ALTER TABLE scene_info
        ADD COLUMN nama VARCHAR(255) NULL AFTER scene_id
      `);
      console.log("✅ Kolom nama berhasil ditambahkan ke scene_info");
    } else {
      console.log("ℹ️  Kolom nama sudah ada di scene_info");
    }

    connection.release();
  } catch (error) {
    console.error("❌ Gagal migrasi kolom nama:", error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrateAddNama();
