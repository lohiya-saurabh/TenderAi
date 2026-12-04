import React from 'react';

/** Content edges of the landing column (`max-w-6xl` with its side padding), where the rules sit. */
const COLUMN = 'mx-auto h-full max-w-6xl px-6 lg:px-8';

/**
 * Ledger rules behind the landing page (docs/DESIGN.md): a hairline rule down each edge of the
 * content column, with ruler ticks in the gutters, running the full height of its positioned,
 * `isolate` parent. Decorative and static; hidden on phones.
 */
export const LedgerRules: React.FC = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 hidden sm:block">
    <div className={COLUMN}>
      <div className="relative h-full border-x border-border">
        <span className="tp-ledger-ticks tp-ledger-ticks-start absolute inset-y-0 right-full w-2" />
        <span className="tp-ledger-ticks absolute inset-y-0 left-full w-2" />
      </div>
    </div>
  </div>
);

const Cross: React.FC<{ className: string }> = ({ className }) => (
  <span className={`absolute top-0 h-3 w-3 -translate-y-1/2 ${className}`}>
    <span className="absolute inset-x-0 top-1/2 h-px bg-primary/60" />
    <span className="absolute inset-y-0 left-1/2 w-px bg-primary/60" />
  </span>
);

/** Registration crosses where a section's top rule meets the two column rules. */
export const RuleCrosses: React.FC = () => (
  <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-px hidden sm:block">
    <span className={`${COLUMN} relative block`}>
      <span className="relative block">
        <Cross className="left-0 -translate-x-1/2" />
        <Cross className="right-0 translate-x-1/2" />
      </span>
    </span>
  </span>
);
