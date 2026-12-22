import { Link } from "react-router-dom"
import { ArrowLeft, Compass } from "lucide-react"

export function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#0b1f3f] via-[#07142b] to-black px-4 text-center text-white">
      <span className="rounded-full border border-[#FFC107]/40 bg-[#FFC107]/10 px-3.5 py-1 text-xs font-semibold tracking-wider text-[#FFC107] uppercase">
        404
      </span>
      <h1 className="mt-4 text-3xl font-bold sm:text-4xl">
        Halaman Tidak Ditemukan
      </h1>
      <p className="mt-3 max-w-md text-sm text-white/75 sm:text-base">
        Alamat yang Anda buka tidak tersedia. Silakan kembali ke beranda atau
        langsung mulai tur virtual Fakultas Teknik UNNES.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full bg-[#FFC107] px-5 py-2.5 text-sm font-semibold text-[#0b1f3f] transition hover:bg-[#FFD54F]"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Kembali ke Beranda</span>
        </Link>
        <Link
          to="/jalan"
          className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
        >
          <Compass className="size-4" aria-hidden="true" />
          <span>Mulai Tur</span>
        </Link>
      </div>
    </main>
  )
}
