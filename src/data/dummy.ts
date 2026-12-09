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
    id: "gapuraftdepan",
    name: "Gapura Fakultas Teknik",
    description: "Gapura utama sebagai pintu masuk ikonik ke area Fakultas Teknik UNNES.",
    src: "/tour/gapuraftdepan.jpg",
    thumb: "/tour/thumbs/gapuraftdepan.jpg",
    alt: "Gapura utama Fakultas Teknik UNNES dengan tulisan besar dan arsitektur modern",
    heroImage: "/tour/gapuraftdepan.jpg",
    marker: { left: "50%", top: "50%" },
    minimapPos: { left: "50%", top: "50%" },
  },
  {
    id: "gddekanat",
    name: "Gedung Dekanat",
    description: "Pusat administrasi dan kantor pimpinan Fakultas Teknik.",
    src: "/tour/gddekanat.jpg",
    thumb: "/tour/thumbs/gddekanat.jpg",
    alt: "Fasad Gedung Dekanat dengan arsitektur modern dan halaman hijau",
    heroImage: "/tour/gddekanat.jpg",
    marker: { left: "60%", top: "40%" },
    minimapPos: { left: "60%", top: "40%" },
  },
  {
    id: "gde1",
    name: "Gedung E1",
    description: "Gedung perkuliahan untuk program studi teknik sipil dan lingkungan.",
    src: "/tour/gde1.jpg",
    thumb: "/tour/thumbs/gde1.jpg",
    alt: "Gedung E1 dengan fasad modern dan jalan setapak yang rapi",
    heroImage: "/tour/gde1.jpg",
    marker: { left: "55%", top: "35%" },
    minimapPos: { left: "55%", top: "35%" },
  },
  {
    id: "areaparkirdepane8",
    name: "Area Parkir",
    description: "Area parkir luas untuk kendaraan mahasiswa dan staf.",
    src: "/tour/areaparkirdepane8.jpg",
    thumb: "/tour/thumbs/areaparkirdepane8.jpg",
    alt: "Area parkir dengan rapi dan diarsir oleh pepohonan",
    heroImage: "/tour/areaparkirdepane8.jpg",
    marker: { left: "45%", top: "60%" },
    minimapPos: { left: "45%", top: "60%" },
  },
]

export const heroMedia = {
  backgroundFallback: "/tour/gapuraftdepan.jpg",
  backgroundAlt: "Gapura utama Fakultas Teknik UNNES sebagai pintu masuk kampus",
  minimapSrc: "/images/minimap-aerial.jpg",
  minimapFallback: "/tour/gapuraftdepan.jpg",
  minimapAlt: "Tampilan udara kawasan kampus dari atas",
}
