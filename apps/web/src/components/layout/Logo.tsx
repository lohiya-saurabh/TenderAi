import React from 'react';

/**
 * The TenderPulse mark: a solid tender page with a folded corner and one line swept by the
 * marker, which runs off the page's edge (docs/DESIGN.md). Ink and paper come from the theme
 * tokens, so the page inverts in dark scopes; the marker is `brand-marker`, the same bright
 * yellow in both themes. Square, so it also serves as the favicon.
 */
export const LogoMark: React.FC<{ className?: string }> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M5 2.5h10.2L20 7.3v14.2H5z"
      className="fill-foreground stroke-foreground"
      strokeWidth="1"
      strokeLinejoin="round"
    />
    <path d="M15.2 2.5v4.8H20z" className="fill-background" />
    <path d="M15.2 2.5v4.8H20z" className="fill-foreground/45" />
    <rect x="7.5" y="9.4" width="7.5" height="1.5" rx=".75" className="fill-background" />
    <rect x="2" y="12.5" width="15.5" height="3.6" rx=".9" className="fill-brand-marker" />
    <rect x="7.5" y="18.2" width="5.5" height="1.5" rx=".75" className="fill-background" />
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
