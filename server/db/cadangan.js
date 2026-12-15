import fs from "fs";
import path from "path";
import { exec } from "child_process";
import pool from "./config.js";

async function cadangkan() {
  try {
    const tanggal = new Date().toISOString().split("T")[0];
    const filename = `cadangan-${tanggal}.sql`;
    const filepath = path.join(process.cwd(), "cadangan", filename);

    const config = pool.pool.config;
    const command = `mysqldump -h ${config.host} -P ${config.port} -u ${config.user} -p${config.password} ${config.database} > "${filepath}"`;

    exec(command, (error, stdout, stderr) => {
      if (error) {
        console.error("❌ Gagal membuat cadangan:", error.message);
        process.exit(1);
      }
      console.log(`✅ Cadangan berhasil disimpan di: ${filepath}`);
    });
  } catch (error) {
    console.error("❌ Gagal membuat cadangan:", error.message);
    process.exit(1);
  }
}

cadangkan();
