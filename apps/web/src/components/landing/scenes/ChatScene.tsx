import { Badge } from '@/components/common/Badge.js';
import type { SceneDef } from './Scene.js';
import { DOC, Panel, Quote, lag, show } from './kit.js';

const ANSWER = [
  'Clause 2.1 asks for an EMD of Rs. 7,500, paid online; without it the bid is rejected.',
  'Clause A1.1 states Rs. 12,500, so the two disagree.',
  'Raise the difference as a pre-bid query.',
];

/** A question → the tender is searched → an answer → citations that open the page. */
export const chatScene: SceneDef = {
  label:
    'Example: a question about the tender is answered with citations that open the quoted page.',
  crumb: 'Ask the tender',
  steps: ['Ask', 'Search the tender', 'Answer', 'Cite pages'],
  durations: [1200, 1300, 1700, 3400],
  render: (step) => (
    <div className="grid h-full grid-cols-5 gap-4">
      <Panel className="col-span-3 flex flex-col gap-3 px-3 py-3">
        <p
          className={`m-0 max-w-[80%] self-end rounded-lg bg-primary px-3 py-2 text-xs text-primary-foreground ${show(step >= 0, 'translate-y-2')}`}
        >
          What EMD does this tender ask for, and where is it stated?
        </p>
        <p
          className={`m-0 text-2xs text-muted-foreground transition-opacity duration-300 ${step === 1 ? 'animate-pulse opacity-100' : 'opacity-0'}`}
        >
          Searching {DOC} …
        </p>
        <div
          className={`space-y-2 rounded-lg border border-border bg-background px-3 py-2.5 ${show(step >= 2)}`}
        >
          <p className="m-0 text-xs leading-relaxed text-foreground">
            {ANSWER.map((sentence, i) => (
              <span
                key={sentence}
                style={lag(i, 450)}
                className={`transition-opacity duration-500 ${step >= 2 ? 'opacity-100' : 'opacity-0'}`}
              >
                {sentence}{' '}
              </span>
            ))}
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {['p.1 · 2.1', 'p.3 · A1.1'].map((c, i) => (
              <span key={c} style={lag(i, 180)} className={show(step >= 3, 'scale-95')}>
                <Badge size="sm" variant="primary">
                  {DOC} · {c}
                </Badge>
              </span>
            ))}
          </div>
        </div>
      </Panel>

      <Panel title={`${DOC} · page 1`} className={`col-span-2 ${show(step >= 3, 'translate-x-4')}`}>
        <div className="space-y-2 px-3 py-3">
          <p className="m-0 font-display text-xs text-muted-foreground">
            Clause 2 · Earnest Money Deposit
          </p>
          <Quote
            before="2.1 "
            mark="The bidder shall deposit Earnest Money of Rs. 7,500 through online payment, failing which the bid shall be rejected."
            on={step >= 3}
          />
          <p className="m-0 font-display text-xs leading-relaxed text-muted-foreground">
            3.1 The original Bid Security and Power of Attorney shall be submitted …
          </p>
        </div>
      </Panel>
    </div>
  ),
};
