"""Async-mode extractions are held until they finish, and their failures are logged."""

import asyncio
import logging

import httpx

from tenderpulse_ai import main
from tenderpulse_ai.config import settings


def _payload(job_id: str) -> dict:
    return {
        "job_id": job_id,
        "organization_id": "org_bg",
        "company_id": "comp_bg",
        "bid_id": "bid_bg",
        "document_id": f"doc_{job_id}",
        "workflow_run_id": "run_bg",
        "correlation_id": "corr_bg",
        "async_mode": True,
        "pages": [{"page_number": 1, "text": "The bidder must submit an EMD of INR 10,00,000."}],
    }


async def _post(job_id: str) -> httpx.Response:
    # ASGITransport runs the app on this test's event loop, where the background task runs too.
    transport = httpx.ASGITransport(app=main.app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        return await client.post(
            "/api/v1/worker/process-message",
            json=_payload(job_id),
            headers={"X-Internal-Service-Key": settings.internal_service_key},
        )


def _held(job_id: str) -> list[asyncio.Task]:
    return [t for t in main._background_extractions if t.get_name() == f"extraction:{job_id}"]


async def test_async_extraction_is_held_until_it_finishes(monkeypatch):
    release = asyncio.Event()

    async def slow_extraction(**_):
        await release.wait()

    monkeypatch.setattr(main, "_execute_and_publish_extraction", slow_extraction)

    response = await _post("job-held")
    assert response.json()["status"] == "ACCEPTED"
    (task,) = _held("job-held")

    release.set()
    await task
    await asyncio.sleep(0)
    assert task not in main._background_extractions


async def test_failed_async_extraction_is_logged_and_released(monkeypatch, caplog):
    async def failing_extraction(**_):
        raise RuntimeError("pipeline exploded")

    monkeypatch.setattr(main, "_execute_and_publish_extraction", failing_extraction)

    with caplog.at_level(logging.ERROR, logger="tenderpulse_ai.main"):
        response = await _post("job-fails")
        for _ in range(20):
            if not _held("job-fails"):
                break
            await asyncio.sleep(0)

    assert response.json()["status"] == "ACCEPTED"
    assert not _held("job-fails")
    (record,) = [r for r in caplog.records if "extraction:job-fails" in r.getMessage()]
    assert record.getMessage() == "Background extraction extraction:job-fails failed"
    assert isinstance(record.exc_info[1], RuntimeError)
