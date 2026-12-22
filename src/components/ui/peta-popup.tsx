import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type Ref,
  type RefObject,
} from "react"
import { createPortal } from "react-dom"
import { Map, MapPin, X } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { petaPins } from "@/data/petaTeks"
import { cn } from "@/lib/utils"
import "./peta-popup.css"

export const MAP_EXPANDED_MAX_WIDTH = 640
export const MAP_EXPANDED_VIEWPORT_RATIO = 0.92
export const MAP_EXPANDED_HEIGHT_RATIO = 0.86
export const MAP_IMAGE_ASPECT_RATIO = 1419 / 1108

type ViewportSize = {
  width: number
  height: number
}

type Point = {
  x: number
  y: number
}

type TombolPetaVariant = "landing" | "jalan" | "tour"
type TombolPetaSize = "landing" | "toolbar"

interface TombolPetaProps {
  variant: TombolPetaVariant
  size: TombolPetaSize
  buttonRef: Ref<HTMLButtonElement>
  isExpanded: boolean
  onClick: () => void
  className?: string
  style?: CSSProperties
}

interface PetaPopupProps {
  isOpen: boolean
  onClose: () => void
  triggerRef: RefObject<HTMLButtonElement | null>
  title: string
  imageSrc: string
  imageAlt: string
  currentSceneId?: string
  onSelectScene?: (sceneId: string) => void
}

function getMapSize({ width, height }: ViewportSize) {
  const maxWidthFromHeight =
    height * MAP_EXPANDED_HEIGHT_RATIO * MAP_IMAGE_ASPECT_RATIO
  const mapWidth = Math.min(
    width * MAP_EXPANDED_VIEWPORT_RATIO,
    MAP_EXPANDED_MAX_WIDTH,
    maxWidthFromHeight
  )

  return {
    width: mapWidth,
    height: mapWidth / MAP_IMAGE_ASPECT_RATIO,
  }
}

export function TombolPeta({
  variant,
  size,
  buttonRef,
  isExpanded,
  onClick,
  className,
  style,
}: TombolPetaProps) {
  const buttonClassName = {
    landing: "location-map-trigger-button--landing",
    jalan: "location-map-trigger-button--jalan",
    tour: "location-map-trigger-button--tour",
  }[variant]
  const sizeClassName =
    size === "landing"
      ? "location-map-trigger-button--size-landing"
      : "location-map-trigger-button--size-toolbar"
  const iconClassName = variant === "tour" ? "size-5" : "size-4"

  return (
    <span
      className={cn(
        "location-map-control",
        variant === "landing" && "location-map-control--landing",
        className
      )}
      style={style}
    >
      <span aria-hidden="true" className="location-map-tooltip">
        Peta
      </span>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Buka denah Fakultas Teknik"
        aria-haspopup="dialog"
        aria-expanded={isExpanded}
        title="Buka denah Fakultas Teknik"
        onClick={onClick}
        className={cn("location-map-trigger-button", sizeClassName, buttonClassName)}
      >
        <Map aria-hidden="true" className={iconClassName} />
      </button>
    </span>
  )
}

