import { Suspense, useCallback, useEffect, useRef, useState, useImperativeHandle, forwardRef } from "react"
import * as THREE from "three"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { OrbitControls, useTexture } from "@react-three/drei"
import { BackSide, SRGBColorSpace, LinearFilter, LinearMipmapLinearFilter } from "three"
import { scenes, type PanoramaScene, type PanoramaHotspot } from "@/data/scenes"
import { Hotspot3D } from "./Hotspot3D"

interface PanoramaSphereProps {
  imageUrl: string
  onLoad?: () => void
}

function PanoramaSphere({ imageUrl, onLoad }: PanoramaSphereProps) {
  // Add cache-busting parameter
  const dailyTimestamp = Math.floor(Date.now() / (24 * 60 * 60 * 1000))
  const separator = imageUrl.includes('?') ? '&' : '?'
  const imageUrlWithCache = `${imageUrl}${separator}v=${dailyTimestamp}`

  const texture = useTexture(imageUrlWithCache)
  const { gl } = useThree()
  const configuredRef = useRef(false)

  useEffect(() => {
    if (!configuredRef.current) {
      texture.colorSpace = SRGBColorSpace
      texture.anisotropy = Math.max(8, gl.capabilities.getMaxAnisotropy())
      texture.generateMipmaps = true
      texture.minFilter = LinearMipmapLinearFilter
      texture.magFilter = LinearFilter
      configuredRef.current = true
    }
    if (onLoad) onLoad()

    return () => {
      texture.dispose()
    }
  }, [texture, gl.capabilities, onLoad])

  return (
    <mesh>
      <sphereGeometry args={[50, 60, 40]} />
      <meshBasicMaterial map={texture} side={BackSide} />
    </mesh>
  )
}

interface PanoramaContentProps {
  currentScene: PanoramaScene
  onSceneChange: (sceneId: string, arriveYaw?: number) => void
  autoRotate: boolean
  controlsRef: React.RefObject<any>
  cameraRef: React.RefObject<THREE.PerspectiveCamera | null>
  onCameraYawChange?: (yaw: number) => void
  isEditorMode?: boolean
  onEditorClick?: (yaw: number, pitch: number) => void
  showHotspots?: boolean
}

function PanoramaContent({
  currentScene,
  onSceneChange,
  autoRotate,
  controlsRef,
  cameraRef,
  onCameraYawChange,
  isEditorMode = false,
  onEditorClick,
  showHotspots = true,
}: PanoramaContentProps) {
  const { camera } = useThree()

  useEffect(() => {
    cameraRef.current = camera as THREE.PerspectiveCamera
  }, [camera, cameraRef])

  // Set yaw awal jika ditentukan
  useEffect(() => {
    if (currentScene.initialYaw !== undefined && controlsRef.current) {
      const initialAzimuth = THREE.MathUtils.degToRad(currentScene.initialYaw)
      controlsRef.current.setAzimuthalAngle(initialAzimuth)
    }
  }, [currentScene.initialYaw, controlsRef])

  useFrame(() => {
    if (controlsRef.current && autoRotate) {
      controlsRef.current.autoRotate = true
      controlsRef.current.update()
    } else if (controlsRef.current) {
      controlsRef.current.autoRotate = false
    }

    // Laporkan yaw kamera untuk mode editor
    if (isEditorMode && onCameraYawChange && controlsRef.current) {
      const azimuth = controlsRef.current.getAzimuthalAngle()
      const yaw = THREE.MathUtils.radToDeg(azimuth)
      onCameraYawChange(yaw)
    }
  })

  // Handler klik mode editor
  const handleCanvasClick = useCallback(
    (event: THREE.Event) => {
      if (!isEditorMode || !onEditorClick) return

      const mouse = event as unknown as { point: THREE.Vector3 }
      const point = mouse.point

      // Konversi titik 3D ke yaw/pitch
      const spherical = new THREE.Spherical().setFromVector3(point)
      const yaw = THREE.MathUtils.radToDeg(spherical.theta)
      const pitch = 90 - THREE.MathUtils.radToDeg(spherical.phi)

      onEditorClick(yaw, pitch)
    },
    [isEditorMode, onEditorClick]
  )

  return (
    <>
      <Suspense fallback={null}>
        <PanoramaSphere key={currentScene.id} imageUrl={currentScene.image} />
        {showHotspots &&
          currentScene.hotspots.map((hotspot) => (
          <Hotspot3D
            key={`${hotspot.to}-${(hotspot as PanoramaHotspot).yaw}-${(hotspot as PanoramaHotspot).pitch}`}
            hotspot={hotspot as PanoramaHotspot}
            onClick={() => onSceneChange(hotspot.to, (hotspot as PanoramaHotspot).arriveYaw)}
          />
          ))}
      </Suspense>

      {/* Handler klik mode editor */}
      {isEditorMode && (
        <mesh onClick={handleCanvasClick}>
          <sphereGeometry args={[49, 60, 40]} />
          <meshBasicMaterial transparent opacity={0} side={BackSide} />
        </mesh>
      )}

      <OrbitControls
        ref={controlsRef}
        enableZoom={true}
        minPolarAngle={Math.PI / 2 - 0.5}
        maxPolarAngle={Math.PI / 2 + 0.5}
        minAzimuthAngle={-Math.PI}
        maxAzimuthAngle={Math.PI}
        minDistance={15}
        maxDistance={50}
        enablePan={false}
        rotateSpeed={-0.5}
        zoomSpeed={0.8}
        enableDamping={true}
        dampingFactor={0.05}
      />
    </>
  )
}

