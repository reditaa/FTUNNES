import "dotenv/config";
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
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error("JWT_SECRET wajib diisi di environment (server/.env)");
}
const COOKIE_MAX_AGE = 2 * 60 * 60 * 1000; // 2 jam
const MAX_UPLOAD_SIZE = 10 * 1024 * 1024; // 10 MB
const UPLOAD_URL_PREFIX = "/uploaded-photos/";
const UPLOADS_DIR = path.resolve(process.cwd(), "../public/uploaded-photos");
const UPLOAD_THUMBS_DIR = path.resolve(UPLOADS_DIR, "thumbs");
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

function isValidImageBuffer(buffer) {
  if (!buffer || buffer.length < 4) return false;
  const header = buffer.subarray(0, 4).toString("hex");
  if (header.startsWith("ffd8ff")) return true; // JPEG
  if (header === "89504e47") return true; // PNG
  if (header.startsWith("52494646") && buffer.length >= 12) {
    return buffer.subarray(8, 12).toString("ascii") === "WEBP";
  }
  return false;
}

function resolveUploadPath(fotoUrl) {
  if (typeof fotoUrl !== "string" || !fotoUrl.startsWith(UPLOAD_URL_PREFIX)) {
    return null;
  }
  const cleanUrl = fotoUrl.split("?")[0];
  const relPath = cleanUrl.slice(UPLOAD_URL_PREFIX.length);
  if (!relPath || relPath.includes("\0") || relPath.includes("/") || relPath.includes("\\")) {
    return null;
  }
  const resolved = path.resolve(UPLOADS_DIR, relPath);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

function resolveUploadThumbPath(mainFilePath) {
  if (!mainFilePath) return null;
  const thumbName = `thumb-${path.basename(mainFilePath)}`;
  const resolved = path.resolve(UPLOAD_THUMBS_DIR, thumbName);
  if (!resolved.startsWith(UPLOAD_THUMBS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

async function safeUnlink(filePath) {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch (err) {
    if (err.code !== "ENOENT") {
      console.error("Gagal menghapus file lama:", filePath, err);
    }
  }
}

async function deleteOldUploadedPhotoIfUnused(connection, oldFotoPath, newFotoPath) {
  if (!oldFotoPath || oldFotoPath === newFotoPath) return;
  const oldFilePath = resolveUploadPath(oldFotoPath);
  if (!oldFilePath) return;

  const [refs] = await connection.query(
    "SELECT COUNT(*) AS total FROM scene_info WHERE foto_path = ?",
    [oldFotoPath]
  );
  if (refs[0]?.total > 0) return;

  await safeUnlink(oldFilePath);
  await safeUnlink(resolveUploadThumbPath(oldFilePath));

  const oldFilename = path.basename(oldFilePath);
  await connection.query("DELETE FROM uploaded_photos WHERE stored_filename = ?", [oldFilename]);
}

function handleSinglePhotoUpload(multerInstance) {
  return (req, res, next) => {
    multerInstance.single("foto")(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ error: "Ukuran file maksimal 10 MB" });
      }
      return res.status(400).json({ error: err.message || "File tidak valid" });
    });
  };
}

// Konfigurasi multer untuk upload foto
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    cb(null, UPLOADS_DIR);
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
    fileSize: MAX_UPLOAD_SIZE,
  },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Hanya file JPG, PNG, atau WebP yang diperbolehkan"), false);
    }
  },
});

// Konfigurasi multer untuk temporary file (untuk ganti foto scene)
const tempStorage = multer.memoryStorage();
const tempUpload = multer({
  storage: tempStorage,
  limits: {
    fileSize: MAX_UPLOAD_SIZE,
  },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Hanya file JPG, PNG, atau WebP yang diperbolehkan"), false);
    }
  },
});

