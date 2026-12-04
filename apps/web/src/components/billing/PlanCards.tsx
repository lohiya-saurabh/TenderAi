import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getPlans, type PlanDefinition, type BillingInterval } from '@/api/billing.js';
import { Button } from '@/components/ui/button.js';
import { Badge } from '@/components/common/Badge.js';
import { Check, ArrowRight } from 'lucide-react';

const CANONICAL_PLANS: PlanDefinition[] = [
  {
    tier: 'FREE',
    name: 'Free evaluation',
    description: 'For contractors exploring tender intelligence and bid readiness.',
    monthlyPriceInr: 0,
    annualMonthlyPriceInr: 0,
    features: [
      'Basic Bid / No-Bid scoring engine',
      'Clause-by-clause compliance matrix',
      'Standard NIT document extraction',
      'Community email support',
    ],
    entitlements: {
      'companies.max': 1,
      'users.max': 1,
      'tender_analyses.monthly': 3,
      'evidence_storage.mb': 100,
      'risk_analysis.advanced': false,
      'human_review.workflow': false,
    },
  },
  {
    tier: 'STARTER',
    name: 'Starter plan',
    description: 'For small vendors beginning structured public procurement operations.',
    monthlyPriceInr: 999,
    annualMonthlyPriceInr: 799,
    features: [
      'Tender risk analysis & radar',
      'Dual-sided evidence grounding citations',
      'Automated deadline & expiry notifications',
      'Exportable compliance audit summaries',
      'Standard email & ticketing support',
    ],
    entitlements: {
      'companies.max': 1,
      'users.max': 3,
      'tender_analyses.monthly': 15,
      'evidence_storage.mb': 1024,
      'risk_analysis.advanced': true,
      'human_review.workflow': false,
    },
  },
  {
    tier: 'GROWTH',
    name: 'Growth plan',
    description: 'For active MSME bid teams managing multiple sister entities.',
    monthlyPriceInr: 2499,
    annualMonthlyPriceInr: 1999,
    highlighted: true,
    features: [
      'Human review adjudication console',
      'Full statutory compliance sign-off workflow',
      'Priority OCR & fast document extraction',
      'CA UDIN & SFMS certificate alerts',
      'Custom eligibility matching criteria',
      'Priority 24-hour turnaround support',
    ],
    entitlements: {
      'companies.max': 5,
      'users.max': 10,
      'tender_analyses.monthly': 50,
      'evidence_storage.mb': 5120,
      'risk_analysis.advanced': true,
      'human_review.workflow': true,
    },
  },
  {
    tier: 'BUSINESS',
    name: 'Business plan',
    description: 'For multi-entity EPC contractors & consortium bidding leaders.',
    monthlyPriceInr: 6999,
    annualMonthlyPriceInr: 5599,
    features: [
      'Multi-entity & JV consortium switching',
      'Full collaborative review sign-off queue',
      'Cryptographic audit trail & PDF exports',
      'Custom clause taxonomy models',
      'Dedicated compliance specialist review',
      'Dedicated Account Manager with SLA',
    ],
    entitlements: {
      'companies.max': 15,
      'users.max': 25,
      'tender_analyses.monthly': 150,
      'evidence_storage.mb': 20480,
      'risk_analysis.advanced': true,
      'human_review.workflow': true,
    },
  },
  {
    tier: 'ENTERPRISE',
    name: 'Enterprise plan',
    description: 'For infrastructure enterprises requiring custom volume and security.',
    monthlyPriceInr: null,
    annualMonthlyPriceInr: null,
    features: [
      'Custom monthly analysis volume',
      'SSO Authentication (SAML / OIDC)',
      'Custom ERP & procurement integrations',
      'Private VPC & Self-Hosted deployment',
      'Custom SLA & 24/7 dedicated telephone support',
      'Custom master services agreement & invoicing',
    ],
    entitlements: {
      'companies.max': 9999,
      'users.max': 9999,
      'tender_analyses.monthly': 9999,
      'evidence_storage.mb': 102400,
      'risk_analysis.advanced': true,
      'human_review.workflow': true,
    },
  },
];

export interface PlanCardsProps {
  initialInterval?: BillingInterval;
  displayMode?: 'all' | 'flagship';
  showToggle?: boolean;
  /** Limits only, without the capability lists (the landing page; /pricing shows them all). */
  compact?: boolean;
}

