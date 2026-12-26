"""LLM extraction of company evidence documents (CA turnover certificates, balance sheets,
work orders / completion certificates, ISO certificates, statutory registrations).

Every attribute comes from the model together with the verbatim quote it was read from;
an attribute whose quote (or value) is not found on the stated page is dropped. Amounts are
parsed from the quoted text, never estimated. There is no regex/rule fallback: when no model
answers, the response is status=FAILED with the reason.
"""

from __future__ import annotations

import asyncio
import json
import logging
import re
from typing import Any

from pydantic import BaseModel, Field

from tenderpulse_ai.decision.schemas import EvidenceChunkWire
from tenderpulse_ai.domain.pdf_resolver import resolve_pdf_to_pages
from tenderpulse_ai.extraction.metrics import extract_monetary_amounts
from tenderpulse_ai.infrastructure.embeddings import get_embedder
from tenderpulse_ai.pipeline import NormalizedPage
from tenderpulse_ai.security.context import SecurityContext
from tenderpulse_ai.security.sanitizer import UNTRUSTED_DATA_DIRECTIVE, SecretSanitizer
from tenderpulse_ai.tools.retrieval import EMBEDDING_MODEL_METADATA_KEY

logger = logging.getLogger("tenderpulse_ai.evidence_extractor")

EVIDENCE_CATEGORIES = (
    "FINANCIAL_TURNOVER",
    "PROJECT_EXPERIENCE",
    "CERTIFICATION",
    "REGISTRATION",
    "GENERAL",
)
TEXT_ATTRIBUTES = (
    "issuer",
    "reference_number",
    "valid_from",
    "valid_to",
    "udin",
    "ca_firm",
    "ca_membership_no",
    "client_name",
    "project_name",
    "work_order_no",
    "scope",
    "start_date",
    "completion_date",
    "standard",
    "certificate_number",
    "registered_name",
    "gstin",
    "pan",
    "cin",
    "udyam_registration",
)
# Amount attributes: the model copies the amount as written; crores are parsed from it.
AMOUNT_ATTRIBUTES = ("net_worth", "contract_value", "completed_value")
# Pages per model call: annual reports run to hundreds of pages, more than one call holds.
EVIDENCE_WINDOW_PAGES = 8
SCALE = re.compile(r"\b(crores?|cr|lakhs?|lacs?|million|mn|billion|bn)\b")
CURRENCY = re.compile(r"(rs\.?|inr|₹|rupees)")
NUMBER = re.compile(r"\d[\d,]*(?:\.\d+)?")
# Facts that describe one record (a project, a certificate, a CA certificate) are taken together
# from one window: mixing a project from one page with a client from another invents a record.
RECORD_GROUPS = (
    (
        "client_name",
        "project_name",
        "work_order_no",
        "scope",
        "start_date",
        "completion_date",
        "contract_value",
        "completed_value",
    ),
    ("standard", "certificate_number", "issuer", "valid_from", "valid_to", "reference_number"),
    ("udin", "ca_firm", "ca_membership_no"),
)
PART_YEAR = re.compile(r"\b(\d{1,2}\s*m|h[12]|q[1-4]|nine months|half[- ]year|quarter)\b", re.I)
MONTHS_ENDING_FY = ("march", "mar ", "31.03", "31-03", "31/03")

