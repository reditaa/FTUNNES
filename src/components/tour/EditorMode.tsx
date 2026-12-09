import { useState } from "react"

interface EditorModeProps {
  clickedPoint?: { x: number; y: number } | null
  onCopySnippet?: (snippet: string) => void
}

export function EditorMode({ clickedPoint, onCopySnippet }: EditorModeProps) {
  const [rotate, setRotate] = useState(0)

  const handleCopySnippet = () => {
    if (!clickedPoint || !onCopySnippet) return
    const snippet = `{ to: "", label: "", x: ${clickedPoint.x.toFixed(1)}, y: ${clickedPoint.y.toFixed(1)}, rotate: ${rotate} },`
    onCopySnippet(snippet)
  }

  return (
    <div className="pointer-events-none absolute top-4 right-4 z-50 rounded-2xl border-2 border-yellow-400 bg-yellow-400/20 p-4 text-yellow-300 backdrop-blur-md">
      <div className="pointer-events-auto mb-3 flex items-center justify-between gap-4">
        <span className="font-bold">⚡ MODE EDITOR</span>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-lg bg-red-500/20 px-3 py-1 text-sm font-semibold text-red-300 hover:bg-red-500/30"
        >
          Tutup
        </button>
      </div>
      <div className="space-y-2 text-sm">
        <p>Klik foto untuk menempatkan hotspot</p>
        {clickedPoint && (
          <>
            <p>X: {clickedPoint.x.toFixed(1)}%</p>
            <p>Y: {clickedPoint.y.toFixed(1)}%</p>
            <div className="flex items-center gap-2">
              <label htmlFor="rotate" className="shrink-0">Rotate:</label>
              <input
                id="rotate"
                type="range"
                min="0"
                max="360"
                value={rotate}
                onChange={(e) => setRotate(Number(e.target.value))}
                className="flex-1"
              />
              <span className="w-8 text-right">{rotate}°</span>
            </div>
            <button
              type="button"
              onClick={handleCopySnippet}
              className="pointer-events-auto mt-2 w-full rounded-lg bg-yellow-400/30 px-3 py-2 font-semibold hover:bg-yellow-400/40"
            >
              Salin Snippet
            </button>
          </>
        )}
      </div>
    </div>
  )
}
