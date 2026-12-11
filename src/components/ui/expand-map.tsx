import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react"
import { Map, X } from "lucide-react"
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion"
import { cn } from "@/lib/utils"
import "./expand-map.css"

export const MAP_CLOSED_WIDTH = 240
export const MAP_CLOSED_HEIGHT = 140
export const MAP_EXPANDED_MAX_WIDTH = 640
export const MAP_EXPANDED_VIEWPORT_RATIO = 0.92
export const MAP_IMAGE_ASPECT_RATIO = 1419 / 1108

interface LocationMapProps {
  title?: string
  statusLabel?: string
  hint?: string
  imageSrc?: string
  imageAlt?: string
  className?: string
  style?: CSSProperties
  onExpandedChange?: (expanded: boolean) => void
}

export function LocationMap({
  title = "Denah Fakultas Teknik",
  statusLabel = "Peta",
  hint = "Klik untuk memperbesar",
  imageSrc = "/images/maps-ft.png",
  imageAlt = "Denah Fakultas Teknik UNNES",
  className,
  style,
  onExpandedChange,
}: LocationMapProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window === "undefined" ? MAP_EXPANDED_MAX_WIDTH : window.innerWidth
  )
  const [canTilt, setCanTilt] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const surfaceRef = useRef<HTMLButtonElement>(null)
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const rotateX = useTransform(mouseY, [-80, 80], [6, -6])
  const rotateY = useTransform(mouseX, [-80, 80], [-6, 6])
  const springRotateX = useSpring(rotateX, { stiffness: 300, damping: 30 })
  const springRotateY = useSpring(rotateY, { stiffness: 300, damping: 30 })
  const expandedWidth = Math.min(
    viewportWidth * MAP_EXPANDED_VIEWPORT_RATIO,
    MAP_EXPANDED_MAX_WIDTH
  )
  const expandedHeight = expandedWidth / MAP_IMAGE_ASPECT_RATIO

  useEffect(() => {
    const updateViewport = () => setViewportWidth(window.innerWidth)
    window.addEventListener("resize", updateViewport)
    return () => window.removeEventListener("resize", updateViewport)
  }, [])

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const touchInput = window.matchMedia("(hover: none), (pointer: coarse)")
    const updateTilt = () => {
      setPrefersReducedMotion(reducedMotion.matches)
      setCanTilt(!reducedMotion.matches && !touchInput.matches)
    }

    updateTilt()
    reducedMotion.addEventListener("change", updateTilt)
    touchInput.addEventListener("change", updateTilt)
    return () => {
      reducedMotion.removeEventListener("change", updateTilt)
      touchInput.removeEventListener("change", updateTilt)
    }
  }, [])

  const resetTilt = useCallback(() => {
    mouseX.set(0)
    mouseY.set(0)
  }, [mouseX, mouseY])

  const setExpanded = useCallback(
    (expanded: boolean) => {
      setIsExpanded(expanded)
      onExpandedChange?.(expanded)
      resetTilt()
    },
    [onExpandedChange, resetTilt]
  )

  const toggleExpanded = () => setExpanded(!isExpanded)

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (!canTilt || isExpanded) return
    const bounds = event.currentTarget.getBoundingClientRect()
    mouseX.set(event.clientX - (bounds.left + bounds.width / 2))
    mouseY.set(event.clientY - (bounds.top + bounds.height / 2))
  }

  useEffect(() => {
    if (!isExpanded) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setExpanded(false)
        requestAnimationFrame(() => surfaceRef.current?.focus())
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isExpanded, setExpanded])

  return (
    <motion.div
      className={cn(
        "landing-map-position",
        isExpanded && "landing-map-position-expanded",
        className
      )}
      style={{ ...style, perspective: 1000 }}
      animate={{
        width: isExpanded ? expandedWidth : MAP_CLOSED_WIDTH,
        height: isExpanded ? expandedHeight : MAP_CLOSED_HEIGHT,
      }}
      transition={
        prefersReducedMotion
          ? { duration: 0.01 }
          : { type: "spring", stiffness: 360, damping: 34 }
      }
    >
      <motion.div
        className="expand-map-card h-full w-full"
        style={{
          rotateX: canTilt && !isExpanded ? springRotateX : 0,
          rotateY: canTilt && !isExpanded ? springRotateY : 0,
          transformStyle: "preserve-3d",
        }}
        onMouseMove={handleMouseMove}
        onMouseLeave={resetTilt}
      >
        <button
          ref={surfaceRef}
          type="button"
          role="button"
          tabIndex={0}
          aria-expanded={isExpanded}
          aria-label={
            isExpanded ? `${title}. Klik untuk menutup peta.` : `${title}. ${hint}`
          }
          onClick={toggleExpanded}
          className="expand-map-toggle absolute inset-0 z-10 flex h-full w-full flex-col justify-between text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC107]"
        >
          {!isExpanded ? (
            <>
              <img
                src={imageSrc}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="expand-map-preview absolute inset-0 h-full w-full object-cover"
              />
              <div aria-hidden="true" className="expand-map-preview-scrim absolute inset-0" />
              <div className="relative flex w-full items-start justify-between gap-3 p-4">
                <Map aria-hidden="true" className="size-[18px] shrink-0 text-[#FFC107]" />
                <span className="expand-map-status">
                  <span aria-hidden="true" className="expand-map-status-dot" />
                  {statusLabel}
                </span>
              </div>
              <div className="relative space-y-1 p-4 pt-0">
                <span className="block text-sm font-semibold tracking-tight">{title}</span>
                <span className="block text-xs text-white/75">{hint}</span>
              </div>
            </>
          ) : (
            <img
              src={imageSrc}
              alt={imageAlt}
              draggable={false}
              className="h-full w-full object-contain"
            />
          )}
        </button>

        {isExpanded && (
          <button
            type="button"
            aria-label="Tutup peta"
            onClick={() => {
              setExpanded(false)
              requestAnimationFrame(() => surfaceRef.current?.focus())
            }}
            className="expand-map-close absolute right-3 top-3 z-20 flex size-9 items-center justify-center rounded-full text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC107] motion-reduce:transition-none"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        )}
      </motion.div>
    </motion.div>
  )
}
