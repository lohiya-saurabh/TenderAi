import React from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { Badge } from '@/components/common/Badge.js';

/**
 * Product tour on the landing page. Each tab shows a real screenshot of the app, taken from the
 * demo workspace (example tender data, labelled as such), in the viewer's theme.
 */
const FEATURES = [
  {
    id: 'extract',
    title: 'Every requirement, quoted',
    body: 'Each requirement is listed with the exact words of the tender and the page they are on. Open the source and the quote is highlighted on the page.',
    alt: 'Clause workspace showing the Earnest Money Deposit clause next to its source page',
  },
  {
    id: 'review',
    title: 'Review clause by clause',
    body: 'Filter by status, category or document, confirm a clause once you have seen its source, and keep track of what your team has checked.',
    alt: 'Clause list with filters and review status for each clause',
  },
  {
    id: 'conflicts',
    title: 'Contradictions, side by side',
    body: 'When two documents state different values for the same requirement, both quotes are shown together so the conflict is resolved once.',
    alt: 'Conflict view showing two clauses that state different values',
  },
  {
    id: 'decision',
    title: 'A bid decision you can trace',
    body: 'The verdict is worked out from the thresholds the tender states and your company evidence. It is a proposal: your team confirms it.',
    alt: 'Eligibility verdict with each factor and whether it passes',
  },
  {
    id: 'corrigendum',
    title: 'What the corrigendum changed',
    body: 'Upload a corrigendum and see each change with its quote and page, matched to the tender clause it alters.',
    alt: 'Corrigendum changes listing a new deadline, a modified clause and an added requirement',
  },
  {
    id: 'evidence',
    title: 'Company proof, kept once',
    body: 'Registrations, financials, certificates and past projects live in one company profile and are reused for every tender.',
    alt: 'Company profile with registrations and evidence documents',
  },
  {
    id: 'chat',
    title: 'Ask the tender',
    body: 'Ask a question about the tender or your qualification and get an answer with links to the pages it comes from.',
    alt: 'Copilot answer citing the tender document and page',
  },
] as const;

export const FeatureShowcase: React.FC = () => (
  <TabsPrimitive.Root defaultValue="extract" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
    <TabsPrimitive.List
      aria-label="Product features"
      className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 lg:col-span-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0"
    >
      {FEATURES.map((f, i) => (
        <TabsPrimitive.Trigger
          key={f.id}
          value={f.id}
          className="group shrink-0 rounded-lg border border-transparent px-3 py-2 text-left transition-colors duration-150 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=active]:border-border data-[state=active]:bg-card lg:px-4 lg:py-3"
        >
          <span className="flex items-baseline gap-3">
            <span className="font-mono text-xs tabular-nums text-muted-foreground group-data-[state=active]:text-primary">
              {String(i + 1).padStart(2, '0')}
            </span>
            <span className="whitespace-nowrap text-sm font-semibold text-muted-foreground group-data-[state=active]:text-foreground lg:whitespace-normal">
              {f.title}
            </span>
          </span>
          <span className="hidden pl-8 pt-1 text-sm leading-relaxed text-muted-foreground lg:group-data-[state=active]:block">
            {f.body}
          </span>
        </TabsPrimitive.Trigger>
      ))}
    </TabsPrimitive.List>

    {FEATURES.map((f) => (
      <TabsPrimitive.Content
        key={f.id}
        value={f.id}
        className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:col-span-8"
      >
        <p className="m-0 mb-4 text-sm leading-relaxed text-muted-foreground lg:hidden">{f.body}</p>
        <figure className="m-0 overflow-hidden rounded-xl border border-border bg-card shadow-page">
          <figcaption className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
            <span className="text-xs font-semibold text-foreground">{f.title}</span>
            <Badge variant="neutral">Example data</Badge>
          </figcaption>
          <div className="tp-rise aspect-[16/10] bg-muted/40">
            <img
              src={`/landing/${f.id}-light.webp`}
              alt={f.alt}
              width={1440}
              height={900}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-contain object-top dark:hidden"
            />
            <img
              src={`/landing/${f.id}-dark.webp`}
              alt={f.alt}
              width={1440}
              height={900}
              loading="lazy"
              decoding="async"
              className="hidden h-full w-full object-contain object-top dark:block"
            />
          </div>
        </figure>
      </TabsPrimitive.Content>
    ))}
  </TabsPrimitive.Root>
);
