"""The LLM gateway sends every attempt through one shared connection pool."""

import asyncio

import httpx
import pytest

from tenderpulse_ai.infrastructure.llm import openai_compatible_client as gateway
from tenderpulse_ai.infrastructure.llm.openai_compatible_client import (
    LlmEndpoint,
    OpenAICompatibleLlmClient,
)

ENDPOINT = LlmEndpoint(
    provider="pool-test",
    base_url="https://pool-test.invalid/v1",
    api_key="k",
    model="pool-test-model",
)


@pytest.fixture
def pools(monkeypatch):
    """Starts with no shared pool and records each pool the gateway opens and each request."""
    monkeypatch.setattr(gateway, "_shared_http_client", None)
    monkeypatch.setattr(gateway, "_shared_http_client_loop", None)
    requests: list[httpx.Request] = []
    opened: list[tuple[httpx.AsyncClient, dict]] = []
    real_async_client = httpx.AsyncClient

    def handler(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        return httpx.Response(200, json={"choices": [{"message": {"content": "ok"}}]})

    def open_pool(**kwargs) -> httpx.AsyncClient:
        client = real_async_client(transport=httpx.MockTransport(handler), **kwargs)
        opened.append((client, kwargs))
        return client

    monkeypatch.setattr(gateway.httpx, "AsyncClient", open_pool)
    return opened, requests


async def test_calls_from_every_instance_share_one_pool_that_stays_open(pools):
    opened, requests = pools
    fast = OpenAICompatibleLlmClient(endpoints=[ENDPOINT], timeout=7.0)
    slow = OpenAICompatibleLlmClient(endpoints=[ENDPOINT], timeout=20.0)

    for client in (fast, fast, slow):
        reply = await client.generate_chat_completion(
            [{"role": "user", "content": "hi"}], max_retries=0
        )
        assert reply == "ok"

    assert len(opened) == 1
    pool, kwargs = opened[0]
    assert kwargs["limits"] is gateway.SHARED_HTTP_LIMITS
    assert not pool.is_closed
    # The pool serves both instances, so each one's timeout travels with its own request.
    assert [r.extensions["timeout"]["read"] for r in requests] == [7.0, 7.0, 20.0]

    await gateway.aclose_shared_http_client()
    assert pool.is_closed


async def test_closing_the_pool_lets_the_next_call_open_a_new_one(pools):
    first = gateway.get_shared_http_client()
    await gateway.aclose_shared_http_client()
    second = gateway.get_shared_http_client()

    assert first.is_closed
    assert second is not first
    assert not second.is_closed
    await gateway.aclose_shared_http_client()


def test_each_event_loop_gets_its_own_pool(pools):
    async def current_pool() -> httpx.AsyncClient:
        return gateway.get_shared_http_client()

    # Connections belong to the loop that opened them, so a second loop must not reuse them.
    assert asyncio.run(current_pool()) is not asyncio.run(current_pool())
