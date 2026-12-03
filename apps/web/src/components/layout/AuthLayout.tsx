import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Logo } from '@/components/layout/Logo.js';
import { HeroTenderPage } from '@/components/landing/HeroTenderPage.js';

/**
 * Frame for sign-in, sign-up and invite pages: the form on paper on the left; on wide screens
 * the example tender page (the landing hero visual) on a dark panel on the right.
 */
export const AuthLayout: React.FC<{
  title: string;
  description?: React.ReactNode;
  /** Wider form column (sign-up has two-column fields). */
  wide?: boolean;
  children: React.ReactNode;
}> = ({ title, description, wide, children }) => (
  <div className="grid min-h-screen grid-cols-1 bg-background text-foreground lg:grid-cols-2">
    <div className="flex flex-col px-4 py-6 sm:px-10">
      <div className="flex items-center justify-between">
        <Link
          to="/"
          aria-label="TenderPulse home"
          className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Logo />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-sm text-xs text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to home
        </Link>
      </div>
      <div className="flex flex-1 items-center justify-center py-12">
        <div className={`tp-rise w-full ${wide ? 'max-w-lg' : 'max-w-sm'} space-y-8`}>
          <div className="space-y-2">
            <h1 className="m-0 text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
            {description && <p className="m-0 text-sm text-muted-foreground">{description}</p>}
          </div>
          {children}
        </div>
      </div>
      <p className="m-0 text-xs text-muted-foreground">
        Your workspace data is private to your company.
      </p>
    </div>

    <aside className="dark relative hidden overflow-hidden border-l border-border bg-background lg:flex lg:flex-col lg:justify-center lg:px-14 xl:px-20">
      <div className="mx-auto w-full max-w-lg space-y-10">
        <p className="m-0 font-display text-3xl leading-tight tracking-[-0.01em] text-foreground [font-variation-settings:'opsz'_60]">
          Every requirement, pinned to its page.
        </p>
        <HeroTenderPage />
      </div>
    </aside>
  </div>
);
