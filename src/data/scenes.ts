// Photo hotspot (for regular photos)
export interface PhotoHotspot {
  to: string
  label: string
  x: number // percentage 0-100
  y: number // percentage 0-100
  rotate?: number // direction in degrees (0 = up/forward, positive clockwise)
  scale?: number
  pending?: boolean // true if the hotspot destination is not available yet
  auto?: boolean // true if auto-generated
}

// Panorama hotspot (for 360° images)
export interface PanoramaHotspot {
  to: string
  label: string
  yaw: number
  pitch: number
  arriveYaw?: number
}

// Photo scene (regular photo)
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

// Panorama scene (360° image)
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

// Discriminated union for all scene types
export type Scene = PhotoScene | PanoramaScene

// Legacy Hotspot type for backward compatibility
export type Hotspot = PhotoHotspot | PanoramaHotspot

// Import generated scenes
import generatedScenesRaw from './scenes.generated.json'
import { sceneOverrides, applyOverrides } from './scenes.overrides'

// Type guard for generated scenes
const isPhotoScene = (scene: any): scene is PhotoScene => {
  return scene.type === 'photo'
}

// Cast generated scenes to proper types
const generatedScenes: PhotoScene[] = (generatedScenesRaw as any[]).filter(isPhotoScene)

// Apply overrides to generated scenes
const photoScenes = applyOverrides(generatedScenes, sceneOverrides)

// Existing panorama scenes (if any)
const panoramaScenes: PanoramaScene[] = []

// Combine all scenes
export const scenes: Scene[] = [...photoScenes, ...panoramaScenes]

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
