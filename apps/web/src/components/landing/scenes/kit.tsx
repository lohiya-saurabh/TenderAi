import React from 'react';
import { MousePointer2 } from 'lucide-react';

/** Example tender used by every scene (the golden extraction fixture's document). */
export const DOC = 'NIT_NH48_Package3.pdf';

/** Enter transition: hidden until `on`, then fades and settles in. */
export const show = (on: boolean, from = 'translate-y-1') =>
  `transition-[opacity,transform] duration-500 ease-out ${on ? 'opacity-100 translate-x-0 translate-y-0 scale-100' : `opacity-0 ${from}`}`;

/** Stagger for lists that enter together. */
export const lag = (i: number, step = 120): React.CSSProperties => ({
  transitionDelay: `${i * step}ms`,
});

export const Panel: React.FC<{ title?: string; className?: string; children: React.ReactNode }> = ({
  title,
  className = '',
  children,
}) => (
  <div className={`rounded-lg border border-border bg-card ${className}`}>
    {title && (
      <p className="m-0 border-b border-border px-3 py-2 text-xs font-semibold text-foreground">
        {title}
      </p>
    )}
    {children}
  </div>
);

/** Clause and page reference, as the workspace prints it. */
export const Ref: React.FC<{ clause: string; page: number }> = ({ clause, page }) => (
  <span className="font-mono text-2xs text-muted-foreground">
    {clause} · p.{page}
  </span>
);

/**
 * A verbatim quote in the serif, with the marker swept under `mark` once `on`. The marker is an
 * inline background, so it follows the quote across wrapped lines (the signature stroke).
 */
export const Quote: React.FC<{ before?: string; mark: string; after?: string; on: boolean }> = ({
  before = '',
  mark,
  after = '',
  on,
}) => (
  <p className="m-0 font-display text-sm leading-relaxed text-foreground">
    {before}
    <span
      className="bg-no-repeat transition-[background-size] duration-1000 ease-out motion-reduce:transition-none"
      style={{
        backgroundImage: 'linear-gradient(hsl(var(--marker) / 0.55), hsl(var(--marker) / 0.55))',
        backgroundSize: on ? '100% 100%' : '0% 100%',
      }}
    >
      {mark}
    </span>
    {after}
  </p>
);

/** Pointer that glides between stage coordinates and dips when it presses. */
export const Cursor: React.FC<{ x: number; y: number; press?: boolean; on?: boolean }> = ({
  x,
  y,
  press = false,
  on = true,
}) => (
  <span
    className={`pointer-events-none absolute left-0 top-0 z-10 transition-[transform,opacity] duration-700 ease-in-out ${on ? 'opacity-100' : 'opacity-0'}`}
    style={{ transform: `translate(${x}px, ${y}px)` }}
  >
    <MousePointer2
      className={`h-5 w-5 fill-foreground stroke-background transition-transform duration-200 ${press ? 'scale-90' : 'scale-100'}`}
      strokeWidth={1.5}
    />
  </span>
);

/** Swaps between two pieces of content in place (e.g. a status chip changing). */
export const Swap: React.FC<{ on: boolean; from: React.ReactNode; to: React.ReactNode }> = ({
  on,
  from,
  to,
}) => (
  <span className="relative inline-grid">
    <span className={`col-start-1 row-start-1 ${show(!on, 'scale-95')}`}>{from}</span>
    <span className={`col-start-1 row-start-1 ${show(on, 'scale-95')}`}>{to}</span>
  </span>
);
