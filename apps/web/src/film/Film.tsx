import React, { useMemo } from 'react';
import { SCENES, Scene } from '@/components/landing/scenes/index.js';

/**
 * One tour scene alone at 1600×1000, for apps/video/scripts/media.mjs to record (the video is
 * composed in Remotion). It plays once and holds its last step instead of looping.
 */
export const Film: React.FC<{ seg: string }> = ({ seg }) => {
  const looped = SCENES[seg];
  const scene = useMemo(
    () => looped && { ...looped, durations: [...looped.durations.slice(0, -1), 600_000] },
    [looped],
  );
  if (!scene) return null;
  return (
    <main className="h-[1000px] w-[1600px] overflow-hidden bg-background">
      <Scene def={scene} active />
    </main>
  );
};
