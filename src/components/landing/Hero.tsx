import { useCallback, useEffect, useRef, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { ChevronRight, MapPin, Play } from "lucide-react"
import { areas, heroMedia } from "@/data/dummy"
import { scenes } from "@/data/scenes"
import { FloatingAreaGallery } from "@/components/landing/FloatingAreaGallery"
import { MiniMap } from "@/components/landing/MiniMap"
import { cn } from "@/lib/utils"

export function Hero() {
  const [searchParams] = useSearchParams()
  const [activeAreaId, setActiveAreaId] = useState(() => {
    const sceneParam = searchParams.get("scene")
    const validArea = areas.find((a) => a.id === sceneParam)
    return validArea?.id || areas[0].id
  })
  const [bgImages, setBgImages] = useState({
    current: areas[0].heroImage,
    next: null as string | null,
  })
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [isNextImageLoaded, setIsNextImageLoaded] = useState(false)
  const transitionTimeoutRef = useRef<number | null>(null)
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

  const activeArea = areas.find((a) => a.id === activeAreaId) || areas[0]

  useEffect(() => {
    areas.forEach((area) => {
      const img = new Image()
      img.src = area.heroImage
    })
    return () => {
      if (transitionTimeoutRef.current !== null) {
        window.clearTimeout(transitionTimeoutRef.current)
      }
    }
  }, [])

  const handleAreaChange = useCallback((areaId: string) => {
    if (areaId === activeAreaId) return

    const newArea = areas.find((a) => a.id === areaId)
    if (!newArea) return

    if (transitionTimeoutRef.current !== null) {
      window.clearTimeout(transitionTimeoutRef.current)
      transitionTimeoutRef.current = null
    }
    setIsTransitioning(true)
    setIsNextImageLoaded(false)
    setBgImages((current) => ({ current: current.current, next: newArea.heroImage }))
    setActiveAreaId(areaId)
  }, [activeAreaId])

  return (
    <section
      id="beranda"
      aria-label="Halaman utama tur virtual kampus"
      className="relative flex min-h-screen min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[var(--landing-navy)]"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={bgImages.current}
          alt={heroMedia.backgroundAlt}
          loading="eager"
          decoding="async"
          onError={() => {
            if (bgImages.current !== heroMedia.backgroundFallback) {
              setBgImages({ current: heroMedia.backgroundFallback, next: null })
            }
          }}
          className={cn(
            "size-full object-cover object-center",
            !prefersReducedMotion && "transition-opacity duration-700 ease-in-out",
            isTransitioning && isNextImageLoaded && "opacity-0"
          )}
        />
        {bgImages.next && (
          <img
            src={bgImages.next}
            alt={heroMedia.backgroundAlt}
            onLoad={() => {
              if (!isTransitioning) return
              const nextImage = bgImages.next
              if (!nextImage) return
              setIsNextImageLoaded(true)
              if (prefersReducedMotion) {
                setBgImages({ current: nextImage, next: null })
                setIsTransitioning(false)
                setIsNextImageLoaded(false)
                return
              }
              transitionTimeoutRef.current = window.setTimeout(() => {
                setBgImages({ current: nextImage, next: null })
                setIsTransitioning(false)
                setIsNextImageLoaded(false)
                transitionTimeoutRef.current = null
              }, 700)
            }}
            onError={() => {
              if (transitionTimeoutRef.current !== null) {
                window.clearTimeout(transitionTimeoutRef.current)
                transitionTimeoutRef.current = null
              }
              setBgImages({ current: heroMedia.backgroundFallback, next: null })
              setIsTransitioning(false)
              setIsNextImageLoaded(false)
            }}
            className={cn(
              "absolute inset-0 size-full object-cover object-center",
              !prefersReducedMotion && "transition-opacity duration-700 ease-in-out",
              isTransitioning && isNextImageLoaded ? "opacity-100" : "opacity-0"
            )}
          />
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,20,43,.76)_0%,rgba(7,20,43,.44)_37%,rgba(7,20,43,.08)_76%,transparent_100%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[78%] bg-[linear-gradient(0deg,rgba(7,20,43,.88)_0%,rgba(7,20,43,.54)_37%,transparent_100%)]"
        />
      </div>

      <div className="pointer-events-none absolute inset-0 z-10">
        <div
          style={{
            left: activeArea.marker.left,
            top: activeArea.marker.top,
            transition: !prefersReducedMotion ? "left 500ms ease-out, top 500ms ease-out" : "none",
          }}
          className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
        >
          <Link
            to={`/tour?scene=${activeArea.id}`}
            className="group relative flex size-11 items-center justify-center rounded-full border-2 border-white bg-[var(--landing-navy)] text-white shadow-xl shadow-black/50 transition-transform duration-300 hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-label={`Lihat tur ${activeArea.name}`}
          >
            <span
              aria-hidden="true"
              className="landing-marker-pulse absolute -inset-2 rounded-full bg-[var(--landing-accent)]/45"
            />
            <MapPin className="relative size-5" aria-hidden="true" />
          </Link>

          <div
            role="status"
            className="landing-area-card pointer-events-none absolute bottom-full left-1/2 mb-3 w-max max-w-[min(220px,80vw)] -translate-x-1/2 rounded-2xl border border-white/35 bg-[var(--landing-glass)] px-4 py-2.5 text-center text-white shadow-xl backdrop-blur-md"
          >
            <p className="text-xs font-bold leading-snug tracking-wide">{activeArea.name}</p>
            <p className="mt-0.5 text-[11px] leading-snug text-white/85">{activeArea.description}</p>
          </div>
        </div>
      </div>

      <div className="relative z-20 mx-auto flex w-full max-w-[1600px] flex-1 flex-col justify-between gap-8 px-4 pb-6 pt-24 sm:px-6 sm:pb-8 sm:pt-28 lg:px-10">
        <div className="landing-enter landing-enter--1">
          <FloatingAreaGallery
            items={areas}
            activeIndex={areas.findIndex((a) => a.id === activeAreaId)}
            onIndexChange={(idx) => handleAreaChange(areas[idx].id)}
          />
        </div>

        <div className="relative max-w-[660px] pb-1">
          <div className="landing-enter landing-enter--2">
            <h1 className="landing-hero-title font-extrabold text-white drop-shadow-[0_3px_18px_rgba(0,0,0,.7)]">
              Jelajahi Fakultas Teknik
              <span className="block text-[var(--landing-accent)]">UNNES dalam 3D</span>
            </h1>
          </div>

          <p className="landing-enter landing-enter--3 mt-4 max-w-[36rem] text-sm font-medium leading-relaxed text-white drop-shadow-[0_2px_8px_rgba(0,0,0,.9)] sm:mt-5 sm:text-base">
            Jelajahi kampus Fakultas Teknik UNNES lewat tur virtual interaktif.
          </p>

          <div className="landing-enter landing-enter--4 mt-5 flex flex-col gap-3 sm:mt-6 sm:flex-row sm:items-center">
            <Link
              to="/jalan"
              aria-label="Mulai Tur"
              className="landing-cta-primary group inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-full bg-[var(--landing-accent)] px-6 text-sm font-bold text-[var(--landing-navy)] shadow-lg shadow-black/25 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none sm:w-auto sm:min-w-[156px] sm:text-base"
            >
              <Play className="size-4 fill-current" aria-hidden="true" />
              <span>Mulai Tur</span>
              <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>

            <Link
              to={`/tour?scene=${activeArea.id}`}
              aria-label="Jelajah Scene FT"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-white/65 bg-white/10 px-6 text-sm font-semibold text-white shadow-md shadow-black/15 backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:bg-white/20 hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none sm:w-auto sm:min-w-[188px] sm:text-base"
            >
              <span>Jelajah Scene FT</span>
              <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <p className="landing-enter landing-enter--5 mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium tracking-wide text-white/90 drop-shadow-md sm:mt-5 sm:text-sm">
            <span className="font-bold text-[var(--landing-accent)]">{scenes.length}+ lokasi</span>
            <span aria-hidden="true" className="text-white/60">·</span>
            <span>Tur jalan kaki</span>
            <span aria-hidden="true" className="text-white/60">·</span>
            <span>Seluler &amp; desktop</span>
          </p>
        </div>
      </div>

      <MiniMap activeArea={activeArea} />
    </section>
  )
}
