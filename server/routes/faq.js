import express from "express";
import { z } from "zod";
import pool from "../db/config.js";
import { authMiddleware } from "./auth.js";

const publicFaqRouter = express.Router();
const adminFaqRouter = express.Router();

const faqBodySchema = z.object({
  kategori: z.enum(["umum", "caraPakai", "fitur"]),
  pertanyaan: z.string().trim().min(1, "Pertanyaan wajib diisi").max(500, "Pertanyaan maksimal 500 karakter"),
  jawaban: z.string().trim().min(1, "Jawaban wajib diisi").max(5000, "Jawaban maksimal 5000 karakter"),
  urutan: z.coerce.number().int().min(1).max(9999).optional(),
  aktif: z.boolean().optional().default(true),
});

const reorderSchema = z.object({
  arah: z.enum(["naik", "turun"]),
});

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function stripHtml(text) {
  return text.replace(/<[^>]*>/g, "").trim();
}

// GET /api/faq (publik: hanya FAQ aktif sesuai urutan)
publicFaqRouter.get("/", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, kategori, pertanyaan, jawaban, urutan
       FROM faq
       WHERE aktif = 1
       ORDER BY FIELD(kategori, 'umum', 'caraPakai', 'fitur'), urutan ASC, id ASC`
    );
    res.json(rows);
  } catch (error) {
    console.error("Error ambil FAQ publik:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// GET /api/admin/faq (admin: semua FAQ termasuk nonaktif)
adminFaqRouter.get("/", authMiddleware, async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, kategori, pertanyaan, jawaban, urutan, aktif
       FROM faq
       ORDER BY FIELD(kategori, 'umum', 'caraPakai', 'fitur'), urutan ASC, id ASC`
    );
    res.json(
      rows.map((row) => ({
        ...row,
        aktif: Boolean(row.aktif),
      }))
    );
  } catch (error) {
    console.error("Error ambil FAQ admin:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// POST /api/admin/faq (admin: tambah FAQ)
adminFaqRouter.post("/", authMiddleware, async (req, res) => {
  try {
    const parsed = faqBodySchema.parse(req.body);
    const pertanyaan = stripHtml(parsed.pertanyaan);
    const jawaban = stripHtml(parsed.jawaban);

    if (!pertanyaan || !jawaban) {
      return res.status(400).json({ error: "Pertanyaan dan jawaban tidak boleh kosong" });
    }

    const connection = await pool.getConnection();
    try {
      let urutan = parsed.urutan;
      if (urutan === undefined) {
        const [maxRows] = await connection.query(
          "SELECT COALESCE(MAX(urutan), 0) AS max_urutan FROM faq WHERE kategori = ?",
          [parsed.kategori]
        );
        urutan = (maxRows[0]?.max_urutan ?? 0) + 1;
      }

      const [result] = await connection.query(
        "INSERT INTO faq (kategori, pertanyaan, jawaban, urutan, aktif) VALUES (?, ?, ?, ?, ?)",
        [parsed.kategori, pertanyaan, jawaban, urutan, parsed.aktif ? 1 : 0]
      );

      res.status(201).json({
        id: result.insertId,
        kategori: parsed.kategori,
        pertanyaan,
        jawaban,
        urutan,
        aktif: parsed.aktif,
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({
        error: (error.issues || []).map((e) => e.message).join(", "),
      });
    }
    console.error("Error tambah FAQ:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// PUT /api/admin/faq/:id (admin: edit FAQ)
adminFaqRouter.put("/:id", authMiddleware, async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "ID FAQ tidak valid" });
    }

    const parsed = faqBodySchema.parse(req.body);
    const pertanyaan = stripHtml(parsed.pertanyaan);
    const jawaban = stripHtml(parsed.jawaban);

    if (!pertanyaan || !jawaban) {
      return res.status(400).json({ error: "Pertanyaan dan jawaban tidak boleh kosong" });
    }

    const [existing] = await pool.query("SELECT urutan FROM faq WHERE id = ?", [id]);
    if (existing.length === 0) {
      return res.status(404).json({ error: "FAQ tidak ditemukan" });
    }

    const urutan = parsed.urutan ?? existing[0].urutan;
    await pool.query(
      "UPDATE faq SET kategori = ?, pertanyaan = ?, jawaban = ?, urutan = ?, aktif = ? WHERE id = ?",
      [parsed.kategori, pertanyaan, jawaban, urutan, parsed.aktif ? 1 : 0, id]
    );

    res.json({
      id,
      kategori: parsed.kategori,
      pertanyaan,
      jawaban,
      urutan,
      aktif: parsed.aktif,
    });
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({
        error: (error.issues || []).map((e) => e.message).join(", "),
      });
    }
    console.error("Error ubah FAQ:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// PATCH /api/admin/faq/:id/urutan (admin: geser urutan naik/turun dalam kategori)
adminFaqRouter.patch("/:id/urutan", authMiddleware, async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "ID FAQ tidak valid" });
    }

    const { arah } = reorderSchema.parse(req.body);

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [targetRows] = await connection.query(
        "SELECT id, kategori FROM faq WHERE id = ?",
        [id]
      );
      if (targetRows.length === 0) {
        await connection.rollback();
        return res.status(404).json({ error: "FAQ tidak ditemukan" });
      }

      const { kategori } = targetRows[0];
      const [categoryRows] = await connection.query(
        "SELECT id, urutan FROM faq WHERE kategori = ? ORDER BY urutan ASC, id ASC",
        [kategori]
      );

      const currentIdx = categoryRows.findIndex((r) => r.id === id);
      const swapIdx = arah === "naik" ? currentIdx - 1 : currentIdx + 1;

      if (swapIdx >= 0 && swapIdx < categoryRows.length) {
        // Normalisasi urutan 1..N lalu tukar posisi agar pasti bergeser meski ada nilai urutan kembar
        const reordered = [...categoryRows];
        const temp = reordered[currentIdx];
        reordered[currentIdx] = reordered[swapIdx];
        reordered[swapIdx] = temp;

        for (let i = 0; i < reordered.length; i++) {
          await connection.query("UPDATE faq SET urutan = ? WHERE id = ?", [
            i + 1,
            reordered[i].id,
          ]);
        }
      }

      await connection.commit();
      res.json({ success: true });
    } catch (err) {
      await connection.rollback().catch(() => {});
      throw err;
    } finally {
      connection.release();
    }
  } catch (error) {
    if (error.name === "ZodError") {
      return res.status(400).json({ error: "Arah urutan tidak valid" });
    }
    console.error("Error ubah urutan FAQ:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

// DELETE /api/admin/faq/:id (admin: hapus FAQ)
adminFaqRouter.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "ID FAQ tidak valid" });
    }

    const [result] = await pool.query("DELETE FROM faq WHERE id = ?", [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "FAQ tidak ditemukan" });
    }

    res.json({ success: true });
  } catch (error) {
    console.error("Error hapus FAQ:", error);
    res.status(500).json({ error: "Terjadi kesalahan server" });
  }
});

export { publicFaqRouter, adminFaqRouter };
