import { Badge } from '@/components/common/Badge.js';
import type { SceneDef } from './Scene.js';
import { Cursor, Panel, Quote, Ref, Swap, show } from './kit.js';

const ROWS = [
  { title: 'Earnest Money Deposit', clause: '2.1', page: 1 },
  { title: 'Physical originals deadline', clause: '3.1', page: 1 },
  { title: 'Non-blacklisting affidavit', clause: 'A1.2', page: 3 },
  { title: 'Turnover certificate with UDIN', clause: 'A1.3', page: 3 },
];
const FILTERS = ['All 9', 'Needs review 5', 'Conflicts 4'];

/** Filter → open a clause → check it against its source → confirm. */
export const reviewScene: SceneDef = {
  label:
    'Example: the clause list is filtered, a clause is opened, its source page is checked, and it is confirmed.',
  crumb: 'Clause workspace',
  steps: ['Filter', 'Open a clause', 'Check the source', 'Confirm'],
  durations: [1400, 1400, 1700, 3200],
  render: (step) => {
    const open = step >= 1;
    const confirmed = step >= 3;
    const cursor = [
      { x: 150, y: 14 },
      { x: 180, y: 104 },
      { x: 600, y: 250 },
      { x: 470, y: 318 },
    ][step]!;
    return (
      <div className="relative grid h-full grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-1.5">
            {FILTERS.map((f, i) => (
              <span
                key={f}
                className={`rounded-none border px-2.5 py-1 text-2xs font-medium transition-colors duration-300 ${
                  i === 1
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border text-muted-foreground'
                }`}
              >
                {f}
              </span>
            ))}
            <span className="ml-auto text-2xs text-muted-foreground tabular-nums">
              <Swap on={confirmed} from="1 of 9 reviewed" to="2 of 9 reviewed" />
            </span>
          </div>
          <Panel>
            <ul className="m-0 list-none divide-y divide-border p-0">
              {ROWS.map((r, i) => {
                const selected = i === 1 && open;
                return (
                  <li
                    key={r.clause}
                    className={`flex items-center gap-3 border-l-2 px-3 py-2.5 transition-colors duration-300 ${
                      selected ? 'border-primary bg-primary/5' : 'border-transparent'
                    }`}
                  >
                    <Ref clause={r.clause} page={r.page} />
                    <span className="flex-1 truncate text-xs font-semibold text-foreground">
                      {r.title}
                    </span>
                    {i === 1 ? (
                      <Swap
                        on={confirmed}
                        from={<Badge size="sm">Unreviewed</Badge>}
                        to={
                          <Badge size="sm" variant="success">
                            Confirmed
                          </Badge>
                        }
                      />
                    ) : (
                      <Badge size="sm">{i === 0 ? 'Confirmed' : 'Unreviewed'}</Badge>
                    )}
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>

        <Panel className={`flex flex-col ${show(open, 'translate-x-3')}`}>
          <div className="space-y-1 border-b border-border px-3 py-2.5">
            <Ref clause="3.1" page={1} />
            <p className="m-0 text-sm font-semibold text-foreground">Physical originals deadline</p>
          </div>
          <div className="flex-1 space-y-2 px-3 py-3">
            <div className="flex items-center justify-between">
              <span className="text-2xs text-muted-foreground">Source text · verbatim</span>
              <span className={show(step >= 2, 'scale-95')}>
                <Badge size="sm" variant="success">
                  Found on p.1
                </Badge>
              </span>
            </div>
            <div className="rounded-md border border-border bg-background px-3 py-2">
              <Quote
                mark="The original Bid Security and Power of Attorney shall be submitted so as to reach the Authority on or before 11:00 hours on 28.11.2026"
                after=", failing which the Bid shall be rejected."
                on={step >= 2}
              />
            </div>
          </div>
          <div className="flex items-center gap-2 border-t border-border px-3 py-2.5">
            <span
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors duration-300 ${
                confirmed ? 'bg-success/10 text-success' : 'bg-primary text-primary-foreground'
              }`}
            >
              <Swap on={confirmed} from="Confirm" to="Confirmed" />
            </span>
            <span className="text-2xs text-muted-foreground">after viewing the source</span>
          </div>
        </Panel>
        <Cursor x={cursor.x} y={cursor.y} press={step === 3} />
      </div>
    );
  },
};
