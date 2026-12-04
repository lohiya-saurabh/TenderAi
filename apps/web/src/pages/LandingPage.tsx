import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import { PublicNav } from '@/components/layout/PublicNav.js';
import { PublicFooter } from '@/components/layout/PublicFooter.js';
import { PageSheet, type SheetProps } from '@/components/landing/PageSheet.js';
import { PlanCards } from '@/components/billing/PlanCards.js';
import { HeroTenderPage } from '@/components/landing/HeroTenderPage.js';
import { FeatureShowcase } from '@/components/landing/FeatureShowcase.js';
import { ScrollShowcase } from '@/components/landing/ScrollShowcase.js';
import { ProductVideo } from '@/components/landing/ProductVideo.js';
import { SignOffCard } from '@/components/landing/SignOffCard.js';
import { Words } from '@/components/landing/Words.js';
import { Button } from '@/components/ui/button.js';
import { useReveal } from '@/hooks/useReveal.js';

/**
 * Public landing page. Every claim here must be true of the product today: no statistics without
 * a source, no "deterministic extraction" (extraction uses an AI model and is validated against
 * the source), no export or discovery features that are not built yet. Screens are real app
 * screenshots with example data, labelled as examples.
 */

/** Self-hosted pitch video and its captions, rendered by scripts/pitch-video (example data). */
const VIDEO = { src: '/landing/pitch.mp4', captions: '/landing/pitch.vtt' };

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
    q: 'What happens when a corrigendum is issued?',
    a: 'Upload it to the bid. Each change is listed with its quote and page and matched to the tender clause it alters, and the bid decision is flagged for re-evaluation.',
  },
  {
    q: 'Can we bid through more than one company?',
    a: 'Yes. One workspace can hold several companies, each with its own profile and evidence, and every bid is checked against the company bidding.',
  },
  {
    q: 'Who sees our documents?',
    a: 'Only members of your workspace. Documents are sent to an AI model to extract requirements and evidence details, and are otherwise kept within your workspace.',
  },
  {
    q: 'What does the free plan include?',
    a: 'One company, one user, up to 3 tender analyses a month and 100 MB of evidence storage. No card is needed.',
  },
];

const DISPLAY = "font-display font-normal tracking-[-0.02em] [font-variation-settings:'opsz'_60]";
const vars = (v: Record<string, number>) => v as React.CSSProperties;
/** Landing call-to-action motion: a press response and an arrow that leans forward on hover. */
const PRESS =
  'group transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.97] motion-reduce:active:scale-100';
const ARROW =
  'h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none';

const Section: React.FC<{
  id?: string;
  className?: string;
  /** The marked-up sheet this section sits on (PageSheet). */
  sheet?: SheetProps;
  children: React.ReactNode;
}> = ({ id, className = '', sheet, children }) => {
  const ref = useReveal<HTMLElement>();
  return (
    <section
      ref={ref}
      id={id}
      className={`relative scroll-mt-16 py-20 sm:py-24 lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center lg:py-16 lg-short:py-4 ${className}`}
    >
      {sheet && <PageSheet {...sheet} />}
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">{children}</div>
    </section>
  );
};

const Mark: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="tp-reveal m-0 text-sm text-muted-foreground">
    <span className="font-display text-primary">§</span> {children}
  </p>
);

/** "§ 02 Product" in the left gutter, the headline beside it. */
const SectionHead: React.FC<{
  mark: string;
  title: React.ReactNode;
  lead?: string;
  /** Tighter spacing, for a section that must fit one screen with a large body. */
  compact?: boolean;
}> = ({ mark, title, lead, compact }) => (
  <div
    className={`grid grid-cols-1 gap-4 lg:grid-cols-12 ${compact ? 'mb-8' : 'mb-12 sm:mb-16 lg:mb-12'}`}
  >
    <div className="pt-2 lg:col-span-4">
      <Mark>{mark}</Mark>
    </div>
    <div className="space-y-4 lg:col-span-8">
      <h2
        className={`tp-words m-0 max-w-[20ch] text-balance text-4xl leading-[1.08] text-foreground sm:text-5xl ${DISPLAY}`}
      >
        <Words>{title}</Words>
      </h2>
      {lead && (
        <p
          className="tp-reveal m-0 max-w-[36rem] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg"
          style={vars({ '--i': 3 })}
        >
          {lead}
        </p>
      )}
    </div>
  </div>
);

