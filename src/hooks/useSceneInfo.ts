import { useState, useEffect } from "react";

interface SceneInfo {
  scene_id: string;
  nama: string | null;
  deskripsi: string | null;
  fungsi_utama: string | null;
}

export function useSceneInfo(sceneId: string) {
  const [sceneInfo, setSceneInfo] = useState<SceneInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchSceneInfo = async () => {
      try {
        const response = await fetch(`/api/scene-info/${sceneId}`);
        if (response.ok) {
          const data = await response.json();
          setSceneInfo(data);
        }
      } catch {
        // Gagal diam-diam
      } finally {
        setIsLoading(false);
      }
    };

    fetchSceneInfo();
  }, [sceneId]);

  return { sceneInfo, isLoading };
}