export function PetaPopup({
  isOpen,
  onClose,
  triggerRef,
  title,
  imageSrc,
  imageAlt,
  currentSceneId,
  onSelectScene,
}: PetaPopupProps) {
  const [viewport, setViewport] = useState<ViewportSize>(() => ({
    width: typeof window === "undefined" ? MAP_EXPANDED_MAX_WIDTH : window.innerWidth,
    height: typeof window === "undefined" ? 768 : window.innerHeight,
  }))
  const [transformOrigin, setTransformOrigin] = useState<Point>({ x: 0, y: 0 })
  const closeRef = useRef<HTMLButtonElement>(null)
  const wasOpenRef = useRef(false)
  const titleId = useId()
  const prefersReducedMotion = useReducedMotion()
  const mapSize = getMapSize(viewport)
  const duration = prefersReducedMotion ? 0 : 0.25

  useEffect(() => {
    const updateViewport = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight })
    }

    window.addEventListener("resize", updateViewport)
    return () => window.removeEventListener("resize", updateViewport)
  }, [])

  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current) {
        triggerRef.current?.focus()
        wasOpenRef.current = false
      }
      return
    }

    wasOpenRef.current = true
    const previousBodyOverflow = document.body.style.overflow
    const previousDocumentOverflow = document.documentElement.style.overflow
    document.body.style.overflow = "hidden"
    document.documentElement.style.overflow = "hidden"
    const focusFrame = requestAnimationFrame(() => closeRef.current?.focus())

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => {
      cancelAnimationFrame(focusFrame)
      window.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = previousBodyOverflow
      document.documentElement.style.overflow = previousDocumentOverflow
    }
  }, [isOpen, onClose, triggerRef])

  useEffect(() => {
    if (!isOpen) return

    const size = getMapSize({
      width: window.innerWidth,
      height: window.innerHeight,
    })
    const triggerBounds = triggerRef.current?.getBoundingClientRect()
    const panelLeft = (window.innerWidth - size.width) / 2
    const panelTop = (window.innerHeight - size.height) / 2
    const originX = triggerBounds
      ? triggerBounds.left + triggerBounds.width / 2 - panelLeft
      : size.width / 2
    const originY = triggerBounds
      ? triggerBounds.top + triggerBounds.height / 2 - panelTop
      : size.height / 2

    setTransformOrigin({
      x: Math.max(0, Math.min(size.width, originX)),
      y: Math.max(0, Math.min(size.height, originY)),
    })
  }, [isOpen, triggerRef])

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose()
  }

  if (typeof document === "undefined") return null

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="location-map-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration }}
          onClick={handleBackdropClick}
        >
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="location-map-panel"
            style={{
              width: mapSize.width,
              height: mapSize.height,
              transformOrigin: `${transformOrigin.x}px ${transformOrigin.y}px`,
            }}
            initial={{ opacity: 0, scale: 0.2 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.2 }}
            transition={{ duration, ease: "easeOut" }}
          >
            <img
              src={imageSrc}
              alt={imageAlt}
              draggable={false}
              className="location-map-image"
            />
            {onSelectScene && (
              <div className="pointer-events-none absolute inset-0 z-10">
                {petaPins.map((pin) => {
                  const isActive = pin.sceneId === currentSceneId
                  return (
                    <button
                      key={pin.sceneId}
                      type="button"
                      onClick={() => {
                        onSelectScene(pin.sceneId)
                        onClose()
                      }}
                      aria-label={`Pergi ke ${pin.label}${isActive ? " (lokasi saat ini)" : ""}`}
                      title={pin.label}
                      style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                      className={cn(
                        "group pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform hover:scale-125 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC107]",
                        isActive ? "z-20" : "z-10"
                      )}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 -m-1.5 animate-ping rounded-full bg-[#FFC107]/70 motion-reduce:hidden"
                        />
                      )}
                      <span
                        className={cn(
                          "relative flex size-4 items-center justify-center rounded-full border shadow-md sm:size-5",
                          isActive
                            ? "border-slate-950 bg-[#FFC107] text-slate-950"
                            : "border-white/80 bg-[#0b1f3f]/90 text-white hover:border-[#FFC107] hover:bg-[#1e6fe8]"
                        )}
                      >
                        <MapPin className="size-2.5 sm:size-3" aria-hidden="true" />
                      </span>
                      <span className="pointer-events-none absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md border border-white/15 bg-slate-950/90 px-2 py-0.5 text-[11px] font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                        {pin.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
            <h2 id={titleId} className="location-map-title">
              {title}
            </h2>
            <button
              ref={closeRef}
              type="button"
              aria-label="Tutup peta"
              onClick={onClose}
              className="location-map-close"
            >
              <X aria-hidden="true" />
            </button>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
