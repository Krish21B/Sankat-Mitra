
import asyncio
import logging
import re

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from backend.app.news.classifier import (
    DISASTER_KEYWORDS,
    is_disaster_related,
)

from backend.app.news.translator import (
    SUPPORTED_LANGUAGES,
    translate_article,
)

from backend.app.news.collector import collect_all_news


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/alerts",
    tags=["Disaster Alerts"],
)


# Support every category defined by the disaster classifier.
# Keep Other as a fallback category.
VALID_CATEGORIES = set(DISASTER_KEYWORDS.keys()) | {"Other"}

VALID_NEWS_CATEGORIES = set(DISASTER_KEYWORDS.keys())

# Current media-news freshness policy.
NEWS_MAX_AGE_DAYS = 30


class NewsTranslationRequest(BaseModel):
    article_id: str = Field(min_length=1, max_length=2048)
    title: str = Field(min_length=1, max_length=5000)
    summary: str = Field(default="", max_length=20000)
    target_language: str = Field(min_length=2, max_length=10)


def is_source_available(source):
    return source.get("status") in {"success", "available"}


def _is_within_news_freshness_window(article, now=None):
    """
    Accept valid publication dates no more than 30 days old.

    Reject:
    - Missing dates
    - Invalid dates
    - Future dates
    """

    published_at = article.get("published_at")

    if not published_at:
        return False

    try:
        if isinstance(published_at, datetime):
            published = published_at
        else:
            published = datetime.fromisoformat(
                str(published_at).strip().replace("Z", "+00:00")
            )

        if published.tzinfo is None:
            published = published.replace(tzinfo=timezone.utc)

        published = published.astimezone(timezone.utc)

    except (ValueError, TypeError, OverflowError):
        return False

    current_time = now or datetime.now(timezone.utc)

    if current_time.tzinfo is None:
        current_time = current_time.replace(tzinfo=timezone.utc)

    current_time = current_time.astimezone(timezone.utc)

    age = current_time - published

    return (
        timedelta(0)
        <= age
        <= timedelta(days=NEWS_MAX_AGE_DAYS)
    )


def _has_current_disaster_evidence(article):
    """
    Reject generic preparedness, training, and administrative stories.

    Do not reject genuine reporting about an ongoing disaster,
    including rescue, evacuation, casualties, and recovery updates.
    """

    title = str(article.get("title") or "").casefold()
    summary = str(article.get("summary") or "").casefold()

    text = f"{title} {summary}"

    excluded_patterns = (
        r"\bundergo(?:es|ing)?\s+training\b",
        r"\btraining\s+(?:in|on|for)\s+"
        r"(?:prevention|preparedness|awareness)\b",
        r"\bmock\s+drills?\b",
        r"\bpreparedness\s+(?:exercise|campaign|programme|program)\b",
        r"\bawareness\s+campaign\b",
        r"\bdisaster\s+management\s+meeting\b",
        r"\breview\s+meeting\s+on\s+disaster\b",
        r"\bpost[- ]disaster\s+management\b",
    )

    return not any(
        re.search(pattern, text)
        for pattern in excluded_patterns
    )


def filter_disaster_news(articles, now=None):
    """
    Return current, dated media reports about specific disasters.

    Media reports must:
    - Be marked as news, not official alerts.
    - Be unverified media content.
    - Have a valid disaster category.
    - Be within the 30-day freshness window.
    - Contain current disaster evidence.
    - Pass the existing disaster classifier.

    This filter does not modify source articles.
    """

    return [
        article
        for article in articles
        if (
            article.get("type") == "news"
            and article.get("verified") is False
            and article.get("category") in VALID_NEWS_CATEGORIES
            and _is_within_news_freshness_window(
                article,
                now=now,
            )
            and _has_current_disaster_evidence(article)
            and is_disaster_related(
                article.get("title") or "",
                article.get("summary") or "",
            )
        )
    ]


def matches_location(article, location):
    """
    Text matching only. This is not geographic radius filtering.
    """

    if not location:
        return True

    search_text = " ".join([
        str(article.get("location") or ""),
        str(article.get("title") or ""),
        str(article.get("summary") or ""),
    ]).casefold()

    return location.casefold() in search_text


