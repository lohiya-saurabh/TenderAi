# Design direction: Ledger & Marker

TenderPulse reads tenders the way a careful bid manager does: pen in hand, marking each clause and noting its page. The visual language follows that idea. Tenders are set as an editorial document on warm paper, and the product is the marker that highlights what matters and pins every claim to its page.

Tokens live in `apps/web/src/index.css` (light `:root`, dark `.dark`) and `apps/web/tailwind.config.js`. Components use tokens only (AGENTS.md Invariant 4).

## Inspiration and how we differ

Reference studied: the Northstar template (warm off-white page, single ink accent, large light headline, numbered section labels, hairline frames, real product UI as imagery, one dark band, quiet motion). We keep its restraint and its "show the product, not illustrations" stance. Everything else is ours:

| Northstar                          | TenderPulse                                                                                  |
| ---------------------------------- | -------------------------------------------------------------------------------------------- |
| Geometric sans display (Onest)     | Editorial serif display (Source Serif 4, display optical size), Inter for UI                 |
| Indigo accent                      | Registry green (deep ink green), plus a marker-yellow highlight                              |
| Uppercase "02 / SOLUTIONS" labels  | Sentence-case section marks with the section sign: "§ 02 Review"                             |
| Centered hero over a product frame | Left-set headline; the hero product frame is a tender page being read, clause by clause      |
| Grid hairlines as decoration       | A single ruled margin line, like legal paper, that sections hang from                        |
| Generic AI-agent dashboards        | The citation pin: a highlighted verbatim quote with its mono page reference, used everywhere |

## Signature element: the citation pin

A verbatim quote set in the serif, with a marker highlight behind it, followed by a mono pin (`p.14 · 2.11.1`). It appears in the landing hero, the feature sections and the app's quote blocks (clause panel, corrigendum card). It is the product's promise made visible: every claim points to its page.

## Colour

HSL triplets; both themes come from the same names.

| Token                                 | Light              | Dark                    | Use                                  |
| ------------------------------------- | ------------------ | ----------------------- | ------------------------------------ |
| `background`                          | warm paper         | ink-black, green-tinted | Page                                 |
| `card`                                | lighter paper      | raised ink              | Surfaces                             |
| `foreground`                          | ink                | paper                   | Text                                 |
| `muted-foreground`                    | graphite           | soft paper              | Secondary text                       |
| `primary`                             | registry green     | lifted green            | Actions, links, focus                |
| `marker`                              | highlighter yellow | dimmed amber            | Quote highlight only, never a status |
| `success` / `warning` / `destructive` | unchanged meaning  | unchanged meaning       | Status (always with text)            |

Status colours keep their meaning; the marker is decoration for quotes and never carries status.

## Type

- **Display:** Source Serif 4 at display optical size, weight 400, tracking −0.02em, for landing headlines and the page title on marketing pages. `font-display`.
- **UI and body:** Inter. The app's role scale is unchanged (page title `text-2xl`, card title `text-base`, body `text-sm`, labels `text-xs`, chips `text-2xs`/`text-xs`).
- **Identifiers:** JetBrains Mono, only for tender IDs, GSTIN, clause and page refs.
- **Rhythm:** body copy 60–75 characters per line; `tabular-nums` on figures; headings `text-balance`, paragraphs `text-pretty`.

## Space, radius, elevation

- 4px base spacing; sections on the landing page are 96–128px apart on desktop.
- Radius `--radius` 10px for cards, 6px for controls, full for chips.
- Elevation by border first; shadows only on floating layers (menus, dialogs) and the hero frame.

## Motion

Rules (after Emil Kowalski's guidance on interface animation):

- Animate `transform` and `opacity` only; 150–300 ms; ease-out `cubic-bezier(0.23, 1, 0.32, 1)` (`--ease-out`) for entering, ease-in-out for moving.
- Landing page only: section content reveals once on scroll with a short stagger, and the hero highlights its clauses in sequence.
- No animation on actions people repeat (reviewing clauses, keyboard steps, filters). Hover feedback is colour only.
- Everything is static under `prefers-reduced-motion: reduce`.

## Landing page

`pages/LandingPage.tsx`, built from `components/landing/` and `components/layout/Public*.tsx`. Sections follow the hero in order, each headed by a section mark in the left gutter and a serif headline:

| Section           | Anchor      | Content                                                                                   |
| ----------------- | ----------- | ----------------------------------------------------------------------------------------- |
| Hero              |             | Headline with the marker sweep, example tender page with citation pins (`HeroTenderPage`) |
| § 01 The problem  |             | Problem → outcome rows, each with a pin                                                   |
| § 02 Product      | `#product`  | `FeatureShowcase`: seven tabs, each a real app screenshot labelled "Example data"         |
| § 03 Demo         | `#demo`     | `ProductVideo`: 16:9 frame; "Video coming soon" until `VIDEO.src` is set                  |
| § 04 How it works | `#workflow` | Four numbered steps                                                                       |
| § 05 Trust        | `#trust`    | The one dark band (a `dark` scope), with the safeguards                                   |
| § 06 Pricing      | `#pricing`  | `PlanCards`                                                                               |
| § 07 Questions    |             | FAQ as `<details>`                                                                        |

**Screenshots** live in `apps/web/public/landing/<feature>-<light|dark>.webp` (1440 px wide) and swap with the theme. They are captured from a demo workspace with the golden extraction fixture by `scripts/capture-landing-screens.mjs`; the corrigendum and copilot answers are example responses rendered by the real components. Recapture after a visible change to those screens.

**Video:** set `VIDEO.src` (self-hosted MP4/WebM) and `VIDEO.captions` (WebVTT) in `LandingPage.tsx`. The poster becomes a play button; the video starts only on click, with controls and captions.

**Reveal:** `useReveal` (IntersectionObserver) sets `data-shown` once per section; children with `.tp-reveal` and a `--i` index fade up in a 60 ms stagger (300 ms, ease-out). Landing page only, and static under reduced motion.
