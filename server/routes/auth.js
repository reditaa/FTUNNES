import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../db/config.js";
import { z } from "zod";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "rahasia-default";
const COOKIE_MAX_AGE = 2 * 60 * 60 * 1000; // 2 jam

// Validasi login
const loginSchema = z.object({
  username: z.string().min(1).max(50),
  password: z.string().min(1),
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

export default router;
