# Panduan Setup Project 3D Tour FTUNNES

Panduan ini menjelaskan cara setup project dari komputer Windows kosong sampai website berjalan di komputer lain.

---

## 1. Ekspor Database dan Salin Folder dari Komputer Asli

Di komputer yang sudah berjalan:

### 1.1. Ekspor Database MySQL

**Opsi A: Menggunakan script cadangan (disarankan)**
```bash
cd server
npm run db:cadangan
```
File cadangan akan tersimpan di `server/cadangan/cadangan-YYYY-MM-DD.sql`

**Opsi B: Menggunakan Laragon/phpMyAdmin**
1. Buka Laragon > Start All
2. Buka browser ke http://localhost/phpmyadmin
3. Pilih database yang digunakan project
4. Klik tab "Export"
5. Pilih format "SQL"
6. Klik "Go" untuk download file .sql

### 1.2. Salin Folder Upload

Salin folder berikut dari komputer asli:
- `public/uploaded-photos` (foto yang diupload admin)
- `public/tour` (file tour 3D)
- `public/jalan` (file jalan 3D)

Simpan ketiga folder ini di tempat aman (misalnya flashdisk atau cloud).

---

## 2. Pasang Software di Komputer Baru

### 2.1. Pasang Git
1. Download dari https://git-scm.com/download/win
2. Install dengan opsi default
3. Setelah install, buka terminal baru

### 2.2. Pasang Node.js
1. Download dari https://nodejs.org/ (versi LTS)
2. Install dengan opsi default
3. Verifikasi install:
```bash
node --version
npm --version
```

### 2.3. Pasang Laragon (MySQL)
1. Download dari https://laragon.org/download/
2. Install Laragon Full (sudah termasuk MySQL)
3. Setelah install, buka Laragon
4. Klik "Start All" untuk menjalankan Apache dan MySQL
5. Pastikan MySQL berjalan (icon hijau)

### 2.4. Buat Database di Laragon
1. Buka browser ke http://localhost/phpmyadmin
2. Klik tab "Databases"
3. Masukkan nama database (misalnya: `ftunnes_db`)
4. Klik "Create"
5. Catat nama database untuk langkah 5

**Catat juga:**
- Username MySQL default: `root`
- Password MySQL default: (kosong/tidak ada password)
- Port MySQL: `3306`

---

## 3. Clone Repository

```bash
cd D:\Documents
git clone https://github.com/reditaa/FTUNNES.git
cd FTUNNES
```

---

## 4. Install Dependencies

### 4.1. Install Frontend (Folder Utama)
```bash
npm install
```

### 4.2. Install Server (Folder Server)
```bash
cd server
npm install
cd ..
```

---

## 5. Impor Database, Salin Foto, dan Buat .env

### 5.1. Impor Database

**Opsi A: Menggunakan command line**
```bash
mysql -u root -p ftunnes_db < cadangan-YYYY-MM-DD.sql
```
Masukkan password MySQL jika diminta (biasanya kosong, tekan Enter).

**Opsi B: Menggunakan phpMyAdmin**
1. Buka http://localhost/phpmyadmin
2. Pilih database `ftunnes_db`
3. Klik tab "Import"
4. Pilih file .sql cadangan
5. Klik "Go"

### 5.2. Salin Folder Upload

Salin folder yang sudah disimpan di langkah 1 ke dalam project:
- Salin `uploaded-photos` ke `public/uploaded-photos`
- Salin `tour` ke `public/tour`
- Salin `jalan` ke `public/jalan`

Pastikan struktur folder seperti ini:
```
FTUNNES/
├── public/
│   ├── uploaded-photos/
│   ├── tour/
│   └── jalan/
└── server/
```

### 5.3. Buat File server/.env

Buat file baru `server/.env` dan isi dengan:

```env
# Database MySQL
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=ftunnes_db

# JWT Secret (minimal 32 karakter, buat sendiri)
JWT_SECRET=contoh-secret-key-minimal-32-karakter

# CORS Origin (URL frontend)
CORS_ORIGIN=http://localhost:5173
```

**PENTING:**
- `DB_NAME` sesuaikan dengan nama database yang dibuat di langkah 2.4
- `DB_PASSWORD` isi jika MySQL punya password, kosongkan jika tidak ada
- `JWT_SECRET` buat string acak minimal 32 karakter (jangan gunakan contoh di atas)

### 5.4. Jalankan Migrasi Database (Opsional)

Jika database yang diimpor sudah lengkap, langkah ini bisa dilewati.
Jika perlu migrasi ulang:

```bash
cd server
npm run db:migrate
cd ..
```

### 5.5. Buat User Admin (Jika Belum Ada)

Jika database diimpor sudah ada admin, langkah ini bisa dilewati.
Jika perlu buat admin baru:

```bash
cd server
npm run db:buat-admin
```

Ikuti prompt untuk masukkan username dan password admin.

---

## 6. Jalankan Website dan Login Admin

### 6.1. Jalankan Frontend dan Server

**Opsi A: Jalankan Keduanya Sekaligus (Disarankan)**
```bash
npm run dev:all
```

**Opsi B: Jalankan Terpisah (2 Terminal)**
Terminal 1 (Frontend):
```bash
npm run dev
```

Terminal 2 (Server):
```bash
cd server
npm start
```

Frontend akan berjalan di http://localhost:5173
Server akan berjalan di http://localhost:3001

### 6.2. Login Admin

1. Buka browser ke http://localhost:5173
2. Klik menu "Login" atau akses halaman admin
3. Masukkan username dan password admin (yang dibuat di langkah 5.5)
4. Jika berhasil, akan diarahkan ke dashboard admin

---

## 7. Daftar Uji Coba

