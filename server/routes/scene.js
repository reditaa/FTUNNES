import express from "express";
import pool from "../db/config.js";

const router = express.Router();

// GET /api/scene-info (publik)
router.get("/", async (req, res) => {
  try {
    const { mode } = req.query;
    const connection = await pool.getConnection();

    let query = "SELECT scene_id, mode, nama, deskripsi, fungsi_utama, foto_path, hotspot_labels, marker_labels FROM scene_info";
    const params = [];

    if (mode) {
      query += " WHERE mode = ?";
      params.push(mode);
    }

    const [rows] = await connection.query(query, params);
    connection.release();

    // Parse JSON fields (handle both string and object)
    const parsedRows = rows.map((row) => ({
      ...row,
      hotspot_labels: row.hotspot_labels
        ? (typeof row.hotspot_labels === 'string' ? JSON.parse(row.hotspot_labels) : row.hotspot_labels)
        : null,
      marker_labels: row.marker_labels
        ? (typeof row.marker_labels === 'string' ? JSON.parse(row.marker_labels) : row.marker_labels)
        : null,
    }));

    res.json(parsedRows);
  } catch (error) {
    console.error("Error ambil scene info:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// GET /api/scene-info/pengaturan/mulai-tur (publik)
router.get("/pengaturan/mulai-tur", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT nilai FROM pengaturan WHERE kunci = 'mulai_tur_scene_id' LIMIT 1"
    );
    res.json({ scene_id: rows[0]?.nilai || null });
  } catch (error) {
    console.error("Error ambil pengaturan mulai-tur:", error);
    res.json({ scene_id: null });
  }
});

// GET /api/scene-info/:id (publik)
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { mode } = req.query;

    const connection = await pool.getConnection();

    let query = "SELECT scene_id, mode, nama, deskripsi, fungsi_utama, foto_path, hotspot_labels, marker_labels FROM scene_info WHERE scene_id = ?";
    const params = [id];

    if (mode) {
      query += " AND mode = ?";
      params.push(mode);
    }

    const [rows] = await connection.query(query, params);
    connection.release();

    if (rows.length === 0) {
      return res.status(404).json({ error: "Scene tidak ditemukan" });
    }

    // Parse JSON fields (handle both string and object)
    const row = rows[0];
    const parsedRow = {
      ...row,
      hotspot_labels: row.hotspot_labels
        ? (typeof row.hotspot_labels === 'string' ? JSON.parse(row.hotspot_labels) : row.hotspot_labels)
        : null,
      marker_labels: row.marker_labels
        ? (typeof row.marker_labels === 'string' ? JSON.parse(row.marker_labels) : row.marker_labels)
        : null,
    };

    res.json(parsedRow);
  } catch (error) {
    console.error("Error ambil scene info:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

export default router;
