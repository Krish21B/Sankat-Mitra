
import asyncio
import time
from datetime import datetime, timezone

import httpx

from backend.app.news.config import (
    CACHE_SECONDS,
    REQUEST_TIMEOUT,
    USER_AGENT,
)

from backend.app.news.deduplicator import deduplicate_articles

from backend.app.news.sources.sachet import collect_sachet
from backend.app.news.sources.ndrf import collect_ndrf
from backend.app.news.sources.pib import collect_pib
from backend.app.news.sources.media import collect_all_media


_cache = {
    "created_at": 0.0,
    "articles": [],
    "sources": [],
}

# One collection task per active event loop.
_inflight_task: asyncio.Task | None = None


def get_cached_media_article(article_id: str) -> dict | None:
    """Return an eligible media article from fresh cache without refreshing."""

    if not isinstance(article_id, str) or not article_id.strip():
        return None

    created_at = _cache.get("created_at", 0.0)

    if not created_at:
        return None

    age = time.time() - created_at

    if age < 0 or age >= CACHE_SECONDS:
        return None

    for article in _cache.get("articles", []):
        if article.get("id") != article_id:
            continue

        if (
            article.get("type") != "news"
            or article.get("verified") is not False
        ):
            return None

        return dict(article)

    return None


async def run_source(name, collector, client):
    try:
        articles = await collector(client)

        return {
            "name": name,
            "group": "official",
            "status": "success",
            "article_count": len(articles),
            "error": None,
            "articles": articles,
        }

    except Exception as exc:
        return {
            "name": name,
            "group": "official",
            "status": "unavailable",
            "article_count": 0,
            "error": str(exc)[:300],
            "articles": [],
        }


def _cached_result():
    created_at = _cache["created_at"]

    return {
        "articles": _cache["articles"],
        "sources": _cache["sources"],
        "cached": True,
        "last_updated": datetime.fromtimestamp(
            created_at,
            tz=timezone.utc,
        ).isoformat(),
    }


async def _collect_fresh_news():
    timeout = httpx.Timeout(REQUEST_TIMEOUT)

    headers = {
        "User-Agent": USER_AGENT,
        "Accept": (
            "application/rss+xml, application/xml, "
            "text/xml, text/html, */*"
        ),
    }

    async with httpx.AsyncClient(
        timeout=timeout,
        headers=headers,
        follow_redirects=True,
    ) as client:

        official_results = await asyncio.gather(
            run_source(
                "NDMA SACHET",
                collect_sachet,
                client,
            ),
            run_source(
                "NDRF",
                collect_ndrf,
                client,
            ),
            run_source(
                "Press Information Bureau",
                collect_pib,
                client,
            ),
        )

        media_results = await collect_all_media(client)

    results = [
        *official_results,
        *media_results,
    ]

    articles = []
    source_status = []

    for result in results:
        articles.extend(result["articles"])

        source_status.append({
            "name": result["name"],
            "group": result["group"],
            "status": result["status"],
            "article_count": result["article_count"],
            "error": result["error"],
        })

    articles = deduplicate_articles(articles)

    articles.sort(
        key=lambda item: item.get("published_at") or "",
        reverse=True,
    )

    created_at = time.time()

    _cache["created_at"] = created_at
    _cache["articles"] = articles
    _cache["sources"] = source_status

    return {
        "articles": articles,
        "sources": source_status,
        "cached": False,
        "last_updated": datetime.fromtimestamp(
            created_at,
            tz=timezone.utc,
        ).isoformat(),
    }


def _clear_inflight_task(task):
    global _inflight_task

    if _inflight_task is task:
        _inflight_task = None

    # Retrieve any exception even if all waiting requests were cancelled.
    if not task.cancelled():
        task.exception()


async def collect_all_news(force_refresh: bool = False):
    """
    Return cached news or share one active collection operation.

    Concurrent requests in the same event loop await the same task.
    A cancelled request cannot cancel the shared collection.
    """

    global _inflight_task

    now = time.time()
    created_at = _cache["created_at"]
    age = now - created_at

    if (
        not force_refresh
        and created_at > 0
        and 0 <= age < CACHE_SECONDS
    ):
        return _cached_result()

    loop = asyncio.get_running_loop()

    task = _inflight_task

    if (
        task is not None
        and not task.done()
        and task.get_loop() is loop
    ):
        return await asyncio.shield(task)

    # No await occurs between checking and assigning this task.
    # Therefore, concurrent coroutines in this event loop cannot
    # independently create duplicate collection tasks here.
    task = asyncio.create_task(_collect_fresh_news())

    _inflight_task = task
    task.add_done_callback(_clear_inflight_task)

    return await asyncio.shield(task)
