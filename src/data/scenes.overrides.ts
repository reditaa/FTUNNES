/**
 * Manual overrides for photo scenes.
 * This file is NOT overwritten by the import-photos script.
 * Use this to customize descriptions, hotspot positions, and other settings.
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
  // Add overrides here by scene ID
  // Example:
  // 'gapuraftdepan': {
  //   description: 'Gapura utama Fakultas Teknik UNNES',
  //   hotspots: [
  //     { to: 'arahdaripintumasuk', label: 'Masuk', x: 50, y: 75, rotate: 0 }
  //   ]
  // },
}

// Helper to apply overrides to generated scenes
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
