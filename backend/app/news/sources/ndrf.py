
from urllib.parse import urljoin, urlparse

from bs4 import BeautifulSoup

from backend.app.news.config import (
    MAX_ITEMS_PER_SOURCE,
    NDRF_CLIPPINGS_SOURCE,
    NDRF_LATEST_SOURCE,
    NDRF_PRESS_SOURCE,
)
from backend.app.news.normalizer import make_article


NDRF_PAGES = [
    NDRF_LATEST_SOURCE,
    NDRF_PRESS_SOURCE,
    NDRF_CLIPPINGS_SOURCE,
]

def is_valid_ndrf_link(url: str) -> bool:
    parsed = urlparse(url)

    return (
        parsed.scheme == "https"
        and parsed.netloc.lower() == "ndrf.mha.gov.in"
    )

async def collect_ndrf(client):
    articles = []
    page_errors = []

    for source in NDRF_PAGES:
        try:
            response = await client.get(source.url)
            response.raise_for_status()

            soup = BeautifulSoup(
                response.text,
                "html.parser",
            )

            page_items = []

            for anchor in soup.select("a[href]"):
                title = anchor.get_text(" ", strip=True)

                if not title or len(title) < 12:
                    continue

                link = urljoin(
                    source.url,
                    anchor.get("href", ""),
                )

                if not is_valid_ndrf_link(link):
                    continue

                # Ignore navigation and unrelated links.
                if link.rstrip("/") == source.url.rstrip("/"):
                    continue

                container = (
                    anchor.find_parent("article")
                    or anchor.find_parent("li")
                    or anchor.parent
                )

                summary = ""
                published = None

                if container:
                    summary = container.get_text(
                        " ",
                        strip=True,
                    )

                    time_element = container.find("time")

                    if time_element:
                        published = (
                            time_element.get("datetime")
                            or time_element.get_text(" ", strip=True)
                        )

                article = make_article(
                    title=title,
                    summary=summary,
                    publisher="NDRF",
                    source_url=link,
                    published_at=published,
                    article_type="news",
                )

                if article:
                    page_items.append(article)

            articles.extend(
                page_items[:MAX_ITEMS_PER_SOURCE]
            )

        except Exception as exc:
            page_errors.append(
                f"{source.url}: {str(exc)[:200]}"
            )

    if page_errors and not articles:
        if len(page_errors) == len(NDRF_PAGES):
            raise RuntimeError(
                "All NDRF pages failed: "
                + " | ".join(page_errors)
            )

    return articles