def filter_official_alerts(articles):
    """
    Return only verified official alerts about specific disasters.

    Generic government announcements are excluded.
    """

    return [
        article
        for article in articles
        if (
            article.get("type") == "alert"
            and article.get("verified") is True
            and is_disaster_related(
                article.get("title") or "",
                article.get("summary") or "",
            )
        )
    ]


def apply_alert_filters(
    articles,
    location=None,
    category=None,
):
    results = filter_official_alerts(articles)

    if location:
        results = [
            article
            for article in results
            if matches_location(article, location)
        ]

    if category:
        results = [
            article
            for article in results
            if article.get("category", "Other").casefold()
            == category.casefold()
        ]

    results.sort(
        key=lambda item: item.get("published_at") or "",
        reverse=True,
    )

    return results


async def get_collected_data(refresh=False):
    try:
        return await collect_all_news(force_refresh=refresh)

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail={
                "error": "Unable to collect official disaster alerts.",
                "message": str(exc),
            },
        ) from exc


@router.get("")
async def get_alerts(
    location: str | None = Query(
        default=None,
        min_length=2,
        max_length=100,
    ),
    category: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=200),
    refresh: bool = Query(default=False),
):
    if category and category not in VALID_CATEGORIES:
        raise HTTPException(
            status_code=400,
            detail={
                "error": "Invalid disaster category.",
                "allowed_categories": sorted(VALID_CATEGORIES),
            },
        )

    data = await get_collected_data(refresh=refresh)

    alerts = apply_alert_filters(
        data.get("articles", []),
        location=location,
        category=category,
    )

    return {
        "scope": location or "All India",
        "location_filter": location,
        "category_filter": category,
        "total": len(alerts),
        "alerts": alerts[:limit],
        "sources": data.get("sources", []),
        "cached": data.get("cached", False),
        "last_updated": data.get("last_updated"),
    }


@router.get("/news")
async def get_disaster_news(
    location: str | None = Query(
        default=None,
        min_length=2,
        max_length=100,
    ),
    category: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=200),
    refresh: bool = Query(default=False),
    language: str = Query(default="original"),
):
    """
    Return current disaster-related media reports.

    Translation is optional:
    - original: return original article content.
    - en: translate articles into English.
    - Any supported language code: translate into that language.

    Original title and summary are never overwritten.
    """

    # Validate disaster category.
    if category and category not in VALID_NEWS_CATEGORIES:
        raise HTTPException(
            status_code=400,
            detail={
                "error": "Invalid disaster news category.",
                "allowed_categories": sorted(
                    VALID_NEWS_CATEGORIES
                ),
            },
        )

    # Validate requested translation language.
    language = language.strip().lower()

    if (
        language != "original"
        and language not in SUPPORTED_LANGUAGES
    ):
        raise HTTPException(
            status_code=400,
            detail={
                "error": "Unsupported translation language.",
                "allowed_languages": {
                    "original": "Original article language",
                    **SUPPORTED_LANGUAGES,
                },
            },
        )

    # Collect original news.
    data = await get_collected_data(refresh=refresh)

    # Apply disaster, freshness, and relevance filters.
    news = filter_disaster_news(
        data.get("articles", [])
    )

    # Apply location filter.
    if location:
        news = [
            article
            for article in news
            if matches_location(article, location)
        ]

    # Apply disaster category filter.
    if category:
        news = [
            article
            for article in news
            if article.get("category") == category
        ]

    # Sort newest first.
    news.sort(
        key=lambda item: item.get("published_at") or "",
        reverse=True,
    )

    # Apply requested result limit.
    selected_news = news[:limit]

    # Preserve original behaviour when translation is disabled.
    if language == "original":
        return {
            "scope": location or "All India",
            "location_filter": location,
            "category_filter": category,
            "language": "original",
            "total": len(news),
            "news": selected_news,
            "last_updated": data.get("last_updated"),
            "cached": data.get("cached", False),
        }

    # Limit simultaneous translation requests.
    semaphore = asyncio.Semaphore(4)

    async def translate_one(article):
        original_title = article.get("title") or ""
        original_summary = article.get("summary") or ""

        original_language = (
            article.get("language") or "und"
        )

        # Work on a copy. Never modify collector data.
        result = dict(article)

        result.update({
            "original_title": original_title,
            "original_summary": original_summary,
            "original_language": original_language,
            "target_language": language,
            "translated_title": original_title,
            "translated_summary": original_summary,
            "translation_status": "failed",
        })

        try:
            async with semaphore:
                translated = await translate_article(
                    article_id=str(
                        article.get("id")
                        or article.get("source_url")
                        or original_title
                    ),
                    title=original_title,
                    summary=original_summary,
                    target_language=language,
                )

            if (
                isinstance(translated, dict)
                and translated.get("title")
                and translated.get("summary")
            ):
                result["translated_title"] = (
                    translated["title"]
                )

                result["translated_summary"] = (
                    translated["summary"]
                )

                result["translation_status"] = "success"

        except Exception:
            # One failed translation must not break the news API.
            logger.exception(
                "News translation failed for article %s",
                article.get("id", "unknown"),
            )

        return result

    # Translate selected articles concurrently.
    translated_news = await asyncio.gather(
        *[
            translate_one(article)
            for article in selected_news
        ]
    )

    successful_translations = sum(
        1
        for article in translated_news
        if article["translation_status"] == "success"
    )

    return {
        "scope": location or "All India",
        "location_filter": location,
        "category_filter": category,
        "language": language,
        "language_name": SUPPORTED_LANGUAGES[language],
        "total": len(news),
        "news": translated_news,
        "translation": {
            "requested": True,
            "successful": successful_translations,
            "failed": len(translated_news)
            - successful_translations,
        },
        "last_updated": data.get("last_updated"),
        "cached": data.get("cached", False),
    }


