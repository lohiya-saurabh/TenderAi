import React from 'react';

/**
 * The TenderPulse mark: three lines of a tender with the middle one swept by the marker, the
 * line that matters (docs/DESIGN.md). Square-cut bars; ink comes from the theme so it inverts in
 * dark scopes, the marker is `brand-marker`, the same bright yellow in both themes. Square, so it
 * also serves as the favicon.
 */
export const LogoMark: React.FC<{ className?: string }> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="3" y="4" width="18" height="3.4" className="fill-foreground" />
    <rect x="3" y="10.3" width="18" height="3.4" className="fill-brand-marker" />
    <rect x="3" y="16.6" width="11" height="3.4" className="fill-foreground" />
  </svg>
);

export const Logo: React.FC<{ tagline?: string }> = ({ tagline }) => (
  <span className="flex items-center gap-2">
    <LogoMark className="h-6 w-6" />
    <span className="flex flex-col leading-none">
      <span className="text-xl font-semibold tracking-[-0.035em] text-foreground">TenderPulse</span>
      {tagline && <span className="mt-1 text-2xs text-muted-foreground">{tagline}</span>}
    </span>
  </span>
);
