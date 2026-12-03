import React from 'react';
import { PublicNav } from '@/components/layout/PublicNav.js';
import { PublicFooter } from '@/components/layout/PublicFooter.js';
import { PlanCards } from '@/components/billing/PlanCards.js';
import { Check } from 'lucide-react';

const PLANS = ['Free', 'Starter', 'Growth', 'Business', 'Enterprise'];
const GROWTH = 2;

/** A cell is a figure or label, or `true` / `false` for included / not included. */
const ROWS: [string, (string | boolean)[]][] = [
  ['Company legal entities', ['1', '1', '5', '15', 'Unlimited']],
  ['Team member seats', ['1', '3', '10', '25', 'Unlimited']],
  ['Tender analyses per month', ['3', '15', '50', '150', 'Unlimited']],
  ['Evidence document storage', ['100 MB', '1 GB', '5 GB', '20 GB', '100+ GB VPC']],
  ['Bid / no-bid recommendation', [true, true, true, true, true]],
  ['Disqualification risk alerts', [false, true, true, true, true]],
  ['Human review sign-off workflow', [false, false, true, true, true]],
  ['PDF compliance dossier export', [false, true, true, true, true]],
  [
    'Support',
    ['Community', 'Standard email', 'Priority 24h', 'Dedicated account manager', '24/7 phone SLA'],
  ],
];

const Cell: React.FC<{ value: string | boolean }> = ({ value }) =>
  value === true ? (
    <>
      <Check className="mx-auto h-4 w-4 text-primary" aria-hidden="true" />
      <span className="sr-only">Included</span>
    </>
  ) : value === false ? (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">Not included</span>
    </>
  ) : (
    <>{value}</>
  );

export const PricingPage: React.FC = () => (
  <div className="flex min-h-screen flex-col bg-background text-foreground">
    <PublicNav />

    <section className="border-b border-border">
      <div className="mx-auto max-w-6xl px-4 pb-12 pt-14 sm:px-6 md:pb-14 md:pt-20 lg:px-8">
        <p className="m-0 text-sm text-muted-foreground">
          <span className="font-display text-primary">§</span> Pricing
        </p>
        <h1 className="mt-4 max-w-3xl font-display text-4xl tracking-tight text-foreground sm:text-5xl">
          Plans for one contractor or a group of companies.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
          Start free with one company and three tenders a month. Move up when you bid for more
          companies, with more people, or more often. Change plans at any time.
        </p>
      </div>
    </section>

    <section className="border-b border-border py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <PlanCards displayMode="all" showToggle={true} />
      </div>
    </section>

    <section className="py-16">
      <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6 lg:px-8">
        <div className="space-y-2">
          <p className="m-0 text-sm text-muted-foreground">
            <span className="font-display text-primary">§</span> Comparison
          </p>
          <h2 className="font-display text-3xl tracking-tight text-foreground">
            Compare plans line by line.
          </h2>
        </div>

        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th scope="col" className="h-10 w-1/4 px-4 text-xs font-semibold text-foreground">
                  Feature
                </th>
                {PLANS.map((name, i) => (
                  <th
                    key={name}
                    scope="col"
                    className={`h-10 px-4 text-center text-xs font-semibold ${
                      i === GROWTH ? 'bg-primary/5 text-primary' : 'text-foreground'
                    }`}
                  >
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ROWS.map(([label, cells]) => (
                <tr key={label}>
                  <th scope="row" className="px-4 py-3 font-medium text-foreground">
                    {label}
                  </th>
                  {cells.map((value, i) => (
                    <td
                      key={PLANS[i]}
                      className={`px-4 py-3 text-center tabular-nums ${
                        i === GROWTH ? 'bg-primary/5 text-foreground' : 'text-muted-foreground'
                      }`}
                    >
                      <Cell value={value} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <PublicFooter />
  </div>
);
