export interface Hotspot {
  to: string
  label: string
  yaw: number
  pitch: number
  arriveYaw?: number
}

export interface Scene {
  id: string
  name: string
  group: string
  description: string
  image: string
  thumb: string
  initialYaw?: number
  mapPos?: { x: number; y: number }
  hotspots: Hotspot[]
}

export const scenes: Scene[] = [
  {
    id: "gerbang-utama",
    name: "Gerbang Utama",
    group: "Area Luar",
    description: "Pintu masuk utama kampus dengan landmark ikonik.",
    image: "/panoramas/01-gerbang-utama.jpg",
    thumb: "/panoramas/thumbs/01-gerbang-utama.jpg",
    initialYaw: 0,
    mapPos: { x: 50, y: 10 },
    hotspots: [
      { to: "gedung-rektorat", label: "Gedung Rektorat", yaw: 30, pitch: 0, arriveYaw: 180 },
      { to: "taman-kampus", label: "Taman Kampus", yaw: -45, pitch: 5, arriveYaw: 45 },
      { to: "parkiran", label: "Parkiran", yaw: -90, pitch: 0, arriveYaw: 90 },
    ],
  },
  {
    id: "gedung-rektorat",
    name: "Gedung Rektorat",
    group: "Akademik",
    description: "Pusat administrasi dan kantor pimpinan universitas.",
    image: "/panoramas/02-gedung-rektorat.jpg",
    thumb: "/panoramas/thumbs/02-gedung-rektorat.jpg",
    initialYaw: 180,
    mapPos: { x: 50, y: 30 },
    hotspots: [
      { to: "gerbang-utama", label: "Gerbang Utama", yaw: 180, pitch: 0, arriveYaw: 210 },
      { to: "gedung-fakultas-a", label: "Gedung Fakultas A", yaw: 60, pitch: 5, arriveYaw: 240 },
      { to: "taman-kampus", label: "Taman Kampus", yaw: -30, pitch: 0, arriveYaw: 30 },
    ],
  },
  {
    id: "taman-kampus",
    name: "Taman Kampus",
    group: "Area Luar",
    description: "Area hijau terbuka untuk bersantai dan kegiatan outdoor.",
    image: "/panoramas/03-taman-kampus.jpg",
    thumb: "/panoramas/thumbs/03-taman-kampus.jpg",
    initialYaw: 45,
    mapPos: { x: 40, y: 40 },
    hotspots: [
      { to: "gerbang-utama", label: "Gerbang Utama", yaw: 225, pitch: 0, arriveYaw: 135 },
      { to: "gedung-rektorat", label: "Gedung Rektorat", yaw: 150, pitch: 5, arriveYaw: 330 },
      { to: "perpustakaan", label: "Perpustakaan", yaw: 0, pitch: 0, arriveYaw: 180 },
      { to: "lapangan", label: "Lapangan", yaw: -60, pitch: 5, arriveYaw: 120 },
    ],
  },
  {
    id: "perpustakaan",
    name: "Perpustakaan",
    group: "Akademik",
    description: "Pusat literatur dan ruang baca lengkap.",
    image: "/panoramas/04-perpustakaan.jpg",
    thumb: "/panoramas/thumbs/04-perpustakaan.jpg",
    initialYaw: 180,
    mapPos: { x: 60, y: 45 },
    hotspots: [
      { to: "taman-kampus", label: "Taman Kampus", yaw: 180, pitch: 0, arriveYaw: 0 },
      { to: "gedung-fakultas-a", label: "Gedung Fakultas A", yaw: 45, pitch: 5, arriveYaw: 225 },
      { to: "laboratorium", label: "Laboratorium", yaw: -45, pitch: 0, arriveYaw: 135 },
    ],
  },
  {
    id: "gedung-fakultas-a",
    name: "Gedung Fakultas A",
    group: "Akademik",
    description: "Gedung perkuliahan untuk fakultas teknik dan sains.",
    image: "/panoramas/05-gedung-fakultas-a.jpg",
    thumb: "/panoramas/thumbs/05-gedung-fakultas-a.jpg",
    initialYaw: 240,
    mapPos: { x: 55, y: 55 },
    hotspots: [
      { to: "gedung-rektorat", label: "Gedung Rektorat", yaw: 240, pitch: 0, arriveYaw: 60 },
      { to: "perpustakaan", label: "Perpustakaan", yaw: 225, pitch: 5, arriveYaw: 45 },
      { to: "gedung-fakultas-b", label: "Gedung Fakultas B", yaw: 90, pitch: 0, arriveYaw: 270 },
      { to: "kantin", label: "Kantin", yaw: -30, pitch: 5, arriveYaw: 150 },
    ],
  },
  {
    id: "gedung-fakultas-b",
    name: "Gedung Fakultas B",
    group: "Akademik",
    description: "Gedung perkuliahan untuk fakultas sosial dan humaniora.",
    image: "/panoramas/06-gedung-fakultas-b.jpg",
    thumb: "/panoramas/thumbs/06-gedung-fakultas-b.jpg",
    initialYaw: 270,
    mapPos: { x: 70, y: 55 },
    hotspots: [
      { to: "gedung-fakultas-a", label: "Gedung Fakultas A", yaw: 270, pitch: 0, arriveYaw: 90 },
      { to: "laboratorium", label: "Laboratorium", yaw: 45, pitch: 5, arriveYaw: 225 },
      { to: "masjid", label: "Masjid", yaw: -45, pitch: 0, arriveYaw: 135 },
    ],
  },
  {
    id: "kantin",
    name: "Kantin",
    group: "Fasilitas",
    description: "Area makan dan berkumpul mahasiswa.",
    image: "/panoramas/07-kantin.jpg",
    thumb: "/panoramas/thumbs/07-kantin.jpg",
    initialYaw: 150,
    mapPos: { x: 45, y: 65 },
    hotspots: [
      { to: "gedung-fakultas-a", label: "Gedung Fakultas A", yaw: 330, pitch: 0, arriveYaw: 30 },
      { to: "lapangan", label: "Lapangan", yaw: 60, pitch: 5, arriveYaw: 240 },
      { to: "masjid", label: "Masjid", yaw: -60, pitch: 0, arriveYaw: 120 },
    ],
  },
  {
    id: "masjid",
    name: "Masjid",
    group: "Fasilitas",
    description: "Rumah ibadah utama kampus.",
    image: "/panoramas/08-masjid.jpg",
    thumb: "/panoramas/thumbs/08-masjid.jpg",
    initialYaw: 135,
    mapPos: { x: 60, y: 70 },
    hotspots: [
      { to: "gedung-fakultas-b", label: "Gedung Fakultas B", yaw: 315, pitch: 0, arriveYaw: 45 },
      { to: "kantin", label: "Kantin", yaw: 300, pitch: 5, arriveYaw: 60 },
      { to: "lapangan", label: "Lapangan", yaw: 30, pitch: 0, arriveYaw: 210 },
    ],
  },
  {
    id: "lapangan",
    name: "Lapangan",
    group: "Area Luar",
    description: "Lapangan olahraga dan kegiatan terbuka.",
    image: "/panoramas/09-lapangan.jpg",
    thumb: "/panoramas/thumbs/09-lapangan.jpg",
    initialYaw: 120,
    mapPos: { x: 35, y: 75 },
    hotspots: [
      { to: "taman-kampus", label: "Taman Kampus", yaw: 300, pitch: 0, arriveYaw: 60 },
      { to: "kantin", label: "Kantin", yaw: 240, pitch: 5, arriveYaw: 120 },
      { to: "masjid", label: "Masjid", yaw: 210, pitch: 0, arriveYaw: 150 },
      { to: "parkiran", label: "Parkiran", yaw: -90, pitch: 5, arriveYaw: 90 },
    ],
  },
  {
    id: "parkiran",
    name: "Parkiran",
    group: "Fasilitas",
    description: "Area parkir kendaraan mahasiswa dan staf.",
    image: "/panoramas/10-parkiran.jpg",
    thumb: "/panoramas/thumbs/10-parkiran.jpg",
    initialYaw: 90,
    mapPos: { x: 25, y: 55 },
    hotspots: [
      { to: "gerbang-utama", label: "Gerbang Utama", yaw: 90, pitch: 0, arriveYaw: 270 },
      { to: "lapangan", label: "Lapangan", yaw: 270, pitch: 5, arriveYaw: 90 },
      { to: "laboratorium", label: "Laboratorium", yaw: 30, pitch: 0, arriveYaw: 210 },
    ],
  },
  {
    id: "laboratorium",
    name: "Laboratorium",
    group: "Akademik",
    description: "Pusat riset dan praktikum sains.",
    image: "/panoramas/11-laboratorium.jpg",
    thumb: "/panoramas/thumbs/11-laboratorium.jpg",
    initialYaw: 210,
    mapPos: { x: 75, y: 65 },
    hotspots: [
      { to: "perpustakaan", label: "Perpustakaan", yaw: 315, pitch: 0, arriveYaw: 45 },
      { to: "gedung-fakultas-b", label: "Gedung Fakultas B", yaw: 225, pitch: 5, arriveYaw: 135 },
      { to: "parkiran", label: "Parkiran", yaw: 210, pitch: 0, arriveYaw: 30 },
    ],
  },
]

