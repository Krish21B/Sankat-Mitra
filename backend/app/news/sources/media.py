
import asyncio
import feedparser

from backend.app.news.config import (
    MEDIA_SOURCES,
    MAX_ITEMS_PER_SOURCE,
)
from backend.app.news.normalizer import make_article


async def collect_media_source(source, client):
    if not source.url:
        raise RuntimeError(
            "Official feed URL has not been configured yet."
        )

    response = await client.get(source.url)
    response.raise_for_status()

    feed = feedparser.parse(response.content)

    if not feed.entries:
        raise RuntimeError(
            "The publisher feed returned no entries."
        )

    articles = []

    for entry in feed.entries[:MAX_ITEMS_PER_SOURCE]:
        title = entry.get("title", "")

        summary = (
            entry.get("summary", "")
            or entry.get("description", "")
        )

        link = entry.get("link", "")

        published = (
            entry.get("published")
            or entry.get("updated")
            or entry.get("created")
        )

        article = make_article(
            title=title,
            summary=summary,
            publisher=source.name,
            source_url=link,
            published_at=published,
            article_type="news",
            verified=False,
        )

        if article:
            articles.append(article)

    return articles


async def collect_all_media(client):

    async def safe_collect(source):
        try:
            articles = await collect_media_source(
                source,
                client,
            )

            return {
                "name": source.name,
                "group": "media",
                "status": "success",
                "article_count": len(articles),
                "error": None,
                "articles": articles,
            }

        except Exception as exc:
            return {
                "name": source.name,
                "group": "media",
                "status": "unavailable",
                "article_count": 0,
                "error": str(exc)[:300],
                "articles": [],
            }

    return await asyncio.gather(
        *[
            safe_collect(source)
            for source in MEDIA_SOURCES
        ]
    )
