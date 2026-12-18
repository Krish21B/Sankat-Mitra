
from datetime import datetime
from zoneinfo import ZoneInfo
import hashlib
from backend.app.news.classifier import is_disaster_related
from backend.app.news.config import MAX_ITEMS_PER_SOURCE


SACHET_API_URL = (
    "https://sachet.ndma.gov.in/"
    "cap_public_website/FetchAllAlertDetails"
)

SACHET_WEBSITE_URL = "https://sachet.ndma.gov.in/"
INDIA_TZ = ZoneInfo("Asia/Kolkata")
UTC = ZoneInfo("UTC")


CATEGORY_MAP = {
    "dense fog": "Fog",
    "very dense fog": "Fog",
    "avalanche": "Avalanche",
    "pre fire": "Wildfire",
    "forest fire": "Wildfire",
    "wildfire": "Wildfire",
}


def parse_sachet_datetime(value):
    if not value:
        return None

    raw = str(value).strip().replace(" IST ", " ")

    try:
        date = datetime.strptime(
            raw,
            "%a %b %d %H:%M:%S %Y",
        )
        date = date.replace(tzinfo=INDIA_TZ)
        return date.astimezone(UTC).isoformat()

    except (ValueError, TypeError):
        return None


def parse_centroid(value):
    if not value:
        return None

    try:
        longitude, latitude = [
            float(part.strip())
            for part in str(value).split(",", 1)
        ]

        if not (-180 <= longitude <= 180):
            return None

        if not (-90 <= latitude <= 90):
            return None

        return {
            "longitude": longitude,
            "latitude": latitude,
        }

    except (ValueError, TypeError):
        return None


def parse_boolean(value):
    if isinstance(value, bool):
        return value

    if value is None:
        return None

    return str(value).strip().lower() in {
        "true", "1", "yes"
    }


def get_alert_status(start_time, end_time):
    if not start_time or not end_time:
        return "unknown"

    try:
        start = datetime.fromisoformat(start_time)
        end = datetime.fromisoformat(end_time)
        now = datetime.now(UTC)

        if now < start:
            return "upcoming"

        if now > end:
            return "expired"

        return "active"

    except (ValueError, TypeError):
        return "unknown"


def normalize_sachet_alert(record):
    identifier = record.get("identifier")

    if identifier is None:
        return None

    disaster_type = str(
        record.get("disaster_type") or "Other"
    ).strip()

    area = str(
        record.get("area_description") or ""
    ).strip()

    warning = str(
        record.get("warning_message") or ""
    ).strip()

    publisher = str(
        record.get("alert_source") or "NDMA SACHET"
    ).strip()

    start_time = parse_sachet_datetime(
        record.get("effective_start_time")
    )

    end_time = parse_sachet_datetime(
        record.get("effective_end_time")
    )

    category = CATEGORY_MAP.get(
        disaster_type.casefold(),
        "Other",
    )

    identifier = str(identifier)

    article_id = hashlib.sha256(
        f"SACHET|{identifier}".encode("utf-8")
    ).hexdigest()[:20]

    title = disaster_type

    if area:
        title = f"{disaster_type} warning — {area}"

    # STRICT DISASTER RELEVANCE GATE
    if not is_disaster_related(
        title,
        f"{area} {warning}",
    ):
        return None

    return {
        "id": article_id,
        "title": title,
        "summary": warning or title,
        "publisher": publisher,
        "source_url": SACHET_WEBSITE_URL,
        "published_at": start_time,
        "category": category,
        "location": area,
        "type": "alert",
        "verified": True,

        "source_record_id": identifier,
        "source_api_url": SACHET_API_URL,
        "disaster_type": disaster_type,
        "severity": record.get("severity"),
        "severity_level": record.get("severity_level"),
        "effective_start_time": start_time,
        "effective_end_time": end_time,
        "alert_status": get_alert_status(
            start_time,
            end_time,
        ),
        "actual_lang": record.get("actual_lang"),
        "warning_message": warning,
        "disseminated": parse_boolean(
            record.get("disseminated")
        ),
        "severity_color": record.get("severity_color"),
        "centroid": parse_centroid(
            record.get("centroid")
        ),
        "area_covered": record.get("area_covered"),
        "sender_org_id": record.get("sender_org_id"),
        "alert_id_sdma_autoinc": record.get(
            "alert_id_sdma_autoinc"
        ),
    }


async def collect_sachet(client):
    response = await client.post(
        SACHET_API_URL,
        headers={
            "Accept": "application/json",
            "Content-Type": "application/json",
            "Referer": SACHET_WEBSITE_URL,
            "Origin": "https://sachet.ndma.gov.in",
        },
    )

    response.raise_for_status()
    records = response.json()

    if not isinstance(records, list):
        raise ValueError(
            "SACHET API returned an unexpected response format."
        )

    articles = []

    for record in records[:MAX_ITEMS_PER_SOURCE]:
        if not isinstance(record, dict):
            continue

        article = normalize_sachet_alert(record)

        if article:
            articles.append(article)

    return articles
