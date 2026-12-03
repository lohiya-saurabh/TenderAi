import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { Logo } from '@/components/layout/Logo.js';

const linkClass =
  'rounded-sm text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

const COLUMNS: { label: string; links: { to: string; text: string; route?: boolean }[] }[] = [
  {
    label: 'Product',
    links: [
      { to: '/#product', text: 'Product tour' },
      { to: '/#demo', text: 'Demo' },
      { to: '/#workflow', text: 'How it works' },
      { to: '/#trust', text: 'Trust' },
    ],
  },
  {
    label: 'Account',
    links: [
      { to: '/pricing', text: 'Pricing', route: true },
      { to: '/signup', text: 'Create a workspace', route: true },
      { to: '/login', text: 'Sign in', route: true },
    ],
  },
];

export const PublicFooter: React.FC = () => (
  <footer className="w-full overflow-hidden border-t border-border">
    <div className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
        <div className="space-y-4 sm:col-span-2 lg:col-span-6">
          <Logo />
          <p className="m-0 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Bid assurance for large works tenders: every requirement, its source page and the proof
            behind it, checked before you submit.
          </p>
        </div>

        {COLUMNS.map((col) => (
          <nav key={col.label} className="space-y-4 lg:col-span-3" aria-label={col.label}>
            <h2 className="m-0 text-xs font-semibold text-foreground">{col.label}</h2>
            <ul className="m-0 list-none space-y-2.5 p-0 text-sm">
              {col.links.map((l) => (
                <li key={l.to}>
                  {l.route ? (
                    <Link to={l.to} className={linkClass}>
                      {l.text}
                    </Link>
                  ) : (
                    <a href={l.to} className={linkClass}>
                      {l.text}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="mt-14 flex items-center justify-between gap-4 border-t border-border py-6 text-xs text-muted-foreground">
        <span>&copy; {new Date().getFullYear()} TenderPulse AI</span>
        <a href="#top" className={`group inline-flex items-center gap-1.5 ${linkClass}`}>
          Back to top
          <ArrowUp className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:-translate-y-0.5" />
        </a>
      </div>
    </div>

    {/* Oversized wordmark, cut off by the page edge */}
    <svg
      aria-hidden="true"
      viewBox="0 0 1000 150"
      className="-mb-[4%] block w-full text-foreground/[0.07]"
      preserveAspectRatio="xMidYMax meet"
    >
      <text
        x="500"
        y="140"
        textAnchor="middle"
        fill="currentColor"
        className="font-display"
        style={{ fontSize: 196, letterSpacing: '-0.03em', fontVariationSettings: "'opsz' 60" }}
      >
        TenderPulse
      </text>
    </svg>
  </footer>
);
