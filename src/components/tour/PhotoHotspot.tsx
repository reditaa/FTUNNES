import { useState, useEffect } from "react"
import type { PhotoHotspot as PhotoHotspotType } from "@/data/scenes"
import { ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface PhotoHotspotProps {
  hotspot: PhotoHotspotType
  onClick: () => void
}

export function PhotoHotspot({ hotspot, onClick }: PhotoHotspotProps) {
  const [isHovered, setIsHovered] = useState(false)
  const [blinkPhase, setBlinkPhase] = useState(0.5)
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

  // Blink animation
  useEffect(() => {
    if (prefersReducedMotion) return

    const interval = setInterval(() => {
      const time = Date.now() / 1000
      const newBlinkPhase = (Math.sin(time * (2 * Math.PI / 1.2)) + 1) / 2 // 0 to 1 over 1.2s
      setBlinkPhase(newBlinkPhase)
    }, 16)

    return () => clearInterval(interval)
  }, [prefersReducedMotion])

  const opacity = isHovered ? 1 : prefersReducedMotion ? 1 : 0.55 + blinkPhase * 0.45
  const scale = isHovered ? 1.15 : 1

  return (
    <div className="relative">
      {/* Hitbox (larger than visual arrow for touch) */}
      <button
        type="button"
        onClick={onClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsHovered(true)}
        onBlur={() => setIsHovered(false)}
        className="absolute -left-8 -top-8 size-24 cursor-pointer"
        aria-label={`Ke ${hotspot.label}`}
      />

      {/* 3D perspective container for the chevron */}
      <div
        className={cn(
          "relative transition-transform duration-200",
          !prefersReducedMotion && "animate-pulse"
        )}
        style={{
          transform: `scale(${scale})`,
          perspective: "500px",
        }}
      >
        {/* Secondary chevron (double-line effect) */}
        <div
          className="absolute inset-0 opacity-35"
          style={{
            transform: "translateX(4px) translateY(4px)",
          }}
        >
          <ChevronArrow opacity={0.35} />
        </div>

        {/* Shadow */}
        <div
          className="absolute inset-0"
          style={{
            transform: "translateX(6px) translateY(6px)",
            filter: "blur(4px)",
          }}
        >
          <ChevronArrow color="#000000" opacity={0.3} />
        </div>

        {/* Main chevron */}
        <div
          className="relative"
          style={{
            opacity,
            transform: `rotateX(60deg)`,
            transformOrigin: "center center",
          }}
        >
          <ChevronArrow />
        </div>
      </div>

      {/* Label on hover */}
      <div
        className={cn(
          "absolute left-1/2 top-full mt-4 -translate-x-1/2 rounded-full border border-white/30 bg-slate-900/90 px-4 py-2 text-center text-white shadow-xl backdrop-blur-md transition-all",
          isHovered ? "opacity-100 scale-110" : "opacity-0 scale-95 pointer-events-none"
        )}
      >
        <p className="text-sm font-semibold flex items-center gap-1">
          <ArrowRight className="size-3" />
          {hotspot.label}
        </p>
      </div>
    </div>
  )
}

interface ChevronArrowProps {
  color?: string
  opacity?: number
}

function ChevronArrow({ color = "#ffffff", opacity = 1 }: ChevronArrowProps) {
  return (
    <svg
      width="64"
      height="64"
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ opacity }}
    >
      {/* Chevron shape */}
      <path
        d="M32 8 L56 32 L48 40 L32 24 L16 40 L8 32 Z"
        fill={color}
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}
