"""A detected table is rendered row by row only when it keeps every word printed inside it."""

from __future__ import annotations

from tenderpulse_ai.domain.pdf_layout import _keeps_all_words


class _Page:
    def __init__(self, words: list[str]) -> None:
        self._words = words

    def within_bbox(self, bbox):
        return self

    def extract_words(self):
        return [{"text": w} for w in self._words]


def test_table_with_empty_value_cells_is_not_rendered():
    page = _Page(["Operating", "income", "(Rs.", "crore)", "4,419", "5,122"])
    rows = [["", "Operating income (Rs. crore)", "", "", ""]]
    assert not _keeps_all_words(page, (0, 0, 1, 1), rows)


def test_table_that_keeps_every_word_is_rendered():
    page = _Page(["EMD", "Rs.", "7,500"])
    assert _keeps_all_words(page, (0, 0, 1, 1), [["EMD", "Rs. 7,500"]])
