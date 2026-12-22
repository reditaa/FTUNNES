import { useEffect, useState } from "react"

export function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  useEffect(() => {
    // Check for reduced motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mediaQuery.matches)

    const handleScroll = () => {
      setScrolled(window.scrollY > 100)
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <header className={`pointer-events-none fixed inset-x-0 top-0 z-30 text-white ${prefersReducedMotion ? '' : 'transition-all duration-300'} ${scrolled ? "bg-black/95 h-[56px]" : "bg-transparent h-[72px]"}`}>
      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <a
          href="#beranda"
          className="landing-logo-position pointer-events-auto block shrink-0 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <img
            src="/images/Logo_UNNES_Horizontal_putih_transparan.png"
            alt="Logo Universitas Negeri Semarang"
            className={`h-auto object-contain ${prefersReducedMotion ? '' : 'transition-all duration-300'} ${scrolled ? "w-[clamp(120px,30vw,160px)] sm:w-[clamp(140px,15vw,240px)]" : "w-[clamp(140px,35vw,180px)] sm:w-[clamp(160px,18vw,280px)]"}`}
          />
        </a>
      </div>
    </header>
  )
}
