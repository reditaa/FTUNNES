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
      className="z-20 hidden shrink-0 sm:block sm:absolute sm:bottom-6 sm:right-6 lg:right-10"
    >
      <div className="group relative h-[180px] w-[200px] overflow-hidden rounded-3xl border border-white/30 bg-white p-1.5 shadow-2xl shadow-black/45">
        <div className="relative size-full overflow-hidden rounded-2xl">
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
            <span className="absolute -inset-2.5 rounded-full bg-[#1e6fe8]/45 animate-ping" />
            <span className="relative block size-3.5 rounded-full border-2 border-white bg-[#1e6fe8] shadow-md" />
          </span>

          {/* Ikon Maximize2 di pojok kanan atas */}
          <Link
            to={`/tour?scene=${activeArea.id}`}
            aria-label="Buka peta kampus layar penuh"
            className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-xl border border-slate-300 bg-white text-[#0b1f3f] transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <Maximize2 className="size-3.5" aria-hidden="true" />
          </Link>

          {/* Label dengan latar kaca agar tidak tumpang tindih */}
          <div className="pointer-events-none absolute bottom-2 left-2.5 rounded-lg bg-white/80 px-2 py-1 backdrop-blur-sm">
            <span className="text-[11px] font-semibold tracking-wide text-[#0b1f3f]">
              Peta Udara Kampus
            </span>
          </div>
        </div>
      </div>
    </aside>
  )
}