// Validation function for development
export function validateScenes(): void {
  if (import.meta.env.PROD) return

  const sceneIds = new Set(scenes.map((s) => s.id))
  const warnings: string[] = []

  // Check for invalid 'to' references
  scenes.forEach((scene) => {
    scene.hotspots.forEach((hotspot) => {
      if (!sceneIds.has(hotspot.to)) {
        warnings.push(
          `Scene "${scene.name}" has hotspot pointing to non-existent scene id: "${hotspot.to}"`
        )
      }
    })
  })

  // Check for bidirectional connections
  const connections = new Map<string, Set<string>>()
  scenes.forEach((scene) => {
    connections.set(scene.id, new Set(scene.hotspots.map((h) => h.to)))
  })

  scenes.forEach((scene) => {
    scene.hotspots.forEach((hotspot) => {
      const targetConnections = connections.get(hotspot.to)
      if (!targetConnections?.has(scene.id)) {
        warnings.push(
          `Connection is not bidirectional: "${scene.name}" → "${hotspot.to}" exists but reverse does not`
        )
      }
    })
  })

  // Check for unreachable scenes from first scene
  const firstScene = scenes[0]
  const visited = new Set<string>()
  const queue = [firstScene.id]

  while (queue.length > 0) {
    const current = queue.shift()!
    if (visited.has(current)) continue
    visited.add(current)

    const currentScene = scenes.find((s) => s.id === current)
    currentScene?.hotspots.forEach((h) => {
      if (!visited.has(h.to)) queue.push(h.to)
    })
  }

  scenes.forEach((scene) => {
    if (!visited.has(scene.id)) {
      warnings.push(`Scene "${scene.name}" is unreachable from first scene "${firstScene.name}"`)
    }
  })

  if (warnings.length > 0) {
    console.warn("⚠️ Scene validation warnings:")
    warnings.forEach((w) => console.warn(`  - ${w}`))
  } else {
    console.log("✅ Scene validation passed: all scenes are properly connected")
  }
}

// Run validation in development
if (import.meta.env.DEV) {
  validateScenes()
}