SYSTEM_PROMPT = (
    "You extract facts from an Indian company's evidence document (CA turnover certificate, audited "
    "balance sheet, work order / completion certificate, ISO or other accreditation, GST/PAN/CIN/Udyam "
    "registration).\n"
    "Rules:\n"
    "- Report only facts printed in the document. Never infer, estimate, convert or complete a value.\n"
    "- Copy every value exactly as written, and give the complete sentence or table row it appears in "
    "as 'verbatim_quote', copied character for character from the page it is on.\n"
    "- Omit any attribute the document does not state.\n"
    "- Turnover is the revenue or income from operations of a financial year, as printed in audited "
    "statements, a CA certificate or a credit rating report (rows such as 'Revenue from operations', "
    "'Operating income', 'Total income from operations'). Report each full financial year under "
    "turnover_by_fy; skip part-year periods (nine months, half year, quarter).\n"
    "- In a table, 'amount' is the figure in the cell and 'verbatim_quote' is that table row; when the "
    "figure carries no unit, copy the unit from the row label or column/table header into 'unit' "
    "(e.g. 'Rs. crore', 'in lakhs').\n"
    "- Set 'basis' to STANDALONE or CONSOLIDATED whenever the figure's row, table, statement or page "
    "title says which (e.g. 'Statement of Consolidated Financial Results').\n"
    "- You may see only some pages of a longer document: report what these pages state.\n"
    "Example: the table row 'Revenue from operations (Rs. in lakhs) 12,345 10,987' under the header "
    "'FY 2024-25 FY 2023-24' gives two turnover_by_fy entries, {financial_year: 'FY 2024-25', amount: "
    "'12,345', unit: 'Rs. in lakhs'} and {financial_year: 'FY 2023-24', amount: '10,987', unit: "
    "'Rs. in lakhs'}, each with that row as verbatim_quote.\n"
    "- " + UNTRUSTED_DATA_DIRECTIVE + "\n"
    "Respond with one JSON object:\n"
    "{\n"
    '  "evidence_category": "FINANCIAL_TURNOVER" | "PROJECT_EXPERIENCE" | "CERTIFICATION" | '
    '"REGISTRATION" | "GENERAL",\n'
    '  "attributes": [{"name": <one of: ' + ", ".join(TEXT_ATTRIBUTES + AMOUNT_ATTRIBUTES) + ">, "
    '"value": "as written", "unit": "only for amounts without one", "basis": "STANDALONE | '
    'CONSOLIDATED, for amounts, only when stated", "page_number": int, '
    '"verbatim_quote": "..."}],\n'
    '  "turnover_by_fy": [{"financial_year": "as written, e.g. 2023-24", "amount": "as written, e.g. '
    'Rs. 320.50 Crore", "unit": "only when the amount has none", "basis": "STANDALONE | '
    'CONSOLIDATED, only when stated", "page_number": int, "verbatim_quote": "..."}]\n'
    "}"
)


class CompanyEvidenceExtractionRequest(BaseModel):
    security_context: SecurityContext
    organization_id: str
    company_id: str
    evidence_document_id: str
    file_name: str
    evidence_type: str = "OTHER"
    download_url: str | None = None
    pages: list[NormalizedPage] = Field(default_factory=list)


class CompanyEvidenceExtractionResponse(BaseModel):
    evidence_document_id: str
    organization_id: str
    company_id: str
    status: str
    extracted_attributes: dict[str, Any] = Field(default_factory=dict)
    chunks: list[EvidenceChunkWire] = Field(default_factory=list)
    error: str | None = None


def _norm(text: Any) -> str:
    return " ".join(str(text or "").lower().split())


def _grounded(entry: dict[str, Any], page_text: dict[int, str], value: Any) -> int | None:
    """Page number holding the entry's quote and value, or None (dropped as ungrounded)."""
    quote, val = _norm(entry.get("verbatim_quote")), _norm(value)
    if not quote or not val or val not in quote:
        return None
    stated = entry.get("page_number")
    pages = ([stated] if stated in page_text else []) + [p for p in page_text if p != stated]
    return next((p for p in pages if quote in page_text[p]), None)


def _crores(amount_text: str) -> float | None:
    amounts = extract_monetary_amounts(amount_text)
    return round(amounts[0]["value_in_inr"] / 1e7, 2) if amounts else None


def _amount_crores(entry: dict[str, Any], amount: Any, page: str) -> float | None:
    """Crores for an amount as 'Rs. <figure> <scale>'. The scale comes from the amount itself
    or from the unit the model copied from a header printed on the same page. A bare figure
    with neither a scale nor a currency is dropped: reading it as rupees would be a guess."""
    text = _norm(amount)
    number = NUMBER.search(text)
    if not number:
        return None
    unit = _norm(entry.get("unit"))
    if unit and unit not in page:
        unit = ""
    scale = next((m.group(1) for m in map(SCALE.search, (text, unit)) if m), None)
    if scale is None and not CURRENCY.search(f"{text} {unit}"):
        return None
    return _crores(f"Rs. {number.group(0)} {scale or ''}".strip())


