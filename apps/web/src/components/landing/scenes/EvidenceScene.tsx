import { Badge } from '@/components/common/Badge.js';
import type { SceneDef } from './Scene.js';
import { Panel, lag, show } from './kit.js';

const PAIRS: { need: string; doc: string; meta: string; ok: boolean }[] = [
  {
    need: 'Turnover certificate with UDIN',
    doc: 'CA certificate, FY 2023–24',
    meta: 'UDIN on file',
    ok: true,
  },
  {
    need: 'Similar work completed',
    doc: 'Work completion certificate',
    meta: 'Highway EPC, ₹185.40 Cr',
    ok: true,
  },
  {
    need: 'Valid ISO 9001 certificate',
    doc: 'ISO 9001:2015 certificate',
    meta: 'Valid to 31 Mar 2026',
    ok: false,
  },
];

/** The company vault → what the tender asks → each requirement matched to a document → status. */
export const evidenceScene: SceneDef = {
  label:
    'Example: documents in the company profile are matched to what the tender asks for, showing which are matched and which have expired.',
  crumb: 'Company evidence',
  steps: ['Company vault', 'Tender asks', 'Match', 'Status'],
  durations: [1100, 1300, 1800, 3200],
  render: (step) => (
    <Panel className="h-full">
      <div className="grid grid-cols-[13rem_1fr_16rem_6rem] items-center border-b border-border px-3 py-2 text-2xs text-muted-foreground">
        <span>Tender asks</span>
        <span />
        <span>Company document</span>
        <span className="text-right">Status</span>
      </div>
      <ul className="m-0 list-none divide-y divide-border p-0">
        {PAIRS.map((p, i) => (
          <li key={p.need} className="grid grid-cols-[13rem_1fr_16rem_6rem] items-center px-3 py-4">
            <span
              style={lag(i, 140)}
              className={`text-sm font-medium text-foreground ${show(step >= 1, '-translate-x-2')}`}
            >
              {p.need}
            </span>
            {/* Connector: draws from the requirement to its document. */}
            <span className="px-2">
              <span
                style={lag(i, 220)}
                className={`block h-px origin-left bg-primary transition-transform duration-700 ease-out ${step >= 2 ? 'scale-x-100' : 'scale-x-0'}`}
              />
            </span>
            <span
              style={lag(i, 100)}
              className={`rounded-md border border-border px-2.5 py-1.5 ${show(step >= 0, 'translate-x-2')}`}
            >
              <span className="block text-xs font-semibold text-foreground">{p.doc}</span>
              <span className="block text-2xs text-muted-foreground">{p.meta}</span>
            </span>
            <span style={lag(i, 200)} className={`justify-self-end ${show(step >= 3, 'scale-95')}`}>
              <Badge size="sm" variant={p.ok ? 'success' : 'warning'}>
                {p.ok ? 'Matched' : 'Expired'}
              </Badge>
            </span>
          </li>
        ))}
      </ul>
      <p className={`m-0 px-3 py-3 text-2xs text-muted-foreground ${show(step >= 3)}`}>
        Upload once in the company profile; every tender reuses it.
      </p>
    </Panel>
  ),
};
