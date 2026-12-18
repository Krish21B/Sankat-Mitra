
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class NewsArticle(BaseModel):
    id: str
    title: str
    summary: str
    publisher: str
    source_url: str
    published_at: datetime | None = None
    category: str
    location: str | None = None
    language: str = "und"
    type: str
    verified: bool = False

    model_config = ConfigDict(extra="ignore")


class NewsSourceStatus(BaseModel):
    name: str
    group: str = "official"
    status: str
    article_count: int
    error: str | None = None


class NewsResponse(BaseModel):
    articles: list[NewsArticle]
    sources: list[NewsSourceStatus]
    cached: bool = False
    last_updated: str | None = None


class NewsHealthResponse(BaseModel):
    status: str
    total_articles: int
    available_sources: int
    unavailable_sources: int
    last_updated: str | None = None
    sources: list[NewsSourceStatus]
