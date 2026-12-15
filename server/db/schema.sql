-- Tabel admin_users
CREATE TABLE IF NOT EXISTS admin_users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabel scene_info
CREATE TABLE IF NOT EXISTS scene_info (
  id INT AUTO_INCREMENT PRIMARY KEY,
  scene_id VARCHAR(100) NOT NULL UNIQUE,
  deskripsi TEXT,
  fungsi_utama VARCHAR(255),
  diubah_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabel kunjungan
CREATE TABLE IF NOT EXISTS kunjungan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  scene_id VARCHAR(100) NOT NULL,
  mode ENUM('jalan', 'tour') NOT NULL,
  waktu TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_scene (scene_id),
  INDEX idx_waktu (waktu)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