export interface PanoramaViewerRef {
  zoomIn: () => void
  zoomOut: () => void
  resetView: () => void
  toggleAutoRotate: () => void
  isAutoRotating: boolean
}

interface PanoramaViewerProps {
  initialSceneId?: string
  activeSceneId?: string
  onSceneChange?: (sceneId: string) => void
  showHotspots?: boolean
}

export const PanoramaViewer = forwardRef<PanoramaViewerRef, PanoramaViewerProps>(
  (
    {
      initialSceneId = "gerbang-utama",
      activeSceneId,
      onSceneChange,
      showHotspots = true,
    },
    ref
  ) => {
    const [internalSceneId, setInternalSceneId] = useState(initialSceneId)
    const [isTransitioning, setIsTransitioning] = useState(false)
    const [autoRotate, setAutoRotate] = useState(false)
    const [showInstructions, setShowInstructions] = useState(true)
    const [webglAvailable] = useState(() => {
      try {
        const canvas = document.createElement("canvas")
        const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl")
        return !!gl
      } catch {
        return false
      }
    })
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    // Editor mode state
    const [isEditorMode, setIsEditorMode] = useState(false)
    const [editorYaw, setEditorYaw] = useState(0)
    const [editorClickedPoint, setEditorClickedPoint] = useState<{ yaw: number; pitch: number } | null>(null)

    const controlsRef = useRef<any>(null)
    const cameraRef = useRef<THREE.PerspectiveCamera>(null)
    const textureCache = useRef<Map<string, THREE.Texture>>(new Map())

    const currentSceneId = activeSceneId || internalSceneId
    const currentScene = (scenes.find((s) => s.id === currentSceneId) || scenes[0]) as PanoramaScene

    // Preload texture tetangga
    useEffect(() => {
      if (!webglAvailable) return

      const neighborIds = currentScene.hotspots.map((h) => h.to)
      const toPreload = [currentSceneId, ...neighborIds].slice(0, 3)

      toPreload.forEach((sceneId) => {
        const scene = scenes.find((s) => s.id === sceneId)
        if (scene && scene.image && !textureCache.current.has(scene.image)) {
          // Add cache-busting parameter
          const dailyTimestamp = Math.floor(Date.now() / (24 * 60 * 60 * 1000))
          const separator = scene.image.includes('?') ? '&' : '?'
          const imageUrl = `${scene.image}${separator}v=${dailyTimestamp}`

          const loader = new THREE.TextureLoader()
          loader.load(imageUrl, (texture) => {
            texture.colorSpace = SRGBColorSpace
            textureCache.current.set(scene.image, texture)

            // Hapus texture lama jika cache terlalu besar
            if (textureCache.current.size > 3) {
              const firstKey = textureCache.current.keys().next().value
              if (firstKey) {
                const oldTexture = textureCache.current.get(firstKey)
                if (oldTexture) oldTexture.dispose()
                textureCache.current.delete(firstKey)
              }
            }
          })
        }
      })

      return () => {
        // Bersihkan saat unmount
        textureCache.current.forEach((texture) => texture.dispose())
        textureCache.current.clear()
      }
    }, [currentSceneId, currentScene.hotspots, webglAvailable])

    const handleSceneChange = useCallback(
      (sceneId: string, arriveYaw?: number) => {
        if (isTransitioning || prefersReducedMotion) {
          setInternalSceneId(sceneId)
          if (onSceneChange) onSceneChange(sceneId)

          // Set arriveYaw jika diberikan
          if (arriveYaw !== undefined && controlsRef.current) {
            const targetAzimuth = THREE.MathUtils.degToRad(arriveYaw)
            controlsRef.current.setAzimuthalAngle(targetAzimuth)
          }
          return
        }

        setIsTransitioning(true)
        setTimeout(() => {
          setInternalSceneId(sceneId)
          if (onSceneChange) onSceneChange(sceneId)

          // Set arriveYaw setelah ganti scene
          if (arriveYaw !== undefined && controlsRef.current) {
            const targetAzimuth = THREE.MathUtils.degToRad(arriveYaw)
            controlsRef.current.setAzimuthalAngle(targetAzimuth)
          }

          setTimeout(() => setIsTransitioning(false), 600)
        }, 300)
      },
      [isTransitioning, prefersReducedMotion, onSceneChange],
    )

    const handleAutoRotateToggle = useCallback(() => {
      setAutoRotate((prev) => !prev)
    }, [])

    const zoomIn = useCallback(() => {
      if (controlsRef.current) {
        const camera = controlsRef.current.object as THREE.PerspectiveCamera
        const target = controlsRef.current.target
        const currentDistance = camera.position.distanceTo(target)
        const zoomFactor = 0.7
        const newDistance = Math.max(12, currentDistance * zoomFactor)
        const direction = new THREE.Vector3()
        direction.subVectors(camera.position, target).normalize()
        camera.position.copy(target).addScaledVector(direction, newDistance)
        controlsRef.current.update()
      }
    }, [])

    const zoomOut = useCallback(() => {
      if (controlsRef.current) {
        const camera = controlsRef.current.object as THREE.PerspectiveCamera
        const target = controlsRef.current.target
        const currentDistance = camera.position.distanceTo(target)
        const zoomFactor = 1.3
        const newDistance = Math.min(38, currentDistance * zoomFactor)
        const direction = new THREE.Vector3()
        direction.subVectors(camera.position, target).normalize()
        camera.position.copy(target).addScaledVector(direction, newDistance)
        controlsRef.current.update()
      }
    }, [])

    const resetView = useCallback(() => {
      if (controlsRef.current) {
        controlsRef.current.reset()
        // Reset ke initialYaw jika tersedia
        if (currentScene.initialYaw !== undefined) {
          const initialAzimuth = THREE.MathUtils.degToRad(currentScene.initialYaw)
          controlsRef.current.setAzimuthalAngle(initialAzimuth)
        }
        controlsRef.current.update()
      }
    }, [currentScene.initialYaw])

    const handleEditorClick = useCallback((yaw: number, pitch: number) => {
      setEditorClickedPoint({ yaw, pitch })
    }, [])

    const copySnippet = useCallback(() => {
      if (!editorClickedPoint) return
      const snippet = `{ to: "", label: "", yaw: ${editorClickedPoint.yaw.toFixed(1)}, pitch: ${editorClickedPoint.pitch.toFixed(1)} },`
      navigator.clipboard.writeText(snippet)
      alert("Snippet disalin ke clipboard!")
    }, [editorClickedPoint])

    useImperativeHandle(ref, () => ({
      zoomIn,
      zoomOut,
      resetView,
      toggleAutoRotate: handleAutoRotateToggle,
      isAutoRotating: autoRotate,
    }))

    useEffect(() => {
      const timer = setTimeout(() => setShowInstructions(false), 5000)
      return () => clearTimeout(timer)
    }, [])

    // Toggle mode editor
    useEffect(() => {
      const handleKeyPress = (e: KeyboardEvent) => {
        if (e.key === "e" && e.ctrlKey && import.meta.env.DEV) {
          setIsEditorMode((prev) => !prev)
        }
      }
      window.addEventListener("keydown", handleKeyPress)
      return () => window.removeEventListener("keydown", handleKeyPress)
    }, [])

    if (!webglAvailable) {
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-[#0b1f3f] p-4">
          <div className="max-w-md rounded-2xl bg-white/10 p-8 text-center text-white backdrop-blur-md">
            <h2 className="text-2xl font-bold mb-4">WebGL Tidak Tersedia</h2>
            <p className="mb-6 opacity-90">
              Browser Anda tidak mendukung WebGL yang diperlukan untuk tampilan panorama 360°.
            </p>
            <div className="grid gap-3">
              {scenes.map((scene) => (
                <div key={scene.id} className="rounded-xl bg-white/10 p-4 text-left">
                  <h3 className="font-semibold">{scene.name}</h3>
                  <p className="text-sm opacity-80">{scene.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )
    }

    return (
      <div className="fixed inset-0 h-dvh w-full bg-black">
        <Canvas
          className="absolute inset-0"
          dpr={[1, 2]}
          camera={{ fov: 75, position: [0, 0, 0.1] }}
        >
          <PanoramaContent
            currentScene={currentScene}
            onSceneChange={handleSceneChange}
            autoRotate={autoRotate}
            controlsRef={controlsRef}
            cameraRef={cameraRef}
            onCameraYawChange={(yaw) => setEditorYaw(yaw)}
            isEditorMode={isEditorMode}
            onEditorClick={handleEditorClick}
            showHotspots={showHotspots}
          />
        </Canvas>

        {isTransitioning && !prefersReducedMotion && (
          <div className="pointer-events-none absolute inset-0 bg-black transition-opacity duration-300" />
        )}

        {showInstructions && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50">
            <div className="rounded-2xl bg-white/10 p-6 text-center text-white backdrop-blur-md">
              <p className="text-lg font-semibold">Seret untuk memutar</p>
              <p className="text-sm opacity-90">Scroll/cubit untuk zoom</p>
            </div>
          </div>
        )}

        {/* UI mode editor */}
        {isEditorMode && import.meta.env.DEV && (
          <div className="pointer-events-none absolute top-4 right-4 rounded-2xl border-2 border-yellow-400 bg-yellow-400/20 p-4 text-yellow-300 backdrop-blur-md">
            <div className="pointer-events-auto mb-3 flex items-center justify-between gap-4">
              <span className="font-bold">⚡ MODE EDITOR</span>
              <button
                type="button"
                onClick={() => setIsEditorMode(false)}
                className="rounded-lg bg-red-500/20 px-3 py-1 text-sm font-semibold text-red-300 hover:bg-red-500/30"
              >
                Tutup
              </button>
            </div>
            <div className="space-y-2 text-sm">
              <p>Klik panorama untuk menempatkan hotspot</p>
              <p>Yaw: {editorYaw.toFixed(1)}°</p>
              {editorClickedPoint && (
                <>
                  <p>Pitch: {editorClickedPoint.pitch.toFixed(1)}°</p>
                  <button
                    type="button"
                    onClick={copySnippet}
                    className="pointer-events-auto mt-2 w-full rounded-lg bg-yellow-400/30 px-3 py-2 font-semibold hover:bg-yellow-400/40"
                  >
                    Salin Snippet
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    )
  },
)

PanoramaViewer.displayName = "PanoramaViewer"
