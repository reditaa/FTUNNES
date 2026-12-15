import express from "express";
import pool from "../db/config.js";

const router = express.Router();

// GET /api/scene-info (publik)
router.get("/", async (req, res) => {
  try {
    const connection = await pool.getConnection();
    const [rows] = await connection.query(
      "SELECT scene_id, nama, deskripsi, fungsi_utama FROM scene_info"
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
      "SELECT scene_id, nama, deskripsi, fungsi_utama FROM scene_info WHERE scene_id = ?",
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

export default router;
