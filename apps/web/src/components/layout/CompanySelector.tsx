import React, { useState } from 'react';
import { Check, ChevronsUpDown, Plus } from 'lucide-react';
import { useCompany } from '@/context/useCompany.js';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu.js';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog.js';
import { Button } from '@/components/ui/button.js';
import { Input } from '@/components/ui/input.js';
import { Label } from '@/components/ui/label.js';

/** Two-letter mark for a company, from its first two words. */
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

/**
 * Header switcher for the company that bids, profiles and evaluations are scoped to. A menu
 * (keyboard and screen-reader support from Radix) with the companies as a single choice; adding
 * a company opens a small dialog.
 */
export const CompanySelector: React.FC = () => {
  const { companies, selectedCompanyId, selectedCompany, setSelectedCompanyId, createCompany } =
    useCompany();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [gstin, setGstin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const current = selectedCompany?.legalName || 'Select a company';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setCreateError(null);
    try {
      const result = await createCompany({
        legalName: name.trim(),
        gstin: gstin.trim() || undefined,
      });
      if (result.ok) {
        setName('');
        setGstin('');
        setAdding(false);
      } else {
        setCreateError(
          result.error.status === 403
            ? 'Only an admin can add companies.'
            : result.error.message || 'The company could not be added.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Active company: ${current}. Switch company`}
            className="inline-flex h-8 max-w-[16rem] items-center gap-2 rounded-md border border-border bg-muted/40 pl-1 pr-2 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-muted"
          >
            <span
              aria-hidden="true"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-primary/15 text-2xs font-semibold text-primary"
            >
              {initials(current)}
            </span>
            <span className="truncate">{current}</span>
            <ChevronsUpDown
              className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" sideOffset={6} className="w-80">
          <DropdownMenuLabel>Bidding as</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={selectedCompanyId ?? ''}
            onValueChange={(id) => setSelectedCompanyId(id)}
            className="max-h-64 overflow-y-auto"
          >
            {companies.map((company) => (
              <DropdownMenuPrimitive.RadioItem
                key={company.id}
                value={company.id}
                className="flex cursor-default select-none items-start gap-2.5 rounded-md px-2 py-2 outline-none transition-colors duration-100 focus:bg-muted"
              >
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded bg-muted text-2xs font-semibold text-muted-foreground"
                >
                  {initials(company.legalName)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">
                    {company.legalName}
                  </span>
                  {company.gstin && (
                    <span className="block text-2xs text-muted-foreground">
                      GSTIN <span className="font-mono">{company.gstin}</span>
                    </span>
                  )}
                </span>
                <DropdownMenuPrimitive.ItemIndicator className="mt-1">
                  <Check className="h-4 w-4 text-primary" />
                </DropdownMenuPrimitive.ItemIndicator>
              </DropdownMenuPrimitive.RadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setAdding(true)}>
            <Plus />
            Add a company
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={adding} onOpenChange={(open) => !submitting && setAdding(open)}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={handleCreate} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Add a company</DialogTitle>
              <DialogDescription>
                Bids, the company profile and evaluations are kept separately for each company.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="new-company-name">Legal name</Label>
              <Input
                id="new-company-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Example Infra Pvt Ltd"
                autoFocus
                required
                disabled={submitting}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-company-gstin">GSTIN (optional)</Label>
              <Input
                id="new-company-gstin"
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
                placeholder="15 characters"
                className="font-mono"
                disabled={submitting}
              />
            </div>
            {createError && (
              <p role="alert" className="text-xs text-destructive">
                {createError}
              </p>
            )}
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAdding(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting || !name.trim()}>
                {submitting ? 'Adding…' : 'Add company'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};
