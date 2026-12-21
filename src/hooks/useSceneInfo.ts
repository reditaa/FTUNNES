import { useState, useEffect } from "react";

interface SceneInfo {
  scene_id: string;
  mode?: string;
  nama: string | null;
  deskripsi: string | null;
  fungsi_utama: string | null;
  foto_path: string | null;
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