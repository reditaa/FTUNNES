# Virtual Tour FT UNNES

Aplikasi tur virtual 3D untuk Fakultas Teknik Universitas Negeri Semarang.

## Pengembangan

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Admin Login

Halaman admin tersedia di `/admin/login` dan dashboard di `/admin`. Halaman ini tidak memiliki tautan publik dan hanya dapat diakses dengan mengetik URL langsung.

### Setup

1. Buat file `.env` di root proyek (file ini sudah ada di `.gitignore`).
2. Jalankan skrip untuk membuat hash kata sandi:

```bash
npm run buat-hash
```

3. Masukkan kata sandi yang diinginkan, lalu salin hash yang dihasilkan.
4. Isi file `.env` dengan:

```env
VITE_ADMIN_USER=nama_pengguna_anda
VITE_ADMIN_PASS_HASH=hash_sha256_dari_langkah_2
```

5. Restart server dev.

### Keamanan

Sistem login ini hanya menyembunyikan tampilan dari pengguna umum (client-side protection). Ini **bukan** keamanan sisi server yang sebenarnya. Kata sandi dan hash disimpan di `.env` lokal dan tidak pernah dikirim ke server.

Bila dashboard admin nanti memiliki fitur yang menyimpan data (seperti CRUD ke database), disarankan untuk mengimplementasikan sistem autentikasi sisi server dengan token JWT atau session server-side.

### Fitur Dashboard

- Statistik: jumlah scene, panah rute, panah pending, scene tanpa panah keluar, scene tanpa deskripsi
- Tabel scene dengan pencarian dan filter status
- Hasil pemeriksaan validasi scene
- Teks peta (hanya baca)
- Tautan untuk membuka scene di Tur Jalan dan Jelajah

## Skrip Lainnya

- `npm run import-photos` - Import foto dari folder `foto-asli`
- `npm run generate:landing-hero` - Generate gambar hero untuk landing page