// Middleware autentikasi admin
export const authMiddleware = (req, res, next) => {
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
  hotspot_labels: z.record(z.string(), z.string()).nullable().optional(),
  marker_labels: z.record(z.string(), z.string()).nullable().optional(),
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
      const errorDetails = (error.issues || []).map((e) => `${e.path.join(".")}: ${e.message}`).join(", ");
      return res.status(400).json({ error: "Data tidak valid", details: errorDetails });
    }
    console.error("Error update scene info:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// POST /api/admin/scene-info/:id/upload-foto (admin)
router.post(
  "/scene-info/:id/upload-foto",
  authMiddleware,
  handleSinglePhotoUpload(upload),
  async (req, res) => {
    let savedThumbPath = null;
    try {
      const { id } = req.params;
      const { mode } = req.body;

      if (!req.file) {
        return res.status(400).json({ error: "Tidak ada file yang diunggah" });
      }

      const sceneMode = mode || "tour";
      if (!["jalan", "tour"].includes(sceneMode) || !/^[a-zA-Z0-9_-]+$/.test(id)) {
        await safeUnlink(req.file.path);
        return res.status(400).json({ error: "Mode atau ID scene tidak valid" });
      }

      if (!fs.existsSync(UPLOAD_THUMBS_DIR)) {
        fs.mkdirSync(UPLOAD_THUMBS_DIR, { recursive: true });
      }

      const thumbnailFilename = `thumb-${req.file.filename}`;
      savedThumbPath = path.join(UPLOAD_THUMBS_DIR, thumbnailFilename);

      await sharp(req.file.path)
        .resize(300, 200, { fit: "cover" })
        .jpeg({ quality: 80 })
        .toFile(savedThumbPath);

      const newFotoPath = `${UPLOAD_URL_PREFIX}${req.file.filename}`;
      const connection = await pool.getConnection();
      let oldFotoPath = null;

      try {
        const [existing] = await connection.query(
          "SELECT id, foto_path FROM scene_info WHERE scene_id = ? AND mode = ?",
          [id, sceneMode]
        );
        oldFotoPath = existing[0]?.foto_path || null;

        await connection.beginTransaction();

        await connection.query(
          `INSERT INTO uploaded_photos (scene_id, mode, original_filename, stored_filename, thumbnail_filename, file_size, mime_type)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [id, sceneMode, req.file.originalname, req.file.filename, thumbnailFilename, req.file.size, req.file.mimetype]
        );

        if (existing.length === 0) {
          await connection.query(
            "INSERT INTO scene_info (scene_id, mode, foto_path) VALUES (?, ?, ?)",
            [id, sceneMode, newFotoPath]
          );
        } else {
          await connection.query(
            "UPDATE scene_info SET foto_path = ? WHERE scene_id = ? AND mode = ?",
            [newFotoPath, id, sceneMode]
          );
        }

        await connection.commit();
        await deleteOldUploadedPhotoIfUnused(connection, oldFotoPath, newFotoPath);
      } catch (dbErr) {
        await connection.rollback().catch(() => {});
        throw dbErr;
      } finally {
        connection.release();
      }

      res.json({
        success: true,
        foto_path: newFotoPath,
        thumbnail_path: `/uploaded-photos/thumbs/${thumbnailFilename}`,
      });
    } catch (error) {
      if (req.file?.path) await safeUnlink(req.file.path);
      if (savedThumbPath) await safeUnlink(savedThumbPath);
      console.error("Error upload foto:", error);
      res.status(500).json({ error: "Terjadi kesalahan server" });
    }
  }
);

// POST /api/admin/scene-info/:id/restore-foto (admin)
router.post("/scene-info/:id/restore-foto", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { mode } = req.body;

    const sceneMode = mode || "tour";
    if (!["jalan", "tour"].includes(sceneMode)) {
      return res.status(400).json({ error: "Mode tidak valid" });
    }

    const connection = await pool.getConnection();
    try {
      const [existing] = await connection.query(
        "SELECT foto_path FROM scene_info WHERE scene_id = ? AND mode = ?",
        [id, sceneMode]
      );
      const oldFotoPath = existing[0]?.foto_path || null;

      await connection.query(
        "UPDATE scene_info SET foto_path = NULL WHERE scene_id = ? AND mode = ?",
        [id, sceneMode]
      );

      await deleteOldUploadedPhotoIfUnused(connection, oldFotoPath, null);
    } finally {
      connection.release();
    }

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

// PUT /api/admin/scene-foto/:id (admin) - Ganti foto scene dengan nama unik di folder upload
router.put(
  "/scene-foto/:id",
  authMiddleware,
  handleSinglePhotoUpload(tempUpload),
  async (req, res) => {
    let savedNewFilePath = null;
    let savedNewThumbPath = null;

    try {
      const { id } = req.params;
      const { mode } = req.body;

      // 1. Validasi file baru (JPG/PNG/WebP, maks 10 MB) & input
      if (!req.file) {
        return res.status(400).json({ error: "Tidak ada file yang diunggah" });
      }

      const sceneMode = mode || "tour";
      if (!["jalan", "tour"].includes(sceneMode)) {
        return res.status(400).json({ error: "Mode tidak valid" });
      }

      if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
        return res.status(400).json({ error: "ID scene tidak valid" });
      }

      const buffer = req.file.buffer;
      if (!isValidImageBuffer(buffer)) {
        return res.status(400).json({ error: "Hanya file JPG, PNG, atau WebP yang diperbolehkan" });
      }

      try {
        await sharp(buffer).metadata();
      } catch {
        return res.status(400).json({ error: "File gambar rusak atau tidak valid" });
      }

      // Cek apakah scene id ada di data
      const generatedScenesPath = path.join(process.cwd(), "../src/data/scenes.generated.json");
      if (!fs.existsSync(generatedScenesPath)) {
        return res.status(404).json({ error: "Scene tidak ditemukan" });
      }

      const generatedScenes = JSON.parse(fs.readFileSync(generatedScenesPath, "utf-8"));
      const sceneExists = generatedScenes.some((s) => s.id === id && s.type === "photo");
      if (!sceneExists) {
        return res.status(404).json({ error: "Scene tidak ditemukan" });
      }

      const connection = await pool.getConnection();
      try {
        // 2. Ambil path foto lama dari database
        const [existing] = await connection.query(
          "SELECT id, foto_path FROM scene_info WHERE scene_id = ? AND mode = ?",
          [id, sceneMode]
        );
        const oldFotoPath = existing[0]?.foto_path || null;

        // 3. Simpan foto baru dengan nama unik di folder upload
        if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        if (!fs.existsSync(UPLOAD_THUMBS_DIR)) fs.mkdirSync(UPLOAD_THUMBS_DIR, { recursive: true });

        const uniqueFilename = `${id}-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.jpg`;
        const thumbFilename = `thumb-${uniqueFilename}`;
        const targetFilePath = path.join(UPLOADS_DIR, uniqueFilename);
        const targetThumbPath = path.join(UPLOAD_THUMBS_DIR, thumbFilename);

        await sharp(buffer)
          .rotate()
          .resize(2560, null, {
            withoutEnlargement: true,
            fit: "inside",
          })
          .jpeg({ quality: 82 })
          .toFile(targetFilePath);
        savedNewFilePath = targetFilePath;

        await sharp(buffer)
          .rotate()
          .resize(400, null, {
            withoutEnlargement: true,
            fit: "inside",
          })
          .jpeg({ quality: 82 })
          .toFile(targetThumbPath);
        savedNewThumbPath = targetThumbPath;

        const newFotoPath = `${UPLOAD_URL_PREFIX}${uniqueFilename}`;
        const newThumbUrl = `/uploaded-photos/thumbs/${thumbFilename}`;

        // 4. Update database (transaksi)
        await connection.beginTransaction();
        try {
          await connection.query(
            `INSERT INTO uploaded_photos (scene_id, mode, original_filename, stored_filename, thumbnail_filename, file_size, mime_type)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [id, sceneMode, req.file.originalname, uniqueFilename, thumbFilename, req.file.size, "image/jpeg"]
          );

          if (existing.length === 0) {
            await connection.query(
              "INSERT INTO scene_info (scene_id, mode, foto_path) VALUES (?, ?, ?)",
              [id, sceneMode, newFotoPath]
            );
          } else {
            await connection.query(
              "UPDATE scene_info SET foto_path = ? WHERE scene_id = ? AND mode = ?",
              [newFotoPath, id, sceneMode]
            );
          }

          await connection.commit();
        } catch (dbError) {
          await connection.rollback().catch(() => {});
          throw dbError;
        }

        // 5. Hanya jika update berhasil, hapus file foto lama
        await deleteOldUploadedPhotoIfUnused(connection, oldFotoPath, newFotoPath);

        res.json({
          success: true,
          url: newFotoPath,
          foto_path: newFotoPath,
          thumbnail_url: newThumbUrl,
        });
      } finally {
        connection.release();
      }
    } catch (error) {
      // Jika upload atau update DB gagal, hapus file baru yang telanjur tersimpan
      await safeUnlink(savedNewFilePath);
      await safeUnlink(savedNewThumbPath);
      console.error("Error ganti foto scene:", error);
      res.status(500).json({ error: "Terjadi kesalahan server" });
    }
  }
);

