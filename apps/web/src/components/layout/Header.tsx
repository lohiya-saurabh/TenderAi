import React from 'react';
import { NavLink } from 'react-router-dom';
import { Sun, Moon } from 'lucide-react';
import { useAuth } from '@/auth/useAuth.js';
import { PERMISSIONS } from '@/utils/permissions.js';
import { cn } from '@/lib/utils.js';
import { UserAccountMenu } from '@/components/layout/UserAccountMenu.js';
import { CompanySelector } from '@/components/layout/CompanySelector.js';
import { NotificationBell } from '@/components/layout/NotificationBell.js';
import { useTheme } from '@/context/useTheme.js';
import { Logo } from '@/components/layout/Logo.js';

const NAV_ITEMS = [
  { to: '/bids', label: 'Bids', permission: PERMISSIONS.BIDS_READ, end: false },
  {
    to: '/company-profile',
    label: 'Company profile',
    permission: PERMISSIONS.BIDS_READ,
    end: true,
  },
  { to: '/settings', label: 'Settings', permission: PERMISSIONS.BIDS_READ, end: true },
];

/**
 * Top application bar: brand, primary navigation and account controls on one
 * dark 56px strip. The `dark` class scopes the theme tokens, so the company
 * selector, notifications and account menu render as dark-on-dark controls
 * whichever theme the page itself uses.
 */
export const Header: React.FC = () => {
  const { hasPermission } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <header className="dark sticky top-0 z-40 w-full border-b border-border bg-background text-foreground">
      <div className="flex min-h-14 flex-wrap items-center gap-x-6 gap-y-1 px-4 sm:px-6">
        <NavLink
          to="/bids"
          className="rounded-sm no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="TenderPulse home"
        >
          <Logo />
        </NavLink>

        <nav aria-label="Main" className="flex items-stretch gap-1 self-stretch text-sm">
          {NAV_ITEMS.filter((item) => hasPermission(item.permission)).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'relative flex items-center rounded-sm px-2.5 no-underline transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                  "after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:rounded-none after:bg-primary after:opacity-0 after:transition-opacity after:duration-150 after:content-['']",
                  isActive
                    ? 'font-medium text-foreground after:opacity-100'
                    : 'text-muted-foreground hover:text-foreground',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1 py-3">
          <CompanySelector />
          <span aria-hidden="true" className="mx-2 h-5 w-px bg-border" />
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Switch to ${nextTheme} theme`}
            title={`Switch to ${nextTheme} theme`}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <NotificationBell />
          <UserAccountMenu />
        </div>
      </div>
    </header>
  );
};
