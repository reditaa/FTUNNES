# Panduan Deploy Virtual Tour FT UNNES

Panduan singkat ini mencakup langkah memindahkan aplikasi frontend (`dist/`), backend (`server/`), database MySQL, serta foto upload ke server produksi.

---

## 1. Persiapan Domain Sebelum Build
Sebelum menjalankan `npm run build`, ganti seluruh placeholder `DOMAIN-PRODUKSI` dengan domain asli Anda (misalnya `https://virtualtour.ft.unnes.ac.id`) pada 3 file berikut:
1. `index.html` (`og:image`)
2. `public/robots.txt` (`Sitemap:`)
3. `public/sitemap.xml` (`<loc>`)

Lalu bangun ulang bundle produksi:
```bash
npm ci
npm run build
```

---

## 2. Isi `server/.env` Produksi
Salin `server/.env` di server produksi dengan nilai berikut (jangan gunakan nilai default/lokal):
```env
NODE_ENV=production
PORT=3001

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=user_db_produksi
DB_PASSWORD=password_db_yang_kuat
DB_NAME=nama_db_produksi

# Wajib diisi string acak panjang (minimal 32 karakter). Server gagal start jika kosong.
JWT_SECRET=ganti_dengan_random_hex_64_karakter

# Wajib diisi origin domain produksi (tanpa slash di akhir).
CORS_ORIGIN=https://domain-anda.ac.id
```
Cara membuat `JWT_SECRET` acak:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## 3. Pemindahan Database & Folder `public/uploaded-photos`
1. **Database MySQL**:
   - Ekspor dari lokal:
     ```bash
     mysqldump -u root -p nama_db_lokal > backup_tour.sql
     ```
   - Impor di server produksi:
     ```bash
     mysql -u user_db_produksi -p nama_db_produksi < backup_tour.sql
     ```
   - Pastikan tabel `admin_users`, `scene_info`, `uploaded_photos`, `kunjungan`, `pengaturan`, dan `faq` sudah ada beserta datanya.

2. **Folder Foto Upload (`public/uploaded-photos/`)**:
   - Salin seluruh isi `public/uploaded-photos/` (termasuk subfolder `thumbs/`) ke folder `public/uploaded-photos/` di server produksi agar path `foto_path` di database tetap cocok.
   - Pastikan user proses Node.js memiliki izin baca & tulis (`chmod 755` / `chown`) ke folder `public/uploaded-photos/`.

---

## 4. Pengaturan `trust proxy` & HTTPS (Nginx / Cloudflare)
- **HTTPS**: Aktifkan SSL/HTTPS di Nginx atau Cloudflare (karena di `NODE_ENV=production`, cookie login admin memakai `secure: true` yang hanya terkirim lewat HTTPS).
- **Nginx reverse proxy**: Teruskan `/api/` dan `/uploaded-photos/` ke `http://127.0.0.1:3001`, dan sajikan folder `dist/` sebagai static site dengan fallback `try_files $uri /index.html;` (untuk SPA React Router). Jangan lupa set `client_max_body_size 12M;` di Nginx agar upload foto 10 MB tidak ditolak `413 Request Entity Too Large`.
- **`trust proxy` di `server/server.js`**:
  - Jika hanya ada **1 reverse proxy** (mis. Nginx -> Node.js): tambahkan `app.set("trust proxy", 1);` di `server/server.js` sebelum `rateLimit`.
  - Jika ada **Cloudflare -> Nginx -> Node.js** (2 proxy): gunakan `app.set("trust proxy", 2);`.
  - Jika tidak pakai proxy sama sekali: biarkan tidak disetel.

---

## 5. Cara Mengembalikan Jika Deploy Gagal (Rollback)
1. **Cadangkan sebelum deploy**: simpan salinan `dist/` lama, `server/`, dan dump SQL (`backup_tour.sql`) sebelum menimpa file produksi.
2. **Rollback aplikasi**:
   - Hentikan proses Node.js (`pm2 stop <nama-app>`), kembalikan folder `dist/` dan `server/` sebelumnya (atau `git checkout <commit-sebelumnya>`), lalu jalankan ulang (`pm2 restart <nama-app>`).
3. **Rollback database** (jika ada perubahan data):
   - Impor ulang file `backup_tour.sql` yang dibuat sebelum deploy.
