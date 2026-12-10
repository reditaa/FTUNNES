import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type SyntheticEvent,
  type TransitionEvent,
} from "react"
import { Link } from "react-router-dom"
import { ArrowRight } from "lucide-react"
import { jalanScenes, type JalanScene } from "@/data/jalan"
import { MiniMap } from "@/components/landing/MiniMap"
import "./landing.css"

const HERO_SCENE_IDS = ["gapuraftdepan", "gddekanat", "gdmagister", "gde1"]
const ROUTE_SCENE_IDS = [
  "gapuraftdepan",
  "masjid-arahdekanat",
  "arahgddekanat-e5",
  "gdpenghubunge3-e12",
  "gde3",
  "arahgddekanat-2",
]
const ROUTE_LABELS = [
  "GAPURA",
  "MASJID",
  "DEKANAT / E5",
  "PENGHUBUNG",
  "GEDUNG E3",
  "DEKANAT (2)",
]

function getJalanScene(id: string): JalanScene {
  const scene = jalanScenes.find((item) => item.id === id)
  if (!scene) {
    throw new Error(`Landing route references missing /jalan scene "${id}"`)
  }
  return scene
}

const heroScenes = HERO_SCENE_IDS.map(getJalanScene)
const mobileHeroScene = getJalanScene("gdmagister")
const routeScenes = ROUTE_SCENE_IDS.map(getJalanScene)

