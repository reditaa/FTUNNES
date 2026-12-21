import type { PhotoHotspot, PhotoScene } from "@/data/scenes"
import generatedScenesRaw from "@/data/scenes.generated.json"

export interface JalanMarker {
  to?: string
  label: string
  x: number // persentase 0-100
  y: number // persentase 0-100
  kind?: "building" | "info" | "motor"
}

export interface JalanScene extends PhotoScene {
  markers: JalanMarker[]
}

interface RawGeneratedScene {
  type: string
  id: string
  name: string
  group: string
  description: string
  image: string
  thumb: string
  width: number
  height: number
}

const rawScenes = generatedScenesRaw as RawGeneratedScene[]

function getBaseScene(id: string): RawGeneratedScene {
  const found = rawScenes.find((s) => s.id === id && s.type === "photo")
  if (!found) {
    throw new Error(`Jalan route error: scene id "${id}" not found in scenes.generated.json`)
  }
  return found
}

function createJalanScene(
  id: string,
  config: {
    name?: string
    hotspots: PhotoHotspot[]
    markers: JalanMarker[]
  }
): JalanScene {
  const base = getBaseScene(id)
  return {
    type: "photo",
    id: base.id,
    name: config.name ?? base.name,
    group: base.group,
    description: base.description,
    image: base.image,
    thumb: base.thumb,
    width: base.width,
    height: base.height,
    hotspots: config.hotspots,
    markers: config.markers,
  }
}

export const START_JALAN_SCENE_ID = "gapuraftdepan"

/**
 * Rute Tur Jalan Kaki khusus halaman /jalan.
 * Terpisah dari data /tour agar mudah ditambah bertahap tanpa memengaruhi /tour.
 */
