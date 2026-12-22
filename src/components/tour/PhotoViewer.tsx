import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useImperativeHandle,
  forwardRef,
} from "react"
import {
  ArrowUpRight,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Info,
  Motorbike,
  X,
} from "lucide-react"
import type { PhotoScene, PhotoHotspot } from "@/data/scenes"
import type { JalanMarker } from "@/data/jalan"
import {
  PhotoHotspot as PhotoHotspotComponent,
  type HotspotLabelPlacement,
} from "./PhotoHotspot"
import { cn } from "@/lib/utils"

export interface PhotoViewerRef {
  zoomIn: () => void
  zoomOut: () => void
  resetView: () => void
}

interface PhotoViewerProps {
  scene: PhotoScene
  markers?: JalanMarker[]
  clampHotspotsMargin?: number
  showHotspots?: boolean
  showInformation?: boolean
  enableInstructions?: boolean
  onSceneChange: (sceneId: string) => void
  onEditorClick?: (x: number, y: number) => void
  isEditorMode?: boolean
  customImage?: string // Foto pengganti dari database
  waiting?: boolean
}

interface EdgeIndicator {
  key: string
  label: string
  to: string
  edge: "left" | "right" | "top" | "bottom"
  x: number
  y: number
}

const TRANSITION_CLEANUP_MS = 650

