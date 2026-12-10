import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom"
import {
  ArrowLeft,
  Maximize,
  Minimize,
  Minus,
  Plus,
  RotateCcw,
  Undo2,
} from "lucide-react"
import { EditorMode } from "@/components/tour/EditorMode"
import { PhotoViewer, type PhotoViewerRef } from "@/components/tour/PhotoViewer"
import {
  START_JALAN_SCENE_ID,
  getJalanSceneById,
} from "@/data/jalan"

interface JalanLocationState {
  jalanHistory?: string[]
}

export function Jalan() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()

  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isEditorMode, setIsEditorMode] = useState(false)
  const [editorClickedPoint, setEditorClickedPoint] = useState<{
    x: number
    y: number
  } | null>(null)

  const photoRef = useRef<PhotoViewerRef>(null)

  const rawSceneParam = searchParams.get("scene")
  const matchedScene = getJalanSceneById(rawSceneParam)
  const fallbackScene = getJalanSceneById(START_JALAN_SCENE_ID)!
  const currentScene = matchedScene ?? fallbackScene

  const locationState = location.state as JalanLocationState | null
  const historyStack = useMemo(
    () =>
      Array.isArray(locationState?.jalanHistory)
        ? locationState.jalanHistory
        : [],
    [locationState]
  )
  const previousSceneId =
    historyStack.length > 0 ? historyStack[historyStack.length - 1] : null
  const previousScene = getJalanSceneById(previousSceneId)

  // Redirect invalid ?scene= back to Gapura cleanly
  useEffect(() => {
    if (rawSceneParam && !matchedScene) {
      setSearchParams({ scene: START_JALAN_SCENE_ID }, { replace: true })
    }
  }, [rawSceneParam, matchedScene, setSearchParams])

  // Preload target photos for hotspots and building markers
  useEffect(() => {
    const targetIds = new Set<string>()
    currentScene.hotspots.forEach((h) => {
      if (h.to) targetIds.add(h.to)
    })
    currentScene.markers.forEach((m) => {
      if (m.to) targetIds.add(m.to)
    })
    if (previousSceneId) targetIds.add(previousSceneId)

    targetIds.forEach((id) => {
      if (id === currentScene.id) return
      const target = getJalanSceneById(id)
      if (!target) return
      const img = new Image()
      img.decoding = "async"
      img.src = target.image
    })
  }, [currentScene, previousSceneId])

  const handleSceneChange = useCallback(
    (sceneId: string) => {
      const valid = getJalanSceneById(sceneId)
      const nextId = valid ? valid.id : START_JALAN_SCENE_ID
      if (nextId === currentScene.id) return

      const nextHistory = [...historyStack, currentScene.id]
      navigate(`/jalan?scene=${nextId}`, {
        state: { jalanHistory: nextHistory } satisfies JalanLocationState,
      })
      setEditorClickedPoint(null)
    },
    [currentScene.id, historyStack, navigate]
  )

  const handleGoBackStep = useCallback(() => {
    if (previousScene) {
      // Pop one browser history entry so Back button & HUD button stay 100% in sync
      navigate(-1)
      return
    }
    if (currentScene.id !== START_JALAN_SCENE_ID) {
      navigate(`/jalan?scene=${START_JALAN_SCENE_ID}`, {
        state: { jalanHistory: [] } satisfies JalanLocationState,
      })
    }
  }, [previousScene, currentScene.id, navigate])

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await document.documentElement.requestFullscreen()
      }
    } catch {
      // Ignore fullscreen errors
    }
  }, [])

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener("fullscreenchange", onFsChange)
    return () => document.removeEventListener("fullscreenchange", onFsChange)
  }, [])

  // Dev-only editor toggle (Ctrl+E), never enabled via ?edit=1
  useEffect(() => {
    if (!import.meta.env.DEV) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key.toLowerCase() === "e") {
        e.preventDefault()
        setIsEditorMode((prev) => !prev)
        setEditorClickedPoint(null)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const handleCopySnippet = useCallback((snippet: string) => {
    navigator.clipboard.writeText(snippet)
  }, [])

  const showBackStepButton =
    Boolean(previousScene) || currentScene.id !== START_JALAN_SCENE_ID
  const backStepLabel = previousScene
    ? `Kembali ke ${previousScene.name}`
    : "Ke Gapura"

  return (
    <main className="fixed inset-0 h-dvh w-screen overflow-hidden bg-slate-950">
      <PhotoViewer
        ref={photoRef}
        scene={currentScene}
        markers={currentScene.markers}
        clampHotspotsMargin={80}
        onSceneChange={handleSceneChange}
        onEditorClick={
          import.meta.env.DEV && isEditorMode
            ? (x, y) => setEditorClickedPoint({ x, y })
            : undefined
        }
        isEditorMode={import.meta.env.DEV && isEditorMode}
      />

      {/* Minimal HUD: Beranda button + Location Name + Zoom + Fullscreen */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-center justify-between gap-3 bg-gradient-to-b from-slate-950/70 via-slate-950/30 to-transparent px-4 py-4 sm:px-6">
        <div className="pointer-events-auto flex min-w-0 items-center gap-3">
          <Link
            to="/"
            aria-label="Kembali ke beranda"
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-white/20 bg-slate-900/65 px-3.5 text-sm font-semibold text-white shadow-lg backdrop-blur-md transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Beranda</span>
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold text-white drop-shadow-md sm:text-xl">
              {currentScene.name}
            </h1>
          </div>
        </div>

        {/* Zoom & Fullscreen toolbar */}
        <div
          role="toolbar"
          aria-label="Kontrol tampilan foto"
          className="pointer-events-auto flex shrink-0 items-center gap-1 rounded-full border border-white/20 bg-slate-900/65 p-1 text-white shadow-lg backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => photoRef.current?.zoomIn()}
            aria-label="Perbesar foto"
            className="flex size-8 items-center justify-center rounded-full transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:size-9"
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => photoRef.current?.zoomOut()}
            aria-label="Perkecil foto"
            className="flex size-8 items-center justify-center rounded-full transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:size-9"
          >
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => photoRef.current?.resetView()}
            aria-label="Reset zoom dan posisi"
            className="flex size-8 items-center justify-center rounded-full transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:size-9"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
          </button>
          <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-white/20" />
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? "Keluar layar penuh" : "Layar penuh"}
            className="flex size-8 items-center justify-center rounded-full transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:size-9"
          >
            {isFullscreen ? (
              <Minimize className="size-4" aria-hidden="true" />
            ) : (
              <Maximize className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Bottom-center "Lokasi Sebelumnya" button */}
      {showBackStepButton && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
          <button
            type="button"
            onClick={handleGoBackStep}
            className="pointer-events-auto inline-flex max-w-full items-center gap-2 rounded-full border border-white/25 bg-slate-900/75 px-4 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur-md transition hover:bg-[#1e6fe8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-5 sm:py-2.5 sm:text-sm"
          >
            <Undo2 className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{backStepLabel}</span>
          </button>
        </div>
      )}

      {/* Dev-only editor */}
      {import.meta.env.DEV && isEditorMode && (
        <EditorMode
          clickedPoint={editorClickedPoint}
          onCopySnippet={handleCopySnippet}
          enableMarkerMode
          onClose={() => {
            setIsEditorMode(false)
            setEditorClickedPoint(null)
          }}
        />
      )}
    </main>
  )
}
