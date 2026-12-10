export function Navbar() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 bg-transparent text-white">
      <div className="mx-auto flex h-[72px] max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        {/* Kiri: Identitas UNNES */}
        <a
          href="#beranda"
          className="landing-logo-position pointer-events-auto flex min-w-0 items-center gap-3 rounded-lg drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <img
            src="/images/unnes-logo.png"
            alt="Logo UNNES"
            className="size-14 shrink-0 object-contain"
          />
          <div className="min-w-0 leading-tight">
            <span className="block text-5xl font-extrabold tracking-[0.2em] text-white sm:text-6xl">
              UNNES
            </span>
            <span className="hidden truncate text-sm font-semibold tracking-[0.12em] text-white/90 sm:block">
              UNIVERSITAS NEGERI SEMARANG
            </span>
          </div>
        </a>
      </div>
    </header>
  )
}
