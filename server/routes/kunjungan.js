import express from "express";
import pool from "../db/config.js";
import { z } from "zod";

const router = express.Router();

// Validasi kunjungan
const kunjunganSchema = z.object({
  scene_id: z.string().min(1).max(100),
  mode: z.enum(["jalan", "tour"]),
});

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

export default router;
