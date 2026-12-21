import pool from "./config.js";

const INITIAL_FAQS = [
  // Umum
  {
    kategori: "umum",
    pertanyaan: "Apa itu Virtual Tour FT UNNES?",
    jawaban:
      "Website untuk melihat lingkungan dan gedung Fakultas Teknik UNNES lewat foto, langsung dari browser.",
    urutan: 1,
  },
  {
    kategori: "umum",
    pertanyaan: "Apakah perlu login atau memasang aplikasi?",
    jawaban: "Tidak. Cukup buka lewat browser.",
    urutan: 2,
  },
  {
    kategori: "umum",
    pertanyaan: "Bisa dibuka di HP?",
    jawaban: "Bisa, di HP maupun komputer.",
    urutan: 3,
  },
  {
    kategori: "umum",
    pertanyaan: "Bagaimana agar tampilan di HP lebih lengkap dan tidak terpotong?",
    jawaban:
      "Untuk pengalaman terbaik di HP, aktifkan mode desktop di browser dan putar layar ke posisi landscape (mendatar). Di Chrome, ketuk menu titik tiga, lalu pilih Situs desktop.",
    urutan: 4,
  },
  // Cara Pakai
  {
    kategori: "caraPakai",
    pertanyaan: 'Apa beda "Mulai Tur" dan "Jelajah Scene FT"?',
    jawaban:
      "Mulai Tur mengajak berjalan mengikuti panah dari titik awal. Jelajah Scene FT untuk langsung memilih lokasi dari daftar.",
    urutan: 1,
  },
  {
    kategori: "caraPakai",
    pertanyaan: "Bagaimana cara berpindah lokasi?",
    jawaban:
      "Di Mulai Tur, ketuk panah atau penanda pada foto. Di Jelajah Scene FT, pilih dari daftar lokasi.",
    urutan: 2,
  },
  {
    kategori: "caraPakai",
    pertanyaan: "Bisakah melanjutkan tur sebelumnya?",
    jawaban:
      'Bisa. Tombol "Lanjutkan" muncul di beranda jika progres masih tersimpan di browser yang sama.',
    urutan: 3,
  },
  // Fitur
  {
    kategori: "fitur",
    pertanyaan: "Bisakah foto diperbesar?",
    jawaban:
      "Bisa, pakai tombol perbesar dan perkecil, serta tersedia mode layar penuh.",
    urutan: 1,
  },
  {
    kategori: "fitur",
    pertanyaan: "Apakah ada denah?",
    jawaban: "Ada. Ketuk tombol peta untuk melihat denah Fakultas Teknik.",
    urutan: 2,
  },
];

async function migrateFaq() {
  const connection = await pool.getConnection();
  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS faq (
        id INT AUTO_INCREMENT PRIMARY KEY,
        kategori ENUM('umum', 'caraPakai', 'fitur') NOT NULL,
        pertanyaan VARCHAR(500) NOT NULL,
        jawaban TEXT NOT NULL,
        urutan INT NOT NULL DEFAULT 1,
        aktif TINYINT(1) NOT NULL DEFAULT 1,
        dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        diubah_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_kategori_urutan (kategori, urutan)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log("Tabel faq siap.");

    // Cek penanda agar seed awal hanya dijalankan sekali (tidak memunculkan lagi FAQ yang dihapus admin)
    const [flagRows] = await connection.query(
      "SELECT nilai FROM pengaturan WHERE kunci = 'faq_initial_seeded' LIMIT 1"
    );
    const [countRows] = await connection.query("SELECT COUNT(*) AS total FROM faq");

    if (flagRows.length > 0 || (countRows[0]?.total ?? 0) > 0) {
      if (flagRows.length === 0) {
        await connection.query(
          "INSERT INTO pengaturan (kunci, nilai) VALUES ('faq_initial_seeded', '1')"
        );
      }
      console.log("Seed FAQ dilewati (data awal sudah pernah diisi).");
      return;
    }

    let inserted = 0;
    for (const item of INITIAL_FAQS) {
      const [existing] = await connection.query(
        "SELECT id FROM faq WHERE kategori = ? AND pertanyaan = ? LIMIT 1",
        [item.kategori, item.pertanyaan]
      );
      if (existing.length === 0) {
        await connection.query(
          "INSERT INTO faq (kategori, pertanyaan, jawaban, urutan, aktif) VALUES (?, ?, ?, ?, 1)",
          [item.kategori, item.pertanyaan, item.jawaban, item.urutan]
        );
        inserted++;
      }
    }
    await connection.query(
      "INSERT INTO pengaturan (kunci, nilai) VALUES ('faq_initial_seeded', '1')"
    );
    console.log(`Seed FAQ selesai: ${inserted} ditambahkan, ${INITIAL_FAQS.length - inserted} sudah ada.`);
  } finally {
    connection.release();
    await pool.end();
  }
}

migrateFaq().catch((err) => {
  console.error("Gagal migrasi FAQ:", err);
  process.exit(1);
});
