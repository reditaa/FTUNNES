import { useEffect, useState, type CSSProperties } from "react"
import { Link } from "react-router-dom"
import { useNavigate } from "react-router-dom"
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
import { PetaPopup, TombolPeta } from "@/components/ui/peta-popup"
import { usePetaPopup } from "@/components/ui/use-peta-popup"
import { useMulaiTurSceneId } from "@/hooks/useSceneInfo"
import "./landing.css"

// Ubah angka ini untuk memindahkan peta.
const PETA_POSISI = {
  kanan: "clamp(16px, 3vw, 48px)",
  atas: "clamp(16px, 3vw, 48px)",
} as const

const petaPositionStyle: CSSProperties = {
  right: PETA_POSISI.kanan,
  top: PETA_POSISI.atas,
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
    window.matchMedia("(max-width: 639px), (max-height: 500px)").matches
  )
  const [savedProgress] = useState(() => getSavedJalanProgress())
  const { mulaiTurSceneId } = useMulaiTurSceneId(START_JALAN_SCENE_ID)
  const navigate = useNavigate()
  const petaPopup = usePetaPopup()
  const startSceneExists = jalanScenes.some((s) => s.id === mulaiTurSceneId)
  const effectiveStartId = startSceneExists ? mulaiTurSceneId : START_JALAN_SCENE_ID
  const resumableProgress =
    savedProgress && savedProgress.scene.id !== effectiveStartId
      ? savedProgress
      : null

  useEffect(() => {
    const query = window.matchMedia("(max-width: 639px), (max-height: 500px)")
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

      <TombolPeta
        variant="landing"
        size="landing"
        buttonRef={petaPopup.triggerRef}
        isExpanded={petaPopup.isOpen}
        onClick={petaPopup.open}
        style={petaPositionStyle}
      />
      <PetaPopup
        {...petaTeks}
        isOpen={petaPopup.isOpen}
        onClose={petaPopup.close}
        triggerRef={petaPopup.triggerRef}
        onSelectScene={(sceneId) => navigate(`/jalan?scene=${encodeURIComponent(sceneId)}`)}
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
            tileHeight={isSmall ? 32 : 26}
            aspectRatio={isSmall ? 4 / 3 : 16 / 9}
            gap={6}
            axis={72}
            curve={isSmall ? 60 : 80}
            fade={12}
          />
        </div>

        <nav aria-label="Navigasi tur" className="landing-actions">
          <Link
            to={
              effectiveStartId === START_JALAN_SCENE_ID
                ? "/jalan"
                : `/jalan?scene=${encodeURIComponent(effectiveStartId)}`
            }
            aria-label="Mulai Tur"
            className="landing-cta landing-cta-primary"
          >
            <Play aria-hidden="true" className="landing-cta-play" />
            <span>Mulai Tur</span>
          </Link>
          <Link
            to="/tour"
            aria-label="Jelajah Lokasi FT"
            className="landing-cta landing-cta-secondary"
          >
            <span>Jelajah Lokasi FT</span>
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
