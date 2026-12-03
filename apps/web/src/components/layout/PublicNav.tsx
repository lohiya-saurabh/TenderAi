import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Menu, Moon, Sun, X } from 'lucide-react';
import { useAuth } from '@/auth/useAuth.js';
import { useTheme } from '@/context/useTheme.js';
import { Button } from '@/components/ui/button.js';
import { Logo } from '@/components/layout/Logo.js';
import { cn } from '@/lib/utils.js';

const LINKS = [
  { href: '/#product', label: 'Product' },
  { href: '/#workflow', label: 'How it works' },
  { href: '/#trust', label: 'Trust' },
  { href: '/pricing', label: 'Pricing', route: true },
];

const linkClass =
  'rounded-md px-3 py-1.5 text-sm text-muted-foreground no-underline transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

/** Public site navigation: quiet until the page scrolls, then a hairline and a paper blur. */
export const PublicNav: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  const cta = isAuthenticated ? (
    <Button asChild size="sm" className="gap-1.5">
      <Link to="/bids">
        Open workspace <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </Button>
  ) : (
    <Button asChild size="sm" className="gap-1.5">
      <Link to="/signup">
        Start free <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </Button>
  );

  return (
    <header
      className={cn(
        'sticky top-0 z-50 w-full border-b transition-colors duration-200',
        scrolled || open
          ? 'border-border bg-background/85 backdrop-blur-md'
          : 'border-transparent bg-background',
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="no-underline" aria-label="TenderPulse home">
          <Logo />
        </Link>

        <nav aria-label="Site" className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) =>
            l.route ? (
              <Link key={l.href} to={l.href} className={linkClass}>
                {l.label}
              </Link>
            ) : (
              <a key={l.href} href={l.href} className={linkClass}>
                {l.label}
              </a>
            ),
          )}
        </nav>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${nextTheme} theme`}
            title={`Switch to ${nextTheme} theme`}
            className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          {!isAuthenticated && (
            <Link to="/login" className={cn(linkClass, 'hidden sm:inline-flex')}>
              Sign in
            </Link>
          )}
          <span className="hidden sm:inline-flex">{cta}</span>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="flex h-8 w-8 items-center justify-center rounded-md text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="site-menu"
          aria-label="Site"
          className="border-t border-border px-4 pb-5 pt-2 md:hidden"
        >
          <ul className="m-0 list-none p-0">
            {LINKS.map((l) => (
              <li key={l.href} className="border-b border-border">
                {l.route ? (
                  <Link
                    to={l.href}
                    onClick={() => setOpen(false)}
                    className="block py-3 text-base text-foreground no-underline"
                  >
                    {l.label}
                  </Link>
                ) : (
                  <a
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="block py-3 text-base text-foreground no-underline"
                  >
                    {l.label}
                  </a>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2">
            {!isAuthenticated && (
              <Button asChild variant="outline" size="sm" className="flex-1">
                <Link to="/login">Sign in</Link>
              </Button>
            )}
            <span className="flex flex-1 [&>a]:w-full">{cta}</span>
          </div>
        </nav>
      )}
    </header>
  );
};
