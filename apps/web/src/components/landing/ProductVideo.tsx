import React, { useState } from 'react';
import { Play } from 'lucide-react';

/**
 * Product video frame (16:9). With no `src` it shows the poster and a "Video coming soon" state.
 * With a self-hosted `src` (and optional WebVTT `captions`) the poster becomes a click-to-play
 * button; the video never autoplays on its own.
 */
interface ProductVideoProps {
  src?: string;
  captions?: string;
  posterLight: string;
  posterDark: string;
  title: string;
}

export const ProductVideo: React.FC<ProductVideoProps> = ({
  src,
  captions,
  posterLight,
  posterDark,
  title,
}) => {
  const [playing, setPlaying] = useState(false);

  if (src && playing) {
    return (
      <div className="tp-frame aspect-video overflow-hidden rounded-xl border border-border bg-card shadow-page">
        <video className="h-full w-full" src={src} controls autoPlay playsInline title={title}>
          {captions && (
            <track kind="captions" src={captions} srcLang="en" label="English" default />
          )}
        </video>
      </div>
    );
  }

  return (
    <div className="tp-frame relative aspect-video overflow-hidden rounded-xl border border-border bg-card shadow-page">
      <img
        src={posterLight}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover object-top opacity-40 blur-sm dark:hidden"
      />
      <img
        src={posterDark}
        alt=""
        loading="lazy"
        decoding="async"
        className="hidden h-full w-full object-cover object-top opacity-40 blur-sm dark:block"
      />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-background/40 p-6 text-center">
        <button
          type="button"
          onClick={() => setPlaying(true)}
          disabled={!src}
          aria-label={src ? `Play: ${title}` : `${title} (coming soon)`}
          className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-pin transition-transform duration-200 ease-out hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-95 disabled:cursor-default disabled:hover:scale-100"
        >
          <Play className="ml-0.5 h-6 w-6" fill="currentColor" />
        </button>
        <div className="space-y-1">
          <p className="m-0 text-base font-semibold text-foreground">{title}</p>
          {!src && <p className="m-0 text-sm text-muted-foreground">Video coming soon</p>}
        </div>
      </div>
    </div>
  );
};
