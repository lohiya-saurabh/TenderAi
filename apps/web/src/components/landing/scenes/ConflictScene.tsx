import { Badge } from '@/components/common/Badge.js';
import type { SceneDef } from './Scene.js';
import { Cursor, Panel, Quote, Ref, Swap, lag, show } from './kit.js';

const SIDES = [
  {
    value: 'Rs. 7,500',
    clause: '2.1',
    page: 1,
    quote: 'The bidder shall deposit Earnest Money of Rs. 7,500 through online payment.',
  },
  {
    value: 'Rs. 12,500',
    clause: 'A1.1',
    page: 3,
    quote: 'The Earnest Money shall be Rs. 12,500, being 2.5% of the estimated value.',
  },
];
const QUERY = [
  'Clause 2.1 (page 1) states an EMD of Rs. 7,500,',
  'while Clause A1.1 (page 3) states Rs. 12,500.',
  'Kindly clarify which EMD amount applies.',
];

/** Two documents disagree → both quotes side by side → a pre-bid query is drafted → marked sent. */
export const conflictScene: SceneDef = {
  label:
    'Example: two clauses state different EMD amounts; both quotes are shown side by side and a pre-bid query is drafted from them.',
  crumb: 'Conflicts',
  steps: ['Detect', 'Compare quotes', 'Draft a query', 'Track it'],
  durations: [1100, 1500, 1900, 3200],
  render: (step) => (
    <div className="relative h-full space-y-3">
      <div className={`flex items-center gap-2 ${show(step >= 0)}`}>
        <span className="text-sm font-semibold text-destructive">Conflict · EMD amount</span>
        <Swap
          on={step >= 3}
          from={
            <Badge size="sm" variant="danger">
              Unresolved
            </Badge>
          }
          to={
            <Badge size="sm" variant="warning">
              Query sent
            </Badge>
          }
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {SIDES.map((s, i) => (
          <Panel
            key={s.clause}
            className={`space-y-1.5 px-3 py-2.5 ${show(step >= 1, i === 0 ? '-translate-x-4' : 'translate-x-4')}`}
          >
            <div className="flex items-baseline justify-between">
              <span className="text-base font-semibold text-foreground tabular-nums">
                {s.value}
              </span>
              <Ref clause={s.clause} page={s.page} />
            </div>
            <Quote mark={s.quote} on={step >= 1} />
          </Panel>
        ))}
      </div>

      <Panel className={show(step >= 2)}>
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <span className="text-xs font-semibold text-foreground">Draft pre-bid query</span>
          <span className="text-2xs text-muted-foreground">Written from the two clauses</span>
        </div>
        <div className="space-y-0.5 px-3 py-2.5">
          {QUERY.map((line, i) => (
            <p
              key={line}
              style={lag(i, 350)}
              className={`m-0 text-xs text-foreground ${show(step >= 2, 'translate-y-0.5')}`}
            >
              {line}
            </p>
          ))}
        </div>
        <div className="flex gap-2 border-t border-border px-3 py-2">
          <span className="rounded-md border border-border px-2.5 py-1 text-2xs font-semibold">
            Copy query
          </span>
          <span
            className={`rounded-md px-2.5 py-1 text-2xs font-semibold transition-colors duration-300 ${
              step >= 3 ? 'bg-primary text-primary-foreground' : 'border border-border'
            }`}
          >
            Mark query as sent
          </span>
        </div>
      </Panel>
      <Cursor
        x={step >= 3 ? 165 : 330}
        y={step >= 3 ? 268 : 200}
        press={step === 3}
        on={step >= 2}
      />
    </div>
  ),
};
