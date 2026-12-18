
from fastapi import APIRouter, HTTPException, Query

from backend.app.news.classifier import is_disaster_related
from backend.app.news.collector import collect_all_news
from backend.app.schemas.news import NewsResponse


router = APIRouter(
    prefix="/api/news",
    tags=["Disaster News"],
)


def filter_disaster_articles(articles: list[dict]) -> list[dict]:
    """
    Return only articles that contain a recognized,
    specific disaster keyword.

    Generic disaster-management, rescue, relief, emergency,
    and preparedness news is not sufficient.
    """

    filtered_articles = []

    for article in articles:
        title = article.get("title") or ""
        summary = article.get("summary") or ""

        if not is_disaster_related(title, summary):
            continue

        filtered_articles.append(article)

    return filtered_articles


@router.get("", response_model=NewsResponse)
async def get_news(
    category: str | None = Query(
        default=None,
        description="Filter by disaster category",
    ),
    type: str | None = Query(
        default=None,
        pattern="^(news|alert)$",
        description="Filter news or alerts",
    ),
    group: str | None = Query(
        default=None,
        pattern="^(official|media)$",
        description="Filter official sources or media publishers",
    ),
    publisher: str | None = Query(
        default=None,
        description="Filter by publisher name",
    ),
    search: str | None = Query(
        default=None,
        description="Search title, summary, publisher or location",
    ),
    limit: int = Query(
        default=50,
        ge=1,
        le=200,
    ),
    refresh: bool = Query(
        default=False,
        description="Force fresh collection",
    ),
):
    try:
        result = await collect_all_news(
            force_refresh=refresh
        )

        # STRICT DISASTER-ONLY FILTER
        articles = filter_disaster_articles(
            result.get("articles", [])
        )

        # Category filter
        if category and category.lower() != "all":
            articles = [
                article
                for article in articles
                if (
                    article.get("category") or ""
                ).lower() == category.lower()
            ]

        # Article type filter
        if type:
            articles = [
                article
                for article in articles
                if article.get("type") == type
            ]

        # Official / media filter
        if group:
            if group == "official":
                articles = [
                    article
                    for article in articles
                    if article.get("verified") is True
                ]
            else:
                articles = [
                    article
                    for article in articles
                    if article.get("verified") is False
                ]

        # Publisher filter
        if publisher:
            term = publisher.strip().casefold()

            articles = [
                article
                for article in articles
                if (
                    article.get("publisher") or ""
                ).casefold() == term
            ]

        # Search filter
        if search:
            term = search.strip().casefold()

            articles = [
                article
                for article in articles
                if term in " ".join([
                    str(article.get("title") or ""),
                    str(article.get("summary") or ""),
                    str(article.get("publisher") or ""),
                    str(article.get("location") or ""),
                ]).casefold()
            ]

        # Preserve collector metadata
        response = dict(result)
        response["articles"] = articles[:limit]

        return response

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"News collection failed: {str(exc)}",
        ) from exc


@router.get("/health")
async def news_health():
    try:
        result = await collect_all_news()

        sources = result.get("sources", [])

        available = sum(
            source.get("status") == "success"
            for source in sources
        )

        unavailable = len(sources) - available

        # Count only strict disaster-related articles
        articles = filter_disaster_articles(
            result.get("articles", [])
        )

        return {
            "status": (
                "healthy"
                if available == len(sources)
                else "partial"
                if available > 0
                else "unavailable"
            ),
            "total_articles": len(articles),
            "available_sources": available,
            "unavailable_sources": unavailable,
            "last_updated": result.get("last_updated"),
            "sources": sources,
        }

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"News health check failed: {str(exc)}",
        ) from exc


@router.post("/refresh")
async def refresh_news():
    try:
        result = await collect_all_news(
            force_refresh=True
        )

        # Count only strict disaster-related articles
        articles = filter_disaster_articles(
            result.get("articles", [])
        )

        return {
            "message": "News collection completed",
            "total_articles": len(articles),
            "sources": result.get("sources", []),
            "last_updated": result.get("last_updated"),
        }

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"News refresh failed: {str(exc)}",
        ) from exc
