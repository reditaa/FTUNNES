import { readFile } from "node:fs/promises";
import vm from "node:vm";
import pool from "./config.js";

const dataDir = new URL("../../src/data/", import.meta.url);
const baca = (nama) => readFile(new URL(nama, dataDir), "utf8");

let connection;
try {
  const scenes = JSON.parse(await baca("scenes.generated.json"));

  const sumber = await baca("locationFunctions.ts");
  const cocok = sumber.match(/LOCATION_FUNCTIONS[^=]*=\s*(\{[\s\S]*?\n\})/);
  if (!cocok) throw new Error("LOCATION_FUNCTIONS tidak ditemukan");
  const fungsi = vm.runInNewContext(`(${cocok[1]})`);

  connection = await pool.getConnection();
  await connection.beginTransaction();

  for (const scene of scenes) {
    await connection.query(
      "INSERT INTO scene_info (scene_id, deskripsi, fungsi_utama) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE deskripsi = VALUES(deskripsi), fungsi_utama = VALUES(fungsi_utama)",
      [scene.id, scene.description || null, fungsi[scene.id] ?? null]
    );
  }

  await connection.commit();
  console.log(`✅ ${scenes.length} lokasi masuk, ${Object.keys(fungsi).length} punya fungsi utama.`);
} catch (error) {
  if (connection) await connection.rollback();
  console.error("❌ Gagal:", error.message);
  process.exitCode = 1;
} finally {
  connection?.release();
  await pool.end();
}