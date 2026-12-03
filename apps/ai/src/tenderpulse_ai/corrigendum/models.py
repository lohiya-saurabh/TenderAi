"""Wire contract of POST /api/v1/corrigendum/diff."""

from typing import Literal

from pydantic import AliasChoices, BaseModel, Field

from tenderpulse_ai.extraction.contracts import NormalizedPage

ChangeType = Literal["MODIFIED", "ADDED", "DELETED", "DEADLINE"]
CHANGE_TYPES: tuple[str, ...] = ("MODIFIED", "ADDED", "DELETED", "DEADLINE")


class TenderClause(BaseModel):
    """A clause already extracted from the original tender, as the model sees it."""

    key: str = Field(..., min_length=1)
    clause_reference: str | None = Field(
        default=None, validation_alias=AliasChoices("clause_reference", "clauseReference")
    )
    page: int | None = None
    title: str


class CorrigendumDiffRequest(BaseModel):
    corrigendum_document_id: str = Field(
        ...,
        min_length=1,
        validation_alias=AliasChoices("corrigendum_document_id", "corrigendumDocumentId"),
    )
    pages: list[NormalizedPage] = Field(..., min_length=1)
    clauses: list[TenderClause] = Field(default_factory=list)


class CorrigendumChange(BaseModel):
    change_type: ChangeType
    # Key of the tender clause this change acts on; None when the corrigendum adds new text
    # or names no clause the tender list holds.
    target_key: str | None
    page: int
    quote: str
    summary: str


class CorrigendumDiffResponse(BaseModel):
    corrigendum_document_id: str
    changes: list[CorrigendumChange]
    # Model items dropped by validation (quote not on a corrigendum page, unknown change type).
    rejected: int
