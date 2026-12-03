import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import { PublicNav } from '@/components/layout/PublicNav.js';
import { PublicFooter } from '@/components/layout/PublicFooter.js';
import { PlanCards } from '@/components/billing/PlanCards.js';
import { HeroTenderPage } from '@/components/landing/HeroTenderPage.js';
import { FeatureShowcase } from '@/components/landing/FeatureShowcase.js';
import { ProductVideo } from '@/components/landing/ProductVideo.js';
import { Button } from '@/components/ui/button.js';
import { useReveal } from '@/hooks/useReveal.js';

/**
 * Public landing page. Every claim here must be true of the product today: no statistics without
 * a source, no "deterministic extraction" (extraction uses an AI model and is validated against
 * the source), no export or discovery features that are not built yet. Screens are real app
 * screenshots with example data, labelled as examples.
 */

/** Self-hosted product video; set `src` (and `captions`, WebVTT) when it exists. */
const VIDEO: { src?: string; captions?: string } = {};

const PROBLEMS = [
  {
    problem: 'Requirements are spread over hundreds of pages and several PDFs.',
    outcome: 'Every page is read and each requirement is listed with its quote and page.',
    pin: 'NIT · p.14',
  },
  {
    problem: 'Proof sits in folders, not against the clause that asks for it.',
    outcome: 'Your company evidence is matched to each clause; missing or expired proof is a gap.',
    pin: 'CA cert · p.2',
  },
  {
    problem: 'The NIT says one thing, the bid data sheet or a corrigendum another.',
    outcome: 'Conflicting clauses are shown side by side, and corrigendum changes are listed.',
    pin: 'BDS p.3 ↔ NIT p.14',
  },
];

const STEPS = [
  {
    title: 'Upload the tender',
    body: 'The NIT, bid data sheet, forms and corrigenda. Pages that could not be read are flagged, not skipped.',
  },
  {
    title: 'Check each clause',
    body: 'Review every requirement next to its source page. Conflicts across documents are resolved once.',
  },
  {
    title: 'Match your evidence',
    body: 'Your company profile and documents are linked to the clauses that need them.',
  },
  {
    title: 'Decide and sign off',
    body: 'Bid or no-bid from the thresholds the tender states. Every review and decision is logged.',
  },
];

const SAFEGUARDS = [
  {
    title: 'Every clause cites its source.',
    body: 'A requirement is kept only if its quote is found on the cited page. Anything the tender does not state is shown as "Not stated", never filled in.',
  },
  {
    title: 'People make the decisions.',
    body: 'The AI reads and lists requirements. Confirming clauses, resolving conflicts and the final bid decision are done by your team.',
  },
  {
    title: 'Your workspace is yours.',
    body: 'Every query is scoped to your organisation, members join by one-time invite, and each review and status change is recorded in the audit trail.',
  },
];

const FAQ = [
  {
    q: 'Is the extraction done by AI?',
    a: 'Yes. An AI model reads each page and lists the requirements. Each one must quote the tender word for word, and the quote is checked against the page before it is shown. Pages the model could not handle are listed for manual review.',
  },
  {
    q: 'Does it replace our bid team?',
    a: 'No. It saves the reading and cross-checking. Your team confirms clauses, resolves conflicts and makes the bid decision.',
  },
  {
    q: 'Can we bid through more than one company?',
    a: 'Yes. One workspace can hold several companies, each with its own profile and evidence, and every bid is checked against the company bidding.',
  },
  {
    q: 'Who sees our documents?',
    a: 'Only members of your workspace. Documents are sent to an AI model to extract requirements and evidence details, and are otherwise kept within your workspace.',
  },
];

const DISPLAY = "font-display font-normal tracking-[-0.02em] [font-variation-settings:'opsz'_60]";

const Section: React.FC<{
  id?: string;
  className?: string;
  children: React.ReactNode;
}> = ({ id, className = '', children }) => {
  const ref = useReveal<HTMLElement>();
  return (
    <section ref={ref} id={id} className={`scroll-mt-16 py-20 sm:py-28 ${className}`}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">{children}</div>
    </section>
  );
};

