import { Badge } from '@/components/common/Badge.js';
import type { SceneDef } from './Scene.js';
import { Panel, lag, show } from './kit.js';

const FACTORS: { factor: string; tender: string; evidence: string; pass: boolean | null }[] = [
  {
    factor: '3-year average turnover',
    tender: '≥ ₹150.00 Cr',
    evidence: '₹281.90 Cr · CA certificate',
    pass: true,
  },
  {
    factor: 'Similar work completed',
    tender: '≥ ₹120.00 Cr',
    evidence: 'Highway EPC, ₹185.40 Cr',
    pass: true,
  },
  {
    factor: 'Bank solvency',
    tender: '≥ ₹50.00 Cr',
    evidence: '₹75.00 Cr · bank letter',
    pass: true,
  },
  { factor: 'Liquidated damages', tender: 'Not stated', evidence: '—', pass: null },
];

/** Thresholds from the tender → company evidence → each factor checked → a proposal to confirm. */
export const decisionScene: SceneDef = {
  label:
    'Example: each eligibility threshold from the tender is checked against company evidence, and a bid decision is proposed for the team to confirm.',
  crumb: 'Bid overview',
  steps: ['Thresholds', 'Evidence', 'Check', 'Propose'],
  durations: [1200, 1400, 1800, 3300],
  render: (step) => (
    <div className="grid h-full grid-cols-3 gap-4">
      <Panel title="Eligibility factors" className="col-span-2">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border text-2xs text-muted-foreground">
              <th className="px-3 py-1.5 font-medium">Factor</th>
              <th className="px-3 py-1.5 font-medium">Tender asks</th>
              <th className="px-3 py-1.5 font-medium">Your evidence</th>
              <th className="px-3 py-1.5 font-medium">Result</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {FACTORS.map((f, i) => (
              <tr key={f.factor} style={lag(i, 140)} className={show(step >= 0)}>
                <td className="px-3 py-2.5 font-medium text-foreground">{f.factor}</td>
                <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-foreground">
                  {f.tender}
                </td>
                <td className="px-3 py-2.5 tabular-nums text-muted-foreground">
                  <span
                    style={lag(i, 160)}
                    className={`inline-block ${show(step >= 1, 'translate-x-2')}`}
                  >
                    {f.evidence}
                  </span>
                </td>
                <td className="px-3 py-2.5">
                  <span
                    style={lag(i, 220)}
                    className={`inline-block ${show(step >= 2, 'scale-95')}`}
                  >
                    {f.pass === null ? (
                      <Badge size="sm">Not assessed</Badge>
                    ) : (
                      <Badge size="sm" variant="success">
                        Pass
                      </Badge>
                    )}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>

      <Panel
        className={`flex flex-col justify-between px-4 py-4 ${show(step >= 3, 'translate-y-2')}`}
      >
        <div className="space-y-1">
          <p className="m-0 text-2xs text-muted-foreground">Eligibility verdict</p>
          <p className="m-0 font-display text-3xl text-foreground">Bid</p>
          <p className="m-0 text-xs leading-relaxed text-muted-foreground">
            3 thresholds met with evidence. Liquidated damages are not stated, so they are not
            assessed.
          </p>
        </div>
        <div className="space-y-2">
          <Badge size="sm" variant="warning">
            AI-proposed
          </Badge>
          <p className="m-0 text-2xs text-muted-foreground">Your team confirms the decision.</p>
        </div>
      </Panel>
    </div>
  ),
};