export const PlanCards: React.FC<PlanCardsProps> = ({
  initialInterval = 'MONTHLY',
  displayMode = 'all',
  showToggle = true,
  compact = false,
}) => {
  const [billingInterval, setBillingInterval] = useState<BillingInterval>(initialInterval);
  const [plans, setPlans] = useState<PlanDefinition[]>(CANONICAL_PLANS);

  useEffect(() => {
    const fetchCatalog = async () => {
      const res = await getPlans();
      if (res.ok && res.data && res.data.length > 0) {
        setPlans(res.data);
      }
    };
    fetchCatalog();
  }, []);

  const displayedPlans =
    displayMode === 'flagship'
      ? plans.filter((p) => p.tier === 'STARTER' || p.tier === 'GROWTH' || p.tier === 'BUSINESS')
      : plans;

  const isAnnual = billingInterval === 'ANNUAL';
  const count = displayedPlans.length;

  return (
    <div className="space-y-6">
      {showToggle && (
        <div className="flex justify-center">
          <div
            role="group"
            aria-label="Billing interval"
            className="inline-flex items-center gap-0.5 rounded-md border border-border bg-muted/40 p-0.5"
          >
            {(['MONTHLY', 'ANNUAL'] as const).map((interval) => {
              const on = billingInterval === interval;
              return (
                <button
                  key={interval}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setBillingInterval(interval)}
                  className={`inline-flex h-7 items-center gap-1.5 rounded px-3 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    on
                      ? 'bg-card text-foreground ring-1 ring-border'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {interval === 'MONTHLY' ? 'Monthly' : 'Annual'}
                  {interval === 'ANNUAL' && (
                    <Badge variant="success" size="sm">
                      Save 20%
                    </Badge>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* One ruled sheet, a column per plan: hairlines come from the 1px gap over the border colour. */}
      <ul
        className={`m-0 grid list-none gap-px overflow-hidden rounded-lg border border-border bg-border p-0 ${
          displayMode === 'flagship'
            ? 'mx-auto max-w-5xl grid-cols-1 md:grid-cols-3'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'
        }`}
      >
        {displayedPlans.map((plan, i) => {
          const price = isAnnual
            ? (plan.annualMonthlyPriceInr ?? plan.monthlyPriceInr)
            : plan.monthlyPriceInr;
          const isHighlighted = plan.highlighted || plan.tier === 'GROWTH';
          const isBusiness = plan.tier === 'BUSINESS';
          const e = plan.entitlements;
          const limit = (n: number, text: string) => (n >= 9999 ? 'Unlimited' : text);
          const limits: [string, string][] = [
            ['Companies', limit(e['companies.max'], `${e['companies.max']}`)],
            ['Team seats', limit(e['users.max'], `${e['users.max']}`)],
            [
              'Tenders a month',
              limit(e['tender_analyses.monthly'], `${e['tender_analyses.monthly']}`),
            ],
            [
              'Evidence storage',
              e['evidence_storage.mb'] >= 1024
                ? `${(e['evidence_storage.mb'] / 1024).toFixed(0)} GB`
                : `${e['evidence_storage.mb']} MB`,
            ],
          ];
          // An odd last plan spans the two-column (sm) layout instead of leaving an empty cell.
          const spanLast =
            displayMode !== 'flagship' && i === count - 1 && count % 2 === 1
              ? 'sm:col-span-2 lg:col-span-1'
              : '';

          return (
            <li
              key={plan.tier}
              className={`relative isolate flex flex-col bg-card p-5 ${spanLast}`}
            >
              {isHighlighted && (
                <>
                  {/* Tint under the content; the cell stays opaque so the hairline gap stays a line. */}
                  <span aria-hidden="true" className="absolute inset-0 -z-10 bg-primary/5" />
                  <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-primary" />
                </>
              )}

              <div className="flex min-h-6 items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">{plan.name}</h3>
                {isHighlighted ? (
                  <Badge variant="primary" size="sm">
                    Most popular
                  </Badge>
                ) : isBusiness ? (
                  <Badge variant="neutral" size="sm">
                    High volume
                  </Badge>
                ) : null}
              </div>
              <p className="mt-1 line-clamp-3 text-xs sm:min-h-[3lh] leading-relaxed text-muted-foreground">
                {plan.description}
              </p>

              <div className="mt-5">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-4xl tracking-tight text-foreground tabular-nums">
                    {price !== null ? `₹${price.toLocaleString('en-IN')}` : 'Custom'}
                  </span>
                  {price !== null && <span className="text-xs text-muted-foreground">/ month</span>}
                </div>
                <p className="mt-1 text-2xs text-muted-foreground tabular-nums">
                  {price === null
                    ? 'Contract priced to your volume'
                    : price === 0
                      ? 'No card required'
                      : isAnnual
                        ? `Billed annually, ₹${(price * 12).toLocaleString('en-IN')} a year`
                        : 'Billed monthly'}
                </p>
              </div>

              <dl className="mt-5 space-y-2 border-t border-border pt-4 text-xs">
                {limits.map(([label, value]) => (
                  <div key={label} className="flex items-end gap-2">
                    <dt className="whitespace-nowrap text-muted-foreground">{label}</dt>
                    <span
                      aria-hidden="true"
                      className="mb-1 flex-1 border-b border-dotted border-border"
                    />
                    <dd className="m-0 whitespace-nowrap font-medium text-foreground tabular-nums">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>

              {!compact && (
                <ul className="m-0 mt-4 list-none space-y-1.5 border-t border-border p-0 pt-4">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span className="leading-snug">{feat}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-auto pt-6">
                <Button
                  asChild
                  variant={isHighlighted ? 'default' : 'outline'}
                  className="group w-full gap-1.5"
                >
                  {plan.tier === 'ENTERPRISE' ? (
                    <Link to="/signup?plan=ENTERPRISE">Contact sales</Link>
                  ) : (
                    <Link to={`/signup?plan=${plan.tier}&interval=${billingInterval}`}>
                      {isHighlighted
                        ? 'Start Growth trial'
                        : `Choose ${plan.name.replace(/ (plan|evaluation)$/i, '')}`}
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
                    </Link>
                  )}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
