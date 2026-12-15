import readline from "readline";
import bcrypt from "bcrypt";
import pool from "./config.js";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const question = (prompt) => {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
};

async function buatAdmin() {
  try {
    const username = await question("Masukkan username admin: ");
    const password = await question("Masukkan kata sandi admin: ");

    if (!username || !password) {
      console.log("❌ Username dan kata sandi tidak boleh kosong.");
      rl.close();
      process.exit(1);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const connection = await pool.getConnection();
    await connection.query(
      "INSERT INTO admin_users (username, password_hash) VALUES (?, ?)",
      [username, passwordHash]
    );
    connection.release();

    console.log("✅ Admin berhasil dibuat.");
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      console.log("❌ Username sudah ada.");
    } else {
      console.error("❌ Gagal membuat admin:", error.message);
    }
    process.exit(1);
  } finally {
    await pool.end();
    rl.close();
  }
}

buatAdmin();