export const PhotoViewer = forwardRef<PhotoViewerRef, PhotoViewerProps>(
  (
    {
      scene: targetScene,
      markers: targetMarkers = [],
      clampHotspotsMargin,
      showHotspots = true,
      showInformation = true,
      enableInstructions = true,
      onSceneChange,
      onEditorClick,
      isEditorMode = false,
      customImage,
      waiting = false,
    },
    ref
  ) => {
    const [zoom, setZoom] = useState(1)
    const [position, setPosition] = useState({ x: 0, y: 0 })
    const [isDragging, setIsDragging] = useState(false)
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
    const [showInstructions, setShowInstructions] = useState(true)
    const [isInitialLoading, setIsInitialLoading] = useState(true)

    // Foto, panah, dan label baru ditampilkan bersamaan setelah foto siap
    const [shown, setShown] = useState({
      scene: targetScene,
      markers: targetMarkers,
      image: customImage || targetScene.image,
      src: customImage || targetScene.image,
    })
    const { scene, markers } = shown
    const targetImage = customImage || targetScene.image
    const isPending = targetScene !== scene || targetImage !== shown.image
    const [outgoingImage, setOutgoingImage] = useState<string | null>(null)
    const [edgeIndicators, setEdgeIndicators] = useState<EdgeIndicator[]>([])
    const [viewportSize, setViewportSize] = useState({
      width: typeof window !== "undefined" ? window.innerWidth : 1280,
      height: typeof window !== "undefined" ? window.innerHeight : 720,
    })

    const containerRef = useRef<HTMLDivElement>(null)
    const imageRef = useRef<HTMLDivElement>(null)
    const pinchStartDistRef = useRef<number | null>(null)
    const pinchStartZoomRef = useRef(1)

    useEffect(() => {
      if (waiting || !isPending) return

      let cancelled = false
      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches

      const show = () => {
        if (cancelled) return
        cancelled = true
        setZoom(1)
        setPosition({ x: 0, y: 0 })
        setOutgoingImage(
          prefersReducedMotion || targetImage === shown.image ? null : shown.src
        )
        setShown({
          scene: targetScene,
          markers: targetMarkers,
          image: targetImage,
          src: targetImage,
        })
      }

      const img = new Image()
      img.decoding = "async"
      img.src = targetImage
      img.decode().then(show, show)

      return () => {
        cancelled = true
      }
      // targetMarkers sengaja tidak dipantau: selalu berganti bersama scene
    }, [targetScene, targetImage, isPending, waiting, shown.image, shown.src, targetMarkers])

    // Fallback pembersihan foto lama jika onAnimationEnd tidak terpanggil
    useEffect(() => {
      if (!outgoingImage) return
      const timer = window.setTimeout(
        () => setOutgoingImage(null),
        TRANSITION_CLEANUP_MS
      )
      return () => window.clearTimeout(timer)
    }, [outgoingImage])

    const handleImageLoad = useCallback(() => {
      setIsInitialLoading(false)
    }, [])

    const handleImageError = useCallback(() => {
      setIsInitialLoading(false)
    }, [])

    const pindah = useCallback(
      (id: string) => {
        if (!isPending) onSceneChange(id)
      },
      [isPending, onSceneChange]
    )

    const zoomIn = useCallback(() => {
      setZoom((prev) => Math.min(2, Number((prev + 0.25).toFixed(2))))
    }, [])

    const zoomOut = useCallback(() => {
      setZoom((prev) => {
        const next = Math.max(1, Number((prev - 0.25).toFixed(2)))
        if (next === 1) setPosition({ x: 0, y: 0 })
        return next
      })
    }, [])

    const resetView = useCallback(() => {
      setZoom(1)
      setPosition({ x: 0, y: 0 })
    }, [])

    useImperativeHandle(ref, () => ({
      zoomIn,
      zoomOut,
      resetView,
    }))

    const getMaxPosition = useCallback((currentZoom: number) => {
      if (!containerRef.current) return { x: 0, y: 0 }
      const rect = containerRef.current.getBoundingClientRect()
      const maxX = Math.max(0, (rect.width * currentZoom - rect.width) / 2)
      const maxY = Math.max(0, (rect.height * currentZoom - rect.height) / 2)
      return { x: maxX, y: maxY }
    }, [])

    const clampPosition = useCallback(
      (x: number, y: number, currentZoom: number) => {
        const maxPos = getMaxPosition(currentZoom)
        return {
          x: Math.max(-maxPos.x, Math.min(maxPos.x, x)),
          y: Math.max(-maxPos.y, Math.min(maxPos.y, y)),
        }
      },
      [getMaxPosition]
    )

    // Pan mouse
    const handleMouseDown = useCallback(
      (e: React.MouseEvent) => {
        if (isEditorMode) return
        setIsDragging(true)
        setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y })
      },
      [position, isEditorMode]
    )

    const handleMouseMove = useCallback(
      (e: React.MouseEvent) => {
        if (!isDragging || isEditorMode) return
        setPosition(
          clampPosition(e.clientX - dragStart.x, e.clientY - dragStart.y, zoom)
        )
      },
      [isDragging, dragStart, clampPosition, zoom, isEditorMode]
    )

    const handleMouseUp = useCallback(() => {
      setIsDragging(false)
    }, [])

    // Pan sentuh & zoom cubit
    const handleTouchStart = useCallback(
      (e: React.TouchEvent) => {
        if (isEditorMode) return
        if (e.touches.length === 1) {
          const t = e.touches[0]
          setIsDragging(true)
          setDragStart({ x: t.clientX - position.x, y: t.clientY - position.y })
        } else if (e.touches.length === 2) {
          setIsDragging(false)
          const dx = e.touches[0].clientX - e.touches[1].clientX
          const dy = e.touches[0].clientY - e.touches[1].clientY
          pinchStartDistRef.current = Math.hypot(dx, dy)
          pinchStartZoomRef.current = zoom
        }
      },
      [isEditorMode, position, zoom]
    )

    const handleTouchMove = useCallback(
      (e: React.TouchEvent) => {
        if (isEditorMode) return
        if (e.touches.length === 1 && isDragging) {
          const t = e.touches[0]
          setPosition(
            clampPosition(t.clientX - dragStart.x, t.clientY - dragStart.y, zoom)
          )
        } else if (e.touches.length === 2 && pinchStartDistRef.current) {
          const dx = e.touches[0].clientX - e.touches[1].clientX
          const dy = e.touches[0].clientY - e.touches[1].clientY
          const dist = Math.hypot(dx, dy)
          const ratio = dist / pinchStartDistRef.current
          const nextZoom = Math.max(
            1,
            Math.min(2, Number((pinchStartZoomRef.current * ratio).toFixed(2)))
          )
          setZoom(nextZoom)
          setPosition((prev) => clampPosition(prev.x, prev.y, nextZoom))
        }
      },
      [isEditorMode, isDragging, dragStart, clampPosition, zoom]
    )

    const handleTouchEnd = useCallback(() => {
      setIsDragging(false)
      pinchStartDistRef.current = null
    }, [])

    // Zoom scroll
    const handleWheel = useCallback(
      (e: WheelEvent) => {
        e.preventDefault()
        const delta = e.deltaY > 0 ? -0.25 : 0.25
        setZoom((prev) => {
          const next = Math.max(1, Math.min(2, Number((prev + delta).toFixed(2))))
          setPosition((pos) => clampPosition(pos.x, pos.y, next))
          return next
        })
      },
      [clampPosition]
    )

    useEffect(() => {
      const container = containerRef.current
      if (!container) return
      container.addEventListener("wheel", handleWheel, { passive: false })
      return () => container.removeEventListener("wheel", handleWheel)
    }, [handleWheel])

    // Klik editor
    const handlePhotoClick = useCallback(
      (e: React.MouseEvent) => {
        if (!isEditorMode || !onEditorClick || !imageRef.current) return
        const rect = imageRef.current.getBoundingClientRect()
        const x = ((e.clientX - rect.left) / rect.width) * 100
        const y = ((e.clientY - rect.top) / rect.height) * 100
        onEditorClick(x, y)
      },
      [isEditorMode, onEditorClick]
    )

    // Sembunyikan petunjuk setelah jeda
    useEffect(() => {
      const timer = window.setTimeout(() => setShowInstructions(false), 7000)
      return () => window.clearTimeout(timer)
    }, [])

    // Tombol Escape untuk reset tampilan
    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") resetView()
      }
      window.addEventListener("keydown", handleKeyDown)
      return () => window.removeEventListener("keydown", handleKeyDown)
    }, [resetView])

    // Hitung indikator pinggir untuk hotspot di luar layar
    const updateEdgeIndicators = useCallback(() => {
      if (!showHotspots || clampHotspotsMargin !== undefined) {
        setEdgeIndicators([])
        return
      }

      const container = containerRef.current
      const imageEl = imageRef.current
      if (!container || !imageEl) return

      const cRect = container.getBoundingClientRect()
      const iRect = imageEl.getBoundingClientRect()
      const padX = 28
      const padTop = 76
      const padBottom = 28

      const nextIndicators: EdgeIndicator[] = []

      scene.hotspots
        .filter((hotspot) => Boolean(hotspot.to) || Boolean(hotspot.pending))
        .forEach((hotspot, idx) => {
        const sx = iRect.left + (hotspot.x / 100) * iRect.width
        const sy = iRect.top + (hotspot.y / 100) * iRect.height

        const outLeft = sx < cRect.left + padX
        const outRight = sx > cRect.right - padX
        const outTop = sy < cRect.top + padTop
        const outBottom = sy > cRect.bottom - padBottom

        if (!outLeft && !outRight && !outTop && !outBottom) return

        let edge: EdgeIndicator["edge"] = "left"
        if (outLeft) edge = "left"
        else if (outRight) edge = "right"
        else if (outTop) edge = "top"
        else edge = "bottom"

        nextIndicators.push({
          key: `${hotspot.to}-${idx}`,
          label: hotspot.label,
          to: hotspot.to,
          edge,
          x: Math.max(cRect.left + 72, Math.min(cRect.right - 72, sx)),
          y: Math.max(cRect.top + 84, Math.min(cRect.bottom - 36, sy)),
        })
      })

      setEdgeIndicators(nextIndicators)
    }, [scene.hotspots, showHotspots, clampHotspotsMargin])

    useEffect(() => {
      const container = containerRef.current
      if (!container) return
      const syncSize = () => {
        const rect = container.getBoundingClientRect()
        if (rect.width > 0 && rect.height > 0) {
          setViewportSize({ width: rect.width, height: rect.height })
        }
      }
      syncSize()
      const ro = new ResizeObserver(syncSize)
      ro.observe(container)
      window.addEventListener("resize", syncSize)
      return () => {
        ro.disconnect()
        window.removeEventListener("resize", syncSize)
      }
    }, [])

    useEffect(() => {
      if (!showHotspots || clampHotspotsMargin !== undefined) {
        setEdgeIndicators([])
        return
      }
      const id = requestAnimationFrame(updateEdgeIndicators)
      window.addEventListener("resize", updateEdgeIndicators)
      return () => {
        cancelAnimationFrame(id)
        window.removeEventListener("resize", updateEdgeIndicators)
      }
    }, [
      updateEdgeIndicators,
      zoom,
      position,
      scene.id,
      clampHotspotsMargin,
      showHotspots,
    ])

    const transformStyle = {
      transform: `translate(${position.x}px, ${position.y}px) scale(${zoom})`,
      transition: isDragging ? "none" : "transform 0.2s ease-out",
    }

    const getHotspotStyle = useCallback((hotspot: PhotoHotspot) => {
      return {
        left: `${hotspot.x}%`,
        top: `${hotspot.y}%`,
        transform: "translate(-50%, -50%)",
      }
    }, [])

    const isBackArrowHotspot = useCallback(
      (hotspot: PhotoHotspot) => {
        const rot = (((hotspot.rotate || 0) % 360) + 360) % 360
        const hasMatchingChip = markers.some((m) => m.to === hotspot.to)
        return (
          hasMatchingChip ||
          (rot >= 135 && rot <= 225) ||
          hotspot.label.toLowerCase().includes("kembali")
        )
      },
      [markers]
    )

    const getLabelPlacement = useCallback(
      (
        screenX: number,
        screenY: number,
        hotspot: PhotoHotspot
      ): HotspotLabelPlacement => {
        const { width } = viewportSize
        const hasMarkerAbove = markers.some(
          (m) =>
            Math.abs(m.x - hotspot.x) < 16 &&
            m.y < hotspot.y &&
            hotspot.y - m.y < 18
        )

        if (hasMarkerAbove || screenY < 130) {
          return screenX > width * 0.62 ? "left" : "right"
        }
        if (screenX < 150) return "top-right"
        if (screenX > width - 150) return "top-left"
        return "top"
      },
      [markers, viewportSize]
    )

    const getMarkerTransform = (x: number) => {
      if (x < 20) return "translate(0%, -50%)"
      if (x >= 75) return "translate(-100%, -50%)"
      return "translate(-50%, -50%)"
    }

    return (
      <div
        ref={containerRef}
        className="fixed inset-0 h-dvh w-full touch-none overflow-hidden bg-slate-950 select-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Container foto */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            ref={imageRef}
            className="relative"
            style={transformStyle}
          >
            {/* Foto lama membesar pelan di bawah foto baru */}
            {outgoingImage && (
              <img
                key={outgoingImage}
                src={outgoingImage}
                alt=""
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-0 z-0 max-w-none max-h-none object-cover motion-reduce:animate-none",
                  "animate-foto-lama-zoom-out"
                )}
                style={{ width: "100vw", height: "100dvh" }}
              />
            )}

            <img
              key={shown.src}
              src={shown.src}
              alt={scene.name}
              loading="eager"
              draggable={false}
              onLoad={handleImageLoad}
              onError={handleImageError}
              onAnimationEnd={() => setOutgoingImage(null)}
              onClick={handlePhotoClick}
              className={cn(
                "relative z-[1] max-w-none max-h-none object-cover motion-reduce:animate-none",
                outgoingImage && "animate-foto-baru-zoom-in"
              )}
              style={{ width: "100vw", height: "100dvh" }}
            />

            {/* Label / Chip Gedung */}
            <div
              key={`markers-${scene.id}`}
              className={cn(
                "pointer-events-none absolute inset-0 z-10 motion-reduce:animate-none",
                outgoingImage && "animate-elemen-masuk"
              )}
            >
              {markers.map((marker, index) => {
                const targetTo = marker.to
                const isClickable = Boolean(targetTo && targetTo !== scene.id)
                const isInfo = marker.kind === "info"
                const MarkerIcon = isInfo
                  ? Info
                  : marker.kind === "motor"
                    ? Motorbike
                    : Building2
                return (
                  <div
                    key={`${marker.label}-${index}`}
                    aria-hidden={!showInformation}
                    className={cn(
                      "pointer-events-auto absolute z-10 transition-opacity duration-200 motion-reduce:transition-none",
                      showInformation
                        ? "opacity-100"
                        : "pointer-events-none opacity-0"
                    )}
                    style={{
                      left: `${marker.x}%`,
                      top: `${marker.y}%`,
                      transform: getMarkerTransform(marker.x),
                    }}
                  >
                    {isClickable && targetTo ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          pindah(targetTo)
                        }}
                        aria-label={`Pindah ke ${marker.label}`}
                        disabled={!showInformation}
                        className="animate-float-slow group flex min-h-8 items-center gap-2 rounded-full border border-white/30 bg-slate-900/65 px-3 py-1.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md transition hover:border-[#1e6fe8] hover:bg-[#1e6fe8]/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-3.5 sm:text-sm"
                      >
                        <MarkerIcon className="size-3.5 shrink-0 text-sky-300 group-hover:text-white sm:size-4" aria-hidden="true" />
                        <span className="whitespace-nowrap">{marker.label}</span>
                        <ArrowUpRight className="size-3.5 shrink-0 text-white/75 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                      </button>
                    ) : (
                      <div
                        aria-label={`${isInfo ? "Informasi" : "Lokasi saat ini"}: ${marker.label}`}
                        className={cn(
                          "animate-float-slow flex items-center gap-2 rounded-full border bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md sm:px-3.5 sm:text-sm",
                          isInfo ? "border-sky-300/45" : "border-amber-300/45"
                        )}
                      >
                        <MarkerIcon
                          className={cn(
                            "size-3.5 shrink-0 sm:size-4",
                            isInfo ? "text-sky-300" : "text-amber-400"
                          )}
                          aria-hidden="true"
                        />
                        <span className="whitespace-nowrap">{marker.label}</span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Hotspots Panah (mode default /tour) */}
            {showHotspots &&
              clampHotspotsMargin === undefined && (
                <div
                  key={`hotspots-${scene.id}`}
                  className={cn(
                    "pointer-events-none absolute inset-0 z-10 motion-reduce:animate-none",
                    outgoingImage && "animate-elemen-masuk"
                  )}
                >
                  {scene.hotspots
                    .filter((hotspot) => Boolean(hotspot.to) || Boolean(hotspot.pending))
                    .map((hotspot, index) => {
                      const { width, height } = viewportSize
                      const screenX =
                        width / 2 + position.x + (hotspot.x / 100 - 0.5) * width * zoom
                      const screenY =
                        height / 2 + position.y + (hotspot.y / 100 - 0.5) * height * zoom
                      return (
                        <div
                          key={`${hotspot.to}-${index}`}
                          className="pointer-events-auto absolute z-10"
                          style={getHotspotStyle(hotspot)}
                        >
                          <PhotoHotspotComponent
                            hotspot={hotspot}
                            isBackArrow={isBackArrowHotspot(hotspot)}
                            labelPlacement={getLabelPlacement(screenX, screenY, hotspot)}
                            showLabels={showInformation}
                            sceneKey={scene.id}
                            onClick={() => pindah(hotspot.to)}
                          />
                        </div>
                      )
                    })}
                </div>
              )}
          </div>
        </div>

        {/* Hotspots Panah dijepit ke area terlihat (mode /jalan, lapisan paling atas) */}
        {showHotspots && clampHotspotsMargin !== undefined && (
          <div
            key={`clamped-hotspots-${scene.id}`}
            className={cn(
              "pointer-events-none fixed inset-0 z-30 motion-reduce:animate-none",
              outgoingImage && "animate-elemen-masuk"
            )}
          >
            {scene.hotspots
              .filter((hotspot) => Boolean(hotspot.to) || Boolean(hotspot.pending))
              .map((hotspot, index) => {
              const { width, height } = viewportSize
              const margin = clampHotspotsMargin
              const rawX =
                width / 2 + position.x + (hotspot.x / 100 - 0.5) * width * zoom
              const rawY =
                height / 2 + position.y + (hotspot.y / 100 - 0.5) * height * zoom
              const clampedX = Math.max(
                margin,
                Math.min(Math.max(margin, width - margin), rawX)
              )
              const clampedY = Math.max(
                margin,
                Math.min(Math.max(margin, height - margin), rawY)
              )

              return (
                <div
                  key={`${hotspot.to}-${index}`}
                  className="pointer-events-auto absolute z-30"
                  style={{
                    left: clampedX,
                    top: clampedY,
                    transform: "translate(-50%, -50%)",
                  }}
                >
                  <PhotoHotspotComponent
                    hotspot={hotspot}
                    isBackArrow={isBackArrowHotspot(hotspot)}
                    labelPlacement={getLabelPlacement(clampedX, clampedY, hotspot)}
                    showLabels={showInformation}
                    sceneKey={scene.id}
                    onClick={() => pindah(hotspot.to)}
                  />
                </div>
              )
            })}
          </div>
        )}

        {/* Indikator pinggir untuk hotspot di luar layar */}
        {showHotspots && edgeIndicators.map((ind) => {
          const posStyle: React.CSSProperties =
            ind.edge === "left"
              ? { left: 12, top: ind.y, transform: "translateY(-50%)" }
              : ind.edge === "right"
                ? { right: 12, top: ind.y, transform: "translateY(-50%)" }
                : ind.edge === "top"
                  ? { top: 76, left: ind.x, transform: "translateX(-50%)" }
                  : { bottom: 16, left: ind.x, transform: "translateX(-50%)" }

          return (
            <button
              key={ind.key}
              type="button"
              onClick={() => pindah(ind.to)}
              style={posStyle}
              aria-label={`Arah ke ${ind.label}`}
              className="fixed z-20 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-white shadow-xl backdrop-blur-md transition hover:bg-[#1e6fe8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {ind.edge === "left" && <ChevronLeft className="size-4" aria-hidden="true" />}
              {ind.edge === "top" && <ChevronUp className="size-4" aria-hidden="true" />}
              {ind.edge === "bottom" && <ChevronDown className="size-4" aria-hidden="true" />}
              {showInformation && (
                <span className="max-w-[140px] truncate">{ind.label}</span>
              )}
              {ind.edge === "right" && <ChevronRight className="size-4" aria-hidden="true" />}
            </button>
          )
        })}

        {/* Indikator loading awal saja */}
        {isInitialLoading && !outgoingImage && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-slate-950/70">
            <div className="rounded-full border border-white/15 bg-slate-900/80 px-5 py-2.5 text-sm font-medium text-white backdrop-blur-md">
              Memuat foto lokasi...
            </div>
          </div>
        )}

        {/* Overlay petunjuk */}
        {enableInstructions && showInstructions && !isEditorMode && (
          <div
            aria-hidden={!showInformation}
            className={cn(
              "pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-4 transition-opacity duration-200 motion-reduce:transition-none",
              showInformation ? "opacity-100" : "opacity-0"
            )}
          >
            <div
              role="group"
              aria-label="Petunjuk penggunaan"
              className="pointer-events-none relative max-w-md rounded-2xl border border-white/15 bg-slate-900/80 px-6 py-4 pr-12 text-center text-white shadow-2xl backdrop-blur-md"
            >
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                aria-label="Tutup petunjuk"
                tabIndex={showInformation ? undefined : -1}
                disabled={!showInformation}
                className="pointer-events-auto absolute right-2 top-2 flex size-9 items-center justify-center rounded-full text-white/75 transition hover:bg-white/15 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
              <p className="text-sm font-semibold sm:text-base">
                Seret foto untuk melihat sekeliling; cubit atau gunakan tombol
                untuk memperbesar.
              </p>
              <p className="mt-1 text-xs text-white/80 sm:text-sm">
                {showHotspots
                  ? "Ikuti panah oranye atau label lokasi untuk berpindah."
                  : "Pilih lokasi dari daftar scene untuk berpindah."}
              </p>
            </div>
          </div>
        )}

        {/* Indikator klik mode editor (hanya dev) */}
        {import.meta.env.DEV && isEditorMode && (
          <div className="pointer-events-none absolute inset-0 cursor-crosshair" />
        )}
      </div>
    )
  }
)

PhotoViewer.displayName = "PhotoViewer"