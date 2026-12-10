import { useState } from "react"
import { Link } from "react-router-dom"
import { Maximize2 } from "lucide-react"
import { heroMedia } from "@/data/dummy"

type MiniMapProps = {
  sceneId: string
}

export function MiniMap({ sceneId }: MiniMapProps) {
  const [imgSrc, setImgSrc] = useState(heroMedia.minimapSrc)

  return (
    <aside
      aria-label="Peta udara kampus"
      className="landing-map absolute right-4 top-[112px] z-30 w-[116px] sm:right-6 sm:top-28 sm:w-[190px] lg:right-10"
    >
      <p className="landing-mono landing-map-label">PETA UDARA</p>
      <div className="landing-map-frame relative aspect-[4/3] w-full overflow-hidden">
        <img
          src={imgSrc}
          alt={heroMedia.minimapAlt}
          loading="lazy"
          onError={() => {
            if (imgSrc !== heroMedia.minimapFallback) {
              setImgSrc(heroMedia.minimapFallback)
            }
          }}
          className="size-full object-cover"
        />
        <span aria-hidden="true" className="landing-map-corner landing-map-corner-tl" />
        <span aria-hidden="true" className="landing-map-corner landing-map-corner-tr" />
        <span aria-hidden="true" className="landing-map-corner landing-map-corner-bl" />
        <span aria-hidden="true" className="landing-map-corner landing-map-corner-br" />
        <Link
          to={`/tour?scene=${sceneId}`}
          aria-label="Perluas peta udara kampus"
          className="landing-map-expand"
        >
          <Maximize2 aria-hidden="true" />
        </Link>
      </div>
    </aside>
  )
}