export const jalanScenes: JalanScene[] = [
  // A. Gapura_FT_Depan (titik awal)
  createJalanScene("gapuraftdepan", {
    name: "Gapura Fakultas Teknik",
    hotspots: [
      {
        to: "arahgdmagister-e11",
        label: "Arah Gedung Magister & E11",
        x: 15,
        y: 73,
        rotate: 285,
      },
      {
        to: "arahmasukmobil-keluarmotor",
        label: "Arah Masuk Mobil / Keluar Motor",
        x: 82,
        y: 72,
        rotate: 70,
      },
      {
        to: "masjid-arahdekanat",
        label: "Masjid & Arah Dekanat",
        x: 55,
        y: 80,
        rotate: 10,
      },
    ],
    markers: [
      { to: "gdmagister", label: "Gedung Magister", x: 13, y: 58 },
      { to: "gde11", label: "Gedung E11", x: 13, y: 64 },
      { to: "gde1", label: "Gedung E1", x: 80, y: 58 },
      { to: "masjid-arahdekanat", label: "Masjid", x: 58, y: 62 },
      { to: "gddekanat", label: "Dekanat", x: 58, y: 68 },
    ],
  }),

  // B. Arah_Gd_Magister___E11
  createJalanScene("arahgdmagister-e11", {
    name: "Persimpangan Gedung Magister / E11",
    hotspots: [
      {
        to: "gde11",
        label: "Gedung E11",
        x: 24,
        y: 76,
        rotate: 0,
      },
      {
        to: "gdmagister",
        label: "Gedung Magister",
        x: 39,
        y: 69,
        rotate: 45,
      },
      {
        to: "gapuraftdepan",
        label: "Gapura Fakultas Teknik",
        x: 50,
        y: 82,
        rotate: 180,
      },
    ],
    markers: [
      { to: "gdmagister", label: "Gedung Magister", x: 45, y: 40 },
      { to: "gde11", label: "Gedung E11", x: 21, y: 54 },
    ],
  }),

  // C. Gd_Magister
  createJalanScene("gdmagister", {
    name: "Gedung Magister",
    hotspots: [
      {
        to: "arahgdmagister-e11",
        label: "Kembali ke Persimpangan",
        x: 18,
        y: 82,
        rotate: 220,
      },
    ],
    markers: [{ label: "Gedung Magister", x: 47, y: 32 }],
  }),

  // D. Gd_E11
  createJalanScene("gde11", {
    name: "Gedung E11",
    hotspots: [
      {
        to: "arahgdmagister-e11",
        label: "Kembali ke Persimpangan",
        x: 50,
        y: 82,
        rotate: 180,
      },
      {
        to: "gdparkir-arahmasukmotor",
        label: "Gedung Parkir (Arah Masuk Motor)",
        x: 82,
        y: 76,
        rotate: 110,
      },
    ],
    markers: [{ label: "Gedung E11", x: 51, y: 40 }],
  }),

  // E. Arah_Masuk_Mobil___Keluar_Motor (jalan portal)
  createJalanScene("arahmasukmobil-keluarmotor", {
    name: "Jalur Masuk Mobil / Keluar Motor",
    hotspots: [
      {
        to: "gde1",
        label: "Gedung E1",
        x: 42,
        y: 72,
        rotate: 340,
      },
      {
        to: "gapuraftdepan",
        label: "Kembali ke Gapura",
        x: 50,
        y: 82,
        rotate: 180,
      },
      {
        to: "masjid-arahdekanat",
        label: "Menuju Masjid & Arah Dekanat",
        x: 47,
        y: 52,
        rotate: 0,
      },
    ],
    markers: [
      { to: "gde1", label: "Gedung E1", x: 40, y: 50 },
      { to: "masjid-arahdekanat", label: "Menuju Dekanat", x: 47, y: 42 },
    ],
  }),

  // F. Gd_E1
  createJalanScene("gde1", {
    name: "Gedung E1",
    hotspots: [
      {
        to: "arahmasukmobil-keluarmotor",
        label: "Kembali ke Jalur Portal",
        x: 50,
        y: 82,
        rotate: 180,
      },
    ],
    markers: [{ label: "Gedung E1", x: 42, y: 42 }],
  }),

  // G. Masjid___Arah_Dekanat (di depan masjid)
  createJalanScene("masjid-arahdekanat", {
    name: "Masjid (Arah Dekanat)",
    hotspots: [
      {
        to: "arahgddekanat-e5",
        label: "Persimpangan Dekanat / E5",
        x: 75,
        y: 76,
        rotate: 75,
      },
      {
        to: "gapuraftdepan",
        label: "Kembali ke Gapura",
        x: 30,
        y: 82,
        rotate: 200,
      },
      {
        to: "arahmasukmobil-keluarmotor",
        label: "Kembali ke Jalur Masuk Mobil / Keluar Motor",
        x: 50,
        y: 82,
        rotate: 180,
      },
    ],
    markers: [
      { label: "Masjid", x: 33, y: 52 },
      { to: "gddekanat", label: "Dekanat Fakultas Teknik", x: 68, y: 38 },
    ],
  }),

  // H. Arah_Gd_Dekanat___E5 (persimpangan Dekanat / E5)
  createJalanScene("arahgddekanat-e5", {
    name: "Persimpangan Dekanat / E5",
    hotspots: [
      {
        to: "gddekanat",
        label: "Dekanat Fakultas Teknik",
        x: 30,
        y: 72,
        rotate: 300,
      },
      {
        to: "masjid-arahdekanat",
        label: "Kembali ke Masjid",
        x: 50,
        y: 82,
        rotate: 180,
      },
      {
        to: "tembusankeluarmotor",
        label: "Tembusan Keluar Motor",
        x: 80,
        y: 70,
        rotate: 40,
      },
      {
        to: "gdpenghubunge3-e12",
        label: "Gedung Penghubung E3 / E12",
        x: 8.6,
        y: 67,
        rotate: 285,
      },
    ],
    markers: [
      { to: "gddekanat", label: "Dekanat Fakultas Teknik", x: 10, y: 78 },
      { to: "gdpenghubunge3-e12", label: "Gedung Penghubung E3 / E12", x: 10, y: 57 },
      { to: "gde5", label: "Gedung E5", x: 24, y: 38 },
    ],
  }),

  // I. Gd_Dekanat
  createJalanScene("gddekanat", {
    name: "Dekanat Fakultas Teknik",
    hotspots: [
      {
        to: "arahgddekanat-e5",
        label: "Kembali ke Persimpangan Dekanat / E5",
        x: 75,
        y: 80,
        rotate: 200,
      },
    ],
    markers: [
      { label: "Dekanat Fakultas Teknik", x: 47, y: 45 },
      { label: "Gedung E5", x: 82, y: 45, kind: "info" },
      { to: "loketakademik", label: "Loket Akademik", x: 54, y: 78 },
      { to: "loketusdmk-keuangan", label: "Loket USDMK & Keuangan", x: 10, y: 85 },
    ],
  }),

  // I.1 Loket Akademik (di dalam Dekanat)
  createJalanScene("loketakademik", {
    name: "Loket Akademik",
    hotspots: [
      {
        to: "gddekanat",
        label: "Kembali ke Dekanat Fakultas Teknik",
        x: 50,
        y: 82,
        rotate: 180,
      },
    ],
    markers: [
      { label: "Loket Akademik", x: 50, y: 35 },
    ],
  }),

  // I.2 Loket USDMK & Keuangan (di dalam Dekanat)
  createJalanScene("loketusdmk-keuangan", {
    name: "Loket USDMK & Keuangan",
    hotspots: [
      {
        to: "gddekanat",
        label: "Kembali ke Dekanat Fakultas Teknik",
        x: 50,
        y: 82,
        rotate: 180,
      },
    ],
    markers: [
      { label: "Loket USDMK & Keuangan", x: 50, y: 35 },
    ],
  }),

  // J. Gd_Penghubung_E3___E12
  createJalanScene("gdpenghubunge3-e12", {
    name: "Gedung Penghubung E3 / E12",
    hotspots: [
      {
        to: "arahgddekanat-e5",
        label: "Kembali ke Persimpangan Dekanat / E5",
        x: 50,
        y: 82,
        rotate: 180,
      },
      // Panah menuju Gedung E12
      {
        to: "gde12",
        label: "Gedung E12",
        x: 14,
        y: 76,
        rotate: 300,
      },
      {
        to: "gde3",
        label: "Gedung E3",
        x: 80,
        y: 78,
        rotate: 80,
      },
    ],
    markers: [
      { label: "Gedung Penghubung E3 / E12", x: 50, y: 30 },
      { to: "gde12", label: "Gedung E12", x: 15, y: 66 },
      { to: "gde3", label: "Gedung E3", x: 80, y: 68 },
    ],
  }),

  createJalanScene("arahkeluarmotore10", {
    name: "Jalur Keluar Motor (E10)",
    hotspots: [
      {
        to: "gde10",
        label: "Kembali ke Gedung E10",
        x: 50,
        y: 82,
        rotate: 180,
      },
      {
        to: "arahkeluarmotor",
        label: "Jalur Keluar Motor",
        x: 55,
        y: 62,
        rotate: 20,
      },
    ],
    markers: [
      { label: "Jalur Keluar Motor (E10)", x: 50, y: 18, kind: "motor" },
      {
        to: "arahkeluarmotor",
        label: "Jalur Keluar Motor",
        x: 55,
        y: 52,
        kind: "motor",
      },
    ],
  }),

  createJalanScene("arahkeluarmotor", {
    name: "Jalur Keluar Motor",
    hotspots: [
      {
        to: "arahkeluarmotore10",
        label: "Kembali ke Jalur Keluar Motor (E10)",
        x: 50,
        y: 82,
        rotate: 180,
      },
      {
        to: "tembusankeluarmotor",
        label: "Tembusan Keluar Motor",
        x: 45,
        y: 58,
        rotate: 15,
      },
    ],
    markers: [
      { label: "Jalur Keluar Motor", x: 50, y: 18, kind: "motor" },
      {
        to: "tembusankeluarmotor",
        label: "Tembusan Keluar Motor",
        x: 45,
        y: 48,
        kind: "motor",
      },
    ],
  }),

  // K. Tembusan_Keluar_Motor
  createJalanScene("tembusankeluarmotor", {
    name: "Tembusan Keluar Motor",
    hotspots: [
      {
        to: "arahgddekanat-e5",
        label: "Kembali ke Persimpangan Dekanat / E5",
        x: 50,
        y: 82,
        rotate: 180,
      },
      {
        to: "arahkeluarmotor",
        label: "Jalur Keluar Motor",
        x: 80,
        y: 64,
        rotate: 80,
      },
    ],
    markers: [
      { to: "gde5", label: "Gedung E5", x: 12, y: 32 },
      { label: "Tembusan Keluar Motor", x: 60, y: 45, kind: "motor" },
      {
        to: "arahkeluarmotor",
        label: "Jalur Keluar Motor",
        x: 80,
        y: 54,
        kind: "motor",
      },
    ],
  }),

  // L. Gd_E5
  createJalanScene("gde5", {
    name: "Gedung E5",
    hotspots: [],
    markers: [{ label: "Gedung E5", x: 50, y: 20 }],
  }),

  // M. Gd_E12
  createJalanScene("gde12", {
    name: "Gedung E12",
    hotspots: [
      {
        to: "gdpenghubunge3-e12",
        label: "Kembali ke Gedung Penghubung E3 / E12",
        x: 50,
        y: 82,
        rotate: 180,
      },
      {
        to: "arahgde12-e6",
        label: "Persimpangan E12 / E6",
        x: 10,
        y: 76,
        rotate: 290,
      },
    ],
    markers: [{ label: "Gedung E12", x: 50, y: 30 }],
  }),

  // N. Arah_Gd_E12___E6
  createJalanScene("arahgde12-e6", {
    name: "Persimpangan E12 / E6",
    hotspots: [
      {
        to: "gde6",
        label: "Gedung E6",
        x: 47,
        y: 72,
        rotate: 0,
      },
      {
        to: "gde4",
        label: "Gedung E4",
        x: 62,
        y: 76,
        rotate: 55,
      },
      {
        to: "gde12",
        label: "Gedung E12",
        x: 36,
        y: 72,
        rotate: 355,
      },
    ],
    markers: [
      { to: "gde12", label: "Gedung E12", x: 38, y: 58 },
    ],
  }),

  // O. Gd_E4
  createJalanScene("gde4", {
    name: "Gedung E4",
    hotspots: [
      {
        to: "arahgde12-e6",
        label: "Kembali ke Persimpangan E12 / E6",
        x: 50,
        y: 82,
        rotate: 180,
      },
    ],
    markers: [{ label: "Gedung E4", x: 84, y: 38 }],
  }),

  // P. Gd_E6
  createJalanScene("gde6", {
    name: "Gedung E6",
    hotspots: [
      {
        to: "arahgde8-e9",
        label: "Kembali ke Menuju E8 / E9",
        x: 28,
        y: 80,
        rotate: 200,
      },
      {
        to: "arahgde12-e6",
        label: "Kembali ke Persimpangan E12 / E6",
        x: 72,
        y: 80,
        rotate: 160,
      },
    ],
    markers: [
      { to: "arahgde8-e9", label: "Menuju E8 / E9", x: 28, y: 70 },
      {
        to: "arahgde12-e6",
        label: "Persimpangan E12 / E6",
        x: 72,
        y: 70,
      },
      { label: "Gedung E6", x: 50, y: 38 },
    ],
  }),

  // Q. Tikungan_Arah_Gd_E8___E9
  createJalanScene("tikunganarahgde8-e9", {
    name: "Tikungan Menuju E8 / E9",
    hotspots: [
      {
        to: "persimpangangde7-gde8",
        label: "Persimpangan E7 / E8",
        x: 72,
        y: 66,
        rotate: 40,
      },
      {
        to: "arahgde8-e9",
        label: "Kembali ke Menuju E8 / E9",
        x: 50,
        y: 82,
        rotate: 180,
      },
    ],
    markers: [{ label: "Tikungan Menuju E8 / E9", x: 50, y: 30 }],
  }),

  // R. Gd_Parkir_Arah_Masuk_Motor
  createJalanScene("gdparkir-arahmasukmotor", {
    name: "Gedung Parkir (Arah Masuk Motor)",
    hotspots: [
      {
        to: "gde11",
        label: "Kembali ke Gedung E11",
        x: 50,
        y: 82,
        rotate: 180,
      },
      {
        to: "arahgde8-e9",
        label: "Menuju E8 / E9",
        x: 22,
        y: 72,
        rotate: 330,
      },
      {
        to: "gde2",
        label: "Gedung E2",
        x: 76,
        y: 76,
        rotate: 20,
      },
    ],
    markers: [
      {
        label: "Gedung Parkir (Arah Masuk Motor)",
        x: 45,
        y: 30,
        kind: "motor",
      },
      { to: "gde2", label: "Gedung E2", x: 53, y: 66 },
    ],
  }),

  createJalanScene("gde2", {
    name: "Gedung E2",
    hotspots: [
      {
        to: "gdparkir-arahmasukmotor",
        label: "Kembali ke Gedung Parkir (Arah Masuk Motor)",
        x: 50,
        y: 82,
        rotate: 180,
      },
    ],
    markers: [{ label: "Gedung E2", x: 22, y: 42 }],
  }),

  // R1. Arah_Gd_E8___E9
  createJalanScene("arahgde8-e9", {
    name: "Menuju E8 / E9",
    hotspots: [
      {
        to: "gdparkir-arahmasukmotor",
        label: "Kembali ke Gedung Parkir (Arah Masuk Motor)",
        x: 50,
        y: 82,
        rotate: 180,
      },
      {
        to: "tikunganarahgde8-e9",
        label: "Tikungan Menuju E8 / E9",
        x: 50,
        y: 58,
        rotate: 0,
      },
      {
        to: "gde6",
        label: "Gedung E6",
        x: 68,
        y: 70,
        rotate: 70,
      },
    ],
    markers: [
      { label: "Menuju E8 / E9", x: 50, y: 22 },
      { to: "gde6", label: "Gedung E6", x: 68, y: 60 },
    ],
  }),

  // S. Persimpangan_Gd_E7___Gd_E8
  createJalanScene("persimpangangde7-gde8", {
    name: "Persimpangan E7 / E8",
    hotspots: [
      {
        to: "tikunganarahgde8-e9",
        label: "Kembali ke Tikungan Menuju E8 / E9",
        x: 50,
        y: 82,
        rotate: 180,
      },
      {
        to: "",
        label: "Gedung E7",
        x: 38,
        y: 72,
        rotate: 300,
      },
      {
        to: "areaparkirdepane8",
        label: "Gedung E8",
        x: 62,
        y: 72,
        rotate: 60,
      },
    ],
    markers: [
      { label: "Persimpangan E7 / E8", x: 50, y: 25 },
      { to: "areaparkirdepane8", label: "Gedung E8", x: 62, y: 60 },
    ],
  }),

  // T. Area_Parkir_depan_E8
  createJalanScene("areaparkirdepane8", {
    name: "Area Parkir Depan E8",
    hotspots: [
      {
        to: "persimpangangde7-gde8",
        label: "Kembali ke Persimpangan E7 / E8",
        x: 50,
        y: 82,
        rotate: 180,
      },
      {
        to: "gdpkm",
        label: "Pusat Kegiatan Mahasiswa",
        x: 24,
        y: 80,
        rotate: 200,
      },
      {
        to: "",
        label: "Arah Kiri",
        x: 15,
        y: 70,
        rotate: 300,
      },
      {
        to: "gde8",
        label: "Gedung E8",
        x: 86,
        y: 78,
        rotate: 80,
      },
    ],
    markers: [
      { label: "Area Parkir Depan E8", x: 50, y: 22 },
      { to: "gdpkm", label: "Pusat Kegiatan Mahasiswa", x: 24, y: 70 },
      { to: "gde8", label: "Gedung E8", x: 86, y: 68 },
    ],
  }),

  // U. Gd_PKM
  createJalanScene("gdpkm", {
    name: "Pusat Kegiatan Mahasiswa",
    hotspots: [
      {
        to: "persimpangangde7-gde8",
        label: "Kembali ke Persimpangan E7 / E8",
        x: 50,
        y: 82,
        rotate: 180,
      },
      {
        to: "arahgde7-e10",
        label: "Menuju E7 / E10",
        x: 86,
        y: 74,
        rotate: 80,
      },
    ],
    markers: [
      { label: "Pusat Kegiatan Mahasiswa", x: 22, y: 38 },
      { to: "arahgde7-e10", label: "Gedung E7", x: 88, y: 60 },
      { to: "arahgde7-e10", label: "Gedung E10", x: 88, y: 66 },
    ],
  }),

  // V. Arah_Gd_E7___E10
  createJalanScene("arahgde7-e10", {
    name: "Menuju E7 / E10",
    hotspots: [
      {
        to: "gdpkm",
        label: "Kembali ke Pusat Kegiatan Mahasiswa",
        x: 50,
        y: 82,
        rotate: 180,
      },
      {
        to: "gde7",
        label: "Gedung E7",
        x: 85,
        y: 78,
        rotate: 60,
      },
      {
        to: "gde10",
        label: "Gedung E10",
        x: 27.5,
        y: 80,
        rotate: 0,
      },
      {
        to: "gde9",
        label: "Gedung E9",
        x: 64,
        y: 80,
        rotate: 150,
      },
    ],
    markers: [
      { label: "Menuju E7 / E10", x: 50, y: 20 },
      { to: "gde7", label: "Gedung E7", x: 85, y: 68 },
      { to: "gde10", label: "Gedung E10", x: 27.5, y: 70 },
      { to: "gde9", label: "Gedung E9", x: 64, y: 70 },
    ],
  }),

  // W. Gd_E8
  createJalanScene("gde8", {
    name: "Gedung E8",
    hotspots: [
      {
        to: "areaparkirdepane8",
        label: "Kembali ke Area Parkir Depan E8",
        x: 50,
        y: 82,
        rotate: 180,
      },
    ],
    markers: [{ label: "Gedung E8", x: 50, y: 22 }],
  }),

  // X. Gd_E7
  createJalanScene("gde7", {
    name: "Gedung E7",
    hotspots: [
      {
        to: "arahgde7-e10",
        label: "Kembali ke Menuju E7 / E10",
        x: 50,
        y: 82,
        rotate: 180,
      },
    ],
    markers: [{ label: "Gedung E7", x: 40, y: 35 }],
  }),

  createJalanScene("gde10", {
    name: "Gedung E10",
    hotspots: [
      {
        to: "arahgde7-e10",
        label: "Kembali ke Menuju E7 / E10",
        x: 50,
        y: 82,
        rotate: 180,
      },
      {
        to: "gde10-2",
        label: "Gedung E10 (2)",
        x: 10,
        y: 78,
        rotate: 250,
      },
      {
        to: "arahkeluarmotore10",
        label: "Jalur Keluar Motor (E10)",
        x: 24,
        y: 84,
        rotate: 180,
      },
    ],
    markers: [
      { label: "Gedung E10", x: 45, y: 20 },
      { to: "gde10-2", label: "Gedung E10 (2)", x: 10, y: 68 },
      {
        to: "arahkeluarmotore10",
        label: "Jalur Keluar Motor (E10)",
        x: 24,
        y: 74,
        kind: "motor",
      },
    ],
  }),

  createJalanScene("gde10-2", {
    name: "Gedung E10 (2)",
    hotspots: [
      {
        to: "gde10",
        label: "Kembali ke Gedung E10",
        x: 50,
        y: 82,
        rotate: 180,
      },
    ],
    markers: [{ label: "Gedung E10 (2)", x: 45, y: 20 }],
  }),

  // Y. Gd_E9
  createJalanScene("gde9", {
    name: "Gedung E9",
    hotspots: [
      {
        to: "arahgde7-e10",
        label: "Kembali ke Menuju E7 / E10",
        x: 50,
        y: 82,
        rotate: 180,
      },
      {
        to: "arahgddekanat-2",
        label: "Menuju Dekanat (2)",
        x: 90,
        y: 79,
        rotate: 80,
      },
    ],
    markers: [
      { label: "Gedung E9", x: 50, y: 30 },
      { to: "arahgddekanat-2", label: "Menuju Dekanat (2)", x: 90, y: 69 },
    ],
  }),

  createJalanScene("arahgddekanat-2", {
    name: "Menuju Dekanat (2)",
    hotspots: [
      {
        to: "gde9",
        label: "Kembali ke Gedung E9",
        x: 50,
        y: 82,
        rotate: 180,
      },
      {
        to: "gde3",
        label: "Gedung E3",
        x: 20,
        y: 80,
        rotate: 345,
      },
    ],
    markers: [
      { label: "Menuju Dekanat (2)", x: 50, y: 20 },
      { to: "gde3", label: "Gedung E3", x: 20, y: 70 },
    ],
  }),

  createJalanScene("gde3", {
    name: "Gedung E3",
    hotspots: [
      {
        to: "gdpenghubunge3-e12",
        label: "Gedung Penghubung E3 / E12",
        x: 18,
        y: 78,
        rotate: 235,
      },
      {
        to: "arahgddekanat-2",
        label: "Menuju Dekanat (2)",
        x: 82,
        y: 80,
        rotate: 100,
      },
    ],
    markers: [
      { label: "Gedung E3", x: 45, y: 25 },
      {
        to: "gdpenghubunge3-e12",
        label: "Gedung Penghubung E3 / E12",
        x: 18,
        y: 68,
      },
      { to: "arahgddekanat-2", label: "Menuju Dekanat (2)", x: 95, y: 65 },
    ],
  }),
]

const jalanSceneMap = new Map<string, JalanScene>(
  jalanScenes.map((scene) => [scene.id, scene])
)

export function getJalanSceneById(id: string | null | undefined): JalanScene | undefined {
  if (!id) return undefined
  return jalanSceneMap.get(id)
}
