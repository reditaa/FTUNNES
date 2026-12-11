import { useEffect, useState } from "react"
import type { PhotoHotspot as PhotoHotspotType } from "@/data/scenes"
import { ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"

export type HotspotLabelPlacement =
  | "top"
  | "top-left"
  | "top-right"
  | "left"
  | "right"

interface PhotoHotspotProps {
  hotspot: PhotoHotspotType
  onClick: () => void
  isBackArrow?: boolean
  labelPlacement?: HotspotLabelPlacement
  showLabels?: boolean
  sceneKey?: string
}

export function PhotoHotspot({
  hotspot,
  onClick,
  isBackArrow = false,
  labelPlacement = "top",
  showLabels = true,
  sceneKey,
}: PhotoHotspotProps) {
  const [isHovered, setIsHovered] = useState(false)
  const [touchVisible, setTouchVisible] = useState(false)
  const [showPendingToast, setShowPendingToast] = useState(false)

  const isPending = Boolean(hotspot.pending && !hotspot.to)

  // On touch screens, briefly show non-back-arrow labels for 3 seconds on scene open
  useEffect(() => {
    if (isBackArrow || typeof window === "undefined") return
    const isTouch =
      window.matchMedia("(pointer: coarse)").matches ||
      navigator.maxTouchPoints > 0
    if (!isTouch) return

    const showId = requestAnimationFrame(() => setTouchVisible(true))
    const hideTimer = window.setTimeout(() => setTouchVisible(false), 3000)
    return () => {
      cancelAnimationFrame(showId)
      window.clearTimeout(hideTimer)
      setTouchVisible(false)
    }
  }, [isBackArrow, sceneKey, hotspot.to])

  useEffect(() => {
    if (!showPendingToast) return
    const timer = window.setTimeout(() => setShowPendingToast(false), 2000)
    return () => window.clearTimeout(timer)
  }, [showPendingToast])

  const scale = isHovered ? 1.15 : 1
  const showLabel =
    showLabels && (isHovered || (!isBackArrow && touchVisible))
  const mainColor = isHovered
    ? "var(--arrow-hover-color, #FFB02E)"
    : "var(--arrow-color, #FF8A00)"

  const placementClass: Record<HotspotLabelPlacement, string> = {
    top: "bottom-full left-1/2 -translate-x-1/2 mb-3",
    "top-right": "bottom-full left-0 mb-3",
    "top-left": "bottom-full right-0 mb-3",
    right: "left-full top-1/2 -translate-y-1/2 ml-3",
    left: "right-full top-1/2 -translate-y-1/2 mr-3",
  }

  return (
    <div className="relative flex size-16 items-center justify-center">
      {/* Hitbox unchanged (96x96px centered on arrow) */}
      <button
        type="button"
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation()
          if (isPending) {
            setShowPendingToast(true)
            return
          }
          onClick()
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsHovered(true)}
        onBlur={() => setIsHovered(false)}
        className="absolute left-1/2 top-1/2 z-10 size-24 -translate-x-1/2 -translate-y-1/2 cursor-pointer"
        aria-label={isPending ? `Ke ${hotspot.label} (segera hadir)` : `Ke ${hotspot.label}`}
        title={
          showLabels && isPending ? `${hotspot.label} (segera hadir)` : undefined
        }
      />

      {/* Orange glow pulse ring behind chevron (disabled in reduced motion) */}
      <span
        aria-hidden="true"
        className="animate-arrow-glow pointer-events-none absolute left-1/2 top-1/2 z-0 size-16 -translate-x-1/2 -translate-y-1/2 rounded-full max-sm:size-20"
        style={{
          background:
            "radial-gradient(circle, var(--arrow-glow, rgba(255,138,0,0.55)) 0%, transparent 70%)",
          boxShadow: "0 0 18px 4px var(--arrow-glow, rgba(255,138,0,0.55))",
        }}
      />

      {/* Only the chevron SVG container rotates; slightly larger (1.2x) on mobile */}
      <div
        className="pointer-events-none relative z-10 max-sm:scale-[1.2]"
        style={{ transform: `rotate(${hotspot.rotate || 0}deg)` }}
      >
        {/* Forward-backward subtle nudge along arrow direction */}
        <div className="animate-arrow-nudge">
          {/* 3D perspective container for the chevron */}
          <div
            className="relative transition-transform duration-200"
            style={{
              transform: `scale(${scale})`,
              perspective: "500px",
            }}
          >
            {/* Soft dark shadow underneath */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                transform: "translateY(8px)",
                filter: "blur(4px)",
              }}
            >
              <ChevronArrow
                fillColor="rgba(0, 0, 0, 0.42)"
                strokeColor="transparent"
                strokeWidth={0}
              />
            </div>

            {/* Secondary light-orange chevron behind (~40% opacity) */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                transform: "translateY(6px)",
              }}
            >
              <ChevronArrow
                fillColor="var(--arrow-secondary-color, rgba(255, 176, 46, 0.4))"
                strokeColor="transparent"
                strokeWidth={0}
              />
            </div>

            {/* Main orange chevron with crisp 2px outer white outline */}
            <div
              className={cn(
                "pointer-events-none relative",
                !isHovered && "animate-arrow-blink"
              )}
              style={{
                opacity: isHovered ? 1 : undefined,
                transform: "rotateX(60deg)",
                transformOrigin: "center center",
              }}
            >
              <ChevronArrow
                fillColor={mainColor}
                strokeColor="#ffffff"
                strokeWidth={4}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Upright (0deg) single-line label pill, always above glow (z-20) */}
      <div
        aria-hidden={!showLabel}
        className={cn(
          "pointer-events-none absolute z-20 whitespace-nowrap rounded-full border border-white/30 bg-slate-900/90 px-3.5 py-1.5 text-white shadow-xl backdrop-blur-md transition-all duration-200",
          !showLabels && "motion-reduce:transition-none",
          placementClass[labelPlacement],
          showLabel ? "opacity-100 scale-100" : "opacity-0 scale-95"
        )}
      >
        <p className="flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold sm:text-sm">
          <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{hotspot.label}</span>
        </p>
      </div>

      {/* Pending action toast (2s) */}
      {isPending && (
        <div
          aria-hidden={!showLabels}
          aria-live="polite"
          className={cn(
            "pointer-events-none absolute z-30 -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-950/95 px-3 py-1.5 text-center text-xs font-semibold text-white shadow-xl ring-1 ring-white/20 backdrop-blur-md transition-opacity duration-200",
            !showLabels && "motion-reduce:transition-none",
            showPendingToast ? "opacity-100" : "opacity-0"
          )}
        >
          Segera hadir: {hotspot.label}
        </div>
      )}
    </div>
  )
}

interface ChevronArrowProps {
  fillColor: string
  strokeColor: string
  strokeWidth: number
}

function ChevronArrow({
  fillColor,
  strokeColor,
  strokeWidth,
}: ChevronArrowProps) {
  return (
    <svg
      width="64"
      height="64"
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M32 8 L56 32 L48 40 L32 24 L16 40 L8 32 Z"
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        paintOrder="stroke fill"
      />
    </svg>
  )
}
