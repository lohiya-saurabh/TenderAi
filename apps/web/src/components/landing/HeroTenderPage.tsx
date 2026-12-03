/**
 * Landing hero visual: an example tender page being read. Clauses are marked one after another
 * and pinned with their page and clause number (the citation pin, docs/DESIGN.md). Example data,
 * labelled as such. Motion is CSS only and static under prefers-reduced-motion.
 */
import React, { useRef } from 'react';
import { Badge, type BadgeVariant } from '@/components/common/Badge.js';

const LINES: { text: string; mark?: number }[] = [
  { text: '4. Eligibility criteria' },
  { text: '4.1 The bidder shall be a registered entity under the applicable law.' },
  {
    text: '4.2 Average annual turnover in the last three financial years shall be at least the amount stated in the NIT.',
    mark: 0,
  },
  { text: '4.3 Joint ventures are permitted with not more than two members.' },
  {
    text: '4.4 The bidder shall have completed at least one similar work in the last seven years.',
    mark: 1,
  },
  { text: '4.5 Experience of a subsidiary shall not be counted.' },
  { text: '4.6 A valid ISO 9001 certificate shall be submitted with the bid.', mark: 2 },
];

const PINS: { title: string; refText: string; status: string; tone: BadgeVariant }[] = [
  { title: 'Average annual turnover', refText: 'p.14 · 4.2', status: 'Met', tone: 'success' },
  { title: 'One similar work completed', refText: 'p.14 · 4.4', status: 'Gap', tone: 'danger' },
  { title: 'ISO 9001 certificate', refText: 'p.14 · 4.6', status: 'Expired', tone: 'warning' },
];

const delay = (i: number, base = 1.2, step = 0.65) => ({ animationDelay: `${base + i * step}s` });

/** Tilts the composition a few degrees toward the pointer (fine pointers, motion allowed). */
function useTilt() {
  const ref = useRef<HTMLDivElement>(null);
  const allowed = () =>
    window.matchMedia?.('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onPointerMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || !allowed()) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--ry', `${(x * 6).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${(-y * 4).toFixed(2)}deg`);
  };
  const onPointerLeave = () => {
    ref.current?.style.removeProperty('--rx');
    ref.current?.style.removeProperty('--ry');
  };
  return { ref, onPointerMove, onPointerLeave };
}

export const HeroTenderPage: React.FC = () => {
  const tilt = useTilt();
  return (
    <figure
      className="tp-page-in relative m-0"
      aria-label="Example: three eligibility clauses marked on a tender page"
      onPointerMove={tilt.onPointerMove}
      onPointerLeave={tilt.onPointerLeave}
    >
      <div ref={tilt.ref} className="tp-tilt">
        {/* The page */}
        <div className="relative overflow-hidden rounded-lg border border-border bg-card shadow-page">
          <div className="flex items-center justify-between border-b border-border px-5 py-3">
            <span className="text-xs text-muted-foreground">
              Example · <span className="font-mono">NIT-2026-RD-041</span>
            </span>
            <span className="font-mono text-2xs text-muted-foreground">Page 14 of 212</span>
          </div>
          <div className="relative pb-24 pl-12 pr-6 pt-5">
            {/* Ruled margin */}
            <span aria-hidden="true" className="absolute inset-y-0 left-8 w-px bg-destructive/25" />
            {/* Reading line: sweeps down the page once */}
            <span aria-hidden="true" className="tp-scan pointer-events-none absolute inset-0">
              <span className="absolute inset-x-0 bottom-0 h-16 border-b border-primary/50 bg-gradient-to-b from-transparent to-primary/10" />
            </span>
            <div className="space-y-2.5 font-serif text-sm leading-relaxed text-foreground/85">
              {LINES.map((l, i) =>
                l.mark === undefined ? (
                  <p key={i} className={i === 0 ? 'm-0 font-semibold text-foreground' : 'm-0'}>
                    {l.text}
                  </p>
                ) : (
                  <p key={i} className="relative m-0">
                    <span
                      aria-hidden="true"
                      style={delay(l.mark)}
                      className="tp-marker absolute -inset-x-1 inset-y-0 rounded-sm bg-marker/45"
                    />
                    <span className="relative">{l.text}</span>
                  </p>
                ),
              )}
            </div>
          </div>
        </div>

        {/* Pinned clauses */}
        <ul className="relative z-10 m-0 -mt-10 ml-6 list-none space-y-2 p-0 sm:ml-16 sm:-mr-6">
          {PINS.map((p, i) => (
            <li
              key={p.title}
              style={delay(i, 1.6)}
              className="tp-pin flex items-center justify-between gap-3 rounded-lg border border-border bg-popover px-4 py-2.5 shadow-pin"
            >
              <div className="min-w-0">
                <p className="m-0 truncate text-sm font-medium text-foreground">{p.title}</p>
                <p className="m-0 font-mono text-2xs text-muted-foreground">{p.refText}</p>
              </div>
              <Badge variant={p.tone} size="sm" className="shrink-0">
                {p.status}
              </Badge>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
};
