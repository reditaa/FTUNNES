import pool from "./config.js";

async function tesKoneksi() {
  try {
    const connection = await pool.getConnection();
    await connection.ping();
    connection.release();
    console.log("✅ Terhubung ke database.");
  } catch (error) {
    console.error("❌ Gagal terhubung ke database:", error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

tesKoneksi();
