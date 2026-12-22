import { Link } from "react-router-dom"
import { ExternalLink, MapPin } from "lucide-react"

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-black px-4 py-10 text-white/80 sm:px-6 lg:px-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <p className="text-base font-bold text-white">
            Virtual Tour Fakultas Teknik UNNES
          </p>
          <p className="flex items-start gap-2 text-sm text-white/65">
            <MapPin className="mt-0.5 size-4 shrink-0 text-[#FFC107]" aria-hidden="true" />
            <span>
              Kampus Sekaran, Gunungpati, Kota Semarang, Jawa Tengah 50229
            </span>
          </p>
        </div>

        <nav aria-label="Tautan footer" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <Link to="/jalan" className="transition hover:text-[#FFC107]">
            Mulai Tur
          </Link>
          <Link to="/tour" className="transition hover:text-[#FFC107]">
            Jelajah Scene FT
          </Link>
          <a
            href="https://ft.unnes.ac.id"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 transition hover:text-[#FFC107]"
          >
            <span>Portal FT UNNES</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          <a
            href="https://unnes.ac.id/helpdesk/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 transition hover:text-[#FFC107]"
          >
            <span>Helpdesk</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </nav>
      </div>

      <div className="mx-auto mt-8 max-w-6xl border-t border-white/10 pt-6 text-center text-xs text-white/50 sm:text-left">
        &copy; {CURRENT_YEAR} Fakultas Teknik Universitas Negeri Semarang.
      </div>
    </footer>
  )
}
