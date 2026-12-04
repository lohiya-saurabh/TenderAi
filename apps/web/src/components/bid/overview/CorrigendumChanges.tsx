/**
 * Corrigendum changes on the bid overview: what each corrigendum changes in the tender, linked
 * to the clause it acts on, and a prompt when the bid decision predates the comparison.
 */
import React, { useState } from 'react';
import type { CorrigendumChange, CorrigendumChangeType } from '@tenderpulse/shared-types';
import { compareCorrigenda, getCorrigendumChanges } from '@/api/bids.js';
import { useApi } from '@/hooks/useApi.js';
import { Button } from '@/components/common/Button.js';
import { ErrorBanner } from '@/components/common/ErrorBanner.js';
import { LoadingState } from '@/components/common/Spinner.js';
import { Chip, type ChipTone } from '@/components/clauses/ClauseChips.js';
import { Card, RefLink } from './BidOverview.js';

const CHANGE: Record<CorrigendumChangeType, { label: string; tone: ChipTone }> = {
  MODIFIED: { label: 'Modified', tone: 'amend' },
  ADDED: { label: 'Added', tone: 'outline' },
  DELETED: { label: 'Deleted', tone: 'bad' },
  DEADLINE: { label: 'Date changed', tone: 'warn' },
};

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

const ChangeRow: React.FC<{ bidId: string; change: CorrigendumChange }> = ({ bidId, change }) => (
  <li className="flex flex-col gap-1.5 border-t border-border py-3 first:border-t-0 first:pt-0">
    <div className="flex flex-wrap items-center gap-2">
      <Chip tone={CHANGE[change.changeType].tone}>{CHANGE[change.changeType].label}</Chip>
      {change.target ? (
        <>
          <span className="text-sm font-medium">{change.target.title}</span>
          <RefLink
            bidId={bidId}
            clauseId={change.target.clauseId}
            clauseRef={change.target.clauseRef}
            page={change.target.page ?? 0}
          />
        </>
      ) : (
        <span className="text-xs text-muted-foreground">No matching tender clause</span>
      )}
    </div>
    <p className="m-0 text-sm">{change.summary}</p>
    <blockquote className="m-0 border-l-2 border-border pl-2.5 text-xs text-muted-foreground">
      “{change.quote}”{' '}
      <span className="font-mono text-2xs">
        {change.documentName} · p.{change.page}
      </span>
    </blockquote>
  </li>
);

export const CorrigendumChanges: React.FC<{
  bidId: string;
  canCompare: boolean;
  onReevaluate: () => Promise<void>;
}> = ({ bidId, canCompare, onReevaluate }) => {
  const { data, error, isLoading, refetch, setData } = useApi(
    (signal) => getCorrigendumChanges(bidId, signal),
    [bidId],
  );
  const [busy, setBusy] = useState<'compare' | 'evaluate' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const compare = async () => {
    setBusy('compare');
    setActionError(null);
    const res = await compareCorrigenda(bidId);
    if (res.ok) setData(res.data);
    else setActionError(res.error.message);
    setBusy(null);
  };

  const reevaluate = async () => {
    setBusy('evaluate');
    await onReevaluate();
    await refetch();
    setBusy(null);
  };

  const compared = data?.corrigenda.some((c) => c.analyzedAt) ?? false;
  const comparable = data?.corrigenda.some((c) => c.hasPageText) ?? false;

  return (
    <Card
      className="flex flex-col gap-3.5 px-5 py-[18px]"
      labelledBy="corr-h"
      testId="corrigendum-changes"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 id="corr-h" className="m-0 text-base font-semibold">
            Corrigendum changes
          </h2>
          <span className="text-xs text-muted-foreground">
            Read by AI from the corrigendum · each quote is checked against its page
          </span>
        </div>
        {canCompare && (
          <Button
            size="sm"
            variant="outline"
            onClick={compare}
            disabled={busy !== null || !comparable}
            title={comparable ? undefined : 'Available once the corrigendum is extracted'}
          >
            {busy === 'compare' ? 'Comparing…' : compared ? 'Compare again' : 'Compare with tender'}
          </Button>
        )}
      </div>

      {actionError && <ErrorBanner message={actionError} onDismiss={() => setActionError(null)} />}
      {error && !data && <ErrorBanner message={error.message} onRetry={refetch} />}
      {isLoading && !data && <LoadingState />}

      {data && (
        <>
          <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-xs text-muted-foreground">
            {data.corrigenda.map((c) => (
              <li key={c.documentId}>
                <span className="font-medium text-foreground">{c.documentName}</span> ·{' '}
                {!c.hasPageText
                  ? 'Not extracted yet'
                  : c.analyzedAt
                    ? `Compared ${when(c.analyzedAt)}`
                    : 'Not compared yet'}
              </li>
            ))}
          </ul>

          {data.reEvaluationRequired && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-warning/40 bg-warning/10 px-3 py-2.5"
            >
              <span className="text-sm">
                The bid decision was evaluated before these changes were read. Re-evaluate so it
                leaves out deleted clauses.
              </span>
              {canCompare && (
                <Button size="sm" onClick={reevaluate} disabled={busy !== null}>
                  {busy === 'evaluate' ? 'Evaluating…' : 'Re-evaluate'}
                </Button>
              )}
            </div>
          )}

          {compared && data.changes.length === 0 && (
            <p className="m-0 text-sm italic text-muted-foreground">
              No changes to the tender were found in the corrigendum.
            </p>
          )}
          {data.changes.length > 0 && (
            <ul className="m-0 list-none p-0">
              {data.changes.map((c) => (
                <ChangeRow key={c.id} bidId={bidId} change={c} />
              ))}
            </ul>
          )}
        </>
      )}
    </Card>
  );
};
