const LOCATION_FUNCTIONS: Record<string, string> = {
  gddekanat: "Administrasi dan pengelolaan fakultas",
  gdmagister:
    "Gedung Magister merupakan fasilitas FT UNNES untuk perkuliahan, seminar, diskusi, dan penelitian mahasiswa pascasarjana (S2).",
  gde1: "Administrasi, perkuliahan, dan laboratorium Teknik Kimia",
  gde2: "Perkuliahan, aula, dan laboratorium Teknik Kimia",
  gde3: "Laboratorium Teknik Sipil",
  gde4: "Laboratorium Teknik Sipil",
  gde5: "Laboratorium dan workshop Teknik Mesin",
  gde6: "Laboratorium Teknik Elektro",
  gde7: "Laboratorium PKK dan Tata Boga",
  gde8: "Laboratorium Elektronika dan Sistem Kendali",
  gde9: "Laboratorium Teknik Mesin dan Otomotif",
  gde10: "Laboratorium Busana dan Kecantikan",
  "gde10-2": "Laboratorium Busana dan Kecantikan",
  gde11: "Laboratorium Komputer, Jaringan, dan Pemrograman",
  gde12: "Studio dan laboratorium Arsitektur",
  gdpkm: "Pusat kegiatan organisasi mahasiswa",
  "masjid-arahdekanat": "Tempat ibadah dan kegiatan keagamaan",
}

export function getLocationFunction(sceneId: string): string | undefined {
  return LOCATION_FUNCTIONS[sceneId]
}
