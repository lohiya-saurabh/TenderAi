"""Compares a corrigendum with the tender's extracted clauses (LLM-only).

The model reads the corrigendum pages and the list of tender clauses and returns each change.
Code only validates: the quote must be on a corrigendum page (that page is the change's page),
the change type must be one of CHANGE_TYPES, and a target key must be in the supplied list (an
unknown key becomes None). Nothing is classified, scored or written by code.
"""

from __future__ import annotations

import asyncio
import json
from typing import Any

from tenderpulse_ai.config import settings
from tenderpulse_ai.corrigendum.models import (
    CHANGE_TYPES,
    CorrigendumChange,
    CorrigendumDiffRequest,
    CorrigendumDiffResponse,
    TenderClause,
)
from tenderpulse_ai.extraction.contracts import NormalizedPage
from tenderpulse_ai.security.sanitizer import UNTRUSTED_DATA_DIRECTIVE, SecretSanitizer

PAGES_PER_WINDOW = 4

SYSTEM_PROMPT = f"""You compare a tender corrigendum (an official amendment notice) with the
clauses of the original tender.

Return minified JSON: {{"changes":[{{"change":"MODIFIED|ADDED|DELETED|DEADLINE","target":"<clause key or null>","quote":"<exact text>","summary":"<=30 words"}}]}}

- One entry per change the corrigendum makes. Ignore headers, signatures and notice boilerplate.
- change: MODIFIED replaces or revises tender text; ADDED introduces a new requirement; DELETED
  withdraws tender text; DEADLINE changes a date or time of the tender schedule.
- target: the key of the tender clause the change acts on, copied from the clause list, or null
  when no listed clause matches. Never guess a key.
- quote: copy the corrigendum's own words for this change exactly, character for character.
- summary: what changed, stating only what the corrigendum says (old and new value when given).
- No change found: {{"changes":[]}}.

{UNTRUSTED_DATA_DIRECTIVE}"""


def _norm(text: str) -> str:
    return " ".join(text.split())


def _clause_lines(clauses: list[TenderClause]) -> str:
    return "\n".join(
        f"{c.key} | {c.clause_reference or 'no ref'} | "
        f"{f'p.{c.page}' if c.page else 'no page'} | {_norm(c.title)}"
        for c in clauses
    )


def parse_changes(
    data: dict[str, Any], pages: list[NormalizedPage], keys: set[str]
) -> tuple[list[CorrigendumChange], int]:
    """Validates the model's JSON; returns grounded changes and the count it dropped."""
    choices = data.get("choices") or [{}]
    content = str((choices[0].get("message") or {}).get("content") or "").strip()
    content = content.removeprefix("```json").removeprefix("```").removesuffix("```").strip()
    parsed = json.loads(content)  # invalid JSON raises -> next model
    if not isinstance(parsed, dict) or not isinstance(parsed.get("changes"), list):
        raise ValueError(f"Corrigendum response is not the expected object: {content[:200]!r}")

    page_text = {p.page_number: _norm(p.text) for p in pages}
    changes: list[CorrigendumChange] = []
    rejected = 0
    for entry in parsed["changes"]:
        if not isinstance(entry, dict):
            rejected += 1
            continue
        change = str(entry.get("change") or "").upper()
        quote = _norm(str(entry.get("quote") or ""))
        summary = _norm(str(entry.get("summary") or ""))
        page = next((n for n, text in page_text.items() if quote and quote in text), None)
        if change not in CHANGE_TYPES or page is None or not summary:
            rejected += 1
            continue
        target = entry.get("target")
        changes.append(
            CorrigendumChange(
                change_type=change,  # type: ignore[arg-type]
                target_key=target if isinstance(target, str) and target in keys else None,
                page=page,
                quote=quote,
                summary=summary,
            )
        )
    return changes, rejected


class CorrigendumDiffer:
    def __init__(self, llm_client: Any | None = None):
        self._llm_client = llm_client

    def _client(self) -> Any:
        if self._llm_client is None:
            from tenderpulse_ai.infrastructure.llm.openai_compatible_client import (
                OpenAICompatibleLlmClient,
            )

            self._llm_client = OpenAICompatibleLlmClient.create_from_settings(settings)
        return self._llm_client

    async def diff(self, request: CorrigendumDiffRequest) -> CorrigendumDiffResponse:
        """Raises LLMExtractionError when a window gets no valid answer: a partial diff would
        read as "nothing else changed"."""
        keys = {c.key for c in request.clauses}
        clause_block = SecretSanitizer.wrap_untrusted_context(
            "tender_clauses",
            "key | clause ref | page | title\n" + _clause_lines(request.clauses),
        )
        windows = [
            request.pages[i : i + PAGES_PER_WINDOW]
            for i in range(0, len(request.pages), PAGES_PER_WINDOW)
        ]
        gate = asyncio.Semaphore(settings.llm_max_concurrency)

        async def run(window: list[NormalizedPage]) -> tuple[list[CorrigendumChange], int]:
            pages = "\n\n".join(
                SecretSanitizer.wrap_untrusted_data(
                    document_id=request.corrigendum_document_id,
                    page_number=p.page_number,
                    content=SecretSanitizer.scrub(p.text)[0],
                )
                for p in window
            )
            async with gate:
                return await self._client().complete_structured(
                    SYSTEM_PROMPT,
                    f"{clause_block}\n\nCorrigendum pages:\n{pages}",
                    parse=lambda data: parse_changes(data, window, keys),
                )

        changes: list[CorrigendumChange] = []
        seen: set[tuple[str, str | None]] = set()
        rejected = 0
        for found, dropped in await asyncio.gather(*(run(w) for w in windows)):
            rejected += dropped
            for change in found:
                if (change.quote, change.target_key) not in seen:
                    seen.add((change.quote, change.target_key))
                    changes.append(change)
        return CorrigendumDiffResponse(
            corrigendum_document_id=request.corrigendum_document_id,
            changes=changes,
            rejected=rejected,
        )
