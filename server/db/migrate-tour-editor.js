import pool from "./config.js";

async function migrateTourEditor() {
  try {
    const connection = await pool.getConnection();

    // 1. Cek dan tambahkan kolom mode ke scene_info
    const [modeColumns] = await connection.query(`
      SHOW COLUMNS FROM scene_info LIKE 'mode'
    `);

    if (modeColumns.length === 0) {
      await connection.query(`
        ALTER TABLE scene_info
        ADD COLUMN mode ENUM('jalan', 'tour') NULL DEFAULT 'tour' AFTER scene_id
      `);
      console.log("✅ Kolom mode berhasil ditambahkan ke scene_info");
    } else {
      console.log("ℹ️  Kolom mode sudah ada di scene_info");
    }

    // 2. Cek dan tambahkan kolom foto_path ke scene_info
    const [fotoColumns] = await connection.query(`
      SHOW COLUMNS FROM scene_info LIKE 'foto_path'
    `);

    if (fotoColumns.length === 0) {
      await connection.query(`
        ALTER TABLE scene_info
        ADD COLUMN foto_path VARCHAR(255) NULL AFTER fungsi_utama
      `);
      console.log("✅ Kolom foto_path berhasil ditambahkan ke scene_info");
    } else {
      console.log("ℹ️  Kolom foto_path sudah ada di scene_info");
    }

    // 3. Cek dan tambahkan kolom hotspot_labels ke scene_info
    const [hotspotColumns] = await connection.query(`
      SHOW COLUMNS FROM scene_info LIKE 'hotspot_labels'
    `);

    if (hotspotColumns.length === 0) {
      await connection.query(`
        ALTER TABLE scene_info
        ADD COLUMN hotspot_labels JSON NULL AFTER foto_path
      `);
      console.log("✅ Kolom hotspot_labels berhasil ditambahkan ke scene_info");
    } else {
      console.log("ℹ️  Kolom hotspot_labels sudah ada di scene_info");
    }

    // 4. Cek dan tambahkan kolom marker_labels ke scene_info
    const [markerColumns] = await connection.query(`
      SHOW COLUMNS FROM scene_info LIKE 'marker_labels'
    `);

    if (markerColumns.length === 0) {
      await connection.query(`
        ALTER TABLE scene_info
        ADD COLUMN marker_labels JSON NULL AFTER hotspot_labels
      `);
      console.log("✅ Kolom marker_labels berhasil ditambahkan ke scene_info");
    } else {
      console.log("ℹ️  Kolom marker_labels sudah ada di scene_info");
    }

    // 5. Buat tabel uploaded_photos jika belum ada
    const [tables] = await connection.query(`
      SHOW TABLES LIKE 'uploaded_photos'
    `);

    if (tables.length === 0) {
      await connection.query(`
        CREATE TABLE uploaded_photos (
          id INT AUTO_INCREMENT PRIMARY KEY,
          scene_id VARCHAR(100) NOT NULL,
          mode ENUM('jalan', 'tour') NOT NULL,
          original_filename VARCHAR(255) NOT NULL,
          stored_filename VARCHAR(255) NOT NULL,
          thumbnail_filename VARCHAR(255) NOT NULL,
          file_size INT NOT NULL,
          mime_type VARCHAR(50) NOT NULL,
          uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_scene_mode (scene_id, mode)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
      console.log("✅ Tabel uploaded_photos berhasil dibuat");
    } else {
      console.log("ℹ️  Tabel uploaded_photos sudah ada");
    }

    // 6. Update existing scene_info rows to have mode = 'tour' (default)
    await connection.query(`
      UPDATE scene_info SET mode = 'tour' WHERE mode IS NULL
    `);
    console.log("✅ Existing scene_info rows updated with mode = 'tour'");

    connection.release();
    console.log("✅ Migrasi tour editor berhasil.");
  } catch (error) {
    console.error("❌ Gagal migrasi tour editor:", error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrateTourEditor();
