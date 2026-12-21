import { getLocationFunction } from "@/data/locationFunctions"
import { cn } from "@/lib/utils"
import { useSceneInfo } from "@/hooks/useSceneInfo"

interface LocationInfoPanelProps {
  sceneId: string
  mode?: string
  className?: string
}

export function LocationInfoPanel({
  sceneId,
  mode,
  className,
}: LocationInfoPanelProps) {
  const { sceneInfo, isLoading } = useSceneInfo(sceneId, mode)

  const purpose = sceneInfo?.fungsi_utama || getLocationFunction(sceneId) || null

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
