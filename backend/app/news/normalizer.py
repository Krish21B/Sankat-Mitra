
import hashlib
import html
import re
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from urllib.parse import urlparse

from backend.app.news.classifier import (
    classify_disaster,
    detect_language,
    extract_location,
    is_disaster_related,
)
from .location_extractor import extract_district_location


def clean_html(value: str | None) -> str:
    if not value:
        return ""

    from bs4 import BeautifulSoup

    # Decode HTML entities before parsing.
    # Example: &lt;p&gt; becomes <p>.
    decoded_value = html.unescape(value)

    soup = BeautifulSoup(decoded_value, "html.parser")

    cleaned_text = soup.get_text(" ", strip=True)

    return re.sub(
        r"\s+",
        " ",
        cleaned_text,
    ).strip()


def normalize_url(url: str | None) -> str:
    if not url:
        return ""

    return url.strip()


def parse_published_date(value) -> str | None:
    if not value:
        return None

    if isinstance(value, datetime):
        date = value

    else:
        raw_value = str(value).strip()

        try:
            date = datetime.fromisoformat(
                raw_value.replace("Z", "+00:00")
            )
        except (ValueError, TypeError):
            try:
                date = parsedate_to_datetime(raw_value)
            except (ValueError, TypeError, OverflowError):
                return None

    if date.tzinfo is None:
        date = date.replace(tzinfo=timezone.utc)

    return date.astimezone(timezone.utc).isoformat()


def make_article(
    title: str,
    summary: str,
    publisher: str,
    source_url: str,
    published_at=None,
    article_type: str = "news",
    verified: bool = False,
):
    # Clean title and summary before processing.
    title = clean_html(title)
    summary = clean_html(summary)
    source_url = normalize_url(source_url)

    if not title or not source_url:
        return None

    # Validate source URL.
    parsed = urlparse(source_url)

    if (
        parsed.scheme not in ("http", "https")
        or not parsed.netloc
    ):
        return None

    # Keep classification evidence consistent with the
    # summary that will actually be stored.
    summary = summary[:600].strip()

    # Reject articles that do not contain disaster evidence
    # in their title or stored summary.
    if not is_disaster_related(title, summary):
        return None

    # All downstream extraction uses the same cleaned text.
    category = classify_disaster(title, summary)

    location = (
        extract_district_location(title, summary)
        or extract_location(title, summary)
    )

    language = detect_language(
        f"{title} {summary}"
    )

    # Generate a stable article identity.
    identity = f"{publisher}|{source_url}|{title}"

    article_id = hashlib.sha256(
        identity.encode("utf-8")
    ).hexdigest()[:20]

    return {
        "id": article_id,
        "title": title,
        "summary": summary or title,
        "publisher": publisher,
        "source_url": source_url,
        "published_at": parse_published_date(published_at),
        "category": category,
        "location": location,
        "language": language,
        "type": article_type,
        "verified": verified,
    }
