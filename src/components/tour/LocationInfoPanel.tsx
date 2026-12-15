import { useEffect, useState } from "react"
import { getLocationFunction } from "@/data/locationFunctions"
import { cn } from "@/lib/utils"

interface LocationInfoPanelProps {
  sceneId: string
  className?: string
}

export function LocationInfoPanel({
  sceneId,
  className,
}: LocationInfoPanelProps) {
  const [purpose, setPurpose] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchSceneInfo = async () => {
      try {
        const response = await fetch(`/api/scene-info/${sceneId}`)
        if (response.ok) {
          const data = await response.json()
          if (data.fungsi_utama) {
            setPurpose(data.fungsi_utama)
            setIsLoading(false)
            return
          }
        }
      } catch {
        // Gagal diam-diam, gunakan fallback
      }
      // Fallback ke data lokal
      const localPurpose = getLocationFunction(sceneId)
      setPurpose(localPurpose || null)
      setIsLoading(false)
    }

    fetchSceneInfo()
  }, [sceneId])

  if (isLoading || !purpose) return null

  return (
    <div
      role="note"
      aria-label="Fungsi utama gedung"
      className={cn(
        "min-w-0 max-w-xs rounded-lg border border-white/15 bg-slate-950/65 px-3 py-2 text-white shadow-md backdrop-blur-md",
        className
      )}
    >
      <span className="block text-[10px] font-semibold uppercase tracking-wide text-white/70">
        Fungsi utama
      </span>
      <p className="mt-0.5 text-xs leading-snug">{purpose}</p>
    </div>
  )
}