@router.post("/news/translate")
async def translate_single_news_article(
    request: NewsTranslationRequest,
):
    """
    Translate one news article on demand.

    Original article content is never modified.
    """

    language = request.target_language.strip().lower()

    if language not in SUPPORTED_LANGUAGES:
        raise HTTPException(
            status_code=400,
            detail={
                "error": "Unsupported translation language.",
                "allowed_languages": SUPPORTED_LANGUAGES,
            },
        )

    try:
        translated = await translate_article(
            article_id=request.article_id,
            title=request.title,
            summary=request.summary,
            target_language=language,
        )

        if (
            not isinstance(translated, dict)
            or not translated.get("title")
            or "summary" not in translated
            or not isinstance(translated["summary"], str)
        ):
            raise HTTPException(
                status_code=502,
                detail="Translation provider returned an invalid response.",
            )

        return {
            "article_id": request.article_id,
            "original_title": request.title,
            "original_summary": request.summary,
            "target_language": language,
            "language_name": SUPPORTED_LANGUAGES[language],
            "translated_title": translated["title"],
            "translated_summary": translated["summary"],
            "translation_status": "success",
        }

    except HTTPException:
        raise

    except Exception as exc:
        logger.exception(
            "Individual news translation failed for article %s",
            request.article_id,
        )

        raise HTTPException(
            status_code=502,
            detail="Unable to translate this article.",
        ) from exc


@router.get("/summary")
async def get_alert_summary(
    location: str | None = Query(
        default=None,
        min_length=2,
        max_length=100,
    ),
    refresh: bool = Query(default=False),
):
    data = await get_collected_data(refresh=refresh)

    alerts = apply_alert_filters(
        data.get("articles", []),
        location=location,
    )

    category_counts = {
        category: 0
        for category in sorted(VALID_CATEGORIES)
    }

    for alert in alerts:
        category = alert.get("category", "Other")

        if category not in category_counts:
            category = "Other"

        category_counts[category] += 1

    sources = data.get("sources", [])

    available_sources = sum(
        1
        for source in sources
        if is_source_available(source)
    )

    unavailable_sources = len(sources) - available_sources

    return {
        "scope": location or "All India",
        "total_alerts": len(alerts),
        "category_counts": category_counts,
        "available_sources": available_sources,
        "unavailable_sources": unavailable_sources,
        "cached": data.get("cached", False),
        "last_updated": data.get("last_updated"),
    }


@router.get("/health")
async def get_alert_health():
    data = await get_collected_data(refresh=False)
    sources = data.get("sources", [])

    available = sum(
        1
        for source in sources
        if is_source_available(source)
    )

    unavailable = len(sources) - available

    return {
        "status": "healthy" if available > 0 else "degraded",
        "available_sources": available,
        "unavailable_sources": unavailable,
        "sources": sources,
        "last_updated": data.get("last_updated"),
    }
