import pool from "./config.js";

async function isiContoh() {
  try {
    const connection = await pool.getConnection();

    const scenes = [
      { id: "gapuraftdepan", deskripsi: "Gapura depan Fakultas Teknik UNNES", fungsi_utama: "Pintu masuk utama" },
      { id: "arahgdmagister-e11", deskripsi: "Jalan menuju Gedung Magister dan E11", fungsi_utama: "Akses utama" },
      { id: "gdmagister", deskripsi: "Gedung Magister Fakultas Teknik", fungsi_utama: "Kantor dekanat" },
      { id: "gde11", deskripsi: "Gedung E11 Fakultas Teknik", fungsi_utama: "Ruang kuliah" },
    ];

    for (const scene of scenes) {
      await connection.query(
        "INSERT INTO scene_info (scene_id, deskripsi, fungsi_utama) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE deskripsi = VALUES(deskripsi), fungsi_utama = VALUES(fungsi_utama)",
        [scene.id, scene.deskripsi, scene.fungsi_utama]
      );
    }

    // Isi pengaturan default
    await connection.query(
      "INSERT INTO pengaturan (kunci, nilai) VALUES ('mulai_tur_scene_id', 'gapuraftdepan') ON DUPLICATE KEY UPDATE nilai = VALUES(nilai)"
    );

    connection.release();
    console.log("✅ Data contoh berhasil diisi.");
  } catch (error) {
    console.error("❌ Gagal mengisi data contoh:", error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

isiContoh();
