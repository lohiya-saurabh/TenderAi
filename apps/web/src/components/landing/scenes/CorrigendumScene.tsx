import { Badge, type BadgeVariant } from '@/components/common/Badge.js';
import type { SceneDef } from './Scene.js';
import { DOC, Panel, lag, show } from './kit.js';

const CHANGES: {
  kind: string;
  tone: BadgeVariant;
  was?: string;
  now: string;
  target: string;
}[] = [
  {
    kind: 'Deadline',
    tone: 'warning',
    was: '20 Jan 2027',
    now: '3 Feb 2027, 15:00',
    target: 'Bid due date',
  },
  {
    kind: 'Modified',
    tone: 'info',
    was: '120 days',
    now: '180 days',
    target: 'Bid validity · p.2',
  },
  { kind: 'Added', tone: 'success', now: 'Site visit certificate', target: 'New requirement' },
];

/** A corrigendum is uploaded → compared with the tender → each change matched → clauses flagged. */
export const corrigendumScene: SceneDef = {
  label:
    'Example: a corrigendum is uploaded and each change it makes is listed with its quote and matched to the tender clause it alters.',
  crumb: 'Bid overview',
  steps: ['Upload', 'Compare', 'Match clauses', 'Flag for review'],
  durations: [1200, 1700, 1500, 3300],
  render: (step) => (
    <div className="grid h-full grid-cols-5 gap-4">
      <div className="col-span-2 space-y-3">
        <Panel title="Tender documents">
          <ul className="m-0 list-none divide-y divide-border p-0 text-xs">
            <li className="flex items-center justify-between px-3 py-2">
              <span className="font-medium text-foreground">{DOC}</span>
              <Badge size="sm" variant="success">
                Read
              </Badge>
            </li>
            <li
              className={`flex items-center justify-between px-3 py-2 ${show(step >= 0, '-translate-y-2')}`}
            >
              <span className="font-medium text-foreground">Corrigendum_1.pdf</span>
              <Badge size="sm" variant={step >= 1 ? 'success' : 'neutral'}>
                {step >= 1 ? 'Compared' : 'Uploaded'}
              </Badge>
            </li>
          </ul>
        </Panel>
        <div
          className={`rounded-lg border border-warning/30 bg-warning/10 px-3 py-2.5 text-xs text-foreground ${show(step >= 3)}`}
        >
          The bid decision is older than this corrigendum. Re-evaluate it.
        </div>
      </div>

      <Panel title="What the corrigendum changed" className="col-span-3">
        <ul className="m-0 list-none divide-y divide-border p-0">
          {CHANGES.map((c, i) => (
            <li
              key={c.kind}
              style={lag(i, 200)}
              className={`space-y-1.5 px-3 py-3 ${show(step >= 1, 'translate-x-3')}`}
            >
              <div className="flex items-center gap-2">
                <Badge size="sm" variant={c.tone}>
                  {c.kind}
                </Badge>
                <span className="font-mono text-2xs text-muted-foreground">
                  Corrigendum_1.pdf · p.1
                </span>
              </div>
              <p className="m-0 text-sm text-foreground">
                {c.was && <span className="mr-2 text-muted-foreground line-through">{c.was}</span>}
                <span className="font-semibold">{c.now}</span>
              </p>
              <div className="flex items-center gap-2">
                <span
                  style={lag(i, 160)}
                  className={`text-2xs text-muted-foreground ${show(step >= 2, 'translate-x-2')}`}
                >
                  → {c.target}
                </span>
                <span style={lag(i, 160)} className={show(step >= 3, 'scale-95')}>
                  <Badge size="sm" variant="primary">
                    Changed by corrigendum
                  </Badge>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  ),
};
