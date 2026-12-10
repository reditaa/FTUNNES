import { useState } from "react"
import { ChevronDown, ChevronRight, ChevronUp, Compass } from "lucide-react"
import type { CampusArea } from "@/data/dummy"
import { cn } from "@/lib/utils"

type FloatingAreaGalleryProps = {
  items: CampusArea[]
  activeIndex: number
  onIndexChange: (index: number) => void
}

export function FloatingAreaGallery({
  items,
  activeIndex,
  onIndexChange,
}: FloatingAreaGalleryProps) {
  const [isOpen, setIsOpen] = useState(false)
  const activeItem = items[activeIndex] ?? items[0]

  return (
    <aside
      id="jelajahi-area"
      aria-label="Jelajahi area kampus"
      className="landing-area-selector relative z-30 w-full max-w-[210px] sm:w-[310px] sm:max-w-[320px]"
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="daftar-area-kampus"
        aria-label={`Jelajahi area kampus, area aktif: ${activeItem.name}`}
        className="flex w-full items-center justify-between gap-3 rounded-full border border-white/40 bg-[var(--landing-glass)] px-4 py-3 text-left text-white shadow-lg shadow-black/20 backdrop-blur-md transition hover:border-white/60 hover:bg-[var(--landing-navy)]/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-[var(--landing-accent)]">
            <Compass className="size-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-white/70">
              Jelajahi Area
            </span>
            <span className="block break-words text-sm font-bold text-white">
              {activeItem ? activeItem.name : "Pilih Area"}
            </span>
          </span>
        </span>
        {isOpen ? (
          <ChevronUp className="size-4 shrink-0 text-white/80" aria-hidden="true" />
        ) : (
          <ChevronDown className="size-4 shrink-0 text-white/80" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <ul
          id="daftar-area-kampus"
          className="absolute left-0 right-0 top-full mt-2 flex max-h-[min(260px,45vh)] flex-col gap-1 overflow-y-auto rounded-2xl border border-white/25 bg-[var(--landing-navy)]/90 p-1.5 shadow-2xl shadow-black/35 backdrop-blur-xl"
        >
          {items.map((item, index) => {
            const isActive = index === activeIndex
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    onIndexChange(index)
                    setIsOpen(false)
                  }}
                  aria-label={`Pilih area ${item.name}`}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "group flex w-full items-center gap-3 rounded-xl border p-2 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                    isActive
                      ? "border-white/20 bg-white/15 text-white"
                      : "border-transparent bg-transparent text-white/90 hover:bg-white/10",
                  )}
                >
                  <img
                    src={item.thumb ?? item.src}
                    alt={item.alt ?? item.name}
                    loading="lazy"
                    decoding="async"
                    className="h-11 w-16 shrink-0 rounded-xl object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-semibold">
                      {item.name}
                    </span>
                    <span className="block truncate text-[11px] text-white/65">
                      {item.description}
                    </span>
                  </span>
                  <ChevronRight
                    className={cn(
                      "size-4 shrink-0 transition-transform group-hover:translate-x-0.5",
                      isActive ? "text-[var(--landing-accent)]" : "text-white/55",
                    )}
                    aria-hidden="true"
                  />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </aside>
  )
}
