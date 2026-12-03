import React, { useMemo } from 'react';
import { LogoMark } from '@/components/layout/Logo.js';
import { Badge } from '@/components/common/Badge.js';
import { FEATURES } from '@/components/landing/FeatureShowcase.js';
import { SCENES, Scene } from '@/components/landing/scenes/index.js';

/**
 * One 1920×1080 segment of the pitch film (scripts/pitch-video). The recorder opens
 * `film.html?seg=<id>` per segment and drives time itself; this only lays the segment out.
 * Product segments reuse the landing tour's scenes and copy, so the film shows what ships.
 */
const Brand: React.FC<{ size?: 'lg' | 'sm' }> = ({ size = 'lg' }) => (
  <span className="flex items-center gap-3">
    <LogoMark className={size === 'lg' ? 'h-16 w-16' : 'h-8 w-8'} />
    <span className={`font-display ${size === 'lg' ? 'text-6xl' : 'text-2xl'}`}>TenderPulse</span>
  </span>
);

const Headline: React.FC = () => (
  <h1 className="m-0 max-w-5xl text-balance text-center font-display text-7xl font-normal leading-tight">
    Catch every{' '}
    <span className="relative">
      <span
        aria-hidden="true"
        className="tp-marker absolute inset-x-[-0.06em] bottom-[0.08em] top-[0.42em] rounded-sm bg-marker/55"
        style={{ animationDelay: '900ms' }}
      />
      <em className="relative font-normal italic">disqualifying</em>
    </span>{' '}
    clause before you submit.
  </h1>
);

const Card: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex h-full flex-col items-center justify-center gap-12 px-24 text-center">
    {children}
  </div>
);

export const Film: React.FC<{ seg: string }> = ({ seg }) => {
  const index = FEATURES.findIndex((f) => f.id === seg);
  const feature = FEATURES[index];
  const looped = SCENES[seg];
  // The film plays each scene once and holds its last step instead of looping.
  const scene = useMemo(
    () => looped && { ...looped, durations: [...looped.durations.slice(0, -1), 600_000] },
    [looped],
  );

  return (
    <main className="h-[1080px] w-[1920px] overflow-hidden bg-background text-foreground">
      {seg === 'title' && (
        <Card>
          <span className="tp-rise">
            <Brand />
          </span>
          <span className="tp-rise" style={{ animationDelay: '300ms' }}>
            <Headline />
          </span>
        </Card>
      )}
      {seg === 'intro' && (
        <Card>
          <p className="tp-rise m-0 text-2xl text-muted-foreground">
            <span className="font-display text-primary">§</span> Bid assurance for large works
            tenders
          </p>
          <p
            className="tp-rise m-0 max-w-5xl text-balance font-display text-6xl leading-tight"
            style={{ animationDelay: '250ms' }}
          >
            Every page read. Every requirement quoted, with its page.
          </p>
        </Card>
      )}
      {seg === 'end' && (
        <Card>
          <span className="tp-rise">
            <Brand />
          </span>
          <span className="tp-rise" style={{ animationDelay: '250ms' }}>
            <Headline />
          </span>
          <span
            className="tp-rise rounded-md bg-primary px-8 py-4 text-2xl font-semibold text-primary-foreground"
            style={{ animationDelay: '600ms' }}
          >
            Start free
          </span>
        </Card>
      )}
      {feature && scene && (
        <div className="grid h-full grid-cols-[520px_1fr] items-center gap-16 px-24">
          <div className="space-y-6">
            <p className="tp-rise m-0 font-mono text-xl text-muted-foreground">
              <span className="font-display text-primary">§</span>{' '}
              {String(index + 1).padStart(2, '0')} / {String(FEATURES.length).padStart(2, '0')}
            </p>
            <h2
              className="tp-rise m-0 text-balance font-display text-6xl font-normal leading-tight"
              style={{ animationDelay: '120ms' }}
            >
              {feature.title}
            </h2>
            <p
              className="tp-rise m-0 text-2xl leading-relaxed text-muted-foreground"
              style={{ animationDelay: '240ms' }}
            >
              {feature.body}
            </p>
          </div>
          <div className="space-y-4">
            <div className="tp-rise aspect-[8/5] overflow-hidden rounded-xl border border-border bg-card shadow-page">
              <Scene def={scene} active />
            </div>
            <div className="flex items-center justify-between">
              <Brand size="sm" />
              <Badge variant="neutral">Example data</Badge>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
