import React from 'react';

export interface SheetProps {
  /** Page number in the stack ("Page 2 of 8"). */
  page: number;
  /** Section number, marked in the left margin. */
  mark?: string;
  /** Line numbers and the margin rule down the left margin (default on). */
  lines?: boolean;
  /** A reviewer's note in the right margin, with the page it points to. */
  note?: { text: string; pageRef: string; highlight?: boolean; circled?: string };
}

/** Sheets on the landing page; "Page n of TOTAL". */
const TOTAL = 8;
const LINES = 60;
const TILT = [-0.18, 0.14, -0.08, 0.16];

/** Margin text drawn as generated content, so the faint marks are not page text. */
const Ink: React.FC<{ text: string; className: string }> = ({ text, className }) => (
  <span data-t={text} className={`before:content-[attr(data-t)] ${className}`} />
);

/*
 * Geometry, relative to the section's full width: the content column is max-w-6xl (72rem) with
 * lg:px-8, so its text starts at TEXT; the sheet reaches 7rem into the gutter (EDGE).
 */
const EDGE = 'max(1rem, calc(50% - 43rem))';
const TEXT = 'max(2rem, calc(50% - 34rem))';
const MARGIN = `calc(${TEXT} - ${EDGE} - 1.5rem)`;

/**
 * Marked-up pages behind the landing page (docs/DESIGN.md): each section sits on its own sheet
 * of a tender, slightly askew with a folded corner, line numbers and the section mark in its left
 * margin and a reviewer's pencil note in its right. Place it first inside a positioned section;
 * it sits behind the content (`-z-10`, the nearest `isolate` ancestor). Decorative and static;
 * shown from `xl`, the note from `wide` (1400px), where the gutters are wide enough.
 */
export const PageSheet: React.FC<SheetProps> = ({ page, mark, lines = true, note }) => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-0 inset-y-3.5 -z-10 hidden select-none xl:block"
    style={{ transform: `rotate(${TILT[page % TILT.length]}deg)` }}
  >
    <div
      className="absolute inset-y-0 translate-x-1.5 translate-y-1.5 border border-border/60 bg-card"
      style={{ left: EDGE, right: EDGE }}
    />
    <div
      className="absolute inset-y-0 border border-border bg-card shadow-sm"
      style={{ left: EDGE, right: EDGE }}
    >
      <span className="tp-sheet-fold absolute -right-px -top-px h-8 w-8 border-b border-l border-border" />
      <Ink
        text={`Page ${page} of ${TOTAL}`}
        className="absolute bottom-4 right-5 font-mono text-2xs text-muted-foreground/60"
      />
    </div>

    {/* Left margin: line numbers, the section mark, the margin rule. */}
    {lines && (
      <span
        className="absolute inset-y-0 w-px bg-destructive/10"
        style={{ left: `calc(${TEXT} - 1.5rem)` }}
      />
    )}
    <ol
      className="absolute inset-y-0 m-0 flex list-none flex-col items-end overflow-hidden p-0 pb-6 pt-4 font-mono text-2xs tabular-nums text-muted-foreground/25"
      style={{ left: EDGE, width: `calc(${MARGIN} - 0.75rem)` }}
    >
      {Array.from({ length: LINES }, (_, i) => (
        <React.Fragment key={i}>
          <li className="flex h-7 shrink-0 items-center">
            {lines && <Ink text={String(i + 1)} className="" />}
          </li>
          {i === 0 && mark && (
            <li className="flex h-14 shrink-0 items-center">
              <Ink
                text={`§ ${mark}`}
                className="rounded-sm bg-marker/60 px-1.5 py-0.5 text-xs text-foreground"
              />
            </li>
          )}
        </React.Fragment>
      ))}
    </ol>

    {/* Right margin: the page reference, a bracket beside the content and the pencil note. */}
    {note && (
      <div className="absolute inset-y-0 hidden wide:block" style={{ right: EDGE, width: MARGIN }}>
        <Ink
          text={note.pageRef}
          className="absolute left-4 top-[4.4rem] font-mono text-2xs text-muted-foreground/70"
        />
        <span className="absolute left-1 top-[7.5rem] h-[min(21rem,calc(100%-14rem))] w-2 rounded-r-lg border-y-[1.5px] border-r-[1.5px] border-primary/60" />
        <span
          className={`absolute left-5 top-[9rem] whitespace-nowrap font-display text-base italic text-primary/70 ${page % 2 ? 'rotate-3' : '-rotate-2'}`}
        >
          <Ink
            text={note.text}
            className={`rounded px-0.5 underline decoration-primary/50 decoration-wavy decoration-1 underline-offset-[6px] ${note.highlight ? 'bg-marker/45' : ''}`}
          />
        </span>
        {note.circled && (
          <Ink
            text={note.circled}
            className="absolute left-12 top-[12.5rem] flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-primary/60 font-mono text-2xs text-primary/70"
          />
        )}
      </div>
    )}
  </div>
);
