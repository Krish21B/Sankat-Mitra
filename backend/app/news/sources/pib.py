import feedparser

from backend.app.news.config import (
    MAX_ITEMS_PER_SOURCE,
    PIB_SOURCE,
)
from backend.app.news.normalizer import make_article


async def collect_pib(client):
    response = await client.get(PIB_SOURCE.url)
    response.raise_for_status()

    feed = feedparser.parse(response.content)

    if not feed.entries:
        raise ValueError(
            "PIB RSS returned no entries. "
            "Check the RSS endpoint or its response format."
        )

    articles = []

    for entry in feed.entries[:MAX_ITEMS_PER_SOURCE]:
        title = entry.get("title", "")

        summary = (
            entry.get("summary")
            or entry.get("description")
            or ""
        )

        link = entry.get("link", "")

        published = (
            entry.get("published_parsed")
            or entry.get("updated_parsed")
            or entry.get("published")
            or entry.get("updated")
        )

        article = make_article(
            title=title,
            summary=summary,
            publisher="Press Information Bureau",
            source_url=link,
            published_at=published,
            article_type="news",
        )

        if article:
            articles.append(article)

    return articles