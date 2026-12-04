import type { MorphItem } from "@/components/ui/morph-gallery"

export type CampusArea = MorphItem & {
  id: string
  name: string
  description: string
  heroImage: string
  marker: { left: string; top: string }
  minimapPos: { left: string; top: string }
}

export const areas: CampusArea[] = [
  {
    id: "gedung-utama",
    name: "Gedung Utama",
    description: "Pusat administrasi, rektorat, dan layanan akademik terpadu.",
    src: "/images/gedung-utama.jpg",
    thumb: "/images/gedung-utama.jpg",
    alt: "Fasad modern Gedung Utama kampus dengan arsitektur kaca dan halaman hijau",
    heroImage: "/images/hero-gedung-utama.jpg",
    marker: { left: "52%", top: "36%" },
    minimapPos: { left: "55%", top: "40%" },
  },
  {
    id: "ruang-kelas",
    name: "Ruang Kelas",
    description: "Ruang kuliah multimedia berkapasitas nyaman dengan pencahayaan alami.",
    src: "/images/ruang-kelas.jpg",
    thumb: "/images/ruang-kelas.jpg",
    alt: "Interior ruang kelas modern dengan deretan meja belajar dan layar presentasi",
    heroImage: "/images/hero-ruang-kelas.jpg",
    marker: { left: "69%", top: "28%" },
    minimapPos: { left: "70%", top: "30%" },
  },
  {
    id: "lobby",
    name: "Lobby",
    description: "Atrium terbuka yang luas sebagai area temu dan informasi pengunjung.",
    src: "/images/lobby.jpg",
    thumb: "/images/lobby.jpg",
    alt: "Area lobby atrium gedung kampus yang terang dan lapang",
    heroImage: "/images/hero-lobby.jpg",
    marker: { left: "58%", top: "54%" },
    minimapPos: { left: "60%", top: "55%" },
  },
  {
    id: "perpustakaan",
    name: "Perpustakaan",
    description: "Koleksi literatur lengkap, ruang baca tenang, dan pojok kolaborasi.",
    src: "/images/perpustakaan.jpg",
    thumb: "/images/perpustakaan.jpg",
    alt: "Interior perpustakaan pusat dengan rak buku bertingkat dan meja baca",
    heroImage: "/images/hero-perpustakaan.jpg",
    marker: { left: "81%", top: "45%" },
    minimapPos: { left: "80%", top: "45%" },
  },
]

export const heroMedia = {
  backgroundFallback: "https://picsum.photos/seed/kampus-hero/1600/900",
  backgroundAlt: "Panorama gedung kampus modern dikelilingi pepohonan hijau di bawah langit cerah",
  minimapSrc: "/images/minimap-aerial.jpg",
  minimapFallback: "https://picsum.photos/seed/kampus-aerial/800/600",
  minimapAlt: "Tampilan udara kawasan kampus dari atas",
}
