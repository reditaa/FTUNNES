import express from "express";
import jwt from "jsonwebtoken";
import pool from "../db/config.js";
import { z } from "zod";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "rahasia-default";

// Validasi kunjungan
const kunjunganSchema = z.object({
  scene_id: z.string().min(1).max(100),
  mode: z.enum(["jalan", "tour"]),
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

// POST /api/kunjungan (publik)
router.post("/", async (req, res) => {
  try {
    const { scene_id, mode } = kunjunganSchema.parse(req.body);

    const connection = await pool.getConnection();
    await connection.query(
      "INSERT INTO kunjungan (scene_id, mode) VALUES (?, ?)",
      [scene_id, mode]
    );
    connection.release();

    res.json({ success: true });
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({ error: "Data tidak valid" });
    }
    console.error("Error catat kunjungan:", error);
    // Gagal diam-diam, tidak mengganggu frontend
    res.json({ success: true });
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

export default router;