Setelah login admin, lakukan uji coba berikut:

### 7.1. Ubah Data Lokasi
1. Buka menu "Kelola Lokasi" atau "Scene Info"
2. Pilih lokasi yang ingin diubah
3. Edit nama, deskripsi, atau fungsi utama
4. Simpan perubahan
5. Cek di halaman publik apakah perubahan muncul

### 7.2. Upload Foto
1. Buka menu "Upload Foto"
2. Pilih file foto (JPG/PNG)
3. Klik upload
4. Verifikasi foto muncul di `public/uploaded-photos`
5. Cek apakah foto bisa diakses via URL

### 7.3. Kelola FAQ
1. Buka menu "Kelola FAQ"
2. Tambah FAQ baru
3. Edit FAQ yang sudah ada
4. Hapus FAQ
5. Cek di halaman publik apakah FAQ tampil benar

### 7.4. Logout
1. Klik tombol "Logout"
2. Verifikasi sudah tidak bisa akses halaman admin
3. Coba akses halaman admin lagi, harus redirect ke login

---

## 8. Masalah Umum dan Solusi

### 8.1. Server Gagal Start

**Masalah:** `Error: connect ECONNREFUSED 127.0.0.1:3306`

**Solusi:**
- Pastikan Laragon sudah dijalankan
- Pastikan MySQL status "Running" (icon hijau)
- Cek port MySQL di Laragon > Menu > MySQL > port (default 3306)

### 8.2. Database Connection Error

**Masalah:** `Access denied for user 'root'@'localhost'`

**Solusi:**
- Cek `server/.env` apakah `DB_USER` dan `DB_PASSWORD` benar
- Jika MySQL punya password, isi `DB_PASSWORD` di .env
- Reset password MySQL lewat Laragon jika lupa

### 8.3. CORS Error di Browser

**Masalah:** `Access-Control-Allow-Origin` error di console browser

**Solusi:**
- Pastikan `CORS_ORIGIN` di `server/.env` adalah `http://localhost:5173`
- Restart server setelah mengubah .env

### 8.4. Foto Upload Tidak Muncul

**Masalah:** Foto sudah diupload tapi tidak tampil

**Solusi:**
- Pastikan folder `public/uploaded-photos` ada dan punya permission write
- Cek path di `server/server.js` line 24: `../public/uploaded-photos`
- Pastikan URL foto benar: `http://localhost:3001/uploaded-photos/nama-foto.jpg`

### 8.5. JWT Secret Error

**Masalah:** Error terkait JWT atau token invalid

**Solusi:**
- Pastikan `JWT_SECRET` di `server/.env` minimal 32 karakter
- Restart server setelah mengubah JWT_SECRET
- Logout dan login ulang untuk dapat token baru

### 8.6. npm Install Gagal

**Masalah:** Error saat `npm install`

**Solusi:**
- Hapus `node_modules` dan `package-lock.json`
- Jalankan `npm cache clean --force`
- Jalankan `npm install` lagi

### 8.7. Port Sudah Dipakai

**Masalah:** `Error: listen EADDRINUSE: address already in use`

**Solusi:**
- Cari proses yang pakai port:
  ```bash
  netstat -ano | findstr :3001
  netstat -ano | findstr :5173
  ```
- Kill proses dengan PID yang muncul:
  ```bash
  taskkill /PID <PID> /F
  ```
- Atau ubah port di `server/server.js` (line 13) atau `vite.config.ts` (line 17)

### 8.8. Folder Upload Kosong

**Masalah:** Foto tidak muncul karena folder upload kosong

**Solusi:**
- Pastikan sudah menyalin folder `public/uploaded-photos` dari komputer asli
- Jika tidak punya cadangan, upload ulang foto lewat admin panel

---

## Catatan Penting

### Bagian yang Belum Diuji
- **Deploy ke hosting/production** - panduan ini hanya untuk development lokal
- **Pengaturan SSL/HTTPS** - hanya menggunakan HTTP di localhost
- **Setup database dengan password MySQL yang kompleks** - diasumsikan password kosong atau sederhana
- **Restore database cadangan dengan script `cadangan.js`** - diasumsikan impor manual via phpMyAdmin sudah cukup

### Keamanan
- Jangan gunakan password kosong untuk MySQL di production
- Ganti `JWT_SECRET` dengan string acak yang kuat
- Jangan commit file `server/.env` ke Git
- Jangan gunakan username/password admin default di production

### Struktur Project
```
FTUNNES/
├── public/
│   ├── uploaded-photos/     # Foto upload admin
│   ├── tour/                # File tour 3D
│   └── jalan/               # File jalan 3D
├── server/
│   ├── .env                 # Konfigurasi (BUAT MANUAL)
│   ├── server.js            # Backend server
│   ├── db/                  # Database scripts
│   │   ├── schema.sql
│   │   ├── migrate.js
│   │   ├── buat-admin.js
│   │   └── cadangan.js
│   └── routes/              # API routes
├── src/                     # Frontend React
├── package.json             # Dependencies frontend
├── vite.config.ts           # Config Vite
└── PANDUAN-SETELAH-PULL.md  # File ini
```

---

## Ringkasan Perintah Utama

```bash
# Clone repository
git clone https://github.com/reditaa/FTUNNES.git
cd FTUNNES

# Install dependencies
npm install
cd server && npm install && cd ..

# Setup database (jika perlu)
cd server
npm run db:migrate
npm run db:buat-admin
cd ..

# Jalankan aplikasi
npm run dev:all
```

Website akan tersedia di:
- Frontend: http://localhost:5173
- Server API: http://localhost:3001
- phpMyAdmin: http://localhost/phpmyadmin
