import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "path";
import authRoutes from "./routes/auth.js";
import sceneRoutes from "./routes/scene.js";
import kunjunganRoutes from "./routes/kunjungan.js";
import { publicFaqRouter, adminFaqRouter } from "./routes/faq.js";

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware keamanan
app.use(helmet());

// Body parser dengan batas ukuran
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));
app.use(cookieParser());

// Static files untuk uploaded photos
const uploadsDir = path.join(process.cwd(), "../public/uploaded-photos");
app.use("/uploaded-photos", express.static(uploadsDir));

// Static files untuk tour dan jalan
const tourDir = path.join(process.cwd(), "../public/tour");
const jalanDir = path.join(process.cwd(), "../public/jalan");
app.use("/tour", express.static(tourDir));
app.use("/jalan", express.static(jalanDir));

// CORS
const corsOrigin = process.env.CORS_ORIGIN || (process.env.NODE_ENV === "production" ? "" : "http://localhost:5173");
if (process.env.NODE_ENV === "production" && !corsOrigin) {
  throw new Error("CORS_ORIGIN wajib diisi di environment produksi (server/.env)");
}
app.use((req, res, next) => {
  if (corsOrigin) {
    res.header("Access-Control-Allow-Origin", corsOrigin);
  }
  res.header("Access-Control-Allow-Credentials", "true");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  max: 300, // 300 request per 15 menit
  message: "Terlalu banyak permintaan, coba lagi nanti.",
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 menit
  max: 5, // 5 percobaan gagal per 15 menit
  message: "Terlalu banyak percobaan login, coba lagi dalam 15 menit.",
  skipSuccessfulRequests: true,
});

// Routes
app.use("/api/admin/login", authLimiter, authRoutes);
app.use("/api/admin/faq", limiter, adminFaqRouter);
app.use("/api/admin", authRoutes);
app.use("/api/scene-info", limiter, sceneRoutes);
app.use("/api/kunjungan", limiter, kunjunganRoutes);
app.use("/api/faq", limiter, publicFaqRouter);

// Error handler
app.use((err, req, res, _next) => {
  console.error("Error server:", err);
  res.status(500).json({ error: "Terjadi kesalahan server" });
});

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
