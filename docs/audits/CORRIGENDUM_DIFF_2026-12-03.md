# Corrigendum diff — 2026-12-03

## What was there

- `apps/ai/.../corrigendum/diff_engine.py` split a corrigendum with a regex on line starts ("Item No.", "Clause N"), matched blocks to clauses by reference, and classified each change from date patterns and the words "deleted"/"withdrawn". Its severity came from keyword sets (turnover, debarment, EMD, …).
- `impact_analyzer.py` judged each change favourable or adverse from keywords and wrote canned action items.
- Neither was called by any endpoint. Both broke the LLM-only rule (AGENTS.md Invariant 3) and the no-guessing rule.
- The API's `GET /bids/:id/amendments` and `GET /tenders/amendments` listed corrigendum uploads with invented fallbacks ('N/A', 'Tender Opportunity', 'Authority'). Their `affectedRequirementsCount` counted the clauses extracted _from_ the corrigendum, not the tender clauses it changes. The web defined a client for the feed but no screen used it.

## Decision

- **LLM-only diff, code validates.** The model gets the corrigendum's stored page text (`tender_document_chunks`) and the tender's extracted clauses (key, reference, page, title). It returns each change with a type, the target clause key, a verbatim quote and a summary. Code keeps a change only when its quote is on a corrigendum page, which also sets the page. An unknown key becomes `null`. Nothing is scored or classified by code.
- **No partial result.** A window with no valid model answer fails the whole comparison (503), and the previous stored result stays. A partial diff would read as "nothing else changed".
- **Stored, not recomputed.** The changes go in `corrigendum_changes`, replaced per corrigendum. `tender_documents.corrigendum_analyzed_at` distinguishes "compared, no changes" from "never compared".
- **Effects on the bid:**
  - Targeted clauses carry the existing `AMENDED` flag at read time, so they fall out of spot-check and need review.
  - Clauses a corrigendum `DELETED` are left out of the next bid decision.
  - The bid page asks for a re-evaluation when the latest decision predates a comparison that found changes.
- **Only `DELETED` changes the decision input.** A `MODIFIED` original stays in, because the revised text is not always extracted as its own clause. Dropping the original could silently remove a requirement, so the reviewer settles it in the clause workspace (the clause is `AMENDED`).
- **Removed:**
  - `diff_engine.py`, `impact_analyzer.py` and their test.
  - `TendersController` (`GET /tenders/amendments`), `tender-amendments.service.ts` and the web `getTenderAmendments`.

## Known limits

- Re-extracting the tender replaces clause rows. Targets of deleted rows become `null`, so run the comparison again after re-extraction.
- The comparison reads stored page text, so a corrigendum is comparable only after its extraction completes.
