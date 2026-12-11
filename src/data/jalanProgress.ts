import { getJalanSceneById, type JalanScene } from "@/data/jalan"

const STORAGE_KEY = "ftunnes:last-jalan-progress:v2"

export interface SavedJalanProgress {
  scene: JalanScene
  step: number
  history: string[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null
}

export function getSavedJalanProgress(): SavedJalanProgress | null {
  if (typeof window === "undefined") return null

  let raw: string | null
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch (error) {
    console.error("Tidak dapat membaca progres tur jalan kaki.", error)
    return null
  }

  if (raw === null) return null

  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch (error) {
    console.error("Data progres tur jalan kaki tidak valid.", error)
    return null
  }

  if (
    !isRecord(value) ||
    typeof value.sceneId !== "string" ||
    typeof value.step !== "number" ||
    !Number.isSafeInteger(value.step) ||
    value.step < 1 ||
    !Array.isArray(value.history) ||
    !value.history.every(
      (sceneId): sceneId is string =>
        typeof sceneId === "string" && Boolean(getJalanSceneById(sceneId))
    ) ||
    value.step !== value.history.length + 1
  ) {
    console.error("Data progres tur jalan kaki memiliki format yang tidak valid.")
    return null
  }

  const scene = getJalanSceneById(value.sceneId)
  if (!scene) {
    console.error(`Progres tur tersimpan mengarah ke scene yang tidak ditemukan: "${value.sceneId}".`)
    return null
  }

  return { scene, step: value.step, history: value.history }
}

export function saveJalanProgress(
  sceneId: string,
  step: number,
  history: string[]
): void {
  if (!getJalanSceneById(sceneId)) {
    throw new Error(`Tidak dapat menyimpan progres untuk scene yang tidak ditemukan: "${sceneId}".`)
  }
  if (!Number.isSafeInteger(step) || step < 1) {
    throw new Error(`Langkah tur tidak valid: "${step}".`)
  }
  if (
    !history.every((id) => Boolean(getJalanSceneById(id))) ||
    step !== history.length + 1
  ) {
    throw new Error("Riwayat tur tidak sesuai dengan langkah yang akan disimpan.")
  }
  if (typeof window === "undefined") return

  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ sceneId, step, history })
    )
  } catch (error) {
    console.error("Tidak dapat menyimpan progres tur jalan kaki.", error)
  }
}
