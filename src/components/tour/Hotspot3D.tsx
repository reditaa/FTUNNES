import { useCallback, useRef, useState } from "react"
import * as THREE from "three"
import { Html } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { ArrowRight } from "lucide-react"
import type { PanoramaHotspot } from "@/data/scenes"

interface Hotspot3DProps {
  hotspot: PanoramaHotspot
  onClick: () => void
}

export function Hotspot3D({ hotspot, onClick }: Hotspot3DProps) {
  const [isHovered, setIsHovered] = useState(false)
  const [blinkPhase, setBlinkPhase] = useState(0.5)
  const groupRef = useRef<THREE.Group>(null)
  const arrowRef = useRef<THREE.Mesh>(null)
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

  // Hitung posisi di lantai berdasarkan pitch
  const position = useCallback(() => {
    const phi = THREE.MathUtils.degToRad(90 - hotspot.pitch)
    const theta = THREE.MathUtils.degToRad(hotspot.yaw)

    // Hitung jarak dari tengah berdasarkan pitch (lebih dekat untuk pitch lebih tinggi)
    // Untuk penempatan di lantai, kita butuh nilai pitch negatif
    const floorHeight = -1.6 // Tinggi kamera dari lantai
    const pitchRad = THREE.MathUtils.degToRad(hotspot.pitch)
    const distance = Math.abs(Math.tan(-pitchRad)) * Math.abs(floorHeight)
    const clampedDistance = Math.max(2, Math.min(8, distance || 4))

    const x = clampedDistance * Math.sin(phi) * Math.cos(theta)
    const y = floorHeight
    const z = clampedDistance * Math.sin(phi) * Math.sin(theta)

    return [x, y, z] as [number, number, number]
  }, [hotspot.pitch, hotspot.yaw])

  // Rotasi untuk mengarah ke yaw hotspot
  const rotation = useCallback(() => {
    const yawRad = THREE.MathUtils.degToRad(hotspot.yaw)
    return [0, -yawRad, 0] as [number, number, number]
  }, [hotspot.yaw])

  // Buat bentuk chevron
  const createChevronShape = () => {
    const shape = new THREE.Shape()
    const width = 1.2
    const thickness = 0.18 * width
    const armLength = width * 0.5

    // Gambar chevron yang mengarah ke atas (akan diputar nanti)
    shape.moveTo(0, armLength)
    shape.lineTo(thickness / 2, armLength * 0.3)
    shape.lineTo(width / 2, -armLength * 0.5)
    shape.lineTo(width / 2 - thickness, -armLength * 0.5)
    shape.lineTo(0, 0)
    shape.lineTo(-(width / 2 - thickness), -armLength * 0.5)
    shape.lineTo(-width / 2, -armLength * 0.5)
    shape.lineTo(-thickness / 2, armLength * 0.3)
    shape.closePath()

    return shape
  }

  // Animasi panah
  useFrame(({ clock }) => {
    if (arrowRef.current && !prefersReducedMotion) {
      const time = clock.getElapsedTime()
      // Animasi kedip (seperti opacity via scale)
      const newBlinkPhase = (Math.sin(time * (2 * Math.PI / 1.2)) + 1) / 2 // 0 ke 1 selama 1.2s
      const scale = 1 + newBlinkPhase * 0.15 - 0.075 // 0.925 ke 1.075
      arrowRef.current.scale.setScalar(scale)
      setBlinkPhase(newBlinkPhase)

      // Gerakan maju-mundur sepanjang arah panah
      const movePhase = Math.sin(time * (2 * Math.PI / 1.2))
      const moveDistance = movePhase * 0.15
      const yawRad = THREE.MathUtils.degToRad(hotspot.yaw)
      arrowRef.current.position.x = Math.sin(yawRad) * moveDistance
      arrowRef.current.position.z = Math.cos(yawRad) * moveDistance
    }
  })

  return (
    <group ref={groupRef} position={position()} rotation={rotation()}>
      {/* Hitbox untuk sentuhan (lebih besar dari panah) */}
      <mesh
        onClick={(e) => {
          e.stopPropagation()
          onClick()
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          setIsHovered(true)
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          setIsHovered(false)
        }}
        position={[0, 0.5, 0]}
      >
        <planeGeometry args={[3, 3]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {/* Chevron sekunder (efek garis ganda) */}
      <mesh position={[0, 0.01, 0.05]} renderOrder={2}>
        <shapeGeometry args={[createChevronShape()]} />
        <meshBasicMaterial
          color="#ffffff"
          transparent
          opacity={0.35}
          depthTest={false}
          toneMapped={false}
        />
      </mesh>

      {/* Chevron panah utama */}
      <mesh
        ref={arrowRef}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={1}
        onClick={(e) => {
          e.stopPropagation()
          onClick()
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          setIsHovered(true)
        }}
        onPointerOut={(e) => {
          e.stopPropagation()
          setIsHovered(false)
        }}
      >
        <shapeGeometry args={[createChevronShape()]} />
        <meshBasicMaterial
          color="#ffffff"
          transparent
          opacity={isHovered ? 1 : prefersReducedMotion ? 1 : 0.55 + blinkPhase * 0.45}
          depthTest={false}
          toneMapped={false}
        />
      </mesh>

      {/* Bayangan di bawah panah */}
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <shapeGeometry args={[createChevronShape()]} />
        <meshBasicMaterial
          color="#000000"
          transparent
          opacity={0.3}
          depthTest={false}
          toneMapped={false}
        />
      </mesh>

      {/* Label saat hover */}
      <Html position={[0, 1.5, 0]} center distanceFactor={2} style={{ pointerEvents: "none" }}>
        <div
          className={`rounded-full border border-white/30 bg-slate-900/90 px-4 py-2 text-center text-white shadow-xl backdrop-blur-md transition-all ${
            isHovered ? "opacity-100 scale-110" : "opacity-0 scale-95"
          }`}
        >
          <p className="text-sm font-semibold flex items-center gap-1">
            <ArrowRight className="size-3" />
            {hotspot.label}
          </p>
        </div>
      </Html>
    </group>
  )
}