// Kumpulkan daftar file upload & cadangan lama yang tidak dipakai scene_info
async function findUnusedUploadFiles(connection) {
  const [rows] = await connection.query(
    "SELECT foto_path FROM scene_info WHERE foto_path IS NOT NULL"
  );
  const usedPaths = new Set(rows.map((r) => r.foto_path));
  const unused = [];

  const scanDir = (dirPath, urlPrefix, checkUsed) => {
    if (!fs.existsSync(dirPath)) return;
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const fullPath = path.resolve(dirPath, entry.name);
      const urlPath = `${urlPrefix}/${entry.name}`;
      if (!checkUsed(entry.name, urlPath, usedPaths)) {
        const stat = fs.statSync(fullPath);
        unused.push({
          url: urlPath,
          name: entry.name,
          size: stat.size,
          fullPath,
        });
      }
    }
  };

  scanDir(UPLOADS_DIR, "/uploaded-photos", (_name, url, used) => used.has(url));
  scanDir(UPLOAD_THUMBS_DIR, "/uploaded-photos/thumbs", (name, _url, used) => {
    const mainName = name.startsWith("thumb-") ? name.slice(6) : name;
    return used.has(`/uploaded-photos/${mainName}`);
  });
  scanDir(
    path.resolve(process.cwd(), "../public/jalan/cadangan"),
    "/jalan/cadangan",
    () => false
  );

  return unused;
}

