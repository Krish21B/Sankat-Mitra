
from dataclasses import dataclass


@dataclass(frozen=True)
class NewsSource:
    name: str
    url: str
    source_type: str
    source_group: str = "official"


# =========================================================
# OFFICIAL GOVERNMENT SOURCES
# =========================================================

SACHET_SOURCE = NewsSource(
    name="NDMA SACHET",
    url="https://sachet.ndma.gov.in/CapFeed",
    source_type="alert",
)

NDRF_LATEST_SOURCE = NewsSource(
    name="NDRF",
    url="https://ndrf.mha.gov.in/en/news/latest-updates.html",
    source_type="news",
)

NDRF_PRESS_SOURCE = NewsSource(
    name="NDRF",
    url="https://ndrf.mha.gov.in/en/press-release.html",
    source_type="news",
)

NDRF_CLIPPINGS_SOURCE = NewsSource(
    name="NDRF News Clippings",
    url="https://ndrf.mha.gov.in/en/news-clippings.html",
    source_type="news",
)

PIB_SOURCE = NewsSource(
    name="Press Information Bureau",
    url="https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=1",
    source_type="news",
)


# =========================================================
# MEDIA PUBLISHERS
# =========================================================

MEDIA_SOURCES = [
    NewsSource(
        name="DD News",
        url="",
        source_type="news",
        source_group="media",
    ),
    NewsSource(
        name="India Today",
        url="https://www.indiatoday.in/rss/home",
        source_type="news",
        source_group="media",
    ),
    NewsSource(
        name="NDTV",
        url="https://feeds.feedburner.com/ndtvnews-top-stories",
        source_type="news",
        source_group="media",
    ),
    NewsSource(
        name="CNN-News18",
        url="https://www.news18.com/commonfeeds/v1/eng/rss/india.xml",
        source_type="news",
        source_group="media",
    ),
    NewsSource(
        name="ABP Ananda",
        url="https://bengali.abplive.com/district/feed",
        source_type="news",
        source_group="media",
    ),
    NewsSource(
        name="The Hindu",
        url="https://www.thehindu.com/news/national/feeder/default.rss",
        source_type="news",
        source_group="media",
    ),
    NewsSource(
        name="ANI",
        url="",
        source_type="news",
        source_group="media",
    ),
     NewsSource(
        name="Indian Express Kerala",
        url="https://indianexpress.com/section/india/kerala/feed/",
        source_type="news",
        source_group="media",
    ),

    NewsSource(
        name="Indian Express Kolkata",
        url="https://indianexpress.com/section/cities/kolkata/feed/",
        source_type="news",
        source_group="media",
    ),

    NewsSource(
        name="Indian Express Assam",
        url="https://indianexpress.com/section/north-east-india/assam/feed/",
        source_type="news",
        source_group="media",
    ),

    NewsSource(
        name="Navjivan India",
        url="https://www.navjivanindia.com/stories.rss?section=india",
        source_type="news",
        source_group="media",
    ),

    NewsSource(
        name="Dainik Bhaskar",
        url="https://www.bhaskar.com/rss-v1--category-1061.xml",
        source_type="news",
        source_group="media",
    ),
]


# =========================================================
# COLLECTION SETTINGS
# =========================================================

REQUEST_TIMEOUT = 25.0
CACHE_SECONDS = 600
MAX_ITEMS_PER_SOURCE = 100

USER_AGENT = (
    "Sankat-Mitra/1.0 "
    "(disaster information aggregator)"
)
