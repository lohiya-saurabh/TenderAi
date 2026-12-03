"""Corrigendum diff: the model's changes are kept only when grounded on a corrigendum page."""

import json

import pytest
from httpx import ASGITransport, AsyncClient

from tenderpulse_ai.config import settings
from tenderpulse_ai.corrigendum.diff import CorrigendumDiffer
from tenderpulse_ai.corrigendum.models import CorrigendumDiffRequest
from tenderpulse_ai.infrastructure.llm import LLMExtractionError
from tenderpulse_ai.main import app

PAGES = [
    {"page_number": 1, "text": "Notice header\nThe bid due date is extended to   20 May."},
    {"page_number": 2, "text": "Clause 7 stands deleted.\nA site visit certificate is required."},
]
CLAUSES = [
    {"key": "ci_due", "clause_reference": "2.1", "page": 3, "title": "Bid due date"},
    {"key": "ci_seven", "clause_reference": "7", "page": 9, "title": "Bid security form"},
]


class ScriptedModel:
    """Stands in for OpenAICompatibleLlmClient.complete_structured with a fixed JSON answer."""

    def __init__(self, answer: dict | Exception):
        self.answer = answer
        self.prompts: list[str] = []

    async def complete_structured(self, system_prompt, user_prompt, parse, **_):
        self.prompts.append(user_prompt)
        if isinstance(self.answer, Exception):
            raise self.answer
        return parse({"choices": [{"message": {"content": json.dumps(self.answer)}}]})


def _request(pages=PAGES) -> CorrigendumDiffRequest:
    return CorrigendumDiffRequest.model_validate(
        {"corrigendum_document_id": "doc_c1", "pages": pages, "clauses": CLAUSES}
    )


def _change(change, target, quote, summary="Changed."):
    return {"change": change, "target": target, "quote": quote, "summary": summary}


async def test_grounded_changes_take_the_page_holding_the_quote():
    model = ScriptedModel(
        {
            "changes": [
                _change("DEADLINE", "ci_due", "The bid due date is extended to 20 May."),
                _change("deleted", "ci_seven", "Clause 7 stands deleted."),
                _change("ADDED", None, "A site visit certificate is required."),
            ]
        }
    )
    result = await CorrigendumDiffer(model).diff(_request())

    assert [(c.change_type, c.target_key, c.page) for c in result.changes] == [
        ("DEADLINE", "ci_due", 1),
        ("DELETED", "ci_seven", 2),
        ("ADDED", None, 2),
    ]
    assert result.rejected == 0
    assert "ci_seven | 7 | p.9 | Bid security form" in model.prompts[0]


async def test_ungrounded_quotes_unknown_types_and_invented_keys_are_not_kept():
    model = ScriptedModel(
        {
            "changes": [
                _change("MODIFIED", "ci_due", "The bid due date is extended to 30 June."),
                _change("SEVERITY_HIGH", "ci_due", "Clause 7 stands deleted."),
                _change("MODIFIED", "ci_made_up", "A site visit certificate is required."),
                _change("ADDED", None, "Clause 7 stands deleted.", summary=""),
            ]
        }
    )
    result = await CorrigendumDiffer(model).diff(_request())

    assert [(c.change_type, c.target_key) for c in result.changes] == [("MODIFIED", None)]
    assert result.rejected == 3


async def test_no_model_answer_raises_instead_of_an_empty_diff():
    model = ScriptedModel(LLMExtractionError("all providers rate-limited"))
    with pytest.raises(LLMExtractionError):
        await CorrigendumDiffer(model).diff(_request())


async def test_long_corrigenda_are_read_in_windows_and_duplicates_merge():
    pages = [{"page_number": n, "text": f"Page {n}. Clause 7 stands deleted."} for n in range(1, 7)]
    model = ScriptedModel({"changes": [_change("DELETED", "ci_seven", "Clause 7 stands deleted.")]})
    result = await CorrigendumDiffer(model).diff(_request(pages))

    assert len(model.prompts) == 2
    assert len(result.changes) == 1


async def test_endpoint_requires_the_internal_key_and_maps_llm_failure_to_503(monkeypatch):
    payload = {"corrigendumDocumentId": "doc_c1", "pages": PAGES, "clauses": CLAUSES}
    monkeypatch.setattr(
        CorrigendumDiffer, "_client", lambda self: ScriptedModel(LLMExtractionError("down"))
    )
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        denied = await client.post("/api/v1/corrigendum/diff", json=payload)
        failed = await client.post(
            "/api/v1/corrigendum/diff",
            json=payload,
            headers={"X-Internal-Service-Key": settings.internal_service_key},
        )
    assert denied.status_code == 401
    assert failed.status_code == 503
    assert failed.json()["error"] == "LLM_EXTRACTION_FAILED"
