import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom"
import {
  ArrowLeft,
  Check,
  Eye,
  Maximize,
  Minimize,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  Undo2,
  X,
} from "lucide-react"
import { EditorMode } from "@/components/tour/EditorMode"
import { LocationInfoPanel } from "@/components/tour/LocationInfoPanel"
import { SceneNamePanel } from "@/components/tour/SceneNamePanel"
import { PhotoViewer, type PhotoViewerRef } from "@/components/tour/PhotoViewer"
import { PetaPopup, TombolPeta } from "@/components/ui/peta-popup"
import { usePetaPopup } from "@/components/ui/use-peta-popup"
import {
  START_JALAN_SCENE_ID,
  getJalanSceneById,
} from "@/data/jalan"
import { saveJalanProgress } from "@/data/jalanProgress"
import { petaTeks } from "@/data/petaTeks"
import { recordVisit } from "@/lib/auth"
import { useMulaiTurSceneId, useSceneInfo } from "@/hooks/useSceneInfo"

interface JalanLocationState {
  jalanHistory?: string[]
  journeyStep?: number
  resumedFromSavedProgress?: boolean
}

export function Jalan() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()

  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isInformationVisible, setIsInformationVisible] = useState(true)
  const [copiedLink, setCopiedLink] = useState(false)
  const [isEditorMode, setIsEditorMode] = useState(false)
  const [editorClickedPoint, setEditorClickedPoint] = useState<{
    x: number
    y: number
  } | null>(null)

  const photoRef = useRef<PhotoViewerRef>(null)
  const petaPopup = usePetaPopup()

  const rawSceneParam = searchParams.get("scene")
  const { mulaiTurSceneId, isMulaiTurLoaded } = useMulaiTurSceneId(START_JALAN_SCENE_ID)
  const configuredStartScene = getJalanSceneById(mulaiTurSceneId)
  const fallbackScene = configuredStartScene ?? getJalanSceneById(START_JALAN_SCENE_ID)!
  const effectiveStartId = fallbackScene.id

  const matchedScene = getJalanSceneById(rawSceneParam)
  const baseScene = matchedScene ?? fallbackScene

  // Ambil info scene dari database (foto pengganti & label kustom)
  const { sceneInfo, isLoading } = useSceneInfo(baseScene.id, "jalan")
  const customImage = sceneInfo?.foto_path || null

  const currentScene = useMemo(() => {
    const hotspotLabels = sceneInfo?.hotspot_labels
    const markerLabels = sceneInfo?.marker_labels
    if (!hotspotLabels && !markerLabels) return baseScene

    return {
      ...baseScene,
      hotspots: hotspotLabels
        ? baseScene.hotspots.map((hotspot, index) => ({
            ...hotspot,
            label: hotspotLabels[`hotspot-${index}`]?.trim() || hotspot.label,
          }))
        : baseScene.hotspots,
      markers: markerLabels
        ? baseScene.markers.map((marker, index) => ({
            ...marker,
            label: markerLabels[`marker-${index}`]?.trim() || marker.label,
          }))
        : baseScene.markers,
    }
  }, [baseScene, sceneInfo])

  const locationState = location.state as JalanLocationState | null
  const historyStack = useMemo(
    () =>
      Array.isArray(locationState?.jalanHistory)
        ? locationState.jalanHistory
        : [],
    [locationState]
  )
  const journeyStep =
    typeof locationState?.journeyStep === "number" &&
    Number.isSafeInteger(locationState.journeyStep) &&
    locationState.journeyStep > 0
      ? locationState.journeyStep
      : historyStack.length + 1
  const previousSceneId =
    historyStack.length > 0 ? historyStack[historyStack.length - 1] : null
  const previousScene = getJalanSceneById(previousSceneId)

  // Redirect invalid ?scene= back to starting scene cleanly
  useEffect(() => {
    if (rawSceneParam && !matchedScene && isMulaiTurLoaded) {
      setSearchParams({ scene: effectiveStartId }, { replace: true })
    }
  }, [rawSceneParam, matchedScene, isMulaiTurLoaded, effectiveStartId, setSearchParams])

  useEffect(() => {
    saveJalanProgress(currentScene.id, journeyStep, historyStack)
  }, [currentScene.id, journeyStep, historyStack])

  // Catat kunjungan saat scene berubah
  useEffect(() => {
    recordVisit(currentScene.id, "jalan")
  }, [currentScene.id])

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

  const handleGoBackStep = useCallback(() => {
    if (previousScene) {
      if (locationState?.resumedFromSavedProgress) {
        navigate(`/jalan?scene=${previousScene.id}`, {
          replace: true,
          state: {
            jalanHistory: historyStack.slice(0, -1),
            journeyStep: journeyStep - 1,
            resumedFromSavedProgress: true,
          } satisfies JalanLocationState,
        })
        return
      }

      navigate(-1)
      return
    }
    if (currentScene.id !== effectiveStartId) {
      navigate(`/jalan?scene=${effectiveStartId}`, {
        state: { jalanHistory: [], journeyStep: 1 } satisfies JalanLocationState,
      })
    }
  }, [
    previousScene,
    currentScene.id,
    effectiveStartId,
    historyStack,
    journeyStep,
    locationState,
    navigate,
  ])

  const handleSceneChange = useCallback(
    (sceneId: string) => {
      const valid = getJalanSceneById(sceneId)
      const nextId = valid ? valid.id : effectiveStartId
      if (nextId === currentScene.id) return

      // Tujuan = lokasi sebelumnya: mundur, jangan menambah riwayat
      if (nextId === previousScene?.id) {
        handleGoBackStep()
        return
      }

      const nextHistory = [...historyStack, currentScene.id]
      navigate(`/jalan?scene=${nextId}`, {
        state: {
          jalanHistory: nextHistory,
          journeyStep: journeyStep + 1,
          resumedFromSavedProgress:
            locationState?.resumedFromSavedProgress || undefined,
        } satisfies JalanLocationState,
      })
      setEditorClickedPoint(null)
    },
    [
      currentScene.id,
      previousScene,
      handleGoBackStep,
      historyStack,
      journeyStep,
      effectiveStartId,
      locationState,
      navigate,
    ]
  )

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

  const handleCopyShareLink = useCallback(async () => {
    const shareUrl = `${window.location.origin}/jalan?scene=${encodeURIComponent(currentScene.id)}`
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      // Abaikan jika clipboard ditolak
    }
  }, [currentScene.id])

  const showBackStepButton =
    Boolean(previousScene) || currentScene.id !== effectiveStartId
  const backStepLabel = previousScene
    ? `Kembali ke ${previousScene.name}`
    : `Ke ${fallbackScene.name}`

  return (
    <main className="fixed inset-0 h-dvh w-full overflow-hidden bg-slate-950">
      <PhotoViewer
        ref={photoRef}
        scene={currentScene}
        markers={currentScene.markers}
        clampHotspotsMargin={80}
        showInformation={isInformationVisible}
        onSceneChange={handleSceneChange}
        onEditorClick={
          import.meta.env.DEV && isEditorMode
            ? (x, y) => setEditorClickedPoint({ x, y })
            : undefined
        }
        isEditorMode={import.meta.env.DEV && isEditorMode}
        waiting={isLoading || (!rawSceneParam && !isMulaiTurLoaded)}
        customImage={customImage || undefined}
      />

      {/* Minimal HUD: Beranda button + Location Name + Zoom + Fullscreen */}
      <header
        className={`pointer-events-none absolute inset-x-0 top-0 z-40 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 bg-gradient-to-b from-slate-950/70 via-slate-950/30 to-transparent px-3 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:flex sm:justify-between sm:px-6 sm:pb-4 sm:pt-4 ${
          isInformationVisible ? "gap-y-2 sm:gap-3" : "gap-y-0 sm:gap-0"
        }`}
      >
        <div
          aria-hidden={!isInformationVisible}
          className={`pointer-events-auto col-span-2 row-start-2 grid min-w-0 overflow-hidden transition-[grid-template-rows,opacity,max-width] duration-200 motion-reduce:transition-none sm:order-2 sm:col-auto sm:row-auto ${
            isInformationVisible
              ? "grid-rows-[1fr] opacity-100 sm:flex-1"
              : "pointer-events-none grid-rows-[0fr] opacity-0 sm:max-w-0 sm:flex-none"
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            <SceneNamePanel
              sceneId={currentScene.id}
              mode="jalan"
              defaultName={currentScene.name}
              className="truncate text-base font-bold text-white drop-shadow-md sm:text-xl"
            />
            <LocationInfoPanel
              sceneId={currentScene.id}
              mode="jalan"
              className="mt-1 w-full max-w-none sm:max-w-[260px]"
            />
            <span
              role="status"
              aria-label={`Langkah ${journeyStep} dalam tur`}
              className="mt-1 inline-flex rounded-full border border-white/20 bg-slate-900/55 px-2 py-0.5 text-[11px] font-medium text-white/85"
            >
              Langkah {journeyStep}
            </span>
          </div>
        </div>

        <div
          aria-hidden={!isInformationVisible}
          className={`pointer-events-auto col-start-1 row-start-1 overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-200 motion-reduce:transition-none sm:order-1 sm:col-auto sm:row-auto ${
            isInformationVisible
              ? "max-w-32 opacity-100"
              : "pointer-events-none max-w-0 opacity-0"
          }`}
        >
          <Link
            to="/"
            aria-label="Kembali ke beranda"
            tabIndex={isInformationVisible ? undefined : -1}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-white/20 bg-slate-900/65 px-3 text-sm font-semibold text-white shadow-lg backdrop-blur-md transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:h-10 sm:px-3.5"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Beranda</span>
          </Link>
        </div>

        {/* Zoom & Fullscreen toolbar */}
        <div
          role="toolbar"
          aria-label="Kontrol tampilan foto"
          className="pointer-events-auto col-start-2 row-start-1 flex shrink-0 items-center justify-self-end gap-0 rounded-full border border-white/20 bg-slate-900/65 p-0.5 text-white shadow-lg backdrop-blur-md sm:order-3 sm:gap-1 sm:p-1"
        >
          <TombolPeta
            variant="jalan"
            size="toolbar"
            buttonRef={petaPopup.triggerRef}
            isExpanded={petaPopup.isOpen}
            onClick={petaPopup.open}
            className="mx-0.5"
          />
          <button
            type="button"
            onClick={handleCopyShareLink}
            aria-label={copiedLink ? "Tautan lokasi disalin" : "Salin tautan lokasi"}
            title={copiedLink ? "Tautan disalin!" : "Salin tautan lokasi"}
            className="flex size-10 items-center justify-center rounded-full transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            {copiedLink ? (
              <Check className="size-4 text-emerald-400" aria-hidden="true" />
            ) : (
              <Share2 className="size-4" aria-hidden="true" />
            )}
          </button>
          <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-white/20" />
          <button
            type="button"
            onClick={() => photoRef.current?.zoomIn()}
            aria-label="Perbesar foto"
            className="flex size-10 items-center justify-center rounded-full transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => photoRef.current?.zoomOut()}
            aria-label="Perkecil foto"
            className="flex size-10 items-center justify-center rounded-full transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => photoRef.current?.resetView()}
            aria-label="Reset zoom dan posisi"
            className="flex size-10 items-center justify-center rounded-full transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
          </button>
          <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-white/20" />
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? "Keluar layar penuh" : "Layar penuh"}
            className="flex size-10 items-center justify-center rounded-full transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            {isFullscreen ? (
              <Minimize className="size-4" aria-hidden="true" />
            ) : (
              <Maximize className="size-4" aria-hidden="true" />
            )}
          </button>
          <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-white/20" />
          <button
            type="button"
            onClick={() => setIsInformationVisible((visible) => !visible)}
            aria-label={
              isInformationVisible ? "Sembunyikan informasi" : "Tampilkan informasi"
            }
            title={
              isInformationVisible ? "Sembunyikan informasi" : "Tampilkan informasi"
            }
            className="flex size-10 items-center justify-center rounded-full transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            {isInformationVisible ? (
              <X className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Bottom-center "Lokasi Sebelumnya" button */}
      {showBackStepButton && (
        <div
          aria-hidden={!isInformationVisible}
          className={`pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 flex justify-center overflow-hidden px-3 transition-[max-height,opacity] duration-200 motion-reduce:transition-none sm:bottom-4 sm:px-4 ${
            isInformationVisible ? "max-h-16 opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <button
            type="button"
            onClick={handleGoBackStep}
            tabIndex={isInformationVisible ? undefined : -1}
            className="pointer-events-auto inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border border-white/25 bg-slate-900/75 px-4 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur-md transition hover:bg-[#1e6fe8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-0 sm:px-5 sm:py-2.5 sm:text-sm"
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
      <PetaPopup
        {...petaTeks}
        isOpen={petaPopup.isOpen}
        onClose={petaPopup.close}
        triggerRef={petaPopup.triggerRef}
        currentSceneId={currentScene.id}
        onSelectScene={handleSceneChange}
      />
    </main>
  )
}