// GET /api/admin/foto-tidak-terpakai (admin)
router.get("/foto-tidak-terpakai", authMiddleware, async (_req, res) => {
  const connection = await pool.getConnection();
  try {
    const unused = await findUnusedUploadFiles(connection);
    const totalSize = unused.reduce((sum, item) => sum + item.size, 0);
    res.json({
      files: unused.map(({ url, name, size }) => ({ url, name, size })),
      totalSize,
    });
  } catch (error) {
    console.error("Error cek foto tidak terpakai:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  } finally {
    connection.release();
  }
});

// DELETE /api/admin/foto-tidak-terpakai (admin)
router.delete("/foto-tidak-terpakai", authMiddleware, async (_req, res) => {
  const connection = await pool.getConnection();
  try {
    const unused = await findUnusedUploadFiles(connection);
    let deletedCount = 0;
    let freedBytes = 0;

    for (const item of unused) {
      try {
        await fs.promises.unlink(item.fullPath);
        deletedCount++;
        freedBytes += item.size;
      } catch (err) {
        if (err.code !== "ENOENT") {
          console.error("Gagal menghapus file:", item.fullPath, err);
        }
      }
    }

    // Bersihkan catatan uploaded_photos yang tidak lagi dipakai di scene_info
    await connection.query(`
      DELETE up FROM uploaded_photos up
      LEFT JOIN scene_info si
        ON si.foto_path = CONCAT('/uploaded-photos/', up.stored_filename)
      WHERE si.id IS NULL
    `);

    res.json({ success: true, deletedCount, freedBytes });
  } catch (error) {
    console.error("Error bersihkan foto tidak terpakai:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  } finally {
    connection.release();
  }
});

export default router;
