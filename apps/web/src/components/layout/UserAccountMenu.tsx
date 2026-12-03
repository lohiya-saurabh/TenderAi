import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth.js';
import { LogOut, User, Settings } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu.js';
import { Avatar, AvatarFallback } from '@/components/ui/avatar.js';
import { enumLabel } from '@/lib/utils.js';

export const UserAccountMenu: React.FC = () => {
  const { user, logout } = useAuth();

  const getInitials = (name?: string, email?: string): string => {
    if (name) {
      const parts = name.trim().split(/\s+/);
      if (parts.length >= 2 && parts[0] && parts[1]) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      }
      return name.slice(0, 2).toUpperCase();
    }
    if (email) {
      return email.slice(0, 2).toUpperCase();
    }
    return 'TP';
  };

  const initials = getInitials(user?.name, user?.email);

  const name = user?.name || user?.email || 'Account';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="User account menu"
          className="inline-flex h-8 items-center gap-2 rounded-md pl-1 pr-2 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-muted"
        >
          <Avatar className="h-6 w-6 rounded-full">
            <AvatarFallback className="bg-primary text-2xs font-semibold text-primary-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-[9rem] truncate lg:inline">{name}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" align="end" sideOffset={6}>
        <div className="flex items-center gap-3 px-2 py-2">
          <Avatar className="h-8 w-8 rounded-full">
            <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="m-0 truncate text-sm font-semibold text-foreground">{name}</p>
            {user?.email && user.email !== name && (
              <p className="m-0 truncate text-xs text-muted-foreground">{user.email}</p>
            )}
          </div>
        </div>
        <p className="m-0 px-2 pb-2 text-xs text-muted-foreground">
          {user?.role ? enumLabel(user.role) : 'Member'}
          {user?.organizationName && (
            <>
              {' · '}
              <span className="text-foreground">{user.organizationName}</span>
            </>
          )}
        </p>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/profile">
            <User />
            Your profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/settings">
            <Settings />
            Workspace settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => logout()}
          className="text-destructive focus:text-destructive"
        >
          <LogOut className="!text-destructive" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
