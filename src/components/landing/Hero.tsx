import { useCallback, useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { ChevronRight, MapPin, Play } from "lucide-react"
import { areas, heroMedia } from "@/data/dummy"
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
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

  const activeArea = areas.find((a) => a.id === activeAreaId) || areas[0]

  // Preload all hero images
  useEffect(() => {
    areas.forEach((area) => {
      const img = new Image()
      img.src = area.heroImage
    })
  }, [])

  const handleAreaChange = useCallback((areaId: string) => {
    if (areaId === activeAreaId) return

    const newArea = areas.find((a) => a.id === areaId)
    if (!newArea) return

    setIsTransitioning(true)
    setBgImages({ current: bgImages.current, next: newArea.heroImage })
    setActiveAreaId(areaId)

    if (!prefersReducedMotion) {
      setTimeout(() => {
        setBgImages({ current: newArea.heroImage, next: null })
        setIsTransitioning(false)
      }, 700)
    } else {
      setBgImages({ current: newArea.heroImage, next: null })
      setIsTransitioning(false)
    }
  }, [activeAreaId, bgImages.current, prefersReducedMotion])

  return (
    <section
      id="beranda"
      aria-label="Halaman utama tur virtual kampus"
      className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-[#0b1f3f]"
    >
      {/* Foto Latar Kampus Penuh dengan Cross-fade */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Current image */}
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
            isTransitioning && "opacity-0"
          )}
        />
        {/* Next image for cross-fade */}
        {bgImages.next && (
          <img
            src={bgImages.next}
            alt={heroMedia.backgroundAlt}
            className={cn(
              "absolute inset-0 size-full object-cover object-center",
              !prefersReducedMotion && "transition-opacity duration-700 ease-in-out",
              isTransitioning ? "opacity-100" : "opacity-0"
            )}
          />
        )}

        {/* Overlay gradien gelap tipis dari kiri-bawah agar teks terbaca */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-tr from-[#07142b]/90 via-[#0b1f3f]/40 to-[#0b1f3f]/15"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#07142b]/60 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-[#07142b]/80 to-transparent"
        />
      </div>

      {/* Single Marker untuk Area Aktif */}
      <div className="pointer-events-none absolute inset-0 z-10 hidden sm:block">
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
            className="group relative flex size-11 items-center justify-center rounded-full border-2 border-white bg-[#1e6fe8] text-white shadow-xl shadow-black/50 transition-all duration-300 hover:scale-110 hover:shadow-2xl hover:shadow-[#1e6fe8]/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-label={`Lihat ${activeArea.name}`}
          >
            <span
              aria-hidden="true"
              className="absolute -inset-2 rounded-full bg-[#1e6fe8]/40 animate-ping"
            />
            <MapPin className="relative size-5" aria-hidden="true" />
          </Link>

          {/* Tooltip nama area - selalu terlihat */}
          <div
            role="status"
            className="pointer-events-none absolute left-1/2 bottom-full mb-3 w-max max-w-[220px] -translate-x-1/2 rounded-2xl border border-white/30 bg-slate-900/90 px-4 py-2.5 text-center text-white shadow-2xl backdrop-blur-xl"
          >
            <p className="text-xs font-bold leading-snug tracking-wide">{activeArea.name}</p>
            <p className="text-[11px] text-white/80 mt-0.5">{activeArea.description}</p>
          </div>
        </div>
      </div>

      {/* Konten Hero */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1600px] flex-1 flex-col justify-between gap-8 px-4 pt-20 pb-6 sm:px-6 sm:pb-24 lg:px-10 animate-in fade-in slide-in-from-bottom-8 duration-700">
        {/* Panel Kiri Atas: Dropdown Jelajahi Area */}
        <div className="mt-12">
          <FloatingAreaGallery
            items={areas}
            activeIndex={areas.findIndex((a) => a.id === activeAreaId)}
            onIndexChange={(idx) => handleAreaChange(areas[idx].id)}
          />
        </div>

        {/* Kiri Bawah: Judul + Tombol CTA */}
        <div className="max-w-2xl sm:pr-56 lg:pr-0">
          <div className="pl-0 sm:pl-0">
            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-white drop-shadow-2xl sm:text-5xl lg:text-6xl">
              Jelajahi Fakultas Teknik
              <span className="block">
                <span className="text-yellow-400">UNNES</span> dalam 3D
              </span>
            </h1>
          </div>

          <div className="mt-8 flex flex-col items-start gap-4 lg:flex-row lg:items-center lg:gap-6">
            <div className="flex flex-wrap items-center gap-3">
              {/* Tombol utama baru: Mulai Tur -> /jalan */}
              <Link
                to="/jalan"
                className="group inline-flex shrink-0 items-center gap-3 rounded-full bg-white px-5 py-3 text-sm font-bold text-[#0b1f3f] shadow-2xl shadow-black/40 transition-all duration-300 hover:-translate-y-0.5 hover:bg-slate-50 hover:shadow-[#1e6fe8]/25 active:scale-[0.96] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-6 sm:py-3.5 sm:text-base"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-[#1e6fe8] text-white shadow-lg transition-all duration-300 group-hover:bg-[#1e7aef] group-hover:shadow-[#1e6fe8]/50">
                  <Play className="size-4 fill-current transition-transform group-hover:scale-110" aria-hidden="true" />
                </span>
                <span>Mulai Tur</span>
                <ChevronRight className="size-4 text-[#1e6fe8] transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
              </Link>

              {/* Tombol lama diganti teks: Jelajah Scene FT -> /tour */}
              <Link
                to={`/tour?scene=${activeArea.id}`}
                className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/30 bg-slate-900/60 px-5 py-3 text-sm font-semibold text-white shadow-xl backdrop-blur-md transition hover:border-white/50 hover:bg-slate-900/80 active:scale-[0.96] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-6 sm:py-3.5 sm:text-base"
              >
                <span>Jelajah Scene FT</span>
                <ChevronRight className="size-4 text-white/80" aria-hidden="true" />
              </Link>
            </div>

            <p className="max-w-xs text-sm font-medium leading-relaxed text-white/95 drop-shadow-md">
              Rasakan pengalaman tur virtual menjelajahi setiap sudut kampus kami.
            </p>
          </div>
        </div>
      </div>

      {/* Minimap (kanan bawah) dengan posisi dinamis */}
      <MiniMap activeArea={activeArea} />
    </section>
  )
}
