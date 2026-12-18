
import hashlib
from urllib.parse import urlsplit, urlunsplit
import unicodedata

def normalize_title(title: str) -> str:
    title = unicodedata.normalize(
        "NFC",
        (title or "").casefold(),
    )

    title = "".join(
        char if (
            char.isalnum()
            or char.isspace()
            or unicodedata.category(char).startswith("M")
        ) else " "
        for char in title
    )

    return " ".join(title.split())

def normalize_link(url: str) -> str:
    if not url:
        return ""

    parts = urlsplit(url.strip())

    return urlunsplit((
        parts.scheme.lower(),
        parts.netloc.lower(),
        parts.path.rstrip("/"),
        "",
        "",
    ))


def deduplicate_articles(articles: list[dict]) -> list[dict]:
    seen = set()
    result = []

    for article in articles:
        source_record_id = article.get("source_record_id")

        # SACHET alerts have unique official record IDs.
        if source_record_id is not None:
            key = (
                "official-alert",
                str(article.get("publisher") or "").strip().casefold(),
                str(source_record_id).strip(),
            )
        else:
            # Ordinary news uses normalized URL or title.
            url_key = normalize_link(
                article.get("source_url", "")
            )
            title_key = normalize_title(
                article.get("title", "")
            )

            if url_key:
                key = ("news-url", url_key)
            else:
                key = (
                    "news-title",
                    hashlib.sha256(
                        title_key.encode("utf-8")
                    ).hexdigest(),
                )

        if key in seen:
            continue

        seen.add(key)
        result.append(article)

    return result
