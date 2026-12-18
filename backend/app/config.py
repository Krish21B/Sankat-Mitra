from pathlib import Path
import os
from dotenv import load_dotenv

# -------------------------------------------------------------------
# Project paths
# -------------------------------------------------------------------

PROJECT_ROOT = Path(__file__).resolve().parents[2]

BACKEND_ROOT = PROJECT_ROOT / "backend"
DATA_ROOT = PROJECT_ROOT / "data"
ML_ROOT = PROJECT_ROOT / "ml"

load_dotenv(PROJECT_ROOT / ".env")
# -------------------------------------------------------------------
# Application settings
# -------------------------------------------------------------------

APP_NAME = os.getenv(
    "APP_NAME",
    "Sankat-Mitra API",
)

APP_VERSION = os.getenv(
    "APP_VERSION",
    "1.0.0",
)

DEBUG = os.getenv(
    "DEBUG",
    "false",
).lower() in {"1", "true", "yes", "on"}


# -------------------------------------------------------------------
# Database
# -------------------------------------------------------------------

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://sankat:sankat@localhost:5432/sankat_mitra",
)


# -------------------------------------------------------------------
# Redis
# -------------------------------------------------------------------

REDIS_URL = os.getenv(
    "REDIS_URL",
    "redis://localhost:6379/0",
)


# -------------------------------------------------------------------
# API configuration
# -------------------------------------------------------------------

API_PREFIX = os.getenv(
    "API_PREFIX",
    "/api",
)


# -------------------------------------------------------------------
# CORS
# -------------------------------------------------------------------

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:6673,http://127.0.0.1:6673",
    ).split(",")
    if origin.strip()
]


# -------------------------------------------------------------------
# External services
# -------------------------------------------------------------------

GOOGLE_MAPS_API_KEY = os.getenv(
    "GOOGLE_MAPS_API_KEY",
)
BHUVAN_API_KEY = os.getenv(
    "BHUVAN_ROUTING_API_KEY",
)
MOSDAC_API_KEY = os.getenv(
    "MOSDAC_API_KEY",
)

IMD_API_KEY = os.getenv(
    "IMD_API_KEY",
)

GEMINI_API_KEY = os.getenv(
    "GEMINI_API_KEY",
)

COPERNICUS_CLIENT_ID = os.getenv(
    "COPERNICUS_CLIENT_ID",
)

COPERNICUS_CLIENT_SECRET = os.getenv(
    "COPERNICUS_CLIENT_SECRET",
)

# -------------------------------------------------------------------
# Satellite imagery — Copernicus Data Space
# -------------------------------------------------------------------

COPERNICUS_WMS_INSTANCE_ID = os.getenv(
    "COPERNICUS_WMS_INSTANCE_ID",
)

COPERNICUS_OPTICAL_LAYER = os.getenv(
    "COPERNICUS_OPTICAL_LAYER",
    "NATURAL-COLOR",
)

COPERNICUS_RADAR_LAYER = os.getenv(
    "COPERNICUS_RADAR_LAYER",
)




# -------------------------------------------------------------------
# Environment helpers
# -------------------------------------------------------------------

DEMO_MODE = os.getenv(
    "DEMO_MODE",
    "true",
).lower() in {"1", "true", "yes", "on"}


def get_project_path(*parts: str) -> Path:
    """
    Return a path relative to the Sankat-Mitra project root.
    """
    return PROJECT_ROOT.joinpath(*parts)


EMAIL_PROVIDER = os.getenv("EMAIL_PROVIDER", "brevo").lower()

BREVO_API_KEY = os.getenv("BREVO_API_KEY")
BREVO_SENDER_EMAIL = os.getenv("BREVO_SENDER_EMAIL")
BREVO_SENDER_NAME = os.getenv(
    "BREVO_SENDER_NAME",
    "Sankat-Mitra",
)

FRONTEND_URL = os.getenv(
    "FRONTEND_URL",
    "http://localhost:6673",
).rstrip("/")