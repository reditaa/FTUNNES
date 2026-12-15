import express from "express";
import jwt from "jsonwebtoken";
import pool from "../db/config.js";
import { z } from "zod";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "rahasia-default";

// Validasi update scene info
const updateSceneSchema = z.object({
  deskripsi: z.string().max(1000).optional(),
  fungsi_utama: z.string().max(255).optional(),
});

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

// GET /api/scene-info (publik)
router.get("/", async (req, res) => {
  try {
    const connection = await pool.getConnection();
    const [rows] = await connection.query(
      "SELECT scene_id, deskripsi, fungsi_utama FROM scene_info"
    );
    connection.release();

    res.json(rows);
  } catch (error) {
    console.error("Error ambil scene info:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// GET /api/scene-info/:id (publik)
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const connection = await pool.getConnection();
    const [rows] = await connection.query(
      "SELECT scene_id, deskripsi, fungsi_utama FROM scene_info WHERE scene_id = ?",
      [id]
    );
    connection.release();

    if (rows.length === 0) {
      return res.status(404).json({ error: "Scene tidak ditemukan" });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error("Error ambil scene info:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// PUT /api/admin/scene-info/:id (admin)
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { deskripsi, fungsi_utama } = updateSceneSchema.parse(req.body);

    // Tolak HTML
    const stripHtml = (str) => {
      if (!str) return str;
      return str.replace(/<[^>]*>/g, "");
    };

    const cleanDeskripsi = deskripsi ? stripHtml(deskripsi) : null;
    const cleanFungsi = fungsi_utama ? stripHtml(fungsi_utama) : null;

    const connection = await pool.getConnection();
    const [result] = await connection.query(
      "UPDATE scene_info SET deskripsi = ?, fungsi_utama = ? WHERE scene_id = ?",
      [cleanDeskripsi, cleanFungsi, id]
    );
    connection.release();

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Scene tidak ditemukan" });
    }

    res.json({ success: true });
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({ error: "Data tidak valid" });
    }
    console.error("Error update scene info:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

export default router;
