import { Link } from "react-router-dom"
import { ExternalLink } from "lucide-react"

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-black px-4 py-10 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* Kolom 1: Logo & Nama */}
          <div className="flex flex-col items-center md:items-start">
            <img
              src="/images/Logo_UNNES_Horizontal_putih_transparan.png"
              alt="Logo Universitas Negeri Semarang"
              className="h-auto w-[200px] object-contain"
            />
            <p className="mt-2 text-base font-bold text-white">
              Virtual Tour FT UNNES
            </p>
          </div>

          {/* Kolom 2: Navigasi */}
          <div className="flex flex-col items-center md:items-start">
            <h3 className="mb-3 text-sm font-semibold text-[#FFC107]">
              Navigasi
            </h3>
            <nav aria-label="Navigasi footer" className="space-y-2">
              <Link
                to="/jalan"
                className="text-white/70 transition hover:text-[#FFC107] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC107] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                Mulai Tur
              </Link>
              <Link
                to="/tour"
                className="text-white/70 transition hover:text-[#FFC107] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC107] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                Jelajah Lokasi FT
              </Link>
            </nav>
          </div>

          {/* Kolom 3: Tautan */}
          <div className="flex flex-col items-center md:items-start">
            <h3 className="mb-3 text-sm font-semibold text-[#FFC107]">
              Tautan
            </h3>
            <nav aria-label="Tautan eksternal" className="space-y-2">
              <a
                href="https://unnes.ac.id/ft/id/tentang-ft/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-white/70 transition hover:text-[#FFC107] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC107] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                <span>Portal FT UNNES</span>
                <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
              </a>
              <a
                href="https://unnes.ac.id/helpdesk/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-white/70 transition hover:text-[#FFC107] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC107] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              >
                <span>Helpdesk</span>
                <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
              </a>
            </nav>
          </div>
        </div>

        <div className="mt-8 border-t border-white/10 pt-6 text-center text-xs text-white/60">
          &copy; {CURRENT_YEAR} FT UNNES
        </div>
      </div>
    </footer>
  )
}
