import { useEffect, useState, type CSSProperties } from "react"
import { Link } from "react-router-dom"
import { Play } from "lucide-react"
import {
  START_JALAN_SCENE_ID,
  jalanScenes,
  type JalanScene,
} from "@/data/jalan"
import { getSavedJalanProgress } from "@/data/jalanProgress"
import { petaTeks } from "@/data/petaTeks"
import {
  TiltedGridHero,
  type TiltedGridImage,
} from "@/components/ui/tilted-grid-hero"
import { LocationMap } from "@/components/ui/expand-map"
import "./landing.css"

type PetaPositionStyle = CSSProperties & {
  [key: `--peta-${string}`]: string
}

// Ubah angka ini untuk memindahkan peta.
const PETA_POSISI = {
  kanan: "clamp(16px, 3vw, 48px)",
  bawah: "clamp(16px, 2vh, 32px)",
  atasLayarPendek: "clamp(16px, 2vh, 24px)",
  tengahPonsel: "50%",
  transformPonsel: "translateX(-50%)",
} as const

const petaPositionStyle: PetaPositionStyle = {
  right: PETA_POSISI.kanan,
  bottom: PETA_POSISI.bawah,
  "--peta-short-top": PETA_POSISI.atasLayarPendek,
  "--peta-mobile-left": PETA_POSISI.tengahPonsel,
  "--peta-mobile-transform": PETA_POSISI.transformPonsel,
  "--peta-bottom": PETA_POSISI.bawah,
}

const TILTED_GRID_SCENE_IDS = [
  "gde1",
  "gde2",
  "gde3",
  "gde4",
  "gde5",
  "gde6",
  "gde7",
  "gde8",
  "gde9",
  "gde10",
  "gde11",
  "gde12",
  "masjid-arahdekanat",
  "gdpkm",
  "gddekanat",
  "gdpenghubunge3-e12",
]

function getJalanScene(id: string): JalanScene {
  const scene = jalanScenes.find((item) => item.id === id)
  if (!scene) {
    throw new Error(`Landing hero references missing scene "${id}"`)
  }
  return scene
}

const gateScene = getJalanScene("gapuraftdepan")
const tiltedGridImages: TiltedGridImage[] = TILTED_GRID_SCENE_IDS.map((id) => {
  const scene = getJalanScene(id)
  return {
    src: `/tour/hero/${scene.id}.jpg`,
    alt: scene.name,
  }
})

export function Hero() {
  const [isSmall, setIsSmall] = useState(() =>
    window.matchMedia("(max-width: 639px)").matches
  )
  const [isPetaExpanded, setIsPetaExpanded] = useState(false)
  const [savedProgress] = useState(() => getSavedJalanProgress())
  const resumableProgress =
    savedProgress && savedProgress.scene.id !== START_JALAN_SCENE_ID
      ? savedProgress
      : null

  useEffect(() => {
    const query = window.matchMedia("(max-width: 639px)")
    const updateSize = () => setIsSmall(query.matches)
    query.addEventListener("change", updateSize)
    return () => query.removeEventListener("change", updateSize)
  }, [])

  return (
    <section
      id="beranda"
      aria-label="Virtual Tour Fakultas Teknik UNNES"
      className="landing-hero"
    >
      <div aria-hidden="true" className="landing-hero-placeholder" />
      <img
        src={gateScene.image}
        alt=""
        aria-hidden="true"
        className="landing-hero-background"
        fetchPriority="high"
      />
      <div aria-hidden="true" className="landing-hero-scrim" />
      <div aria-hidden="true" className="landing-hero-bottom-scrim" />

      <LocationMap
        {...petaTeks}
        className={isPetaExpanded ? "landing-map-position-expanded" : ""}
        style={petaPositionStyle}
        onExpandedChange={setIsPetaExpanded}
      />

      <div className="landing-content">
        <h1 className="landing-title">
          Virtual Tour <span>FT UNNES</span>
        </h1>

        <div className="landing-gallery">
          <TiltedGridHero
            images={tiltedGridImages}
            className="h-full w-full"
            speed={4}
            tileHeight={isSmall ? 22 : 26}
            aspectRatio={16 / 9}
            gap={6}
            axis={66}
            curve={80}
            fade={12}
          />
        </div>

        <nav aria-label="Navigasi tur" className="landing-actions">
          <Link
            to="/jalan"
            aria-label="Mulai Tur"
            className="landing-cta landing-cta-primary"
          >
            <Play aria-hidden="true" className="landing-cta-play" />
            <span>Mulai Tur</span>
          </Link>
          <Link
            to="/tour"
            aria-label="Jelajah Scene FT"
            className="landing-cta landing-cta-secondary"
          >
            <span>Jelajah Scene FT</span>
          </Link>
        </nav>

        {resumableProgress && (
          <Link
            to={`/jalan?scene=${encodeURIComponent(resumableProgress.scene.id)}`}
            state={{
              jalanHistory: resumableProgress.history,
              journeyStep: resumableProgress.step,
              resumedFromSavedProgress: true,
            }}
            aria-label={`Lanjutkan tur dari ${resumableProgress.scene.name}`}
            className="landing-resume"
          >
            Lanjutkan dari {resumableProgress.scene.name}
          </Link>
        )}
      </div>
    </section>
  )
}