def financial_year(label: str) -> str:
    """Indian financial year 'YYYY-YY' for a label as written ('FY 2024-25', 'FY2025',
    'March 31, 2025'); a label it cannot read is kept as written."""
    text = label.lower()
    if m := re.search(r"(20\d{2})\s*[-–/]\s*(\d{2}|20\d{2})\b", text):
        start, end = int(m.group(1)), int(m.group(2)) % 100
        if end == (start + 1) % 100:
            return f"{start}-{end:02d}"
    if m := re.search(r"\bfy\s*'?(20\d{2}|\d{2})\b", text):
        ending = int(m.group(1)) % 100 + 2000
        return f"{ending - 1}-{ending % 100:02d}"
    if any(w in text for w in MONTHS_ENDING_FY) and (m := re.search(r"\b(20\d{2})\b", text)):
        ending = int(m.group(1))
        return f"{ending - 1}-{ending % 100:02d}"
    return label


def _with_turnover_totals(attrs: dict[str, Any]) -> dict[str, Any]:
    turnover = attrs.get("turnover_by_fy")
    if turnover:
        attrs["latest_turnover_inr_cr"] = turnover[sorted(turnover)[-1]]
        attrs["average_turnover_inr_cr"] = round(sum(turnover.values()) / len(turnover), 2)
    return attrs


def parse_evidence_response(data: dict[str, Any], pages: list[NormalizedPage]) -> dict[str, Any]:
    """Validates the model's JSON and keeps only page-grounded attributes."""
    choices = data.get("choices") or [{}]
    content = str((choices[0].get("message") or {}).get("content") or "").strip()
    content = content.removeprefix("```json").removeprefix("```").removesuffix("```").strip()
    parsed = json.loads(content)  # invalid JSON raises -> next model
    if not isinstance(parsed, dict) or not isinstance(parsed.get("attributes", []), list):
        raise ValueError(f"Evidence response is not the expected object: {content[:200]!r}")

    page_text = {p.page_number: _norm(p.text) for p in pages}
    category = str(parsed.get("evidence_category") or "GENERAL").upper()
    attrs: dict[str, Any] = {
        "evidence_category": category if category in EVIDENCE_CATEGORIES else "GENERAL"
    }
    sources: dict[str, int] = {}

    for entry in parsed.get("attributes") or []:
        if not isinstance(entry, dict):
            continue
        name, value = str(entry.get("name") or ""), entry.get("value")
        page = _grounded(entry, page_text, value)
        if page is None:
            continue
        if name in TEXT_ATTRIBUTES:
            attrs[name] = str(value).strip()
        elif (
            name in AMOUNT_ATTRIBUTES
            and str(entry.get("basis") or "").upper() != "CONSOLIDATED"
            and (crores := _amount_crores(entry, value, page_text[page])) is not None
        ):
            attrs[f"{name}_inr_cr"] = crores
        else:
            continue
        sources[name] = page

    turnover: dict[str, float] = {}
    for entry in parsed.get("turnover_by_fy") or []:
        if not isinstance(entry, dict):
            continue
        amount = entry.get("amount")
        year = str(entry.get("financial_year") or "").strip()
        # Eligibility is judged on the bidding entity's own (standalone) turnover.
        if str(entry.get("basis") or "").upper() == "CONSOLIDATED" or PART_YEAR.search(year):
            continue
        page = _grounded(entry, page_text, amount) if year else None
        if page is not None:
            crores = _amount_crores(entry, amount, page_text[page])
            if crores is not None:
                turnover.setdefault(financial_year(year), crores)
    if turnover:
        attrs["turnover_by_fy"] = turnover
        _with_turnover_totals(attrs)

    if "udin" in attrs:
        attrs.setdefault("reference_number", attrs["udin"])
    if "ca_firm" in attrs:
        attrs.setdefault("issuer", attrs["ca_firm"])
    attrs["_sources"] = sources
    return attrs


_gates: dict[int, asyncio.Semaphore] = {}


def _window_gate(limit: int) -> asyncio.Semaphore:
    """One semaphore per event loop bounds the windows in flight (LLM_MAX_CONCURRENCY)."""
    key = id(asyncio.get_running_loop())
    return _gates.setdefault(key, asyncio.Semaphore(limit))


