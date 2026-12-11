// Hotspot untuk foto biasa
export interface PhotoHotspot {
  to: string
  label: string
  x: number // persentase 0-100
  y: number // persentase 0-100
  rotate?: number // arah dalam derajat (0 = ke atas/maju, positif searah jarum jam)
  scale?: number
  pending?: boolean // true jika tujuan hotspot belum tersedia
  auto?: boolean // true jika dibuat otomatis
}

// Hotspot untuk panorama 360°
export interface PanoramaHotspot {
  to: string
  label: string
  yaw: number
  pitch: number
  arriveYaw?: number
}

// Scene foto biasa
export interface PhotoScene {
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

// Scene panorama 360°
export interface PanoramaScene {
  type: "panorama"
  id: string
  name: string
  group: string
  description: string
  image: string
  thumb: string
  initialYaw?: number
  mapPos?: { x: number; y: number }
  hotspots: PanoramaHotspot[]
}

// Union untuk semua tipe scene
export type Scene = PhotoScene | PanoramaScene

// Tipe Hotspot lama untuk kompatibilitas
export type Hotspot = PhotoHotspot | PanoramaHotspot

// Import scene yang dibuat otomatis
import generatedScenesRaw from './scenes.generated.json'
import { sceneOverrides, applyOverrides } from './scenes.overrides'

// Type guard untuk scene yang dibuat otomatis
const isPhotoScene = (scene: any): scene is PhotoScene => {
  return scene.type === 'photo'
}

// Konversi scene yang dibuat otomatis ke tipe yang benar
const generatedScenes: PhotoScene[] = (generatedScenesRaw as any[]).filter(isPhotoScene)

// Terapkan override ke scene yang dibuat otomatis
const photoScenes = applyOverrides(generatedScenes, sceneOverrides)

// Scene panorama yang ada (jika ada)
const panoramaScenes: PanoramaScene[] = []

// Gabungkan semua scene
export const scenes: Scene[] = [...photoScenes, ...panoramaScenes]

// Fungsi validasi untuk pengembangan
export function validateScenes(): void {
  if (import.meta.env.PROD) return

  const sceneIds = new Set(scenes.map((s) => s.id))
  const warnings: string[] = []

  // Cek referensi 'to' yang tidak valid
  scenes.forEach((scene) => {
    scene.hotspots.forEach((hotspot) => {
      if (!sceneIds.has(hotspot.to)) {
        warnings.push(
          `Scene "${scene.name}" punya hotspot ke scene id yang tidak ada: "${hotspot.to}"`
        )
      }
    })
  })

  // Cek koneksi dua arah
  const connections = new Map<string, Set<string>>()
  scenes.forEach((scene) => {
    connections.set(scene.id, new Set(scene.hotspots.map((h) => h.to)))
  })

  scenes.forEach((scene) => {
    scene.hotspots.forEach((hotspot) => {
      const targetConnections = connections.get(hotspot.to)
      if (!targetConnections?.has(scene.id)) {
        warnings.push(
          `Koneksi tidak dua arah: "${scene.name}" → "${hotspot.to}" ada tapi balikannya tidak`
        )
      }
    })
  })

  // Cek scene yang tidak bisa dicapai dari scene pertama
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
      warnings.push(`Scene "${scene.name}" tidak bisa dicapai dari scene pertama "${firstScene.name}"`)
    }
  })

  if (warnings.length > 0) {
    console.warn("⚠️ Peringatan validasi scene:")
    warnings.forEach((w) => console.warn(`  - ${w}`))
  } else {
    console.log("✅ Validasi scene lulus: semua scene terhubung dengan benar")
  }
}

// Jalankan validasi di pengembangan
if (import.meta.env.DEV) {
  validateScenes()
}
