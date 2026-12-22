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
# PENTING: Server produksi harus menggunakan JWT_SECRET yang berbeda dari environment lokal.
# Jangan pernah menyalin JWT_SECRET dari lokal ke produksi, dan jangan commit file .env.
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
   - **Lokasi yang dipakai server**: Backend (`server/server.js` dan `server/routes/auth.js`) membaca dan menulis foto unggahan admin ke `../public/uploaded-photos/` (relatif dari folder `server/`, yaitu `public/uploaded-photos/` di root proyek) dan menyajikannya di URL `/uploaded-photos`.
   - **Penting saat deploy ulang agar foto admin tidak hilang/tertimpa**:
     1. Di Nginx, arahkan rute `/uploaded-photos/` ke backend Node.js (`proxy_pass http://127.0.0.1:3001`) **atau** langsung ke folder permanen `public/uploaded-photos/` — **bukan** ke `dist/uploaded-photos/`.
     2. Saat mengirim hasil `npm run build` (`dist/`) ke server produksi, **hapus/kecualikan `dist/uploaded-photos/`** sebelum menyalin `dist/` agar foto unggahan admin di server tidak pernah tertimpa.
     3. Jangan pernah menimpa atau menghapus folder `public/uploaded-photos/` di server produksi ketika memperbarui kode (`git pull` / `rsync --exclude 'public/uploaded-photos'`).
   - **Mencegah foto terhapus saat `git pull`**:
     - Folder `public/uploaded-photos/` sudah ditambahkan ke `.gitignore` sehingga tidak akan dilacak oleh Git. Namun, jika folder ini pernah di-commit sebelumnya, lakukan:
       ```bash
       git rm -r --cached public/uploaded-photos
       git commit -m "Remove uploaded-photos from git tracking"
       ```
     - Di server produksi, sebelum melakukan `git pull`, pastikan backup folder:
       ```bash
       cp -r public/uploaded-photos public/uploaded-photos.backup
       git pull
       # Setelah git pull selesai, pastikan folder masih ada:
       ls public/uploaded-photos
       ```
     - Jika `git pull` menghapus folder, restore dari backup:
       ```bash
       cp -r public/uploaded-photos.backup/* public/uploaded-photos/
       ```
   - Pada deploy pertama kali, salin isi `public/uploaded-photos/` (termasuk subfolder `thumbs/`) dari lokal ke `public/uploaded-photos/` di server produksi dan pastikan user proses Node.js punya izin baca & tulis (`chmod 755` / `chown`).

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
