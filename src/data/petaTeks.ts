export interface PetaPin {
  sceneId: string
  label: string
  x: number
  y: number
}

// Ubah teks dan posisi pin peta di sini.
export const petaTeks = {
  title: "Denah Fakultas Teknik",
  imageSrc: "/image/maps-ft.png",
  imageAlt: "Denah Fakultas Teknik UNNES",
}

export const petaPins: PetaPin[] = [
  { sceneId: "gapuraftdepan", label: "Gapura FT", x: 11.2, y: 50.5 },
  { sceneId: "gdmagister", label: "Gedung Magister", x: 24.5, y: 37.5 },
  { sceneId: "gde2", label: "Gedung E2", x: 26.5, y: 26 },
  { sceneId: "gde11", label: "Gedung E11", x: 40, y: 12.5 },
  { sceneId: "gdparkir-arahmasukmotor", label: "Gedung Parkir", x: 39.5, y: 31.5 },
  { sceneId: "gde1", label: "Gedung E1", x: 33.5, y: 42.5 },
  { sceneId: "gddekanat", label: "Dekanat FT", x: 41, y: 57 },
  { sceneId: "gde12", label: "Gedung E12", x: 48.5, y: 41.5 },
  { sceneId: "gde6", label: "Gedung E6", x: 64.5, y: 37 },
  { sceneId: "gde4", label: "Gedung E4", x: 60, y: 47.5 },
  { sceneId: "gde3", label: "Gedung E3", x: 56.5, y: 56 },
  { sceneId: "gde5", label: "Gedung E5", x: 53, y: 67.5 },
  { sceneId: "gde9", label: "Gedung E9", x: 59, y: 74 },
  { sceneId: "gde8", label: "Gedung E8", x: 74.5, y: 45.5 },
  { sceneId: "gdpkm", label: "PKM", x: 75, y: 62 },
  { sceneId: "gde7", label: "Gedung E7", x: 68.5, y: 76 },
  { sceneId: "gde10", label: "Gedung E10", x: 81.5, y: 81.5 },
]
