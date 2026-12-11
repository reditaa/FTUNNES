import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react"
import { createPortal } from "react-dom"
import { Map, X } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { cn } from "@/lib/utils"
import "./expand-map.css"

export const MAP_EXPANDED_MAX_WIDTH = 640
export const MAP_EXPANDED_VIEWPORT_RATIO = 0.92
export const MAP_EXPANDED_HEIGHT_RATIO = 0.86
export const MAP_IMAGE_ASPECT_RATIO = 1419 / 1108

interface LocationMapProps {
  title?: string
  imageSrc?: string
  imageAlt?: string
  className?: string
  style?: CSSProperties
}

interface ViewportSize {
  width: number
  height: number
}

interface Point {
  x: number
  y: number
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

export function LocationMap({
  title = "Denah Fakultas Teknik",
  imageSrc = "/image/maps-ft.png",
  imageAlt = "Denah Fakultas Teknik UNNES",
  className,
  style,
}: LocationMapProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [viewport, setViewport] = useState<ViewportSize>(() => ({
    width: typeof window === "undefined" ? MAP_EXPANDED_MAX_WIDTH : window.innerWidth,
    height: typeof window === "undefined" ? 768 : window.innerHeight,
  }))
  const [transformOrigin, setTransformOrigin] = useState<Point>({ x: 0, y: 0 })
  const triggerRef = useRef<HTMLButtonElement>(null)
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
        setIsOpen(false)
        return
      }
      if (event.key === "Tab") {
        event.preventDefault()
        closeRef.current?.focus()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => {
      cancelAnimationFrame(focusFrame)
      window.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = previousBodyOverflow
      document.documentElement.style.overflow = previousDocumentOverflow
    }
  }, [isOpen])

  const openMap = () => {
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
    setIsOpen(true)
  }

  const closeMap = () => setIsOpen(false)

  const handleBackdropClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) closeMap()
  }

  const modal =
    typeof document !== "undefined"
      ? createPortal(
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
                  <h2 id={titleId} className="location-map-title">
                    {title}
                  </h2>
                  <button
                    ref={closeRef}
                    type="button"
                    aria-label="Tutup peta"
                    onClick={closeMap}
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
      : null

  return (
    <>
      <div className={cn("location-map-trigger", className)} style={style}>
        <span aria-hidden="true" className="location-map-tooltip">
          Peta
        </span>
        <button
          ref={triggerRef}
          type="button"
          aria-label="Buka denah Fakultas Teknik"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          title="Buka denah Fakultas Teknik"
          onClick={openMap}
          className="location-map-trigger-button"
        >
          <Map aria-hidden="true" />
        </button>
      </div>
      {modal}
    </>
  )
}