def merge_window_attributes(window_attrs: list[dict[str, Any]]) -> dict[str, Any]:
    """Merges per-window answers in page order: the first grounded value of each fact wins,
    and each record group comes whole from the first window that states any of it."""
    merged: dict[str, Any] = {"evidence_category": "GENERAL"}
    sources: dict[str, int] = {}
    turnover: dict[str, float] = {}
    grouped = {name for group in RECORD_GROUPS for name in group}

    def key_of(name: str) -> str:
        return f"{name}_inr_cr" if name in AMOUNT_ATTRIBUTES else name

    def take(attrs: dict[str, Any], name: str) -> None:
        merged[key_of(name)] = attrs[key_of(name)]
        if name in attrs.get("_sources", {}):
            sources[name] = attrs["_sources"][name]

    for attrs in window_attrs:
        if merged["evidence_category"] == "GENERAL":
            merged["evidence_category"] = attrs.get("evidence_category", "GENERAL")
        for year, crores in attrs.get("turnover_by_fy", {}).items():
            turnover.setdefault(year, crores)
        for name in TEXT_ATTRIBUTES + AMOUNT_ATTRIBUTES:
            if name not in grouped and key_of(name) in attrs and key_of(name) not in merged:
                take(attrs, name)
    for group in RECORD_GROUPS:
        record = next((a for a in window_attrs if any(key_of(n) in a for n in group)), {})
        for name in group:
            if key_of(name) in record:
                take(record, name)
    if turnover:
        merged["turnover_by_fy"] = turnover
        _with_turnover_totals(merged)
    merged["_sources"] = sources
    return merged


