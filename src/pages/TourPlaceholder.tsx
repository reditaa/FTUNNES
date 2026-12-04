import { Link } from "react-router-dom"
import { ArrowLeft, Box } from "lucide-react"

export function TourPlaceholder() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center bg-[#0b1f3f] px-4 text-center text-white">
      <div className="max-w-md rounded-3xl border border-white/20 bg-slate-900/60 p-8 shadow-2xl backdrop-blur-md">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#1e6fe8] text-white shadow-lg shadow-[#1e6fe8]/30">
          <Box className="size-7" aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-2xl font-bold tracking-tight">
          Virtual Tour 3D Maps
        </h1>
        <p className="mt-2 text-base text-white/80">
          Peta 3D akan hadir di Sprint 3
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0b1f3f] transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Kembali ke Beranda</span>
        </Link>
      </div>
    </main>
  )
}
