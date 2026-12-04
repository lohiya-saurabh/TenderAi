import React from 'react';
import { Check } from 'lucide-react';

/**
 * Closing call to action, set as the last page of a bid file: the headline and actions on the
 * left; on the right an example sign-off block whose checks land and signature draws itself
 * (decorative, hidden from assistive technology). Motion runs when the section is revealed.
 */
const CHECKS = ['Every clause reviewed', 'Conflicts resolved', 'Evidence matched'];

export const SignOffCard: React.FC<{
  title: React.ReactNode;
  titleClassName: string;
  actions: React.ReactNode;
}> = ({ title, titleClassName, actions }) => (
  <div className="tp-reveal overflow-hidden rounded-xl border border-border bg-card shadow-page">
    <div className="flex items-center justify-between border-b border-border px-5 py-3">
      <span className="text-xs text-muted-foreground">Example · Bid sign-off</span>
      <span className="font-mono text-2xs text-muted-foreground">Final page</span>
    </div>
    <div className="relative grid grid-cols-1 gap-12 py-12 pl-12 pr-6 sm:pl-16 sm:pr-10 lg:grid-cols-12 lg:py-16">
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-6 w-px bg-destructive/25 sm:left-9"
      />
      <div className="space-y-8 lg:col-span-7">
        <h2 className={titleClassName}>{title}</h2>
        <div
          className="tp-reveal flex flex-col gap-3 sm:flex-row"
          style={{ '--i': 4 } as React.CSSProperties}
        >
          {actions}
        </div>
      </div>

      <div aria-hidden="true" className="flex flex-col justify-end gap-8 lg:col-span-5">
        <ul className="m-0 list-none space-y-3 p-0">
          {CHECKS.map((c, i) => (
            <li
              key={c}
              className="tp-reveal flex items-center gap-3 text-sm text-foreground"
              style={{ '--i': i + 3 } as React.CSSProperties}
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
                <Check className="h-3.5 w-3.5" />
              </span>
              {c}
            </li>
          ))}
        </ul>
        <div>
          <svg viewBox="0 0 280 80" className="tp-sign h-16 w-auto text-foreground" fill="none">
            <path
              d="M8 58c10-30 26-46 30-30 4 18-14 34-8 34 8 0 22-40 34-38 10 2-6 30 2 30 9 0 16-22 26-20 8 2 0 18 8 18 10 0 18-16 30-14 9 2 4 14 12 14 14 0 30-12 50-12 22 0 44 4 80-6"
              stroke="currentColor"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
            />
          </svg>
          <div
            className="tp-draw-x h-px bg-foreground"
            style={{ '--i': 2 } as React.CSSProperties}
          />
          <div className="flex justify-between pt-2 text-xs text-muted-foreground">
            <span>Bid manager</span>
            <span>Approved for submission</span>
          </div>
        </div>
      </div>
    </div>
  </div>
);