/** "§ 02 Product" in the left gutter, the headline beside it. */
const SectionHead: React.FC<{ mark: string; title: React.ReactNode; lead?: string }> = ({
  mark,
  title,
  lead,
}) => (
  <div className="mb-12 grid grid-cols-1 gap-4 sm:mb-16 lg:grid-cols-12">
    <p className="tp-reveal m-0 pt-2 text-sm text-muted-foreground lg:col-span-4">
      <span className="font-display text-primary">§</span> {mark}
    </p>
    <div className="space-y-4 lg:col-span-8">
      <h2
        className={`tp-reveal m-0 max-w-[20ch] text-balance text-4xl leading-[1.08] text-foreground sm:text-5xl ${DISPLAY}`}
        style={{ '--i': 1 } as React.CSSProperties}
      >
        {title}
      </h2>
      {lead && (
        <p
          className="tp-reveal m-0 max-w-[36rem] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg"
          style={{ '--i': 2 } as React.CSSProperties}
        >
          {lead}
        </p>
      )}
    </div>
  </div>
);

const Marked: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="relative whitespace-nowrap">
    <span
      aria-hidden="true"
      className="absolute inset-x-[-0.06em] bottom-[0.08em] top-[0.45em] rounded-sm bg-marker/55"
    />
    <em className="relative font-normal italic">{children}</em>
  </span>
);

