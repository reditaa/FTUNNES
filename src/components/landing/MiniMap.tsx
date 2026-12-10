import { useState } from "react"
import { Link } from "react-router-dom"
import { Maximize2 } from "lucide-react"
import { heroMedia, type CampusArea } from "@/data/dummy"

type MiniMapProps = {
  activeArea: CampusArea
}

export function MiniMap({ activeArea }: MiniMapProps) {
  const [imgSrc, setImgSrc] = useState(heroMedia.minimapSrc)
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

  return (
    <aside
      aria-label="Minimap lokasi kampus"
      className="landing-enter landing-enter--5 absolute right-4 top-24 z-20 w-[132px] shrink-0 sm:bottom-6 sm:right-6 sm:top-auto sm:w-[190px] lg:right-10"
    >
      <div className="group relative h-[100px] w-full overflow-hidden rounded-2xl border border-white/70 bg-white/10 p-1 shadow-xl shadow-black/30 backdrop-blur-sm sm:h-[156px] sm:rounded-3xl sm:p-1.5">
        <div className="relative size-full overflow-hidden rounded-xl sm:rounded-2xl">
          <img
            src={imgSrc}
            alt={heroMedia.minimapAlt}
            loading="lazy"
            onError={() => {
              if (imgSrc !== heroMedia.minimapFallback) {
                setImgSrc(heroMedia.minimapFallback)
              }
            }}
              className="size-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/10"
          />

          {/* Titik biru berdenyut di posisi area aktif */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute"
            style={{
              left: activeArea.minimapPos.left,
              top: activeArea.minimapPos.top,
              transform: "translate(-50%, -50%)",
              transition: !prefersReducedMotion ? "left 500ms ease-out, top 500ms ease-out" : "none",
            }}
          >
            <span className="landing-marker-pulse absolute -inset-2 rounded-full bg-[var(--landing-accent)]/60" />
            <span className="relative block size-3 rounded-full border-2 border-white bg-[var(--landing-navy)] shadow-md" />
          </span>

          <Link
            to={`/tour?scene=${activeArea.id}`}
            aria-label="Perluas peta udara kampus"
            className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-lg border border-white/60 bg-[var(--landing-navy)]/80 text-white shadow-sm transition hover:bg-[var(--landing-navy)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-2 sm:top-2 sm:size-8"
          >
            <Maximize2 className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
      <span className="mt-2 inline-flex rounded-full border border-white/30 bg-[var(--landing-glass)] px-3 py-1 text-[10px] font-semibold tracking-wide text-white shadow-md backdrop-blur-md sm:text-[11px]">
        Peta Udara Kampus
      </span>
    </aside>
  )
}
