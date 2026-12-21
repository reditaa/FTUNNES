# Virtual Tour FT UNNES

Aplikasi tur virtual 3D untuk Fakultas Teknik Universitas Negeri Semarang.

## Menjalankan Lokal

### Prasyarat

- Node.js (v18 atau lebih baru)
- MySQL (v8 atau lebih baru)

### Setup Database

1. Buat database MySQL bernama `ft-unnes`.
2. Buat folder `server` dan copy file `.env.example` ke `.env`:
   ```bash
   cd server
   cp .env.example .env
   ```
3. Isi `server/.env` dengan kredensial database Anda:
   ```env
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=kata_sandi_anda
   DB_NAME=ft-unnes
   JWT_SECRET=teks_acak_panjang_minimal_32_karakter
   CORS_ORIGIN=http://localhost:5173
   ```
4. Install dependencies server:
   ```bash
   cd server
   npm install
   ```
5. Tes koneksi database:
   ```bash
   npm run db:tes
   ```
6. Migrasi database (buat tabel):
   ```bash
   npm run db:migrate
   ```
7. Buat admin:
   ```bash
   npm run db:buat-admin
   ```
8. Isi data contoh:
   ```bash
   npm run db:isi-contoh
   ```

### Setup Frontend

1. Install dependencies frontend:
   ```bash
   cd ..
   npm install
   ```

### Menjalankan

Jalankan frontend dan server bersamaan:
```bash
npm run dev:all
```

Atau jalankan secara terpisah:
```bash
# Terminal 1: Frontend
npm run dev

# Terminal 2: Server
cd server
npm start
```

Aplikasi akan tersedia di `http://localhost:5173`. Halaman admin tersedia di `/admin/login` dan dashboard di `/admin`.

## Pengembangan

```bash
npm run dev
npm run build
npm run lint
```

## Database

Skrip database tersedia di folder `server/`:

- `npm run db:migrate` - Buat tabel bila belum ada
- `npm run db:buat-admin` - Buat admin baru
- `npm run db:tes` - Tes koneksi database
- `npm run db:isi-contoh` - Isi data contoh
- `npm run db:cadangan` - Ekspor database ke `cadangan/<tanggal>.sql`

## API Endpoint

### Admin (memerlukan login)
- `POST /api/admin/login` - Login admin
- `POST /api/admin/logout` - Logout admin
- `GET /api/admin/saya` - Cek sesi admin
- `PUT /api/admin/scene-info/:id` - Update deskripsi scene
- `GET /api/admin/statistik` - Statistik kunjungan

### Publik
- `GET /api/scene-info` - Ambil semua info scene
- `GET /api/scene-info/:id` - Ambil info scene tertentu
- `POST /api/kunjungan` - Catat kunjungan

## Skrip Lainnya

- `npm run import-photos` - Import foto dari folder `foto-asli`
- `npm run generate:landing-hero` - Generate gambar hero untuk landing page

## Persiapan Deploy

Sebelum deploy ke produksi, pastikan:

- [ ] User database khusus (bukan root) dengan hak terbatas
- [ ] Kata sandi database kuat
- [ ] JWT_SECRET baru (minimal 32 karakter acak)
- [ ] MySQL yang bisa dijangkau internet (atau hosting backend)
- [ ] Hosting backend (Node.js) yang terpisah dari frontend
- [ ] CORS_ORIGIN diganti ke domain asli frontend
- [ ] HTTPS aktif (NODE_ENV=production di server)
- [ ] Kata sandi admin diganti lewat `npm run db:buat-admin`
- [ ] Firewall mengizinkan akses ke port database
- [ ] Backup rutin database diaktifkan

### Catatan Penyimpanan File

Penyimpanan foto ke folder lokal (`public/tour/`) hanya cocok untuk tahap pengembangan lokal atau server sendiri. Untuk deploy ke platform seperti Vercel atau Netlify:

- **Vercel/Netlify (static hosting)**: Foto statis harus di-build ulang atau menggunakan penyimpanan objek (Cloudinary, AWS S3, Cloudflare R2, dll)
- **Server-side hosting (Railway, Render, VPS)**: Folder lokal bisa digunakan dengan persistence (disk persisten)
- **Rekomendasi produksi**: Gunakan object storage service untuk menyimpan foto dan simpan URL di database

## Keamanan

Sistem login menggunakan JWT token di cookie httpOnly. Ini memberikan perlindungan sisi server yang lebih baik daripada hanya client-side.

Bila dashboard admin memiliki fitur yang menyimpan data (seperti CRUD ke database), pastikan:
- Semua query menggunakan parameter (?), bukan penyambungan string SQL
- Validasi input sebelum diproses
- Rate limiting aktif untuk endpoint sensitif
- HTTPS aktif di produksi
