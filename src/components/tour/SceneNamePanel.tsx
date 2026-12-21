import { useSceneInfo } from "@/hooks/useSceneInfo";

interface SceneNamePanelProps {
  sceneId: string
  mode?: string
  defaultName: string
  className?: string
}

export function SceneNamePanel({
  sceneId,
  mode,
  defaultName,
  className,
}: SceneNamePanelProps) {
  const { sceneInfo, isLoading } = useSceneInfo(sceneId, mode);

  if (isLoading) {
    return (
      <h1 className={className}>
        {defaultName}
      </h1>
    );
  }

  const displayName = sceneInfo?.nama || defaultName;

  return (
    <h1 className={className}>
      {displayName}
    </h1>
  );
}
