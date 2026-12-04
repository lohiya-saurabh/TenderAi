import { Badge } from '@/components/common/Badge.js';
import type { SceneDef } from './Scene.js';
import { DOC, Panel, Quote, Ref, lag, show } from './kit.js';

const CLAUSES = [
  { title: 'Earnest Money Deposit', clause: '2.1', page: 1, chip: 'Disqualifying' },
  { title: 'Physical originals deadline', clause: '3.1', page: 1, chip: 'Due 28.11.2026' },
  { title: 'Performance Security', clause: '4.1', page: 2, chip: '5% of contract value' },
];

/** Upload → the pages are read → requirements are listed → each is cited to its quote and page. */
export const extractScene: SceneDef = {
  label:
    'Example: a tender PDF is uploaded, its pages are read, and each requirement is listed with its quote and page.',
  crumb: 'Clause workspace',
  steps: ['Upload', 'Read pages', 'List requirements', 'Cite the source'],
  durations: [1100, 1700, 1500, 3400],
  render: (step) => (
    <div className="grid h-full grid-cols-5 gap-4">
      <Panel className="relative col-span-2 overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <span className={`text-xs font-semibold text-foreground ${show(step >= 0)}`}>{DOC}</span>
          <span className="text-2xs text-muted-foreground">p.1 of 12</span>
        </div>
        <div
          className={`space-y-2.5 px-4 py-3 transition-opacity duration-500 ${step >= 1 ? 'opacity-100' : 'opacity-40'}`}
        >
          <p className="m-0 font-display text-sm font-semibold">Notice inviting tender</p>
          <p className="m-0 font-display text-xs text-muted-foreground">
            Clause 2 · Earnest Money Deposit
          </p>
          <Quote
            before="2.1 "
            mark="The bidder shall deposit Earnest Money of Rs. 7,500 through online payment, failing which the bid shall be rejected."
            on={step >= 3}
          />
          <p className="m-0 font-display text-xs leading-relaxed text-muted-foreground">
            3.1 The original Bid Security and Power of Attorney shall be submitted so as to reach
            the Authority on or before 11:00 hours on 28.11.2026.
          </p>
          <p className="m-0 font-display text-xs leading-relaxed text-muted-foreground">
            4.1 The Contractor shall furnish a Performance Security of 5% of the contract value.
          </p>
        </div>
        {/* Reading line: sweeps the page once while it is read. */}
        <span
          className={`pointer-events-none absolute inset-x-0 top-10 h-10 bg-gradient-to-b from-transparent via-primary/15 to-transparent transition-transform ease-in-out ${
            step === 1 ? 'translate-y-64 duration-[1500ms]' : 'translate-y-0 opacity-0 duration-0'
          }`}
        />
      </Panel>

      <Panel title="Requirements · 3 of 9 shown" className="col-span-3">
        <ul className="m-0 list-none divide-y divide-border p-0">
          {CLAUSES.map((c, i) => (
            <li
              key={c.clause}
              style={lag(i, 180)}
              className={`flex items-start gap-3 px-3 py-3 ${show(step >= 2, 'translate-x-3')} ${
                i === 0 && step >= 3 ? 'bg-primary/5' : ''
              }`}
            >
              <Ref clause={c.clause} page={c.page} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">{c.title}</span>
                {i === 0 && (
                  <span
                    className={`mt-1 block font-display text-xs text-muted-foreground ${show(step >= 3)}`}
                  >
                    “The bidder shall deposit Earnest Money of Rs. 7,500 …”
                  </span>
                )}
              </span>
              <Badge size="sm" variant={i === 0 ? 'danger' : 'neutral'}>
                {c.chip}
              </Badge>
            </li>
          ))}
        </ul>
        <p className={`m-0 px-3 pb-3 text-2xs text-muted-foreground ${show(step >= 3)}`}>
          Each quote is copied word for word and linked to its page.
        </p>
      </Panel>
    </div>
  ),
};