export const LandingPage: React.FC = () => (
  <div className="flex min-h-screen flex-col overflow-x-hidden bg-background text-foreground">
    <PublicNav />

    <main>
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:pb-28">
          <div className="space-y-7 lg:col-span-6">
            <p className="tp-rise m-0 text-sm text-muted-foreground">
              <span className="font-display text-primary">§</span> Bid assurance for large works
              tenders
            </p>
            <h1
              className={`tp-rise m-0 text-balance text-5xl leading-[1.02] text-foreground sm:text-6xl lg:text-7xl ${DISPLAY}`}
              style={{ animationDelay: '80ms' }}
            >
              Catch every{' '}
              <span className="relative">
                <span
                  aria-hidden="true"
                  className="tp-marker absolute inset-x-[-0.06em] bottom-[0.08em] top-[0.42em] rounded-sm bg-marker/55"
                  style={{ animationDelay: '500ms' }}
                />
                <em className="relative font-normal italic">disqualifying</em>
              </span>{' '}
              clause before you submit.
            </h1>
            <p
              className="tp-rise m-0 max-w-[34rem] text-pretty text-lg leading-relaxed text-muted-foreground"
              style={{ animationDelay: '160ms' }}
            >
              TenderPulse reads every page of the tender, lists each requirement with its exact
              quote and page, checks it against your company&apos;s evidence and shows your team
              what is still missing.
            </p>
            <div
              className="tp-rise flex flex-col gap-3 sm:flex-row"
              style={{ animationDelay: '240ms' }}
            >
              <Button asChild size="lg" className="gap-2">
                <Link to="/signup">
                  Start free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="#demo">Watch the demo</a>
              </Button>
            </div>
            <p className="m-0 text-xs text-muted-foreground">
              Free plan: one company and up to 3 tender analyses a month.
            </p>
          </div>
          <div className="lg:col-span-6">
            <HeroTenderPage />
          </div>
        </div>
      </section>

      <Section className="border-t border-border">
        <SectionHead
          mark="01 The problem"
          title={
            <>
              Large works bids fail on <Marked>details</Marked>, not on capability.
            </>
          }
        />
        <ol className="m-0 list-none divide-y divide-border border-y border-border p-0">
          {PROBLEMS.map((p, i) => (
            <li
              key={p.pin}
              className="tp-reveal grid grid-cols-1 gap-3 py-7 lg:grid-cols-12 lg:gap-8"
              style={{ '--i': i + 1 } as React.CSSProperties}
            >
              <p className="m-0 text-pretty text-base text-muted-foreground lg:col-span-4">
                {p.problem}
              </p>
              <p className="m-0 flex items-start gap-3 text-pretty text-base font-semibold text-foreground lg:col-span-6">
                <ArrowRight aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-primary" />
                {p.outcome}
              </p>
              <p className="m-0 pl-7 font-mono text-xs text-muted-foreground lg:col-span-2 lg:pl-0 lg:pt-1 lg:text-right">
                {p.pin}
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="product">
        <SectionHead
          mark="02 Product"
          title="The whole tender, read and checked in one place."
          lead="Real screens from the workspace, shown with an example tender."
        />
        <div className="tp-reveal" style={{ '--i': 3 } as React.CSSProperties}>
          <FeatureShowcase />
        </div>
      </Section>

      <Section id="demo" className="border-t border-border">
        <SectionHead
          mark="03 Demo"
          title="See a tender go from PDF to decision."
          lead="A short walkthrough of uploading a tender, reviewing its clauses and making the bid decision."
        />
        <div className="tp-reveal" style={{ '--i': 3 } as React.CSSProperties}>
          <ProductVideo
            src={VIDEO.src}
            captions={VIDEO.captions}
            posterLight="/landing/review-light.webp"
            posterDark="/landing/review-dark.webp"
            title="TenderPulse product walkthrough"
          />
        </div>
      </Section>

      <Section id="workflow" className="border-t border-border">
        <SectionHead
          mark="04 How it works"
          title="From tender PDF to a signed-off bid."
          lead="Four steps, each with the source page one click away."
        />
        <ol className="m-0 grid list-none grid-cols-1 gap-x-8 gap-y-10 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="tp-reveal space-y-3 border-t border-foreground pt-5"
              style={{ '--i': i + 1 } as React.CSSProperties}
            >
              <span className={`block text-4xl tabular-nums leading-none text-primary ${DISPLAY}`}>
                {i + 1}
              </span>
              <h3 className="m-0 text-base font-semibold text-foreground">{s.title}</h3>
              <p className="m-0 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <div className="dark">
        <Section id="trust" className="bg-background text-foreground">
          <SectionHead
            mark="05 Trust"
            title="Built so you can trust what it shows."
            lead="A bid decision is only as good as the clause behind it, so every requirement and figure leads back to the tender page it came from."
          />
          <ul className="m-0 grid list-none grid-cols-1 gap-8 p-0 md:grid-cols-3">
            {SAFEGUARDS.map((s, i) => (
              <li
                key={s.title}
                className="tp-reveal space-y-2 border-l border-primary/60 pl-5"
                style={{ '--i': i + 1 } as React.CSSProperties}
              >
                <h3 className="m-0 text-base font-semibold text-foreground">{s.title}</h3>
                <p className="m-0 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <Section id="pricing">
        <SectionHead mark="06 Pricing" title="Plans for one contractor or a group of companies." />
        <PlanCards displayMode="all" showToggle={true} />
        <div className="pt-8 text-center">
          <Link
            to="/pricing"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            Compare plans
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </Section>

      <Section className="border-t border-border">
        <SectionHead mark="07 Questions" title="Frequently asked questions." />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="divide-y divide-border border-y border-border lg:col-span-8 lg:col-start-5">
            {FAQ.map(({ q, a }) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm text-base font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                  {q}
                  <Plus
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-open:rotate-45"
                  />
                </summary>
                <p className="m-0 max-w-[40rem] pt-3 text-sm leading-relaxed text-muted-foreground">
                  {a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </Section>

      <Section className="border-t border-border">
        <div className="mx-auto max-w-3xl space-y-8 text-center">
          <h2
            className={`tp-reveal m-0 text-balance text-4xl leading-[1.08] text-foreground sm:text-6xl ${DISPLAY}`}
          >
            Put your next tender through it <Marked>before</Marked> you submit.
          </h2>
          <div
            className="tp-reveal flex flex-col justify-center gap-3 sm:flex-row"
            style={{ '--i': 1 } as React.CSSProperties}
          >
            <Button asChild size="lg" className="gap-2">
              <Link to="/signup">
                Start free
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/pricing">See pricing</Link>
            </Button>
          </div>
        </div>
      </Section>
    </main>

    <PublicFooter />
  </div>
);
