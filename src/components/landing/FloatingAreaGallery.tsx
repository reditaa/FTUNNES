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
      className="relative z-30 w-full max-w-[320px] sm:w-[310px]"
    >
      {/* Tombol Dropdown Putih Solid */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="daftar-area-kampus"
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-slate-900 shadow-lg shadow-slate-950/15 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e6fe8]"
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#1e6fe8] text-white shadow-sm">
            <Compass className="size-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block text-xs font-medium text-slate-500">
              Jelajahi Area
            </span>
            <span className="block truncate text-sm font-bold text-slate-900">
              {activeItem ? activeItem.name : "Pilih Area"}
            </span>
          </span>
        </span>
        {isOpen ? (
          <ChevronUp className="size-4 shrink-0 text-slate-500" aria-hidden="true" />
        ) : (
          <ChevronDown className="size-4 shrink-0 text-slate-500" aria-hidden="true" />
        )}
      </button>

      {/* Panel Daftar Area Putih Solid */}
      {isOpen && (
        <ul
          id="daftar-area-kampus"
          className="absolute left-0 right-0 top-full mt-0 flex flex-col gap-0 rounded-xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20 max-h-[180px] overflow-y-auto"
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
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "group flex w-full items-center gap-3 border p-2.5 pr-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e6fe8]",
                    isActive
                      ? "border-l-4 border-l-[#1e6fe8] border-r-0 border-y-0 bg-blue-50 text-[#0b1f3f]"
                      : "border-l-4 border-l-transparent border-r-0 border-y-0 bg-transparent text-slate-800 hover:bg-slate-50",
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
                    <span className="block truncate text-sm font-semibold">
                      {item.name}
                    </span>
                    <span className="block truncate text-[11px] text-slate-500">
                      {item.description}
                    </span>
                  </span>
                  <ChevronRight
                    className={cn(
                      "size-4 shrink-0 transition-transform group-hover:translate-x-0.5",
                      isActive ? "text-[#1e6fe8]" : "text-slate-400",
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
