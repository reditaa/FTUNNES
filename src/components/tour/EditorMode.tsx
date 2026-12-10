import { useState } from "react"

interface EditorModeProps {
  clickedPoint?: { x: number; y: number } | null
  onCopySnippet?: (snippet: string) => void
  enableMarkerMode?: boolean
  onClose?: () => void
}

export function EditorMode({
  clickedPoint,
  onCopySnippet,
  enableMarkerMode = false,
  onClose,
}: EditorModeProps) {
  const [rotate, setRotate] = useState(0)
  const [kind, setKind] = useState<"hotspot" | "marker">("hotspot")

  const handleCopySnippet = () => {
    if (!clickedPoint || !onCopySnippet) return
    const xVal = Math.round(clickedPoint.x)
    const yVal = Math.round(clickedPoint.y)
    const snippet =
      kind === "marker"
        ? `{ to: "", label: "", x: ${xVal}, y: ${yVal} },`
        : `{ to: "", label: "", x: ${xVal}, y: ${yVal}, rotate: ${rotate} },`
    onCopySnippet(snippet)
  }

  return (
    <div className="pointer-events-none fixed right-4 top-20 z-50 rounded-2xl border-2 border-yellow-400 bg-slate-900/85 p-4 text-yellow-300 shadow-2xl backdrop-blur-md">
      <div className="pointer-events-auto mb-3 flex items-center justify-between gap-4">
        <span className="font-bold">MODE EDITOR (DEV)</span>
        <button
          type="button"
          onClick={() => (onClose ? onClose() : window.location.reload())}
          className="rounded-lg bg-red-500/20 px-3 py-1 text-sm font-semibold text-red-300 hover:bg-red-500/30"
        >
          Tutup
        </button>
      </div>
      <div className="pointer-events-auto space-y-2 text-sm">
        <p>Klik foto untuk mengambil koordinat (x, y)</p>

        {enableMarkerMode && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setKind("hotspot")}
              className={`flex-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                kind === "hotspot"
                  ? "bg-yellow-400 text-slate-950"
                  : "bg-white/10 text-white"
              }`}
            >
              Panah
            </button>
            <button
              type="button"
              onClick={() => setKind("marker")}
              className={`flex-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                kind === "marker"
                  ? "bg-yellow-400 text-slate-950"
                  : "bg-white/10 text-white"
              }`}
            >
              Label Gedung
            </button>
          </div>
        )}

        {clickedPoint && (
          <>
            <p>
              X: {clickedPoint.x.toFixed(1)}% ({Math.round(clickedPoint.x)})
            </p>
            <p>
              Y: {clickedPoint.y.toFixed(1)}% ({Math.round(clickedPoint.y)})
            </p>
            {kind === "hotspot" && (
              <div className="flex items-center gap-2">
                <label htmlFor="rotate" className="shrink-0">
                  Rotate:
                </label>
                <input
                  id="rotate"
                  type="range"
                  min="0"
                  max="360"
                  value={rotate}
                  onChange={(e) => setRotate(Number(e.target.value))}
                  className="flex-1"
                />
                <span className="w-9 text-right">{rotate}°</span>
              </div>
            )}
            <button
              type="button"
              onClick={handleCopySnippet}
              className="mt-2 w-full rounded-lg bg-yellow-400/30 px-3 py-2 font-semibold hover:bg-yellow-400/40"
            >
              Salin Snippet
            </button>
          </>
        )}
      </div>
    </div>
  )
}
