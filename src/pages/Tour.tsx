import { lazy, Suspense, useState, useEffect, useRef, useMemo } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { ArrowLeft, Check, Maximize, Minimize, X, Plus, Minus, RotateCcw, Search, Share2 } from "lucide-react"
import { LocationInfoPanel } from "@/components/tour/LocationInfoPanel"
import { SceneNamePanel } from "@/components/tour/SceneNamePanel"
import type { PanoramaViewerRef } from "@/components/tour/PanoramaViewer"
import { PhotoViewer, type PhotoViewerRef } from "@/components/tour/PhotoViewer"

const PanoramaViewer = lazy(() =>
  import("@/components/tour/PanoramaViewer").then((m) => ({
    default: m.PanoramaViewer,
  }))
)
import { scenes, type PhotoScene } from "@/data/scenes"
import { PetaPopup, TombolPeta } from "@/components/ui/peta-popup"
import { usePetaPopup } from "@/components/ui/use-peta-popup"
import { petaTeks } from "@/data/petaTeks"
import { cn } from "@/lib/utils"
import { recordVisit } from "@/lib/auth"
import { useSceneInfo } from "@/hooks/useSceneInfo"

export function Tour() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [currentSceneId, setCurrentSceneId] = useState(() => {
    const sceneParam = searchParams.get("scene")
    const validScene = scenes.find((s) => s.id === sceneParam)
    return validScene?.id || scenes[0].id
  })
  const [sceneListOpen, setSceneListOpen] = useState(true)
  const [showTourGuide, setShowTourGuide] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [isEditorMode, setIsEditorMode] = useState(false)
  const [editorClickedPoint, setEditorClickedPoint] = useState<{ x: number; y: number } | null>(null)
  
  const panoramaRef = useRef<PanoramaViewerRef>(null)
  const photoRef = useRef<PhotoViewerRef>(null)
  const activeSceneRef = useRef<HTMLButtonElement>(null)
  const petaPopup = usePetaPopup()

  const baseScene = scenes.find((s) => s.id === currentSceneId) || scenes[0]
  const isPhotoScene = baseScene.type === "photo"

  // Ambil info scene dari database (foto pengganti & label panah kustom)
  const { sceneInfo, isLoading } = useSceneInfo(baseScene.id, "tour")
  const customImage = sceneInfo?.foto_path || null

  const currentScene = useMemo(() => {
    if (baseScene.type !== "photo" || !sceneInfo?.hotspot_labels) {
      return baseScene
    }
    const hotspotLabels = sceneInfo.hotspot_labels
    return {
      ...baseScene,
      hotspots: baseScene.hotspots.map((hotspot, index) => ({
        ...hotspot,
        label: hotspotLabels[`hotspot-${index}`]?.trim() || hotspot.label,
      })),
    }
  }, [baseScene, sceneInfo])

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

  // Catat kunjungan saat scene berubah
  useEffect(() => {
    recordVisit(currentSceneId, "tour")
  }, [currentSceneId])

  const handleEditorClick = (x: number, y: number) => {
    setEditorClickedPoint({ x, y })
  }

  const handleCopySnippet = (snippet: string) => {
    navigator.clipboard.writeText(snippet)
    alert("Snippet disalin ke clipboard!")
  }

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/tour?scene=${encodeURIComponent(currentScene.id)}`
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      // Abaikan jika clipboard ditolak
    }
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
    <div className="fixed inset-0 h-dvh w-full overflow-hidden bg-black">
      {isPhotoScene ? (
        <PhotoViewer
          ref={photoRef}
          scene={currentScene as PhotoScene}
          onSceneChange={handleSceneChange}
          showHotspots={false}
          enableInstructions={false}
          onEditorClick={isEditorMode ? handleEditorClick : undefined}
          isEditorMode={isEditorMode}
          waiting={isLoading}
          customImage={customImage || undefined}
        />
      ) : (
        <Suspense
          fallback={
            <div className="flex h-full w-full items-center justify-center bg-black text-sm text-white/80">
              Memuat panorama 360°...
            </div>
          }
        >
          <PanoramaViewer
            ref={panoramaRef}
            initialSceneId={currentSceneId}
            activeSceneId={currentSceneId}
            onSceneChange={handleSceneChange}
            showHotspots={false}
          />
        </Suspense>
      )}

      {/* Top Bar */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex min-w-0 items-center gap-3 bg-gradient-to-b from-black/60 to-transparent px-3 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:gap-4 sm:px-6 sm:pb-4 sm:pt-4">
        <div className="pointer-events-auto flex min-w-0 items-center gap-3">
          <Link
            to="/"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20"
            aria-label="Kembali ke beranda"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <div className="min-w-0">
            <SceneNamePanel
              sceneId={currentScene.id}
              mode="tour"
              defaultName={currentScene.name}
              className="truncate text-base font-bold text-white drop-shadow-lg sm:text-2xl"
            />
            {currentScene.description && (
              <p className="line-clamp-2 text-[11px] text-white/80 sm:line-clamp-none sm:text-xs">
                {currentScene.description}
              </p>
            )}
          </div>
        </div>
      </header>

      {/* Scene List Panel */}
      <aside
        className={cn(
          "pointer-events-none absolute inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5rem)] top-auto z-20 flex h-auto max-h-[min(65dvh,calc(100dvh_-_12rem))] w-auto max-w-none flex-col gap-2 overflow-hidden rounded-2xl border border-white/20 bg-slate-950/85 p-3 shadow-xl backdrop-blur-md transition-all duration-300 motion-reduce:transition-none sm:inset-x-auto sm:left-4 sm:top-20 sm:bottom-auto sm:h-auto sm:max-h-[65vh] sm:w-full sm:max-w-[340px] sm:rounded-2xl sm:border-white/20 sm:bg-white/10 sm:p-4",
          sceneListOpen
            ? "translate-y-0 opacity-100"
            : "translate-y-[calc(100%_+_5rem)] opacity-0 sm:-left-full sm:translate-y-0"
        )}
      >
        <div className="pointer-events-auto flex shrink-0 flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Daftar Scene</h2>
            <button
              type="button"
              onClick={() => setSceneListOpen(false)}
              className="flex size-11 items-center justify-center rounded-full bg-white/10 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:hidden"
              aria-label="Tutup daftar scene"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/60" />
            <input
              type="search"
              aria-label="Cari scene"
              placeholder="Cari scene..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-w-0 rounded-xl border border-white/20 bg-white/10 px-3 py-2 pl-9 text-base text-white placeholder-white/60 backdrop-blur-md focus:border-[#1e6fe8] focus:outline-none sm:text-sm"
            />
          </div>
          {showTourGuide && (
            <div className="relative rounded-xl border border-white/15 bg-slate-950/45 p-3 pr-10 text-xs text-white/85">
              <button
                type="button"
                onClick={() => setShowTourGuide(false)}
                aria-label="Tutup petunjuk"
                className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full text-white/75 transition hover:bg-white/15 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
              <p className="font-semibold text-white">Petunjuk jelajah</p>
              <p className="mt-1">
                Pilih lokasi dari daftar. Seret foto untuk melihat sekeliling;
                cubit, gulir, atau gunakan tombol untuk memperbesar.
              </p>
            </div>
          )}
          <LocationInfoPanel
            sceneId={currentScene.id}
            className="max-w-full"
          />
        </div>

        <div className="pointer-events-auto min-h-0 flex-1 overflow-y-auto overscroll-contain">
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
                      <SceneNamePanel
                        sceneId={scene.id}
                        defaultName={scene.name}
                        className="block truncate text-sm font-semibold"
                      />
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
          aria-label="Buka daftar scene"
          className="pointer-events-auto absolute bottom-[calc(env(safe-area-inset-bottom)+5rem)] left-3 z-20 flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-white backdrop-blur-md transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:hidden"
        >
          <span className="text-sm font-semibold">Daftar Scene</span>
        </button>
      )}

      {/* Control Menu Bar */}
      <div className="pointer-events-none absolute bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] right-3 z-20 sm:bottom-4 sm:right-4">
        <div className="pointer-events-auto flex items-center gap-1 rounded-2xl bg-white/90 p-2 shadow-lg backdrop-blur-md">
          <TombolPeta
            variant="tour"
            size="toolbar"
            buttonRef={petaPopup.triggerRef}
            isExpanded={petaPopup.isOpen}
            onClick={petaPopup.open}
          />
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="flex size-11 items-center justify-center rounded-xl bg-gray-100 text-gray-700 transition hover:bg-gray-200 hover:text-gray-900 sm:size-10"
            aria-label={copiedLink ? "Tautan lokasi disalin" : "Salin tautan lokasi"}
            title={copiedLink ? "Tautan disalin!" : "Salin tautan lokasi"}
          >
            {copiedLink ? (
              <Check className="size-5 text-emerald-600" aria-hidden="true" />
            ) : (
              <Share2 className="size-5" aria-hidden="true" />
            )}
          </button>
          <span aria-hidden="true" className="mx-0.5 h-6 w-px bg-gray-300" />
          <button
            type="button"
            onClick={handleZoomIn}
            className="flex size-11 items-center justify-center rounded-xl bg-gray-100 text-gray-700 transition hover:bg-gray-200 hover:text-gray-900 sm:size-10"
            aria-label="Perbesar"
          >
            <Plus className="size-5" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            className="flex size-11 items-center justify-center rounded-xl bg-gray-100 text-gray-700 transition hover:bg-gray-200 hover:text-gray-900 sm:size-10"
            aria-label="Perkecil"
          >
            <Minus className="size-5" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="flex size-11 items-center justify-center rounded-xl bg-gray-100 text-gray-700 transition hover:bg-gray-200 hover:text-gray-900 sm:size-10"
            aria-label="Reset tampilan"
          >
            <RotateCcw className="size-5" />
          </button>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="flex size-11 items-center justify-center rounded-xl bg-gray-100 text-gray-700 transition hover:bg-gray-200 hover:text-gray-900 sm:size-10"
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
      <PetaPopup
        {...petaTeks}
        isOpen={petaPopup.isOpen}
        onClose={petaPopup.close}
        triggerRef={petaPopup.triggerRef}
        currentSceneId={currentScene.id}
        onSelectScene={handleSceneChange}
      />
    </div>
  )
}
