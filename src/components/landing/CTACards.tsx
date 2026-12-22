import { Building2, HelpCircle, ArrowRight } from "lucide-react"

export function CTACards() {
  return (
    <section className="relative overflow-hidden bg-black px-4 py-16 text-white sm:px-6 lg:px-10">
      <div className="mx-auto max-w-3xl">
        <h2 className="mb-10 text-center text-2xl font-bold text-white sm:text-3xl">
          Butuh Info Lebih Lanjut?
        </h2>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Kartu 1: Portal FT UNNES */}
          <a
            href="https://unnes.ac.id/ft/id/tentang-ft/"
            target="_blank"
            rel="noopener noreferrer"
            className="group relative rounded-2xl border border-white/10 bg-white/5 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#FFC107]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC107] focus-visible:ring-offset-2 focus-visible:ring-offset-black motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <div className="flex flex-col sm:flex-row sm:items-start gap-4">
              <div className="flex shrink-0 items-center justify-center rounded-full bg-[#FFC107]/10 p-3">
                <Building2 className="size-6 text-[#FFC107]" aria-hidden="true" />
              </div>
              <div className="flex-1">
                <h3 className="mb-1 text-lg font-semibold text-white">
                  Portal FT UNNES
                </h3>
                <p className="mb-4 text-sm text-white/70">
                  Info resmi Fakultas Teknik.
                </p>
                <span className="inline-flex items-center gap-2 rounded-lg bg-[#FFC107] px-4 py-2 text-sm font-semibold text-black transition-colors group-hover:bg-[#FFD54F] motion-reduce:transition-none">
                  Kunjungi Portal
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0" aria-hidden="true" />
                </span>
              </div>
            </div>
          </a>

          {/* Kartu 2: Helpdesk UNNES */}
          <a
            href="https://unnes.ac.id/helpdesk/"
            target="_blank"
            rel="noopener noreferrer"
            className="group relative rounded-2xl border border-white/10 bg-white/5 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#FFC107]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC107] focus-visible:ring-offset-2 focus-visible:ring-offset-black motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <div className="flex flex-col sm:flex-row sm:items-start gap-4">
              <div className="flex shrink-0 items-center justify-center rounded-full bg-[#FFC107]/10 p-3">
                <HelpCircle className="size-6 text-[#FFC107]" aria-hidden="true" />
              </div>
              <div className="flex-1">
                <h3 className="mb-1 text-lg font-semibold text-white">
                  Helpdesk UNNES
                </h3>
                <p className="mb-4 text-sm text-white/70">
                  Punya kendala? Kami bantu.
                </p>
                <span className="inline-flex items-center gap-2 rounded-lg border border-[#FFC107] px-4 py-2 text-sm font-semibold text-[#FFC107] transition-colors hover:bg-[#FFC107]/10 motion-reduce:transition-none">
                  Buka Helpdesk
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0" aria-hidden="true" />
                </span>
              </div>
            </div>
          </a>
        </div>
      </div>
    </section>
  )
}
