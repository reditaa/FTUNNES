import { useState, useEffect, useRef } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { ArrowLeft, Maximize, Minimize, X, Plus, Minus, RotateCcw, Search } from "lucide-react"
import { PanoramaViewer, type PanoramaViewerRef } from "@/components/tour/PanoramaViewer"
import { PhotoViewer, type PhotoViewerRef } from "@/components/tour/PhotoViewer"
import { scenes, type PhotoScene } from "@/data/scenes"
import { cn } from "@/lib/utils"

export function Tour() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [currentSceneId, setCurrentSceneId] = useState(() => {
    const sceneParam = searchParams.get("scene")
    const validScene = scenes.find((s) => s.id === sceneParam)
    return validScene?.id || scenes[0].id
  })
  const [sceneListOpen, setSceneListOpen] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [isEditorMode, setIsEditorMode] = useState(false)
  const [editorClickedPoint, setEditorClickedPoint] = useState<{ x: number; y: number } | null>(null)
  
  const panoramaRef = useRef<PanoramaViewerRef>(null)
  const photoRef = useRef<PhotoViewerRef>(null)
  const activeSceneRef = useRef<HTMLButtonElement>(null)

  const currentScene = scenes.find((s) => s.id === currentSceneId) || scenes[0]
  const isPhotoScene = currentScene.type === "photo"

  // Group scenes by group
  const groupedScenes = scenes.reduce((acc, scene) => {
    if (!acc[scene.group]) acc[scene.group] = []
    acc[scene.group].push(scene)
    return acc
  }, {} as Record<string, typeof scenes>)

  // Filter scenes by search query
  const filteredGroups = Object.entries(groupedScenes).reduce((acc, [group, groupScenes]) => {
    const filtered = groupScenes.filter(
      (scene) =>
        scene.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        scene.description.toLowerCase().includes(searchQuery.toLowerCase())
    )
    if (filtered.length > 0) acc[group] = filtered
    return acc
  }, {} as Record<string, typeof scenes>)

  const handleSceneChange = (sceneId: string) => {
    setCurrentSceneId(sceneId)
    setSearchParams({ scene: sceneId })
    setEditorClickedPoint(null)
  }

  const handleEditorClick = (x: number, y: number) => {
    setEditorClickedPoint({ x, y })
  }

  const handleCopySnippet = (snippet: string) => {
    navigator.clipboard.writeText(snippet)
    alert("Snippet disalin ke clipboard!")
  }

  const handleZoomIn = () => {
    if (isPhotoScene && photoRef.current) {
      photoRef.current.zoomIn()
    } else if (!isPhotoScene && panoramaRef.current) {
      panoramaRef.current.zoomIn()
    }
  }

  const handleZoomOut = () => {
    if (isPhotoScene && photoRef.current) {
      photoRef.current.zoomOut()
    } else if (!isPhotoScene && panoramaRef.current) {
      panoramaRef.current.zoomOut()
    }
  }

  const handleResetView = () => {
    if (isPhotoScene && photoRef.current) {
      photoRef.current.resetView()
    } else if (!isPhotoScene && panoramaRef.current) {
      panoramaRef.current.resetView()
    }
  }

  const handleToggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
        setIsFullscreen(false)
      } else {
        await document.documentElement.requestFullscreen()
        setIsFullscreen(true)
      }
    } catch {
      // Ignore fullscreen errors
    }
  }

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener("fullscreenchange", handleFullscreenChange)
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange)
  }, [])

  // Scroll active scene into view
  useEffect(() => {
    if (activeSceneRef.current && sceneListOpen) {
      activeSceneRef.current.scrollIntoView({ behavior: "smooth", block: "center" })
    }
  }, [currentSceneId, sceneListOpen])

  // Editor mode toggle (Ctrl+E in dev only)
  useEffect(() => {
    if (!import.meta.env.DEV) return

    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === "e" && e.ctrlKey) {
        setIsEditorMode((prev) => !prev)
        setEditorClickedPoint(null)
      }
    }
    window.addEventListener("keydown", handleKeyPress)
    return () => window.removeEventListener("keydown", handleKeyPress)
  }, [])

  return (
    <div className="fixed inset-0 h-dvh w-screen overflow-hidden bg-black">
      {isPhotoScene ? (
        <PhotoViewer
          ref={photoRef}
          scene={currentScene as PhotoScene}
          onSceneChange={handleSceneChange}
          showHotspots={false}
          onEditorClick={isEditorMode ? handleEditorClick : undefined}
          isEditorMode={isEditorMode}
        />
      ) : (
        <PanoramaViewer
          ref={panoramaRef}
          initialSceneId={currentSceneId}
          activeSceneId={currentSceneId}
          onSceneChange={handleSceneChange}
          showHotspots={false}
        />
      )}

      {/* Top Bar */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center gap-4 bg-gradient-to-b from-black/60 to-transparent px-4 py-4 sm:px-6">
        <div className="pointer-events-auto flex items-center gap-3">
          <Link
            to="/"
            className="flex size-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20"
            aria-label="Kembali ke beranda"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white drop-shadow-lg sm:text-2xl">
              {currentScene.name}
            </h1>
            <p className="text-xs text-white/80">{currentScene.description}</p>
          </div>
        </div>
      </header>

      {/* Scene List Panel */}
      <aside
        className={cn(
          "pointer-events-none absolute z-20 flex h-[calc(100vh-5rem)] w-full max-w-[340px] flex-col gap-2 bg-white/10 p-4 backdrop-blur-md transition-all duration-300 sm:left-4 sm:top-20 sm:h-auto sm:max-h-[65vh] sm:rounded-2xl sm:border sm:border-white/20",
          sceneListOpen ? "left-0 top-20" : "-left-full",
        )}
      >
        <div className="pointer-events-auto flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Daftar Scene</h2>
            <button
              type="button"
              onClick={() => setSceneListOpen(false)}
              className="sm:hidden flex size-6 items-center justify-center rounded-full bg-white/10 text-white"
              aria-label="Tutup daftar scene"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/60" />
            <input
              type="text"
              placeholder="Cari scene..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 pl-9 text-sm text-white placeholder-white/60 backdrop-blur-md focus:border-[#1e6fe8] focus:outline-none"
            />
          </div>
        </div>

        <div className="pointer-events-auto flex flex-col gap-3 overflow-y-auto">
          {Object.entries(filteredGroups).map(([group, groupScenes]) => (
            <div key={group}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/70">
                {group}
              </h3>
              <div className="flex flex-col gap-2">
                {groupScenes.map((scene) => (
                  <button
                    key={scene.id}
                    ref={scene.id === currentSceneId ? activeSceneRef : null}
                    type="button"
                    onClick={() => handleSceneChange(scene.id)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border p-2 pr-3 text-left transition",
                      currentSceneId === scene.id
                        ? "border-[#1e6fe8] bg-blue-50/90 text-[#0b1f3f]"
                        : "border-white/20 bg-white/10 text-white hover:bg-white/20",
                    )}
                  >
                    <img
                      src={scene.thumb}
                      alt={scene.name}
                      className="h-12 w-20 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{scene.name}</span>
                      <span className="block truncate text-[11px] opacity-80">{scene.description}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* Scene List Toggle Button (mobile) */}
      {!sceneListOpen && (
        <button
          type="button"
          onClick={() => setSceneListOpen(true)}
          className="pointer-events-auto absolute bottom-4 left-4 z-20 flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-white backdrop-blur-md transition hover:bg-white/20 sm:hidden"
        >
          <span className="text-sm font-semibold">Daftar Scene</span>
        </button>
      )}

      {/* Control Menu Bar */}
      <div className="pointer-events-none absolute bottom-4 right-4 z-20">
        <div className="pointer-events-auto flex items-center gap-1 rounded-2xl bg-white/90 p-2 shadow-lg backdrop-blur-md">
          <button
            type="button"
            onClick={handleZoomIn}
            className="flex size-10 items-center justify-center rounded-xl bg-gray-100 text-gray-700 transition hover:bg-gray-200 hover:text-gray-900"
            aria-label="Zoom in"
          >
            <Plus className="size-5" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            className="flex size-10 items-center justify-center rounded-xl bg-gray-100 text-gray-700 transition hover:bg-gray-200 hover:text-gray-900"
            aria-label="Zoom out"
          >
            <Minus className="size-5" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="flex size-10 items-center justify-center rounded-xl bg-gray-100 text-gray-700 transition hover:bg-gray-200 hover:text-gray-900"
            aria-label="Reset view"
          >
            <RotateCcw className="size-5" />
          </button>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="flex size-10 items-center justify-center rounded-xl bg-gray-100 text-gray-700 transition hover:bg-gray-200 hover:text-gray-900"
            aria-label={isFullscreen ? "Keluar dari layar penuh" : "Layar penuh"}
          >
            {isFullscreen ? (
              <Minimize className="size-5" />
            ) : (
              <Maximize className="size-5" />
            )}
          </button>
        </div>
      </div>

      {/* Editor mode overlay (dev only) */}
      {import.meta.env.DEV && isEditorMode && editorClickedPoint && (
        <div className="pointer-events-none absolute top-4 right-4 z-50 rounded-2xl border-2 border-yellow-400 bg-yellow-400/20 p-4 text-yellow-300 backdrop-blur-md">
          <div className="pointer-events-auto mb-3 flex items-center justify-between gap-4">
            <span className="font-bold">⚡ MODE EDITOR</span>
            <button
              type="button"
              onClick={() => {
                setIsEditorMode(false)
                setEditorClickedPoint(null)
              }}
              className="rounded-lg bg-red-500/20 px-3 py-1 text-sm font-semibold text-red-300 hover:bg-red-500/30"
            >
              Tutup
            </button>
          </div>
          <div className="space-y-2 text-sm">
            <p>X: {editorClickedPoint.x.toFixed(1)}%</p>
            <p>Y: {editorClickedPoint.y.toFixed(1)}%</p>
            <button
              type="button"
              onClick={() => handleCopySnippet(`{ to: "", label: "", x: ${editorClickedPoint.x.toFixed(1)}, y: ${editorClickedPoint.y.toFixed(1)}, rotate: 0 },`)}
              className="pointer-events-auto mt-2 w-full rounded-lg bg-yellow-400/30 px-3 py-2 font-semibold hover:bg-yellow-400/40"
            >
              Salin Snippet
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
