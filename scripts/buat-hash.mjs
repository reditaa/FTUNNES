// Skrip untuk membuat hash SHA-256 dari kata sandi
// Penggunaan: npm run buat-hash

import readline from "readline";
import crypto from "crypto";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

rl.question("Masukkan kata sandi untuk di-hash: ", (password) => {
  if (!password) {
    console.log("Kata sandi tidak boleh kosong.");
    rl.close();
    process.exit(1);
  }

  const hash = crypto.createHash("sha256").update(password).digest("hex");
  console.log("\nHash SHA-256:");
  console.log(hash);
  console.log("\nCara penggunaan:");
  console.log("1. Buka file .env di root proyek");
  console.log("2. Tambahkan baris berikut:");
  console.log("   VITE_ADMIN_USER=nama_pengguna_anda");
  console.log(`   VITE_ADMIN_PASS_HASH=${hash}`);
  console.log("3. Simpan file .env");
  console.log("4. Restart server dev (jika sedang berjalan)");
  console.log("\nCatatan: Salin hanya 64 karakter tanpa spasi.");

  rl.close();
});
