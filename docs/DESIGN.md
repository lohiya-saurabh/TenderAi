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
| Grid hairlines as decoration       | Each section on its own marked-up tender sheet: margin rule, line numbers, pencil notes      |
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
- Radius: none. Every corner is sharp, like a printed page: `tailwind.config.js` sets every `rounded-*` step to 0 and `--radius` is 0, so buttons, inputs, chips, cards, menus, progress bars and switches are square. `rounded-full` is kept only for true circles (status dots, avatars, spinners, icon discs, the play button).
- Elevation by border first; shadows only on floating layers (menus, dialogs) and the hero frame.

## Motion

Rules (after Emil Kowalski's guidance on interface animation):

- Animate `transform` and `opacity` only (the signature stroke and the tour's description height are the two exceptions). Ease-out `cubic-bezier(0.23, 1, 0.32, 1)` (`--ease-out`) for entering, ease-in-out for moving.
- **Workspace:** 150–300 ms, and no animation on actions people repeat (reviewing clauses, keyboard steps, filters). Hover feedback is colour only.
- **Landing page:** entrances may run 500–1000 ms because each plays once. Classes in `index.css`, driven by `useReveal` (`data-shown` once per section):

| Effect                                                                                 | Class                             |
| -------------------------------------------------------------------------------------- | --------------------------------- |
| Headlines rise word by word out of a clipped line (`Words`)                            | `tp-words` / `tp-words-now`       |
| Content fades up with an 80 ms stagger (`--i`)                                         | `tp-reveal`                       |
| Marker sweeps behind a headline word                                                   | `tp-marker` / `tp-mark-reveal`    |
| Hero page tilts up, a reading line sweeps it, clauses mark in step, pins land          | `tp-page-in`, `tp-scan`, `tp-pin` |
| Hero tilts a few degrees toward the pointer (fine pointers only)                       | `tp-tilt`                         |
| Rules and margins draw themselves                                                      | `tp-draw-x` / `tp-draw-y`         |
| Outcome arrows slide in after their row                                                | `tp-nudge`                        |
| Product frames straighten up while scrolled into view (scroll-driven, where supported) | `tp-frame`                        |
| Tour: indicator slides to the active tab; new screen settles in                        | `FeatureShowcase`, `tp-swap`      |
| Desktop tour pins while scrolling; a rail fills, scenes crossfade per feature          | `ScrollShowcase`                  |
| Workspace scenes play their workflow step by step, hold, then loop                     | `landing/scenes`                  |
| Closing card: checks land, the signature draws itself                                  | `tp-sign`                         |
| Buttons scale to 0.97 on press; arrows lean forward on hover                           | `PRESS`, `ARROW` in `LandingPage` |

- Everything is static under `prefers-reduced-motion: reduce` (final state, no transitions).

## Workspace

- **Shell:** the header is a `dark` scope, 56 px; the current page is marked by a primary bar under its label.
- **Header controls:** on the right, in this order: company switcher (initials square, name, a Radix menu titled "Bidding as" with one choice per company and "Add a company", which opens a dialog), a divider, then 32 px icon buttons for theme and notifications, then the account menu (avatar; name from `lg` up). All are `h-8`.
- **Menus** (`ui/dropdown-menu`): `bg-popover`, square corners, hairline border, `shadow-lg`, a 150 ms fade and slide (none under reduced motion); items are `min-h-8` `text-sm` with a muted 16 px leading icon and a `muted` focus fill. Dropdowns that choose a value (`ui/select`, on Radix Select) use the same panel, with a check on the current choice; never a native `<select>`, whose list the system draws.
- **Logo** (`layout/Logo.tsx`, `public/favicon.svg`): the highlighted line. Three square-cut bars, like lines of a tender, the middle one swept by the marker and the last one shorter. Ink bars use `foreground` (they invert in dark scopes); the marker uses `brand-marker`, a fixed yellow that stays bright in both themes (the logo mark only). The wordmark is "TenderPulse" in Inter semibold with tight tracking (`-0.035em`), not the display serif; the footer's oversized wordmark uses the same face.
- **Surfaces:** cards are `bg-card`, a hairline `border`, square corners; no shadow. Shadows are for floating layers only.
- **Controls:** buttons and inputs have no shadow and a 2 px focus ring; outline buttons sit on `card`. Tabs are an underline (`ui/tabs`).
- **Tables:** muted header band, `text-xs` heads, row hover `muted/40`, inside `overflow-x-auto`.
- **Figures:** KPI numbers in ink with `tabular-nums`; status colour only on the caption that names it.
- **Lists of actions or dates:** rows with a 2 px left rule for urgency (`destructive`, `warning`, else `border`), not cards inside cards.
- **Auth pages** (`AuthLayout`): the form on paper beside a dark panel with the example tender page.

## Landing page

`pages/LandingPage.tsx`, built from `components/landing/` and `components/layout/Public*.tsx`. Sections follow the hero in order, each headed by a section mark in the left gutter and a serif headline. From `lg` up every section is one screen high (`min-h-[100svh]`, content centred) and its content fits 1280×800 and larger; windows under 860 px tall get tighter padding (the `lg-short` screen in `tailwind.config.js`). The page root clips with `overflow-x-clip`, not `hidden`, so sticky elements keep working.

**Marked-up pages** (`components/landing/PageSheet.tsx`): each landing section sits on its own sheet of a tender, as if a reviewer had marked it up. The sheet is a `card` page reaching 7rem into the gutters, tilted a fraction of a degree (alternating), with a second sheet peeking out behind it, a folded top-right corner (`.tp-sheet-fold` in `index.css`) and "Page n of 8" in its footer. Its left margin has the section's § number on a `marker` chip and, on Problem, Demo, How it works and Trust, mono line numbers that restart on each page beside a faint `destructive/10` margin rule (`lines`; both off for the hero, Pricing, FAQ and sign-off). Its right margin has a pencil note in the display serif italic with a wavy `primary` underline, a bracket beside the content, the page it points to and, on some sheets, a circled clause number. Notes are decorative marginalia (`Section sheet={{ … }}` in `LandingPage.tsx`), never product claims. Sheets sit behind content (`-z-10`, nearest `isolate` ancestor), so the dark Trust band draws its sheet in its own tokens. The pinned product tour has no sheet. Decorative (`aria-hidden`) and static; shown from `xl`, the right-margin note from the `wide` breakpoint (1400px, `tailwind.config.js`). Below `xl` the page is plain.

| Section           | Anchor      | Content                                                                                                                                                                                                                                                                                                       |
| ----------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hero              |             | Headline with the marker sweep, example tender page with citation pins (`HeroTenderPage`)                                                                                                                                                                                                                     |
| § 01 The problem  |             | Problem → outcome rows, each with a pin                                                                                                                                                                                                                                                                       |
| § 02 Product      | `#product`  | Seven features, each an animated workspace scene labelled "Example data": `ScrollShowcase` on desktop (pinned, one stretch of scroll per feature, click to jump), `FeatureShowcase` tabs below `lg`                                                                                                           |
| § 03 Demo         | `#demo`     | `ProductVideo`: 16:9 frame; Play grows the video out of the frame into a full-screen player (native modal `<dialog>`, dark scope), and Esc, the close button or the backdrop shrinks it back. 550 ms open / 420 ms close (Web Animations, transform only); none under reduced motion. Never autoplays on load |
| § 04 How it works | `#workflow` | Four numbered steps                                                                                                                                                                                                                                                                                           |
| § 05 Trust        | `#trust`    | The one dark band (a `dark` scope), with the safeguards                                                                                                                                                                                                                                                       |
| § 06 Pricing      | `#pricing`  | `PlanCards compact` (no capability list; the full one is on `/pricing`)                                                                                                                                                                                                                                       |
| § 07 Questions    | `#faq`      | Sticky heading beside numbered questions (`<details>`)                                                                                                                                                                                                                                                        |
| Closing           |             | `SignOffCard`: the call to action set as the bid file's final sign-off page                                                                                                                                                                                                                                   |
| Footer            |             | Link columns, back to top, oversized wordmark cut by the page edge                                                                                                                                                                                                                                            |

**Plans** (`billing/PlanCards`, on the landing page and `/pricing`) are one ruled sheet with a column per plan: hairlines are a 1 px gap over the `border` colour, so every cell stays opaque (the Growth tint sits under its content). Name and chip, a serif price, then the limits as dotted-leader rows; `compact` drops the capability list. The monthly/annual switch is a two-button group with `aria-pressed`. `/pricing` uses the same section mark and serif headline as the landing page and a comparison table with the Growth column tinted.

**Workspace scenes** (`components/landing/scenes/`) are small coded copies of workspace screens that each play one workflow, in Northstar's manner but in our tokens:

- **Frame:** `Scene` draws the dark app header, a breadcrumb and a numbered step bar that fills as the scene advances. It renders the scene's `render(step)` on a fixed 800×500 stage scaled to the frame, so it looks the same at every width.
- **Timing:** each `SceneDef` has its own steps and durations. The last duration is the hold before the scene loops.
- **When it plays:** a scene runs only while it is the active feature, on screen and in a visible tab. It restarts when it becomes active again. Under reduced motion it shows its final step.
- **Motion:** transform and opacity transitions (`show`, `lag` in `kit.tsx`), plus the marker sweep under quotes (the signature stroke, an inline background).
- **Content:** example values come from the golden extraction fixture (`NIT_NH48_Package3.pdf`, the EMD conflict). Scenes show only shipped features.
- **Adding one:** add a `SceneDef` file, register it in `scenes/index.ts` under the feature id, and the tests check it has a duration per step and an "Example:" label.

The video poster (`apps/web/public/landing/review-<light|dark>.webp`) is the one remaining screenshot, captured by `scripts/capture-landing-screens.mjs`.

**Pitch video** (`apps/web/public/landing/pitch.mp4` + `pitch.vtt`, ~38 s, 1080p, AI narration) is composed in [Remotion](https://www.remotion.dev) in the `apps/video` workspace (`src/Pitch.tsx`): a hook on ink (pages fan out, three lines land, a "Bid rejected" stamp), the intro with the marker headline, the seven tour scenes played at 1.6× with their titles, the spoken lines and a camera move onto each scene's key detail, then the end card. Text lands on the narration with a little overshoot and a soft pop, over a music bed; segments are joined by short fades and slides with a whoosh. It reuses the web tokens, Tailwind config and components (`@/` points at `apps/web/src`). `npm run media -w @tenderpulse/video` (needs ffmpeg, uv and the web dev server; `BASE_URL`) makes the inputs from `apps/video/script.json`: the narration, one sentence at a time (Kokoro, an open-source Apache-2.0 voice model run locally by `scripts/kokoro_tts.py`; voice `af_heart` at 1.05×; silence trimmed, joined with ⅓ s breaths, so every line's timing is known), `src/timeline.json`, the captions, the two synthesised sound effects, and each scene recorded from the dev-only page `apps/web/film.html` on a virtual clock (Playwright clock for timers, CSS animations stepped one frame at a time). Background music is "Running Out of Time" by Ahjay Stelino from Mixkit (Mixkit Stock Music Free License: web, social and online ads allowed, no attribution; not for TV, radio, discs or games), dipped under the voice; `script.json` names the file and its source, and `--props='{"music":"<file>"}'` renders another take. One-time downloads: the Kokoro model files (`kokoro-v1.0.onnx`, `voices-v1.0.bin` from the kokoro-onnx v1.0 GitHub release) into `~/.cache/tenderpulse-video/kokoro` (or `KOKORO_DIR`), and the track into `apps/video/public/music/`. Generated and downloaded media lives in `apps/video/public/` (gitignored). Then `npm run studio -w @tenderpulse/video` previews and `npm run render -w @tenderpulse/video` writes the MP4. Remotion is free for individuals and companies of up to three people; larger companies need a company licence. The video starts only on click, with controls and captions.
