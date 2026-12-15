import fs from "fs";
import path from "path";
import pool from "./config.js";

async function migrate() {
  try {
    const schemaPath = path.join(process.cwd(), "db", "schema.sql");
    const schema = fs.readFileSync(schemaPath, "utf8");

    const statements = schema
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const connection = await pool.getConnection();

    for (const statement of statements) {
      await connection.query(statement);
    }

    connection.release();
    console.log("✅ Migrasi database berhasil.");
  } catch (error) {
    console.error("❌ Gagal migrasi database:", error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrate();
