import { useState, useEffect } from "react";

export interface SceneInfo {
  scene_id: string;
  mode?: string;
  nama: string | null;
  deskripsi: string | null;
  fungsi_utama: string | null;
  foto_path: string | null;
  hotspot_labels?: Record<string, string> | null;
  marker_labels?: Record<string, string> | null;
}

export function useMulaiTurSceneId(defaultSceneId: string) {
  const [sceneId, setSceneId] = useState(defaultSceneId);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const fetchMulaiTur = async () => {
      try {
        const res = await fetch("/api/scene-info/pengaturan/mulai-tur", {
          signal: controller.signal,
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.scene_id && !controller.signal.aborted) {
            setSceneId(data.scene_id);
          }
        }
      } catch {
        // Pakai default jika gagal
      } finally {
        if (!controller.signal.aborted) setIsLoaded(true);
      }
    };

    fetchMulaiTur();
    return () => controller.abort();
  }, []);

  return { mulaiTurSceneId: sceneId, isMulaiTurLoaded: isLoaded };
}

export function useSceneInfo(sceneId: string, mode?: string) {
  const key = `${sceneId}|${mode ?? ""}`;
  // Data disimpan bersama kuncinya, agar data scene lain tidak pernah terpakai
  const [result, setResult] = useState<{
    key: string;
    data: SceneInfo | null;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const fetchSceneInfo = async () => {
      let data: SceneInfo | null = null;
      try {
        const url = mode
          ? `/api/scene-info/${sceneId}?mode=${mode}`
          : `/api/scene-info/${sceneId}`;
        const response = await fetch(url, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (response.ok) data = await response.json();
      } catch {
        // Gagal diam-diam, pakai data bawaan
      }
      if (!controller.signal.aborted) setResult({ key, data });
    };

    fetchSceneInfo();
    return () => controller.abort();
  }, [key, sceneId, mode]);

  const isCurrent = result?.key === key;
  return {
    sceneInfo: isCurrent ? result.data : null,
    isLoading: !isCurrent,
  };
}