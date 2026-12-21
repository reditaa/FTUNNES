import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import multer from "multer";
import sharp from "sharp";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import pool from "../db/config.js";
import { z } from "zod";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "rahasia-default";
const COOKIE_MAX_AGE = 2 * 60 * 60 * 1000; // 2 jam

// Konfigurasi multer untuk upload foto
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadsDir = path.join(process.cwd(), "../public/uploaded-photos");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    // Generate nama file unik dengan timestamp dan random string
    const ext = path.extname(file.originalname);
    const randomString = crypto.randomBytes(8).toString("hex");
    const filename = `${Date.now()}-${randomString}${ext}`;
    cb(null, filename);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
  fileFilter: (req, file, cb) => {
    // Hanya izinkan JPG, PNG, WebP
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Hanya file JPG, PNG, atau WebP yang diperbolehkan"), false);
    }
  },
});

// Konfigurasi multer untuk temporary file (untuk ganti foto tour)
const tempStorage = multer.memoryStorage();
const tempUpload = multer({
  storage: tempStorage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
});

// Middleware autentikasi admin
const authMiddleware = (req, res, next) => {
  try {
    const token = req.cookies.auth_token;

    if (!token) {
      return res.status(401).json({ error: "Belum masuk" });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({ error: "Token tidak valid" });
    }
    console.error("Error autentikasi:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
};

// Validasi login
const loginSchema = z.object({
  username: z.string().min(1).max(50),
  password: z.string().min(1),
});

// Validasi update scene info
const updateSceneSchema = z.object({
  mode: z.enum(["jalan", "tour"]).optional(),
  nama: z.string().max(255).nullable().optional(),
  deskripsi: z.string().max(1000).nullable().optional(),
  fungsi_utama: z.string().max(255).nullable().optional(),
  hotspot_labels: z.record(z.string()).nullable().optional(),
  marker_labels: z.record(z.string()).nullable().optional(),
});

// Validasi pengaturan
const updatePengaturanSchema = z.object({
  kunci: z.string().min(1).max(50),
  nilai: z.string().max(1000),
});

// POST /api/admin/login
router.post("/login", async (req, res) => {
  try {
    const { username, password } = loginSchema.parse(req.body);

    const connection = await pool.getConnection();
    const [rows] = await connection.query(
      "SELECT id, username, password_hash FROM admin_users WHERE username = ?",
      [username]
    );
    connection.release();

    if (rows.length === 0) {
      return res.status(401).json({ error: "Nama pengguna atau kata sandi salah" });
    }

    const user = rows[0];
    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ error: "Nama pengguna atau kata sandi salah" });
    }

    const token = jwt.sign(
      { userId: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: "2h" }
    );

    res.cookie("auth_token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: COOKIE_MAX_AGE,
    });

    res.json({ success: true, username: user.username });
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({ error: "Data tidak valid" });
    }
    console.error("Error login:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// POST /api/admin/logout
router.post("/logout", (req, res) => {
  res.clearCookie("auth_token");
  res.json({ success: true });
});

// GET /api/admin/saya
router.get("/saya", async (req, res) => {
  try {
    const token = req.cookies.auth_token;

    if (!token) {
      return res.status(401).json({ error: "Belum masuk" });
    }

    const decoded = jwt.verify(token, JWT_SECRET);

    const connection = await pool.getConnection();
    const [rows] = await connection.query(
      "SELECT id, username FROM admin_users WHERE id = ?",
      [decoded.userId]
    );
    connection.release();

    if (rows.length === 0) {
      return res.status(401).json({ error: "Pengguna tidak ditemukan" });
    }

    res.json({ id: rows[0].id, username: rows[0].username });
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({ error: "Token tidak valid" });
    }
    console.error("Error cek sesi:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// PUT /api/admin/scene-info/:id (admin)
router.put("/scene-info/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { mode, nama, deskripsi, fungsi_utama, hotspot_labels, marker_labels } = updateSceneSchema.parse(req.body);

    // Tolak HTML
    const stripHtml = (str) => {
      if (!str) return str;
      return str.replace(/<[^>]*>/g, "");
    };

    const cleanNama = nama ? stripHtml(nama) : null;
    const cleanDeskripsi = deskripsi ? stripHtml(deskripsi) : null;
    const cleanFungsi = fungsi_utama ? stripHtml(fungsi_utama) : null;

    const connection = await pool.getConnection();

    // Cek apakah scene sudah ada untuk mode yang ditentukan
    const [existing] = await connection.query(
      "SELECT id FROM scene_info WHERE scene_id = ? AND mode = ?",
      [id, mode || "tour"]
    );

    if (existing.length === 0) {
      // Insert baru
      await connection.query(
        "INSERT INTO scene_info (scene_id, mode, nama, deskripsi, fungsi_utama, hotspot_labels, marker_labels) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [id, mode || "tour", cleanNama, cleanDeskripsi, cleanFungsi, hotspot_labels ? JSON.stringify(hotspot_labels) : null, marker_labels ? JSON.stringify(marker_labels) : null]
      );
    } else {
      // Update existing
      const [result] = await connection.query(
        "UPDATE scene_info SET nama = ?, deskripsi = ?, fungsi_utama = ?, hotspot_labels = ?, marker_labels = ? WHERE scene_id = ? AND mode = ?",
        [cleanNama, cleanDeskripsi, cleanFungsi, hotspot_labels ? JSON.stringify(hotspot_labels) : null, marker_labels ? JSON.stringify(marker_labels) : null, id, mode || "tour"]
      );

      if (result.affectedRows === 0) {
        connection.release();
        return res.status(404).json({ error: "Scene tidak ditemukan" });
      }
    }

    connection.release();
    res.json({ success: true });
  } catch (error) {
    if (error.name === "ZodError") {
      const errorDetails = error.errors.map((e) => `${e.path.join(".")}: ${e.message}`).join(", ");
      return res.status(400).json({ error: "Data tidak valid", details: errorDetails });
    }
    console.error("Error update scene info:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// POST /api/admin/scene-info/:id/upload-foto (admin)
router.post("/scene-info/:id/upload-foto", authMiddleware, upload.single("foto"), async (req, res) => {
  try {
    const { id } = req.params;
    const { mode } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: "Tidak ada file yang diunggah" });
    }

    // Validasi mode
    const sceneMode = mode || "tour";
    if (!["jalan", "tour"].includes(sceneMode)) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: "Mode tidak valid" });
    }

    // Buat thumbnail
    const uploadsDir = path.join(process.cwd(), "../public/uploaded-photos");
    const thumbsDir = path.join(uploadsDir, "thumbs");
    if (!fs.existsSync(thumbsDir)) {
      fs.mkdirSync(thumbsDir, { recursive: true });
    }

    const thumbnailFilename = `thumb-${req.file.filename}`;
    const thumbnailPath = path.join(thumbsDir, thumbnailFilename);

    await sharp(req.file.path)
      .resize(300, 200, { fit: "cover" })
      .jpeg({ quality: 80 })
      .toFile(thumbnailPath);

    // Simpan ke database
    const connection = await pool.getConnection();

    // Simpan ke tabel uploaded_photos
    await connection.query(
      `INSERT INTO uploaded_photos (scene_id, mode, original_filename, stored_filename, thumbnail_filename, file_size, mime_type)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, sceneMode, req.file.originalname, req.file.filename, thumbnailFilename, req.file.size, req.file.mimetype]
    );

    // Update scene_info dengan foto_path
    const [existing] = await connection.query(
      "SELECT id FROM scene_info WHERE scene_id = ? AND mode = ?",
      [id, sceneMode]
    );

    if (existing.length === 0) {
      await connection.query(
        "INSERT INTO scene_info (scene_id, mode, foto_path) VALUES (?, ?, ?)",
        [id, sceneMode, `/uploaded-photos/${req.file.filename}`]
      );
    } else {
      await connection.query(
        "UPDATE scene_info SET foto_path = ? WHERE scene_id = ? AND mode = ?",
        [`/uploaded-photos/${req.file.filename}`, id, sceneMode]
      );
    }

    connection.release();

    res.json({
      success: true,
      foto_path: `/uploaded-photos/${req.file.filename}`,
      thumbnail_path: `/uploaded-photos/thumbs/${thumbnailFilename}`,
    });
  } catch (error) {
    // Hapus file jika terjadi error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error("Error upload foto:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// POST /api/admin/scene-info/:id/restore-foto (admin)
router.post("/scene-info/:id/restore-foto", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { mode } = req.body;

    const sceneMode = mode || "tour";

    const connection = await pool.getConnection();

    // Update scene_info untuk menghapus foto_path (restore ke foto asli)
    await connection.query(
      "UPDATE scene_info SET foto_path = NULL WHERE scene_id = ? AND mode = ?",
      [id, sceneMode]
    );

    connection.release();

    res.json({ success: true });
  } catch (error) {
    console.error("Error restore foto:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// GET /api/admin/statistik (admin)
router.get("/statistik", authMiddleware, async (req, res) => {
  try {
    const connection = await pool.getConnection();

    // Kunjungan per scene
    const [sceneStats] = await connection.query(`
      SELECT scene_id, mode, COUNT(*) as jumlah
      FROM kunjungan
      GROUP BY scene_id, mode
      ORDER BY scene_id, mode
    `);

    // Kunjungan 7 hari terakhir
    const [dailyStats] = await connection.query(`
      SELECT DATE(waktu) as tanggal, mode, COUNT(*) as jumlah
      FROM kunjungan
      WHERE waktu >= DATE_SUB(NOW(), INTERVAL 7 DAY)
      GROUP BY DATE(waktu), mode
      ORDER BY tanggal DESC, mode
    `);

    connection.release();

    res.json({ sceneStats, dailyStats });
  } catch (error) {
    console.error("Error ambil statistik:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// GET /api/admin/pengaturan/:kunci (admin)
router.get("/pengaturan/:kunci", authMiddleware, async (req, res) => {
  try {
    const { kunci } = req.params;

    const connection = await pool.getConnection();
    const [rows] = await connection.query(
      "SELECT nilai FROM pengaturan WHERE kunci = ?",
      [kunci]
    );
    connection.release();

    if (rows.length === 0) {
      return res.json({ nilai: null });
    }

    res.json({ nilai: rows[0].nilai });
  } catch (error) {
    console.error("Error ambil pengaturan:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// PUT /api/admin/pengaturan (admin)
router.put("/pengaturan", authMiddleware, async (req, res) => {
  try {
    const { kunci, nilai } = updatePengaturanSchema.parse(req.body);

    const connection = await pool.getConnection();

    // Cek apakah pengaturan sudah ada
    const [existing] = await connection.query(
      "SELECT id FROM pengaturan WHERE kunci = ?",
      [kunci]
    );

    if (existing.length === 0) {
      // Insert baru
      await connection.query(
        "INSERT INTO pengaturan (kunci, nilai) VALUES (?, ?)",
        [kunci, nilai]
      );
    } else {
      // Update existing
      await connection.query(
        "UPDATE pengaturan SET nilai = ? WHERE kunci = ?",
        [nilai, kunci]
      );
    }

    connection.release();
    res.json({ success: true });
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({ error: "Data tidak valid" });
    }
    console.error("Error update pengaturan:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// PUT /api/admin/scene-foto/:id (admin) - Ganti foto scene di public/tour/
router.put("/scene-foto/:id", authMiddleware, tempUpload.single("foto"), async (req, res) => {
  try {
    const { id } = req.params;

    if (!req.file) {
      return res.status(400).json({ error: "Tidak ada file yang diunggah" });
    }

    // Validasi magic bytes (tipe file sebenarnya)
    const buffer = req.file.buffer;
    let isValidImage = false;

    // Cek magic bytes
    if (buffer.length >= 4) {
      const header = buffer.subarray(0, 4).toString("hex");
      // JPEG: FF D8 FF
      if (header.startsWith("ffd8ff")) {
        isValidImage = true;
      }
      // PNG: 89 50 4E 47
      else if (header === "89504e47") {
        isValidImage = true;
      }
      // WebP: 52 49 46 46 ... 57 45 42 50
      else if (header.startsWith("52494646") && buffer.length >= 12) {
        const webpHeader = buffer.subarray(8, 12).toString("ascii");
        if (webpHeader === "WEBP") {
          isValidImage = true;
        }
      }
    }

    if (!isValidImage) {
      return res.status(400).json({ error: "Hanya file JPG, PNG, atau WebP yang diperbolehkan" });
    }

    // Cek apakah scene id ada di data
    const connection = await pool.getConnection();
    try {
      // Cek di generated scenes (baca dari file JSON)
      const generatedScenesPath = path.join(process.cwd(), "../src/data/scenes.generated.json");
      if (!fs.existsSync(generatedScenesPath)) {
        connection.release();
        return res.status(404).json({ error: "Scene tidak ditemukan" });
      }

      const generatedScenes = JSON.parse(fs.readFileSync(generatedScenesPath, "utf-8"));
      const sceneExists = generatedScenes.some((s) => s.id === id && s.type === "photo");

      if (!sceneExists) {
        connection.release();
        return res.status(404).json({ error: "Scene tidak ditemukan" });
      }

      // Path file tujuan
      const tourDir = path.join(process.cwd(), "../public/tour");
      const thumbsDir = path.join(tourDir, "thumbs");
      const cadanganDir = path.join(tourDir, "cadangan");

      // Buat folder jika belum ada
      if (!fs.existsSync(tourDir)) fs.mkdirSync(tourDir, { recursive: true });
      if (!fs.existsSync(thumbsDir)) fs.mkdirSync(thumbsDir, { recursive: true });
      if (!fs.existsSync(cadanganDir)) fs.mkdirSync(cadanganDir, { recursive: true });

      const targetFilePath = path.join(tourDir, `${id}.jpg`);
      const targetThumbPath = path.join(thumbsDir, `${id}.jpg`);

      // Cadangkan foto lama jika ada
      if (fs.existsSync(targetFilePath)) {
        const timestamp = Date.now();
        const cadanganPath = path.join(cadanganDir, `${id}-${timestamp}.jpg`);
        fs.copyFileSync(targetFilePath, cadanganPath);
      }

      // Proses dengan sharp ke file temporary
      const tempFilePath = path.join(tourDir, `${id}.tmp`);
      const tempThumbPath = path.join(thumbsDir, `${id}.tmp`);

      await sharp(buffer)
        .rotate() // Ikuti EXIF orientation
        .withMetadata() // Keep EXIF first for orientation
        .resize(2560, null, {
          maxWithoutEnlargement: true, // Jangan perbesar
          fit: "inside",
        })
        .jpeg({ quality: 82 })
        .toFile(tempFilePath);

      // Buat thumbnail
      await sharp(buffer)
        .rotate()
        .resize(400, null, {
          maxWithoutEnlargement: true,
          fit: "inside",
        })
        .jpeg({ quality: 82 })
        .toFile(tempThumbPath);

      // Rename atomik
      fs.renameSync(tempFilePath, targetFilePath);
      fs.renameSync(tempThumbPath, targetThumbPath);

      // Hapus metadata EXIF dari file final (opsional, tapi sesuai permintaan)
      await sharp(targetFilePath)
        .rotate()
        .withMetadata({}) // Hapus semua metadata termasuk GPS
        .jpeg({ quality: 82 })
        .toFile(tempFilePath);
      fs.renameSync(tempFilePath, targetFilePath);

      connection.release();

      const timestamp = Date.now();
      res.json({
        success: true,
        url: `/tour/${id}.jpg?v=${timestamp}`,
        thumbnail_url: `/tour/thumbs/${id}.jpg?v=${timestamp}`,
      });
    } catch (dbError) {
      connection.release();
      throw dbError;
    }
  } catch (error) {
    console.error("Error ganti foto scene:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

export default router;
