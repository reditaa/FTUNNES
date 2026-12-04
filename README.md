# Virtual Tour 3D Maps — Landing Page

Halaman landing frontend untuk produk **Virtual Tour 3D Maps**, website peta 3D interaktif untuk menjelajahi kawasan kampus langsung dari browser.

## Cara Menjalankan

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
```

## Struktur Folder

```text
public/
  images/                           # Foto dummy kampus lokal (bebas CORS untuk WebGL)
src/
  components/
    ui/morph-gallery.tsx            # Galeri shader WebGL dengan transisi morph noise
    landing/Navbar.tsx              # Navbar fixed navy dengan branding & CTA Mulai Tur
    landing/Hero.tsx                # Hero layar penuh, marker pin, kontrol zoom, CTA
    landing/FloatingAreaGallery.tsx # Pembungkus MorphGallery mengambang + caption aktif
    landing/MapToolbar.tsx          # Toolbar kontrol zoom, reset, dan fullscreen
    landing/MiniMap.tsx             # Kartu minimap udara di pojok kanan bawah
  data/dummy.ts                     # Seluruh data dummy landing page
  pages/Landing.tsx                 # Halaman utama (/)
  pages/TourPlaceholder.tsx         # Halaman placeholder (/tour)
  lib/utils.ts                      # Helper cn (clsx + tailwind-merge)
  App.tsx, main.tsx, index.css
```

## Daftar Data Dummy (`src/data/dummy.ts`)

Data berikut saat ini bersifat statis untuk kebutuhan Sprint awal dan akan diganti dengan integrasi API pada sprint berikutnya:

- `areas`: daftar 4 area unggulan (`Gedung Utama`, `Ruang Kelas`, `Lobby`, `Perpustakaan`) beserta `src`, `thumb`, `alt`, dan deskripsi singkat.
- `markers`: koordinat persentase dan informasi 4 penanda lokasi pada hero kampus (`left`, `top`, `name`, `subtitle`, `areaIndex`).
- `heroMedia`: URL gambar latar hero dan gambar udara minimap beserta URL fallback.

## Sumber Gambar Panorama 360°

Semua gambar panorama di `public/panoramas/` adalah equirectangular 360° asli dengan rasio 2:1 (8192x4096), diambil dari **Poly Haven** di bawah lisensi **CC0 (Public Domain)**:

| Scene | File | Sumber Poly Haven | Lisensi |
|-------|------|-------------------|---------|
| Lobby | `lobby.jpg` | [Newman Lobby](https://polyhaven.com/a/newman_lobby) oleh Savva Zakharov | CC0 |
| Ruang Kelas | `ruang-kelas.jpg` | [School Hall](https://polyhaven.com/a/school_hall) oleh Dimitrios Savva & Jarod Guest | CC0 |
| Perpustakaan | `perpustakaan.jpg` | [Reading Room](https://polyhaven.com/a/reading_room) oleh Greg Zaal | CC0 |
| Gedung Utama | `gedung-utama.jpg` | [Blender Institute](https://polyhaven.com/a/blender_institute) oleh Greg Zaal | CC0 |

**Lisensi CC0**: Aset ini bebas digunakan untuk tujuan komersial dan non-komersial, tanpa atribusi wajib. Untuk informasi lebih lanjut, kunjungi [Poly Haven License](https://polyhaven.com/license).

Thumbnail di `public/images/` dibuat dari panorama yang sama dengan ukuran 400x200.
