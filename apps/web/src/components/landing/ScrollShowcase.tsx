import React, { useEffect, useRef, useState } from 'react';
import { Badge } from '@/components/common/Badge.js';
import { FEATURES } from '@/components/landing/FeatureShowcase.js';
import { useReveal } from '@/hooks/useReveal.js';

/**
 * Desktop product tour driven by scrolling: the section pins to the viewport while the page
 * scrolls through it, and each stretch of scroll shows the next feature, its screenshot
 * crossfading on the right. Clicking a feature scrolls to its stretch. Phones use the tabbed
 * `FeatureShowcase` instead.
 */
const N = FEATURES.length;
/** Scroll distance per feature, in viewport heights. */
const STEP_SVH = 55;

export const ScrollShowcase: React.FC<{ head: React.ReactNode }> = ({ head }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const revealRef = useReveal<HTMLDivElement>();
  const [progress, setProgress] = useState(0);
  const active = Math.min(N - 1, Math.floor(progress * N));

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      setProgress(total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  const goTo = (i: number) => {
    const el = trackRef.current;
    if (!el) return;
    const total = el.offsetHeight - window.innerHeight;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: top + ((i + 0.5) / N) * total, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <div ref={trackRef} className="relative" style={{ height: `${100 + (N - 1) * STEP_SVH}svh` }}>
      <div
        ref={revealRef}
        className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden pt-16"
      >
        <div className="mx-auto w-full max-w-6xl px-8">
          {head}
          <div className="grid grid-cols-12 items-start gap-8">
            <ol className="relative col-span-4 m-0 mt-6 list-none space-y-1 p-0 pl-5">
              {/* Progress rail */}
              <span aria-hidden="true" className="absolute inset-y-1 left-0 w-px bg-border" />
              <span
                aria-hidden="true"
                className="absolute inset-y-1 left-0 w-px origin-top bg-primary"
                style={{ transform: `scaleY(${progress})` }}
              />
              {FEATURES.map((f, i) => {
                const on = i === active;
                return (
                  <li
                    key={f.id}
                    className="tp-reveal"
                    style={{ '--i': i + 3 } as React.CSSProperties}
                  >
                    <button
                      type="button"
                      onClick={() => goTo(i)}
                      aria-current={on ? 'step' : undefined}
                      className="group w-full rounded-md px-3 py-2 text-left transition-colors duration-150 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="flex items-baseline gap-3">
                        <span
                          className={`font-mono text-xs tabular-nums transition-colors duration-300 ${on ? 'text-primary' : 'text-muted-foreground'}`}
                        >
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span
                          className={`text-sm font-semibold transition-colors duration-300 ${on ? 'text-foreground' : 'text-muted-foreground'}`}
                        >
                          {f.title}
                        </span>
                      </span>
                      <span
                        className={`grid transition-[grid-template-rows] duration-500 ease-out motion-reduce:transition-none ${on ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                      >
                        <span className="overflow-hidden">
                          <span
                            className={`block pl-8 pt-1 text-sm leading-relaxed text-muted-foreground transition-opacity duration-500 ${on ? 'opacity-100' : 'opacity-0'}`}
                          >
                            {f.body}
                          </span>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <figure
              className="tp-reveal col-span-8 m-0 overflow-hidden rounded-xl border border-border bg-card shadow-page"
              style={{ '--i': 4 } as React.CSSProperties}
            >
              <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
                <span className="text-xs font-semibold text-foreground" aria-live="polite">
                  {FEATURES[active]?.title}
                </span>
                <Badge variant="neutral">Example data</Badge>
              </div>
              <div className="relative aspect-[16/10] bg-muted/40">
                {FEATURES.map((f, i) => {
                  const on = i === active;
                  const cls = `absolute inset-0 h-full w-full object-contain object-top transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none ${on ? 'scale-100 opacity-100' : 'scale-[0.985] opacity-0'}`;
                  return (
                    <React.Fragment key={f.id}>
                      <img
                        src={`/landing/${f.id}-light.webp`}
                        alt={on ? f.alt : ''}
                        aria-hidden={!on}
                        width={1440}
                        height={900}
                        decoding="async"
                        className={`${cls} dark:hidden`}
                      />
                      <img
                        src={`/landing/${f.id}-dark.webp`}
                        alt={on ? f.alt : ''}
                        aria-hidden={!on}
                        width={1440}
                        height={900}
                        decoding="async"
                        className={`${cls} hidden dark:block`}
                      />
                    </React.Fragment>
                  );
                })}
              </div>
            </figure>
          </div>
        </div>
      </div>
    </div>
  );
};
