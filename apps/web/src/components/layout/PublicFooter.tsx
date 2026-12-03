import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/layout/Logo.js';

const linkClass =
  'rounded-sm transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export const PublicFooter: React.FC = () => (
  <footer className="w-full border-t border-border text-muted-foreground">
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
        <div className="space-y-4 sm:col-span-2 lg:col-span-6">
          <Logo />
          <p className="m-0 max-w-sm text-sm leading-relaxed">
            Bid assurance for large works tenders: every requirement, its source page and the proof
            behind it, checked before you submit.
          </p>
        </div>

        <nav className="space-y-3 lg:col-span-3" aria-label="Product">
          <h2 className="m-0 text-xs font-semibold text-foreground">Product</h2>
          <ul className="m-0 list-none space-y-2 p-0 text-sm">
            <li>
              <a href="/#product" className={linkClass}>
                Product tour
              </a>
            </li>
            <li>
              <a href="/#workflow" className={linkClass}>
                How it works
              </a>
            </li>
            <li>
              <a href="/#trust" className={linkClass}>
                Trust
              </a>
            </li>
          </ul>
        </nav>

        <nav className="space-y-3 lg:col-span-3" aria-label="Account">
          <h2 className="m-0 text-xs font-semibold text-foreground">Account</h2>
          <ul className="m-0 list-none space-y-2 p-0 text-sm">
            <li>
              <Link to="/pricing" className={linkClass}>
                Pricing
              </Link>
            </li>
            <li>
              <Link to="/signup" className={linkClass}>
                Create a workspace
              </Link>
            </li>
            <li>
              <Link to="/login" className={linkClass}>
                Sign in
              </Link>
            </li>
          </ul>
        </nav>
      </div>

      <p className="m-0 mt-12 border-t border-border pt-6 text-xs">
        &copy; {new Date().getFullYear()} TenderPulse AI
      </p>
    </div>
  </footer>
);
