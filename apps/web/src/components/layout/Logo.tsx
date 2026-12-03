import React from 'react';

/**
 * The TenderPulse mark: a tender page with one clause marked (docs/DESIGN.md), and the name
 * in the display serif. Colours come from tokens, so it follows the theme and the app
 * header's dark scope.
 */
export const LogoMark: React.FC<{ className?: string }> = ({ className = 'h-7 w-6' }) => (
  <svg viewBox="0 0 24 28" className={className} aria-hidden="true">
    <path
      d="M2.5 1.5h13l6 6v19h-19z"
      className="fill-card stroke-foreground"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M15.5 1.5v6h6"
      className="fill-none stroke-foreground"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <rect x="6" y="10.5" width="10" height="1.6" rx=".8" className="fill-foreground/35" />
    <rect x="4.75" y="14.25" width="14.5" height="5" rx="1.25" className="fill-marker" />
    <rect x="6" y="15.95" width="12" height="1.6" rx=".8" className="fill-foreground" />
    <rect x="6" y="22.25" width="8" height="1.6" rx=".8" className="fill-foreground/35" />
  </svg>
);

export const Logo: React.FC<{ tagline?: string }> = ({ tagline }) => (
  <span className="flex items-center gap-2.5">
    <LogoMark />
    <span className="flex flex-col leading-none">
      <span className="font-display text-xl tracking-[-0.01em] text-foreground">TenderPulse</span>
      {tagline && <span className="mt-1 text-2xs text-muted-foreground">{tagline}</span>}
    </span>
  </span>
);
