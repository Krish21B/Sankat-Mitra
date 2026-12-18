from pathlib import Path
import sys

from ipaddress import ip_address
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from slowapi.errors import RateLimitExceeded
from slowapi import _rate_limit_exceeded_handler

# Ensure the project root is available before backend imports.
PROJECT_ROOT = Path(__file__).resolve().parents[2]

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend.app.routers.auth import router as auth_router
from backend.app.routers.admin import router as admin_router
from backend.app.api.chat import router as chat_router
from backend.app.api.flood import router as flood_router
from backend.app.api.routing import router as routing_router
from backend.app.api.satellite import router as satellite_api_router
from backend.app.api.weather import router as weather_router
from backend.app.api.air_quality import router as air_quality_router
from backend.app.api.voice import router as voice_router
from backend.app.config import CORS_ORIGINS, DEBUG
from backend.app.routers.news import router as news_router
from backend.app.routers.alert import router as alert_router
from backend.app.routers.satellite import router as satellite_page_router
from backend.app.core.rate_limit import limiter


app = FastAPI(
    title="Sankat-Mitra API",
    description=(
        "Disaster prediction and risk management "
        "backend for Sankat-Mitra."
    ),
    version="1.0.0",
    docs_url="/docs" if DEBUG else None,
    redoc_url="/redoc" if DEBUG else None,
    openapi_url="/openapi.json" if DEBUG else None,
)

app.state.limiter = limiter
app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=[
        "Accept",
        "Authorization",
        "Content-Type",
    ],
)


@app.get("/")
def root():
    return {
        "name": "Sankat-Mitra API",
        "status": "online",
        "version": "1.0.0",
        "message": (
            "Sankat-Mitra API is running. "
            "Visit /docs for API documentation."
            if DEBUG
            else "Sankat-Mitra API is running."
        ),
    }

@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "Sankat-Mitra API",
    }


# TEMPORARY: Remove after public proxy verification.
@app.get("/api/_diagnostics/proxy-chain")
def proxy_chain_diagnostic(request: Request):
    client = request.client
    peer_is_loopback = False

    if client is not None:
        try:
            peer_is_loopback = ip_address(client.host).is_loopback
        except ValueError:
            pass

    forwarded_ip = request.headers.get("cf-connecting-ip")
    forwarded_ip_valid = False

    if forwarded_ip:
        try:
            ip_address(forwarded_ip.strip())
            forwarded_ip_valid = True
        except ValueError:
            pass

    return {
        "cf_connecting_ip_present": bool(forwarded_ip),
        "cf_connecting_ip_valid": forwarded_ip_valid,
        "direct_peer_is_loopback": peer_is_loopback,
        "proxy_chain_ready": (
            bool(forwarded_ip)
            and forwarded_ip_valid
            and peer_is_loopback
        ),
    }


# API routers
app.include_router(auth_router)
app.include_router(admin_router)
app.include_router(flood_router)
app.include_router(chat_router)
app.include_router(voice_router)
app.include_router(routing_router)
app.include_router(satellite_api_router)
app.include_router(weather_router)
app.include_router(air_quality_router)

# Application routers
app.include_router(news_router)
app.include_router(alert_router)
app.include_router(satellite_page_router)