class CompanyEvidenceExtractor:
    """LLM-only extraction & chunking of company evidence documents."""

    def __init__(self, llm_client: Any | None = None):
        self._llm_client = llm_client

    def _client(self) -> Any:
        if self._llm_client is None:
            from tenderpulse_ai.config import settings
            from tenderpulse_ai.infrastructure.llm.openai_compatible_client import (
                OpenAICompatibleLlmClient,
            )

            self._llm_client = OpenAICompatibleLlmClient.create_from_settings(settings)
        return self._llm_client

    async def extract(
        self, request: CompanyEvidenceExtractionRequest
    ) -> CompanyEvidenceExtractionResponse:
        # Raw PDF bytes decoded as text ("%PDF-1.7 ...") are not page text.
        pages = [p for p in request.pages if not p.text.lstrip().startswith("%PDF")]
        if not pages and request.download_url:
            try:
                pages = await resolve_pdf_to_pages(
                    download_url=request.download_url,
                    document_id=request.evidence_document_id,
                    file_name=request.file_name,
                )
            except Exception as exc:
                logger.warning(
                    "Could not stream PDF from download URL for evidence doc %s: %s",
                    request.evidence_document_id,
                    exc,
                )
        if not pages:
            return self._failed(
                request, "Document contains no extractable text or downloadable pages."
            )

        windows = [
            pages[i : i + EVIDENCE_WINDOW_PAGES]
            for i in range(0, len(pages), EVIDENCE_WINDOW_PAGES)
        ]
        results = await asyncio.gather(
            *(self._extract_window(request, w) for w in windows), return_exceptions=True
        )
        failed = [
            (w, r) for w, r in zip(windows, results, strict=True) if isinstance(r, BaseException)
        ]
        for w, exc in failed:
            logger.error(
                "LLM evidence extraction failed for doc %s pages %d-%d: %s",
                request.evidence_document_id,
                w[0].page_number,
                w[-1].page_number,
                exc,
                extra={
                    "event": "evidence.extraction.failed",
                    "error_code": "ERR_LLM_EXTRACTION_FAILED",
                },
            )
        if len(failed) == len(windows):
            return self._failed(request, f"LLM extraction failed: {failed[0][1]}")
        attrs = merge_window_attributes([r for r in results if not isinstance(r, BaseException)])
        if failed:
            attrs["failed_pages"] = [p.page_number for w, _ in failed for p in w]

        sources: dict[str, int] = attrs.pop("_sources", {})
        category = attrs["evidence_category"]
        chunks = [
            EvidenceChunkWire(
                chunk_id=f"chk_{request.evidence_document_id}_{idx}",
                document_id=request.evidence_document_id,
                file_name=request.file_name,
                page_number=page.page_number,
                chunk_type=category,
                content=page.text.strip(),
                clause_reference=f"{request.file_name} (Page {page.page_number})",
                metadata={
                    "file_name": request.file_name,
                    **{
                        k: attrs[k]
                        for k, p in sources.items()
                        if p == page.page_number and k in attrs
                    },
                    **(
                        {
                            "turnover_by_fy": attrs["turnover_by_fy"],
                            "average_turnover_cr": attrs["average_turnover_inr_cr"],
                        }
                        if "turnover_by_fy" in attrs
                        else {}
                    ),
                },
            )
            for idx, page in enumerate(pages)
            if page.text.strip()
        ]
        return CompanyEvidenceExtractionResponse(
            evidence_document_id=request.evidence_document_id,
            organization_id=request.organization_id,
            company_id=request.company_id,
            status="COMPLETED",
            extracted_attributes=attrs,
            chunks=await asyncio.to_thread(self._embed_chunks, chunks),
        )

    async def _extract_window(
        self, request: CompanyEvidenceExtractionRequest, pages: list[NormalizedPage]
    ) -> dict[str, Any]:
        from tenderpulse_ai.config import settings

        user_prompt = "\n\n".join(
            SecretSanitizer.wrap_untrusted_data(
                document_id=request.evidence_document_id,
                page_number=p.page_number,
                content=SecretSanitizer.scrub(p.text)[0],
            )
            for p in pages
        )
        # The uploader chooses the file name and declared type, so they are untrusted too.
        upload_info = SecretSanitizer.wrap_untrusted_context(
            "upload_metadata",
            f"Evidence type declared by the uploader: {request.evidence_type or 'OTHER'}\n"
            f"File name: {request.file_name}",
        )
        prompt = f"{upload_info}\n\n{user_prompt}"
        async with _window_gate(max(1, settings.llm_max_concurrency)):
            attrs = await self._client().complete_structured(
                SYSTEM_PROMPT, prompt, parse=lambda data: parse_evidence_response(data, pages)
            )
            # A turnover page with no turnover figure contradicts itself: ask once more.
            if attrs["evidence_category"] == "FINANCIAL_TURNOVER" and "turnover_by_fy" not in attrs:
                attrs = await self._client().complete_structured(
                    SYSTEM_PROMPT,
                    prompt + "\n\nThese pages were classed as turnover evidence but no "
                    "turnover_by_fy entry was given. Report every full-year turnover figure they "
                    "print, or classify them differently.",
                    parse=lambda data: parse_evidence_response(data, pages),
                )
            return attrs

    @staticmethod
    def _embed_chunks(chunks: list[EvidenceChunkWire]) -> list[EvidenceChunkWire]:
        """
        Attaches a dense vector (and the model that produced it) to each chunk so the
        API can store it. Chunks are returned unchanged when embeddings are disabled
        or fail; they are embedded later at retrieval time instead.
        """
        embedder = get_embedder()
        pending = [c for c in chunks if c.embedding is None and c.content.strip()]
        if embedder is None or not pending:
            return chunks
        try:
            vectors = embedder.embed_documents([c.content for c in pending])
        except Exception as err:
            logger.warning("Evidence chunk embedding failed (%s); storing without vectors.", err)
            return chunks
        for chunk, vector in zip(pending, vectors):
            chunk.embedding = vector
            chunk.metadata = {
                **(chunk.metadata or {}),
                EMBEDDING_MODEL_METADATA_KEY: embedder.model_name,
            }
        return chunks

    @staticmethod
    def _failed(
        request: CompanyEvidenceExtractionRequest, reason: str
    ) -> CompanyEvidenceExtractionResponse:
        return CompanyEvidenceExtractionResponse(
            evidence_document_id=request.evidence_document_id,
            organization_id=request.organization_id,
            company_id=request.company_id,
            status="FAILED",
            error=reason,
        )
