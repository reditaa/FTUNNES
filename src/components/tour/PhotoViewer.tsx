import { useState, useEffect, useRef, useCallback, useImperativeHandle, forwardRef } from "react"
import type { PhotoScene, PhotoHotspot } from "@/data/scenes"
import { PhotoHotspot as PhotoHotspotComponent } from "./PhotoHotspot"
import { cn } from "@/lib/utils"

export interface PhotoViewerRef {
  zoomIn: () => void
  zoomOut: () => void
  resetView: () => void
}

interface PhotoViewerProps {
  scene: PhotoScene
  onSceneChange: (sceneId: string) => void
  onEditorClick?: (x: number, y: number) => void
  isEditorMode?: boolean
}

export const PhotoViewer = forwardRef<PhotoViewerRef, PhotoViewerProps>(
  ({ scene, onSceneChange, onEditorClick, isEditorMode = false }, ref) => {
    const [zoom, setZoom] = useState(1)
    const [position, setPosition] = useState({ x: 0, y: 0 })
    const [isDragging, setIsDragging] = useState(false)
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
    const [showInstructions, setShowInstructions] = useState(true)
    const [isLoading, setIsLoading] = useState(true)
    const [prevSceneImage, setPrevSceneImage] = useState<string | null>(null)
    const [isTransitioning, setIsTransitioning] = useState(false)
    
    const containerRef = useRef<HTMLDivElement>(null)
    const imageRef = useRef<HTMLImageElement>(null)
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    // Reset when scene changes
    useEffect(() => {
      if (prevSceneImage !== scene.image) {
        setIsTransitioning(true)
        setPrevSceneImage(scene.image)
        setTimeout(() => setIsTransitioning(false), prefersReducedMotion ? 300 : 700)
      }
    }, [scene.image, prevSceneImage, prefersReducedMotion])

    // Handle image load
    const handleImageLoad = useCallback(() => {
      setIsLoading(false)
    }, [])

    // Handle image error
    const handleImageError = useCallback(() => {
      setIsLoading(false)
    }, [])

    // Zoom in
    const zoomIn = useCallback(() => {
      setZoom((prev) => Math.min(2, prev + 0.25))
    }, [])

    // Zoom out
    const zoomOut = useCallback(() => {
      setZoom((prev) => Math.max(1, prev - 0.25))
    }, [])

    // Reset view
    const resetView = useCallback(() => {
      setZoom(1)
      setPosition({ x: 0, y: 0 })
    }, [])

    useImperativeHandle(ref, () => ({
      zoomIn,
      zoomOut,
      resetView,
    }))

    // Calculate max position based on zoom
    const getMaxPosition = useCallback(() => {
      if (!containerRef.current || !imageRef.current) return { x: 0, y: 0 }
      
      const containerRect = containerRef.current.getBoundingClientRect()
      const imageRect = imageRef.current.getBoundingClientRect()
      
      const maxX = Math.max(0, (imageRect.width - containerRect.width) / 2)
      const maxY = Math.max(0, (imageRect.height - containerRect.height) / 2)
      
      return { x: maxX, y: maxY }
    }, [])

    // Handle mouse down
    const handleMouseDown = useCallback((e: React.MouseEvent) => {
      if (isEditorMode) return
      setIsDragging(true)
      setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y })
    }, [position, isEditorMode])

    // Handle mouse move
    const handleMouseMove = useCallback((e: React.MouseEvent) => {
      if (!isDragging || isEditorMode) return
      
      const newX = e.clientX - dragStart.x
      const newY = e.clientY - dragStart.y
      
      const maxPos = getMaxPosition()
      
      setPosition({
        x: Math.max(-maxPos.x, Math.min(maxPos.x, newX)),
        y: Math.max(-maxPos.y, Math.min(maxPos.y, newY)),
      })
    }, [isDragging, dragStart, getMaxPosition, isEditorMode])

    // Handle mouse up
    const handleMouseUp = useCallback(() => {
      setIsDragging(false)
    }, [])

    // Handle wheel zoom
    const handleWheel = useCallback((e: WheelEvent) => {
      e.preventDefault()
      const delta = e.deltaY > 0 ? -0.25 : 0.25
      setZoom((prev) => Math.max(1, Math.min(2, prev + delta)))
    }, [])

    // Add wheel listener
    useEffect(() => {
      const container = containerRef.current
      if (container) {
        container.addEventListener("wheel", handleWheel, { passive: false })
        return () => container.removeEventListener("wheel", handleWheel)
      }
    }, [handleWheel])

    // Handle click on photo for editor mode
    const handlePhotoClick = useCallback((e: React.MouseEvent) => {
      if (!isEditorMode || !onEditorClick || !imageRef.current) return
      
      const rect = imageRef.current.getBoundingClientRect()
      const x = ((e.clientX - rect.left) / rect.width) * 100
      const y = ((e.clientY - rect.top) / rect.height) * 100
      
      onEditorClick(x, y)
    }, [isEditorMode, onEditorClick])

    // Hide instructions after delay
    useEffect(() => {
      const timer = setTimeout(() => setShowInstructions(false), 5000)
      return () => clearTimeout(timer)
    }, [])

    // Escape key to reset view
    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          resetView()
        }
      }
      window.addEventListener("keydown", handleKeyDown)
      return () => window.removeEventListener("keydown", handleKeyDown)
    }, [resetView])

    // Calculate image transform
    const transformStyle = {
      transform: `translate(${position.x}px, ${position.y}px) scale(${zoom})`,
      transition: isDragging ? "none" : "transform 0.2s ease-out",
    }

    // Hotspot positions (transformed with the image)
    const getHotspotStyle = useCallback((hotspot: PhotoHotspot) => {
      return {
        left: `${hotspot.x}%`,
        top: `${hotspot.y}%`,
        transform: `rotate(${hotspot.rotate || 0}deg)`,
      }
    }, [])

    return (
      <div
        ref={containerRef}
        className="fixed inset-0 h-dvh w-screen overflow-hidden bg-black"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {/* Photo container */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            ref={imageRef}
            className={cn(
              "relative transition-transform duration-200",
              isTransitioning && !prefersReducedMotion && "scale-112 opacity-0"
            )}
            style={transformStyle}
          >
            <img
              src={scene.image}
              alt={scene.name}
              loading="eager"
              decoding="async"
              onLoad={handleImageLoad}
              onError={handleImageError}
              onClick={handlePhotoClick}
              className="max-w-none max-h-none object-cover"
              style={{
                width: "100vw",
                height: "100dvh",
                objectFit: "cover",
              }}
            />
            
            {/* Hotspots */}
            {scene.hotspots.map((hotspot, index) => (
              <div
                key={`${hotspot.to}-${index}`}
                className="absolute"
                style={getHotspotStyle(hotspot)}
              >
                <PhotoHotspotComponent
                  hotspot={hotspot}
                  onClick={() => onSceneChange(hotspot.to)}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Loading indicator */}
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black">
            <div className="text-white text-lg">Memuat...</div>
          </div>
        )}

        {/* Instructions overlay */}
        {showInstructions && !isEditorMode && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50">
            <div className="rounded-2xl bg-white/10 p-6 text-center text-white backdrop-blur-md">
              <p className="text-lg font-semibold">Seret untuk menggeser</p>
              <p className="text-sm opacity-90">Scroll/cubit untuk zoom</p>
              <p className="text-sm opacity-90">Klik panah untuk berpindah</p>
            </div>
          </div>
        )}

        {/* Editor mode click indicator (dev only) */}
        {import.meta.env.DEV && isEditorMode && (
          <div className="pointer-events-none absolute inset-0 cursor-crosshair" />
        )}
      </div>
    )
  }
)

PhotoViewer.displayName = "PhotoViewer"
