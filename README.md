# Virtual Tour UNNES — Tur Foto 360°

Halaman tur virtual interaktif untuk menjelajahi kawasan Fakultas Teknik UNNES dengan foto bergaya Street View.

## Cara Menjalankan

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
```

## Import Foto Baru

⚠️ **PENTING**: Untuk alasan privasi, skrip import HANYA memproses foto dari folder `foto-blur/` yang sudah diburamkan (plat nomor dan wajah).

1. Blur plat nomor kendaraan dan wajah pada foto asli menggunakan editor foto (GIMP, Photoshop, dll)
2. Simpan foto yang sudah diburamkan di folder `foto-blur/` (format: JPG, JPEG, PNG, atau WebP)
3. Jalankan skrip import:
   ```bash
   npm run import-photos
   ```
4. Skrip akan:
   - Mengubah ukuran foto ke maksimal 2560px lebar
   - Membuat thumbnail 400px
   - Menghapus semua metadata EXIF/GPS
   - Menghasilkan ID dan nama tampilan otomatis
   - Membuat sambungan hotspot otomatis
5. Foto yang sudah ada di `src/data/scenes.overrides.ts` tidak akan tertimpa

**Catatan**: Folder `foto-asli/` berisi foto asli yang belum diburamkan dan TIDAK diproses oleh skrip. Folder ini hanya untuk backup lokal Anda.

## Struktur Folder

```text
foto-asli/                           # Foto asli (disimpan di .gitignore)
public/
  tour/                             # Foto yang sudah diproses untuk tur
    thumbs/                         # Thumbnail untuk galeri
  images/                           # Gambar untuk landing page
src/
  components/
    ui/morph-gallery.tsx            # Galeri shader WebGL dengan transisi morph noise
    landing/Navbar.tsx              # Navbar fixed navy dengan branding & CTA Mulai Tur
    landing/Hero.tsx                # Hero layar penuh, marker pin, kontrol zoom, CTA
    landing/FloatingAreaGallery.tsx # Pembungkus MorphGallery mengambang + caption aktif
    landing/MiniMap.tsx             # Kartu minimap udara di pojok kanan bawah
    tour/
      PhotoViewer.tsx               # Viewer untuk foto biasa (Street View style)
      PhotoHotspot.tsx              # Panah chevron untuk navigasi
      EditorMode.tsx               # Mode editor untuk penempatan hotspot (dev only)
      PanoramaViewer.tsx           # Viewer untuk panorama 360° (legacy)
      Hotspot3D.tsx                # Hotspot 3D untuk panorama (legacy)
  data/
    scenes.generated.json           # Data scene yang di-generate otomatis (auto-overwrite)
    scenes.overrides.ts            # Override manual (tidak tertimpa skrip)
    scenes.ts                       # Data scene final (merge generated + overrides)
    dummy.ts                        # Data landing page
  pages/
    Landing.tsx                     # Halaman utama (/)
    Tour.tsx                        # Halaman tur (/tour)
  lib/utils.ts                      # Helper cn (clsx + tailwind-merge)
  App.tsx, main.tsx, index.css
scripts/
  import-photos.mjs                 # Skrip untuk import dan proses foto
```

## Mode Editor (Development Only)

Mode editor memungkinkan penempatan hotspot panah secara visual pada foto.

### Cara Menggunakan Mode Editor

1. Buka halaman `/tour` di mode development
2. Tekan `Ctrl+E` atau tambahkan `?edit=1` ke URL untuk mengaktifkan mode editor
3. Klik pada foto untuk menempatkan penanda hotspot
4. Koordinat X dan Y (dalam persen) akan ditampilkan
5. Klik "Salin Snippet" untuk menyalin kode hotspot
6. Tempel snippet ke `src/data/scenes.overrides.ts`
7. Refresh halaman untuk melihat hotspot baru

Contoh snippet yang disalin:
```typescript
{ to: "", label: "", x: 52.3, y: 71.8, rotate: 0 },
```

Isi `to` dengan ID scene tujuan dan `label` dengan nama tujuan.

## Peringatan Privasi

**PENTING**: Foto-foto di dalam tur ini mungkin memperlihatkan:
- Plat nomor kendaraan
- Wajah orang

Sebelum merilis ke publik, pastikan untuk:
1. Meng blur plat nomor kendaraan pada foto asli
2. Meng blur wajah orang pada foto asli
3. Tidak mengunggah foto ke layanan pihak ketiga untuk diproses

Untuk blur lokal, Anda dapat menggunakan alat seperti:
- GIMP (gratis, open source)
- Photoshop
- Aplikasi editing foto lainnya

## Struktur Data Scene

Scene menggunakan discriminated union TypeScript:

```typescript
// Photo scene (foto biasa)
interface PhotoScene {
  type: "photo"
  id: string
  name: string
  group: string
  description: string
  image: string
  thumb: string
  width: number
  height: number
  hotspots: PhotoHotspot[]
}

// Photo hotspot
interface PhotoHotspot {
  to: string           // ID scene tujuan
  label: string        // Label tampilan
  x: number           // Posisi X (persen 0-100)
  y: number           // Posisi Y (persen 0-100)
  rotate?: number     // Arah panah (derajat, 0 = atas)
  auto?: boolean      // true jika auto-generated
}
```

## Sumber Gambar

Foto-foto kampus Fakultas Teknik UNNES diambil dari:
- Gapura FT Depan
- Gedung Dekanat
- Gedung E1-E12
- Gedung Magister
- Gedung PKM
- Masjid
- Area parkir dan jalur akses

## Lisensi

Proyek ini dibuat untuk keperluan internal Fakultas Teknik UNNES.
