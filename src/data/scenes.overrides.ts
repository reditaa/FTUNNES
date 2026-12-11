/**
 * Override manual untuk scene foto.
 * File ini TIDAK ditimpa oleh skrip import-photos.
 * Gunakan untuk mengubah deskripsi, posisi hotspot, dan pengaturan lain.
 */

import type { PhotoHotspot } from './scenes'

export interface SceneOverride {
  name?: string
  description?: string
  group?: string
  order?: number
  hotspots?: PhotoHotspot[]
}

export const sceneOverrides: Record<string, SceneOverride> = {
  // Tambahkan override di sini berdasarkan scene ID
  // Contoh:
  // 'gapuraftdepan': {
  //   description: 'Gapura utama Fakultas Teknik UNNES',
  //   hotspots: [
  //     { to: 'arahdaripintumasuk', label: 'Masuk', x: 50, y: 75, rotate: 0 }
  //   ]
  // },
}

// Helper untuk menerapkan override ke scene yang dibuat otomatis
export function applyOverrides<T extends { id: string }>(
  scenes: T[],
  overrides: Record<string, SceneOverride>
): T[] {
  return scenes.map(scene => {
    const override = overrides[scene.id]
    if (!override) return scene

    return {
      ...scene,
      ...override,
      hotspots: override.hotspots !== undefined
        ? override.hotspots
        : (scene as any).hotspots
    }
  })
}