/** A marked word in a section headline; the marker sweeps in after the words land. */
const Marked: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="relative whitespace-nowrap">
    <span
      aria-hidden="true"
      className="tp-mark-reveal absolute inset-x-[-0.06em] bottom-[0.08em] top-[0.45em] rounded-sm bg-marker/55"
    />
    <em className="relative font-normal italic">{children}</em>
  </span>
);

export const LandingPage: React.FC = () => (
  <div
    id="top"
    className="flex min-h-screen flex-col overflow-x-clip bg-background text-foreground"
  >
    <PublicNav />

    <div className="relative isolate">
      <main>
        <section className="relative overflow-hidden lg:flex lg:min-h-[calc(100svh-4rem)] lg:items-center">
          <PageSheet page={1} lines={false} />
          <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-14 px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-12">
            <div className="space-y-7 lg:col-span-6">
              <p className="tp-rise m-0 text-sm text-muted-foreground">
                <span className="font-display text-primary">§</span> Bid assurance for large works
                tenders
              </p>
              <h1
                className={`tp-words-now m-0 text-balance text-5xl leading-[1.02] text-foreground sm:text-6xl lg:text-7xl ${DISPLAY}`}
              >
                <Words>
                  Catch every{' '}
                  <span className="relative">
                    <span
                      aria-hidden="true"
                      className="tp-marker absolute inset-x-[-0.06em] bottom-[0.08em] top-[0.42em] rounded-sm bg-marker/55"
                      style={{ animationDelay: '900ms' }}
                    />
                    <em className="relative font-normal italic">disqualifying</em>
                  </span>{' '}
                  clause before you submit.
                </Words>
              </h1>
              <p
                className="tp-rise m-0 max-w-[34rem] text-pretty text-lg leading-relaxed text-muted-foreground"
                style={{ animationDelay: '450ms' }}
              >
                TenderPulse reads every page of the tender, lists each requirement with its exact
                quote and page, checks it against your company&apos;s evidence and shows your team
                what is still missing.
              </p>
              <div
                className="tp-rise flex flex-col gap-3 sm:flex-row"
                style={{ animationDelay: '550ms' }}
              >
                <Button asChild size="lg" className={`gap-2 ${PRESS}`}>
                  <Link to="/signup">
                    Start free
                    <ArrowRight className={ARROW} />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className={PRESS}>
                  <a href="#demo">Watch the demo</a>
                </Button>
              </div>
              <p
                className="tp-rise m-0 text-xs text-muted-foreground"
                style={{ animationDelay: '650ms' }}
              >
                Free plan: one company and up to 3 tender analyses a month.
              </p>
            </div>
            <div className="lg:col-span-6">
              <HeroTenderPage />
            </div>
          </div>
        </section>

        <Section
          sheet={{
            page: 2,
            mark: '01',
            note: { text: 'annexure?', pageRef: 'p.3', highlight: true },
          }}
        >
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
                className="tp-reveal grid grid-cols-1 gap-3 py-7 lg:grid-cols-12 lg:gap-4"
                style={vars({ '--i': i + 2 })}
              >
                <p className="m-0 text-pretty text-base text-muted-foreground lg:col-span-4 lg:pr-8">
                  {p.problem}
                </p>
                <p className="m-0 flex items-start gap-3 text-pretty text-base font-semibold text-foreground lg:col-span-6">
                  <ArrowRight
                    aria-hidden="true"
                    className="tp-nudge mt-1 h-4 w-4 shrink-0 text-primary"
                    style={vars({ '--i': i + 2 })}
                  />
                  {p.outcome}
                </p>
                <p className="m-0 whitespace-nowrap pl-7 font-mono text-xs text-muted-foreground lg:col-span-2 lg:pl-0 lg:pt-1 lg:text-right">
                  {p.pin}
                </p>
              </li>
            ))}
          </ol>
        </Section>

        <div id="product" className="scroll-mt-0">
          <div className="hidden lg:block">
            <ScrollShowcase
              head={
                <SectionHead
                  compact
                  mark="02 Product"
                  title="The whole tender, read and checked in one place."
                />
              }
            />
          </div>
          <div className="lg:hidden">
            <Section>
              <SectionHead
                mark="02 Product"
                title="The whole tender, read and checked in one place."
                lead="Each workflow played out in the workspace, with an example tender."
              />
              <div className="tp-reveal" style={vars({ '--i': 4 })}>
                <FeatureShowcase />
              </div>
            </Section>
          </div>
        </div>

        <Section
          id="demo"
          sheet={{ page: 3, mark: '03', note: { text: 'verify ✓', pageRef: 'p.14' } }}
        >
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-4">
            <div className="space-y-5 lg:col-span-4 lg:pr-10">
              <Mark>03 Demo</Mark>
              <h2
                className={`tp-words m-0 text-balance text-4xl leading-[1.08] text-foreground sm:text-5xl ${DISPLAY}`}
              >
                <Words>See a tender go from PDF to decision.</Words>
              </h2>
              <p
                className="tp-reveal m-0 text-pretty text-base leading-relaxed text-muted-foreground"
                style={vars({ '--i': 3 })}
              >
                A short walkthrough of uploading a tender, reviewing its clauses and making the bid
                decision.
              </p>
            </div>
            <div className="tp-reveal lg:col-span-8" style={vars({ '--i': 4 })}>
              <ProductVideo
                src={VIDEO.src}
                captions={VIDEO.captions}
                posterLight="/landing/review-light.webp"
                posterDark="/landing/review-dark.webp"
                title="TenderPulse product walkthrough"
              />
            </div>
          </div>
        </Section>

        <Section
          id="workflow"
          sheet={{
            page: 4,
            mark: '04',
            note: { text: 'four steps', pageRef: 'p.1', circled: '4.2' },
          }}
        >
          <SectionHead
            mark="04 How it works"
            title="From tender PDF to a signed-off bid."
            lead="Four steps, each with the source page one click away."
          />
          <ol className="m-0 grid list-none grid-cols-1 gap-x-8 gap-y-10 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="space-y-3" style={vars({ '--i': i + 1 })}>
                <span aria-hidden="true" className="tp-draw-x block h-px bg-foreground" />
                <div className="tp-reveal space-y-3 pt-2" style={vars({ '--i': i + 2 })}>
                  <span
                    className={`block text-4xl tabular-nums leading-none text-primary ${DISPLAY}`}
                  >
                    {i + 1}
                  </span>
                  <h3 className="m-0 text-base font-semibold text-foreground">{s.title}</h3>
                  <p className="m-0 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <div className="dark">
          <Section
            id="trust"
            className="isolate bg-background text-foreground"
            sheet={{
              page: 5,
              mark: '05',
              note: { text: 'source p.14', pageRef: 'p.14', highlight: true },
            }}
          >
            <SectionHead
              mark="05 Trust"
              title="Built so you can trust what it shows."
              lead="A bid decision is only as good as the clause behind it, so every requirement and figure leads back to the tender page it came from."
            />
            <ul className="m-0 grid list-none grid-cols-1 gap-8 p-0 md:grid-cols-3">
              {SAFEGUARDS.map((s, i) => (
                <li key={s.title} className="relative pl-5" style={vars({ '--i': i + 1 })}>
                  <span
                    aria-hidden="true"
                    className="tp-draw-y absolute inset-y-0 left-0 w-px bg-primary/70"
                  />
                  <div className="tp-reveal space-y-2" style={vars({ '--i': i + 2 })}>
                    <h3 className="m-0 text-base font-semibold text-foreground">{s.title}</h3>
                    <p className="m-0 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        </div>

        <Section
          id="pricing"
          sheet={{ page: 6, mark: '06', lines: false, note: { text: 'compare', pageRef: 'p.2' } }}
        >
          <SectionHead
            compact
            mark="06 Pricing"
            title="Plans for one contractor or a group of companies."
          />
          <div className="tp-reveal" style={vars({ '--i': 3 })}>
            <PlanCards displayMode="all" showToggle={true} compact />
          </div>
          <div className="pt-8 text-center lg-short:pt-4">
            <Link
              to="/pricing"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              Compare plans
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
            </Link>
          </div>
        </Section>

        <Section
          id="faq"
          sheet={{
            page: 7,
            mark: '07',
            lines: false,
            note: { text: 'asked ✓', pageRef: 'p.9', circled: '7.1' },
          }}
        >
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-4">
            <div className="space-y-6 lg:sticky lg:top-24 lg:col-span-4 lg:self-start lg:pr-10">
              <Mark>07 Questions</Mark>
              <h2
                className={`tp-words m-0 text-balance text-4xl leading-[1.08] text-foreground sm:text-5xl ${DISPLAY}`}
              >
                <Words>Questions, answered.</Words>
              </h2>
              <p
                className="tp-reveal m-0 text-pretty text-sm leading-relaxed text-muted-foreground"
                style={vars({ '--i': 3 })}
              >
                The quickest way to judge it is on a tender you know. The free plan covers three
                analyses a month.
              </p>
              <Link
                to="/signup"
                className="tp-reveal group inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                style={vars({ '--i': 4 })}
              >
                Try it on your next tender
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
              </Link>
            </div>
            <ol className="m-0 list-none border-t border-border p-0 lg:col-span-8">
              {FAQ.map(({ q, a }, i) => (
                <li
                  key={q}
                  className="tp-reveal border-b border-border"
                  style={vars({ '--i': i + 2 })}
                >
                  <details className="tp-faq group">
                    <summary className="grid cursor-pointer list-none grid-cols-[2.75rem_1fr_auto] items-baseline gap-2 py-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                      <span className="font-mono text-xs tabular-nums text-muted-foreground transition-colors duration-200 group-open:text-primary">
                        Q.{String(i + 1).padStart(2, '0')}
                      </span>
                      <span
                        className={`text-xl leading-snug text-foreground transition-colors duration-200 group-hover:text-primary sm:text-2xl ${DISPLAY}`}
                      >
                        {q}
                      </span>
                      <span className="flex h-8 w-8 items-center justify-center self-center rounded-full border border-border text-muted-foreground transition-[transform,background-color,color,border-color] duration-300 ease-out group-open:rotate-45 group-open:border-primary group-open:bg-primary group-open:text-primary-foreground motion-reduce:transition-none">
                        <Plus aria-hidden="true" className="h-4 w-4" />
                      </span>
                    </summary>
                    <p className="m-0 max-w-[40rem] pb-6 pl-[2.75rem] pr-10 text-base leading-relaxed text-muted-foreground">
                      {a}
                    </p>
                  </details>
                </li>
              ))}
            </ol>
          </div>
        </Section>

        <Section
          sheet={{
            page: 8,
            lines: false,
            note: { text: 'sign here', pageRef: 'p.212', highlight: true },
          }}
        >
          <SignOffCard
            title={
              <Words>
                Put your next tender through it <Marked>before</Marked> you submit.
              </Words>
            }
            titleClassName={`tp-words m-0 text-balance text-4xl leading-[1.05] text-foreground sm:text-5xl lg:text-6xl ${DISPLAY}`}
            actions={
              <>
                <Button asChild size="lg" className={`gap-2 ${PRESS}`}>
                  <Link to="/signup">
                    Start free
                    <ArrowRight className={ARROW} />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className={PRESS}>
                  <Link to="/pricing">See pricing</Link>
                </Button>
              </>
            }
          />
        </Section>
      </main>

      <PublicFooter />
    </div>
  </div>
);