export function Hero() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [nextIndex, setNextIndex] = useState<number | null>(null)
  const [nextLoaded, setNextLoaded] = useState(false)
  const [isCompact, setIsCompact] = useState(() =>
    window.matchMedia("(max-width: 639px)").matches
  )
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
  const activeIndexRef = useRef(0)
  const pendingIndexRef = useRef<number | null>(null)

  useEffect(() => {
    const compactQuery = window.matchMedia("(max-width: 639px)")
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    const updatePreferences = () => {
      setIsCompact(compactQuery.matches)
      setPrefersReducedMotion(reducedMotionQuery.matches)
      if (reducedMotionQuery.matches && pendingIndexRef.current !== null) {
        const next = pendingIndexRef.current
        activeIndexRef.current = next
        pendingIndexRef.current = null
        setActiveIndex(next)
        setNextIndex(null)
        setNextLoaded(false)
      }
    }

    compactQuery.addEventListener("change", updatePreferences)
    reducedMotionQuery.addEventListener("change", updatePreferences)
    return () => {
      compactQuery.removeEventListener("change", updatePreferences)
      reducedMotionQuery.removeEventListener("change", updatePreferences)
    }
  }, [])

  useEffect(() => {
    heroScenes.forEach((scene) => {
      const image = new Image()
      image.src = scene.image
    })
  }, [])

  useEffect(() => {
    if (isCompact || prefersReducedMotion) return

    const intervalId = window.setInterval(() => {
      if (pendingIndexRef.current !== null) return
      const next = (activeIndexRef.current + 1) % heroScenes.length
      pendingIndexRef.current = next
      setNextLoaded(false)
      setNextIndex(next)
    }, 7800)

    return () => window.clearInterval(intervalId)
  }, [isCompact, prefersReducedMotion])

  const activeScene = isCompact ? mobileHeroScene : heroScenes[activeIndex]

  const prepareNextFade = () => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (pendingIndexRef.current !== null) setNextLoaded(true)
      })
    })
  }

  const finishCrossFade = (event: TransitionEvent<HTMLImageElement>) => {
    if (event.propertyName !== "opacity" || !nextLoaded || nextIndex === null) return
    activeIndexRef.current = nextIndex
    pendingIndexRef.current = null
    setActiveIndex(nextIndex)
    setNextIndex(null)
    setNextLoaded(false)
  }

  const retryWithThumbnail = (
    event: SyntheticEvent<HTMLImageElement>,
    scene: JalanScene
  ) => {
    const image = event.currentTarget
    if (!image.src.endsWith(scene.thumb)) {
      image.src = scene.thumb
    } else {
      image.style.visibility = "hidden"
    }
  }

  return (
    <section
      id="beranda"
      aria-label="Halaman utama tur virtual Fakultas Teknik UNNES"
      className="landing-hero relative min-h-screen min-h-[100svh] w-full overflow-hidden"
    >
      <div aria-hidden="true" className="landing-photo-placeholder absolute inset-0" />

      <div className="absolute inset-0 hidden sm:block">
        <img
          src={heroScenes[activeIndex].image}
          alt={`${heroScenes[activeIndex].name}: ${heroScenes[activeIndex].description}`}
          onError={(event) => retryWithThumbnail(event, heroScenes[activeIndex])}
          className="landing-photo-image landing-photo-current"
          loading="eager"
          decoding="async"
        />
        {nextIndex !== null && (
          <img
            src={heroScenes[nextIndex].image}
            alt={`${heroScenes[nextIndex].name}: ${heroScenes[nextIndex].description}`}
            onLoad={prepareNextFade}
            onError={(event) => retryWithThumbnail(event, heroScenes[nextIndex])}
            onTransitionEnd={finishCrossFade}
            className={`landing-photo-image landing-photo-next${nextLoaded ? " is-ready" : ""}`}
            loading="eager"
            decoding="async"
          />
        )}
      </div>

      <img
        src={mobileHeroScene.thumb}
        alt={`${mobileHeroScene.name}: ${mobileHeroScene.description}`}
        onError={(event) => retryWithThumbnail(event, mobileHeroScene)}
        className="landing-photo-image landing-photo-mobile sm:hidden"
        loading="eager"
        decoding="async"
      />

      <div aria-hidden="true" className="landing-photo-grid absolute inset-0" />

      <div aria-hidden="true" className="landing-corners pointer-events-none absolute inset-0">
        <span className="landing-corner landing-corner-top-left" />
        <span className="landing-corner landing-corner-top-right" />
        <span className="landing-corner landing-corner-bottom-left" />
        <span className="landing-corner landing-corner-bottom-right" />
      </div>

      <div
        aria-hidden="true"
        className="landing-annotation landing-mono absolute z-10 flex items-center"
      >
        <span className="landing-annotation-line" />
        <span className="landing-annotation-point" />
        <span className="landing-annotation-label">{activeScene.name.toUpperCase()}</span>
      </div>

      <div className="landing-copy absolute z-20">
        <h1 className="landing-display landing-title landing-enter landing-enter-title">
          <span>Berjalan di Fakultas</span>
          <span>
            Teknik, <em>dari gerbang</em>
          </span>
          <span>sampai ke gedung.</span>
        </h1>

        <p className="landing-description landing-enter landing-enter-description">
          Ikuti jalan kampus lewat foto, atau loncat langsung ke gedung yang kamu cari.
        </p>

        <div className="landing-ctas landing-enter landing-enter-ctas">
          <Link
            to="/jalan"
            aria-label="Mulai Tur, buka tur jalan kaki Fakultas Teknik"
            className="landing-cta landing-cta-primary group"
          >
            <span className="landing-cta-label">Mulai Tur</span>
            <ArrowRight className="landing-cta-arrow" aria-hidden="true" />
          </Link>
          <Link
            to="/tour"
            aria-label="Jelajah Scene FT, buka semua scene tur"
            className="landing-cta landing-cta-secondary group"
          >
            <span className="landing-cta-label">Jelajah Scene FT</span>
            <ArrowRight className="landing-cta-arrow" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <aside
        aria-label={`Jalur pilihan, ${jalanScenes.length} scene tersedia`}
        className="landing-route-strip landing-enter landing-enter-route absolute z-20"
      >
        <div className="landing-route-heading landing-mono">
          <span>JALUR PILIHAN</span>
          <span>{jalanScenes.length} SCENE</span>
        </div>
        <div className="landing-route-items">
          {routeScenes.map((scene, index) => (
            <Fragment key={scene.id}>
              <Link
                to={`/jalan?scene=${scene.id}`}
                aria-label={`Scene ${String(index + 1).padStart(2, "0")}: ${scene.name}`}
                className="landing-route-stop"
              >
                <img
                  src={scene.thumb}
                  alt={`Foto ${scene.name}`}
                  loading="lazy"
                  decoding="async"
                  className="landing-route-thumbnail"
                />
                <span className="landing-mono landing-route-label">
                  {String(index + 1).padStart(2, "0")} {ROUTE_LABELS[index]}
                </span>
              </Link>
              {index < routeScenes.length - 1 && (
                <span className="landing-route-connector" aria-hidden="true">
                  <ArrowRight className="landing-route-arrow" />
                </span>
              )}
            </Fragment>
          ))}
        </div>
      </aside>

      <MiniMap sceneId={activeScene.id} />

      <p className="landing-title-block landing-mono absolute z-20">
        FT UNNES - Virtual Tour - 2026
      </p>
    </section>
  )
}
